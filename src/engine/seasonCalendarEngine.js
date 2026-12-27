/**
 * Unified Season Calendar Engine
 * Aggregates every upcoming & past milestone across a season with exact calendar dates (year, month, day):
 *  - Domestic League fixtures (Home/Away)
 *  - Continental Club Cup knockout rounds (UCL / ACL / Libertadores / etc.)
 *  - FIFA International Break World Cup Qualifiers
 *  - Transfer Windows (Winter)
 *  - End-of-Season Awards Ceremony (May 25)
 *  - FIFA World Cup Finals (June 11 in World Cup years: 2030, 2034, 2038...)
 */

import { getClubById, getNationalityById } from '../data/mockDatabase.js';
import {
  getGameDate,
  THAI_MONTHS,
  THAI_SHORT_MONTHS,
  TOTAL_SEASON_WEEKS,
} from './calendarEngine.js';
import {
  INTERNATIONAL_BREAK_WEEKS,
  evaluateNationalTeamStanding,
  getConfederationQualifierStatus,
  getNextWorldCupYear,
  getWorldCupHost,
  isWorldCupYear,
} from './worldCupEngine.js';
import {
  FIFA_WORLD_CUP_LOGO_URL,
  resolveContinentalCupLogoUrl,
  resolveLeagueLogoUrl,
  resolveNationalTeamLogoUrl,
} from '../data/packs/clubLogos.js';

