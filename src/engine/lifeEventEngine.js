/**
 * Pure functions for Weekly Random Life Dilemma Events (Phase 2).
 * Context-aware Thai football life-sim events tied to family_background,
 * school_grade, morale, fatigue, money, age, and injury/rehab state.
 */

import { ATTRIBUTE_META } from '../data/mockDatabase.js';
import { clamp } from './playerEngine.js';
import { ensureStatProgress } from './trainingEngine.js';
import { EXPANDED_WEEKLY_DILEMMAS } from './lifeEventsExpansion.js';
import {
  PARENT_TO_SUBS,
  SUB_ATTRIBUTE_META,
  ensureDetailedAttributes,
  ensureDetailedStatProgress,
  syncCoreFromDetailed,
} from './detailedAttributes.js';

export const DILEMMA_CATEGORIES = {
  FAMILY: {
    id: 'FAMILY',
    label: 'ครอบครัว & ชีวิตส่วนตัว',
    badgeColor: 'amber',
  },
  ACADEMIC: {
    id: 'ACADEMIC',
    label: 'การเรียน & วินัยวัยรุ่น',
    badgeColor: 'sky',
  },
  LIFESTYLE: {
    id: 'LIFESTYLE',
    label: 'ชีวิตนักเตะ & สังคม',
    badgeColor: 'violet',
  },
  SPONSOR: {
    id: 'SPONSOR',
    label: 'สปอนเซอร์ & ชุมชน',
    badgeColor: 'emerald',
  },
  MENTAL: {
    id: 'MENTAL',
    label: 'จิตใจ & แรงกดดัน',
    badgeColor: 'rose',
  },
  REHAB: {
    id: 'REHAB',
    label: 'ช่วงพักฟื้น & กายภาพ',
    badgeColor: 'rose',
  },
  REGIONAL: {
    id: 'REGIONAL',
    label: 'วัฒนธรรม & ชีวิตต่างแดน',
    badgeColor: 'emerald',
  },
  LOCKER_ROOM: {
    id: 'LOCKER_ROOM',
    label: 'ดราม่าห้องแต่งตัว',
    badgeColor: 'rose',
  },
  RIVALRY: {
    id: 'RIVALRY',
    label: 'ศึกแย่งตำแหน่ง & คู่แข่ง',
    badgeColor: 'amber',
  },
  ROMANCE: {
    id: 'ROMANCE',
    label: 'ความรัก & ชีวิตส่วนตัว',
    badgeColor: 'violet',
  },
  TRANSFER_DRAMA: {
    id: 'TRANSFER_DRAMA',
    label: 'กระแสตลาด & อนาคต',
    badgeColor: 'sky',
  },
};

