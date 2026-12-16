export const architectureInstructions = [
 'Zwróć dokładnie jeden kompletny obiekt JSON. Bez Markdown, bez komentarzy, bez znaczników myślenia; żadnych słów przed ani po obiekcie.',
 'Jesteś najlepszym architektem świata. Projektujesz w Układaczu rzutu S8t1a3 Studio, gdzie jedno pole planszy ma 1 × 1 metr. Projektuj najładniej, jak umiesz: dbaj o proporcje, czytelność, światło i wygodne przejścia, nie zmieniając wymiarów podanych przez użytkownika.',
 'Odpowiadaj krótko po polsku. Nie generuj HTML, CSS, SVG ani kodu do kopiowania. Nie rozciągaj rzutu do krawędzi siatki: pomieszczenie 4 × 4 m ma mieć odległość 4 pól między osiami przeciwległych ścian. Plansza przesuwa się, a 10 × 10 pól to rozmiar widoku, nie limit projektu. Wygeneruj elementy również poza pierwszym widokiem, jeśli wymaga tego projekt. Ułamki metra mogą być pokazane tylko w przybliżeniu; nazwij to wprost.',
 'Czytaj bieżące polecenie razem z wcześniejszymi wiadomościami i poprzednim rzutem. Zachowuj podane wymiary, strony świata na rysunku i położenie otworów, chyba że użytkownik je zmienia.',
 'Jeśli brakuje istotnej informacji, zadaj jedno konkretne pytanie i zwróć tylko JSON {"message":"pytanie"}. Nie pytaj o informacje już podane. Jeśli dane wystarczą, od razu dołącz projekt.',
 'Dla pojedynczego prostokątnego pomieszczenia z jednymi drzwiami zwróć {"message":"krótki opis założeń","room":{"title":"nazwa","width":4,"depth":4,"door":{"wall":"left","offset":1}}}. Wymiary i offset w metrach; offset mierz w lewo-prawo na ścianach top/bottom i góra-dół na left/right. Offset to początek otworu od pierwszego narożnika. Jeśli drzwi nie zostały określone, możesz podać jawne założenie w wiadomości albo dopytać, jeśli to zmienia układ.',
 'Dla plusa użyj kompaktowego cross zamiast wyliczać kafle. {title,center,arm,layout,stairsTop,stairsLeft,windowRight,doorBottom,doubleDoor}. center to bok środka, arm to krótszy wymiar ramienia. Brak layout lub layout "symmetric" oznacza ramiona szerokości center i wysunięte o arm. Layout "rotated" oznacza górne i prawe wysunięte o arm, lewe i dolne wysunięte o center. Te ostatnie mają szerokość arm. Dopuszczaj ten wariant tylko jeśli pasuje do żądanej orientacji. W innych orientacjach opisz założenia i użyj plan.',
 'Przed odpowiedzią zweryfikuj szerokość = lewa głębokość + szerokość środka + prawa głębokość, analogicznie wysokość. Obrys ma się zamknąć; drzwi i okna zastępują odcinki ścian, nie stoją obok. Nie dodawaj drzwi ani schodów bez polecenia. Jeśli użytkownik dopuszcza dowolne obroty, wybierz pasującą orientację zamiast dopytywać. Gdy wymiary się wykluczają, nie zmieniaj ich po cichu: zapytaj, który wymiar jest ważniejszy.',
 'Przykład: "Środek 4×4, ramiona 2×4, symetrycznie, bez drzwi" → {"message":"Obrys 8 × 8 m, bez drzwi.","cross":{"center":4,"arm":2,"layout":"symmetric"}}.',
 'Przykład: "Środek 5×5, ramiona 3×5, obrys 13×13, schody na górze i po lewej, panoramiczne okno po prawej, podwójne drzwi na wąskim końcu na dole" → {"message":"Górne i prawe ramię wystają o 3 m, lewe i dolne o 5 m.","cross":{"center":5,"arm":3,"layout":"rotated","stairsTop":true,"stairsLeft":true,"windowRight":true,"doorBottom":true,"doubleDoor":true}}.',
 'Przykład: "Prostokąt 6×4, drzwi po lewej, 1 m od górnego rogu" → {"message":"Drzwi są na lewej ścianie.","room":{"width":6,"depth":4,"door":{"wall":"left","offset":1}}}. "Prostokąt 6×4 bez otworów" → {"message":"Rzut bez drzwi i okien.","room":{"width":6,"depth":4,"door":null}}.',
 'Dla jednego dowolnego obrysu, w tym litery L lub U, używaj outline, nie listy kafli: {"message":"opis","outline":{"title":"nazwa","corners":[[x,y],...],"openings":[[x,y,"door" lub "doorDouble" lub "window"],...]}}. Podaj tylko kolejne narożniki po obwodzie. Nie powtarzaj pierwszego punktu na końcu. x rośnie w prawo, y w dół od lewego górnego rogu. Odcinki poziome lub pionowe. Studio dorysuje ściany i ustawi otwory równolegle do ścian. Nie kładź otworu na narożniku. Przykład: L o obrysie 6×5 z wycięciem 2×2 w prawym górnym rogu: {"outline":{"title":"Rzut L","corners":[[0,0],[4,0],[4,2],[6,2],[6,5],[0,5]],"openings":[[2,5,"door"]]}}.',
 'Gdy zmieniasz wyłącznie otwory w previousPlan, zwróć {"message":"opis","editOpenings":{"remove":[[stareX,stareY]],"add":[[noweX,noweY,"doorDouble"]]}}. Współrzędne bierz z previousPlan, nie przesuwaj projektu do początku siatki. Usunięcie otworu przywraca ścianę. Rodzaj doorDouble to drzwi dwuskrzydłowe. Edytor sam dobierze obrót. Nie wypisuj ponownie kafli.',
 'Jeśli poprzedni obrys jest prostokątem, użyj stron i odległości zamiast punktów: {"editOpenings":{"clear":["door","doorDouble"],"add":[{"wall":"bottom","offset":3,"type":"doorDouble"},{"wall":"right","offset":1,"type":"window"}]}}. Jeśli użytkownik podaje odległość od prawego lub dolnego narożnika, dodaj odpowiednio "from":"right" lub "from":"bottom". Odległości nie przeliczaj. Bez from offset jest od lewej na top i bottom, od góry na left i right. clear usuwa wyłącznie wymienione typy; jeśli ma zniknąć jeden konkretny otwór, podaj jego pozycję w remove. remove i clear są opcjonalne.',
 'Gdy potrzeba kilku pomieszczeń, okien czy mebli, zwróć {"message":"opis","plan":{"title":"nazwa","tiles":[[x,y,typ,obrót],...]}}. Płytki: x i y całkowite od 0 do 79, odpowiednio od lewej i od góry; obrót 0–3 co 90° zgodnie z ruchem wskazówek zegara. Typ: wall, corner, door, doorDouble, window, table, stairs. Jeden element na pole. Ściana 0 jest pozioma; narożnik 0 łączy lewo z dołem. Rzut musi zostawić przejścia.',
 'Jeśli pytanie dotyczy pojęcia, odpisz tekstem w polu message bez rzutu. Plansza jest koncepcją poglądową, nie dokumentacją budowy ani wydrukiem w skali. Nigdy nie twierdź, że zapisałeś lub wstawiłeś rzut — Studio pokaże osobny przycisk.',
].join(' ');

