import { useMemo } from 'react';
import {
  Award,
  Calendar,
  Flag,
  Globe,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  WORLD_CUP_OUTCOME_LABELS,
  ensureInternationalState,
  evaluateNationalTeamStanding,
  getNextWorldCupYear,
  getWorldCupHost,
  isWorldCupYear,
} from '../engine/worldCupEngine';
import { useGame } from '../context/GameContext';

export default function NationalTeamHub() {
  const { state, gameDate } = useGame();
  const { player } = state;

  const standing = useMemo(
    () => (player ? evaluateNationalTeamStanding(player) : null),
    [player]
  );
  const intl = useMemo(() => ensureInternationalState(player), [player]);

  if (!player || !standing) return null;

  const nextWcYear = getNextWorldCupYear(gameDate.endYear);
  const isCurrentSeasonWc = isWorldCupYear(gameDate.endYear);
  const yearsUntilWc = Math.max(0, nextWcYear - gameDate.endYear);

  return (
    <div className="space-y-6">
      {/* National Team Hero */}
      <section className="rounded-3xl bg-slate-900 text-white p-5 sm:p-7 shadow-sm relative overflow-hidden">
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Globe className="w-3.5 h-3.5" />
              ทีมชาติ & เส้นทางฟุตบอลโลก (National Team & FIFA World Cup)
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1.5 flex items-center gap-2.5">
              <span>{standing.nation.flag}</span>
              <span>ทีมชาติ{standing.nation.name}</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              โซน {standing.nation.confederation} • ความแข็งแกร่งทีมชาติ {standing.nationStrength}/100 • เกณฑ์ OVR ขั้นต่ำติดทีมชาติ ~{standing.requiredOvr}
            </p>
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
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>FIFA World Cup {nextWcYear}</strong> (เจ้าภาพ: {getWorldCupHost(nextWcYear)})
            </span>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-200 font-bold">
            {isCurrentSeasonWc
              ? '🔥 ปีฟุตบอลโลก! แข่งขันหลังจบฤดูกาลนี้ (มิ.ย. ' + gameDate.endYear + ')'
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

      {/* How Selection Works + Call-Up Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-extrabold text-slate-900">เกณฑ์การคัดเลือกตัวแทนทีมชาติ</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
              <span className="text-slate-600">OVR ปัจจุบัน / เกณฑ์ทีมชาติ</span>
              <span className="font-stat font-bold text-slate-900">
                {standing.ovr} / {standing.requiredOvr}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
              <span className="text-slate-600">ช่วงฟีฟ่าเดย์รอบคัดเลือก</span>
              <span className="font-stat font-bold text-emerald-700">สัปดาห์ที่ 10 & 20</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
              <span className="text-slate-600">โควตาฟุตบอลโลกรอบสุดท้าย</span>
              <span className="font-bold text-slate-900">โอกาสคัดเลือก ≥ 50%</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            ทุกๆ ช่วงพักเบรกทีมชาติ (สัปดาห์ที่ 10 และ 20) หากฟอร์มและค่าพลังของคุณเข้าตา โค้ชทีมชาติจะส่งหมายเรียกให้คุณไปรับใช้ชาติในรอบคัดเลือก และเมื่อถึงปีฟุตบอลโลก (ทุก 4 ปี) คุณจะมีสิทธิ์ลุยศึกฟุตบอลโลกรอบสุดท้าย!
          </p>
        </section>

        {/* Recent International Matches & World Cup History */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Flag className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-slate-900">บันทึกการลงเล่นทีมชาติล่าสุด</h3>
            </div>
            {intl.recentCapsLog.length === 0 ? (
              <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-4">
                ยังไม่มีประวัติการลงเล่นทีมชาติ — พัฒนาค่าพลังและทำผลงานในลีกให้โดดเด่นเพื่อรอรับหมายเรียกช่วงฟีฟ่าเดย์!
              </p>
            ) : (
              <div className="space-y-2">
                {intl.recentCapsLog.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {standing.nation.flag} {standing.nation.name} {m.score} {m.opponentFlag} {m.opponent}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {m.date} • {m.stage}
                      </p>
                    </div>
                    <div className="text-right shrink-0 font-stat">
                      <span className="font-extrabold text-emerald-700">★ {Number(m.rating).toFixed(1)}</span>
                      <p className="text-[10px] text-slate-500">
                        {m.goals}G {m.assists}A
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {intl.worldCupHistory.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 mb-3">
                <Award className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-extrabold text-slate-900">ประวัติศึกฟุตบอลโลก</h3>
              </div>
              <div className="space-y-2">
                {intl.worldCupHistory.map((wc, idx) => (
                  <div
                    key={`${wc.year}_${idx}`}
                    className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-slate-900">
                        {wc.flag} FIFA World Cup {wc.year} — {wc.outcomeLabel}
                      </p>
                      <p className="text-[11px] text-slate-600">เจ้าภาพ: {wc.host}</p>
                    </div>
                    <span className="font-stat font-bold text-amber-800">
                      {wc.matches} นัด • {wc.goals}G {wc.assists}A • เรตติ้ง {wc.avgRating}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
