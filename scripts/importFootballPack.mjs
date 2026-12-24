#!/usr/bin/env node
/**
 * PitchPath Real-World Football Data Pack Importer CLI (Zero external dependencies).
 *
 * Mode 1 (--csv): Convert Kaggle EA FC / Transfermarkt player CSV into a valid PitchPath JSON pack.
 * Mode 2 (--api-football): Fetch real clubs & logo_url from API-Football v3 into a PitchPath JSON pack.
 *
 * Exports pure helpers (`parseCsvToPack`, `mapApiFootballTeamsToPack`) for programmatic & QA testing.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const COUNTRY_PRESETS = {
  ENG: {
    id: 'ENG',
    name: 'อังกฤษ',
    english_name: 'England',
    confederation_id: 'UEFA',
    tax_rate: 0.45,
    currency: 'GBP',
    currency_symbol: '£',
    playable: true,
    youthLeagueName: 'พรีเมียร์ลีก อะคาเดมี่ U18',
    youthLeagueShort: 'PL2',
    seniorLeagueName: 'พรีเมียร์ลีก อังกฤษ',
    seniorLeagueShort: 'EPL',
    youthWageBase: 650,
    seniorWageBase: 14000,
  },
  ESP: {
    id: 'ESP',
    name: 'สเปน',
    english_name: 'Spain',
    confederation_id: 'UEFA',
    tax_rate: 0.43,
    currency: 'EUR',
    currency_symbol: '€',
    playable: true,
    youthLeagueName: 'ลาลีกา ยูธ ดิวิชัน (Juvenil)',
    youthLeagueShort: 'JUV',
    seniorLeagueName: 'ลาลีกา สเปน',
    seniorLeagueShort: 'LAL',
    youthWageBase: 600,
    seniorWageBase: 12000,
  },
  GER: {
    id: 'GER',
    name: 'เยอรมนี',
    english_name: 'Germany',
    confederation_id: 'UEFA',
    tax_rate: 0.45,
    currency: 'EUR',
    currency_symbol: '€',
    playable: true,
    youthLeagueName: 'บุนเดสลีกา ยูธ U19',
    youthLeagueShort: 'BL19',
    seniorLeagueName: 'บุนเดสลีกา เยอรมนี',
    seniorLeagueShort: 'BUN',
    youthWageBase: 580,
    seniorWageBase: 11500,
  },
  ITA: {
    id: 'ITA',
    name: 'อิตาลี',
    english_name: 'Italy',
    confederation_id: 'UEFA',
    tax_rate: 0.43,
    currency: 'EUR',
    currency_symbol: '€',
    playable: true,
    youthLeagueName: 'กัลโช่ พรีมาเวร่า U19',
    youthLeagueShort: 'PRI',
    seniorLeagueName: 'เซเรีย อา อิตาลี',
    seniorLeagueShort: 'SER',
    youthWageBase: 550,
    seniorWageBase: 11000,
  },
  THA: {
    id: 'THA',
    name: 'ประเทศไทย',
    english_name: 'Thailand',
    confederation_id: 'AFC',
    tax_rate: 0.15,
    currency: 'THB',
    currency_symbol: '฿',
    flag: '🇹🇭',
    playable: true,
    youthLeagueName: 'ไทย ยูธ แชมเปียนส์ ลีก',
    youthLeagueShort: 'TYCL',
    seniorLeagueName: 'ไทยลีก 1 พรีเมียร์ ดิวิชัน',
    seniorLeagueShort: 'T1',
    youthWageBase: 1400,
    seniorWageBase: 18000,
  },
  FRA: {
    id: 'FRA',
    name: 'ฝรั่งเศส',
    english_name: 'France',
    confederation_id: 'UEFA',
    tax_rate: 0.45,
    currency: 'EUR',
    currency_symbol: '€',
    flag: '🇫🇷',
    playable: true,
    youthLeagueName: 'ลีกเอิง อะคาเดมี่ U19',
    youthLeagueShort: 'FR19',
    seniorLeagueName: 'ลีกเอิง ฝรั่งเศส',
    seniorLeagueShort: 'L1',
    youthWageBase: 560,
    seniorWageBase: 11500,
  },
  JPN: {
    id: 'JPN',
    name: 'ญี่ปุ่น',
    english_name: 'Japan',
    confederation_id: 'AFC',
    tax_rate: 0.2,
    currency: 'JPY',
    currency_symbol: '¥',
    flag: '🇯🇵',
    playable: true,
    youthLeagueName: 'เจ-ยูธ พรีเมียร์ ลีก U18',
    youthLeagueShort: 'JY18',
    seniorLeagueName: 'เจ1 ลีก ญี่ปุ่น',
    seniorLeagueShort: 'J1',
    youthWageBase: 4800,
    seniorWageBase: 65000,
  },
  KOR: {
    id: 'KOR',
    name: 'เกาหลีใต้',
    english_name: 'South Korea',
    confederation_id: 'AFC',
    tax_rate: 0.24,
    currency: 'KRW',
    currency_symbol: '₩',
    flag: '🇰🇷',
    playable: true,
    youthLeagueName: 'เคลีก จูเนียร์ U18',
    youthLeagueShort: 'KJ18',
    seniorLeagueName: 'เคลีก 1 เกาหลีใต้',
    seniorLeagueShort: 'KL1',
    youthWageBase: 42000,
    seniorWageBase: 480000,
  },
  KSA: {
    id: 'KSA',
    name: 'ซาอุดีอาระเบีย',
    english_name: 'Saudi Arabia',
    confederation_id: 'AFC',
    tax_rate: 0.05,
    currency: 'SAR',
    currency_symbol: '﷼',
    flag: '🇸🇦',
    playable: true,
    youthLeagueName: 'ซาอุดี ยูธ พรีเมียร์ U19',
    youthLeagueShort: 'SY19',
    seniorLeagueName: 'ซาอุดี โปรลีก',
    seniorLeagueShort: 'SPL',
    youthWageBase: 1400,
    seniorWageBase: 22000,
  },
  BRA: {
    id: 'BRA',
    name: 'บราซิล',
    english_name: 'Brazil',
    confederation_id: 'CONMEBOL',
    tax_rate: 0.27,
    currency: 'BRL',
    currency_symbol: 'R$',
    flag: '🇧🇷',
    playable: true,
    youthLeagueName: 'บราซิเลราโอ ซับ-20',
    youthLeagueShort: 'BR20',
    seniorLeagueName: 'บราซิเลราโอ เซเรีย อา',
    seniorLeagueShort: 'BSA',
    youthWageBase: 2200,
    seniorWageBase: 24000,
  },
  ARG: {
    id: 'ARG',
    name: 'อาร์เจนตินา',
    english_name: 'Argentina',
    confederation_id: 'CONMEBOL',
    tax_rate: 0.3,
    currency: 'USD',
    currency_symbol: '$',
    flag: '🇦🇷',
    playable: true,
    youthLeagueName: 'ลีกา โปรเฟซิโอนาล รีเซิร์ฟ',
    youthLeagueShort: 'AR20',
    seniorLeagueName: 'ลีกา โปรเฟซิโอนาล อาร์เจนตินา',
    seniorLeagueShort: 'LPF',
    youthWageBase: 450,
    seniorWageBase: 5500,
  },
  USA: {
    id: 'USA',
    name: 'สหรัฐอเมริกา',
    english_name: 'USA',
    confederation_id: 'CONCACAF',
    tax_rate: 0.35,
    currency: 'USD',
    currency_symbol: '$',
    flag: '🇺🇸',
    playable: true,
    youthLeagueName: 'เอ็มแอลเอส เน็กซ์ อะคาเดมี่',
    youthLeagueShort: 'MLSN',
    seniorLeagueName: 'เมเจอร์ลีก ซอกเกอร์ MLS',
    seniorLeagueShort: 'MLS',
    youthWageBase: 520,
    seniorWageBase: 7500,
  },
  MEX: {
    id: 'MEX',
    name: 'เม็กซิโก',
    english_name: 'Mexico',
    confederation_id: 'CONCACAF',
    tax_rate: 0.3,
    currency: 'MXN',
    currency_symbol: 'MX$',
    flag: '🇲🇽',
    playable: true,
    youthLeagueName: 'ลีกา เอ็มเอ็กซ์ ยู19',
    youthLeagueShort: 'MX19',
    seniorLeagueName: 'ลีกา เอ็มเอ็กซ์ เม็กซิโก',
    seniorLeagueShort: 'LMX',
    youthWageBase: 8000,
    seniorWageBase: 95000,
  },
  EGY: {
    id: 'EGY',
    name: 'อียิปต์',
    english_name: 'Egypt',
    confederation_id: 'CAF',
    tax_rate: 0.22,
    currency: 'EGP',
    currency_symbol: 'E£',
    flag: '🇪🇬',
    playable: true,
    youthLeagueName: 'อียิปต์ ยูธ พรีเมียร์ ลีก',
    youthLeagueShort: 'EGY-Y',
    seniorLeagueName: 'อียิปต์ พรีเมียร์ ลีก',
    seniorLeagueShort: 'EPL-G',
    youthWageBase: 14000,
    seniorWageBase: 160000,
  },
  MAR: {
    id: 'MAR',
    name: 'โมร็อกโก',
    english_name: 'Morocco',
    confederation_id: 'CAF',
    tax_rate: 0.25,
    currency: 'MAD',
    currency_symbol: 'DH',
    flag: '🇲🇦',
    playable: true,
    youthLeagueName: 'โบโตลา ยูธ อะคาเดมี่',
    youthLeagueShort: 'MAR-Y',
    seniorLeagueName: 'โบโตลา โปร 1 โมร็อกโก',
    seniorLeagueShort: 'BOT1',
    youthWageBase: 3200,
    seniorWageBase: 35000,
  },
  NZL: {
    id: 'NZL',
    name: 'นิวซีแลนด์',
    english_name: 'New Zealand',
    confederation_id: 'OFC',
    tax_rate: 0.3,
    currency: 'NZD',
    currency_symbol: 'NZ$',
    flag: '🇳🇿',
    playable: true,
    youthLeagueName: 'นิวซีแลนด์ ยูธ แนชันแนล ลีก',
    youthLeagueShort: 'NZY',
    seniorLeagueName: 'นิวซีแลนด์ แนชันแนล ลีก',
    seniorLeagueShort: 'NZNL',
    youthWageBase: 350,
    seniorWageBase: 2800,
  },
};

/**
 * Built-in API-Football v3 Global Multi-Division Catalog across ALL 6 FIFA Regions!
 */
