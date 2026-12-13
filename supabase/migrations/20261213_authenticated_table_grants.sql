-- Supabase RLS policies filter rows, but authenticated clients also need
-- PostgreSQL table privileges before those policies can take effect.
grant usage on schema public to authenticated;

grant select on table
  public.profiles,
  public.portfolios,
  public.instruments,
  public.market_candles,
  public.game_state,
  public.positions,
  public.orders,
  public.trades,
  public.watchlist,
  public.portfolio_snapshots,
  public.login_snapshots
to authenticated;

-- Direct writes are only needed for a user's profile and watchlist. Orders,
-- trades, balances and positions remain writable only through trusted RPCs.
grant update on table public.profiles to authenticated;
grant insert, delete on table public.watchlist to authenticated;

-- Keep public/anonymous API access disabled for account and simulation data.
revoke all on table
  public.profiles,
  public.portfolios,
  public.instruments,
  public.market_candles,
  public.game_state,
  public.positions,
  public.orders,
  public.trades,
  public.watchlist,
  public.portfolio_snapshots,
  public.login_snapshots
from anon;
