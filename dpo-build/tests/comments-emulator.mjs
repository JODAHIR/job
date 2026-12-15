import {sparkWriter} from '../spark-records.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,connectFirestoreEmulator,doc,getDoc,terminate} from 'firebase/firestore';
import {createTypedLot} from '../spark-lots.js';
import * as firestore from 'firebase/firestore';
import {newLotGuard} from '../spark-document-management.js';
import {lifecycleFence} from '../spark-lifecycle.js';
import {lotPermission,lotQuantity,typedKey} from '../lot-catalog.js';
import {lotTypePolicy} from '../lot-catalog.js';
const project='demo-cah-comments',host='http://127.0.0.1:8192',root=`projects/${project}/databases/(default)/documents`;
const v=x=>x===null?{nullValue:null}:typeof x==='boolean'?{booleanValue:x}:typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:Array.isArray(x)?{arrayValue:{values:x.map(v)}}:{mapValue:{fields:fields(x)}};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,v(x)]));
async function req(path,data,method='POST'){const r=await fetch(host+path,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify(data)});const body=await r.text();assert.ok(r.ok,body);return body;}
const seed=(path,data)=>req('/v1/'+root+'/'+path,{fields:fields(data)},'PATCH');
const type=(id,required=false,enabled=true)=>({id,code:id,description:id,required,enabled,order:1});
const frozen={revision:1,types:Object.fromEntries(['SCA','RES','CON','REC66'].map(id=>[id,type(id,true)]))};
frozen.types.disabled=type('disabled',false,false);
const current={revision:2,types:{...frozen.types,All:type('All',true),disabled:type('disabled'),off:type('off',false,false)}};
assert.deepEqual(lotTypePolicy(current,frozen,'All'),{allowed:true,required:false,supplemental:true,typeCatalogVersion:2});
assert.equal(lotTypePolicy(current,frozen,'SCA').required,true);
for(const id of ['disabled','off','unknown'])assert.equal(lotTypePolicy(current,frozen,id).allowed,false);
assert.equal(lotTypePolicy(current,null,'All').allowed,false);
await req(`/emulator/v1/projects/${project}/databases/(default)/documents`,undefined,'DELETE');
await req(`/emulator/v1/projects/${project}:securityRules`,{rules:{files:[{name:'firestore.rules',content:await readFile(new URL('../firestore.spark.rules',import.meta.url),'utf8')}]}},'PUT');
await seed('users/admin',{active:true,role:'technical'});
await seed('users/assistant',{active:true,role:'asistente',gerencias:['norte']});
await seed('users/outsider',{active:true,role:'asistente',gerencias:['sur']});
await seed('gerencias/norte',{id:'norte',name:'Norte',verificadores:['assistant']});
await seed('documentCatalog/current',current);await seed('documentCatalogVersions/1',frozen);
await seed('gerencias/norte/cacs/c1',{id:'c1',name:'0101 - TEST',active:true});
await seed('gerencias/norte/remisiones/r1',{id:'r1',cacId:'c1',year:2026,month:10,half:1,revision:1});
await seed('gerencias/norte/lotRequirements/r1',{id:'r1',catalogVersion:1});
await seed('gerencias/norte/remisionControls/r1',{version:1,lots:0,documents:0,observations:0,collection:'initialization',recordId:'r1',revision:1});
const apps=[];
function client(uid){const app=initializeApp({projectId:project,apiKey:'demo-key'},uid);apps.push(app);const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8192,{mockUserToken:{sub:uid,email:uid+'@example.test',email_verified:true}});return db;}
const db=client('admin'),assistant=client('assistant'),outsider=client('outsider');

try{
 const created=await createTypedLot(db,{currentUser:{uid:'admin'}},{gerenciaId:'norte',remisionId:'r1',typeId:'All',declared:3,catalogRevision:2});
 const write=sparkWriter(db,{currentUser:{uid:'admin'}});
 await write({gerenciaId:'norte',collection:'documentos',row:{id:'doc1',loteId:created.id,number:'123456',type:'All',state:'Pendiente'}});
 const row={id:'obs1',documentId:'doc1',description:'Falta firma',date:'2026-12-15',owner:'Ana',status:'Pendiente'};
 const first=await write({gerenciaId:'norte',collection:'observaciones',row});assert.equal(first.saved.revision,1);assert.equal(first.related.state,'Verificado con observación');
 const edit=sparkWriter(assistant,{currentUser:{uid:'assistant',emailVerified:true}});
 const updated=await edit({gerenciaId:'norte',collection:'observaciones',row:{...row,description:'Firma incompleta'},expectedRevision:1});assert.equal(updated.saved.revision,2);
 await assert.rejects(edit({gerenciaId:'norte',collection:'observaciones',row,expectedRevision:1}),/cambió/);
 await write({gerenciaId:'norte',collection:'observaciones',row:{...row,id:'obs2',description:'Falta sello'}});
 assert.equal((await getDoc(doc(db,'gerencias/norte/observaciones/obs1'))).data().description,'Firma incompleta');
 assert.equal((await getDoc(doc(db,'gerencias/norte/audit/observaciones_obs1_2'))).data().actor,'assistant');
 await assert.rejects(sparkWriter(outsider,{currentUser:{uid:'outsider',emailVerified:true}})({gerenciaId:'norte',collection:'observaciones',row:{...row,id:'denied'}}));
 console.log('PASS emulador: agregar dos comentarios preserva el anterior, editar con verificador designado, revisión obsoleta bloqueada, auditoría del autor, estado del documento y rechazo de gerencia ajena.');
}finally{for(const app of apps){await terminate(getFirestore(app));await deleteApp(app);}}
