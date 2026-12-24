/**
 * Pure functions for the Domestic Transfer Market, Loan Pathways,
 * Transfer Windows (W1-3 & W15-17), and 3-Tier Agent Network.
 */

import {
  CURRENCY_SCALES,
  getClubsByLeague,
  getCountryById,
  getLeagueById,
  getSeniorLeagueByCountry,
  getSeniorLeaguesByCountry,
  getYouthLeagueByCountry,
} from '../data/mockDatabase.js';
import { getActiveDatabase } from '../data/databaseLoader.js';
import { calculateMarketValue, calculateOVR, clamp } from './playerEngine.js';
import { generateContractOffer } from './contractEngine.js';

export const AGENTS = [
  {
    id: 'FAMILY',
    name: 'ผู้ดูแลครอบครัว / เอเย่นต์ท้องถิ่น',
    english_name: 'Family / Local Handler',
    tier: 1,
    commission_rate: 0.03,
    network_rating: 30,
    negotiation_bonus: 0.0,
    retainer_fee: 0,
    min_ovr: 0,
    description: 'ดูแลกันเองแบบครอบครัว ค่าคอมมิชชันต่ำมาก 3% แต่เครือข่ายแมวมองจำกัด',
    perks: ['ค่าคอมมิชชันต่ำสุด 3%', 'ไม่มีค่าธรรมเนียมแรกเข้า', 'เหมาะกับช่วงเริ่มต้นอาชีพ'],
  },
  {
    id: 'REGIONAL',
    name: 'เอเย่นต์ไลเซนส์ระดับภูมิภาค',
    english_name: 'Regional Licensed Agent',
    tier: 2,
    commission_rate: 0.07,
    network_rating: 65,
    negotiation_bonus: 0.12,
    retainer_fee: 15000,
    min_ovr: 56,
    description: 'มีเครือข่ายตรงกับสโมสรชั้นนำในไทยลีก ช่วยเพิ่มเพดานต่อรองค่าเหนื่อย +12%',
    perks: ['เครือข่ายแมวมอง 65/100', 'เพิ่มอำนาจต่อรองสัญญา +12%', 'ดึงข้อเสนอทีมใหญ่และยืมตัวได้ไวขึ้น'],
  },
  {
    id: 'SUPER_AGENT',
    name: 'ซูเปอร์เอเย่นต์ระดับเอเชีย-ยุโรป',
    english_name: 'Super-Agent',
    tier: 3,
    commission_rate: 0.12,
    network_rating: 95,
    negotiation_bonus: 0.24,
    retainer_fee: 50000,
    min_ovr: 68,
    description: 'เอเย่นต์ระดับท็อป ปั่นกระแสตลาดและดันเพดานค่าเหนื่อยสูงสุด +24%',
    perks: ['เครือข่ายแมวมองสูงสุด 95/100', 'เพิ่มอำนาจต่อรองสัญญา +24%', 'กระตุ้นดีลซื้อขายและฉีกสัญญา'],
  },
];

export function getAgentById(agentId) {
  return AGENTS.find((a) => a.id === agentId) || AGENTS[0];
}

/**
 * Checks whether a player meets requirements to hire an agent tier.
 * Players with WEALTHY family background get easier access to Regional tier.
 */
export function canHireAgent(agent, player) {
  if (!agent || !player) {
    return { eligible: false, reason: 'ข้อมูลไม่ครบถ้วน', effectiveFee: 0 };
  }

  const ovr = calculateOVR(player.attributes, player.position);
  const country = getCountryById(player.nationality_id || 'THA');
  const scale = CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[country?.id] ?? 1;
  const currencySymbol = country?.currency_symbol ?? '฿';

  const isWealthyDiscount = agent.id === 'REGIONAL' && player.family_background === 'WEALTHY';
  const requiredOvr = isWealthyDiscount ? Math.max(0, agent.min_ovr - 4) : agent.min_ovr;
  const rawRetainer = agent.retainer_fee || 0;
  const scaledRetainer =
    rawRetainer === 0
      ? 0
      : scale === 1
        ? rawRetainer
        : Math.max(50, Math.round((rawRetainer * scale) / 50) * 50);
  const effectiveFee = isWealthyDiscount
    ? scale === 1
      ? Math.round(scaledRetainer * 0.7)
      : Math.max(50, Math.round((scaledRetainer * 0.7) / 10) * 10)
    : scaledRetainer;

  if (ovr < requiredOvr) {
    return {
      eligible: false,
      reason: `ต้องมี OVR ≥ ${requiredOvr} (ปัจจุบัน ${ovr})`,
      effectiveFee,
      isWealthyDiscount,
    };
  }

  if ((player.money ?? 0) < effectiveFee) {
    return {
      eligible: false,
      reason: `เงินไม่พอค่าธรรมเนียมแรกเข้า (${currencySymbol}${effectiveFee.toLocaleString('th-TH')})`,
      effectiveFee,
      isWealthyDiscount,
    };
  }

  return {
    eligible: true,
    reason: isWealthyDiscount ? 'สิทธิพิเศษครอบครัวฐานะดี: ลดค่าแรกเข้า 30%' : 'พร้อมเซ็นสัญญาร่วมงาน',
    effectiveFee,
    isWealthyDiscount,
  };
}

