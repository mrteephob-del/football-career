/**
 * Pure functions for Match Engine v3 (Hyper-Realistic):
 * - Hyper-Realistic Key Moment Probability Engine (calculateKeyMomentProb & resolveKeyMoment)
 * - Exact Post-Match Rating Engine (calculateMatchRating & applyPostMatchEffects)
 * - Double Round-Robin Fixture Generator (generateLeagueFixtures & generateLeagueSchedule)
 * - Poisson Background Match Simulator (simulateBackgroundMatch)
 * - League Table Updater & Sorter (updateLeagueTable & updateLeagueTableWithRound)
 * - 2D Tactical Radar positions & Live Text Commentary
 */

import {
  NAME_POOLS_BY_COUNTRY,
  getClubsByLeague,
  getClubById,
  getLeagueById,
  generateRandomName,
  RANDOM_THAI_FIRST_NAMES,
  RANDOM_THAI_LAST_NAMES,
} from '../data/mockDatabase.js';
import { clamp, calculateOVR } from './playerEngine.js';
import { ensureDetailedAttributes } from './detailedAttributes.js';
import { checkInjury, applyInjuryToPlayer } from './trainingEngine.js';
import { getDifficultyConfig } from './difficultyEngine.js';
import { getPositionRawEvents } from './positionMatchEvents.js';

// 18 league match weeks mapped realistically across a 30-week calendar
export const LEAGUE_MATCH_WEEKS = [
  2, 3, 5, 6, 8, 9, 11, 12, 14, // First half (9 rounds)
  17, 18, 20, 21, 23, 24, 26, 28, 30, // Second half (9 rounds)
];

export const ACTION_CONFIG = {
  SHOOT: {
    id: 'SHOOT',
    label: 'ยิงประตู',
    baseRate: 35,
    weights: { finishing: 0.45, longShots: 0.20, composure_sub: 0.25, strength: 0.10 },
    statHint: '45% Finishing + 20% Long Shots + 25% Composure + 10% Strength',
  },
  PASS: {
    id: 'PASS',
    label: 'จ่ายบอล',
    baseRate: 55,
    weights: { shortPassing: 0.35, longPassing: 0.20, vision: 0.25, decisions: 0.10, firstTouch: 0.10 },
    statHint: '35% Short Passing + 25% Vision + 20% Long Passing + 10% Decisions + 10% First Touch',
  },
  DRIBBLE: {
    id: 'DRIBBLE',
    label: 'เลี้ยงกินตัว',
    baseRate: 45,
    weights: { ballControl: 0.35, skillMoves: 0.20, acceleration: 0.20, agility: 0.15, firstTouch: 0.10 },
    statHint: '35% Ball Control + 20% Skills + 20% Acceleration + 15% Agility + 10% First Touch',
  },
  TACKLE: {
    id: 'TACKLE',
    label: 'สกัด / ป้องกัน',
    baseRate: 50,
    weights: { tackling: 0.35, interceptions: 0.25, marking: 0.15, strength: 0.15, sprintSpeed: 0.10 },
    statHint: '35% Tackling + 25% Interceptions + 15% Marking + 15% Strength + 10% Sprint Speed',
  },
};

export const TACTIC_PROFILES = {
  HIGH_PRESS: {
    id: 'HIGH_PRESS',
    label: 'เพรสซิ่งแดนบนดุดัน',
    weights: { physical: 0.35, pace: 0.30, defending: 0.20, determination: 0.15 },
    boostedActions: ['TACKLE'],
    fatigueDelta: 2,
    lineShiftX: 8,
  },
  POSSESSION: {
    id: 'POSSESSION',
    label: 'ครองบอลต่อเกมสั้น',
    weights: { passing: 0.40, composure: 0.30, dribbling: 0.20, determination: 0.10 },
    boostedActions: ['PASS'],
    fatigueDelta: 0,
    lineShiftX: 3,
  },
  WING_PLAY: {
    id: 'WING_PLAY',
    label: 'เกมริมเส้นความเร็วสูง',
    weights: { pace: 0.40, dribbling: 0.30, passing: 0.20, shooting: 0.10 },
    boostedActions: ['DRIBBLE'],
    fatigueDelta: 1,
    lineShiftX: 2,
  },
  COUNTER_ATTACK: {
    id: 'COUNTER_ATTACK',
    label: 'รับแน่นแล้วโต้กลับเร็ว',
    weights: { pace: 0.35, shooting: 0.25, composure: 0.20, defending: 0.20 },
    boostedActions: ['SHOOT', 'DRIBBLE'],
    fatigueDelta: -1,
    lineShiftX: -7,
  },
  DIRECT: {
    id: 'DIRECT',
    label: 'บอลไดเร็กต์ดุดัน',
    weights: { physical: 0.35, shooting: 0.25, passing: 0.20, determination: 0.20 },
    boostedActions: ['SHOOT', 'TACKLE'],
    fatigueDelta: 1,
    lineShiftX: -2,
  },
};

export const MENTALITY_PROFILES = {
  DEFENSIVE: {
    id: 'DEFENSIVE',
    label: 'รับรัดกุม (Defensive)',
    shortLabel: 'รับแน่น',
    description: 'ลดความเสี่ยงเสียประตู +4% สกัดบอล ประหยัดแรง (-3 ล้า)',
    actionMods: { TACKLE: 4, PASS: 1, DRIBBLE: -2, SHOOT: -2 },
    teamGoalFactor: 0.82,
    oppGoalFactor: 0.72,
    fatigueDelta: -3,
    lineShiftX: -6,
  },
  BALANCED: {
    id: 'BALANCED',
    label: 'สมดุลตามแผน (Balanced)',
    shortLabel: 'สมดุล',
    description: 'เล่นตามแผนปกติของสโมสร สมดุลทั้งรุกและรับ',
    actionMods: { TACKLE: 0, PASS: 0, DRIBBLE: 0, SHOOT: 0 },
    teamGoalFactor: 1.0,
    oppGoalFactor: 1.0,
    fatigueDelta: 0,
    lineShiftX: 0,
  },
  ATTACKING: {
    id: 'ATTACKING',
    label: 'บุกเต็มสูบ (Attacking)',
    shortLabel: 'บุกหนัก',
    description: '+4% ยิงประตู, +3% เลี้ยงลุย แต่เปิดพื้นที่หลังบ้าน (+4 ล้า)',
    actionMods: { SHOOT: 4, DRIBBLE: 3, PASS: 1, TACKLE: -3 },
    teamGoalFactor: 1.25,
    oppGoalFactor: 1.22,
    fatigueDelta: 4,
    lineShiftX: 7,
  },
};

function round1(val) {
  return Math.round((val + Number.EPSILON) * 10) / 10;
}

/**
 * Evaluates how well a player's attributes match their club's `tactic_style`.
 * Returns `{ fitScore, tacticFitMod, tacticLabel, tacticStyle, tierLabel }`.
 */
