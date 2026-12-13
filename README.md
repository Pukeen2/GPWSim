# GPW Simulator

Polskojęzyczny edukacyjny symulator inwestowania. Aplikacja używa React, Vite, JavaScript/JSX i HashRouter. Tryb demo i fixture scenario są jawnie syntetyczne; nie są to notowania GPW ani rekomendacje inwestycyjne.

## Uruchomienie lokalne

Wymagany Node.js 20 lub nowszy.

```sh
npm ci
npm run dev
```

Zbudowanie statycznego frontendu: `npm run build`. Podgląd: `npm run preview`.
Formatowanie całego kodu źródłowego: `npm run format`.

## Zakres prototypu

Gotowe widoki: dashboard, lista spółek z wyszukiwaniem, szczegóły instrumentu, portfolio, zlecenia, lista obserwowanych, ranking, profil oraz logowanie i rejestracja. Interfejs jest jasny, responsywny, z nawigacją górną. Dane w `src/data.js` są statycznymi danymi demonstracyjnymi. Bez konfiguracji Supabase aplikacja pozostaje w otwartym trybie demo. Po dodaniu kluczy formularze Auth korzystają z Supabase; strony aplikacji są chronione sesją.

## Supabase

`supabase/schema.sql` tworzy podstawowe tabele/RLS/Auth. Dla projektu, który ma już uruchomiony bazowy schemat, zastosuj migrację `supabase/migrations/20261211_simulation_engine.sql`. Zawiera rezerwacje kupna/sprzedaży, atomowe RPC zleceń, realizację OHLC, konserwatywny priorytet Stop Loss, historię transakcji, snapshoty, idempotentne blokowanie ticka i nadrabianie zaległych sesji.

1. Utwórz projekt Supabase i uruchom `supabase/schema.sql` w SQL Editor.
2. Uruchom `supabase/migrations/20261211_simulation_engine.sql`, aby zastąpić placeholdery działającym procesorem i RPC.
3. Skonfiguruj Supabase Auth (e-mail/hasło) i polityki dostępu redirect URL.
4. Skopiuj `.env.example` do `.env.local` i ustaw `VITE_SUPABASE_URL` oraz `VITE_SUPABASE_ANON_KEY` (publishable/anon key). Klucz `service_role` nie może znaleźć się w aplikacji ani repozytorium. Auth korzysta z `signUp`, `signInWithPassword` i trwałej sesji Supabase; trigger bazy tworzy profil i portfel. Po zmianie pliku `.env.local` uruchom ponownie Vite.
5. W development możesz uruchomić `supabase/seed/synthetic_demo.sql`. Seed tworzy 40 dni roboczych syntetycznych świec i instrumenty z nazwami `DEMO`; to nie są notowania GPW. Rzeczywiste świece wgrywaj dopiero po potwierdzeniu źródła i licencji.
6. Włącz `pg_cron` w Dashboard → Integrations → Cron (albo Database → Extensions), a następnie uruchom `supabase/schedule_tick.sql`. Zadanie sprawdza termin co minutę; sama funkcja przesuwa wspólny zegar dopiero po upływie pięciu minut.
7. Gdy seed jest załadowany, uruchom z SQL Editor `select public.activate_scenario('synthetic-demo');`. To startuje zegar za pięć minut. Stop: `update public.game_state set is_active=false,next_tick_at=null where id=true;`.

## GitHub Pages

Workflow `.github/workflows/deploy.yml` publikuje `dist` z gałęzi `main`. Vite ustawia ścieżkę `/gpw-simulator/`, kiedy build działa w GitHub Actions. Dla repozytorium o innej nazwie dostosuj `base` w `vite.config.js`. Frontend jest statyczny; klucze serwisowe i zadania schedulerów pozostają po stronie backendu.

## Zasady danych i transakcji

Pierwsze wydanie obsługuje wyłącznie akcje, bez ETF-ów, shortów, prowizji i akcji ułamkowych. Market wykonuje się na otwarciu kolejnej sesji. Limit/Stop Loss/Take Profit używa reguł OHLC z migracji silnika. Gdy Stop Loss i Take Profit zostaną dotknięte w tej samej świecy, Stop Loss jest przetwarzany jako pierwszy. Brak świecy pozostawia zlecenie bez realizacji, a wycena portfolio używa ostatniej znanej ceny.

## Otwarte blokery przed kompletnym MVP

- Projekt Supabase, konfiguracja Auth oraz anon key nie zostały dostarczone.
- Nie potwierdzono licencji i kompletności rzeczywistych danych GPW; seed danych nie może udawać prawdziwych notowań.
- Migrację, seed i Cron trzeba uruchomić w projekcie Supabase; pliki lokalne same nie zmieniają zdalnej bazy.
- Syntetyczny scenariusz służy wyłącznie developmentowi. Rzeczywiste dane GPW wymagają potwierdzonego źródła i licencji.
- Silnik SQL wymaga wykonania w docelowym Postgresie i testów akceptacyjnych przed użyciem przez wielu uczestników.

## Checklist wymagań

- [x] React/Vite, JavaScript/JSX i HashRouter.
- [x] Widoki rynkowe, portfelowe, obserwowane, ranking i profil (UI demonstracyjne).
- [x] Dane testowe oznaczone jako syntetyczne.
- [x] Podstawowy schemat, RLS oraz RPC place/cancel przygotowane.
- [x] Formularze Auth, kontekst sesji i chronione trasy (wymagają konfiguracji projektu Supabase).
- [x] Osobne moduły odczytu rynku i RPC zleceń.
- [x] Prettier; `npm run format` formatuje `src`.
- [x] Moduły odczytu rynku i RPC dla zleceń.
- [x] Procesor ticka transakcyjnie realizujący OHLCV, rezerwacje i zlecenia.
- [x] Jawnie syntetyczny development seed i konfiguracja Supabase Cron.
- [ ] Legalny zbiór danych GPW i testy akceptacyjne na wdrożonym projekcie.
- [ ] Wdrożenie i weryfikacja konfiguracji Supabase/GitHub Pages.
