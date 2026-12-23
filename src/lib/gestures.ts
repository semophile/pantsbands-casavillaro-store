/**
 * Pinch, pan and double tap for one strip of photos.
 *
 * The strip itself scrolls natively between photos. As soon as a second finger
 * lands, or while a photo is enlarged, the strip is locked and only the photo
 * under the fingers moves. The page around it never scales.
 */

const MAX = 4;
const SOFT_MAX = 5.2;
const DOUBLE_TAP_SCALE = 2.4;
const SETTLE = 'transform .32s cubic-bezier(.2,.8,.2,1)';

/** Where an enlarged photo is on the screen, in pixels. */
export interface PhotoPose {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
}

export interface PhotoGestureOptions {
  /** 'cover' fills the slide, 'contain' shows the whole photo. */
  fit: 'cover' | 'contain';
  doubleTap?: boolean;
  onZoom?: (zoomed: boolean) => void;
  /** One-finger vertical drag of a photo that is not enlarged. */
  onDrag?: (dy: number) => void;
  onDragEnd?: (dy: number, velocity: number) => void;
  /** Two fingers are on the photo: scrolling around it must wait. */
  onHold?: (on: boolean) => void;
  /** Fingers left an enlarged photo. When set, someone else shows it from this pose on. */
  onHandOff?: (pose: PhotoPose) => void;
}

export interface PhotoGestures {
  reset: (animate?: boolean) => void;
  /** Continue from the pose another strip left the photo in. */
  adopt: (photo: HTMLImageElement, pose: PhotoPose) => void;
  detach: () => void;
}

interface Point {
  x: number;
  y: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Past the limit the photo follows the finger with growing resistance. */
const rubber = (v: number, lim: number) => (Math.abs(v) <= lim ? v : Math.sign(v) * (lim + (Math.abs(v) - lim) * 0.32));

export function attachPhotoGestures(root: HTMLElement, opt: PhotoGestureOptions): PhotoGestures {
  let img: HTMLImageElement | null = null;
  let box = { cx: 0, cy: 0, w: 1, h: 1 };
  let view = { s: 1, x: 0, y: 0 };
  let from = { s: 1, x: 0, y: 0, dist: 1, mid: { x: 0, y: 0 } as Point };
  let mode: 'none' | 'idle' | 'pinch' | 'pan' | 'drag' | 'native' = 'none';
  let down = { x: 0, y: 0, t: 0 };
  let last = { x: 0, y: 0, t: 0, vx: 0, vy: 0 };
  let tap = { x: 0, y: 0, t: 0 };
  let zoomed = false;
  let moved = false;

  const photoAt = (target: EventTarget | null) =>
    (target instanceof Element ? target.closest('.slide') : null)?.querySelector('img') ?? null;

  const measure = () => {
    const slide = img?.closest('.slide');
    if (!slide) return;
    const r = slide.getBoundingClientRect();
    box = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height };
  };

  let aspect = 1;
  /** Size of the photo on screen at scale 1. */
  const baseSize = () => {
    if (img?.naturalWidth) aspect = img.naturalWidth / img.naturalHeight;
    const byWidth = { w: box.w, h: box.w / aspect };
    const byHeight = { w: box.h * aspect, h: box.h };
    const widthFits = byWidth.h <= box.h;
    return (opt.fit === 'contain') === widthFits ? byWidth : byHeight;
  };

  const limits = (s: number) => {
    // A covering photo is cropped by its frame, so only the frame can be moved around.
    const b = opt.fit === 'contain' ? baseSize() : { w: box.w, h: box.h };
    return { x: Math.max(0, (b.w * s - box.w) / 2), y: Math.max(0, (b.h * s - box.h) / 2) };
  };

  const paint = (animate = false) => {
    if (!img) return;
    img.style.transition = animate ? SETTLE : 'none';
    img.style.transform = view.s === 1 && !view.x && !view.y ? '' : `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.s})`;
  };

  const lock = (on: boolean) => {
    root.classList.toggle('is-zoomed', on);
    if (on !== zoomed) {
      zoomed = on;
      opt.onZoom?.(on);
    }
  };

