import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Heart, ShoppingBag } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import type { PhotoPose } from '../lib/gestures';
import { formatPrice, itemName, singleOrderUrl } from '../lib/shop';
import { haptic, openLink } from '../lib/telegram';
import { Gallery } from './Gallery';
import { ItemCard } from './ItemCard';
import { Viewer } from './Viewer';

interface Props {
  item: ProductItem;
  /** How many items were opened one from another. */
  depth: number;
  related: ProductItem[];
  saved: Set<string>;
  inCart: boolean;
  closing: boolean;
  onClose: () => void;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
  onCart: (id: string) => void;
}

export function ItemSheet({ item, depth, related, saved, inCart, closing, onClose, onOpen, onSave, onCart }: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());
  const lastDepth = useRef(depth);

  // A new item starts from the top; going back returns to where the visitor was.
  useLayoutEffect(() => {
    const back = depth < lastDepth.current;
    lastDepth.current = depth;
    if (scroller.current) scroller.current.scrollTop = back ? (tops.current.get(item.id) ?? 0) : 0;
  }, [item.id, depth]);

  // Another item may be opened while this sheet is still sliding away.
  useLayoutEffect(() => {
    if (closing || !sheet.current) return;
    sheet.current.style.transition = '';
    sheet.current.style.transform = '';
  }, [closing, item.id]);

  const onScroll = () => {
    const sc = scroller.current;
    if (!sc) return;
    tops.current.set(item.id, sc.scrollTop);
    sheet.current?.toggleAttribute('data-scrolled', sc.scrollTop > sc.clientWidth * 1.08 - 60);
  };

  // Pull the sheet down to close it.
  useEffect(() => {
    const el = sheet.current;
    const sc = scroller.current;
    if (!el || !sc) return;
    let x0 = 0;
    let y0 = 0;
    let dy = 0;
    let t0 = 0;
    let mode: 'idle' | 'pull' | 'ignore' = 'ignore';
    const release = () => {
      el.style.transition = '';
      el.style.transform = '';
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        if (mode === 'pull') release();
        mode = 'ignore';
        return;
      }
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = e.timeStamp;
      dy = 0;
      mode = sc.scrollTop <= 0 ? 'idle' : 'ignore';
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
      if (e.cancelable) e.preventDefault();
      el.style.transition = 'none';
      el.style.transform = `translate3d(0, ${Math.max(0, dy - 10)}px, 0)`;
    };
    const end = (e: TouchEvent) => {
      if (mode !== 'pull') return;
      mode = 'ignore';
      const quick = dy > 50 && dy / Math.max(1, e.timeStamp - t0) > 0.6;
      if (e.type === 'touchend' && (dy > 130 || quick)) {
        el.style.transition = '';
        onClose();
      } else release();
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

  const onHold = useCallback((on: boolean) => {
    if (scroller.current) scroller.current.style.overflowY = on ? 'hidden' : '';
    sheet.current?.toggleAttribute('data-pinching', on);
  }, []);

  return (
    <div className="sheet" data-house={item.maison} data-closing={closing || undefined} ref={sheet} role="dialog" aria-modal="true" aria-label={`${item.brand}, ${itemName(item)}`}>
      <div className="sheet-scroll" ref={scroller} onScroll={onScroll}>
        <ItemContent key={item.id} item={item} related={related} saved={saved} onOpen={onOpen} onSave={onSave} onHold={onHold} />
      </div>
      <div className="sheet-top" aria-hidden="true">
        {item.brand}
      </div>
      <button type="button" className="round sheet-close" onClick={onClose} aria-label="Закрыть">
        <ChevronDown size={24} strokeWidth={1.8} />
      </button>
      <button type="button" className="round sheet-save" aria-pressed={saved.has(item.id)} aria-label="Избранное" onClick={() => onSave(item.id)}>
        <Heart size={21} strokeWidth={1.8} />
      </button>

      <div className="sheet-bar">
        <button
          type="button"
          className="btn btn-main"
          onClick={() => {
            haptic.success();
            openLink(singleOrderUrl(item));
          }}
        >
          Заказать
        </button>
        <button type="button" className="btn btn-bag" aria-pressed={inCart} aria-label={inCart ? 'Убрать из корзины' : 'Положить в корзину'} onClick={() => onCart(item.id)}>
          <ShoppingBag size={22} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

interface ContentProps {
  item: ProductItem;
  related: ProductItem[];
  saved: Set<string>;
  onOpen: (item: ProductItem) => void;
  onSave: (id: string) => void;
  onHold: (on: boolean) => void;
}

const ItemContent = memo(function ItemContent({ item, related, saved, onOpen, onSave, onHold }: ContentProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [viewer, setViewer] = useState<{ pose: PhotoPose | null } | null>(null);
  const origin = useCallback(() => frame.current?.getBoundingClientRect() ?? null, []);

  const groups = useMemo(() => {
    const map = new Map<string, ProductItem['measurements']>();
    for (const m of item.measurements) map.set(m.group ?? '', [...(map.get(m.group ?? '') ?? []), m]);
    return [...map.entries()];
  }, [item]);

  const info = item.modelInfo;
  const model = [
    ['Рост', info?.height && `${info.height} см`],
    ['Вес', info?.weight && `${info.weight} кг`],
    ['Размер', info?.size],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const condition = [item.condition.score, item.condition.note.toLowerCase()].filter(Boolean).join(', ');

  return (
    <div className="sheet-content">
      <div className="gallery-wrap" ref={frame} style={{ backgroundImage: `url("./${item.card}")` }}>
        <Gallery item={item} slide={slide} onSlide={setSlide} fit="cover" onTap={() => setViewer({ pose: null })} onHold={onHold} onHandOff={(pose) => setViewer({ pose })} />
        {item.photos.length > 1 && (
          <div className="gallery-ticks" aria-hidden="true">
            {item.photos.map((src, i) => (
              <i key={src} data-on={i === slide || undefined} />
            ))}
          </div>
        )}
      </div>

      <div className="sheet-body">
        <div className="sheet-title">
          <h2>{item.brand}</h2>
          <p>{itemName(item)}</p>
          <strong>{formatPrice(item.price)}</strong>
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
              <dt>Особенности</dt>
              <dd>{item.tags.join(', ')}</dd>
            </div>
          )}
        </dl>

        {groups.length > 0 && (
          <section className="measures">
            <h3>Замеры</h3>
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
            {model.length > 0 && (
              <table>
                <caption>Параметры модели</caption>
                <tbody>
                  {model.map(([label, value]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        <button type="button" className="text-link" onClick={() => openLink(item.telegramUrl)}>
          Пост в канале
        </button>
      </div>

      {related.length > 0 && (
        <section className="shelf sheet-related">
          <div className="shelf-head">
            <h2>Похожее</h2>
          </div>
          <div className="rail">
            {related.map((it) => (
              <ItemCard key={it.id} item={it} saved={saved.has(it.id)} onOpen={onOpen} onSave={onSave} />
            ))}
          </div>
        </section>
      )}

      {viewer && createPortal(<Viewer item={item} slide={slide} origin={origin} pose={viewer.pose} onSlide={setSlide} onGone={() => setViewer(null)} />, document.body)}
    </div>
  );
});
