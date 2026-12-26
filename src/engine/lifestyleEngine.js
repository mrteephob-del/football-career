/**
 * Daily Lifestyle, Personal Staff/Assets, and Investment Portfolio Engine.
 * All base costs are denominated in THB and dynamically scaled via country currency.
 */

import { getCountryById } from '../data/mockDatabase.js';
import { clamp, scaleAmountByCurrency } from './playerEngine.js';

export const INVESTMENT_MIN_AGE = 18;

export const HOUSING_CATALOG = [
  {
    id: 'YOUTH_DORM',
    name: 'หอพักอะคาเดมีสโมสร',
    english: 'Academy Dormitory',
    tierLabel: 'ระดับเริ่มต้น',
    priceThb: 0,
    weeklyUpkeepThb: 500,
    resaleRate: 0,
    areaSqm: 24,
    bedrooms: 1,
    fatigueBonus: 0,
    fitnessBonus: 0,
    moraleBonus: 0,
    hypeBonus: 0,
    trainingXpBonus: 0,
    injuryReduction: 0,
    description: 'ห้องพักเยาวชนเรียบง่ายใกล้สนามซ้อม ประหยัดค่าใช้จ่ายที่สุดสำหรับนักเตะช่วงตั้งตัว',
    features: ['ใกล้สนามซ้อม', 'ค่าดูแลถูกสุด'],
  },
  {
    id: 'STUDIO_APT',
    name: 'ห้องสตูดิโอในเมือง',
    english: 'Cozy City Studio',
    tierLabel: 'ประหยัด',
    priceThb: 1_200_000,
    weeklyUpkeepThb: 1_500,
    resaleRate: 0.75,
    areaSqm: 36,
    bedrooms: 1,
    fatigueBonus: -1,
    fitnessBonus: 0,
    moraleBonus: 1,
    hypeBonus: 0,
    trainingXpBonus: 0.01,
    injuryReduction: 0,
    description: 'ห้องสตูดิโอส่วนตัวพร้อมระเบียงชมวิวเมือง พักผ่อนเป็นส่วนตัวกว่าหอพักรวม',
    features: ['ระเบียงส่วนตัว', 'ฟื้นความล้า -1/wk', 'ขวัญกำลังใจ +1/wk'],
  },
  {
    id: 'TOWNHOUSE',
    name: 'ทาวน์โฮมชานเมือง',
    english: 'Suburban Townhouse',
    tierLabel: 'สบายตัว',
    priceThb: 3_500_000,
    weeklyUpkeepThb: 3_500,
    resaleRate: 0.82,
    areaSqm: 115,
    bedrooms: 2,
    fatigueBonus: -2,
    fitnessBonus: 1,
    moraleBonus: 1,
    hypeBonus: 0,
    trainingXpBonus: 0.03,
    injuryReduction: 0.02,
    description: 'ทาวน์โฮม 2 ชั้นพร้อมโรงจอดรถและสนามหญ้าเล็กๆ บรรยากาศเงียบสงบเหมาะกับการฟื้นฟูร่างกาย',
    features: ['2 ชั้น + โรงจอดรถ', 'ฟื้นความล้า -2/wk', 'XP ซ้อม +3%'],
  },
  {
    id: 'MODERN_HOUSE',
    name: 'บ้านเดี่ยวโมเดิร์น',
    english: 'Modern Detached House',
    tierLabel: 'นักเตะอาชีพ',
    priceThb: 9_500_000,
    weeklyUpkeepThb: 7_500,
    resaleRate: 0.85,
    areaSqm: 210,
    bedrooms: 3,
    fatigueBonus: -3,
    fitnessBonus: 2,
    moraleBonus: 2,
    hypeBonus: 1,
    trainingXpBonus: 0.05,
    injuryReduction: 0.05,
    description: 'บ้านเดี่ยวดีไซน์กระจกและไม้ทันสมัย มีพื้นที่สวนและห้องออกกำลังกายยืดเหยียดส่วนตัว',
    features: ['3 ห้องนอน + สวนส่วนตัว', 'ฟื้นความล้า -3/wk', 'XP ซ้อม +5%', 'ลดเจ็บ 5%'],
  },
  {
    id: 'CITY_PENTHOUSE',
    name: 'เพนท์เฮาส์ใจกลางเมือง',
    english: 'Skyline Penthouse',
    tierLabel: 'พรีเมียม',
    priceThb: 28_000_000,
    weeklyUpkeepThb: 18_000,
    resaleRate: 0.88,
    areaSqm: 320,
    bedrooms: 3,
    fatigueBonus: -4,
    fitnessBonus: 2,
    moraleBonus: 3,
    hypeBonus: 2,
    trainingXpBonus: 0.06,
    injuryReduction: 0.08,
    description: 'เพนท์เฮาส์ชั้นดาดฟ้าวิวพาโนรามา 360° พร้อมสระลอยฟ้าและห้องรับรองระดับวีไอพี',
    features: ['วิวเมือง 360° + สระลอยฟ้า', 'ฟื้นความล้า -4/wk', 'Media Hype +2/wk', 'XP +6%'],
  },
  {
    id: 'POOL_VILLA',
    name: 'พูลวิลล่ารีสอร์ตส่วนตัว',
    english: 'Private Pool Villa',
    tierLabel: 'ลักชัวรี',
    priceThb: 75_000_000,
    weeklyUpkeepThb: 40_000,
    resaleRate: 0.88,
    areaSqm: 540,
    bedrooms: 4,
    fatigueBonus: -5,
    fitnessBonus: 3,
    moraleBonus: 4,
    hypeBonus: 3,
    trainingXpBonus: 0.08,
    injuryReduction: 0.12,
    description: 'วิลล่าสไตล์รีสอร์ตสีขาวพร้อมสระว่ายน้ำขนาดใหญ่และโซนสปา ฟื้นฟูกล้ามเนื้อได้เต็มที่',
    features: ['สระว่ายน้ำส่วนตัว + สปา', 'ฟื้นความล้า -5/wk', 'ลดเจ็บ 12%', 'XP +8%'],
  },
  {
    id: 'SUPERSTAR_MANSION',
    name: 'คฤหาสน์ซูเปอร์สตาร์',
    english: 'Superstar Mansion',
    tierLabel: 'ซูเปอร์สตาร์',
    priceThb: 185_000_000,
    weeklyUpkeepThb: 90_000,
    resaleRate: 0.9,
    areaSqm: 980,
    bedrooms: 6,
    fatigueBonus: -6,
    fitnessBonus: 4,
    moraleBonus: 5,
    hypeBonus: 5,
    trainingXpBonus: 0.1,
    injuryReduction: 0.15,
    description: 'คฤหาสน์หรู 2 ปีกพร้อมลานน้ำพุ โรงจอดซูเปอร์คาร์ และศูนย์ฟื้นฟูร่างกายระดับสโมสร',
    features: ['6 ห้องนอน + ลานน้ำพุ', 'ฟื้นความล้า -6/wk', 'Media Hype +5/wk', 'XP +10%'],
  },
  {
    id: 'ROYAL_ESTATE',
    name: 'อาณาจักรคฤหาสน์ & สนามบอลส่วนตัว',
    english: 'Mega Football Estate',
    tierLabel: 'ตำนานลูกหนัง',
    priceThb: 450_000_000,
    weeklyUpkeepThb: 200_000,
    resaleRate: 0.92,
    areaSqm: 2400,
    bedrooms: 9,
    fatigueBonus: -8,
    fitnessBonus: 5,
    moraleBonus: 6,
    hypeBonus: 8,
    trainingXpBonus: 0.14,
    injuryReduction: 0.2,
    description: 'สุดยอดคฤหาสน์ระดับตำนาน พร้อมสนามฟุตบอลไฟสปอตไลต์ส่วนตัว สระอินฟินิตี้ และลานจอดเฮลิคอปเตอร์!',
    features: ['สนามบอลส่วนตัว + ลานฮอ', 'ฟื้นความล้า -8/wk', 'Media Hype +8/wk', 'XP +14%'],
  },
];

export function getHouseById(houseId) {
  return HOUSING_CATALOG.find((h) => h.id === houseId) || HOUSING_CATALOG[0];
}

export function getScaledUpkeep(thbAmount, countryId = 'ENG') {
  return Math.max(10, scaleAmountByCurrency(thbAmount, countryId, 10));
}

export const SHOPPING_CATEGORIES = [
  { id: 'ALL', label: 'ทั้งหมด', icon: '🛍️' },
  { id: 'FOOD', label: 'อาหาร & เครื่องดื่ม', icon: '🍽️' },
  { id: 'SPORT', label: 'กีฬา & ฟื้นฟู', icon: '⚽' },
  { id: 'FASHION', label: 'แฟชั่น & สตรีทแวร์', icon: '👟' },
  { id: 'GADGET', label: 'แก็ดเจ็ต & เกมมิ่ง', icon: '📱' },
  { id: 'HOME', label: 'ของแต่งบ้าน & สุขภาพ', icon: '🛋️' },
  { id: 'VEHICLE', label: 'ยานพาหนะ', icon: '🚗' },
  { id: 'LUXURY', label: 'ของสะสมลักชัวรี', icon: '💎' },
];