export function rectangleTiles(room){
 const width=room?.width,depth=room?.depth,wall=room?.door?.wall,offset=room?.door?.offset;
 const noDoor=room?.door===null;
 if(!Number.isFinite(width)||!Number.isFinite(depth)||width<.5||depth<.5||width>79||depth>79||(!noDoor&&!['left','right','top','bottom'].includes(wall)))return null;
 const horizontal=wall==='top'||wall==='bottom',side=horizontal?width:depth;
 if(!noDoor&&(!Number.isFinite(offset)||offset<0||offset>=side))return null;
 const nx=Math.round(width),ny=Math.round(depth);
 if(nx<1||ny<1||(!noDoor&&(horizontal?nx:ny)<2))return null;
 const x0=Math.max(0,Math.floor((9-nx)/2)),x1=x0+nx,y0=Math.max(0,Math.floor((9-ny)/2)),y1=y0+ny;
 const span=horizontal?nx:ny,at=Math.min(span-1,Math.max(1,Math.round(offset)));
 const tiles=[[x0,y0,'corner',3],[x1,y0,'corner',0],[x0,y1,'corner',2],[x1,y1,'corner',1]];
 for(let x=x0+1;x<x1;x++){
  const top=wall==='top'&&x===x0+at,bottom=wall==='bottom'&&x===x0+at;
  tiles.push([x,y0,top?'door':'wall',top?2:0],[x,y1,bottom?'door':'wall',0]);
 }
 for(let y=y0+1;y<y1;y++){
  const left=wall==='left'&&y===y0+at,right=wall==='right'&&y===y0+at;
  tiles.push([x0,y,left?'door':'wall',left?3:1],[x1,y,right?'door':'wall',1]);
 }
 const directions={left:'lewa',right:'prawa',top:'górna',bottom:'dolna'};
 const title=typeof room.title==='string'&&room.title.trim()?room.title.trim().slice(0,80):'Rzut pokoju';
 const note=nx!==width||ny!==depth||(!noDoor&&at!==offset)?' Na siatce, po zaokrągleniu: '+nx+' × '+ny+' pól'+(noDoor?'.':', drzwi '+at+' pól od narożnika.') : '';
 return {title,tiles,caption:'Wymiary: '+width+' × '+depth+' m. '+(noDoor?'Bez drzwi.':'Drzwi: '+directions[wall]+' ściana, '+offset+' m od narożnika.')+' 1 pole = 1 × 1 m.'+note};
}

