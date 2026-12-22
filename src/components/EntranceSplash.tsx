import React from 'react';
import { ClassicalMarbleColumn, FleurDeLisIcon } from './BrandArtwork';

interface EntranceSplashProps {
  visible: boolean;
  exiting: boolean;
  ready: boolean;
  counts?: { casavillaro: number; pantsbands: number; total: number } | null;
  onSkip?: () => void;
}

/**
 * Luxury co-branded entrance splash animation (CASA VILLARÓ × PANTS BANDS)
 * Burgundy velvet backdrop, subtle marble columns & monstera silhouettes,
 * animated dual-house crest convergence, golden shimmer bar & curtain exit.
 */
export const EntranceSplash: React.FC<EntranceSplashProps> = ({
  visible,
  exiting,
  ready,
  counts,
  onSkip,
}) => {
  if (!visible) return null;

  return (
    <div
      className={`intro-splash ${exiting ? 'is-exiting' : ''}`}
      onClick={ready ? onSkip : undefined}
      role="status"
      aria-label="Загрузка каталога CASA VILLARÓ × PANTS BANDS"
    >
      {/* Ambient Velvet Glows */}
      <div className="intro-glow intro-glow-top" aria-hidden="true" />
      <div className="intro-glow intro-glow-bottom" aria-hidden="true" />

      {/* Subtle Architectural Marble Columns Silhouettes */}
      <ClassicalMarbleColumn side="left" className="intro-col intro-col-left" />
      <ClassicalMarbleColumn side="right" className="intro-col intro-col-right" />

      {/* Subtle Brandbook Monstera Leaves */}
      <img
        src="./brand/pb-monstera-cream.webp"
        alt=""
        className="intro-leaf intro-leaf-tl"
        aria-hidden="true"
      />
      <img
        src="./brand/pb-monstera-cream.webp"
        alt=""
        className="intro-leaf intro-leaf-br"
        aria-hidden="true"
      />

      {/* Center Stage: Co-branded Crest Convergence */}
      <div className="intro-stage">
        <div className="intro-eyebrow">ОФИЦИАЛЬНЫЙ КАТАЛОГ НАЛИЧИЯ</div>

        <div className="intro-crest-lockup">
          <div className="intro-brand intro-brand-cv">
            <div className="intro-emblem-circle">
              <FleurDeLisIcon size={28} />
            </div>
            <span className="intro-name-cv">CASA VILLARÓ</span>
            <span className="intro-sub-cv">ITALIA · LUXURY</span>
          </div>

          <div className="intro-x-wrap" aria-hidden="true">
            <span className="intro-x-line" />
            <span className="intro-x-mark">×</span>
            <span className="intro-x-line" />
          </div>

          <div className="intro-brand intro-brand-pb">
            <div className="intro-emblem-circle">
              <img
                src="./brand/pb-head-cream.webp"
                alt="PANTS BANDS"
                width={32}
                height={32}
                className="intro-pb-head"
              />
            </div>
            <span className="intro-name-pb">PANTS BANDS</span>
            <span className="intro-sub-pb">VINTAGE SECOND</span>
          </div>
        </div>

        <div className="intro-script-line">Pants that say it all · Solo Originale</div>

        {/* Silk Progress Bar with Golden Shimmer */}
        <div className="intro-progress-wrap">
          <div className={`intro-progress-bar ${ready ? 'is-complete' : ''}`}>
            <span className="intro-progress-fill" />
          </div>
          <div className="intro-status-text">
            {ready && counts
              ? `${counts.total} вещей · Открываем витрину`
              : 'Загружаем актуальное наличие...'}
          </div>
        </div>
      </div>
    </div>
  );
};
