/**
 * Native 24-Attribute System (Football Manager / EA FC Style).
 * All 24 sub-attributes are stored as real trainable values on `player.detailed_attributes`
 * and automatically sync to the 8 parent summary attributes (`player.attributes`) so
 * OVR, market value, transfers, trials, and leaderboard remain 100% consistent.
 */

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export const SUB_ATTRIBUTE_LIST = [
  // ---- PHYSICAL (6) ----
  { key: 'acceleration', parent: 'pace', group: 'PHYSICAL', label: 'Acceleration', thai: 'สปีดต้น' },
  { key: 'sprintSpeed', parent: 'pace', group: 'PHYSICAL', label: 'Sprint Speed', thai: 'ความเร็วสูงสุด' },
  { key: 'agility', parent: 'pace', group: 'PHYSICAL', label: 'Agility', thai: 'ความคล่องตัว' },
  { key: 'strength', parent: 'physical', group: 'PHYSICAL', label: 'Strength', thai: 'ความแข็งแกร่ง' },
  { key: 'stamina', parent: 'physical', group: 'PHYSICAL', label: 'Stamina', thai: 'ความอึด' },
  { key: 'jumping', parent: 'physical', group: 'PHYSICAL', label: 'Jumping', thai: 'พลังกระโดด' },

  // ---- TECHNICAL (12) ----
  { key: 'finishing', parent: 'shooting', group: 'TECHNICAL', label: 'Finishing', thai: 'การจบสกอร์' },
  { key: 'longShots', parent: 'shooting', group: 'TECHNICAL', label: 'Long Shots', thai: 'พลังยิงไกล' },
  { key: 'setPieces', parent: 'shooting', group: 'TECHNICAL', label: 'Set Pieces', thai: 'ฟรีคิก & จุดโทษ' },
  { key: 'shortPassing', parent: 'passing', group: 'TECHNICAL', label: 'Short Passing', thai: 'จ่ายบอลสั้น' },
  { key: 'longPassing', parent: 'passing', group: 'TECHNICAL', label: 'Long Passing', thai: 'วางบอลยาว' },
  { key: 'crossing', parent: 'passing', group: 'TECHNICAL', label: 'Crossing', thai: 'เปิดบอลริมเส้น' },
  { key: 'firstTouch', parent: 'dribbling', group: 'TECHNICAL', label: 'First Touch', thai: 'จับบอลแรก' },
  { key: 'ballControl', parent: 'dribbling', group: 'TECHNICAL', label: 'Ball Control', thai: 'เลี้ยงบอล 1v1' },
  { key: 'skillMoves', parent: 'dribbling', group: 'TECHNICAL', label: 'Flair & Skills', thai: 'สกิลลีลา' },
  { key: 'tackling', parent: 'defending', group: 'TECHNICAL', label: 'Tackling', thai: 'การเข้าสกัด' },
  { key: 'interceptions', parent: 'defending', group: 'TECHNICAL', label: 'Interceptions', thai: 'อ่านทางตัดบอล' },
  { key: 'marking', parent: 'defending', group: 'TECHNICAL', label: 'Marking', thai: 'ประกบตัว & ยืนตำแหน่ง' },

  // ---- MENTAL (6) ----
  { key: 'composure_sub', parent: 'composure', group: 'MENTAL', label: 'Composure', thai: 'ความนิ่งในเกม' },
  { key: 'vision', parent: 'composure', group: 'MENTAL', label: 'Vision', thai: 'วิสัยทัศน์' },
  { key: 'decisions', parent: 'composure', group: 'MENTAL', label: 'Decisions', thai: 'การตัดสินใจ' },
  { key: 'workRate', parent: 'determination', group: 'MENTAL', label: 'Work Rate', thai: 'ความขยันวิ่งไล่' },
  { key: 'determination_sub', parent: 'determination', group: 'MENTAL', label: 'Determination', thai: 'ใจสู้ไม่ยอมแพ้' },
  { key: 'leadership', parent: 'determination', group: 'MENTAL', label: 'Leadership', thai: 'ภาวะผู้นำ' },
];

export const SUB_ATTRIBUTE_KEYS = SUB_ATTRIBUTE_LIST.map((s) => s.key);

export const SUB_ATTRIBUTE_META = Object.fromEntries(
  SUB_ATTRIBUTE_LIST.map((s) => [s.key, s])
);

