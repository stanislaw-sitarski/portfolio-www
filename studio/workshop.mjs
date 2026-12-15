const officialOrigin='https://portfolio-www.stachu-sitarski.workers.dev';
const make=(tag,text,klass)=>{
 const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(klass)el.className=klass;return el;
};
const button=(text,handler)=>{
 const el=make('button',text);el.type='button';el.addEventListener('click',handler);return el;
};
function emptyPayload(lang){return lang==='html'?{html:'',css:''}:{code:''};}
export function mountWorkshop({lang,trigger,project,selection,restore,insert}){
 if(location.origin!==officialOrigin||!trigger||!window.HTMLDialogElement||!['html','cpp'].includes(lang))return;
 const view=make('dialog',undefined,'private-workshop');
 view.setAttribute('aria-labelledby','private-workshop-title');
 const top=make('div',undefined,'pw-top'), headline=make('div');
 const kicker=make('p',lang==='html'?'HTML / CSS · KONTO ZAUFANE':'C++ · KONTO ZAUFANE','pw-kicker');
 const title=make('h2','Prywatny warsztat');title.id='private-workshop-title';
 headline.append(kicker,title);
 const close=button('Zamknij',()=>view.close());
 top.append(headline,close);view.append(top,
  make('p','Wersje i fragmenty zobaczysz po zalogowaniu na to samo konto GitHub. Kod wysyłamy do warsztatu tylko po kliknięciu „Zapisz”. Nie zapisuj haseł ani kluczy.'));
 const tabs=make('div',undefined,'pw-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Widok warsztatu');
 const versionTab=button('Wersje projektu',()=>showTab('version')),snippetTab=button('Moje fragmenty',()=>showTab('snippet')),reviewTab=button('Przegląd przed oddaniem',()=>showTab('review'));
 for(const b of [versionTab,snippetTab,reviewTab])tabs.append(b);
 view.append(tabs);
 const status=make('p',undefined,'pw-status'); status.setAttribute('role','status');view.append(status);
 const content=make('div',undefined,'pw-grid'), form=make('form'), library=make('div');
 const formHeader=make('h3');
 const label=make('label','Nazwa zapisu'),name=make('input');name.required=true;name.maxLength=80;name.placeholder='np. Na sprawdzian';label.append(name);
 const note=make('p');
 const fields=make('div');
 const snippetFields=Object.fromEntries(Object.keys(emptyPayload(lang)).map(k=>{
  const label=make('label',({html:'Fragment HTML',css:'Fragment CSS',code:'Fragment C++'})[k]);
  const area=make('textarea');area.rows=4;area.spellcheck=false;area.maxLength=16384;label.append(area);fields.append(label);return [k,area];
 }));
 const fromSelection=button('Wczytaj zaznaczenie z edytora',()=>{
  const selected=selection();
  for(const [key,el] of Object.entries(snippetFields))el.value=selected[key]||'';
  setStatus(Object.values(selected).some(Boolean)?'Wczytano zaznaczony kod.':'Najpierw zaznacz kod w edytorze albo wpisz fragment tutaj.');
 });
 const save=make('button','Zapisz','pw-primary');save.type='submit';
 form.append(formHeader,label,note,fields,fromSelection,save);
 const listTitle=make('h3','Zapisane w tym języku'), usage=make('p',undefined,'pw-usage');
 const filterLabel=make('label','Szukaj w zapisach'),filter=make('input');filter.type='search';filter.autocomplete='off';filterLabel.append(filter);
 const list=make('ul',undefined,'pw-list');
 library.append(listTitle,usage,filterLabel,list);content.append(form,library);view.append(content);
 const review=make('div',undefined,'pw-review'),reviewList=make('ul',undefined,'pw-list');
 const reviewRun=button('Sprawdź aktualny kod',runReview);reviewRun.classList.add('pw-primary');
 review.append(make('p','Szybka lista kontrolna. Sprawdzenie działa w tej przeglądarce, bez uruchamiania kodu i bez wysyłania go do AI. Nie zastępuje testu ani kompilacji.'),reviewRun,reviewList);
 view.append(review); document.body.append(view);

 let tab='version',items=[],quota=null,allowed=false,busy=false,listPending=null;
 const setStatus=text=>{status.textContent=text;};
 function lockOut(){
  allowed=false;trigger.hidden=true;items=[];quota=null;list.replaceChildren();reviewList.replaceChildren();
  form.reset();filter.value='';
  if(view.open)view.close();
 }
 async function request(action,extra={}){
  const res=await fetch('/api/studio-workshop',{method:'POST',credentials:'same-origin',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({action,lang,...extra}),signal:AbortSignal.timeout(10000)});
  if(res.status===401||res.status===403){lockOut();throw Error('Sesja wygasła albo konto nie ma dostępu.');}
  const data=await res.json().catch(()=>null);
  if(!res.ok||!data)throw Error(data?.error||'Nie można teraz połączyć się z warsztatem.');
  return data;
 }
 async function sync(){
  if(listPending)return listPending;
  listPending=(async()=>{
   try{
    const data=await request('list');
    if(!Array.isArray(data.items)||!Number.isInteger(data.usage?.count)||!Number.isInteger(data.limits?.count))throw Error();
    items=data.items;quota=data;allowed=true;trigger.hidden=false;if(view.open)draw();return true;
   }catch{return false;}
  })();
  try{return await listPending;}finally{listPending=null;}
 }
 function showTab(next,clear=true){
  tab=next;
  for(const [name,b] of [['version',versionTab],['snippet',snippetTab],['review',reviewTab]])b.setAttribute('aria-pressed',String(tab===name));
  const snippets=tab==='snippet';
  content.hidden=tab==='review';review.hidden=tab!=='review';
  fields.hidden=fromSelection.hidden=!snippets;
  formHeader.textContent=snippets?'Nowy fragment':'Zapisz bieżącą wersję';
  note.textContent=snippets?'Wpisz fragment lub użyj zaznaczenia.':'Zapis obejmuje kod i nazwę pliku, bez bloków generatora i wejścia konsoli.';
  if(clear)setStatus('');
  draw();
 }
 function draw(){
  if(quota)usage.textContent='Wersje i fragmenty, oba języki: '+quota.usage.count+' / '+quota.limits.count+
    ' · '+Math.ceil(quota.usage.bytes/1024)+' / '+Math.round(quota.limits.bytes/1024)+' KiB';
  const query=filter.value.trim().toLocaleLowerCase('pl');
  list.replaceChildren();
  const shown=items.filter(row=>row.kind===tab&&[row.title,row.filename].some(t=>t.toLocaleLowerCase('pl').includes(query)));
  if(!shown.length){list.append(make('li',query?'Nie znaleziono zapisów.':'Tu pojawią się Twoje zapisy.','pw-empty'));return;}
  for(const row of shown){
   const li=make('li',undefined,'pw-row'), head=make('strong',row.title);
   const detail=make('small',row.filename+' · '+new Intl.DateTimeFormat('pl',{dateStyle:'short',timeStyle:'short'}).format(row.created));
   const bar=make('div',undefined,'pw-buttons');
   const use=button(row.kind==='version'?'Przywróć wersję':'Wstaw do edytora',()=>run(async()=>{
    const {item}=await request('read',{id:row.id});
    if(!view.open||!item?.payload)return;
    if(row.kind==='version'){
     if(!confirm('Przywrócić „'+row.title+'” i zastąpić bieżący kod?'))return;
     restore(item);
    }else insert(item.payload);
    view.close();
   }));
   const del=button('Usuń',()=>run(async()=>{
    if(!confirm('Usunąć z warsztatu „'+row.title+'”?'))return;
    await request('delete',{id:row.id});
    items=items.filter(it=>it.id!==row.id);draw();
    setStatus(await sync()?'Zapis usunięty.':'Zapis usunięty, ale nie udało się odświeżyć listy.');
   }));
   use.setAttribute('aria-label',use.textContent+': '+row.title);
   del.setAttribute('aria-label','Usuń: '+row.title);
   bar.append(use,del);li.append(head,detail,bar);list.append(li);
  }
 }
 async function run(fn){
  if(busy||!allowed)return;
  busy=true;form.setAttribute('aria-busy','true');setStatus('');
  try{await fn();}catch(e){if(view.open)setStatus(e?.message||'Nie udało się wykonać tej czynności.');}
  finally{busy=false;form.removeAttribute('aria-busy');}
 }
 async function runReview(){
  await run(async()=>{
   if(!await sync()){if(view.open)setStatus('Nie udało się potwierdzić dostępu.');return;}
   const source=project();
   const {reviewProject}=await import('./project-review.mjs?rev=studio-workshop-v1');
   if(!view.open||tab!=='review'||!allowed)return;
   reviewList.replaceChildren();
   for(const row of reviewProject(lang,source.payload,source.filename)){
    const li=make('li',undefined,'pw-row');
    const label=row.status==='ok'?'OK':row.status==='warn'?'Sprawdź':'Wskazówka';
    li.dataset.state=row.status;
    li.append(make('strong',label+' · '+row.title),make('p',row.detail));
    reviewList.append(li);
   }
   setStatus('Przegląd gotowy.');
  });
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();
  run(async()=>{
   const title=name.value.trim();if(!title){name.focus();setStatus('Wpisz nazwę zapisu.');return;}
   const activeTab=tab,source=project();
   const payload=activeTab==='version'?source.payload:Object.fromEntries(Object.entries(snippetFields).map(([k,el])=>[k,el.value]));
   if(!Object.values(payload).some(x=>x.trim())){setStatus('Najpierw dodaj kod.');return;}
   const fallback=lang==='html'?'projekt.html':'projekt.cpp';
   const filename=String(source.filename||'').trim().replace(/[\\/\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'_').slice(0,100)||fallback;
   const {item}=await request('save',{kind:activeTab,title,filename:activeTab==='snippet'?(lang==='html'?'fragment.html':'fragment.cpp'):filename,payload});
   if(item){items.unshift(item);draw();}
   form.reset();
   setStatus(await sync()?'Zapisano na tym koncie.':'Zapisano, ale nie udało się odświeżyć listy.');
  });
 });
 filter.addEventListener('input',draw);
 view.addEventListener('close',()=>{reviewList.replaceChildren();if(!trigger.hidden)trigger.focus();});
 trigger.addEventListener('click',async()=>{
  if(view.open||!allowed)return;
  await sync();if(!allowed||view.open)return;
  filter.value='';showTab('version');view.showModal();close.focus();
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
 window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
 setInterval(()=>{if(!document.hidden&&allowed)sync();},60000);
 showTab('version');sync();
}
