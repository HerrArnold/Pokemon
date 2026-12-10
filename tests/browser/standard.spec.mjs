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
