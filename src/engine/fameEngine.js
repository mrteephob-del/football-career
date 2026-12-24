/**
 * Reputation (0-100) & Social Media Followers Engine.
 * Match performance, Mixed Zone media interviews, awards, transfers,
 * and National Team / World Cup appearances all dynamically drive Reputation and Followers.
 */

import { clamp } from './playerEngine.js';

export const REPUTATION_TIERS = [
  { min: 90, id: 'LEGEND', label: 'ตำนานลูกหนังโลก', english: 'Global Legend', color: 'amber' },
  { min: 75, id: 'WORLD_CLASS', label: 'ซูเปอร์สตาร์เวิลด์คลาส', english: 'World Class', color: 'emerald' },
  { min: 60, id: 'NATIONAL_ICON', label: 'ขวัญใจระดับประเทศ', english: 'National Icon', color: 'sky' },
  { min: 40, id: 'LEAGUE_STAR', label: 'สตาร์ดังประจำลีก', english: 'League Star', color: 'violet' },
  { min: 20, id: 'RISING_STAR', label: 'ดาวรุ่งน่าจับตา', english: 'Rising Star', color: 'teal' },
  { min: 0, id: 'LOCAL', label: 'แข้งเยาวชนท้องถิ่น', english: 'Local Prospect', color: 'slate' },
];

export function getReputationTier(reputation = 10) {
  const rep = Math.max(0, Math.min(100, Number(reputation) || 0));
  return REPUTATION_TIERS.find((t) => rep >= t.min) || REPUTATION_TIERS[REPUTATION_TIERS.length - 1];
}

export function formatFollowers(count = 0) {
  const n = Math.max(0, Math.round(Number(count) || 0));
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2).replace(/\.0+$/, '')}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  }
  return n.toLocaleString('en-US');
}

export function formatFollowerDelta(delta = 0) {
  const n = Math.round(Number(delta) || 0);
  if (n === 0) return '0';
  const sign = n > 0 ? '+' : '-';
  return `${sign}${formatFollowers(Math.abs(n))}`;
}

/**
 * Computes exposure multiplier based on league tier, squad role, club rep, and current followers.
 */
function getStageExposureScale(player, club, league) {
  const isSenior = league?.type === 'SENIOR' || player?.squad_role === 'FIRST_TEAM';
  const tier = league?.tier || 1;
  const clubRep = club?.reputation ?? 65;

  let stageBase = 180; // Youth U17/U19
  if (isSenior) {
    if (tier === 1) stageBase = clubRep >= 84 ? 4200 : 1800;
    else if (tier === 2) stageBase = 750;
    else stageBase = 380;
  } else if (player?.squad_role === 'U19') {
    stageBase = 320;
  }

  // Compound social reach: popular players gain/lose larger raw numbers
  const currentFollowers = Math.max(200, player?.followers || 250);
  const organicScale = Math.round(currentFollowers * 0.025);

  return Math.max(stageBase, Math.min(stageBase * 18, stageBase + organicScale));
}

/**
 * Evaluates Followers & Reputation delta from a club match performance.
 */
