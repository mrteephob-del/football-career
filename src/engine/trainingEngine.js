/**
 * Pure functions for Weekly Training, Age Growth & Decline Curve (15–38),
 * Decimal Stat XP Progression, Load Management, Academic Rules, and 3-Tier Injury System.
 */

import { ATTRIBUTE_META } from '../data/mockDatabase.js';
import { clamp } from './playerEngine.js';
import { getLifestyleBonuses } from './lifestyleEngine.js';
import { getDifficultyConfig } from './difficultyEngine.js';

export const BASE_TRAINING_GAIN = 0.25;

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
  const statProgress = ensureStatProgress(player);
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
  const projectedFatigue = clamp(player.fatigue + intensityCfg.fatigueDelta, 0, 100);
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
    fatigueDelta: intensityCfg.fatigueDelta,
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
  focusStat = 'shooting',
  intensity = 'NORMAL'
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
    const preview = calculateTrainingPreview(player, club, focusStat, intensity);
    const intensityCfg = TRAINING_INTENSITIES[intensity] || TRAINING_INTENSITIES.NORMAL;
    const nextAttrs = { ...(player.attributes || {}) };
    const nextProgress = { ...statProgress };

    let levelUps = 0;
    if (nextAttrs[focusStat] < 99) {
      let accumulated = round2((nextProgress[focusStat] ?? 0) + preview.statGain);
      while (accumulated >= 1.0 && nextAttrs[focusStat] < 99) {
        nextAttrs[focusStat] += 1;
        accumulated = round2(accumulated - 1.0);
        levelUps += 1;
      }
      nextProgress[focusStat] = nextAttrs[focusStat] >= 99 ? 0 : accumulated;
    }

    let nextPlayer = {
      ...player,
      attributes: nextAttrs,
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

    const statLabel = ATTRIBUTE_META[focusStat]?.label || focusStat;
    let logMessage = `ซ้อม ${statLabel} (${intensityCfg.shortLabel}) — XP +${preview.statGain.toFixed(2)}`;
    if (levelUps > 0) {
      logMessage += ` 🎉 ${statLabel} เพิ่มขึ้น +${levelUps} (เป็น ${nextAttrs[focusStat]})`;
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
