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
import { spark, cryptos } from "../data";
import {
  Banner,
  Btn,
  Chart,
  Heading,
  Section,
  Stat,
  CryptoName,
  fmt,
  locationHash,
  pln,
} from "../components/ui.jsx";

export function Watchlist({ rows, toggle, go, connected }) {
  return (
    <>
      <Heading
        over="TWOJE LISTY"
        title="Obserwowane"
        desc="Miej ulubione kryptowaluty zawsze pod ręką."
        actions={
          <Btn onClick={() => locationHash("/market")}>
            <Plus size={16} /> Dodaj kryptowalutę
          </Btn>
        }
      />
      <Banner
        title={`${rows.length} obserwowane kryptowaluty`}
        text={
          connected
            ? "Notowania z aktywnego scenariusza · Lista zapisywana na koncie."
            : "Dane syntetyczne · Lista tymczasowa w tej sesji."
        }
      />
      <div className="watchgrid">
        {rows.map((s) => (
          <section className="panel watchcard" key={s.ticker}>
            <div className="watchtop">
              <CryptoName s={s} />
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
                {s.category} · Wolumen {s.volume}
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
