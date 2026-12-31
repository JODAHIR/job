import {operationalReader,selectedRemisiones,sameLotGuards} from './operational-reader.js';
import {operationalReadCache} from './operational-read-cache.js';
import {scopeReadCache,readOnlyCalls,scopedWrites} from './scope-read-cache.js';
import {initializeManagement} from './spark-document-management.js';
import {sessionDataCache} from './load-cache.js';
import {readPool} from './read-pool.js';
import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  connectAuthEmulator,
  setPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import {
  initializeFirestore,
  memoryLocalCache,
  getDocFromServer,
  getDocsFromServer,
  doc,
  collection,
  query,
  limit,
  orderBy,
  onSnapshot,
  connectFirestoreEmulator,
} from "firebase/firestore";
import {
  getFunctions,
  httpsCallable,
  connectFunctionsEmulator,
} from "firebase/functions";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { empty, validate } from "./domain.js";
import { sparkAPI } from "./spark-api.js";
import { connectAuthenticationOnly } from "./authentication-only.js";

const entities = ["cacs", "remisiones", "lotes", "documentos", "observaciones"];
export async function connectFirebase() {
  const response = await fetch(
    new URL("../config/firebase.json", import.meta.url),
    { cache: "no-store" },
  );
  if (!response.ok)
    throw Error(
      "Firebase no está configurado. Consulte DEPLOYMENT.md; los espacios locales siguen disponibles.",
    );
  const config = await response.json();
  if (config.connectionMode === "authentication-only" && config.useEmulators === false)
    return connectAuthenticationOnly(config);
  const emulator = config.useEmulators === true;
  const spark = config.connectionMode === "spark";
  if (
    emulator &&
    (!["127.0.0.1", "localhost"].includes(location.hostname) ||
      !config.firebase.projectId.startsWith("demo-"))
  )
    throw Error(
      "Los emuladores solo se permiten en localhost y con un proyecto demo-.",
    );
  if (
    !emulator && !spark &&
    (!config.appCheckSiteKey || config.firebase.projectId.startsWith("demo-"))
  )
    throw Error(
      "Complete la configuración real y App Check antes de conectar.",
    );
  const app = initializeApp(config.firebase, "cdq");
  if (!emulator && config.appCheckSiteKey)
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(config.appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  const auth = getAuth(app);
  await setPersistence(auth, browserSessionPersistence);
  const store = initializeFirestore(app, { localCache: memoryLocalCache() }),
    functions = getFunctions(app, config.region || "southamerica-east1");
  if (emulator) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(store, "127.0.0.1", 8080);
    connectFunctionsEmulator(functions, "127.0.0.1", 5001);
  }
  await auth.authStateReady();
  let previewStorage;try{previewStorage=sessionStorage;}catch{}
  const previewCache=sessionDataCache(previewStorage);
  const scopeCache=scopeReadCache();
  const graphCache=operationalReadCache(previewStorage);
  let latestState=null,managementTask=Promise.resolve();
  const managementJobs=new WeakMap();
  const api = {
    auth,
    store,
    emulator,
    profile: null,
    async login(email, password) {
      await signInWithEmailAndPassword(auth, email, password);
    },
    async google() {
      await signInWithPopup(auth, new GoogleAuthProvider());
    },
    async logout() {
      previewCache.clear();scopeCache.reset();graphCache.clear();latestState=null;
      api.profile = null;
      await signOut(auth);
    },
    watchAuth(fn) {
      return onAuthStateChanged(auth, fn);
    },
    watchProfile(uid, fn) {
      return onSnapshot(
        doc(store, "users", uid),
        { includeMetadataChanges: false },
        (s) => fn(s.data()),
        () => fn(null),
      );
    },
    async call(name, data) {
      return (await httpsCallable(functions, name)(data)).data;
    },
    async loadAdministration(state,{peopleOnly=false}={}){
      const uid=auth.currentUser?.uid;if(!uid)throw Error('Inicie sesión.');
      const profile=(await getDocFromServer(doc(store,'users',uid))).data();
      if(!profile?.active||!auth.currentUser?.emailVerified||JSON.stringify(profile)!==JSON.stringify(api.profile))throw Error('Los permisos cambiaron. Actualice la sesión.');
      if(peopleOnly&&!['technical','director'].includes(profile.role))throw Error('Sin permiso para consultar avances por responsable.');
      const result=peopleOnly?{users:[]}:{users:[],accessRequests:[],catalogAudit:[]};
      const tasks=[];
      if(['technical','director'].includes(profile.role))tasks.push(async()=>{result.users=(await getDocsFromServer(collection(store,'users'))).docs.map(d=>({...d.data(),id:d.id}));});
      if(!peopleOnly&&spark&&profile.role==='technical')tasks.push(async()=>{result.accessRequests=(await getDocsFromServer(collection(store,'accessRequests'))).docs.map(d=>({...d.data(),id:d.id}));});
      if(!peopleOnly&&spark&&['technical','director'].includes(profile.role))tasks.push(async()=>{result.catalogAudit=(await getDocsFromServer(query(collection(store,'catalogAudit'),orderBy('revision','desc'),limit(50)))).docs.map(d=>d.data());});
      await readPool(tasks,t=>t());
      if(auth.currentUser?.uid!==uid)throw Error('La sesión cambió.');
      Object.assign(state,result,peopleOnly?{progressPeopleLoaded:true}:{administrationLoaded:true});
      return state;
    },
    prepareManagement(state){
      if(!spark||!state||api.profile?.role!=='technical')return Promise.resolve();
      if(managementJobs.has(state))return managementJobs.get(state);
      const uid=auth.currentUser?.uid,profile=api.profile;
      const job=managementTask.catch(()=>{}).then(async()=>{
        if(auth.currentUser?.uid!==uid||JSON.stringify(api.profile)!==JSON.stringify(profile))throw Error('La sesión o sus permisos cambiaron.');
        const guards=new Set(state.lotManagement.map(m=>m.id));
        if(!state.lotes.some(l=>!guards.has(l.id)&&!l.deletion))return;
        try{await initializeManagement(store,auth,{...state,profile});}
        finally{scopeCache.invalidate();graphCache.clear();}
      }).catch(error=>{managementJobs.delete(state);throw error;});
      managementTask=job;managementJobs.set(state,job);return job;
    },
    async load({onCached,onProgress=()=>{},includeAdministration=true,afterWrite=false,selection=null,force=false,onProfileValidated}={}) {
      const user = auth.currentUser;
      if (!user) {previewCache.clear();throw Error("Inicie sesión.");}
      const profile = (
        await getDocFromServer(doc(store, "users", user.uid))
      ).data();
      if (!profile?.active || !user.emailVerified){
        previewCache.clear();throw Error(
          "La cuenta debe tener correo verificado y un perfil activo asignado.",
        );
      }
      if(auth.currentUser?.uid!==user.uid)throw Error("La sesión cambió.");
      api.profile = profile;
      // Resolve the authorized destination before any operational reads or cached preview.
      if(onProfileValidated)selection=onProfileValidated(profile);
      onProgress({phase:'Acceso validado · Cargando datos'});
      if(onCached){const cached=previewCache.read(user.uid,profile);if(cached&&JSON.stringify(cached.readSelection||null)===JSON.stringify(selection)){try{validate(cached);onCached(cached);}catch{previewCache.clear();}}}
      const state = empty();
      const readsCache=scopeCache.begin(user.uid,profile,afterWrite);
      let reusedCollections=0;
      const globalScope = ["director", "consulta"].includes(profile.role) || (spark && profile.role === "technical");
      const tasks = [];
      if (includeAdministration && ["director", "technical"].includes(profile.role)) tasks.push(async () => {
        state.users = (await getDocsFromServer(collection(store, "users"))).docs.map(s => ({...s.data(), id:s.id}));
      });
      if (includeAdministration && spark && profile.role === "technical") tasks.push(async () => {
        state.accessRequests = (await getDocsFromServer(collection(store, "accessRequests"))).docs.map(s => ({...s.data(), id:s.id}));
      });
      if (!spark && profile.role === "technical") {
        await readPool(tasks, task => task());
        return state;
      }
      const readScope=async()=>{
        if(globalScope)state.gerencias=(await getDocsFromServer(collection(store,'gerencias'))).docs.map(s=>s.data());
        else {
          const ids=profile.role==='gerente'?[profile.gerenciaId]:(profile.gerencias??[]);
          const snapshots=await readPool(ids,id=>getDocFromServer(doc(store,'gerencias',id)));
          state.gerencias=snapshots.filter(s=>s.exists()).map(s=>s.data());
        }
      };
      if (spark) {
        tasks.push(async()=>{const snap=await getDocFromServer(doc(store,'observationCatalog/current'));state.observationCatalog=snap.exists()?snap.data():{revision:0,entries:{}};});
        state.lotManagement = []; state.lotVerifications = []; state.lotRequirements = []; state.catalogVersions = []; state.remisionControls = [];
        tasks.push(async () => {
          const snapshot = await getDocFromServer(doc(store, 'documentCatalog/current'));
          state.catalog = snapshot.exists() ? snapshot.data() : null;
        });
        if (includeAdministration && ['technical', 'director'].includes(profile.role)) tasks.push(async () => {
          state.catalogAudit = (await getDocsFromServer(query(collection(store, 'catalogAudit'), orderBy('revision','desc'), limit(50)))).docs.map(s => s.data());
        });
      }
      tasks.push(async () => {
        const cal = await getDocFromServer(doc(store, 'settings', 'calendar'));
        state.calendarVersion = cal.exists() ? cal.data().version : null;
        if (state.calendarVersion) {
          const calendar = await getDocFromServer(doc(store, 'calendars', state.calendarVersion));
          state.calendar = calendar.exists() ? calendar.data() : null;
        }
      });
      // Operational reads can start as soon as scope resolves, without waiting for calendars.
      await Promise.all([readPool(tasks,task=>task()),(async()=>{
        await readScope();
      if(spark){
        const graphs=graphCache.begin(user.uid,profile);let serverDocuments=0;
        const reader=operationalReader(store,n=>{serverDocuments+=n;});
        const metadata=await readPool(state.gerencias,async g=>({g,cacs:await reader.scan(g.id,'cacs'),remisiones:await reader.scan(g.id,'remisiones')}));
        for(const data of metadata){state.cacs.push(...data.cacs);state.remisiones.push(...data.remisiones);}
        state.lotAssignments=[];
        const selected=metadata.filter(({g})=>!selection?.gerencia||g.id===selection.gerencia);
        let done=0;
        await readPool(selected,async({g,remisiones})=>{
          const rems=selectedRemisiones(remisiones,selection),ids=rems.map(r=>r.id);
          const controls=await reader.related(g.id,'remisionControls','id',ids);
          state.remisionControls.push(...controls.map(c=>({...c,gerenciaId:g.id})));
          if(['technical','director'].includes(profile.role)&&!selection)state.lotAssignments.push(...await reader.scan(g.id,'lotAssignments'));
          const data=[],missing=[],candidates=new Map();
          for(const rem of rems){
            const cached=force?null:graphs.get(g.id,rem.id,controls.find(c=>c.id===rem.id));
            if(cached)candidates.set(rem.id,cached);
          }
          // Reviews update lot guards independently of remisión controls.
          const guardRows=await reader.related(g.id,'lotManagement','id',[...candidates.values()].flatMap(graph=>graph.lotes.map(l=>l.id)));
          const guardMap=new Map(guardRows.map(row=>[row.id,row]));
          for(const rem of rems){
            const cached=candidates.get(rem.id),guards=cached?.lotes.map(l=>guardMap.get(l.id)).filter(Boolean);
            if(cached&&sameLotGuards(cached.lotManagement,guards)){reusedCollections+=6;data.push(cached);}else missing.push(rem);
          }
          if(missing.length){
            const fresh=await reader.graphs(g.id,missing,{full:missing.length===remisiones.length});
            const current=await reader.related(g.id,'remisionControls','id',missing.map(r=>r.id));
            const freshGraphs=[...fresh.values()],freshGuards=await reader.related(g.id,'lotManagement','id',freshGraphs.flatMap(graph=>graph.lotes.map(l=>l.id)));
            if(!sameLotGuards(freshGraphs.flatMap(graph=>graph.lotManagement),freshGuards))throw Error('Las verificaciones cambiaron durante la consulta. Pulse Actualizar.');
            for(const rem of missing){
              const before=controls.find(c=>c.id===rem.id),after=current.find(c=>c.id===rem.id);
              if(before?.version!==after?.version)throw Error('Los registros cambiaron durante la consulta. Pulse Actualizar para obtener datos completos.');
              const graph=fresh.get(rem.id);data.push(graph);
              if(after)graphs.put(g.id,rem.id,after,graph);
            }
          }
          const finalControls=await reader.related(g.id,'remisionControls','id',ids);
          const controlKey=rows=>JSON.stringify(rows.map(c=>[c.id,c.version]).sort((a,b)=>a[0].localeCompare(b[0])));
          if(controlKey(controls)!==controlKey(finalControls))throw Error('Los registros cambiaron durante la consulta. Pulse Actualizar para obtener datos completos.');
          for(const graph of data)for(const [entity,rows] of Object.entries(graph))state[entity].push(...rows.map(r=>entity==='lotRequirements'?{...r,gerenciaId:g.id}:r));
          onProgress({phase:'Cargando el ámbito seleccionado',done:++done,total:selected.length});
        });
        graphs.finish();state.readSelection=selection;state.readStats={serverDocuments,reusedRemisiones:reusedCollections/6};
      }else{
      const collections = spark ? [...entities, 'remisionControls', 'lotRequirements', 'lotVerifications', 'lotManagement'] : entities;
      state.lotAssignments=[];
      if(['technical','director'].includes(profile.role))collections.push('lotAssignments');
      const reads = state.gerencias.flatMap(g => collections.map(entity => ({gerenciaId:g.id, entity})));
      let completed=0;
      const snapshots = await readPool(reads, async ({gerenciaId, entity}) => {
        const cached=readsCache.get(gerenciaId,entity);
        if(cached!==undefined){reusedCollections++;onProgress({phase:'Actualizando gerencia modificada',done:++completed,total:reads.length});return cached;}
        const snapshot=await getDocsFromServer(query(collection(store, 'gerencias', gerenciaId, entity), limit(3001)));
        if(snapshot.size>3000)throw Error('El ámbito supera 3000 registros por entidad; consulta incompleta bloqueada.');
        const metadata=['remisionControls','lotRequirements'].includes(entity);
        const rows=snapshot.docs.map(s=>metadata?{...s.data(),id:s.id,gerenciaId}:s.data());
        readsCache.put(gerenciaId,entity,rows);
        onProgress({phase:'Cargando datos documentales',done:++completed,total:reads.length});
        return rows;
      });
      snapshots.forEach((rows,index)=>state[reads[index].entity].push(...rows));
      }
      })()]);
      // Read each immutable calendar actually referenced by authorized remissions.
      // Never substitute the current version for a missing historical version.
      const historicalVersions = [...new Set(state.remisiones.map(r => r.calendarVersion).filter(v => v && v !== state.calendarVersion))];
      onProgress({phase:'Comprobando calendarios y conciliaciones'});
      const catalogVersionsTask=spark?readPool([...new Set(state.lotRequirements.map(r=>r.catalogVersion))],v=>getDocFromServer(doc(store,'documentCatalogVersions',String(v)))):Promise.resolve([]);
      const [historicalCalendars,catalogSnapshots] = await Promise.all([readPool(historicalVersions, version =>
        getDocFromServer(doc(store, 'calendars', version))),catalogVersionsTask]);
      state.calendars = [
        ...(state.calendar ? [state.calendar] : []),
        ...historicalCalendars.filter(s => s.exists()).map(s => s.data()),
      ];
      if (spark) {
        state.catalogVersions = catalogSnapshots.filter(s => s.exists()).map(s => s.data());
      }
      if(spark){

        state.deletedRecords=[...state.lotes.filter(r=>r.deletion).map(r=>({...r,collection:'lotes'})),...state.documentos.filter(r=>r.deletion).map(r=>({...r,collection:'documentos'}))];
        state.lotes=state.lotes.filter(r=>!r.deletion);
        const activeLots=new Set(state.lotes.map(r=>r.id));
        state.documentos=state.documentos.filter(r=>!r.deletion&&activeLots.has(r.loteId));
        const activeDocs=new Set(state.documentos.map(r=>r.id));
        state.observaciones=state.observaciones.filter(r=>activeDocs.has(r.documentId));
      }
      state.audit.sort((a,b) => a.at.localeCompare(b.at));
      if(auth.currentUser?.uid!==user.uid)throw Error('La sesión cambió.');
      state.administrationLoaded=includeAdministration;
      const result=validate(state);
      result.syncInfo={reusedCollections,at:Date.now()};
      readsCache.finish();latestState=result;
      previewCache.write(user.uid,profile,result);
      return result;
    },
  };
  if (spark) api.call = sparkAPI(api);
  const load=api.load;
  api.load=async options=>{try{return await load(options);}catch(error){scopeCache.reset();graphCache.clear();previewCache.clear();throw error;}};
  const call=api.call;
  api.call=async(name,data,options)=>{
    if(readOnlyCalls.has(name))return call(name,data,options);
    const scope=scopedWrites.has(name)&&typeof data?.gerenciaId==='string'?data.gerenciaId:null;
    scopeCache.invalidate(scope);if(!scope)graphCache.clear();previewCache.clear();
    try{
      if(spark&&latestState&&['deleteManagedRecord','registerDocument','saveRecord','verifyLot'].includes(name))await api.prepareManagement(latestState);
      return await call(name,data,options);
    }finally{scopeCache.invalidate(scope);if(!scope)graphCache.clear();previewCache.clear();}
  };
  return api;
}
