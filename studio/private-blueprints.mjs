const items=[
 ['f15','owner-bluef15','F-15 Eagle'],
 ['b52','owner-blueb52','B-52H Stratofortress'],
 ['747','owner-blue747','Boeing 747-400'],
 ['f14','owner-bluef14','F-14A Tomcat'],
 ['concorde','owner-blueconcorde','Concorde'],
 ['rally','owner-bluerally','Audi Sport quattro S1 E2'],
 ['pikes','owner-bluepikes','Pikes Peak'],
 ['wheel','owner-bluewheel','Sim Racing'],
 ['runway','owner-bluerunway','Pas startowy']
];
const ids=new Set(items.map(item=>item[1]));
const endpoint=id=>'/api/private-blueprints?id='+encodeURIComponent(id);
const form=document.querySelector('#import'),file=document.querySelector('#package'),status=document.querySelector('#status'),gallery=document.querySelector('#gallery');
async function render(){
 gallery.replaceChildren();
 const blocks=items.map(([anchor,id,name])=>{
  const article=document.createElement('article');article.id=anchor;
  const title=document.createElement('h2');title.textContent=name;
  const state=document.createElement('p');state.textContent='Sprawdzam dostępność…';
  article.append(title,state);gallery.append(article);
  return {id,name,article,state};
 });
 await Promise.all(blocks.map(async ({id,name,article,state})=>{
  try{
   const r=await fetch(endpoint(id),{cache:'no-store'});
   if(r.status===404){state.textContent='Jeszcze nie wgrano tej planszy.';return;}
   if(!r.ok||r.headers.get('Content-Type')!=='image/webp'){state.textContent='Nie można odczytać planszy.';return;}
   const img=new Image();img.alt='Plansza wzoru: '+name;img.decoding='async';
   img.src=URL.createObjectURL(await r.blob());
   for(const e of ['load','error'])img.addEventListener(e,()=>URL.revokeObjectURL(img.src),{once:true});
   article.append(img);state.remove();
  }catch{state.textContent='Błąd połączenia.';}
 }));
 document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
form.addEventListener('submit',async e=>{
 e.preventDefault();
 const selected=file.files[0],button=form.querySelector('button');
 if(!selected||selected.size>7000000){status.textContent='Wybierz prawidłowy pakiet do 7 MB.';return;}
 let entries;
 try{
  const data=JSON.parse(await selected.text());
  if(data.version!==1||!data.images||Array.isArray(data.images))throw Error();
  entries=Object.entries(data.images);
  if(!entries.length||entries.length>ids.size||entries.some(([id,v])=>!ids.has(id)||typeof v!=='string'||v.length>940000||!/^[A-Za-z0-9+/]+={0,2}$/.test(v)))throw Error();
 }catch{status.textContent='To nie jest prawidłowy pakiet prywatnych motywów.';return;}
 button.disabled=true;
 let done=0;
 try{
  for(const [id,b64] of entries){
   status.textContent='Wgrywam plansze: '+done+' / '+entries.length;
   const body=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
   const r=await fetch(endpoint(id),{method:'PUT',headers:{'Content-Type':'image/webp'},body,cache:'no-store'});
   if(!r.ok)throw Error();
   done++;
  }
  file.value='';status.textContent='Wgrano prywatnie '+done+' plansz. Możesz je wybrać w Motywach.';
 }catch{status.textContent='Zapisano '+done+' / '+entries.length+' plansz. Sprawdź logowanie i spróbuj ponownie.';}
 finally{button.disabled=false;void render();}
});
void render();
