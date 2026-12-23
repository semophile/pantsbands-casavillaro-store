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
      {gone > 0 && <p className="page-note">{plural(gone, 'вещь уже забрали', 'вещи уже забрали', 'вещей уже забрали')}. Здесь только то, что ещё в наличии.</p>}
      {items.length > 0 ? (
        <div className="grid">
          {items.map((it) => (
            <ItemCard key={it.id} item={it} saved={saved.has(it.id)} onOpen={onOpen} onSave={onSave} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>Нажмите сердечко на вещи, и она будет ждать здесь. Но не вечно: каждая одна.</p>
          <button type="button" className="btn btn-main" onClick={onBrowse}>
            Выбрать вещи
          </button>
        </div>
      )}
    </div>
  );
}
