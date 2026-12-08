import { MINI_DECKS, MINI_DECK_CARDS as cards } from './mini-tcg-catalog.js';
import { cardOf, createMiniTcgMatch, maxHp, remainingHp, retreatCost } from './mini-tcg-match.js';
import { chooseMiniTcgAction } from './mini-tcg-opponent.js';

const starterPreviews = ['BRS/26', 'BRS/94', 'BRS/8', 'BRS/79', 'DLR/3', 'DLR/75', 'MEG/75', 'MEG/56'];
const deckLabel = deck => deck.name + ' (' + deck.type + ')';
const deckLabels = Object.fromEntries(MINI_DECKS.map(deck => [deck.id, deckLabel(deck)]));
const h = value => escapeStat(String(value));
const back = () => '<img draggable="false" src="' + h(path('cards/back.webp')) + '" alt="">';
const image = (id, cls = '', decorative = false) => '<img class="' + cls + '" draggable="false" decoding="async" src="' +
  h(cards[id].image) + '" alt="' + (decorative ? '' : h(cards[id].name)) + '">';

const prompts = {
  starter: 'Wähle dein aktives Basis-Pokémon.',
  openingBench: 'Wähle Basis-Pokémon für die Bank oder bestätige die Aufstellung.',
  mulliganDraw: 'Wähle, wie viele Zusatzkarten du für den gegnerischen Neustart ziehst.',
  prize: 'Wähle links eine deiner verdeckten Preiskarten.',
  promote: 'Wähle dein neues aktives Pokémon auf der Bank.',
  rareCandy: 'Wähle das Basis-Pokémon und seine Phase-2-Entwicklung.',
  searchBench: 'Wähle ein Basis-Pokémon für deine Bank.',
  searchHand: 'Wähle eine Karte für deine Hand.',
  searchEnergyAttach: 'Wähle eine Energie zum Anlegen.',
  searchEvolution: 'Wähle eine Entwicklung aus deinem Deck.',
  recon: 'Wähle eine der obersten Karten für deine Hand.',
  discard: 'Wähle eine Handkarte für deinen Ablagestapel.',
  bottom: 'Wähle eine Handkarte für die Unterseite des Decks.',
  recover: 'Wähle eine Karte aus deinem Ablagestapel.',
  recoverEnergy: 'Wähle eine Energie aus deinem Ablagestapel.',
  recycle: 'Wähle eine Karte zum Zurückmischen.',
  gust: 'Wähle ein gegnerisches Bank-Pokémon zum Einwechseln.',
  snipe: 'Wähle das Ziel der Attacke.',
  returnBench: 'Wähle ein gegnerisches Bank-Pokémon zum Zurückmischen.',
  switch: 'Wähle ein Pokémon zum Einwechseln.',
  forcedSwitch: 'Wähle das Bank-Pokémon, das du einwechselst.',
  accelerate: 'Wähle ein Pokémon für die Energie.',
  discardAttached: 'Wähle eine angelegte Energie für den Ablagestapel.',
  transferAttached: 'Wähle eine angelegte Energie zum Verschieben.',
};

let root, match, timer, lastOptions, message, dragged;

export function openMiniTcg() {
  const options = MINI_DECKS.map(d => '<option value="' + d.id + '">' + h(deckLabel(d)) + '</option>').join('');
  const select = (key, label) => '<div><label>' + label + '<select name="' + key + '">' + options +
    '</select></label><div data-deck-preview="' + key + '" class="miniDeckPreview"></div></div>';
  const modal = info('<form class="miniDecks"><h2>Kleines TCG</h2><p>30 Karten · 3 Preise · 3 Bankplätze · 4 Starthandkarten</p>' +
    '<div class="miniDeckSelect">' + select('own', 'Dein Deck') + select('opponent', 'Deck des Computers') +
    '</div><button type="submit" class="primary">Partie starten</button></form>');
  const form = modal.querySelector('form');
  form.elements.own.value = lastOptions?.[0] ?? 'fire';
  form.elements.opponent.value = lastOptions?.[1] ?? 'solrock';
  for (const key of ['own', 'opponent']) {
    const update = () => {
      const index = MINI_DECKS.findIndex(d => d.id === form.elements[key].value);
      form.querySelector('[data-deck-preview="' + key + '"]').innerHTML = image(starterPreviews[index]);
    };
    update();
    form.elements[key].onchange = update;
  }
  form.onsubmit = event => {
    event.preventDefault();
    $('modal').close();
    start([form.elements.own.value, form.elements.opponent.value]);
  };
}

