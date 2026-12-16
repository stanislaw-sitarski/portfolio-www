(()=>{
'use strict';
const node=(tag,text)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;return a;};
window.mountStudioQwenChat=({root,input,send,onReset,language='html'})=>{
 const style=node('style',`
 .qw-shell{--qw-bg:#212121;--qw-surface:#2f2f2f;--qw-line:#525252;--qw-text:#f2f2f2;--qw-muted:#c6c6c6;max-width:760px;margin:12px auto;color:var(--qw-text);background:var(--qw-bg);border-radius:18px;border:1px solid var(--qw-line);padding:clamp(10px,2vw,20px)}
 .qw-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
 .qw-actions label{margin:0;color:var(--qw-muted);font-size:.875rem}
 .qw-actions select,.qw-actions button{background:var(--qw-surface);color:var(--qw-text);border:1px solid var(--qw-line);border-radius:999px;padding:7px 10px}
 .qw-log{display:flex;flex-direction:column;gap:16px;min-height:130px;max-height:min(51vh,34rem);overflow:auto;margin:10px 0;padding:16px 4px;scrollbar-color:#606060 transparent}
 .qw-welcome{margin:auto;text-align:center;color:var(--qw-muted);line-height:1.55}.qw-welcome strong{display:block;color:var(--qw-text);font-size:clamp(1.05rem,3vw,1.35rem)}
 .qw-msg{box-sizing:border-box;max-width:94%;padding:0 10px;overflow-wrap:anywhere;white-space:pre-wrap;line-height:1.55}
 .qw-msg-you{align-self:flex-end;background:var(--qw-surface);border-radius:20px;padding:9px 14px;max-width:86%}
 .qw-msg strong{display:block;margin-bottom:3px;color:var(--qw-muted);font-size:.78rem}
 .qw-compose{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end;background:var(--qw-surface);border:1px solid var(--qw-line);padding:9px;border-radius:22px}
 .qw-compose-label{display:block;min-width:0;margin:0;color:var(--qw-muted);font-size:.8rem}
 .qw-compose textarea{display:block;width:100%;min-height:52px;max-height:160px;margin:0;box-sizing:border-box;padding:5px 3px;border:0;background:transparent;color:var(--qw-text);box-shadow:none;font:inherit;resize:vertical}
 .qw-compose textarea:focus{outline:none}.qw-compose:focus-within{border-color:#a1a1aa}
 .qw-compose button{background:#f2f2f2;color:#151515;border:1px solid #f2f2f2;border-radius:999px;padding:9px 12px;line-height:1.2;font-size:.8rem}
 .qw-history{margin-top:12px;padding:8px 10px;border:1px solid var(--qw-line);border-radius:8px}
 .qw-history summary{cursor:pointer}.qw-history [hidden]{display:none}
 .qw-history-buttons{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
 .qw-history-buttons button{padding:7px 10px;background:var(--qw-surface);color:var(--qw-text);border:1px solid var(--qw-line);border-radius:8px}
 .qw-history-threads{max-height:24rem;overflow:auto}
 .qw-history-threads details{border-top:1px solid var(--qw-line);padding:7px 0}
 .qw-history-threads p{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0}
 .qw-hint{margin:8px 3px 0;color:var(--qw-muted);font-size:.8rem}.qw-msg-error{color:#ffb4a9}
 @media(max-width:440px){.qw-compose{grid-template-columns:1fr}.qw-compose button{justify-self:end}.qw-log{min-height:100px}}
 `);
 document.head.append(style);
 const controls=node('div');controls.className='qw-actions';
 const label=node('label','Tryb Qwen '), select=node('select');
 select.append(new Option('Rozmowa','chat'),new Option('Propozycja zmian w projekcie','edit'));label.append(select);
 const link=node('label');const include=node('input');include.type='checkbox';link.append(include,document.createTextNode(' Dołącz kod z edytora'));
 const clear=node('button','Nowa rozmowa');clear.type='button';
 controls.append(label,link,clear);
 const hint=node('p','Qwen uwzględnia ostatnie wiadomości z tej karty. Nie przesyłaj haseł ani kluczy.');hint.className='qw-hint';
 const log=node('div');log.className='qw-log';log.setAttribute('role','log');log.setAttribute('aria-label','Rozmowa z Qwen');log.tabIndex=0;
 const welcome=node('p');welcome.className='qw-welcome';welcome.append(node('strong','W czym mogę pomóc?'),document.createTextNode('Zadaj pytanie, a potem dopytaj bez powtarzania kontekstu.'));
 const composer=node('div');composer.className='qw-compose';
 const inputLabel=input.closest('label');inputLabel.classList.add('qw-compose-label');input.rows=2;
 composer.append(inputLabel,send);
 root.classList.add('qw-shell');root.append(controls,log,composer,hint);
 let turns=[],pending=null,architectureOnly=false;
 // Keep only an opaque thread id and consent revision here, never a local copy of saved history.
 const hosted=location.origin==='https://portfolio-www.stachu-sitarski.workers.dev';
 const newThread=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():null;
 let thread=newThread(),historyRevision=null,loadedScope=null,historyBusy=false,historyReads=0;
 const history=node('details');history.className='qw-history';history.hidden=true;
 const privacy=node('p','');
 const historyStatus=node('p');historyStatus.setAttribute('role','status');
 const button=text=>{const b=node('button',text);b.type='button';return b;};
 const enable=button('Włącz prywatny zapis'),disable=button('Wyłącz i usuń historię'),erase=button('Usuń historię');
 const historyButtons=node('div');historyButtons.className='qw-history-buttons';historyButtons.append(enable,disable,erase);
 const threadList=node('div');threadList.className='qw-history-threads';
 history.append(node('summary','Moja prywatna historia Qwena'),privacy,historyButtons,historyStatus,threadList);
 root.append(history);
 const scope=()=>architectureOnly||select.value==='architecture'?'architecture':language;
 const api=async(method='GET',body)=>{
  const response=await fetch('/api/qwen-history?scope='+scope(),{method,credentials:'same-origin',cache:'no-store',
   signal:AbortSignal.timeout(10000),...(body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{})});
  if(!response.ok){const e=new Error('Nie udało się odczytać ani zapisać ustawienia historii.');e.status=response.status;throw e;}
  return response.json();
 };
 function renderSaved(items){
  threadList.replaceChildren();
  const threads=new Map();
  for(const item of items){
   if(typeof item.question!=='string'||typeof item.answer!=='string')continue;
   if(!threads.has(item.thread))threads.set(item.thread,[]);
   threads.get(item.thread).push(item);
  }
  for(const list of [...threads.values()].sort((a,b)=>b.at(-1).created-a.at(-1).created)){
   const group=node('details'),last=list.at(-1);
   const date=new Date(last.created).toLocaleString('pl-PL');
   group.append(node('summary',date+' · '+list[0].question.replace(/\s+/g,' ').slice(0,75)));
   for(const item of list)for(const [role,content] of [['Ty',item.question],['Qwen',item.answer]]){
    const row=node('p');row.append(node('strong',role+': '),document.createTextNode(content));group.append(row);
   }
   threadList.append(group);
  }
 }
 async function refreshHistory(){
  if(!hosted||historyBusy)return;
  const requestedScope=scope(),read=++historyReads;
  try{
   const data=await api();
   if(requestedScope!==scope()||read!==historyReads)return;
   loadedScope=requestedScope;historyRevision=data.enabled?data.revision:null;history.hidden=false;
   enable.hidden=data.enabled;disable.hidden=erase.hidden=!data.enabled;
   privacy.textContent='Zapis jest dobrowolny. Przechowuje pytania i odpowiedzi, ale nie dołączony projekt ani dane rzutu. Zapisy wygasają po 30 dniach; zachowujemy maksymalnie 60 par wiadomości. Właściciel nie ma podglądu cudzych rozmów w Studio. '
    +(data.sync?'Historia jest dostępna po zalogowaniu na to samo konto na innym urządzeniu.':'Historia zaproszenia działa w jego bieżącej sesji i nie przenosi się na inne urządzenie.');
   const rows=Array.isArray(data.items)?data.items:[];
   if(history.open)renderSaved(rows);
   historyStatus.textContent=data.enabled?(rows.length?'':'Brak zapisanych rozmów w tym widoku.'):'Zapis historii jest wyłączony.';
  }catch(e){
   if(requestedScope!==scope()||read!==historyReads)return;
   historyRevision=null;threadList.replaceChildren();
   if(e.status===401||e.status===403){history.hidden=true;history.open=false;}
   else if(!history.hidden)historyStatus.textContent=e.message;
  }
 }
 async function setHistory(method,body){
  if(historyBusy)return;
  historyBusy=true;++historyReads;historyRevision=null;
  for(const b of [enable,disable,erase])b.disabled=true;
  let error;
  try{await api(method,body);threadList.replaceChildren();if(method==='DELETE'||body?.enabled===false)thread=newThread();}
  catch(e){error=e;}
  finally{
   historyBusy=false;
   for(const b of [enable,disable,erase])b.disabled=false;
   await refreshHistory();
   if(error&&!history.hidden)historyStatus.textContent=error.message;
  }
 }
 history.addEventListener('toggle',()=>{if(history.open)refreshHistory();else threadList.replaceChildren();});
 if(hosted)document.addEventListener('visibilitychange',()=>{
  if(document.hidden){++historyReads;historyRevision=null;threadList.replaceChildren();}
  else refreshHistory();
 });
 enable.onclick=()=>setHistory('PUT',{enabled:true});
 disable.onclick=()=>{if(confirm('Wyłączyć zapisywanie i usunąć wszystkie zapisane rozmowy we wszystkich trybach?'))setHistory('PUT',{enabled:false});};
 erase.onclick=()=>{if(confirm('Usunąć zapisane rozmowy ze wszystkich trybów? Zapis przyszłych rozmów pozostanie włączony.'))setHistory('DELETE');};
 function changeHistoryScope(){
  if(scope()===loadedScope)return;
  loadedScope=scope();thread=newThread();historyRevision=null;threadList.replaceChildren();refreshHistory();
 }
 refreshHistory();
 function bubble(who,text,cls=''){
  const a=node('div');a.className='qw-msg '+cls;a.append(node('strong',who),node('span',text));log.append(a);
  if(log.childElementCount>60)log.firstElementChild.remove();
  log.scrollTop=log.scrollHeight;
 }
 function mode(){
  link.hidden=architectureOnly||select.value!=='chat';
  label.hidden=architectureOnly;
  send.textContent=select.value==='architecture'?'Wyślij do projektu':select.value==='edit'?'Poproś o propozycję':'Wyślij wiadomość';
 }
 function reset(){turns=[];pending=null;thread=newThread();input.value='';log.replaceChildren(welcome);onReset?.();input.focus();}
 select.addEventListener('change',()=>{mode();changeHistoryScope();});clear.onclick=reset;
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229&&!send.disabled){e.preventDefault();send.click();}});
 log.append(welcome);mode();
 return {
  edit(){if(!architectureOnly){select.value='edit';mode();}},
  architectureOnly(enabled){architectureOnly=enabled;if(enabled)select.value='architecture';mode();changeHistoryScope();},
  architecture(enabled,activate=false){
   const existing=[...select.options].find(o=>o.value==='architecture');
   if(enabled&&!existing)select.append(new Option('Projekt architektoniczny','architecture'));
   if(!enabled&&existing){if(select.value==='architecture')select.value='chat';existing.remove();}
   if(enabled&&activate)select.value='architecture';
   mode();changeHistoryScope();
  },
  begin(prompt){
   if(pending)return null;
   const intent=architectureOnly?'architecture':select.value;
   const args={intent,includeCode:!architectureOnly&&(intent==='edit'||(intent==='chat'&&include.checked)),turns:turns.slice(),...(historyRevision&&thread?{history:{revision:historyRevision,thread}}:{})};
   pending=prompt;welcome.remove();bubble('Ty',prompt,'qw-msg-you');
   input.value='';clear.disabled=true;return args;
  },
  success(reply){
   if(!pending)return;
   const content=String(reply||'Gotowe.');
   turns.push({question:pending.slice(0,4000),answer:content.slice(0,2000)});
   while(turns.length>4||turns.reduce((n,t)=>n+t.question.length+t.answer.length,0)>7200)turns.shift();
   pending=null;clear.disabled=false;bubble('Qwen',content);if(history.open)refreshHistory();
  },
  error(message){
   if(pending&&!input.value)input.value=pending;
   pending=null;clear.disabled=false;bubble('Studio',String(message),'qw-msg-error');
  }
 };
};
})();
