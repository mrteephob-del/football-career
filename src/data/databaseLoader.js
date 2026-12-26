/**
 * Modular Database Pack Loader & Validator (Phase 2.5 Europe + Custom Pack System).
 * Works safely in both Browser (localStorage) and Node ESM (in-memory fallback).
 */

import {
  EUROPE_CLUBS,
  EUROPE_COUNTRIES,
  EUROPE_LEAGUES,
  NAME_POOLS_BY_COUNTRY,
} from './packs/europePacks.js';
import {
  EXTRA_CLUBS,
  EXTRA_COUNTRIES,
  EXTRA_LEAGUES,
} from './packs/worldPyramidPack.js';
import { DIVISION_ONE_EXPANSION_CLUBS } from './packs/divisionOneExpansion.js';
import { ALL_DIVISIONS_EXPANSION_CLUBS } from './packs/allDivisionsExpansion.js';
import { resolveClubLogoUrl, resolveLeagueLogoUrl } from './packs/clubLogos.js';

export const CUSTOM_PACK_STORAGE_KEY = 'pitchpath_custom_db_pack_v1';
const IDB_NAME = 'pitchpath_world_db_v1';
const IDB_STORE = 'packs';
const IDB_KEY = 'active_custom_pack';

export const DEFAULT_PACK_META = {
  id: 'builtin-global-pyramid-v3',
  name: 'Global Multi-Division World Pack (6 Regions • 16 Nations)',
  version: '3.0',
  description: 'ชุดข้อมูลลีกฟุตบอลครบทั้ง 6 ภูมิภาคของ FIFA (UEFA, AFC, CONMEBOL, CONCACAF, CAF, OFC) พร้อมระบบหลาย Division (Tier 1–3) เลื่อนชั้น-ตกชั้นจริง',
};

// Built-in Thai & Reference AFC baseline (kept 100% backward-compatible with Phase 1-2)
export const THAI_COUNTRIES = [
  {
    id: 'THA',
    name: 'ประเทศไทย',
    english_name: 'Thailand',
    confederation_id: 'AFC',
    tax_rate: 0.15,
    currency: 'THB',
    currency_symbol: '฿',
    flag: '🇹🇭',
    playable: true,
  },
  {
    id: 'JPN',
    name: 'ญี่ปุ่น',
    english_name: 'Japan',
    confederation_id: 'AFC',
    tax_rate: 0.2,
    currency: 'JPY',
    currency_symbol: '¥',
    flag: '🇯🇵',
    playable: true,
  },
];

export const THAI_LEAGUES = [
  {
    id: 'THA_YOUTH_1',
    country_id: 'THA',
    name: 'ไทย ยูธ แชมเปียนส์ ลีก',
    short_name: 'TYCL',
    tier: 1,
    type: 'YOUTH',
    teams_count: 10,
    season_weeks: 30,
    match_weeks: 18,
  },
  {
    id: 'THA_SENIOR_1',
    country_id: 'THA',
    name: 'ไทยลีก 1 พรีเมียร์ ดิวิชัน (Division 1)',
    short_name: 'T1',
    tier: 1,
    type: 'SENIOR',
    parent_league_id: null,
    child_league_id: 'THA_SENIOR_2',
    promotion_slots: 0,
    relegation_slots: 2,
    teams_count: 10,
    season_weeks: 30,
    match_weeks: 18,
  },
];

