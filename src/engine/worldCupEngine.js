/**
 * National Team Call-Ups, Confederation-Based World Cup Qualifiers,
 * Inter-Confederation Play-Offs, and 48-Team FIFA World Cup Engine (2026+ Official Rules).
 * - 48 teams: 12 groups of 4 -> Top 2 + 8 best 3rd-place teams -> Round of 32 -> R16 -> QF -> SF -> Final.
 * - Confederation slots: UEFA 16 | CAF 9+1 | AFC 8+1 | CONMEBOL 6+1 | CONCACAF 6+2 | OFC 1+1.
 * - World Cup takes place every 4 years: 2030, 2034, 2038, 2042... (endYear % 4 === 2).
 */

import { getNationalityById, NATIONALITIES } from '../data/mockDatabase.js';
import { calculateOVR, clamp } from './playerEngine.js';

// Pure FIFA International Break weeks (never overlap with domestic league match weeks)
export const INTERNATIONAL_BREAK_WEEKS = [10, 19];

export const FIFA_CONFEDERATION_SLOTS = {
  UEFA: {
    id: 'UEFA',
    name: 'โซนยุโรป (UEFA)',
    directSlots: 16,
    playoffSlots: 0,
    qualifierLabel: 'ฟุตบอลโลกรอบคัดเลือก โซนยุโรป (UEFA)',
    directPointsTarget: 10,
    playoffPointsTarget: 10,
  },
  AFC: {
    id: 'AFC',
    name: 'โซนเอเชีย (AFC)',
    directSlots: 8,
    playoffSlots: 1,
    qualifierLabel: 'ฟุตบอลโลกรอบคัดเลือก โซนเอเชีย (AFC)',
    directPointsTarget: 9,
    playoffPointsTarget: 6,
  },
  CAF: {
    id: 'CAF',
    name: 'โซนแอฟริกา (CAF)',
    directSlots: 9,
    playoffSlots: 1,
    qualifierLabel: 'ฟุตบอลโลกรอบคัดเลือก โซนแอฟริกา (CAF)',
    directPointsTarget: 9,
    playoffPointsTarget: 6,
  },
  CONMEBOL: {
    id: 'CONMEBOL',
    name: 'โซนอเมริกาใต้ (CONMEBOL)',
    directSlots: 6,
    playoffSlots: 1,
    qualifierLabel: 'ฟุตบอลโลกรอบคัดเลือก โซนอเมริกาใต้ (CONMEBOL)',
    directPointsTarget: 9,
    playoffPointsTarget: 6,
  },
  CONCACAF: {
    id: 'CONCACAF',
    name: 'โซนอเมริกาเหนือ (CONCACAF)',
    directSlots: 6,
    playoffSlots: 2,
    qualifierLabel: 'ฟุตบอลโลกรอบคัดเลือก โซนคอนคาเคฟ (CONCACAF)',
    directPointsTarget: 8,
    playoffPointsTarget: 5,
  },
  OFC: {
    id: 'OFC',
    name: 'โซนโอเชียเนีย (OFC)',
    directSlots: 1,
    playoffSlots: 1,
    qualifierLabel: 'ฟุตบอลโลกรอบคัดเลือก โซนโอเชียเนีย (OFC)',
    directPointsTarget: 9,
    playoffPointsTarget: 6,
  },
};

/**
 * Extra regional FIFA member opponents so every confederation plays strictly
 * against real teams from its OWN confederation during World Cup Qualifiers!
 */
