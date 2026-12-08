import { MINI_DECK_CARDS as cards, MINI_DECKS } from './mini-tcg-catalog.js';
import { active, basic, basicEnergy, benched, cardOf, damageAmount, energy, field, missingEnergy, pokemon, providesMiniEnergy, remainingHp } from './mini-tcg-match.js';

import { hasMiniTurnEffect, miniAttackLocked } from './mini-tcg-turn-effects.js';

const deckCards = Object.fromEntries(MINI_DECKS.map(deck => [deck.id, Object.keys(deck.cards)]));
const signature = {
  fire: ['BRS/21', 'BRS/26', 'BRS/24', 'BRS/25'],
  darkness: ['BRS/94', 'BRS/92', 'BRS/93', 'BRS/91', 'BRS/90'],
  grass: ['BRS/8', 'BRS/6', 'BRS/7', 'BRS/121', 'BRS/120'],
  lucario: ['BRS/110', 'BRS/112', 'BRS/79', 'BRS/78'],
  'bug-out': ['DLR/3', 'DLR/2', 'DLR/28', 'DLR/27'],
  dragon: ['DLR/75', '30C/110', '30C/111', 'ASC/153'],
  solrock: ['MEG/75', 'MEG/74', 'MEG/73', 'MEG/72'],
  psychic: ['MEG/56', 'MEG/54', 'MEG/55', 'SSP/143', 'SFA/22'],
};
const cannotUseFirstMove = new Set(['BRS/92:0', 'DLR/2:0', 'BRS/127:0', 'DLR/58:0', 'PBL/9:0', '30C/110:0', 'SFA/22:0']);
const cone = (player, species) => field(player).some(u => cardOf(u).species === species);
const candidateId = unit => unit.stack.at(-1);

function attackValue(state, player, unit, attack, index, opponent) {
  const target = opponent.active;
  if (!target) return 0;
  const id = candidateId(unit);
  const bench = benched(player);
  let base = attack.damage;
  let bonus = 0;
  let penalty = 0;
  let options = {};
  switch (id) {
    case 'MEG/56': return player.hand.length * 20;
    case 'MEG/75':
      if (!bench.some(p => cardOf(p).species === 'Lunatone')) return -8;
      options = { ignoreWeakness: true, ignoreResistance: true };
      break;
    case 'BRS/21':
      base += unit.damage ? 70 : 0;
      options = { ignoreWeakness: true };
      break;
    case 'BRS/26':
      if (index === 0) base = Math.min(player.deck.length, 5) * 21;
      else penalty = unit.energy.length * 14;
      break;
    case 'BRS/94':
      if (index === 0) {
        base = 30 * unit.energy.filter(id => providesMiniEnergy(unit, id, 'D')).length;
        if (benched(opponent).some(other => remainingHp(state, other) <= base)) bonus = 105;
      }
      break;
    case 'BRS/116':
      if (index === 0) bonus = player.deck.length > 3 && player.hand.length < 6 ? 46 : 5;
      else if (bench.length) bonus = 4;
      break;
    case 'BRS/121': case 'BRS/90': base /= 2; break;
    case 'BRS/8': if (index === 0) base *= field(player).filter(p => cardOf(p).stage).length; break;
    case 'BRS/11': if (index === 0 && unit.evolvedTurn === state.turn) base += 90; break;
    case 'BRS/79':
      base += 60 * unit.energy.filter(id => providesMiniEnergy(unit, id, 'F')).length;
      penalty = 25;
      break;
    case 'BRS/110':
      bonus = player.deck.length && !player.hand.includes('BRS/112') ? 60 : 19;
      break;
    case 'BRS/112': if (index === 1) penalty = remainingHp(state, unit) <= 30 ? 80 : 10; break;
    case 'BRS/127':
      if (index === 1 && cardOf(target).stage) base += 30;
      if (index === 0 && bench.length) bonus = 34 * Math.min(2, player.discard.filter(basicEnergy).length);
      break;
    case 'DLR/3': case 'DLR/6': case 'DLR/58': case 'PBL/9':
      if (index === 1) {
        base = Math.min(player.deck.length, 7) * 17;
        bonus = player.deck.length > 5 ? 8 : 0;
      } else if (id === 'DLR/3') bonus = hasMiniTurnEffect(opponent.active, 'attackLock', state.turn + 1) ? 0 : 66;
      else if (id === 'DLR/6') penalty = bench.length ? 20 : 1000;
      else if (id === 'DLR/58') bonus = target.poison ? 0 : 24;
      else if (id === 'PBL/9') bonus = opponent.deck.length <= 1 ? 120 : 6;
      break;
    case 'ASC/153': if (index === 0 && unit.movedTurn === state.turn) base += 90; break;
    case 'MEG/73': penalty = remainingHp(state, unit) <= 70 ? 100 : 27; break;
    case 'SSP/143': penalty = remainingHp(state, unit) <= 10 ? 100 : 10; break;
    case 'SFA/22':
      if (index === 0) bonus = benched(opponent).length ? Math.max(...benched(opponent).map(p => p.energy.length * 15 + 16 * cardOf(p).stage)) : 0;
      else bonus = 15;
      break;
    case 'TWM/38': base = opponent.hand.length * 30; break;
    case 'BRS/24': penalty = 11; break;
    case 'BRS/25': if (index === 1) penalty = 11; break;
    case 'BRS/92': case 'DLR/2':
      if (!index && bench.length < 3 && player.deck.length) bonus = bench.length === 0 ? 57 : 29;
      break;
  }
  return damageAmount(state, unit, target, base, options) + bonus - penalty;
}