export function calculateTacticFit(player, club) {
  const tacticStyle = club?.tactic_style || 'POSSESSION';
  const profile = TACTIC_PROFILES[tacticStyle] || TACTIC_PROFILES.POSSESSION;

  let weightedRating = 0;
  for (const [statKey, weight] of Object.entries(profile.weights)) {
    weightedRating += getPlayerStat(player, statKey) * weight;
  }

  const coreStats = ['pace', 'shooting', 'passing', 'dribbling', 'defending', 'physical'];
  const playerAvg =
    coreStats.reduce((sum, key) => sum + getPlayerStat(player, key), 0) / coreStats.length;

  // Blend absolute tactical competence with relative stylistic alignment
  const relativeAlignment = 55 + (weightedRating - playerAvg) * 1.8;
  const fitScore = clamp(Math.round(weightedRating * 0.7 + relativeAlignment * 0.3), 25, 99);
  const tacticFitMod = round1(Math.max(-4, Math.min(6, (fitScore - 55) * 0.16)));

  let tierLabel = 'พอปรับตัวได้';
  if (fitScore >= 75) tierLabel = 'เข้าขาระดับสูง';
  else if (fitScore >= 60) tierLabel = 'เข้ากับแผนดี';
  else if (fitScore < 48) tierLabel = 'ไม่ถนัดแผนนี้';

  return {
    fitScore,
    tacticFitMod,
    tacticStyle: profile.id,
    tacticLabel: club?.tactic_label || profile.label,
    tierLabel,
  };
}

/**
 * Deterministically generates a club positional rival competing for the starting XI.
 */