export const WORLD_BATCH_CATALOG = [
  // UEFA
  { region: 'UEFA', country: 'ENG', tier: 1, leagueId: 39, name: 'Premier League', short: 'EPL', limit: 20 },
  { region: 'UEFA', country: 'ENG', tier: 2, leagueId: 40, name: 'EFL Championship', short: 'EFL-C', limit: 24 },
  { region: 'UEFA', country: 'ENG', tier: 3, leagueId: 41, name: 'EFL League One', short: 'EFL-1', limit: 24 },
  { region: 'UEFA', country: 'ENG', tier: 4, leagueId: 42, name: 'EFL League Two', short: 'EFL-2', limit: 24 },
  { region: 'UEFA', country: 'ESP', tier: 1, leagueId: 140, name: 'La Liga', short: 'LAL', limit: 20 },
  { region: 'UEFA', country: 'ESP', tier: 2, leagueId: 141, name: 'La Liga 2', short: 'LAL2', limit: 22 },
  { region: 'UEFA', country: 'GER', tier: 1, leagueId: 78, name: 'Bundesliga', short: 'BUN', limit: 18 },
  { region: 'UEFA', country: 'GER', tier: 2, leagueId: 79, name: '2. Bundesliga', short: '2BL', limit: 18 },
  { region: 'UEFA', country: 'ITA', tier: 1, leagueId: 135, name: 'Serie A', short: 'SER', limit: 20 },
  { region: 'UEFA', country: 'ITA', tier: 2, leagueId: 136, name: 'Serie B', short: 'SERB', limit: 20 },
  { region: 'UEFA', country: 'FRA', tier: 1, leagueId: 61, name: 'Ligue 1', short: 'L1', limit: 18 },
  { region: 'UEFA', country: 'FRA', tier: 2, leagueId: 62, name: 'Ligue 2', short: 'L2', limit: 18 },
  // AFC
  { region: 'AFC', country: 'THA', tier: 1, leagueId: 296, name: 'Thai League 1', short: 'T1', limit: 16 },
  { region: 'AFC', country: 'THA', tier: 2, leagueId: 297, name: 'Thai League 2', short: 'T2', limit: 18 },
  { region: 'AFC', country: 'JPN', tier: 1, leagueId: 98, name: 'J1 League', short: 'J1', limit: 20 },
  { region: 'AFC', country: 'JPN', tier: 2, leagueId: 99, name: 'J2 League', short: 'J2', limit: 20 },
  { region: 'AFC', country: 'KOR', tier: 1, leagueId: 292, name: 'K League 1', short: 'KL1', limit: 12 },
  { region: 'AFC', country: 'KOR', tier: 2, leagueId: 293, name: 'K League 2', short: 'KL2', limit: 13 },
  { region: 'AFC', country: 'KSA', tier: 1, leagueId: 307, name: 'Saudi Pro League', short: 'SPL', limit: 18 },
  // CONMEBOL
  { region: 'CONMEBOL', country: 'BRA', tier: 1, leagueId: 71, name: 'Brasileirao Serie A', short: 'BSA', limit: 20 },
  { region: 'CONMEBOL', country: 'BRA', tier: 2, leagueId: 72, name: 'Brasileirao Serie B', short: 'BSB', limit: 20 },
  { region: 'CONMEBOL', country: 'ARG', tier: 1, leagueId: 128, name: 'Liga Profesional Argentina', short: 'LPF', limit: 20 },
  // CONCACAF
  { region: 'CONCACAF', country: 'USA', tier: 1, leagueId: 253, name: 'Major League Soccer', short: 'MLS', limit: 20 },
  { region: 'CONCACAF', country: 'MEX', tier: 1, leagueId: 262, name: 'Liga MX', short: 'LMX', limit: 18 },
  // CAF
  { region: 'CAF', country: 'EGY', tier: 1, leagueId: 233, name: 'Egyptian Premier League', short: 'EPL-G', limit: 18 },
  { region: 'CAF', country: 'MAR', tier: 1, leagueId: 200, name: 'Botola Pro 1', short: 'BOT1', limit: 16 },
  // OFC
  { region: 'OFC', country: 'NZL', tier: 1, leagueId: 955, name: 'NZ National League', short: 'NZNL', limit: 10 },
];

