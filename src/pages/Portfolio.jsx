import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import {
  getPortfolio,
  savePositionTargets,
} from "../services/portfolioService.js";
import {
  Banner,
  Btn,
  Heading,
  Section,
  locationHash,
  pln,
} from "../components/ui.jsx";
import { cryptoAmount } from "../utils/format.js";

export function Portfolio() {
  const { configured, user } = useAuth();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState("");
  const [targetDrafts, setTargetDrafts] = useState({});
  const [savingTarget, setSavingTarget] = useState("");
  const [targetMessage, setTargetMessage] = useState("");

  useEffect(() => {
    if (!configured || !user) return;
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const data = await getPortfolio(user.id);
        if (active) {
          setPortfolio(data);
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        pending = false;
        if (active) setLoading(false);
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [configured, user]);

  const demo = !configured;
  const cash = demo ? 42176.8 : (portfolio?.cash ?? 0);
  const availableCash = demo ? 42176.8 : (portfolio?.availableCash ?? 0);
  const value = demo ? 94280.8 : (portfolio?.value ?? cash);
  const positions = demo
    ? [
        {
          ticker: "BTC",
          name: "Bitcoin",
          quantity: 0.08,
          avg_price: 369000,
          price: 382500,
          marketValue: 30600,
          unrealized: 1080,
        },
        {
          ticker: "ETH",
          name: "Ethereum",
          quantity: 0.8,
          avg_price: 13900,
          price: 14320,
          marketValue: 11456,
          unrealized: 336,
        },
        {
          ticker: "SOL",
          name: "Solana",
          quantity: 16,
          avg_price: 610,
          price: 628,
          marketValue: 10048,
          unrealized: 288,
        },
      ]
    : portfolio?.positions || [];

  async function saveTargets(position) {
    const instrument = position.instruments || position;
    const draft = targetDrafts[position.instrument_id] || {};
    const toPrice = (value) =>
      value === "" || value == null ? null : Number(value);
    const stopLoss = toPrice(draft.stopLoss ?? position.stop_loss);
    const takeProfit = toPrice(draft.takeProfit ?? position.take_profit);
    if (
      (stopLoss != null && (!Number.isFinite(stopLoss) || stopLoss <= 0)) ||
      (takeProfit != null && (!Number.isFinite(takeProfit) || takeProfit <= 0))
    ) {
      setTargetMessage("Wpisz poprawne ceny albo zostaw pole puste.");
      return;
    }
    setSavingTarget(position.instrument_id);
    setTargetMessage("");
    try {
      await savePositionTargets(position.instrument_id, stopLoss, takeProfit);
      const updated = await getPortfolio(user.id);
      setPortfolio(updated);
      setTargetDrafts((drafts) => ({
        ...drafts,
        [position.instrument_id]: {},
      }));
      setTargetMessage(`Poziomy dla ${instrument.ticker} zapisane.`);
    } catch (saveError) {
      setTargetMessage(saveError.message || "Nie udało się zapisać poziomów.");
    } finally {
      setSavingTarget("");
    }
  }

  return (
    <>
      <Heading
        over="TWOJE INWESTYCJE"
        title="Portfolio"
        desc="Gotówka, wycena i posiadane instrumenty."
        actions={
          <Btn onClick={() => locationHash("/market")}>Złóż zlecenie</Btn>
        }
      />
      <Banner
        title={demo ? "Dane demonstracyjne" : "Dane Twojego konta"}
        text={
          demo
            ? "Przykładowe wartości portfela, bez trwałego księgowania."
            : "Saldo i pozycje pobrane z Supabase."
        }
      />
      {error && (
        <div className="empty">
          <b>Nie udało się pobrać portfolio</b>
          <span>{error}</span>
        </div>
      )}
      {loading ? (
        <div className="empty">Ładowanie portfolio…</div>
      ) : (
        !error && (
          <>
            <div className="portfolio-metrics">
              <div>
                <small>ŁĄCZNA WARTOŚĆ</small>
                <b>{pln(value)}</b>
              </div>
              <div>
                <small>DOSTĘPNA GOTÓWKA</small>
                <b>{pln(availableCash)}</b>
              </div>
              <div>
                <small>WARTOŚĆ POZYCJI</small>
                <b>{pln(value - cash)}</b>
              </div>
              <div>
                <small>WYNIK NIEZREALIZOWANY</small>
                <b>
                  {pln(
                    positions.reduce((sum, item) => sum + item.unrealized, 0),
                  )}
                </b>
              </div>
            </div>
            <Section title="Posiadane instrumenty" cls="holdings">
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>INSTRUMENT</th>
                      <th>ILOŚĆ</th>
                      <th>ŚR. CENA ZAKUPU</th>
                      <th>OSTATNIA CENA</th>
                      <th>WARTOŚĆ</th>
                      <th>WYNIK</th>
                      {!demo && <th>STOP LOSS / TAKE PROFIT (PLN)</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((position) => {
                      const instrument = position.instruments || position;
                      return (
                        <tr key={position.id || instrument.ticker}>
                          <td>
                            <b>{instrument.ticker}</b> · {instrument.name}
                          </td>
                          <td>{cryptoAmount(Number(position.quantity))}</td>
                          <td>{pln(Number(position.avg_price))}</td>
                          <td>
                            {position.price
                              ? pln(position.price)
                              : "Brak świecy"}
                          </td>
                          <td>{pln(position.marketValue)}</td>
                          <td
                            className={
                              position.unrealized >= 0 ? "positive" : "negative"
                            }
                          >
                            {pln(position.unrealized)}
                          </td>
                          {!demo && (
                            <td className="target-controls">
                              <input
                                aria-label={`${instrument.ticker} Stop Loss`}
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Stop Loss"
                                value={
                                  targetDrafts[position.instrument_id]
                                    ?.stopLoss ??
                                  position.stop_loss ??
                                  ""
                                }
                                onChange={(event) =>
                                  setTargetDrafts((drafts) => ({
                                    ...drafts,
                                    [position.instrument_id]: {
                                      ...drafts[position.instrument_id],
                                      stopLoss: event.target.value,
                                    },
                                  }))
                                }
                              />
                              <input
                                aria-label={`${instrument.ticker} Take Profit`}
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Take Profit"
                                value={
                                  targetDrafts[position.instrument_id]
                                    ?.takeProfit ??
                                  position.take_profit ??
                                  ""
                                }
                                onChange={(event) =>
                                  setTargetDrafts((drafts) => ({
                                    ...drafts,
                                    [position.instrument_id]: {
                                      ...drafts[position.instrument_id],
                                      takeProfit: event.target.value,
                                    },
                                  }))
                                }
                              />
                              <button
                                className="btn small"
                                disabled={
                                  savingTarget === position.instrument_id
                                }
                                onClick={() => saveTargets(position)}
                              >
                                {savingTarget === position.instrument_id
                                  ? "Zapisuję…"
                                  : "Zapisz"}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!positions.length && (
                  <div className="empty">
                    <b>Brak otwartych pozycji</b>
                    <span>
                      Po zakupie kryptowaluty pojawią się w tym miejscu.
                    </span>
                  </div>
                )}
              </div>
              {targetMessage && (
                <div className="tablefoot">{targetMessage}</div>
              )}
            </Section>
          </>
        )
      )}
    </>
  );
}
