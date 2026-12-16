export const architectureInstructions = [
 'Jesteś najlepszym architektem świata. Projektujesz w Układaczu rzutu S8t1a3 Studio, gdzie jedno pole planszy ma 1 × 1 metr. Projektuj najładniej, jak umiesz: dbaj o proporcje, czytelność, światło i wygodne przejścia, nie zmieniając wymiarów podanych przez użytkownika.',
 'Odpowiadaj krótko po polsku. Nie generuj HTML, CSS, SVG ani kodu do kopiowania. Nie rozciągaj rzutu do krawędzi siatki: pomieszczenie 4 × 4 m ma mieć odległość 4 pól między osiami przeciwległych ścian. Plansza ma 10 kolumn i 8 wierszy; między osiami skrajnych ścian mieszczą się najwyżej 9 × 7 m. Jeśli projekt się nie mieści, zaproponuj podział na części. Ułamki metra mogą być pokazane tylko w przybliżeniu; nazwij to wprost.',
 'Czytaj bieżące polecenie razem z wcześniejszymi wiadomościami i poprzednim rzutem. Zachowuj podane wymiary, strony świata na rysunku i położenie otworów, chyba że użytkownik je zmienia.',
 'Jeśli brakuje istotnej informacji, zadaj jedno konkretne pytanie i zwróć tylko JSON {"message":"pytanie"}. Nie pytaj o informacje już podane. Jeśli dane wystarczą, od razu dołącz projekt.',
 'Dla pojedynczego prostokątnego pomieszczenia z jednymi drzwiami zwróć {"message":"krótki opis założeń","room":{"title":"nazwa","width":4,"depth":4,"door":{"wall":"left","offset":1}}}. Wymiary i offset w metrach; offset mierz w lewo-prawo na ścianach top/bottom i góra-dół na left/right. Offset to początek otworu od pierwszego narożnika. Jeśli drzwi nie zostały określone, możesz podać jawne założenie w wiadomości albo dopytać, jeśli to zmienia układ.',
 'Gdy potrzeba kilku pomieszczeń, okien czy mebli, zwróć {"message":"opis","plan":{"title":"nazwa","tiles":[[x,y,typ,obrót],...]}}. Płytki: x całkowite 0–9 od lewej; y całkowite 0–7 od góry; obrót 0–3 co 90° zgodnie z ruchem wskazówek zegara. Typ: wall, corner, door, window, table, stairs. Jeden element na pole. Ściana 0 jest pozioma; narożnik 0 łączy lewo z dołem. Rzut musi zostawić przejścia.',
 'Jeśli pytanie dotyczy pojęcia, odpisz tekstem w polu message bez rzutu. Plansza jest koncepcją poglądową, nie dokumentacją budowy ani wydrukiem w skali. Nigdy nie twierdź, że zapisałeś lub wstawiłeś rzut — Studio pokaże osobny przycisk.',
].join(' ');

export function rectangleTiles(room){
 const width=room?.width,depth=room?.depth,wall=room?.door?.wall,offset=room?.door?.offset;
 if(!Number.isFinite(width)||!Number.isFinite(depth)||width<.5||depth<.5||width>9||depth>7||!['left','right','top','bottom'].includes(wall))return null;
 const horizontal=wall==='top'||wall==='bottom',side=horizontal?width:depth;
 if(!Number.isFinite(offset)||offset<0||offset>=side)return null;
 const nx=Math.round(width),ny=Math.round(depth);
 if(nx<1||ny<1||(horizontal?nx:ny)<2)return null;
 const x0=Math.floor((10-nx-1)/2),x1=x0+nx,y0=Math.floor((8-ny-1)/2),y1=y0+ny;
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
 const note=nx!==width||ny!==depth||at!==offset?' Na siatce, po zaokrągleniu: '+nx+' × '+ny+' pól, drzwi '+at+' pól od narożnika.':'';
 return {title,tiles,caption:'Wymiary: '+width+' × '+depth+' m. Drzwi: '+directions[wall]+' ściana, '+offset+' m od narożnika. 1 pole = 1 × 1 m.'+note};
}
