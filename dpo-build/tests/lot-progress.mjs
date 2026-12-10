import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readPool} from '../read-pool.js';
const src=readFileSync(new URL('../spark-lots.js',import.meta.url),'utf8');
const code=src.slice(src.indexOf('export async function generateLots')).replace('export ','');
const reports=[];
const make=new Function('identifier','lotQuantity','getDocsFromServer','query','collection','limit','readPool','createTypedLot',code+';return generateLots;')(
 x=>x,x=>x,async()=>({size:2,docs:[{data:()=>({id:'r1',cacId:'c1',year:2026,month:10,half:1})},{data:()=>({id:'r2',cacId:'c2',year:2026,month:10,half:1})}]}),x=>x,()=>{},()=>{},readPool,
 async({},{},{typeId})=>{await Promise.resolve();if(typeId==='bad')throw Error('simulado');return {status:typeId==='old'?'existing':'created'};}
);
const input={gerenciaId:'g',year:2026,month:10,half:1,items:[{cacId:'c1',typeId:'new',declared:1},{cacId:'c1',typeId:'bad',declared:1},{cacId:'c2',typeId:'old',declared:1},{cacId:'missing',typeId:'new',declared:1}]};
const result=await make({}, {}, input,{onProgress:e=>reports.push(e)});
assert.equal(reports.length,4);assert.equal(new Set(reports.map(e=>e.index)).size,4);
assert.deepEqual(result.results.map(r=>r.status),['created','error','existing','omitted']);
const again=await make({}, {}, input,{onProgress:()=>{throw Error('display error');}});assert.deepEqual(again.results,result.results);
await assert.rejects(make({}, {}, {...input,items:[input.items[0],input.items[0]]},{onProgress:()=>assert.fail('No debe informar progreso antes de validar')}),/duplicada/);
console.log('Adaptador: eventos por lote, omitidos y fallidos; callback defectuoso no altera escrituras; validación previa conservada.');
