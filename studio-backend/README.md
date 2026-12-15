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
