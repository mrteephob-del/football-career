import { useState, useEffect } from 'react';
import { Shield } from 'lucide-react';
import { resolveLeagueLogoUrl, resolveNationalTeamLogoUrl } from '../../data/packs/clubLogos';

export function LeagueBadge({ league, leagueId, size = 'sm', className = '' }) {
  const url = league?.logo_url || resolveLeagueLogoUrl(league?.id || leagueId);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const sizeMap = {
    xs: 'w-5 h-5',
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };
  const dim = sizeMap[size] || sizeMap.sm;

  if (!url || failed) return null;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-white/95 border border-slate-200/80 p-0.5 shadow-2xs shrink-0 overflow-hidden ${dim} ${className}`}
      title={league?.name || ''}
    >
      <img
        src={url}
        alt={league?.short_name || league?.name || 'League'}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </span>
  );
}

export function NationalTeamBadge({ countryId, flag = '🏳️', name = '', size = 'md', className = '' }) {
  const url = resolveNationalTeamLogoUrl(countryId);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const sizeMap = {
    xs: 'w-5 h-5 text-sm',
    sm: 'w-8 h-8 text-lg',
    md: 'w-12 h-12 text-2xl',
    lg: 'w-16 h-16 text-3xl',
  };
  const dim = sizeMap[size] || sizeMap.md;

  if (!url || failed) {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${dim} ${className}`}>
        {flag}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-white/95 border border-white/25 p-1 shadow-sm shrink-0 overflow-hidden ${dim} ${className}`}
      title={name}
    >
      <img
        src={url}
        alt={name || countryId}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </span>
  );
}

function hashStr(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Dynamic Football Shield Crest SVG fallback so every club without an external image
 * still displays a crisp, unique football emblem (stripes, sash, halves, or chevron).
 */
function DynamicFootballCrest({ club, sizeClass }) {
  const seed = hashStr(club.id || club.name || club.short_name || 'FC');
  const pattern = seed % 4; // 0: vertical stripes, 1: diagonal sash, 2: split halves, 3: center band
  const primary = club.primary_color || '#0F172A';
  const accentColors = ['#FFFFFF', '#F8FAFC', '#FDE047', '#E2E8F0'];
  const accent = accentColors[seed % accentColors.length];
  const clipId = `crest_${seed}_${(club.short_name || 'FC').replace(/[^A-Za-z0-9]/g, '')}`;
  const isElite = (club.reputation || 0) >= 82;
  const abbr = (club.short_name || 'FC').slice(0, 3).toUpperCase();

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 select-none ${sizeClass}`}
      title={club.name}
    >
      <svg viewBox="0 0 40 44" className="w-full h-full drop-shadow-2xs">
        <defs>
          <clipPath id={clipId}>
            <path d="M20 2 L36 7 V22 C36 32 28.5 38.5 20 42 C11.5 38.5 4 32 4 22 V7 Z" />
          </clipPath>
        </defs>

        {/* Shield Fill + Pattern */}
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="40" height="44" fill={primary} />

          {pattern === 0 && (
            <>
              <rect x="10" y="0" width="5" height="44" fill={accent} opacity="0.22" />
              <rect x="25" y="0" width="5" height="44" fill={accent} opacity="0.22" />
            </>
          )}
          {pattern === 1 && (
            <polygon points="-4,34 36,-4 44,4 4,44" fill={accent} opacity="0.24" />
          )}
          {pattern === 2 && (
            <rect x="20" y="0" width="20" height="44" fill="#000000" opacity="0.18" />
          )}
          {pattern === 3 && (
            <rect x="0" y="15" width="40" height="12" fill={accent} opacity="0.24" />
          )}

          {/* Top Gloss */}
          <path d="M4 2 H36 V14 C28 11 12 11 4 14 Z" fill="#FFFFFF" opacity="0.14" />

          {/* Center Ribbon for Monogram */}
          <rect x="3" y="15" width="34" height="13" fill="rgba(15, 23, 42, 0.55)" />
        </g>

        {/* Outer Metallic Shield Rim */}
        <path
          d="M20 2 L36 7 V22 C36 32 28.5 38.5 20 42 C11.5 38.5 4 32 4 22 V7 Z"
          fill="none"
          stroke={isElite ? '#FBBF24' : '#FFFFFF'}
          strokeWidth="2"
        />

        {/* Elite Star */}
        {isElite && (
          <circle cx="20" cy="9.5" r="2" fill="#FDE047" />
        )}

        {/* Crisp 3-Letter Club Code */}
        <text
          x="20"
          y="24.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={abbr.length >= 3 ? '9.5' : '11'}
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="-0.3"
        >
          {abbr}
        </text>
      </svg>
    </div>
  );
}