function start(decks, tiebreaker = false) {
  lastOptions = decks;
  dragged = null;
  clearTimeout(timer);
  root?.remove();
  root = document.createElement('main');
  root.className = 'miniBoard';
  document.body.append(root);
  $('home').hidden = true;
  match = createMiniTcgMatch(decks, { first: Math.random() < 0.5 ? 0 : 1, tiebreaker });
  message = '';
  render();
}

function leave() {
  clearTimeout(timer);
  match = null;
  root.remove();
  root = null;
  $('home').hidden = false;
}

function actionName(a, prompt) {
  const title = a.card && cards[a.card]?.name;
  const target = a.target && cardOf(a.target).name;
  switch (a.kind) {
    case 'attack': return a.attack.name;
    case 'ability': return cards[a.card].ability;
    case 'play':
    case 'stadium': return title + ' spielen';
    case 'useStadium': return 'Stadion einsetzen';
    case 'bench': return 'Auf die Bank spielen';
    case 'evolve': return target + ' zu ' + title + ' entwickeln';
    case 'attach':
    case 'tool': return 'An ' + target + ' anlegen';
    case 'end': return 'Zug beenden';
    case 'pass':
      if (['cyclone', 'evolutionDraw'].includes(prompt)) return 'Nein, auslassen';
      if (prompt === 'openingBench') return 'Aufstellung bestätigen';
      return 'Auswahl abschliessen';
    case 'confirm': return 'Ja, einsetzen';
    case 'draw': return a.number ? a.number + (a.number === 1 ? ' Karte ziehen' : ' Karten ziehen') : 'Keine Karte ziehen';
    default: return title ?? target;
  }
}

function actionsWhere(decision, predicate) {
  return (decision?.options ?? []).flatMap((option, index) => predicate(option) ? [[option, index]] : []);
}

function button(index, label, cls = '', body = '') {
  return '<button type="button" class="' + cls + '" data-mini-choice="' + index + '">' + body + h(label) + '</button>';
}

function bindChoices(container, close = false) {
  container.querySelectorAll('[data-mini-choice]').forEach(el => el.onclick = () => {
    if (close) $('modal').close();
    play(Number(el.dataset.miniChoice));
  });
}

function inspect(id, choices) {
  const buttons = choices.map(([a, i]) => button(i, actionName(a))).join('');
  const d = info(image(id, 'miniInspectCard') + '<div class="miniModalActions">' + buttons + '</div>');
  bindChoices(d, true);
}

function retreatDialog(actions, active) {
  const candidates = new Map();
  for (const [a, index] of actions) {
    if (!candidates.has(a.target)) candidates.set(a.target, []);
    candidates.get(a.target).push([a.payment, index]);
  }
  const targets = [...candidates.keys()];
  const cost = retreatCost(active);
  const readableCost = cost ? cost + (cost === 1 ? ' Energie-Einheit ablegen.' : ' Energie-Einheiten ablegen.') : 'Der Rückzug kostet keine Energie.';
  const d = info('<h2>Rückzug von ' + h(cardOf(active).name) + '</h2><p>' + h(readableCost) + '</p>' +
    '<p>Wähle dein neues aktives Pokémon.</p><div class="miniChoices">' + targets.map((target, i) =>
      '<button type="button" data-retreat-target="' + i + '">' + image(target.stack.at(-1), '', true) + h(cardOf(target).name) + '</button>').join('') + '</div>');
  d.querySelectorAll('[data-retreat-target]').forEach(el => el.onclick = () => {
    const options = candidates.get(targets[Number(el.dataset.retreatTarget)]);
    if (options.length === 1) {
      $('modal').close();
      play(options[0][1]);
      return;
    }
    const payments = options.map(([payment, index]) => {
      const ids = payment.map(i => active.energy[i]);
      return button(index, ids.map(id => cards[id].name).join(' + '), '', '<span class="miniPaymentCards">' + ids.map(id => image(id, '', true)).join('') + '</span>');
    }).join('');
    d.innerHTML = '<h2>Energien für den Rückzug</h2><p>' + h(readableCost) + '</p><div class="miniChoices">' + payments + '</div>';
    bindChoices(d, true);
  });
}

