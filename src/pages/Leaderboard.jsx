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

export function Leaderboard() {
  return (
    <>
      <Heading
        over="SPOŁECZNOŚĆ"
        title="Ranking"
        desc="Porównaj wyniki inwestycyjne uczestników symulacji."
      />
      <Banner
        title="Ranking demonstracyjny"
        text="Przykładowe nicki i wyniki. E-maile nie są wyświetlane."
      />
      <div className="rank-tabs">
        <button className="active">
          <Wallet size={16} /> Wartość portfela
        </button>
        <button>
          <ChartNoAxesCombined size={16} /> ROI
        </button>
      </div>
      <Section title="Najlepsi inwestorzy" cls="markettable">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>MIEJSCE</th>
                <th>UCZESTNIK</th>
                <th>WARTOŚĆ PORTFELA</th>
                <th>ROI</th>
                <th>WYNIK</th>
              </tr>
            </thead>
            <tbody>
              {[
                [
                  "01",
                  "inwestor_krk",
                  "124 820,50 zł",
                  "+24,82%",
                  "+24 820,50 zł",
                ],
                [
                  "02",
                  "gieldowy_arek",
                  "119 406,20 zł",
                  "+19,41%",
                  "+19 406,20 zł",
                ],
                [
                  "03",
                  "ola_invest",
                  "113 241,00 zł",
                  "+13,24%",
                  "+13 241,00 zł",
                ],
                ["04", "Maciej K.", "108 432,60 zł", "+8,43%", "+8 432,60 zł"],
                ["05", "byczy_kurs", "105 108,30 zł", "+5,11%", "+5 108,30 zł"],
                [
                  "06",
                  "zielony_portfel",
                  "102 946,40 zł",
                  "+2,95%",
                  "+2 946,40 zł",
                ],
                ["07", "kuba_gpw", "98 320,00 zł", "−1,68%", "−1 680,00 zł"],
              ].map(([n, u, v, r, g], i) => (
                <tr className={i === 3 ? "selfrow" : ""} key={n}>
                  <td>{n}</td>
                  <td>
                    <b className="leader-avatar">{u[0].toUpperCase()}</b> {u}
                    {i === 3 && <small> TY</small>}
                  </td>
                  <td>{v}</td>
                  <td className={r[0] === "+" ? "positive" : "negative"}>
                    {r}
                  </td>
                  <td className={g[0] === "+" ? "positive" : "negative"}>
                    {g}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="tablefoot">
          Pozycje 1–7 z 128{" "}
          <button>
            Następna <ChevronRight size={14} />
          </button>
        </div>
      </Section>
      <div className="disclaimer">
        <ShieldCheck size={15} /> Kapitał początkowy 100 000 zł. Wyniki są
        przykładowe.
      </div>
    </>
  );
}
