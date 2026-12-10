import assert from 'node:assert/strict';
import test from 'node:test';
import { multiplayerFormat, isPlayableFormat, deckFitsFormat } from '../lib/multiplayer-formats.js';
import * as Catch from '../lib/catch-online.js';
import * as MES from '../lib/mes-online.js';

test('keeps the available modes, points, and established match durations', () => {
  for (const [variant, goal] of [['short',4],['long',6]]) {
    assert.equal(isPlayableFormat('catch',variant),true);
    const match=Catch.create(variant,100,[]);
    assert.equal(match.goal,goal);
    assert.equal(Catch.coin(match,'heads',200),true);
    assert.equal(match.endAt-match.startAt,600_000);
  }
  assert.equal(isPlayableFormat('mes','standard'),true);
  const match=MES.create(['fire','water'],100);
  assert.equal(match.goal,3);
  assert.equal(MES.coin(match,'heads',200),true);
  assert.equal(match.endAt-match.startAt,900_000);
  assert.equal(isPlayableFormat('mes','short'),false);
  assert.equal(multiplayerFormat('__proto__','standard'),null);
  assert.equal(multiplayerFormat('catch','constructor'),null);
  assert.equal(multiplayerFormat(['catch'],'short'),null);
});

test('enables the 30-card format and keeps the 60-card format unavailable', () => {
  for (const [variant, size, time] of [['mini',30,900_000],['standard',60,1_800_000]]) {
    assert.equal(multiplayerFormat('tcg',variant).deckSize,size);
    assert.equal(multiplayerFormat('tcg',variant).durationMs,time);
    assert.equal(isPlayableFormat('tcg',variant),variant==='mini');
    assert.equal(deckFitsFormat('tcg',variant,Array(size).fill('test-card')),true);
    assert.equal(deckFitsFormat('tcg',variant,Array(size-1).fill('test-card')),false);
    assert.equal(deckFitsFormat('tcg',variant,Array(size+1).fill('test-card')),false);
  }
  assert.equal(deckFitsFormat('tcg','mini',Array(60).fill('test-card')),false);
  assert.equal(deckFitsFormat('tcg','standard',Array(30).fill('test-card')),false);
});

test('rejects missing cards, malformed IDs and formats without deck rules', () => {
  const deck=Array(30).fill('test-card');
  assert.equal(deckFitsFormat('tcg','mini',null),false);
  assert.equal(deckFitsFormat('tcg','mini',Array(30)),false);
  const sparse=deck.slice();
  delete sparse[0];
  assert.equal(deckFitsFormat('tcg','mini',sparse),false);
  for (const wrong of ['', '   ', ' card', 0, null, {}]) {
    assert.equal(deckFitsFormat('tcg','mini',[wrong,...deck.slice(1)]),false);
  }
  assert.equal(deckFitsFormat('mes','standard',deck),false);
  assert.equal(deckFitsFormat('tcg','pocket',deck),false);
});

test('Catch server accepts alternating player actions and rejects wrong player and consumed cards',()=>{
 const s=Catch.create('long',100,[]);Catch.coin(s,'heads',200);
 let now=s.startAt;
 for(let n=0;n<6&&s.phase==='play';n++){
  const p=s.turn,q=1-p,id=s.players[p].hand[0].id,slot=s.board.findIndex(Boolean);
  const before=JSON.stringify(s);
  assert.equal(Catch.play(s,q,id,slot,now),false);
  assert.equal(JSON.stringify(s),before);
  assert.equal(Catch.play(s,p,id,slot,now++),true);
  assert.equal(s.players[p].hand.some(c=>c.id===id),false);
  assert.equal(Catch.play(s,p,id,slot,now),false);
  if(s.phase==='play'){assert.equal(s.turn,q);assert.equal(Catch.publicState(s,q).turn,q);}
 }
});

test('MES server validates fallback targets, consumed cards and alternating turns',()=>{
 const s=MES.create(['grass','lightning'],100);MES.coin(s,'heads',200);
 let now=s.startAt;
 for(let n=0;n<6;n++){
  const p=s.turn,q=1-p;
  const view=MES.publicState(s,p),opponent=MES.publicState(s,q);
  assert.equal(opponent.legal.length,0);
  assert.equal(opponent.game.players[p].hand.length,0);
  const action=view.legal.find(a=>a.kind==='play');
  if(action){
   const before=JSON.stringify(s);
   assert.equal(MES.play(s,q,action,now),false);
   assert.equal(MES.play(s,p,{...action,i:99},now),false);
   assert.equal(JSON.stringify(s),before);
   assert.equal(MES.play(s,p,action,now++),true);
   assert.equal(MES.play(s,p,action,now),false);
   assert.equal(s.game.players[p].hand.some(c=>c.id===action.id),false);
  }
  assert.equal(MES.play(s,p,{kind:'end'},now++),true);
  assert.equal(s.turn,q);
  assert.equal(MES.publicState(s,p).legal.length,0);
  assert.ok(MES.publicState(s,q).legal.length);
 }
});

import * as Mini from '../lib/mini-tcg-online.js';

test('Mini TCG tied rounds retain identity, decks and history with fresh clocks and sequences',()=>{
 const s=Mini.create(['fire','solrock'],100,[1,2,3,4]);
 const id=s.id,decks=structuredClone(s.replay.deckLists);
 assert.equal(Mini.coin(s,'heads',200),true);
 const firstEnd=s.endAt;
 assert.equal(Mini.advance(s,firstEnd),true);
 assert.equal(s.phase,'coin');assert.equal(s.winner,null);
 assert.equal(s.id,id);assert.deepEqual(s.replay.deckLists,decks);
 assert.equal(s.replay.tiebreaker,true);assert.equal(s.replay.rounds.length,1);
 assert.equal(s.replay.rounds[0].end.winner,'draw');
 assert.equal(s.completedDurationMs,900000);
 const seq=Mini.publicState(s,0).sequence;
 assert.equal(Mini.play(s,0,0,firstEnd),false);
 assert.equal(Mini.canConfirm(s,0),false);
 assert.equal(Mini.publicState(s,1).game,null);
 assert.equal(Mini.coin(s,'tails',firstEnd+100),true);
 assert.equal(s.endAt-s.startAt,900000);
 const restored=JSON.parse(JSON.stringify(s));
 for(const seat of [0,1]){
  assert.deepEqual(Mini.publicState(restored,seat),Mini.publicState(s,seat));
  assert.equal(Mini.publicState(s,seat).tiebreaker,true);
 }
 assert.equal(Mini.advance(restored,restored.endAt),true);
 assert.equal(restored.phase,'coin');assert.equal(restored.replay.rounds.length,2);
 assert.equal(restored.completedDurationMs,1800000);
 assert.ok(Mini.publicState(restored,0).sequence>seq);
 assert.equal(restored.id,id);
});

test('Mini TCG non-tied timeout ends the entire match rather than creating another round',()=>{
 const s=Mini.create(['fire','solrock'],100,[1,2,3,4]);
 Mini.coin(s,'heads',200);Mini.advance(s,s.endAt);
 Mini.coin(s,'heads',s.coinDeadline-1);
 s.score=[1,0];
 assert.equal(Mini.advance(s,s.endAt),true);
 assert.equal(s.phase,'finished');assert.equal(s.winner,0);
 assert.equal(s.replay.rounds.length,1);
 assert.equal(Mini.advance(s,s.endAt+1),false);
});
