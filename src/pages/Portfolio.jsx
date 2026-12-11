import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getPortfolio } from "../services/portfolioService.js";
import {
  Banner,
  Btn,
  Heading,
  Section,
  locationHash,
  pln,
} from "../components/ui.jsx";

export function Portfolio() {
  const { configured, user } = useAuth();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!configured || !user) return;
    let active = true;
    setLoading(true);
    getPortfolio(user.id)
      .then((data) => active && setPortfolio(data))
      .catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [configured, user]);

  const demo = !configured;
  const cash = demo ? 42176.8 : (portfolio?.cash ?? 0);
  const value = demo ? 108432.6 : (portfolio?.value ?? cash);
  const positions = demo
    ? [
        {
          ticker: "CDR",
          name: "CD PROJEKT",
          quantity: 20,
          avg_price: 174.2,
          price: 186.4,
          marketValue: 3728,
          unrealized: 244,
        },
        {
          ticker: "DNP",
          name: "DINO POLSKA",
          quantity: 8,
          avg_price: 409.8,
          price: 428.1,
          marketValue: 3424.8,
          unrealized: 146.4,
        },
        {
          ticker: "KGH",
          name: "KGHM",
          quantity: 50,
          avg_price: 133.1,
          price: 142.6,
          marketValue: 7130,
          unrealized: 475,
        },
      ]
    : portfolio?.positions || [];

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
                <b>{pln(cash)}</b>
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
                          <td>{position.quantity}</td>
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
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!positions.length && (
                  <div className="empty">
                    <b>Brak otwartych pozycji</b>
                    <span>Po zakupie akcje pojawią się w tym miejscu.</span>
                  </div>
                )}
              </div>
            </Section>
          </>
        )
      )}
    </>
  );
}
