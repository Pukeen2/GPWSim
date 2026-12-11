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

export function Watchlist({ rows, toggle, go }) {
  return (
    <>
      <Heading
        over="TWOJE LISTY"
        title="Obserwowane"
        desc="Miej ulubione spółki zawsze pod ręką."
        actions={
          <Btn onClick={() => locationHash("/market")}>
            <Plus size={16} /> Dodaj spółkę
          </Btn>
        }
      />
      <Banner
        title={`${rows.length} obserwowane spółki`}
        text="Notowania testowe · Lista zapisywana tymczasowo."
      />
      <div className="watchgrid">
        {rows.map((s) => (
          <section className="panel watchcard" key={s.ticker}>
            <div className="watchtop">
              <StockName s={s} />
              <button className="star" onClick={() => toggle(s.ticker)}>
                <Star size={16} fill="currentColor" />
              </button>
            </div>
            <h2>{pln(s.price)}</h2>
            <p className={s.change >= 0 ? "positive" : "negative"}>
              ↗ {s.change > 0 ? "+" : ""}
              {fmt(s.change)}% <span>dzisiaj</span>
            </p>
            <Chart data={s.id ? s.history : spark(s.seed)} height={75} />
            <div className="watchbottom">
              <small>
                {s.sector} · Wolumen {s.volume}
              </small>
              <button onClick={() => go(s)}>
                Szczegóły <ChevronRight size={13} />
              </button>
            </div>
          </section>
        ))}
      </div>
      {!rows.length && (
        <div className="empty">
          <Star />
          <b>Lista obserwowanych jest pusta</b>
          <button onClick={() => locationHash("/market")}>
            Przejdź do rynku
          </button>
        </div>
      )}
    </>
  );
}
