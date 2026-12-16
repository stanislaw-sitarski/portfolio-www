# Studio backend

Publiczne podglądanie i edycja HTML/CSS, import, eksport oraz szkice w pamięci
przeglądarki nie wymagają logowania. Worker nie ufa widoczności przycisków:
sprawdza uprawnienia każdej operacji prywatnej po stronie serwera.

| Konto | Edytor i eksport | Qwen AI | Publikowanie, statystyki, most MCP/ChatGPT |
| --- | --- | --- | --- |
| Bez logowania / niezaakceptowane | Tak | Nie | Nie |
| Zaakceptowany użytkownik GitHub | Tak | Tak | Nie |
| Właściciel | Tak | Tak | Tak; publikowanie wymaga osobnego połączenia z GitHubem |

Właściciel otwiera **Zarządzaj dostępem**, wpisuje aktualny login GitHuba i
akceptuje konto. Worker sprawdza konto w GitHub API i zapisuje jego stały
identyfikator w istniejącym Cloudflare KV (`SESSIONS`). Na liście można cofnąć
dostęp także aktywnym sesjom; propagacja Cloudflare KV może chwilę potrwać.
Zaakceptowane osoby logują się na własne konta. Zwykłe logowanie nie prosi o
`public_repo` i nie przechowuje tokenu członka. Prywatna kolejka MCP i statystyki
pozostają oddzielone od AI użytkowników.

### Moja prywatna historia Qwena

Zapis rozmów jest domyślnie wyłączony. Własną historię może włączyć konto
GitHub z dostępem do Qwena albo nazwany profil z zaproszeniem i dostępem do
Qwena. Konto GitHub odczytuje własną historię również po zalogowaniu na
innym urządzeniu; jednorazowe zaproszenie nie przenosi sesji na inne urządzenie.
Historia jest oddzielona według uwierzytelnionego profilu. Studio nie ma
panelu właściciela pokazującego rozmowy innych osób.

Zachowujemy do 60 ostatnich par pytanie–odpowiedź nie dłużej niż 30 dni.
Nie kopiujemy do historii osobno dołączonego kodu ani danych planszy.
Zapisane rozmowy nie trafiają automatycznie do kontekstu nowego pytania.
„Usuń historię” usuwa zapis ze wszystkich trybów, pozostawiając zapis nowych
odpowiedzi włączony. „Wyłącz i usuń historię” usuwa zapis i wyłącza kolejne zapisy.
Starsza lista poleceń właściciela działa niezależnie.

### Konfiguracja wdrożenia

Worker `portfolio-www` korzysta z istniejącego `wrangler.jsonc`. Potrzebuje KV
jako `SESSIONS`, Workers AI jako `AI` oraz istniejącego GitHub OAuth App
(`GITHUB_CLIENT_ID` i `GITHUB_CLIENT_SECRET` w Cloudflare). Authorization
callback URL to adres Workera + `/auth/callback`. Nie zapisuj sekretów w Git.
Właściciel klika **Połącz publikowanie na GitHubie** tylko jeśli chce publikować
nowe pliki w `studio-projects/`; dopiero wtedy OAuth prosi o `public_repo`.
Publikacja istniejących plików pozostaje zablokowana.

Test backendu bez wywoływania GitHuba lub płatnego AI:
`node --test studio-backend/access.test.mjs`.

## Studio C++

`/studio/cpp.html` to publiczny generator C++17. Marketplace zawiera wbudowane moduły i zestawy; moduły można łączyć, parametryzować i przestawiać. Szkice oraz własne szablony są lokalne. Kompilację wykonuje Judge0 po kliknięciu przycisku i wysłaniu kodu oraz wejścia. Gdy usługa zewnętrzna nie odpowiada, eksport do `.cpp` nadal działa. Qwen korzysta z istniejącego `POST /api/ai` z `language: "cpp"` i tej samej listy zaakceptowanych kont. Zmiany AI wymagają zastosowania przez użytkownika.

Testy: `node --test studio-backend/access.test.mjs studio/cpp.test.mjs` (do testów kompilacji potrzebny `g++`).

## Zaufani członkowie oraz „Na lekcję”

- `/studio/` zaczyna się od wyboru HTML/C++; `?lang=html` wchodzi bezpośrednio do HTML, a `/studio/cpp.html` do C++. Wbudowane edytory lekcji zachowują tryby `?lesson=code` i `?lesson=visual`.
- W „Zarządzaj dostępem” właściciel może zatwierdzić login jak wcześniej albo wystawić link ważny 48 godzin. Link przypisany jest do zweryfikowanego ID GitHub wskazanego konta, zużywa się atomowo po poprawnym logowaniu i nie daje dostępu właściciela, publikacji ani statystyk. Link nie jest wysyłany automatycznie.
- „Na lekcję” zachowuje lokalną kopię postępu i szkicu, a synchronizację włącza dopiero parowanie. Kod jest jednorazowy i ważny 10 minut. Synchronizowane są zaliczenia, początek kursu i pozycja w lekcji; wpisane odpowiedzi pozostają lokalne. Zapisy na serwerze wygasają po 180 dniach bez aktywności. Nie ma adresów MAC ani weryfikacji e-mail.
- W zwykłym profilu limit to dwa połączone urządzenia. `/studio/#wlasciciel` pokazuje właścicielowi kod i wyłącznie jego własne urządzenia, bez limitu oraz z możliwością odłączania. Sam link lub kod nie zastępuje logowania do funkcji właściciela.
- Wdrożenie wymaga migracji SQLite Durable Object `course-progress-v1`, zadeklarowanej w `wrangler.jsonc`. Do testów: `node --test studio-backend/course-progress.test.mjs studio-backend/access.test.mjs` (Node z `node:sqlite`).

## Wspólny licznik Studio i prywatna historia

`GET /api/studio-usage` pokazuje zagregowane dane HTML i C++ wyłącznie sesjom z dostępem do Qwen. Tokeny to raportowana suma wejścia i wyjścia; Neurons to szacunek na podstawie [stawek modeli Cloudflare](https://developers.cloudflare.com/workers-ai/platform/pricing/). Licznik nie ujawnia umów, kluczy, globalnych statystyk konta Cloudflare ani danych użytkowników. Zapytania bez raportu tokenów są liczone osobno. Statystyki obejmują zapytania od włączenia tego licznika. Globalny licznik `/api/ai-usage` nadal jest tylko dla właściciela.

`/api/studio-ai-history` jest dostępne wyłącznie dla zweryfikowanego konta właściciela. Zapisuje do 25 jego poleceń i krótkich opisów odpowiedzi przez maksymalnie 30 dni. Nie zapisuje osobnej kopii zawartości edytora i nie zapisuje promptów kont zaufanych. Wczytanie starego polecenia do pola wymaga jego ręcznego wysłania. Licznik i historia korzystają z odrębnej instancji obecnego SQLite Durable Object.
