import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Clock3, Plus, Star } from "lucide-react";
import { spark, cryptos } from "../data";
import {
  Btn,
  Chart,
  Heading,
  Section,
  CryptoName,
  fmt,
  locationHash,
  pln,
} from "../components/ui.jsx";

export function Instrument({
  rows = [],
  crypto,
  onSelect,
  watch,
  toggle,
  order,
}) {
  const { ticker } = useParams();
  const instrument =
    rows.find((row) => row.ticker.toLowerCase() === ticker?.toLowerCase()) ||
    (crypto?.ticker.toLowerCase() === ticker?.toLowerCase() ? crypto : null);
  useEffect(() => {
    if (instrument && onSelect) onSelect(instrument);
  }, [instrument, onSelect]);

  if (!instrument) {
    return (
      <>
        <Heading
          over="RYNEK"
          title="Instrument niedostępny"
          desc="Nie znaleziono symbolu w aktualnym zestawie instrumentów."
        />
        <Btn quiet onClick={() => locationHash("/market")}>
          Wróć do rynku
        </Btn>
      </>
    );
  }

  const candle = instrument.candle;
  const price = instrument.price;
  const priceLabel = price == null ? "—" : pln(price);
  const isWatched = watch.includes(instrument.ticker);

  return (
    <>
      <button className="back" onClick={() => locationHash("/market")}>
        ‹ Rynek / {instrument.ticker}
      </button>
      <Heading
        over={instrument.category.toUpperCase()}
        title={
          <span className="instrument-title">
            <i
              style={{
                background: instrument.color + "20",
                color: instrument.color,
              }}
            >
              {instrument.ticker[0]}
            </i>
            {instrument.name}
          </span>
        }
        desc={`${instrument.ticker} · ${instrument.exchange || "CRYPTO"} · ${instrument.currency || "PLN"}`}
        actions={
          <>
            <Btn quiet onClick={() => toggle(instrument.ticker)}>
              <Star size={15} fill={isWatched ? "currentColor" : "none"} />
              {isWatched ? "Obserwujesz" : "Obserwuj"}
            </Btn>
            <Btn onClick={order}>
              <Plus size={16} /> Złóż zlecenie
            </Btn>
          </>
        }
      />
      <div className="instrument-summary">
        <div>
          <b>{priceLabel}</b>
          <p className={instrument.change >= 0 ? "positive" : "negative"}>
            {instrument.change == null
              ? "Brak zmiany do porównania"
              : `${instrument.change > 0 ? "+" : ""}${fmt(instrument.change)}%`}
            <span>
              {candle?.session_date
                ? ` · sesja ${candle.session_date}`
                : " · brak świecy"}
            </span>
          </p>
        </div>
        <div>
          {[
            ["OTWARCIE", candle?.open],
            ["MAKSIMUM", candle?.high],
            ["MINIMUM", candle?.low],
            ["WOLUMEN", candle?.volume],
          ].map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <b>
                {value == null
                  ? "—"
                  : label === "WOLUMEN"
                    ? new Intl.NumberFormat("pl-PL").format(Number(value))
                    : pln(Number(value))}
              </b>
            </div>
          ))}
        </div>
      </div>
      <div className="instrumentgrid">
        <Section title="Wykres ceny" cls="chartpanel">
          {instrument.history?.length ? (
            <Chart data={instrument.history} height={310} grid />
          ) : (
            <div className="empty">Brak historii cen dla tego instrumentu.</div>
          )}
        </Section>
        <Section title="Zlecenie" cls="ticket">
          <CryptoName s={instrument} />
          <div className="order-quote">
            <span>Ostatnie zamknięcie</span>
            <b>{priceLabel}</b>
          </div>
          <div className="modalinfo">
            <Clock3 size={15} />
            Zlecenie zostanie rozpatrzone przez silnik symulacji na kolejnym
            ticku.
          </div>
          <Btn onClick={order}>
            <Plus size={16} /> Przygotuj zlecenie
          </Btn>
        </Section>
      </div>
      <Section title="O instrumencie" cls="about">
        <p>
          Dane cenowe pochodzą z aktywnego scenariusza symulacji. W trybie
          demonstracyjnym są syntetyczne i nie są rzeczywistymi notowaniami
          rynkowymi.
        </p>
      </Section>
    </>
  );
}
