import {doc,collection,query,where,limit,getDocsFromServer,getDocFromServer,runTransaction,serverTimestamp} from 'firebase/firestore';
const identity=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const admin=p=>p?.active===true&&p.role==='technical';
export function restorationIssue({lot,remision,guard,key,g,id}){
 if(!lot?.deletion)return 'El lote no está eliminado.';
 if(!remision||remision.annulment)return 'La remisión no existe o está anulada.';
 if(!guard?.pending||guard.documents!==0)return 'El control del lote no permite restaurarlo: debe estar pendiente y sin documentos.';
 if(!lot.uniqueKey||key?.path!==`gerencias/${g}/lotes/${id}`||key?.recordId!==id||key?.gerenciaId!==g||key?.entity!=='lotes')return 'La reserva de identificación del lote no coincide. Requiere revisión administrativa.';
 return '';
}
export async function previewLotRestoration(store,auth,{gerenciaId:g,id}){
 if(!identity(g)||!identity(id))throw Error('Identificador inválido.');
 const uid=auth.currentUser?.uid;if(!uid)throw Error('Inicie sesión.');
 const p=(await getDocFromServer(doc(store,'users',uid))).data();if(!admin(p))throw Error('Solo el administrador puede restaurar lotes.');
 const lot=(await getDocFromServer(doc(store,`gerencias/${g}/lotes/${id}`))).data();if(!lot?.uniqueKey)throw Error('Lote sin reserva de identificación.');
 const [rs,gs,ks,cs,ds,siblings]=await Promise.all([
  getDocFromServer(doc(store,`gerencias/${g}/remisiones/${lot.remisionId}`)),getDocFromServer(doc(store,`gerencias/${g}/lotManagement/${id}`)),getDocFromServer(doc(store,`sparkKeys/${lot.uniqueKey}`)),getDocFromServer(doc(store,`gerencias/${g}/remisionControls/${lot.remisionId}`)),
  getDocsFromServer(query(collection(store,`gerencias/${g}/documentos`),where('loteId','==',id),limit(1))),
  getDocsFromServer(query(collection(store,`gerencias/${g}/lotes`),where('remisionId','==',lot.remisionId),limit(501)))]);
 const issue=restorationIssue({lot,remision:rs.data(),guard:gs.data(),key:ks.data(),g,id});if(issue)throw Error(issue);
 if(!cs.exists())throw Error('Falta el control de la remisión.');
 if(!ds.empty)throw Error('Hay documentos vinculados al lote. Se requiere revisión administrativa.');
 if(siblings.size>500)throw Error('Demasiados lotes para completar la revisión.');
 if(siblings.docs.some(s=>{const l=s.data();return l.id!==id&&!l.deletion&&(l.uniqueKey===lot.uniqueKey||l.code?.toLowerCase()===lot.code?.toLowerCase()||lot.typeId&&l.typeId===lot.typeId);} ))throw Error('Existe otro lote activo con la misma identificación o tipo documental.');
 return {gerenciaId:g,id,revision:lot.revision,controlVersion:cs.data().version,lot,remision:rs.data(),actor:uid,checkedAt:Date.now()};
}
export async function restoreLot(store,auth,{preview,reason,confirmed}){
 if(!preview||confirmed!==true||preview.actor!==auth.currentUser?.uid||Date.now()-preview.checkedAt>300000)throw Error('Vuelva a revisar el lote y confirme la restauración.');
 if(typeof reason!=='string'||!reason.trim()||reason.trim().length>1900)throw Error('Ingrese un motivo de hasta 1900 caracteres.');
 const {gerenciaId:g,id}=preview;if(!identity(g)||!identity(id))throw Error('Identificador inválido.');
 // Re-run the read-only checks; a shared remisión control fences changes after this review.
 const fresh=await previewLotRestoration(store,auth,{gerenciaId:g,id});
 if(fresh.revision!==preview.revision||fresh.controlVersion!==preview.controlVersion)throw Error('Los registros cambiaron. Vuelva a revisar.');
 return runTransaction(store,async tx=>{
  const ref=doc(store,`gerencias/${g}/lotes/${id}`),cp=doc(store,`gerencias/${g}/remisionControls/${fresh.lot.remisionId}`);
  const [ps,ls,rs,gs,ks,cs]=await Promise.all([tx.get(doc(store,'users',auth.currentUser.uid)),tx.get(ref),tx.get(doc(store,`gerencias/${g}/remisiones/${fresh.lot.remisionId}`)),tx.get(doc(store,`gerencias/${g}/lotManagement/${id}`)),tx.get(doc(store,`sparkKeys/${fresh.lot.uniqueKey}`)),tx.get(cp)]);
  if(!admin(ps.data()))throw Error('Solo el administrador puede restaurar lotes.');
  const before=ls.data(),control=cs.data(),issue=restorationIssue({lot:before,remision:rs.data(),guard:gs.data(),key:ks.data(),g,id});if(issue)throw Error(issue);
  if(before.revision!==fresh.revision||control?.version!==fresh.controlVersion)throw Error('Los registros cambiaron. Vuelva a revisar.');
  const after={...before,revision:before.revision+1,updatedAt:serverTimestamp()};delete after.deletion;
  tx.set(ref,after);tx.set(cp,{...control,version:control.version+1,collection:'lotes',recordId:id,revision:after.revision,updatedAt:serverTimestamp()});
  const auditId=`lotes_${id}_${after.revision}`;tx.set(doc(store,`gerencias/${g}/audit/${auditId}`),{id:auditId,actor:auth.currentUser.uid,role:ps.data().role,collection:'lotes',recordId:id,at:serverTimestamp(),before,after,reason:'Restauración: '+reason.trim()});
  return {id,state:'Pendiente'};
 });
}