export const THAI_CLUBS = [
  // ======================== THA YOUTH LEAGUE (10 TEAMS) ========================
  {
    id: 'YTH_ESN',
    parent_club_id: 'SNR_ESN',
    league_id: 'THA_YOUTH_1',
    name: 'บุรีรัมย์ ฟอร์เทรส อะคาเดมี่',
    short_name: 'BFA',
    primary_color: '#1E3A8A',
    logo_url: null,
    reputation: 86,
    youth_rating: 92,
    tactic_style: 'HIGH_PRESS',
    tactic_label: 'เพรสซิ่งแดนบนดุดัน',
    trial_open: true,
    trial_threshold: 74,
    weekly_allowance: 2500,
    facilities_bonus: 1.25,
    roster_names: ['ศุภณัฏฐ์ ใจกล้า', 'ธนวัฒน์ ทองแท้', 'ธีรศักดิ์ ศรีสุวรรณ', 'ณัฐวุฒิ มั่นคง', 'อนันต์ ไชยชนะ'],
    description: 'อะคาเดมี่ระดับแนวหน้าของประเทศ มาตรฐานฟิตเนสเข้มข้น คัดตัวยากมากแต่พัฒนาพลังเร็วที่สุด',
  },
  {
    id: 'YTH_BKC',
    parent_club_id: 'SNR_BKC',
    league_id: 'THA_YOUTH_1',
    name: 'บางกอก เมโทร ซิตี้ ยูธ',
    short_name: 'BMC',
    primary_color: '#DC2626',
    logo_url: null,
    reputation: 82,
    youth_rating: 86,
    tactic_style: 'POSSESSION',
    tactic_label: 'ครองบอลต่อเกมสั้น',
    trial_open: true,
    trial_threshold: 66,
    weekly_allowance: 2200,
    facilities_bonus: 1.18,
    roster_names: ['วรชิต วงศ์สวัสดิ์', 'พีรดนย์ เจริญผล', 'ชนาธิป แก้วมณี', 'สิรภพ วัฒนากูล', 'ปุรเชษฐ์ อัครเดช'],
    description: 'อะคาเดมี่เมืองหลวง เน้นทักษะการจ่ายบอลและความนิ่ง เหมาะกับนักเตะสายเทคนิค',
  },
  {
    id: 'YTH_CBK',
    parent_club_id: 'SNR_CBK',
    league_id: 'THA_YOUTH_1',
    name: 'ชลบุรี บลูเวฟ อะคาเดมี่',
    short_name: 'CBW',
    primary_color: '#0284C7',
    logo_url: null,
    reputation: 74,
    youth_rating: 84,
    tactic_style: 'WING_PLAY',
    tactic_label: 'เกมริมเส้นความเร็วสูง',
    trial_open: true,
    trial_threshold: 58,
    weekly_allowance: 1600,
    facilities_bonus: 1.12,
    roster_names: ['ชาญณรงค์ บุญมาก', 'กัณตภณ เพชรรัตน์', 'ธีรภัทร สุขสมหวัง', 'รณชัย พิทักษ์กุล', 'ภานุพงศ์ รุ่งโรจน์'],
    description: 'ศูนย์ปั้นดาวรุ่งชื่อดังจากภาคตะวันออก ให้โอกาสดาวรุ่งลงสนามจริงเยอะและสมดุลดี',
  },
  {
    id: 'YTH_NTB',
    parent_club_id: 'SNR_NTB',
    league_id: 'THA_YOUTH_1',
    name: 'นนทบุรี ริเวอร์ไซด์ ยูธ',
    short_name: 'NRV',
    primary_color: '#059669',
    logo_url: null,
    reputation: 58,
    youth_rating: 68,
    tactic_style: 'COUNTER_ATTACK',
    tactic_label: 'รับแน่นแล้วโต้กลับเร็ว',
    trial_open: true,
    trial_threshold: 46,
    weekly_allowance: 1000,
    facilities_bonus: 1.0,
    roster_names: ['กิตติพงษ์ ใจกล้า', 'ปรเมศวร์ มั่นคง', 'จักรกฤษณ์ บุญมาก', 'ปฏิวัติ ทองแท้', 'ณัฐวุฒิ สุขสมหวัง'],
    description: 'สโมสรท้องถิ่นบรรยากาศอบอุ่น คัดตัวผ่านง่าย ได้โอกาสลงตัวจริงและสร้างความเชื่อใจโค้ชเร็ว',
  },
  {
    id: 'YTH_MTU',
    parent_club_id: 'SNR_MTU',
    league_id: 'THA_YOUTH_1',
    name: 'ธนบุรี เรดไลออนส์ ยูธ',
    short_name: 'TRL',
    primary_color: '#B91C1C',
    logo_url: null,
    reputation: 78,
    youth_rating: 80,
    tactic_style: 'POSSESSION',
    tactic_label: 'ต่อบอลคุมจังหวะ',
    trial_open: false,
    trial_threshold: 64,
    weekly_allowance: 1900,
    facilities_bonus: 1.14,
    roster_names: ['ปรเมศวร์ พิทักษ์กุล', 'ปุรเชษฐ์ วัฒนากูล', 'ธีรภัทร ไชยชนะ', 'วรชิต เพชรรัตน์', 'สิรภพ ศรีสุวรรณ'],
    description: 'อดีตมหาอำนาจลีกเยาวชน เน้นเกมรุกสวยงาม',
  },
  {
    id: 'YTH_PTU',
    parent_club_id: 'SNR_PTU',
    league_id: 'THA_YOUTH_1',
    name: 'ปทุมธานี กลาส ยูไนเต็ด ยูธ',
    short_name: 'PGU',
    primary_color: '#0EA5E9',
    logo_url: null,
    reputation: 80,
    youth_rating: 82,
    tactic_style: 'HIGH_PRESS',
    tactic_label: 'บีบพื้นที่แดนกลาง',
    trial_open: false,
    trial_threshold: 66,
    weekly_allowance: 2000,
    facilities_bonus: 1.16,
    roster_names: ['ชนาธิป อัครเดช', 'พีรดนย์ ทองแท้', 'กัณตภณ เจริญผล', 'ธนวัฒน์ รุ่งโรจน์', 'อนันต์ แก้วมณี'],
    description: 'สโมสรวิทยาศาสตร์การกีฬาทันสมัย มีสนามฝึกซ้อมระดับมาตรฐานเอเชีย',
  },
  {
    id: 'YTH_CMU',
    parent_club_id: 'SNR_CMU',
    league_id: 'THA_YOUTH_1',
    name: 'ล้านนา ไทเกอร์ส ยูธ',
    short_name: 'LNT',
    primary_color: '#EA580C',
    logo_url: null,
    reputation: 66,
    youth_rating: 72,
    tactic_style: 'COUNTER_ATTACK',
    tactic_label: 'สวนกลับเฉียบคม',
    trial_open: false,
    trial_threshold: 52,
    weekly_allowance: 1200,
    facilities_bonus: 1.05,
    roster_names: ['รณชัย วงศ์สวัสดิ์', 'ภานุพงศ์ ใจกล้า', 'ธีรศักดิ์ บุญมาก', 'จักรกฤษณ์ เพชรรัตน์', 'กิตติพงษ์ ไชยชนะ'],
    description: 'ตัวแทนภาคเหนือ เล่นมีวินัยและแข็งแกร่งในบ้าน',
  },
  {
    id: 'YTH_PRT',
    parent_club_id: 'SNR_PRT',
    league_id: 'THA_YOUTH_1',
    name: 'คลองเตย ฮาร์เบอร์ ยูธ',
    short_name: 'KHB',
    primary_color: '#F97316',
    logo_url: null,
    reputation: 75,
    youth_rating: 74,
    tactic_style: 'DIRECT',
    tactic_label: 'บอลไดเร็กต์ดุดัน',
    trial_open: false,
    trial_threshold: 60,
    weekly_allowance: 1700,
    facilities_bonus: 1.08,
    roster_names: ['ศุภณัฏฐ์ พิทักษ์กุล', 'ณัฐวุฒิ อัครเดช', 'ปฏิวัติ ศรีสุวรรณ', 'ธนวัฒน์ สุขสมหวัง', 'วรชิต รุ่งโรจน์'],
    description: 'ทีมสไตล์ใจสู้ กองเชียร์หนุนหลังเหนียวแน่น',
  },
  {
    id: 'YTH_RBR',
    parent_club_id: 'SNR_RBR',
    league_id: 'THA_YOUTH_1',
    name: 'ราชบุรี ดราก้อนส์ ยูธ',
    short_name: 'RBD',
    primary_color: '#F59E0B',
    logo_url: null,
    reputation: 68,
    youth_rating: 73,
    tactic_style: 'WING_PLAY',
    tactic_label: 'เจาะริมเส้นเปิดบอลแม่น',
    trial_open: false,
    trial_threshold: 54,
    weekly_allowance: 1300,
    facilities_bonus: 1.06,
    roster_names: ['กัณตภณ ทองแท้', 'ปุรเชษฐ์ มั่นคง', 'สิรภพ เจริญผล', 'อนันต์ วงศ์สวัสดิ์', 'ธีรภัทร แก้วมณี'],
    description: 'ทีมจากภาคตะวันตกที่ขึ้นชื่อเรื่องเกมรุกวูบวาบ',
  },
  {
    id: 'YTH_SGK',
    parent_club_id: 'SNR_SGK',
    league_id: 'THA_YOUTH_1',
    name: 'สงขลา เมอร์เมดส์ ยูธ',
    short_name: 'SGM',
    primary_color: '#0D9488',
    logo_url: null,
    reputation: 60,
    youth_rating: 69,
    tactic_style: 'DIRECT',
    tactic_label: 'เล่นหนักสู้ทุกจังหวะ',
    trial_open: false,
    trial_threshold: 48,
    weekly_allowance: 1100,
    facilities_bonus: 1.02,
    roster_names: ['ภานุพงศ์ วัฒนากูล', 'รณชัย ศรีสุวรรณ', 'จักรกฤษณ์ อัครเดช', 'กิตติพงษ์ รุ่งโรจน์', 'ปรเมศวร์ ไชยชนะ'],
    description: 'ศูนย์รวมแข้งพรสวรรค์แดนใต้ ความฟิตและความอึดสูง',
  },

  // ======================== THA SENIOR LEAGUE (10 TEAMS) ========================
  {
    id: 'SNR_ESN',
    league_id: 'THA_SENIOR_1',
    name: 'บุรีรัมย์ ฟอร์เทรส เอฟซี',
    short_name: 'BFC',
    primary_color: '#1E3A8A',
    logo_url: null,
    reputation: 90,
    youth_rating: 92,
    tactic_style: 'HIGH_PRESS',
    tactic_label: 'เพรสซิ่งแดนบนดุดัน',
    weekly_allowance: 18000,
    facilities_bonus: 1.35,
    roster_names: ['ศุภณัฏฐ์ ใจกล้า', 'ธนวัฒน์ ทองแท้', 'ธีรศักดิ์ ศรีสุวรรณ', 'ณัฐวุฒิ มั่นคง', 'อนันต์ ไชยชนะ'],
    description: 'แชมป์เก่าและเต็งหนึ่งลีกสูงสุด',
  },
  {
    id: 'SNR_BKC',
    league_id: 'THA_SENIOR_1',
    name: 'บางกอก เมโทร ซิตี้ เอฟซี',
    short_name: 'BMC',
    primary_color: '#DC2626',
    logo_url: null,
    reputation: 86,
    youth_rating: 86,
    tactic_style: 'POSSESSION',
    tactic_label: 'ครองบอลต่อเกมสั้น',
    weekly_allowance: 16500,
    facilities_bonus: 1.3,
    roster_names: ['วรชิต วงศ์สวัสดิ์', 'พีรดนย์ เจริญผล', 'ชนาธิป แก้วมณี', 'สิรภพ วัฒนากูล', 'ปุรเชษฐ์ อัครเดช'],
    description: 'ยักษ์ใหญ่เมืองหลวง เจ้าแห่งการครองบอล',
  },
  {
    id: 'SNR_CBK',
    league_id: 'THA_SENIOR_1',
    name: 'ชลบุรี บลูเวฟ เอฟซี',
    short_name: 'CBW',
    primary_color: '#0284C7',
    logo_url: null,
    reputation: 78,
    youth_rating: 84,
    tactic_style: 'WING_PLAY',
    tactic_label: 'เกมริมเส้นความเร็วสูง',
    weekly_allowance: 12000,
    facilities_bonus: 1.22,
    roster_names: ['ชาญณรงค์ บุญมาก', 'กัณตภณ เพชรรัตน์', 'ธีรภัทร สุขสมหวัง', 'รณชัย พิทักษ์กุล', 'ภานุพงศ์ รุ่งโรจน์'],
    description: 'ทีมฉลามชลสายเลือดเยาวชน เล่นเกมรุกเร้าใจ',
  },
  {
    id: 'SNR_NTB',
    league_id: 'THA_SENIOR_1',
    name: 'นนทบุรี ริเวอร์ไซด์ เอฟซี',
    short_name: 'NRV',
    primary_color: '#059669',
    logo_url: null,
    reputation: 64,
    youth_rating: 68,
    tactic_style: 'COUNTER_ATTACK',
    tactic_label: 'รับแน่นแล้วโต้กลับเร็ว',
    weekly_allowance: 8500,
    facilities_bonus: 1.12,
    roster_names: ['กิตติพงษ์ ใจกล้า', 'ปรเมศวร์ มั่นคง', 'จักรกฤษณ์ บุญมาก', 'ปฏิวัติ ทองแท้', 'ณัฐวุฒิ สุขสมหวัง'],
    description: 'น้องใหม่ไฟแรงลีกสูงสุด เน้นระบบทีมเวิร์ค',
  },
  {
    id: 'SNR_MTU',
    league_id: 'THA_SENIOR_1',
    name: 'ธนบุรี เรดไลออนส์ เอฟซี',
    short_name: 'TRL',
    primary_color: '#B91C1C',
    logo_url: null,
    reputation: 81,
    youth_rating: 80,
    tactic_style: 'POSSESSION',
    tactic_label: 'ต่อบอลคุมจังหวะ',
    weekly_allowance: 14000,
    facilities_bonus: 1.25,
    roster_names: ['ปรเมศวร์ พิทักษ์กุล', 'ปุรเชษฐ์ วัฒนากูล', 'ธีรภัทร ไชยชนะ', 'วรชิต เพชรรัตน์', 'สิรภพ ศรีสุวรรณ'],
    description: 'ทีมประวัติศาสตร์ผู้ยิ่งใหญ่',
  },
  {
    id: 'SNR_PTU',
    league_id: 'THA_SENIOR_1',
    name: 'ปทุมธานี กลาส ยูไนเต็ด',
    short_name: 'PGU',
    primary_color: '#0EA5E9',
    logo_url: null,
    reputation: 84,
    youth_rating: 82,
    tactic_style: 'HIGH_PRESS',
    tactic_label: 'บีบพื้นที่แดนกลาง',
    weekly_allowance: 15500,
    facilities_bonus: 1.28,
    roster_names: ['ชนาธิป อัครเดช', 'พีรดนย์ ทองแท้', 'กัณตภณ เจริญผล', 'ธนวัฒน์ รุ่งโรจน์', 'อนันต์ แก้วมณี'],
    description: 'สโมสรทุนหนาและขุมกำลังแข็งแกร่งทุกตำแหน่ง',
  },
  {
    id: 'SNR_CMU',
    league_id: 'THA_SENIOR_1',
    name: 'ล้านนา ไทเกอร์ส เอฟซี',
    short_name: 'LNT',
    primary_color: '#EA580C',
    logo_url: null,
    reputation: 72,
    youth_rating: 72,
    tactic_style: 'COUNTER_ATTACK',
    tactic_label: 'สวนกลับเฉียบคม',
    weekly_allowance: 10000,
    facilities_bonus: 1.15,
    roster_names: ['รณชัย วงศ์สวัสดิ์', 'ภานุพงศ์ ใจกล้า', 'ธีรศักดิ์ บุญมาก', 'จักรกฤษณ์ เพชรรัตน์', 'กิตติพงษ์ ไชยชนะ'],
    description: 'พยัคฆ์ล้านนา แกร่งในรังเหย้า',
  },
  {
    id: 'SNR_PRT',
    league_id: 'THA_SENIOR_1',
    name: 'คลองเตย ฮาร์เบอร์ เอฟซี',
    short_name: 'KHB',
    primary_color: '#F97316',
    logo_url: null,
    reputation: 80,
    youth_rating: 74,
    tactic_style: 'DIRECT',
    tactic_label: 'บอลไดเร็กต์ดุดัน',
    weekly_allowance: 14500,
    facilities_bonus: 1.2,
    roster_names: ['ศุภณัฏฐ์ พิทักษ์กุล', 'ณัฐวุฒิ อัครเดช', 'ปฏิวัติ ศรีสุวรรณ', 'ธนวัฒน์ สุขสมหวัง', 'วรชิต รุ่งโรจน์'],
    description: 'สิงห์ท่าเรือพันธุ์ดุ กดดันคู่แข่งตลอด 90 นาที',
  },
  {
    id: 'SNR_RBR',
    league_id: 'THA_SENIOR_1',
    name: 'ราชบุรี ดราก้อนส์ เอฟซี',
    short_name: 'RBD',
    primary_color: '#F59E0B',
    logo_url: null,
    reputation: 74,
    youth_rating: 73,
    tactic_style: 'WING_PLAY',
    tactic_label: 'เจาะริมเส้นเปิดบอลแม่น',
    weekly_allowance: 11000,
    facilities_bonus: 1.18,
    roster_names: ['กัณตภณ ทองแท้', 'ปุรเชษฐ์ มั่นคง', 'สิรภพ เจริญผล', 'อนันต์ วงศ์สวัสดิ์', 'ธีรภัทร แก้วมณี'],
    description: 'ราชันมังกรเกมรุกจัดจ้าน',
  },
  {
    id: 'SNR_SGK',
    league_id: 'THA_SENIOR_1',
    name: 'สงขลา เมอร์เมดส์ เอฟซี',
    short_name: 'SGM',
    primary_color: '#0D9488',
    logo_url: null,
    reputation: 67,
    youth_rating: 69,
    tactic_style: 'DIRECT',
    tactic_label: 'เล่นหนักสู้ทุกจังหวะ',
    weekly_allowance: 9000,
    facilities_bonus: 1.14,
    roster_names: ['ภานุพงศ์ วัฒนากูล', 'รณชัย ศรีสุวรรณ', 'จักรกฤษณ์ อัครเดช', 'กิตติพงษ์ รุ่งโรจน์', 'ปรเมศวร์ ไชยชนะ'],
    description: 'ความภาคภูมิใจแห่งภาคใต้',
  },
];

