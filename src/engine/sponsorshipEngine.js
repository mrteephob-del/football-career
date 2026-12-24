/**
 * Brand Sponsorship & Advertising Presenter Engine.
 * Strictly requires player.age >= 18.
 * Payouts dynamically scale with social media followers, reputation, and league currency.
 */

import { getCountryById } from '../data/mockDatabase.js';
import { clamp, scaleAmountByCurrency } from './playerEngine.js';

export const ENDORSEMENT_MIN_AGE = 18;
export const MAX_ACTIVE_BRAND_DEALS = 3;

export const BRAND_TIERS = {
  LOCAL: {
    id: 'LOCAL',
    label: 'แบรนด์ท้องถิ่น & ดาวรุ่ง',
    minFollowers: 0,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  NATIONAL: {
    id: 'NATIONAL',
    label: 'แบรนด์ระดับประเทศ',
    minFollowers: 10_000,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  CONTINENTAL: {
    id: 'CONTINENTAL',
    label: 'แบรนด์ระดับทวีป',
    minFollowers: 80_000,
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  GLOBAL: {
    id: 'GLOBAL',
    label: 'ซูเปอร์แบรนด์ระดับโลก',
    minFollowers: 350_000,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
  },
};

export const BRAND_CATALOG = [
  // LOCAL (0+ followers)
  {
    id: 'HYDRO_PEAK',
    name: 'HydroPeak Electrolyte',
    category: 'เครื่องดื่มเกลือแร่',
    icon: '⚡',
    tier: 'LOCAL',
    minFollowers: 0,
    baseThb: 8_000,
    followerRate: 18,
    fatigueCost: 5,
    repBonus: 1,
    followerBoostPct: 0.04,
    campaignTagline: 'ถ่ายสปอตโฆษณาเครื่องดื่มเกลือแร่หลังซ้อม พร้อมโพสต์โปรโมตบนโซเชียล',
  },
  {
    id: 'FITTRACK_APP',
    name: 'FitTrack Pro App',
    category: 'แอปฟิตเนส & โภชนาการ',
    icon: '📱',
    tier: 'LOCAL',
    minFollowers: 500,
    baseThb: 10_000,
    followerRate: 21,
    fatigueCost: 4,
    repBonus: 1,
    followerBoostPct: 0.05,
    campaignTagline: 'รีวิวตารางฝึกซ้อมและแอปวัดความฟิตผ่านคลิปสั้นความยาว 60 วินาที',
  },
  {
    id: 'PROTAPE_SPORT',
    name: 'ProTape Athletics',
    category: 'อุปกรณ์กีฬา & สนับแข้ง',
    icon: '🧦',
    tier: 'LOCAL',
    minFollowers: 1_500,
    baseThb: 14_000,
    followerRate: 24,
    fatigueCost: 6,
    repBonus: 1,
    followerBoostPct: 0.04,
    campaignTagline: 'เป็นพรีเซ็นเตอร์คอลเลกชันถุงเท้ากันลื่นและอุปกรณ์ซัพพอร์ตข้อเท้า',
  },
  {
    id: 'KICKOFF_COFFEE',
    name: 'Kickoff Roasters',
    category: 'อาหาร & เครื่องดื่ม',
    icon: '☕',
    tier: 'LOCAL',
    minFollowers: 2_500,
    baseThb: 16_000,
    followerRate: 25,
    fatigueCost: 5,
    repBonus: 1,
    followerBoostPct: 0.05,
    campaignTagline: 'ถ่ายแบบโปรโมตเมนูกาแฟสุขภาพสำหรับนักกีฬายุคใหม่',
  },

  // NATIONAL (10,000+ followers)
  {
    id: 'VOLTSTRIKE_BOOTS',
    name: 'VoltStrike Football',
    category: 'รองเท้าสตั๊ดระดับโปร',
    icon: '👟',
    tier: 'NATIONAL',
    minFollowers: 10_000,
    baseThb: 45_000,
    followerRate: 34,
    fatigueCost: 7,
    repBonus: 2,
    followerBoostPct: 0.06,
    campaignTagline: 'สวมสตั๊ดรุ่นใหม่ลงสนามพร้อมถ่ายโฆษณาทีวีเปิดตัวซีรีส์ Speed Edition',
  },
  {
    id: 'PITCHRIVALS_GAME',
    name: 'PitchRivals 26 Esports',
    category: 'วิดีโอเกมฟุตบอล',
    icon: '🎮',
    tier: 'NATIONAL',
    minFollowers: 15_000,
    baseThb: 55_000,
    followerRate: 38,
    fatigueCost: 5,
    repBonus: 2,
    followerBoostPct: 0.08,
    campaignTagline: 'ถ่ายทำโมชันแคปเจอร์และขึ้นปกโปรโมตอีเวนต์ในเกมฟุตบอลยอดฮิต',
  },
  {
    id: 'BOOSTX_ENERGY',
    name: 'BoostX Energy Drink',
    category: 'เครื่องดื่มชูกำลัง',
    icon: '🔋',
    tier: 'NATIONAL',
    minFollowers: 25_000,
    baseThb: 70_000,
    followerRate: 40,
    fatigueCost: 7,
    repBonus: 2,
    followerBoostPct: 0.06,
    campaignTagline: 'แคมเปญบิลบอร์ดทั่วประเทศ "พลังไร้ขีดจำกัดตลอด 90 นาที"',
  },
  {
    id: 'URBANPITCH_WEAR',
    name: 'UrbanPitch Streetwear',
    category: 'แฟชั่นสตรีทแวร์',
    icon: '👕',
    tier: 'NATIONAL',
    minFollowers: 35_000,
    baseThb: 85_000,
    followerRate: 44,
    fatigueCost: 6,
    repBonus: 2,
    followerBoostPct: 0.07,
    campaignTagline: 'ถ่ายแฟชั่นเซ็ตคอลเลกชันสปอร์ตไลฟ์สไตล์ต้อนรับฤดูกาลใหม่',
  },

  // CONTINENTAL (80,000+ followers)
  {
    id: 'AEROVELOCITY',
    name: 'AeroVelocity Sports',
    category: 'ชุดกีฬาชั้นนำระดับทวีป',
    icon: '🦅',
    tier: 'CONTINENTAL',
    minFollowers: 80_000,
    baseThb: 180_000,
    followerRate: 56,
    fatigueCost: 8,
    repBonus: 3,
    followerBoostPct: 0.07,
    campaignTagline: 'พรีเซ็นเตอร์หลักประจำภูมิภาคของแบรนด์ชุดกีฬา AeroVelocity',
  },
  {
    id: 'NOVADRIVE_EV',
    name: 'NovaDrive Electric',
    category: 'รถยนต์ไฟฟ้าสมรรถนะสูง',
    icon: '🚘',
    tier: 'CONTINENTAL',
    minFollowers: 120_000,
    baseThb: 240_000,
    followerRate: 62,
    fatigueCost: 8,
    repBonus: 3,
    followerBoostPct: 0.06,
    campaignTagline: 'ถ่ายภาพยนตร์โฆษณารถสปอร์ตไฟฟ้าในสนามทดสอบระดับมาตรฐานโลก',
  },
  {
    id: 'SKYWING_AIR',
    name: 'SkyWing Airways',
    category: 'สายการบินนานาชาติ',
    icon: '✈️',
    tier: 'CONTINENTAL',
    minFollowers: 180_000,
    baseThb: 310_000,
    followerRate: 68,
    fatigueCost: 8,
    repBonus: 4,
    followerBoostPct: 0.07,
    campaignTagline: 'พรีเซ็นเตอร์แคมเปญ "บินลัดฟ้าสู่ความฝัน" ฉายบนทุกเที่ยวบินนานาชาติ',
  },

  // GLOBAL (350,000+ followers)
  {
    id: 'CROWN_ATHLETICS',
    name: 'Crown Athletics Global',
    category: 'ยักษ์ใหญ่กีฬาโลก',
    icon: '👑',
    tier: 'GLOBAL',
    minFollowers: 350_000,
    baseThb: 650_000,
    followerRate: 92,
    fatigueCost: 9,
    repBonus: 5,
    followerBoostPct: 0.08,
    campaignTagline: 'เซ็นสัญญาเป็นแบรนด์แอมบาสเดอร์ระดับโลก พร้อมสตั๊ดรุ่นซิกเนเจอร์ของตัวเอง!',
  },
  {
    id: 'CHRONO_GENEVE',
    name: 'Chrono Genève',
    category: 'นาฬิกาหรูสวิตเซอร์แลนด์',
    icon: '⌚',
    tier: 'GLOBAL',
    minFollowers: 600_000,
    baseThb: 900_000,
    followerRate: 108,
    fatigueCost: 7,
    repBonus: 5,
    followerBoostPct: 0.07,
    campaignTagline: 'ขึ้นป้ายโฆษณาใจกลางมหานครใหญ่ทั่วโลกในฐานะไอคอนแห่งความเที่ยงตรง',
  },
  {
    id: 'VELOCE_MOTORS',
    name: 'Veloce Supercars',
    category: 'ซูเปอร์คาร์ระดับโลก',
    icon: '🏎️',
    tier: 'GLOBAL',
    minFollowers: 1_000_000,
    baseThb: 1_400_000,
    followerRate: 125,
    fatigueCost: 9,
    repBonus: 6,
    followerBoostPct: 0.09,
    campaignTagline: 'พรีเซ็นเตอร์ซูเปอร์คาร์รุ่นลิมิเต็ดอิดิชัน ถ่ายทอดสดเปิดตัวทั่วโลก',
  },
];

export function ensureEndorsementState(player) {
  const raw = player?.endorsements || {};
  return {
    activeDeals: Array.isArray(raw.activeDeals) ? raw.activeDeals : [],
    pendingOffers: Array.isArray(raw.pendingOffers) ? raw.pendingOffers : [],
    completedCount: Number(raw.completedCount) || 0,
    totalEarnings: Number(raw.totalEarnings) || 0,
    lastOfferWeek: Number(raw.lastOfferWeek) || 0,
    lastRefreshKey: raw.lastRefreshKey || null,
  };
}

/**
 * Evaluates current commercial tier based on followers.
 */
export function getCommercialTier(followers = 0) {
  const f = Math.max(0, Number(followers) || 0);
  if (f >= BRAND_TIERS.GLOBAL.minFollowers) return BRAND_TIERS.GLOBAL;
  if (f >= BRAND_TIERS.CONTINENTAL.minFollowers) return BRAND_TIERS.CONTINENTAL;
  if (f >= BRAND_TIERS.NATIONAL.minFollowers) return BRAND_TIERS.NATIONAL;
  return BRAND_TIERS.LOCAL;
}

/**
 * Calculates realistic endorsement payout strictly scaled by followers & reputation.
 * Returned in the player's active league country currency.
 */
export function calculateEndorsementPayout(brand, player, countryId, dealType = 'CAMPAIGN') {
  const followers = Math.max(100, Number(player?.followers) || 250);
  const reputation = clamp(Number(player?.reputation) || 12, 0, 100);

  // Follower-driven curve: smoothly rewards 1K -> 10K -> 100K -> 1M+ followers
  const followerComponentThb = Math.round(Math.pow(followers, 0.80) * brand.followerRate);
  const repMultiplier = 1 + (reputation / 100) * 0.45;
  const rawCampaignThb = Math.round((brand.baseThb + followerComponentThb) * repMultiplier);

  if (dealType === 'AMBASSADOR') {
    const durationWeeks = brand.tier === 'GLOBAL' ? 14 : brand.tier === 'CONTINENTAL' ? 12 : 10;
    const signingFeeThb = Math.round(rawCampaignThb * 0.65);
    const weeklyFeeThb = Math.max(2500, Math.round((rawCampaignThb * 0.16)));

    const signingFee = Math.max(100, scaleAmountByCurrency(signingFeeThb, countryId));
    const weeklyFee = Math.max(50, scaleAmountByCurrency(weeklyFeeThb, countryId));
    return {
      dealType: 'AMBASSADOR',
      durationWeeks,
      signingFee,
      weeklyFee,
      totalEstimatedValue: signingFee + weeklyFee * durationWeeks,
    };
  }

  const lumpSumFee = Math.max(150, scaleAmountByCurrency(rawCampaignThb, countryId));
  return {
    dealType: 'CAMPAIGN',
    durationWeeks: 0,
    signingFee: lumpSumFee,
    weeklyFee: 0,
    totalEstimatedValue: lumpSumFee,
  };
}

/**
 * Generates 2-3 brand endorsement offers for players age >= 18.
 * Returns empty array if age < 18.
 */
export function generateBrandOffers(player, countryId = 'ENG', week = 1, season = 1) {
  if (!player || (player.age || 16) < ENDORSEMENT_MIN_AGE) {
    return [];
  }

  const state = ensureEndorsementState(player);
  const activeBrandIds = new Set(state.activeDeals.map((d) => d.brandId));
  const followers = Math.max(100, Number(player.followers) || 250);

  // Filter brands unlocked by current followers (excluding already-active ambassadors)
  const eligible = BRAND_CATALOG.filter(
    (b) => followers >= b.minFollowers && !activeBrandIds.has(b.id)
  );
  if (eligible.length === 0) return [];

  // Prioritize top-tier unlocked brands so higher followers attract bigger brands
  const sorted = [...eligible].sort((a, b) => b.minFollowers - a.minFollowers);
  const topPool = sorted.slice(0, Math.min(6, sorted.length));
  const shuffled = [...topPool].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, Math.min(3, shuffled.length));

  return picked.map((brand, idx) => {
    // Offer a mix of one-off commercial campaigns and weekly ambassador deals
    const dealType =
      idx === 0 && state.activeDeals.length < MAX_ACTIVE_BRAND_DEALS && followers >= 2_000
        ? 'AMBASSADOR'
        : idx === 1
          ? 'CAMPAIGN'
          : Math.random() < 0.45 && state.activeDeals.length < MAX_ACTIVE_BRAND_DEALS
            ? 'AMBASSADOR'
            : 'CAMPAIGN';

    const payout = calculateEndorsementPayout(brand, player, countryId, dealType);
    const followerBoost = Math.max(
      120,
      Math.round(followers * brand.followerBoostPct + (brand.minFollowers > 0 ? brand.minFollowers * 0.04 : 180))
    );

    return {
      id: `BRAND_${brand.id}_S${season}W${week}_${idx}`,
      brandId: brand.id,
      brandName: brand.name,
      category: brand.category,
      icon: brand.icon,
      tier: brand.tier,
      dealType,
      tagline: brand.campaignTagline,
      signingFee: payout.signingFee,
      weeklyFee: payout.weeklyFee,
      durationWeeks: payout.durationWeeks,
      totalEstimatedValue: payout.totalEstimatedValue,
      fatigueCost: dealType === 'CAMPAIGN' ? brand.fatigueCost : Math.max(3, brand.fatigueCost - 2),
      repBonus: brand.repBonus,
      followerBoost,
      offeredAtFollowers: followers,
      expiresWeek: week + 4,
    };
  });
}

/**
 * Accepts a pending brand offer (requires age >= 18).
 */
export function acceptBrandEndorsement(player, offerId, countryId = 'ENG', week = 1, season = 1) {
  if (!player || (player.age || 16) < ENDORSEMENT_MIN_AGE) {
    return { ok: false, reason: 'ต้องมีอายุครบ 18 ปีบริบูรณ์จึงจะรับงานโฆษณาและเป็นพรีเซ็นเตอร์ได้' };
  }

  const state = ensureEndorsementState(player);
  const offer = state.pendingOffers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, reason: 'ไม่พบข้อเสนอโฆษณานี้หรือข้อเสนอหมดอายุแล้ว' };
  }

  if (offer.dealType === 'AMBASSADOR' && state.activeDeals.length >= MAX_ACTIVE_BRAND_DEALS) {
    return {
      ok: false,
      reason: `คุณมีสัญญาพรีเซ็นเตอร์หลักครบสูงสุด ${MAX_ACTIVE_BRAND_DEALS} แบรนด์แล้ว รอหมดสัญญาก่อนจึงจะรับเพิ่มได้`,
    };
  }

  const country = getCountryById(countryId);
  const sym = country?.currency_symbol || '£';
  const remainingOffers = state.pendingOffers.filter((o) => o.id !== offerId);

  const nextActiveDeals = [...state.activeDeals];
  let nextCompleted = state.completedCount;

  if (offer.dealType === 'AMBASSADOR') {
    nextActiveDeals.push({
      id: offer.id,
      brandId: offer.brandId,
      brandName: offer.brandName,
      category: offer.category,
      icon: offer.icon,
      tier: offer.tier,
      weeklyFee: offer.weeklyFee,
      totalEarned: offer.signingFee,
      weeksLeft: offer.durationWeeks,
      totalWeeks: offer.durationWeeks,
      signedWeek: week,
      signedSeason: season,
    });
  } else {
    nextCompleted += 1;
  }

  const nextFollowers = Math.round((player.followers || 250) + offer.followerBoost);
  const nextRep = clamp((player.reputation || 12) + offer.repBonus, 0, 100);
  const nextFatigue = clamp((player.fatigue || 0) + offer.fatigueCost, 0, 100);
  const nextHype = clamp((player.media_hype || 15) + offer.repBonus * 2, 0, 100);

  const updatedPlayer = {
    ...player,
    money: (player.money || 0) + offer.signingFee,
    followers: nextFollowers,
    reputation: nextRep,
    fatigue: nextFatigue,
    media_hype: nextHype,
    endorsements: {
      ...state,
      activeDeals: nextActiveDeals,
      pendingOffers: remainingOffers,
      completedCount: nextCompleted,
      totalEarnings: state.totalEarnings + offer.signingFee,
    },
  };

  return {
    ok: true,
    offer,
    currencySymbol: sym,
    updatedPlayer,
  };
}

