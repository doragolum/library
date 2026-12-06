-- 06.12.2026: перенесення даних у нові таблиці (крок 3 перебудови). Старі поля не змінюються.
-- Автори
insert into authors(owner_id, name)
select distinct b.owner_id, trim(a) from books b, unnest(string_to_array(b.author, ', ')) a
where coalesce(trim(a),'') <> ''
on conflict do nothing;
insert into book_authors(book_id, author_id, pos)
select b.id, au.id, x.ord from books b
cross join lateral unnest(string_to_array(b.author, ', ')) with ordinality x(a, ord)
join authors au on au.owner_id = b.owner_id and lower(au.name) = lower(trim(x.a))
on conflict do nothing;

-- Місця: Роттердам → Відкрита шафа (Полиця 1–7, по 2 ряди; Полиця 4 = Гаррі Поттер, 1 ряд без порядку) → Закрита шафа (Полиця 2, 4) → Тумбочка біля дивану; Київ
do $$
declare r bigint; k bigint; o bigint; c bigint; s bigint; i int; n text;
begin
  if exists (select 1 from places where owner_id = 1) then return; end if;
  insert into places(owner_id, kind, name, pos) values (1,'city','Роттердам',1) returning id into r;
  insert into places(owner_id, kind, name, pos) values (1,'city','Київ',2) returning id into k;
  insert into places(owner_id, parent_id, kind, name, pos) values (1,r,'case','Відкрита шафа',1) returning id into o;
  insert into places(owner_id, parent_id, kind, name, pos) values (1,r,'case','Закрита шафа',2) returning id into c;
  insert into places(owner_id, parent_id, kind, name, pos) values (1,r,'spot','Тумбочка біля дивану',3);
  for i in 1..7 loop
    n := 'Полиця ' || i;
    insert into places(owner_id, parent_id, kind, name, pos, ordered, note, legacy)
      values (1,o,'shelf',n,i, i<>4, (select nullif(value->n->>'note','') from kv where key='shelf_marks' and owner_id=1), n)
      returning id into s;
    if i <> 4 then
      insert into places(owner_id, parent_id, kind, name, pos, ordered) values (1,s,'row','Передній ряд',1,true),(1,s,'row','Задній ряд',2,true);
    end if;
  end loop;
  foreach i in array array[2,4] loop
    insert into places(owner_id, parent_id, kind, name, pos, ordered, legacy)
      values (1,c,'shelf','Полиця '||i,i,true, 'Закрита шафа, полиця '||i);
  end loop;
end $$;
update books b set place_id = p.id from places p
where b.place_id is null and b.owner_id = p.owner_id and p.legacy = b.shelf and b.place = 'Роттердам';
update books b set place_id = p.id from places p
where b.place_id is null and b.owner_id = p.owner_id and p.kind='city' and p.name = b.place and b.stage = 'library';

-- Замовлення: одна група = один номер замовлення
insert into orders(owner_id, shop, order_no, ordered_on, paid_on, preorder)
select owner_id,
  (array_agg(shop order by shop) filter (where coalesce(shop,'') <> ''))[1],
  order_no,
  min(coalesce(ordered_on, bought_on)),
  min(coalesce(ordered_on, bought_on)),
  bool_or(stage='ordered' and ttn is null and extract(month from ordered_on) in (9,10))
from books where coalesce(order_no,'') <> '' and not exists (select 1 from orders o where o.order_no = books.order_no)
group by owner_id, order_no;
update books b set order_id = o.id from orders o where b.order_id is null and o.owner_id = b.owner_id and o.order_no = b.order_no;

-- Посилки Нової пошти: одна ТТН = одна посилка
insert into parcels(owner_id, kind, order_id, ttn, status)
select owner_id, 'np', min(order_id), ttn, max(np_status)
from books where coalesce(ttn,'') <> '' and not exists (select 1 from parcels p where p.ttn = books.ttn)
group by owner_id, ttn;
update books b set parcel_id = p.id from parcels p where b.parcel_id is null and p.owner_id = b.owner_id and p.ttn = b.ttn;

-- Події з наявних дат
insert into book_events(owner_id, book_id, kind, day, data)
select owner_id, id, k, d, '{}'::jsonb from (
  select owner_id, id, 'ordered' k, ordered_on d from books
  union all select owner_id, id, 'got', bought_on from books where stage in ('library','sold','gifted')
  union all select owner_id, id, 'started', started_on from books
  union all select owner_id, id, 'finished', finished_on from books where read_status = 'прочитано'
  union all select owner_id, id, 'finished', (r #>> '{}')::date from books, jsonb_array_elements(case when jsonb_typeof(legacy->'reads')='array' then legacy->'reads' else '[]'::jsonb end) r where (r #>> '{}') ~ '^\d{4}-\d{2}-\d{2}$' and (r #>> '{}')::date <> coalesce(finished_on,'1900-01-01')
  union all select owner_id, id, 'sold', sold_on from books where stage='sold'
  union all select owner_id, id, 'lent', lent_on from books where lent_to is not null
) e where d is not null and not exists (select 1 from book_events x where x.book_id = e.id);

insert into log(action, details, owner_id) values ('🧱 Нова структура (крок 3)',
  'Дані перенесено в нові таблиці: автори, місця й полиці, замовлення, посилки, події. Старі поля не змінено. Погоджено 06.12.', 1);
