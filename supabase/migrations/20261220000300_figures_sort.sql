-- «Розбір фанко» (20.12.2026, макет «Розбір фанко», її «Усе з макету»): лише нові nullable-поля, наявне не змінюється.
-- decision — рішення: keep (лишаю) · sell (продаю) · think (думаю); порожньо = ще не розібрана.
-- sell_price — ціна на Vinted (вписує сама), sell_stage — photo (готую фото) · listed (виставлено) · sold (продано), sold_on — коли продано.
alter table public.figures add column if not exists decision text check (decision in ('keep','sell','think'));
alter table public.figures add column if not exists sell_price numeric;
alter table public.figures add column if not exists sell_stage text check (sell_stage in ('photo','listed','sold'));
alter table public.figures add column if not exists sold_on date;

insert into public.log (owner_id, action, title, author, details)
values (1, '🧱 Фанко: розбір і продаж', '', '', 'Нові поля figures: decision, sell_price, sell_stage, sold_on (лише додано, наявне не змінено)');
