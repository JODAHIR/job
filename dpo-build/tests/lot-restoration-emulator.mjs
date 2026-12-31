import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,connectFirestoreEmulator,terminate,doc,setDoc,getDoc,writeBatch,serverTimestamp} from 'firebase/firestore';
import {previewLotRestoration,restoreLot} from '../lot-restoration.js';


const project='demo-cah-restore',host='http://127.0.0.1:8193',root=`projects/${project}/databases/(default)/documents`;
const v=x=>x===null?{nullValue:null}:typeof x==='boolean'?{booleanValue:x}:typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:Array.isArray(x)?{arrayValue:{values:x.map(v)}}:{mapValue:{fields:fields(x)}};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,v(x)]));
async function req(path,data,method='POST'){const r=await fetch(host+encodeURI(path),{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const body=await r.text();assert.ok(r.ok,body);return body;}
const seed=(path,data)=>req('/v1/'+root+'/'+path,{fields:fields(data)},'PATCH');
await req(`/emulator/v1/projects/${project}/databases/(default)/documents`,undefined,'DELETE');
await req(`/emulator/v1/projects/${project}:securityRules`,{rules:{files:[{name:'firestore.rules',content:await readFile(new URL('../firestore.spark.rules',import.meta.url),'utf8')}]}},'PUT');

const roles=['technical','director','asistente','consulta','gerente'];
for(const role of roles)await seed('users/'+role,{id:role,active:true,role,gerencias:['g'],gerenciaId:'g'});
await seed('gerencias/g',{id:'g',name:'Gerencia'});
await seed('gerencias/g/cacs/c',{id:'c',name:'0402 CAC',gerenciaId:'g'});
await seed('gerencias/g/remisiones/r',{id:'r',cacId:'c',year:2026,month:11,half:2,revision:1});
const lot={id:'lot',remisionId:'r',code:'LOT_TEST',declared:4,revision:2,uniqueKey:'lotes|r|lot_test',deletion:{state:'Eliminado',actor:'technical',reason:'prueba',at:'historical'}};
const guard={id:'lot',pending:true,documents:0,version:1,event:'create',recordId:'lot'};
const control={version:2,lots:1,documents:0,observations:0,collection:'lotes',recordId:'lot',revision:2};
const reset=async()=>{await seed('gerencias/g/lotes/lot',lot);await seed('gerencias/g/lotManagement/lot',guard);await seed('gerencias/g/remisionControls/r',control);};
await reset();await seed('sparkKeys/'+lot.uniqueKey,{path:'gerencias/g/lotes/lot',gerenciaId:'g',entity:'lotes',recordId:'lot'});await seed('sparkIds/lotes_lot',{gerenciaId:'g'});
const apps=[];
function client(role){const app=initializeApp({projectId:project,apiKey:'demo'},role);apps.push(app);const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8193,{mockUserToken:{sub:role,email:role+'@example.test',email_verified:true}});return {db,auth:{currentUser:{uid:role}}};}
try{
 const admin=client('technical');
 const preview=await previewLotRestoration(admin.db,admin.auth,{gerenciaId:'g',id:'lot'});
 await restoreLot(admin.db,admin.auth,{preview,reason:'Corrección autorizada',confirmed:true});
 const restored=(await getDoc(doc(admin.db,'gerencias/g/lotes/lot'))).data();assert(!restored.deletion);assert.equal(restored.revision,3);
 const audit=(await getDoc(doc(admin.db,'gerencias/g/audit/lotes_lot_3'))).data();assert.deepEqual(audit.before.deletion,lot.deletion);assert.equal(audit.after.declared,4);
 await assert.rejects(restoreLot(admin.db,admin.auth,{preview,reason:'repetir',confirmed:true}));
 await reset();await req('/v1/'+root+'/gerencias/g/audit/lotes_lot_3',undefined,'DELETE');
 for(const role of roles.filter(r=>r!=='technical')){
  const c=client(role);await assert.rejects(previewLotRestoration(c.db,c.auth,{gerenciaId:'g',id:'lot'}));
  const after={...lot,revision:3,updatedAt:serverTimestamp()};delete after.deletion;
  const batch=writeBatch(c.db);batch.set(doc(c.db,'gerencias/g/lotes/lot'),after);batch.set(doc(c.db,'gerencias/g/remisionControls/r'),{...control,version:3,revision:3,updatedAt:serverTimestamp()});batch.set(doc(c.db,'gerencias/g/audit/lotes_lot_3'),{id:'lotes_lot_3',actor:role,role,collection:'lotes',recordId:'lot',at:serverTimestamp(),before:lot,after,reason:'Intento directo'});
  await assert.rejects(batch.commit(),e=>e.code==='permission-denied');
 }
 await seed('gerencias/g/lotManagement/lot',{...guard,documents:1});await assert.rejects(previewLotRestoration(admin.db,admin.auth,{gerenciaId:'g',id:'lot'}),/documentos/);await reset();
 await seed('gerencias/g/lotes/duplicate',{...lot,id:'duplicate',deletion:null});await assert.rejects(previewLotRestoration(admin.db,admin.auth,{gerenciaId:'g',id:'lot'}),/otro lote/);
 await req('/v1/'+root+'/gerencias/g/lotes/duplicate',undefined,'DELETE');
 const stale=await previewLotRestoration(admin.db,admin.auth,{gerenciaId:'g',id:'lot'});await seed('gerencias/g/remisionControls/r',{...control,version:3});await assert.rejects(restoreLot(admin.db,admin.auth,{preview:stale,reason:'prueba',confirmed:true}),/cambiaron/);
 console.log('PASS restauración: administrador, historial íntegro, no repetición, cuatro roles rechazados incluso escritura directa, documentos, duplicado y concurrencia.');
}finally{for(const app of apps){await terminate(getFirestore(app));await deleteApp(app);}}