  const settle = (vx = 0, vy = 0) => {
    const s = clamp(view.s, 1, MAX);
    if (s !== view.s) {
      // Keep the point between the fingers where it is while the scale snaps back.
      const k = s / view.s;
      view.x = last.x - box.cx - (last.x - box.cx - view.x) * k;
      view.y = last.y - box.cy - (last.y - box.cy - view.y) * k;
    }
    const lim = limits(s);
    view = s <= 1.02 ? { s: 1, x: 0, y: 0 } : { s, x: clamp(view.x + vx * 130, -lim.x, lim.x), y: clamp(view.y + vy * 130, -lim.y, lim.y) };
    paint(true);
    lock(view.s > 1);
  };

  const reset = (animate = false) => {
    view = { s: 1, x: 0, y: 0 };
    paint(animate);
    lock(false);
    mode = 'none';
  };

  const twoFingers = (t: TouchList) => ({
    dist: Math.max(20, Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)),
    mid: { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 },
  });

  const startPan = (t: { clientX: number; clientY: number }, now: number) => {
    mode = 'pan';
    down = { x: t.clientX, y: t.clientY, t: now };
    last = { x: t.clientX, y: t.clientY, t: now, vx: 0, vy: 0 };
    from = { ...from, s: view.s, x: view.x, y: view.y };
  };

  const onStart = (e: TouchEvent) => {
    const t = e.touches;
    if (t.length === 2) {
      if (mode === 'drag') opt.onDragEnd?.(0, 0);
      if (view.s === 1) img = photoAt(t[0].target) ?? photoAt(t[1].target);
      if (!img) return;
      if (e.cancelable) e.preventDefault();
      measure();
      const f = twoFingers(t);
      from = { s: view.s, x: view.x, y: view.y, ...f };
      last = { ...last, x: f.mid.x, y: f.mid.y };
      mode = 'pinch';
      moved = true;
      lock(true);
      opt.onHold?.(true);
      return;
    }
    if (t.length !== 1) return;
    moved = false;
    if (view.s > 1) {
      if (e.cancelable) e.preventDefault();
      measure();
      startPan(t[0], e.timeStamp);
      return;
    }
    img = photoAt(e.target);
    measure();
    mode = 'idle';
    down = { x: t[0].clientX, y: t[0].clientY, t: e.timeStamp };
    last = { x: t[0].clientX, y: t[0].clientY, t: e.timeStamp, vx: 0, vy: 0 };
  };

  const onMove = (e: TouchEvent) => {
    const t = e.touches;
    if (mode === 'pinch' && t.length >= 2) {
      if (e.cancelable) e.preventDefault();
      const f = twoFingers(t);
      let s = (from.s * f.dist) / from.dist;
      if (s < 1) s = 1 - (1 - s) * 0.4;
      else if (s > MAX) s = Math.min(SOFT_MAX, MAX + (s - MAX) * 0.3);
      const k = s / from.s;
      const x = f.mid.x - box.cx - (from.mid.x - box.cx - from.x) * k;
      const y = f.mid.y - box.cy - (from.mid.y - box.cy - from.y) * k;
      const lim = limits(s);
      view = { s, x: rubber(x, lim.x), y: rubber(y, lim.y) };
      last = { ...last, x: f.mid.x, y: f.mid.y };
      paint();
      return;
    }
    if (t.length !== 1) return;
    const dx = t[0].clientX - down.x;
    const dy = t[0].clientY - down.y;
    if (Math.hypot(dx, dy) > 8) moved = true;

    if (mode === 'pan') {
      if (e.cancelable) e.preventDefault();
      const lim = limits(view.s);
      view = { s: view.s, x: rubber(from.x + dx, lim.x), y: rubber(from.y + dy, lim.y) };
      paint();
    } else if (mode === 'idle' && opt.onDrag && moved) {
      mode = Math.abs(dy) > Math.abs(dx) * 1.2 ? 'drag' : 'native';
    }
    if (mode === 'drag') {
      if (e.cancelable) e.preventDefault();
      opt.onDrag?.(dy);
    }
    const dt = Math.max(1, e.timeStamp - last.t);
    last = {
      x: t[0].clientX,
      y: t[0].clientY,
      t: e.timeStamp,
      vx: 0.6 * ((t[0].clientX - last.x) / dt) + 0.4 * last.vx,
      vy: 0.6 * ((t[0].clientY - last.y) / dt) + 0.4 * last.vy,
    };
  };

  const onDoubleTap = (p: Point) => {
    if (view.s > 1) {
      reset(true);
      return;
    }
    if (!img) return;
    measure();
    const s = DOUBLE_TAP_SCALE;
    const lim = limits(s);
    view = { s, x: clamp((box.cx - p.x) * (s - 1), -lim.x, lim.x), y: clamp((box.cy - p.y) * (s - 1), -lim.y, lim.y) };
    paint(true);
    lock(true);
  };

  const onEnd = (e: TouchEvent) => {
    if (mode === 'pinch') {
      if (e.touches.length >= 2) return;
      if (opt.onHandOff && view.s > 1.12) {
        const b = baseSize();
        opt.onHandOff({ centerX: box.cx + view.x, centerY: box.cy + view.y, width: b.w * view.s, height: b.h * view.s });
        opt.onHold?.(false);
        // The full-screen copy is painted by now; put this one back out of sight.
        window.setTimeout(() => reset(), 60);
        mode = 'none';
        return;
      }
      if (e.touches.length === 1 && !opt.onHandOff) {
        startPan(e.touches[0], e.timeStamp);
        return;
      }
      mode = 'none';
      opt.onHold?.(false);
      settle();
      return;
    }
    if (e.touches.length > 0) return;
    opt.onHold?.(false);
    const still = e.timeStamp - last.t > 90;
    if (mode === 'drag') opt.onDragEnd?.(last.y - down.y, still ? 0 : last.vy);
    if (mode === 'pan') settle(still ? 0 : last.vx, still ? 0 : last.vy);
    const wasTap = !moved && e.type === 'touchend' && e.timeStamp - down.t < 280;
    mode = 'none';
    if (!wasTap || !opt.doubleTap) return;
    if (e.timeStamp - tap.t < 300 && Math.hypot(down.x - tap.x, down.y - tap.y) < 30) {
      if (e.cancelable) e.preventDefault();
      tap.t = 0;
      onDoubleTap(down);
    } else tap = { x: down.x, y: down.y, t: e.timeStamp };
  };

  // Mouse double click, for people opening the shop on a computer.
  const onDblClick = (e: MouseEvent) => {
    if (!opt.doubleTap) return;
    img = photoAt(e.target) ?? img;
    onDoubleTap({ x: e.clientX, y: e.clientY });
  };
  // Telegram on a computer: drag an enlarged photo with the mouse, zoom with the wheel.
  const onMouseMove = (e: MouseEvent) => {
    if (mode !== 'pan') return;
    const lim = limits(view.s);
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 4) moved = true;
    view = { s: view.s, x: rubber(from.x + dx, lim.x), y: rubber(from.y + dy, lim.y) };
    paint();
  };
  const onMouseUp = () => {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    if (mode === 'pan') settle();
    mode = 'none';
  };
  const onMouseDown = (e: MouseEvent) => {
    moved = false;
    if (e.button !== 0 || view.s <= 1) return;
    e.preventDefault();
    e.stopPropagation();
    measure();
    startPan(e, e.timeStamp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };
  const onWheel = (e: WheelEvent) => {
    const photo = photoAt(e.target);
    if (!opt.doubleTap || !photo || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (view.s === 1) img = photo;
    measure();
    const s = clamp(view.s * Math.exp(-e.deltaY * 0.0022), 1, MAX);
    const k = s / view.s;
    const lim = limits(s);
    const px = e.clientX - box.cx;
    const py = e.clientY - box.cy;
    view = { s, x: clamp(px - (px - view.x) * k, -lim.x, lim.x), y: clamp(py - (py - view.y) * k, -lim.y, lim.y) };
    paint();
    lock(s > 1.01);
  };

  // A pinch must not end as a tap that opens or closes something.
  const onClick = (e: MouseEvent) => {
    if (!moved || mode !== 'none') return;
    moved = false;
    e.stopPropagation();
    e.preventDefault();
  };

  const active = { passive: false } as const;
  root.addEventListener('touchstart', onStart, active);
  root.addEventListener('touchmove', onMove, active);
  root.addEventListener('touchend', onEnd, active);
  root.addEventListener('touchcancel', onEnd, active);
  root.addEventListener('dblclick', onDblClick);
  root.addEventListener('mousedown', onMouseDown);
  root.addEventListener('wheel', onWheel, active);
  root.addEventListener('click', onClick, true);
  return {
    reset,
    adopt(photo, pose) {
      img = photo;
      measure();
      aspect = pose.width / pose.height;
      const b = baseSize();
      view = { s: pose.width / b.w, x: pose.centerX - box.cx, y: pose.centerY - box.cy };
      last = { ...last, x: box.cx, y: box.cy };
      paint();
      lock(true);
      requestAnimationFrame(() => mode === 'none' && settle());
    },
    detach() {
      root.removeEventListener('touchstart', onStart);
      root.removeEventListener('touchmove', onMove);
      root.removeEventListener('touchend', onEnd);
      root.removeEventListener('touchcancel', onEnd);
      root.removeEventListener('dblclick', onDblClick);
      root.removeEventListener('mousedown', onMouseDown);
      root.removeEventListener('wheel', onWheel);
      onMouseUp();
      root.removeEventListener('click', onClick, true);
      reset();
    },
  };
}

/** Two fingers anywhere else do nothing: the shop itself has a fixed scale, like an app. */
export function keepPageScale(): void {
  const stop = (e: Event) => e.cancelable && e.preventDefault();
  document.addEventListener('gesturestart', stop, { passive: false });
  document.addEventListener('gesturechange', stop, { passive: false });
  document.addEventListener('touchmove', (e) => e.touches.length > 1 && stop(e), { passive: false });
  document.addEventListener('dblclick', stop, { passive: false });
}

/** With a mouse the horizontal strips are dragged, just like with a finger. */
export function enableMouseDrag(): void {
  const strips = '.rail, .chips, .loggia, .gallery, .sizes > div';
  let el: HTMLElement | null = null;
  let x0 = 0;
  let left0 = 0;
  let moved = false;
  let v = 0;
  let lastX = 0;
  let restore = 0;

  document.addEventListener('mousedown', (e) => {
    moved = false;
    if (e.button !== 0) return;
    el = e.target instanceof Element ? e.target.closest<HTMLElement>(strips) : null;
    if (!el || el.scrollWidth <= el.clientWidth) {
      el = null;
      return;
    }
    x0 = lastX = e.clientX;
    left0 = el.scrollLeft;
    v = 0;
  });
  window.addEventListener('mousemove', (e) => {
    if (!el) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) < 5) return;
    if (!moved) {
      moved = true;
      window.clearTimeout(restore);
      el.style.scrollSnapType = 'none';
      document.documentElement.classList.add('is-dragging');
    }
    v = 0.7 * (e.clientX - lastX) + 0.3 * v;
    lastX = e.clientX;
    el.scrollLeft = left0 - dx;
  });
  window.addEventListener('mouseup', () => {
    const strip = el;
    el = null;
    if (!strip || !moved) return;
    document.documentElement.classList.remove('is-dragging');
    const centered = strip.matches('.loggia, .gallery');
    const wanted = strip.scrollLeft - v * 9;
    let target = wanted;
    if (strip.matches('.loggia, .gallery, .rail')) {
      const pad = parseFloat(getComputedStyle(strip).scrollPaddingLeft) || 0;
      const box = strip.getBoundingClientRect();
      const stops = [...strip.children].map((c) => {
        const r = c.getBoundingClientRect();
        const at = strip.scrollLeft + r.left - box.left;
        return centered ? at + r.width / 2 - box.width / 2 : at - pad;
      });
      target = stops.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a), stops[0] ?? 0);
    }
    strip.scrollTo({ left: target, behavior: 'smooth' });
    restore = window.setTimeout(() => (strip.style.scrollSnapType = ''), 480);
  });
  // The release after a drag is not a click on the card under the cursor.
  document.addEventListener(
    'click',
    (e) => {
      if (!moved) return;
      moved = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
}
