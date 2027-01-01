import {bindManualFilters} from './manual-filters.js?filtros-titulo-20270101';
import {initialFilters} from './filter-session.js?filtros-20261231';
import {compareCac} from './cac-order.js';
import {currentVerification,isLotReconciled} from './lot-verification.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const integer=new Intl.NumberFormat('es-PY');
const number=v=>v===null?'No evaluable':integer.format(v);
const civil=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):'Sin fecha documentada';
const timestamp=v=>Number.isFinite(v?.seconds)&&Number.isFinite(new Date(v.seconds*1000).getTime())?v.seconds*1000+(v.nanoseconds||0)/1e6:null;
export const trackingDate=ms=>ms===null?'Sin verificación':new Intl.DateTimeFormat('es-PY',{timeZone:'America/Asuncion',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(ms));
const badge=s=>`<span class="rt-state rt-${({Conciliada:'done',Registrada:'registered',Pendiente:'pending',Anulada:'annulled'})[s]}">${esc(s)}</span>`;
const sum=rows=>rows.some(r=>r.documents===null)?null:rows.reduce((n,r)=>n+r.documents,0);

const periodKey=r=>JSON.stringify([r.gerenciaId,String(r.year),String(r.month),String(r.half)]);
export function periodVerificationState(rows){
 const active=rows.filter(r=>r.state!=='Anulada');
 if(!active.length)return {label:'No aplica',tone:'neutral'};
 if(!active.some(r=>r.reconciled>0))return {label:'Sin verificación',tone:'red'};
 if(active.every(r=>r.lots>0&&r.reconciled===r.lots&&r.documents!==null))return {label:'Verificación completa',tone:'green'};
 return {label:'Verificado parcialmente',tone:'yellow'};
}
const periodBadge=status=>`<span class="rt-period-status rt-status-${status.tone}" title="Estado de las remisiones vigentes del período y CAC seleccionados; independiente del filtro Estado">${status.label}</span>`;

export function trackingModel(db,filter={}){
 const gerencias=new Map((db.gerencias||[]).map(g=>[g.id,g]));
 const cacs=new Map((db.cacs||[]).filter(c=>gerencias.has(c.gerenciaId)).map(c=>[c.id,c]));
 const controls=new Map((db.remisionControls||[]).map(c=>[c.id,c]));
 const lotsByRem=new Map(),reviews=new Map();
 for(const lot of db.lotes||[]){if(lot.deletion)continue;if(!lotsByRem.has(lot.remisionId))lotsByRem.set(lot.remisionId,[]);lotsByRem.get(lot.remisionId).push(lot);}
 for(const v of db.lotVerifications||[]){if(!reviews.has(v.lotId))reviews.set(v.lotId,[]);reviews.get(v.lotId).push(v);}
 const rows=[],scopeRows=[];
 for(const rem of db.remisiones||[]){
  const cac=cacs.get(rem.cacId);if(!cac)continue;
  if(filter.gerencia&&cac.gerenciaId!==filter.gerencia||filter.cac&&cac.id!==filter.cac||filter.year&&String(rem.year)!==String(filter.year)||filter.month&&String(rem.month)!==String(filter.month)||filter.half&&String(rem.half)!==String(filter.half))continue;
  if(rem.annulment&&filter.state!=='Anulada')continue;
  const lots=lotsByRem.get(rem.id)||[];let verified=0,reconciled=0,documents=0,lastVerification=null;
  for(const lot of lots){
   if(!Number.isSafeInteger(lot.declared)||lot.declared<0)documents=null;else if(documents!==null)documents+=lot.declared;
   const history=reviews.get(lot.id)||[],review=currentVerification(history,lot,controls.get(rem.id),!!rem.annulment,db);
   if(review&&timestamp(review.at)!==null&&Number.isSafeInteger(review.registered)&&review.registered>=0)verified++;
   if(isLotReconciled(db,lot))reconciled++;
   // Last performed verification remains visible even when a later change invalidates its freshness.
   for(const v of history){const at=timestamp(v.at);if(at!==null&&(lastVerification===null||at>lastVerification))lastVerification=at;}
  }
  const state=rem.annulment?'Anulada':lots.length>0&&reconciled===lots.length?'Conciliada':rem.receivedOn?'Registrada':'Pendiente';
  const row={id:rem.id,cacId:cac.id,cac:cac.name,gerenciaId:cac.gerenciaId,gerencia:gerencias.get(cac.gerenciaId).name,year:rem.year,month:rem.month,half:rem.half,expediente:rem.expediente||'Sin expediente',receivedOn:rem.receivedOn||'',remittedOn:rem.remittedOn||'',lots:lots.length,verified,reconciled,documents,state,lastVerification};
  scopeRows.push(row);
  if(!filter.state||state===filter.state)rows.push(row);
 }
 const groupMap=new Map();
 for(const row of rows){const key=JSON.stringify([row.gerenciaId,row.year,row.month,row.half,row.expediente,row.receivedOn,row.remittedOn]);if(!groupMap.has(key))groupMap.set(key,{...row,key,rows:[]});groupMap.get(key).rows.push(row);}
 const groups=[...groupMap.values()].sort((a,b)=>a.gerencia.localeCompare(b.gerencia,'es')||b.year-a.year||b.month-a.month||b.half-a.half||a.expediente.localeCompare(b.expediente,'es')||a.receivedOn.localeCompare(b.receivedOn));
 for(const g of groups){g.rows.sort((a,b)=>compareCac(a.cac,b.cac));g.documents=sum(g.rows);g.totalLots=g.rows.reduce((n,r)=>n+r.lots,0);g.totalVerified=g.rows.reduce((n,r)=>n+r.verified,0);g.totalReconciled=g.rows.reduce((n,r)=>n+r.reconciled,0);}
 const periodRows=new Map();
 for(const row of scopeRows){const key=periodKey(row);if(!periodRows.has(key))periodRows.set(key,[]);periodRows.get(key).push(row);}
 const periodStates=new Map([...periodRows].map(([key,rows])=>[key,periodVerificationState(filter.state==='Anulada'?[]:rows)]));
 return {groups,rows,periodStates,remissions:rows.length,cacs:new Set(rows.map(r=>r.cacId)).size,documents:sum(rows)};
}

export function managementSummary(rows){
 return {years:[...new Set(rows.map(r=>String(r.year||'Sin año documentado')))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true})),cacs:new Set(rows.map(r=>r.cacId)).size,documents:sum(rows)};
}
const managementHeading=g=>{
 const rows=[...g.periods.values()].flatMap(p=>p.batches.flatMap(b=>b.rows)),totals=managementSummary(rows);
 return `<h2 class="rt-management-heading"><span class="rt-management-name">${esc(g.name)}</span><span class="rt-management-totals" aria-label="Resumen de gerencia según filtros aplicados"><span data-rt-years>${totals.years.length===1?'Año':'Años'}: <strong>${esc(totals.years.join(', '))}</strong></span><span data-rt-cacs>CAC: <strong>${number(totals.cacs)}</strong></span><span data-rt-documents>Documentos: <strong>${number(totals.documents)}</strong></span></span></h2>`;
};