function play(index) {
  if (!match?.decision) return;
  const { options, player, prompt } = match.decision;
  const a = options[index];
  if (prompt === 'action') {
    if (a.kind === 'attack') message = (player ? 'Computer · ' : 'Du · ') + a.attack.name;
    else if (a.kind === 'retreat') message = cardOf(a.target).name + ' rückt nach.';
    else message = '';
  }
  match.dispatch(index);
  render();
}

function promptText(decision) {
  const source = cards[decision.source];
  if (decision.prompt === 'cyclone' || decision.prompt === 'evolutionDraw') {
    return 'Möchtest du die Fähigkeit «' + source.ability + '» von ' + source.name + ' einsetzen?';
  }
  if (decision.prompt.startsWith('beatScales:')) {
    return 'Wähle das Drachen-Pokémon für ' + cards[decision.prompt.split(':')[1]].name + '.';
  }
  return prompts[decision.prompt] ?? 'Wähle eine Option.';
}

function status() {
  const { result } = match.state;
  const d = match.decision;
  if (result) {
    if (result.winner === null) return 'Gleichstand. Ein Entscheidungsspiel bestimmt den Sieger.';
    const win = result.winner ? 'Der Computer gewinnt.' : 'Du hast gewonnen.';
    if (result.reason === 'deck') return win + ' Beim Nachziehen war das Deck leer.';
    if (result.reason === 'tiebreaker') return win + ' Der Preisvorsprung entscheidet.';
    return win;
  }
  if (d.player) return 'Der Computer ist am Zug.';
  return d.prompt === 'action' ? 'Du bist am Zug.' : promptText(d);
}

function effectDialog(decision) {
  if (!decision?.source) return '';
  const id = decision.source;
  const actual = decision.options.map((a, index) => {
    const id = a.card ?? a.target?.stack.at(-1);
    return button(index, actionName(a, decision.prompt), a.kind === 'confirm' ? 'primary' : '',
      id ? '<span>' + image(id, '', true) + '</span>' : '');
  }).join('');
  return '<dialog class="miniEffectDialog" aria-labelledby="miniEffectTitle"><div class="miniEffectLayout">' +
    image(id, 'miniEffectCard') + '<section><h2 id="miniEffectTitle">' + h(promptText(decision)) + '</h2>' +
    (decision.prompt === 'cyclone' ? '<p>Der Gegner wählt eines seiner Bank-Pokémon als neues aktives Pokémon.</p>' : '') +
    '<div class="miniChoices">' + actual + '</div></section></div></dialog>';
}