export const SHOPPING_CATALOG = [
  // ==================== 1. FOOD & DRINKS (7 items — Consumable) ====================
  {
    id: 'COFFEE_SNACK',
    name: 'กาแฟ Specialty & ขนมปังโฮลวีต',
    brand: 'Kickoff Roasters',
    category: 'FOOD',
    icon: '☕',
    priceThb: 250,
    rating: 4.8,
    soldLabel: '4.2K',
    badge: 'ขายดี',
    consumable: true,
    weeklyLimit: 2,
    fatigueDelta: -3,
    moraleDelta: 3,
    description: 'เติมพลังสดชื่นหลังซ้อม ช่วยผ่อนคลายอารมณ์ในวันสบายๆ',
    effectText: 'ความล้า -3, ขวัญกำลังใจ +3',
  },
  {
    id: 'MATCHA_SMOOTHIE',
    name: 'มัทฉะโอ๊ตมิลก์ & โปรตีนสมูทตี้',
    brand: 'GreenFuel Lab',
    category: 'FOOD',
    icon: '🧋',
    priceThb: 320,
    rating: 4.7,
    soldLabel: '2.9K',
    consumable: true,
    weeklyLimit: 2,
    fatigueDelta: -3,
    fitnessDelta: 2,
    moraleDelta: 2,
    description: 'เครื่องดื่มต้านอนุมูลอิสระสูตรนักกีฬา สดชื่นไม่หนักท้อง',
    effectText: 'ความล้า -3, ความฟิต +2, ขวัญกำลังใจ +2',
  },
  {
    id: 'CLEAN_MEAL_BOX',
    name: 'เซ็ตอาหารคลีนโปรตีนสูง (3 มื้อ)',
    brand: 'ProMacros Kitchen',
    category: 'FOOD',
    icon: '🥗',
    priceThb: 650,
    rating: 4.9,
    soldLabel: '6.8K',
    badge: 'แนะนำ',
    consumable: true,
    weeklyLimit: 1,
    fatigueDelta: -4,
    fitnessDelta: 4,
    description: 'มื้ออาหารคำนวณแคลอรีและโปรตีนสำหรับนักฟุตบอลโดยเฉพาะ',
    effectText: 'ความฟิต +4, ความล้า -4',
  },
  {
    id: 'ELECTROLYTE_PACK',
    name: 'แพ็กเวย์โปรตีน & เกลือแร่นักกีฬา',
    brand: 'HydroPeak Nutrition',
    category: 'FOOD',
    icon: '⚡',
    priceThb: 1_200,
    rating: 4.9,
    soldLabel: '5.1K',
    consumable: true,
    weeklyLimit: 1,
    fatigueDelta: -6,
    fitnessDelta: 5,
    description: 'ชดเชยเกลือแร่และซ่อมแซมกล้ามเนื้ออย่างรวดเร็วหลังซ้อมหนัก',
    effectText: 'ความล้า -6, ความฟิต +5',
  },
  {
    id: 'PREMIUM_STEAK',
    name: 'ดินเนอร์สเต๊กเนื้อวากิวพรีเมียม',
    brand: 'Prime Cut Grill',
    category: 'FOOD',
    icon: '🥩',
    priceThb: 2_500,
    rating: 4.8,
    soldLabel: '1.9K',
    consumable: true,
    weeklyLimit: 1,
    fatigueDelta: -5,
    fitnessDelta: 3,
    moraleDelta: 8,
    description: 'ให้รางวัลตัวเองด้วยมื้อค่ำสุดพิเศษ เพิ่มกำลังใจก่อนเกมสำคัญ',
    effectText: 'ขวัญกำลังใจ +8, ความฟิต +3, ความล้า -5',
  },
  {
    id: 'OMAKASE_DINNER',
    name: 'คอร์สซูชิโอมากาเสะระดับมิชลิน',
    brand: 'Kuro Sushi Bar',
    category: 'FOOD',
    icon: '🍣',
    priceThb: 4_800,
    rating: 5.0,
    soldLabel: '980',
    badge: 'พรีเมียม',
    consumable: true,
    seasonLimit: 2,
    fatigueDelta: -4,
    moraleDelta: 11,
    followersDelta: 120,
    description: 'มื้อพิเศษโอเมก้า-3 สูง เช็กอินลงโซเชียลเรียกยอดไลก์ได้เพียบ',
    effectText: 'ขวัญกำลังใจ +11, ความล้า -4, ผู้ติดตาม +120',
  },
  {
    id: 'TEAM_DINNER',
    name: 'เลี้ยงมื้อค่ำเพื่อนร่วมทีมทั้งโต๊ะ',
    brand: 'PitchClub Bistro',
    category: 'FOOD',
    icon: '🍽️',
    priceThb: 8_000,
    rating: 4.9,
    soldLabel: '1.4K',
    badge: 'เคมีทีม+',
    consumable: true,
    seasonLimit: 2,
    moraleDelta: 6,
    chemistryDelta: 8,
    followersDelta: 180,
    description: 'ชวนเพื่อนร่วมทีมไปทานข้าวสร้างความสนิทสนมและลงรูปในโซเชียล',
    effectText: 'เคมีทีม +8, ขวัญกำลังใจ +6, ผู้ติดตาม +180',
  },

  // ==================== 2. SPORT & RECOVERY (6 items) ====================
  {
    id: 'GRIP_SOCKS_SET',
    name: 'ถุงเท้ากันลื่นโปร & สนับแข้งคาร์บอน',
    brand: 'ProTape Athletics',
    category: 'SPORT',
    icon: '🧦',
    priceThb: 1_500,
    rating: 4.8,
    soldLabel: '8.4K',
    badge: 'ขายดี',
    consumable: false,
    resaleRate: 0.2,
    trainingXpBonus: 0.01,
    injuryReduction: 0.02,
    description: 'ยึดเกาะในรองเท้าสตั๊ดแน่นหนึบ ลดอาการพองและลดเสี่ยงข้อเท้าพลิก',
    effectText: 'XP ซ้อม +1%, ลดเสี่ยงเจ็บ 2%',
  },
  {
    id: 'FIFA_MATCH_BALL',
    name: 'ลูกฟุตบอลแมตช์บอล FIFA Pro',
    brand: 'AeroVelocity',
    category: 'SPORT',
    icon: '⚽',
    priceThb: 3_800,
    rating: 4.9,
    soldLabel: '3.6K',
    consumable: false,
    resaleRate: 0.3,
    trainingXpBonus: 0.02,
    moraleDelta: 3,
    description: 'ลูกฟุตบอลมาตรฐานแข่งขันจริงสำหรับฝึกซ้อมจับบอลและยิงประตูเพิ่มที่บ้าน',
    effectText: 'XP ซ้อม +2%, ขวัญกำลังใจ +3',
  },
  {
    id: 'FOAM_ROLLER_KIT',
    name: 'ชุดโฟมโรลเลอร์ & ยางยืดฟื้นฟู',
    brand: 'RecoverPro',
    category: 'SPORT',
    icon: '🧘',
    priceThb: 2_400,
    rating: 4.7,
    soldLabel: '4.1K',
    consumable: false,
    resaleRate: 0.25,
    fatigueBonus: -1,
    injuryReduction: 0.02,
    description: 'คลายพังผืดและยืดเหยียดกล้ามเนื้อก่อนนอนทุกวัน',
    effectText: 'ฟื้นความล้า -1/wk, ลดเสี่ยงเจ็บ 2%',
  },
  {
    id: 'MASSAGE_GUN_PRO',
    name: 'ปืนนวดกล้ามเนื้อไร้สาย Pro Gun',
    brand: 'HyperPulse',
    category: 'SPORT',
    icon: '🔫',
    priceThb: 9_500,
    rating: 4.9,
    soldLabel: '2.7K',
    badge: 'ฮิตมาก',
    consumable: false,
    resaleRate: 0.45,
    fatigueBonus: -1,
    injuryReduction: 0.04,
    description: 'คลายกล้ามเนื้อลึกด้วยแรงสั่นความถี่สูง พกพาไปแข่งทีมเยือนได้สะดวก',
    effectText: 'ฟื้นความล้า -1/wk, ลดเสี่ยงเจ็บ 4%',
  },
  {
    id: 'GPS_SPORT_WATCH',
    name: 'นาฬิกาสปอร์ต GPS วัดชีพจร & VO2Max',
    brand: 'PulseTrack',
    category: 'SPORT',
    icon: '⏱️',
    priceThb: 18_500,
    rating: 4.9,
    soldLabel: '1.8K',
    consumable: false,
    resaleRate: 0.5,
    trainingXpBonus: 0.03,
    fitnessDelta: 3,
    description: 'วิเคราะห์ระยะทางวิ่ง สปีดสูงสุด และคุณภาพการนอนแบบเรียลไทม์',
    effectText: 'XP ซ้อม +3%, ความฟิต +3',
  },
  {
    id: 'RECOVERY_BOOTS',
    name: 'เครื่องบูตบีบนวดขาแรงดันลม (Recovery Boots)',
    brand: 'CryoFlex Pro',
    category: 'SPORT',
    icon: '🥾',
    priceThb: 38_000,
    rating: 5.0,
    soldLabel: '740',
    badge: 'โปรเลือกใช้',
    consumable: false,
    resaleRate: 0.55,
    fatigueBonus: -2,
    injuryReduction: 0.06,
    description: 'อุปกรณ์ฟื้นฟูระดับพรีเมียร์ลีก ช่วยระบายกรดแลกติกหลังเกมหนัก',
    effectText: 'ฟื้นความล้า -2/wk, ลดเสี่ยงเจ็บ 6%',
  },

  // ==================== 3. FASHION & STREETWEAR (7 items) ====================
  {
    id: 'SPORT_BACKPACK',
    name: 'กระเป๋าเป้สปอร์ตประจำวัน',
    brand: 'UrbanPitch',
    category: 'FASHION',
    icon: '🎒',
    priceThb: 1_800,
    rating: 4.7,
    soldLabel: '5.5K',
    consumable: false,
    resaleRate: 0.3,
    moraleDelta: 3,
    trainingXpBonus: 0.01,
    description: 'กระเป๋าใส่ชุดซ้อมและรองเท้าอย่างเป็นระเบียบ พกพาสะดวกทุกวัน',
    effectText: 'XP ซ้อม +1%, ขวัญกำลังใจ +3',
  },
  {
    id: 'DESIGNER_SUNGLASSES',
    name: 'แว่นกันแดดดีไซเนอร์สปอร์ต',
    brand: 'Solari Milano',
    category: 'FASHION',
    icon: '🕶️',
    priceThb: 7_500,
    rating: 4.8,
    soldLabel: '2.1K',
    consumable: false,
    resaleRate: 0.45,
    moraleDelta: 4,
    followersDelta: 180,
    hypeDelta: 2,
    description: 'ลุคเท่ตอนเดินลงรถบัสทีม ป้องกันแสงแดดและเพิ่มออร่าสตาร์',
    effectText: 'ผู้ติดตาม +180, Hype +2, ขวัญกำลังใจ +4',
  },
  {
    id: 'STREETWEAR_JACKET',
    name: 'แจ็กเก็ตสตรีทแวร์ลิมิเต็ด',
    brand: 'UrbanPitch Studio',
    category: 'FASHION',
    icon: '🧥',
    priceThb: 10_500,
    rating: 4.8,
    soldLabel: '1.6K',
    badge: 'ใหม่',
    consumable: false,
    resaleRate: 0.5,
    moraleDelta: 5,
    followersDelta: 240,
    hypeDelta: 3,
    description: 'แจ็กเก็ตแฟชั่นรุ่นพิเศษ ใส่ถ่ายรูปหลังเกมเรียกกระแสแฟชั่นนิสต้า',
    effectText: 'ผู้ติดตาม +240, Hype +3, ขวัญกำลังใจ +5',
  },
  {
    id: 'LIMITED_SNEAKERS',
    name: 'สนีกเกอร์ลิมิเต็ดอิดิชัน Collab',
    brand: 'VoltStrike Vault',
    category: 'FASHION',
    icon: '👟',
    priceThb: 14_000,
    rating: 4.9,
    soldLabel: '3.3K',
    badge: 'หายาก',
    consumable: false,
    resaleRate: 0.7,
    moraleDelta: 6,
    reputationDelta: 1,
    followersDelta: 300,
    hypeDelta: 3,
    description: 'รองเท้าสนีกเกอร์รุ่นหายาก เพิ่มสไตล์โดดเด่นเวลาเดินเข้าสนาม',
    effectText: 'ผู้ติดตาม +300, ชื่อเสียง +1, ขวัญกำลังใจ +6',
  },
  {
    id: 'LUXURY_LUGGAGE',
    name: 'กระเป๋าเดินทางแบรนด์เนม (Away Kit Bag)',
    brand: 'Maison Aurelia',
    category: 'FASHION',
    icon: '🧳',
    priceThb: 58_000,
    rating: 4.9,
    soldLabel: '620',
    consumable: false,
    resaleRate: 0.65,
    moraleDelta: 6,
    reputationDelta: 2,
    followersDelta: 550,
    hypeDelta: 5,
    description: 'กระเป๋าเดินทางหนังแท้สำหรับทริปทีมเยือนและทัวร์นาเมนต์ทีมชาติ',
    effectText: 'ผู้ติดตาม +550, ชื่อเสียง +2, Hype +5',
  },
  {
    id: 'BESPOKE_SUIT',
    name: 'สูทตัดพิเศษอิตาลีออกงานสื่อ',
    brand: 'Sartoria Roma',
    category: 'FASHION',
    icon: '👔',
    priceThb: 38_000,
    rating: 4.9,
    soldLabel: '1.1K',
    consumable: false,
    resaleRate: 0.4,
    moraleDelta: 6,
    reputationDelta: 2,
    followersDelta: 650,
    hypeDelta: 6,
    description: 'ชุดสูทสั่งตัดเข้ารูป เสริมมาดนักเตะมืออาชีพในงานประกาศรางวัล',
    effectText: 'ผู้ติดตาม +650, ชื่อเสียง +2, Media Hype +6',
  },
  {
    id: 'SWISS_WATCH',
    name: 'นาฬิกาข้อมือหรู Swiss Chronograph',
    brand: 'Chrono Genève',
    category: 'FASHION',
    icon: '⌚',
    priceThb: 240_000,
    rating: 5.0,
    soldLabel: '410',
    badge: 'ลักชัวรี',
    consumable: false,
    resaleRate: 0.85,
    moraleDelta: 8,
    reputationDelta: 3,
    followersDelta: 1_500,
    hypeDelta: 10,
    description: 'นาฬิกากลไกระดับไฮเอนด์ สัญลักษณ์ความสำเร็จและทรัพย์สินสะสมมูลค่าสูง',
    effectText: 'ผู้ติดตาม +1.5K, ชื่อเสียง +3, Hype +10, นับเป็นทรัพย์สิน',
  },

  // ==================== 4. GADGETS & GAMING (6 items) ====================
  {
    id: 'ANC_HEADPHONES',
    name: 'หูฟังไร้สายตัดเสียงรบกวน Studio ANC',
    brand: 'Apex Audio',
    category: 'GADGET',
    icon: '🎧',
    priceThb: 7_500,
    rating: 4.9,
    soldLabel: '6.2K',
    badge: 'ขายดี',
    consumable: false,
    resaleRate: 0.45,
    moraleDelta: 5,
    fatigueBonus: -1,
    description: 'ช่วยโฟกัสก่อนลงสนามและพักผ่อนสบายขึ้นระหว่างเดินทางไปเยือน',
    effectText: 'ฟื้นความล้า -1/wk, ขวัญกำลังใจ +5',
  },
  {
    id: 'TACTICAL_TABLET',
    name: 'แท็บเล็ตจอ OLED ดูวิดีโอแท็กติก',
    brand: 'NovaTech',
    category: 'GADGET',
    icon: '📲',
    priceThb: 22_000,
    rating: 4.8,
    soldLabel: '1.9K',
    consumable: false,
    resaleRate: 0.5,
    trainingXpBonus: 0.02,
    moraleDelta: 4,
    description: 'วิเคราะห์เกมคู่แข่งและทบทวนจังหวะการยืนตำแหน่งได้ทุกที่',
    effectText: 'XP ซ้อม +2%, ขวัญกำลังใจ +4',
  },
  {
    id: 'VLOG_CAMERA',
    name: 'กล้อง Vlog 4K & ไมค์สตูดิโอ',
    brand: 'CineLens Pro',
    category: 'GADGET',
    icon: '📷',
    priceThb: 28_000,
    rating: 4.8,
    soldLabel: '2.4K',
    badge: 'ปั้นช่อง',
    consumable: false,
    resaleRate: 0.55,
    moraleDelta: 4,
    reputationDelta: 1,
    followersDelta: 900,
    hypeDelta: 6,
    description: 'ทำคลิปเบื้องหลังชีวิตนักบอลลงช่องส่วนตัว ยอดผู้ติดตามโตไวขึ้น',
    effectText: 'ผู้ติดตาม +900, ชื่อเสียง +1, Media Hype +6',
  },
  {
    id: 'FLAGSHIP_PHONE',
    name: 'สมาร์ตโฟนเรือธง Titanium Pro',
    brand: 'NovaTech',
    category: 'GADGET',
    icon: '📱',
    priceThb: 36_000,
    rating: 4.9,
    soldLabel: '7.5K',
    consumable: false,
    resaleRate: 0.5,
    moraleDelta: 5,
    followersDelta: 550,
    hypeDelta: 4,
    description: 'ถ่ายคอนเทนต์อัปเดตชีวิตประจำวันได้คมชัด ดึงแฟนบอลติดตามง่ายขึ้น',
    effectText: 'ผู้ติดตาม +550, Media Hype +4, ขวัญกำลังใจ +5',
  },
  {
    id: 'GAME_CONSOLE_TV',
    name: 'เครื่องเกมคอนโซล + ทีวี OLED 65"',
    brand: 'PitchRivals Gear',
    category: 'GADGET',
    icon: '🎮',
    priceThb: 48_000,
    rating: 4.9,
    soldLabel: '3.1K',
    consumable: false,
    resaleRate: 0.5,
    moraleDelta: 8,
    fatigueBonus: -1,
    description: 'คลายเครียดหลังแข่งด้วยเกมฟุตบอลกับเพื่อนๆ ที่บ้าน',
    effectText: 'ขวัญกำลังใจ +8, ฟื้นความล้า -1/wk',
  },
  {
    id: 'STREAMING_PC_SETUP',
    name: 'ชุดคอมเกมมิ่ง & สตูดิโอไลฟ์สตรีม',
    brand: 'Apex Esports',
    category: 'GADGET',
    icon: '🖥️',
    priceThb: 95_000,
    rating: 5.0,
    soldLabel: '890',
    badge: 'สตรีมเมอร์',
    consumable: false,
    resaleRate: 0.55,
    moraleDelta: 9,
    reputationDelta: 2,
    followersDelta: 1_800,
    hypeDelta: 8,
    description: 'เปิดไลฟ์เล่นเกมคุยกับแฟนบอลช่วงวันหยุด ยอดผู้ติดตามพุ่งกระจาย!',
    effectText: 'ผู้ติดตาม +1.8K, ชื่อเสียง +2, Hype +8',
  },

  // ==================== 5. HOME & WELLNESS (6 items) ====================
  {
    id: 'ESPRESSO_MACHINE',
    name: 'เครื่องชงกาแฟเอสเปรสโซบาริสต้า',
    brand: 'Milano Brew',
    category: 'HOME',
    icon: '🫖',
    priceThb: 19_000,
    rating: 4.8,
    soldLabel: '1.7K',
    consumable: false,
    resaleRate: 0.45,
    moraleDelta: 5,
    fatigueBonus: -1,
    description: 'ชงกาแฟหอมกรุ่นเองที่บ้านทุกเช้า ประหยัดเวลาและเพิ่มความสุข',
    effectText: 'ฟื้นความล้า -1/wk, ขวัญกำลังใจ +5',
  },
  {
    id: 'AIR_PURIFIER_PRO',
    name: 'เครื่องฟอกอากาศเกรดโรงพยาบาล',
    brand: 'PureBreathe',
    category: 'HOME',
    icon: '🌬️',
    priceThb: 16_000,
    rating: 4.8,
    soldLabel: '2.3K',
    consumable: false,
    resaleRate: 0.4,
    fitnessDelta: 3,
    fatigueBonus: -1,
    description: 'อากาศบริสุทธิ์ในห้องนอน ช่วยให้หลับลึกและปอดแข็งแรงขึ้น',
    effectText: 'ฟื้นความล้า -1/wk, ความฟิต +3',
  },
  {
    id: 'ATHLETE_MATTRESS',
    name: 'ที่นอนยางพาราพรีเมียมสำหรับนักกีฬา',
    brand: 'DreamRecover',
    category: 'HOME',
    icon: '🛏️',
    priceThb: 52_000,
    rating: 4.9,
    soldLabel: '1.3K',
    badge: 'หลับลึก',
    consumable: false,
    resaleRate: 0.35,
    fatigueBonus: -2,
    injuryReduction: 0.03,
    moraleDelta: 5,
    description: 'รองรับสรีระและกระดูกสันหลัง ฟื้นฟูกล้ามเนื้อเต็มร้อยทุกคืน',
    effectText: 'ฟื้นความล้า -2/wk, ลดเสี่ยงเจ็บ 3%',
  },
  {
    id: 'MASSAGE_CHAIR',
    name: 'เก้าอี้นวดไฟฟ้า 4D เต็มตัว',
    brand: 'ZenRelax Japan',
    category: 'HOME',
    icon: '💆',
    priceThb: 88_000,
    rating: 4.9,
    soldLabel: '950',
    consumable: false,
    resaleRate: 0.55,
    moraleDelta: 6,
    fatigueBonus: -2,
    injuryReduction: 0.04,
    description: 'นวดคลายกล้ามเนื้อทุกเย็นที่บ้าน ช่วยฟื้นตัวเร็วและลดอาการตึงล้า',
    effectText: 'ฟื้นความล้า -2/wk, ลดเสี่ยงเจ็บ 4%, ขวัญกำลังใจ +6',
  },
  {
    id: 'HOME_CINEMA_BAR',
    name: 'ชุดโฮมเธียเตอร์ Dolby Atmos ส่วนตัว',
    brand: 'Apex Audio',
    category: 'HOME',
    icon: '🎬',
    priceThb: 145_000,
    rating: 4.9,
    soldLabel: '520',
    consumable: false,
    resaleRate: 0.55,
    moraleDelta: 10,
    chemistryDelta: 5,
    fatigueBonus: -1,
    description: 'ชวนเพื่อนร่วมทีมมาดูบอลนัดใหญ่และดูหนังที่บ้านแบบโรงภาพยนตร์',
    effectText: 'ขวัญกำลังใจ +10, เคมีทีม +5, ฟื้นล้า -1/wk',
  },
  {
    id: 'INFRARED_SAUNA',
    name: 'ห้องซาวน่าอินฟราเรดในบ้าน',
    brand: 'Nordic Wellness',
    category: 'HOME',
    icon: '🧖',
    priceThb: 260_000,
    rating: 5.0,
    soldLabel: '310',
    badge: 'ฟื้นฟูขั้นสุด',
    consumable: false,
    resaleRate: 0.65,
    fatigueBonus: -3,
    injuryReduction: 0.07,
    fitnessDelta: 4,
    description: 'กระตุ้นการไหลเวียนเลือดและขับของเสียหลังเกมการแข่งขันหนักๆ',
    effectText: 'ฟื้นความล้า -3/wk, ลดเสี่ยงเจ็บ 7%, ความฟิต +4',
  },

  // ==================== 6. VEHICLES (5 items — Net Worth Assets) ====================
  {
    id: 'E_SCOOTER',
    name: 'สกู๊ตเตอร์ไฟฟ้าพับได้ Pro',
    brand: 'VoltRide',
    category: 'VEHICLE',
    icon: '🛴',
    priceThb: 15_000,
    rating: 4.7,
    soldLabel: '3.8K',
    consumable: false,
    resaleRate: 0.5,
    moraleDelta: 4,
    description: 'ขี่ไปสนามซ้อมใกล้บ้านหรือร้านกาแฟได้คล่องตัว ประหยัดเวลา',
    effectText: 'ขวัญกำลังใจ +4, นับเป็นทรัพย์สิน',
  },
  {
    id: 'CARBON_BIKE',
    name: 'จักรยานเสือหมอบคาร์บอน',
    brand: 'Veloce Cycles',
    category: 'VEHICLE',
    icon: '🚲',
    priceThb: 52_000,
    rating: 4.9,
    soldLabel: '1.6K',
    consumable: false,
    resaleRate: 0.65,
    fitnessDelta: 4,
    fatigueBonus: -1,
    trainingXpBonus: 0.02,
    description: 'ปั่นคาร์ดิโอเบาๆ ในวันพัก ช่วยเพิ่มความอึดและฟื้นฟูกล้ามเนื้อ',
    effectText: 'ความฟิต +4, ฟื้นความล้า -1/wk, XP ซ้อม +2%',
  },
  {
    id: 'COMPACT_EV',
    name: 'รถยนต์ไฟฟ้าคอมแพกต์ EV',
    brand: 'NovaDrive',
    category: 'VEHICLE',
    icon: '🚗',
    priceThb: 920_000,
    rating: 4.8,
    soldLabel: '840',
    consumable: false,
    minAge: 18,
    resaleRate: 0.72,
    moraleDelta: 8,
    hypeDelta: 5,
    followersDelta: 800,
    description: 'ขับไปสนามซ้อมอย่างสะดวกสบาย ประหยัดพลังงานและเป็นมิตรกับสิ่งแวดล้อม',
    effectText: 'ขวัญกำลังใจ +8, Hype +5, ผู้ติดตาม +800',
  },
  {
    id: 'LUXURY_SUV',
    name: 'รถ SUV หรูระดับผู้บริหาร',
    brand: 'Veloce Touring',
    category: 'VEHICLE',
    icon: '🚙',
    priceThb: 3_800_000,
    rating: 4.9,
    soldLabel: '430',
    badge: 'ยอดนิยมนักบอล',
    consumable: false,
    minAge: 18,
    resaleRate: 0.76,
    moraleDelta: 10,
    reputationDelta: 2,
    hypeDelta: 9,
    followersDelta: 2_400,
    description: 'รถยอดฮิตของแข้งพรีเมียร์ลีก นั่งนุ่มปลอดภัยพร้อมระบบขับขี่อัตโนมัติ',
    effectText: 'ผู้ติดตาม +2.4K, ชื่อเสียง +2, Hype +9, ทรัพย์สิน',
  },
  {
    id: 'SUPERCAR_V10',
    name: 'ซูเปอร์คาร์เปิดประทุน V10',
    brand: 'Veloce Supercars',
    category: 'VEHICLE',
    icon: '🏎️',
    priceThb: 14_500_000,
    rating: 5.0,
    soldLabel: '120',
    badge: 'ซูเปอร์สตาร์',
    consumable: false,
    minAge: 18,
    resaleRate: 0.8,
    moraleDelta: 14,
    reputationDelta: 5,
    hypeDelta: 18,
    followersDelta: 9_500,
    description: 'ซูเปอร์คาร์ระดับท็อปของวงการ ปาปารัซซี่รุมถ่ายทุกครั้งที่ขับเข้าสนามซ้อม!',
    effectText: 'ผู้ติดตาม +9.5K, ชื่อเสียง +5, Hype +18, ทรัพย์สิน',
  },

  // ==================== 7. ULTRA LUXURY & COLLECTIBLES (5 items) ====================
  {
    id: 'NICHE_PERFUME',
    name: 'น้ำหอม Niche ฝรั่งเศสขวดลิมิเต็ด',
    brand: 'Maison Aurelia',
    category: 'LUXURY',
    icon: '🧴',
    priceThb: 11_500,
    rating: 4.9,
    soldLabel: '1.5K',
    consumable: false,
    resaleRate: 0.3,
    moraleDelta: 5,
    hypeDelta: 4,
    followersDelta: 220,
    description: 'กลิ่นหอมเอกลักษณ์เฉพาะตัว เพิ่มความมั่นใจทุกครั้งที่ให้สัมภาษณ์สื่อ',
    effectText: 'Hype +4, ผู้ติดตาม +220, ขวัญกำลังใจ +5',
  },
  {
    id: 'GOLD_CHAIN_RING',
    name: 'เครื่องประดับทองคำขาว & เพชรแท้',
    brand: 'Aurelia Fine Jewelry',
    category: 'LUXURY',
    icon: '💍',
    priceThb: 380_000,
    rating: 4.9,
    soldLabel: '260',
    consumable: false,
    resaleRate: 0.88,
    moraleDelta: 8,
    reputationDelta: 2,
    hypeDelta: 8,
    followersDelta: 1_900,
    description: 'เครื่องประดับระดับไฮเอนด์เก็บมูลค่าได้ดีเยี่ยมและดึงสายตาสื่อ',
    effectText: 'ผู้ติดตาม +1.9K, ชื่อเสียง +2, Hype +8, ทรัพย์สิน',
  },
  {
    id: 'TOURBILLON_WATCH',
    name: 'นาฬิกา Tourbillon ผลิตเพียง 10 เรือนในโลก',
    brand: 'Chrono Genève Haute',
    category: 'LUXURY',
    icon: '💎',
    priceThb: 4_800_000,
    rating: 5.0,
    soldLabel: '18',
    badge: '1/10 ในโลก',
    consumable: false,
    resaleRate: 0.92,
    moraleDelta: 12,
    reputationDelta: 4,
    hypeDelta: 14,
    followersDelta: 6_000,
    description: 'เรือนเวลาระดับตำนานของนักสะสม มูลค่ามีแต่จะเพิ่มขึ้นตามกาลเวลา',
    effectText: 'ผู้ติดตาม +6K, ชื่อเสียง +4, Hype +14, ทรัพย์สิน',
  },
  {
    id: 'PRIVATE_YACHT',
    name: 'เรือยอชต์ส่วนตัวพักผ่อนทะเลเมดิเตอร์เรเนียน',
    brand: 'Azure Marine',
    category: 'LUXURY',
    icon: '🛥️',
    priceThb: 65_000_000,
    rating: 5.0,
    soldLabel: '9',
    badge: 'มหาเศรษฐี',
    consumable: false,
    minAge: 18,
    resaleRate: 0.85,
    moraleDelta: 16,
    reputationDelta: 7,
    hypeDelta: 22,
    followersDelta: 25_000,
    fatigueBonus: -2,
    description: 'ล่องเรือพักผ่อนหลังจบฤดูกาลอย่างเหนือระดับ ขึ้นหน้าหนึ่งสื่อกีฬาทุกฉบับ!',
    effectText: 'ผู้ติดตาม +25K, ชื่อเสียง +7, ฟื้นล้า -2/wk, ทรัพย์สิน',
  },
  {
    id: 'PRIVATE_JET',
    name: 'เครื่องบินเจ็ตส่วนตัว (Private Jet)',
    brand: 'SkyWing Executive',
    category: 'LUXURY',
    icon: '🛩️',
    priceThb: 280_000_000,
    rating: 5.0,
    soldLabel: '3',
    badge: 'ไอคอนโลก',
    consumable: false,
    minAge: 18,
    resaleRate: 0.88,
    moraleDelta: 20,
    reputationDelta: 10,
    hypeDelta: 30,
    followersDelta: 80_000,
    fatigueBonus: -3,
    description: 'จุดสูงสุดของซูเปอร์สตาร์ลูกหนังโลก เดินทางข้ามทวีปแบบส่วนตัวไร้ความเหนื่อยล้า!',
    effectText: 'ผู้ติดตาม +80K, ชื่อเสียง +10, ฟื้นล้า -3/wk, ทรัพย์สิน',
  },
];

