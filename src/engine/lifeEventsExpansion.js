/**
 * 24 Expanded Weekly Life Dilemma Events:
 * - 10 Region-Specific Cultural & Football Events (UEFA, AFC, CONMEBOL, CONCACAF, CAF, OFC)
 * - 4 Locker Room Drama Events
 * - 3 Position Rivalry Events
 * - 4 Romance & Family Events
 * - 3 Off-Window & Transfer Rumor Events
 */

import { getCountryById } from '../data/mockDatabase.js';

function getActiveConfederation(player, club) {
  const cid = club?.country_id || player?.nationality_id || 'ENG';
  return getCountryById(cid)?.confederation || 'UEFA';
}

export const EXPANDED_WEEKLY_DILEMMAS = [
  // ==================== A. REGION-SPECIFIC EVENTS (10) ====================
  {
    id: 'REG_UEFA_WINTER_SNOW',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.5,
    condition: (player, club) => getActiveConfederation(player, club) === 'UEFA',
    title: 'พายุหิมะและอากาศติดลบกลางฤดูหนาวในยุโรป',
    description:
      'สนามซ้อมในยุโรปถูกปกคลุมด้วยหิมะและลมหนาวติดลบ นักเตะหลายคนเริ่มปรับตัวไม่ทัน คุณจะรับมือกับโปรแกรมซ้อมสัปดาห์นี้อย่างไร',
    choices: [
      {
        id: 'SNOW_GRIND',
        label: 'ลุยซ้อมกลางหิมะเต็มรูปแบบ พิสูจน์ความแกร่งให้โค้ชเห็น',
        sublabel: 'วัดใจโค้ชและพัฒนาความแข็งแกร่งกลางอากาศหนาว',
        cost: 0,
        effects: { coach_trust: 5, fatigue: 10, morale: 4, stat_xp: { physical: 0.35, determination: 0.25 } },
        outcomeText: 'โค้ชประทับใจความใจสู้ของคุณท่ามกลางหิมะ แม้ร่างกายจะล้าขึ้นบ้างแต่ได้ใจทีมไปเต็มๆ',
      },
      {
        id: 'INDOOR_DOME',
        label: 'ขอใช้โดมซ้อมในร่ม เน้นคุมบอลและแท็คติกเบาๆ',
        sublabel: 'ถนอมกล้ามเนื้อจากอากาศเย็นจัดและพัฒนาทักษะ',
        cost: 0,
        effects: { fatigue: -5, fitness: 4, stat_xp: { dribbling: 0.25, passing: 0.2 } },
        outcomeText: 'คุณเลือกดูแลร่างกายอย่างชาญฉลาด กล้ามเนื้อยังสดสมบูรณ์พร้อมลงสนามสุดสัปดาห์',
      },
      {
        id: 'BUY_THERMAL_GEAR',
        label: 'ลงทุนซื้อชุดเทอร์มอลเกรดโปรและชุดวิตามินกันหนาว',
        sublabel: 'ป้องกันอาการป่วยและรักษาความฟิตเต็มร้อย',
        cost: 1800,
        effects: { fitness: 8, fatigue: -6, morale: 5, stat_xp: { physical: 0.2 } },
        outcomeText: 'ชุดกันหนาวระดับโปรช่วยให้คุณซ้อมได้เต็มประสิทธิภาพโดยไม่สะทกสะท้านลมหนาว',
      },
    ],
  },
  {
    id: 'REG_UEFA_TABLOID_PAPARAZZI',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.4,
    condition: (player, club) => getActiveConfederation(player, club) === 'UEFA',
    title: 'สื่อแท็บลอยด์ยุโรปดักถ่ายภาพนอกสนามซ้อม',
    description:
      'นักข่าวสายแท็บลอยด์มารอดักสัมภาษณ์หน้าศูนย์ฝึกซ้อมพร้อมตั้งคำถามชวนดราม่าเกี่ยวกับอนาคตและฟอร์มของทีม',
    choices: [
      {
        id: 'PRO_RESPONSE',
        label: 'ตอบสั้นๆ อย่างสุภาพและให้เกียรติสโมสร',
        sublabel: 'รักษามืออาชีพและภาพลักษณ์ที่ดีในสายตาสื่อ',
        cost: 0,
        effects: { coach_trust: 4, morale: 3, stat_xp: { composure: 0.3 } },
        outcomeText: 'สื่อชื่นชมความนิ่งและวุฒิภาวะของคุณ แม้จะโดนยิงคำถามล่อเป้าก็ตาม',
      },
      {
        id: 'IGNORE_WALK',
        label: 'ใส่หูฟังเดินผ่านนิ่งๆ โฟกัสแค่การฝึกซ้อม',
        sublabel: 'ตัดเสียงรบกวนทั้งหมดและรักษาสมาธิ',
        cost: 0,
        effects: { fatigue: -3, stat_xp: { determination: 0.25, composure: 0.2 } },
        outcomeText: 'คุณไม่เสียสมาธิกับสื่อแม้แต่น้อย โค้ชชอบที่คุณโฟกัสงานในสนามเป็นหลัก',
      },
      {
        id: 'BOLD_QUOTE',
        label: 'ให้สัมภาษณ์แบบมั่นใจสุดขีดเรียกกระแสพาดหัวข่าว',
        sublabel: 'เสี่ยงดราม่าแต่ได้ความสนใจมหาศาล',
        cost: 0,
        risk: {
          stat: 'composure',
          successEffects: { morale: 8, coach_trust: 2, stat_xp: { composure: 0.3 } },
          failEffects: { coach_trust: -4, morale: -4 },
          successText: 'คำพูดของคุณกลายเป็นไวรัลในแง่บวก แฟนบอลยุโรปต่างยกย่องความมั่นใจ!',
          failText: 'สื่อเอาคำพูดของคุณไปบิดเป็นพาดหัวดราม่า จนโค้ชต้องเรียกไปตักเตือนเบาๆ',
        },
      },
    ],
  },
  {
    id: 'REG_UEFA_LANGUAGE_CLASS',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.35,
    condition: (player, club) => getActiveConfederation(player, club) === 'UEFA',
    title: 'กำแพงภาษาในห้องแต่งตัวลีกยุโรป',
    description:
      'การสื่อสารคำสั่งแท็คติกและมุกตลกในห้องแต่งตัวเริ่มเร็วขึ้น เพื่อนร่วมทีมแนะนำให้คุณเร่งพัฒนาภาษาท้องถิ่น',
    choices: [
      {
        id: 'HIRE_TUTOR',
        label: 'จ้างครูสอนภาษาส่วนตัวเร่งรัดหลังซ้อม',
        sublabel: 'เข้าใจคำสั่งโค้ชและเข้ากับเพื่อนร่วมทีมได้เร็วขึ้น',
        cost: 2200,
        effects: { coach_trust: 5, morale: 6, stat_xp: { passing: 0.25, composure: 0.25 } },
        outcomeText: 'เพียงไม่กี่สัปดาห์คุณเริ่มสื่อสารแท็คติกในสนามได้คล่องขึ้นมาก เพื่อนร่วมทีมชื่นชมสุดๆ',
      },
      {
        id: 'PRACTICE_TEAMMATES',
        label: 'ฝึกพูดคุยกับเพื่อนร่วมทีมทุกมื้ออาหารที่แคมป์',
        sublabel: 'ประหยัดงบและสร้างความสนิทสนมในทีม',
        cost: 0,
        effects: { morale: 5, fatigue: 2, stat_xp: { composure: 0.2 } },
        outcomeText: 'บรรยากาศบนโต๊ะอาหารเต็มไปด้วยเสียงหัวเราะ คุณปรับตัวเข้ากับวัฒนธรรมทีมได้ดีขึ้น',
      },
    ],
  },
  {
    id: 'REG_AFC_SUMMER_HEAT',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.5,
    condition: (player, club) => getActiveConfederation(player, club) === 'AFC',
    title: 'อากาศร้อนชื้นและฝนฟ้าคะนองก่อนเกมลีกเอเชีย',
    description:
      'สภาพอากาศสัปดาห์นี้ร้อนอบอ้าวสลับฝนตกหนัก ทำให้สนามลื่นและเสียเหงื่อมากกว่าปกติ ทีมสตาฟฟ์เปิดโอกาสให้เลือกแนวทางเตรียมตัว',
    choices: [
      {
        id: 'HEAT_ACC',
        label: 'ซ้อมปรับสภาพร่างกายกลางแดดและสนามเปียกเต็มที่',
        sublabel: 'เพิ่มความอึดและการครองบอลบนพื้นสนามลื่น',
        cost: 0,
        effects: { fatigue: 9, coach_trust: 4, stat_xp: { physical: 0.35, dribbling: 0.2 } },
        outcomeText: 'คุณปรับจังหวะการจับบอลบนสนามลื่นได้ดีกว่าเพื่อนร่วมทีมหลายคน โค้ชชมความขยันไม่ขาดปาก',
      },
      {
        id: 'ELECTROLYTE_RECOVERY',
        label: 'เน้นโปรแกรมเติมเกลือแร่และแช่น้ำเย็นฟื้นฟูร่างกาย',
        sublabel: 'ป้องกันตะคริวและรักษาความฟิตเต็มถัง',
        cost: 0,
        effects: { fitness: 7, fatigue: -8, morale: 4 },
        outcomeText: 'ร่างกายคุณสดชื่นเต็มร้อย ไม่มีความล้าสะสมจากอากาศร้อนชื้นเลยแม้แต่น้อย',
      },
    ],
  },
  {
    id: 'REG_AFC_FAN_FESTIVAL',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.4,
    condition: (player, club) => getActiveConfederation(player, club) === 'AFC',
    title: 'แฟนบอลท้องถิ่นตั้งขบวนต้อนรับหน้าสนามซ้อม',
    description:
      'แฟนคลับจำนวนมากมายืนถือป้ายเชียร์และขอลายเซ็นหน้าสนามซ้อมหลังจบเซสชัน พร้อมชวนถ่ายรูปเป็นที่ระลึก',
    choices: [
      {
        id: 'SIGN_ALL_FANS',
        label: 'อยู่แจกลายเซ็นและถ่ายรูปกับแฟนบอลจนครบทุกคน',
        sublabel: 'ได้ใจแฟนบอลเต็มร้อยแต่อาจกลับบ้านช้าหน่อย',
        cost: 0,
        effects: { morale: 10, fatigue: 4, coach_trust: 2 },
        outcomeText: 'คลิปความน่ารักของคุณถูกแชร์ไปทั่วโซเชียล แฟนบอลรักและหนุนหลังคุณสุดหัวใจ!',
      },
      {
        id: 'GIFT_JERSEYS',
        label: 'มอบเสื้อซ้อมและลูกบอลพร้อมลายเซ็นให้แฟนบอลรุ่นเยาว์',
        sublabel: 'สร้างความประทับใจไม่รู้ลืมให้กองเชียร์ตัวน้อย',
        cost: 1500,
        effects: { morale: 12, coach_trust: 4, stat_xp: { composure: 0.2 } },
        outcomeText: 'รอยยิ้มของเด็กๆ กลายเป็นภาพไวรัลประจำสัปดาห์ สโมสรภูมิใจในความเป็นแบบอย่างของคุณ',
      },
      {
        id: 'QUICK_WAVE',
        label: 'โบกมือทักทายอย่างสุภาพแล้วรีบกลับไปฟื้นฟูร่างกาย',
        sublabel: 'รักษาตารางพักผ่อนอย่างเคร่งครัด',
        cost: 0,
        effects: { fitness: 5, fatigue: -5 },
        outcomeText: 'แฟนๆ เข้าใจว่าคุณมีโปรแกรมแข่งสำคัญและส่งเสียงเชียร์ส่งท้ายให้อย่างอบอุ่น',
      },
    ],
  },
  {
    id: 'REG_CONMEBOL_ULTRAS_PRESSURE',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.5,
    condition: (player, club) => getActiveConfederation(player, club) === 'CONMEBOL',
    title: 'กลุ่มแฟนบอลอุลตร้าอเมริกาใต้บุกกดดันหน้าสนามซ้อม',
    description:
      'เสียงกลองและพลุแฟลร์ดังสนั่นหน้าศูนย์ฝึก แฟนบอลพันธุ์แท้ต้องการเห็นนักเตะทุกคนสู้ถวายหัวเพื่อศักดิ์ศรีสโมสร',
    choices: [
      {
        id: 'FACE_ULTRAS',
        label: 'เดินออกไปพูดคุยอย่างกล้าหาญและให้คำมั่นจะสู้เต็มที่',
        sublabel: 'วัดใจความนิ่งต่อหน้ากองเชียร์สุดเดือด',
        cost: 0,
        risk: {
          stat: 'determination',
          successEffects: { morale: 12, coach_trust: 6, stat_xp: { determination: 0.4, composure: 0.3 } },
          failEffects: { morale: -6, fatigue: 5 },
          successText: 'เสียงโห่เปลี่ยนเป็นเสียงตะโกนเรียกชื่อคุณกึกก้อง! คุณได้ใจแฟนบอลอุลตร้าไปเต็มๆ',
          failText: 'บรรยากาศตึงเครียดกว่าที่คิด ทำให้คุณรู้สึกกดดันและเสียสมาธิไปเล็กน้อย',
        },
      },
      {
        id: 'CHANNEL_TRAINING',
        label: 'เก็บแรงกดดันมาซ้อมหนักในสนามให้ฟอร์มเป็นคำตอบ',
        sublabel: 'เปลี่ยนความกดดันเป็นพลังพัฒนาฝีเท้า',
        cost: 0,
        effects: { fatigue: 6, stat_xp: { shooting: 0.25, determination: 0.3 } },
        outcomeText: 'คุณซ้อมอย่างดุดันจนเพื่อนร่วมทีมฮึกเหิมตามไปด้วย',
      },
    ],
  },
  {
    id: 'REG_CONMEBOL_HIGH_ALTITUDE',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.4,
    condition: (player, club) => getActiveConfederation(player, club) === 'CONMEBOL',
    title: 'ทริปเยือนสนามบนที่ราบสูงอากาศเบาบาง',
    description:
      'โปรแกรมเยือนในอเมริกาใต้ต้องขึ้นไปเตะบนเมืองที่ราบสูง อากาศเบาบางทำให้หายใจลำบากและบอลพุ่งเร็วกว่าปกติ',
    choices: [
      {
        id: 'ALTITUDE_PREP',
        label: 'เข้าโปรแกรมฝึกคุมลมหายใจและยิงไกลรับลูกบอลพุ่ง',
        sublabel: 'เปลี่ยนสภาพอากาศให้เป็นอาวุธเด็ดของคุณ',
        cost: 0,
        effects: { fatigue: 5, stat_xp: { shooting: 0.35, physical: 0.25 } },
        outcomeText: 'คุณจับจังหวะน้ำหนักลูกยิงบนที่ราบสูงได้อย่างแม่นยำ โค้ชชมการเตรียมตัวที่ยอดเยี่ยม',
      },
      {
        id: 'CONSERVE_ENERGY',
        label: 'เน้นพักผ่อนและตรวจออกซิเจนกับทีมแพทย์อย่างใกล้ชิด',
        sublabel: 'รักษาความสดของปอดและกล้ามเนื้อก่อนเดินทาง',
        cost: 0,
        effects: { fitness: 8, fatigue: -7, morale: 4 },
        outcomeText: 'ร่างกายคุณพร้อมรับมือกับอากาศเบาบางได้อย่างสบายๆ',
      },
    ],
  },
  {
    id: 'REG_CONCACAF_LONG_FLIGHT',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.5,
    condition: (player, club) => getActiveConfederation(player, club) === 'CONCACAF',
    title: 'ไฟลต์บินข้ามโซนเวลาและรายการพอดแคสต์กีฬาติดต่อ',
    description:
      'หลังเดินทางไกลข้ามเมืองในทวีปอเมริกาเหนือ รายการพอดแคสต์ฟุตบอลชื่อดังเชิญคุณไปออกรายการสั้นๆ ก่อนวันแข่ง',
    choices: [
      {
        id: 'JOIN_PODCAST',
        label: 'ตอบรับออกรายการพอดแคสต์ โชว์ตัวตนให้แฟนบอลรู้จัก',
        sublabel: 'เพิ่มความนิยมและกระแสสื่อในอเมริกาเหนือ',
        cost: 0,
        effects: { morale: 7, fatigue: 5, stat_xp: { composure: 0.25 } },
        outcomeText: 'รายการได้รับเสียงตอบรับดีมาก คลิปสัมภาษณ์ของคุณถูกตัดไปลง TikTok ยอดวิวพุ่ง!',
      },
      {
        id: 'BEAT_JETLAG',
        label: 'ขอปฏิเสธอย่างสุภาพเพื่อพักผ่อนปรับเวลา Jet Lag',
        sublabel: 'โฟกัสความสมบูรณ์ของร่างกาย 100%',
        cost: 0,
        effects: { fitness: 8, fatigue: -9, coach_trust: 3 },
        outcomeText: 'คุณตื่นมาด้วยความสดชื่นเต็มที่ในวันแข่ง โค้ชชื่นชมวินัยความเป็นมืออาชีพ',
      },
    ],
  },
  {
    id: 'REG_CAF_DERBY_ATMOSPHERE',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.5,
    condition: (player, club) => getActiveConfederation(player, club) === 'CAF',
    title: 'เสียงกลองเชียร์เดือดก่อนศึกดาร์บี้แมตช์แอฟริกา',
    description:
      'ทั่วทั้งเมืองคึกคักไปด้วยเสียงกลองและขบวนแห่ก่อนเกมดาร์บี้ที่ดุเดือดที่สุดของฤดูกาล ตั๋วเข้าชมถูกขายหมดเกลี้ยงในไม่กี่ชั่วโมง',
    choices: [
      {
        id: 'SET_PIECE_FOCUS',
        label: 'ซ้อมลูกตั้งเตะและฝึกสมาธิท่ามกลางเสียงเชียร์จำลอง',
        sublabel: 'เตรียมความนิ่งสำหรับจังหวะชี้เป็นชี้ตาย',
        cost: 0,
        effects: { fatigue: 5, coach_trust: 4, stat_xp: { composure: 0.35, passing: 0.25 } },
        outcomeText: 'คุณนิ่งราวกับน้ำแข็งแม้ในบรรยากาศกดดันสูงสุด พร้อมลุยดาร์บี้เต็มพิกัด!',
      },
      {
        id: 'RALLY_DRESSING_ROOM',
        label: 'ร่วมร้องเพลงปลุกใจกับเพื่อนร่วมทีมและเก็บแรงไว้ระเบิดฟอร์ม',
        sublabel: 'เพิ่มขวัญกำลังใจและความฮึกเหิมทั้งทีม',
        cost: 0,
        effects: { morale: 10, fitness: 4, fatigue: -3 },
        outcomeText: 'บรรยากาศในห้องแต่งตัวเดือดพล่านไปด้วยความมั่นใจ ทุกคนพร้อมสู้เคียงข้างกัน!',
      },
    ],
  },
  {
    id: 'REG_OFC_ISLAND_CAMP',
    category: 'REGIONAL',
    rehabOnly: false,
    weight: 1.5,
    condition: (player, club) => getActiveConfederation(player, club) === 'OFC',
    title: 'แคมป์เก็บตัวริมทะเลโอเชียเนียและคลินิกชุมชน',
    description:
      'สโมสรจัดแคมป์ฝึกซ้อมพิเศษริมชายหาดเพื่อสร้างความฟิตและกระชับความสัมพันธ์ในทีมก่อนเข้าสู่ช่วงโค้งสำคัญ',
    choices: [
      {
        id: 'SAND_SPRINTS',
        label: 'ลุยซ้อมวิ่งสปีดบนพื้นทรายเสริมกำลังขาและสปีดต้น',
        sublabel: 'เหนื่อยหนักแต่ได้พลังขาและสปีดแบบก้าวกระโดด',
        cost: 0,
        effects: { fatigue: 9, stat_xp: { pace: 0.4, physical: 0.35 } },
        outcomeText: 'กล้ามเนื้อขาของคุณแกร่งขึ้นอย่างเห็นได้ชัด โค้ชฟิตเนสทึ่งกับสถิติสปีดใหม่ของคุณ!',
      },
      {
        id: 'BEACH_RECOVERY',
        label: 'ร่วมกิจกรรมผ่อนคลายและแช่น้ำทะเลฟื้นฟูกล้ามเนื้อ',
        sublabel: 'ลดความล้าและเติมพลังใจให้เต็มเปี่ยม',
        cost: 0,
        effects: { fatigue: -10, fitness: 7, morale: 8 },
        outcomeText: 'เสียงคลื่นและบรรยากาศสบายๆ ช่วยล้างความเหนื่อยล้าสะสมออกไปจนหมดสิ้น',
      },
    ],
  },

  // ==================== B. LOCKER ROOM DRAMA (4) ====================
  {
    id: 'LOCKER_STAR_CLASH',
    category: 'LOCKER_ROOM',
    rehabOnly: false,
    weight: 1.25,
    condition: () => true,
    title: 'สตาร์รุ่นพี่ไม่พอใจที่คุณไม่จ่ายบอลให้ในจังหวะซ้อม',
    description:
      'ระหว่างซ้อมแบ่งข้าง คุณเลือกยิงเองแทนที่จะจ่ายให้ดาวดังรุ่นพี่ ทำให้เจ้าตัวตะโกนตำหนิต่อหน้าเพื่อนร่วมทีมทั้งสนาม',
    choices: [
      {
        id: 'TALK_IT_OUT',
        label: 'เดินเข้าไปคุยเคลียร์ใจตรงๆ หลังเลิกซ้อมอย่างให้เกียรติ',
        sublabel: 'แก้ปัญหาด้วยวุฒิภาวะและสร้างความเข้าใจ',
        cost: 0,
        effects: { morale: 5, coach_trust: 4, stat_xp: { composure: 0.3, passing: 0.2 } },
        outcomeText: 'รุ่นพี่ตบบ่าคุณและยอมรับว่าตัวเองใจร้อนไป สุดท้ายทั้งคู่กลับมากอดคอกันซ้อมต่อได้อย่างลงตัว',
      },
      {
        id: 'STAND_GROUND',
        label: 'ยืนกรานว่าจังหวะนั้นคุณมีมุมยิงที่ดีกว่า และท้าพิสูจน์ในสนาม',
        sublabel: 'แสดงความมั่นใจแบบนักเตะหัวใจสิงห์ (เสี่ยงกระทบเคมี)',
        cost: 0,
        risk: {
          stat: 'determination',
          successEffects: { morale: 8, coach_trust: 3, stat_xp: { determination: 0.4, shooting: 0.2 } },
          failEffects: { morale: -6, coach_trust: -3 },
          successText: 'ความกล้าของคุณทำให้ทุกคนในห้องแต่งตัวยอมรับในความเป็นนักสู้!',
          failText: 'บรรยากาศในห้องแต่งตัวตึงเครียดอยู่หลายวัน จนกัปตันทีมต้องเข้ามาช่วยไกล่เกลี่ย',
        },
      },
      {
        id: 'APOLOGIZE_LEARN',
        label: 'ขอโทษรุ่นพี่และขอคำแนะนำเรื่องการยืนตำแหน่งร่วมกัน',
        sublabel: 'ลดแรงปะทะและได้เคล็ดลับจากนักเตะประสบการณ์สูง',
        cost: 0,
        effects: { coach_trust: 3, morale: 3, stat_xp: { passing: 0.3 } },
        outcomeText: 'รุ่นพี่ยิ้มออกและช่วยสอนจังหวะชิ่งหนึ่ง-สองให้คุณอย่างตั้งใจ',
      },
    ],
  },
  {
    id: 'LOCKER_CAPTAIN_SPEECH',
    category: 'LOCKER_ROOM',
    rehabOnly: false,
    weight: 1.15,
    condition: () => true,
    title: 'บรรยากาศห้องแต่งตัวเงียบงัน โค้ชเปิดโอกาสให้พูดปลุกใจ',
    description:
      'ก่อนเกมสำคัญของสัปดาห์ ห้องแต่งตัวเงียบกว่าปกติเพราะแรงกดดัน โค้ชหันมามองและถามว่ามีใครอยากพูดกระตุ้นเพื่อนๆ ไหม',
    choices: [
      {
        id: 'LEAD_SPEECH',
        label: 'ลุกขึ้นพูดปลุกใจเพื่อนร่วมทีมด้วยพลังเต็มเปี่ยม',
        sublabel: 'พิสูจน์ภาวะผู้นำในห้องแต่งตัว',
        cost: 0,
        risk: {
          stat: 'composure',
          successEffects: { morale: 11, coach_trust: 6, stat_xp: { composure: 0.3, determination: 0.3 } },
          failEffects: { morale: -2, coach_trust: 1 },
          successText: 'คำพูดของคุณปลุกไฟให้ทุกคนลุกฮือปรบมือลั่นห้องแต่งตัว โค้ชมองเห็นแววกัปตันในตัวคุณ!',
          failText: 'คุณพูดติดขัดเล็กน้อยเพราะตื่นเต้น แต่เพื่อนๆ ก็ยังปรบมือให้กำลังใจ',
        },
      },
      {
        id: 'TACTICAL_REMINDER',
        label: 'พูดสั้นๆ เน้นสมาธิและแผนการเล่นที่เราซ้อมกันมา',
        sublabel: 'สุขุม รัดกุม ไม่กดดันตัวเองเกินไป',
        cost: 0,
        effects: { morale: 5, coach_trust: 4, stat_xp: { composure: 0.25 } },
        outcomeText: 'คำพูดสั้นๆ แต่ตรงจุดช่วยให้เพื่อนร่วมทีมคลายความกังวลและมีสมาธิมากขึ้น',
      },
    ],
  },
  {
    id: 'LOCKER_LEAKED_LINEUP',
    category: 'LOCKER_ROOM',
    rehabOnly: false,
    weight: 1.1,
    condition: () => true,
    title: 'ข่าวหลุด 11 ตัวจริงก่อนแข่ง เพื่อนร่วมทีมเริ่มระแวงกันเอง',
    description:
      'รายชื่อ 11 ตัวจริงของทีมหลุดไปถึงสื่อท้องถิ่นก่อนวันแข่ง 1 วัน ทำให้บรรยากาศในห้องแต่งตัวเริ่มมีการจับกลุ่มซุบซิบ',
    choices: [
      {
        id: 'UNITE_SQUAD',
        label: 'ช่วยกัปตันทีมรวมใจทุกคน บอกให้เลิกจับผิดแล้วโฟกัส 3 แต้ม',
        sublabel: 'ดับดราม่าและรักษาสปิริตทีม',
        cost: 0,
        effects: { morale: 7, coach_trust: 5, stat_xp: { composure: 0.25 } },
        outcomeText: 'ความหนักแน่นของคุณช่วยให้บรรยากาศในทีมกลับมาเป็นหนึ่งเดียวกันอีกครั้ง',
      },
      {
        id: 'STAY_OUT_TRAIN',
        label: 'ไม่ยุ่งเรื่องดราม่า ขอแยกไปซ้อมพิเศษเงียบๆ คนเดียว',
        sublabel: 'รักษาสมาธิและพัฒนาตัวเองเต็มที่',
        cost: 0,
        effects: { fatigue: 4, stat_xp: { determination: 0.3, dribbling: 0.2 } },
        outcomeText: 'คุณหลีกเลี่ยงความวุ่นวายได้สำเร็จและทำผลงานซ้อมได้โดดเด่นที่สุดในสนาม',
      },
    ],
  },
  {
    id: 'LOCKER_FINE_BOX',
    category: 'LOCKER_ROOM',
    rehabOnly: false,
    weight: 1.15,
    condition: (player) => (player.money || 0) >= 800,
    title: 'คุณมาประชุมทีมสาย 5 นาที โดนปรับเข้ากองกลางห้องแต่งตัว',
    description:
      'รถติดหนักระหว่างทางมาสนามซ้อมทำให้คุณเข้าห้องประชุมสาย 5 นาที กัปตันทีมยื่นกล่องค่าปรับประจำทีมมาให้พร้อมรอยยิ้มกวนๆ',
    choices: [
      {
        id: 'PAY_AND_COFFEE',
        label: 'จ่ายค่าปรับตามกฎพร้อมเลี้ยงกาแฟเพื่อนทั้งทีมเป็นการขอโทษ',
        sublabel: 'เปลี่ยนเรื่องผิดพลาดให้กลายเป็นความประทับใจในทีม',
        cost: 1200,
        effects: { morale: 9, coach_trust: 4 },
        outcomeText: 'เพื่อนร่วมทีมเฮลั่นและแซวคุณอย่างอารมณ์ดี โค้ชยิ้มพอใจที่คุณรับผิดชอบอย่างมืออาชีพ',
      },
      {
        id: 'PAY_FINE_ONLY',
        label: 'จ่ายค่าปรับตามกฎและกล่าวขอโทษโค้ชอย่างจริงใจ',
        sublabel: 'ทำตามระเบียบวินัยของสโมสร',
        cost: 500,
        effects: { coach_trust: 2, morale: 1 },
        outcomeText: 'ทุกอย่างจบลงด้วยดี คุณตั้งนาฬิกาปลุกเผื่อเวลาเพิ่มสำหรับวันถัดไป',
      },
      {
        id: 'EXTRA_DRILLS',
        label: 'ขอชดเชยด้วยการอยู่เก็บอุปกรณ์และซ้อมวิ่งพิเศษหลังเลิก',
        sublabel: 'ไม่ต้องเสียเงินแต่เหนื่อยเพิ่มและได้ใจโค้ช',
        cost: 0,
        effects: { fatigue: 7, coach_trust: 5, stat_xp: { physical: 0.25, determination: 0.2 } },
        outcomeText: 'โค้ชชื่นชมความรับผิดชอบของคุณอย่างมาก แม้จะเหนื่อยหน่อยแต่ได้ความฟิตเพิ่ม!',
      },
    ],
  },

  // ==================== C. POSITION RIVALRY (3) ====================
  {
    id: 'RIVAL_NEW_SIGNING',
    category: 'RIVALRY',
    rehabOnly: false,
    weight: 1.3,
    condition: () => true,
    title: 'สโมสรเพิ่งดึงคู่แข่งตำแหน่งเดียวกับคุณเข้ามาแย่งตัวจริง!',
    description:
      'นักเตะใหม่ฝีเท้าดีในตำแหน่งเดียวกับคุณลงซ้อมมื้อแรกอย่างคึกคัก สื่อจับตามองว่าใครจะได้ยึดตำแหน่ง 11 ตัวจริงในเกมถัดไป',
    choices: [
      {
        id: 'DUEL_IN_TRAINING',
        label: 'จัดเต็มในการซ้อมแบ่งข้าง ดวลฝีเท้าให้โค้ชเห็นจะๆ',
        sublabel: 'เร่งเครื่องเต็มที่เพื่อยึดตำแหน่งตัวจริง',
        cost: 0,
        risk: {
          stat: 'determination',
          successEffects: { coach_trust: 7, morale: 8, fatigue: 7, stat_xp: { pace: 0.25, shooting: 0.25 } },
          failEffects: { fatigue: 8, morale: -3, coach_trust: 1 },
          successText: 'คุณโชว์ฟอร์มเหนือกว่าอย่างชัดเจนในสนามซ้อม โค้ชยังคงวางใจให้คุณเป็นตัวเลือกอันดับหนึ่ง!',
          failText: 'คุณเร่งจังหวะมากไปหน่อยจนล้า แต่โค้ชก็ยังเห็นถึงความมุ่งมั่นของคุณ',
        },
      },
      {
        id: 'STUDY_AND_EVOLVE',
        label: 'สังเกตจุดเด่นของคู่แข่งแล้วฝึกปิดจุดอ่อนตัวเองให้ครบเครื่อง',
        sublabel: 'พัฒนาทักษะอย่างฉลาดและยั่งยืน',
        cost: 0,
        effects: { fatigue: 4, coach_trust: 4, stat_xp: { passing: 0.3, composure: 0.3 } },
        outcomeText: 'การมีคู่แข่งเก่งๆ ช่วยผลักดันให้เกมของคุณยกระดับขึ้นอย่างรวดเร็ว',
      },
      {
        id: 'BEFRIEND_RIVAL',
        label: 'เข้าไปทักทายต้อนรับและชวนซ้อมคู่กันเพื่อยกระดับทีม',
        sublabel: 'แสดงสปิริตนักกีฬาที่ยอดเยี่ยม',
        cost: 0,
        effects: { morale: 6, coach_trust: 5 },
        outcomeText: 'โค้ชประทับใจความเป็นมืออาชีพของคุณมาก และชื่นชมว่านี่คือวัฒนธรรมทีมผู้ชนะ',
      },
    ],
  },
  {
    id: 'RIVAL_TRASH_TALK',
    category: 'RIVALRY',
    rehabOnly: false,
    weight: 1.25,
    condition: () => true,
    title: 'คู่แข่งทีมคู่อริให้สัมภาษณ์แซะคุณก่อนเกมใหญ่!',
    description:
      'กองหลังตัวเก่งของคู่แข่งให้สัมภาษณ์ผ่านสื่อว่า "ผมอ่านทางเขาออกหมดแล้ว เกมนี้เขาจะไม่ได้แตะบอลแน่นอน" ทำให้แฟนบอลเดือดกันทั้งโซเชียล',
    choices: [
      {
        id: 'SILENT_VENGEANCE',
        label: 'ไม่ตอบโต้ผ่านสื่อ แต่เอาคำพูดนั้นมาเป็นเชื้อไฟในสนามซ้อม',
        sublabel: 'นิ่งสงบและเก็บความแค้นไว้ระเบิดในวันแข่ง',
        cost: 0,
        effects: { morale: 7, coach_trust: 4, stat_xp: { determination: 0.35, composure: 0.3 } },
        outcomeText: 'แววตาของคุณนิ่งและดุดันกว่าเดิมมาก เพื่อนร่วมทีมรู้เลยว่าเกมนี้คุณเอาจริงแน่!',
      },
      {
        id: 'FIRE_BACK',
        label: 'ตอบกลับแบบแสบสัน "เจอกันในสนามแล้วค่อยดูว่าใครจะตามใครไม่ทัน"',
        sublabel: 'ปั่นกระแสเดือดก่อนแข่ง (เสี่ยงโดนเพ่งเล็ง)',
        cost: 0,
        risk: {
          stat: 'composure',
          successEffects: { morale: 10, stat_xp: { determination: 0.35 } },
          failEffects: { coach_trust: -4, morale: -4 },
          successText: 'แฟนบอลสโมสรเฮลั่น ชอบใจความเด็ดเดี่ยวของคุณจนติดเทรนด์อันดับ 1!',
          failText: 'โค้ชเตือนว่าอย่าไปเสียสมาธิกับสงครามน้ำลายก่อนเกมสำคัญ',
        },
      },
      {
        id: 'CLASSY_REPLY',
        label: 'ยิ้มรับและชมกลับว่าเขาเป็นคู่แข่งที่เก่ง ผมรอพิสูจน์ตัวเองอยู่',
        sublabel: 'ตอบกลับอย่างมีคลาส ได้ใจทั้งสื่อและโค้ช',
        cost: 0,
        effects: { morale: 5, coach_trust: 5, stat_xp: { composure: 0.25 } },
        outcomeText: 'คำตอบที่มีคลาสของคุณทำให้ฝ่ายตรงข้ามดูเสียทรงไปเอง แฟนบอลชื่นชมกันทั่วหน้า',
      },
    ],
  },
  {
    id: 'RIVAL_EXTRA_SHOOTING',
    category: 'RIVALRY',
    rehabOnly: false,
    weight: 1.2,
    condition: () => true,
    title: 'เพื่อนร่วมทีมชวนอยู่ดวลซ้อมจบสกอร์และทักษะหลังเลิกซ้อม',
    description:
      'หลังจบโปรแกรมซ้อมหลัก ดาวซัลโวของทีมชวนคุณอยู่ดวลความแม่นยำยิงเข้าสามเหลี่ยมและเลี้ยงหลบกรวยแบบมีเดิมพันเลี้ยงน้ำ',
    choices: [
      {
        id: 'ACCEPT_DUEL',
        label: 'รับคำท้าดวลเต็มพิกัด พัฒนาทักษะการจบสกอร์และเลี้ยงบอล',
        sublabel: 'เพิ่ม XP เทคนิคแบบจัดเต็มแต่ล้าขึ้นเล็กน้อย',
        cost: 0,
        effects: { fatigue: 6, morale: 6, stat_xp: { shooting: 0.35, dribbling: 0.3 } },
        outcomeText: 'การดวลสุดมันส์ทำให้จังหวะยิงและสัมผัสบอลของคุณเฉียบคมขึ้นอย่างชัดเจน!',
      },
      {
        id: 'LIGHT_PRECISION',
        label: 'ร่วมแจมแค่ 15 นาที เน้นจับจังหวะจ่ายบอลเบาๆ ไม่ให้ล้า',
        sublabel: 'ได้ทั้งทักษะและรักษาความสดของร่างกาย',
        cost: 0,
        effects: { fatigue: 2, morale: 4, stat_xp: { passing: 0.25, composure: 0.2 } },
        outcomeText: 'สนุกสนานและได้พัฒนาเซนส์บอลโดยไม่ทำให้กล้ามเนื้อล้าเกินไป',
      },
      {
        id: 'SKIP_FOR_RECOVERY',
        label: 'ขอตัวกลับไปแช่น้ำแข็งและยืดเหยียดเพื่อความฟิตเต็มร้อย',
        sublabel: 'เน้นฟื้นฟูร่างกายสำหรับแมตช์จริง',
        cost: 0,
        effects: { fatigue: -7, fitness: 6 },
        outcomeText: 'คุณเลือกเก็บความสดไว้ใช้ในวันแข่งจริง ร่างกายฟื้นตัวไวมาก',
      },
    ],
  },

  // ==================== D. ROMANCE & FAMILY (4) ====================
  {
    id: 'ROMANCE_FIRST_DATE',
    category: 'ROMANCE',
    rehabOnly: false,
    weight: 1.2,
    condition: (player) => (player.age || 16) >= 17,
    title: 'คนพิเศษที่คุณแอบปลื้มชวนออกไปดินเนอร์คืนนี้',
    description:
      'แชตจากคนพิเศษเด้งขึ้นมาชวนไปทานข้าวเย็นด้วยกันคืนนี้ แต่พรุ่งนี้เช้าคุณมีโปรแกรมซ้อมเข้มข้นกับสโมสร',
    choices: [
      {
        id: 'SMART_DATE',
        label: 'ไปทานข้าวเย็นบรรยากาศอบอุ่น แล้วขอตัวกลับนอนตรงเวลา',
        sublabel: 'บาลานซ์ชีวิตส่วนตัวกับความเป็นมืออาชีพได้อย่างลงตัว',
        cost: 1200,
        effects: { morale: 10, fatigue: 1, stat_xp: { composure: 0.2 } },
        outcomeText: 'เดตผ่านไปอย่างน่าประทับใจ แถมเขายังเข้าใจและชื่นชมวินัยนักกีฬาของคุณด้วย!',
      },
      {
        id: 'LUXURY_DATE',
        label: 'จัดเต็มร้านหรูและเดินเล่นชมเมืองจนดึก',
        sublabel: 'ความสุขพุ่งกระฉูดแต่อาจพักผ่อนน้อยไปหน่อย',
        cost: 3500,
        effects: { morale: 15, fatigue: 8, fitness: -3 },
        outcomeText: 'เป็นค่ำคืนที่แสนวิเศษจนคุณยิ้มไม่หุบ แม้เช้าวันรุ่งขึ้นจะง่วงเล็กน้อยก็ตาม',
      },
      {
        id: 'RESCHEDULE_AFTER_MATCH',
        label: 'ขอเลื่อนไปฉลองหลังจบแมตช์สุดสัปดาห์นี้แทน',
        sublabel: 'ทุ่มเทให้เกมก่อนแล้วค่อยจัดเต็มวันหยุด',
        cost: 0,
        effects: { coach_trust: 3, fitness: 5, fatigue: -4, morale: 2 },
        outcomeText: 'อีกฝ่ายเข้าใจดีและสัญญาว่าจะรอเชียร์คุณอยู่หน้าจอในวันแข่ง!',
      },
    ],
  },
  {
    id: 'ROMANCE_PUBLIC_PHOTO',
    category: 'ROMANCE',
    rehabOnly: false,
    weight: 1.1,
    condition: (player) => (player.age || 16) >= 18 && (player.followers || 0) >= 1500,
    title: 'ภาพคู่ของคุณกับคนรู้ใจหลุดว่อนโซเชียล แฟนคลับแห่คอมเมนต์!',
    description:
      'มีคนแอบถ่ายภาพคุณเดินเล่นกับคนรู้ใจลงโซเชียลจนกลายเป็นกระแสพูดถึงอย่างรวดเร็วในกลุ่มแฟนบอล',
    choices: [
      {
        id: 'OPEN_SWEET',
        label: 'ลงรูปคู่สั้นๆ แบบน่ารักและให้เกียรติกันอย่างเปิดเผย',
        sublabel: 'จริงใจ ตรงไปตรงมา ลดข่าวลือมั่วๆ',
        cost: 0,
        effects: { morale: 10, stat_xp: { composure: 0.2 } },
        outcomeText: 'แฟนบอลส่วนใหญ่เข้ามาอวยพรกันอย่างอบอุ่น ภาพลักษณ์ของคุณยิ่งดูจริงใจและน่าติดตาม!',
      },
      {
        id: 'KEEP_PRIVATE',
        label: 'เก็บเรื่องส่วนตัวไว้เงียบๆ โพสต์เฉพาะเรื่องฟุตบอลและการซ้อม',
        sublabel: 'รักษาความเป็นส่วนตัวและสมาธิกับอาชีพ',
        cost: 0,
        effects: { coach_trust: 3, morale: 3, stat_xp: { composure: 0.25 } },
        outcomeText: 'กระแสค่อยๆ ซาลงอย่างสงบ และทุกคนกลับมาโฟกัสที่ฟอร์มในสนามของคุณเหมือนเดิม',
      },
    ],
  },
  {
    id: 'FAMILY_PARENTS_STADIUM',
    category: 'FAMILY',
    rehabOnly: false,
    weight: 1.25,
    condition: () => true,
    title: 'พ่อแม่เดินทางไกลมาเชียร์คุณถึงขอบสนามสุดสัปดาห์นี้',
    description:
      'ครอบครัวเดินทางมาเยี่ยมและอยากเข้ามาดูคุณลงสนามด้วยตาตัวเอง นี่คือช่วงเวลาสุดพิเศษที่จะได้โชว์ให้ท่านเห็นว่าคุณมาไกลแค่ไหนแล้ว',
    choices: [
      {
        id: 'VIP_FAMILY',
        label: 'จัดที่นั่งโซนพิเศษและพาครอบครัวทานมื้อค่ำสุดอบอุ่น',
        sublabel: 'ตอบแทนความรักของพ่อแม่และเติมพลังใจเต็มร้อย',
        cost: 2000,
        effects: { morale: 14, stat_xp: { determination: 0.35 } },
        outcomeText: 'แววตาภูมิใจของพ่อแม่ทำให้คุณมีแรงฮึดสู้เกินร้อย พร้อมลงสนามเพื่อท่าน!',
      },
      {
        id: 'TRAINING_TOUR',
        label: 'พาพ่อแม่เดินชมสนามซ้อมและแนะนำให้รู้จักโค้ช',
        sublabel: 'อบอุ่น เรียบง่าย และประทับใจทั้งครอบครัว',
        cost: 0,
        effects: { morale: 10, coach_trust: 3, stat_xp: { determination: 0.2 } },
        outcomeText: 'โค้ชกล่าวชื่นชมความตั้งใจของคุณต่อหน้าพ่อแม่ ทำเอาท่านยิ้มแก้มปริเลยทีเดียว',
      },
    ],
  },
  {
    id: 'FAMILY_YOUNGER_SIBLING',
    category: 'FAMILY',
    rehabOnly: false,
    weight: 1.15,
    condition: () => true,
    title: 'น้องที่บ้านขอให้คุณช่วยสอนทักษะฟุตบอลในวันหยุด',
    description:
      'น้องของคุณฝันอยากเป็นนักฟุตบอลตามรอยพี่ และขอร้องให้ช่วยสอนการเลี้ยงบอลกับยิงประตูที่สนามแถวบ้าน',
    choices: [
      {
        id: 'COACH_SIBLING',
        label: 'ลงสนามติวเข้มทักษะพื้นฐานให้น้องด้วยตัวเอง',
        sublabel: 'ได้ทบทวนเบสิกและสร้างความทรงจำดีๆ กับครอบครัว',
        cost: 0,
        effects: { morale: 9, fatigue: 3, stat_xp: { dribbling: 0.2, passing: 0.2 } },
        outcomeText: 'การสอนคนอื่นทำให้คุณเข้าใจรายละเอียดทักษะมากขึ้น แถมยังมีความสุขสุดๆ!',
      },
      {
        id: 'GIFT_BOOTS_BALL',
        label: 'ซื้อสตั๊ดและลูกฟุตบอลอย่างดีให้น้องเป็นของขวัญ',
        sublabel: 'ส่งต่อแรงบันดาลใจและเก็บแรงไว้ซ้อมทีม',
        cost: 1500,
        effects: { morale: 10, fatigue: -3 },
        outcomeText: 'น้องดีใจมากจนกอดคุณแน่น กำลังใจในการไล่ล่าความฝันของคุณเต็มเปี่ยม!',
      },
    ],
  },

  // ==================== E. OFF-WINDOW & TRANSFER DRAMA (3) ====================
  {
    id: 'TRANSFER_SECRET_SCOUT',
    category: 'TRANSFER_DRAMA',
    rehabOnly: false,
    weight: 1.25,
    condition: (player, _club, week) => week >= 4 && week <= 28,
    title: 'แมวมองทีมใหญ่แอบติดต่อผ่านเอเย่นต์นอกช่วงตลาดเปิด!',
    description:
      'เอเย่นต์กระซิบบอกว่ามีหัวหน้าแมวมองจากสโมสรใหญ่กำลังจับตาดูฟอร์มคุณอย่างใกล้ชิด และอาจยื่นข้อเสนอทันทีที่ตลาดซื้อขายรอบหน้าเปิด',
    choices: [
      {
        id: 'BOOST_FORM',
        label: 'เก็บไว้เป็นแรงผลักดัน เร่งซ้อมโชว์ฟอร์มให้เข้าตาแมวมอง',
        sublabel: 'เพิ่มแรงจูงใจและพัฒนาทักษะอย่างรวดเร็ว',
        cost: 0,
        effects: { morale: 8, fatigue: 4, stat_xp: { shooting: 0.25, dribbling: 0.25, determination: 0.25 } },
        outcomeText: 'คุณซ้อมอย่างกระหายความสำเร็จ ฟอร์มการเล่นพุ่งทะยานจนใครๆ ก็ต้องหันมามอง!',
      },
      {
        id: 'PLEDGE_LOYALTY',
        label: 'บอกเอเย่นต์ว่าตอนนี้ขอทุ่มเท 100% ให้สโมสรปัจจุบันก่อน',
        sublabel: 'ได้ใจโค้ชและแฟนบอลสโมสรอย่างเต็มที่',
        cost: 0,
        effects: { coach_trust: 6, morale: 5, stat_xp: { composure: 0.25 } },
        outcomeText: 'ความภักดีและความนิ่งของคุณทำให้โค้ชยิ่งไว้ใจส่งคุณลงสนามต่อเนื่อง',
      },
    ],
  },
  {
    id: 'TRANSFER_RUMOR_STORM',
    category: 'TRANSFER_DRAMA',
    rehabOnly: false,
    weight: 1.15,
    condition: (player, _club, week) => week >= 8 && (player.squad_role === 'FIRST_TEAM' || (player.age || 16) >= 17),
    title: 'ข่าวลือย้ายทีมสะพัดช่วงตลาดปิด แฟนบอลเริ่มกังวล',
    description:
      'สื่อกีฬารายงานข่าวลือว่าคุณอาจอำลาสโมสรหลังจบฤดูกาล จนแฟนบอลเข้ามาคอมเมนต์ถามไถ่ในโซเชียลกันอย่างล้นหลาม',
    choices: [
      {
        id: 'REASSURE_FANS',
        label: 'โพสต์ภาพใส่เสื้อสโมสรพร้อมข้อความ "โฟกัสเต็มร้อยเพื่อทีมนี้"',
        sublabel: 'สยบข่าวลือและเรียกความรักจากแฟนบอลกับโค้ช',
        cost: 0,
        effects: { coach_trust: 5, morale: 7, stat_xp: { composure: 0.2 } },
        outcomeText: 'แฟนบอลโล่งใจและแห่กดไลก์ให้กำลังใจอย่างล้นหลาม บรรยากาศในทีมกลับมาสงบสุข',
      },
      {
        id: 'STAY_SILENT_LEVERAGE',
        label: 'ไม่ตอบโต้ข่าวลือ ปล่อยให้บอร์ดบริหารเห็นมูลค่าในตัวคุณ',
        sublabel: 'เก็บความได้เปรียบไว้ต่อรองสัญญาในอนาคต',
        cost: 0,
        effects: { morale: 3, coach_trust: -1, stat_xp: { composure: 0.3 } },
        outcomeText: 'บอร์ดบริหารเริ่มตระหนักว่าต้องรีบดูแลคุณให้ดีขึ้นหากไม่อยากเสียดาวเด่นไป',
      },
    ],
  },
  {
    id: 'OFFWINDOW_CHARITY_MATCH',
    category: 'SPONSOR',
    rehabOnly: false,
    weight: 1.15,
    condition: (player) => (player.age || 16) >= 17,
    title: 'ตำนานลูกหนังชวนร่วมแมตช์การกุศลนัดพิเศษกลางสัปดาห์',
    description:
      'มูลนิธิกีฬาเยาวชนและอดีตตำนานนักฟุตบอลเชิญคุณไปร่วมกิจกรรมแมตช์การกุศลเพื่อระดมทุนสร้างสนามบอลให้โรงเรียนห่างไกล',
    choices: [
      {
        id: 'PLAY_CHARITY',
        label: 'ตอบรับลงโชว์ฝีเท้าในเกมการกุศลเต็มที่',
        sublabel: 'ได้ทั้งความสุข ชื่อเสียง และประสบการณ์จากรุ่นพี่ตำนาน',
        cost: 0,
        effects: { morale: 11, fatigue: 7, coach_trust: 2, stat_xp: { passing: 0.25, composure: 0.25 } },
        outcomeText: 'คุณได้แลกเปลี่ยนเทคนิคกับตำนานลูกหนังและสร้างรอยยิ้มให้ผู้ชมทั้งสนาม!',
      },
      {
        id: 'DONATE_ATTEND',
        label: 'ไปร่วมงานและร่วมบริจาคเงิน แต่ขอไม่ลงเตะเพื่อกันอาการบาดเจ็บ',
        sublabel: 'ได้ภาพลักษณ์ที่ดีมากโดยไม่กระทบความฟิต',
        cost: 2500,
        effects: { morale: 10, coach_trust: 4, fitness: 2 },
        outcomeText: 'ทั้งผู้จัดงานและเฮดโค้ชต่างชื่นชมความมีน้ำใจและความรอบคอบของคุณ',
      },
      {
        id: 'AUCTION_JERSEY',
        label: 'ส่งเสื้อแข่งพร้อมลายเซ็นไปร่วมประมูลแทนเพราะติดซ้อม',
        sublabel: 'มีส่วนร่วมอย่างเหมาะสมและพักผ่อนได้เต็มที่',
        cost: 0,
        effects: { morale: 5, fatigue: -4 },
        outcomeText: 'เสื้อของคุณถูกประมูลไปได้ราคาดีมากเพื่อสมทบทุนสร้างสนามให้เด็กๆ',
      },
    ],
  },
];
