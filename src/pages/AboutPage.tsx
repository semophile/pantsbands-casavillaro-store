import type { ReviewItem } from '../types/catalog';
import { CONTACTS } from '../lib/shop';
import { openLink } from '../lib/telegram';

const LINKS = [
  { title: 'Pants Bands', text: 'Новинки винтажа', url: CONTACTS.pantsChannel },
  { title: 'Casa Villaró', text: 'Пуховики и аксессуары', url: CONTACTS.casaChannel },
  { title: 'Всё наличие', text: 'Обе витрины одной лентой', url: CONTACTS.stockChannel },
];

export function AboutPage({ reviews }: { reviews: ReviewItem[] }) {
  return (
    <div className="page about">
      <img className="about-mark" src="./brand/combined.svg" alt="Casa Villaró и Pants Bands" width={640} height={590} />
      <h1>Два дома под одной крышей</h1>
      <p className="lead">
        Pants Bands возит винтаж девяностых и нулевых. Casa Villaró собирает люкс с итальянским характером. Корзина у них общая.
      </p>

      <h2>Как забрать вещь</h2>
      <ol className="steps">
        <li>Выберите вещь и сверьте замеры с той, что уже любите.</li>
        <li>Нажмите кнопку с ценой. Откроется чат, сообщение уже написано.</li>
        <li>Договоритесь с менеджером об оплате и доставке.</li>
      </ol>
      <button type="button" className="btn btn-main btn-wide" onClick={() => openLink(CONTACTS.manager)}>
        Написать менеджеру
      </button>

      {reviews.length > 0 && (
        <>
          <h2>Что пишут покупатели</h2>
          <div className="rail reviews">
            {reviews.map((r) => (
              <button type="button" className="review" key={r.id} onClick={() => openLink(r.telegramUrl)}>
                {r.photo && <img src={`./${r.photo}`} alt="Фото покупателя" loading="lazy" decoding="async" />}
                <span>{r.text}</span>
              </button>
            ))}
          </div>
          <button type="button" className="text-link" onClick={() => openLink(CONTACTS.reviewsChannel)}>
            Все отзывы в канале
          </button>
        </>
      )}

      <h2>Наши каналы</h2>
      <ul className="links">
        {LINKS.map((l) => (
          <li key={l.url}>
            <button type="button" onClick={() => openLink(l.url)}>
              <strong>{l.title}</strong>
              <span>{l.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
