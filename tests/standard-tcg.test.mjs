import test from 'node:test';
import assert from 'node:assert/strict';
import { STANDARD_TCG_DECKS } from '../site/src/standard-tcg-decks.js';
import { MINI_DECK_CARDS as cards } from '../site/src/mini-tcg-catalog.js';
import { trainers } from '../site/src/mini-tcg-match-effects.js';
import { createMiniTcgMatch, basic, field, energyUnits, missingEnergy, attackDamage } from '../site/src/mini-tcg-match.js';

const expand = d => Object.entries(d.cards).flatMap(([id,n])=>Array(n).fill(id));
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function inventory(p){return [...p.deck,...p.hand,...p.discard,...p.prizes,...field(p).flatMap(u=>[...u.stack,...u.energy,...(u.tool?[u.tool]:[])])];}
test('all original Standard decks resolve to 60 cards and trainer handlers',()=>{
  assert.equal(STANDARD_TCG_DECKS.length,8);
  assert.equal(new Set(STANDARD_TCG_DECKS.flatMap(d=>Object.keys(d.cards))).size,127);
  for(const d of STANDARD_TCG_DECKS){
    const ids=expand(d);assert.equal(ids.length,60,d.id);assert.ok(ids.some(basic),d.id);
    for(const id of ids){assert.ok(cards[id],id);if(['Item','Supporter'].includes(cards[id].kind))assert.ok(trainers[cards[id].rule],id);}
  }
});
for(let i=0;i<8;i++)for(let j=i;j<8;j++){
  const ds=[STANDARD_TCG_DECKS[i],STANDARD_TCG_DECKS[j]];
  test('Standard opening: '+ds.map(d=>d.id).join(' vs '),()=>{
    const openingHands=ds.map(d=>{const ids=expand(d);const k=ids.findIndex(basic);return [ids.splice(k,1)[0],...ids.slice(0,6)];});
    const match=createMiniTcgMatch(ds.map(d=>d.id),{format:'standard',random:random(i*8+j+1),openingHands});
    for(let n=0;match.decision?.prompt!=='action'&&n<100;n++){
      assert.ok(match.decision,'opening ended prematurely');
      const opts=match.decision.options;
      const pass=opts.findIndex(x=>x.kind==='pass');
      match.dispatch(pass>=0?pass:0);
    }
    assert.equal(match.decision?.prompt,'action');
    for(const [k,p] of match.state.players.entries()){
      assert.equal(p.bench.length,5);assert.equal(p.prizes.length,6);assert.ok(basic(p.active.stack.at(-1)));
      assert.deepEqual(inventory(p).sort(),expand(ds[k]).sort());
    }
  });
}
test('Meganium doubles basic Grass energy without stacking',()=>{
 const a={owner:0,stack:['SCR/14'],energy:['MEE/9'],damage:0};
 const m={owner:0,stack:['MEG/10'],energy:[],damage:0};
 const state={players:[{active:a,bench:[m,m]},{active:null,bench:[]}]};
 assert.equal(energyUnits(a,'MEE/9',state),'GG');
 assert.equal(missingEnergy(a,'CC',state),0);
 state.players[0].bench=[];assert.equal(missingEnergy(a,'CC',state),1);
});
test('Tera bench protection does not block active damage',()=>{
 const a={owner:0,stack:['MEG/54'],energy:[],damage:0};
 const t={owner:1,stack:['ASC/160'],energy:[],damage:0};
 const state={turn:2,players:[{active:a,bench:[]},{active:null,bench:[t]}]};
 assert.equal(attackDamage(state,a,t,100).total,0);
 state.players[1].active=t;state.players[1].bench=[];
 assert.equal(attackDamage(state,a,t,100).total,100);
});
