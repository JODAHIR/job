import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {chromium} from '/home/javier.caceres/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=new URL('../docs/dpo/cdq-v3/src/',import.meta.url).href;
writeFileSync('/tmp/cah-consulta-dashboard.html',`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="${root}styles.css"><div id="app"></div><dialog id="modal"></dialog><script type="module">
import {demo} from '${root}seed.js';
import {dashboardFilters,intelligencePanel,bindIntelligence} from '${root}intelligence-ui.js';
import {reportButton,bindRemisionReports} from '${root}remision-report-ui.js';
import {navigationMarkup} from '${root}navigation-ui.js';
const db=demo(),profile={active:true,role:'consulta',description:'Usuario de prueba'},f={year:'',month:'',half:'',gerencia:'',cac:''};let level='executive';
const rem={id:'pdf',cacId:'c1',receivedOn:'2026-10-20',expediente:'PRUEBA-001'};db.remisiones.push({...rem,year:2026,month:10,half:1});
const data={closure:{eligible:true,remissions:[rem]},management:{id:'g1',name:'Gerencia Prueba'},period:{year:2026,month:10,half:1},issuer:'Usuario de prueba',issuerRole:'consulta',missingReport:{rows:[{cacId:'c1',cac:'CAC Centro',number:'123',type:'RES',detail:'Documento pendiente'}]}};
const cloud={spark:true,profile,auth:{currentUser:{uid:'reader',emailVerified:true}},call:async(name)=>{if(name!=='readRemisionClosure')throw Error('Escritura inesperada');window.reads++;return data;}};
window.reads=0;window.ready=false;window.current=f;
function render(){document.querySelector('#app').innerHTML=navigationMarkup('dashboard','list',{mode:'cloud',profile,spark:true})+'<main><div class="content">'+dashboardFilters(db,f)+intelligencePanel(db,f,level,'consulta')+'<div class="remision-period-group">'+reportButton(db,cloud,[rem],String)+'<p data-report-status hidden></p></div></div></main>';
 bindIntelligence({db,f,render,setLevel:v=>level=v,openRecord(){},cloud,mode:'cloud'});
 document.querySelectorAll('[data-filter]').forEach(e=>e.onchange=()=>{f[e.dataset.filter]=e.value;if(e.dataset.filter==='gerencia')f.cac='';render();});
 bindRemisionReports({db,cloud});
}
render();window.ready=true;
</script>`);
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--allow-file-access-from-files']});
try{
 const page=await browser.newPage({viewport:{width:1444,height:914},acceptDownloads:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///tmp/cah-consulta-dashboard.html');await page.waitForFunction(()=>window.ready);
 assert.equal(await page.locator('#institution-nav [data-route="#/dashboard"]').count(),1);
 assert.equal(await page.locator('.floating-register').count(),0);
 assert.equal(await page.locator('#responsible-progress').count(),0);
 await page.locator('[data-filter-section="scope"] summary').click();
 await page.locator('[data-filter="gerencia"]').selectOption('g2');assert.equal(await page.evaluate(()=>window.current.gerencia),'g2');
 assert.deepEqual(await page.locator('[data-filter="cac"] option').evaluateAll(xs=>xs.map(x=>x.value)),['','c3','c4']);
 await page.locator('[data-filter="gerencia"]').selectOption('');
 await page.locator('[data-filter-section="dates"] summary').click();await page.locator('[data-filter="month"]').selectOption('10');assert.equal(await page.evaluate(()=>window.current.month),'10');
 for(const kind of ['normal','faltantes']){
  await page.locator(kind==='normal'?'[data-remision-report]:not([data-report-kind])':'[data-report-kind="faltantes"]').click();
  const modal=page.locator('dialog.report-pdf-preview');await modal.waitFor();assert((await modal.locator('iframe').getAttribute('src')).startsWith('blob:'));
  const downloadPromise=page.waitForEvent('download');await modal.getByRole('link',{name:'Descargar PDF'}).click();const download=await downloadPromise;
  const path=await download.path();assert.equal(readFileSync(path).subarray(0,4).toString(),'%PDF');assert(download.suggestedFilename().endsWith('.pdf'));
  await modal.getByRole('button',{name:'Cerrar'}).click();await modal.waitFor({state:'detached'});assert.equal(await modal.count(),0);
 }
 await page.setViewportSize({width:390,height:844});await page.locator('[data-report-kind="faltantes"]').click();const box=await page.locator('dialog.report-pdf-preview').boundingBox();assert(box.x>=0&&box.x+box.width<=391);assert(box.height<=844);
 await page.locator('dialog.report-pdf-preview').press('Escape');await page.locator('dialog.report-pdf-preview').waitFor({state:'detached'});assert.equal(await page.locator('dialog.report-pdf-preview').count(),0);
 assert.equal(await page.evaluate(()=>window.reads),3);assert.deepEqual(errors,[]);
 console.log('PASS: dashboard consulta, filtros por gerencia/mes, CAC dependientes, vista previa y descarga real de ambos PDF, cierre/Escape y ancho móvil; sin acciones de escritura.');
}finally{await browser.close();}
