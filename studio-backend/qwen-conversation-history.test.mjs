import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker from './worker.js';
import {CourseProgress} from './course-progress.js';
import {handleQwenHistory,initQwenHistory} from './qwen-conversation-history.js';
const origin='https://portfolio-www.stachu-sitarski.workers.dev';
const model='@cf/qwen/qwen2.5-coder-32b-instruct';
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
function db(){
 const database=new DatabaseSync(':memory:');
 database.exec('PRAGMA foreign_keys=ON');
 const sql={exec(q,...params){
  const stmt=database.prepare(q);
  if(/^\s*SELECT/i.test(q))return {toArray:()=>stmt.all(...params)};
  stmt.run(...params);return {toArray:()=>[]};
 }};
 let alarm=null;
 const storage={sql,transactionSync(fn){
  database.exec('BEGIN');try{const result=fn();database.exec('COMMIT');return result;}catch(e){database.exec('ROLLBACK');throw e;}
 },async getAlarm(){return alarm;},async setAlarm(ts){alarm=ts;}};
 return {sql,storage};
}
function env(){
 const values=new Map(), objects=new Map();
 return {
  objects,
  SESSIONS:{async get(key,{type}={}){const v=values.get(key);return v===undefined?null:type==='json'?JSON.parse(v):v;},async put(k,v){values.set(k,v);},async delete(k){values.delete(k);}},
  AI:{async run(name){assert.equal(name,model);return {response:'Odpowiedź testowa. <b>tekst</b>'};}},
  PROGRESS_SYNC:{idFromName(name){return name;},get(name){
   if(!objects.has(name)){
    const {storage}=db();objects.set(name,new CourseProgress({storage}));
   }
   return {fetch:(url,init)=>objects.get(name).fetch(new Request(url,init))};
  }}
 };
}
const mkCookie=character=>'studio_session='+character.repeat(72);
const newThread=()=>crypto.randomUUID();
const endpoint='/api/qwen-history';
async function req(e,path,{cookie,method='GET',body,site=origin}={}){
 const headers=new Headers({Origin:site});
 if(cookie)headers.set('Cookie',cookie);
 if(body!==undefined)headers.set('Content-Type','application/json');
 return worker.fetch(new Request(origin+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),e);
}
async function account(e,char,id,approved=true,login='user'+id){
 await e.SESSIONS.put('session:'+char.repeat(72),JSON.stringify({id,login}));
 if(approved)await e.SESSIONS.put('studio:ai-member:'+id,JSON.stringify({id,login}));
 return mkCookie(char);
}
async function turn(e,cookie,prompt,history,language='html'){
 return req(e,'/api/ai',{cookie,method:'POST',body:{prompt,history,intent:'chat',language,code:'',html:'',css:''}});
}
async function set(e,cookie,enabled=true){
 const ans=await req(e,endpoint,{cookie,method:'PUT',body:{enabled}});assert.equal(ans.status,200);return ans.json();
}
async function read(e,cookie,scope='html'){
 const ans=await req(e,endpoint+'?scope='+scope,{cookie});assert.equal(ans.status,200);assert.equal(ans.headers.get('Cache-Control'),'private, no-store');return ans.json();
}
test('consent off by default; no access via anonymous, unapproved, or foreign Origin', async()=>{
 const e=env(), cookie=await account(e,'b',700001), other=await account(e,'c',700002,false);
 assert.equal((await req(e,endpoint)).status,403);
 assert.equal((await req(e,endpoint,{cookie:other})).status,403);
 assert.equal((await req(e,endpoint,{cookie,method:'PUT',body:{enabled:true},site:'https://example.test'})).status,403);
 assert.deepEqual(await read(e,cookie),{enabled:false,revision:null,items:[],sync:true});
 assert.equal((await turn(e,cookie,'nie zapisuj',{thread:newThread(),revision:newThread()})).status,200);
 assert.equal((await read(e,cookie)).items.length,0);
});
test('isolated by stable account, not by device, login, owner or submitted target',async()=>{
 const e=env(), a=await account(e,'b',700001), aNew=await account(e,'e',700001,true,'renamed');
 const b=await account(e,'c',700002), owner=await account(e,'a',326405309,false,'stanislaw-sitarski');
 const consent=await set(e,a);
 const otherConsent=await set(e,b);
 await set(e,owner);
 const thread=newThread();
 assert.equal((await turn(e,a,'Ja: test',{revision:consent.revision,thread,principal:'github:700002'})).status,200);
 assert.equal((await turn(e,a,'C++ test',{revision:consent.revision,thread},'cpp')).status,200);
 assert.deepEqual((await read(e,aNew)).items.map(i=>i.question),['Ja: test']);
 assert.deepEqual((await read(e,aNew,'cpp')).items.map(i=>i.question),['C++ test']);
 assert.equal((await read(e,owner)).items.length,0);
 assert.equal((await read(e,b)).items.length,0);
 assert.equal((await turn(e,b,'obcy token',{revision:consent.revision,thread})).status,200);
 assert.equal((await turn(e,b,'własny zapis',{revision:otherConsent.revision,thread})).status,200);
 assert.deepEqual((await read(e,b)).items.map(i=>i.question),['własny zapis']);
 assert.deepEqual((await read(e,a)).items.map(i=>i.question),['Ja: test']);
 assert.equal((await req(e,endpoint+'?scope=architecture',{cookie:b})).status,403);
 assert.equal((await req(e,'/api/studio-ai-history',{cookie:a})).status,403);
 assert.equal((await req(e,'/api/studio-ai-history',{cookie:owner})).status,200);
 const erased=await req(e,endpoint,{cookie:b,method:'DELETE'});assert.equal(erased.status,200);
 assert.equal((await read(e,b)).items.length,0);
 assert.equal((await read(e,a)).items.length,1);
});
test('clear and reenable rotate consent so old requests cannot recreate history',async()=>{
 const e=env(), cookie=await account(e,'b',700001);
 const old=await set(e,cookie), thread=newThread();
 assert.equal((await turn(e,cookie,'usuń',{thread,revision:old.revision})).status,200);
 assert.equal((await read(e,cookie)).items.length,1);
 await req(e,endpoint,{cookie,method:'DELETE'});
 assert.equal((await turn(e,cookie,'spóźniona',{thread,revision:old.revision})).status,200);
 const active=await read(e,cookie);
 assert.equal(active.enabled,true);assert.notEqual(active.revision,old.revision);assert.equal(active.items.length,0);
 await set(e,cookie,false);const off=await read(e,cookie);assert.equal(off.enabled,false);
 const again=await set(e,cookie);
 assert.equal((await turn(e,cookie,'stara zgoda',{thread,revision:active.revision})).status,200);
 assert.equal((await turn(e,cookie,'nowa zgoda',{thread,revision:again.revision})).status,200);
 assert.deepEqual((await read(e,cookie)).items.map(i=>i.question),['nowa zgoda']);
 await e.SESSIONS.delete('studio:ai-member:700001');
 assert.equal((await req(e,endpoint,{cookie})).status,403);
});
test('named invitation can opt in; unnamed invitation and revoked invite cannot access history',async()=>{
 const e=env(), ns=e.PROGRESS_SYNC;
 const store=ns.get('studio-guest-invites-v1');
 const fake1='b'.repeat(64),fake2='a'.repeat(64),id1=8000000000000011,id2=8000000000000012;
 await store.fetch('https://progress.invalid/guest-invites',{method:'POST',body:JSON.stringify({action:'list'})});
 const sql=e.objects.get('studio-guest-invites-v1').sql;
 for(const [id,secret] of [[id1,fake1],[id2,fake2]])
  sql.exec('INSERT INTO guest_invites (id,session_hash,coach,expires) VALUES (?,?,0,?)',id,await digest(secret),Date.now()+86400000);
 sql.exec('INSERT INTO guest_invite_labels VALUES (?,?)',id1,'Symulowany profil');
 const eligible='studio_guest='+fake1, unnamed='studio_guest='+fake2;
 assert.equal((await req(e,endpoint,{cookie:unnamed})).status,403);
 assert.equal((await read(e,eligible)).sync,false);
 const active=await set(e,eligible);
 assert.equal((await turn(e,eligible,'pytanie gościa',{thread:newThread(),revision:active.revision})).status,200);
 assert.equal((await read(e,eligible)).items.length,1);
 await store.fetch('https://progress.invalid/guest-invites',{method:'POST',body:JSON.stringify({action:'revoke',id:id1})});
 assert.equal((await req(e,endpoint,{cookie:eligible})).status,403);
});
test('retention trims old data and only keeps latest 60 pairs',async()=>{
 const {sql}=db();initQwenHistory(sql);const now=Date.now();
 const {revision}=await handleQwenHistory(sql,{action:'enable'},now).json(), thread=newThread();
 for(let i=0;i<62;i++)await handleQwenHistory(sql,{action:'record',revision,scope:'html',thread,question:String(i),answer:'x'},now+i).json();
 const list=(await handleQwenHistory(sql,{action:'read',scope:'html'},now+62).json()).items;
 assert.equal(list.length,60);assert.equal(list[0].question,'2');
 assert.equal((await handleQwenHistory(sql,{action:'read',scope:'html'},now+31*86400000).json()).items.length,0);
});
