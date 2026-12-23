import type { CategoryId, HouseId, ProductItem, SortMode } from '../types/catalog';

export const CONTACTS = {
  manager: 'https://t.me/kishzaika',
  casaChannel: 'https://t.me/casavillaro',
  pantsChannel: 'https://t.me/pantsbands',
  stockChannel: 'https://t.me/pantsbandsavailability',
  reviewsChannel: 'https://t.me/pantsbandsreviews',
};

export const HOUSE_NAME: Record<HouseId, string> = {
  pantsbands: 'Pants Bands',
  casavillaro: 'Casa Villaró',
};

export interface ShelfMeta {
  id: CategoryId;
  title: string;
  chip: string;
  line: string;
}

/** Shelf order is the merchandising order. */
export const SHELVES: Record<HouseId, ShelfMeta[]> = {
  pantsbands: [
    { id: 'pants', title: 'Штаны и джинсы', chip: 'Штаны', line: 'С них всё началось. Карго, баги, нейлон.' },
    { id: 'hoodies', title: 'Худи и свитшоты', chip: 'Худи', line: 'Большие лого, большие капюшоны, большой размах.' },
    { id: 'track', title: 'Олимпийки', chip: 'Олимпийки', line: 'Девяностые, которые никуда не уходили.' },
    { id: 'outerwear', title: 'Куртки', chip: 'Куртки', line: 'На любую погоду, кроме скучной.' },
    { id: 'knit', title: 'Свитеры', chip: 'Свитеры', line: 'Как у деда, только забрать хочется себе.' },
    { id: 'tees', title: 'Футболки и рубашки', chip: 'Футболки', line: 'База, которую ни у кого не увидишь.' },
    { id: 'sets', title: 'Костюмы', chip: 'Костюмы', line: 'Верх и низ уже договорились.' },
    { id: 'shoes', title: 'Кроссовки', chip: 'Кроссовки', line: 'Штаны говорят, кроссовки поддакивают.' },
    { id: 'accessories', title: 'Аксессуары', chip: 'Аксессуары', line: 'Мелочь, а заметно.' },
  ],
  casavillaro: [
    { id: 'puffers', title: 'Пуховики', chip: 'Пуховики', line: 'Лёгкие на плечах, серьёзные в мороз.' },
    { id: 'jackets', title: 'Куртки и блейзеры', chip: 'Куртки', line: 'Когда пуховик уже слишком, а пальто ещё рано.' },
    { id: 'vests', title: 'Жилеты', chip: 'Жилеты', line: 'Тепло там, где нужно. Руки свободны.' },
    { id: 'knit', title: 'Трикотаж', chip: 'Трикотаж', line: 'Мягкая часть гардероба.' },
    { id: 'pants', title: 'Джинсы', chip: 'Джинсы', line: 'Деним с итальянским характером.' },
    { id: 'scarves', title: 'Шарфы и шали', chip: 'Шарфы', line: 'Один узел, и образ собран.' },
    { id: 'hats', title: 'Шапки', chip: 'Шапки', line: 'Последнее, что надевают, и первое, что замечают.' },
    { id: 'accessories', title: 'Перчатки и очки', chip: 'Аксессуары', line: 'Детали, по которым всё видно.' },
  ],
};

const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

export function letterSizes(items: ProductItem[]): string[] {
  const present = new Set(items.flatMap((it) => it.sizes));
  return LETTER_SIZES.filter((s) => present.has(s));
}

/** Shoes, scarves and hats have no letter size, so the size filter leaves them alone. */
export function fitsSize(item: ProductItem, size: string | null): boolean {
  if (!size) return true;
  const letters = item.sizes.filter((s) => LETTER_SIZES.includes(s));
  return letters.length === 0 || letters.includes(size);
}

export function sortItems(items: ProductItem[], mode: SortMode): ProductItem[] {
  if (mode === 'newest') return items;
  const dir = mode === 'price_asc' ? 1 : -1;
  return [...items].sort((a, b) => (a.price - b.price) * dir);
}

export function itemName(item: ProductItem): string {
  return item.detail ? `${item.kind} ${item.detail}` : item.kind;
}

export function formatPrice(price: number): string {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

export function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return `${n} ${one}`;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
}

export const countItems = (n: number) => plural(n, 'вещь', 'вещи', 'вещей');

const ALIASES: [RegExp, string][] = [
  [/найк|наик/g, 'nike'],
  [/адидас/g, 'adidas'],
  [/монклер|манклер/g, 'moncler'],
  [/прад[аеу]/g, 'prada'],
  [/гуч+и/g, 'gucci'],
  [/эрмес|гермес|hermes/g, 'hermès'],
  [/барбери|бербери/g, 'burberry'],
  [/лакост/g, 'lacoste'],
  [/томми|хилфигер/g, 'tommy'],
  [/ральф|лорен/g, 'ralph'],
  [/рибок/g, 'reebok'],
  [/дизел/g, 'diesel'],
  [/карх?арт+/g, 'carhartt'],
  [/джордан/g, 'jordan'],
  [/диор/g, 'dior'],
  [/фенди/g, 'fendi'],
  [/дольче|габбана/g, 'dolce'],
  [/арктерикс|артерикс/g, "arc'teryx"],
];

export function searchItems(items: ProductItem[], query: string): ProductItem[] {
  let q = query.trim().toLowerCase().replace(/ё/g, 'е');
  if (!q) return [];
  for (const [pat, rep] of ALIASES) q = q.replace(pat, rep);
  const words = q.split(/\s+/);
  return items.filter((it) => {
    const shelf = SHELVES[it.maison].find((s) => s.id === it.category)?.title ?? '';
    const hay = `${it.brand} ${it.kind} ${it.detail} ${it.tags.join(' ')} ${shelf} ${it.title} ${it.size}`
      .toLowerCase()
      .replace(/ё/g, 'е');
    return words.every((w) => hay.includes(w) || (w.length > 4 && hay.includes(w.slice(0, -1))));
  });
}

function orderUrl(lines: string[]): string {
  return `${CONTACTS.manager}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const orderLine = (it: ProductItem) =>
  `${it.brand}, ${itemName(it)}\nРазмер ${it.size}, ${formatPrice(it.price)}\n${it.telegramUrl}`;

export function singleOrderUrl(item: ProductItem): string {
  return orderUrl(['Здравствуйте! Хочу забрать вещь из каталога:', '', orderLine(item), '', 'Она ещё в наличии?']);
}

export function cartOrderUrl(items: ProductItem[]): string {
  const total = items.reduce((sum, it) => sum + it.price, 0);
  return orderUrl([
    'Здравствуйте! Хочу забрать вещи из каталога:',
    '',
    ...items.map((it, i) => `${i + 1}. ${orderLine(it)}\n`),
    `Итого: ${formatPrice(total)}`,
    'Всё ещё в наличии?',
  ]);
}
