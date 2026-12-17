import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';
const origin='https://portfolio-www.stachu-sitarski.workers.dev';
const ownerId=326405309, memberId=700001, otherId=700002;
class KV {
 constructor(){this.data=new Map()}
 async get(key, options){const v=this.data.get(key);return v===undefined?null:options?.type==='json'?JSON.parse(v):v}
 async put(key,value){this.data.set(key,value)}
 async delete(key){this.data.delete(key)}
 async list({prefix,limit}){const keys=[...this.data.keys()].sort().filter(k=>k.startsWith(prefix)).map(name=>({name}));return {keys:keys.slice(0,limit),list_complete:keys.length<=limit}}
}
const ids={owner:'a'.repeat(72),member:'b'.repeat(72),other:'c'.repeat(72),scopeLessOwner:'d'.repeat(72)};
const env=(kv=new KV())=>({SESSIONS:kv,GITHUB_CLIENT_ID:'test-app',GITHUB_CLIENT_SECRET:'fixture-not-secret'});
async function seed(e){
 await e.SESSIONS.put('session:'+ids.owner,JSON.stringify({id:ownerId,login:'stanislaw-sitarski',token:'owner-test'}));
 await e.SESSIONS.put('session:'+ids.scopeLessOwner,JSON.stringify({id:ownerId,login:'stanislaw-sitarski'}));
 await e.SESSIONS.put('session:'+ids.member,JSON.stringify({id:memberId,login:'approved'}));
 await e.SESSIONS.put('session:'+ids.other,JSON.stringify({id:otherId,login:'visitor'}));
 await e.SESSIONS.put('studio:ai-member:'+memberId,JSON.stringify({id:memberId,login:'approved'}));
}
function call(e,path,{user,method='GET',originHeader=origin,body,cookieExtra}={}){
 const headers=new Headers({Origin:originHeader});
 if(user||cookieExtra)headers.set('Cookie',[user?'studio_session='+ids[user]:'',cookieExtra].filter(Boolean).join('; '));
 if(body)headers.set('Content-Type','application/json');
 return worker.fetch(new Request(origin+path,{method,headers,body:body?JSON.stringify(body):undefined}),e)
}
test('guest editor is public; guest cannot invoke private operations',async t=>{
 const e=env();t.mock.method(globalThis,'fetch',async ()=>new Response('<h1>Studio</h1>'));
 assert.equal((await call(e,'/studio/')).status,200);
 const s=await (await call(e,'/api/session')).json();
 assert.equal(s.login,null);assert.deepEqual(Object.values(s.capabilities),[false,false,false,false,false]);
 for(const [path,method] of [['/api/ai','POST'],['/api/publish','POST'],['/api/ai-usage','GET'],['/api/access','GET'],['/api/bridge','GET']])assert.equal((await call(e,path,{method})).status,401)
});
test('approved account may use AI only; owner controls access, revocation blocks existing session',async t=>{
 const e=env();await seed(e);let calls=0;
 e.AI={async run(model){assert.equal(model,'@cf/qwen/qwen2.5-coder-32b-instruct');calls++;return {response:{html:'<p>ok</p>',css:'',message:'ok'}}}};
 const s=await (await call(e,'/api/session',{user:'member'})).json();
 assert.equal(s.login,'approved');assert.deepEqual(s.capabilities,{ai:true,publish:false,manage:false,bridge:false,usage:false});
 const body={prompt:'sample',html:'',css:'',mode:'economy'};
 assert.equal((await call(e,'/api/ai',{user:'member',method:'POST',body})).status,200);
 assert.equal((await call(e,'/api/ai',{user:'member',method:'POST',body,originHeader:'https://example.com'})).status,403);
 assert.equal((await call(e,'/api/ai',{user:'other',method:'POST',body})).status,403);
 for(const [path,method] of [['/api/publish','POST'],['/api/ai-usage','GET'],['/api/access','GET'],['/api/bridge','GET']])assert.ok([401,403].includes((await call(e,path,{user:'member',method})).status));
 assert.equal((await call(e,'/api/access',{user:'member',method:'POST',body:{action:'revoke',id:memberId}})).status,403);
 assert.equal((await call(e,'/api/access',{user:'owner',method:'POST',body:{action:'revoke',id:memberId},originHeader:'https://example.com'})).status,403);
 assert.equal((await call(e,'/api/access',{user:'owner',method:'POST',body:{action:'revoke',id:memberId}})).status,200);
 assert.equal((await call(e,'/api/ai',{user:'member',method:'POST',body})).status,403);assert.equal(calls,1);
});
test('owner approves a verified GitHub user by stable account ID',async t=>{
 const e=env();await seed(e);
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  assert.equal(String(url),'https://api.github.com/users/Visitor');
  assert.equal(options.headers.Authorization,'Basic '+btoa('test-app:fixture-not-secret'));
  assert.equal(options.redirect,'manual');
  return Response.json({id:otherId,login:'visitor',type:'User'});
 });
 const result=await call(e,'/api/access',{user:'scopeLessOwner',method:'POST',body:{action:'approve',login:'Visitor'}});
 assert.equal(result.status,201);
 const listed=await (await call(e,'/api/access',{user:'scopeLessOwner'})).json();
 assert.ok(listed.members.some(x=>x.id===otherId));
 const session=await (await call(e,'/api/session',{user:'other'})).json();
 assert.equal(session.capabilities.ai,true);assert.equal(session.capabilities.publish,false);
 const owner=await (await call(e,'/api/session',{user:'owner'})).json();
 assert.deepEqual(owner.capabilities,{ai:true,publish:true,manage:true,bridge:true,usage:true});
});
test('GitHub lookup failures never grant access and distinguish a rate limit from a missing account',async t=>{
 const e=env();await seed(e);
 let makeResponse=()=>new Response(null,{status:403,headers:{'x-ratelimit-remaining':'0'}});
 const requests=t.mock.method(globalThis,'fetch',async (url,options)=>{
  assert.equal(new URL(url).hostname,'api.github.com');assert.equal(options.redirect,'manual');
  return makeResponse();
 });
 const approve=()=>call(e,'/api/access',{user:'scopeLessOwner',method:'POST',body:{action:'approve',login:'visitor'}});
 let response=await approve();
 assert.equal(response.status,503);assert.match((await response.json()).error,/liczbę zapytań/);
 makeResponse=()=>new Response(null,{status:404});
 response=await approve();assert.equal(response.status,404);
 makeResponse=()=>new Response(null,{status:401});
 response=await approve();assert.equal(response.status,502);
 makeResponse=()=>new Response(null,{status:302,headers:{location:'https://example.com/'}});
 const beforeRedirect=requests.mock.callCount();
 response=await approve();assert.equal(response.status,502);
 assert.equal(requests.mock.callCount(),beforeRedirect+1);
 makeResponse=()=>Response.json({id:otherId,login:'visitor',type:'Organization'});
 response=await approve();assert.equal(response.status,400);
 makeResponse=()=>Response.json({id:otherId,login:'renamed',type:'User'});
 response=await approve();assert.equal(response.status,400);
 assert.equal(await e.SESSIONS.get('studio:ai-member:'+otherId),null);
});
test('GitHub OAuth distinguishes personal member login from owner publishing authorization',async t=>{
 const e=env();await seed(e);let authenticated={id:memberId,login:'approved'};
 t.mock.method(globalThis,'fetch',async url=>{
  if(String(url).includes('/access_token'))return Response.json({access_token:'test-oauth-token',scope:'public_repo'});
  assert.equal(String(url),'https://api.github.com/user');
  return Response.json(authenticated);
 });
 const normal=await call(e,'/auth/login');
 const url=new URL(normal.headers.get('Location'));
 assert.equal(url.searchParams.get('scope'),'');
 const state=url.searchParams.get('state');
 const cb=await call(e,'/auth/callback?state='+state+'&code=test',{cookieExtra:'oauth_state='+state});
 assert.equal(cb.status,302);
 const sid=cb.headers.getSetCookie().find(x=>x.startsWith('studio_session=')).split(';')[0].split('=')[1];
 const member=await e.SESSIONS.get('session:'+sid,{type:'json'});assert.deepEqual(member,{id:memberId,login:'approved'});
 assert.equal((await call(e,'/auth/login?mode=publish',{user:'member'})).status,403);
 const upgrade=await call(e,'/auth/login?mode=publish',{user:'scopeLessOwner'});
 const up=new URL(upgrade.headers.get('Location'));assert.equal(up.searchParams.get('scope'),'public_repo');
 authenticated={id:ownerId,login:'stanislaw-sitarski'};const n=up.searchParams.get('state');
 const ocb=await call(e,'/auth/callback?state='+n+'&code=test',{user:'scopeLessOwner',cookieExtra:'oauth_state='+n});
 const ownerSid=ocb.headers.getSetCookie().find(x=>x.startsWith('studio_session=')).split(';')[0].split('=')[1];
 const owner=await e.SESSIONS.get('session:'+ownerSid,{type:'json'});assert.equal(owner.token,'test-oauth-token')
});

