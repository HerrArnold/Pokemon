import {test,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
test('Standard setup, coin, opening board and deck library',async({page})=>{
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
 await page.evaluate(()=>{Math.random=()=>0.314159;});
 await page.getByRole('button',{name:'Kopf',exact:true}).click();
 await page.getByRole('button',{name:'Ich beginne',exact:true}).click({timeout:15000});
 await expect(page.locator('.standardTcgField')).toBeVisible({timeout:30000});
 await expect(page.locator('.matchClock')).toBeVisible();
 await expect(page.locator('[data-seat="0"][data-slot="-1"]')).toBeVisible();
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
