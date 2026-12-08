import { MINI_TCG_TEST_DECKS } from './mini-tcg-setup.js';
import { applyMiniTcgAction, createMiniTcgGame, miniTcgLegalActions } from './mini-tcg-turns.js';

const ACTIVE = -1;
const BACK = 'cards/back.webp';
const energyCards = {
  HS116: { name: 'Feuer-Energie', image: 'cards/HS116.webp' },
  HS117: { name: 'Wasser-Energie', image: 'cards/HS117.webp' }
};
const cardInfo = card => energyCards[card.cardId] ?? MESEngine.cards[card.cardId];
const cardImage = (card, cls = '') => {
  const definition = cardInfo(card);
  return `<img class="${cls}" draggable="false" src="${escapeStat(path(definition.image))}" alt="${escapeStat(definition.name)}">`;
};
const cardBack = () => `<img draggable="false" src="${path(BACK)}" alt="">`;

let root, game, timer, dragId, message, lastOptions;

export function openMiniTcg() {
  const options = Object.entries(MINI_TCG_TEST_DECKS).map(([id,deck]) =>
    `<option value="${id}">${escapeStat(deck.name)}</option>`).join('');
  const d = info(`<form class="miniDecks"><h2>Kleines TCG</h2>
    <p>30 Karten · 3 Preise · 4 Starthandkarten</p>
    <label>Dein Deck<select name="own">${options}</select></label>
    <label>Deck des Computers<select name="opponent">${options}</select></label>
    <button type="submit" class="primary">Testpartie starten</button></form>`);
  const form = d.querySelector('form');
  form.elements.opponent.value = lastOptions?.[1] ?? 'schiggy';
  form.elements.own.value = lastOptions?.[0] ?? 'glumanda';
  form.onsubmit = event => {
    event.preventDefault();
    const decks = [form.elements.own.value,form.elements.opponent.value];
    $('modal').close();
    start(decks);
  };
}

function start(decks) {
  lastOptions = decks;
  dragId = null;
  clearTimeout(timer);
  root?.remove();
  root = document.createElement('main');
  root.className = 'miniBoard';
  document.body.append(root);
  $('home').hidden = true;
  game = createMiniTcgGame(decks,Math.random() < 0.5 ? 0 : 1);
  message = '';
  render();
}

function leave() {
  clearTimeout(timer);
  game = null;
  dragId = null;
  root.remove();
  root = null;
  $('home').hidden = false;
}

function statusText() {
  if (game.phase==='setup') {
    const own = miniTcgLegalActions(game,0);
    if (own.some(action=>action.kind==='redraw')) return 'Ziehe neu, bis du ein Basis-Pokémon auf der Hand hast.';
    if (own.length) return 'Wähle dein aktives Basis-Pokémon aus der Hand.';
    return 'Der Computer wählt sein Start-Pokémon.';
  }
  if (game.phase==='prize') return game.turn===0 ? 'Wähle eine deiner verdeckten Preiskarten.' : 'Der Computer nimmt einen Preis.';
  if (game.phase==='promote') return game.turn===1 ? 'Wähle ein Pokémon von deiner Bank.' : 'Der Computer wählt ein neues aktives Pokémon.';
  if (game.phase==='finished') {
    const reason={ prizes:'Alle drei Preise wurden gezogen.', 'empty-deck':'Beim Nachziehen war das Deck leer.',
      'no-pokemon':'Es konnte kein Pokémon nachrücken.' }[game.endReason];
    return (game.winner===0?'Du hast gewonnen. ':'Der Computer gewinnt. ')+reason;
  }
  return game.turn===0?'Du bist am Zug.':'Der Computer ist am Zug.';
}

function activeName(stack) {
  return cardInfo(stack.cards.at(-1)).name;
}

function targetName(player, slot) {
  const stack=slot===ACTIVE ? player.active : player.bench?.[slot];
  const place=slot===ACTIVE ? 'Aktiv' : 'Bank '+(slot+1);
  return stack ? place+' · '+activeName(stack) : place;
}

function positions(player,seat) {
  const slots = [[ACTIVE,player.active],...(player.bench ?? [null,null,null]).map((stack,i)=>[i,stack])];
  return slots.map(([slot,stack])=>{
    const title = slot===ACTIVE?'Aktiv':'Bank '+(slot+1);
    if (!stack) return `<div class="miniSlot${slot===ACTIVE?' miniActive':''}" data-seat="${seat}" data-slot="${slot}"><div class="miniEmpty">${title}</div></div>`;
    const card=stack.cards.at(-1),info=cardInfo(card);
    const energy=stack.energy.map(e=>`<img alt="${escapeStat(cardInfo(e).name)}" src="${path(cardInfo(e).image)}">`).join('');
    return `<div class="miniSlot${slot===ACTIVE?' miniActive':''}" data-seat="${seat}" data-slot="${slot}">
      <button type="button" data-inspect aria-label="${escapeStat(targetName(player,slot))}">${cardImage(card)}</button>
      <div class="miniStackStatus"><b>${Math.max(0,info.hp-stack.damage)} / ${info.hp} KP</b>${energy}</div><small>${title}</small></div>`;
  }).join('');
}

