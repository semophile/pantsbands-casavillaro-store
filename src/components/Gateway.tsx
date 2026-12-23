import { useRef } from 'react';
import type { HouseId } from '../types/catalog';
import { GorillaLogo } from '../brand/Marks';
import { LoggiaBay } from '../brand/Loggia';

interface Props {
  to: HouseId;
  onEnter: (to: HouseId, from: DOMRect | null) => void;
}

/** The end of one house is the door to the other. */
export function Gateway({ to, onEnter }: Props) {
  const door = useRef<HTMLSpanElement>(null);
  const enter = () => {
    const el = door.current?.querySelector('.bay-niche') ?? door.current;
    onEnter(to, el?.getBoundingClientRect() ?? null);
  };

  if (to === 'casavillaro') {
    return (
      <button type="button" className="gate gate-casa" onClick={enter}>
        <span className="gate-door" ref={door}>
          <LoggiaBay first last>
            <img className="gate-crest" src="./brand/casa-crest.svg" alt="" loading="lazy" />
          </LoggiaBay>
        </span>
        <span className="gate-text">
          <strong>За этой аркой Италия</strong>
          <span>Пуховики Moncler, шали Hermès и&nbsp;тишина. Соседний дом, другой характер.</span>
          <span className="btn btn-main">Зайти в Casa Villaró</span>
        </span>
      </button>
    );
  }
  return (
    <button type="button" className="gate gate-pants" onClick={enter}>
      <img className="leaf gate-leaf" src="./brand/leaf-rose.svg" alt="" loading="lazy" />
      <span className="gate-door" ref={door}>
        <GorillaLogo className="gate-gorilla" />
      </span>
      <span className="gate-text">
        <strong>А за стеной шумят</strong>
        <span>Винтажные штаны, худи и&nbsp;олимпийки девяностых.</span>
        <span className="btn btn-main">Заглянуть в Pants Bands</span>
      </span>
    </button>
  );
}
