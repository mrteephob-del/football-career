/**
 * Pure functions for Pro Contracts, Net Weekly Income (Tax & Agent Fee),
 * and 3-Round Interactive Contract Negotiation.
 */

import { CURRENCY_SCALES, getCountryById, getLeagueById } from '../data/mockDatabase.js';
import { calculateMarketValue, calculateOVR, clamp } from './playerEngine.js';

export const SQUAD_STATUS_META = {
  YOUTH: {
    id: 'YOUTH',
    label: 'เยาวชนอะคาเดมี่',
    english: 'Youth Prospect',
    wageMultiplier: 1.0,
    trustBaseline: 45,
  },
  ROTATION: {
    id: 'ROTATION',
    label: 'ตัวหมุนเวียน',
    english: 'Rotation',
    wageMultiplier: 0.92,
    trustBaseline: 50,
  },
  STARTER: {
    id: 'STARTER',
    label: 'ตัวจริงสม่ำเสมอ',
    english: 'Regular Starter',
    wageMultiplier: 1.08,
    trustBaseline: 62,
  },
  KEY_PLAYER: {
    id: 'KEY_PLAYER',
    label: 'กำลังหลักของทีม',
    english: 'Key Player',
    wageMultiplier: 1.26,
    trustBaseline: 72,
  },
};

const SQUAD_STATUS_RANK = {
  YOUTH: 0,
  ROTATION: 1,
  STARTER: 2,
  KEY_PLAYER: 3,
};

const AGENT_NEGOTIATION_BONUS = {
  FAMILY: 0.0,
  REGIONAL: 0.12,
  SUPER_AGENT: 0.24,
};

function roundToStep(value, step) {
  return Math.round(value / step) * step;
}

/**
 * Builds the default initial contract when signing with a club (trial or promotion).
 */
export function createInitialContract(club, squadRole = 'U17') {
  const baseAllowance = club?.weekly_allowance ?? (squadRole === 'FIRST_TEAM' ? 10000 : 1200);
  const isPro = squadRole === 'FIRST_TEAM';

  const gross_wage = isPro
    ? roundToStep(baseAllowance, 100)
    : squadRole === 'U19'
      ? roundToStep(baseAllowance * 1.45, 100)
      : roundToStep(baseAllowance, 100);

  const squad_status = isPro ? 'ROTATION' : 'YOUTH';
  const years_left = isPro ? 2 : 1;
  const goal_bonus = isPro
    ? Math.max(500, roundToStep(gross_wage * 0.15, 100))
    : squadRole === 'U19'
      ? 300
      : 0;
  const release_clause = isPro
    ? Math.max(250000, roundToStep(gross_wage * 30 * 6, 25000))
    : squadRole === 'U19'
      ? Math.max(100000, roundToStep(gross_wage * 30 * 3, 25000))
      : 0;

  return {
    club_id: club?.id ?? null,
    gross_wage,
    signing_bonus: 0,
    goal_bonus,
    release_clause,
    squad_status,
    years_left,
    is_pro: isPro,
  };
}

/**
 * Calculates weekly take-home pay after country income tax and agent commission.
 */
export function calculateNetWeeklyIncome(player, club, country = null, agent = null) {
  const resolvedCountry =
    country ||
    getCountryById(
      (club?.league_id ? getLeagueById(club.league_id)?.country_id : null) ||
        player?.nationality_id ||
        'THA'
    );

  const fallbackContract = createInitialContract(club, player?.squad_role || 'U17');
  const grossWage = Math.max(0, Math.round(player?.contract?.gross_wage ?? fallbackContract.gross_wage));

  const taxRate = resolvedCountry?.tax_rate ?? 0.15;
  const agentRate = agent?.commission_rate ?? 0;

  const taxAmount = Math.round(grossWage * taxRate);
  const agentFee = Math.round(grossWage * agentRate);
  const netWage = Math.max(0, grossWage - taxAmount - agentFee);

  return {
    grossWage,
    taxRate,
    taxAmount,
    agentRate,
    agentFee,
    netWage,
    currencySymbol: resolvedCountry?.currency_symbol ?? '฿',
    countryName: resolvedCountry?.name ?? 'ประเทศไทย',
    countryId: resolvedCountry?.id ?? 'THA',
  };
}

/**
 * Generates a realistic contract offer (either renewal or new transfer offer)
 * anchored to club reputation, player OVR, market value, and recent form.
 */
