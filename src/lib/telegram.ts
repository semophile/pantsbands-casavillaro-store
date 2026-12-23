import type { HouseId } from '../types/catalog';

interface TgWebApp {
  ready: () => void;
  expand: () => void;
  initDataUnsafe?: { start_param?: string };
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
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
    Telegram?: { WebApp?: TgWebApp };
  }
}

export const tg = (): TgWebApp | undefined => window.Telegram?.WebApp;

/** Old Telegram clients throw on unknown methods; the shop must keep working there. */
function safely(fn: () => void): void {
  try {
    fn();
  } catch {
    /* unsupported client */
  }
}

export function initTelegram(): void {
  safely(() => {
    tg()?.ready();
    tg()?.expand();
  });
  safely(() => tg()?.disableVerticalSwipes?.());
}

const CHROME: Record<HouseId, { top: string; bottom: string }> = {
  pantsbands: { top: '#5A0012', bottom: '#47000E' },
  casavillaro: { top: '#FFFFFF', bottom: '#FFFFFF' },
};

export function paintChrome(house: HouseId): void {
  const { top, bottom } = CHROME[house];
  document.documentElement.dataset.house = house;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', top);
  safely(() => tg()?.setHeaderColor?.(top));
  safely(() => tg()?.setBackgroundColor?.(top));
  safely(() => tg()?.setBottomBarColor?.(bottom));
}

export const haptic = {
  select: () => safely(() => tg()?.HapticFeedback?.selectionChanged()),
  tap: () => safely(() => tg()?.HapticFeedback?.impactOccurred('light')),
  thud: () => safely(() => tg()?.HapticFeedback?.impactOccurred('soft')),
  success: () => safely(() => tg()?.HapticFeedback?.notificationOccurred('success')),
};

export function openLink(url: string): void {
  const app = tg();
  if (app?.openTelegramLink && url.startsWith('https://t.me/')) {
    try {
      app.openTelegramLink(url);
      return;
    } catch {
      /* fall through to a normal link */
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** ?maison=casavillaro, ?item=cv-236, or the same through startapp=. Pants Bands is the default. */
export function startTarget(): { house: HouseId; itemId: string | null } {
  const params = new URLSearchParams(window.location.search);
  const start = (tg()?.initDataUnsafe?.start_param ?? params.get('tgWebAppStartParam') ?? '').toLowerCase();
  const itemId = params.get('item') ?? (start.startsWith('item_') ? start.slice(5) : null);
  const wanted = (params.get('maison') ?? start).toLowerCase();
  const casa = wanted === 'casavillaro' || wanted === 'cv' || Boolean(itemId?.startsWith('cv-'));
  return { house: casa ? 'casavillaro' : 'pantsbands', itemId };
}
