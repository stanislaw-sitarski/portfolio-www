import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker from './worker.js';
import {CourseProgress} from './course-progress.js';

const workerOrigin='https://portfolio-www.stachu-sitarski.workers.dev';
const pages='https://stanislaw-sitarski.github.io';
const fullPath='/api/full-course-progress', legacyPath='/api/course-progress', fullName='full-course-sync-v1';
const empty=()=>Object.fromEntries(['html','cpp','sql','mixed'].map(k=>[k,{done:[],last:null}]));
function fixture(){
 const objects=new Map();
 function actor(name){
  if(objects.has(name))return objects.get(name);
  const db=new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  let alarm=null;
  const target=new CourseProgress({id:{name},storage:{
   sql:{exec(q,...params){const rows=db.prepare(q).all(...params);return {toArray(){return rows;}};}},
   transactionSync(fn){db.exec('BEGIN');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}},
   async getAlarm(){return alarm;},async setAlarm(v){alarm=v;},
  }});
  const substance={db,target};
  objects.set(name,substance);
  return substance;
 }
 return {actor,env:{PROGRESS_SYNC:{idFromName:name=>name,get(name){return {fetch(url,options){return actor(name).target.fetch(new Request(url,options));}};}}}};
}
const post=(f,action,{path=fullPath,token,origin=pages,method='POST',contentType='application/json',body,raw,authorization}={})=>{
 const headers={Origin:origin,'Content-Type':contentType,'CF-Connecting-IP':'192.0.2.1'};
 if(token)headers.Authorization='Bearer '+token;
 if(authorization)headers.Authorization=authorization;
 return worker.fetch(new Request(workerOrigin+path,{method,headers,body:['GET','OPTIONS','HEAD'].includes(method)?undefined:raw??JSON.stringify({...body,action})}),f.env);
};
const checked=async (promise,status)=>{const response=await promise;assert.equal(response.status,status,await response.clone().text());return response.json();};

test('anonymous phone and desktop merge the union and the greatest lesson position, not drafts',async()=>{
 const f=fixture(), first={...empty(),html:{done:[5,1,1],last:9},sql:{done:[100],last:100}};
 const phone=await checked(post(f,'create',{body:{label:'not-for-storage',progress:first}}),201);
 assert.match(phone.token,/^[0-9a-f]{64}$/);
 assert.deepEqual(phone.progress.html,{done:[1,5],last:9});
 const {db}=f.actor(fullName);
 assert.notEqual(db.prepare('SELECT hash FROM devices').get().hash,phone.token);
 assert.equal(db.prepare('SELECT label FROM devices').get().label,'Urządzenie');
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='studio_invites'").get().n,0);
 const pairing=await checked(post(f,'pair',{token:phone.token}),201);
 assert.match(pairing.code,/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/);
 assert.notEqual(db.prepare('SELECT hash FROM pairing').get().hash,pairing.code);
 const pretty=pairing.code.toLowerCase().replace(/^(.{5})/,'$1-');
 const desktop=await checked(post(f,'redeem',{body:{code:pretty,progress:{...empty(),html:{done:[8,5],last:4},cpp:{done:[2],last:4}}}}),201);
 const wanted={...empty(),html:{done:[1,5,8],last:9},cpp:{done:[2],last:4},sql:{done:[100],last:100}};
 assert.notEqual(desktop.token,phone.token);
 assert.deepEqual(desktop.progress,wanted);
 assert.deepEqual(await checked(post(f,'sync',{token:phone.token}),200),{progress:wanted});
 assert.deepEqual(JSON.parse(db.prepare('SELECT body FROM profiles').get().body),wanted);
 await checked(post(f,'redeem',{body:{code:pairing.code}}),404);
 const extra=(await checked(post(f,'pair',{token:phone.token}),201)).code;
 await checked(post(f,'redeem',{body:{code:extra}}),409);
 assert.deepEqual(await checked(post(f,'disconnect',{token:desktop.token}),200),{disconnected:true});
 await checked(post(f,'sync',{token:desktop.token}),401);
 const other=await checked(post(f,'redeem',{body:{code:extra}}),201);
 assert.deepEqual(other.progress,wanted);
 await checked(post(f,'disconnect',{token:other.token}),200);
 await checked(post(f,'disconnect',{token:phone.token}),200);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM profiles').get().n,0);
});