export function getScaledShopPrice(thbAmount, countryId = 'ENG') {
  return Math.max(5, scaleAmountByCurrency(thbAmount, countryId, thbAmount < 3000 ? 5 : 50));
}

/**
 * Deterministic weekly Flash Sale: picks 4 products each week at 20%-25% off!
 */
export function getWeeklyFlashSaleMap(season = 1, week = 1) {
  const seed = season * 131 + week * 37;
  const total = SHOPPING_CATALOG.length;
  const saleMap = {};
  for (let i = 0; i < 4; i++) {
    const idx = (seed + i * 11) % total;
    const item = SHOPPING_CATALOG[idx];
    if (item) {
      saleMap[item.id] = i % 2 === 0 ? 0.2 : 0.25;
    }
  }
  return saleMap;
}

export function getEffectiveShopPrice(item, countryId = 'ENG', season = 1, week = 1) {
  const basePrice = getScaledShopPrice(item.priceThb, countryId);
  const saleMap = getWeeklyFlashSaleMap(season, week);
  const discountRate = saleMap[item.id] || 0;
  const finalPrice =
    discountRate > 0 ? Math.max(5, Math.round(basePrice * (1 - discountRate))) : basePrice;
  return {
    basePrice,
    finalPrice,
    discountRate,
    isFlashSale: discountRate > 0,
  };
}