export function ClubBadge({ club, size = 'md' }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [club?.logo_url]);

  if (!club) {
    return (
      <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 text-slate-400 border border-slate-200 w-9 h-9">
        <Shield className="w-4 h-4" />
      </div>
    );
  }

  const sizeMap = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
  };

  if (club.logo_url && !imgError) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-xl bg-white border border-slate-200/90 shadow-xs shrink-0 overflow-hidden p-1 ${sizeMap[size]}`}
        title={club.name}
      >
        <img
          src={club.logo_url}
          alt={club.name || club.short_name}
          className="w-full h-full object-contain"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return <DynamicFootballCrest club={club} sizeClass={sizeMap[size]} />;
}

export function OvrBadge({ ovr, size = 'md' }) {
  const color =
    ovr >= 75
      ? 'bg-emerald-600 text-white'
      : ovr >= 62
        ? 'bg-teal-600 text-white'
        : ovr >= 52
          ? 'bg-slate-900 text-white'
          : 'bg-slate-700 text-white';

  const sizeClass =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-xl'
      : size === 'sm'
        ? 'px-2 py-0.5 text-xs'
        : 'px-2.5 py-1 text-sm';

  return (
    <span className={`inline-flex items-center gap-1 rounded-lg font-stat font-bold ${color} ${sizeClass}`}>
      <span className="text-[10px] font-sans font-semibold opacity-75 tracking-wider">OVR</span>
      {ovr}
    </span>
  );
}

export function StatBar({ label, thaiLabel, value, highlight = false }) {
  const barColor =
    value >= 75
      ? 'bg-emerald-600'
      : value >= 60
        ? 'bg-emerald-500'
        : value >= 48
          ? 'bg-slate-700'
          : 'bg-slate-400';

  const numColor =
    value >= 75
      ? 'text-emerald-700'
      : value >= 60
        ? 'text-emerald-600'
        : 'text-slate-900';

  return (
    <div className={`space-y-1 ${highlight ? 'bg-emerald-50/70 -mx-2 px-2 py-1 rounded-lg' : ''}`}>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-slate-800">{label}</span>
          {thaiLabel && <span className="text-slate-400 text-[11px]">{thaiLabel}</span>}
        </div>
        <span className={`font-stat font-bold text-sm ${numColor}`}>{value}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(4, value))}%` }}
        />
      </div>
    </div>
  );
}

const ACCENT_METER_STYLES = {
  emerald: { bar: 'bg-emerald-500', icon: 'text-emerald-600' },
  amber: { bar: 'bg-amber-500', icon: 'text-amber-500' },
  violet: { bar: 'bg-violet-500', icon: 'text-violet-600' },
  sky: { bar: 'bg-sky-500', icon: 'text-sky-600' },
};

export function StatusMeter({
  label,
  value,
  icon: Icon,
  dangerThreshold = null,
  invertDanger = false,
  subtitle = '',
  accent = 'emerald',
}) {
  const isDanger =
    dangerThreshold !== null && (invertDanger ? value > dangerThreshold : value < dangerThreshold);
  const themeAccent = ACCENT_METER_STYLES[accent] || ACCENT_METER_STYLES.emerald;

  let barColor = themeAccent.bar;
  let textColor = 'text-slate-900';

  if (invertDanger) {
    // e.g. Fatigue: higher is worse
    if (value > 80) {
      barColor = 'bg-rose-600';
      textColor = 'text-rose-600';
    } else if (value > 60) {
      barColor = 'bg-amber-500';
      textColor = 'text-amber-600';
    } else {
      barColor = 'bg-emerald-600';
    }
  } else {
    if (value < 40) {
      barColor = 'bg-rose-600';
      textColor = 'text-rose-600';
    } else if (value < 60) {
      barColor = 'bg-amber-500';
      textColor = 'text-amber-600';
    } else {
      barColor = themeAccent.bar;
    }
  }

  return (
    <div
      className={`rounded-xl border p-3.5 bg-white transition-colors ${
        isDanger ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200/80'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          {Icon && <Icon className={`w-4 h-4 ${isDanger ? 'text-rose-600' : themeAccent.icon}`} />}
          <span>{label}</span>
        </div>
        <span className={`font-stat font-bold text-base ${textColor}`}>{value}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      {subtitle && (
        <p className={`mt-1.5 text-[11px] ${isDanger ? 'text-rose-600 font-medium' : 'text-slate-400'}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