const ENRICHED_EUROPE_LEAGUES = EUROPE_LEAGUES.map((l) => {
  if (l.type === 'SENIOR' && l.tier === 1) {
    const childId = `${l.country_id}_SENIOR_2`;
    return {
      ...l,
      parent_league_id: null,
      child_league_id: childId,
      promotion_slots: 0,
      relegation_slots: 2,
    };
  }
  return l;
});

const RAW_BUILTIN_LEAGUES = [...ENRICHED_EUROPE_LEAGUES, ...THAI_LEAGUES, ...EXTRA_LEAGUES];

const YOUTH_LEAGUE_IDS = new Set(
  RAW_BUILTIN_LEAGUES.filter((l) => l.type === 'YOUTH').map((l) => l.id)
);

function rebalanceClubReputation(club) {
  const rep = club.reputation ?? 60;
  // 1. Thai League 1 (Senior): realistic ASEAN top-flight band 58–71 (below J1/K1/Saudi, above T2)
  if (club.league_id === 'THA_SENIOR_1') {
    const normalized = Math.max(0, Math.min(1, (rep - 64) / (90 - 64)));
    return Math.round(58 + normalized * 13);
  }
  // 2. Thai Youth Champions League: realistic ASEAN youth band 45–55
  if (club.league_id === 'THA_YOUTH_1') {
    const normalized = Math.max(0, Math.min(1, (rep - 58) / (86 - 58)));
    return Math.round(45 + normalized * 10);
  }
  // 3. All Other Youth / Academy / Reserve Leagues: realistic academy band 46–68
  if (YOUTH_LEAGUE_IDS.has(club.league_id)) {
    return Math.max(46, Math.min(68, Math.round(rep * 0.62 + 11)));
  }
  return rep;
}

