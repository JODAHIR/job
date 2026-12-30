import {collection,query,where,limit,orderBy,startAfter,documentId,getDocsFromServer} from 'firebase/firestore';
import {readPool} from './read-pool.js';
const chunks=values=>Array.from({length:Math.ceil(values.length/30)},(_,i)=>values.slice(i*30,i*30+30));
export function sameLotGuards(before,after){
 const key=rows=>JSON.stringify(rows.map(r=>[r.id,r.version,r.pending,r.documents,r.event,r.recordId,r.updatedAt?.seconds,r.updatedAt?.nanoseconds]).sort((a,b)=>a[0].localeCompare(b[0])));
 return key(before)===key(after);
}
export function operationalReader(store,onRead=()=>{}){
 async function scan(g,entity,clauses=[]){
  const rows=[];let cursor;
  for(;;){
   const snapshot=await getDocsFromServer(query(collection(store,'gerencias',g,entity),...clauses,orderBy(documentId()),...(cursor?[startAfter(cursor)]:[]),limit(250)));
   onRead(snapshot.size,entity);rows.push(...snapshot.docs.map(s=>({...s.data(),id:s.id})));
   if(rows.length>3000)throw Error('El ámbito supera 3000 registros por entidad; consulta incompleta bloqueada.');
   if(snapshot.size<250)return rows;cursor=snapshot.docs.at(-1);
  }
 }
 async function related(g,entity,field,ids){
  const unique=[...new Set(ids)];if(!unique.length)return [];
  const batches=await readPool(chunks(unique),batch=>scan(g,entity,[where(field==='id'?documentId():field,'in',batch)]));
  const rows=batches.flat();if(rows.length>3000)throw Error('El ámbito supera 3000 registros por entidad; consulta incompleta bloqueada.');return rows;
 }
 return {scan,related,async graphs(g,remisiones,{full=false}={}){
  const remIds=remisiones.map(r=>r.id);
  const read=(entity,field,ids)=>full?scan(g,entity):related(g,entity,field,ids);
  const lotes=await read('lotes','remisionId',remIds),ids=lotes.map(l=>l.id);
  const [documentos,lotVerifications,lotManagement,lotRequirements]=await Promise.all([
   read('documentos','loteId',ids),read('lotVerifications','lotId',ids),read('lotManagement','id',ids),read('lotRequirements','id',remIds)
  ]);
  const observaciones=await read('observaciones','documentId',documentos.map(d=>d.id));
  const result=new Map(remIds.map(id=>[id,{lotes:[],documentos:[],observaciones:[],lotVerifications:[],lotManagement:[],lotRequirements:[]}]));
  if(full&&lotes.some(l=>!l.deletion&&!result.has(l.remisionId)))throw Error('Un lote referencia una remisión inexistente; revise la integridad de los registros.');
  const byLot=new Map(lotes.map(l=>[l.id,result.get(l.remisionId)])),byDoc=new Map(documentos.map(d=>[d.id,byLot.get(d.loteId)]));
  for(const l of lotes)result.get(l.remisionId)?.lotes.push(l);
  for(const d of documentos)byLot.get(d.loteId)?.documentos.push(d);
  for(const o of observaciones)byDoc.get(o.documentId)?.observaciones.push(o);
  for(const v of lotVerifications)byLot.get(v.lotId)?.lotVerifications.push(v);
  for(const m of lotManagement)byLot.get(m.id)?.lotManagement.push(m);
  for(const r of lotRequirements)result.get(r.id)?.lotRequirements.push(r);
  return result;
 }};
}
export function selectedRemisiones(remisiones,selection){
 if(!selection)return remisiones;
 return remisiones.filter(r=>(!selection.cac||r.cacId===selection.cac)&&(!selection.year||r.year===+selection.year)&&(!selection.month||r.month===+selection.month)&&(!selection.half||r.half===+selection.half));
}