export const PARENT_TO_SUBS = {
  pace: ['acceleration', 'sprintSpeed', 'agility'],
  physical: ['strength', 'stamina', 'jumping'],
  shooting: ['finishing', 'longShots', 'setPieces'],
  passing: ['shortPassing', 'longPassing', 'crossing'],
  dribbling: ['firstTouch', 'ballControl', 'skillMoves'],
  defending: ['tackling', 'interceptions', 'marking'],
  composure: ['composure_sub', 'vision', 'decisions'],
  determination: ['workRate', 'determination_sub', 'leadership'],
};

export const SUB_GROUPS = [
  {
    id: 'PHYSICAL',
    label: 'ร่างกาย (Physical)',
    tone: 'text-amber-700 bg-amber-50 border-amber-200',
    keys: ['acceleration', 'sprintSpeed', 'agility', 'strength', 'stamina', 'jumping'],
  },
  {
    id: 'TECHNICAL',
    label: 'เทคนิค (Technical)',
    tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    keys: [
      'finishing',
      'longShots',
      'setPieces',
      'shortPassing',
      'longPassing',
      'crossing',
      'firstTouch',
      'ballControl',
      'skillMoves',
      'tackling',
      'interceptions',
      'marking',
    ],
  },
  {
    id: 'MENTAL',
    label: 'จิตใจ (Mental)',
    tone: 'text-violet-700 bg-violet-50 border-violet-200',
    keys: ['composure_sub', 'vision', 'decisions', 'workRate', 'determination_sub', 'leadership'],
  },
];

const POSITION_SUB_OFFSETS = {
  ST: { finishing: 4, longShots: 1, acceleration: 2, sprintSpeed: 2, jumping: 2, composure_sub: 2, tackling: -4 },
  RW: { acceleration: 4, sprintSpeed: 3, agility: 4, crossing: 4, ballControl: 3, skillMoves: 3, tackling: -3 },
  LW: { acceleration: 4, sprintSpeed: 3, agility: 4, finishing: 2, ballControl: 3, skillMoves: 3, tackling: -3 },
  CAM: { vision: 4, shortPassing: 4, firstTouch: 3, longShots: 3, setPieces: 3, decisions: 2 },
  CM: { stamina: 4, shortPassing: 3, longPassing: 3, workRate: 4, interceptions: 2, vision: 2 },
  CDM: { interceptions: 4, tackling: 4, marking: 3, stamina: 3, strength: 3, decisions: 3 },
  CB: { strength: 5, jumping: 4, tackling: 4, marking: 5, interceptions: 3, skillMoves: -5 },
  LB: { stamina: 4, acceleration: 3, crossing: 4, tackling: 3, workRate: 3 },
  RB: { stamina: 4, acceleration: 3, crossing: 4, tackling: 3, workRate: 3 },
  GK: { composure_sub: 4, jumping: 5, decisions: 4, marking: 4, longPassing: 2, finishing: -10 },
};

/**
 * Derives an initial 24-attribute map from 8 core attributes (used for legacy save migration & presets).
 */
export function deriveDetailedFromCore(coreAttrs = {}, position = 'ST') {
  const off = POSITION_SUB_OFFSETS[position] || {};
  const result = {};
  for (const sub of SUB_ATTRIBUTE_LIST) {
    const base = typeof coreAttrs[sub.parent] === 'number' ? coreAttrs[sub.parent] : 50;
    result[sub.key] = clamp(Math.round(base + (off[sub.key] || 0)), 15, 99);
  }
  return result;
}

/**
 * Recomputes the 8 parent summary attributes from the 24 real detailed attributes.
 */
export function syncCoreFromDetailed(detailedAttrs = {}) {
  const core = {};
  for (const [parentKey, subKeys] of Object.entries(PARENT_TO_SUBS)) {
    const sum = subKeys.reduce((acc, k) => acc + (typeof detailedAttrs[k] === 'number' ? detailedAttrs[k] : 50), 0);
    core[parentKey] = clamp(Math.round(sum / subKeys.length), 15, 99);
  }
  return core;
}

/**
 * Ensures a player object has a valid 24-attribute `detailed_attributes` map.
 */
export function ensureDetailedAttributes(player) {
  if (player?.detailed_attributes && typeof player.detailed_attributes.finishing === 'number') {
    const clean = {};
    for (const sub of SUB_ATTRIBUTE_LIST) {
      clean[sub.key] = clamp(
        Math.round(
          typeof player.detailed_attributes[sub.key] === 'number'
            ? player.detailed_attributes[sub.key]
            : player.attributes?.[sub.parent] ?? 50
        ),
        15,
        99
      );
    }
    return clean;
  }
  return deriveDetailedFromCore(player?.attributes || {}, player?.position || 'ST');
}