test('C++ files are public and returned with module and stylesheet MIME types',async t=>{
 const e=env();
 t.mock.method(globalThis,'fetch',async url=>{
   assert.match(String(url),/^https:\/\/stanislaw-sitarski\.github\.io\/studio\/cpp/);
   return new Response('asset');
 });
 for(const [file,mime] of [['cpp.html','text/html'],['cpp.css','text/css'],['cpp-ui.mjs','text/javascript'],['cpp-modules.mjs','text/javascript']]){
   const r=await call(e,'/studio/'+file);
   assert.equal(r.status,200);
   assert.equal(r.headers.get('Content-Type'),mime+'; charset=utf-8');
   assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');
 }
 assert.equal((await call(e,'/studio/cpp.html',{method:'POST'})).status,405);
 assert.equal((await call(e,'/studio/not-a-file')).status,404);
});

test('C++ AI uses the same approval, same-origin and revocation gates',async ()=>{
 const e=env();await seed(e);let calls=0;
 const source='int main(){return 0;}';
 e.AI={async run(model,{messages}){calls++;assert.match(messages[0].content,/C\+\+17/);assert.equal(JSON.parse(messages[1].content).code,source);return {response:JSON.stringify({code:source,message:'Gotowe'})}}};
 const body={language:'cpp',prompt:'Sformatuj program',code:source};
 for(const [user,code] of [[undefined,401],['other',403]])assert.equal((await call(e,'/api/ai',{user,method:'POST',body})).status,code);
 assert.equal((await call(e,'/api/ai',{user:'member',method:'POST',body,originHeader:'https://example.com'})).status,403);
 assert.equal((await call(e,'/api/ai',{user:'member',method:'POST',body:{...body,code:5}})).status,400);
 const res=await call(e,'/api/ai',{user:'member',method:'POST',body});
 assert.deepEqual(await res.json(),{code:source,message:'Gotowe'});
 const ownerRes=await call(e,'/api/ai',{user:'scopeLessOwner',method:'POST',body});
 assert.equal(ownerRes.status,200);
 await e.SESSIONS.delete('studio:ai-member:'+memberId);
 assert.equal((await call(e,'/api/ai',{user:'member',method:'POST',body})).status,403);
 assert.equal(calls,2);
});

