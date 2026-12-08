import { MINI_DECK_CARDS as cards } from './mini-tcg-catalog.js';

const endEase = 'cubic-bezier(.22,.72,.32,1)';
const seatSlot = (player, slot) => '[data-seat="' + player + '"][data-slot="' + slot + '"]';
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function center(element) {
  if (Array.isArray(element)) return element;
  const box = element.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
}

async function move(element, frames, options, signal) {
  if (signal.aborted) return;
  const motion = element.animate(frames, options);
  const cancel = () => motion.cancel();
  signal.addEventListener('abort', cancel, { once: true });
  try {
    await motion.finished;
  } catch {
    // Removing the table cancels any in-flight animation.
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}

function cardFace(src, cls) {
  const img = new Image();
  img.className = cls;
  img.src = src;
  img.alt = '';
  return img;
}

async function fly(from, to, src, { width, delay = 0, duration, flipTo }, signal) {
  if (!from || !to || signal.aborted) return;
  const [x, y] = center(from);
  const [targetX, targetY] = center(to);
  const dx = targetX - x;
  const dy = targetY - y;
  const ghost = document.createElement('span');
  ghost.className = 'miniTableFly';
  ghost.setAttribute('aria-hidden', 'true');
  const card = document.createElement('span');
  card.className = 'miniTableFlyCard';
  card.append(cardFace(src, 'miniFlightFront'));
  if (flipTo) card.append(cardFace(flipTo, 'miniFlightBack'));
  ghost.append(card);
  Object.assign(ghost.style, { width: width + 'px', left: x - width / 2 + 'px', top: y - width * (640 / 920) + 'px' });
  document.body.append(ghost);
  try {
    const options = { duration, delay, easing: endEase, fill: 'both' };
    const travel = move(ghost, [
      { transform: 'translate(0,0) scale(.88)', opacity: .93 },
      { transform: 'translate(' + dx * .56 + 'px,' + (dy * .56 - 9) + 'px) scale(1) rotate(-4deg)', opacity: 1, offset: .58 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.76)', opacity: .1 },
    ], options, signal);
    const flip = flipTo ? move(card, [
      { transform: 'rotateY(0deg)', offset: 0 },
      { transform: 'rotateY(0deg)', offset: .24 },
      { transform: 'rotateY(180deg)', offset: .68 },
      { transform: 'rotateY(180deg)', offset: 1 },
    ], options, signal) : null;
    await Promise.all([travel, flip]);
  } finally {
    ghost.remove();
  }
}

function deckAndHand(root, owner) {
  return {
    deck: root.querySelector((owner ? '.miniOpponentDeck' : '.miniYourDeck') + ' .miniPileFace'),
    hand: root.querySelector(owner ? '.miniFoeHandCards' : '.miniOwnHandCards'),
  };
}

export function animateMiniPeek(root, decision, back, signal) {
  if (decision?.view?.kind !== 'peek' || decision.player !== 0 || reduceMotion()) return null;
  const { deck } = deckAndHand(root, 0);
  const line = root.querySelector('.miniFieldLine');
  const [x, y] = center(line);
  const count = decision.view.cards.length;
  return Promise.all(decision.view.cards.map((_, i) =>
    fly(deck, [x + (i - (count - 1) / 2) * 57, y], back, { width: 51, delay: i * 48, duration: 305 }, signal)));
}

export function animateMiniRecon(root, decision, choice, back, signal) {
  if (decision.prompt !== 'recon' || reduceMotion()) return null;
  const { deck, hand } = deckAndHand(root, decision.player);
  if (decision.player !== 0) return fly(deck, hand, back, { width: 36, duration: 325 }, signal);
  const other = decision.options.find(card => card.index !== choice.index);
  const from = root.querySelector('[data-recon-index="' + choice.index + '"]');
  const remaining = other && root.querySelector('[data-recon-index="' + other.index + '"]');
  const start = from && center(from);
  const returnFrom = remaining && center(remaining);
  root.querySelector('.miniEffectDialog')?.close();
  const selected = fly(start, hand, cards[choice.card].image, { width: 58, duration: 340 }, signal);
  const deckBox = deck?.getBoundingClientRect();
  const belowDeck = deckBox && [deckBox.left + deckBox.width / 2, deckBox.bottom - 3];
  const returned = other && fly(returnFrom, belowDeck, cards[other.card].image,
    { width: 58, delay: 115, duration: 420, flipTo: back }, signal);
  return Promise.all([selected, returned]);
}

export function animateMiniSelection(root, decision, action, back, signal) {
  if (decision.view?.kind !== 'grid' || action.kind !== 'card' || reduceMotion()) return null;
  if (!['searchHand', 'recover', 'searchBench'].includes(decision.prompt)) return null;
  const source = root.querySelector('[data-mini-pool-index="' + action.index + '"]');
  if (!source) return null;
  const { hand } = deckAndHand(root, decision.player);
  const vacant = [...root.querySelectorAll('[data-seat="0"] .miniEmpty')].find(el => el.parentElement.dataset.slot !== '-1');
  const destination = decision.prompt === 'searchBench' ? vacant : hand;
  if (!destination) return null;
  const point = center(source);
  root.querySelector('.miniEffectDialog')?.close();
  return fly(point, destination, cards[action.card].image ?? back, { width: 53, duration: 315 }, signal);
}

export function animateMiniAction(root, state, decision, action, signal) {
  if (decision.prompt !== 'action' || reduceMotion()) return null;
  if (!['attack', 'retreat'].includes(action.kind)) return null;
  const owner = decision.player;
  const active = root.querySelector(seatSlot(owner, -1) + ' .miniSlotCard');
  if (!active) return null;
  if (action.kind === 'attack') {
    const defender = root.querySelector(seatSlot(1 - owner, -1) + ' .miniSlotCard');
    if (!defender) return null;
    const dy = center(defender)[1] - center(active)[1];
    const forward = Math.sign(dy) * Math.min(54, Math.abs(dy) * .36);
    return move(active, [
      { transform: 'translateY(0)' },
      { transform: 'translateY(' + -forward * .14 + 'px)', offset: .18 },
      { transform: 'translateY(' + forward + 'px) scale(1.05)', offset: .55 },
      { transform: 'translateY(0)' },
    ], { duration: 420, easing: 'ease-in-out' }, signal);
  }

  if (!action.payment.length) return null;
  const energy = state.players[owner].active.energy;
  const from = active.parentElement.querySelector('.miniEnergyCounts') ?? active;
  const discard = root.querySelector((owner ? '.miniOpponentDiscard' : '.miniYourDiscard') + ' .miniPileFace');
  return Promise.all(action.payment.map((index, i) =>
    fly(from, discard, cards[energy[index]].image, { width: 44, delay: i * 80, duration: 320 }, signal)));
}

export function animateMiniTransfers(root, events, back, signal, played) {
  if (reduceMotion()) return null;
  const moves = events.filter(event => ['draw', 'shuffleHand', 'prize'].includes(event.kind) &&
    (event.kind === 'prize' || event.count));
  if (!moves.length) return null;

  return (async () => {
    for (const event of moves) {
      if (signal.aborted) return;
      const owner = event.player;
      const { deck, hand } = deckAndHand(root, owner);
      const note = root.querySelector('.miniNote');
      if (event.kind === 'prize') {
        note.textContent = owner ? 'Der Computer nimmt eine Preiskarte.' : 'Du nimmst eine Preiskarte.';
        const position = root.querySelector((owner ? '.miniOpponentPrices' : '.miniYourPrices') +
          ' [data-prize-index="' + event.index + '"]');
        await fly(position, hand, back, { width: 47, duration: 360 }, signal);
      } else if (event.kind === 'draw') {
        const amount = event.count === 1 ? 'eine Karte' : event.count + ' Karten';
        note.textContent = owner ? 'Der Computer zieht ' + amount + '.' : 'Du ziehst ' + amount + '.';
        await Promise.all(Array.from({ length: event.count }, (_, i) =>
          fly(deck, hand, back, { width: owner ? 35 : 48, delay: i * 65, duration: 310 }, signal)));
      } else {
        note.textContent = owner ? 'Der Computer mischt seine Hand ins Deck.' : 'Du mischst deine Hand ins Deck.';
        const cardsInHand = owner ? [] : [...root.querySelectorAll('[data-mini-hand]')].filter(btn =>
          played?.player !== 0 || played.kind !== 'play' || Number(btn.dataset.miniHand) !== played.index);
        await Promise.all(Array.from({ length: event.count }, (_, i) => {
          const card = cardsInHand[i];
          const src = card?.querySelector('img').src ?? back;
          return fly(card ?? hand, deck, src, { width: owner ? 35 : 47, delay: i * 58, duration: 350, flipTo: card ? back : null }, signal);
        }));
        if (deck) {
          await move(deck, [
            { transform: 'translateX(0)' }, { transform: 'translateX(-4px) rotate(-4deg)' },
            { transform: 'translateX(4px) rotate(4deg)' }, { transform: 'translateX(0)' },
          ], { duration: 230, easing: 'ease-in-out' }, signal);
        }
      }
    }
  })();
}
