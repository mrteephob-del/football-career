/**
 * Continental Club Cup Engine — UEFA Champions League (UCL), AFC Champions League Elite (ACL),
 * Copa Libertadores, CONCACAF Champions Cup, CAF Champions League, OFC Champions League.
 *
 * Qualification:
 *  - Senior Division 1 (tier === 1) clubs finishing Top 4 (or region's topSlots) in previous season
 *  - OR Senior Division 1 powerhouse clubs (reputation >= 80) when starting/transferring into Div 1
 *
 * Format:
 *  - 4-Round Knockout Stage scheduled across the season:
 *    R16 (Week 8+), QF (Week 15+), SF (Week 21+), FINAL (Week 27+)
 */

import {
  getAllSeniorClubs,
  getCountryById,
  getLeagueById,
} from '../data/mockDatabase.js';
import { calculateOVR, clamp, scaleAmountByCurrency } from './playerEngine.js';

export const CONTINENTAL_CUPS = {
  UEFA: {
    id: 'UCL',
    name: 'UEFA Champions League',
    shortName: 'UCL',
    thaiName: 'ยูฟ่า แชมเปียนส์ลีก (UCL)',
    trophyId: 'UCL_CHAMPION',
    trophyName: 'แชมป์ UEFA Champions League',
    icon: '🌟',
    topSlots: 4,
    prestigeMultiplier: 1.5,
    prizeThb: 4_500_000,
    championFollowersFlat: 450_000,
    championRepBonus: 8,
    accentGradient: 'from-indigo-950 via-blue-950 to-slate-950',
  },
  AFC: {
    id: 'ACL',
    name: 'AFC Champions League Elite',
    shortName: 'ACL',
    thaiName: 'เอเอฟซี แชมเปียนส์ลีก อีลีท (ACL)',
    trophyId: 'ACL_CHAMPION',
    trophyName: 'แชมป์ AFC Champions League Elite',
    icon: '🐉',
    topSlots: 3,
    prestigeMultiplier: 1.15,
    prizeThb: 2_200_000,
    championFollowersFlat: 180_000,
    championRepBonus: 6,
    accentGradient: 'from-emerald-950 via-teal-950 to-slate-950',
  },
  CONMEBOL: {
    id: 'LIBERTADORES',
    name: 'Copa Libertadores',
    shortName: 'LIB',
    thaiName: 'โคปา ลิเบอร์ตาโดเรส',
    trophyId: 'LIBERTADORES_CHAMPION',
    trophyName: 'แชมป์ Copa Libertadores',
    icon: '🏆',
    topSlots: 4,
    prestigeMultiplier: 1.3,
    prizeThb: 2_800_000,
    championFollowersFlat: 260_000,
    championRepBonus: 7,
    accentGradient: 'from-amber-950 via-yellow-950 to-slate-950',
  },
  CONCACAF: {
    id: 'CONCACAF_CUP',
    name: 'CONCACAF Champions Cup',
    shortName: 'CCC',
    thaiName: 'คอนคาเคฟ แชมเปียนส์ คัพ',
    trophyId: 'CONCACAF_CUP_CHAMPION',
    trophyName: 'แชมป์ CONCACAF Champions Cup',
    icon: '🦅',
    topSlots: 3,
    prestigeMultiplier: 1.1,
    prizeThb: 1_900_000,
    championFollowersFlat: 140_000,
    championRepBonus: 5,
    accentGradient: 'from-sky-950 via-slate-900 to-slate-950',
  },
  CAF: {
    id: 'CAF_CL',
    name: 'CAF Champions League',
    shortName: 'CAF CL',
    thaiName: 'ซีเอเอฟ แชมเปียนส์ลีก',
    trophyId: 'CAF_CL_CHAMPION',
    trophyName: 'แชมป์ CAF Champions League',
    icon: '🦁',
    topSlots: 3,
    prestigeMultiplier: 1.1,
    prizeThb: 1_600_000,
    championFollowersFlat: 130_000,
    championRepBonus: 5,
    accentGradient: 'from-orange-950 via-amber-950 to-slate-950',
  },
  OFC: {
    id: 'OFC_CL',
    name: 'OFC Champions League',
    shortName: 'OFC CL',
    thaiName: 'โอเอฟซี แชมเปียนส์ลีก',
    trophyId: 'OFC_CL_CHAMPION',
    trophyName: 'แชมป์ OFC Champions League',
    icon: '🌊',
    topSlots: 2,
    prestigeMultiplier: 1.0,
    prizeThb: 900_000,
    championFollowersFlat: 75_000,
    championRepBonus: 4,
    accentGradient: 'from-cyan-950 via-slate-900 to-slate-950',
  },
};

