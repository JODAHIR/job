import assert from 'node:assert/strict';
import {visibleModule,manageRecord,manageCacStatus,canViewReport} from '../docs/dpo/cdq-v3/src/permissions.js';
import {modules,functionsFor,resolveRoute} from '../docs/dpo/cdq-v3/src/navigation.js';
globalThis.document={body:{classList:{toggle(){}}}};
globalThis.sessionStorage={getItem:()=>null};
const {navigationMarkup}=await import('../docs/dpo/cdq-v3/src/navigation-ui.js');
import {canConciliate} from '../docs/dpo/cdq-v3/src/conciliation-permission.js';
import {managementActions} from '../docs/dpo/cdq-v3/src/remision-management.js';
import {managedCollection} from '../docs/dpo/cdq-v3/src/managed-records-ui.js';
import {managementFilters} from '../docs/dpo/cdq-v3/src/management-summary.js';
const p={role:'consulta',active:true},ctx={mode:'cloud',profile:p,spark:true};
for(const page of ['tracking','remisiones','lotes','documentos','observaciones','reports'])assert(visibleModule(p,page));
for(const page of ['dashboard','access','audit','catalog','bulk','archivo','deadlines'])assert(!visibleModule(p,page));
for(const m of modules){assert(!manageRecord(p,m.id));assert(!functionsFor(m,ctx).some(f=>f.write));}
assert(!manageCacStatus(p));assert(canViewReport(p,'documentos'));assert(canViewReport(p,'gerencias'));
assert.equal(resolveRoute('#/dashboard',ctx).page,'tracking');
assert(resolveRoute('#/operativo/lotes/mass',ctx).error);assert(resolveRoute('#/operativo/documentos/new',ctx).error);
assert(!visibleModule({...p,active:false},'remisiones'));
const identity={uid:'reader',email:'reader@example.test',emailVerified:true};
const g={id:'norte',verificadores:['reader'],responsables:[{correo:identity.email}]};
assert(!canConciliate(p,identity,g));
assert(canConciliate({role:'asistente',active:true,gerencias:['norte']},identity,g));
assert.deepEqual(managementFilters({gerencia:'sur'},p,[g]),{gerencia:'sur'});
const nav=navigationMarkup('remisiones','list',ctx);
assert(!nav.includes('floating-register'));assert(!nav.includes('entrega-documento/'));assert(!nav.includes('data-new='));
const rem={id:'r',cacId:'c',receivedOn:'2026-11-01',year:2026,month:11,half:1};
const lot={id:'l',remisionId:'r',code:'LOT_01',declared:1};
const db={gerencias:[g],cacs:[{id:'c',name:'0101 - CAC',gerenciaId:'norte'}],remisiones:[rem],lotes:[lot],documentos:[],observaciones:[],lotVerifications:[],lotManagement:[],catalog:{types:{}}};
const actions=managementActions(db,rem,p,String);assert(actions.includes('data-remision-detail'));
assert(!/data-edit|data-remision-comment|data-custody|data-remision-remove/.test(actions));
const html=managedCollection({db,s:{lots:[lot],rem:[rem]},page:'lotes',query:'',esc:String,table:(h,rows)=>rows.flat().join(''),period:()=>'',canManage:c=>manageRecord(p,c),profile:p,identity,selectedCac:'c'});
assert(html.includes('data-related'));assert(!/data-verify-lot|data-individualize-lot|data-edit|data-new|data-lot-select|Conciliar seleccionados/.test(html));
console.log('PASS consulta: rutas, lectura global, menú, tablas sin modificaciones, bloqueo incluso designado y regresión de asistente.');

for(const [role,home] of Object.entries({technical:'dashboard',director:'dashboard',gerente:'remisiones',asistente:'remisiones',consulta:'tracking'})){assert.equal(resolveRoute('',{...ctx,profile:{active:true,role}}).page,home);}
assert(!nav.includes('title="Dashboard"'));assert(nav.includes('Reportes y comparativos'));

const removedDb={...db,deletedRecords:[{...lot,collection:'lotes',deletion:{reason:'Prueba'},revision:2}]};
for(const role of ['technical','director','asistente','consulta','gerente']){
 const profile={active:true,role};const markup=managedCollection({db:removedDb,s:{lots:[],rem:[rem]},page:'lotes',query:'',esc:String,table:(h,rows)=>rows.flat().join(''),period:()=>'',canManage:c=>manageRecord(profile,c),profile,identity,selectedCac:'c'});
 assert.equal(markup.includes('data-restore-lot'),role==='technical');
}
console.log('PASS botón restaurar: visible exclusivamente para administrador activo.');
