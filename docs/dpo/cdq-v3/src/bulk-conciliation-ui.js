import {canConciliate} from './conciliation-permission.js?verificadores-20261127';
import {isLotReconciled} from './lot-verification.js?conciliacion-20261116';
export function bulkEligible(db,profile,identity,lot){
 const rem=db.remisiones.find(r=>r.id===lot.remisionId),cac=db.cacs.find(c=>c.id===rem?.cacId),g=db.gerencias.find(g=>g.id===cac?.gerenciaId);
 return !!rem&&!rem.annulment&&!lot.deletion&&!isLotReconciled(db,lot)&&canConciliate(profile,identity,g);
}
export function bulkToolbar(){return `<div class="collection-toolbar"><label><input type="checkbox" data-conciliate-all> Seleccionar lotes para conciliar</label><button class="primary" type="button" data-conciliate-open disabled>Conciliar seleccionados (0)</button></div>`;}
export function bulkValidation(review,quantity,comment){
 if(String(quantity).trim()===''||!Number.isSafeInteger(Number(quantity))||Number(quantity)<0||Number(quantity)>1000000)return 'Ingrese una cantidad recibida entera válida.';
 if(Number(quantity)!==review.lot.declared)return 'La cantidad recibida no coincide con la declarada; requiere revisión individual.';
 if(review.summary.openObservations>0)return 'Tiene observaciones abiertas; requiere revisión individual.';
 if(review.lot.declared===0)return 'El lote sin documentos requiere conciliación individual.';
 if(review.summary.registered>0&&!comment.trim())return 'Falta comentario obligatorio. Abra el lote y complete el campo Comentario.';
 return '';
}
export function bindBulkConciliation({db,cloud,esc,load}){
 const panel=document.querySelector('[data-managed-collection="lotes"]'),open=panel?.querySelector('[data-conciliate-open]');if(!open)return;
 const all=panel.querySelector('[data-conciliate-all]'),boxes=()=>[...panel.querySelectorAll('[data-conciliate-select]')].filter(b=>panel.querySelector('[data-lot-select]')||!b.closest('tr')?.hidden),selected=()=>boxes().filter(b=>b.checked);
 const selectionStatus=document.createElement('p');selectionStatus.setAttribute('role','status');selectionStatus.dataset.lotSelectionStatus='';open.closest('.lot-unified-toolbar')?.after(selectionStatus);
 const update=()=>{const n=selected().length;const unified=!!panel.querySelector('[data-lot-master]'),incompatible=unified&&panel.querySelectorAll('[data-lot-select]:checked').length!==n;open.disabled=!n||n>50||incompatible;open.textContent=`Conciliar seleccionados (${n})`;open.title=incompatible?'La selección incluye lotes que no se pueden conciliar.':n>50?'Seleccione hasta 50 lotes por operación':'';selectionStatus.textContent=n>50?'Seleccionó '+n+' lotes. Puede conciliar hasta 50 por operación; reduzca la selección.':incompatible?'La selección incluye lotes no habilitados para conciliar.':n?'Seleccionados '+n+' lotes. Pulse Conciliar seleccionados para revisar y confirmar.':'';if(!all)return;all.disabled=!boxes().length;all.checked=n>0&&n===boxes().length;all.indeterminate=n>0&&!all.checked;};
 panel.addEventListener('lot-selection-change',update);
 if(all)all.onchange=()=>{for(const b of boxes())b.checked=all.checked;update();};panel.addEventListener('change',e=>{if(e.target.matches('[data-conciliate-select],[data-lot-select]'))update();});update();
 open.onclick=async()=>{
  update();if(open.disabled)return;
  const ids=selected().map(b=>b.dataset.conciliateSelect);if(!ids.length||ids.length>50)return;
  const modal=document.querySelector('#modal');let busy=true,closed=false,wrote=false;
  modal.innerHTML=`<form class="bulk-conciliation-form"><h2>Conciliar ${ids.length} ${ids.length===1?'lote':'lotes'}</h2><p>Las cantidades propuestas corresponden a lo declarado. Revise cada cantidad recibida antes de confirmar.</p><div data-bulk-rows></div><progress data-bulk-progress max="${ids.length}" value="0" aria-label="Consulta de lotes"></progress><p role="status" data-bulk-status>Consultando 0 de ${ids.length} lotes…</p><label class="bulk-confirm"><input type="checkbox" data-bulk-confirm required> Confirmo que verifiqué las cantidades recibidas y que los lotes habilitados están completos.</label><p role="status" data-comment-warning hidden></p><div class="form-actions"><button type="submit" class="primary" disabled>Confirmar conciliación</button><button type="button" class="secondary" data-bulk-close disabled>Cerrar</button></div></form>`;
  const form=modal.querySelector('form'),host=form.querySelector('[data-bulk-rows]'),status=form.querySelector('[data-bulk-status]'),submit=form.querySelector('[type=submit]'),close=form.querySelector('[data-bulk-close]');const entries=[];
  const cancel=e=>{if(busy)e.preventDefault();};modal.addEventListener('cancel',cancel);modal.addEventListener('close',()=>{closed=true;modal.removeEventListener('cancel',cancel);if(wrote)load();},{once:true});close.onclick=()=>modal.close();modal.showModal();
  const progress=form.querySelector('[data-bulk-progress]');
  for(const id of ids){
   const lot=db.lotes.find(l=>l.id===id),el=document.createElement(ids.length>1?'details':'section');
   el.className='bulk-conciliation-lot';
   const heading=ids.length>1?'summary':'h3';
   el.innerHTML=`<${heading}>${esc(lot?.code||id)} <span data-entry-status>Consultando…</span></${heading}><div data-entry-body></div>`;
   host.append(el);entries.push({lot,id,el,operationId:crypto.randomUUID()});
  }
  let next=0,finished=0;
  const worker=async()=>{while(next<entries.length){
   const entry=entries[next++],{lot,id}=entry;
   try{
    if(!lot||!bulkEligible(db,cloud.profile,cloud.auth?.currentUser,lot))throw Error('No disponible o sin permiso.');
    const rem=db.remisiones.find(r=>r.id===lot.remisionId),g=db.cacs.find(c=>c.id===rem.cacId)?.gerenciaId;
    entry.review=await cloud.call('reviewLot',{gerenciaId:g,lotId:id});
   }catch(e){entry.error=e.message;}
   entry.el.querySelector('[data-entry-body]').innerHTML=`${entry.review?`<p>Declarados: ${entry.review.lot.declared} · Individualizados: ${entry.review.summary.registered} · Observaciones abiertas: ${entry.review.summary.openObservations}</p><div class="bulk-lot-fields"><label>Cantidad recibida<input type="number" min="0" max="1000000" step="1" data-quantity value="${entry.review.lot.declared}"></label><label>Comentario ${entry.review.summary.registered?'(obligatorio)':'(opcional)'}<textarea data-comment maxlength="2000"></textarea></label></div>`:''}<p role="status" data-result>${esc(entry.error||'')}</p>`;
   entry.el.querySelector('[data-entry-status]').textContent=entry.error||'Consultado';
   progress.value=++finished;status.textContent=`Consultando ${finished} de ${ids.length} lotes…`;
  }};
  try{await Promise.all(Array.from({length:Math.min(3,entries.length)},()=>worker()));}
  finally{busy=false;close.disabled=false;progress.hidden=true;}
  if(closed)return;
  const validate=()=>{let ready=0,missingComments=0;for(const e of entries){if(!e.review)continue;if(e.review.summary.registered>0&&!e.el.querySelector('[data-comment]').value.trim())missingComments++;const error=bulkValidation(e.review,e.el.querySelector('[data-quantity]').value,e.el.querySelector('[data-comment]').value);e.el.querySelector('[data-result]').textContent=error||'Listo para conciliar';e.el.querySelector('[data-entry-status]').textContent=error?'Requiere revisión: '+error:'Listo para conciliar';if(!error)ready++;}const warning=form.querySelector('[data-comment-warning]');warning.hidden=!missingComments;warning.textContent=missingComments?(ready?'Complete los comentarios pendientes para habilitar también esos lotes.':'Complete los comentarios pendientes para habilitar la conciliación.'):'';const confirmed=form.querySelector('[data-bulk-confirm]').checked;status.textContent=!ready?`Ningún lote habilitado de ${entries.length}. Revise el motivo indicado junto a cada lote.`:`${ready} lotes habilitados de ${entries.length}. ${ready<entries.length?'Los demás se omitirán. ':''}${confirmed?'Pulse Confirmar conciliación para iniciar.':'Marque la confirmación de cantidades para continuar.'}`;submit.disabled=busy||!ready||!confirmed;return ready;};form.oninput=validate;validate();
  form.onsubmit=async event=>{event.preventDefault();if(busy||!form.querySelector('[data-bulk-confirm]').checked||!form.reportValidity()||!validate())return;busy=true;submit.disabled=true;close.disabled=true;form.querySelectorAll('input,textarea').forEach(e=>e.disabled=true);let done=0,skipped=0,failed=0;progress.hidden=false;progress.max=entries.length;progress.value=0;progress.setAttribute('aria-label','Conciliación de lotes');status.textContent='Iniciando conciliación…';
   try{for(const e of entries){if(!e.review){skipped++;progress.value=done+skipped+failed;continue;}const registered=Number(e.el.querySelector('[data-quantity]').value),comments=e.el.querySelector('[data-comment]').value,error=bulkValidation(e.review,registered,comments);if(error){skipped++;progress.value=done+skipped+failed;e.el.querySelector('[data-result]').textContent='Omitido: '+error;continue;}
    e.el.querySelector('[data-result]').textContent='Conciliando…';e.el.querySelector('[data-entry-status]').textContent='Conciliando…';status.textContent=`Procesando ${done+skipped+failed+1} de ${entries.length} lotes…`;wrote=true;
    try{await cloud.call('verifyLot',{review:e.review,registered,comments,confirmed:true,pendingOnly:true,operationId:e.operationId});done++;e.el.querySelector('[data-result]').textContent='Conciliado';e.el.querySelector('[data-entry-status]').textContent='Conciliado';}catch(err){failed++;e.el.querySelector('[data-result]').textContent='No completado: '+err.message;e.el.querySelector('[data-entry-status]').textContent='No completado';}
    progress.value=done+skipped+failed;status.textContent=`${done} conciliados · ${skipped} omitidos · ${failed} no completados`;
   }}finally{busy=false;submit.hidden=true;close.disabled=false;close.textContent='Cerrar y actualizar';form.oninput=null;form.querySelector('[data-comment-warning]').hidden=true;status.textContent=`Resultado: ${done} conciliados · ${skipped} omitidos · ${failed} no completados. Puede revisar los lotes no completados después de actualizar.`;}
  };
 };
}

