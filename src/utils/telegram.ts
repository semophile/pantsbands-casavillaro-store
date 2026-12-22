import type { MaisonId, ProductItem } from '../types/catalog';
import { STORE_CONTACTS } from '../types/catalog';

interface TgWebApp {
  ready: () => void;
  expand: () => void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string) => void;
  initDataUnsafe?: {
    start_param?: string;
    user?: {
      first_name?: string;
      username?: string;
    };
  };
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    selectionChanged: () => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TgWebApp;
    };
  }
}

export function getTg(): TgWebApp | undefined {
  return window.Telegram?.WebApp;
}

export function initTelegramApp(): void {
  const tg = getTg();
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.disableVerticalSwipes?.();
  } catch {
    // Running outside Telegram client
  }
}

export function syncTelegramChrome(maison: MaisonId): void {
  const tg = getTg();
  const bg = maison === 'casavillaro' ? '#FAF7F2' : '#F3EFE0';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', maison === 'casavillaro' ? '#5C0A1C' : '#A50021');
  }
  if (!tg) return;
  try {
    tg.setHeaderColor?.(bg);
    tg.setBackgroundColor?.(bg);
  } catch {
    // Ignore older Telegram clients
  }
}

export function hapticSelect(): void {
  try {
    getTg()?.HapticFeedback?.selectionChanged();
  } catch {
    // noop
  }
}

export function hapticImpact(style: 'light' | 'medium' = 'light'): void {
  try {
    getTg()?.HapticFeedback?.impactOccurred(style);
  } catch {
    // noop
  }
}

export function hapticSuccess(): void {
  try {
    getTg()?.HapticFeedback?.notificationOccurred('success');
  } catch {
    // noop
  }
}

export function getInitialStartParam(): {
  maison: MaisonId;
  itemId: string | null;
} {
  const params = new URLSearchParams(window.location.search);
  const queryMaison = params.get('maison')?.toLowerCase();
  const queryItem = params.get('item');
  const startParam = getTg()?.initDataUnsafe?.start_param?.toLowerCase() ?? '';

  let maison: MaisonId = 'casavillaro';
  let itemId: string | null = queryItem;

  if (queryMaison === 'pantsbands' || queryMaison === 'pb') {
    maison = 'pantsbands';
  } else if (queryMaison === 'casavillaro' || queryMaison === 'cv') {
    maison = 'casavillaro';
  } else if (startParam === 'pantsbands' || startParam === 'pb') {
    maison = 'pantsbands';
  } else if (startParam === 'casavillaro' || startParam === 'cv') {
    maison = 'casavillaro';
  } else if (startParam.startsWith('item_')) {
    itemId = startParam.slice(5);
    if (itemId.startsWith('pb-')) maison = 'pantsbands';
  }

  return { maison, itemId };
}

export function openTelegramUrl(url: string): void {
  const tg = getTg();
  if (tg?.openTelegramLink && url.startsWith('https://t.me/')) {
    try {
      tg.openTelegramLink(url);
      return;
    } catch {
      // fallback
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function formatPrice(price: number): string {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

export function buildSingleOrderUrl(item: ProductItem): string {
  const maisonLabel = item.maison === 'casavillaro' ? 'CASA VILLARÓ' : 'PANTS BANDS';
  const lines = [
    `Привет! Хочу оформить заказ из каталога (${maisonLabel}):`,
    '',
    `• ${item.title}`,
    `• Размер: ${item.size}`,
    `• Цена: ${formatPrice(item.price)}`,
    `• Пост: ${item.telegramUrl}`,
    '',
    'Подскажи, пожалуйста, по наличию и доставке!',
  ];
  return `${STORE_CONTACTS.managerUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildCartOrderUrl(items: ProductItem[]): string {
  const total = items.reduce((acc, it) => acc + it.price, 0);
  const lines = [
    'Привет! Хочу оформить заказ из каталога CASA VILLARÓ × PANTS BANDS:',
    '',
    ...items.map((it, idx) => {
      const tag = it.maison === 'casavillaro' ? 'CASA VILLARÓ' : 'PANTS BANDS';
      return `${idx + 1}. [${tag}] ${it.title} — размер ${it.size}, ${formatPrice(it.price)} (${it.telegramUrl})`;
    }),
    '',
    `Итого: ${formatPrice(total)} (${items.length} поз.)`,
    'Подскажи, пожалуйста, по наличию и доставке!',
  ];
  return `${STORE_CONTACTS.managerUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}