test('script marketplace checks the approved account on each request',async()=>{
 const e=env();await seed(e);
 const path='/api/studio-script-modules';
 assert.equal((await call(e,path)).status,401);
 assert.equal((await call(e,path,{user:'other'})).status,403);
 for(const user of ['member','owner','scopeLessOwner']){
  const r=await call(e,path,{user});
  assert.equal(r.status,200);
  assert.equal(r.headers.get('Cache-Control'),'no-store');
  const {modules}=await r.json();
  assert.equal(new Set(modules.map(x=>x.id)).size,4);
  for(const m of modules)assert.ok(m.html.endsWith('</script>'));
 }
 assert.equal((await call(e,path,{user:'member',method:'POST'})).status,405);
 await e.SESSIONS.delete('studio:ai-member:'+memberId);
 assert.equal((await call(e,path,{user:'member'})).status,403);
});

test('both theme assets are public via the Studio Worker', async t => {
 const e=env();
 t.mock.method(globalThis,'fetch',async url=>{
  assert.match(String(url),/^https:\/\/stanislaw-sitarski\.github\.io\/assets\/theme-market\.(css|js)\?rev=private-blueprint-bg-v2$/);
  return new Response('asset');
 });
 for(const [file,mime] of [['theme-market.css','text/css'],['theme-market.js','text/javascript']]){
  const path='/assets/'+file;
  const r=await call(e,path);
  assert.equal(r.status,200);
  assert.equal(r.headers.get('Content-Type'),mime+'; charset=utf-8');
  assert.equal((await call(e,path,{method:'HEAD'})).status,200);
  assert.equal((await call(e,path,{method:'POST'})).status,405);
 }
});

