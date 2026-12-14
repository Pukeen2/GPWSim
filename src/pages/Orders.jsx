import { useCallback, useEffect, useState } from "react";
import { FileClock, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { cancelOrder } from "../services/tradingService.js";
import { getOrderHistory } from "../services/ordersService.js";
import { cryptoAmount } from "../utils/format.js";
import {
  Btn,
  Heading,
  Section,
  CryptoName,
  locationHash,
  pln,
} from "../components/ui.jsx";

const tabs = [
  ["pending", "Oczekujące"],
  ["filled", "Zrealizowane"],
  ["cancelled", "Anulowane"],
  ["rejected", "Odrzucone"],
  ["trades", "Transakcje"],
];

const sideLabel = (side) => (side === "buy" ? "Kupno" : "Sprzedaż");
const statusLabel = {
  pending: "Oczekujące",
  filled: "Zrealizowane",
  cancelled: "Anulowane",
  rejected: "Odrzucone",
  expired: "Wygasłe",
};

export function Orders({ notify }) {
  const { configured, user } = useAuth();
  const [tab, setTab] = useState("pending");
  const [history, setHistory] = useState({ orders: [], trades: [] });
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState("");

  const refresh = useCallback(
    async (showLoading = false) => {
      if (!configured || !user) return;
      if (showLoading) setLoading(true);
      try {
        setHistory(await getOrderHistory(user.id));
        setError("");
      } catch (requestError) {
        setError(requestError.message || "Nie udało się pobrać historii.");
      } finally {
        setLoading(false);
      }
    },
    [configured, user],
  );

  useEffect(() => {
    refresh(true);
    const timer = window.setInterval(() => refresh(), 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  async function handleCancel(orderId) {
    try {
      await cancelOrder(orderId);
      notify("Zlecenie anulowane.");
      await refresh();
    } catch (requestError) {
      notify(requestError.message || "Nie udało się anulować zlecenia.");
    }
  }

  const visibleOrders = history.orders.filter((order) => order.status === tab);

  return (
    <>
      <Heading
        over="AKTYWNOŚĆ"
        title="Zlecenia i transakcje"
        desc="Historia pobierana z Twojego konta symulacyjnego."
        actions={
          <Btn onClick={() => locationHash("/market")}>
            <Plus size={16} /> Nowe zlecenie
          </Btn>
        }
      />
      <div className="tabs">
        {tabs.map(([id, label]) => (
          <button
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
            key={id}
          >
            {label}
          </button>
        ))}
      </div>
      <Section title={tabs.find(([id]) => id === tab)?.[1]} cls="markettable">
        {loading ? (
          <div className="empty">Ładowanie zleceń…</div>
        ) : error ? (
          <div className="empty">
            <b>Nie udało się pobrać zleceń</b>
            <span>{error}</span>
          </div>
        ) : tab === "trades" ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>DATA SESJI</th>
                  <th>KRYPTOWALUTA</th>
                  <th>STRONA</th>
                  <th>ILOŚĆ</th>
                  <th>CENA</th>
                  <th>WARTOŚĆ</th>
                </tr>
              </thead>
              <tbody>
                {history.trades.map((trade) => (
                  <tr key={trade.id}>
                    <td>{trade.session_date}</td>
                    <td>
                      <b>{trade.instruments.ticker}</b> ·{" "}
                      {trade.instruments.name}
                    </td>
                    <td>{sideLabel(trade.side)}</td>
                    <td>{cryptoAmount(Number(trade.quantity))}</td>
                    <td>{pln(Number(trade.execution_price))}</td>
                    <td>
                      {pln(Number(trade.execution_price) * trade.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!history.trades.length && <EmptyState />}
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>KRYPTOWALUTA</th>
                  <th>STRONA</th>
                  <th>TYP</th>
                  <th>ILOŚĆ</th>
                  <th>CENA</th>
                  <th>STATUS</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <b>{order.instruments.ticker}</b> ·{" "}
                      {order.instruments.name}
                    </td>
                    <td>{sideLabel(order.side)}</td>
                    <td>{order.order_type}</td>
                    <td>{cryptoAmount(Number(order.quantity))}</td>
                    <td>
                      {order.limit_price
                        ? pln(Number(order.limit_price))
                        : "Market"}
                    </td>
                    <td>{statusLabel[order.status] || order.status}</td>
                    <td>
                      {order.status === "pending" && (
                        <button
                          className="cancel"
                          onClick={() => handleCancel(order.id)}
                        >
                          Anuluj
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visibleOrders.length && <EmptyState />}
          </div>
        )}
      </Section>
      {!configured && (
        <p className="disclaimer">
          <FileClock size={15} /> Włącz Supabase, aby zobaczyć historię konta.
        </p>
      )}
    </>
  );
}

function EmptyState() {
  return (
    <div className="empty">
      <FileClock />
      <b>Brak danych</b>
      <span>Na tym koncie nie ma jeszcze pozycji w tej kategorii.</span>
    </div>
  );
}
