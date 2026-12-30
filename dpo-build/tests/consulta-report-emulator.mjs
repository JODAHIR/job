import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,connectFirestoreEmulator,terminate,doc,setDoc} from 'firebase/firestore';
import {readRemisionClosure,saveRemisionCustody} from '../remision-custody.js';
import {closurePdf,logo} from '../providencia.js';
import {missingDocumentsPdf} from '../faltantes.js';
const project='demo-cah-consulta-pdf',host='http://127.0.0.1:8188',root=`projects/${project}/databases/(default)/documents`;
const v=x=>x===null?{nullValue:null}:typeof x==='boolean'?{booleanValue:x}:typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:Array.isArray(x)?{arrayValue:{values:x.map(v)}}:{mapValue:{fields:fields(x)}};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,v(x)]));
async function req(path,data,method='POST'){const r=await fetch(host+path,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const body=await r.text();assert.ok(r.ok,body);return body;}
const seed=(path,data)=>req('/v1/'+root+'/'+path,{fields:fields(data)},'PATCH');
await req(`/emulator/v1/projects/${project}/databases/(default)/documents`,undefined,'DELETE');
await req(`/emulator/v1/projects/${project}:securityRules`,{rules:{files:[{name:'firestore.rules',content:await readFile(new URL('../firestore.spark.rules',import.meta.url),'utf8')}]}},'PUT');
await seed('users/reader',{id:'reader',active:true,role:'consulta',description:'Consulta de prueba',gerencias:[],gerenciaId:null});
await seed('users/inactive',{id:'inactive',active:false,role:'consulta'});
for(const g of ['norte','sur']){
 await seed('gerencias/'+g,{id:g,name:'Gerencia '+g,verificadores:['reader'],responsables:[{correo:'reader@example.test'}]});
 await seed(`gerencias/${g}/cacs/c`,{id:'c',name:'CAC '+g,gerenciaId:g,active:true});
 await seed(`gerencias/${g}/remisiones/r`,{id:'r',cacId:'c',year:2026,month:10,half:1,receivedOn:'2026-10-20',expediente:'PRUEBA-001',revision:1});
 await seed(`gerencias/${g}/lotes/l`,{id:'l',remisionId:'r',declared:1,revision:1,typeCode:'RES'});
 await seed(`gerencias/${g}/remisionControls/r`,{id:'r',version:1});
 await seed(`gerencias/${g}/lotVerifications/v`,{id:'v',lotId:'l',lotRevision:1,controlVersion:1,registered:1,at:{seconds:1}});
}
// Large unrelated period must not be downloaded for the selected PDF.
await seed('gerencias/norte/remisiones/other',{id:'other',cacId:'c',year:2026,month:10,half:2,receivedOn:'2026-10-30'});
await seed('gerencias/norte/lotes/other',{id:'other',remisionId:'other',declared:40});
for(let i=0;i<40;i++)await seed('gerencias/norte/documentos/other'+i,{id:'other'+i,loteId:'other',number:String(i),state:'Pendiente'});
const apps=[];function client(uid){const app=initializeApp({projectId:project,apiKey:'demo-key'},uid);apps.push(app);const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8188,{mockUserToken:{sub:uid,email:uid+'@example.test',email_verified:true}});return db;}
const db=client('reader'),auth={currentUser:{uid:'reader',emailVerified:true,email:'reader@example.test'}};
try{
 for(const g of ['norte','sur']){
  const data=await readRemisionClosure(db,auth,{gerenciaId:g,remisionId:'r'});assert(data.closure.eligible);assert.equal(data.management.id,g);assert(data.readStats.serverDocuments<20);assert(!data.missingReport.rows.some(r=>r.lotId==='other'));console.log('PDF '+g+': '+data.readStats.serverDocuments+' registros recuperados; período ajeno excluido.');
  const bytes=closurePdf({...data,logo,now:new Date('2026-12-29T12:00:00Z')}).output('arraybuffer');assert(bytes.byteLength>1000);
  await assert.rejects(saveRemisionCustody(db,auth,{gerenciaId:g,remisionId:'r',operationId:'forbidden',kind:'scan',confirmed:true}),/Solo los responsables/);
  await assert.rejects(setDoc(doc(db,`gerencias/${g}/documentos/new`),{number:'NO'}),e=>e.code==='permission-denied');
 }
 await seed('gerencias/sur/documentos/d',{id:'d',loteId:'l',number:'PRUEBA-22',type:'RES',state:'Pendiente'});
 const pending=await readRemisionClosure(db,auth,{gerenciaId:'sur',remisionId:'r'});assert(pending.missingReport.rows.length);
 assert(missingDocumentsPdf(pending).output('arraybuffer').byteLength>1000);
 await seed('gerencias/norte/lotes/l',{id:'l',remisionId:'r',declared:2,revision:2});
 const incomplete=await readRemisionClosure(db,auth,{gerenciaId:'norte',remisionId:'r'});assert(!incomplete.closure.eligible);assert.throws(()=>closurePdf({...incomplete,logo}),/pendientes/);
 await assert.rejects(readRemisionClosure(client('inactive'),{currentUser:{uid:'inactive',emailVerified:true}},{gerenciaId:'sur',remisionId:'r'}));
 console.log('PASS: lectura de PDF en dos gerencias, PDF completo/faltantes, validación de conciliación conservada, inactivo rechazado y escrituras/custodia denegadas incluso designado.');
}finally{for(const app of apps){await terminate(getFirestore(app));await deleteApp(app);}}
