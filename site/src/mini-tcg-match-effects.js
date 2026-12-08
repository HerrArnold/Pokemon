const any = () => true;
const draw = n => function* (r) { r.draw(r.p, n); };
const drawTo = n => function* (r) { r.draw(r.p, n - r.p.hand.length); };
const effect = (legal, run) => ({ legal, run });

function* take(r, zone, prompt, filter, limit, receive, { optional = false, firstRequired = false } = {}) {
  for (let i = 0; i < limit; i++) {
    const pick = yield* r.pickCards(r.p, prompt, zone, filter, optional && (!firstRequired || i > 0));
    if (!pick) break;
    yield* receive(r.remove(r.p[zone], pick.index));
  }
}

function* searchHand(r, filter, n = 1, optional = true) {
  yield* take(r, 'deck', 'searchHand', filter, n, function* (id) { r.reveal(id); r.p.hand.push(id); }, { optional });
  r.shuffle(r.p.deck);
}

function* searchBench(r, filter, n) {
  yield* take(r, 'deck', 'searchBench', filter, Math.min(n, r.space(r.p)), function* (id) { r.bench(r.p, id); }, { optional: true });
  r.shuffle(r.p.deck);
}

function* recycle(r, filter, n, zone) {
  const received = [];
  yield* take(r, 'discard', zone === 'deck' ? 'recycle' : 'recover', filter, n, function* (id) { received.push(id); },
    { optional: n > 1, firstRequired: true });
  r.p[zone].push(...received);
  if (zone === 'deck' && received.length) r.shuffle(r.p.deck);
  if (zone === 'hand') for (const id of received) r.reveal(id);
}

function attachFromDiscard(filterEnergy, filterPokemon, damage = 0) {
  return effect(
    r => r.p.discard.some(id => filterEnergy(r, id)) && r.benched(r.p).some(unit => filterPokemon(r, unit)),
    function* (r) {
      const { target } = yield* r.pickUnits(r.p, 'accelerate', r.benched(r.p).filter(unit => filterPokemon(r, unit)));
      const pick = yield* r.pickCards(r.p, 'recoverEnergy', 'discard', id => filterEnergy(r, id));
      r.attach(target, r.remove(r.p.discard, pick.index));
      target.damage += damage;
    },
  );
}

const benchSwitch = opponent => effect(
  r => r.benched(opponent ? r.q : r.p).length > 0,
  function* (r) {
    const owner = opponent ? r.q : r.p;
    const pick = yield* r.pickUnits(r.p, opponent ? 'gust' : 'switch', r.benched(owner));
    r.switch(owner, pick.target);
  },
);

const recovery = (filter, max, zone) => effect(
  r => r.p.discard.some(id => filter(r, id)),
  function* (r) { yield* recycle(r, id => filter(r, id), max, zone); },
);
const search = filter => effect(
  r => r.p.deck.length > 0,
  function* (r) { yield* searchHand(r, id => filter(r, id)); },
);
const deckHasCards = r => r.p.deck.length > 0;
const canRefresh = r => r.p.deck.length > 0 || r.p.hand.length > 1;
const drawThree = effect(deckHasCards, draw(3));
const eligibleYell = (r, id) => r.pokemon(id) || (r.cards[id].kind === 'Supporter' && r.fullName(id) !== "Team Yell's Cheer");

const candyPairs = r => r.p.hand.flatMap((id, index) => r.cards[id].stage === 2
  ? r.field(r.p).filter(target => r.candy(target, id)).map(target => ({ kind: 'evolve', target, index, card: id }))
  : []);

