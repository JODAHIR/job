import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,connectFirestoreEmulator,terminate,doc,getDoc,setDoc,updateDoc} from 'firebase/firestore';
import {publishSparkCalendar} from '../spark-calendar.js';
import {sparkWriter} from '../spark-records.js';
const project='demo-cah-calendar',host='http://127.0.0.1:8193',base=`projects/${project}/databases/(default)/documents`;
const value=x=>x===null?{nullValue:null}:typeof x==='boolean'?{booleanValue:x}:typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:Array.isArray(x)?{arrayValue:{values:x.map(value)}}:{mapValue:{fields:fields(x)}};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,value(v)]));
async function req(path,data,method='POST'){const r=await fetch(host+encodeURI(path),{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const t=await r.text();assert(r.ok,t);return t;}
const seed=(p,d)=>req('/v1/'+base+'/'+p,{fields:fields(d)},'PATCH');
await req(`/emulator/v1/projects/${project}/databases/(default)/documents`,undefined,'DELETE');
await req(`/emulator/v1/projects/${project}:securityRules`,{rules:{files:[{name:'firestore.rules',content:await readFile(new URL('../firestore.spark.rules',import.meta.url),'utf8')}]}},'PUT');
for(const role of ['technical','director','consulta','asistente'])await seed('users/'+role,{active:true,role,gerencias:['g'],gerenciaId:'g'});
await seed('settings/calendar',{version:'2026'});
await seed('calendars/2026',{version:'2026',approved:true,coverageStart:'2026-01-01',coverageEnd:'2026-12-31',holidays:[],sources:['https://www.bacn.gov.py/archivos/12908/2025_7544.pdf']});
const oldDay={originalDueOn:'2026-11-16',dueOn:'2026-11-16',calendarVersion:'2026',businessDays:10,timeZone:'America/Asuncion'};
await seed('deadlineDays/2026_2026-11-02',oldDay);
await seed('gerencias/g',{id:'g',name:'Gerencia'});
await seed('gerencias/g/cacs/c',{id:'c',gerenciaId:'g',name:'CAC',active:true});
const oldRecord={id:'old',cacId:'c',year:2026,month:10,half:1,receivedOn:'2026-11-02',revision:1,...oldDay};
await seed('gerencias/g/remisiones/old',oldRecord);
const apps=[];function client(role){const app=initializeApp({projectId:project,apiKey:'demo'},role);apps.push(app);const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8193,{mockUserToken:{sub:role,email:role+'@example.test',email_verified:true}});return {db,auth:{currentUser:{uid:role}}};}
try{
 const admin=client('technical'),cal=JSON.parse(await readFile(new URL('../../release/calendarios/2027-v1.json',import.meta.url)));
 const out=await publishSparkCalendar(admin.db,admin.auth,{calendar:cal,reason:'Prueba autorizada'});assert.equal(out.days,381);
 assert.deepEqual((await getDoc(doc(admin.db,'settings/calendar'))).data(),{version:'2027-v1',byYear:{2026:'2026'}});
 assert.deepEqual((await getDoc(doc(admin.db,'gerencias/g/remisiones/old'))).data(),oldRecord);
 assert.deepEqual((await getDoc(doc(admin.db,'deadlineDays/2026_2026-11-02'))).data(),oldDay);
 const save=sparkWriter(admin.db,admin.auth);
 const row={id:'new',cacId:'c',year:2026,month:11,half:2,receivedOn:'2026-12-30',remittedOn:'2024-12-03',expediente:'TEST'};
 await save({gerenciaId:'g',collection:'remisiones',row});
 const fresh=(await getDoc(doc(admin.db,'gerencias/g/remisiones/new'))).data();assert.equal(fresh.dueOn,'2027-01-14');assert.equal(fresh.calendarVersion,'2027-v1');assert.equal(fresh.remittedOn,'2024-12-03');
 await save({gerenciaId:'g',collection:'remisiones',row:{...row,id:'historical',month:9,receivedOn:'2026-11-02'}});
 assert.equal((await getDoc(doc(admin.db,'gerencias/g/remisiones/historical'))).data().calendarVersion,'2026');
 await assert.rejects(save({gerenciaId:'g',collection:'remisiones',row:{...row,id:'outside',month:8,receivedOn:'2024-12-30'}}),/cobertura/);
 await assert.rejects(publishSparkCalendar(admin.db,admin.auth,{calendar:cal,reason:'Repetido'}),/existe/);
 await assert.rejects(updateDoc(doc(admin.db,'calendars/2026'),{holidays:['2026-01-01']}));
 for(const role of ['consulta','asistente']){const c=client(role);await assert.rejects(publishSparkCalendar(c.db,c.auth,{calendar:{...cal,version:'unauthorized-'+role},reason:'No permitido'}));await assert.rejects(setDoc(doc(c.db,'settings/calendar'),{version:'2026'}));await assert.rejects(sparkWriter(c.db,c.auth)({gerenciaId:'g',collection:'remisiones',row:{...row,id:role,month:7}}));}
 console.log('PASS publicación atómica 381 días, nueva recepción histórica, fallback 2026, inmutabilidad, fuera de cobertura, duplicados y denegación de permisos.');
}finally{for(const app of apps){await terminate(getFirestore(app));await deleteApp(app);}}