export function generateContractOffer(player, club, isRenewal = false) {
  const ovr = calculateOVR(player.attributes, player.position);
  const marketValue = calculateMarketValue(player);
  const clubRep = club?.reputation ?? 70;
  const clubLeague = club?.league_id ? getLeagueById(club.league_id) : null;
  const isYouthLeague = clubLeague ? clubLeague.type === 'YOUTH' : club?.league_id === 'THA_YOUTH_1';
  const countryId = clubLeague?.country_id || player?.nationality_id || 'THA';
  const country = getCountryById(countryId);
  const scale = CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[countryId] ?? 1;
  const baseAllowance = club?.weekly_allowance ?? (isYouthLeague ? 1500 : 10000);

  // Determine squad status based on player OVR vs club reputation benchmark
  let squad_status = 'ROTATION';
  if (isYouthLeague) {
    squad_status = ovr >= 60 ? 'KEY_PLAYER' : ovr >= 54 ? 'STARTER' : 'ROTATION';
  } else {
    const benchmark = clubRep * 0.78;
    if (ovr >= benchmark + 4) {
      squad_status = 'KEY_PLAYER';
    } else if (ovr >= benchmark - 3) {
      squad_status = 'STARTER';
    } else {
      squad_status = 'ROTATION';
    }
  }

  const statusMeta = SQUAD_STATUS_META[squad_status] || SQUAD_STATUS_META.ROTATION;
  const ovrFactor = clamp(0.85 + (ovr - clubRep * 0.72) * 0.025, 0.75, 1.65);
  const avgRating = player.season_stats?.avg_rating || 0;
  const formBonus = avgRating > 0 ? clamp((avgRating - 6.6) * 0.08, -0.06, 0.18) : 0;
  const renewalBump = isRenewal ? 1.08 : 1.0;

  const wageStep = scale === 1 ? 100 : 50;
  const minWage = isYouthLeague ? (scale === 1 ? 1200 : 300) : scale === 1 ? 6000 : 2500;
  let gross_wage = Math.max(
    minWage,
    roundToStep(baseAllowance * ovrFactor * statusMeta.wageMultiplier * (1 + formBonus) * renewalBump, wageStep)
  );

  // On renewal, avoid offering a pay cut when player performed solidly
  if (isRenewal && player.contract?.gross_wage && (avgRating >= 6.7 || player.coach_trust >= 60)) {
    const minRaise = roundToStep(player.contract.gross_wage * 1.06, wageStep);
    gross_wage = Math.max(gross_wage, minRaise);
  }

  const bonusStep = isYouthLeague ? (scale === 1 ? 500 : 100) : scale === 1 ? 1000 : 250;
  const signing_bonus = isYouthLeague
    ? Math.max(scale === 1 ? 2000 : 250, roundToStep(gross_wage * (isRenewal ? 2 : 3), bonusStep))
    : Math.max(scale === 1 ? 10000 : 2000, roundToStep(gross_wage * (isRenewal ? 3.5 : 5.5), bonusStep));

  const goal_bonus = isYouthLeague
    ? Math.max(scale === 1 ? 200 : 50, roundToStep(gross_wage * 0.14, scale === 1 ? 100 : 25))
    : Math.max(scale === 1 ? 800 : 150, roundToStep(gross_wage * 0.18, scale === 1 ? 100 : 50));

  const clauseMult = squad_status === 'KEY_PLAYER' ? 2.2 : squad_status === 'STARTER' ? 1.85 : 1.55;
  const clauseStep = scale === 1 ? 25000 : 2500;
  const minClause = isYouthLeague ? (scale === 1 ? 100000 : 10000) : scale === 1 ? 300000 : 25000;
  const release_clause = Math.max(minClause, roundToStep(marketValue * clauseMult, clauseStep));

  const years_left = player.age >= 32 ? 1 : player.age >= 28 ? 2 : isYouthLeague ? 2 : 3;

  return {
    club_id: club?.id ?? null,
    gross_wage,
    signing_bonus,
    goal_bonus,
    release_clause,
    squad_status,
    years_left,
    patience: 3,
    isRenewal: Boolean(isRenewal),
  };
}

/**
 * Evaluates a player's counter-demand during 3-round contract negotiation.
 * Returns { accepted, walkedAway, counterOffer, patience, message }.
 */