const TACTIC_PROFILES = [
  { style: 'HIGH_PRESS', label: 'เพรสซิ่งแดนบนดุดัน' },
  { style: 'POSSESSION', label: 'ครองบอลต่อเกมสั้น' },
  { style: 'WING_PLAY', label: 'เกมริมเส้นความเร็วสูง' },
  { style: 'COUNTER_ATTACK', label: 'รับแน่นแล้วโต้กลับเร็ว' },
  { style: 'DIRECT', label: 'บอลไดเร็กต์ดุดัน' },
];

const FALLBACK_COLORS = [
  '#DC2626',
  '#1D4ED8',
  '#0F766E',
  '#B91C1C',
  '#1E3A8A',
  '#0284C7',
  '#EA580C',
  '#7C3AED',
  '#059669',
  '#334155',
];

const KNOWN_CLUB_COLORS = {
  arsenal: '#EF0107',
  'manchester city': '#6CABDD',
  liverpool: '#C8102E',
  chelsea: '#034694',
  'manchester united': '#DA291C',
  tottenham: '#132257',
  newcastle: '#1E293B',
  'aston villa': '#670E36',
  brighton: '#0057B8',
  'west ham': '#7A263A',
  'real madrid': '#1E3A8A',
  barcelona: '#A50044',
  'atletico madrid': '#CB3524',
  'atlético madrid': '#CB3524',
  sevilla: '#D4002A',
  'real sociedad': '#0067B1',
  villarreal: '#EAB308',
  'bayern munich': '#DC052D',
  'fc bayern': '#DC052D',
  dortmund: '#CA8A04',
  leverkusen: '#E32221',
  leipzig: '#DD0741',
  inter: '#010E80',
  'ac milan': '#FB090B',
  juventus: '#0F172A',
  napoli: '#0891B2',
  roma: '#8E1F2F',
  atalanta: '#1D4ED8',
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function getCountryPreset(countryCode) {
  const code = String(countryCode || 'ENG').trim().toUpperCase();
  return (
    COUNTRY_PRESETS[code] || {
      id: code.slice(0, 3) || 'EUR',
      name: code,
      english_name: code,
      confederation_id: 'UEFA',
      tax_rate: 0.4,
      currency: 'EUR',
      currency_symbol: '€',
      playable: true,
      youthLeagueName: `${code} Youth League`,
      youthLeagueShort: `${code}Y`,
      seniorLeagueName: `${code} Premier League`,
      seniorLeagueShort: `${code}1`,
      youthWageBase: 550,
      seniorWageBase: 10000,
    }
  );
}

function guessClubColor(clubName, index) {
  const lower = String(clubName || '').toLowerCase();
  for (const [needle, hex] of Object.entries(KNOWN_CLUB_COLORS)) {
    if (lower.includes(needle)) return hex;
  }
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function deriveShortName(clubName, usedCodes) {
  const cleaned = String(clubName || 'CLB')
    .replace(/\b(fc|cf|sc|ac|afc|rc|cd|ud|sd|sv|vfl|vfb|tsv|rb|as|ss|us)\b/gi, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  let base = '';
  if (words.length >= 3) {
    base = (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
  } else if (words.length === 2) {
    base = (words[0].slice(0, 2) + words[1][0]).toUpperCase();
  } else if (words.length === 1) {
    base = words[0].slice(0, 3).toUpperCase();
  } else {
    base = 'CLB';
  }

  let candidate = base.padEnd(3, 'X').slice(0, 3);
  let suffix = 1;
  while (usedCodes.has(candidate)) {
    candidate = `${base.slice(0, 2)}${suffix}`;
    suffix += 1;
  }
  usedCodes.add(candidate);
  return candidate;
}

/**
 * RFC-4180 compliant CSV parser (supports quoted fields, escaped quotes, CRLF/LF, UTF-8 BOM).
 */
export function parseCsvText(csvText) {
  const clean = String(csvText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((values) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = values[idx] ?? '';
    });
    return obj;
  });
}

function findHeaderKey(sampleRow, candidates) {
  const keys = Object.keys(sampleRow || {});
  for (const cand of candidates) {
    if (keys.includes(cand)) return cand;
  }
  for (const cand of candidates) {
    const partial = keys.find((k) => k.includes(cand));
    if (partial) return partial;
  }
  return null;
}

function getTrialIndices(totalClubs) {
  if (totalClubs <= 4) {
    return new Set(Array.from({ length: totalClubs }, (_, i) => i));
  }
  return new Set([
    0,
    Math.min(2, totalClubs - 1),
    Math.min(5, totalClubs - 1),
    Math.min(8, totalClubs - 1),
  ]);
}

function buildPairedClubs(clubEntries, preset) {
  const youthLeagueId = `${preset.id}_YOUTH_1`;
  const seniorLeagueId = `${preset.id}_SENIOR_1`;
  const trialIndices = getTrialIndices(clubEntries.length);
  const trialThresholds = [74, 66, 58, 48];
  let trialCounter = 0;

  const usedCodes = new Set();
  const youthClubs = [];
  const seniorClubs = [];

  clubEntries.forEach((entry, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const seniorId = `SNR_${preset.id}_${num}`;
    const youthId = `YTH_${preset.id}_${num}`;
    const shortName = entry.shortName
      ? deriveShortName(entry.shortName, usedCodes)
      : deriveShortName(entry.name, usedCodes);

    const tactic = TACTIC_PROFILES[idx % TACTIC_PROFILES.length];
    const reputation = clamp(entry.reputation ?? 88 - idx * 2, 55, 95);
    const youthRating = clamp(entry.youthRating ?? reputation - 2 + ((idx + 1) % 3) * 2, 62, 95);
    const facilitiesBonus = Number((0.96 + (youthRating - 62) * 0.01).toFixed(2));
    const color = entry.primaryColor || guessClubColor(entry.name, idx);
    const logoUrl = entry.logoUrl || null;
    const rosterNames =
      Array.isArray(entry.rosterNames) && entry.rosterNames.length > 0
        ? entry.rosterNames.slice(0, 5)
        : [
            `${shortName} Forward`,
            `${shortName} Midfielder`,
            `${shortName} Winger`,
            `${shortName} Defender`,
            `${shortName} Keeper`,
          ];

    const isTrialOpen = trialIndices.has(idx);
    const trialThreshold = isTrialOpen
      ? trialThresholds[Math.min(trialCounter++, trialThresholds.length - 1)]
      : clamp(reputation - 14, 46, 74);

    const repScale = 0.65 + (reputation - 55) / 40;
    const youthAllowance = Math.max(
      250,
      Math.round((preset.youthWageBase * repScale) / 50) * 50
    );
    const seniorAllowance = Math.max(
      2500,
      Math.round((preset.seniorWageBase * repScale) / 500) * 500
    );

    youthClubs.push({
      id: youthId,
      parent_club_id: seniorId,
      league_id: youthLeagueId,
      name: `${entry.name} Academy`,
      short_name: shortName,
      primary_color: color,
      logo_url: logoUrl,
      reputation: clamp(reputation - 4, 52, 92),
      youth_rating: youthRating,
      tactic_style: tactic.style,
      tactic_label: tactic.label,
      trial_open: isTrialOpen,
      trial_threshold: trialThreshold,
      weekly_allowance: youthAllowance,
      facilities_bonus: facilitiesBonus,
      roster_names: rosterNames,
      description: `อะคาเดมี่เยาวชนของ ${entry.name} (${tactic.label}) ระดับศูนย์ฝึก ${youthRating}/99`,
    });

    seniorClubs.push({
      id: seniorId,
      parent_club_id: null,
      league_id: seniorLeagueId,
      name: entry.name,
      short_name: shortName,
      primary_color: color,
      logo_url: logoUrl,
      reputation,
      youth_rating: youthRating,
      tactic_style: tactic.style,
      tactic_label: tactic.label,
      trial_open: false,
      trial_threshold: clamp(reputation - 8, 55, 86),
      weekly_allowance: seniorAllowance,
      facilities_bonus: facilitiesBonus,
      roster_names: rosterNames,
      description: `สโมสรชุดใหญ่ ${entry.name} เล่นสไตล์${tactic.label} ชื่อเสียงระดับ ${reputation}/99`,
    });
  });

  return {
    youthLeagueId,
    seniorLeagueId,
    clubs: [...youthClubs, ...seniorClubs],
  };
}

/**
 * Mode 1 helper: Converts Kaggle EA FC / Transfermarkt CSV text into a validated PitchPath Data Pack.
 */
export function parseCsvToPack(csvText, options = {}) {
  const {
    country = 'ENG',
    leagueFilter = null,
    limit = 10,
    packName = null,
  } = options;

  const preset = getCountryPreset(country);
  const rows = parseCsvText(csvText);
  if (rows.length === 0) {
    throw new Error('CSV file contains no readable data rows.');
  }

  const sample = rows[0];
  const clubCol = findHeaderKey(sample, [
    'club_name',
    'club_team_name',
    'current_club_name',
    'club',
    'team_name',
    'team',
  ]);
  const nameCol = findHeaderKey(sample, [
    'short_name',
    'long_name',
    'player_name',
    'full_name',
    'name',
  ]);
  const ovrCol = findHeaderKey(sample, ['overall', 'overall_rating', 'ovr', 'rating']);
  const leagueCol = findHeaderKey(sample, ['league_name', 'league', 'competition_name']);
  const logoCol = findHeaderKey(sample, ['club_logo_url', 'logo_url', 'club_flag_url']);

  if (!clubCol) {
    throw new Error(
      'Could not detect a club column in CSV (expected club_name, club, or team_name).'
    );
  }

  const filterLower = leagueFilter ? String(leagueFilter).trim().toLowerCase() : null;
  const clubMap = new Map();
  const firstNames = new Set();
  const lastNames = new Set();

  for (const row of rows) {
    if (filterLower && leagueCol) {
      const rowLeague = String(row[leagueCol] || '').toLowerCase();
      if (!rowLeague.includes(filterLower)) continue;
    }

    const clubName = String(row[clubCol] || '').trim();
    if (
      !clubName ||
      /^free agent$/i.test(clubName) ||
      /^without club$/i.test(clubName) ||
      clubName === '-'
    ) {
      continue;
    }

    const playerName = nameCol ? String(row[nameCol] || '').trim() : '';
    const parsedOvr = ovrCol ? Number.parseFloat(row[ovrCol]) : NaN;
    const ovr = Number.isFinite(parsedOvr) ? parsedOvr : 74;
    const logoUrl = logoCol ? String(row[logoCol] || '').trim() || null : null;

    if (!clubMap.has(clubName)) {
      clubMap.set(clubName, { name: clubName, players: [], logoUrl });
    }
    const bucket = clubMap.get(clubName);
    if (!bucket.logoUrl && logoUrl) bucket.logoUrl = logoUrl;
    bucket.players.push({ name: playerName || `${clubName} Player`, ovr });

    if (playerName) {
      const parts = playerName.split(/\s+/).filter(Boolean);
      if (parts.length >= 2) {
        firstNames.add(parts[0]);
        lastNames.add(parts[parts.length - 1]);
      }
    }
  }

  const rankedClubs = Array.from(clubMap.values())
    .map((bucket) => {
      const sortedPlayers = bucket.players.sort((a, b) => b.ovr - a.ovr);
      const top11 = sortedPlayers.slice(0, 11);
      const avgOvr =
        top11.reduce((sum, p) => sum + p.ovr, 0) / Math.max(1, top11.length);
      return {
        name: bucket.name,
        avgOvr,
        reputation: clamp(Math.round(avgOvr + 4), 56, 95),
        youthRating: clamp(Math.round(avgOvr + 3), 62, 95),
        logoUrl: bucket.logoUrl,
        rosterNames: sortedPlayers.slice(0, 5).map((p) => p.name),
      };
    })
    .sort((a, b) => b.avgOvr - a.avgOvr)
    .slice(0, Math.max(6, Number(limit) || 10));

  if (rankedClubs.length < 6) {
    throw new Error(
      `Found only ${rankedClubs.length} clubs after filtering (PitchPath requires at least 6 clubs per league).`
    );
  }

  const { youthLeagueId, seniorLeagueId, clubs } = buildPairedClubs(rankedClubs, preset);
  const leagueCount = rankedClubs.length;

  const leagues = [
    {
      id: youthLeagueId,
      country_id: preset.id,
      name: leagueFilter ? `${leagueFilter} Youth` : preset.youthLeagueName,
      short_name: preset.youthLeagueShort,
      tier: 1,
      type: 'YOUTH',
      teams_count: leagueCount,
      season_weeks: 30,
      match_weeks: 18,
    },
    {
      id: seniorLeagueId,
      country_id: preset.id,
      name: leagueFilter || preset.seniorLeagueName,
      short_name: preset.seniorLeagueShort,
      tier: 1,
      type: 'SENIOR',
      teams_count: leagueCount,
      season_weeks: 30,
      match_weeks: 18,
    },
  ];

  const namePools =
    firstNames.size >= 4 && lastNames.size >= 4
      ? {
          [preset.id]: {
            first: Array.from(firstNames).slice(0, 30),
            last: Array.from(lastNames).slice(0, 30),
          },
        }
      : undefined;

  return {
    meta: {
      id: `csv-${preset.id.toLowerCase()}-${Date.now()}`,
      name: packName || `${leagueFilter || preset.seniorLeagueName} (CSV Import)`,
      version: '1.0',
      source: 'CSV_IMPORT',
      description: `นำเข้าจากไฟล์ CSV (${leagueCount} สโมสรชุดใหญ่ + ${leagueCount} อะคาเดมี่เยาวชน)`,
      created_at: new Date().toISOString(),
    },
    countries: [
      {
        id: preset.id,
        name: preset.name,
        english_name: preset.english_name,
        confederation_id: preset.confederation_id,
        tax_rate: preset.tax_rate,
        currency: preset.currency,
        currency_symbol: preset.currency_symbol,
        playable: true,
      },
    ],
    leagues,
    clubs,
    ...(namePools ? { namePools } : {}),
  };
}

/**
 * Mode 2 helper: Maps API-Football v3 `/teams` response into a validated PitchPath Data Pack.
 */
export function mapApiFootballTeamsToPack(apiPayload, options = {}) {
  const {
    country = 'ENG',
    leagueId = 39,
    season = 2024,
    tier = 1,
    limit = 20,
    leagueName = null,
    leagueShort = null,
    packName = null,
  } = options;

  const preset = getCountryPreset(country);
  const safeTier = Math.max(1, Number(tier) || 1);
  const rawList = Array.isArray(apiPayload)
    ? apiPayload
    : Array.isArray(apiPayload?.response)
      ? apiPayload.response
      : [];

  if (rawList.length < 6) {
    throw new Error(
      `API-Football payload returned only ${rawList.length} teams (PitchPath requires at least 6 clubs).`
    );
  }

  const sliced = rawList.slice(0, Math.max(6, Number(limit) || 20));
  const tierRepPenalty = (safeTier - 1) * 10;
  const tierWageScale = safeTier === 1 ? 1 : safeTier === 2 ? 0.45 : safeTier === 3 ? 0.22 : 0.14;

  const clubEntries = sliced.map((entry, idx) => {
    const team = entry?.team || entry;
    const name = String(team?.name || `Club ${idx + 1}`).trim();
    const shortName = team?.code ? String(team.code).toUpperCase().slice(0, 3) : null;
    const logoUrl = typeof team?.logo === 'string' && team.logo.trim() ? team.logo.trim() : null;
    const reputation = clamp(90 - tierRepPenalty - Math.round(idx * 1.2), 45, 92);
    const youthRating = clamp(91 - tierRepPenalty - Math.round(idx * 1.1), 50, 94);

    return {
      name,
      shortName,
      logoUrl,
      reputation,
      youthRating,
    };
  });

  const leagueCount = clubEntries.length;
  const seniorLeagueId = `${preset.id}_SENIOR_${safeTier}`;
  const parentLeagueId = safeTier > 1 ? `${preset.id}_SENIOR_${safeTier - 1}` : null;
  const childLeagueId = `${preset.id}_SENIOR_${safeTier + 1}`;
  const resolvedSeniorName =
    leagueName ||
    (safeTier === 1 ? preset.seniorLeagueName : `${preset.name} Division ${safeTier}`);
  const resolvedShort =
    leagueShort || (safeTier === 1 ? preset.seniorLeagueShort : `${preset.id}${safeTier}`);

  let leagues = [];
  let clubs = [];

  if (safeTier === 1) {
    const paired = buildPairedClubs(clubEntries, preset);
    clubs = paired.clubs;
    leagues = [
      {
        id: paired.youthLeagueId,
        country_id: preset.id,
        name: preset.youthLeagueName,
        short_name: preset.youthLeagueShort,
        tier: 1,
        type: 'YOUTH',
        teams_count: leagueCount,
        season_weeks: 30,
        match_weeks: Math.min(30, (leagueCount - 1) * 2),
      },
      {
        id: seniorLeagueId,
        country_id: preset.id,
        name: resolvedSeniorName,
        short_name: resolvedShort,
        tier: 1,
        type: 'SENIOR',
        parent_league_id: null,
        child_league_id: childLeagueId,
        promotion_slots: 0,
        relegation_slots: 2,
        teams_count: leagueCount,
        season_weeks: 30,
        match_weeks: Math.min(30, (leagueCount - 1) * 2),
      },
    ];
  } else {
    // Tier 2/3/4 Senior Division clubs (no duplicate youth league needed!)
    clubs = clubEntries.map((entry, idx) => {
      const tactic = TACTIC_PROFILES[idx % TACTIC_PROFILES.length];
      const num = String(idx + 1).padStart(2, '0');
      const wage = Math.max(
        100,
        Math.round((preset.seniorWageBase * tierWageScale * (1.15 - idx * 0.02)) / 10) * 10
      );
      return {
        id: `SNR_${preset.id}${safeTier}_${num}`,
        league_id: seniorLeagueId,
        name: entry.name,
        short_name: entry.shortName || entry.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || `T${num}`,
        primary_color: FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        logo_url: entry.logoUrl || null,
        reputation: entry.reputation,
        youth_rating: entry.youthRating,
        tactic_style: tactic.style,
        tactic_label: tactic.label,
        weekly_allowance: wage,
        facilities_bonus: Number((0.95 + (entry.youthRating - 50) * 0.007).toFixed(2)),
        roster_names: [],
        description: `${entry.name} (Division ${safeTier} • ${tactic.label})`,
      };
    });

    leagues = [
      {
        id: seniorLeagueId,
        country_id: preset.id,
        name: resolvedSeniorName,
        short_name: resolvedShort,
        tier: safeTier,
        type: 'SENIOR',
        parent_league_id: parentLeagueId,
        child_league_id: null,
        promotion_slots: 2,
        relegation_slots: 0,
        teams_count: leagueCount,
        season_weeks: 30,
        match_weeks: Math.min(30, (leagueCount - 1) * 2),
      },
    ];
  }

  return {
    meta: {
      id: `apifootball-${preset.id.toLowerCase()}-t${safeTier}-${leagueId}-${season}`,
      name: packName || `${resolvedSeniorName} ${season} (API-Football)`,
      version: '2.0',
      source: 'API_FOOTBALL_V3',
      league_id: Number(leagueId),
      tier: safeTier,
      season: Number(season),
      description: `ซิงก์ทีมและโลโก้จริงจาก API-Football v3 (League #${leagueId}, Tier ${safeTier}, Season ${season})`,
      created_at: new Date().toISOString(),
    },
    countries: [
      {
        id: preset.id,
        name: preset.name,
        english_name: preset.english_name,
        confederation_id: preset.confederation_id,
        tax_rate: preset.tax_rate,
        currency: preset.currency,
        currency_symbol: preset.currency_symbol,
        flag: preset.flag || '🌍',
        playable: true,
      },
    ],
    leagues,
    clubs,
  };
}

/**
 * Merges multiple PitchPath Data Packs into one unified Multi-Region / Multi-Division pack!
 */
export function mergePacks(packs, packName = null) {
  const countryMap = new Map();
  const leagueMap = new Map();
  const clubMap = new Map();
  const namePools = {};

  for (const p of packs) {
    if (!p || typeof p !== 'object') continue;
    for (const c of p.countries || []) {
      countryMap.set(c.id, { ...(countryMap.get(c.id) || {}), ...c });
    }
    for (const l of p.leagues || []) {
      leagueMap.set(l.id, { ...(leagueMap.get(l.id) || {}), ...l });
    }
    for (const cl of p.clubs || []) {
      clubMap.set(cl.id, cl);
    }
    if (p.namePools && typeof p.namePools === 'object') {
      Object.assign(namePools, p.namePools);
    }
  }

  // Auto-link parent_league_id <-> child_league_id & promotion/relegation slots across tiers!
  const allLeagues = Array.from(leagueMap.values());
  const leagueById = new Map(allLeagues.map((l) => [l.id, l]));
  for (const lg of allLeagues) {
    if (lg.type !== 'SENIOR') continue;
    const tier = lg.tier || 1;
    const upperId = `${lg.country_id}_SENIOR_${tier - 1}`;
    const lowerId = `${lg.country_id}_SENIOR_${tier + 1}`;
    lg.parent_league_id = leagueById.has(upperId) ? upperId : null;
    lg.child_league_id = leagueById.has(lowerId) ? lowerId : null;
    lg.promotion_slots = lg.parent_league_id ? 2 : 0;
    lg.relegation_slots = lg.child_league_id ? 2 : 0;
  }

  return {
    meta: {
      id: `merged-world-pack-${Date.now()}`,
      name: packName || `PitchPath Global Multi-Division Pack (${countryMap.size} Countries, ${allLeagues.length} Leagues)`,
      version: '3.0',
      source: 'MERGED_WORLD_PACK',
      description: `รวมชุดข้อมูล ${packs.length} แพ็ก (${countryMap.size} ประเทศ, ${allLeagues.length} ลีก, ${clubMap.size} สโมสร)`,
      created_at: new Date().toISOString(),
    },
    countries: Array.from(countryMap.values()),
    leagues: allLeagues,
    clubs: Array.from(clubMap.values()),
    ...(Object.keys(namePools).length > 0 ? { namePools } : {}),
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token === '--api-football') {
      args.apiFootball = true;
    } else if (token === '--batch-world') {
      args.batchWorld = true;
    } else if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i += 1;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

function printHelp() {
  console.log(`
PitchPath Global Multi-Division Data Pack Importer CLI (v3.0)
รองรับการดึงข้อมูลครบทั้ง 6 ภูมิภาค & หลาย Division (Tier 1–4) พร้อมผสานไฟล์แพ็ก!

USAGE:

  Mode 1 — Batch Sync Multi-Division Leagues from API-Football v3:
    API_FOOTBALL_KEY=xxxx node scripts/importFootballPack.mjs --batch-world --region <ALL|UEFA|AFC|CONMEBOL|CONCACAF|CAF|OFC> --season 2024 --out world-pack.json

  Mode 2 — Merge Multiple JSON Packs into 1 World Pack (Offline):
    node scripts/importFootballPack.mjs --merge file1.json,file2.json --out merged-world-pack.json

  Mode 3 — Single League + Custom Division Tier from API-Football v3:
    API_FOOTBALL_KEY=xxxx node scripts/importFootballPack.mjs --api-football --league-id 40 --tier 2 --limit 24 --season 2024 --country ENG --out eng-tier2-pack.json

  Mode 4 — Import from Kaggle EA FC / Transfermarkt CSV:
    node scripts/importFootballPack.mjs --csv players.csv --country ENG --league "Premier League" --out epl-pack.json
`);
}

async function fetchApiFootballTeams(apiKey, leagueId, season) {
  const url = `https://v3.football.api-sports.io/teams?league=${encodeURIComponent(leagueId)}&season=${encodeURIComponent(season)}`;
  const response = await fetch(url, {
    headers: { 'x-apisports-key': apiKey },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }
  const payload = await response.json();
  if (payload?.errors && Object.keys(payload.errors).length > 0) {
    throw new Error(JSON.stringify(payload.errors));
  }
  return payload;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));

  if (args.help || (!args.csv && !args.apiFootball && !args.batchWorld && !args.merge)) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  const country = String(args.country || 'ENG').toUpperCase();
  const tier = Number(args.tier || 1);
  const limit = Number(args.limit || 20);
  const outPath = path.resolve(process.cwd(), args.out || `pitchpath-${country.toLowerCase()}-pack.json`);

  let pack = null;

  if (args.merge) {
    const filePaths = String(args.merge)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const loadedPacks = filePaths.map((fp) => {
      const full = path.resolve(process.cwd(), fp);
      if (!fs.existsSync(full)) {
        throw new Error(`ไม่พบไฟล์แพ็กที่ระบุ: ${full}`);
      }
      return JSON.parse(fs.readFileSync(full, 'utf8'));
    });
    pack = mergePacks(loadedPacks, args.name || null);
  } else if (args.batchWorld) {
    const apiKey = process.env.API_FOOTBALL_KEY;
    if (!apiKey) {
      console.error('❌ กรุณาตั้งค่า API_FOOTBALL_KEY ก่อนรัน --batch-world');
      process.exit(1);
    }
    const regionFilter = String(args.region || 'ALL').toUpperCase();
    const season = Number(args.season || 2024);
    const targets =
      regionFilter === 'ALL'
        ? WORLD_BATCH_CATALOG
        : WORLD_BATCH_CATALOG.filter((item) => item.region === regionFilter);

    if (targets.length === 0) {
      console.error(`❌ ไม่พบภูมิภาค "${regionFilter}" (รองรับ: ALL, UEFA, AFC, CONMEBOL, CONCACAF, CAF, OFC)`);
      process.exit(1);
    }

    console.log(`🌍 กำลังซิงก์ ${targets.length} ลีก (${regionFilter}, Season ${season}) จาก API-Football v3...`);
    const subPacks = [];
    for (const item of targets) {
      try {
        console.log(`  ↳ [${item.region}/${item.country} Tier ${item.tier}] ${item.name} (#${item.leagueId})...`);
        const payload = await fetchApiFootballTeams(apiKey, item.leagueId, season);
        const sub = mapApiFootballTeamsToPack(payload, {
          country: item.country,
          leagueId: item.leagueId,
          season,
          tier: item.tier,
          limit: item.limit,
          leagueName: item.name,
          leagueShort: item.short,
        });
        subPacks.push(sub);
      } catch (err) {
        console.warn(`  ⚠️ ข้าม ${item.name}: ${err.message}`);
      }
    }
    if (subPacks.length === 0) {
      console.error('❌ ไม่สามารถดึงข้อมูลลีกใดๆ ได้');
      process.exit(1);
    }
    pack = mergePacks(subPacks, args.name || `Global ${regionFilter} Multi-Division Pack ${season}`);
  } else if (args.csv) {
    const csvPath = path.resolve(process.cwd(), args.csv);
    if (!fs.existsSync(csvPath)) {
      console.error(`❌ ไม่พบไฟล์ CSV ที่ระบุ: ${csvPath}`);
      process.exit(1);
    }
    const csvText = fs.readFileSync(csvPath, 'utf8');
    pack = parseCsvToPack(csvText, {
      country,
      leagueFilter: args.league || null,
      limit,
      packName: args.name || null,
    });
  } else if (args.apiFootball) {
    const apiKey = process.env.API_FOOTBALL_KEY;
    if (!apiKey) {
      console.error('❌ ไม่พบตัวแปรสภาพแวดล้อม API_FOOTBALL_KEY');
      process.exit(1);
    }

    const leagueId = args['league-id'] || 39;
    const season = args.season || 2024;
    console.log(`🌐 กำลังดึงข้อมูลทีมจาก API-Football v3 (League #${leagueId}, Tier ${tier}, Season ${season})...`);
    const payload = await fetchApiFootballTeams(apiKey, leagueId, season);

    pack = mapApiFootballTeamsToPack(payload, {
      country,
      leagueId,
      season,
      tier,
      limit,
      packName: args.name || null,
    });
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');

  console.log(`✅ สร้าง PitchPath Data Pack สำเร็จ: ${outPath}`);
  console.log(
    `   Pack: ${pack.meta.name} | Countries: ${pack.countries.length} | Leagues: ${pack.leagues.length} | Clubs: ${pack.clubs.length}`
  );
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((err) => {
    console.error('❌ Import failed:', err.message);
    process.exit(1);
  });
}
