/**
 * Deterministic World & Domestic Transfer Market Feed Engine.
 * Enforces strict football realism:
 * - Youth / U19 / U20 / Reserve clubs ONLY sign age 16-19 players (OVR 48-67) with realistic academy fees (€50K-€2.8M, Free, or Loan).
 * - Senior clubs ONLY sign players matching their club reputation & division tier from appropriately matched selling clubs.
 * - Realistic Transfermarkt-style valuation curve by OVR, age, position (GK discount), and league tier.
 */

import {
  CURRENCY_SCALES,
  NAME_POOLS_BY_COUNTRY,
  getAllSeniorClubs,
  getClubsByLeague,
  getCountryById,
  getLeagueById,
} from '../data/mockDatabase.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POS_CODES = ['ST', 'RW', 'LW', 'CAM', 'CM', 'CDM', 'CB', 'LB', 'RB', 'GK'];

const FALLBACK_FIRST = [
  'Lucas', 'Mateo', 'Thiago', 'Kai', 'Noah', 'Enzo', 'Julian', 'Leo',
  'Nico', 'Hugo', 'Sora', 'Haruto', 'Min-Jae', 'Rafael', 'Gabriel', 'Marco',
  'Florian', 'Lamine', 'Jude', 'Declan', 'Viktor', 'Benjamin', 'Kenji', 'Youssef',
];
const FALLBACK_LAST = [
  'Silva', 'Fernandez', 'Alvarez', 'Mendes', 'Vargas', 'Kovacic', 'Lindqvist',
  'Takahashi', 'Kubo', 'Kim', 'Moreira', 'Conti', 'Bauer', 'Dupont', 'Sterling',
  'Diallo', 'Hakimi', 'Osimhen', 'Torres', 'Pedri', 'Wirtz', 'Sesko', 'Gyokeres', 'Zaire',
];

function isYouthClub(club, league = null) {
  if (!club) return false;
  if (league?.is_youth || club.is_youth) return true;
  return /\b(U18|U19|U20|U21|U23|Youth|Academy|Reserve|Reserves|B Team)\b/i.test(club.name || '');
}

function pickPlayerName(rand, countryId = 'ENG') {
  const pool = NAME_POOLS_BY_COUNTRY[countryId];
  if (pool?.first?.length && pool?.last?.length) {
    const f = pool.first[Math.floor(rand() * pool.first.length)];
    const l = pool.last[Math.floor(rand() * pool.last.length)];
    return `${f} ${l}`;
  }
  const f = FALLBACK_FIRST[Math.floor(rand() * FALLBACK_FIRST.length)];
  const l = FALLBACK_LAST[Math.floor(rand() * FALLBACK_LAST.length)];
  return `${f} ${l}`;
}

function scaleFeeFromEur(eurFee, countryId) {
  if (!eurFee || eurFee <= 0) return 0;
  const country = getCountryById(countryId || 'ENG');
  const scale = CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[country?.id] ?? 1;
  // Base scale in mockDatabase is THB = 1, EUR ~= 0.025 (1 EUR ~= 40 THB)
  const thbEquivalent = eurFee * 40;
  const raw = scale === 1 ? thbEquivalent : thbEquivalent * scale;
  if (raw < 100_000) return Math.max(10_000, Math.round(raw / 10_000) * 10_000);
  if (raw < 1_000_000) return Math.round(raw / 25_000) * 25_000;
  return Math.round(raw / 50_000) * 50_000;
}

/**
 * Realistic Transfermarkt-inspired EUR market valuation curve.
 */
