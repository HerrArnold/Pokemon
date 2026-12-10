import { MINI_DECK_CARDS as cards } from './mini-tcg-catalog.js';

// Stable mission IDs are stored in the existing account profile.
export const STANDARD_MISSIONS = [
 {id:'setup',title:'Das grosse Spielfeld',question:'Wie viele Karten gehören in dein Deck, deine Starthand und deine Preiszone?',options:['30 · 4 · 3','60 · 7 · 6','60 · 6 · 7'],correct:1,feedback:'60 Deckkarten, 7 Starthandkarten, 6 Preiskarten und normalerweise 5 Bankplätze.'},
 {id:'starter',title:'Erster oder zweiter?',question:'Du möchtest im ersten eigenen Zug einen Unterstützer spielen und angreifen. Welche Position wählst du?',options:['Als Erster','Als Zweiter'],correct:1,feedback:'Der zweite Spieler darf bereits im ersten eigenen Zug einen Unterstützer spielen und angreifen, sofern die Kosten erfüllt sind.'},
 {id:'rulebox',title:'Pokémon mit Regelbox',card:'MEG/77',question:'Du machst dieses Mega-Pokémon-ex kampfunfähig. Wie viele Preise erhältst du normalerweise?',options:['1','2','3'],correct:2,feedback:'Mega-Pokémon-ex geben normalerweise 3 Preise, Pokémon-ex 2 und Pokémon ohne Regelbox meistens 1.'},
 {id:'energy',title:'Spezial-Energien',card:'POR/87',question:'Was musst du zusätzlich zum Energiesymbol beachten?',options:['Den Kartentext','Nur die Farbe','Nichts'],correct:0,feedback:'Spezial-Energien haben eigene Bedingungen und zusätzliche Effekte.'},
 {id:'ace',title:'ASS-KLASSE',card:'SSP/191',question:'Wie viele ASS-KLASSE-Karten darfst du insgesamt in dein Deck legen?',options:['Eine','Eine pro Kartenname','Vier'],correct:0,feedback:'Nur eine einzige ASS-KLASSE-Karte ist pro Deck erlaubt.'},
 {id:'conditions',title:'Spezielle Zustände',question:'Dein aktives Pokémon ist vergiftet und paralysiert. Kann es beide Zustände gleichzeitig haben?',options:['Ja','Nein'],correct:0,feedback:'Gift und Verbrennung können mit Schlaf, Paralyse oder Verwirrung kombiniert werden.'},
 {id:'counters',title:'Schadensmarken und Schutz',card:'ASC/160',question:'Du legst 6 Schadensmarken direkt auf ein Pokémon. Was bewirkt eine passende Schwäche?',options:['12 Schadensmarken','Weiterhin 6 Schadensmarken'],correct:1,feedback:'Direkt gelegte Schadensmarken werden nicht durch Schwäche oder Resistenz verändert.'},
 {id:'optional',title:'Freiwillige Effekte',card:'MEG/77',question:'Aura-Hieb erlaubt bis zu 3 Basis-Kampf-Energien anzulegen. Darfst du auch keine anlegen?',options:['Ja','Nein'],correct:0,feedback:'Bei dieser Attacke kannst du 0, 1, 2 oder 3 passende Energien anlegen.'},
 {id:'interaction',title:'Zusammenspiel der Karten',card:'TWM/153',question:'Das Stadion unterdrückt die Effekte von Pokémon-Ausrüstungen. Was passiert mit angelegten Ausrüstungen?',options:['Sie bleiben angelegt, ihr Effekt ist unterdrückt','Sie werden sofort abgelegt'],correct:0,feedback:'Die Ausrüstung bleibt am Pokémon. Nach Entfernen des Stadions kann ihr Effekt wieder gelten.'},
 {id:'exam',title:'Trainerprüfung',question:'Du hast noch 3 Preiskarten. Dein Angriff macht ein gegnerisches Mega-Pokémon-ex kampfunfähig. Was passiert normalerweise?',options:['Du nimmst 2 Preise und spielst weiter','Du nimmst 3 Preise und gewinnst'],correct:1,feedback:'Du gewinnst, wenn du deine letzte Preiskarte genommen hast.'}
];
export function mountStandardLearning(root,{load=()=>[],save=()=>{},onPractice=null,practicalIds=['optional']}={}){
 const solved=new Set(load().filter(id=>STANDARD_MISSIONS.some(m=>m.id===id)));
 let selected=null;
 function render(){
  if(!selected){
   root.innerHTML='<h2>Deine Missionen</h2><p>'+solved.size+' / '+STANDARD_MISSIONS.length+' abgeschlossen</p><div class="menuGrid">'+STANDARD_MISSIONS.map((m,i)=>'<button class="menuTile" data-standard-mission="'+m.id+'"><b>'+(i+1)+'. '+m.title+'</b><small>'+(solved.has(m.id)?'✓ Abgeschlossen':'Mission starten')+'</small></button>').join('')+'</div>';
   root.querySelectorAll('[data-standard-mission]').forEach(b=>b.onclick=()=>{selected=STANDARD_MISSIONS.find(m=>m.id===b.dataset.standardMission);render();});return;
  }
  const m=selected;
  root.innerHTML='<article class="miniLesson"><h2>'+m.title+'</h2><p>'+m.question+'</p>'+(m.card?'<div class="miniLearnScene"><div class="miniLearnCard"><img src="'+cards[m.card].image+'" alt="'+cards[m.card].name+'"></div></div>':'')+'<div class="miniLessonNav">'+m.options.map((o,i)=>'<button type="button" data-standard-answer="'+i+'">'+o+'</button>').join('')+'</div><p role="status" class="miniLessonFeedback"></p><button data-standard-back>Zurück zu den Missionen</button></article>';
  root.querySelector('[data-standard-back]').onclick=()=>{selected=null;render();};
  const feedback=root.querySelector('[role=status]');
  root.querySelectorAll('[data-standard-answer]').forEach(b=>b.onclick=()=>{
   if(Number(b.dataset.standardAnswer)!==m.correct){feedback.textContent='Versuche es nochmals.';return;}
   if(practicalIds.includes(m.id)&&onPractice){
    feedback.textContent=m.feedback;
    const practice=document.createElement('button');practice.type='button';practice.className='primary';practice.textContent='Jetzt auf dem Spielfeld üben';
    feedback.after(practice);
    practice.onclick=async()=>{practice.disabled=true;try{await onPractice(success=>{if(success){solved.add(m.id);save([...solved]);}selected=m;render();root.querySelector('.miniLessonFeedback').textContent=success?'Mission geschafft!':'Versuche die Mission erneut.';},m.id);}catch(error){practice.disabled=false;feedback.textContent=error.message;}};
   }else{solved.add(m.id);save([...solved]);feedback.textContent=m.feedback;}
   root.querySelectorAll('[data-standard-answer]').forEach(x=>x.disabled=true);
   b.classList.add('miniLessonCorrect');
  });
 }
 render();
}
