/**
 * Pure functions for the Hyper-Realistic Club Trials System (3 Interactive Stages).
 *
 * Formulas:
 * - PassThreshold = 40 + (club.reputation * 0.35)
 * - Stage 1 (25%): physicalScore = ((0.5 * pace + 0.5 * physical) * (fitness / 100)) + random(-5, 5)
 * - Stage 2 (35%): techScore = posStat + (determination * 0.1) + random(-6, 6)
 * - Stage 3 (40%): matchScore starts at 50; 2 Key Moments (+22 on success, -10 on fail)
 * - TotalTrialScore = (0.25 * physicalScore) + (0.35 * techScore) + (0.40 * matchScore)
 *   - >= passThreshold     -> 'PASSED'
 *   - >= passThreshold - 5 -> 'WAITLIST'
 *   - <  passThreshold - 5 -> 'FAILED'
 */

import { clamp } from './playerEngine.js';
import { getDifficultyConfig } from './difficultyEngine.js';
import {
  ACTION_CONFIG,
  calculateKeyMomentProb,
  getOpponentOvr,
  getPlayerStat,
} from './matchEngine.js';

export const TRIAL_WEIGHTS = {
  PHYSICAL: 0.25,
  TECHNICAL: 0.35,
  MATCH: 0.40,
};

export const TRIAL_MATCH_BASE_SCORE = 56;
export const TRIAL_MATCH_SUCCESS_DELTA = 22;
export const TRIAL_MATCH_FAIL_DELTA = -10;

export const PHYSICAL_APPROACHES = [
  {
    id: 'ALL_OUT',
    title: 'ทุ่มสุดตัว 100%',
    subtitle: 'สปรินต์เต็มสปีดทุกเซ็ต โชว์ความมุ่งมั่นเต็มที่ (+3 คะแนนด่านนี้)',
    scoreBonus: 3,
    fatigueGain: 10,
  },
  {
    id: 'PACED',
    title: 'คุมจังหวะและแรงสม่ำเสมอ',
    subtitle: 'รักษาฟอร์มการวิ่งให้คงที่ ไม่หมดแรงปลาย (+1 คะแนนด่านนี้)',
    scoreBonus: 1,
    fatigueGain: 5,
  },
  {
    id: 'EXPLOSIVE',
    title: 'เน้นสปีดออกตัว 30 เมตร',
    subtitle: 'โชว์ความคล่องตัวและอัตราเร่งช่วงต้น (+2 คะแนนด่านนี้)',
    scoreBonus: 2,
    fatigueGain: 7,
  },
];

export const TECHNICAL_APPROACHES = [
  {
    id: 'FLAIR',
    title: 'โชว์เทคนิคและทักษะเฉพาะตัว',
    subtitle: 'กล้าเล่นจังหวะยากเพื่อสร้างความประทับใจให้แมวมอง',
  },
  {
    id: 'FUNDAMENTAL',
    title: 'เน้นเบสิกแม่นยำ ชัวร์ทุกจังหวะ',
    subtitle: 'จับบอลเนียน จ่ายบอลไม่พลาด ทำตามคำสั่งโค้ชเป๊ะ',
  },
  {
    id: 'GAME_SPEED',
    title: 'เล่นด้วยสปีดบอลระดับแข่งขันจริง',
    subtitle: 'คิดเร็วทำเร็ว ใช้ความนิ่งและวิสัยทัศน์นำทาง',
  },
];

