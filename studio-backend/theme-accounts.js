import {readPrivateBlueprint} from './private-blueprints.js';
const ownerCatalog = [
 [
  "owner-pitstop",
  "Nocny pit stop",
  "Grafit, bursztyn i dyskretne pasy boksu."
 ],
 [
  "owner-hangar",
  "Hangar po zmroku",
  "Grafit morski i zielonkawe światło hangaru."
 ],
 [
  "owner-rally",
  "Leśny rajd",
  "Mokra zieleń i jasnozielone odblaski."
 ],
 [
  "owner-circuit",
  "Fioletowy obwód",
  "Śliwkowe panele i lawendowe ścieżki."
 ],
 [
  "owner-terminalsql",
  "Terminal SQL",
  "Czarny granat i miętowy tekst terminala."
 ],
 [
  "owner-bluef15",
  "Blueprint · F-15",
  "Dekoracyjna sylwetka F-15 na grafitowo-błękitnej siatce."
 ],
 [
  "owner-blueb52",
  "Blueprint · B-52",
  "Szeroka, dekoracyjna sylwetka z chłodnym turkusem."
 ],
 [
  "owner-blue747",
  "Blueprint · Boeing 747",
  "Dekoracyjny kontur szerokokadłubowego samolotu."
 ],
 [
  "owner-bluef14",
  "Blueprint · F-14",
  "Dekoracyjna sylwetka na siatce w kolorze indygo."
 ],
 [
  "owner-blueconcorde",
  "Blueprint · Concorde",
  "Smukły dekoracyjny kontur i jasny cyjan."
 ],
 [
  "owner-bluerally",
  "Blueprint · Audi Sport quattro S1 E2",
  "Rzuty rajdówki i opisane wymiary ogólne."
 ],
 [
  "owner-bluepikes",
  "Blueprint · Pikes Peak",
  "Przebieg trasy wyścigu i profil wysokości."
 ],
 [
  "owner-bluewheel",
  "Blueprint · Simracing",
  "Baza z obudową i niedużym przekrojem."
 ],
 [
  "owner-bluerunway",
  "Blueprint · Pas startowy",
  "Stylizowane oznaczenia pasa, z białoniebieskim światłem."
 ]
];
const ownerTokens=new Set(ownerCatalog.map(([id])=>id));
const themeCatalog = [
  ['default', 'Spectrum', 'Oryginalny wygląd.'],
  ['ocean','Głęboki ocean','Granatowe tło i turkusowe akcenty.'],
  ['paper','Jasny papier','Jasne tło i ciemne, czytelne litery.'],
  ['contrast','Wysoki kontrast','Czarne tło, biały tekst i żółte akcenty.'],
  ['forest','Leśny mech','Ciemna zieleń i jasnozielone akcenty.'],
  ['ember','Żar','Ciepłe brązy i pomarańczowe akcenty.'],
  ['violet','Fioletowa noc','Śliwkowe tło i lawendowe akcenty.'],
  ['ice','Błękitny świt','Jasny błękit i granatowe akcenty.'],
  ['rose','Różowy kwarc','Pudrowy róż i śliwkowe akcenty.'],
 ];

