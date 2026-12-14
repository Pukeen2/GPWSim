-- Crypto Simulator v0.1. Market fixtures and values in the demo UI are synthetic.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  username text not null unique check (length(username) between 2 and 24),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete restrict,
  cash numeric(18,2) not null default 100000 check (cash >= 0), initial_cash numeric(18,2) not null default 100000 check (initial_cash = 100000), created_at timestamptz not null default now()
);
create table if not exists public.instruments (
  id uuid primary key default gen_random_uuid(), ticker text not null unique, name text not null,
  type text not null check (type in ('crypto','index')), exchange text not null default 'CRYPTO', currency text not null default 'PLN',
  tradable boolean not null default false, active boolean not null default true
);
create table if not exists public.market_candles (
  id bigint generated always as identity primary key, instrument_id uuid not null references public.instruments(id),
  session_date date not null, open numeric(18,4) not null check(open>0), high numeric(18,4) not null check(high>0),
  low numeric(18,4) not null check(low>0), close numeric(18,4) not null check(close>0), volume bigint not null check(volume>=0),
  unique(instrument_id,session_date), check(high>=greatest(open,close,low)), check(low<=least(open,close,high))
);
create table if not exists public.game_state (
  id boolean primary key default true check(id), scenario_id text not null default 'demo', current_session_index integer not null default 0,
  current_session_date date, next_tick_at timestamptz, is_active boolean not null default false, updated_at timestamptz not null default now()
);
insert into public.game_state(id) values(true) on conflict do nothing;
create table if not exists public.positions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
  instrument_id uuid not null references public.instruments(id), quantity numeric(24,8) not null check(quantity>0), avg_price numeric(18,4) not null check(avg_price>0),
  stop_loss numeric(18,4), take_profit numeric(18,4), unique(user_id,instrument_id)
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
  instrument_id uuid not null references public.instruments(id), side text not null check(side in ('buy','sell')),
  order_type text not null check(order_type in ('market','limit','stop_loss','take_profit')), quantity numeric(24,8) not null check(quantity>0),
  limit_price numeric(18,4), status text not null default 'pending' check(status in ('pending','filled','cancelled','rejected','expired')),
  submitted_session_index integer not null, created_at timestamptz not null default now(), executed_at timestamptz, reject_reason text,
  check ((order_type='market' and limit_price is null) or (order_type<>'market' and limit_price>0))
);
create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(), order_id uuid not null unique references public.orders(id),
  user_id uuid not null references auth.users(id), instrument_id uuid not null references public.instruments(id), side text not null,
  quantity numeric(24,8) not null check(quantity>0), execution_price numeric(18,4) not null check(execution_price>0), session_date date not null, created_at timestamptz not null default now()
);
create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  instrument_id uuid not null references public.instruments(id), created_at timestamptz not null default now(), unique(user_id,instrument_id)
);
create table if not exists public.portfolio_snapshots (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id), session_index integer not null,
  session_date date not null, cash numeric(18,2) not null, equity numeric(18,2) not null, roi numeric(12,6) not null, unique(user_id,session_index)
);
create table if not exists public.login_snapshots (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id), portfolio_value numeric(18,2) not null, captured_at timestamptz not null default now()
);
create index if not exists candles_instrument_session on public.market_candles(instrument_id,session_date);
create index if not exists orders_status_session on public.orders(status,submitted_session_index);
create index if not exists orders_user_created on public.orders(user_id,created_at desc);
create index if not exists trades_user_created on public.trades(user_id,created_at desc);
create index if not exists snapshots_user_session on public.portfolio_snapshots(user_id,session_index);

create or replace function public.on_signup() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  insert into public.profiles(id,username) values(new.id,coalesce(nullif(new.raw_user_meta_data->>'username',''),split_part(new.email,'@',1)||'_'||substr(new.id::text,1,6)));
  insert into public.portfolios(user_id) values(new.id);
  return new;
end $$;
drop trigger if exists create_profile_and_portfolio on auth.users;
create trigger create_profile_and_portfolio after insert on auth.users for each row execute function public.on_signup();

