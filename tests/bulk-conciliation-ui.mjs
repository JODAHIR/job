import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {parseHTML} from '/tmp/cdq-bulk-dom-ready/node_modules/linkedom/esm/index.js';
import {bindBulkConciliation} from '../docs/dpo/cdq-v3/src/bulk-conciliation-ui.js';
async function scenario(count){
 const {document}=parseHTML(`<html><body><section data-managed-collection="lotes"><button data-conciliate-open></button>${Array.from({length:count},(_,i)=>`<input data-conciliate-select="l${i}">`).join('')}</section><dialog id="modal"></dialog></body></html>`);globalThis.document=document;
 document.querySelectorAll('input').forEach(e=>e.checked=true);
 const modal=document.querySelector('dialog');modal.showModal=()=>modal.open=true;modal.close=()=>{modal.open=false;modal.dispatchEvent(new document.defaultView.Event('close'));};
 const db={lotes:Array.from({length:count},(_,i)=>({id:`l${i}`,code:`LOT_${i}`,remisionId:'r',declared:2})),remisiones:[{id:'r',cacId:'c'}],cacs:[{id:'c',gerenciaId:'g'}],gerencias:[{id:'g'}],lotVerifications:[],lotManagement:[]};
 let active=0,max=0,reviews=0,writes=0,loads=0;
 const cloud={profile:{active:true,role:'technical'},auth:{currentUser:{uid:'u'}},call:async(name,p)=>{
 if(name==='reviewLot'){active++;reviews++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,10));active--;if(p.lotId==='l3')throw Error('Error de consulta');return {lot:{declared:2},summary:{registered:count===1?1:0,openObservations:p.lotId==='l2'?1:0}};}
 assert.equal(name,'verifyLot');assert.equal(p.registered,2);assert.equal(p.confirmed,true);writes++;
 }};
 bindBulkConciliation({db,cloud,esc:x=>String(x),load:()=>loads++});
 const opening=document.querySelector('[data-conciliate-open]').onclick();assert(modal.open);assert.equal(document.querySelectorAll('.bulk-conciliation-lot').length,count);await opening;
 assert.equal(reviews,count);assert.equal(max,Math.min(3,count));assert.equal(document.querySelectorAll('details').length,count>1?count:0);
 assert(document.querySelector('h2').textContent.includes(count===1?'1 lote':'5 lotes'));
 const form=modal.querySelector('form');form.reportValidity=()=>true;
 if(count===1){assert(form.querySelector('[data-entry-status]').textContent.includes('Falta comentario obligatorio'));assert(form.querySelector('[data-bulk-status]').textContent.includes('Ningún lote habilitado'));assert(form.querySelector('[type=submit]').disabled);assert(!form.querySelector('[data-comment-warning]').hidden);assert.equal(form.querySelector('[data-comment-warning]').textContent,'Complete los comentarios pendientes para habilitar la conciliación.');}
 form.querySelectorAll('[data-quantity]').forEach(e=>e.value='2');
 form.querySelectorAll('[data-comment]').forEach(e=>e.value=count===1?'Documentación revisada':'');
 if(process.env.BULK_PREVIEW&&count===1)writeFileSync(process.env.BULK_PREVIEW,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+readFileSync(new URL('../docs/dpo/cdq-v3/src/styles.css',import.meta.url),'utf8')+'</style>'+modal.outerHTML+'<script>document.querySelector("dialog").showModal()</script>');
 assert.equal(writes,0);await form.onsubmit({preventDefault(){}});assert.equal(writes,0);
 if(count>1){assert(form.querySelectorAll('[data-entry-status]')[2].textContent.includes('observaciones abiertas'));assert(form.querySelectorAll('[data-entry-status]')[3].textContent.includes('Error de consulta'));}
 form.querySelector('[data-bulk-confirm]').checked=true;form.oninput();assert(form.querySelector('[data-comment-warning]').hidden);assert.equal(writes,0);assert(!form.querySelector('[type=submit]').disabled);
 await form.onsubmit({preventDefault(){}});assert.equal(writes,count===1?1:3);assert.equal(loads,0);modal.close();assert.equal(loads,1);
}
await scenario(1);await scenario(5);
console.log('PASS: apertura inmediata, máximo 3 consultas, acordeones solo múltiples, fallo aislado, observaciones bloqueantes, guardado y actualización.');
