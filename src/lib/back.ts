import { useEffect, useRef, useSyncExternalStore } from 'react';

/** Popups register here so that Telegram's back button closes the top one first. */
type Close = () => void;
let stack: Close[] = [];
const listeners = new Set<() => void>();

function set(next: Close[]): void {
  stack = next;
  listeners.forEach((fn) => fn());
}

export function useBackToClose(close: Close): void {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const entry = () => latest.current();
    set([...stack, entry]);
    return () => set(stack.filter((x) => x !== entry));
  }, []);
}

export function useTopPopup(): Close | null {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => stack[stack.length - 1] ?? null,
  );
}
