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
