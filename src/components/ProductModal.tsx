import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Ruler,
  Send,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
  ZoomIn,
} from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import {
  buildSingleOrderUrl,
  formatPrice,
  hapticImpact,
  hapticSelect,
  openTelegramUrl,
} from '../utils/telegram';
import { FleurDeLisIcon } from './BrandArtwork';

interface ProductModalProps {
  item: ProductItem | null;
  isFavorite: boolean;
  inCart: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleCart: (id: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  item,
  isFavorite,
  inCart,
  onClose,
  onToggleFavorite,
  onToggleCart,
}) => {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev' | 'none'>('none');
  const [dragX, setDragX] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [closing, setClosing] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isHorizontalSwipe = useRef(false);

  useEffect(() => {
    setPhotoIdx(0);
    setSlideDir('none');
    setDragX(0);
    setZoomed(false);
    setClosing(false);
  }, [item?.id]);

  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      onClose();
      setClosing(false);
    }, 210);
  };

  useEffect(() => {
    if (!item) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) setZoomed(false);
        else requestClose();
      } else if (e.key === 'ArrowRight') {
        setSlideDir('next');
        setPhotoIdx((i) => (i + 1) % item.photos.length);
      } else if (e.key === 'ArrowLeft') {
        setSlideDir('prev');
        setPhotoIdx((i) => (i - 1 + item.photos.length) % item.photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [item, zoomed]);

  if (!item) return null;

  const totalPhotos = item.photos.length;
  const safeIdx = Math.min(photoIdx, totalPhotos - 1);
  const activePhoto = `./${item.photos[safeIdx]}`;

  const goPrev = () => {
    hapticSelect();
    setSlideDir('prev');
    setPhotoIdx((i) => (i - 1 + totalPhotos) % totalPhotos);
  };

  const goNext = () => {
    hapticSelect();
    setSlideDir('next');
    setPhotoIdx((i) => (i + 1) % totalPhotos);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (totalPhotos <= 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isHorizontalSwipe.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null || totalPhotos <= 1) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;
    if (!isHorizontalSwipe.current && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
      isHorizontalSwipe.current = true;
    }
    if (isHorizontalSwipe.current) {
      setDragX(Math.max(-120, Math.min(120, dx * 0.65)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || totalPhotos <= 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    touchStartY.current = null;
    isHorizontalSwipe.current = false;
    setDragX(0);
    if (Math.abs(dx) > 42) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const isCV = item.maison === 'casavillaro';

  return (
    <div
      className={`modal-backdrop ${closing ? 'is-closing' : ''}`}
      onClick={requestClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`product-modal ${isCV ? 'modal-cv' : 'modal-pb'} ${closing ? 'is-closing' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Floating Close + Brand Pill */}
        <div className="modal-topbar">
          <div className="modal-maison-pill">
            {isCV ? (
              <>
                <FleurDeLisIcon size={14} />
                <span>CASA VILLARÓ ITALIA</span>
              </>
            ) : (
              <>
                <img src="./brand/pb-head-burgundy.webp" alt="" width={16} height={16} />
                <span>PANTS BANDS</span>
              </>
            )}
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={requestClose}
            aria-label="Закрыть"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-scroll">
          {/* Interactive Fluid Swipe Gallery */}
          <div
            className="modal-gallery"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <img
              key={`${item.id}-${safeIdx}`}
              src={activePhoto}
              alt={`${item.title} — фото ${safeIdx + 1}`}
              className={`modal-main-photo slide-${slideDir}`}
              style={
                dragX !== 0
                  ? {
                      transform: `translateX(${dragX}px) scale(${1 - Math.abs(dragX) * 0.0008})`,
                      transition: 'none',
                    }
                  : undefined
              }
              onClick={() => setZoomed(true)}
            />

            <button
              type="button"
              className="gallery-zoom-hint"
              onClick={() => setZoomed(true)}
              aria-label="Увеличить фото"
            >
              <ZoomIn size={15} />
            </button>

            {totalPhotos > 1 && (
              <>
                <button
                  type="button"
                  className="gallery-arrow gallery-arrow-left"
                  onClick={goPrev}
                  aria-label="Предыдущее фото"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="gallery-arrow gallery-arrow-right"
                  onClick={goNext}
                  aria-label="Следующее фото"
                >
                  <ChevronRight size={20} />
                </button>
                <div className="gallery-counter">
                  {safeIdx + 1} / {totalPhotos}
                </div>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {totalPhotos > 1 && (
            <div className="gallery-thumbs">
              {item.photos.map((ph, idx) => (
                <button
                  key={ph}
                  type="button"
                  className={`gallery-thumb ${idx === safeIdx ? 'is-active' : ''}`}
                  onClick={() => {
                    hapticSelect();
                    setSlideDir(idx > safeIdx ? 'next' : 'prev');
                    setPhotoIdx(idx);
                  }}
                >
                  <img src={`./${ph}`} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}

          {/* Product Details */}
          <div className="modal-details">
            <div className="modal-brand-row">
              <span className="modal-brand">{item.brand}</span>
              <span className="modal-stock-dot">В наличии</span>
            </div>

            <h2 className="modal-title">{item.title}</h2>

            <div className="modal-price-row">
              <div className="modal-price">{formatPrice(item.price)}</div>
              <div className="modal-badges">
                <span className="detail-chip size-chip">Размер: {item.size}</span>
                <span
                  className={`detail-chip cond-chip ${item.condition.isMint ? 'is-mint' : 'is-good'}`}
                >
                  {item.condition.score} · {item.condition.note}
                </span>
              </div>
            </div>

            {/* Authenticity Guarantee Strip */}
            <div className="modal-guarantee">
              <ShieldCheck size={17} />
              <span>
                {isCV
                  ? '100% оригинал · Проверка подлинности CASA VILLARÓ · Быстрая отправка'
                  : 'Отборный оригинал · Проверено PANTS BANDS · Доставка по РФ и СНГ'}
              </span>
            </div>

            {/* Model Parameters Block */}
            {item.modelInfo && (
              <div className="info-card-block">
                <div className="info-block-head">
                  <User size={15} />
                  <span>Параметры модели на фото</span>
                </div>
                <div className="model-pills-grid">
                  {item.modelInfo.height && (
                    <div className="model-stat">
                      <span className="model-stat-label">Рост</span>
                      <strong>{item.modelInfo.height}</strong>
                    </div>
                  )}
                  {item.modelInfo.weight && (
                    <div className="model-stat">
                      <span className="model-stat-label">Вес</span>
                      <strong>{item.modelInfo.weight}</strong>
                    </div>
                  )}
                  {item.modelInfo.size && (
                    <div className="model-stat">
                      <span className="model-stat-label">Обычно носит</span>
                      <strong>{item.modelInfo.size}</strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Measurements Table */}
            {item.measurements.length > 0 && (
              <div className="info-card-block">
                <div className="info-block-head">
                  <Ruler size={15} />
                  <span>Точные замеры</span>
                </div>
                <dl className="measurements-list">
                  {item.measurements.map((m) => (
                    <div key={m.label} className="measurement-row">
                      <dt>{m.label}</dt>
                      <dd>{m.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Original Post Link */}
            <button
              type="button"
              className="original-post-link"
              onClick={() => openTelegramUrl(item.telegramUrl)}
            >
              <span>Открыть оригинальный пост в Telegram</span>
              <ExternalLink size={14} />
            </button>
          </div>
        </div>

        {/* Sticky Checkout Action Bar */}
        <div className="modal-sticky-actions">
          <button
            type="button"
            className={`modal-action-icon ${isFavorite ? 'is-active' : ''}`}
            onClick={() => onToggleFavorite(item.id)}
            aria-label="В избранное"
          >
            <Heart size={20} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            className={`modal-cart-btn ${inCart ? 'is-in-cart' : ''}`}
            onClick={() => onToggleCart(item.id)}
          >
            {inCart ? <Check size={17} /> : <ShoppingBag size={17} />}
            <span>{inCart ? 'В корзине' : 'В корзину'}</span>
          </button>

          <button
            type="button"
            className="modal-order-btn has-shimmer"
            onClick={() => {
              hapticImpact('medium');
              openTelegramUrl(buildSingleOrderUrl(item));
            }}
          >
            <Send size={16} />
            <span>Заказать</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Photo Lightbox */}
      {zoomed && (
        <div
          className="lightbox-overlay"
          onClick={(e) => {
            e.stopPropagation();
            setZoomed(false);
          }}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setZoomed(false)}
            aria-label="Закрыть фото"
          >
            <X size={24} />
          </button>
          <img
            key={`zoom-${item.id}-${safeIdx}`}
            src={activePhoto}
            alt={item.title}
            className={`lightbox-img slide-${slideDir}`}
            onClick={(e) => e.stopPropagation()}
          />
          {totalPhotos > 1 && (
            <div className="lightbox-controls" onClick={(e) => e.stopPropagation()}>
              <button type="button" onClick={goPrev} aria-label="Предыдущее">
                <ChevronLeft size={22} />
              </button>
              <span>
                {safeIdx + 1} / {totalPhotos}
              </span>
              <button type="button" onClick={goNext} aria-label="Следующее">
                <ChevronRight size={22} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