function fromCard(id, owner) {
  return { owner, stack: [id], energy: [], damage: 0, movedTurn: -1, evolvedTurn: -1 };
}

function nextStage(player, unit) {
  const species = cardOf(unit).species;
  return deckCards[player.deckId].find(id => cards[id].evolvesFrom === species)
    ?? (species === 'Axew' ? 'BRS/112' : species === 'Litwick' ? 'TWM/38' : null);
}

function signatureValue(player, id) {
  const i = signature[player.deckId].indexOf(id);
  return i >= 0 ? 34 - i * 4 : 0;
}

function unitValue(state, player, opponent, unit, strategy) {
  const card = cardOf(unit);
  const id = candidateId(unit);
  const evolution = nextStage(player, unit);
  const outlook = card.attacks.map((attack, i) => {
    const missing = missingEnergy(unit, attack.cost);
    const power = attackValue(state, player, unit, attack, i, opponent);
    return missing === 0 ? power : power / (missing + 1) - missing * 6;
  });
  const kp = remainingHp(state, unit);
  return Math.max(...outlook, 0) * 0.7 + kp * 0.21 + unit.energy.length * 6 +
    (evolution ? (strategy === 'setup' ? 22 : 11) + (player.hand.includes(evolution) ? 11 : 0) : 0) +
    signatureValue(player, id) * (strategy === 'setup' ? 0.64 : 0.48) -
    (opponent.active && cardOf(opponent.active).type === card.weakness ? 10 : 0);
}

