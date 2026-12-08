import { MINI_DECKS, MINI_DECK_CARDS as cards } from './mini-tcg-catalog.js';
import { cardOf, createMiniTcgMatch, maxHp, remainingHp } from './mini-tcg-match.js';
import { chooseMiniTcgAction } from './mini-tcg-opponent.js';

const starterPreviews = ['BRS/26', 'BRS/94', 'BRS/8', 'BRS/79', 'DLR/3', 'DLR/75', 'MEG/75', 'MEG/56'];
const deckLabel = deck => deck.name + ' (' + deck.type + ')';
const deckLabels = Object.fromEntries(MINI_DECKS.map(deck => [deck.id, deckLabel(deck)]));
const back = () => '<img draggable="false" src="' + escapeStat(path('cards/back.webp')) + '" alt="">';
const image = (id, cls = '') => '<img class="' + cls + '" draggable="false" decoding="async" src="' +
  escapeStat(cards[id].image) + '" alt="' + escapeStat(cards[id].name) + '">';
const h = value => escapeStat(String(value));

const prompts = {
  starter: 'Wähle dein aktives Basis-Pokémon.',
  openingBench: 'Wähle ein weiteres Basis-Pokémon für die Bank oder bestätige die Aufstellung.',
  mulliganDraw: 'Wähle, wie viele Zusatzkarten du für den gegnerischen Neustart ziehst.',
  prize: 'Wähle eine deiner verdeckten Preiskarten.',
  promote: 'Wähle dein neues aktives Pokémon.',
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
  forcedSwitch: 'Wähle ein Pokémon zum Einwechseln.',
  accelerate: 'Wähle ein Pokémon für die Energie.',
  discardAttached: 'Wähle eine angelegte Energie für den Ablagestapel.',
  transferAttached: 'Wähle eine angelegte Energie zum Verschieben.',
  evolutionDraw: 'Möchtest du die Fähigkeit einsetzen und Karten ziehen?',
  cyclone: 'Soll der Gegner sein aktives Pokémon wechseln?',
};

let root, match, timer, lastOptions, message, dragged;
const unitAt = (seat, slot) => slot === -1 ? match.state.players[seat].active : match.state.players[seat].bench[slot];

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
  function updatePreview(key) {
    const index = MINI_DECKS.findIndex(d => d.id === form.elements[key].value);
    const id = starterPreviews[index];
    form.querySelector('[data-deck-preview="' + key + '"]').innerHTML = image(id);
  }
  for (const key of ['own', 'opponent']) {
    updatePreview(key);
    form.elements[key].onchange = () => updatePreview(key);
  }
  form.onsubmit = event => {
    event.preventDefault();
    $('modal').close();
    start([form.elements.own.value, form.elements.opponent.value]);
  };
}

function start(decks) {
  dragged = null;
  lastOptions = decks;
  clearTimeout(timer);
  root?.remove();
  root = document.createElement('main');
  root.className = 'miniBoard';
  document.body.append(root);
  $('home').hidden = true;
  match = createMiniTcgMatch(decks, { first: Math.random() < 0.5 ? 0 : 1 });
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

function actionName(a) {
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
    case 'attach': return 'An ' + target + ' anlegen';
    case 'tool': return 'An ' + target + ' anlegen';
    case 'retreat': return 'Rückzug zu ' + target + ' · ' + a.payment.length + ' Energiekarten ablegen';
    case 'end': return 'Zug beenden';
    case 'pass': return 'Fertig';
    case 'confirm': return 'Fähigkeit einsetzen';
    case 'draw': return a.number ? a.number + (a.number === 1 ? ' Karte ziehen' : ' Karten ziehen') : 'Keine Karte ziehen';
    case 'prize': return 'Preiskarte ' + (a.index + 1);
    default: return title ?? target;
  }
}

function actionsWhere(decision, predicate) {
  return (decision?.options ?? []).flatMap((option, index) => predicate(option) ? [[option, index]] : []);
}

function button(index, label, cls = '') {
  return '<button type="button" class="' + cls + '" data-mini-choice="' + index + '">' + h(label) + '</button>';
}

function bindChoices(container, modal = false) {
  container.querySelectorAll('[data-mini-choice]').forEach(el => el.onclick = () => {
    if (modal) $('modal').close();
    play(Number(el.dataset.miniChoice));
  });
}

function inspect(id, choices) {
  const actions = choices.map(([action, i]) => button(i, actionName(action))).join('');
  const d = info(image(id, 'miniInspectCard') + '<div class="miniModalActions">' + actions + '</div>');
  bindChoices(d, true);
}