export const LIFESTYLE_TIERS = [
  {
    id: 'BUDGET',
    name: 'ประหยัดเรียบง่าย',
    english: 'Budget Living',
    weeklyCostThb: 600,
    fatigueBonus: 0,
    fitnessBonus: 0,
    moraleBonus: 0,
    hypeBonus: 0,
    trainingXpBonus: 0,
    description: 'คุมรายจ่ายให้อยู่ในงบประหยัด เหมาะสำหรับเก็บเงินตั้งตัวช่วงเยาวชน',
    perks: ['ค่าครองชีพต่ำสุด', 'เก็บออมเงินได้เร็ว'],
  },
  {
    id: 'COMFORTABLE',
    name: 'สบายตัวสมดุล',
    english: 'Comfortable',
    weeklyCostThb: 1800,
    fatigueBonus: -2,
    fitnessBonus: 1,
    moraleBonus: 1,
    hypeBonus: 0,
    trainingXpBonus: 0.02,
    description: 'กินอยู่ดี พักผ่อนสบาย ฟื้นฟูร่างกายและอารมณ์ได้ดีกว่าปกติเล็กน้อย',
    perks: ['ฟื้นความล้าเพิ่ม -2/สัปดาห์', 'ขวัญกำลังใจ +1/สัปดาห์', 'XP ซ้อม +2%'],
  },
  {
    id: 'PRO_ATHLETE',
    name: 'มาตรฐานนักกีฬาอาชีพ',
    english: 'Pro Athlete Routine',
    weeklyCostThb: 4500,
    fatigueBonus: -4,
    fitnessBonus: 2,
    moraleBonus: 2,
    hypeBonus: 1,
    trainingXpBonus: 0.06,
    description: 'อาหารโภชนาการครบสูตร ฟื้นฟูกล้ามเนื้อและพัฒนาฝีเท้าได้เต็มประสิทธิภาพ',
    perks: ['ฟื้นความล้าเพิ่ม -4/สัปดาห์', 'ความฟิต +2/สัปดาห์', 'XP ซ้อม +6%', 'Media Hype +1/สัปดาห์'],
  },
  {
    id: 'SUPERSTAR',
    name: 'ไลฟ์สไตล์ซูเปอร์สตาร์',
    english: 'Superstar Luxury',
    weeklyCostThb: 12000,
    fatigueBonus: -5,
    fitnessBonus: 3,
    moraleBonus: 3,
    hypeBonus: 3,
    trainingXpBonus: 0.08,
    description: 'คฤหาสน์หรู ดูแลสุขภาพครบวงจร พร้อมสร้างภาพลักษณ์ระดับโลกต่อสื่อมวลชน',
    perks: ['ฟื้นความล้าเพิ่ม -5/สัปดาห์', 'ขวัญกำลังใจ +3/สัปดาห์', 'Media Hype +3/สัปดาห์', 'XP ซ้อม +8%'],
  },
];

