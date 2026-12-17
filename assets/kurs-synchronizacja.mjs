const tokenKey='s8-pelne-kursy-sync-v1';
const endpoint='https://portfolio-www.stachu-sitarski.workers.dev/api/full-course-progress';
const tokenShape=/^[0-9a-f]{64}$/;
const codeShape=/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/;
const courseIds=['html','cpp','sql','mixed'];
const validNumber=n=>Number.isInteger(n)&&n>=1&&n<=100;

// Explicit allowlist. Neither the drafts object nor free-text state is sent.
export function fullCourseProgress(state){
  return Object.fromEntries(courseIds.map(id=>{
    const item=state?.[id];
    return [id,{
      done:Array.isArray(item?.done)?[...new Set(item.done.filter(validNumber))].sort((a,b)=>a-b):[],
      last:validNumber(item?.last)?item.last:null
    }];
  }));
}

export function startCourseSync({read,merge}){
  const $=id=>document.getElementById(id);
  const dialog=$('courseSync'),open=$('openCourseSync');
  if(typeof dialog?.showModal!=='function')return {schedule(){}};
  const status=$('syncStatus'),form=$('redeemCourseCode'),codeInput=$('courseCodeInput');
  let token='',busy=false,timer,codeTimer;
  try {const saved=localStorage.getItem(tokenKey); if(tokenShape.test(saved||''))token=saved;}catch{}
  const controls=[$('makeCourseCode'),$('syncCourseNow'),$('disconnectCourse'),codeInput,form.querySelector('button')];
  function applyControls(){
    $('syncCourseNow').hidden=$('disconnectCourse').hidden=!token;
    form.hidden=!!token;
    for(const control of controls)control.disabled=busy;
  }
  function message(value){status.textContent=value;}
  function hideCode(){
    clearTimeout(codeTimer);
    $('codePanel').hidden=true;$('courseCode').textContent='';
  }
  function writeToken(value){
    const previous=token;
    try{
      if(value){localStorage.setItem(tokenKey,value);}
      else if(localStorage.getItem(tokenKey)===previous){localStorage.removeItem(tokenKey);}
    }catch{throw Error('Nie można zapisać ustawienia synchronizacji. Sprawdź ustawienia pamięci przeglądarki.');}
    token=value;applyControls();
  }
  async function send(action,fields={}){
    const auth=token;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
    let response,result;
    try{
      response=await fetch(endpoint,{
        method:'POST',credentials:'omit',cache:'no-store',signal:controller.signal,
        headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},
        body:JSON.stringify({action,...fields})
      });
      result=await response.json();
    }catch{
      throw Error('Synchronizacja chwilowo niedostępna. Lokalny postęp pozostaje na miejscu.');
    }finally{clearTimeout(timeout);}
    if(!response.ok){
      if(response.status===401&&auth&&token===auth)writeToken('');
      throw Error(typeof result?.error==='string'?result.error:'Nie udało się zsynchronizować postępu.');
    }
    if(!result||typeof result!=='object')throw Error('Nie udało się odczytać odpowiedzi synchronizacji.');
    return result;
  }
  function accept(result){
    if(result.token!==undefined){
      if(!tokenShape.test(result.token))throw Error('Nieprawidłowa odpowiedź parowania.');
      writeToken(result.token);
    }
    if(result.progress)merge(fullCourseProgress(result.progress));
  }
  async function single(work,{silent=false}={}){
    if(busy)return;
    busy=true;applyControls();
    if(!silent)message('Chwila…');
    try{await work();}
    catch(error){if(!silent||dialog.open)message(error.message);}
    finally{busy=false;applyControls();}
  }
  async function sync({silent=false}={}){
    if(!token)return;
    await single(async()=>{
      accept(await send('sync',{progress:fullCourseProgress(read())}));
      if(!silent||dialog.open)message('Postęp zsynchronizowany.');
    },{silent});
  }
  open.hidden=false;
  open.onclick=()=>{
    applyControls();hideCode();
    message(token?'Synchronizacja jest włączona.':'Postęp jest zapisany lokalnie.');
    dialog.showModal();
  };
  dialog.addEventListener('close',hideCode);
  $('makeCourseCode').onclick=()=>single(async()=>{
    hideCode();
    if(!token)accept(await send('create',{progress:fullCourseProgress(read())}));
    else accept(await send('sync',{progress:fullCourseProgress(read())}));
    const {code,expires}=await send('pair');
    if(!codeShape.test(code)||!Number.isFinite(expires))throw Error('Nie udało się uzyskać kodu. Spróbuj ponownie.');
    if(dialog.open){
      $('courseCode').textContent=code.slice(0,5)+'-'+code.slice(5);
      $('codePanel').hidden=false;
      codeTimer=setTimeout(()=>{hideCode();if(dialog.open)message('Kod wygasł. Możesz wygenerować nowy.');},Math.max(500,Math.min(600000,expires-Date.now())));
    }
    message('Kod gotowy. Na drugim urządzeniu wybierz „Synchronizacja” i wpisz kod.');
  });
  form.onsubmit=e=>{
    e.preventDefault();
    const code=codeInput.value.replace(/[\s-]/g,'').toUpperCase();
    if(!codeShape.test(code)){message('Wpisz 10 znaków kodu z drugiego urządzenia.');return;}
    single(async()=>{
      try{
        localStorage.setItem(tokenKey+'-check','1');
        localStorage.removeItem(tokenKey+'-check');
      }catch{throw Error('Przeglądarka nie pozwala zapisać połączenia.');}
      accept(await send('redeem',{code,progress:fullCourseProgress(read())}));
      codeInput.value='';
      message('Połączono. Postęp z obu urządzeń został scalony.');
    });
  };
  $('syncCourseNow').onclick=()=>sync();
  $('disconnectCourse').onclick=()=>single(async()=>{
    await send('disconnect');writeToken('');hideCode();
    message('Odłączono urządzenie. Postęp lokalny nie został usunięty.');
  });
  applyControls();
  if(token)sync({silent:true});
  return {schedule(){
    if(!token)return;
    clearTimeout(timer);
    timer=setTimeout(()=>{if(busy){timer=setTimeout(()=>sync({silent:true}),3000);}else sync({silent:true});},2000);
  }};
}
