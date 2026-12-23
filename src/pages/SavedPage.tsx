import type { ProductItem } from '../types/catalog';
import { ItemCard } from '../components/ItemCard';
import { plural } from '../lib/shop';

interface Props {
  items: ProductItem[];
  gone: number;
  saved: Set<string>;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
  onBrowse: () => void;
}

export function SavedPage({ items, gone, saved, onOpen, onSave, onBrowse }: Props) {
  return (
    <div className="page">
      <h1>Избранное</h1>
      {gone > 0 && <p className="page-note">{plural(gone, 'вещь продана', 'вещи проданы', 'вещей продано')}</p>}
      {items.length > 0 ? (
        <div className="grid">
          {items.map((it) => (
            <ItemCard key={it.id} item={it} saved={saved.has(it.id)} onOpen={onOpen} onSave={onSave} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>Здесь пока пусто</p>
          <button type="button" className="btn btn-main" onClick={onBrowse}>
            В каталог
          </button>
        </div>
      )}
    </div>
  );
}
