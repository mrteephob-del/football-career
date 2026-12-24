import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Flame,
  Globe,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { WORLD_CUP_OUTCOME_LABELS } from '../engine/worldCupEngine';
import { useGame } from '../context/GameContext';

const APPROACHES = [
  {
    id: 'ATTACKING',
    title: 'เปิดเกมรุกเต็มสูบ',
    desc: 'เพิ่มโอกาสทำประตูสูง แต่เสี่ยงโดนสวนกลับ',
    icon: Flame,
  },
  {
    id: 'BALANCED',
    title: 'สมดุลตามแท็คติกโค้ช',
    desc: 'คุมจังหวะรุก-รับอย่างลงตัว เหมาะกับทุกคู่แข่ง',
    icon: Swords,
  },
  {
    id: 'DISCIPLINED',
    title: 'เน้นวินัยเกมรับและโต้กลับ',
    desc: 'ลดโอกาสเสียประตู เหมาะเมื่อเจอทีมแกร่งกว่า',
    icon: Shield,
  },
];

export default function WorldCupTournament() {
  const { state, playWorldCupMatch, finishWorldCupAndContinue } = useGame();
  const { player, activeWorldCup: wc } = state;
  const [lastMatch, setLastMatch] = useState(null);

  if (!player || !wc) return null;

  const isComplete = wc.stage === 'COMPLETE';
  const stageTitles = {
    GROUP: `รอบแบ่งกลุ่ม — นัดที่ ${wc.groupMatchIndex + 1} / 3`,
    R16: 'รอบ 16 ทีมสุดท้าย (Round of 16)',
    QF: 'รอบ 8 ทีมสุดท้าย (Quarter-Final)',
    SF: 'รอบรองชนะเลิศ (Semi-Final)',
    FINAL: '🏆 รอบชิงชนะเลิศฟุตบอลโลก (FIFA World Cup Final)',
  };

  const handlePlay = (approachId) => {
    const res = playWorldCupMatch(approachId);
    if (res) setLastMatch(res);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F3] py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-[1360px] mx-auto space-y-6">
        {/* World Cup Banner */}
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white p-6 sm:p-8 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
              <Trophy className="w-3.5 h-3.5" />
              FIFA World Cup {wc.year} • มิถุนายน {wc.year}
            </span>
            <span className="text-xs text-emerald-200 font-semibold">
              เจ้าภาพ: {wc.host}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
            <span>{wc.playerNation.flag}</span>
            <span>ทีมชาติ{wc.playerNation.name} ในศึกฟุตบอลโลก {wc.year}</span>
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            {player.name} ({player.position}) — ลงเล่น {wc.tournamentStats.matches} นัด • {wc.tournamentStats.goals} ประตู • {wc.tournamentStats.assists} แอสซิสต์
          </p>
        </section>

        {/* Last Match Result Feedback */}
        {lastMatch && (
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 mb-1">
              ผลการแข่งขันล่าสุด • {lastMatch.stageLabel}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-lg sm:text-xl font-extrabold text-slate-900">
                {lastMatch.playerNation.flag} {lastMatch.playerNation.name}{' '}
                <span className="font-stat px-2 py-0.5 rounded-lg bg-slate-900 text-white mx-1">
                  {lastMatch.myGoals} - {lastMatch.oppGoals}
                </span>{' '}
                {lastMatch.opponentNation.flag} {lastMatch.opponentNation.name}
                {lastMatch.decidedByPenalties && (
                  <span className="ml-2 text-xs font-bold text-amber-600">
                    (จุดโทษ {lastMatch.penaltyScore})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs font-stat font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                  เรตติ้ง {lastMatch.rating.toFixed(1)} {lastMatch.isMotm ? '⭐ MOTM' : ''}
                </span>
                <span className="text-slate-700">
                  {lastMatch.playerGoals}G / {lastMatch.playerAssists}A
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Active Match Card OR Final Summary */}
        {!isComplete ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Play Match Card */}
            <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-2xs space-y-5">
              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  {stageTitles[wc.stage]}
                </span>
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200/70 p-4">
                  <div className="text-center flex-1">
                    <span className="text-3xl">{wc.playerNation.flag}</span>
                    <p className="text-sm font-extrabold text-slate-900 mt-1">{wc.playerNation.name}</p>
                  </div>
                  <span className="font-stat font-extrabold text-lg text-emerald-600">VS</span>
                  <div className="text-center flex-1">
                    <span className="text-3xl">{wc.currentOpponent.flag}</span>
                    <p className="text-sm font-extrabold text-slate-900 mt-1">{wc.currentOpponent.name}</p>
                    <p className="text-[10px] text-slate-400 font-stat">พลังทีม {wc.currentOpponent.strength}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-700">เลือกแผนการเล่นสำหรับนัดนี้:</p>
                {APPROACHES.map((ap) => {
                  const Icon = ap.icon;
                  return (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => handlePlay(ap.id)}
                      className="w-full text-left p-4 rounded-2xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/50 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-emerald-600 group-hover:text-white text-slate-700 flex items-center justify-center transition-colors shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">{ap.title}</p>
                          <p className="text-xs text-slate-500">{ap.desc}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Group Table */}
            <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex items-center gap-2 mb-3">
                <Globe className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900">ตารางคะแนนรอบแบ่งกลุ่ม</h3>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[10px] text-slate-400 uppercase border-b border-slate-100">
                    <th className="py-2 text-left">ทีมชาติ</th>
                    <th className="py-2 text-center">แข่ง</th>
                    <th className="py-2 text-center">ได้-เสีย</th>
                    <th className="py-2 text-center">แต้ม</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {wc.groupTable.map((row, idx) => (
                    <tr key={row.id} className={row.isPlayer ? 'bg-emerald-50/70 font-bold' : ''}>
                      <td className="py-2.5 flex items-center gap-1.5">
                        <span className={`font-stat text-[10px] w-4 ${idx < 2 ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                          {idx + 1}
                        </span>
                        <span>{row.nation.flag}</span>
                        <span className="truncate text-slate-900">{row.nation.name}</span>
                      </td>
                      <td className="py-2.5 text-center font-stat">{row.played}</td>
                      <td className="py-2.5 text-center font-stat">
                        {row.gd > 0 ? `+${row.gd}` : row.gd}
                      </td>
                      <td className="py-2.5 text-center font-stat font-extrabold text-slate-900">
                        {row.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11px] text-slate-400 mt-3">
                อันดับ 1–2 ของกลุ่มผ่านเข้าสู่รอบ 16 ทีมสุดท้าย (น็อกเอาต์)
              </p>
            </section>
          </div>
        ) : (
          /* TOURNAMENT COMPLETED SUMMARY */
          <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 mx-auto flex items-center justify-center">
                <Trophy className="w-9 h-9" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                สรุปผลงานฟุตบอลโลก {wc.year}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {WORLD_CUP_OUTCOME_LABELS[wc.finalOutcome] || 'จบทัวร์นาเมนต์'}
              </h2>
              <p className="text-sm text-slate-500">
                ลงสนาม {wc.tournamentStats.matches} นัด • {wc.tournamentStats.goals} ประตู • {wc.tournamentStats.assists} แอสซิสต์ • เรตติ้งเฉลี่ย{' '}
                {wc.tournamentStats.matches > 0
                  ? (wc.tournamentStats.ratingSum / wc.tournamentStats.matches).toFixed(2)
                  : '-'}
              </p>
            </div>

            {wc.awards.length > 0 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2">
                <p className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  รางวัลเกียรติยศฟุตบอลโลกที่ได้รับ!
                </p>
                {wc.awards.map((award) => (
                  <div key={award.id} className="flex items-start gap-2.5 bg-white rounded-xl p-3 border border-amber-200/70">
                    <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">{award.title}</p>
                      <p className="text-[11px] text-slate-500">{award.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={finishWorldCupAndContinue}
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3.5 px-6 rounded-2xl shadow-sm transition-colors cursor-pointer"
            >
              <span>บันทึกประวัติศาสตร์และเริ่มฤดูกาลสโมสรใหม่</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