const ALL_BUILTIN_CLUBS = [
  ...EUROPE_CLUBS,
  ...THAI_CLUBS,
  ...EXTRA_CLUBS,
  ...DIVISION_ONE_EXPANSION_CLUBS,
  ...ALL_DIVISIONS_EXPANSION_CLUBS,
].map((club) => ({
  ...club,
  reputation: rebalanceClubReputation(club),
  is_youth: YOUTH_LEAGUE_IDS.has(club.league_id),
  logo_url: club.logo_url || resolveClubLogoUrl(club.name),
}));

const CLUB_COUNTS_BY_LEAGUE = ALL_BUILTIN_CLUBS.reduce((acc, c) => {
  acc[c.league_id] = (acc[c.league_id] || 0) + 1;
  return acc;
}, {});

const FINAL_BUILTIN_LEAGUES = RAW_BUILTIN_LEAGUES.map((l) => {
  const count = CLUB_COUNTS_BY_LEAGUE[l.id] || l.teams_count || 10;
  const matchWeeks = (count - 1) * 2;
  const seasonWeeks = Math.max(30, matchWeeks + 4);
  return {
    ...l,
    is_youth: l.type === 'YOUTH',
    logo_url: l.logo_url || resolveLeagueLogoUrl(l.id),
    teams_count: count,
    match_weeks: matchWeeks,
    season_weeks: seasonWeeks,
    ...(l.type === 'SENIOR' && l.relegation_slots > 0 && count >= 18 ? { relegation_slots: 3 } : {}),
  };
});

