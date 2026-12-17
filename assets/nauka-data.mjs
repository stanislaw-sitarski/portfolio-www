const q = (prompt, code, choices, answer, why) => ({prompt,code,choices,answer,why});
const level = (id,name,detail,questions) => ({id,name,detail,questions});
const tracks = [
 {id:'html',name:'HTML i CSS',hint:'Zbuduj strukturę strony, dodaj styl i pomyśl o osobach, które korzystają z klawiatury lub czytnika ekranu.',practice:['Zobacz projekty HTML','./#html','Zadanie: zrób wizytówkę z nagłówkiem, linkiem i opisem zdjęcia.'],levels:[
  level('struktura','Znaczniki i treść','Nagłówki, akapity i linki',[
   q('Który znacznik najlepiej pasuje do głównego tytułu strony?',null,['<p>','<h1>','<title>'],1,'<h1> jest głównym nagłówkiem w treści. <title> nazywa dokument, np. na karcie przeglądarki.'),
   q('Gdzie przeniesie ten link?','<a href="projekty.html">Moje prace</a>',['Do projekty.html','Do moje-prace.html','Do sekcji o identyfikatorze projekty'],0,'Adres docelowy jest w atrybucie href. „Moje prace” to tekst linku.'),
   {prompt:'Napisz główny nagłówek z tekstem Moje portfolio. Możesz wpisać kod samodzielnie albo wstawić znaczniki przyciskami.',code:'<h1>Mój pierwszy projekt</h1>',accepted:['<h1>Moje portfolio</h1>','<H1>Moje portfolio</H1>'],why:'Tekst między <h1> a </h1> przeglądarka pokazuje jako główny nagłówek.',starterPreview:true}
  ]),
  level('style','Pierwsze style','Klasy, kolory i odstępy',[
   q('Który selektor wybiera wszystkie elementy o klasie karta?','<article class="karta">Projekt</article>',['#karta','article#karta','.karta'],2,'Kropka oznacza klasę. Znak # oznacza identyfikator id.'),
   q('Co zmieni ta reguła?','.karta { padding: 16px; }',['Odstęp poza obramowaniem','Odstęp między treścią a krawędzią karty','Szerokość obramowania'],1,'Padding to odstęp wewnętrzny. Odstęp zewnętrzny ustawia margin.')
  ]),
  level('dostepnosc','Dostępna strona','Opis obrazów i działanie bez myszy',[
   q('Zdjęcie toru przekazuje ważną informację. Który atrybut dodać, by osoba niewidoma mogła poznać treść zdjęcia?','<img src="pikes-peak.jpg" …>',['title="Zdjęcie"','alt="Samochód na ciasnym zakręcie Pikes Peak"','class="zdjęcie"'],1,'Opis alt zastępuje istotną treść zdjęcia. Nie musi zaczynać się od słowa „zdjęcie”.'),
   q('Który element wybrać do otwarcia menu bez przechodzenia na inną stronę?',null,['<button type="button">Menu</button>','<div>Menu</div>','<span>Menu</span>'],0,'Natywny przycisk przekazuje swoją rolę i działa z klawiatury bez dodatkowego kodu.')
  ])
 ]},
 {id:'cpp',name:'C++',hint:'Czytaj kod, przewiduj wynik i rozpoznawaj błędy. Bez konfiguracji kompilatora na początek.',practice:['Uruchom przykład „Średnia ocen”','./#cpp-2','Zadanie: wpisz trzy oceny 3, 4 i 5. Przewidź wynik i porównaj z konsolą.'],levels:[
  level('wyjscie','Pierwszy program','cout i działania na liczbach',[
   q('Co wypisze program?','#include <iostream>\n\nint main() {\n    std::cout << 2 + 3;\n}',['23','2 + 3','5'],2,'Najpierw oblicza się 2 + 3. Dopiero wynik trafia do std::cout.'),
   q('Co wypisze to wyrażenie? Obie liczby są całkowite.','std::cout << 7 / 2;',['3','3,5','4'],0,'Przy dzieleniu liczb całkowitych w C++ część ułamkowa jest odrzucana.')
  ]),
  level('warunki','Decyzje w kodzie','if, else i modulo',[
   q('Co zobaczysz w konsoli?','int x = 5;\nif (x > 5) {\n    std::cout << "A";\n} else {\n    std::cout << "B";\n}',['A','B','AB'],1,'5 nie jest większe od 5. Warunek jest fałszywy, więc działa gałąź else.'),
   q('Który warunek sprawdza, czy liczba n jest parzysta?',null,['n / 2 == 0','n % 2 == 1','n % 2 == 0'],2,'Operator % daje resztę z dzielenia. Liczba parzysta ma resztę 0 przy dzieleniu przez 2.')
  ]),
  level('petle','Pętle pod kontrolą','for, warunki zakończenia i suma',[
   q('Jakie liczby wypisze pętla?','for (int i = 1; i < 4; ++i) {\n    std::cout << i << " ";\n}',['1 2 3','1 2 3 4','0 1 2 3'],0,'Pętla startuje od 1. Przy i równym 4 warunek i < 4 jest już fałszywy.'),
   q('Ile wyniesie suma po wykonaniu pętli?','int suma = 0;\nfor (int i = 1; i <= 3; ++i) {\n    suma += i;\n}',['3','6','7'],1,'Do sumy kolejno dodajesz 1, 2 i 3. Łącznie wychodzi 6.')
  ])
 ]},
 {id:'sql',name:'Bazy i SQL',hint:'Zacznij od czytania tabel, potem przefiltruj i posortuj wyniki kwerendy.',practice:['Otwórz Database Studio','./access.html','Zadanie: wczytaj przykładową bazę i zbuduj kwerendę sortującą wyniki malejąco.'],levels:[
  level('select','Pierwsza kwerenda','Tabele, kolumny i SELECT',[
   q('Jakie kolumny zwróci ta kwerenda?','SELECT imie FROM uczniowie;',['Wszystkie kolumny tabeli','Tylko imie','Tylko uczniowie'],1,'SELECT wybiera kolumny, a FROM wskazuje tabelę źródłową.'),
   q('Co oznacza gwiazdka?','SELECT * FROM uczniowie;',['Tylko pierwszą kolumnę','Pierwszy wiersz','Wszystkie kolumny'],2,'W tym SELECT gwiazdka oznacza wszystkie kolumny tabeli.')
  ]),
  level('where','Wybierz pasujące dane','WHERE i warunki',[
   q('Które wyniki zostaną zwrócone?','SELECT imie FROM wyniki\nWHERE punkty >= 10;',['10 punktów lub więcej','Tylko więcej niż 10 punktów','Tylko dokładnie 10 punktów'],0,'>= oznacza „większe lub równe”. Wynik równy 10 też przechodzi filtr.'),
   q('Co musi spełnić wiersz, aby trafił do wyniku?','WHERE klasa = \'1TC\' AND punkty > 5',['Wystarczy klasa 1TC','Klasa 1TC i więcej niż 5 punktów','Klasa 1TC albo więcej niż 5 punktów'],1,'AND wymaga obu warunków naraz. OR przepuściłoby wiersz spełniający przynajmniej jeden z nich.')
  ]),
  level('wyniki','Posortuj i policz','ORDER BY i COUNT',[
   q('W jakiej kolejności zobaczysz punkty 2, 9 i 5?','SELECT punkty FROM wyniki\nORDER BY punkty DESC;',['2, 5, 9','2, 9, 5','9, 5, 2'],2,'DESC sortuje malejąco, więc największa wartość jest pierwsza.'),
   q('Co zwróci ta kwerenda?','SELECT COUNT(*) FROM uczniowie;',['Liczbę wierszy w tabeli uczniowie','Liczbę kolumn w tabeli uczniowie','Pierwszy wiersz z tabeli uczniowie'],0,'COUNT(*) liczy wiersze. Bez GROUP BY dostaniesz jeden wynik dla całej tabeli.')
  ])
 ]}
];

