(() => {
 'use strict';
 const root = document.documentElement;
 const scope = root.dataset.themeScope;
 if (!['portfolio','studio'].includes(scope)) return;
 if (scope === 'studio' && ['code','visual'].includes(new URLSearchParams(location.search).get('lesson'))) return;
 const defaultTheme = {id:'default',token:'default',name:scope==='studio'?'Studio Pro':'Spectrum',description:'Oryginalny wygląd.'};
 let themes=[];
 const wallpapers=Object.freeze({
  'stachu-night':'https://stanislaw-sitarski.github.io/assets/stachu-night.webp',
  'night-plan':'https://stanislaw-sitarski.github.io/assets/night-plan.svg',
  'night-section':'https://stanislaw-sitarski.github.io/assets/night-section.svg',
 });
 const pageUrl = new URL(location.href);
 const variables = ['base','panel','card','input','border','text','muted','accent','selected','string','keyword','number','error'];
 const luminance = hex => [0,2,4].map((n,i) => {
  const x = parseInt(hex.slice(n+1,n+3),16)/255;
  return (x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];
 }).reduce((a,b)=>a+b,0);
 const contrast = (a,b) => {
  const x=luminance(a), y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
 };
 function resolve(token){
  if(token==='default')return defaultTheme;
  const built=themes.find(([id])=>id===token);
  if(built)return {token,name:built[1],description:built[2],id:token,exclusive:token.startsWith('owner-')};
  if(typeof token!=='string'||!/^x-[A-Za-z0-9_-]{1,400}$/.test(token))return null;
  try{
   const bytes=Uint8Array.from(atob(token.slice(2).replace(/-/g,'+').replace(/_/g,'/')), x=>x.charCodeAt(0));
   const obj=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   if(!Array.isArray(obj)||!((obj[0]===1&&obj.length===5)||(obj[0]===2&&obj.length===6)))return null;
   const [,rawName,base,panel,accent,wallpaperId]=obj;
   if(obj[0]===2&&(typeof wallpaperId!=='string'||!Object.hasOwn(wallpapers,wallpaperId)))return null;
   const wallpaper=obj[0]===2?wallpapers[wallpaperId]:null;
   if(typeof rawName!=='string'||!rawName.trim()||rawName.length>44||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(rawName))return null;
   if(![base,panel,accent].every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)))return null;
   if([base,panel].some(c=>contrast(c,accent)<4.5))return null;
   const ink=['#ffffff','#151515'].find(t=>[base,panel].every(c=>contrast(t,c)>=4.5));
   if(!ink||(wallpaper&&ink!=='#ffffff'))return null;
   return {id:'custom',token,name:rawName.trim(),description:wallpaper?'Indywidualny motyw z linku · grafika w tle.':'Indywidualny motyw z linku.',wallpaper,colors:[base,panel,accent],scheme:ink==='#ffffff'?'dark':'light',
    palette:[base,panel,panel,panel,accent,ink,ink,accent,panel,ink,accent,accent,ink]};
  }catch{return null;}
 }
 const standard=resolve('default');
 let linkToken=pageUrl.searchParams.get('motyw');
 const fromLink=()=>linkToken?.startsWith('owner-')?null:resolve(linkToken);
 const worker='https://portfolio-www.stachu-sitarski.workers.dev';
 const portfolio='https://stanislaw-sitarski.github.io';
 const supported=scope==='studio'?location.origin===worker:location.origin===portfolio;
 const connectionKey='s8-theme-portfolio-credential-v1', pendingKey='s8-theme-portfolio-pending-v1', pairedKey='s8-nauka-device-v1';
 const hexPattern=/^[a-f0-9]{64}$/;
 const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 const read=(k)=>{try{return localStorage.getItem(k);}catch{return null;}};
 const write=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true;}catch{return false;}};
 let account=null,method=null,loadEpoch=0;
 const active=()=>account?(fromLink()||account.selected||standard):standard;
 async function themeCall(action,via,extra={}){
  if(via==='studio')return fetch(worker+'/api/studio-theme',action==='get'?{cache:'no-store'}:{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...extra}),
  });
  const auth=via==='device'?read(pairedKey):via==='portfolio'?read(connectionKey):null;
  return fetch(worker+'/api/portfolio-theme',{
   method:'POST',credentials:'omit',cache:'no-store',
   headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},
   body:JSON.stringify({action,device:via==='device',...extra}),
  });
 }
 function acceptAccount(data,via){
  if(!Array.isArray(data?.themes))throw Error('Missing theme catalog');
  themes=data.themes.filter(row=>Array.isArray(row)&&row.length===3&&
   row.every(v=>typeof v==='string')&&/^(?:[a-z]{1,20}|owner-[a-z0-9]{1,16})$/.test(row[0]));
  method=via;
  const personal=resolve(data.personal);
  account={personal:personal?.id==='custom'?personal:null,selected:resolve(data.selected)};
 }
 async function startConnection(){
  if(scope==='studio'){location.assign(worker+'/auth/login');return;}
  const verifier=hex(crypto.getRandomValues(new Uint8Array(32)));
  const challenge=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  sessionStorage.setItem(pendingKey,JSON.stringify({verifier,search:location.search,previous:location.hash,created:Date.now()}));
  location.assign(worker+'/auth/portfolio-theme?challenge='+challenge);
 }
 async function completeConnection(){
  const m=location.hash.match(/^#theme-connect=([a-f0-9]{64}|error)$/);
  if(!m||scope!=='portfolio')return null;
  let pending;
  try{pending=JSON.parse(sessionStorage.getItem(pendingKey)||'null');sessionStorage.removeItem(pendingKey);}catch{}
  const dest=new URL(location.origin+'/');
  if(typeof pending?.previous==='string'&&/^#[a-z0-9-]{1,60}$/i.test(pending.previous))dest.hash=pending.previous;
  if(typeof pending?.search==='string')dest.search=pending.search;
  history.replaceState(history.state,'',dest);
  window.dispatchEvent(new Event('hashchange'));
  linkToken=dest.searchParams.get('motyw');
  if(m[1]==='error'||!hexPattern.test(pending?.verifier||'')||Date.now()-pending.created>10*60000)
   return 'Nie udało się połączyć konta. Spróbuj jeszcze raz.';
  try{
   const r=await themeCall('redeem',null,{code:m[1],verifier:pending.verifier});
   if(!r.ok)throw Error();
   const data=await r.json();
   if(!hexPattern.test(data.credential)||!write(connectionKey,data.credential))throw Error();
   acceptAccount(data,'portfolio');
   return 'Konto połączone. Wybrany motyw będzie się synchronizował.';
  }catch{return 'Nie udało się połączyć konta. Spróbuj jeszcze raz.';}
 }

 const privateThemeIds=new Set(['owner-bluef15','owner-blueb52','owner-blue747','owner-bluef14','owner-blueconcorde','owner-bluerally','owner-bluepikes','owner-bluewheel','owner-bluerunway']);
 let blueprintRun=0, blueprintObjectUrl=null, blueprintId=null;
 let notice=null;
 function blueprintNotice(message,missing=false){
  if(!notice)return;
  notice.hidden=!message;
  notice.firstElementChild.textContent=message;
  notice.lastElementChild.textContent=missing?'Wgraj prywatny pakiet':'Sprawdź prywatne plansze';
 }
 async function usePrivateBlueprint(theme,revision){
  const current=()=>revision===blueprintRun&&root.dataset.theme===theme.id&&account;
  let objectUrl;
  try{
   const url=worker+'/api/private-blueprints?id='+encodeURIComponent(theme.id);
   const r=method==='studio'?await fetch(url,{cache:'no-store'}):await themeCall('blueprint',method,{themeId:theme.id});
   if(!current())return;
   if(r.status===404){blueprintNotice('Kolory motywu są aktywne, ale na koncie brakuje grafiki tła.',true);return;}
   if(!r.ok||r.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='image/webp')throw Error();
   objectUrl=URL.createObjectURL(await r.blob());
   const img=new Image();
   img.src=objectUrl;await img.decode();
   if(!current())return;
   blueprintObjectUrl=objectUrl;objectUrl=null;
   root.style.setProperty('--theme-motif','url("'+blueprintObjectUrl+'")');
   blueprintNotice('');
  }catch{if(current())blueprintNotice('Nie udało się wczytać grafiki tła.');}
  finally{if(objectUrl)URL.revokeObjectURL(objectUrl);}
 }
 const show = theme => {
  const privateSelected=account&&method&&privateThemeIds.has(theme.id);
  if(privateSelected&&blueprintObjectUrl&&blueprintId===theme.id)return;
  const revision=++blueprintRun;
  blueprintId=privateSelected?theme.id:null;
  blueprintNotice('');
  root.style.removeProperty('--theme-motif');
  if(blueprintObjectUrl){URL.revokeObjectURL(blueprintObjectUrl);blueprintObjectUrl=null;}

  for(const name of variables)root.style.removeProperty('--theme-'+name);
  root.style.removeProperty('color-scheme');
  root.style.removeProperty('--theme-wallpaper');
  delete root.dataset.themeWallpaper;
  if(theme.id==='default'){delete root.dataset.theme;return;}
  root.dataset.theme=theme.id;
  if(privateSelected)void usePrivateBlueprint(theme,revision);
  if(theme.palette){
   variables.forEach((v,i)=>root.style.setProperty('--theme-'+v,theme.palette[i]));
   root.style.colorScheme=theme.scheme;
   if(theme.wallpaper){root.dataset.themeWallpaper='on';root.style.setProperty('--theme-wallpaper','url("'+theme.wallpaper+'")');}
  }
 };
 show(active());
 document.addEventListener('DOMContentLoaded', () => {
  const triggers = document.querySelectorAll('[data-theme-market]');
  const entry=document.querySelector('[data-theme-connect]');
  const entryStatus=document.querySelector('[data-theme-connect-status]');
  if (!triggers.length || !HTMLDialogElement.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'theme-market';
  dialog.setAttribute('aria-labelledby','theme-market-title');
  dialog.setAttribute('aria-describedby','theme-market-intro');
  dialog.innerHTML = '<header class="theme-market-head"><div><p class="theme-market-kicker">MARKETPLACE · WYGLĄD</p><h2 id="theme-market-title">Motywy</h2></div><button type="button" class="theme-market-close" aria-label="Zamknij wybór motywu">×</button></header><form><p id="theme-market-intro"></p><fieldset><legend>Motyw</legend><div class="theme-options"></div></fieldset><div class="theme-market-actions"><button type="button" class="theme-market-copy">Kopiuj link</button><button type="button" class="theme-market-cancel">Anuluj</button><button type="submit" class="theme-market-apply">Zastosuj motyw</button></div><label class="theme-market-manual" hidden>Link do motywu<input type="url" readonly></label><p class="theme-market-copy-status" role="status"></p></form>';
  dialog.querySelector('#theme-market-intro').textContent = 'Link pokazuje podgląd na koncie zaufanym. Wybrany motyw synchronizuje się między połączonymi urządzeniami.';
  const accountBar=document.createElement('div');
  accountBar.className='theme-account-bar';
  accountBar.hidden=!supported;
  accountBar.innerHTML='<p class="theme-account-state" role="status"></p><button type="button" class="theme-disconnect" hidden>Odłącz motywy konta</button>';
  dialog.querySelector('fieldset').before(accountBar);
  const credits=document.createElement('a');
  credits.href=portfolio+'/motywy-zrodla.html';
  credits.textContent='Źródła ilustracji lotniczych';
  credits.target='_blank';credits.rel='noopener';credits.hidden=true;
  const full=document.createElement('a');
  const plateAnchors=Object.freeze({
   'owner-bluef15':'f15','owner-blueb52':'b52','owner-blue747':'747',
   'owner-bluef14':'f14','owner-blueconcorde':'concorde',
   'owner-bluerally':'rally','owner-bluepikes':'pikes','owner-bluewheel':'wheel','owner-bluerunway':'runway'
  });
  full.className='theme-full-blueprint';
  full.textContent='Pokaż prywatną planszę';
  full.target='_blank';full.rel='noopener';full.hidden=true;
  accountBar.after(credits,' ',full);

  const disconnect=accountBar.querySelector('.theme-disconnect');
  const accountState=accountBar.querySelector('.theme-account-state');
  function refreshUi(message){
   credits.hidden=!account||!themes.some(([id])=>id==='owner-bluef15');
   for(const trigger of triggers)trigger.hidden=!account;
   if(entry)entry.hidden=!!account||!supported;
   if(entryStatus)entryStatus.textContent=account?'':(message||'');
   if(!account){
    if(dialog.open)dialog.close();
    group.replaceChildren();
    controls.clear();
    show(standard);
    return;
   }
   if(supported){
    accountState.textContent=message||(method==='device'?'Motyw z profilu połączonego w „Na lekcję”.':'Motywy synchronizowane z kontem GitHub.');
    disconnect.hidden=scope!=='portfolio'||method!=='portfolio';
   }
   if(dialog.open){
    const checked=dialog.querySelector('input[name=theme]:checked')?.value;
    renderOptions();
    const radio=controls.get(checked)||controls.get(active().token);
    if(radio){radio.checked=true;const theme=resolve(radio.value)||active();show(theme);updateCopy(theme);}
   }else show(active());
  }
  async function loadAccount(){
   if(!supported)return;
   const epoch=++loadEpoch;
   const candidates=scope==='studio'?['studio']:[
    ...(hexPattern.test(read(connectionKey)||'')?['portfolio']:[]),
    ...(hexPattern.test(read(pairedKey)||'')?['device']:[]),
   ];
   let unknown=false;
   for(const via of candidates){
    try{
     const r=await themeCall('get',via);
     if(epoch!==loadEpoch)return false;
     if(r.ok){const data=await r.json();if(epoch!==loadEpoch)return false;acceptAccount(data,via);refreshUi();return true;}
     if(via==='portfolio'&&[401,403].includes(r.status))write(connectionKey,null);
     if(![401,403,404].includes(r.status))unknown=true;
    }catch{unknown=true;}
   }
   if(epoch!==loadEpoch)return false;
   account=null;method=null;themes=[];
   refreshUi(unknown?'Nie udało się sprawdzić dostępu do motywów.':null);
   return false;
  }
  if(entry)entry.onclick=async()=>{
   entry.disabled=true;
   try{await startConnection();}catch{
    if(entryStatus)entryStatus.textContent='Nie można rozpocząć połączenia w tej przeglądarce.';
    entry.disabled=false;
   }
  };
  disconnect.onclick=async()=>{
   disconnect.disabled=true;
   try{
    const r=await themeCall('disconnect','portfolio');
    if(!r.ok&&![401,403].includes(r.status))throw Error();
    write(connectionKey,null);account=null;method=null;await loadAccount();
   }catch{accountState.textContent='Nie udało się odłączyć motywów.';}
   finally{disconnect.disabled=false;}
  };
  const group = dialog.querySelector('.theme-options');
  const controls = new Map();
  function renderOptions(){
   group.replaceChildren();controls.clear();
   const personal=[account?.personal,fromLink()].filter((theme,i,list)=>theme?.id==='custom'&&list.findIndex(t=>t?.token===theme.token)===i);
   for (const theme of [...personal,...themes.map(([id])=>resolve(id))]) {
    const row = document.createElement('label');
    row.className = 'theme-option';
    row.dataset.palette = theme.id;
    row.innerHTML = '<input type="radio" name="theme"><span class="theme-option-card"><span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i></span><strong></strong><small></small></span>';
    if(theme.colors) ['base','panel','accent'].forEach((v,i)=>row.style.setProperty('--p-'+v,theme.colors[i]));
    const radio = row.querySelector('input');
    radio.value=theme.token;controls.set(theme.token,radio);
    row.querySelector('strong').textContent=theme.name;
    row.querySelector('small').textContent=account?.personal?.token===theme.token?'Indywidualny motyw przypisany do konta.':theme.description;
    radio.addEventListener('change',()=>{show(theme);updateCopy(theme);});
    group.append(row);
   }
  }
  const status = document.createElement('p');
  status.className = 'theme-market-status';
  status.setAttribute('role','status');
  notice=document.createElement('p');
  notice.className='theme-blueprint-notice';
  notice.setAttribute('role','status');
  notice.hidden=true;
  const importLink=document.createElement('a');
  importLink.href=worker+'/studio/prywatne-plansze';
  importLink.target='_blank';importLink.rel='noopener';
  notice.append(document.createElement('span'),' ',importLink);
  const main=document.querySelector('main');
  if(main)main.before(notice);else document.body.prepend(notice);
  document.body.append(dialog,status);
  let opener;
  for (const trigger of triggers) {
   trigger.addEventListener('click', async () => {
    if(!account||dialog.open)return;
    if(!await loadAccount()||dialog.open)return;
    opener = trigger;
    renderOptions();
    controls.get(active().token).checked = true;
    updateCopy(active());
    dialog.showModal();
    controls.get(active().token).focus();
   });
  }
  const cancel = () => { show(active());dialog.close(); };
  dialog.querySelector('.theme-market-close').onclick = cancel;
  dialog.querySelector('.theme-market-cancel').onclick = cancel;
  dialog.addEventListener('cancel', () => show(active()));
  dialog.addEventListener('close', () => { show(active());opener?.focus(); });
  dialog.querySelector('form').addEventListener('submit', async event => {
   event.preventDefault();
   const selected = dialog.querySelector('input:checked');
   if (!account || !selected) return;
   const theme=resolve(selected.value)||standard;
   const via=method;
   {
    if(theme.id==='custom'&&theme.token!==account.personal?.token){
     accountState.textContent='To podgląd z linku. Tylko przypisany motyw indywidualny można zapisać na koncie.';return;
    }
    const button=dialog.querySelector('.theme-market-apply');button.disabled=true;
    try{
     const epoch=++loadEpoch;
     const r=await themeCall('select',via,{token:theme.token});
     if([401,403].includes(r.status)){await loadAccount();return;}
     if(!r.ok)throw Error();
     const data=await r.json();
     if(epoch!==loadEpoch)return;
     acceptAccount(data,via);
    }catch{accountState.textContent='Nie udało się zapisać motywu na koncie. Spróbuj ponownie.';return;}
    finally{button.disabled=false;}
   }
   linkToken=null;
   const current=new URL(location.href);
   if(current.searchParams.has('motyw')){
    current.searchParams.delete('motyw');
    history.replaceState(history.state,'',current);
   }
   show(active());
   dialog.close();
   status.textContent='Zastosowano motyw '+theme.name+' i zapisano go na koncie.';
  });
  const copyState=dialog.querySelector('.theme-market-copy-status');
  const manual=dialog.querySelector('.theme-market-manual');
  const copyButton=dialog.querySelector('.theme-market-copy');
  function updateCopy(theme){
   const anchor=plateAnchors[theme.id];
   full.hidden=!account||!anchor;
   if(anchor)full.href=worker+'/studio/prywatne-plansze#'+anchor;else full.removeAttribute('href');
   copyButton.disabled=theme.exclusive===true;
   manual.hidden=true;
   copyState.textContent=theme.exclusive?'Motyw tylko dla tego konta. Nie ma linku do udostępnienia.':'';
  }
  copyButton.onclick=async()=>{
   const value=dialog.querySelector('input[name=theme]:checked')?.value;
   const theme=resolve(value);
   if(!account||!theme||theme.exclusive)return;
   const target=new URL(scope==='portfolio'?'https://stanislaw-sitarski.github.io/':'https://portfolio-www.stachu-sitarski.workers.dev/studio/');
   if(scope==='studio') {
    if(location.pathname.endsWith('/cpp.html'))target.pathname='/studio/cpp.html';
    else target.searchParams.set('lang','html');
   }
   target.searchParams.set('motyw',value);
   try{
    await navigator.clipboard.writeText(target.href);
    manual.hidden=true;copyState.textContent='Skopiowano link do motywu.';
   }catch{
    manual.hidden=false;
    const input=manual.querySelector('input');input.value=target.href;input.focus();input.select();
    copyState.textContent='Skopiuj zaznaczony link.';
   }
  };
  window.addEventListener('storage', event => {
   if(event.key===pairedKey||event.key===connectionKey||event.key===null)loadAccount();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadAccount();});
  window.addEventListener('pageshow', event=>{if(event.persisted)loadAccount();});
  if(supported)setInterval(()=>{if(account&&!document.hidden)loadAccount();},60_000);
  if(supported)completeConnection().then(message=>{if(message)refreshUi(message);else loadAccount();});

 });
})();
