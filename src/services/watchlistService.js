import { supabase } from "./supabase.js";

export async function getWatchlist(userId) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const { data, error } = await supabase
    .from("watchlist")
    .select("instrument_id,instruments!inner(ticker)")
    .eq("user_id", userId);
  if (error) throw error;
  return data.map((item) => ({
    id: item.instrument_id,
    ticker: item.instruments.ticker,
  }));
}

export async function saveWatchlistItem(instrumentId, shouldWatch, userId) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const query = supabase.from("watchlist");
  const result = shouldWatch
    ? await query.insert({ instrument_id: instrumentId, user_id: userId })
    : await query.delete().eq("instrument_id", instrumentId);
  if (result.error) throw result.error;
}
