import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker from './worker.js';
import {CourseProgress} from './course-progress.js';
import {backup,parseBackup,normalize,forSync,merge} from '../assets/nauka-progress.mjs';

const workerOrigin='https://portfolio-www.stachu-sitarski.workers.dev';
const pages='https://stanislaw-sitarski.github.io';
function actor(){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
 let alarm=null;return new CourseProgress({storage:{
   sql:{exec(q,...params){const rows=db.prepare(q).all(...params);return {toArray(){return rows;}};}},
   transactionSync(fn){db.exec('BEGIN');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}},
   async getAlarm(){return alarm;},async setAlarm(v){alarm=v;}
 }});
}
const compact = ()=>({done:[],drafts:{},started:Date.now()-3*1000});
const profile = ()=>({started:Date.now()-3*1000,done:['html:struktura'],drafts:{'cpp:wyjscie':{index:1,answer:0,correct:false,updated:Date.now()-500}}});
function env(){
 const actors=new Map(),storage=new Map();return {
   SESSIONS:{async get(k,opt){const v=storage.get(k);return v===undefined?null:opt?.type==='json'?JSON.parse(v):v;},async put(k,v){storage.set(k,v);},async delete(k){storage.delete(k);},async list({prefix}){return {keys:[...storage.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true};}},
   PROGRESS_SYNC:{idFromName(name){return name;},get(name){if(!actors.has(name))actors.set(name,actor());return {fetch(url,options){return actors.get(name).fetch(new Request(url,options));}};}},
   GITHUB_CLIENT_ID:'test-app',GITHUB_CLIENT_SECRET:'fixture-not-secret',
 };
}
function call(e,path,{body,token,origin=pages,cookie,method='POST',contentType='application/json'}={}){
 const headers=new Headers({Origin:origin,'Content-Type':contentType,'CF-Connecting-IP':'192.0.2.1'});
 if(token)headers.set('Authorization','Bearer '+token);
 if(cookie)headers.set('Cookie',cookie);
 return worker.fetch(new Request(workerOrigin+path,{method,headers,body:body===undefined?undefined:contentType==='application/json'?JSON.stringify(body):body}),e);
}
const course=(e,action,options={})=>call(e,'/api/course-progress',{...options,body:{...options.body,action}});
const owner='a'.repeat(72), member='b'.repeat(72);
const cookie=s=>'studio_session='+s;
async function seed(e){
 await e.SESSIONS.put('session:'+owner,JSON.stringify({id:326405309,login:'stanislaw-sitarski',token:'fake'}));
 await e.SESSIONS.put('session:'+member,JSON.stringify({id:1234,login:'tester'}));
 await e.SESSIONS.put('studio:ai-member:1234',JSON.stringify({id:1234,login:'tester'}));
}
test('legacy course data and import/export preserve progress and merge without duplicating XP',()=>{
 const p=profile(),draft=normalize(p);
 assert.deepEqual(normalize(['html:struktura']).done,['html:struktura']);
 assert.deepEqual(parseBackup(backup(draft)),draft);
 const other=normalize({...p,done:['cpp:wyjscie'],drafts:{}});
 assert.deepEqual(merge(draft,other).done,['html:struktura','cpp:wyjscie']);
 assert.deepEqual(merge(draft,other).drafts,{});
 assert.throws(()=>parseBackup(JSON.stringify({version:1,progress:p})));
 const typed=normalize({started:p.started,done:[],drafts:{'technik:projekt':{index:0,answer:'<h1>Mój szkic</h1>',correct:false,updated:Date.now()}}});
 assert.equal(typed.drafts['technik:projekt'].answer,'<h1>Mój szkic</h1>');
 assert.equal(forSync(typed).drafts['technik:projekt'].answer,null);
});
test('course pairing is tied to device tokens, consumes a code once and caps normal profiles to two',async()=>{
 const e=env();
 const source=await course(e,'create',{body:{label:'Telefon',progress:profile()}});
 assert.equal(source.status,201);const {token}=await source.json();
 const issued=await course(e,'pair',{token});const {code}=await issued.json();
 assert.equal(issued.headers.get('Access-Control-Allow-Origin'),pages);
 assert.equal((await course(e,'sync',{token,origin:'https://example.test'})).status,403);
 assert.equal((await course(e,'sync')).status,401);
 const other=await course(e,'redeem',{body:{code,label:'Komputer'}});
 assert.equal(other.status,201);
 const paired=await other.json();
 assert.notEqual(paired.token,token);
 assert.deepEqual(paired.progress.done,['html:struktura']);
 assert.equal(paired.progress.drafts['cpp:wyjscie'].index,1);
 assert.equal(paired.progress.drafts['cpp:wyjscie'].answer,null);
 assert.equal((await course(e,'redeem',{body:{code}})).status,404);
 const extra=(await (await course(e,'pair',{token})).json()).code;
 assert.equal((await course(e,'redeem',{body:{code:extra}})).status,409);
 assert.equal((await course(e,'disconnect',{token:paired.token})).status,200);
 assert.equal((await course(e,'redeem',{body:{code:extra}})).status,201);
});
test('only the owner can list or remove their devices; owner can pair beyond two',async()=>{
 const e=env();await seed(e);
 const ownerOpts={origin:workerOrigin,cookie:cookie(owner)};
 const memberOpts={origin:workerOrigin,cookie:cookie(member)};
 assert.equal((await call(e,'/api/course-owner-pair',memberOpts)).status,403);
 assert.equal((await call(e,'/api/progress-owner',{...memberOpts,body:{action:'list'}})).status,403);
 const {code:trustedCode} = await (await call(e,'/api/course-trusted-pair',memberOpts)).json();
 await course(e,'redeem',{body:{code:trustedCode,label:'Cudzy telefon'}});
 const enrolled=[];
 for(const label of ['Telefon','Komputer','Tablet']){
  const code=(await (await call(e,'/api/course-owner-pair',ownerOpts)).json()).code;
  const r=await course(e,'redeem',{body:{code,label}});
  assert.equal(r.status,201);enrolled.push(await r.json());
 }
 const review=await (await call(e,'/api/progress-owner',{...ownerOpts,body:{action:'list'}})).json();
 assert.equal(review.limit,null);
 assert.deepEqual(new Set(review.devices.map(x=>x.label)),new Set(['Telefon','Komputer','Tablet']));
 assert.ok(review.devices.every(d=>!('hash' in d)));
 const deviceId=review.devices.find(d=>d.label==='Komputer').id;
 assert.equal((await call(e,'/api/progress-owner',{...ownerOpts,body:{action:'remove',deviceId}})).status,200);
 assert.equal((await course(e,'sync',{token:enrolled[1].token})).status,401);
 assert.equal((await course(e,'sync',{token:enrolled[2].token})).status,200);
 const previous=(await(await call(e,'/api/course-owner-pair',ownerOpts)).json()).code;
 const replacement=(await(await call(e,'/api/course-owner-pair',ownerOpts)).json()).code;
 assert.equal((await course(e,'redeem',{body:{code:previous}})).status,404);
 assert.equal((await course(e,'redeem',{body:{code:replacement}})).status,201);
});
test('an invite is only issued by owner and redeemable once by the designated OAuth identity',async t=>{
 const e=env();await seed(e);
 let user={id:12,login:'uczen',type:'User'};
 t.mock.method(globalThis,'fetch',async url=>{
   const target=String(url);
   if(target==='https://api.github.com/users/uczen')return Response.json({id:12,login:'uczen',type:'User'});
   if(target==='https://github.com/login/oauth/access_token')return Response.json({access_token:'fixture',scope:''});
   if(target==='https://api.github.com/user')return Response.json(user);
   throw Error('unexpected network request');
 });
 const issue=opts=>call(e,'/api/access',{origin:workerOrigin,body:{action:'invite',login:'uczen'},...opts});
 assert.equal((await issue({cookie:cookie(member)})).status,403);
 const invited=await issue({cookie:cookie(owner)});
 assert.equal(invited.status,201);
 const url=new URL((await invited.json()).inviteUrl);
 const invite=url.hash.replace('#invite=','');
 assert.equal(url.search,'');
 assert.equal(await e.SESSIONS.get('studio:ai-member:12'),null);
 async function login(){
   const auth=await call(e,'/auth/invite',{origin:workerOrigin,body:'invite='+invite,contentType:'application/x-www-form-urlencoded'});
   assert.equal(auth.status,302);
   const target=new URL(auth.headers.get('Location'));
   assert.equal(target.searchParams.get('scope'),'');
   assert.ok(!target.href.includes(invite));
   const state=target.searchParams.get('state');
   return call(e,'/auth/callback?state='+state+'&code=fixture',{origin:workerOrigin,method:'GET',cookie:'oauth_state='+state});
 }
 user={id:13,login:'inne',type:'User'};
 assert.equal((await login()).headers.get('Location'),'/studio/?invite=invalid');
 assert.equal(await e.SESSIONS.get('studio:ai-member:13'),null);
 user={id:12,login:'uczen',type:'User'};
 const allowed=await login();
 assert.equal(allowed.headers.get('Location'),'/studio/?invite=accepted');
 const trusted=allowed.headers.getSetCookie().find(s=>s.startsWith('studio_session=')).split(';')[0];
 const session=await call(e,'/api/session',{origin:workerOrigin,method:'GET',cookie:trusted});
 assert.deepEqual((await session.json()).capabilities,{ai:true,publish:false,manage:false,bridge:false,usage:false});
 assert.equal((await login()).headers.get('Location'),'/studio/?invite=invalid');
});

test('trusted Studio users share metered counts, but only owner requests populate owner-only history',async()=>{
 const e=env();await seed(e);
 let i=0;
 e.AI={async run(){
  i++;
  if(i===1)return {response:{code:'int main(){}',message:'Opis CPP'},usage:{prompt_tokens:1000,completion_tokens:2000}};
  return {response:{html:'<p>ok</p>',css:'',message:'Opis HTML'},usage:{prompt_tokens:2000,completion_tokens:1000}};
 }};
 const opts=(s,method='GET')=>({cookie:cookie(s),origin:workerOrigin,method});
 const usage='/api/studio-usage',history='/api/studio-ai-history';
 assert.equal((await call(e,usage,{origin:workerOrigin,method:'GET'})).status,401);
 assert.equal((await call(e,history,opts(member))).status,403);
 assert.equal((await call(e,history,opts(member,'DELETE'))).status,403);
 const cpp=await call(e,'/api/ai',{...opts(member,'POST'),body:{language:'cpp',prompt:'PRYWATNE_POLECENIE_ZAUFANE',code:'PRYWATNY_KOD_ZAUFANY',mode:'economy'}});
 assert.equal(cpp.status,200);
 const html=await call(e,'/api/ai',{...opts(owner,'POST'),body:{prompt:'Polecenie właściciela',html:'PRYWATNY_KOD_WŁAŚCICIELA',css:'CSS właściciela'}});
 assert.equal(html.status,200);
 const memberData=await(await call(e,usage,opts(member))).json();
 const ownerData=await(await call(e,usage,opts(owner))).json();
 assert.deepEqual(memberData,{...ownerData,historyAvailable:false});
 assert.equal(ownerData.historyAvailable,true);
 assert.equal(memberData.calls,2);assert.equal(memberData.input,3000);assert.equal(memberData.output,3000);
 assert.equal(memberData.neuronsEstimate,452.727);
 assert.equal(Object.keys(memberData).sort().join(','),'calls,day,historyAvailable,input,measured,neuronsEstimate,output,unknown');
 const list=await(await call(e,history,opts(owner))).json();
 assert.equal(list.items.length,1);
 assert.equal(list.items[0].prompt,'Polecenie właściciela');
 assert.equal(list.items[0].summary,'Opis HTML');
 assert.ok(!JSON.stringify(list).includes('PRYWATNY'));
 assert.equal((await call(e,history,opts(owner,'DELETE'))).status,200);
 assert.deepEqual(await(await call(e,history,opts(owner))).json(),{items:[]});
 assert.equal((await(await call(e,usage,opts(member))).json()).calls,2);
});

const sampleTheme='x-'+Buffer.from(JSON.stringify([1,'Ciemny las testowy','#101C18','#20362D','#AEFFD3'])).toString('base64url');
const otherTheme='x-'+Buffer.from(JSON.stringify([1,'Ciemna noc','#141327','#231F35','#E7DAFF'])).toString('base64url');
const tm=(e,who,body)=>call(e,'/api/studio-theme',{origin:workerOrigin,cookie:who&&cookie(who),method:body?'POST':'GET',body});
const pt=(e,body,token)=>call(e,'/api/portfolio-theme',{origin:pages,token,body});
const sha=async input=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))).toString('hex');

