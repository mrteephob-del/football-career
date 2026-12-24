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
  Dumbbell,
  Eye,
  Flame,
  Globe,
  GraduationCap,
  HeartPulse,
  Home,
  Lock,
  Newspaper,
  PiggyBank,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { ATTRIBUTE_META, POSITIONS, getClubById } from '../data/mockDatabase';
import {
  TRAINING_INTENSITIES,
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
import { useGame } from '../context/GameContext';
import { ClubBadge, StatusMeter } from './ui/StatHelpers';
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
    currencySymbol,
    performActivity,
    performRehabWeek,
    proceedWeekOrMatch,
    resolveWeeklyDilemma,
    playInternationalQualifier,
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
  const [focusStat, setFocusStat] = useState(() => posMeta?.keyStats?.[0] || 'shooting');
  const [intensity, setIntensity] = useState('NORMAL'); // 'LIGHT' | 'NORMAL' | 'INTENSE'
  const [feedback, setFeedback] = useState(null);

  const statProgress = useMemo(() => ensureStatProgress(player), [player]);
  const trainPreview = useMemo(() => {
    if (!player || !currentClub) return null;
    return calculateTrainingPreview(player, currentClub, focusStat, intensity);
  }, [player, currentClub, focusStat, intensity]);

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
    const outcome = performActivity({
      activityType: selectedActivityType,
      focusStat: selectedActivityType === 'TRAIN' ? focusStat : null,
      intensity: selectedActivityType === 'TRAIN' ? intensity : 'NORMAL',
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
    <div className="space-y-6">
      {/* International Break: World Cup Qualifier Call-Up Modal */}
      {state.pendingIntlCallUp && (
        <InternationalCallUpModal
          callUp={state.pendingIntlCallUp}
          onPlay={playInternationalQualifier}
          onDecline={declineInternationalCallUp}
        />
      )}

      {/* International Match Result Banner */}
      {state.lastIntlMatchResult && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between gap-3 text-emerald-900">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-emerald-600 shrink-0" />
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
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-xs sm:text-sm">
            <strong className="font-bold">ติดโทษแบน {player.suspended_weeks} นัด:</strong>{' '}
            คุณถูกห้ามลงสนามแข่งขันจากโทษใบแดงหรือสะสมใบเหลืองครบ 5 ใบ แต่ยังสามารถฝึกซ้อมและฟื้นฟูร่างกายประจำสัปดาห์ได้ตามปกติ
          </div>
        </div>
      )}

      {/* Grounded Alert */}
      {isGrounded && !isInjured && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3 text-amber-900">
          <GraduationCap className="w-5 h-5 text-amber-600 shrink-0" />
          <div className="text-xs sm:text-sm">
            <strong className="font-bold">พ่อแม่สั่งงดซ้อม ({player.grounded_weeks} สัปดาห์):</strong>{' '}
            ผลการเรียนต่ำกว่า 40! สัปดาห์นี้ทำได้เฉพาะ <strong>ทบทวนบทเรียน (Study)</strong> หรือ <strong>พักผ่อน (Rest)</strong>
          </div>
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
                  <CalendarDays className="w-3.5 h-3.5 text-emerald-300" />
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
                  <Dumbbell className="w-4 h-4 text-emerald-300" />
                  <span>ฝึกซ้อม ({actionsLeft}/2)</span>
                </button>
              )}
              {isInjured ? (
                <button
                  type="button"
                  onClick={handleRehab}
                  className="inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  <Stethoscope className="w-4 h-4" />
                  <span>กายภาพบำบัด (-1 สัปดาห์)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={proceedWeekOrMatch}
                  className="btn-game-primary inline-flex items-center justify-center gap-2 text-sm px-7 py-3.5 rounded-xl cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{currentFixture ? 'ลงสนามแข่งขัน' : 'จบสัปดาห์ถัดไป'}</span>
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
                    <Icon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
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
        <>
          {/* Detailed Load Management Indicator on TRAINING tab */}
          <section
            className={`rounded-2xl border p-4 sm:p-5 bg-white shadow-2xs ${
              loadStatus.zone === 'DANGER'
                ? 'border-rose-300 bg-rose-50/40'
                : loadStatus.zone === 'CAUTION'
                  ? 'border-amber-300 bg-amber-50/30'
                  : 'border-slate-200/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <BatteryWarning
                  className={`w-4 h-4 ${
                    loadStatus.zone === 'DANGER'
                      ? 'text-rose-600'
                      : loadStatus.zone === 'CAUTION'
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                  }`}
                />
                <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                  แถบความล้า (Load)
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    loadStatus.zone === 'DANGER'
                      ? 'bg-rose-100 text-rose-700'
                      : loadStatus.zone === 'CAUTION'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {loadStatus.label}
                </span>
              </div>

              <div className="flex items-center gap-3 font-stat text-xs">
                {player.fatigue >= 60 && (
                  <span
                    className={`font-bold ${
                      loadStatus.zone === 'DANGER' ? 'text-rose-600' : 'text-amber-700'
                    }`}
                  >
                    เสี่ยงเจ็บ: {currentNormalRisk}%
                  </span>
                )}
                <span className="font-extrabold text-base text-slate-900">
                  {player.fatigue}
                  <span className="text-xs font-normal text-slate-400"> / 100</span>
                </span>
              </div>
            </div>

            <div className="relative h-3 w-full rounded-full bg-slate-100 overflow-visible">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  loadStatus.zone === 'DANGER'
                    ? 'bg-rose-600'
                    : loadStatus.zone === 'CAUTION'
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                }`}
                style={{ width: `${Math.min(100, Math.max(2, player.fatigue))}%` }}
              />
              <div className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-amber-500/80" style={{ left: '60%' }} />
              <div className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-rose-600/80" style={{ left: '80%' }} />
            </div>
          </section>

          {/* Secondary Status Meters on TRAINING tab — Color-coded by metric */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatusMeter label="ความฟิต" value={player.fitness} icon={HeartPulse} dangerThreshold={45} accent="emerald" />
            <StatusMeter label="ขวัญกำลังใจ" value={player.morale} icon={Smile} dangerThreshold={40} accent="amber" />
            <StatusMeter label="ความเชื่อใจโค้ช" value={player.coach_trust} icon={ShieldCheck} dangerThreshold={35} accent="violet" />
            <StatusMeter label="ผลการเรียน" value={player.school_grade} icon={GraduationCap} dangerThreshold={isStudent ? 40 : null} accent="sky" />
          </section>
        </>
      )}

      {/* ==================== HOME COMMAND CENTER OVERVIEW (LEAGUE, MARKET, LIFE, FAME) ==================== */}
      {mode === 'HOME' ? (
        <div className="space-y-6">
          {/* Primary 3-Pillar Overview Grid: League Table + Market & Contract + Life & Wealth */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 1. MINI LEAGUE TABLE SNAPSHOT */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Trophy className="w-4 h-4 text-emerald-600 shrink-0" />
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
            <section className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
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
                    <Eye className="w-3.5 h-3.5 text-emerald-600" />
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

            {/* 3. DAILY LIFE & INVESTMENTS SNAPSHOT */}
            <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PiggyBank className="w-4 h-4 text-emerald-600 shrink-0" />
                    <h3 className="text-sm font-extrabold text-slate-900">ชีวิต & ลงทุน</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('LIFESTYLE')}
                    className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center cursor-pointer"
                  >
                    จัดการ <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded-xl bg-slate-900 text-white p-3.5">
                  <p className="text-[10px] text-slate-400 font-semibold uppercase">ทรัพย์สินสุทธิ (Net Worth)</p>
                  <p className="font-stat font-extrabold text-lg text-emerald-400 mt-0.5 truncate">
                    {formatCurrency(netWorth.totalNetWorth, sym)}
                  </p>
                  <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
                    <span>พอร์ตลงทุน</span>
                    {(player.age || 16) < ENDORSEMENT_MIN_AGE && netWorth.portfolioValue === 0 ? (
                      <span className="text-[10px] font-bold text-amber-300">ปลดล็อกอายุ 18+</span>
                    ) : (
                      <span className="font-stat font-bold text-white">
                        {formatCurrency(netWorth.portfolioValue, sym)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-500 inline-flex items-center gap-1">
                      <Home className="w-3.5 h-3.5 text-emerald-600" />
                      ที่อยู่อาศัย
                    </span>
                    <span className="font-bold text-slate-900 truncate">{currentHouse.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-500">ค่าครองชีพ</span>
                    <span className="font-stat font-bold text-rose-600">
                      -{formatCurrency(weeklyLivingCost, sym)}/wk
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-500">อุปกรณ์ & ทีมส่วนตัว</span>
                    <span className="font-stat font-bold text-slate-900">
                      {lifestyleState.ownedItems.length} รายการ
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200/70">
                    <span className="text-slate-500">โฆษณา & พรีเซ็นเตอร์</span>
                    {(player.age || 16) < ENDORSEMENT_MIN_AGE ? (
                      <span className="text-[11px] font-bold text-amber-600">ปลดล็อกอายุ 18+</span>
                    ) : endorsementState.pendingOffers.length > 0 ? (
                      <span className="text-[11px] font-extrabold text-emerald-700">
                        {endorsementState.pendingOffers.length} ดีลใหม่ • {endorsementState.activeDeals.length} แบรนด์
                      </span>
                    ) : (
                      <span className="font-stat font-bold text-slate-800">
                        {endorsementState.activeDeals.length} แบรนด์
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold">
                    XP +{Math.round(lifestyleBonuses.trainingXpBonus * 100)}%
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-sky-50 text-sky-800 font-bold">
                    ฟื้นล้า {lifestyleBonuses.fatigueBonus}/wk
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold">
                    ลดเจ็บ -{Math.round(lifestyleBonuses.injuryReduction * 100)}%
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Secondary Full-Width Row: National Team, Fame & Last Match */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* National Team & World Cup Card */}
            <button
              type="button"
              onClick={() => setActiveTab('NATIONAL')}
              className="w-full text-left bg-white hover:border-emerald-400 rounded-2xl border border-slate-200/80 p-4 shadow-2xs transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-xl shrink-0">
                  {ntStanding.nation.flag}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" />
                    ทีมชาติ{ntStanding.nation.name} • WC {getNextWorldCupYear(gameDate.endYear)}
                  </p>
                  <p className="text-xs font-extrabold text-slate-900 mt-0.5 truncate">
                    {ntStanding.statusLabel}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-stat font-extrabold text-xl text-emerald-700">
                  {ntStanding.selectionChance}%
                </p>
                <p className="text-[10px] text-slate-400">โอกาสติดทีมชาติ</p>
              </div>
            </button>

            {/* Reputation & Followers Card */}
            <button
              type="button"
              onClick={() => setActiveTab('PROFILE')}
              className="w-full text-left bg-white hover:border-violet-400 rounded-2xl border border-slate-200/80 p-4 shadow-2xs transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-bold text-violet-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  ผู้ติดตาม & ชื่อเสียง
                </p>
                <p className="font-stat font-extrabold text-xl text-slate-900 mt-0.5">
                  {formatFollowers(player.followers ?? 250)}{' '}
                  <span className="text-xs font-sans font-normal text-slate-400">ผู้ติดตาม</span>
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  {getReputationTier(player.reputation ?? 12).label}
                </span>
                <p className="font-stat text-[11px] font-bold text-slate-500 mt-1">
                  ชื่อเสียง {player.reputation ?? 12}/100
                </p>
              </div>
            </button>

            {/* Last Match Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between gap-3">
              {lastMatchSummary ? (
                <>
                  <div>
                    <p className="text-[11px] font-bold text-emerald-700">
                      ผลการแข่งขันล่าสุด (นัดที่ {lastMatchSummary.round})
                    </p>
                    <p className="font-stat font-extrabold text-lg text-slate-900 mt-0.5">
                      {lastMatchSummary.homeClub.short_name} {lastMatchSummary.homeScore} - {lastMatchSummary.awayScore}{' '}
                      {lastMatchSummary.awayClub.short_name}
                    </p>
                  </div>
                  {lastMatchSummary.played && (
                    <span className="font-stat text-xs font-extrabold px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      ★ {lastMatchSummary.matchRating?.toFixed(1) || '7.0'}
                    </span>
                  )}
                </>
              ) : (
                <div>
                  <p className="text-[11px] font-bold text-slate-500">ผลการแข่งขันล่าสุด</p>
                  <p className="text-xs text-slate-400 mt-1">ยังไม่ได้ลงสนามในฤดูกาลนี้</p>
                </div>
              )}
            </div>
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
                    <Stethoscope className="w-6 h-6" />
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
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold text-slate-700">การฝึกซ้อม (ถูกล็อก)</p>
                    <p className="text-slate-400">งดซ้อมทุกชนิดจนกว่าจะหายขาด</p>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center gap-3">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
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
                <Stethoscope className="w-4 h-4" />
                <span>กายภาพบำบัด (Rehab) — ข้ามสัปดาห์และลดเวลาบาดเจ็บ 1 สัปดาห์</span>
              </button>
            </div>
          ) : (
            /* ACTIVE WEEKLY PLANNER WITH LIVE PREVIEW */
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-5">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-base font-extrabold text-slate-900">
                      โปรแกรมประจำสัปดาห์ที่ {week}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {getAgePhaseLabel(player.age)} • ตัวคูณตามวัย: Physical{' '}
                    <strong className="font-stat text-slate-700">x{getAgeMultiplier(player.age, 'PHYSICAL')}</strong>, Technical{' '}
                    <strong className="font-stat text-slate-700">x{getAgeMultiplier(player.age, 'TECHNICAL')}</strong>, Mental{' '}
                    <strong className="font-stat text-slate-700">x{getAgeMultiplier(player.age, 'MENTAL')}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`font-stat text-xs font-bold px-3 py-1 rounded-full ${
                      actionsLeft > 0
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    เหลือสิทธิ์: {actionsLeft} / 2
                  </span>
                  {mode === 'TRAINING' && (
                    <button
                      type="button"
                      onClick={proceedWeekOrMatch}
                      className="inline-flex items-center gap-1.5 bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold px-4 py-1.5 rounded-full cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{currentFixture ? 'ลงแข่ง' : 'จบสัปดาห์'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 3 Activity Mode Tabs — Distinct Color per Mode */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    id: 'TRAIN',
                    label: 'ฝึกซ้อม (Train)',
                    icon: Flame,
                    disabled: isGrounded,
                    activeCls: 'border-emerald-600 bg-emerald-600 text-white shadow-xs',
                    idleIconCls: 'text-emerald-600',
                  },
                  {
                    id: 'REST',
                    label: 'พักผ่อน (Rest)',
                    icon: Activity,
                    disabled: false,
                    activeCls: 'border-sky-600 bg-sky-600 text-white shadow-xs',
                    idleIconCls: 'text-sky-600',
                  },
                  {
                    id: 'STUDY',
                    label: isStudent ? 'ทบทวนบทเรียน' : 'วัยเรียน (<18)',
                    icon: BookOpen,
                    disabled: !isStudent,
                    activeCls: 'border-indigo-600 bg-indigo-600 text-white shadow-xs',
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
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                        tab.disabled
                          ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                          : active
                            ? `${tab.activeCls} cursor-pointer`
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 cursor-pointer'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : tab.idleIconCls}`} />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB A: TRAIN (Focus Stat + Intensity + Live Preview) */}
              {selectedActivityType === 'TRAIN' && trainPreview && (
                <div className="space-y-4">
                  {/* Step 1: Pick Focus Stat — Color-coded by Category (Physical=Amber, Technical=Emerald, Mental=Violet) */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <p className="text-xs font-bold text-slate-700">
                        1. เลือกค่าพลังที่ต้องการโฟกัส (สะสม XP ครบ 1.00 = +1 พลังจริง)
                      </p>
                      <div className="flex items-center gap-2 text-[10px] font-bold">
                        <span className="inline-flex items-center gap-1 text-amber-600">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          Physical
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-600">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          Technical
                        </span>
                        <span className="inline-flex items-center gap-1 text-violet-600">
                          <span className="w-2 h-2 rounded-full bg-violet-500" />
                          Mental
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {STAT_KEYS.map((key) => {
                        const meta = ATTRIBUTE_META[key];
                        const val = player.attributes[key];
                        const prog = statProgress[key] ?? 0;
                        const ageMult = getAgeMultiplier(player.age, meta.category);
                        const selected = focusStat === key;
                        const isPosKey = posMeta?.keyStats.includes(key);

                        const catStyle =
                          meta.category === 'PHYSICAL'
                            ? {
                                leftBar: 'border-l-amber-500',
                                selectedCard: 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-400/40',
                                numCls: 'text-amber-600',
                                barCls: 'bg-amber-500',
                                tagCls: 'bg-amber-100/80 text-amber-800',
                              }
                            : meta.category === 'MENTAL'
                              ? {
                                  leftBar: 'border-l-violet-500',
                                  selectedCard: 'border-violet-500 bg-violet-50/70 ring-1 ring-violet-400/40',
                                  numCls: 'text-violet-600',
                                  barCls: 'bg-violet-500',
                                  tagCls: 'bg-violet-100/80 text-violet-800',
                                }
                              : {
                                  leftBar: 'border-l-emerald-500',
                                  selectedCard: 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-400/40',
                                  numCls: 'text-emerald-700',
                                  barCls: 'bg-emerald-500',
                                  tagCls: 'bg-emerald-100/80 text-emerald-800',
                                };

                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setFocusStat(key)}
                            className={`text-left p-2.5 rounded-xl border border-l-4 ${catStyle.leftBar} transition-all cursor-pointer ${
                              selected
                                ? catStyle.selectedCard
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-extrabold text-slate-900 truncate">
                                {meta.label}
                              </span>
                              <span className={`font-stat font-extrabold text-sm ${catStyle.numCls}`}>
                                {val}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[10px] mt-1">
                              <span className={`font-bold px-1.5 py-0.5 rounded ${catStyle.tagCls}`}>
                                {isPosKey ? '★ หลัก' : meta.category}
                              </span>
                              <span className="font-stat font-bold text-slate-500">x{ageMult}</span>
                            </div>
                            {/* Decimal XP progress bar */}
                            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${catStyle.barCls}`}
                                style={{ width: `${Math.min(100, Math.round(prog * 100))}%` }}
                              />
                            </div>
                            <p className="font-stat text-[9px] text-slate-400 mt-0.5 text-right">
                              XP {prog.toFixed(2)}/1.00
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Pick Intensity — Traffic Light Color Coding (Light=Sky, Normal=Amber, Intense=Rose) */}
                  <div>
                    <p className="text-xs font-bold text-slate-700 mb-2">2. เลือกระดับความเข้มข้น (Intensity)</p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {Object.values(TRAINING_INTENSITIES).map((item) => {
                        const active = intensity === item.id;
                        const intStyle =
                          item.id === 'LIGHT'
                            ? {
                                left: 'border-l-sky-500',
                                activeCls: 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-400/35',
                                multCls: 'bg-sky-100 text-sky-800',
                              }
                            : item.id === 'NORMAL'
                              ? {
                                  left: 'border-l-amber-500',
                                  activeCls: 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-400/35',
                                  multCls: 'bg-amber-100 text-amber-800',
                                }
                              : {
                                  left: 'border-l-rose-500',
                                  activeCls: 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-400/35',
                                  multCls: 'bg-rose-100 text-rose-800',
                                };
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setIntensity(item.id)}
                            className={`text-left p-3 rounded-xl border border-l-4 ${intStyle.left} transition-all cursor-pointer ${
                              active
                                ? intStyle.activeCls
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-extrabold text-slate-900">{item.label}</span>
                              <span className={`font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded ${intStyle.multCls}`}>
                                x{item.multiplier}
                              </span>
                            </div>
                            <p className="font-stat text-[10px] text-slate-500 mt-1.5">
                              ล้า +{item.fatigueDelta} | ฟิต {item.fitnessDelta}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 3: HIGH-CONTRAST DARK HUD TRAINING PREVIEW */}
                  <div className="rounded-xl pitch-hero border border-emerald-500/25 p-4 space-y-3 text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        คาดการณ์ผลลัพธ์ก่อนกดซ้อม (Preview)
                      </span>
                      <span className="font-stat text-[10px] text-slate-300">
                        ศูนย์ฝึก x{trainPreview.facilityBonus} • ใจสู้ x{trainPreview.determinationBonus} • กำลังใจ x{trainPreview.moraleBonus}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="rounded-xl bg-white/10 border border-white/10 p-3">
                        <p className="text-[10px] text-slate-300 font-semibold">
                          XP {ATTRIBUTE_META[focusStat]?.label}
                        </p>
                        <p className="font-stat font-extrabold text-lg text-emerald-300 mt-0.5">
                          +{trainPreview.statGain.toFixed(2)}
                        </p>
                        {trainPreview.projectedLevelUps > 0 ? (
                          <span className="inline-block mt-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-400 text-slate-950">
                            🎉 อัป +{trainPreview.projectedLevelUps} ทันที!
                          </span>
                        ) : (
                          <span className="block font-stat text-[10px] text-slate-300">
                            รวม {trainPreview.projectedProgress.toFixed(2)}/1.00
                          </span>
                        )}
                      </div>

                      <div className="rounded-xl bg-white/10 border border-white/10 p-3">
                        <p className="text-[10px] text-slate-300 font-semibold">ความล้าที่เพิ่ม</p>
                        <p
                          className={`font-stat font-extrabold text-lg mt-0.5 ${
                            trainPreview.projectedFatigue >= 80
                              ? 'text-rose-400'
                              : trainPreview.projectedFatigue >= 60
                                ? 'text-amber-300'
                                : 'text-sky-300'
                          }`}
                        >
                          +{trainPreview.fatigueDelta}
                        </p>
                        <span className="block font-stat text-[10px] text-slate-300">
                          {player.fatigue} → {trainPreview.projectedFatigue}/100
                        </span>
                      </div>

                      <div className="rounded-xl bg-white/10 border border-white/10 p-3">
                        <p className="text-[10px] text-slate-300 font-semibold">โอกาสบาดเจ็บ</p>
                        <p
                          className={`font-stat font-extrabold text-lg mt-0.5 ${
                            trainPreview.injuryRiskPct >= 15
                              ? 'text-rose-400'
                              : trainPreview.injuryRiskPct >= 5
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                          }`}
                        >
                          {trainPreview.injuryRiskPct}%
                        </p>
                        <span className="block text-[10px] text-slate-300">
                          {trainPreview.injuryRiskPct >= 15
                            ? 'เสี่ยงสูงมาก!'
                            : trainPreview.injuryRiskPct >= 5
                              ? 'เริ่มมีความเสี่ยง'
                              : 'ปลอดภัย'}
                        </span>
                      </div>
                    </div>

                    {!activityCheck.allowed && (
                      <p className="text-xs text-rose-600 font-semibold">{activityCheck.reason}</p>
                    )}

                    <button
                      type="button"
                      disabled={actionsLeft <= 0 || !activityCheck.allowed}
                      onClick={handleConfirmActivity}
                      className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
                        actionsLeft <= 0 || !activityCheck.allowed
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-[#059669] hover:bg-[#047857] text-white shadow-xs cursor-pointer'
                      }`}
                    >
                      <TrendingUp className="w-4 h-4" />
                      <span>
                        ยืนยันซ้อม {ATTRIBUTE_META[focusStat]?.label} ({TRAINING_INTENSITIES[intensity].shortLabel})
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB B: REST & RECOVERY */}
              {selectedActivityType === 'REST' && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-4">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">พักผ่อนและฟื้นฟูร่างกาย (Rest & Recovery)</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      แช่น้ำแข็ง ยืดกล้ามเนื้อ และพักผ่อนเต็มที่เพื่อลดความเสี่ยงบาดเจ็บและฟื้นความสดก่อนลงแข่ง
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                      <p className="text-[10px] text-slate-400 font-semibold">ลดความล้า</p>
                      <p className="font-stat font-extrabold text-base text-emerald-700 mt-0.5">
                        {player.age >= 30 ? '-16 ถึง -24' : '-20 ถึง -30'}
                      </p>
                      {player.age >= 30 && (
                        <span className="text-[9px] text-amber-600">วัย 30+ ฟื้นช้าลง 20%</span>
                      )}
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                      <p className="text-[10px] text-slate-400 font-semibold">ความฟิต</p>
                      <p className="font-stat font-extrabold text-base text-emerald-700 mt-0.5">+15</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                      <p className="text-[10px] text-slate-400 font-semibold">ขวัญกำลังใจ</p>
                      <p className="font-stat font-extrabold text-base text-sky-600 mt-0.5">+3</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={actionsLeft <= 0}
                    onClick={handleConfirmActivity}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
                      actionsLeft <= 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-[#059669] hover:bg-[#047857] text-white cursor-pointer'
                    }`}
                  >
                    <Activity className="w-4 h-4" />
                    <span>ยืนยันพักผ่อนและฟื้นฟูร่างกาย</span>
                  </button>
                </div>
              )}

              {/* TAB C: STUDY (Age < 18) */}
              {selectedActivityType === 'STUDY' && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-4">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">ทบทวนบทเรียน & ทำการบ้าน (Study)</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      สำหรับนักเตะวัยเรียน (อายุต่ำกว่า 18 ปี): ทุกสัปดาห์ที่ไม่ได้ทบทวน ผลการเรียนจะลดลง -2 หากต่ำกว่า 40 พ่อแม่จะสั่งงดซ้อม 1 สัปดาห์
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                      <p className="text-[10px] text-slate-400 font-semibold">ผลการเรียนปัจจุบัน</p>
                      <p className="font-stat font-extrabold text-base text-slate-900 mt-0.5">
                        {player.school_grade}/100
                      </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                      <p className="text-[10px] text-slate-400 font-semibold">ผลการเรียนเพิ่ม</p>
                      <p className="font-stat font-extrabold text-base text-sky-600 mt-0.5">+8 ถึง +12</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200/70 p-3">
                      <p className="text-[10px] text-slate-400 font-semibold">ความล้าเพิ่ม</p>
                      <p className="font-stat font-extrabold text-base text-amber-600 mt-0.5">+4</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={actionsLeft <= 0 || !activityCheck.allowed}
                    onClick={handleConfirmActivity}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
                      actionsLeft <= 0 || !activityCheck.allowed
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>ยืนยันทบทวนบทเรียน</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
        </div>
      )}
    </div>
  );
}