/**
 * Weekly endorsement processor called during advanceWeek().
 * Pays recurring weekly ambassador fees, decrements contract weeks, and periodically rolls new brand offers for 18+ players.
 */
export function processWeeklyEndorsements(player, countryId = 'ENG', currentWeek = 1, season = 1) {
  const state = ensureEndorsementState(player);
  const country = getCountryById(countryId);
  const sym = country?.currency_symbol || '£';
  const events = [];

  let weeklyIncome = 0;
  let completedAdded = 0;
  const stillActive = [];

  for (const deal of state.activeDeals) {
    weeklyIncome += deal.weeklyFee;
    const nextWeeksLeft = Math.max(0, (deal.weeksLeft || 1) - 1);
    if (nextWeeksLeft === 0) {
      completedAdded += 1;
      events.push(
        `📢 สัญญาพรีเซ็นเตอร์ "${deal.brandName}" ครบกำหนดแล้ว (รับรายได้รวม ${sym}${(
          (deal.totalEarned || 0) + deal.weeklyFee
        ).toLocaleString('th-TH')})`
      );
    } else {
      stillActive.push({
        ...deal,
        weeksLeft: nextWeeksLeft,
        totalEarned: (deal.totalEarned || 0) + deal.weeklyFee,
      });
    }
  }

  if (weeklyIncome > 0) {
    events.push(
      `🎬 รายได้พรีเซ็นเตอร์โฆษณาประจำสัปดาห์ +${sym}${weeklyIncome.toLocaleString('th-TH')} (${state.activeDeals.length} แบรนด์)`
    );
  }

  // Drop expired pending offers
  let nextPending = state.pendingOffers.filter((o) => (o.expiresWeek || 99) >= currentWeek);
  let lastOfferWeek = state.lastOfferWeek;

  // Auto-generate fresh brand offers every 3 weeks (or if empty) once age >= 18
  const isAdult = (player.age || 16) >= ENDORSEMENT_MIN_AGE;
  if (isAdult && (nextPending.length === 0 || currentWeek - lastOfferWeek >= 3)) {
    const freshOffers = generateBrandOffers(
      { ...player, endorsements: { ...state, activeDeals: stillActive } },
      countryId,
      currentWeek + 1,
      season
    );
    if (freshOffers.length > 0) {
      nextPending = freshOffers;
      lastOfferWeek = currentWeek;
      events.push(`🌟 มีแบรนด์ติดต่อเข้ามา ${freshOffers.length} รายการ! ตรวจสอบได้ที่หน้า ชีวิต & การลงทุน → โฆษณา`);
    }
  }

  const updatedPlayer = {
    ...player,
    money: (player.money || 0) + weeklyIncome,
    endorsements: {
      ...state,
      activeDeals: stillActive,
      pendingOffers: nextPending,
      completedCount: state.completedCount + completedAdded,
      totalEarnings: state.totalEarnings + weeklyIncome,
      lastOfferWeek,
    },
  };

  return {
    updatedPlayer,
    weeklyIncome,
    events,
  };
}
