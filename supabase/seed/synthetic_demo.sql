-- Explicitly synthetic fixture data for development only. Never publish as GPW history.
insert into public.instruments(ticker,name,type,exchange,currency,tradable,active) values
  ('SCDR','DEMO · CD PROJEKT','stock','GPW','PLN',true,true),
  ('SDNP','DEMO · DINO POLSKA','stock','GPW','PLN',true,true),
  ('SPKN','DEMO · ORLEN','stock','GPW','PLN',true,true),
  ('SALE','DEMO · ALLEGRO','stock','GPW','PLN',true,true),
  ('SKGH','DEMO · KGHM','stock','GPW','PLN',true,true),
  ('SPEO','DEMO · BANK PEKAO','stock','GPW','PLN',true,true),
  ('SPZU','DEMO · PZU','stock','GPW','PLN',true,true),
  ('SLPP','DEMO · LPP','stock','GPW','PLN',true,true)
on conflict (ticker) do update set name=excluded.name,type=excluded.type,
  exchange=excluded.exchange,currency=excluded.currency,tradable=true,active=true;

insert into public.scenario_sessions(scenario_id,session_index,session_date)
select 'synthetic-demo',row_number() over(order by d)::integer,d::date
from generate_series(date '2025-01-02',date '2025-04-30',interval '1 day') d
where extract(isodow from d) between 1 and 5
order by d
limit 40
on conflict (scenario_id,session_index) do update set session_date=excluded.session_date;

with instruments as (
  select id,ticker,case ticker
    when 'SCDR' then 185::numeric when 'SDNP' then 420 when 'SPKN' then 65 when 'SALE' then 33
    when 'SKGH' then 140 when 'SPEO' then 170 when 'SPZU' then 48 else 15800 end as base_price,
    row_number() over(order by ticker)::numeric as ticker_wave
  from public.instruments where ticker in ('SCDR','SDNP','SPKN','SALE','SKGH','SPEO','SPZU','SLPP')
), generated as (
  select i.id,i.ticker,s.session_index,s.session_date,i.base_price,i.ticker_wave,
    (i.base_price*(1+0.0008*s.session_index+0.018*sin(s.session_index*0.47+i.ticker_wave)))::numeric(18,4) as close_price,
    (i.base_price*(1+0.0008*greatest(s.session_index-1,0)+0.018*sin(greatest(s.session_index-1,0)*0.47+i.ticker_wave))*(1+0.005*cos(s.session_index*0.31+i.ticker_wave)))::numeric(18,4) as open_price
  from instruments i cross join public.scenario_sessions s
  where s.scenario_id='synthetic-demo'
), candles as (
  select id,session_date,
    open_price as open,
    (greatest(open_price,close_price)*1.014)::numeric(18,4) as high,
    (least(open_price,close_price)*0.986)::numeric(18,4) as low,
    close_price as close,
    (50000+session_index*1370+ticker_wave*901)::bigint as volume
  from generated
)
insert into public.market_candles(instrument_id,session_date,open,high,low,close,volume)
select id,session_date,open,high,low,close,volume from candles
on conflict(instrument_id,session_date) do update set open=excluded.open,high=excluded.high,
  low=excluded.low,close=excluded.close,volume=excluded.volume;

update public.game_state set scenario_id='synthetic-demo',current_session_index=0,
  current_session_date=null,next_tick_at=null,is_active=false,updated_at=now() where id=true;
