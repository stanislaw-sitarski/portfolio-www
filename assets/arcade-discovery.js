(()=>{'use strict';
const key='s8-arcade-discovered-v1', nextKey='s8-arcade-original-v1';
const dir=new URL('../arcade/',document.currentScript.src),root=new URL('../',dir);
const targets=['#home','#html','#cpp','#archive','#autocad','nauka.html','slownik.html','access.html','https://portfolio-www.stachu-sitarski.workers.dev/studio/'];
let found=false;
try{found=localStorage.getItem(key)==='yes';}catch{}
if(document.body.dataset.arcadeGame){
 try{localStorage.setItem(key,'yes');}catch{}
 return;
}
if(document.body.dataset.arcadeMenu){
 const link=document.querySelector('[data-arcade-continue]');
 try{
  const path=sessionStorage.getItem(nextKey);
  if(targets.includes(path)){link.href=new URL(path,root);link.hidden=false;}
 }catch{}
 return;
}
const menu=document.querySelector('[data-arcade-unlocked]');
if(!menu)return;
function refresh(){
 try{found=localStorage.getItem(key)==='yes';}catch{}
 menu.hidden=!found;
}
refresh();
addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh();});
const nav=document.querySelector('nav[aria-label="Menu"]');
nav?.addEventListener('click',e=>{
 refresh();
 if(found||e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const a=e.target.closest('a[href]');const path=a?.getAttribute('href');
 if(!targets.includes(path)||a.target)return;
 const roll=Math.random();if(roll>=1/30)return;
 // If local storage is unavailable, do not divert visitors who cannot keep the unlock.
 try{localStorage.setItem(key,'pending');localStorage.removeItem(key);sessionStorage.setItem(nextKey,path);}catch{return;}
 e.preventDefault();
 location.assign(new URL(roll<1/60?'pikes/':'landing/',dir));
});
})();
