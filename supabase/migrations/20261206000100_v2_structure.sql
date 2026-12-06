-- Новий Nookly, крок 2 (06.12.2026, погоджено: «Можна міняти структуру бази — так»).
-- Лише ДОДАЄ таблиці й колонки поруч зі старими. Старий сайт і функції працюють як раніше; нічого не видаляється.
-- Заповнення нових таблиць — окремими кроками, злиття дублів — лише після її «так» на список.

-- Автори: одна людина = один запис, варіанти написання в aliases («Джулія Квін» = «Джулія Куїнн»).
create table authors (
  id         bigint generated always as identity primary key,
  owner_id   bigint not null default 1 references app_users(id),
  name       text not null,
  aliases    text[] not null default '{}',
  created_at timestamptz not null default now()
);
create unique index authors_owner_name_idx on authors(owner_id, lower(name));
alter table authors enable row level security;

-- Книга ↔ автори (у книги може бути кілька авторів, порядок важливий).
create table book_authors (
  book_id   bigint not null references books(id) on delete cascade,
  author_id bigint not null references authors(id) on delete cascade,
  pos       int not null default 1,
  primary key (book_id, author_id)
);
create index book_authors_author_idx on book_authors(author_id);
alter table book_authors enable row level security;

-- Серії: вид (авторська / видавництва), основні томи окремо від новел, злиття без видалення.
alter table series
  add column if not exists kind        text not null default 'author' check (kind in ('author','publisher')),
  add column if not exists main_total  int,
  add column if not exists extra_total int,
  add column if not exists merged_into bigint references series(id);

-- Мітки книги («нонфік» тощо) замість псевдосерій.
alter table books add column if not exists tags text[] not null default '{}';

-- Місця: дерево місто → шафа → полиця → ряд; книги можуть мати порядок у ряду.
create table places (
  id         bigint generated always as identity primary key,
  owner_id   bigint not null default 1 references app_users(id),
  parent_id  bigint references places(id) on delete restrict,
  kind       text not null check (kind in ('city','case','shelf','row','spot')),
  name       text not null,
  pos        int not null default 0,          -- порядок серед сусідів (полиця 1, 2…; передній=1, задній=2)
  ordered    boolean not null default true,   -- чи важливий порядок книг (полиця Гаррі Поттера — ні)
  note       text,                            -- «тільки Гаррі Поттер», «фігурки Funko Pop»
  legacy     text,                            -- стара текстова назва полиці (books.shelf), для перенесення
  created_at timestamptz not null default now()
);
create index places_owner_parent_idx on places(owner_id, parent_id);
alter table places enable row level security;
alter table books
  add column if not exists place_id bigint references places(id),
  add column if not exists place_pos int,              -- місце в ряду зліва направо
  add column if not exists lying boolean not null default false;  -- лежить стосом

-- Замовлення: одне замовлення — кілька книг; знижка, доставка, оплата, очікувана дата.
create table orders (
  id          bigint generated always as identity primary key,
  owner_id    bigint not null default 1 references app_users(id),
  shop        text,
  order_no    text,
  ordered_on  date,
  pay_kind    text check (pay_kind in ('pre','post')),
  paid_on     date,                 -- день оплати: витрата рахується цим днем
  discount    numeric,              -- сума знижки, грн
  delivery    numeric,              -- доставка, грн (0 — безкоштовна)
  expected_on date,
  preorder    boolean not null default false,
  note        text,
  created_at  timestamptz not null default now()
);
create index orders_owner_idx on orders(owner_id, ordered_on desc);
alter table orders enable row level security;
alter table books
  add column if not exists order_id bigint references orders(id),
  add column if not exists cost numeric;   -- реальна ціна книги: після знижки + частка доставки

-- Посилки: Нова пошта (ТТН) і посилка з Києва (перевізник, без ТТН, у євро).
create table parcels (
  id         bigint generated always as identity primary key,
  owner_id   bigint not null default 1 references app_users(id),
  kind       text not null check (kind in ('np','kyiv')),
  order_id   bigint references orders(id),
  ttn        text,
  status     text,
  cost       numeric,
  currency   text not null default 'UAH',
  cost_uah   numeric,            -- для євро: за курсом НБУ на день оплати
  sent_on    date,
  got_on     date,
  created_at timestamptz not null default now()
);
create index parcels_owner_idx on parcels(owner_id, created_at desc);
alter table parcels enable row level security;
alter table books add column if not exists parcel_id bigint references parcels(id);  -- у якій посилці з Києва їде

-- Події книги: купила, забрали в Києві, поставила, почала, дочитала, закинула, позичила, повернули, продала, подарувала, подарували.
create table book_events (
  id         bigint generated always as identity primary key,
  owner_id   bigint not null default 1 references app_users(id),
  book_id    bigint not null references books(id) on delete cascade,
  kind       text not null,
  day        date not null,
  data       jsonb not null default '{}',   -- кому позичила, ціна продажу, сторінка тощо
  created_at timestamptz not null default now()
);
create index book_events_book_idx on book_events(book_id, day);
create index book_events_owner_kind_idx on book_events(owner_id, kind, day desc);
alter table book_events enable row level security;

insert into log (action, details, owner_id) values ('🧱 Нова структура (крок 2)',
  'Додано таблиці authors, book_authors, places, orders, parcels, book_events і нові колонки в books/series. Старі дані не змінено. Погоджено 06.12.', 1);
