/**
 * Pure functions for Weekly Calendar progression, Academic checks, and End-of-Season evaluation.
 */

import {
  CURRENCY_SCALES,
  getClubById,
  getClubsByLeague,
  getCountryById,
  getLeagueById,
  getSeniorLeagueByCountry,
  getYouthLeagueByCountry,
  generateRandomName,
} from '../data/mockDatabase.js';
import { clamp, calculateOVR } from './playerEngine.js';
import { generateLeagueSchedule, initializeLeagueTable } from './matchEngine.js';
import { applyAnnualAgeDecline } from './trainingEngine.js';
import { createInitialContract, calculateNetWeeklyIncome } from './contractEngine.js';
import { getAgentById } from './transferEngine.js';
import { processWeeklyFinances } from './lifestyleEngine.js';
import { processWeeklyEndorsements } from './sponsorshipEngine.js';
import { evaluateSeasonAwards, ensureTrophies } from './awardsEngine.js';
import { evaluateNationalTeamStanding, isWorldCupYear } from './worldCupEngine.js';
import { calculateMilestoneFameImpact } from './fameEngine.js';
import { getDifficultyConfig } from './difficultyEngine.js';

export const TOTAL_SEASON_WEEKS = 30;
export const CAREER_START_YEAR = 2026;

export function getSeasonTotalWeeks(leagueId = null) {
  if (!leagueId) return TOTAL_SEASON_WEEKS;
  const league = getLeagueById(leagueId);
  return Math.max(30, league?.season_weeks || TOTAL_SEASON_WEEKS);
}

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

/**
 * Maps (season, week) to a real calendar date (Day, Month, Year).
 * Season 1 starts on 1 July 2026; each week advances by 7 days across the season.
 * (Week 1 = 1 ก.ค. 2026 ... Week 30 = 20 ม.ค. / เม.ย. 2027 via 10-day football calendar cadence
 * so a 30-week season naturally spans July -> May like a real football season!)
 */
export function getGameDate(season = 1, week = 1, totalSeasonWeeks = TOTAL_SEASON_WEEKS) {
  const safeSeason = Math.max(1, Number(season) || 1);
  const safeTotal = Math.max(30, Number(totalSeasonWeeks) || TOTAL_SEASON_WEEKS);
  const safeWeek = Math.max(1, Math.min(safeTotal, Number(week) || 1));
  const startYear = CAREER_START_YEAR + (safeSeason - 1);
  // Span July 15 -> May 15 (~304 days) smoothly across however many weeks the league has (30..42)
  const base = new Date(Date.UTC(startYear, 6, 15));
  const dayOffset = Math.round(((safeWeek - 1) / Math.max(1, safeTotal - 1)) * 300);
  base.setUTCDate(base.getUTCDate() + dayOffset);

  const day = base.getUTCDate();
  const monthIndex = base.getUTCMonth();
  const month = monthIndex + 1;
  const year = base.getUTCFullYear();
  const thaiMonth = THAI_MONTHS[monthIndex];
  const thaiShortMonth = THAI_SHORT_MONTHS[monthIndex];

  return {
    day,
    month,
    monthIndex,
    year,
    startYear,
    endYear: startYear + 1,
    thaiMonth,
    thaiShortMonth,
    formatted: `${day} ${thaiShortMonth} ${year}`,
    fullFormatted: `${day} ${thaiMonth} ${year}`,
    seasonLabel: `${startYear}/${String(startYear + 1).slice(-2)}`,
    iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  };
}

/**
 * Generates realistic AI top scorers for the current league so the Golden Boot race feels alive.
 */
export function generateAITopScorers(leagueId, playerClubId) {
  const clubs = getClubsByLeague(leagueId);
  const league = getLeagueById(leagueId);
  const countryId = league?.country_id || 'THA';

  return clubs.slice(0, 8).map((club) => {
    const scorerName =
      Array.isArray(club.roster_names) && club.roster_names.length > 0
        ? club.roster_names[0]
        : generateRandomName(countryId);
    return {
      id: `AI_SCORER_${leagueId}_${club.id}`,
      name: scorerName,
      club_id: club.id,
      club_short: club.short_name,
      club_color: club.primary_color,
      goals: 0,
      reputation: club.reputation,
      isPlayerClub: club.id === playerClubId,
    };
  });
}

