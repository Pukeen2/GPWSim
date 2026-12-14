-- Transactional daily-session engine. This migration adds exactly one demo scenario.
-- Demo candles are synthetic and are not represented as historical crypto quotes.

create table if not exists public.scenario_sessions (
  scenario_id text not null,
  session_index integer not null check (session_index > 0),
  session_date date not null,
  primary key (scenario_id, session_index),
  unique (scenario_id, session_date)
);
alter table public.scenario_sessions enable row level security;
revoke all on public.scenario_sessions from anon,authenticated;

alter table public.orders
  add column if not exists reserved_amount numeric(18,2) not null default 0;
alter table public.positions alter column quantity type numeric(24,8) using quantity::numeric(24,8);
alter table public.orders alter column quantity type numeric(24,8) using quantity::numeric(24,8);
alter table public.trades alter column quantity type numeric(24,8) using quantity::numeric(24,8);
create index if not exists orders_instrument_status on public.orders(instrument_id,status);

create or replace function public.place_order(
  p_instrument uuid,
  p_side text,
  p_type text,
  p_quantity numeric,
  p_price numeric default null
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  u uuid := auth.uid();
  st public.game_state%rowtype;
  inst public.instruments%rowtype;
  pf public.portfolios%rowtype;
  held numeric;
  reserved numeric;
  reserved_cash numeric(18,2);
  reference_price numeric(18,4);
  amount numeric(18,2) := 0;
  new_order uuid;
begin
  if u is null then raise exception 'Zaloguj się, aby złożyć zlecenie'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity,8) then raise exception 'Ilość musi być dodatnia i mieć maksymalnie 8 miejsc po przecinku'; end if;
  if p_side not in ('buy','sell') or p_type not in ('market','limit','stop_loss','take_profit') then
    raise exception 'Nieprawidłowy typ zlecenia';
  end if;
  if p_type in ('stop_loss','take_profit') and p_side <> 'sell' then
    raise exception 'Stop Loss i Take Profit są zleceniami sprzedaży';
  end if;
  if (p_type='market' and p_price is not null) or (p_type<>'market' and (p_price is null or p_price<=0)) then
    raise exception 'Nieprawidłowa cena zlecenia';
  end if;

  select * into st from public.game_state where id=true for share;
  if not found or not st.is_active then raise exception 'Symulacja jest nieaktywna'; end if;
  select * into inst from public.instruments
    where id=p_instrument and active and tradable and type='crypto';
  if not found then raise exception 'Instrument nie jest dostępny do handlu'; end if;
  select close into reference_price from public.market_candles
    where instrument_id=p_instrument and (st.current_session_date is null or session_date<=st.current_session_date)
    order by session_date desc limit 1;

  -- Locking the portfolio serializes concurrent buys for the same account.
  select * into pf from public.portfolios where user_id=u for update;
  if not found then raise exception 'Nie znaleziono portfela'; end if;
  if p_side='buy' then
    reference_price := coalesce(p_price,reference_price);
    if reference_price is null then raise exception 'Brak ceny referencyjnej dla instrumentu'; end if;
    amount := round(reference_price*p_quantity,2);
    select coalesce(sum(reserved_amount),0) into reserved_cash from public.orders
      where user_id=u and side='buy' and status='pending';
    if pf.cash-reserved_cash < amount then raise exception 'Niewystarczające dostępne środki'; end if;
  else
    select quantity into held from public.positions
      where user_id=u and instrument_id=p_instrument for update;
    if not found then held:=0; end if;
    select coalesce(sum(quantity),0) into reserved from public.orders
      where user_id=u and instrument_id=p_instrument and side='sell' and status='pending';
    if held-reserved < p_quantity then raise exception 'Niewystarczająca liczba dostępnych kryptowalut'; end if;
  end if;

  insert into public.orders(user_id,instrument_id,side,order_type,quantity,limit_price,
                            submitted_session_index,reserved_amount)
  values(u,p_instrument,p_side,p_type,p_quantity,p_price,st.current_session_index,amount)
  returning id into new_order;
  return new_order;