function calculateRealisticEurFee({ ovr, age, position, isYouth, tier, dealType, rand }) {
  if (dealType === 'FREE') return 0;

  // 1. Youth / Academy deals (Age 16-19, OVR 48-67): strictly €50K - €2.8M
  if (isYouth) {
    if (dealType === 'LOAN') {
      return rand() < 0.55 ? 0 : Math.round((25_000 + rand() * 150_000) / 5_000) * 5_000;
    }
    const youthBase =
      ovr >= 64
        ? 900_000 + rand() * 1_800_000
        : ovr >= 58
          ? 250_000 + rand() * 750_000
          : 50_000 + rand() * 220_000;
    return Math.round(youthBase / 10_000) * 10_000;
  }

  // 2. Senior Transfer Valuation Curve
  let baseEur = 250_000;
  if (ovr >= 88) {
    baseEur = 68_000_000 + rand() * 44_000_000; // €68M - €112M
  } else if (ovr >= 85) {
    baseEur = 38_000_000 + rand() * 34_000_000; // €38M - €72M
  } else if (ovr >= 82) {
    baseEur = 20_000_000 + rand() * 20_000_000; // €20M - €40M
  } else if (ovr >= 78) {
    baseEur = 9_000_000 + rand() * 13_000_000; // €9M - €22M
  } else if (ovr >= 74) {
    baseEur = 3_500_000 + rand() * 6_500_000; // €3.5M - €10M
  } else if (ovr >= 70) {
    baseEur = 1_200_000 + rand() * 2_800_000; // €1.2M - €4M
  } else if (ovr >= 65) {
    baseEur = 350_000 + rand() * 950_000; // €350K - €1.3M
  } else {
    baseEur = 80_000 + rand() * 320_000; // €80K - €400K
  }

  // Age multiplier (Peak 21-26 highest, 30+ steep decline)
  let ageMult = 1.0;
  if (age <= 20) ageMult = 1.12;
  else if (age <= 26) ageMult = 1.05;
  else if (age <= 29) ageMult = 0.85;
  else if (age <= 31) ageMult = 0.55;
  else ageMult = 0.28;

  // Position multiplier (Attackers slightly higher, GKs realistic discount)
  const posMult =
    position === 'GK' ? 0.72 : position === 'ST' || position === 'RW' || position === 'LW' ? 1.08 : 1.0;

  // Division tier cap
  const tierMult = tier === 1 ? 1.0 : tier === 2 ? 0.42 : 0.16;

  // Loan vs Release Clause vs Standard Permanent
  if (dealType === 'LOAN') {
    const loanFee = baseEur * ageMult * posMult * tierMult * (0.05 + rand() * 0.05);
    return Math.min(5_500_000, Math.max(50_000, Math.round(loanFee / 25_000) * 25_000));
  }

  const clauseMult = dealType === 'RELEASE_CLAUSE' ? 1.18 : 1.0;
  const finalEur = baseEur * ageMult * posMult * tierMult * clauseMult;

  return Math.min(130_000_000, Math.max(50_000, Math.round(finalEur / 50_000) * 50_000));
}

/**
 * Generates deterministic, realistic world + domestic transfer market deals up to the current week.
 */
