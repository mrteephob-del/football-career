/**
 * Full Expansion for ALL Remaining Senior Divisions (Division 2, Division 3, and remaining Division 1s)
 * across all 6 FIFA Confederations so every league matches its real-world team count!
 */

const TACTICS = [
  { style: 'COUNTER_ATTACK', label: 'รับแน่นแล้วโต้กลับเร็ว' },
  { style: 'HIGH_PRESS', label: 'เพรสซิ่งแดนบนดุดัน' },
  { style: 'WING_PLAY', label: 'เกมริมเส้นความเร็วสูง' },
  { style: 'POSSESSION', label: 'ครองบอลต่อเกมสั้น' },
  { style: 'DIRECT', label: 'บอลไดเร็กต์ดุดัน' },
];

function buildExtra({ prefix, leagueId, repStart, wageBase, youthBase = 64, teams }) {
  return teams.map(([name, shortName, color], idx) => {
    const num = String(idx + 11).padStart(2, '0');
    const tactic = TACTICS[idx % TACTICS.length];
    const rep = Math.max(46, Math.round(repStart - idx * 0.7));
    const youthRating = Math.max(48, Math.round(youthBase - idx * 0.6));
    const wage = Math.max(120, Math.round((wageBase * (1.02 - idx * 0.02)) / 10) * 10);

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
      facilities_bonus: Number((0.96 + (youthRating - 48) * 0.007).toFixed(2)),
      roster_names: [],
      description: `${name} — ${tactic.label} (Rep ${rep})`,
    };
  });
}

