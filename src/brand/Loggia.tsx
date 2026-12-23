import type { ReactNode } from 'react';

/** One bay of a Palladian arcade, drawn like an engraving. Neighbouring bays share a column. */

const W = 300;
const H = 452;
const SPRING = 186;
const R = 106;
const L = (W - 2 * R) / 2;
const FLOOR = 424;

const opening = (r: number, floor = FLOOR) =>
  `M${W / 2 - r} ${floor}V${SPRING}A${r} ${r} 0 0 1 ${W / 2 + r} ${SPRING}V${floor}`;

const OVERHANG = 96;

const voussoirs = Array.from({ length: 13 }, (_, i) => {
  const a = Math.PI * (1 - (i + 1) / 14);
  const p = (r: number) => `${(W / 2 + r * Math.cos(a)).toFixed(1)} ${(SPRING - r * Math.sin(a)).toFixed(1)}`;
  return `M${p(R + 6)}L${p(R + 20)}`;
}).join('');

const volute = (s: 1 | -1) =>
  `M${s * 6} 65H${s * 15}a8 8 0 1 ${s === 1 ? 1 : 0} ${s * -8} 8a5.6 5.6 0 1 ${s === 1 ? 1 : 0} ${s * 8} -4.6a3.4 3.4 0 1 ${s === 1 ? 1 : 0} ${s * -3} 5`;

const flutes = [-10, -6, -2, 2, 6, 10]
  .map((x) => `M${x * 0.92} 94C${x * 1.02} 190 ${x * 1.12} 300 ${x * 1.14} 396`)
  .join('');

function Column({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path className="lg-stone" d="M-13 88C-14 200 -16 300 -16 400H16C16 300 14 200 13 88Z" />
      <path className="lg-shade" d="M4 88C5 200 6 300 6 400H16C16 300 14 200 13 88Z" />
      <path className="lg-fine" d={flutes} />
      <path className="lg-line" d="M-13 88C-14 200 -16 300 -16 400M13 88C14 200 16 300 16 400" />
      <path className="lg-stone lg-line" d="M-22 58H22V63H-22Z" />
      <path className="lg-stone" d="M-20 63H20V82H-20Z" />
      <path className="lg-line" d={`${volute(1)}${volute(-1)}M-9 76Q0 84 9 76M-14 84H14M-14 88H14`} />
      <path className="lg-stone lg-line" d="M-18 400H18Q21 403.500 18 407H-18Q-21 403.500 -18 400ZM-17 407H17V411H-17ZM-20 411H20Q23.500 414.500 20 418H-20Q-23.500 414.500 -20 411ZM-24 418H24V424H-24Z" />
    </g>
  );
}

interface BayProps {
  /** Outer bays carry the cornice and the steps past the last column. */
  first?: boolean;
  last?: boolean;
  children?: ReactNode;
}

export function LoggiaBay({ first, last, children }: BayProps) {
  const x0 = first ? -OVERHANG : 0;
  const x1 = last ? W + OVERHANG : W;
  const across = (...ys: number[]) => ys.map((y) => `M${x0} ${y}H${x1}`).join('');
  const dentils = Array.from({ length: Math.round((x1 - x0) / 12) }, (_, i) => `M${x0 + i * 12 + 2.5} 19h7v7h-7z`).join('');
  return (
    <div className="bay">
      <div className="bay-niche">{children}</div>
      <svg className="bay-drawing" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="niche-shade" x1="0" y1="0" x2="1" y2="0.25">
            <stop offset="0" stopColor="#4A0A1C" stopOpacity="0.2" />
            <stop offset="0.24" stopColor="#4A0A1C" stopOpacity="0.03" />
            <stop offset="1" stopColor="#4A0A1C" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* wall around the opening */}
        <path className="lg-wall" fillRule="evenodd" d={`M0 0H${W}V${FLOOR}H0Z${opening(R)}Z`} />
        <path fill="url(#niche-shade)" d={`${opening(R)}Z`} />

        {/* arch */}
        <path className="lg-line" d={`${opening(R)}${opening(R + 6)}`} />
        <path className="lg-line" d={`M${L - 20} ${SPRING}A${R + 20} ${R + 20} 0 0 1 ${W - L + 20} ${SPRING}M${L - 23} ${SPRING}A${R + 23} ${R + 23} 0 0 1 ${W - L + 23} ${SPRING}`} />
        <path className="lg-fine" d={voussoirs} />
        <path className="lg-stone lg-line" d={`M${L - 25} ${SPRING - 6}H${L}V${SPRING - 2}H${L - 25}ZM${L - 23} ${SPRING - 2}H${L}V${SPRING + 5}H${L - 23}Z`} />
        <path className="lg-stone lg-line" d={`M${W - L} ${SPRING - 6}H${W - L + 25}V${SPRING - 2}H${W - L}ZM${W - L} ${SPRING - 2}H${W - L + 23}V${SPRING + 5}H${W - L}Z`} />
        <path className="lg-stone lg-line" d={`M${W / 2 - 13} 58H${W / 2 + 13}L${W / 2 + 8} 90H${W / 2 - 8}Z`} />
        <path className="lg-fine" d={`M${W / 2 - 6} 58L${W / 2 - 4} 90M${W / 2 + 6} 58L${W / 2 + 4} 90`} />

        {/* spandrel roundels */}
        <g className="lg-fine">
          <circle cx="42" cy="84" r="11" />
          <circle cx="42" cy="84" r="7" />
          <circle cx={W - 42} cy="84" r="11" />
          <circle cx={W - 42} cy="84" r="7" />
        </g>

        {/* entablature */}
        <path className="lg-stone" d={`M${x0} 0H${x1}V58H${x0}Z`} />
        <path className="lg-line" d={across(1, 6, 14, 28, 46, 51, 58)} />
        <path className="lg-fine" d={dentils} />

        {/* steps */}
        <path className="lg-stone" d={`M${x0} ${FLOOR}H${x1}V${H}H${x0}Z`} />
        <path className="lg-line" d={across(FLOOR, FLOOR + 9, FLOOR + 18, FLOOR + 27)} />

        {first && <Column x={0} />}
        <Column x={W} />
      </svg>
    </div>
  );
}
