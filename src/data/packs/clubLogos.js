/**
 * Verified API-Football v3 Team IDs -> Real Club Logo URLs (`https://media.api-sports.io/football/teams/<id>.png`).
 * Matched by normalized club name (works for both Senior clubs and their paired Youth academies).
 */

const API_SPORTS_TEAM_IDS = {
  // ==================== ENG PREMIER LEAGUE (20) ====================
  'manchester city': 50,
  'arsenal': 42,
  'liverpool': 40,
  'chelsea': 49,
  'manchester united': 33,
  'tottenham': 47,
  'newcastle': 34,
  'aston villa': 66,
  'brighton': 51,
  'brentford': 55,
  'west ham': 48,
  'fulham': 36,
  'crystal palace': 52,
  'wolverhampton': 39,
  'everton': 45,
  'bournemouth': 35,
  'nottingham forest': 65,
  'leicester city': 46,
  'ipswich town': 57,
  'southampton': 41,

  // ==================== ENG CHAMPIONSHIP & LEAGUE ONE ====================
  'leeds united': 63,
  'burnley': 44,
  'sheffield united': 62,
  'sunderland': 746,
  'middlesbrough': 70,
  'norwich city': 71,
  'west bromwich': 60,
  'coventry city': 1346,
  'watford': 38,
  'bristol city': 56,
  'luton town': 1359,
  'sheffield wednesday': 74,
  'queens park rangers': 72,
  'blackburn rovers': 67,
  'preston north end': 59,
  'stoke city': 75,
  'hull city': 64,
  'swansea city': 76,
  'cardiff city': 43,
  'millwall': 58,
  'derby county': 69,
  'portsmouth': 1355,
  'oxford united': 1338,
  'plymouth argyle': 1357,
  'birmingham city': 54,
  'wrexham': 1837,
  'bolton wanderers': 68,
  'huddersfield': 37,
  'reading': 53,
  'wigan athletic': 61,

  // ==================== ESP LA LIGA (20) ====================
  'real madrid': 541,
  'barcelona': 529,
  'atletico madrid': 530,
  'real sociedad': 548,
  'athletic club bilbao': 531,
  'athletic bilbao': 531,
  'villarreal': 533,
  'real betis': 543,
  'sevilla': 536,
  'valencia': 532,
  'girona': 547,
  'osasuna': 727,
  'celta vigo': 538,
  'mallorca': 798,
  'rayo vallecano': 728,
  'getafe': 546,
  'alaves': 542,
  'las palmas': 534,
  'espanyol': 540,
  'leganes': 537,
  'real valladolid': 720,

  // ==================== GER BUNDESLIGA (18) ====================
  'bayern munich': 157,
  'borussia dortmund': 165,
  'bayer leverkusen': 168,
  'rb leipzig': 173,
  'stuttgart': 172,
  'eintracht frankfurt': 169,
  'freiburg': 160,
  'wolfsburg': 161,
  'monchengladbach': 163,
  'werder bremen': 162,
  'hoffenheim': 167,
  'mainz 05': 164,
  'augsburg': 170,
  'union berlin': 182,
  'heidenheim': 180,
  'bochum': 176,
  'st. pauli': 186,
  'holstein kiel': 191,
  'hamburger sv': 175,
  'schalke 04': 174,
  'hertha bsc': 159,
  'fc koln': 192,

  // ==================== ITA SERIE A (20) ====================
  'inter milan': 505,
  'ac milan': 489,
  'juventus': 496,
  'napoli': 492,
  'as roma': 497,
  'lazio': 487,
  'atalanta': 499,
  'fiorentina': 502,
  'bologna': 500,
  'torino': 503,
  'udinese': 494,
  'genoa': 495,
  'cagliari': 490,
  'empoli': 511,
  'hellas verona': 504,
  'lecce': 867,
  'parma': 523,
  'como 1907': 895,
  'monza': 1579,
  'venezia': 517,
  'sassuolo': 488,
  'sampdoria': 498,
  'palermo': 522,

  // ==================== FRA LIGUE 1 (18) ====================
  'paris saint-germain': 85,
  'paris sg': 85,
  'as monaco': 91,
  'olympique lyonnais': 80,
  'olympique de marseille': 81,
  'olympique marseille': 81,
  'losc lille': 79,
  'stade rennais': 94,
  'ogc nice': 84,
  'rc lens': 116,
  'rc strasbourg': 95,
  'fc nantes': 83,
  'stade brestois': 106,
  'stade de reims': 93,
  'toulouse': 96,
  'montpellier': 82,
  'aj auxerre': 108,
  'saint-etienne': 1063,
  'le havre': 111,
  'angers sco': 77,

  // ==================== GLOBAL TOP CLUBS (BRA, ARG, USA, KSA, JPN, KOR, EGY, MAR) ====================
  'flamengo': 127,
  'palmeiras': 121,
  'sao paulo': 126,
  'botafogo fr': 120,
  'atletico mineiro': 1062,
  'internacional': 119,
  'gremio': 130,
  'corinthians': 131,
  'fluminense': 124,
  'cruzeiro': 135,
  'santos fc': 128,
  'river plate': 435,
  'boca juniors': 451,
  'racing club': 436,
  'independiente': 453,
  'san lorenzo': 460,
  'inter miami': 9568,
  'los angeles fc': 1616,
  'lafc': 1616,
  'la galaxy': 1605,
  'columbus crew': 1613,
  'seattle sounders': 1595,
  'atlanta united': 1608,
  'al-hilal': 2932,
  'al-nassr': 2939,
  'al-ittihad': 2938,
  'al-ahli saudi': 2929,
  'al-shabab': 2934,
  'al-ettifaq': 2931,
  'al-taawoun': 2944,
  'al-qadsiah': 2941,
  'vissel kobe': 289,
  'kawasaki frontale': 294,
  'yokohama f. marinos': 296,
  'urawa red diamonds': 287,
  'kashima antlers': 290,
  'sanfrecce hiroshima': 282,
  'gamba osaka': 293,
  'cerezo osaka': 291,
  'fc tokyo': 292,
  'nagoya grampus': 288,
  'shimizu s-pulse': 295,
  'yokohama fc': 303,
  'ulsan hd': 2767,
  'jeonbuk hyundai': 2762,
  'fc seoul': 2766,
  'pohang steelers': 2764,
  'incheon united': 2761,
  'daegu fc': 2759,
  'suwon samsung': 2765,
  'al ahly': 1577,
  'zamalek': 1040,
  'pyramids': 1578,
  'wydad': 968,
  'raja': 976,
  'as far': 963,
  'rs berkane': 974,
  'club america': 2287,
  'monterrey': 2282,
  'tigres uanl': 2279,
  'cruz azul': 2295,
  'guadalajara': 2278,
  'chivas': 2278,
  'pumas unam': 2286,
  'toluca': 2281,
  'pachuca': 2292,
  'club leon': 2289,
  'atlas': 2283,
  'new york city': 1604,
  'new york red bulls': 1602,
  'philadelphia union': 1599,
  'fc cincinnati': 2242,
  'orlando city': 1598,
  'houston dynamo': 1600,
  'sporting kansas': 1611,
  'portland timbers': 1617,
  'toronto fc': 1601,
  'vancouver whitecaps': 1603,
  'auckland city': 1031,
  'wellington phoenix': 943,
  'บุรีรัมย์': 3510,
  'บางกอก เมโทร': 3508,
  'บีจี ปทุม': 3509,
  'ปทุมธานี กลาส': 3509,
  'ชลบุรี': 3512,
  'ธนบุรี เรดไลออนส์': 3516,
  'คลองเตย ฮาร์เบอร์': 3518,
  'ราชบุรี': 3520,
  'ล้านนา ไทเกอร์ส': 3513,
};

