import { useMemo } from 'react';

export const SKIN_TONES = [
  { id: 'LIGHT', label: 'ขาวอมชมพู', base: '#F8D5C2', shadow: '#E2B49C' },
  { id: 'FAIR', label: 'ขาวเหลือง', base: '#F1C6A4', shadow: '#D8A37E' },
  { id: 'TAN', label: 'ผิวสองสี', base: '#D9A077', shadow: '#BC8057' },
  { id: 'OLIVE', label: 'แทนเข้ม', base: '#B97B52', shadow: '#995E38' },
  { id: 'BROWN', label: 'น้ำตาลเข้ม', base: '#8D5534', shadow: '#6E3E21' },
  { id: 'DEEP', label: 'เข้มลึก', base: '#5C3420', shadow: '#422212' },
];

export const HAIR_STYLES = [
  { id: 'SHORT_FADE', label: 'เฟดสั้น' },
  { id: 'SPIKY', label: 'ตั้งเท่' },
  { id: 'SIDE_PART', label: 'ปัดข้าง' },
  { id: 'CURLY', label: 'หยิกฟู' },
  { id: 'BUZZ', label: 'สกินเฮด' },
  { id: 'MAN_BUN', label: 'มัดจุก' },
  { id: 'DREADS', label: 'เดรดล็อก' },
  { id: 'LONG', label: 'ผมยาว' },
];

export const HAIR_COLORS = [
  { id: 'BLACK', label: 'ดำ', hex: '#18181B' },
  { id: 'DARK_BROWN', label: 'น้ำตาลเข้ม', hex: '#3B2417' },
  { id: 'CHESTNUT', label: 'น้ำตาลอ่อน', hex: '#7C4A22' },
  { id: 'BLONDE', label: 'บลอนด์ทอง', hex: '#EAB308' },
  { id: 'GINGER', label: 'ส้มทองแดง', hex: '#B45309' },
  { id: 'SILVER', label: 'เทาเงิน', hex: '#CBD5E1' },
  { id: 'RED', label: 'แดง', hex: '#DC2626' },
];

export const FACIAL_HAIR = [
  { id: 'NONE', label: 'เกลี้ยงเกลา' },
  { id: 'STUBBLE', label: 'เคราบาง' },
  { id: 'GOATEE', label: 'เคราแพะ' },
  { id: 'SHORT_BEARD', label: 'เคราสั้น' },
  { id: 'FULL_BEARD', label: 'เคราเต็ม' },
];

export const EXPRESSIONS = [
  { id: 'CONFIDENT', label: 'มั่นใจ' },
  { id: 'FOCUSED', label: 'มุ่งมั่น' },
  { id: 'CALM', label: 'สุขุม' },
  { id: 'FIERCE', label: 'ดุดัน' },
];

export const ACCESSORIES = [
  { id: 'NONE', label: 'ไม่มี' },
  { id: 'HEADBAND', label: 'ผ้าคาดหัว' },
  { id: 'EAR_STUD', label: 'ต่างหูเพชร' },
  { id: 'BANDAGE', label: 'พลาสเตอร์แก้ม' },
];

export const DEFAULT_AVATAR = {
  skin: 'FAIR',
  hairStyle: 'SHORT_FADE',
  hairColor: 'BLACK',
  facialHair: 'NONE',
  expression: 'CONFIDENT',
  accessory: 'NONE',
};

export function generateRandomAvatar() {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
  return {
    skin: pick(SKIN_TONES),
    hairStyle: pick(HAIR_STYLES),
    hairColor: pick(HAIR_COLORS.slice(0, 5)),
    facialHair: Math.random() < 0.65 ? 'NONE' : pick(FACIAL_HAIR),
    expression: pick(EXPRESSIONS),
    accessory: Math.random() < 0.72 ? 'NONE' : pick(ACCESSORIES),
  };
}

export function getFallbackAvatar(seedStr = 'player') {
  let hash = 0;
  const str = String(seedStr || 'player');
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return {
    skin: SKIN_TONES[hash % SKIN_TONES.length].id,
    hairStyle: HAIR_STYLES[(hash >>> 3) % HAIR_STYLES.length].id,
    hairColor: HAIR_COLORS[(hash >>> 6) % 4].id,
    facialHair: 'NONE',
    expression: EXPRESSIONS[(hash >>> 9) % EXPRESSIONS.length].id,
    accessory: 'NONE',
  };
}

/**
 * Crisp Athletic Footballer Portrait SVG Component.
 * Automatically adapts jersey colors to the player's current club!
 */