function chooseCard(state, player, opponent, id, strategy) {
  const c = cards[id];
  const fieldCards = field(player);
  const duplicates = player.hand.filter(card => card === id).length;
  if (basic(id)) {
    const unit = fromCard(id, player.index);
    let priority = unitValue(state, player, opponent, unit, strategy);
    if (fieldCards.some(p => cardOf(p).species === c.species)) priority -= 16;
    if (id === 'MEG/74' && cone(player, 'Solrock') && !cone(player, 'Lunatone')) priority += 52;
    if (id === 'MEG/75' && cone(player, 'Lunatone') && !cone(player, 'Solrock')) priority += 58;
    if (id === 'DLR/2' && !cone(player, 'Surskit') && player.hand.includes('DLR/3')) priority += 33;
    if (id === 'BRS/126' && player.deckId === 'fire' && benched(player).length >= 1) priority -= 11;
    if (id === 'BRS/21' && player.hand.includes('BRS/144')) priority += 12;
    if (!benched(player).length) priority += 8;
    return priority - duplicates * 10;
  }
  if (pokemon(id)) {
    const compatible = fieldCards.some(u => nextStage(player, u) === id);
    const rareCandy = player.hand.some(x => cards[x].rule === 'Rare Candy');
    const ready = compatible || (rareCandy && fieldCards.some(u => nextStage(player, fromCard(nextStage(player, u) ?? candidateId(u), player.index)) === id));
    return 11 + signatureValue(player, id) + (ready ? 54 : 0) - duplicates * 22;
  }
  if (energy(id)) {
    const same = player.hand.filter(x => energy(x) && cards[x].type === c.type).length;
    return 23 + (player.hand.some(energy) ? 2 : 43) - same * 13;
  }
  if (c.rule === 'Rare Candy') return 9 + (player.hand.some(x => pokemon(x) && cards[x].stage === 2) ? 37 : 0) - duplicates * 18;
  if (['Team Rocket\'s Petrel', 'Brock\'s Scouting', 'Lillie\'s Determination', "Professor's Research", 'Barry', 'Cheren', 'Hilda'].includes(c.rule)) return 41 - duplicates * 12;
  if (id === 'ASC/203') return 23 + (state.supporter?.startsWith('Team Rocket') ? 34 : 0) - duplicates * 10;
  if (id === 'BRS/144') return 32 + (player.discard.some(x => cards[x].type === 'Fire') ? 15 : 0) - duplicates * 15;
  return 18 - duplicates * 7;
}

function bestAttack(state, player, opponent, unit, { includeUnready = false, moved = false } = {}) {
  const attacker = moved ? { ...unit, movedTurn: state.turn } : unit;
  return Math.max(0, ...cardOf(attacker).attacks.map((a, i) => {
    if ((!moved && miniAttackLocked(attacker, i, state.turn)) || (!includeUnready && missingEnergy(attacker, a.cost))) return 0;
    return attackValue(state, player, attacker, a, i, opponent);
  }));
}

function attachmentValue(state, player, opponent, unit, id, strategy) {
  const unready = bestAttack(state, player, opponent, unit);
  const withEnergy = { ...unit, energy: [...unit.energy, id] };
  const newlyReady = bestAttack(state, player, opponent, withEnergy);
  const upgrade = Math.max(...cardOf(unit).attacks.map(a => missingEnergy(unit, a.cost) - missingEnergy(withEnergy, a.cost)));
  const target = nextStage(player, unit);
  let points = Math.max(0, newlyReady - unready) * 0.62 + upgrade * 20 + (active(state, unit) ? 14 : 0);
  if (strategy === 'setup' && target && !active(state, unit)) points += 18;
  if (target && player.hand.includes(target)) points += 8;
  if (unit.energy.length) points -= 4 * unit.energy.length;
  if (id === 'WHT/86' && (!active(state, unit) || newlyReady <= unready || state.turn === 1)) points -= 115;
  if (id === 'POR/88' && cardOf(unit).type === 'Psychic' && benched(player).length < 3) points += 24;
  if (active(state, unit) && opponent.active && cardOf(opponent.active).type === cardOf(unit).weakness && remainingHp(state, unit) < 100) points -= strategy === 'setup' ? 23 : 10;
  return points;
}

