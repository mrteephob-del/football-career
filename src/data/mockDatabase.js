/**
 * Global-Ready Database for Hyper-Realistic Football Career Simulator.
 * Combines built-in European Pro Packs (ENG/ESP/GER/ITA) + Thailand (THA)
 * and dynamically resolves active leagues/clubs via modular databaseLoader.js.
 */

import { DEFAULT_DATABASE, getActiveDatabase } from './databaseLoader.js';
import { CURRENCY_SCALES as EUROPE_CURRENCY_SCALES, NAME_POOLS_BY_COUNTRY } from './packs/europePacks.js';
import { EXTRA_CURRENCY_SCALES, GLOBAL_CONFEDERATIONS } from './packs/worldPyramidPack.js';

export const CURRENCY_SCALES = {
  ...EUROPE_CURRENCY_SCALES,
  ...EXTRA_CURRENCY_SCALES,
};

export { NAME_POOLS_BY_COUNTRY, GLOBAL_CONFEDERATIONS };

export const NATIONALITIES = [
  { id: 'THA', name: 'ไทย', english: 'Thailand', flag: '🇹🇭', confederation: 'AFC', strength: 64 },
  { id: 'ENG', name: 'อังกฤษ', english: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', confederation: 'UEFA', strength: 88 },
  { id: 'ESP', name: 'สเปน', english: 'Spain', flag: '🇪🇸', confederation: 'UEFA', strength: 89 },
  { id: 'GER', name: 'เยอรมนี', english: 'Germany', flag: '🇩🇪', confederation: 'UEFA', strength: 87 },
  { id: 'ITA', name: 'อิตาลี', english: 'Italy', flag: '🇮🇹', confederation: 'UEFA', strength: 85 },
  { id: 'FRA', name: 'ฝรั่งเศส', english: 'France', flag: '🇫🇷', confederation: 'UEFA', strength: 90 },
  { id: 'BRA', name: 'บราซิล', english: 'Brazil', flag: '🇧🇷', confederation: 'CONMEBOL', strength: 89 },
  { id: 'ARG', name: 'อาร์เจนตินา', english: 'Argentina', flag: '🇦🇷', confederation: 'CONMEBOL', strength: 90 },
  { id: 'POR', name: 'โปรตุเกส', english: 'Portugal', flag: '🇵🇹', confederation: 'UEFA', strength: 86 },
  { id: 'JPN', name: 'ญี่ปุ่น', english: 'Japan', flag: '🇯🇵', confederation: 'AFC', strength: 78 },
  { id: 'KOR', name: 'เกาหลีใต้', english: 'South Korea', flag: '🇰🇷', confederation: 'AFC', strength: 77 },
  { id: 'NED', name: 'เนเธอร์แลนด์', english: 'Netherlands', flag: '🇳🇱', confederation: 'UEFA', strength: 85 },
  { id: 'BEL', name: 'เบลเยียม', english: 'Belgium', flag: '🇧🇪', confederation: 'UEFA', strength: 83 },
  { id: 'CRO', name: 'โครเอเชีย', english: 'Croatia', flag: '🇭🇷', confederation: 'UEFA', strength: 82 },
  { id: 'USA', name: 'สหรัฐอเมริกา', english: 'USA', flag: '🇺🇸', confederation: 'CONCACAF', strength: 76 },
  { id: 'URU', name: 'อุรุกวัย', english: 'Uruguay', flag: '🇺🇾', confederation: 'CONMEBOL', strength: 82 },
];

export const EXTRA_NAME_POOLS = {
  FRA: {
    first: ['Kylian', 'Antoine', 'Eduardo', 'Aurelien', 'Bradley', 'Warren', 'Theo', 'Lucas', 'Hugo', 'Matteo'],
    last: ['Mbappe', 'Griezmann', 'Camavinga', 'Tchouameni', 'Barcola', 'Zaire-Emery', 'Hernandez', 'Saliba', 'Kounde', 'Moreau'],
  },
  BRA: {
    first: ['Vinicius', 'Rodrygo', 'Endrick', 'Bruno', 'Gabriel', 'Lucas', 'Raphinha', 'Matheus', 'Pedro', 'Caio'],
    last: ['Junior', 'Silva', 'Santos', 'Guimaraes', 'Martinelli', 'Paqueta', 'Oliveira', 'Cunha', 'Costa', 'Almeida'],
  },
  ARG: {
    first: ['Julian', 'Enzo', 'Alexis', 'Lautaro', 'Alejandro', 'Thiago', 'Franco', 'Nahuel', 'Rodrigo', 'Mateo'],
    last: ['Alvarez', 'Fernandez', 'Mac Allister', 'Martinez', 'Garnacho', 'Almada', 'Mastantuono', 'Molina', 'De Paul', 'Romero'],
  },
  POR: {
    first: ['Rafael', 'Bruno', 'Joao', 'Pedro', 'Vitinha', 'Ruben', 'Diogo', 'Goncalo', 'Nuno', 'Francisco'],
    last: ['Leao', 'Fernandes', 'Neves', 'Neto', 'Ferreira', 'Dias', 'Jota', 'Ramos', 'Mendes', 'Conceicao'],
  },
  JPN: {
    first: ['Takefusa', 'Kaoru', 'Takumi', 'Wataru', 'Daichi', 'Ritsu', 'Ayase', 'Ao', 'Keito', 'Hiroki'],
    last: ['Kubo', 'Mitoma', 'Minamino', 'Endo', 'Kamada', 'Doan', 'Ueda', 'Tanaka', 'Nakamura', 'Ito'],
  },
  KOR: {
    first: ['Heung-Min', 'Kang-In', 'Min-Jae', 'Hee-Chan', 'Jae-Sung', 'In-Beom', 'Gue-Sung', 'Seung-Ho', 'Ji-Sung', 'Hyun-Gyu'],
    last: ['Son', 'Lee', 'Kim', 'Hwang', 'Park', 'Cho', 'Paik', 'Jung', 'Bae', 'Oh'],
  },
  NED: {
    first: ['Cody', 'Xavi', 'Frenkie', 'Tijjani', 'Denzel', 'Virgil', 'Jurrien', 'Micky', 'Ryan', 'Brian'],
    last: ['Gakpo', 'Simons', 'de Jong', 'Reijnders', 'Dumfries', 'van Dijk', 'Timber', 'van de Ven', 'Gravenberch', 'Brobbey'],
  },
  BEL: {
    first: ['Jeremy', 'Kevin', 'Romelu', 'Amadou', 'Youri', 'Charles', 'Lois', 'Johan', 'Arthur', 'Leandro'],
    last: ['Doku', 'De Bruyne', 'Lukaku', 'Onana', 'Tielemans', 'De Ketelaere', 'Openda', 'Bakayoko', 'Theate', 'Trossard'],
  },
  CRO: {
    first: ['Luka', 'Josko', 'Mateo', 'Lovro', 'Martin', 'Luka', 'Petar', 'Andrej', 'Borna', 'Dominik'],
    last: ['Modric', 'Gvardiol', 'Kovacic', 'Majer', 'Baturina', 'Sucic', 'Musa', 'Kramaric', 'Sosa', 'Livakovic'],
  },
  USA: {
    first: ['Christian', 'Weston', 'Gio', 'Folarin', 'Tyler', 'Yunus', 'Antonee', 'Chris', 'Ricardo', 'Malik'],
    last: ['Pulisic', 'McKennie', 'Reyna', 'Balogun', 'Adams', 'Musah', 'Robinson', 'Richards', 'Pepi', 'Tillman'],
  },
  URU: {
    first: ['Federico', 'Darwin', 'Ronald', 'Manuel', 'Rodrigo', 'Facundo', 'Maximiliano', 'Jose', 'Nahitan', 'Nicolas'],
    last: ['Valverde', 'Nunez', 'Araujo', 'Ugarte', 'Bentancur', 'Pellistri', 'Araujo', 'Gimenez', 'Nandez', 'De la Cruz'],
  },
};

export const REGION_LABELS = {
  ENG: 'ยุโรป — อังกฤษ (UEFA)',
  ESP: 'ยุโรป — สเปน (UEFA)',
  GER: 'ยุโรป — เยอรมนี (UEFA)',
  ITA: 'ยุโรป — อิตาลี (UEFA)',
  FRA: 'ยุโรป — ฝรั่งเศส (UEFA)',
  THA: 'เอเชีย — ประเทศไทย (AFC)',
  JPN: 'เอเชีย — ญี่ปุ่น (AFC)',
  KOR: 'เอเชีย — เกาหลีใต้ (AFC)',
  KSA: 'เอเชีย — ซาอุดีอาระเบีย (AFC)',
  BRA: 'อเมริกาใต้ — บราซิล (CONMEBOL)',
  ARG: 'อเมริกาใต้ — อาร์เจนตินา (CONMEBOL)',
  USA: 'อเมริกาเหนือ — สหรัฐอเมริกา (CONCACAF)',
  MEX: 'อเมริกาเหนือ — เม็กซิโก (CONCACAF)',
  EGY: 'แอฟริกา — อียิปต์ (CAF)',
  MAR: 'แอฟริกา — โมร็อกโก (CAF)',
  NZL: 'โอเชียเนีย — นิวซีแลนด์ (OFC)',
};

export const CONFEDERATIONS = GLOBAL_CONFEDERATIONS;

// Default built-in arrays preserved for 100% backward compatibility
export const COUNTRIES = DEFAULT_DATABASE.countries;
export const LEAGUES = DEFAULT_DATABASE.leagues;
export const CLUBS = DEFAULT_DATABASE.clubs;

export const POSITIONS = [
  {
    id: 'ST',
    name: 'กองหน้าตัวเป้า',
    english: 'Striker',
    group: 'ATT',
    keyStats: ['shooting', 'pace', 'physical', 'composure'],
    description: 'จบสกอร์เฉียบคม หาช่องในกรอบเขตโทษ และทำประตูตัดสินเกม',
  },
  {
    id: 'CF',
    name: 'หน้าต่ำ',
    english: 'Center Forward',
    group: 'ATT',
    keyStats: ['shooting', 'dribbling', 'passing', 'composure'],
    description: 'เชื่อมเกมรุกหน้ากรอบเขตโทษ จ่ายบอลและสอดเข้าทำประตู',
  },
  {
    id: 'LF',
    name: 'กองหน้าฝั่งซ้าย',
    english: 'Left Forward',
    group: 'ATT',
    keyStats: ['shooting', 'pace', 'dribbling', 'composure'],
    description: 'กองหน้ากึ่งปีกฝั่งซ้าย ตัดเข้าในจบสกอร์และสอดยิงเฉียบคม',
  },
  {
    id: 'RF',
    name: 'กองหน้าฝั่งขวา',
    english: 'Right Forward',
    group: 'ATT',
    keyStats: ['shooting', 'pace', 'dribbling', 'composure'],
    description: 'กองหน้ากึ่งปีกฝั่งขวา ทะลุช่องและจบสกอร์ได้ทั้งสองเท้า',
  },
  {
    id: 'LW',
    name: 'ปีกซ้าย',
    english: 'Left Winger',
    group: 'ATT',
    keyStats: ['pace', 'dribbling', 'shooting', 'passing'],
    description: 'สปีดจัดจ้าน ลากเลื้อยกินตัว และตัดเข้าในยิงหรือเปิดบอล',
  },
  {
    id: 'RW',
    name: 'ปีกขวา',
    english: 'Right Winger',
    group: 'ATT',
    keyStats: ['pace', 'dribbling', 'passing', 'shooting'],
    description: 'สร้างเกมรุกริมเส้น ครอสบอลแม่นยำ และปั่นป่วนแนวรับฝั่งซ้าย',
  },
  {
    id: 'CAM',
    name: 'กลางรุก',
    english: 'Attacking Midfielder',
    group: 'MID',
    keyStats: ['passing', 'dribbling', 'composure', 'shooting'],
    description: 'เพลย์เมกเกอร์หมายเลข 10 ปั้นเกมจ่ายคิลเลอร์พาสและยิงแถวสอง',
  },
  {
    id: 'LM',
    name: 'กองกลางฝั่งซ้าย',
    english: 'Left Midfielder',
    group: 'MID',
    keyStats: ['pace', 'passing', 'dribbling', 'physical'],
    description: 'คุมเกมริมเส้นฝั่งซ้าย ช่วยทั้งเกมรุกและไล่บอลเกมรับ',
  },
  {
    id: 'CM',
    name: 'กองกลางตัวกลาง',
    english: 'Central Midfielder',
    group: 'MID',
    keyStats: ['passing', 'dribbling', 'physical', 'composure'],
    description: 'คุมจังหวะเกม เชื่อมรุก-รับ และจ่ายบอลทะลุช่องให้เพื่อน',
  },
  {
    id: 'RM',
    name: 'กองกลางฝั่งขวา',
    english: 'Right Midfielder',
    group: 'MID',
    keyStats: ['pace', 'passing', 'dribbling', 'physical'],
    description: 'ขับเคลื่อนเกมริมเส้นฝั่งขวา เปิดบอลแม่นและวิ่งไม่มีหมด',
  },
  {
    id: 'CDM',
    name: 'กลางรับ',
    english: 'Defensive Midfielder',
    group: 'MID',
    keyStats: ['defending', 'physical', 'passing', 'composure'],
    description: 'ตัวตัดเกมหน้าแผงหลัง อ่านทางบอลและออกบอลเริ่มเกมรุก',
  },
  {
    id: 'LWB',
    name: 'วิงแบ็กซ้าย',
    english: 'Left Wing-Back',
    group: 'DEF',
    keyStats: ['pace', 'physical', 'defending', 'passing'],
    description: 'เติมเกมรุกสุดเส้นฝั่งซ้ายพร้อมถอยลงมาปิดเกมรับได้ทัน',
  },
  {
    id: 'RWB',
    name: 'วิงแบ็กขวา',
    english: 'Right Wing-Back',
    group: 'DEF',
    keyStats: ['pace', 'physical', 'defending', 'passing'],
    description: 'เติมเกมรุกสุดเส้นฝั่งขวา ความอึดสูงและเปิดบอลเข้ากรอบแม่น',
  },
  {
    id: 'LB',
    name: 'แบ็กซ้าย',
    english: 'Left Back',
    group: 'DEF',
    keyStats: ['defending', 'pace', 'physical', 'passing'],
    description: 'คุมเกมรับฝั่งซ้าย หยุดปีกคู่แข่งและช่วยเติมเกมบุกตามจังหวะ',
  },
  {
    id: 'CB',
    name: 'กองหลังตัวกลาง',
    english: 'Center Back',
    group: 'DEF',
    keyStats: ['defending', 'physical', 'composure', 'passing'],
    description: 'ปราการเหล็กคุมเกมรับ อ่านทางบอล สกัดกั้น และลูกกลางอากาศ',
  },
  {
    id: 'RB',
    name: 'แบ็กขวา',
    english: 'Right Back',
    group: 'DEF',
    keyStats: ['defending', 'pace', 'physical', 'passing'],
    description: 'คุมเกมรับฝั่งขวา เข้าสกัดแม่นยำและเติมเกมประสานงานกับปีก',
  },
  {
    id: 'GK',
    name: 'ผู้รักษาประตู',
    english: 'Goalkeeper',
    group: 'GK',
    keyStats: ['defending', 'composure', 'physical', 'passing'],
    description: 'ปราการด่านสุดท้าย ปฏิกิริยาไว เซฟลูกยิงสำคัญ และเปิดบอลเริ่มเกม',
  },
];

export const FAMILY_BACKGROUNDS = [
  {
    id: 'WEALTHY',
    name: 'ฐานะดี (ครอบครัวมีทุน)',
    short_name: 'ฐานะดี',
    starting_money: 35000,
    stat_modifiers: {
      determination: -6,
      composure: +4,
      passing: +2,
      physical: -2,
    },
    school_grade: 78,
    pros: 'เงินตั้งต้น ฿35,000 จ้างโค้ชส่วนตัวและซื้ออุปกรณ์ซ้อมพิเศษได้ตั้งแต่เริ่มต้น',
    cons: 'ค่า Determination เริ่มต้นต่ำกว่ากลุ่มอื่น เพราะเติบโตมาอย่างสะดวกสบาย',
  },
  {
    id: 'MIDDLE',
    name: 'ฐานะปานกลาง (สมดุล)',
    short_name: 'ปานกลาง',
    starting_money: 12000,
    stat_modifiers: {
      determination: +1,
      composure: +1,
      passing: +1,
      physical: +1,
    },
    school_grade: 72,
    pros: 'สมดุลทุกด้าน ทั้งเงินตั้งต้น ฿12,000 สภาพจิตใจ และการสนับสนุนจากครอบครัว',
    cons: 'ไม่มีโบนัสสุดโต่งด้านใดด้านหนึ่ง ต้องอาศัยความสม่ำเสมอ',
  },
  {
    id: 'HUMBLE',
    name: 'ยากจน / สู้ชีวิต',
    short_name: 'สู้ชีวิต',
    starting_money: 2000,
    stat_modifiers: {
      determination: +10,
      physical: +6,
      pace: +3,
      composure: -2,
    },
    school_grade: 64,
    pros: 'หัวใจนักสู้! โบนัส Determination (+10) และ Physical (+6) พัฒนาพลังเร็วในสนาม',
    cons: 'เงินตั้งต้นเพียง ฿2,000 ต้องพึ่งเบี้ยเลี้ยงสโมสรและวินัยการซ้อมล้วนๆ',
  },
];

export const PREFERRED_FEET = [
  { id: 'RIGHT', label: 'เท้าขวา (Right)' },
  { id: 'LEFT', label: 'เท้าซ้าย (Left)' },
  { id: 'BOTH', label: 'ถนัดสองเท้า (Both)' },
];

export const ATTRIBUTE_META = {
  pace: { label: 'Pace', thai: 'ความเร็ว', category: 'PHYSICAL' },
  shooting: { label: 'Shooting', thai: 'การจบสกอร์', category: 'TECHNICAL' },
  passing: { label: 'Passing', thai: 'การจ่ายบอล', category: 'TECHNICAL' },
  dribbling: { label: 'Dribbling', thai: 'การเลี้ยงบอล', category: 'TECHNICAL' },
  defending: { label: 'Defending', thai: 'เกมรับ / ป้องกัน', category: 'TECHNICAL' },
  physical: { label: 'Physical', thai: 'ความแข็งแกร่ง', category: 'PHYSICAL' },
  determination: { label: 'Determination', thai: 'ความมุ่งมั่น', category: 'MENTAL' },
  composure: { label: 'Composure', thai: 'ความนิ่ง', category: 'MENTAL' },
};

export const SQUAD_ROLE_LABELS = {
  TRIALIST: 'นักเตะคัดตัว (Trialist)',
  U17: 'เยาวชนชุด U17',
  U19: 'เยาวชนชุด U19',
  FIRST_TEAM: 'ชุดใหญ่ (First Team)',
};

export const TRAINING_ACTIVITIES = [
  {
    id: 'TRAIN_FINISHING',
    category: 'TRAINING',
    title: 'ซ้อมจบสกอร์ & ยิงประตู',
    subtitle: 'Finishing & Shooting Drill',
    primaryStats: ['shooting', 'composure'],
    secondaryStats: ['pace'],
    fatigueDelta: 15,
    fitnessDelta: -5,
    moraleDelta: 2,
    trustDelta: 2,
    schoolDelta: -2,
    cost: 0,
    intensity: 'MEDIUM',
  },
  {
    id: 'TRAIN_PACE_PHYSICAL',
    category: 'TRAINING',
    title: 'ซ้อมสปีด & พละกำลัง',
    subtitle: 'Sprint & Conditioning',
    primaryStats: ['pace', 'physical'],
    secondaryStats: ['determination'],
    fatigueDelta: 20,
    fitnessDelta: -8,
    moraleDelta: 1,
    trustDelta: 3,
    schoolDelta: -3,
    cost: 0,
    intensity: 'HIGH',
  },
  {
    id: 'TRAIN_TECHNICAL',
    category: 'TRAINING',
    title: 'ซ้อมเทคนิค จ่ายบอล & เลี้ยงบอล',
    subtitle: 'Rondo & Ball Mastery',
    primaryStats: ['passing', 'dribbling'],
    secondaryStats: ['composure'],
    fatigueDelta: 13,
    fitnessDelta: -4,
    moraleDelta: 3,
    trustDelta: 2,
    schoolDelta: -2,
    cost: 0,
    intensity: 'MEDIUM',
  },
  {
    id: 'TRAIN_DEFENSIVE',
    category: 'TRAINING',
    title: 'ซ้อมแท็คติกเกมรับ & ปฏิกิริยา',
    subtitle: 'Tactical Defending / GK Reflexes',
    primaryStats: ['defending', 'composure'],
    secondaryStats: ['physical'],
    fatigueDelta: 15,
    fitnessDelta: -5,
    moraleDelta: 2,
    trustDelta: 3,
    schoolDelta: -2,
    cost: 0,
    intensity: 'MEDIUM',
  },
  {
    id: 'PRIVATE_COACH',
    category: 'SPECIAL',
    title: 'จ้างโค้ชซ้อมพิเศษส่วนตัว',
    subtitle: '1-on-1 Elite Private Session (฿3,000)',
    primaryStats: ['shooting', 'passing', 'dribbling', 'defending'],
    secondaryStats: ['composure', 'determination'],
    fatigueDelta: 16,
    fitnessDelta: -4,
    moraleDelta: 5,
    trustDelta: 4,
    schoolDelta: -2,
    cost: 3000,
    intensity: 'HIGH',
  },
  {
    id: 'STUDY',
    category: 'LIFE',
    title: 'ทบทวนบทเรียน & ทำการบ้าน',
    subtitle: 'Academic Study (รักษาระดับผลการเรียน ≥ 40)',
    primaryStats: ['composure'],
    secondaryStats: [],
    fatigueDelta: 2,
    fitnessDelta: 2,
    moraleDelta: 1,
    trustDelta: 0,
    schoolDelta: 12,
    cost: 0,
    intensity: 'LOW',
  },
  {
    id: 'REST_RECOVERY',
    category: 'RECOVERY',
    title: 'พักผ่อน & ฟื้นฟูร่างกาย',
    subtitle: 'Ice Bath, Stretching & Full Rest',
    primaryStats: [],
    secondaryStats: [],
    fatigueDelta: -26,
    fitnessDelta: 18,
    moraleDelta: 6,
    trustDelta: 0,
    schoolDelta: 2,
    cost: 0,
    intensity: 'NONE',
  },
];

export const RANDOM_THAI_FIRST_NAMES = NAME_POOLS_BY_COUNTRY.THA.first;
export const RANDOM_THAI_LAST_NAMES = NAME_POOLS_BY_COUNTRY.THA.last;

// ==================== DYNAMIC ACTIVE-PACK ACCESSORS ====================

export function getClubById(clubId, clubLeagueOverrides = null) {
  if (!clubId) return null;
  const db = getActiveDatabase();
  const club = db.clubs.find((c) => c.id === clubId) || null;
  if (!club) return null;
  if (clubLeagueOverrides && clubLeagueOverrides[club.id]) {
    return { ...club, league_id: clubLeagueOverrides[club.id] };
  }
  return club;
}

export function getClubsByLeague(leagueId, clubLeagueOverrides = null) {
  if (!leagueId) return [];
  const db = getActiveDatabase();
  if (!clubLeagueOverrides || Object.keys(clubLeagueOverrides).length === 0) {
    return db.clubs.filter((c) => c.league_id === leagueId);
  }
  return db.clubs
    .map((c) => (clubLeagueOverrides[c.id] ? { ...c, league_id: clubLeagueOverrides[c.id] } : c))
    .filter((c) => c.league_id === leagueId);
}

export function getLeaguesByCountry(countryId) {
  if (!countryId) return [];
  const db = getActiveDatabase();
  return db.leagues
    .filter((l) => l.country_id === countryId)
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'SENIOR' ? -1 : 1;
      return (a.tier || 1) - (b.tier || 1);
    });
}

