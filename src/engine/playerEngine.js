/**
 * Pure functions for Player creation, OVR rating, and valuation.
 */

import { CURRENCY_SCALES, FAMILY_BACKGROUNDS, getCountryById } from '../data/mockDatabase.js';
import { getDifficultyConfig } from './difficultyEngine.js';
import { enforcePointBuyBounds } from '../lib/antiCheat.js';
import {
  SUB_ATTRIBUTE_META,
  deriveDetailedFromCore,
  ensureDetailedStatProgress,
  syncCoreFromDetailed,
} from './detailedAttributes.js';

export function getCurrencyScale(nationalityId = 'THA') {
  const country = getCountryById(nationalityId || 'THA');
  return CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[country?.id] ?? 1;
}

export function scaleAmountByCurrency(thbAmount, nationalityId = 'THA', step = 50) {
  const scale = getCurrencyScale(nationalityId);
  if (scale === 1) return Math.round(thbAmount);
  return Math.max(step, Math.round((thbAmount * scale) / step) * step);
}

export const POSITION_WEIGHTS = {
  ST: { shooting: 0.30, pace: 0.20, physical: 0.16, dribbling: 0.14, composure: 0.12, passing: 0.08, defending: 0.0 },
  CF: { shooting: 0.24, dribbling: 0.22, passing: 0.18, pace: 0.14, composure: 0.14, physical: 0.08, defending: 0.0 },
  LF: { shooting: 0.24, pace: 0.24, dribbling: 0.22, passing: 0.12, composure: 0.10, physical: 0.08, defending: 0.0 },
  RF: { shooting: 0.24, pace: 0.24, dribbling: 0.22, passing: 0.12, composure: 0.10, physical: 0.08, defending: 0.0 },
  LW: { pace: 0.26, dribbling: 0.24, shooting: 0.18, passing: 0.16, composure: 0.10, physical: 0.06, defending: 0.0 },
  RW: { pace: 0.26, dribbling: 0.24, passing: 0.18, shooting: 0.16, composure: 0.10, physical: 0.06, defending: 0.0 },
  CAM: { passing: 0.26, dribbling: 0.24, composure: 0.18, shooting: 0.16, pace: 0.10, physical: 0.06, defending: 0.0 },
  LM: { pace: 0.22, passing: 0.22, dribbling: 0.20, physical: 0.14, shooting: 0.10, composure: 0.08, defending: 0.04 },
  CM: { passing: 0.26, dribbling: 0.18, composure: 0.16, physical: 0.14, defending: 0.14, pace: 0.06, shooting: 0.06 },
  RM: { pace: 0.22, passing: 0.22, dribbling: 0.20, physical: 0.14, shooting: 0.10, composure: 0.08, defending: 0.04 },
  CDM: { defending: 0.26, physical: 0.20, passing: 0.20, composure: 0.16, dribbling: 0.10, pace: 0.08, shooting: 0.0 },
  LWB: { pace: 0.22, defending: 0.22, physical: 0.18, passing: 0.18, dribbling: 0.12, composure: 0.08, shooting: 0.0 },
  RWB: { pace: 0.22, defending: 0.22, physical: 0.18, passing: 0.18, dribbling: 0.12, composure: 0.08, shooting: 0.0 },
  LB: { defending: 0.28, pace: 0.22, physical: 0.18, passing: 0.14, composure: 0.10, dribbling: 0.08, shooting: 0.0 },
  CB: { defending: 0.32, physical: 0.26, composure: 0.16, pace: 0.14, passing: 0.12, dribbling: 0.0, shooting: 0.0 },
  RB: { defending: 0.28, pace: 0.22, physical: 0.18, passing: 0.14, composure: 0.10, dribbling: 0.08, shooting: 0.0 },
  GK: { defending: 0.40, composure: 0.26, physical: 0.18, passing: 0.12, pace: 0.04, dribbling: 0.0, shooting: 0.0 },
};

