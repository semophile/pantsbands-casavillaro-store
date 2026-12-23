import { X } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import { HOUSE_NAME, cartOrderUrl, countItems, formatPrice, itemName, plural } from '../lib/shop';
import { haptic, openLink } from '../lib/telegram';

interface Props {
  items: ProductItem[];
  gone: number;
  onOpen: (item: ProductItem) => void;
  onRemove: (id: string) => void;
  onBrowse: () => void;
}

export function CartPage({ items, gone, onOpen, onRemove, onBrowse }: Props) {
  const total = items.reduce((sum, it) => sum + it.price, 0);
  return (
    <div className="page">
      <h1>Корзина</h1>
      {gone > 0 && <p className="page-note">{plural(gone, 'вещь уже забрали', 'вещи уже забрали', 'вещей уже забрали')}, мы убрали это из списка.</p>}
      {items.length === 0 ? (
        <div className="empty">
          <p>Пока пусто. Сложите сюда вещи из обоих магазинов и отправьте менеджеру одним сообщением.</p>
          <button type="button" className="btn btn-main" onClick={onBrowse}>
            Выбрать вещи
          </button>
        </div>
      ) : (
        <>
          {(['pantsbands', 'casavillaro'] as const).map((house) => {
            const own = items.filter((it) => it.maison === house);
            if (own.length === 0) return null;
            return (
              <section className="cart-group" key={house}>
                <h2>{HOUSE_NAME[house]}</h2>
                {own.map((it) => (
                  <div className="cart-row" key={it.id}>
                    <button type="button" className="cart-open" onClick={() => onOpen(it)}>
                      <span className="card-tile" data-house={house}>
                        <img src={`./${it.card}`} alt="" loading="lazy" decoding="async" />
                      </span>
                      <span className="cart-text">
                        <strong>{it.brand}</strong>
                        <span>{itemName(it)}</span>
                        <span>Размер {it.size}</span>
                        <b>{formatPrice(it.price)}</b>
                      </span>
                    </button>
                    <button type="button" className="cart-remove" aria-label={`Убрать ${it.brand}`} onClick={() => onRemove(it.id)}>
                      <X size={20} strokeWidth={1.8} />
                    </button>
                  </div>
                ))}
              </section>
            );
          })}
          <div className="cart-total">
            <span>{countItems(items.length)}</span>
            <strong>{formatPrice(total)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-main btn-wide"
            onClick={() => {
              haptic.success();
              openLink(cartOrderUrl(items));
            }}
          >
            Отправить заказ менеджеру
          </button>
          <p className="page-note">Откроется чат с готовым списком. Наличие, оплату и доставку подтвердят там же.</p>
        </>
      )}
    </div>
  );
}