export function trackingPanel(db,filter={}){
 const m=trackingModel(db,filter);
 const option=(value,label,selected)=>`<option value="${esc(value)}" ${String(selected??'')===String(value)?'selected':''}>${esc(label)}</option>`;
 const select=(key,label,items,all)=>`<label>${label}<select data-rt-filter="${key}">${option('',all,filter[key])}${items.map(([id,name])=>option(id,name,filter[key])).join('')}</select></label>`;
 const years=[...new Set([new Date().getFullYear(),...db.remisiones.map(r=>r.year)])].sort((a,b)=>b-a);
 const cacOptions=db.cacs.filter(c=>(!filter.gerencia||c.gerenciaId===filter.gerencia)&&db.gerencias.some(g=>g.id===c.gerenciaId)).sort((a,b)=>compareCac(a,b));
 const renderBatch=g=>`<section class="rt-batch"><dl class="rt-remission"><div><dt>Remisión</dt><dd>${esc(months[g.month-1]||'Mes no informado')} ${esc(g.year)}</dd></div><div><dt>Quincena</dt><dd>${g.half===1?'Primera':g.half===2?'Segunda':'Sin informar'}</dd></div><div><dt>N.º de expediente</dt><dd>${esc(g.expediente)}</dd></div><div><dt>Fecha de recepción</dt><dd>${civil(g.receivedOn)}</dd></div></dl>
 <div class="rt-table-wrap" tabindex="0" role="region" aria-label="Seguimiento de CAC de ${esc(g.gerencia)}"><table class="rt-table"><caption class="rt-sr-only">${esc(g.gerencia)} · ${esc(g.expediente)}</caption><thead><tr><th scope="col">CAC</th><th scope="col">Lotes verificados</th><th scope="col">Lotes conciliados</th><th scope="col">Total de documentos</th><th scope="col">Estado</th><th scope="col">Última vista</th></tr></thead><tbody>${g.rows.map(r=>`<tr><th scope="row">${esc(r.cac)}</th><td>${r.verified} <span class="rt-muted">de ${r.lots}</span></td><td>${r.reconciled} <span class="rt-muted">de ${r.lots}</span></td><td>${number(r.documents)}</td><td>${badge(r.state)}</td><td>${trackingDate(r.lastVerification)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total del grupo</th><td>${g.totalVerified} de ${g.totalLots}</td><td>${g.totalReconciled} de ${g.totalLots}</td><td>${number(g.documents)}</td><td colspan="2">${g.rows.length} remisiones</td></tr></tfoot></table></div></section>`;
 const managements=new Map();
 for(const g of m.groups){
  if(!managements.has(g.gerenciaId))managements.set(g.gerenciaId,{id:g.gerenciaId,name:g.gerencia,periods:new Map()});
  const periods=managements.get(g.gerenciaId).periods,key=JSON.stringify([g.year,g.month,g.half]);
  if(!periods.has(key))periods.set(key,{year:g.year,month:g.month,half:g.half,batches:[]});
  periods.get(key).batches.push(g);
 }
 const results=[...managements.values()].map(g=>`<section class="panel rt-group">${managementHeading(g)}${[...g.periods.values()].map(p=>`<details class="rt-period"><summary><span>${esc(months[p.month-1]||'Mes no informado')} ${esc(p.year)} · ${p.half===1?'Primera quincena':p.half===2?'Segunda quincena':'Quincena sin informar'}</span><span class="rt-period-count">${p.batches.reduce((n,b)=>n+b.rows.length,0)} remisiones</span>${periodBadge(m.periodStates.get(periodKey({...p,gerenciaId:g.id}))||periodVerificationState([]))}</summary><div class="rt-period-body">${p.batches.map(renderBatch).join('')}</div></details>`).join('')}</section>`).join('');
 return `<section class="panel rt-filters" aria-label="Filtros del seguimiento">${select('gerencia','Gerencia',db.gerencias.map(g=>[g.id,g.name]),'Todas las gerencias autorizadas')}${select('cac','CAC',cacOptions.map(c=>[c.id,c.name]),'Todos los CAC')}${select('year','Año',years.map(y=>[y,y]),'Todos los años')}${select('month','Mes',months.map((m,i)=>[i+1,m]),'Todos los meses')}${select('half','Quincena',[[1,'Primera quincena'],[2,'Segunda quincena']],'Ambas quincenas')}${select('state','Estado',[['Pendiente','Pendiente'],['Registrada','Registrada'],['Conciliada','Conciliada'],['Anulada','Anulada']],'Todos los estados vigentes')}<div class="rt-filter-actions"><button class="secondary" type="button" data-rt-clear>Limpiar filtros</button></div></section>
 <div class="rt-summary" role="status" aria-live="polite"><span class="rt-summary-title">Total de documentos</span><span>Año: <strong>${esc(filter.year||'Todos')}</strong></span><span>Mes: <strong>${esc(months[Number(filter.month)-1]||'Todos')}</strong></span><span>CAC: <strong>${number(m.cacs)}</strong></span><span>Remisiones: <strong>${number(m.remissions)}</strong></span><span>Documentos: <strong>${number(m.documents)}</strong></span></div>
 <div class="rt-results">${m.groups.length?results:'<section class="panel rt-empty"><h2>Sin remisiones para estos filtros</h2><p>Cambie el período, la gerencia o el estado para consultar otros registros.</p></section>'}</div>
 <p class="rt-note">El semáforo resume las remisiones vigentes de los CAC seleccionados, sin excluir pendientes por el filtro Estado. Documentos: suma de cantidades declaradas de los lotes vigentes. Lotes verificados: verificaciones vigentes, con o sin observaciones. Última vista: fecha de la última verificación realizada, en horario de Paraguay.</p>`;
}
export function bindTracking({filter,onChange,cacs=[]}){bindManualFilters({root:document.querySelector('.rt-filters'),selector:'[data-rt-filter]',attribute:'rtFilter',filter,cacs,defaults:()=>({...initialFilters(),state:''}),onApply:onChange});}
