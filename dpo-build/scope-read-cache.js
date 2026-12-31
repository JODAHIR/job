// Reuse only recent complete server reads, after a local scoped write.
// Manual refreshes, reports and cold loads always read every scope.
export function scopeReadCache(ttl=60000){
 let identity='',generation=0,dirty=new Set(),entries=new Map(),full=true;
 return {
  reset(){identity='';generation++;dirty.clear();entries.clear();full=true;},
  invalidate(scope){generation++;if(scope){dirty.add(scope);}else{entries.clear();dirty.clear();full=true;}},
  begin(uid,profile,afterWrite=false,now=Date.now()){
   const key=uid+'|'+JSON.stringify(profile);
   if(identity!==key){identity=key;entries.clear();dirty.clear();full=true;generation++;}
   const stamp=generation,reuse=afterWrite&&!full&&dirty.size>0;
   return {
    get(scope,entity){const entry=entries.get(scope+'|'+entity);return reuse&&!dirty.has(scope)&&entry&&now>=entry.at&&now-entry.at<=ttl?entry.rows:undefined;},
    put(scope,entity,rows){if(stamp===generation)entries.set(scope+'|'+entity,{rows,at:now});},
    finish(){if(stamp===generation){dirty.clear();full=false;}},
   };
  }
 };
}
export const readOnlyCalls=new Set(['previewLotRestoration','reviewLot','lotVerificationHistory','verificationComments','catalogHistory','previewAnnulments','readOperationalArchive','readRemisionClosure','readRemisionCustody','remisionComments','queryAudit','report','readObservationCatalog','observationCatalogHistory']);
export const scopedWrites=new Set(['restoreLot','deleteManagedRecord','registerDocument','saveRecord','setCacActive','verifyLot','addVerificationComment','generateLots','initializeControl','generateRemisiones','addRemisionComment','restoreRemision','annulRemisiones','saveRemisionCustody','saveArchiveLocation','createIndependentArchive']);
