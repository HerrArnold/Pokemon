import { MINI_DECKS, MINI_DECK_CARDS as cards } from './mini-tcg-catalog.js';
import { cardOf, createMiniTcgMatch, energyUnits, maxHp, remainingHp, retreatCost } from './mini-tcg-match.js';
import { chooseMiniTcgAction } from './mini-tcg-opponent.js';
import { queueMiniOpponent } from './mini-tcg-opponent-motion.js';

const starterPreviews = ['BRS/26', 'BRS/94', 'BRS/8', 'BRS/79', 'DLR/3', 'DLR/75', 'MEG/75', 'MEG/56'];
const deckLabel = deck => deck.name + ' (' + deck.type + ')';
const deckLabels = Object.fromEntries(MINI_DECKS.map(deck => [deck.id, deckLabel(deck)]));
const h = value => escapeStat(String(value));
const backImage = () => path('cards/back.webp');
const back = () => '<img draggable="false" src="' + h(backImage()) + '" alt="">';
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

let root, match, stopOpponent, lastOptions, message, activeDrag;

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
  clearDrag();
  stopOpponent?.();
  stopOpponent = null;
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
  clearDrag();
  stopOpponent?.();
  stopOpponent = null;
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
    case 'bench': return 'Auf Bankplatz ' + (a.slot + 1) + ' spielen';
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
    default:
      if (prompt === 'starter') return 'Als aktives Pokémon aufstellen';
      if (prompt === 'openingBench' && a.kind === 'card') return 'Auf Bankplatz ' + (a.slot + 1) + ' aufstellen';
      return title ?? target;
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

function inspect(id, choices, prompt) {
  const buttons = choices.map(([a, i]) => button(i, actionName(a, prompt))).join('');
  showCardDetails(image(id, 'miniInspectCard'), buttons);
}

function showCardDetails(cardView, buttons) {
  const d = info(cardView + '<div class="miniModalActions">' + buttons + '</div>');
  bindChoices(d, true);
}

function inspectUnit(unit, choices) {
  const ordered = [
    ...unit.stack.slice().reverse().map((id, index) => ({ id, description: index ? 'Vorentwicklung' : 'Pokémon im Spiel' })),
    ...unit.energy.map(id => ({ id, description: 'Angehängte Energie' })),
  ];
  if (unit.tool) ordered.push({ id: unit.tool, description: 'Angehängte Pokémon-Ausrüstung' });
  if (ordered.length === 1) {
    showCardDetails(pokemonPreview(unit), choices.map(([a, i]) => button(i, actionName(a))).join(''));
    return;
  }

  const d = info('<div class="miniStackCarousel">' +
    '<button type="button" data-mini-prev aria-label="Vorherige Karte">‹</button>' +
    '<div class="miniCarouselCard"></div>' +
    '<button type="button" data-mini-next aria-label="Nächste Karte">›</button>' +
    '<p class="miniCarouselCaption" aria-live="polite"></p></div><div class="miniModalActions"></div>');
  const prev = d.querySelector('[data-mini-prev]');
  const next = d.querySelector('[data-mini-next]');
  const content = d.querySelector('.miniCarouselCard');
  const caption = d.querySelector('.miniCarouselCaption');
  const actions = d.querySelector('.miniModalActions');
  let current = 0;

  function show(index) {
    if (index < 0 || index >= ordered.length) return;
    current = index;
    const previousFocus = document.activeElement;
    const { id, description } = ordered[index];
    content.innerHTML = index === 0 ? pokemonPreview(unit) : image(id, 'miniInspectCard');
    caption.textContent = cards[id].name + ' · ' + description + ' · ' + (index + 1) + ' von ' + ordered.length;
    prev.disabled = index === 0;
    next.disabled = index === ordered.length - 1;
    if (prev.disabled && previousFocus === prev) next.focus();
    if (next.disabled && previousFocus === next) prev.focus();
    actions.innerHTML = index === 0 ? choices.map(([a, i]) => button(i, actionName(a))).join('') : '';
    bindChoices(actions, true);
  }

  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  d.onkeydown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  };
  show(0);
  next.focus();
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

