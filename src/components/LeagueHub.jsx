import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Flame,
  Globe,
  Layers,
  Lock,
  Play,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getClubById, getCountryById, getWorldPyramidStructure } from '../data/mockDatabase';
import { getContinentalCupMeta } from '../engine/continentalCupEngine';
import { formatCurrency } from '../engine/playerEngine';
import { formatFollowerDelta } from '../engine/fameEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, LeagueBadge } from './ui/StatHelpers';
import { resolveContinentalCupLogoUrl } from '../data/packs/clubLogos';

/**
 * Deterministic seeded PRNG so any world league's standings progress consistently week-by-week.
 */
function seededHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Simulates a realistic live league table for any of the 50 world leagues up to the current week.
 */
function buildWorldLeagueTable(league, season, week, totalSeasonWeeks = 30) {
  const clubs = league?.clubs || [];
  if (clubs.length < 2) return [];

  const totalMatchesPerTeam = Math.max(18, (clubs.length - 1) * 2);
  const progress = Math.min(1, Math.max(0, (week - 1) / Math.max(1, totalSeasonWeeks)));
  const roundsPlayed = Math.min(totalMatchesPerTeam, Math.round(progress * totalMatchesPerTeam));

  const table = clubs.map((c) => ({
    club_id: c.id,
    name: c.name,
    short_name: c.short_name,
    reputation: c.reputation || 65,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    points: 0,
    form: [],
  }));

  const rng = makeRng(seededHash(`${league.id}_S${season}`));
  const n = table.length;

  for (let r = 0; r < roundsPlayed; r++) {
    // Deterministic pairing per round
    const order = [...Array(n).keys()].sort((a, b) => {
      const ha = seededHash(`${league.id}_${season}_R${r}_${a}`);
      const hb = seededHash(`${league.id}_${season}_R${r}_${b}`);
      return ha - hb;
    });

    for (let i = 0; i + 1 < n; i += 2) {
      const home = table[order[i]];
      const away = table[order[i + 1]];
      const diff = (home.reputation - away.reputation + 2.5) / 14;
      const hGoals = Math.max(0, Math.round(1.3 + diff * 0.65 + (rng() - 0.5) * 2.1));
      const aGoals = Math.max(0, Math.round(1.05 - diff * 0.55 + (rng() - 0.5) * 2.0));

      home.played += 1;
      away.played += 1;
      home.gf += hGoals;
      home.ga += aGoals;
      away.gf += aGoals;
      away.ga += hGoals;

      if (hGoals > aGoals) {
        home.won += 1;
        home.points += 3;
        home.form.push('W');
        away.lost += 1;
        away.form.push('L');
      } else if (aGoals > hGoals) {
        away.won += 1;
        away.points += 3;
        away.form.push('W');
        home.lost += 1;
        home.form.push('L');
      } else {
        home.drawn += 1;
        home.points += 1;
        home.form.push('D');
        away.drawn += 1;
        away.points += 1;
        away.form.push('D');
      }
    }
  }

  for (const row of table) {
    row.gd = row.gf - row.ga;
    row.form = row.form.slice(-5);
  }

  return table.sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf || b.reputation - a.reputation);
}

