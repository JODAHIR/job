import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from '/home/javier.caceres/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const server=spawn('python3',['-m','http.server','4196','--bind','127.0.0.1','--directory',new URL('../docs/dpo',import.meta.url).pathname],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<50;i++){try{await fetch('http://127.0.0.1:4196/');break;}catch{await new Promise(r=>setTimeout(r,100));}}
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const errors=[];
 for(const [role,hash,target] of [['asistente','','remisiones'],['asistente','#/dashboard','remisiones'],['consulta','','tracking'],['consulta','#/dashboard','tracking'],['technical','','dashboard'],['director','','dashboard'],['gerente','','remisiones'],['consulta','#/informes/reports/list','reports']]){
 const page=await browser.newPage({viewport:{width:1444,height:914}});page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/firebase-client.bundle.js*',route=>route.fulfill({contentType:'application/javascript',body:`
 import {demo} from '/cdq-v3/src/seed.js';
 export async function connectFirebase(){
 const profile={active:true,role:new URL(location.href).searchParams.get('role')||'consulta',gerencias:['g1'],gerenciaId:'g1',description:'Prueba'},auth={currentUser:{uid:'test',emailVerified:true}};
 window.loads=[];
 return {spark:true,profile:null,auth,watchAuth:()=>()=>{},watchProfile:()=>()=>{},
 load:async function({selection=null,onProfileValidated}={}){this.profile=profile;if(onProfileValidated)selection=onProfileValidated(profile);window.loads.push(structuredClone(selection));const db=demo();db.remisionControls=[];db.lotManagement=[];db.lotVerifications=[];db.lotRequirements=[];db.lotAssignments=[];db.catalogVersions=[];db.readSelection=selection;db.deletedRecords=[];db.administrationLoaded=true;
 if(selection){const ids=new Set(db.remisiones.filter(r=>(!selection.year||r.year==selection.year)&&(!selection.month||r.month==selection.month)&&(!selection.half||r.half==selection.half)&&(!selection.gerencia||db.cacs.find(c=>c.id===r.cacId)?.gerenciaId===selection.gerencia)&&(!selection.cac||r.cacId===selection.cac)).map(r=>r.id));db.lotes=db.lotes.filter(l=>ids.has(l.remisionId));const lots=new Set(db.lotes.map(l=>l.id));db.documentos=db.documentos.filter(d=>lots.has(d.loteId));const docs=new Set(db.documentos.map(d=>d.id));db.observaciones=db.observaciones.filter(o=>docs.has(o.documentId));}
 return db;},loadAdministration:async()=>{},prepareManagement:async()=>{},call:async()=>{throw Error('No debe escribir');}};
 }`}));

 await page.goto('http://127.0.0.1:4196/?role='+role+hash);
 await page.waitForFunction(()=>window.loads?.length&&!document.querySelector('.content')?.inert);
 await page.locator('.content h1').waitFor();
 assert((await page.evaluate(()=>location.hash)).includes(target==='dashboard'?'dashboard':'/'+target+'/list'));
 let loads=await page.evaluate(()=>window.loads);
 assert.equal(loads.length,1,role+' startup should load once');
 if(['remisiones','tracking'].includes(target))assert.notEqual(loads[0],null,role+' must select before reading');
 if(target==='tracking')assert.equal(loads[0].year,String(new Date().getFullYear()));
 if(target==='dashboard'){
 const progress=page.locator('[data-accordion="responsible-progress"]');
 const daily=page.locator('[data-accordion="daily-verification"]');
 assert.equal(await progress.evaluate(el=>el.open),false);
 assert.equal(await daily.evaluate(el=>el.open),false);
 await progress.locator(':scope > summary').click();
 await page.locator('[data-rp-apply]').waitFor();
 await page.locator('[data-rp-apply]').click();
 assert.equal(await progress.evaluate(el=>el.open),true);
 assert.equal(await page.locator('.rp-filters').evaluate(el=>el.parentElement.open),false);
 await daily.locator(':scope > summary').click();
 await page.locator('[data-verification-day]').fill('2026-11-16');
 await page.locator('[data-verification-day]').dispatchEvent('change');
 assert.equal(await daily.evaluate(el=>el.open),true);
 assert.equal(await progress.evaluate(el=>el.open),true);
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'/tmp/cah-dashboard-accordions-mobile.png',fullPage:true});
 await page.setViewportSize({width:1444,height:914});
 }
 if(role==='consulta'){
 assert.equal(await page.locator('#institution-nav [title="Dashboard"]').count(),0);
 assert(await page.locator('#institution-nav [data-route="#/informes/reports/list"]').count());
 assert.equal(await page.locator('.floating-register').count(),0);
 await page.evaluate(()=>location.hash='#/dashboard');
 await page.waitForFunction(()=>location.hash==='#/informes/tracking/list');
 assert.equal(await page.locator('.intel-kpis').count(),0);
 }
 await page.reload();await page.locator('.content h1').waitFor();
 assert.equal((await page.evaluate(()=>window.loads)).length,1,role+' reload');
 await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS inicio: cinco roles, perfil inicialmente desconocido, una carga inicial, recarga, Dashboard bloqueado para consulta, reportes visibles sin registro.');
}finally{await browser?.close();server.kill();}