const write = (prompt, code, accepted, why, example, subject) => ({prompt,code,accepted,why,example,subject});
const short = (prompt,code,accepted,why) => write(prompt,code,[accepted],why,accepted);
const add = (track,id,name,detail,a,b) => tracks.find(t=>t.id===track).levels.push(level(id,name,detail,[a,b]));

add('html','formularz','Formularze','Etykiety i poprawne dane',
 q('Który atrybut wskazuje pole powiązane z etykietą?','<label …>Nick kierowcy</label>',['name','for','value'],1,'for etykiety jest równy id pola.'),
 short('Dopisz wartość atrybutu type, aby klawiatura podpowiadała wpisanie liczby.','<input type="___" min="1">','number','Typ number służy do wprowadzania liczb.'));
add('html','flex','Elastyczny układ','Flexbox i bezpieczne zawijanie',
 q('Chcesz, żeby przyciski zawijały się na wąskim ekranie. Wybierz ustawienie.','.toolbar { display: flex; … }',['flex-wrap: wrap;','flex-wrap: nowrap;','overflow: hidden;'],0,'Zawijanie pozwala przenieść przyciski do następnego wiersza zamiast je przycinać.'),
 short('Wpisz deklarację CSS, która ustawi 12px odstępu między elementami.','.toolbar { display: flex; ___ }','gap: 12px;','gap ustawia odstęp między sąsiednimi elementami.'));