/**
 * Verified API-Football League IDs -> Official League & Competition Logos.
 */
const API_SPORTS_LEAGUE_IDS = {
  // Europe (UEFA)
  ENG_SENIOR_1: 39,
  ENG_YOUTH_1: 39,
  ENG_SENIOR_2: 40,
  ENG_SENIOR_3: 41,
  ESP_SENIOR_1: 140,
  ESP_YOUTH_1: 140,
  ESP_SENIOR_2: 141,
  GER_SENIOR_1: 78,
  GER_YOUTH_1: 78,
  GER_SENIOR_2: 79,
  ITA_SENIOR_1: 135,
  ITA_YOUTH_1: 135,
  ITA_SENIOR_2: 136,
  FRA_SENIOR_1: 61,
  FRA_YOUTH_1: 61,
  FRA_SENIOR_2: 62,

  // Asia (AFC)
  THA_SENIOR_1: 296,
  THA_YOUTH_1: 296,
  THA_SENIOR_2: 297,
  THA_SENIOR_3: 297,
  JPN_SENIOR_1: 98,
  JPN_YOUTH_1: 98,
  JPN_SENIOR_2: 99,
  KOR_SENIOR_1: 292,
  KOR_YOUTH_1: 292,
  KOR_SENIOR_2: 293,
  SAU_SENIOR_1: 307,
  SAU_YOUTH_1: 307,
  SAU_SENIOR_2: 308,

  // South America (CONMEBOL)
  BRA_SENIOR_1: 71,
  BRA_YOUTH_1: 71,
  BRA_SENIOR_2: 72,
  ARG_SENIOR_1: 128,
  ARG_YOUTH_1: 128,
  ARG_SENIOR_2: 129,

  // North America (CONCACAF)
  MEX_SENIOR_1: 262,
  MEX_YOUTH_1: 262,
  MEX_SENIOR_2: 263,
  USA_SENIOR_1: 253,
  USA_YOUTH_1: 253,
  USA_SENIOR_2: 255,

  // Africa (CAF)
  EGY_SENIOR_1: 233,
  EGY_YOUTH_1: 233,
  EGY_SENIOR_2: 233,
  MAR_SENIOR_1: 200,
  MAR_YOUTH_1: 200,
  MAR_SENIOR_2: 201,

  // Oceania (OFC)
  NZL_SENIOR_1: 363,
  NZL_YOUTH_1: 363,
  NZL_SENIOR_2: 363,
};