export function advanceAIScorersForRound(aiScorers) {
  return aiScorers.map((scorer) => {
    const goalChance = 0.28 + (scorer.reputation - 60) * 0.008;
    let added = 0;
    if (Math.random() < goalChance) {
      added = Math.random() < 0.18 ? 2 : 1;
    }
    return {
      ...scorer,
      goals: scorer.goals + added,
    };
  });
}

/**
 * Advances time from week W to W+1, paying weekly allowance, recovering natural fatigue,
 * decrementing injuries/groundings, and enforcing the School Grade < 40 rule.
 */
export function advanceWeek({ player, club, currentWeek, studiedThisWeek }) {
  const events = [];
  let nextPlayer = { ...player };

  // 1. Net weekly wage after country tax and agent commission
  const clubCountryId =
    (club?.league_id ? getLeagueById(club.league_id)?.country_id : null) ||
    nextPlayer.nationality_id ||
    'THA';
  const country = getCountryById(clubCountryId);
  const agent = getAgentById(nextPlayer.agent_id);
  const income = calculateNetWeeklyIncome(nextPlayer, club, country, agent);

  nextPlayer.money += income.netWage;
  const taxPct = Math.round(income.taxRate * 100);
  const agentPct = Math.round(income.agentRate * 100);
  const sym = income.currencySymbol;
  events.push(
    `ได้รับค่าเหนื่อยสุทธิ +${sym}${income.netWage.toLocaleString('th-TH')} (รวม ${sym}${income.grossWage.toLocaleString('th-TH')} | ภาษี ${taxPct}% -${sym}${income.taxAmount.toLocaleString('th-TH')}${
      income.agentFee > 0
        ? ` | เอเย่นต์ ${agentPct}% -${sym}${income.agentFee.toLocaleString('th-TH')}`
        : ''
    })`
  );

  // 2. Natural between-week recovery
  nextPlayer.fatigue = clamp(nextPlayer.fatigue - 7, 0, 100);
  nextPlayer.fitness = clamp(nextPlayer.fitness + 6, 15, 100);

  // 2b. Daily Lifestyle living expenses, wellness bonuses & investment returns
  const financeRes = processWeeklyFinances(nextPlayer, clubCountryId);
  nextPlayer = financeRes.updatedPlayer;
  if (Array.isArray(financeRes.events) && financeRes.events.length > 0) {
    events.push(...financeRes.events);
  }

  // 2c. Brand Sponsorship & Advertising Presenter weekly payouts & new offers (18+)
  const sponsorRes = processWeeklyEndorsements(nextPlayer, clubCountryId, currentWeek);
  nextPlayer = sponsorRes.updatedPlayer;
  if (Array.isArray(sponsorRes.events) && sponsorRes.events.length > 0) {
    events.push(...sponsorRes.events);
  }

  // 3. Decrement existing injury, grounding, suspension, and dilemma cooldown timers
  if (nextPlayer.injury_weeks > 0) {
    nextPlayer.injury_weeks = Math.max(0, nextPlayer.injury_weeks - 1);
    if (nextPlayer.injury_weeks === 0) {
      nextPlayer.injury_info = null;
      events.push('🎉 หายบาดเจ็บกลับมาลงสนามซ้อมได้ตามปกติแล้ว!');
    }
  }

  if (nextPlayer.grounded_weeks > 0) {
    nextPlayer.grounded_weeks = Math.max(0, nextPlayer.grounded_weeks - 1);
    if (nextPlayer.grounded_weeks === 0) {
      events.push('✅ พ้นกำหนดพักซ้อมเรื่องการเรียนแล้ว');
    }
  }

  if ((nextPlayer.suspended_weeks || 0) > 0) {
    nextPlayer.suspended_weeks = Math.max(0, nextPlayer.suspended_weeks - 1);
    if (nextPlayer.suspended_weeks === 0) {
      events.push('✅ พ้นโทษแบนพร้อมกลับมาลงสนามแข่งขันได้แล้ว!');
    }
  }

  if ((nextPlayer.dilemma_cooldown || 0) > 0) {
    nextPlayer.dilemma_cooldown = Math.max(0, nextPlayer.dilemma_cooldown - 1);
  }

  // 4. Natural academic drift for youth students (age < 18)
  const isStudent = nextPlayer.age < 18;
  if (isStudent && !studiedThisWeek) {
    nextPlayer.school_grade = clamp(nextPlayer.school_grade - 2, 0, 100);
  }

  // 5. Academic consequence check (< 40 triggers 1-week grounding from training)
  if (isStudent && nextPlayer.school_grade < 40 && nextPlayer.grounded_weeks === 0) {
    nextPlayer.grounded_weeks = 1;
    nextPlayer.morale = clamp(nextPlayer.morale - 6, 0, 100);
    events.push('📚 ผลการเรียนตกต่ำกว่า 40! พ่อแม่สั่งงดซ้อมฟุตบอล 1 สัปดาห์ ทำได้เฉพาะทบทวนบทเรียนหรือพักผ่อน');
  }

  const totalWeeks = getSeasonTotalWeeks(club?.league_id);
  const nextWeek = currentWeek + 1;
  const seasonEnded = nextWeek > totalWeeks;

  return {
    updatedPlayer: nextPlayer,
    nextWeek: seasonEnded ? totalWeeks : nextWeek,
    seasonEnded,
    events,
  };
}