const CONFEDERATION_EXTRA_OPPONENTS = {
  AFC: [
    { id: 'AUS', name: 'ออสเตรเลีย', flag: '🇦🇺', confederation: 'AFC', strength: 77 },
    { id: 'IRN', name: 'อิหร่าน', flag: '🇮🇷', confederation: 'AFC', strength: 78 },
    { id: 'SAU', name: 'ซาอุดีอาระเบีย', flag: '🇸🇦', confederation: 'AFC', strength: 74 },
    { id: 'QAT', name: 'กาตาร์', flag: '🇶🇦', confederation: 'AFC', strength: 72 },
    { id: 'UZB', name: 'อุซเบกิสถาน', flag: '🇺🇿', confederation: 'AFC', strength: 73 },
    { id: 'VIE', name: 'เวียดนาม', flag: '🇻🇳', confederation: 'AFC', strength: 64 },
    { id: 'IDN', name: 'อินโดนีเซีย', flag: '🇮🇩', confederation: 'AFC', strength: 66 },
    { id: 'IRQ', name: 'อิรัก', flag: '🇮🇶', confederation: 'AFC', strength: 71 },
  ],
  CONMEBOL: [
    { id: 'COL', name: 'โคลอมเบีย', flag: '🇨🇴', confederation: 'CONMEBOL', strength: 82 },
    { id: 'ECU', name: 'เอกวาดอร์', flag: '🇪🇨', confederation: 'CONMEBOL', strength: 78 },
    { id: 'CHI', name: 'ชิลี', flag: '🇨🇱', confederation: 'CONMEBOL', strength: 75 },
    { id: 'PAR', name: 'ปารากวัย', flag: '🇵🇾', confederation: 'CONMEBOL', strength: 74 },
    { id: 'PER', name: 'เปรู', flag: '🇵🇪', confederation: 'CONMEBOL', strength: 72 },
  ],
  CONCACAF: [
    { id: 'MEX', name: 'เม็กซิโก', flag: '🇲🇽', confederation: 'CONCACAF', strength: 79 },
    { id: 'CAN', name: 'แคนาดา', flag: '🇨🇦', confederation: 'CONCACAF', strength: 77 },
    { id: 'CRC', name: 'คอสตาริกา', flag: '🇨🇷', confederation: 'CONCACAF', strength: 73 },
    { id: 'PAN', name: 'ปานามา', flag: '🇵🇦', confederation: 'CONCACAF', strength: 72 },
    { id: 'JAM', name: 'จาเมกา', flag: '🇯🇲', confederation: 'CONCACAF', strength: 71 },
  ],
  CAF: [
    { id: 'MAR', name: 'โมร็อกโก', flag: '🇲🇦', confederation: 'CAF', strength: 83 },
    { id: 'SEN', name: 'เซเนกัล', flag: '🇸🇳', confederation: 'CAF', strength: 80 },
    { id: 'EGY', name: 'อียิปต์', flag: '🇪🇬', confederation: 'CAF', strength: 78 },
    { id: 'NGA', name: 'ไนจีเรีย', flag: '🇳🇬', confederation: 'CAF', strength: 79 },
    { id: 'CIV', name: 'ไอวอรีโคสต์', flag: '🇨🇮', confederation: 'CAF', strength: 78 },
  ],
  OFC: [
    { id: 'NZL', name: 'นิวซีแลนด์', flag: '🇳🇿', confederation: 'OFC', strength: 70 },
    { id: 'FIJ', name: 'ฟิจิ', flag: '🇫🇯', confederation: 'OFC', strength: 58 },
    { id: 'NCL', name: 'นิวแคลิโดเนีย', flag: '🇳🇨', confederation: 'OFC', strength: 59 },
    { id: 'TAH', name: 'ตาฮีตี', flag: '🇵🇫', confederation: 'OFC', strength: 57 },
  ],
  UEFA: [
    { id: 'SUI', name: 'สวิตเซอร์แลนด์', flag: '🇨🇭', confederation: 'UEFA', strength: 81 },
    { id: 'DEN', name: 'เดนมาร์ก', flag: '🇩🇰', confederation: 'UEFA', strength: 80 },
    { id: 'AUT', name: 'ออสเตรีย', flag: '🇦🇹', confederation: 'UEFA', strength: 79 },
    { id: 'POL', name: 'โปแลนด์', flag: '🇵🇱', confederation: 'UEFA', strength: 78 },
  ],
};

export function getConfederationSlotMeta(confederationId = 'AFC') {
  return FIFA_CONFEDERATION_SLOTS[confederationId] || FIFA_CONFEDERATION_SLOTS.AFC;
}