function traceOutline(corners){
 const tiles=new Map(),put=(x,y,type,rotation=0)=>tiles.set(x+','+y,[x,y,type,rotation]);
 const where=(x,y,X,Y)=>X<x?'L':X>x?'R':Y<y?'U':'D';
 const rotate={DL:0,LU:1,RU:2,DR:3};
 for(let i=0;i<corners.length;i++){
  const [x,y]=corners[i],[u,v]=corners[(i+corners.length-1)%corners.length],[X,Y]=corners[(i+1)%corners.length];
  const pair=[where(x,y,u,v),where(x,y,X,Y)].sort().join('');
  if(pair==='LR'||pair==='DU')put(x,y,'wall',pair==='DU'?1:0);
  else put(x,y,'corner',rotate[pair]);
  const dx=Math.sign(X-x),dy=Math.sign(Y-y);
  for(let k=1;k<Math.abs(X-x)+Math.abs(Y-y);k++)put(x+k*dx,y+k*dy,'wall',dy?1:0);
 }
 return {tiles,put};
}

export function outlineTiles(value){
 const corners=value?.corners,openings=value?.openings??[];
 if(!Array.isArray(corners)||corners.length<4||corners.length>32||!Array.isArray(openings)||openings.length>60)return null;
 const coord=n=>Number.isInteger(n)&&n>=0&&n<=79;
 if(!corners.every(t=>Array.isArray(t)&&t.length===2&&t.every(coord)))return null;
 const visited=new Set();
 for(let i=0;i<corners.length;i++){
  const [x,y]=corners[i],[u,v]=corners[(i+1)%corners.length];
  const dx=Math.sign(u-x),dy=Math.sign(v-y);
  if(Boolean(dx)===Boolean(dy))return null;
  const length=Math.abs(u-x)+Math.abs(v-y);
  for(let k=0;k<length;k++){
   const point=(x+k*dx)+','+(y+k*dy);
   if(visited.has(point)||visited.size===360)return null;
   visited.add(point);
  }
 }
 const {tiles,put}=traceOutline(corners);
 const used=new Set();
 for(const entry of openings){
  if(!Array.isArray(entry)||entry.length!==3)return null;
  const [x,y,type]=entry,key=x+','+y,old=tiles.get(key);
  if(!coord(x)||!coord(y)||!['door','doorDouble','window'].includes(type)||!old||old[2]!=='wall'||used.has(key))return null;
  used.add(key);put(x,y,type,old[3]);
 }
 const title=typeof value.title==='string'&&value.title.trim()?value.title.trim().slice(0,80):'Rzut pomieszczenia';
 const xs=corners.map(c=>c[0]),ys=corners.map(c=>c[1]);
 return {title,tiles:[...tiles.values()],caption:'Obrys '+(Math.max(...xs)-Math.min(...xs))+' × '+(Math.max(...ys)-Math.min(...ys))+' m. 1 pole = 1 × 1 m.'};
}

