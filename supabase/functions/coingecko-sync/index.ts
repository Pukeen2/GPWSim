import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
};

const coins = [
  { ticker: "BTC", id: "bitcoin" },
  { ticker: "ETH", id: "ethereum" },
  { ticker: "SOL", id: "solana" },
  { ticker: "XRP", id: "ripple" },
  { ticker: "BNB", id: "binancecoin" },
  { ticker: "DOGE", id: "dogecoin" },
  { ticker: "ADA", id: "cardano" },
  { ticker: "DOT", id: "polkadot" },
];

type MarketChart = {
  prices: [number, number][];
  total_volumes: [number, number][];
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function readDefaultKeyMap(variable: string): Record<string, string> {
  const raw = Deno.env.get(variable);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch (error) {
    console.error(`Invalid JSON in ${variable}:`, error);
    return {};
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS")
    return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST")
    return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKeys = readDefaultKeyMap("SUPABASE_PUBLISHABLE_KEYS");
  const secretKeys = readDefaultKeyMap("SUPABASE_SECRET_KEYS");
  const publishableKey =
    publishableKeys.default ?? Deno.env.get("SUPABASE_ANON_KEY");
  const secretKey =
    secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const coinGeckoKey = Deno.env.get("COINGECKO_DEMO_API_KEY");
  const authorization = request.headers.get("Authorization");
  if (
    !supabaseUrl ||
    !publishableKey ||
    !secretKey ||
    !coinGeckoKey ||
    !authorization
  ) {
    return json(
      { error: "Brakuje konfiguracji funkcji lub sesji użytkownika" },
      500,
    );
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  if (authError || !userData.user)
    return json({ error: "Zaloguj się ponownie" }, 401);

  const { data: claimed, error: claimError } =
    await userClient.rpc("claim_market_sync");
  if (claimError) return json({ error: claimError.message }, 409);
  if (!claimed)
    return json({ error: "Synchronizacja jest dostępna raz na 6 godzin" }, 429);

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false },
  });
  let success = false;
  try {
    const { data: game, error: gameError } = await admin
      .from("game_state")
      .select("scenario_id,is_active")
      .eq("id", true)
      .single();
    if (gameError) throw gameError;
    if (game.is_active)
      throw new Error("Zatrzymaj symulację przed synchronizacją danych");

    const [
      { data: instruments, error: instrumentError },
      { data: sessions, error: sessionError },
    ] = await Promise.all([
      admin
        .from("instruments")
        .select("id,ticker")
        .eq("active", true)
        .eq("tradable", true),
      admin
        .from("scenario_sessions")
        .select("session_date")
        .eq("scenario_id", game.scenario_id),
    ]);
    if (instrumentError) throw instrumentError;
    if (sessionError) throw sessionError;

    const instrumentByTicker = new Map(
      (instruments ?? []).map((item) => [item.ticker, item.id]),
    );
    const sessionDates = new Set(
      (sessions ?? []).map((item) => item.session_date),
    );
    const upserts: Record<string, unknown>[] = [];

    for (const coin of coins) {
      const instrumentId = instrumentByTicker.get(coin.ticker);
      if (!instrumentId) continue;
      const endpoint = new URL(
        `https://api.coingecko.com/api/v3/coins/${coin.id}/market_chart`,
      );
      endpoint.searchParams.set("vs_currency", "pln");
      endpoint.searchParams.set("days", "40");
      endpoint.searchParams.set("precision", "full");
      const response = await fetch(endpoint, {
        headers: { "x-cg-demo-api-key": coinGeckoKey },
      });
      if (!response.ok)
        throw new Error(`CoinGecko ${coin.ticker}: HTTP ${response.status}`);
      const chart = (await response.json()) as MarketChart;
      const days = new Map<
        string,
        {
          open: number;
          high: number;
          low: number;
          close: number;
          volume: number;
        }
      >();

      for (const [timestamp, price] of chart.prices ?? []) {
        if (!Number.isFinite(price) || price <= 0) continue;
        const date = new Date(timestamp).toISOString().slice(0, 10);
        if (!sessionDates.has(date)) continue;
        const candle = days.get(date);
        if (candle) {
          candle.high = Math.max(candle.high, price);
          candle.low = Math.min(candle.low, price);
          candle.close = price;
        } else {
          days.set(date, {
            open: price,
            high: price,
            low: price,
            close: price,
            volume: 0,
          });
        }
      }

      for (const [timestamp, volume] of chart.total_volumes ?? []) {
        const date = new Date(timestamp).toISOString().slice(0, 10);
        const candle = days.get(date);
        if (candle && Number.isFinite(volume))
          candle.volume = Math.max(0, Math.round(volume));
      }

      for (const [session_date, candle] of days) {
        upserts.push({ instrument_id: instrumentId, session_date, ...candle });
      }
    }

    if (upserts.length === 0)
      throw new Error(
        "CoinGecko nie zwrócił świec pasujących do sesji scenariusza",
      );
    const { error: saveError } = await admin
      .from("market_candles")
      .upsert(upserts, { onConflict: "instrument_id,session_date" });
    if (saveError) throw saveError;
    success = true;
    return json({
      syncedCandles: upserts.length,
      source: "CoinGecko",
      scenario: game.scenario_id,
    });
  } catch (error) {
    console.error("CoinGecko market sync failed:", error);
    return json(
      { error: error instanceof Error ? error.message : "Błąd synchronizacji" },
      500,
    );
  } finally {
    await userClient.rpc("finish_market_sync", { p_success: success });
  }
});
