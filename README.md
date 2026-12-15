# portfolio-www
Portfolio projektowania stron WWW - Stanislaw Sitarski, 1TC, TM1

### Linki do motywów

Gotowy motyw można otworzyć parametrem `?motyw=forest` na portfolio albo w Studiu (parametr `lang=html` można zachować). Przycisk **Kopiuj link** w Marketplace kopiuje sam publiczny adres motywu, bez fragmentu adresu ani danych sesji. Otwarcie nie zmienia zapisanego wyboru. **Zastosuj motyw** zapisuje wybór tylko w danej przeglądarce.

Dla linku indywidualnego koduj tablicę UTF-8 JSON `[1, nazwa, tło, panel, akcent]` jako Base64URL bez `=`, poprzedź wynikiem z prefiksem `x-` i podaj jako wartość `motyw`. Kolory to wyłącznie `#RRGGBB`; nazwa do 44 znaków. Akcent oraz wspólne litery muszą mieć kontrast co najmniej 4.5:1 z tłem i panelem. Nie trzeba wdrażać nowych plików dla każdej palety. Karta indywidualnego motywu pojawia się po wejściu z linku i pozostaje, jeśli użytkownik wybierze „Zastosuj motyw”. Link nie jest hasłem ani kontrolą dostępu.

Motyw z tłem używa wariantu `[2, nazwa, tło, panel, akcent, identyfikatorTła]`. Identyfikator musi wskazywać zatwierdzoną grafikę w kodzie; dowolne adresy URL są odrzucane. Warianty ze zdjęciem używają tylko ciemnej palety i nie są wyświetlane osobom bez linku.