export const CUP_ROUNDS = [
  { key: 'R16', label: 'รอบ 16 ทีมสุดท้าย', shortLabel: 'R16', unlockWeek: 8, oppMinRep: 74 },
  { key: 'QF', label: 'รอบ 8 ทีมสุดท้าย', shortLabel: 'QF', unlockWeek: 15, oppMinRep: 79 },
  { key: 'SF', label: 'รอบรองชนะเลิศ', shortLabel: 'SF', unlockWeek: 21, oppMinRep: 83 },
  { key: 'FINAL', label: 'รอบชิงชนะเลิศ', shortLabel: 'FINAL', unlockWeek: 27, oppMinRep: 86 },
];

export function getContinentalCupMeta(countryId = 'ENG') {
  const country = getCountryById(countryId);
  const confId = country?.confederation_id || 'UEFA';
  return CONTINENTAL_CUPS[confId] || CONTINENTAL_CUPS.UEFA;
}

/**
 * Checks whether a club in a given league qualifies for the Continental Champions Cup.
 * Strictly requires finishing within the region's Top Slots in a Senior Division 1 league
 * in the previous season (never youth leagues or reputation-only handouts).
 */
export function isClubEligibleForContinentalCup(
  club,
  league,
  previousRank = null,
  wasPreviousLeagueSeniorDiv1 = false
) {
  if (!club || !league || league.type !== 'SENIOR' || (league.tier || 1) !== 1) {
    return false;
  }
  if (!wasPreviousLeagueSeniorDiv1) {
    return false;
  }
  const cupMeta = getContinentalCupMeta(league.country_id);
  return typeof previousRank === 'number' && previousRank >= 1 && previousRank <= cupMeta.topSlots;
}

/**
 * Creates a fresh seasonal Continental Champions Cup (e.g. UCL) tournament for the player's club.
 */
export function createContinentalTournament({
  club,
  league,
  season = 1,
  seasonLabel = '2026/27',
}) {
  if (!club || !league || league.type !== 'SENIOR' || (league.tier || 1) !== 1) {
    return null;
  }

  const country = getCountryById(league.country_id);
  const confId = country?.confederation_id || 'UEFA';
  const cupMeta = CONTINENTAL_CUPS[confId] || CONTINENTAL_CUPS.UEFA;

  // Gather real Division 1 clubs from the same confederation as opponents
  const allSenior = getAllSeniorClubs();
  const sameConfDiv1 = allSenior.filter((c) => {
    if (c.id === club.id) return false;
    const lg = getLeagueById(c.league_id);
    if (!lg || (lg.tier || 1) !== 1) return false;
    const cCountry = getCountryById(lg.country_id);
    return (cCountry?.confederation_id || 'UEFA') === confId;
  });

  // Sort by reputation descending so later rounds face Europe's/Region's biggest giants!
  const sortedRivals = [...sameConfDiv1].sort((a, b) => (b.reputation || 65) - (a.reputation || 65));
  const usedIds = new Set([club.id]);

  const pickOpponent = (minRep, preferHigh = false) => {
    const pool = sortedRivals.filter((c) => !usedIds.has(c.id) && (c.reputation || 60) >= minRep);
    const fallbackPool = sortedRivals.filter((c) => !usedIds.has(c.id));
    const list = pool.length > 0 ? pool : fallbackPool;
    if (list.length === 0) return null;
    const slice = preferHigh ? list.slice(0, Math.min(6, list.length)) : list.slice(0, Math.min(14, list.length));
    const chosen = slice[Math.floor(Math.random() * slice.length)];
    usedIds.add(chosen.id);
    return {
      id: chosen.id,
      name: chosen.name,
      short_name: chosen.short_name,
      reputation: chosen.reputation || 75,
      primary_color: chosen.primary_color || '#1E293B',
      logo_url: chosen.logo_url || null,
      league_id: chosen.league_id,
    };
  };

  const rounds = CUP_ROUNDS.map((r, idx) => ({
    ...r,
    roundIndex: idx,
    opponent: pickOpponent(r.oppMinRep, idx >= 2),
    played: false,
    result: null, // { myGoals, oppGoals, penalties, won, playerGoals, playerAssists, rating, isMotm }
  })).filter((r) => Boolean(r.opponent));

  if (rounds.length < 4) return null;

  return {
    cupId: cupMeta.id,
    name: cupMeta.name,
    shortName: cupMeta.shortName,
    thaiName: cupMeta.thaiName,
    icon: cupMeta.icon,
    trophyId: cupMeta.trophyId,
    trophyName: cupMeta.trophyName,
    confederationId: confId,
    season,
    seasonLabel,
    clubId: club.id,
    clubName: club.name,
    currentRoundIndex: 0,
    status: 'ACTIVE', // 'ACTIVE' | 'ELIMINATED' | 'CHAMPION'
    rounds,
    playerGoals: 0,
    playerAssists: 0,
    matchesPlayed: 0,
  };
}