test('only the owner can assign a personal theme; it syncs by verified account and via paired devices',async()=>{
 const e=env();await seed(e);
 const ownerResult=await (await tm(e,owner)).json();
 assert.equal(ownerResult.personal,ownerResult.selected);assert.ok(ownerResult.personal.startsWith('x-'));
 const commonThemes=ownerResult.themes.filter(t=>!t[0].startsWith('owner-'));
 assert.deepEqual(commonThemes.map(t=>t[0]),['default','ocean','paper','contrast','forest','ember','violet','ice','rose']);
 assert.equal(ownerResult.themes.filter(t=>t[0].startsWith('owner-')).length,14);
 assert.ok(!ownerResult.themes.some(t=>t[0]==='owner-blueglider'));
 const guest=await tm(e,null);
 assert.equal(guest.status,401);assert.equal((await guest.json()).themes,undefined);
 assert.equal((await (await tm(e,member)).json()).personal,null);
 assert.equal((await tm(e,member,{action:'assign',id:1234,token:sampleTheme})).status,403);
 assert.equal((await tm(e,owner,{action:'assign',id:999,token:sampleTheme})).status,400);
 assert.equal((await tm(e,owner,{action:'assign',id:1234,token:sampleTheme})).status,200);
 assert.deepEqual(await (await tm(e,member)).json(),{personal:sampleTheme,selected:sampleTheme,themes:commonThemes});
 assert.equal((await tm(e,member,{action:'select',token:otherTheme})).status,403);
 assert.equal((await tm(e,member,{action:'select',token:'ocean'})).status,200);
 assert.deepEqual(await (await tm(e,member)).json(),{personal:sampleTheme,selected:'ocean',themes:commonThemes});
 const initial=await (await course(e,'create',{body:{label:'Gość'}})).json();
 assert.equal((await pt(e,{action:'get',device:true},initial.token)).status,401);
 const paired=await (await call(e,'/api/course-trusted-pair',{origin:workerOrigin,cookie:cookie(member)})).json();
 const linked=await (await course(e,'redeem',{body:{code:paired.code,label:'Telefon'}})).json();
 assert.deepEqual(await (await pt(e,{action:'get',device:true},linked.token)).json(),{personal:sampleTheme,selected:'ocean',themes:commonThemes});
 assert.equal((await pt(e,{action:'select',device:true,token:sampleTheme},linked.token)).status,200);
 assert.equal((await (await tm(e,member)).json()).selected,sampleTheme);
 assert.equal((await pt(e,{action:'assign',id:1234,token:otherTheme},linked.token)).status,400);
 assert.equal((await call(e,'/api/studio-theme',{cookie:cookie(member),body:{action:'select',token:'contrast'}})).status,403);
 assert.equal((await tm(e,owner,{action:'assign',id:1234,token:null})).status,200);
 assert.deepEqual(await (await tm(e,member)).json(),{personal:null,selected:null,themes:commonThemes});
 await e.SESSIONS.delete('studio:ai-member:1234');
 const revoked=await pt(e,{action:'get',device:true},linked.token);
 assert.equal(revoked.status,403);assert.equal((await revoked.json()).themes,undefined);
 assert.equal((await tm(e,member)).status,403);
});

