/**
 * Full Division 1 Expansion Clubs (bringing top-flight leagues to real-world sizes:
 * 20 teams for EPL, La Liga, Serie A, Brasileirao, J1 | 18 teams for Bundesliga, Ligue 1 | 16 teams for Thai League 1).
 */

const TACTICS = [
  { style: 'COUNTER_ATTACK', label: 'รับแน่นแล้วโต้กลับเร็ว' },
  { style: 'HIGH_PRESS', label: 'เพรสซิ่งแดนบนดุดัน' },
  { style: 'WING_PLAY', label: 'เกมริมเส้นความเร็วสูง' },
  { style: 'POSSESSION', label: 'ครองบอลต่อเกมสั้น' },
  { style: 'DIRECT', label: 'บอลไดเร็กต์ดุดัน' },
];

function makeExpansionClubs({ prefix, leagueId, repStart, wageBase, youthBase = 72, teams }) {
  return teams.map(([name, shortName, color], idx) => {
    const num = String(idx + 11).padStart(2, '0');
    const tactic = TACTICS[idx % TACTICS.length];
    const rep = Math.max(58, Math.round(repStart - idx * 1.1));
    const youthRating = Math.max(58, Math.round(youthBase - idx * 0.9));
    const wage = Math.max(200, Math.round((wageBase * (1.05 - idx * 0.03)) / 10) * 10);

    return {
      id: `${prefix}_${num}`,
      league_id: leagueId,
      name,
      short_name: shortName,
      primary_color: color,
      logo_url: null,
      reputation: rep,
      youth_rating: youthRating,
      tactic_style: tactic.style,
      tactic_label: tactic.label,
      weekly_allowance: wage,
      facilities_bonus: Number((1.0 + (youthRating - 55) * 0.007).toFixed(2)),
      roster_names: [],
      description: `${name} — ${tactic.label} (Rep ${rep})`,
    };
  });
}