function actionValue(state, p, q, a, strategy) {
  switch (a.kind) {
    case 'end': return 0;
    case 'bench': {
      if (!benched(p).length) return 330 + chooseCard(state, p, q, a.card, strategy);
      if (benched(p).length < 2) return 275 + chooseCard(state, p, q, a.card, strategy);
      const useful = ['MEG/74', 'MEG/75', 'DLR/2'].includes(a.card) && !cone(p, cards[a.card].species);
      return useful ? 245 : chooseCard(state, p, q, a.card, strategy) > 36 ? 175 : -2;
    }
    case 'evolve': return 510 + signatureValue(p, a.card);
    case 'ability': {
      if (a.card === 'BRS/79') {
        if (remainingHp(state, a.target) <= 20) return -10;
        if (a.target.energy.filter(x => cards[x].type === 'Fighting').length >= 3) return -8;
        return p.deck.length ? 275 + Number(active(state, a.target)) * 34 : -4;
      }
      if (a.card === 'BRS/121') return p.hand.length >= 4 ? 225 : 311;
      if (a.card === 'TWM/38') return p.deck.length > 3 && p.hand.length < 8 ? 235 : -4;
      if (a.card === 'MEG/74') return p.deck.length > 3 && (p.hand.filter(energy).length >= 2 || state.attached || p.hand.length <= 2) ? 300 : -10;
      return 319;
    }
    case 'attach': {
      let value = attachmentValue(state, p, q, a.target, a.card, strategy);
      if (value < 1) return -1;
      if (p.hand.some(x => cards[x].rule === 'Kofu') && p.hand.length === 3 && value <= 27) return 110 + value;
      return 216 + value;
    }
    case 'tool': return cardOf(a.target).retreat && (active(state, a.target) || !a.target.energy.length) ? 286 + cardOf(a.target).retreat : 170;
    case 'stadium':
      if (a.card === 'SSP/177') {
        const enemy = field(q).filter(u => cardOf(u).stage === 2).length;
        return enemy ? 400 : state.stadium ? 210 : -5;
      }
      return 410;
    case 'useStadium':
      if (a.card === 'ASC/203') return p.deck.length > 2 ? 335 : -15;
      return benched(p).some(u => remainingHp(state, u) > 20 && (candidateId(u) === 'BRS/21' || u.energy.length < 2)) ? 322 : -5;
    case 'retreat': {
      const current = bestAttack(state, p, q, p.active);
      const after = bestAttack(state, p, q, a.target, { moved: true });
      const blocked = hasMiniTurnEffect(p.active, 'attackLock', state.turn) || p.active.confused;
      const cost = a.payment.length;
      const upgrade = after - current + (blocked ? 49 : 0) - 22 * cost;
      const save = remainingHp(state, p.active) <= 40 && p.active.energy.length >= 1 ? 17 : 0;
      return state.turn > 1 && upgrade + save >= (strategy === 'tempo' ? 18 : 27) ? 190 + Math.min(90, upgrade) : -5;
    }
    case 'attack': {
      let estimated = attackValue(state, p, p.active, a.attack, a.attackIndex, q);
      if (!cannotUseFirstMove.has(a.card + ':' + a.attackIndex) && estimated >= remainingHp(state, q.active)) estimated += 69;
      return Math.min(estimated, 193);
    }
    case 'play': return trainerValue(state, p, q, a, strategy);
    default: return -1;
  }
}

