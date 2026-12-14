import { useMemo, useState } from "react";
import { RefreshCw, Search, ShieldCheck, Star } from "lucide-react";
import { spark } from "../data";
import {
  Banner,
  Chart,
  Heading,
  Section,
  CryptoName,
  fmt,
  pln,
} from "../components/ui.jsx";

const sorters = {
  ticker: (a, b) => a.ticker.localeCompare(b.ticker),
  priceHigh: (a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity),
  priceLow: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
  change: (a, b) => (b.change ?? -Infinity) - (a.change ?? -Infinity),
};

export function Market({
  rows,
  query,
  setQuery,
  go,
  watch,
  toggle,
  loading,
  error,
  connected,
  sessionDate,
  onSync,
  syncing,
}) {
  const [sort, setSort] = useState("ticker");
  const sortedRows = useMemo(
    () => [...rows].sort(sorters[sort] || sorters.ticker),
    [rows, sort],
  );

  return (
    <>
      <Heading
        over="RYNEK KRYPTOWALUT"
        title="Rynek"
        desc="Odkrywaj kryptowaluty i śledź notowania w symulacji."
        actions={
          connected && (
            <button className="btn quiet" onClick={onSync} disabled={syncing}>
              <RefreshCw size={14} className={syncing ? "spin" : ""} />
              {syncing ? "Pobieranie danych…" : "Pobierz dane CoinGecko"}
            </button>
          )
        }
      />
      <Banner
        title={connected ? "Notowania z symulatora" : "Notowania testowe"}
        text={
          connected
            ? `Sesja ${sessionDate || "nieustalona"} · dane z Supabase`
            : "Dane syntetyczne · wyłącznie do demonstracji"
        }
      />
      <div className="toolbar">
        <div>
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Szukaj kryptowaluty lub symbolu..."
          />
        </div>
        <label className="market-sort">
          Sortuj
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="ticker">Symbol A–Z</option>
            <option value="priceHigh">Cena: malejąco</option>
            <option value="priceLow">Cena: rosnąco</option>
            <option value="change">Zmiana: największa</option>
          </select>
        </label>
      </div>
      <Section title="Kryptowaluty" cls="markettable">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>KRYPTOWALUTA</th>
                <th>CENA</th>
                <th>ZMIANA DZIENNA</th>
                <th>WYKRES</th>
                <th>WOLUMEN</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {!loading &&
                !error &&
                sortedRows.map((crypto) => (
                  <tr key={crypto.ticker} onClick={() => go(crypto)}>
                    <td>
                      <CryptoName s={crypto} />
                    </td>
                    <td>{crypto.price == null ? "—" : pln(crypto.price)}</td>
                    <td>
                      <span
                        className={
                          "pill " + (crypto.change >= 0 ? "pup" : "pdown")
                        }
                      >
                        {crypto.change == null
                          ? "—"
                          : `${crypto.change >= 0 ? "↗" : "↘"} ${crypto.change > 0 ? "+" : ""}${fmt(crypto.change)}%`}
                      </span>
                    </td>
                    <td className="spark">
                      <Chart
                        data={crypto.id ? crypto.history : spark(crypto.seed)}
                        color={crypto.change < 0 ? "#c43f45" : "#17835e"}
                        height={40}
                        tip={false}
                      />
                    </td>
                    <td className="muted">{crypto.volume || "—"}</td>
                    <td>
                      <button
                        className="star"
                        aria-label={
                          watch.includes(crypto.ticker)
                            ? "Usuń z obserwowanych"
                            : "Dodaj do obserwowanych"
                        }
                        onClick={(event) => {
                          event.stopPropagation();
                          toggle(crypto.ticker);
                        }}
                      >
                        <Star
                          size={16}
                          fill={
                            watch.includes(crypto.ticker)
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {loading && <div className="empty">Ładowanie notowań…</div>}
          {error && (
            <div className="empty">
              <b>Nie udało się pobrać notowań</b>
              <span>{error}</span>
            </div>
          )}
          {!loading && !error && !sortedRows.length && (
            <div className="empty">
              <Search />
              <b>
                {query ? "Nie znaleziono kryptowalut" : "Brak świec w bazie"}
              </b>
              <span>
                {query
                  ? "Spróbuj zmienić wyszukiwaną frazę."
                  : "Dodaj instrumenty i świece OHLCV do Supabase."}
              </span>
            </div>
          )}
        </div>
        <div className="tablefoot">
          Wyświetlono {sortedRows.length} kryptowalut
        </div>
      </Section>
      <div className="disclaimer">
        <ShieldCheck size={15} /> Świece agregowane z godzinowych próbek
        CoinGecko; transakcje wykonuje symulator.{" "}
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noreferrer"
        >
          Data provided by CoinGecko
        </a>
        .
      </div>
    </>
  );
}
