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

export function Instrument({ stock: s, watch, toggle, order }) {
  s = s || stocks[0];
  return (
    <>
      <button className="back" onClick={() => locationHash("/market")}>
        ‹ Rynek / {s.ticker}
      </button>
      <Heading
        over={s.sector.toUpperCase()}
        title={
          <span className="instrument-title">
            <i style={{ background: s.color + "20", color: s.color }}>
              {s.ticker[0]}
            </i>
            {s.name}
          </span>
        }
        desc={`${s.ticker} · Główny rynek GPW · PLN`}
        actions={
          <>
            <Btn quiet onClick={() => toggle(s.ticker)}>
              <Star
                size={15}
                fill={watch.includes(s.ticker) ? "currentColor" : "none"}
              />
              {watch.includes(s.ticker) ? "Obserwujesz" : "Obserwuj"}
            </Btn>
            <Btn onClick={order}>
              <Plus size={16} /> Złóż zlecenie
            </Btn>
          </>
        }
      />
      <div className="instrument-summary">
        <div>
          <b>{pln(s.price)}</b>
          <p className={s.change >= 0 ? "positive" : "negative"}>
            ↗ {s.change > 0 ? "+" : ""}
            {fmt(s.change)}% <span>dzisiaj</span>
          </p>
        </div>
        <div>
          {[
            ["OTWARCIE", pln(s.price * 0.992)],
            ["MAKSIMUM", pln(s.price * 1.013)],
            ["MINIMUM", pln(s.price * 0.984)],
            ["WOLUMEN", s.volume],
          ].map((x) => (
            <div key={x[0]}>
              <small>{x[0]}</small>
              <b>{x[1]}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="instrumentgrid">
        <Section title="Wykres ceny" cls="chartpanel">
          <Chart
            data={s.id ? s.history : spark(s.price, 60)}
            height={310}
            grid
          />
        </Section>
        <Section title="Kup / Sprzedaj" cls="ticket">
          <div className="switch">
            <button className="buy">Kupno</button>
            <button>Sprzedaż</button>
          </div>
          <label>TYP ZLECENIA</label>
          <select>
            <option>Market</option>
            <option>Limit Buy</option>
            <option>Limit Sell</option>
            <option>Stop Loss</option>
            <option>Take Profit</option>
          </select>
          <label>LICZBA AKCJI</label>
          <input defaultValue="10" type="number" />
          <div className="estimate">
            Szacowana wartość <b>{pln(s.price * 10)}</b>
          </div>
          <button className="btn primary wide" onClick={order}>
            Dalej do zlecenia <ChevronRight size={15} />
          </button>
          <small className="hint">
            <Clock3 size={13} /> Market wykona się po otwarciu następnej sesji.
          </small>
        </Section>
      </div>
      <Section title="O instrumencie" cls="about">
        <p>
          {s.name} — notowanie przykładowe na potrzeby demonstracyjnej wersji
          GPW Simulator. Dane są syntetyczne i nie odzwierciedlają rzeczywistych
          notowań ani rekomendacji.
        </p>
      </Section>
    </>
  );
}
