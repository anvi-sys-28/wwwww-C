import React, { useState } from 'react';

export function getCountryFlagSlug(team = '') {
  const t = (team || '').toLowerCase().trim();
  if (t.includes('uganda') || t.includes('ugn') || t === 'uga') return 'uganda';
  if (t.includes('rwanda') || t.includes('rwa')) return 'rwanda';
  if (t.includes('sri lanka') || t.includes('sl') || t.includes('lanka')) return 'sri-lanka';
  if (t.includes('pakistan') || t.includes('pak')) return 'pakistan';
  if (t.includes('india') || t.includes('ind') || t.includes('bharat')) return 'india';
  if (t.includes('australia') || t.includes('aus')) return 'australia';
  if (t.includes('new zealand') || t.includes('nz')) return 'new-zealand';
  if (t.includes('england') || t.includes('eng')) return 'england';
  if (t.includes('south africa') || t.includes('sa') || t.includes('rsa')) return 'south-africa';
  if (t.includes('bangladesh') || t.includes('ban')) return 'bangladesh';
  if (t.includes('afghanistan') || t.includes('afg')) return 'afghanistan';
  if (t.includes('west indies') || t.includes('wi')) return 'west-indies';
  if (t.includes('zimbabwe') || t.includes('zim')) return 'zimbabwe';
  if (t.includes('ireland') || t.includes('ire')) return 'ireland';
  if (t.includes('scotland') || t.includes('sco')) return 'scotland';
  if (t.includes('netherlands') || t.includes('ned')) return 'netherlands';
  if (t.includes('nepal') || t.includes('nep')) return 'nepal';
  if (t.includes('usa') || t.includes('united states') || t === 'us') return 'usa';
  if (t.includes('canada') || t.includes('can')) return 'canada';
  if (t.includes('namibia') || t.includes('nam')) return 'namibia';
  if (t.includes('uae') || t.includes('emirates')) return 'uae';
  if (t.includes('oman') || t.includes('omn')) return 'oman';
  if (t.includes('kenya') || t.includes('ken')) return 'kenya';
  if (t.includes('papua') || t.includes('png')) return 'papua-new-guinea';
  return null;
}

