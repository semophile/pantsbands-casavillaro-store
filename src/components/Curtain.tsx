import { forwardRef, useImperativeHandle, useRef } from 'react';
import type { HouseId } from '../types/catalog';
import { GorillaLogo } from '../brand/Marks';

export interface CurtainHandle {
  /** Covers the screen from `from`, runs `swap` while covered, then lifts. */
  play: (to: HouseId, from: DOMRect | null, swap: () => void) => void;
}

const EASE_IN = 'cubic-bezier(.62,.02,.2,1)';

export const Curtain = forwardRef<CurtainHandle>(function Curtain(_, ref) {
  const root = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  useImperativeHandle(ref, () => ({
    play(to, from, swap) {
      const el = root.current;
      if (!el || busy.current) return;
      if (!el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        swap();
        return;
      }
      busy.current = true;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const r = from ?? new DOMRect(vw / 2 - 30, vh, 60, 0);
      const top = Math.min(Math.max(r.top, 0), vh);
      const bottom = Math.min(Math.max(vh - r.bottom, 0), vh);
      const side = Math.max(r.left, 0);
      const right = Math.max(vw - r.right, 0);

      // Casa opens as an arch, Pants Bands stamps in as a circle.
      const frames =
        to === 'casavillaro'
          ? [
              { clipPath: `inset(${top}px ${right}px ${bottom}px ${side}px round 50vw 50vw 0 0)` },
              { clipPath: 'inset(0px 0px 0px 0px round 50vw 50vw 0 0)', offset: 0.72 },
              { clipPath: 'inset(0px 0px 0px 0px round 0vw 0vw 0 0)' },
            ]
          : [
              { clipPath: `circle(${Math.max(r.width, 40) / 2}px at ${r.left + r.width / 2}px ${r.top + r.height / 2}px)` },
              { clipPath: `circle(${Math.hypot(vw, vh)}px at ${r.left + r.width / 2}px ${r.top + r.height / 2}px)` },
            ];

      el.dataset.to = to;
      el.style.visibility = 'visible';
      el.querySelector(`[data-mark="${to}"]`)?.animate(
        [
          { opacity: 0, transform: 'scale(.86)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 420, delay: 130, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' },
      );
      const cover = el.animate(frames, { duration: to === 'casavillaro' ? 620 : 560, easing: EASE_IN, fill: 'forwards' });
      cover.finished
        .then(() => {
          swap();
          return new Promise((ok) => requestAnimationFrame(() => window.setTimeout(ok, 140)));
        })
        .then(() => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out' }).finished)
        .catch(() => undefined)
        .finally(() => {
          el.style.visibility = 'hidden';
          cover.cancel();
          busy.current = false;
        });
    },
  }));

  return (
    <div className="curtain" ref={root} aria-hidden="true">
      <GorillaLogo data-mark="pantsbands" />
      <img data-mark="casavillaro" src="./brand/casa-crest.svg" alt="" />
    </div>
  );
});