function play(index, announcement) {
  if (!match?.decision) return;
  const { options, player, prompt } = match.decision;
  const a = options[index];
  if (announcement) message = announcement;
  else if (prompt === 'action') {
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

const energyBadge = {
  G: ['grass', 'Pflanze'], R: ['fire', 'Feuer'], W: ['water', 'Wasser'],
  L: ['lightning', 'Blitz'], P: ['psychic', 'Psycho'], F: ['fighting', 'Kampf'],
  D: ['darkness', 'Unlicht'], M: ['metal', 'Metall'], C: ['colorless', 'Farblos'],
  '*': ['any', 'beliebiger Typ'],
};

function stackLayers(unit) {
  return '<div class="miniStackLayers" aria-hidden="true">' +
    unit.stack.slice(0, -1).map((id, i, all) =>
      '<span class="miniStackLayer miniEvolutionLayer" style="--layer:' + (all.length - i) + '">' +
      image(id, '', true) + '</span>').join('') + '</div>';
}

function energyBadges(unit) {
  const symbols = unit.energy.flatMap(id => [...energyUnits(unit, id)]);
  if (!symbols.length) return '';
  const compact = symbols.length > 3;
  const badges = [];
  if (compact) {
    const counts = new Map();
    for (const symbol of symbols) counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
    badges.push(...counts);
  } else {
    badges.push(...symbols.map(symbol => [symbol, 1]));
  }
  return '<div class="miniEnergyCounts" role="group" aria-label="Angehängte Energien">' +
    badges.map(([symbol, count]) => {
      const [type, label] = energyBadge[symbol];
      const name = count > 1 ? count + ' Energie-Einheiten · ' + label : '1 Energie-Einheit · ' + label;
      return '<span class="miniEnergyCount' + (count > 1 ? ' miniEnergyGrouped' : '') +
        '" role="img" aria-label="' + h(name) + '" title="' + h(name) + '">' +
        '<span class="orb official" data-type="' + type + '" aria-hidden="true"></span>' +
        (count > 1 ? '<b aria-hidden="true">' + count + '</b>' : '') + '</span>';
    }).join('') + '</div>';
}

function pokemonMarkers(unit) {
  const damage = unit.damage ? '<span class="miniDamageMarker" role="img" aria-label="' +
    unit.damage + ' Schaden">' + unit.damage + '</span>' : '';
  const tool = unit.tool ? '<span class="miniToolArt" role="img" aria-label="' +
    h(cards[unit.tool].name) + '">' + image(unit.tool, '', true) + '</span>' : '';
  return damage + tool;
}

function pokemonDetails(unit) {
  const hp = Math.max(0, remainingHp(match.state, unit)) + ' von ' + maxHp(match.state, unit) + ' KP';
  return [hp, unit.damage ? unit.damage + ' Schaden' : '', unit.tool ? cards[unit.tool].name : '']
    .filter(Boolean).join(' · ');
}

function pokemonPreview(unit) {
  return '<div class="miniPreviewPokemon"><div class="miniPreviewImage" title="' + h(pokemonDetails(unit)) + '">' +
    image(unit.stack.at(-1), 'miniInspectCard') + pokemonMarkers(unit) + '</div>' + energyBadges(unit) + '</div>';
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
  const conditions = [unit.poison && 'Vergiftet', unit.confused && 'Verwirrt', unit.blockedTurn === match.state.turn && 'Attacke gesperrt'].filter(Boolean);
  const promote = actionsWhere(decision, a => decision.prompt === 'promote' && a.target === unit)[0];
  const showRetreat = player.index === 0 && index === -1 && match.state.turn > 0 && !match.state.result;
  const canRetreat = showRetreat && decision?.options.some(a => a.kind === 'retreat');
  const retreat = showRetreat ? '<button type="button" class="miniRetreat" data-mini-retreat aria-label="Rückzug · ' +
    retreatCost(unit) + ' Energie"' + (canRetreat ? '' : ' disabled') + '>↩ ' + retreatCost(unit) + '</button>' : '';
  const totalCards = unit.stack.length + unit.energy.length + Number(Boolean(unit.tool));
  const stackLabel = label + ' · ' + cards[id].name + (totalCards > 1 ? ' · ' + totalCards + ' Karten im Stapel' : '');
  return '<div class="' + cls + '"' + attributes + '><div class="miniSlotCard">' + stackLayers(unit) +
    '<button type="button" class="miniCardFace' + (promote ? ' miniTargetReady' : '') + '"' +
    (promote ? ' data-mini-choice="' + promote[1] + '"' : ' data-inspect') +
    ' aria-label="' + h(stackLabel) + '" title="' + h(pokemonDetails(unit)) + '">' + image(id) + '</button>' +
    pokemonMarkers(unit) + retreat + '</div>' + energyBadges(unit) +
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

const handActions = (decision, id, index) => actionsWhere(decision,
  a => a.card === id && a.index === index && ['action', 'starter', 'openingBench'].includes(decision.prompt));

function dropTarget(a, prompt, player) {
  if (prompt === 'starter') return '[data-seat="0"][data-slot="-1"]';
  if (a.kind === 'bench' || prompt === 'openingBench') return '[data-seat="0"][data-slot="' + a.slot + '"]';
  if (a.kind === 'stadium') return '.miniStadiumSpot';
  if (a.kind === 'play') return '.miniTrainerSpot';
  if (['attach', 'evolve', 'tool'].includes(a.kind)) {
    const slot = player.active === a.target ? -1 : player.bench.indexOf(a.target);
    return '[data-seat="0"][data-slot="' + slot + '"]';
  }
  return '';
}

function clearDrag() {
  if (!activeDrag) return;
  const { source, targets, ghost } = activeDrag;
  source.classList.remove('miniDragSource');
  for (const target of targets.keys()) target.classList.remove('miniDropTarget', 'miniDropReady');
  ghost?.remove();
  activeDrag = null;
}

function connectHandCard(control, id, choices, decision) {
  const targets = new Map();
  for (const [action, index] of choices) {
    const selector = dropTarget(action, decision.prompt, match.state.players[0]);
    if (selector) {
      const target = root.querySelector(selector);
      if (target) targets.set(target, index);
    }
  }

  let ignoreClick = false;
  control.onclick = event => {
    if (ignoreClick && event.detail) {
      ignoreClick = false;
      return;
    }
    inspect(id, choices, decision?.prompt);
  };
  if (targets.size === 0) return;
  control.classList.add('miniDraggable');

  control.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick = false;
    clearDrag();
    activeDrag = { source: control, targets, x: event.clientX, y: event.clientY, pointer: event.pointerId, target: null };
    control.setPointerCapture(event.pointerId);
  };

  function updateTarget(event) {
    const drag = activeDrag;
    drag.ghost.style.left = event.clientX + 'px';
    drag.ghost.style.top = event.clientY + 'px';
    const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-slot], .miniStadiumSpot, .miniTrainerSpot');
    const target = targets.has(hit) ? hit : null;
    if (target !== drag.target) {
      drag.target?.classList.remove('miniDropReady');
      target?.classList.add('miniDropReady');
      drag.target = target;
    }
  }

  control.onpointermove = event => {
    const drag = activeDrag;
    if (drag?.source !== control || drag.pointer !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    if (!drag.ghost && moved >= 7) {
      drag.ghost = control.querySelector('img').cloneNode();
      drag.ghost.className = 'miniDragGhost';
      drag.ghost.alt = '';
      document.body.append(drag.ghost);
      control.classList.add('miniDragSource');
      for (const target of targets.keys()) target.classList.add('miniDropTarget');
    }
    if (drag.ghost) updateTarget(event);
  };
  control.onpointerup = event => {
    const drag = activeDrag;
    if (drag?.source !== control || drag.pointer !== event.pointerId) return;
    if (drag.ghost) updateTarget(event);
    const selected = targets.get(drag.target);
    ignoreClick = Boolean(drag.ghost);
    clearDrag();
    if (selected !== undefined) play(selected);
  };
  function cancel(event) {
    if (activeDrag?.source === control && activeDrag.pointer === event.pointerId) clearDrag();
  }
  control.onpointercancel = cancel;
  control.onlostpointercapture = cancel;
}

function hand(player, decision) {
  return player.hand.map((id, index) => {
    const chosen = handActions(decision, id, index);
    const label = cards[id].name + (chosen.length ? ' · spielbar' : '');
    return '<button type="button" data-mini-hand="' + index + '" ' + (chosen.length ? 'class="miniCanPlay" ' : '') +
      'aria-label="' + h(label) + '">' + image(id) + '</button>';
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
  const own = match.state.players[0];
  root.querySelectorAll('[data-mini-hand]').forEach(control => {
    const index = Number(control.dataset.miniHand);
    const id = own.hand[index];
    connectHandCard(control, id, handActions(decision, id, index), decision);
  });

  root.querySelectorAll('[data-slot] [data-inspect]').forEach(control => {
    const box = control.closest('[data-slot]');
    const seat = Number(box.dataset.seat);
    const index = Number(box.dataset.slot);
    const player = match.state.players[seat];
    const unit = index === -1 ? player.active : player.bench[index];
    control.onclick = () => {
      const relevant = actionsWhere(decision, a => (seat === 0 && index === -1 && a.kind === 'attack') ||
        (a.target === unit && a.kind === 'ability'));
      inspectUnit(unit, relevant);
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
  clearDrag();
  stopOpponent?.();
  stopOpponent = null;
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
    '<span class="miniNote">' + h(note) + '</span></p><div class="miniMessageActions">' +
    basicButtons.map(([a, i]) => button(i, actionName(a, decision.prompt), 'primary')).join('') + finish + '</div></div>' +
    '<div class="miniField">' + prizeArea(foe, decision) + prizeArea(own, decision) +
    '<div class="miniOpponentHand" aria-label="Gegnerische Hand"><span aria-hidden="true">' + opponentCards +
    '</span><small>' + foe.hand.length + ' Handkarten</small></div>' +
    benchRow(foe, decision) + '<div class="miniOpponentActive" aria-label="Gegnerisches aktives Pokémon">' +
    slot(foe, -1, decision) + '</div><div class="miniFieldLine"></div>' + stadiumArea(state, decision) +
    '<div class="miniTrainerSpot">Trainerkarte spielen</div>' +
    '<div class="miniYourActive" aria-label="Dein aktives Pokémon">' + slot(own, -1, decision) + '</div>' +
    benchRow(own, decision) + piles(foe) + piles(own) +
    '<section class="miniHand" aria-label="Deine Hand"><div>' + (hand(own, decision) ||
    '<small>Keine Karten auf der Hand.</small>') + '</div></section></div>' + effectDialog(decision);
  bind(decision);
  if (d?.player === 1) stopOpponent = queueMiniOpponent(root, match, chooseMiniTcgAction, play, backImage());
}