add('html','grid','Karty w siatce','Grid i media query',
 q('Chcesz zmienić kolumny wyłącznie na małych ekranach. Który warunek wybrać?',null,['@media (min-width: 700px)','@media (max-width: 700px)','@media print'],1,'max-width pasuje do okien o wskazanej lub mniejszej szerokości.'),
 short('Wpisz deklarację dla dwóch równych kolumn. Użyj repeat().','.cards { display: grid; ___ }','grid-template-columns: repeat(2, 1fr);','Każda kolumna dostaje jedną równą część dostępnego miejsca.'));
add('html','typografia','Tekst i czytelność','Dziedziczenie i kontrast',
 q('Jak najlepiej wyróżnić błąd bez polegania tylko na czerwonym kolorze?',null,['Dodać tekst „Błąd: …”','Zmniejszyć odstępy','Użyć innego odcienia czerwieni'],0,'Czytelny tekst przekazuje znaczenie także bez rozróżniania kolorów.'),
 short('Ustaw wysokość wiersza na półtora rozmiaru czcionki, bez jednostki.','article { ___ }','line-height: 1.5;','Wartość bez jednostki skaluje się z wielkością pisma.'));
add('html','publikacja','Od pliku do publikacji','Ścieżki, test mobilny i projekt końcowy',
 q('Strona jest w /projekty/, a obraz w /projekty/img/. Jak go podlinkować względnie?',null,['/img/wynik.png','img/wynik.png','../img/wynik.png'],1,'Względna ścieżka img/ odnosi się do podfolderu katalogu bieżącej strony.'),
 short('Wpisz wartość atrybutu name, żeby meta viewport zadziałało.','<meta name="___" content="width=device-width, initial-scale=1">','viewport','Meta viewport pozwala dopasować układ do szerokości urządzenia.'));

add('cpp','funkcje','Małe funkcje','Argumenty, wynik i return',
 q('Co powinien zwrócić kwadrat dla argumentu 6?','int kwadrat(int n) { return n * n; }',['12','36','6'],1,'Funkcja mnoży liczbę przez nią samą.'),
 short('Wpisz instrukcję, która zwraca większą z dwóch liczb. Użyj std::max.','int wieksza(int a, int b) { ___ }','return std::max(a, b);','std::max zwraca większy argument. Potrzebuje nagłówka <algorithm>.'));
