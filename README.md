# GPW Simulator

Polskojęzyczny prototyp edukacyjnego symulatora inwestowania w akcje GPW. Aplikacja używa React, Vite, JavaScript/JSX i HashRouter. Widoki demonstracyjne są oznaczone jako syntetyczne. Nie są to notowania GPW ani rekomendacje inwestycyjne; formularz zlecenia nie księguje operacji.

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

`supabase/schema.sql` tworzy podstawowe tabele, RLS, zakłada portfel przy rejestracji i udostępnia RPC `place_order` oraz `cancel_order`. Klient nie otrzymuje bezpośredniego prawa zapisu do portfeli, pozycji, zleceń, transakcji, świec i stanu gry. Plik nie jest kompletnym wdrożeniem produkcyjnym: `process_market_tick()` jest celowo zatrzymany, dopóki nie zostanie przygotowany i sprawdzony scenariusz danych oraz silnik realizacji. Nie ustawiaj `game_state.is_active=true` przed wdrożeniem procesora ticków i harmonogramu.

1. Utwórz projekt Supabase i uruchom `supabase/schema.sql` w SQL Editor.
2. Skonfiguruj Supabase Auth (e-mail/hasło) i polityki dostępu redirect URL.
3. Skopiuj `.env.example` do `.env.local` i ustaw `VITE_SUPABASE_URL` oraz `VITE_SUPABASE_ANON_KEY` (publishable/anon key). Klucz `service_role` nie może znaleźć się w aplikacji ani repozytorium. Auth korzysta z `signUp`, `signInWithPassword` i trwałej sesji Supabase; trigger bazy tworzy profil i portfel. Po zmianie pliku `.env.local` uruchom ponownie Vite.
4. Zaimportuj wyłącznie syntetyczny lub licencjonowany zbiór OHLCV do `market_candles`. Zatwierdź źródło, prawa do redystrybucji, kompletność świec, reguły SL/TP i testy silnika przed aktywacją gry.
5. Skonfiguruj zaufany scheduler (np. Supabase Cron, jeśli jest dostępny) do wywoływania ticka. Harmonogram nie może zależeć od otwartej przeglądarki.

## GitHub Pages

Workflow `.github/workflows/deploy.yml` publikuje `dist` z gałęzi `main`. Vite ustawia ścieżkę `/gpw-simulator/`, kiedy build działa w GitHub Actions. Dla repozytorium o innej nazwie dostosuj `base` w `vite.config.js`. Frontend jest statyczny; klucze serwisowe i zadania schedulerów pozostają po stronie backendu.

## Zasady danych i transakcji

Pierwsze wydanie obsługuje wyłącznie akcje rynku głównego GPW. Indeksy są informacyjne, ETF-y wyłączone, prowizja wynosi 0 zł, nie ma shortów ani akcji ułamkowych. Market ma być wykonywany na otwarciu następnej sesji. Limit Buy/Sell używa OHLC kolejnej świecy. Dla świecy dotykającej zarówno Stop Loss, jak i Take Profit, przyjmuje się konserwatywnie pierwszeństwo Stop Loss. Brak świecy oznacza brak nowej ceny. Wartości widoczne w obecnym demo są fikcyjnymi przykładami i nie implementują tych reguł.

## Otwarte blokery przed kompletnym MVP

- Projekt Supabase, konfiguracja Auth oraz anon key nie zostały dostarczone.
- Nie potwierdzono licencji i kompletności rzeczywistych danych GPW; seed danych nie może udawać prawdziwych notowań.
- Funkcja ticka, księgowanie transakcji, stop-loss/take-profit i snapshoty wymagają implementacji i weryfikacji przed aktywacją symulacji.
- Nie skonfigurowano trwałego schedulera dla pięciominutowego zegara.

## Checklist wymagań

- [x] React/Vite, JavaScript/JSX i HashRouter.
- [x] Widoki rynkowe, portfelowe, obserwowane, ranking i profil (UI demonstracyjne).
- [x] Dane testowe oznaczone jako syntetyczne.
- [x] Podstawowy schemat, RLS oraz RPC place/cancel przygotowane.
- [x] Formularze Auth, kontekst sesji i chronione trasy (wymagają konfiguracji projektu Supabase).
- [x] Osobne moduły odczytu rynku i RPC zleceń.
- [x] Prettier; `npm run format` formatuje `src`.
- [x] Moduły odczytu rynku i RPC dla zleceń.
- [ ] Procesor ticka transakcyjnie realizujący OHLCV i zlecenia.
- [ ] Legalny zestaw danych, scheduler i testy akceptacyjne.
- [ ] Wdrożenie i weryfikacja konfiguracji Supabase/GitHub Pages.
# GPWSim
