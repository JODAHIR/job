import {lotPermission} from './lot-catalog.js?v=cah-lotes-20261019';
import {compareCac} from './cac-order.js';
import {parseLotCSV,matrixLotCSV,validateLotCSV,lotCandidates,validQuantity,omittedQuantity,cacCode} from './lot-bulk-data.js?tipos-adicionales-20261211';

export function showBulkLotPanel({db,cloud,f,esc,load}, {host,onBack}={}){
 const modal=host||document.querySelector('#modal');
 const show=()=>{if(!host)modal.showModal();},leave=()=>{if(host)onBack?.();else modal.close();};
 const gerencias=db.gerencias.filter(g=>lotPermission(cloud.profile,g.id));
 if(!db.catalog||!gerencias.length){modal.innerHTML='<h2>Carga masiva no disponible</h2><p>Se requiere catálogo y permisos de registro en la gerencia.</p><button type="button">Cerrar</button>';modal.querySelector('button').onclick=leave;show();return;}
 const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
 modal.setAttribute('aria-label','Panel de creación masiva de lotes');
 modal.innerHTML=`<form id="bulk-lot-panel" novalidate><style>#bulk-lot-panel{width:100%;max-width:100%;min-width:0;box-sizing:border-box}#bulk-lot-panel *{box-sizing:border-box}#bulk-lot-panel .bulk-fields>*{min-width:0}#bulk-lot-panel input,#bulk-lot-panel select{max-width:100%}#bulk-lot-panel .table-scroll{max-width:100%;overflow-x:auto}#bulk-lot-panel .bulk-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:14px}#bulk-lot-panel .bulk-actions{display:flex;align-items:flex-end;flex-wrap:wrap;gap:12px;margin:16px 0}#bulk-lot-panel .bulk-actions label{min-width:0;max-width:100%;flex:1 1 180px}#bulk-lot-panel .bulk-actions button{width:auto;max-width:100%;white-space:normal;overflow-wrap:anywhere}#bulk-lot-panel input[type=file]{max-width:100%}#bulk-lot-panel details{border:1px solid #d7e3e9;padding:12px;border-radius:8px;margin:12px 0}#bulk-lot-panel summary{cursor:pointer;font-weight:600}#bulk-lot-panel table{width:100%;border-collapse:collapse}#bulk-lot-panel td,#bulk-lot-panel th{padding:10px;border-bottom:1px solid #e1eaef;text-align:left}#bulk-lot-panel .bulk-number{width:110px}#bulk-lot-panel .bulk-footer{position:static;background:var(--panel,#fff);padding:12px 0;border-top:1px solid #d7e3e9;z-index:2}#bulk-lot-panel .bulk-progress{padding:16px;margin:16px 0;border:1px solid #c9dfe2;border-radius:10px;background:#f2f9f9}#bulk-lot-panel progress{display:block;width:100%;height:22px;accent-color:#00838a;margin:10px 0}#bulk-lot-panel .bulk-back{display:inline-flex;justify-content:center;align-items:center;min-height:42px;padding:10px 18px;border:1px solid #087f83;border-radius:8px;background:#eaf6f6;color:#075b60;font-weight:600;cursor:pointer}#bulk-lot-panel .bulk-back:hover:not(:disabled){background:#d5eded}#bulk-lot-panel .bulk-back:focus-visible{outline:3px solid #55b8c0;outline-offset:3px}#bulk-lot-panel .bulk-back:disabled{opacity:.5;cursor:not-allowed}#bulk-lot-panel .bulk-completion{margin:18px 0;padding:18px;border:1px solid #75b891;border-left-width:5px;border-radius:10px;background:#edf8f0;color:#175632;overflow-wrap:anywhere}#bulk-lot-panel .bulk-completion[data-state=warning]{background:#fff8df;border-color:#d3a52b;color:#684d00}#bulk-lot-panel .bulk-completion h3{margin:0 0 8px;color:inherit}#bulk-lot-panel .bulk-completion p{margin:6px 0;color:inherit}#bulk-lot-panel [hidden]{display:none!important}@media(max-width:600px){#bulk-lot-panel{width:100%}#bulk-lot-panel .bulk-number{width:85px}#bulk-lot-panel .bulk-actions>*{flex:1 1 100%}#bulk-lot-panel .bulk-fields{grid-template-columns:1fr}}#bulk-lot-panel .bulk-file-button{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:10px 16px;border:1px solid #087f83;border-radius:8px;background:#eaf6f6;color:#075b60;font-weight:600;cursor:pointer}#bulk-lot-panel .bulk-file-button:hover:not(:disabled){background:#d5eded}#bulk-lot-panel .bulk-file-button:focus-visible{outline:3px solid #55b8c0;outline-offset:3px}#bulk-lot-panel .bulk-file-button:disabled{opacity:.5;cursor:not-allowed}#bulk-lot-panel .bulk-csv-heading{position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:14px;background:var(--panel,#fff);border:1px solid #d7e3e9;border-radius:8px}#bulk-lot-panel .bulk-csv-heading h3{margin:0}#bulk-lot-panel .bulk-csv-heading p{margin:8px 0 0}#bulk-lot-panel .bulk-csv-dialog{width:min(440px,calc(100vw - 32px));max-width:calc(100vw - 32px);padding:24px;border:1px solid #c9dfe2;border-radius:12px;color:#173d4c;background:#fff}#bulk-lot-panel .bulk-csv-dialog::backdrop{background:rgba(16,42,60,.4)}#bulk-lot-panel .bulk-csv-dialog h3{margin-top:0}</style>
 <h2>Panel de creación masiva de lotes</h2>
 <p>Seleccione el período, los CAC y las cantidades. Los lotes existentes se conservan.</p>
 <div class="bulk-fields"><label>Gerencia<select name="zone"><option value="">Todas las gerencias autorizadas</option>${gerencias.map(g=>`<option value="${esc(g.id)}" ${g.id===f.gerencia?'selected':''}>${esc(g.name)}</option>`).join('')}</select></label><label>Año<input name="year" type="number" min="2000" max="2100" value="${Number(f.year)||new Date().getFullYear()}"></label><label>Mes<select name="month">${months.map((m,i)=>`<option value="${i+1}" ${i+1==f.month?'selected':''}>${m}</option>`).join('')}</select></label><label>Quincena<select name="half"><option value="1">Primera</option><option value="2" ${f.half==2?'selected':''}>Segunda</option></select></label></div>
 <div class="bulk-actions"><button type="button" class="secondary bulk-file-button" data-template>Descargar plantilla CSV</button><label>Importar CSV<input type="file" data-file accept=".csv,text/csv"></label><button type="button" class="secondary bulk-file-button" data-export>Exportar seleccionados</button></div>
 <small>CSV: una fila por CAC y una columna por tipo documental. Complete cantidades mayores que cero. Las celdas vacías o con 0 no generan lotes. Un período por carga. También se admite el formato anterior. Máximo: 1.000 filas / 1 MB.</small>
 <dialog data-csv-progress class="bulk-csv-dialog" aria-labelledby="bulk-csv-progress-title" aria-describedby="bulk-csv-progress-text"><h3 id="bulk-csv-progress-title">Verificando lotes del archivo…</h3><p id="bulk-csv-progress-text" role="status">Estamos revisando los CAC, los tipos documentales y las cantidades. Espere un momento.</p><progress aria-label="Verificación del CSV en curso"></progress></dialog><section data-csv hidden><div class="bulk-csv-heading"><div><h3>Revisión del CSV</h3><p data-csv-count role="status"></p></div><button type="button" data-use-csv class="primary" disabled>Aplicar cambios</button></div><div class="table-scroll"><table data-paged="true"><thead><tr><th>Fila</th><th>CAC</th><th>Tipo</th><th>Cantidad</th><th>Resultado</th></tr></thead><tbody data-csv-body></tbody></table></div><p>Reemplaza la selección del ámbito actual. Todavía no se guardarán lotes.</p></section>
 <div class="bulk-actions"><button type="button" data-all>Seleccionar disponibles</button><button type="button" data-required>Seleccionar obligatorios</button><button type="button" data-none>Quitar selección</button><label>Cantidad común<input type="number" data-common min="0" max="1000000" step="1"></label><button type="button" data-apply>Aplicar a seleccionados</button></div>
 <div data-matrix></div><p data-count role="status"></p><p data-error role="alert"></p>
 <section data-progress class="bulk-progress" hidden aria-label="Avance de creación de lotes"><strong data-progress-title>Guardando lotes</strong><progress data-progress-bar max="1" value="0" aria-label="Lotes procesados"></progress><p data-progress-count role="status" aria-live="polite" aria-atomic="true"></p><small data-progress-detail></small></section>
 <section data-preview hidden><h3>Resumen de creación</h3><div data-summary></div><p>Se crearán únicamente lotes nuevos. Los existentes no se modificarán.</p><button type="submit" class="primary" data-create>Confirmar y crear lotes</button></section>
 <section data-completion class="bulk-completion" hidden role="status" aria-live="polite" aria-atomic="true" tabindex="-1"><h3 data-completion-title></h3><p data-completion-summary></p><p data-completion-next></p></section>
 <section data-results hidden><h3>Resultado por lote</h3><div data-results-body role="status"></div></section>
 <div class="bulk-actions bulk-footer"><button type="button" class="primary" data-review>Revisar creación</button><button type="button" class="secondary bulk-back" data-close>${host?'← Volver a lotes':'Cerrar'}</button></div></form>`;
 const form=modal.querySelector('form'),q=s=>form.querySelector(s),field=n=>form.elements.namedItem(n);
 let candidates=[],choices=new Map(),csvRows=[],plan=null,busy=false,verifying=false,touched=false,readEpoch=0;
 const completed=new Set(),outcomes=new Map();
 const isDirty=()=>[...choices.values()].some(c=>!omittedQuantity(c.qty));
 const beforeUnload=e=>{if(busy||verifying||isDirty()){e.preventDefault();e.returnValue='';}};
 if(host)window.addEventListener('beforeunload',beforeUnload);
 const period=()=>({year:Number(field('year').value),month:Number(field('month').value),half:Number(field('half').value)});
 const token=item=>JSON.stringify([period(),item.key]);
 const canUse=item=>!item.reason&&!completed.has(token(item));
 const invalidate=()=>{if(!busy){q('[data-progress]').hidden=true;q('[data-completion]').hidden=true;}plan=null;q('[data-preview]').hidden=true;q('[data-error]').textContent='';};
 const selected=()=>candidates.filter(item=>canUse(item)&&choices.get(item.key)?.on);
 const count=()=>{const items=selected().filter(i=>!omittedQuantity(choices.get(i.key)?.qty));q('[data-count]').textContent=`${items.length} lotes a generar · ${new Set(items.map(i=>i.cac.id)).size} CAC · ${selected().length-items.length} omitidos por cantidad 0 o vacía`;q('[data-review]').disabled=!items.length;};
 const download=(name,text)=>{const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;form.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};

 function draw(){
  const groups=new Map();for(const item of candidates){if(!groups.has(item.cac.id))groups.set(item.cac.id,[]);groups.get(item.cac.id).push(item);}
  q('[data-matrix]').innerHTML=[...groups.values()].map(items=>{const c=items[0].cac,available=items.filter(canUse).length;return `<details><summary>${esc(c.name)} · ${available} lotes disponibles</summary><p>${esc(gerencias.find(g=>g.id===c.gerenciaId)?.name)} · ${items[0].remision?'Expediente: '+esc(items[0].remision.expediente||'Sin expediente'):'Sin remisión registrada'}</p><div class="table-scroll"><table data-paged="true"><thead><tr><th>Seleccionar</th><th>Tipo documental</th><th>Cantidad declarada</th><th>Estado</th></tr></thead><tbody>${items.map(item=>{const choice=choices.get(item.key)||{on:false,qty:''},allowed=canUse(item);return `<tr><td><input type="checkbox" data-choice="${esc(item.key)}" aria-label="Seleccionar ${esc(c.name)} ${esc(item.type.code)}" ${allowed&&choice.on?'checked':''} ${allowed?'':'disabled'}></td><td>${esc(item.type.code)} · ${esc(item.type.description)}<small>${item.type.required?'Obligatorio':'Opcional'}</small></td><td><input class="bulk-number" type="number" min="0" max="1000000" step="1" data-qty="${esc(item.key)}" aria-label="Cantidad ${esc(c.name)} ${esc(item.type.code)}" value="${esc(item.existing?.declared??choice.qty)}" ${allowed?'':'disabled'}></td><td>${esc(completed.has(token(item))?'Registrado / existente':item.reason||'Nuevo')}</td></tr>`;}).join('')}</tbody></table></div></details>`;}).join('')||'<p>No hay CAC activos o tipos documentales en este ámbito.</p>';count();
 }
 function prepare(){readEpoch++;invalidate();csvRows=[];q('[data-csv]').hidden=true;choices.clear();const p=period();if(!Number.isInteger(p.year)||p.year<2000||p.year>2100){candidates=[];draw();q('[data-error]').textContent='Ingrese un año entre 2000 y 2100.';return;}
  const allowed=new Set(gerencias.filter(g=>!field('zone').value||g.id===field('zone').value).map(g=>g.id));
  candidates=lotCandidates(db,db.cacs.filter(c=>c.active!==false&&allowed.has(c.gerenciaId)).sort(compareCac),p);draw();
 }
 for(const name of ['zone','year','month','half'])field(name).onchange=prepare;
 form.addEventListener('input',e=>{if(e.target.dataset.qty){choices.set(e.target.dataset.qty,{...choices.get(e.target.dataset.qty),qty:e.target.value});invalidate();count();}else if(e.target.name==='year'){readEpoch++;invalidate();csvRows=[];q('[data-csv]').hidden=true;}});
 form.addEventListener('change',e=>{if(e.target.dataset.choice){choices.set(e.target.dataset.choice,{...choices.get(e.target.dataset.choice),on:e.target.checked});invalidate();count();}});
 for(const [selector,choose] of [['[data-all]',()=>true],['[data-required]',i=>i.type.required],['[data-none]',()=>false]])q(selector).onclick=()=>{for(const item of candidates)if(canUse(item))choices.set(item.key,{...choices.get(item.key),on:choose(item)});invalidate();draw();};
 q('[data-apply]').onclick=()=>{const value=q('[data-common]').value;if(!validQuantity(value)){q('[data-error]').textContent='Ingrese una cantidad entera entre 0 y 1.000.000.';return;}for(const item of selected())choices.set(item.key,{on:true,qty:value});invalidate();draw();};
 q('[data-template]').onclick=()=>{const items=candidates.filter(canUse);if(!items.length){q('[data-error]').textContent='No hay lotes disponibles para preparar la plantilla.';return;}download('plantilla-lotes.csv',matrixLotCSV(items,gerencias,period()));};
 q('[data-export]').onclick=()=>{if(!selected().length){q('[data-error]').textContent='Seleccione los lotes para exportar.';return;}download('lotes-seleccionados.csv',matrixLotCSV(selected(),gerencias,period(),item=>choices.get(item.key)?.qty??''));};
 const csvProgress=q('[data-csv-progress]');
 csvProgress.addEventListener('cancel',e=>{if(verifying)e.preventDefault();});
 const closeCSVProgress=()=>{if(csvProgress.open)csvProgress.close();};
 q('[data-file]').onchange=async e=>{
  const file=e.target.files?.[0];if(!file||busy||verifying)return;
  const epoch=++readEpoch;csvRows=[];q('[data-csv]').hidden=true;invalidate();
  const controls=[...form.elements].map(el=>[el,el.disabled]);
  verifying=true;form.setAttribute('aria-busy','true');controls.forEach(([el])=>el.disabled=true);
  let valid=0;
  try{
   csvProgress.showModal();
   // Let the browser paint the modal before parsing and building the review.
   await new Promise(resolve=>setTimeout(resolve,0));
   if(file.size>1000000)throw Error('El CSV supera el máximo de 1 MB.');
   const text=await file.text();if(epoch!==readEpoch)return;
   csvRows=validateLotCSV(parseLotCSV(text),candidates.map(i=>completed.has(token(i))?{...i,reason:'Lote ya registrado'}:i),gerencias,period());
   q('[data-csv-body]').innerHTML=csvRows.map(r=>`<tr><td>${r.line}</td><td>${esc(r.cac)}</td><td>${esc(r.tipo)}</td><td>${esc(r.cantidad)}</td><td>${esc(r.errors.join(' · ')||'Válida')}</td></tr>`).join('');
   valid=csvRows.filter(r=>!r.errors.length).length;
   q('[data-csv-count]').textContent=`Verificación finalizada: ${valid} cantidades válidas · ${csvRows.length-valid} excluidas. Cantidades 0 o vacías omitidas.`;
   q('[data-csv]').hidden=false;
  }catch(error){if(epoch===readEpoch)q('[data-error]').textContent=error.message;}
  finally{
   closeCSVProgress();verifying=false;form.setAttribute('aria-busy','false');
   controls.forEach(([el,disabled])=>el.disabled=disabled);q('[data-use-csv]').disabled=!valid;e.target.value='';
   if(epoch===readEpoch&&valid){q('[data-use-csv]').focus({preventScroll:true});q('[data-csv]').scrollIntoView?.({block:'start',behavior:'smooth'});}
  }
 };
 q('[data-use-csv]').onclick=()=>{
  if(busy||verifying||!csvRows.some(r=>!r.errors.length))return;
  choices.clear();for(const r of csvRows)if(!r.errors.length)choices.set(r.item.key,{on:true,qty:r.cantidad});
  invalidate();draw();q('[data-csv]').hidden=true;q('[data-review]').onclick();
  q('[data-preview]').scrollIntoView?.({block:'start',behavior:'smooth'});
 };
 q('[data-review]').onclick=()=>{const items=selected().filter(i=>!omittedQuantity(choices.get(i.key)?.qty));if(!items.length){q('[data-error]').textContent='No hay lotes para generar: ingrese al menos una cantidad mayor que cero.';return;}if(items.some(i=>!validQuantity(choices.get(i.key)?.qty))){q('[data-error]').textContent='Use cantidades enteras entre 1 y 1.000.000. Los valores 0 o vacíos se omiten.';return;}for(const item of selected())if(omittedQuantity(choices.get(item.key)?.qty))choices.delete(item.key);draw();plan={period:period(),catalogRevision:db.catalog.revision,items:items.map(i=>({...i,declared:Number(choices.get(i.key).qty)}))};const counts=new Map();for(const i of plan.items){const row=counts.get(i.cac.id)||{cac:i.cac.name,n:0,quantity:0};row.n++;row.quantity+=i.declared;counts.set(i.cac.id,row);}q('[data-summary]').innerHTML=`<p>${plan.period.year}/${plan.period.month} · ${plan.period.half}ª quincena · ${items.length} lotes nuevos</p><ul>${[...counts.values()].map(c=>`<li>${esc(c.cac)} · ${c.n} lotes · ${c.quantity} documentos declarados</li>`).join('')}</ul>`;q('[data-error]').textContent='';q('[data-preview]').hidden=false;q('[data-create]').focus();};
 function showResults(){q('[data-results]').hidden=false;q('[data-results-body]').innerHTML=`<ul>${[...outcomes.values()].map(r=>`<li>${esc(r.cac)} · ${esc(r.type)}: ${esc(r.message)}</li>`).join('')}</ul>`;}
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||verifying||!plan)return;const execution=plan;q('[data-completion]').hidden=true;busy=true;form.setAttribute('aria-busy','true');touched=true;readEpoch++;const disabled=[...form.elements].map(el=>[el,el.disabled]);disabled.forEach(([el])=>el.disabled=true);q('[data-error]').textContent='';
  const attempt=new Map(),total=execution.items.length;
  const paintProgress=()=>{const values=[...attempt.values()],created=values.filter(r=>r.status==='created').length,existing=values.filter(r=>r.status==='existing').length,failed=values.length-created-existing;
   q('[data-progress-bar]').max=total;q('[data-progress-bar]').value=values.length;
   q('[data-progress-count]').textContent=`${values.length} de ${total} lotes procesados · ${Math.floor(values.length/total*100)} %`;
   q('[data-progress-detail]').textContent=`${created} creados · ${existing} existentes · ${failed} requieren reintento`;
  };
  const recordProgress=(item,result)=>{const key=token(item);if(attempt.has(key))return;attempt.set(key,result);const ok=['created','existing'].includes(result.status);if(ok){completed.add(key);choices.delete(item.key);}outcomes.set(key,{cac:item.cac.name,type:item.type.code,message:result.status==='created'?'Creado':result.status==='existing'?'Existente; no modificado':result.message||'Sin confirmación. Puede reintentar sin duplicar.'});paintProgress();};
  q('[data-progress]').hidden=false;q('[data-progress-title]').textContent='Guardando lotes';paintProgress();q('[data-progress]').scrollIntoView?.({block:'center',behavior:'smooth'});
  try{const groups=new Map();for(const item of execution.items){if(!groups.has(item.cac.gerenciaId))groups.set(item.cac.gerenciaId,[]);groups.get(item.cac.gerenciaId).push(item);}
   for(const [gerenciaId,items] of groups)for(let start=0;start<items.length;start+=200){const chunk=items.slice(start,start+200);let response;
    try{response=await cloud.call('generateLots',{gerenciaId,...execution.period,catalogRevision:execution.catalogRevision,items:chunk.map(i=>({cacId:i.cac.id,typeId:i.type.id,declared:i.declared}))},{onProgress:({index,result})=>{if(Number.isInteger(index)&&chunk[index]&&result)recordProgress(chunk[index],result);}});}
    catch(error){response={results:chunk.map(i=>({cacId:i.cac.id,typeId:i.type.id,status:'error',message:error.message}))};}
    for(const item of chunk){const result=response?.results?.find(r=>r.cacId===item.cac.id&&r.typeId===item.type.id)||{status:'error',message:'Sin confirmación. Puede reintentar sin duplicar.'};recordProgress(item,result);}showResults();
   }
  }catch(error){q('[data-error]').textContent=error.message;}
  finally{q('[data-progress-title]').textContent=attempt.size<total?'Carga interrumpida':selected().length?'Carga finalizada con incidencias':'Carga finalizada';paintProgress();showResults();busy=false;form.setAttribute('aria-busy','false');plan=null;disabled.forEach(([el,value])=>el.disabled=value);q('[data-preview]').hidden=true;draw();const remaining=selected().length;q('[data-error]').textContent='';
   const results=[...attempt.values()],created=results.filter(r=>r.status==='created').length,existing=results.filter(r=>r.status==='existing').length;
   const notice=q('[data-completion]');notice.dataset.state=remaining?'warning':'success';
   q('[data-completion-title]').textContent=remaining?'Carga finalizada con pendientes':'¡Carga completada correctamente!';
   q('[data-completion-summary]').textContent=`${created} lotes creados · ${existing} ya existentes · ${remaining} pendientes de reintento.`;
   q('[data-completion-next]').textContent=remaining?'Revise el resultado por lote y pulse Revisar creación para reintentar los pendientes.':'Puede volver a lotes para consultar los registros actualizados.';
   notice.hidden=false;notice.focus({preventScroll:true});notice.scrollIntoView?.({block:'center',behavior:'smooth'});}
 };
 const onCancel=e=>{if(busy||verifying)e.preventDefault();};
 if(!host){modal.addEventListener('cancel',onCancel);modal.addEventListener('close',()=>{readEpoch++;modal.removeEventListener('cancel',onCancel);modal.removeAttribute('aria-label');if(touched)load();},{once:true});}
 q('[data-close]').onclick=()=>{if(!busy&&!verifying)leave();};prepare();show();
 return {isDirty,isBusy:()=>busy||verifying,hasWrites:()=>touched,dispose:()=>{readEpoch++;closeCSVProgress();if(host)window.removeEventListener('beforeunload',beforeUnload);}};
}
