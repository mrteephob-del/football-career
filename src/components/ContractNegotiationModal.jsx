import { useMemo } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  FileSignature,
  Handshake,
  MessageSquareQuote,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { ClubBadge } from './ui/StatHelpers';
import { formatCurrency } from '../engine/playerEngine';
import { SQUAD_STATUS_META, calculateNetWeeklyIncome } from '../engine/contractEngine';

const NEGOTIATION_STATUS_OPTIONS = ['ROTATION', 'STARTER', 'KEY_PLAYER'];

function formatDeltaPct(current, base) {
  if (!base || base <= 0) return null;
  const pct = Math.round(((current - base) / base) * 100);
  if (pct === 0) return null;
  return pct > 0 ? `+${pct}%` : `${pct}%`;
}

/**
 * Realistic Football Boardroom Contract Negotiation Modal.
 * Features a Club Director vs Player/Agent dialogue table, side-by-side clause
 * counter-proposal controls, live risk assessment, and an Official Contract Paper preview.
 */
export default function ContractNegotiationModal({
  open,
  onClose,
  club,
  player,
  country,
  currentAgent,
  activeOffer,
  demand,
  setDemand,
  negResult,
  onSubmitCounter,
  onAcceptDeal,
}) {
  const sym = country?.currency_symbol || '£';
  const taxRate = country?.tax_rate ?? 0.25;

  const previewNetDemand = useMemo(() => {
    if (!demand || !player) return null;
    return calculateNetWeeklyIncome(
      { ...player, contract: { ...(player.contract || {}), gross_wage: demand.gross_wage } },
      club,
      country,
      currentAgent
    );
  }, [demand, player, club, country, currentAgent]);

  const offerNet = useMemo(() => {
    if (!activeOffer || !player) return null;
    return calculateNetWeeklyIncome(
      { ...player, contract: { ...(player.contract || {}), gross_wage: activeOffer.gross_wage } },
      club,
      country,
      currentAgent
    );
  }, [activeOffer, player, club, country, currentAgent]);

  // Estimate how aggressive the current counter-proposal is relative to the club's offer
  const aggressionInfo = useMemo(() => {
    if (!activeOffer || !demand) {
      return { level: 'FAIR', label: 'ข้อเสนอสมเหตุสมผล', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', tip: 'ตัวเลขใกล้เคียงกับที่สโมสรยื่นมา มีโอกาสตกลงกันได้สูง' };
    }
    const wageRatio = activeOffer.gross_wage > 0 ? demand.gross_wage / activeOffer.gross_wage : 1;
    const bonusRatio =
      activeOffer.signing_bonus > 0 ? demand.signing_bonus / activeOffer.signing_bonus : 1;
    const clauseRatio =
      activeOffer.release_clause > 0 ? demand.release_clause / activeOffer.release_clause : 1;

    const pressure =
      (wageRatio - 1) * 1.4 +
      Math.max(0, bonusRatio - 1) * 0.45 +
      Math.max(0, 1 - clauseRatio) * 0.55;

    const agentBonus = currentAgent?.negotiation_bonus ?? 0;
    const adjusted = pressure - agentBonus * 0.8;

    if (adjusted <= 0.08) {
      return {
        level: 'SAFE',
        label: 'โอกาสผ่านสูงมาก',
        color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        tip: `${currentAgent?.name || 'เอเย่นต์'}: "ข้อเสนอนี้บอร์ดน่าจะรับได้ทันที หรือขยับเพิ่มอีกนิดยังไหว"`,
      };
    }
    if (adjusted <= 0.24) {
      return {
        level: 'BALANCED',
        label: 'ต่อรองสมน้ำสมเนื้อ',
        color: 'text-amber-800 bg-amber-50 border-amber-200',
        tip: `${currentAgent?.name || 'เอเย่นต์'}: "บอร์ดอาจต่อรองกลับมาตรงกลาง แต่ยังไม่ถึงขั้นลุกหนี"`,
      };
    }
    return {
      level: 'RISKY',
      label: 'เสี่ยงบอร์ดหมดความอดทน',
      color: 'text-rose-700 bg-rose-50 border-rose-200',
      tip: `${currentAgent?.name || 'เอเย่นต์'}: "ตัวเลขนี้สูงกว่าเพดานสโมสรพอสมควร ระวังบอร์ดตัดบทจบการเจรจา"`,
    };
  }, [activeOffer, demand, currentAgent]);

  if (!open || !activeOffer || !demand) return null;

  const isLocked = Boolean(negResult?.walkedAway || negResult?.accepted);
  const patience = activeOffer.patience ?? 0;
  const roundNumber = Math.min(3, 4 - Math.max(1, patience));

  const wageMin = Math.max(100, Math.round(activeOffer.gross_wage * 0.85));
  const wageMax = Math.round(activeOffer.gross_wage * 1.45);
  const wageStep = activeOffer.gross_wage < 2000 ? 25 : 100;

  const signMin = 0;
  const signMax = Math.max(1000, Math.round(activeOffer.signing_bonus * 1.6));
  const signStep = activeOffer.signing_bonus < 5000 ? 100 : 500;

  const goalMin = 0;
  const goalMax = Math.max(200, Math.round(activeOffer.goal_bonus * 1.6));
  const goalStep = activeOffer.goal_bonus < 500 ? 25 : 100;

  const clauseMin = Math.max(2500, Math.round(activeOffer.release_clause * 0.6));
  const clauseMax = Math.round(activeOffer.release_clause * 1.5);
  const clauseStep = activeOffer.release_clause < 50000 ? 1000 : 25000;

  const bumpField = (field, delta, min, max) => {
    if (isLocked) return;
    setDemand((prev) => ({
      ...prev,
      [field]: Math.max(min, Math.min(max, (prev[field] || 0) + delta)),
    }));
  };

  // Director mood badge
  const directorMood = negResult?.walkedAway
    ? { text: 'ยุติการเจรจา', tone: 'bg-rose-500/20 text-rose-200 border-rose-400/40' }
    : negResult?.accepted
      ? { text: 'ตกลงเงื่อนไขแล้ว', tone: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' }
      : patience === 1
        ? { text: 'คำขาดรอบสุดท้าย', tone: 'bg-rose-500/20 text-rose-200 border-rose-400/40' }
        : patience === 2
          ? { text: 'กำลังชั่งใจ', tone: 'bg-amber-500/20 text-amber-200 border-amber-400/40' }
          : { text: 'พร้อมรับฟังข้อเสนอ', tone: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' };

  const directorQuote = negResult?.message
    ? negResult.message
    : `ยินดีต้อนรับสู่ห้องประชุมของ ${club?.name || 'สโมสร'} เราประทับใจผลงานของคุณและเตรียมสัญญาฉบับใหม่ไว้บนโต๊ะแล้ว เชิญตรวจสอบรายละเอียดหรือยื่นเงื่อนไขที่คุณต้องการได้เลย`;

  const totalPackageValue =
    (demand.gross_wage || 0) * 52 * (demand.years_left || 1) + (demand.signing_bonus || 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="bg-[#F4F3EF] rounded-2xl border border-slate-300/90 max-w-4xl w-full shadow-[0_28px_70px_rgba(0,0,0,0.55)] overflow-hidden max-h-[94vh] flex flex-col animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ==================== 1. EXECUTIVE BOARDROOM HEADER ==================== */}
        <div className="relative px-5 py-4 bg-gradient-to-r from-[#0B1422] via-[#112033] to-[#0B1422] text-white border-b border-amber-400/25 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Club Director */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-1 rounded-xl bg-white/10 border border-white/15 shrink-0">
                <ClubBadge club={club} size="sm" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                    BOARDROOM NEGOTIATION
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${directorMood.tone}`}
                  >
                    {directorMood.text}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
                  เจรจาสัญญาฉบับใหม่ — {club?.name}
                </h3>
              </div>
            </div>

            {/* Right: Patience Meter + Close */}
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/[0.06] border border-white/15 px-3 py-1.5 flex items-center gap-2.5">
                <span className="text-[11px] font-bold text-slate-300">ความอดทนบอร์ด</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 w-6 rounded-full transition-all ${
                        idx <= patience
                          ? patience === 1
                            ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]'
                            : patience === 2
                              ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                              : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
                          : 'bg-white/15'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-stat font-extrabold text-xs text-white">{patience}/3</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Boardroom Dialogue Strip (Club Director Speaking) */}
          <div
            className={`mt-3.5 rounded-xl px-4 py-2.5 border flex items-start gap-3 ${
              negResult?.walkedAway
                ? 'bg-rose-950/60 border-rose-400/40 text-rose-100'
                : negResult?.accepted
                  ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-100'
                  : 'bg-white/[0.06] border-white/15 text-slate-100'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                <span>ผู้อำนวยการสโมสร ({club?.short_name || club?.name})</span>
                <span className="text-white/30">•</span>
                <span className="text-slate-300 normal-case font-semibold">
                  รอบเจรจาที่ {roundNumber}/3
                </span>
              </div>
              <p className="text-xs sm:text-[13px] leading-relaxed mt-0.5 text-white/95">
                “{directorQuote}”
              </p>
            </div>
          </div>
        </div>

        {/* ==================== 2. TWO-COLUMN BOARDROOM TABLE ==================== */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT COLUMN (7 cols): Counter-Offer Clause Controls */}
          <div className="lg:col-span-7 space-y-3">
            {/* Agent Bar */}
            <div className="rounded-xl bg-white border border-slate-200/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-slate-900 text-amber-300 flex items-center justify-center">
                  
                </span>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    เอเย่นต์ของคุณ: {currentAgent?.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    โบนัสพลังต่อรอง +{Math.round((currentAgent?.negotiation_bonus || 0) * 100)}% • ค่านายหน้า {Math.round((currentAgent?.fee_pct || 0) * 100)}%
                  </p>
                </div>
              </div>
              <span
                className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${aggressionInfo.color}`}
              >
                {aggressionInfo.label}
              </span>
            </div>

            {/* Clause 1: Weekly Wage */}
            <div className="rounded-xl bg-white border border-slate-200/90 p-3.5 space-y-2 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-slate-800">ค่าเหนื่อยรวม / สัปดาห์</span>
                  <span className="ml-2 text-[11px] text-slate-400 font-stat">
                    สโมสรเสนอ {formatCurrency(activeOffer.gross_wage, sym)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {formatDeltaPct(demand.gross_wage, activeOffer.gross_wage) && (
                    <span className="font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      {formatDeltaPct(demand.gross_wage, activeOffer.gross_wage)}
                    </span>
                  )}
                  <span className="font-stat text-sm font-extrabold text-slate-900">
                    {formatCurrency(demand.gross_wage, sym)}
                  </span>
                  {previewNetDemand && (
                    <span className="text-[11px] font-bold text-emerald-700">
                      (สุทธิ {formatCurrency(previewNetDemand.netWage, sym)})
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => bumpField('gross_wage', -wageStep, wageMin, wageMax)}
                  className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={wageMin}
                  max={wageMax}
                  step={wageStep}
                  disabled={isLocked}
                  value={demand.gross_wage}
                  onChange={(e) =>
                    setDemand((prev) => ({ ...prev, gross_wage: Number(e.target.value) }))
                  }
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => bumpField('gross_wage', wageStep, wageMin, wageMax)}
                  className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Clause 2 & 3: Signing Bonus + Performance Bonus */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Signing Bonus */}
              <div className="rounded-xl bg-white border border-slate-200/90 p-3.5 space-y-2 shadow-xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-slate-800">โบนัสเซ็นสัญญา</span>
                  <span className="font-stat text-sm font-extrabold text-slate-900">
                    {formatCurrency(demand.signing_bonus, sym)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => bumpField('signing_bonus', -signStep, signMin, signMax)}
                    className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="range"
                    min={signMin}
                    max={signMax}
                    step={signStep}
                    disabled={isLocked}
                    value={demand.signing_bonus}
                    onChange={(e) =>
                      setDemand((prev) => ({ ...prev, signing_bonus: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => bumpField('signing_bonus', signStep, signMin, signMax)}
                    className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 font-stat">
                  สโมสรเสนอ {formatCurrency(activeOffer.signing_bonus, sym)}
                </p>
              </div>

              {/* Goal / Clean Sheet Bonus */}
              <div className="rounded-xl bg-white border border-slate-200/90 p-3.5 space-y-2 shadow-xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-slate-800">โบนัสประตู / คลีนชีต</span>
                  <span className="font-stat text-sm font-extrabold text-slate-900">
                    {formatCurrency(demand.goal_bonus, sym)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => bumpField('goal_bonus', -goalStep, goalMin, goalMax)}
                    className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="range"
                    min={goalMin}
                    max={goalMax}
                    step={goalStep}
                    disabled={isLocked}
                    value={demand.goal_bonus}
                    onChange={(e) =>
                      setDemand((prev) => ({ ...prev, goal_bonus: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => bumpField('goal_bonus', goalStep, goalMin, goalMax)}
                    className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 font-stat">
                  สโมสรเสนอ {formatCurrency(activeOffer.goal_bonus, sym)}
                </p>
              </div>
            </div>

            {/* Clause 4: Release Clause */}
            <div className="rounded-xl bg-white border border-slate-200/90 p-3.5 space-y-2 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-slate-800">ค่าฉีกสัญญา (Release Clause)</span>
                  <span className="ml-2 text-[10px] text-slate-400">ตั้งต่ำ = ย้ายทีมง่ายขึ้น</span>
                </div>
                <span className="font-stat text-sm font-extrabold text-slate-900">
                  {formatCurrency(demand.release_clause, sym)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => bumpField('release_clause', -clauseStep, clauseMin, clauseMax)}
                  className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={clauseMin}
                  max={clauseMax}
                  step={clauseStep}
                  disabled={isLocked}
                  value={demand.release_clause}
                  onChange={(e) =>
                    setDemand((prev) => ({ ...prev, release_clause: Number(e.target.value) }))
                  }
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => bumpField('release_clause', clauseStep, clauseMin, clauseMax)}
                  className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Clause 5: Squad Role + Duration */}
            <div className="rounded-xl bg-white border border-slate-200/90 p-3.5 space-y-3 shadow-xs">
              <div>
                <p className="text-xs font-extrabold text-slate-800 mb-2">บทบาทในทีมที่ต้องการ</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {NEGOTIATION_STATUS_OPTIONS.map((key) => {
                    const active = demand.squad_status === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isLocked}
                        onClick={() => setDemand((prev) => ({ ...prev, squad_status: key }))}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer disabled:opacity-50 ${
                          active
                            ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold leading-tight truncate">
                          {SQUAD_STATUS_META[key].label}
                        </p>
                        <p
                          className={`text-[9px] truncate mt-0.5 ${
                            active ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {SQUAD_STATUS_META[key].english}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="text-xs font-extrabold text-slate-800">ระยะเวลาสัญญา</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      disabled={isLocked}
                      onClick={() => setDemand((prev) => ({ ...prev, years_left: yr }))}
                      className={`px-4 py-1.5 rounded-lg text-xs font-stat font-extrabold border transition-all cursor-pointer disabled:opacity-50 ${
                        demand.years_left === yr
                          ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {yr} ปี
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (5 cols): Official Ivory Contract Paper Sheet */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative rounded-xl bg-[#FDFBF6] border-2 border-[#D8CEBA] p-4 shadow-[0_8px_24px_rgba(15,23,42,0.08)] overflow-hidden">
              {/* Top Official Header Band */}
              <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ClubBadge club={club} size="xs" />
                  <div className="min-w-0">
                    <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#8A7A5A]">
                      OFFICIAL PLAYER CONTRACT
                    </p>
                    <p className="text-xs font-extrabold text-slate-900 truncate">{club?.name}</p>
                  </div>
                </div>
                
              </div>

              {/* Approved Stamp Overlay */}
              {negResult?.accepted && (
                <div className="pointer-events-none absolute top-14 right-4 rotate-[-12deg] px-3 py-1 rounded-md border-2 border-emerald-600 text-emerald-700 bg-emerald-50/90 font-display font-extrabold text-xs tracking-widest uppercase shadow-xs">
                  AGREED • ตกลงแล้ว
                </div>
              )}
              {negResult?.walkedAway && (
                <div className="pointer-events-none absolute top-14 right-4 rotate-[-12deg] px-3 py-1 rounded-md border-2 border-rose-600 text-rose-700 bg-rose-50/90 font-display font-extrabold text-xs tracking-widest uppercase shadow-xs">
                  REJECTED • ยกเลิกดีล
                </div>
              )}

              {/* Contract Terms Sheet */}
              <div className="py-3 space-y-2 text-xs border-b border-dashed border-[#DDD4BE]">
                <div className="flex justify-between">
                  <span className="text-slate-500">คู่สัญญา (นักเตะ)</span>
                  <span className="font-extrabold text-slate-900">{player?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">บทบาทในทีม</span>
                  <span className="font-bold text-slate-800">
                    {SQUAD_STATUS_META[demand.squad_status]?.label || demand.squad_status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ระยะเวลาสัญญา</span>
                  <span className="font-stat font-bold text-slate-800">{demand.years_left} ปี</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ค่าเหนื่อยรวม / สัปดาห์</span>
                  <span className="font-stat font-extrabold text-slate-900">
                    {formatCurrency(demand.gross_wage, sym)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    รับสุทธิหลังภาษี ({Math.round(taxRate * 100)}%) & เอเย่นต์
                  </span>
                  <span className="font-stat font-extrabold text-emerald-700">
                    {formatCurrency(previewNetDemand?.netWage || 0, sym)} / สัปดาห์
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">โบนัสเซ็นสัญญา</span>
                  <span className="font-stat font-bold text-slate-800">
                    {formatCurrency(demand.signing_bonus, sym)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">โบนัสประตู / คลีนชีต</span>
                  <span className="font-stat font-bold text-slate-800">
                    {formatCurrency(demand.goal_bonus, sym)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ค่าฉีกสัญญา</span>
                  <span className="font-stat font-bold text-slate-800">
                    {formatCurrency(demand.release_clause, sym)}
                  </span>
                </div>
              </div>

              {/* Total Package Summary */}
              <div className="pt-3 flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#7A6B4F]">มูลค่าสัญญารวมทั้งหมด</span>
                <span className="font-stat text-base font-extrabold text-slate-900">
                  {formatCurrency(totalPackageValue, sym)}
                </span>
              </div>

              {/* Current Club Offer Reference */}
              {offerNet && !negResult?.accepted && (
                <div className="mt-2.5 rounded-lg bg-[#F3EFE4] border border-[#E2D9C3] px-3 py-2 text-[11px] flex items-center justify-between">
                  <span className="text-[#6F6146] font-semibold">ข้อเสนอบนโต๊ะของสโมสรตอนนี้</span>
                  <span className="font-stat font-extrabold text-slate-800">
                    {formatCurrency(activeOffer.gross_wage, sym)}/ว.
                  </span>
                </div>
              )}

              {/* Signature Lines */}
              <div className="mt-4 pt-3 border-t border-[#E5DEC9] grid grid-cols-2 gap-3 text-[10px] text-[#8A7A5A]">
                <div>
                  <p className="italic font-serif text-sm text-slate-700 border-b border-[#C9BEA4] pb-0.5 truncate">
                    {negResult?.accepted ? player?.name : '................................'}
                  </p>
                  <p className="mt-1 font-bold uppercase tracking-wider">ลงชื่อนักเตะ</p>
                </div>
                <div>
                  <p className="italic font-serif text-sm text-slate-700 border-b border-[#C9BEA4] pb-0.5 truncate">
                    {club?.short_name || club?.name}
                  </p>
                  <p className="mt-1 font-bold uppercase tracking-wider">ลงชื่อสโมสร</p>
                </div>
              </div>
            </div>

            {/* Agent Whisper Box */}
            {!isLocked && (
              <div className="rounded-xl bg-white border border-slate-200/90 px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] text-slate-600 shadow-xs">
                {aggressionInfo.level === 'RISKY' ? (
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                ) : null}
                <p className="leading-relaxed">{aggressionInfo.tip}</p>
              </div>
            )}
          </div>
        </div>

        {/* ==================== 3. ACTION FOOTER ==================== */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {negResult?.walkedAway ? 'ออกจากห้องประชุม' : 'ลุกออกจากโต๊ะ (ยกเลิก)'}
          </button>

          {!negResult?.walkedAway && (
            <div className="flex flex-wrap items-center gap-2.5">
              {!negResult?.accepted && (
                <button
                  type="button"
                  onClick={onSubmitCounter}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
                >
                  
                  ยื่นข้อเสนอต่อรอง (รอบ {roundNumber}/3)
                </button>
              )}

              <button
                type="button"
                onClick={onAcceptDeal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
              >
                {negResult?.accepted ? (
                  <>
                    
                    ลงนามเซ็นสัญญาที่ตกลงแล้ว
                  </>
                ) : (
                  <>
                    
                    ตกลงเซ็นตามข้อเสนอสโมสร ({formatCurrency(activeOffer.gross_wage, sym)}/ว.)
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
