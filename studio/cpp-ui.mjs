import {catalog,presets,defaults,moduleById,generate,parameterTypes,returnTypes,safeFunctions} from './cpp-modules.mjs?rev=cpp-functions-v2';
const $ = id => document.getElementById(id);
const origin = 'https://portfolio-www.stachu-sitarski.workers.dev';
const viewParam=new URLSearchParams(location.search).get('lesson');
const lessonView=['code','visual'].includes(viewParam)?viewParam:null;
if(lessonView)document.documentElement.classList.add('lesson-embed');
const key = 's8-studio-cpp-v1';
const pages = ['projects','builder','editor','market','mine','ai'];
const cleanName = name => (String(name).trim().replace(/\.(cpp|cc|cxx)$/i,'').replace(/[^\p{L}\p{N}_. -]/gu,'_').replace(/^\.+/,'').slice(0,74) || 'projekt')+'.cpp';
const makeBlock = id => ({id,args:defaults(moduleById(id))});
const starter = () => ({name:'projekt.cpp',blocks:[],code:generate([]).code,stdin:'',functions:[],beforeMain:'',insideMain:''});
function safeProject(p) {
  if (!p || typeof p.code !== 'string' || typeof p.name !== 'string') return starter();
  return {functions:safeFunctions(p.functions),beforeMain:typeof p.beforeMain==='string'?p.beforeMain.slice(0,40000):'',insideMain:typeof p.insideMain==='string'?p.insideMain.slice(0,16000):'',name:cleanName(p.name),code:p.code.slice(0,64000),stdin:typeof p.stdin==='string'?p.stdin.slice(0,8000):'',blocks:(Array.isArray(p.blocks)?p.blocks:[]).slice(0,60).flatMap(b=>{
    const m=moduleById(b?.id);return m?[{id:m.id,args:defaults(m).map((v,i)=>typeof b.args?.[i]==='string'?b.args[i].slice(0,200):v)}]:[];
  })};
}
function load() { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }
const saved=lessonView?{}:load();
let current=safeProject(saved.current), storageTimer, storageDirty=false, controller, suggestion=null, undo=null;
let drafts=Array.isArray(saved.drafts)?saved.drafts.slice(0,20):[];
let templates=Array.isArray(saved.templates)?saved.templates.slice(0,20):[];
function status(s){$('status').textContent=s;}
function collect(){current={...current,name:cleanName($('filename').value),code:$('code').value,stdin:$('input').value,beforeMain:$('cppBeforeMain').value,insideMain:$('cppInsideMain').value};return current;}
function persist(){clearTimeout(storageTimer);if(lessonView){collect();storageDirty=false;return true;}try{localStorage.setItem(key,JSON.stringify({current:collect(),drafts,templates}));storageDirty=false;return true;}catch{storageDirty=true;status('Nie udało się zapisać lokalnie. Pobierz plik .cpp, żeby zachować kod.');return false;}}
function soon(){storageDirty=true;clearTimeout(storageTimer);storageTimer=setTimeout(persist,250);}
function setProject(project){current=safeProject(project);$('filename').value=current.name;$('code').value=current.code;$('input').value=current.stdin;$('cppBeforeMain').value=current.beforeMain;$('cppInsideMain').value=current.insideMain;undo=null;$('undo').disabled=true;hideProposal();renderBlocks();renderFunctions();persist();}
function showPage(){const hash=location.hash.slice(1),page=(lessonView?(lessonView==='code'?'editor':(['builder','market','editor'].includes(hash)?hash:'builder')):pages.includes(hash)?hash:'builder');for(const name of pages)$(name).hidden=name!==page;for(const b of document.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',String(b.dataset.page===page));}
function go(name){if(location.hash!=='#'+name)location.hash=name;showPage();}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>go(b.dataset.page);
window.addEventListener('hashchange',showPage);
window.addEventListener('pagehide',()=>{if(storageDirty)persist();});
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function action(text,fn){const b=node('button',text);b.type='button';b.onclick=fn;return b;}
function card(name,desc){const a=node('article');a.className='card';a.append(node('h3',name),node('p',desc));return a;}
function add(ids){
  if(current.blocks.length+ids.length>60){status('Projekt może mieć maksymalnie 60 modułów.');return;}
  current.blocks.push(...ids.map(makeBlock));renderBlocks();persist();status(ids.length===1?'Dodano moduł: '+moduleById(ids[0]).name+'.':'Dodano zestaw modułów.');
}
function renderBlocks(){
  const root=$('blocks');root.replaceChildren();$('empty').hidden=current.blocks.length>0;
  current.blocks.forEach((b,i)=>{
    const m=moduleById(b.id), li=node('li'), a=card(m.name,m.description);
    for(const [j,[name]] of m.fields.entries()){ const label=node('label',name), input=node('input');input.value=b.args[j];input.maxLength=200;input.addEventListener('input',()=>{b.args[j]=input.value;soon();});label.append(input);a.append(label); }
    const bar=node('div');bar.className='actions';
    for(const [label,shift] of [['Przesuń w górę',-1],['Przesuń w dół',1]]){
      const target=i+shift;
      const button=action(label,()=>{[current.blocks[i],current.blocks[target]]=[current.blocks[target],current.blocks[i]];renderBlocks();persist();status('Przeniesiono: '+m.name+'.');});
      button.disabled=target<0||target>=current.blocks.length;bar.append(button);
    }
    bar.append(action('Usuń',()=>{current.blocks.splice(i,1);renderBlocks();persist();status('Usunięto: '+m.name+'.');}));
    a.append(bar);li.append(a);root.append(li);
  });
}
function labeled(target,title,control){const label=node('label',title);label.append(control);target.append(label);return control;}
function functionField(target,title,object,key,config={}){
  const el=node(config.values?'select':config.multiline?'textarea':'input');
  if(config.values)el.append(...config.values.map(value=>new Option(value,value)));
  if(config.max)el.maxLength=config.max;
  if(config.multiline)el.rows=4;
  if(config.hint)el.placeholder=config.hint;
  el.value=object[key];el.oninput=()=>{object[key]=el.value;soon();};
  return labeled(target,title,el);
}
function renderFunctions(){
  const root=$('functionList');root.replaceChildren();
  $('addFunction').disabled=current.functions.length>=12;
  current.functions.forEach((f,i)=>{
    const a=card('Funkcja '+(i+1),'Definicja zostanie wstawiona przed funkcją main.');
    functionField(a,'Nazwa funkcji',f,'name',{max:48});
    functionField(a,'Typ zwracany',f,'type',{values:returnTypes});
    const call=node('input');call.type='checkbox';call.checked=f.call;
    labeled(a,'Wywołaj w main (pokaż wynik funkcji zwracającej wartość)',call);
    const argInputs=[];
    f.params.forEach((param,j)=>{
      const row=node('fieldset');row.append(node('legend','Parametr '+(j+1)));
      functionField(row,'Typ parametru',param,'type',{values:parameterTypes});
      functionField(row,'Nazwa parametru',param,'name',{max:48});
      const arg=functionField(row,'Argument do wywołania',param,'arg',{max:200,hint:'np. 5'});
      arg.parentElement.hidden=!f.call;argInputs.push(arg);
      row.append(action('Usuń parametr',()=>{f.params.splice(j,1);renderFunctions();persist();}));a.append(row);
    });
    call.onchange=()=>{f.call=call.checked;argInputs.forEach(arg=>arg.parentElement.hidden=!f.call);soon();};
    const addParam=action('Dodaj parametr',()=>{let next=1;while(f.params.some(p=>p.name.trim()==='x'+next))next++;f.params.push({name:'x'+next,type:'int',arg:'0'});renderFunctions();persist();$('functionList').children[i].querySelector('fieldset:last-of-type input').focus();});
    addParam.disabled=f.params.length>=10;a.append(addParam);
    functionField(a,'Kod funkcji',f,'body',{max:3000,multiline:true,hint:'return x * x;'});
    a.append(action('Usuń funkcję',()=>{current.functions.splice(i,1);renderFunctions();persist();}));
    root.append(a);
  });
}
$('addFunction').onclick=()=>{
  if(current.functions.length>=12)return;
  let next=1;while(current.functions.some(f=>f.name.trim()==='funkcja'+next))next++;
  current.functions.push({name:'funkcja'+next,type:'int',body:'return 0;',call:false,params:[]});
  renderFunctions();persist();$('functionList').lastElementChild.querySelector('input').focus();
};
function renderMarket(){
  const search=$('search').value.trim().toLocaleLowerCase('pl'), cat=$('category').value, root=$('catalog');
  root.replaceChildren();
  for(const m of catalog.filter(m=>(!cat||cat===m.category)&&[m.name,m.category,m.description].join(' ').toLocaleLowerCase('pl').includes(search))){
    const a=card(m.name,m.description),tag=node('span',m.category);tag.className='tag';a.prepend(tag);a.append(action('Dodaj moduł',()=>add([m.id])));root.append(a);
  }
  if(!root.childElementCount)root.append(node('p','Nie znaleziono pasujących modułów.'));
}
$('category').append(new Option('Wszystkie',''),...[...new Set(catalog.map(m=>m.category))].map(c=>new Option(c,c)));
for(const p of presets){const a=card(p.name,p.description);a.append(action('Dodaj zestaw',()=>{add(p.ids);go('builder');}));$('presets').append(a);}
$('search').oninput=renderMarket;$('category').onchange=renderMarket;$('toMarket').onclick=()=>go('market');
$('generate').onclick=()=>{
  collect();
  if(!current.blocks.length&&!current.functions.length&&!current.beforeMain.trim()&&!current.insideMain.trim()){status('Dodaj przynajmniej jeden moduł lub funkcję.');return;}
  let result;try{result=generate(current.blocks,current.functions,current);}catch(e){status(e.message);return;}
  if(result.code.length>64000){status('Wygenerowany kod przekracza limit 64 000 znaków.');return;}
  if($('code').value!==generate([]).code&&$('code').value!==result.code&&!confirm('Zastąpić aktualny kod i dane wejściowe nowym programem z modułów?'))return;
  $('code').value=result.code;$('input').value=result.stdin;persist();go('editor');status('Wygenerowano program C++17.');
};
for(const id of ['filename','code','input','cppBeforeMain','cppInsideMain'])$(id).oninput=soon;
function snapshot(){return safeProject(collect());}
function renderSaved(entries, root, kind){
  root.replaceChildren();
  for(const entry of entries){
    if(typeof entry?.label!=='string'||!entry.data)continue;
    const a=card(entry.label,kind);
    a.append(action('Otwórz',()=>{if(!confirm('Otworzyć zapis i zastąpić bieżący projekt?'))return;setProject(entry.data);go('editor');status('Otwarto: '+entry.label+'.');}),action('Usuń',()=>{if(!confirm('Usunąć zapis „'+entry.label+'”?'))return;entries.splice(entries.indexOf(entry),1);persist();renderSaved(entries,root,kind);}));
    root.append(a);
  }
  if(!root.childElementCount)root.append(node('p','Brak zapisów.'));
}
const drawSaved=()=>{renderSaved(drafts,$('drafts'),'Szkic lokalny');renderSaved(templates,$('templates'),'Szablon lokalny');};
function saveEntry(entries,label){
  const i=entries.findIndex(e=>e?.label===label);
  if(i>=0&&!confirm('Zastąpić zapis o tej nazwie?'))return false;
  if(i<0&&entries.length>=20){status('Limit to 20 zapisów w tej sekcji. Usuń niepotrzebny zapis.');return false;}
  entries.splice(i<0?entries.length:i,i<0?0:1,{label,data:snapshot()});
  const ok=persist();drawSaved();if(ok)status('Zapisano: '+label+'.');return ok;
}
$('save').onclick=()=>saveEntry(drafts,cleanName($('filename').value));
$('templateForm').onsubmit=e=>{e.preventDefault();const n=$('templateName').value.trim();if(n&&saveEntry(templates,n))$('templateName').value='';};
$('new').onclick=()=>{if(!confirm('Rozpocząć nowy projekt? Niezapisane zmiany bieżącego projektu zostaną zastąpione.'))return;setProject(starter());go('builder');status('Nowy szkic.');};
$('import').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  if(!/\.(cpp|cc|cxx|txt)$/i.test(file.name)||file.size>128000){status('Wybierz tekstowy plik .cpp, .cc, .cxx lub .txt do 128 kB.');return;}
  if(!confirm('Wczytać plik i zastąpić bieżący projekt?'))return;
  try {const code=await file.text();if(code.length>64000||code.includes('\0'))throw Error('Kod musi być tekstem do 64 000 znaków.');setProject({...starter(),name:file.name,code});go('editor');status('Wczytano plik.');}
  catch(e){status(e.message);}
};
for(const b of document.querySelectorAll('[data-export]'))b.onclick=()=>{
  const p=snapshot(), url=URL.createObjectURL(new Blob([p.code],{type:'text/plain;charset=utf-8'})), a=node('a');
  a.href=url;a.download=p.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value);status('Skopiowano kod.');}catch{$('code').select();status('Kod został zaznaczony. Skopiuj go klawiszami Ctrl+C.');}};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function get(url,options){
  const res=await fetch(url,options);
  if(!res.ok){let msg='HTTP '+res.status;try{msg=(await res.json()).error||msg;}catch{}throw Error(msg);}
  return res.json();
}
$('run').onclick=async()=>{
  if(controller)return;
  const code=$('code').value,stdin=$('input').value;
  if(!code.trim()){ $('runStatus').textContent='Wpisz kod programu.';return; }
  if(code.length>64000||stdin.length>8000){$('runStatus').textContent='Kod lub wejście przekracza limit rozmiaru.';return;}
  controller=new AbortController();const signal=controller.signal, timeout=setTimeout(()=>controller?.abort('timeout'),35000);
  const base='https://ce.judge0.com';
  $('run').disabled=true;$('stop').hidden=false;$('output').textContent='';$('errors').hidden=true;$('runStatus').textContent='Wysyłam kod do Judge0…';
  try {
    const versions=await get(base+'/languages',{signal});
    const lang=versions.filter(v=>/^C\+\+ \(GCC \d/.test(v.name)).sort((a,b)=>parseInt(b.name.split('GCC ')[1])-parseInt(a.name.split('GCC ')[1]))[0];
    if(!lang)throw Error('Brak dostępnej wersji GCC.');
    const {token}=await get(base+'/submissions?base64_encoded=false&wait=false',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language_id:lang.id,source_code:code,stdin,compiler_options:'-std=c++17',cpu_time_limit:2,enable_network:false}),signal});
    if(typeof token!=='string'||!token)throw Error('Judge0 nie zwróciło identyfikatora zadania.');
    $('runStatus').textContent='Kompilacja i uruchamianie…';
    for(let i=0;i<24;i++){
      await delay(800);signal.throwIfAborted();
      const d=await get(base+'/submissions/'+encodeURIComponent(token)+'?base64_encoded=false&fields=status,stdout,stderr,compile_output,message',{signal});
      if(!Number.isInteger(d.status?.id))throw Error('Nieprawidłowa odpowiedź kompilatora.');
      if(d.status.id<=2)continue;
      $('output').textContent=d.stdout??'';
      const diagnostics=[d.compile_output,d.stderr,d.message].filter(Boolean).join('\n');
      $('errors').textContent=diagnostics;$('errors').hidden=!diagnostics;
      $('runStatus').textContent=({3:'Program zakończył się poprawnie.',4:'Wynik niezgodny.',5:'Przekroczono limit czasu programu.',6:'Błąd kompilacji.'})[d.status.id]||'Program lub usługa zwróciły błąd.';
      return;
    }
    throw Error('Przekroczono czas oczekiwania na Judge0.');
  }catch(e){$('runStatus').textContent=signal.aborted?(signal.reason==='timeout'?'Przekroczono czas oczekiwania.':'Anulowano oczekiwanie. Wysłane zadanie może dokończyć się w Judge0.'):'Kompilator niedostępny: '+e.message;}
  finally{clearTimeout(timeout);controller=null;$('run').disabled=false;$('stop').hidden=true;}
};
$('stop').onclick=()=>controller?.abort('cancel');
function hideProposal(){suggestion=null;$('proposal').hidden=true;$('aiCode').textContent='';}
async function checkAi(){
  if(location.origin!==origin)return;
  get('/api/studio-architecture-access',{signal:AbortSignal.timeout(6000)}).then(v=>{
   if(v.public===true)document.querySelector('[data-studio-architecture-link]').hidden=false;
  }).catch(()=>{});
  try{const s=await get('/api/session',{signal:AbortSignal.timeout(8000)});if(s.architectureAvailable===true)document.querySelector('[data-studio-architecture-link]').hidden=false;if(s.capabilities?.ai){$('locked').hidden=true;$('loginLink').hidden=true;$('aiControls').hidden=false;}}catch{}
}
let qwenChat=null;
function qwenConversation(){
 if(!qwenChat&&window.mountStudioQwenChat)qwenChat=window.mountStudioQwenChat({root:$('qwenConversation'), input:$('prompt'),send:$('ask'),language:'cpp',onReset:()=>{hideProposal();$('aiStatus').textContent='';}});
 return qwenChat;
}
window.addEventListener('DOMContentLoaded',qwenConversation,{once:true});
$('ask').onclick=async()=>{
  if($('aiControls').hidden||$('ask').disabled)return;
  const prompt=$('prompt').value.trim(),code=$('code').value,chat=qwenConversation();
  if(!prompt||!chat)return;
  const args=chat.begin(prompt);if(!args)return;
  if(args.intent==='edit')hideProposal();
  $('ask').disabled=true;$('aiStatus').textContent='Qwen odpowiada…';
  try{
    const d=await get('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:'cpp',prompt,code:args.includeCode?code:'',intent:args.intent,turns:args.turns,history:args.history}),signal:AbortSignal.timeout(65000)});
    if(args.intent==='edit'){
     if(typeof d.code!=='string'||!d.code.trim()||d.code.length>64000)throw Error('Nieprawidłowa propozycja kodu.');
     suggestion={before:code,after:d.code};$('aiCode').textContent=d.code;$('proposal').hidden=false;
    }
    chat.success(d.message);$('aiStatus').textContent='';
  }catch(e){chat.error(e.message);$('aiStatus').textContent='Nie udało się uzyskać odpowiedzi.';}finally{$('ask').disabled=false;}
};
$('applyAi').onclick=()=>{
  if(!suggestion)return;
  if($('code').value!==suggestion.before&&!confirm('Kod zmienił się od wysłania pytania. Zastąpić go propozycją AI?'))return;
  undo={before:$('code').value,after:suggestion.after};$('code').value=undo.after;$('undo').disabled=false;hideProposal();persist();go('editor');status('Zastosowano propozycję Qwen.');
};
$('rejectAi').onclick=()=>{hideProposal();$('aiStatus').textContent='Odrzucono propozycję.';};
$('undo').onclick=()=>{if(!undo||($('code').value!==undo.after&&!confirm('Cofnięcie zastąpi także późniejsze zmiany w edytorze. Kontynuować?')))return;$('code').value=undo.before;undo=null;$('undo').disabled=true;persist();go('editor');status('Cofnięto propozycję Qwen.');};
setProject(current);renderMarket();drawSaved();showPage();if(!lessonView)checkAi();

if(!lessonView&&location.origin===origin)import('./workshop.mjs?rev=studio-workshop-v2').then(({mountWorkshop})=>{
 mountWorkshop({
  lang:'cpp',trigger:document.querySelector('[data-workshop]'),
  project:()=>({filename:$('filename').value,payload:{code:$('code').value}}),
  selection:()=>{const el=$('code');return {code:el.value.slice(el.selectionStart,el.selectionEnd)};},
  restore:({filename,payload})=>{setProject({...collect(),name:filename,code:payload.code});go('editor');status('Przywrócono kod z warsztatu.');},
  insert:payload=>{const el=$('code');if(el.value.length+payload.code.length+1>64000)throw Error('Kod po wstawieniu przekroczyłby limit 64 000 znaków.');el.value+=(el.value&&!el.value.endsWith('\n')?'\n':'')+payload.code;hideProposal();persist();go('editor');status('Wstawiono fragment z warsztatu.');},
 });
}).catch(()=>{});