export const DIVISION_ONE_EXPANSION_CLUBS = [
  // ENG Premier League: +10 -> 20 teams
  ...makeExpansionClubs({
    prefix: 'SNR_ENG',
    leagueId: 'ENG_SENIOR_1',
    repStart: 80,
    wageBase: 9200,
    youthBase: 79,
    teams: [
      ['West Ham United', 'WHU', '#7A263A'],
      ['Fulham FC', 'FUL', '#1E293B'],
      ['Crystal Palace', 'CRY', '#1B458F'],
      ['Wolverhampton Wanderers', 'WOL', '#FDB913'],
      ['Everton FC', 'EVE', '#003399'],
      ['AFC Bournemouth', 'BOU', '#DA291C'],
      ['Nottingham Forest', 'NFO', '#DD0000'],
      ['Leicester City', 'LEI', '#003090'],
      ['Ipswich Town', 'IPS', '#0033A0'],
      ['Southampton FC', 'SOU', '#D71920'],
    ],
  }),

  // ESP La Liga: +10 -> 20 teams
  ...makeExpansionClubs({
    prefix: 'SNR_ESP',
    leagueId: 'ESP_SENIOR_1',
    repStart: 78,
    wageBase: 7600,
    youthBase: 77,
    teams: [
      ['CA Osasuna', 'OSA', '#D91A21'],
      ['RC Celta Vigo', 'CEL', '#8AC3EE'],
      ['RCD Mallorca', 'MLL', '#E20613'],
      ['Rayo Vallecano', 'RAY', '#E53027'],
      ['Getafe CF', 'GET', '#005999'],
      ['Deportivo Alaves', 'ALA', '#004B91'],
      ['UD Las Palmas', 'LPA', '#FACC15'],
      ['RCD Espanyol', 'ESP', '#007FC8'],
      ['CD Leganes', 'LEG', '#005CA9'],
      ['Real Valladolid', 'VLL', '#5B2C83'],
    ],
  }),

  // ITA Serie A: +10 -> 20 teams
  ...makeExpansionClubs({
    prefix: 'SNR_ITA',
    leagueId: 'ITA_SENIOR_1',
    repStart: 77,
    wageBase: 7200,
    youthBase: 76,
    teams: [
      ['Udinese Calcio', 'UDI', '#1E293B'],
      ['Genoa CFC', 'GEN', '#A6192E'],
      ['Cagliari Calcio', 'CAG', '#002350'],
      ['Empoli FC', 'EMP', '#00579C'],
      ['Hellas Verona', 'VER', '#003399'],
      ['US Lecce', 'LEC', '#D92128'],
      ['Parma Calcio 1913', 'PAR', '#FACC15'],
      ['Como 1907', 'COM', '#005CA9'],
      ['AC Monza', 'MON', '#E30613'],
      ['Venezia FC', 'VEN', '#EA580C'],
    ],
  }),

  // GER Bundesliga: +8 -> 18 teams
  ...makeExpansionClubs({
    prefix: 'SNR_GER',
    leagueId: 'GER_SENIOR_1',
    repStart: 78,
    wageBase: 7600,
    youthBase: 78,
    teams: [
      ['TSG Hoffenheim', 'TSG', '#1961B5'],
      ['1. FSV Mainz 05', 'M05', '#C3141E'],
      ['FC Augsburg', 'FCA', '#BA3733'],
      ['1. FC Union Berlin', 'FCU', '#EB1923'],
      ['1. FC Heidenheim', 'HDH', '#004B91'],
      ['VfL Bochum', 'BOC', '#005CA9'],
      ['FC St. Pauli', 'STP', '#5C3A21'],
      ['Holstein Kiel', 'KIE', '#004F9F'],
    ],
  }),

  // FRA Ligue 1: +8 -> 18 teams
  ...makeExpansionClubs({
    prefix: 'SNR_FRA1',
    leagueId: 'FRA_SENIOR_1',
    repStart: 76,
    wageBase: 6800,
    youthBase: 77,
    teams: [
      ['Stade Brestois 29', 'BRE', '#E30613'],
      ['Stade de Reims', 'REI', '#D71920'],
      ['Toulouse FC', 'TFC', '#5B2C83'],
      ['Montpellier HSC', 'MHS', '#003366'],
      ['AJ Auxerre', 'AJA', '#005CA9'],
      ['AS Saint-Etienne', 'STE', '#008E46'],
      ['Le Havre AC', 'HAC', '#1D4ED8'],
      ['Angers SCO', 'ANG', '#1E293B'],
    ],
  }),

  // THA Thai League 1: +6 -> 16 teams
  ...makeExpansionClubs({
    prefix: 'SNR_THA',
    leagueId: 'THA_SENIOR_1',
    repStart: 71,
    wageBase: 10500,
    youthBase: 70,
    teams: [
      ['เชียงราย ยูไนเต็ด', 'CRU', '#EA580C'],
      ['สุโขทัย เอฟซี', 'SKT', '#F97316'],
      ['อุทัยธานี เอฟซี', 'UTT', '#1E3A8A'],
      ['พีที ประจวบ เอฟซี', 'PTU', '#E11D48'],
      ['นครปฐม ยูไนเต็ด', 'NPU', '#1D4ED8'],
      ['หนองบัว พิชญ เอฟซี', 'NBP', '#EC4899'],
    ],
  }),

  // BRA Brasileirao Serie A: +10 -> 20 teams
  ...makeExpansionClubs({
    prefix: 'SNR_BRA1',
    leagueId: 'BRA_SENIOR_1',
    repStart: 78,
    wageBase: 15000,
    youthBase: 80,
    teams: [
      ['EC Bahia', 'BAH', '#005CA9'],
      ['Fortaleza EC', 'FOR', '#1D4ED8'],
      ['CR Vasco da Gama', 'VAS', '#1E293B'],
      ['Athletico Paranaense', 'CAP', '#DC2626'],
      ['Red Bull Bragantino', 'RBB', '#E11D48'],
      ['EC Vitoria', 'VIT', '#B91C1C'],
      ['EC Juventude', 'JUV', '#15803D'],
      ['Criciuma EC', 'CRI', '#EAB308'],
      ['Cuiaba EC', 'CUI', '#16A34A'],
      ['Atletico Goianiense', 'ACG', '#991B1B'],
    ],
  }),

  // JPN J1 League: +10 -> 20 teams
  ...makeExpansionClubs({
    prefix: 'SNR_JPN1',
    leagueId: 'JPN_SENIOR_1',
    repStart: 76,
    wageBase: 44000,
    youthBase: 76,
    teams: [
      ['FC Machida Zelvia', 'MAC', '#1D4ED8'],
      ['Tokyo Verdy', 'VER', '#15803D'],
      ['Avispa Fukuoka', 'AVI', '#1E3A8A'],
      ['Albirex Niigata', 'ALB', '#F97316'],
      ['Kashiwa Reysol', 'KAS', '#EAB308'],
      ['Shonan Bellmare', 'SHO', '#16A34A'],
      ['Kyoto Sanga FC', 'KYO', '#6D28D9'],
      ['Jubilo Iwata', 'JUB', '#0284C7'],
      ['Sagan Tosu', 'SAG', '#0EA5E9'],
      ['Consadole Sapporo', 'SAP', '#B91C1C'],
    ],
  }),
];
