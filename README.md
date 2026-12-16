# portfolio-www
Portfolio projektowania stron WWW - Stanislaw Sitarski, 1TC, TM1

### Linki do motywów

Marketplace i podglądy motywów są dostępne tylko właścicielowi i zatwierdzonym kontom Studio. Gość zachowuje domyślny wygląd portfolio i obu edytorów. Gotowy motyw można otworzyć parametrem `?motyw=forest`; sam link nie przyznaje dostępu ani nie zmienia zapisanego wyboru. **Zastosuj motyw** zapisuje wybór na połączonym koncie.

Dla linku indywidualnego koduj tablicę UTF-8 JSON `[1, nazwa, tło, panel, akcent]` jako Base64URL bez `=`, poprzedź wynikiem z prefiksem `x-` i podaj jako wartość `motyw`. Kolory to wyłącznie `#RRGGBB`; nazwa do 44 znaków. Akcent oraz wspólne litery muszą mieć kontrast co najmniej 4.5:1 z tłem i panelem. Nie trzeba wdrażać nowych plików dla każdej palety. Osoba zaufana może wyświetlić kartę z linku. Zapis indywidualnego motywu wymaga wcześniejszego przypisania go do tego konta przez właściciela.

Motyw z tłem używa wariantu `[2, nazwa, tło, panel, akcent, identyfikatorTła]`. Identyfikator musi wskazywać zatwierdzoną grafikę w kodzie; dowolne adresy URL są odrzucane. Warianty ze zdjęciem używają tylko ciemnej palety i wymagają przypisania do konta albo linku do podglądu.

**Motywy przypisane do konta:** właściciel w Studiu otwiera **Ustawienia konta → Zarządzanie dostępem → Motywy indywidualne**, wybiera zaakceptowaną osobę i wkleja pełny link do indywidualnego motywu. Zalogowany odbiorca zobaczy go w Marketplace HTML i C++. Na portfolio przypisany motyw będzie dostępny w tej samej przeglądarce po sparowaniu z profilem Studio w „Na lekcję”, albo po wybraniu **Połącz konto GitHub** w stopce portfolio. Zapisany na koncie wybór dotyczy obu miejsc i jest widoczny po odświeżeniu lub ponownym przejściu do karty. Wyświetlenie linku to tylko podgląd; motywu przypisanego innej osobie nie da się zapisać jako własnego motywu na koncie. Dane dostępowe z portfolio dają dostęp wyłącznie do wyglądu, nie do AI, publikowania, ani postępów.


### Prywatny warsztat w Studiu

W Studiu HTML/CSS i C++ przycisk **Prywatny warsztat** pojawia się po zweryfikowaniu konta zaufanego przez Workera. Ręcznie zapisane wersje kodu i fragmenty można odczytać na innym urządzeniu po zalogowaniu tym samym kontem GitHub; treści nie są publikowane w repozytorium i nie są współdzielone z innymi kontami. Zapis wersji obejmuje nazwę pliku i kod (nie wejście konsoli ani bloki generatora). Limit to 24 zapisy i 480 KiB łącznie na konto; wersja do 64 KiB, fragment do 16 KiB. Nie umieszczaj w zapisach haseł ani kluczy.

**Przegląd przed oddaniem** to lokalna lista kontrolna HTML/CSS i C++. Bez kompilacji, bez uruchamiania kodu i bez przesyłania treści do zewnętrznych usług. Szkice lokalne i publiczne edytory pozostają bez zmian.

Katalog właściciela zawiera dodatkową ciemną serię Blueprint i motywy nocne. Pozycje `owner-*` zwraca i zapisuje tylko zweryfikowany profil właściciela. Nie mają linku do udostępniania. Wzory lotnicze i pozostałe są dekoracją, nie dokumentacją techniczną.

W Studio można porównać zapisaną wersję z bieżącą przed przywróceniem. Porównanie jest lokalnym podglądem tekstowym; nie uruchamia kodu ani nie zmienia edytora.
