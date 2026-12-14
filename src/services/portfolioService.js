import { supabase } from "./supabase.js";

export async function captureLoginSnapshot() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("capture_login_snapshot");
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function savePositionTargets(instrumentId, stopLoss, takeProfit) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const { error } = await supabase.rpc("set_position_targets", {
    p_instrument: instrumentId,
    p_stop_loss: stopLoss,
    p_take_profit: takeProfit,
  });
  if (error) throw error;
}

export async function getPortfolio(userId) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const [portfolioResult, positionsResult, reservationsResult] =
    await Promise.all([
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
      supabase
        .from("orders")
        .select("reserved_amount")
        .eq("user_id", userId)
        .eq("side", "buy")
        .eq("status", "pending"),
    ]);
  if (portfolioResult.error) throw portfolioResult.error;
  if (positionsResult.error) throw positionsResult.error;
  if (reservationsResult.error) throw reservationsResult.error;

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
  const reservedCash = (reservationsResult.data || []).reduce(
    (total, order) => total + Number(order.reserved_amount || 0),
    0,
  );
  const value = cash + rows.reduce((total, row) => total + row.marketValue, 0);
  return {
    cash,
    availableCash: Math.max(0, cash - reservedCash),
    initialCash: Number(portfolioResult.data.initial_cash),
    value,
    roi:
      ((value - Number(portfolioResult.data.initial_cash)) /
        Number(portfolioResult.data.initial_cash)) *
      100,
    positions: rows,
  };
}

export async function getPortfolioHistory(userId) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const { data, error } = await supabase
    .from("portfolio_snapshots")
    .select("session_index,session_date,equity,roi")
    .eq("user_id", userId)
    .order("session_index", { ascending: true });
  if (error) throw error;
  return (data || []).map((snapshot) => ({
    i: snapshot.session_index,
    v: Number(snapshot.equity),
    roi: Number(snapshot.roi),
    date: snapshot.session_date,
  }));
}