/**
 * Ensures a player object has a valid 24-attribute XP progress map (0.00 .. <1.00).
 */
export function ensureDetailedStatProgress(player) {
  const existing = player?.detailed_stat_progress || {};
  const legacy = player?.stat_progress || {};
  const out = {};
  for (const sub of SUB_ATTRIBUTE_LIST) {
    const v =
      typeof existing[sub.key] === 'number'
        ? existing[sub.key]
        : typeof legacy[sub.parent] === 'number'
          ? legacy[sub.parent]
          : 0;
    out[sub.key] = Math.max(0, Math.min(0.99, Number(v) || 0));
  }
  return out;
}

/**
 * Returns full 24-attribute UI structure, 6-axis Radar, Star ratings, and Playstyle Archetype
 * directly from the player's real persisted `detailed_attributes`.
 */
export function computeDetailedAttributes(player) {
  const d = ensureDetailedAttributes(player);
  const core = syncCoreFromDetailed(d);
  const pos = player?.position || 'ST';

  const groups = SUB_GROUPS.map((g) => ({
    ...g,
    items: g.keys.map((k) => ({
      ...SUB_ATTRIBUTE_META[k],
      value: d[k],
    })),
  }));

  const skillStars = clamp(Math.round((d.skillMoves - 25) / 14), 1, 5);
  const weakFootStars =
    player?.preferred_foot === 'BOTH'
      ? 5
      : clamp(Math.round(((d.composure_sub + d.shortPassing) * 0.5 - 20) / 16), 2, 4);

  let archetype = { title: 'All-Round Prospect', thai: 'นักเตะสารพัดประโยชน์' };
  if (pos === 'GK') {
    archetype = d.composure_sub >= 70
      ? { title: 'Sweeper Keeper', thai: 'ผู้รักษาประตูสวีปเปอร์' }
      : { title: 'Shot Stopper', thai: 'จอมหนึบปฏิกิริยาไว' };
  } else if (pos === 'CB') {
    archetype = d.longPassing >= 68
      ? { title: 'Ball-Playing Defender', thai: 'เซนเตอร์ออกบอลแม่น' }
      : { title: 'Stopper Wall', thai: 'ปราการเหล็กพันธุ์แกร่ง' };
  } else if (pos === 'LB' || pos === 'RB') {
    archetype = d.acceleration >= 72
      ? { title: 'Attacking Wing-Back', thai: 'วิงแบ็กจอมบุก' }
      : { title: 'Defensive Full-Back', thai: 'แบ็กเกมรับเหนียวแน่น' };
  } else if (pos === 'CDM') {
    archetype = d.vision >= 70
      ? { title: 'Deep-Lying Playmaker', thai: 'มิดฟิลด์ตัวคุมจังหวะ' }
      : { title: 'Ball-Winning Destroyer', thai: 'ห้องเครื่องตัวตัดเกม' };
  } else if (pos === 'CM') {
    archetype = { title: 'Box-to-Box Engine', thai: 'มิดฟิลด์ไดนาโม' };
  } else if (pos === 'CAM') {
    archetype = { title: 'Creative Maestro', thai: 'เพลย์เมกเกอร์จอมสร้างสรรค์' };
  } else if (pos === 'RW' || pos === 'LW') {
    archetype = d.finishing >= d.ballControl
      ? { title: 'Inside Forward', thai: 'ปีกตัดเข้าในจอมถล่มประตู' }
      : { title: 'Inverted Speedster', thai: 'ปีกความเร็วสูงจอมกระชาก' };
  } else if (pos === 'ST') {
    archetype = d.strength >= d.sprintSpeed
      ? { title: 'Complete Target Man', thai: 'กองหน้าตัวเป้าครบเครื่อง' }
      : { title: 'Clinical Poacher', thai: 'เพชฌฆาตจบสกอร์คมกริบ' };
  }

  const radar = [
    { key: 'PAC', label: 'ความเร็ว', value: core.pace },
    { key: 'SHO', label: 'ยิงประตู', value: core.shooting },
    { key: 'PAS', label: 'จ่ายบอล', value: core.passing },
    { key: 'DRI', label: 'เลี้ยงบอล', value: core.dribbling },
    { key: 'DEF', label: 'เกมรับ', value: core.defending },
    { key: 'PHY', label: 'ร่างกาย', value: core.physical },
  ];

  return { detailed: d, core, groups, skillStars, weakFootStars, archetype, radar };
}
