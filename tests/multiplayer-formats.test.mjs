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
