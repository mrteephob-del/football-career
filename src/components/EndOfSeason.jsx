import {
  ArrowRight,
  Award,
  Flame,
  Globe,
  Medal,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { getClubById, getNationalityById, SQUAD_ROLE_LABELS } from '../data/mockDatabase';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';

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
  const hasAnyAwards = clubAwards.length > 0 || individualAwards.length > 0;
  const nation = getNationalityById(player.nationality_id);

  return (
    <div className="min-h-screen bg-[#F8F7F3] py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-[1360px] mx-auto space-y-6">
        {/* Outcome Hero Banner */}
        <section
          className={`rounded-3xl p-6 sm:p-8 text-white shadow-sm ${
            isPromoted
              ? 'bg-gradient-to-br from-emerald-700 to-emerald-900'
              : isReleased
                ? 'bg-gradient-to-br from-rose-700 to-slate-900'
                : 'bg-gradient-to-br from-slate-800 to-slate-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/15">
              {isPromoted ? (
                <Sparkles className="w-3.5 h-3.5" />
              ) : isReleased ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : (
                <Award className="w-3.5 h-3.5" />
              )}
              สรุปฤดูกาล {seasonSummary.seasonLabel || `S${seasonSummary.seasonNumber}`} • {seasonSummary.endDateFormatted || ''}
            </span>
            <OvrBadge ovr={seasonSummary.ovr} size="md" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{seasonSummary.headline}</h1>
          <p className="text-sm sm:text-base text-white/85 mt-2 leading-relaxed max-w-2xl">
            {seasonSummary.explanation}
          </p>
        </section>

        {/* World Cup Call-Up Special Banner (Every 4 Years) */}
        {seasonSummary.worldCupYear && (
          <section
            className={`rounded-3xl border p-5 sm:p-6 shadow-xs ${
              seasonSummary.worldCupInvited
                ? 'bg-gradient-to-r from-amber-50 to-emerald-50 border-amber-300'
                : 'bg-white border-slate-200/80'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                    FIFA World Cup {seasonSummary.endYear} • มิถุนายน {seasonSummary.endYear}
                  </p>
                  <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {seasonSummary.worldCupInvited
                      ? `🎉 คุณมีชื่อติดทีมชาติ${nation.name} ${nation.flag} ลุยศึกฟุตบอลโลก ${seasonSummary.endYear}!`
                      : `ทีมชาติ${nation.name} ประกาศรายชื่อฟุตบอลโลก ${seasonSummary.endYear} (คุณยังไม่ติดโผรอบนี้)`}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    {seasonSummary.worldCupInvited
                      ? 'เข้าสู่แคมป์ทีมชาติเพื่อลงแข่งขันฟุตบอลโลก รอบแบ่งกลุ่มและรอบน็อกเอาต์ทันที!'
                      : `โอกาสคัดเลือกปัจจุบัน ${seasonSummary.worldCupSelectionChance}% (ต้องการ ≥ 50%) — เร่งพัฒนา OVR เพื่อลุยฟุตบอลโลกครั้งหน้า!`}
                  </p>
                </div>
              </div>

              {seasonSummary.worldCupInvited && (
                <button
                  type="button"
                  onClick={enterWorldCup}
                  className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-sm px-5 py-3.5 rounded-2xl shadow-sm transition-colors cursor-pointer shrink-0"
                >
                  <Trophy className="w-4 h-4" />
                  <span>เข้าสู่ศึกฟุตบอลโลก {seasonSummary.endYear}!</span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* Season Stats & Team Rank */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-400 font-semibold">อันดับทีม ({currentClub.short_name})</p>
            <p className="font-stat font-extrabold text-2xl text-slate-900 mt-1">
              #{seasonSummary.teamRank}
              <span className="text-xs font-normal text-slate-400 ml-1">
                ({seasonSummary.teamPoints} แต้ม)
              </span>
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-400 font-semibold">เรตติ้งเฉลี่ย</p>
            <p className="font-stat font-extrabold text-2xl text-emerald-700 mt-1">
              {seasonSummary.avgRating ? seasonSummary.avgRating.toFixed(2) : '-'}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-400 font-semibold">ประตู / แอสซิสต์</p>
            <p className="font-stat font-extrabold text-2xl text-slate-900 mt-1">
              {player.season_stats.goals}G / {player.season_stats.assists}A
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-400 font-semibold">ความเชื่อใจโค้ช</p>
            <p className="font-stat font-extrabold text-2xl text-slate-900 mt-1">
              {player.coach_trust}
              <span className="text-xs font-normal text-slate-400">/100</span>
            </p>
          </div>
        </section>

        {/* Club Awards & Individual Awards Ceremony */}
        <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <h2 className="text-base font-extrabold text-slate-900">
                รางวัลสโมสร & รางวัลส่วนตัวประจำฤดูกาล
              </h2>
            </div>
            <span className="font-stat text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              ได้รับ {clubAwards.length + individualAwards.length} รางวัล
            </span>
          </div>

          {!hasAnyAwards ? (
            <p className="text-xs text-slate-500 bg-slate-50 rounded-2xl p-4">
              ฤดูกาลนี้ยังไม่ได้รับถ้วยรางวัลหรือรางวัลส่วนตัว — ลุยต่อในฤดูกาลหน้าเพื่อคว้าแชมป์ลีก ดาวซัลโว และนักเตะยอดเยี่ยม!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Club Honors */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  รางวัลสโมสร ({clubAwards.length})
                </p>
                {clubAwards.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3">ไม่มีรางวัลสโมสรในฤดูกาลนี้</p>
                ) : (
                  clubAwards.map((award) => (
                    <div
                      key={award.id}
                      className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 flex items-start gap-3"
                    >
                      <Trophy className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">{award.title}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">{award.detail}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Individual Honors */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  รางวัลส่วนตัว ({individualAwards.length})
                </p>
                {individualAwards.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3">ไม่มีรางวัลส่วนตัวในฤดูกาลนี้</p>
                ) : (
                  individualAwards.map((award) => (
                    <div
                      key={award.id}
                      className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 flex items-start gap-3"
                    >
                      <Medal className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">{award.title}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">{award.detail}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>

        {/* Golden Boot & Next Season Transition */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <div className="flex items-center gap-2 mb-4">
              <Flame className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-extrabold text-slate-900">
                สรุปดาวซัลโว — {currentLeague?.name}
              </h2>
            </div>

            {seasonSummary.goldenBootWinner && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Trophy className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold text-amber-700">ดาวซัลโวประจำฤดูกาล</p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {seasonSummary.goldenBootWinner.name} ({seasonSummary.goldenBootWinner.club_short})
                    </p>
                  </div>
                </div>
                <span className="font-stat font-extrabold text-lg text-amber-800">
                  {seasonSummary.goldenBootWinner.goals} G
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              {seasonSummary.topScorers.map((s, idx) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs ${
                    s.isPlayer ? 'bg-emerald-50 font-bold text-emerald-900' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>
                    {idx + 1}. {s.name} ({s.club_short})
                  </span>
                  <span className="font-stat font-bold">{s.goals} ประตู</span>
                </div>
              ))}
            </div>
          </section>

          {/* Next Season Transition Card */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  ก้าวต่อไปในฤดูกาลที่ {seasonSummary.seasonNumber + 1}
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">อายุนักเตะ</span>
                  <span className="font-stat font-bold text-slate-900">
                    {player.age} ปี → <span className="text-emerald-700">{player.age + 1} ปี</span>
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">สถานะฤดูกาลหน้า</span>
                  <span className="font-bold text-slate-900">
                    {SQUAD_ROLE_LABELS[seasonSummary.nextSquadRole]}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">สโมสรต้นสังกัด</span>
                  {nextClub ? (
                    <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                      <ClubBadge club={nextClub} size="xs" />
                      {nextClub.name}
                    </span>
                  ) : (
                    <span className="font-bold text-rose-600">ฟรีเอเย่นต์ (สุ่มภูมิภาคคัดตัวใหม่)</span>
                  )}
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500">ความฟิต & ความล้า</span>
                  <span className="font-semibold text-emerald-700">รีเซ็ตเต็มพร้อมลุยพรีซีซั่น</span>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2">
              {seasonSummary.worldCupInvited && (
                <button
                  type="button"
                  onClick={enterWorldCup}
                  className="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-sm py-3.5 px-5 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>ลงแข่งฟุตบอลโลก {seasonSummary.endYear} ก่อนเริ่มฤดูกาลใหม่</span>
                </button>
              )}
              <button
                type="button"
                onClick={continueToNextSeason}
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3.5 px-5 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                <span>
                  {isReleased
                    ? `เข้าสู่ตลาดคัดตัว (อายุ ${player.age + 1} ปี)`
                    : `เริ่มฤดูกาลที่ ${seasonSummary.seasonNumber + 1} (อายุ ${player.age + 1} ปี)`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
