/**
 * 3-Tier Difficulty Configuration Engine (CASUAL / REALISTIC / HARDCORE).
 * Centralizes all balance modifiers across Character Creation, Trials, Matches,
 * Training XP, Injury Risk, and End-of-Season Promotion.
 */

export const DIFFICULTY_LEVELS = [
  {
    id: 'CASUAL',
    label: 'ง่าย (Casual)',
    shortLabel: 'ง่าย',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
    description: 'เหมาะสำหรับเล่นชิลล์ ปั้นตัวละครไว คัดตัวผ่านง่าย และบาดเจ็บน้อย',
    pointBuyBudget: 52,
    trialThresholdDelta: -5.0,
    keyMomentProbDelta: 8,
    trainingXpMult: 1.25,
    injuryRiskMult: 0.6,
    promotionTrustDelta: -6,
    promotionRatingDelta: -0.3,
    summaryBullets: ['แต้มสร้างตัว 52 แต้ม', 'เกณฑ์คัดตัว -5.0', 'โอกาส Key Moment +8%', 'ซ้อมไวขึ้น +25% • เจ็บน้อยลง 40%'],
  },
  {
    id: 'REALISTIC',
    label: 'ปกติ / สมจริง (Realistic)',
    shortLabel: 'สมจริง',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
    description: 'สมดุลมาตรฐานของเกม ท้าทายกำลังดีและพัฒนาฝีเท้าใกล้เคียงฟุตบอลจริง',
    pointBuyBudget: 40,
    trialThresholdDelta: 0,
    keyMomentProbDelta: 0,
    trainingXpMult: 1.0,
    injuryRiskMult: 1.0,
    promotionTrustDelta: 0,
    promotionRatingDelta: 0,
    summaryBullets: ['แต้มสร้างตัว 40 แต้ม', 'เกณฑ์คัดตัวมาตรฐาน', 'โอกาส Key Moment ปกติ', 'สมดุลบาดเจ็บ & การเลื่อนชั้นจริง'],
  },
  {
    id: 'HARDCORE',
    label: 'ยากมาก (Hardcore)',
    shortLabel: 'Hardcore',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/35',
    description: 'สำหรับสายโหด! คัดตัวหิน กดดันทุกจังหวะ ซ้อมช้าลง และเสี่ยงบาดเจ็บสูง',
    pointBuyBudget: 30,
    trialThresholdDelta: 4.5,
    keyMomentProbDelta: -7,
    trainingXpMult: 0.85,
    injuryRiskMult: 1.35,
    promotionTrustDelta: 6,
    promotionRatingDelta: 0.25,
    summaryBullets: ['แต้มสร้างตัว 30 แต้ม', 'เกณฑ์คัดตัว +4.5', 'โอกาส Key Moment -7%', 'ซ้อมช้าลง -15% • เสี่ยงเจ็บ +35%'],
  },
];

export function getDifficultyConfig(difficultyId = 'REALISTIC') {
  return (
    DIFFICULTY_LEVELS.find((d) => d.id === difficultyId) ||
    DIFFICULTY_LEVELS[1]
  );
}