test('direct portfolio linking uses a short single-use challenge and a revocable theme-only credential',async t=>{
 const e=env();await seed(e);
 const verifier='f'.repeat(64),challenge=await sha(verifier);
 const auth='/auth/portfolio-theme?challenge='+challenge;
 const r=await call(e,auth,{method:'GET',cookie:cookie(owner)});
 const landing=new URL(r.headers.get('Location'));
 assert.equal(landing.origin,pages);assert.match(landing.hash,/^#theme-connect=[a-f0-9]{64}$/);assert.equal(r.headers.get('Referrer-Policy'),'no-referrer');
 const code=landing.hash.split('=')[1];
 assert.equal((await pt(e,{action:'redeem',code,verifier:'a'.repeat(64)})).status,401);
 const grant=await pt(e,{action:'redeem',code,verifier});assert.equal(grant.status,201);
 const {credential,personal,selected}=await grant.json();
 assert.equal(personal,selected);assert.ok(credential!==code);assert.equal(grant.headers.get('access-control-allow-origin'),pages);
 assert.equal((await pt(e,{action:'redeem',code,verifier})).status,401);
 assert.equal((await call(e,'/api/portfolio-theme',{origin:'https://example.com',token:credential,body:{action:'get'}})).status,403);
 const option=await call(e,'/api/portfolio-theme',{method:'OPTIONS'});
 assert.equal(option.status,204);assert.equal(option.headers.get('Vary'),'Origin');
 assert.equal((await pt(e,{action:'select',token:'forest'},credential)).status,200);
 assert.equal((await (await tm(e,owner)).json()).selected,'forest');
 assert.equal((await call(e,'/api/studio-theme',{method:'GET',origin:workerOrigin,token:credential})).status,401);
 assert.equal((await pt(e,{action:'disconnect'},credential)).status,200);
 assert.equal((await pt(e,{action:'get'},credential)).status,401);

 const oauth=await call(e,auth,{method:'GET'});
 const next=new URL(oauth.headers.get('Location'));
 assert.equal(next.hostname,'github.com');assert.equal(next.searchParams.get('scope'),'');
 const state=next.searchParams.get('state');
 t.mock.method(globalThis,'fetch',async target=>String(target).includes('/access_token')?Response.json({access_token:'test-permissionless-token'}):Response.json({id:1234,login:'tester'}));
 const cb=await call(e,'/auth/callback?state='+state+'&code=test',{method:'GET',cookie:'oauth_state='+state});
 assert.match(cb.headers.get('Location'),/^https:\/\/stanislaw-sitarski.github.io\/#theme-connect=[a-f0-9]{64}$/);
 assert.ok(cb.headers.getSetCookie().some(c=>c.startsWith('studio_session=')&&c.includes('HttpOnly')));
});

test('private workshop saves deliberately and isolates approved identities, locales, and languages',async()=>{
 const e=env();await seed(e);
 const opts={origin:workerOrigin,cookie:cookie(member)};
 const api='/api/studio-workshop';
 const list={action:'list',lang:'html'};
 const callWorkshop=(data,over={})=>call(e,api,{...opts,body:data,...over});
 assert.equal((await callWorkshop(list,{cookie:null})).status,401);
 assert.equal((await callWorkshop(list,{origin:pages})).status,403);
 assert.equal((await callWorkshop(list,{cookie:null,token:'a'.repeat(64)})).status,401);
 assert.equal((await callWorkshop({...list,userId:326405309})).status,400);
 assert.equal((await callWorkshop(list,{contentType:'text/plain',body:'{}'})).status,415);
 const save={action:'save',lang:'html',kind:'version',title:'Mój szkic',filename:'moj.html',payload:{html:'<p>PRYWATNA TREŚĆ</p>',css:'p{color:#fff}'}};
 const created=await callWorkshop(save);
 assert.equal(created.status,201);
 assert.equal(created.headers.get('Cache-Control'),'private, no-store');
 const {item}=await created.json();
 assert.equal(item.payload,undefined);
 const metadata=await (await callWorkshop(list)).json();
 assert.equal(metadata.items.length,1);
 assert.equal(metadata.items[0].payload,undefined);
 assert.ok(!JSON.stringify(metadata).includes('PRYWATNA TREŚĆ'));
 const read={action:'read',lang:'html',id:item.id};
 assert.deepEqual((await (await callWorkshop(read)).json()).item.payload,save.payload);
 assert.equal((await callWorkshop(read,{cookie:cookie(owner)})).status,404);
 assert.equal((await callWorkshop({action:'delete',lang:'html',id:item.id},{cookie:cookie(owner)})).status,404);
 assert.equal((await callWorkshop({...read,lang:'cpp'})).status,404);
 const newSession='c'.repeat(72);await e.SESSIONS.put('session:'+newSession,JSON.stringify({id:1234,login:'zmienionynick'}));
 assert.equal((await callWorkshop(read,{cookie:cookie(newSession)})).status,200);
 await e.SESSIONS.delete('studio:ai-member:1234');
 assert.equal((await callWorkshop(read)).status,403);
 assert.equal((await callWorkshop(save)).status,403);
 await e.SESSIONS.put('studio:ai-member:1234',JSON.stringify({id:1234,login:'zmienionynick'}));
 const drop=await callWorkshop({action:'delete',lang:'html',id:item.id});
 assert.equal(drop.status,200);assert.equal((await callWorkshop(read)).status,404);
});
test('private workshop validates payload and caps storage without overwriting existing entries',async()=>{
 const e=env();await seed(e);
 const save={action:'save',lang:'cpp',kind:'snippet',title:'Pętla',filename:'p.cpp',payload:{code:'for (int i=0;i<5;i++) {}'}};
 const req=body=>call(e,'/api/studio-workshop',{origin:workerOrigin,cookie:cookie(owner),body});
 assert.equal((await req({...save,payload:{code:'ą'.repeat(8193)}})).status,413);
 assert.equal((await req({...save,payload:{code:'x'.repeat(145*1024)}})).status,413);
 assert.equal((await req({...save,payload:{...save.payload,stdin:'Nie zapisuj wejścia'}})).status,400);
 assert.equal((await req({...save,filename:'../x.cpp'})).status,400);
 for(let i=0;i<24;i++)assert.equal((await req(save)).status,201);
 assert.equal((await req(save)).status,409);
 const {items,usage}=await(await req({action:'list',lang:'cpp'})).json();
 assert.equal(items.length,24);assert.equal(usage.count,24);
});

test('synthetic GitHub identity: owner approval, OAuth login, trusted entitlements and revocation',async t=>{
 const e=env();await seed(e);
 const candidate={id:94751,login:'studio-fixture-94751',type:'User'};
 const account={origin:workerOrigin,cookie:cookie(owner)};
 const browserPosts=async (path,body,user)=>call(e,path,{origin:workerOrigin,cookie:user,body});
 t.mock.method(globalThis,'fetch',async target=>{
  switch(String(target)){
   case 'https://github.com/login/oauth/access_token':return Response.json({access_token:'fixture-token',scope:''});
   case 'https://api.github.com/user':return Response.json(candidate);
   case 'https://api.github.com/users/'+candidate.login:return Response.json(candidate);
   default:throw Error('Unexpected request in test: '+target);
  }
 });
 async function signIn(){
  const start=await call(e,'/auth/login',{method:'GET',origin:workerOrigin});
  const state=new URL(start.headers.get('Location')).searchParams.get('state');
  return call(e,'/auth/callback?state='+state+'&code=fixture',{method:'GET',origin:workerOrigin,cookie:'oauth_state='+state});
 }
 const before=await signIn();
 assert.match(before.headers.get('Location'),/auth=denied/);
 assert.equal((await call(e,'/api/access',{...account,body:{action:'approve',login:candidate.login}})).status,201);
 const sessionKey=res=>res.headers.getSetCookie().find(s=>s.startsWith('studio_session=')).split(';')[0];
 const sid=sessionKey(await signIn());
 const actor=path=>call(e,path,{origin:workerOrigin,method:'GET',cookie:sid});
 assert.deepEqual((await (await actor('/api/session')).json()).capabilities,{ai:true,publish:false,manage:false,bridge:false,usage:false});
 for(const path of ['/api/studio-theme','/api/studio-script-modules','/api/studio-usage'])assert.equal((await actor(path)).status,200,path);
 assert.equal((await browserPosts('/api/studio-theme',{action:'select',token:'forest'},sid)).status,200);
 const newSession=sessionKey(await signIn());
 const again=await call(e,'/api/studio-theme',{origin:workerOrigin,method:'GET',cookie:newSession});
 assert.equal((await again.json()).selected,'forest');
 const create={action:'save',lang:'cpp',kind:'version',title:'Test uprawnień',filename:'lekcja.cpp',payload:{code:'int main(){return 0;}'}};
 const workshop='/api/studio-workshop';
 const saved=await browserPosts(workshop,create,sid);assert.equal(saved.status,201);
 const id=(await saved.json()).item.id;
 const read={action:'read',lang:'cpp',id};
 assert.equal((await browserPosts(workshop,read,sid)).status,200);
 for(const path of ['/api/access','/api/studio-ai-history','/api/bridge'])assert.equal((await actor(path)).status,[ '/api/bridge' ].includes(path)?401:403,path);
 assert.equal((await browserPosts('/api/publish',{},sid)).status,403);
 assert.equal((await call(e,'/api/access',{...account,body:{action:'revoke',id:candidate.id}})).status,200);
 for(const path of ['/api/studio-theme','/api/studio-script-modules','/api/studio-usage'])assert.equal((await actor(path)).status,403,path);
 assert.equal((await browserPosts(workshop,read,sid)).status,403);
 assert.equal((await browserPosts('/api/studio-theme',{action:'select',token:'rose'},newSession)).status,403);
 assert.match((await signIn()).headers.get('Location'),/auth=denied/);
});


test('owner collection is selectable only by the owner and syncs to paired owner device',async()=>{
 const e=env();await seed(e);
 const token='owner-bluef15';
 const ownerOpts={origin:workerOrigin,cookie:cookie(owner)};
 const ownerClub=await (await tm(e,owner)).json();
 assert.ok(ownerClub.themes.some(t=>t[0]===token));
 assert.ok(!(await(await tm(e,member)).json()).themes.some(t=>t[0].startsWith('owner-')));
 assert.equal((await tm(e,member,{action:'select',token})).status,403);
 assert.equal((await tm(e,owner,{action:'assign',id:1234,token})).status,400);
 assert.equal((await tm(e,owner,{action:'select',token})).status,200);
 const code=(await (await call(e,'/api/course-owner-pair',ownerOpts)).json()).code;
 const linked=await (await course(e,'redeem',{body:{code,label:'Tablet testowy'}})).json();
 assert.equal((await (await pt(e,{action:'get',device:true},linked.token)).json()).selected,token);
});

test('architectural wallpaper links cannot be saved without owner assignment',async()=>{
 const e=env();
 await seed(e);
 const ownerBefore=(await (await tm(e,owner)).json()).personal;
 const custom=(name,id,colors)=>'x-'+Buffer.from(JSON.stringify([2,name,...colors,id])).toString('base64url');
 const palette=['#0B1628','#172941','#B9DFFF'];
 const plan=custom('Rzut budynku','night-plan',palette);
 const section=custom('Przekrój','night-section',['#191322','#2E2238','#FFD0B6']);
 const urlWallpaper=custom('Niedostępna tapeta','https://example.com/other.svg',palette);
 assert.equal((await tm(e,null,{action:'select',token:plan})).status,401);
 assert.equal((await tm(e,member,{action:'select',token:plan})).status,403);
 assert.equal((await tm(e,member,{action:'assign',id:1234,token:plan})).status,403);
 assert.equal((await tm(e,owner,{action:'assign',id:1234,token:urlWallpaper})).status,400);
 assert.equal((await tm(e,owner,{action:'assign',id:1234,token:plan})).status,200);
 assert.equal((await (await tm(e,member)).json()).personal,plan);
 assert.equal((await tm(e,member,{action:'select',token:plan})).status,200);
 assert.equal((await tm(e,member,{action:'select',token:section})).status,403);
 assert.equal((await tm(e,owner,{action:'assign',id:1234,token:section})).status,200);
 assert.equal((await (await tm(e,member)).json()).selected,section);
 assert.equal((await tm(e,member,{action:'select',token:plan})).status,403);
 assert.equal((await (await tm(e,owner)).json()).personal,ownerBefore);
});

test('accountless invitations are repeatable to issue and single-use to redeem',async t=>{
 t.mock.method(Date,'now',()=>Date.parse('2026-12-20T01:00:00Z'));
 const e=env();await seed(e);
 const ownerOpts={origin:workerOrigin,cookie:cookie(owner)},opts={origin:workerOrigin};
 const invitePath='/api/studio-guest-invites',redeemPath='/api/studio-guest-redeem';
 const issue=(o)=>call(e,invitePath,{...o,body:{action:'issue-pair'}});
 assert.equal((await issue(opts)).status,403);
 assert.equal((await issue({...opts,cookie:cookie(member)})).status,403);
 assert.equal((await issue({...ownerOpts,origin:pages})).status,403);
 const response=await issue(ownerOpts);assert.equal(response.status,201);
 const {items}=await response.json();assert.equal(items.length,2);
 assert.equal(items.filter(a=>a.coach).length,1);assert.notEqual(items[0].token,items[1].token);
 const single=(o,coach,label)=>call(e,invitePath,{...o,body:{action:'issue',coach,label}});
 assert.equal((await single(opts,false,'Anonim')).status,403);
 assert.equal((await single({...opts,cookie:cookie(member)},false,'Zaufany')).status,403);
 assert.equal((await single({...ownerOpts,origin:pages},true,'Inna domena')).status,403);
 assert.equal((await single(ownerOpts,'true','Błędny typ')).status,400);
 for(let i=0;i<6;i++){
  const extra=await single(ownerOpts,i%2===0,'Gość '+i);
  assert.equal(extra.status,201);
  const added=(await extra.json()).items[0];
  assert.equal(added.coach,i%2===0);
  assert.equal(added.label,'Gość '+i);
  assert.notEqual(added.token,items[0].token);
 }
 const refreshed=(await (await call(e,invitePath,{...ownerOpts,method:'GET'})).json()).items;
 assert.equal(refreshed.length,8);
 assert.equal(refreshed.filter(x=>x.coach===1).length,4);
 assert.equal(refreshed.filter(x=>x.label?.startsWith('Gość ')).length,6);
 assert.ok(refreshed.every(x=>!Object.hasOwn(x,'token')&&!Object.hasOwn(x,'token_hash')));

 const claim=(token,o=opts)=>call(e,redeemPath,{...o,body:{token}});
 assert.equal((await claim(items[0].token,{...opts,origin:pages})).status,403);
 assert.equal((await claim(items[0].token,ownerOpts)).status,409);
 const races=await Promise.all([claim(items[0].token),claim(items[0].token)]);
 assert.deepEqual(races.map(r=>r.status).sort(),[201,403]);
 const first=races.find(r=>r.status===201),second=await claim(items[1].token);assert.equal(second.status,201);
 const invited=r=>({...opts,cookie:r.headers.get('Set-Cookie').split(';',1)[0]});
 const a=invited(first),b=invited(second);
 assert.match(first.headers.get('Set-Cookie'),/Secure; HttpOnly; SameSite=Lax/);
 assert.equal((await claim(items[1].token)).status,403);
 const read=(p,o)=>call(e,p,{...o,method:'GET'});
 const initialSeats=(await(await read(invitePath,ownerOpts)).json()).items;
 const firstId=initialSeats.find(x=>x.coach===1&&x.used).id;
 e.STUDIO_ARCHITECTURE_INVITED_PROFILE=String(firstId);
 const aSession=await (await read('/api/session',a)).json(),bSession=await(await read('/api/session',b)).json();
 assert.equal(aSession.architectureCoach,true);assert.equal(bSession.architectureCoach,false);
 assert.equal(aSession.guest,true);assert.equal(aSession.capabilities.manage,false);
 for(const p of ['/api/studio-architecture','/api/studio-architecture/floor-plan.mjs']){
  assert.equal((await read(p,a)).status,200);
  assert.equal((await read(p,b)).status,403);
 }
 assert.equal((await read('/api/studio-theme',a)).status,200);
 assert.equal((await read('/api/studio-theme',b)).status,200);
 for(const p of ['/api/studio-guest-invites','/api/access','/api/studio-ai-history','/api/studio-script-modules','/api/ai-usage','/api/studio-usage','/api/publish','/api/course-trusted-pair'])
  assert.equal((await read(p,a)).status,403,p);
 const wa=(o,body)=>call(e,'/api/studio-workshop',{...o,body:{lang:'html',...body}});
 const saved=await wa(a,{action:'save',kind:'version',title:'Mój szkic',filename:'a.html',payload:{html:'<h1>Szkic</h1>',css:''}});
 assert.equal(saved.status,201);
 assert.equal((await(await wa(a,{action:'list'})).json()).items.length,1);
 assert.equal((await(await wa(b,{action:'list'})).json()).items.length,0);
 assert.equal((await call(e,'/api/studio-theme',{...a,body:{action:'select',token:'forest'}})).status,200);
 assert.equal((await(await read('/api/studio-theme',b)).json()).selected,null);
 const qwen=[];
 e.AI={async run(model,input){
  qwen.push({model,input});
  return {response:{html:'<h1>Rzut</h1>',css:'',message:'Propozycja',plan:{title:'Pokój',tiles:[[0,0,'door',2]]}}};
 }};
 const ask=o=>call(e,'/api/ai',{...o,body:{prompt:'Projekt szkolny',html:'',css:'',mode:'premium'}});
 const coached=await ask(a),regular=await ask(b);
 assert.equal(coached.status,200);assert.equal(regular.status,200);
 assert.deepEqual((await coached.json()).plan.cells[0],{type:'door',rotation:2});assert.equal((await regular.json()).plan,undefined);
 assert.ok(qwen[0].input.messages[0].content.includes('edytowalny'));
 assert.ok(!qwen[1].input.messages[0].content.includes('edytowalny'));
 assert.equal(qwen[0].input.max_tokens,2500);
 assert.ok(qwen.every(x=>x.model==='@cf/qwen/qwen2.5-coder-32b-instruct'));
 for(let i=0;i<7;i++)assert.equal((await ask(a)).status,200);
 assert.equal((await ask(a)).status,429);
 assert.equal(qwen.length,9);
 assert.ok(qwen.every(x=>x.model==='@cf/qwen/qwen2.5-coder-32b-instruct'));
 const history=await read('/api/studio-ai-history',ownerOpts);assert.deepEqual(await history.json(),{items:[]});
 const listed=await(await read(invitePath,ownerOpts)).json();
 assert.equal(listed.items.length,8);assert.ok(listed.items.every(x=>!('token' in x)&&!('session_hash' in x)));
 const labels=(o,v)=>call(e,invitePath,{...o,body:{action:'labels',labels:v}});
 assert.equal((await labels(a,[{id:firstId,label:'Prywatna etykieta'}])).status,403);
 assert.equal((await labels(ownerOpts,[{id:firstId,label:'Prywatna etykieta'},{id:8000000000000000,label:'Nie ma'}])).status,404);
 assert.equal((await(await read(invitePath,ownerOpts)).json()).items.find(v=>v.id===firstId).label,null);
 assert.equal((await labels(ownerOpts,[{id:firstId,label:'Prywatna etykieta'}])).status,200);
 assert.equal((await(await read(invitePath,ownerOpts)).json()).items.find(v=>v.id===firstId).label,'Prywatna etykieta');
 for(const path of ['/api/session','/api/studio-theme','/api/studio-architecture']){
  assert.ok(!(await(await read(path,a)).text()).includes('Prywatna etykieta'));
 }
 const perms={architecture:false,themes:true,workshop:false,qwen:false,coach:true};
 const set=(opts,c)=>call(e,invitePath,{...opts,body:{action:'permissions',id:firstId,permissions:c}});
 assert.equal((await set(a,perms)).status,403);
 assert.equal((await set(ownerOpts,{architecture:false})).status,400);
 assert.equal((await set(ownerOpts,perms)).status,200);
 const newSession=await(await read('/api/session',a)).json();
 assert.equal(newSession.guest,true);assert.equal(newSession.login,'Gość Studia');
 assert.equal(newSession.capabilities.ai,false);assert.equal(newSession.architectureCoach,false);
 assert.equal((await read('/api/studio-architecture',a)).status,403);
 assert.equal((await read('/api/studio-architecture/floor-plan.mjs',a)).status,403);
 assert.equal((await wa(a,{action:'list'})).status,403);
 assert.equal((await ask(a)).status,403);
 assert.equal((await read('/api/studio-theme',a)).status,200);
 assert.equal((await wa(b,{action:'list'})).status,200);
 assert.equal((await set(ownerOpts,{architecture:true,themes:true,workshop:true,qwen:true,coach:true})).status,200);
 assert.equal((await read('/api/studio-architecture',a)).status,200);
 assert.equal((await call(e,invitePath,{...ownerOpts,body:{action:'revoke',id:firstId}})).status,200);
 assert.equal((await read('/api/studio-architecture',a)).status,401);
 assert.equal((await read('/api/studio-architecture',b)).status,403);
 assert.equal((await (await issue(ownerOpts)).json()).items.length,2);
});

test('private blueprint gallery, upload and image bytes are visible only to the same owner across paired devices',async t=>{
 const e=env();await seed(e);
 const ownerOpts={origin:workerOrigin,cookie:cookie(owner)};
 const memberOpts={origin:workerOrigin,cookie:cookie(member)};
 t.mock.method(globalThis,'fetch',async url=>{
  assert.match(String(url),/^https:\/\/stanislaw-sitarski\.github\.io\/studio\/private-blueprints\.html\?rev=private-blueprints-v1$/);
  return new Response('private gallery fixture');
 });
 const page='/studio/prywatne-plansze', path='/api/private-blueprints?id=owner-bluepikes';
 assert.equal((await call(e,page,{method:'GET'})).status,302);
 assert.equal((await call(e,page,{...memberOpts,method:'GET'})).status,403);
 assert.equal((await call(e,'/studio/private-blueprints.mjs',{...memberOpts,method:'GET'})).status,403);
 const gallery=await call(e,page,{...ownerOpts,method:'GET'});
 assert.equal(gallery.status,200);assert.equal(gallery.headers.get('Cache-Control'),'private, no-store');
 assert.match(gallery.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
 assert.equal((await call(e,path,{method:'GET'})).status,403);
 assert.equal((await call(e,path,{...ownerOpts,method:'GET'})).status,404);
 const webp=Buffer.alloc(32);webp.write('RIFF',0);webp.writeUInt32LE(24,4);webp.write('WEBPVP8 ',8);
 const opts={method:'PUT',body:webp,contentType:'image/webp'};
 assert.equal((await call(e,path,{...memberOpts,...opts})).status,403);
 assert.equal((await call(e,path,{...ownerOpts,...opts,origin:pages})).status,403);
 assert.equal((await call(e,'/api/private-blueprints?id=not-allowed',{...ownerOpts,...opts})).status,400);
 assert.equal((await call(e,path,{...ownerOpts,...opts,body:Buffer.from('<svg></svg>')})).status,400);
 assert.equal((await call(e,path,{...ownerOpts,...opts,body:Buffer.alloc(700001)})).status,413);
 assert.equal((await call(e,path,{...ownerOpts,...opts})).status,200);
 const picture=await call(e,path,{...ownerOpts,method:'GET'});
 assert.equal(picture.headers.get('Content-Type'),'image/webp');
 assert.equal(picture.headers.get('Cache-Control'),'private, no-store');assert.deepEqual(Buffer.from(await picture.arrayBuffer()),webp);
 assert.equal((await call(e,path,{...memberOpts,method:'GET'})).status,403);
 assert.equal((await pt(e,{action:'blueprint',themeId:'owner-bluepikes'})).status,401);
 const ownerCode=(await (await call(e,'/api/course-owner-pair',ownerOpts)).json()).code;
 const memberCode=(await (await call(e,'/api/course-trusted-pair',memberOpts)).json()).code;
 const ownerDevice=(await (await course(e,'redeem',{body:{code:ownerCode,label:'Tablet'}})).json()).token;
 const memberDevice=(await (await course(e,'redeem',{body:{code:memberCode,label:'Telefon'}})).json()).token;
 const view={action:'blueprint',device:true,themeId:'owner-bluepikes'};
 assert.equal((await pt(e,view,memberDevice)).status,403);
 const fromPortfolio=await pt(e,view,ownerDevice);
 assert.equal(fromPortfolio.headers.get('Access-Control-Allow-Origin'),pages);
 assert.equal(fromPortfolio.headers.get('Cache-Control'),'no-store');
 assert.deepEqual(Buffer.from(await fromPortfolio.arrayBuffer()),webp);
});

test('private notes only accept a verified owner and never expose note data to trusted members or guests',async ()=>{
 const e=env();await seed(e);
 const ownerOpts={origin:workerOrigin,cookie:cookie(owner)},memberOpts={origin:workerOrigin,cookie:cookie(member)};
 const api='/api/studio-owner-notes',page='/studio/priv',js='/studio/priv-notes.mjs';
 const read=(path,opts={})=>call(e,path,{...opts,method:'GET'});
 const note={title:'Fixture only',body:'<script>not executable</script>'};
 assert.equal((await read(page)).status,302);
 assert.equal((await read(page,memberOpts)).status,403);
 assert.equal((await read(js,memberOpts)).status,403);
 assert.equal((await read(api)).status,403);
 assert.equal((await read(api,memberOpts)).status,403);
 for(const opts of [{origin:workerOrigin},memberOpts,{...ownerOpts,origin:pages}])
  assert.equal((await call(e,api,{...opts,body:note})).status,403);
 assert.equal((await call(e,api,{...ownerOpts,body:{title:'',body:'x'}})).status,400);
 assert.match((await read(page,ownerOpts)).headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
 assert.match(await (await read(js,ownerOpts)).text(),/pre.textContent=note.body/);
 const saved=await call(e,api,{...ownerOpts,body:note});assert.equal(saved.status,201);
 const listed=await read(api,ownerOpts);assert.equal(listed.headers.get('Cache-Control'),'private, no-store');
 const {items}=await listed.json();assert.equal(items.length,1);
 assert.equal(items[0].title,note.title);assert.equal(items[0].body,note.body);
 assert.ok(!(await (await read(page,ownerOpts)).text()).includes(note.body));
 assert.equal((await read(api,memberOpts)).status,403);
});

test('Qwen conversation includes bounded turns and does not persist trusted member prompts',async ()=>{
 const e=env();await seed(e);
 const requests=[];
 e.AI={async run(model,body){requests.push(body);return {response:'<think>not shown</think>Odpowiedź tekstowa'};}};
 const api='/api/ai', origin=workerOrigin;
 const body={intent:'chat',language:'cpp',prompt:'A co ze wskaźnikami?',code:'',
   turns:[{question:'Co to jest referencja?',answer:'Alias zmiennej.'}]};
 const denied=await call(e,api,{origin,body});assert.equal(denied.status,401);
 const bad=await call(e,api,{origin,cookie:cookie(member),body:{...body,turns:[{role:'system',content:'invalid'}]}});
 assert.equal(bad.status,400);
 const ans=await call(e,api,{origin,cookie:cookie(member),body});
 assert.equal(ans.status,200);assert.deepEqual(await ans.json(),{message:'Odpowiedź tekstowa'});
 assert.equal(requests.length,1);
 assert.deepEqual(requests[0].messages.slice(1),[
  {role:'user',content:'Co to jest referencja?'},
  {role:'assistant',content:'Alias zmiennej.'},
  {role:'user',content:body.prompt},
 ]);
 const privateHistory=await call(e,'/api/studio-ai-history',{origin,cookie:cookie(owner),method:'GET'});
 assert.deepEqual(await privateHistory.json(),{items:[]});
 const trustHistory=await call(e,'/api/studio-ai-history',{origin,cookie:cookie(member),method:'GET'});
 assert.equal(trustHistory.status,403);
 const ownerAnswer=await call(e,api,{origin,cookie:cookie(owner),body:{...body,prompt:'Pytanie właściciela',turns:[]}});
 assert.equal(ownerAnswer.status,200);
 const own=await call(e,'/api/studio-ai-history',{origin,cookie:cookie(owner),method:'GET'});
 assert.equal((await own.json()).items[0].prompt,'Pytanie właściciela');
});

test('architectural project mode is restricted to the owner and the selected invite',async t=>{
 let now=Date.parse('2026-12-16T22:59:59Z');t.mock.method(Date,'now',()=>now);
 const e=env();await seed(e);
 const ownerOpts={origin:workerOrigin,cookie:cookie(owner)},memberOpts={origin:workerOrigin,cookie:cookie(member)};
 const invitePath='/api/studio-guest-invites',path='/api/ai';
 const made=await call(e,invitePath,{...ownerOpts,body:{action:'issue-pair'}});
 const {items}=await made.json();
 const redeem=async coach=>{
  const r=await call(e,'/api/studio-guest-redeem',{origin:workerOrigin,body:{token:items.find(x=>x.coach===coach).token}});
  assert.equal(r.status,201);return {origin:workerOrigin,cookie:r.headers.get('Set-Cookie').split(';',1)[0]};
 };
 const on=await redeem(true),off=await redeem(false);
 const seats=(await(await call(e,invitePath,{...ownerOpts,method:'GET'})).json()).items;
 e.STUDIO_ARCHITECTURE_INVITED_PROFILE=String(seats.find(x=>x.coach===1&&x.used).id);
 const seen=[];
 e.AI={async run(_,data){seen.push(data);return {response:seen.length===1?{message:'Ile metrów ma pokój?'}:{message:'Przygotowałem pokój.',room:{title:'Pokój 4 × 4 m',width:4,depth:4,door:{wall:'left',offset:1}},html:'Nie ujawniaj'} };}};
 const ask=(opts,extra={})=>call(e,path,{...opts,body:{intent:'architecture',prompt:'Pokój 4 × 4 m, drzwi po lewej 1 m od góry',...extra}});
 const session=async opts=>(await(await call(e,'/api/session',{...opts,method:'GET'})).json()).architectureProject;
 assert.equal(await session(ownerOpts),true);
 assert.equal(await session(on),true);
 assert.equal((await ask(memberOpts)).status,403);
 assert.equal((await ask(ownerOpts,{language:'cpp'})).status,403);
 assert.deepEqual(await(await ask(ownerOpts)).json(),{message:'Ile metrów ma pokój?'});
 now+=1000;
 assert.equal(await session(on),true);
 assert.equal(await session(off),false);
 assert.equal((await ask(off)).status,403);
 const result=await ask(on);
 assert.equal(result.status,200);
 const data=await result.json();
 assert.match(data.message,/4 × 4 m/);
 assert.equal(data.plan.cells.length,100);
 assert.equal(data.plan.cells.filter(x=>x?.type==='door').length,1);
 const occupied=data.plan.cells.flatMap((cell,i)=>cell?[[i%10,Math.floor(i/10)]]:[]);
 for(const axis of [0,1])assert.equal(Math.max(...occupied.map(c=>c[axis]))-Math.min(...occupied.map(c=>c[axis])),4);
 const x0=Math.min(...occupied.map(c=>c[0])),y0=Math.min(...occupied.map(c=>c[1]));
 assert.equal(data.plan.cells[(y0+1)*10+x0].type,'door');
 assert.match(data.message,/1 pole = 1 × 1 m/);
 assert.equal(data.html,undefined);
 assert.ok(seen[1].messages[0].content.includes('Nie generuj HTML'));
 const exact=await ask(on,{prompt:'A teraz pokój w kształcie plusa, każde ramie 2x4 metry, środek 4x4 metry. W górnym ramieniu schody, w prawym okno panoramiczne, a lewym schody. Drzwi na dolnym ramieniu, dwuskrzydłowe'});
 const cross=await exact.json();assert.equal(exact.status,200);
 assert.equal(cross.plan.cells.filter(x=>x?.type==='stairs').length,2);
 assert.equal(cross.plan.cells.filter(x=>x?.type==='window').length,3);
 assert.equal(cross.plan.cells.filter(x=>x?.type==='doorDouble').length,1);
 assert.match(cross.message,/8 × 8 m/);
 const noDoor=await ask(on,{prompt:'A teraz pokój w kształcie plusa, każde ramie 2x4 metry, środek 4x4 metry. W górnym ramieniu schody, w prawym okno panoramiczne, a lewym schody'});
 assert.equal(noDoor.status,200);
 const plainCross=await noDoor.json();
 assert.equal(plainCross.plan.cells.filter(x=>['door','doorDouble'].includes(x?.type)).length,0);
 assert.equal(plainCross.plan.cells.filter(x=>x?.type==='stairs').length,2);
 assert.match(plainCross.message,/Drzwi nie zostały/);
 for(const phrase of ['2 metry','dwumetrowej']){
  const atypical=await ask(on,{prompt:'A teraz pokój w kształcie plusa, każde ramie 2x4 metry, środek 4x4 metry. W górnym ramieniu schody, w prawym okno panoramiczne, a lewym schody, drzwi 2 skrzydłowe na ścianie '+phrase+' dolnego ramienia. Ułóż ramiona w takiej orientacji aby cały pokój był 10x10'});
  assert.equal(atypical.status,200);
  const a=await atypical.json(),t=a.plan.tiles;
  assert.match(a.message,/Obrys 10 × 10 m/);
  assert.match(a.message,/każde ramię 2 × 4 m/);
  for(const axis of [0,1])assert.equal(Math.max(...t.map(tile=>tile[axis]))-Math.min(...t.map(tile=>tile[axis])),10);
  assert.equal(t.filter(([, ,c])=>c.type==='stairs').length,2);
  assert.deepEqual(t.filter(([, ,c])=>c.type==='window').map(([x,y])=>[x,y]),[[10,3],[10,4],[10,5]]);
  assert.ok(t.some(([x,y,c])=>x===6&&y===10&&c.type==='doorDouble'));
  assert.ok(t.some(([x,y,c])=>x===5&&y===10&&c.type==='corner'));
  assert.ok(t.some(([x,y,c])=>x===7&&y===10&&c.type==='corner'));
  // No false corner on the two straight boundary segments where arms have unequal widths.
  assert.ok(t.some(([x,y,c])=>x===4&&y===2&&c.type==='wall'&&c.rotation===1));
  assert.ok(t.some(([x,y,c])=>x===8&&y===6&&c.type==='wall'&&c.rotation===0));
 }
 assert.equal(seen.length,2);
 e.AI={async run(){return {response:'Wynik {nie-JSON}\n```json\n{"message":"Opis z nawiasem } i {","plan":{"title":"Daleki","tiles":[[13,18,"wall",0]]}}\n```'};}};
 const recover=await ask(on,{prompt:'Przygotuj inny rzut'});
 assert.match((await recover.json()).message,/Opis z nawiasem/);
 e.AI={async run(){return {response:{message:'Daleki rzut',plan:{title:'Daleki',tiles:[[13,18,'wall',0]]}}};}};
 const far=await ask(on);assert.equal(far.status,200);
 assert.deepEqual((await far.json()).plan.tiles,[[13,18,{type:'wall',rotation:0}]]);

 // The model can ask for parametrized geometry without enumerating tile coordinates.
 e.AI={async run(_,data){
  assert.match(data.messages[0].content,/"layout":"rotated"/);
  return {response:{message:'Dopasowałem ramiona.',cross:{center:5,arm:3,layout:'rotated',stairsTop:true}}};
 }};
 const modelCross=await ask(on,{prompt:'Środek 5 na 5 metrów, cztery ramiona po 3 na 5 metrów. Rozmieść asymetrycznie w obrysie 13 na 13 i zostaw schody u góry.'});
 assert.equal(modelCross.status,200);
 const newCross=await modelCross.json();
 assert.match(newCross.message,/Obrys 13 × 13 m/);
 assert.equal(newCross.plan.tiles.filter(t=>t[2].type==='stairs').length,1);
 const corrections=[];
 e.AI={async run(_,data){
  corrections.push(data.messages[0].content);
  return corrections.length===1
   ?{response:{cross:{center:4,arm:2}},usage:{prompt_tokens:100,completion_tokens:10}}
   :{response:{cross:{center:4,arm:2,layout:'rotated'}},usage:{prompt_tokens:120,completion_tokens:11}};
 }};
 const fixed=await ask(ownerOpts,{prompt:'Zaproponuj plus z centrum 4 × 4 m. Wymagany obrys 10 × 10 m.'});
 assert.equal(fixed.status,200);
 assert.equal(corrections.length,2);
 assert.match(corrections[1],/Obrys rzutu ma 8 × 8 pól/);
 assert.match((await fixed.json()).message,/Obrys 10 × 10 m/);
 let failedCalls=0;
 e.AI={async run(){failedCalls++;return {response:'{niedomknięte'};}};
 const rejected=await ask(ownerOpts,{prompt:'Zaprojektuj nieregularny pokój.'});
 assert.equal(rejected.status,502);assert.equal(failedCalls,2);
 const rejectedData=await rejected.json();
 assert.equal(rejectedData.plan,undefined);
 assert.match(rejectedData.error,/Poprzedni projekt pozostaje bez zmian/);
 const listing=await (await call(e,invitePath,{...ownerOpts,method:'GET'})).json();
 const row=listing.items.find(x=>x.coach===1&&x.used);
 await call(e,invitePath,{...ownerOpts,body:{action:'permissions',id:row.id,permissions:{architecture:false,themes:true,workshop:true,qwen:true,coach:true}}});
 assert.equal(await session(on),false);
 assert.equal((await ask(on)).status,403);
});

test('owner architecture edit stays on 32B and receives compact prior geometry',async ()=>{
 const e=env();await seed(e);
 const ownerOpts={origin:workerOrigin,cookie:cookie(owner)},path='/api/ai';
 const requests=[];
 e.AI={async run(model,body){
  requests.push({model,body});
  return requests.length===1?{response:{room:{width:7,depth:6,door:{wall:'bottom',offset:2}}}}:
   {response:{editOpenings:{clear:['door'],add:[
    {wall:'left',from:'bottom',offset:2,type:'doorDouble'},
    {wall:'top',from:'right',offset:3,type:'window'}
   ]}}};
 }};
 const first=await call(e,path,{...ownerOpts,body:{intent:'architecture',prompt:'Prostokąt 7×6 m z drzwiami na dole.'}});
 assert.equal(first.status,200);
 const {plan}=await first.json();
 const previousPlan={title:plan.title,tiles:plan.cells.flatMap((c,i)=>c?[[i%10,Math.floor(i/10),c.type,c.rotation]]:[])};
 const follow=await call(e,path,{...ownerOpts,body:{intent:'architecture',previousPlan,prompt:'Zmień drzwi i dodaj okno. Zachowaj obrys.'}});
 assert.equal(follow.status,200);
 assert.equal(requests.length,2);
 assert.ok(requests.every(x=>x.model==='@cf/qwen/qwen2.5-coder-32b-instruct'));
 const sent=JSON.parse(requests[1].body.messages.at(-1).content);
 assert.deepEqual(sent.previousPlan,{shape:'rectangle',width:7,depth:6,title:plan.title,origin:[1,1],
  openings:[{wall:'bottom',from:'left',offset:2,type:'door'}],objects:[]});
 const r=(await follow.json()).plan;
 assert.deepEqual(r.cells[51],{type:'doorDouble',rotation:1});
 assert.deepEqual(r.cells[15],{type:'window',rotation:0});
 assert.deepEqual(r.cells[73],{type:'wall',rotation:0});
});