export function getSeniorLeaguesByCountry(countryId) {
  return getLeaguesByCountry(countryId).filter((l) => l.type === 'SENIOR');
}

export function getWorldPyramidStructure() {
  const db = getActiveDatabase();
  return GLOBAL_CONFEDERATIONS.map((conf) => {
    const countries = db.countries
      .filter((c) => c.confederation_id === conf.id)
      .map((country) => {
        const leagues = db.leagues
          .filter((l) => l.country_id === country.id)
          .sort((a, b) => {
            if (a.type !== b.type) return a.type === 'SENIOR' ? -1 : 1;
            return (a.tier || 1) - (b.tier || 1);
          })
          .map((league) => ({
            ...league,
            clubs: db.clubs.filter((cl) => cl.league_id === league.id),
          }));
        return { ...country, leagues };
      });
    return { ...conf, countries };
  });
}

export function getLeagueById(leagueId) {
  if (!leagueId) return null;
  const db = getActiveDatabase();
  return db.leagues.find((l) => l.id === leagueId) || null;
}

export function getCountryById(countryId) {
  const db = getActiveDatabase();
  if (countryId) {
    const found = db.countries.find((c) => c.id === countryId);
    if (found) return found;
    const fallbackDefault = DEFAULT_DATABASE.countries.find((c) => c.id === countryId);
    if (fallbackDefault) return fallbackDefault;
  }
  return db.countries.find((c) => c.id === 'THA') || db.countries[0];
}

