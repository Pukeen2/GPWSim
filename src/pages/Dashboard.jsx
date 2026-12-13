import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Clock3,
  CreditCard,
  Plus,
  Wallet,
} from "lucide-react";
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

export function Dashboard({
  go,
  watch,
  toggle,
  notify,
  data,
  rows,
  portfolio,
  history,
  game,
  configured,
  loading,
  period,
  setPeriod,
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const demo = !configured;
  const cash = portfolio?.cash ?? (demo ? 42176.8 : null);
  const value = portfolio?.value ?? (demo ? 108432.6 : null);
  const positions = portfolio?.positions ?? [];
  const valueHistory = history?.length ? history : demo ? data : [];
  const latestSnapshot = history?.at(-1);
  const previousSnapshot = history?.at(-2);
  const dailyChange =
    latestSnapshot && previousSnapshot
      ? latestSnapshot.v - previousSnapshot.v
      : null;
  const changePercent =
    latestSnapshot && previousSnapshot && previousSnapshot.v
      ? (dailyChange / previousSnapshot.v) * 100
      : null;
  const nextTick = game?.next_tick_at ? Date.parse(game.next_tick_at) : null;
  const remaining = nextTick
    ? Math.max(0, Math.ceil((nextTick - now) / 1000))
    : null;
  const sessionDate = game?.current_session_date;
  const watchedRows = rows
    .filter((stock) => watch.includes(stock.ticker))
    .slice(0, 4);

  return (
    <>
      <Heading
        over={
          sessionDate
            ? `SESJA ${game.current_session_index} · ${sessionDate}`
            : "SYMULACJA INWESTYCYJNA"
        }
        title="Przegląd portfela"
        desc="Stan konta, pozycje i wspólny zegar symulacji."
        actions={
          <>
            <Btn
              quiet
              onClick={() =>
                notify("Raport będzie dostępny w kolejnym etapie.")
              }
            >
              Pobierz raport
            </Btn>
            <Btn onClick={() => locationHash("/market")}>
              <Plus size={16} /> Nowe zlecenie
            </Btn>
          </>
        }
      />
      <Banner
        title={
          demo
            ? "Tryb demonstracyjny"
            : game?.is_active
              ? "Symulacja aktywna"
              : "Symulacja oczekuje na start"
        }
        text={
          demo
            ? "Liczby w tym widoku są przykładowe. Zlecenia nie są księgowane."
            : `Scenariusz: ${game?.scenario_id || "—"} · dane syntetyczne do nauki`
        }
      />
      <div className="stats">
        <Stat
          label="Wartość portfela"
          value={value == null ? "—" : pln(value)}
          change={
            changePercent == null
              ? undefined
              : `${changePercent >= 0 ? "+" : ""}${fmt(changePercent)}%`
          }
          sub="gotówka i wycena pozycji"
          Icon={Wallet}
        />
        <Stat
          label="Dostępna gotówka"
          value={cash == null ? "—" : pln(cash)}
          sub="saldo po zaksięgowanych transakcjach"
          Icon={CreditCard}
        />
        <Stat
          label="Wartość pozycji"
          value={value == null || cash == null ? "—" : pln(value - cash)}
          sub={`${positions.length} otwartych pozycji`}
          Icon={BriefcaseBusiness}
        />
        <Stat
          label="Wynik od startu"
          value={
            value == null
              ? "—"
              : pln(value - (portfolio?.initialCash ?? 100000))
          }
          change={portfolio ? `${fmt(portfolio.roi)}%` : undefined}
          sub="wirtualny kapitał początkowy: 100 000 zł"
          Icon={ChartNoAxesCombined}
        />
      </div>
      <div className="dashgrid">
        <section className="panel chartpanel">
          <div className="charthead">
            <div>
              <label>WARTOŚĆ PORTFELA</label>
              <h2>{pln(value)}</h2>
              <p className="gain">
                {dailyChange == null ? (
                  "Brak zamkniętych sesji do porównania"
                ) : (
                  <b>
                    <ArrowUpRight size={14} /> {dailyChange >= 0 ? "+" : ""}
                    {pln(dailyChange)} od poprzedniej sesji
                  </b>
                )}
              </p>
            </div>
            <div className="period">
              {["1T", "1M", "3M", "1R", "MAX"].map((item) => (
                <button
                  key={item}
                  className={item === period ? "chosen" : ""}
                  onClick={() => setPeriod(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          {valueHistory.length ? (
            <Chart data={valueHistory} grid />
          ) : (
            <div className="empty">
              {loading
                ? "Ładowanie danych portfela…"
                : "Wykres pojawi się po zamknięciu pierwszej sesji."}
            </div>
          )}
          {valueHistory.length > 0 && (
            <div className="chartdates">
              <span>{valueHistory[0].date || "Początek"}</span>
              <span>{valueHistory.at(-1).date || "Ostatnia sesja"}</span>
            </div>
          )}
        </section>
        <Section title="Zegar symulacji" cls="indices">
          <div className="indexrow">
            <div>
              <small>SCENARIUSZ</small>
              <b>{game?.scenario_id || (demo ? "demo" : "—")}</b>
            </div>
          </div>
          <div className="indexrow">
            <div>
              <small>OSTATNIA SESJA</small>
              <b>{sessionDate || "Jeszcze nie rozpoczęto"}</b>
            </div>
          </div>
          <div className="indexrow">
            <div>
              <small>STATUS</small>
              <b>
                {game?.is_active ? "Aktywna" : demo ? "Podgląd" : "Oczekuje"}
              </b>
            </div>
          </div>
          <div className="indexfoot">
            <Clock3 size={14} />{" "}
            {remaining == null
              ? "Termin kolejnej sesji nie jest ustawiony"
              : remaining === 0
                ? "Tick oczekuje na przetworzenie"
                : `Następny tick za ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`}
          </div>
        </Section>
      </div>
      <div className="lowergrid">
        <Section
          title="Twoje pozycje"
          action="Wszystkie pozycje"
          onClick={() => locationHash("/portfolio")}
          cls="holdings"
        >
          {positions.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>INSTRUMENT</th>
                    <th>ILOŚĆ</th>
                    <th>ŚR. CENA</th>
                    <th>WARTOŚĆ</th>
                    <th>WYNIK</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.slice(0, 5).map((position) => (
                    <tr key={position.id}>
                      <td>
                        <StockName
                          s={{
                            ticker: position.instruments.ticker,
                            name: position.instruments.name,
                            color: "#526b5f",
                          }}
                        />
                      </td>
                      <td>{position.quantity}</td>
                      <td>{pln(Number(position.avg_price))}</td>
                      <td>{pln(position.marketValue)}</td>
                      <td
                        className={
                          position.unrealized >= 0 ? "positive" : "negative"
                        }
                      >
                        {pln(position.unrealized)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">
              {loading ? "Ładowanie portfela…" : "Brak otwartych pozycji."}
            </div>
          )}
        </Section>
        <Section
          title="Obserwowane"
          action="Zobacz wszystkie"
          onClick={() => locationHash("/watchlist")}
          cls="watched"
        >
          {watchedRows.map((stock) => (
            <div
              className="watchrow"
              key={stock.ticker}
              onClick={() => go(stock)}
            >
              <StockName s={stock} />
              <div>
                <b>{stock.price == null ? "—" : pln(stock.price)}</b>
                <small className={stock.change >= 0 ? "positive" : "negative"}>
                  {stock.change == null
                    ? "—"
                    : `${stock.change > 0 ? "+" : ""}${fmt(stock.change)}%`}
                </small>
              </div>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  toggle(stock.ticker);
                }}
              >
                Usuń
              </button>
            </div>
          ))}
          {!watchedRows.length && (
            <div className="empty">Nie obserwujesz jeszcze żadnej spółki.</div>
          )}
        </Section>
      </div>
      <div className="note">
        <Clock3 size={15} />
        <span>
          <b>{game?.current_session_index ?? 0}</b> zakończonych sesji · dane
          demonstracyjne
        </span>
        <span>
          {game?.is_active
            ? "Zegar jest wspólny dla uczestników"
            : "Scenariusz nie jest aktywny"}
        </span>
      </div>
    </>
  );
}
