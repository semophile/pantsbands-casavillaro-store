import type { SVGProps } from 'react';
import { FLEUR, GORILLA_HEAD, GORILLA_LOGO, PB_WORDMARK } from './paths';

type Props = SVGProps<SVGSVGElement> & { title?: string };

function mark(shape: { viewBox: string; d: string }, name: string) {
  const Mark = ({ title, ...rest }: Props) => (
    <svg viewBox={shape.viewBox} fill="currentColor" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title} {...rest}>
      <path d={shape.d} />
    </svg>
  );
  Mark.displayName = name;
  return Mark;
}

export const GorillaLogo = mark(GORILLA_LOGO, 'GorillaLogo');
export const GorillaHead = mark(GORILLA_HEAD, 'GorillaHead');
export const PbWordmark = mark(PB_WORDMARK, 'PbWordmark');
export const Fleur = mark(FLEUR, 'Fleur');