/**
 * Domestic Transfer Windows: Pre-Season (W1-3) and Mid-Season (W15-17).
 */
export function isTransferWindowOpen(week) {
  const w = Number(week);
  return (w >= 1 && w <= 3) || (w >= 15 && w <= 17);
}

/**
 * Returns structured Thai metadata about the current transfer window status.
 */
export function getTransferWindowInfo(week) {
  const w = Number(week);
  if (w >= 1 && w <= 3) {
    return {
      isOpen: true,
      phase: 'PRE_SEASON',
      label: 'ตลาดพรีซีซันเปิดทำการ (W1–W3)',
      closesWeek: 3,
      nextWindowWeek: null,
    };
  }
  if (w >= 15 && w <= 17) {
    return {
      isOpen: true,
      phase: 'MID_SEASON',
      label: 'ตลาดกลางฤดูกาลเปิดทำการ (W15–W17)',
      closesWeek: 17,
      nextWindowWeek: null,
    };
  }
  return {
    isOpen: false,
    phase: 'CLOSED',
    label: 'ตลาดซื้อขายปิดทำการ',
    closesWeek: null,
    nextWindowWeek: w < 15 ? 15 : 1,
  };
}

function deterministicUnit(seedStr) {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 1000) / 1000;
}

/**
 * Evaluates Multi-Division + Global Cross-Region scout interest across all 6 FIFA confederations!
 * Returns top 6 sorted clubs with destination country, region, division tier, and scope tag.
 */
