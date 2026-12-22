import React, { useState } from 'react';
import { Check, Heart, Plus } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import { formatPrice } from '../utils/telegram';

interface ProductCardProps {
  item: ProductItem;
  index?: number;
  isFavorite: boolean;
  inCart: boolean;
  showMaisonTag?: boolean;
  onOpen: (item: ProductItem) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCart: (id: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  index = 0,
  isFavorite,
  inCart,
  showMaisonTag = false,
  onOpen,
  onToggleFavorite,
  onToggleCart,
}) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [favBurst, setFavBurst] = useState(false);
  const [cartPop, setCartPop] = useState(false);

  const staggerMs = Math.min(index, 11) * 38;

  const handleFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isFavorite) {
      setFavBurst(true);
      window.setTimeout(() => setFavBurst(false), 450);
    }
    onToggleFavorite(item.id);
  };

  const handleCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCartPop(true);
    window.setTimeout(() => setCartPop(false), 360);
    onToggleCart(item.id);
  };

  return (
    <article
      className={`product-card card-stagger ${item.maison === 'casavillaro' ? 'card-cv' : 'card-pb'}`}
      style={{ '--stagger-delay': `${staggerMs}ms` } as React.CSSProperties}
      onClick={() => onOpen(item)}
    >
      <div className={`product-card-media ${imgLoaded ? 'is-loaded' : 'is-skeleton'}`}>
        <img
          src={`./${item.thumb}`}
          alt={item.title}
          loading={index < 4 ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgLoaded(true)}
          className={`product-card-img ${imgLoaded ? 'is-visible' : ''}`}
        />

        {/* Top Badges */}
        <div className="product-card-top">
          <span className="size-badge">{item.size}</span>
          <button
            type="button"
            className={`icon-pill fav-btn ${isFavorite ? 'is-active' : ''} ${favBurst ? 'is-bursting' : ''}`}
            aria-label={isFavorite ? 'Убрать из избранного' : 'В избранное'}
            onClick={handleFav}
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
            className={`quick-cart-btn ${inCart ? 'is-in-cart' : ''} ${cartPop ? 'is-popping' : ''}`}
            aria-label={inCart ? 'В корзине' : 'Добавить в корзину'}
            onClick={handleCart}
          >
            {inCart ? <Check size={15} strokeWidth={2.5} /> : <Plus size={16} strokeWidth={2.4} />}
          </button>
        </div>
      </div>
    </article>
  );
};
