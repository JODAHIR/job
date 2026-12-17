import assert from 'node:assert/strict';
import {parseHTML} from '/tmp/cdq-bulk-dom-ready/node_modules/linkedom/esm/index.js';
import {visibleModule,canViewReport,manageRecord} from '../docs/dpo/cdq-v3/src/permissions.js';
import {resolveRoute,modules,functionsFor} from '../docs/dpo/cdq-v3/src/navigation.js';
import {phase3Panel,bindPhase3} from '../docs/dpo/cdq-v3/src/phase3-ui.js';
import {makeReport} from '../docs/dpo/cdq-v3/src/reports.js';
import {managementFilters} from '../docs/dpo/cdq-v3/src/management-summary.js';
import {excelBytes,pdfBytes} from '../dpo-build/exporters.js';
const db={gerencias:[{id:'g',name:'Gerencia asignada'}],cacs:[{id:'c',name:'0101 - CAC autorizado',gerenciaId:'g'}],remisiones:[{id:'r',cacId:'c',year:2026,month:10,half:1,receivedOn:'2026-10-20',dueOn:'2026-11-01'}],lotes:[{id:'l',remisionId:'r',code:'LOT_01',typeCode:'RES',declared:1}],documentos:[{id:'d',loteId:'l',type:'RES',number:'PRUEBA-001',state:'Pendiente'}],observaciones:[],lotVerifications:[],remisionControls:[],catalog:{types:{}}};
const f={year:'2026',month:'10',half:'1',gerencia:'g'};
const mod=modules.find(m=>m.id==='reports');
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for(const role of ['technical','director','gerente','asistente']){
 const profile={role,active:true,gerenciaId:'g',gerencias:['g']};const ctx={mode:'cloud',profile,spark:true};
 assert(visibleModule(profile,'reports'));
 for(const fn of ['list','management'])assert.equal(resolveRoute('#/informes/reports/'+fn,ctx).page,'reports');
 if(['gerente','asistente'].includes(role)){
  assert.deepEqual(functionsFor(mod,ctx).map(f=>f.id),['list','management']);
  assert(resolveRoute('#/informes/reports/comparison',ctx).error);
  assert(!canViewReport(profile,'comentarios'));
 }else assert.equal(functionsFor(mod,ctx).length,5);
 const {document,window}=parseHTML('<html><body></body></html>');globalThis.document=document;globalThis.window=window;
 const c={db,f,mode:'cloud',cloud:{profile,spark:true},esc,table:()=>'',render(){}};
 document.body.innerHTML=phase3Panel('reports',c);bindPhase3('reports',c);
 const options=[...document.querySelectorAll('#report-type option')].map(o=>o.value);
 assert(options.includes('documentos')&&options.includes('gerencias'));
 if(['gerente','asistente'].includes(role))assert.equal(options.length,2);
 assert.equal(document.querySelectorAll('[data-export]').length,2);
 for(const type of ['documentos','gerencias']){
  const filters=type==='gerencias'?managementFilters(f,profile,db.gerencias):f;
  const report=makeReport(db,filters,{type});
  assert(report.rows.length);assert((await excelBytes(report)).byteLength>100);assert(pdfBytes(report,{user:'Prueba'}).byteLength>100);
 }
 if(['gerente','asistente'].includes(role)){
  assert.equal(managementFilters({...f,gerencia:'ajena'},profile,db.gerencias).gerencia,'g');
  assert.equal(makeReport(db,{...f,gerencia:'ajena'},{type:'documentos'}).rows.length,0);
 }
 const inactive={...ctx,profile:{...profile,active:false}};
 assert(!visibleModule(inactive.profile,'reports'));assert(resolveRoute('#/informes/reports/list',inactive).error);
}
assert(!visibleModule({active:true,role:'desconocido'},'reports'));
assert(!manageRecord({active:true,role:'gerente'},'documentos'));
assert(!manageRecord({active:true,role:'director'},'documentos'));
console.log('PASS: cuatro roles activos, menú/rutas, dos opciones nuevas, inactivos rechazados, ámbito, PDF/Excel y permisos de escritura conservados.');
