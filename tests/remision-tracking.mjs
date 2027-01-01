import assert from 'node:assert/strict';
import {trackingModel,trackingPanel,trackingDate,periodVerificationState,managementSummary} from '../docs/dpo/cdq-v3/src/remision-tracking.js';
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

// Period badges use the complete selected scope before the row-state filter.
const status=(rows)=>periodVerificationState(rows).tone;
const complete={state:'Conciliada',lots:2,reconciled:2,documents:4};
assert.equal(status([]),'neutral');
assert.equal(status([{state:'Registrada',lots:0,reconciled:0,documents:0}]),'red');
assert.equal(status([{state:'Registrada',lots:2,reconciled:0,documents:4}]),'red');
assert.equal(status([complete,{state:'Registrada',lots:0,reconciled:0,documents:0}]),'yellow');
assert.equal(status([complete]),'green');
assert.equal(status([complete,{state:'Anulada',lots:0,reconciled:0}]),'green');
assert.equal(status([{...complete,documents:null}]),'yellow');
const demo=trackingDemoData();
const key=(g,m=10)=>JSON.stringify([g,'2026',String(m),'2']);
assert.equal(trackingModel(demo,f).periodStates.get(key('norte')).tone,'yellow');
assert.equal(trackingModel(demo,{...f,state:'Conciliada'}).periodStates.get(key('norte')).tone,'yellow');
assert.equal(trackingModel(demo,{...f,cac:'l'}).periodStates.get(key('norte')).tone,'green');
assert.equal(trackingModel(demo,{...f,cac:'h'}).periodStates.get(key('norte')).tone,'yellow');
assert.equal(trackingModel(demo,{year:'2026',month:'11'}).periodStates.values().next().value.tone,'red');
demo.remisiones.find(r=>r.id==='r2').receivedOn='2026-11-09';
assert.equal(trackingModel(demo,f).periodStates.get(key('norte')).tone,'yellow');
demo.remisiones.find(r=>r.id==='r1').annulment={reason:'test'};
assert.equal(trackingModel(demo,{...f,state:'Anulada'}).periodStates.get(key('norte')).tone,'neutral');
assert.equal((trackingPanel(demo,f).match(/rt-period-status/g)||[]).length,2);
console.log('PASS: semáforo rojo/amarillo/verde/neutro, cero lotes, anuladas, datos inválidos, selección CAC y Estado sin falso completo.');

const summaryDb=trackingDemoData();
const northRows=trackingModel(summaryDb,{}).rows.filter(r=>r.gerenciaId==='norte');
assert.deepEqual(managementSummary(northRows),{years:['2026'],cacs:3,documents:300});
assert.deepEqual(managementSummary(trackingModel(summaryDb,{...f,cac:'l'}).rows),{years:['2026'],cacs:1,documents:80});
assert.deepEqual(managementSummary(trackingModel(summaryDb,{...f,state:'Conciliada',gerencia:'norte'}).rows),{years:['2026'],cacs:1,documents:80});
assert.deepEqual(managementSummary([...northRows,{...northRows[0],year:2027,documents:10}]),{years:['2026','2027'],cacs:3,documents:310});
assert.equal(managementSummary([{...northRows[0],documents:null}]).documents,null);
assert.equal(managementSummary([{...northRows[0],documents:0}]).documents,0);
assert(trackingPanel(summaryDb,f).includes('data-rt-documents>Documentos: <strong>300</strong>'));
console.log('PASS encabezado: CAC único entre quincenas/años, filtros de CAC/estado, total declarado, cero y datos no evaluables.');
