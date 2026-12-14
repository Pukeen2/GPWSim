-- Synthetic 24/7 crypto candles for local development only. No live market data.
insert into public.instruments(ticker,name,type,exchange,currency,tradable,active) values
  ('BTC','Bitcoin','crypto','CRYPTO','PLN',true,true),
  ('ETH','Ethereum','crypto','CRYPTO','PLN',true,true),
  ('SOL','Solana','crypto','CRYPTO','PLN',true,true),
  ('XRP','XRP','crypto','CRYPTO','PLN',true,true),
  ('BNB','BNB','crypto','CRYPTO','PLN',true,true),
  ('DOGE','Dogecoin','crypto','CRYPTO','PLN',true,true),
  ('ADA','Cardano','crypto','CRYPTO','PLN',true,true),
  ('DOT','Polkadot','crypto','CRYPTO','PLN',true,true)
on conflict (ticker) do update set name=excluded.name,type=excluded.type,
  exchange=excluded.exchange,currency=excluded.currency,tradable=excluded.tradable,active=true;

update public.orders set status='cancelled',reserved_amount=0,
  reject_reason='Scenariusz syntetyczny został załadowany ponownie'
where status='pending';
delete from public.market_candles where instrument_id in (
  select id from public.instruments where ticker in ('BTC','ETH','SOL','XRP','BNB','DOGE','ADA','DOT')
);
delete from public.scenario_sessions where scenario_id='synthetic-demo';

insert into public.scenario_sessions(scenario_id,session_index,session_date)
select 'synthetic-demo',n,current_date-40+n
from generate_series(1,40) as n
on conflict do nothing;

with instruments as (
  select id,ticker,case ticker
    when 'BTC' then 382500::numeric when 'ETH' then 14320 when 'SOL' then 628 when 'XRP' then 8.16
    when 'BNB' then 2360 when 'DOGE' then 1.12 when 'ADA' then 1.74 else 24.8 end as base_price,
    row_number() over(order by ticker)::numeric as ticker_wave
  from public.instruments where ticker in ('BTC','ETH','SOL','XRP','BNB','DOGE','ADA','DOT')
), candles as (
  select i.id,i.ticker,s.session_index,s.session_date,i.base_price,i.ticker_wave,
    (i.base_price*(1+0.0008*s.session_index+0.018*sin(s.session_index*0.47+i.ticker_wave)))::numeric(18,4) as close_price,
    (i.base_price*(1+0.0008*greatest(s.session_index-1,0)+0.018*sin(greatest(s.session_index-1,0)*0.47+i.ticker_wave))*(1+0.005*cos(s.session_index*0.31+i.ticker_wave)))::numeric(18,4) as open_price
  from instruments i cross join public.scenario_sessions s where s.scenario_id='synthetic-demo'
), ohlc as (
  select *,greatest(open_price,close_price)*(1+0.009) as high_price,
    least(open_price,close_price)*(1-0.009) as low_price
  from candles
)
insert into public.market_candles(instrument_id,session_date,open,high,low,close,volume)
select id,session_date,open_price,high_price,low_price,close_price,
  (50000+session_index*1370+ticker_wave*901)::bigint
from ohlc
on conflict(instrument_id,session_date) do update set open=excluded.open,high=excluded.high,
  low=excluded.low,close=excluded.close,volume=excluded.volume;

update public.game_state set scenario_id='synthetic-demo',current_session_index=0,
  current_session_date=null,next_tick_at=null,is_active=false,updated_at=now() where id=true;