function play(index) {
  if (!match?.decision) return;
  const { options, player, prompt } = match.decision;
  const a = options[index];
  if (prompt === 'action' && a?.kind === 'attack') message = (player ? 'Computer · ' : 'Du · ') + a.attack.name;
  if (prompt === 'action' && a?.kind === 'end') message = '';
  match.dispatch(index);
  render();
}

function status() {
  const { result } = match.state;
  const d = match.decision;
  if (result) {
    const win = result.winner === null ? 'Unentschieden.' : result.winner ? 'Der Computer gewinnt.' : 'Du hast gewonnen.';
    return win + (result.reason === 'deck' ? ' Beim Nachziehen war das Deck leer.' : '');
  }
  if (d.player) return 'Der Computer ist am Zug.';
  if (d.prompt === 'action') return 'Du bist am Zug.';
  if (d.prompt.startsWith('beatScales:')) return 'Wähle das Drachen-Pokémon für ' + cards[d.prompt.split(':')[1]].name + '.';
  return prompts[d.prompt] ?? 'Wähle eine Option.';
}

function positions(player) {
  const slots = [[-1, player.active], ...player.bench.map((unit, i) => [i, unit])];
  return slots.map(([slot, unit]) => {
    const title = slot === -1 ? 'Aktiv' : 'Bank ' + (slot + 1);
    const cls = 'miniSlot' + (slot === -1 ? ' miniActive' : '');
    const attributes = ' data-seat="' + player.index + '" data-slot="' + slot + '"';
    if (!unit) return '<div class="' + cls + '"' + attributes + '><div class="miniEmpty">' + title + '</div></div>';
    const id = unit.stack.at(-1);
    const attached = [...unit.energy, ...(unit.tool ? [unit.tool] : [])].map(x => image(x)).join('');
    const status = [unit.poison && 'Vergiftet', unit.confused && 'Verwirrt', unit.blockedTurn === match.state.turn && 'Attacke gesperrt'].filter(Boolean).join(' · ');
    const kp = Math.max(0, remainingHp(match.state, unit)) + ' / ' + maxHp(match.state, unit) + ' KP';
    return '<div class="' + cls + '"' + attributes + '>' +
      '<button type="button" data-inspect aria-label="' + h(title + ' · ' + cards[id].name) + '">' + image(id) + '</button>' +
      '<div class="miniStackStatus"><b>' + kp + '</b>' + attached + '</div><small>' + title +
      (status ? ' · ' + status : '') + '</small></div>';
  }).join('');
}

function side(player, decision) {
  const prizes = player.prizes.map((_, i) => {
    const action = decision?.prompt === 'prize' && player.index === 0
      ? decision.options.findIndex(a => a.index === i) : -1;
    return action >= 0
      ? '<button type="button" class="miniPrize" data-mini-choice="' + action + '" aria-label="Preiskarte ' + (i + 1) + '">' + back() + '</button>'
      : '<span class="miniPrize" aria-hidden="true">' + back() + '</span>';
  }).join('');
  return '<section class="miniSide' + (player.index ? '' : ' miniOwn') + '"><div class="miniSideInfo"><h2>' +
    (player.index ? 'Computer' : 'Du') + ' · ' + h(deckLabels[player.deckId]) + '</h2><p>Deckstapel ' +
    player.deck.length + ' · Hand ' + player.hand.length + '</p>' + (player.discard.length ?
    '<button type="button" data-discard="' + player.index + '">Ablagestapel (' + player.discard.length + ')</button>'
    : '<p>Ablagestapel 0</p>') + '</div><div class="miniPositions">' + positions(player) +
    '</div><div class="miniPrices"><small>' + player.prizes.length + ' verdeckte Preise</small><div class="miniPrizeRow">' + prizes +
    '</div></div></section>';
}

const canDrag = a => ['attach', 'evolve', 'tool', 'bench'].includes(a.kind);

function hand(player, decision) {
  return player.hand.map((id, index) => {
    const chosen = actionsWhere(decision, a => a.card === id && a.index === index && (decision.prompt === 'action'
      || decision.prompt === 'starter' || decision.prompt === 'openingBench' || a.zone === 'hand'));
    return '<button type="button" data-mini-hand="' + index + '" ' + (chosen.length ? 'class="miniCanPlay" ' : '') + (chosen.some(([a]) => canDrag(a)) ? 'draggable="true" ' : '') +
      'aria-label="' + h(cards[id].name) + '">' + image(id) + '</button>';
  }).join('');
}

