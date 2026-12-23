import { memo, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { CategoryId, HouseId, ProductItem, SortMode } from '../types/catalog';
import { SHELVES, countItems, fitsSize, letterSizes, sortItems } from '../lib/shop';
import { haptic } from '../lib/telegram';
import { CasaHero } from '../components/CasaHero';
import { Gateway } from '../components/Gateway';
import { ItemCard } from '../components/ItemCard';
import { PantsHero } from '../components/PantsHero';
import { Shelf } from '../components/Shelf';

interface Props {
  house: HouseId;
  items: ProductItem[];
  category: CategoryId | null;
  size: string | null;
  saved: Set<string>;
  onCategory: (c: CategoryId | null) => void;
  onSize: (s: string | null) => void;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
  onSearch: () => void;
  onEnter: (to: HouseId, from: DOMRect | null) => void;
}

export const HousePage = memo(function HousePage(p: Props) {
  const { house, items, category, size, saved, onOpen, onSave } = p;
  const [sort, setSort] = useState<SortMode>('newest');
  const [brand, setBrand] = useState('');
  const casa = house === 'casavillaro';

  const sizes = useMemo(() => letterSizes(items), [items]);
  const shelves = useMemo(
    () =>
      SHELVES[house]
        .map((meta) => {
          const all = items.filter((it) => it.category === meta.id);
          return { meta, all, fit: all.filter((it) => fitsSize(it, size)) };
        })
        .filter((s) => s.all.length > 0),
    [house, items, size],
  );
  const featured = useMemo(
    () => items.filter((it) => it.category === 'puffers' && it.cut).slice(0, 8),
    [items],
  );

  const current = category ? shelves.find((s) => s.meta.id === category) : undefined;
  const brands = useMemo(() => {
    const n = new Map<string, number>();
    for (const it of current?.all ?? []) n.set(it.brand, (n.get(it.brand) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [current]);
  const activeBrand = brands.includes(brand) ? brand : '';
  const grid = useMemo(
    () => sortItems((current?.fit ?? []).filter((it) => !activeBrand || it.brand === activeBrand), sort),
    [current, activeBrand, sort],
  );

  const pick = (c: CategoryId | null) => {
    haptic.select();
    setBrand('');
    p.onCategory(c);
  };

  const sizeRow = sizes.length > 1 && (
    <div className="sizes" role="group" aria-label={casa ? 'Ваш размер' : 'Твой размер'}>
      <span>{casa ? 'Ваш размер' : 'Твой размер'}</span>
      <div>
        {sizes.map((s) => (
          <button
            type="button"
            key={s}
            aria-pressed={size === s}
            onClick={() => {
              haptic.select();
              p.onSize(size === s ? null : s);
            }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="house">
      {!current && (casa ? <CasaHero items={featured} onOpen={onOpen} /> : <PantsHero pantsCount={shelves.find((s) => s.meta.id === 'pants')?.all.length ?? 0} onPants={() => pick('pants')} />)}

      <div className="bar">
        <button type="button" className="bar-search" aria-label="Поиск" onClick={p.onSearch}>
          <Search size={20} strokeWidth={2} />
        </button>
        <div className="chips" role="group" aria-label="Категории">
          <button type="button" aria-pressed={!current} onClick={() => pick(null)}>
            Всё
          </button>
          {shelves.map(({ meta }) => (
            <button type="button" key={meta.id} aria-pressed={current?.meta.id === meta.id} onClick={() => pick(meta.id)}>
              {meta.chip}
            </button>
          ))}
        </div>
      </div>

      {current ? (
        <section className="category" key={current.meta.id}>
          <div className="category-head">
            <h1>{current.meta.title}</h1>
            <p>{current.meta.line}</p>
          </div>
          {sizeRow}
          <div className="tools">
            {brands.length > 1 ? (
              <label>
                <span className="vh">Бренд</span>
                <select value={activeBrand} onChange={(e) => setBrand(e.target.value)}>
                  <option value="">Все бренды</option>
                  {brands.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>
            ) : (
              <span />
            )}
            <label>
              <span className="vh">Порядок</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
                <option value="newest">Сначала новые</option>
                <option value="price_asc">Сначала дешевле</option>
                <option value="price_desc">Сначала дороже</option>
              </select>
            </label>
          </div>
          {grid.length > 0 ? (
            <div className="grid">
              {grid.map((it, i) => (
                <ItemCard key={it.id} item={it} saved={saved.has(it.id)} eager={i < 4} onOpen={onOpen} onSave={onSave} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <p>В размере {size} здесь сейчас пусто. Завоз бывает часто, загляните позже или посмотрите все размеры.</p>
              <button type="button" className="btn btn-main" onClick={() => p.onSize(null)}>
                Показать все размеры
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          {sizeRow}
          {size && (
            <p className="size-note">
              Показываем размер {size}: {countItems(shelves.reduce((n, s) => n + s.fit.length, 0))}.
            </p>
          )}
          {shelves
            .filter((s) => s.fit.length > 0)
            .map(({ meta, fit }) => (
              <Shelf key={meta.id} meta={meta} items={fit} saved={saved} onOpen={onOpen} onSave={onSave} onAll={() => pick(meta.id)} />
            ))}
          <Gateway to={casa ? 'pantsbands' : 'casavillaro'} onEnter={p.onEnter} />
        </>
      )}
    </div>
  );
});
