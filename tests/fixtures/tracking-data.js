// Exclusively fictitious data. This demo never connects to Firebase.
export function trackingDemoData(){
 const db={gerencias:[{id:'norte',name:'Gerencia Norte'},{id:'centro',name:'Gerencia Centro'}],cacs:[{id:'h',name:'0101 - HORQUETA',gerenciaId:'norte'},{id:'l',name:'0104 - LORETO',gerenciaId:'norte'},{id:'g',name:'0203 - GUAJAIBÍ',gerenciaId:'norte'},{id:'c',name:'0601 - CAAZAPÁ',gerenciaId:'centro'},{id:'y',name:'0605 - YUTY',gerenciaId:'centro'}],remisiones:[],lotes:[],documentos:[],observaciones:[],remisionControls:[],lotManagement:[],lotVerifications:[]};
 function add(id,cacId,month,half,expediente,receivedOn,total,verified,conciliated,day){
  db.remisiones.push({id,cacId,year:2026,month,half,expediente,receivedOn,remittedOn:month===10?'2026-10-30':'2026-11-16'});db.remisionControls.push({id,version:1});
  for(let i=0;i<total;i++){
   const lot={id:id+'-l'+i,remisionId:id,code:'LOT_'+String(i+1).padStart(2,'0'),declared:20,revision:1};db.lotes.push(lot);
   if(i<verified)db.lotVerifications.push({id:'v'+lot.id,lotId:lot.id,remisionId:id,actor:'demo',actorDescription:'Responsable de demostración',registered:i<conciliated?20:12,result:i<conciliated?'Verificado':'Con observaciones',lotRevision:1,controlVersion:1,at:{seconds:Date.parse(day+'T15:00:00Z')/1000}});
  }
 }
 add('r1','h',10,2,'DEMO-2026-001','2026-11-02',5,4,3,'2026-11-09');
 add('r2','l',10,2,'DEMO-2026-001','2026-11-02',4,4,4,'2026-11-10');
 add('r3','g',10,2,'DEMO-2026-001','2026-11-02',6,2,1,'2026-11-11');
 add('r4','c',10,2,'DEMO-2026-002','2026-11-03',3,3,3,'2026-11-12');
 add('r5','y',10,2,'DEMO-2026-002','2026-11-03',4,0,0,'2026-11-12');
 add('r6','h',11,1,'DEMO-2026-003','',0,0,0,'2026-11-20');
 return db;
}
