import { ArrowRight } from 'lucide-react';
import { SQUAD_ROLE_LABELS, getClubById, getNationalityById } from '../data/mockDatabase';
import { useGame } from '../context/GameContext';
import { ClubBadge, LeagueBadge } from './ui/StatHelpers';
import PitchPathLogo from './ui/PitchPathLogo';
import PlayerAvatar from './ui/PlayerAvatar';
import { FIFA_WORLD_CUP_LOGO_URL } from '../data/packs/clubLogos';

export default function EndOfSeason() {
  const {
    state,
    currentClub,
    currentLeague,
    enterWorldCup,
    continueToNextSeason,
  } = useGame();
  const { player, seasonSummary } = state;

  if (!player || !seasonSummary || !currentClub) return null;

  const isPromoted = seasonSummary.outcome === 'PROMOTED';
  const isReleased = seasonSummary.outcome === 'RELEASED';
  const nextClub = seasonSummary.nextClubId ? getClubById(seasonSummary.nextClubId) : null;
  const clubAwards = seasonSummary.clubAwards || [];
  const individualAwards = seasonSummary.individualAwards || [];
  const allAwards = [
    ...clubAwards.map((a) => ({ ...a, kind: 'CLUB' })),
    ...individualAwards.map((a) => ({ ...a, kind: 'INDIVIDUAL' })),
  ];
  const nation = getNationalityById(player.nationality_id);

  const outcomeAccent = isPromoted
    ? 'from-emerald-500 to-teal-500 text-slate-950'
    : isReleased
      ? 'from-rose-500 to-red-600 text-white'
      : 'from-amber-400 to-orange-500 text-slate-950';

  const outcomeLabel = isPromoted
    ? 'เลื่อนชั้น / เซ็นสัญญาอาชีพ'
    : isReleased
      ? 'หมดสัญญา / ปล่อยตัว'
      : 'สรุปผลงานประจำฤดูกาล';

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#EEF1F6]">
      {/* ==================== 1. FM TOP BROADCAST COMMAND BAR (56px) ==================== */}
      <header className="h-14 shrink-0 bg-[#0B131E] text-white border-b border-emerald-500/20 px-4 sm:px-6 flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <PitchPathLogo size={32} subtitle="SEASON REVIEW" darkSurface />
          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10 min-w-0">
            <LeagueBadge league={currentLeague} size="xs" />
            <span className="text-xs font-bold text-slate-200 truncate">
              {currentLeague?.name} • {seasonSummary.seasonLabel || `S${seasonSummary.seasonNumber}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-gradient-to-r ${outcomeAccent}`}>
            {outcomeLabel}
          </span>
          <span className="font-stat text-xs font-extrabold px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-emerald-300">
            OVR {seasonSummary.ovr}
          </span>
        </div>
      </header>

      {/* ==================== 2. MAIN SPLIT BROADCAST STUDIO (FITS 1 VIEWPORT) ==================== */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT STAGE (4 cols): DARK STADIUM SPOTLIGHT PODIUM */}
        <aside className="lg:col-span-4 relative overflow-hidden bg-gradient-to-b from-[#131C2E] via-[#0E1624] to-[#0A101B] text-white border-b lg:border-b-0 lg:border-r border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-emerald-500/15 blur-3xl" />

          {/* Top Identity & Outcome */}
          <div className="relative space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-400">
              <span>{seasonSummary.endDateFormatted || `สิ้นสุดฤดูกาลที่ ${seasonSummary.seasonNumber}`}</span>
              <span className="font-stat text-emerald-300">
                อายุ {player.age} → {player.age + 1} ปี
              </span>
            </div>

            {/* Player Spotlight Avatar + Club Badge */}
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-b from-emerald-500/25 via-slate-900 to-slate-950 border-2 border-emerald-400/50 shadow-lg overflow-hidden flex items-center justify-center">
                  <PlayerAvatar
                    avatar={player.avatar}
                    seedName={player.name}
                    club={currentClub}
                    size={78}
                  />
                </div>
                <span className="absolute -bottom-1.5 -right-1.5">
                  <ClubBadge club={currentClub} size="xs" />
                </span>
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-display font-extrabold uppercase tracking-widest text-emerald-400">
                  {player.position} • {nation.flag} {nation.name}
                </p>
                <h2 className="font-display text-xl font-extrabold text-white truncate">
                  {player.name}
                </h2>
                <p className="text-xs font-semibold text-slate-300 truncate">{currentClub.name}</p>
              </div>
            </div>

            {/* Outcome Headline Box */}
            <div
              className={`rounded-2xl p-3.5 border ${
                isPromoted
                  ? 'bg-emerald-500/15 border-emerald-400/35'
                  : isReleased
                    ? 'bg-rose-500/15 border-rose-400/35'
                    : 'bg-white/[0.06] border-white/15'
              }`}
            >
              <h1 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                {seasonSummary.headline}
              </h1>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {seasonSummary.explanation}
              </p>
            </div>
          </div>

          {/* 4-Tile Season Telemetry KPIs */}
          <div className="relative grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">อันดับทีม ({currentClub.short_name})</p>
              <p className="font-stat font-extrabold text-xl text-white mt-0.5">
                #{seasonSummary.teamRank}{' '}
                <span className="text-xs font-normal text-slate-400">({seasonSummary.teamPoints} แต้ม)</span>
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">เรตติ้งเฉลี่ย</p>
              <p className="font-stat font-extrabold text-xl text-emerald-300 mt-0.5">
                {seasonSummary.avgRating ? seasonSummary.avgRating.toFixed(2) : '-'}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">ประตู / แอสซิสต์</p>
              <p className="font-stat font-extrabold text-xl text-amber-300 mt-0.5">
                {player.season_stats.goals}G / {player.season_stats.assists}A
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">ความเชื่อใจโค้ช</p>
              <p className="font-stat font-extrabold text-xl text-white mt-0.5">
                {player.coach_trust}
                <span className="text-xs font-normal text-slate-400">/100</span>
              </p>
            </div>
          </div>

          {/* World Cup Year Banner (If World Cup Year) */}
          {seasonSummary.worldCupYear && (
            <div
              className={`relative rounded-2xl p-3.5 border flex items-center gap-3 ${
                seasonSummary.worldCupInvited
                  ? 'bg-amber-400/15 border-amber-400/45'
                  : 'bg-white/[0.05] border-white/10'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-white/95 p-1 flex items-center justify-center shrink-0">
                <img
                  src={FIFA_WORLD_CUP_LOGO_URL}
                  alt="FIFA World Cup"
                  className="w-full h-full object-contain"
                />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  FIFA World Cup {seasonSummary.endYear} (48 ทีม)
                </p>
                <p className="text-xs font-extrabold text-white leading-snug mt-0.5">
                  {seasonSummary.worldCupInvited
                    ? `ติดโผทีมชาติ${nation.name} ${nation.flag} ลุยบอลโลก!`
                    : `ยังไม่ติดโผบอลโลก (โอกาส ${seasonSummary.worldCupSelectionChance}%)`}
                </p>
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT WORKSPACE (8 cols): AWARDS CEREMONY + GOLDEN BOOT + NEXT SEASON */}
        <main className="lg:col-span-8 min-h-0 flex flex-col gap-3 p-4 sm:p-5 overflow-y-auto lg:overflow-hidden">
          {/* TOP: AWARDS CEREMONY BOARD */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col min-h-0 flex-1">
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 rounded-full bg-amber-500" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  รางวัลสโมสร &amp; รางวัลส่วนตัวประจำฤดูกาล
                </h2>
              </div>
              <span className="font-stat text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                ได้รับ {allAwards.length} รางวัล
              </span>
            </div>

            {allAwards.length === 0 ? (
              <div className="flex-1 flex items-center justify-center rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-xs text-slate-500 text-center">
                ฤดูกาลนี้ยังไม่ได้รับถ้วยรางวัลหรือรางวัลส่วนตัว — ลุยต่อในฤดูกาลหน้าเพื่อคว้าแชมป์ลีกและรางวัลยอดเยี่ยม!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-1">
                {allAwards.map((award) => {
                  const isClub = award.kind === 'CLUB';
                  return (
                    <div
                      key={award.id}
                      className={`rounded-xl border border-l-4 px-3 py-2.5 flex flex-col justify-center ${
                        isClub
                          ? 'border-amber-200 border-l-amber-500 bg-amber-50/60'
                          : 'border-emerald-200 border-l-emerald-500 bg-emerald-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{award.title}</p>
                        <span
                          className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                            isClub ? 'bg-amber-200/80 text-amber-900' : 'bg-emerald-200/80 text-emerald-900'
                          }`}
                        >
                          {isClub ? 'สโมสร' : 'ส่วนตัว'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">{award.detail}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* BOTTOM ROW: GOLDEN BOOT + NEXT SEASON TRANSITION */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
            {/* Golden Boot Standings */}
            <section className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <LeagueBadge league={currentLeague} size="xs" />
                  <h3 className="text-xs font-extrabold text-slate-900 truncate">
                    ดาวซัลโว — {currentLeague?.short_name || currentLeague?.name}
                  </h3>
                </div>
                {seasonSummary.goldenBootWinner && (
                  <span className="font-stat text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 shrink-0">
                    อันดับ 1: {seasonSummary.goldenBootWinner.goals}G
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {seasonSummary.topScorers.slice(0, 5).map((s, idx) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] ${
                      s.isPlayer
                        ? 'bg-emerald-50 border border-emerald-200 font-extrabold text-emerald-900'
                        : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-stat font-extrabold mr-1.5 text-slate-400">#{idx + 1}</span>
                      {s.name} <span className="text-slate-400 font-semibold">({s.club_short})</span>
                    </span>
                    <span className="font-stat font-extrabold shrink-0">{s.goals} ประตู</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Next Season Transition */}
            <section className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-3.5 rounded-full bg-emerald-600" />
                <h3 className="text-xs font-extrabold text-slate-900">
                  ก้าวต่อไปในฤดูกาลที่ {seasonSummary.seasonNumber + 1}
                </h3>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">อายุนักเตะ</span>
                  <span className="font-stat font-extrabold text-slate-900">
                    {player.age} ปี → <span className="text-emerald-700">{player.age + 1} ปี</span>
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">สถานะฤดูกาลหน้า</span>
                  <span className="font-extrabold text-slate-900">
                    {SQUAD_ROLE_LABELS[seasonSummary.nextSquadRole]}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100 gap-2">
                  <span className="text-slate-500 shrink-0">สโมสรต้นสังกัด</span>
                  {nextClub ? (
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900 truncate">
                      <ClubBadge club={nextClub} size="xs" />
                      <span className="truncate">{nextClub.name}</span>
                    </span>
                  ) : (
                    <span className="font-extrabold text-rose-600">ฟรีเอเย่นต์ (คัดตัวใหม่)</span>
                  )}
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500">สภาพร่างกาย</span>
                  <span className="font-bold text-emerald-700">รีเซ็ตความฟิต 100% พร้อมพรีซีซั่น</span>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* ==================== 3. LOCKED FM ACTION FOOTER (56px) ==================== */}
      <footer className="h-14 shrink-0 bg-white border-t border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 z-20">
        <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
          สิ้นสุดฤดูกาล {seasonSummary.seasonLabel || `S${seasonSummary.seasonNumber}`} • รางวัลทั้งหมดถูกจัดเก็บเข้าตู้รางวัล 3D อัตโนมัติ
        </span>

        <div className="flex items-center gap-2 ml-auto">
          {seasonSummary.worldCupInvited && (
            <button
              type="button"
              onClick={enterWorldCup}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-sm transition-colors cursor-pointer"
            >
              <span>เข้าสู่ศึกฟุตบอลโลก {seasonSummary.endYear}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={continueToNextSeason}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-sm transition-colors cursor-pointer"
          >
            <span>
              {isReleased
                ? `เข้าสู่ตลาดคัดตัว (อายุ ${player.age + 1} ปี)`
                : `เริ่มฤดูกาลที่ ${seasonSummary.seasonNumber + 1} (อายุ ${player.age + 1} ปี)`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