export function calculateMatchFameImpact({
  player,
  club,
  league,
  played,
  rating = 6.5,
  goals = 0,
  assists = 0,
  isMotm = false,
  redCard = false,
  result = 'DRAW',
}) {
  if (!played) {
    return {
      followersDelta: 0,
      reputationDelta: 0,
      socialNote: null,
    };
  }

  const scale = getStageExposureScale(player, club, league);
  let followerFactor = 0;
  let repDelta = 0;
  let socialNote = null;

  // Performance Rating curve
  if (rating >= 8.8) {
    followerFactor += 2.6;
    repDelta += 3;
    socialNote = '🔥 คลิปไฮไลต์ฟอร์มเทพของคุณไวรัลไปทั่วโซเชียล!';
  } else if (rating >= 8.0) {
    followerFactor += 1.65;
    repDelta += 2;
    socialNote = '⭐ แฟนบอลแห่กดติดตามหลังโชว์ฟอร์มระดับท็อป!';
  } else if (rating >= 7.3) {
    followerFactor += 0.85;
    repDelta += 1;
  } else if (rating >= 6.5) {
    followerFactor += result === 'WIN' ? 0.3 : 0.05;
  } else if (rating >= 5.8) {
    followerFactor -= 0.45;
    if (result === 'LOSS') repDelta -= 1;
    socialNote = '📉 ฟอร์มฝืดในนัดนี้ทำให้แฟนบอลบางส่วนเริ่มวิจารณ์และกดอันฟอล';
  } else {
    followerFactor -= 1.25;
    repDelta -= 2;
    socialNote = '💢 ฟอร์มต่ำกว่ามาตรฐานอย่างหนัก! โดนทัวร์ลงจนยอดผู้ติดตามร่วง';
  }

  // Goal / Assist / MOTM bonuses
  if (goals >= 3) {
    followerFactor += 2.2;
    repDelta += 2;
    socialNote = `⚽⚽⚽ แฮตทริกสะเทือนโซเชียล! แฮชแท็กชื่อ ${player.name} พุ่งติดเทรนด์ทันที`;
  } else if (goals === 2) {
    followerFactor += 1.1;
    repDelta += 1;
  } else if (goals === 1) {
    followerFactor += 0.45;
  }

  if (assists >= 2) {
    followerFactor += 0.7;
  } else if (assists === 1) {
    followerFactor += 0.25;
  }

  if (isMotm) {
    followerFactor += 0.85;
    repDelta += 1;
  }

  // Red card backlash
  if (redCard) {
    followerFactor -= 1.35;
    repDelta -= 2;
    socialNote = '🟥 ใบแดงทำให้เกิดกระแสวิพากษ์วิจารณ์หนัก ยอดผู้ติดตามลดลง';
  }

  const variance = 0.9 + Math.random() * 0.22;
  const followersDelta = Math.round(scale * followerFactor * variance);

  return {
    followersDelta,
    reputationDelta: clamp(repDelta, -4, 5),
    socialNote,
  };
}

/**
 * Evaluates Followers & Reputation delta from a Mixed Zone Media Interview choice.
 * Depends on BOTH the scenario (win/goals/MOTM vs loss/red card) and the tone chosen!
 */
export function calculateInterviewFameImpact({
  player,
  club,
  league,
  scenario = 'MOTM',
  choiceId = 'TEAM_FIRST',
  skipped = false,
}) {
  const scale = getStageExposureScale(player, club, league);
  const isNegativeScenario =
    scenario === 'RED_CARD' || scenario === 'HEAVY_LOSS' || scenario === 'POOR_FORM';

  if (skipped) {
    if (isNegativeScenario) {
      return {
        followersDelta: -Math.round(scale * 0.45),
        reputationDelta: -1,
        socialNote: '🤐 เดินหนีสื่อหลังเกมแย่ แฟนบอลบางส่วนไม่พอใจและกดเลิกติดตาม',
      };
    }
    return {
      followersDelta: 0,
      reputationDelta: 0,
      socialNote: null,
    };
  }

  let followerFactor = 0;
  let repDelta = 0;
  let socialNote = '';

  if (choiceId === 'TEAM_FIRST') {
    if (isNegativeScenario) {
      // Owning up after a loss/red card saves face and builds respect!
      followerFactor = 0.55;
      repDelta = 1;
      socialNote = '👏 คำขอโทษและความเป็นมืออาชีพได้ใจแฟนบอล ยอดผู้ติดตามเพิ่มขึ้น';
    } else {
      followerFactor = 0.75;
      repDelta = 2;
      socialNote = '💚 ความถ่อมตัวและให้เกียรติเพื่อนร่วมทีมช่วยเพิ่มชื่อเสียงอย่างมั่นคง';
    }
  } else if (choiceId === 'CONFIDENT') {
    if (isNegativeScenario) {
      // Talking tough after a bad game splits fans
      followerFactor = -0.35;
      repDelta = -1;
      socialNote = '🤨 แฟนบอลบางส่วนมองว่าคำให้สัมภาษณ์ดูมั่นใจเกินไปหลังเกมแพ้';
    } else {
      // Viral superstar charisma after shining!
      followerFactor = 1.65;
      repDelta = 2;
      socialNote = '🚀 คำให้สัมภาษณ์สุดมั่นใจกลายเป็นโควตไวรัล! ยอดผู้ติดตามพุ่งกระฉูด';
    }
  } else if (choiceId === 'BLUNT') {
    if (isNegativeScenario) {
      // Blaming ref/tactics after losing causes backlash & unfollows!
      followerFactor = -1.2;
      repDelta = -3;
      socialNote = '🔥 ดราม่าร้อนแรง! แฟนบอลและสื่อรุมวิจารณ์คำพูดจนยอดผู้ติดตามลดฮวบ';
    } else {
      // Trash talk after a brace/MOTM: high viral followers, slight reputation risk
      followerFactor = 1.25;
      repDelta = -1;
      socialNote = '⚡ คำพูดตรงไปตรงมาจุดกระแสดราม่าไวรัล ดึงคนมากดติดตามเพิ่มแต่ชื่อเสียงแอบสะเทือน';
    }
  }

  return {
    followersDelta: Math.round(scale * followerFactor),
    reputationDelta: repDelta,
    socialNote,
  };
}

