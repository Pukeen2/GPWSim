import { supabase } from "./supabase.js";
import { cryptos } from "../data.js";

export async function syncCoinGeckoMarket() {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const { data, error } = await supabase.functions.invoke("coingecko-sync", {
    body: {},
  });
  if (error) {
    const response = error.context;
    const payload = await response
      ?.clone()
      .json()
      .catch(() => null);
    throw new Error(
      payload?.error ||
        `${error.message}${response?.status ? ` (HTTP ${response.status})` : ""}`,
    );
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function getMarketSnapshot() {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");

  const { data: game, error: gameError } = await supabase
    .from("game_state")
    .select(
      "scenario_id,current_session_index,current_session_date,next_tick_at,is_active,updated_at",
    )
    .eq("id", true)
    .single();
  if (gameError) throw gameError;

  const [
    { data: instruments, error: instrumentsError },
    { data: candles, error: candlesError },
  ] = await Promise.all([
    supabase
      .from("instruments")
      .select("id,ticker,name,type,exchange,currency,tradable,active")
      .eq("active", true)
      .order("ticker"),
    supabase
      .from("market_candles")
      .select("instrument_id,session_date,open,high,low,close,volume")
      .lte("session_date", game.current_session_date || "9999-12-31")
      .order("session_date", { ascending: false })
      .limit(2000),
  ]);

  if (instrumentsError) throw instrumentsError;
  if (candlesError) throw candlesError;

  const byInstrument = new Map();
  for (const candle of candles || []) {
    const list = byInstrument.get(candle.instrument_id) || [];
    if (list.length < 60) list.push(candle);
    byInstrument.set(candle.instrument_id, list);
  }

  const cryptosByTicker = new Map(
    cryptos.map((crypto) => [crypto.ticker, crypto]),
  );
  const rows = (instruments || [])
    .filter((instrument) => instrument.type === "crypto")
    .map((instrument) => {
      const history = byInstrument.get(instrument.id) || [];
      const latest = history[0];
      const previous = history[1];
      const reference = cryptosByTicker.get(instrument.ticker);
      return {
        id: instrument.id,
        ticker: instrument.ticker,
        name: instrument.name,
        category: reference?.category || "Kryptowaluta",
        color: reference?.color || "#526b5f",
        price: latest ? Number(latest.close) : null,
        change:
          latest && previous
            ? ((Number(latest.close) - Number(previous.close)) /
                Number(previous.close)) *
              100
            : null,
        history: history
          .slice()
          .reverse()
          .map((candle, index) => ({
            i: index,
            v: Number(candle.close),
            date: candle.session_date,
          })),
        volume: latest
          ? new Intl.NumberFormat("pl-PL").format(Number(latest.volume))
          : "—",
        tradable: instrument.tradable,
        sessionDate: latest?.session_date || null,
        candle: latest || null,
      };
    });

  return {
    instruments,
    game,
    rows: rows.filter((instrument) => instrument.candle),
  };
}