export default function PlayerAvatar({
  avatar,
  seedName = 'Player',
  club = null,
  size = 64,
  className = '',
  rounded = 'rounded-2xl',
}) {
  const cfg = useMemo(
    () => ({
      ...getFallbackAvatar(seedName),
      ...(avatar || {}),
    }),
    [avatar, seedName]
  );

  const skin = SKIN_TONES.find((s) => s.id === cfg.skin) || SKIN_TONES[1];
  const hairCol = (HAIR_COLORS.find((h) => h.id === cfg.hairColor) || HAIR_COLORS[0]).hex;
  const jerseyPrimary = club?.primary_color || '#059669';
  const jerseySecondary = club?.secondary_color || '#F8FAFC';

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden select-none bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border border-white/15 shadow-inner ${rounded} ${className}`}
    >
      {/* Subtle Stadium Spotlight Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(16,185,129,0.22), transparent 65%)',
        }}
      />

      <svg
        viewBox="0 0 120 120"
        className="relative z-10 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Back Hair Layer (for LONG / MAN_BUN / DREADS) */}
        {cfg.hairStyle === 'LONG' && (
          <path
            d="M30 48 C27 72 30 90 36 96 L84 96 C90 90 93 72 90 48 C88 26 75 18 60 18 C45 18 32 26 30 48 Z"
            fill={hairCol}
          />
        )}
        {cfg.hairStyle === 'MAN_BUN' && (
          <circle cx="60" cy="18" r="10" fill={hairCol} />
        )}
        {cfg.hairStyle === 'DREADS' && (
          <g fill={hairCol}>
            <rect x="29" y="42" width="7" height="44" rx="3.5" />
            <rect x="35" y="46" width="7" height="44" rx="3.5" />
            <rect x="78" y="46" width="7" height="44" rx="3.5" />
            <rect x="84" y="42" width="7" height="44" rx="3.5" />
          </g>
        )}

        {/* Shoulders & Football Kit Jersey */}
        <path
          d="M16 122 C18 98 32 88 48 86 L72 86 C88 88 102 98 104 122 Z"
          fill={jerseyPrimary}
        />
        {/* Subtle Jersey Center Stripe / Trim */}
        <path d="M46 88 L50 122 H70 L74 88 Z" fill={jerseySecondary} opacity="0.18" />
        {/* V-Neck Collar */}
        <path
          d="M46 86 L60 100 L74 86 L69 85 L60 94 L51 85 Z"
          fill={jerseySecondary}
        />
        {/* Tiny Club Crest Dot on Chest */}
        <circle cx="77" cy="105" r="4" fill={jerseySecondary} opacity="0.9" />

        {/* Neck */}
        <path d="M51 74 H69 V90 C69 94 51 94 51 90 Z" fill={skin.shadow} />
        <rect x="53" y="74" width="14" height="12" fill={skin.base} opacity="0.65" />

        {/* Ears */}
        <ellipse cx="34" cy="57" rx="4.5" ry="7" fill={skin.shadow} />
        <ellipse cx="86" cy="57" rx="4.5" ry="7" fill={skin.shadow} />

        {/* Accessory: Diamond Ear Stud */}
        {cfg.accessory === 'EAR_STUD' && (
          <circle cx="33.5" cy="62" r="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.6" />
        )}

        {/* Head / Jawline */}
        <path
          d="M36 46 C36 28 46 22 60 22 C74 22 84 28 84 46 C84 64 76 79 60 82 C44 79 36 64 36 46 Z"
          fill={skin.base}
        />
        {/* Subtle Jaw Shadow */}
        <path
          d="M38 60 C41 73 49 80 60 82 C71 80 79 73 82 60 C77 71 69 76 60 77 C51 76 43 71 38 60 Z"
          fill={skin.shadow}
          opacity="0.45"
        />

        {/* Nose */}
        <path
          d="M60 51 L58 61 Q60 63 62.5 61"
          fill="none"
          stroke={skin.shadow}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Eyebrows & Eyes based on Expression */}
        {cfg.expression === 'FIERCE' ? (
          <>
            <path d="M43 45 L54 48.5" stroke={hairCol} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M77 45 L66 48.5" stroke={hairCol} strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : cfg.expression === 'FOCUSED' ? (
          <>
            <path d="M43 46.5 L54 47.5" stroke={hairCol} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M77 46.5 L66 47.5" stroke={hairCol} strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M43 46 Q49 43.5 54 46" fill="none" stroke={hairCol} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M66 46 Q71 43.5 77 46" fill="none" stroke={hairCol} strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        <ellipse cx="49" cy="53" rx="3.4" ry="2.7" fill="#FFFFFF" />
        <ellipse cx="71" cy="53" rx="3.4" ry="2.7" fill="#FFFFFF" />
        <circle cx="49.5" cy="53" r="1.9" fill="#1E293B" />
        <circle cx="71.5" cy="53" r="1.9" fill="#1E293B" />
        <circle cx="50.2" cy="52.2" r="0.6" fill="#FFFFFF" />
        <circle cx="72.2" cy="52.2" r="0.6" fill="#FFFFFF" />

        {/* Facial Hair Layer */}
        {cfg.facialHair === 'STUBBLE' && (
          <path
            d="M41 63 C43 74 51 80 60 81.5 C69 80 77 74 79 63 C75 72 68 75 60 75 C52 75 45 72 41 63 Z"
            fill={hairCol}
            opacity="0.28"
          />
        )}
        {cfg.facialHair === 'GOATEE' && (
          <path
            d="M52 68 Q60 66 68 68 C68 76 64 81 60 81.5 C56 81 52 76 52 68 Z"
            fill={hairCol}
            opacity="0.82"
          />
        )}
        {cfg.facialHair === 'SHORT_BEARD' && (
          <path
            d="M39 60 C40 74 49 82 60 83 C71 82 80 74 81 60 C77 69 70 74 60 74 C50 74 43 69 39 60 Z"
            fill={hairCol}
            opacity="0.78"
          />
        )}
        {cfg.facialHair === 'FULL_BEARD' && (
          <path
            d="M37 57 C37 74 47 85 60 86 C73 85 83 74 83 57 C78 66 71 71 60 71 C49 71 42 66 37 57 Z"
            fill={hairCol}
            opacity="0.92"
          />
        )}

        {/* Mouth */}
        {cfg.expression === 'CONFIDENT' ? (
          <path d="M53 69 Q60 74 68 68.5" fill="none" stroke="#7C3F2C" strokeWidth="2.1" strokeLinecap="round" />
        ) : cfg.expression === 'FIERCE' ? (
          <path d="M53 70.5 Q60 68.5 67 70.5" fill="none" stroke="#7C3F2C" strokeWidth="2.1" strokeLinecap="round" />
        ) : (
          <path d="M54 70 Q60 71.8 66 70" fill="none" stroke="#7C3F2C" strokeWidth="2" strokeLinecap="round" />
        )}

        {/* Accessory: Cheek Bandage */}
        {cfg.accessory === 'BANDAGE' && (
          <g transform="rotate(-12 72 62)">
            <rect x="66" y="60" width="12" height="4.5" rx="1.5" fill="#FDE68A" stroke="#D97706" strokeWidth="0.6" />
            <rect x="70" y="60.5" width="4" height="3.5" fill="#FEF3C7" />
          </g>
        )}

        {/* Front Hair Styles */}
        {cfg.hairStyle === 'SHORT_FADE' && (
          <path
            d="M35 46 C35 28 45 19 60 19 C75 19 85 28 85 46 C82 37 74 33 60 33 C46 33 38 37 35 46 Z"
            fill={hairCol}
          />
        )}
        {cfg.hairStyle === 'BUZZ' && (
          <path
            d="M36 44 C37 28 47 21 60 21 C73 21 83 28 84 44 C80 35 72 32 60 32 C48 32 40 35 36 44 Z"
            fill={hairCol}
            opacity="0.88"
          />
        )}
        {cfg.hairStyle === 'SPIKY' && (
          <path
            d="M35 45 L34 31 L43 26 L47 16 L56 23 L63 14 L70 23 L79 18 L82 29 L86 35 L84 46 C79 36 71 33 60 33 C49 33 41 36 35 45 Z"
            fill={hairCol}
          />
        )}
        {cfg.hairStyle === 'SIDE_PART' && (
          <path
            d="M34 48 C33 27 45 17 62 18 C77 19 86 27 85 47 C81 36 74 33 64 33 C52 33 44 38 34 48 Z"
            fill={hairCol}
          />
        )}
        {cfg.hairStyle === 'CURLY' && (
          <g fill={hairCol}>
            <circle cx="42" cy="31" r="10" />
            <circle cx="53" cy="24" r="11" />
            <circle cx="67" cy="24" r="11" />
            <circle cx="78" cy="31" r="10" />
            <circle cx="37" cy="40" r="7" />
            <circle cx="83" cy="40" r="7" />
          </g>
        )}
        {cfg.hairStyle === 'MAN_BUN' && (
          <path
            d="M35 46 C36 27 46 20 60 20 C74 20 84 27 85 46 C80 35 72 32 60 32 C48 32 40 35 35 46 Z"
            fill={hairCol}
          />
        )}
        {cfg.hairStyle === 'DREADS' && (
          <path
            d="M34 44 C35 25 46 18 60 18 C74 18 85 25 86 44 C80 34 72 31 60 31 C48 31 40 34 34 44 Z"
            fill={hairCol}
          />
        )}
        {cfg.hairStyle === 'LONG' && (
          <path
            d="M33 48 C34 26 45 18 60 18 C75 18 86 26 87 48 C81 35 73 32 60 32 C47 32 39 35 33 48 Z"
            fill={hairCol}
          />
        )}

        {/* Accessory: Athletic Headband */}
        {cfg.accessory === 'HEADBAND' && (
          <path
            d="M35 36 Q60 31 85 36 L85 41 Q60 36 35 41 Z"
            fill={jerseySecondary}
            stroke={jerseyPrimary}
            strokeWidth="0.9"
          />
        )}
      </svg>
    </div>
  );
}