export function evaluateCounterOffer(offer, counterDemand, player, club) {
  const currentPatience = offer?.patience ?? 3;
  const demand = {
    gross_wage: Math.max(500, Math.round(counterDemand?.gross_wage ?? offer.gross_wage)),
    signing_bonus: Math.max(0, Math.round(counterDemand?.signing_bonus ?? offer.signing_bonus)),
    goal_bonus: Math.max(0, Math.round(counterDemand?.goal_bonus ?? offer.goal_bonus)),
    release_clause: Math.max(0, Math.round(counterDemand?.release_clause ?? offer.release_clause)),
    squad_status: counterDemand?.squad_status || offer.squad_status,
    years_left: clamp(counterDemand?.years_left ?? offer.years_left, 1, 5),
  };

  if (currentPatience <= 0) {
    return {
      accepted: false,
      walkedAway: true,
      counterOffer: { ...offer, patience: 0 },
      patience: 0,
      message: 'บอร์ดบริหารหมดความอดทนและยุติการเจรจาแล้ว',
    };
  }

  // Compute player leverage from agent tier, coach trust, and match form
  const agentLeverage = AGENT_NEGOTIATION_BONUS[player?.agent_id] ?? 0;
  const trustLeverage = clamp(((player?.coach_trust ?? 50) - 55) * 0.003, -0.05, 0.1);
  const formLeverage =
    player?.season_stats?.avg_rating >= 7.2
      ? 0.08
      : player?.season_stats?.avg_rating >= 6.8
        ? 0.03
        : 0;
  const maxFlexibility = 1.12 + agentLeverage + trustLeverage + formLeverage;

  // Evaluate each dimension of player's counter demand relative to current offer
  const wageRatio = demand.gross_wage / Math.max(1, offer.gross_wage);
  const bonusRatio =
    offer.signing_bonus > 0
      ? demand.signing_bonus / offer.signing_bonus
      : demand.signing_bonus > 0
        ? 1.25
        : 1.0;
  const goalBonusRatio =
    offer.goal_bonus > 0 ? demand.goal_bonus / offer.goal_bonus : demand.goal_bonus > 0 ? 1.2 : 1.0;

  // Lower release clause hurts club (adds pressure); higher release clause pleases club (gives player leeway)
  const clauseFactor =
    offer.release_clause > 0
      ? clamp((offer.release_clause - demand.release_clause) / offer.release_clause, -0.2, 0.35) * 0.45
      : 0;

  // Asking for a higher squad status adds modest resistance
  const statusDiff =
    (SQUAD_STATUS_RANK[demand.squad_status] ?? 1) - (SQUAD_STATUS_RANK[offer.squad_status] ?? 1);
  const statusPenalty = Math.max(0, statusDiff) * 0.09;

  // Weighted pressure score (1.0 = identical to club offer)
  const pressureScore =
    wageRatio * 0.62 +
    bonusRatio * 0.2 +
    goalBonusRatio * 0.18 +
    clauseFactor +
    statusPenalty;

  const clubName = club?.name || 'สโมสร';

  // 1. Accepted immediately if demand is within club flexibility
  if (pressureScore <= maxFlexibility * 0.97) {
    const agreedDeal = {
      ...offer,
      ...demand,
      patience: currentPatience,
    };
    return {
      accepted: true,
      walkedAway: false,
      counterOffer: agreedDeal,
      patience: currentPatience,
      message: `${clubName} ตอบตกลงเงื่อนไขสัญญาใหม่ทั้งหมด! พร้อมเซ็นสัญญาได้ทันที`,
    };
  }

  // Patience penalty is harsher if demand is outrageously high
  const patienceDrop = pressureScore > maxFlexibility * 1.25 ? 2 : 1;
  const nextPatience = Math.max(0, currentPatience - patienceDrop);

  // 2. Walked away if patience hits 0 or demand is wildly unrealistic
  if (nextPatience === 0 || pressureScore > maxFlexibility * 1.42) {
    return {
      accepted: false,
      walkedAway: true,
      counterOffer: { ...offer, patience: 0 },
      patience: 0,
      message: `ข้อเรียกร้องสูงเกินเพดานงบประมาณของ ${clubName} — บอร์ดบริหารยุติการเจรจาในรอบนี้`,
    };
  }

  // 3. Club submits a compromise counter-offer meeting halfway up to its ceiling
  const wageCeiling = roundToStep(offer.gross_wage * maxFlexibility, 100);
  const bonusCeiling = roundToStep(Math.max(offer.signing_bonus, 5000) * (maxFlexibility + 0.08), 500);
  const goalBonusCeiling = roundToStep(Math.max(offer.goal_bonus, 300) * (maxFlexibility + 0.05), 100);

  const nextWage = Math.min(
    wageCeiling,
    roundToStep(offer.gross_wage + (demand.gross_wage - offer.gross_wage) * 0.52, 100)
  );
  const nextSigningBonus = Math.min(
    bonusCeiling,
    roundToStep(offer.signing_bonus + (demand.signing_bonus - offer.signing_bonus) * 0.5, 500)
  );
  const nextGoalBonus = Math.min(
    goalBonusCeiling,
    roundToStep(offer.goal_bonus + (demand.goal_bonus - offer.goal_bonus) * 0.5, 100)
  );
  const nextClause =
    offer.release_clause > 0
      ? Math.max(
          roundToStep(offer.release_clause * 0.78, 25000),
          roundToStep(offer.release_clause + (demand.release_clause - offer.release_clause) * 0.45, 25000)
        )
      : demand.release_clause;

  const nextStatus =
    statusDiff === 1 && agentLeverage >= 0.12 ? demand.squad_status : offer.squad_status;

  const revisedOffer = {
    ...offer,
    gross_wage: Math.max(offer.gross_wage, nextWage),
    signing_bonus: Math.max(offer.signing_bonus, nextSigningBonus),
    goal_bonus: Math.max(offer.goal_bonus, nextGoalBonus),
    release_clause: nextClause,
    squad_status: nextStatus,
    years_left: demand.years_left,
    patience: nextPatience,
  };

  return {
    accepted: false,
    walkedAway: false,
    counterOffer: revisedOffer,
    patience: nextPatience,
    message:
      nextPatience === 1
        ? `${clubName} ปรับข้อเสนอขึ้นให้อีกขั้น — นี่คือข้อเสนอสุดท้ายก่อนบอร์ดจะปิดโต๊ะเจรจา!`
        : `${clubName} มองว่าตัวเลขยังสูงไปเล็กน้อย จึงยื่นข้อเสนอปรับปรุงกลับมาให้พิจารณา`,
  };
}
