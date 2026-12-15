const root=document.querySelector('[data-studio-ai-data]');
if(root){
 const worker='https://portfolio-www.stachu-sitarski.workers.dev';
 const pref='s8StudioUsageMode';
 const num=new Intl.NumberFormat('pl-PL',{maximumFractionDigits:2});
 const draw=(name,text)=>{const n=document.createElement(name);if(text)n.textContent=text;return n;};
 const button=text=>{const b=draw('button',text);b.type='button';return b;};
 const count=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0?num.format(n):'—';
 let mode='tokens', data=null, fetching=false, historyBusy=false, historyOwner=false;
 try{if(localStorage.getItem(pref)==='neurons')mode='neurons';}catch{}
 const title=draw('h3','Wspólne użycie Studio');
 const units=draw('div');units.className='studio-ai-units';units.setAttribute('role','group');units.setAttribute('aria-label','Jednostka licznika');
 const tokens=button('Tokeny'),neurons=button('Neurons'),refresh=button('Odśwież');units.append(tokens,neurons,refresh);
 const figure=draw('strong','—');figure.className='studio-ai-figure';
 const info=draw('p','Łącznie dla HTML i C++.');const status=draw('p');status.setAttribute('role','status');
 const history=draw('details');history.className='studio-ai-history';history.hidden=true;
 const privacy=draw('p','Ostatnie 25 Twoich poleceń, maksymalnie z 30 dni. Zapisuje się polecenie i krótki opis, nie osobna kopia edytora. Starsze wpisy nie są automatycznie wysyłane do Qwen.');
 const clear=button('Wyczyść moją historię');const historyStatus=draw('p');historyStatus.setAttribute('role','status');
 const entries=draw('ul');history.append(draw('summary','Moja historia poleceń'),privacy,clear,historyStatus,entries);
 root.append(title,units,figure,info,status,history);
 const peek=()=>location.origin===worker&&!root.closest('[hidden]');
 const get=async (path,options={})=>{
   const r=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000),...options});
   if(!r.ok){const e=new Error('Nie udało się odczytać danych.');e.status=r.status;throw e;}return r.json();
 };
 function render(){
  const showTokens=mode==='tokens';
  tokens.setAttribute('aria-pressed',String(showTokens));neurons.setAttribute('aria-pressed',String(!showTokens));
  if(!data){figure.textContent='—';return;}
  const known=data.input!==null&&data.output!==null;
  figure.textContent=showTokens?(known?count(data.input+data.output)+' tokenów':'—'):(data.neuronsEstimate===null?'—':'≈ '+count(data.neuronsEstimate)+' Neurons');
  const extra=showTokens&&known?' · wejście: '+count(data.input)+' · wyjście: '+count(data.output):'';
  info.textContent='Dziś (UTC) · HTML i C++ · '+count(data.calls)+' zapytań'+extra+(data.unknown?' · bez statystyk: '+count(data.unknown):'')+'.'+(!showTokens?' Estymacja na podstawie podanych przez model tokenów, nie zużycie konta Cloudflare.':'');
 }
 function select(next){mode=next;try{localStorage.setItem(pref,next);}catch{}render();}
 tokens.onclick=()=>select('tokens');neurons.onclick=()=>select('neurons');
 addEventListener('storage',e=>{if(e.key===pref){mode=e.newValue==='neurons'?'neurons':'tokens';render();}});
 function dropPrivate(){
   historyOwner=false;history.hidden=true;history.open=false;entries.replaceChildren();historyStatus.textContent='';
 }
 async function loadUsage(){
  if(!peek()||fetching)return;
  fetching=true;refresh.disabled=true;
  try{
   const result=await get('/api/studio-usage');if(!peek())return;data=result;historyOwner=data.historyAvailable===true;history.hidden=!historyOwner;
   if(!historyOwner)dropPrivate();
   render();status.textContent='Aktualizacja: '+new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})+'.';
  }catch(e){
   if(e.status===401||e.status===403){data=null;dropPrivate();render();info.textContent='Licznik jest dostępny dla zaakceptowanego konta.';}
   status.textContent='Licznik chwilowo niedostępny.'+(data?' Pokazuję poprzednie dane.':'');
  }finally{fetching=false;refresh.disabled=false;}
 }
 refresh.onclick=loadUsage;
 async function loadHistory(){
  if(!peek()||!historyOwner||!history.open||historyBusy)return;
  historyBusy=true;
  try{
   const d=await get('/api/studio-ai-history');if(!peek()||!historyOwner)return;entries.replaceChildren();
   const items=Array.isArray(d.items)?d.items:[];
   for(const item of items){
    if(typeof item.prompt!=='string')continue;
    const li=draw('li'),when=new Date(item.created);
    li.append(draw('small',(item.language==='cpp'?'C++':'HTML')+' · '+(Number.isFinite(when.getTime())?when.toLocaleString('pl-PL'):'—')));
    const prompt=draw('p',item.prompt);prompt.className='history-prompt';li.append(prompt);
    if(item.summary)li.append(draw('p',item.summary));
    const reuse=button('Wczytaj polecenie');reuse.onclick=()=>{
      const field=document.getElementById('aiPrompt')||document.getElementById('prompt');
      if(!field||!historyOwner)return;
      if(field.value.trim()&&field.value!==item.prompt&&!confirm('Zastąpić bieżące polecenie tym z historii?'))return;
      field.value=item.prompt;field.focus();historyStatus.textContent='Wczytano do pola. Polecenie nie zostało wysłane.';
    };
    li.append(reuse);entries.append(li);
   }
   historyStatus.textContent=items.length?'':'Nie ma jeszcze zapisanych poleceń.';
  }catch(e){
   if(e.status===401||e.status===403){dropPrivate();return;}
   historyStatus.textContent='Nie można odczytać historii.';
  }finally{historyBusy=false;}
 }
 history.addEventListener('toggle',loadHistory);
 clear.onclick=async()=>{
  if(!historyOwner||historyBusy||!confirm('Usunąć Twoją historię poleceń z obu edytorów? Tej czynności nie można cofnąć.'))return;
  clear.disabled=true;historyBusy=true;
  try{await get('/api/studio-ai-history',{method:'DELETE'});entries.replaceChildren();historyStatus.textContent='Historia usunięta.';}
  catch(e){if(e.status===401||e.status===403)dropPrivate();else historyStatus.textContent='Nie można usunąć historii.';}
  finally{clear.disabled=false;historyBusy=false;}
 };
 const watch=new MutationObserver(()=>{if(peek())loadUsage();else dropPrivate();});
 const zone=root.parentElement,section=root.closest('section');
 for(const node of new Set([zone,section]))if(node)watch.observe(node,{attributes:true,attributeFilter:['hidden']});
 const send=document.getElementById('aiSend')||document.getElementById('ask');
 if(send)new MutationObserver(()=>{if(!send.disabled&&peek()){loadUsage();loadHistory();}}).observe(send,{attributes:true,attributeFilter:['disabled']});
 setInterval(()=>{if(!document.hidden&&peek())loadUsage();},60000);
 render();loadUsage();
}
