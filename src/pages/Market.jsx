import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  Clock3,
  Compass,
  CreditCard,
  Eye,
  FileClock,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { spark, stocks } from "../data";
import {
  Banner,
  Btn,
  Chart,
  Heading,
  Section,
  Stat,
  StockName,
  fmt,
  locationHash,
  pln,
} from "../components/ui.jsx";

export function Market({
  rows,
  query,
  setQuery,
  go,
  watch,
  toggle,
  order,
  loading,
  error,
  connected,
  sessionDate,
}) {
  return (
    <>
      <Heading
        over="GŁÓWNY RYNEK GPW"
        title="Rynek"
        desc="Odkrywaj spółki i śledź notowania w symulacji."
        actions={
          <Btn onClick={order}>
            <Plus size={16} /> Nowe zlecenie
          </Btn>
        }
      />
      <Banner
        title={connected ? "Notowania z symulatora" : "Notowania testowe"}
        text={
          connected
            ? `Sesja ${sessionDate || "nieustalona"} · dane z Supabase`
            : "Dane syntetyczne · Data symulacji: 24 marca 2025"
        }
      />
      <div className="toolbar">
        <div>
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Szukaj spółki lub symbolu..."
          />
          <kbd>⌘ K</kbd>
        </div>
        <button>
          Wszystkie sektory <ChevronDown size={15} />
        </button>
        <button>
          Sortuj: popularne <ChevronDown size={15} />
        </button>
      </div>
      <Section title="Spółki GPW" cls="markettable">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SPÓŁKA</th>
                <th>CENA</th>
                <th>ZMIANA DZIENNA</th>
                <th>WYKRES (1M)</th>
                <th>WOLUMEN</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {!loading &&
                !error &&
                rows.map((s) => (
                  <tr key={s.ticker} onClick={() => go(s)}>
                    <td>
                      <StockName s={s} />
                    </td>
                    <td>{pln(s.price)}</td>
                    <td>
                      <span
                        className={"pill " + (s.change >= 0 ? "pup" : "pdown")}
                      >
                        {s.change == null
                          ? "—"
                          : `${s.change >= 0 ? "↗" : "↘"} ${s.change > 0 ? "+" : ""}${fmt(s.change)}%`}
                      </span>
                    </td>
                    <td className="spark">
                      <Chart
                        data={s.id ? s.history : spark(s.seed)}
                        color={s.change < 0 ? "#ef7780" : "#80e5bc"}
                        height={40}
                        tip={false}
                      />
                    </td>
                    <td className="muted">{s.volume}</td>
                    <td>
                      <button
                        className="star"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(s.ticker);
                        }}
                      >
                        <Star
                          size={16}
                          fill={
                            watch.includes(s.ticker) ? "currentColor" : "none"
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
          {!loading && !error && !rows.length && (
            <div className="empty">
              <Search />
              <b>
                {query
                  ? "Nie znaleziono spółek"
                  : connected
                    ? "Brak świec w bazie"
                    : "Brak spółek"}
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
          Wyświetlono {rows.length} spółek{" "}
          <button>
            Następna <ChevronRight size={14} />
          </button>
        </div>
      </Section>
      <div className="disclaimer">
        <ShieldCheck size={15} /> Wskaźniki giełdowe są informacyjne i nie można
        nimi handlować.
      </div>
    </>
  );
}
