import {crossTiles,rectangleTiles,outlineTiles,parseArchitectureReply} from './architecture-chat.js';

const wallTypes=new Set(['wall','corner','door','doorDouble','window']);
const directions=[[-1,0],[0,-1],[1,0],[0,1]];
const point=(x,y)=>x+','+y;
const opens=new Set(['door','doorDouble','window']);
const ports=t=>(t[2]==='corner'?[0,3]:[0,2]).map(i=>(i+t[3])%4);
const folded=s=>s.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/\p{M}/gu,'');
const extents=tiles=>{
 const xs=tiles.map(t=>t[0]),ys=tiles.map(t=>t[1]);
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
};
function requestedBounds(prompt){
 const p=folded(prompt);
 // A viewport size is not a request about room geometry.
 const m=p.match(/\b(?:obrys(?:\s+(?:ma\s+byc|powinien\s+miec|ma\s+miec))?|wymiary zewnetrzne|caly pokoj\s+(?:byl|ma|ma\s+miec))\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/);
 if(!m)return null;
 const n=m.slice(1).map(s=>Number(s.replace(',','.')));
 return n.every(x=>x>=1&&x<=79)?n:null;
}
export function hasClosedEnvelope(boundary){
 if(boundary.length<8)return false;
 const byPoint=new Map(boundary.map(t=>[point(t[0],t[1]),t]));

 const wanted=extents(boundary).join(',');
 const visited=new Set();
 for(const start of boundary){
  if(visited.has(point(start[0],start[1])))continue;
  const stack=[start],group=[];let closed=true;
  while(stack.length){
   const tile=stack.pop(),[x,y]=tile,key=point(x,y);
   if(visited.has(key))continue;
   visited.add(key);group.push(tile);
   for(const port of ports(tile)){
    const [dx,dy]=directions[port],other=byPoint.get(point(x+dx,y+dy));
    if(other&&ports(other).includes((port+2)%4))stack.push(other);
    else closed=false;
   }
  }
  if(closed&&extents(group).join(',')===wanted)return true;
 }
 return false;
}
function alignOpenings(candidate){
 const tiles=candidate.tiles.map(t=>[...t]);
 const by=new Map(tiles.filter(t=>wallTypes.has(t[2])).map(t=>[point(t[0],t[1]),t]));
 for(const tile of tiles){
  const [x,y,type,r]=tile;
  if(!opens.has(type))continue;
  const supports=p=>{
   const neighbor=direction=>{
    const [dx,dy]=directions[direction],t=by.get(point(x+dx,y+dy));
    return t&&ports(t).includes((direction+2)%4);
   };
   return neighbor(p)&&neighbor(p+2);
  };
  if(!supports(r%2)&&supports(1-r%2))tile[3]=(r+1)%4;
 }
 return {...candidate,tiles};
}
const wallNames=['top','bottom','left','right'];
const startEnd={top:['left','right'],bottom:['left','right'],left:['top','bottom'],right:['top','bottom']};

function rectangleBounds(boundary){
 if(!boundary.length)return null;
 const [x0,y0,x1,y1]=extents(boundary);
 if(x1<=x0||y1<=y0||boundary.length!==2*(x1-x0+y1-y0)||
    !boundary.every(([x,y])=>x===x0||x===x1||y===y0||y===y1)||
    !hasClosedEnvelope(boundary))return null;
 return [x0,y0,x1,y1];
}

// Give Qwen the actual dimensions and previous openings, not a long list of wall tiles.
export function architecturePriorContext(prior){
 const bounds=rectangleBounds(prior.tiles.filter(t=>wallTypes.has(t[2])));
 if(!bounds)return prior;
 const [x0,y0,x1,y1]=bounds;
 const openings=prior.tiles.filter(t=>opens.has(t[2])).map(([x,y,type])=>
  y===y0?{wall:'top',from:'left',offset:x-x0,type}:
  y===y1?{wall:'bottom',from:'left',offset:x-x0,type}:
  x===x0?{wall:'left',from:'top',offset:y-y0,type}:
         {wall:'right',from:'top',offset:y-y0,type});
 const objects=prior.tiles.filter(t=>!wallTypes.has(t[2])).map(([x,y,type,rotation])=>[x-x0,y-y0,type,rotation]);
 return {title:prior.title,shape:'rectangle',width:x1-x0,depth:y1-y0,origin:[x0,y0],openings,objects};
}