const POSITION_BASE_STATS = {
  ST: { pace: 52, shooting: 55, passing: 44, dribbling: 50, defending: 28, physical: 49, determination: 52, composure: 49 },
  LW: { pace: 56, shooting: 50, passing: 48, dribbling: 55, defending: 30, physical: 44, determination: 52, composure: 47 },
  RW: { pace: 56, shooting: 49, passing: 50, dribbling: 54, defending: 30, physical: 44, determination: 52, composure: 47 },
  CM: { pace: 48, shooting: 45, passing: 55, dribbling: 51, defending: 48, physical: 49, determination: 53, composure: 52 },
  CB: { pace: 47, shooting: 31, passing: 45, dribbling: 38, defending: 56, physical: 55, determination: 53, composure: 50 },
  GK: { pace: 40, shooting: 24, passing: 46, dribbling: 32, defending: 56, physical: 52, determination: 53, composure: 54 },
};

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function calculateOVR(attributes, position) {
  const weights = POSITION_WEIGHTS[position] || POSITION_WEIGHTS.CM;
  let total = 0;
  for (const [stat, weight] of Object.entries(weights)) {
    total += (attributes[stat] ?? 45) * weight;
  }
  // Small determination contribution for realism
  total = total * 0.96 + (attributes.determination ?? 50) * 0.04;
  return clamp(total, 1, 99);
}

export function generateInitialAttributes(position, familyBackgroundId) {
  const base = POSITION_BASE_STATS[position] || POSITION_BASE_STATS.CM;
  const bg = FAMILY_BACKGROUNDS.find((f) => f.id === familyBackgroundId) || FAMILY_BACKGROUNDS[1];

  const attrs = {};
  for (const key of Object.keys(base)) {
    const variance = Math.floor(Math.random() * 9) - 4; // -4 to +4
    const mod = bg.stat_modifiers[key] || 0;
    attrs[key] = clamp(base[key] + variance + mod, 22, 72);
  }

  // Ensure initial OVR for a 15-year-old stays strictly within realistic 45-55 range
  let ovr = calculateOVR(attrs, position);
  let guard = 0;
  while ((ovr < 45 || ovr > 55) && guard < 12) {
    const step = ovr < 45 ? 2 : -2;
    const weights = POSITION_WEIGHTS[position] || POSITION_WEIGHTS.CM;
    for (const [stat, w] of Object.entries(weights)) {
      if (w >= 0.14) {
        attrs[stat] = clamp(attrs[stat] + step, 25, 70);
      }
    }
    ovr = calculateOVR(attrs, position);
    guard += 1;
  }

  return attrs;
}

export const POINT_BUY_MIN_STAT = 30;
export const POINT_BUY_MAX_STAT = 75;
export const POINT_BUY_BUDGET = 40;

/**
 * Returns balanced base attributes for Point-Buy customization (before allocating 40 bonus points).
 */
export function getPositionPointBuyBase(position) {
  const bases = {
    ST: { pace: 46, shooting: 48, passing: 40, dribbling: 44, defending: 30, physical: 44, determination: 46, composure: 44 },
    CF: { pace: 45, shooting: 46, passing: 44, dribbling: 47, defending: 32, physical: 42, determination: 46, composure: 46 },
    LF: { pace: 48, shooting: 46, passing: 42, dribbling: 47, defending: 30, physical: 41, determination: 46, composure: 44 },
    RF: { pace: 48, shooting: 46, passing: 42, dribbling: 47, defending: 30, physical: 41, determination: 46, composure: 44 },
    LW: { pace: 50, shooting: 44, passing: 42, dribbling: 48, defending: 30, physical: 40, determination: 46, composure: 42 },
    RW: { pace: 50, shooting: 44, passing: 44, dribbling: 48, defending: 30, physical: 40, determination: 46, composure: 42 },
    CAM: { pace: 43, shooting: 43, passing: 49, dribbling: 48, defending: 34, physical: 40, determination: 46, composure: 47 },
    LM: { pace: 47, shooting: 40, passing: 46, dribbling: 46, defending: 38, physical: 43, determination: 46, composure: 43 },
    CM: { pace: 43, shooting: 40, passing: 48, dribbling: 45, defending: 42, physical: 44, determination: 46, composure: 46 },
    RM: { pace: 47, shooting: 40, passing: 46, dribbling: 46, defending: 38, physical: 43, determination: 46, composure: 43 },
    CDM: { pace: 41, shooting: 35, passing: 46, dribbling: 42, defending: 48, physical: 48, determination: 47, composure: 46 },
    LWB: { pace: 47, shooting: 35, passing: 44, dribbling: 43, defending: 45, physical: 46, determination: 46, composure: 43 },
    RWB: { pace: 47, shooting: 35, passing: 44, dribbling: 43, defending: 45, physical: 46, determination: 46, composure: 43 },
    LB: { pace: 46, shooting: 33, passing: 42, dribbling: 40, defending: 48, physical: 46, determination: 46, composure: 44 },
    CB: { pace: 42, shooting: 30, passing: 40, dribbling: 34, defending: 50, physical: 49, determination: 46, composure: 45 },
    RB: { pace: 46, shooting: 33, passing: 42, dribbling: 40, defending: 48, physical: 46, determination: 46, composure: 44 },
    GK: { pace: 36, shooting: 30, passing: 41, dribbling: 32, defending: 50, physical: 46, determination: 46, composure: 48 },
  };
  return { ...(bases[position] || bases.CM) };
}

