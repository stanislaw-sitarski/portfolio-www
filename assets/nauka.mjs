import {tracks} from './nauka-data.mjs?rev=classroom-start-v1';
import {availableAt,isAvailable,grade} from './nauka-grade.mjs';
import {keyFor as key,empty,normalize,merge,backup,parseBackup,forSync} from './nauka-progress.mjs';

const $ = id => document.getElementById(id);
const storageKey = 's8-nauka-v1';
const points = 20;
function el(tag, text, cls) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (cls) item.className = cls;
  return item;
}
const done = new Set();
const drafts = {};
let local = true, started = null;
const progressState=()=>({started,done:[...done],drafts});
function applyState(state){
  started=state.started;
  done.clear();for(const id of state.done)done.add(id);
  for(const id of Object.keys(drafts))delete drafts[id];
  Object.assign(drafts,state.drafts);
}
try { applyState(normalize(JSON.parse(localStorage.getItem(storageKey)||'null'))); }
catch { local = false; }
let track = tracks[0], attempt = null;
const step = i => track.levels[i];
const hasPrevious = i => track.levels.slice(0,i).every((_,j)=>done.has(key(track,j)));
const unlocked = i => hasPrevious(i) && isAvailable(started,i,Date.now());
const formatDate = date => new Intl.DateTimeFormat('pl-PL',{dateStyle:'medium',timeStyle:'short'}).format(date);
const editors = {
 html:['./studio/index.html','Studio HTML'],
 cpp:['./studio/cpp.html','Studio C++'],
 sql:['./access.html','Database Studio']
};
const labels = {html:'HTML/CSS',cpp:'C++',sql:'SQL'};
const subject = q => q?.subject || track.id;
let activeEditor = null;
function updateScore() {
  $('xp').textContent = done.size*points;
  $('storageNote').textContent = local?'Postęp zapisuje się w tej przeglądarce. Nie potrzebujesz konta.':'Zapis w przeglądarce jest niedostępny. Postęp zostanie tylko do zamknięcia tej strony.';
}
function save() {
  try { localStorage.setItem(storageKey,JSON.stringify(progressState()));local=true; }
  catch { local=false; }
  updateScore();
}
function show(id) {
  for (const part of ['map','quiz','finish']) $(part).hidden=part!==id;
  for (const part of ['courseIntro','quickStart','tracks','courseArchitecture']) $(part).hidden=id!=='map';
}
function renderMap({focus=false}={}) {
  attempt = null; resetEditor(); show('map'); updateScore();
  const firstHtml=drafts['html:struktura'];
  $('quickLesson').textContent=firstHtml?'Wznów pierwszą lekcję →':done.has('html:struktura')?'Powtórz pierwszą lekcję →':'Zacznij pierwszą lekcję →';
  $('lessonLinkStatus').hidden=true;$('lessonLinkStatus').textContent='';
  for (const b of $('tracks').querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.track===track.id));
  $('trackTitle').textContent=track.name;
  $('trackHint').textContent=track.hint;
  const next=track.levels.findIndex((_,i)=>!isAvailable(started,i,Date.now()));
  $('courseSchedule').textContent=started===null?'Pierwszy poziom jest dostępny od razu. Od rozpoczęcia co 7 dni odblokowuje się następny tydzień.':next<0?'Wszystkie tygodnie są już dostępne. Rozwiązuj poziomy po kolei.':'Tydzień '+(next+1)+' otworzy się '+formatDate(availableAt(started,next))+'. Poziomy zaliczasz po kolei.';
  const count=track.levels.filter((_,i)=>done.has(key(track,i))).length;
  $('progress').value=count;$('progress').max=track.levels.length;
  $('progress').setAttribute('aria-label','Zaliczone poziomy w ścieżce '+track.name);
  $('progressText').textContent='Zaliczone poziomy: '+count+' / '+track.levels.length+'.';
  $('practice').textContent=track.practice[0]+' →';$('practice').href=track.practice[1];$('practiceHint').textContent=track.practice[2];
  const current=track.levels.findIndex((_,i)=>!done.has(key(track,i))&&Boolean(drafts[key(track,i)])&&unlocked(i));
  $('resumeProgress').hidden=current<0;
  if(current>=0){$('resumeProgress').textContent='Wznów: '+step(current).name;$('resumeProgress').onclick=()=>start(current);}
  $('path').replaceChildren();
  track.levels.forEach((lvl,i)=>{
    const passed=done.has(key(track,i)), enabled=passed||unlocked(i), date=availableAt(started,i);
    const li=el('li'),b=el('button',undefined,'step'+(passed?' done':enabled?' active':''));
    b.type='button';b.disabled=!enabled;
    const bubble=el('span',passed?'✓':String(i+1),'node');bubble.setAttribute('aria-hidden','true');
    const label=el('span',undefined,'step-label');label.append(el('strong',lvl.name),el('small','Tydzień '+(i+1)+' · '+lvl.detail));
    if(date!==null&&!isAvailable(started,i,Date.now()))label.append(el('small','Od '+formatDate(date)));
    const status=el('span',passed?'Powtórz':enabled?(drafts[key(track,i)]?'Wznów':'Zacznij'):'Zablokowany','state');
    if(passed)b.setAttribute('aria-label',lvl.name+'. Zaliczony. Powtórz.');
    b.append(bubble,label,status);b.addEventListener('click',()=>start(i));li.append(b);$('path').append(li);
  });
  if(focus)$('trackTitle').focus();
}
function changeTrack(id,focus=false) {
  track = tracks.find(t=>t.id===id) || tracks[0];
  renderMap({focus});
}
function fromHash() {
  const hash=location.hash.slice(1);
  if(hash.startsWith('sciezka-'))changeTrack(hash.slice(8));
  else if(hash.startsWith('lekcja-')){
    const parts=hash.slice(7).split(':');
    const requested=tracks.find(t=>t.id===parts[0]);
    if(requested)changeTrack(requested.id);
    const i=requested&&parts.length===2?track.levels.findIndex(l=>l.id===parts[1]):-1;
    if(i>=0&&(done.has(key(track,i))||unlocked(i))){start(i);return;}
    const notice=$('lessonLinkStatus');
    notice.textContent=i<0?'Nie znaleziono tego ćwiczenia. Wybierz lekcję z listy.':'„'+step(i).name+'” nie jest jeszcze dostępne. Zobacz na mapie, co musisz zaliczyć i kiedy otwiera się ten poziom.';
    notice.hidden=false;
  }
  else {
    const newest=Object.keys(drafts).sort((a,b)=>drafts[b].updated-drafts[a].updated)[0];
    if(newest)changeTrack(newest.split(':')[0]);
  }
}
function remember(){
  if(!attempt)return;
  const id=key(track,attempt.i);
  if(done.has(id))return;
  const q=currentQuestion();
  const picked=$('options').querySelector('input:checked');
  const answer=q.accepted?$('codeAnswer').value.slice(0,1200):picked?Number(picked.value):null;
  drafts[id]={index:attempt.n,answer,correct:attempt.correct,updated:Date.now()};
  save();
  scheduleSync();
}
for(const t of tracks){
  const b=el('button',t.name);b.type='button';b.dataset.track=t.id;
  b.addEventListener('click',()=>{history.replaceState(null,'','#sciezka-'+t.id);changeTrack(t.id,true);});
  $('tracks').append(b);
}
window.addEventListener('hashchange',fromHash);
$('quickLesson').addEventListener('click',e=>{
  if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();changeTrack('html');start(0);
});
for(const button of $('starterTags').querySelectorAll('button')){
  button.addEventListener('click',()=>{
    if(!attempt||attempt.correct||!currentQuestion().starterPreview)return;
    const field=$('codeAnswer');
    field.setRangeText(button.dataset.tag,field.selectionStart,field.selectionEnd,'end');
    field.focus();field.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
function start(i){
  if(!step(i)||(!done.has(key(track,i))&&!unlocked(i)))return;
  if(started===null){started=Date.now();save();}
  const id=key(track,i),draft=drafts[id];
  attempt={i,n:draft?.index||0,correct:false,syntaxErrors:0};
  history.replaceState(null,'','#lekcja-'+id);
  $('lessonShare').open=false;
  $('lessonShareUrl').value=location.origin+location.pathname+'#lekcja-'+id;
  $('lessonShareStatus').textContent='';
  show('quiz');renderQuestion(draft);remember();

}
function currentQuestion(){return step(attempt.i).questions[attempt.n];}
function closeEditor(restore=false){
  if(activeEditor===null)return;
  const old=activeEditor;activeEditor=null;
  $('editorPanel').hidden=true;for(const id of ['code','visual'])$(id+'Frame').hidden=true;
  $('codeTool').setAttribute('aria-expanded','false');$('visualTool').setAttribute('aria-expanded','false');
  if(restore)$(old==='visual'?'visualTool':'codeTool').focus();
}
function resetEditor(){
  closeEditor();$('visualTool').hidden=true;
  for(const id of ['code','visual'])$(id+'Frame').removeAttribute('src');
}
function openEditor(mode){
  if(!attempt)return;
  const [path,name]=editors[subject(currentQuestion())]||[];
  if(!path)return;
  const switching=activeEditor!==mode;
  closeEditor();
  if(!switching)return;
  activeEditor=mode;
  $('editorPanel').hidden=false;
  $(mode==='visual'?'visualTool':'codeTool').setAttribute('aria-expanded','true');
  const frame=$(mode+'Frame');frame.hidden=false;
  frame.title=name+' — '+(mode==='visual'?'pomoc graficzna':'edytor kodu');
  if(!frame.hasAttribute('src'))frame.src=path+'?lesson='+mode;
  $('editorNote').textContent=mode==='visual'?'Pomoc: zbuduj przykład w tym widoku, a potem wpisz odpowiedź nad edytorem.':'Możesz tu przećwiczyć kod. Odpowiedź do sprawdzenia wpisz w polu zadania.';
}
$('codeTool').onclick=()=>openEditor('code');
$('visualTool').onclick=()=>openEditor('visual');
$('closeEditor').onclick=()=>closeEditor(true);
$('takeCode').onclick=()=>{
 if(!activeEditor||!attempt||attempt.correct)return;
 const q=currentQuestion(),lang=subject(q);
 const id=lang==='sql'?'queryCode':lang==='cpp'?'code':q.accepted[0].startsWith('<')?'html':'css';
 const input=$(activeEditor+'Frame').contentDocument?.getElementById(id);
 if(!input?.value){$('editorNote').textContent='Edytor nie ma jeszcze kodu do przeniesienia.';return;}
 const fragment=input.value.slice(input.selectionStart,input.selectionEnd);
 if(!fragment.trim()){$('editorNote').textContent='Najpierw zaznacz w edytorze fragment, który chcesz przenieść.';return;}
 $('codeAnswer').value=fragment.slice(0,1200);$('check').disabled=false;$('codeAnswer').focus();remember();
};
$('codeAnswer').addEventListener('input',()=>{if(attempt&&!attempt.correct){$('check').disabled=!$('codeAnswer').value.trim();remember();}});

function renderQuestion(draft) {
  const lvl=step(attempt.i),q=currentQuestion();
  attempt.correct=false;attempt.syntaxErrors=0;resetEditor();
  $('lessonTag').textContent=track.name+' · Tydzień '+(attempt.i+1)+(q.subject?' · '+labels[q.subject]:'');
  $('starterTags').hidden=!q.starterPreview;$('starterPreview').hidden=true;
  $('choiceField').hidden=!!q.accepted;$('codeField').hidden=!q.accepted;$('tools').hidden=!q.accepted;
  $('codeAnswer').value='';$('codeAnswer').readOnly=false;
  if(q.accepted)$('codeTool').textContent='Otwórz edytor kodu: '+editors[subject(q)][1];
  $('lessonTitle').textContent=lvl.name;
  $('prompt').textContent=q.prompt;
  $('questionCount').textContent='Pytanie '+(attempt.n+1)+' z '+lvl.questions.length;
  $('lessonProgress').max=lvl.questions.length;$('lessonProgress').value=attempt.n;
  $('lessonProgress').setAttribute('aria-label','Rozwiązane pytania w poziomie');
  $('snippet').hidden=!q.code;$('snippet').firstElementChild.textContent=q.code||'';
  $('options').replaceChildren();
  (q.choices||[]).forEach((choice,i)=>{
    const label=el('label',undefined,'option');
    const select=el('input');select.type='radio';select.name='answer';select.value=i;
    select.addEventListener('change',()=>{$('check').disabled=false;remember();});
    label.append(select,el('span',choice));$('options').append(label);
  });
  $('check').disabled=true;$('check').hidden=false;
  $('feedback').textContent='';$('feedback').className='';
  $('advance').hidden=true;$('advance').textContent=attempt.n+1===lvl.questions.length?'Zakończ poziom →':'Dalej →';
  if(draft){
    if(q.accepted&&typeof draft.answer==='string')$('codeAnswer').value=draft.answer;
    else if(Number.isInteger(draft.answer)){
      const option=$('options').querySelector('input[value="'+draft.answer+'"]');
      if(option)option.checked=true;
    }
    $('check').disabled=q.accepted?!$('codeAnswer').value.trim():!$('options').querySelector('input:checked');
    if(draft.correct)markCorrect(q,false);
  }
  $('lessonTitle').focus();
}
function markCorrect(q,focus=true){
  attempt.correct=true;$('codeAnswer').readOnly=true;
  $('starterTags').hidden=true;$('starterPreview').hidden=!q.starterPreview;
  $('feedback').className='good';$('feedback').textContent='Dobrze! '+q.why;
  for(const input of $('options').querySelectorAll('input'))input.disabled=true;
  $('lessonProgress').value=attempt.n+1;
  $('check').hidden=true;$('advance').hidden=false;
  if(focus)$('advance').focus();
}
$('answerForm').addEventListener('submit',e=>{
  e.preventDefault();
  if(!attempt||attempt.correct)return;
  const q=currentQuestion(),picked=$('options').querySelector('input:checked');
  if(q.accepted){
    const value=$('codeAnswer').value.trim();if(!value)return;
    const result=grade(value,q,subject(q));
    if(result!=='correct'){
      $('feedback').className='retry';
      if(result==='syntax'){
        attempt.syntaxErrors++;
        $('feedback').textContent='Błąd składni w krótkiej odpowiedzi. Sprawdź zapis polecenia, nawiasy i znaki kończące instrukcję.';
        if(attempt.syntaxErrors===2&&$('visualTool').hidden){$('visualTool').hidden=false;$('feedback').textContent+=' Jeśli chcesz, otwórz pomoc graficzną pod zadaniem.';}
      }else{
        attempt.syntaxErrors=0;
        $('feedback').textContent='To nie jest oczekiwany wynik tego ćwiczenia. Podpowiedź: '+q.why;
      }
      $('codeAnswer').focus();return;
    }
  }else{
    if(!picked)return;
    if(Number(picked.value)!==q.answer){
      $('feedback').className='retry';$('feedback').textContent='Jeszcze nie. Podpowiedź: '+q.why;
      picked.checked=false;$('check').disabled=true;picked.focus();remember();return;
    }
  }
  markCorrect(q);remember();
});
$('advance').addEventListener('click',()=>{
  if(!attempt?.correct)return;
  if(attempt.n+1<step(attempt.i).questions.length){attempt.n++;renderQuestion();remember();return;}
  const id=key(track,attempt.i),earned=!done.has(id);
  const next=attempt.i+1, current=step(attempt.i);
  done.add(id);delete drafts[id];save();scheduleSync();closeEditor();show('finish');
  const message=earned?'Zdobywasz '+points+' XP. ':'Dobra powtórka. Punkty za ten poziom masz już w tej przeglądarce. ';
  $('finishInfo').textContent=message+(!step(next)?'To ostatni poziom tej ścieżki.':unlocked(next)?'Następny poziom jest dostępny.':'Następny tydzień otworzy się '+formatDate(availableAt(started,next))+'.');
  $('comparison').replaceChildren();$('comparison').hidden=!current.outputs;
  if(current.outputs){
    const heading=el('h3','Te same dane, trzy wyniki'),grid=el('div',undefined,'compare');
    current.outputs.forEach((value,i)=>{
      const a=el('article');a.append(el('h3',['Widok HTML/CSS','Wynik C++','Wynik kwerendy SQL'][i]));
      if(i===0&&current.id==='final'){
        const table=el('table');table.append(el('caption','Podium'));
        const hr=el('tr');
        for(const text of ['Kierowca','Czas']){const th=el('th',text);th.scope='col';hr.append(th);}
        const head=el('thead');head.append(hr);table.append(head);
        const body=el('tbody');
        for(const [name,time] of [['Bartek','82.9 s'],['Ala','83.1 s'],['Celina','84.2 s']]){
          const tr=el('tr');tr.append(el('td',name),el('td',time));body.append(tr);
        }
        table.append(body);a.append(table);
      }else if(i===0&&current.id==='projekt'){a.append(el('p','Wyniki','compare-heading'));}
      else if(i===1){const code=el('code',value);const pre=el('pre');pre.append(code);a.append(pre);}
      else a.append(el('p',value));
      grid.append(a);
    });
    $('comparison').append(heading,grid);
  }
  $('nextLevel').hidden=!step(next)||!unlocked(next);$('finishTitle').focus();
});
$('nextLevel').addEventListener('click',()=>{if(attempt)start(attempt.i+1);});
function backToMap(){
  history.replaceState(null,'','#sciezka-'+track.id);
  renderMap({focus:true});
}
$('copyLessonLink').addEventListener('click',async()=>{
  const field=$('lessonShareUrl');
  try{await navigator.clipboard.writeText(field.value);$('lessonShareStatus').textContent='Link skopiowany.';}
  catch{field.focus();field.select();$('lessonShareStatus').textContent='Adres jest zaznaczony. Skopiuj go ręcznie.';}
});
$('leave').addEventListener('click',backToMap);
$('back').addEventListener('click',backToMap);
$('exportProgress').onclick=()=>{
 const link=el('a'),url=URL.createObjectURL(new Blob([backup(progressState())],{type:'application/json'}));
 link.href=url;link.download='na-lekcje-postep.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 $('backupNotice').textContent='Pobrano plik kopii postępu.';
};
$('importProgress').onclick=()=>$('selectProgress').click();
$('selectProgress').onchange=async()=>{
 const input=$('selectProgress'),file=input.files[0];input.value='';if(!file)return;
 if(file.size>100000){$('backupNotice').textContent='Plik kopii jest za duży.';return;}
 try{
  const before=done.size;
  const next=merge(progressState(),parseBackup(await file.text()));
  applyState(next);save();scheduleSync();renderMap();
  $('backupNotice').textContent='Wczytano kopię. Dodane zaliczenia: '+(done.size-before)+'.'+(local?'':' Zapis przeglądarki jest niedostępny.');
 }catch(e){$('backupNotice').textContent=e instanceof SyntaxError?'Nie można odczytać tego pliku JSON.':e.message;}
};
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!$('map').hidden)renderMap();
});
const syncKey='s8-nauka-device-v1', syncUrl='https://portfolio-www.stachu-sitarski.workers.dev/api/course-progress';
const tokenPattern=/^[0-9a-f]{64}$/;
let deviceToken=null,syncBusy=false,syncTimer,expiresTimer;
try {const saved=localStorage.getItem(syncKey);if(tokenPattern.test(saved||''))deviceToken=saved;}catch{}
function notice(text){$('syncNotice').textContent=text;}
function showSync(){
  $('syncNow').hidden=!deviceToken;$('unlinkDevice').hidden=!deviceToken;
}
function setDevice(token){
  if(token&&!tokenPattern.test(token))throw Error('Nie udało się rozpoznać urządzenia.');
  if(token){
    try{localStorage.setItem(syncKey,token);}catch{deviceToken=token;showSync();throw Error('Połączenie działa tylko do zamknięcia tej strony. Przeglądarka zablokowała zapis.');}
  }else{try{localStorage.removeItem(syncKey);}catch{}}
  deviceToken=token;showSync();
}
function acceptRemote(remote){
  const before=progressState();
  const normalized=normalize(remote);
  // A checkpoint never replaces a locally typed answer at the same question.
  for(const [id,draft] of Object.entries(normalized.drafts)){
    const mine=before.drafts[id];
    if(mine?.index===draft.index)normalized.drafts[id]={...mine,updated:Math.max(mine.updated,draft.updated)};
  }
  const combined=merge(before,normalized);
  const old=backup(before),next=backup(combined);
  if(old===next)return;
  applyState(combined);save();
  if(!$('map').hidden)renderMap();
}
async function requestSync(action,params={}){
  const res=await fetch(syncUrl,{method:'POST',credentials:'omit',
   headers:{'Content-Type':'application/json',...(deviceToken?{'Authorization':'Bearer '+deviceToken}:{})},
   body:JSON.stringify({action,...params}),signal:AbortSignal.timeout(9000)});
  const d=await res.json();
  if(!res.ok){
   if(res.status===401)setDevice(null);
   throw Error(d?.error||'Synchronizacja chwilowo niedostępna.');
  }
  return d;
}
function withSync(job){
  if(syncBusy)return;
  syncBusy=true;clearTimeout(syncTimer);
  const controls=['pairCode','pairInput','syncNow','unlinkDevice'].map($);
  const submit=$('pairForm').querySelector('button');
  controls.push(submit);for(const node of controls)node.disabled=true;
  return Promise.resolve().then(job).catch(e=>{notice((e.name==='TypeError'||e.name==='TimeoutError')?'Synchronizacja niedostępna. Postęp zostaje w tej przeglądarce.':e.message);}).finally(()=>{syncBusy=false;for(const node of controls)node.disabled=false;});
}
function syncNow(){
 if(!deviceToken||document.hidden||!navigator.onLine)return;
 return withSync(async()=>{
  const d=await requestSync('sync',{progress:forSync(progressState())});
  acceptRemote(d.progress);
  notice('Postęp zsynchronizowany.');
 });
}
function scheduleSync(){
 if(!deviceToken)return;
 clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,1100);
}
function clearPairCode(){
 clearTimeout(expiresTimer);$('pairOutput').hidden=true;$('pairOutput').textContent='';
}
$('pairCode').onclick=()=>withSync(async()=>{
  if(!deviceToken){const d=await requestSync('create',{label:$('courseDeviceName').value,progress:forSync(progressState())});setDevice(d.token);acceptRemote(d.progress);}
  const d=await requestSync('pair');
  if(typeof d.code!=='string'||!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/.test(d.code))throw Error('Nieprawidłowy kod parowania.');
  clearPairCode();$('pairOutput').textContent=d.code.slice(0,5)+'-'+d.code.slice(5);$('pairOutput').hidden=false;
  notice('Wpisz kod na drugim urządzeniu w ciągu 10 minut. Zadziała tylko raz.');
  expiresTimer=setTimeout(()=>{clearPairCode();notice('Kod wygasł. Możesz wygenerować nowy.');},Math.max(500,d.expires-Date.now()));
});
$('pairForm').onsubmit=e=>{
 e.preventDefault();
 return withSync(async()=>{
  const d=await requestSync('redeem',{code:$('pairInput').value,label:$('courseDeviceName').value,progress:forSync(progressState())});
  setDevice(d.token);acceptRemote(d.progress);$('pairInput').value='';clearPairCode();
  notice('Urządzenia połączone. Postęp zapisuje się automatycznie.');
 });
};
$('syncNow').onclick=syncNow;
$('unlinkDevice').onclick=()=>withSync(async()=>{
 if(!confirm('Odłączyć to urządzenie? Lokalny postęp pozostanie w tej przeglądarce.'))return;
 await requestSync('disconnect');setDevice(null);clearPairCode();notice('Odłączono urządzenie. Postęp lokalny został zachowany.');
});
window.addEventListener('online',syncNow);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow();});
window.setInterval(syncNow,30000);
showSync();renderMap();fromHash();
const joinHash=location.hash.match(/^#sync-join=([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10})$/);
if(location.hash==='#sync'||joinHash){
 $('courseSync').open=true;
 if(joinHash){
  history.replaceState(null,'','#sync');
  $('pairInput').value=joinHash[1].slice(0,5)+'-'+joinHash[1].slice(5);
  notice('Sprawdź kod i nadaj nazwę urządzeniu, a potem wybierz „Połącz”.');
 }
 requestAnimationFrame(()=>$(joinHash?'courseDeviceName':'pairCode').focus());
}
if(deviceToken)syncNow();
