import type { ReviewItem } from '../types/catalog';
import { CONTACTS } from '../lib/shop';
import { openLink } from '../lib/telegram';

const LINKS = [
  { title: 'Pants Bands', handle: '@pantsbands', url: CONTACTS.pantsChannel },
  { title: 'Casa Villaró', handle: '@casavillaro', url: CONTACTS.casaChannel },
  { title: 'Наличие', handle: '@pantsbandsavailability', url: CONTACTS.stockChannel },
  { title: 'Отзывы', handle: '@pantsbandsreviews', url: CONTACTS.reviewsChannel },
];

export function AboutPage({ reviews }: { reviews: ReviewItem[] }) {
  return (
    <div className="page about">
      <img className="about-mark" src="./brand/combined.svg" alt="Casa Villaró и Pants Bands" width={640} height={590} />
      <button type="button" className="btn btn-main btn-wide" onClick={() => openLink(CONTACTS.manager)}>
        Написать менеджеру
      </button>

      {reviews.length > 0 && (
        <>
          <h2>Отзывы</h2>
          <div className="rail reviews">
            {reviews.map((r) => (
              <button type="button" className="review" key={r.id} onClick={() => openLink(r.telegramUrl)}>
                {r.photo && <img src={`./${r.photo}`} alt="Фото покупателя" loading="lazy" decoding="async" />}
                <span>{r.text}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <h2>Каналы</h2>
      <ul className="links">
        {LINKS.map((l) => (
          <li key={l.url}>
            <button type="button" onClick={() => openLink(l.url)}>
              <strong>{l.title}</strong>
              <span>{l.handle}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
