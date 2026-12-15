import {tracks} from './nauka-data.mjs';
import {availableAt,isAvailable,grade} from './nauka-grade.mjs';

const $ = id => document.getElementById(id);
const storageKey = 's8-nauka-v1';
const points = 20;
function el(tag, text, cls) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (cls) item.className = cls;
  return item;
}
const key = (track,i) => track.id+':'+track.levels[i].id;
const valid = new Set(tracks.flatMap(track => track.levels.map((_,i)=>key(track,i))));
const done = new Set();
let local = true, started = null;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  const records=Array.isArray(saved)?saved:saved?.done;
  if (Array.isArray(records)) for (const id of records) if (valid.has(id)) done.add(id);
  if (Number.isSafeInteger(saved?.started)&&saved.started>0)started=saved.started;
} catch { local = false; }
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
  try { localStorage.setItem(storageKey,JSON.stringify({done:[...done],started}));local=true; }
  catch { local=false; }
  updateScore();
}
function show(id) {
  for (const part of ['map','quiz','finish']) $(part).hidden=part!==id;
}
function renderMap({focus=false}={}) {
  attempt = null; resetEditor(); show('map'); updateScore();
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
  $('path').replaceChildren();
  track.levels.forEach((lvl,i)=>{
    const passed=done.has(key(track,i)), enabled=passed||unlocked(i), date=availableAt(started,i);
    const li=el('li'),b=el('button',undefined,'step'+(passed?' done':enabled?' active':''));
    b.type='button';b.disabled=!enabled;
    const bubble=el('span',passed?'✓':String(i+1),'node');bubble.setAttribute('aria-hidden','true');
    const label=el('span',undefined,'step-label');label.append(el('strong',lvl.name),el('small','Tydzień '+(i+1)+' · '+lvl.detail));
    if(date!==null&&!isAvailable(started,i,Date.now()))label.append(el('small','Od '+formatDate(date)));
    const status=el('span',passed?'Powtórz':enabled?'Zacznij':'Zablokowany','state');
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
  if(!hash.startsWith('sciezka-'))return;
  changeTrack(hash.slice(8));
}
for(const t of tracks){
  const b=el('button',t.name);b.type='button';b.dataset.track=t.id;
  b.addEventListener('click',()=>{history.replaceState(null,'','#sciezka-'+t.id);changeTrack(t.id,true);});
  $('tracks').append(b);
}
window.addEventListener('hashchange',fromHash);
function start(i){
  if(!step(i)||(!done.has(key(track,i))&&!unlocked(i)))return;
  if(started===null){started=Date.now();save();}
  attempt={i,n:0,correct:false,syntaxErrors:0};
  show('quiz');renderQuestion();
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
 $('codeAnswer').value=fragment.slice(0,1200);$('check').disabled=false;$('codeAnswer').focus();
};
$('codeAnswer').addEventListener('input',()=>{if(attempt&&!attempt.correct)$('check').disabled=!$('codeAnswer').value.trim();});

function renderQuestion() {
  const lvl=step(attempt.i),q=currentQuestion();
  attempt.correct=false;attempt.syntaxErrors=0;resetEditor();
  $('lessonTag').textContent=track.name+' · Tydzień '+(attempt.i+1)+(q.subject?' · '+labels[q.subject]:'');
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
    select.addEventListener('change',()=>{$('check').disabled=false;});
    label.append(select,el('span',choice));$('options').append(label);
  });
  $('check').disabled=true;$('check').hidden=false;
  $('feedback').textContent='';$('feedback').className='';
  $('advance').hidden=true;$('advance').textContent=attempt.n+1===lvl.questions.length?'Zakończ poziom →':'Dalej →';
  $('lessonTitle').focus();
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
      picked.checked=false;$('check').disabled=true;picked.focus();return;
    }
  }
  attempt.correct=true;$('codeAnswer').readOnly=true;
  $('feedback').className='good';$('feedback').textContent='Dobrze! '+q.why;
  for(const input of $('options').querySelectorAll('input'))input.disabled=true;
  $('lessonProgress').value=attempt.n+1;
  $('check').hidden=true;$('advance').hidden=false;$('advance').focus();
});
$('advance').addEventListener('click',()=>{
  if(!attempt?.correct)return;
  if(attempt.n+1<step(attempt.i).questions.length){attempt.n++;renderQuestion();return;}
  const id=key(track,attempt.i),earned=!done.has(id);
  const next=attempt.i+1, current=step(attempt.i);
  done.add(id);save();closeEditor();show('finish');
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
$('leave').addEventListener('click',()=>renderMap({focus:true}));
$('back').addEventListener('click',()=>renderMap({focus:true}));
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!$('map').hidden)renderMap();
});
renderMap();fromHash();
