import { useState } from 'react';
import { GorillaLogo } from '../brand/Marks';

export function PantsHero() {
  // The gorilla walks in once; coming back to the page must not replay it.
  const [arrived, setArrived] = useState(false);
  return (
    <header className={arrived ? 'pb-hero is-still' : 'pb-hero'} onAnimationEnd={(e) => e.animationName === 'leaf-in' && window.setTimeout(() => setArrived(true), 200)}>
      <img className="leaf leaf-a" src="./brand/leaf-rose.svg" alt="" />
      <img className="leaf leaf-b" src="./brand/leaf-rose.svg" alt="" />
      <img className="leaf leaf-c" src="./brand/leaf-rose.svg" alt="" />
      <h1>
        <GorillaLogo className="pb-gorilla" title="Pants Bands" />
      </h1>
    </header>
  );
}
