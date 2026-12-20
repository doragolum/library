-- «Фанко», етап 1 правок (20.12.2026, погоджено «так» у макеті): лише ADD, нічого не видаляється й не перейменовується.
-- collection — колекція (Funko Pop · Hirono · Harry Potter · своя) замість поділу «Фанко | Іграшка» (kind лишається для сумісності).
-- box_fate — що робити з коробкою: keep (залишити) · toss (викинути) · undecided (ще не вирішила).
-- photo_box — фото коробки окремо; photo тепер — фото самої фігурки.
alter table public.figures add column if not exists collection text;
alter table public.figures add column if not exists box_fate text check (box_fate in ('keep','toss','undecided'));
alter table public.figures add column if not exists photo_box text;
create index if not exists figures_owner_coll on public.figures (owner_id, collection);

insert into public.log (owner_id, action, title, author, details)
values (1, '🧱 Фанко: колекції й коробки', '', '', 'Нові поля figures: collection, box_fate, photo_box (лише додано, наявне не змінено)');
