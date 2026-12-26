/**
 * Pure functions for Weekly Training, Age Growth & Decline Curve (15–38),
 * Decimal Stat XP Progression, Load Management, Academic Rules, and 3-Tier Injury System.
 */

import { ATTRIBUTE_META } from '../data/mockDatabase.js';
import { clamp } from './playerEngine.js';
import { getLifestyleBonuses } from './lifestyleEngine.js';
import { getDifficultyConfig } from './difficultyEngine.js';
import {
  PARENT_TO_SUBS,
  SUB_ATTRIBUTE_META,
  ensureDetailedAttributes,
  ensureDetailedStatProgress,
  syncCoreFromDetailed,
} from './detailedAttributes.js';

export const BASE_TRAINING_GAIN = 0.25;

/**
 * 8 Authentic Football Training Drills (FM / EA FC Style)
 * Every single one of the 24 detailed sub-attributes is covered cleanly (8 × 3 = 24).
 */
export const TRAINING_DRILLS = [
  {
    id: 'FINISHING',
    name: 'ซ้อมจบสกอร์',
    enName: 'Finishing Drill',
    category: 'ATTACK',
    categoryLabel: 'เกมรุก',
    accent: 'rose',
    recommendedPositions: ['ST', 'LW', 'RW', 'CAM'],
    targets: [
      { key: 'finishing', weight: 0.48 },
      { key: 'longShots', weight: 0.28 },
      { key: 'composure_sub', weight: 0.24 },
    ],
  },
  {
    id: 'SPRINT',
    name: 'สปีด & ระเบิดพลัง',
    enName: 'Sprint & Agility',
    category: 'PHYSICAL',
    categoryLabel: 'ความเร็ว',
    accent: 'amber',
    recommendedPositions: ['ST', 'LW', 'RW', 'LB', 'RB'],
    targets: [
      { key: 'acceleration', weight: 0.38 },
      { key: 'sprintSpeed', weight: 0.34 },
      { key: 'agility', weight: 0.28 },
    ],
  },
  {
    id: 'RONDO',
    name: 'ลิงชิงบอล & เพลย์เมกเกอร์',
    enName: 'Rondo & Vision',
    category: 'PLAYMAKING',
    categoryLabel: 'สร้างสรรค์',
    accent: 'emerald',
    recommendedPositions: ['CM', 'CAM', 'CDM', 'LW', 'RW'],
    targets: [
      { key: 'shortPassing', weight: 0.38 },
      { key: 'vision', weight: 0.34 },
      { key: 'decisions', weight: 0.28 },
    ],
  },
  {
    id: 'DRIBBLING',
    name: 'ดวล 1v1 & คุมบอล',
    enName: '1v1 Dribbling',
    category: 'TECHNICAL',
    categoryLabel: 'เทคนิค 1v1',
    accent: 'teal',
    recommendedPositions: ['LW', 'RW', 'CAM', 'ST'],
    targets: [
      { key: 'ballControl', weight: 0.38 },
      { key: 'firstTouch', weight: 0.34 },
      { key: 'skillMoves', weight: 0.28 },
    ],
  },
  {
    id: 'CROSSING',
    name: 'เปิดบอล & ลูกนิ่ง',
    enName: 'Wing & Set Pieces',
    category: 'DELIVERY',
    categoryLabel: 'เปิดบอล/ลูกนิ่ง',
    accent: 'sky',
    recommendedPositions: ['LW', 'RW', 'LB', 'RB', 'CM', 'CAM'],
    targets: [
      { key: 'crossing', weight: 0.38 },
      { key: 'longPassing', weight: 0.34 },
      { key: 'setPieces', weight: 0.28 },
    ],
  },
  {
    id: 'DEFENDING',
    name: 'เกมรับ & อ่านเกม',
    enName: 'Defensive Shape',
    category: 'DEFENSE',
    categoryLabel: 'เกมรับ',
    accent: 'indigo',
    recommendedPositions: ['CB', 'CDM', 'LB', 'RB', 'GK'],
    targets: [
      { key: 'tackling', weight: 0.36 },
      { key: 'interceptions', weight: 0.34 },
      { key: 'marking', weight: 0.30 },
    ],
  },
  {
    id: 'GYM',
    name: 'เวท & ความอึด',
    enName: 'Gym & Conditioning',
    category: 'PHYSICAL',
    categoryLabel: 'ร่างกาย',
    accent: 'orange',
    recommendedPositions: ['CB', 'CDM', 'CM', 'ST', 'GK'],
    targets: [
      { key: 'stamina', weight: 0.38 },
      { key: 'strength', weight: 0.34 },
      { key: 'jumping', weight: 0.28 },
    ],
  },
  {
    id: 'MENTAL',
    name: 'แทคติค & จิตใจนักสู้',
    enName: 'Tactical & Leadership',
    category: 'MENTAL',
    categoryLabel: 'จิตใจ',
    accent: 'violet',
    recommendedPositions: ['CM', 'CB', 'CDM', 'GK', 'CAM'],
    targets: [
      { key: 'workRate', weight: 0.36 },
      { key: 'determination_sub', weight: 0.34 },
      { key: 'leadership', weight: 0.30 },
    ],
  },
];

