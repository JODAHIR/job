import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../docs/dpo/cdq-v3/src/app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function generateRemisiones()'),source.indexOf('\nasync function form(',source.indexOf('function generateRemisiones()')));
async function run(result){
 const modal={open:false,innerHTML:'',showModal(){this.open=true},close(){this.open=false}},form={},close={},status={},submit={disabled:false};
 const elements={'#modal':modal,'#generate-form':form,'#generation-close':close,'#generation-result':status};
 const db={cacs:[{id:'c',gerenciaId:'g',active:true}],remisiones:[]};let rendered=0;const notices=[];
 const cloud={profile:{active:true,role:'technical'},call:async()=>{if(result instanceof Error)throw result;return result}};
 const FormData=class{*[Symbol.iterator](){yield ['receivedOn','2026-12-30'];}};
 new Function('cloud','f','db','$','name','esc','period','render','updateNotice','FormData',code+';generateRemisiones();')(cloud,{gerencia:'g',year:2026,month:11,half:2},db,k=>elements[k],()=> 'Gerencia',x=>x,()=> 'Período',()=>rendered++,(...a)=>notices.push(a),FormData);
 assert(modal.open);await form.onsubmit({preventDefault(){},submitter:submit,target:{}});
 assert.equal(submit.disabled,false);assert.equal(close.disabled,false);
 return {modal,db,rendered,notices,status};
}
const created=[{id:'r'}],base={created,controls:[{id:'r'}],skipped:[],annulled:[],failed:[]};
let r=await run(base);assert(!r.modal.open);assert.equal(r.db.remisiones.length,1);assert.equal(r.rendered,1);assert.match(r.notices[0][0],/1 remisiones registradas/);
r=await run({...base,skipped:[{id:'existing'}]});assert(!r.modal.open);
r=await run({...base,failed:[{name:'Otro CAC',error:'Sin plazo'}]});assert(r.modal.open);assert.match(r.status.textContent,/Sin plazo/);
r=await run({...base,annulled:[{name:'CAC dado de baja'}]});assert(r.modal.open);assert.match(r.status.textContent,/dada de baja/);
r=await run({...base,created:[],skipped:[{id:'r'}]});assert(r.modal.open);
r=await run(new Error('Sin conexión'));assert(r.modal.open);assert.equal(r.status.textContent,'Sin conexión');
console.log('PASS cierre tras éxito, existentes omitidos, lista actualizada, errores parciales, bajas y fallo de conexión.');
