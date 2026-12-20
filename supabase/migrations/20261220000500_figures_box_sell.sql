-- Продаж коробки окремо від фігурки (20.12.2026, прохання Даші): box_fate може бути ще й sell (продати коробку).
-- Лише розширення переліку: старі значення keep / toss / undecided лишаються дозволеними, жоден рядок не змінюється.
alter table public.figures drop constraint if exists figures_box_fate_check;
alter table public.figures add constraint figures_box_fate_check check (box_fate in ('keep','toss','undecided','sell'));

insert into public.log (owner_id, action, title, author, details)
values (1, '🧱 Фанко: продаж коробки', '', '', 'box_fate тепер може бути sell (продати коробку); наявні значення не змінено');
