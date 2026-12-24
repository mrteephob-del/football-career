/**
 * Club Awards & Individual Awards Engine.
 * Evaluates end-of-season club honors (League Title, Domestic Cup, Top-3 Qualification)
 * and individual honors (Golden Boot, Playmaker, Player of the Season, Young Player,
 * Team of the Season, and World Player of the Year / Ballon d'Or).
 */

import { getLeagueById } from '../data/mockDatabase.js';
import { calculateOVR } from './playerEngine.js';

export function createInitialTrophies() {
  return {
    club: [],
    individual: [],
    international: [],
  };
}

export function ensureTrophies(player) {
  const base = createInitialTrophies();
  if (!player?.trophies) return base;
  return {
    club: Array.isArray(player.trophies.club) ? player.trophies.club : [],
    individual: Array.isArray(player.trophies.individual) ? player.trophies.individual : [],
    international: Array.isArray(player.trophies.international) ? player.trophies.international : [],
  };
}

/**
 * Evaluates all Club & Individual awards earned in a completed season.
 */
export function evaluateSeasonAwards({
  player,
  club,
  leagueId,
  teamRank,
  goldenBootWinner,
  seasonNumber,
  endYear,
}) {
  const league = getLeagueById(leagueId);
  const isSenior = league?.type === 'SENIOR' || player.squad_role === 'FIRST_TEAM';
  const ovr = calculateOVR(player.attributes, player.position);
  const stats = player.season_stats || {};
  const matches = stats.matches || 0;
  const goals = stats.goals || 0;
  const assists = stats.assists || 0;
  const avgRating = stats.avg_rating || 0;
  const cleanSheets = stats.clean_sheets || 0;
  const seasonTag = `${endYear - 1}/${String(endYear).slice(-2)}`;

  const clubAwards = [];
  const individualAwards = [];

  // ==================== 1. CLUB AWARDS ====================
  if (teamRank === 1) {
    clubAwards.push({
      id: `CLUB_LEAGUE_CHAMP_S${seasonNumber}`,
      code: 'LEAGUE_TITLE',
      title: isSenior
        ? `แชมป์ลีกสูงสุด (${league?.short_name || 'League Champion'})`
        : `แชมป์ลีกเยาวชน (${league?.short_name || 'Youth Champion'})`,
      tier: isSenior ? 'GOLD' : 'SILVER',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `พา ${club.name} คว้าอันดับ 1 ของตารางประจำฤดูกาล ${seasonTag}`,
    });
  } else if (isSenior && teamRank <= 3) {
    clubAwards.push({
      id: `CLUB_CONTINENTAL_QUAL_S${seasonNumber}`,
      code: 'CONTINENTAL_QUAL',
      title: `อันดับ ${teamRank} ลีกสูงสุด (โควตาบอลทวีป)`,
      tier: 'BRONZE',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `จบอันดับที่ ${teamRank} ร่วมกับ ${club.name} คว้าสิทธิ์ลุยถ้วยทวีป`,
    });
  }

  // Simulated Domestic Cup run (higher chance for strong clubs & strong player impact)
  const cupBaseChance =
    (club.reputation >= 84 ? 0.28 : club.reputation >= 74 ? 0.16 : 0.08) +
    (avgRating >= 7.5 ? 0.12 : avgRating >= 7.0 ? 0.05 : 0) +
    (teamRank <= 2 ? 0.08 : 0);

  if (matches >= 6 && Math.random() < cupBaseChance) {
    clubAwards.push({
      id: `CLUB_CUP_S${seasonNumber}`,
      code: 'DOMESTIC_CUP',
      title: isSenior ? 'แชมป์ฟุตบอลถ้วยในประเทศ (Domestic Cup)' : 'แชมป์ฟุตบอลถ้วยเยาวชน (Youth Cup)',
      tier: isSenior ? 'GOLD' : 'SILVER',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `คว้าถ้วยน็อกเอาต์ประจำปีร่วมกับ ${club.name}`,
    });
  }

  // ==================== 2. INDIVIDUAL AWARDS ====================
  // Golden Boot
  if (goldenBootWinner?.isPlayer && goals >= 5) {
    individualAwards.push({
      id: `IND_GOLDEN_BOOT_S${seasonNumber}`,
      code: 'GOLDEN_BOOT',
      title: isSenior ? 'รางวัลดาวซัลโวลีกสูงสุด (Golden Boot)' : 'รางวัลดาวซัลโวลีกเยาวชน',
      tier: isSenior ? 'GOLD' : 'SILVER',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `ซัดไปทั้งหมด ${goals} ประตู ครองอันดับ 1 ดาวซัลโว`,
    });
  }

  // Playmaker Award (Top Assists)
  if (assists >= (isSenior ? 8 : 6)) {
    individualAwards.push({
      id: `IND_PLAYMAKER_S${seasonNumber}`,
      code: 'PLAYMAKER',
      title: 'รางวัลจอมแอสซิสต์ (Playmaker Award)',
      tier: isSenior ? 'GOLD' : 'SILVER',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `ทำไป ${assists} แอสซิสต์ สร้างสรรค์เกมรุกโดดเด่นที่สุดในลีก`,
    });
  }

  // Golden Glove for GK / Defensive Wall for CB
  if (player.position === 'GK' && cleanSheets >= 7 && avgRating >= 7.0) {
    individualAwards.push({
      id: `IND_GOLDEN_GLOVE_S${seasonNumber}`,
      code: 'GOLDEN_GLOVE',
      title: 'รางวัลถุงมือทองคำ (Golden Glove)',
      tier: isSenior ? 'GOLD' : 'SILVER',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `เก็บคลีนชีต ${cleanSheets} นัด (เรตติ้งเฉลี่ย ${avgRating.toFixed(2)})`,
    });
  }

  // Player of the Season
  if (matches >= 10 && avgRating >= 7.55) {
    individualAwards.push({
      id: `IND_POTS_S${seasonNumber}`,
      code: 'PLAYER_OF_SEASON',
      title: isSenior ? 'นักเตะยอดเยี่ยมประจำฤดูกาล (Player of the Season)' : 'นักเตะเยาวชนยอดเยี่ยมประจำฤดูกาล',
      tier: 'GOLD',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `โชว์ฟอร์มระดับมาสเตอร์พีซ เรตติ้งเฉลี่ย ${avgRating.toFixed(2)} (${goals}G ${assists}A)`,
    });
  }

  // Young Player of the Season
  if (player.age <= 21 && matches >= 8 && avgRating >= 7.15) {
    individualAwards.push({
      id: `IND_YPOS_S${seasonNumber}`,
      code: 'YOUNG_PLAYER',
      title: 'ดาวรุ่งยอดเยี่ยมแห่งปี (Young Player of the Year)',
      tier: 'SILVER',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `แจ้งเกิดเต็มตัวในวัย ${player.age} ปี ด้วยเรตติ้งเฉลี่ย ${avgRating.toFixed(2)}`,
    });
  }

  // Team of the Season
  if (matches >= 8 && avgRating >= 7.0) {
    individualAwards.push({
      id: `IND_TOTS_S${seasonNumber}`,
      code: 'TEAM_OF_SEASON',
      title: 'ติดทีมยอดเยี่ยมประจำฤดูกาล (Team of the Season)',
      tier: 'BRONZE',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `ได้รับเลือกติด 11 ผู้เล่นยอดเยี่ยมในตำแหน่ง ${player.position}`,
    });
  }

  // World Player of the Year / Ballon d'Or (Elite Senior milestone)
  if (
    isSenior &&
    ovr >= 80 &&
    matches >= 12 &&
    avgRating >= 7.8 &&
    (goals + assists >= 14 || teamRank === 1)
  ) {
    individualAwards.push({
      id: `IND_BALLON_DOR_S${seasonNumber}`,
      code: 'BALLON_DOR',
      title: 'รางวัลนักเตะยอดเยี่ยมแห่งปีของโลก (Ballon d\'Or)',
      tier: 'LEGEND',
      season: seasonNumber,
      year: endYear,
      seasonTag,
      clubName: club.name,
      detail: `สุดยอดนักฟุตบอลหมายเลข 1 ของโลกประจำปี ${endYear}! (OVR ${ovr}, เรตติ้ง ${avgRating.toFixed(2)})`,
    });
  }

  return {
    clubAwards,
    individualAwards,
    totalCount: clubAwards.length + individualAwards.length,
  };
}
