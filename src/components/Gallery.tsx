import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { ProductItem } from '../types/catalog';
import { attachPhotoGestures, type PhotoGestureOptions, type PhotoGestures, type PhotoPose } from '../lib/gestures';
import { Photo } from './Photo';

export interface GalleryHandle {
  root: () => HTMLDivElement | null;
  reset: (animate?: boolean) => void;
  adopt: (slide: number, pose: PhotoPose) => void;
}

interface Props extends PhotoGestureOptions {
  item: ProductItem;
  slide: number;
  onSlide: (i: number) => void;
  onTap?: () => void;
}

export const Gallery = forwardRef<GalleryHandle, Props>(function Gallery({ item, slide, onSlide, onTap, fit, doubleTap, onZoom, onDrag, onDragEnd, onHold, onHandOff }, ref) {
  const root = useRef<HTMLDivElement>(null);
  const gestures = useRef<PhotoGestures | null>(null);
  const cbs = useRef({ onZoom, onDrag, onDragEnd, onHold, onHandOff });
  cbs.current = { onZoom, onDrag, onDragEnd, onHold, onHandOff };
  const shown = useRef(slide);
  // The first photo gets the whole connection, then the rest arrive before anyone swipes to them.
  const [all, setAll] = useState(false);
  useEffect(() => {
    const go = () => setAll(true);
    const first = new Image();
    first.onload = first.onerror = go;
    first.src = `./${item.photos[0]}`;
    const t = window.setTimeout(go, 1200);
    return () => {
      first.onload = first.onerror = null;
      window.clearTimeout(t);
    };
  }, [item]);
  useImperativeHandle(ref, () => ({
    root: () => root.current,
    reset: (animate) => gestures.current?.reset(animate),
    adopt: (i, pose) => {
      const photo = root.current?.querySelectorAll('img')[i];
      if (photo) gestures.current?.adopt(photo, pose);
    },
  }));

  const draggable = Boolean(onDrag);
  const handsOff = Boolean(onHandOff);
  useLayoutEffect(() => {
    if (!root.current) return;
    const g = attachPhotoGestures(root.current, {
      fit,
      doubleTap,
      onZoom: (z) => cbs.current.onZoom?.(z),
      onDrag: draggable ? (dy) => cbs.current.onDrag?.(dy) : undefined,
      onDragEnd: (dy, v) => cbs.current.onDragEnd?.(dy, v),
      onHold: (on) => cbs.current.onHold?.(on),
      onHandOff: handsOff ? (pose) => cbs.current.onHandOff?.(pose) : undefined,
    });
    gestures.current = g;
    return () => {
      gestures.current = null;
      g.detach();
    };
  }, [item.id, fit, doubleTap, draggable, handsOff]);

  // Follow the slide chosen in the other gallery (full screen <-> card).
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || shown.current === slide) return;
    shown.current = slide;
    el.scrollTo({ left: slide * el.clientWidth, behavior: 'instant' });
  }, [slide]);
  const first = useCallback(
    (el: HTMLDivElement | null) => {
      root.current = el;
      if (el && shown.current > 0) el.scrollLeft = shown.current * el.clientWidth;
    },
    [],
  );

  return (
    <div
      className="gallery"
      data-fit={fit}
      ref={first}
      onScroll={(e) => {
        const el = e.currentTarget;
        const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
        if (i !== shown.current) {
          shown.current = i;
          onSlide(i);
        }
      }}
    >
      {item.photos.map((src, i) => (
        <div
          className="slide"
          key={src}
          role={onTap ? 'button' : undefined}
          tabIndex={onTap ? 0 : undefined}
          aria-label={onTap ? `Фото ${i + 1}` : undefined}
          onClick={onTap}
          onKeyDown={onTap ? (e) => e.key === 'Enter' && onTap() : undefined}
        >
          <Photo src={src} alt={`${item.brand}, фото ${i + 1}`} eager={all || i === slide} sync={fit === 'contain' && i === slide} />
        </div>
      ))}
    </div>
  );
});
