import {showPdfPreview} from './pdf-preview.js';
import {canReadRemisionReport} from './remision-custody-domain.js?consulta-pdf-20261229';

export function reportContext(db,cloud,rows){
 if(!cloud?.spark)return null;
 const row=rows.find(r=>{
  const g=db.gerencias.find(g=>g.id===db.cacs.find(c=>c.id===r.cacId)?.gerenciaId);
  return !!g&&canReadRemisionReport(cloud.profile,cloud.auth?.currentUser,g,r);
 });
 if(!row)return null;
 return {remisionId:row.id,gerenciaId:db.cacs.find(c=>c.id===row.cacId).gerenciaId};
}
export function reportButton(db,cloud,rows,esc){
 const target=reportContext(db,cloud,rows);
 return target?`<button type="button" class="secondary remision-report" data-remision-report="${esc(target.remisionId)}" data-report-gerencia="${esc(target.gerenciaId)}" title="Generar informe PDF de la gerencia y quincena">Informe</button><button type="button" class="secondary remision-report" data-remision-report="${esc(target.remisionId)}" data-report-gerencia="${esc(target.gerenciaId)}" data-report-kind="faltantes" title="PDF de documentos pendientes o con observaciones abiertas, sin exigir conciliación completa">Informe de faltantes</button>`:'';
}
export function bindRemisionReports({db,cloud}){
 document.querySelectorAll('[data-remision-report]').forEach(button=>button.onclick=async()=>{
  if(button.disabled)return;
  const row=db.remisiones.find(r=>r.id===button.dataset.remisionReport);
  const target=row&&reportContext(db,cloud,[row]);
  const status=button.closest('.remision-period-group').querySelector('[data-report-status]');
  status.hidden=false;status.style.color="";
  if(!target||target.gerenciaId!==button.dataset.reportGerencia){status.textContent='No tiene permiso para generar el informe de esta gerencia.';return;}
  const missing=button.dataset.reportKind==='faltantes';
  button.disabled=true;status.textContent=missing?'Consultando documentos y observaciones pendientes…':'Comprobando la conciliación de todos los CAC de la gerencia…';
  try{
   const data=await cloud.call('readRemisionClosure',target);
   if(missing){
    if(!data.missingReport?.rows?.length){status.textContent='No hay documentos pendientes ni observaciones abiertas en esta gerencia y período.';return;}
    const {downloadMissingDocuments,missingDocumentsPdf}=await import('./faltantes.bundle.js?v=numeros-20261216');
    if(cloud.profile?.role==='consulta'){const name=data.management.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').replace(/\s+/g,'_');showPdfPreview(missingDocumentsPdf(data).output('blob'),`Documentos_faltantes_${name}_${data.period.year}-${String(data.period.month).padStart(2,'0')}_Q${data.period.half}.pdf`);}
    else downloadMissingDocuments(data);status.textContent='Informe de faltantes PDF generado. Puede imprimirlo desde su visor de PDF.';return;
   }
   if(!data.closure.eligible){status.style.color='#b91c1c';status.textContent='documentaciones con observaciones';return;}
   const {downloadClosure,closurePdf,closureFilename,logo}=await import('./providencia.bundle.js?enfasis-20261214');
   if(cloud.profile?.role==='consulta')showPdfPreview(closurePdf({...data,logo,now:new Date(),demo:false}).output('blob'),closureFilename(data));
   else downloadClosure(data);status.textContent='Informe PDF generado.';
  }catch(error){status.textContent='No se pudo generar el informe: '+error.message;}
  finally{button.disabled=false;}
 });
}



