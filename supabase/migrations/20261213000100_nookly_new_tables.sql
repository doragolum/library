-- Новий «Нуклі» (13.12.2026, межі погодила Даша: «лише нові таблиці; наявні книжки й записи не змінювати, нічого не видаляти»).
-- Чотири нові таблиці: примірники, продажі, план читання, Book Battle. Старі таблиці не змінюються.

-- Примірники: коли однієї книги є кілька фізичних примірників (перший наклад з помилкою, пошкоджений при доставці тощо).
create table if not exists book_copies (
  id         bigint generated always as identity primary key,
  owner_id   bigint not null default 1 references app_users(id),
  book_id    bigint not null references books(id),
  place_id   bigint references places(id),
  note       text,                         -- «перший наклад, з помилкою»
  condition  text,                         -- як нова / дуже добрий / добрий / пошкоджена
  plan       text check (plan in ('keep','sell','parcel','compare')),
  created_at timestamptz not null default now()
);
create index if not exists book_copies_owner_book_idx on book_copies(owner_id, book_id);
alter table book_copies enable row level security;

-- Продажі (Vinted тощо): окремо від books, щоб не змінювати наявні записи; книга чи ціла серія.
create table if not exists sales (
  id         bigint generated always as identity primary key,
  owner_id   bigint not null default 1 references app_users(id),
  book_id    bigint references books(id),
  series_id  bigint references series(id),
  copy_id    bigint references book_copies(id),
  title      text not null,
  price      numeric,
  currency   text not null default 'EUR',
  platform   text default 'Vinted',
  condition  text,
  status     text not null default 'listed' check (status in ('listed','sold')),
  sold_on    date,
  created_at timestamptz not null default now()
);
create index if not exists sales_owner_idx on sales(owner_id, created_at desc);
alter table sales enable row level security;

-- План читання: книга → місяць (РРРР-ММ). Одна книга — один місяць.
create table if not exists reading_plan (
  owner_id   bigint not null default 1 references app_users(id),
  book_id    bigint not null references books(id),
  month      text not null check (month ~ '^\d{4}-\d{2}$'),
  created_at timestamptz not null default now(),
  primary key (owner_id, book_id)
);
alter table reading_plan enable row level security;

-- Book Battle: найкраща / найгірша книга року. slot: m1..m12 (місяці), q1..q4, h1, h2, y.
create table if not exists battle_picks (
  owner_id   bigint not null default 1 references app_users(id),
  year       int not null,
  kind       text not null check (kind in ('best','worst')),
  slot       text not null check (slot ~ '^(m([1-9]|1[0-2])|q[1-4]|h[12]|y)$'),
  book_id    bigint not null references books(id),
  updated_at timestamptz not null default now(),
  primary key (owner_id, year, kind, slot)
);
alter table battle_picks enable row level security;

-- Перенести вже наявний план (books.plan_month) у нову таблицю: лише копія, books не змінюється.
insert into reading_plan (owner_id, book_id, month)
select owner_id, id, plan_month from books where plan_month ~ '^\d{4}-\d{2}$'
on conflict do nothing;

insert into log (action, details, owner_id) values ('🧱 Новий «Нуклі»: нові таблиці',
  'Додано book_copies, sales, reading_plan, battle_picks. Наявні таблиці й записи не змінено. Погоджено 13.12.', 1);
