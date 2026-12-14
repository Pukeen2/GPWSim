import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { spark, cryptos } from "./data";
import AppLayout from "./layout/AppLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import {
  getMarketSnapshot,
  syncCoinGeckoMarket,
} from "./services/marketService.js";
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
  const [watch, setWatch] = useState(["BTC", "ETH", "SOL"]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(cryptos[0]);
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState("");
  const [period, setPeriod] = useState("1M");
  const [databaseRows, setDatabaseRows] = useState(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState("");
  const [marketRefresh, setMarketRefresh] = useState(0);
  const [marketSyncing, setMarketSyncing] = useState(false);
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
  }, [configured, user, marketRefresh]);
  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };
  const syncMarket = async () => {
    setMarketSyncing(true);
    try {
      const result = await syncCoinGeckoMarket();
      setMarketRefresh((value) => value + 1);
      notify(`Zapisano ${result.syncedCandles} świec CoinGecko.`);
    } catch (error) {
      notify(error.message || "Synchronizacja rynku nie powiodła się.");
    } finally {
      setMarketSyncing(false);
    }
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
  const openCrypto = (crypto) => {
    setSelected(
      databaseRows?.find((item) => item.ticker === crypto.ticker) || crypto,
    );
    navigate("/market/" + crypto.ticker.toLowerCase());
  };
  const filtered = useMemo(
    () =>
      (configured ? (databaseRows ?? []) : cryptos).filter((crypto) =>
        (crypto.ticker + " " + crypto.name)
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
                game={gameState}
                modal={
                  modal && (
                    <OrderModal
                      crypto={selected}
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
                go={openCrypto}
                watch={watch}
                toggle={toggle}
                notify={notify}
                data={chartData}
                rows={configured ? (databaseRows ?? []) : cryptos}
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
                go={openCrypto}
                watch={watch}
                toggle={toggle}
                onSync={syncMarket}
                syncing={marketSyncing}
              />
            }
          />
          <Route
            path="/market/:ticker"
            element={
              <Instrument
                rows={configured ? (databaseRows ?? []) : cryptos}
                crypto={selected}
                onSelect={setSelected}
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
                rows={(configured ? (databaseRows ?? []) : cryptos).filter(
                  (crypto) => watch.includes(crypto.ticker),
                )}
                connected={configured}
                toggle={toggle}
                go={openCrypto}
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
