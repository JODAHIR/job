export function directDocumentContext(db,lotId){
 const lot=db.lotes.find(l=>l.id===lotId&&!l.deletion);
 const rem=db.remisiones.find(r=>r.id===lot?.remisionId&&!r.annulment);
 const cac=db.cacs.find(c=>c.id===rem?.cacId);
 if(!lot||!rem||!cac)throw Error('El lote ya no está disponible para individualizar documentos.');
 const type=Object.values(db.catalog?.types||{}).find(t=>t.id===lot.typeId||t.code===lot.typeCode)?.code||lot.typeCode;
 if(!type)throw Error('El lote no tiene un tipo documental definido. Solicite su clasificación antes de individualizar.');
 return {loteId:lot.id,type,lot:lot.code,cac:cac.name,rem};
}