function slot(player, index, decision) {
  const unit = index === -1 ? player.active : player.bench[index];
  const label = index === -1 ? 'Aktiv' : 'Bank ' + (index + 1);
  const cls = 'miniSlot' + (index === -1 ? ' miniActive' : '');
  const attributes = ' data-seat="' + player.index + '" data-slot="' + index + '"';
  if (!unit) return '<div class="' + cls + '"' + attributes + '><div class="miniEmpty">' + label + '</div></div>';
  if (player.index === 1 && match.state.turn === 0) {
    return '<div class="' + cls + '"' + attributes + '><div class="miniCovered">' + back() + '</div><small>' + label + '</small></div>';
  }
  const id = unit.stack.at(-1);
  const attached = [...unit.energy, ...(unit.tool ? [unit.tool] : [])].map(x => image(x)).join('');
  const conditions = [unit.poison && 'Vergiftet', unit.confused && 'Verwirrt', unit.blockedTurn === match.state.turn && 'Attacke gesperrt'].filter(Boolean);
  const hp = Math.max(0, remainingHp(match.state, unit)) + ' / ' + maxHp(match.state, unit) + ' KP';
  const promote = actionsWhere(decision, a => decision.prompt === 'promote' && a.target === unit)[0];
  const showRetreat = player.index === 0 && index === -1 && match.state.turn > 0 && !match.state.result;
  const canRetreat = showRetreat && decision?.options.some(a => a.kind === 'retreat');
  const retreat = showRetreat ? '<button type="button" class="miniRetreat" data-mini-retreat aria-label="Rückzug · ' +
    retreatCost(unit) + ' Energie"' + (canRetreat ? '' : ' disabled') + '>↩ ' + retreatCost(unit) + '</button>' : '';
  return '<div class="' + cls + '"' + attributes + '><div class="miniSlotCard">' +
    '<button type="button" class="miniCardFace' + (promote ? ' miniTargetReady' : '') + '"' +
    (promote ? ' data-mini-choice="' + promote[1] + '"' : ' data-inspect') +
    ' aria-label="' + h(label + ' · ' + cards[id].name) + '">' + image(id) + '</button>' + retreat + '</div>' +
    '<div class="miniStackStatus"><b>' + hp + '</b>' + attached + '</div>' +
    (conditions.length ? '<small>' + h(conditions.join(' · ')) + '</small>' : '') + '</div>';
}

function benchRow(player, decision) {
  return '<div class="miniBench ' + (player.index ? 'miniOpponentBench' : 'miniYourBench') + '" aria-label="' +
    (player.index ? 'Gegnerische Bank' : 'Deine Bank') + '">' + player.bench.map((_, i) => slot(player, i, decision)).join('') + '</div>';
}

function prizeArea(player, decision) {
  const owner = player.index ? 'Computer' : 'Du';
  const prizes = player.prizes.map((_, i) => {
    const index = decision?.prompt === 'prize' && player.index === 0
      ? decision.options.findIndex(a => a.index === i) : -1;
    if (index >= 0) return '<button type="button" class="miniPrize" data-mini-choice="' + index +
      '" aria-label="Preiskarte ' + (i + 1) + '">' + back() + '</button>';
    return '<span class="miniPrize" aria-hidden="true">' + back() + '</span>';
  }).join('');
  return '<section class="miniPrices ' + (player.index ? 'miniOpponentPrices' : 'miniYourPrices') + '"><h2>' + owner +
    ' · ' + h(deckLabels[player.deckId]) + '</h2><div class="miniPrizeRow">' + prizes + '</div><small>' +
    player.prizes.length + ' Preiskarten</small></section>';
}

function piles(player) {
  const label = player.index ? 'Computer' : 'Du';
  const side = player.index ? 'miniOpponent' : 'miniYour';
  const deck = '<div class="miniPile ' + side + 'Deck" aria-label="' + label + ' · Deckstapel"><span class="miniPileFace">' +
    (player.deck.length ? back() : '<span class="miniEmptyPile"></span>') + '<b>' + player.deck.length + '</b></span><small>Deckstapel</small></div>';
  const top = player.discard.at(-1);
  const discard = '<button type="button" class="miniPile ' + side + 'Discard" data-discard="' + player.index +
    '" aria-label="' + label + ' · Ablagestapel (' + player.discard.length + ')"><span class="miniPileFace">' +
    (top ? image(top, '', true) : '<span class="miniEmptyPile"></span>') + '<b>' + player.discard.length +
    '</b></span><small>Ablagestapel</small></button>';
  return deck + discard;
}