function choices(decision) {
  if (!decision || ['prize', 'starter', 'action'].includes(decision.prompt)) return '';
  if (decision.prompt === 'openingBench') {
    const i = decision.options.findIndex(o => o.kind === 'pass');
    return i === -1 ? '' : button(i, 'Aufstellung bestätigen', 'primary');
  }
  return '<div class="miniChoices">' + decision.options.map((a, index) => {
    if (!a.card && !a.target) return button(index, actionName(a));
    const id = a.card ?? a.target.stack.at(-1);
    return '<button type="button" data-mini-choice="' + index + '">' + image(id).replace(/ alt="[^"]*"/, ' alt=""') + '<span>' +
      h(actionName(a)) + '</span></button>';
  }).join('') + '</div>';
}

function bind(decision) {
  root.querySelector('[data-mini-leave]').onclick = leave;
  const restart = root.querySelector('[data-mini-restart]');
  if (restart) restart.onclick = () => { leave(); openMiniTcg(); };
  bindChoices(root);
  root.querySelectorAll('[data-discard]').forEach(b => b.onclick = () => {
    const p = match.state.players[Number(b.dataset.discard)];
    info('<h2>Ablagestapel</h2><div class="gallery">' + p.discard.map(id => image(id)).join('') + '</div>');
  });
  root.querySelector('[data-mini-stadium]')?.addEventListener('click', () => {
    inspect(match.state.stadium.id, actionsWhere(decision, a => a.kind === 'useStadium'));
  });
  root.querySelectorAll('[data-mini-hand]').forEach(b => {
    const index = Number(b.dataset.miniHand);
    const id = match.state.players[0].hand[index];
    const actions = actionsWhere(decision, a => a.card === id && a.index === index &&
      (decision.prompt === 'action' || decision.prompt === 'starter' || decision.prompt === 'openingBench' || a.zone === 'hand'));
    b.onclick = () => inspect(id, actions);
    if (b.draggable) {
      b.ondragstart = event => {
        dragged = index;
        event.dataTransfer.setData('text/plain', String(index));
        event.dataTransfer.effectAllowed = 'move';
      };
      b.ondragend = () => { dragged = null; };
    }
  });
  root.querySelectorAll('[data-slot]').forEach(box => {
    const seat = Number(box.dataset.seat);
    const slot = Number(box.dataset.slot);
    const unit = unitAt(seat, slot);
    const control = box.querySelector('[data-inspect]');
    if (control) control.onclick = () => {
      const relevant = actionsWhere(decision, a => (seat === 0 && slot === -1 && a.kind === 'attack') ||
        (a.target === unit && ['target', 'ability', 'retreat'].includes(a.kind)));
      inspect(unit.stack.at(-1), relevant);
    };
    if (seat) return;
    const drop = () => actionsWhere(decision, a => a.index === dragged && canDrag(a) &&
      (a.kind === 'bench' ? slot >= 0 && !unit : a.target === unit))[0]?.[1];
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
}

function render() {
  clearTimeout(timer);
  const state = match.state;
  const d = match.decision;
  const decision = d?.player === 0 ? d : null;
  const end = actionsWhere(decision, a => a.kind === 'end');
  const stadium = state.stadium ? '<button type="button" data-mini-stadium>Stadion · ' +
    h(cards[state.stadium.id].name) + '</button>' : '';
  root.innerHTML = '<header class="miniHeader"><h1>Kleines TCG</h1><button type="button" data-mini-leave>Zurück zur Arena</button></header>' +
    '<div class="miniMessage"><p role="status"><strong class="miniNotice">' + h(status()) + '</strong> ' + h(message) + ' ' +
    h(state.event?.kind === 'coin' ? (state.event.heads ? 'Kopf' : 'Zahl') : state.event?.kind === 'reveal' ? 'Gezeigt · ' + cards[state.event.id].name : '') + '</p>' +
    end.map(([a, i]) => button(i, actionName(a), 'primary')).join('') + (state.result ?
      '<button type="button" class="primary" data-mini-restart>Neue Partie</button>' : '') +
    '</div><div class="miniField">' + side(state.players[1], decision) +
    '<div class="miniMiddle">' + stadium + '</div>' + side(state.players[0], decision) +
    '<section class="miniHand" aria-label="Deine Hand">' + (hand(state.players[0], decision) || '<small>Keine Karten auf der Hand.</small>') +
    '</section>' + choices(decision) + '</div>';
  bind(decision);
  if (d?.player === 1) timer = setTimeout(() => play(chooseMiniTcgAction(match.state, match.decision)), 260);
}
