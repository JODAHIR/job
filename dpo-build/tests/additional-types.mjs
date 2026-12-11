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
const project='demo-cah-types',host='http://127.0.0.1:8192',root=`projects/${project}/databases/(default)/documents`;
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
await seed('gerencias/norte',{name:'Norte'});
await seed('documentCatalog/current',current);await seed('documentCatalogVersions/1',frozen);
await seed('gerencias/norte/cacs/c1',{id:'c1',name:'0101 - TEST',active:true});
await seed('gerencias/norte/remisiones/r1',{id:'r1',cacId:'c1',year:2026,month:10,half:1,revision:1});
await seed('gerencias/norte/lotRequirements/r1',{id:'r1',catalogVersion:1});
await seed('gerencias/norte/remisionControls/r1',{version:1,lots:0,documents:0,observations:0,collection:'initialization',recordId:'r1',revision:1});
const apps=[];
function client(uid){const app=initializeApp({projectId:project,apiKey:'demo-key'},uid);apps.push(app);const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8192,{mockUserToken:{sub:uid,email:uid+'@example.test',email_verified:true}});return db;}
const db=client('admin'),assistant=client('assistant'),outsider=client('outsider');
const input={gerenciaId:'norte',remisionId:'r1',typeId:'All',declared:3,catalogRevision:2};
try{
const created=await createTypedLot(db,{currentUser:{uid:'admin'}},input);assert.equal(created.status,'created');
const lot=(await getDoc(doc(db,'gerencias/norte/lotes/'+created.id))).data();assert.equal(lot.catalogVersion,1);assert.equal(lot.typeCatalogVersion,2);assert.equal(lot.typeRequired,false);
assert.equal((await getDoc(doc(db,'gerencias/norte/lotRequirements/r1'))).data().catalogVersion,1);
assert.equal((await createTypedLot(db,{currentUser:{uid:'admin'}},input)).status,'existing');
assert.equal((await createTypedLot(assistant,{currentUser:{uid:'assistant'}},{...input,typeId:'SCA'})).status,'created');
for(const typeId of ['disabled','off','unknown'])await assert.rejects(createTypedLot(db,{currentUser:{uid:'admin'}},{...input,typeId}));
await assert.rejects(createTypedLot(outsider,{currentUser:{uid:'outsider'}},{...input,typeId:'RES'}));
await assert.rejects(createTypedLot(db,{currentUser:{uid:'admin'}},{...input,catalogRevision:1}));
// Simulate a modified client: server rules must reject forged provenance.
const source=await readFile(new URL('../spark-lots.js',import.meta.url),'utf8');
const functionText=source.slice(source.indexOf('export async function createTypedLot'),source.indexOf('export async function generateLots')).replace('export ','');
let caseId=0;
for(const mutate of [r=>{r.typeRequired=true;},r=>{r.typeCatalogVersion=1;},r=>{delete r.typeCatalogVersion;},r=>{r.catalogVersion=2;}]){
 const typeId='Extra'+(++caseId);current.types[typeId]=type(typeId);await seed('documentCatalog/current',current);
 const deps={...firestore,lotPermission,lotQuantity,typedKey,lotTypePolicy,lifecycleFence,newLotGuard,identifier:x=>x,
 runTransaction:(store,fn)=>firestore.runTransaction(store,tx=>fn({get:ref=>tx.get(ref),set:(ref,data)=>{if(ref.path.includes('/lotes/'))mutate(data);tx.set(ref,data);}}))};
 const forged=new Function(...Object.keys(deps),functionText+';return createTypedLot;')(...Object.values(deps));
 await assert.rejects(forged(db,{currentUser:{uid:'admin'}},{...input,typeId}),e=>e.code==='permission-denied');
}
await assert.rejects(firestore.updateDoc(doc(db,'gerencias/norte/lotes/'+created.id),{typeCatalogVersion:99}),e=>e.code==='permission-denied');
console.log('PASS: reglas rechazan obligatoriedad adicional, origen falso/ausente, sustitución histórica y modificación posterior.');
console.log('PASS: creación adicional e histórica, requisitos preservados, duplicados, tipos deshabilitados, versión obsoleta y ámbito no autorizado.');
}finally{for(const app of apps){await terminate(getFirestore(app));await deleteApp(app);}}
