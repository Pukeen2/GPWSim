-- Enable pg_cron in Dashboard > Integrations > Cron (or Database > Extensions) first.
-- Calling the processor every minute is intentional: it checks the authoritative
-- next_tick_at in game_state and advances only when a five-minute tick is due.
select cron.schedule(
  'crypto-simulator-tick',
  '* * * * *',
  'select public.process_market_tick();'
);