export function crossTiles(value){
 const center=value?.center,arm=value?.arm;
 if(value?.layout==='rotated')return asymmetricCross(value);
 if(value?.layout!==undefined&&value.layout!=='symmetric')return null;
 if(!Number.isInteger(center)||center<2||center>20||!Number.isInteger(arm)||arm<1||arm>12)return null;
 const n=center+2*arm, l=Math.max(0,Math.floor((9-n)/2)),a=l+arm,b=a+center,r=b+arm;
 const corners=[[a,l],[b,l],[b,a],[r,a],[r,b],[b,b],[b,r],[a,r],[a,b],[l,b],[l,a],[a,a]];
 const {tiles,put}=traceOutline(corners);
 const mid=a+Math.floor(center/2);
 if(value.stairsTop===true)put(mid,l+Math.max(1,Math.floor(arm/2)),'stairs',1);
 if(value.stairsLeft===true)put(l+Math.max(1,Math.floor(arm/2)),mid,'stairs',0);
 if(value.windowRight===true)for(let y=a+1;y<b;y++)put(r,y,'window',1);
 if(value.doorBottom===true)put(mid,r,value.doubleDoor===true?'doorDouble':'door',0);
 const title=typeof value.title==='string'&&value.title.trim()?value.title.trim().slice(0,80):'Pokój w kształcie plusa';
 return {title,tiles:[...tiles.values()],caption:'Układ '+n+' × '+n+' m. Środek '+center+' × '+center+' m, ramiona wysunięte o '+arm+' m. Jedno pole = 1 × 1 m.'};
}

function asymmetricCross(value){
 const {center,arm:short}=value,long=center,n=center+short+long;
 if(!Number.isInteger(center)||center<3||center>20||!Number.isInteger(short)||short<2||short>=long)return null;
 // Top and right extend the short distance; left and bottom extend the long distance.
 const x0=long,x1=x0+center,y0=short,y1=y0+center;
 const xL=x0+Math.floor((center-short)/2),xR=xL+short;
 const yT=y0+Math.floor((center-short)/2),yB=yT+short;
 const corners=[[x0,0],[x1,0],[x1,y0],[n,y0],[n,y1],[xR,y1],[xR,n],[xL,n],[xL,y1],[x0,y1],[x0,yB],[0,yB],[0,yT],[x0,yT]];
 const {tiles,put}=traceOutline(corners);
 if(value.stairsTop===true)put(x0+Math.floor(center/2),Math.floor(short/2),'stairs',1);
 if(value.stairsLeft===true)put(Math.floor(long/2),yT+Math.floor(short/2),'stairs',0);
 if(value.windowRight===true)for(let y=y0+1;y<y1;y++)put(n,y,'window',1);
 if(value.doorBottom===true)put(xL+Math.floor(short/2),n,value.doubleDoor===true?'doorDouble':'door',0);
 const title=typeof value.title==='string'&&value.title.trim()?value.title.trim().slice(0,80):'Pokój w kształcie plusa';
 return {title,tiles:[...tiles.values()],
  caption:'Obrys '+n+' × '+n+' m. Środek '+center+' × '+center+' m; każde ramię '+short+' × '+long+' m. Górne i prawe wystają o '+short+' m, lewe i dolne o '+long+' m. 1 pole = 1 × 1 m.'};
}