export const DEFAULT_DATABASE = {
  meta: DEFAULT_PACK_META,
  isCustom: false,
  storageEngine: 'BUILTIN',
  countries: [...EUROPE_COUNTRIES, ...THAI_COUNTRIES, ...EXTRA_COUNTRIES],
  leagues: FINAL_BUILTIN_LEAGUES,
  clubs: ALL_BUILTIN_CLUBS,
  namePools: NAME_POOLS_BY_COUNTRY,
};

const listeners = new Set();
let memoryCustomPack = null;
let activeStorageEngine = 'BUILTIN';

function hasLocalStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

function hasIndexedDB() {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

function openPackDb() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

async function idbPutPack(payload) {
  const db = await openPackDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('IndexedDB write failed'));
    };
  });
}

async function idbGetPack() {
  const db = await openPackDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
    req.onsuccess = () => {
      db.close();
      resolve(req.result || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('IndexedDB read failed'));
    };
  });
}

async function idbDeletePack() {
  const db = await openPackDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(IDB_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('IndexedDB delete failed'));
    };
  });
}

/**
 * Hydrates a large custom pack stored in IndexedDB into synchronous memory cache on app startup.
 */
export async function hydrateCustomPackFromStorage() {
  if (!hasIndexedDB()) return false;
  try {
    const stored = await idbGetPack();
    if (stored && validateCustomPack(stored).valid) {
      memoryCustomPack = stored;
      activeStorageEngine = 'INDEXEDDB';
      notifyListeners();
      return true;
    }
  } catch {
    // Ignore IDB errors gracefully
  }
  return false;
}

