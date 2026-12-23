import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Heart, ShoppingBag } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import { formatPrice, itemName, singleOrderUrl } from '../lib/shop';
import { haptic, openLink } from '../lib/telegram';
import { ItemCard } from './ItemCard';

interface Props {
  item: ProductItem;
  related: ProductItem[];
  saved: Set<string>;
  inCart: boolean;
  closing: boolean;
  onClose: () => void;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
  onCart: (id: string) => void;
}

export function ItemSheet({ item, related, saved, inCart, closing, onClose, onOpen, onSave, onCart }: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState(false);
  const casa = item.maison === 'casavillaro';

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    gallery.current?.scrollTo({ left: 0 });
    setSlide(0);
  }, [item.id]);

  // Pull the sheet down to close it.
  useEffect(() => {
    const el = sheet.current;
    const sc = scroller.current;
    if (!el || !sc) return;
    let y0 = 0;
    let x0 = 0;
    let dy = 0;
    let mode: 'idle' | 'pull' | 'ignore' = 'idle';
    const start = (e: TouchEvent) => {
      y0 = e.touches[0].clientY;
      x0 = e.touches[0].clientX;
      dy = 0;
      mode = sc.scrollTop <= 0 && e.touches.length === 1 ? 'idle' : 'ignore';
    };
    const move = (e: TouchEvent) => {
      if (mode === 'ignore') return;
      dy = e.touches[0].clientY - y0;
      const dx = Math.abs(e.touches[0].clientX - x0);
      if (mode === 'idle') {
        if (dy < -4 || dx > 10) mode = 'ignore';
        else if (dy > 10 && dy > dx * 1.4) mode = 'pull';
        if (mode !== 'pull') return;
      }
      e.preventDefault();
      el.style.transition = 'none';
      el.style.transform = `translate3d(0, ${Math.max(0, dy - 10)}px, 0)`;
    };
    const end = () => {
      if (mode !== 'pull') return;
      mode = 'idle';
      el.style.transition = '';
      if (dy > 120) onClose();
      else el.style.transform = '';
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [onClose]);

  const onGalleryScroll = () => {
    const g = gallery.current;
    if (g) setSlide(Math.round(g.scrollLeft / g.clientWidth));
  };

  const groups = useMemo(() => {
    const map = new Map<string, ProductItem['measurements']>();
    for (const m of item.measurements) map.set(m.group ?? '', [...(map.get(m.group ?? '') ?? []), m]);
    return [...map.entries()];
  }, [item]);

  const model = item.modelInfo;
  const modelLine = model && [model.height && `${model.height} см`, model.weight && `${model.weight} кг`].filter(Boolean).join(', ');
  const condition = [item.condition.score, item.condition.note.toLowerCase()].filter(Boolean).join(', ');

  return (
    <div className="sheet" data-house={item.maison} data-closing={closing || undefined} ref={sheet} role="dialog" aria-modal="true" aria-label={`${item.brand}, ${itemName(item)}`}>
      <div className="sheet-scroll" ref={scroller}>
        <div className="gallery-wrap">
          <div className={zoom ? 'gallery is-zoom' : 'gallery'} ref={gallery} onScroll={onGalleryScroll}>
            {item.photos.map((src, i) => (
              <button type="button" className="gallery-slide" key={src} onClick={() => setZoom((z) => !z)} aria-label={zoom ? 'Вернуть размер' : 'Показать фото целиком'}>
                <img src={`./${src}`} alt={`${item.brand}, фото ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
              </button>
            ))}
          </div>
          <div className="gallery-ticks" aria-hidden="true">
            {item.photos.map((src, i) => (
              <i key={src} data-on={i === slide || undefined} />
            ))}
          </div>
          <button type="button" className="round sheet-close" onClick={onClose} aria-label="Закрыть">
            <ChevronDown size={24} strokeWidth={1.8} />
          </button>
          <button type="button" className="round sheet-save" aria-pressed={saved.has(item.id)} aria-label="Избранное" onClick={() => onSave(item.id)}>
            <Heart size={21} strokeWidth={1.8} />
          </button>
        </div>

        <div className="sheet-body">
          <div className="sheet-title">
            <h2>{item.brand}</h2>
            <p>{itemName(item)}</p>
          </div>

          <dl className="facts">
            <div>
              <dt>Размер</dt>
              <dd className="fact-size">{item.size}</dd>
            </div>
            {condition && (
              <div>
                <dt>Состояние</dt>
                <dd>{condition}</dd>
              </div>
            )}
            {item.tags.length > 0 && (
              <div>
                <dt>Что ещё</dt>
                <dd>{item.tags.join(', ')}</dd>
              </div>
            )}
          </dl>

          {groups.length > 0 && (
            <section className="measures">
              <h3>Замеры</h3>
              <p>
                {casa
                  ? 'Положите рядом вещь, которая сидит на вас идеально, и сравните сантиметры.'
                  : 'Кинь на пол свою любимую вещь и сверь сантиметры. Так точно не промахнёшься.'}
              </p>
              {groups.map(([group, rows]) => (
                <table key={group}>
                  {group && <caption>{group}</caption>}
                  <tbody>
                    {rows.map((m) => (
                      <tr key={m.label}>
                        <th scope="row">{m.label}</th>
                        <td>{m.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
              {modelLine && (
                <p>
                  На модели: {modelLine}
                  {model?.size ? `, обычно носит ${model.size}` : ''}.
                </p>
              )}
            </section>
          )}

          <button type="button" className="text-link" onClick={() => openLink(item.telegramUrl)}>
            Открыть пост в канале
          </button>
        </div>

        {related.length > 0 && (
          <section className="shelf sheet-related">
            <div className="shelf-head">
              <h2>{casa ? 'Рядом на вешалке' : 'Из той же стопки'}</h2>
            </div>
            <div className="rail">
              {related.map((it) => (
                <ItemCard key={it.id} item={it} saved={saved.has(it.id)} onOpen={onOpen} onSave={onSave} />
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="sheet-bar">
        <button
          type="button"
          className="btn btn-main"
          onClick={() => {
            haptic.success();
            openLink(singleOrderUrl(item));
          }}
        >
          {casa ? 'Заказать' : 'Забрать'} за {formatPrice(item.price)}
        </button>
        <button type="button" className="btn btn-bag" aria-pressed={inCart} aria-label={inCart ? 'Убрать из корзины' : 'Положить в корзину'} onClick={() => onCart(item.id)}>
          <ShoppingBag size={22} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
