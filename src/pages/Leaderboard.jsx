import { useEffect, useState } from "react";
import { ChartNoAxesCombined, Wallet } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { getLeaderboard } from "../services/leaderboardService.js";
import { Banner, Heading, Section, pln, fmt } from "../components/ui.jsx";

export function Leaderboard() {
  const { configured, user } = useAuth();
  const [rows, setRows] = useState([]);
  const [sort, setSort] = useState("value");
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!configured || !user) return undefined;
    let active = true;
    setLoading(true);
    getLeaderboard()
      .then((result) => active && setRows(result))
      .catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [configured, user]);

  const sortedRows = [...rows].sort((a, b) =>
    sort === "roi"
      ? b.roi - a.roi || b.portfolioValue - a.portfolioValue
      : b.portfolioValue - a.portfolioValue || b.roi - a.roi,
  );

  return (
    <>
      <Heading
        over="SPOŁECZNOŚĆ"
        title="Ranking"
        desc="Porównanie wyników z ostatniej zakończonej sesji."
      />
      <Banner
        title="Wyniki symulacji"
        text="Ranking zawiera publiczne nicki i wartości portfeli; nie pokazuje adresów e-mail."
      />
      <div className="rank-tabs">
        <button
          className={sort === "value" ? "active" : ""}
          onClick={() => setSort("value")}
        >
          <Wallet size={16} /> Wartość portfela
        </button>
        <button
          className={sort === "roi" ? "active" : ""}
          onClick={() => setSort("roi")}
        >
          <ChartNoAxesCombined size={16} /> ROI
        </button>
      </div>
      <Section title="Uczestnicy" cls="markettable">
        {loading ? (
          <div className="empty">Ładowanie rankingu…</div>
        ) : error ? (
          <div className="empty">
            <b>Nie udało się pobrać rankingu</b>
            <span>{error}</span>
          </div>
        ) : !configured ? (
          <div className="empty">
            <b>Ranking wymaga połączenia z Supabase</b>
            <span>
              W trybie demonstracyjnym nie pokazujemy fikcyjnych uczestników.
            </span>
          </div>
        ) : !sortedRows.length ? (
          <div className="empty">
            <b>Ranking pojawi się po pierwszej sesji</b>
            <span>
              Po ticku każdy portfel otrzyma snapshot i trafi do zestawienia.
            </span>
          </div>
        ) : (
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
                {sortedRows.map((row, index) => (
                  <tr
                    className={
                      row.username === user?.user_metadata?.username
                        ? "selfrow"
                        : ""
                    }
                    key={row.username}
                  >
                    <td>{String(index + 1).padStart(2, "0")}</td>
                    <td>
                      <b className="leader-avatar">
                        {row.username[0]?.toUpperCase()}
                      </b>{" "}
                      {row.username}
                      {row.username === user?.user_metadata?.username && (
                        <small> TY</small>
                      )}
                    </td>
                    <td>{pln(row.portfolioValue)}</td>
                    <td className={row.roi >= 0 ? "positive" : "negative"}>
                      {row.roi > 0 ? "+" : ""}
                      {fmt(row.roi)}%
                    </td>
                    <td className={row.result >= 0 ? "positive" : "negative"}>
                      {row.result > 0 ? "+" : ""}
                      {pln(row.result)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      <div className="disclaimer">
        Kapitał początkowy każdego konta: 100 000 zł. Wyniki są symulowane.
      </div>
    </>
  );
}
