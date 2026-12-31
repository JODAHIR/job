import {previewLotRestoration,restoreLot} from './lot-restoration.js';
import {createIndependentArchive} from './independent-archive.js';
import {readOperationalArchive,saveArchiveLocation} from './operational-archive.js';
import {readRemisionClosure,readRemisionCustody,saveRemisionCustody} from './remision-custody.js';
import {remisionComments,addRemisionComment} from './remision-comments.js';
import {deleteManagedRecord} from './spark-document-management.js';
import {registerDocument} from './spark-document-registration.js';
import {readObservationCatalog,saveObservationCatalog} from './spark-observation-catalog.js';
import {reviewLot,verifyLot,lotVerificationHistory,addVerificationComment,verificationComments} from './spark-verification.js';
import {saveCatalog,initializeCatalog,catalogHistory} from './spark-catalog.js';
import {generateLots} from './spark-lots.js';
import {initializeControl,previewAnnulments,annulRemisiones,restoreRemision} from './spark-lifecycle.js';
import {generateRemisiones} from './spark-remisiones.js';
import {doc,collection,getDocFromServer,getDocsFromServer,runTransaction,serverTimestamp,query,orderBy,startAfter,limit,where} from 'firebase/firestore';
import {sparkWriter} from './spark-records.js';
import {publishSparkCalendar} from './spark-calendar.js';
import {makeReport} from './reports.js';
export function sparkAPI(api) {
 const {store,auth}=api, save=sparkWriter(store,auth);
 const requestAccess=()=>runTransaction(store,async tx=>{
  const u=auth.currentUser;
  if(!u?.emailVerified) throw Error('Inicie sesión con correo verificado.');
  const ref=doc(store,'accessRequests',u.uid), old=await tx.get(ref);
  if(!old.exists()) tx.set(ref,{id:u.uid,email:u.email,at:serverTimestamp()});
 });
 api.requestAccess=requestAccess;
 api.spark=true;
 return async(name,input,options)=>{
  if(api.profile?.role==='consulta' && !['readObservationCatalog','verificationComments','lotVerificationHistory','readRemisionClosure','readRemisionCustody','remisionComments','report'].includes(name))throw Error('Consulta operativa: solo se permite consultar información.');
  if(name==='previewLotRestoration')return previewLotRestoration(store,auth,input);
  if(name==='restoreLot')return restoreLot(store,auth,input);
  if(name==='deleteManagedRecord')return deleteManagedRecord(store,auth,input);
  if(name==='observationCatalogHistory')return (await getDocsFromServer(query(collection(store,'observationCatalogAudit'),orderBy('revision','desc'),limit(100)))).docs.map(d=>d.data());
  if(name==='readObservationCatalog')return readObservationCatalog(store);
  if(name==='saveObservationCatalog')return saveObservationCatalog(store,auth,input);
  if(name==='addVerificationComment')return addVerificationComment(store,auth,input);
  if(name==='verificationComments')return verificationComments(store,input);
  if(name==='reviewLot')return reviewLot(store,auth,input);
  if(name==='verifyLot')return verifyLot(store,auth,input);
  if(name==='lotVerificationHistory')return lotVerificationHistory(store,input);
  if(name==='catalogHistory')return catalogHistory(store,input);
  if(name==='saveCatalog')return saveCatalog(store,auth,input);
  if(name==='initializeCatalog')return initializeCatalog(store,auth);
  if(name==='generateLots')return generateLots(store,auth,input,options);
  if(name==='initializeControl')return initializeControl(store,auth,input);
  if(name==='previewAnnulments')return previewAnnulments(store,auth,input);
  if(name==='createIndependentArchive')return createIndependentArchive(store,auth,input);
  if(name==='readOperationalArchive')return readOperationalArchive(store,input);
  if(name==='saveArchiveLocation')return saveArchiveLocation(store,auth,input);
  if(name==='readRemisionClosure')return readRemisionClosure(store,auth,input);
  if(name==='readRemisionCustody')return readRemisionCustody(store,input);
  if(name==='saveRemisionCustody')return saveRemisionCustody(store,auth,input);
  if(name==='remisionComments')return remisionComments(store,input);
  if(name==='addRemisionComment')return addRemisionComment(store,auth,input);
  if(name==='restoreRemision')return restoreRemision(store,auth,input);
  if(name==='annulRemisiones')return annulRemisiones(store,auth,input);
  if(name==='publishCalendar') return publishSparkCalendar(store,auth,input);
  if(name==='generateRemisiones') return generateRemisiones(store,auth,input);
  if(name==='registerDocument')return registerDocument(store,auth,input);
  if(name==='saveRecord') return save(input);
  if(name==='setCacActive') {
   const snap=await getDocFromServer(doc(store,`gerencias/${input.gerenciaId}/cacs/${input.id}`));
   if(!snap.exists() || typeof input.active!=='boolean' || !input.reason?.trim())throw Error('CAC, estado y motivo obligatorios.');
   const c=snap.data();
   return save({gerenciaId:input.gerenciaId,collection:'cacs',row:{id:c.id,name:c.name,gerenciaId:c.gerenciaId,active:input.active},expectedRevision:input.expectedRevision,reason:input.reason});
  }
  if(name==='createGerencia') return save({gerenciaId:input.id,collection:'gerencias',row:{id:input.id,name:input.name,responsables:input.responsables}});
  if(name==='report') return makeReport(await api.load(),input.filters,{...input.options,source:'Firestore · datos autorizados'});
  if(name==='provisionUser'||name==='assignAssistant') return runTransaction(store,async tx=>{
   if(!/^[A-Za-z0-9_-]{1,128}$/.test(input.uid)||!input.reason?.trim()) throw Error('Usuario y motivo obligatorios.');
   const ref=doc(store,'users',input.uid), snap=await tx.get(ref), before=snap.exists()?snap.data():null;
   if((before?.revision??0)!==input.expectedRevision) throw Error('El perfil cambió; actualice.');
   let after;
   if(name==='assignAssistant') {
    if(before?.role!=='asistente') throw Error('Seleccione un asistente.');
    after={...before,gerencias:[...new Set(input.gerencias)],revision:before.revision+1};
   } else {
    const req=await tx.get(doc(store,'accessRequests',input.uid));
    if(!before&&!req.exists()) throw Error('El usuario debe ingresar con Google y solicitar acceso primero.');
    const description=input.description===undefined?(before?.description??''):input.description;
    if(typeof description!=='string'||description.length>500)throw Error('La descripción debe ser texto de hasta 500 caracteres.');
    after={id:input.uid,description:description.trim(),role:input.role,secondaryRole:input.role==='technical'?(input.secondaryRole||null):null,active:input.active,gerenciaId:input.role==='gerente'?input.gerenciaId:null,
      gerencias:input.role==='asistente'&&before?.role==='asistente'?before.gerencias:[],revision:(before?.revision??0)+1};
   }
   tx.set(ref,after);
   const kind=name==='assignAssistant'?'assignments':'profiles', id=`${input.uid}_${after.revision}`;
   tx.set(doc(store,`administration/${kind}/audit/${id}`),{id,actor:auth.currentUser.uid,collection:'users',recordId:input.uid,at:serverTimestamp(),before,after,reason:input.reason.trim()});
   return after;
  });
  if(name==='queryAudit') {
   const scope=input.gerenciaId ? 'g:'+input.gerenciaId : 'a:'+input.kind;
   if(typeof scope!=='string'||!scope.match(/^[ga]:[A-Za-z0-9_-]{1,128}$/)) throw Error('Ámbito inválido.');
   const path=scope.startsWith('g:')?`gerencias/${scope.slice(2)}/audit`:`administration/${scope.slice(2)}/audit`;
   const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
   if(!validDate(input.from)||!validDate(input.to)||input.from>input.to)throw Error('Rango de fechas inválido.');
   const from=new Date(input.from+'T00:00:00Z'),until=new Date(input.to+'T00:00:00Z');until.setUTCDate(until.getUTCDate()+1);
   const constraints=[where('at','>=',from),where('at','<',until),orderBy('at'),orderBy('__name__')];
   if(input.cursor){const s=await getDocFromServer(doc(store,path,input.cursor));if(!s.exists())throw Error('Cursor inválido.');constraints.push(startAfter(s));}
   constraints.push(limit(50));
   const s=await getDocsFromServer(query(collection(store,path),...constraints));
   const rows=s.docs.map(d=>({...d.data(),id:d.id,at:d.data().at.toDate?.().toISOString()??d.data().at})).filter(r=>r.at>=input.from&&r.at.slice(0,10)<=input.to);
   return {rows,cursor:s.size===50?s.docs.at(-1).id:null};
  }
  throw Error('Esta operación todavía requiere el adaptador de Cloud Functions. En Spark no se ha registrado ningún cambio.');
 };
}
