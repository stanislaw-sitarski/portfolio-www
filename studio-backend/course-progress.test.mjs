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
 assert.equal(memberData.neuronsEstimate,276.484);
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