add('cpp','wektory','Wektory i indeksy','Dane o zmiennej długości',
 q('Ile elementów ma ten wektor?','std::vector<int> wyniki{8, 4, 9};',['2','3','9'],1,'Wektor zawiera trzy wartości. Ich indeksy to 0, 1 i 2.'),
 short('Wpisz instrukcję dodającą 10 na koniec wektora wyniki.','std::vector<int> wyniki{8, 4};','wyniki.push_back(10);','push_back dopisuje kolejny element do wektora.'));
add('cpp','napisy','Napisy i wejście','std::string oraz getline',
 q('Które polecenie przeczyta całe „Jan Kowalski” razem ze spacją?',null,['std::cin >> imie;','std::getline(std::cin, imie);','std::cout << imie;'],1,'getline czyta do końca wiersza. Operator >> dla napisu kończy na białym znaku.'),
 short('Zadeklaruj pusty obiekt std::string o nazwie nick.',null,'std::string nick;','std::string przechowuje tekst. Użyj nagłówka <string>.'));
add('cpp','struktury','Struktury i dane','Łączenie nazwy i wyniku',
 q('Jak odwołasz się do pola czas_ms w obiekcie w?','struct Wynik { int czas_ms; };\nWynik w{83100};',['Wynik.czas_ms','w.czas_ms','w::czas_ms'],1,'Pola obiektu czytamy przez obiekt i kropkę.'),
 short('Przypisz do pola czas_ms obiektu w wartość 83000.','Wynik w{83100};','w.czas_ms = 83000;','Po lewej stronie przypisania musi być pole konkretnego obiektu.'));
add('cpp','testy','Testowanie programu','Przypadki brzegowe i debugowanie',
 q('Masz funkcję akceptującą wyniki od 1 do 100. Który zestaw testuje obie granice od środka i od zewnątrz?',null,['0, 1, 100, 101','40, 50, 60','1, 2, 3'],0,'Granice to 1 i 100, a najbliższe niepoprawne wartości to 0 i 101.'),
 short('Dodaj warunek, który kończy program kodem 1, jeśli n jest zerem. Użyj if bez klamer.','int n{};\nstd::cin >> n;\n___','if (n == 0) return 1;','Porównuj przez ==, a wyniku użyj do bezpiecznego zatrzymania obliczeń.'));

add('sql','group','Grupowanie wyników','GROUP BY i AVG',
 q('Co zwróci ta kwerenda?','SELECT klasa, AVG(punkty) FROM wyniki GROUP BY klasa;',['Średnią osobno dla każdej klasy','Sumę punktów wszystkich klas','Jeden wiersz dla każdego ucznia'],0,'GROUP BY tworzy po jednej grupie dla każdej klasy. AVG liczy średnią w grupie.'),
 short('Uzupełnij kwerendę, grupując ją po kolumnie klasa.','SELECT klasa, COUNT(*) FROM uczniowie ___','GROUP BY klasa;','Najpierw wskazujesz klucz grupowania, a COUNT liczy wiersze z tym samym kluczem.'));
add('sql','klucze','Klucze i relacje','Powiązanie tabel zamiast kopiowania',
 q('Co jest najlepszym kluczem głównym dla tabeli kierowcy?',null,['Nazwisko','Powtarzalny nick','Unikalne ID kierowcy'],2,'Klucz musi jednoznacznie wskazywać wiersz. Nazwisko i nick nie muszą być unikalne.'),
 short('Uzupełnij nazwę kolumny, do której odwołuje się klucz obcy.','kierowca_id INTEGER REFERENCES kierowcy(___)','id','Klucz obcy kierowca_id wskazuje pole id w tabeli kierowcy.'));
