const lifetime=30*86400000;
const maximumTurns=60;
const scopes=['html','cpp','architecture'];
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const reply=(body,status=200)=>Response.json(body,{status,headers:{
 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'
}});
const fail=(message,status)=>reply({error:message},status);
const one=(sql,q,...args)=>sql.exec(q,...args).toArray()[0];
const call=(env,principal,body)=>{
 const ns=env.PROGRESS_SYNC;
 if(!ns)return Promise.resolve(fail('Historia Qwena jest chwilowo niedostępna.',503));
 // principal derives exclusively from authenticated Worker state, never from client data.
 return ns.get(ns.idFromName('qwen-history-v1:'+principal)).fetch('https://progress.invalid/qwen-history',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
 });
};
export const initQwenHistory=sql=>{
 sql.exec('CREATE TABLE IF NOT EXISTS qwen_history_consent (singleton INTEGER PRIMARY KEY CHECK(singleton=1), revision TEXT NOT NULL)');
 sql.exec('CREATE TABLE IF NOT EXISTS qwen_history_turns (id INTEGER PRIMARY KEY, created INTEGER NOT NULL, scope TEXT NOT NULL, thread TEXT NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL)');
};
export const pruneQwenHistory=(sql,now)=>sql.exec('DELETE FROM qwen_history_turns WHERE created<=?',now-lifetime);
export async function qwenHistoryEndpoint(req,env,principal,origin,architectureAllowed){
 if(!principal)return fail('Zapis historii wymaga własnego zaufanego profilu z dostępem do Qwena.',403);
 const scope=new URL(req.url).searchParams.get('scope')||'html';
 if(!scopes.includes(scope)||scope==='architecture'&&!architectureAllowed)return fail('Nie masz dostępu do tej historii.',403);
 if(req.method==='GET'){
  const res=await call(env,principal,{action:'read',scope});
  return res.ok?reply({...await res.json(),sync:principal.startsWith('github:')}):res;
 }
 if(req.headers.get('Origin')!==origin)return fail('Niedozwolone żądanie.',403);
 if(req.method==='DELETE')return call(env,principal,{action:'clear'});
 if(req.method!=='PUT')return fail('Niedozwolona metoda.',405);
 let data;
 try{const raw=await req.text();if(raw.length>200)throw Error();data=JSON.parse(raw);}
 catch{return fail('Niepoprawne ustawienie.',400);}
 if(typeof data?.enabled!=='boolean')return fail('Niepoprawne ustawienie.',400);
 return call(env,principal,{action:data.enabled?'enable':'disable'});
}
export async function recordQwenTurn(env,principal,metadata,scope,question,answer){
 // The consent revision sent with the request must still be valid at storage time.
 // Clearing or disabling history replaces or deletes it, so late responses cannot recreate it.
 if(!principal||!metadata||typeof metadata.thread!=='string'||typeof metadata.revision!=='string'||!uuid.test(metadata.thread)||!uuid.test(metadata.revision))return;
 try{await call(env,principal,{action:'record',scope,thread:metadata.thread,revision:metadata.revision,question,answer});}
 catch{/* History errors must not break an AI response. */}
}
export function handleQwenHistory(sql,input,now=Date.now()){
 const {action,scope}=input;
 const consent=one(sql,'SELECT revision FROM qwen_history_consent WHERE singleton=1');
 const rotate=()=>{
  const revision=crypto.randomUUID();
  sql.exec('INSERT INTO qwen_history_consent VALUES (1,?) ON CONFLICT(singleton) DO UPDATE SET revision=excluded.revision',revision);
  return revision;
 };
 if(action==='read'&&scopes.includes(scope)){
  pruneQwenHistory(sql,now);
  const items=consent?sql.exec('SELECT thread,created,question,answer FROM qwen_history_turns WHERE scope=? ORDER BY id',scope).toArray():[];
  return reply({enabled:!!consent,revision:consent?.revision||null,items});
 }
 if(action==='enable')return reply({enabled:true,revision:consent?.revision||rotate()});
 if(action==='disable'||action==='clear'){
  sql.exec('DELETE FROM qwen_history_turns');
  if(action==='disable')sql.exec('DELETE FROM qwen_history_consent');
  const enabled=action==='clear'&&!!consent;
  return reply({enabled,revision:enabled?rotate():null});
 }
 if(action==='record'){
  if(!consent||input.revision!==consent.revision)return reply({saved:false});
  if(!scopes.includes(scope)||!uuid.test(input.thread??'')||
     typeof input.question!=='string'||!input.question.trim()||typeof input.answer!=='string'||!input.answer.trim())return fail('Niepoprawny zapis.',400);
  sql.exec('INSERT INTO qwen_history_turns(created,scope,thread,question,answer) VALUES(?,?,?,?,?)',now,scope,input.thread,input.question.slice(0,4000),input.answer.slice(0,8000));
  pruneQwenHistory(sql,now);
  sql.exec('DELETE FROM qwen_history_turns WHERE id NOT IN (SELECT id FROM qwen_history_turns ORDER BY id DESC LIMIT ?)',maximumTurns);
  return reply({saved:true});
 }
 return fail('Nieznane polecenie.',400);
}
