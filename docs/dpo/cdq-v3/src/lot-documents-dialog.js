// Read-only view of documents already loaded within the user's authorized scope.
export function showLotDocuments({db,lotId,modal,esc,period}){
 const lot=db.lotes.find(row=>row.id===lotId&&!row.deletion);
 if(!lot||modal.open)return;
 const rem=db.remisiones.find(row=>row.id===lot.remisionId);
 const cac=db.cacs.find(row=>row.id===rem?.cacId);
 const rows=db.documentos.filter(row=>row.loteId===lot.id&&!row.deletion)
  .sort((a,b)=>String(a.number??'').localeCompare(String(b.number??''),'es',{numeric:true}));
 const catalogType=Object.values(db.catalog?.types||{}).find(t=>t.id===lot.typeId||t.code===lot.typeCode);
 const typeOf=row=>catalogType?.description||row.type||lot.typeCode||'Sin tipo documental';
 const origin=document.activeElement,previousLabel=modal.getAttribute('aria-label');
 modal.classList.add('lot-documents-dialog');
 modal.setAttribute('aria-label','Documentos individualizados del lote');
 modal.innerHTML=`<style>dialog.lot-documents-dialog{width:min(900px,calc(100vw - 32px));max-width:calc(100vw - 32px);max-height:85vh;padding:24px;box-sizing:border-box;overflow:auto} .lot-documents-dialog .lot-doc-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}.lot-documents-dialog h2{margin-top:0}.lot-documents-dialog .lot-doc-context{overflow-wrap:anywhere}.lot-documents-dialog .lot-doc-search{display:block;margin:16px 0}.lot-documents-dialog input{width:100%;box-sizing:border-box}.lot-documents-dialog .table-scroll{max-width:100%;overflow-x:auto}.lot-documents-dialog table{width:100%;border-collapse:collapse}.lot-documents-dialog th,.lot-documents-dialog td{text-align:left;padding:12px;border-bottom:1px solid #d7e3e9;overflow-wrap:anywhere}.lot-documents-dialog .lot-doc-footer{position:sticky;bottom:-24px;background:var(--panel,#fff);padding:16px 0;margin-top:12px;display:flex;justify-content:flex-end}@media(max-width:600px){dialog.lot-documents-dialog{padding:16px}.lot-documents-dialog th,.lot-documents-dialog td{padding:8px}.lot-documents-dialog .lot-doc-footer{bottom:-16px}}</style>
 <div class="lot-doc-heading"><h2>Documentos individualizados</h2><button type="button" class="secondary" data-lot-doc-close aria-label="Cerrar consulta de documentos">Cerrar</button></div>
 <p class="lot-doc-context"><strong>${esc(lot.code)}</strong><br>${esc(cac?.name||'CAC no disponible')}${rem?' · '+esc(period(rem)):''}</p>
 <label class="lot-doc-search">Buscar documento<input type="search" data-lot-doc-search placeholder="Número, tipo o estado…" autocomplete="off"></label>
 <p data-lot-doc-count role="status" aria-live="polite"></p>
 <div class="table-scroll"><table><thead><tr><th>Número de documento</th><th>Tipo documental</th><th>Estado del documento</th></tr></thead><tbody data-lot-doc-rows></tbody></table></div>
 <div class="lot-doc-footer"><button type="button" class="secondary" data-lot-doc-close>Cerrar</button></div>`;
 const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
 const search=modal.querySelector('[data-lot-doc-search]');
 const draw=()=>{
  const query=normalize(search.value.trim());
  const selected=rows.filter(row=>normalize([row.number,typeOf(row),row.state].join(' ')).includes(query));
  modal.querySelector('[data-lot-doc-count]').textContent=`${selected.length} de ${rows.length} documentos individualizados`;
  modal.querySelector('[data-lot-doc-rows]').innerHTML=selected.length?selected.map(row=>`<tr><td>${esc(row.number??'—')}</td><td>${esc(typeOf(row))}</td><td>${esc(row.state||'Sin estado')}</td></tr>`).join(''):`<tr><td colspan="3">${rows.length?'No hay documentos que coincidan con la búsqueda.':'Este lote no tiene documentos individualizados.'}</td></tr>`;
 };
 search.oninput=draw;
 modal.querySelectorAll('[data-lot-doc-close]').forEach(button=>button.onclick=()=>modal.close());
 modal.addEventListener('close',()=>{
  modal.classList.remove('lot-documents-dialog');
  if(previousLabel===null)modal.removeAttribute('aria-label');else modal.setAttribute('aria-label',previousLabel);
  if(origin?.isConnected)origin.focus({preventScroll:true});
 },{once:true});
 draw();modal.showModal();search.focus({preventScroll:true});
}
