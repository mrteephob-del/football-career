/**
 * Bespoke PitchPath Football Career Simulator Emblem & Wordmark.
 * Angular stadium shield + ascending pitch path + faceted football & championship star.
 */
export function PitchPathMark({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      aria-label="PitchPath Emblem"
    >
      <defs>
        <linearGradient id="pp_rim" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="pp_bg" x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0B2E24" />
          <stop offset="55%" stopColor="#09192B" />
          <stop offset="100%" stopColor="#050D17" />
        </linearGradient>
        <linearGradient id="pp_path" x1="18" y1="50" x2="46" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="55%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>
        <linearGradient id="pp_sheen" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer Chamfered Shield Rim */}
      <path
        d="M32 3L55 11.5V31.5C55 45.2 45.4 55.6 32 61C18.6 55.6 9 45.2 9 31.5V11.5L32 3Z"
        fill="url(#pp_rim)"
      />

      {/* Inner Deep Stadium Shield */}
      <path
        d="M32 6.2L51.8 13.5V31.3C51.8 43.2 43.5 52.4 32 57.3C20.5 52.4 12.2 43.2 12.2 31.3V13.5L32 6.2Z"
        fill="url(#pp_bg)"
      />

      {/* Subtle Diagonal Glass Sheen */}
      <path
        d="M32 6.2L51.8 13.5V27L12.2 41V13.5L32 6.2Z"
        fill="url(#pp_sheen)"
      />

      {/* Subtle Pitch Halfway Arc & Center Line */}
      <line x1="15" y1="35" x2="49" y2="35" stroke="#10B981" strokeOpacity="0.22" strokeWidth="1.2" />
      <circle cx="32" cy="35" r="7.5" stroke="#10B981" strokeOpacity="0.22" strokeWidth="1.2" />

      {/* Ascending Career Trajectory / Stylized 'P' Pitch Path */}
      <path
        d="M21 48.5L26.5 22.5H37.5C42.2 22.5 45.2 25.4 44.5 29.8C43.9 33.8 40.4 36.4 35.6 36.4H28.8L26.5 48.5H21Z"
        fill="url(#pp_path)"
      />
      {/* Cutout inside the 'P' loop */}
      <path
        d="M30.4 27.2L29.5 31.8H35.2C37.4 31.8 38.9 30.8 39.2 29.3C39.4 27.9 38.2 27.2 36.1 27.2H30.4Z"
        fill="#081726"
      />

      {/* Dynamic Rising Speed Trail */}
      <path
        d="M17.5 44.5L38 40.5L45.5 37.5"
        stroke="#FBBF24"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Top Championship Star */}
      <path
        d="M32 10.5L33.6 14.3L37.7 14.6L34.5 17.2L35.5 21.1L32 19L28.5 21.1L29.5 17.2L26.3 14.6L30.4 14.3L32 10.5Z"
        fill="#FDE047"
      />
    </svg>
  );
}

export default function PitchPathLogo({
  size = 40,
  subtitle = 'FOOTBALL CAREER',
  showWordmark = true,
  darkSurface = false,
  className = '',
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <PitchPathMark size={size} className="drop-shadow-sm" />
      {showWordmark && (
        <div className="leading-none">
          <p
            className={`font-display font-extrabold text-xl tracking-wide leading-none ${
              darkSurface ? 'text-white' : 'text-slate-900'
            }`}
          >
            PITCH<span className="text-emerald-400">PATH</span>
          </p>
          {subtitle && (
            <p
              className={`text-[10px] font-bold tracking-wider uppercase mt-0.5 ${
                darkSurface ? 'text-emerald-400/90' : 'text-emerald-700'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
