-- «Фанко» у Нуклі (20.12.2026, макет «Фанко у Нуклі» погодила Даша: «усе одразу»).
-- Лише нове: таблиці figures і figure_series, функція figures_summary(), приватна папка figures для фото.
-- Наявні таблиці й записи не змінюються, колекція сюди не вноситься.

-- Серії фігурок: щоб показувати «зібрано 8 з 15», як у серій книжок.
create table if not exists figure_series (
  id         bigint generated always as identity primary key,
  owner_id   bigint not null default 1 references app_users(id),
  name       text not null,
  franchise  text,
  total      int check (total is null or total > 0),   -- скільки всього фігурок у серії
  fetched_at timestamptz,                               -- коли «всього» оновлено з інтернету
  created_at timestamptz not null default now()
);
create index if not exists figure_series_owner_idx on figure_series(owner_id, name);
alter table figure_series enable row level security;

-- Фігурки та іграшки: один рядок на одну фігурку — і та, що є, і та, що хочу, і анонс.
create table if not exists figures (
  id           bigint generated always as identity primary key,
  owner_id     bigint not null default 1 references app_users(id),
  kind         text not null default 'funko' check (kind in ('funko','toy')),
  status       text not null default 'have' check (status in ('have','want','soon','way')),
  name         text not null,
  number       text,                                    -- номер Funko: «76», «221», «SE»
  series_id    bigint references figure_series(id),
  franchise    text,                                    -- Harry Potter, Disney…
  exclusive    text,                                    -- ексклюзив і магазин: «Funko Shop», «Amazon»
  variant      text,                                    -- chase, flocked, glow…
  release_date date,
  release_note text,                                    -- «весна 2027», якщо точної дати немає
  price        numeric,
  currency     text not null default 'EUR',
  shop         text,                                    -- де купила
  bought_on    date,
  photo        text,                                    -- шлях у приватній папці figures (фото коробки)
  photo2       text,                                    -- фото без коробки
  place_id     bigint references places(id),            -- місто / шафа / полиця — ті самі, що в книжок
  shelf_note   text,                                    -- «2, зліва»
  box          text check (box in ('yes','no','damaged')),
  ttn          text,
  note         text,
  source       text,                                    -- звідки дані: фото / голос / текст / вручну
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists figures_owner_status_idx on figures(owner_id, status);
create index if not exists figures_owner_series_idx on figures(owner_id, series_id);
alter table figures enable row level security;
-- RLS без політик, як в усіх таблицях: читає й пише лише функція figures (службовий ключ).

-- Лічильник для планера: три числа власниці (є, хочу, скоро). Більше нічого з бази не видно.
create or replace function figures_summary()
returns table (have int, want int, soon int)
language sql stable security definer set search_path = public as $$
  select count(*) filter (where status = 'have')::int,
         count(*) filter (where status = 'want')::int,
         count(*) filter (where status = 'soon')::int
  from figures where owner_id = 1;
$$;
revoke all on function figures_summary() from public;
grant execute on function figures_summary() to anon, authenticated, service_role;

-- Приватна папка для фото коробок (не публічна: фото видно лише через тимчасові посилання з функції figures).
insert into storage.buckets (id, name, public) values ('figures', 'figures', false) on conflict (id) do nothing;

insert into log (action, details, owner_id) values ('🧱 Фанко: нові таблиці',
  'Додано figures, figure_series, figures_summary(), приватну папку figures. Наявні таблиці й записи не змінено. Погоджено 20.12.', 1);
