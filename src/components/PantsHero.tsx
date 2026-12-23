import { GorillaLogo } from '../brand/Marks';

interface Props {
  pantsCount: number;
  onPants: () => void;
}

export function PantsHero({ pantsCount, onPants }: Props) {
  return (
    <header className="pb-hero">
      <div className="pb-stage">
        <img className="leaf leaf-a" src="./brand/leaf-rose.svg" alt="" />
        <img className="leaf leaf-b" src="./brand/leaf-rose.svg" alt="" />
        <img className="leaf leaf-c" src="./brand/leaf-rose.svg" alt="" />
        <GorillaLogo className="pb-gorilla" title="Pants Bands" />
      </div>
      <h1>Штаны, которые говорят за&nbsp;тебя</h1>
      <p>Винтаж девяностых и&nbsp;нулевых. Каждая вещь одна, так что долго думать не&nbsp;советуем.</p>
      {pantsCount > 0 && (
        <button type="button" className="btn btn-main" onClick={onPants}>
          Смотреть штаны
        </button>
      )}
    </header>
  );
}