export function getConfederationQualifierStatus(player) {
  const nation = getNationalityById(player?.nationality_id || 'THA');
  const conf = nation?.confederation || 'AFC';
  const slotMeta = getConfederationSlotMeta(conf);
  const intl = ensureInternationalState(player);
  const pts = intl.qualifierPoints || 0;
  const played = intl.qualifiersPlayed || 0;

  // High-ranked FIFA powers or players meeting direct points target qualify directly;
  // mid points enter Inter-Confederation Play-Offs (for non-UEFA confederations).
  let status = 'IN_PROGRESS';
  let statusLabel = 'กำลังแข่งขันรอบคัดเลือก';
  if (pts >= slotMeta.directPointsTarget || (nation.strength >= 82 && played >= 2)) {
    status = 'QUALIFIED';
    statusLabel = 'คว้าตั๋วฟุตบอลโลกรอบสุดท้าย (48 ทีม) แล้ว!';
  } else if (slotMeta.playoffSlots > 0 && pts >= slotMeta.playoffPointsTarget) {
    status = 'PLAYOFF';
    statusLabel = 'ได้สิทธิ์ลุยรอบเพลย์ออฟข้ามทวีป (6 ทีมคัด 2)';
  }

  return {
    confederation: conf,
    slotMeta,
    played,
    points: pts,
    status,
    statusLabel,
  };
}

const WORLD_CUP_HOSTS = {
  2030: 'สเปน / โปรตุเกส / โมร็อกโก',
  2034: 'ซาอุดีอาระเบีย',
  2038: 'สหรัฐอเมริกา / อังกฤษ',
  2042: 'บราซิล / อาร์เจนตินา',
  2046: 'ญี่ปุ่น / เกาหลีใต้',
};

export function isWorldCupYear(endYear) {
  return Number(endYear) >= 2030 && Number(endYear) % 4 === 2;
}

export function getNextWorldCupYear(currentYear) {
  let y = Math.max(2030, Number(currentYear) || 2026);
  while (y % 4 !== 2) {
    y += 1;
  }
  return y;
}

export function getWorldCupHost(year) {
  return WORLD_CUP_HOSTS[year] || 'เจ้าภาพร่วมนานาชาติ';
}

export function createInitialInternationalState() {
  return {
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
  };
}

export function ensureInternationalState(player) {
  const base = createInitialInternationalState();
  if (!player?.international) return base;
  return {
    ...base,
    ...player.international,
    recentCapsLog: Array.isArray(player.international.recentCapsLog)
      ? player.international.recentCapsLog
      : [],
    worldCupHistory: Array.isArray(player.international.worldCupHistory)
      ? player.international.worldCupHistory
      : [],
  };
}

/**
 * Computes the OVR threshold and selection chance for the player's National Team.
 * Higher-ranked nations (Brazil, France, England, Spain) require higher OVR than smaller nations.
 */
export function evaluateNationalTeamStanding(player) {
  const nation = getNationalityById(player?.nationality_id || 'THA');
  const nationStrength = nation?.strength ?? 75;
  const ovr = calculateOVR(player.attributes, player.position);
  const avgRating = player.season_stats?.avg_rating || 6.6;
  const isFirstTeam = player.squad_role === 'FIRST_TEAM';
  const hype = player.media_hype || 15;

  // Threshold scales smoothly with nation strength:
  // Thailand (strength 65) -> minOvr ~58 | England/Spain (strength 88) -> minOvr ~70
  const requiredOvr = Math.round(32 + nationStrength * 0.43);
  const score =
    (ovr - requiredOvr) * 4.5 +
    (avgRating - 6.6) * 18 +
    (isFirstTeam ? 14 : player.squad_role === 'U19' ? 4 : -6) +
    hype * 0.18 +
    (player.international?.caps || 0) * 1.2;

  const selectionChance = clamp(Math.round(50 + score), 0, 99);

  let statusLabel = 'ยังไม่ติดโผทีมชาติ';
  let statusTone = 'slate';
  if (selectionChance >= 78) {
    statusLabel = 'ตัวหลักทีมชาติ (Core Squad)';
    statusTone = 'emerald';
  } else if (selectionChance >= 55) {
    statusLabel = 'อยู่ในข่ายเรียกติดทีมชาติ (Contender)';
    statusTone = 'sky';
  } else if (selectionChance >= 35) {
    statusLabel = 'แมวมองทีมชาติกำลังจับตา (Watchlist)';
    statusTone = 'amber';
  }

  return {
    nation,
    nationStrength,
    ovr,
    requiredOvr,
    selectionChance,
    statusLabel,
    statusTone,
    isEligibleNow: selectionChance >= 52 && (player.injury_weeks || 0) === 0,
  };
}

/**
 * Generates an International Break World Cup Qualifier match event (Week 10 & Week 20).
 */
