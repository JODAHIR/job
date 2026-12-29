import urllib.request, urllib.error, json, base64, time
from pathlib import Path
host='http://127.0.0.1:8188'; project='demo-cah-consulta'; root=f'projects/{project}/databases/(default)/documents'
def request(path,data,token='owner',method='POST'):
 req=urllib.request.Request(host+path,json.dumps(data).encode() if data is not None else None,{'Content-Type':'application/json',**({'Authorization':'Bearer '+token} if token else {})},method=method)
 try:
  with urllib.request.urlopen(req) as r:return r.status,json.load(r)
 except urllib.error.HTTPError as e:return e.code,e.read().decode()
def value(v):
 if isinstance(v,bool):return {'booleanValue':v}
 if isinstance(v,int):return {'integerValue':str(v)}
 if isinstance(v,str):return {'stringValue':v}
 if isinstance(v,list):return {'arrayValue':{'values':[value(x) for x in v]}}
 if isinstance(v,dict):return {'mapValue':{'fields':fields(v)}}
 return {'nullValue':None}
def fields(d):return {k:value(v) for k,v in d.items()}
def seed(path,d):
 code,result=request('/v1/'+root+'/'+path,{'fields':fields(d)},method='PATCH');assert code==200,(code,result)
def token(uid):
 enc=lambda x:base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
 return enc({'alg':'none','typ':'JWT'})+'.'+enc({'sub':uid,'user_id':uid,'email':uid+'@example.test','email_verified':True,'iat':int(time.time()),'exp':int(time.time())+3600,'aud':project,'iss':'https://securetoken.google.com/'+project,'firebase':{'sign_in_provider':'password'}})+'.'
request(f'/emulator/v1/projects/{project}/databases/(default)/documents',None,method='DELETE')
rules=Path('dpo-build/firestore.spark.rules').read_text(); code,result=request(f'/emulator/v1/projects/{project}:securityRules',{'rules':{'files':[{'name':'firestore.rules','content':rules}]}},method='PUT');assert code==200,(code,result)

checks=0
def check(code,want,result):
 global checks
 checks+=1
 assert code==want,(checks,code,want,result)
reader=token('reader')
seed('users/reader',{'id':'reader','role':'consulta','active':True,'gerencias':[],'gerenciaId':None,'revision':1})
seed('users/inactive',{'id':'inactive','role':'consulta','active':False,'gerencias':[],'gerenciaId':None,'revision':1})
seed('users/asistente',{'id':'asistente','role':'asistente','active':True,'gerencias':['norte'],'gerenciaId':None,'revision':1})
seed('users/admin',{'id':'admin','role':'technical','active':True,'gerencias':[],'gerenciaId':None,'revision':1})
for g in ['norte','sur']:
 seed('gerencias/'+g,{'id':g,'name':g,'responsables':[{'correo':'reader@example.test'},{'correo':'otro@example.test'}],'verificadores':['reader']})
 for c in ['cacs','remisiones','lotes','documentos','observaciones','lotManagement','lotRequirements','lotVerifications','remisionControls']:
  path='gerencias/'+g+'/'+c+'/existing'
  seed(path,{'id':'existing','description':'Prueba','revision':1})
  code,result=request('/v1/'+root+'/'+path,None,reader,'GET');check(code,200,result)
  # Exact collection queries used by the scoped loader.
  code,result=request('/v1/'+root+'/gerencias/'+g+':runQuery',{'structuredQuery':{'from':[{'collectionId':c}],'limit':250}},reader);check(code,200,result)
  for method,target,data in [('PATCH',path,{'fields':fields({'id':'existing','description':'Cambio','revision':2})}),('DELETE',path,None),('PATCH','gerencias/'+g+'/'+c+'/new',{'fields':fields({'id':'new','revision':1})})]:
   code,result=request('/v1/'+root+'/'+target,data,reader,method);check(code,403,result)
  code,result=request('/v1/'+root+'/'+path,None,token('inactive'),'GET');check(code,403,result)
code,result=request('/v1/'+root+':runQuery',{'structuredQuery':{'from':[{'collectionId':'gerencias'}]}},reader);check(code,200,result)
for path in ['users/admin','accessRequests/admin','administration/profiles/audit/a']:
 seed(path,{'id':'admin','description':'Privado'})
 code,result=request('/v1/'+root+'/'+path,None,reader,'GET');check(code,403,result)
code,result=request('/v1/'+root+'/users/reader',{'fields':fields({'role':'technical'})},reader,'PATCH');check(code,403,result)
# No-op key writes must also be denied.
seed('sparkIds/key',{'gerenciaId':'norte','entity':'lotes','recordId':'existing'})
code,result=request('/v1/'+root+'/sparkIds/key',{'fields':fields({'gerenciaId':'norte','entity':'lotes','recordId':'existing'})},reader,'PATCH');check(code,403,result)
for g,want in [('norte',200),('sur',403)]:
 code,result=request('/v1/'+root+'/gerencias/'+g+'/lotes/existing',None,token('asistente'),'GET');check(code,want,result)
code,result=request('/v1/'+root+'/gerencias/norte/lotes/existing',None,'','GET');check(code,403,result)
# A technical administrator can provision this role with its immutable audit event.
seed('users/admin',{'id':'admin','role':'technical','active':True,'gerencias':[],'gerenciaId':None,'revision':1})
seed('accessRequests/newreader',{'id':'newreader','email':'newreader@example.test'})
after={'id':'newreader','role':'consulta','secondaryRole':None,'description':'Consulta de prueba','active':True,'gerencias':[],'gerenciaId':None,'revision':1}
audit={'id':'newreader_1','actor':'admin','collection':'users','recordId':'newreader','before':None,'after':after,'reason':'Alta autorizada de consulta'}
writes=[{'update':{'name':root+'/users/newreader','fields':fields(after)}},{'update':{'name':root+'/administration/profiles/audit/newreader_1','fields':fields(audit)},'updateTransforms':[{'fieldPath':'at','setToServerValue':'REQUEST_TIME'}]}]
code,result=request('/v1/'+root+':commit',{'writes':writes},token('admin'));check(code,200,result)
code,result=request('/v1/'+root+'/gerencias/sur/observaciones/existing',None,token('newreader'),'GET');check(code,200,result)
# Reader cannot perform provisioning even with the same valid transaction shape.
seed('accessRequests/otherreader',{'id':'otherreader','email':'otherreader@example.test'})
for w in writes:
 w['update']['name']=w['update']['name'].replace('newreader','otherreader')
 w['update']['fields']=json.loads(json.dumps(w['update']['fields']).replace('newreader','otherreader').replace('"admin"','"reader"'))
code,result=request('/v1/'+root+':commit',{'writes':writes},reader);check(code,403,result)
print(f'PASS {checks} comprobaciones en emulador: consultas, CRUD denegado, inactivos, privacidad, ámbito asistente y alta auditada del rol.')