export const trainers = {
  Barry: drawThree,
  Cheren: drawThree,
  "Korrina's Focus": effect(r => deckHasCards(r) && r.p.hand.length <= 6, drawTo(6)),
  "Professor's Research": effect(r => deckHasCards(r) || r.p.hand.length > 1, function* (r) {
    r.p.discard.push(...r.p.hand.splice(0));
    r.draw(r.p, 7);
  }),
  "Lillie's Determination": effect(canRefresh, function* (r) {
    r.shuffleHand(r.p);
    r.draw(r.p, r.p.prizes.length === 6 ? 8 : 6);
  }),
  Copycat: effect(canRefresh, function* (r) {
    r.shuffleHand(r.p);
    r.draw(r.p, r.q.hand.length);
  }),
  Kofu: effect(r => r.p.hand.length >= 3, function* (r) {
    yield* take(r, 'hand', 'bottom', any, 2, function* (id) { r.p.deck.push(id); });
    r.draw(r.p, 4);
  }),
  "Boss's Orders": benchSwitch(true),
  Switch: benchSwitch(false),
  "Marnie's Pride": attachFromDiscard((r, id) => r.basicEnergy(id), any),
  "Dark Patch": attachFromDiscard((r, id) => r.basicEnergy(id) && r.cards[id].type === 'Darkness', (r, u) => r.cardOf(u).type === 'Darkness'),
  "Team Yell's Cheer": recovery(eligibleYell, 3, 'deck'),
  "Energy Recycler": recovery((r, id) => r.basicEnergy(id), 5, 'deck'),
  "Night Stretcher": recovery((r, id) => r.pokemon(id) || r.basicEnergy(id), 1, 'hand'),
  Tarragon: recovery((r, id) => (r.pokemon(id) || r.basicEnergy(id)) && r.cards[id].type === 'Fighting', 4, 'hand'),
  "Energy Search": search((r, id) => r.basicEnergy(id)),
  "Poké Pad": search((r, id) => r.pokemon(id)),
  "Team Rocket's Petrel": search((r, id) => !r.pokemon(id) && !r.energy(id)),
  "Ultra Ball": effect(r => r.p.hand.length >= 3 && deckHasCards(r), function* (r) {
    yield* take(r, 'hand', 'discard', any, 2, function* (id) { r.p.discard.push(id); });
    yield* searchHand(r, r.pokemon);
  }),
  Gloria: effect(r => r.space(r.p) && deckHasCards(r), function* (r) { yield* searchBench(r, r.basic, 3); }),
  "Brock's Scouting": effect(deckHasCards, function* (r) {
    const first = yield* r.pickCards(r.p, 'searchHand', 'deck', r.pokemon, true);
    if (first) {
      r.reveal(first.card);
      r.p.hand.push(r.remove(r.p.deck, first.index));
      if (r.basic(first.card)) {
        const second = yield* r.pickCards(r.p, 'searchHand', 'deck', r.basic, true);
        if (second) {
          r.reveal(second.card);
          r.p.hand.push(r.remove(r.p.deck, second.index));
        }
      }
    }
    r.shuffle(r.p.deck);
  }),
  Hilda: effect(deckHasCards, function* (r) {
    yield* take(r, 'deck', 'searchHand', id => r.pokemon(id) && r.cards[id].stage > 0, 1, function* (id) { r.reveal(id); r.p.hand.push(id); }, { optional: true });
    yield* searchHand(r, r.energy);
  }),
  "Colress's Tenacity": effect(deckHasCards, function* (r) {
    yield* take(r, 'deck', 'searchHand', id => r.cards[id].kind === 'Stadium', 1, function* (id) { r.reveal(id); r.p.hand.push(id); }, { optional: true });
    yield* searchHand(r, r.energy);
  }),
  "Rare Candy": effect(r => candyPairs(r).length > 0, function* (r) {
    const { target, index } = yield* r.choose(r.p, 'rareCandy', candyPairs(r));
    yield* r.evolve(target, r.remove(r.p.hand, index), true);
  }),
  "Fresh Water Set": effect(r => r.field(r.p).some(u => u.damage), function* (r) {
    for (const unit of r.field(r.p)) unit.damage = Math.max(0, unit.damage - 20);
  }),
  "Premium Power Pro": effect(any, function* (r) { r.state.powerBoost += 30; }),
};

export const stadiums = {
  'BRS/144': attachFromDiscard(
    (r, id) => r.cards[id].type === 'Fire' && r.basicEnergy(id),
    (r, unit) => r.cardOf(unit).type === 'Fire', 20,
  ),
  'ASC/203': effect(r => deckHasCards(r) && r.state.supporter?.startsWith('Team Rocket'), draw(2)),
};