export function generateWorldTransferFeed({
  season = 1,
  week = 1,
  currentLeagueId = null,
  countryId = 'ENG',
}) {
  const allSeniorRaw = getAllSeniorClubs() || [];
  const allSenior = allSeniorRaw.filter((c) => !isYouthClub(c, getLeagueById(c.league_id)));
  if (allSenior.length < 4) {
    return { deals: [], topDeals: [], totalMarketVolume: 0, doneCount: 0, rumorCount: 0 };
  }

  const eliteClubs = allSenior.filter((c) => (c.reputation || 70) >= 82);
  const domesticRaw = currentLeagueId
    ? getClubsByLeague(currentLeagueId)
    : allSenior.filter((c) => c.country_id === countryId);
  const currentLeagueObj = currentLeagueId ? getLeagueById(currentLeagueId) : null;
  const isCurrentLeagueYouth = Boolean(
    currentLeagueObj?.is_youth || (domesticRaw[0] && isYouthClub(domesticRaw[0], currentLeagueObj))
  );

  const rand = mulberry32(season * 10007 + Math.min(30, week) * 313 + 77);
  const deals = [];

  const dealCount = Math.min(20, 9 + Math.floor(week * 0.45));

  for (let i = 0; i < dealCount; i++) {
    const isDomestic = domesticRaw.length >= 2 && i % 3 === 0;
    const isYouthDeal = isDomestic && isCurrentLeagueYouth;
    const isBlockbuster = !isDomestic && !isYouthDeal && eliteClubs.length >= 2 && i < 5;

    let toClub;
    let fromClub;

    if (isYouthDeal) {
      // Youth-to-Youth deal inside the youth league (Age 16-19, realistic youth fee)
      toClub = domesticRaw[Math.floor(rand() * domesticRaw.length)];
      fromClub = domesticRaw[Math.floor(rand() * domesticRaw.length)];
      let guard = 0;
      while (fromClub.id === toClub.id && guard < 10) {
        fromClub = domesticRaw[Math.floor(rand() * domesticRaw.length)];
        guard++;
      }
    } else {
      // Strictly Senior-to-Senior deal with matched club reputation band
      const targetPool = isDomestic ? domesticRaw : isBlockbuster ? eliteClubs : allSenior;
      toClub = targetPool[Math.floor(rand() * targetPool.length)];
      const targetRep = toClub.reputation || 72;

      const matchedSellers = allSenior.filter(
        (c) =>
          c.id !== toClub.id &&
          (c.reputation || 65) >= targetRep - 18 &&
          (c.reputation || 65) <= targetRep + 10
      );
      const sellerPool = matchedSellers.length >= 2 ? matchedSellers : allSenior.filter((c) => c.id !== toClub.id);
      fromClub = sellerPool[Math.floor(rand() * sellerPool.length)];
    }

    const toLeague = getLeagueById(toClub.league_id);
    const fromLeague = getLeagueById(fromClub.league_id);
    const toTier = toLeague?.tier || 1;

    const dealRoll = rand();
    let dealType = 'PERMANENT';
    let dealLabel = 'ย้ายถาวร';
    if (isYouthDeal) {
      if (dealRoll > 0.78) {
        dealType = 'RUMOR';
        dealLabel = 'ข่าวลือเยาวชน';
      } else if (dealRoll > 0.48) {
        dealType = 'LOAN';
        dealLabel = 'ยืมตัว 1 ฤดูกาล';
      } else if (dealRoll > 0.25) {
        dealType = 'FREE';
        dealLabel = 'เซ็นฟรีเยาวชน';
      } else {
        dealType = 'PERMANENT';
        dealLabel = 'ซื้อขาดเยาวชน';
      }
    } else if (dealRoll > 0.84) {
      dealType = 'RUMOR';
      dealLabel = 'ข่าวลือร้อน';
    } else if (dealRoll > 0.68) {
      dealType = 'LOAN';
      dealLabel = 'ยืมตัว 1 ฤดูกาล';
    } else if (dealRoll > 0.56) {
      dealType = 'FREE';
      dealLabel = 'ฟรีเอเย่นต์';
    } else if (dealRoll > 0.45 && isBlockbuster) {
      dealType = 'RELEASE_CLAUSE';
      dealLabel = 'ฉีกสัญญา!';
    }

    // Realistic OVR & Age bounded strictly by Youth vs Senior club reputation
    let ovr;
    let age;
    if (isYouthDeal) {
      ovr = Math.min(67, Math.max(48, Math.round(52 + rand() * 14)));
      age = 16 + Math.floor(rand() * 4); // 16-19
    } else {
      const avgRep = ((toClub.reputation || 70) + (fromClub.reputation || 70)) / 2;
      const tierCap = toTier === 1 ? 90 : toTier === 2 ? 77 : 69;
      ovr = Math.min(tierCap, Math.max(58, Math.round(avgRep - 5 + rand() * 9)));
      age = isBlockbuster ? 20 + Math.floor(rand() * 8) : 19 + Math.floor(rand() * 13);
    }

    const position = POS_CODES[Math.floor(rand() * POS_CODES.length)];
    const playerName = pickPlayerName(rand, fromClub.country_id || countryId);

    const eurFee = calculateRealisticEurFee({
      ovr,
      age,
      position,
      isYouth: isYouthDeal,
      tier: toTier,
      dealType,
      rand,
    });

    const displayFee = eurFee > 0 ? scaleFeeFromEur(eurFee, countryId) : 0;
    const dealWeek = Math.max(1, Math.min(week, Math.floor(1 + rand() * week)));
    const contractYears = dealType === 'LOAN' ? 1 : isYouthDeal ? 2 + Math.floor(rand() * 2) : 3 + Math.floor(rand() * 3);

    deals.push({
      id: `DEAL_S${season}_W${week}_${i}`,
      playerName,
      position,
      age,
      ovr,
      fromClub,
      toClub,
      fromLeagueName: fromLeague?.short_name || fromLeague?.name || '',
      toLeagueName: toLeague?.short_name || toLeague?.name || '',
      dealType,
      dealLabel,
      fee: displayFee,
      eurFee,
      contractYears,
      week: dealWeek,
      isDomestic,
      isYouthDeal,
      isBlockbuster,
      headline:
        dealType === 'RUMOR'
          ? `สื่อรายงาน ${toClub.name} เล็งคว้า ${playerName} (${position}, OVR ${ovr}) จาก ${fromClub.name}`
          : dealType === 'FREE'
            ? `OFFICIAL: ${toClub.name} คว้าตัว ${playerName} (${position}) แบบไร้ค่าตัวจาก ${fromClub.name}`
            : dealType === 'LOAN'
              ? `DONE DEAL: ${toClub.name} ยืมตัว ${playerName} (${position}, OVR ${ovr}) จาก ${fromClub.name} 1 ฤดูกาล`
              : dealType === 'RELEASE_CLAUSE'
                ? `HERE WE GO! ${toClub.name} ทุ่มฉีกสัญญาคว้า ${playerName} (${position}, OVR ${ovr}) จาก ${fromClub.name}`
                : `DONE DEAL: ${toClub.name} ปิดดีลคว้า ${playerName} (${position}, OVR ${ovr}) จาก ${fromClub.name} สัญญา ${contractYears} ปี`,
    });
  }

  // Sort newest week first, then highest fee
  deals.sort((a, b) => b.week - a.week || b.fee - a.fee);

  const completedDeals = deals.filter((d) => d.dealType !== 'RUMOR');
  const topDeals = [...completedDeals]
    .filter((d) => d.fee > 0)
    .sort((a, b) => b.fee - a.fee)
    .slice(0, 5);

  const totalMarketVolume = completedDeals.reduce((sum, d) => sum + (d.fee || 0), 0);

  return {
    deals,
    topDeals,
    totalMarketVolume,
    doneCount: completedDeals.length,
    rumorCount: deals.filter((d) => d.dealType === 'RUMOR').length,
  };
}