test('architecture package and module deny other approved members',async t=>{
 t.mock.method(Date,'now',()=>Date.parse('2026-12-17T00:00:01Z'));
 const e=env();await seed(e);
 for(const [path,mime,feature] of [
  ['/api/studio-architecture','application/json','Układacz rzutu'],
  ['/api/studio-architecture/floor-plan.mjs','text/javascript','mountFloorPlan'],
 ]){
  assert.equal((await call(e,path)).status,401);
  assert.equal((await call(e,path,{user:'other'})).status,403);
  assert.equal((await call(e,path,{user:'member'})).status,403);
  for(const user of ['owner','scopeLessOwner']){
   const r=await call(e,path,{user});
   assert.equal(r.status,200);
   assert.equal(r.headers.get('Content-Type'),mime+'; charset=utf-8');
   assert.equal(r.headers.get('Cache-Control'),'private, no-store');
   assert.ok((await r.text()).includes(feature));
   const h=await call(e,path,{user,method:'HEAD'});
   assert.equal(h.status,200);assert.equal(await h.text(),'');
   assert.equal((await call(e,path,{user,method:'POST'})).status,405);
  }
  assert.equal((await call(e,path,{method:'HEAD'})).status,401);
 }
 await e.SESSIONS.delete('studio:ai-member:'+memberId);
 for(const p of ['/api/studio-architecture','/api/studio-architecture/floor-plan.mjs']){
  assert.equal((await call(e,p,{user:'member'})).status,403);
 }
 assert.equal((await call(e,'/studio/floor-plan.mjs')).status,404);
});

test('public Studio shells remain accessible and use the fresh release URLs',async t=>{
 const e=env(),calls=[];
 t.mock.method(globalThis,'fetch',async url=>{calls.push(String(url));return new Response('asset');});
 for(const path of ['/studio/','/studio/cpp.html','/studio/cpp-ui.mjs','/studio/cpp-modules.mjs','/studio/cpp.css','/studio/qwen-chat.js']){
  const r=await call(e,path);assert.equal(r.status,200);
  assert.equal(r.headers.get('Content-Type'),((/\.m?js$/.test(path))?'text/javascript':path.endsWith('.css')?'text/css':'text/html')+'; charset=utf-8');
 }
 assert.ok(calls[0].endsWith('?rev=github-member-permissions-v1'));
 assert.ok(calls.slice(1,3).every(url=>url.endsWith('?rev=github-member-permissions-v1')));
 assert.ok(calls[3].endsWith('?rev=cpp-functions-v2'));
 assert.ok(calls[5].endsWith('?rev=qwen-profile-history-v1'));
 assert.ok(calls[4].endsWith('?rev=studio-owner-labels-v1'));
});

test('architecture is private before and after the old midnight cutover',async t=>{
 let now=Date.parse('2026-12-16T22:59:59Z');
 t.mock.method(Date,'now',()=>now);
 const e=env();
 assert.deepEqual(await(await call(e,'/api/studio-architecture-access')).json(),{public:false});
 assert.equal((await call(e,'/api/studio-architecture')).status,401);
 assert.equal((await call(e,'/api/studio-architecture/floor-plan.mjs')).status,401);
 now+=1000;
 assert.deepEqual(await(await call(e,'/api/studio-architecture-access')).json(),{public:false});
 assert.equal((await call(e,'/api/studio-architecture')).status,401);
 assert.equal((await call(e,'/api/studio-architecture/floor-plan.mjs')).status,401);
});

