import { useEffect, useState } from 'react';

const HOUSE_IMAGE_SOURCES = {
  YOUTH_DORM: [
    'https://images.unsplash.com/photo-1515263487990-61b07816b324?auto=format&fit=crop&w=1000&q=80',
    '/houses/youth_dorm.jpg',
  ],
  STUDIO_APT: [
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
    '/houses/studio_apt.jpg',
  ],
  TOWNHOUSE: [
    'https://images.unsplash.com/photo-1760104176110-abfb35d749df?auto=format&fit=crop&w=1000&q=80',
    '/houses/townhouse.jpg',
  ],
  MODERN_HOUSE: [
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
    '/houses/modern_house.jpg',
  ],
  CITY_PENTHOUSE: [
    'https://images.unsplash.com/photo-1776363497229-616cc7a541fe?auto=format&fit=crop&w=1000&q=80',
    '/houses/city_penthouse.jpg',
  ],
  POOL_VILLA: [
    'https://images.unsplash.com/photo-1758192838598-a1de4da5dcaf?auto=format&fit=crop&w=1000&q=80',
    '/houses/pool_villa.jpg',
  ],
  SUPERSTAR_MANSION: [
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80',
    '/houses/superstar_mansion.jpg',
  ],
  ROYAL_ESTATE: [
    'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80',
    '/houses/royal_estate.jpg',
  ],
};

/**
 * House Photo & Model Viewer for all 8 Residence Tiers.
 * Displays curated high-resolution Unsplash real-estate photography matched to each price tier,
 * with local asset and architectural SVG fallbacks.
 */
