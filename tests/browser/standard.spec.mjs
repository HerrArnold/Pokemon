import {test,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
test('Standard setup, coin, opening board and deck library',async({page})=>{
 test.setTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',route=>route.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto('http://127.0.0.1:8765/');
 await page.evaluate(async()=>{
   // Use the real page's global UI helpers, without modifying production access controls.
   const home=document.getElementById('home');home.replaceChildren();
   const mount=document.createElement('section');home.append(mount);
   const {mountMiniTcgSetup}=await import('/src/mini-tcg-board.js');
   mountMiniTcgSetup(mount,()=>{},'standard');
 });
 await expect(page.locator('select[name=own] option')).toHaveCount(9);
 await page.selectOption('select[name=own]','dragapult-hammers');
 await page.selectOption('select[name=opponent]','mega-excadrill');
 await mkdir('browser-artifacts',{recursive:true});
 await page.screenshot({path:'browser-artifacts/01-setup.png',fullPage:true});
 await page.getByRole('button',{name:'Partie starten'}).click();
 await expect(page.getByRole('heading',{name:'Kopf oder Zahl?'})).toBeVisible();
 await page.screenshot({path:'browser-artifacts/02-coin.png'});
 await page.evaluate(()=>{let seed=314159;let first=true;Math.random=()=>{if(first){first=false;return 0.25;}seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};});
 await page.getByRole('button',{name:'Kopf',exact:true}).click();
 const startChoice=page.getByRole('button',{name:'Ich beginne',exact:true});
 await expect(startChoice.or(page.locator('.standardTcgField')).first()).toBeVisible({timeout:20000});
 if(await startChoice.isVisible())await startChoice.click();
 else console.log('Computer won coin; Stalobor chooses second.');
 await expect(page.locator('.standardTcgField')).toBeVisible({timeout:30000});
 await expect(page.locator('.matchClock')).toBeVisible();
 await expect(page.locator('[data-seat="0"][data-slot="-1"]')).toBeVisible();
 // Finish the actual opening through the same drag/drop controls as a player.
 for(let i=0;i<30;i++){
   if(await page.locator('.miniNotice').textContent()==='Du bist am Zug.')break;
   const dialog=page.locator('.miniEffectDialog[open] [data-mini-choice]').first();
   if(await dialog.isVisible()){await dialog.click();continue;}
   const notice=await page.locator('.miniNotice').textContent();
   if(notice.includes('aktives Basis-Pokémon')){
     const card=page.locator('[data-mini-hand].miniCanPlay').first();
     if(await card.isVisible()){
       const from=await card.boundingBox(),to=await page.locator('[data-seat="0"][data-slot="-1"]').boundingBox();
       await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
       await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:12});await page.mouse.up();
     }
   }else{
     const confirm=page.getByRole('button',{name:'Aufstellung bestätigen'});
     if(await confirm.isVisible())await confirm.click();
     else if(await page.locator('.miniMessageActions [data-mini-choice]').first().isVisible())await page.locator('.miniMessageActions [data-mini-choice]').first().click();
   }
   await page.waitForTimeout(750);
 }
 await expect(page.locator('.miniNotice')).toHaveText('Du bist am Zug.',{timeout:30000});
 await expect(page.locator('.miniYourPrices .miniPrize')).toHaveCount(6);
 await expect(page.locator('.miniOpponentPrices .miniPrize')).toHaveCount(6);
 await expect(page.locator('[data-seat="0"][data-slot="-1"] .miniCardFace')).toBeVisible();
 await expect(page.locator('[data-seat="1"][data-slot="-1"] .miniCardFace')).toBeVisible();
 await page.evaluate(async()=>{await Promise.race([Promise.all([...document.querySelectorAll('.standardTcgField img')].map(img=>img.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,12000))]);});
 console.log('Opening unavailable images:',JSON.stringify(await page.locator('.standardTcgField img').evaluateAll(imgs=>imgs.filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src))));
 await page.screenshot({path:'browser-artifacts/03-board.png',fullPage:true});
 await page.setViewportSize({width:412,height:915});
 await page.screenshot({path:'browser-artifacts/04-mobile.png',fullPage:true});
 await page.locator('[data-mini-leave]').click();
 await page.evaluate(async()=>{
   const home=document.getElementById('home');home.replaceChildren();
   const {mountStandardDeckLibrary}=await import('/src/standard-tcg-library.js');
   mountStandardDeckLibrary(home);
 });
 await expect(page.locator('#home details')).toHaveCount(8);
 await page.locator('#home details summary').first().click();
 await page.screenshot({path:'browser-artifacts/05-library.png',fullPage:true});
 expect(errors).toEqual([]);
});

test('Standard expanded bench and stadium visual fixture',async({page})=>{
 test.setTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',route=>route.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto('http://127.0.0.1:8765/');
 await page.evaluate(async()=>{
   const {renderMiniTcgOnline}=await import('/src/mini-tcg-board.js');
   const {MINI_DECK_CARDS:cards}=await import('/src/mini-tcg-catalog.js');
   const tera=Object.keys(cards).find(id=>cards[id].tera);
   if(!tera)throw Error('No Tera Pokémon in catalog');
   let next=1;
   const unit=(id,owner)=>({id:next++,owner,stack:[id],energy:[],tool:null,damage:0,putOnTurn:0,evolvedTurn:0});
   const p=(owner,deckId)=>({index:owner,deckId,active:unit(tera,owner),bench:Array.from({length:8},(_,i)=>i<4?unit('MEG/54',owner):null),hand:owner?[]:['MEE/5','MEG/127','ASC/158'],handCount:3,deckCount:45,prizeCount:6,discard:[],knownBottom:[]});
   // Rendering fixture only: not a multiplayer feature or proof of a legal game history.
   renderMiniTcgOnline({id:'visual-standard-fixture',you:0,names:['Testspieler','Computer'],serverNow:Date.now(),revision:1,sequence:1,phase:'play',paused:false,turn:0,game:{format:'standard',turn:4,current:0,players:[p(0,'dragapult-hammers'),p(1,'mega-excadrill')],stadium:{id:'SCR/131',owner:0}},decision:null,motion:[],startAt:Date.now(),actionAt:Date.now()+30000,endAt:Date.now()+1800000},()=>{});
 });
 await expect(page.locator('.standardTcgField .miniBenchExpanded')).toHaveCount(2);
 await expect(page.locator('.miniYourBench [data-slot]')).toHaveCount(8);
 await expect(page.locator('.miniOpponentBench [data-slot]')).toHaveCount(8);
 await expect(page.locator('.miniZoneShared svg image')).toHaveCount(1);
 await expect(page.locator('[data-mini-stadium]')).toBeVisible();
 await mkdir('browser-artifacts',{recursive:true});
 await expect(page.locator('.actionClock')).toHaveText(/^\d+:\d{2}$/);
 await page.evaluate(async()=>{
   await Promise.race([Promise.all([...document.querySelectorAll('.standardTcgField img')].map(img=>img.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,12000))]);
 });
 await page.waitForTimeout(1000);
 const missing=await page.locator('.standardTcgField img').evaluateAll(imgs=>imgs.filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src));
 console.log('Expanded fixture unavailable images:',JSON.stringify(missing));
 await page.screenshot({path:'browser-artifacts/06-expanded-stadium.png',fullPage:true});
 await page.setViewportSize({width:412,height:915});
 await page.screenshot({path:'browser-artifacts/07-expanded-mobile.png',fullPage:true});
 expect(errors).toEqual([]);
});