/**
 * Simulates (or applies a live MatchSimulator result for) the player's current Continental Cup Knockout Round.
 */
export function simulateContinentalCupMatch({
  tournament,
  player,
  club,
  league,
  approach = 'BALANCED', // 'ATTACKING' | 'BALANCED' | 'COUNTER'
  liveResult = null, // Optional { myGoals, oppGoals, penalties, won, playerGoals, playerAssists, rating, isMotm, mentality }
}) {
  if (!tournament || tournament.status !== 'ACTIVE') return null;
  const round = tournament.rounds[tournament.currentRoundIndex];
  if (!round || round.played || !round.opponent) return null;

  let myGoals;
  let oppGoals;
  let penalties = null;
  let won;
  let playerGoals = 0;
  let playerAssists = 0;
  let rating;
  let isMotm;

  if (liveResult) {
    myGoals = liveResult.myGoals ?? 0;
    oppGoals = liveResult.oppGoals ?? 0;
    penalties = liveResult.penalties || null;
    won = typeof liveResult.won === 'boolean' ? liveResult.won : myGoals > oppGoals;
    playerGoals = liveResult.playerGoals ?? 0;
    playerAssists = liveResult.playerAssists ?? 0;
    rating = Number((liveResult.rating ?? 6.5).toFixed(1));
    isMotm = Boolean(liveResult.isMotm);
  } else {
    const ovr = calculateOVR(player.attributes, player.position);
    const myTeamStrength = (club?.reputation || 75) * 0.68 + ovr * 0.32;
    const oppStrength = (round.opponent.reputation || 78) * 0.96 + round.roundIndex * 1.5;

    const approachAttackMod = approach === 'ATTACKING' ? 0.35 : approach === 'COUNTER' ? -0.1 : 0.1;
    const approachDefenseMod = approach === 'ATTACKING' ? 0.25 : approach === 'COUNTER' ? -0.25 : 0;
    const diff = (myTeamStrength - oppStrength) / 14;

    const expectedMyGoals = clamp(1.25 + diff + approachAttackMod + (Math.random() * 0.9 - 0.3), 0.2, 4.5);
    const expectedOppGoals = clamp(1.15 - diff + approachDefenseMod + (Math.random() * 0.9 - 0.3), 0.2, 4.2);

    myGoals = Math.max(0, Math.round(expectedMyGoals + (Math.random() - 0.5) * 1.4));
    oppGoals = Math.max(0, Math.round(expectedOppGoals + (Math.random() - 0.5) * 1.4));
    won = myGoals > oppGoals;

    // Knockout Draw -> Penalty Shootout!
    if (myGoals === oppGoals) {
      const composureEdge = ((player.attributes?.composure || 55) - 55) * 0.004;
      const penWinChance = clamp(0.5 + diff * 0.08 + composureEdge, 0.32, 0.72);
      won = Math.random() < penWinChance;
      const basePen = 3 + Math.floor(Math.random() * 3); // 3-5
      penalties = won
        ? { myPen: basePen + 1, oppPen: basePen }
        : { myPen: basePen, oppPen: basePen + 1 };
    }

    // Player individual contribution
    const isAttacker = ['ST', 'CF', 'LF', 'RF', 'LW', 'RW', 'CAM'].includes(player.position);
    const isMid = ['CM', 'CDM', 'LM', 'RM'].includes(player.position);

    for (let g = 0; g < myGoals; g++) {
      const scoreProb = isAttacker ? 0.44 : isMid ? 0.22 : 0.08;
      const assistProb = isAttacker ? 0.24 : isMid ? 0.34 : 0.14;
      const roll = Math.random();
      if (roll < scoreProb) playerGoals += 1;
      else if (roll < scoreProb + assistProb) playerAssists += 1;
    }

    rating = Number(
      clamp(
        6.4 +
          (won ? 0.7 : -0.45) +
          playerGoals * 0.95 +
          playerAssists * 0.55 +
          (ovr - 65) * 0.015 +
          (Math.random() * 0.7 - 0.25),
        5.1,
        9.9
      ).toFixed(1)
    );
    isMotm = won && (rating >= 8.2 || playerGoals >= 2);
  }

  const roundResult = {
    myGoals,
    oppGoals,
    penalties,
    won,
    playerGoals,
    playerAssists,
    rating,
    isMotm,
    approach,
  };

  const nextRounds = tournament.rounds.map((r, idx) =>
    idx === tournament.currentRoundIndex ? { ...r, played: true, result: roundResult } : r
  );

  const isFinal = tournament.currentRoundIndex >= tournament.rounds.length - 1;
  const nextStatus = won ? (isFinal ? 'CHAMPION' : 'ACTIVE') : 'ELIMINATED';
  const nextRoundIndex = won && !isFinal ? tournament.currentRoundIndex + 1 : tournament.currentRoundIndex;

  const updatedTournament = {
    ...tournament,
    rounds: nextRounds,
    status: nextStatus,
    currentRoundIndex: nextRoundIndex,
    playerGoals: (tournament.playerGoals || 0) + playerGoals,
    playerAssists: (tournament.playerAssists || 0) + playerAssists,
    matchesPlayed: (tournament.matchesPlayed || 0) + 1,
  };

  // Rewards (Followers, Reputation, Prize Money)
  const cupMeta = CONTINENTAL_CUPS[tournament.confederationId] || CONTINENTAL_CUPS.UEFA;
  const countryId = league?.country_id || 'ENG';
  const currentFollowers = Math.max(500, player.followers || 250);

  let followersDelta = Math.round(
    (won ? 18_000 : 4_000) * cupMeta.prestigeMultiplier +
      playerGoals * 12_000 +
      currentFollowers * (won ? 0.06 : 0.015)
  );
  let reputationDelta = won ? 2 + (isMotm ? 1 : 0) : 0;
  let prizeMoney = 0;

  if (nextStatus === 'CHAMPION') {
    followersDelta += Math.round(cupMeta.championFollowersFlat + currentFollowers * 0.28);
    reputationDelta += cupMeta.championRepBonus;
    prizeMoney = scaleAmountByCurrency(cupMeta.prizeThb, countryId);
  }

  return {
    updatedTournament,
    round,
    roundResult,
    won,
    isChampion: nextStatus === 'CHAMPION',
    isEliminated: nextStatus === 'ELIMINATED',
    followersDelta,
    reputationDelta,
    prizeMoney,
    fatigueGain: approach === 'ATTACKING' ? 14 : approach === 'COUNTER' ? 9 : 11,
  };
}
