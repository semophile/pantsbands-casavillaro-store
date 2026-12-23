import { memo } from 'react';
import { Heart } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import { formatPrice, itemName } from '../lib/shop';

interface Props {
  item: ProductItem;
  saved: boolean;
  eager?: boolean;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
}

export const ItemCard = memo(function ItemCard({ item, saved, eager, onOpen, onSave }: Props) {
  return (
    <article className="card" data-house={item.maison}>
      <button type="button" className="card-open" onClick={() => onOpen(item)}>
        <span className="card-tile">
          <img
            src={`./${item.card}`}
            alt=""
            width={480}
            height={600}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
          />
          {item.sizes.length > 0 && <span className="card-size">{item.size}</span>}
        </span>
        <span className="card-brand">{item.brand}</span>
        <span className="card-name">{itemName(item)}</span>
        <span className="card-price">{formatPrice(item.price)}</span>
      </button>
      <button
        type="button"
        className="card-save"
        aria-pressed={saved}
        aria-label={saved ? 'Убрать из избранного' : 'Сохранить в избранное'}
        onClick={() => onSave(item.id)}
      >
        <Heart size={19} strokeWidth={1.8} />
      </button>
    </article>
  );
});