export function getPlayableCountries() {
  const db = getActiveDatabase();
  return db.countries.filter((c) => c.playable !== false);
}

export function getYouthLeagueByCountry(countryId) {
  const db = getActiveDatabase();
  if (countryId) {
    const found = db.leagues.find((l) => l.country_id === countryId && l.type === 'YOUTH');
    if (found) return found;
  }
  return db.leagues.find((l) => l.type === 'YOUTH') || null;
}

export function getSeniorLeagueByCountry(countryId) {
  const db = getActiveDatabase();
  if (countryId) {
    const found = db.leagues.find((l) => l.country_id === countryId && l.type === 'SENIOR');
    if (found) return found;
  }
  return db.leagues.find((l) => l.type === 'SENIOR') || null;
}

export function getNationalityById(nationalityId) {
  return (
    NATIONALITIES.find((n) => n.id === nationalityId) ||
    NATIONALITIES[0]
  );
}

export function getAllSeniorClubs() {
  const db = getActiveDatabase();
  const seniorLeagueIds = new Set(
    db.leagues.filter((l) => l.type === 'SENIOR').map((l) => l.id)
  );
  return db.clubs
    .filter((c) => seniorLeagueIds.has(c.league_id))
    .map((c) => {
      const league = db.leagues.find((l) => l.id === c.league_id);
      const country = db.countries.find((co) => co.id === league?.country_id);
      return {
        ...c,
        league_name: league?.name || '',
        league_short: league?.short_name || '',
        league_tier: league?.tier || 1,
        country_id: country?.id || '',
        country_name: country?.name || '',
        country_flag: country?.flag || '🌍',
        confederation_id: country?.confederation_id || 'UEFA',
      };
    });
}