export const LIFESTYLE_ITEMS = [
  // ---- โภชนาการ & การกิน (NUTRITION) ----
  {
    id: 'SUPPLEMENT_PLAN',
    name: 'โปรแกรมอาหารเสริม & วิตามินระดับโปร',
    category: 'NUTRITION',
    priceThb: 22000,
    resaleRate: 0,
    trainingXpBonus: 0.03,
    fatigueBonus: -2,
    injuryReduction: 0.06,
    moraleOnBuy: 3,
    hypeOnBuy: 1,
    description: 'จัดชุดเวย์โปรตีน อิเล็กโทรไลต์ และวิตามินฟื้นฟูร่างกายตามตารางแข่ง',
    effectText: 'ฟื้นความล้า -2/สัปดาห์, XP ซ้อม +3%, ลดเสี่ยงเจ็บ 6%',
  },
  {
    id: 'PERSONAL_CHEF',
    name: 'นักโภชนาการ & เชฟส่วนตัว',
    category: 'NUTRITION',
    priceThb: 65000,
    resaleRate: 0,
    trainingXpBonus: 0.04,
    fatigueBonus: -3,
    injuryReduction: 0.12,
    moraleOnBuy: 6,
    hypeOnBuy: 4,
    description: 'วางแผนสารอาหารและคุมแคลอรีทุกมื้อตามโปรแกรมแข่ง ช่วยให้ฟิตเต็มร้อยทุกสัปดาห์',
    effectText: 'ฟื้นความล้า -3/สัปดาห์, ลดเสี่ยงเจ็บ 12%, XP ซ้อม +4%',
  },
  // ---- สุขภาพ & การแพทย์ (HEALTH) ----
  {
    id: 'HOME_GYM',
    name: 'ห้องฟิตเนส & อ่างน้ำแข็งส่วนตัว',
    category: 'HEALTH',
    priceThb: 45000,
    resaleRate: 0.6,
    trainingXpBonus: 0.06,
    fatigueBonus: -3,
    injuryReduction: 0.1,
    moraleOnBuy: 5,
    hypeOnBuy: 3,
    description: 'ฟื้นฟูกล้ามเนื้อด้วย Ice Bath และอุปกรณ์เวทมาตรฐานที่บ้าน',
    effectText: 'ฟื้นความล้า -3/สัปดาห์, XP ซ้อม +6%, ลดเสี่ยงเจ็บ 10%',
  },
  {
    id: 'PRIVATE_PHYSIO',
    name: 'ทีมกายภาพบำบัดส่วนตัว',
    category: 'HEALTH',
    priceThb: 110000,
    resaleRate: 0,
    trainingXpBonus: 0.03,
    fatigueBonus: -4,
    injuryReduction: 0.25,
    moraleOnBuy: 6,
    hypeOnBuy: 5,
    description: 'นวดคลายกล้ามเนื้อ ประคบฟื้นฟู และป้องกันอาการบาดเจ็บระดับพรีเมียม',
    effectText: 'ลดโอกาสบาดเจ็บ 25%, ฟื้นความล้า -4/สัปดาห์',
  },
  {
    id: 'SPORTS_DOCTOR',
    name: 'แพทย์เวชศาสตร์การกีฬาส่วนตัว',
    category: 'HEALTH',
    priceThb: 165000,
    resaleRate: 0,
    trainingXpBonus: 0.02,
    fatigueBonus: -4,
    injuryReduction: 0.28,
    moraleOnBuy: 7,
    hypeOnBuy: 5,
    description: 'ตรวจเช็กค่าเลือด หัวใจ และความสมบูรณ์ของกล้ามเนื้อแบบเจาะลึกทุกสัปดาห์',
    effectText: 'ลดโอกาสบาดเจ็บ 28%, ฟื้นความล้า -4/สัปดาห์',
  },
  {
    id: 'SLEEP_RECOVERY_LAB',
    name: 'ผู้เชี่ยวชาญการนอน & ห้องออกซิเจนบำบัด',
    category: 'HEALTH',
    priceThb: 220000,
    resaleRate: 0.5,
    trainingXpBonus: 0.04,
    fatigueBonus: -5,
    injuryReduction: 0.15,
    moraleOnBuy: 8,
    hypeOnBuy: 6,
    description: 'ตู้ Hyperbaric Oxygen และโปรแกรมคุมคุณภาพการนอนแบบนักเตะระดับโลก',
    effectText: 'ฟื้นความล้า -5/สัปดาห์, ลดเสี่ยงเจ็บ 15%, XP ซ้อม +4%',
  },
  // ---- ฝึกซ้อม & จิตวิทยา (PERFORMANCE) ----
  {
    id: 'PRO_BOOTS',
    name: 'สตั๊ดรุ่นท็อปสั่งตัดพิเศษ',
    category: 'PERFORMANCE',
    priceThb: 12000,
    resaleRate: 0.4,
    trainingXpBonus: 0.05,
    fatigueBonus: 0,
    injuryReduction: 0.05,
    moraleOnBuy: 4,
    hypeOnBuy: 2,
    description: 'น้ำหนักเบา กระชับเท้า ช่วยเร่งพัฒนาทักษะและลดแรงกระแทก',
    effectText: 'XP ซ้อม +5%, ลดเสี่ยงเจ็บ 5%',
  },
  {
    id: 'SPORTS_PSYCHOLOGIST',
    name: 'นักจิตวิทยาการกีฬาส่วนตัว',
    category: 'PERFORMANCE',
    priceThb: 75000,
    resaleRate: 0,
    trainingXpBonus: 0.04,
    fatigueBonus: -2,
    injuryReduction: 0.05,
    moraleOnBuy: 12,
    hypeOnBuy: 3,
    description: 'ฝึกสมาธิ ความนิ่งภายใต้แรงกดดัน และรักษาขวัญกำลังใจในเกมใหญ่',
    effectText: 'Morale +12, XP ซ้อม +4%, ฟื้นความล้า -2/สัปดาห์',
  },
  {
    id: 'STRENGTH_COACH',
    name: 'โค้ชฟิตเนส & สปีดส่วนตัว',
    category: 'PERFORMANCE',
    priceThb: 85000,
    resaleRate: 0,
    trainingXpBonus: 0.09,
    fatigueBonus: 0,
    injuryReduction: 0.08,
    moraleOnBuy: 5,
    hypeOnBuy: 4,
    description: 'ติวเข้มการออกตัว ความคล่องตัว และความแข็งแกร่งเฉพาะตำแหน่งนอกเวลาซ้อมสโมสร',
    effectText: 'XP ซ้อม +9%, ลดเสี่ยงเจ็บ 8%',
  },
  {
    id: 'VIDEO_ANALYST',
    name: 'นักวิเคราะห์วิดีโอ & แท็กติกส่วนตัว',
    category: 'PERFORMANCE',
    priceThb: 95000,
    resaleRate: 0,
    trainingXpBonus: 0.08,
    fatigueBonus: 0,
    injuryReduction: 0,
    moraleOnBuy: 5,
    hypeOnBuy: 4,
    description: 'เจาะลึกคลิปคู่แข่งและตำแหน่งการยืน ช่วยพัฒนาทักษะและการตัดสินใจไวขึ้น',
    effectText: 'XP ซ้อม +8%, Morale +5',
  },
  // ---- ภาพลักษณ์ & PR ส่วนตัว (PR_MEDIA / ASSET) ----
  {
    id: 'PR_SOCIAL_MANAGER',
    name: 'ทีมดูแลภาพลักษณ์ & โซเชียลส่วนตัว',
    category: 'PR_MEDIA',
    priceThb: 120000,
    resaleRate: 0,
    trainingXpBonus: 0,
    fatigueBonus: -1,
    injuryReduction: 0,
    moraleOnBuy: 8,
    hypeOnBuy: 18,
    description: 'ดูแลสื่อ ปั้นคอนเทนต์ และบริหารภาพลักษณ์ให้แบรนด์สปอนเซอร์จับตามอง',
    effectText: 'Media Hype +18, Morale +8',
  },
  {
    id: 'SPORTS_CAR',
    name: 'รถสปอร์ตคูเป้สมรรถนะสูง',
    category: 'ASSET',
    priceThb: 280000,
    resaleRate: 0.72,
    trainingXpBonus: 0,
    fatigueBonus: -1,
    injuryReduction: 0,
    moraleOnBuy: 10,
    hypeOnBuy: 12,
    description: 'เพิ่มความสุขและภาพลักษณ์นักเตะดาวเด่นให้สื่อและสปอนเซอร์จับตา',
    effectText: 'Morale +10, Media Hype +12, มูลค่าทรัพย์สินสะสม',
  },
  {
    id: 'LUXURY_CONDO',
    name: 'เพนท์เฮาส์ใจกลางเมือง',
    category: 'ASSET',
    priceThb: 750000,
    resaleRate: 0.9,
    trainingXpBonus: 0.02,
    fatigueBonus: -4,
    injuryReduction: 0.05,
    moraleOnBuy: 14,
    hypeOnBuy: 15,
    description: 'ที่พักส่วนตัวเงียบสงบ วิวเมือง เพิ่มคุณภาพการนอนหลับและมูลค่าสุทธิ',
    effectText: 'ฟื้นความล้า -4/สัปดาห์, Morale +14, Media Hype +15',
  },
];