function round1(val) {
  return Math.round((val + Number.EPSILON) * 10) / 10;
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

/**
 * Club pass threshold balanced for 15yo youth prospects (OVR ~50–58):
 * 34 + (club.reputation * 0.30) -> Local ~52 | Medium ~55 | High ~58 | Elite ~60.5
 */
export function calculatePassThreshold(club, difficulty = 'REALISTIC') {
  const rep = club?.reputation ?? 60;
  const diffCfg = getDifficultyConfig(difficulty);
  return round1(Math.max(44, 34 + rep * 0.3 + diffCfg.trialThresholdDelta));
}

/**
 * Position-weighted technical stat (`posStat`) for Stage 2.
 */
export function calculatePositionTechStat(player) {
  const pos = player?.position || 'CM';
  const shooting = getPlayerStat(player, 'shooting');
  const dribbling = getPlayerStat(player, 'dribbling');
  const passing = getPlayerStat(player, 'passing');
  const pace = getPlayerStat(player, 'pace');
  const defending = getPlayerStat(player, 'defending');
  const physical = getPlayerStat(player, 'physical');
  const composure = getPlayerStat(player, 'composure');

  let posStat = 0;
  let formulaLabel = '';

  switch (pos) {
    case 'ST':
      posStat = 0.50 * shooting + 0.30 * dribbling + 0.20 * passing;
      formulaLabel = '50% Shooting + 30% Dribbling + 20% Passing';
      break;
    case 'LW':
    case 'RW':
      posStat = 0.45 * dribbling + 0.35 * pace + 0.20 * passing;
      formulaLabel = '45% Dribbling + 35% Pace + 20% Passing';
      break;
    case 'CM':
      posStat = 0.50 * passing + 0.30 * dribbling + 0.20 * defending;
      formulaLabel = '50% Passing + 30% Dribbling + 20% Defending';
      break;
    case 'CB':
      posStat = 0.60 * defending + 0.25 * physical + 0.15 * passing;
      formulaLabel = '60% Defending + 25% Physical + 15% Passing';
      break;
    case 'GK':
      posStat = 0.60 * defending + 0.25 * composure + 0.15 * physical;
      formulaLabel = '60% Defending + 25% Composure + 15% Physical';
      break;
    default:
      posStat = 0.50 * passing + 0.30 * dribbling + 0.20 * defending;
      formulaLabel = '50% Passing + 30% Dribbling + 20% Defending';
      break;
  }

  return {
    posStat: Number(posStat.toFixed(1)),
    formulaLabel,
  };
}

/**
 * Stage 1: Physical Test (Weight 25%)
 * physicalScore = ((0.5 * pace + 0.5 * physical) * (fitness / 100)) + random(-5, 5)
 */
export function evaluatePhysicalTest(player, club, approachId = 'PACED') {
  const approach = PHYSICAL_APPROACHES.find((a) => a.id === approachId) || PHYSICAL_APPROACHES[1];
  const pace = getPlayerStat(player, 'pace');
  const physical = getPlayerStat(player, 'physical');
  const fitness = typeof player?.fitness === 'number' ? player.fitness : 90;

  const baseCore = (0.5 * pace + 0.5 * physical) * (fitness / 100) + 5 + (approach.scoreBonus || 0);
  const rng = randomRange(-4, 5);
  const score = Number(Math.max(0, Math.min(100, baseCore + rng)).toFixed(1));
  const passThreshold = calculatePassThreshold(club, player?.difficulty);

  const sprint30m = (4.68 - (pace / 100) * 0.88 - (score - 50) * 0.004).toFixed(2);
  const beepLevel = (8.0 + (physical / 100) * 4.6 + (score - 50) * 0.03).toFixed(1);

  let commentary = '';
  if (score >= passThreshold) {
    commentary = `ยอดเยี่ยม! ทำคะแนนสูงกว่าเกณฑ์สโมสร (${passThreshold}) สปีด 30 เมตร ${sprint30m} วินาที และ Beep Test ระดับ ${beepLevel}`;
  } else if (score >= passThreshold - 8) {
    commentary = `ใกล้เคียงเกณฑ์มาตรฐานของสโมสร (30m: ${sprint30m}s / Beep Test: ${beepLevel}) ต้องไปทำคะแนนเพิ่มในด่านเทคนิคและแมตช์คัดตัว`;
  } else {
    commentary = `ความฟิตและพละกำลังยังตามหลังเกณฑ์สโมสรอยู่พอสมควร (30m: ${sprint30m}s / Beep Test: ${beepLevel}) ต้องเร่งโชว์ฟอร์มใน 2 ด่านที่เหลือ`;
  }

  return {
    score,
    baseCore: Number(baseCore.toFixed(1)),
    rng: Number(rng.toFixed(1)),
    passThreshold,
    sprint30m,
    beepLevel,
    fatigueGain: approach.fatigueGain,
    commentary,
  };
}

/**
 * Stage 2: Technical Drill (Weight 35%)
 * techScore = posStat + (determination * 0.1) + random(-6, 6)
 */
export function evaluateTechnicalDrill(player, club) {
  const { posStat, formulaLabel } = calculatePositionTechStat(player);
  const determination = getPlayerStat(player, 'determination');
  const determinationBonus = determination * 0.1;
  const rng = randomRange(-6, 6);

  const score = Number(Math.max(0, Math.min(100, posStat + determinationBonus + rng)).toFixed(1));
  const passThreshold = calculatePassThreshold(club, player?.difficulty);

  let drillName = 'ด่านคอนโทรลบอลและจ่ายทะลุช่อง';
  if (player.position === 'ST') drillName = 'ด่านจบสกอร์และเลี้ยงหาช่องในกรอบเขตโทษ';
  else if (player.position === 'LW' || player.position === 'RW') drillName = 'ด่านเลี้ยงหลบกรวย 1v1 สปีดริมเส้น และเปิดบอล';
  else if (player.position === 'CB') drillName = 'ด่านดักทางบอล สกัดกั้น และเปิดเกมจากแดนหลัง';
  else if (player.position === 'GK') drillName = 'ด่านปฏิกิริยาเซฟลูกยิงระยะเผาขนและคุมสมาธิ';

  let commentary = '';
  if (score >= passThreshold) {
    commentary = `โดดเด่นมากใน${drillName}! คะแนน (${score}) ทะลุเกณฑ์สโมสร (${passThreshold}) สตาฟฟ์โค้ชพยักหน้าชื่นชมทันที`;
  } else if (score >= passThreshold - 8) {
    commentary = `ทำได้ดีใกล้เคียงมาตรฐานใน${drillName} ยังมีลุ้นผ่านคัดตัวเต็มที่ในด่าน Trial Match`;
  } else {
    commentary = `ยังมีจังหวะตื่นสนามใน${drillName} ต้องระเบิดฟอร์มให้ได้ใน Trial Match (น้ำหนัก 40%)`;
  }

  return {
    score,
    posStat,
    determinationBonus: Number(determinationBonus.toFixed(1)),
    rng: Number(rng.toFixed(1)),
    formulaLabel,
    passThreshold,
    drillName,
    commentary,
  };
}

function buildTrialOption(player, opponentOvr, actionType, cfg) {
  const prob = calculateKeyMomentProb(player, opponentOvr, actionType);
  return {
    ...cfg,
    actionType,
    statLabel: ACTION_CONFIG[actionType].statHint,
    chance: prob.finalProb,
    probBreakdown: prob,
  };
}

/**
 * Stage 3: Generates 2 Interactive Key Moments for the Trial Match.
 * Score starts at 50; each moment grants +22 on success or -10 on fail.
 */
export function generateTrialKeyMoments(player, club) {
  const pos = player.position;
  const opponentOvr = getOpponentOvr(club, 'TRIALIST');

  if (pos === 'GK') {
    return [
      {
        id: 'TRIAL_M1',
        minute: 18,
        opponentOvr,
        title: 'จังหวะดวลเดี่ยว 1 ต่อ 1 ในกรอบเขตโทษ!',
        description: `กองหน้าชุดเยาวชน ${club.short_name} หลุดกับดักล้ำหน้ามาดวลกับคุณตัวต่อตัว หัวหน้าโค้ชกำลังจับตาดูอยู่`,
        options: [
          buildTrialOption(player, opponentOvr, 'TACKLE', {
            id: 'RUSH_SAVE',
            label: 'พุ่งออกมาปิดมุมและสกัดเซฟบอลเร็ว',
            successText: 'คุณอ่านเกมขาด! พุ่งออกมาบล็อกมุมยิงได้จังหวะพอดี กองหน้ายิงติดเซฟเต็มๆ (+22 คะแนน)',
            failText: 'ออกมาช้าไปเสี้ยววินาที คู่แข่งชิพบอลข้ามตัวเข้าไปอย่างน่าเสียดาย (-10 คะแนน)',
          }),
          buildTrialOption(player, opponentOvr, 'PASS', {
            id: 'ANTICIPATE_DISTRIBUTE',
            label: 'อ่านทางบอลรับลูกยิงแล้วสาดสวนกลับทันที',
            successText: 'นิ่งและแม่นยำ! รับบอลเข้าซองแล้วขว้างสวนกลับให้เพื่อนหลุดเดี่ยวทันที (+22 คะแนน)',
            failText: 'บอลกระฉอกจังหวะแรกเกือบโดนซ้ำ ทำให้เสียจังหวะเปิดเกม (-10 คะแนน)',
          }),
        ],
      },
      {
        id: 'TRIAL_M2',
        minute: 39,
        opponentOvr,
        title: 'จังหวะเปิดเกมสวนกลับและป้องกันท้ายเกม',
        description: 'คุณรับลูกเตะมุมเข้าซองได้นิ่งๆ เพื่อนปีกขวากำลังสปรินต์ฉีกแนวรับขึ้นหน้า',
        options: [
          buildTrialOption(player, opponentOvr, 'PASS', {
            id: 'LONG_THROW',
            label: 'ขว้างบอลยาวเร็วให้ปีกหลุดเดี่ยว',
            successText: 'เปิดบอลแม่นระดับโปร! เพื่อนหลุดเข้าไปแอสซิสต์ให้ทีมทำประตูได้ทันที (+22 คะแนน)',
            failText: 'ขว้างแรงเกินไปเล็กน้อย บอลออกข้างสนามไปอย่างน่าเสียดาย (-10 คะแนน)',
          }),
          buildTrialOption(player, opponentOvr, 'TACKLE', {
            id: 'COMMAND_BOX',
            label: 'สั่งแนวรับคุมโซนและพุ่งตัดลูกเปิดจังหวะถัดไป',
            successText: 'คุมกรอบเขตโทษได้เฉียบขาด! พุ่งตัดบอลกลางอากาศมั่นใจทุกจังหวะ (+22 คะแนน)',
            failText: 'สื่อสารกับแนวรับคลาดเคลื่อน ปล่อยให้คู่แข่งได้ขึ้นโหม่งโล่งๆ (-10 คะแนน)',
          }),
        ],
      },
    ];
  }

  if (pos === 'CB') {
    return [
      {
        id: 'TRIAL_M1',
        minute: 22,
        opponentOvr,
        title: 'ปีกความเร็วสูงลากจี้เข้ามาหน้าเขตโทษ!',
        description: 'คู่แข่งกำลังสับขาหลอกจะตัดเข้าใน คุณเป็นปราการด่านสุดท้ายของแผงหลัง',
        options: [
          buildTrialOption(player, opponentOvr, 'TACKLE', {
            id: 'TIMED_TACKLE',
            label: 'เข้าเสียบสกัดบอลอย่างเด็ดขาด',
            successText: 'สกัดบอลสะอาดกริบ! แย่งบอลมาครองได้และเริ่มเกมรุกให้ทีมทันที (+22 คะแนน)',
            failText: 'เข้าบอลพรวดไปนิดเดียว โดนแตะหลบผ่านไปได้ (-10 คะแนน)',
          }),
          buildTrialOption(player, opponentOvr, 'PASS', {
            id: 'INTERCEPT_PASS',
            label: 'ดักทางจ่ายแล้ววางบอลยาวเปลี่ยนแกนทันที',
            successText: 'ทางบอลยอดเยี่ยม! ดักบอลได้และวางยาวให้ปีกหลุดขึ้นหน้า (+22 คะแนน)',
            failText: 'จ่ายติดบล็อกกลางสนาม โดนคู่แข่งเก็บบอลบุกซ้ำ (-10 คะแนน)',
          }),
        ],
      },
      {
        id: 'TRIAL_M2',
        minute: 41,
        opponentOvr,
        title: 'จังหวะลูกเตะมุมช่วงท้ายเกม',
        description: 'เพื่อนเปิดลูกเตะมุมโค้งเข้ามาที่เสาแรก คุณมีพื้นที่กระโดดขึ้นโหม่ง',
        options: [
          buildTrialOption(player, opponentOvr, 'SHOOT', {
            id: 'POWER_HEADER',
            label: 'เทคตัวขึ้นโหม่งเต็มแรงลุ้นประตู',
            successText: 'โหม่งเช็ดเสียบใต้คาน! เป็นประตูสุดสวยจากลูกตั้งเตะ โค้ชลุกขึ้นปรบมือ (+22 คะแนน)',
            failText: 'ขึ้นเบียดชนะแต่โหม่งเฉียดคานออกไปอย่างน่าเสียดาย (-10 คะแนน)',
          }),
          buildTrialOption(player, opponentOvr, 'PASS', {
            id: 'KNOCKDOWN',
            label: 'โหม่งชงตั้งให้กองหน้าเพื่อนร่วมทีมยิง',
            successText: 'เล่นเพื่อทีมสุดๆ! โหม่งชงเข้าทางกองหน้าซัดจ่อๆ เข้าไปเป็นประตู (+22 คะแนน)',
            failText: 'โหม่งตั้งเบาไป กองหลังคู่แข่งเคลียร์ทิ้งได้ก่อน (-10 คะแนน)',
          }),
        ],
      },
    ];
  }

  // Attacking & Midfield positions (ST, LW, RW, CM)
  return [
    {
      id: 'TRIAL_M1',
      minute: 19,
      opponentOvr,
      title: 'โอกาสสวนกลับหน้ากรอบเขตโทษ!',
      description: 'คุณได้บอลในพื้นที่อันตราย มีกองหลังคู่แข่งขวางอยู่ 1 คน และเพื่อนร่วมทีมเติมขึ้นมาทางขวา',
      options: [
        buildTrialOption(player, opponentOvr, 'DRIBBLE', {
          id: 'DRIBBLE_BEAT',
          label: 'ลากเลื้อยดวล 1v1 ตัดเข้าใน',
          successText: 'โยกหลอกหลังหัก! ผ่านกองหลังเข้าไปเปิดพื้นที่ยิงได้อย่างยอดเยี่ยม (+22 คะแนน)',
          failText: 'แตะบอลยาวไปจังหวะหนึ่ง กองหลังคู่แข่งตามมาสกัดไว้ได้ (-10 คะแนน)',
        }),
        buildTrialOption(player, opponentOvr, 'PASS', {
          id: 'THROUGH_BALL',
          label: 'แทงบอลทะลุช่องให้เพื่อนหลุดเดี่ยว',
          successText: 'คิลเลอร์พาสสุดเฉียบ! บอลผ่านช่องแคบๆ ให้เพื่อนหลุดเข้าไปยิงประตูทันที (+22 คะแนน)',
          failText: 'น้ำหนักบอลแรงเกินไป ผู้รักษาประตูออกมาคว้าไว้ได้ก่อน (-10 คะแนน)',
        }),
        buildTrialOption(player, opponentOvr, 'SHOOT', {
          id: 'EARLY_SHOT',
          label: 'ซัดไกลนอกกรอบด้วยเท้าข้างถนัด',
          successText: 'ซัดเต็มข้อ! บอลพุ่งเสียบสามเหลี่ยมอย่างสุดสวย แมวมองจดชื่อคุณทันที (+22 คะแนน)',
          failText: 'ยิงหลุดกรอบข้ามคานออกไปอย่างน่าเสียดาย (-10 คะแนน)',
        }),
      ],
    },
    {
      id: 'TRIAL_M2',
      minute: 40,
      opponentOvr,
      title: 'จังหวะชี้ชะตาท้ายเกมคัดตัว!',
      description: 'เพื่อนครอสบอลเข้ามาหน้าปากประตู บอลตกลงตรงหน้าคุณในกรอบ 18 หลา',
      options: [
        buildTrialOption(player, opponentOvr, 'SHOOT', {
          id: 'FINESSE_FINISH',
          label: 'แปเน้นทิศทางเสียบมุมเสาไกล',
          successText: 'นิ่งเกินวัย! แปบอลโค้งหนีมือผู้รักษาประตูเข้าไปอย่างเด็ดขาด โค้ชยิ้มกว้างทันที (+22 คะแนน)',
          failText: 'ผู้รักษาประตูพุ่งปัดปลายมือออกไปได้อย่างหวุดหวิด (-10 คะแนน)',
        }),
        buildTrialOption(player, opponentOvr, 'PASS', {
          id: 'LAYOFF_ASSIST',
          label: 'พักบอลแล้วไหลคืนให้เพื่อนแถวสองซัด',
          successText: 'วิสัยทัศน์ยอดเยี่ยม! ไหลบอลจังหวะเดียวให้เพื่อนซัดตุงตาข่าย แอสซิสต์สุดสวย (+22 คะแนน)',
          failText: 'จังหวะจับบอลกระฉอกเล็กน้อย โดนกองหลังเข้ามาเบียดแย่งไปได้ (-10 คะแนน)',
        }),
        buildTrialOption(player, opponentOvr, 'DRIBBLE', {
          id: 'FAKE_SHOT_DRIBBLE',
          label: 'หลอกจังหวะยิงแล้วแตะหลบผู้รักษาประตู',
          successText: 'หลอกหลังหักทั้งกองหลังและโกล! แปเข้าไปโล่งๆ โชว์คลาสเหนือชั้น (+22 คะแนน)',
          failText: 'ผู้รักษาประตูอ่านทางออก พุ่งตะครุบบอลจากเท้าไว้ได้ (-10 คะแนน)',
        }),
      ],
    },
  ];
}

/**
 * Resolves 1 Trial Match Key Moment (+22 on success, -10 on fail).
 */
export function resolveTrialKeyMoment(moment, optionId) {
  const option = moment.options.find((o) => o.id === optionId) || moment.options[0];
  const roll = Math.random() * 100;
  const success = roll <= option.chance;
  const delta = success ? TRIAL_MATCH_SUCCESS_DELTA : TRIAL_MATCH_FAIL_DELTA;

  return {
    momentId: moment.id,
    optionId: option.id,
    actionType: option.actionType,
    optionLabel: option.label,
    chance: option.chance,
    probBreakdown: option.probBreakdown,
    success,
    delta,
    commentary: success ? option.successText : option.failText,
  };
}

/**
 * Calculates Stage 3 Trial Match score from base 50 + moment deltas (+22 / -10).
 */
export function calculateTrialMatchScore(matchResults) {
  const raw = matchResults.reduce((acc, m) => acc + (m.delta ?? 0), TRIAL_MATCH_BASE_SCORE);
  return Number(Math.max(0, Math.min(100, raw)).toFixed(1));
}

/**
 * Evaluates Final Trial Result:
 * totalScore = (0.25 * physicalScore) + (0.35 * techScore) + (0.40 * matchScore)
 * - totalScore >= passThreshold     -> 'PASSED'
 * - totalScore >= passThreshold - 5 -> 'WAITLIST'
 * - otherwise                       -> 'FAILED'
 */
export function evaluateTrialFinalResult({
  physicalScore,
  technicalScore,
  matchScores,
  club,
  difficulty = 'REALISTIC',
}) {
  const matchScore = calculateTrialMatchScore(matchScores);
  const totalScore = round1(
    TRIAL_WEIGHTS.PHYSICAL * physicalScore +
      TRIAL_WEIGHTS.TECHNICAL * technicalScore +
      TRIAL_WEIGHTS.MATCH * matchScore
  );

  const passThreshold = calculatePassThreshold(club, difficulty);
  const waitlistThreshold = round1(passThreshold - 6);

  let status = 'FAILED';
  if (totalScore >= passThreshold) status = 'PASSED';
  else if (totalScore >= waitlistThreshold) status = 'WAITLIST';

  const passed = status === 'PASSED';

  let grade = 'D';
  if (totalScore >= passThreshold + 12) grade = 'A+';
  else if (totalScore >= passThreshold + 5) grade = 'A';
  else if (status === 'PASSED') grade = 'B+';
  else if (status === 'WAITLIST') grade = 'B-';
  else if (totalScore >= waitlistThreshold - 8) grade = 'C';

  const initialCoachTrust = passed ? clamp(50 + (totalScore - passThreshold) * 1.4, 50, 78) : 0;

  let feedback = '';
  if (status === 'PASSED') {
    feedback = `ยินดีด้วย! คุณทำคะแนนรวม ${totalScore} คะแนน ผ่านเกณฑ์ของ ${club.name} (${passThreshold} คะแนน) สโมสรพร้อมมอบสัญญาเยาวชนชุด U17 ให้คุณทันที`;
  } else if (status === 'WAITLIST') {
    feedback = `ติดรายชื่อสำรอง (WAITLIST)! คุณทำได้ ${totalScore} คะแนน ขาดอีกเพียง ${(passThreshold - totalScore).toFixed(1)} คะแนนจะถึงเกณฑ์ (${passThreshold}) สตาฟฟ์โค้ชเห็นแววและให้สิทธิ์คุณทดสอบรอบเสริมอีกครั้ง หรือจะเลือกไปคัดตัวสโมสรอื่นก็ได้`;
  } else {
    feedback = `ไม่ผ่านเกณฑ์คัดตัว! คุณทำได้ ${totalScore} คะแนน ยังต่ำกว่าเกณฑ์ของ ${club.name} (${passThreshold} คะแนน) ลองไปสมัครคัดตัวกับสโมสรอื่นที่เหมาะกับระดับพลังปัจจุบันของคุณ`;
  }

  return {
    status, // 'PASSED' | 'WAITLIST' | 'FAILED'
    passed,
    physicalScore,
    technicalScore,
    matchScore,
    totalScore,
    passThreshold,
    waitlistThreshold,
    threshold: passThreshold,
    grade,
    initialCoachTrust,
    feedback,
    contract: passed
      ? {
          club_id: club.id,
          squad_role: 'U17',
          weekly_allowance: club.weekly_allowance,
          coach_trust: initialCoachTrust,
        }
      : null,
  };
}
