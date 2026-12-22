import React from 'react';
import {
  ExternalLink,
  MapPin,
  MessageCircle,
  Ruler,
  Send,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import type { ReviewItem } from '../types/catalog';
import { STORE_CONTACTS } from '../types/catalog';
import { openTelegramUrl } from '../utils/telegram';
import { CasaVillaroCrest, CombinedMaisonBadge } from './BrandArtwork';

interface InfoReviewsViewProps {
  reviews: ReviewItem[];
  counts: { casavillaro: number; pantsbands: number; total: number };
}

export const InfoReviewsView: React.FC<InfoReviewsViewProps> = ({ reviews, counts }) => {
  return (
    <div className="info-view">
      {/* Co-branded Burgundy & Cream Maison Card */}
      <section className="co-brand-card">
        <img
          src="./brand/pb-monstera-cream.webp"
          alt=""
          className="co-brand-leaf"
          aria-hidden="true"
        />
        <CombinedMaisonBadge inverted />
        <p className="co-brand-sub">
          Два авторских проекта под одной крышей: итальянский люкс{' '}
          <strong>CASA VILLARÓ</strong> ({counts.casavillaro}) и архивный винтаж{' '}
          <strong>PANTS BANDS</strong> ({counts.pantsbands}).
        </p>

        <div className="co-brand-emblems">
          <div className="emblem-box">
            <CasaVillaroCrest className="emblem-cv-mini" />
            <span>@casavillaro</span>
          </div>
          <div className="emblem-divider" />
          <div className="emblem-box">
            <img
              src="./brand/pb-seal-cream.webp"
              alt="PANTS BANDS"
              className="emblem-pb-mini"
            />
            <span>@pantsbands</span>
          </div>
        </div>

        <button
          type="button"
          className="co-brand-cta"
          onClick={() => openTelegramUrl(STORE_CONTACTS.managerUrl)}
        >
          <Send size={16} />
          <span>Написать менеджеру @kishzaika</span>
        </button>
      </section>

      {/* Guarantees Grid */}
      <section className="guarantees-grid">
        <div className="guarantee-tile">
          <ShieldCheck size={20} className="g-icon" />
          <strong>Только оригинал</strong>
          <span>Каждая вещь проходит ручную проверку перед публикацией</span>
        </div>
        <div className="guarantee-tile">
          <Ruler size={20} className="g-icon" />
          <strong>Точные замеры</strong>
          <span>Замеры в см и параметры модели указаны в каждой карточке</span>
        </div>
        <div className="guarantee-tile">
          <Truck size={20} className="g-icon" />
          <strong>Быстрая доставка</strong>
          <span>Отправка СДЭК, Почтой и курьером по РФ и СНГ</span>
        </div>
        <div className="guarantee-tile">
          <MapPin size={20} className="g-icon" />
          <strong>Шоурум и примерка</strong>
          <span>Можно забрать лично, примерить и пообщаться с командой</span>
        </div>
      </section>

      {/* Official Channels Links */}
      <section className="channels-block">
        <h3 className="section-heading">Наши официальные каналы</h3>
        <div className="channels-list">
          {[
            {
              title: 'CASA VILLARÓ 🇮🇹',
              desc: 'Итальянский люкс, пуховики Moncler, Prada, Hermès',
              url: STORE_CONTACTS.casaChannel,
            },
            {
              title: 'PANTS BANDS',
              desc: 'Винтажный онлайн-секонд · 8.2K+ подписчиков',
              url: STORE_CONTACTS.pantsChannel,
            },
            {
              title: 'Все наличие вещей',
              desc: 'Оперативный канал актуального стока',
              url: STORE_CONTACTS.stockChannel,
            },
            {
              title: 'Отзывы и гарантии',
              desc: 'Живые фото-отзывы покупателей',
              url: STORE_CONTACTS.reviewsChannel,
            },
            {
              title: 'Поставщик винтажной одежды',
              desc: '@stuffnett',
              url: STORE_CONTACTS.supplierChannel,
            },
          ].map((ch) => (
            <button
              key={ch.url}
              type="button"
              className="channel-row"
              onClick={() => openTelegramUrl(ch.url)}
            >
              <div>
                <strong>{ch.title}</strong>
                <span>{ch.desc}</span>
              </div>
              <ExternalLink size={16} />
            </button>
          ))}
        </div>
      </section>

      {/* Real Reviews from @pantsbandsreviews */}
      <section className="reviews-block">
        <div className="reviews-head">
          <h3 className="section-heading">Живые отзывы покупателей</h3>
          <button
            type="button"
            className="reviews-all-btn"
            onClick={() => openTelegramUrl(STORE_CONTACTS.reviewsChannel)}
          >
            <span>Все отзывы</span>
            <ExternalLink size={13} />
          </button>
        </div>

        <div className="reviews-grid">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="review-card"
              onClick={() => openTelegramUrl(rev.telegramUrl)}
            >
              {rev.photo && (
                <img
                  src={`./${rev.photo}`}
                  alt="Фото отзыва покупателя"
                  loading="lazy"
                  decoding="async"
                  className="review-photo"
                />
              )}
              <div className="review-body">
                <div className="review-stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={12} fill="currentColor" />
                  ))}
                  {rev.date && <span className="review-date">{rev.date}</span>}
                </div>
                <p className="review-text">{rev.text}</p>
                <span className="review-link">
                  <MessageCircle size={12} /> Открыть в @pantsbandsreviews
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