add('sql','join','Wyniki z dwóch tabel','JOIN i warunek ON',
 q('Które złączenie zachowa każdego kierowcę, nawet takiego bez wyników?',null,['INNER JOIN','LEFT JOIN od tabeli kierowcy','CROSS JOIN'],1,'LEFT JOIN zachowuje wszystkie wiersze z lewej tabeli. Brak wyniku daje wartości NULL po prawej.'),
 short('Uzupełnij warunek połączenia. Powiąż w.kierowca_id z k.id.','FROM wyniki w JOIN kierowcy k ___','ON w.kierowca_id = k.id','ON wskazuje, które wiersze z dwóch tabel pasują do siebie.'));
add('sql','zapisy','Zapisywanie zmian','INSERT, UPDATE i transakcje',
 q('Co się stanie po UPDATE bez WHERE?','UPDATE wyniki SET czas_ms = 83000;',['Zmieni się tylko pierwszy wiersz','Zmieni się każdy wiersz','Nic, bo WHERE jest wymagane'],1,'Brak filtra oznacza wszystkie wiersze. Przed zmianą warto uruchomić SELECT z warunkiem.'),
 short('Uzupełnij polecenie UPDATE, aby zmieniło wyłącznie wynik o id 3.','UPDATE wyniki SET czas_ms = 83000 ___','WHERE id = 3;','WHERE ogranicza zapis do wskazanego wyniku.'));
add('sql','widok','Raport z bazy','Widok, sortowanie i limit',
 q('Co daje zwykły widok utworzony przez CREATE VIEW?',null,['Kopiuje tabelę i jej dane','Zapisuje definicję zapytania pod nazwą','Tworzy automatycznie użytkownika bazy'],1,'Widok zapisuje zapytanie, a wynik jest odczytywany z danych źródłowych.'),
 short('Wpisz SQLite polecenie ograniczające wynik do trzech wierszy.','SELECT * FROM wyniki ORDER BY czas_ms ASC ___','LIMIT 3;','LIMIT stosujemy po sortowaniu, żeby otrzymać rzeczywiste pierwsze trzy pozycje.'));