function trainerValue(state, p, q, a, strategy) {
  const rule = cards[a.card].rule;
  const size = p.hand.length - 1;
  const drawWindow = p.deck.length > 3 || (p.hand.length < 3 && p.prizes.length === 1);
  switch (rule) {
    case 'Rare Candy': return 480;
    case 'Night Stretcher': return p.discard.some(id => basicEnergy(id)) && !p.hand.some(energy) && !state.attached
        ? 307 : p.discard.some(id => pokemon(id) && field(p).some(u => nextStage(p, u) === id)) ? 446 : -1;
    case 'Poké Pad': return 325;
    case 'Dark Patch': return 303;
    case 'Energy Search': return !state.attached && !p.hand.some(energy) ? 310 : 154;
    case 'Ultra Ball':
      return (size >= 3 || !benched(p).length) && (field(p).some(u => !p.hand.includes(nextStage(p, u)) && nextStage(p, u)) || !benched(p).length) ? 301 : -2;
    case 'Fresh Water Set': return field(p).some(u => u.damage >= 20) ? 314 : -2;
    case 'Energy Recycler': return p.discard.filter(basicEnergy).length >= 3 || (p.deck.length < 5 && p.discard.filter(basicEnergy).length > 1) ? 319 : -3;
    case 'Premium Power Pro': {
      const power = bestAttack(state, p, q, p.active);
      const hp = remainingHp(state, q.active);
      if (cardOf(p.active).type !== 'Fighting' || state.turn === 1) return -5;
      if (power > 0 && power < hp && power + 60 >= hp) return 250;
      return -3;
    }
    case 'Switch': return bestAttack(state, p, q, p.active) + 25 < Math.max(0, ...benched(p).map(u => bestAttack(state, p, q, u, { moved: true }))) || hasMiniTurnEffect(p.active, 'attackLock', state.turn) ? 240 : -4;
    case "Boss's Orders": {
      const power = bestAttack(state, p, q, p.active);
      return power < remainingHp(state, q.active) && benched(q).some(u => remainingHp(state, u) <= power) ? 306 : -7;
    }
    case "Marnie's Pride": return benched(p).some(u => u.energy.length < 2) ? 299 : -3;
    case "Team Yell's Cheer": return p.deck.length < 9 && p.discard.filter(id => pokemon(id) || cards[id].kind === 'Supporter').length >= 2 ? 258 : -3;
    case 'Tarragon': return p.discard.filter(x => cards[x].type === 'Fighting').length >= 3 ? 301 : -5;
    case 'Gloria': return benched(p).length < 2 ? 306 : -1;
    case "Team Rocket's Petrel": return p.deck.length > 3 && (state.stadium?.id === 'ASC/203' || p.hand.includes('ASC/203')) ? 315 : size <= 4 ? 217 : -1;
    case "Colress's Tenacity": return p.deck.length > 3 && (!p.hand.some(energy) || !state.stadium) ? 257 : -3;
    case 'Hilda': return p.deck.length > 3 && (field(p).some(u => nextStage(p, u) && !p.hand.includes(nextStage(p, u))) || !p.hand.some(energy)) ? 322 : -2;
    case "Brock's Scouting": return p.deck.length > 3 && (benched(p).length < 2 || field(p).some(u => nextStage(p, u) && !p.hand.includes(nextStage(p, u)))) ? 256 : -1;
    case 'Kofu': return drawWindow && (p.deck.length >= 4 || p.hand.some(id => cards[id].species === 'Masquerain')) ? 286 : -2;
    case "Professor's Research": return drawWindow && size <= (strategy === 'tempo' ? 3 : 2) ? 308 - 5 * size : -3;
    case 'Barry': case 'Cheren': return drawWindow && size <= 6 ? 277 - 2 * size : -4;
    case "Korrina's Focus": return drawWindow && size <= 3 ? 297 - 3 * size : -4;
    case 'Copycat': return drawWindow && q.hand.length - size >= 2 ? 273 + (q.hand.length - size) * 3 : -5;
    case "Lillie's Determination": return drawWindow && size < 5 ? 324 - 5 * size : -2;
    default: return -2;
  }
}

