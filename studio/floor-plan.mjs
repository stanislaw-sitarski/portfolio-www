const cols=10,rows=8,unit=32;
const key='s8-floor-plan-v1';
const blank=()=>Array(cols*rows).fill(null);
const parts={
 wall:{name:'Ściana',shape:'<path d="M0 16h32" fill="none" stroke="#243445" stroke-width="5"/>'},
 corner:{name:'Narożnik',shape:'<path d="M0 16h16v16" fill="none" stroke="#243445" stroke-width="5"/>'},
 door:{name:'Drzwi',shape:'<path d="M0 16h4m24 0h4" stroke="#243445" stroke-width="5"/><path d="M4 16V4a12 12 0 0 1 12 12h12" fill="none" stroke="#9a4a1b" stroke-width="2"/>'},
 window:{name:'Okno',shape:'<path d="M0 16h5m22 0h5" stroke="#243445" stroke-width="5"/><path d="M5 13h22v6H5zM5 16h22" fill="none" stroke="#07588c" stroke-width="2"/>'},
 table:{name:'Stół',shape:'<rect x="7" y="9" width="18" height="14" rx="3" fill="#dddff4" stroke="#56468d" stroke-width="2"/>'},
 stairs:{name:'Schody',shape:'<path d="M7 4h18v24H7Zm0 6h18M7 16h18M7 22h18" fill="none" stroke="#394a61" stroke-width="2"/>'},
};
const svgNS='http://www.w3.org/2000/svg';
function tileMarkup(cell){
 if(!cell)return '';
 const tr=(cell.flipX?'translate(32 0) scale(-1 1) ':'')+(cell.flipY?'translate(0 32) scale(1 -1) ':'')+(cell.rotation?'rotate('+cell.rotation*90+' 16 16)':'');
 return tr?'<g transform="'+tr.trim()+'">'+parts[cell.type].shape+'</g>':parts[cell.type].shape;
}
function sample(){
 const cells=blank(),put=(x,y,type,rotation=0)=>{cells[y*cols+x]={type,rotation};};
 for(let x=2;x<=7;x++){put(x,1,x===5?'window':'wall');put(x,6,x===6?'door':'wall');}
 for(let y=2;y<=5;y++){put(1,y,'wall',1);put(8,y,'wall',1);}
 put(1,1,'corner',3);put(8,1,'corner');put(1,6,'corner',2);put(8,6,'corner',1);
 put(4,4,'table');put(7,4,'stairs');
 return cells;
}
export function readFloorPlan(raw){
 try{
  const {title,cells}=JSON.parse(raw);
  if(typeof title!=='string'||title.length>80||!Array.isArray(cells)||cells.length!==rows*cols)return null;
  if(!cells.every(c=>c===null||(typeof c==='object'&&Object.hasOwn(parts,c.type)&&Number.isInteger(c.rotation)&&c.rotation>=0&&c.rotation<4)))return null;
  return {title,cells:cells.map(c=>c?{type:c.type,rotation:c.rotation,...(c.flipX===true?{flipX:true}:{}),...(c.flipY===true?{flipY:true}:{})}:null)};
 }catch{return null;}
}
function svgPlan(cells,doc){
 const svg=doc.createElementNS(svgNS,'svg');
 svg.setAttribute('viewBox','0 0 '+cols*unit+' '+rows*unit);
 svg.setAttribute('role','img');
 svg.setAttribute('aria-label','Rzut pomieszczeń narysowany na siatce');
 svg.setAttribute('style','display:block;width:100%;max-width:680px;height:auto;margin:0 auto');
 let markup='<rect width="320" height="256" fill="#fff"/><path d="';
 for(let i=0;i<=cols;i++)markup+='M'+i*unit+' 0v256';
 for(let i=0;i<=rows;i++)markup+='M0 '+i*unit+'h320';
 markup+='" fill="none" stroke="#d6e0e6" stroke-width="1"/>';
 cells.forEach((c,i)=>{if(c)markup+='<g transform="translate('+i%cols*unit+' '+Math.floor(i/cols)*unit+')">'+tileMarkup(c)+'</g>';});
 svg.innerHTML=markup;
 return svg;
}
export function mountFloorPlan(root,{insert}){
 const doc=root.ownerDocument,win=doc.defaultView;
 let saved;try{saved=readFloorPlan(win.localStorage.getItem(key));}catch{}
 let cells=saved?.cells??blank(),tool='wall',rotation=0,last=0;
 const history=[],get=s=>root.querySelector(s),title=get('#floorPlanTitle'),board=get('.fp-board'),status=get('.fp-status');
 const undo=get('[data-floor-undo]'),print=get('[data-floor-print]'),toStudio=get('[data-floor-insert]');
 const tools=[...root.querySelectorAll('[data-floor-tool]')];
 title.value=saved?.title??'';
 const stateMessage=(msg)=>{status.textContent=msg;};
 const name=type=>parts[type]?.name??'Gumka';
 const persist=()=>{
  try{win.localStorage.setItem(key,JSON.stringify({title:title.value,cells}));return true;}catch{return false;}
 };
 function note(text){stateMessage(text+(persist()?'':' Nie można zapisać lokalnie; wydrukuj przed zamknięciem karty.'));}
 const build=(tag,className)=>{
  const el=doc.createElement(tag);el.className=className;return el;
 };
 const buttons=[];let drag=null,suppressUntil=0,moveFrom=null,menuCell=null;
 function setFocus(pos){
  buttons[last].tabIndex=-1;last=pos;buttons[pos].tabIndex=0;buttons[pos].focus();
 }
 for(let y=0;y<rows;y++){
  const row=build('div','fp-row');row.setAttribute('role','row');
  for(let x=0;x<cols;x++){
   const index=y*cols+x;
   const cell=build('button','fp-cell');cell.type='button';cell.tabIndex=index===0?0:-1;
   cell.setAttribute('role','gridcell');cell.dataset.floorCell=String(index);
   cell.addEventListener('focus',()=>{buttons[last].tabIndex=-1;last=index;cell.tabIndex=0;});
   cell.addEventListener('click',e=>{if(!e.detail||win.performance.now()>=suppressUntil)activateCell(index);});
   cell.addEventListener('keydown',e=>{
    const pos={ArrowLeft:x>0?index-1:index,ArrowRight:x+1<cols?index+1:index,ArrowUp:y>0?index-cols:index,ArrowDown:y+1<rows?index+cols:index,Home:y*cols,End:y*cols+cols-1}[e.key];
    if(typeof pos==='number'){e.preventDefault();setFocus(pos);}
   });
   buttons.push(cell);row.append(cell);
  }
  board.append(row);
 }
 const position=i=>'Wiersz '+(Math.floor(i/cols)+1)+', kolumna '+(i%cols+1);
 function render(i){
  const cell=cells[i],button=buttons[i];
  button.replaceChildren();button.classList.toggle('fp-occupied',Boolean(cell));
  if(cell){
   const svg=doc.createElementNS(svgNS,'svg');
   svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('focusable','false');svg.setAttribute('aria-hidden','true');
   svg.innerHTML=tileMarkup(cell);button.append(svg);
  }
  const label=position(i)+': '+(cell?name(cell.type)+(cell.rotation?' · '+cell.rotation*90+'°':'')+(cell.flipX?' · odbity lewo–prawo':'')+(cell.flipY?' · odbity góra–dół':''):'puste');
  button.setAttribute('aria-label',label);
  if(cell)button.setAttribute('aria-haspopup','dialog');else button.removeAttribute('aria-haspopup');
 }
 function controls(){
  undo.disabled=!history.length;
  print.disabled=toStudio.disabled=!cells.some(Boolean);
  for(const btn of tools)btn.setAttribute('aria-pressed',String(btn.dataset.floorTool===tool));
  get('[data-floor-rotate]').disabled=tool==='erase';
  const swatch=get('.fp-active');
  swatch.textContent=name(tool)+(tool==='erase'?'':' · '+rotation*90+'°');
 }
 function checkpoint(){
  history.push({cells:cells.slice(),title:title.value});
  if(history.length>35)history.shift();
 }
 function place(i){
  const prev=cells[i],next=tool==='erase'?null:{type:tool,rotation};
  if((!prev&&!next)||(next&&prev?.type===next.type&&prev.rotation===next.rotation))return;
  checkpoint();cells[i]=next;render(i);controls();
  note(position(i)+': '+(next?name(next.type)+' wstawiono.':'wyczyszczono.'));
 }
 const menu=build('dialog','fp-block-menu');
 menu.setAttribute('aria-labelledby','fpBlockMenuTitle');
 menu.innerHTML='<h4 id="fpBlockMenuTitle"></h4><div class="fp-block-actions"><button type="button" data-block="left">Obróć w lewo</button><button type="button" data-block="right">Obróć w prawo</button><button type="button" data-block="flipX">Odbij lewo–prawo</button><button type="button" data-block="flipY">Odbij góra–dół</button><button type="button" data-block="move">Przenieś do innego pola</button><button type="button" data-block="replace">Zastąp wybranym klockiem</button><button type="button" data-block="delete">Usuń klocek</button><button type="button" data-block="close">Zamknij</button></div>';
 root.append(menu);
 function cancelMove(){if(moveFrom!==null){buttons[moveFrom].classList.remove('fp-move-origin');moveFrom=null;}}
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&moveFrom!==null){cancelMove();stateMessage('Anulowano przenoszenie.');}});
 function activateCell(i){
  if(moveFrom!==null){
   const from=moveFrom;cancelMove();
   if(i===from){stateMessage('Anulowano przenoszenie.');return;}
   if(!cells[from])return;
   checkpoint();[cells[from],cells[i]]=[cells[i],cells[from]];
   render(from);render(i);controls();setFocus(i);note('Przeniesiono klocek. '+position(i)+'.');return;
  }
  if(!cells[i]||tool==='erase'||typeof menu.showModal!=='function'){place(i);return;}
  menuCell=i;menu.querySelector('h4').textContent='Klocek: '+name(cells[i].type);
  menu.showModal();
 }
 menu.addEventListener('close',()=>{if(menuCell!==null&&!root.closest('[hidden]'))setFocus(menuCell);menuCell=null;});
 menu.addEventListener('click',e=>{
  const action=e.target.closest('[data-block]')?.dataset.block;
  const i=menuCell;
  if(!action||i===null||!cells[i])return;
  menu.close();
  if(action==='close')return;
  if(action==='move'){
   moveFrom=i;buttons[i].classList.add('fp-move-origin');stateMessage('Wybierz pole docelowe. Escape anuluje przenoszenie.');return;
  }
  if(action==='replace'){place(i);return;}
  checkpoint();
  if(action==='delete')cells[i]=null;
  else if(action==='left'||action==='right')cells[i]={...cells[i],rotation:(cells[i].rotation+(action==='left'?3:1))%4};
  else if(action==='flipX'||action==='flipY')cells[i]={...cells[i],[action]:!cells[i][action]};
  render(i);controls();note(action==='delete'?'Usunięto klocek.':'Zmieniono ustawienie klocka.');
 });
 function replace(value,text){
  cancelMove();checkpoint();cells=value;buttons.forEach((_,i)=>render(i));controls();note(text);
 }
 function shapeIcon(cell){
  const svg=doc.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 32 32');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.innerHTML=tileMarkup(cell);return svg;
 }
 for(const btn of tools){
  const type=btn.dataset.floorTool;
  if(Object.hasOwn(parts,type))btn.prepend(shapeIcon({type,rotation:0}));
  btn.addEventListener('click',e=>{if(e.detail&&win.performance.now()<suppressUntil)return;tool=type;controls();});
 }
 function targetAt(e){
  const el=doc.elementFromPoint(e.clientX,e.clientY)?.closest('[data-floor-cell]');
  return el&&board.contains(el)?Number(el.dataset.floorCell):null;
 }
 function outsideBoard(e){
  const r=board.getBoundingClientRect();
  return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
 }
 root.addEventListener('pointerdown',e=>{
  if(drag||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
  const from=e.target.closest('[data-floor-cell]'),palette=e.target.closest('[data-floor-tool]');
  const source=from?Number(from.dataset.floorCell):null,type=palette?.dataset.floorTool;
  const cell=source!==null?cells[source]:Object.hasOwn(parts,type)?{type,rotation}:null;
  const control=from||palette;
  if(!cell||!control||!root.contains(control))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,source,cell,ghost:null,over:null};
  try{control.setPointerCapture(e.pointerId);}catch{}
 });
 root.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
  if(!drag.ghost){
   cancelMove();drag.ghost=build('span','fp-drag-ghost');drag.ghost.setAttribute('aria-hidden','true');
   drag.ghost.append(shapeIcon(drag.cell));root.append(drag.ghost);
   if(drag.source!==null)buttons[drag.source].classList.add('fp-drag-source');
  }
  // The visual center and the hit-test use the exact same pointer coordinates.
  drag.ghost.style.left=e.clientX+'px';
  drag.ghost.style.top=e.clientY+'px';
  drag.ghost.classList.toggle('fp-drop-outside',drag.source!==null&&outsideBoard(e));
  if(drag.over!==null)buttons[drag.over].classList.remove('fp-drop-target');
  drag.over=targetAt(e);
  if(drag.over!==null)buttons[drag.over].classList.add('fp-drop-target');
 });
 function finishDrag(e,cancel=false){
  if(!drag||drag.id!==e.pointerId)return;
  const {source,cell,ghost,over}=drag;drag=null;
  if(over!==null)buttons[over].classList.remove('fp-drop-target');
  if(!ghost)return;
  ghost.remove();if(source!==null)buttons[source].classList.remove('fp-drag-source');suppressUntil=win.performance.now()+260;
  if(cancel)return;
  const dest=targetAt(e);
  if(dest!==null&&dest!==source){
   checkpoint();
   if(source!==null){cells[source]=cells[dest];render(source);}
   cells[dest]=cell;render(dest);controls();
   note((source===null?'Wstawiono: ':'Przeniesiono: ')+name(cell.type)+'. '+position(dest)+'.');
  }else if(dest===null&&source!==null&&outsideBoard(e)){
   checkpoint();cells[source]=null;render(source);controls();note('Usunięto: '+name(cell.type)+'.');
  }
 }
 root.addEventListener('pointerup',e=>finishDrag(e));
 root.addEventListener('pointercancel',e=>finishDrag(e,true));
 root.addEventListener('lostpointercapture',e=>finishDrag(e,true));

 get('[data-floor-rotate]').addEventListener('click',()=>{rotation=(rotation+1)%4;controls();});
 undo.addEventListener('click',()=>{
  if(!history.length)return;
  cancelMove();const before=history.pop();cells=before.cells;title.value=before.title;buttons.forEach((_,i)=>render(i));controls();note('Cofnięto zmianę.');
 });
 get('[data-floor-clear]').addEventListener('click',()=>{if(cells.some(Boolean)&&win.confirm('Wyczyścić siatkę? Zmianę można cofnąć.'))replace(blank(),'Siatka wyczyszczona.');});
 get('[data-floor-sample]').addEventListener('click',()=>{if(!cells.some(Boolean)||win.confirm('Zastąpić bieżący schemat przykładem? Zmianę można cofnąć.'))replace(sample(),'Wczytano przykładowy pokój.');});
 title.addEventListener('input',persist);
 function sheet(){
  const out=build('article','fp-output');
  const heading=doc.createElement('h2');heading.textContent=title.value.trim()||'Schemat pomieszczeń';
  const legend=doc.createElement('p');legend.textContent='Legenda: gruba linia − ściana, łuk − drzwi, podwójna linia − okno.';
  const disclaimer=doc.createElement('p');disclaimer.textContent='Schemat poglądowy. Nie jest dokumentacją techniczną ani wydrukiem w skali.';
  out.append(heading,svgPlan(cells,doc),legend,disclaimer);
  return out;
 }
 print.addEventListener('click',()=>{
  if(!cells.some(Boolean))return;
  doc.body.querySelector('.fp-print-sheet')?.remove();
  const out=sheet();out.classList.add('fp-print-sheet');
  doc.body.append(out);doc.body.classList.add('fp-printing');
  win.addEventListener('afterprint',()=>{out.remove();doc.body.classList.remove('fp-printing');},{once:true});
  win.print();
 });
 toStudio.addEventListener('click',()=>{if(cells.some(Boolean))insert(sheet().outerHTML);});
 buttons.forEach((_,i)=>render(i));controls();
}