function side(player,seat,legal) {
  const prizeCount = player.prizes?.length ?? 0;
  const prizes=Array.from({length:prizeCount},(_,i)=>{
    if(seat===1) return `<span class="miniPrize" aria-hidden="true">${cardBack()}</span>`;
    const ready=legal.some(action=>action.kind==='prize'&&action.index===i);
    return `<button type="button" class="miniPrize" data-mini-prize="${i}" aria-label="Preiskarte ${i+1} nehmen"${ready?'':' disabled'}>${cardBack()}</button>`;
  }).join('');
  return `<section class="miniSide${seat===0?' miniOwn':''}">
    <div class="miniSideInfo"><h2>${seat===0?'Du':'Computer'} · ${escapeStat(MINI_TCG_TEST_DECKS[player.deckId].name)}</h2>
    <p>Deck ${player.deck.length} · Hand ${player.hand.length}</p>
    ${player.discard?.length?`<button data-discard="${seat}">Ablage (${player.discard.length})</button>`:'<p>Ablage 0</p>'}</div>
    <div class="miniPositions">${positions(player,seat)}</div>
    <div class="miniPrices"><small>${prizeCount} verdeckte Preise</small><div class="miniPrizeRow">${prizes}</div></div></section>`;
}

function describe(action) {
  switch (action.kind) {
    case 'starter': return 'Als aktives Pokémon wählen';
    case 'bench': return 'Auf Bankplatz '+(action.slot+1)+' spielen';
    case 'attach': return 'Energie anhängen · '+targetName(game.players[0],action.slot);
    case 'evolve': return 'Entwickeln · '+targetName(game.players[0],action.slot);
    case 'potion': return '30 Schaden heilen · '+targetName(game.players[0],action.slot);
    case 'switch': return 'Einwechseln · '+targetName(game.players[0],action.slot);
    case 'promote': return 'Als aktives Pokémon einsetzen';
  }
}

function inspect(card,actions,attacks=false) {
  const definition=cardInfo(card);
  const buttons=actions.map((action,i)=>`<button type="button" data-card-action="${i}">${escapeStat(describe(action))}</button>`).join('');
  const hits = attacks ? MESCardActions.attackButtons(definition,index=>
    miniTcgLegalActions(game,0).some(action=>action.kind==='attack'&&action.index===index)) : '';
  const cardView=attacks
    ? `<div class="mesInspect"><div class="attackCard">${cardImage(card,'big')}${hits}</div></div>`
    : cardImage(card,'miniInspectCard');
  const d=info(cardView+(buttons?`<div class="miniModalActions">${buttons}</div>`:''),attacks?'mesInspectModal':undefined);
  d.querySelectorAll('[data-card-action]').forEach(button=>button.onclick=()=>{ $('modal').close(); play(0,actions[Number(button.dataset.cardAction)]); });
  d.querySelectorAll('[data-attack]').forEach(button=>button.onclick=()=>{ $('modal').close(); play(0,{kind:'attack',index:Number(button.dataset.attack)}); });
}

function play(seat,action) {
  if (!game||!applyMiniTcgAction(game,seat,action)) return;
  if (action.kind==='attack') {
    const attack=game.lastAttack;
    const coin=attack.heads===null?'':attack.heads?' · Kopf':' · Zahl';
    message=attack.name+' · '+attack.damage+' Schaden'+coin+(attack.knockout?' · K. o.':'');
  } else if (action.kind==='attach') message=(seat===0?'Du hast':'Der Computer hat')+' Energie angehängt.';
  else if (action.kind==='evolve') message=activeName(action.slot===ACTIVE?game.players[seat].active:game.players[seat].bench[action.slot])+' wurde entwickelt.';
  else if (action.kind==='prize') message=(seat===0?'Du hast':'Der Computer hat')+' eine Preiskarte genommen.';
  else if (action.kind==='end'||action.kind==='redraw') message='';
  render();
}

function computerChoice(actions) {
  for (const kind of ['starter','redraw','prize','promote']) {
    const action=actions.find(a=>a.kind===kind);
    if (action) return action;
  }
  for (const kind of ['evolve','potion','attach']) {
    const action=actions.find(a=>a.kind===kind&&a.slot===ACTIVE);
    if (action) return action;
  }
  const other=actions.find(a=>a.kind==='bench');
  if (other) return other;
  const pokemon=cardInfo(game.players[1].active.cards.at(-1));
  const attacks=actions.filter(a=>a.kind==='attack')
    .sort((a,b)=>pokemon.attacks[b.index].damage-pokemon.attacks[a.index].damage);
  if (attacks.length) return attacks[0];
  const swap=actions.find(a=>a.kind==='switch'&&cardInfo(game.players[1].bench[a.slot].cards.at(-1)).attacks.some(move=>
    game.players[1].bench[a.slot].energy.length>=move.cost));
  return swap??actions.find(a=>a.kind==='end');
}