/**
 * Evaluates player's End of Season performance and determines promotion / relegation / retention / release.
 * Supports full Multi-Division Promotion & Relegation (Tier 1 <-> Tier 2 <-> Tier 3)!
 */
export function evaluateEndOfSeason({
  player,
  club,
  leagueTable,
  aiScorers,
  seasonNumber,
  clubLeagueOverrides = {},
}) {
  const ovr = calculateOVR(player.attributes, player.position);
  const teamRank = Math.max(1, leagueTable.findIndex((r) => r.club_id === club.id) + 1);
  const teamRow = leagueTable.find((r) => r.club_id === club.id);
  const teamsCount = Math.max(1, leagueTable.length);

  // Combine player & AI scorers to determine Golden Boot rank
  const combinedScorers = [
    ...aiScorers,
    {
      id: 'PLAYER',
      name: player.name,
      club_id: club.id,
      club_short: club.short_name,
      club_color: club.primary_color,
      goals: player.season_stats.goals,
      isPlayer: true,
    },
  ].sort((a, b) => b.goals - a.goals);

  const goldenBootWinner = combinedScorers[0];
  const playerScorerRank = combinedScorers.findIndex((s) => s.isPlayer) + 1;

  const trust = player.coach_trust;
  const avgRating = player.season_stats.avg_rating || 0;
  const effectiveLeagueId = clubLeagueOverrides[club.id] || club.league_id;
  const clubLeague = effectiveLeagueId ? getLeagueById(effectiveLeagueId) : null;
  const countryId = clubLeague?.country_id || player.nationality_id || 'ENG';
  const youthLeague = getYouthLeagueByCountry(countryId);
  const seniorLeague = getSeniorLeagueByCountry(countryId);
  const youthLeagueId = youthLeague?.id || 'ENG_YOUTH_1';
  const seniorLeagueId = seniorLeague?.id || 'ENG_SENIOR_1';

  // Multi-division club movement (Promotion / Relegation)
  const isSeniorDivision = clubLeague?.type === 'SENIOR';
  const promoSlots = isSeniorDivision ? (clubLeague?.promotion_slots ?? 0) : 0;
  const relegSlots = isSeniorDivision ? (clubLeague?.relegation_slots ?? 0) : 0;
  const parentLeague = clubLeague?.parent_league_id ? getLeagueById(clubLeague.parent_league_id) : null;
  const childLeague = clubLeague?.child_league_id ? getLeagueById(clubLeague.child_league_id) : null;

  const clubPromoted = Boolean(isSeniorDivision && parentLeague && promoSlots > 0 && teamRank <= promoSlots);
  const clubRelegated = Boolean(
    isSeniorDivision && childLeague && relegSlots > 0 && teamRank > teamsCount - relegSlots
  );

  // Compute next season's clubLeagueOverrides for promoted/relegated clubs in this division!
  const nextClubLeagueOverrides = { ...(clubLeagueOverrides || {}) };
  let divisionMovementSummary = null;

  if (isSeniorDivision && leagueTable.length >= 4) {
    if (parentLeague && promoSlots > 0) {
      const promotedRows = leagueTable.slice(0, promoSlots);
      const upperClubs = getClubsByLeague(parentLeague.id, clubLeagueOverrides)
        .sort((a, b) => a.reputation - b.reputation);
      const relegatedFromUpper = upperClubs.slice(0, promoSlots);

      promotedRows.forEach((r) => {
        nextClubLeagueOverrides[r.club_id] = parentLeague.id;
      });
      relegatedFromUpper.forEach((c) => {
        nextClubLeagueOverrides[c.id] = clubLeague.id;
      });
    }

    if (childLeague && relegSlots > 0) {
      const relegatedRows = leagueTable.slice(-relegSlots);
      const lowerClubs = getClubsByLeague(childLeague.id, clubLeagueOverrides)
        .sort((a, b) => b.reputation - a.reputation);
      const promotedFromLower = lowerClubs.slice(0, relegSlots);

      relegatedRows.forEach((r) => {
        nextClubLeagueOverrides[r.club_id] = childLeague.id;
      });
      promotedFromLower.forEach((c) => {
        nextClubLeagueOverrides[c.id] = clubLeague.id;
      });
    }
  }

  let outcome = 'RETAINED'; // 'PROMOTED' | 'RETAINED' | 'RELEASED'
  let nextSquadRole = player.squad_role;
  let nextClubId = club.id;
  let nextLeagueId = clubPromoted
    ? parentLeague.id
    : clubRelegated
      ? childLeague.id
      : effectiveLeagueId;
  let headline = '';
  let explanation = '';

  const diffCfg = getDifficultyConfig(player?.difficulty);
  const trustDelta = diffCfg.promotionTrustDelta || 0;
  const ratingDelta = diffCfg.promotionRatingDelta || 0;

  const isReleased =
    trust < 35 + trustDelta && (avgRating < 6.1 + ratingDelta || player.season_stats.matches < 4);

  if (isReleased) {
    outcome = 'RELEASED';
    nextSquadRole = 'TRIALIST';
    nextClubId = null;
    nextLeagueId = youthLeagueId;
    headline = 'ถูกปล่อยตัวฟรี (Released)';
    explanation = `ผลงานและระดับความเชื่อใจโค้ช (${trust}/100) ยังไม่ผ่านการประเมินประจำปีของ ${club.name} คุณต้องกลับไปคัดตัวหาต้นสังกัดใหม่ในฤดูกาลหน้า`;
  } else if (
    player.squad_role === 'U17' &&
    ((trust >= 70 + trustDelta && ovr >= 54) ||
      (trust >= 65 + trustDelta && avgRating >= 7.2 + ratingDelta))
  ) {
    outcome = 'PROMOTED';
    nextSquadRole = 'U19';
    nextClubId = club.id;
    nextLeagueId = youthLeagueId;
    headline = 'เลื่อนชั้นสู่ทีมเยาวชนชุด U19!';
    explanation = `ผลงานยอดเยี่ยมตลอดฤดูกาล (เรตติ้งเฉลี่ย ${avgRating.toFixed(2)}, OVR ${ovr}, Coach Trust ${trust}) ผู้อำนวยการอะคาเดมี่ประกาศดันคุณขึ้นชุด U19 พร้อมเพิ่มเบี้ยเลี้ยง!`;
  } else if (
    player.squad_role === 'U19' &&
    ((trust >= 75 + trustDelta && ovr >= 60) ||
      (trust >= 72 + trustDelta && avgRating >= 7.5 + ratingDelta))
  ) {
    outcome = 'PROMOTED';
    nextSquadRole = 'FIRST_TEAM';
    nextClubId = club.parent_club_id || club.id;
    const seniorClub = getClubById(nextClubId, nextClubLeagueOverrides);
    nextLeagueId = seniorClub?.league_id || seniorLeagueId;
    const targetSeniorLeague = getLeagueById(nextLeagueId);
    headline = `เซ็นสัญญาอาชีพ! เลื่อนชั้นขึ้นชุดใหญ่ ${seniorClub?.name || club.name}`;
    explanation = `ฝันเป็นจริง! คุณพิสูจน์ตัวเองในระดับเยาวชนจนหมดข้อกังขา สโมสรยื่นสัญญาอาชีพชุดใหญ่ให้คุณลงสู้ศึก${targetSeniorLeague?.name || 'ลีกอาชีพ'} ฤดูกาลหน้า!`;
  } else if (player.squad_role === 'FIRST_TEAM' && clubPromoted) {
    outcome = 'PROMOTED';
    nextSquadRole = 'FIRST_TEAM';
    nextClubId = club.id;
    nextLeagueId = parentLeague.id;
    divisionMovementSummary = {
      type: 'PROMOTED',
      fromLeague: clubLeague.name,
      toLeague: parentLeague.name,
      toTier: parentLeague.tier,
    };
    headline = `🚀 เลื่อนชั้นสู่ ${parentLeague.name}!`;
    explanation = `ประวัติศาสตร์สโมสร! คุณพา ${club.name} จบอันดับ #${teamRank} คว้าตั๋วเลื่อนชั้นจาก Division ${clubLeague.tier} ขึ้นไปลุย ${parentLeague.name} ในฤดูกาลหน้า!`;
  } else if (player.squad_role === 'FIRST_TEAM' && clubRelegated) {
    outcome = 'RETAINED';
    nextSquadRole = 'FIRST_TEAM';
    nextClubId = club.id;
    nextLeagueId = childLeague.id;
    divisionMovementSummary = {
      type: 'RELEGATED',
      fromLeague: clubLeague.name,
      toLeague: childLeague.name,
      toTier: childLeague.tier,
    };
    headline = `ตกชั้นสู่ ${childLeague.name} (Division ${childLeague.tier})`;
    explanation = `${club.name} จบอันดับ #${teamRank} ต้องตกชั้นลงไปสู้ใน ${childLeague.name} ฤดูกาลหน้า คุณสามารถอยู่ช่วยทีมเลื่อนชั้นกลับขึ้นมา หรือเปิดรับข้อเสนอย้ายทีมได้`;
  } else if (player.squad_role === 'FIRST_TEAM' && trust >= 78 && avgRating >= 7.3) {
    outcome = 'PROMOTED';
    nextSquadRole = 'FIRST_TEAM';
    nextClubId = club.id;
    nextLeagueId = effectiveLeagueId;
    headline = 'ต่อสัญญาซูเปอร์สตาร์ชุดใหญ่!';
    explanation = `คุณกลายเป็นกำลังหลักของ ${club.name} ใน${clubLeague?.name || 'ลีกอาชีพ'} เรตติ้งเฉลี่ย ${avgRating.toFixed(2)} พร้อมรับโบนัสผลงานและค่าเหนื่อยระดับตัวจริง`;
  } else {
    outcome = 'RETAINED';
    nextSquadRole = player.squad_role;
    nextClubId = club.id;
    nextLeagueId = effectiveLeagueId;
    headline = `ต่อสัญญาอยู่ชุดเดิม (${player.squad_role}) อีก 1 ฤดูกาล`;
    explanation = `สโมสรเห็นแววพัฒนาการของคุณ แต่ยังอยากให้เก็บประสบการณ์และยกระดับ OVR (ปัจจุบัน ${ovr}) รวมถึงความเชื่อใจจากโค้ช (${trust}/100) ให้สูงขึ้นก่อนเลื่อนชั้น`;
  }

  const endDate = getGameDate(seasonNumber, TOTAL_SEASON_WEEKS);
  const endYear = endDate.endYear;

  const seasonAwards = evaluateSeasonAwards({
    player,
    club,
    leagueId: effectiveLeagueId,
    teamRank,
    goldenBootWinner,
    seasonNumber,
    endYear,
  });

  if (clubPromoted && parentLeague) {
    seasonAwards.clubAwards.unshift({
      id: `CLUB_PROMO_S${seasonNumber}`,
      code: 'DIVISION_PROMOTION',
      title: `เลื่อนชั้นสู่ ${parentLeague.name} (Tier ${parentLeague.tier})`,
      tier: 'GOLD',
      season: seasonNumber,
      year: endYear,
      seasonTag: endDate.seasonLabel,
      clubName: club.name,
      detail: `พา ${club.name} จบอันดับ #${teamRank} คว้าตั๋วเลื่อนชั้นขึ้นสู่ Division ${parentLeague.tier}!`,
    });
  }

  // Check if this year is a World Cup year (every 4 years: 2030, 2034, 2038...)
  const worldCupYear = isWorldCupYear(endYear);
  const ntStanding = evaluateNationalTeamStanding(player);
  const worldCupInvited =
    worldCupYear &&
    ntStanding.selectionChance >= 50 &&
    (player.injury_weeks || 0) === 0;

  return {
    seasonNumber,
    seasonLabel: endDate.seasonLabel,
    endYear,
    endDateFormatted: endDate.formatted,
    outcome,
    headline,
    explanation,
    teamRank,
    teamPoints: teamRow?.points ?? 0,
    goldenBootWinner,
    playerScorerRank,
    topScorers: combinedScorers.slice(0, 5),
    ovr,
    avgRating,
    nextSquadRole,
    nextClubId,
    nextLeagueId,
    nextClubLeagueOverrides,
    divisionMovementSummary,
    clubAwards: seasonAwards.clubAwards,
    individualAwards: seasonAwards.individualAwards,
    worldCupYear,
    worldCupInvited,
    worldCupSelectionChance: ntStanding.selectionChance,
  };
}

