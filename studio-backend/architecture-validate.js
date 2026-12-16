import {crossTiles,rectangleTiles,parseArchitectureReply} from './architecture-chat.js';

const wallTypes=new Set(['wall','corner','door','doorDouble','window']);
const directions=[[-1,0],[0,-1],[1,0],[0,1]];
const point=(x,y)=>x+','+y;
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
 const ports=t=>(t[2]==='corner'?[0,3]:[0,2]).map(i=>(i+t[3])%4);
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
export function checkArchitectureAnswer(raw,prompt,normalize){
 const value=parseArchitectureReply(raw);
 if(!value||Array.isArray(value))return {error:'Odpowiedź nie zawiera kompletnego obiektu JSON.'};
 const reply=typeof value.message==='string'?value.message.trim().slice(0,2000):'';
 const kinds=['room','cross','plan'].filter(name=>value[name]!==undefined&&value[name]!==null);
 if(kinds.length>1)return {error:'Podaj tylko jeden wariant: room, cross lub plan.'};
 if(!kinds.length)return reply?{message:reply}:{error:'Brak projektu lub krótkiego pytania.'};
 const kind=kinds[0];
 if(kind==='room'&&(value.room.width>79||value.room.depth>79))return {message:'Ten rzut jest za duży na jedną propozycję Qwena. Którą część projektu mam narysować najpierw?'};
 const candidate=kind==='cross'?crossTiles(value.cross):kind==='room'?rectangleTiles(value.room):value.plan;
 const plan=normalize(candidate);
 if(!plan)return {error:'Sprawdź dozwolone typy, indeksy 0–79, obrót 0–3 i tylko jeden element na pole. Dla room lub cross popraw wymiary albo parametr drzwi.'};
 const boundary=candidate.tiles.filter(t=>wallTypes.has(t[2]));
 const normalized=folded(prompt);
 const explicit=requestedBounds(prompt);
 if(explicit){
  if(!boundary.length)return {error:'Brakuje ścian wyznaczających wymagany obrys.'};
  const [x0,y0,x1,y1]=extents(boundary),[w,d]=explicit.map(Math.round);
  if(x1-x0!==w||y1-y0!==d)return {error:'Obrys rzutu ma '+(x1-x0)+' × '+(y1-y0)+' pól, a polecenie wymaga '+w+' × '+d+' pól.'};
 }
 if((explicit||kind!=='plan'||/\b(zamkniety obrys|pelny obrys|ksztalcie plusa)\b/.test(normalized))&&!hasClosedEnvelope(boundary)){
  return {error:'Zewnętrzne ściany nie tworzą zamkniętego obrysu. Połącz końce ścian, narożników, drzwi i okien bez przerw.'};
 }
 const message=[reply,candidate.caption].filter(Boolean).join('\n')||'Rzut jest gotowy do otwarcia w Układaczu.';
 return {message,plan};
}