export function getStorageEngineLabel() {
  if (activeStorageEngine === 'INDEXEDDB') return 'IndexedDB (รองรับแพ็กใหญ่ 50MB+)';
  if (activeStorageEngine === 'LOCALSTORAGE') return 'LocalStorage';
  return 'Built-in World Pyramid';
}

function notifyListeners() {
  const active = getActiveDatabase();
  for (const listener of listeners) {
    try {
      listener(active);
    } catch {
      // Ignore individual subscriber errors
    }
  }
}

function isValidColor(color) {
  if (typeof color !== 'string') return false;
  const trimmed = color.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed) || /^rgb/.test(trimmed);
}

/**
 * Validates a custom JSON data pack structure before saving or activating.
 * Returns { valid, errors, summary }.
 */
export function validateCustomPack(packData) {
  const errors = [];

  if (!packData || typeof packData !== 'object' || Array.isArray(packData)) {
    return {
      valid: false,
      errors: ['โครงสร้างไฟล์ JSON ไม่ถูกต้อง (ต้องเป็น Object ที่มี meta, countries, leagues, clubs)'],
      summary: null,
    };
  }

  const { meta, countries, leagues, clubs } = packData;

  if (!meta || typeof meta !== 'object' || typeof meta.name !== 'string' || !meta.name.trim()) {
    errors.push('ข้อมูล meta.name ไม่ถูกต้องหรือว่างเปล่า');
  }

  if (!Array.isArray(countries) || countries.length === 0) {
    errors.push('ต้องมีรายชื่อประเทศ (countries) อย่างน้อย 1 ประเทศ');
  }

  if (!Array.isArray(leagues) || leagues.length === 0) {
    errors.push('ต้องมีรายชื่อลีก (leagues) อย่างน้อย 2 ลีก (YOUTH และ SENIOR)');
  }

  if (!Array.isArray(clubs) || clubs.length === 0) {
    errors.push('ต้องมีรายชื่อสโมสร (clubs) อย่างน้อย 12 สโมสร');
  }

  const safeCountries = Array.isArray(countries) ? countries : [];
  const safeLeagues = Array.isArray(leagues) ? leagues : [];
  const safeClubs = Array.isArray(clubs) ? clubs : [];

  const playableCountries = safeCountries.filter(
    (c) => c && typeof c.id === 'string' && c.id.trim() && c.playable !== false
  );
  if (playableCountries.length < 1) {
    errors.push('ต้องมีประเทศที่เปิดให้เล่นได้ (playable: true) อย่างน้อย 1 ประเทศ');
  }

  const youthLeagues = safeLeagues.filter((l) => l && l.type === 'YOUTH' && typeof l.id === 'string');
  const seniorLeagues = safeLeagues.filter((l) => l && l.type === 'SENIOR' && typeof l.id === 'string');

  if (youthLeagues.length < 1) {
    errors.push('ต้องมีลีกเยาวชน (type: "YOUTH") อย่างน้อย 1 ลีก');
  }
  if (seniorLeagues.length < 1) {
    errors.push('ต้องมีลีกชุดใหญ่ (type: "SENIOR") อย่างน้อย 1 ลีก');
  }

  // Validate individual clubs & uniqueness
  const seenClubIds = new Set();
  const clubsByLeague = new Map();
  let invalidClubCount = 0;

  for (const club of safeClubs) {
    if (
      !club ||
      typeof club.id !== 'string' ||
      !club.id.trim() ||
      typeof club.name !== 'string' ||
      !club.name.trim() ||
      typeof club.league_id !== 'string' ||
      !club.league_id.trim() ||
      !isValidColor(club.primary_color)
    ) {
      invalidClubCount += 1;
      continue;
    }

    if (seenClubIds.has(club.id)) {
      errors.push(`พบ club.id ซ้ำกัน: "${club.id}"`);
    } else {
      seenClubIds.add(club.id);
    }

    const list = clubsByLeague.get(club.league_id) || [];
    list.push(club);
    clubsByLeague.set(club.league_id, list);
  }

  if (invalidClubCount > 0) {
    errors.push(`พบสโมสร ${invalidClubCount} ทีมที่ข้อมูลไม่ครบถ้วน (ต้องมี id, name, league_id และ primary_color เช่น #1E3A8A)`);
  }

  const qualifiedYouthLeagues = youthLeagues.filter((l) => (clubsByLeague.get(l.id) || []).length >= 6);
  const qualifiedSeniorLeagues = seniorLeagues.filter((l) => (clubsByLeague.get(l.id) || []).length >= 6);

  if (youthLeagues.length > 0 && qualifiedYouthLeagues.length < 1) {
    errors.push('ต้องมีลีกเยาวชน (YOUTH) ที่มีสโมสรอย่างน้อย 6 ทีมขึ้นไป');
  }
  if (seniorLeagues.length > 0 && qualifiedSeniorLeagues.length < 1) {
    errors.push('ต้องมีลีกชุดใหญ่ (SENIOR) ที่มีสโมสรอย่างน้อย 6 ทีมขึ้นไป');
  }

  const youthLeagueIds = new Set(youthLeagues.map((l) => l.id));
  const trialYouthClubs = safeClubs.filter((c) => c && youthLeagueIds.has(c.league_id) && c.trial_open === true);
  if (trialYouthClubs.length < 2) {
    errors.push('ต้องมีสโมสรเยาวชนที่เปิดคัดตัว (trial_open: true) อย่างน้อย 2 สโมสร');
  }

  const summary = {
    packName: meta?.name?.trim() || 'Unnamed Pack',
    version: meta?.version || '1.0',
    countriesCount: safeCountries.length,
    playableCountriesCount: playableCountries.length,
    playableCountryIds: playableCountries.map((c) => c.id),
    leaguesCount: safeLeagues.length,
    youthLeaguesCount: youthLeagues.length,
    seniorLeaguesCount: seniorLeagues.length,
    clubsCount: safeClubs.length,
    trialClubsCount: trialYouthClubs.length,
  };

  return {
    valid: errors.length === 0,
    errors,
    summary,
  };
}

