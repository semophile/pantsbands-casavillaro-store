import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { HouseId, ProductItem } from '../types/catalog';
import { HOUSE_NAME, searchItems } from '../lib/shop';
import { ItemCard } from '../components/ItemCard';

interface Props {
  items: ProductItem[];
  house: HouseId;
  saved: Set<string>;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
  onClose: () => void;
}

export function SearchPage({ items, house, saved, onOpen, onSave, onClose }: Props) {
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const found = useMemo(() => searchItems(items, q), [items, q]);
  const hints = useMemo(() => {
    const n = new Map<string, number>();
    for (const it of items) if (it.maison === house) n.set(it.brand, (n.get(it.brand) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([b]) => b);
  }, [items, house]);
  const order: HouseId[] = house === 'pantsbands' ? ['pantsbands', 'casavillaro'] : ['casavillaro', 'pantsbands'];

  return (
    <div className="search" role="dialog" aria-modal="true" aria-label="Поиск">
      <form
        className="search-bar"
        onSubmit={(e) => {
          e.preventDefault();
          input.current?.blur();
        }}
      >
        <input
          ref={input}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Найк, пуховик, оверсайз"
          aria-label="Что ищем"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="button" aria-label="Закрыть поиск" onClick={onClose}>
          <X size={24} strokeWidth={1.8} />
        </button>
      </form>
      {!q.trim() ? (
        <div className="search-hints">
          {hints.map((b) => (
            <button type="button" key={b} onClick={() => setQ(b)}>
              {b}
            </button>
          ))}
        </div>
      ) : found.length === 0 ? (
        <div className="empty">
          <p>Такого сейчас нет. Попробуйте название бренда или тип вещи: «Moncler», «худи», «карго».</p>
        </div>
      ) : (
        order.map((h) => {
          const own = found.filter((it) => it.maison === h);
          return own.length === 0 ? null : (
            <section key={h}>
              <h2>{HOUSE_NAME[h]}</h2>
              <div className="grid">
                {own.map((it) => (
                  <ItemCard key={it.id} item={it} saved={saved.has(it.id)} onOpen={onOpen} onSave={onSave} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
