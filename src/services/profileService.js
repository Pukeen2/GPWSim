import { supabase } from "./supabase.js";

export async function getProfile(userId) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const { data, error } = await supabase
    .from("profiles")
    .select("username,show_in_leaderboard")
    .eq("id", userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId, { username, showInLeaderboard }) {
  if (!supabase) throw new Error("Supabase nie jest skonfigurowane.");
  const { data, error } = await supabase
    .from("profiles")
    .update({ username, show_in_leaderboard: showInLeaderboard })
    .eq("id", userId)
    .select("username,show_in_leaderboard")
    .single();
  if (error) throw error;
  return data;
}