function normalizeCustomPack(packData) {
  const meta = {
    id: packData.meta?.id || `custom-${Date.now()}`,
    name: packData.meta.name.trim(),
    version: String(packData.meta?.version || '1.0'),
    description: packData.meta?.description || 'Custom Football Data Pack',
  };

  const mergedNamePools = {
    ...NAME_POOLS_BY_COUNTRY,
    ...(packData.namePools && typeof packData.namePools === 'object' ? packData.namePools : {}),
  };

  // Anti-cheat clamp on custom pack club parameters so modded packs cannot inject 999-stat cheat clubs
  const safeClubs = (Array.isArray(packData.clubs) ? packData.clubs : []).map((club) => ({
    ...club,
    reputation: Math.max(35, Math.min(95, Number(club.reputation) || 65)),
    youth_rating: Math.max(35, Math.min(95, Number(club.youth_rating) || 65)),
    facilities_bonus: Math.max(0.85, Math.min(1.4, Number(club.facilities_bonus) || 1.05)),
    weekly_allowance: Math.max(500, Math.min(50000, Number(club.weekly_allowance) || 2000)),
    trial_threshold: Math.max(40, Math.min(80, Number(club.trial_threshold) || 55)),
  }));

  return {
    meta,
    isCustom: true,
    countries: packData.countries,
    leagues: packData.leagues,
    clubs: safeClubs,
    namePools: mergedNamePools,
  };
}

/**
 * Returns the active database (memory/IndexedDB large pack -> localStorage -> built-in Global Pyramid).
 */
