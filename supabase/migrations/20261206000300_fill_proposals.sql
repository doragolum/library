-- «Чого бракує»: пропозиції доповнень з інтернету, які вона переглядає й погоджує (06.12.2026).
-- Функція fill-scan лише ДОДАЄ сюди пропозиції; у books нічого не пише. Записує лише api (lbFillDecide) після її «так».
create table if not exists public.fill_proposals (
  id bigserial primary key,
  owner_id bigint not null default 1,
  book_id bigint not null references public.books(id) on delete cascade,
  field text not null,            -- isbn, cover, pages, publisher, orig_title, lang, genre, description, release
  old_value text,
  new_value text not null,
  source text,                    -- MEGOGO Books, Goodreads, Yakaboo, «твої книги серії» …
  url text,
  note text,                      -- чому сумнівно / звідки жанр
  sure boolean not null default false,
  status text not null default 'new',   -- new · ok (записано) · no (відхилила) · stale (поле вже заповнене)
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (book_id, field, new_value)
);
create index if not exists fill_proposals_book on public.fill_proposals(book_id);
create index if not exists fill_proposals_status on public.fill_proposals(owner_id, status);
alter table public.fill_proposals enable row level security;

-- які книги вже переглянуто пошуком (щоб іти порціями й не шукати двічі)
create table if not exists public.fill_scanned (
  book_id bigint primary key references public.books(id) on delete cascade,
  scanned_at timestamptz not null default now(),
  found text[]
);
alter table public.fill_scanned enable row level security;
