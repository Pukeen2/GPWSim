-- Converts the existing demo catalog and trade quantities to fractional crypto.
-- Safe to apply to the existing simulator; account balances and history are retained.
begin;

alter table public.instruments alter column exchange set default 'CRYPTO';
alter table public.instruments drop constraint if exists instruments_type_check;
alter table public.instruments add constraint instruments_type_check check (type in ('crypto','index'));
update public.instruments set
  ticker = case ticker
    when 'SCDR' then 'BTC' when 'SDNP' then 'ETH' when 'SPKN' then 'SOL' when 'SALE' then 'XRP'
    when 'SKGH' then 'BNB' when 'SPEO' then 'DOGE' when 'SPZU' then 'ADA' when 'SLPP' then 'DOT'
    else ticker end,
  name = case ticker
    when 'SCDR' then 'Bitcoin' when 'SDNP' then 'Ethereum' when 'SPKN' then 'Solana' when 'SALE' then 'XRP'
    when 'SKGH' then 'BNB' when 'SPEO' then 'Dogecoin' when 'SPZU' then 'Cardano' when 'SLPP' then 'Polkadot'
    else name end,
  exchange = 'CRYPTO', type = 'crypto', currency = 'PLN'
where ticker in ('SCDR','SDNP','SPKN','SALE','SKGH','SPEO','SPZU','SLPP');

alter table public.positions alter column quantity type numeric(24,8) using quantity::numeric(24,8);
alter table public.orders alter column quantity type numeric(24,8) using quantity::numeric(24,8);
alter table public.trades alter column quantity type numeric(24,8) using quantity::numeric(24,8);

create table if not exists public.market_sync_state (
  id boolean primary key default true check (id),
  last_synced_at timestamptz,
  locked_until timestamptz,
  locked_by uuid
);
alter table public.market_sync_state add column if not exists locked_by uuid;
insert into public.market_sync_state(id) values (true) on conflict do nothing;
alter table public.market_sync_state enable row level security;
revoke all on public.market_sync_state from anon, authenticated;

create or replace function public.claim_market_sync()
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare claimed integer;
begin
  if auth.uid() is null then raise exception 'Zaloguj się, aby synchronizować rynek'; end if;
  if exists (select 1 from public.game_state where id=true and is_active) then
    raise exception 'Zatrzymaj symulację przed synchronizacją danych';
  end if;
  update public.market_sync_state
  set locked_until=now()+interval '10 minutes', locked_by=auth.uid()
  where id=true and (locked_until is null or locked_until<now())
    and (last_synced_at is null or last_synced_at<now()-interval '6 hours');
  get diagnostics claimed = row_count;
  return claimed = 1;
end $$;
revoke all on function public.claim_market_sync() from public,anon;
grant execute on function public.claim_market_sync() to authenticated;

