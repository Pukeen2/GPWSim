alter table public.profiles
  add column if not exists show_in_leaderboard boolean not null default true;

drop function if exists public.get_leaderboard(integer);
create function public.get_leaderboard(p_limit integer default 100)
returns table (
  username text,
  portfolio_value numeric,
  roi numeric,
  result numeric,
  is_self boolean
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with latest as (
    select distinct on (s.user_id)
      s.user_id,
      s.equity,
      s.roi
    from public.portfolio_snapshots s
    order by s.user_id, s.session_index desc
  )
  select
    pr.username,
    coalesce(latest.equity, p.initial_cash)::numeric,
    coalesce(latest.roi, 0)::numeric,
    (coalesce(latest.equity, p.initial_cash) - p.initial_cash)::numeric,
    pr.id = auth.uid()
  from public.profiles pr
  join public.portfolios p on p.user_id = pr.id
  left join latest on latest.user_id = pr.id
  where pr.show_in_leaderboard
  order by coalesce(latest.equity, p.initial_cash) desc, pr.username asc
  limit greatest(1, least(coalesce(p_limit, 100), 200));
$$;

revoke all on function public.get_leaderboard(integer) from public, anon;
grant execute on function public.get_leaderboard(integer) to authenticated;