const portfolio='https://stanislaw-sitarski.github.io';
const verifiedOwner=326405309;
const ownerTheme='x-WzIsIk5vY255IHByemVqYXpkIFM4IiwiIzA5MGYxZCIsIiMxMDFiMmMiLCIjODRkZmZmIiwic3RhY2h1LW5pZ2h0Il0';
const codes=/^[a-f0-9]{64}$/;
export const themeChallenge=c=>typeof c==='string'&&codes.test(c);
const basic=new Set(themeCatalog.map(([id])=>id));
const selectable=(id,token)=>basic.has(token)||(id===verifiedOwner&&ownerTokens.has(token));
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const fail=(message,status)=>json({error:message},status);
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const secret=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async v=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))));
const validId=id=>Number.isSafeInteger(id)&&id>0;
const goodColor=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c);
function lum(value){return [0,2,4].map((n,i)=>{const c=parseInt(value.slice(n+1,n+3),16)/255;return (c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*[.2126,.7152,.0722][i]}).reduce((a,b)=>a+b,0);}
function passes(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5;}
export function validIndividualTheme(token){
 if(typeof token!=='string'||!/^x-[A-Za-z0-9_-]{1,400}$/.test(token))return false;
 try{
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(token.slice(2).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
  if(!Array.isArray(data)||!((data[0]===1&&data.length===5)||(data[0]===2&&data.length===6&&['stachu-night','night-plan','night-section'].includes(data[5]))))return false;
  const [ver,name,base,panel,accent]=data;
  if(typeof name!=='string'||!name.trim()||name.length>44||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(name))return false;
  if(![base,panel,accent].every(goodColor)||![base,panel].every(c=>passes(c,accent)))return false;
  const text=ver===2?['#ffffff']:['#ffffff','#151515'];
  return text.some(ink=>[base,panel].every(c=>passes(c,ink)));
 }catch{return false;}
}
function cors(response){
 const headers=new Headers(response.headers);
 headers.set('Access-Control-Allow-Origin',portfolio);
 headers.set('Access-Control-Allow-Headers','Content-Type, Authorization');
 headers.set('Access-Control-Allow-Methods','POST, OPTIONS');
 headers.set('Vary','Origin');headers.set('Cache-Control','no-store');
 return new Response(response.body,{status:response.status,headers});
}
async function smallBody(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')||!req.body)throw Error();
 const reader=req.body.getReader(),chars=new TextDecoder();let size=0,text='';
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;
 if(size>2048){await reader.cancel();throw Error();}text+=chars.decode(value,{stream:true});}
 return JSON.parse(text+chars.decode());
}
function actor(env,operation,input) {
 if(!env.PROGRESS_SYNC)return Promise.resolve(fail('Synchronizacja motywów jest niedostępna.',503));
 const stub=env.PROGRESS_SYNC.get(env.PROGRESS_SYNC.idFromName('course-sync-v1'));
 return stub.fetch('https://progress.invalid/theme-account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation,...input})});
}
export async function connectThemePortfolio(env,id,challenge) {
 const base=new URL('/',portfolio);
 if(!validId(id)||!themeChallenge(challenge))return base.href;
 const issued=await actor(env,'issue',{id,challenge});
 if(issued.ok){
  const {code}=await issued.json();
  if(themeChallenge(code))base.hash='theme-connect='+code;
 }
 if(!base.hash)base.hash='theme-connect=error';
 return base.href;
}
export async function studioThemeEndpoint(req,env,session,origin,manage,canUse){
 if(!validId(session?.id))return fail('Zaloguj się ponownie przez GitHub.',401);
 if(req.method==='GET')return actor(env,'get',{id:session.id});
 if(req.method!=='POST'||req.headers.get('Origin')!==origin)return fail('Niedozwolone żądanie.',403);
 let data;try{data=await smallBody(req);}catch{return fail('Niepoprawne dane.',400);}
 if(data?.action==='select')return actor(env,'select',{id:session.id,token:data.token});
 if(data?.action!=='assign'||!manage||session.id!==verifiedOwner)return fail('Tylko właściciel może przypisywać motywy.',403);
 if(!validId(data.id)||!(await canUse(data.id)))return fail('Wybierz zaakceptowane konto.',400);
 if(data.token!==null&&!validIndividualTheme(data.token))return fail('Wklej prawidłowy link do motywu indywidualnego.',400);
 return actor(env,'assign',{id:data.id,token:data.token});
}
export async function portfolioThemeEndpoint(req,env,canUse){
 if(req.headers.get('Origin')!==portfolio)return fail('Niedozwolone źródło.',403);
 if(req.method==='OPTIONS')return cors(new Response(null,{status:204}));
 if(req.method!=='POST')return cors(fail('Niedozwolona metoda.',405));
 let input;try{input=await smallBody(req);}catch{return cors(fail('Niepoprawne dane.',400));}
 const action=input?.action;
 if(action==='redeem'){
  if(!themeChallenge(input.code)||!themeChallenge(input.verifier))return cors(fail('Nieprawidłowe połączenie.',400));
  const checked=await actor(env,'inspect-code',{code:input.code,verifier:input.verifier});
  if(!checked.ok)return cors(checked);
  const {id}=await checked.json();
  if(!(await canUse(id)))return cors(fail('To konto nie ma dostępu.',403));
  return cors(await actor(env,'redeem',{id,code:input.code,verifier:input.verifier}));
 }
 if(!['get','select','disconnect','blueprint'].includes(action))return cors(fail('Nieznane żądanie.',400));
 const token=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');
 if(!themeChallenge(token))return cors(fail('Konto nie jest połączone.',401));
 const device=input.device===true;
 const checked=await actor(env,'inspect-token',{token,device});
 if(!checked.ok)return cors(checked);
 const {id}=await checked.json();
 if(!(await canUse(id)))return cors(fail('To konto nie ma dostępu.',403));
 if(action==='blueprint')return cors(id===verifiedOwner?await readPrivateBlueprint(env,input.themeId):fail('Plansze są dostępne tylko dla właściciela.',403));
 if(action==='disconnect')return device?cors(fail('Odłącz urządzenie w „Na lekcję”.',403)):cors(await actor(env,'disconnect',{id,token}));
 return cors(await actor(env,action,{id,token:action==='select'?input.token:undefined}));
}
export function initThemeAccounts(sql){
 sql.exec('CREATE TABLE IF NOT EXISTS theme_accounts (id INTEGER PRIMARY KEY, personal TEXT, selected TEXT)');
 sql.exec('CREATE TABLE IF NOT EXISTS theme_links (hash TEXT PRIMARY KEY, id INTEGER NOT NULL, challenge TEXT NOT NULL, expires INTEGER NOT NULL)');
 sql.exec('CREATE TABLE IF NOT EXISTS theme_sessions (hash TEXT PRIMARY KEY, id INTEGER NOT NULL, expires INTEGER NOT NULL)');
}
export function cleanThemeAccounts(sql,now){
 sql.exec('DELETE FROM theme_links WHERE expires<=?',now);
 sql.exec('DELETE FROM theme_sessions WHERE expires<=?',now);
}
export async function handleThemeAccounts(ctx,input) {
 const now=Date.now(),{operation,id,token,device}=input;
 const get=(q,...args)=>ctx.get(q,...args);
 const view=()=>{
  const row=get('SELECT personal,selected FROM theme_accounts WHERE id=?',id);
  const personal=row?.personal||(id===verifiedOwner?ownerTheme:null);
  const selected=row?.selected&&(selectable(id,row.selected)||row.selected===personal)?row.selected:personal;
  return {personal,selected:selected||null,themes:id===verifiedOwner?[...ownerCatalog,...themeCatalog]:themeCatalog};
 };
 if(operation==='inspect-token'){
  if(!themeChallenge(token))return fail('Konto nie jest połączone.',401);
  const h=await digest(token);
  if(device===true){
   const item=get('SELECT p.id FROM devices d JOIN profiles p ON p.id=d.profile WHERE d.hash=? AND p.expires>?',h,now);
   const match=/^(owner|member):([0-9]+)$/.exec(item?.id||'');
   const n=Number(match?.[2]);
   if(!validId(n)||(match[1]==='owner')!==(n===verifiedOwner))return fail('Urządzenie nie jest przypisane do konta Studio.',401);
   return json({id:n});
  }
  const row=get('SELECT id FROM theme_sessions WHERE hash=? AND expires>?',h,now);
  return row?json({id:row.id}):fail('Połączenie z kontem wygasło.',401);
 }
 if(['inspect-code','redeem'].includes(operation)){
  if(!themeChallenge(input.code)||!themeChallenge(input.verifier))return fail('Nieprawidłowe połączenie.',400);
  const h=await digest(input.code), challenge=await digest(input.verifier);
  if(operation==='inspect-code'){
   const row=get('SELECT id FROM theme_links WHERE hash=? AND challenge=? AND expires>?',h,challenge,now);
   return row?json({id:row.id}):fail('Połączenie wygasło lub było już użyte.',401);
  }
  if(!validId(id))return fail('Nieprawidłowe konto.',400);
  const credential=secret(), hashed=await digest(credential);
  return ctx.storage.transactionSync(()=>{
   if(!get('SELECT id FROM theme_links WHERE hash=? AND id=? AND challenge=? AND expires>?',h,id,challenge,now))return fail('Połączenie wygasło lub było już użyte.',401);
   ctx.sql.exec('DELETE FROM theme_links WHERE hash=?',h);
   ctx.sql.exec('INSERT INTO theme_sessions VALUES(?,?,?)',hashed,id,now+30*86400000);
   return json({credential,...view()},201);
  });
 }
 if(!validId(id))return fail('Nieprawidłowe konto.',400);
 if(operation==='get')return json(view());
 if(operation==='assign'){
  if(token!==null&&!validIndividualTheme(token))return fail('Nieprawidłowy motyw.',400);
  ctx.sql.exec('INSERT INTO theme_accounts VALUES(?,?,NULL) ON CONFLICT(id) DO UPDATE SET personal=excluded.personal,selected=NULL',id,token);
  return json(view());
 }
 if(operation==='select'){
  if(typeof token!=='string'||(!selectable(id,token)&&token!==view().personal))return fail('Motyw nie jest przypisany do tego konta.',403);
  ctx.sql.exec('INSERT INTO theme_accounts VALUES(?,NULL,?) ON CONFLICT(id) DO UPDATE SET selected=excluded.selected',id,token);
  return json(view());
 }
 if(operation==='issue'&&themeChallenge(input.challenge)){
  const code=secret(),h=await digest(code);
  await ctx.startAlarm();
  return ctx.storage.transactionSync(()=>{
   if(ctx.limited('theme:'+id,'theme-connect',now,30))return fail('Zbyt wiele prób połączenia.',429);
   ctx.sql.exec('INSERT INTO theme_links VALUES(?,?,?,?)',h,id,input.challenge,now+5*60000);
   return json({code},201);
  });
 }
 if(operation==='disconnect'&&themeChallenge(token)){
  const h=await digest(token);ctx.sql.exec('DELETE FROM theme_sessions WHERE hash=? AND id=?',h,id);
  return json({disconnected:true});
 }
 return fail('Nieznane żądanie.',400);
}
