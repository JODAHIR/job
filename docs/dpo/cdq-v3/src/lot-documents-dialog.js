import {observationCatalog} from './observation-catalog.js';

export function showLotDocuments({db,lotId,modal,esc,period,canAdd=()=>false,canEdit=()=>false,saveComment,onChanged=()=>{},owner=''}){
 const lot=db.lotes.find(r=>r.id===lotId&&!r.deletion);if(!lot||modal.open)return;
 const rem=db.remisiones.find(r=>r.id===lot.remisionId),cac=db.cacs.find(c=>c.id===rem?.cacId);
 const rows=()=>db.documentos.filter(d=>d.loteId===lotId&&!d.deletion);
 const observations=row=>(db.observaciones||[]).filter(o=>o.documentId===row.id).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.id.localeCompare(b.id));
 const typeOf=row=>Object.values(db.catalog?.types||{}).find(t=>t.id===lot.typeId||t.code===lot.typeCode)?.description||row.type||lot.typeCode||'Sin tipo documental';
 const editable=()=>!db.remisiones.find(r=>r.id===lot.remisionId)?.annulment&&!!saveComment;
 const origin=document.activeElement,previousLabel=modal.getAttribute('aria-label');let busy=false,changed=false,draft=null,baseline='',page=0,size=20,sort='number',direction=1;
 modal.classList.add('lot-documents-dialog');modal.setAttribute('aria-label','Documentos individualizados del lote');
 modal.innerHTML=`<style>dialog.lot-documents-dialog{width:min(1200px,calc(100vw - 32px));max-width:calc(100vw - 32px);max-height:85vh;padding:24px;box-sizing:border-box;overflow:auto}.lot-documents-dialog .lot-doc-heading,.lot-documents-dialog .lot-doc-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.lot-documents-dialog h2{margin-top:0}.lot-documents-dialog .lot-doc-context{overflow-wrap:anywhere}.lot-documents-dialog .lot-doc-search{display:block;margin:16px 0}.lot-documents-dialog input,.lot-documents-dialog textarea,.lot-documents-dialog select{width:100%;box-sizing:border-box}.lot-documents-dialog .table-scroll{max-width:100%;overflow-x:auto}.lot-documents-dialog table{width:100%;min-width:760px;border-collapse:collapse}.lot-documents-dialog th,.lot-documents-dialog td{text-align:left;padding:12px;border-bottom:1px solid #d7e3e9;overflow-wrap:anywhere;vertical-align:top}.lot-documents-dialog .lot-doc-comment{white-space:pre-wrap;min-width:210px;max-width:380px;margin-bottom:10px}.lot-documents-dialog .lot-doc-actions{display:flex;flex-direction:column;gap:8px;min-width:140px}.lot-documents-dialog .lot-doc-pager{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:14px 0}.lot-documents-dialog .lot-doc-pager select{width:auto}.lot-documents-dialog .lot-doc-editor{padding:20px;border:1px solid #cbdde4;border-radius:8px;margin-top:16px}.lot-documents-dialog .lot-doc-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:12px 0}.lot-documents-dialog .lot-doc-footer{justify-content:flex-end;margin-top:16px}.lot-documents-dialog textarea{min-height:110px;resize:vertical}@media(max-width:600px){dialog.lot-documents-dialog{padding:16px}.lot-documents-dialog th,.lot-documents-dialog td{padding:8px}}</style>
 <div class="lot-doc-heading"><h2>Documentos individualizados</h2><button type="button" class="secondary" data-lot-doc-close>Cerrar</button></div>
 <p class="lot-doc-context"><strong>${esc(lot.code)}</strong><br>${esc(cac?.name||'CAC no disponible')}${rem?' · '+esc(period(rem)):''}</p>
 <label class="lot-doc-search">Buscar documento<input type="search" data-lot-doc-search placeholder="Número, tipo, estado o comentario…" autocomplete="off"></label>
 <p data-lot-doc-count role="status" aria-live="polite"></p>
 <div class="table-scroll"><table data-paged="true"><thead><tr>${[['number','Número de documento'],['type','Tipo documental'],['state','Estado del documento'],['comments','Comentario / observación']].map(([key,label])=>`<th><button type="button" class="link" data-lot-doc-sort="${key}">${label} ↕</button></th>`).join('')}<th>Acciones de comentarios</th></tr></thead><tbody data-lot-doc-rows></tbody></table></div>
 <div class="lot-doc-pager"><button type="button" class="secondary" data-lot-doc-prev>Anterior</button><span data-lot-doc-page></span><button type="button" class="secondary" data-lot-doc-next>Siguiente</button><select aria-label="Documentos por página" data-lot-doc-size><option value="20">20 filas</option><option value="50">50 filas</option></select></div>
 <section class="lot-doc-editor" data-lot-doc-editor hidden></section><p data-lot-doc-message role="status" aria-live="polite"></p>
 <div class="lot-doc-footer"><button type="button" class="secondary" data-lot-doc-close>Cerrar</button></div>`;
 const $=s=>modal.querySelector(s),search=$('[data-lot-doc-search]'),editor=$('[data-lot-doc-editor]'),message=$('[data-lot-doc-message]');
 const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
 const values=()=>Object.fromEntries([...editor.querySelectorAll('[name]')].map(el=>[el.name,el.value]));
 const dirty=()=>draft&&JSON.stringify(values())!==baseline;
 const discard=()=>!dirty()||window.confirm('Hay un comentario sin guardar. ¿Desea descartarlo?');
 const draw=()=>{
  const all=rows(),query=normalize(search.value.trim()),selected=all.filter(row=>normalize([row.number,typeOf(row),row.state,...observations(row).map(o=>o.description)].join(' ')).includes(query));
  const value=row=>sort==='type'?typeOf(row):sort==='comments'?observations(row).map(o=>o.description).join(' '):row[sort];
  selected.sort((a,b)=>String(value(a)??'').localeCompare(String(value(b)??''),'es',{numeric:true})*direction);
  page=Math.min(page,Math.max(0,Math.ceil(selected.length/size)-1));
  $('[data-lot-doc-count]').textContent=`${selected.length} de ${all.length} documentos individualizados`;
  $('[data-lot-doc-rows]').innerHTML=selected.length?selected.slice(page*size,(page+1)*size).map(row=>{
   const obs=observations(row),add=editable()&&canAdd(row),edits=obs.filter(o=>editable()&&canEdit(o));
   return `<tr><td>${esc(row.number??'—')}</td><td>${esc(typeOf(row))}</td><td>${esc(row.state||'Sin estado')}</td><td>${obs.length?obs.map((o,i)=>`<div class="lot-doc-comment"><strong>${i+1}.</strong> ${esc(o.description)}<br><small>${esc(o.date||'')} · ${esc(o.status||'')} · ${esc(o.owner||'')}</small></div>`).join(''):'Sin comentarios'}</td><td><div class="lot-doc-actions">${add?`<button type="button" class="secondary" data-lot-doc-add="${esc(row.id)}">Agregar comentario</button>`:''}${edits.map(o=>`<button type="button" class="secondary" data-lot-doc-edit="${esc(o.id)}">Editar comentario ${obs.indexOf(o)+1}</button>`).join('')}${!add&&!edits.length?'Solo consulta':''}</div></td></tr>`;
  }).join(''):`<tr><td colspan="5">${all.length?'No hay documentos que coincidan con la búsqueda.':'Este lote no tiene documentos individualizados.'}</td></tr>`;
  $('[data-lot-doc-page]').textContent=selected.length?`${page*size+1}–${Math.min((page+1)*size,selected.length)} de ${selected.length}`:'0 documentos';
  $('[data-lot-doc-prev]').disabled=busy||page===0;$('[data-lot-doc-next]').disabled=busy||(page+1)*size>=selected.length;
 };
 const resetEditor=()=>{draft=null;baseline='';editor.innerHTML='';editor.hidden=true;};
 const edit=(documentId,id)=>{
  if(busy||!discard())return;
  const row=rows().find(d=>d.id===documentId),old=id?(db.observaciones||[]).find(o=>o.id===id&&o.documentId===documentId):null;
  if(!row||!editable()||(id?!old||!canEdit(old):!canAdd(row)))return;
  draft={id:old?.id||crypto.randomUUID(),documentId,expectedRevision:old?.revision??0};
  const choices=observationCatalog(db.observaciones,db.observationCatalog).filter(entry=>entry.active);
  const historical=old&&!choices.some(entry=>entry.description===old.description);
  const options='<option value="">Seleccione una observación</option>'+choices.map(entry=>`<option value="${esc(entry.description)}" ${entry.description===old?.description?'selected':''}>${esc(entry.description)}</option>`).join('')+(historical?`<option selected value="${esc(old.description)}">${esc(old.description)} · Texto histórico</option>`:'');
  editor.hidden=false;message.textContent='';
  editor.innerHTML=`<form data-lot-doc-form><h3>${old?'Editar':'Agregar'} comentario · Documento ${esc(row.number)}</h3><label>Comentario / observación<select name="description" required>${options}</select></label><div class="lot-doc-fields"><label>Fecha<input name="date" type="date" required value="${esc(old?.date||new Intl.DateTimeFormat('en-CA',{timeZone:'America/Asuncion'}).format(new Date()))}"></label><label>Responsable de la observación<input name="owner" required maxlength="150" value="${esc(old?.owner||owner)}"></label><label>Estado<select name="status">${['Pendiente','En proceso','Regularizada'].map(s=>`<option ${s===(old?.status||'Pendiente')?'selected':''}>${s}</option>`).join('')}</select></label></div><p data-lot-doc-error role="alert"></p><div class="form-actions"><button type="submit" class="primary">Guardar comentario</button><button type="button" class="secondary" data-lot-doc-cancel>Cancelar</button></div></form>`;
  baseline=JSON.stringify(values());editor.querySelector('[name=description]').focus({preventScroll:true});editor.scrollIntoView?.({block:'nearest'});
  editor.querySelector('form').onsubmit=async event=>{
   event.preventDefault();if(busy)return;
   const payload={...draft,...values()};busy=true;modal.querySelectorAll('button,input,select,textarea').forEach(el=>el.disabled=true);
   try{await saveComment(payload);changed=true;resetEditor();message.textContent='Comentario guardado correctamente.';draw();}
   catch(error){const target=$('[data-lot-doc-error]');if(target)target.textContent=error.message||'No se pudo guardar el comentario.';}
   finally{busy=false;modal.querySelectorAll('button,input,select,textarea').forEach(el=>el.disabled=false);draw();}
  };
 };
 const click=event=>{
  const button=event.target.closest('button');if(!button||busy)return;
  if(button.hasAttribute('data-lot-doc-close')){if(discard())modal.close();}
  if(button.hasAttribute('data-lot-doc-cancel')){if(discard()){resetEditor();search.focus();}}
  if(button.dataset.lotDocAdd)edit(button.dataset.lotDocAdd);
  if(button.dataset.lotDocEdit){const o=(db.observaciones||[]).find(o=>o.id===button.dataset.lotDocEdit);if(o)edit(o.documentId,o.id);}
  if(button.dataset.lotDocSort){direction=sort===button.dataset.lotDocSort?-direction:1;sort=button.dataset.lotDocSort;draw();}
  if(button.hasAttribute('data-lot-doc-prev')){page--;draw();}
  if(button.hasAttribute('data-lot-doc-next')){page++;draw();}
 };
 const cancel=event=>{if(busy||!discard())event.preventDefault();};
 search.oninput=()=>{page=0;draw();};$('[data-lot-doc-size]').onchange=event=>{size=+event.target.value;page=0;draw();};
 modal.addEventListener('click',click);modal.addEventListener('cancel',cancel);
 modal.addEventListener('close',()=>{modal.removeEventListener('click',click);modal.removeEventListener('cancel',cancel);modal.classList.remove('lot-documents-dialog');if(previousLabel===null)modal.removeAttribute('aria-label');else modal.setAttribute('aria-label',previousLabel);if(changed)onChanged();if(origin?.isConnected)origin.focus({preventScroll:true});},{once:true});
 draw();modal.showModal();search.focus({preventScroll:true});
}