function rectangleOpening(bounds,entry){
 const {wall,offset,type,from}=entry;
 if(!wallNames.includes(wall)||!Number.isInteger(offset)||!(from===undefined||startEnd[wall].includes(from)))return null;
 const [x0,y0,x1,y1]=bounds,horizontal=wall==='top'||wall==='bottom';
 const span=horizontal?x1-x0:y1-y0;
 if(offset<=0||offset>=span)return null;
 const at=from===startEnd[wall][1]?span-offset:offset;
 return horizontal?[x0+at,wall==='top'?y0:y1,type]:[wall==='left'?x0:x1,y0+at,type];
}
function openingEdit(value,prior){
 const remove=value?.remove??[],add=value?.add??[],clear=value?.clear??[];
 if(!prior||!Array.isArray(prior.tiles)||![remove,add,clear].every(x=>Array.isArray(x)&&x.length<=30)||!(remove.length||add.length||clear.length)||!clear.every(t=>opens.has(t)))return null;
 const raw=alignOpenings(prior),by=new Map(raw.tiles.map(t=>[point(t[0],t[1]),t])),seen=new Set();
 const item=(t,len)=>Array.isArray(t)&&t.length===len&&t.slice(0,2).every(n=>Number.isInteger(n)&&n>=0&&n<=79);
 for(const t of remove){
  if(!item(t,2))return null;
  const key=point(...t),old=by.get(key);
  if(!old||!opens.has(old[2])||seen.has(key))return null;
  seen.add(key);by.set(key,[old[0],old[1],'wall',old[3]%2]);
 }
 if(clear.length)for(const [key,t] of by)if(clear.includes(t[2]))by.set(key,[t[0],t[1],'wall',t[3]%2]);
 const boundary=raw.tiles.filter(t=>wallTypes.has(t[2]));
 const bounds=rectangleBounds(boundary);
 seen.clear();
 for(let t of add){
  if(t&&typeof t==='object'&&!Array.isArray(t)&&bounds)t=rectangleOpening(bounds,t);
  if(!item(t,3))return null;
  const [x,y,type]=t,key=point(x,y),old=by.get(key);
  if(!old||old[2]!=='wall'||!opens.has(type)||seen.has(key))return null;
  seen.add(key);by.set(key,[x,y,type,old[3]]);
 }
 return {...raw,tiles:[...by.values()]};
}
export function checkArchitectureAnswer(raw,prompt,normalize,prior=null){
 const value=parseArchitectureReply(raw);
 if(!value||Array.isArray(value))return {error:'Odpowiedź nie zawiera kompletnego obiektu JSON.'};
 const reply=typeof value.message==='string'?value.message.trim().slice(0,2000):'';
 const kinds=['room','cross','outline','editOpenings','plan'].filter(name=>value[name]!==undefined&&value[name]!==null);
 if(kinds.length>1)return {error:'Podaj tylko jeden wariant: room, cross, outline, editOpenings lub plan.'};
 if(!kinds.length)return reply?{message:reply}:{error:'Brak projektu lub krótkiego pytania.'};
 const kind=kinds[0];
 if(kind==='room'&&(value.room.width>79||value.room.depth>79))return {message:'Ten rzut jest za duży na jedną propozycję Qwena. Którą część projektu mam narysować najpierw?'};
 let candidate=kind==='cross'?crossTiles(value.cross):kind==='room'?rectangleTiles(value.room):kind==='outline'?outlineTiles(value.outline):kind==='editOpenings'?openingEdit(value.editOpenings,prior):value.plan;
 let plan=normalize(candidate);
 if(!plan)return {error:'Sprawdź współrzędne i jeden element na pole. Przy outline połącz narożniki bez przecinania i umieść otwory na prostych ścianach. Przy editOpenings użyj istniejącego otworu oraz prostego odcinka ściany.'};
 if(kind==='plan'){candidate=alignOpenings(candidate);plan=normalize(candidate);}
 const boundary=candidate.tiles.filter(t=>wallTypes.has(t[2]));
 const normalized=folded(prompt);
 const explicit=requestedBounds(prompt);
 if(explicit){
  if(!boundary.length)return {error:'Brakuje ścian wyznaczających wymagany obrys.'};
  const [x0,y0,x1,y1]=extents(boundary),[w,d]=explicit.map(Math.round);
  if(x1-x0!==w||y1-y0!==d)return {error:'Obrys rzutu ma '+(x1-x0)+' × '+(y1-y0)+' pól, a polecenie wymaga '+w+' × '+d+' pól.'};
 }
 if((explicit||kind!=='plan'||(prior&&/\b(?:zachowaj|bez zmiany)\b[^.!?]{0,40}\bobrys\b/.test(normalized))||/\b(zamkniety obrys|pelny obrys|ksztalcie plusa)\b/.test(normalized))&&!hasClosedEnvelope(boundary)){
  return {error:'Zewnętrzne ściany nie tworzą zamkniętego obrysu. Połącz końce ścian, narożników, drzwi i okien bez przerw.'};
 }
 const message=[reply,candidate.caption].filter(Boolean).join('\n')||'Rzut jest gotowy do otwarcia w Układaczu.';
 return {message,plan};
}
