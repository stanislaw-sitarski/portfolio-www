const modelRates=Object.freeze({
 '@cf/qwen/qwen2.5-coder-32b-instruct':[60000,90909],
 '@cf/qwen/qwen3-30b-a3b-fp8':[4625,30475],
});
// https://developers.cloudflare.com/workers-ai/platform/pricing/
const day=now=>new Date(now).toISOString().slice(0,10);
const validTokens=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000;
const response=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const error=(message,status)=>response({error:message},status);
const keepHistory=30*86400000;
function studioStore(env,action,payload={}){
 const ns=env.PROGRESS_SYNC;
 if(!ns)return Promise.resolve(error('Liczniki Studio nie są skonfigurowane.',503));
 const obj=ns.get(ns.idFromName('studio-ai-data-v1'));
 return obj.fetch('https://progress.invalid/studio-ai-data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...payload})});
}
export function usageForApproved(req,env,owner){
 if(req.method!=='GET')return error('Dozwolony jest tylko odczyt.',405);
 return studioStore(env,'read').then(async res=>res.ok?response({...await res.json(),historyAvailable:owner}):res);
}
export function historyForOwner(req,env,origin){
 if(req.method==='GET')return studioStore(env,'history');
 if(req.method==='DELETE'&&req.headers.get('Origin')===origin)return studioStore(env,'clear');
 return error('Niedozwolone żądanie.',403);
}
export async function collectStudioAiData(env,model,usage,ownerEntry){
 if(!env.PROGRESS_SYNC)return;
 try{
  await studioStore(env,'record',{
    model,input:usage?.prompt_tokens,output:usage?.completion_tokens,
    ...(ownerEntry?{ownerEntry}:{}),
  });
 }catch{/* The metrics store must not interrupt an AI answer. */}
}
export function handleStudioAiData(sql,input,now=Date.now()){
 const {action}=input;
 const today=day(now);
 if(action==='read'){
  const row=sql.exec('SELECT calls, measured, input_tokens, output_tokens, neuron_micros FROM studio_ai_daily WHERE day=?',today).toArray()[0];
  const calls=row?.calls??0, measured=row?.measured??0;
  const valuesAvailable=calls===0||measured>0;
  return response({
   day:today,calls,measured,unknown:calls-measured,
   input:valuesAvailable?(row?.input_tokens??0):null,
   output:valuesAvailable?(row?.output_tokens??0):null,
   neuronsEstimate:valuesAvailable?(row?.neuron_micros??0)/1000000:null,
  });
 }
 if(action==='history'){
  const items=sql.exec('SELECT id, created, language, prompt, summary FROM studio_ai_history WHERE created>=? ORDER BY created DESC,id DESC LIMIT 25',now-keepHistory).toArray();
  return response({items});
 }
 if(action==='clear'){
  sql.exec('DELETE FROM studio_ai_history');return response({cleared:true});
 }
 if(action!=='record'||!Object.hasOwn(modelRates,input.model))return error('Nieprawidłowa operacja licznika.',400);
 const measured=validTokens(input.input)&&validTokens(input.output);
 const inputTokens=measured?input.input:0,outputTokens=measured?input.output:0;
 const [rateIn,rateOut]=modelRates[input.model];
 sql.exec(`INSERT INTO studio_ai_daily VALUES(?,1,?,?,?,?)
 ON CONFLICT(day) DO UPDATE SET calls=calls+1,measured=measured+excluded.measured,input_tokens=input_tokens+excluded.input_tokens,output_tokens=output_tokens+excluded.output_tokens,neuron_micros=neuron_micros+excluded.neuron_micros`,
 today,Number(measured),inputTokens,outputTokens,inputTokens*rateIn+outputTokens*rateOut);
 sql.exec('DELETE FROM studio_ai_daily WHERE day<?',day(now-2*86400000));
 const e=input.ownerEntry;
 if(e&&typeof e.prompt==='string'&&e.prompt.trim()&&['cpp','html'].includes(e.language)){
   const summary=typeof e.summary==='string'?e.summary.slice(0,600):'';
   sql.exec('INSERT INTO studio_ai_history (created,language,prompt,summary) VALUES(?,?,?,?)',now,e.language,e.prompt.slice(0,4000),summary);
 }
 sql.exec('DELETE FROM studio_ai_history WHERE created<? OR id NOT IN (SELECT id FROM studio_ai_history ORDER BY created DESC,id DESC LIMIT 25)',now-keepHistory);
 return response({recorded:true});
}
