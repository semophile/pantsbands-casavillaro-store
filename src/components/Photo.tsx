import { useCallback, useState } from 'react';

interface Props {
  src: string;
  alt: string;
  eager?: boolean;
  /** Must be on screen in the same frame, for hand-offs between two copies. */
  sync?: boolean;
  className?: string;
  width?: number;
  height?: number;
}

/** A picture that fades in when it is decoded and is instant when it is already cached. */
export function Photo({ src, alt, eager, sync, className, width, height }: Props) {
  const [ready, setReady] = useState<string | null>(null);
  const check = useCallback(
    (el: HTMLImageElement | null) => {
      if (el?.complete && el.naturalWidth) setReady(src);
    },
    [src],
  );
  return (
    <img
      ref={check}
      src={`./${src}`}
      alt={alt}
      width={width}
      height={height}
      className={className}
      data-ready={ready === src || undefined}
      loading={eager ? 'eager' : 'lazy'}
      decoding={sync ? 'sync' : 'async'}
      draggable={false}
      onLoad={() => setReady(src)}
    />
  );
}
