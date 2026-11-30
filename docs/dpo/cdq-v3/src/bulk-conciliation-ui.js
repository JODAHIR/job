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
 if(review.summary.registered>0&&!comment.trim())return 'Ingrese un comentario sobre los documentos individualizados.';
 return '';
}
export function bindBulkConciliation({db,cloud,esc,load}){
 const panel=document.querySelector('[data-managed-collection="lotes"]'),open=panel?.querySelector('[data-conciliate-open]');if(!open)return;
 const all=panel.querySelector('[data-conciliate-all]'),boxes=()=>[...panel.querySelectorAll('[data-conciliate-select]')].filter(b=>panel.querySelector('[data-lot-select]')||!b.closest('tr')?.hidden),selected=()=>boxes().filter(b=>b.checked);
 const update=()=>{const n=selected().length;const unified=!!panel.querySelector('[data-lot-master]'),incompatible=unified&&panel.querySelectorAll('[data-lot-select]:checked').length!==n;open.disabled=!n||n>50||incompatible;open.textContent=`Conciliar seleccionados (${n})`;open.title=incompatible?'La selección incluye lotes que no se pueden conciliar.':n>50?'Seleccione hasta 50 lotes por operación':'';if(!all)return;all.disabled=!boxes().length;all.checked=n>0&&n===boxes().length;all.indeterminate=n>0&&!all.checked;};
 if(all)all.onchange=()=>{for(const b of boxes())b.checked=all.checked;update();};panel.addEventListener('change',e=>{if(e.target.matches('[data-conciliate-select],[data-lot-select]'))update();});update();
 open.onclick=async()=>{
  update();if(open.disabled)return;
  const ids=selected().map(b=>b.dataset.conciliateSelect);if(!ids.length||ids.length>50)return;
  const modal=document.querySelector('#modal');let busy=true,closed=false,wrote=false;
  modal.innerHTML=`<form><h2>Conciliar ${ids.length} lotes</h2><p>Las cantidades propuestas corresponden a lo declarado. Revise cada cantidad recibida antes de confirmar.</p><div data-bulk-rows></div><p role="status" data-bulk-status>Consultando lotes…</p><label><input type="checkbox" data-bulk-confirm required> Confirmo que verifiqué las cantidades recibidas y que los lotes habilitados están completos.</label><div class="form-actions"><button type="submit" class="primary" disabled>Confirmar conciliación</button><button type="button" class="secondary" data-bulk-close disabled>Cerrar</button></div></form>`;
  const form=modal.querySelector('form'),host=form.querySelector('[data-bulk-rows]'),status=form.querySelector('[data-bulk-status]'),submit=form.querySelector('[type=submit]'),close=form.querySelector('[data-bulk-close]');const entries=[];
  const cancel=e=>{if(busy)e.preventDefault();};modal.addEventListener('cancel',cancel);modal.addEventListener('close',()=>{closed=true;modal.removeEventListener('cancel',cancel);if(wrote)load();},{once:true});close.onclick=()=>modal.close();modal.showModal();
  try{for(const id of ids){
   const lot=db.lotes.find(l=>l.id===id);const entry={lot,operationId:crypto.randomUUID()};entries.push(entry);
   try{if(!lot||!bulkEligible(db,cloud.profile,cloud.auth?.currentUser,lot))throw Error('No disponible o sin permiso.');const rem=db.remisiones.find(r=>r.id===lot.remisionId),g=db.cacs.find(c=>c.id===rem.cacId)?.gerenciaId;entry.review=await cloud.call('reviewLot',{gerenciaId:g,lotId:id});}catch(e){entry.error=e.message;}
   const section=document.createElement('section');section.className='panel';entry.el=section;
   section.innerHTML=`<h3>${esc(lot?.code||id)}</h3>${entry.review?`<p>Declarados: ${entry.review.lot.declared} · Individualizados: ${entry.review.summary.registered} · Observaciones abiertas: ${entry.review.summary.openObservations}</p><label>Cantidad recibida<input type="number" min="0" max="1000000" step="1" data-quantity value="${entry.review.lot.declared}"></label><label>Comentario ${entry.review.summary.registered?'(obligatorio)':'(opcional)'}<textarea data-comment maxlength="2000"></textarea></label>`:''}<p role="status" data-result>${esc(entry.error||'')}</p>`;host.append(section);
  }}finally{busy=false;close.disabled=false;}
  if(closed)return;
  const validate=()=>{let ready=0;for(const e of entries){if(!e.review)continue;const error=bulkValidation(e.review,e.el.querySelector('[data-quantity]').value,e.el.querySelector('[data-comment]').value);e.el.querySelector('[data-result]').textContent=error||'Listo para conciliar';if(!error)ready++;}status.textContent=`${ready} lotes habilitados de ${entries.length}. Los demás se omitirán.`;submit.disabled=busy||!ready;return ready;};form.oninput=validate;validate();
  form.onsubmit=async event=>{event.preventDefault();if(busy||!form.reportValidity()||!validate())return;busy=true;submit.disabled=true;close.disabled=true;form.querySelectorAll('input,textarea').forEach(e=>e.disabled=true);let done=0,skipped=0,failed=0;
   try{for(const e of entries){if(!e.review){skipped++;continue;}const registered=Number(e.el.querySelector('[data-quantity]').value),comments=e.el.querySelector('[data-comment]').value,error=bulkValidation(e.review,registered,comments);if(error){skipped++;e.el.querySelector('[data-result]').textContent='Omitido: '+error;continue;}
    e.el.querySelector('[data-result]').textContent='Conciliando…';wrote=true;
    try{await cloud.call('verifyLot',{review:e.review,registered,comments,confirmed:true,pendingOnly:true,operationId:e.operationId});done++;e.el.querySelector('[data-result]').textContent='Conciliado';}catch(err){failed++;e.el.querySelector('[data-result]').textContent='No completado: '+err.message;}
    status.textContent=`${done} conciliados · ${skipped} omitidos · ${failed} no completados`;
   }}finally{busy=false;submit.hidden=true;close.disabled=false;close.textContent='Cerrar y actualizar';form.oninput=null;status.textContent=`Resultado: ${done} conciliados · ${skipped} omitidos · ${failed} no completados. Puede revisar los lotes no completados después de actualizar.`;}
  };
 };
}

