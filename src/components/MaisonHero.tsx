import React from 'react';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import type { CategoryId, MaisonId } from '../types/catalog';
import { CasaVillaroCrest, ClassicalMarbleColumn } from './BrandArtwork';

interface MaisonHeroProps {
  maison: MaisonId;
  itemCount: number;
  otherCount: number;
  outerwearCount: number;
  accessoriesCount: number;
  topsCount: number;
  bottomsCount: number;
  onQuickCategory: (cat: CategoryId) => void;
  onSwitchMaison: (target: MaisonId) => void;
}

export const MaisonHero: React.FC<MaisonHeroProps> = ({
  maison,
  itemCount,
  otherCount,
  outerwearCount,
  accessoriesCount,
  topsCount,
  bottomsCount,
  onQuickCategory,
  onSwitchMaison,
}) => {
  if (maison === 'casavillaro') {
    return (
      <section className="hero-palazzo" aria-label="CASA VILLARÓ ITALIA">
        {/* Classical Renaissance Arch Backdrop */}
        <div className="hero-palazzo-arch" aria-hidden="true" />
        <div className="hero-palazzo-pediment" aria-hidden="true" />

        {/* Left & Right Sculpted White Marble Columns */}
        <ClassicalMarbleColumn side="left" className="palazzo-col palazzo-col-left" />
        <ClassicalMarbleColumn side="right" className="palazzo-col palazzo-col-right" />

        <div className="hero-palazzo-content">
          <div className="hero-eyebrow">
            <ShieldCheck size={12} />
            <span>ТОЛЬКО ОРИГИНАЛ · ITALIA</span>
          </div>

          <CasaVillaroCrest className="hero-cv-crest" />

          <p className="hero-palazzo-lead">
            Отборные итальянские пуховики и люкс: Moncler, Prada, Hermès, Gucci, Fendi, Burberry
          </p>

          <div className="hero-stats-row">
            <span className="hero-stat-pill">
              <strong>{itemCount}</strong> в наличии
            </span>
            <button
              type="button"
              className="hero-quick-btn"
              onClick={() => onQuickCategory('outerwear')}
            >
              Пуховики ({outerwearCount})
            </button>
            {accessoriesCount > 0 && (
              <button
                type="button"
                className="hero-quick-btn"
                onClick={() => onQuickCategory('accessories')}
              >
                Аксессуары ({accessoriesCount})
              </button>
            )}
          </div>

          <button
            type="button"
            className="hero-cross-link"
            onClick={() => onSwitchMaison('pantsbands')}
          >
            <img
              src="./brand/pb-head-burgundy.webp"
              alt=""
              width={15}
              height={15}
              className="hero-cross-icon"
            />
            <span>Винтаж PANTS BANDS · {otherCount}</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Subtle Classic Marble Floor Base Line */}
        <div className="hero-palazzo-plinth" aria-hidden="true" />
      </section>
    );
  }

  return (
    <section className="hero-pantsbands" aria-label="PANTS BANDS Vintage Online Second">
      {/* Official Brandbook Engraved Monstera Leaves */}
      <img
        src="./brand/pb-monstera-cream.webp"
        alt=""
        className="pb-hero-leaf pb-hero-leaf-left"
        aria-hidden="true"
      />
      <img
        src="./brand/pb-monstera-cream.webp"
        alt=""
        className="pb-hero-leaf pb-hero-leaf-right"
        aria-hidden="true"
      />

      <div className="hero-pb-content">
        <div className="hero-pb-eyebrow">
          <Sparkles size={13} />
          <span>VINTAGE ONLINE SECOND · 8.2K+</span>
        </div>

        <img
          src="./brand/pb-gorilla-cream.webp"
          alt="PANTS BANDS"
          className="hero-pb-gorilla"
        />

        <p className="hero-pb-slogan">Pants that say it all</p>

        <p className="hero-pb-lead">
          Архивный винтаж 90-х и 00-х: Nike, Adidas, Ralph Lauren, Lacoste, Diesel, TNF, Arc&apos;teryx
        </p>

        <div className="hero-pb-actions">
          <span className="hero-pb-stat">
            <strong>{itemCount}</strong> в наличии
          </span>
          {topsCount > 0 && (
            <button
              type="button"
              className="hero-pb-quick"
              onClick={() => onQuickCategory('tops')}
            >
              Худи и кофты ({topsCount})
            </button>
          )}
          {bottomsCount > 0 && (
            <button
              type="button"
              className="hero-pb-quick"
              onClick={() => onQuickCategory('bottoms')}
            >
              Штаны ({bottomsCount})
            </button>
          )}
        </div>

        <button
          type="button"
          className="hero-pb-cross"
          onClick={() => onSwitchMaison('casavillaro')}
        >
          <span>Итальянский люкс CASA VILLARÓ · {otherCount}</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </section>
  );
};
