import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BatteryWarning,
  CheckCircle2,
  Coins,
  Dices,
  GraduationCap,
  HeartPulse,
  Home,
  Lock,
  Megaphone,
  Smile,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { getCountryById } from '../data/mockDatabase';
import { formatCurrency } from '../engine/playerEngine';
import {
  calculateRiskSuccessRate,
  resolveDilemmaChoice,
} from '../engine/lifeEventEngine';

const CATEGORY_ICON_MAP = {
  FAMILY: Home,
  ACADEMIC: GraduationCap,
  LIFESTYLE: Sparkles,
  SPONSOR: Megaphone,
  MENTAL: HeartPulse,
  REHAB: Stethoscope,
};

const CHOICE_ACCENTS = [
  'border-l-emerald-500',
  'border-l-sky-500',
  'border-l-amber-500',
  'border-l-violet-500',
];

/**
 * Weekly Life Dilemma Modal — Clean Narrative Event UI (No Stat Spoilers on Choices).
 */
export default function WeeklyDilemmaModal({ dilemma, player, currencySymbol, onComplete }) {
  const [outcome, setOutcome] = useState(null);

  useEffect(() => {
    setOutcome(null);
  }, [dilemma?.id, dilemma?.week]);

  if (!dilemma || !player) return null;

  const sym = currencySymbol || getCountryById(player.nationality_id || 'THA')?.currency_symbol || '฿';
  const CategoryIcon = CATEGORY_ICON_MAP[dilemma.category] || Sparkles;
  const currentMoney = player.money ?? 0;
  const isStudent = player.age < 18;

  const handleSelectChoice = (choice) => {
    if (outcome) return;
    const cost = choice.cost || 0;
    if (cost > 0 && currentMoney < cost) return;
    const result = resolveDilemmaChoice(player, dilemma, choice.id);
    setOutcome(result);
  };

  const handleContinue = () => {
    if (!outcome) return;
    onComplete?.(outcome);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dilemma-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-modal-pop">
        {/* Dark Broadcast Event Header + Narrative */}
        <div className="pitch-hero text-white px-5 py-5 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-emerald-400/20 text-emerald-200 border border-emerald-400/35">
              <CategoryIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{dilemma.categoryLabel}</span>
            </span>
            {dilemma.week && (
              <span className="font-stat text-[11px] font-bold text-slate-300 bg-white/10 px-2.5 py-0.5 rounded">
                สัปดาห์ที่ {dilemma.week}
              </span>
            )}
          </div>

          <h2
            id="dilemma-modal-title"
            className="text-lg sm:text-xl font-extrabold leading-snug text-white"
          >
            {dilemma.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
            {dilemma.description}
          </p>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Compact Player Condition Strip */}
          <div className={`grid gap-2 text-xs ${isStudent ? 'grid-cols-4' : 'grid-cols-3'}`}>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-center">
              <p className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                <Coins className="w-3 h-3 text-emerald-600" />
                เงินสด
              </p>
              <p className="font-stat font-extrabold text-slate-900 mt-0.5 truncate">
                {formatCurrency(currentMoney, sym)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-center">
              <p className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                <Smile className="w-3 h-3 text-sky-600" />
                กำลังใจ
              </p>
              <p className="font-stat font-extrabold text-slate-900 mt-0.5">{player.morale}</p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-center">
              <p className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                <BatteryWarning
                  className={`w-3 h-3 ${
                    player.fatigue >= 80
                      ? 'text-rose-600'
                      : player.fatigue >= 60
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                  }`}
                />
                ความล้า
              </p>
              <p className="font-stat font-extrabold text-slate-900 mt-0.5">{player.fatigue}</p>
            </div>

            {isStudent && (
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-center">
                <p className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                  <GraduationCap
                    className={`w-3 h-3 ${player.school_grade < 45 ? 'text-rose-600' : 'text-sky-600'}`}
                  />
                  การเรียน
                </p>
                <p className="font-stat font-extrabold text-slate-900 mt-0.5">
                  {player.school_grade}
                </p>
              </div>
            )}
          </div>

          {/* STAGE 1: CLEAN ROLEPLAY CHOICES (NO STAT SPOILERS!) */}
          {!outcome ? (
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                เลือกการตัดสินใจของคุณ
              </p>

              {dilemma.choices.map((choice, idx) => {
                const cost = choice.cost || 0;
                const cantAfford = cost > 0 && currentMoney < cost;
                const isRisky = Boolean(choice.risk);
                const riskStatKey = choice.risk?.stat || 'composure';
                const successRate = isRisky
                  ? calculateRiskSuccessRate(player, riskStatKey)
                  : null;
                const accent = CHOICE_ACCENTS[idx % CHOICE_ACCENTS.length];

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={cantAfford}
                    onClick={() => handleSelectChoice(choice)}
                    className={`w-full text-left rounded-xl border border-l-4 ${accent} p-3.5 transition-all flex items-center justify-between gap-3 ${
                      cantAfford
                        ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                        : 'border-slate-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/40 cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-extrabold text-slate-900 leading-snug">
                        {choice.label}
                      </p>
                      {choice.sublabel && (
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {choice.sublabel}
                        </p>
                      )}
                      {cost > 0 && (
                        <span
                          className={`inline-flex items-center gap-1 font-stat text-[11px] font-bold px-2 py-0.5 rounded mt-1 ${
                            cantAfford
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {cantAfford ? (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>เงินไม่พอ ({formatCurrency(cost, sym)})</span>
                            </>
                          ) : (
                            <>
                              <Coins className="w-3 h-3" />
                              <span>ค่าใช้จ่าย {formatCurrency(cost, sym)}</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    {isRisky && (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 font-stat text-xs font-extrabold px-2.5 py-1 rounded-lg border ${
                          successRate >= 75
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : successRate >= 55
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>{successRate}%</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            /* STAGE 2: CLEAN OUTCOME RESULT VIEW */
            <div className="space-y-4">
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  outcome.wasRisky && !outcome.success
                    ? 'bg-rose-50/80 border-rose-200 text-rose-900'
                    : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    {outcome.wasRisky && !outcome.success ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span>
                      {outcome.wasRisky
                        ? outcome.success
                          ? `วัดใจสำเร็จ! (${outcome.successRate}%)`
                          : `วัดใจพลาด! (${outcome.successRate}%)`
                        : 'ผลลัพธ์การตัดสินใจ'}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed opacity-90">
                  {outcome.narrativeOutcome}
                </p>
              </div>

              <button
                type="button"
                onClick={handleContinue}
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-3 px-6 rounded-xl transition-all cursor-pointer"
              >
                <span>ดำเนินการต่อ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