export function getTrainingDrillById(drillId) {
  return TRAINING_DRILLS.find((d) => d.id === drillId) || TRAINING_DRILLS[0];
}

export const STAT_CATEGORIES = {
  pace: 'PHYSICAL',
  physical: 'PHYSICAL',
  shooting: 'TECHNICAL',
  passing: 'TECHNICAL',
  dribbling: 'TECHNICAL',
  defending: 'TECHNICAL',
  composure: 'MENTAL',
  determination: 'MENTAL',
};

export const TRAINING_INTENSITIES = {
  LIGHT: {
    id: 'LIGHT',
    label: 'เบา (Light)',
    shortLabel: 'Light',
    multiplier: 0.7,
    fatigueDelta: 6,
    fitnessDelta: -3,
    trustDelta: 1,
    description: 'เน้นรักษาจังหวะและฟื้นฟู ความล้าเพิ่มน้อยมาก',
  },
  NORMAL: {
    id: 'NORMAL',
    label: 'ปานกลาง (Normal)',
    shortLabel: 'Normal',
    multiplier: 1.0,
    fatigueDelta: 12,
    fitnessDelta: -6,
    trustDelta: 2,
    description: 'ซ้อมตามโปรแกรมมาตรฐาน สมดุลระหว่างการพัฒนาและความล้า',
  },
  INTENSE: {
    id: 'INTENSE',
    label: 'หนัก (Intense)',
    shortLabel: 'Intense',
    multiplier: 1.45,
    fatigueDelta: 22,
    fitnessDelta: -12,
    trustDelta: 3,
    description: 'เร่งพัฒนาค่าพลังสูงสุด แต่เพิ่มความล้าและโอกาสบาดเจ็บ x1.5',
  },
};

export const INJURY_SEVERITIES = {
  MINOR: {
    id: 'MINOR',
    label: 'เล็กน้อย',
    minWeeks: 1,
    maxWeeks: 2,
    names: ['กล้ามเนื้อน่องตึง', 'ข้อเท้าพลิกเล็กน้อย', 'กล้ามเนื้อขาหนีบตึง'],
    permanentDrops: null,
  },
  MODERATE: {
    id: 'MODERATE',
    label: 'ปานกลาง',
    minWeeks: 3,
    maxWeeks: 6,
    names: ['กล้ามเนื้อต้นขาด้านหลังฉีก (Hamstring)', 'เอ็นข้อเท้าอักเสบระดับ 2', 'กล้ามเนื้อต้นขาฉีกขาด'],
    permanentDrops: null,
  },
  SEVERE: {
    id: 'SEVERE',
    label: 'รุนแรง',
    minWeeks: 16,
    maxWeeks: 32,
    names: ['เอ็นไขว้หน้าเข่าขาด (ACL)', 'เอ็นร้อยหวายฉีกขาดรุนแรง'],
    permanentDrops: { pace: -2, physical: -2 },
  },
};

function getStatVal(player, statKey) {
  if (player?.detailed_attributes && typeof player.detailed_attributes[statKey] === 'number') {
    return player.detailed_attributes[statKey];
  }
  if (player?.attributes && typeof player.attributes[statKey] === 'number') {
    return player.attributes[statKey];
  }
  if (typeof player?.[statKey] === 'number') {
    return player[statKey];
  }
  return 50;
}