create or replace function public.finish_market_sync(p_success boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Zaloguj się'; end if;
  update public.market_sync_state set
    last_synced_at=case when p_success then now() else last_synced_at end,
    locked_until=null,locked_by=null where id=true and locked_by=auth.uid();
end $$;
revoke all on function public.finish_market_sync(boolean) from public,anon;
grant execute on function public.finish_market_sync(boolean) to authenticated;

grant select on public.game_state, public.instruments, public.scenario_sessions to service_role;
grant select, insert, update on public.market_candles to service_role;
grant usage, select on sequence public.market_candles_id_seq to service_role;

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
    select 1 from public.scenario_sessions s where s.scenario_id=p_scenario and not exists (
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

drop function if exists public.place_order(uuid,text,text,integer,numeric);
drop function if exists public.place_order(uuid,text,text,numeric,numeric);
create function public.place_order(
  p_instrument uuid, p_side text, p_type text, p_quantity numeric, p_price numeric default null
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare
  u uuid := auth.uid(); st public.game_state%rowtype; inst public.instruments%rowtype;
  pf public.portfolios%rowtype; held numeric; reserved numeric; reserved_cash numeric(18,2);
  reference_price numeric(18,4); amount numeric(18,2) := 0; new_order uuid;
begin
  if u is null then raise exception 'Zaloguj się, aby złożyć zlecenie'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity,8) then
    raise exception 'Ilość musi być dodatnia i mieć maksymalnie 8 miejsc po przecinku';
  end if;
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
  select * into inst from public.instruments where id=p_instrument and active and tradable and type='crypto';
  if not found then raise exception 'Instrument nie jest dostępny do handlu'; end if;
  select close into reference_price from public.market_candles
    where instrument_id=p_instrument and (st.current_session_date is null or session_date<=st.current_session_date)
    order by session_date desc limit 1;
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
    select quantity into held from public.positions where user_id=u and instrument_id=p_instrument for update;
    if not found then held:=0; end if;
    select coalesce(sum(quantity),0) into reserved from public.orders
      where user_id=u and instrument_id=p_instrument and side='sell' and status='pending';
    if held-reserved < p_quantity then raise exception 'Niewystarczająca liczba dostępnych kryptowalut'; end if;
  end if;
  insert into public.orders(user_id,instrument_id,side,order_type,quantity,limit_price,submitted_session_index,reserved_amount)
  values(u,p_instrument,p_side,p_type,p_quantity,p_price,st.current_session_index,amount) returning id into new_order;
  return new_order;
end $$;
revoke all on function public.place_order(uuid,text,text,numeric,numeric) from public,anon;
grant execute on function public.place_order(uuid,text,text,numeric,numeric) to authenticated;

create or replace function public.set_position_targets(
  p_instrument uuid, p_stop_loss numeric default null, p_take_profit numeric default null
) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare current_price numeric; held numeric; session_no integer; target_order uuid;
begin
  if auth.uid() is null then raise exception 'Zaloguj się'; end if;
  if (p_stop_loss is not null and p_stop_loss<=0) or (p_take_profit is not null and p_take_profit<=0) then
    raise exception 'Poziomy zleceń muszą być dodatnie';
  end if;
  select close into current_price from public.market_candles
    where instrument_id=p_instrument order by session_date desc limit 1;
  if p_stop_loss is not null and p_take_profit is not null and p_stop_loss>=p_take_profit then
    raise exception 'Stop Loss musi być niżej niż Take Profit';
  end if;
  if p_stop_loss is not null and current_price is not null and p_stop_loss>=current_price then
    raise exception 'Stop Loss musi być niżej od bieżącej ceny';
  end if;
  if p_take_profit is not null and current_price is not null and p_take_profit<=current_price then
    raise exception 'Take Profit musi być wyżej od bieżącej ceny';
  end if;
  update public.positions set stop_loss=p_stop_loss,take_profit=p_take_profit
    where user_id=auth.uid() and instrument_id=p_instrument returning quantity into held;
  if not found then raise exception 'Nie znaleziono pozycji'; end if;
  select current_session_index into session_no from public.game_state where id=true;
  if p_stop_loss is null then
    update public.orders set status='cancelled',reserved_amount=0 where user_id=auth.uid()
      and instrument_id=p_instrument and side='sell' and order_type='stop_loss' and status='pending';
  else
    select id into target_order from public.orders where user_id=auth.uid() and instrument_id=p_instrument
      and side='sell' and order_type='stop_loss' and status='pending' order by created_at desc limit 1 for update;
    if target_order is null then
      insert into public.orders(user_id,instrument_id,side,order_type,quantity,limit_price,status,submitted_session_index)
      values(auth.uid(),p_instrument,'sell','stop_loss',held,p_stop_loss,'pending',coalesce(session_no,0));
    else
      update public.orders set quantity=held,limit_price=p_stop_loss where id=target_order;
    end if;
  end if;
  target_order:=null;
  if p_take_profit is null then
    update public.orders set status='cancelled',reserved_amount=0 where user_id=auth.uid()
      and instrument_id=p_instrument and side='sell' and order_type='take_profit' and status='pending';
  else
    select id into target_order from public.orders where user_id=auth.uid() and instrument_id=p_instrument
      and side='sell' and order_type='take_profit' and status='pending' order by created_at desc limit 1 for update;
    if target_order is null then
      insert into public.orders(user_id,instrument_id,side,order_type,quantity,limit_price,status,submitted_session_index)
      values(auth.uid(),p_instrument,'sell','take_profit',held,p_take_profit,'pending',coalesce(session_no,0));
    else
      update public.orders set quantity=held,limit_price=p_take_profit where id=target_order;
    end if;
  end if;
end $$;
revoke all on function public.set_position_targets(uuid,numeric,numeric) from public,anon;
grant execute on function public.set_position_targets(uuid,numeric,numeric) to authenticated;

create or replace function public.capture_login_snapshot()
returns table(previous_value numeric,current_value numeric,change_amount numeric,change_percent numeric)
language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); current_total numeric(18,2); previous_total numeric(18,2);
begin
  if u is null then raise exception 'Zaloguj się'; end if;
  select round(p.cash+coalesce(sum(pos.quantity*coalesce(px.close,0)),0),2) into current_total
  from public.portfolios p left join public.positions pos on pos.user_id=p.user_id
  left join lateral (select close from public.market_candles c where c.instrument_id=pos.instrument_id
    order by c.session_date desc limit 1) px on true
  where p.user_id=u group by p.cash;
  select ls.portfolio_value into previous_total from public.login_snapshots ls
    where ls.user_id=u order by ls.captured_at desc limit 1;
  insert into public.login_snapshots(user_id,portfolio_value) values(u,coalesce(current_total,0));
  return query select previous_total,coalesce(current_total,0),
    case when previous_total is null then null else coalesce(current_total,0)-previous_total end,
    case when previous_total is null or previous_total=0 then null
      else ((coalesce(current_total,0)-previous_total)/previous_total)*100 end;
end $$;
revoke all on function public.capture_login_snapshot() from public,anon;
grant execute on function public.capture_login_snapshot() to authenticated;

commit;
