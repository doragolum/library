-- Лічильник для планера (20.12.2026, її «Зливати з лічильником»): продані фігурки не рахуються в «є».
-- Змінюється лише функція figures_summary(); таблиці й дані не змінюються, права ті самі.
create or replace function figures_summary()
returns table (have int, want int, soon int)
language sql stable security definer set search_path = public as $$
  select count(*) filter (where status = 'have' and sell_stage is distinct from 'sold' and sold_on is null)::int,
         count(*) filter (where status = 'want')::int,
         count(*) filter (where status = 'soon')::int
  from figures where owner_id = 1;
$$;
revoke all on function figures_summary() from public;
grant execute on function figures_summary() to anon, authenticated, service_role;

insert into log (owner_id, action, title, author, details)
values (1, '🧱 Фанко: лічильник без проданих', '', '', 'figures_summary(): у «є» не рахуються продані (sell_stage = sold або є sold_on)');
