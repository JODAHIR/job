// CSV and selection rules shared by the work panel and its validation checks.
export const CSV_COLUMNS=['gerencia','cac','anio','mes','quincena','tipo','cantidad'];
export const normalize=value=>String(value??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const cacCode=c=>String(c.name||'').split(' - ')[0].trim();
export function parseLotCSV(text){
 if(text.length>1000000)throw Error('El CSV supera el máximo de 1 MB.');
 text=text.replace(/^\uFEFF/,'');const sep=text.split(/\r?\n/)[0].includes(';')?';':',';
 const rows=[];let row=[],cell='',quoted=false,closed=false,line=1,start=1;
 const finish=()=>{row.push(cell);if(row.some(v=>v.trim()))rows.push({cells:row,line:start});row=[];cell='';closed=false;};
 for(let i=0;i<text.length;i++){
  const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else{cell+=c;if(c==='\n')line++;}continue;}
  if(c==='"'){if(cell||closed)throw Error('Comillas inválidas en la fila '+line+'.');quoted=true;}
  else if(c===sep){row.push(cell);cell='';closed=false;}
  else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;finish();line++;start=line;}
  else{if(closed&&c.trim())throw Error('Contenido fuera de comillas en la fila '+line+'.');if(!closed)cell+=c;}
 }
 if(quoted)throw Error('Hay comillas sin cerrar.');finish();
 const header=rows.shift()?.cells.map(normalize);
 if(!header||header.length!==7||new Set(header).size!==7||CSV_COLUMNS.some(k=>!header.includes(k)))throw Error('Use las siete columnas de la plantilla CSV.');
 if(!rows.length||rows.length>1000)throw Error('Importe entre 1 y 1.000 filas por archivo.');
 return rows.map(r=>({line:r.line,width:r.cells.length,...Object.fromEntries(header.map((k,i)=>[k,(r.cells[i]??'').trim()]))}));
}
export function csvText(rows){
 const escape=value=>{let s=String(value??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return '\uFEFF'+[CSV_COLUMNS,...rows].map(row=>row.map(escape).join(';')).join('\r\n');
}
export function validQuantity(value){return /^\d+$/.test(String(value))&&Number.isSafeInteger(Number(value))&&Number(value)<=1000000;}
export function lotCandidates(db,cacs,period){
 const current=Object.values(db.catalog?.types||{}).sort((a,b)=>a.order-b.order||a.code.localeCompare(b.code));
 return cacs.flatMap(c=>{
  const rems=db.remisiones.filter(r=>r.cacId===c.id&&r.year===period.year&&r.month===period.month&&r.half===period.half&&!r.annulment);
  const rem=rems[0],lots=rem?db.lotes.filter(l=>l.remisionId===rem.id):[];
  const req=(db.lotRequirements||[]).find(x=>x.id===rem?.id),frozen=req?(db.catalogVersions||[]).find(x=>x.revision===req.catalogVersion):db.catalog;
  return current.map(t=>{
   const existing=lots.find(l=>l.typeId===t.id);
   let reason=!rem?'Sin remisión registrada':rems.length!==1?'Más de una remisión vigente: requiere revisión':!frozen?'Configuración histórica no disponible':!t.enabled||!frozen.types?.[t.id]?.enabled?'Tipo no habilitado para esta remisión':existing?'Lote existente':lots.some(l=>!l.typeId)?'Lotes históricos sin clasificación: revisión administrativa':'';
   return {key:c.id+'|'+t.id,cac:c,type:{...t,required:frozen?.types?.[t.id]?.required??t.required},remision:rem,existing,reason};
  });
 });
}
export function validateLotCSV(records,candidates,gerencias,period){
 const rows=records.map(r=>{
  const code=/^\d+$/.test(r.cac)?r.cac.padStart(4,'0'):r.cac;
  const found=candidates.filter(x=>normalize(cacCode(x.cac))===normalize(code)&&normalize(x.type.code)===normalize(r.tipo));
  const item=found.length===1?found[0]:null,errors=[];
  if(r.width!==7)errors.push('Número de columnas inválido');
  if(!item)errors.push(found.length>1?'CAC o tipo ambiguo':'CAC o tipo fuera del ámbito autorizado');
  if(item){const g=gerencias.find(g=>g.id===item.cac.gerenciaId);if(normalize(g?.name)!==normalize(r.gerencia))errors.push('Gerencia no corresponde');if(item.reason)errors.push(item.reason);}
  if(!/^\d{4}$/.test(r.anio)||!/^\d{1,2}$/.test(r.mes)||! /^[12]$/.test(r.quincena)||Number(r.anio)!==period.year||Number(r.mes)!==period.month||Number(r.quincena)!==period.half)errors.push('Período distinto al seleccionado o inválido');
  if(!validQuantity(r.cantidad))errors.push('Cantidad: entero entre 0 y 1.000.000');
  return {...r,item,errors,duplicateKey:item?.key||normalize(code)+'|'+normalize(r.tipo)};
 });
 const counts=new Map();rows.forEach(r=>counts.set(r.duplicateKey,(counts.get(r.duplicateKey)||0)+1));
 rows.forEach(r=>{if(counts.get(r.duplicateKey)>1)r.errors.push('Duplicado en el CSV');});return rows;
}