function makeIso(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function buildSeasonCalendar({
  state,
  currentClub,
  currentLeague,
  totalSeasonWeeks = TOTAL_SEASON_WEEKS,
}) {
  const player = state?.player;
  if (!player) {
    return { events: [], months: [], nextWorldCup: null, summary: null };
  }

  const season = state.season || 1;
  const currentWeek = state.week || 1;
  const totalWeeks = Math.max(30, totalSeasonWeeks || TOTAL_SEASON_WEEKS);
  const seasonStartDate = getGameDate(season, 1, totalWeeks);
  const seasonEndDate = getGameDate(season, totalWeeks, totalWeeks);
  const startYear = seasonStartDate.startYear;
  const endYear = seasonEndDate.endYear;
  const seasonLabel = seasonEndDate.seasonLabel;

  const events = [];
  const leagueLogoUrl = currentLeague?.id ? resolveLeagueLogoUrl(currentLeague.id) : null;

  // 1. DOMESTIC LEAGUE FIXTURES (state.schedule is keyed by week: { [week]: { round, week, fixtures } })
  const scheduleObj = state.schedule || {};
  const roundEntries = Object.values(scheduleObj).sort((a, b) => (a.week || 0) - (b.week || 0));
  const totalRounds = roundEntries.length;

  for (const roundData of roundEntries) {
    const match = (roundData.fixtures || []).find(
      (f) => f.home_id === player.club_id || f.away_id === player.club_id
    );
    if (!match) continue;

    const isHome = match.home_id === player.club_id;
    const oppId = isHome ? match.away_id : match.home_id;
    const oppClub = getClubById(oppId);
    if (!oppClub) continue;

    const matchWeek = Number(roundData.week) || 1;
    const date = getGameDate(season, matchWeek, totalWeeks);
    const isPast = matchWeek < currentWeek;
    const isToday = matchWeek === currentWeek;

    events.push({
      id: `LEAGUE_R${roundData.round}_W${matchWeek}`,
      category: 'LEAGUE',
      categoryLabel: currentLeague?.short_name || currentLeague?.name || 'บอลลีก',
      shortChip: `${isHome ? 'H' : 'A'} vs ${oppClub.short_name}`,
      week: matchWeek,
      year: date.year,
      month: date.month,
      day: date.day,
      iso: date.iso,
      sortKey: matchWeek * 10 + 1,
      dayLabel: `${date.day} ${date.thaiShortMonth}`,
      fullDate: date.fullFormatted,
      title: `${isHome ? 'เหย้า' : 'เยือน'} พบ ${oppClub.name}`,
      subtitle: `${currentLeague?.name || 'ลีก'} • นัดที่ ${roundData.round}/${totalRounds} (${isHome ? 'ในบ้าน' : 'นอกบ้าน'})`,
      details: [
        { label: 'รายการแข่งขัน', value: currentLeague?.name || 'ลีกในประเทศ' },
        { label: 'รอบการแข่งขัน', value: `นัดที่ ${roundData.round} จาก ${totalRounds}` },
        { label: 'สนามแข่งขัน', value: isHome ? `เหย้า (${currentClub?.name || ''})` : `เยือน (${oppClub.name})` },
        { label: 'ความแกร่งคู่แข่ง', value: `Rep ${oppClub.reputation || '-'}` },
      ],
      club: oppClub,
      myClub: currentClub,
      isHome,
      logoUrl: leagueLogoUrl,
      status: isPast ? 'PAST' : isToday ? 'TODAY' : 'UPCOMING',
      weeksUntil: Math.max(0, matchWeek - currentWeek),
    });
  }

  // 2. CONTINENTAL CLUB CUP (UCL / ACL / Libertadores / etc.)
  const cup = state.continentalCup;
  if (cup && cup.season === season && Array.isArray(cup.rounds)) {
    const cupLogoUrl = resolveContinentalCupLogoUrl(cup.confederationId || 'UEFA');
    cup.rounds.forEach((r, idx) => {
      const date = getGameDate(season, r.unlockWeek, totalWeeks);
      const oppClub = r.opponent ? getClubById(r.opponent.id) || r.opponent : null;
      const isElimBeforeThis = cup.status === 'ELIMINATED' && !r.played;
      const isReadyNow =
        cup.status === 'ACTIVE' &&
        idx === cup.currentRoundIndex &&
        !r.played &&
        currentWeek >= r.unlockWeek;

      let status = 'UPCOMING';
      if (r.played) status = 'PAST';
      else if (isElimBeforeThis) status = 'ELIMINATED';
      else if (isReadyNow) status = 'READY';

      let resultLabel = null;
      let resultTone = null;
      if (r.played && r.result) {
        const penStr = r.result.penalties
          ? ` (จุดโทษ ${r.result.penalties.myPen}-${r.result.penalties.oppPen})`
          : '';
        resultLabel = `${r.result.myGoals} - ${r.result.oppGoals}${penStr}`;
        resultTone = r.result.won ? 'WIN' : 'LOSS';
      }

      events.push({
        id: `CUP_${cup.cupId}_${r.key}`,
        category: 'CONTINENTAL_CUP',
        categoryLabel: cup.shortName,
        shortChip: `${cup.shortName} ${r.shortLabel}`,
        week: r.unlockWeek,
        year: date.year,
        month: date.month,
        day: date.day,
        iso: date.iso,
        sortKey: r.unlockWeek * 10 + 3,
        dayLabel: `${date.day} ${date.thaiShortMonth}`,
        fullDate: date.fullFormatted,
        title: `${cup.shortName} ${r.label}${oppClub ? ` พบ ${oppClub.name}` : ''}`,
        subtitle: `${cup.name} • รอบน็อกเอาต์ (หากเสมอ 90' ดวลจุดโทษ)`,
        details: [
          { label: 'ทัวร์นาเมนต์', value: cup.name },
          { label: 'รอบ', value: r.label },
          { label: 'คู่แข่ง', value: oppClub ? `${oppClub.name} (Rep ${oppClub.reputation || '-'})` : '-' },
          {
            label: 'สถานะ',
            value: resultLabel
              ? `${r.result?.won ? 'ชนะ' : 'แพ้'} ${resultLabel}`
              : isReadyNow
                ? 'พร้อมลงสนามแล้ว!'
                : isElimBeforeThis
                  ? 'ตกรอบก่อนหน้านี้แล้ว'
                  : `เปิดแข่งสัปดาห์ที่ ${r.unlockWeek}`,
          },
        ],
        club: oppClub,
        myClub: currentClub,
        logoUrl: cupLogoUrl,
        status,
        resultLabel,
        resultTone,
        weeksUntil: Math.max(0, r.unlockWeek - currentWeek),
        actionType: isReadyNow ? 'PLAY_CUP' : null,
      });
    });
  }

  // 3. INTERNATIONAL BREAKS (FIFA WORLD CUP QUALIFIERS)
  const nation = getNationalityById(player.nationality_id || 'THA');
  const standing = evaluateNationalTeamStanding(player);
  const qualStatus = getConfederationQualifierStatus(player);
  const nationLogoUrl = resolveNationalTeamLogoUrl(nation?.id);

  INTERNATIONAL_BREAK_WEEKS.forEach((brkWeek, idx) => {
    if (brkWeek > totalWeeks) return;
    const date = getGameDate(season, brkWeek, totalWeeks);
    const isPast = brkWeek < currentWeek;
    const isToday = brkWeek === currentWeek;

    events.push({
      id: `FIFA_BREAK_S${season}_W${brkWeek}`,
      category: 'INTERNATIONAL',
      categoryLabel: 'ฟีฟ่าเดย์',
      shortChip: `ฟีฟ่าเดย์ #${idx + 1}`,
      week: brkWeek,
      year: date.year,
      month: date.month,
      day: date.day,
      iso: date.iso,
      sortKey: brkWeek * 10 + 2,
      dayLabel: `${date.day} ${date.thaiShortMonth}`,
      fullDate: date.fullFormatted,
      title: `ฟีฟ่าเดย์รอบที่ ${idx + 1} • ${qualStatus.slotMeta.qualifierLabel}`,
      subtitle: `ทีมชาติ${nation?.name || ''} (${qualStatus.slotMeta.name})`,
      details: [
        { label: 'ทีมชาติ', value: `${nation?.flag || ''} ทีมชาติ${nation?.name || ''}` },
        { label: 'โซนคัดเลือก', value: qualStatus.slotMeta.name },
        { label: 'โอกาสถูกเรียกติดทีม', value: `${standing.selectionChance}% (${standing.statusLabel})` },
        { label: 'สถานะคัดบอลโลก', value: qualStatus.statusLabel },
      ],
      logoUrl: nationLogoUrl || FIFA_WORLD_CUP_LOGO_URL,
      flag: nation?.flag,
      status: isPast ? 'PAST' : isToday ? 'TODAY' : 'UPCOMING',
      weeksUntil: Math.max(0, brkWeek - currentWeek),
    });
  });

  // 4. WINTER TRANSFER WINDOW MILESTONE
  const winterWeek = Math.round(totalWeeks * 0.5);
  const winterDate = getGameDate(season, winterWeek, totalWeeks);
  events.push({
    id: `TRANSFER_WINTER_S${season}`,
    category: 'MILESTONE',
    categoryLabel: 'ตลาดซื้อขาย',
    shortChip: 'ตลาดฤดูหนาว',
    week: winterWeek,
    year: winterDate.year,
    month: winterDate.month,
    day: winterDate.day,
    iso: winterDate.iso,
    sortKey: winterWeek * 10 + 4,
    dayLabel: `${winterDate.day} ${winterDate.thaiShortMonth}`,
    fullDate: winterDate.fullFormatted,
    title: 'ตลาดซื้อขายนักเตะรอบฤดูหนาว (Winter Window)',
    subtitle: 'ข้อเสนอย้ายทีมและยืมตัวกลางฤดูกาลอัปเดตใหม่ตามฟอร์มล่าสุด',
    details: [
      { label: 'ช่วงเวลา', value: `กลางฤดูกาล (สัปดาห์ที่ ${winterWeek})` },
      { label: 'สิ่งที่เกิดขึ้น', value: 'สโมสรต่าง ๆ จะยื่นข้อเสนอซื้อตัวและยืมตัวใหม่ตามฟอร์มและ OVR ปัจจุบัน' },
    ],
    status: winterWeek < currentWeek ? 'PAST' : winterWeek === currentWeek ? 'TODAY' : 'UPCOMING',
    weeksUntil: Math.max(0, winterWeek - currentWeek),
  });

  // 5. END-OF-SEASON AWARDS CEREMONY (May 25 of endYear)
  const awardsDay = 25;
  const awardsMonth = 5;
  events.push({
    id: `AWARDS_GALA_S${season}`,
    category: 'AWARDS',
    categoryLabel: 'งานประกาศรางวัล',
    shortChip: 'ประกาศรางวัล',
    week: totalWeeks + 1,
    year: endYear,
    month: awardsMonth,
    day: awardsDay,
    iso: makeIso(endYear, awardsMonth, awardsDay),
    sortKey: (totalWeeks + 1) * 10,
    dayLabel: `${awardsDay} ${THAI_SHORT_MONTHS[awardsMonth - 1]}`,
    fullDate: `${awardsDay} ${THAI_MONTHS[awardsMonth - 1]} ${endYear}`,
    title: `งานประกาศรางวัลประจำฤดูกาล ${seasonLabel}`,
    subtitle: 'พิธีมอบถ้วยแชมป์ลีก & รางวัลส่วนตัวแห่งปี (Season Awards Gala)',
    details: [
      { label: 'รางวัลสโมสร', value: 'ถ้วยแชมป์ลีก, สิทธิ์เลื่อนชั้น/ตกชั้น และโควตาบอลถ้วยทวีปฤดูกาลหน้า' },
      { label: 'รางวัลส่วนตัว', value: 'ดาวซัลโว (Golden Boot), จอมแอสซิสต์ (Playmaker), นักเตะยอดเยี่ยม (POTY), ดาวรุ่งยอดเยี่ยม และ Team of the Season' },
      { label: 'วันจัดงาน', value: `หลังจบนัดสุดท้ายของฤดูกาล (พฤษภาคม ${endYear})` },
    ],
    status: 'UPCOMING',
    weeksUntil: Math.max(1, totalWeeks - currentWeek + 1),
  });

  // 6. FIFA WORLD CUP (June 11 of World Cup year)
  const wcThisSeason = isWorldCupYear(endYear);
  const nextWcYear = getNextWorldCupYear(endYear);
  const nextWcHost = getWorldCupHost(nextWcYear);

  if (wcThisSeason) {
    const wcDay = 11;
    const wcMonth = 6;
    events.push({
      id: `WORLD_CUP_${endYear}`,
      category: 'WORLD_CUP',
      categoryLabel: `WORLD CUP ${endYear}`,
      shortChip: `FIFA WC ${endYear}`,
      week: totalWeeks + 2,
      year: endYear,
      month: wcMonth,
      day: wcDay,
      iso: makeIso(endYear, wcMonth, wcDay),
      sortKey: (totalWeeks + 2) * 10,
      dayLabel: `${wcDay} ${THAI_SHORT_MONTHS[wcMonth - 1]}`,
      fullDate: `${wcDay} ${THAI_MONTHS[wcMonth - 1]} ${endYear}`,
      title: `ศึกฟุตบอลโลก FIFA World Cup ${endYear} (48 ทีม)`,
      subtitle: `เจ้าภาพ: ${nextWcHost} • ลีกทุกประเทศพักแข่งตลอดทัวร์นาเมนต์`,
      details: [
        { label: 'เจ้าภาพ', value: nextWcHost },
        { label: 'รูปแบบแข่งขัน', value: '48 ทีม (12 กลุ่ม) → รอบ 32 → รอบ 16 → รอบ 8 → รอบรอง → รอบชิง' },
        { label: 'สถานะทีมชาติของคุณ', value: `${nation?.flag || ''} ${nation?.name || ''}: ${qualStatus.statusLabel}` },
        { label: 'รางวัลเกียรติยศ', value: 'แชมป์ฟุตบอลโลก, World Cup Golden Boot, Golden Ball' },
      ],
      logoUrl: FIFA_WORLD_CUP_LOGO_URL,
      status: 'UPCOMING',
      weeksUntil: Math.max(1, totalWeeks - currentWeek + 2),
    });
  }

  events.sort((a, b) => a.sortKey - b.sortKey);

  // Build ordered list of calendar months for the season (July startYear -> May endYear, plus June if WC year)
  const months = [];
  for (let m = 7; m <= 12; m += 1) {
    months.push({
      key: `${startYear}-${String(m).padStart(2, '0')}`,
      year: startYear,
      month: m,
      label: `${THAI_MONTHS[m - 1]} ${startYear}`,
      shortLabel: `${THAI_SHORT_MONTHS[m - 1]}`,
    });
  }
  const endMonthLimit = wcThisSeason ? 6 : 5;
  for (let m = 1; m <= endMonthLimit; m += 1) {
    months.push({
      key: `${endYear}-${String(m).padStart(2, '0')}`,
      year: endYear,
      month: m,
      label: `${THAI_MONTHS[m - 1]} ${endYear}`,
      shortLabel: `${THAI_SHORT_MONTHS[m - 1]}`,
    });
  }

  const upcomingEvents = events.filter((e) => e.status !== 'PAST' && e.status !== 'ELIMINATED');
  const nextLeagueMatch = upcomingEvents.find((e) => e.category === 'LEAGUE') || null;
  const nextSpecialEvent =
    upcomingEvents.find((e) =>
      ['CONTINENTAL_CUP', 'INTERNATIONAL', 'WORLD_CUP', 'AWARDS'].includes(e.category)
    ) || null;

  return {
    events,
    months,
    seasonLabel,
    startYear,
    endYear,
    nextWorldCup: {
      year: nextWcYear,
      host: nextWcHost,
      seasonsAway: Math.max(0, nextWcYear - endYear),
      isThisSeason: wcThisSeason,
      qualStatus,
      nation,
    },
    summary: {
      totalEvents: events.length,
      upcomingCount: upcomingEvents.length,
      nextLeagueMatch,
      nextSpecialEvent,
    },
  };
}
