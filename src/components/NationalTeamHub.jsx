import { useMemo } from 'react';
import { Lock } from 'lucide-react';
import {
  WORLD_CUP_OUTCOME_LABELS,
  ensureInternationalState,
  evaluateNationalTeamStanding,
  getConfederationQualifierStatus,
  getNextWorldCupYear,
  getWorldCupHost,
  isWorldCupYear,
} from '../engine/worldCupEngine';
import { useGame } from '../context/GameContext';
import { NationalTeamBadge } from './ui/StatHelpers';
import { FIFA_WORLD_CUP_LOGO_URL } from '../data/packs/clubLogos';

export default function NationalTeamHub() {
  const { state, gameDate } = useGame();
  const { player } = state;

  const standing = useMemo(
    () => (player ? evaluateNationalTeamStanding(player) : null),
    [player]
  );
  const intl = useMemo(() => ensureInternationalState(player), [player]);
  const qualStatus = useMemo(
    () => (player ? getConfederationQualifierStatus(player) : null),
    [player]
  );

  if (!player || !standing) return null;

  const nextWcYear = getNextWorldCupYear(gameDate.endYear);
  const isCurrentSeasonWc = isWorldCupYear(gameDate.endYear);
  const yearsUntilWc = Math.max(0, nextWcYear - gameDate.endYear);

  // Page stays locked until the player earns their first call-up or reaches National Team selection threshold
  const isUnlocked = intl.caps > 0 || standing.isEligibleNow || (isCurrentSeasonWc && standing.selectionChance >= 50);
  const ovrPct = Math.min(100, Math.round((standing.ovr / Math.max(1, standing.requiredOvr)) * 100));
  const chancePct = Math.min(100, Math.round((standing.selectionChance / 50) * 100));

  const roadmapSteps = [
    {
      num: '01',
      title: 'คัดเลือกติดทีมชาติ',
      desc: `พัฒนา OVR ถึง ~${standing.requiredOvr} และทำฟอร์มโดดเด่นจนโอกาสคัดเลือก ≥ 50%`,
      active: !isUnlocked,
      done: isUnlocked,
    },
    {
      num: '02',
      title: `รอบคัดเลือก ${qualStatus?.slotMeta?.id || standing.nation.confederation}`,
      desc: `แข่งช่วงฟีฟ่าเดย์ (W10, W19 พักลีก) ชิงโควตาตรง ${qualStatus?.slotMeta?.directSlots ?? 8} ทีม${
        (qualStatus?.slotMeta?.playoffSlots ?? 0) > 0
          ? ` + เพลย์ออฟข้ามทวีป ${qualStatus.slotMeta.playoffSlots} ทีม`
          : ''
      }`,
      active: isUnlocked && qualStatus?.status === 'IN_PROGRESS',
      done: qualStatus?.status === 'QUALIFIED',
    },
    {
      num: '03',
      title: 'รอบแบ่งกลุ่ม (48 ทีม)',
      desc: 'หยุดแข่งลีกสโมสรทั้งหมด! แบ่ง 12 กลุ่ม กลุ่มละ 4 ทีม (อันดับ 1–2 + อันดับ 3 ดีที่สุด 8/12 เข้ารอบ)',
      active: isCurrentSeasonWc && isUnlocked,
      done: intl.worldCupsPlayed > 0,
    },
    {
      num: '04',
      title: 'รอบน็อกเอาต์บอลโลก',
      desc: 'ดวลน็อกเอาต์ 5 รอบเต็ม: R32 → R16 → รอบ 8 ทีม → รอบรอง → รอบชิงชนะเลิศ',
      active: false,
      done: Boolean(intl.bestFinish && intl.bestFinish !== 'GROUP_STAGE' && intl.bestFinish !== 'PLAYOFF_EXIT'),
    },
  ];

  // ==================== LOCKED VIEW (UNTIL CALLED UP / WORLD CUP READY) ====================
  if (!isUnlocked) {
    return (
      <div className="space-y-4">
        {/* Locked FIFA World Cup Gate Hero */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0B131E] via-[#101C2E] to-[#0A1320] text-white p-5 sm:p-6 border border-white/10 shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div className="flex items-center gap-3.5">
              <NationalTeamBadge
                countryId={standing.nation.id}
                flag={standing.nation.flag}
                name={standing.nation.name}
                size="md"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/35">
                    <Lock className="w-3 h-3" />
                    ล็อกอยู่ • ยังไม่ติดโผทีมชาติ
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {qualStatus?.slotMeta?.name}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  ทีมชาติ{standing.nation.name} • เส้นทางสู่ FIFA World Cup {nextWcYear}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] border border-white/10 px-4 py-2.5 shrink-0">
              <span className="w-10 h-10 rounded-lg bg-white/95 p-1 flex items-center justify-center shrink-0">
                <img
                  src={FIFA_WORLD_CUP_LOGO_URL}
                  alt="FIFA World Cup"
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  FIFA World Cup {nextWcYear} (48 ทีม)
                </p>
                <p className="text-xs font-extrabold text-white">
                  {isCurrentSeasonWc ? 'ปีฟุตบอลโลก! (มิ.ย. หลังจบลีก)' : `อีก ${yearsUntilWc} ฤดูกาล • ${getWorldCupHost(nextWcYear)}`}
                </p>
              </div>
            </div>
          </div>

          {/* Unlock Requirements Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4">
            <div className="rounded-xl bg-white/[0.05] border border-white/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">1. ค่าพลัง OVR ขั้นต่ำติดทีมชาติ</span>
                <span className="font-stat font-extrabold text-emerald-300">
                  {standing.ovr} / {standing.requiredOvr}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all"
                  style={{ width: `${ovrPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.05] border border-white/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">2. โอกาสได้รับหมายเรียกทีมชาติ</span>
                <span className="font-stat font-extrabold text-amber-300">
                  {standing.selectionChance}% / 50%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                  style={{ width: `${chancePct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Official FIFA Pause Notice */}
          <div className="mt-4 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-4 py-2.5 text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-emerald-300">กฎปฏิทินฟีฟ่า:</strong> เมื่อถึงช่วงแข่งรอบคัดเลือก (ฟีฟ่าเดย์ W10, W19) และช่วงทัวร์นาเมนต์ฟุตบอลโลก (มิ.ย. ทุก 4 ปี) <strong>ลีกสโมสรทั้งหมดจะหยุดพักการแข่งขัน</strong> ไม่มีแมตช์ลีกซ้อนทับ
            </span>
          </div>
        </section>

        {/* 4-Step Official FIFA 48-Team Qualification & Finals Roadmap */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {roadmapSteps.map((st) => (
            <div
              key={st.num}
              className={`rounded-2xl border p-4 space-y-2 ${
                st.active
                  ? 'bg-white border-emerald-500 ring-1 ring-emerald-400/40 shadow-xs'
                  : 'bg-white/80 border-slate-200/80 opacity-85'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-stat text-[11px] font-extrabold px-2 py-0.5 rounded-md ${
                    st.active ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  STAGE {st.num}
                </span>
                {!st.active && <Lock className="w-3.5 h-3.5 text-slate-400" />}
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">{st.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  // ==================== UNLOCKED VIEW (CALLED UP / ACTIVE NATIONAL TEAM PLAYER) ====================
  return (
    <div className="space-y-5">
      {/* National Team Hero */}
      <section className="rounded-2xl bg-slate-900 text-white p-5 sm:p-6 shadow-sm relative overflow-hidden">
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              ทีมชาติ &amp; เส้นทางฟุตบอลโลก (National Team &amp; FIFA World Cup 48 ทีม)
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1.5 flex items-center gap-3">
              <NationalTeamBadge
                countryId={standing.nation.id}
                flag={standing.nation.flag}
                name={standing.nation.name}
                size="md"
              />
              <span>ทีมชาติ{standing.nation.name}</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {qualStatus?.slotMeta?.name || `โซน ${standing.nation.confederation}`} • โควตาบอลโลก 48 ทีม: ตรง{' '}
              <strong className="text-emerald-300">{qualStatus?.slotMeta?.directSlots ?? 8}</strong> ทีม
              {(qualStatus?.slotMeta?.playoffSlots ?? 0) > 0 && (
                <> + เพลย์ออฟข้ามทวีป <strong className="text-amber-300">{qualStatus.slotMeta.playoffSlots}</strong> ทีม</>
              )}
              {' '}• ความแข็งแกร่ง {standing.nationStrength}/100
            </p>
            {qualStatus && (
              <div className="mt-2 inline-flex flex-wrap items-center gap-2 text-[11px] font-bold px-3 py-1 rounded-lg bg-white/10 border border-white/15">
                <span className="text-slate-300">
                  คัดเลือกโซนทวีป: {qualStatus.played} นัด ({qualStatus.points} แต้ม)
                </span>
                <span className="text-emerald-300">• {qualStatus.statusLabel}</span>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 text-center min-w-[200px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              โอกาสถูกเรียกติดทีมชาติ
            </p>
            <p className="font-stat font-extrabold text-3xl text-white mt-0.5">
              {standing.selectionChance}%
            </p>
            <p className="text-[11px] font-semibold text-emerald-300 mt-0.5">
              {standing.statusLabel}
            </p>
          </div>
        </div>

        {/* World Cup Countdown Strip */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-white/95 p-0.5 flex items-center justify-center shrink-0">
              <img
                src={FIFA_WORLD_CUP_LOGO_URL}
                alt="FIFA World Cup"
                loading="lazy"
                className="w-full h-full object-contain"
              />
            </span>
            <span>
              <strong>FIFA World Cup {nextWcYear}</strong> (เจ้าภาพ: {getWorldCupHost(nextWcYear)} • พักลีกสโมสรทั้งหมดช่วงแข่งบอลโลก)
            </span>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-200 font-bold">
            {isCurrentSeasonWc
              ? `🔥 ปีฟุตบอลโลก! แข่งขันหลังจบลีกฤดูกาลนี้ (มิ.ย. ${gameDate.endYear})`
              : `อีก ${yearsUntilWc} ฤดูกาลถึงศึกฟุตบอลโลก ${nextWcYear}`}
          </span>
        </div>
      </section>

      {/* International Stats Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-400 font-semibold">ลงเล่นทีมชาติ (Caps)</p>
          <p className="font-stat font-extrabold text-2xl text-slate-900 mt-1">{intl.caps}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-400 font-semibold">ประตู / แอสซิสต์</p>
          <p className="font-stat font-extrabold text-2xl text-emerald-700 mt-1">
            {intl.goals}G / {intl.assists}A
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-400 font-semibold">ลงแข่งฟุตบอลโลก</p>
          <p className="font-stat font-extrabold text-2xl text-slate-900 mt-1">
            {intl.worldCupsPlayed} <span className="text-xs font-normal text-slate-400">สมัย</span>
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-400 font-semibold">ผลงานดีที่สุด</p>
          <p className="font-bold text-sm text-amber-700 mt-1.5">
            {intl.bestFinish ? WORLD_CUP_OUTCOME_LABELS[intl.bestFinish] : 'ยังไม่เคยลงเล่น'}
          </p>
        </div>
      </section>

      {/* 4-Stage Roadmap + Recent Caps Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">เส้นทางฟุตบอลโลก 48 ทีม</h3>
          <div className="space-y-2.5">
            {roadmapSteps.map((st) => (
              <div
                key={st.num}
                className={`p-3 rounded-xl border text-xs ${
                  st.done
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : st.active
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-slate-50 border-slate-200/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900">
                    {st.num}. {st.title}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                      st.done
                        ? 'bg-emerald-600 text-white'
                        : st.active
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {st.done ? 'ผ่านแล้ว' : st.active ? 'กำลังดำเนินการ' : 'รอถึงรอบ'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{st.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">บันทึกการลงเล่นทีมชาติล่าสุด</h3>
          {intl.recentCapsLog.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-6 text-center text-xs text-slate-500">
              คุณเข้าเกณฑ์ติดทีมชาติแล้ว — รอรับหมายเรียกรอบคัดเลือกช่วงฟีฟ่าเดย์ (สัปดาห์ที่ 10 และ 19)
            </div>
          ) : (
            <div className="space-y-2">
              {intl.recentCapsLog.slice(0, 6).map((log, idx) => (
                <div
                  key={`${log.season}_${log.week}_${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {standing.nation.flag} {standing.nation.name} {log.score} {log.opponentFlag}{' '}
                      {log.opponentName}
                    </p>
                    <p className="text-[10.5px] text-slate-500 mt-0.5">
                      {log.stageLabel || 'รอบคัดเลือก'} • S{log.season} W{log.week}
                    </p>
                  </div>
                  <div className="text-right font-stat font-bold shrink-0">
                    <span className="text-emerald-700">
                      {log.goals}G / {log.assists}A
                    </span>
                    <p className="text-[10px] text-slate-500">★ {Number(log.rating || 7).toFixed(1)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