export function rollInternationalCallUp(player, season, week, dateFormatted) {
  if (!INTERNATIONAL_BREAK_WEEKS.includes(Number(week))) return null;
  if ((player.injury_weeks || 0) > 0) return null;

  const standing = evaluateNationalTeamStanding(player);
  if (standing.selectionChance < 48) return null;

  // Roll against selectionChance
  if (Math.random() * 100 > standing.selectionChance) return null;

  const conf = standing.nation.confederation || 'AFC';
  const slotMeta = getConfederationSlotMeta(conf);
  const sameConfFromMain = NATIONALITIES.filter(
    (n) => n.id !== standing.nation.id && n.confederation === conf
  );
  const extraConf = (CONFEDERATION_EXTRA_OPPONENTS[conf] || []).filter(
    (n) => n.id !== standing.nation.id
  );
  const opponents = [...sameConfFromMain, ...extraConf];
  const fallbackPool = NATIONALITIES.filter((n) => n.id !== standing.nation.id);
  const pool = opponents.length > 0 ? opponents : fallbackPool;
  const opponent = pool[Math.floor(Math.random() * pool.length)];

  return {
    id: `INTL_S${season}_W${week}`,
    season,
    week,
    dateFormatted,
    type: 'WC_QUALIFIER',
    title: slotMeta.qualifierLabel,
    confederation: conf,
    playerNation: standing.nation,
    opponentNation: opponent,
    selectionChance: standing.selectionChance,
  };
}

/**
 * Resolves a single International Qualifier / World Cup match with tactical style choice.
 */
export function simulateInternationalMatch({
  player,
  playerNation,
  opponentNation,
  approach = 'BALANCED', // 'ATTACKING' | 'BALANCED' | 'DISCIPLINED'
  stageLabel = 'รอบคัดเลือกฟุตบอลโลก',
  allowDraw = true,
}) {
  const ovr = calculateOVR(player.attributes, player.position);
  const myStrength = (playerNation?.strength ?? 74) * 0.72 + ovr * 0.28;
  const oppStrength = opponentNation?.strength ?? 76;

  const approachAttackMod = approach === 'ATTACKING' ? 0.35 : approach === 'DISCIPLINED' ? -0.15 : 0.1;
  const approachDefMod = approach === 'DISCIPLINED' ? -0.35 : approach === 'ATTACKING' ? 0.28 : 0;

  const diff = (myStrength - oppStrength) / 14;
  const myExpected = Math.max(0.35, 1.3 + diff + approachAttackMod + (Math.random() - 0.5) * 0.9);
  const oppExpected = Math.max(0.25, 1.15 - diff + approachDefMod + (Math.random() - 0.5) * 0.9);

  let myGoals = Math.max(0, Math.round(myExpected + (Math.random() - 0.45) * 1.4));
  let oppGoals = Math.max(0, Math.round(oppExpected + (Math.random() - 0.45) * 1.4));

  let decidedByPenalties = false;
  let penaltyScore = null;

  if (!allowDraw && myGoals === oppGoals) {
    decidedByPenalties = true;
    const penAdvantage = (ovr - 65) * 0.008 + ((player.attributes.composure || 55) - 55) * 0.005;
    const winPen = Math.random() < clamp(50 + penAdvantage * 100, 25, 78) / 100;
    penaltyScore = winPen ? '5 - 4' : '3 - 4';
    if (winPen) {
      // Keep regulation score but mark winner
    }
  }

  const won = decidedByPenalties ? penaltyScore === '5 - 4' : myGoals > oppGoals;
  const drew = !decidedByPenalties && myGoals === oppGoals;
  const result = won ? 'WIN' : drew ? 'DRAW' : 'LOSS';

  // Player individual contribution
  const pos = player.position;
  let playerGoals = 0;
  let playerAssists = 0;

  for (let g = 0; g < myGoals; g += 1) {
    const goalShare =
      pos === 'ST' ? 0.48 : pos === 'LW' || pos === 'RW' ? 0.34 : pos === 'CM' ? 0.2 : pos === 'CB' ? 0.08 : 0.0;
    const assistShare =
      pos === 'CM' ? 0.42 : pos === 'LW' || pos === 'RW' ? 0.36 : pos === 'ST' ? 0.2 : pos === 'CB' ? 0.1 : 0.03;

    const r = Math.random();
    if (r < goalShare * (0.75 + ovr / 180)) {
      playerGoals += 1;
    } else if (r < goalShare + assistShare * (0.75 + ovr / 180)) {
      playerAssists += 1;
    }
  }

  const baseRating =
    6.4 +
    (won ? 0.6 : drew ? 0.15 : -0.45) +
    playerGoals * 0.85 +
    playerAssists * 0.55 +
    (pos === 'GK' || pos === 'CB' ? (oppGoals === 0 ? 0.8 : -oppGoals * 0.2) : 0) +
    (Math.random() - 0.5) * 0.6;

  const rating = Number(Math.max(5.0, Math.min(9.9, baseRating)).toFixed(1));
  const isMotm = rating >= 8.2 || playerGoals >= 2;

  return {
    stageLabel,
    playerNation,
    opponentNation,
    myGoals,
    oppGoals,
    decidedByPenalties,
    penaltyScore,
    result,
    won,
    drew,
    playerGoals,
    playerAssists,
    rating,
    isMotm,
    fatigueGain: approach === 'ATTACKING' ? 10 : 7,
    hypeGain: (won ? 4 : 1) + playerGoals * 3 + (isMotm ? 3 : 0),
    moraleDelta: won ? 6 : drew ? 2 : -4,
  };
}

