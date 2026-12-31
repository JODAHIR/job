import assert from 'node:assert/strict';
import {currentPeriod} from '../docs/dpo/cdq-v3/src/filter-session.js';
for(const [date,expected] of [['2026-12-15T15:00:00Z',{year:'2026',month:'12',half:'1'}],['2026-12-16T15:00:00Z',{year:'2026',month:'12',half:'2'}],['2027-01-01T01:00:00Z',{year:'2026',month:'12',half:'2'}],['2027-01-01T15:00:00Z',{year:'2027',month:'1',half:'1'}]])assert.deepEqual(currentPeriod(new Date(date)),expected);
console.log('PASS período: día 15/16, cambio de año y horario Paraguay.');
