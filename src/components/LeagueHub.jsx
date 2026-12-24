import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Calendar, Flame, Globe, Layers, Trophy } from 'lucide-react';
import { getClubById, getCountryById, getWorldPyramidStructure } from '../data/mockDatabase';
import { useGame } from '../context/GameContext';
import { ClubBadge } from './ui/StatHelpers';

export default function LeagueHub() {
  const { state, currentClub, currentLeague, dbVersion, openClubProfile } = useGame();
  const { player, leagueTable, aiScorers, schedule, week } = state;

  const [viewMode, setViewMode] = useState('MY_LEAGUE'); // 'MY_LEAGUE' | 'WORLD_PYRAMID'
  const [selectedRegion, setSelectedRegion] = useState('UEFA');
  const [expandedLeagues, setExpandedLeagues] = useState({});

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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('MY_LEAGUE')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              viewMode === 'MY_LEAGUE'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>ตารางลีกของฉัน</span>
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
            <Globe className="w-3.5 h-3.5" />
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
                <Trophy className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  ตารางคะแนนลีก ({totalTeams} ทีม • {totalRounds} นัด)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                {promoSlots > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <ArrowUpRight className="w-3.5 h-3.5" />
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
                <Flame className="w-4 h-4 text-emerald-600" />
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
                <Calendar className="w-4 h-4 text-emerald-600" />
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

      {/* ==================== VIEW 2: GLOBAL 6-REGION MULTI-DIVISION PYRAMID ==================== */}
      {viewMode === 'WORLD_PYRAMID' && (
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
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{country.flag || '🌍'}</span>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {country.name} ({country.english_name})
                        </h3>
                        <p className="text-xs text-slate-500">
                          สกุลเงิน {country.currency} ({country.currency_symbol}) • ภาษี {Math.round((country.tax_rate ?? 0.2) * 100)}% • {country.leagues.length} ลีก/ดิวิชัน
                        </p>
                      </div>
                    </div>
                  </div>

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
                          <div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white">
                              <Layers className="w-3 h-3" />
                              {lg.type === 'YOUTH' ? 'YOUTH' : `Tier ${lg.tier || 1}`}
                            </span>
                            <h4 className="text-xs font-extrabold text-slate-900 mt-1.5">
                              {lg.name}
                            </h4>
                          </div>
                          <span className="font-stat text-[11px] font-bold text-slate-500 shrink-0">
                            {lg.clubs.length} ทีม
                          </span>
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
      )}
    </div>
  );
}
