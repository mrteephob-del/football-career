import { useState } from 'react';

/**
 * Curated Icons8 3D Fluency icon slug map for PitchPath Football Career Simulator.
 * Served via Icons8 CDN with graceful Lucide icon fallback when offline.
 */
export const ICONS8_3D_SLUGS = {
  home: 'home',
  training: 'dumbbell',
  league: 'trophy',
  national: 'globe',
  lifestyle: 'money-bag',
  market: 'handshake',
  leaderboard: 'crown',
  profile: 'user-male-circle',
  calendar: 'calendar',
  wallet: 'wallet',
  cloud: 'cloud',
  contract: 'document',
  agent: 'briefcase',
  team: 'conference-call',
  house: 'exterior',
  shopping: 'shopping-cart',
  invest: 'combo-chart',
  sponsor: 'commercial',
  scout: 'binoculars',
  football: 'football2',
  star: 'star',
  fire: 'fire-element',
};

export default function GameIcon3D({
  name,
  size = 22,
  fallback: FallbackIcon = null,
  className = '',
  alt = '',
}) {
  const [errored, setErrored] = useState(false);
  const slug = ICONS8_3D_SLUGS[name] || name;

  if (errored || !slug) {
    if (FallbackIcon) {
      return <FallbackIcon style={{ width: size, height: size }} className={`shrink-0 ${className}`} />;
    }
    return null;
  }

  return (
    <img
      src={`https://img.icons8.com/3d-fluency/94/${slug}.png`}
      alt={alt || name}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onError={() => setErrored(true)}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain select-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] ${className}`}
    />
  );
}