/**
 * Randomly assigns a playable Region/Country and randomly selects 4–5 Youth Clubs
 * currently open for trials in that region. Guarantees at least 1 accessible club
 * so the player always has a fair entry path alongside elite academies.
 */
export function rollRandomRegionAndTrials(excludeCountryId = null) {
  const db = getActiveDatabase();
  const playable = db.countries.filter((c) => c.playable !== false);
  const candidates =
    playable.length > 1 && excludeCountryId
      ? playable.filter((c) => c.id !== excludeCountryId)
      : playable;

  const chosenCountry =
    candidates[Math.floor(Math.random() * candidates.length)] || playable[0] || db.countries[0];
  const youthLeague =
    db.leagues.find((l) => l.country_id === chosenCountry.id && l.type === 'YOUTH') ||
    db.leagues.find((l) => l.type === 'YOUTH');

  const leagueClubs = youthLeague
    ? db.clubs.filter((c) => c.league_id === youthLeague.id)
    : [];

  // Sort by reputation to guarantee a balanced mix (1 accessible + 3-4 random others)
  const sortedByRep = [...leagueClubs].sort((a, b) => a.reputation - b.reputation);
  const accessiblePool = sortedByRep.slice(0, Math.min(3, sortedByRep.length));
  const guaranteed = accessiblePool[Math.floor(Math.random() * accessiblePool.length)];

  const rest = leagueClubs
    .filter((c) => c.id !== guaranteed?.id)
    .sort(() => Math.random() - 0.5);

  const desiredCount = Math.min(leagueClubs.length, Math.random() < 0.5 ? 4 : 5);
  const picked = [
    ...(guaranteed ? [guaranteed] : []),
    ...rest.slice(0, Math.max(0, desiredCount - (guaranteed ? 1 : 0))),
  ].sort((a, b) => b.reputation - a.reputation);

  return {
    country: chosenCountry,
    countryId: chosenCountry.id,
    regionLabel: REGION_LABELS[chosenCountry.id] || `${chosenCountry.confederation_id} (${chosenCountry.name})`,
    youthLeague,
    youthLeagueId: youthLeague?.id || 'ENG_YOUTH_1',
    trialClubIds: picked.map((c) => c.id),
    trialClubs: picked,
  };
}

