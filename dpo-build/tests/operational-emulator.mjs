import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,connectFirestoreEmulator,terminate} from 'firebase/firestore';
import {operationalReader} from '../operational-reader.js';
const project='demo-cah-reads',host='http://127.0.0.1:8192',root=`projects/${project}/databases/(default)/documents`;
const v=x=>x===null?{nullValue:null}:typeof x==='boolean'?{booleanValue:x}:typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:Array.isArray(x)?{arrayValue:{values:x.map(v)}}:{mapValue:{fields:fields(x)}};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,v(x)]));
async function req(path,data,method='POST'){const r=await fetch(host+path,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify(data)});const body=await r.text();assert.ok(r.ok,body);return body;}
const seed=(path,data)=>req('/v1/'+root+'/'+path,{fields:fields(data)},'PATCH');

await req(`/emulator/v1/projects/${project}/databases/(default)/documents`,undefined,'DELETE');
await req(`/emulator/v1/projects/${project}:securityRules`,{rules:{files:[{name:'firestore.rules',content:await readFile(new URL('../firestore.spark.rules',import.meta.url),'utf8')}]}},'PUT');
await seed('users/admin',{active:true,role:'technical'});
await seed('users/assistant',{active:true,role:'asistente',gerencias:['norte']});
await seed('users/outsider',{active:true,role:'asistente',gerencias:['sur']});
await seed('gerencias/norte',{id:'norte',name:'Norte'});
await seed('gerencias/norte/remisiones/r1',{id:'r1',year:2026,month:10,half:1});
await seed('gerencias/norte/remisiones/r2',{id:'r2',year:2026,month:10,half:2});
await seed('gerencias/norte/lotRequirements/r1',{id:'r1',catalogVersion:1});
await seed('gerencias/norte/remisionControls/r1',{id:'r1',version:1});
for(let i=0;i<31;i++){
 const id='l'+String(i).padStart(3,'0');
 await seed('gerencias/norte/lotes/'+id,{id,remisionId:'r1'});
 await seed('gerencias/norte/lotManagement/'+id,{id,pending:true});
}
for(let i=0;i<260;i++){
 const id='d'+String(i).padStart(4,'0');
 await seed('gerencias/norte/documentos/'+id,{id,loteId:'l000',number:String(i)});
}
await seed('gerencias/norte/lotes/other',{id:'other',remisionId:'r2'});
await seed('gerencias/norte/documentos/other',{id:'other',loteId:'other'});
await seed('gerencias/norte/observaciones/o1',{id:'o1',documentId:'d0000',description:'Prueba'});
await seed('gerencias/norte/lotVerifications/v1',{id:'v1',lotId:'l000',registered:260});
const apps=[];
function client(uid){const app=initializeApp({projectId:project,apiKey:'demo-key'},uid);apps.push(app);const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8192,{mockUserToken:{sub:uid,email:uid+'@example.test',email_verified:true}});return db;}
const db=client('admin'),assistant=client('assistant'),outsider=client('outsider');

try{
 const reader=operationalReader(db),graph=(await reader.graphs('norte',[{id:'r1'}])).get('r1');
 assert.equal(graph.lotes.length,31);assert.equal(graph.documentos.length,260);assert.equal(new Set(graph.documentos.map(d=>d.id)).size,260);assert.equal(graph.observaciones.length,1);assert.equal(graph.lotManagement.length,31);assert.equal(graph.lotVerifications.length,1);assert.equal(graph.lotRequirements.length,1);
 assert.equal((await reader.related('norte','remisionControls','id',['r1']))[0].version,1);
 assert.equal((await operationalReader(assistant).graphs('norte',[{id:'r1'}])).get('r1').documentos.length,260);
 await assert.rejects(operationalReader(outsider).graphs('norte',[{id:'r1'}]),e=>e.code==='permission-denied');
 const full=await reader.graphs('norte',[{id:'r1'},{id:'r2'}],{full:true});assert.equal(full.get('r2').documentos.length,1);
 console.log('PASS emulador: consultas in de relaciones y IDs, 260 documentos paginados sin pérdidas, 31 lotes en grupos de 30, observaciones/verificaciones/requisitos completos, aislamiento de período y permisos por gerencia.');
}finally{for(const app of apps){await terminate(getFirestore(app));await deleteApp(app);}}
