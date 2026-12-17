import {handleGuestInvites} from './guest-invites.js';
import {handleWorkshop} from './private-workshop.js';
import {initThemeAccounts,cleanThemeAccounts,handleThemeAccounts} from './theme-accounts.js';
import {handleStudioAiData} from './studio-ai-data.js';
import {initQwenHistory,handleQwenHistory,pruneQwenHistory} from './qwen-conversation-history.js';
import {empty,forSync,merge} from '../assets/nauka-progress.mjs';

const days=86400000, retain=180*days, codeLife=10*60*1000;
const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const devicePattern=/^[0-9a-f]{64}$/;
const safeLabel=(value)=>typeof value==='string'?value.trim().replace(/[\p{C}]/gu,'').slice(0,40)||'Urządzenie':'Urządzenie';
const pairingPattern=/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/;
const enc=new TextEncoder();
const fullName='full-course-sync-v1';
const fullPath='/full-course';
const fullTracks=['html','cpp','sql','mixed'];
const validLesson=n=>Number.isSafeInteger(n)&&n>=1&&n<=100;
const fullEmpty=()=>Object.fromEntries(fullTracks.map(k=>[k,{done:[],last:null}]));
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keysAre=(v,keys)=>record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const uniqueSorted=values=>[...new Set(values)].sort((a,b)=>a-b);
function fullState(value){
 if(!keysAre(value,fullTracks))return null;
 const result={};
 for(const k of fullTracks){
  const track=value[k];
  if(!keysAre(track,['done','last'])||!Array.isArray(track.done)||track.done.length>100||
     !track.done.every(validLesson)||(track.last!==null&&!validLesson(track.last)))return null;
  result[k]={done:uniqueSorted(track.done),last:track.last};
 }
 return result;
}
function mergeFull(a,b){
 return Object.fromEntries(fullTracks.map(k=>[k,{
  done:uniqueSorted([...a[k].done,...b[k].done]),
  last:Math.max(a[k].last??0,b[k].last??0)||null,
 }]));
}
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const error=(message,status)=>json({error:message},status);
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const randomHex=length=>hex(crypto.getRandomValues(new Uint8Array(length)));
const codeText=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>alphabet[b&31]).join('');
async function hash(text){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(text))));}
const site='https://stanislaw-sitarski.github.io';
function cors(res,origin){
 const headers=new Headers(res.headers);
 headers.set('Access-Control-Allow-Origin',origin);
 headers.set('Access-Control-Allow-Methods','POST, OPTIONS');
 headers.set('Access-Control-Allow-Headers','Authorization, Content-Type');
 headers.set('Vary','Origin');
 headers.set('Cache-Control','no-store');
 return new Response(res.body,{status:res.status,headers});
}
async function limitedBody(req){
 if(!req.body)throw Error('Missing body');
 const reader=req.body.getReader(), chunks=[];
 let total=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  total+=value.byteLength;
  if(total>14000){await reader.cancel();return null;}
  chunks.push(value);
 }
 const bytes=new Uint8Array(total);let pos=0;
 for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.byteLength;}
 return new TextDecoder().decode(bytes);
}
export async function courseEndpoint(req,env,workerOrigin,{full=false}={}){
 const origin=req.headers.get('Origin');
 if(origin!==site&&origin!==workerOrigin)return error('Niedozwolone źródło.',403);
 if(req.method==='OPTIONS')return cors(new Response(null,{status:204}),origin);
 if(req.method!=='POST')return cors(error('Metoda niedozwolona.',405),origin);
 if(!env.PROGRESS_SYNC)return cors(error('Synchronizacja nie jest skonfigurowana.',503),origin);
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return cors(error('Oczekiwano JSON.',415),origin);
 let body;
 try {body=await limitedBody(req);if(body===null)return cors(error('Za duży zapis.',413),origin);}
 catch{return cors(error('Brak zapisu.',400),origin);}
 // CF-Connecting-IP is supplied on this Worker by Cloudflare. Persist only a short-lived bucket hash.
 const ip=req.headers.get('CF-Connecting-IP')||'unavailable';
 try{
   const stub=env.PROGRESS_SYNC.get(env.PROGRESS_SYNC.idFromName(full?fullName:'course-sync-v1'));
   const url='https://progress.invalid'+(full?fullPath:'/course');
   const result=await stub.fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':req.headers.get('Authorization')||'','X-Internal-Rate':await hash(String(Math.floor(Date.now()/days))+':'+ip)},body});
   return cors(result,origin);
 }catch{return cors(error('Synchronizacja jest chwilowo niedostępna.',503),origin);}
}

