import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from '/home/javier.caceres/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const server=spawn('python3',['-m','http.server','4199','--bind','127.0.0.1','--directory',new URL('../docs/dpo',import.meta.url).pathname],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<40;i++){try{await fetch('http://127.0.0.1:4199/');break;}catch{await new Promise(r=>setTimeout(r,100));}}
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:1444,height:914}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.route('**/fixture',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/cdq-v3/src/remision-tracking.css"><style>*{box-sizing:border-box}body{font-family:Arial;margin:0;background:#f1f6f8;color:#17364c}main{max-width:1180px;margin:auto;padding:20px}.panel{background:white;padding:20px;border-radius:10px}.rt-group{padding:0}button{padding:10px;cursor:pointer}</style><main id="root"></main><script type="module">import {trackingPanel,bindTracking} from '/cdq-v3/src/remision-tracking.js';import {trackingDemoData} from '/demo/tracking-data.js';const db=trackingDemoData(),f={};window.draw=()=>{document.querySelector('#root').innerHTML=trackingPanel(db,f);bindTracking({filter:f,cacs:db.cacs,onChange:window.draw});};draw();</script>`}));
 await page.goto('http://127.0.0.1:4199/fixture');await page.locator('.rt-management-totals').first().waitFor();
 const north=()=>page.locator('.rt-group').filter({has:page.locator('.rt-management-name',{hasText:'Norte'})});
 assert.equal(await north().locator('[data-rt-cacs]').innerText(),'CAC: 3');assert.equal(await north().locator('[data-rt-documents]').innerText(),'Documentos: 300');
 assert.match(await page.locator('.rt-summary').innerText(),/Total de documentos/);
 assert.match(await page.locator('.rt-summary').innerText(),/Remisiones: 6/);
 const count=requests.length;
 await page.locator('[data-rt-filter="cac"]').selectOption('l');assert.equal(await north().locator('[data-rt-cacs]').innerText(),'CAC: 3');await page.locator('[data-apply-filters]').click();
 assert.equal(await north().locator('[data-rt-cacs]').innerText(),'CAC: 1');assert.equal(await north().locator('[data-rt-documents]').innerText(),'Documentos: 80');
 assert.equal(await page.locator('.rt-filters').evaluate(el=>el.parentElement.open),false);
 await page.locator('.rt-filters').locator('..').locator(':scope > summary').click();
 await page.locator('[data-rt-filter="cac"]').selectOption('');await page.locator('[data-apply-filters]').click();assert.equal(requests.length,count);
 assert(await north().locator('.rt-management-heading').evaluate(el=>el.querySelector('.rt-management-totals').getBoundingClientRect().left>el.querySelector('.rt-management-name').getBoundingClientRect().right));
 await page.screenshot({path:'/tmp/cah-resumen-gerencia-desktop.png',fullPage:true});await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert(await page.locator('.rt-management-totals').evaluateAll(es=>es.every(e=>e.getBoundingClientRect().right<=390)));
 await page.screenshot({path:'/tmp/cah-resumen-gerencia-mobile.png',fullPage:true});assert.deepEqual(errors,[]);assert(requests.every(u=>u.startsWith('http://127.0.0.1:4199/')));
 console.log('PASS encabezado: escritorio a la derecha, móvil sin desbordamiento, filtros aplicados y cero consultas adicionales.');
}finally{await browser?.close();server.kill();}
