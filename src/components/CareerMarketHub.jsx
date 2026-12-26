import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  Coins,
  Eye,
  Flame,
  Globe,
  Newspaper,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { getClubById, getCountryById, getLeagueById } from '../data/mockDatabase';
import { calculateMarketValue, calculateOVR, formatCurrency } from '../engine/playerEngine';
import { SQUAD_STATUS_META } from '../engine/contractEngine';
import {
  evaluateScoutInterest,
  generateTransferAndLoanOffers,
  getAgentById,
  getTransferWindowInfo,
} from '../engine/transferEngine';
import { generateWorldTransferFeed } from '../engine/worldTransferFeed';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';
import GameIcon3D from './ui/GameIcon3D';

const DEAL_BADGE_STYLE = {
  PERMANENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  RELEASE_CLAUSE: 'bg-rose-50 text-rose-700 border-rose-200',
  LOAN: 'bg-sky-50 text-sky-700 border-sky-200',
  FREE: 'bg-violet-50 text-violet-700 border-violet-200',
  RUMOR: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function CareerMarketHub() {
  const {
    state,
    currentClub,
    currentCountry,
    currencySymbol,
    setActiveTab,
    acceptTransferOffer,
    acceptLoanOffer,
    toggleTransferList,
    openClubProfile,
  } = useGame();

  const { player, week = 1, season = 1, leagueId } = state;

  const [marketTab, setMarketTab] = useState('WORLD_FEED'); // 'WORLD_FEED' | 'MY_OFFERS' | 'SCOUTS'
  const [dealFilter, setDealFilter] = useState('ALL'); // 'ALL' | 'DONE' | 'LOAN' | 'RUMOR' | 'DOMESTIC'
  const [feedback, setFeedback] = useState(null);

  const league = useMemo(
    () => (currentClub?.league_id ? getLeagueById(currentClub.league_id) : getLeagueById(leagueId)),
    [currentClub?.league_id, leagueId]
  );

  const country = useMemo(
    () => currentCountry || getCountryById(league?.country_id || player?.nationality_id || 'THA'),
    [currentCountry, league?.country_id, player?.nationality_id]
  );
  const sym = currencySymbol || country.currency_symbol || '£';

  const currentAgent = useMemo(() => getAgentById(player?.agent_id), [player?.agent_id]);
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

  const worldFeed = useMemo(
    () =>
      generateWorldTransferFeed({
        season,
        week,
        currentLeagueId: league?.id || leagueId,
        countryId: country?.id || 'ENG',
      }),
    [season, week, league?.id, leagueId, country?.id]
  );

  const filteredDeals = useMemo(() => {
    return worldFeed.deals.filter((d) => {
      if (dealFilter === 'DONE') return d.dealType !== 'RUMOR' && d.dealType !== 'LOAN';
      if (dealFilter === 'LOAN') return d.dealType === 'LOAN';
      if (dealFilter === 'RUMOR') return d.dealType === 'RUMOR';
      if (dealFilter === 'DOMESTIC') return d.isDomestic;
      return true;
    });
  }, [worldFeed.deals, dealFilter]);

  if (!player) return null;

  const ovr = calculateOVR(player.attributes, player.position);
  const marketValue = calculateMarketValue(player);
  const totalMyOffers = transferOffers.length + loanOffers.length;
  const parentClub = player.loan_from_club_id ? getClubById(player.loan_from_club_id) : null;

  const showToast = (type, text) => {
    setFeedback({ type, text });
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
    showToast(
      'SUCCESS',
      `ตอบรับสัญญายืมตัวสู่ ${offer.club.name} 1 ฤดูกาล เพื่อเก็บประสบการณ์ลงสนาม!`
    );
  };

  return (
    <div className="space-y-3">
      {/* ==================== 1. COMPACT TRANSFER MARKET HERO HEADER ==================== */}
      <section className="pitch-hero rounded-2xl text-white px-4 py-3 shadow-md border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
              ตลาดซื้อขายนักเตะ
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                windowInfo.isOpen
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/10 border-white/15 text-slate-300'
              }`}
            >
              
              {windowInfo.isOpen ? `ตลาดเปิด: ${windowInfo.label}` : 'ตลาดปิด'}
            </span>
            {parentClub && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200">
                ยืมตัวจาก {parentClub.name}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="rounded-xl bg-white/[0.08] border border-white/15 px-3 py-1.5 flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-emerald-300">ค่าตัวคุณ</span>
              <span className="font-stat font-extrabold text-sm text-white">
                {formatCurrency(marketValue, sym)}
              </span>
            </div>

            {!player.loan_from_club_id && (
              <button
                type="button"
                onClick={handleToggleTransferList}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                  player.transfer_listed
                    ? 'bg-rose-500/25 border-rose-400/50 text-rose-100 hover:bg-rose-500/35'
                    : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                }`}
              >
                
                <span>{player.transfer_listed ? 'ถอนชื่อขอย้ายทีม' : 'ขอย้ายทีม'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('PROFILE')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors cursor-pointer"
            >
              <span>สัญญา & เอเย่นต์</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`rounded-xl px-3.5 py-2 text-xs font-bold border flex items-center justify-between gap-2 ${
            feedback.type === 'SUCCESS'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'WARNING'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-sky-50 border-sky-200 text-sky-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'SUCCESS' ? null : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
          >
            ปิด
          </button>
        </div>
      )}

      {/* ==================== 2. COMPACT MARKET SUB-NAVIGATION ==================== */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-200/75 border border-slate-300/60">
        {[
          {
            id: 'WORLD_FEED',
            label: 'ดีลย้ายทีมทั่วโลก',
            icon: Globe,
            icon3d: 'national',
            badge: `${worldFeed.doneCount}`,
          },
          {
            id: 'MY_OFFERS',
            label: 'ข้อเสนอถึงคุณ',
            icon: ArrowRightLeft,
            icon3d: 'market',
            badge: totalMyOffers > 0 ? `${totalMyOffers}` : null,
          },
          {
            id: 'SCOUTS',
            label: 'แมวมองจับตา',
            icon: Eye,
            icon3d: 'scout',
            badge: scoutInterest.length > 0 ? `${scoutInterest.length}` : null,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = marketTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMarketTab(tab.id)}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border-b-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white border-emerald-700 shadow-xs'
                  : 'bg-white/85 text-slate-700 border-transparent hover:bg-white'
              }`}
            >
              <GameIcon3D name={tab.icon3d} size={18} fallback={Icon} />
              <span className="truncate">{tab.label}</span>
              {tab.badge && (
                <span
                  className={`font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: WORLD & DOMESTIC TRANSFER DEALS FEED (1-SCREEN FIT) ==================== */}
      {marketTab === 'WORLD_FEED' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* LEFT (8 cols): Compact Live Club-to-Club Feed with Internal Scroll */}
          <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 shrink-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-2">
                
                ความเคลื่อนไหวตลาดนักเตะ — ใครย้ายไปทีมไหน
              </h3>

              <label className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700">
                
                <span className="text-slate-500 text-[11px]">ตัวกรอง:</span>
                <select
                  value={dealFilter}
                  onChange={(e) => setDealFilter(e.target.value)}
                  className="bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none cursor-pointer pr-1"
                >
                  <option value="ALL">ทั้งหมด</option>
                  <option value="DONE">ปิดดีลแล้ว</option>
                  <option value="LOAN">ยืมตัว</option>
                  <option value="RUMOR">ข่าวลือ</option>
                  <option value="DOMESTIC">ลีกของฉัน</option>
                </select>
              </label>
            </div>

            {filteredDeals.length === 0 ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-6 mt-3 text-center text-xs text-slate-400">
                ยังไม่มีรายการย้ายทีมในหมวดนี้
              </div>
            ) : (
              <div className="mt-2.5 space-y-2 lg:max-h-[calc(100vh-278px)] lg:overflow-y-auto pr-1">
                {filteredDeals.map((deal) => (
                  <div
                    key={deal.id}
                    className="rounded-xl border border-slate-200/80 hover:border-emerald-300 bg-slate-50/50 px-3 py-2.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    {/* Left: Player OVR + Name + Clubs */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <OvrBadge ovr={deal.ovr} size="sm" />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                            {deal.playerName}
                          </span>
                          <span className="font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700">
                            {deal.position}
                          </span>
                          <span className="text-[10.5px] font-semibold text-slate-500">
                            อายุ {deal.age}
                          </span>
                          {deal.isYouthDeal && (
                            <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              เยาวชน
                            </span>
                          )}
                        </div>

                        {/* Inline Club-to-Club Strip */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openClubProfile?.(deal.fromClub.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-emerald-400 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                          >
                            <ClubBadge club={deal.fromClub} size="xs" />
                            <span className="truncate max-w-[120px]">{deal.fromClub.name}</span>
                          </button>

                          <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />

                          <button
                            type="button"
                            onClick={() => openClubProfile?.(deal.toClub.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 hover:border-emerald-400 text-[11px] font-extrabold text-emerald-900 transition-colors cursor-pointer"
                          >
                            <ClubBadge club={deal.toClub} size="xs" />
                            <span className="truncate max-w-[120px]">{deal.toClub.name}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right: Deal Badge + Fee + Meta */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full border ${
                            DEAL_BADGE_STYLE[deal.dealType] || DEAL_BADGE_STYLE.PERMANENT
                          }`}
                        >
                          {deal.dealLabel}
                        </span>
                        <span className="font-stat font-extrabold text-xs sm:text-sm text-emerald-700">
                          {deal.fee > 0 ? formatCurrency(deal.fee, sym) : 'ฟรี'}
                        </span>
                      </div>
                      <span className="font-stat text-[10px] font-semibold text-slate-400">
                        W{deal.week} • สัญญา {deal.contractYears} ปี
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* RIGHT (4 cols): Top 5 Record Deals + Compact Market Pulse */}
          <aside className="lg:col-span-4 flex flex-col gap-3">
            <section className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs space-y-2.5 flex-1">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  
                  Top 5 ดีลค่าตัวแพงสุดซีซันนี้
                </h3>
                <span className="font-stat text-[10px] font-bold text-slate-400">
                  S{season}
                </span>
              </div>

              <div className="space-y-2">
                {worldFeed.topDeals.map((deal, idx) => (
                  <div
                    key={deal.id}
                    className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg font-stat text-xs font-extrabold flex items-center justify-center shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {deal.playerName}{' '}
                          <span className="font-stat text-emerald-700">({deal.ovr})</span>
                        </p>
                        <div className="flex items-center gap-1 text-[10px] text-slate-500 truncate">
                          <span className="truncate">{deal.fromClub.short_name || deal.fromClub.name}</span>
                          <ArrowRight className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span className="font-bold text-slate-700 truncate">
                            {deal.toClub.short_name || deal.toClub.name}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="font-stat text-xs font-extrabold text-emerald-700 shrink-0">
                      {formatCurrency(deal.fee, sym)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Compact Market Volume Strip */}
            <div className="rounded-2xl pitch-hero text-white p-3.5 border border-emerald-500/25 shadow-sm flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  มูลค่าตลาดรวมซีซันนี้
                </p>
                <p className="font-stat font-extrabold text-lg text-white leading-tight mt-0.5">
                  {formatCurrency(worldFeed.totalMarketVolume, sym)}
                </p>
              </div>
              <div className="text-right text-[10.5px] font-bold text-slate-300">
                <p>ปิดดีล {worldFeed.doneCount} รายการ</p>
                <p className="text-amber-300">ข่าวลือ {worldFeed.rumorCount} รายการ</p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== TAB 2: YOUR TRANSFER & LOAN OFFERS ==================== */}
      {marketTab === 'MY_OFFERS' && (
        <section className="space-y-4">
          {!windowInfo.isOpen ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center space-y-2 shadow-2xs">
              
              <p className="text-sm font-extrabold text-slate-800">ตลาดซื้อขายยังไม่เปิดทำการ</p>
              <p className="text-xs text-slate-500">
                หน้าต่างซื้อขายจะเปิดช่วงพรีซีซัน (W1–W3) และกลางฤดูกาล (W15–W17)
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Permanent Transfer Offers */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-2xs">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  
                  ข้อเสนอย้ายทีมถาวร ({transferOffers.length})
                </h4>

                {transferOffers.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-5 text-xs text-slate-500 text-center">
                    ยังไม่มีข้อเสนอซื้อขาดในสัปดาห์นี้ — ทำฟอร์มให้โดดเด่นหรือจ้างเอเย่นต์ระดับสูงขึ้น
                  </div>
                ) : (
                  transferOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className="rounded-xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openClubProfile?.(offer.club.id)}
                          className="flex items-center gap-2.5 text-left hover:opacity-80 cursor-pointer"
                        >
                          <ClubBadge club={offer.club} size="sm" />
                          <div>
                            <p className="font-extrabold text-sm text-slate-900">{offer.club.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {offer.leagueName} •{' '}
                              {SQUAD_STATUS_META[offer.contractOffer?.squad_status]?.label || 'ตัวจริง'}
                            </p>
                          </div>
                        </button>
                        <span className="font-stat text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
                          {formatCurrency(offer.transferFee, sym)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600">{offer.pitchSummary}</p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <span className="font-stat font-bold text-slate-700">
                          ค่าเหนื่อย {formatCurrency(offer.contractOffer?.gross_wage || 0, sym)}/สัปดาห์ •{' '}
                          {offer.contractOffer?.years_left || 2} ปี
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAcceptTransfer(offer)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors cursor-pointer"
                        >
                          ตอบรับย้ายทีม
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Loan Offers */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-2xs">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  
                  ข้อเสนอยืมตัวเก็บประสบการณ์ ({loanOffers.length})
                </h4>

                {loanOffers.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-5 text-xs text-slate-500 text-center">
                    ยังไม่มีข้อเสนอยืมตัวในสัปดาห์นี้
                  </div>
                ) : (
                  loanOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className="rounded-xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openClubProfile?.(offer.club.id)}
                          className="flex items-center gap-2.5 text-left hover:opacity-80 cursor-pointer"
                        >
                          <ClubBadge club={offer.club} size="sm" />
                          <div>
                            <p className="font-extrabold text-sm text-slate-900">{offer.club.name}</p>
                            <p className="text-[11px] text-slate-500">{offer.leagueName} • ยืมตัว 1 ฤดูกาล</p>
                          </div>
                        </button>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700">
                          การันตีลงตัวจริง
                        </span>
                      </div>

                      <p className="text-xs text-slate-600">{offer.pitchSummary}</p>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-500">
                          จบฤดูกาลกลับสู่ต้นสังกัดหลักอัตโนมัติ
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAcceptLoan(offer)}
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors cursor-pointer"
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
      )}

      {/* ==================== TAB 3: SCOUT INTEREST ==================== */}
      {marketTab === 'SCOUTS' && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              
              สโมสรที่ส่งแมวมองมาจับตาดูฟอร์มของคุณ ({scoutInterest.length} ทีม)
            </h3>
            <span className="text-xs font-bold text-slate-500">
              เอเย่นต์ปัจจุบัน: <strong className="text-slate-800">{currentAgent.name}</strong> (เครือข่าย{' '}
              {currentAgent.network_rating}/100)
            </span>
          </div>

          {scoutInterest.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-6 text-center text-xs text-slate-500">
              ยังไม่มีแมวมองจากสโมสรอื่นจับตาเป็นพิเศษ — รักษาเรตติ้งเฉลี่ยและยิงประตูต่อเนื่องเพื่อดึงความสนใจ
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {scoutInterest.map((item) => (
                <button
                  key={item.club.id}
                  type="button"
                  onClick={() => openClubProfile?.(item.club.id)}
                  className="text-left rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200/80 hover:border-emerald-300 p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubBadge club={item.club} size="sm" />
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-slate-900 truncate">{item.club.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.reason}</p>
                    </div>
                  </div>
                  <span className="font-stat text-xs font-extrabold px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 shrink-0">
                    {item.interestScore}%
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
