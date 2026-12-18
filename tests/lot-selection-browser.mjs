import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {chromium} from '/home/javier.caceres/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const moduleUrl=new URL('../docs/dpo/cdq-v3/src/managed-records-ui.js',import.meta.url).href;
writeFileSync('/tmp/lot-selection-integration.html',`<section data-managed-collection="lotes"><div class="section-line"></div><button data-conciliate-open></button><button id="managed-delete"></button><table><tbody>${Array.from({length:51},(_,i)=>'<tr '+(i>19?'hidden':'')+'><td><input type="checkbox" data-lot-select="l'+i+'" data-conciliate-select="l'+i+'" data-managed-select="l'+i+'"></td></tr>').join('')}</tbody></table></section><script type="module">import {bindManagedRecords} from '${moduleUrl}';bindManagedRecords({db:{},cloud:{},esc:String,load(){}});window.ready=true;</script>`);
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--allow-file-access-from-files']});
try{
 const p=await browser.newPage();await p.goto('file:///tmp/lot-selection-integration.html');await p.waitForFunction(()=>window.ready);
 await p.evaluate(()=>{window.batches=0;document.querySelector('section').addEventListener('lot-selection-change',()=>window.batches++);});
 await p.locator('[data-lot-master]').click();
 assert.equal(await p.locator('[data-lot-select]:checked').count(),51);assert.equal(await p.evaluate(()=>window.batches),1);
 assert(await p.locator('[data-conciliate-open]').isDisabled());assert((await p.locator('[data-lot-selection-status]').textContent()).includes('hasta 50'));
 assert.equal(await p.locator('#managed-delete').textContent(),'Eliminar seleccionados (51)');
 await p.locator('[data-lot-master]').click();assert.equal(await p.locator('[data-lot-select]:checked').count(),0);
 await p.locator('[data-lot-select]').first().check();assert(await p.locator('[data-lot-master]').evaluate(e=>e.indeterminate));
 await p.evaluate(()=>{for(const e of [...document.querySelectorAll('[data-lot-select]')].slice(25))e.closest('tr').remove();});
 await p.locator('[data-lot-master]').click();assert.equal(await p.locator('[data-lot-select]:checked').count(),25);assert(!(await p.locator('[data-conciliate-open]').isDisabled()));
 assert.equal(await p.locator('[data-conciliate-open]').textContent(),'Conciliar seleccionados (25)');
 await p.locator('[data-lot-master]').click();assert.equal(await p.locator('[data-lot-select]:checked').count(),0);
 console.log('PASS: clic real, todas las páginas, seleccionar/desmarcar, estado parcial, una actualización, contadores y límite 50.');
}finally{await browser.close();}
