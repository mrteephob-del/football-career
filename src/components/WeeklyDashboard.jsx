import { useState, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryWarning,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crown,
  Dumbbell,
  Eye,
  Flame,
  Footprints,
  Globe,
  GraduationCap,
  HeartPulse,
  Home,
  Lock,
  Newspaper,
  PiggyBank,
  Play,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { ATTRIBUTE_META, POSITIONS, getClubById } from '../data/mockDatabase';
import {
  TRAINING_DRILLS,
  TRAINING_INTENSITIES,
  calculateDrillPreview,
  calculateInjuryChance,
  calculateTrainingPreview,
  canPerformWeeklyActivity,
  ensureStatProgress,
  getAgeMultiplier,
  getAgePhaseLabel,
  getLoadManagementStatus,
} from '../engine/trainingEngine';
import { TOTAL_SEASON_WEEKS } from '../engine/calendarEngine';
import { evaluateNationalTeamStanding, getNextWorldCupYear } from '../engine/worldCupEngine';
import {
  calculateNetWorth,
  ensureLifestyleState,
  getHouseById,
  getLifestyleBonuses,
  getScaledUpkeep,
} from '../engine/lifestyleEngine';
import { evaluateScoutInterest, getTransferWindowInfo } from '../engine/transferEngine';
import { ENDORSEMENT_MIN_AGE, ensureEndorsementState } from '../engine/sponsorshipEngine';
import { createInitialContract } from '../engine/contractEngine';
import { formatFollowers, getReputationTier } from '../engine/fameEngine';
import { formatCurrency } from '../engine/playerEngine';
import {
  SUB_ATTRIBUTE_LIST,
  SUB_ATTRIBUTE_META,
  ensureDetailedAttributes,
  ensureDetailedStatProgress,
} from '../engine/detailedAttributes';
import { useGame } from '../context/GameContext';
import { ClubBadge, LeagueBadge, StatusMeter } from './ui/StatHelpers';
import WeeklyDilemmaModal from './WeeklyDilemmaModal';
import InternationalCallUpModal from './InternationalCallUpModal';

const STAT_KEYS = [
  'pace',
  'physical',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'composure',
  'determination',
];

export default function WeeklyDashboard({ mode = 'HOME' }) {
  const {
    state,
    gameDate,
    currentClub,
    currentLeague,
    currentCountry,
    currentFixture,
    continentalCupReadyRound,
    currencySymbol,
    performActivity,
    performRehabWeek,
    proceedWeekOrMatch,
    resolveWeeklyDilemma,
    startInternationalQualifierMatch,
    startContinentalCupMatch,
    declineInternationalCallUp,
    dismissIntlMatchResult,
    setActiveTab,
    openClubProfile,
  } = useGame();

  const {
    player,
    week,
    weeklyActionsTaken,
    leagueTable,
    newsFeed,
    lastMatchSummary,
    transferOffers = [],
    loanOffers = [],
  } = state;

  const posMeta = useMemo(
    () => POSITIONS.find((p) => p.id === player?.position) || POSITIONS[0],
    [player?.position]
  );

  const [selectedActivityType, setSelectedActivityType] = useState('TRAIN'); // 'TRAIN' | 'REST' | 'STUDY'
  const [trainingMode, setTrainingMode] = useState('DRILL'); // 'DRILL' (8 Programs) | 'INDIVIDUAL' (24 Single Stats)
  const [selectedDrillId, setSelectedDrillId] = useState('FINISHING');
  const [focusStat, setFocusStat] = useState('finishing');
  const [trainCatFilter, setTrainCatFilter] = useState('ALL'); // 'ALL' | 'PHYSICAL' | 'TECHNICAL' | 'MENTAL'
  const [intensity, setIntensity] = useState('NORMAL'); // 'LIGHT' | 'NORMAL' | 'INTENSE'
  const [feedback, setFeedback] = useState(null);

  const detailedAttrs = useMemo(() => (player ? ensureDetailedAttributes(player) : {}), [player]);
  const detailedProgress = useMemo(() => (player ? ensureDetailedStatProgress(player) : {}), [player]);
  const statProgress = useMemo(() => ensureStatProgress(player), [player]);
  const trainPreview = useMemo(() => {
    if (!player || !currentClub) return null;
    return calculateTrainingPreview(player, currentClub, focusStat, intensity);
  }, [player, currentClub, focusStat, intensity]);
  const drillPreview = useMemo(() => {
    if (!player || !currentClub) return null;
    return calculateDrillPreview(player, currentClub, selectedDrillId, intensity);
  }, [player, currentClub, selectedDrillId, intensity]);

  if (!player || !currentClub) return null;

  const isInjured = (player.injury_weeks || 0) > 0;
  const isGrounded = (player.grounded_weeks || 0) > 0;
  const isSuspended = (player.suspended_weeks || 0) > 0;
  const isStudent = player.age < 18;
  const actionsLeft = Math.max(0, 2 - weeklyActionsTaken.length);

  const playerRank = Math.max(1, leagueTable.findIndex((r) => r.club_id === currentClub.id) + 1);
  const playerRow = leagueTable.find((r) => r.club_id === currentClub.id);

  // Load Management status (0-59 green, 60-79 yellow, 80-100 red)
  const loadStatus = getLoadManagementStatus(player.fatigue);
  const currentNormalRisk = calculateInjuryChance(player, 'NORMAL').totalRisk;

  // Home Command Center overview snapshots
  const countryId = currentCountry?.id || 'ENG';
  const sym = currencySymbol || '£';
  const netWorth = useMemo(() => calculateNetWorth(player, countryId), [player, countryId]);
  const lifestyleState = useMemo(() => ensureLifestyleState(player), [player]);
  const endorsementState = useMemo(() => ensureEndorsementState(player), [player]);
  const currentHouse = useMemo(() => getHouseById(lifestyleState.currentHouseId), [lifestyleState.currentHouseId]);
  const lifestyleBonuses = useMemo(() => getLifestyleBonuses(player), [player]);
  const weeklyLivingCost = useMemo(
    () => getScaledUpkeep(currentHouse.weeklyUpkeepThb, countryId),
    [currentHouse.weeklyUpkeepThb, countryId]
  );
  const windowInfo = useMemo(() => getTransferWindowInfo(week), [week]);
  const scoutInterest = useMemo(
    () => evaluateScoutInterest(player, currentClub),
    [player, currentClub]
  );
  const activeContract = useMemo(
    () => player.contract || createInitialContract(currentClub, player.squad_role),
    [player.contract, currentClub, player.squad_role]
  );
  const ntStanding = useMemo(() => evaluateNationalTeamStanding(player), [player]);
  const miniLeagueRows = useMemo(() => {
    const top5 = leagueTable.slice(0, 5);
    const playerInTop5 = top5.some((r) => r.club_id === currentClub.id);
    if (playerInTop5 || !playerRow) return top5;
    return [...top5.slice(0, 4), playerRow];
  }, [leagueTable, currentClub.id, playerRow]);

  const activityCheck = canPerformWeeklyActivity(player, selectedActivityType);

  const handleConfirmActivity = () => {
    if (isInjured || actionsLeft <= 0 || !activityCheck.allowed) return;
    const isDrill = selectedActivityType === 'TRAIN' && trainingMode === 'DRILL';
    const outcome = performActivity({
      activityType: selectedActivityType,
      focusStat: selectedActivityType === 'TRAIN' ? focusStat : null,
      intensity: selectedActivityType === 'TRAIN' ? intensity : 'NORMAL',
      drillId: isDrill ? selectedDrillId : null,
    });
    if (outcome) {
      setFeedback(outcome);
    }
  };

  const handleRehab = () => {
    setFeedback(null);
    performRehabWeek();
  };

  return (
    <div className={mode === 'TRAINING' ? 'space-y-3' : 'space-y-6'}>
      {/* International Break: World Cup Qualifier Call-Up Modal */}
      {state.pendingIntlCallUp && (
        <InternationalCallUpModal
          callUp={state.pendingIntlCallUp}
          onPlay={startInternationalQualifierMatch}
          onDecline={declineInternationalCallUp}
        />
      )}

      {/* International Match Result Banner */}
      {state.lastIntlMatchResult && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between gap-3 text-emerald-900">
          <div className="flex items-center gap-3">
            
            <div className="text-xs sm:text-sm">
              <strong className="font-extrabold">
                ผลบอลทีมชาติ ({state.lastIntlMatchResult.stageLabel}):
              </strong>{' '}
              {state.lastIntlMatchResult.playerNation.flag} {state.lastIntlMatchResult.playerNation.name}{' '}
              <span className="font-stat font-extrabold">
                {state.lastIntlMatchResult.myGoals}-{state.lastIntlMatchResult.oppGoals}
              </span>{' '}
              {state.lastIntlMatchResult.opponentNation.flag} {state.lastIntlMatchResult.opponentNation.name} • เรตติ้ง{' '}
              <strong className="font-stat">{state.lastIntlMatchResult.rating.toFixed(1)}</strong> (
              {state.lastIntlMatchResult.playerGoals}G {state.lastIntlMatchResult.playerAssists}A)
            </div>
          </div>
          <button
            type="button"
            onClick={dismissIntlMatchResult}
            className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Phase 2: Weekly Life Dilemma Modal */}
      {state.pendingDilemma && (
        <WeeklyDilemmaModal
          dilemma={state.pendingDilemma}
          player={player}
          currencySymbol={currencySymbol}
          onComplete={resolveWeeklyDilemma}
        />
      )}

      {/* Suspension Alert */}
      {isSuspended && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-rose-900">
          
          <div className="text-xs sm:text-sm">
            <strong className="font-bold">ติดโทษแบน {player.suspended_weeks} นัด:</strong>{' '}
            คุณถูกห้ามลงสนามแข่งขันจากโทษใบแดงหรือสะสมใบเหลืองครบ 5 ใบ แต่ยังสามารถฝึกซ้อมและฟื้นฟูร่างกายประจำสัปดาห์ได้ตามปกติ
          </div>
        </div>
      )}

      {/* Grounded Alert */}
      {isGrounded && !isInjured && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3 text-amber-900">
          
          <div className="text-xs sm:text-sm">
            <strong className="font-bold">พ่อแม่สั่งงดซ้อม ({player.grounded_weeks} สัปดาห์):</strong>{' '}
            ผลการเรียนต่ำกว่า 40! สัปดาห์นี้ทำได้เฉพาะ <strong>ทบทวนบทเรียน (Study)</strong> หรือ <strong>พักผ่อน (Rest)</strong>
          </div>
        </div>
      )}

      {/* Continental Cup (UCL / ACL / Libertadores) Matchday Alert Banner on HOME */}
      {mode === 'HOME' && continentalCupReadyRound && state.continentalCup && (
        <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-blue-950 to-slate-950 border border-indigo-400/35 p-4 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/10 border border-amber-400/35 flex items-center justify-center text-xl shrink-0">
              {state.continentalCup.icon}
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                {state.continentalCup.name} • {continentalCupReadyRound.label}
              </p>
              <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                คืนนี้มีศึกใหญ่! {currentClub.name} พบ {continentalCupReadyRound.opponent?.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={startContinentalCupMatch}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>ไปแข่งศึก {state.continentalCup.shortName}</span>
          </button>
        </div>
      )}

      {/* Hero: Stadium Pitch Matchday Banner (Shown on HOME mode) */}
      {mode === 'HOME' && (
        <section className="rounded-2xl pitch-hero text-white p-5 sm:p-6 shadow-md border border-emerald-500/20 relative overflow-hidden">
          {/* Subtle Chalk Pitch Lines SVG Background */}
          <svg
            viewBox="0 0 600 180"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
          >
            <rect x="14" y="14" width="572" height="152" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            <line x1="300" y1="14" x2="300" y2="166" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="300" cy="90" r="44" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="300" cy="90" r="4" fill="#FFFFFF" />
            <rect x="14" y="48" width="66" height="84" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            <rect x="520" y="48" width="66" height="84" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          </svg>

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-400/20 border border-emerald-400/35 text-emerald-200 font-display font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {currentFixture ? `MATCHDAY • นัดที่ ${currentFixture.round}` : 'TRAINING WEEK'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 text-white font-bold">
                  
                  {gameDate.fullFormatted}
                </span>
                {currentFixture && (
                  <span className="px-2.5 py-1 rounded-md bg-amber-400/15 border border-amber-400/30 text-amber-200 font-bold">
                    {currentFixture.isHome ? '🏟️ เหย้า' : '✈️ เยือน'}
                  </span>
                )}
              </div>

              {currentFixture ? (
                <div className="flex items-center gap-4 pt-0.5">
                  <button
                    type="button"
                    onClick={() => openClubProfile(currentFixture.homeClub.id)}
                    title={`ดูโปรไฟล์ ${currentFixture.homeClub.name}`}
                    className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <ClubBadge club={currentFixture.homeClub} size="lg" />
                    <div>
                      <p className="font-display font-extrabold text-xl sm:text-2xl text-white leading-tight hover:text-emerald-300 transition-colors">
                        {currentFixture.homeClub.name}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        HOME
                      </p>
                    </div>
                  </button>
                  <span className="font-display font-extrabold text-lg px-3 py-1 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/35">
                    VS
                  </span>
                  <button
                    type="button"
                    onClick={() => openClubProfile(currentFixture.awayClub.id)}
                    title={`ดูโปรไฟล์ ${currentFixture.awayClub.name}`}
                    className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <ClubBadge club={currentFixture.awayClub} size="lg" />
                    <div>
                      <p className="font-display font-extrabold text-xl sm:text-2xl text-white leading-tight hover:text-emerald-300 transition-colors">
                        {currentFixture.awayClub.name}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        AWAY
                      </p>
                    </div>
                  </button>
                </div>
              ) : (
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight pt-0.5">
                  สัปดาห์เก็บตัวและฟื้นฟูร่างกาย
                </h2>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isInjured && actionsLeft > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('TRAINING')}
                  className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-xs sm:text-sm px-4 py-3.5 rounded-xl transition-all cursor-pointer"
                >
                  
                  <span>ฝึกซ้อม ({actionsLeft}/2)</span>
                </button>
              )}
              {isInjured && (
                <button
                  type="button"
                  onClick={handleRehab}
                  className="inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  
                  <span>กายภาพบำบัด (-1 สัปดาห์)</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* CONDITION BAR: Clean 5-Stat Strip on HOME | Detailed Load Management on TRAINING */}
      {mode === 'HOME' ? (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            {
              label: 'ความล้า',
              value: player.fatigue,
              icon: BatteryWarning,
              barColor:
                player.fatigue >= 80
                  ? 'bg-rose-500'
                  : player.fatigue >= 60
                    ? 'bg-amber-500'
                    : 'bg-emerald-500',
              textColor:
                player.fatigue >= 80
                  ? 'text-rose-600'
                  : player.fatigue >= 60
                    ? 'text-amber-600'
                    : 'text-slate-900',
              tag: player.fatigue >= 60 ? `เสี่ยงเจ็บ ${currentNormalRisk}%` : null,
            },
            {
              label: 'ความฟิต',
              value: player.fitness,
              icon: HeartPulse,
              barColor: player.fitness < 45 ? 'bg-rose-500' : 'bg-emerald-500',
              textColor: player.fitness < 45 ? 'text-rose-600' : 'text-slate-900',
            },
            {
              label: 'ขวัญกำลังใจ',
              value: player.morale,
              icon: Smile,
              barColor: player.morale < 40 ? 'bg-rose-500' : 'bg-emerald-500',
              textColor: player.morale < 40 ? 'text-rose-600' : 'text-slate-900',
            },
            {
              label: 'ความเชื่อใจโค้ช',
              value: player.coach_trust,
              icon: ShieldCheck,
              barColor: player.coach_trust < 35 ? 'bg-rose-500' : 'bg-emerald-500',
              textColor: player.coach_trust < 35 ? 'text-rose-600' : 'text-slate-900',
              tag: player.coach_trust >= 45 ? 'ตัวจริง' : 'สำรอง',
            },
            {
              label: 'ผลการเรียน',
              value: player.school_grade,
              icon: GraduationCap,
              barColor: isStudent && player.school_grade < 40 ? 'bg-rose-500' : 'bg-sky-500',
              textColor: isStudent && player.school_grade < 40 ? 'text-rose-600' : 'text-slate-900',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-white rounded-xl border border-slate-200/80 px-3.5 py-3 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 truncate">
                    
                    <span className="truncate">{stat.label}</span>
                  </span>
                  <span className={`font-stat font-extrabold text-base ${stat.textColor}`}>
                    {stat.value}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${stat.barColor}`}
                    style={{ width: `${Math.min(100, Math.max(2, stat.value))}%` }}
                  />
                </div>
                {stat.tag && (
                  <p className="text-[10px] font-bold text-slate-400 mt-1">{stat.tag}</p>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        /* Compact Dark Training Ground Hero HUD (Fits single viewport cleanly) */
        <section className="rounded-2xl pitch-hero text-white px-4 py-3 border border-emerald-500/25 shadow-md space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-emerald-400/20 text-emerald-200 border border-emerald-400/35">
                
                TRAINING GROUND • สัปดาห์ที่ {week}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/10 text-slate-200">
                {getAgePhaseLabel(player.age)}
              </span>
              <span className="text-[11px] text-slate-300 hidden md:inline">
                Physical <strong className="font-stat text-amber-300">x{getAgeMultiplier(player.age, 'PHYSICAL')}</strong> • Technical{' '}
                <strong className="font-stat text-emerald-300">x{getAgeMultiplier(player.age, 'TECHNICAL')}</strong> • Mental{' '}
                <strong className="font-stat text-violet-300">x{getAgeMultiplier(player.age, 'MENTAL')}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-bold">
                <span className="text-slate-300">สิทธิ์ซ้อม</span>
                <div className="flex items-center gap-1">
                  {[0, 1].map((slot) => (
                    <span
                      key={slot}
                      className={`w-2 h-2 rounded-full ${
                        slot < actionsLeft ? 'bg-emerald-400 shadow-xs' : 'bg-white/20'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-stat font-extrabold text-emerald-300">{actionsLeft}/2</span>
              </div>
            </div>
          </div>

          {/* Integrated Load Bar + 4 Compact Condition Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 pt-2 border-t border-white/10 items-center">
            <div className="lg:col-span-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-200">
                  <BatteryWarning
                    className={`w-3.5 h-3.5 ${
                      loadStatus.zone === 'DANGER'
                        ? 'text-rose-400'
                        : loadStatus.zone === 'CAUTION'
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                    }`}
                  />
                  ความล้า (Load)
                  {player.fatigue >= 60 && (
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-400/35">
                      เสี่ยงเจ็บ {currentNormalRisk}%
                    </span>
                  )}
                </span>
                <span className="font-stat font-extrabold text-sm text-white">
                  {player.fatigue}
                  <span className="text-[11px] font-normal text-slate-400">/100</span>
                </span>
              </div>
              <div className="relative h-2.5 w-full rounded-full bg-white/15 overflow-visible">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    loadStatus.zone === 'DANGER'
                      ? 'bg-rose-500'
                      : loadStatus.zone === 'CAUTION'
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, player.fatigue))}%` }}
                />
                <div className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3.5 bg-amber-300" style={{ left: '60%' }} />
                <div className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3.5 bg-rose-400" style={{ left: '80%' }} />
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-4 gap-2">
              {[
                { label: 'ความฟิต', val: player.fitness, bar: 'bg-emerald-400', txt: 'text-emerald-300' },
                { label: 'กำลังใจ', val: player.morale, bar: 'bg-amber-400', txt: 'text-amber-300' },
                { label: 'โค้ช', val: player.coach_trust, bar: 'bg-violet-400', txt: 'text-violet-300' },
                { label: 'การเรียน', val: player.school_grade, bar: 'bg-sky-400', txt: 'text-sky-300' },
              ].map((m) => (
                <div key={m.label} className="rounded-xl bg-white/10 border border-white/10 px-2.5 py-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-300 font-bold truncate">{m.label}</span>
                    <span className={`font-stat font-extrabold ${m.txt}`}>{m.val}</span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden mt-1.5">
                    <div
                      className={`h-full rounded-full ${m.bar}`}
                      style={{ width: `${Math.min(100, Math.max(2, m.val))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== HOME COMMAND CENTER OVERVIEW (LEAGUE, MARKET, LIFE, FAME) ==================== */}
      {mode === 'HOME' ? (
        <div className="space-y-6">
          {/* Primary 2-Pillar Overview Grid: League Table + Market & Contract */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 1. MINI LEAGUE TABLE SNAPSHOT */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <LeagueBadge league={currentLeague} size="xs" />
                    <h3 className="text-sm font-extrabold text-slate-900 truncate">
                      ตารางลีก ({currentLeague?.short_name || 'League'})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('LEAGUE')}
                    className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center cursor-pointer shrink-0"
                  >
                    ดูทั้งหมด <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-100">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100">
                        <th className="py-2 px-2.5 text-center w-8">#</th>
                        <th className="py-2 px-2 text-left">สโมสร</th>
                        <th className="py-2 px-2 text-center">แข่ง</th>
                        <th className="py-2 px-2 text-center">ต่าง</th>
                        <th className="py-2 px-2.5 text-center text-slate-700">แต้ม</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {miniLeagueRows.map((row) => {
                        const rank = leagueTable.findIndex((r) => r.club_id === row.club_id) + 1;
                        const isMe = row.club_id === currentClub.id;
                        const clubObj = getClubById(row.club_id);
                        return (
                          <tr
                            key={row.club_id}
                            onClick={() => openClubProfile(row.club_id)}
                            title={`ดูโปรไฟล์ ${row.name}`}
                            className={`cursor-pointer transition-colors ${
                              isMe ? 'bg-emerald-50/80 font-bold' : 'hover:bg-slate-50/80'
                            }`}
                          >
                            <td className="py-2 px-2.5 text-center font-stat font-bold text-slate-600">
                              {rank}
                            </td>
                            <td className="py-2 px-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <ClubBadge club={clubObj} size="xs" />
                                <span className={`truncate max-w-[130px] ${isMe ? 'text-emerald-900' : 'text-slate-800'}`}>
                                  {row.name}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-2 text-center font-stat text-slate-500">{row.played}</td>
                            <td className="py-2 px-2 text-center font-stat text-slate-600">
                              {row.gd > 0 ? `+${row.gd}` : row.gd}
                            </td>
                            <td className="py-2 px-2.5 text-center font-stat font-extrabold text-slate-900">
                              {row.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mini Season Stats Strip */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center">
                <div className="rounded-xl bg-slate-50 py-2 px-1">
                  <p className="text-[10px] text-slate-400">นัด</p>
                  <p className="font-stat font-extrabold text-sm text-slate-900">
                    {player.season_stats.matches}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 py-2 px-1">
                  <p className="text-[10px] text-slate-400">ประตู</p>
                  <p className="font-stat font-extrabold text-sm text-emerald-700">
                    {player.season_stats.goals}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 py-2 px-1">
                  <p className="text-[10px] text-slate-400">แอสซิสต์</p>
                  <p className="font-stat font-extrabold text-sm text-slate-900">
                    {player.season_stats.assists}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 py-2 px-1">
                  <p className="text-[10px] text-slate-400">เรตติ้ง</p>
                  <p className="font-stat font-extrabold text-sm text-emerald-700">
                    {player.season_stats.avg_rating ? player.season_stats.avg_rating.toFixed(2) : '-'}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. TRANSFER MARKET & CONTRACT SNAPSHOT */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    
                    <h3 className="text-sm font-extrabold text-slate-900">ตลาด & สัญญา</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('MARKET')}
                    className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center cursor-pointer"
                  >
                    เข้าตลาด <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Window & Offers Status */}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs">
                  <span
                    className={`font-bold ${
                      windowInfo.isOpen ? 'text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    {windowInfo.isOpen ? '🟢 ตลาดซื้อขายเปิดอยู่' : '⚪ ตลาดปิดทำการ'}
                  </span>
                  <span className="font-stat font-extrabold text-slate-900">
                    {transferOffers.length + loanOffers.length} ข้อเสนอ
                  </span>
                </div>

                {/* Contract Summary */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] text-slate-400 font-semibold">ค่าเหนื่อย/สัปดาห์</p>
                    <p className="font-stat font-extrabold text-sm text-slate-900 mt-0.5 truncate">
                      {formatCurrency(activeContract?.gross_wage || 0, sym)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] text-slate-400 font-semibold">สัญญาคงเหลือ</p>
                    <p className="font-stat font-extrabold text-sm text-slate-900 mt-0.5">
                      {activeContract?.years_left ?? 1} ปี
                    </p>
                  </div>
                </div>

                {/* Top Scout Interest */}
                <div>
                  <p className="text-[11px] font-bold text-slate-500 mb-2 flex items-center gap-1.5">
                    
                    สโมสรที่ส่งแมวมองตามดู ({scoutInterest.length})
                  </p>
                  {scoutInterest.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3">
                      ยังไม่มีทีมจับตามอง — เร่งฟอร์มและค่าพลังเพื่อดึงดูดแมวมอง
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {scoutInterest.slice(0, 3).map((item) => (
                        <button
                          key={item.club_id}
                          type="button"
                          onClick={() => openClubProfile(item.club_id)}
                          title={`ดูโปรไฟล์ ${item.club.name}`}
                          className="w-full flex items-center justify-between gap-2 rounded-xl bg-slate-50 hover:bg-emerald-50/70 px-3 py-2 text-xs text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <ClubBadge club={item.club} size="xs" />
                            <span className="font-semibold text-slate-800 truncate">
                              {item.targetCountry?.flag || ''} {item.club.name}
                            </span>
                          </div>
                          <span className="font-stat font-extrabold text-emerald-700 shrink-0">
                            {item.interestScore}%
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* ==================== TRAINING TAB: FULL WEEKLY PLANNER / REHAB MODE ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-12">
          {isInjured ? (
            /* 3. INJURED STATE — REHAB MODE ONLY */
            <div className="bg-white rounded-2xl border-2 border-rose-300 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-rose-100">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
                      Injured State — Medical & Rehab Mode
                    </span>
                    <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                      {player.injury_info?.name || 'อาการบาดเจ็บกล้ามเนื้อ'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      ระดับความรุนแรง:{' '}
                      <strong className="text-rose-700">
                        {player.injury_info?.severityLabel || 'กำลังรักษา'}
                      </strong>
                      {player.injury_info?.permanentDrops && (
                        <span className="ml-2 text-rose-600 font-bold">
                          (ผลกระทบถาวร: Pace -2, Physical -2)
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-center">
                  <p className="text-[10px] font-bold text-rose-600 uppercase">เหลือเวลาพักฟื้น</p>
                  <p className="font-stat font-extrabold text-2xl text-rose-700">
                    {player.injury_weeks} <span className="text-xs font-sans font-semibold">สัปดาห์</span>
                  </p>
                </div>
              </div>

              {/* Locked Activities Visual */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 opacity-60">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center gap-3">
                  
                  <div className="text-xs">
                    <p className="font-bold text-slate-700">การฝึกซ้อม (ถูกล็อก)</p>
                    <p className="text-slate-400">งดซ้อมทุกชนิดจนกว่าจะหายขาด</p>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center gap-3">
                  
                  <div className="text-xs">
                    <p className="font-bold text-slate-700">การลงแข่งขัน (ถูกล็อก)</p>
                    <p className="text-slate-400">ทีมจะลงแข่งอัตโนมัติระหว่างคุณทำกายภาพ</p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRehab}
                className="w-full inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm py-3.5 px-6 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                
                <span>กายภาพบำบัด (Rehab) — ข้ามสัปดาห์และลดเวลาบาดเจ็บ 1 สัปดาห์</span>
              </button>
            </div>
          ) : (
            /* ACTIVE 2-COLUMN TRAINING CENTER: LIGHT SPORT-GAME BOARD (8) + STICKY CLIPBOARD (4) */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              {/* LEFT (8 cols): Bright Tactical Sport-Game Training Board */}
              <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-[#F4F6FA] border border-slate-200/90 p-3.5 space-y-3 shadow-sm text-slate-900">
                {/* 3 Activity Mode Tactile Console Tabs */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-200/75 border border-slate-300/60">
                  {[
                    {
                      id: 'TRAIN',
                      label: 'ฝึกซ้อม (Train)',
                      icon: Flame,
                      disabled: isGrounded,
                      activeCls:
                        'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white border-emerald-700 shadow-sm',
                      idleIconCls: 'text-emerald-600',
                    },
                    {
                      id: 'REST',
                      label: 'พักผ่อน (Rest)',
                      icon: Activity,
                      disabled: false,
                      activeCls:
                        'bg-gradient-to-b from-sky-500 to-sky-600 text-white border-sky-700 shadow-sm',
                      idleIconCls: 'text-sky-600',
                    },
                    {
                      id: 'STUDY',
                      label: isStudent ? 'ทบทวนบทเรียน' : 'จบมัธยมแล้ว',
                      icon: BookOpen,
                      disabled: !isStudent,
                      activeCls:
                        'bg-gradient-to-b from-indigo-500 to-indigo-600 text-white border-indigo-700 shadow-sm',
                      idleIconCls: 'text-indigo-600',
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = selectedActivityType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        disabled={tab.disabled}
                        onClick={() => setSelectedActivityType(tab.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border-b-2 text-xs font-extrabold tracking-wide transition-all ${
                          tab.disabled
                            ? 'border-transparent bg-slate-100 text-slate-400 cursor-not-allowed'
                            : active
                              ? `${tab.activeCls} cursor-pointer`
                              : 'border-transparent bg-white/80 text-slate-700 hover:bg-white cursor-pointer'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : tab.idleIconCls}`} />
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* LEFT CONTENT: TRAIN */}
                {selectedActivityType === 'TRAIN' && trainPreview && drillPreview && (
                  <div className="space-y-3">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-4 rounded-full bg-emerald-600" />
                          <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-slate-800">
                            {trainingMode === 'DRILL'
                              ? 'TRAINING DRILLS • เลือกโปรแกรมซ้อม (อัป 3 ค่าพร้อมกัน)'
                              : 'INDIVIDUAL FOCUS • ซ้อมเจาะจงรายค่า (24 ค่า)'}
                          </p>
                        </div>

                        {/* Mode Switcher: 8 Drill Programs vs 24 Individual Stats */}
                        <div className="inline-flex items-center rounded-lg bg-slate-200/80 p-0.5 border border-slate-300/60">
                          <button
                            type="button"
                            onClick={() => setTrainingMode('DRILL')}
                            className={`px-2.5 py-1 rounded-md text-[10.5px] font-extrabold transition-all cursor-pointer ${
                              trainingMode === 'DRILL'
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            โปรแกรมซ้อม (8)
                          </button>
                          <button
                            type="button"
                            onClick={() => setTrainingMode('INDIVIDUAL')}
                            className={`px-2.5 py-1 rounded-md text-[10.5px] font-extrabold transition-all cursor-pointer ${
                              trainingMode === 'INDIVIDUAL'
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            เจาะจงรายค่า (24)
                          </button>
                        </div>
                      </div>

                      {trainingMode === 'DRILL' ? (
                        /* REDESIGNED LIGHT SPORT-GAME DRILL CARDS (Colored Banner + Crisp Stat Tray) */
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {TRAINING_DRILLS.map((drill) => {
                            const selected = selectedDrillId === drill.id;
                            const isRecommended = drill.recommendedPositions.includes(player.position);

                            const DRILL_ICONS = {
                              FINISHING: Target,
                              SPRINT: Zap,
                              RONDO: Compass,
                              DRIBBLING: Footprints,
                              CROSSING: Send,
                              DEFENDING: Shield,
                              GYM: Dumbbell,
                              MENTAL: Crown,
                            };
                            const DrillIcon = DRILL_ICONS[drill.id] || Target;

                            const CARD_THEMES = {
                              rose: {
                                header: 'from-rose-500 to-pink-600',
                                ring: 'ring-2 ring-rose-500 border-rose-500 shadow-[0_6px_18px_rgba(244,63,94,0.22)]',
                                pill: 'bg-rose-50 text-rose-700 border-rose-200',
                                bar: 'bg-gradient-to-r from-rose-500 to-pink-500',
                              },
                              amber: {
                                header: 'from-amber-500 to-orange-500',
                                ring: 'ring-2 ring-amber-500 border-amber-500 shadow-[0_6px_18px_rgba(245,158,11,0.22)]',
                                pill: 'bg-amber-50 text-amber-800 border-amber-200',
                                bar: 'bg-gradient-to-r from-amber-500 to-orange-400',
                              },
                              emerald: {
                                header: 'from-emerald-500 to-teal-600',
                                ring: 'ring-2 ring-emerald-500 border-emerald-500 shadow-[0_6px_18px_rgba(16,185,129,0.22)]',
                                pill: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                                bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
                              },
                              teal: {
                                header: 'from-teal-500 to-cyan-600',
                                ring: 'ring-2 ring-teal-500 border-teal-500 shadow-[0_6px_18px_rgba(20,184,166,0.22)]',
                                pill: 'bg-teal-50 text-teal-800 border-teal-200',
                                bar: 'bg-gradient-to-r from-teal-500 to-cyan-400',
                              },
                              sky: {
                                header: 'from-sky-500 to-blue-600',
                                ring: 'ring-2 ring-sky-500 border-sky-500 shadow-[0_6px_18px_rgba(14,165,233,0.22)]',
                                pill: 'bg-sky-50 text-sky-800 border-sky-200',
                                bar: 'bg-gradient-to-r from-sky-500 to-blue-400',
                              },
                              indigo: {
                                header: 'from-indigo-500 to-blue-700',
                                ring: 'ring-2 ring-indigo-500 border-indigo-500 shadow-[0_6px_18px_rgba(99,102,241,0.22)]',
                                pill: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                                bar: 'bg-gradient-to-r from-indigo-500 to-blue-500',
                              },
                              orange: {
                                header: 'from-orange-500 to-red-500',
                                ring: 'ring-2 ring-orange-500 border-orange-500 shadow-[0_6px_18px_rgba(249,115,22,0.22)]',
                                pill: 'bg-orange-50 text-orange-800 border-orange-200',
                                bar: 'bg-gradient-to-r from-orange-500 to-amber-500',
                              },
                              violet: {
                                header: 'from-violet-500 to-purple-600',
                                ring: 'ring-2 ring-violet-500 border-violet-500 shadow-[0_6px_18px_rgba(139,92,246,0.22)]',
                                pill: 'bg-violet-50 text-violet-800 border-violet-200',
                                bar: 'bg-gradient-to-r from-violet-500 to-fuchsia-500',
                              },
                            };
                            const ct = CARD_THEMES[drill.accent] || CARD_THEMES.emerald;

                            return (
                              <button
                                key={drill.id}
                                type="button"
                                onClick={() => setSelectedDrillId(drill.id)}
                                className={`group text-left rounded-2xl overflow-hidden border bg-white transition-all cursor-pointer flex flex-col ${
                                  selected
                                    ? `${ct.ring} -translate-y-0.5`
                                    : 'border-slate-200/90 hover:border-slate-300 hover:-translate-y-0.5 shadow-2xs hover:shadow-sm'
                                }`}
                              >
                                {/* Sport-Game Gradient Header Banner */}
                                <div className={`relative px-2.5 py-2 bg-gradient-to-br ${ct.header} text-white overflow-hidden`}>
                                  
                                  <div className="relative flex items-center justify-between gap-1 mb-1">
                                    <span className="inline-flex items-center gap-1 text-[8.5px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-black/20 text-white backdrop-blur-xs">
                                      
                                      {drill.categoryLabel}
                                    </span>
                                    {selected ? (
                                      <span className="inline-flex items-center gap-0.5 text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-md bg-white text-slate-900 shadow-2xs">
                                        
                                        เลือก
                                      </span>
                                    ) : isRecommended ? (
                                      <span className="text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-300 text-slate-950 shadow-2xs">
                                        ★ แนะนำ
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="relative text-xs font-extrabold leading-tight truncate drop-shadow-2xs">
                                    {drill.name}
                                  </p>
                                  <p className="relative text-[8.5px] font-display font-bold uppercase tracking-wider text-white/80 truncate">
                                    {drill.enName}
                                  </p>
                                </div>

                                {/* Crisp Light Stat Tray (3 Sub-Attributes) */}
                                <div className="p-2.5 space-y-1.5 bg-white flex-1">
                                  {drill.targets.map(({ key }) => {
                                    const subMeta = SUB_ATTRIBUTE_META[key];
                                    const val = detailedAttrs[key] ?? 50;
                                    const prog = detailedProgress[key] ?? 0;
                                    return (
                                      <div key={key} className="space-y-0.5">
                                        <div className="flex items-center justify-between gap-1 text-[10px]">
                                          <span className="font-bold text-slate-700 truncate">
                                            {subMeta?.thai || key}
                                          </span>
                                          <span
                                            className={`font-stat font-extrabold text-[10.5px] px-1.5 py-0 rounded border leading-tight shrink-0 ${ct.pill}`}
                                          >
                                            {val}
                                          </span>
                                        </div>
                                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                          <div
                                            className={`h-full rounded-full ${ct.bar}`}
                                            style={{ width: `${Math.min(100, Math.round(prog * 100))}%` }}
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        /* LIGHT INDIVIDUAL FOCUS MODE: ALL 24 ATTRIBUTES (4 ROWS × 6 COLS) */
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {[
                              { id: 'ALL', label: 'ทั้งหมด (24)' },
                              { id: 'PHYSICAL', label: 'ร่างกาย (6)' },
                              { id: 'TECHNICAL', label: 'เทคนิค (12)' },
                              { id: 'MENTAL', label: 'จิตใจ (6)' },
                            ].map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setTrainCatFilter(cat.id)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                                  trainCatFilter === cat.id
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-1.5">
                            {SUB_ATTRIBUTE_LIST.filter(
                              (sub) => trainCatFilter === 'ALL' || sub.group === trainCatFilter
                            ).map((sub) => {
                              const key = sub.key;
                              const val = detailedAttrs[key] ?? 50;
                              const prog = detailedProgress[key] ?? 0;
                              const ageMult = getAgeMultiplier(player.age, sub.group);
                              const selected = focusStat === key;
                              const isPosKey = posMeta?.keyStats.includes(sub.parent);

                              const catStyle =
                                sub.group === 'PHYSICAL'
                                  ? {
                                      leftBar: 'border-l-amber-500',
                                      selectedCard: 'border-amber-500 bg-amber-50 ring-1 ring-amber-400/50 shadow-xs',
                                      numCls: 'text-amber-600',
                                      barCls: 'bg-amber-500',
                                      starCls: 'text-amber-500',
                                    }
                                  : sub.group === 'MENTAL'
                                    ? {
                                        leftBar: 'border-l-violet-500',
                                        selectedCard: 'border-violet-500 bg-violet-50 ring-1 ring-violet-400/50 shadow-xs',
                                        numCls: 'text-violet-600',
                                        barCls: 'bg-violet-500',
                                        starCls: 'text-violet-500',
                                      }
                                    : {
                                        leftBar: 'border-l-emerald-500',
                                        selectedCard: 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-400/50 shadow-xs',
                                        numCls: 'text-emerald-700',
                                        barCls: 'bg-emerald-500',
                                        starCls: 'text-emerald-600',
                                      };

                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => setFocusStat(key)}
                                  title={`${sub.thai} (${sub.label}) • XP ${prog.toFixed(2)}/1.00 • ตัวคูณวัย x${ageMult}`}
                                  className={`text-left px-2 py-1.5 rounded-xl border border-l-[3px] ${catStyle.leftBar} transition-all cursor-pointer ${
                                    selected
                                      ? catStyle.selectedCard
                                      : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-extrabold text-slate-900 truncate">
                                      {isPosKey && <span className={`${catStyle.starCls} mr-0.5`}>★</span>}
                                      {sub.thai}
                                    </span>
                                    <span className={`font-stat font-extrabold text-sm leading-none shrink-0 ${catStyle.numCls}`}>
                                      {val}
                                    </span>
                                  </div>
                                  <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${catStyle.barCls}`}
                                      style={{ width: `${Math.min(100, Math.round(prog * 100))}%` }}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between font-stat text-[9px] text-slate-400 mt-0.5">
                                    <span>x{ageMult}</span>
                                    <span>{prog.toFixed(2)}</span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 2. LIGHT TACTILE INTENSITY POWER SWITCHES */}
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="w-1.5 h-3.5 rounded-full bg-amber-500" />
                        <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-slate-800">
                          INTENSITY • ระดับความเข้มข้น
                        </p>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {Object.values(TRAINING_INTENSITIES).map((item) => {
                          const active = intensity === item.id;
                          const bars = item.id === 'LIGHT' ? 1 : item.id === 'NORMAL' ? 2 : 3;
                          const intStyle =
                            item.id === 'LIGHT'
                              ? {
                                  activeCls:
                                    'border-sky-500 bg-sky-50 ring-2 ring-sky-400/40 shadow-xs',
                                  barColor: 'bg-sky-500',
                                  multCls: 'bg-sky-500 text-white',
                                }
                              : item.id === 'NORMAL'
                                ? {
                                    activeCls:
                                      'border-amber-500 bg-amber-50 ring-2 ring-amber-400/40 shadow-xs',
                                    barColor: 'bg-amber-500',
                                    multCls: 'bg-amber-500 text-white',
                                  }
                                : {
                                    activeCls:
                                      'border-rose-500 bg-rose-50 ring-2 ring-rose-400/40 shadow-xs',
                                    barColor: 'bg-rose-500',
                                    multCls: 'bg-rose-500 text-white',
                                  };
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setIntensity(item.id)}
                              className={`text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                                active
                                  ? intStyle.activeCls
                                  : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-extrabold text-slate-900">{item.label}</span>
                                <span className={`font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${intStyle.multCls}`}>
                                  x{item.multiplier}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 mt-1.5">
                                <p className="font-stat text-[10px] font-semibold text-slate-500">
                                  ล้า +{item.fatigueDelta} | ฟิต {item.fitnessDelta}
                                </p>
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3].map((lvl) => (
                                    <span
                                      key={lvl}
                                      className={`w-2.5 h-1.5 rounded-xs ${
                                        lvl <= bars ? intStyle.barColor : 'bg-slate-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* LEFT CONTENT: REST */}
                {selectedActivityType === 'REST' && (
                  <div className="rounded-xl bg-sky-50 border border-sky-200 p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Activity className="w-5 h-5" />
                      </span>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900">
                          พักผ่อนและฟื้นฟูร่างกาย (Rest &amp; Recovery)
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          ลดความล้าสะสม ฟื้นฟูความฟิตและขวัญกำลังใจก่อนลงสนาม
                        </p>
                      </div>
                    </div>
                    {player.age >= 30 && (
                      <p className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                        หมายเหตุ: นักเตะวัย 30+ ร่างกายจะฟื้นความล้าช้าลง 20% ควรวางแผนพักสม่ำเสมอ
                      </p>
                    )}
                  </div>
                )}

                {/* LEFT CONTENT: STUDY */}
                {selectedActivityType === 'STUDY' && (
                  <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        
                      </span>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900">
                          ทบทวนบทเรียน &amp; ทำการบ้าน (Study)
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          รักษาผลการเรียนให้สูงกว่า 40 เพื่อไม่ให้ถูกสั่งงดซ้อม
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT (4 cols, sticky): LIVE TACTICAL CLIPBOARD & CONFIRM HUD */}
              <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-2xl pitch-hero border border-emerald-500/30 p-4 text-white shadow-md space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    
                    สรุปโปรแกรมรอบนี้
                  </span>
                  <span className="font-stat text-[11px] font-bold px-2 py-0.5 rounded bg-white/10 text-slate-200">
                    สิทธิ์ {actionsLeft}/2
                  </span>
                </div>

                {selectedActivityType === 'TRAIN' && trainPreview && drillPreview && (
                  <>
                    <div>
                      <p className="text-[10.5px] text-slate-300">
                        {trainingMode === 'DRILL' ? 'โปรแกรมการฝึกซ้อม (3 ค่าพร้อมกัน)' : 'โฟกัสการฝึกซ้อมรายค่า'}
                      </p>
                      <p className="font-display font-extrabold text-lg text-white leading-tight mt-0.5">
                        {trainingMode === 'DRILL'
                          ? drillPreview.drill.name
                          : SUB_ATTRIBUTE_META[focusStat]?.thai || ATTRIBUTE_META[focusStat]?.label}{' '}
                        <span className="text-emerald-400 text-sm">
                          ({TRAINING_INTENSITIES[intensity].shortLabel})
                        </span>
                      </p>
                    </div>

                    <div className="space-y-2">
                      {trainingMode === 'DRILL' ? (
                        <div className="rounded-xl bg-white/10 border border-white/10 p-2.5 space-y-2">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-slate-300 font-bold">ค่าพลังที่จะได้รับ XP</span>
                            <span className="font-stat font-extrabold text-emerald-300">
                              รวม +{drillPreview.totalXpGain.toFixed(2)} XP
                            </span>
                          </div>
                          {drillPreview.statBreakdown.map((item) => (
                            <div key={item.key} className="space-y-1">
                              <div className="flex items-center justify-between gap-1 text-xs">
                                <span className="font-bold text-white truncate">
                                  {item.thai}{' '}
                                  <span className="font-stat text-slate-300 font-semibold">
                                    ({item.currentStatVal})
                                  </span>
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-stat font-extrabold text-emerald-300">
                                    +{item.statGain.toFixed(2)}
                                  </span>
                                  {item.projectedLevelUps > 0 && (
                                    <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950">
                                      +{item.projectedLevelUps}!
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-emerald-400 transition-all"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.round((item.currentProgress + item.statGain) * 100)
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-white/10 border border-white/10 p-3 flex items-center justify-between">
                          <div>
                            <p className="text-[10px] text-slate-300">XP ที่ได้รับ</p>
                            <p className="font-stat font-extrabold text-xl text-emerald-300">
                              +{trainPreview.statGain.toFixed(2)}
                            </p>
                          </div>
                          {trainPreview.projectedLevelUps > 0 ? (
                            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950">
                              🎉 อัป +{trainPreview.projectedLevelUps} ทันที!
                            </span>
                          ) : (
                            <span className="font-stat text-xs font-bold text-slate-300">
                              {trainPreview.projectedProgress.toFixed(2)} / 1.00
                            </span>
                          )}
                        </div>
                      )}

                      {(() => {
                        const activePrev = trainingMode === 'DRILL' ? drillPreview : trainPreview;
                        return (
                          <>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="rounded-xl bg-white/10 border border-white/10 p-2.5">
                                <p className="text-[10px] text-slate-300">ความล้าที่เพิ่ม</p>
                                <p
                                  className={`font-stat font-extrabold text-lg mt-0.5 ${
                                    activePrev.projectedFatigue >= 80
                                      ? 'text-rose-400'
                                      : activePrev.projectedFatigue >= 60
                                        ? 'text-amber-300'
                                        : 'text-sky-300'
                                  }`}
                                >
                                  +{activePrev.fatigueDelta}
                                </p>
                                <p className="font-stat text-[10px] text-slate-400">
                                  {player.fatigue} → {activePrev.projectedFatigue}
                                </p>
                              </div>

                              <div className="rounded-xl bg-white/10 border border-white/10 p-2.5">
                                <p className="text-[10px] text-slate-300">โอกาสบาดเจ็บ</p>
                                <p
                                  className={`font-stat font-extrabold text-lg mt-0.5 ${
                                    activePrev.injuryRiskPct >= 15
                                      ? 'text-rose-400'
                                      : activePrev.injuryRiskPct >= 5
                                        ? 'text-amber-300'
                                        : 'text-emerald-300'
                                  }`}
                                >
                                  {activePrev.injuryRiskPct}%
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {activePrev.injuryRiskPct >= 15
                                    ? 'เสี่ยงสูงมาก!'
                                    : activePrev.injuryRiskPct >= 5
                                      ? 'เริ่มมีความเสี่ยง'
                                      : 'ปลอดภัย'}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5 text-[10px] font-stat text-slate-300 pt-0.5">
                              <span className="px-2 py-0.5 rounded bg-white/10">ศูนย์ฝึก x{activePrev.facilityBonus}</span>
                              <span className="px-2 py-0.5 rounded bg-white/10">ใจสู้ x{activePrev.determinationBonus}</span>
                              <span className="px-2 py-0.5 rounded bg-white/10">กำลังใจ x{activePrev.moraleBonus}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    {!activityCheck.allowed && (
                      <p className="text-xs text-rose-300 font-bold">{activityCheck.reason}</p>
                    )}

                    <button
                      type="button"
                      disabled={actionsLeft <= 0 || !activityCheck.allowed}
                      onClick={handleConfirmActivity}
                      className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                        actionsLeft <= 0 || !activityCheck.allowed
                          ? 'bg-white/15 text-slate-400 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                      }`}
                    >
                      
                      <span>
                        ยืนยันซ้อม{' '}
                        {trainingMode === 'DRILL'
                          ? drillPreview.drill.name
                          : SUB_ATTRIBUTE_META[focusStat]?.thai || ATTRIBUTE_META[focusStat]?.label}
                      </span>
                    </button>
                  </>
                )}

                {selectedActivityType === 'REST' && (
                  <>
                    <div>
                      <p className="text-[11px] text-slate-300">ฟื้นฟูร่างกาย</p>
                      <p className="font-display font-extrabold text-2xl text-white mt-0.5">
                        Rest &amp; Recovery
                      </p>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="rounded-xl bg-white/10 border border-white/10 p-3 flex items-center justify-between">
                        <span className="text-slate-300">ลดความล้า</span>
                        <span className="font-stat font-extrabold text-emerald-300">
                          {player.age >= 30 ? '-16 ถึง -24' : '-20 ถึง -30'}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white/10 border border-white/10 p-3 flex items-center justify-between">
                        <span className="text-slate-300">ความฟิต / กำลังใจ</span>
                        <span className="font-stat font-extrabold text-sky-300">+15 / +3</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={actionsLeft <= 0}
                      onClick={handleConfirmActivity}
                      className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold ${
                        actionsLeft <= 0
                          ? 'bg-white/15 text-slate-400 cursor-not-allowed'
                          : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                      }`}
                    >
                      <Activity className="w-4 h-4" />
                      <span>ยืนยันพักผ่อนฟื้นฟู</span>
                    </button>
                  </>
                )}

                {selectedActivityType === 'STUDY' && (
                  <>
                    <div>
                      <p className="text-[11px] text-slate-300">ทบทวนบทเรียน</p>
                      <p className="font-display font-extrabold text-2xl text-white mt-0.5">
                        Study Session
                      </p>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="rounded-xl bg-white/10 border border-white/10 p-3 flex items-center justify-between">
                        <span className="text-slate-300">ผลการเรียนเพิ่ม</span>
                        <span className="font-stat font-extrabold text-sky-300">+8 ถึง +12</span>
                      </div>
                      <div className="rounded-xl bg-white/10 border border-white/10 p-3 flex items-center justify-between">
                        <span className="text-slate-300">ความล้าเพิ่ม</span>
                        <span className="font-stat font-extrabold text-amber-300">+4</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={actionsLeft <= 0 || !activityCheck.allowed}
                      onClick={handleConfirmActivity}
                      className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold ${
                        actionsLeft <= 0 || !activityCheck.allowed
                          ? 'bg-white/15 text-slate-400 cursor-not-allowed'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                      }`}
                    >
                      
                      <span>ยืนยันทบทวนบทเรียน</span>
                    </button>
                  </>
                )}
              </aside>
            </div>
          )}
        </section>
        </div>
      )}
    </div>
  );
}