/**
 * Transitions the career state into the next season (Age +1, archived history, fresh league).
 */
export function buildNextSeasonState({ player, club, evaluation, currentSeason }) {
  const historyRecord = {
    season: currentSeason,
    seasonLabel: evaluation.seasonLabel || `${CAREER_START_YEAR + currentSeason - 1}/${String(CAREER_START_YEAR + currentSeason).slice(-2)}`,
    year: evaluation.endYear || CAREER_START_YEAR + currentSeason,
    age: player.age,
    club_name: club.name,
    club_short: club.short_name,
    squad_role: player.squad_role,
    ovr: evaluation.ovr,
    team_rank: evaluation.teamRank,
    matches: player.season_stats.matches,
    goals: player.season_stats.goals,
    assists: player.season_stats.assists,
    avg_rating: player.season_stats.avg_rating,
    outcome: evaluation.outcome,
    awardsCount: (evaluation.clubAwards?.length || 0) + (evaluation.individualAwards?.length || 0),
  };

  // Merge newly earned season trophies into player's permanent Trophy Cabinet
  const prevTrophies = ensureTrophies(player);
  const existingClubIds = new Set(prevTrophies.club.map((t) => t.id));
  const existingIndIds = new Set(prevTrophies.individual.map((t) => t.id));
  const mergedTrophies = {
    club: [
      ...(evaluation.clubAwards || []).filter((a) => !existingClubIds.has(a.id)),
      ...prevTrophies.club,
    ],
    individual: [
      ...(evaluation.individualAwards || []).filter((a) => !existingIndIds.has(a.id)),
      ...prevTrophies.individual,
    ],
    international: prevTrophies.international,
  };

  const clubLeague = club?.league_id ? getLeagueById(club.league_id) : null;
  const countryId = clubLeague?.country_id || player.nationality_id || 'THA';
  const country = getCountryById(countryId);
  const currencyScale = CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[countryId] ?? 1;
  const youthLeagueId = getYouthLeagueByCountry(countryId)?.id || 'THA_YOUTH_1';

  const rawSeasonBonus =
    evaluation.outcome === 'PROMOTED'
      ? evaluation.nextSquadRole === 'FIRST_TEAM'
        ? 40000
        : 12000
      : evaluation.outcome === 'RETAINED'
        ? 4000
        : 0;

  const seasonBonusMoney =
    rawSeasonBonus === 0
      ? 0
      : currencyScale === 1
        ? rawSeasonBonus
        : Math.max(50, Math.round((rawSeasonBonus * currencyScale) / 50) * 50);

  // Loan return handling: return to parent club unless released (excelling on loan returns player to parent club)
  const returningFromLoan =
    Boolean(player.loan_from_club_id) && evaluation.outcome !== 'RELEASED';
  const parentClub = returningFromLoan ? getClubById(player.loan_from_club_id) : null;

  const resolvedClubId =
    returningFromLoan && parentClub ? parentClub.id : evaluation.nextClubId;
  const resolvedLeagueId =
    returningFromLoan && parentClub ? parentClub.league_id : evaluation.nextLeagueId;
  const parentClubLeague = parentClub?.league_id ? getLeagueById(parentClub.league_id) : null;
  const resolvedSquadRole =
    returningFromLoan && parentClub
      ? parentClubLeague?.type === 'SENIOR'
        ? 'FIRST_TEAM'
        : player.squad_role
      : evaluation.nextSquadRole;

  // Contract progression: null if released, refreshed on promotion/loan-return/new club, years_left-- on retention
  let nextContract = null;
  if (evaluation.outcome !== 'RELEASED' && resolvedClubId) {
    const targetClub = getClubById(resolvedClubId) || club;
    if (
      evaluation.outcome === 'PROMOTED' ||
      returningFromLoan ||
      !player.contract ||
      player.contract.club_id !== resolvedClubId
    ) {
      nextContract = createInitialContract(targetClub, resolvedSquadRole);
    } else {
      nextContract = {
        ...player.contract,
        years_left: Math.max(1, (player.contract.years_left ?? 1) - 1),
      };
    }
  }

  const awardsTotalCount =
    (evaluation.clubAwards?.length || 0) + (evaluation.individualAwards?.length || 0);
  const hasBallonDor = (evaluation.individualAwards || []).some((a) => a.code === 'BALLON_DOR');
  const seasonAwardFame = calculateMilestoneFameImpact(player, 'SEASON_AWARDS', {
    count: awardsTotalCount,
    hasBallonDor,
  });

  const baseNextPlayer = {
    ...player,
    age: player.age + 1,
    followers: Math.max(50, Math.round((player.followers ?? 250) + seasonAwardFame.followersDelta)),
    reputation: clamp((player.reputation ?? 12) + seasonAwardFame.reputationDelta, 0, 100),
    club_id: resolvedClubId,
    squad_role: resolvedSquadRole,
    loan_from_club_id: null,
    contract: nextContract,
    transfer_listed: evaluation.outcome === 'RETAINED' ? Boolean(player.transfer_listed) : false,
    money: player.money + seasonBonusMoney,
    fatigue: 10,
    fitness: 92,
    morale: evaluation.outcome === 'PROMOTED' ? 88 : evaluation.outcome === 'RELEASED' ? 50 : 74,
    injury_weeks: 0,
    injury_info: null,
    grounded_weeks: 0,
    suspended_weeks: 0,
    dilemma_cooldown: 0,
    coach_trust:
      evaluation.outcome === 'RELEASED'
        ? 0
        : evaluation.outcome === 'PROMOTED'
          ? 56 // Proving yourself at a higher level starts fresh at solid trust
          : clamp(player.coach_trust, 45, 75),
    season_stats: {
      matches: 0,
      goals: 0,
      assists: 0,
      clean_sheets: 0,
      yellow_cards: 0,
      avg_rating: 0,
      rating_sum: 0,
    },
    trophies: mergedTrophies,
    history: [...player.history, historyRecord],
  };

  // Apply annual physical decline if player reached age 30+
  const ageDeclineRes = applyAnnualAgeDecline(baseNextPlayer);
  const updatedPlayer = ageDeclineRes.updatedPlayer;

  const nextOverrides = evaluation.nextClubLeagueOverrides || {};

  if (evaluation.outcome === 'RELEASED') {
    return {
      phase: 'TRIALS',
      season: currentSeason + 1,
      week: 1,
      leagueId: youthLeagueId,
      clubLeagueOverrides: nextOverrides,
      player: updatedPlayer,
      schedule: null,
      leagueTable: [],
      aiScorers: [],
      seasonSummary: null,
    };
  }

  return {
    phase: 'DASHBOARD',
    season: currentSeason + 1,
    week: 1,
    leagueId: resolvedLeagueId,
    clubLeagueOverrides: nextOverrides,
    player: updatedPlayer,
    schedule: generateLeagueSchedule(resolvedLeagueId, nextOverrides),
    leagueTable: initializeLeagueTable(resolvedLeagueId, nextOverrides),
    aiScorers: generateAITopScorers(resolvedLeagueId, resolvedClubId),
    seasonSummary: null,
  };
}