export const ALL_DIVISIONS_EXPANSION_CLUBS = [
  // ENG Tier 2 (EFL Championship): +14 -> 24 teams
  ...buildExtra({
    prefix: 'SNR_ENG2',
    leagueId: 'ENG_SENIOR_2',
    repStart: 70,
    wageBase: 4600,
    youthBase: 70,
    teams: [
      ['Luton Town', 'LUT', '#F78F1E'],
      ['Sheffield Wednesday', 'SHW', '#0055A4'],
      ['Queens Park Rangers', 'QPR', '#1D5BA4'],
      ['Blackburn Rovers', 'BLB', '#009EE0'],
      ['Preston North End', 'PNE', '#1E3A8A'],
      ['Stoke City', 'STK', '#E03A3E'],
      ['Hull City', 'HUL', '#F5A12D'],
      ['Swansea City', 'SWA', '#1E293B'],
      ['Cardiff City', 'CAR', '#0070B5'],
      ['Millwall FC', 'MIL', '#00194A'],
      ['Derby County', 'DER', '#1E293B'],
      ['Portsmouth FC', 'POR', '#001489'],
      ['Oxford United', 'OXF', '#FACC15'],
      ['Plymouth Argyle', 'PLY', '#004D2C'],
    ],
  }),

  // ENG Tier 3 (EFL League One): +14 -> 24 teams
  ...buildExtra({
    prefix: 'SNR_ENG3',
    leagueId: 'ENG_SENIOR_3',
    repStart: 60,
    wageBase: 2000,
    youthBase: 60,
    teams: [
      ['Rotherham United', 'ROT', '#DC2626'],
      ['Wycombe Wanderers', 'WYC', '#1E40AF'],
      ['Stockport County', 'STO', '#1D4ED8'],
      ['Lincoln City', 'LIN', '#D71920'],
      ['Stevenage FC', 'STE', '#DC2626'],
      ['Leyton Orient', 'LEY', '#E30613'],
      ['Mansfield Town', 'MAN', '#EAB308'],
      ['Bristol Rovers', 'BRR', '#005CA9'],
      ['Exeter City', 'EXE', '#D91A21'],
      ['Northampton Town', 'NOR', '#7A263A'],
      ['Burton Albion', 'BRT', '#FACC15'],
      ['Cambridge United', 'CAM', '#F59E0B'],
      ['Shrewsbury Town', 'SHR', '#1D4ED8'],
      ['Crawley Town', 'CRW', '#DC2626'],
    ],
  }),

  // ESP Tier 2 (La Liga 2): +12 -> 22 teams
  ...buildExtra({
    prefix: 'SNR_ESP2',
    leagueId: 'ESP_SENIOR_2',
    repStart: 67,
    wageBase: 3600,
    youthBase: 68,
    teams: [
      ['SD Eibar', 'EIB', '#004B91'],
      ['SD Huesca', 'HUE', '#1E3A8A'],
      ['CD Tenerife', 'TEN', '#005CA9'],
      ['Burgos CF', 'BUR', '#1E293B'],
      ['Albacete Balompie', 'ALB', '#334155'],
      ['CD Mirandes', 'MIR', '#DC2626'],
      ['FC Cartagena', 'CAR', '#1E293B'],
      ['CD Eldense', 'ELD', '#1D4ED8'],
      ['CD Castellon', 'CAS', '#1E293B'],
      ['Cordoba CF', 'COR', '#15803D'],
      ['Malaga CF', 'MAL', '#0284C7'],
      ['Racing de Ferrol', 'FER', '#16A34A'],
    ],
  }),

  // GER Tier 2 (2. Bundesliga): +8 -> 18 teams
  ...buildExtra({
    prefix: 'SNR_GER2',
    leagueId: 'GER_SENIOR_2',
    repStart: 67,
    wageBase: 3500,
    youthBase: 68,
    teams: [
      ['SV Darmstadt 98', 'DAR', '#004E9E'],
      ['SpVgg Greuther Furth', 'SGF', '#15803D'],
      ['1. FC Magdeburg', 'FCM', '#005CA9'],
      ['SV Elversberg', 'ELV', '#1E293B'],
      ['Eintracht Braunschweig', 'EBS', '#EAB308'],
      ['SSV Jahn Regensburg', 'REG', '#DC2626'],
      ['SC Preussen Munster', 'PRM', '#15803D'],
      ['SSV Ulm 1846', 'ULM', '#1E293B'],
    ],
  }),

  // ITA Tier 2 (Serie B): +10 -> 20 teams
  ...buildExtra({
    prefix: 'SNR_ITA2',
    leagueId: 'ITA_SENIOR_2',
    repStart: 66,
    wageBase: 3300,
    youthBase: 67,
    teams: [
      ['Frosinone Calcio', 'FRO', '#FACC15'],
      ['US Catanzaro', 'CAT', '#DC2626'],
      ['AC Reggiana', 'REG', '#881337'],
      ['Cosenza Calcio', 'COS', '#1D4ED8'],
      ['FC Sudtirol', 'SUD', '#DC2626'],
      ['AS Cittadella', 'CIT', '#881337'],
      ['Mantova 1911', 'MAN', '#DC2626'],
      ['Cesena FC', 'CES', '#1E293B'],
      ['SS Juve Stabia', 'JST', '#EAB308'],
      ['Carrarese Calcio', 'CAR', '#0284C7'],
    ],
  }),

  // FRA Tier 2 (Ligue 2): +8 -> 18 teams
  ...buildExtra({
    prefix: 'SNR_FRA2',
    leagueId: 'FRA_SENIOR_2',
    repStart: 64,
    wageBase: 2800,
    youthBase: 66,
    teams: [
      ['Clermont Foot 63', 'CLF', '#B91C1C'],
      ['Rodez AF', 'ROD', '#DC2626'],
      ['Pau FC', 'PAU', '#EAB308'],
      ['Stade Lavallois', 'LAV', '#F97316'],
      ['FC Annecy', 'ANN', '#DC2626'],
      ['USL Dunkerque', 'DUN', '#0284C7'],
      ['Red Star FC', 'RST', '#15803D'],
      ['FC Martigues', 'MAR', '#EAB308'],
    ],
  }),

  // THA Tier 2 (Thai League 2): +8 -> 18 teams
  ...buildExtra({
    prefix: 'SNR_THA2',
    leagueId: 'THA_SENIOR_2',
    repStart: 58,
    wageBase: 4800,
    youthBase: 60,
    teams: [
      ['โปลิศ เทโร เอฟซี', 'PTE', '#DC2626'],
      ['จันทบุรี เอฟซี', 'CTB', '#15803D'],
      ['สมุทรปราการ ซิตี้', 'SPC', '#0284C7'],
      ['พัทลุง เอฟซี', 'PTL', '#7C3AED'],
      ['ขอนแก่น เอฟซี', 'KKN', '#EAB308'],
      ['ระยอง เอฟซี', 'RYG', '#0EA5E9'],
      ['อุดรธานี เอฟซี', 'UDN', '#EA580C'],
      ['กาญจนบุรี พาวเวอร์', 'KBP', '#1D4ED8'],
    ],
  }),

  // THA Tier 3 (Thai League 3): +6 -> 16 teams
  ...buildExtra({
    prefix: 'SNR_THA3',
    leagueId: 'THA_SENIOR_3',
    repStart: 50,
    wageBase: 2600,
    youthBase: 54,
    teams: [
      ['ลพบุรี ซิตี้', 'LBR', '#DC2626'],
      ['อุตรดิตถ์ เอฟซี', 'UTD', '#EA580C'],
      ['ราชนาวี เอฟซี', 'NVY', '#1E3A8A'],
      ['หัวหิน ซิตี้', 'HHC', '#0284C7'],
      ['สุรินทร์ ซิตี้', 'SRN', '#EAB308'],
      ['นรา ยูไนเต็ด', 'NRU', '#15803D'],
    ],
  }),

  // JPN Tier 2 (J2 League): +10 -> 20 teams
  ...buildExtra({
    prefix: 'SNR_JPN2',
    leagueId: 'JPN_SENIOR_2',
    repStart: 63,
    wageBase: 21000,
    youthBase: 66,
    teams: [
      ['Blaublitz Akita', 'AKI', '#1D4ED8'],
      ['Iwaki FC', 'IWA', '#DC2626'],
      ['Mito HollyHock', 'MIT', '#2563EB'],
      ['Tochigi SC', 'TOC', '#EAB308'],
      ['Thespa Gunma', 'GUN', '#1E3A8A'],
      ['Fujieda MYFC', 'FUJ', '#6D28D9'],
      ['Renofa Yamaguchi', 'YAM', '#EA580C'],
      ['Ehime FC', 'EHI', '#F97316'],
      ['Roasso Kumamoto', 'KUM', '#DC2626'],
      ['Kagoshima United', 'KAG', '#1E40AF'],
    ],
  }),

  // KOR Tier 1 (+2 -> 12) & Tier 2 (+3 -> 13)
  ...buildExtra({
    prefix: 'SNR_KOR1',
    leagueId: 'KOR_SENIOR_1',
    repStart: 70,
    wageBase: 320000,
    youthBase: 70,
    teams: [
      ['Suwon FC', 'SWN', '#DC2626'],
      ['Gimcheon Sangmu', 'GIM', '#1E3A8A'],
    ],
  }),
  ...buildExtra({
    prefix: 'SNR_KOR2',
    leagueId: 'KOR_SENIOR_2',
    repStart: 61,
    wageBase: 165000,
    youthBase: 62,
    teams: [
      ['Cheonan City FC', 'CHE', '#0284C7'],
      ['Chungbuk Cheongju', 'CBJ', '#1E3A8A'],
      ['Ansan Greeners', 'ANS', '#15803D'],
    ],
  }),

  // KSA Tier 1 (+8 -> 18) & Tier 2 (+8 -> 18)
  ...buildExtra({
    prefix: 'SNR_KSA1',
    leagueId: 'KSA_SENIOR_1',
    repStart: 72,
    wageBase: 13000,
    youthBase: 68,
    teams: [
      ['Al-Qadsiah FC', 'QAD', '#DC2626'],
      ['Al-Khaleej FC', 'KHL', '#EAB308'],
      ['Al-Raed SFC', 'RAE', '#B91C1C'],
      ['Al-Riyadh SC', 'RIY', '#1E293B'],
      ['Al-Okhdood Club', 'OKH', '#0284C7'],
      ['Al-Wehda FC', 'WEH', '#DC2626'],
      ['Al-Orobah FC', 'ORO', '#EAB308'],
      ['Al-Kholood Club', 'KHO', '#15803D'],
    ],
  }),
  ...buildExtra({
    prefix: 'SNR_KSA2',
    leagueId: 'KSA_SENIOR_2',
    repStart: 60,
    wageBase: 5200,
    youthBase: 60,
    teams: [
      ['Al-Najma SC', 'NAJ', '#15803D'],
      ['Al-Arabi SC', 'ARA', '#DC2626'],
      ['Al-Bukiryah FC', 'BUK', '#7C3AED'],
      ['Al-Safa Club', 'SAF', '#1D4ED8'],
      ['Al-Ain Saudi', 'AIN', '#EAB308'],
      ['Jeddah Club', 'JED', '#0284C7'],
      ['Al-Zulfi FC', 'ZUL', '#EA580C'],
      ['Al-Jubail Club', 'JUB', '#0F766E'],
    ],
  }),

  // BRA Tier 2 (Série B): +10 -> 20 teams
  ...buildExtra({
    prefix: 'SNR_BRA2',
    leagueId: 'BRA_SENIOR_2',
    repStart: 65,
    wageBase: 6800,
    youthBase: 70,
    teams: [
      ['Mirassol FC', 'MIR', '#EAB308'],
      ['Novorizontino', 'NOV', '#FACC15'],
      ['Vila Nova FC', 'VIL', '#DC2626'],
      ['Operario Ferroviario', 'OPE', '#1E293B'],
      ['Amazonas FC', 'AMA', '#EAB308'],
      ['Botafogo SP', 'BSP', '#B91C1C'],
      ['Chapecoense', 'CHA', '#15803D'],
      ['CRB Maceio', 'CRB', '#DC2626'],
      ['Ituano FC', 'ITU', '#B91C1C'],
      ['Brusque FC', 'BRU', '#EAB308'],
    ],
  }),

  // ARG Tier 1 (+10 -> 20) & Tier 2 (+10 -> 20)
  ...buildExtra({
    prefix: 'SNR_ARG1',
    leagueId: 'ARG_SENIOR_1',
    repStart: 74,
    wageBase: 3800,
    youthBase: 76,
    teams: [
      ['CA Huracan', 'HUR', '#DC2626'],
      ['CA Lanus', 'LAN', '#7A263A'],
      ['Argentinos Juniors', 'ARG', '#DC2626'],
      ['Godoy Cruz', 'GOD', '#1D4ED8'],
      ['Defensa y Justicia', 'DEF', '#15803D'],
      ['CA Belgrano', 'BEL', '#0EA5E9'],
      ['Union de Santa Fe', 'UNI', '#DC2626'],
      ['Instituto Cordoba', 'INS', '#B91C1C'],
      ['CA Banfield', 'BAN', '#15803D'],
      ['CA Platense', 'PLA', '#78350F'],
    ],
  }),
  ...buildExtra({
    prefix: 'SNR_ARG2',
    leagueId: 'ARG_SENIOR_2',
    repStart: 63,
    wageBase: 1700,
    youthBase: 66,
    teams: [
      ['Aldosivi', 'ALD', '#15803D'],
      ['San Martin San Juan', 'SMS', '#15803D'],
      ['Gimnasia Mendoza', 'GME', '#1E293B'],
      ['Deportivo Madryn', 'MAD', '#EAB308'],
      ['Estudiantes Rio Cuarto', 'ERC', '#0EA5E9'],
      ['Defensores de Belgrano', 'DBE', '#DC2626'],
      ['CA Temperley', 'TEM', '#0284C7'],
      ['All Boys', 'ALL', '#1E293B'],
      ['CA Mitre', 'MIT', '#EAB308'],
      ['Racing de Cordoba', 'RCO', '#0EA5E9'],
    ],
  }),

  // USA Tier 1 (MLS +10 -> 20) & Tier 2 (USL +8 -> 18)
  ...buildExtra({
    prefix: 'SNR_USA1',
    leagueId: 'USA_SENIOR_1',
    repStart: 72,
    wageBase: 5500,
    youthBase: 72,
    teams: [
      ['New York Red Bulls', 'NYR', '#DC2626'],
      ['Orlando City SC', 'ORL', '#6D28D9'],
      ['Houston Dynamo', 'HOU', '#F97316'],
      ['Portland Timbers', 'POR', '#15803D'],
      ['Minnesota United', 'MIN', '#334155'],
      ['Real Salt Lake', 'RSL', '#B91C1C'],
      ['Colorado Rapids', 'COL', '#7A263A'],
      ['Austin FC', 'AUS', '#16A34A'],
      ['Nashville SC', 'NSH', '#EAB308'],
      ['Charlotte FC', 'CLT', '#0284C7'],
    ],
  }),
  ...buildExtra({
    prefix: 'SNR_USA2',
    leagueId: 'USA_SENIOR_2',
    repStart: 60,
    wageBase: 2000,
    youthBase: 62,
    teams: [
      ['Orange County SC', 'OCS', '#F97316'],
      ['Colorado Springs Switchbacks', 'COS', '#1E293B'],
      ['Las Vegas Lights FC', 'LVL', '#0EA5E9'],
      ['Oakland Roots SC', 'OAK', '#15803D'],
      ['El Paso Locomotive', 'ELP', '#0284C7'],
      ['Birmingham Legion FC', 'BHM', '#1E293B'],
      ['Memphis 901 FC', 'MEM', '#DC2626'],
      ['Rhode Island FC', 'RIF', '#EAB308'],
    ],
  }),

  // MEX Tier 1 (+8 -> 18) & Tier 2 (+6 -> 16)
  ...buildExtra({
    prefix: 'SNR_MEX1',
    leagueId: 'MEX_SENIOR_1',
    repStart: 72,
    wageBase: 68000,
    youthBase: 72,
    teams: [
      ['Atlas FC', 'ATL', '#DC2626'],
      ['Club Tijuana', 'TIJ', '#B91C1C'],
      ['Atletico San Luis', 'ASL', '#DC2626'],
      ['Club Necaxa', 'NEC', '#DC2626'],
      ['Club Puebla', 'PUE', '#0284C7'],
      ['Queretaro FC', 'QRO', '#1D4ED8'],
      ['FC Juarez', 'JUA', '#16A34A'],
      ['Mazatlan FC', 'MAZ', '#6D28D9'],
    ],
  }),
  ...buildExtra({
    prefix: 'SNR_MEX2',
    leagueId: 'MEX_SENIOR_2',
    repStart: 60,
    wageBase: 26000,
    youthBase: 62,
    teams: [
      ['CD Tapatio', 'TAP', '#DC2626'],
      ['Tampico Madero', 'TAM', '#0284C7'],
      ['Alebrijes de Oaxaca', 'OAX', '#F97316'],
      ['Tlaxcala FC', 'TLA', '#B91C1C'],
      ['Atletico La Paz', 'ALP', '#EAB308'],
      ['Tepatitlan FC', 'TEP', '#1D4ED8'],
    ],
  }),

  // EGY Tier 1 (+8 -> 18) & Tier 2 (+6 -> 16)
  ...buildExtra({
    prefix: 'SNR_EGY1',
    leagueId: 'EGY_SENIOR_1',
    repStart: 69,
    wageBase: 110000,
    youthBase: 68,
    teams: [
      ['ZED FC', 'ZED', '#15803D'],
      ['Talaea El Gaish', 'TAL', '#DC2626'],
      ['National Bank of Egypt', 'NBE', '#F97316'],
      ['El Gouna FC', 'GOU', '#1E293B'],
      ['Pharco FC', 'PHA', '#F97316'],
      ['El Mokawloon SC', 'MOK', '#EAB308'],
      ['Baladiyat El Mahalla', 'BAL', '#DC2626'],
      ['El Dakhleya SC', 'DAK', '#B91C1C'],
    ],
  }),
  ...buildExtra({
    prefix: 'SNR_EGY2',
    leagueId: 'EGY_SENIOR_2',
    repStart: 56,
    wageBase: 45000,
    youthBase: 58,
    teams: [
      ['La Viena FC', 'LAV', '#1D4ED8'],
      ['Proxy SC', 'PRX', '#15803D'],
      ['El Qanah FC', 'QAN', '#EAB308'],
      ['Raya Sporting', 'RAY', '#0284C7'],
      ['Abou Qir Semad', 'ABQ', '#1E3A8A'],
      ['Dikernis SC', 'DIK', '#DC2626'],
    ],
  }),

  // MAR Tier 1 (+6 -> 16) & Tier 2 (+6 -> 16)
  ...buildExtra({
    prefix: 'SNR_MAR1',
    leagueId: 'MAR_SENIOR_1',
    repStart: 68,
    wageBase: 24000,
    youthBase: 70,
    teams: [
      ['Union Touarga Sport', 'UTS', '#EAB308'],
      ['Renaissance Zemamra', 'RCAZ', '#1D4ED8'],
      ['JS Soualem', 'JSS', '#EAB308'],
      ['SCC Mohammedia', 'SCC', '#DC2626'],
      ['MC Oujda', 'MCO', '#15803D'],
      ['Youssoufia Berrechid', 'CAYB', '#15803D'],
    ],
  }),
  ...buildExtra({
    prefix: 'SNR_MAR2',
    leagueId: 'MAR_SENIOR_2',
    repStart: 56,
    wageBase: 10000,
    youthBase: 58,
    teams: [
      ['Wydad Fes', 'WAF', '#1E293B'],
      ['Olympique Dcheira', 'ODC', '#15803D'],
      ['Rapide Oued Zem', 'RCOZ', '#1D4ED8'],
      ['Chabab Ben Guerir', 'CJBG', '#16A34A'],
      ['Jeunesse El Massira', 'JSM', '#EAB308'],
      ['AS Sale', 'ASS', '#B91C1C'],
    ],
  }),
];