export function evaluateScoutInterest(player, currentClub) {
  if (!player) return [];

  const ovr = calculateOVR(player.attributes, player.position);
  const marketValue = calculateMarketValue(player);
  const agent = getAgentById(player.agent_id);
  const avgRating = player.season_stats?.avg_rating || 6.6;
  const currentRep = currentClub?.reputation ?? 65;
  const transferListBoost = player.transfer_listed ? 14 : 0;

  const db = getActiveDatabase();
  const clubLeague = currentClub?.league_id ? getLeagueById(currentClub.league_id) : null;
  const countryId = clubLeague?.country_id || player.nationality_id || 'ENG';
  const country = getCountryById(countryId);
  const scale = CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[countryId] ?? 1;
  const youthLeague = getYouthLeagueByCountry(countryId);
  const seniorLeagues = getSeniorLeaguesByCountry(countryId);
  const youthLeagueId = youthLeague?.id || 'ENG_YOUTH_1';
  const domesticSeniorIds = new Set(seniorLeagues.map((l) => l.id));

  // Build candidate pool:
  // 1) All domestic clubs (Youth + Tier 1/2/3 Senior)
  // 2) Cross-region global Senior clubs when player is U19+ or has solid OVR/agent network!
  const allowInternational =
    player.squad_role === 'FIRST_TEAM' ||
    (player.squad_role === 'U19' && ovr >= 58) ||
    agent.network_rating >= 60;

  const leagueById = new Map(db.leagues.map((l) => [l.id, l]));
  const countryById = new Map(db.countries.map((c) => [c.id, c]));

  const candidateClubs = db.clubs.filter((club) => {
    if (club.id === currentClub?.id) return false;
    if (player.loan_from_club_id && club.id === player.loan_from_club_id) return false;

    const targetLeague = leagueById.get(club.league_id);
    if (!targetLeague) return false;
    const isDomestic = targetLeague.country_id === countryId;

    if (player.squad_role === 'FIRST_TEAM') {
      if (targetLeague.type !== 'SENIOR') return false;
      if (isDomestic) return true;
      return allowInternational;
    }
    if (player.squad_role === 'U19') {
      if (isDomestic && (club.league_id === youthLeagueId || domesticSeniorIds.has(club.league_id))) {
        return true;
      }
      // Rising U19 wonderkids can get international Tier 2 / Tier 1 offers
      return allowInternational && targetLeague.type === 'SENIOR' && club.reputation <= ovr + 16;
    }
    // U17 stays in domestic youth & lower domestic senior tiers
    return isDomestic && (club.league_id === youthLeagueId || (targetLeague.type === 'SENIOR' && (targetLeague.tier || 1) >= 2));
  });

  const feeStep = scale === 1 ? 5000 : 500;
  const minFee = scale === 1 ? 25000 : 2500;
  const favIds = Array.isArray(player.favorite_clubs) ? player.favorite_clubs : [];

  const scored = candidateClubs
    .map((club) => {
      const targetLeague = leagueById.get(club.league_id);
      const targetCountry = countryById.get(targetLeague?.country_id || countryId);
      const isDomestic = targetLeague?.country_id === countryId;
      const isCrossRegion =
        targetCountry?.confederation_id &&
        country?.confederation_id &&
        targetCountry.confederation_id !== country.confederation_id;

      const repDelta = club.reputation - currentRep;
      const ovrBenchmark = club.reputation * 0.72;
      const ovrFit = (ovr - ovrBenchmark) * 3.1;
      const formBonus = (avgRating - 6.4) * 18;
      const agentBoost = agent.network_rating * 0.25;
      const isFavoriteClub =
        favIds.includes(club.id) || (club.parent_club_id && favIds.includes(club.parent_club_id));
      const favoriteBoost = isFavoriteClub ? 8 : 0;
      const leagueJumpPenalty =
        player.squad_role !== 'FIRST_TEAM' && targetLeague?.type === 'SENIOR' && (targetLeague?.tier || 1) === 1
          ? -6
          : 0;
      const internationalFriction = isDomestic ? 2 : isCrossRegion ? -5 : -2;
      const realisticFit = repDelta > 16 ? -9 : repDelta < -18 ? -6 : 5;

      const interestScore = clamp(
        34 +
          ovrFit +
          formBonus +
          agentBoost +
          transferListBoost +
          realisticFit +
          leagueJumpPenalty +
          favoriteBoost +
          internationalFriction,
        0,
        100
      );

      let interestLabel = 'จับตามองห่างๆ';
      if (interestScore >= 80) interestLabel = 'ต้องการตัวด่วน';
      else if (interestScore >= 65) interestLabel = 'พร้อมยื่นข้อเสนอ';
      else if (interestScore >= 52) interestLabel = 'แมวมองส่งรายงานแล้ว';

      const scope = !isDomestic
        ? isCrossRegion
          ? 'CROSS_REGION'
          : 'INTERNATIONAL'
        : targetLeague?.id !== clubLeague?.id
          ? 'CROSS_DIVISION'
          : 'DOMESTIC';

      return {
        club,
        club_id: club.id,
        targetLeague,
        targetCountry,
        scope,
        isFavoriteClub,
        interestScore,
        interestLabel,
        estimatedFee: Math.max(
          minFee,
          Math.round((marketValue * (0.95 + interestScore * 0.002)) / feeStep) * feeStep
        ),
        isStepUp:
          club.reputation > currentRep ||
          (targetLeague?.tier || 1) < (clubLeague?.tier || 1) ||
          (player.squad_role !== 'FIRST_TEAM' && targetLeague?.type === 'SENIOR'),
      };
    })
    .filter((entry) => entry.interestScore >= 46)
    .sort((a, b) => b.interestScore - a.interestScore);

  // Pick a diverse mix of top domestic + international/cross-division clubs so the world feels alive!
  const domesticTop = scored.filter((e) => e.scope === 'DOMESTIC' || e.scope === 'CROSS_DIVISION').slice(0, 3);
  const intlTop = scored.filter((e) => e.scope === 'INTERNATIONAL' || e.scope === 'CROSS_REGION').slice(0, 3);
  const merged = [...domesticTop, ...intlTop]
    .sort((a, b) => b.interestScore - a.interestScore);

  return (merged.length >= 4 ? merged : scored).slice(0, 6);
}

/**
 * Generates concrete domestic Transfer & Loan offers when the transfer window is open.
 */
