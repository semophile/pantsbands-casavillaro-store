import React from 'react';

/**
 * Florentine Fleur-de-lis symbol from CASA VILLARÓ crest
 */
export const FleurDeLisIcon: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 18,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    {/* Center petal */}
    <path
      d="M32 5C28.2 12.2 25.5 20.5 27.6 31.2H36.4C38.5 20.5 35.8 12.2 32 5Z"
      fill="currentColor"
    />
    {/* Left scrolling petal */}
    <path
      d="M27.2 32.2C24.5 24.5 18.8 19.6 12.5 21.8C7.6 23.5 6.8 29.8 10.6 33.2C13.6 35.8 18.2 34.4 18.2 31.2C18.2 29.3 16.5 28.4 15.1 29.2C14.1 27.4 15.8 25.5 18.2 26.3C21.6 27.5 23.5 31.6 24.3 36.2H27.4L27.2 32.2Z"
      fill="currentColor"
    />
    {/* Right scrolling petal */}
    <path
      d="M36.8 32.2C39.5 24.5 45.2 19.6 51.5 21.8C56.4 23.5 57.2 29.8 53.4 33.2C50.4 35.8 45.8 34.4 45.8 31.2C45.8 29.3 47.5 28.4 48.9 29.2C49.9 27.4 48.2 25.5 45.8 26.3C42.4 27.5 40.5 31.6 39.7 36.2H36.6L36.8 32.2Z"
      fill="currentColor"
    />
    {/* Horizontal royal band */}
    <rect x="21" y="36.2" width="22" height="4.4" rx="2.2" fill="currentColor" />
    {/* Lower base petals */}
    <path
      d="M32 58C29.4 52.8 28.4 47.2 29.3 41.8H34.7C35.6 47.2 34.6 52.8 32 58Z"
      fill="currentColor"
    />
    <path
      d="M27.4 42.2C25.2 46.8 21.8 49.4 18.4 48.5C16.2 47.9 16.4 44.8 18.7 44.6C21.2 44.3 23.4 43.3 24.7 41.8H27.4Z"
      fill="currentColor"
    />
    <path
      d="M36.6 42.2C38.8 46.8 42.2 49.4 45.6 48.5C47.8 47.9 47.6 44.8 45.3 44.6C42.8 44.3 40.6 43.3 39.3 41.8H36.6Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * High-precision vector crest matching the official @casavillaro emblem:
 * Double burgundy baroque cartouche, fleur-de-lis, CASA VILLARÓ ITALIA, tricolor accent.
 */
export const CasaVillaroCrest: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 320 260"
    fill="none"
    className={className}
    role="img"
    aria-label="CASA VILLARÓ ITALIA"
  >
    {/* Outer heraldic cartouche */}
    <path
      d="M160 12C112 12 75 46 66 86C52 93 36 101 24 109V167C36 175 52 183 66 190C80 226 117 248 160 248C203 248 240 226 254 190C268 183 284 175 296 167V109C284 101 268 93 254 86C245 46 208 12 160 12Z"
      fill="#FFFDFB"
      fillOpacity="0.92"
      stroke="#5C0A1C"
      strokeWidth="3.2"
    />
    {/* Inner heraldic cartouche line */}
    <path
      d="M160 19C116 19 82 50 73 90C59 97 44 104 31 113V163C44 172 59 179 73 186C86 219 120 241 160 241C200 241 234 219 247 186C261 179 276 172 289 163V113C276 104 261 97 247 90C238 50 204 19 160 19Z"
      stroke="#5C0A1C"
      strokeWidth="1.2"
      strokeOpacity="0.72"
    />

    {/* Fleur-de-lis emblem */}
    <g transform="translate(128, 30)" fill="#5C0A1C">
      <path d="M32 3C28.4 10.6 25.8 18.8 27.8 29.2H36.2C38.2 18.8 35.6 10.6 32 3Z" />
      <path d="M27.3 30.2C24.7 22.8 19.3 18.2 13.4 20.2C8.8 21.8 8.1 27.8 11.7 31C14.5 33.4 18.8 32.1 18.8 29.1C18.8 27.3 17.2 26.5 15.9 27.2C15 25.5 16.6 23.8 18.8 24.5C22 25.6 23.8 29.5 24.5 34H27.5L27.3 30.2Z" />
      <path d="M36.7 30.2C39.3 22.8 44.7 18.2 50.6 20.2C55.2 21.8 55.9 27.8 52.3 31C49.5 33.4 45.2 32.1 45.2 29.1C45.2 27.3 46.8 26.5 48.1 27.2C49 25.5 47.4 23.8 45.2 24.5C42 25.6 40.2 29.5 39.5 34H36.5L36.7 30.2Z" />
      <rect x="21.5" y="34" width="21" height="4" rx="2" />
      <path d="M32 54C29.6 49.2 28.7 44 29.5 39H34.5C35.3 44 34.4 49.2 32 54Z" />
      <path d="M27.6 39.4C25.6 43.7 22.5 46.1 19.3 45.3C17.2 44.7 17.4 41.8 19.6 41.6C21.9 41.4 23.9 40.4 25.1 39H27.6Z" />
      <path d="M36.4 39.4C38.4 43.7 41.5 46.1 44.7 45.3C46.8 44.7 46.6 41.8 44.4 41.6C42.1 41.4 40.1 40.4 38.9 39H36.4Z" />
    </g>

    {/* CASA */}
    <text
      x="160"
      y="122"
      textAnchor="middle"
      fill="#5C0A1C"
      fontFamily="'Cinzel', 'Cormorant Garamond', Georgia, serif"
      fontWeight="600"
      fontSize="31"
      letterSpacing="5.5"
    >
      CASA
    </text>

    {/* VILLARÓ */}
    <text
      x="160"
      y="165"
      textAnchor="middle"
      fill="#5C0A1C"
      fontFamily="'Cinzel', 'Cormorant Garamond', Georgia, serif"
      fontWeight="600"
      fontSize="41"
      letterSpacing="3"
    >
      VILLARÓ
    </text>

    {/* ITALIA */}
    <text
      x="160"
      y="194"
      textAnchor="middle"
      fill="#5C0A1C"
      fontFamily="'Cinzel', 'Cormorant Garamond', Georgia, serif"
      fontWeight="500"
      fontSize="13.5"
      letterSpacing="7.5"
      opacity="0.88"
    >
      ITALIA
    </text>

    {/* Italian Flag Minimal Bars */}
    <rect x="118" y="210" width="26" height="4.2" rx="1.5" fill="#0B6E4F" />
    <rect x="147" y="210" width="26" height="4.2" rx="1.5" fill="#EFEAE1" stroke="#D5CBBF" strokeWidth="0.6" />
    <rect x="176" y="210" width="26" height="4.2" rx="1.5" fill="#5C0A1C" />
  </svg>
);