/**
 * Randomly distributes POINT_BUY_BUDGET points across attributes favoring the position's key stats.
 */
export function generatePointBuyAttributes(position, budget = POINT_BUY_BUDGET) {
  const attrs = getPositionPointBuyBase(position);
  const weights = POSITION_WEIGHTS[position] || POSITION_WEIGHTS.CM;
  const keys = Object.keys(attrs);
  let remaining = budget;

  while (remaining > 0) {
    // Weighted pick toward position's important stats + determination
    const weightedKeys = keys.filter((k) => attrs[k] < POINT_BUY_MAX_STAT);
    if (weightedKeys.length === 0) break;

    const pick =
      Math.random() < 0.72
        ? weightedKeys.reduce((acc, k) => {
            const w = (weights[k] || 0.04) + (k === 'determination' ? 0.08 : 0);
            return acc;
          }, weightedKeys[Math.floor(Math.random() * weightedKeys.length)])
        : weightedKeys[Math.floor(Math.random() * weightedKeys.length)];

    // Actual weighted random selection
    const totalWeight = weightedKeys.reduce(
      (sum, k) => sum + ((weights[k] || 0.05) + (k === 'determination' ? 0.08 : 0.03)),
      0
    );
    let r = Math.random() * totalWeight;
    let chosen = pick;
    for (const k of weightedKeys) {
      r -= (weights[k] || 0.05) + (k === 'determination' ? 0.08 : 0.03);
      if (r <= 0) {
        chosen = k;
        break;
      }
    }

    attrs[chosen] += 1;
    remaining -= 1;
  }

  return attrs;
}

export function getPositionDetailedPointBuyBase(position) {
  const coreBase = getPositionPointBuyBase(position);
  const derived = deriveDetailedFromCore(coreBase, position);
  const clamped = {};
  for (const key of Object.keys(derived)) {
    clamped[key] = clamp(derived[key], POINT_BUY_MIN_STAT, POINT_BUY_MAX_STAT);
  }
  return clamped;
}

export function generateDetailedPointBuyAttributes(position, budget = POINT_BUY_BUDGET * 3) {
  const attrs = getPositionDetailedPointBuyBase(position);
  const weights = POSITION_WEIGHTS[position] || POSITION_WEIGHTS.CM;
  const keys = Object.keys(attrs);
  let remaining = Math.max(0, Math.round(budget));

  while (remaining > 0) {
    const eligible = keys.filter((k) => attrs[k] < POINT_BUY_MAX_STAT);
    if (eligible.length === 0) break;

    const totalWeight = eligible.reduce((sum, k) => {
      const parent = SUB_ATTRIBUTE_META[k]?.parent;
      const w = (weights[parent] || 0.05) + (parent === 'determination' ? 0.06 : 0.02);
      return sum + w;
    }, 0);

    let r = Math.random() * totalWeight;
    let chosen = eligible[0];
    for (const k of eligible) {
      const parent = SUB_ATTRIBUTE_META[k]?.parent;
      r -= (weights[parent] || 0.05) + (parent === 'determination' ? 0.06 : 0.02);
      if (r <= 0) {
        chosen = k;
        break;
      }
    }

    attrs[chosen] += 1;
    remaining -= 1;
  }

  return attrs;
}

