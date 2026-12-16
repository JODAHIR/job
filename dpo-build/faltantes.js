import {jsPDF} from 'jspdf';
import autoTable from 'jspdf-autotable';
import {logo} from './providencia.js';

export function missingDocumentsPdf({missingReport,management,period,issuer,now=new Date(),demo=false}){
 if(!missingReport?.rows?.length)throw Error('No hay documentos individualizados pendientes para este período.');
 if(!issuer?.trim())throw Error('Falta la descripción del usuario que emite el informe.');
 const pdf=new jsPDF({unit:'mm',format:'a4'}),left=30,width=150;
 const month=new Intl.DateTimeFormat('es-PY',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(period.year,period.month-1,1)));
 const date=new Intl.DateTimeFormat('es-PY',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Asuncion'}).format(now);
 const half=period.half===1?'primera':'segunda',zone=management.name.replace(/^Gerencia\s+/i,'');
 const files=[...new Set(missingReport.rows.map(r=>r.expediente))].join(' / ');
 const header=()=>pdf.addImage(logo,'PNG',30,22,150,17.06);
 let y=49;header();
 const page=()=>{pdf.addPage();header();y=49;};
 function paragraph(text,{bold=false,italic=false,align='justify',size=10.5}={}){
  pdf.setFont('times',bold?(italic?'bolditalic':'bold'):'normal');pdf.setFontSize(size);
  const lines=pdf.splitTextToSize(text,width);
  for(let i=0;i<lines.length;i++){if(y>259)page();const line=lines[i],words=line.trim().split(/\s+/);
   if(align==='justify'&&i<lines.length-1&&words.length>1){const gap=(width-words.reduce((n,w)=>n+pdf.getTextWidth(w),0))/(words.length-1);let x=left;for(const word of words){pdf.text(word,x,y);x+=pdf.getTextWidth(word)+gap;}}
   else pdf.text(line,align==='right'?180:align==='center'?105:left,y,{align:align==='justify'?'left':align});y+=5.4;
  }y+=4;
 }
 paragraph('Corresponde al expediente N.º '+files,{bold:true,align:'left'});
 paragraph('Asunción, '+date,{align:'right'});
 paragraph(`A la Dirección de Operaciones, se informa que, como resultado del control documental realizado hasta la fecha, se han identificado documentos pendientes de presentación o con observaciones pendientes de regularización correspondientes a la ${half} quincena de ${month} de ${period.year}, remitidos por la Gerencia Departamental de Servicios Zona ${zone}.`);
 paragraph('Las documentaciones corresponden a operaciones de Altas de clientes | Desembolsos | Cobranzas, reflejadas en el sistema de cartera de préstamos de los distintos CAC que componen esta Gerencia.');
 paragraph('Se deja constancia de los pendientes identificados en los registros individualizados: documentos en estado Pendiente y documentos con observaciones en estado Pendiente o En proceso. Cada documento se contabiliza una sola vez. Las cantidades agrupadas por CAC se incorporan en el anexo de esta providencia, a efectos de gestionar su presentación y regularización.');
 paragraph('La revisión se enmarca en el “Manual de Procedimientos de Rendición de Documentos que respaldan las Operaciones de Desembolsos de Préstamos”, aprobado por la Resolución del Consejo Directivo N.º 26, Acta N.º 34 de fecha 23/10/2025.');
 paragraph('Cabe destacar que el análisis y registro de datos en las documentaciones de otorgamiento de préstamos fueron realizados por integrantes del Comité de Crédito, según las facultades y atribuciones previstas en el Capítulo 8, Punto 4 del Manual de Créditos vigente, aprobado por Res. del Consejo Directivo N.º 18, Acta N.º 20 de fecha 12/09/2017.',{bold:true,italic:true});
 paragraph('El presente informe expone los pendientes identificados a la fecha de emisión. No requiere la conciliación de todos los lotes ni acredita el cierre de la verificación documental.');
 paragraph('Es mi informe.');
 if(y>224)page();y+=10;paragraph(issuer.trim(),{bold:true,align:'center'});paragraph('Responsable de la verificación\nUnidad de Operaciones',{align:'center'});
 page();paragraph('ANEXO · RESUMEN DE PENDIENTES POR CAC',{bold:true,align:'left',size:12});
 paragraph(`Gerencia: ${management.name} · ${month} ${period.year} · ${half} quincena\nFecha de corte: ${date}`,{align:'left'});
 paragraph(`${missingReport.documentCount} documentos individualizados pendientes · ${missingReport.cacCount} CAC`,{bold:true,align:'left'});
 const summary=summarizeMissingDetails(missingReport.rows);
 autoTable(pdf,{startY:y,margin:{left:15,right:15,top:48,bottom:26},head:[['CAC','Cantidad','N.º de documento','Tipo de documento','Observación']],body:summary.map(r=>[r.cac,r.count,r.numbers.join(', '),r.type,r.detail]),foot:[['TOTAL GENERAL',summary.reduce((n,r)=>n+r.count,0),'','','']],showFoot:'lastPage',styles:{font:'helvetica',fontSize:9,cellPadding:2.5,overflow:'linebreak',valign:'top'},headStyles:{fillColor:[234,240,243],textColor:[25,45,58]},footStyles:{fillColor:[234,240,243],textColor:[25,45,58],fontStyle:'bold'},columnStyles:{0:{cellWidth:36},1:{cellWidth:24,halign:'right'},2:{cellWidth:40},3:{cellWidth:29},4:{cellWidth:51}},rowPageBreak:'avoid',willDrawPage:()=>{if(pdf.getCurrentPageInfo().pageNumber>2)header();}});
 const pages=pdf.getNumberOfPages();for(let n=1;n<=pages;n++){pdf.setPage(n);pdf.setDrawColor(170);pdf.line(30,278,180,278);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(70);pdf.text(`${n} / ${pages}`,180,289,{align:'right'});if(demo){pdf.setTextColor(139,87,17);pdf.text('DEMOSTRACIÓN · DATOS FICTICIOS · SIN VALIDEZ INSTITUCIONAL',105,284,{align:'center'});}}
 return pdf;
}
export function downloadMissingDocuments(data){const name=data.management.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').replace(/\s+/g,'_');missingDocumentsPdf(data).save(`Documentos_faltantes_${name}_${data.period.year}-${String(data.period.month).padStart(2,'0')}_Q${data.period.half}.pdf`);}


export function summarizeMissingByCac(rows){
 const groups=new Map();
 for(const row of rows){const key=row.cacId;const group=groups.get(key)||{cac:row.cac,count:0};group.count++;groups.set(key,group);}
 return [...groups.values()].sort((a,b)=>a.cac.localeCompare(b.cac,'es',{numeric:true}));
}

// Group by CAC, document type and the full observation text, never by each observation.
export function summarizeMissingDetails(rows){
 const groups=new Map();
 for(const row of rows){
  const type=String(row.type||'Sin tipo documentado').trim()||'Sin tipo documentado';
  const detail=String(row.detail||'Documento individualizado pendiente').trim()||'Documento individualizado pendiente';
  const key=JSON.stringify([row.cacId,type,detail]);
  const group=groups.get(key)||{cac:row.cac,type,detail,count:0,numbers:[]};
  group.count++;group.numbers.push(String(row.number??'').trim()||'Sin número');groups.set(key,group);
 }
 return [...groups.values()].sort((a,b)=>a.cac.localeCompare(b.cac,'es',{numeric:true})||a.type.localeCompare(b.type,'es',{numeric:true})||a.detail.localeCompare(b.detail,'es',{numeric:true}));
}
