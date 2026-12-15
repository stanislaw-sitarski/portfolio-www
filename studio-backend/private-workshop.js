const json=(data,status=200)=>Response.json(data,{status,headers:{
 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'Cross-Origin-Resource-Policy':'same-origin'
}});
const fail=(error,status=400)=>json({error},status);
const actions=new Set(['list','save','read','delete']);
const langs=new Set(['html','cpp']);
const kinds=new Set(['version','snippet']);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const maxInput=140*1024;
const maxCount=24,maxBytes=480*1024;
const utf8=new TextEncoder();
const exact=(object,keys)=>object&&typeof object==='object'&&!Array.isArray(object)&&
 Object.keys(object).every(k=>keys.includes(k))&&keys.every(k=>Object.hasOwn(object,k));
async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return fail('Wymagany jest JSON.',415);
 if(Number(req.headers.get('Content-Length')||0)>maxInput)return fail('Zapis jest za duży.',413);
 if(!req.body)return fail('Brak treści żądania.');
 const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let size=0,text='';
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;
   if(size>maxInput){await reader.cancel();return fail('Zapis jest za duży.',413);}
   text+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
 }catch{return fail('Niepoprawne dane.');}
}
function normalize(input){
 if(!actions.has(input?.action)||!langs.has(input?.lang))return null;
 const {action,lang}=input;
 if(action==='list')return exact(input,['action','lang'])?{action,lang}:null;
 if(action==='read'||action==='delete')return exact(input,['action','lang','id'])&&typeof input.id==='string'&&uuid.test(input.id)?{action,lang,id:input.id}:null;
 if(!exact(input,['action','lang','kind','title','filename','payload'])||!kinds.has(input.kind))return null;
 const {kind,payload}=input;
 const title=typeof input.title==='string'?input.title.trim():'';
 const filename=typeof input.filename==='string'?input.filename.trim():'';
 const control=/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;
 if(!title||title.length>80||control.test(title)||!filename||filename.length>100||control.test(filename)||/[\\/]/.test(filename))return null;
 const fields=lang==='html'?['html','css']:['code'];
 const limit=kind==='snippet'?16*1024:64*1024;
 if(!exact(payload,fields)||fields.some(k=>typeof payload[k]!=='string'||payload[k].includes('\0'))||!fields.some(k=>payload[k].trim()))return null;
 const bytes=fields.reduce((n,k)=>n+utf8.encode(payload[k]).byteLength,0);
 if(bytes>limit)return {error:'Kod przekracza limit '+(kind==='snippet'?'16':'64')+' KiB.',status:413};
 return {action,lang,kind,title,filename,payload,bytes};
}

// Authorization is supplied by the Worker session, never by client JSON or by portfolio/device tokens.
export async function workshopEndpoint(req,env,session,origin){
 if(!Number.isSafeInteger(session?.id)||session.id<=0)return fail('Zaloguj się ponownie przez GitHub.',401);
 if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});
 if(req.headers.get('Origin')!==origin)return fail('Niedozwolone źródło.',403);
 if(!env.PROGRESS_SYNC)return fail('Warsztat jest chwilowo niedostępny.',503);
 const input=await body(req);
 if(input instanceof Response)return input;
 const action=normalize(input);
 if(!action)return fail('Sprawdź tytuł, nazwę pliku i kod.');
 if(action.error)return fail(action.error,action.status);
 const stub=env.PROGRESS_SYNC.get(env.PROGRESS_SYNC.idFromName('studio-workshop-v1:'+session.id));
 return stub.fetch('https://progress.invalid/workshop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});
}
export function handleWorkshop(sql,storage,input){
 sql.exec('CREATE TABLE IF NOT EXISTS workshop (id TEXT PRIMARY KEY, lang TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, filename TEXT NOT NULL, payload TEXT NOT NULL, bytes INTEGER NOT NULL, created INTEGER NOT NULL)');
 const {action,lang,id}=input;
 const all=(q,...args)=>sql.exec(q,...args).toArray();
 const fields='id,lang,kind,title,filename,bytes,created';
 const limits={count:maxCount,bytes:maxBytes};
 const totals=()=>all('SELECT COUNT(*) AS count, COALESCE(SUM(bytes),0) AS bytes FROM workshop')[0];
 if(action==='list')return json({items:all('SELECT '+fields+' FROM workshop WHERE lang=? ORDER BY created DESC,id DESC',lang),usage:totals(),limits});
 if(action==='read'){
  const row=all('SELECT '+fields+',payload FROM workshop WHERE id=? AND lang=?',id,lang)[0];
  return row?json({item:{...row,payload:JSON.parse(row.payload)}}):fail('Zapis nie istnieje.',404);
 }
 if(action==='delete'){
  return storage.transactionSync(()=>{
   if(!all('SELECT id FROM workshop WHERE id=? AND lang=?',id,lang).length)return fail('Zapis nie istnieje.',404);
   sql.exec('DELETE FROM workshop WHERE id=? AND lang=?',id,lang);
   return json({deleted:true});
  });
 }
 if(action!=='save')return fail('Nieznane polecenie.');
 return storage.transactionSync(()=>{
  const usage=totals();
  if(usage.count>=maxCount||usage.bytes+input.bytes>maxBytes)return fail('Limit warsztatu osiągnięty. Usuń niepotrzebny zapis.',409);
  const item={id:crypto.randomUUID(),lang,kind:input.kind,title:input.title,filename:input.filename,bytes:input.bytes,created:Date.now()};
  sql.exec('INSERT INTO workshop VALUES(?,?,?,?,?,?,?,?)',item.id,lang,item.kind,item.title,item.filename,JSON.stringify(input.payload),item.bytes,item.created);
  return json({item},201);
 });
}