function round2(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function round1(val) {
  return Math.round((val + Number.EPSILON) * 10) / 10;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function getStatCategory(statKey) {
  const upper = String(statKey || '').toUpperCase();
  if (upper === 'PHYSICAL' || upper === 'TECHNICAL' || upper === 'MENTAL') {
    return upper;
  }
  if (SUB_ATTRIBUTE_META[statKey]?.group) {
    return SUB_ATTRIBUTE_META[statKey].group;
  }
  return STAT_CATEGORIES[statKey] || 'TECHNICAL';
}

export function ensureStatProgress(player) {
  const existing = player?.stat_progress || {};
  return {
    pace: existing.pace ?? 0,
    shooting: existing.shooting ?? 0,
    passing: existing.passing ?? 0,
    dribbling: existing.dribbling ?? 0,
    defending: existing.defending ?? 0,
    physical: existing.physical ?? 0,
    determination: existing.determination ?? 0,
    composure: existing.composure ?? 0,
  };
}

/**
 * 1. Age Growth & Decline Curve (Ages 15–38)
 * Returns ageMultiplier for statCategory ('PHYSICAL' | 'TECHNICAL' | 'MENTAL')
 */
export function getAgeMultiplier(age, statCategory) {
  const cat = getStatCategory(statCategory);

  if (age <= 19) {
    // Youth / Growth Spurt (15-19)
    if (cat === 'PHYSICAL') return 1.5;
    if (cat === 'TECHNICAL') return 1.4;
    return 1.0;
  }
  if (age <= 24) {
    // Development (20-24)
    if (cat === 'PHYSICAL') return 1.2;
    if (cat === 'TECHNICAL') return 1.25;
    return 1.15;
  }
  if (age <= 29) {
    // Peak Years (25-29)
    if (cat === 'PHYSICAL') return 0.6;
    if (cat === 'TECHNICAL') return 0.85;
    return 1.2;
  }
  if (age <= 32) {
    // Early Decline (30-32)
    if (cat === 'PHYSICAL') return 0.2;
    if (cat === 'TECHNICAL') return 0.5;
    return 1.0;
  }
  // Veteran Decline (33-38+)
  if (cat === 'PHYSICAL') return 0.0;
  if (cat === 'TECHNICAL') return 0.2;
  return 0.8;
}

export function getAgePhaseLabel(age) {
  if (age <= 19) return 'ช่วงวัยรุ่นเติบโตเร็ว (Youth Growth Spurt)';
  if (age <= 24) return 'ช่วงพัฒนาสู่ระดับอาชีพ (Development)';
  if (age <= 29) return 'ช่วงพีคของอาชีพ (Peak Years)';
  if (age <= 32) return 'ช่วงเริ่มถดถอยด้านร่างกาย (Early Decline)';
  return 'ช่วงแข้งเก๋าประสบการณ์ (Veteran Decline)';
}

/**
 * Called at End of Season when age increments +1.
 * - Ages 30–32: Physical stats (pace, physical) have a chance to decline by -1.
 * - Ages 33–38+: Physical stats decline by -1 to -3 per season.
 */
export function applyAnnualAgeDecline(player) {
  const age = player.age;
  const nextAttrs = { ...(player.attributes || {}) };
  const declines = {};

  if (age >= 30 && age <= 32) {
    for (const stat of ['pace', 'physical']) {
      if (Math.random() < 0.55) {
        const current = getStatVal(player, stat);
        const nextVal = Math.max(20, current - 1);
        const diff = nextVal - current;
        if (diff < 0) {
          nextAttrs[stat] = nextVal;
          declines[stat] = diff;
        }
      }
    }
  } else if (age >= 33) {
    for (const stat of ['pace', 'physical']) {
      const drop = randomInt(1, 3);
      const current = getStatVal(player, stat);
      const nextVal = Math.max(20, current - drop);
      const diff = nextVal - current;
      if (diff < 0) {
        nextAttrs[stat] = nextVal;
        declines[stat] = diff;
      }
    }
  }

  const updatedPlayer = {
    ...player,
    attributes: nextAttrs,
  };

  const declineEntries = Object.entries(declines);
  const summaryText =
    declineEntries.length > 0
      ? `สภาพร่างกายตามวัย (${age} ปี): ${declineEntries
          .map(([k, v]) => `${ATTRIBUTE_META[k]?.label || k} ${v}`)
          .join(', ')}`
      : '';

  return {
    updatedPlayer,
    declines,
    summaryText,
  };
}

/**
 * 3. Load Management & Injury Risk Calculation (%)
 * - baseRisk = 1.0
 * - fatigueRisk = player.fatigue > 60 ? (player.fatigue - 60) * 0.45 : 0
 * - ageRisk = player.age >= 31 ? (player.age - 30) * 0.6 : 0
 * - intensityMod = intensity === 'INTENSE' ? 1.5 : 1.0
 * - totalRisk = Math.min(45, (baseRisk + fatigueRisk + ageRisk) * intensityMod)
 */
export function calculateInjuryChance(player, intensity = 'NORMAL') {
  const fatigue = typeof player?.fatigue === 'number' ? player.fatigue : 0;
  const age = typeof player?.age === 'number' ? player.age : 15;
  const lsBonuses = getLifestyleBonuses(player);

  const baseRisk = 1.0;
  const fatigueRisk = fatigue > 60 ? (fatigue - 60) * 0.45 : 0;
  const ageRisk = age >= 31 ? (age - 30) * 0.6 : 0;
  const intensityMod = intensity === 'INTENSE' ? 1.5 : 1.0;
  const protectionMod = Math.max(0.5, 1 - (lsBonuses.injuryReduction || 0));
  const diffCfg = getDifficultyConfig(player?.difficulty);

  const totalRisk = round1(
    Math.min(45, (baseRisk + fatigueRisk + ageRisk) * intensityMod * protectionMod * diffCfg.injuryRiskMult)
  );

  return {
    baseRisk,
    fatigueRisk: round1(fatigueRisk),
    ageRisk: round1(ageRisk),
    intensityMod,
    protectionMod,
    totalRisk,
  };
}

/**
 * Rolls for injury after training or a match and determines 3-tier severity:
 * 1. Minor (65%): 1–2 weeks
 * 2. Moderate (28%): 3–6 weeks
 * 3. Severe (7%): 16–32 weeks (ACL) -> permanently reduces pace & physical by -2
 */
export function checkInjury(player, intensity = 'NORMAL') {
  const risk = calculateInjuryChance(player, intensity);
  const roll = Math.random() * 100;

  if (roll >= risk.totalRisk) {
    return {
      injured: false,
      totalRisk: risk.totalRisk,
      severity: null,
      severityLabel: null,
      injuryName: null,
      weeks: 0,
      permanentDrops: null,
    };
  }

  const sevRoll = Math.random() * 100;
  let tier = INJURY_SEVERITIES.MINOR;
  if (sevRoll >= 93) {
    tier = INJURY_SEVERITIES.SEVERE;
  } else if (sevRoll >= 65) {
    tier = INJURY_SEVERITIES.MODERATE;
  }

  const weeks = randomInt(tier.minWeeks, tier.maxWeeks);
  const injuryName = tier.names[Math.floor(Math.random() * tier.names.length)];

  return {
    injured: true,
    totalRisk: risk.totalRisk,
    severity: tier.id,
    severityLabel: tier.label,
    injuryName,
    weeks,
    permanentDrops: tier.permanentDrops ? { ...tier.permanentDrops } : null,
  };
}

export function applyInjuryToPlayer(player, injuryResult) {
  if (!injuryResult?.injured) return player;

  const nextAttrs = { ...(player.attributes || {}) };
  if (injuryResult.permanentDrops) {
    for (const [stat, delta] of Object.entries(injuryResult.permanentDrops)) {
      if (typeof nextAttrs[stat] === 'number') {
        nextAttrs[stat] = clamp(nextAttrs[stat] + delta, 20, 99);
      }
    }
  }

  return {
    ...player,
    attributes: nextAttrs,
    injury_weeks: Math.max(player.injury_weeks || 0, injuryResult.weeks),
    injury_info: {
      severity: injuryResult.severity,
      severityLabel: injuryResult.severityLabel,
      name: injuryResult.injuryName,
      totalWeeks: injuryResult.weeks,
      permanentDrops: injuryResult.permanentDrops,
    },
    fitness: clamp(player.fitness - (injuryResult.severity === 'SEVERE' ? 28 : 14), 15, 100),
    morale: clamp(player.morale - (injuryResult.severity === 'SEVERE' ? 22 : 12), 0, 100),
  };
}

/**
 * Computes exact Training XP gain & breakdown for Preview & Execution.
 */
export function calculateTrainingPreview(player, club, focusStat, intensity = 'NORMAL') {
  const intensityCfg = TRAINING_INTENSITIES[intensity] || TRAINING_INTENSITIES.NORMAL;
  const statCategory = getStatCategory(focusStat);
  const ageMultiplier = getAgeMultiplier(player.age, statCategory);
  const facilityBonus = 0.8 + ((club?.youth_rating ?? 70) / 100) * 0.6;
  const determination = getStatVal(player, 'determination');
  const determinationBonus = 0.85 + (determination / 100) * 0.3;
  const moraleBonus = player.morale >= 70 ? 1.1 : player.morale < 40 ? 0.8 : 1.0;
  const lsBonuses = getLifestyleBonuses(player);
  const lifestyleBonus = round2(1 + (lsBonuses.trainingXpBonus || 0));
  const diffCfg = getDifficultyConfig(player?.difficulty);

  const currentStatVal = getStatVal(player, focusStat);
  const isDetailedKey = Boolean(SUB_ATTRIBUTE_META[focusStat]);
  const statProgress = isDetailedKey
    ? ensureDetailedStatProgress(player)
    : ensureStatProgress(player);
  const currentProgress = statProgress[focusStat] ?? 0;

  const statGain =
    currentStatVal >= 99
      ? 0
      : round2(
          BASE_TRAINING_GAIN *
            ageMultiplier *
            facilityBonus *
            determinationBonus *
            moraleBonus *
            lifestyleBonus *
            diffCfg.trainingXpMult *
            intensityCfg.multiplier
        );

  const projectedProgress = round2(currentProgress + statGain);
  const projectedLevelUps = currentStatVal >= 99 ? 0 : Math.floor(projectedProgress);
  const staminaVal = getStatVal(player, 'stamina');
  const staminaRelief = staminaVal >= 78 ? -2 : staminaVal >= 65 ? -1 : 0;
  const effectiveFatigueDelta = Math.max(1, intensityCfg.fatigueDelta + staminaRelief);
  const projectedFatigue = clamp(player.fatigue + effectiveFatigueDelta, 0, 100);
  const projectedFitness = clamp(player.fitness + intensityCfg.fitnessDelta, 15, 100);

  const injuryRisk = calculateInjuryChance(
    { ...player, fatigue: projectedFatigue },
    intensityCfg.id
  );

  return {
    focusStat,
    statCategory,
    intensity: intensityCfg.id,
    intensityLabel: intensityCfg.label,
    ageMultiplier,
    facilityBonus: round2(facilityBonus),
    determinationBonus: round2(determinationBonus),
    moraleBonus,
    intensityMultiplier: intensityCfg.multiplier,
    statGain,
    currentStatVal,
    currentProgress: round2(currentProgress),
    projectedProgress: round2(projectedProgress % 1),
    projectedLevelUps,
    fatigueDelta: effectiveFatigueDelta,
    fitnessDelta: intensityCfg.fitnessDelta,
    projectedFatigue,
    projectedFitness,
    injuryRiskPct: injuryRisk.totalRisk,
  };
}

/**
 * Computes exact multi-attribute XP preview for a 3-stat Football Training Drill.
 * Total XP pool is 1.25× of single-stat training, split across the 3 drill attributes by weight.
 */
export function calculateDrillPreview(player, club, drillId, intensity = 'NORMAL') {
  const drill = getTrainingDrillById(drillId);
  const intensityCfg = TRAINING_INTENSITIES[intensity] || TRAINING_INTENSITIES.NORMAL;
  const facilityBonus = 0.8 + ((club?.youth_rating ?? 70) / 100) * 0.6;
  const determination = getStatVal(player, 'determination');
  const determinationBonus = 0.85 + (determination / 100) * 0.3;
  const moraleBonus = player.morale >= 70 ? 1.1 : player.morale < 40 ? 0.8 : 1.0;
  const lsBonuses = getLifestyleBonuses(player);
  const lifestyleBonus = round2(1 + (lsBonuses.trainingXpBonus || 0));
  const diffCfg = getDifficultyConfig(player?.difficulty);
  const detailedAttrs = ensureDetailedAttributes(player);
  const detailedProg = ensureDetailedStatProgress(player);

  const DRILL_POOL_MULT = 1.25;
  const statBreakdown = drill.targets.map(({ key, weight }) => {
    const meta = SUB_ATTRIBUTE_META[key];
    const statCategory = getStatCategory(key);
    const ageMultiplier = getAgeMultiplier(player.age, statCategory);
    const currentStatVal = detailedAttrs[key] ?? 50;
    const currentProgress = detailedProg[key] ?? 0;

    const statGain =
      currentStatVal >= 99
        ? 0
        : round2(
            BASE_TRAINING_GAIN *
              DRILL_POOL_MULT *
              weight *
              ageMultiplier *
              facilityBonus *
              determinationBonus *
              moraleBonus *
              lifestyleBonus *
              diffCfg.trainingXpMult *
              intensityCfg.multiplier
          );

    const projectedRaw = round2(currentProgress + statGain);
    const projectedLevelUps = currentStatVal >= 99 ? 0 : Math.floor(projectedRaw);

    return {
      key,
      thai: meta?.thai || key,
      label: meta?.label || key,
      group: meta?.group || statCategory,
      weight,
      ageMultiplier,
      currentStatVal,
      currentProgress: round2(currentProgress),
      statGain,
      projectedProgress: round2(projectedRaw % 1),
      projectedLevelUps,
    };
  });

  const staminaVal = getStatVal(player, 'stamina');
  const staminaRelief = staminaVal >= 78 ? -2 : staminaVal >= 65 ? -1 : 0;
  const effectiveFatigueDelta = Math.max(1, intensityCfg.fatigueDelta + staminaRelief);
  const projectedFatigue = clamp(player.fatigue + effectiveFatigueDelta, 0, 100);
  const projectedFitness = clamp(player.fitness + intensityCfg.fitnessDelta, 15, 100);

  const injuryRisk = calculateInjuryChance(
    { ...player, fatigue: projectedFatigue },
    intensityCfg.id
  );

  return {
    drill,
    intensity: intensityCfg.id,
    intensityLabel: intensityCfg.label,
    facilityBonus: round2(facilityBonus),
    determinationBonus: round2(determinationBonus),
    moraleBonus,
    intensityMultiplier: intensityCfg.multiplier,
    statBreakdown,
    totalXpGain: round2(statBreakdown.reduce((s, item) => s + item.statGain, 0)),
    totalProjectedLevelUps: statBreakdown.reduce((s, item) => s + item.projectedLevelUps, 0),
    fatigueDelta: effectiveFatigueDelta,
    fitnessDelta: intensityCfg.fitnessDelta,
    projectedFatigue,
    projectedFitness,
    injuryRiskPct: injuryRisk.totalRisk,
  };
}

/**
 * Checks whether a weekly activity is permitted based on injury, grounding, and age rules.
 */
export function canPerformWeeklyActivity(player, activityType) {
  if ((player.injury_weeks || 0) > 0) {
    return {
      allowed: false,
      reason: `กำลังบาดเจ็บ (พักอีก ${player.injury_weeks} สัปดาห์) กรุณาใช้โหมดกายภาพบำบัด (Rehab)`,
    };
  }

  if (activityType === 'TRAIN' && (player.grounded_weeks || 0) > 0) {
    return {
      allowed: false,
      reason: 'พ่อแม่สั่งงดซ้อม 1 สัปดาห์เนื่องจากผลการเรียนต่ำกว่า 40! ทำได้เฉพาะทบทวนบทเรียนหรือพักผ่อน',
    };
  }

  if (activityType === 'STUDY' && player.age >= 18) {
    return {
      allowed: false,
      reason: 'พ้นวัยมัธยมแล้ว (อายุ 18 ปีขึ้นไปไม่ต้องทบทวนบทเรียน)',
    };
  }

  return { allowed: true, reason: '' };
}

/**
 * 2. Core Weekly Activity Processor:
 * processWeeklyActivity(player, club, activityType, focusStat, intensity)
 * Supports: 'TRAIN' | 'REST' | 'STUDY'
 */
export function processWeeklyActivity(
  player,
  club,
  activityType,
  focusStat = 'finishing',
  intensity = 'NORMAL',
  drillId = null
) {
  const check = canPerformWeeklyActivity(player, activityType);
  if (!check.allowed) {
    return {
      success: false,
      activityType,
      updatedPlayer: player,
      statGain: 0,
      levelUps: 0,
      injuryResult: null,
      logMessage: check.reason,
    };
  }

  const statProgress = ensureStatProgress(player);

  // ==================== A. TRAIN ====================
  if (activityType === 'TRAIN') {
    const intensityCfg = TRAINING_INTENSITIES[intensity] || TRAINING_INTENSITIES.NORMAL;
    const nextDetailed = ensureDetailedAttributes(player);
    const nextDetailedProgress = ensureDetailedStatProgress(player);
    const nextProgress = { ...statProgress };

    // A1. Multi-Attribute Drill Mode (8 Football Drills)
    if (drillId) {
      const drillPreview = calculateDrillPreview(player, club, drillId, intensity);
      let totalLevelUps = 0;
      const statGains = {};
      const levelUpNotes = [];

      for (const item of drillPreview.statBreakdown) {
        if (nextDetailed[item.key] < 99 && item.statGain > 0) {
          let accumulated = round2((nextDetailedProgress[item.key] ?? 0) + item.statGain);
          let gained = 0;
          while (accumulated >= 1.0 && nextDetailed[item.key] < 99) {
            nextDetailed[item.key] += 1;
            accumulated = round2(accumulated - 1.0);
            gained += 1;
            totalLevelUps += 1;
          }
          nextDetailedProgress[item.key] = nextDetailed[item.key] >= 99 ? 0 : accumulated;
          if (gained > 0) {
            statGains[item.key] = gained;
            levelUpNotes.push(`${item.thai} +${gained} (${nextDetailed[item.key]})`);
          }
        }
      }

      const nextAttrs = syncCoreFromDetailed(nextDetailed);

      let nextPlayer = {
        ...player,
        attributes: nextAttrs,
        detailed_attributes: nextDetailed,
        detailed_stat_progress: nextDetailedProgress,
        stat_progress: nextProgress,
        fatigue: drillPreview.projectedFatigue,
        fitness: drillPreview.projectedFitness,
        coach_trust: clamp(player.coach_trust + intensityCfg.trustDelta, 0, 100),
        morale: clamp(player.morale + (totalLevelUps > 0 ? 3 : 1), 0, 100),
      };

      const injuryResult = checkInjury(nextPlayer, intensityCfg.id);
      if (injuryResult.injured) {
        nextPlayer = applyInjuryToPlayer(nextPlayer, injuryResult);
      }

      const xpList = drillPreview.statBreakdown
        .map((it) => `${it.thai} +${it.statGain.toFixed(2)}`)
        .join(', ');
      let logMessage = `ซ้อมโปรแกรม "${drillPreview.drill.name}" (${intensityCfg.shortLabel}) — ${xpList}`;
      if (levelUpNotes.length > 0) {
        logMessage += ` 🎉 อัปพลัง: ${levelUpNotes.join(', ')}`;
      }
      if (injuryResult.injured) {
        logMessage += ` 🚑 บาดเจ็บ${injuryResult.severityLabel}: ${injuryResult.injuryName} พัก ${injuryResult.weeks} สัปดาห์!`;
        if (injuryResult.permanentDrops) {
          logMessage += ' (Pace -2, Physical -2 ถาวร)';
        }
      }

      return {
        success: true,
        activityType: 'TRAIN',
        drillId,
        focusStat: drillPreview.drill.targets[0]?.key || focusStat,
        intensity: intensityCfg.id,
        updatedPlayer: nextPlayer,
        statGain: drillPreview.totalXpGain,
        levelUps: totalLevelUps,
        statGains,
        injuryOccurred: injuryResult.injured,
        injuryWeeks: injuryResult.weeks,
        injuryResult,
        logMessage,
      };
    }

    // A2. Individual 1-Attribute Focus Mode (24 Attributes)
    const preview = calculateTrainingPreview(player, club, focusStat, intensity);

    let levelUps = 0;
    if (SUB_ATTRIBUTE_META[focusStat]) {
      // Native 24-attribute training
      if (nextDetailed[focusStat] < 99) {
        let accumulated = round2((nextDetailedProgress[focusStat] ?? 0) + preview.statGain);
        while (accumulated >= 1.0 && nextDetailed[focusStat] < 99) {
          nextDetailed[focusStat] += 1;
          accumulated = round2(accumulated - 1.0);
          levelUps += 1;
        }
        nextDetailedProgress[focusStat] = nextDetailed[focusStat] >= 99 ? 0 : accumulated;
      }
    } else if (PARENT_TO_SUBS[focusStat]) {
      // Legacy 8-parent training fallback: boost all 3 child sub-attributes evenly
      for (const subKey of PARENT_TO_SUBS[focusStat]) {
        if (nextDetailed[subKey] < 99) {
          let accumulated = round2((nextDetailedProgress[subKey] ?? 0) + preview.statGain);
          while (accumulated >= 1.0 && nextDetailed[subKey] < 99) {
            nextDetailed[subKey] += 1;
            accumulated = round2(accumulated - 1.0);
            levelUps += 1;
          }
          nextDetailedProgress[subKey] = nextDetailed[subKey] >= 99 ? 0 : accumulated;
        }
      }
    }

    const nextAttrs = syncCoreFromDetailed(nextDetailed);

    let nextPlayer = {
      ...player,
      attributes: nextAttrs,
      detailed_attributes: nextDetailed,
      detailed_stat_progress: nextDetailedProgress,
      stat_progress: nextProgress,
      fatigue: preview.projectedFatigue,
      fitness: preview.projectedFitness,
      coach_trust: clamp(player.coach_trust + intensityCfg.trustDelta, 0, 100),
      morale: clamp(player.morale + (levelUps > 0 ? 3 : 1), 0, 100),
    };

    const injuryResult = checkInjury(nextPlayer, intensityCfg.id);
    if (injuryResult.injured) {
      nextPlayer = applyInjuryToPlayer(nextPlayer, injuryResult);
    }

    const statLabel = SUB_ATTRIBUTE_META[focusStat]?.thai || ATTRIBUTE_META[focusStat]?.label || focusStat;
    const newVal = SUB_ATTRIBUTE_META[focusStat] ? nextDetailed[focusStat] : nextAttrs[focusStat];
    let logMessage = `ซ้อม ${statLabel} (${intensityCfg.shortLabel}) — XP +${preview.statGain.toFixed(2)}`;
    if (levelUps > 0) {
      logMessage += ` 🎉 ${statLabel} เพิ่มขึ้น +${levelUps} (เป็น ${newVal})`;
    }
    if (injuryResult.injured) {
      logMessage += ` 🚑 บาดเจ็บ${injuryResult.severityLabel}: ${injuryResult.injuryName} พัก ${injuryResult.weeks} สัปดาห์!`;
      if (injuryResult.permanentDrops) {
        logMessage += ' (Pace -2, Physical -2 ถาวร)';
      }
    }

    return {
      success: true,
      activityType: 'TRAIN',
      focusStat,
      intensity: intensityCfg.id,
      updatedPlayer: nextPlayer,
      statGain: preview.statGain,
      levelUps,
      statGains: levelUps > 0 ? { [focusStat]: levelUps } : {},
      injuryOccurred: injuryResult.injured,
      injuryWeeks: injuryResult.weeks,
      injuryResult,
      logMessage,
    };
  }

  // ==================== B. REST ====================
  if (activityType === 'REST') {
    const rawRecovery = randomInt(20, 30);
    const fatigueRecovery = player.age >= 30 ? Math.round(rawRecovery * 0.8) : rawRecovery;
    const nextFatigue = clamp(player.fatigue - fatigueRecovery, 0, 100);
    const nextFitness = clamp(player.fitness + 15, 0, 100);
    const nextMorale = clamp(player.morale + 3, 0, 100);

    const updatedPlayer = {
      ...player,
      stat_progress: statProgress,
      fatigue: nextFatigue,
      fitness: nextFitness,
      morale: nextMorale,
    };

    return {
      success: true,
      activityType: 'REST',
      updatedPlayer,
      statGain: 0,
      levelUps: 0,
      statGains: {},
      fatigueRecovery,
      injuryOccurred: false,
      injuryWeeks: 0,
      injuryResult: null,
      logMessage: `พักผ่อนและฟื้นฟูร่างกาย — ความล้า -${fatigueRecovery}, ความฟิต +15, ขวัญกำลังใจ +3${
        player.age >= 30 ? ' (วัย 30+ ฟื้นตัวช้าลง 20%)' : ''
      }`,
    };
  }

  // ==================== C. STUDY ====================
  if (activityType === 'STUDY') {
    const gradeGain = randomInt(8, 12);
    const nextGrade = clamp(player.school_grade + gradeGain, 0, 100);
    const nextFatigue = clamp(player.fatigue + 4, 0, 100);

    const updatedPlayer = {
      ...player,
      stat_progress: statProgress,
      school_grade: nextGrade,
      fatigue: nextFatigue,
    };

    return {
      success: true,
      activityType: 'STUDY',
      updatedPlayer,
      statGain: 0,
      levelUps: 0,
      statGains: {},
      gradeGain,
      injuryOccurred: false,
      injuryWeeks: 0,
      injuryResult: null,
      logMessage: `ทบทวนบทเรียน — ผลการเรียน +${gradeGain} (เป็น ${nextGrade}/100), ความล้า +4`,
    };
  }

  return {
    success: false,
    activityType,
    updatedPlayer: player,
    statGain: 0,
    levelUps: 0,
    injuryResult: null,
    logMessage: 'ไม่รู้จักประเภทกิจกรรมที่เลือก',
  };
}

/**
 * Helper for Load Management Zone status in UI:
 * 0–59: SAFE (Green), 60–79: CAUTION (Yellow), 80–100: DANGER (Red)
 */
export function getLoadManagementStatus(fatigue) {
  if (fatigue >= 80) {
    return {
      zone: 'DANGER',
      label: 'อันตราย — เสี่ยงบาดเจ็บหนัก!',
      color: 'rose',
    };
  }
  if (fatigue >= 60) {
    return {
      zone: 'CAUTION',
      label: 'เริ่มล้า — มีความเสี่ยงบาดเจ็บสะสม',
      color: 'amber',
    };
  }
  return {
    zone: 'SAFE',
    label: 'ปลอดภัย — สภาพร่างกายพร้อมซ้อม',
    color: 'emerald',
  };
}
