import { supabase } from "./supabase.js";

export async function getLeaderboard(limit = 100) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const { data, error } = await supabase.rpc("get_leaderboard", {
    p_limit: limit,
  });
  if (error) throw error;
  return (data || []).map((row, index) => ({
    rank: index + 1,
    username: row.username,
    portfolioValue: Number(row.portfolio_value),
    roi: Number(row.roi),
    result: Number(row.result),
    isSelf: row.is_self,
  }));
}
