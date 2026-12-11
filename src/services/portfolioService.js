import { supabase } from "./supabase.js";

export async function getPortfolio(userId) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const [portfolioResult, positionsResult] = await Promise.all([
    supabase
      .from("portfolios")
      .select("cash,initial_cash")
      .eq("user_id", userId)
      .single(),
    supabase
      .from("positions")
      .select(
        "id,instrument_id,quantity,avg_price,stop_loss,take_profit,instruments!inner(ticker,name)",
      )
      .eq("user_id", userId),
  ]);
  if (portfolioResult.error) throw portfolioResult.error;
  if (positionsResult.error) throw positionsResult.error;

  const positions = positionsResult.data || [];
  const ids = positions.map((position) => position.instrument_id);
  let candles = [];
  if (ids.length) {
    const result = await supabase
      .from("market_candles")
      .select("instrument_id,close,session_date")
      .in("instrument_id", ids)
      .order("session_date", { ascending: false })
      .limit(ids.length * 2);
    if (result.error) throw result.error;
    candles = result.data || [];
  }

  const latest = new Map();
  for (const candle of candles) {
    if (!latest.has(candle.instrument_id))
      latest.set(candle.instrument_id, candle);
  }
  const rows = positions.map((position) => {
    const price = Number(latest.get(position.instrument_id)?.close || 0);
    const average = Number(position.avg_price);
    return {
      ...position,
      price,
      marketValue: price * position.quantity,
      unrealized: (price - average) * position.quantity,
    };
  });
  const cash = Number(portfolioResult.data.cash);
  const value = cash + rows.reduce((total, row) => total + row.marketValue, 0);
  return {
    cash,
    initialCash: Number(portfolioResult.data.initial_cash),
    value,
    roi:
      ((value - Number(portfolioResult.data.initial_cash)) /
        Number(portfolioResult.data.initial_cash)) *
      100,
    positions: rows,
  };
}