export const INVESTMENT_PRODUCTS = [
  {
    id: 'FIXED_BOND',
    name: 'พันธบัตร & เงินฝากดอกเบี้ยสูง',
    shortName: 'พันธบัตร',
    riskLevel: 'ต่ำมาก',
    riskTone: 'emerald',
    minUnitThb: 5000,
    weeklyYieldMin: 0.003,
    weeklyYieldMax: 0.005,
    payoutMode: 'COMPOUND', // compounds into portfolio value
    description: 'ความเสี่ยงต่ำมาก เงินต้นมั่นคง เติบโตสม่ำเสมอทุกสัปดาห์',
  },
  {
    id: 'GLOBAL_INDEX',
    name: 'กองทุนดัชนีหุ้นโลก (Global ETF)',
    shortName: 'กองทุนดัชนี',
    riskLevel: 'ปานกลาง',
    riskTone: 'sky',
    minUnitThb: 10000,
    weeklyYieldMin: -0.014,
    weeklyYieldMax: 0.028,
    payoutMode: 'COMPOUND',
    description: 'กระจายลงทุนบริษัทชั้นนำทั่วโลก ผันผวนระยะสั้นแต่ผลตอบแทนระยะยาวดี',
  },
  {
    id: 'RENTAL_PROPERTY',
    name: 'อสังหาริมทรัพย์ให้เช่า',
    shortName: 'อสังหาฯ',
    riskLevel: 'ต่ำ–กลาง',
    riskTone: 'teal',
    minUnitThb: 50000,
    weeklyYieldMin: 0.006,
    weeklyYieldMax: 0.012,
    payoutMode: 'CASH_DIVIDEND', // pays weekly cash into wallet!
    description: 'รับค่าเช่าเป็น Passive Income เข้ากระเป๋าทุกสัปดาห์ พร้อมมูลค่าที่ดินมั่นคง',
  },
  {
    id: 'SPORTS_TECH_STOCK',
    name: 'หุ้นเทคโนโลยี & แบรนด์กีฬา',
    shortName: 'หุ้นเทคฯ',
    riskLevel: 'สูง',
    riskTone: 'amber',
    minUnitThb: 15000,
    weeklyYieldMin: -0.045,
    weeklyYieldMax: 0.068,
    payoutMode: 'COMPOUND',
    description: 'โอกาสทำกำไรสูงมากในตลาดขาขึ้น แต่มีความผันผวนสูงกว่ากองทุนทั่วไป',
  },
  {
    id: 'PERSONAL_BRAND',
    name: 'ธุรกิจอะคาเดมี่ & แบรนด์กีฬาส่วนตัว',
    shortName: 'ธุรกิจส่วนตัว',
    riskLevel: 'กลาง–สูง',
    riskTone: 'violet',
    minUnitThb: 120000,
    weeklyYieldMin: 0.01,
    weeklyYieldMax: 0.022,
    payoutMode: 'CASH_DIVIDEND',
    minHype: 30,
    description: 'ต่อยอดชื่อเสียงนักฟุตบอลเป็นธุรกิจสร้างกระแสเงินสดรายสัปดาห์ (ต้องมี Media Hype ≥ 30)',
  },
];

export function createInitialLifestyleState() {
  return {
    tierId: 'BUDGET',
    currentHouseId: 'YOUTH_DORM',
    ownedHouses: ['YOUTH_DORM'],
    ownedItems: [],
    ownedShopItems: [],
    shopPurchaseCounts: {},
    investments: {}, // { [productId]: { invested: number, currentValue: number, totalDividends: number, lastReturnPct: number } }
    totalPassiveIncomeEarned: 0,
    lastWeeklyCashflow: {
      livingCost: 0,
      passiveIncome: 0,
      portfolioDelta: 0,
      marketMood: 'NEUTRAL',
    },
  };
}

export function ensureLifestyleState(player) {
  const base = createInitialLifestyleState();
  if (!player?.lifestyle) return base;
  const ownedHouses = Array.isArray(player.lifestyle.ownedHouses) && player.lifestyle.ownedHouses.length > 0
    ? Array.from(new Set(['YOUTH_DORM', ...player.lifestyle.ownedHouses]))
    : ['YOUTH_DORM'];
  const currentHouseId = ownedHouses.includes(player.lifestyle.currentHouseId)
    ? player.lifestyle.currentHouseId
    : 'YOUTH_DORM';
  return {
    ...base,
    ...player.lifestyle,
    currentHouseId,
    ownedHouses,
    ownedItems: Array.isArray(player.lifestyle.ownedItems) ? player.lifestyle.ownedItems : [],
    ownedShopItems: Array.isArray(player.lifestyle.ownedShopItems) ? player.lifestyle.ownedShopItems : [],
    shopPurchaseCounts:
      player.lifestyle.shopPurchaseCounts && typeof player.lifestyle.shopPurchaseCounts === 'object'
        ? player.lifestyle.shopPurchaseCounts
        : {},
    investments:
      player.lifestyle.investments && typeof player.lifestyle.investments === 'object'
        ? player.lifestyle.investments
        : {},
    lastWeeklyCashflow: {
      ...base.lastWeeklyCashflow,
      ...(player.lifestyle.lastWeeklyCashflow || {}),
    },
  };
}

export function getScaledPrice(thbAmount, countryId = 'ENG') {
  return scaleAmountByCurrency(thbAmount, countryId, 50);
}

export function getLifestyleTier(tierId) {
  return LIFESTYLE_TIERS.find((t) => t.id === tierId) || LIFESTYLE_TIERS[0];
}

/**
 * Computes combined passive bonuses from current lifestyle tier + owned items.
 */
/**
 * Evaluates the Personal Staff Market Quality based on the league's region,
 * tier, and competition intensity. Higher-intensity leagues offer stronger
 * (and pricier) specialists; lower-intensity leagues have modest local staff.
 */
export function getStaffMarketQuality(league = null, country = null) {
  const conf = country?.confederation || league?.confederation || 'AFC';
  const tier = league?.tier ?? 1;
  const isYouth = league?.type === 'YOUTH';
  const countryId = country?.id || league?.country_id || 'THA';

  // 1. World-Class Tier: Top European Division 1 (Premier League, La Liga, Serie A, Bundesliga, Ligue 1)
  if (conf === 'UEFA' && !isYouth && tier === 1) {
    return {
      id: 'WORLD_CLASS',
      label: 'ระดับโลก (World-Class)',
      stars: 5,
      qualityMult: 1.35,
      priceMult: 1.3,
      badgeTone: 'bg-amber-400/20 text-amber-200 border-amber-400/45',
    };
  }

  // 2. Elite Pro Tier: UEFA Div 2, CONMEBOL Div 1, Top AFC Div 1 (JPN/KOR/SAU), CONCACAF Div 1
  if (
    (conf === 'UEFA' && !isYouth && tier === 2) ||
    (conf === 'CONMEBOL' && !isYouth && tier === 1) ||
    (conf === 'CONCACAF' && !isYouth && tier === 1) ||
    (conf === 'AFC' && !isYouth && tier === 1 && ['JPN', 'KOR', 'SAU'].includes(countryId))
  ) {
    return {
      id: 'ELITE_PRO',
      label: 'ระดับโปรชั้นนำ (Elite Pro)',
      stars: 4,
      qualityMult: 1.15,
      priceMult: 1.1,
      badgeTone: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/45',
    };
  }

  // 3. Standard Pro Tier: UEFA Youth Academies, Other Senior Leagues (Thai League 1, CAF Div 1, Div 2/3)
  if ((conf === 'UEFA' && isYouth) || (!isYouth && conf !== 'OFC')) {
    return {
      id: 'STANDARD_PRO',
      label: 'ระดับอาชีพมาตรฐาน (Standard)',
      stars: 3,
      qualityMult: 1.0,
      priceMult: 1.0,
      badgeTone: 'bg-sky-400/20 text-sky-200 border-sky-400/45',
    };
  }

  // 4. Local / Developing Tier: Non-UEFA Youth Leagues & OFC
  return {
    id: 'DEVELOPING',
    label: 'ระดับท้องถิ่น (Developing)',
    stars: 2,
    qualityMult: 0.75,
    priceMult: 0.85,
    badgeTone: 'bg-slate-400/20 text-slate-200 border-slate-400/40',
  };
}

/**
 * Computes regional price and league-scaled performance stats for a personal staff/gear item.
 */
export function getRegionalStaffItemStats(item, league = null, country = null) {
  const countryId = country?.id || league?.country_id || 'ENG';
  const market = getStaffMarketQuality(league, country);
  const price = getScaledPrice(Math.round((item.priceThb || 0) * market.priceMult), countryId);
  const trainingXpBonus = Number(((item.trainingXpBonus || 0) * market.qualityMult).toFixed(3));
  const fatigueBonus =
    item.fatigueBonus < 0
      ? Math.min(-1, Math.round(item.fatigueBonus * market.qualityMult))
      : 0;
  const injuryReduction = Number(((item.injuryReduction || 0) * market.qualityMult).toFixed(3));

  const parts = [];
  if (trainingXpBonus > 0) parts.push(`XP ซ้อม +${Math.round(trainingXpBonus * 100)}%`);
  if (fatigueBonus < 0) parts.push(`ฟื้นความล้า ${fatigueBonus}/สัปดาห์`);
  if (injuryReduction > 0) parts.push(`ลดเสี่ยงเจ็บ ${Math.round(injuryReduction * 100)}%`);
  if (item.moraleOnBuy > 0 && parts.length < 3) parts.push(`Morale +${item.moraleOnBuy}`);
  if (item.hypeOnBuy >= 8) parts.push(`Media Hype +${item.hypeOnBuy}`);

  return {
    market,
    price,
    trainingXpBonus,
    fatigueBonus,
    injuryReduction,
    effectText: parts.length > 0 ? parts.join(', ') : item.effectText,
  };
}

/**
 * Converts a monetary amount between two country currencies using CURRENCY_SCALES.
 */
export function convertCurrencyAmount(amount, fromCountryId, toCountryId) {
  if (!amount || fromCountryId === toCountryId) return Math.round(amount || 0);
  const fromC = getCountryById(fromCountryId || 'THA');
  const toC = getCountryById(toCountryId || 'THA');
  const fromScale = CURRENCY_SCALES[fromC?.currency] ?? CURRENCY_SCALES[fromC?.id] ?? 1;
  const toScale = CURRENCY_SCALES[toC?.currency] ?? CURRENCY_SCALES[toC?.id] ?? 1;
  if (!fromScale || fromScale === toScale) return Math.round(amount);
  return Math.max(0, Math.round((amount / fromScale) * toScale));
}

/**
 * Automatically converts player cash + entire investment portfolio when transferring across countries.
 */
export function convertPlayerFinancesForCountry(player, fromCountryId, toCountryId) {
  if (!player || !fromCountryId || !toCountryId || fromCountryId === toCountryId) {
    return { updatedPlayer: player, converted: false };
  }
  const ls = ensureLifestyleState(player);
  const convertedMoney = convertCurrencyAmount(player.money || 0, fromCountryId, toCountryId);

  const nextInvestments = {};
  for (const [prodId, pos] of Object.entries(ls.investments || {})) {
    if (!pos) continue;
    nextInvestments[prodId] = {
      ...pos,
      principal: convertCurrencyAmount(pos.principal || 0, fromCountryId, toCountryId),
      currentValue: convertCurrencyAmount(pos.currentValue || 0, fromCountryId, toCountryId),
      totalDividends: convertCurrencyAmount(pos.totalDividends || 0, fromCountryId, toCountryId),
      lastYield: convertCurrencyAmount(pos.lastYield || 0, fromCountryId, toCountryId),
    };
  }

  return {
    converted: true,
    oldMoney: player.money || 0,
    newMoney: convertedMoney,
    updatedPlayer: {
      ...player,
      money: convertedMoney,
      lifestyle: {
        ...ls,
        investments: nextInvestments,
      },
    },
  };
}

/**
 * Releases all hired personal staff when transferring to a different league
 * so the player must recruit new local/regional staff in the new league.
 */
