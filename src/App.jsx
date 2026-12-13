import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { spark, stocks } from "./data";
import AppLayout from "./layout/AppLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { getMarketSnapshot } from "./services/marketService.js";
import {
  getPortfolio,
  getPortfolioHistory,
} from "./services/portfolioService.js";
import {
  getWatchlist,
  saveWatchlistItem,
} from "./services/watchlistService.js";

const OrderModal = lazy(() => import("./components/OrderModal.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const Dashboard = lazy(() =>
  import("./pages/Dashboard.jsx").then((m) => ({ default: m.Dashboard })),
);
const Market = lazy(() =>
  import("./pages/Market.jsx").then((m) => ({ default: m.Market })),
);
const Instrument = lazy(() =>
  import("./pages/Instrument.jsx").then((m) => ({ default: m.Instrument })),
);
const Portfolio = lazy(() =>
  import("./pages/Portfolio.jsx").then((m) => ({ default: m.Portfolio })),
);
const Orders = lazy(() =>
  import("./pages/Orders.jsx").then((m) => ({ default: m.Orders })),
);
const Watchlist = lazy(() =>
  import("./pages/Watchlist.jsx").then((m) => ({ default: m.Watchlist })),
);
const Leaderboard = lazy(() =>
  import("./pages/Leaderboard.jsx").then((m) => ({ default: m.Leaderboard })),
);
const Profile = lazy(() =>
  import("./pages/Profile.jsx").then((m) => ({ default: m.Profile })),
);

export default function App() {
  const [watch, setWatch] = useState(["CDR", "DNP", "KGH"]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(stocks[0]);
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState("");
  const [period, setPeriod] = useState("1M");
  const [databaseRows, setDatabaseRows] = useState(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState("");
  const [gameState, setGameState] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [portfolioHistory, setPortfolioHistory] = useState([]);
  const { configured, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!configured || !user) return;

    let active = true;
    let pending = false;
    setWatch([]);
    async function refresh() {
      if (pending) return;
      pending = true;
      setMarketLoading(true);
      const results = await Promise.allSettled([
        getMarketSnapshot(),
        getWatchlist(user.id),
        getPortfolio(user.id),
        getPortfolioHistory(user.id),
      ]);
      if (active) {
        const [marketResult, watchResult, portfolioResult, historyResult] =
          results;
        if (marketResult.status === "fulfilled") {
          setDatabaseRows(marketResult.value.rows);
          setGameState(marketResult.value.game);
          setMarketError("");
        } else {
          setDatabaseRows([]);
          setMarketError(
            marketResult.reason?.message || "Nie udało się pobrać rynku.",
          );
          console.error("Nie udało się pobrać rynku:", marketResult.reason);
        }
        if (watchResult.status === "fulfilled") {
          setWatch(watchResult.value.map((item) => item.ticker));
        } else {
          console.error(
            "Nie udało się pobrać listy obserwowanych:",
            watchResult.reason,
          );
        }
        if (portfolioResult.status === "fulfilled") {
          setPortfolio(portfolioResult.value);
        } else {
          setPortfolio(null);
          console.error(
            "Nie udało się pobrać portfolio:",
            portfolioResult.reason,
          );
        }
        if (historyResult.status === "fulfilled") {
          setPortfolioHistory(historyResult.value);
        } else {
          setPortfolioHistory([]);
          console.error(
            "Nie udało się pobrać historii portfela:",
            historyResult.reason,
          );
        }
      }
      pending = false;
      if (active) setMarketLoading(false);
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [configured, user]);
  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };
  const toggle = async (ticker) => {
    const removing = watch.includes(ticker);
    if (configured && user) {
      const instrument = databaseRows?.find((item) => item.ticker === ticker);
      if (!instrument) {
        notify("Brak instrumentu w aktualnym zestawie danych.");
        return;
      }
      try {
        await saveWatchlistItem(instrument.id, !removing, user.id);
      } catch (error) {
        notify(error.message || "Nie udało się zmienić listy obserwowanych.");
        return;
      }
    }
    setWatch((items) =>
      removing ? items.filter((item) => item !== ticker) : [...items, ticker],
    );
  };
  const openStock = (stock) => {
    setSelected(
      databaseRows?.find((item) => item.ticker === stock.ticker) || stock,
    );
    navigate("/market/" + stock.ticker.toLowerCase());
  };
  const filtered = useMemo(
    () =>
      (configured ? (databaseRows ?? []) : stocks).filter((stock) =>
        (stock.ticker + " " + stock.name)
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [configured, databaseRows, query],
  );
  const chartData = spark(31200, 60).map((point, index) => ({
    ...point,
    v: point.v + Math.sin(index * 0.14) * 220,
  }));
  return (
    <Suspense fallback={<main className="auth-state">Ładowanie widoku…</main>}>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout
                toast={toast}
                portfolio={portfolio}
                modal={
                  modal && (
                    <OrderModal
                      stock={selected}
                      close={() => setModal(false)}
                      notify={notify}
                    />
                  )
                }
              />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/dashboard"
            element={
              <Dashboard
                go={openStock}
                watch={watch}
                toggle={toggle}
                notify={notify}
                data={chartData}
                rows={configured ? (databaseRows ?? []) : stocks}
                portfolio={portfolio}
                history={portfolioHistory}
                game={gameState}
                configured={configured}
                loading={marketLoading}
                period={period}
                setPeriod={setPeriod}
              />
            }
          />
          <Route
            path="/market"
            element={
              <Market
                rows={filtered}
                loading={marketLoading}
                error={marketError}
                connected={configured}
                sessionDate={gameState?.current_session_date}
                query={query}
                setQuery={setQuery}
                go={openStock}
                watch={watch}
                toggle={toggle}
                order={() => setModal(true)}
              />
            }
          />
          <Route
            path="/market/:ticker"
            element={
              <Instrument
                stock={selected}
                watch={watch}
                toggle={toggle}
                order={() => setModal(true)}
              />
            }
          />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/orders" element={<Orders notify={notify} />} />
          <Route
            path="/watchlist"
            element={
              <Watchlist
                rows={(configured ? (databaseRows ?? []) : stocks).filter(
                  (stock) => watch.includes(stock.ticker),
                )}
                toggle={toggle}
                go={openStock}
              />
            }
          />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/profile" element={<Profile notify={notify} />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
