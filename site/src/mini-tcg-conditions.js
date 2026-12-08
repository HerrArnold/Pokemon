export const miniSpecialConditions = [
  { key: 'poison', name: 'Vergiftet', symbol: '☠' },
  { key: 'burn', name: 'Verbrannt', symbol: '♨' },
  { key: 'asleep', name: 'Schläft', symbol: 'Zz' },
  { key: 'paralyzed', name: 'Paralysiert', symbol: 'ϟ' },
  { key: 'confused', name: 'Verwirrt', symbol: '?' },
];

const exclusiveConditions = ['asleep', 'paralyzed', 'confused'];

export function applyMiniCondition(unit, condition, turn) {
  if (!miniSpecialConditions.some(({ key }) => key === condition)) throw new RangeError('Unknown Pokémon condition');
  if (exclusiveConditions.includes(condition)) {
    for (const key of exclusiveConditions) delete unit[key];
    delete unit.paralyzedTurn;
  }
  unit[condition] = true;
  if (condition === 'paralyzed') unit.paralyzedTurn = turn;
}

export function clearMiniConditions(unit) {
  for (const { key } of miniSpecialConditions) delete unit[key];
  delete unit.paralyzedTurn;
}

export function canAttackOrRetreat(unit) {
  return !unit.asleep && !unit.paralyzed;
}

export function checkMiniConditions(unit, turn, currentPlayer, heads) {
  if (unit.poison) unit.damage += 10;
  if (unit.burn) {
    unit.damage += 20;
    if (heads()) delete unit.burn;
  }
  if (unit.asleep && heads()) delete unit.asleep;
  if (unit.paralyzed && unit.owner === currentPlayer && turn > unit.paralyzedTurn) {
    delete unit.paralyzed;
    delete unit.paralyzedTurn;
  }
}