export function clearPersonalStaffOnLeagueTransfer(player) {
  if (!player) return { updatedPlayer: player, clearedCount: 0 };
  const ls = ensureLifestyleState(player);
  const clearedCount = ls.ownedItems.length;
  if (clearedCount === 0) return { updatedPlayer: player, clearedCount: 0 };

  return {
    clearedCount,
    updatedPlayer: {
      ...player,
      lifestyle: {
        ...ls,
        ownedItems: [],
        staffQualityMult: 1.0,
      },
    },
  };
}

export function getLifestyleBonuses(player) {
  const ls = ensureLifestyleState(player);
  const house = getHouseById(ls.currentHouseId);
  const staffMult = typeof ls.staffQualityMult === 'number' ? ls.staffQualityMult : 1.0;
  let fatigueBonus = house.fatigueBonus || 0;
  let fitnessBonus = house.fitnessBonus || 0;
  let moraleBonus = house.moraleBonus || 0;
  let hypeBonus = house.hypeBonus || 0;
  let trainingXpBonus = house.trainingXpBonus || 0;
  let injuryReduction = house.injuryReduction || 0;

  for (const itemId of ls.ownedItems) {
    const item = LIFESTYLE_ITEMS.find((i) => i.id === itemId);
    if (!item) continue;
    fatigueBonus += item.fatigueBonus < 0 ? Math.min(-1, Math.round(item.fatigueBonus * staffMult)) : 0;
    trainingXpBonus += (item.trainingXpBonus || 0) * staffMult;
    injuryReduction += (item.injuryReduction || 0) * staffMult;
  }

  for (const shopId of ls.ownedShopItems) {
    const item = SHOPPING_CATALOG.find((i) => i.id === shopId);
    if (!item) continue;
    fatigueBonus += item.fatigueBonus || 0;
    trainingXpBonus += item.trainingXpBonus || 0;
    injuryReduction += item.injuryReduction || 0;
  }

  return {
    fatigueBonus,
    fitnessBonus,
    moraleBonus,
    hypeBonus,
    trainingXpBonus: Math.min(0.4, Number(trainingXpBonus.toFixed(2))),
    injuryReduction: Math.min(0.5, Number(injuryReduction.toFixed(2))),
  };
}

export function calculateNetWorth(player, countryId = 'ENG') {
  const ls = ensureLifestyleState(player);
  const cash = Math.max(0, Math.round(player?.money || 0));

  let portfolioValue = 0;
  for (const pos of Object.values(ls.investments)) {
    portfolioValue += Math.max(0, Math.round(pos?.currentValue || 0));
  }

  let assetsValue = 0;
  for (const houseId of ls.ownedHouses) {
    const house = HOUSING_CATALOG.find((h) => h.id === houseId);
    if (house && house.priceThb > 0 && house.resaleRate > 0) {
      assetsValue += Math.round(getScaledPrice(house.priceThb, countryId) * house.resaleRate);
    }
  }
  for (const itemId of ls.ownedItems) {
    const item = LIFESTYLE_ITEMS.find((i) => i.id === itemId);
    if (item && item.resaleRate > 0) {
      assetsValue += Math.round(getScaledPrice(item.priceThb, countryId) * item.resaleRate);
    }
  }
  for (const shopId of ls.ownedShopItems) {
    const item = SHOPPING_CATALOG.find((i) => i.id === shopId);
    if (item && !item.consumable && item.resaleRate > 0) {
      assetsValue += Math.round(getScaledShopPrice(item.priceThb, countryId) * item.resaleRate);
    }
  }

  return {
    cash,
    portfolioValue,
    assetsValue,
    totalNetWorth: cash + portfolioValue + assetsValue,
  };
}

/**
 * Buy a new house (or move into an already-owned house).
 */
export function buyOrMoveHouse(player, houseId, countryId = 'ENG') {
  const house = HOUSING_CATALOG.find((h) => h.id === houseId);
  if (!house) return { ok: false, reason: 'ไม่พบข้อมูลบ้านนี้' };

  const ls = ensureLifestyleState(player);
  const alreadyOwned = ls.ownedHouses.includes(house.id);

  if (alreadyOwned) {
    if (ls.currentHouseId === house.id) {
      return { ok: false, reason: 'คุณพักอาศัยอยู่ในบ้านหลังนี้อยู่แล้ว' };
    }
    return {
      ok: true,
      action: 'MOVED',
      house,
      price: 0,
      updatedPlayer: {
        ...player,
        lifestyle: {
          ...ls,
          currentHouseId: house.id,
        },
      },
    };
  }

  const price = house.priceThb > 0 ? getScaledPrice(house.priceThb, countryId) : 0;
  if ((player.money || 0) < price) {
    return { ok: false, reason: 'เงินสดไม่เพียงพอสำหรับซื้อบ้านหลังนี้' };
  }

  return {
    ok: true,
    action: 'BOUGHT',
    house,
    price,
    updatedPlayer: {
      ...player,
      money: Math.max(0, Math.round((player.money || 0) - price)),
      morale: clamp((player.morale ?? 75) + Math.min(12, 3 + house.moraleBonus * 2), 0, 100),
      media_hype: clamp((player.media_hype ?? 15) + house.hypeBonus * 2, 0, 100),
      lifestyle: {
        ...ls,
        currentHouseId: house.id,
        ownedHouses: [...ls.ownedHouses, house.id],
      },
    },
  };
}

/**
 * Processes weekly living expenses, investment market movements, passive cash dividends,
 * and lifestyle wellness effects. Called during advanceWeek().
 */
export function processWeeklyFinances(player, countryId = 'ENG') {
  const ls = ensureLifestyleState(player);
  const currentHouse = getHouseById(ls.currentHouseId);
  const bonuses = getLifestyleBonuses(player);
  const country = getCountryById(countryId);
  const sym = country?.currency_symbol || '£';

  // 1. Weekly housing upkeep & living cost
  const livingCost = getScaledUpkeep(currentHouse.weeklyUpkeepThb, countryId);

  // 2. Market mood for this week (-1 bear, 0 neutral, +1 bull)
  const moodRoll = Math.random();
  const marketMood = moodRoll > 0.62 ? 'BULL' : moodRoll < 0.28 ? 'BEAR' : 'NEUTRAL';
  const moodBias = marketMood === 'BULL' ? 0.004 : marketMood === 'BEAR' ? -0.004 : 0;

  let passiveIncome = 0;
  let portfolioDelta = 0;
  const nextInvestments = {};

  for (const [productId, holding] of Object.entries(ls.investments)) {
    if (!holding || (holding.currentValue || 0) <= 0) continue;
    const product = INVESTMENT_PRODUCTS.find((p) => p.id === productId);
    if (!product) continue;

    const rawRate =
      product.weeklyYieldMin +
      Math.random() * (product.weeklyYieldMax - product.weeklyYieldMin) +
      (product.id === 'FIXED_BOND' ? 0 : moodBias);

    // Extra boost for personal brand when media hype & followers are high
    const followerBoost = Math.min(0.6, Math.log10(Math.max(100, player.followers || 250)) * 0.08);
    const hypeMultiplier =
      product.id === 'PERSONAL_BRAND'
        ? 1 + ((player.media_hype || 15) / 100) * 0.35 + followerBoost
        : 1;

    const effectiveRate = rawRate * hypeMultiplier;

    if (product.payoutMode === 'CASH_DIVIDEND') {
      const dividend = Math.max(0, Math.round(holding.currentValue * Math.max(0.002, effectiveRate)));
      passiveIncome += dividend;
      // Property/business slowly appreciates ~0.15% per week
      const appreciation = Math.round(holding.currentValue * 0.0015);
      portfolioDelta += appreciation;
      nextInvestments[productId] = {
        ...holding,
        currentValue: Math.max(0, holding.currentValue + appreciation),
        totalDividends: (holding.totalDividends || 0) + dividend,
        lastReturnPct: Number((effectiveRate * 100).toFixed(2)),
      };
    } else {
      const change = Math.round(holding.currentValue * effectiveRate);
      const nextVal = Math.max(0, holding.currentValue + change);
      portfolioDelta += nextVal - holding.currentValue;
      nextInvestments[productId] = {
        ...holding,
        currentValue: nextVal,
        lastReturnPct: Number((effectiveRate * 100).toFixed(2)),
      };
    }
  }

  let nextMoney = Math.round((player.money || 0) + passiveIncome - livingCost);
  let downgradedToBudget = false;
  let nextTierId = ls.tierId;

  // Auto-downgrade lifestyle if player runs out of cash
  if (nextMoney < 0 && ls.tierId !== 'BUDGET') {
    nextTierId = 'BUDGET';
    downgradedToBudget = true;
  }
  nextMoney = Math.max(0, nextMoney);

  const updatedPlayer = {
    ...player,
    money: nextMoney,
    fatigue: clamp((player.fatigue ?? 15) + bonuses.fatigueBonus, 0, 100),
    fitness: clamp((player.fitness ?? 90) + bonuses.fitnessBonus, 15, 100),
    morale: clamp((player.morale ?? 75) + bonuses.moraleBonus, 0, 100),
    media_hype: clamp((player.media_hype ?? 15) + bonuses.hypeBonus, 0, 100),
    lifestyle: {
      ...ls,
      tierId: nextTierId,
      investments: nextInvestments,
      totalPassiveIncomeEarned: (ls.totalPassiveIncomeEarned || 0) + passiveIncome,
      lastWeeklyCashflow: {
        livingCost,
        passiveIncome,
        portfolioDelta,
        marketMood,
      },
    },
  };

  const events = [];
  if (passiveIncome > 0) {
    events.push(
      `💹 รายได้จากการลงทุน (Passive Income) +${sym}${passiveIncome.toLocaleString('th-TH')} | ค่าครองชีพ -${sym}${livingCost.toLocaleString('th-TH')}`
    );
  }
  if (downgradedToBudget) {
    events.push('⚠️ เงินสดไม่พอสำหรับไลฟ์สไตล์ปัจจุบัน ระบบปรับระดับการใช้ชีวิตกลับเป็น "ประหยัดเรียบง่าย" อัตโนมัติ');
  }

  return {
    updatedPlayer,
    livingCost,
    passiveIncome,
    portfolioDelta,
    events,
  };
}

/**
 * Buy a lifestyle item/staff upgrade (scaled by current league & regional staff market quality).
 */
export function purchaseLifestyleItem(player, itemId, countryId = 'ENG', league = null) {
  const item = LIFESTYLE_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'ไม่พบรายการที่เลือก' };

  const ls = ensureLifestyleState(player);
  if (ls.ownedItems.includes(item.id)) {
    return { ok: false, reason: 'คุณมีรายการนี้แล้ว' };
  }

  const country = getCountryById(countryId);
  const regional = getRegionalStaffItemStats(item, league, country);
  const price = regional.price;
  if ((player.money || 0) < price) {
    return { ok: false, reason: 'เงินสดไม่เพียงพอ' };
  }

  const updatedPlayer = {
    ...player,
    money: Math.max(0, Math.round(player.money - price)),
    morale: clamp((player.morale ?? 75) + (item.moraleOnBuy || 0), 0, 100),
    media_hype: clamp((player.media_hype ?? 15) + (item.hypeOnBuy || 0), 0, 100),
    lifestyle: {
      ...ls,
      ownedItems: [...ls.ownedItems, item.id],
      staffQualityMult: regional.market.qualityMult,
    },
  };

  return {
    ok: true,
    item: { ...item, effectText: regional.effectText },
    price,
    market: regional.market,
    updatedPlayer,
  };
}