export function createNewPlayer({
  name,
  position,
  preferred_foot = 'RIGHT',
  family_background = 'MIDDLE',
  nationality_id = 'THA',
  region_country_id = null,
  favorite_clubs = [],
  difficulty = 'REALISTIC',
  attributes = null,
  detailed_attributes = null,
  avatar = null,
}) {
  const moneyCountryId = region_country_id || nationality_id || 'ENG';
  const diffCfg = getDifficultyConfig(difficulty);
  const maxDetailedBudget = (diffCfg.pointBuyBudget || POINT_BUY_BUDGET) * 3;
  const baseDetailed = getPositionDetailedPointBuyBase(position);
  const rawDetailed =
    detailed_attributes ||
    deriveDetailedFromCore(attributes || generatePointBuyAttributes(position, diffCfg.pointBuyBudget || POINT_BUY_BUDGET), position);
  const finalDetailed = enforcePointBuyBounds(
    rawDetailed,
    baseDetailed,
    maxDetailedBudget,
    POINT_BUY_MIN_STAT,
    POINT_BUY_MAX_STAT
  );
  const finalAttrs = syncCoreFromDetailed(finalDetailed);
  const initialDetailedProgress = ensureDetailedStatProgress({});

  return {
    name: name.trim(),
    age: 15,
    nationality_id,
    position,
    preferred_foot,
    family_background,
    difficulty,
    avatar,
    favorite_clubs: Array.isArray(favorite_clubs) ? favorite_clubs.slice(0, 3) : [],
    detailed_attributes: finalDetailed,
    detailed_stat_progress: initialDetailedProgress,

    // Status
    club_id: null,
    squad_role: 'TRIALIST',
    money: scaleAmountByCurrency(15000, moneyCountryId, 50),
    morale: 78,
    fitness: 92,
    fatigue: 10,
    coach_trust: 0,
    school_grade: 75,
    injury_weeks: 0,
    injury_info: null,
    grounded_weeks: 0,

    // Phase 2: Contracts, Transfers, Discipline, Media & Life Sim
    contract: null,
    agent_id: 'FAMILY',
    loan_from_club_id: null,
    transfer_listed: false,
    suspended_weeks: 0,
    media_hype: 15,
    reputation: 12,
    followers: 250,
    social_feed: [],
    team_chemistry: 68,
    dilemma_cooldown: 0,
    last_dilemma_id: null,
    recent_headlines: [],

    // Phase 3: Lifestyle/Investments, Trophies & National Team / World Cup
    lifestyle: {
      tierId: 'BUDGET',
      ownedItems: [],
      investments: {},
      totalPassiveIncomeEarned: 0,
      lastWeeklyCashflow: {
        livingCost: 0,
        passiveIncome: 0,
        portfolioDelta: 0,
        marketMood: 'NEUTRAL',
      },
    },
    trophies: {
      club: [],
      individual: [],
      international: [],
    },
    international: {
      caps: 0,
      goals: 0,
      assists: 0,
      qualifiersPlayed: 0,
      qualifierWins: 0,
      qualifierPoints: 0,
      worldCupsPlayed: 0,
      bestFinish: null,
      lastCallUpSeason: null,
      recentCapsLog: [],
      worldCupHistory: [],
    },

    // Core attributes (1-99)
    attributes: finalAttrs,

    // Decimal XP progress towards next +1 attribute point
    stat_progress: {
      pace: 0,
      shooting: 0,
      passing: 0,
      dribbling: 0,
      defending: 0,
      physical: 0,
      determination: 0,
      composure: 0,
    },

    // Current season stats
    season_stats: {
      matches: 0,
      goals: 0,
      assists: 0,
      clean_sheets: 0,
      yellow_cards: 0,
      avg_rating: 0,
      rating_sum: 0,
    },

    // Career totals & history
    career_stats: {
      matches: 0,
      goals: 0,
      assists: 0,
      clean_sheets: 0,
    },
    history: [],
  };
}

export function calculateMarketValue(player) {
  const ovr = calculateOVR(player.attributes, player.position);
  const roleMultiplier =
    player.squad_role === 'FIRST_TEAM'
      ? 4.5
      : player.squad_role === 'U19'
        ? 1.9
        : player.squad_role === 'U17'
          ? 1.0
          : 0.4;
  const agePotential = Math.max(0.7, 1.4 - (player.age - 15) * 0.06);
  const fameMultiplier = 1 + ((player.reputation ?? 12) / 100) * 0.35;
  const baseVal = Math.pow(Math.max(1, ovr - 35), 2.15) * 140;
  const raw = baseVal * roleMultiplier * agePotential * fameMultiplier;
  const scale = getCurrencyScale(player?.nationality_id);
  if (scale === 1) {
    // Round to nearest 5,000 THB (exact Phase 1-2 behavior for Thailand)
    return Math.max(25000, Math.round(raw / 5000) * 5000);
  }
  // Scale cleanly for EUR / GBP / other currencies
  return Math.max(2500, Math.round((raw * scale) / 500) * 500);
}

export function formatCurrency(amount, symbol = '฿') {
  return `${symbol}${Math.round(amount || 0).toLocaleString('th-TH')}`;
}