function stadiumArea(state, decision) {
  if (!state.stadium) {
    return '<div class="miniStadiumSpot"><span class="miniEmptyPile"></span><small>Stadion</small></div>';
  }
  const { id } = state.stadium;
  const enabled = actionsWhere(decision, a => a.kind === 'useStadium').length > 0;
  return '<div class="miniStadiumSpot"><button type="button" data-mini-stadium class="miniStadiumCard' +
    (enabled ? ' miniTargetReady' : '') + '" aria-label="Stadion · ' + h(cards[id].name) + '">' +
    image(id) + '</button><small>Stadion</small></div>';
}

const canDrag = a => ['attach', 'evolve', 'tool', 'bench'].includes(a.kind);
const handActions = (decision, id, index) => actionsWhere(decision,
  a => a.card === id && a.index === index && ['action', 'starter', 'openingBench'].includes(decision.prompt));

function hand(player, decision) {
  return player.hand.map((id, index) => {
    const chosen = handActions(decision, id, index);
    const label = cards[id].name + (chosen.length ? ' · spielbar' : '');
    return '<button type="button" data-mini-hand="' + index + '" ' + (chosen.length ? 'class="miniCanPlay" ' : '') +
      (chosen.some(([a]) => canDrag(a)) ? 'draggable="true" ' : '') + 'aria-label="' + h(label) + '">' + image(id) + '</button>';
  }).join('');
}

function bind(decision) {
  root.querySelector('[data-mini-leave]').onclick = leave;
  const restart = root.querySelector('[data-mini-restart]');
  if (restart) restart.onclick = () => { leave(); openMiniTcg(); };
  const tiebreak = root.querySelector('[data-mini-tiebreak]');
  if (tiebreak) tiebreak.onclick = () => start(lastOptions, true);
  bindChoices(root);
  root.querySelectorAll('[data-discard]').forEach(b => b.onclick = () => {
    const player = match.state.players[Number(b.dataset.discard)];
    info('<h2>Ablagestapel</h2>' + (player.discard.length ?
      '<div class="gallery">' + player.discard.slice().reverse().map(id => image(id)).join('') + '</div>' :
      '<p>Der Ablagestapel ist leer.</p>'));
  });
  root.querySelector('[data-mini-stadium]')?.addEventListener('click', () => {
    inspect(match.state.stadium.id, actionsWhere(decision, a => a.kind === 'useStadium'));
  });
  root.querySelector('[data-mini-retreat]:not(:disabled)')?.addEventListener('click', () =>
    retreatDialog(actionsWhere(decision, a => a.kind === 'retreat'), match.state.players[0].active));
  root.querySelectorAll('[data-mini-hand]').forEach(b => {
    const index = Number(b.dataset.miniHand);
    const id = match.state.players[0].hand[index];
    b.onclick = () => inspect(id, handActions(decision, id, index));
    if (b.draggable) {
      b.ondragstart = event => {
        dragged = index;
        event.dataTransfer.setData('text/plain', String(index));
        event.dataTransfer.effectAllowed = 'move';
      };
      b.ondragend = () => {
        dragged = null;
        root?.querySelectorAll('.miniDropReady').forEach(el => el.classList.remove('miniDropReady'));
      };
    }
  });

  root.querySelectorAll('[data-slot]').forEach(box => {
    const seat = Number(box.dataset.seat);
    const index = Number(box.dataset.slot);
    const player = match.state.players[seat];
    const unit = index === -1 ? player.active : player.bench[index];
    const control = box.querySelector('[data-inspect]');
    if (control) control.onclick = () => {
      const relevant = actionsWhere(decision, a => (seat === 0 && index === -1 && a.kind === 'attack') ||
        (a.target === unit && a.kind === 'ability'));
      inspect(unit.stack.at(-1), relevant);
    };
    if (seat) return;
    const drop = () => actionsWhere(decision, a => a.index === dragged && canDrag(a) &&
      (a.kind === 'bench' ? index >= 0 && !unit : a.target === unit))[0]?.[1];
    box.ondragover = event => {
      if (drop() === undefined) return;
      event.preventDefault();
      box.classList.add('miniDropReady');
    };
    box.ondragleave = () => box.classList.remove('miniDropReady');
    box.ondrop = event => {
      const index = drop();
      dragged = null;
      box.classList.remove('miniDropReady');
      if (index === undefined) return;
      event.preventDefault();
      play(index);
    };
  });

  const dialog = root.querySelector('.miniEffectDialog');
  if (dialog) {
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      const pass = decision.options.findIndex(o => o.kind === 'pass');
      if (pass >= 0) play(pass);
    });
    if ($('modal').open) $('modal').close();
    dialog.showModal();
  }
}

