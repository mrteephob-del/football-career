import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Coins,
  Eye,
  FileSignature,
  Handshake,
  Lock,
  Percent,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import { getClubById, getCountryById, getLeagueById, SQUAD_ROLE_LABELS } from '../data/mockDatabase';
import { calculateMarketValue, calculateOVR, formatCurrency } from '../engine/playerEngine';
import {
  SQUAD_STATUS_META,
  calculateNetWeeklyIncome,
  createInitialContract,
  evaluateCounterOffer,
  generateContractOffer,
} from '../engine/contractEngine';
import {
  AGENTS,
  canHireAgent,
  evaluateScoutInterest,
  generateTransferAndLoanOffers,
  getAgentById,
  getTransferWindowInfo,
} from '../engine/transferEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';

const NEGOTIATION_STATUS_OPTIONS = ['ROTATION', 'STARTER', 'KEY_PLAYER'];

export default function CareerMarketHub() {
  const {
    state,
    currentClub,
    currentCountry,
    currencySymbol,
    selectAgent,
    signContractDeal,
    acceptTransferOffer,
    acceptLoanOffer,
    toggleTransferList,
    openClubProfile,
  } = useGame();

  const { player, week = 1, season = 1 } = state;

  const [feedback, setFeedback] = useState(null);
  const [negotiationOpen, setNegotiationOpen] = useState(false);
  const [activeOffer, setActiveOffer] = useState(null);
  const [demand, setDemand] = useState(null);
  const [negResult, setNegResult] = useState(null);
  const [walkedAwayThisSession, setWalkedAwayThisSession] = useState(false);

  const league = useMemo(
    () => (currentClub?.league_id ? getLeagueById(currentClub.league_id) : null),
    [currentClub?.league_id]
  );

  const country = useMemo(
    () => currentCountry || getCountryById(league?.country_id || player?.nationality_id || 'THA'),
    [currentCountry, league?.country_id, player?.nationality_id]
  );
  const sym = currencySymbol || country.currency_symbol || '£';

  const currentAgent = useMemo(() => getAgentById(player?.agent_id), [player?.agent_id]);

  const activeContract = useMemo(() => {
    if (!player) return null;
    return player.contract || createInitialContract(currentClub, player.squad_role);
  }, [player, currentClub]);

  const incomeBreakdown = useMemo(() => {
    if (!player) return null;
    return calculateNetWeeklyIncome(
      { ...player, contract: activeContract },
      currentClub,
      country,
      currentAgent
    );
  }, [player, activeContract, currentClub, country, currentAgent]);

  const windowInfo = useMemo(() => getTransferWindowInfo(week), [week]);

  const scoutInterest = useMemo(
    () => (player && currentClub ? evaluateScoutInterest(player, currentClub) : []),
    [player, currentClub]
  );

  const fallbackOffers = useMemo(() => {
    if (!player || !currentClub) return { transferOffers: [], loanOffers: [] };
    return generateTransferAndLoanOffers(player, currentClub, week);
  }, [player, currentClub, week]);

  const transferOffers = Array.isArray(state.transferOffers)
    ? state.transferOffers
    : fallbackOffers.transferOffers;
  const loanOffers = Array.isArray(state.loanOffers)
    ? state.loanOffers
    : fallbackOffers.loanOffers;

  if (!player) return null;

  const ovr = calculateOVR(player.attributes, player.position);
  const marketValue = calculateMarketValue(player);
  const parentClub = player.loan_from_club_id ? getClubById(player.loan_from_club_id) : null;
  const statusMeta = SQUAD_STATUS_META[activeContract?.squad_status] || SQUAD_STATUS_META.YOUTH;

  const alreadyRenewedThisSeason = activeContract?.renewed_season === season;

  const canNegotiateRenewal =
    Boolean(currentClub) &&
    !player.loan_from_club_id &&
    !walkedAwayThisSession &&
    !alreadyRenewedThisSeason &&
    ((activeContract?.years_left ?? 1) <= 1 || player.coach_trust >= 58 || player.squad_role === 'FIRST_TEAM');

  const showToast = (type, text) => {
    setFeedback({ type, text });
  };

  const handleOpenRenewal = () => {
    if (!currentClub || !canNegotiateRenewal) return;
    const offer = generateContractOffer(player, currentClub, true);
    setActiveOffer(offer);
    setDemand({
      gross_wage: offer.gross_wage,
      signing_bonus: offer.signing_bonus,
      goal_bonus: offer.goal_bonus,
      release_clause: offer.release_clause,
      squad_status: offer.squad_status,
      years_left: offer.years_left,
    });
    setNegResult(null);
    setNegotiationOpen(true);
  };

  const handleSubmitCounter = () => {
    if (!activeOffer || !demand || !currentClub) return;
    const res = evaluateCounterOffer(activeOffer, demand, player, currentClub);
    setNegResult(res);
    setActiveOffer(res.counterOffer);
    setDemand({
      gross_wage: res.counterOffer.gross_wage,
      signing_bonus: res.counterOffer.signing_bonus,
      goal_bonus: res.counterOffer.goal_bonus,
      release_clause: res.counterOffer.release_clause,
      squad_status: res.counterOffer.squad_status,
      years_left: res.counterOffer.years_left,
    });
    if (res.walkedAway) {
      setWalkedAwayThisSession(true);
    }
  };

  const handleAcceptNegotiatedDeal = () => {
    if (!activeOffer || alreadyRenewedThisSeason) return;
    const finalContract = {
      club_id: currentClub?.id ?? activeOffer.club_id,
      gross_wage: activeOffer.gross_wage,
      signing_bonus: activeOffer.signing_bonus,
      goal_bonus: activeOffer.goal_bonus,
      release_clause: activeOffer.release_clause,
      squad_status: activeOffer.squad_status,
      years_left: activeOffer.years_left,
      is_pro: player.squad_role === 'FIRST_TEAM' || league?.type === 'SENIOR',
      renewed_season: season,
    };
    signContractDeal?.(finalContract);
    setNegotiationOpen(false);
    setNegResult(null);
    showToast(
      'SUCCESS',
      `เซ็นสัญญาใหม่สำเร็จ! ค่าเหนื่อย ${formatCurrency(finalContract.gross_wage, sym)}/สัปดาห์ (${finalContract.years_left} ปี)`
    );
  };

  const handleSelectAgent = (agent) => {
    if (agent.id === currentAgent.id) return;
    const check = canHireAgent(agent, player);
    if (!check.eligible) {
      showToast('WARNING', check.reason);
      return;
    }
    selectAgent?.(agent.id);
    showToast('SUCCESS', `เปลี่ยนเอเย่นต์เป็น "${agent.name}" เรียบร้อยแล้ว`);
  };

  const handleToggleTransferList = () => {
    toggleTransferList?.();
    showToast(
      player.transfer_listed ? 'INFO' : 'WARNING',
      player.transfer_listed
        ? 'ถอนชื่อออกจากบัญชีย้ายทีมแล้ว'
        : 'ยื่นคำร้องขอย้ายทีมแล้ว — แมวมองคู่แข่งจะให้ความสนใจมากขึ้น แต่อาจกระทบความเชื่อใจโค้ช'
    );
  };

  const handleAcceptTransfer = (offer) => {
    acceptTransferOffer?.(offer);
    showToast('SUCCESS', `ตอบรับข้อเสนอย้ายร่วมทัพ ${offer.club.name} เรียบร้อยแล้ว!`);
  };

  const handleAcceptLoan = (offer) => {
    acceptLoanOffer?.(offer);
    showToast('SUCCESS', `ตอบรับสัญญายืมตัวสู่ ${offer.club.name} เพื่อเก็บประสบการณ์ชุดใหญ่!`);
  };

  const previewNetDemand = demand
    ? calculateNetWeeklyIncome(
        { ...player, contract: { ...activeContract, gross_wage: demand.gross_wage } },
        currentClub,
        country,
        currentAgent
      )
    : null;

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Briefcase className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900">
                  สัญญาอาชีพ เอเย่นต์ & ตลาดซื้อขาย
                </h2>
                <OvrBadge ovr={ovr} size="sm" />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                จัดการสัญญาค่าเหนื่อยหลังหักภาษี เครือข่ายเอเย่นต์ และข้อเสนอย้ายทีม/ยืมตัวในประเทศ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                มูลค่าตลาดปัจจุบัน
              </p>
              <p className="font-stat font-extrabold text-lg text-emerald-900">
                {formatCurrency(marketValue, country.currency_symbol)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                เงินสะสมส่วนตัว
              </p>
              <p className="font-stat font-extrabold text-lg text-slate-900">
                {formatCurrency(player.money, country.currency_symbol)}
              </p>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs font-semibold border ${
              feedback.type === 'SUCCESS'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : feedback.type === 'WARNING'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'SUCCESS' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-700"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* SECTION A: Current Contract & Net Wage Tax Breakdown */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSignature className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-extrabold text-slate-900">
              สัญญาปัจจุบัน & สรุปรายได้สุทธิ (Net Wage Breakdown)
            </h3>
          </div>

          <button
            type="button"
            disabled={!canNegotiateRenewal}
            onClick={handleOpenRenewal}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              canNegotiateRenewal
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Handshake className="w-4 h-4" />
            {walkedAwayThisSession
              ? 'บอร์ดปิดโต๊ะเจรจารอบนี้แล้ว'
              : alreadyRenewedThisSeason
                ? 'ต่อสัญญาในฤดูกาลนี้แล้ว'
                : player.loan_from_club_id
                  ? 'อยู่ระหว่างสัญญายืมตัว'
                  : 'เจรจาต่อสัญญาใหม่'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Club & Contract Terms */}
          <div className="lg:col-span-7 rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => currentClub && openClubProfile(currentClub.id)}
                disabled={!currentClub}
                className="flex items-center gap-3 text-left group cursor-pointer disabled:cursor-default"
              >
                <ClubBadge club={currentClub} size="md" />
                <div>
                  <p className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {currentClub?.name || 'ไร้สังกัด (Free Agent)'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {SQUAD_ROLE_LABELS[player.squad_role]} • บทบาท:{' '}
                    <span className="font-semibold text-slate-700">{statusMeta.label}</span>
                  </p>
                </div>
              </button>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-stat font-bold">
                <CalendarClock className="w-3.5 h-3.5 text-emerald-400" />
                เหลือ {activeContract?.years_left ?? 1} ปี
              </span>
            </div>

            {parentClub && (
              <div className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-900">
                <RefreshCw className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>
                  กำลังเล่นแบบยืมตัว — ต้นสังกัดที่แท้จริง:{' '}
                  <strong className="font-bold">{parentClub.name}</strong>
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                <p className="text-[11px] text-slate-400 font-semibold">โบนัสประตู / คลีนชีต</p>
                <p className="font-stat font-extrabold text-base text-slate-900 mt-0.5">
                  {activeContract?.goal_bonus
                    ? formatCurrency(activeContract.goal_bonus, country.currency_symbol)
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                <p className="text-[11px] text-slate-400 font-semibold">ค่าฉีกสัญญา (Release Clause)</p>
                <p className="font-stat font-extrabold text-base text-slate-900 mt-0.5">
                  {activeContract?.release_clause
                    ? formatCurrency(activeContract.release_clause, country.currency_symbol)
                    : 'ไม่มีเงื่อนไข'}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl bg-white border border-slate-200/70 p-3">
                <p className="text-[11px] text-slate-400 font-semibold">ฐานภาษีประเทศ ({country.id})</p>
                <p className="font-stat font-extrabold text-base text-slate-900 mt-0.5">
                  {Math.round((country.tax_rate ?? 0.15) * 100)}%
                </p>
              </div>
            </div>
          </div>

          {/* Right: Weekly Net Income Breakdown */}
          {incomeBreakdown && (
            <div className="lg:col-span-5 rounded-2xl bg-slate-900 text-white p-4 sm:p-5 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  รายรับประจำสัปดาห์ (Weekly Payslip)
                </span>
                <Coins className="w-4 h-4 text-emerald-400" />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">ค่าเหนื่อยรวม (Gross Wage)</span>
                  <span className="font-stat font-bold text-white">
                    {formatCurrency(incomeBreakdown.grossWage, incomeBreakdown.currencySymbol)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-rose-300">
                  <span>
                    ภาษีรายได้ {incomeBreakdown.countryName} ({Math.round(incomeBreakdown.taxRate * 100)}%)
                  </span>
                  <span className="font-stat font-semibold">
                    -{formatCurrency(incomeBreakdown.taxAmount, incomeBreakdown.currencySymbol)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-amber-300">
                  <span>
                    ค่าคอมฯ เอเย่นต์ ({Math.round(incomeBreakdown.agentRate * 100)}%)
                  </span>
                  <span className="font-stat font-semibold">
                    -{formatCurrency(incomeBreakdown.agentFee, incomeBreakdown.currencySymbol)}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-700/80 flex items-baseline justify-between">
                <span className="text-xs font-bold text-emerald-400">รับสุทธิเข้ากระเป๋า / สัปดาห์</span>
                <span className="font-stat font-extrabold text-2xl text-emerald-400">
                  {formatCurrency(incomeBreakdown.netWage, incomeBreakdown.currencySymbol)}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION B: 3-Tier Agent Network */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-extrabold text-slate-900">
              เครือข่ายเอเย่นต์ส่วนตัว (Agent Network)
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            เอเย่นต์ระดับสูงช่วยเพิ่มอำนาจต่อรองค่าเหนื่อยและเร่งความสนใจจากแมวมอง
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AGENTS.map((agent) => {
            const isCurrent = currentAgent.id === agent.id;
            const check = canHireAgent(agent, player);

            return (
              <div
                key={agent.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-all ${
                  isCurrent
                    ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/30'
                    : 'border-slate-200/80 bg-[#FAF9F6] hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-900 text-white">
                        Tier {agent.tier}
                      </span>
                      <h4 className="text-sm font-extrabold text-slate-900 mt-1.5">{agent.name}</h4>
                      <p className="text-[11px] text-slate-500">{agent.english_name}</p>
                    </div>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        ใช้อยู่
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{agent.description}</p>

                  {/* Metrics */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-white border border-slate-200/70 p-2.5">
                      <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                        <Percent className="w-3 h-3" />
                        คอมมิชชัน
                      </span>
                      <p className="font-stat font-extrabold text-slate-900 mt-0.5">
                        {Math.round(agent.commission_rate * 100)}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200/70 p-2.5">
                      <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        เครือข่าย
                      </span>
                      <p className="font-stat font-extrabold text-emerald-700 mt-0.5">
                        {agent.network_rating}/100
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-1 text-[11px] text-slate-600">
                    {agent.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">ค่าธรรมเนียมแรกเข้า</span>
                    <span className="font-stat font-bold text-slate-900">
                      {check.effectiveFee > 0
                        ? formatCurrency(check.effectiveFee, country.currency_symbol)
                        : 'ฟรี'}
                    </span>
                  </div>

                  {isCurrent ? (
                    <div className="w-full py-2 text-center rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                      เอเย่นต์ประจำตัวปัจจุบัน
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!check.eligible}
                      onClick={() => handleSelectAgent(agent)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        check.eligible
                          ? 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                          : 'bg-slate-200/70 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {!check.eligible && <Lock className="w-3.5 h-3.5" />}
                      {check.eligible ? 'เซ็นสัญญาจ้างเอเย่นต์' : check.reason}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION C: Domestic Transfer & Loan Market */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                ตลาดซื้อขาย & การยืมตัวในประเทศ (Transfer & Loan Market)
              </h3>
              <p className="text-xs text-slate-500">
                หน้าต่างซื้อขายเปิดช่วงพรีซีซัน (W1–W3) และกลางฤดูกาล (W15–W17)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                windowInfo.isOpen
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              {windowInfo.label} (สัปดาห์ที่ {week})
            </span>

            {currentClub && !player.loan_from_club_id && (
              <button
                type="button"
                onClick={handleToggleTransferList}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  player.transfer_listed
                    ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {player.transfer_listed ? 'อยู่ในบัญชีย้ายทีม (กดเพื่อยกเลิก)' : 'ยื่นคำร้องขอย้ายทีม'}
              </button>
            )}
          </div>
        </div>

        {/* Scout Interest Strip */}
        <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-600" />
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                สโมสรที่ส่งแมวมองติดตามฟอร์ม ({scoutInterest.length})
              </h4>
            </div>
            <span className="text-[11px] text-slate-400">
              คะแนนความสนใจ ≥ 60 มีโอกาสยื่นข้อเสนอเมื่อตลาดเปิด
            </span>
          </div>

          {scoutInterest.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              ยังไม่มีสโมสรคู่แข่งจับตามองเป็นพิเศษ — ทำเรตติ้งเฉลี่ย ≥ 7.0, พัฒนา OVR หรืออัปเกรดเอเย่นต์เพื่อดึงดูดแมวมอง
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {scoutInterest.map((item) => (
                <button
                  key={item.club_id}
                  type="button"
                  onClick={() => openClubProfile(item.club_id)}
                  title={`ดูโปรไฟล์ ${item.club.name}`}
                  className="bg-white rounded-xl border border-slate-200/70 hover:border-emerald-400 p-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubBadge club={item.club} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {item.targetCountry?.flag || ''} {item.club.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.targetLeague ? `Tier ${item.targetLeague.tier || 1}` : ''} • Rep {item.club.reputation} •{' '}
                        {item.scope === 'CROSS_REGION'
                          ? '🌍 ข้ามทวีป'
                          : item.scope === 'INTERNATIONAL'
                            ? '✈️ ต่างประเทศ'
                            : item.scope === 'CROSS_DIVISION'
                              ? '🔀 ข้ามดิวิชัน'
                              : item.interestLabel}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-stat font-extrabold text-sm ${
                        item.interestScore >= 75
                          ? 'text-emerald-600'
                          : item.interestScore >= 60
                            ? 'text-amber-600'
                            : 'text-slate-600'
                      }`}
                    >
                      {item.interestScore}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Offers (Transfer + Loan) */}
        {!windowInfo.isOpen ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-1.5">
            <p className="text-sm font-bold text-slate-700">ตลาดซื้อขายปิดทำการในสัปดาห์นี้</p>
            <p className="text-xs text-slate-500">
              ข้อเสนอย้ายทีมและยืมตัวอย่างเป็นทางการจะเปิดอีกครั้งในสัปดาห์ที่ {windowInfo.nextWindowWeek}
              {' '}— ใช้ช่วงเวลานี้สร้างฟอร์มและอัปเกรดเอเย่นต์รอไว้ได้เลย
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Permanent Transfer Offers */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  ข้อเสนอซื้อขาด ({transferOffers.length})
                </h4>
              </div>

              {transferOffers.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-5 text-xs text-slate-500">
                  ยังไม่มีข้อเสนอซื้อขาดเข้ามาในตลาดรอบนี้ ลองกด "ยื่นคำร้องขอย้ายทีม" หรืออัปเกรดเอเย่นต์เพื่อกระตุ้นดีล
                </div>
              ) : (
                transferOffers.map((offer) => {
                  const offeredNet = calculateNetWeeklyIncome(
                    { ...player, contract: offer.contract },
                    offer.club,
                    country,
                    currentAgent
                  );
                  const offerStatusMeta =
                    SQUAD_STATUS_META[offer.contract?.squad_status] || SQUAD_STATUS_META.ROTATION;

                  return (
                    <div
                      key={offer.id}
                      className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openClubProfile(offer.club.id)}
                            title={`ดูโปรไฟล์ ${offer.club.name}`}
                            className="shrink-0 hover:scale-105 transition-transform cursor-pointer"
                          >
                            <ClubBadge club={offer.club} size="md" />
                          </button>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openClubProfile(offer.club.id)}
                                className="text-sm font-extrabold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                              >
                                {offer.targetCountry?.flag || ''} {offer.club.name}
                              </button>
                              {offer.targetLeague && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                  {offer.targetLeague.short_name} • Tier {offer.targetLeague.tier || 1}
                                </span>
                              )}
                              {(offer.scope === 'CROSS_REGION' || offer.scope === 'INTERNATIONAL') && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                                  🌍 {offer.targetCountry?.confederation_id || 'INTL'}
                                </span>
                              )}
                              {offer.isFavoriteClub && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                                  ❤️ สโมสรในฝัน
                                </span>
                              )}
                              {offer.isReleaseClauseTriggered && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                  ฉีกสัญญา!
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {SQUAD_ROLE_LABELS[offer.targetSquadRole]} • บทบาท {offerStatusMeta.label}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] text-slate-400 font-semibold">ค่าตัวที่ยื่น</p>
                          <p className="font-stat font-extrabold text-sm text-slate-900">
                            {formatCurrency(offer.transferFee, country.currency_symbol)}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600">{offer.pitchSummary}</p>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-xl bg-white border border-slate-200/70 p-2.5">
                          <p className="text-[10px] text-slate-400">ค่าเหนื่อยสุทธิ/wk</p>
                          <p className="font-stat font-extrabold text-emerald-700">
                            {formatCurrency(offeredNet.netWage, country.currency_symbol)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white border border-slate-200/70 p-2.5">
                          <p className="text-[10px] text-slate-400">โบนัสเซ็นสัญญา</p>
                          <p className="font-stat font-bold text-slate-900">
                            {formatCurrency(offer.contract?.signing_bonus || 0, country.currency_symbol)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white border border-slate-200/70 p-2.5">
                          <p className="text-[10px] text-slate-400">ระยะเวลา</p>
                          <p className="font-stat font-bold text-slate-900">
                            {offer.contract?.years_left ?? 2} ปี
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-400">
                          หมดเขตสัปดาห์ที่ {offer.expiresWeek}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAcceptTransfer(offer)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          เซ็นสัญญาย้ายทีม
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Loan Offers */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-sky-600" />
                  ข้อเสนอยืมตัวเก็บประสบการณ์ ({loanOffers.length})
                </h4>
              </div>

              {loanOffers.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-5 text-xs text-slate-500">
                  ไม่มีข้อเสนอยืมตัวในขณะนี้ (ระบบยืมตัวเหมาะสำหรับดาวรุ่งอายุ ≤ 22 ปีในสโมสรใหญ่ที่ต้องการโอกาสลงตัวจริงสม่ำเสมอ)
                </div>
              ) : (
                loanOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="rounded-2xl border border-sky-200/80 bg-sky-50/40 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openClubProfile(offer.club.id)}
                          title={`ดูโปรไฟล์ ${offer.club.name}`}
                          className="shrink-0 hover:scale-105 transition-transform cursor-pointer"
                        >
                          <ClubBadge club={offer.club} size="md" />
                        </button>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openClubProfile(offer.club.id)}
                              className="text-sm font-extrabold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                            >
                              {offer.club.name}
                            </button>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                              ยืมตัว (Loan)
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            {offer.durationLabel} • การันตีบทบาทตัวจริง
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] text-slate-400 font-semibold">ค่าเหนื่อยรวม/wk</p>
                        <p className="font-stat font-extrabold text-sm text-slate-900">
                          {formatCurrency(offer.wageContribution, country.currency_symbol)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600">{offer.pitchSummary}</p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">
                        จบฤดูกาลกลับสู่ต้นสังกัดหลักอัตโนมัติ
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAcceptLoan(offer)}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        ตอบรับยืมตัว
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* INTERACTIVE 3-ROUND CONTRACT NEGOTIATION MODAL */}
      {negotiationOpen && activeOffer && demand && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ClubBadge club={currentClub} size="sm" />
                <div>
                  <h3 className="text-sm font-extrabold">โต๊ะเจรจาสัญญาใหม่ — {currentClub?.name}</h3>
                  <p className="text-[11px] text-slate-300">
                    เอเย่นต์: {currentAgent.name} (โบนัสต่อรอง +{Math.round(currentAgent.negotiation_bonus * 100)}%)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNegotiationOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Patience Meter */}
              <div className="flex items-center justify-between rounded-xl bg-[#FAF9F6] border border-slate-200/80 px-4 py-2.5">
                <span className="text-xs font-bold text-slate-700">ความอดทนของบอร์ดบริหาร</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 w-7 rounded-full transition-colors ${
                        idx <= (activeOffer.patience ?? 0)
                          ? activeOffer.patience === 1
                            ? 'bg-rose-500'
                            : 'bg-emerald-500'
                          : 'bg-slate-200'
                      }`}
                    />
                  ))}
                  <span className="ml-1 font-stat font-bold text-xs text-slate-700">
                    {activeOffer.patience ?? 0}/3
                  </span>
                </div>
              </div>

              {/* Board Response Message */}
              {negResult && (
                <div
                  className={`rounded-xl p-3 text-xs font-semibold border ${
                    negResult.accepted
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : negResult.walkedAway
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  {negResult.message}
                </div>
              )}

              {/* Negotiation Controls */}
              <div className="space-y-3.5">
                {/* Gross Wage */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">ค่าเหนื่อยรวม / สัปดาห์</span>
                    <div className="text-right">
                      <span className="font-stat font-extrabold text-slate-900">
                        {formatCurrency(demand.gross_wage, country.currency_symbol)}
                      </span>
                      {previewNetDemand && (
                        <span className="ml-2 text-[11px] font-semibold text-emerald-700">
                          (สุทธิ {formatCurrency(previewNetDemand.netWage, country.currency_symbol)})
                        </span>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={Math.max(100, Math.round(activeOffer.gross_wage * 0.85))}
                    max={Math.round(activeOffer.gross_wage * 1.45)}
                    step={activeOffer.gross_wage < 2000 ? 25 : 100}
                    disabled={negResult?.walkedAway || negResult?.accepted}
                    value={demand.gross_wage}
                    onChange={(e) =>
                      setDemand((prev) => ({ ...prev, gross_wage: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>

                {/* Signing Bonus */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">โบนัสเซ็นสัญญา (Signing Bonus)</span>
                    <span className="font-stat font-extrabold text-slate-900">
                      {formatCurrency(demand.signing_bonus, sym)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1000, Math.round(activeOffer.signing_bonus * 1.6))}
                    step={activeOffer.signing_bonus < 5000 ? 100 : 500}
                    disabled={negResult?.walkedAway || negResult?.accepted}
                    value={demand.signing_bonus}
                    onChange={(e) =>
                      setDemand((prev) => ({ ...prev, signing_bonus: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>

                {/* Goal / Clean Sheet Bonus */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">โบนัสต่อประตู / คลีนชีต</span>
                    <span className="font-stat font-extrabold text-slate-900">
                      {formatCurrency(demand.goal_bonus, sym)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(200, Math.round(activeOffer.goal_bonus * 1.6))}
                    step={activeOffer.goal_bonus < 500 ? 25 : 100}
                    disabled={negResult?.walkedAway || negResult?.accepted}
                    value={demand.goal_bonus}
                    onChange={(e) =>
                      setDemand((prev) => ({ ...prev, goal_bonus: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>

                {/* Release Clause */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">
                      ค่าฉีกสัญญา <span className="font-normal text-slate-400">(ตั้งต่ำ = ย้ายออกง่ายขึ้น)</span>
                    </span>
                    <span className="font-stat font-extrabold text-slate-900">
                      {formatCurrency(demand.release_clause, sym)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={Math.max(2500, Math.round(activeOffer.release_clause * 0.6))}
                    max={Math.round(activeOffer.release_clause * 1.5)}
                    step={activeOffer.release_clause < 50000 ? 1000 : 25000}
                    disabled={negResult?.walkedAway || negResult?.accepted}
                    value={demand.release_clause}
                    onChange={(e) =>
                      setDemand((prev) => ({ ...prev, release_clause: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>

                {/* Squad Status & Years */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">บทบาทในทีม</label>
                    <select
                      disabled={negResult?.walkedAway || negResult?.accepted}
                      value={demand.squad_status}
                      onChange={(e) =>
                        setDemand((prev) => ({ ...prev, squad_status: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-slate-800"
                    >
                      {NEGOTIATION_STATUS_OPTIONS.map((key) => (
                        <option key={key} value={key}>
                          {SQUAD_STATUS_META[key].label} ({SQUAD_STATUS_META[key].english})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ระยะเวลาสัญญา</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          disabled={negResult?.walkedAway || negResult?.accepted}
                          onClick={() => setDemand((prev) => ({ ...prev, years_left: yr }))}
                          className={`py-2 rounded-xl text-xs font-stat font-bold border transition-colors ${
                            demand.years_left === yr
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-[#FAF9F6] border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {yr} ปี
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-4 bg-[#FAF9F6] border-t border-slate-200/80 flex flex-wrap items-center justify-end gap-2.5">
              {negResult?.walkedAway ? (
                <button
                  type="button"
                  onClick={() => setNegotiationOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setNegotiationOpen(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  {!negResult?.accepted && (
                    <button
                      type="button"
                      onClick={handleSubmitCounter}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      ยื่นข้อเสนอต่อรอง
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAcceptNegotiatedDeal}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {negResult?.accepted ? 'เซ็นสัญญาที่ตกลงแล้ว' : 'ยอมรับข้อเสนอปัจจุบันของสโมสร'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