end $$;
revoke all on function public.place_order(uuid,text,text,numeric,numeric) from public,anon;
grant execute on function public.place_order(uuid,text,text,numeric,numeric) to authenticated;

create or replace function public.cancel_order(p_order uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Zaloguj się'; end if;
  update public.orders set status='cancelled', reserved_amount=0
   where id=p_order and user_id=auth.uid() and status='pending';
  if not found then raise exception 'Nie znaleziono oczekującego zlecenia'; end if;
end $$;
revoke all on function public.cancel_order(uuid) from public,anon;
grant execute on function public.cancel_order(uuid) to authenticated;

create or replace function public.activate_scenario(p_scenario text, p_first_tick_delay interval default interval '5 minutes')
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare first_date date;
begin
  if coalesce(auth.role(),'') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'Tylko administrator może uruchomić scenariusz';
  end if;
  select session_date into first_date from public.scenario_sessions
    where scenario_id=p_scenario and session_index=1;
  if first_date is null then raise exception 'Scenariusz nie zawiera sesji'; end if;
  if exists (
    select 1 from public.scenario_sessions s
    where s.scenario_id=p_scenario and not exists (
      select 1 from public.market_candles c join public.instruments i on i.id=c.instrument_id
      where c.session_date=s.session_date and i.active and i.tradable and i.type='crypto'
    )
  ) then raise exception 'Scenariusz ma sesję bez świec dla instrumentów handlowalnych'; end if;
  if exists (select 1 from public.game_state where id=true and is_active) then
    raise exception 'Zatrzymaj bieżącą symulację przed zmianą scenariusza';
  end if;
  update public.game_state set scenario_id=p_scenario,current_session_index=0,
    current_session_date=null,next_tick_at=now()+p_first_tick_delay,is_active=true,updated_at=now()
    where id=true;
end $$;
revoke all on function public.activate_scenario(text,interval) from public,anon,authenticated;
grant execute on function public.activate_scenario(text,interval) to service_role;

-- The baseline schema defines this RPC with RETURNS boolean. PostgreSQL does not
-- allow CREATE OR REPLACE to change a function's return type, so drop it first.
drop function if exists public.process_market_tick();
create function public.process_market_tick() returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare
  st public.game_state%rowtype;
  target record;
  o record;
  candle public.market_candles%rowtype;
  pos public.positions%rowtype;
  pf public.portfolios%rowtype;
  fill_price numeric(18,4);
  processed integer := 0;
  loop_count integer := 0;
  gross numeric(18,2);
begin
  select * into st from public.game_state where id=true for update;
  if not found or not st.is_active or st.next_tick_at is null or st.next_tick_at>now() then return 0; end if;

  -- Catch up in order after downtime. The row lock makes concurrent invocations serialize.
  while st.is_active and st.next_tick_at<=now() loop
    loop_count := loop_count+1;
    if loop_count>500 then raise exception 'Nadrabianie przekroczyło limit 500 sesji'; end if;
    select session_index,session_date into target from public.scenario_sessions
      where scenario_id=st.scenario_id and session_index=st.current_session_index+1;
    if not found then
      update public.orders set status='expired',reserved_amount=0
        where status='pending' and submitted_session_index<=st.current_session_index;
      update public.game_state set is_active=false,next_tick_at=null,updated_at=now() where id=true;
      st.is_active := false;
      exit;
    end if;

    for o in
      select * from public.orders
       where status='pending' and submitted_session_index<target.session_index
       order by case order_type when 'stop_loss' then 0 when 'take_profit' then 1 else 2 end,
                created_at,id for update
    loop
      select * into candle from public.market_candles
        where instrument_id=o.instrument_id and session_date=target.session_date;
      if not found then continue; end if; -- no candle means no price and no fill
      fill_price := null;
      if o.order_type='market' then
        fill_price := candle.open;
      elsif o.order_type='limit' and o.side='buy' then
        if candle.open<=o.limit_price then fill_price:=candle.open;
        elsif candle.low<=o.limit_price then fill_price:=o.limit_price; end if;
      elsif o.order_type='limit' and o.side='sell' then
        if candle.open>=o.limit_price then fill_price:=candle.open;
        elsif candle.high>=o.limit_price then fill_price:=o.limit_price; end if;
      elsif o.order_type='stop_loss' and o.side='sell' then
        if candle.open<=o.limit_price then fill_price:=candle.open;
        elsif candle.low<=o.limit_price then fill_price:=o.limit_price; end if;
      elsif o.order_type='take_profit' and o.side='sell' then
        if candle.open>=o.limit_price then fill_price:=candle.open;
        elsif candle.high>=o.limit_price then fill_price:=o.limit_price; end if;
      end if;
      if fill_price is null then continue; end if;

      select * into pf from public.portfolios where user_id=o.user_id for update;
      if o.side='buy' then
        gross:=round(fill_price*o.quantity,2);
        if pf.cash<gross then
          update public.orders set status='rejected',reject_reason='Niewystarczające środki przy cenie wykonania',reserved_amount=0 where id=o.id;
          continue;
        end if;
        update public.portfolios set cash=cash-gross where id=pf.id;
        select * into pos from public.positions where user_id=o.user_id and instrument_id=o.instrument_id for update;
        if found then
          update public.positions set
            avg_price=round(((pos.quantity*pos.avg_price)+(o.quantity*fill_price))/(pos.quantity+o.quantity),4),
            quantity=pos.quantity+o.quantity
            where id=pos.id;
        else
          insert into public.positions(user_id,instrument_id,quantity,avg_price)
          values(o.user_id,o.instrument_id,o.quantity,fill_price);
        end if;
      else
        select * into pos from public.positions where user_id=o.user_id and instrument_id=o.instrument_id for update;
        if not found or pos.quantity<o.quantity then
          update public.orders set status='rejected',reject_reason='Brak kryptowalut przy cenie wykonania',reserved_amount=0 where id=o.id;
          continue;
        end if;
        gross:=round(fill_price*o.quantity,2);
        update public.portfolios set cash=cash+gross where id=pf.id;
        if pos.quantity=o.quantity then delete from public.positions where id=pos.id;
        else update public.positions set quantity=pos.quantity-o.quantity where id=pos.id; end if;
      end if;
      insert into public.trades(order_id,user_id,instrument_id,side,quantity,execution_price,session_date)
      values(o.id,o.user_id,o.instrument_id,o.side,o.quantity,fill_price,target.session_date);
      update public.orders set status='filled',executed_at=now(),reserved_amount=0 where id=o.id;
    end loop;

    insert into public.portfolio_snapshots(user_id,session_index,session_date,cash,equity,roi)
    select p.user_id,target.session_index,target.session_date,p.cash,
      round(p.cash+coalesce(sum(position_row.quantity*coalesce(px.close,0)),0),2),
      round(((p.cash+coalesce(sum(position_row.quantity*coalesce(px.close,0)),0)-p.initial_cash)/p.initial_cash)*100,6)
    from public.portfolios p left join public.positions position_row on position_row.user_id=p.user_id
    left join lateral (
      select c.close from public.market_candles c
      where c.instrument_id=position_row.instrument_id and c.session_date<=target.session_date
      order by c.session_date desc limit 1
    ) px on true
    group by p.user_id,p.cash,p.initial_cash
    on conflict(user_id,session_index) do update set session_date=excluded.session_date,
      cash=excluded.cash,equity=excluded.equity,roi=excluded.roi;

    update public.game_state set current_session_index=target.session_index,
      current_session_date=target.session_date,next_tick_at=next_tick_at+interval '5 minutes',updated_at=now()
      where id=true returning * into st;
    processed:=processed+1;
  end loop;
  return processed;
end $$;
revoke all on function public.process_market_tick() from public,anon,authenticated;
grant execute on function public.process_market_tick() to service_role;
