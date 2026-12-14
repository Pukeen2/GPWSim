# Crypto Simulator

Polskojęzyczny, edukacyjny symulator handlu kryptowalutami. Aplikacja używa React, Vite, JavaScript/JSX i HashRouter. Wirtualne saldo nie ma wartości pieniężnej. Tryb demo i przykładowy scenariusz są syntetyczne; aplikacja nie wykonuje prawdziwych transakcji ani nie udziela porad inwestycyjnych.

## Lokalnie

Wymagany Node.js 20 lub nowszy.

```sh
npm ci
npm run dev
```

`npm run build` buduje frontend, a `npm run preview` uruchamia podgląd builda. `npm run format` formatuje kod źródłowy.

## Funkcje etapu 1

- Logowanie i rejestracja e-mail/hasło przez Supabase Auth oraz chronione widoki.
- Rynek ośmiu kryptowalut, wyszukiwanie, sortowanie, obserwowana lista i wykresy.
- Portfel z gotówką, zarezerwowanymi środkami, wyceną pozycji i wynikiem.
- Zlecenia market, limit, stop loss i take profit; ilość kryptowaluty może być ułamkowa do 8 miejsc po przecinku.
- Historia zleceń i transakcji, ranking, ustawienia profilu i ukrywanie wyniku z rankingu.
- RLS i RPC w Supabase. Zlecenie jest księgowane przez silnik po kolejnej świecy scenariusza.
- Interfejs pozostaje w jasnym motywie i ma górną nawigację.

Rynek można zasilić historią CoinGecko. Funkcja serwerowa pobiera godzinowe próbki dla 40 dni i agreguje je do dziennych świec używanych przez symulator. Agregacja nie jest natywnym OHLC CoinGecko. Ręczna synchronizacja jest ograniczona do raz na 6 godzin i wymaga zatrzymanej symulacji.

## Supabase

Nie uruchamiaj ponownie `schema.sql` na istniejącym projekcie. Pliki w repozytorium nie zmieniają zdalnej bazy automatycznie.

### Istniejąca baza projektu

1. Jeśli nie uruchamiałeś jeszcze migracji profilu, najpierw uruchom `supabase/migrations/20261214_profile_controls.sql`. Następnie uruchom `supabase/migrations/20261214_crypto_domain.sql`. Ta druga zmienia katalog demo na BTC, ETH, SOL, XRP, BNB, DOGE, ADA i DOT, zmienia ilości pozycji/zleceń/transakcji na `numeric(24,8)` i dodaje obsługę poziomów Stop Loss/Take Profit oraz porównania portfela od poprzedniego logowania. Zachowuje konta, saldo i historię.
2. Zaktualizuj aplikację do tego commita i uruchom ją z dotychczasową konfiguracją `.env.local`.
3. Uruchom `supabase/seed/synthetic_demo.sql`, aby zastąpić stare świece świecami demo krypto, a następnie aktywuj scenariusz poleceniem `select public.activate_scenario('synthetic-demo');`. Seed resetuje zegar i anuluje oczekujące zlecenia; zachowuje konta, saldo, pozycje i historię wykonanych transakcji.

### Świeży projekt

1. Uruchom kolejno `supabase/schema.sql`, migracje `20261211_simulation_engine.sql`, `20261213_leaderboard.sql`, `20261213_authenticated_table_grants.sql`, `20261214_profile_controls.sql` oraz `20261214_crypto_domain.sql`.
2. Skonfiguruj Supabase Auth dla e-maila i hasła.
3. Skopiuj `.env.example` do `.env.local`, ustaw `VITE_SUPABASE_URL` i klucz publishable/anon, po czym uruchom ponownie Vite.
4. W development uruchom `supabase/seed/synthetic_demo.sql` i aktywuj scenariusz SQL-em podanym wyżej.
5. Włącz rozszerzenie `pg_cron` i uruchom `supabase/schedule_tick.sql`. Tick sprawdza termin co minutę, a scenariusz przesuwa się co pięć minut.

Nigdy nie umieszczaj klucza `service_role` w frontendzie ani w repozytorium. Harmonogram bazy wymaga zaufanego połączenia z uprawnieniami serwisowymi.

### CoinGecko

1. W Edge Functions → Secrets dodaj `COINGECKO_DEMO_API_KEY` (wspólna synchronizacja używa go po stronie serwera).
2. W WSL przejdź do katalogu repozytorium, zaloguj Supabase CLI i połącz projekt: `npx supabase login`, następnie `npx supabase link --project-ref TWOJ_PROJECT_REF`.
3. Wdróż funkcję: `npx supabase functions deploy coingecko-sync`.
4. Zatrzymaj symulację w SQL Editor: `update public.game_state set is_active=false,next_tick_at=null where id=true;`.
5. Zaloguj się do aplikacji i wybierz Rynek → **Pobierz dane CoinGecko**. Rynek zapisze świece do bieżącego scenariusza, po czym można go ponownie aktywować.

Funkcja pobiera osiem kryptowalut w PLN (osiem zapytań API na synchronizację). Godzinowe próbki są grupowane według daty UTC; wolumen to ostatni dostępny 24-godzinny wolumen z danego dnia. Funkcja wymaga zalogowanego użytkownika, blokuje synchronizację podczas aktywnej symulacji i stosuje sześciogodzinny odstęp.

## GitHub Pages

Workflow `.github/workflows/deploy.yml` buduje i publikuje stronę po pushu na `main`.

1. Dodaj w ustawieniach repozytorium Actions variable `VITE_SUPABASE_URL` i Actions secret `VITE_SUPABASE_ANON_KEY`.
2. W Settings → Pages wybierz publikowanie przez **GitHub Actions**.
3. W Supabase → Authentication → URL Configuration ustaw adres strony jako Site URL oraz dodaj go do Redirect URLs.
4. Wypchnij zmianę na `main` i sprawdź wynik workflow w zakładce Actions.

GitHub Pages hostuje tylko statyczny frontend. Konta, baza i silnik ticków działają w Supabase. Klucz dostawcy danych CoinGecko powinien pozostać po stronie zaufanego backendu, gdy etap 2 będzie realizowany.

## Zasady symulacji

- Aplikacja obsługuje kryptowaluty, bez shortów, prowizji i prawdziwego obrotu.
- Ilość zlecenia jest dodatnia i ma maksymalnie 8 miejsc po przecinku.
- Cenę zlecenia i wycenę portfela podaje się w PLN.
- Scenariusz syntetyczny działa przez całą dobę; nie odpowiada notowaniom żadnej giełdy.
- Gdy świeca dotyka jednocześnie Stop Loss i Take Profit, silnik rozpatruje Stop Loss jako pierwszy.

## Stan etapów

- [x] Etap 1: funkcje aplikacji i model kryptowalut poza zewnętrznymi danymi rynkowymi.
- [ ] Etap 2: wdrożenie funkcji CoinGecko i synchronizacja w projekcie Supabase.
- [ ] Etap 3: wdrożenie GitHub Pages oraz sprawdzenie konfiguracji Supabase/Auth dla publicznego adresu.

Uruchomienie migracji i seeda w zdalnym projekcie Supabase, konfiguracja sekretów GitHub oraz test logowania na wdrożonej stronie wymagają działań na kontach właściciela projektu.