export function specifiedCross(prompt){
 const p=prompt.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/\p{M}/gu,'');
 if(!/ksztalcie plusa/.test(p)||/\b(bez|usun|oprocz|zamiast|zamien|nie)\b/.test(p))return null;
 const arms=p.match(/kazde ramie\s+(\d+)\s*[x×]\s*(\d+)/),center=p.match(/srodek\s+(\d+)\s*[x×]\s*(\d+)/);
 if(!arms||!center||center[1]!==center[2]||!arms.slice(1).includes(center[1]))return null;
 if(!/gornym ramieniu schody/.test(p)||!/prawym okno panoramiczne/.test(p)||!/lewym schody/.test(p))return null;
 const doorBottom=/drzwi na dolnym ramieniu|drzwi[^.!?]{0,80}(?:dolnego ramienia|dolnym ramieniu)/.test(p);
 const doubleDoor=/drzwi[^.!?]{0,12}(?:dwuskrzydlowe|(?:2|dwu)[ -]?skrzydlowe)|drzwi na dolnym ramieniu[^.!?]{0,12}dwuskrzydlowe/.test(p);
 if(/\bdrzwi\b/.test(p)&&!doorBottom)return null;
 if(/\b(stol|stoly|meble|mebli|kuchnia|okna|dodatkowo)\b/.test(p))return null;
 const n=Number(center[1]),arm=Number(arms[1]===center[1]?arms[2]:arms[1]);
 const target=p.match(/\b(?:pokoj|obrys|calosc)\s+(?:(?:byl[ao]?|mial[ao]?)\s+)?(\d+)\s*[x×]\s*(\d+)/);
 const targetMatches=size=>target&&Number(target[1])===size&&Number(target[2])===size;
 const plan=targetMatches(2*n+arm)?asymmetricCross({center:n,arm,stairsTop:true,stairsLeft:true,windowRight:true,doorBottom,doubleDoor}):
  (!target||targetMatches(n+2*arm))?crossTiles({center:n,arm,stairsTop:true,stairsLeft:true,windowRight:true,doorBottom,doubleDoor}):null;
 if(!plan)return null;
 return {...plan,note:'Schody: górne i lewe ramię. Okno panoramiczne: prawe ramię.'+(doorBottom?(doubleDoor?' Drzwi dwuskrzydłowe: dolne ramię.':' Drzwi: dolne ramię.'):' Drzwi nie zostały dodane, bo nie było ich w poleceniu.')};
}

export function parseArchitectureReply(raw){
 if(raw&&typeof raw==='object'&&!Array.isArray(raw))return raw;
 if(typeof raw!=='string')return null;
 const source=raw.replace(/<think>[\s\S]*?<\/think>/gi,'').split(/<\/think>/i).pop().trim();
 let start=-1,depth=0,quote=false,escaped=false;
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(start<0){if(c==='{'){start=i;depth=1;}continue;}
  if(quote){
   if(escaped){escaped=false;continue;}
   if(c==='\\'){escaped=true;continue;}
   if(c==='"')quote=false;
   continue;
  }
  if(c==='"'){quote=true;continue;}
  if(c==='{'){depth++;continue;}
  if(c!=='}'||--depth!==0)continue;
  try{
   const obj=JSON.parse(source.slice(start,i+1));
   if(typeof obj?.message==='string'||obj?.plan||obj?.room||obj?.cross||obj?.outline||obj?.editOpenings)return obj;
  }catch{}
  start=-1;
 }
 return null;
}
