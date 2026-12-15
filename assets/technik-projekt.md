# Projekt: szkolna tabela wyników wyścigu

Zrób trzy pliki: `podium.html`, `wyniki.cpp` i `wyniki.sql`. To ćwiczenie pokazuje podział pracy: SQL wybiera dane, C++ liczy wyniki, HTML/CSS je wyświetla. Aplikacje nie wymieniają danych automatycznie. Użyj tych samych danych ręcznie w każdym pliku.

## Dane do ćwiczenia

| Kierowca | Okrążenie (ms) | Tor |
|---|---:|---|
| Ala | 83100 | Tor A |
| Bartek | 82900 | Tor A |
| Celina | 84200 | Tor B |

## Osiem etapów
1. Pokaż tytuł „Wyniki”, zadeklaruj czas jako liczbę całkowitą i odczytaj kolumnę czasu.
2. Przelicz milisekundy na sekundy, dopisz jednostkę i znajdź czasy krótsze niż 84000 ms.
3. Zbuduj nagłówek tabeli, posortuj wektor i kwerendę według czasu.
4. Dodaj kolumnę „Strata do lidera”. Przy czasie 83100 ms strata wyniesie 200 ms.
5. Dodaj etykietę pola „Tor” i przećwicz filtrowanie na „Tor A”.
6. Dodaj kontrolę czasu dodatniego. W próbnej bazie wpisz czwarty wynik. Do etapów 7–8 wróć do trzech bazowych wierszy.
7. Dodaj karty z raportem i oblicz średnią osobno dla każdego toru.
8. Wyświetl podium: Bartek, Ala, Celina. Dodaj podpis tabeli i sprawdź układ na wąskim ekranie oraz klawiaturą.

W edytorze SQL otwartym w lekcji przykładowe dane są tymczasowe. Nie służy on do zapisywania własnej bazy.
