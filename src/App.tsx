import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CatalogPayload, CategoryId, HouseId, ProductItem, ReviewItem, TabId } from './types/catalog';
import { useTopPopup } from './lib/back';
import { fitsSize } from './lib/shop';
import { haptic, paintChrome, startTarget, tg } from './lib/telegram';
import { Curtain, type CurtainHandle } from './components/Curtain';
import { ItemSheet } from './components/ItemSheet';
import { Nav } from './components/Nav';
import { AboutPage } from './pages/AboutPage';
import { CartPage } from './pages/CartPage';
import { HousePage } from './pages/HousePage';
import { SavedPage } from './pages/SavedPage';
import { SearchPage } from './pages/SearchPage';

const FAV_KEY = 'cv_pb_favorites_v1';
const CART_KEY = 'cv_pb_cart_v1';
const SIZE_KEY = 'cv_pb_size_v1';
const HOUSES: HouseId[] = ['pantsbands', 'casavillaro'];
const isHouse = (t: TabId): t is HouseId => t === 'pantsbands' || t === 'casavillaro';

function readIds(key: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

export default function App() {
  const start = useMemo(startTarget, []);
  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [failed, setFailed] = useState(false);

  const [tab, setTab] = useState<TabId>(start.house);
  const [house, setHouse] = useState<HouseId>(start.house);
  const [visited, setVisited] = useState<Set<HouseId>>(() => new Set([start.house]));
  const [category, setCategory] = useState<Record<HouseId, CategoryId | null>>({ pantsbands: null, casavillaro: null });
  const [size, setSize] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SIZE_KEY);
    } catch {
      return null;
    }
  });
  const [favorites, setFavorites] = useState(() => readIds(FAV_KEY));
  const [cart, setCart] = useState(() => readIds(CART_KEY));
  // Items opened one from another; the last one is on screen.
  const [trail, setTrail] = useState<ProductItem[]>([]);
  const item = trail[trail.length - 1] ?? null;
  const [closing, setClosing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null);

  const curtain = useRef<CurtainHandle>(null);
  const scrolls = useRef<Record<string, number>>({});
  const viewKey = isHouse(tab) ? `${tab}/${category[tab] ?? ''}` : tab;
  const lastKey = useRef(viewKey);

  // --- data ---
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch('./data/catalog.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as CatalogPayload;
      setCatalog(data);
      const linked = start.itemId && data.items.find((x) => x.id === start.itemId);
      if (linked) {
        setTab(linked.maison);
        setHouse(linked.maison);
        setVisited((v) => new Set(v).add(linked.maison));
        setTrail([linked]);
      }
      fetch('./data/reviews.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : { reviews: [] }))
        .then((r) => setReviews(r.reviews ?? []))
        .catch(() => undefined);
    } catch {
      setFailed(true);
    }
  }, [start.itemId]);
  useEffect(() => void load(), [load]);

  const items = useMemo(() => catalog?.items ?? [], [catalog]);
  const byHouse = useMemo(
    () => ({
      pantsbands: items.filter((x) => x.maison === 'pantsbands'),
      casavillaro: items.filter((x) => x.maison === 'casavillaro'),
    }),
    [items],
  );
  const byId = useMemo(() => new Map(items.map((x) => [x.id, x])), [items]);
  const pickKnown = (ids: string[]) => ids.map((id) => byId.get(id)).filter((x): x is ProductItem => Boolean(x));
  const savedSet = useMemo(() => new Set(favorites), [favorites]);
  const savedItems = pickKnown(favorites);
  const cartItems = pickKnown(cart);

  // --- side effects ---
  useLayoutEffect(() => paintChrome(house), [house]);
  useEffect(() => write(FAV_KEY, JSON.stringify(favorites)), [favorites]);
  useEffect(() => write(CART_KEY, JSON.stringify(cart)), [cart]);
  useEffect(() => write(SIZE_KEY, size), [size]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // The splash in index.html leaves once the first shelves are on screen.
  useEffect(() => {
    if (!catalog && !failed) return;
    const el = document.getElementById('splash');
    if (!el) return;
    requestAnimationFrame(() => {
      document.documentElement.classList.add('is-ready');
      window.setTimeout(() => el.remove(), 500);
    });
  }, [catalog, failed]);

  // Draw the second house while the visitor looks at the first, so the door opens instantly.
  useEffect(() => {
    if (!catalog) return;
    const t = window.setTimeout(() => setVisited(new Set(HOUSES)), 2500);
    return () => window.clearTimeout(t);
  }, [catalog]);

  // Every view keeps its own scroll position.
  useLayoutEffect(() => {
    if (lastKey.current === viewKey) return;
    lastKey.current = viewKey;
    window.scrollTo(0, scrolls.current[viewKey] ?? 0);
  }, [viewKey]);
  const leaveView = useCallback((nextKey?: string) => {
    scrolls.current[lastKey.current] = window.scrollY;
    if (nextKey) scrolls.current[nextKey] = 0;
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', Boolean(item) || searching);
  }, [item, searching]);

  // --- actions ---
  const toggle = (set: typeof setFavorites, added: string, removed: string) => (id: string) => {
    haptic.tap();
    set((prev) => {
      const has = prev.includes(id);
      setToast({ text: has ? removed : added, n: Date.now() });
      return has ? prev.filter((x) => x !== id) : [id, ...prev];
    });
  };
  const onSave = useCallback(toggle(setFavorites, 'В избранном', 'Убрано'), []);
  const onCart = useCallback(toggle(setCart, 'В корзине', 'Убрано'), []);

  const enterHouse = useCallback(
    (to: HouseId, from: DOMRect | null) => {
      const swap = () => {
        leaveView();
        setVisited((v) => (v.has(to) ? v : new Set(v).add(to)));
        setHouse(to);
        setTab(to);
      };
      haptic.thud();
      if (to === house) swap();
      else curtain.current?.play(to, from, swap);
    },
    [house, leaveView],
  );

  const onTab = useCallback(
    (next: TabId, from: DOMRect) => {
      if (next === tab) {
        if (isHouse(next) && category[next]) {
          leaveView(`${next}/`);
          setCategory((c) => ({ ...c, [next]: null }));
        } else window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (isHouse(next)) enterHouse(next, from);
      else {
        haptic.select();
        leaveView(next);
        setTab(next);
      }
    },
    [tab, category, enterHouse, leaveView],
  );

  const setHouseCategory = useCallback(
    (h: HouseId, c: CategoryId | null) => {
      leaveView(c ? `${h}/${c}` : undefined);
      setCategory((prev) => ({ ...prev, [h]: c }));
    },
    [leaveView],
  );
  const onPantsCategory = useCallback((c: CategoryId | null) => setHouseCategory('pantsbands', c), [setHouseCategory]);
  const onCasaCategory = useCallback((c: CategoryId | null) => setHouseCategory('casavillaro', c), [setHouseCategory]);

  const closeTimer = useRef(0);
  const onOpen = useCallback((it: ProductItem) => {
    haptic.tap();
    window.clearTimeout(closeTimer.current);
    setClosing((was) => {
      setTrail((t) => (was ? [it] : t[t.length - 1]?.id === it.id ? t : [...t, it]));
      return false;
    });
  }, []);
  const closeItem = useCallback(() => {
    setClosing(true);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setTrail([]);
      setClosing(false);
    }, 280);
  }, []);
  const onSearch = useCallback(() => setSearching(true), []);

  // --- Telegram back button ---
  const popup = useTopPopup();
  const back = popup
    ? popup
    : item
    ? trail.length > 1
      ? () => setTrail((t) => t.slice(0, -1))
      : closeItem
    : searching
      ? () => setSearching(false)
      : !isHouse(tab)
        ? () => {
            leaveView();
            setTab(house);
          }
        : category[tab]
          ? () => setHouseCategory(tab, null)
          : null;
  const backRef = useRef(back);
  backRef.current = back;
  const canGoBack = back !== null;
  useEffect(() => {
    const handler = () => backRef.current?.();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && handler();
    window.addEventListener('keydown', onKey);
    const bb = tg()?.BackButton;
    try {
      if (canGoBack) {
        bb?.show();
        bb?.onClick(handler);
      } else bb?.hide();
    } catch {
      /* old client */
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      try {
        bb?.offClick(handler);
      } catch {
        /* old client */
      }
    };
  }, [canGoBack]);

  const related = useMemo(() => {
    if (!item) return [];
    const near = item.sizes[0] ?? null;
    const same = byHouse[item.maison].filter((x) => x.id !== item.id && x.category === item.category);
    return [...same.filter((x) => fitsSize(x, near)), ...same.filter((x) => !fitsSize(x, near))].slice(0, 8);
  }, [item, byHouse]);

  if (failed) {
    return (
      <div className="page fail">
        <h1>Каталог не загрузился</h1>
        <button type="button" className="btn btn-main" onClick={() => void load()}>
          Повторить
        </button>
      </div>
    );
  }
  if (!catalog) return null;

  return (
    <>
      <main>
        {HOUSES.map(
          (h) =>
            visited.has(h) && (
              <div key={h} data-house={h} hidden={tab !== h}>
                <HousePage
                  house={h}
                  items={byHouse[h]}
                  category={category[h]}
                  size={size}
                  saved={savedSet}
                  onCategory={h === 'pantsbands' ? onPantsCategory : onCasaCategory}
                  onSize={setSize}
                  onOpen={onOpen}
                  onSave={onSave}
                  onSearch={onSearch}
                  onEnter={enterHouse}
                />
              </div>
            ),
        )}
        {tab === 'favorites' && (
          <SavedPage items={savedItems} gone={favorites.length - savedItems.length} saved={savedSet} onOpen={onOpen} onSave={onSave} onBrowse={() => setTab(house)} />
        )}
        {tab === 'cart' && (
          <CartPage items={cartItems} gone={cart.length - cartItems.length} onOpen={onOpen} onRemove={onCart} onBrowse={() => setTab(house)} />
        )}
        {tab === 'about' && <AboutPage reviews={reviews} />}
      </main>

      <Nav tab={tab} favorites={savedItems.length} cart={cartItems.length} onTab={onTab} />

      {searching && <SearchPage items={items} house={house} saved={savedSet} onOpen={onOpen} onSave={onSave} onClose={() => setSearching(false)} />}
      {item && (
        <>
          <div className="sheet-back" data-closing={closing || undefined} onClick={closeItem} />
          <ItemSheet
            item={item}
            depth={trail.length}
            related={related}
            saved={savedSet}
            inCart={cart.includes(item.id)}
            closing={closing}
            onClose={closeItem}
            onOpen={onOpen}
            onSave={onSave}
            onCart={onCart}
          />
        </>
      )}
      {toast && (
        <div className="toast" role="status" key={toast.n}>
          {toast.text}
        </div>
      )}
      <Curtain ref={curtain} />
    </>
  );
}