function dropAction(legal,slot) {
  return legal.find(action=>action.card===dragId&&action.slot===slot);
}

function bindEvents(legal) {
  root.querySelector('[data-mini-leave]').onclick=leave;
  const restart=root.querySelector('[data-mini-restart]');
  if (restart) restart.onclick=()=>{leave();openMiniTcg();};
  const end=root.querySelector('[data-mini-end]');
  if (end) end.onclick=()=>play(0,{kind:'end'});
  const redraw=root.querySelector('[data-mini-redraw]');
  if (redraw) redraw.onclick=()=>play(0,{kind:'redraw'});
  root.querySelectorAll('[data-mini-prize]:not([disabled])').forEach(b=>b.onclick=()=>play(0,{kind:'prize',index:Number(b.dataset.miniPrize)}));
  root.querySelectorAll('[data-discard]').forEach(b=>b.onclick=()=>{
    const p=game.players[Number(b.dataset.discard)];
    info('<h2>Ablagestapel</h2><div class="gallery">'+p.discard.map(card=>cardImage(card)).join('')+'</div>');
  });
  root.querySelectorAll('[data-mini-hand]').forEach(b=>{
    const id=Number(b.dataset.miniHand),card=game.players[0].hand.find(c=>c.id===id);
    b.onclick=()=>inspect(card,miniTcgLegalActions(game,0).filter(a=>a.card===id));
    b.ondragstart=event=>{
      dragId=id;
      event.dataTransfer.setData('text/plain',String(id));
      event.dataTransfer.effectAllowed='move';
    };
    b.ondragend=()=>{ dragId=null;root?.querySelectorAll('.miniDropReady').forEach(el=>el.classList.remove('miniDropReady')); };
  });
  root.querySelectorAll('[data-slot]').forEach(container=>{
    const seat=Number(container.dataset.seat),slot=Number(container.dataset.slot);
    const b=container.querySelector('[data-inspect]');
    if (b) b.onclick=()=>{
      const player=game.players[seat],stack=slot===ACTIVE?player.active:player.bench[slot];
      const canAttack=seat===0&&slot===ACTIVE&&game.phase==='turn'&&game.turn===0;
      const actions=seat===0?miniTcgLegalActions(game,0).filter(a=>a.kind==='promote'&&a.slot===slot):[];
      inspect(stack.cards.at(-1),actions,canAttack);
    };
    if (seat===1) return;
    container.ondragover=event=>{
      if (dragId===null||!dropAction(legal,slot)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect='move';
      container.classList.add('miniDropReady');
    };
    container.ondragleave=()=>container.classList.remove('miniDropReady');
    container.ondrop=event=>{
      if (dragId===null) return;
      event.preventDefault();
      const action=dropAction(miniTcgLegalActions(game,0),slot);
      dragId=null;
      container.classList.remove('miniDropReady');
      if (action) play(0,action);
    };
  });
}

function render() {
  clearTimeout(timer);
  const own=game.players[0],foe=game.players[1];
  const legal=miniTcgLegalActions(game,0);
  const selected=document.activeElement?.dataset.miniHand;
  const hand=own.hand.map(card=>{
    const available=legal.filter(a=>a.card===card.id);
    const drag=available.some(a=>a.slot!==undefined);
    const label=cardInfo(card).name+(available.some(a=>a.kind==='starter')?' · als Start-Pokémon wählbar':'');
    return `<button type="button" data-mini-hand="${card.id}" class="${available.length?'miniCanPlay':''}" draggable="${drag}" aria-label="${escapeStat(label)}">${cardImage(card)}</button>`;
  }).join('');
  root.innerHTML=`<header class="miniHeader"><h1>Kleines TCG</h1>
    <button type="button" data-mini-leave>Zurück zur Arena</button></header>
    <div class="miniMessage"><p role="status"><strong class="miniNotice">${escapeStat(statusText())}</strong>${message?' <span>'+escapeStat(message)+'</span>':''}</p>
    ${legal.some(a=>a.kind==='redraw')?'<button class="primary" data-mini-redraw>Neu ziehen</button>':''}
    ${legal.some(a=>a.kind==='end')?'<button class="primary" data-mini-end>Zug beenden</button>':''}
    ${game.phase==='finished'?'<button class="primary" data-mini-restart>Neue Partie</button>':''}</div>
    <div class="miniField">${side(foe,1,legal)}${side(own,0,legal)}
      <section class="miniHand" aria-label="Deine Hand">${hand||'<small>Keine Karten auf der Hand.</small>'}</section></div>`;
  bindEvents(legal);
  if (selected!=null) root.querySelector('[data-mini-hand="'+selected+'"]')?.focus({preventScroll:true});
  const computer = miniTcgLegalActions(game,1);
  if (computer.length) timer = setTimeout(()=>{
    if (!game) return;
    const current=miniTcgLegalActions(game,1);
    if (current.length) play(1,computerChoice(current));
  },320);
}
