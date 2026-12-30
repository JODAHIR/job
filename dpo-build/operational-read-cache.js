// Caller must validate fresh remisión controls AND lot-management guards before reuse.
// Reviews change lotManagement even when the remisión control remains unchanged.
// The cache is scoped to the freshly verified identity/profile and never authorizes writes.
export function operationalReadCache(storage){
 const ttl=86400000;
 const key='cdq-operational-graphs-v2';let identity='',entries=new Map();
 const clear=()=>{identity='';entries.clear();try{storage?.removeItem(key);}catch{}};
 return {
  clear,
  begin(uid,profile){
   const next=uid+'|'+JSON.stringify(profile);
   if(next!==identity){entries.clear();try{const saved=JSON.parse(storage?.getItem(key)||'null');if(saved?.identity===next&&Date.now()-saved.at<ttl&&Date.now()>=saved.at)entries=new Map(saved.entries);}catch{}identity=next;}
   const stamp=identity;
   return {
    get(g,r,control){const entry=entries.get(g+'|'+r);return control?.version&&entry?.version===control.version&&entry.at<=Date.now()&&entry.at>Date.now()-ttl?structuredClone(entry.data):null;},
    put(g,r,control,data){if(identity===stamp&&control?.version)entries.set(g+'|'+r,{version:control.version,at:Date.now(),data:structuredClone(data)});},
    finish(){if(identity!==stamp)return;try{storage?.setItem(key,JSON.stringify({identity,entries:[...entries],at:Date.now()}));}catch{try{storage?.removeItem(key);}catch{}}}
   };
  },
  invalidate(g){if(!g){clear();return;}for(const k of entries.keys())if(k.startsWith(g+'|'))entries.delete(k);try{storage?.removeItem(key);}catch{}}
 };
}
