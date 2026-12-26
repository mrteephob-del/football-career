import { useEffect, useState } from 'react';
import { Box, Crown, Globe, Medal, Sparkles, Trophy, X } from 'lucide-react';
import { resolveTrophyModelUrl } from '../lib/trophyModelMap';
import { renderTrophyThumbnail } from '../lib/trophy3DRenderer';
import Trophy3DViewer from './Trophy3DViewer';

/**
 * Unique Luxury Metallic & Crystal SVG Sculptures for Individual Awards
 * (and fallback while 3D GLB thumbnails load).
 */
function LuxuryAwardSculpture({ title = '', category = 'CLUB', size = 'shelf' }) {
  const lower = String(title).toLowerCase();
  const dim = size === 'modal' ? 'w-36 h-44' : 'w-[96px] h-[116px]';

  // 1. Ballon d'Or — 24K Gold Faceted Football on Obsidian Pyrite Rock
  if (lower.includes('ballon') || lower.includes('บัลลงดอร์') || lower.includes('นักเตะยอดเยี่ยมของโลก')) {
    return (
      <svg viewBox="0 0 96 116" className={`${dim} drop-shadow-[0_12px_18px_rgba(212,175,55,0.42)]`}>
        <defs>
          <radialGradient id="lux-bdo-ball" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="32%" stopColor="#F5CA5C" />
            <stop offset="72%" stopColor="#B8841E" />
            <stop offset="100%" stopColor="#5C3D08" />
          </radialGradient>
          <linearGradient id="lux-pyrite" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#52463A" />
            <stop offset="50%" stopColor="#26201A" />
            <stop offset="100%" stopColor="#0E0B09" />
          </linearGradient>
        </defs>
        {/* Obsidian pyrite rock base */}
        <polygon points="18,108 26,76 48,68 70,76 78,108" fill="url(#lux-pyrite)" stroke="#D4AF37" strokeOpacity="0.4" strokeWidth="1" />
        <polygon points="26,76 48,88 70,76 48,68" fill="#6E5A3E" opacity="0.4" />
        <rect x="33" y="92" width="30" height="8" rx="1.5" fill="#D4AF37" opacity="0.85" />
        {/* Golden football */}
        <circle cx="48" cy="44" r="26" fill="url(#lux-bdo-ball)" stroke="#FFF3C4" strokeWidth="1" />
        <polygon points="48,30 57,37 54,48 42,48 39,37" fill="#784C0A" opacity="0.45" />
        <path d="M48 18 V30 M57 37 L69 33 M54 48 L63 59 M42 48 L33 59 M39 37 L27 33" stroke="#784C0A" strokeWidth="1.2" opacity="0.42" />
        <ellipse cx="39" cy="32" rx="7" ry="4" transform="rotate(-28 39 32)" fill="#FFFFFF" opacity="0.55" />
      </svg>
    );
  }

  // 2. Golden Boot — Sculpted 24K Gold Football Boot on Black Marble Plinth
  if (lower.includes('boot') || lower.includes('ดาวซัลโว') || lower.includes('top scorer')) {
    return (
      <svg viewBox="0 0 96 116" className={`${dim} drop-shadow-[0_12px_18px_rgba(212,175,55,0.4)]`}>
        <defs>
          <linearGradient id="lux-boot-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF6D1" />
            <stop offset="40%" stopColor="#E6B84C" />
            <stop offset="78%" stopColor="#A67418" />
            <stop offset="100%" stopColor="#5E3E07" />
          </linearGradient>
          <linearGradient id="lux-marble" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A2420" />
            <stop offset="100%" stopColor="#0D0B0A" />
          </linearGradient>
        </defs>
        {/* Sculpted boot */}
        <path
          d="M22 44 C26 42 32 45 35 52 L44 55 C55 58 68 58 78 65 C82 68 82 74 76 76 L24 76 C19 76 17 71 19 64 Z"
          fill="url(#lux-boot-gold)"
          stroke="#FFF3C4"
          strokeWidth="1"
        />
        {/* Studs */}
        <rect x="24" y="76" width="5" height="5" rx="1" fill="#FDE68A" />
        <rect x="37" y="76" width="5" height="5" rx="1" fill="#D4AF37" />
        <rect x="56" y="76" width="5" height="5" rx="1" fill="#D4AF37" />
        <rect x="69" y="76" width="5" height="5" rx="1" fill="#FDE68A" />
        {/* Laces detail */}
        <path d="M40 53 L46 57 M47 55 L53 59 M54 57 L60 61" stroke="#FFFBEB" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        {/* Two-tier black marble plinth */}
        <rect x="16" y="84" width="64" height="8" rx="2" fill="#D4AF37" opacity="0.7" />
        <rect x="12" y="92" width="72" height="16" rx="2.5" fill="url(#lux-marble)" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
        <rect x="30" y="97" width="36" height="6" rx="1" fill="#D4AF37" opacity="0.8" />
      </svg>
    );
  }

  // 3. Playmaker Award — Champagne Gold Orbital Vision Sphere & Winged Ring
  if (lower.includes('playmaker') || lower.includes('แอสซิสต์') || lower.includes('assist')) {
    return (
      <svg viewBox="0 0 96 116" className={`${dim} drop-shadow-[0_12px_18px_rgba(212,175,55,0.38)]`}>
        <defs>
          <linearGradient id="lux-pm-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="45%" stopColor="#E5BA57" />
            <stop offset="100%" stopColor="#8C5E14" />
          </linearGradient>
          <radialGradient id="lux-pm-orb" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0C4A6E" />
          </radialGradient>
        </defs>
        {/* Outer gold orbital rings */}
        <ellipse cx="48" cy="46" rx="28" ry="11" transform="rotate(-26 48 46)" fill="none" stroke="url(#lux-pm-gold)" strokeWidth="3.2" />
        <ellipse cx="48" cy="46" rx="28" ry="11" transform="rotate(26 48 46)" fill="none" stroke="url(#lux-pm-gold)" strokeWidth="2.4" opacity="0.8" />
        {/* Sapphire crystal vision sphere */}
        <circle cx="48" cy="46" r="14" fill="url(#lux-pm-orb)" stroke="#E0F2FE" strokeWidth="1.2" />
        <ellipse cx="43" cy="40" rx="4.5" ry="2.5" transform="rotate(-30 43 40)" fill="#FFFFFF" opacity="0.7" />
        {/* Sculpted brass stem */}
        <path d="M43 60 L53 60 L57 86 L39 86 Z" fill="url(#lux-pm-gold)" />
        {/* Obsidian plinth */}
        <rect x="20" y="86" width="56" height="6" rx="1.5" fill="#D4AF37" />
        <rect x="16" y="92" width="64" height="16" rx="2" fill="#181411" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
        <rect x="33" y="97" width="30" height="5" rx="1" fill="#D4AF37" opacity="0.75" />
      </svg>
    );
  }

  // 4. Young Player of the Year — Rising Golden Flame & Star Obelisk
  if (lower.includes('young') || lower.includes('ดาวรุ่ง')) {
    return (
      <svg viewBox="0 0 96 116" className={`${dim} drop-shadow-[0_12px_18px_rgba(251,191,36,0.36)]`}>
        <defs>
          <linearGradient id="lux-yp-blade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="35%" stopColor="#FCD34D" />
            <stop offset="75%" stopColor="#C2881E" />
            <stop offset="100%" stopColor="#6B460A" />
          </linearGradient>
          <linearGradient id="lux-yp-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#047857" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        {/* Twin rising gold blades */}
        <path d="M48 12 L62 46 L54 86 L42 86 L34 46 Z" fill="url(#lux-yp-glass)" stroke="#ECFDF5" strokeWidth="1" />
        <path d="M48 12 L65 44 L56 86 L50 86 L56 46 Z" fill="url(#lux-yp-blade)" opacity="0.92" />
        <path d="M48 12 L31 44 L40 86 L46 86 L40 46 Z" fill="url(#lux-yp-blade)" opacity="0.78" />
        {/* Crown star */}
        <polygon
          points="48,29 51.5,38 61,38.5 53.5,44.5 56,54 48,48.5 40,54 42.5,44.5 35,38.5 44.5,38"
          fill="#FFFBEB"
          stroke="#B45309"
          strokeWidth="0.9"
        />
        {/* Marble pedestal */}
        <rect x="24" y="86" width="48" height="6" rx="1.5" fill="#D4AF37" />
        <rect x="18" y="92" width="60" height="16" rx="2" fill="#181411" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
        <rect x="34" y="97" width="28" height="5" rx="1" fill="#D4AF37" opacity="0.75" />
      </svg>
    );
  }

  // 5. Team of the Season — Royal Gold & Velvet Shield Crest Plaque
  if (lower.includes('team of the season') || lower.includes('ทีมยอดเยี่ยม')) {
    return (
      <svg viewBox="0 0 96 116" className={`${dim} drop-shadow-[0_12px_18px_rgba(212,175,55,0.4)]`}>
        <defs>
          <linearGradient id="lux-tots-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="50%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#7C5310" />
          </linearGradient>
          <linearGradient id="lux-tots-inner" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090D16" />
          </linearGradient>
        </defs>
        {/* Ornate shield */}
        <path
          d="M48 16 L74 26 V54 C74 71 62 82 48 88 C34 82 22 71 22 54 V26 Z"
          fill="url(#lux-tots-rim)"
          stroke="#FFF3C4"
          strokeWidth="1.2"
        />
        <path
          d="M48 22 L68 30 V53 C68 67 58 76 48 81 C38 76 28 67 28 53 V30 Z"
          fill="url(#lux-tots-inner)"
        />
        {/* XI Gold emblem */}
        <text x="48" y="57" textAnchor="middle" fill="#FDE68A" fontSize="20" fontWeight="900" fontFamily="serif">
          XI
        </text>
        <path d="M36 64 H60" stroke="#D4AF37" strokeWidth="1.2" opacity="0.7" />
        {/* Stand */}
        <rect x="26" y="88" width="44" height="5" rx="1.5" fill="#D4AF37" />
        <rect x="20" y="93" width="56" height="15" rx="2" fill="#181411" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
      </svg>
    );
  }

  // 6. Default Classic Imperial Gold Chalice (Player of the Season / MVP / Fallback)
  return (
    <svg viewBox="0 0 96 116" className={`${dim} drop-shadow-[0_12px_18px_rgba(212,175,55,0.4)]`}>
      <defs>
        <linearGradient id="lux-cup-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9A6B16" />
          <stop offset="35%" stopColor="#FFF3C4" />
          <stop offset="65%" stopColor="#E5B94E" />
          <stop offset="100%" stopColor="#7A500D" />
        </linearGradient>
      </defs>
      <path d="M24 24 C10 26 10 50 26 56" fill="none" stroke="url(#lux-cup-gold)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M72 24 C86 26 86 50 70 56" fill="none" stroke="url(#lux-cup-gold)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M24 20 H72 L65 56 C63 66 56 71 48 71 C40 71 33 66 31 56 Z" fill="url(#lux-cup-gold)" stroke="#FFFBEB" strokeWidth="1" />
      <rect x="43" y="71" width="10" height="16" fill="url(#lux-cup-gold)" />
      <rect x="24" y="87" width="48" height="6" rx="2" fill="#D4AF37" />
      <rect x="18" y="93" width="60" height="15" rx="2" fill="#181411" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

/**
 * Renders a large, studio-lit 3D thumbnail of the real .glb trophy model standing
 * directly on the glass shelf — complete with a subtle upside-down glass reflection!
 */
function TrophyVitrinePiece({ item, title, category }) {
  const modelUrl = resolveTrophyModelUrl(item, category.toLowerCase());
  const [thumbUrl, setThumbUrl] = useState(null);

  useEffect(() => {
    let active = true;
    if (!modelUrl) {
      setThumbUrl(null);
      return undefined;
    }
    renderTrophyThumbnail(modelUrl).then((url) => {
      if (active && url) setThumbUrl(url);
    });
    return () => {
      active = false;
    };
  }, [modelUrl]);

  return (
    <div className="relative flex flex-col items-center">
      {/* Main Trophy Visual */}
      <div className="relative z-10 flex items-end justify-center h-[122px] w-[108px] transform group-hover:-translate-y-1.5 group-hover:scale-[1.06] transition-transform duration-300 ease-out">
        {thumbUrl ? (
          <>
            <img
              src={thumbUrl}
              alt={title}
              className="max-h-[120px] max-w-[104px] object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.85)] select-none pointer-events-none"
              draggable={false}
            />
            <span className="absolute top-0 right-0 px-1.5 py-0.5 rounded-full bg-[#1C1610]/85 border border-[#D4AF37]/50 text-[8px] font-extrabold text-[#F5D67B] tracking-widest shadow-sm">
              3D
            </span>
          </>
        ) : (
          <LuxuryAwardSculpture title={title} category={category} size="shelf" />
        )}
      </div>

      {/* Contact Shadow on the Tempered Glass Surface */}
      <div
        aria-hidden="true"
        className="w-16 h-2.5 -mt-1.5 rounded-full bg-black/75 blur-[4px] group-hover:w-14 group-hover:opacity-60 transition-all duration-300"
      />

      {/* Subtle Mirrored Glass Reflection Underneath */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-7 w-[88px] overflow-hidden opacity-20 scale-y-[-1] blur-[1.2px] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.8),transparent)] -mt-1"
      >
        {thumbUrl ? (
          <img src={thumbUrl} alt="" className="w-full h-[90px] object-contain object-bottom" />
        ) : (
          <div className="flex justify-center -mt-16">
            <LuxuryAwardSculpture title={title} category={category} size="shelf" />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Single Recessed Architectural Glass Shelf Bay inside the Luxury Cabinet.
 */
function LuxuryGlassShelf({ title, subtitle, icon: Icon, items, category, emptyText, onInspect }) {
  // Show subtle empty glass pedestals to fill out the museum vitrine symmetry when few trophies are earned
  const emptyPedestalCount = items.length === 0 ? 3 : items.length < 4 ? 4 - items.length : 0;

  return (
    <div className="relative">
      {/* Recessed Ceiling Soffit with Warm Halogen Downlight Pucks */}
      <div className="relative h-5 bg-gradient-to-b from-[#0A0806] via-[#17120D] to-[#120E0A] border-b border-[#D4AF37]/20 flex items-center justify-around px-8">
        {[0, 1, 2, 3].map((puck) => (
          <div key={puck} className="relative flex flex-col items-center">
            <div className="w-6 h-1.5 rounded-full bg-[#FFF4D2] shadow-[0_0_12px_3px_rgba(245,202,92,0.75)]" />
          </div>
        ))}
      </div>

      {/* Recessed Showcase Interior with Architectural Fluted Wall + Spotlight Cones */}
      <div className="relative overflow-hidden bg-[#120E0B]">
        {/* Vertical Fluted Dark Walnut / Obsidian Back Panel Texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-55"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, rgba(0,0,0,0.42) 2px, rgba(0,0,0,0.42) 14px)',
          }}
        />

        {/* Warm Volumetric Halogen Spotlight Cones */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 26% 78% at 16% 0%, rgba(245,202,92,0.18), transparent 72%), radial-gradient(ellipse 26% 78% at 50% 0%, rgba(245,202,92,0.20), transparent 72%), radial-gradient(ellipse 26% 78% at 84% 0%, rgba(245,202,92,0.18), transparent 72%)',
          }}
        />

        {/* Subtle Inner Side Shadows for Deep Cabinet Depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_16px_0_28px_rgba(0,0,0,0.75),inset_-16px_0_28px_rgba(0,0,0,0.75),inset_0_14px_24px_rgba(0,0,0,0.65)]"
        />

        {/* Engraved Brass Section Header Plaque (Top-Left of Shelf Bay) */}
        <div className="relative z-10 px-5 pt-3.5 pb-1 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#1A140E]/90 border border-[#D4AF37]/35 shadow-md">
            
            <span className="text-[11px] font-extrabold tracking-wide text-[#F6E3B4]">
              {title}
            </span>
            <span className="hidden sm:inline text-[10px] text-[#B89F6B] border-l border-[#D4AF37]/25 pl-2">
              {subtitle}
            </span>
          </div>
          <span className="font-stat text-[11px] font-bold text-[#D4AF37]/80 tracking-wide">
            {items.length} รางวัล
          </span>
        </div>

        {/* Trophies Standing on the Glass Shelf */}
        <div className="relative z-10 px-5 sm:px-7 pt-3 pb-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 items-end">
            {items.map((item, idx) => {
              const displayTitle = item.title || item.name || 'รางวัลเกียรติยศ';
              const displaySub = `${item.clubName || ''}${item.clubName && (item.seasonTag || item.seasonLabel || item.year) ? ' • ' : ''}${item.seasonTag || item.seasonLabel || item.year || ''}`;
              const modelUrl = resolveTrophyModelUrl(item, category.toLowerCase());

              return (
                <button
                  key={`${item.id || 'T'}_${idx}`}
                  type="button"
                  onClick={() => onInspect({ ...item, displayTitle, displaySub, category, modelUrl })}
                  className="group relative flex flex-col items-center pt-1 pb-2 px-2 rounded-t-xl focus:outline-none cursor-pointer"
                >
                  {/* Warm Golden Aura Behind Trophy on Hover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4 w-24 h-24 rounded-full bg-[#F5CA5C]/12 blur-2xl group-hover:bg-[#F5CA5C]/30 transition-all duration-300"
                  />

                  <TrophyVitrinePiece item={item} title={displayTitle} category={category} />

                  {/* Sleek Brushed-Brass Museum Plaque */}
                  <div className="relative z-10 -mt-2 w-full max-w-[185px] rounded-md bg-gradient-to-b from-[#2A2117] via-[#1B150F] to-[#120D09] border border-[#D4AF37]/45 group-hover:border-[#F5D67B] px-2.5 py-1.5 text-center shadow-[0_6px_14px_rgba(0,0,0,0.75)] transition-colors">
                    {/* Tiny Brass Corner Pins */}
                    <span className="absolute top-1 left-1 w-1 h-1 rounded-full bg-[#D4AF37]/70" />
                    <span className="absolute top-1 right-1 w-1 h-1 rounded-full bg-[#D4AF37]/70" />
                    <p className="text-[10.5px] font-extrabold text-[#FDF3D7] leading-snug line-clamp-2">
                      {displayTitle}
                    </p>
                    {displaySub && (
                      <p className="font-stat text-[9.5px] text-[#D4AF37]/85 truncate mt-0.5">
                        {displaySub}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}

            {/* Subtle Reserved Empty Pedestals so the Glass Cabinet Always Looks Full & Architectural */}
            {Array.from({ length: emptyPedestalCount }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="hidden sm:flex flex-col items-center justify-end pb-3 px-2 opacity-40 select-none"
              >
                <div className="w-12 h-12 rounded-full border border-dashed border-[#D4AF37]/30 bg-[#D4AF37]/[0.03] flex items-center justify-center mb-5">
                  
                </div>
                <div className="w-24 h-3 rounded-t-sm bg-gradient-to-b from-[#2A2218]/60 to-transparent border-t border-[#D4AF37]/25" />
              </div>
            ))}
          </div>

          {items.length === 0 && (
            <p className="sm:hidden py-6 text-center text-[11px] font-medium text-[#A89678]">
              {emptyText}
            </p>
          )}
          {items.length === 0 && (
            <p className="hidden sm:block text-center text-[11px] font-medium text-[#A89678]/85 pb-2.5 -mt-1">
              {emptyText}
            </p>
          )}
        </div>

        {/* 3D Perspective Tempered Glass Shelf Slab */}
        <div className="relative z-20 mx-0">
          {/* Translucent Glass Top Surface */}
          <div
            className="h-4 w-full"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(210,235,245,0.14) 65%, rgba(255,248,225,0.26) 100%)',
            }}
          />
          {/* Thick Polished Tempered Glass Front Edge (Luminous Emerald-Champagne Tint) */}
          <div className="h-[7px] w-full bg-gradient-to-r from-[#263638] via-[#B8E3DF]/70 to-[#263638] border-y border-white/40 shadow-[0_8px_18px_rgba(0,0,0,0.85),0_2px_10px_rgba(245,202,92,0.18)]" />
        </div>
      </div>
    </div>
  );
}

export default function GlassTrophyCabinet({ trophies }) {
  const [selectedTrophy, setSelectedTrophy] = useState(null);
  const [shelfFilter, setShelfFilter] = useState('ALL');

  const clubList = [
    ...(Array.isArray(trophies?.club) ? trophies.club : []),
    ...(Array.isArray(trophies?.clubTrophies) ? trophies.clubTrophies : []),
  ];
  const individualList = [
    ...(Array.isArray(trophies?.individual) ? trophies.individual : []),
    ...(Array.isArray(trophies?.individualAwards) ? trophies.individualAwards : []),
  ];
  const internationalList = [
    ...(Array.isArray(trophies?.international) ? trophies.international : []),
    ...(Array.isArray(trophies?.internationalTrophies) ? trophies.internationalTrophies : []),
  ];

  const totalTrophies = clubList.length + individualList.length + internationalList.length;

  return (
    <section className="relative rounded-2xl p-[3px] bg-gradient-to-b from-[#D4AF37]/75 via-[#6E5422]/60 to-[#2E2212] shadow-[0_24px_50px_rgba(0,0,0,0.45)]">
      {/* Inner Luxury Obsidian & Dark Walnut Vitrine Body */}
      <div className="relative rounded-[14px] overflow-hidden bg-[#0E0B08] border border-[#F5D67B]/20">
        {/* Top Architectural Cornice Crown */}
        <div className="relative px-5 py-4 bg-gradient-to-r from-[#1A130C] via-[#261D13] to-[#1A130C] border-b border-[#D4AF37]/35 flex flex-wrap items-center justify-between gap-3">
          {/* Fine Gold Hairline Accent */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#FFF3C4]/70 to-transparent" />

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F5D67B]/25 to-[#8C6419]/20 border border-[#D4AF37]/50 text-[#F5D67B] flex items-center justify-center shadow-inner">
              
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#FDF3D7] tracking-tight">
                ห้องตู้กระจกเกียรติยศ (Royal Trophy Vitrine)
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sleek Shelf Filter Pills */}
            <div className="inline-flex items-center rounded-lg bg-[#0D0A07]/90 border border-[#D4AF37]/25 p-0.5 text-[11px] font-bold">
              {[
                { id: 'ALL', label: 'ทั้งตู้' },
                { id: 'CLUB', label: `สโมสร (${clubList.length})` },
                { id: 'INDIVIDUAL', label: `ส่วนตัว (${individualList.length})` },
                { id: 'INTERNATIONAL', label: `ทีมชาติ (${internationalList.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShelfFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    shelfFilter === tab.id
                      ? 'bg-gradient-to-b from-[#D4AF37] to-[#9E761F] text-[#140E07] shadow-sm'
                      : 'text-[#C2AA7B] hover:text-[#FDF3D7]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="inline-flex items-center gap-1.5 font-stat text-xs font-extrabold px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 text-[#F5D67B] border border-[#D4AF37]/40">
              
              {totalTrophies} รางวัล
            </span>
          </div>
        </div>

        {/* Glass Vitrine Main Chamber (with Left/Right Brass Cabinet Pillars + Front Glass Sheen) */}
        <div className="relative flex">
          {/* Left Brushed-Bronze Vitrine Frame Pillar */}
          <div
            aria-hidden="true"
            className="hidden sm:block w-3.5 shrink-0 bg-gradient-to-r from-[#2A1F13] via-[#1B140C] to-[#0C0906] border-r border-[#D4AF37]/25"
          />

          {/* Center Illuminated Glass Shelves */}
          <div className="relative flex-1 min-w-0 divide-y divide-[#2B2014]">
            {(shelfFilter === 'ALL' || shelfFilter === 'CLUB') && (
              <LuxuryGlassShelf
                title="ชั้นเกียรติยศสโมสร"
                subtitle="Club Trophies & Continental Cups"
                icon={Trophy}
                items={clubList}
                category="CLUB"
                emptyText="ยังไม่มีถ้วยแชมป์สโมสร — คว้าแชมป์ลีก บอลถ้วย หรือ UCL เพื่อนำมาจัดแสดงในตู้"
                onInspect={setSelectedTrophy}
              />
            )}

            {(shelfFilter === 'ALL' || shelfFilter === 'INDIVIDUAL') && (
              <LuxuryGlassShelf
                title="ชั้นรางวัลเกียรติยศส่วนตัว"
                subtitle="Individual Distinctions"
                icon={Medal}
                items={individualList}
                category="INDIVIDUAL"
                emptyText="ยังไม่มีรางวัลส่วนตัว — ลุ้นดาวซัลโว จอมแอสซิสต์ ดาวรุ่งยอดเยี่ยม หรือ Ballon d'Or"
                onInspect={setSelectedTrophy}
              />
            )}

            {(shelfFilter === 'ALL' || shelfFilter === 'INTERNATIONAL') && (
              <LuxuryGlassShelf
                title="ชั้นเกียรติยศทีมชาติ"
                subtitle="International & FIFA World Cup"
                icon={Globe}
                items={internationalList}
                category="INTERNATIONAL"
                emptyText="ยังไม่มีถ้วยระดับทีมชาติ — พาทีมชาติลุยศึกฟุตบอลโลก"
                onInspect={setSelectedTrophy}
              />
            )}

            {/* Front Tempered-Glass Pane Diagonal Specular Sheen & Center Seam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30"
              style={{
                background:
                  'linear-gradient(118deg, rgba(255,255,255,0.065) 0%, rgba(255,255,255,0.015) 22%, transparent 38%, rgba(255,255,255,0.04) 55%, transparent 68%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none hidden md:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-gradient-to-b from-white/15 via-white/5 to-white/15 z-30"
            />
          </div>

          {/* Right Brushed-Bronze Vitrine Frame Pillar */}
          <div
            aria-hidden="true"
            className="hidden sm:block w-3.5 shrink-0 bg-gradient-to-l from-[#2A1F13] via-[#1B140C] to-[#0C0906] border-l border-[#D4AF37]/25"
          />
        </div>

        {/* Bottom Heavy Marble & Brass Plinth Base */}
        <div className="h-3.5 bg-gradient-to-r from-[#1A130C] via-[#2B2014] to-[#1A130C] border-t border-[#D4AF37]/35 flex items-center justify-center">
          <div className="w-24 h-1 rounded-full bg-[#D4AF37]/45" />
        </div>
      </div>

      {/* Luxury 360° Museum Inspection Modal */}
      {selectedTrophy && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-backdrop"
          onClick={() => setSelectedTrophy(null)}
        >
          <div
            className="relative rounded-2xl p-[2px] bg-gradient-to-b from-[#F5D67B]/70 via-[#8C6419]/50 to-[#2B2014] max-w-md w-full shadow-[0_30px_70px_rgba(0,0,0,0.85)] animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative rounded-[14px] bg-[#100C09] text-white overflow-hidden">
              {/* Overhead Spotlight Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(245,202,92,0.22),transparent_72%)]"
              />

              <button
                type="button"
                onClick={() => setSelectedTrophy(null)}
                className="absolute top-3.5 right-3.5 z-30 w-8 h-8 rounded-lg bg-black/50 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/35 text-[#F5D67B] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative p-5 flex flex-col items-center text-center">
                {selectedTrophy.modelUrl ? (
                  <div className="w-full rounded-xl bg-gradient-to-b from-[#1A140E] via-[#120E0A] to-[#0A0806] border border-[#D4AF37]/25 overflow-hidden mb-4 shadow-inner">
                    <Trophy3DViewer
                      modelUrl={selectedTrophy.modelUrl}
                      height={310}
                      fallback={
                        <div className="py-12 flex justify-center">
                          <LuxuryAwardSculpture
                            title={selectedTrophy.displayTitle}
                            category={selectedTrophy.category}
                            size="modal"
                          />
                        </div>
                      }
                    />
                  </div>
                ) : (
                  <div className="w-full rounded-xl bg-gradient-to-b from-[#1B150F] via-[#120E0A] to-[#0A0806] border border-[#D4AF37]/25 py-8 mb-4 flex flex-col items-center justify-center relative overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(245,202,92,0.18),transparent_65%)]"
                    />
                    <LuxuryAwardSculpture
                      title={selectedTrophy.displayTitle}
                      category={selectedTrophy.category}
                      size="modal"
                    />
                    <div className="w-36 h-2 rounded-full bg-gradient-to-r from-transparent via-[#B8E3DF]/45 to-transparent mt-2" />
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded bg-[#D4AF37]/15 text-[#F5D67B] border border-[#D4AF37]/35">
                    {selectedTrophy.category === 'CLUB'
                      ? 'รางวัลสโมสร'
                      : selectedTrophy.category === 'INTERNATIONAL'
                        ? 'รางวัลทีมชาติ'
                        : 'รางวัลส่วนตัว'}
                  </span>
                  {selectedTrophy.modelUrl && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded bg-white/5 text-[#E5D3AC] border border-white/15">
                      <Box className="w-3 h-3 text-[#F5D67B]" />
                      3D Interactive
                    </span>
                  )}
                </div>

                <h4 className="text-lg font-extrabold text-[#FDF3D7] mt-2.5 leading-snug">
                  {selectedTrophy.displayTitle}
                </h4>

                {selectedTrophy.displaySub && (
                  <p className="font-stat text-xs text-[#D4AF37] font-bold mt-1">
                    {selectedTrophy.displaySub}
                  </p>
                )}

                {selectedTrophy.detail && (
                  <p className="text-xs text-[#B8A88A] mt-2.5 leading-relaxed max-w-xs">
                    {selectedTrophy.detail}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