/**
 * Sculpted Classical Italian/French Ionic-Fluted Marble Column (SVG)
 * Placed symmetrically on the left and right edges of the CASA VILLARÓ Palazzo hero.
 */
export const ClassicalMarbleColumn: React.FC<{
  side: 'left' | 'right';
  className?: string;
}> = ({ side, className = '' }) => {
  const gradId = `marble-shaft-${side}`;
  const fluteGradId = `marble-flute-${side}`;
  const capGradId = `marble-cap-${side}`;

  return (
    <svg
      viewBox="0 0 92 340"
      fill="none"
      className={className}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1={side === 'left' ? '0' : '92'}
          y1="0"
          x2={side === 'left' ? '92' : '0'}
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#FAF6EE" />
          <stop offset="72%" stopColor="#EBE2D5" />
          <stop offset="100%" stopColor="#D7C9B8" />
        </linearGradient>
        <linearGradient id={fluteGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C9B9A6" stopOpacity="0.48" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#D9CCBC" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={capGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#F2EADF" />
          <stop offset="100%" stopColor="#D5C6B4" />
        </linearGradient>
      </defs>

      {/* Top Entablature / Cornice Abacus */}
      <rect x="4" y="4" width="84" height="9" rx="1.5" fill={`url(#${capGradId})`} stroke="#C7B7A3" strokeWidth="0.8" />
      <rect x="10" y="13" width="72" height="6" rx="1" fill="#EFE7DB" stroke="#C7B7A3" strokeWidth="0.7" />
      {/* Gold/Burgundy delicate architectural trim line */}
      <line x1="12" y1="16" x2="80" y2="16" stroke="#B89558" strokeWidth="0.8" strokeOpacity="0.7" />

      {/* Ionic Capital with Volute Scrolls */}
      <path
        d="M11 19H81V29C81 36 74 41 67 41H25C18 41 11 36 11 29V19Z"
        fill={`url(#${capGradId})`}
        stroke="#C4B39F"
        strokeWidth="0.9"
      />
      {/* Left Volute Spiral */}
      <circle cx="17" cy="30" r="10.5" fill="#FBF8F3" stroke="#BBA893" strokeWidth="1.1" />
      <circle cx="17" cy="30" r="6.4" fill="none" stroke="#BBA893" strokeWidth="0.9" />
      <circle cx="17" cy="30" r="2.6" fill="#B89558" fillOpacity="0.45" />
      {/* Right Volute Spiral */}
      <circle cx="75" cy="30" r="10.5" fill="#F3ECE0" stroke="#BBA893" strokeWidth="1.1" />
      <circle cx="75" cy="30" r="6.4" fill="none" stroke="#BBA893" strokeWidth="0.9" />
      <circle cx="75" cy="30" r="2.6" fill="#B89558" fillOpacity="0.45" />
      {/* Egg-and-Dart Echinus Motifs */}
      <ellipse cx="34" cy="31" rx="4.2" ry="5.5" fill="#F7F1E7" stroke="#C6B5A1" strokeWidth="0.8" />
      <ellipse cx="46" cy="31" rx="4.6" ry="6" fill="#FAF6EE" stroke="#C6B5A1" strokeWidth="0.8" />
      <ellipse cx="58" cy="31" rx="4.2" ry="5.5" fill="#EFE7DB" stroke="#C6B5A1" strokeWidth="0.8" />

      {/* Astragal Necking Rings */}
      <rect x="19" y="41" width="54" height="5" rx="2.5" fill="#EDE4D7" stroke="#C3B19D" strokeWidth="0.7" />
      <rect x="22" y="46" width="48" height="3.5" rx="1.5" fill="#DFD3C3" />

      {/* Main Tapered Marble Shaft */}
      <path
        d="M23 49.5H69L72 296H20L23 49.5Z"
        fill={`url(#${gradId})`}
        stroke="#C9B9A6"
        strokeWidth="0.9"
      />

      {/* Architectural Flutes (5 sculpted vertical channels) */}
      <rect x="27" y="54" width="6.2" height="236" rx="3.1" fill={`url(#${fluteGradId})`} />
      <rect x="35.5" y="54" width="6.4" height="236" rx="3.2" fill={`url(#${fluteGradId})`} />
      <rect x="44.2" y="54" width="6.6" height="236" rx="3.3" fill={`url(#${fluteGradId})`} />
      <rect x="53" y="54" width="6.4" height="236" rx="3.2" fill={`url(#${fluteGradId})`} />
      <rect x="61.5" y="54" width="5.8" height="236" rx="2.9" fill={`url(#${fluteGradId})`} />

      {/* Subtle Burgundy Architectural Shadow Rim */}
      <line
        x1={side === 'left' ? '71' : '21'}
        y1="52"
        x2={side === 'left' ? '71' : '21'}
        y2="294"
        stroke="#5C0A1C"
        strokeWidth="0.8"
        strokeOpacity="0.16"
      />

      {/* Attic Base (Torus — Scotia — Torus — Plinth) */}
      <rect x="17" y="295" width="58" height="6" rx="3" fill="#F5EFE6" stroke="#C4B39F" strokeWidth="0.8" />
      <path d="M15 301H77L74 309H18L15 301Z" fill="#E3D7C7" stroke="#C0AF9B" strokeWidth="0.7" />
      <rect x="11" y="309" width="70" height="8" rx="4" fill="#F6F0E6" stroke="#C4B39F" strokeWidth="0.8" />
      {/* Base Plinth */}
      <rect x="5" y="317" width="82" height="19" rx="1.5" fill={`url(#${capGradId})`} stroke="#C2B09C" strokeWidth="0.9" />
      <line x1="12" y1="326" x2="80" y2="326" stroke="#B89558" strokeWidth="0.8" strokeOpacity="0.55" />
    </svg>
  );
};

/**
 * Combined Dual-House Emblem (PANTS BANDS × CASA VILLARÓ)
 * Burgundy & cream co-branded crest requested by the client.
 */
export const CombinedMaisonBadge: React.FC<{
  compact?: boolean;
  inverted?: boolean;
}> = ({ compact = false, inverted = false }) => {
  const fg = inverted ? '#F3EFE0' : '#5C0A1C';
  const sub = inverted ? 'rgba(243,239,224,0.72)' : 'rgba(92,10,28,0.68)';
  const headSrc = inverted ? './brand/pb-head-cream.webp' : './brand/pb-head-burgundy.webp';

  return (
    <div
      className={`combined-badge ${compact ? 'is-compact' : ''} ${inverted ? 'is-inverted' : ''}`}
      style={{ color: fg }}
    >
      <div className="combined-badge-side">
        <FleurDeLisIcon size={compact ? 16 : 22} />
        <span className="combined-badge-cv">CASA VILLARÓ</span>
      </div>
      <span className="combined-badge-x" style={{ color: sub }}>
        ×
      </span>
      <div className="combined-badge-side">
        <img
          src={headSrc}
          alt="PANTS BANDS"
          className="combined-badge-gorilla"
          width={compact ? 18 : 24}
          height={compact ? 18 : 24}
        />
        <span className="combined-badge-pb">PANTS BANDS</span>
      </div>
    </div>
  );
};
