import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import { useBackToClose } from '../lib/back';
import type { PhotoPose } from '../lib/gestures';
import { Gallery, type GalleryHandle } from './Gallery';

interface Props {
  item: ProductItem;
  slide: number;
  /** Where the photo sits in the card, to grow from there and return to it. */
  origin: () => DOMRect | null;
  /** Set when the photo arrives already enlarged by a pinch in the card. */
  pose: PhotoPose | null;
  onSlide: (i: number) => void;
  onGone: () => void;
}

const EASE = 'cubic-bezier(.2,.8,.2,1)';
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Viewer({ item, slide, origin, pose, onSlide, onGone }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const gallery = useRef<GalleryHandle>(null);
  const leaving = useRef(false);
  const [zoomed, setZoomed] = useState(Boolean(pose));

  /** Transform that puts the full-screen photo exactly over the one in the card. */
  const overCard = useCallback(() => {
    const r = origin();
    const img = gallery.current?.root()?.querySelectorAll('img')[slide];
    if (!r || r.bottom < 40) return `translate3d(0, 40px, 0) scale(.94)`;
    const nw = img?.naturalWidth || 1;
    const nh = img?.naturalHeight || 1;
    const contain = Math.min(window.innerWidth / nw, window.innerHeight / nh);
    const cover = Math.max(r.width / nw, r.height / nh);
    const dy = r.top + r.height / 2 - window.innerHeight / 2;
    return `translate3d(0, ${dy}px, 0) scale(${cover / contain})`;
  }, [origin, slide]);

  useLayoutEffect(() => {
    if (pose) gallery.current?.adopt(slide, pose);
    if (calm()) return;
    back.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    if (!pose) stage.current?.animate([{ transform: overCard() }, { transform: 'none' }], { duration: 360, easing: EASE });
    // Only on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    const s = stage.current;
    const b = back.current;
    if (!s || !b || calm()) return onGone();
    layer.current?.setAttribute('data-closing', '');
    gallery.current?.reset(true);
    const opacity = getComputedStyle(b).opacity;
    b.animate([{ opacity }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
    s.animate([{ transform: s.style.transform || 'none' }, { transform: overCard() }], { duration: 280, easing: EASE, fill: 'forwards' }).finished.then(onGone, onGone);
  }, [onGone, overCard]);
  useBackToClose(close);

  const onDrag = (dy: number) => {
    if (!stage.current || !back.current) return;
    const k = Math.min(1, Math.abs(dy) / 420);
    stage.current.style.transition = 'none';
    stage.current.style.transform = `translate3d(0, ${dy}px, 0) scale(${1 - k * 0.14})`;
    back.current.style.opacity = String(1 - k * 0.8);
  };
  const onDragEnd = (dy: number, v: number) => {
    if (!stage.current || !back.current) return;
    if (Math.abs(dy) > 110 || (Math.abs(v) > 0.55 && Math.abs(dy) > 24)) return close();
    stage.current.style.transition = `transform .3s ${EASE}`;
    stage.current.style.transform = '';
    back.current.style.opacity = '';
  };

  return (
    <div className="viewer" ref={layer} data-house={item.maison} role="dialog" aria-modal="true" aria-label="Просмотр фото">
      <div className="viewer-back" ref={back} />
      <div className="viewer-stage" ref={stage}>
        <Gallery ref={gallery} item={item} slide={slide} onSlide={onSlide} fit="contain" doubleTap onZoom={setZoomed} onDrag={onDrag} onDragEnd={onDragEnd} />
      </div>
      <div className="viewer-ui" data-hidden={zoomed || undefined}>
        <button type="button" className="round viewer-close" aria-label="Закрыть" onClick={close}>
          <X size={23} strokeWidth={1.8} />
        </button>
        {item.photos.length > 1 && (
          <span className="viewer-count">
            {slide + 1} / {item.photos.length}
          </span>
        )}
      </div>
    </div>
  );
}
