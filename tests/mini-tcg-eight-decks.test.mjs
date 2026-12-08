import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINI_DECKS, MINI_DECK_CARDS } from '../site/src/mini-tcg-catalog.js';
import { createMiniTcgMatch, damageAmount, energyUnits, maxHp, missingEnergy } from '../site/src/mini-tcg-match.js';
import { attacks, trainers } from '../site/src/mini-tcg-match-effects.js';

function complete(flow) {
  for (const _ of flow) { /* These effects do not require a choice. */ }
}
const unit = (id, owner, energy = []) => ({ owner, stack: [id], energy, damage: 0 });
const makeRules = (p, q, shuffled = []) => ({
  p, q, cards: MINI_DECK_CARDS,
  pokemon: id => MINI_DECK_CARDS[id].kind === 'pokemon',
  shuffle(cards) { shuffled.push([...cards]); cards.reverse(); },
  draw(player, count) { player.hand.push(...player.deck.splice(0, count)); },
  deal(source, target, amount, options) { target.damage += amount; target.options = options; },
  benched: player => player.bench,
  cardOf: u => MINI_DECK_CARDS[u.stack.at(-1)],
});

test('all eight approved lists have 30 cards, exact German card images, and the correct Solrock', () => {
  assert.equal(MINI_DECKS.length, 8);
  assert.equal(Object.keys(MINI_DECK_CARDS).length, 93);
  for (const deck of MINI_DECKS) {
    assert.equal(Object.values(deck.cards).reduce((n, count) => n + count, 0), 30);
    for (const id of Object.keys(deck.cards)) {
      assert.match(MINI_DECK_CARDS[id].image, /_DE_LG\.png$/);
      assert.match(MINI_DECK_CARDS[id].source, /\/cards\/de\//);
    }
  }
  assert.equal(MINI_DECKS.find(d => d.id === 'solrock').cards['MEG/75'], 2);
  assert.ok(!Object.hasOwn(MINI_DECKS.find(d => d.id === 'darkness').cards, 'BRS/147'));
  assert.equal(MINI_DECK_CARDS['DLR/75'].evolvesFrom, 'Hakamo-o');
});

test('Lilly always shuffles as the last card, draws six at three prizes, and stops at the end of the deck', () => {
  for (const size of [3, 9]) {
    const shuffled = [];
    const p = { hand: [], deck: Array.from({ length: size }, (_, i) => i), prizes: [0, 1, 2] };
    complete(trainers["Lillie's Determination"].run(makeRules(p, {}, shuffled)));
    assert.equal(shuffled.length, 1);
    assert.equal(p.hand.length, Math.min(size, 6));
    assert.equal(p.hand[0], size - 1);
  }
});

test('Copycat can shuffle the hand and draw zero, Kofu needs two other cards, Ultra Ball needs a deck', () => {
  const p = { hand: ['HS/120', 'HS/120'], deck: ['MEG/75'] };
  const r = makeRules(p, { hand: [] });
  complete(trainers.Copycat.run(r));
  assert.equal(p.deck.length, 3);
  assert.equal(p.hand.length, 0);
  assert.equal(trainers.Kofu.legal({ p: { hand: ['SCR/138', 'HS/115'] } }), false);
  assert.equal(trainers.Kofu.legal({ p: { hand: ['SCR/138', 'HS/115', 'DLR/6'] } }), true);
  assert.equal(trainers['Ultra Ball'].legal({ p: { deck: [], hand: ['BRS/150', 'DLR/6', 'HS/115'] } }), false);
});

test('Bug Out damages for matching attacks but returns every revealed Pokémon, including nonmatching Pokémon', () => {
  const p = { deck: ['ASC/198', 'DLR/27', 'DLR/3', 'DLR/58', 'DLR/28', 'DLR/6', 'HS/115', 'JTG/146'], discard: [] };
  const attacker = unit('DLR/3', 0);
  const defender = unit('MEG/75', 1);
  const shuffled = [];
  complete(attacks['DLR/3'][1](makeRules(p, {}, shuffled), attacker, defender));
  assert.equal(defender.damage, 150);
  assert.deepEqual(p.discard, ['HS/115', 'JTG/146']);
  assert.equal(shuffled.length, 1);
  assert.ok(p.deck.includes('DLR/27') && p.deck.includes('DLR/28'));
});

test('Solrock needs a benched Lunatone and ignores weakness and resistance', () => {
  const attacker = unit('MEG/75', 0);
  const defender = unit('BRS/126', 1);
  const p = { active: attacker, bench: [] };
  const r = makeRules(p, {});
  complete(attacks['MEG/75'][0](r, attacker, defender, 70));
  assert.equal(defender.damage, 0);
  p.bench.push(unit('MEG/74', 0));
  complete(attacks['MEG/75'][0](r, attacker, defender, 70));
  assert.equal(defender.damage, 70);
  assert.deepEqual(defender.options, { ignoreWeakness: true, ignoreResistance: true });
});

test('one Luminous Energy cannot pay two symbols, and Ignition only triples on an evolution', () => {
  const dragon = unit('DLR/75', 0, ['PAL/191', 'HS/120']);
  assert.equal(missingEnergy(dragon, 'LFC'), 1);
  assert.equal(missingEnergy(dragon, 'LF'), 0);
  dragon.energy.push('PAL/191');
  assert.equal(missingEnergy(dragon, 'LF'), 1);
  assert.equal(energyUnits(dragon, 'WHT/86'), 'CCC');
  assert.equal(energyUnits(unit('DLR/6', 0), 'WHT/86'), 'C');
});

test('Gravity Mountain reduces phase two HP, and weakness only applies in the Active Spot', () => {
  const attacker = unit('MEG/72', 0);
  const defender = unit('BRS/120', 1);
  const state = { stadium: { id: 'SSP/177' }, players: [{ active: attacker }, { active: defender }], powerBoost: 30, turn: 2 };
  assert.equal(maxHp(state, unit('BRS/8', 0)), 160);
  assert.equal(maxHp(state, unit('BRS/7', 0)), 100);
  assert.equal(damageAmount(state, attacker, defender, 10), 80);
  state.players[1].active = null;
  assert.equal(damageAmount(state, attacker, defender, 10), 10);
});

test('first turn rules advance through complete openings and apply equally to any deck pair', () => {
  const match = createMiniTcgMatch(['fire', 'dragon']);
  for (let i = 0; i < 30 && match.decision?.prompt !== 'action'; i++) match.dispatch(0);
  const { state, decision } = match;
  assert.equal(state.turn, 1);
  assert.deepEqual(state.players.map(p => p.prizes.length), [3, 3]);
  assert.deepEqual(state.players.map(p => p.bench.length), [3, 3]);
  assert.ok(decision.options.every(a => a.kind !== 'attack' && MINI_DECK_CARDS[a.card]?.kind !== 'Supporter'));
});

test('Screech applies on the next own turn, and Fade Out returns the full stack and attachments', () => {
  const miniras = unit('30C/110', 0);
  const wadribie = unit('DLR/6', 0, ['HS/115']);
  const defender = unit('MEG/75', 1);
  const p = { active: miniras, hand: [] };
  const r = makeRules(p, {});
  r.state = { turn: 4 };
  complete(attacks['30C/110'][0](r, miniras, defender));
  assert.equal(defender.screechTurn, 6);
  p.active = wadribie;
  r.removeUnit = (player, attacker) => {
    player.active = null;
    return [...attacker.stack, ...attacker.energy];
  };
  complete(attacks['DLR/6'][0](r, wadribie, defender, 10));
  assert.equal(defender.damage, 10);
  assert.deepEqual(p.hand, ['DLR/6', 'HS/115']);
  assert.equal(p.active, null);
});

test('costs in Bug Out and Psychic leave some printed attacks out of reach within their supplied decks', () => {
  const bugOut = Object.keys(MINI_DECKS.find(d => d.id === 'bug-out').cards).filter(id => MINI_DECK_CARDS[id].kind.includes('Energy'));
  const psychic = Object.keys(MINI_DECKS.find(d => d.id === 'psychic').cards).filter(id => MINI_DECK_CARDS[id].kind.includes('Energy'));
  assert.ok(missingEnergy(unit('DLR/28', 0, bugOut), 'WCC') > 0);
  assert.ok(missingEnergy(unit('DLR/58', 0, bugOut), 'D') > 0);
  assert.ok(missingEnergy(unit('PBL/9', 0, bugOut), 'R') > 0);
  assert.ok(missingEnergy(unit('TWM/38', 0, psychic), 'R') > 0);
});