/**
 * Builds the 48-Team FIFA World Cup Finals (2026+ Official Format):
 * - If the nation finished in its Confederation's Play-Off slot, starts with a 1-leg Inter-Confederation Play-Off!
 * - Group Stage: 12 Groups of 4 teams -> Top 2 + 8 Best 3rd-Place Teams advance to Round of 32 (R32).
 * - Knockout: R32 -> R16 -> QF -> SF -> FINAL.
 */
export function createWorldCupTournament(player, year) {
  const playerNation = getNationalityById(player.nationality_id || 'THA');
  const qualStatus = getConfederationQualifierStatus(player);
  const needsInterPlayoff =
    qualStatus.status === 'PLAYOFF' && qualStatus.slotMeta.playoffSlots > 0;

  const allWorldNations = [
    ...NATIONALITIES,
    ...Object.values(CONFEDERATION_EXTRA_OPPONENTS).flat(),
  ].filter((n, idx, arr) => n.id !== playerNation.id && arr.findIndex((x) => x.id === n.id) === idx);

  const pool = [...allWorldNations].sort(() => Math.random() - 0.5);

  // Pick a non-UEFA inter-confederation play-off opponent from a different confederation
  const playoffPool = pool.filter(
    (n) => n.confederation !== 'UEFA' && n.confederation !== playerNation.confederation
  );
  const playoffOpponent = playoffPool[0] || pool[0];

  const groupOpponents = pool.filter((n) => n.id !== playoffOpponent?.id).slice(0, 3);
  const knockoutPool = pool.filter(
    (n) => n.id !== playoffOpponent?.id && !groupOpponents.some((g) => g.id === n.id)
  );

  const groupTeams = [playerNation, ...groupOpponents].map((n) => ({
    nation: n,
    id: n.id,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    points: 0,
    isPlayer: n.id === playerNation.id,
  }));

  return {
    year,
    formatTeams: 48,
    host: getWorldCupHost(year),
    playerNation,
    stage: needsInterPlayoff ? 'INTER_PLAYOFF' : 'GROUP', // 'INTER_PLAYOFF' | 'GROUP' | 'R32' | 'R16' | 'QF' | 'SF' | 'FINAL' | 'COMPLETE'
    groupMatchIndex: 0, // 0, 1, 2
    groupOpponents,
    groupTable: groupTeams,
    knockoutPool,
    currentOpponent: needsInterPlayoff ? playoffOpponent : groupOpponents[0],
    qualifiedViaThirdPlace: false,
    matchesLog: [],
    tournamentStats: {
      matches: 0,
      goals: 0,
      assists: 0,
      ratingSum: 0,
    },
    finalOutcome: null, // 'CHAMPION' | 'RUNNER_UP' | 'SEMI_FINAL' | 'QUARTER_FINAL' | 'ROUND_OF_16' | 'ROUND_OF_32' | 'GROUP_STAGE' | 'PLAYOFF_EXIT'
    awards: [],
    eliminated: false,
  };
}

function sortGroupTable(table) {
  return [...table].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return b.nation.strength - a.nation.strength;
  });
}

