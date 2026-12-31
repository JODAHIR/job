import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from '/home/javier.caceres/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const server=spawn('python3',['-m','http.server','4195','--bind','127.0.0.1','--directory',new URL('../docs/dpo',import.meta.url).pathname],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<50;i++){try{await fetch('http://127.0.0.1:4195/');break;}catch{await new Promise(r=>setTimeout(r,100));}}
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1444,height:914}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/firebase-client.bundle.js*',route=>route.fulfill({contentType:'application/javascript',body:`
 import {demo} from '/cdq-v3/src/seed.js';
 export async function connectFirebase(){
 const profile={active:true,role:'director',description:'Prueba'},auth={currentUser:{uid:'test',emailVerified:true}};
 window.loads=[];
 return {spark:true,profile,auth,watchAuth:()=>()=>{},watchProfile:()=>()=>{},
 load:async({selection=null,onProfileValidated}={})=>{if(onProfileValidated)selection=onProfileValidated(profile);window.loads.push(structuredClone(selection));const db=demo();db.remisionControls=[];db.lotManagement=[];db.lotVerifications=[];db.lotRequirements=[];db.lotAssignments=[];db.catalogVersions=[];db.readSelection=selection;db.deletedRecords=[];db.administrationLoaded=true;
 if(selection){const ids=new Set(db.remisiones.filter(r=>(!selection.year||r.year==selection.year)&&(!selection.month||r.month==selection.month)&&(!selection.half||r.half==selection.half)&&(!selection.gerencia||db.cacs.find(c=>c.id===r.cacId)?.gerenciaId===selection.gerencia)&&(!selection.cac||r.cacId===selection.cac)).map(r=>r.id));db.lotes=db.lotes.filter(l=>ids.has(l.remisionId));const lots=new Set(db.lotes.map(l=>l.id));db.documentos=db.documentos.filter(d=>lots.has(d.loteId));const docs=new Set(db.documentos.map(d=>d.id));db.observaciones=db.observaciones.filter(o=>docs.has(o.documentId));}
 return db;},loadAdministration:async()=>{},prepareManagement:async()=>{},call:async()=>{throw Error('No debe escribir');}};
 }`}));
 await page.goto('http://127.0.0.1:4195/#/informes/tracking/list');
 await page.locator('[data-rt-filter="year"]').waitFor();
 assert.equal((await page.evaluate(()=>window.loads))[0].year,String(new Date().getFullYear()));
 await page.locator('[data-rt-filter="year"]').selectOption('2026');
 await page.locator('[data-rt-filter="month"]').selectOption('10');
 await page.locator('[data-rt-filter="half"]').selectOption('');
 assert.equal((await page.evaluate(()=>window.loads)).length,1,'Draft changes must not read');
 await page.locator('.rt-filters [data-apply-filters]').click();
 await page.waitForFunction(()=>window.loads.at(-1)?.month==='10'&&!document.querySelector('.content')?.inert);
 const count=await page.evaluate(()=>window.loads.length);
 await page.locator('[data-rt-filter="state"]').selectOption('Registrada');await page.locator('.rt-filters [data-apply-filters]').click();
 assert.equal(await page.evaluate(()=>window.loads.length),count);
 await page.locator('[data-rt-clear]').click();await page.locator('[data-rt-filter="month"]').selectOption('');await page.locator('[data-rt-filter="half"]').selectOption('');await page.locator('.rt-filters [data-apply-filters]').click();await page.waitForFunction(()=>window.loads.at(-1)?.month===''&&!document.querySelector('.content')?.inert);
 assert.equal(await page.locator('.rt-period-status').count(),await page.locator('.rt-period').count());
 if(await page.locator('.rt-period summary').count()){const n=await page.evaluate(()=>window.loads.length);await page.locator('.rt-period summary').first().click();assert.equal(await page.evaluate(()=>window.loads.length),n);}
 await page.evaluate(()=>location.hash='#/dashboard');await page.waitForFunction(()=>window.loads.at(-1)===null&&!document.querySelector('.content')?.inert);
 assert(await page.locator('.intel-kpis').count());
 await page.evaluate(()=>location.hash='#/informes/tracking/list');await page.locator('[data-rt-filter="year"]').waitFor();
 await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'/tmp/cah-semaforo-mobile.png',fullPage:true});
 await page.setViewportSize({width:1444,height:914});await page.screenshot({path:'/tmp/cah-semaforo-desktop.png',fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('PASS integración: Seguimiento solicita período/ámbito, estado y acordeones sin nuevas cargas, limpiar filtros, Dashboard vuelve a inventario completo, navegación y móvil.');
}finally{await browser?.close();server.kill();}
