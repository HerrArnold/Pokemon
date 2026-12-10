import { MINI_DECK_CARDS } from './mini-tcg-catalog.js';

const stadiumEffectAreas = {
  'SFA/54': [7, 60, 93, 80],
  'BRS/144': [8.5, 60, 93, 79],
  'ASC/203': [6.8, 62, 93.7, 77.5],
};

export const miniStadiumEffectArea = id => stadiumEffectAreas[id];

// Percentages of the full German card scan. Each measured row includes its full effect text.
const measuredCards = {
  'ASC/158': { attacks: [[59.1,64.6],[68.2,73.8]], retreat: [60.2,85.8,96.5,89.7] },
  'ASC/159': { attacks: [[74,79.3]], ability: [53,69.9], retreat: [60.2,85.8,96.5,89.7] },
  'ASC/160': { attacks: [[56.9,62.7],[66.3,77.3]], retreat: [60.2,85.8,96.5,89.7] },
  'ASC/99': { attacks: [[71,79.3]], ability: [53,69.9], retreat: [60.2,85.8,96.5,89.7] },
  'TWM/95': { attacks: [[70.7,79]], ability: [52.8,69.6], retreat: [60.2,85.8,96.5,89.7] },
  'ASC/16': { attacks: [[60.8,72.1]], retreat: [60.2,85.8,96.5,89.7] },
  'POR/62': { attacks: [[75.1,85.4]], ability: [53,74.3], retreat: [60.2,85.8,96.5,89.7] },
  'ASC/142': { attacks: [[70.7,84.8]], ability: [53,69.9], retreat: [60.2,85.8,96.5,89.7] },
  '30C/110': { attacks: [[57.3,74.1],[75.2,80.2]], retreat: [60.2,85.8,96.5,89.7] },
  '30C/111': { attacks: [[59.3,65.1],[68.5,73.6]], retreat: [60.2,85.8,96.5,89.7] },
  'ASC/153': { attacks: [[57.2,71.7],[72.5,77.1]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/6': { attacks: [[59.8,64.6],[69.5,74.9]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/7': { attacks: [[73.9,78.9]], ability: [53,69.8], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/8': { attacks: [[57.6,69.2],[72.8,78]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/9': { attacks: [[63.7,69.3]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/11': { attacks: [[56.9,72],[73,78.1]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/21': { attacks: [[59.6,76.2]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/24': { attacks: [[61.7,73.1]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/25': { attacks: [[57.6,62.6],[66.9,78.9]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/26': { attacks: [[53.5,72.8],[74.2,85.7]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/78': { attacks: [[63.7,68.8]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/79': { attacks: [[70.3,84.1]], ability: [53,68.7], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/90': { attacks: [[61.7,73.2]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/91': { attacks: [[71,76.1]], ability: [53,67.3], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/92': { attacks: [[57.7,68.7],[73,78]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/93': { attacks: [[59.6,64.6],[69.5,74.4]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/94': { attacks: [[57.8,74.7],[75.8,81.3]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/110': { attacks: [[61.7,75.4]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/112': { attacks: [[59.8,64.6],[69.3,80.9]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/116': { attacks: [[57.6,65.9],[67.4,78.4]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/120': { attacks: [[63.7,68.9]], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/121': { attacks: [[68.2,79.8]], ability: [53,64.3], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/126': { attacks: [[73.9,79]], ability: [53,69.7], retreat: [60.2,85.8,96.5,89.7] },
  'BRS/127': { attacks: [[57.6,68.7],[70.1,81.6]], retreat: [60.2,85.8,96.5,89.7] },
  'DLR/2': { attacks: [[57.3,68.3],[72.4,77.2]], retreat: [60.2,85.8,96.5,89.7] },
  'DLR/3': { attacks: [[53.3,64.2],[65.3,83.9]], retreat: [60.2,85.8,96.5,89.7] },
  'DLR/6': { attacks: [[53.4,63.9],[65,83.9]], retreat: [60.2,85.8,96.5,89.7] },
  'DLR/27': { attacks: [[63.2,68.9]], retreat: [60.2,85.8,96.5,89.7] },
  'DLR/28': { attacks: [[71.2,76.3]], ability: [53.1,67.9], retreat: [60.2,85.8,96.5,89.7] },
  'DLR/58': { attacks: [[53.4,61.9],[62.6,85.1]], retreat: [60.2,85.8,96.5,89.7] },
  'DLR/75': { attacks: [[74.1,79.1]], ability: [53.1,72.7], retreat: [60.2,85.8,96.5,89.7] },
  'MEG/54': { attacks: [[61.3,72.3]], retreat: [60.2,85.8,96.5,89.7] },
  'MEG/55': { attacks: [[74,79.8]], ability: [53.1,70.1], retreat: [60.2,85.8,96.5,89.7] },
  'MEG/56': { attacks: [[71.3,82.6]], ability: [53.1,70.1], retreat: [60.2,85.8,96.5,89.7] },
  'MEG/72': { attacks: [[59.3,64.2],[68.6,73.6]], retreat: [60.2,85.8,96.5,89.7] },
  'MEG/73': { attacks: [[73.8,82.6]], ability: [53.1,72.8], retreat: [60.2,85.8,96.5,89.7] },
  'MEG/74': { attacks: [[74.1,79.6]], ability: [53.1,73.4], retreat: [60.2,85.8,96.5,89.7] },
  'MEG/75': { attacks: [[61.3,75]], retreat: [60.2,85.8,96.5,89.7] },
  'PBL/9': { attacks: [[53.4,64.2],[65.6,84.3]], retreat: [60.2,85.8,96.5,89.7] },
  'PBL/36': { attacks: [[63.2,68.3]], retreat: [60.2,85.8,96.5,89.7] },
  'SFA/22': { attacks: [[57.3,71.1],[72,81]], retreat: [60.2,85.8,96.5,89.7] },
  'SSP/143': { attacks: [[71,79.9]], ability: [53.1,67.9], retreat: [60.2,85.8,96.5,89.7] },
  'TWM/38': { attacks: [[68.4,80]], ability: [53.1,64.7], retreat: [60.2,85.8,96.5,89.7] },
  'TWM/128': { attacks: [[59.3,64.2],[68.5,73.6]], retreat: [60.2,85.8,96.5,89.7] },
  'TWM/129': { attacks: [[74.1,79.6]], ability: [53.1,70.1], retreat: [60.2,85.8,96.5,89.7] },
};

const actionRectangle = ([top, bottom]) => [5.5, top, 95.3, bottom];

export function miniCardActionAreas(id) {
  const card = measuredCards[id];
  if (!card) {
    const data = MINI_DECK_CARDS[id];
    if (data?.kind !== 'pokemon') return null;
    // Provisional geometry for new prints; individual scans still require measurement.
    const start = data.ability ? 65 : 53;
    const step = (85 - start) / Math.max(1, data.attacks.length);
    return { attacks: data.attacks.map((_,i)=>actionRectangle([start+i*step,start+(i+1)*step])), ability: data.ability ? actionRectangle([53,65]) : null, retreat: [60.2,85.8,96.5,89.7], provisional: true };
  }
  return {
    attacks: card.attacks.map(actionRectangle),
    ability: card.ability ? actionRectangle(card.ability) : null,
    retreat: card.retreat,
  };
}
