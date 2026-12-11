import { supabase } from "./supabase.js";

function requireSupabase() {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
}

export async function placeOrder({
  instrumentId,
  side,
  type,
  quantity,
  price = null,
}) {
  requireSupabase();
  const { data, error } = await supabase.rpc("place_order", {
    p_instrument: instrumentId,
    p_side: side,
    p_type: type,
    p_quantity: quantity,
    p_price: price,
  });
  if (error) throw error;
  return data;
}

export async function cancelOrder(orderId) {
  requireSupabase();
  const { error } = await supabase.rpc("cancel_order", { p_order: orderId });
  if (error) throw error;
}