export function generateSquadRival(player, club) {
  const pos = player?.position || 'CM';
  const role = player?.squad_role || 'U17';
  const clubId = club?.id || 'CLUB';

  const seedStr = `${clubId}_${pos}_${role}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 100000;
  }

  const league = club?.league_id ? getLeagueById(club.league_id) : null;
  const countryId = league?.country_id || player?.nationality_id || 'THA';

  let rivalName = '';
  if (Array.isArray(club?.roster_names) && club.roster_names.length > 0) {
    const posOrder = ['GK', 'CB', 'CM', 'LW', 'ST', 'RW'];
    const posIdx = Math.max(0, posOrder.indexOf(pos));
    const idx = (posIdx + hash) % club.roster_names.length;
    rivalName = club.roster_names[idx];
    if (rivalName === player?.name && club.roster_names.length > 1) {
      rivalName = club.roster_names[(idx + 1) % club.roster_names.length];
    }
  } else {
    const pool = NAME_POOLS_BY_COUNTRY[countryId];
    if (pool?.first?.length && pool?.last?.length) {
      let firstIdx = hash % pool.first.length;
      const lastIdx = Math.floor(hash / 7) % pool.last.length;
      rivalName = `${pool.first[firstIdx]} ${pool.last[lastIdx]}`;
      if (rivalName === player?.name) {
        firstIdx = (firstIdx + 1) % pool.first.length;
        rivalName = `${pool.first[firstIdx]} ${pool.last[lastIdx]}`;
      }
    } else {
      let firstIdx = hash % RANDOM_THAI_FIRST_NAMES.length;
      const lastIdx = Math.floor(hash / 7) % RANDOM_THAI_LAST_NAMES.length;
      rivalName = generateRandomName(countryId) || `${RANDOM_THAI_FIRST_NAMES[firstIdx]} ${RANDOM_THAI_LAST_NAMES[lastIdx]}`;
    }
  }

  const baseOvr = getOpponentOvr(club, role);
  const ovrJitter = (hash % 5) - 2; // -2 .. +2
  const ovr = clamp(baseOvr - 1 + ovrJitter, 42, 88);
  const recentForm = round1(6.3 + ((hash % 11) * 0.1)); // 6.3 .. 7.3

  return {
    id: `RIVAL_${clubId}_${pos}`,
    name: rivalName,
    position: pos,
    ovr,
    recentForm,
    clubId,
  };
}

/**
 * Evaluates Starting XI vs Bench selection comparing the player against their positional rival.
 */
export function evaluateStartingLineup(player, rival) {
  const playerOvr = player?.attributes
    ? calculateOVR(player.attributes, player.position || 'CM')
    : 50;
  const trust = player?.coach_trust ?? 0;
  const playerForm =
    player?.season_stats?.matches > 0 && player?.season_stats?.avg_rating > 0
      ? player.season_stats.avg_rating
      : 6.5;

  const rivalOvr = rival?.ovr ?? 52;
  const rivalForm = rival?.recentForm ?? 6.6;

  const playerSelectionScore = round1(playerOvr * 0.55 + trust * 0.35 + playerForm * 1.5);
  const rivalSelectionScore = round1(rivalOvr * 0.55 + 48 * 0.35 + rivalForm * 1.5);
  const scoreDiff = round1(playerSelectionScore - rivalSelectionScore);

  const isStarter = trust >= 45 && playerSelectionScore >= rivalSelectionScore - 2.0;

  let reasonText = '';
  if (trust < 45) {
    reasonText = `Coach Trust (${trust}/100) ยังต่ำกว่าเกณฑ์ตัวจริง (45)`;
  } else if (isStarter) {
    reasonText = `คะแนนคัดเลือกเหนือกว่าคู่แข่งร่วมตำแหน่ง (+${Math.max(0, scoreDiff).toFixed(1)})`;
  } else {
    reasonText = `${rival?.name || 'คู่แข่ง'} มีคะแนนคัดเลือกนำอยู่ (${Math.abs(scoreDiff).toFixed(1)} แต้ม) — ลุ้นลงสำรองสร้างผลงาน`;
  }

  return {
    isStarter,
    playerOvr,
    playerSelectionScore,
    rivalSelectionScore,
    scoreDiff,
    reasonText,
  };
}

export function getPlayerStat(player, statKey) {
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

export function getOpponentOvr(opponentClub, squadRole = 'U17') {
  const rep = opponentClub?.reputation ?? 70;
  if (squadRole === 'FIRST_TEAM') {
    return Math.round(45 + rep * 0.35);
  }
  if (squadRole === 'U19') {
    return Math.round(39 + rep * 0.28);
  }
  return Math.round(35 + rep * 0.25);
}

/**
 * Hyper-Realistic Key Moment Probability Formula (5% - 92% clamped)
 * Backward-compatible: optional 4th arg `extraMods = {}` supports `tacticFitMod` and `mentality`.
 */
export function calculateKeyMomentProb(player, opponentOvr, actionType, extraMods = {}) {
  const config = ACTION_CONFIG[actionType] || ACTION_CONFIG.PASS;

  let actionRating = 0;
  for (const [statKey, weight] of Object.entries(config.weights)) {
    actionRating += getPlayerStat(player, statKey) * weight;
  }

  const morale = typeof player?.morale === 'number' ? player.morale : 50;
  const fatigue = typeof player?.fatigue === 'number' ? player.fatigue : 0;

  const baseRate = config.baseRate;
  const statDiff = (actionRating - opponentOvr) * 1.2;
  const moraleMod = (morale - 50) * 0.15;
  const fatiguePenalty = fatigue > 60 ? (fatigue - 60) * 0.45 : 0;

  const tacticFitMod = typeof extraMods?.tacticFitMod === 'number' ? extraMods.tacticFitMod : 0;
  const mentalityProfile = extraMods?.mentality ? MENTALITY_PROFILES[extraMods.mentality] : null;
  const mentalityMod = mentalityProfile ? mentalityProfile.actionMods[config.id] ?? 0 : 0;
  const diffCfg = getDifficultyConfig(player?.difficulty);
  const difficultyMod = diffCfg.keyMomentProbDelta || 0;

  const rawProb =
    baseRate + statDiff + moraleMod - fatiguePenalty + tacticFitMod + mentalityMod + difficultyMod;
  const finalProb = Math.round(Math.max(5, Math.min(92, rawProb)));

  return {
    actionType: config.id,
    baseRate,
    actionRating: round1(actionRating),
    opponentOvr,
    statDiff: round1(statDiff),
    moraleMod: round1(moraleMod),
    fatiguePenalty: round1(fatiguePenalty),
    hasFatiguePenalty: fatigue > 60,
    tacticFitMod: round1(tacticFitMod),
    mentalityMod: round1(mentalityMod),
    mentality: mentalityProfile?.id || null,
    rawProb: round1(rawProb),
    finalProb,
  };
}

/**
 * Evaluates a player's Mental Discipline & Card Risk based on their 6 Mental attributes
 * (Composure, Vision, Decisions, Work Rate, Determination, Leadership) + current Morale.
 * Lower Mental score => significantly higher Yellow Card & Straight Red Card probability!
 */
export function calculateMentalDisciplineRisk(player) {
  const d = ensureDetailedAttributes(player);
  const mentalKeys = ['composure', 'vision', 'decisions', 'work_rate', 'determination', 'leadership'];
  const mentalAvg = Math.round(
    mentalKeys.reduce((sum, k) => sum + (Number(d[k]) || 50), 0) / mentalKeys.length
  );
  const composure = Number(d.composure) || 50;
  const decisions = Number(d.decisions) || 50;
  const morale = Number(player?.morale ?? 75);
  const moralePenalty = morale < 45 ? (45 - morale) * 0.25 : 0;

  // Weighted effective mental control (10..99)
  const effectiveMental = clamp(
    mentalAvg * 0.55 + composure * 0.25 + decisions * 0.2 - moralePenalty,
    10,
    99
  );
  const deficit = Math.max(0, 75 - effectiveMental); // 0 when Mental >= 75, up to 65 when Mental = 10

  // Failed tackle card chance: 10% (high Mental) up to 72% (very low Mental)
  const tackleCardChance = clamp(Math.round(10 + deficit * 0.95), 8, 72);
  // Failed non-tackle temper/frustration/dissent card chance: 1% (high Mental) up to 36% (very low Mental)
  const temperCardChance = clamp(Math.round(1 + deficit * 0.52), 1, 36);
  // Portion of cards that become Straight Red: 6% (high Mental) up to 34% (very low Mental)
  const straightRedShare = clamp(0.06 + deficit * 0.0042, 0.06, 0.34);

  let riskTier = 'LOW';
  let riskLabel = 'วินัยดีเยี่ยม (เสี่ยงใบเหลือง/แดงต่ำ)';
  let badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (effectiveMental < 42) {
    riskTier = 'VERY_HIGH';
    riskLabel = 'อารมณ์ร้อนมาก (เสี่ยงใบเหลือง/แดงสูงมาก)';
    badgeClass = 'bg-rose-50 text-rose-700 border-rose-200';
  } else if (effectiveMental < 55) {
    riskTier = 'HIGH';
    riskLabel = 'จิตใจไม่นิ่ง (เสี่ยงใบเหลือง/แดงสูง)';
    badgeClass = 'bg-orange-50 text-orange-700 border-orange-200';
  } else if (effectiveMental < 68) {
    riskTier = 'MEDIUM';
    riskLabel = 'เสี่ยงใบเหลือง/แดงปานกลาง';
    badgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
  }

  return {
    mentalAvg,
    effectiveMental: Math.round(effectiveMental),
    tackleCardChance,
    temperCardChance,
    straightRedShare,
    riskTier,
    riskLabel,
    badgeClass,
  };
}

export function resolveKeyMoment(player, opponentOvr, actionType, option = null, extraMods = {}) {
  const prob = calculateKeyMomentProb(player, opponentOvr, actionType, extraMods);
  const roll = Math.random() * 100;
  const success = roll <= prob.finalProb;

  let playerGoal = 0;
  let playerAssist = 0;
  let opponentGoal = 0;
  let keyAction = null;
  let yellowCard = false;
  let redCard = false;
  let secondYellow = false;
  let commentary = option ? (success ? option.winText : option.loseText) : '';

  if (option) {
    if (success) {
      if (option.outcomeType === 'GOAL') playerGoal = 1;
      else if (option.outcomeType === 'ASSIST') playerAssist = 1;
      else keyAction = option.outcomeType;
    } else if (option.opponentScoresOnFail) {
      opponentGoal = 1;
    }
  }

  // Discipline check scaled by player's Mental attributes (lower Mental => higher Yellow & Red Card risk!)
  if (!success) {
    const discipline = calculateMentalDisciplineRisk(player);
    const currentYellows = extraMods?.currentYellowCards ?? 0;

    if (prob.actionType === 'TACKLE') {
      const defending = getPlayerStat(player, 'defending');
      const defRelief = Math.max(0, (defending - 55) * 0.14);
      const foulRisk = clamp(discipline.tackleCardChance - defRelief, 8, 75);
      const foulRoll = Math.random() * 100;

      if (foulRoll <= foulRisk) {
        const isStraightRed = foulRoll <= foulRisk * discipline.straightRedShare;
        if (isStraightRed) {
          redCard = true;
          commentary = `${commentary ? `${commentary} ` : ''}🟥 ใบแดงโดยตรง! คุณควบคุมอารมณ์ไม่อยู่ เข้าสกัดอันตรายเกินกว่าเหตุ ผู้ตัดสินไล่ออกจากสนามทันที!`;
        } else {
          yellowCard = true;
          if (currentYellows >= 1) {
            secondYellow = true;
            redCard = true;
            commentary = `${commentary ? `${commentary} ` : ''}🟨🟥 ใบเหลืองที่สองเป็นใบแดง! เข้าสกัดช้าเพราะสภาพจิตใจไม่นิ่ง ถูกไล่ออกจากสนาม!`;
          } else {
            commentary = `${commentary ? `${commentary} ` : ''}🟨 ผู้ตัดสินควักใบเหลืองเตือนจากการเข้าสกัดช้า (สภาพจิตใจไม่นิ่ง)!`;
          }
        }
      }
    } else if (discipline.effectiveMental < 68) {
      // Frustration foul / dissent / reckless reaction on failed plays when Mental is low
      const temperRoll = Math.random() * 100;
      if (temperRoll <= discipline.temperCardChance) {
        const isStraightRed = temperRoll <= discipline.temperCardChance * (discipline.straightRedShare * 0.85);
        if (isStraightRed) {
          redCard = true;
          commentary = `${commentary ? `${commentary} ` : ''}🟥 ใบแดงโดยตรง! คุณหัวร้อนควบคุมอารมณ์ไม่อยู่ เล่นนอกเกมใส่คู่แข่งต่อหน้าผู้ตัดสิน!`;
        } else {
          yellowCard = true;
          if (currentYellows >= 1) {
            secondYellow = true;
            redCard = true;
            commentary = `${commentary ? `${commentary} ` : ''}🟨🟥 ใบเหลืองที่สองเป็นใบแดง! หัวร้อนโวยวายใส่ผู้ตัดสินจนถูกไล่ออกจากสนาม!`;
          } else {
            commentary = `${commentary ? `${commentary} ` : ''}🟨 ใบเหลือง! คุณหงุดหงิดจากจังหวะพลาดแล้วไปดึง/โวยวายใส่ผู้ตัดสินเพราะสภาพจิตใจยังไม่นิ่ง`;
          }
        }
      }
    }
  }

  return {
    actionType: prob.actionType,
    chance: prob.finalProb,
    probBreakdown: prob,
    roll: round1(roll),
    success,
    playerGoal,
    playerAssist,
    opponentGoal,
    keyAction,
    yellowCard,
    redCard,
    secondYellow,
    ratingDelta: success ? 0.4 : -0.35,
    commentary,
  };
}

/**
 * 1. Exact Match Rating Calculation (1.0 – 10.0)
 *
 * @param {object} player - Player object with `position`
 * @param {object} matchStats - { goals, assists, keyMomentsSuccess, keyMomentsFail, goalsConceded }
 * @param {string|object} teamResult - 'WIN' | 'DRAW' | 'LOSS' OR { result, goalDiff }
 * @param {number} [goalDiffArg] - Optional goal difference (playerTeamScore - oppTeamScore)
 * @returns {number} Clamped 1.0 - 10.0 rounded to 1 decimal place
 */
export function calculateMatchRating(player, matchStats, teamResult, goalDiffArg = 0) {
  const pos = player?.position || 'CM';
  const goals = matchStats?.goals ?? 0;
  const assists = matchStats?.assists ?? 0;
  const keyMomentsSuccess = matchStats?.keyMomentsSuccess ?? 0;
  const keyMomentsFail = matchStats?.keyMomentsFail ?? 0;
  const goalsConceded = matchStats?.goalsConceded ?? 0;

  const resultStr = typeof teamResult === 'object' ? teamResult.result : teamResult;
  const goalDiff =
    typeof teamResult === 'object' && typeof teamResult.goalDiff === 'number'
      ? teamResult.goalDiff
      : goalDiffArg;

  // 1. Base Rating
  let rating = 6.0;

  // 2. Goals
  const goalWeight = pos === 'ST' || pos === 'LW' || pos === 'RW' ? 1.1 : 1.4;
  rating += goals * goalWeight;

  // 3. Assists
  rating += assists * 0.8;

  // 4. Key Moments
  rating += keyMomentsSuccess * 0.4;
  rating -= keyMomentsFail * 0.35;

  // 5. Clean Sheet / Heavy Conceding (GK & CB only)
  if (pos === 'GK' || pos === 'CB') {
    if (goalsConceded === 0) {
      rating += 0.7;
    } else if (goalsConceded >= 3) {
      rating -= 0.5;
    }
  }

  // 6. Team Result Modifier
  if (resultStr === 'WIN') {
    rating += 0.3;
  } else if (resultStr === 'LOSS') {
    rating -= 0.3;
    if (Math.abs(goalDiff) >= 3) {
      rating -= 0.3;
    }
  }

  // 7. Discipline Penalty (Red Card)
  if (matchStats?.redCard) {
    rating -= 1.5;
  }

  // 8. Clamp [1.0, 10.0] & 1 decimal place
  const clamped = Math.max(1.0, Math.min(10.0, rating));
  return round1(clamped);
}

/**
 * Post-Match Effects on Coach Trust, Morale, MOTM, and Cumulative Season/Career Stats.
 */
export function applyPostMatchEffects(player, rating, matchStats = {}) {
  const goals = matchStats.goals ?? 0;
  const assists = matchStats.assists ?? 0;
  const goalsConceded = matchStats.goalsConceded ?? 1;
  const cleanSheet = goalsConceded === 0 && (player.position === 'GK' || player.position === 'CB');

  let isMotm = false;
  let trustDelta = 0;
  let moraleDelta = 0;

  if (rating >= 8.5) {
    isMotm = true;
    trustDelta = 6;
    moraleDelta = 8;
  } else if (rating >= 7.5) {
    trustDelta = 4;
    moraleDelta = 5;
  } else if (rating >= 6.5) {
    trustDelta = 1;
    moraleDelta = 1;
  } else if (rating < 5.5) {
    trustDelta = -5;
    moraleDelta = -6;
  }

  const prevSeason = player.season_stats || {
    matches: 0,
    goals: 0,
    assists: 0,
    clean_sheets: 0,
    rating_sum: 0,
    avg_rating: 0,
  };
  const prevCareer = player.career_stats || {
    matches: 0,
    goals: 0,
    assists: 0,
    clean_sheets: 0,
  };

  const nextMatches = prevSeason.matches + 1;
  const nextRatingSum = Number((prevSeason.rating_sum + rating).toFixed(2));
  const nextAvgRating = Number((nextRatingSum / nextMatches).toFixed(2));

  const updatedPlayer = {
    ...player,
    coach_trust: clamp((player.coach_trust ?? 50) + trustDelta, 0, 100),
    morale: clamp((player.morale ?? 50) + moraleDelta, 0, 100),
    season_stats: {
      ...prevSeason,
      matches: nextMatches,
      goals: prevSeason.goals + goals,
      assists: prevSeason.assists + assists,
      clean_sheets: prevSeason.clean_sheets + (cleanSheet ? 1 : 0),
      motm: (prevSeason.motm || 0) + (isMotm ? 1 : 0),
      rating_sum: nextRatingSum,
      avg_rating: nextAvgRating,
    },
    career_stats: {
      ...prevCareer,
      matches: prevCareer.matches + 1,
      goals: prevCareer.goals + goals,
      assists: prevCareer.assists + assists,
      clean_sheets: prevCareer.clean_sheets + (cleanSheet ? 1 : 0),
      motm: (prevCareer.motm || 0) + (isMotm ? 1 : 0),
    },
  };

  return {
    updatedPlayer,
    rating,
    isMotm,
    trustDelta,
    moraleDelta,
  };
}

/**
 * 2A. Double Round-Robin Fixture Generator (`generateLeagueFixtures`)
 * Accepts an array of club objects (or IDs) and returns Week 1 .. Week N rounds,
 * where every team plays exactly 1 unique match per round (Home & Away).
 */
export function generateLeagueFixtures(clubs) {
  const teamIds = clubs.map((c) => (typeof c === 'string' ? c : c.id));
  const list = [...teamIds];

  // Handle odd team counts gracefully with a BYE placeholder if ever expanded
  if (list.length % 2 !== 0) {
    list.push(null);
  }

  const n = list.length;
  const half = n / 2;
  const rotating = list.slice(1);
  const firstLegRounds = [];

  for (let round = 0; round < n - 1; round++) {
    const roundTeams = [list[0], ...rotating];
    const fixtures = [];
    for (let i = 0; i < half; i++) {
      const t1 = roundTeams[i];
      const t2 = roundTeams[n - 1 - i];
      if (!t1 || !t2) continue;
      const isEven = (round + i) % 2 === 0;
      fixtures.push({
        home_id: isEven ? t1 : t2,
        away_id: isEven ? t2 : t1,
      });
    }
    firstLegRounds.push({
      week: round + 1,
      round: round + 1,
      fixtures,
    });
    rotating.unshift(rotating.pop());
  }

  const secondLegRounds = firstLegRounds.map((r, idx) => ({
    week: firstLegRounds.length + idx + 1,
    round: firstLegRounds.length + idx + 1,
    fixtures: r.fixtures.map((f) => ({
      home_id: f.away_id,
      away_id: f.home_id,
    })),
  }));

  return [...firstLegRounds, ...secondLegRounds];
}

/**
 * Dynamically maps double round-robin rounds onto the 30-week season calendar.
 * Supports any league size (6, 8, 10, 12, 16, 18, 20, 24 teams) smoothly!
 */
export function buildMatchWeeksForRoundCount(totalRounds, seasonWeeks = 30) {
  if (totalRounds === 18 && seasonWeeks === 30) return LEAGUE_MATCH_WEEKS;
  const cappedRounds = Math.min(totalRounds, seasonWeeks - 1);
  if (cappedRounds <= 0) return [];
  const weeks = [];
  for (let i = 0; i < cappedRounds; i += 1) {
    const w = Math.max(
      2,
      Math.min(seasonWeeks, Math.round(2 + (i * (seasonWeeks - 2)) / Math.max(1, cappedRounds - 1)))
    );
    // Ensure strictly increasing week indices
    const prev = weeks.length > 0 ? weeks[weeks.length - 1] : 1;
    weeks.push(Math.min(seasonWeeks, Math.max(prev + 1, w)));
  }
  return weeks;
}

export function generateLeagueSchedule(leagueId, clubLeagueOverrides = null) {
  const clubs = getClubsByLeague(leagueId, clubLeagueOverrides);
  const league = getLeagueById(leagueId);
  const rounds = generateLeagueFixtures(clubs);
  const seasonWeeks = Math.max(30, league?.season_weeks || rounds.length + 4);
  const matchWeeks = buildMatchWeeksForRoundCount(rounds.length, seasonWeeks);

  const scheduleByWeek = {};
  matchWeeks.forEach((calendarWeek, idx) => {
    if (rounds[idx]) {
      scheduleByWeek[calendarWeek] = {
        round: rounds[idx].round,
        week: calendarWeek,
        fixtures: rounds[idx].fixtures,
      };
    }
  });

  return scheduleByWeek;
}

export function initializeLeagueTable(leagueId, clubLeagueOverrides = null) {
  const clubs = getClubsByLeague(leagueId, clubLeagueOverrides);
  return clubs.map((c) => ({
    club_id: c.id,
    name: c.name,
    short_name: c.short_name,
    primary_color: c.primary_color,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    points: 0,
    form: [],
  }));
}

export function sortLeagueTable(table) {
  return [...table].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return (a.name || a.club_id).localeCompare(b.name || b.club_id, 'th');
  });
}

/**
 * 2B. Poisson Background Match Simulator (`simulateBackgroundMatch`)
 * - homeStrength = homeClub.reputation + 4 (Home Advantage)
 * - awayStrength = awayClub.reputation
 * - diff = (homeStrength - awayStrength) / 15
 * - homeExpected = Math.max(0.4, 1.35 + diff)
 * - awayExpected = Math.max(0.3, 1.15 - diff)
 */
function samplePoissonGoals(lambda) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= Math.random();
  } while (p > L && k < 7);
  return k - 1;
}

export function simulateBackgroundMatch(homeClub, awayClub) {
  const homeStrength = (homeClub?.reputation ?? 70) + 4;
  const awayStrength = awayClub?.reputation ?? 70;
  const diff = (homeStrength - awayStrength) / 15;

  const homeExpected = Math.max(0.4, 1.35 + diff);
  const awayExpected = Math.max(0.3, 1.15 - diff);

  const homeGoals = samplePoissonGoals(homeExpected);
  const awayGoals = samplePoissonGoals(awayExpected);

  return {
    home_id: homeClub?.id ?? null,
    away_id: awayClub?.id ?? null,
    homeGoals,
    awayGoals,
    homeScore: homeGoals,
    awayScore: awayGoals,
    homeExpected: round1(homeExpected),
    awayExpected: round1(awayExpected),
  };
}

function applyResultToRow(row, gf, ga) {
  row.played += 1;
  row.gf += gf;
  row.ga += ga;
  row.gd = row.gf - row.ga;

  if (gf > ga) {
    row.won += 1;
    row.points += 3;
    row.form = [...row.form, 'W'].slice(-5);
  } else if (gf === ga) {
    row.drawn += 1;
    row.points += 1;
    row.form = [...row.form, 'D'].slice(-5);
  } else {
    row.lost += 1;
    row.form = [...row.form, 'L'].slice(-5);
  }
}

/**
 * 2C. League Table Updater & Sorter (`updateLeagueTable`)
 * Updates stats + latest 5-match `form` array and sorts by Points > GD > GF > Name.
 */
export function updateLeagueTable(currentTable, matchResults) {
  const tableMap = new Map(
    currentTable.map((row) => [
      row.club_id,
      {
        ...row,
        form: [...(row.form || [])],
      },
    ])
  );

  for (const match of matchResults) {
    const homeGoals = match.homeGoals ?? match.homeScore ?? 0;
    const awayGoals = match.awayGoals ?? match.awayScore ?? 0;

    const homeRow = tableMap.get(match.home_id);
    const awayRow = tableMap.get(match.away_id);

    if (homeRow && awayRow) {
      applyResultToRow(homeRow, homeGoals, awayGoals);
      applyResultToRow(awayRow, awayGoals, homeGoals);
    }
  }

  return sortLeagueTable(Array.from(tableMap.values()));
}

/**
 * Simulates all other fixtures in the round using `simulateBackgroundMatch`
 * and updates the full standings via `updateLeagueTable`.
 */
export function updateLeagueTableWithRound(leagueTable, roundFixtures, playerClubId, playerMatchResult) {
  const roundResults = [];

  for (const fixture of roundFixtures) {
    const isPlayerFixture = fixture.home_id === playerClubId || fixture.away_id === playerClubId;
    let homeGoals = 0;
    let awayGoals = 0;

    if (isPlayerFixture && playerMatchResult) {
      homeGoals = playerMatchResult.homeGoals ?? playerMatchResult.homeScore ?? 0;
      awayGoals = playerMatchResult.awayGoals ?? playerMatchResult.awayScore ?? 0;
    } else {
      const homeClub = getClubById(fixture.home_id);
      const awayClub = getClubById(fixture.away_id);
      const sim = simulateBackgroundMatch(homeClub, awayClub);
      homeGoals = sim.homeGoals;
      awayGoals = sim.awayGoals;
    }

    roundResults.push({
      home_id: fixture.home_id,
      away_id: fixture.away_id,
      homeGoals,
      awayGoals,
      homeScore: homeGoals,
      awayScore: awayGoals,
      isPlayerFixture,
    });
  }

  const updatedTable = updateLeagueTable(leagueTable, roundResults);
  return {
    updatedTable,
    roundResults,
  };
}

export function getPlayerFixtureForWeek(schedule, week, playerClubId) {
  const roundData = schedule?.[week];
  if (!roundData) return null;
  const fixture = roundData.fixtures.find(
    (f) => f.home_id === playerClubId || f.away_id === playerClubId
  );
  if (!fixture) return null;
  const isHome = fixture.home_id === playerClubId;
  return {
    round: roundData.round,
    week,
    isHome,
    homeClub: getClubById(fixture.home_id),
    awayClub: getClubById(fixture.away_id),
    opponentClub: getClubById(isHome ? fixture.away_id : fixture.home_id),
    allFixtures: roundData.fixtures,
  };
}

export function generateMatchKeyMoments(player, playerClub, opponentClub, isStarter, extraMods = {}) {
  const opponentOvr = getOpponentOvr(opponentClub, player.squad_role);
  const minutesPool = isStarter
    ? [
        Math.floor(Math.random() * 14) + 15,
        Math.floor(Math.random() * 15) + 47,
        Math.floor(Math.random() * 12) + 75,
      ]
    : [
        Math.floor(Math.random() * 10) + 65,
        Math.floor(Math.random() * 9) + 79,
      ];

  const pos = player.position;
  const templates = getKeyMomentTemplatesByPosition(
    pos,
    player,
    playerClub,
    opponentClub,
    opponentOvr,
    extraMods
  );

  const shuffled = [...templates];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const moments = minutesPool.map((minute, idx) => {
    const tpl = shuffled[idx % shuffled.length];
    return {
      ...tpl,
      id: `KM_${idx + 1}_${minute}`,
      minute,
      opponentOvr,
    };
  });

  // Set-Piece Specialist Key Moment (Penalty / Direct Free Kick)
  const shooting = getPlayerStat(player, 'shooting');
  const composure = getPlayerStat(player, 'composure');
  const isSetPieceEligible =
    pos !== 'GK' && ((shooting + composure >= 120) || (player.coach_trust ?? 0) >= 65);

  if (isSetPieceEligible && moments.length > 0 && Math.random() < (isStarter ? 0.65 : 0.45)) {
    const spTemplates = getSetPieceSpecialistTemplates(
      player,
      playerClub,
      opponentClub,
      opponentOvr,
      extraMods
    );
    const chosenSp = spTemplates[Math.floor(Math.random() * spTemplates.length)];
    const targetIdx = moments.length - 1;
    moments[targetIdx] = {
      ...chosenSp,
      id: `KM_SP_${moments[targetIdx].minute}`,
      minute: moments[targetIdx].minute,
      opponentOvr,
    };
  }

  return moments.map((m) => recalculateMomentOptions(player, m, extraMods));
}

function buildOption(player, opponentOvr, actionType, cfg, extraMods = {}) {
  const prob = calculateKeyMomentProb(player, opponentOvr, actionType, extraMods);
  return {
    ...cfg,
    actionType,
    statHint: ACTION_CONFIG[actionType].statHint,
    chance: prob.finalProb,
    probBreakdown: prob,
  };
}

/**
 * Recalculates live probabilities for a Key Moment's options (e.g., after live mentality switch).
 */
export function recalculateMomentOptions(player, moment, extraMods = {}) {
  if (!moment?.options) return moment;
  return {
    ...moment,
    options: moment.options.map((opt) => {
      const prob = calculateKeyMomentProb(player, moment.opponentOvr, opt.actionType, extraMods);
      return {
        ...opt,
        chance: prob.finalProb,
        probBreakdown: prob,
      };
    }),
  };
}

function getSetPieceSpecialistTemplates(player, playerClub, opponentClub, opponentOvr, extraMods = {}) {
  const opp = opponentClub.short_name;
  return [
    {
      zone: 'PENALTY',
      isSetPiece: true,
      setPieceType: 'PENALTY',
      title: `🎯 จุดโทษชี้ชะตา! โค้ชไว้วางใจให้คุณสังหารใส่ ${opp}`,
      description: `เพื่อนร่วมทีม ${playerClub.short_name} ถูกทำฟาวล์ในกรอบเขตโทษ ทั้งสนามเงียบกริบเมื่อคุณวางบอลที่จุด 12 หลา`,
      options: [
        buildOption(
          player,
          opponentOvr,
          'SHOOT',
          {
            id: 'PENALTY_POWER',
            label: 'ซัดเต็มข้อเสียบมุมบนอย่างเฉียบขาด',
            outcomeType: 'GOAL',
            winText: 'GOAL!! ยิงจุดโทษพุ่งแรงเสียบสามเหลี่ยม ผู้รักษาประตูพุ่งถูกทางแต่ปัดไม่ทัน!',
            loseText: 'ยิงแรงเกินไปนิดเดียว บอลพุ่งชนคานกระดอนออกมาอย่างน่าเสียดาย!',
            opponentScoresOnFail: false,
          },
          extraMods
        ),
        buildOption(
          player,
          opponentOvr,
          'PASS',
          {
            id: 'PENALTY_PLACE',
            label: 'แปเล่นทางหลอกหน้าเท้าส่งผู้รักษาประตูพุ่งผิดทาง',
            outcomeType: 'GOAL',
            winText: 'GOAL!! เลือดเย็นสุดๆ แปเล่นทางนิ่มๆ ส่งนายด่านคู่แข่งพุ่งไปคนละทาง!',
            loseText: 'ผู้รักษาประตูยืนนิ่งอ่านทางออก พุ่งรับลูกแปเอาไว้ได้!',
            opponentScoresOnFail: false,
          },
          extraMods
        ),
      ],
    },
    {
      zone: 'FREE_KICK',
      isSetPiece: true,
      setPieceType: 'FREE_KICK',
      title: `🎯 ฟรีคิกหน้ากรอบ 22 หลา! มือสังหารลูกนิ่งประจำทีม`,
      description: `${opp} ตั้งกำแพง 4 คนหน้ากรอบเขตโทษ คุณได้รับสิทธิ์เลือกปั่นทำประตูเองหรือเปิดบอลสูตร`,
      options: [
        buildOption(
          player,
          opponentOvr,
          'SHOOT',
          {
            id: 'FK_CURVE_SHOT',
            label: 'ปั่นโค้งข้ามกำแพงเล็งสามเหลี่ยมเสาแรก',
            outcomeType: 'GOAL',
            winText: 'WORLDIE!! ฟรีคิกโค้งสุดสวยมุดเสียบสามเหลี่ยมอย่างงดงาม กองเชียร์ลุกฮือทั้งสนาม!',
            loseText: 'บอลโค้งข้ามกำแพงแล้วแต่เฉียดเสาออกไปแค่คืบเดียว!',
            opponentScoresOnFail: false,
          },
          extraMods
        ),
        buildOption(
          player,
          opponentOvr,
          'PASS',
          {
            id: 'FK_SET_PLAY',
            label: 'เปิดลูกสูตรโค้งหนีมือผู้รักษาประตูให้เพื่อนโหม่งเสาสอง',
            outcomeType: 'ASSIST',
            winText: 'ลูกสูตรระดับตำรา! เปิดโค้งเข้าหัวเพื่อนเต็มๆ โหม่งตุงตาข่าย รับแอสซิสต์งามๆ!',
            loseText: 'กองหลังคู่แข่งอ่านลูกสูตรออก ชิงโหม่งสกัดทิ้งไปได้ก่อน',
            opponentScoresOnFail: false,
          },
          extraMods
        ),
      ],
    },
  ];
}

function getKeyMomentTemplatesByPosition(pos, player, playerClub, opponentClub, opponentOvr, extraMods = {}) {
  const rawEvents = getPositionRawEvents(pos, playerClub, opponentClub);
  return rawEvents.map((ev) => ({
    zone: ev.zone,
    title: ev.title,
    description: ev.description,
    options: ev.options.map((o) =>
      buildOption(
        player,
        opponentOvr,
        o.actionType,
        {
          id: o.id,
          label: o.label,
          outcomeType: o.outcomeType,
          winText: o.winText,
          loseText: o.loseText,
          opponentScoresOnFail: Boolean(o.opponentScoresOnFail),
        },
        extraMods
      )
    ),
  }));
}

export function resolveMatchKeyMoment(player, moment, optionId, extraMods = {}) {
  const option = moment.options.find((o) => o.id === optionId) || moment.options[0];
  const res = resolveKeyMoment(player, moment.opponentOvr, option.actionType, option, extraMods);

  return {
    ...res,
    momentId: moment.id,
    minute: moment.minute,
    optionLabel: option.label,
  };
}

function getFormationBase(tacticStyle, isAway = false, mentalityShift = 0) {
  // Base coordinates assume attacking left -> right (Home); mirror for Away
  let base = [
    [7, 50],
    [22, 18], [20, 40], [20, 60], [22, 82],
    [40, 26], [38, 50], [40, 74],
    [58, 22], [62, 50], [58, 78],
  ];

  if (tacticStyle === 'HIGH_PRESS') {
    base = [
      [8, 50],
      [30, 16], [28, 39], [28, 61], [30, 84],
      [48, 25], [46, 50], [48, 75],
      [66, 20], [70, 50], [66, 80],
    ];
  } else if (tacticStyle === 'POSSESSION') {
    base = [
      [8, 50],
      [26, 13], [22, 38], [22, 62], [26, 87],
      [43, 30], [39, 50], [43, 70],
      [60, 24], [63, 50], [60, 76],
    ];
  } else if (tacticStyle === 'WING_PLAY') {
    base = [
      [7, 50],
      [26, 14], [21, 39], [21, 61], [26, 86],
      [41, 32], [38, 50], [41, 68],
      [63, 12], [64, 50], [63, 88],
    ];
  } else if (tacticStyle === 'COUNTER_ATTACK') {
    base = [
      [7, 50],
      [16, 18], [15, 40], [15, 60], [16, 82],
      [31, 24], [30, 50], [31, 76],
      [52, 22], [58, 50], [52, 78],
    ];
  } else if (tacticStyle === 'DIRECT') {
    base = [
      [7, 50],
      [21, 18], [19, 39], [19, 61], [21, 82],
      [39, 18], [38, 42], [38, 58],
      [58, 36], [65, 52], [56, 76],
    ];
  }

  return base.map(([x, y], idx) => {
    const shiftedX = idx === 0 ? x : clamp(x + mentalityShift, 12, 86);
    return isAway ? [100 - shiftedX, y] : [shiftedX, y];
  });
}

export function generateRadarSnapshot(minute, zoneHint = null, isPlayerHome = true, tacticStyle = null) {
  let ballX = 50 + (Math.random() * 52 - 26);
  let ballY = 50 + (Math.random() * 64 - 32);

  if (zoneHint === 'PENALTY') {
    ballX = isPlayerHome ? 88 : 12;
    ballY = 50;
  } else if (zoneHint === 'FREE_KICK') {
    ballX = isPlayerHome ? 78 : 22;
    ballY = 44;
  } else if (zoneHint === 'CORNER') {
    ballX = isPlayerHome ? 96 : 4;
    ballY = 8;
  } else if (zoneHint === 'ATT_BOX') {
    ballX = isPlayerHome ? 84 : 16;
    ballY = 42 + Math.random() * 16;
  } else if (zoneHint === 'DEF_BOX') {
    ballX = isPlayerHome ? 16 : 84;
    ballY = 42 + Math.random() * 16;
  } else if (zoneHint === 'WING') {
    ballX = isPlayerHome ? 74 : 26;
    ballY = Math.random() < 0.5 ? 16 : 84;
  } else if (zoneHint === 'MIDFIELD') {
    ballX = isPlayerHome ? 60 : 40;
    ballY = 35 + Math.random() * 30;
  }

  const homeTactic =
    typeof tacticStyle === 'string'
      ? isPlayerHome
        ? tacticStyle
        : null
      : tacticStyle?.homeTactic || null;
  const awayTactic =
    typeof tacticStyle === 'string'
      ? !isPlayerHome
        ? tacticStyle
        : null
      : tacticStyle?.awayTactic || null;
  const mentalityShift =
    typeof tacticStyle === 'object' && tacticStyle?.mentality
      ? MENTALITY_PROFILES[tacticStyle.mentality]?.lineShiftX ?? 0
      : 0;

  const shiftX = (ballX - 50) * 0.24;
  const shiftY = (ballY - 50) * 0.14;

  const homeBase = getFormationBase(homeTactic, false, isPlayerHome ? mentalityShift : 0);
  const awayBase = getFormationBase(awayTactic, true, !isPlayerHome ? mentalityShift : 0);

  const jitter = () => (Math.random() - 0.5) * 5;

  const homePlayers = homeBase.map(([x, y], i) => ({
    x: i === 0 ? 7 : clamp(x + shiftX + jitter(), 12, 90),
    y: i === 0 ? clamp(50 + shiftY * 0.4, 38, 62) : clamp(y + shiftY + jitter(), 8, 92),
  }));

  const awayPlayers = awayBase.map(([x, y], i) => ({
    x: i === 0 ? 93 : clamp(x + shiftX + jitter(), 10, 88),
    y: i === 0 ? clamp(50 + shiftY * 0.4, 38, 62) : clamp(y + shiftY + jitter(), 8, 92),
  }));

  return {
    minute,
    ball: { x: clamp(ballX, 4, 96), y: clamp(ballY, 6, 94) },
    homePlayers,
    awayPlayers,
  };
}

export function getPlayerDotIndex(position) {
  switch (position) {
    case 'GK':
      return 0;
    case 'CB':
      return 2;
    case 'CM':
      return 6;
    case 'LW':
      return 8;
    case 'ST':
      return 9;
    case 'RW':
      return 10;
    default:
      return 6;
  }
}

export function simulateBackgroundTick(minute, homeClub, awayClub, isPlayerHome, mentality = 'BALANCED') {
  const mentalityProfile = MENTALITY_PROFILES[mentality] || MENTALITY_PROFILES.BALANCED;
  const homeFactor = isPlayerHome ? mentalityProfile.teamGoalFactor : mentalityProfile.oppGoalFactor;
  const awayFactor = isPlayerHome ? mentalityProfile.oppGoalFactor : mentalityProfile.teamGoalFactor;

  const homeStrength = (homeClub.reputation + 4) * homeFactor;
  const awayStrength = awayClub.reputation * awayFactor;
  const totalStr = homeStrength + awayStrength;

  const avgTempoFactor = (homeFactor + awayFactor) / 2;
  const aiGoalRoll = Math.random();
  if (aiGoalRoll < 0.045 * avgTempoFactor) {
    const homeScores = Math.random() < homeStrength / totalStr;
    const scorerTeam = homeScores ? homeClub : awayClub;
    return {
      minute,
      type: 'GOAL',
      homeGoal: homeScores ? 1 : 0,
      awayGoal: homeScores ? 0 : 1,
      text: `⚽ ประตู! ${scorerTeam.name} ต่อบอลเจาะแนวรับก่อนซัดเข้าไปอย่างเฉียบคม!`,
      zone: homeScores === isPlayerHome ? 'ATT_BOX' : 'DEF_BOX',
    };
  }

  const ambientTexts = [
    `เกมแดนกลางสู้กันสนุก ${homeClub.short_name} พยายามเซ็ตบอลตามแผน "${homeClub.tactic_label || 'สมดุล'}"`,
    `${awayClub.short_name} ไล่บีบจังหวะตามสไตล์ "${awayClub.tactic_label || 'เพรสซิ่ง'}" หวังตัดบอลโต้กลับ`,
    `จังหวะเปิดบอลริมเส้นของ ${homeClub.short_name} แต่แนวรับยังโหม่งเคลียร์ไว้ได้`,
    `ผู้ตัดสินเป่าฟาวล์กลางสนาม หลังมีการเข้าปะทะหนัก`,
    `${awayClub.short_name} ลองยิงไกลนอกกรอบ แต่บอลหลุดเสาออกไป`,
    `ทั้งสองทีมสลับกันครองบอล จังหวะเกมเริ่มเปิดมากขึ้น`,
  ];

  return {
    minute,
    type: 'INFO',
    homeGoal: 0,
    awayGoal: 0,
    text: ambientTexts[Math.floor(Math.random() * ambientTexts.length)],
    zone: null,
  };
}

/**
 * Finalizes the player's match using `calculateMatchRating`, `applyPostMatchEffects`,
 * fatigue/fitness updates, discipline effects, and unified 3-tier post-match `checkInjury`.
 */
export function finalizePlayerMatch({
  player,
  isHome,
  homeScore,
  awayScore,
  goals = 0,
  assists = 0,
  keyMomentsSuccess = 0,
  keyMomentsFail = 0,
  yellowCards = 0,
  redCard = false,
  mentality = 'BALANCED',
  played,
  isStarter,
}) {
  const playerTeamScore = isHome ? homeScore : awayScore;
  const oppTeamScore = isHome ? awayScore : homeScore;
  const goalDiff = playerTeamScore - oppTeamScore;
  const result = goalDiff > 0 ? 'WIN' : goalDiff === 0 ? 'DRAW' : 'LOSS';

  if (!played) {
    return {
      updatedPlayer: {
        ...player,
        morale: clamp(player.morale - 3, 0, 100),
      },
      matchRating: null,
      isMotm: false,
      trustDelta: 0,
      moraleDelta: -3,
      yellowCards: 0,
      redCard: false,
      suspendedWeeks: 0,
      injuryOccurred: false,
      injuryWeeks: 0,
      injuryResult: null,
      result,
      goalDiff,
    };
  }

  const matchStats = {
    goals,
    assists,
    keyMomentsSuccess,
    keyMomentsFail,
    goalsConceded: oppTeamScore,
    yellowCards,
    redCard,
  };

  const matchRating = calculateMatchRating(player, matchStats, result, goalDiff);
  const effects = applyPostMatchEffects(player, matchRating, matchStats);

  const mentalityFatigue = MENTALITY_PROFILES[mentality]?.fatigueDelta ?? 0;
  const matchFatigue = Math.max(4, (isStarter ? 18 : 10) + mentalityFatigue);
  const matchFitnessDrop = isStarter ? 10 : 5;
  const redCardTrustPenalty = redCard ? -6 : 0;

  let updatedPlayer = {
    ...effects.updatedPlayer,
    coach_trust: clamp((effects.updatedPlayer.coach_trust ?? 50) + redCardTrustPenalty, 0, 100),
    fatigue: clamp(player.fatigue + matchFatigue, 0, 100),
    fitness: clamp(player.fitness - matchFitnessDrop, 15, 100),
  };

  const injuryResult = checkInjury(updatedPlayer, 'NORMAL');
  if (injuryResult.injured) {
    updatedPlayer = applyInjuryToPlayer(updatedPlayer, injuryResult);
  }

  return {
    updatedPlayer,
    matchRating,
    isMotm: effects.isMotm,
    trustDelta: effects.trustDelta + redCardTrustPenalty,
    moraleDelta: effects.moraleDelta,
    yellowCards,
    redCard,
    suspendedWeeks: redCard ? 1 : 0,
    injuryOccurred: injuryResult.injured,
    injuryWeeks: injuryResult.weeks,
    injuryResult,
    result,
    goalDiff,
  };
}