export function getTrialClubs(countryId = 'THA', specificClubIds = null) {
  const db = getActiveDatabase();
  if (Array.isArray(specificClubIds) && specificClubIds.length > 0) {
    const matched = specificClubIds
      .map((id) => db.clubs.find((c) => c.id === id))
      .filter(Boolean);
    if (matched.length > 0) return matched;
  }

  const targetLeague =
    db.leagues.find((l) => l.country_id === countryId && l.type === 'YOUTH') ||
    db.leagues.find((l) => l.type === 'YOUTH');

  if (!targetLeague) return [];
  return db.clubs.filter((c) => c.league_id === targetLeague.id && c.trial_open);
}

export function generateRandomName(countryId = 'THA') {
  const db = getActiveDatabase();
  const pool =
    db.namePools?.[countryId] ||
    NAME_POOLS_BY_COUNTRY[countryId] ||
    EXTRA_NAME_POOLS[countryId] ||
    NAME_POOLS_BY_COUNTRY.ENG ||
    NAME_POOLS_BY_COUNTRY.THA;

  const firstList = pool.first?.length ? pool.first : RANDOM_THAI_FIRST_NAMES;
  const lastList = pool.last?.length ? pool.last : RANDOM_THAI_LAST_NAMES;

  const first = firstList[Math.floor(Math.random() * firstList.length)];
  const last = lastList[Math.floor(Math.random() * lastList.length)];
  return `${first} ${last}`;
}

export function generateRandomThaiName() {
  return generateRandomName('THA');
}
