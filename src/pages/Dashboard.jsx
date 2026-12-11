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

export function Dashboard({
  go,
  watch,
  toggle,
  notify,
  data,
  period,
  setPeriod,
}) {
  return (
    <>
      <Heading
        over="PONIEDZIAŁEK, 24 MARCA 2025"
        title="Dzień dobry, Maciej"
        desc="Oto podsumowanie Twojego portfela i rynku."
        actions={
          <>
            <Btn
              quiet
              onClick={() =>
                notify("Raport będzie dostępny po podłączeniu konta")
              }
            >
              Pobierz raport ↗
            </Btn>
            <Btn onClick={() => go(stocks[0])}>
              <Plus size={16} /> Nowe zlecenie
            </Btn>
          </>
        }
      />
      <Banner />
      <div className="stats">
        <Stat
          label="Wartość portfela"
          value={pln(108432.6)}
          change="+2,43%"
          sub="względem poprzedniej sesji"
          Icon={Wallet}
        />
        <Stat
          label="Dostępna gotówka"
          value={pln(42176.8)}
          sub="42% kapitału"
          Icon={CreditCard}
        />
        <Stat
          label="Wartość pozycji"
          value={pln(66255.8)}
          change="+1 824,60 zł"
          sub="wynik niezrealizowany"
          Icon={BriefcaseBusiness}
        />
        <Stat
          label="Wynik całkowity"
          value={pln(8432.6)}
          change="+8,43%"
          sub="od początku symulacji"
          Icon={ChartNoAxesCombined}
        />
      </div>
      <div className="dashgrid">
        <section className="panel chartpanel">
          <div className="charthead">
            <div>
              <label>WARTOŚĆ PORTFELA</label>
              <h2>
                108 432,60 <small>PLN</small>
              </h2>
              <p className="gain">
                <b>
                  <ArrowUpRight size={14} />
                  +2 576,40 zł (2,43%)
                </b>{" "}
                od poprzedniej sesji
              </p>
            </div>
            <div className="period">
              {["1T", "1M", "3M", "1R", "MAX"].map((x) => (
                <button
                  key={x}
                  className={x === period ? "chosen" : ""}
                  onClick={() => setPeriod(x)}
                >
                  {x}
                </button>
              ))}
            </div>
          </div>
          <Chart data={data} grid />
          <div className="chartdates">
            <span>24 lut</span>
            <span>03 mar</span>
            <span>10 mar</span>
            <span>17 mar</span>
            <span>24 mar</span>
          </div>
        </section>
        <section className="panel indices">
          <div className="sectionhead">
            <div>
              <label>GIEŁDA PAPIERÓW WARTOŚCIOWYCH</label>
              <h2>Rynek dzisiaj</h2>
            </div>
            <button>•••</button>
          </div>
          {[
            ["WIG20", "2 781,46", "+0,84%", true],
            ["mWIG40", "7 243,81", "−0,21%", false],
            ["sWIG80", "27 861,20", "+0,32%", true],
          ].map(([n, v, c, pos]) => (
            <div className="indexrow" key={n}>
              <div>
                <small>{n}</small>
                <b>{v}</b>
              </div>
              <strong className={pos ? "positive" : "negative"}>
                {c} {pos ? "↗" : "↘"}
              </strong>
              <div>
                <Chart
                  data={spark(24, 22)}
                  color={pos ? "#80e5bc" : "#ef7780"}
                  height={42}
                  tip={false}
                />
              </div>
            </div>
          ))}
          <div className="indexfoot">
            Wartości przykładowe{" "}
            <button onClick={() => go(stocks[0])}>
              Pełny przegląd <ChevronRight size={13} />
            </button>
          </div>
        </section>
      </div>
      <div className="lowergrid">
        <Section
          title="Twoje pozycje"
          action="Wszystkie pozycje"
          onClick={() => locationHash("/portfolio")}
          cls="holdings"
        >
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
                {[
                  ["CDR", 20, 174.2, 186.4, stocks[0]],
                  ["DNP", 8, 409.8, 428.1, stocks[2]],
                  ["KGH", 50, 133.1, 142.6, stocks[4]],
                ].map(([t, q, a, p, s]) => (
                  <tr key={t} onClick={() => go(s)}>
                    <td>
                      <StockName s={s} />
                    </td>
                    <td>{q}</td>
                    <td>{fmt(a)} zł</td>
                    <td>{pln(q * p)}</td>
                    <td className="positive">+{pln((p - a) * q)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
        <Section
          title="Obserwowane"
          action="Zobacz wszystkie"
          onClick={() => locationHash("/watchlist")}
          cls="watched"
        >
          {stocks
            .filter((s) => watch.includes(s.ticker))
            .slice(0, 3)
            .map((s) => (
              <div className="watchrow" key={s.ticker} onClick={() => go(s)}>
                <StockName s={s} />
                <div>
                  <b>{pln(s.price)}</b>
                  <small className={s.change >= 0 ? "positive" : "negative"}>
                    {s.change > 0 ? "+" : ""}
                    {fmt(s.change)}%
                  </small>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(s.ticker);
                  }}
                >
                  <Star size={15} fill="currentColor" />
                </button>
              </div>
            ))}
        </Section>
      </div>
      <div className="note">
        <Clock3 size={15} />
        <span>
          <b>Sesja 248</b> · Poniedziałek, 24 marca 2025 · Dane symulacyjne
        </span>
        <span>
          Następna sesja za <b>04:32</b>
        </span>
      </div>
    </>
  );
}
