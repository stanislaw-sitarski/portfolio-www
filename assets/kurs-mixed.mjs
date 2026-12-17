/*
 * Technik programista: 10 samodzielnych pracowni, po 10 lekcji.
 * Dwa widoki tych samych fikcyjnych danych (kod i wynik) są budowane z jednego
 * zestawu, żeby nauczyciel i uczeń mogli je porównać bez szukania plików.
 */
const projects = [
  {
    title:'Biblioteka: od kartki do raportu', project:'Poranny przegląd biblioteki', audience:'osoba dyżurująca w bibliotece',
    entity:'kategoria książek', metric:'dostępne egzemplarze', unit:'egz.', groups:['Regał A','Regał B'],
    rows:[['Komiksy',3,0],['Reportaże',0,1],['Powieści',5,0],['Biografie',2,1]],
    limit:2, op:'<=', focus:'odnajdowanie kategorii do uzupełnienia', role:'Bibliotekarz musi umieć odróżnić brak egzemplarzy od braku pomiaru.',
    change:['Albumy',2,1], css:'#225f78', calc:'count', groupLabel:'Regał',
    issue:'Zespół pokazuje „brak danych” przy Reportażach, chociaż zapisaliśmy 0.',
    test:'Wpisz „0 egz.” przy Reportażach; brak rekordu nazwij „nie sprawdzono”.',
    extra:'W widoku dla ucznia dodaj drugą kolumnę z nazwą regału.',
  },
  {
    title:'Warsztaty: wolne miejsca', project:'Zapisy na warsztaty szkolne', audience:'koordynatorka zapisów',
    entity:'warsztat', metric:'wolne miejsca', unit:'miejsc', groups:['Rano','Po południu'],
    rows:[['Makiety',1,0],['Dźwięk',6,1],['Zdjęcia',0,0],['Rysunek',3,1]],
    limit:3, op:'>=', focus:'wybór warsztatów dla małej grupy', role:'Wychowawca szuka zajęć, na które trzy osoby mogą zapisać się razem.',
    change:['Animacja',4,0], css:'#384883', calc:'sum', groupLabel:'Pora',
    issue:'Na stronie Makiety wciąż mają miejsce dla trzech osób, mimo że w CSV jest 1.',
    test:'Po zmianie Dźwięku z 6 na 2 powinien zniknąć z listy dla grupy; Rysunek z wynikiem 3 pozostaje.',
    extra:'Dodaj osobny komunikat „Zapisz się indywidualnie” dla miejsc 1–2.',
  },
  {
    title:'Szklarnia: pomiary i granice', project:'Zielony dziennik pomiarów', audience:'grupa opiekująca się szklarnią',
    entity:'punkt pomiarowy', metric:'temperatura', unit:'°C', groups:['Przy oknie','W głębi'],
    rows:[['Bazylia',18,0],['Mięta',15,1],['Szałwia',20,0],['Tymianek',16,1]],
    limit:16, op:'<=', focus:'wskazanie chłodniejszych miejsc', role:'Pomiary poniżej zadanego progu albo dokładnie na granicy mają trafić do listy kontrolnej.',
    change:['Melisa',16,0], css:'#28604f', calc:'min', groupLabel:'Strefa',
    issue:'Po aktualizacji raport ostrzega o 15°C, ale nie pokazuje 16°C, mimo ustalonej reguły.',
    test:'Sprawdź wartości 15, 16 i 17; tylko dwa pierwsze wyniki powinny przejść filtr.',
    extra:'Dodaj do raportu godzinę pomiaru jako tekst, niezależnie od temperatury.',
  },
  {
    title:'Turniej logiczny: wyniki i remisy', project:'Podsumowanie turnieju łamigłówek', audience:'prowadzący turniej',
    entity:'drużyna', metric:'punkty', unit:'pkt', groups:['Sala A','Sala B'],
    rows:[['Północ',8,0],['Kompas',10,1],['Rzeka',10,0],['Kreda',7,1]],
    limit:8, op:'>=', focus:'wybór drużyn do rundy pokazowej', role:'Punkty są jawne, ale miejsce na liście przy remisie wymaga ustalonej drugiej reguły.',
    change:['Most',10,0], css:'#734367', calc:'max', groupLabel:'Sala',
    issue:'Dwie drużyny osiągają najlepszy wynik, a ekran bez drugiej reguły pokazuje je w różnej kolejności.',
    test:'Kompas i Rzeka mają 10 pkt; posortuj nazwę jako drugie kryterium albo wyjaśnij kolejność według ID.',
    extra:'Zaproponuj podpis „ex aequo”, jeśli pierwszy wynik nie jest jedyny.',
  },
  {
    title:'Bufet: mały magazyn', project:'Karta zapasów w fikcyjnym bufecie', audience:'uczeń dyżurujący przy spisie',
    entity:'produkt', metric:'zapas', unit:'szt.', groups:['W szafce','Przy ladzie'],
    rows:[['Wafle',4,0],['Kubki',20,1],['Spodki',0,0],['Herbata',7,1]],
    limit:4, op:'<=', focus:'przygotowanie krótkiej listy uzupełnień', role:'Lista uzupełnień nie może zgubić pozycji, dla której fizycznie policzono zero.',
    change:['Serwetki',3,1], css:'#844827', calc:'range', groupLabel:'Miejsce',
    issue:'Zapas Spodków równy zero przestaje być widoczny po eksporcie tekstowym.',
    test:'Spodki to zero, a produkt bez policzonego zapasu to brak danych; komunikaty nie mogą być jednakowe.',
    extra:'Rozdziel w raporcie prośbę o uzupełnienie od samej ewidencji.',
  },
  {
    title:'Korepetycje: czas i jednostki', project:'Rozkład szkolnych konsultacji', audience:'osoba zapisująca plan konsultacji',
    entity:'blok konsultacji', metric:'długość', unit:'min', groups:['Poniedziałek','Środa'],
    rows:[['Geometria',30,0],['Pętle',15,1],['Układ strony',45,1],['Tabele',30,0]],
    limit:30, op:'>=', focus:'znalezienie bloków na pełne pół godziny', role:'Godzinę startu można dopisać osobno; długość bloku nadal pozostaje liczbą minut.',
    change:['Algorytmy',60,1], css:'#4f4784', calc:'avg', groupLabel:'Dzień',
    issue:'Jeden ekran podpisuje średnią jako godziny, chociaż program liczy minuty.',
    test:'Porównaj podpisy jednostek całej tabeli, odpowiedzi SQL i programu. 30 min nie może stać się 30 h.',
    extra:'Dodaj osobną wartość w godzinach po podzieleniu minut przez 60, bez zaokrąglania w dół.',
  },
  {
    title:'Rowerownia: wolne stanowiska', project:'Mapa wolnych miejsc dla rowerów', audience:'osoba planująca dojazd rowerem',
    entity:'strefa stojaków', metric:'liczba wolnych stanowisk', unit:'miejsc', groups:['Dziedziniec','Brama'],
    rows:[['Przy kotłowni',1,0],['Przy wejściu',4,1],['Pod dachem',0,1],['Obok sali',3,0]],
    limit:2, op:'>=', focus:'wskazanie stref z zapasem miejsc', role:'Od wolnych miejsc zależy wybór strefy, ale anonimowy raport nie potrzebuje nazwisk rowerzystów.',
    change:['Przy auli',5,0], css:'#3b5f21', calc:'matching-sum', groupLabel:'Obszar',
    issue:'Na mapie suma wolnych stanowisk obejmuje też obszar z jednym miejscem, mimo że filtr miał wybrać zapas.',
    test:'Po zmianie pierwszej strefy z 1 na 2 jej dwa miejsca powinny wejść zarówno do wyników, jak i do sumy.',
    extra:'Dodaj datę i godzinę pomiaru oraz krótką uwagę, że liczby mogą się zmienić.',
  },
  {
    title:'Wydarzenie: czytelna informacja', project:'Plan spokojnych punktów wydarzenia', audience:'gość wybierający spokojniejszy punkt programu',
    entity:'punkt wydarzenia', metric:'czas do następnego wejścia', unit:'min', groups:['Parter','Piętro'],
    rows:[['Origami',5,0],['Nagrania',12,1],['Modele',10,0],['Gry słowne',0,1]],
    limit:10, op:'<=', focus:'pokazanie punktów, do których można dołączyć niedługo', role:'Na mapie potrzebna jest czytelna nazwa piętra i słowna informacja o czasie, a nie sam kolor.',
    change:['Odciski',8,0], css:'#265957', calc:'group-count', groupLabel:'Poziom budynku',
    issue:'Na karcie ze słabym kontrastem napis znika, a kolor jest jedyną wskazówką dostępności.',
    test:'Wyłącz w przeglądarce style i sprawdź, czy same słowa nadal jednoznacznie pokazują czas i piętro.',
    extra:'Zmień tytuł karty tak, by opisywał cel linku bez zwrotu „kliknij tutaj”.',
  },
  {
    title:'Pracownia audio: katalog i eksport', project:'Katalog krótkich nagrań do ćwiczeń', audience:'osoba składająca ćwiczenie multimedialne',
    entity:'nagranie', metric:'czas trwania', unit:'s', groups:['Dźwięki','Lektor'],
    rows:[['Kroki',9,0],['Powitanie',14,1],['Deszcz',20,0],['Instrukcja',24,1]],
    limit:20, op:'<=', focus:'dobranie dźwięków do krótkiego materiału', role:'Raport o czasie używa sekund, a pliki źródłowe można opisać osobną nazwą bez kopiowania nagrań.',
    change:['Szum',20,0], css:'#326082', calc:'first-match', groupLabel:'Rodzaj',
    issue:'W edytorze CSV nazwa „Deszcz, wersja 2” rozbija się na dwie kolumny.',
    test:'Wstaw próbkę „Deszcz, wersja 2” w cudzysłów CSV i sprawdź, czy wiersz nadal ma cztery pola.',
    extra:'Dopisz do metryki czas mm:ss tak, by 9 sekund miało zapis 00:09.',
  },
  {
    title:'Portfolio: zgłoszenia i ręczne wydanie', project:'Publiczne podsumowanie przykładowego sprintu', audience:'uczniowski zespół rozwijający stronę',
    entity:'fragment projektu', metric:'otwarte uwagi', unit:'spraw', groups:['Interfejs','Materiały'],
    rows:[['Menu',2,0],['Opis ćwiczeń',0,1],['Karty',4,0],['Przykłady',1,1]],
    limit:2, op:'>=', focus:'ustalenie kolejki pierwszych poprawek', role:'Debiutujący współautor ma znaleźć, co jest do poprawienia, bez czytania całej historii zmian.',
    change:['Główna',3,0], css:'#634b72', calc:'matching-max', groupLabel:'Część',
    issue:'Demo działa w jednej przeglądarce, ale tekst przycisku jest zasłonięty na wąskim ekranie.',
    test:'Przy 320 px ważny tekst i pierwszy przycisk muszą być dostępne bez poziomego przewijania całej strony.',
    extra:'Przygotuj jednozdaniowy opis wydania oraz prosty sposób wycofania ostatniej poprawki.',
  },
];