const CONTINENTAL_CUP_LEAGUE_IDS = {
  UEFA: 2, // UEFA Champions League
  AFC: 17, // AFC Champions League Elite
  CONMEBOL: 13, // Copa Libertadores
  CONCACAF: 16, // CONCACAF Champions Cup
  CAF: 12, // CAF Champions League
  OFC: 27, // OFC Champions League
};

const NATIONAL_TEAM_IDS = {
  THA: 1564,
  ENG: 10,
  ESP: 9,
  GER: 25,
  ITA: 768,
  FRA: 2,
  BRA: 6,
  ARG: 26,
  POR: 27,
  JPN: 12,
  KOR: 17,
  NED: 1118,
  BEL: 1,
  CRO: 3,
  USA: 2384,
  URU: 7,
  MEX: 16,
  SAU: 23,
  EGY: 32,
  MAR: 31,
  NZL: 4673,
};

export const FIFA_WORLD_CUP_LOGO_URL = 'https://media.api-sports.io/football/leagues/1.png';

/**
 * Resolves a real CDN logo_url for a club if it matches our verified team catalog.
 */
export function resolveClubLogoUrl(clubName) {
  if (!clubName) return null;
  const lower = String(clubName).toLowerCase();
  for (const [key, teamId] of Object.entries(API_SPORTS_TEAM_IDS)) {
    if (lower.includes(key)) {
      return `https://media.api-sports.io/football/teams/${teamId}.png`;
    }
  }
  return null;
}

/**
 * Resolves an official transparent PNG logo for any of our 50 world leagues.
 */
export function resolveLeagueLogoUrl(leagueId) {
  if (!leagueId) return null;
  const id = API_SPORTS_LEAGUE_IDS[leagueId];
  return id ? `https://media.api-sports.io/football/leagues/${id}.png` : null;
}

/**
 * Resolves an official Continental Club Competition logo (UCL, ACL, Libertadores, etc.).
 */
export function resolveContinentalCupLogoUrl(confederationId) {
  const id = CONTINENTAL_CUP_LEAGUE_IDS[confederationId];
  return id ? `https://media.api-sports.io/football/leagues/${id}.png` : null;
}

/**
 * Resolves an official National Football Association crest for any playable nation.
 */
export function resolveNationalTeamLogoUrl(countryId) {
  const id = NATIONAL_TEAM_IDS[countryId];
  return id ? `https://media.api-sports.io/football/teams/${id}.png` : null;
}