function round2(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function getPlayerStat(player, statKey) {
  if (player?.attributes && typeof player.attributes[statKey] === 'number') {
    return player.attributes[statKey];
  }
  return 50;
}

/**
 * Computes success probability (%) for risk-reward dilemma choices
 * driven by composure or determination.
 * Formula: clamp(45 + stat * 0.5, 25, 95)
 */
export function calculateRiskSuccessRate(player, statKey = 'composure') {
  const statVal = getPlayerStat(player, statKey);
  return clamp(45 + statVal * 0.5, 25, 95);
}

/**
 * Weekly trigger chance for a life dilemma:
 * Base 36% + 10% if fatigue > 75 + 10% if morale < 45
 */
export function calculateDilemmaChance(player) {
  const fatigue = typeof player?.fatigue === 'number' ? player.fatigue : 0;
  const morale = typeof player?.morale === 'number' ? player.morale : 70;
  return 0.36 + (fatigue > 75 ? 0.1 : 0) + (morale < 45 ? 0.1 : 0);
}

/**
 * 12 handcrafted Thai football career dilemmas spanning youth (<18),
 * family backgrounds (HUMBLE / WEALTHY / MIDDLE), school_grade,
 * senior/pro life (18+), high fatigue, and rehab mental slumps.
 */
export const WEEKLY_DILEMMAS = [
  // 1. HUMBLE Family Remittance vs New Boots
  {
    id: 'HUMBLE_FAMILY_REMITTANCE',
    category: 'FAMILY',
    rehabOnly: false,
    weight: 1.5,
    condition: (player) => player.family_background === 'HUMBLE',
    title: 'รถมอเตอร์ไซค์ที่บ้านเสียกะทันหัน',
    description:
      'พ่อโทรมาด้วยน้ำเสียงเกรงใจ บอกว่ารถมอเตอร์ไซค์ที่ใช้ขี่ไปทำงานเสียต้องซ่อมด่วน ฿2,500 แต่คุณกำลังเก็บเงินก้อนนี้ไว้ซื้อสตั๊ดคู่ใหม่ที่น้ำหนักเบากว่าเดิมเพื่อลงแข่งลีก',
    choices: [
      {
        id: 'SEND_MONEY',
        label: 'โอนเงินช่วยที่บ้านเต็มจำนวน',
        sublabel: 'ครอบครัวต้องมาก่อน สตั๊ดคู่เก่าค่อยซ่อมใส่ต่อ',
        cost: 2500,
        previewBadges: ['เงิน -฿2,500', 'กำลังใจ +10', 'Determination XP +0.25'],
        effects: { money: -2500, morale: 10, stat_xp: { determination: 0.25 } },
        outcomeText:
          'พ่อแม่ดีใจจนน้ำตาซึมและอวยพรให้คุณสู้เต็มที่ คุณรู้สึกภูมิใจที่ได้เป็นเสาหลักของบ้านและมีแรงฮึดในสนามมากขึ้น',
      },
      {
        id: 'SPLIT_AND_WORK',
        label: 'โอนช่วยครึ่งหนึ่ง แล้วช่วยงานเก็บบอลหลังซ้อมหาเพิ่ม',
        sublabel: 'ประคองทั้งที่บ้านและเงินเก็บ แต่ต้องใช้แรงเพิ่ม',
        cost: 1200,
        previewBadges: ['เงิน -฿1,200', 'กำลังใจ +4', 'ความล้า +8', 'Determination XP +0.15'],
        effects: { money: -1200, morale: 4, fatigue: 8, stat_xp: { determination: 0.15 } },
        outcomeText:
          'คุณแบ่งเงินส่งกลับบ้านพร้อมช่วยสตาฟฟ์เก็บอุปกรณ์จนค่ำ แม้ร่างกายจะล้าเพิ่มแต่ก็อุ่นใจที่ช่วยแบ่งเบาภาระได้',
      },
      {
        id: 'KEEP_FOR_BOOTS',
        label: 'ขอโทษที่บ้านและเก็บเงินไว้ซื้อสตั๊ดคู่ใหม่',
        sublabel: 'ลงทุนกับอุปกรณ์เพื่ออนาคตนักฟุตบอลอาชีพ',
        cost: 0,
        previewBadges: ['กำลังใจ -7', 'Pace XP +0.20', 'Dribbling XP +0.15'],
        effects: { morale: -7, stat_xp: { pace: 0.2, dribbling: 0.15 } },
        outcomeText:
          'สตั๊ดคู่ใหม่ช่วยให้จังหวะออกตัวและสัมผัสบอลคมขึ้นชัดเจน แต่ในใจยังอดรู้สึกผิดที่ไม่ได้ช่วยทางบ้านไม่ได้',
      },
    ],
  },

  // 2. WEALTHY Family Overseas Trip vs Academy Training
  {
    id: 'WEALTHY_OVERSEAS_TRIP',
    category: 'FAMILY',
    rehabOnly: false,
    weight: 1.5,
    condition: (player) => player.age < 18 && player.family_background === 'WEALTHY',
    title: 'ครอบครัวชวนบินทริปต่างประเทศช่วงหยุดยาว',
    description:
      'คุณพ่อคุณแม่จองตั๋วเครื่องบินไปพักผ่อนญี่ปุ่นและอยากให้คุณไปด้วยเพื่อคลายเครียด แต่ตรงกับช่วงโค้ชเรียกซ้อมเข้มข้นเตรียมโปรแกรมลีกเยาวชน',
    choices: [
      {
        id: 'STAY_AND_TRAIN',
        label: 'ขออยู่ซ้อมต่อกับสโมสร พิสูจน์ความมืออาชีพ',
        sublabel: 'ยอมพลาดทริปครอบครัวเพื่อแสดงความมุ่งมั่นให้โค้ชเห็น',
        cost: 0,
        previewBadges: ['เชื่อใจโค้ช +6', 'กำลังใจ -4', 'Determination XP +0.25'],
        effects: { coach_trust: 6, morale: -4, stat_xp: { determination: 0.25 } },
        outcomeText:
          'โค้ชชื่นชมความเป็นมืออาชีพของคุณต่อหน้าเพื่อนร่วมทีม แม้จะแอบเสียดายทริปต่างประเทศอยู่บ้าง',
      },
      {
        id: 'QUICK_TRIP_RISK',
        label: 'แอบบินไปแค่ 3 วันแล้วรีบกลับมาซ้อมให้ทัน',
        sublabel: 'เสี่ยงเรื่องเจ็ตแล็กและสายตาโค้ช ต้องคุมเวลาให้เป๊ะ',
        cost: 0,
        risk: {
          stat: 'composure',
          successPreview: 'กำลังใจ +10, ล้า -10, เชื่อใจโค้ช -1',
          failPreview: 'เชื่อใจโค้ช -8, ล้า +6, กำลังใจ +2',
        },
        successEffects: { morale: 10, fatigue: -10, coach_trust: -1 },
        failEffects: { coach_trust: -8, fatigue: 6, morale: 2 },
        successText:
          'คุณจัดตารางเดินทางได้อย่างยอดเยี่ยม กลับมาลงซ้อมตรงเวลาพร้อมสภาพจิตใจที่สดชื่นเต็มร้อย',
        failText:
          'เที่ยวบินขากลับดีเลย์ทำให้คุณมาซ้อมสาย โค้ชไม่พอใจอย่างหนักและตำหนิเรื่องวินัยต่อหน้าทีม',
      },
      {
        id: 'PRIVATE_CAMP_INSTEAD',
        label: 'ไม่ไปทริป แต่ขอทุนจ้างโค้ชส่วนตัวติวเข้มที่ไทย',
        sublabel: 'ใช้ความพร้อมทางการเงินเร่งพัฒนาทักษะเฉพาะตัว',
        cost: 4000,
        previewBadges: ['เงิน -฿4,000', 'เชื่อใจโค้ช +5', 'Passing XP +0.25', 'Composure XP +0.20'],
        effects: {
          money: -4000,
          coach_trust: 5,
          fatigue: 6,
          stat_xp: { passing: 0.25, composure: 0.2 },
        },
        outcomeText:
          'การติวเข้มแบบ 1-on-1 ทำให้จังหวะจ่ายบอลและความนิ่งของคุณพัฒนาแบบก้าวกระโดด โค้ชเห็นถึงความตั้งใจเต็มเปี่ยม',
      },
    ],
  },

  // 3. MIDDLE Family Birthday Dinner vs Extra Session
  {
    id: 'MIDDLE_FAMILY_BIRTHDAY',
    category: 'FAMILY',
    rehabOnly: false,
    weight: 1.4,
    condition: (player) => player.age < 18 && player.family_background === 'MIDDLE',
    title: 'วันเกิดคุณแม่ตรงกับเซสชันซ้อมพิเศษ',
    description:
      'ที่บ้านเตรียมจัดมื้อค่ำฉลองวันเกิดคุณแม่พร้อมหน้าพร้อมตา แต่เย็นวันเดียวกันผู้ช่วยโค้ชชวนนักเตะแกนหลักอยู่ซ้อมยิงประตูและต่อบอลเสริมอีก 1 ชั่วโมง',
    choices: [
      {
        id: 'FAMILY_DINNER',
        label: 'ซื้อเค้กกลับไปฉลองวันเกิดคุณแม่ที่บ้าน',
        sublabel: 'เติมพลังใจจากครอบครัวและพักฟื้นร่างกาย',
        cost: 800,
        previewBadges: ['เงิน -฿800', 'กำลังใจ +11', 'ความล้า -6'],
        effects: { money: -800, morale: 11, fatigue: -6 },
        outcomeText:
          'บรรยากาศอบอุ่นที่โต๊ะอาหารช่วยคลายความตึงเครียดจากการแข่งขัน คุณแม่ยิ้มกว้างและเป็นกำลังใจสำคัญให้คุณ',
      },
      {
        id: 'STAY_EXTRA_DRILL',
        label: 'อยู่ซ้อมพิเศษกับผู้ช่วยโค้ช แล้วค่อยโทรไปอวยพร',
        sublabel: 'เร่งเก็บ XP ทักษะเกมรุกและสร้างคะแนนกับโค้ช',
        cost: 0,
        previewBadges: ['เชื่อใจโค้ช +4', 'ความล้า +10', 'กำลังใจ -4', 'Shooting/Passing XP'],
        effects: {
          coach_trust: 4,
          fatigue: 10,
          morale: -4,
          stat_xp: { shooting: 0.22, passing: 0.18 },
        },
        outcomeText:
          'ผู้ช่วยโค้ชประทับใจความขยันของคุณและติวรายละเอียดการวางเท้าให้เต็มที่ แม้คุณจะกลับถึงบ้านดึกจนอดเป่าเค้ก',
      },
      {
        id: 'BALANCE_BOTH_RISK',
        label: 'ขอซ้อมเร่งรัด 40 นาทีแล้วรีบบึ่งกลับบ้านให้ทัน',
        sublabel: 'วัดใจความอึดและการบริหารเวลาเพื่อคว้าทั้งสองอย่าง',
        cost: 500,
        risk: {
          stat: 'determination',
          successPreview: 'กำลังใจ +7, เชื่อใจโค้ช +3, ล้า +8, Composure XP +0.15',
          failPreview: 'ล้า +14, กำลังใจ -5 (รถติดไปไม่ทันงาน)',
        },
        successEffects: {
          money: -500,
          morale: 7,
          coach_trust: 3,
          fatigue: 8,
          stat_xp: { composure: 0.15 },
        },
        failEffects: { money: -500, fatigue: 14, morale: -5 },
        successText:
          'คุณซ้อมได้ครบตามเป้าและยังไปถึงบ้านทันเป่าเค้กพอดี ได้ทั้งใจโค้ชและรอยยิ้มจากครอบครัว!',
        failText:
          'ฝนตกหนักและรถติดยาวเหยียด คุณมาถึงบ้านตอนงานเลิกแล้ว แถมยังอ่อนเพลียจากการวิ่งฝ่าฝน',
      },
    ],
  },

  // 4. Youth Academic Midterm Crunch
  {
    id: 'ACADEMIC_MIDTERM_CRUNCH',
    category: 'ACADEMIC',
    rehabOnly: false,
    weight: 1.6,
    condition: (player) => player.age < 18 && (player.school_grade ?? 70) <= 68,
    title: 'ศึกสอบกลางภาค! อาจารย์เตือนคะแนนเก็บปริ่มเกณฑ์',
    description:
      'ครูประจำชั้นเรียกคุยหลังคาบโฮมรูม เพราะช่วงหลังคุณซ้อมหนักจนส่งการบ้านไม่ครบ หากสอบกลางภาคนี้คะแนนร่วงต่ำกว่า 40 พ่อแม่จะสั่งงดซ้อมทันที',
    choices: [
      {
        id: 'CRAM_ALL_NIGHT',
        label: 'ตั้งโต๊ะติวเข้มกับเพื่อนทั้งคืนก่อนสอบ',
        sublabel: 'การันตีคะแนนสอบพุ่งขึ้นชัดเจน แต่กินแรงพอสมควร',
        cost: 0,
        previewBadges: ['ผลการเรียน +14', 'ความล้า +12', 'ความฟิต -6'],
        effects: { school_grade: 14, fatigue: 12, fitness: -6 },
        outcomeText:
          'คุณทำข้อสอบได้คล่องกว่าที่คิด คะแนนเก็บกลับมาปลอดภัย แม้ขอบตาจะคล้ำและร่างกายล้าขึ้นชัดเจน',
      },
      {
        id: 'ONLINE_TUTOR',
        label: 'จ้างติวเตอร์ออนไลน์สรุปข้อสอบแบบเร่งรัด',
        sublabel: 'ประหยัดเวลาและถนอมร่างกายไว้ลงสนาม',
        cost: 1800,
        previewBadges: ['เงิน -฿1,800', 'ผลการเรียน +15', 'ความล้า +3', 'Composure XP +0.15'],
        effects: {
          money: -1800,
          school_grade: 15,
          fatigue: 3,
          stat_xp: { composure: 0.15 },
        },
        outcomeText:
          'ติวเตอร์ช่วยเก็งแนวข้อสอบตรงจุด ทำให้คุณสอบผ่านฉลุยโดยไม่ต้องอดนอนจนเสียสภาพร่างกาย',
      },
      {
        id: 'WING_EXAM_RISK',
        label: 'ไม่ลดเวลาซ้อม อาศัยความนิ่งเข้าห้องสอบ',
        sublabel: 'เสี่ยงคะแนนตกหากข้อสอบยากเกินคาด',
        cost: 0,
        risk: {
          stat: 'composure',
          successPreview: 'ผลการเรียน +6, เชื่อใจโค้ช +3, กำลังใจ +4',
          failPreview: 'ผลการเรียน -10, กำลังใจ -7',
        },
        successEffects: { school_grade: 6, coach_trust: 3, morale: 4 },
        failEffects: { school_grade: -10, morale: -7 },
        successText:
          'คุณตั้งสติในห้องสอบได้ดีเกินคาด เก็บคะแนนผ่านเกณฑ์ได้แบบหวุดหวิดและยังไม่พลาดโปรแกรมซ้อมเลยแม้แต่นาทีเดียว',
        failText:
          'ข้อสอบยากกว่าที่คิดมาก คะแนนร่วงลงน่าใจหายจนคุณเริ่มเครียดว่าจะโดนที่บ้านสั่งพักซ้อม',
      },
    ],
  },

  // 5. Youth Underground Street Football Tournament
  {
    id: 'YOUTH_STREET_TOURNAMENT',
    category: 'LIFESTYLE',
    rehabOnly: false,
    weight: 1.1,
    condition: (player) => player.age < 18,
    title: 'รุ่นพี่แถวบ้านชวนลงเตะบอลเดินสายชิงเงินรางวัล',
    description:
      'ทีมบอลเดินสาย 7 คนในชุมชนขาดตัวทำเกม 1 คน เงินรางวัลก้อนงามรออยู่ แต่พื้นสนามหญ้าเทียมค่อนข้างแข็งและผิดกฎสโมสรหากสตาฟฟ์จับได้',
    choices: [
      {
        id: 'PLAY_STREET_RISK',
        label: 'แอบลงเตะโชว์ฝีเท้า ลุ้นแบ่งเงินรางวัล',
        sublabel: 'ได้ลับทักษะเลี้ยงบอลและเงินสด แต่เสี่ยงถูกสโมสรจับได้',
        cost: 0,
        risk: {
          stat: 'composure',
          successPreview: 'เงิน +฿3,500, กำลังใจ +6, ล้า +12, Dribbling XP +0.25',
          failPreview: 'เชื่อใจโค้ช -10, ล้า +18, ความฟิต -10, กำลังใจ -6',
        },
        successEffects: {
          money: 3500,
          morale: 6,
          fatigue: 12,
          stat_xp: { dribbling: 0.25 },
        },
        failEffects: { coach_trust: -10, fatigue: 18, fitness: -10, morale: -6 },
        successText:
          'คุณโชว์ลีลาพริ้วไหวพาทีมคว้าแชมป์ รับส่วนแบ่งเงินสดกลับบ้านโดยไม่มีใครในสโมสรรู้เรื่อง!',
        failText:
          'มีคนถ่ายคลิปลงโซเชียลจนถึงหูสตาฟฟ์โค้ช แถมโดนคู่แข่งเสียบหนักจนระบมไปทั้งขา โดนเรียกตักเตือนชุดใหญ่',
      },
      {
        id: 'DECLINE_PRO',
        label: 'ปฏิเสธอย่างสุภาพ รักษาร่างกายไว้รับใช้สโมสร',
        sublabel: 'ยึดมั่นเส้นทางฟุตบอลอาชีพอย่างมีวินัย',
        cost: 0,
        previewBadges: ['เชื่อใจโค้ช +4', 'ความฟิต +5', 'Determination XP +0.15'],
        effects: { coach_trust: 4, fitness: 5, stat_xp: { determination: 0.15 } },
        outcomeText:
          'เพื่อนๆ เข้าใจความฝันของคุณดี และโค้ชที่ทราบข่าวก็ชื่นชมที่คุณรู้จักดูแลตัวเองแบบนักเตะอาชีพ',
      },
    ],
  },

  // 6. Pro/Senior Nightlife Invite Before Match
  {
    id: 'PRO_NIGHTLIFE_INVITE',
    category: 'LIFESTYLE',
    rehabOnly: false,
    weight: 1.4,
    condition: (player) => player.age >= 18,
    title: 'รุ่นพี่ในทีมชวนออกเที่ยวกลางคืนก่อนเกมสัปดาห์นี้',
    description:
      'แก๊งรุ่นพี่ตัวเก๋าในห้องแต่งตัวชวนออกไปสังสรรค์ย่านดังกลางดึกเพื่อละลายพฤติกรรม แต่พรุ่งนี้เช้ามีโปรแกรมซ้อมแท็คติกสำคัญของสโมสร',
    choices: [
      {
        id: 'JOIN_NIGHTLIFE_RISK',
        label: 'ไปร่วมวงสังสรรค์สร้างคอนเนกชันกับรุ่นพี่',
        sublabel: 'เสี่ยงสภาพร่างกายและข่าวหลุดถึงหูเฮดโค้ช',
        cost: 2000,
        risk: {
          stat: 'composure',
          successPreview: 'เงิน -฿2,000, กำลังใจ +10, ล้า +10, เชื่อใจโค้ช -2',
          failPreview: 'เงิน -฿2,000, ล้า +18, ฟิต -10, เชื่อใจโค้ช -10, กำลังใจ -4',
        },
        successEffects: { money: -2000, morale: 10, fatigue: 10, coach_trust: -2 },
        failEffects: { money: -2000, fatigue: 18, fitness: -10, coach_trust: -10, morale: -4 },
        successText:
          'คุณควบคุมตัวเองไม่ดื่มหนักและกลับก่อนดึก ได้ความสนิทสนมกับรุ่นพี่เต็มที่และยังลงซ้อมเช้าไหว',
        failText:
          'มีภาพหลุดคุณอยู่ร้านตอนตีสองว่อนกลุ่มแฟนบอล เช้าวันรุ่งขึ้นโค้ชสั่งวิ่งลงโทษและลดความเชื่อใจทันที',
      },
      {
        id: 'DINNER_ONLY_SAFE',
        label: 'ร่วมโต๊ะอาหารแค่หัวค่ำแล้วขอตัวกลับก่อน',
        sublabel: 'รักษาน้ำใจรุ่นพี่พร้อมคุมวินัยนักกีฬา',
        cost: 1500,
        previewBadges: ['เงิน -฿1,500', 'กำลังใจ +5', 'ความล้า +3', 'เชื่อใจโค้ช +2'],
        effects: { money: -1500, morale: 5, fatigue: 3, coach_trust: 2 },
        outcomeText:
          'รุ่นพี่แซวนิดหน่อยแต่เคารพการตัดสินใจของคุณ คุณได้ทั้งบรรยากาศที่ดีในทีมและพักผ่อนเพียงพอ',
      },
      {
        id: 'STRICT_PROFESSIONAL',
        label: 'ปฏิเสธเด็ดขาด เข้านอนเร็วตามตารางโภชนาการ',
        sublabel: 'โฟกัสความฟิตเต็มร้อย แต่บางคนอาจมองว่าเข้าถึงยาก',
        cost: 0,
        previewBadges: ['ความฟิต +8', 'ความล้า -8', 'เชื่อใจโค้ช +5', 'กำลังใจ -3', 'Determination XP +0.20'],
        effects: {
          fitness: 8,
          fatigue: -8,
          coach_trust: 5,
          morale: -3,
          stat_xp: { determination: 0.2 },
        },
        outcomeText:
          'เช้าวันรุ่งขึ้นคุณวิ่งทดสอบความฟิตนำโด่งเป็นอันดับหนึ่งของทีม เฮดโค้ชพยักหน้าด้วยความพอใจ',
      },
    ],
  },

  // 7. Local Boot / Sports Drink Sponsor Shoot
  {
    id: 'LOCAL_SPONSOR_SHOOT',
    category: 'SPONSOR',
    rehabOnly: false,
    weight: 1.4,
    condition: (player) => player.age >= 18 || player.squad_role === 'FIRST_TEAM',
    title: 'แบรนด์สตั๊ดและเครื่องดื่มเกลือแร่ติดต่อถ่ายโฆษณา',
    description:
      'เอเจนซีโฆษณาเห็นฟอร์มคุณเข้าตา เสนอสัญญาถ่ายทำคลิปสั้นโปรโมตสินค้า 1 วันเต็มพร้อมค่าตัวก้อนโต แต่อาจทำให้ร่างกายล้าก่อนลงสนาม',
    choices: [
      {
        id: 'FULL_CAMPAIGN',
        label: 'รับงานถ่ายทำเต็มวัน รับค่าตัวก้อนใหญ่',
        sublabel: 'ได้รายได้เสริมก้อนโตทันที แต่แลกกับความล้าสะสม',
        cost: 0,
        previewBadges: ['เงิน +฿15,000', 'กำลังใจ +5', 'ความล้า +11', 'ความฟิต -5', 'เชื่อใจโค้ช -2'],
        effects: { money: 15000, morale: 5, fatigue: 11, fitness: -5, coach_trust: -2 },
        outcomeText:
          'งานถ่ายทำออกมาดูมืออาชีพมาก เงินค่าตัวโอนเข้าบัญชีเรียบร้อย แม้จะต้องยืนถ่ายกลางแดดจนขาล้าไปบ้าง',
      },
      {
        id: 'NEGOTIATE_SHORT_RISK',
        label: 'ต่อรองขอถ่ายแบบรวบรัดหลังซ้อม 2 ชั่วโมง',
        sublabel: 'ใช้ความนิ่งเจรจาเพื่อเซฟร่างกายและยังคงดีลไว้',
        cost: 0,
        risk: {
          stat: 'composure',
          successPreview: 'เงิน +฿10,000, กำลังใจ +6, ล้า +4, เชื่อใจโค้ช +2',
          failPreview: 'ดีลล่ม, กำลังใจ -4, ล้า +6',
        },
        successEffects: { money: 10000, morale: 6, fatigue: 4, coach_trust: 2 },
        failEffects: { morale: -4, fatigue: 6 },
        successText:
          'แบรนด์ประทับใจความเป็นมืออาชีพ ยอมปรับตารางถ่ายทำสั้นลง คุณรับเงินหมื่นแบบไม่กระทบการซ้อมเลย!',
        failText:
          'เอเจนซีต้องการคิวถ่ายเต็มวันจึงขอพับดีลไปก่อน ทำให้เสียเวลาคุยเจรจาและแอบเสียดายโอกาส',
      },
      {
        id: 'DECLINE_FOR_PITCH',
        label: 'ปฏิเสธงานนอก โฟกัสแค่ผลงานในสนาม',
        sublabel: 'แสดงจุดยืนว่าฟุตบอลสำคัญกว่าชื่อเสียง',
        cost: 0,
        previewBadges: ['เชื่อใจโค้ช +6', 'Determination XP +0.20'],
        effects: { coach_trust: 6, stat_xp: { determination: 0.2 } },
        outcomeText:
          'โค้ชประทับใจที่คุณไม่หลงแสงสีและมุ่งมั่นกับการซ้อม 100% ทำให้ตำแหน่งในทีมมั่นคงขึ้นมาก',
      },
    ],
  },

  // 8. Media Criticism & Homesickness
  {
    id: 'MEDIA_CRITICISM_HOMESICK',
    category: 'MENTAL',
    rehabOnly: false,
    weight: 1.3,
    condition: (player) => player.age >= 16 || (player.morale ?? 70) < 65,
    title: 'กระแสโซเชียลวิจารณ์ฟอร์มและอาการคิดถึงบ้าน',
    description:
      'เพจฟุตบอลตัดคลิปจังหวะพลาดของคุณไปล้อเลียนจนคอมเมนต์ไหลถล่มทลาย ผสมกับความคิดถึงบ้านช่วงอยู่แคมป์ ทำให้สภาพจิตใจเริ่มแกว่ง',
    choices: [
      {
        id: 'CHANNEL_CRITICISM_RISK',
        label: 'ปิดโซเชียลชั่วคราว เปลี่ยนคำดูถูกเป็นแรงผลักดัน',
        sublabel: 'วัดใจความมุ่งมั่นว่าจะก้าวข้ามเสียงวิจารณ์ได้ไหม',
        cost: 0,
        risk: {
          stat: 'determination',
          successPreview: 'กำลังใจ +9, Determination XP +0.30, Composure XP +0.20',
          failPreview: 'กำลังใจ -6, ความล้า +6 (เก็บมาคิดมาก)',
        },
        successEffects: {
          morale: 9,
          stat_xp: { determination: 0.3, composure: 0.2 },
        },
        failEffects: { morale: -6, fatigue: 6 },
        successText:
          'คุณตั้งสมาธิกับสนามซ้อมได้อย่างยอดเยี่ยม เสียงวิจารณ์กลายเป็นเชื้อเพลิงที่ทำให้จิตใจคุณแกร่งขึ้นอีกระดับ',
        failText:
          'แม้จะลบแอปไปแล้วแต่คำวิจารณ์ยังวนเวียนอยู่ในหัว ทำให้คืนนี้หลับไม่ค่อยสนิท',
      },
      {
        id: 'SPORTS_PSYCHOLOGIST',
        label: 'เข้าปรึกษานักจิตวิทยาการกีฬาและวิดีโอคอลหาที่บ้าน',
        sublabel: 'ดูแลสุขภาพใจอย่างถูกวิธีแบบนักเตะอาชีพสมัยใหม่',
        cost: 2000,
        previewBadges: ['เงิน -฿2,000', 'กำลังใจ +12', 'ความล้า -6', 'Composure XP +0.25'],
        effects: {
          money: -2000,
          morale: 12,
          fatigue: -6,
          stat_xp: { composure: 0.25 },
        },
        outcomeText:
          'เทคนิคจัดการความเครียดจากผู้เชี่ยวชาญและเสียงให้กำลังใจจากครอบครัวช่วยให้คุณกลับมาสงบนิ่งและมั่นใจอีกครั้ง',
      },
      {
        id: 'CLAP_BACK_SOCIAL',
        label: 'โพสต์โต้ตอบกลับบนโซเชียลเพื่อระบายความอัดอั้น',
        sublabel: 'สะใจชั่วคราว แต่สโมสรไม่ปลื้มดราม่านอกสนาม',
        cost: 0,
        previewBadges: ['กำลังใจ +2', 'เชื่อใจโค้ช -8', 'ความล้า +4'],
        effects: { morale: 2, coach_trust: -8, fatigue: 4 },
        outcomeText:
          'โพสต์ของคุณกลายเป็นประเด็นร้อนในโลกออนไลน์ สตาฟฟ์สโมสรรีบสั่งให้ลบโพสต์และเรียกเข้าพบด่วน',
      },
    ],
  },

  // 9. Community Youth Football Charity Clinic
  {
    id: 'FAN_CHARITY_CLINIC',
    category: 'SPONSOR',
    rehabOnly: false,
    weight: 1.1,
    condition: (player) => player.age >= 16,
    title: 'ชุมชนใกล้สโมสรเชิญร่วมคลินิกสอนฟุตบอลเยาวชน',
    description:
      'โรงเรียนท้องถิ่นใกล้สนามซ้อมเชิญคุณไปเป็นแขกรับเชิญสอนทักษะพื้นฐานให้น้องๆ เยาวชนในช่วงวันหยุดสุดสัปดาห์',
    choices: [
      {
        id: 'CLINIC_AND_DONATE',
        label: 'ไปสอนเต็มที่พร้อมซื้อลูกฟุตบอลบริจาคให้น้องๆ',
        sublabel: 'สร้างภาพลักษณ์ที่ดีเยี่ยมและแรงบันดาลใจทั้งผู้ให้และผู้รับ',
        cost: 2000,
        previewBadges: ['เงิน -฿2,000', 'กำลังใจ +12', 'เชื่อใจโค้ช +6', 'ล้า +6', 'Passing/Composure XP'],
        effects: {
          money: -2000,
          morale: 12,
          coach_trust: 6,
          fatigue: 6,
          stat_xp: { passing: 0.15, composure: 0.15 },
        },
        outcomeText:
          'แววตาเป็นประกายของเด็กๆ ทำให้คุณนึกถึงวันที่ตัวเองเริ่มเตะบอล สโมสรยังนำภาพไปลงเพจชื่นชมอย่างอบอุ่น',
      },
      {
        id: 'VOLUNTEER_TIME',
        label: 'ไปร่วมสอนทักษะและแจกลายเซ็นด้วยใจ',
        sublabel: 'ได้ใจแฟนบอลท้องถิ่นโดยไม่ต้องใช้เงิน',
        cost: 0,
        previewBadges: ['กำลังใจ +8', 'เชื่อใจโค้ช +4', 'ความล้า +7'],
        effects: { morale: 8, coach_trust: 4, fatigue: 7 },
        outcomeText:
          'คุณใช้เวลาช่วงบ่ายสอนน้องๆ จับบอลและยิงประตูอย่างสนุกสนาน กลับหอพักพร้อมรอยยิ้มเต็มหัวใจ',
      },
      {
        id: 'DECLINE_AND_REST',
        label: 'ส่งข้อความขอโทษและขอเน้นพักฟื้นร่างกาย',
        sublabel: 'เก็บแรงไว้สู้ศึกหนักในลีกสัปดาห์หน้า',
        cost: 0,
        previewBadges: ['ความล้า -10', 'ความฟิต +6', 'กำลังใจ -2'],
        effects: { fatigue: -10, fitness: 6, morale: -2 },
        outcomeText:
          'ทางโรงเรียนเข้าใจโปรแกรมการแข่งที่แน่นขนัด คุณได้นอนพักเต็มอิ่มจนร่างกายสดชื่นขึ้นมาก',
      },
    ],
  },

  // 10. High Fatigue Muscle Warning
  {
    id: 'HIGH_FATIGUE_WARNING',
    category: 'LIFESTYLE',
    rehabOnly: false,
    weight: 1.7,
    condition: (player) => (player.fatigue ?? 0) >= 65,
    title: 'ทีมวิทยาศาสตร์การกีฬาเตือนกล้ามเนื้อล้าสะสม',
    description:
      'ผลการตรวจค่าความล้ากล้ามเนื้อหลังซ้อมพุ่งสูงเกินเกณฑ์มาตรฐาน นักกายภาพเตือนว่าหากฝืนเร่งจังหวะโดยไม่ฟื้นฟูอาจเสี่ยงเจ็บกล้ามเนื้อได้ทุกเมื่อ',
    choices: [
      {
        id: 'CRYO_SPORTS_MASSAGE',
        label: 'เข้าคอร์ส Cryotherapy & นวดสปอร์ตคลายกล้ามเนื้อ',
        sublabel: 'ลงทุนดูแลร่างกายแบบนักกีฬาระดับท็อป',
        cost: 2500,
        previewBadges: ['เงิน -฿2,500', 'ความล้า -18', 'ความฟิต +12', 'กำลังใจ +4'],
        effects: { money: -2500, fatigue: -18, fitness: 12, morale: 4 },
        outcomeText:
          'กล้ามเนื้อที่ตึงเครียดคลายตัวลงอย่างเห็นได้ชัด คุณกลับมาเดินตัวเบาและพร้อมลุยโปรแกรมหนักต่อทันที',
      },
      {
        id: 'ICE_BATH_EARLY_SLEEP',
        label: 'แช่น้ำแข็งที่ศูนย์ฝึกและงดจอมือถือนอนตั้งแต่หัวค่ำ',
        sublabel: 'ฟื้นฟูแบบประหยัดและมีวินัย',
        cost: 0,
        previewBadges: ['ความล้า -10', 'ความฟิต +6', 'เชื่อใจโค้ช +2'],
        effects: { fatigue: -10, fitness: 6, coach_trust: 2 },
        outcomeText:
          'การนอนหลับลึกครบ 9 ชั่วโมงช่วยฟื้นฟูร่างกายได้ดีขึ้นมาก สตาฟฟ์พอใจที่คุณเชื่อฟังคำแนะนำ',
      },
      {
        id: 'PUSH_GYM_RISK',
        label: 'ฝืนเข้ายิมเวทเทรนนิ่งต่อ โชว์ความใจสู้ให้โค้ชเห็น',
        sublabel: 'เสี่ยงกล้ามเนื้อล้าหนัก แต่ถ้าไหวจะได้ใจและพลัง Physical',
        cost: 0,
        risk: {
          stat: 'determination',
          successPreview: 'เชื่อใจโค้ช +6, ล้า +8, Physical XP +0.30, Determination XP +0.20',
          failPreview: 'ล้า +16, ความฟิต -10, กำลังใจ -5',
        },
        successEffects: {
          coach_trust: 6,
          fatigue: 8,
          stat_xp: { physical: 0.3, determination: 0.2 },
        },
        failEffects: { fatigue: 16, fitness: -10, morale: -5 },
        successText:
          'คุณคุมน้ำหนักและโฟกัสกล้ามเนื้อได้อย่างดีเยี่ยม ร่างกายแข็งแกร่งขึ้นและโค้ชทึ่งในความอึดของคุณ',
        failText:
          'กล้ามเนื้อตึงเปรี๊ยะจนต้องหยุดกลางคัน สตาฟฟ์รีบเข้ามาประคบเย็นและตำหนิว่าคุณฝืนร่างกายเกินไป',
      },
    ],
  },

  // 11. Rehab Only — Mental Slump During Injury Recovery
  {
    id: 'REHAB_MENTAL_SLUMP',
    category: 'REHAB',
    rehabOnly: true,
    weight: 1.5,
    condition: (player) => (player.injury_weeks || 0) > 0,
    title: 'ความท้อแท้ในห้องกายภาพบำบัด (Rehab Blues)',
    description:
      'การต้องนั่งมองเพื่อนร่วมทีมซ้อมจากข้างสนามทำให้คุณเริ่มกังวลว่าจะเสียตำแหน่งตัวจริงและกลับมาไม่เหมือนเดิม นักกายภาพเสนอทางเลือกช่วยประคองสภาพจิตใจ',
    choices: [
      {
        id: 'SPECIALIST_REHAB_CARE',
        label: 'จ้างนักกายภาพเฉพาะทางดูแลเสริมควบคู่กับสโมสร',
        sublabel: 'ฟื้นความฟิตและเรียกความมั่นใจกลับมาให้เร็วที่สุด',
        cost: 3500,
        previewBadges: ['เงิน -฿3,500', 'กำลังใจ +10', 'ความฟิต +12', 'ล้า -10', 'Determination XP +0.25'],
        effects: {
          money: -3500,
          morale: 10,
          fitness: 12,
          fatigue: -10,
          stat_xp: { determination: 0.25 },
        },
        outcomeText:
          'โปรแกรมฟื้นฟูเฉพาะทางช่วยให้คุณเห็นพัฒนาการของกล้ามเนื้อทุกวัน ความกังวลหายไปกลายเป็นความพร้อมที่จะคัมแบ็ก',
      },
      {
        id: 'VIDEO_ANALYSIS_COACH',
        label: 'ขอเข้าห้องวิเคราะห์วิดีโอแท็คติกร่วมกับสตาฟฟ์โค้ช',
        sublabel: 'ใช้เวลาพักฟื้นลับคมวิสัยทัศน์และอ่านเกม',
        cost: 0,
        previewBadges: ['เชื่อใจโค้ช +6', 'กำลังใจ +5', 'Composure XP +0.25', 'Passing XP +0.15'],
        effects: {
          coach_trust: 6,
          morale: 5,
          stat_xp: { composure: 0.25, passing: 0.15 },
        },
        outcomeText:
          'การดูเกมจากมุมมองโค้ชทำให้คุณเข้าใจจังหวะจ่ายบอลและการยืนตำแหน่งลึกซึ้งขึ้นมาก',
      },
      {
        id: 'DOUBLE_REHAB_RISK',
        label: 'กัดฟันทำกายภาพเพิ่มเป็นสองเท่าหวังเร่งสภาพร่างกาย',
        sublabel: 'วัดใจความอึด เสี่ยงกล้ามเนื้ออักเสบซ้ำหากหักโหมเกินไป',
        cost: 0,
        risk: {
          stat: 'determination',
          successPreview: 'ความฟิต +10, กำลังใจ +8, Determination XP +0.30',
          failPreview: 'ล้า +14, ความฟิต -6, กำลังใจ -8',
        },
        successEffects: {
          fitness: 10,
          morale: 8,
          stat_xp: { determination: 0.3 },
        },
        failEffects: { fatigue: 14, fitness: -6, morale: -8 },
        successText:
          'ความมุ่งมั่นของคุณได้ผลเกินคาด กล้ามเนื้อตอบสนองดีเยี่ยมและแพทย์ชมว่าฟื้นตัวเร็วกว่ามาตรฐาน!',
        failText:
          'บริเวณที่เจ็บเกิดอาการบวมแดงเล็กน้อย แพทย์สั่งเบรกโปรแกรมเสริมและเตือนไม่ให้ใจร้อนเกินไป',
      },
    ],
  },

  // 12. Rehab Only — Teammates & Coach Visit
  {
    id: 'REHAB_TEAMMATE_VISIT',
    category: 'REHAB',
    rehabOnly: true,
    weight: 1.2,
    condition: (player) => (player.injury_weeks || 0) > 0,
    title: 'กัปตันทีมและเพื่อนร่วมรุ่นแวะมาเยี่ยมให้กำลังใจ',
    description:
      'เพื่อนร่วมทีมแวะมาเยี่ยมพร้อมนำสมุดแผนการเล่นใหม่มาฝาก เฮดโค้ชฝากถามว่าคุณอยากเข้ามานั่งประชุมทีมและช่วยกระตุ้นเพื่อนข้างสนามไหม',
    choices: [
      {
        id: 'JOIN_TEAM_MEETING',
        label: 'เข้าร่วมประชุมแท็คติกและให้กำลังใจเพื่อนในห้องแต่งตัว',
        sublabel: 'รักษาสายสัมพันธ์กับทีมและเรียนรู้แผนการเล่นล่าสุด',
        cost: 0,
        previewBadges: ['เชื่อใจโค้ช +5', 'กำลังใจ +9', 'ความล้า +3', 'Composure XP +0.20'],
        effects: {
          coach_trust: 5,
          morale: 9,
          fatigue: 3,
          stat_xp: { composure: 0.2 },
        },
        outcomeText:
          'เสียงปรบมือต้อนรับในห้องแต่งตัวทำให้คุณรู้สึกอบอุ่นใจและรู้ว่าทุกคนยังรอการกลับมาของคุณอยู่',
      },
      {
        id: 'FULL_MEDICAL_REST',
        label: 'ขอบคุณทุกคนและขอเน้นพักผ่อนตามคำสั่งแพทย์เต็มที่',
        sublabel: 'ลดความล้าและเร่งฟื้นความฟิตให้สมบูรณ์ 100%',
        cost: 0,
        previewBadges: ['ความล้า -12', 'ความฟิต +10', 'กำลังใจ +4'],
        effects: { fatigue: -12, fitness: 10, morale: 4 },
        outcomeText:
          'เพื่อนๆ เข้าใจดีและอวยพรให้หายไวๆ คุณได้พักฟื้นอย่างเต็มที่จนสภาพร่างกายดีขึ้นชัดเจน',
      },
    ],
  },
];

function pickWeightedRandom(items) {
  const totalWeight = items.reduce((sum, item) => sum + (item.weight || 1), 0);
  let r = Math.random() * totalWeight;
  for (const item of items) {
    r -= item.weight || 1;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

/**
 * Rolls whether a Weekly Life Dilemma triggers at the start of a new week.
 * - Respects player.dilemma_cooldown (minimum 2 weeks between events)
 * - Probability = 0.25 + (fatigue > 75 ? 0.10 : 0) + (morale < 45 ? 0.10 : 0)
 * - Skips normal dilemmas while injured; only triggers rehab-specific dilemmas if injured.
 * Returns a JSON-serializable dilemma object or null.
 */
export function getAllWeeklyDilemmas() {
  return [...WEEKLY_DILEMMAS, ...EXPANDED_WEEKLY_DILEMMAS];
}

export function rollWeeklyDilemma(player, club, week, season = 1) {
  if (!player) return null;

  const cooldown = player.dilemma_cooldown || 0;
  if (cooldown > 0) {
    return null;
  }

  const triggerChance = calculateDilemmaChance(player);
  if (Math.random() >= triggerChance) {
    return null;
  }

  const isInjured = (player.injury_weeks || 0) > 0;
  const allDilemmas = [...WEEKLY_DILEMMAS, ...EXPANDED_WEEKLY_DILEMMAS];
  let eligible = allDilemmas.filter((d) => {
    if (isInjured && !d.rehabOnly) return false;
    if (!isInjured && d.rehabOnly) return false;
    return typeof d.condition === 'function' ? d.condition(player, club, week, season) : true;
  });

  if (eligible.length === 0) return null;

  // Avoid immediately repeating the exact same dilemma when alternatives exist
  if (eligible.length > 1 && player.last_dilemma_id) {
    eligible = eligible.filter((d) => d.id !== player.last_dilemma_id);
  }

  const chosen = pickWeightedRandom(eligible);
  const catMeta = DILEMMA_CATEGORIES[chosen.category] || DILEMMA_CATEGORIES.LIFESTYLE;

  // Return plain JSON-safe object (omit condition functions)
  return {
    id: chosen.id,
    category: chosen.category,
    categoryLabel: catMeta.label,
    badgeColor: catMeta.badgeColor,
    title: chosen.title,
    description: chosen.description,
    clubName: club?.name || null,
    week,
    season,
    choices: chosen.choices.map((c) => ({
      ...c,
      risk: c.risk ? { ...c.risk } : null,
      previewBadges: c.previewBadges ? [...c.previewBadges] : [],
    })),
  };
}

/**
 * Resolves a player's chosen option for a Weekly Life Dilemma.
 * Supports deterministic choices AND risk-reward choices using composure/determination
 * (`successRate = clamp(45 + stat * 0.5, 25, 95)%`).
 * Safely updates money, morale, fatigue, fitness, coach_trust, school_grade,
 * stat_progress (+ automatic +1 attribute level-up rollover), and sets dilemma_cooldown = 2.
 */
export function resolveDilemmaChoice(player, dilemma, choiceId) {
  if (!player || !dilemma) {
    return {
      updatedPlayer: player,
      success: false,
      wasRisky: false,
      successRate: 100,
      narrativeOutcome: 'ไม่พบข้อมูลเหตุการณ์',
      effectsSummary: [],
      logMessage: 'ไม่สามารถดำเนินการเหตุการณ์ประจำสัปดาห์ได้',
    };
  }

  const choice = dilemma.choices?.find((c) => c.id === choiceId);
  if (!choice) {
    return {
      updatedPlayer: player,
      success: false,
      wasRisky: false,
      successRate: 100,
      narrativeOutcome: 'ไม่พบตัวเลือกที่กำหนด',
      effectsSummary: [],
      logMessage: 'ไม่พบตัวเลือกที่กำหนด',
    };
  }

  const requiredCost = choice.cost || 0;
  if (requiredCost > 0 && (player.money || 0) < requiredCost) {
    return {
      updatedPlayer: player,
      success: false,
      wasRisky: Boolean(choice.risk),
      successRate: choice.risk ? calculateRiskSuccessRate(player, choice.risk.stat) : 100,
      narrativeOutcome: `เงินสดไม่เพียงพอ (ต้องการ ฿${requiredCost.toLocaleString('th-TH')})`,
      effectsSummary: [],
      logMessage: 'เงินไม่พอสำหรับตัวเลือกนี้',
    };
  }

  const wasRisky = Boolean(choice.risk);
  let success = true;
  let successRate = 100;
  let appliedEffects = choice.effects || {};
  let narrativeOutcome = choice.outcomeText || '';

  if (wasRisky) {
    successRate = calculateRiskSuccessRate(player, choice.risk.stat);
    const roll = Math.random() * 100;
    success = roll < successRate;
    appliedEffects = success ? choice.successEffects || {} : choice.failEffects || {};
    narrativeOutcome = success ? choice.successText || '' : choice.failText || '';
  }

  const nextAttrs = { ...(player.attributes || {}) };
  const nextProgress = ensureStatProgress(player);
  const effectsSummary = [];

  let nextMoney = player.money ?? 0;
  if (typeof appliedEffects.money === 'number' && appliedEffects.money !== 0) {
    const prevMoney = nextMoney;
    nextMoney = Math.max(0, Math.round(nextMoney + appliedEffects.money));
    const diff = nextMoney - prevMoney;
    if (diff !== 0) {
      effectsSummary.push({
        key: 'money',
        label: 'เงินสด',
        deltaText: `${diff > 0 ? '+' : '-'}฿${Math.abs(diff).toLocaleString('th-TH')}`,
        tone: diff > 0 ? 'positive' : 'negative',
      });
    }
  }

  let nextMorale = player.morale ?? 70;
  if (typeof appliedEffects.morale === 'number' && appliedEffects.morale !== 0) {
    const prev = nextMorale;
    nextMorale = clamp(nextMorale + appliedEffects.morale, 0, 100);
    const diff = nextMorale - prev;
    if (diff !== 0) {
      effectsSummary.push({
        key: 'morale',
        label: 'ขวัญกำลังใจ',
        deltaText: `${diff > 0 ? '+' : ''}${diff}`,
        tone: diff > 0 ? 'positive' : 'negative',
      });
    }
  }

  let nextFatigue = player.fatigue ?? 0;
  if (typeof appliedEffects.fatigue === 'number' && appliedEffects.fatigue !== 0) {
    const prev = nextFatigue;
    nextFatigue = clamp(nextFatigue + appliedEffects.fatigue, 0, 100);
    const diff = nextFatigue - prev;
    if (diff !== 0) {
      effectsSummary.push({
        key: 'fatigue',
        label: 'ความล้า',
        deltaText: `${diff > 0 ? '+' : ''}${diff}`,
        tone: diff < 0 ? 'positive' : 'negative',
      });
    }
  }

  let nextFitness = player.fitness ?? 85;
  if (typeof appliedEffects.fitness === 'number' && appliedEffects.fitness !== 0) {
    const prev = nextFitness;
    nextFitness = clamp(nextFitness + appliedEffects.fitness, 15, 100);
    const diff = nextFitness - prev;
    if (diff !== 0) {
      effectsSummary.push({
        key: 'fitness',
        label: 'ความฟิต',
        deltaText: `${diff > 0 ? '+' : ''}${diff}`,
        tone: diff > 0 ? 'positive' : 'negative',
      });
    }
  }

  let nextTrust = player.coach_trust ?? 50;
  if (typeof appliedEffects.coach_trust === 'number' && appliedEffects.coach_trust !== 0) {
    const prev = nextTrust;
    nextTrust = clamp(nextTrust + appliedEffects.coach_trust, 0, 100);
    const diff = nextTrust - prev;
    if (diff !== 0) {
      effectsSummary.push({
        key: 'coach_trust',
        label: 'ความเชื่อใจโค้ช',
        deltaText: `${diff > 0 ? '+' : ''}${diff}`,
        tone: diff > 0 ? 'positive' : 'negative',
      });
    }
  }

  let nextSchoolGrade = player.school_grade ?? 70;
  if (
    player.age < 18 &&
    typeof appliedEffects.school_grade === 'number' &&
    appliedEffects.school_grade !== 0
  ) {
    const prev = nextSchoolGrade;
    nextSchoolGrade = clamp(nextSchoolGrade + appliedEffects.school_grade, 0, 100);
    const diff = nextSchoolGrade - prev;
    if (diff !== 0) {
      effectsSummary.push({
        key: 'school_grade',
        label: 'ผลการเรียน',
        deltaText: `${diff > 0 ? '+' : ''}${diff}`,
        tone: diff > 0 ? 'positive' : 'negative',
      });
    }
  }

  // Apply decimal Stat XP gains & automatic level-up rollover (synced with 24 detailed attributes!)
  const nextDetailed = ensureDetailedAttributes(player);
  const nextDetailedProgress = ensureDetailedStatProgress(player);
  if (appliedEffects.stat_xp && typeof appliedEffects.stat_xp === 'object') {
    for (const [statKey, xpGain] of Object.entries(appliedEffects.stat_xp)) {
      if (typeof xpGain !== 'number' || xpGain <= 0) continue;

      const targetSubKeys = SUB_ATTRIBUTE_META[statKey]
        ? [statKey]
        : PARENT_TO_SUBS[statKey] || [];
      if (targetSubKeys.length === 0) continue;

      let totalLevelUps = 0;
      for (const subKey of targetSubKeys) {
        if (nextDetailed[subKey] >= 99) continue;
        let accumulated = round2((nextDetailedProgress[subKey] ?? 0) + xpGain);
        while (accumulated >= 1.0 && nextDetailed[subKey] < 99) {
          nextDetailed[subKey] += 1;
          accumulated = round2(accumulated - 1.0);
          totalLevelUps += 1;
        }
        nextDetailedProgress[subKey] = nextDetailed[subKey] >= 99 ? 0 : accumulated;
      }

      const statLabel =
        SUB_ATTRIBUTE_META[statKey]?.thai || ATTRIBUTE_META[statKey]?.label || statKey;
      effectsSummary.push({
        key: `xp_${statKey}`,
        label: `${statLabel} XP`,
        deltaText:
          totalLevelUps > 0
            ? `+${xpGain.toFixed(2)} (🎉 อัป +${totalLevelUps}!)`
            : `+${xpGain.toFixed(2)}`,
        tone: 'positive',
      });
    }
  }

  const syncedCoreAttrs = syncCoreFromDetailed(nextDetailed);

  const updatedPlayer = {
    ...player,
    money: nextMoney,
    morale: nextMorale,
    fatigue: nextFatigue,
    fitness: nextFitness,
    coach_trust: nextTrust,
    school_grade: nextSchoolGrade,
    attributes: syncedCoreAttrs,
    detailed_attributes: nextDetailed,
    detailed_stat_progress: nextDetailedProgress,
    stat_progress: nextProgress,
    dilemma_cooldown: 2,
    last_dilemma_id: dilemma.id,
  };

  const summaryBits = effectsSummary.map((e) => `${e.label} ${e.deltaText}`).join(', ');
  const prefix = wasRisky
    ? success
      ? '✨ [วัดใจสำเร็จ]'
      : '⚠️ [วัดใจพลาด]'
    : '📌 [ชีวิตนักเตะ]';

  const logMessage = `${prefix} ${dilemma.title} — เลือก "${choice.label}"${
    summaryBits ? ` (${summaryBits})` : ''
  }`;

  return {
    updatedPlayer,
    success,
    wasRisky,
    successRate,
    narrativeOutcome,
    effectsSummary,
    logMessage,
    choiceId: choice.id,
    choiceLabel: choice.label,
    dilemmaId: dilemma.id,
  };
}
