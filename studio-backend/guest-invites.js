import {scheduledGuestSeats} from '../_studio-private/guest-bootstrap.js';
const day=86400000;
export const guestSessionSeconds=30*24*3600;
export const guestSecretPattern=/^[a-f0-9]{64}$/;
const scopes=['architecture','themes','workshop','qwen','coach'];
const defaults=(row)=>({architecture:true,themes:true,workshop:true,qwen:true,coach:row.coach===1});
function inviteScopes(row){
 try{
  const parsed=JSON.parse(row.permissions);
  if(scopes.every(key=>typeof parsed?.[key]==='boolean'))return Object.fromEntries(scopes.map(key=>[key,parsed[key]]));
 }catch{}
 return defaults(row);
}
const fixedSession=(row)=>({id:row.id,login:'Gość Studia',kind:'guest-invite',historyProfile:!!row.label,permissions:inviteScopes(row)});
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const randomSecret=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async token=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))));
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const error=(message,status)=>json({error:message},status);
const validLabel=label=>typeof label==='string'&&label.length<=48&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(label);
const validId=id=>Number.isSafeInteger(id)&&id>=8000000000000000;
function guestId(){
 const b=crypto.getRandomValues(new Uint8Array(6));
 return 8000000000000000+b.reduce((a,v)=>a*256+v,0);
}
export function guestInviteAction(env,input){
 if(!env.PROGRESS_SYNC)return Promise.resolve(error('Zaproszenia są chwilowo niedostępne.',503));
 const obj=env.PROGRESS_SYNC.get(env.PROGRESS_SYNC.idFromName('studio-guest-invites-v1'));
 return obj.fetch('https://progress.invalid/guest-invites',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
}
export function initializeScheduledSeats(storage,batch,now){
 if(!batch||now<batch.startsAt)return;
 const sql=storage.sql;
 sql.exec('CREATE TABLE IF NOT EXISTS guest_invite_batches (name TEXT PRIMARY KEY)');
 const exists=()=>sql.exec('SELECT name FROM guest_invite_batches WHERE name=?',batch.key).toArray().length!==0;
 if(exists())return;
 storage.transactionSync(()=>{
  if(exists())return;
  // Record initialization even after expiry. A removed or used link never reappears.
  sql.exec('INSERT INTO guest_invite_batches VALUES(?)',batch.key);
  if(now>=batch.expiresAt)return;
  for(const seat of batch.seats){
   sql.exec('INSERT INTO guest_invites (id,token_hash,coach,expires) VALUES (?,?,?,?)',seat.id,seat.hash,seat.coach,batch.expiresAt);
  }
 });
}
export async function handleGuestInvites(storage,input,batch=scheduledGuestSeats){
 const sql=storage.sql;
 sql.exec('CREATE TABLE IF NOT EXISTS guest_invites (id INTEGER PRIMARY KEY, token_hash TEXT UNIQUE, session_hash TEXT UNIQUE, coach INTEGER NOT NULL, expires INTEGER NOT NULL, used INTEGER, calls_day TEXT, calls INTEGER NOT NULL DEFAULT 0)');
 sql.exec('CREATE TABLE IF NOT EXISTS guest_invite_permissions (id INTEGER PRIMARY KEY, permissions TEXT NOT NULL, FOREIGN KEY(id) REFERENCES guest_invites(id) ON DELETE CASCADE)');
 sql.exec('CREATE TABLE IF NOT EXISTS guest_invite_labels (id INTEGER PRIMARY KEY, label TEXT NOT NULL, FOREIGN KEY(id) REFERENCES guest_invites(id) ON DELETE CASCADE)');
 const get=(q,...args)=>sql.exec(q,...args).toArray()[0];
 const now=Date.now();
 initializeScheduledSeats(storage,batch,now);
 if(input.action==='list'){
  const items=sql.exec('SELECT g.id,g.coach,g.expires,g.used,p.permissions,l.label FROM guest_invites g LEFT JOIN guest_invite_permissions p ON g.id=p.id LEFT JOIN guest_invite_labels l ON g.id=l.id WHERE g.expires>? ORDER BY g.id',now).toArray().map(row=>({...row,permissions:inviteScopes(row)}));
  return json({items});
 }
 if(input.action==='issue'||input.action==='issue-pair'){
  const single=input.action==='issue';
  if(single&&(typeof input.coach!=='boolean'||!validLabel(input.label)))return error('Sprawdź nazwę i typ zaproszenia.',400);
  const variants=single?[input.coach]:[true,false];
  const tokens=variants.map(randomSecret);
  const hashes=await Promise.all(tokens.map(digest));
  return storage.transactionSync(()=>{
   sql.exec('DELETE FROM guest_invites WHERE expires<=?',now);
   const expires=now+3*day;
   const items=variants.map((coach,i)=>{
    let id;
    do{id=guestId();}while(get('SELECT id FROM guest_invites WHERE id=?',id));
    const label=single?input.label.trim():'';
    sql.exec('INSERT INTO guest_invites (id,token_hash,coach,expires) VALUES (?,?,?,?)',id,hashes[i],Number(coach),expires);
    if(label)sql.exec('INSERT INTO guest_invite_labels VALUES(?,?)',id,label);
    return {coach,token:tokens[i],expires,...(label?{label}:{})};
   });
   return json({items},201);
  });
 }
 if(input.action==='labels'){
  const edits=input.labels;
  if(!Array.isArray(edits)||edits.length<1||edits.length>2||!edits.every(x=>x&&validId(x.id)&&validLabel(x.label))||new Set(edits.map(x=>x.id)).size!==edits.length)
   return error('Sprawdź nazwy zaproszeń.',400);
  return storage.transactionSync(()=>{
   if(edits.some(x=>!get('SELECT id FROM guest_invites WHERE id=? AND expires>?',x.id,now)))return error('Któreś zaproszenie już nie istnieje.',404);
   for(const {id,label} of edits){
    if(!label.trim())sql.exec('DELETE FROM guest_invite_labels WHERE id=?',id);
    else sql.exec('INSERT INTO guest_invite_labels VALUES(?,?) ON CONFLICT(id) DO UPDATE SET label=excluded.label',id,label.trim());
   }
   return json({saved:true});
  });
 }
 if(input.action==='permissions'){
  if(!validId(input.id)||!input.permissions||!scopes.every(key=>typeof input.permissions[key]==='boolean'))return error('Nieprawidłowe uprawnienia.',400);
  const permissions=Object.fromEntries(scopes.map(k=>[k,input.permissions[k]]));
  return storage.transactionSync(()=>{
   if(!get('SELECT id FROM guest_invites WHERE id=? AND expires>?',input.id,now))return error('Zaproszenie już nie istnieje.',404);
   sql.exec('INSERT INTO guest_invite_permissions VALUES(?,?) ON CONFLICT(id) DO UPDATE SET permissions=excluded.permissions',input.id,JSON.stringify(permissions));
   return json({permissions});
  });
 }
 if(input.action==='revoke'){
  if(!validId(input.id))return error('Nieprawidłowe zaproszenie.',400);
  sql.exec('DELETE FROM guest_invites WHERE id=?',input.id);
  return json({revoked:true});
 }
 if(input.action==='redeem'){
  if(!guestSecretPattern.test(input.token))return error('Niepoprawne zaproszenie.',400);
  const secret=randomSecret();
  const [tokenHash,sessionHash]=await Promise.all([digest(input.token),digest(secret)]);
  return storage.transactionSync(()=>{
   const row=get('SELECT id,coach FROM guest_invites WHERE token_hash=? AND used IS NULL AND expires>?',tokenHash,now);
   if(!row)return error('Zaproszenie wygasło albo zostało już użyte.',403);
   sql.exec('UPDATE guest_invites SET token_hash=NULL,session_hash=?,used=?,expires=? WHERE id=?',sessionHash,now,now+guestSessionSeconds*1000,row.id);
   return json({secret},201);
  });
 }
 if(!['session','qwen-call','logout'].includes(input.action)||!guestSecretPattern.test(input.secret))return error('Nie ma dostępu.',401);
 const h=await digest(input.secret);
 return storage.transactionSync(()=>{
  const row=get('SELECT g.id,g.coach,g.calls_day,g.calls,p.permissions,l.label FROM guest_invites g LEFT JOIN guest_invite_permissions p ON g.id=p.id LEFT JOIN guest_invite_labels l ON g.id=l.id WHERE g.session_hash=? AND g.expires>?',h,now);
  if(!row)return error('Dostęp wygasł albo został cofnięty.',401);
  if(input.action==='logout'){
   sql.exec('DELETE FROM guest_invites WHERE id=?',row.id);
   return json({ok:true});
  }
  if(input.action==='qwen-call'){
   if(!inviteScopes(row).qwen)return error('Qwen nie jest włączony dla tego zaproszenia.',403);
   const today=new Date(now).toISOString().slice(0,10),calls=row.calls_day===today?row.calls:0;
   if(calls>=8)return error('Limit zaproszenia: 8 zapytań do Qwen dziennie.',429);
   sql.exec('UPDATE guest_invites SET calls_day=?,calls=? WHERE id=?',today,calls+1,row.id);
   return json({ok:true});
  }
  return json(fixedSession(row));
 });
}