function attackText(report) {
  if (!report) return '';
  if (report.counters !== undefined) return report.target + ' · ' + report.counters +
    (report.counters === 1 ? ' Schadensmarke' : ' Schadensmarken');
  let detail = String(report.base);
  if (report.bonus) detail = '(' + detail + ' + ' + report.bonus + ' Bonus)';
  if (report.weakness > 1) detail += ' × 2 Schwäche';
  if (report.resistance) detail += ' − ' + report.resistance + ' Resistenz';
  if (report.after) detail += ' + ' + report.after + ' Effekt';
  return report.target + ' · ' + report.total + ' Schaden' + (detail === String(report.base) ? '' : ' (' + detail + ')');
}

function render() {
  clearTimeout(timer);
  const state = match.state;
  const [own, foe] = state.players;
  const d = match.decision;
  const decision = d?.player === 0 ? d : null;
  const basicButtons = actionsWhere(decision, a => a.kind === 'end' || decision.prompt === 'mulliganDraw' ||
    (decision.prompt === 'openingBench' && a.kind === 'pass'));
  const event = state.event?.kind === 'coin' ? (state.event.heads ? 'Kopf' : 'Zahl')
    : state.event?.kind === 'reveal' ? 'Gezeigt · ' + cards[state.event.id].name : '';
  const note = [message, event, attackText(state.attackResult)].filter(Boolean).join(' · ');
  const finish = state.result ? (state.result.winner === null
    ? '<button type="button" class="primary" data-mini-tiebreak>Entscheidungsspiel starten</button>'
    : '<button type="button" class="primary" data-mini-restart>Neue Partie</button>') : '';
  const opponentCards = Array.from({ length: Math.min(6, foe.hand.length) }, back).join('');

  root.innerHTML = '<header class="miniHeader"><h1>' + (state.tiebreaker ? 'Kleines TCG · Entscheidungsspiel' : 'Kleines TCG') +
    '</h1><button type="button" data-mini-leave>Zurück zur Arena</button></header>' +
    '<div class="miniMessage"><p role="status"><strong class="miniNotice">' + h(status()) + '</strong>' +
    (note ? '<span class="miniNote">' + h(note) + '</span>' : '') + '</p><div class="miniMessageActions">' +
    basicButtons.map(([a, i]) => button(i, actionName(a, decision.prompt), 'primary')).join('') + finish + '</div></div>' +
    '<div class="miniField">' + prizeArea(foe, decision) + prizeArea(own, decision) +
    '<div class="miniOpponentHand" aria-label="Gegnerische Hand"><span aria-hidden="true">' + opponentCards +
    '</span><small>' + foe.hand.length + ' Handkarten</small></div>' +
    benchRow(foe, decision) + '<div class="miniOpponentActive" aria-label="Gegnerisches aktives Pokémon">' +
    slot(foe, -1, decision) + '</div><div class="miniFieldLine"></div>' + stadiumArea(state, decision) +
    '<div class="miniYourActive" aria-label="Dein aktives Pokémon">' + slot(own, -1, decision) + '</div>' +
    benchRow(own, decision) + piles(foe) + piles(own) +
    '<section class="miniHand" aria-label="Deine Hand"><div>' + (hand(own, decision) ||
    '<small>Keine Karten auf der Hand.</small>') + '</div></section></div>' + effectDialog(decision);
  bind(decision);
  if (d?.player === 1) timer = setTimeout(() => play(chooseMiniTcgAction(match.state, match.decision)), 260);
}