alter table public.profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.instruments enable row level security;
alter table public.market_candles enable row level security;
alter table public.game_state enable row level security;
alter table public.positions enable row level security;
alter table public.orders enable row level security;
alter table public.trades enable row level security;
alter table public.watchlist enable row level security;
alter table public.portfolio_snapshots enable row level security;
alter table public.login_snapshots enable row level security;
create policy "public instrument reads" on public.instruments for select to authenticated using(active);
create policy "public candle reads" on public.market_candles for select to authenticated using(true);
create policy "public game reads" on public.game_state for select to authenticated using(true);
create policy "users read public usernames" on public.profiles for select to authenticated using(true);
create policy "users update own profile" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy "users read own portfolio" on public.portfolios for select to authenticated using(user_id=auth.uid());
create policy "users read own positions" on public.positions for select to authenticated using(user_id=auth.uid());
create policy "users read own orders" on public.orders for select to authenticated using(user_id=auth.uid());
create policy "users read own trades" on public.trades for select to authenticated using(user_id=auth.uid());
create policy "users read own watchlist" on public.watchlist for select to authenticated using(user_id=auth.uid());
create policy "users add own watchlist" on public.watchlist for insert to authenticated with check(user_id=auth.uid());
create policy "users remove own watchlist" on public.watchlist for delete to authenticated using(user_id=auth.uid());
create policy "users read own snapshots" on public.portfolio_snapshots for select to authenticated using(user_id=auth.uid());
create policy "users read own login snapshots" on public.login_snapshots for select to authenticated using(user_id=auth.uid());
revoke insert,update,delete on public.portfolios,public.positions,public.orders,public.trades,public.market_candles,public.game_state from anon,authenticated;
revoke all on function public.on_signup() from public,anon,authenticated;

create or replace function public.place_order(p_instrument uuid,p_side text,p_type text,p_quantity numeric,p_price numeric default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); st public.game_state%rowtype; i public.instruments%rowtype; pf public.portfolios%rowtype; held numeric; reserved numeric; reserved_cash numeric; est numeric; order_id uuid;
begin
 if u is null then raise exception 'Zaloguj się, aby złożyć zlecenie'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity<>round(p_quantity,8) then raise exception 'Ilość musi być dodatnia i mieć maksymalnie 8 miejsc po przecinku'; end if;
 if p_side not in ('buy','sell') or p_type not in ('market','limit','stop_loss','take_profit') then raise exception 'Nieprawidłowy typ zlecenia'; end if;
 select * into st from public.game_state where id=true;
 if not st.is_active then raise exception 'Symulacja jest nieaktywna'; end if;
 select * into i from public.instruments where id=p_instrument and active and tradable and type='crypto';
 if not found then raise exception 'Instrument nie jest dostępny do handlu'; end if;
 if (p_type='market' and p_price is not null) or (p_type<>'market' and (p_price is null or p_price<=0)) then raise exception 'Nieprawidłowa cena zlecenia'; end if;
 select * into pf from public.portfolios where user_id=u for update;
 if p_side='buy' then
   select coalesce(sum(case when order_type='market' then mc.open else limit_price end * quantity),0) into reserved
   from public.orders o left join lateral(select open from public.market_candles c where c.instrument_id=o.instrument_id order by session_date desc limit 1) mc on true
   where o.user_id=u and o.side='buy' and o.status='pending';
   est:=coalesce(p_price,(select open from public.market_candles where instrument_id=p_instrument order by session_date desc limit 1));
   if est is null or pf.cash-reserved < est*p_quantity then raise exception 'Niewystarczające dostępne środki'; end if;
 else
   select coalesce(sum(quantity),0) into held from public.positions where user_id=u and instrument_id=p_instrument;
   select coalesce(sum(quantity),0) into reserved from public.orders where user_id=u and instrument_id=p_instrument and side='sell' and status='pending';
   if held-reserved<p_quantity then raise exception 'Niewystarczająca liczba dostępnych kryptowalut'; end if;
 end if;
 insert into public.orders(user_id,instrument_id,side,order_type,quantity,limit_price,submitted_session_index)
 values(u,p_instrument,p_side,p_type,p_quantity,p_price,st.current_session_index) returning id into order_id;
 return order_id;
end $$;
revoke all on function public.place_order(uuid,text,text,numeric,numeric) from public,anon;
grant execute on function public.place_order(uuid,text,text,numeric,numeric) to authenticated;

create or replace function public.cancel_order(p_order uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'Zaloguj się'; end if;
 update public.orders set status='cancelled' where id=p_order and user_id=auth.uid() and status='pending';
 if not found then raise exception 'Nie znaleziono oczekującego zlecenia'; end if;
end $$;
revoke all on function public.cancel_order(uuid) from public,anon;
grant execute on function public.cancel_order(uuid) to authenticated;

-- Scheduler must call this RPC on a trusted service_role connection every minute.
-- Full tick engine is intentionally not enabled until an authorized candle scenario is loaded.
create or replace function public.process_market_tick() returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare st public.game_state%rowtype;
begin
 select * into st from public.game_state where id=true for update;
 if not found or not st.is_active or st.next_tick_at is null or st.next_tick_at>now() then return false; end if;
 raise exception 'Tick paused: load licensed/synthetic candles and configure scenario processor before activation';
end $$;
revoke all on function public.process_market_tick() from public,anon,authenticated;
grant execute on function public.process_market_tick() to service_role;
