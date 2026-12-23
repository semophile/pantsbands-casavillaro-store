import type { ProductItem } from '../types/catalog';
import type { ShelfMeta } from '../lib/shop';
import { ItemCard } from './ItemCard';

const RAIL_LIMIT = 9;

interface Props {
  meta: ShelfMeta;
  items: ProductItem[];
  saved: Set<string>;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
  onAll: () => void;
}

export function Shelf({ meta, items, saved, onOpen, onSave, onAll }: Props) {
  const rest = items.length - RAIL_LIMIT;
  return (
    <section className="shelf" aria-label={meta.title}>
      <button type="button" className="shelf-head" onClick={onAll}>
        <h2>{meta.title}</h2>
        <span className="shelf-count">{items.length}</span>
        <p>{meta.line}</p>
      </button>
      <div className="rail">
        {items.slice(0, RAIL_LIMIT).map((it) => (
          <ItemCard key={it.id} item={it} saved={saved.has(it.id)} onOpen={onOpen} onSave={onSave} />
        ))}
        {rest > 0 && (
          <button type="button" className="rail-more" onClick={onAll}>
            <span>Ещё {rest}</span>
          </button>
        )}
      </div>
    </section>
  );
}
