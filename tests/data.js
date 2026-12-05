// Вигадані дані у формі lbApiData з навмисними пастками для підрахунків. Назви й люди вигадані.
const TODAY = '2026-12-05';
const COLS = Object.fromEntries(['place', 'isbn', 'cover', 'bought', 'started', 'readOn', 'rating', 'lentTo', 'lentOn', 'lentDue', 'parcel', 'plan', 'page', 'tropes', 'moods', 'orig', 'src', 'wishCover', 'wishOrdered', 'wishIsbn', 'wishOrig', 'wishSrc'].map((k) => [k, true]));
let row = 100;
function book(o) {
  row++;
  return Object.assign({ row, bid: 'B' + row, n: String(row), author: 'Авторка Тестова', type: 'Одиночна', series: '-', title: 'Книга ' + row, pub: 'Vivat', num: '', total: '', genre: 'фентезі', genres: '', pages: 300, lang: 'українська', status: 'не читала', finished: '—', translated: '—', avail: 'у колекції', place: 'Роттердам', shelf: 'Полиця 1', prio: '', price: 400, isbn: '', cover: '', bought: '2026-03-01', started: null, readOn: null, rating: null, lentTo: '', lentOn: null, lentDue: null, parcel: '', plan: null, page: null, tropes: '', moods: '', orig: '', src: '', soldOn: null, soldPrice: null }, o);
}
function make() {
  const books = [];
  // 2026: 6 прочитаних (по одній у січні–червні), грудень: 2 прочитані
  for (let m = 1; m <= 6; m++) books.push(book({ title: 'Прочитана ' + m, status: 'прочитано', started: `2026-0${m}-01`, readOn: `2026-0${m}-10`, rating: 4, pages: 300 }));
  // перечитана (05.12): уперше в березні 2025 і вдруге в березні 2026 (дата в книзі) + ще раз раніше цього року → 2 прочитання в 2026
  books[0].rereads = ['2025-03-01', '2026-01-05'];
  books.push(book({ title: 'Грудень перша', status: 'прочитано', started: '2026-12-01', readOn: '2026-12-02', rating: 5, pages: 200 }));
  books.push(book({ title: 'Грудень друга', status: 'прочитано', started: '2026-12-02', readOn: '2026-12-04', rating: 3, pages: 250 }));
  // пастка: закинута з датою кінця в грудні — не рахується
  books.push(book({ title: 'Закинута з датою', status: 'закинула', started: '2026-12-01', readOn: '2026-12-03', pages: 999 }));
  // пастка: прочитана й продана з листа «Продані» — рахується
  books.push(book({ title: 'Продана з листа', status: 'прочитано', started: '2026-05-01', readOn: '2026-05-20', pages: 410, avail: 'продана', place: null, shelf: '', soldSheet: true, soldOn: '2026-08-01', soldPrice: 150, price: null, bought: null }));
  // пастка: прочитана й подарована — рахується
  books.push(book({ title: 'Подарована прочитана', status: 'прочитано', started: '2026-04-01', readOn: '2026-04-12', pages: 320, avail: 'подарована', place: 'Роттердам' }));
  // 2025: одна прочитана (не в цьому році)
  books.push(book({ title: 'Торішня', status: 'прочитано', started: '2025-11-01', readOn: '2025-11-20', pages: 300 }));
  // зараз читаю, але позичена — «на паузі», не «зараз читаю»
  books.push(book({ title: 'На паузі позичена', status: 'читаю', started: '2026-11-15', page: 120, pages: 460, avail: 'позичена', lentTo: 'Оля', lentOn: '2026-12-05', lentDue: '2027-01-04' }));
  // справжня «зараз читаю»
  books.push(book({ title: 'Читаю зараз', status: 'читаю', started: '2026-12-01', page: 50, pages: 400 }));
  // непрочитані на полицях, без полиці, у Києві
  for (let i = 0; i < 20; i++) books.push(book({ title: 'Непрочитана ' + i, author: i < 6 ? 'Дженніфер Тест' : 'Інша Авторка', shelf: i < 3 ? 'Полиця 1' : i < 6 ? 'Полиця 2' : i < 15 ? 'Полиця 2' : '' }));
  books.push(book({ title: 'Київська', place: 'Київ', shelf: '' }));
  // пастка (05.12): одиночна книга сама на іншій полиці — не «том серії», переставляти не треба
  books.push(book({ title: 'Самотня одиночна', author: 'Інша Авторка', shelf: 'Полиця 3' }));
  books.push(book({ title: "Пам'ять «О'Коннора» з дуже довгою назвою, що не вміщується в один рядок навіть на широкому екрані", author: 'Террі Тест, Ніл Тест' }));
  const wish = [
    { row: 900, author: 'Авторка Тестова', series: '', title: 'Бажанка', price: 300, status: 'Хочу купити', pub: 'Vivat', isSeries: 'Ні', avail: 'Є у продажу', part: '', total: '', release: null, releaseText: '', where: '', site: '', order: '', ttn: '', np: '', npCheck: '', npErr: '', cover: '', ordered: null, isbn: '', orig: '', src: '', bid: 'W1' },
    { row: 901, author: 'Авторка Тестова', series: '', title: 'Замовлена', price: 350, status: 'Відправлено', pub: 'КСД', isSeries: 'Ні', avail: 'Є у продажу', part: '', total: '', release: null, releaseText: '', where: 'КСД', site: '', order: '123', ttn: '20450000000001', np: 'В дорозі', npCheck: '', npErr: '', cover: '', ordered: '2026-12-01', isbn: '', orig: '', src: '', bid: 'W2' },
  ];
  const sold = books.filter((b) => b.soldSheet).map((b) => ({ row: b.row, author: b.author, series: '', title: b.title, num: '', status: b.status, price: b.soldPrice, date: b.soldOn }));
  return {
    me: { uid: 1, role: 'owner', tg: true }, places: { home: 'Роттердам', away: 'Київ', tz: 'Europe/Amsterdam' }, today: TODAY, hasBought: true, hasSale: true, cols: COLS,
    options: { library: { genre: ['фентезі', 'трилер'], pub: ['Vivat', 'КСД'], series: [], lang: ['українська'], shelf: ['Полиця 1', 'Полиця 2', 'Закрита шафа, полиця 3'], place: ['Роттердам', 'Київ'], avail: ['у колекції', 'на продаж', 'позичена', 'продана', 'подарована'] }, wish: { status: ['Хочу купити', 'Докупити серію', 'На майбутнє', 'Замовлено', 'Створено ТТН', 'Відправлено', 'Доставлено'] } },
    goals: { month: 5, year: 60 }, profile: { name: 'Тест', onboarded: true }, streak: { on: true, hour: 20, since: '2026-11-16', days: ['2026-12-01', '2026-12-02'], skips: [] }, shelfMarks: {}, news: [], pubCanon: {}, db: true,
    books, wish, series: [], catalog: [], sold, log: [], journal: [],
  };
}
// що має показати додаток (рахуємо тут незалежно від коду сайту)
const EXPECT = { year: 11, month: 2, monthPages: 450, yearGoal: 60, monthGoal: 5, sold: 1 };
module.exports = { make, EXPECT, TODAY };
