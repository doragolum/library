# Новий «Nookly» (з 13.12.2026)

Новий сайт за погодженим прототипом (стиль «пісок і скло», шрифт Wix Madefor Display). Адреса: https://doragolum.github.io/library/app/
Працює поруч зі звичним сайтом (корінь репозиторію) і `v2/`, нічого з них не змінює. Перемикати на головний — лише після «так» Даші.

- `index.html` — увесь сайт одним файлом.
- Дані: ті самі функції бази, що й v2 (`api`: `lbV2Data`, `lbV2Set`, `lbV2Move`, `lbV2NewOrder`, `lbApiOrder`, `lbV2Book`, `lbFillRun`; `ai`: `lbApiAi`, `lbApiFromLink`; `lbApiLookup`).
- Нове: функція `nookly` (`supabase/functions/nookly`) і чотири нові таблиці (міграція `20261213000100_nookly_new_tables.sql`):
  `book_copies` (примірники), `sales` (продажі), `reading_plan` (план читання), `battle_picks` (Book Battle).
- Доступ: той самий особистий ключ `?k=` або вхід зі звичного сайту (`localStorage lb.k` / `lb.session`).
- Ще не зроблено (наступні кроки плану): імпорт замовлень з пошти, пошук нових томів серій в інтернеті.