function choiceValue(state, p, q, prompt, option, strategy) {
  const u = option.target;
  const id = option.card;
  if (prompt === 'action') return actionValue(state, p, q, option, strategy);
  if (prompt === 'lockAttack') {
    const missing = missingEnergy(u, option.attack.cost);
    return attackValue(state, q, u, option.attack, option.attackIndex, p) / (missing + 1);
  }
  if (prompt === 'starter') {
    const test = fromCard(id, p.index);
    const outlet = cards[id].attacks.some(a => a.cost === 'C' || a.cost.length === 1 && p.hand.some(x => energy(x) && missingEnergy({ ...test, energy: [x] }, a.cost) === 0));
    return chooseCard(state, p, q, id, strategy) + (outlet ? 22 : 0) + (id === 'MEG/75' ? 12 : 0);
  }
  if (prompt === 'openingBench' || prompt === 'searchBench') {
    return option.kind === 'pass' ? benched(p).length >= 2 ? 48 : 2 : chooseCard(state, p, q, id, strategy);
  }
  if (prompt === 'promote' || prompt === 'switch' || prompt === 'forcedSwitch') {
    return unitValue(state, p, q, u, strategy) + bestAttack(state, p, q, u, { moved: true }) * 0.55;
  }
  if (prompt === 'gust' || prompt === 'snipe' || prompt === 'returnBench') {
    const value = u ? unitValue(state, q, p, u, strategy) : 20;
    if (prompt === 'returnBench') return value;
    if (prompt === 'snipe') {
      if (!u) return -10;
      const power = damageAmount(state, p.active, u, 30 * p.active.energy.filter(e => providesMiniEnergy(p.active, e, 'D')).length);
      return power >= remainingHp(state, u) ? 300 + value : power + (u === q.active ? 10 : 0) + value / 3;
    }
    if (!u) return 50;
    const canKo = bestAttack(state, p, { ...q, active: u }, p.active) >= remainingHp(state, u);
    const currentKo = bestAttack(state, p, q, p.active) >= remainingHp(state, q.active);
    return canKo ? 180 + value : (currentKo ? -10 : 45 - value * 0.2);
  }
  if (prompt === 'cyclone') return option.kind === 'pass' ? 1 : q.active.energy.length >= 2 && benched(q).every(v => v.energy.length === 0) ? 2 : 0;
  if (prompt === 'discard' || prompt === 'bottom' || prompt === 'discardAttached' || prompt === 'transferAttached') {
    if (option.kind === 'pass') return prompt === 'bottom' && p.deck.length <= 8 && p.deckId === 'bug-out' ? 0 : 11;
    if (prompt === 'bottom' && p.deckId === 'bug-out' && ['DLR/3', 'DLR/6', 'DLR/58', 'PBL/9'].includes(id)) {
      if (id !== 'DLR/3' || p.hand.filter(x => x === id).length > 1 || cone(p, 'Masquerain')) return 80;
    }
    if (prompt === 'discardAttached' || prompt === 'transferAttached') return cards[id].kind === 'Special Energy' ? 20 : 5;
    return 36 - chooseCard(state, p, q, id, strategy);
  }
  if (prompt === 'recycle') return option.kind === 'pass' ? 4 : chooseCard(state, p, q, id, strategy) + 22;
  if (prompt === 'searchHand' || prompt === 'recover' || prompt === 'recon' || prompt === 'recoverEnergy') {
    return option.kind === 'pass' ? 0 : chooseCard(state, p, q, id, strategy);
  }
  if (prompt === 'beatScalesCards') {
    if (option.kind === 'pass') return 0;
    return Math.max(0, ...field(p).filter(u => cardOf(u).type === 'Dragon')
      .map(u => attachmentValue(state, p, q, u, id, strategy))) + 1;
  }
  if (prompt === 'accelerate' || prompt.startsWith('beatScales:')) {
    if (!u) return 0;
    const source = prompt.split(':')[1] ?? p.discard.find(basicEnergy) ?? p.hand.find(energy);
    if (state.stadium?.id === 'BRS/144' && candidateId(u) === 'BRS/21' && u.damage === 0) return 140;
    if (remainingHp(state, u) <= 20) return -2;
    return (source ? attachmentValue(state, p, q, u, source, strategy) : 10) + 8;
  }
  if (prompt === 'rareCandyTarget') return unitValue(state, p, q, u, strategy);
  if (prompt === 'searchEnergyAttach' || prompt === 'searchEvolution' || prompt === 'rareCandy') return option.kind === 'pass' ? -1 : 50 + signatureValue(p, id);
  if (prompt === 'evolutionDraw') return option.kind === 'pass' ? p.deck.length < 4 ? 4 : 0 : 3;
  if (prompt === 'mulliganDraw') return option.number;
  return 0;
}

export function chooseMiniTcgAction(state, decision, strategy = 'tempo') {
  const p = state.players[decision.player];
  const opponent = state.players[1 - decision.player];
  const q = state.turn === 0 ? { ...opponent, active: null, bench: [] } : opponent;
  let best = -Infinity;
  let choice = 0;
  for (const [index, option] of decision.options.entries()) {
    const score = choiceValue(state, p, q, decision.prompt, option, strategy);
    if (score > best) {
      best = score;
      choice = index;
    }
  }
  return choice;
}
