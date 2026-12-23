import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import type { HouseId } from '../types/catalog';
import { useBackToClose } from '../lib/back';
import { haptic } from '../lib/telegram';

export interface Option {
  value: string;
  label: string;
  count?: number;
}

interface Props {
  house: HouseId;
  title: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}

/** The shop's own dropdown: a sheet from the bottom instead of the browser list. */
export function Picker({ house, title, options, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <>
      <button
        type="button"
        className="picker"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${title}: ${current.label}`}
        onClick={() => {
          haptic.tap();
          setOpen(true);
        }}
      >
        <span>{current.label}</span>
        <ChevronDown size={18} strokeWidth={2} />
      </button>
      {open &&
        createPortal(
          <PickerSheet house={house} title={title} options={options} value={current.value} onPick={onChange} onGone={() => setOpen(false)} />,
          document.body,
        )}
    </>
  );
}

interface SheetProps {
  house: HouseId;
  title: string;
  options: Option[];
  value: string;
  onPick: (value: string) => void;
  onGone: () => void;
}

function PickerSheet({ house, title, options, value, onPick, onGone }: SheetProps) {
  const [closing, setClosing] = useState(false);
  const [picked, setPicked] = useState(value);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  const close = useCallback(
    (delay = 0) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setClosing(true);
        timer.current = window.setTimeout(onGone, 240);
      }, delay);
    },
    [onGone],
  );
  useBackToClose(() => close());

  useEffect(() => {
    document.documentElement.classList.add('is-picking');
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    return () => {
      window.clearTimeout(timer.current);
      document.documentElement.classList.remove('is-picking');
    };
  }, []);

  // Pull down to close, unless the list itself is being scrolled.
  const drag = useRef({ y: 0, dy: 0, on: false });
  const onTouchStart = (e: React.TouchEvent) => {
    drag.current = { y: e.touches[0].clientY, dy: 0, on: (list.current?.scrollTop ?? 0) <= 0 };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const d = drag.current;
    if (!d.on || !panel.current) return;
    d.dy = e.touches[0].clientY - d.y;
    if (d.dy < 0) return;
    panel.current.style.transition = 'none';
    panel.current.style.transform = `translate3d(0, ${d.dy}px, 0)`;
  };
  const onTouchEnd = () => {
    const d = drag.current;
    if (!panel.current || !d.on) return;
    panel.current.style.transition = '';
    if (d.dy > 70) close();
    else panel.current.style.transform = '';
  };

  return (
    <div className="picker-layer" data-house={house} data-closing={closing || undefined}>
      <div className="picker-back" onClick={() => close()} />
      <div className="picker-panel" ref={panel} role="dialog" aria-modal="true" aria-label={title} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
        <i className="picker-grip" aria-hidden="true" />
        <div className="picker-list" ref={list} role="listbox" aria-label={title}>
          {options.map((o) => (
            <button
              type="button"
              key={o.value}
              role="option"
              aria-selected={picked === o.value}
              onClick={() => {
                haptic.select();
                setPicked(o.value);
                onPick(o.value);
                close(110);
              }}
            >
              <span>{o.label}</span>
              {o.count !== undefined && <small>{o.count}</small>}
              <Check size={22} strokeWidth={2} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