export const studioInvitePattern=/^[0-9a-f]{48}$/;
export function studioProgressAction(env,kind,payload){
 if(!env.PROGRESS_SYNC)return Promise.resolve(error('Parowanie i zaproszenia nie są skonfigurowane.',503));
 const space=kind==='invite'?'studio-invites-v1':'course-sync-v1';
 const stub=env.PROGRESS_SYNC.get(env.PROGRESS_SYNC.idFromName(space));
 return stub.fetch('https://progress.invalid/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
}

export class CourseProgress {
 constructor(ctx){
  this.storage=ctx.storage;this.sql=ctx.storage.sql;
  this.fullCourse=ctx.id?.name===fullName;
  this.sql.exec('CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, body TEXT NOT NULL, expires INTEGER NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS devices (hash TEXT PRIMARY KEY, profile TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, id TEXT NOT NULL UNIQUE, label TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS pairing (hash TEXT PRIMARY KEY, profile TEXT UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, expires INTEGER NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS rate (k TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL)');
  this.sql.exec('CREATE INDEX IF NOT EXISTS device_profiles ON devices(profile)');
  this.sql.exec('CREATE INDEX IF NOT EXISTS progress_expiry ON profiles(expires)');
  if(this.fullCourse)return;
  initThemeAccounts(this.sql);
  initQwenHistory(this.sql);
  this.sql.exec('CREATE TABLE IF NOT EXISTS studio_ai_daily (day TEXT PRIMARY KEY, calls INTEGER NOT NULL, measured INTEGER NOT NULL, input_tokens INTEGER NOT NULL, output_tokens INTEGER NOT NULL, neuron_micros INTEGER NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS studio_ai_history (id INTEGER PRIMARY KEY, created INTEGER NOT NULL, language TEXT NOT NULL, prompt TEXT NOT NULL, summary TEXT NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS studio_invites (hash TEXT PRIMARY KEY, target INTEGER UNIQUE NOT NULL, expires INTEGER NOT NULL)');

 }
 get(query,...args){return this.sql.exec(query,...args).toArray()[0];}
 limited(bucket,action,now,max){
  const slot=Math.floor(now/(action==='redeem'?600000:3600000));
  const key=action+':'+slot+':'+bucket;
  const r=this.get('SELECT hits FROM rate WHERE k=?',key);
  if(r&&r.hits>=max)return true;
  this.sql.exec('INSERT INTO rate VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET hits=hits+1',key,now+3600000);
  return false;
 }
 async startAlarm(){if(await this.storage.getAlarm()===null)await this.storage.setAlarm(Date.now()+3600000);}
 async alarm(){
  const now=Date.now();
  if(this.fullCourse){
   this.storage.transactionSync(()=>{
    this.sql.exec('DELETE FROM pairing WHERE expires<=?',now);
    this.sql.exec('DELETE FROM rate WHERE expires<=?',now);
    this.sql.exec('DELETE FROM profiles WHERE expires<=?',now);
   });
   const next=this.get('SELECT MIN(expires) AS ts FROM (SELECT expires FROM profiles UNION ALL SELECT expires FROM pairing UNION ALL SELECT expires FROM rate)')?.ts;
   if(next)await this.storage.setAlarm(Math.max(now+3600000,Math.min(next,now+days)));
   return;
  }
  this.storage.transactionSync(()=>{
   cleanThemeAccounts(this.sql,now);
   pruneQwenHistory(this.sql,now);
   this.sql.exec('DELETE FROM pairing WHERE expires<=?',now);
   this.sql.exec('DELETE FROM rate WHERE expires<=?',now);
   this.sql.exec('DELETE FROM studio_invites WHERE expires<=?',now);
   this.sql.exec('DELETE FROM profiles WHERE expires<=?',now);
   this.sql.exec('DELETE FROM studio_ai_daily WHERE day<?',new Date(now-2*days).toISOString().slice(0,10));
   this.sql.exec('DELETE FROM studio_ai_history WHERE created<?',now-30*days);
  });
  const next=this.get('SELECT MIN(expires) AS ts FROM (SELECT expires FROM profiles UNION ALL SELECT expires FROM studio_invites UNION ALL SELECT expires FROM theme_links UNION ALL SELECT expires FROM theme_sessions UNION ALL SELECT unixepoch(day)*1000+? AS expires FROM studio_ai_daily UNION ALL SELECT created+? AS expires FROM studio_ai_history UNION ALL SELECT created+? AS expires FROM qwen_history_turns)',3*days,30*days,30*days)?.ts;
  if(next)await this.storage.setAlarm(Math.max(now+3600000,Math.min(next,now+days)));
 }
 async invite(input){
  const {action,target}=input,now=Date.now();
  if(!Number.isSafeInteger(target)||target<1)return error('Nieprawidłowe konto GitHub.',400);
  if(action==='revoke'){this.sql.exec('DELETE FROM studio_invites WHERE target=?',target);return json({revoked:true});}
  if(action==='issue'){
    const token=randomHex(24),digest=await hash(token),expires=now+2*days;
    await this.startAlarm();
    return this.storage.transactionSync(()=>{
      if(this.limited('studio-owner','invite-issue',now,30))return error('Zbyt wiele zaproszeń. Spróbuj później.',429);
      this.sql.exec('INSERT INTO studio_invites VALUES(?,?,?) ON CONFLICT(target) DO UPDATE SET hash=excluded.hash,expires=excluded.expires',digest,target,expires);
      return json({token,expires},201);
    });
  }
  if(action==='consume'&&studioInvitePattern.test(input.token||'')){
    const digest=await hash(input.token);
    return this.storage.transactionSync(()=>{
      const invite=this.get('SELECT target FROM studio_invites WHERE hash=? AND target=? AND expires>?',digest,target,now);
      if(!invite)return error('Link nie pasuje do tego konta, wygasł albo był już użyty.',404);
      this.sql.exec('DELETE FROM studio_invites WHERE hash=?',digest);
      return json({accepted:true});
    });
  }
  return error('Nieznane polecenie zaproszenia.',400);
 }
 async accountPair(input,kind){
  if(!Number.isSafeInteger(input?.id)||input.id<1)return error('Nieprawidłowe konto.',400);
  const id=kind+':'+input.id,now=Date.now(),code=codeText(),digest=await hash(code);
  await this.startAlarm();
  return this.storage.transactionSync(()=>{
    if(this.limited(id,'account-pair',now,30))return error('Zbyt wiele kodów. Spróbuj później.',429);
    if(this.get('SELECT hash FROM pairing WHERE hash=?',digest))return error('Wygeneruj jeszcze jeden kod.',409);
    this.sql.exec('INSERT INTO profiles VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET expires=excluded.expires',id,JSON.stringify(empty()),now+retain);
    this.sql.exec('INSERT INTO pairing VALUES(?,?,?) ON CONFLICT(profile) DO UPDATE SET hash=excluded.hash,expires=excluded.expires',digest,id,now+codeLife);
    return json({code,expires:now+codeLife},201);
  });
 }
 limit(profile){return profile.startsWith('owner:')?null:2;}
 async manageOwner(input){
  if(!Number.isSafeInteger(input?.id)||input.id<1)return error('Nieprawidłowe konto.',400);
  const profile='owner:'+input.id;
  if(input.action==='list'){
    const devices=this.sql.exec('SELECT id,label,created,seen FROM devices WHERE profile=? ORDER BY created',profile).toArray();
    return json({devices,limit:null});
  }
  if(input.action==='remove'){
    if(typeof input.deviceId!=='string'||!/^[0-9a-f]{32}$/.test(input.deviceId))return error('Nieprawidłowe urządzenie.',400);
    this.sql.exec('DELETE FROM devices WHERE profile=? AND id=?',profile,input.deviceId);
    return json({removed:true});
  }
  return error('Nieznane polecenie.',400);
 }
 async fetch(req){
  if(req.method!=='POST')return error('Metoda niedozwolona.',405);
  const path=new URL(req.url).pathname;
  // Look at the actual named object, not a caller-supplied hint. Never let
  // authorization or routes from the legacy actor enter full-course storage.
  if((path===fullPath)!==this.fullCourse)return error('Nieznane polecenie.',404);
  let input;
  try {input=await req.json();}catch{return error('Nieprawidłowy JSON.',400);}
  if(!input||typeof input!=='object')return error('Brak polecenia.',400);
  if(path==='/studio-ai-data'){
    const result=this.storage.transactionSync(()=>handleStudioAiData(this.sql,input));
    if(input.action==='record'&&result.ok){try{await this.startAlarm();}catch{}}
    return result;
  }
  if(path==='/qwen-history'){
    const result=this.storage.transactionSync(()=>handleQwenHistory(this.sql,input));
    if(input.action==='record'&&result.ok){try{await this.startAlarm();}catch{}}
    return result;
  }
  if(path==='/guest-invites')return handleGuestInvites(this.storage,input);
  if(path==='/workshop')return handleWorkshop(this.sql,this.storage,input);
  if(path==='/theme-account')return handleThemeAccounts(this,input);
  if(path==='/invite')return this.invite(input);
  if(path==='/owner-pair')return this.accountPair(input,'owner');
  if(path==='/member-pair')return this.accountPair(input,'member');
  if(path==='/manage-owner')return this.manageOwner(input);
  if(path!=='/course'&&path!==fullPath)return error('Nieznane polecenie.',404);
  const full=this.fullCourse,{action}=input,now=Date.now();
  if(full&&(!record(input)||Object.keys(input).some(k=>!['action','progress','code','label'].includes(k))))
   return error('Nieprawidłowe dane synchronizacji pełnych kursów.',400);
  const bucket=req.headers.get('X-Internal-Rate')||'unavailable';
  const authorization=req.headers.get('Authorization')||'';
  const bearer=full?(/^Bearer ([0-9a-f]{64})$/i.exec(authorization)?.[1]||''):authorization.replace(/^Bearer /,'');
  const device=devicePattern.test(bearer)?await hash(bearer):null;
  const progress=full?(Object.hasOwn(input,'progress')?fullState(input.progress):fullEmpty()):forSync(input.progress??empty(),now);
  if(!progress)return error('Nieprawidłowy postęp pełnych kursów. Dopuszczalne są tylko zaliczenia i pozycja.',400);
  const label=full?'Urządzenie':safeLabel(input.label);
  let token,newDevice,code,pairHash;
  if(action==='create'||action==='redeem'){token=randomHex(32);newDevice=await hash(token);}
  if(action==='pair'){code=codeText();pairHash=await hash(code);}
  if(action==='redeem'){
    const selected=typeof input.code==='string'?input.code.replace(/[ -]/g,'').trim().toUpperCase():'';
    if(!pairingPattern.test(selected))return error('Wpisz poprawny kod parowania.',400);
    pairHash=await hash(selected);
  }
  if(action==='create'||action==='pair')await this.startAlarm();
  return this.storage.transactionSync(()=>{
    const auth=device?this.get('SELECT p.id,p.body FROM devices d JOIN profiles p ON d.profile=p.id WHERE d.hash=? AND p.expires>?',device,now):null;
    const mergeProfile=(profile,current)=>{
      const previous=JSON.parse(current);
      const state=full?mergeFull(fullState(previous)??fullEmpty(),progress):merge(forSync(previous,now),progress,now);
      this.sql.exec('UPDATE profiles SET body=?,expires=? WHERE id=?',JSON.stringify(state),now+retain,profile);
      return state;
    };
    if(action==='create'){
      if(this.limited(bucket,'create',now,60))return error('Zbyt wiele prób. Spróbuj później.',429);
      const id=randomHex(16);
      this.sql.exec('INSERT INTO profiles VALUES(?,?,?)',id,JSON.stringify(progress),now+retain);
      this.sql.exec('INSERT INTO devices VALUES(?,?,?,?,?,?)',newDevice,id,randomHex(16),label,now,now);
      return json({token,progress},201);
    }
    if(action==='redeem'){
      if(this.limited(bucket,'redeem',now,60))return error('Zbyt wiele prób. Spróbuj później.',429);
      const p=this.get('SELECT p.id,p.body FROM pairing c JOIN profiles p ON p.id=c.profile WHERE c.hash=? AND c.expires>? AND p.expires>?',pairHash,now,now);
      if(!p)return error('Kod wygasł, został użyty albo jest nieprawidłowy.',404);
      if(auth?.id===p.id)return error('To urządzenie jest już połączone.',409);
      const limit=full?2:this.limit(p.id);
      if(limit!==null&&this.get('SELECT COUNT(*) AS n FROM devices WHERE profile=?',p.id).n>=limit)return error(full?'Połączono już dwa urządzenia. Najpierw odłącz jedno z nich.':'Osiągnięto limit połączonych urządzeń. Odłącz jedno albo poproś właściciela o zmianę limitu.',409);
      this.sql.exec('DELETE FROM pairing WHERE hash=?',pairHash);
      this.sql.exec('INSERT INTO devices VALUES(?,?,?,?,?,?)',newDevice,p.id,randomHex(16),label,now,now);
      if(auth){
        this.sql.exec('DELETE FROM devices WHERE hash=?',device);
        if(!auth.id.includes(':')&&this.get('SELECT COUNT(*) AS n FROM devices WHERE profile=?',auth.id).n===0)this.sql.exec('DELETE FROM profiles WHERE id=?',auth.id);
      }
      return json({token,progress:mergeProfile(p.id,p.body)},201);
    }
    if(!['pair','sync','disconnect'].includes(action))return error('Nieznane polecenie.',400);
    if(!auth)return error('Połączenie wygasło. Połącz urządzenia ponownie.',401);
    if(action==='sync'){this.sql.exec('UPDATE devices SET seen=? WHERE hash=? AND seen<?',now,device,now-300000);return json({progress:mergeProfile(auth.id,auth.body)});}
    if(action==='disconnect'){
      this.sql.exec('DELETE FROM devices WHERE hash=?',device);
      if(!auth.id.includes(':')&&this.get('SELECT COUNT(*) AS n FROM devices WHERE profile=?',auth.id).n===0)this.sql.exec('DELETE FROM profiles WHERE id=?',auth.id);
      return json({disconnected:true});
    }
    if(this.limited(auth.id,'pair',now,12))return error('Zbyt wiele kodów. Spróbuj później.',429);
    if(this.get('SELECT hash FROM pairing WHERE hash=?',pairHash))return error('Wygeneruj jeszcze jeden kod.',409);
    this.sql.exec('INSERT INTO pairing VALUES(?,?,?) ON CONFLICT(profile) DO UPDATE SET hash=excluded.hash,expires=excluded.expires',pairHash,auth.id,now+codeLife);
    return json({code,expires:now+codeLife},201);
  });
 }
}
