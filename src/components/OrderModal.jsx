import { useState } from "react";
import { ChevronRight, Clock3, ShieldCheck, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { placeOrder } from "../services/tradingService.js";
import { CryptoName, pln } from "./ui.jsx";

const typeValues = {
  Market: "market",
  "Limit Buy": "limit",
  "Limit Sell": "limit",
  "Stop Loss": "stop_loss",
  "Take Profit": "take_profit",
};

export default function OrderModal({ crypto, close, notify, onPlaced }) {
  const { configured } = useAuth();
  const [side, setSide] = useState("buy");
  const [type, setType] = useState("Market");
  const [quantity, setQuantity] = useState("0.01");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const isExitOrder = ["Limit Sell", "Stop Loss", "Take Profit"].includes(type);
  const effectiveSide =
    type === "Limit Buy" ? "buy" : isExitOrder ? "sell" : side;
  const numericQuantity = Number(quantity);
  const orderPrice = Number(price);

  async function submit() {
    if (
      !Number.isFinite(numericQuantity) ||
      numericQuantity <= 0 ||
      Number(quantity.split(".")[1]?.length || 0) > 8
    ) {
      notify(
        "Podaj dodatnią ilość kryptowaluty (maksymalnie 8 miejsc po przecinku).",
      );
      return;
    }
    if (
      type !== "Market" &&
      (!Number.isFinite(orderPrice) || orderPrice <= 0)
    ) {
      notify("Podaj prawidłową cenę zlecenia.");
      return;
    }
    if (!configured) {
      notify("Tryb demo: zlecenie nie zostało zapisane.");
      close();
      return;
    }
    if (!crypto?.id) {
      notify("Nie znaleziono instrumentu w bazie danych.");
      return;
    }

    setBusy(true);
    try {
      await placeOrder({
        instrumentId: crypto.id,
        side: effectiveSide,
        type: typeValues[type],
        quantity: numericQuantity,
        price: type === "Market" ? null : orderPrice,
      });
      await onPlaced?.();
      notify("Zlecenie przyjęte i zapisane w bazie.");
      close();
    } catch (error) {
      notify(error.message || "Nie udało się złożyć zlecenia.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modalbg" onClick={close}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modalhead">
          <div>
            <label>NOWE ZLECENIE</label>
            <h2>Złóż zlecenie</h2>
          </div>
          <button onClick={close} aria-label="Zamknij">
            <X />
          </button>
        </div>
        <div className="modalcrypto">
          <CryptoName s={crypto} />
          <b>{pln(crypto.price)}</b>
        </div>
        <div className="switch">
          <button
            className={effectiveSide === "buy" ? "buy" : ""}
            disabled={isExitOrder}
            onClick={() => setSide("buy")}
          >
            Kupno
          </button>
          <button
            className={effectiveSide === "sell" ? "sell" : ""}
            disabled={isExitOrder}
            onClick={() => setSide("sell")}
          >
            Sprzedaż
          </button>
        </div>
        <label>TYP ZLECENIA</label>
        <select value={type} onChange={(event) => setType(event.target.value)}>
          {Object.keys(typeValues).map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
        <label>ILOŚĆ KRYPTOWALUTY</label>
        <div className="qty">
          <button
            onClick={() =>
              setQuantity(
                String(
                  Math.max(
                    0.00000001,
                    Math.round((numericQuantity - 0.01) * 1e8) / 1e8,
                  ),
                ),
              )
            }
          >
            −
          </button>
          <input
            type="number"
            min="0.00000001"
            step="0.00000001"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <button
            onClick={() =>
              setQuantity(
                String(Math.round((numericQuantity + 0.01) * 1e8) / 1e8),
              )
            }
          >
            +
          </button>
        </div>
        {type !== "Market" && (
          <>
            <label>
              {type === "Stop Loss"
                ? "CENA STOP (PLN)"
                : type === "Take Profit"
                  ? "CENA CELU (PLN)"
                  : "CENA LIMIT (PLN)"}
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0,00"
            />
          </>
        )}
        <div className="estimate">
          Szacowana wartość <b>{pln(crypto.price * (numericQuantity || 0))}</b>
        </div>
        <div className="modalinfo">
          <Clock3 size={15} />
          {type === "Market"
            ? "Zlecenie zostanie rozpatrzone przy następnym ticku."
            : "Zlecenie oczekuje na spełnienie warunku OHLC."}
        </div>
        <button className="btn primary wide" disabled={busy} onClick={submit}>
          {busy
            ? "Wysyłanie…"
            : `Potwierdź ${effectiveSide === "buy" ? "kupno" : "sprzedaż"}`}{" "}
          <ChevronRight size={15} />
        </button>
        <small className="fine">
          <ShieldCheck size={13} /> Operacja zapisywana przez RPC Supabase; brak
          optymistycznej zmiany salda.
        </small>
      </div>
    </div>
  );
}
