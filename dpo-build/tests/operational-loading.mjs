import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {operationalReadCache} from '../operational-read-cache.js';
import {scopeReadCache,readOnlyCalls,scopedWrites} from '../scope-read-cache.js';
import {sessionDataCache} from '../load-cache.js';
import {readPool} from '../read-pool.js';
import {empty,validate,metrics} from '../domain.js';
const readerSource=readFileSync(new URL('../operational-reader.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replaceAll('export function','function');
const rows={gerencias:[{id:'g1',name:'Norte'},{id:'g2',name:'Centro'}]};let calls=[],profile={active:true,role:'technical'},changedDuringRead=false,failWrite=false,initialized=0;
for(const g of ['g1','g2']){
 rows[`gerencias/${g}/cacs`]=[{id:g+'c',name:g+' CAC',gerenciaId:g}];
 rows[`gerencias/${g}/remisiones`]=[1,2].map(half=>({id:g+'r'+half,cacId:g+'c',year:2026,month:10,half,revision:1}));
 rows[`gerencias/${g}/remisionControls`]=[1,2].map(half=>({id:g+'r'+half,version:1,lots:1}));
 rows[`gerencias/${g}/lotes`]=[1,2].map(half=>({id:g+'l'+half,remisionId:g+'r'+half,code:'LOT'+half,declared:1,revision:1}));
 rows[`gerencias/${g}/documentos`]=[1,2].map(half=>({id:g+'d'+half,loteId:g+'l'+half,number:String(half),type:'SCA',state:'Pendiente'}));
 rows[`gerencias/${g}/observaciones`]=[];
 rows[`gerencias/${g}/lotManagement`]=[1,2].map(half=>({id:g+'l'+half,documents:1,pending:true}));
}
const snap=d=>({id:d.id,data:()=>d,exists:()=>true});
const firebase={collection:(s,...p)=>p.join('/'),doc:(s,...p)=>p.join('/'),query:(path,...clauses)=>({path,clauses}),where:(field,op,values)=>({field,op,values}),limit:n=>({limit:n}),orderBy:field=>({orderBy:field}),startAfter:cursor=>({cursor:cursor.id}),documentId:()=> 'id',getDocsFromServer:async q=>{
 if(typeof q==='string')q={path:q,clauses:[]};calls.push(q);let data=rows[q.path]||[];
 for(const c of q.clauses){if(c.op==='in')data=data.filter(r=>c.values.includes(r[c.field]));if(c.cursor)data=data.filter(r=>r.id.localeCompare(c.cursor)>0);}
 data=[...data].sort((a,b)=>a.id.localeCompare(b.id));const max=q.clauses.find(c=>c.limit)?.limit;if(max)data=data.slice(0,max);
 if(changedDuringRead&&q.path.endsWith('/lotes'))rows['gerencias/g1/remisionControls'][0].version++;
 return {size:data.length,docs:data.map(d=>snap(structuredClone(d)))};
}};
const readerFactory=new Function(...Object.keys(firebase),'readPool',readerSource+';return {operationalReader,selectedRemisiones,sameLotGuards};')(...Object.values(firebase),readPool);
const auth={currentUser:{uid:'u',emailVerified:true},authStateReady:async()=>{}};const storage=new Map();
const ctx={...firebase,...readerFactory,operationalReadCache,scopeReadCache,readOnlyCalls,scopedWrites,sessionDataCache,readPool,empty,validate,
 initializeManagement:async()=>{initialized++;},fetch:async()=>({ok:true,json:async()=>({connectionMode:'spark',useEmulators:false,firebase:{projectId:'demo-test'}})}),initializeApp:()=>({}),getAuth:()=>auth,setPersistence:async()=>{},browserSessionPersistence:{},initializeFirestore:()=>({}),memoryLocalCache:()=>({}),getFunctions:()=>({}),sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},getDocFromServer:async path=>({exists:()=>path==='users/u',data:()=>path==='users/u'?profile:null}),sparkAPI:api=>{api.spark=true;return async()=>{if(failWrite)throw Error("fallo de escritura");return {ok:true};};},onSnapshot:()=>()=>{},signOut:async()=>{auth.currentUser=null;}};
const source=readFileSync(new URL('../firebase-client.js',import.meta.url),'utf8').replace(/import\s+[\s\S]*?from\s+["'][^"']+["'];/g,'').replace('export async function','async function').replaceAll('import.meta.url',"'https://example.test/src/firebase-client.js'");
const connect=new Function(...Object.keys(ctx),source+';return connectFirebase;')(...Object.values(ctx));
const api=await connect();const selection={gerencia:'g1',year:2026,month:10,half:1,cac:''};
let validated=false;
let result=await api.load({includeAdministration:false,onProfileValidated:p=>{assert.equal(p.role,'technical');assert.equal(calls.length,0,'No operational queries before role selection');validated=true;return selection;}});assert(validated);assert.equal(result.lotes.length,1);assert.equal(result.documentos.length,1);assert.equal(result.remisiones.length,4);
assert(!calls.some(q=>q.path==='gerencias/g2/documentos'));assert(!calls.some(q=>q.path==='gerencias/g1/documentos'&&q.clauses.some(c=>c.values?.includes('g1l2'))));
calls=[];result=await api.load({includeAdministration:false,selection});assert.equal(result.syncInfo.reusedCollections,6);assert(!calls.some(q=>q.path.endsWith('/documentos')));
// A new review changes the lot guard but not the remisión control.
rows['gerencias/g1/lotManagement'][0].version=2;
rows['gerencias/g1/lotManagement'][0].pending=false;
calls=[];result=await api.load({includeAdministration:false,selection});
assert(calls.some(q=>q.path==='gerencias/g1/documentos'));
assert.equal(result.lotManagement[0].pending,false);
// Cache reuse past five minutes still validates fresh server guards.
const oldNow=Date.now;Date.now=()=>oldNow()+600000;
try{calls=[];await api.load({includeAdministration:false,selection});assert(!calls.some(q=>q.path.endsWith('/documentos')));assert(calls.some(q=>q.path.endsWith('/lotManagement')));}finally{Date.now=oldNow;}
// A write to the other half does not invalidate an unrelated remisión.
rows['gerencias/g1/remisionControls'][1].version++;await api.call('verifyLot',{gerenciaId:'g1'});calls=[];await api.load({includeAdministration:false,selection,afterWrite:true});assert(!calls.some(q=>q.path.endsWith('/documentos')));
rows['gerencias/g1/remisionControls'][0].version++;calls=[];await api.load({includeAdministration:false,selection});assert(calls.some(q=>q.path==='gerencias/g1/documentos'));
calls=[];await api.load({includeAdministration:false,selection,force:true});assert(calls.some(q=>q.path==='gerencias/g1/documentos'));
const all=await api.load({includeAdministration:false});assert.equal(all.documentos.length,4);assert.equal(all.lotes.length,4);const fullMetrics=metrics(all,selection),scopedMetrics=metrics(result,selection);for(const l of scopedMetrics.lots)assert.equal(fullMetrics.counts.get(l.id),scopedMetrics.counts.get(l.id));delete fullMetrics.counts;delete scopedMetrics.counts;assert.deepEqual(fullMetrics,scopedMetrics);
// Freshly checked profile invalidates any saved cache.
profile={...profile,revision:2};calls=[];await api.load({includeAdministration:false,selection});assert(calls.some(q=>q.path==='gerencias/g1/documentos'));
changedDuringRead=true;await assert.rejects(api.load({includeAdministration:false,selection,force:true}),/cambiaron/);changedDuringRead=false;
// No guards are created merely by loading. Explicit preparation is idempotent.
assert.equal(initialized,0);result=structuredClone(result);result.lotManagement=[];await api.prepareManagement(result);await api.prepareManagement(result);assert.equal(initialized,1);
// Even a failed write must be followed by fresh server controls.
failWrite=true;await assert.rejects(api.call('verifyLot',{gerenciaId:'g1'}),/fallo/);failWrite=false;
rows['gerencias/g1/remisionControls'][0].version++;calls=[];await api.load({includeAdministration:false,selection});assert(calls.some(q=>q.path==='gerencias/g1/documentos'));
profile={active:false};await assert.rejects(api.load(),/activo/);
// Cursor scan must read every page without duplication or omission.
rows['gerencias/p/cacs']=Array.from({length:501},(_,i)=>({id:String(i).padStart(4,'0')}));calls=[];assert.equal((await readerFactory.operationalReader({}).scan('p','cacs')).length,501);assert.equal(calls.length,3);
console.log('PASS: ámbito por gerencia/quincena, historial no leído fuera de selección, reutilización validada por control, escritura localizada, actualización forzada, informe completo, cambio de permisos, carrera concurrente y cursores sin pérdidas.');

// Batched cold loads avoid issuing six queries for every remisión.
const largeRems=Array.from({length:100},(_,i)=>({id:'r'+i}));
rows['gerencias/b/lotes']=largeRems.map(r=>({id:'l'+r.id,remisionId:r.id}));
rows['gerencias/b/documentos']=largeRems.map(r=>({id:'d'+r.id,loteId:'l'+r.id}));
calls=[];const many=await readerFactory.operationalReader({}).graphs('b',largeRems,{full:true});
assert.equal(many.size,100);assert.equal(calls.length,6);assert.equal([...many.values()].reduce((n,g)=>n+g.documentos.length,0),100);
// A zero-lot remisión must still retain its frozen requirements.
rows['gerencias/z/lotRequirements']=[{id:'r0',types:['SCA']}];
const zero=await readerFactory.operationalReader({}).graphs('z',[{id:'r0'}],{full:true});assert.deepEqual(zero.get('r0').lotRequirements[0].types,['SCA']);
// Identity changes, expiry, logout and mutable UI state cannot leak a cached graph.
const originalNow=Date.now;let now=1000000;Date.now=()=>now;
try{
 const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 const cache=operationalReadCache(storage);let batch=cache.begin('u',{active:true});batch.put('g','r',{version:1},{lotes:[{id:'l'}]});batch.finish();
 let graph=batch.get('g','r',{version:1});graph.lotes.length=0;assert.equal(batch.get('g','r',{version:1}).lotes.length,1);
 assert.equal(batch.get('g','r',{version:2}),null);assert.equal(batch.get('g','r',null),null);
 assert.equal(operationalReadCache(storage).begin('u',{active:true}).get('g','r',{version:1}).lotes.length,1);
 assert.equal(cache.begin('other',{active:true}).get('g','r',{version:1}),null);
 batch=cache.begin('u',{active:true});now+=86400001;assert.equal(batch.get('g','r',{version:1}),null);
 cache.clear();assert.equal(memory.size,0);
}finally{Date.now=originalNow;}
console.log('PASS: 100 remisiones agrupadas en 6 consultas de entidades, requisitos sin lotes conservados, preparación idempotente, fallo de escritura, aislamiento/caducidad de caché y copias independientes.');

// Read-volume regression on a representative multi-period dashboard (synthetic).
profile={active:true,role:'technical',revision:77};
for(const g of ['g1','g2'])rows[`gerencias/${g}/documentos`]=[1,2].flatMap(half=>Array.from({length:100},(_,i)=>({id:g+'d'+half+'_'+i,loteId:g+'l'+half,number:half+'_'+i,type:'SCA',state:'Pendiente'})));
const coldDashboard=await api.load({includeAdministration:false,force:true});
const clock=Date.now;Date.now=()=>clock()+600000;
try{
 const warmDashboard=await api.load({includeAdministration:false});
 assert.deepEqual(metrics(warmDashboard,{}),metrics(coldDashboard,{}));
 assert(warmDashboard.readStats.serverDocuments<coldDashboard.readStats.serverDocuments);
 console.log(`Dashboard de prueba: ${coldDashboard.readStats.serverDocuments} registros recuperados en frío; ${warmDashboard.readStats.serverDocuments} tras 10 minutos con controles intactos. Indicadores idénticos.`);
}finally{Date.now=clock;}