export function getActiveDatabase() {
  if (memoryCustomPack && validateCustomPack(memoryCustomPack).valid) {
    return {
      ...normalizeCustomPack(memoryCustomPack),
      storageEngine: activeStorageEngine === 'BUILTIN' ? 'INDEXEDDB' : activeStorageEngine,
    };
  }

  if (hasLocalStorage()) {
    try {
      const raw = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (validateCustomPack(parsed).valid) {
          memoryCustomPack = parsed;
          activeStorageEngine = 'LOCALSTORAGE';
          return {
            ...normalizeCustomPack(parsed),
            storageEngine: 'LOCALSTORAGE',
          };
        }
      }
    } catch {
      // Fall back to default if localStorage JSON is corrupted
    }
  }

  return DEFAULT_DATABASE;
}

/**
 * Validates and saves a custom JSON pack into IndexedDB (for large multi-division packs)
 * + localStorage mirror when under 3MB.
 */
export function saveCustomPack(packData) {
  const validation = validateCustomPack(packData);
  if (!validation.valid) {
    return {
      ok: false,
      errors: validation.errors,
      meta: null,
      summary: validation.summary,
    };
  }

  const normalized = normalizeCustomPack(packData);
  const payload = {
    meta: normalized.meta,
    countries: normalized.countries,
    leagues: normalized.leagues,
    clubs: normalized.clubs,
    namePools: normalized.namePools,
  };

  memoryCustomPack = payload;
  const serialized = JSON.stringify(payload);

  if (hasIndexedDB()) {
    activeStorageEngine = 'INDEXEDDB';
    idbPutPack(payload).catch(() => {});
  }

  // Also mirror small packs (< 2.5MB) to localStorage for instant sync boot;
  // for huge multi-league packs, clear localStorage key and rely on IndexedDB!
  if (hasLocalStorage()) {
    if (serialized.length < 2_500_000) {
      try {
        localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, serialized);
        if (!hasIndexedDB()) activeStorageEngine = 'LOCALSTORAGE';
      } catch {
        try {
          localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
    } else {
      try {
        localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  }

  notifyListeners();

  return {
    ok: true,
    errors: [],
    meta: normalized.meta,
    summary: validation.summary,
    storageEngine: activeStorageEngine,
  };
}

/**
 * Merges an incoming custom pack (e.g. a real EPL or Championship pack) INTO the current
 * active world database instead of wiping out other regions/divisions!
 */
export function mergeCustomPack(packData) {
  const validation = validateCustomPack(packData);
  if (!validation.valid) {
    return {
      ok: false,
      errors: validation.errors,
      meta: null,
      summary: validation.summary,
    };
  }

  const base = getActiveDatabase();

  const countryMap = new Map(base.countries.map((c) => [c.id, c]));
  for (const c of packData.countries) {
    countryMap.set(c.id, { ...(countryMap.get(c.id) || {}), ...c });
  }

  const leagueMap = new Map(base.leagues.map((l) => [l.id, l]));
  const incomingLeagueIds = new Set(packData.leagues.map((l) => l.id));
  for (const l of packData.leagues) {
    const existing = leagueMap.get(l.id) || {};
    leagueMap.set(l.id, { ...existing, ...l });
  }

  // Replace clubs belonging to the newly imported leagues, while preserving all other leagues!
  const keptClubs = base.clubs.filter((c) => !incomingLeagueIds.has(c.league_id));
  const clubMap = new Map(keptClubs.map((c) => [c.id, c]));
  for (const c of packData.clubs) {
    clubMap.set(c.id, c);
  }

  const mergedPayload = {
    meta: {
      id: `merged-${Date.now()}`,
      name: `${base.meta?.name?.split(' + ')[0] || 'World Pack'} + ${packData.meta.name}`,
      version: packData.meta?.version || '3.0',
      description: `ผสานชุดข้อมูล "${packData.meta.name}" เข้ากับฐานข้อมูลโลกเรียบร้อย`,
    },
    countries: Array.from(countryMap.values()),
    leagues: Array.from(leagueMap.values()),
    clubs: Array.from(clubMap.values()),
    namePools: {
      ...(base.namePools || {}),
      ...(packData.namePools || {}),
    },
  };

  return saveCustomPack(mergedPayload);
}

/**
 * Clears any custom pack from both IndexedDB and localStorage and restores the Global World Pack.
 */
export function resetCustomPack() {
  if (hasLocalStorage()) {
    try {
      localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  if (hasIndexedDB()) {
    idbDeletePack().catch(() => {});
  }
  memoryCustomPack = null;
  activeStorageEngine = 'BUILTIN';
  notifyListeners();
  return { ok: true, meta: DEFAULT_PACK_META };
}

/**
 * Serializes the currently active database pack to formatted JSON for export/editing.
 */
export function exportActivePackJson() {
  const active = getActiveDatabase();
  return JSON.stringify(
    {
      meta: active.meta,
      countries: active.countries,
      leagues: active.leagues,
      clubs: active.clubs,
      namePools: active.namePools,
    },
    null,
    2
  );
}

/**
 * Subscribes a React component or store to database pack import/reset changes.
 * Returns an unsubscribe function.
 */
export function subscribeDatabaseChange(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