const part = (subject,prompt,code,answers,why,example=answers[0])=>write(prompt,code,answers,why,example,subject);
const duo = (id,name,detail,html,cpp,sql,outputs) => ({...level(id,name,detail,[part('html',...html),part('cpp',...cpp),part('sql',...sql)]),outputs});
tracks.push({
 id:'technik',name:'Technik programista',
 hint:'Zbuduj tablicę wyników wyścigu. W każdej lekcji pracujesz na tych samych danych w HTML/CSS, C++ i SQL, a po rozwiązaniu porównujesz trzy wyniki.',
 practice:['Pobierz opis projektu i dane','./assets/technik-projekt.md','Ten sam materiał wykorzystasz w edytorach pod zadaniami.'],levels:[
 duo('projekt','Jeden wynik, trzy narzędzia','Kierowca Ala przejechała okrążenie w 83 100 ms',[
  'Zbuduj nagłówek h1 z tekstem „Wyniki”.',null,['<h1>Wyniki</h1>'],'h1 nadaje ekranowi czytelny tytuł.',
 ],[
  'Zadeklaruj zmienną całkowitą czas_ms i przypisz jej 83100.','int main() { /* wpisz jedną instrukcję */ }',['int czas_ms = 83100;','int czas_ms{83100};'],'W programie czas przechowujemy jako liczbę milisekund.',
 ],[
  'Wybierz kolumnę czas_ms z tabeli wyniki.','wyniki(kierowca, czas_ms, tor)',['SELECT czas_ms FROM wyniki;'],'SQL odczytuje zapisaną kolumnę z tabeli.',
 ],['Nagłówek: Wyniki','Zmienna czas_ms: 83100','Kolumna czas_ms: 83100, 82900, 84200']),
 duo('sekundy','Czas czytelny dla widza','Milisekundy, sekundy i etykiety',[
  'Umieść tekst „83.1 s” w akapicie p.',null,['<p>83.1 s</p>'],'Akapit pokazuje liczbę razem z jednostką.',
 ],[
  'Wypisz czas_ms przeliczony na sekundy. Użyj std::cout i dzielnika zmiennoprzecinkowego 1000.0.','int czas_ms = 83100;',['std::cout << czas_ms / 1000.0;'],'Dzielnik 1000.0 zachowuje część ułamkową.',
 ],[
  'Wybierz tylko czasy poniżej 84000 ms. Zwróć kolumnę czas_ms.','wyniki(kierowca, czas_ms, tor)',['SELECT czas_ms FROM wyniki WHERE czas_ms < 84000;'],'WHERE zatrzymuje wyniki spełniające warunek.',
 ],['Tekst: 83.1 s','Konsola: 83.1','Zwrócone czasy: 83100 i 82900']),
 duo('ranking','Ranking od najszybszego','Nagłówki tabeli i kolejność czasów',[
  'Dodaj nagłówek tabeli „Czas” przez th ze scope="col".','<tr>___</tr>',['<th scope="col">Czas</th>',"<th scope='col'>Czas</th>"],'scope="col" wiąże nagłówek z kolumną.',
 ],[
  'Posortuj wektor czasy rosnąco przez std::sort.','#include <algorithm>\nstd::vector<int> czasy{83100,82900,84200};',['std::sort(czasy.begin(), czasy.end());'],'Najkrótszy czas trafi na początek.',
 ],[
  'Zwróć kierowców z tabeli wyniki, od najkrótszego do najdłuższego czasu.',null,['SELECT kierowca FROM wyniki ORDER BY czas_ms ASC;','SELECT kierowca FROM wyniki ORDER BY czas_ms;'],'ASC sortuje rosnąco; jest też domyślne.',
 ],['Nagłówek kolumny: Czas','Posortowane czasy: 82900, 83100, 84200','Kolejność kierowców: Bartek, Ala, Celina']),
 duo('strata','Ile do lidera?','Ta sama różnica w programie, bazie i na stronie',[
  'Dodaj komórkę danych td z tekstem „+0.2 s”.','<tr><th scope="row">Ala</th>___</tr>',['<td>+0.2 s</td>'],'td to komórka danych, nie nagłówek.',
 ],[
  'Oblicz całkowitą stratę w milisekundach jako zmienną strata_ms.','int czas_ms = 83100;\nint lider_ms = 82900;',['int strata_ms = czas_ms - lider_ms;','int strata_ms{czas_ms - lider_ms};'],'Od czasu kierowcy odejmij krótszy czas lidera.',
 ],[
  'Zwróć kierowca i różnicę czas_ms minus 82900 pod aliasem strata_ms z tabeli wyniki.',null,['SELECT kierowca, czas_ms - 82900 AS strata_ms FROM wyniki;'],'Alias nazywa wynik obliczenia bez zmiany danych w tabeli.',
 ],['Komórka Ali: +0.2 s','Strata Ali: 200 ms','Straty Ali, Bartka i Celiny: 200, 0, 1300 ms']),
 duo('tory','Oddzielne tory','Filtr i czytelna etykieta',[
  'Utwórz etykietę „Tor” dla pola o id="tor".','<select id="tor"></select>',['<label for="tor">Tor</label>',"<label for='tor'>Tor</label>"],'Etykieta i pole są powiązane przez for i id.',
 ],[
  'Napisz jedną instrukcję if: wypisz tor tylko, gdy jego wartość to "Tor A". Bez klamer.','std::string tor = "Tor A";',['if (tor == "Tor A") std::cout << tor;'],'== porównuje wartości. = służy do przypisywania.',
 ],[
  'Zwróć kierowca z wyników tylko dla toru „Tor A”.',null,["SELECT kierowca FROM wyniki WHERE tor = 'Tor A';"],'Tekst w SQLite wpisujemy w pojedynczych apostrofach.',
 ],['Pole wyboru z etykietą: Tor','Dla wejścia Tor A: Tor A','Na torze A: Ala i Bartek']),
 duo('zapis','Dodaj poprawny wynik','Poprawne wejście i bezpieczny zapis',[
  'Podaj znacznik input dla liczby dodatniej, wymaganej. Użyj type="number", min="1" i required, w tej kolejności.',null,['<input type="number" min="1" required>','<input type="number" min="1" required />'],'Przeglądarka oznaczy puste lub niedodatnie pole jako błędne.',
 ],[
  'Zakończ program kodem 1, jeśli czas_ms jest mniejszy lub równy zero. Jedna instrukcja if bez klamer.','int czas_ms{};\nstd::cin >> czas_ms;',['if (czas_ms <= 0) return 1;'],'Program także sprawdza poprawność danych; formularz to nie jedyne miejsce walidacji.',
 ],[
  'Dodaj kierowcę Dawid, czas 83500 i tor Tor B. Wymień kolumny w kolejności z opisu.','wyniki(kierowca, czas_ms, tor)',["INSERT INTO wyniki (kierowca, czas_ms, tor) VALUES ('Dawid', 83500, 'Tor B');"],'Jawne nazwy kolumn pozwalają zrozumieć, która wartość trafia do którego pola.',
 ],['Pole przyjmuje czas powyżej zera','Dla czasu 0: kod wyjścia 1','Nowy wpis: Dawid, 83500, Tor B']),
 duo('grupy','Porównaj tory','Karty, agregacja i średni czas',[
  'Wpisz deklarację CSS, która daje 12px odstępu między kartami.','.karty { display: grid; ___ }',['gap: 12px;'],'gap działa na odstępy wewnątrz siatki kart.',
 ],[
  'Zapisz średnią jako double o nazwie srednia. Podziel suma przez ile i rzutuj suma na double przez static_cast.','int suma = 166000;\nint ile = 2;  // ile > 0',['double srednia = static_cast<double>(suma) / ile;'],'Rzutowanie zachowuje ułamkowy wynik w ogólnym przypadku.',
 ],[
  'Pokaż tor i średnią czas_ms pod aliasem srednia_ms. Grupuj po torze.','wyniki(kierowca, czas_ms, tor)',['SELECT tor, AVG(czas_ms) AS srednia_ms FROM wyniki GROUP BY tor;'],'GROUP BY daje jedną średnią na tor.',
 ],['Karty raportu odsunięte od siebie o 12 px','Tor A: średnio 83000 ms','Raport poniżej używa 3 bazowych wierszy: Tor A 83000 ms, Tor B 84200 ms']),
 duo('final','Pokaż gotowe podium','Podpis tabeli, strata lidera i trzy najlepsze czasy',[
  'Dodaj podpis tabeli „Podium” przez caption.','<table>___ … </table>',['<caption>Podium</caption>'],'caption nazywa całą tabelę, także dla użytkowników czytników ekranu.',
 ],[
  'Z wyniku wcześniejszych obliczeń wypisz stratę w sekundach, używając std::cout i 1000.0.','int strata_ms = 200;',['std::cout << strata_ms / 1000.0;'],'Wartość 200 ms odpowiada 0.2 s.',
 ],[
  'Pobierz kolumny kierowca i czas_ms z tabeli wyniki. Najszybszy pierwszy, najwyżej trzy wiersze.',null,['SELECT kierowca, czas_ms FROM wyniki ORDER BY czas_ms ASC LIMIT 3;','SELECT kierowca, czas_ms FROM wyniki ORDER BY czas_ms LIMIT 3;'],'LIMIT wybiera trzy pierwsze wiersze po posortowaniu.',
 ],['Podpis tabeli: Podium','Strata Ali do lidera: 0.2 s','Podium: Bartek 82900, Ala 83100, Celina 84200'])
 ]});
export {tracks};
