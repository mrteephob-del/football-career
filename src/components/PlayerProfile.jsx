import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Brain,
  Briefcase,
  CheckCircle2,
  Coins,
  Crown,
  Dumbbell,
  FileSignature,
  Flame,
  Globe,
  Heart,
  HeartPulse,
  History,
  Lock,
  Megaphone,
  Newspaper,
  PiggyBank,
  Scissors,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Trophy,
  User,
  UserCheck,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  ATTRIBUTE_META,
  POSITIONS,
  PREFERRED_FEET,
  SQUAD_ROLE_LABELS,
  getClubById,
  getNationalityById,
} from '../data/mockDatabase';
import { calculateMarketValue, calculateOVR, formatCurrency } from '../engine/playerEngine';
import { calculateMentalDisciplineRisk } from '../engine/matchEngine';
import {
  SQUAD_STATUS_META,
  calculateNetWeeklyIncome,
  createInitialContract,
  evaluateCounterOffer,
  generateContractOffer,
} from '../engine/contractEngine';
import { AGENTS, canHireAgent, getAgentById } from '../engine/transferEngine';
import { ensureTrophies } from '../engine/awardsEngine';
import { ensureInternationalState } from '../engine/worldCupEngine';
import {
  LIFESTYLE_ITEMS,
  calculateNetWorth,
  ensureLifestyleState,
  getLifestyleBonuses,
  getScaledPrice,
} from '../engine/lifestyleEngine';
import { formatFollowerDelta, formatFollowers, getReputationTier } from '../engine/fameEngine';
import { computeDetailedAttributes } from '../engine/detailedAttributes';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge, StatBar } from './ui/StatHelpers';
import GlassTrophyCabinet from './GlassTrophyCabinet';
import ContractNegotiationModal from './ContractNegotiationModal';
import PersonalStaffRoom from './PersonalStaffRoom';
import PlayerAvatar, { getFallbackAvatar } from './ui/PlayerAvatar';
import AvatarCustomizer from './ui/AvatarCustomizer';
import GameIcon3D from './ui/GameIcon3D';

const STAFF_DEPARTMENTS = [
  { id: 'ALL', label: 'ทั้งหมด', icon: Users },
  { id: 'NUTRITION', label: 'โภชนาการ & การกิน', icon: Utensils },
  { id: 'HEALTH', label: 'สุขภาพ & การแพทย์', icon: Stethoscope },
  { id: 'PERFORMANCE', label: 'ฝึกซ้อม & จิตวิทยา', icon: Dumbbell },
  { id: 'PR_ASSET', label: 'ภาพลักษณ์ & สื่อ', icon: Megaphone },
];

const DEPT_META = {
  NUTRITION: { label: 'โภชนาการ & การกิน', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Utensils },
  HEALTH: { label: 'สุขภาพ & การแพทย์', tone: 'bg-sky-50 text-sky-700 border-sky-200', icon: HeartPulse },
  PERFORMANCE: { label: 'ฝึกซ้อม & จิตวิทยา', tone: 'bg-violet-50 text-violet-700 border-violet-200', icon: Brain },
  PR_MEDIA: { label: 'ภาพลักษณ์ & สื่อ', tone: 'bg-amber-50 text-amber-800 border-amber-200', icon: Megaphone },
  ASSET: { label: 'ทรัพย์สินเสริมภาพลักษณ์', tone: 'bg-amber-50 text-amber-800 border-amber-200', icon: Crown },
};

