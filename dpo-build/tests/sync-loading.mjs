import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeReadCache,readOnlyCalls,scopedWrites} from '../scope-read-cache.js';
import {readPool} from '../read-pool.js';
import {sessionDataCache} from '../load-cache.js';
import {empty,validate} from '../domain.js';
const cache=scopeReadCache(100);let read=cache.begin('a',{active:true},false,0);read.put('g1','lotes',[1]);read.put('g2','lotes',[2]);read.finish();cache.invalidate('g1');read=cache.begin('a',{active:true},true,1);assert.equal(read.get('g1','lotes'),undefined);assert.deepEqual(read.get('g2','lotes'),[2]);assert.equal(cache.begin('a',{active:true},false,1).get('g2','lotes'),undefined);assert.equal(cache.begin('a',{active:true},true,101).get('g2','lotes'),undefined);assert.equal(cache.begin('b',{active:true},true,1).get('g2','lotes'),undefined);
let profile={active:true,role:'technical'},calls=[],initialized=0,failWrite=false,overflow=false;
const auth={currentUser:{uid:'u',emailVerified:true},authStateReady:async()=>{}};
const record=(id,value)=>({id,exists:()=>!!value,data:()=>value});
const db={gerencias:[{id:'g1',name:'Norte'},{id:'g2',name:'Centro'}]};
for(const g of ['g1','g2']){db[`gerencias/${g}/cacs`]=[{id:g+'c',name:g+' CAC',gerenciaId:g}];db[`gerencias/${g}/remisiones`]=[{id:g+'r',cacId:g+'c',year:2026,month:10,half:1}];db[`gerencias/${g}/lotes`]=[{id:g+'l',remisionId:g+'r',code:g+' LOT',declared:1}];db[`gerencias/${g}/lotManagement`]=[{id:g+'l',pending:true}];}
const session=new Map();
const ctx={scopeReadCache,readOnlyCalls,scopedWrites,sessionDataCache,readPool,empty,validate,
 initializeManagement:async(s,a,state)=>{initialized++;state.lotManagement.push({id:'added'});},
 fetch:async()=>({ok:true,json:async()=>({connectionMode:'spark',useEmulators:false,firebase:{projectId:'demo-test'}})}),
 initializeApp:()=>({}),getAuth:()=>auth,setPersistence:async()=>{},browserSessionPersistence:{},initializeFirestore:()=>({}),memoryLocalCache:()=>({}),getFunctions:()=>({}),sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},
 doc:(s,...parts)=>parts.join('/'),collection:(s,...parts)=>parts.join('/'),query:x=>x,limit:()=>{},orderBy:()=>{},
 getDocFromServer:async path=>{calls.push(path);return record(path.split('/').at(-1),path==='users/u'?profile:null);},
 getDocsFromServer:async path=>{calls.push(path);const rows=db[path]||[];return {size:overflow&&path.endsWith('/lotes')?3001:rows.length,docs:rows.map(r=>record(r.id,r))};},
 sparkAPI:api=>{api.spark=true;return async(name,input)=>{if(failWrite)throw Error('fallo');return {ok:true};};},
 signOut:async()=>{auth.currentUser=null;},onSnapshot:()=>()=>{}
};
let source=readFileSync(new URL('../firebase-client.js',import.meta.url),'utf8').replace(/import\s+[\s\S]*?from\s+["'][^"']+["'];/g,'').replace('export async function','async function').replaceAll('import.meta.url',"'https://example.test/src/firebase-client.js'");
const connect=new Function(...Object.keys(ctx),source+';return connectFirebase;')(...Object.values(ctx));
const api=await connect();let state=await api.load({includeAdministration:false});assert.equal(initialized,0);assert.equal(state.lotes.length,2);assert.equal(calls.filter(x=>x.startsWith('gerencias/')).length,20);
await api.call('verifyLot',{gerenciaId:'g1'});calls=[];state=await api.load({includeAdministration:false,afterWrite:true});assert.equal(calls.filter(x=>x.startsWith('gerencias/')).length,10);assert.equal(state.syncInfo.reusedCollections,10);assert.equal(state.lotes.length,2);
calls=[];await api.load({includeAdministration:false});assert.equal(calls.filter(x=>x.startsWith('gerencias/')).length,20);
failWrite=true;await assert.rejects(api.call('verifyLot',{gerenciaId:'g1'}));failWrite=false;calls=[];await api.load({includeAdministration:false,afterWrite:true});assert.equal(calls.filter(x=>x.startsWith('gerencias/g1/')).length,10);
profile={active:true,role:'technical',revision:2};await api.call('verifyLot',{gerenciaId:'g1'});calls=[];state=await api.load({includeAdministration:false,afterWrite:true});assert.equal(calls.filter(x=>x.startsWith('gerencias/')).length,20);
state.lotManagement=[];await api.prepareManagement(state);await api.prepareManagement(state);assert.equal(initialized,1);
overflow=true;await assert.rejects(api.load({includeAdministration:false}),/3000/);overflow=false;
profile={active:false,role:'technical'};await assert.rejects(api.load(),/perfil activo/);
console.log('Sincronización: 20→10 lecturas operativas tras guardar una gerencia; actualización completa, permisos nuevos, errores, límite de inventario y preparación diferida correctos (servidor simulado).');
