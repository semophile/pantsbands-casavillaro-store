import { memo } from 'react';
import { Heart } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import { formatPrice, itemName } from '../lib/shop';
import { Photo } from './Photo';

interface Props {
  item: ProductItem;
  saved: boolean;
  eager?: boolean;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
}

const warmed = new Set<string>();
/** Start loading the big photo on touch, before the tap is even finished. */
export function warmUp(item: ProductItem): void {
  if (warmed.has(item.id)) return;
  warmed.add(item.id);
  new Image().src = `./${item.photos[0]}`;
}

export const ItemCard = memo(function ItemCard({ item, saved, eager, onOpen, onSave }: Props) {
  return (
    <article className="card" data-house={item.maison}>
      <button type="button" className="card-open" onPointerDown={() => warmUp(item)} onClick={() => onOpen(item)}>
        <span className="card-tile">
          <Photo src={item.card} alt="" width={480} height={600} eager={eager} />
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