/**
 * Evaluates realistic purchase limits (age gate, weekly quota, season quota, permanent ownership).
 */
export function getShoppingItemLimitStatus(player, item, season = 1, week = 1) {
  if (!player || !item) return { allowed: false, reason: 'ไม่พบสินค้า', limitLabel: '' };
  const ls = ensureLifestyleState(player);

  if (item.minAge && (player.age || 16) < item.minAge) {
    return {
      allowed: false,
      lockedByAge: true,
      reason: `ต้องอายุ ${item.minAge} ปีขึ้นไป`,
      limitLabel: `ปลดล็อกอายุ ${item.minAge}+`,
    };
  }

  if (!item.consumable && ls.ownedShopItems.includes(item.id)) {
    return {
      allowed: false,
      owned: true,
      reason: 'เป็นเจ้าของแล้ว',
      limitLabel: 'อยู่ในคลังแล้ว',
    };
  }

  const weekKey = `S${season}W${week}`;
  const weeklyCounts = ls.weeklyShopUsage?.weekKey === weekKey ? ls.weeklyShopUsage.counts || {} : {};
  const seasonCounts = ls.seasonShopUsage?.season === season ? ls.seasonShopUsage.counts || {} : {};

  if (item.weeklyLimit) {
    const used = weeklyCounts[item.id] || 0;
    const remaining = Math.max(0, item.weeklyLimit - used);
    if (remaining <= 0) {
      return {
        allowed: false,
        quotaReached: true,
        reason: `ซื้อครบ ${item.weeklyLimit} ครั้งในสัปดาห์นี้แล้ว`,
        limitLabel: `ครบโควตา (${used}/${item.weeklyLimit} สัปดาห์นี้)`,
      };
    }
    return {
      allowed: true,
      remaining,
      limitLabel: `เหลือ ${remaining}/${item.weeklyLimit} สัปดาห์นี้`,
    };
  }

  if (item.seasonLimit) {
    const used = seasonCounts[item.id] || 0;
    const remaining = Math.max(0, item.seasonLimit - used);
    if (remaining <= 0) {
      return {
        allowed: false,
        quotaReached: true,
        reason: `ซื้อครบ ${item.seasonLimit} ครั้งในฤดูกาลนี้แล้ว`,
        limitLabel: `ครบโควตา (${used}/${item.seasonLimit} ฤดูกาลนี้)`,
      };
    }
    return {
      allowed: true,
      remaining,
      limitLabel: `เหลือ ${remaining}/${item.seasonLimit} ฤดูกาลนี้`,
    };
  }

  return {
    allowed: true,
    limitLabel: item.consumable ? 'ใช้ทันที' : 'ของสะสมถาวร',
  };
}

/**
 * Purchase a general shopping item (consumable or collectible) with realistic limits.
 */
export function purchaseShoppingItem(player, itemId, countryId = 'ENG', season = 1, week = 1) {
  const item = SHOPPING_CATALOG.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'ไม่พบสินค้านี้' };

  const limitCheck = getShoppingItemLimitStatus(player, item, season, week);
  if (!limitCheck.allowed) {
    return { ok: false, reason: limitCheck.reason };
  }

  const ls = ensureLifestyleState(player);
  const price = getScaledShopPrice(item.priceThb, countryId);
  if ((player.money || 0) < price) {
    return { ok: false, reason: 'เงินสดไม่เพียงพอสำหรับซื้อสินค้านี้' };
  }

  const prevCount = ls.shopPurchaseCounts[item.id] || 0;
  const nextOwnedShopItems = item.consumable
    ? ls.ownedShopItems
    : [...ls.ownedShopItems, item.id];

  const weekKey = `S${season}W${week}`;
  const prevWeeklyCounts =
    ls.weeklyShopUsage?.weekKey === weekKey ? ls.weeklyShopUsage.counts || {} : {};
  const prevSeasonCounts =
    ls.seasonShopUsage?.season === season ? ls.seasonShopUsage.counts || {} : {};

  const updatedPlayer = {
    ...player,
    money: Math.max(0, Math.round((player.money || 0) - price)),
    fatigue: clamp((player.fatigue ?? 15) + (item.fatigueDelta || 0), 0, 100),
    fitness: clamp((player.fitness ?? 85) + (item.fitnessDelta || 0), 15, 100),
    morale: clamp((player.morale ?? 75) + (item.moraleDelta || 0), 0, 100),
    team_chemistry: clamp((player.team_chemistry ?? 65) + (item.chemistryDelta || 0), 0, 100),
    media_hype: clamp((player.media_hype ?? 15) + (item.hypeDelta || 0), 0, 100),
    reputation: clamp((player.reputation ?? 12) + (item.reputationDelta || 0), 0, 100),
    followers: Math.max(50, Math.round((player.followers ?? 250) + (item.followersDelta || 0))),
    lifestyle: {
      ...ls,
      ownedShopItems: nextOwnedShopItems,
      shopPurchaseCounts: {
        ...ls.shopPurchaseCounts,
        [item.id]: prevCount + 1,
      },
      weeklyShopUsage: {
        weekKey,
        counts: {
          ...prevWeeklyCounts,
          [item.id]: (prevWeeklyCounts[item.id] || 0) + 1,
        },
      },
      seasonShopUsage: {
        season,
        counts: {
          ...prevSeasonCounts,
          [item.id]: (prevSeasonCounts[item.id] || 0) + 1,
        },
      },
    },
  };

  return { ok: true, item, price, updatedPlayer };
}

/**
 * Batch checkout for an E-Commerce shopping cart: [{ itemId, qty }]
 */
export function purchaseShoppingCart(player, cartItems = [], countryId = 'ENG', season = 1, week = 1) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    return { ok: false, reason: 'ตะกร้าสินค้าว่างเปล่า' };
  }

  let workingPlayer = player;
  let totalSpent = 0;
  let totalItemsBought = 0;

  // Pre-calculate total cost to validate before mutating
  let expectedTotal = 0;
  const lsCheck = ensureLifestyleState(player);
  const seenNonConsumable = new Set(lsCheck.ownedShopItems);

  for (const entry of cartItems) {
    const item = SHOPPING_CATALOG.find((i) => i.id === entry.itemId);
    if (!item) continue;
    const qty = item.consumable ? Math.max(1, Math.min(20, Math.round(entry.qty || 1))) : 1;
    if (!item.consumable && seenNonConsumable.has(item.id)) continue;
    if (!item.consumable) seenNonConsumable.add(item.id);
    const { finalPrice } = getEffectiveShopPrice(item, countryId, season, week);
    expectedTotal += finalPrice * qty;
  }

  if (expectedTotal <= 0) {
    return { ok: false, reason: 'ไม่มีรายการที่สามารถชำระเงินได้ในตะกร้า' };
  }
  if ((player.money || 0) < expectedTotal) {
    return { ok: false, reason: 'เงินสดไม่เพียงพอสำหรับชำระเงินทั้งตะกร้า' };
  }

  for (const entry of cartItems) {
    const item = SHOPPING_CATALOG.find((i) => i.id === entry.itemId);
    if (!item) continue;
    const qty = item.consumable ? Math.max(1, Math.min(20, Math.round(entry.qty || 1))) : 1;
    for (let i = 0; i < qty; i++) {
      const res = purchaseShoppingItem(workingPlayer, item.id, countryId, season, week);
      if (res.ok) {
        workingPlayer = res.updatedPlayer;
        totalSpent += res.price;
        totalItemsBought += 1;
      }
    }
  }

  return {
    ok: totalItemsBought > 0,
    totalSpent,
    totalItemsBought,
    updatedPlayer: workingPlayer,
  };
}

/**
 * Invest money into an investment product.
 */
export function investInProduct(player, productId, amount, countryId = 'ENG') {
  if (!player || (player.age || 16) < INVESTMENT_MIN_AGE) {
    return { ok: false, reason: 'ต้องมีอายุครบ 18 ปีบริบูรณ์จึงจะเปิดพอร์ตลงทุนได้' };
  }

  const product = INVESTMENT_PRODUCTS.find((p) => p.id === productId);
  if (!product) return { ok: false, reason: 'ไม่พบสินทรัพย์ลงทุน' };

  if (product.minHype && (player.media_hype || 0) < product.minHype) {
    return { ok: false, reason: `ต้องมี Media Hype อย่างน้อย ${product.minHype}` };
  }

  const minUnit = getScaledPrice(product.minUnitThb, countryId);
  const investAmt = Math.round(amount || minUnit);
  if (investAmt < minUnit) {
    return { ok: false, reason: 'จำนวนเงินต่ำกว่าขั้นต่ำที่กำหนด' };
  }
  if ((player.money || 0) < investAmt) {
    return { ok: false, reason: 'เงินสดไม่เพียงพอสำหรับการลงทุน' };
  }

  const ls = ensureLifestyleState(player);
  const prev = ls.investments[productId] || {
    invested: 0,
    currentValue: 0,
    totalDividends: 0,
    lastReturnPct: 0,
  };

  const updatedPlayer = {
    ...player,
    money: Math.max(0, Math.round(player.money - investAmt)),
    lifestyle: {
      ...ls,
      investments: {
        ...ls.investments,
        [productId]: {
          ...prev,
          invested: prev.invested + investAmt,
          currentValue: prev.currentValue + investAmt,
        },
      },
    },
  };

  return { ok: true, product, amount: investAmt, updatedPlayer };
}

/**
 * Withdraw / sell part or all of an investment product back into cash.
 */
export function withdrawFromProduct(player, productId, ratio = 1) {
  const ls = ensureLifestyleState(player);
  const holding = ls.investments[productId];
  if (!holding || holding.currentValue <= 0) {
    return { ok: false, reason: 'ยังไม่มีเงินลงทุนในสินทรัพย์นี้' };
  }

  const clampedRatio = Math.max(0.1, Math.min(1, ratio));
  const withdrawVal =
    clampedRatio >= 0.99
      ? Math.round(holding.currentValue)
      : Math.round(holding.currentValue * clampedRatio);

  const remainingVal = Math.max(0, holding.currentValue - withdrawVal);
  const remainingInvested =
    remainingVal === 0 ? 0 : Math.round(holding.invested * (1 - clampedRatio));

  const nextInvestments = { ...ls.investments };
  if (remainingVal <= 0) {
    delete nextInvestments[productId];
  } else {
    nextInvestments[productId] = {
      ...holding,
      invested: remainingInvested,
      currentValue: remainingVal,
    };
  }

  const updatedPlayer = {
    ...player,
    money: Math.round((player.money || 0) + withdrawVal),
    lifestyle: {
      ...ls,
      investments: nextInvestments,
    },
  };

  return { ok: true, amount: withdrawVal, updatedPlayer };
}
