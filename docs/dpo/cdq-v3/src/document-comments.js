export async function saveDocumentComment({db,cloud,lotId,canAdd,canEdit},draft){
 const lot=db.lotes.find(l=>l.id===lotId&&!l.deletion),rem=db.remisiones.find(r=>r.id===lot?.remisionId);
 const document=db.documentos.find(d=>d.id===draft.documentId&&d.loteId===lotId&&!d.deletion);
 const gerenciaId=db.cacs.find(c=>c.id===rem?.cacId)?.gerenciaId;
 if(!cloud?.spark||!lot||!rem||rem.annulment||!document||!gerenciaId)throw Error('El documento ya no está disponible para comentarios.');
 const old=db.observaciones.find(o=>o.id===draft.id);
 if(old&&(old.documentId!==document.id||!canEdit(old))||!old&&!canAdd(document))throw Error('No tiene permiso para guardar este comentario.');
 if((old?.revision??0)!==draft.expectedRevision)throw Error('El comentario cambió. Cierre y actualice antes de editarlo nuevamente.');
 const row={id:draft.id,documentId:document.id,description:String(draft.description||'').trim(),date:draft.date,owner:String(draft.owner||'').trim(),status:draft.status};
 if(!row.description||row.description.length>2000)throw Error('Ingrese un comentario de hasta 2000 caracteres.');
 if(!row.owner||row.owner.length>150)throw Error('Ingrese un responsable de hasta 150 caracteres.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||!Number.isFinite(Date.parse(row.date))||new Date(row.date).toISOString().slice(0,10)!==row.date)throw Error('Ingrese una fecha válida.');
 if(!['Pendiente','En proceso','Regularizada'].includes(row.status))throw Error('Estado de observación inválido.');
 const key=text=>String(text||'').normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('es');
 if(db.observaciones.some(o=>o.id!==row.id&&o.documentId===row.documentId&&key(o.description)===key(row.description)))throw Error('Este documento ya tiene ese comentario.');
 const result=await cloud.call('saveRecord',{gerenciaId,collection:'observaciones',row,expectedRevision:draft.expectedRevision,reason:old?'Edición de comentario desde documentos del lote':'Nuevo comentario desde documentos del lote'});
 if(!result.saved)throw Error('No se pudo confirmar el resultado. Cierre y actualice antes de reintentar.');
 const upsert=(collection,record)=>{db[collection]??=[];const i=db[collection].findIndex(r=>r.id===record.id);if(i<0)db[collection].push(record);else db[collection][i]=record;};
 upsert('observaciones',result.saved);if(result.related)upsert('documentos',result.related);if(result.control)upsert('remisionControls',result.control);
 return result.saved;
}
