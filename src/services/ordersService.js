import { supabase } from "./supabase.js";

export async function getOrderHistory(userId) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const [ordersResult, tradesResult] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id,instrument_id,side,order_type,quantity,limit_price,status,created_at,executed_at,reject_reason,instruments!inner(ticker,name)",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("trades")
      .select(
        "id,instrument_id,side,quantity,execution_price,session_date,created_at,instruments!inner(ticker,name)",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);
  if (ordersResult.error) throw ordersResult.error;
  if (tradesResult.error) throw tradesResult.error;
  return { orders: ordersResult.data, trades: tradesResult.data };
}
