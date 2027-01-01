import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from '/home/javier.caceres/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const server=spawn('python3',['-m','http.server','4197','--bind','127.0.0.1','--directory',new URL('../docs/dpo',import.meta.url).pathname],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<50;i++){try{await fetch('http://127.0.0.1:4197/');break;}catch{await new Promise(r=>setTimeout(r,100));}}
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const errors=[];
 for(const [role,hash,target] of [['asistente','','remisiones'],['consulta','','tracking']]){
 const page=await browser.newPage({viewport:{width:1444,height:914}});page.setDefaultTimeout(8000);console.log('TEST',role,target);page.on('pageerror',e=>errors.push(e.message));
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

 await page.goto('http://127.0.0.1:4197/?role='+role+hash);
 await page.waitForFunction(()=>window.loads?.length&&!document.querySelector('.content')?.inert);
 await page.locator('.content h1').waitFor();
 assert((await page.evaluate(()=>location.hash)).includes(target==='dashboard'?'dashboard':'/'+target+'/list'));
 let loads=await page.evaluate(()=>window.loads);
 assert.equal(loads.length,1,role+' startup should load once');
 if(['remisiones','tracking'].includes(target))assert.notEqual(loads[0],null,role+' must select before reading');
 if(target==='tracking')assert.equal(loads[0].year,String(new Date().getFullYear()));
 const attr=target==='tracking'?'data-rt-filter':'data-filter';
 const panel=target==='tracking'?'.rt-filters':'section.filters';
 const period=await page.evaluate(()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Asuncion',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).map(p=>[p.type,p.value]));return {year:p.year,month:String(+p.month),half:+p.day<=15?'1':'2'};});
 for(const key of ['year','month','half'])assert.equal(await page.locator(`[${attr}="${key}"]`).inputValue(),period[key]);
 if(target==='remisiones')await page.locator('details.filter-section').first().locator('summary').click();
 console.log('Defaults OK');const before=await page.evaluate(()=>window.loads.length);
 await page.locator(`[${attr}="year"]`).selectOption('2026');await page.locator(`[${attr}="month"]`).selectOption('10');await page.locator(`[${attr}="half"]`).selectOption('');
 console.log('Draft OK');assert.equal(await page.evaluate(()=>window.loads.length),before);
 await page.locator(panel+' [data-apply-filters]').click();
 await page.waitForFunction(()=>window.loads.at(-1)?.month==='10'&&!document.querySelector('.content')?.inert);
 assert.equal(await page.evaluate(()=>window.loads.length),before+1);
 assert.equal(await page.locator(panel).evaluate(el=>el.parentElement.open),false);
 await page.locator(panel).locator('..').locator(':scope > summary').click();
 if(target==='tracking')await page.locator('[data-rt-clear]').click();else await page.locator('#clear-filters').click();
 assert.equal(await page.evaluate(()=>window.loads.length),before+1,'Reset only edits fields');
 await page.locator(panel+' [data-apply-filters]').click();
 await page.waitForFunction(month=>window.loads.at(-1)?.month===month&&!document.querySelector('.content')?.inert,period.month);
 await page.reload();await page.locator('.content h1').waitFor();
 assert.equal((await page.evaluate(()=>window.loads)).length,1,role+' reload');
 await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS filtros manuales: período actual en Remisiones y Seguimiento, cambios sin lecturas, Aplicar con una carga, Restablecer sin consulta y recarga.');
}finally{await browser?.close();server.kill();}