/**
 * Evaluates Followers & Reputation boost from International Matches, World Cup, Awards, or Transfers.
 */
export function calculateMilestoneFameImpact(player, type, extra = {}) {
  const currentFollowers = Math.max(300, player?.followers || 250);

  switch (type) {
    case 'INTL_QUALIFIER': {
      const won = Boolean(extra.won);
      const goals = extra.goals || 0;
      const base = Math.max(2500, Math.round(currentFollowers * 0.08));
      return {
        followersDelta: Math.round(base * (won ? 1.4 : 0.7) + goals * 3500),
        reputationDelta: won ? 2 + (goals > 0 ? 1 : 0) : 1,
      };
    }
    case 'WORLD_CUP_FINISH': {
      const outcome = extra.outcome;
      const mult =
        outcome === 'CHAMPION'
          ? 2.2
          : outcome === 'RUNNER_UP'
            ? 1.4
            : outcome === 'SEMI_FINAL'
              ? 0.9
              : 0.45;
      const flat =
        outcome === 'CHAMPION'
          ? 1_800_000
          : outcome === 'RUNNER_UP'
            ? 850_000
            : outcome === 'SEMI_FINAL'
              ? 420_000
              : 140_000;
      return {
        followersDelta: Math.round(flat + currentFollowers * mult * 0.35),
        reputationDelta:
          outcome === 'CHAMPION' ? 14 : outcome === 'RUNNER_UP' ? 9 : outcome === 'SEMI_FINAL' ? 6 : 3,
      };
    }
    case 'SEASON_AWARDS': {
      const count = extra.count || 0;
      const hasBallonDor = Boolean(extra.hasBallonDor);
      if (count <= 0) return { followersDelta: 0, reputationDelta: 0 };
      const base = Math.max(5000, Math.round(currentFollowers * 0.12)) * count;
      return {
        followersDelta: base + (hasBallonDor ? 2_500_000 : 0),
        reputationDelta: Math.min(12, count * 2 + (hasBallonDor ? 8 : 0)),
      };
    }
    case 'TRANSFER': {
      const clubRep = extra.clubRep ?? 72;
      const isFavorite = Boolean(extra.isFavoriteClub);
      const base = clubRep >= 84 ? 45_000 : clubRep >= 74 ? 14_000 : 3_500;
      return {
        followersDelta: Math.round((base + currentFollowers * 0.1) * (isFavorite ? 1.4 : 1)),
        reputationDelta: clubRep >= 84 ? 4 : clubRep >= 74 ? 2 : 1,
      };
    }
    default:
      return { followersDelta: 0, reputationDelta: 0 };
  }
}