const ATTRIBUTE_GROUPS = [
  { id: 'PHYSICAL', label: 'ร่างกาย (Physical)', keys: ['pace', 'physical'], tone: 'text-amber-600 bg-amber-50 border-amber-200' },
  { id: 'TECHNICAL', label: 'เทคนิค (Technical)', keys: ['shooting', 'passing', 'dribbling', 'defending'], tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { id: 'MENTAL', label: 'จิตใจ (Mental)', keys: ['composure', 'determination'], tone: 'text-violet-700 bg-violet-50 border-violet-200' },
];

export default function PlayerProfile() {
  const {
    state,
    theme,
    currentClub,
    currentLeague,
    currentCountry,
    currencySymbol,
    setActiveTab,
    openClubProfile,
    buyLifestyleItem,
    selectAgent,
    signContractDeal,
    updatePlayerAvatar,
  } = useGame();
  const { player, season = 1 } = state;

  const [trophyRoomOpen, setTrophyRoomOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [draftAvatar, setDraftAvatar] = useState(null);
  const [profileTab, setProfileTab] = useState('OVERVIEW'); // 'OVERVIEW' | 'CONTRACT' | 'AGENT' | 'TEAM'
  const [statsScope, setStatsScope] = useState('CAREER'); // 'SEASON' | 'CAREER'
  const [attrViewMode, setAttrViewMode] = useState('DETAILED'); // 'DETAILED' (24) | 'CORE' (8)
  const [staffDept, setStaffDept] = useState('ALL');
  const [notice, setNotice] = useState(null);

  // Contract negotiation state (moved from CareerMarketHub into Character -> Contract tab)
  const [negotiationOpen, setNegotiationOpen] = useState(false);
  const [activeOffer, setActiveOffer] = useState(null);
  const [demand, setDemand] = useState(null);
  const [negResult, setNegResult] = useState(null);
  const [walkedAwayThisSession, setWalkedAwayThisSession] = useState(false);

  const countryId = currentCountry?.id || 'ENG';
  const ls = useMemo(() => (player ? ensureLifestyleState(player) : { ownedItems: [] }), [player]);
  const bonuses = useMemo(() => (player ? getLifestyleBonuses(player) : null), [player]);
  const detailedAttrs = useMemo(() => (player ? computeDetailedAttributes(player) : null), [player]);

  if (!player) return null;

  const ovr = calculateOVR(player.attributes, player.position);
  const marketValue = calculateMarketValue(player);
  const posMeta = POSITIONS.find((p) => p.id === player.position);
  const footMeta = PREFERRED_FEET.find((f) => f.id === player.preferred_foot);
  const nation = getNationalityById(player.nationality_id);
  const sym = currencySymbol || currentCountry?.currency_symbol || '£';
  const activeContract =
    player.contract || (currentClub ? createInitialContract(currentClub, player.squad_role) : null);
  const contractStatusMeta = SQUAD_STATUS_META[activeContract?.squad_status] || SQUAD_STATUS_META.YOUTH;
  const currentAgent = getAgentById(player.agent_id);
  const parentClub = player.loan_from_club_id ? getClubById(player.loan_from_club_id) : null;
  const incomeBreakdown = calculateNetWeeklyIncome(
    { ...player, contract: activeContract },
    currentClub,
    currentCountry,
    currentAgent
  );
  const alreadyRenewedThisSeason = activeContract?.renewed_season === season;
  const canNegotiateRenewal =
    Boolean(currentClub) &&
    !player.loan_from_club_id &&
    !walkedAwayThisSession &&
    !alreadyRenewedThisSeason &&
    ((activeContract?.years_left ?? 1) <= 1 ||
      (player.coach_trust ?? 50) >= 58 ||
      player.squad_role === 'FIRST_TEAM');

  const handleOpenRenewal = () => {
    if (!currentClub || alreadyRenewedThisSeason) return;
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
      is_pro: player.squad_role === 'FIRST_TEAM' || currentLeague?.type === 'SENIOR',
      renewed_season: season,
    };
    signContractDeal?.(finalContract);
    setNegotiationOpen(false);
    setNegResult(null);
    setNotice({
      type: 'success',
      text: `เซ็นสัญญาใหม่สำเร็จ! ค่าเหนื่อย ${formatCurrency(finalContract.gross_wage, sym)}/สัปดาห์ (${finalContract.years_left} ปี)`,
    });
  };

  const fitness = player.fitness ?? 90;
  const fatigue = player.fatigue ?? 15;
  const morale = player.morale ?? 75;
  const coachTrust = player.coach_trust ?? 50;
  const mediaHype = player.media_hype ?? 15;
  const reputation = player.reputation ?? 12;
  const repTier = getReputationTier(reputation);
  const followers = player.followers ?? 250;
  const socialFeed = Array.isArray(player.social_feed) ? player.social_feed : [];
  const teamChemistry = player.team_chemistry ?? 65;
  const yellowCards = player.season_stats?.yellow_cards ?? 0;
  const redCards = player.season_stats?.red_cards ?? 0;
  const recentHeadlines = Array.isArray(player.recent_headlines) ? player.recent_headlines : [];

  const seasonSt = player.season_stats || {};
  const careerSt = player.career_stats || {};
  const activeStats = statsScope === 'SEASON' ? seasonSt : careerSt;
  const stMatches = activeStats.matches || 0;
  const stStarts = activeStats.starts ?? stMatches;
  const stSubs = activeStats.sub_appearances || 0;
  const stMinutes = activeStats.minutes_played ?? stMatches * 78;
  const stGoals = activeStats.goals || 0;
  const stAssists = activeStats.assists || 0;
  const stCleanSheets = activeStats.clean_sheets || 0;
  const stMotm = activeStats.motm || 0;
  const stYellows = activeStats.yellow_cards || 0;
  const stReds = activeStats.red_cards || 0;
  const stWins = activeStats.wins || 0;
  const stDraws = activeStats.draws || 0;
  const stLosses = activeStats.losses || 0;
  const stAvgRating =
    activeStats.avg_rating || (statsScope === 'CAREER' ? seasonSt.avg_rating || 0 : 0);
  const stGaPer90 = stMinutes > 0 ? (((stGoals + stAssists) / stMinutes) * 90).toFixed(2) : '0.00';
  const stWinRate = stMatches > 0 ? Math.round((stWins / stMatches) * 100) : 0;
  const stKmTotal = activeStats.key_moments_total || 0;
  const stKmSuccess = activeStats.key_moments_success || 0;
  const stKmRate = stKmTotal > 0 ? Math.round((stKmSuccess / stKmTotal) * 100) : 0;

  const favoriteClubObjs = (player.favorite_clubs || [])
    .map((id) => getClubById(id))
    .filter(Boolean);
  const trophies = ensureTrophies(player);
  const totalTrophies =
    (trophies.club?.length || 0) +
    (trophies.individual?.length || 0) +
    (trophies.international?.length || 0);
  const intl = ensureInternationalState(player);
  const netWorth = calculateNetWorth(player, countryId);

  const filteredStaff = LIFESTYLE_ITEMS.filter((item) => {
    if (staffDept === 'ALL') return true;
    if (staffDept === 'PR_ASSET') return item.category === 'PR_MEDIA' || item.category === 'ASSET';
    return item.category === staffDept;
  });

  const handleBuyPersonalItem = (item) => {
    const res = buyLifestyleItem(item.id);
    if (res?.ok) {
      setNotice({
        type: 'success',
        text: `ซื้อ / จ้าง "${item.name}" สำเร็จ! (${item.effectText})`,
      });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'ไม่สามารถดำเนินการได้' });
    }
  };

  const handleHireAgent = (agent) => {
    if (agent.id === currentAgent.id) return;
    const check = canHireAgent(agent, player);
    if (!check.eligible) {
      setNotice({ type: 'error', text: check.reason });
      return;
    }
    selectAgent?.(agent.id);
    setNotice({
      type: 'success',
      text: `เซ็นสัญญาจ้าง "${agent.name}" เป็นเอเย่นต์ส่วนตัวเรียบร้อยแล้ว!`,
    });
  };

  // ==================== DEDICATED FULL-PAGE TROPHY ROOM VIEW ====================
  if (trophyRoomOpen) {
    return (
      <div className="space-y-4 animate-phase-enter">
        <div className="bg-white rounded-2xl border border-slate-200/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <button
            type="button"
            onClick={() => setTrophyRoomOpen(false)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับหน้าตัวละคร</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-extrabold text-slate-900">{player.name}</p>
              <p className="text-[11px] text-slate-500">
                {currentClub?.name || 'ไร้สังกัด'} • รวมทั้งหมด {totalTrophies} รางวัล
              </p>
            </div>
            <OvrBadge ovr={ovr} size="sm" />
          </div>
        </div>

        <GlassTrophyCabinet trophies={trophies} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ==================== STICKY PLAYER HERO + SUB-NAVIGATION ==================== */}
      <div
        className={`sticky top-[74px] z-10 -mx-2 px-2 pt-1 pb-3 backdrop-blur-md space-y-3 transition-colors ${
          theme === 'dark' ? 'bg-[#071019]/90' : 'bg-[#EEF2F0]/92'
        }`}
      >
      {/* ==================== 1. PLAYER IDENTITY HERO CARD ==================== */}
      <section className="pitch-hero rounded-2xl text-white p-5 sm:p-6 shadow-md border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Identity & Club */}
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <PlayerAvatar
                avatar={player.avatar}
                seedName={player.name}
                club={currentClub}
                size={84}
                rounded="rounded-2xl"
              />
              <button
                type="button"
                onClick={() => {
                  setDraftAvatar({ ...getFallbackAvatar(player.name), ...(player.avatar || {}) });
                  setAvatarModalOpen(true);
                }}
                className="absolute -bottom-1.5 -right-1.5 px-2 py-0.5 rounded-full bg-slate-900 hover:bg-emerald-600 border border-emerald-400/60 text-[9.5px] font-extrabold text-white flex items-center justify-center shadow-md transition-colors cursor-pointer"
                title="ปรับแต่งหน้าตา / ทรงผม"
              >
                แต่งตัว
              </button>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
                  {player.name}
                </h2>
                <OvrBadge ovr={ovr} size="sm" />
                <span className="font-stat text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 text-amber-200">
                  {player.position}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-emerald-200">
                  อายุ {player.age} ปี
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-300">
                <span className="font-bold text-white">
                  {posMeta?.name} ({posMeta?.english})
                </span>
                <span>•</span>
                <span>{SQUAD_ROLE_LABELS[player.squad_role]}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <span>{nation.flag}</span>
                  <span>{nation.name}</span>
                </span>
                <span>•</span>
                <span>เท้าถนัด: {footMeta?.label.split(' ')[0]}</span>
              </div>

              {currentClub && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openClubProfile?.(currentClub.id)}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    <ClubBadge club={currentClub} size="xs" />
                    <span>{currentClub.name}</span>
                  </button>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/[0.06] border border-white/10 text-[11px] font-semibold text-slate-300">
                    
                    ทีมชาติ {intl.caps} นัด ({intl.goals} ประตู)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Financial Metrics + Dedicated Trophy Room CTA Button */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="rounded-xl bg-white/[0.07] border border-white/15 px-3.5 py-2.5 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center justify-end gap-1">
                
                มูลค่าตลาด
              </p>
              <p className="font-stat font-extrabold text-base text-white mt-0.5">
                {formatCurrency(marketValue, sym)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('LIFESTYLE')}
              className="rounded-xl bg-white/[0.07] hover:bg-white/12 border border-white/15 px-3.5 py-2.5 text-right transition-colors cursor-pointer"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300 flex items-center justify-end gap-1">
                
                ทรัพย์สินสุทธิ
              </p>
              <p className="font-stat font-extrabold text-base text-white mt-0.5">
                {formatCurrency(netWorth.totalNetWorth, sym)}
              </p>
            </button>

            {/* Luxury Gold CTA Button -> Dedicated Full-Page Trophy Room */}
            <button
              type="button"
              onClick={() => setTrophyRoomOpen(true)}
              className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-gradient-to-b from-[#F5D67B] via-[#D4AF37] to-[#9E761F] hover:brightness-110 text-[#140E07] font-extrabold text-xs sm:text-sm shadow-[0_8px_24px_rgba(212,175,55,0.35)] transition-all cursor-pointer active:scale-[0.98]"
            >
              <GameIcon3D name="league" size={24} fallback={Trophy} />
              <div className="text-left leading-tight">
                <span className="block">ห้องตู้รางวัล 3D</span>
                <span className="block font-stat text-[10px] opacity-80">
                  {totalTrophies} รางวัล • กดเปิดดู
                </span>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* ==================== 2. CHARACTER HUB SUB-NAVIGATION ==================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 'OVERVIEW', label: 'ข้อมูลตัวละคร', icon: User, icon3d: 'profile' },
          {
            id: 'CONTRACT',
            label: 'สัญญาปัจจุบัน',
            icon: FileSignature,
            icon3d: 'contract',
            badge: `${activeContract?.years_left ?? 1} ปี`,
          },
          { id: 'AGENT', label: 'เอเย่นต์ส่วนตัว', icon: Briefcase, icon3d: 'agent', badge: `Tier ${currentAgent.tier}` },
          {
            id: 'TEAM',
            label: 'ทีมงานส่วนตัว',
            icon: Users,
            icon3d: 'team',
            badge: `${ls.ownedItems.length}/${LIFESTYLE_ITEMS.length}`,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = profileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setProfileTab(tab.id);
                setNotice(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
              }`}
            >
              <GameIcon3D name={tab.icon3d} size={20} fallback={Icon} />
              <span className="truncate">{tab.label}</span>
              {tab.badge && (
                <span
                  className={`hidden sm:inline font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      </div>

      {/* ==================== TAB 1: DETAILED CHARACTER OVERVIEW ==================== */}
      {profileTab === 'OVERVIEW' && (
        <div className="space-y-5">
          {/* 4 Condition, Fame & Discipline Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  ความฟิต / ความล้า
                </span>
                <span className="font-stat font-extrabold text-slate-900">{fitness}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.min(100, Math.max(2, fitness))}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                ความล้าสะสม <strong className="font-stat text-amber-700">{fatigue}/100</strong>
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  
                  กำลังใจ / โค้ชไว้ใจ
                </span>
                <span className="font-stat font-extrabold text-slate-900">{morale}/100</span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${Math.min(100, Math.max(2, morale))}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                ความเชื่อใจโค้ช <strong className="font-stat text-slate-800">{coachTrust}/100</strong>
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  
                  ผู้ติดตาม & ชื่อเสียง
                </span>
                <span className="font-stat text-[11px] font-bold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700">
                  Rep {reputation}
                </span>
              </div>
              <p className="font-stat text-xl font-extrabold text-slate-900 mt-1">
                {formatFollowers(followers)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {repTier.label} • Hype {mediaHype}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  
                  เคมีทีม & วินัย
                </span>
                <span className="font-stat font-extrabold text-slate-900">{teamChemistry}/100</span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all"
                  style={{ width: `${Math.min(100, Math.max(2, teamChemistry))}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                🟨 <strong className="font-stat text-slate-800">{yellowCards}</strong> • 🟥{' '}
                <strong className="font-stat text-rose-600">{redCards}</strong> (ฤดูกาลนี้)
              </p>
            </div>
          </section>

          {/* 2-Column Detailed Breakdown: Attributes vs Stats & Support Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT (7 cols): FM-Style 24 Detailed Attributes + 6-Axis Radar */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  
                  ค่าพลังนักเตะทั้งหมด (24 ค่าละเอียด)
                </h3>
                <span className="font-stat text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-emerald-300">
                  OVR {ovr}
                </span>
              </div>

              {/* 6-Axis Radar + Playstyle Archetype & Star Ratings Strip */}
              {detailedAttrs && (
                <div className="rounded-xl bg-slate-50/80 border border-slate-200/80 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  {/* SVG Hexagon Radar Chart */}
                  <div className="sm:col-span-5 flex justify-center">
                    <svg viewBox="0 0 200 180" className="w-44 h-40 overflow-visible">
                      {[0.33, 0.66, 1].map((ring) => {
                        const pts = detailedAttrs.radar
                          .map((_, idx) => {
                            const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
                            const r = 60 * ring;
                            return `${100 + Math.cos(angle) * r},${90 + Math.sin(angle) * r}`;
                          })
                          .join(' ');
                        return (
                          <polygon
                            key={ring}
                            points={pts}
                            fill="none"
                            stroke="currentColor"
                            className="text-slate-300/70"
                            strokeWidth="1"
                          />
                        );
                      })}
                      {detailedAttrs.radar.map((axis, idx) => {
                        const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
                        const x2 = 100 + Math.cos(angle) * 60;
                        const y2 = 90 + Math.sin(angle) * 60;
                        const lx = 100 + Math.cos(angle) * 76;
                        const ly = 90 + Math.sin(angle) * 76;
                        return (
                          <g key={axis.key}>
                            <line
                              x1="100"
                              y1="90"
                              x2={x2}
                              y2={y2}
                              stroke="currentColor"
                              className="text-slate-300/60"
                              strokeWidth="1"
                            />
                            <text
                              x={lx}
                              y={ly}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="fill-slate-500 text-[9px] font-extrabold font-stat"
                            >
                              {axis.key} {axis.value}
                            </text>
                          </g>
                        );
                      })}
                      <polygon
                        points={detailedAttrs.radar
                          .map((axis, idx) => {
                            const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
                            const r = (Math.max(15, axis.value) / 99) * 60;
                            return `${100 + Math.cos(angle) * r},${90 + Math.sin(angle) * r}`;
                          })
                          .join(' ')}
                        fill="rgba(16, 185, 129, 0.28)"
                        stroke="#10B981"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>

                  {/* Playstyle Archetype + Skill Moves + Weak Foot */}
                  <div className="sm:col-span-7 space-y-2.5 text-xs">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                        สไตล์การเล่น (PLAYSTYLE ARCHETYPE)
                      </span>
                      <p className="text-base font-extrabold text-slate-900 mt-0.5">
                        {detailedAttrs.archetype.thai}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {detailedAttrs.archetype.title}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="rounded-lg bg-white border border-slate-200/80 px-3 py-2">
                        <p className="text-[10px] font-bold text-slate-400">ทักษะเลี้ยงหลบ (Skill)</p>
                        <p className="font-stat font-extrabold text-sm text-amber-500 mt-0.5">
                          {'★'.repeat(detailedAttrs.skillStars)}
                          <span className="text-slate-300">
                            {'★'.repeat(5 - detailedAttrs.skillStars)}
                          </span>
                        </p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200/80 px-3 py-2">
                        <p className="text-[10px] font-bold text-slate-400">เท้าข้างไม่ถนัด (Weak Foot)</p>
                        <p className="font-stat font-extrabold text-sm text-amber-500 mt-0.5">
                          {'★'.repeat(detailedAttrs.weakFootStars)}
                          <span className="text-slate-300">
                            {'★'.repeat(5 - detailedAttrs.weakFootStars)}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {attrViewMode === 'DETAILED' && detailedAttrs ? (
                <div className="space-y-4">
                  {detailedAttrs.groups.map((group) => {
                    const avg = Math.round(
                      group.items.reduce((s, i) => s + i.value, 0) / group.items.length
                    );
                    const mentalRisk =
                      group.id === 'MENTAL' ? calculateMentalDisciplineRisk(player) : null;
                    return (
                      <div
                        key={group.id}
                        className="rounded-xl bg-slate-50/70 border border-slate-200/70 p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-md border ${group.tone}`}
                            >
                              {group.label}
                            </span>
                            {mentalRisk && (
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${mentalRisk.badgeClass}`}
                              >
                                {mentalRisk.riskLabel}
                              </span>
                            )}
                          </div>
                          <span className="font-stat text-xs font-extrabold text-slate-700">
                            เฉลี่ย {avg}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {group.items.map((sub) => {
                            const pillTone =
                              sub.value >= 82
                                ? 'bg-emerald-600 text-white'
                                : sub.value >= 68
                                  ? 'bg-sky-600 text-white'
                                  : sub.value >= 55
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-slate-200 text-slate-700';
                            return (
                              <div
                                key={sub.key}
                                className="rounded-lg bg-white border border-slate-200/70 px-3 py-2 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800 truncate">
                                    {sub.thai}
                                  </p>
                                  <p className="text-[10px] text-slate-400 truncate">{sub.label}</p>
                                </div>
                                <span
                                  className={`font-stat text-xs font-extrabold px-2 py-0.5 rounded-md shrink-0 ${pillTone}`}
                                >
                                  {sub.value}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  {ATTRIBUTE_GROUPS.map((group) => {
                    const avg = Math.round(
                      group.keys.reduce((s, k) => s + (player.attributes?.[k] || 50), 0) /
                        group.keys.length
                    );
                    const mentalRisk =
                      group.id === 'MENTAL' ? calculateMentalDisciplineRisk(player) : null;
                    return (
                      <div
                        key={group.id}
                        className="rounded-xl bg-slate-50/70 border border-slate-200/70 p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-md border ${group.tone}`}
                            >
                              {group.label}
                            </span>
                            {mentalRisk && (
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${mentalRisk.badgeClass}`}
                              >
                                {mentalRisk.riskLabel}
                              </span>
                            )}
                          </div>
                          <span className="font-stat text-xs font-extrabold text-slate-700">
                            เฉลี่ย {avg}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {group.keys.map((key) => {
                            const meta = ATTRIBUTE_META[key];
                            return (
                              <StatBar
                                key={key}
                                label={meta?.label || key}
                                thaiLabel={meta?.thai}
                                value={player.attributes?.[key] || 50}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* RIGHT (5 cols): Season & Career Stats + Entourage Summary + Contract */}
            <div className="lg:col-span-5 space-y-4">
              {/* Complete Detailed Match Statistics Hub (Season / All-Time Career) */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    
                    สถิติการลงสนามแบบละเอียด
                  </h3>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setStatsScope('SEASON')}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        statsScope === 'SEASON'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ฤดูกาลนี้
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatsScope('CAREER')}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        statsScope === 'CAREER'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ตลอดอาชีพ
                    </button>
                  </div>
                </div>

                {/* Primary 4 KPI Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                    <p className="text-[10px] font-bold text-slate-500">ลงสนาม</p>
                    <p className="font-stat font-extrabold text-lg text-slate-900 leading-tight mt-0.5">
                      {stMatches}
                    </p>
                    <p className="font-stat text-[9.5px] text-slate-400">
                      ตัวจริง {stStarts} / สำรอง {stSubs}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                    <p className="text-[10px] font-bold text-slate-500">เวลาลงเล่น</p>
                    <p className="font-stat font-extrabold text-lg text-slate-900 leading-tight mt-0.5">
                      {stMinutes.toLocaleString()}&apos;
                    </p>
                    <p className="text-[9.5px] text-slate-400">นาทีทั้งหมด</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-2.5">
                    <p className="text-[10px] font-bold text-emerald-700">ประตู / แอสฯ</p>
                    <p className="font-stat font-extrabold text-lg text-emerald-800 leading-tight mt-0.5">
                      {stGoals} / {stAssists}
                    </p>
                    <p className="font-stat text-[9.5px] text-emerald-700/80">
                      G+A {stGaPer90} / 90&apos;
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-2.5">
                    <p className="text-[10px] font-bold text-amber-800">เรตติ้งเฉลี่ย</p>
                    <p className="font-stat font-extrabold text-lg text-amber-900 leading-tight mt-0.5">
                      {Number(stAvgRating).toFixed(2)}
                    </p>
                    <p className="font-stat text-[9.5px] text-amber-700">MOTM {stMotm} ครั้ง</p>
                  </div>
                </div>

                {/* Detailed Breakdown Rows: Cards, W/D/L, Clean Sheets, Key Moments, National Team */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">🟨 ใบเหลือง</span>
                    <span className="font-stat font-extrabold text-amber-600">{stYellows} ใบ</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">🟥 ใบแดง</span>
                    <span className="font-stat font-extrabold text-rose-600">{stReds} ใบ</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">ชนะ / เสมอ / แพ้</span>
                    <span className="font-stat font-bold text-slate-800">
                      {stWins}/{stDraws}/{stLosses}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">อัตราชนะ (Win Rate)</span>
                    <span className="font-stat font-extrabold text-emerald-700">{stWinRate}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">คลีนชีต (Clean Sheets)</span>
                    <span className="font-stat font-bold text-slate-800">{stCleanSheets} นัด</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">ความแม่นยำ Key Moment</span>
                    <span className="font-stat font-bold text-sky-700">
                      {stKmTotal > 0 ? `${stKmRate}% (${stKmSuccess}/${stKmTotal})` : '-'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between col-span-2 pt-1.5 border-t border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1">
                      
                      ทีมชาติ ({nation.name})
                    </span>
                    <span className="font-stat font-bold text-slate-800">
                      {intl.caps} นัด • {intl.goals} ประตู • {intl.assists || 0} แอสซิสต์
                    </span>
                  </div>
                </div>
              </section>

              {/* Active Entourage & Agent Quick Snapshot */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  
                  เอเย่นต์ & ทีมงานส่วนตัว
                </h3>

                <div className="space-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setProfileTab('AGENT')}
                    className="w-full text-left rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/80 hover:border-emerald-300 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">เอเย่นต์ส่วนตัว</p>
                      <p className="font-extrabold text-slate-900 truncate">{currentAgent.name}</p>
                      <p className="text-[11px] text-emerald-700 font-semibold">
                        เครือข่าย {currentAgent.network_rating}/100 • ต่อรอง +{Math.round(currentAgent.negotiation_bonus * 100)}%
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileTab('TEAM')}
                    className="w-full text-left rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/80 hover:border-emerald-300 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">ทีมงานดูแลส่วนตัว</p>
                      <p className="font-extrabold text-slate-900">
                        จ้างแล้ว {ls.ownedItems.length} / {LIFESTYLE_ITEMS.length} ตำแหน่ง
                      </p>
                      {bonuses && (
                        <p className="text-[11px] text-emerald-700 font-semibold">
                          XP +{Math.round((bonuses.trainingXpBonus || 0) * 100)}% • ล้า {bonuses.fatigueBonus || 0}/ว. • ลดเจ็บ -{Math.round((bonuses.injuryReduction || 0) * 100)}%
                        </p>
                      )}
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                </div>
              </section>

              {/* Current Contract & Favorite Clubs */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    
                    สัญญาปัจจุบัน
                  </h3>
                  <button
                    type="button"
                    onClick={() => setProfileTab('CONTRACT')}
                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    เจรจาสัญญา →
                  </button>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">ค่าเหนื่อย / สัปดาห์</span>
                    <span className="font-stat font-extrabold text-slate-900">
                      {formatCurrency(activeContract?.gross_wage || 0, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">บทบาท & ระยะเวลา</span>
                    <span className="font-bold text-slate-800">
                      {contractStatusMeta.label} • เหลือ {activeContract?.years_left ?? 1} ปี
                    </span>
                  </div>
                </div>

                {favoriteClubObjs.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                      
                      สโมสรในฝัน Top 3
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {favoriteClubObjs.map((club, idx) => (
                        <span
                          key={club.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700"
                        >
                          <span className="font-stat text-emerald-700">#{idx + 1}</span>
                          <ClubBadge club={club} size="xs" />
                          <span>{club.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* Social Feed & Press Headlines */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  
                  ความเคลื่อนไหวโซเชียล
                </h3>
                <span className="font-stat text-xs font-bold text-violet-700">
                  {formatFollowers(followers)}
                </span>
              </div>
              {socialFeed.length === 0 ? (
                <p className="text-xs text-slate-400">ยังไม่มีความเคลื่อนไหวในโซเชียล</p>
              ) : (
                <div className="space-y-2">
                  {socialFeed.slice(0, 5).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">{ev.note}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{ev.date}</p>
                      </div>
                      <span
                        className={`font-stat text-xs font-extrabold shrink-0 px-2 py-0.5 rounded-md ${
                          ev.followersDelta >= 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {formatFollowerDelta(ev.followersDelta)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                
                พาดหัวข่าวสื่อ & สัมภาษณ์หลังเกม
              </h3>
              {recentHeadlines.length === 0 ? (
                <p className="text-xs text-slate-400">ยังไม่มีข่าวสัมภาษณ์หลังเกม</p>
              ) : (
                <div className="space-y-2">
                  {recentHeadlines.slice(0, 5).map((item, idx) => (
                    <div
                      key={`${item.headline}_${idx}`}
                      className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs"
                    >
                      <p className="font-bold text-slate-900">{item.headline}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {item.toneLabel || 'สื่อกีฬา'} {item.date ? `• ${item.date}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Season-by-Season Career History */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              
              ประวัติเส้นทางอาชีพรายฤดูกาล
            </h3>
            {(!player.history || player.history.length === 0) ? (
              <p className="text-xs text-slate-400">
                ยังไม่มีประวัติฤดูกาลที่ผ่านมา — จบฤดูกาลแรกเพื่อบันทึกประวัติอาชีพของคุณ
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase text-slate-400">
                      <th className="py-2 px-3">ฤดูกาล</th>
                      <th className="py-2 px-3">สโมสร</th>
                      <th className="py-2 px-3">ระดับ</th>
                      <th className="py-2 px-3 text-center">OVR</th>
                      <th className="py-2 px-3 text-center">อันดับ</th>
                      <th className="py-2 px-3 text-center">นัด</th>
                      <th className="py-2 px-3 text-center">ประตู</th>
                      <th className="py-2 px-3 text-center">แอสซิสต์</th>
                      <th className="py-2 px-3 text-center">เรตติ้ง</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {player.history.map((h, i) => (
                      <tr key={`${h.season}_${i}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-stat font-bold text-slate-700">S{h.season}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{h.club_name}</td>
                        <td className="py-2.5 px-3">{h.squad_role}</td>
                        <td className="py-2.5 px-3 text-center font-stat font-bold">{h.ovr}</td>
                        <td className="py-2.5 px-3 text-center font-stat">#{h.team_rank}</td>
                        <td className="py-2.5 px-3 text-center font-stat">{h.matches}</td>
                        <td className="py-2.5 px-3 text-center font-stat font-bold text-emerald-700">
                          {h.goals}
                        </td>
                        <td className="py-2.5 px-3 text-center font-stat">{h.assists}</td>
                        <td className="py-2.5 px-3 text-center font-stat font-bold">
                          {h.avg_rating ? h.avg_rating.toFixed(2) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 2: CONTRACT & RENEWAL NEGOTIATION ==================== */}
      {profileTab === 'CONTRACT' && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                {currentClub && <ClubBadge club={currentClub} size="md" />}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      สัญญาปัจจุบัน — {currentClub?.name || 'ไร้สังกัด'}
                    </h3>
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {contractStatusMeta.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {parentClub
                      ? `อยู่ระหว่างสัญญายืมตัว (ต้นสังกัดหลัก: ${parentClub.name})`
                      : `เหลือระยะเวลาสัญญา ${activeContract?.years_left ?? 1} ปี • ${SQUAD_ROLE_LABELS[player.squad_role]}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!canNegotiateRenewal}
                  onClick={handleOpenRenewal}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                    canNegotiateRenewal
                      ? 'bg-slate-900 hover:bg-emerald-600 text-white shadow-sm cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  
                  <span>
                    {alreadyRenewedThisSeason
                      ? 'ต่อสัญญาฤดูกาลนี้แล้ว'
                      : walkedAwayThisSession
                        ? 'บอร์ดปิดโต๊ะเจรจาแล้ว'
                        : player.loan_from_club_id
                          ? 'อยู่ระหว่างยืมตัว'
                          : 'เข้าห้องเจรจาต่อสัญญาใหม่'}
                  </span>
                </button>
              </div>
            </div>

            {/* Net Income & Clauses Breakdown */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">ค่าเหนื่อยรวม / สัปดาห์</p>
                <p className="font-stat font-extrabold text-lg text-slate-900 mt-1">
                  {formatCurrency(activeContract?.gross_wage || 0, sym)}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  ภาษี {Math.round((currentCountry?.tax_rate ?? 0.2) * 100)}% • นายหน้า{' '}
                  {Math.round((currentAgent?.commission_rate ?? 0.03) * 100)}%
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5">
                <p className="text-[10px] font-bold uppercase text-emerald-700">รับสุทธิ / สัปดาห์</p>
                <p className="font-stat font-extrabold text-lg text-emerald-900 mt-1">
                  {formatCurrency(incomeBreakdown?.netWage || 0, sym)}
                </p>
                <p className="text-[10px] text-emerald-700/80 mt-0.5">โอนเข้ากระเป๋าทุกสัปดาห์</p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">โบนัสประตู / คลีนชีต</p>
                <p className="font-stat font-extrabold text-lg text-slate-900 mt-1">
                  {formatCurrency(activeContract?.goal_bonus || 0, sym)}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  โบนัสเซ็นล่าสุด {formatCurrency(activeContract?.signing_bonus || 0, sym)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">ค่าฉีกสัญญา</p>
                <p className="font-stat font-extrabold text-lg text-slate-900 mt-1">
                  {formatCurrency(activeContract?.release_clause || 0, sym)}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  เหลือสัญญา {activeContract?.years_left ?? 1} ฤดูกาล
                </p>
              </div>
            </div>

            {!canNegotiateRenewal && !alreadyRenewedThisSeason && !walkedAwayThisSession && !player.loan_from_club_id && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 font-semibold">
                เงื่อนไขขอต่อสัญญาใหม่: สัญญาเหลือไม่เกิน 1 ปี หรือความเชื่อใจโค้ช ≥ 58 (ปัจจุบัน {coachTrust}/100) หรือขึ้นสู่ทีมชุดใหญ่แล้ว
              </div>
            )}
          </div>
        </section>
      )}

      {/* ==================== TAB 2: PERSONAL AGENT (เอเย่นต์ส่วนตัวช่วยหาทีม) ==================== */}
      {profileTab === 'AGENT' && (
        <section className="space-y-4">
          {/* Active Agent Summary */}
          <div className="bg-white rounded-2xl border border-emerald-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-amber-300 flex items-center justify-center shrink-0">
                
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  เอเย่นต์ปัจจุบัน • TIER {currentAgent.tier}
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
                  {currentAgent.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{currentAgent.description}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-center">
                <p className="text-[10px] font-bold text-slate-400">เครือข่ายหาทีม</p>
                <p className="font-stat font-extrabold text-sm text-emerald-700">
                  {currentAgent.network_rating}/100
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-center">
                <p className="text-[10px] font-bold text-slate-400">ต่อรองค่าเหนื่อย</p>
                <p className="font-stat font-extrabold text-sm text-slate-900">
                  +{Math.round(currentAgent.negotiation_bonus * 100)}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('MARKET')}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                ดูข้อเสนอย้ายทีม →
              </button>
            </div>
          </div>

          {/* All 3 Agent Tiers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {AGENTS.map((agent) => {
              const isCurrent = agent.id === currentAgent.id;
              const check = canHireAgent(agent, player);
              const fee = check.effectiveFee || 0;

              return (
                <div
                  key={agent.id}
                  className={`rounded-2xl border p-5 bg-white flex flex-col justify-between gap-4 transition-all ${
                    isCurrent
                      ? 'border-emerald-400 ring-2 ring-emerald-500/20'
                      : 'border-slate-200/80 hover:border-emerald-300'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                          TIER {agent.tier} • {agent.english_name}
                        </span>
                        <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                          {agent.name}
                        </h4>
                      </div>
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                          
                          ใช้งานอยู่
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">{agent.description}</p>

                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2">
                        <p className="text-[9px] font-bold text-slate-400">เครือข่าย</p>
                        <p className="font-stat font-extrabold text-xs text-slate-900">
                          {agent.network_rating}/100
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2">
                        <p className="text-[9px] font-bold text-slate-400">ต่อรอง</p>
                        <p className="font-stat font-extrabold text-xs text-emerald-700">
                          +{Math.round(agent.negotiation_bonus * 100)}%
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2">
                        <p className="text-[9px] font-bold text-slate-400">ค่านายหน้า</p>
                        <p className="font-stat font-extrabold text-xs text-slate-900">
                          {Math.round(agent.commission_rate * 100)}%
                        </p>
                      </div>
                    </div>

                    <ul className="space-y-1 text-xs text-slate-600">
                      {agent.perks.map((perk) => (
                        <li key={perk} className="flex items-center gap-1.5">
                          
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    {!isCurrent && !check.eligible && (
                      <p className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                        
                        <span>{check.reason}</span>
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={isCurrent || !check.eligible}
                      onClick={() => handleHireAgent(agent)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                        isCurrent
                          ? 'bg-emerald-100 text-emerald-800 cursor-default'
                          : check.eligible
                            ? 'bg-slate-900 hover:bg-emerald-600 text-white cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isCurrent ? (
                        <>
                          
                          <span>เอเย่นต์ปัจจุบัน</span>
                        </>
                      ) : (
                        <>
                          
                          <span>
                            {fee > 0
                              ? `จ้างเอเย่นต์ (${formatCurrency(fee, sym)})`
                              : 'เลือกใช้บริการฟรี'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== TAB 3: PERSONAL SUPPORT TEAM (โต๊ะประชุมทีมงานส่วนตัว) ==================== */}
      {profileTab === 'TEAM' && (
        <PersonalStaffRoom
          player={player}
          currentClub={currentClub}
          currentLeague={currentLeague}
          currentCountry={currentCountry}
          ownedItems={ls.ownedItems}
          countryId={countryId}
          sym={sym}
          onBuyItem={handleBuyPersonalItem}
        />
      )}

      {/* AVATAR / HAIRSTYLE CUSTOMIZER MODAL */}
      {avatarModalOpen && draftAvatar && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
          onClick={() => setAvatarModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                
                <h3 className="text-sm font-extrabold">ปรับแต่งหน้าตา & ทรงผมนักเตะ</h3>
              </div>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <AvatarCustomizer
                value={draftAvatar}
                onChange={setDraftAvatar}
                club={currentClub}
                seedName={player.name}
                compact
              />
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  updatePlayerAvatar?.(draftAvatar);
                  setAvatarModalOpen(false);
                  setNotice({ type: 'success', text: 'อัปเดตลุคและทรงผมนักเตะเรียบร้อยแล้ว!' });
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                บันทึกลุคใหม่
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOARDROOM CONTRACT NEGOTIATION MODAL */}
      <ContractNegotiationModal
        open={negotiationOpen}
        onClose={() => setNegotiationOpen(false)}
        club={currentClub}
        player={player}
        country={currentCountry}
        currentAgent={currentAgent}
        activeOffer={activeOffer}
        demand={demand}
        setDemand={setDemand}
        negResult={negResult}
        onSubmitCounter={handleSubmitCounter}
        onAcceptDeal={handleAcceptNegotiatedDeal}
      />
    </div>
  );
}