function applyMatchToGroupRow(table, teamAId, teamBId, goalsA, goalsB) {
  return table.map((row) => {
    if (row.id !== teamAId && row.id !== teamBId) return row;
    const isA = row.id === teamAId;
    const gf = isA ? goalsA : goalsB;
    const ga = isA ? goalsB : goalsA;
    const won = gf > ga ? 1 : 0;
    const drawn = gf === ga ? 1 : 0;
    const lost = gf < ga ? 1 : 0;
    return {
      ...row,
      played: row.played + 1,
      won: row.won + won,
      drawn: row.drawn + drawn,
      lost: row.lost + lost,
      gf: row.gf + gf,
      ga: row.ga + ga,
      gd: row.gd + (gf - ga),
      points: row.points + won * 3 + drawn,
    };
  });
}

/**
 * Advances the active World Cup tournament by playing the current match
 * (supports an externally played live MatchSimulator result via `liveResult`).
 */
export function playWorldCupStep(tournament, player, approach = 'BALANCED', liveResult = null) {
  if (!tournament || tournament.stage === 'COMPLETE') return { tournament, matchResult: null };

  const stageLabels = {
    INTER_PLAYOFF: 'รอบเพลย์ออฟข้ามทวีป (Inter-Confederation Play-Off)',
    GROUP: `รอบแบ่งกลุ่ม (48 ทีม) นัดที่ ${tournament.groupMatchIndex + 1}/3`,
    R32: 'รอบ 32 ทีมสุดท้าย (Round of 32)',
    R16: 'รอบ 16 ทีมสุดท้าย (Round of 16)',
    QF: 'รอบ 8 ทีมสุดท้าย (Quarter-Final)',
    SF: 'รอบรองชนะเลิศ (Semi-Final)',
    FINAL: 'รอบชิงชนะเลิศฟุตบอลโลก (World Cup Final)',
  };

  const allowDraw = tournament.stage === 'GROUP';
  const stageLabel = stageLabels[tournament.stage] || 'ฟุตบอลโลก';
  const matchResult = liveResult
    ? {
        stageLabel,
        playerNation: tournament.playerNation,
        opponentNation: tournament.currentOpponent,
        myGoals: liveResult.myGoals ?? 0,
        oppGoals: liveResult.oppGoals ?? 0,
        decidedByPenalties: Boolean(liveResult.decidedByPenalties),
        penaltyScore: liveResult.penaltyScore || null,
        result: liveResult.won ? 'WIN' : liveResult.drew ? 'DRAW' : 'LOSS',
        won: Boolean(liveResult.won),
        drew: Boolean(liveResult.drew),
        playerGoals: liveResult.playerGoals ?? 0,
        playerAssists: liveResult.playerAssists ?? 0,
        rating: Number((liveResult.rating ?? 6.5).toFixed(1)),
        isMotm: Boolean(liveResult.isMotm),
        fatigueGain: liveResult.fatigueGain ?? 9,
        hypeGain: (liveResult.won ? 4 : 1) + (liveResult.playerGoals ?? 0) * 3 + (liveResult.isMotm ? 3 : 0),
        moraleDelta: liveResult.won ? 6 : liveResult.drew ? 2 : -4,
      }
    : simulateInternationalMatch({
        player,
        playerNation: tournament.playerNation,
        opponentNation: tournament.currentOpponent,
        approach,
        stageLabel,
        allowDraw,
      });

  const nextStats = {
    matches: tournament.tournamentStats.matches + 1,
    goals: tournament.tournamentStats.goals + matchResult.playerGoals,
    assists: tournament.tournamentStats.assists + matchResult.playerAssists,
    ratingSum: Number((tournament.tournamentStats.ratingSum + matchResult.rating).toFixed(2)),
  };

  const nextMatchesLog = [matchResult, ...tournament.matchesLog];

  // Handle INTER-CONFEDERATION PLAY-OFF (6 teams -> 2 spots)
  if (tournament.stage === 'INTER_PLAYOFF') {
    if (matchResult.won) {
      return {
        matchResult,
        tournament: {
          ...tournament,
          stage: 'GROUP',
          groupMatchIndex: 0,
          currentOpponent: tournament.groupOpponents[0],
          matchesLog: nextMatchesLog,
          tournamentStats: nextStats,
        },
      };
    }
    return {
      matchResult,
      tournament: finalizeWorldCupAwards({
        ...tournament,
        stage: 'COMPLETE',
        matchesLog: nextMatchesLog,
        tournamentStats: nextStats,
        finalOutcome: 'PLAYOFF_EXIT',
        eliminated: true,
      }),
    };
  }

  // Handle GROUP STAGE (48-Team Rule: Top 2 + Best 8 of 12 3rd-place teams advance to R32)
  if (tournament.stage === 'GROUP') {
    let nextTable = applyMatchToGroupRow(
      tournament.groupTable,
      tournament.playerNation.id,
      tournament.currentOpponent.id,
      matchResult.myGoals,
      matchResult.oppGoals
    );

    // Simulate the other group match on this matchday
    const otherTeams = tournament.groupOpponents.filter((n) => n.id !== tournament.currentOpponent.id);
    if (otherTeams.length === 2) {
      const [t1, t2] = otherTeams;
      const g1 = Math.max(0, Math.round(1.1 + (t1.strength - t2.strength) / 20 + (Math.random() - 0.5) * 1.5));
      const g2 = Math.max(0, Math.round(1.1 + (t2.strength - t1.strength) / 20 + (Math.random() - 0.5) * 1.5));
      nextTable = applyMatchToGroupRow(nextTable, t1.id, t2.id, g1, g2);
    }

    const sortedTable = sortGroupTable(nextTable);
    const nextIdx = tournament.groupMatchIndex + 1;

    if (nextIdx < 3) {
      return {
        matchResult,
        tournament: {
          ...tournament,
          groupMatchIndex: nextIdx,
          groupTable: sortedTable,
          currentOpponent: tournament.groupOpponents[nextIdx],
          matchesLog: nextMatchesLog,
          tournamentStats: nextStats,
        },
      };
    }

    // Group stage finished — check Top 2 OR Top 8 of 12 3rd-place teams!
    const myRank = sortedTable.findIndex((r) => r.isPlayer) + 1;
    const myRow = sortedTable[myRank - 1];
    const qualifiedAsBestThird =
      myRank === 3 && (myRow.points >= 4 || (myRow.points === 3 && myRow.gd >= -1));

    if (myRank <= 2 || qualifiedAsBestThird) {
      const nextOpp = tournament.knockoutPool[0] || NATIONALITIES[0];
      return {
        matchResult,
        tournament: {
          ...tournament,
          stage: 'R32',
          groupMatchIndex: 3,
          groupTable: sortedTable,
          currentOpponent: nextOpp,
          qualifiedViaThirdPlace: qualifiedAsBestThird,
          matchesLog: nextMatchesLog,
          tournamentStats: nextStats,
        },
      };
    }

    return {
      matchResult,
      tournament: finalizeWorldCupAwards({
        ...tournament,
        stage: 'COMPLETE',
        groupMatchIndex: 3,
        groupTable: sortedTable,
        matchesLog: nextMatchesLog,
        tournamentStats: nextStats,
        finalOutcome: 'GROUP_STAGE',
        eliminated: true,
      }),
    };
  }

  // Handle KNOCKOUT STAGES (Official 48-Team Bracket: R32 -> R16 -> QF -> SF -> FINAL)
  const knockoutOrder = ['R32', 'R16', 'QF', 'SF', 'FINAL'];
  const currentIdx = knockoutOrder.indexOf(tournament.stage);

  if (!matchResult.won) {
    const lossOutcomeMap = {
      R32: 'ROUND_OF_32',
      R16: 'ROUND_OF_16',
      QF: 'QUARTER_FINAL',
      SF: 'SEMI_FINAL',
      FINAL: 'RUNNER_UP',
    };
    return {
      matchResult,
      tournament: finalizeWorldCupAwards({
        ...tournament,
        stage: 'COMPLETE',
        matchesLog: nextMatchesLog,
        tournamentStats: nextStats,
        finalOutcome: lossOutcomeMap[tournament.stage] || 'ROUND_OF_16',
        eliminated: tournament.stage !== 'FINAL',
      }),
    };
  }

  if (tournament.stage === 'FINAL') {
    return {
      matchResult,
      tournament: finalizeWorldCupAwards({
        ...tournament,
        stage: 'COMPLETE',
        matchesLog: nextMatchesLog,
        tournamentStats: nextStats,
        finalOutcome: 'CHAMPION',
        eliminated: false,
      }),
    };
  }

  const nextStage = knockoutOrder[currentIdx + 1];
  const nextOpp =
    tournament.knockoutPool[currentIdx + 1] ||
    NATIONALITIES.find((n) => n.id !== tournament.playerNation.id) ||
    NATIONALITIES[0];

  return {
    matchResult,
    tournament: {
      ...tournament,
      stage: nextStage,
      currentOpponent: nextOpp,
      matchesLog: nextMatchesLog,
      tournamentStats: nextStats,
    },
  };
}