export const abilities = {
  'BRS/91': effect(r => r.p.hand.length > 0 && deckHasCards(r), function* (r) {
    const pick = yield* r.pickCards(r.p, 'discard', 'hand', any);
    r.p.discard.push(r.remove(r.p.hand, pick.index));
    r.draw(r.p, 2);
  }),
  'BRS/121': effect(r => r.p.hand.length < 5 && deckHasCards(r), drawTo(5)),
  'BRS/7': search((r, id) => r.pokemon(id) && r.cards[id].type === 'Grass'),
  'BRS/79': effect(any, function* (r, unit) {
    unit.damage += 20;
    const pick = yield* r.pickCards(r.p, 'searchEnergyAttach', 'deck', id => r.basicEnergy(id) && r.cards[id].type === 'Fighting', true);
    if (pick) r.attach(unit, r.remove(r.p.deck, pick.index));
    r.shuffle(r.p.deck);
  }),
  'DLR/28': effect(deckHasCards, function* (r) {
    r.draw(r.p, 1);
    const pick = yield* r.pickCards(r.p, 'bottom', 'hand', any, true);
    if (pick) r.p.deck.push(r.remove(r.p.hand, pick.index));
  }),
  'DLR/75': effect(deckHasCards, function* (r) {
    const top = r.p.deck.splice(0, 6);
    let firstChoice = true;
    while (top.length) {
      const choice = yield* r.pickLookedAtCards(r.p, 'beatScalesCards', top, r.basicEnergy, {
        optional: true, showEmpty: firstChoice,
      });
      if (!choice) break;
      firstChoice = false;
      const pick = yield* r.pickUnits(r.p, 'beatScales:' + choice.card, r.field(r.p).filter(u => r.cardOf(u).type === 'Dragon'));
      r.attach(pick.target, top.splice(choice.index, 1)[0]);
    }
    r.p.deck.push(...top);
    r.shuffle(r.p.deck);
  }),
  'TWM/129': effect(deckHasCards, function* (r) {
    const pick = yield* r.pickLookedAtCards(r.p, 'recon', r.p.deck.slice(0, 2), any);
    r.p.hand.push(r.remove(r.p.deck, pick.index));
    if (r.p.deck.length) r.p.deck.push(r.p.deck.shift());
  }),
  'MEG/74': effect(r => !r.state.lunarUsed && deckHasCards(r) && r.field(r.p).some(u => r.cardOf(u).species === 'Solrock')
      && r.p.hand.some(id => r.basicEnergy(id) && r.cards[id].type === 'Fighting'), function* (r) {
    const pick = yield* r.pickCards(r.p, 'discard', 'hand', id => r.basicEnergy(id) && r.cards[id].type === 'Fighting');
    r.p.discard.push(r.remove(r.p.hand, pick.index));
    r.state.lunarUsed = true;
    r.draw(r.p, 3);
  }),
  'TWM/38': effect(r => r.p.deck.length > 0 || r.q.deck.length > 0, function* (r) {
    r.draw(r.p, 1);
    r.draw(r.q, 1);
  }),
};

const onEvolutionDraw = n => function* (r) {
  if (r.p.deck.length && (yield* r.choose(r.p, 'evolutionDraw', [{ kind: 'draw', number: n }], { optional: true }))) r.draw(r.p, n);
};
export const evolutionTriggers = {
  'MEG/55': onEvolutionDraw(2),
  'MEG/56': onEvolutionDraw(3),
  'MEG/73': function* (r) {
    const pick = yield* r.pickUnits(r.p, 'gust', r.benched(r.q), true);
    if (pick) r.switch(r.q, pick.target);
  },
};

const discardOneAttack = function* (r, attacker, target, n) {
  r.deal(attacker, target, n);
  const pick = yield* r.choose(r.p, 'discardAttached', attacker.energy.map((card, index) => ({ kind: 'card', card, index, zone: 'attached' })));
  if (pick) r.p.discard.push(r.remove(attacker.energy, pick.index));
};
const coinDamage = function* (r, attacker, target, n) { if (r.coin()) r.deal(attacker, target, n); };
const recoil = damage => function* (r, attacker, target, n) {
  r.deal(attacker, target, n);
  attacker.damage += damage;
};
const bugOut = function* (r, attacker, target) {
  const bottom = r.p.deck.splice(-7);
  const pokemon = bottom.filter(r.pokemon);
  const hits = pokemon.filter(id => ['DLR/3', 'DLR/6', 'DLR/58', 'PBL/9'].includes(id)).length;
  r.deal(attacker, target, 50 * hits);
  r.p.discard.push(...bottom.filter(id => !r.pokemon(id)));
  r.p.deck.push(...pokemon);
  if (pokemon.length) r.shuffle(r.p.deck);
};