test('full progress rejects free text, oversized/invalid values and legacy shapes',async()=>{
 const f=fixture();
 for(const progress of [null,[],{}, {done:[],drafts:{},started:0},
  {...empty(),html:{done:[1],last:1,draft:'nie przesyłaj'}},
  {...empty(),sql:{done:['1'],last:1}},
  {...empty(),cpp:{done:[0],last:2}},
  {...empty(),cpp:{done:[2.5],last:4}},
  {...empty(),mixed:{done:[2],last:101}},
  {...empty(),html:{done:Array(101).fill(1),last:100}},
  {...empty(),other:{done:[1],last:1}}
 ])await checked(post(f,'create',{body:{progress}}),400);
 await checked(post(f,'create',{body:{draft:'treść'}}),400);
 const max={done:Array.from({length:100},(_,i)=>i+1),last:100};
 await checked(post(f,'create',{body:{progress:{html:max,cpp:max,sql:max,mixed:max}}}),201);
 assert.equal(f.actor(fullName).db.prepare('SELECT COUNT(*) AS n FROM profiles').get().n,1);
});

test('worker routes full pairing only into the full actor and cannot cross-use codes or tokens',async()=>{
 const f=fixture();
 const a=await checked(post(f,'create'),201);
 const b=await checked(post(f,'create',{path:legacyPath}),201);
 const A=await checked(post(f,'pair',{token:a.token}),201);
 const B=await checked(post(f,'pair',{path:legacyPath,token:b.token}),201);
 await checked(post(f,'sync',{path:legacyPath,token:a.token}),401);
 await checked(post(f,'sync',{token:b.token}),401);
 await checked(post(f,'redeem',{path:legacyPath,body:{code:A.code}}),404);
 await checked(post(f,'redeem',{body:{code:B.code}}),404);
 for(const wrong of ['/course','/owner-pair','/manage-owner','/invite','/theme-account','/qwen-history']){
  const target=f.actor(fullName).target;
  const r=await target.fetch(new Request('https://progress.invalid'+wrong,{method:'POST',body:'{}'}));
  assert.equal(r.status,404);
 }
 const wrong=await f.actor('course-sync-v1').target.fetch(new Request('https://progress.invalid/full-course',{method:'POST',body:'{"action":"create"}'}));
 assert.equal(wrong.status,404);
 await checked(post(f,'redeem',{body:{code:A.code}}),201);
 await checked(post(f,'redeem',{path:legacyPath,body:{code:B.code}}),201);
});

test('pairing code is rotated, consumed once during a concurrent redemption, and times out after ten minutes',async t=>{
 const f=fixture();
 let now=Date.UTC(2026,11,17,11);
 t.mock.method(Date,'now',()=>now);
 const {token}=await checked(post(f,'create'),201);
 const first=(await checked(post(f,'pair',{token}),201)).code;
 const second=await checked(post(f,'pair',{token}),201);
 assert.equal(second.expires-now,600000);
 await checked(post(f,'redeem',{body:{code:first}}),404);
 const results=await Promise.all([post(f,'redeem',{body:{code:second.code}}),post(f,'redeem',{body:{code:second.code}})]);
 assert.deepEqual(results.map(r=>r.status).sort(),[201,404]);
 const {token:desktop}=await results.find(r=>r.status===201).json();
 await checked(post(f,'disconnect',{token:desktop}),200);
 const expiry=await checked(post(f,'pair',{token}),201);
 now=expiry.expires;
 await checked(post(f,'redeem',{body:{code:expiry.code}}),404);
 now+=180*86400000;
 await checked(post(f,'sync',{token}),401);
 await f.actor(fullName).target.alarm();
 assert.equal(f.actor(fullName).db.prepare('SELECT COUNT(*) AS n FROM profiles').get().n,0);
 assert.equal(f.actor(fullName).db.prepare('SELECT COUNT(*) AS n FROM devices').get().n,0);
});

test('full worker endpoint applies CORS, JSON, body limits and explicit bearer',async()=>{
 const f=fixture();
 const preflight=await post(f,'sync',{method:'OPTIONS'});
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),pages);
 assert.equal(preflight.headers.get('Cache-Control'),'no-store');
 assert.equal((await post(f,'create',{origin:'https://example.test'})).status,403);
 assert.equal((await post(f,'sync',{method:'GET'})).status,405);
 assert.equal((await post(f,'create',{contentType:'text/plain'})).status,415);
 assert.equal((await post(f,'create',{raw:'x'.repeat(14001)})).status,413);
 assert.equal((await post(f,'create',{raw:'{wrong'})).status,400);
 const {token}=await checked(post(f,'create',{origin:workerOrigin}),201);
 await checked(post(f,'sync',{authorization:token}),401);
 await checked(post(f,'sync',{token}),200);
});