function finalizeWorldCupAwards(tournament) {
  const awards = [];
  const avgRating =
    tournament.tournamentStats.matches > 0
      ? tournament.tournamentStats.ratingSum / tournament.tournamentStats.matches
      : 0;

  if (tournament.finalOutcome === 'CHAMPION') {
    awards.push({
      id: `WC_CHAMP_${tournament.year}`,
      code: 'WORLD_CUP_CHAMPION',
      title: `🏆 แชมป์ฟุตบอลโลก ${tournament.year} (FIFA World Cup Champion)`,
      tier: 'LEGEND',
      year: tournament.year,
      clubName: `ทีมชาติ${tournament.playerNation.name}`,
      detail: `สร้างประวัติศาสตร์พาทีมชาติ${tournament.playerNation.name} ครองแชมป์ฟุตบอลโลก ${tournament.year}!`,
    });
  } else if (tournament.finalOutcome === 'RUNNER_UP') {
    awards.push({
      id: `WC_RUNNER_${tournament.year}`,
      code: 'WORLD_CUP_RUNNER_UP',
      title: `🥈 รองแชมป์ฟุตบอลโลก ${tournament.year}`,
      tier: 'GOLD',
      year: tournament.year,
      clubName: `ทีมชาติ${tournament.playerNation.name}`,
      detail: `เข้าชิงชนะเลิศฟุตบอลโลก ${tournament.year} กับทีมชาติ${tournament.playerNation.name}`,
    });
  }

  if (tournament.tournamentStats.goals >= 5) {
    awards.push({
      id: `WC_BOOT_${tournament.year}`,
      code: 'WC_GOLDEN_BOOT',
      title: `รางวัลดาวซัลโวฟุตบอลโลก ${tournament.year} (World Cup Golden Boot)`,
      tier: 'LEGEND',
      year: tournament.year,
      clubName: `ทีมชาติ${tournament.playerNation.name}`,
      detail: `ทำไป ${tournament.tournamentStats.goals} ประตู ในศึกฟุตบอลโลก ${tournament.year}`,
    });
  }

  if (
    (tournament.finalOutcome === 'CHAMPION' || tournament.finalOutcome === 'RUNNER_UP') &&
    avgRating >= 7.6
  ) {
    awards.push({
      id: `WC_BALL_${tournament.year}`,
      code: 'WC_GOLDEN_BALL',
      title: `นักเตะยอดเยี่ยมฟุตบอลโลก ${tournament.year} (Golden Ball)`,
      tier: 'LEGEND',
      year: tournament.year,
      clubName: `ทีมชาติ${tournament.playerNation.name}`,
      detail: `เรตติ้งเฉลี่ย ${avgRating.toFixed(2)} (${tournament.tournamentStats.goals}G ${tournament.tournamentStats.assists}A)`,
    });
  }

  return {
    ...tournament,
    awards,
  };
}

export const WORLD_CUP_OUTCOME_LABELS = {
  CHAMPION: '🏆 แชมป์ฟุตบอลโลก!',
  RUNNER_UP: '🥈 รองแชมป์ฟุตบอลโลก',
  SEMI_FINAL: 'เข้าถึงรอบรองชนะเลิศ (Top 4)',
  QUARTER_FINAL: 'เข้าถึงรอบ 8 ทีมสุดท้าย',
  ROUND_OF_16: 'เข้าถึงรอบ 16 ทีมสุดท้าย',
  ROUND_OF_32: 'เข้าถึงรอบ 32 ทีมสุดท้าย',
  GROUP_STAGE: 'ตกรอบแบ่งกลุ่ม',
  PLAYOFF_EXIT: 'ตกรอบเพลย์ออฟข้ามทวีป',
};
