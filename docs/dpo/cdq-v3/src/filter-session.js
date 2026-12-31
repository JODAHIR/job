const KEY='cdq:filters:current-period-v3';
const fields=['year','month','half','gerencia','cac','dateField','from','to','remission','reconciliation','verification','observation','deadline','documentType','lifecycle'];
export function currentPeriod(now=new Date()){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Asuncion',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now).map(p=>[p.type,p.value]));return {year:parts.year,month:String(+parts.month),half:+parts.day<=15?'1':'2'};}
export function initialFilters(){return {...currentPeriod(),gerencia:'',cac:''};}
export function createFilterSession(storage){
 const clear=()=>{try{storage?.removeItem(KEY);}catch{}};
 return {clear,read(){try{const value=JSON.parse(storage?.getItem(KEY)||'null');if(!value||typeof value!=='object'||Array.isArray(value))return initialFilters();return {...initialFilters(),...Object.fromEntries(fields.filter(k=>typeof value[k]==='string'||typeof value[k]==='number').map(k=>[k,value[k]]))};}catch{return initialFilters();}},save(filters){try{storage?.setItem(KEY,JSON.stringify(filters));}catch{}}};
}
