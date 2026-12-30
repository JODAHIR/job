import assert from 'node:assert/strict';
import {trackingModel,trackingPanel,trackingDate} from '../docs/dpo/cdq-v3/src/remision-tracking.js';
import {trackingDemoData} from './fixtures/tracking-data.js';
import {visibleModule} from '../docs/dpo/cdq-v3/src/permissions.js';
import {resolveRoute,routeFor} from '../docs/dpo/cdq-v3/src/navigation.js';
const db=trackingDemoData(),f={year:'2026',month:'10',half:'2'};
const before=JSON.stringify(db),m=trackingModel(db,f),one=m.rows.find(r=>r.id==='r1');
assert.equal(m.remissions,5);assert.equal(m.groups.length,2);assert.equal(m.documents,440);assert.equal(one.verified,4);assert.equal(one.reconciled,3);assert.equal(one.documents,100);assert.equal(one.state,'Registrada');assert.equal(m.rows.find(r=>r.id==='r2').state,'Conciliada');assert.equal(m.rows.find(r=>r.id==='r5').lastVerification,null);
assert.equal(trackingModel(db,{...f,state:'Conciliada'}).rows.length,2);assert.equal(trackingModel(db,{...f,gerencia:'norte'}).remissions,3);assert.equal(trackingModel(db,{...f,cac:'h'}).remissions,1);assert.equal(trackingModel(db,{year:'2025'}).rows.length,0);assert.equal(trackingModel(db,{month:'11'}).rows[0].state,'Pendiente');
assert.deepEqual(m.groups.find(g=>g.gerenciaId==='norte').rows.map(r=>r.cacId),['h','l','g']);
const changed=structuredClone(db);changed.remisiones.find(r=>r.id==='r2').receivedOn='2026-11-03';assert.equal(trackingModel(changed,f).groups.length,3);
// Individually listed documents never increase declared counts; deleted lots and their latest timestamps are excluded.
db.documentos.push({id:'d1',loteId:'r1-l0',state:'Pendiente'});db.lotes.push({id:'deleted',remisionId:'r1',declared:900,deletion:{at:'x'}});db.lotVerifications.push({id:'v-deleted',lotId:'deleted',at:{seconds:Date.parse('2026-12-29T15:00:00Z')/1000}});
assert.equal(trackingModel(db,f).rows.find(r=>r.id==='r1').documents,100);assert.equal(trackingModel(db,f).rows.find(r=>r.id==='r1').lastVerification,one.lastVerification);
// Latest historical date is shown although later edits invalidate that verification for the count.
db.lotes.find(l=>l.id==='r1-l0').revision=2;db.lotVerifications.push({id:'stale',lotId:'r1-l0',registered:20,lotRevision:1,controlVersion:1,at:{seconds:Date.parse('2026-11-20T15:00:00Z')/1000}});
const stale=trackingModel(db,f).rows.find(r=>r.id==='r1');assert.equal(stale.verified,3);assert.equal(stale.lastVerification,Date.parse('2026-11-20T15:00:00Z'));
db.lotManagement.push({id:'r1-l0',pending:false});assert.equal(trackingModel(db,f).rows.find(r=>r.id==='r1').reconciled,3);
db.lotes.find(l=>l.id==='r1-l1').declared=-1;assert.equal(trackingModel(db,f).rows.find(r=>r.id==='r1').documents,null);
db.remisiones.find(r=>r.id==='r1').annulment={reason:'Prueba'};assert(!trackingModel(db,f).rows.some(r=>r.id==='r1'));assert.equal(trackingModel(db,{...f,state:'Anulada'}).rows.length,1);
assert.equal(trackingDate(Date.parse('2026-11-20T01:00:00Z')),'19/11/2026');
const safe=trackingDemoData();safe.cacs[0].name='<img src=x onerror=alert(1)>';assert(!trackingPanel(safe,f).includes('<img'));assert(trackingPanel(safe,f).includes('&lt;img'));
const scoped=trackingDemoData();scoped.gerencias=scoped.gerencias.filter(g=>g.id==='centro');assert(trackingModel(scoped,{}).rows.every(r=>r.gerenciaId==='centro'));
for(const role of ['technical','director','gerente','asistente','consulta']){const profile={active:true,role};assert(visibleModule(profile,'tracking'));assert.equal(resolveRoute(routeFor('tracking'),{mode:'cloud',profile}).page,'tracking');assert(!visibleModule({...profile,active:false},'tracking'));}
assert(resolveRoute('#/informes/tracking/new',{mode:'cloud',profile:{active:true,role:'consulta'}}).error);
assert.equal(JSON.stringify(trackingDemoData()),before);
console.log('PASS: cantidades, filtros, agrupación/fechas, vigencia frente a historial, bajas, anuladas, integridad, escape de texto, alcance y rutas de lectura.');

const grouped=trackingPanel(changed,{});
assert.equal((grouped.match(/class="panel rt-group"/g)||[]).length,2);
assert.equal((grouped.match(/class="rt-period"/g)||[]).length,3);
assert.equal((grouped.match(/class="rt-batch"/g)||[]).length,4);
assert(!grouped.includes('class="rt-period" open'));
console.log('PASS: una gerencia por encabezado y una quincena por acordeón, sin mezclar expedientes/recepciones.');
