const policy="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, noarchive','Content-Security-Policy':policy,'Referrer-Policy':'no-referrer'};
const data=(body,status=200)=>Response.json(body,{status,headers});
const error=(message,status)=>data({error:message},status);
const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Priv · Notatki Studia</title>
<style>html{color-scheme:dark;background:#0b1524;color:#edf6ff;font:16px/1.5 system-ui,sans-serif}body{max-width:860px;margin:0 auto;padding:18px}a{color:#b4dcff}form,article{background:#10233b;border:1px solid #547395;border-radius:10px;padding:14px;margin:14px 0}label{display:block;font-weight:600}textarea,input,button{box-sizing:border-box;font:inherit;margin:5px 0 12px;max-width:100%}input[type=text],textarea{width:100%;display:block;padding:7px}textarea,pre{font:14px/1.5 ui-monospace,Consolas,monospace}textarea{resize:vertical}pre{white-space:pre-wrap;overflow-wrap:anywhere}button{padding:9px 13px}summary{cursor:pointer;overflow-wrap:anywhere}:focus-visible{outline:2px solid #b4dcff;outline-offset:3px}</style>
<script type="module" src="/studio/priv-notes.mjs"></script></head><body>
<a href="/studio/">← S8t1a3 Studio</a> · <a href="https://stanislaw-sitarski.github.io/#cpp">Portfolio C++</a>
<h1 id="page-title">Priv · Notatki</h1><p>Notatki są dostępne tylko po zalogowaniu na konto właściciela Studia.</p>
<form id="new-note"><label for="title">Tytuł</label><input id="title" type="text" required maxlength="100">
<label for="source-file">Wczytaj z pliku (opcjonalnie)</label><input id="source-file" type="file" accept=".cpp,.txt,.md,.c,.h">
<label for="body">Treść notatki</label><textarea id="body" required rows="12" maxlength="16000"></textarea>
<button type="submit">Zapisz prywatną notatkę</button></form>
<p id="status" role="status"></p><h2 id="saved-title">Zapisane notatki</h2><section id="notes" aria-label="Zapisane notatki"></section>
<button type="button" id="more" hidden>Wczytaj starsze notatki</button></body></html>`;
const script=`const el=id=>document.getElementById(id);
const form=el('new-note'), title=el('title'), body=el('body'), upload=el('source-file'), status=el('status'), list=el('notes'), more=el('more');
if(location.hash.startsWith('#szkic=')){
 const raw=location.hash.slice(7);
 history.replaceState(null,'',location.pathname+location.search);
 try{
  if(raw.length>64000)throw Error();
  const draft=JSON.parse(decodeURIComponent(raw));
  if(typeof draft.title!=='string'||!draft.title.trim()||draft.title.length>100||typeof draft.body!=='string'||!draft.body.trim()||draft.body.length>16000)throw Error();
  title.value=draft.title;body.value=draft.body;
  status.textContent='Projekt gotowy do zapisania na Twoim koncie.';
 }catch{status.textContent='Nie można otworzyć tego szkicu.';}
}
const cppView=new URLSearchParams(location.search).get('typ')==='cpp';
if(cppView){
 el('page-title').textContent='Priv · Projekty C++';
 el('saved-title').textContent='Zapisane projekty C++';
}
let cursor='';
async function request(path='',options={}){
 const r=await fetch('/api/studio-owner-notes'+path,options), d=await r.json();
 if(!r.ok)throw Error(d.error||'Nie udało się odczytać notatek.');
 return d;
}
function show(note,prepend=false){
 if(cppView&&!note.title.toLowerCase().endsWith('.cpp'))return;
 const a=document.createElement('article'), details=document.createElement('details'), summary=document.createElement('summary'), pre=document.createElement('pre');
 summary.textContent=note.title;pre.textContent=note.body;details.append(summary);
 if(note.title.toLowerCase().endsWith('.cpp')){
  const download=document.createElement('button');download.type='button';download.textContent='Pobierz projekt C++';
  download.addEventListener('click',()=>{
   const address=URL.createObjectURL(new Blob([note.body],{type:'text/plain;charset=utf-8'}));
   const link=document.createElement('a');link.href=address;
   link.download=Array.from(note.title,c=>'/\\:*?"<>|'.includes(c)?'_':c).join('');
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(address),30000);
  });
  details.append(download);
 }
 details.append(pre);a.append(details);
 if(prepend){details.open=true;list.prepend(a);}else list.append(a);
}
async function load(reset=false){
 if(reset){list.replaceChildren();cursor='';}
 const page=await request(cursor?'?cursor='+encodeURIComponent(cursor):'');
 page.items.forEach(n=>show(n));cursor=page.cursor||'';more.hidden=!cursor;
}
upload.addEventListener('change',async()=>{
 const file=upload.files[0];if(!file)return;
 if(file.size>48000){status.textContent='Plik jest za duży.';return;}
 const raw=await file.text();
 if(raw.length>16000||raw.includes(String.fromCharCode(0))){status.textContent='Wybierz plik tekstowy do 16 000 znaków.';return;}
 body.value=raw;
 if(!title.value.trim())title.value=file.name.slice(0,100);
 status.textContent='Plik wczytany. Zapisz notatkę, żeby pojawiła się na Twoim koncie.';
});
form.addEventListener('submit',async e=>{
 e.preventDefault();const button=form.querySelector('button');button.disabled=true;
 try{
  const {item}=await request('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:title.value,body:body.value})});
  show(item,true);form.reset();status.textContent='Zapisano prywatną notatkę: '+item.title+'.';
 }catch(err){status.textContent=err.message;}finally{button.disabled=false;}
});
more.addEventListener('click',async()=>{more.disabled=true;try{await load();}catch(e){status.textContent=e.message;}finally{more.disabled=false;}});
load(true).catch(e=>{status.textContent=e.message;});
`;

async function readJson(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')||!req.body)return null;
 const reader=req.body.getReader(), chunks=[];
 let size=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  size+=value.length;
  if(size>100000){await reader.cancel();return null;}
  chunks.push(value);
 }
 const raw=new Uint8Array(size);let offset=0;
 for(const chunk of chunks){raw.set(chunk,offset);offset+=chunk.length;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));}catch{return null;}
}
export async function ownerNotesEndpoint(req,env,u,owner,ownerId){
 if(!owner)return error('Notatki są dostępne tylko dla właściciela.',403);
 if(u.pathname!=='/api/studio-owner-notes'){
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  const js=u.pathname.endsWith('.mjs');
  return new Response(req.method==='HEAD'?null:js?script:html,{headers:{...headers,'Content-Type':js?'text/javascript; charset=utf-8':'text/html; charset=utf-8'}});
 }
 const prefix='studio-owner-note-v1:'+ownerId+':';
 if(req.method==='GET'){
  const cursor=u.searchParams.get('cursor')||'';
  if(cursor.length>2048)return error('Niepoprawna strona notatek.',400);
  const page=await env.SESSIONS.list({prefix,limit:20,...(cursor?{cursor}:{})});
  const items=await Promise.all(page.keys.filter(k=>k.name.startsWith(prefix)).map(k=>env.SESSIONS.get(k.name,{type:'json'})));
  return data({items:items.filter(n=>n&&typeof n.title==='string'&&typeof n.body==='string'),cursor:page.list_complete?null:page.cursor});
 }
 if(req.method!=='POST'||req.headers.get('Origin')!==u.origin)return error('Niedozwolone żądanie.',403);
 const d=await readJson(req);
 if(typeof d?.title!=='string'||!d.title.trim()||d.title.length>100||typeof d?.body!=='string'||!d.body.trim()||d.body.length>16000||d.body.includes(String.fromCharCode(0)))return error('Wpisz poprawny tytuł i treść notatki.',400);
 const now=Date.now(), item={title:d.title.trim(),body:d.body,createdAt:now};
 const id=String(9999999999999-now).padStart(13,'0')+'-'+crypto.randomUUID();
 await env.SESSIONS.put(prefix+id,JSON.stringify(item));
 return data({item},201);
}
