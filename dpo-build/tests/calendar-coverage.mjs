import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarDays} from '../spark-calendar.js';
import {deadline} from '../shared/deadlines.js';
const cal=JSON.parse(readFileSync(new URL('../../release/calendarios/2027-v1.json',import.meta.url)));
const days=new Map(calendarDays(cal));
// Independent count, based on UTC weekdays and explicit approved exclusions.
function independent(received){let t=Date.parse(received+'T00:00:00Z'),count=0;while(count<10){t+=86400000;const d=new Date(t),iso=d.toISOString().slice(0,10);if(d.getUTCDay()%6!==0&&!cal.holidays.includes(iso))count++;}return new Date(t).toISOString().slice(0,10);}
for(let t=Date.parse('2027-01-01T00:00:00Z');t<=Date.parse('2027-12-31T00:00:00Z');t+=86400000){const d=new Date(t).toISOString().slice(0,10);assert.equal(days.get(cal.version+'_'+d)?.dueOn,independent(d));}
assert.equal(days.size,381);
assert.equal(deadline('2026-12-30',cal).dueOn,'2027-01-14');
assert.equal(deadline('2026-12-31',cal).dueOn,'2027-01-15');
assert.equal(deadline('2027-03-24',cal).dueOn,'2027-04-09');
assert.equal(deadline('2027-12-31',cal).dueOn,'2028-01-14');
assert.throws(()=>deadline('2026-12-17',cal),/cobertura/);
assert.throws(()=>deadline('2028-01-03',cal),/cobertura/);
assert(!cal.holidays.includes('2026-12-31'),'Asueto no es feriado para el cómputo');
assert.throws(()=>calendarDays({...cal,holidays:[...cal.holidays,cal.holidays[0]]}),/duplicados/);
console.log('PASS 365 recepciones de 2027, cobertura histórica 30/12/2026, Semana Santa, cruce de año, asueto y límites.');