test('the deployed architecture policy recognizes the fixed invite only; coach flags alone grant nothing',async()=>{
 const {scheduledGuestSeats}=await import('../_studio-private/guest-bootstrap.js');
 const chosen=scheduledGuestSeats.seats.find(x=>x.coach===1).id;
 const ordinary=scheduledGuestSeats.seats.find(x=>x.coach===0).id;
 const e=env();await seed(e);
 const parameters={architecture:true,coach:true,qwen:true};
 const sessions={'a':{id:chosen,permissions:parameters},'b':{id:ordinary,permissions:parameters},'c':{id:chosen+9999,permissions:parameters},'d':{id:chosen,permissions:{...parameters,architecture:false}}};
 e.PROGRESS_SYNC={idFromName:v=>v,get:()=>({fetch:async(url,options)=>{
  const token=JSON.parse(options.body).secret;
  return Response.json({kind:'guest-invite',login:'Fixture',...sessions[token.charAt(0)]});
 }})};
 for(const [fixture,allowed] of [['a',true],['b',false],['c',false],['d',false]]){
  const opts={cookieExtra:'studio_guest='+fixture.repeat(64)};
  const data=await (await call(e,'/api/session',opts)).json();
  assert.equal(data.architectureAvailable,allowed);
  assert.equal(data.architectureProject,allowed);
  assert.equal((await call(e,'/api/studio-architecture',opts)).status,allowed?200:403);
  assert.equal((await call(e,'/api/studio-architecture/floor-plan.mjs',opts)).status,allowed?200:403);
 }
});

test('owner can change each GitHub account feature separately while preserving trust',async t=>{
 const e=env();await seed(e);
 const settings=async()=>await (await call(e,'/api/access',{user:'owner'})).json();
 const initial=(await settings()).members[0];
 assert.deepEqual(initial.permissions,{qwen:true,scripts:true,themes:true,workshop:true});
 const change=(p,user='owner',extra={})=>call(e,'/api/access',{user,method:'POST',body:{action:'permissions',id:memberId,version:initial.version,permissions:p},...extra});
 const path={qwen:'/api/ai',scripts:'/api/studio-script-modules',themes:'/api/studio-theme',workshop:'/api/studio-workshop'};
 const check=(key)=>call(e,path[key],key==='qwen'?{user:'member',method:'POST',body:{prompt:'test'}}:{user:'member',...(key==='workshop'?{method:'POST',body:{action:'list',language:'html'}}:{})});
 assert.equal((await change(initial.permissions,'member')).status,403);
 assert.equal((await change(initial.permissions,'owner',{originHeader:'https://example.test'})).status,403);
 assert.equal((await change({...initial.permissions,architecture:true})).status,400);
 for(const key of Object.keys(path)){
  const permissions={...initial.permissions,[key]:false};
  assert.equal((await change(permissions)).status,200);
  assert.deepEqual((await settings()).members[0].permissions,permissions);
  const s=await (await call(e,'/api/session',{user:'member'})).json();
  assert.equal(s.login,'approved');assert.equal(s.capabilities.ai,key!=='qwen');
  assert.equal(s.architectureAvailable,false);assert.equal(s.capabilities.manage,false);
  assert.equal((await check(key)).status,403);
  if(key!=='scripts')assert.equal((await check('scripts')).status,200);
 }
 const none=Object.fromEntries(Object.keys(path).map(key=>[key,false]));
 assert.equal((await change(none)).status,200);
 for(const key of Object.keys(path))assert.equal((await check(key)).status,403);
 assert.equal((await change(initial.permissions)).status,200);
 assert.equal((await check('scripts')).status,200);
 assert.equal((await call(e,'/api/studio-architecture',{user:'member'})).status,403);
 assert.equal((await call(e,'/api/access',{method:'POST',user:'owner',body:{action:'revoke',id:memberId}})).status,200);
 assert.equal((await change(none)).status,409);
 await e.SESSIONS.put('studio:ai-member:'+memberId,JSON.stringify({id:memberId,login:'approved',generation:'new'}));
 assert.equal((await change(none)).status,409);
 assert.equal((await check('scripts')).status,200);
});