export default function LeagueHub() {
  const {
    state,
    currentClub,
    currentLeague,
    currentCountry,
    currencySymbol,
    totalSeasonWeeks,
    dbVersion,
    openClubProfile,
    continentalCupReadyRound,
    playContinentalCupRound,
  } = useGame();
  const { player, leagueTable, aiScorers, schedule, week, season = 1, continentalCup } = state;

  const [viewMode, setViewMode] = useState(continentalCupReadyRound ? 'CONTINENTAL' : 'MY_LEAGUE'); // 'MY_LEAGUE' | 'CONTINENTAL' | 'WORLD_PYRAMID'
  const [selectedRegion, setSelectedRegion] = useState('UEFA');
  const [expandedLeagues, setExpandedLeagues] = useState({});
  const [inspectedWorldLeague, setInspectedWorldLeague] = useState(null); // { league, country }
  const [cupApproach, setCupApproach] = useState('BALANCED');
  const [lastCupResult, setLastCupResult] = useState(null);

  const inspectedWorldTable = useMemo(() => {
    if (!inspectedWorldLeague?.league) return [];
    if (inspectedWorldLeague.league.id === currentLeague?.id) {
      return leagueTable;
    }
    return buildWorldLeagueTable(
      inspectedWorldLeague.league,
      season,
      week,
      totalSeasonWeeks || 30
    );
  }, [inspectedWorldLeague, currentLeague?.id, leagueTable, season, week, totalSeasonWeeks]);

  const worldPyramid = useMemo(() => getWorldPyramidStructure(), [dbVersion]);
  const activeRegionData = useMemo(
    () => worldPyramid.find((r) => r.id === selectedRegion) || worldPyramid[0],
    [worldPyramid, selectedRegion]
  );

  const leagueCountry = useMemo(
    () => (currentLeague?.country_id ? getCountryById(currentLeague.country_id) : null),
    [currentLeague?.country_id]
  );

  const topScorers = useMemo(() => {
    if (!player || !currentClub) return [];
    return [
      ...aiScorers,
      {
        id: 'PLAYER',
        name: player.name,
        club_id: currentClub.id,
        club_short: currentClub.short_name,
        club_color: currentClub.primary_color,
        goals: player.season_stats.goals,
        isPlayer: true,
      },
    ]
      .sort((a, b) => b.goals - a.goals)
      .slice(0, 8);
  }, [aiScorers, player, currentClub]);

  const upcomingFixtures = useMemo(() => {
    if (!schedule || !currentClub) return [];
    return Object.values(schedule)
      .filter((r) => r.week >= week)
      .slice(0, 5)
      .map((r) => {
        const f = r.fixtures.find(
          (fx) => fx.home_id === currentClub.id || fx.away_id === currentClub.id
        );
        if (!f) return null;
        return {
          round: r.round,
          week: r.week,
          isHome: f.home_id === currentClub.id,
          homeClub: getClubById(f.home_id),
          awayClub: getClubById(f.away_id),
        };
      })
      .filter(Boolean);
  }, [schedule, currentClub, week]);

  if (!player || !currentClub) return null;

  const promoSlots = currentLeague?.type === 'SENIOR' ? (currentLeague?.promotion_slots ?? 0) : 0;
  const relegSlots = currentLeague?.type === 'SENIOR' ? (currentLeague?.relegation_slots ?? 0) : 0;
  const totalTeams = leagueTable.length;
  const totalRounds = schedule ? Object.keys(schedule).length : 18;

  return (
    <div className="space-y-6">
      {/* Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LeagueBadge league={currentLeague} size="lg" />
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
              <span>{leagueCountry?.flag || '🌍'}</span>
              <span>
                {leagueCountry?.confederation_id || 'GLOBAL'} • {currentLeague?.type === 'YOUTH' ? 'Youth League' : `Division ${currentLeague?.tier || 1}`}
              </span>
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {currentLeague?.name}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('MY_LEAGUE')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              viewMode === 'MY_LEAGUE'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
            }`}
          >
            
            <span>ตารางลีกของฉัน</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('CONTINENTAL')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              viewMode === 'CONTINENTAL'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400'
            }`}
          >
            
            <span>{continentalCup?.shortName || getContinentalCupMeta(currentCountry?.id).shortName} / ถ้วยทวีป</span>
            {continentalCupReadyRound && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('WORLD_PYRAMID')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              viewMode === 'WORLD_PYRAMID'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
            }`}
          >
            
            <span>สำรวจ 6 ภูมิภาค & ทุก Division</span>
          </button>
        </div>
      </div>

      {/* ==================== VIEW 1: MY LEAGUE TABLE ==================== */}
      {viewMode === 'MY_LEAGUE' && (
        <>
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                
                <h3 className="text-sm font-extrabold text-slate-900">
                  ตารางคะแนนลีก ({totalTeams} ทีม • {totalRounds} นัด)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                {promoSlots > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    
                    อันดับ 1–{promoSlots} เลื่อนชั้น (Promotion)
                  </span>
                )}
                {relegSlots > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    ท้ายตาราง {relegSlots} ทีม ตกชั้น (Relegation)
                  </span>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-100">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-3">สโมสร</th>
                    <th className="py-3 px-2 text-center">แข่ง</th>
                    <th className="py-3 px-2 text-center">ชนะ</th>
                    <th className="py-3 px-2 text-center">เสมอ</th>
                    <th className="py-3 px-2 text-center">แพ้</th>
                    <th className="py-3 px-2 text-center hidden sm:table-cell">ได้</th>
                    <th className="py-3 px-2 text-center hidden sm:table-cell">เสีย</th>
                    <th className="py-3 px-2 text-center">ต่าง</th>
                    <th className="py-3 px-3 text-center text-slate-900">คะแนน</th>
                    <th className="py-3 px-4 text-center">ฟอร์ม 5 นัด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {leagueTable.map((row, idx) => {
                    const rank = idx + 1;
                    const isPlayerTeam = row.club_id === currentClub.id;
                    const isChampionOrPromo =
                      rank === 1 || (promoSlots > 0 && rank <= promoSlots);
                    const isRelegationZone =
                      relegSlots > 0 && rank > totalTeams - relegSlots;
                    const clubObj = getClubById(row.club_id);

                    const zoneBorder = isChampionOrPromo
                      ? 'border-l-4 border-l-emerald-500'
                      : isRelegationZone
                        ? 'border-l-4 border-l-rose-500'
                        : 'border-l-4 border-l-transparent';

                    return (
                      <tr
                        key={row.club_id}
                        onClick={() => openClubProfile(row.club_id)}
                        title={`ดูโปรไฟล์สโมสร ${row.name}`}
                        className={`transition-colors cursor-pointer ${zoneBorder} ${
                          isPlayerTeam ? 'bg-emerald-50/80 font-semibold' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 px-3 text-center font-stat font-bold">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs ${
                              rank === 1
                                ? 'bg-emerald-600 text-white'
                                : isChampionOrPromo
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isRelegationZone
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'text-slate-600'
                            }`}
                          >
                            {rank}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <ClubBadge club={clubObj} size="xs" />
                            <span
                              className={`truncate max-w-[140px] sm:max-w-none ${
                                isPlayerTeam ? 'text-emerald-900 font-bold' : 'text-slate-800'
                              }`}
                            >
                              {row.name}
                              {isPlayerTeam && (
                                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                                  คุณ
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center font-stat text-slate-600">{row.played}</td>
                        <td className="py-3 px-2 text-center font-stat text-slate-600">{row.won}</td>
                        <td className="py-3 px-2 text-center font-stat text-slate-600">{row.drawn}</td>
                        <td className="py-3 px-2 text-center font-stat text-slate-600">{row.lost}</td>
                        <td className="py-3 px-2 text-center font-stat text-slate-500 hidden sm:table-cell">{row.gf}</td>
                        <td className="py-3 px-2 text-center font-stat text-slate-500 hidden sm:table-cell">{row.ga}</td>
                        <td className="py-3 px-2 text-center font-stat font-semibold text-slate-700">
                          {row.gd > 0 ? `+${row.gd}` : row.gd}
                        </td>
                        <td className="py-3 px-3 text-center font-stat font-extrabold text-sm text-slate-900">
                          {row.points}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1">
                            {(row.form || []).slice(-5).map((res, fIdx) => (
                              <span
                                key={fIdx}
                                className={`w-5 h-5 rounded-md font-stat text-[10px] font-bold inline-flex items-center justify-center ${
                                  res === 'W'
                                    ? 'bg-emerald-600 text-white'
                                    : res === 'D'
                                      ? 'bg-slate-200 text-slate-700'
                                      : 'bg-rose-500 text-white'
                                }`}
                              >
                                {res}
                              </span>
                            ))}
                            {(!row.form || row.form.length === 0) && (
                              <span className="text-[11px] text-slate-400">-</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Golden Boot & Upcoming Fixtures */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex items-center gap-2 mb-4">
                
                <h3 className="text-sm font-extrabold text-slate-900">ตารางดาวซัลโว (Golden Boot)</h3>
              </div>

              <div className="space-y-2">
                {topScorers.map((scorer, idx) => (
                  <div
                    key={scorer.id}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs ${
                      scorer.isPlayer
                        ? 'bg-emerald-50 border border-emerald-200 font-bold text-emerald-900'
                        : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-stat font-bold w-5 text-slate-400">#{idx + 1}</span>
                      <span className="truncate">{scorer.name}</span>
                      <button
                        type="button"
                        onClick={() => openClubProfile(scorer.club_id)}
                        title="ดูโปรไฟล์สโมสร"
                        className="font-stat text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 hover:border-emerald-400 text-slate-600 hover:text-emerald-700 shrink-0 transition-colors cursor-pointer"
                      >
                        {scorer.club_short}
                      </button>
                    </div>
                    <span className="font-stat font-extrabold text-sm text-slate-900 shrink-0">
                      {scorer.goals} ประตู
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex items-center gap-2 mb-4">
                
                <h3 className="text-sm font-extrabold text-slate-900">โปรแกรมการแข่งขัน 5 นัดถัดไป</h3>
              </div>

              {upcomingFixtures.length === 0 ? (
                <p className="text-xs text-slate-400">จบโปรแกรมการแข่งขันในฤดูกาลนี้แล้ว</p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingFixtures.map((fx) => (
                    <div
                      key={fx.round}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-stat text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white shrink-0">
                          W{fx.week}
                        </span>
                        <span className="font-semibold text-slate-800 truncate">
                          {fx.homeClub?.short_name} vs {fx.awayClub?.short_name}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          fx.isHome
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {fx.isHome ? 'เหย้า' : 'เยือน'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* ==================== VIEW 3: UCL / CONTINENTAL CHAMPIONS CUP ==================== */}
      {viewMode === 'CONTINENTAL' && (() => {
        const regionCupMeta = getContinentalCupMeta(currentCountry?.id || 'ENG');
        const activeRound =
          continentalCup?.status === 'ACTIVE'
            ? continentalCup.rounds?.[continentalCup.currentRoundIndex]
            : null;
        const canPlayNow = Boolean(activeRound && !activeRound.played && week >= activeRound.unlockWeek);

        const handlePlayCup = () => {
          const res = playContinentalCupRound(cupApproach);
          if (res) setLastCupResult(res);
        };

        const confId =
          continentalCup?.confederationId ||
          currentCountry?.confederation_id ||
          leagueCountry?.confederation_id ||
          'UEFA';
        const cupLogoUrl = resolveContinentalCupLogoUrl(confId);
        if (!continentalCup) {
          return (
            <section className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-white border border-indigo-200 p-2 shadow-xs flex items-center justify-center text-3xl mx-auto overflow-hidden">
                {cupLogoUrl ? (
                  <img src={cupLogoUrl} alt={regionCupMeta.name} loading="lazy" className="w-full h-full object-contain" />
                ) : (
                  regionCupMeta.icon
                )}
              </div>
              <div className="max-w-lg mx-auto space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600">
                  {regionCupMeta.name}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {regionCupMeta.thaiName}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  คุณยังไม่ได้สิทธิ์เข้าร่วมถ้วยชิงแชมป์ทวีปในฤดูกาลนี้ — ต้องเลื่อนชั้น/ย้ายขึ้นสู่{' '}
                  <strong className="text-slate-900">ลีกสูงสุด (Division 1)</strong> และพาสโมสรจบใน{' '}
                  <strong className="text-emerald-700">Top {regionCupMeta.topSlots}</strong> ของตาราง (หรือย้ายร่วมทัพทีมยักษ์ใหญ่ Division 1) เพื่อคว้าตั๋วลุยศึก{' '}
                  <strong>{regionCupMeta.shortName}</strong>!
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-bold text-slate-700">
                  ลีกปัจจุบัน: {currentLeague?.name}
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 font-bold text-indigo-800">
                  เป้าหมาย: Division 1 Top {regionCupMeta.topSlots}
                </span>
              </div>
            </section>
          );
        }

        return (
          <div className="space-y-5">
            {/* Champions League / Continental Cup Hero Banner */}
            <section
              className={`rounded-2xl bg-gradient-to-br ${regionCupMeta.accentGradient} text-white p-5 sm:p-6 border border-indigo-400/25 shadow-md`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {cupLogoUrl && (
                    <span className="w-14 h-14 rounded-2xl bg-white/95 border border-white/30 p-1.5 shadow-md flex items-center justify-center shrink-0">
                      <img src={cupLogoUrl} alt={continentalCup.name} loading="lazy" className="w-full h-full object-contain" />
                    </span>
                  )}
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-white/10 text-amber-300 border border-amber-400/30">
                      <span>{continentalCup.name} • {continentalCup.seasonLabel}</span>
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                    {continentalCup.thaiName}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300">
                    ตัวแทนสโมสร: <strong className="text-white">{continentalCup.clubName}</strong> • สถานะ:{' '}
                    <strong
                      className={
                        continentalCup.status === 'CHAMPION'
                          ? 'text-amber-300'
                          : continentalCup.status === 'ELIMINATED'
                            ? 'text-rose-300'
                            : 'text-emerald-300'
                      }
                    >
                      {continentalCup.status === 'CHAMPION'
                        ? '🏆 คว้าแชมป์ทวีปสำเร็จ!'
                        : continentalCup.status === 'ELIMINATED'
                          ? 'ตกรอบน็อกเอาต์แล้ว'
                          : activeRound?.label}
                    </strong>
                  </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center shrink-0">
                  <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2">
                    <p className="text-[10px] text-slate-300">ลงแข่ง</p>
                    <p className="font-stat font-extrabold text-lg text-white">
                      {continentalCup.matchesPlayed || 0}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2">
                    <p className="text-[10px] text-slate-300">ประตู</p>
                    <p className="font-stat font-extrabold text-lg text-emerald-300">
                      {continentalCup.playerGoals || 0}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2">
                    <p className="text-[10px] text-slate-300">แอสซิสต์</p>
                    <p className="font-stat font-extrabold text-lg text-amber-300">
                      {continentalCup.playerAssists || 0}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Latest Cup Match Result Banner */}
            {lastCupResult && (
              <div
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  lastCupResult.won
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-start gap-3">
                  {lastCupResult.won ? null : null}
                  <div className="text-xs sm:text-sm space-y-0.5">
                    <p className="font-extrabold">
                      {lastCupResult.isChampion
                        ? `🏆 แชมป์ ${continentalCup.name}!`
                        : `${lastCupResult.round.label}: ${currentClub.short_name} ${lastCupResult.roundResult.myGoals} - ${lastCupResult.roundResult.oppGoals} ${lastCupResult.round.opponent.short_name}`}
                      {lastCupResult.roundResult.penalties && (
                        <span className="ml-1.5 font-stat">
                          (จุดโทษ {lastCupResult.roundResult.penalties.myPen}-
                          {lastCupResult.roundResult.penalties.oppPen})
                        </span>
                      )}
                    </p>
                    <p className="text-xs opacity-85">
                      เรตติ้ง <strong className="font-stat">{lastCupResult.roundResult.rating.toFixed(1)}</strong> (
                      {lastCupResult.roundResult.playerGoals} ประตู, {lastCupResult.roundResult.playerAssists} แอสซิสต์) • ผู้ติดตาม{' '}
                      <strong className="font-stat">{formatFollowerDelta(lastCupResult.followersDelta)}</strong>
                      {lastCupResult.prizeMoney > 0 && (
                        <> • เงินรางวัล +{formatCurrency(lastCupResult.prizeMoney, currencySymbol)}</>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLastCupResult(null)}
                  className="text-xs font-bold opacity-60 hover:opacity-100 cursor-pointer"
                >
                  ปิด
                </button>
              </div>
            )}

            {/* 4-Stage Knockout Bracket */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {continentalCup.rounds.map((r, idx) => {
                const isCurrent = continentalCup.status === 'ACTIVE' && idx === continentalCup.currentRoundIndex;
                const oppClub = getClubById(r.opponent.id) || r.opponent;
                return (
                  <div
                    key={r.key}
                    className={`rounded-2xl border p-4 bg-white space-y-3 ${
                      r.played
                        ? r.result?.won
                          ? 'border-emerald-500/70 bg-emerald-50/20'
                          : 'border-rose-400/70 bg-rose-50/20'
                        : isCurrent
                          ? 'border-indigo-500 ring-1 ring-indigo-500/30'
                          : 'border-slate-200/80 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-slate-900">{r.label}</span>
                      <span className="font-stat text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        W{r.unlockWeek}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openClubProfile(oppClub.id)}
                      className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/70 text-left cursor-pointer"
                    >
                      <ClubBadge club={oppClub} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {oppClub.name}
                        </p>
                        <p className="font-stat text-[10px] text-slate-500">
                          Rep {oppClub.reputation}
                        </p>
                      </div>
                    </button>

                    {r.played && r.result ? (
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                        <span
                          className={`font-extrabold ${
                            r.result.won ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {r.result.won ? 'ชนะ / เข้ารอบ' : 'แพ้ / ตกรอบ'}
                        </span>
                        <span className="font-stat font-extrabold text-slate-900">
                          {r.result.myGoals} - {r.result.oppGoals}
                          {r.result.penalties
                            ? ` (${r.result.penalties.myPen}-${r.result.penalties.oppPen})`
                            : ''}
                        </span>
                      </div>
                    ) : isCurrent ? (
                      <div className="text-[11px] font-bold text-indigo-700 pt-1 border-t border-slate-100">
                        {canPlayNow
                          ? '⚡ พร้อมลงสนามแล้ว!'
                          : `🔒 เปิดแข่งในสัปดาห์ที่ ${r.unlockWeek}`}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-100 flex items-center gap-1">
                        
                        <span>รอผลรอบก่อนหน้า</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Matchday Action Control when Ready */}
            {continentalCup.status === 'ACTIVE' && activeRound && (
              <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">
                      โปรแกรมถัดไป: {activeRound.label} พบ {activeRound.opponent.name}
                    </h4>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'ATTACKING', label: '🔥 บุกแหลก', desc: 'ยิงเยอะขึ้น แต่เสียแรงมาก' },
                    { id: 'BALANCED', label: '⚖️ สมดุล', desc: 'คุมเกมรุก-รับมาตรฐาน' },
                    { id: 'COUNTER', label: '🛡️ รับโต้กลับ', desc: 'เกมรับเหนียว ประหยัดแรง' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setCupApproach(t.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        cupApproach === t.id
                          ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500/30'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-slate-900">{t.label}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{t.desc}</p>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={!canPlayNow}
                  onClick={handlePlayCup}
                  className={`w-full py-3 px-5 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 ${
                    canPlayNow
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {canPlayNow ? (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>ลงสนามศึก {continentalCup.shortName} ({activeRound.label})</span>
                    </>
                  ) : (
                    <>
                      
                      <span>จะเปิดแข่งขันในสัปดาห์ที่ {activeRound.unlockWeek} (ปัจจุบันสัปดาห์ {week})</span>
                    </>
                  )}
                </button>
              </section>
            )}
          </div>
        );
      })()}

      {/* ==================== VIEW 2: GLOBAL 6-REGION MULTI-DIVISION PYRAMID ==================== */}
      {viewMode === 'WORLD_PYRAMID' && (
        inspectedWorldLeague ? (
          /* INSPECTED WORLD LEAGUE STANDINGS TABLE */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setInspectedWorldLeague(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 text-xs font-extrabold text-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>กลับไปหน้ารวม 6 ภูมิภาค</span>
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <span className="text-lg">{inspectedWorldLeague.country?.flag || '🌍'}</span>
                <span>{inspectedWorldLeague.country?.name}</span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px]">
                  {inspectedWorldLeague.league.type === 'YOUTH'
                    ? 'YOUTH'
                    : `Division ${inspectedWorldLeague.league.tier || 1}`}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  
                  <h3 className="text-base font-extrabold text-slate-900">
                    ตารางคะแนน {inspectedWorldLeague.league.name} ({inspectedWorldTable.length} ทีม)
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  {inspectedWorldLeague.league.type === 'SENIOR' &&
                    (inspectedWorldLeague.league.promotion_slots ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        
                        อันดับ 1–{inspectedWorldLeague.league.promotion_slots} เลื่อนชั้น
                      </span>
                    )}
                  {inspectedWorldLeague.league.type === 'SENIOR' &&
                    (inspectedWorldLeague.league.tier || 1) === 1 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                        
                        Top {getContinentalCupMeta(inspectedWorldLeague.country?.id).topSlots} โควตา{' '}
                        {getContinentalCupMeta(inspectedWorldLeague.country?.id).shortName}
                      </span>
                    )}
                  {inspectedWorldLeague.league.type === 'SENIOR' &&
                    (inspectedWorldLeague.league.relegation_slots ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                        <ArrowDownRight className="w-3.5 h-3.5" />
                        ท้ายตาราง {inspectedWorldLeague.league.relegation_slots} ทีม ตกชั้น
                      </span>
                    )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-100">
                      <th className="py-3 px-4 w-12 text-center">#</th>
                      <th className="py-3 px-3">สโมสร</th>
                      <th className="py-3 px-2 text-center">แข่ง</th>
                      <th className="py-3 px-2 text-center">ชนะ</th>
                      <th className="py-3 px-2 text-center">เสมอ</th>
                      <th className="py-3 px-2 text-center">แพ้</th>
                      <th className="py-3 px-2 text-center hidden sm:table-cell">ได้</th>
                      <th className="py-3 px-2 text-center hidden sm:table-cell">เสีย</th>
                      <th className="py-3 px-2 text-center">ต่าง</th>
                      <th className="py-3 px-3 text-center text-slate-900">คะแนน</th>
                      <th className="py-3 px-4 text-center">ฟอร์ม 5 นัด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {inspectedWorldTable.map((row, idx) => {
                      const rank = idx + 1;
                      const lg = inspectedWorldLeague.league;
                      const isSenior = lg.type === 'SENIOR';
                      const pSlots = isSenior ? (lg.promotion_slots ?? 0) : 0;
                      const rSlots = isSenior ? (lg.relegation_slots ?? 0) : 0;
                      const cupSlots =
                        isSenior && (lg.tier || 1) === 1
                          ? getContinentalCupMeta(inspectedWorldLeague.country?.id).topSlots
                          : 0;
                      const isPlayerTeam = row.club_id === currentClub.id;
                      const isTopZone =
                        rank === 1 || (pSlots > 0 && rank <= pSlots) || (cupSlots > 0 && rank <= cupSlots);
                      const isReleg = rSlots > 0 && rank > inspectedWorldTable.length - rSlots;
                      const clubObj = getClubById(row.club_id);

                      const zoneBorder =
                        rank === 1 || (pSlots > 0 && rank <= pSlots)
                          ? 'border-l-4 border-l-emerald-500'
                          : cupSlots > 0 && rank <= cupSlots
                            ? 'border-l-4 border-l-indigo-500'
                            : isReleg
                              ? 'border-l-4 border-l-rose-500'
                              : 'border-l-4 border-l-transparent';

                      return (
                        <tr
                          key={row.club_id}
                          onClick={() => openClubProfile(row.club_id)}
                          title={`ดูโปรไฟล์สโมสร ${row.name}`}
                          className={`transition-colors cursor-pointer ${zoneBorder} ${
                            isPlayerTeam ? 'bg-emerald-50/80 font-semibold' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-3 px-3 text-center font-stat font-bold">
                            <span
                              className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs ${
                                rank === 1
                                  ? 'bg-emerald-600 text-white'
                                  : isTopZone
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : isReleg
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'text-slate-600'
                              }`}
                            >
                              {rank}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5">
                              <ClubBadge club={clubObj} size="xs" />
                              <span
                                className={`truncate max-w-[140px] sm:max-w-none ${
                                  isPlayerTeam ? 'text-emerald-900 font-bold' : 'text-slate-800'
                                }`}
                              >
                                {row.name}
                                {isPlayerTeam && (
                                  <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                                    คุณ
                                  </span>
                                )}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-center font-stat text-slate-600">{row.played}</td>
                          <td className="py-3 px-2 text-center font-stat text-slate-600">{row.won}</td>
                          <td className="py-3 px-2 text-center font-stat text-slate-600">{row.drawn}</td>
                          <td className="py-3 px-2 text-center font-stat text-slate-600">{row.lost}</td>
                          <td className="py-3 px-2 text-center font-stat text-slate-500 hidden sm:table-cell">{row.gf}</td>
                          <td className="py-3 px-2 text-center font-stat text-slate-500 hidden sm:table-cell">{row.ga}</td>
                          <td className="py-3 px-2 text-center font-stat font-semibold text-slate-700">
                            {row.gd > 0 ? `+${row.gd}` : row.gd}
                          </td>
                          <td className="py-3 px-3 text-center font-stat font-extrabold text-sm text-slate-900">
                            {row.points}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-1">
                              {(row.form || []).slice(-5).map((res, fIdx) => (
                                <span
                                  key={fIdx}
                                  className={`w-5 h-5 rounded-md font-stat text-[10px] font-bold inline-flex items-center justify-center ${
                                    res === 'W'
                                      ? 'bg-emerald-600 text-white'
                                      : res === 'D'
                                        ? 'bg-slate-200 text-slate-700'
                                        : 'bg-rose-500 text-white'
                                  }`}
                                >
                                  {res}
                                </span>
                              ))}
                              {(!row.form || row.form.length === 0) && (
                                <span className="text-[11px] text-slate-400">-</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
        <div className="space-y-5">
          {/* 6 FIFA Confederations Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {worldPyramid.map((conf) => {
              const active = selectedRegion === conf.id;
              const leagueCount = conf.countries.reduce((s, c) => s + c.leagues.length, 0);
              return (
                <button
                  key={conf.id}
                  type="button"
                  onClick={() => setSelectedRegion(conf.id)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg">{conf.icon}</span>
                    <span
                      className={`font-stat text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {conf.id}
                    </span>
                  </div>
                  <p className="text-xs font-extrabold mt-1.5 truncate">{conf.name.split(' ')[0]}</p>
                  <p className={`text-[10px] ${active ? 'text-emerald-100' : 'text-slate-400'}`}>
                    {conf.countries.length} ประเทศ • {leagueCount} ลีก
                  </p>
                </button>
              );
            })}
          </div>

          {/* Countries & Divisions inside Active Region */}
          {activeRegionData && (
            <div className="space-y-4">
              {activeRegionData.countries.map((country) => (
                <section
                  key={country.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {country.leagues.map((lg) => (
                      <div
                        key={lg.id}
                        className={`rounded-2xl border p-4 space-y-2.5 ${
                          lg.id === currentLeague?.id
                            ? 'border-emerald-500 bg-emerald-50/40'
                            : 'border-slate-200/80 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <LeagueBadge league={lg} size="md" />
                            <div className="min-w-0">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white">
                                {lg.type === 'YOUTH' ? 'YOUTH' : `Tier ${lg.tier || 1}`}
                              </span>
                              <h4 className="text-xs font-extrabold text-slate-900 mt-1 truncate">
                                {lg.name}
                              </h4>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectedWorldLeague({ league: lg, country })}
                            className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 cursor-pointer"
                          >
                            
                            <span>ตารางคะแนน</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(expandedLeagues[lg.id] ? lg.clubs : lg.clubs.slice(0, 8)).map((cl) => (
                            <button
                              key={cl.id}
                              type="button"
                              onClick={() => openClubProfile(cl.id)}
                              title={`ดูโปรไฟล์ ${cl.name}`}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-white border border-slate-200/80 hover:border-emerald-400 hover:text-emerald-700 text-slate-700 transition-colors cursor-pointer"
                            >
                              <ClubBadge club={cl} size="xs" />
                              <span>{cl.short_name}</span>
                            </button>
                          ))}
                          {lg.clubs.length > 8 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedLeagues((prev) => ({ ...prev, [lg.id]: !prev[lg.id] }))
                              }
                              className="text-[10px] font-bold text-emerald-700 hover:underline px-1.5 py-1 cursor-pointer"
                            >
                              {expandedLeagues[lg.id]
                                ? 'ย่อลง'
                                : `+ดูอีก ${lg.clubs.length - 8} ทีม`}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
        )
      )}
    </div>
  );
}
