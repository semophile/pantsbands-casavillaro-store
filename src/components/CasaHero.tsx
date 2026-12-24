import type { ProductItem } from '../types/catalog';
import { formatPrice, itemName } from '../lib/shop';
import { LoggiaBay } from '../brand/Loggia';
import { warmUp } from './ItemCard';
import { Photo } from './Photo';

interface Props {
  items: ProductItem[];
  onOpen: (item: ProductItem) => void;
}

export function CasaHero({ items, onOpen }: Props) {
  return (
    <header className="cv-hero">
      <h1>
        <img className="cv-crest" src="./brand/casa-crest.svg" alt="Casa Villaró" width={640} height={590} />
      </h1>
      {items.length > 0 && (
        <div className="loggia">
          {items.map((it, i) => (
            <button type="button" className="loggia-bay" style={{ zIndex: items.length - i }} key={it.id} onPointerDown={() => warmUp(it)} onClick={() => onOpen(it)}>
              <LoggiaBay first={i === 0} last={i === items.length - 1}>
                <Photo src={it.card} alt="" eager={i < 4} />
              </LoggiaBay>
              <span className="loggia-brand">{it.brand}</span>
              <span className="loggia-name">{itemName(it)}</span>
              <span className="loggia-price">{formatPrice(it.price)}</span>
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