export const attacks = {
  'BRS/24': [discardOneAttack],
  'BRS/25': [null, discardOneAttack],
  'BRS/26': [function* (r, attacker, target) {
    const top = r.p.deck.splice(0, 5);
    const energy = top.filter(r.energy);
    r.deal(attacker, target, 80 * energy.length);
    r.p.discard.push(...energy);
    r.p.deck.push(...top.filter(id => !r.energy(id)));
    if (top.length > energy.length) r.shuffle(r.p.deck);
  }, function* (r, attacker, target, n) {
    r.deal(attacker, target, n);
    r.p.discard.push(...attacker.energy.splice(0));
  }],
  'BRS/21': [function* (r, attacker, target, n) {
    r.deal(attacker, target, n + (attacker.damage > 0 ? 70 : 0), { ignoreWeakness: true });
  }],
  'BRS/92': [function* (r) { yield* searchBench(r, r.basic, 1); }],
  'BRS/94': [function* (r, attacker) {
    const { target } = yield* r.pickUnits(r.p, 'snipe', r.field(r.q));
    r.deal(attacker, target, 30 * attacker.energy.filter(id => r.cards[id].type === 'Darkness').length);
  }],
  'BRS/90': [coinDamage],
  'BRS/116': [draw(2), function* (r, attacker, target, n) {
    r.deal(attacker, target, n);
    if (attacker.energy.some(r.basicEnergy) && r.benched(r.p).length) {
      const pick = yield* r.pickUnits(r.p, 'accelerate', r.benched(r.p));
      const source = yield* r.choose(r.p, 'transferAttached', attacker.energy.flatMap((card, index) => r.basicEnergy(card) ? [{ kind: 'card', card, index, zone: 'attached' }] : []));
      r.attach(pick.target, r.remove(attacker.energy, source.index));
    }
  }],
  'BRS/121': [coinDamage],
  'BRS/8': [function* (r, attacker, target) {
    r.deal(attacker, target, 50 * r.field(r.p).filter(unit => r.cardOf(unit).stage > 0).length);
  }],
  'BRS/11': [function* (r, attacker, target, n) {
    r.deal(attacker, target, n + (attacker.evolvedTurn === r.state.turn ? 90 : 0));
  }],
  'BRS/79': [function* (r, attacker, target, n) {
    const discarded = attacker.energy.filter(id => r.cards[id].type === 'Fighting');
    r.deal(attacker, target, n + 60 * discarded.length);
    r.p.discard.push(...discarded);
    attacker.energy = attacker.energy.filter(id => r.cards[id].type !== 'Fighting');
  }],
  'BRS/110': [function* (r, attacker) {
    if (r.coin()) {
      const pick = yield* r.pickCards(r.p, 'searchEvolution', 'deck', id => r.fullName(id) === 'Haxorus', true);
      if (pick) yield* r.evolve(attacker, r.remove(r.p.deck, pick.index));
      r.shuffle(r.p.deck);
    }
  }],
  'BRS/112': [null, recoil(30)],
  'BRS/127': [function* (r) {
    if (!r.p.discard.some(r.basicEnergy)) return;
    const pick = yield* r.pickUnits(r.p, 'accelerate', r.benched(r.p), true);
    if (!pick) return;
    yield* take(r, 'discard', 'recoverEnergy', r.basicEnergy, 2, function* (id) { r.attach(pick.target, id); },
      { optional: true });
  }, function* (r, attacker, target, n) {
    r.deal(attacker, target, n + (r.cardOf(target).stage ? 30 : 0));
  }],
  'DLR/2': [function* (r) { yield* searchBench(r, id => r.fullName(id) === 'Surskit', 2); }],
  'DLR/3': [function* (r, attacker, target, n) {
    r.deal(attacker, target, n);
    target.blockedTurn = r.state.turn + 1;
  }, bugOut],
  'DLR/6': [function* (r, attacker, target, n) {
    r.deal(attacker, target, n);
    r.p.hand.push(...r.removeUnit(r.p, attacker));
  }, bugOut],
  'DLR/58': [function* (r, attacker, target) { r.inflict(target, 'poison'); }, bugOut],
  'PBL/9': [function* (r) { r.q.discard.push(...r.q.deck.splice(0, 1)); }, bugOut],
  '30C/110': [function* (r, attacker, target) { target.screechTurn = r.state.turn + 2; }],
  'ASC/153': [function* (r, attacker, target, n) {
    r.deal(attacker, target, n + (attacker.movedTurn === r.state.turn ? 90 : 0));
  }],
  'MEG/73': [recoil(70)],
  'MEG/75': [function* (r, attacker, target, n) {
    if (r.benched(r.p).some(u => r.cardOf(u).species === 'Lunatone')) r.deal(attacker, target, n, { ignoreWeakness: true, ignoreResistance: true });
  }],
  'SSP/143': [recoil(10)],
  'MEG/54': [function* (r, attacker, target, n) {
    r.deal(attacker, target, n);
    const pick = yield* r.pickUnits(r.p, 'switch', r.benched(r.p));
    if (pick) r.switch(r.p, pick.target);
  }],
  'MEG/56': [function* (r, attacker, target) { r.placeCounters(target, 20 * r.p.hand.length); }],
  'SFA/22': [function* (r) {
    if (!r.coin()) return;
    const pick = yield* r.pickUnits(r.p, 'returnBench', r.benched(r.q));
    if (pick) {
      r.q.deck.push(...r.removeUnit(r.q, pick.target));
      r.shuffle(r.q.deck);
    }
  }, function* (r, attacker, target, n) {
    r.deal(attacker, target, n);
    r.inflict(target, 'confused');
  }],
  'TWM/38': [function* (r, attacker, target) {
    r.deal(attacker, target, 30 * r.q.hand.length);
  }],
};
