const fighting='HS/120';
export function auraJabMission(onFinish){
 return {
  hint:'Mission: Setze Aura-Hieb ein und lege alle drei Basis-Kampf-Energien aus deinem Ablagestapel an Riolu an.',
  scenario:{turn:2,players:[
   {active:{stack:['MEG/76','MEG/77'],energy:[fighting]},bench:[{stack:['MEG/76']}],hand:[],discard:[fighting,fighting,fighting],deck:[fighting,fighting],prizes:[fighting,fighting,fighting,fighting,fighting,fighting]},
   {active:{stack:['ASC/158','ASC/159','ASC/160']},bench:[],hand:[],discard:[],deck:['ASC/158','ASC/158'],prizes:['ASC/158','ASC/158','ASC/158','ASC/158','ASC/158','ASC/158']}
  ]},
  goal:state=>state.players[1].active?.damage===130 && state.players[0].bench[0]?.energy.filter(id=>id===fighting).length===3 && state.players[0].discard.filter(id=>id===fighting).length===0,
  onFinish
 };
}

export function phantomDiveMission(onFinish){
 return {
  decks:['dragapult-hammers','mega-lucario'],
  hint:'Mission: Setze Phantomsturzflug ein. Lege vier Schadensmarken auf das erste Riolu und zwei auf das zweite Riolu.',
  scenario:{turn:2,players:[
   {active:{stack:['ASC/158','ASC/159','ASC/160'],energy:['HS/116','HS/119']},bench:[],hand:[],discard:[],deck:['HS/116','HS/119'],prizes:Array(6).fill('HS/116')},
   {active:{stack:['MEG/76','MEG/77']},bench:[{stack:['MEG/76']},{stack:['MEG/76']}],hand:[],discard:[],deck:[fighting,fighting],prizes:Array(6).fill(fighting)}
  ]},
  goal:state=>state.players[1].active?.damage===200 && state.players[1].bench[0]?.damage===40 && state.players[1].bench[1]?.damage===20,
  onFinish
 };
}
export function megaPrizeMission(onFinish){
 return {
  decks:['dragapult-hammers','mega-lucario'],
  hint:'Mission: Besiege das angeschlagene Mega-Lucario-ex mit Flinker Kopfnuss und nimm deine drei letzten Preiskarten.',
  scenario:{turn:2,players:[
   {active:{stack:['ASC/158','ASC/159','ASC/160'],energy:['HS/116']},bench:[],hand:[],discard:[],deck:['HS/116','HS/119'],prizes:Array(3).fill('HS/116')},
   {active:{stack:['MEG/76','MEG/77'],damage:280},bench:[{stack:['MEG/76']}],hand:[],discard:[],deck:[fighting,fighting],prizes:Array(6).fill(fighting)}
  ]},
  goal:state=>state.result?.winner===0 && state.players[0].prizes.length===0 && state.players[1].discard.includes('MEG/77'),
  onFinish
 };
}
export function ignitionMission(onFinish){
 return {
  decks:['mega-excadrill','mega-lucario'],
  hint:'Mission: Lege Zünd-Energie an Metang an. Nutze seine Attacke Strahl. Beobachte, wie die Spezial-Energie am Zugende abgelegt wird.',
  scenario:{turn:2,players:[
   {active:{stack:['TEF/113','TEF/114'],energy:['MEE/16']},bench:[{stack:['TEF/113']}],hand:['WHT/86'],discard:[],deck:['MEE/16','MEE/16'],prizes:Array(6).fill('MEE/16')},
   {active:{stack:['MEG/76','MEG/77']},bench:[],hand:[],discard:[],deck:[fighting,fighting],prizes:Array(6).fill(fighting)}
  ]},
  goal:state=>state.players[1].active?.damage===60 && state.players[0].discard.includes('WHT/86') && !state.players[0].active.energy.includes('WHT/86'),
  onFinish
 };
}
export function conditionMission(onFinish){
 return {
  decks:['mega-lucario','dragapult-hammers'],
  hint:'Mission: Dein Mega-Lucario-ex ist paralysiert und vergiftet. Spiele Tausch, hole Riolu nach vorne und setze Beschleunigter Stich ein.',
  scenario:{turn:2,players:[
   {active:{stack:['MEG/76','MEG/77'],energy:[fighting,fighting],conditions:['paralyzed','poison']},bench:[{stack:['MEG/76'],energy:[fighting]}],hand:['MEG/130'],discard:[],deck:[fighting,fighting],prizes:Array(6).fill(fighting)},
   {active:{stack:['ASC/158','ASC/159','ASC/160']},bench:[],hand:[],discard:[],deck:['HS/116','HS/119'],prizes:Array(6).fill('HS/116')}
  ]},
  goal:state=>{const [p,q]=state.players;return p.active?.stack.at(-1)==='MEG/76'&&p.bench[0]?.stack.at(-1)==='MEG/77'&&!p.bench[0].paralyzed&&!p.bench[0].poison&&p.discard.includes('MEG/130')&&q.active?.damage===30;},
  onFinish
 };
}
export function stadiumMission(onFinish){
 return {
  decks:['dragapult-hammers','basic-box'],
  hint:'Mission: Spiele den Störturm, um den gegnerischen Luftballon zu deaktivieren. Greife danach mit Flinker Kopfnuss an.',
  scenario:{turn:2,players:[
   {active:{stack:['ASC/158','ASC/159','ASC/160'],energy:['HS/116']},bench:[],hand:['TWM/153'],discard:[],deck:['HS/116','HS/119'],prizes:Array(6).fill('HS/116')},
   {active:{stack:['MEG/104'],tool:'ASC/181',energy:[fighting]},bench:[{stack:['MEG/104']}],hand:[],discard:[],deck:[fighting,fighting],prizes:Array(6).fill(fighting)}
  ]},
  goal:state=>state.stadium?.id==='TWM/153'&&state.players[1].active?.tool==='ASC/181'&&state.players[1].active?.damage===70,
  onFinish
 };
}
export function trainerExamMission(onFinish){
 return {
  decks:['dragapult-hammers','mega-lucario'],
  hint:'Trainerprüfung: Gewinne in diesem Zug. Prüfe deine Handkarten, dein aktives Pokémon und die verbleibenden KP des Gegners.',
  scenario:{turn:4,players:[
   {active:{stack:['ASC/158'],conditions:['paralyzed','poison']},bench:[{stack:['ASC/158','ASC/159','ASC/160'],energy:['HS/116']}],hand:['MEG/130','HS/119'],discard:[],deck:['HS/116','HS/119'],prizes:Array(4).fill('HS/116')},
   {active:{stack:['MEG/76','MEG/77'],damage:150},bench:[{stack:['MEG/76'],damage:30},{stack:['MEG/76']}],hand:[],discard:[],deck:[fighting,fighting],prizes:Array(6).fill(fighting)}
  ]},
  goal:state=>state.result?.winner===0&&state.players[0].prizes.length===0&&state.players[1].discard.includes('MEG/77'),
  onFinish
 };
}
export const STANDARD_PRACTICAL_MISSIONS={optional:auraJabMission,counters:phantomDiveMission,rulebox:megaPrizeMission,energy:ignitionMission,conditions:conditionMission,interaction:stadiumMission,exam:trainerExamMission};
