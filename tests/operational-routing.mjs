import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../docs/dpo/cdq-v3/src/app.js',import.meta.url),'utf8');
const helpers=source.slice(source.indexOf('function operationalSelection(){'),source.indexOf('async function load({full=false}={}'));
const create=new Function(`let location={hash:'#/operativo/lotes/list'},routeReady=false,page='dashboard',functionId='list',f={gerencia:'g1',year:'2026',month:'10',half:'1'},db={readSelection:{}},epoch=1,syncPending=false,events=[],next;
const cloud={spark:true,load:async options=>{events.push(options);return next?await next:{lotes:['complete']};}},applySyncState=()=>{},showSyncStatus=()=>{},$=()=>({remove(){}}),render=()=>events.push('render'),updateNotice=message=>events.push(message),cloudContext=()=>({db}),showLotGenerator=(ctx,options)=>events.push({ctx,options});
${helpers}
return {selection:operationalSelection,complete:completeInventory,open:openLotGenerator,set(v){if(v.hash)location.hash=v.hash;if(v.page){page=v.page;routeReady=true;}if(v.fn)functionId=v.fn;if(v.db)db=v.db;if(v.next)next=v.next;if(v.epoch)epoch=v.epoch;},events,state:()=>({db,syncPending})};`);
let ui=create();assert.deepEqual(ui.selection(),{gerencia:'g1',cac:'',year:'2026',month:'10',half:'1'});
ui.set({page:'dashboard'});assert.equal(ui.selection(),null);
ui.set({page:'lotes',fn:'mass'});assert.equal(ui.selection(),null);
ui=create();await ui.open({individual:true});assert.deepEqual(ui.events[0],{includeAdministration:false});assert.equal(ui.events[1].ctx.db.lotes[0],'complete');assert.equal(ui.events[1].options.individual,true);
assert.equal(ui.state().syncPending,false);
ui=create();let resolve;ui.set({next:new Promise(r=>resolve=r)});let pending=ui.complete();ui.set({hash:'#/dashboard'});resolve({lotes:['stale']});assert.equal(await pending,false);assert(!ui.state().db.lotes);assert(ui.events.includes('render'));
ui=create();ui.set({next:Promise.reject(Error('consulta fallida'))});assert.equal(await ui.complete(),false);assert.equal(ui.state().syncPending,false);assert(ui.events.some(e=>typeof e==='string'&&e.includes('consulta fallida')));
console.log('PASS: consulta inicial por ruta/filtros, dashboard y carga masiva completos, formulario recibe inventario completo, cambio de pantalla cancela apertura y error libera bloqueo.');