export default function CountryFlag({ team = '', size = 'md', className = '' }) {
  const [hasImgError, setHasImgError] = useState(false);
  const t = (team || '').toLowerCase().trim();
  const slug = getCountryFlagSlug(team);

  // Dimension presets
  let dimensions = 'w-6 h-4'; // default 'md'
  if (size === 'lg') {
    // Scoreboard header banner prominent size matching reference screenshot
    dimensions = 'w-16 h-10 sm:w-20 sm:h-12';
  } else if (size === 'sm') {
    // Card size
    dimensions = 'w-6 h-4';
  } else if (size === 'xs') {
    dimensions = 'w-5 h-3.5';
  }

  // Primary: Load minimal small WebP flag from project flags folder
  if (slug && !hasImgError) {
    return (
      <img
        src={`/flags/${slug}.webp`}
        alt={team || 'Flag'}
        className={`${dimensions} object-cover rounded shrink-0 shadow-xs border border-neutral-700/60 ${className}`}
        loading="lazy"
        onError={() => setHasImgError(true)}
      />
    );
  }

  // 1. UGANDA (UGN, UGN-W, Uganda, Uganda Women)
  if (t.includes('uganda') || t.includes('ugn') || t === 'uga') {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        {/* Six horizontal stripes: Black, Yellow, Red, Black, Yellow, Red */}
        <rect width="60" height="6.67" fill="#000000" />
        <rect y="6.67" width="60" height="6.67" fill="#fcdc04" />
        <rect y="13.34" width="60" height="6.66" fill="#d90000" />
        <rect y="20" width="60" height="6.67" fill="#000000" />
        <rect y="26.67" width="60" height="6.67" fill="#fcdc04" />
        <rect y="33.34" width="60" height="6.66" fill="#d90000" />
        {/* Center white disc with Grey Crowned Crane representation */}
        <circle cx="30" cy="20" r="7.5" fill="#ffffff" stroke="#000000" strokeWidth="0.5" />
        <path d="M28,24 C28,19 32,17 33,14 C33,13 32,13 31,14" fill="none" stroke="#1f2937" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="33" cy="14" r="1.5" fill="#1f2937" />
        <path d="M33,12.5 L34.5,11" stroke="#d90000" strokeWidth="0.8" />
        <path d="M27,24 L33,24" stroke="#d90000" strokeWidth="1.2" />
      </svg>
    );
  }

  // 2. RWANDA (RWA, RWA-W, Rwanda, Rwanda Women)
  if (t.includes('rwanda') || t.includes('rwa')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        {/* Sky Blue top half */}
        <rect width="60" height="20" fill="#00a1de" />
        {/* Yellow middle band */}
        <rect y="20" width="60" height="10" fill="#fad201" />
        {/* Green bottom band */}
        <rect y="30" width="60" height="10" fill="#20603d" />
        {/* Golden Sun with rays in upper fly */}
        <circle cx="48" cy="9" r="3.5" fill="#eab308" />
        {[...Array(8)].map((_, i) => (
          <line
            key={i}
            x1="48"
            y1="9"
            x2={48 + 5.5 * Math.cos((i * Math.PI) / 4)}
            y2={9 + 5.5 * Math.sin((i * Math.PI) / 4)}
            stroke="#eab308"
            strokeWidth="0.8"
          />
        ))}
      </svg>
    );
  }

  // 3. SRI LANKA (SL, Sri Lanka, Sri Lanka U-19, Lanka)
  if (t.includes('sri lanka') || t.includes('sl') || t.includes('lanka')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        {/* Gold Border */}
        <rect width="60" height="40" fill="#ffbe29" />
        {/* Teal and Orange hoist stripes */}
        <rect x="3" y="3" width="7" height="34" fill="#00534e" />
        <rect x="11.5" y="3" width="7" height="34" fill="#eb7400" />
        {/* Maroon Fly with Lion */}
        <rect x="20.5" y="3" width="36.5" height="34" fill="#8d153a" />
        {/* Golden Sword Lion silhouette representation */}
        <circle cx="38" cy="18" r="6" fill="#ffbe29" />
        <path d="M36,13 L48,13 M42,10 L42,16" stroke="#ffbe29" strokeWidth="1.2" />
        <rect x="34" y="24" width="12" height="4" rx="2" fill="#ffbe29" />
      </svg>
    );
  }

  // 4. PAKISTAN (PAK, Pakistan, Pakistan U-19)
  if (t.includes('pakistan') || t.includes('pak')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        {/* Dark Green field */}
        <rect width="60" height="40" fill="#01411c" />
        {/* White hoist bar */}
        <rect width="15" height="40" fill="#ffffff" />
        {/* Crescent Moon */}
        <circle cx="38" cy="20" r="9" fill="#ffffff" />
        <circle cx="41" cy="18" r="8" fill="#01411c" />
        {/* 5-pointed star */}
        <polygon points="41,12 42.5,16 46.5,16 43.5,18.5 44.5,22.5 41,20 37.5,22.5 38.5,18.5 35.5,16 39.5,16" fill="#ffffff" />
      </svg>
    );
  }

  // 5. INDIA (IND, India A, Bharat, India U-19)
  if (t.includes('india') || t.includes('ind') || t.includes('bharat')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        {/* Saffron, White, Green Tricolor */}
        <rect width="60" height="13.33" fill="#ff9933" />
        <rect y="13.33" width="60" height="13.34" fill="#ffffff" />
        <rect y="26.67" width="60" height="13.33" fill="#138808" />
        {/* Navy Blue Ashoka Chakra in Center */}
        <circle cx="30" cy="20" r="5.5" fill="none" stroke="#000088" strokeWidth="0.9" />
        <circle cx="30" cy="20" r="1.2" fill="#000088" />
        {/* 24 Spokes */}
        {[...Array(12)].map((_, i) => (
          <line
            key={i}
            x1="30"
            y1="20"
            x2={30 + 5.3 * Math.cos((i * Math.PI) / 6)}
            y2={20 + 5.3 * Math.sin((i * Math.PI) / 6)}
            stroke="#000088"
            strokeWidth="0.6"
          />
        ))}
      </svg>
    );
  }

  // 6. AUSTRALIA (AUS, Australia A)
  if (t.includes('australia') || t.includes('aus')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="40" fill="#00008b" />
        {/* Union Jack */}
        <g>
          <rect width="30" height="20" fill="#00247d" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#ffffff" strokeWidth="4" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#cc142b" strokeWidth="2" />
          <path d="M15,0 L15,20 M0,10 L30,10" stroke="#ffffff" strokeWidth="6" />
          <path d="M15,0 L15,20 M0,10 L30,10" stroke="#cc142b" strokeWidth="3.5" />
        </g>
        {/* Commonwealth 7-point star under Union Jack */}
        <circle cx="15" cy="30" r="4.5" fill="#ffffff" />
        {/* Southern Cross stars */}
        <circle cx="45" cy="7" r="1.8" fill="#ffffff" />
        <circle cx="52" cy="15" r="1.8" fill="#ffffff" />
        <circle cx="45" cy="32" r="1.8" fill="#ffffff" />
        <circle cx="38" cy="18" r="1.8" fill="#ffffff" />
        <circle cx="48" cy="22" r="1.2" fill="#ffffff" />
      </svg>
    );
  }

  // 7. NEW ZEALAND (NZ, New Zealand A)
  if (t.includes('new zealand') || t.includes('nz')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="40" fill="#00247d" />
        <g>
          <rect width="30" height="20" fill="#00247d" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#ffffff" strokeWidth="4" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#cc142b" strokeWidth="2" />
          <path d="M15,0 L15,20 M0,10 L30,10" stroke="#ffffff" strokeWidth="6" />
          <path d="M15,0 L15,20 M0,10 L30,10" stroke="#cc142b" strokeWidth="3.5" />
        </g>
        <polygon points="45,6 46,9 49,9 46.5,11 47.5,14 45,12 42.5,14 43.5,11 41,9 44,9" fill="#cc142b" stroke="#ffffff" strokeWidth="0.6" />
        <polygon points="53,16 54,19 57,19 54.5,21 55.5,24 53,22 50.5,24 51.5,21 49,19 52,19" fill="#cc142b" stroke="#ffffff" strokeWidth="0.6" />
        <polygon points="45,30 46,33 49,33 46.5,35 47.5,38 45,36 42.5,38 43.5,35 41,33 44,33" fill="#cc142b" stroke="#ffffff" strokeWidth="0.6" />
        <polygon points="38,20 39,22.5 41.5,22.5 39.5,24 40.5,26.5 38,25 35.5,26.5 36.5,24 34.5,22.5 37,22.5" fill="#cc142b" stroke="#ffffff" strokeWidth="0.6" />
      </svg>
    );
  }

  // 8. ENGLAND (ENG, England Lions)
  if (t.includes('england') || t.includes('eng') || t.includes('british')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="40" fill="#ffffff" />
        <rect x="25" y="0" width="10" height="40" fill="#ce1124" />
        <rect x="0" y="15" width="60" height="10" fill="#ce1124" />
      </svg>
    );
  }

  // 9. SOUTH AFRICA (SA, South Africa, Proteas)
  if (t.includes('south africa') || t.includes('sa') || t.includes('proteas') || t.includes('rocks') || t.includes('warriors')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="20" fill="#e03c31" />
        <rect y="20" width="60" height="20" fill="#001489" />
        <polygon points="0,0 20,20 0,40" fill="#000000" />
        <polygon points="0,0 24,20 0,40" fill="none" stroke="#ffb81c" strokeWidth="4" />
        <path d="M0,20 L24,20 L60,20" stroke="#007749" strokeWidth="8" />
        <path d="M0,0 L24,20 M0,40 L24,20" stroke="#007749" strokeWidth="8" />
      </svg>
    );
  }

  // 10. BANGLADESH (BAN, Bangladesh)
  if (t.includes('bangladesh') || t.includes('ban')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="40" fill="#006a4e" />
        <circle cx="26" cy="20" r="12" fill="#f42a41" />
      </svg>
    );
  }

  // 11. AFGHANISTAN (AFG, Afghanistan)
  if (t.includes('afghanistan') || t.includes('afg')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="20" height="40" fill="#000000" />
        <rect x="20" width="20" height="40" fill="#d32011" />
        <rect x="40" width="20" height="40" fill="#007a36" />
        <circle cx="30" cy="20" r="6" fill="none" stroke="#ffffff" strokeWidth="1" />
        <circle cx="30" cy="20" r="2" fill="#ffffff" />
      </svg>
    );
  }

  // 12. WEST INDIES (WI, Windies)
  if (t.includes('west indies') || t.includes('wi') || t.includes('windies')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="40" fill="#7b1113" />
        <circle cx="30" cy="20" r="11" fill="#facc15" stroke="#ffffff" strokeWidth="0.8" />
        <path d="M30,12 L30,26" stroke="#7b1113" strokeWidth="2.2" />
        <path d="M26,14 C27,10 33,10 34,14" fill="none" stroke="#15803d" strokeWidth="2" />
        <circle cx="30" cy="26" r="3" fill="#7b1113" />
      </svg>
    );
  }

  // 13. NEPAL (NEP, Nepal, Kathmandu, Pokhara)
  if (t.includes('nepal') || t.includes('nep') || t.includes('kathmandu') || t.includes('gurkhas') || t.includes('pokhara')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="40" fill="#0b0f19" />
        <polygon points="12,4 44,18 24,18 48,36 12,36" fill="#dc143c" stroke="#003893" strokeWidth="2.5" />
        <circle cx="22" cy="13" r="3" fill="#ffffff" />
        <circle cx="23" cy="12" r="2.5" fill="#dc143c" />
        <circle cx="24" cy="27" r="3.5" fill="#ffffff" />
      </svg>
    );
  }

  // 14. IRELAND (IRE, Ireland)
  if (t.includes('ireland') || t.includes('ire')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="20" height="40" fill="#169b62" />
        <rect x="20" width="20" height="40" fill="#ffffff" />
        <rect x="40" width="20" height="40" fill="#ff883e" />
      </svg>
    );
  }

  // 15. SCOTLAND (SCO, Scotland)
  if (t.includes('scotland') || t.includes('sco')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="40" fill="#005eb8" />
        <line x1="0" y1="0" x2="60" y2="40" stroke="#ffffff" strokeWidth="6" />
        <line x1="60" y1="0" x2="0" y2="40" stroke="#ffffff" strokeWidth="6" />
      </svg>
    );
  }

  // 16. NETHERLANDS (NED, Netherlands, Dutch)
  if (t.includes('netherlands') || t.includes('ned') || t.includes('dutch')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="13.33" fill="#ae1c28" />
        <rect y="13.33" width="60" height="13.34" fill="#ffffff" />
        <rect y="26.67" width="60" height="13.33" fill="#21468b" />
      </svg>
    );
  }

  // 17. ZIMBABWE (ZIM, Zimbabwe)
  if (t.includes('zimbabwe') || t.includes('zim')) {
    return (
      <svg
        className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 ${className}`}
        viewBox="0 0 60 40"
      >
        <rect width="60" height="5.7" fill="#006400" />
        <rect y="5.7" width="60" height="5.7" fill="#ffd700" />
        <rect y="11.4" width="60" height="5.7" fill="#d40000" />
        <rect y="17.1" width="60" height="5.8" fill="#000000" />
        <rect y="22.9" width="60" height="5.7" fill="#d40000" />
        <rect y="28.6" width="60" height="5.7" fill="#ffd700" />
        <rect y="34.3" width="60" height="5.7" fill="#006400" />
        <polygon points="0,0 22,20 0,40" fill="#ffffff" stroke="#000000" strokeWidth="0.8" />
        <polygon points="9,14 10,18 14,18 11,20.5 12,24.5 9,22 6,24.5 7,20.5 4,18 8,18" fill="#d40000" />
      </svg>
    );
  }

  // 18. DEFAULT: Clean Badge with Team Initials & Gradient
  const initials = (team || 'CR')
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();

  return (
    <div
      className={`${dimensions} rounded shrink-0 shadow-md border border-neutral-700/60 bg-gradient-to-tr from-slate-900 to-indigo-950 text-cyan-300 font-black text-[9px] flex items-center justify-center tracking-tighter ${className}`}
      title={team}
    >
      {initials}
    </div>
  );
}
