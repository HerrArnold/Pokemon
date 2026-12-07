/* Online Catch UI; local clocks, one request at a time. */
window.TCGOnline=(()=>{
const esc=escapeStat;let root=null,match=null,send=null,selected=null,tick=null,offset=0,lastRound=0;
const card=id=>data.pokemon.find(c=>c.id===id);
const image=(src,w)=>'<img draggable="false" src="'+esc(path(src))+'" style="width:'+w+'px;max-width:100%;border-radius:5px" alt="">';
const pscore=p=>p.caught.reduce((n,id)=>n+(card(id)?.points||0),0);
const orbs=ts=>ts.map(t=>'<span class="orb official small" data-type="'+esc(t)+'" title="'+esc(labels[t]||t)+'"></span>').join('');
function stop(){clearInterval(tick);root=null;match=null;selected=null;lastRound=0;}
function clock(){if(!root?.isConnected||!match)return;const s=match,n=Date.now()+offset,fmt=t=>{const v=Math.max(0,Math.ceil((t-n)/1000));return Math.floor(v/60)+':'+String(v%60).padStart(2,'0')};const el=root.querySelector('#onlineClock');if(el)el.textContent=s.phase==='coin'?'Münzwurf: '+fmt(s.coinDeadline):s.phase==='play'?'Spielzeit '+fmt(s.endAt)+' · Aktion '+fmt(s.actionAt):'Partie beendet';}
function render(el,s,action,force=false){if(root!==el){stop();root=el;tick=setInterval(clock,250);}if(match?.id!==s.id)selected=null;const old=match;match=s;send=action;offset=s.serverNow-Date.now();const you=s.you,opp=1-you,own=s.players[you],enemy=s.players[opp],active=s.phase==='play'&&s.turn===you;const act=(name,body={})=>send(name,{revision:s.revision,...body});const result=s.winner==='draw'?'Unentschieden':s.winner===you?'Du hast gewonnen!':'Dein Gegner hat gewonnen.';
if(selected!==null&&!own.hand.some(e=>e.id===selected))selected=null;
if(!force&&old&&old.id===s.id&&old.revision===s.revision){clock();return;}
let h='<h2>Pokémon Catch · Online</h2><p id="onlineClock" style="font-weight:bold;font-size:18px"></p>';
h+='<div class="statSummary"><b>'+esc(s.names[opp])+'<small>'+pscore(enemy)+' / '+s.goal+' Punkte · '+enemy.handCount+' Handkarten</small></b><b>'+esc(s.names[you])+'<small>'+pscore(own)+' / '+s.goal+' Punkte</small></b></div>';
if(s.phase==='coin'){h+='<h3>Wer beginnt?</h3>'+(you===0?'<button data-coin="heads">Kopf</button> <button data-coin="tails">Zahl</button>':'<p>Dein Gegner wählt Kopf oder Zahl.</p>');}
else {if(s.coin)h+='<p>Münzwurf: '+(s.coin.result==='heads'?'Kopf':'Zahl')+' · '+esc(s.names[s.coin.choice===s.coin.result?0:1])+' beginnt.</p>';
h+='<p>Offene Hand von '+esc(s.names[opp])+'</p><div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center">'+enemy.hand.map(e=>image(energy(e.type).image,62)).join('')+'</div>';
h+='<h3>'+(s.phase==='finished'?result:active?'Du bist dran!':esc(s.names[opp])+' ist dran')+'</h3>';
if(s.last){const l=s.last;h+='<p>'+esc(s.names[l.p])+': '+esc(labels[l.type]||l.type)+' → '+esc(card(l.card)?.name||l.card)+(l.caught?' · gefangen!':'')+(l.automatic?' (automatisch)':'')+'</p>';}
h+='<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:10px 0">'+s.board.map((b,i)=>b?'<div data-slot="'+i+'" style="border:1px solid #627980;border-radius:9px;padding:4px;text-align:center;min-width:0"><div>'+orbs(b.attached[opp])+'</div><button data-zoom="'+esc(b.id)+'" style="padding:0;background:none;border:0">'+image(card(b.id).image,105)+'</button><div>'+orbs(b.attached[you])+'</div><small>'+card(b.id).points+' P</small><button data-play="'+i+'" '+(!active||selected===null?'disabled':'')+' style="font-size:11px;padding:4px;width:100%">Energie</button></div>':'<div></div>').join('')+'</div>';
h+='<p>Deine Hand · Energie wählen und auf ein Pokémon ziehen oder dort auf Energie tippen.</p><div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center">'+own.hand.map(e=>'<button data-energy="'+e.id+'" draggable="'+active+'" aria-pressed="'+(selected===e.id)+'" style="padding:3px;border:2px solid '+(selected===e.id?'#f6d77e':'transparent')+'" '+(!active?'disabled':'')+'>'+image(energy(e.type).image,62)+'</button>').join('')+'</div>';
h+='<button id="onlineDiscard">Gemeinsame Ablage · '+s.discard.length+'</button>';
h+='<details><summary>Gefangene Pokémon</summary><p>Gegner</p>'+enemy.caught.map(id=>image(card(id).image,45)).join('')+'<p>Du</p>'+own.caught.map(id=>image(card(id).image,45)).join('')+'</details>';}
h+='<p><button id="onlineRefresh">Aktualisieren</button> '+(s.phase==='finished'?'<button id="onlineExit">Partie verlassen</button>':'<button id="onlineForfeit">Aufgeben</button>')+'</p><small>Online-Testversion · Ergebnisse werden noch nicht im Profil gespeichert.</small>';
root.innerHTML=h;clock();
root.querySelectorAll('[data-coin]').forEach(b=>b.onclick=()=>act('coin',{choice:b.dataset.coin}));
root.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>zoom(card(b.dataset.zoom)));
root.querySelectorAll('[data-energy]').forEach(b=>{b.onclick=()=>{selected=Number(b.dataset.energy);render(root,match,send,true)};b.ondragstart=e=>{e.dataTransfer.setData('text/plain',b.dataset.energy);e.dataTransfer.effectAllowed='move';};});
root.querySelectorAll('[data-slot]').forEach(b=>{b.ondragover=e=>{if(active)e.preventDefault()};b.ondrop=e=>{e.preventDefault();const id=Number(e.dataTransfer.getData('text/plain'));if(active&&own.hand.some(x=>x.id===id))act('play',{id,slot:Number(b.dataset.slot)})};});
root.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{if(selected!==null)act('play',{id:selected,slot:Number(b.dataset.play)})});
const discard=root.querySelector('#onlineDiscard');if(discard)discard.onclick=()=>{const d=info('<h2>Gemeinsame Energieablage</h2><p>Alle Energien beider Spieler von gefangenen Pokémon.</p>'+(s.discard.length?'':'<p>Noch keine Energien abgelegt.</p>'));const g=document.createElement('div');g.className='gallery';for(const t of s.discard)g.append(img(energy(t).image,'',labels[t]));d.append(g);};
root.querySelector('#onlineRefresh').onclick=()=>send('current');
const leave=root.querySelector('#onlineExit');if(leave)leave.onclick=()=>send('leave');
const quit=root.querySelector('#onlineForfeit');if(quit)quit.onclick=()=>{if(confirm('Möchtest du die Partie wirklich aufgeben?'))act('forfeit')};
}
return {render,stop};
})();