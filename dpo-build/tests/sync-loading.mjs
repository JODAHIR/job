import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeReadCache,readOnlyCalls,scopedWrites} from '../scope-read-cache.js';
import {readPool} from '../read-pool.js';
import {sessionDataCache} from '../load-cache.js';
import {empty,validate} from '../domain.js';
const cache=scopeReadCache(100);let read=cache.begin('a',{active:true},false,0);read.put('g1','lotes',[1]);read.put('g2','lotes',[2]);read.finish();cache.invalidate('g1');read=cache.begin('a',{active:true},true,1);assert.equal(read.get('g1','lotes'),undefined);assert.deepEqual(read.get('g2','lotes'),[2]);assert.equal(cache.begin('a',{active:true},false,1).get('g2','lotes'),undefined);assert.equal(cache.begin('a',{active:true},true,101).get('g2','lotes'),undefined);assert.equal(cache.begin('b',{active:true},true,1).get('g2','lotes'),undefined);

// The operational loader now validates individual remisión versions instead of reusing whole gerencias.
await import('./operational-loading.mjs');
console.log('PASS: caché anterior por ámbito mantiene aislamiento, caducidad y actualización explícita.');
