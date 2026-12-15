const active=r=>r&&!r.deletion&&!r.annulment&&r.state!=='Eliminado';
// Read-only report. Pending individualized records do not require lot reconciliation.
export function evaluateMissingDocuments(db,managementId,period){
 if(!db.completeInventory)throw Error('No se pudo comprobar el inventario completo.');
 if(!Number.isInteger(period.year)||!Number.isInteger(period.month)||period.month<1||period.month>12||![1,2].includes(period.half))throw Error('Período inválido.');
 const cacs=new Map(db.cacs.filter(c=>c.gerenciaId===managementId).map(c=>[c.id,c]));
 const remissions=db.remisiones.filter(r=>active(r)&&cacs.has(r.cacId)&&Number(r.year)===period.year&&Number(r.month)===period.month&&Number(r.half)===period.half);
 const rems=new Map(remissions.map(r=>[r.id,r]));
 const lots=new Map(db.lotes.filter(l=>active(l)&&rems.has(l.remisionId)).map(l=>[l.id,l]));
 const openObservations=new Map();
 for(const observation of db.observaciones||[]){
  if(!active(observation)||!['Pendiente','En proceso'].includes(observation.status))continue;
  const entries=openObservations.get(observation.documentId)||[];
  entries.push(observation);openObservations.set(observation.documentId,entries);
 }
 // Count documents, not observations: multiple open observations count only once.
 const rows=db.documentos.filter(d=>active(d)&&lots.has(d.loteId)&&(d.state==='Pendiente'||openObservations.has(d.id))).map(d=>{
  const lot=lots.get(d.loteId),rem=rems.get(lot.remisionId),cac=cacs.get(rem.cacId);
  const observations=(openObservations.get(d.id)||[]).map(o=>o.description?.trim()).filter(Boolean);
  return {id:d.id,cacId:cac.id,cac:cac.name,remisionId:rem.id,expediente:rem.expediente?.trim()||'Sin expediente documentado',lotId:lot.id,lot:lot.code||lot.id,number:String(d.number||'Sin número'),type:d.type||lot.typeCode||'Sin tipo documentado',state:d.state,detail:observations.join('; ')||'Documento individualizado pendiente'};
 }).sort((a,b)=>a.cac.localeCompare(b.cac,'es',{numeric:true})||a.lot.localeCompare(b.lot,'es',{numeric:true})||a.number.localeCompare(b.number,'es',{numeric:true}));
 return {rows,documentCount:rows.length,cacCount:new Set(rows.map(r=>r.cacId)).size,lotCount:new Set(rows.map(r=>r.lotId)).size,remissions:remissions.filter(r=>rows.some(d=>d.remisionId===r.id))};
}
