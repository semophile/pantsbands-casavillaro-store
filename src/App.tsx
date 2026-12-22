import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Heart,
  Info,
  Search,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  type ActiveTab,
  type CatalogPayload,
  type CategoryId,
  type MaisonId,
  type ProductItem,
  type ReviewItem,
  type ReviewsPayload,
  type SortMode,
} from './types/catalog';
import {
  buildCartOrderUrl,
  formatPrice,
  getInitialStartParam,
  getTg,
  hapticImpact,
  hapticSelect,
  hapticSuccess,
  initTelegramApp,
  openTelegramUrl,
  syncTelegramChrome,
} from './utils/telegram';
import { CombinedMaisonBadge, FleurDeLisIcon } from './components/BrandArtwork';
import { EntranceSplash } from './components/EntranceSplash';
import { MaisonHero } from './components/MaisonHero';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { FilterSheet } from './components/FilterSheet';
import { InfoReviewsView } from './components/InfoReviewsView';

const FAV_KEY = 'cv_pb_favorites_v1';
const CART_KEY = 'cv_pb_cart_v1';
const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'ONE SIZE', 'Обувь', 'Другой'];
const CAT_ORDER: CategoryId[] = ['all', 'outerwear', 'tops', 'bottoms', 'shoes', 'accessories'];
const MIN_INTRO_MS = 1350;

function readStoredIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const initial = useMemo(() => getInitialStartParam(), []);

  const [maison, setMaison] = useState<MaisonId>(initial.maison);
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Luxury entrance splash state
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);
  const [introElapsed, setIntroElapsed] = useState(false);
  const splashDismissed = useRef(false);

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryId>('all');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [onlyMint, setOnlyMint] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [filterOpen, setFilterOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(24);

  // Modals & User State
  const [activeItem, setActiveItem] = useState<ProductItem | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => readStoredIds(FAV_KEY));
  const [cart, setCart] = useState<string[]>(() => readStoredIds(CART_KEY));
  const [toast, setToast] = useState<string | null>(null);
  const [cartBump, setCartBump] = useState(false);
  const [favBump, setFavBump] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1950);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Minimum splash choreography duration
  useEffect(() => {
    const t = window.setTimeout(() => setIntroElapsed(true), MIN_INTRO_MS);
    return () => window.clearTimeout(t);
  }, []);

  const dismissSplash = useCallback(() => {
    if (splashDismissed.current) return;
    splashDismissed.current = true;
    setSplashExiting(true);
    window.setTimeout(() => {
      setSplashVisible(false);
    }, 520);
  }, []);

  // Trigger smooth curtain reveal once both data AND intro choreography are ready
  useEffect(() => {
    if (!loading && !error && introElapsed) {
      dismissSplash();
    }
  }, [loading, error, introElapsed, dismissSplash]);

  // Init Telegram WebApp
  useEffect(() => {
    initTelegramApp();
  }, []);

  // Sync theme attribute & Telegram native header color
  useEffect(() => {
    document.documentElement.setAttribute('data-maison', maison);
    syncTelegramChrome(maison);
  }, [maison]);

  // Persist favorites & cart
  useEffect(() => {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
    } catch {
      // noop
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // noop
    }
  }, [cart]);

  // Telegram BackButton integration
  useEffect(() => {
    const bb = getTg()?.BackButton;
    if (!bb) return;

    const shouldShow = Boolean(activeItem || filterOpen || activeTab !== 'catalog');
    const handleBack = () => {
      if (activeItem) {
        setActiveItem(null);
      } else if (filterOpen) {
        setFilterOpen(false);
      } else if (activeTab !== 'catalog') {
        setActiveTab('catalog');
      }
    };

    if (shouldShow) {
      bb.show();
      bb.onClick(handleBack);
    } else {
      bb.hide();
    }
    return () => {
      bb.offClick(handleBack);
    };
  }, [activeItem, filterOpen, activeTab]);

  // Load real catalog + reviews
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const [catRes, revRes] = await Promise.all([
          fetch('./data/catalog.json', { cache: 'no-cache' }),
          fetch('./data/reviews.json', { cache: 'no-cache' }),
        ]);
        if (!catRes.ok) throw new Error('Не удалось загрузить каталог');
        const catData: CatalogPayload = await catRes.json();
        const revData: ReviewsPayload | null = revRes.ok ? await revRes.json() : null;
        if (cancelled) return;

        setCatalog(catData);
        setReviews(revData?.reviews ?? []);

        if (initial.itemId) {
          const found = catData.items.find((x) => x.id === initial.itemId);
          if (found) {
            setMaison(found.maison);
            setActiveItem(found);
          }
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Ошибка загрузки каталога');
          setSplashVisible(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [initial.itemId]);

  const allItems = catalog?.items ?? [];

  const maisonItems = useMemo(
    () => allItems.filter((x) => x.maison === maison),
    [allItems, maison],
  );

  const otherMaison: MaisonId = maison === 'casavillaro' ? 'pantsbands' : 'casavillaro';

  const otherMaisonItems = useMemo(
    () => allItems.filter((x) => x.maison === otherMaison),
    [allItems, otherMaison],
  );

  const categoryCounts = useMemo(() => {
    const map: Record<CategoryId, number> = {
      all: maisonItems.length,
      outerwear: 0,
      tops: 0,
      bottoms: 0,
      shoes: 0,
      accessories: 0,
    };
    for (const it of maisonItems) {
      map[it.category] = (map[it.category] || 0) + 1;
    }
    return map;
  }, [maisonItems]);

  const brandOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const it of maisonItems) {
      map.set(it.brand, (map.get(it.brand) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [maisonItems]);

  const sizeOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const it of maisonItems) {
      map.set(it.sizeGroup, (map.get(it.sizeGroup) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        const ia = SIZE_ORDER.indexOf(a.name);
        const ib = SIZE_ORDER.indexOf(b.name);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
  }, [maisonItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = maisonItems.filter((it) => {
      if (category !== 'all' && it.category !== category) return false;
      if (selectedBrand && it.brand !== selectedBrand) return false;
      if (selectedSize && it.sizeGroup !== selectedSize) return false;
      if (onlyMint && !it.condition.isMint) return false;
      if (q) {
        const hay = `${it.title} ${it.brand} ${it.size} ${CATEGORY_LABELS[it.category]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'price_asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortMode === 'price_desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [maisonItems, category, selectedBrand, selectedSize, onlyMint, search, sortMode]);

  const crossSearchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return 0;
    return otherMaisonItems.filter((it) => {
      const hay = `${it.title} ${it.brand} ${it.size} ${CATEGORY_LABELS[it.category]}`.toLowerCase();
      return hay.includes(q);
    }).length;
  }, [otherMaisonItems, search]);

  const favoriteItems = useMemo(
    () => allItems.filter((it) => favorites.includes(it.id)),
    [allItems, favorites],
  );

  const cartItems = useMemo(
    () => allItems.filter((it) => cart.includes(it.id)),
    [allItems, cart],
  );

  const cartTotal = useMemo(
    () => cartItems.reduce((sum, it) => sum + it.price, 0),
    [cartItems],
  );

  const activeFiltersCount =
    (selectedBrand ? 1 : 0) +
    (selectedSize ? 1 : 0) +
    (onlyMint ? 1 : 0) +
    (sortMode !== 'newest' ? 1 : 0);

  const handleSwitchMaison = useCallback(
    (target: MaisonId, keepSearch = false) => {
      if (target === maison && activeTab === 'catalog') return;
      hapticSelect();
      setMaison(target);
      setActiveTab('catalog');
      setCategory('all');
      setSelectedBrand('');
      setSelectedSize('');
      setOnlyMint(false);
      setVisibleLimit(24);
      if (!keepSearch) setSearch('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [maison, activeTab],
  );

  const handleToggleFavorite = useCallback(
    (id: string) => {
      hapticImpact('light');
      setFavBump(true);
      window.setTimeout(() => setFavBump(false), 380);
      setFavorites((prev) => {
        const exists = prev.includes(id);
        showToast(exists ? 'Убрано из избранного' : 'Добавлено в избранное');
        return exists ? prev.filter((x) => x !== id) : [id, ...prev];
      });
    },
    [showToast],
  );

  const handleToggleCart = useCallback(
    (id: string) => {
      hapticSuccess();
      setCartBump(true);
      window.setTimeout(() => setCartBump(false), 400);
      setCart((prev) => {
        const exists = prev.includes(id);
        showToast(exists ? 'Убрано из корзины' : 'Добавлено в корзину');
        return exists ? prev.filter((x) => x !== id) : [id, ...prev];
      });
    },
    [showToast],
  );

  const resetFilters = useCallback(() => {
    hapticSelect();
    setCategory('all');
    setSelectedBrand('');
    setSelectedSize('');
    setOnlyMint(false);
    setSortMode('newest');
    setSearch('');
  }, []);

  const handleQuickCategory = useCallback((cat: CategoryId) => {
    hapticSelect();
    setCategory(cat);
    setVisibleLimit(24);
    const el = document.getElementById('catalog-controls');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const counts = catalog?.counts ?? { total: 0, casavillaro: 0, pantsbands: 0 };
  const appRevealed = !splashVisible || splashExiting;

  if (error) {
    return (
      <div className="splash-screen">
        <div className="splash-card">
          <CombinedMaisonBadge />
          <p className="splash-error">{error}</p>
          <button
            type="button"
            className="apply-filter-btn"
            onClick={() => window.location.reload()}
          >
            Повторить
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <EntranceSplash
        visible={splashVisible}
        exiting={splashExiting}
        ready={!loading && Boolean(catalog)}
        counts={catalog?.counts ?? null}
        onSkip={dismissSplash}
      />

      <div className={`app-shell ${appRevealed ? 'is-revealed' : 'is-hidden-behind-splash'}`}>
        {/* Sticky Dual-Maison Brand Switcher Header */}
        <header className="top-header">
          <div className="maison-switcher" role="tablist" aria-label="Выбор проекта">
            <div
              className={`switcher-thumb ${maison === 'pantsbands' ? 'is-right' : 'is-left'}`}
              aria-hidden="true"
            />

            <button
              type="button"
              role="tab"
              aria-selected={maison === 'casavillaro'}
              className={`switcher-btn ${maison === 'casavillaro' ? 'is-active' : ''}`}
              onClick={() => handleSwitchMaison('casavillaro')}
            >
              <FleurDeLisIcon size={15} className="switcher-icon-cv" />
              <span className="switcher-title-cv">CASA VILLARÓ</span>
              <span className="switcher-count">{counts.casavillaro}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={maison === 'pantsbands'}
              className={`switcher-btn ${maison === 'pantsbands' ? 'is-active' : ''}`}
              onClick={() => handleSwitchMaison('pantsbands')}
            >
              <img
                src={
                  maison === 'pantsbands'
                    ? './brand/pb-head-cream.webp'
                    : './brand/pb-head-burgundy.webp'
                }
                alt=""
                width={16}
                height={16}
                className="switcher-icon-pb"
              />
              <span className="switcher-title-pb">PANTS BANDS</span>
              <span className="switcher-count">{counts.pantsbands}</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="main-content">
          {activeTab === 'catalog' && (
            <div key={`tab-catalog-${maison}`} className="tab-transition">
              {appRevealed && (
                <MaisonHero
                  maison={maison}
                  itemCount={maisonItems.length}
                  otherCount={otherMaisonItems.length}
                  outerwearCount={categoryCounts.outerwear}
                  accessoriesCount={categoryCounts.accessories}
                  topsCount={categoryCounts.tops}
                  bottomsCount={categoryCounts.bottoms}
                  onQuickCategory={handleQuickCategory}
                  onSwitchMaison={(target) => handleSwitchMaison(target)}
                />
              )}

              {/* Search + Filters + Category Rail */}
              <section id="catalog-controls" className="catalog-controls">
                <div className="search-row">
                  <div className="search-input-wrap">
                    <Search size={16} className="search-icon" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setVisibleLimit(24);
                      }}
                      placeholder={
                        maison === 'casavillaro'
                          ? 'Moncler, Prada, пуховик...'
                          : 'Nike, худи, карго, размер...'
                      }
                      className="search-input"
                    />
                    {search && (
                      <button
                        type="button"
                        className="search-clear"
                        onClick={() => setSearch('')}
                        aria-label="Очистить поиск"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`filter-trigger-btn ${activeFiltersCount > 0 ? 'has-active' : ''}`}
                    onClick={() => {
                      hapticSelect();
                      setFilterOpen(true);
                    }}
                    aria-label="Фильтры"
                  >
                    <SlidersHorizontal size={17} />
                    {activeFiltersCount > 0 && (
                      <span className="filter-badge">{activeFiltersCount}</span>
                    )}
                  </button>
                </div>

                {/* Category Chips */}
                <div className="category-rail" role="tablist">
                  {CAT_ORDER.filter((c) => c === 'all' || categoryCounts[c] > 0).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`cat-chip ${category === cat ? 'is-active' : ''}`}
                      onClick={() => {
                        hapticSelect();
                        setCategory(cat);
                        setVisibleLimit(24);
                      }}
                    >
                      <span>{CATEGORY_LABELS[cat]}</span>
                      <span className="cat-chip-count">{categoryCounts[cat]}</span>
                    </button>
                  ))}
                </div>

                {/* Active Filter Pills Summary */}
                {(selectedBrand || selectedSize || onlyMint || sortMode !== 'newest') && (
                  <div className="active-filters-bar">
                    {selectedBrand && (
                      <button
                        type="button"
                        className="active-pill"
                        onClick={() => setSelectedBrand('')}
                      >
                        {selectedBrand} <X size={12} />
                      </button>
                    )}
                    {selectedSize && (
                      <button
                        type="button"
                        className="active-pill"
                        onClick={() => setSelectedSize('')}
                      >
                        Размер: {selectedSize} <X size={12} />
                      </button>
                    )}
                    {onlyMint && (
                      <button
                        type="button"
                        className="active-pill"
                        onClick={() => setOnlyMint(false)}
                      >
                        Только 10/10 <X size={12} />
                      </button>
                    )}
                    {sortMode !== 'newest' && (
                      <button
                        type="button"
                        className="active-pill"
                        onClick={() => setSortMode('newest')}
                      >
                        {sortMode === 'price_asc' ? 'Дешевле' : 'Дороже'} <X size={12} />
                      </button>
                    )}
                  </div>
                )}

                {/* Cross-Maison Search Discovery Banner */}
                {crossSearchMatches > 0 && (
                  <button
                    type="button"
                    className="cross-search-banner"
                    onClick={() => handleSwitchMaison(otherMaison, true)}
                  >
                    <Sparkles size={15} />
                    <span>
                      В проекте{' '}
                      <strong>
                        {otherMaison === 'casavillaro' ? 'CASA VILLARÓ' : 'PANTS BANDS'}
                      </strong>{' '}
                      найдено ещё <strong>{crossSearchMatches}</strong> по запросу «{search.trim()}»
                    </span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </section>

              {/* Product Grid */}
              <section className="catalog-section">
                <div className="catalog-meta-row">
                  <span className="catalog-section-title">
                    {maison === 'casavillaro' ? 'Витрина CASA VILLARÓ' : 'Наличие PANTS BANDS'}
                  </span>
                  <span className="catalog-section-count">
                    {filteredItems.length} из {maisonItems.length}
                  </span>
                </div>

                {filteredItems.length === 0 ? (
                  <div className="empty-state">
                    <p>По выбранным параметрам ничего не нашлось</p>
                    <button type="button" className="secondary-btn" onClick={resetFilters}>
                      Сбросить фильтры
                    </button>
                  </div>
                ) : (
                  <>
                    <div
                      key={`grid-${maison}-${category}-${selectedBrand}-${selectedSize}-${sortMode}`}
                      className="products-grid"
                    >
                      {filteredItems.slice(0, visibleLimit).map((item, idx) => (
                        <ProductCard
                          key={item.id}
                          item={item}
                          index={idx}
                          isFavorite={favorites.includes(item.id)}
                          inCart={cart.includes(item.id)}
                          onOpen={(it) => {
                            hapticSelect();
                            setActiveItem(it);
                          }}
                          onToggleFavorite={handleToggleFavorite}
                          onToggleCart={handleToggleCart}
                        />
                      ))}
                    </div>

                    {visibleLimit < filteredItems.length && (
                      <div className="load-more-wrap">
                        <button
                          type="button"
                          className="load-more-btn"
                          onClick={() => setVisibleLimit((n) => n + 24)}
                        >
                          Показать ещё ({filteredItems.length - visibleLimit})
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          )}

          {/* Favorites Tab */}
          {activeTab === 'favorites' && (
            <section key="tab-favs" className="tab-page tab-transition">
              <div className="tab-page-head">
                <h2>Избранное</h2>
                <span>{favoriteItems.length} поз.</span>
              </div>
              {favoriteItems.length === 0 ? (
                <div className="empty-state">
                  <Heart size={32} className="empty-icon" />
                  <h3>Пока пусто</h3>
                  <p>Нажимайте на сердечко на карточках, чтобы сохранить вещи из обоих проектов</p>
                  <button
                    type="button"
                    className="apply-filter-btn"
                    onClick={() => setActiveTab('catalog')}
                  >
                    Перейти в каталог
                  </button>
                </div>
              ) : (
                <div className="products-grid">
                  {favoriteItems.map((item, idx) => (
                    <ProductCard
                      key={item.id}
                      item={item}
                      index={idx}
                      isFavorite
                      inCart={cart.includes(item.id)}
                      showMaisonTag
                      onOpen={(it) => setActiveItem(it)}
                      onToggleFavorite={handleToggleFavorite}
                      onToggleCart={handleToggleCart}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Cart Tab */}
          {activeTab === 'cart' && (
            <section key="tab-cart" className="tab-page tab-transition">
              <div className="tab-page-head">
                <h2>Корзина</h2>
                {cartItems.length > 0 && (
                  <button
                    type="button"
                    className="text-reset-btn"
                    onClick={() => {
                      hapticImpact('light');
                      setCart([]);
                    }}
                  >
                    <Trash2 size={14} />
                    <span>Очистить</span>
                  </button>
                )}
              </div>

              {cartItems.length === 0 ? (
                <div className="empty-state">
                  <ShoppingBag size={32} className="empty-icon" />
                  <h3>Корзина пуста</h3>
                  <p>
                    Можно собрать вещи сразу из CASA VILLARÓ и PANTS BANDS и оформить единый заказ в
                    один клик
                  </p>
                  <button
                    type="button"
                    className="apply-filter-btn"
                    onClick={() => setActiveTab('catalog')}
                  >
                    Смотреть наличие
                  </button>
                </div>
              ) : (
                <div className="cart-layout">
                  <div className="cart-list">
                    {cartItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="cart-row card-stagger"
                        style={{ '--stagger-delay': `${idx * 45}ms` } as React.CSSProperties}
                        onClick={() => setActiveItem(item)}
                      >
                        <img src={`./${item.thumb}`} alt={item.title} className="cart-thumb" />
                        <div className="cart-info">
                          <span className={`cart-maison-label ${item.maison}`}>
                            {item.maison === 'casavillaro' ? 'CASA VILLARÓ' : 'PANTS BANDS'}
                          </span>
                          <h4 className="cart-title">{item.title}</h4>
                          <div className="cart-sub">
                            <span>Размер: {item.size}</span>
                            <span>·</span>
                            <span>{item.condition.score}</span>
                          </div>
                          <div className="cart-price">{formatPrice(item.price)}</div>
                        </div>
                        <button
                          type="button"
                          className="cart-remove-btn"
                          aria-label="Удалить из корзины"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleCart(item.id);
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="cart-summary-card">
                    <div className="cart-summary-row">
                      <span>Позиций в заказе</span>
                      <strong>{cartItems.length} шт.</strong>
                    </div>
                    <div className="cart-summary-row is-total">
                      <span>Итого</span>
                      <strong>{formatPrice(cartTotal)}</strong>
                    </div>
                    <p className="cart-summary-note">
                      Заказ откроется в чате с менеджером @kishzaika с готовым списком вещей,
                      размерами и ссылками.
                    </p>
                    <button
                      type="button"
                      className="modal-order-btn is-full has-shimmer"
                      onClick={() => {
                        hapticImpact('medium');
                        openTelegramUrl(buildCartOrderUrl(cartItems));
                      }}
                    >
                      <Send size={16} />
                      <span>Оформить заказ у @kishzaika</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Info & Reviews Tab */}
          {activeTab === 'info' && (
            <div key="tab-info" className="tab-transition">
              <InfoReviewsView reviews={reviews} counts={counts} />
            </div>
          )}
        </main>

        {/* Bottom Floating Navigation Bar */}
        <nav className="bottom-nav" aria-label="Навигация">
          <button
            type="button"
            className={`nav-item ${activeTab === 'catalog' ? 'is-active' : ''}`}
            onClick={() => {
              hapticSelect();
              setActiveTab('catalog');
            }}
          >
            <Store size={20} className="nav-svg" />
            <span>Каталог</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'favorites' ? 'is-active' : ''}`}
            onClick={() => {
              hapticSelect();
              setActiveTab('favorites');
            }}
          >
            <span className={`nav-icon-wrap ${favBump ? 'is-bumping' : ''}`}>
              <Heart size={20} className="nav-svg" />
              {favorites.length > 0 && <span className="nav-badge">{favorites.length}</span>}
            </span>
            <span>Избранное</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'cart' ? 'is-active' : ''}`}
            onClick={() => {
              hapticSelect();
              setActiveTab('cart');
            }}
          >
            <span className={`nav-icon-wrap ${cartBump ? 'is-bumping' : ''}`}>
              <ShoppingBag size={20} className="nav-svg" />
              {cart.length > 0 && <span className="nav-badge">{cart.length}</span>}
            </span>
            <span>Корзина</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'info' ? 'is-active' : ''}`}
            onClick={() => {
              hapticSelect();
              setActiveTab('info');
            }}
          >
            <Info size={20} className="nav-svg" />
            <span>Отзывы</span>
          </button>
        </nav>

        {/* Product Detail Bottom Sheet */}
        <ProductModal
          item={activeItem}
          isFavorite={activeItem ? favorites.includes(activeItem.id) : false}
          inCart={activeItem ? cart.includes(activeItem.id) : false}
          onClose={() => setActiveItem(null)}
          onToggleFavorite={handleToggleFavorite}
          onToggleCart={handleToggleCart}
        />

        {/* Advanced Filters Bottom Sheet */}
        <FilterSheet
          open={filterOpen}
          brands={brandOptions}
          sizes={sizeOptions}
          selectedBrand={selectedBrand}
          selectedSize={selectedSize}
          onlyMint={onlyMint}
          sortMode={sortMode}
          resultCount={filteredItems.length}
          onSelectBrand={(b) => {
            hapticSelect();
            setSelectedBrand(b);
          }}
          onSelectSize={(s) => {
            hapticSelect();
            setSelectedSize(s);
          }}
          onToggleMint={() => {
            hapticSelect();
            setOnlyMint((v) => !v);
          }}
          onSelectSort={(m) => {
            hapticSelect();
            setSortMode(m);
          }}
          onReset={resetFilters}
          onClose={() => setFilterOpen(false)}
        />

        {/* Toast Notification */}
        {toast && (
          <div key={toast} className="toast-pill">
            {toast}
          </div>
        )}
      </div>
    </>
  );
};

export default App;