const ua = (a,id=1) => ({id, name:a[0], n:a[1], group:a[2]});
const keep = (p,n) => p.op === '>=' ? n >= p.limit : n <= p.limit;
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const sqlText = str => "'"+str.replaceAll("'","''")+"'";
const cppText = str => JSON.stringify(str);
const csvField = x => /[",\r\n]/.test(String(x)) ? '"'+String(x).replaceAll('"','""')+'"' : String(x);
const csv = (p,rows) => ['id,nazwa,wartosc,grupa',...rows.map(r=>[r.id,r.name,r.n,p.groups[r.group]].map(csvField).join(','))].join('\n');
const schema = (p,rows) => [
  'CREATE TABLE rekordy(id INTEGER PRIMARY KEY, nazwa TEXT NOT NULL,',
  '                     wartosc INTEGER NOT NULL, grupa TEXT NOT NULL);',
  'INSERT INTO rekordy VALUES',
  rows.map(r=>'('+[r.id,sqlText(r.name),r.n,sqlText(p.groups[r.group])].join(', ')+')').join(',\n')+';',
].join('\n');
const filter = (p,sort='id ASC') => 'SELECT id, nazwa, wartosc, grupa\nFROM rekordy\nWHERE wartosc '+p.op+' '+p.limit+'\nORDER BY '+sort+';';
const htmlDoc = (p,body) => ['<!doctype html>','<html lang="pl">','<head>','  <meta charset="utf-8">','  <meta name="viewport" content="width=device-width, initial-scale=1">','  <title>'+esc(p.project)+'</title>','</head>','<body>','<main>',body,'</main>','</body>','</html>'].join('\n');
const article = (p,r) => ['<article>','  <h2>'+esc(r.name)+'</h2>','  <p>'+esc(p.metric)+': '+r.n+' '+esc(p.unit)+'</p>','  <p>'+esc(p.groupLabel)+': '+esc(p.groups[r.group])+'</p>','</article>'].join('\n');
const csvIntro = (p,rows) => 'Pracujemy na fikcyjnych danych z tej pracowni. Wartość liczbowa oznacza „'+p.metric+'”, w jednostce '+p.unit+'.\n\n'+csv(p,rows);
const table = (p,rows) => [
  '<table>',
  '  <caption>'+esc(p.project)+'</caption>',
  '  <thead><tr><th scope="col">Nazwa</th><th scope="col">'+esc(p.metric)+' ('+esc(p.unit)+')</th><th scope="col">'+esc(p.groupLabel)+'</th></tr></thead>',
  '  <tbody>',
  ...rows.map(r=>'    <tr><th scope="row">'+esc(r.name)+'</th><td>'+r.n+'</td><td>'+esc(p.groups[r.group])+'</td></tr>'),
  '  </tbody>',
  '</table>',
].join('\n');
const rules = (p,selector='.wynik') => [
  selector+' {',
  '  max-width: 32rem;',
  '  box-sizing: border-box;',
  '  padding: 1rem;',
  '  border-left: 4px solid '+p.css+';',
  '  background: #f2f6fa;',
  '  color: #172433;',
  '  overflow-wrap: anywhere;',
  '}',
].join('\n');
const label = r => r.name+' = '+r.n;
const names = rows => rows.length ? rows.map(r=>r.name).join(', ') : '(brak)';
const compare = op => op === '>=' ? 'co najmniej' : 'najwyżej';
const g = (title,theory,example,question,truth,falseOne,falseTwo,feedback,practice,solution,hint,challenge,order) => {
  const alternate = order % 3;
  const wrong = [falseOne,falseTwo];
  const choices = [...wrong.slice(0,alternate),truth,...wrong.slice(alternate)];
  return {title,theory,example,question,choices,correct:alternate,feedback,practice,solution,hint,challenge};
};
const skill = {
 count:{
  title:'Liczba pozycji spełniających warunek', theory:'Licznik zaczyna się od zera. Każdy rekord spełniający warunek zwiększa go dokładnie o jeden. Licznik nie jest sumą wartości.',
  code:['  int result = 0;','  for (const Row& row : rows) if (fits(row.n)) ++result;','  std::cout << result << "\\n";'],
  evaluate:(p,r)=>r.filter(x=>keep(p,x.n)).length,
  qa:[true,'Liczba rekordów spełniających warunek','Suma ich wartości','Największa wartość'],
 },
 sum:{
  title:'Suma dostępnych miejsc', theory:'Suma jest odpowiedzią na pytanie o łączną liczbę jednostek. Nie odpowiada na pytanie, czy dana liczba osób zmieści się razem w jednej grupie.',
  code:['  int result = 0;','  for (const Row& row : rows) result += row.n;','  std::cout << result << "\\n";'],
  evaluate:(p,r)=>r.reduce((n,x)=>n+x.n,0),
  qa:[true,'Łączna liczba miejsc, niezależnie od grup','Największa grupa','Liczba grup od zadanej granicy'],
 },
 min:{
  title:'Najchłodniejszy pomiar', theory:'Najmniejsza liczba początkowo pochodzi z pierwszego pomiaru, nie z dowolnej stałej. Pusta lista nie ma temperatury minimalnej.',
  code:['  if (rows.empty()) { std::cout << "brak danych\\n"; return 0; }','  int result = rows.front().n;','  for (const Row& row : rows) if (row.n < result) result = row.n;','  std::cout << result << "\\n";'],
  evaluate:(p,r)=>r.length?Math.min(...r.map(x=>x.n)):'brak danych',
  qa:[true,'Najmniejszy zapisany pomiar','Liczba pomiarów poniżej zera','Pierwszy pomiar bez porównania'],
 },
 max:{
  title:'Najwyższy wynik bez gubienia remisu', theory:'Maksimum to wartość, a lista zwycięzców może mieć więcej niż jedną pozycję. Najpierw znajdujemy wartość, później wypisujemy wszystkie pasujące rekordy.',
  code:['  if (rows.empty()) { std::cout << "brak danych\\n"; return 0; }','  int best = rows.front().n;','  for (const Row& row : rows) if (row.n > best) best = row.n;','  std::cout << best << "\\n";','  for (const Row& row : rows) if (row.n == best) std::cout << row.name << "\\n";'],
  evaluate:(p,r)=>{if(!r.length)return 'brak danych';const best=Math.max(...r.map(x=>x.n));return [best,...r.filter(x=>x.n===best).map(x=>x.name)].join(' / ');},
  qa:[true,'Wszystkie rekordy równe maksimum','Wyłącznie pierwszy rekord w pliku','Wyłącznie ostatni rekord w pliku'],
 },
 range:{
  title:'Rozstęp zapasów', theory:'Rozstęp jest różnicą maksimum i minimum. Dla jednego prawdziwego pomiaru wynosi zero, natomiast dla pustej listy nie jest znany.',
  code:['  if (rows.empty()) { std::cout << "brak danych\\n"; return 0; }','  int lo = rows.front().n, hi = lo;','  for (const Row& row : rows) {','    if (row.n < lo) lo = row.n;','    if (row.n > hi) hi = row.n;','  }','  std::cout << hi - lo << "\\n";'],
  evaluate:(p,r)=>r.length?Math.max(...r.map(x=>x.n))-Math.min(...r.map(x=>x.n)):'brak danych',
  qa:[true,'Maksimum pomniejszone o minimum','Suma maksimum i minimum','Różnica pierwszego i ostatniego wiersza'],
 },
 avg:{
  title:'Średnia bez utraty części ułamkowej', theory:'Suma podzielona przez liczbę zapisów daje średnią. Przy dzieleniu int przez int C++ odrzuca część ułamkową, dlatego dzielimy double przez liczbę zapisów.',
  code:['  if (rows.empty()) { std::cout << "brak danych\\n"; return 0; }','  double sum = 0;','  for (const Row& row : rows) sum += row.n;','  std::cout << sum / rows.size() << "\\n";'],
  evaluate:(p,r)=>r.length?r.reduce((n,x)=>n+x.n,0)/r.length:'brak danych',
  qa:[true,'Suma podzielona przez liczbę zapisów','Suma podzielona przez największą wartość','Środkowa liczba bez sortowania'],
 },
 'matching-sum':{
  title:'Suma po filtrze', theory:'Możemy połączyć dwa kroki: najpierw sprawdzić warunek dla rekordu, a dopiero później zwiększyć sumę o jego wartość.',
  code:['  int sum = 0;','  for (const Row& row : rows) if (fits(row.n)) sum += row.n;','  std::cout << sum << "\\n";'],
  evaluate:(p,r)=>r.filter(x=>keep(p,x.n)).reduce((n,x)=>n+x.n,0),
  qa:[true,'Dodaj wartości tylko z pasujących rekordów','Dodaj wszystkie, nawet odrzucone rekordy','Dodaj po 1 zamiast wartości rekordu'],
 },
 'group-count':{
  title:'Osobny licznik dla każdej grupy', theory:'Zliczanie według grupy łączy sprawdzenie progu z informacją o przynależności. Każdy rekord może zwiększyć tylko jeden licznik.',
  code:['  int count[2] = {0, 0};','  for (const Row& row : rows) if (fits(row.n)) ++count[row.group];','  std::cout << count[0] << " / " << count[1] << "\\n";'],
  evaluate:(p,r)=>[0,1].map(g=>r.filter(x=>x.group===g&&keep(p,x.n)).length).join(' / '),
  qa:[true,'Każdy pasujący rekord zwiększa swój licznik','Pasujący rekord zwiększa oba liczniki','Liczniki oznaczają sumę minut'],
 },
 'first-match':{
  title:'Pierwszy pasujący rekord', theory:'Pierwszy pasujący rekord zależy od kolejności danych. Nie jest automatycznie najkrótszy ani najlepszy. Gdy nic nie pasuje, zgłaszamy brak wyniku.',
  code:['  for (const Row& row : rows) {','    if (fits(row.n)) { std::cout << row.name << "\\n"; return 0; }','  }','  std::cout << "brak dopasowania\\n";'],
  evaluate:(p,r)=>r.find(x=>keep(p,x.n))?.name||'brak dopasowania',
  qa:[true,'Pierwszy pasujący w aktualnej kolejności','Pasujący o najmniejszej wartości niezależnie od kolejności','Ostatni w pliku niezależnie od warunku'],
 },
 'matching-max':{
  title:'Najpilniejszy element po filtrze', theory:'Najpierw odrzucamy rekordy spoza reguły, potem wybieramy największy wynik. Przy remisie nasza reguła zachowuje pierwszy wpis.',
  code:['  const Row* best = nullptr;','  for (const Row& row : rows) {','    if (fits(row.n) && (!best || row.n > best->n)) best = &row;','  }','  if (best) std::cout << best->name << " / " << best->n << "\\n";','  else std::cout << "brak dopasowania\\n";'],
  evaluate:(p,r)=>{const a=r.filter(x=>keep(p,x.n)).sort((a,b)=>b.n-a.n)[0];return a?a.name+' / '+a.n:'brak dopasowania';},
  qa:[true,'Największa pasująca wartość, pierwszy wpis przy remisie','Pierwszy rekord niezależnie od progu','Najmniejsza pasująca wartość'],
 },
};
const program = (p,rows,body) => [
  '#include <iostream>','#include <string>','#include <vector>','',
  'struct Row { std::string name; int n; int group; };',
  'bool fits(int n) { return n '+p.op+' '+p.limit+'; }','',
  'int main() {',
  '  const std::vector<Row> rows = {',
  ...rows.map(r=>'    {'+cppText(r.name)+', '+r.n+', '+r.group+'},'),
  '  };',...body,'}',
].join('\n');
const readRows = p => p.rows.map((r,i)=>ua(r,i+1));
const orderLabel = p => p.op === '>=' ? 'od największej do najmniejszej' : 'od najmniejszej do największej';
const sorter = p => (a,b) => (p.op==='>='?b.n-a.n:a.n-b.n)||a.id-b.id;
const sortedSQL = p => 'wartosc '+(p.op==='>='?'DESC':'ASC')+', id ASC';
const section = (p,order) => {
  const rows=readRows(p), [a,b,c,d]=rows, e=ua(p.change,5);
  const extended=[...rows,e];
  const eligible=rows.filter(r=>keep(p,r.n));
  const sorted=extended.filter(r=>keep(p,r.n)).sort(sorter(p));
  const concept=skill[p.calc], qualify=compare(p.op)+' '+p.limit+' '+p.unit;
  const rule='Rekord pasuje, gdy jego wartość to '+qualify+'.';
  const sqlCode=(data,query)=>schema(p,data)+'\n\n'+query;
  const foot=(data,expected)=>'\n\n-- Oczekiwany wynik: '+expected+'. Dane wejściowe: '+data.length+' rekordów.';
  const L=(fields,i)=>g(...fields,(order+i)%3);
  const lessons=[
    L([
      'Dane na start: '+p.entity,
      'Dane to zapis, na podstawie którego można podjąć decyzję. Rekord jest jednym wpisem; kolumna opisuje jedno pole. W tej pracowni odbiorcą jest '+p.audience+'. '+p.role+' ID odróżnia wpisy nawet wtedy, gdy później mają taką samą nazwę.',
      csvIntro(p,[a,b]),
      'W przykładowym pliku który tekst jest nazwą pierwszego rekordu?',
      a.name,p.metric,p.groups[a.group],
      'Nazwa znajduje się w drugiej kolumnie pierwszego wiersza danych. Nagłówek CSV podpowiada, co jest nazwą, a co wartością.',
      'Zapisz na kartce lub w edytorze po jednym wierszu dla '+c.name+' ('+c.n+' '+p.unit+', '+p.groups[c.group]+') i '+d.name+' ('+d.n+' '+p.unit+', '+p.groups[d.group]+'). Nadaj im ID 3 i 4. Podpisz kolumny i dodaj jedno zdanie, dla kogo są te dane.',
      csv(p,[c,d])+'\n\nOdbiorca: '+p.audience+'.',
      'W CSV każdy wiersz ma ten sam układ: identyfikator, nazwa, wartość, grupa.',
      'Wymyśl jeszcze jeden wpis i uzasadnij, dlaczego jego ID nie jest nazwą.',
    ],0),
    L([
      'Pierwsza karta HTML: '+a.name,
      'HTML opisuje budowę strony. Znacznik otwierający <h1> i zamykający </h1> wyznaczają główny nagłówek; <p> to akapit. W sekcji main umieszczamy główną część strony. Jeśli tytuł karty jest pod tytułem strony, używamy <h2>.',
      htmlDoc(p,'<h1>'+esc(p.project)+'</h1>\n'+article(p,a)),
      'Który element wyznacza główny nagłówek widoczny w treści?',
      '<h1>','<title>','<p>',
      'Znacznik h1 opisuje główny nagłówek treści. Title odpowiada za tytuł dokumentu w karcie.',
      'Utwórz plik HTML dla '+p.project+'. Pokaż główny nagłówek oraz dwie karty: '+b.name+' i '+c.name+'. Odbiorca ma móc odczytać nazwę, wartość z jednostką i '+p.groupLabel.toLowerCase()+'. Otwórz plik i sprawdź, czy polskie znaki są czytelne.',
      htmlDoc(p,'<h1>'+esc(p.project)+'</h1>\n'+article(p,b)+'\n'+article(p,c)),
      'Skopiuj i zmień tylko blok article, nie powielaj sekcji head ani h1.',
      'Podaj, które trzy fragmenty kodu zmieniasz przy tworzeniu drugiej karty.',
    ],1),
    L([
      'Tabela z podpisem i jednostką',
      'Tabela jest dobra wtedy, gdy porównujemy wiele rekordów według tych samych cech. Caption nazywa tabelę, th scope="col" opisuje kolumnę, a th scope="row" nazywa wiersz. Zapisanie jednostki w nagłówku ogranicza pomyłki podczas przenoszenia danych.',
      table(p,[a,b]),
      'Dlaczego jednostkę '+p.unit+' warto umieścić obok nazwy kolumny?',
      'Ułatwia odczyt liczby bez domyślania się jednostki','Nadaje tabeli automatyczne sortowanie','Otwiera nową stronę z danymi',
      'Jednostka sprawia, że liczba ma jasne znaczenie niezależnie od koloru i wyglądu tabeli.',
      'Zbuduj tabelę HTML z wszystkimi czterema rekordami. Dodaj podpis, trzy nagłówki kolumn oraz nazwę każdego rekordu jako nagłówek wiersza. Porównaj przynajmniej dwa wiersze z CSV. Sprawdź szczególnie, czy '+c.name+' ma wartość '+c.n+' i grupę '+p.groups[c.group]+'.',
      table(p,rows),
      'Dane z CSV wstaw do tbody, po jednym wierszu tr na rekord.',
      'Przeczytaj na głos drugi wiersz z nazwą kolumny, jakby tabeli nie było widać.',
    ],2),
    L([
      'Czytelna karta na małym ekranie',
      'CSS opisuje wygląd. Kropka w .wynik oznacza selektor klasy. Padding dodaje miejsce wewnątrz karty, a max-width zapobiega zbyt szerokim kartom. Ważny status zapisujemy tekstem, aby można było go odczytać także bez kolorów.',
      rules(p)+'\n\n<article class="wynik">\n  <h2>'+esc(a.name)+'</h2>\n  <p>'+a.n+' '+esc(p.unit)+'; '+(keep(p,a.n)?'spełnia regułę':'poza regułą')+'</p>\n</article>',
      'Która wartość CSS dodaje miejsce między tekstem a brzegiem karty?',
      'padding','font-weight','display',
      'Padding zwiększa odstęp wewnętrzny. Nie jest opisem statusu i nie zastępuje czytelnej informacji tekstowej.',
      'Zastosuj tę samą klasę do kart '+b.name+' i '+d.name+'. Użyj jasnego tła i ciemnego tekstu. Pokaż status słowami zgodnie z regułą „'+qualify+'”. Sprawdź widok na wąskim ekranie: tekst ma się zawijać, a karty nie mogą rozszerzać całej strony.',
      '<style>\n'+rules(p)+'\n</style>\n'+[b,d].map(r=>'<article class="wynik"><h2>'+esc(r.name)+'</h2><p>'+r.n+' '+esc(p.unit)+'; '+(keep(p,r.n)?'spełnia regułę':'poza regułą')+'</p></article>').join('\n'),
      'Status policz z zapisanej liczby, a nie z koloru karty.',
      'Zmień tylko kolor bocznej linii; status ma pozostać jasny i bez tej linii.',
    ],3),
    L([
      'CSV bez zgadywania kolumn',
      'CSV jest zwykłym tekstem; w tym kursie przecinek oddziela pola. Pole z przecinkiem albo cudzysłowem otaczamy cudzysłowami, a cudzysłów w środku zapisujemy dwa razy. Nagłówki pozostają stałe w eksporcie, a plik zapisujemy w UTF-8.',
      csv(p,[a,{...b,name:b.name+', wariant B'}]),
      'Co zrobić, jeśli nazwa rekordu zawiera przecinek?',
      'Ująć całe pole w cudzysłowy','Usunąć nagłówek CSV','Dodać przecinek także w polu ID',
      'Cudzysłowy pozwalają odróżnić przecinek w treści od przecinka oddzielającego kolumny.',
      'Zapisz plik CSV z dotychczasową tabelą i nowym rekordem '+e.name+'. W drugim rekordzie dopisz do nazwy „, wersja 2”. Zachowaj cztery kolumny oraz unikalne ID. Otwórz tekst i porównaj zawartość ze swoim widokiem HTML.',
      csv(p,[a,{...b,name:b.name+', wersja 2'},c,d,e]),
      'Przecinek w nazwie nie jest nową kolumną. Nie dodawaj jednostki do liczbowej kolumny wartosc.',
      'Wymyśl nazwę z pojedynczym cudzysłowem w treści i zapisz ją zgodnie z regułą CSV.',
    ],4),
    L([
      'SQLite: wybór rekordów według reguły',
      'CREATE TABLE zapisuje budowę tabeli, INSERT dodaje fikcyjne wiersze, SELECT odczytuje dane. WHERE ogranicza wynik do rekordów spełniających warunek. '+rule+' Użyj nowej bazy testowej do każdego wklejenia schematu.',
      sqlCode(rows.slice(0,2),filter(p)),
      'Czy wartość równa '+p.limit+' przejdzie regułę „'+qualify+'”?',
      'Tak, warunek obejmuje granicę','Nie, granica jest odrzucana','Tylko pierwszy taki rekord',
      'Znaki >= i <= zawierają równość. Test graniczny wychwytuje pomyłkę ze zwykłym > lub <.',
      'W pustej bazie SQLite odtwórz cztery rekordy z pracowni. Napisz SELECT zwracający wszystkie pasujące pozycje, z ID, nazwą, wartością i grupą. Wynik ma być uporządkowany po ID. Porównaj go z ręcznie obliczoną listą, stosując regułę: '+qualify+'. Osobno zaznacz, czy przechodzi '+b.name+'.',
      sqlCode(rows,filter(p))+foot(rows,names(eligible)),
      'Próg i operator znajdziesz w regule, a nagłówki we fragmencie tworzącym tabelę.',
      'Zmień filtr na ścisły (> albo <) i zanotuj, który wpis przy pierwotnej granicy zniknął.',
    ],5),
    L([
      'SQL: kolejność i drugi klucz',
      'ORDER BY porządkuje rekordy dopiero na końcu. Jeżeli kilka wartości jest takich samych, drugie pole sortowania pozwala uzyskać powtarzalną kolejność. ASC to kierunek rosnący, DESC to malejący.',
      sqlCode(rows,filter(p,'wartosc '+(p.op==='>='?'DESC':'ASC')+', id ASC')),
      'Dwa pasujące rekordy mają tę samą wartość. Co daje dodanie id ASC jako drugiego klucza?',
      'Uzgodnioną, powtarzalną kolejność przy remisie','Usunięcie jednego rekordu z wyniku','Przeliczenie wartości na inną jednostkę',
      'Drugie kryterium rozstrzyga kolejność. Nie odrzuca rekordów.',
      'Dodaj do bazy testowej '+e.name+' z ID 5 i wartością '+e.n+'. Wypisz pasujące rekordy '+orderLabel(p)+', przy remisie stosuj rosnące ID. Porównaj pierwszy oraz ostatni wpis z samodzielnie posortowaną kartką.',
      sqlCode(extended,filter(p,sortedSQL(p)))+foot(extended,names(sorted)),
      'Po głównym kryterium wpisz przecinek i dodaj id ASC.',
      'Pokaż, który wpis wygrałby przy odwróceniu kierunku drugiego sortowania.',
    ],6),
    L([
      'C++: '+concept.title,
      'Kompilator zmienia kod na uruchamialny program. W tym prostym programie std::cout wypisuje wynik, a for wykonuje powtarzalny krok na kolejnych rekordach. Kolumna group koduje pierwszą grupę jako 0, drugą jako 1. '+concept.theory,
      program(p,[a,b],concept.code),
      'Jakie jest zadanie tej wersji programu?',
      concept.qa[1],concept.qa[2],concept.qa[3],
      concept.theory,
      'Uruchom przykład, a potem zmień dane na cztery oryginalne rekordy. Zanotuj wynik. Dopisz '+e.name+' jako piąty rekord i uruchom program ponownie. W komentarzu napisz, czy zmienił się wynik oraz dlaczego.',
      program(p,extended,concept.code)+'\n\n// Wynik dla 4 rekordów: '+concept.evaluate(p,rows)+'.\n// Po dopisaniu piątego: '+concept.evaluate(p,extended)+'.',
      'W programie zmieniasz dane między nawiasami klamrowymi listy rows, nie sposób wypisywania wyniku.',
      'Usuń wszystkie rekordy w kopii. Sprawdź, czy otrzymujesz zero (licznik lub suma), czy komunikat, że brak danych.',
    ],7),
    L([
      'Test: oddziel błąd danych od błędu widoku',
      'Test zapisuje dane wejściowe, oczekiwany wynik i to, co rzeczywiście wyszło. Dodatkowe przypadki to drobne zmiany wprowadzane w kopii projektu, nie w jego podstawowych danych. Raport błędu powinien pozwolić drugiej osobie odtworzyć problem.',
      'Zgłoszenie w pracowni: '+p.issue+'\n\nOczekiwane: '+p.test+'\n\nPowtórzenie testu: porównaj tekst CSV, wynik wybranego zapytania i ekran. Zacznij od tej samej wersji danych.',
      'Co przede wszystkim zapisać w zgłoszeniu, żeby kolega mógł wykonać ten sam test?',
      'Dane, kroki, oczekiwany i faktyczny wynik','Jedynie ocenę „działa źle”','Tylko kolor użyty w widoku',
      'Ktoś inny musi poznać warunki i różnicę między oczekiwanym a faktycznym zachowaniem.',
      'Napisz dwa krótkie przypadki testowe. Pierwszy ma dotyczyć zgłoszenia: '+p.issue+' Drugi porównuje sztuczne wartości '+(p.limit-1)+', '+p.limit+' i '+(p.limit+1)+' z regułą pracowni. Przy każdym zapisz krok i oczekiwany wynik; zanotuj „nie wykonano”, jeśli nie przeprowadziłeś próby.',
      'TEST 1. '+p.test+'\nTEST 2. Wprowadź '+[p.limit-1,p.limit,p.limit+1].join(', ')+'. Oczekiwane dopasowania w tej kolejności: '+[p.limit-1,p.limit,p.limit+1].map(x=>keep(p,x)?'tak':'nie').join(', ')+'.\nStan wykonania: wpisz obserwację dopiero po teście.',
      'Odtwórz warunki na kopii danych. Nie zakładaj, że błąd jest w CSS tylko dlatego, że widać go na ekranie.',
      'Poproś drugą osobę, żeby spróbowała wykonać test wyłącznie na podstawie Twojej notatki.',
    ],8),
    L([
      'Odbiór projektu: '+p.focus,
      'Mini-projekt łączy dane, prezentację i program. Ustal jedno źródło przykładowych danych, a każdą zmianę sprawdzaj w każdym z widoków. Nie deklaruj automatycznej synchronizacji: w tej lekcji aktualizujemy materiały ręcznie.',
      'Wzór planu: data.csv → odtworzenie danych w SQLite → tekst wyniku C++ → publiczny raport HTML.\n\nPo dopisaniu rekordu '+e.name+' testujemy te same wartości we wszystkich plikach. Odbiorca projektu: '+p.audience+'.',
      'Dodałeś nowy rekord. Kiedy można uznać raport za odebrany?',
      'Po sprawdzeniu zgodności plików oraz podaniu reguły i jednostek','Po zmianie tylko koloru nagłówka','Gdy kod wygląda podobnie do poprzedniego, bez testu',
      'Odbiór oznacza porównanie wyniku z danymi i wymaganiami, a nie tylko otwarcie programu.',
      'Zbuduj mały komplet 4 plików: data.csv, odczyt.sql, wynik.cpp i raport.html dla „'+p.project+'”. Użyj wszystkich pięciu rekordów. Pokaż na stronie regułę, listę pasujących pozycji w kolejności z SQL i wynik z C++. Wykonaj test graniczny, sprawdź czytelność mobilną i przygotuj jednozdaniowy opis ograniczenia.',
      'Przykładowy odbiór:\n1. data.csv: 5 rekordów, unikalne ID 1–5.\n2. odczyt.sql zwraca: '+names(sorted)+'.\n3. wynik.cpp wypisuje: '+concept.evaluate(p,extended)+'.\n4. Raport informuje: „'+rule+'” Podpis jednostki: '+p.unit+'.\n5. Ograniczenie: raport aktualizujemy ręcznie, nie pobiera danych z bazy w przeglądarce.',
      'Otwórz gotowe rozwiązania lekcji 5, 7 i 8 tej pracowni i zastosuj kod do tej samej wersji danych.',
      p.extra,
    ],9),
  ];
  return {title:p.title,lessons};
};
// Powracające etapy mają kontekst pracowni w nazwie, także na samym ekranie ćwiczenia.
export default projects.map((project,index)=>{
  const unit=section(project,index),context=project.title.split(':')[0];
  return {...unit,lessons:unit.lessons.map(lesson=>({...lesson,title:context+' · '+lesson.title}))};
});
