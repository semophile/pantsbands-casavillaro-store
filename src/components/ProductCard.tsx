import React from 'react';
import { Check, Heart, Plus } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import { formatPrice } from '../utils/telegram';

interface ProductCardProps {
  item: ProductItem;
  isFavorite: boolean;
  inCart: boolean;
  showMaisonTag?: boolean;
  onOpen: (item: ProductItem) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCart: (id: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  isFavorite,
  inCart,
  showMaisonTag = false,
  onOpen,
  onToggleFavorite,
  onToggleCart,
}) => {
  return (
    <article
      className={`product-card ${item.maison === 'casavillaro' ? 'card-cv' : 'card-pb'}`}
      onClick={() => onOpen(item)}
    >
      <div className="product-card-media">
        <img
          src={`./${item.thumb}`}
          alt={item.title}
          loading="lazy"
          decoding="async"
          className="product-card-img"
        />

        {/* Top Badges */}
        <div className="product-card-top">
          <span className="size-badge">{item.size}</span>
          <button
            type="button"
            className={`icon-pill fav-btn ${isFavorite ? 'is-active' : ''}`}
            aria-label={isFavorite ? 'Убрать из избранного' : 'В избранное'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(item.id);
            }}
          >
            <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Bottom Media Row: Condition + Photo Count */}
        <div className="product-card-bottom-overlay">
          <span className={`cond-pill ${item.condition.isMint ? 'is-mint' : 'is-good'}`}>
            {item.condition.score}
          </span>
          {item.photos.length > 1 && (
            <span className="photo-count-pill">{item.photos.length} фото</span>
          )}
        </div>
      </div>

      <div className="product-card-body">
        <div className="product-card-meta">
          <span className="brand-tag">{item.brand}</span>
          {showMaisonTag && (
            <span className={`maison-mini-tag ${item.maison}`}>
              {item.maison === 'casavillaro' ? 'CV' : 'PB'}
            </span>
          )}
        </div>

        <h3 className="product-card-title">{item.title}</h3>

        <div className="product-card-footer">
          <span className="product-card-price">{formatPrice(item.price)}</span>
          <button
            type="button"
            className={`quick-cart-btn ${inCart ? 'is-in-cart' : ''}`}
            aria-label={inCart ? 'В корзине' : 'Добавить в корзину'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCart(item.id);
            }}
          >
            {inCart ? <Check size={15} strokeWidth={2.5} /> : <Plus size={16} strokeWidth={2.4} />}
          </button>
        </div>
      </div>
    </article>
  );
};
