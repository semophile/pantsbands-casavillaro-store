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
}

/** Shelf order is the merchandising order. */
export const SHELVES: Record<HouseId, ShelfMeta[]> = {
  pantsbands: [
    { id: 'pants', title: 'Штаны и джинсы', chip: 'Штаны' },
    { id: 'hoodies', title: 'Худи и свитшоты', chip: 'Худи' },
    { id: 'track', title: 'Олимпийки', chip: 'Олимпийки' },
    { id: 'outerwear', title: 'Куртки', chip: 'Куртки' },
    { id: 'knit', title: 'Свитеры', chip: 'Свитеры' },
    { id: 'tees', title: 'Футболки и рубашки', chip: 'Футболки' },
    { id: 'sets', title: 'Костюмы', chip: 'Костюмы' },
    { id: 'shoes', title: 'Кроссовки', chip: 'Кроссовки' },
    { id: 'accessories', title: 'Аксессуары', chip: 'Аксессуары' },
  ],
  casavillaro: [
    { id: 'puffers', title: 'Пуховики', chip: 'Пуховики' },
    { id: 'jackets', title: 'Куртки и блейзеры', chip: 'Куртки' },
    { id: 'vests', title: 'Жилеты', chip: 'Жилеты' },
    { id: 'knit', title: 'Трикотаж', chip: 'Трикотаж' },
    { id: 'pants', title: 'Джинсы', chip: 'Джинсы' },
    { id: 'scarves', title: 'Шарфы и шали', chip: 'Шарфы' },
    { id: 'hats', title: 'Шапки', chip: 'Шапки' },
    { id: 'accessories', title: 'Перчатки и очки', chip: 'Аксессуары' },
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
  return orderUrl(['Здравствуйте! Хочу заказать:', '', orderLine(item)]);
}

export function cartOrderUrl(items: ProductItem[]): string {
  const total = items.reduce((sum, it) => sum + it.price, 0);
  return orderUrl([
    'Здравствуйте! Хочу заказать:',
    '',
    ...items.map((it, i) => `${i + 1}. ${orderLine(it)}\n`),
    `Итого: ${formatPrice(total)}`,
  ]);
}
