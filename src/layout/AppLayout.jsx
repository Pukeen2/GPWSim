import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Activity, ChevronRight } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase } from "../services/supabase.js";
import { pln } from "../utils/format.js";

const links = [
  ["/dashboard", "Przegląd"],
  ["/market", "Rynek"],
  ["/portfolio", "Portfolio"],
  ["/orders", "Zlecenia"],
  ["/watchlist", "Obserwowane"],
  ["/leaderboard", "Ranking"],
];

export default function AppLayout({ children, toast, modal, portfolio, game }) {
  const { pathname } = useLocation();
  const { user, configured } = useAuth();
  const current =
    links.find(([path]) => pathname.startsWith(path))?.[1] || "Instrument";
  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to="/dashboard">
          <span className="brandmark">
            <Activity size={17} />
          </span>
          <b>Crypto Simulator</b>
        </NavLink>
        <nav className="top-navigation">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                "top-nav-link " + (isActive ? "active" : "")
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="header-account">
          <div className="header-balances" aria-label="Saldo konta">
            <div>
              <small>Wartość konta</small>
              <b>{portfolio ? pln(portfolio.value) : "—"}</b>
            </div>
            <div>
              <small>Wolne środki</small>
              <b>{portfolio ? pln(portfolio.availableCash) : "—"}</b>
            </div>
          </div>
          {configured && user ? (
            <button type="button" onClick={() => supabase.auth.signOut()}>
              Wyloguj
            </button>
          ) : (
            <NavLink to="/login">Konto</NavLink>
          )}
          <b>{user?.email?.slice(0, 1).toUpperCase() || "MK"}</b>
        </div>
      </header>
      <div className="topbar">
        <div className="crumb">
          Crypto Simulator <ChevronRight size={13} />
          <b>{current}</b>
        </div>
        <div
          className={
            "market-open " +
            (game?.is_active
              ? "is-active"
              : configured
                ? "is-paused"
                : "is-demo")
          }
        >
          <i />
          {configured
            ? game?.is_active
              ? "Symulacja aktywna"
              : "Symulacja wstrzymana"
            : "Podgląd demonstracyjny"}
        </div>
      </div>
      <main className="content">
        {children || <Outlet />}
        <footer>
          <span>Crypto Simulator · Dane demonstracyjne</span>
          <span>Notowania syntetyczne</span>
        </footer>
      </main>
      {modal}
      {toast && (
        <div className="toast">
          <b>✓</b>
          {toast}
        </div>
      )}
    </div>
  );
}
