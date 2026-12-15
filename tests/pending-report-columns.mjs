import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {summarizeMissingDetails,missingDocumentsPdf} from '../dpo-build/faltantes.js';
const row={cacId:'c',cac:'0701 - CORONEL BOGADO',type:'Plan de Negocios',detail:'Falta firma; Falta sello',expediente:'DEMO-001'};
const rows=[{...row,id:'1'},{...row,id:'2'},{...row,id:'3',type:'Resolución'},{...row,id:'4',detail:'Documento no presentado'},{...row,id:'5',cacId:'b',cac:'0703 - SAN PEDRO DEL PARANA'},{...row,id:'6',type:'',detail:''}];
const summary=summarizeMissingDetails(rows);
assert.equal(summary.length,5);
assert.equal(summary.reduce((n,r)=>n+r.count,0),6);
assert.equal(summary.find(r=>r.cac===row.cac&&r.type===row.type&&r.detail===row.detail).count,2);
assert.equal(summary.at(-1).cac,'0703 - SAN PEDRO DEL PARANA');
assert(summary.some(r=>r.type==='Sin tipo documentado'&&r.detail==='Documento individualizado pendiente'));
assert.equal(rows[0].detail,'Falta firma; Falta sello');
const data={missingReport:{rows,documentCount:6,cacCount:2},management:{name:'Gerencia Sur Este'},period:{year:2026,month:10,half:1},issuer:'Responsable de demostración',now:new Date('2026-12-15T15:00:00Z'),demo:true};
mkdirSync(new URL('../tmp/pdfs/',import.meta.url),{recursive:true});
for(const [name,report] of [['columnas',data],['columnas-largo',{...data,missingReport:{rows:Array.from({length:45},(_,i)=>({...row,id:String(i),type:'Aceptación FOGAPY',detail:`Observación ${i+1}: `+'Falta documentación respaldatoria para regularizar la operación. '.repeat(3)})),documentCount:45,cacCount:1}}]]){
 const pdf=missingDocumentsPdf(report);
 assert(pdf.getNumberOfPages()>=(name==='columnas'?2:3));
 writeFileSync(new URL(`../tmp/pdfs/${name}.pdf`,import.meta.url),Buffer.from(pdf.output('arraybuffer')));
}
console.log('PASS: agrupación CAC/tipo/observación, múltiples observaciones juntas, total sin duplicación, orden, vacíos y PDF multipágina.');
