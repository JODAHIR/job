import {accordion} from './ui-accordion.js?filtros-titulo-20270101';
import {progressPlaceholder,bindResponsibleProgress} from './responsible-progress.js?filtros-titulo-20270101';
import {enhanceDashboard} from './dashboard-motion.js?dashboard-color-20261025';
import {verificationRankings} from './verification-rankings.js?dashboard-20261025';
import {dailyVerificationPanel} from './verification-progress.js?filtros-titulo-20270101';
import {deadlineProgress} from './presentation-status.js';
import {intelligenceDashboard,intelligenceFilters,asuncionDate} from './intelligence.js?dashboard-20261025';
import {indicatorDefinitions,indicatorValue,intelligenceReport} from './intelligence-report.js?dashboard-20261025';
import {escapeHTML as esc,bars,ring,lines} from './intelligence-charts.js?dashboard-20261025';
const number=value=>value===null||value===undefined?'No evaluable':new Intl.NumberFormat('es-PY',{maximumFractionDigits:1}).format(value);
const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const select=(key,label,rows,current,all='Todos')=>`<label>${esc(label)}<select data-filter="${key}">${all!==null?`<option value="">${esc(all)}</option>`:''}${rows.map(([v,n])=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
const table=(headers,rows)=>`<div class="table-scroll"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join(''):`<tr><td class="empty" colspan="${headers.length}">Sin registros para esta selección.</td></tr>`}</tbody></table></div>`;
const action=(entity,id,label)=>`<button class="link" data-intel-record="${esc(entity)}" data-id="${esc(id)}">${esc(label)}</button>`;
const disclosure=(title,body)=>`<details class="intel-disclosure"><summary>${esc(title)}</summary>${body}</details>`;
const filterSections=new Map();
export function bindDashboardFilterSections(root=document){
 root.querySelectorAll('[data-filter-section]').forEach(section=>{section.ontoggle=()=>filterSections.set(section.dataset.filterSection,section.open);});
}
export function dashboardFilters(db,f) {
 const today=asuncionDate(),years=[...new Set([+today.slice(0,4),+f.year,...db.remisiones.map(r=>r.year)])].filter(Boolean).sort((a,b)=>b-a);
 const group=(id,title,summary,fields)=>`<details class="filter-section" data-filter-section="${id}" ${filterSections.get(id)?'open':''}><summary><strong>${title}</strong><span>${esc(summary)}</span></summary><div class="filter-section-fields">${fields}</div></details>`;
 const dates=`${select('year','Año',years.map(y=>[y,y]),f.year,'Todos los años')}${select('month','Mes',months.map((m,i)=>[i+1,m]),f.month,'Todos los meses')}${select('half','Quincena',[[1,'Primera quincena'],[2,'Segunda quincena']],f.half,'Ambas quincenas')}${select('dateField','Filtrar fecha de',[['receivedOn','Recepción'],['closedOn','Cierre del control']],f.dateField||'receivedOn',null)}<label>Desde<input data-filter="from" type="date" value="${esc(f.from||'')}"></label><label>Hasta<input data-filter="to" type="date" value="${esc(f.to||'')}"></label>`;
 const scope=`${select('gerencia','Gerencia',db.gerencias.map(g=>[g.id,g.name]),f.gerencia,'Todas las gerencias autorizadas')}${select('cac','CAC / dependencia',db.cacs.filter(c=>!f.gerencia||c.gerenciaId===f.gerencia).map(c=>[c.id,c.name]),f.cac,'Todos los CAC autorizados')}`;
 const states=`${select('remission','Remisión',[['Registrada','Registrada'],['Pendiente','Sin registro (solo obligaciones documentadas)']],f.remission)}${select('control','Control',[['pending','Pendiente'],['closed','Finalizado'],['unknown','Sin evidencia de cierre']],f.control)}${select('observation','Observación',[['Pendiente','Pendiente'],['En proceso','En proceso'],['Regularizada','Regularizada']],f.observation)}`;
 const dateSummary=`${f.year||'Todos los años'} · ${months[+f.month-1]||'Todos los meses'} · ${+f.half===1?'Primera quincena':+f.half===2?'Segunda quincena':'Ambas quincenas'} · ${f.dateField==='closedOn'?'Cierre del control':'Recepción'}${f.from?' · Desde '+f.from:''}${f.to?' · Hasta '+f.to:''}`;
 const scopeSummary=`${db.gerencias.find(g=>g.id===f.gerencia)?.name||'Todas las gerencias autorizadas'} · ${db.cacs.find(c=>c.id===f.cac)?.name||'Todos los CAC autorizados'}`;
 const stateSummary=`Remisión: ${f.remission||'Todas'} · Control: ${{pending:'Pendiente',closed:'Finalizado',unknown:'Sin evidencia de cierre'}[f.control]||'Todos'} · Observación: ${f.observation||'Todas'}`;
 return `<section class="filters intel-filters intel-filter-groups" aria-label="Filtros de inteligencia documental">${group('dates','Fechas',dateSummary,dates)}${group('scope','Gerencia y CAC',scopeSummary,scope)}${group('states','Estados',stateSummary,states)}<div class="filter-reset"><button id="clear-filters" class="secondary">Limpiar filtros</button></div></section>`;
}
export function intelligencePanel(db,f,level='executive',role='') {
 if(role==='asistente')level='operational';
 let m;try{m=intelligenceDashboard(db,f);}catch(error){return `<section class="panel" role="alert"><h2>No se puede calcular esta selección</h2><p>${esc(error.message)}</p><p>Corrige el rango de fechas o actualiza los registros.</p></section>`;}
 const name=(collection,id)=>db[collection]?.find(r=>r.id===id)?.name||id;
 const pendingObs=m.observationRows.filter(o=>o.status!=='Regularizada').length;
 const regularObs=m.observations-pendingObs;
 const status=r=>r.state==='unknown'?'Sin evidencia de cierre':r.state==='closed'?'Finalizado':'Pendiente';
 const ranked=[...m.rankings].sort((a,b)=>b.declared-a.declared);
 const navigation=`<div class="intel-toolbar"><div class="intel-levels" role="group" aria-label="Nivel de análisis">${[['executive','Ejecutivo'],['management','Gerencial'],['operational','Operativo']].filter(([id])=>role!=='asistente'||id==='operational').map(([id,label])=>`<button data-intel-level="${id}" class="${level===id?'primary':'secondary'}" aria-pressed="${level===id}">${label}</button>`).join('')}</div><div class="intel-exports"><button class="secondary" data-intel-export="xlsx">Excel</button><button class="secondary" data-intel-export="pdf">PDF</button></div></div><p id="intel-feedback" role="status"></p>`;
 const controlTone=key=>key==='progress'?(m.progress===null?'#64748b':m.progress>=100?'#21824a':m.progress>0?'#facc15':'#bc3038'):key==='pendingObserved'?(m.pendingObserved>0?'#facc15':'#21824a'):key==='closedLots'?(m.closedLots===m.lots&&m.lots>0?'#21824a':m.closedLots>0?'#facc15':'#bc3038'):null;
 const cards=`<div class="intel-kpis">${indicatorDefinitions.map(([key,label,formula])=>`<article style="${controlTone(key)?`border-top:4px solid ${controlTone(key)}`:''}" class="intel-kpi ${key==='declared'?'intel-accent':''}"><span>${label}</span><strong style="${controlTone(key)?`color:${controlTone(key)==='#facc15'?'#806000':controlTone(key)}`:''}">${number(indicatorValue(m,key))}${key==='progress'&&m.progress!==null?' %':''}</strong>${indicatorValue(m,key)===null?'<small>Faltan datos para calcularlo. Consulte la fórmula y la evidencia requerida.</small>':''}<details><summary>Fórmula y detalle</summary>${indicatorValue(m,key)===null?'<p><strong>Faltan datos para calcular este indicador.</strong> No significa cero ni incumplimiento. Requiere evidencia de cierre de control o fechas y calendario, según la fórmula. La revisión vigente guardada acredita el cierre de la revisión; la regularización se evalúa por separado.</p>':''}<p>${esc(formula)}</p><button class="link" data-intel-indicator="${key}">Consultar registros →</button>${key==='regularizationDays'?`<small>${m.regularizationSample} observaciones con fechas y cobertura válidas.</small>`:''}</details></article>`).join('')}</div>`;
 const deadlines=m.heatmap.length?m.heatmap.map(r=>({...r,start:r.startOn||r.periodStartOn,kind:'Entrega',label:name('cacs',r.cacId)})):m.remissions.filter(r=>!m.durations.some(d=>d.id===r.id&&d.state==='closed')).map(r=>({...r,start:r.receivedOn,kind:'Control posterior a la recepción',label:name('cacs',r.cacId)+' · '+(r.expediente||r.id)}));
 const groupedDeadlines=new Map();
 for(const r of deadlines){const g=db.cacs.find(c=>c.id===r.cacId)?.gerenciaId||'unknown';if(!groupedDeadlines.has(g))groupedDeadlines.set(g,[]);groupedDeadlines.get(g).push(r);}
 const deadlineBars=`<section class="panel deadline-panel"><details><summary><strong>Tiempo restante ${m.heatmap.length?'para la entrega':'del plazo de control'}</strong></summary><p>${m.heatmap.length?'Vencimientos de entrega documentados.':'Se muestran los plazos de control posteriores a la recepción; no hay plazos de entrega documentados.'} Días calendario.</p>${[...groupedDeadlines].sort(([a],[b])=>String(name('gerencias',a)).localeCompare(String(name('gerencias',b)))).map(([g,rows])=>{
 const valid=rows.map(r=>deadlineProgress(r.start,r.dueOn,m.today)).filter(Boolean),expired=valid.filter(p=>p.days<0).length,today=valid.filter(p=>p.days===0).length;
 return `<details class="deadline-group"><summary><strong>${esc(name('gerencias',g)||'Sin gerencia')}</strong> · ${rows.length} plazos · ${expired} vencidos · ${today} vencen hoy · ${valid.length-expired-today} en plazo · ${rows.length-valid.length} sin fecha válida</summary>${rows.map(r=>{const p=deadlineProgress(r.start,r.dueOn,m.today);return `<article><strong>${esc(r.label)}</strong><span> · Vence: ${esc(r.dueOn||'Sin fecha')}</span><p>${!p?'Sin vencimiento válido':p.days<0?`Vencido hace ${-p.days} días`:p.days===0?'Vence hoy':`Quedan ${p.days} días`}</p>${p?.remaining!==null&&p?.remaining!==undefined?`<progress class="deadline-${p.tone}" max="100" value="${p.remaining}" aria-label="Tiempo restante de ${esc(r.label)}">${Math.round(p.remaining)} %</progress>`:'<small>No se calcula porcentaje sin fecha inicial y vencimiento válidos.</small>'}</article>`;}).join('')}</details>`;
 }).join('')||'<p>No hay plazos pendientes en la selección.</p>'}</details></section>`;
 const unreviewed=m.lotEvidence.filter(r=>!r.finished&&!r.invalid);
 const coverage=`<section class="panel"><details><summary><strong>Cobertura del control</strong></summary><span>${m.closedLots} ${m.closedLots===1?'lote con revisión finalizada':'lotes con revisión finalizada'}</span>${unreviewed.length?disclosure(`${unreviewed.length} ${unreviewed.length===1?'lote sin revisión vigente':'lotes sin revisión vigente'} · Consultar →`,table(['Lote','Acceso'],unreviewed.map(r=>{const lot=db.lotes.find(l=>l.id===r.id);return [esc(lot?.code||r.id),action('lotes',r.id,'Abrir lote →')];}))):'<span>0 lotes sin revisión vigente</span>'}${m.invalidLots.length?`<span>${m.invalidLots.length} lotes inconsistentes excluidos</span>`:''}</details></section>`;

 const charts=`<div class="intel-grid"><section class="panel"><h2>Observaciones y regularización</h2>${ring([{label:'Pendientes / en proceso',value:pendingObs},{label:'Regularizadas',value:regularObs}],'Distribución de observaciones',['#facc15','#21824a'])}${disclosure('Ver tabla y documentos',table(['Estado','Observaciones'],[['Pendientes / en proceso',pendingObs],['Regularizadas',regularObs]])+`<button class="link" data-intel-indicator="observations">Consultar observaciones →</button>`)}</section><section class="panel"><h2>Volumen por ${level==='executive'?'gerencia':'CAC'}</h2><p>Cantidades declaradas. Selecciona una barra para consultar el ámbito.</p>${bars(level==='executive'?m.gerencias:ranked,{label:'name',value:'declared',action:level==='executive'?'gerencia':'cac'})}</section><section class="panel"><h2>Conformidad con evidencia de cierre</h2>${m.conforming===null?'<p class="empty">Sin controles cerrados evaluables. No se infiere conformidad.</p>':ring([{label:'Sin observaciones en revisión vigente',value:m.conforming},{label:'Observados en controles cerrados',value:m.controlled-m.conforming}],'Conformidad en controles cerrados',['#21824a','#facc15'])}<p>Base: ${m.controlled} documentos revisados en lotes con revisión finalizada.</p></section><section class="panel"><h2>Evolución quincenal</h2><p>Serie contextual de seis quincenas hasta la selección, con el mismo ámbito y estados. Los ceros indican ausencia de registros, no cumplimiento.</p>${lines(m.evolution,'declared','Documentos declarados en seis quincenas')}${disclosure('Consultar períodos y tabla',table(['Período','Remisiones','Declarados','Observaciones','Regularizados'],m.evolution.map(r=>[`<button class="link" data-intel-period="${r.year}-${r.month}-${r.half}">${esc(r.label)}</button>`,r.remissions,r.declared,r.observations,r.regularized])))}</section></div>`;
 const rankTable=table(['Gerencia','CAC','Declarados','Observados','Documentos pendientes','Históricos'],ranked.map(r=>[esc(name('gerencias',r.gerenciaId)),`<button class="link" data-intel-cac="${esc(r.id)}">${esc(r.name)}</button>`,r.declared,r.observed,r.pendingDocuments,r.legacy]));
 const rankings=verificationRankings(db,m);
 const responsibleRank=`<section class="panel"><details><summary><strong>Ranking de responsables · documentos revisados</strong></summary><p>Ordenado por cantidad revisada en la última revisión vigente de cada lote; desempate por cantidad de lotes. Mide volumen de revisión, no calidad ni desempeño laboral. Las observaciones pendientes se muestran por separado.</p>${table(['Posición','Responsable','Documentos revisados','Lotes revisados','Documentos por regularizar'],rankings.responsible.map((r,i)=>[i+1,esc(r.name),r.reviewed,r.lots,r.pendingObservations]))}</details></section>`;
 const presentationRank=`<section class="panel"><details><summary><strong>Ranking de presentación · CAC</strong></summary><p>Ordenado por porcentaje presentado respecto de lo declarado, según las revisiones vigentes. La cantidad presentada se limita al total declarado por lote. Solo se asigna posición cuando todos los lotes del CAC tienen revisión; los demás quedan al final, sin evaluación. No mide puntualidad de entrega.</p>${table(['Posición','Gerencia','CAC','Declarados','Presentados comprobados','Cobertura de revisión','Presentación'],rankings.cacs.map((r,i)=>[r.rate===null?'Sin evaluar':i+1,esc(name('gerencias',r.gerenciaId)),esc(r.name),r.declared,r.presented,number(r.coverage)+' %',r.rate===null?'Revisión incompleta':`<span style="color:${r.rate>=100?'#21824a':r.rate>0?'#806000':'#bc3038'};font-weight:600">${number(r.rate)} % · ${r.rate>=100?'Completa':r.rate>0?'Parcial':'Sin presentación'}</span>`]))}</details></section>`;
 const alerts=`<section class="panel"><details><summary><strong>Centro de alertas</strong></summary><p>Próximo: hasta 2 días hábiles. Observación antigua: 10 o más días hábiles. Los registros históricos sin cierre requieren revisión; no se califican automáticamente como incumplidos.</p>${table(['Aviso','Registro','Evaluación'],m.alerts.map(a=>[esc(a.label),action(a.kind==='observation-old'?'observaciones':'remisiones',a.recordId,a.cacId?name('cacs',a.cacId):a.recordId),a.evaluable?'Evidencia disponible':'Revisar cierre histórico']))}${m.alerts.length?'':'<p>Sin alertas calculables con la evidencia disponible.</p>'}</details></section>`;
 const heatmap=m.heatmap.length?`<section class="panel"><h2>Mapa de cumplimiento de entrega</h2><p>El plazo de entrega se distingue del plazo de control posterior a la recepción.</p>${m.heatmap.length?table(['CAC','Período','Vencimiento de entrega','Situación'],m.heatmap.map(r=>[esc(name('cacs',r.cacId)),`${r.year}-${r.month} Q${r.half}`,esc(r.dueOn||'—'),`<span class="intel-status ${r.color}">${esc(r.state)}</span>`])):'<div class="intel-status gray">No evaluable: no hay obligaciones de entrega documentadas para esta selección.</div>'}</section>`:'';
 const operative=`<section class="panel"><h2>Seguimiento de remisiones</h2>${table(['CAC','Remisión / expediente','Recepción','Plazo de control','Cierre','Días hábiles','Estado'],m.remissions.map(r=>{const d=m.durations.find(d=>d.id===r.id);return [esc(name('cacs',r.cacId)),action('remisiones',r.id,r.expediente||r.id),esc(r.receivedOn||'—'),esc(r.dueOn||'—'),esc(d.closedOn||'Sin fecha documentada'),number(d.elapsed),status(d)];}))}</section><section class="panel"><h2>Documentos observados y regularizaciones</h2>${table(['Documento','Tipo','Observaciones','Estado','Detalle'],m.documentRows.filter(d=>m.observationRows.some(o=>o.documentId===d.id)||d.state==='Verificado con observación').map(d=>{const obs=m.observationRows.filter(o=>o.documentId===d.id);return [esc(d.number),esc(d.type),obs.length,obs.length&&obs.every(o=>o.status==='Regularizada')?'Regularizado':'Por regularizar',action('documentos',d.id,'Ver documento y observaciones →')];}))}</section>`;
 const pareto=`<section class="panel"><details><summary><strong>Pareto de observaciones</strong></summary><p>Se utiliza únicamente la clasificación registrada; las observaciones sin categoría se conservan como “Sin clasificar”.</p>${table(['Categoría','Cantidad','Acumulado'],m.pareto.map(r=>[esc(r.category),r.count,`${number(r.cumulative)} %`]))}${disclosure('Documentos con múltiples observaciones',table(['Documento','Observaciones'],m.documentRows.map(d=>({d,n:m.observationRows.filter(o=>o.documentId===d.id).length})).filter(r=>r.n>1).map(r=>[action('documentos',r.d.id,r.d.number),r.n])))}</details></section>`;
 const comparison=`<section class="panel"><details><summary><strong>Comparación con el período anterior</strong></summary><p>${esc(m.comparisonNote)}</p>${table(['Indicador','Anterior','Seleccionado','Variación'],[['Remisiones',m.previous.remissions.length,m.remissions.length,'No evaluable'],['Declarados',m.previous.declared,m.declared,'No evaluable'],['Observaciones',m.previous.observations,m.observations,'No evaluable']])}</details></section>`;
 return `${navigation}${progressPlaceholder(role)}${dailyVerificationPanel(db,f)}${deadlineBars}${coverage}${cards}${level==='operational'?operative:charts+`<section class="panel"><details><summary><strong>Ranking de CAC · volumen documental</strong></summary><p>Documentos pendientes = declarados menos cantidad revisada, limitada al total declarado de cada lote. Ordena cualquier columna para comparar.</p>${rankTable}</details></section>`}${level==='operational'?'':responsibleRank}${presentationRank}${level==='executive'?heatmap+(role==='technical'?comparison:''):level==='management'?pareto+heatmap:pareto}`;
}
export function bindIntelligence({db,f,render,setLevel,openRecord,cloud,mode}) {
 bindResponsibleProgress({db,cloud});
 accordion(document.querySelector("#daily-verification"),{key:"daily-verification",title:"Avance diario de la verificación documental",heading:true});
 document.querySelector('main > .content')?.classList.add('dashboard-color');
 enhanceDashboard();
 bindDashboardFilterSections();
 const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
 const day=$('[data-verification-day]');if(day)day.onchange=()=>{f.verificationDay=day.value;render();};
 all('[data-intel-level]').forEach(b=>b.onclick=()=>{setLevel(cloud?.profile?.role==='asistente'?'operational':b.dataset.intelLevel);render();});
 all('[data-intel-gerencia]').forEach(b=>b.onclick=()=>{f.gerencia=b.dataset.intelGerencia;f.cac='';setLevel(cloud?.profile?.role==='asistente'?'operational':'management');render();});
 all('[data-intel-cac]').forEach(b=>b.onclick=()=>{const c=db.cacs.find(c=>c.id===b.dataset.intelCac);if(!c)return;f.gerencia=c.gerenciaId;f.cac=c.id;setLevel('operational');render();});
 all('[data-intel-period]').forEach(b=>b.onclick=()=>{const [y,m,h]=b.dataset.intelPeriod.split('-');Object.assign(f,{year:+y,month:+m,half:h});render();});
 all('[data-intel-record]').forEach(b=>b.onclick=()=>openRecord(b.dataset.intelRecord,b.dataset.id));
 all('[data-intel-indicator]').forEach(b=>b.onclick=()=>{
  const model=intelligenceDashboard(db,f),key=b.dataset.intelIndicator;
  const definition=indicatorDefinitions.find(d=>d[0]===key),entity=definition[3];
  let rows=entity==='remisiones'?model.remissions:entity==='lotes'?model.lotEvidence:entity==='documentos'?model.documentRows:model.observationRows;
  if(key==='pendingControls')rows=rows.filter(r=>model.durations.some(d=>d.id===r.id&&d.state==='pending'));
  if(key==='closedLots'||key==='conforming')rows=rows.filter(r=>r.finished);
  if(['observed','regularized','pendingObserved'].includes(key))rows=rows.filter(d=>{
   const obs=model.observationRows.filter(o=>o.documentId===d.id),observed=obs.length||d.state==='Verificado con observación',regularized=obs.length&&obs.every(o=>o.status==='Regularizada');
   return observed&&(key==='observed'||(key==='regularized'?regularized:!regularized));
  });
  if(key==='regularizationDays')rows=rows.filter(o=>model.ages.some(a=>a.id===o.id&&a.status==='Regularizada'&&a.age!==null));
  const modal=$('#modal');modal.innerHTML=`<div class="intel-dialog"><h2>${esc(definition[1])}</h2><p>${esc(definition[2])}</p><p>${rows.length} registros relacionados</p>${table(['Registro','Detalle'],rows.map(r=>[esc(r.code||r.number||r.expediente||r.id),action(entity,r.id,'Consultar →')]))}<button id="intel-close" class="secondary">Cerrar</button></div>`;modal.showModal();
  modal.querySelector('#intel-close').onclick=()=>modal.close();modal.querySelectorAll('[data-intel-record]').forEach(button=>button.onclick=()=>{modal.close();openRecord(entity,button.dataset.id);});
 });
 all('[data-intel-export]').forEach(b=>b.onclick=async()=>{
  const format=b.dataset.intelExport,section='summary',filters=intelligenceFilters(f),uid=cloud?.auth.currentUser?.uid;
  const buttons=[...all('[data-intel-export]')];buttons.forEach(b=>b.disabled=true);
  const message=text=>{if($('#intel-feedback'))$('#intel-feedback').textContent=text;};
  try {
   message('Preparando informe con datos autorizados…');
   const fresh=mode==='cloud'?await cloud.load():db;
   if(mode==='cloud'&&(!uid||cloud.auth.currentUser?.uid!==uid||!cloud.profile?.active))throw Error('La sesión cambió. Inicia sesión nuevamente.');
   const report=intelligenceReport(fresh,filters,section,mode==='cloud'?'Firestore · datos autorizados':mode==='demo'?'DATOS FICTICIOS · demostración':'Registros locales');
   const exporters=await import('./exporters.bundle.js?verificados-20261024');
   if(mode==='cloud'&&(cloud.auth.currentUser?.uid!==uid||!cloud.profile?.active))throw Error('La sesión cambió.');
   const bytes=format==='xlsx'?await exporters.excelBytes(report):exporters.pdfBytes(report,{filters:f,user:db.users?.find(u=>u.id===cloud?.auth?.currentUser?.uid)?.description?.trim() || cloud?.profile?.description?.trim() || (mode==='demo'?'Usuario de demostración':'Descripción de usuario no registrada')});
   if(mode==='cloud'&&(cloud.auth.currentUser?.uid!==uid||!cloud.profile?.active))throw Error('La sesión cambió.');
   exporters.download(bytes,`CAH-inteligencia-${section}.${format}`,format==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/pdf');
   message('Informe generado.');
  }catch(error){message(error.message);}finally{buttons.forEach(b=>b.disabled=false);}
 });
}

// Preserve the existing controls and their values when grouping operational filters.
export function groupModuleFilters(root=document){
 root.querySelectorAll('section.filters:not(.intel-filter-groups)').forEach(panel=>{
  const labels=[...panel.querySelectorAll(':scope > label')];
  if(!labels.some(l=>l.querySelector('[data-filter]')))return;
  const groups=[['dates','Fechas',['year','month','half','from','to','dateField']],['scope','Gerencia y CAC',['gerencia','cac']],['states','Estados y tipo documental',[]]];
  panel.classList.add('intel-filter-groups');
  for(const [id,title,keys] of groups){
   const chosen=labels.filter(l=>{const key=l.querySelector('[data-filter]')?.dataset.filter;return id==='states'?!groups.slice(0,2).some(g=>g[2].includes(key)):keys.includes(key);});
   if(!chosen.length)continue;
   const details=document.createElement('details');details.className='filter-section';details.dataset.filterSection='module-'+id;details.open=filterSections.get('module-'+id)||false;
   const summary=document.createElement('summary'),strong=document.createElement('strong'),span=document.createElement('span');strong.textContent=title;
   span.textContent=chosen.map(l=>{const control=l.querySelector('select,input');return control?.selectedOptions?.[0]?.textContent||control?.value||'Sin filtro';}).join(' · ');
   summary.append(strong,span);const fields=document.createElement('div');fields.className='filter-section-fields';chosen.forEach(l=>fields.append(l));details.append(summary,fields);panel.append(details);
  }
  const reset=panel.querySelector('#clear-filters');if(reset){const holder=document.createElement('div');holder.className='filter-reset';holder.append(reset);panel.append(holder);}
 });
 bindDashboardFilterSections(root);
}

