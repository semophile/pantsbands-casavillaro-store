import type { ProductItem } from '../types/catalog';
import { formatPrice, itemName } from '../lib/shop';
import { LoggiaBay } from '../brand/Loggia';

interface Props {
  items: ProductItem[];
  onOpen: (item: ProductItem) => void;
}

export function CasaHero({ items, onOpen }: Props) {
  return (
    <header className="cv-hero">
      <img className="cv-crest" src="./brand/casa-crest.svg" alt="Casa Villaró, Italia" width={640} height={590} />
      <h1>Холод вам к&nbsp;лицу</h1>
      <p>Moncler, Prada, Hermès, Gucci. Только&nbsp;оригинал.</p>
      {items.length > 0 && (
        <div className="loggia">
          {items.map((it, i) => (
            <button type="button" className="loggia-bay" style={{ zIndex: items.length - i }} key={it.id} onClick={() => onOpen(it)}>
              <LoggiaBay first={i === 0} last={i === items.length - 1}>
                <img src={`./${it.card}`} alt="" loading={i < 2 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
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
