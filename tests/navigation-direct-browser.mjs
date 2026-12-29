import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {chromium} from '/home/javier.caceres/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=new URL('../docs/dpo/cdq-v3/src/',import.meta.url).href;
writeFileSync('/tmp/cah-navigation-test.html',`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="${root}styles.css"><div id="app"></div><script type="module">
import {navigationMarkup,bindNavigation} from '${root}navigation-ui.js';
import {modules,functionsFor,allowed,routeFor} from '${root}navigation.js?reportes-20261217';
window.render=(page='remisiones',role='technical',fn='list')=>{
 const ctx={mode:'cloud',spark:true,profile:{active:true,role,gerenciaId:'g',gerencias:['g']}};
 document.querySelector('#app').innerHTML=navigationMarkup(page,fn,ctx)+'<main><button id="nav-mobile">Menú</button><div class="content"><h1>Consulta</h1></div></main>';
 bindNavigation(hash=>window.lastRoute=hash);
 document.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>window.formRequested=b.dataset.new);
 return {float:!!document.querySelector('.floating-register'),expected:fn==='list'&&allowed(page,ctx)&&functionsFor(modules.find(m=>m.id===page),ctx).some(f=>f.action==='new')};
};window.ready=true;window.render();</script>`);
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--allow-file-access-from-files']});
try{
 const page=await browser.newPage({viewport:{width:1444,height:914}});await page.goto('file:///tmp/cah-navigation-test.html');await page.waitForFunction(()=>window.ready);
 for(const role of ['technical','director','asistente','gerente'])for(const module of ['remisiones','lotes','documentos','observaciones','gerencias','cacs','reports']){
 const state=await page.evaluate(([m,r])=>window.render(m,r),[module,role]);assert.equal(state.float,state.expected,role+' '+module);
 assert.equal(await page.locator('#institution-nav button').filter({hasText:/^(Consultar|Registrar)$/}).count(),0);
 }
 await page.evaluate(()=>window.render());
 await page.locator('#institution-nav [data-route="#/operativo/remisiones/list"]').click();assert.equal(await page.evaluate(()=>window.lastRoute),'#/operativo/remisiones/list');
 await page.locator('.floating-register').click();assert.equal(await page.evaluate(()=>window.formRequested),'remisiones');
 await page.locator('[data-module="lotes"]').click();await page.locator('[data-route="#/operativo/lotes/mass"]').click();assert.equal(await page.evaluate(()=>window.lastRoute),'#/operativo/lotes/mass');
 assert.equal((await page.evaluate(()=>window.render('lotes','technical','mass'))).float,false);
 await page.evaluate(()=>window.render('reports'));assert.equal(await page.locator('[data-route="#/informes/reports/management"]').count(),1);
 await page.evaluate(()=>window.render());await page.screenshot({path:'/tmp/navigation-desktop.png'});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.render());
 const box=await page.locator('.floating-register').boundingBox();assert(box.x>=0&&box.x+box.width<=390&&box.y+box.height<=844);
 await page.locator('#nav-mobile').click();assert(!(await page.locator('.floating-register').isVisible()));
 await page.locator('#institution-nav [data-route="#/operativo/remisiones/list"]').click();assert(await page.locator('.floating-register').isVisible());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 console.log('PASS: navegación directa, permisos de cuatro roles, registro, carga masiva, reportes, ausencia de subaccesos redundantes y menú móvil.');
}finally{await browser.close();}