export default function HouseModelVisual({ houseId = 'YOUTH_DORM', mode = 'night', className = '' }) {
  const [sourceIdx, setSourceIdx] = useState(0);
  const sources = HOUSE_IMAGE_SOURCES[houseId] || [];
  const imageUrl = sources[sourceIdx] || null;
  const isNight = mode === 'night';

  useEffect(() => {
    setSourceIdx(0);
  }, [houseId]);

  if (imageUrl) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-slate-900">
        <img
          src={imageUrl}
          alt={`Residence ${houseId}`}
          loading="lazy"
          onError={() => setSourceIdx((i) => i + 1)}
          className={`w-full h-full object-cover transition-all duration-500 select-none ${
            isNight
              ? 'brightness-85 contrast-110 saturate-105'
              : 'brightness-105 contrast-100 saturate-105'
          } ${className}`}
        />
        {isNight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-indigo-950/25"
          />
        )}
      </div>
    );
  }

  const skyTop = isNight ? '#0B132B' : '#38BDF8';
  const skyBot = isNight ? '#1E293B' : '#BAE6FD';
  const grass = isNight ? '#14532D' : '#22C55E';
  const grassDark = isNight ? '#0F3D22' : '#16A34A';
  const winGlow = isNight ? '#FDE68A' : '#E0F2FE';
  const winStroke = isNight ? '#F59E0B' : '#38BDF8';
  const poolFill = isNight ? '#06B6D4' : '#38BDF8';
  const uid = `${houseId}_${mode}`;

  return (
    <svg
      viewBox="0 0 360 200"
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label={`House model ${houseId}`}
    >
      <defs>
        <linearGradient id={`sky_${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <linearGradient id={`ground_${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={grass} />
          <stop offset="100%" stopColor={grassDark} />
        </linearGradient>
        <radialGradient id={`glow_${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky */}
      <rect width="360" height="200" fill={`url(#sky_${uid})`} />

      {/* Celestial bodies */}
      {isNight ? (
        <g>
          <circle cx="305" cy="34" r="14" fill="#FEF3C7" opacity="0.92" />
          <circle cx="311" cy="30" r="12" fill={skyTop} />
          <circle cx="46" cy="28" r="1.3" fill="#FFF" opacity="0.8" />
          <circle cx="88" cy="42" r="1" fill="#FFF" opacity="0.6" />
          <circle cx="145" cy="22" r="1.4" fill="#FFF" opacity="0.75" />
          <circle cx="215" cy="30" r="1.1" fill="#FFF" opacity="0.65" />
          <circle cx="262" cy="18" r="1.3" fill="#FFF" opacity="0.85" />
          <circle cx="336" cy="52" r="1" fill="#FFF" opacity="0.55" />
        </g>
      ) : (
        <g>
          <circle cx="305" cy="36" r="16" fill="#FDE047" />
          <ellipse cx="78" cy="36" rx="22" ry="9" fill="#FFF" opacity="0.75" />
          <ellipse cx="95" cy="34" rx="16" ry="7" fill="#FFF" opacity="0.8" />
          <ellipse cx="220" cy="46" rx="18" ry="7" fill="#FFF" opacity="0.65" />
        </g>
      )}

      {/* Ground Base (except Penthouse which floats on skyline) */}
      {houseId !== 'CITY_PENTHOUSE' && (
        <path d="M0 148 L360 148 L360 200 L0 200 Z" fill={`url(#ground_${uid})`} />
      )}

      {/* ==================== 1. YOUTH DORM ==================== */}
      {houseId === 'YOUTH_DORM' && (
        <g>
          {/* Sidewalk */}
          <rect x="0" y="168" width="360" height="32" fill={isNight ? '#334155' : '#CBD5E1'} />
          {/* Main Brick Dormitory */}
          <rect x="92" y="76" width="176" height="84" rx="3" fill={isNight ? '#7C2D12' : '#B45309'} />
          <polygon points="84,78 180,44 276,78" fill={isNight ? '#334155' : '#475569'} />
          {/* Dorm Windows (2 rows x 4) */}
          {[108, 146, 184, 222].map((x) => (
            <g key={x}>
              <rect x={x} y="90" width="22" height="20" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
              <line x1={x + 11} y1="90" x2={x + 11} y2="110" stroke="#64748B" strokeWidth="1" />
            </g>
          ))}
          {[108, 146, 222].map((x) => (
            <rect key={x} x={x} y="122" width="22" height="20" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
          ))}
          {/* Entrance Door */}
          <rect x="184" y="122" width="22" height="38" rx="2" fill="#1E293B" />
          <rect x="178" y="117" width="34" height="5" rx="1" fill="#94A3B8" />
          {/* Academy Sign */}
          <rect x="150" y="66" width="60" height="10" rx="2" fill="#059669" />
          <text x="180" y="73.5" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#FFF">ACADEMY</text>
          {/* Trees & Football */}
          <circle cx="56" cy="134" r="16" fill={isNight ? '#15803D' : '#16A34A'} />
          <rect x="53" y="146" width="6" height="14" fill="#78350F" />
          <circle cx="304" cy="136" r="14" fill={isNight ? '#15803D' : '#16A34A'} />
          <rect x="301" y="146" width="6" height="14" fill="#78350F" />
          <circle cx="132" cy="162" r="4" fill="#FFF" stroke="#0F172A" strokeWidth="1" />
        </g>
      )}

      {/* ==================== 2. STUDIO APARTMENT ==================== */}
      {houseId === 'STUDIO_APT' && (
        <g>
          <rect x="0" y="168" width="360" height="32" fill={isNight ? '#1E293B' : '#94A3B8'} />
          {/* Adjacent city silhouettes */}
          <rect x="26" y="88" width="54" height="80" fill={isNight ? '#1E293B' : '#CBD5E1'} opacity="0.7" />
          <rect x="282" y="96" width="52" height="72" fill={isNight ? '#1E293B' : '#CBD5E1'} opacity="0.7" />
          {/* Main Studio Building */}
          <rect x="108" y="54" width="144" height="114" rx="4" fill={isNight ? '#334155' : '#F1F5F9'} stroke={isNight ? '#475569' : '#CBD5E1'} strokeWidth="2" />
          {/* Accent Stripe */}
          <rect x="108" y="54" width="144" height="12" rx="3" fill="#0EA5E9" />
          {/* Floor 2: Your Highlighted Studio with Balcony */}
          <rect x="122" y="76" width="68" height="34" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="2" />
          <rect x="116" y="102" width="80" height="10" rx="1" fill="#0F172A" opacity="0.75" />
          {/* Potted plant on balcony */}
          <circle cx="126" cy="99" r="4" fill="#10B981" />
          {/* Side Window */}
          <rect x="206" y="78" width="32" height="28" rx="2" fill={isNight ? '#1E293B' : '#CBD5E1'} />
          {/* Ground Floor Lobby & Glass */}
          <rect x="122" y="126" width="44" height="42" rx="2" fill="#0F172A" />
          <rect x="126" y="130" width="36" height="38" fill={winGlow} opacity="0.6" />
          <rect x="180" y="128" width="58" height="26" rx="2" fill={winGlow} opacity="0.45" />
          {/* Street Lamp */}
          <rect x="84" y="114" width="3" height="54" fill="#64748B" />
          <circle cx="85.5" cy="112" r="5" fill={isNight ? '#FDE047' : '#E2E8F0'} />
        </g>
      )}

      {/* ==================== 3. SUBURBAN TOWNHOUSE ==================== */}
      {houseId === 'TOWNHOUSE' && (
        <g>
          {/* Driveway */}
          <polygon points="105,160 165,160 155,200 85,200" fill={isNight ? '#334155' : '#CBD5E1'} />
          {/* Main Structure */}
          <rect x="96" y="82" width="168" height="78" fill={isNight ? '#475569' : '#F8FAFC'} />
          {/* Gabled Roof */}
          <polygon points="84,84 180,38 276,84" fill={isNight ? '#1E293B' : '#DC2626'} />
          <polygon points="180,38 276,84 260,84 180,46" fill={isNight ? '#0F172A' : '#B91C1C'} />
          {/* Garage */}
          <rect x="108" y="118" width="52" height="42" rx="2" fill={isNight ? '#334155' : '#E2E8F0'} stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="108" y1="130" x2="160" y2="130" stroke="#94A3B8" strokeWidth="1" />
          <line x1="108" y1="142" x2="160" y2="142" stroke="#94A3B8" strokeWidth="1" />
          {/* Front Door & Porch */}
          <rect x="176" y="122" width="22" height="38" rx="2" fill="#92400E" />
          <circle cx="194" cy="142" r="1.8" fill="#FBBF24" />
          {/* Windows */}
          <rect x="114" y="90" width="36" height="20" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
          <rect x="168" y="90" width="36" height="20" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
          <rect x="216" y="90" width="34" height="20" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
          <rect x="216" y="122" width="34" height="24" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
          {/* Hedges & Tree */}
          <ellipse cx="232" cy="158" rx="24" ry="8" fill="#15803D" />
          <circle cx="62" cy="126" r="20" fill={isNight ? '#166534' : '#16A34A'} />
          <rect x="59" y="142" width="6" height="18" fill="#78350F" />
        </g>
      )}

      {/* ==================== 4. MODERN DETACHED HOUSE ==================== */}
      {houseId === 'MODERN_HOUSE' && (
        <g>
          {/* Stone Pathway */}
          <polygon points="168,160 202,160 218,200 152,200" fill={isNight ? '#334155' : '#CBD5E1'} />
          {/* Lower Wing */}
          <rect x="74" y="106" width="212" height="54" rx="2" fill={isNight ? '#1E293B' : '#F1F5F9'} />
          {/* Cantilevered Upper Box */}
          <rect x="116" y="60" width="154" height="48" rx="2" fill={isNight ? '#334155' : '#FFFFFF'} stroke={isNight ? '#475569' : '#E2E8F0'} strokeWidth="2" />
          {/* Warm Cedar Wood Accent Wall */}
          <rect x="116" y="60" width="44" height="48" fill="#B45309" />
          {/* Sleek Flat Roof Overhangs */}
          <rect x="108" y="55" width="170" height="7" rx="2" fill="#0F172A" />
          <rect x="68" y="103" width="224" height="5" rx="1" fill="#0F172A" />
          {/* Panoramic Glass Windows */}
          <rect x="168" y="68" width="90" height="32" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="2" />
          <line x1="213" y1="68" x2="213" y2="100" stroke="#0F172A" strokeWidth="2" />
          <rect x="172" y="114" width="96" height="46" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="2" />
          <line x1="220" y1="114" x2="220" y2="160" stroke="#0F172A" strokeWidth="2" />
          {/* Modern Carport */}
          <rect x="82" y="116" width="76" height="44" rx="2" fill="#0F172A" opacity="0.8" />
          {/* Parked Car Silhouette */}
          <rect x="92" y="140" width="54" height="14" rx="5" fill="#10B981" />
          <path d="M102 140 L110 131 L132 131 L140 140 Z" fill="#059669" />
          <circle cx="104" cy="154" r="5" fill="#0F172A" />
          <circle cx="136" cy="154" r="5" fill="#0F172A" />
          {/* Landscaping */}
          <circle cx="308" cy="134" r="18" fill={isNight ? '#15803D' : '#16A34A'} />
          <rect x="305" y="148" width="6" height="14" fill="#78350F" />
        </g>
      )}

      {/* ==================== 5. SKYLINE PENTHOUSE ==================== */}
      {houseId === 'CITY_PENTHOUSE' && (
        <g>
          {/* Distant City Skyline */}
          <rect x="0" y="115" width="44" height="85" fill={isNight ? '#0F172A' : '#94A3B8'} opacity="0.7" />
          <rect x="48" y="96" width="38" height="104" fill={isNight ? '#1E293B' : '#CBD5E1'} opacity="0.65" />
          <rect x="278" y="102" width="42" height="98" fill={isNight ? '#1E293B' : '#CBD5E1'} opacity="0.65" />
          <rect x="322" y="122" width="38" height="78" fill={isNight ? '#0F172A' : '#94A3B8'} opacity="0.7" />
          {/* Main Luxury Tower */}
          <rect x="76" y="54" width="208" height="146" fill={isNight ? '#1E293B' : '#334155'} />
          {/* Rooftop Penthouse Glass Suite */}
          <rect x="92" y="64" width="176" height="52" rx="3" fill={winGlow} stroke={winStroke} strokeWidth="2.5" />
          {/* Steel Mullions */}
          {[136, 180, 224].map((x) => (
            <line key={x} x1={x} y1="64" x2={x} y2="116" stroke="#0F172A" strokeWidth="2.5" />
          ))}
          {/* Sleek Roof Slab + Glowing Strip */}
          <rect x="82" y="54" width="196" height="10" rx="2" fill="#0F172A" />
          <rect x="86" y="62" width="188" height="2" fill="#38BDF8" />
          {/* Sky Terrace + Infinity Plunge Pool */}
          <rect x="70" y="116" width="220" height="14" rx="2" fill="#CBD5E1" />
          <rect x="196" y="118" width="84" height="10" rx="2" fill={poolFill} />
          {/* Lower Tower Glass Grid */}
          {[140, 166].map((y) => (
            <g key={y}>
              {[94, 138, 182, 226].map((x) => (
                <rect key={x} x={x} y={y} width="34" height="18" rx="2" fill={isNight ? '#38BDF8' : '#BAE6FD'} opacity="0.45" />
              ))}
            </g>
          ))}
          {isNight && <ellipse cx="180" cy="92" rx="90" ry="30" fill={`url(#glow_${uid})`} />}
        </g>
      )}

      {/* ==================== 6. PRIVATE POOL VILLA ==================== */}
      {houseId === 'POOL_VILLA' && (
        <g>
          {/* Wooden Pool Deck */}
          <polygon points="48,150 312,150 330,196 30,196" fill={isNight ? '#78350F' : '#D97706'} opacity="0.85" />
          {/* Shimmering Turquoise Swimming Pool */}
          <polygon points="88,158 272,158 286,188 74,188" fill={poolFill} stroke="#E0F2FE" strokeWidth="2.5" />
          <line x1="115" y1="168" x2="175" y2="168" stroke="#FFF" strokeWidth="1.5" opacity="0.55" />
          <line x1="200" y1="176" x2="255" y2="176" stroke="#FFF" strokeWidth="1.5" opacity="0.55" />
          {/* White Resort Villa */}
          <rect x="64" y="88" width="232" height="62" rx="3" fill={isNight ? '#E2E8F0' : '#FFFFFF'} />
          <rect x="104" y="54" width="152" height="36" rx="2" fill={isNight ? '#CBD5E1' : '#F8FAFC'} />
          {/* Overhangs */}
          <rect x="96" y="50" width="168" height="6" rx="2" fill="#0F172A" />
          <rect x="58" y="86" width="244" height="5" rx="1" fill="#0F172A" />
          {/* Large Glass Doors Reflecting Pool */}
          <rect x="116" y="62" width="128" height="24" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
          <rect x="80" y="98" width="90" height="52" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="2" />
          <rect x="190" y="98" width="90" height="52" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="2" />
          {/* Palm Trees */}
          <g>
            <path d="M40 154 Q34 115 44 88" stroke="#78350F" strokeWidth="5" fill="none" />
            <path d="M44 88 Q20 82 14 98" stroke="#16A34A" strokeWidth="4" fill="none" />
            <path d="M44 88 Q64 78 72 94" stroke="#16A34A" strokeWidth="4" fill="none" />
            <path d="M44 88 Q36 68 56 72" stroke="#22C55E" strokeWidth="4" fill="none" />
          </g>
          <g>
            <path d="M320 154 Q326 115 316 88" stroke="#78350F" strokeWidth="5" fill="none" />
            <path d="M316 88 Q292 80 288 96" stroke="#16A34A" strokeWidth="4" fill="none" />
            <path d="M316 88 Q338 82 346 98" stroke="#16A34A" strokeWidth="4" fill="none" />
          </g>
        </g>
      )}

      {/* ==================== 7. SUPERSTAR MANSION ==================== */}
      {houseId === 'SUPERSTAR_MANSION' && (
        <g>
          {/* Circular Estate Driveway & Fountain */}
          <ellipse cx="180" cy="178" rx="124" ry="20" fill={isNight ? '#334155' : '#CBD5E1'} />
          <ellipse cx="180" cy="178" rx="44" ry="9" fill={poolFill} stroke="#E2E8F0" strokeWidth="2" />
          <path d="M180 176 L180 162 M180 164 Q170 168 168 176 M180 164 Q190 168 192 176" stroke="#E0F2FE" strokeWidth="1.5" fill="none" />
          {/* Left & Right Grand Wings */}
          <rect x="44" y="92" width="84" height="62" fill={isNight ? '#CBD5E1' : '#F8FAFC'} />
          <rect x="232" y="92" width="84" height="62" fill={isNight ? '#CBD5E1' : '#F8FAFC'} />
          <polygon points="38,94 86,68 132,94" fill={isNight ? '#1E293B' : '#334155'} />
          <polygon points="228,94 274,68 322,94" fill={isNight ? '#1E293B' : '#334155'} />
          {/* Central Double-Height Mansion Block */}
          <rect x="122" y="66" width="116" height="88" fill={isNight ? '#E2E8F0' : '#FFFFFF'} />
          <polygon points="114,68 180,36 246,68" fill={isNight ? '#0F172A' : '#1E293B'} />
          {/* Grand Columns */}
          {[136, 158, 202, 224].map((x) => (
            <rect key={x} x={x} y="74" width="6" height="80" fill="#94A3B8" />
          ))}
          {/* Arched Grand Entrance */}
          <path d="M168 154 L168 118 A12 12 0 0 1 192 118 L192 154 Z" fill={winGlow} stroke="#B45309" strokeWidth="2" />
          {/* Glowing Mansion Windows */}
          {[56, 86, 244, 274].map((x) => (
            <g key={x}>
              <rect x={x} y="102" width="18" height="18" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
              <rect x={x} y="128" width="18" height="18" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
            </g>
          ))}
          <rect x="168" y="80" width="24" height="20" rx="2" fill={winGlow} stroke={winStroke} strokeWidth="1.5" />
          {/* Cypress Trees */}
          {[26, 334].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="126" rx="9" ry="26" fill={isNight ? '#14532D' : '#15803D'} />
              <rect x={x - 2} y="148" width="4" height="8" fill="#78350F" />
            </g>
          ))}
        </g>
      )}

      {/* ==================== 8. ROYAL MEGA FOOTBALL ESTATE ==================== */}
      {houseId === 'ROYAL_ESTATE' && (
        <g>
          {/* Private Floodlit Mini Football Pitch on Left Lawn */}
          <polygon points="14,154 134,154 124,194 4,194" fill="#16A34A" stroke="#FFF" strokeWidth="1.5" />
          <line x1="69" y1="154" x2="64" y2="194" stroke="#FFF" strokeWidth="1.2" />
          <circle cx="67" cy="174" r="9" fill="none" stroke="#FFF" strokeWidth="1.2" />
          {/* Pitch Floodlights */}
          <line x1="20" y1="154" x2="20" y2="122" stroke="#94A3B8" strokeWidth="2" />
          <rect x="14" y="118" width="12" height="5" rx="1" fill="#FEF08A" />
          <line x1="126" y1="154" x2="126" y2="122" stroke="#94A3B8" strokeWidth="2" />
          <rect x="120" y="118" width="12" height="5" rx="1" fill="#FEF08A" />

          {/* Infinity Pool Center */}
          <polygon points="142,158 256,158 264,188 134,188" fill={poolFill} stroke="#FEF08A" strokeWidth="2" />

          {/* Private Helipad on Right */}
          <ellipse cx="312" cy="174" rx="34" ry="14" fill="#334155" stroke="#FBBF24" strokeWidth="2" />
          <text x="312" y="179" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#FBBF24">H</text>

          {/* Architectural Glass Palace */}
          <rect x="78" y="84" width="204" height="66" rx="3" fill={isNight ? '#F1F5F9' : '#FFFFFF'} />
          <rect x="118" y="52" width="124" height="34" rx="2" fill={isNight ? '#E2E8F0' : '#F8FAFC'} />
          {/* Golden Crown Roof Accent */}
          <path d="M144 52 Q180 28 216 52 Z" fill="#F59E0B" />
          <rect x="110" y="50" width="140" height="5" rx="2" fill="#0F172A" />
          <rect x="70" y="82" width="220" height="5" rx="2" fill="#0F172A" />
          {/* Panoramic Glowing Palace Glass */}
          <rect x="130" y="60" width="100" height="22" rx="2" fill={winGlow} stroke="#F59E0B" strokeWidth="1.5" />
          <rect x="92" y="96" width="176" height="54" rx="2" fill={winGlow} stroke="#F59E0B" strokeWidth="2" />
          {[136, 180, 224].map((x) => (
            <line key={x} x1={x} y1="96" x2={x} y2="150" stroke="#0F172A" strokeWidth="2" />
          ))}
          {isNight && <ellipse cx="180" cy="110" rx="110" ry="38" fill={`url(#glow_${uid})`} />}
        </g>
      )}
    </svg>
  );
}