export function generateTransferAndLoanOffers(player, currentClub, week) {
  if (!player || !currentClub || !isTransferWindowOpen(week)) {
    return { transferOffers: [], loanOffers: [] };
  }

  const ovr = calculateOVR(player.attributes, player.position);
  const marketValue = calculateMarketValue(player);
  const releaseClause = player.contract?.release_clause ?? 0;
  const expiresWeek = Number(week) <= 3 ? 3 : 17;
  const scouted = evaluateScoutInterest(player, currentClub);

  const clubLeague = currentClub?.league_id ? getLeagueById(currentClub.league_id) : null;
  const countryId = clubLeague?.country_id || player.nationality_id || 'THA';
  const country = getCountryById(countryId);
  const scale = CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[countryId] ?? 1;
  const seniorLeague = getSeniorLeagueByCountry(countryId);
  const seniorLeagueId = seniorLeague?.id || 'THA_SENIOR_1';
  const feeStep = scale === 1 ? 5000 : 500;
  const minFee = scale === 1 ? 25000 : 2500;

  // 1. Permanent Transfer Offers
  const threshold = player.transfer_listed ? 52 : 60;
  const transferOffers = scouted
    .filter((entry) => entry.interestScore >= threshold)
    .slice(0, 3)
    .map((entry) => {
      const { club, interestScore } = entry;
      const unit = deterministicUnit(`${player.name}_${club.id}_${week}_${ovr}`);
      const rawFee =
        Math.round((marketValue * (0.92 + (interestScore - 55) * 0.007 + unit * 0.16)) / feeStep) *
        feeStep;

      const isReleaseClauseTriggered = releaseClause > 0 && rawFee >= releaseClause;
      const transferFee = isReleaseClauseTriggered ? releaseClause : Math.max(minFee, rawFee);

      const contractOffer = generateContractOffer(player, club, false);
      const targetLeagueObj = entry.targetLeague || getLeagueById(club.league_id);
      const targetCountryObj = entry.targetCountry || getCountryById(targetLeagueObj?.country_id || countryId);
      const targetSquadRole =
        targetLeagueObj?.type === 'SENIOR'
          ? 'FIRST_TEAM'
          : player.squad_role === 'TRIALIST'
            ? 'U17'
            : player.squad_role;

      const pitchSummary = isReleaseClauseTriggered
        ? `${club.name} พร้อมจ่ายค่าฉีกสัญญาเต็มจำนวนและให้บทบาทสำคัญทันที`
        : entry.scope === 'CROSS_REGION' || entry.scope === 'INTERNATIONAL'
          ? `🌍 ดีลย้ายข้ามประเทศสู่ ${targetCountryObj?.flag || ''} ${targetLeagueObj?.name || ''} (Tier ${targetLeagueObj?.tier || 1})`
          : entry.isStepUp
            ? `โอกาสก้าวกระโดดสู่ ${targetLeagueObj?.name || club.name} พร้อมแผน ${club.tactic_label}`
            : `${club.name} ต้องการเสริมทัพตำแหน่ง ${player.position} ให้เข้ากับสไตล์ ${club.tactic_label}`;

      return {
        id: `TRF_${week}_${club.id}`,
        type: 'TRANSFER',
        club,
        club_id: club.id,
        league_id: club.league_id,
        targetLeague: targetLeagueObj,
        targetCountry: targetCountryObj,
        scope: entry.scope,
        isFavoriteClub: entry.isFavoriteClub,
        targetSquadRole,
        transferFee,
        isReleaseClauseTriggered,
        interestScore,
        contract: contractOffer,
        pitchSummary,
        expiresWeek,
      };
    });

  // 2. Loan Offers (for young players at higher-rep clubs seeking regular minutes)
  let loanOffers = [];
  const eligibleForLoan =
    !player.loan_from_club_id &&
    player.age <= 22 &&
    ((player.squad_role === 'FIRST_TEAM' &&
      currentClub.reputation >= 74 &&
      (ovr < currentClub.reputation * 0.86 || player.coach_trust < 65 || player.transfer_listed)) ||
      (player.squad_role === 'U19' && ovr >= 56));

  if (eligibleForLoan) {
    const parentSeniorId = currentClub.parent_club_id || currentClub.id;
    const seniorClubs = getClubsByLeague(seniorLeagueId);
    const loanCandidates = seniorClubs
      .filter(
        (club) =>
          club.id !== currentClub.id &&
          club.id !== parentSeniorId &&
          club.reputation < currentClub.reputation &&
          club.reputation <= 82
      )
      .sort((a, b) => b.reputation - a.reputation);

    const wageStep = scale === 1 ? 100 : 50;
    const minGoalBonus = scale === 1 ? 500 : 50;

    loanOffers = loanCandidates.slice(0, 2).map((club) => {
      const currentWage = player.contract?.gross_wage ?? currentClub.weekly_allowance ?? 2500;
      const loanWage = Math.max(
        currentWage,
        Math.round((club.weekly_allowance * 0.85) / wageStep) * wageStep
      );

      return {
        id: `LOAN_${week}_${club.id}`,
        type: 'LOAN',
        club,
        club_id: club.id,
        league_id: club.league_id,
        parent_club_id: parentSeniorId,
        targetSquadRole: 'FIRST_TEAM',
        wageContribution: loanWage,
        guaranteedRole: 'STARTER',
        durationLabel: 'ยืมตัวจนจบฤดูกาล',
        contract: {
          club_id: club.id,
          gross_wage: loanWage,
          signing_bonus: 0,
          goal_bonus: Math.max(minGoalBonus, Math.round((loanWage * 0.14) / wageStep) * wageStep),
          release_clause: player.contract?.release_clause ?? 0,
          squad_status: 'STARTER',
          years_left: 1,
          is_pro: true,
        },
        pitchSummary: `การันตีโอกาสลงตัวจริงในศึก${seniorLeague?.name || 'ลีกสูงสุด'} เพื่อเร่งพัฒนา OVR ก่อนกลับต้นสังกัดเดิม`,
        expiresWeek,
      };
    });
  }

  return { transferOffers, loanOffers };
}
