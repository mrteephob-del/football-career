import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  getClubById,
  getCountryById,
  getLeagueById,
  getNationalityById,
  rollRandomRegionAndTrials,
} from '../data/mockDatabase';
import {
  hydrateCustomPackFromStorage,
  subscribeDatabaseChange,
} from '../data/databaseLoader';
import { createNewPlayer, clamp, calculateOVR } from '../engine/playerEngine';
import { processWeeklyActivity, ensureStatProgress } from '../engine/trainingEngine';
import {
  generateLeagueSchedule,
  initializeLeagueTable,
  getPlayerFixtureForWeek,
  updateLeagueTableWithRound,
  finalizePlayerMatch,
} from '../engine/matchEngine';
import {
  advanceWeek,
  generateAITopScorers,
  advanceAIScorersForRound,
  evaluateEndOfSeason,
  buildNextSeasonState,
  getGameDate,
  getSeasonTotalWeeks,
} from '../engine/calendarEngine';
import { SQUAD_STATUS_META, createInitialContract } from '../engine/contractEngine';
import {
  canHireAgent,
  generateTransferAndLoanOffers,
  getAgentById,
} from '../engine/transferEngine';
import { rollWeeklyDilemma } from '../engine/lifeEventEngine';
import {
  buyOrMoveHouse,
  clearPersonalStaffOnLeagueTransfer,
  convertPlayerFinancesForCountry,
  ensureLifestyleState,
  getLifestyleTier,
  purchaseLifestyleItem,
  purchaseShoppingItem,
  purchaseShoppingCart,
  investInProduct,
  withdrawFromProduct,
} from '../engine/lifestyleEngine';
import { ensureTrophies } from '../engine/awardsEngine';
import {
  ensureInternationalState,
  rollInternationalCallUp,
  simulateInternationalMatch,
  createWorldCupTournament,
  playWorldCupStep,
  WORLD_CUP_OUTCOME_LABELS,
} from '../engine/worldCupEngine';
import {
  calculateInterviewFameImpact,
  calculateMatchFameImpact,
  calculateMilestoneFameImpact,
  formatFollowerDelta,
} from '../engine/fameEngine';
import { getActiveDatabase } from '../data/databaseLoader';
import { signSaveState, verifySaveIntegrity } from '../lib/antiCheat';
import {
  createContinentalTournament,
  isClubEligibleForContinentalCup,
  simulateContinentalCupMatch,
} from '../engine/continentalCupEngine';
import {
  ENDORSEMENT_MIN_AGE,
  acceptBrandEndorsement,
  ensureEndorsementState,
  generateBrandOffers,
} from '../engine/sponsorshipEngine';
import {
  playCash,
  playLevelUp,
  playTrophyFanfare,
  playWhistleFullTime,
} from '../lib/soundEngine';
import {
  ensureDetailedAttributes,
  ensureDetailedStatProgress,
  syncCoreFromDetailed,
} from '../engine/detailedAttributes';
import {
  supabase,
  syncCareerToServer,
  loadCloudSave,
  deleteServerCareer,
  publishServerEvent,
  recordSeasonHistory,
} from '../lib/supabaseClient';
import {
  FIFA_WORLD_CUP_LOGO_URL,
  resolveContinentalCupLogoUrl,
  resolveNationalTeamLogoUrl,
} from '../data/packs/clubLogos';

const STORAGE_KEY = 'pitchpath_football_career_v1';
const THEME_STORAGE_KEY = 'pitchpath_ui_theme_v2';

function nationToClubShape(nation, isPlayerTeam = false) {
  if (!nation) return null;
  const logoUrl = resolveNationalTeamLogoUrl(nation.id);
  return {
    id: `NAT_${nation.id}`,
    name: `ทีมชาติ${nation.name}`,
    short_name: nation.id,
    primary_color: isPlayerTeam ? '#059669' : '#1E3A8A',
    reputation: nation.strength || 75,
    logo_url: logoUrl || null,
    tactic_style: 'BALANCED',
    isNationalTeam: true,
    flag: nation.flag || '🏳️',
  };
}

const DEFAULT_STATE = {
  phase: 'CREATION', // 'CREATION' | 'TRIALS' | 'DASHBOARD' | 'MATCH' | 'END_OF_SEASON' | 'WORLD_CUP'
  season: 1,
  week: 1,
  leagueId: 'ENG_YOUTH_1',
  clubLeagueOverrides: {}, // { [clubId]: leagueId } persisted across Promotion/Relegation!
  trialRegion: null, // { countryId, regionLabel, youthLeagueId, trialClubIds }
  player: null,
  schedule: null,
  leagueTable: [],
  aiScorers: [],
  weeklyActionsTaken: [],
  studiedThisWeek: false,
  newsFeed: [],
  lastMatchSummary: null,
  seasonSummary: null,
  failedTrialClubIds: [],
  pendingDilemma: null,
  pendingIntlCallUp: null,
  lastIntlMatchResult: null,
  lastCupMatchResult: null,
  activeMatchContext: null, // { type: 'CONTINENTAL_CUP'|'INTL_QUALIFIER'|'WORLD_CUP', title, shortBadge, competitionLogoUrl, allowDraw, homeClub, awayClub, opponentClub, isHome, roundLabel }
  activeWorldCup: null,
  continentalCup: null,
  transferOffers: [],
  loanOffers: [],
  lastSavedAt: null,
};

function migratePlayer(rawPlayer) {
  if (!rawPlayer) return null;
  const club = rawPlayer.club_id ? getClubById(rawPlayer.club_id) : null;
  const contract =
    rawPlayer.contract ??
    (club ? createInitialContract(club, rawPlayer.squad_role || 'U17') : null);

  return {
    ...rawPlayer,
    difficulty: rawPlayer.difficulty || 'REALISTIC',
    favorite_clubs: Array.isArray(rawPlayer.favorite_clubs) ? rawPlayer.favorite_clubs : [],
    stat_progress: ensureStatProgress(rawPlayer),
    lifestyle: ensureLifestyleState(rawPlayer),
    endorsements: ensureEndorsementState(rawPlayer),
    trophies: ensureTrophies(rawPlayer),
    international: ensureInternationalState(rawPlayer),
    injury_info: rawPlayer.injury_info ?? null,
    contract,
    agent_id: rawPlayer.agent_id ?? 'FAMILY',
    loan_from_club_id: rawPlayer.loan_from_club_id ?? null,
    transfer_listed: rawPlayer.transfer_listed ?? false,
    suspended_weeks: rawPlayer.suspended_weeks ?? 0,
    media_hype: rawPlayer.media_hype ?? 15,
    reputation: rawPlayer.reputation ?? 12,
    followers: rawPlayer.followers ?? 250,
    social_feed: Array.isArray(rawPlayer.social_feed) ? rawPlayer.social_feed : [],
    team_chemistry: rawPlayer.team_chemistry ?? 65,
    dilemma_cooldown: rawPlayer.dilemma_cooldown ?? 0,
    last_dilemma_id: rawPlayer.last_dilemma_id ?? null,
    recent_headlines: Array.isArray(rawPlayer.recent_headlines) ? rawPlayer.recent_headlines : [],
    detailed_attributes: ensureDetailedAttributes(rawPlayer),
    detailed_stat_progress: ensureDetailedStatProgress(rawPlayer),
    attributes: syncCoreFromDetailed(ensureDetailedAttributes(rawPlayer)),
    season_stats: {
      matches: 0,
      goals: 0,
      assists: 0,
      clean_sheets: 0,
      avg_rating: 0,
      rating_sum: 0,
      ...(rawPlayer.season_stats || {}),
      yellow_cards: rawPlayer.season_stats?.yellow_cards ?? 0,
    },
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.phase) {
      return DEFAULT_STATE;
    }

    // Anti-cheat: verify localStorage integrity signature; reject tampered plaintext edits
    const integrity = verifySaveIntegrity(parsed);
    if (!integrity.valid) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      return DEFAULT_STATE;
    }

    const wasMidMatch = parsed.phase === 'MATCH' || Boolean(parsed.activeMatchLock);
    const safePhase = parsed.phase === 'MATCH' ? 'DASHBOARD' : parsed.phase;
    let migratedPlayer = migratePlayer(parsed.player);

    // Anti-Save-Scum: mid-match reload incurs fair coach trust & morale penalty
    let extraNews = [];
    if (wasMidMatch && migratedPlayer) {
      migratedPlayer = {
        ...migratedPlayer,
        coach_trust: clamp((migratedPlayer.coach_trust ?? 50) - 4, 0, 100),
        morale: clamp((migratedPlayer.morale ?? 70) - 6, 0, 100),
      };
      extraNews = [
        {
          id: Date.now(),
          week: parsed.week || 1,
          season: parsed.season || 1,
          type: 'WARNING',
          text: 'ตรวจพบการรีเฟรชกลางแมตช์ (Anti-Save-Scum): ความเชื่อใจโค้ช -4, ขวัญกำลังใจ -6',
        },
      ];
    }

    const needsOfferMigration =
      (!Array.isArray(parsed.transferOffers) || !Array.isArray(parsed.loanOffers)) &&
      migratedPlayer?.club_id &&
      safePhase === 'DASHBOARD';
    const migratedOffers = needsOfferMigration
      ? generateTransferAndLoanOffers(
          migratedPlayer,
          getClubById(migratedPlayer.club_id),
          parsed.week || 1
        )
      : { transferOffers: [], loanOffers: [] };

    return {
      ...DEFAULT_STATE,
      ...parsed,
      player: migratedPlayer,
      phase: safePhase,
      activeMatchLock: null,
      newsFeed: [...extraNews, ...(Array.isArray(parsed.newsFeed) ? parsed.newsFeed : [])].slice(0, 20),
      pendingDilemma: parsed.pendingDilemma ?? null,
      transferOffers: Array.isArray(parsed.transferOffers)
        ? parsed.transferOffers
        : migratedOffers.transferOffers,
      loanOffers: Array.isArray(parsed.loanOffers)
        ? parsed.loanOffers
        : migratedOffers.loanOffers,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [state, setState] = useState(DEFAULT_STATE);
  const [activeTab, setActiveTab] = useState('HOME');
  const [dbVersion, setDbVersion] = useState(0);
  const [inspectedClubId, setInspectedClubId] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [sessionMode, setSessionMode] = useState(null); // null | 'GOOGLE' | 'GUEST'
  const [appScreen, setAppScreen] = useState('LOGIN'); // 'LOGIN' | 'SAVE_SELECT' | 'GAME'
  const [cloudSlotData, setCloudSlotData] = useState({
    loading: false,
    saveState: null,
    updatedAt: null,
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'
  const [lastCloudSyncedAt, setLastCloudSyncedAt] = useState(null);

  const openClubProfile = useCallback((clubId) => {
    if (clubId) setInspectedClubId(clubId);
  }, []);

  const closeClubProfile = useCallback(() => {
    setInspectedClubId(null);
  }, []);

  const fetchCloudSlot = useCallback(async (uid) => {
    if (!uid) {
      setCloudSlotData({ loading: false, saveState: null, updatedAt: null });
      return;
    }
    setCloudSlotData((prev) => ({ ...prev, loading: true }));
    try {
      const res = await loadCloudSave(uid);
      if (res.ok && res.saveState?.player) {
        setCloudSlotData({
          loading: false,
          saveState: res.saveState,
          updatedAt: res.updatedAt || res.saveState.lastSavedAt || null,
        });
        return;
      }
      // Fallback to local save cache only for authenticated Google user if Cloud slot is empty
      const localFallback = loadInitialState();
      if (localFallback?.player) {
        setCloudSlotData({
          loading: false,
          saveState: localFallback,
          updatedAt: localFallback.lastSavedAt || null,
        });
        return;
      }
      setCloudSlotData({ loading: false, saveState: null, updatedAt: null });
    } catch {
      setCloudSlotData({ loading: false, saveState: null, updatedAt: null });
    }
  }, []);

  // Subscribe to Supabase Auth session
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data?.session?.user || null;
      setAuthUser(user);
      if (user) {
        setSessionMode('GOOGLE');
        setAppScreen((prev) => (prev === 'LOGIN' ? 'SAVE_SELECT' : prev));
        fetchCloudSlot(user.id);
      }
      setAuthLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user || null;
      setAuthUser(user);
      if (user) {
        setSessionMode('GOOGLE');
        setAppScreen((prev) => (prev === 'LOGIN' ? 'SAVE_SELECT' : prev));
        fetchCloudSlot(user.id);
      }
    });
    return () => {
      active = false;
      sub?.subscription?.unsubscribe?.();
    };
  }, [fetchCloudSlot]);
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      return 'dark'; // Default to Stadium Night Game Mode!
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const unsub = subscribeDatabaseChange(() => {
      setDbVersion((v) => v + 1);
    });
    hydrateCustomPackFromStorage().catch(() => {});
    return unsub;
  }, []);

  // Only persist save to localStorage when signed in with Google (Guest mode NEVER saves)
  useEffect(() => {
    if (sessionMode !== 'GOOGLE' || !authUser?.id) return;
    try {
      if (state.player) {
        const isModded = Boolean(state.isModded || getActiveDatabase()?.isCustom);
        const toSave = signSaveState({
          ...state,
          isModded,
          lastSavedAt: new Date().toISOString(),
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      }
    } catch {
      // Ignore storage quota issues silently
    }
  }, [state, sessionMode, authUser?.id]);

  const currentClub = useMemo(
    () =>
      state.player?.club_id
        ? getClubById(state.player.club_id, state.clubLeagueOverrides)
        : null,
    [state.player?.club_id, state.clubLeagueOverrides, dbVersion]
  );

  const currentLeague = useMemo(
    () => getLeagueById(state.leagueId),
    [state.leagueId, dbVersion]
  );

  const currentCountry = useMemo(
    () =>
      getCountryById(
        currentLeague?.country_id ||
          state.trialRegion?.countryId ||
          state.player?.nationality_id ||
          'ENG'
      ),
    [currentLeague?.country_id, state.trialRegion?.countryId, state.player?.nationality_id, dbVersion]
  );

  const currencySymbol = currentCountry?.currency_symbol || '£';

  const totalSeasonWeeks = useMemo(
    () => getSeasonTotalWeeks(state.leagueId),
    [state.leagueId, dbVersion]
  );

  const gameDate = useMemo(
    () => getGameDate(state.season, state.week, totalSeasonWeeks),
    [state.season, state.week, totalSeasonWeeks]
  );

  const currentFixture = useMemo(() => {
    if (!state.schedule || !state.player?.club_id) return null;
    return getPlayerFixtureForWeek(state.schedule, state.week, state.player.club_id);
  }, [state.schedule, state.week, state.player?.club_id, dbVersion]);

  // Auto-seed Continental Cup (e.g. UCL) if player is already at an eligible Div 1 powerhouse club
  useEffect(() => {
    if (
      state.phase !== 'DASHBOARD' ||
      !state.player ||
      !currentClub ||
      !currentLeague ||
      state.continentalCup?.season === state.season
    ) {
      return;
    }
    if (isClubEligibleForContinentalCup(currentClub, currentLeague, null)) {
      const tourney = createContinentalTournament({
        club: currentClub,
        league: currentLeague,
        season: state.season,
        seasonLabel: gameDate.seasonLabel,
      });
      if (tourney) {
        setState((prev) =>
          prev.continentalCup?.season === prev.season ? prev : { ...prev, continentalCup: tourney }
        );
      }
    }
  }, [state.phase, state.season, state.continentalCup?.season, currentClub?.id, currentLeague?.id, gameDate.seasonLabel]);

  const continentalCupReadyRound = useMemo(() => {
    const cup = state.continentalCup;
    if (!cup || cup.status !== 'ACTIVE') return null;
    const round = cup.rounds?.[cup.currentRoundIndex];
    if (!round || round.played) return null;
    return state.week >= round.unlockWeek ? round : null;
  }, [state.continentalCup, state.week]);

  const createPlayer = useCallback((formData) => {
    const regionRoll = rollRandomRegionAndTrials();
    const player = createNewPlayer({
      ...formData,
      region_country_id: regionRoll.countryId,
    });
    const nat = getNationalityById(player.nationality_id);
    const startDate = getGameDate(1, 1);

    setState({
      ...DEFAULT_STATE,
      phase: 'TRIALS',
      leagueId: regionRoll.youthLeagueId,
      trialRegion: {
        countryId: regionRoll.countryId,
        regionLabel: regionRoll.regionLabel,
        youthLeagueId: regionRoll.youthLeagueId,
        trialClubIds: regionRoll.trialClubIds,
      },
      player,
      newsFeed: [
        {
          id: Date.now(),
          week: 1,
          season: 1,
          date: startDate.formatted,
          type: 'INFO',
          text: `🌍 [${startDate.formatted}] ${player.name} (${nat.flag} ${nat.name}) ถูกสุ่มเข้าสู่ภูมิภาค ${regionRoll.regionLabel} — มี ${regionRoll.trialClubIds.length} สโมสรเปิดรับคัดตัวรอบนี้!`,
        },
      ],
      lastSavedAt: new Date().toISOString(),
    });
    setActiveTab('HOME');
  }, []);

  const updatePlayerAvatar = useCallback((nextAvatar) => {
    setState((prev) => {
      if (!prev.player) return prev;
      return {
        ...prev,
        player: {
          ...prev.player,
          avatar: nextAvatar,
        },
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const signTrialContract = useCallback((club, trialResult) => {
    playTrophyFanfare();
    setState((prev) => {
      if (!prev.player) return prev;
      const leagueId = club.league_id;
      const schedule = generateLeagueSchedule(leagueId);
      const leagueTable = initializeLeagueTable(leagueId);
      const aiScorers = generateAITopScorers(leagueId, club.id);

      const updatedPlayer = {
        ...prev.player,
        club_id: club.id,
        squad_role: 'U17',
        contract: createInitialContract(club, 'U17'),
        coach_trust: trialResult.initialCoachTrust,
        morale: clamp(prev.player.morale + 12, 0, 100),
        fatigue: 15,
        fitness: 90,
      };

      const { transferOffers, loanOffers } = generateTransferAndLoanOffers(updatedPlayer, club, 1);
      const clubCountry = getCountryById(
        getLeagueById(leagueId)?.country_id || updatedPlayer.nationality_id || 'ENG'
      );
      const sym = clubCountry?.currency_symbol || '£';

      const newsItem = {
        id: Date.now(),
        week: 1,
        season: prev.season,
        type: 'SUCCESS',
        text: `✍️ เซ็นสัญญาเยาวชนชุด U17 กับ ${club.name} สำเร็จ! (คะแนนคัดตัว ${trialResult.totalScore}/100, เบี้ยเลี้ยง ${sym}${club.weekly_allowance.toLocaleString('th-TH')}/สัปดาห์)`,
      };

      return {
        ...prev,
        phase: 'DASHBOARD',
        week: 1,
        leagueId,
        player: updatedPlayer,
        schedule,
        leagueTable,
        aiScorers,
        weeklyActionsTaken: [],
        studiedThisWeek: false,
        failedTrialClubIds: [],
        pendingDilemma: null,
        transferOffers,
        loanOffers,
        newsFeed: [newsItem, ...prev.newsFeed].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    setActiveTab('HOME');
  }, []);

  const recordTrialFailure = useCallback((club, fatigueGain = 8) => {
    setState((prev) => {
      if (!prev.player) return prev;
      const nextFailed = prev.failedTrialClubIds.includes(club.id)
        ? prev.failedTrialClubIds
        : [...prev.failedTrialClubIds, club.id];

      const resetAll = nextFailed.length >= 4;

      return {
        ...prev,
        player: {
          ...prev.player,
          fatigue: clamp(prev.player.fatigue + fatigueGain, 0, 70),
          morale: clamp(prev.player.morale - 6, 30, 100),
        },
        failedTrialClubIds: resetAll ? [] : nextFailed,
        newsFeed: [
          {
            id: Date.now(),
            week: 1,
            season: prev.season,
            type: 'WARNING',
            text: resetAll
              ? `ไม่ผ่านคัดตัวครบทุกรอบ แต่สโมสรทั้งหมดเปิดคัดตัวรอบเสริมอีกครั้ง ลองใหม่อีกครั้ง!`
              : `ไม่ผ่านการคัดตัวกับ ${club.name} ลองสมัครคัดตัวกับสโมสรอื่นที่เหมาะกับสไตล์ของคุณ`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
      };
    });
  }, []);

  /**
   * Executes a weekly activity using `processWeeklyActivity(player, club, activityType, focusStat, intensity)`
   */
  const performActivity = useCallback(({ activityType, focusStat = null, intensity = 'NORMAL', drillId = null }) => {
    playLevelUp();
    let resultRef = null;
    setState((prev) => {
      if (!prev.player || prev.weeklyActionsTaken.length >= 2) {
        return prev;
      }
      const club = getClubById(prev.player.club_id);
      const outcome = processWeeklyActivity(prev.player, club, activityType, focusStat, intensity, drillId);
      resultRef = outcome;

      if (!outcome.success) return prev;

      const newsItem = {
        id: Date.now() + Math.random(),
        week: prev.week,
        season: prev.season,
        type: outcome.injuryOccurred ? 'DANGER' : outcome.levelUps > 0 ? 'SUCCESS' : 'INFO',
        text: outcome.logMessage,
      };

      const actionTag =
        activityType === 'TRAIN'
          ? drillId
            ? `DRILL_${drillId}_${intensity}`
            : `TRAIN_${focusStat}_${intensity}`
          : activityType;

      return {
        ...prev,
        player: outcome.updatedPlayer,
        weeklyActionsTaken: [...prev.weeklyActionsTaken, actionTag],
        studiedThisWeek: prev.studiedThisWeek || activityType === 'STUDY',
        newsFeed: [newsItem, ...prev.newsFeed].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resultRef;
  }, []);

  /**
   * Injured State: Rehab mode skips 1 week, decrements injury_weeks by 1,
   * recovers fatigue/fitness, and simulates any scheduled league round in the background.
   */
  const performRehabWeek = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.player.club_id || prev.player.injury_weeks <= 0) return prev;
      const club = getClubById(prev.player.club_id);
      const fixture = getPlayerFixtureForWeek(prev.schedule, prev.week, prev.player.club_id);

      let nextTable = prev.leagueTable;
      let nextAiScorers = prev.aiScorers;
      const logs = [];

      if (fixture) {
        const { updatedTable, roundResults } = updateLeagueTableWithRound(
          prev.leagueTable,
          fixture.allFixtures,
          prev.player.club_id,
          null // Simulate player's club match automatically while player is injured
        );
        nextTable = updatedTable;
        nextAiScorers = advanceAIScorersForRound(prev.aiScorers);
        const clubRes = roundResults.find((r) => r.isPlayerFixture);
        if (clubRes) {
          logs.push({
            id: Date.now() + 1,
            week: prev.week,
            season: prev.season,
            type: 'INFO',
            text: `🏟️ นัดที่ ${fixture.round} (ทีมลงแข่งขณะคุณพักฟื้น): ${fixture.homeClub.short_name} ${clubRes.homeScore} - ${clubRes.awayScore} ${fixture.awayClub.short_name}`,
          });
        }
      }

      // Extra Rehab recovery before advancing week
      const rehabPlayer = {
        ...prev.player,
        fatigue: clamp(prev.player.fatigue - 16, 0, 100),
        fitness: clamp(prev.player.fitness + 10, 15, 100),
      };

      const adv = advanceWeek({
        player: rehabPlayer,
        club,
        currentWeek: prev.week,
        studiedThisWeek: prev.studiedThisWeek,
      });

      logs.unshift({
        id: Date.now(),
        week: prev.week,
        season: prev.season,
        type: adv.updatedPlayer.injury_weeks === 0 ? 'SUCCESS' : 'INFO',
        text:
          adv.updatedPlayer.injury_weeks === 0
            ? '🏥 กายภาพบำบัดครบกำหนด! คุณหายบาดเจ็บพร้อมกลับมาลงซ้อมสัปดาห์หน้าแล้ว'
            : `🏥 กายภาพบำบัด (Rehab) — พักฟื้นผ่านไป 1 สัปดาห์ (เหลืออีก ${adv.updatedPlayer.injury_weeks} สัปดาห์)`,
      });

      adv.events.forEach((msg, idx) => {
        if (!msg.includes('หายบาดเจ็บ')) {
          logs.push({
            id: Date.now() + 10 + idx,
            week: prev.week,
            season: prev.season,
            type: msg.includes('📚') ? 'WARNING' : 'INFO',
            text: msg,
          });
        }
      });

      if (adv.seasonEnded) {
        const evaluation = evaluateEndOfSeason({
          player: adv.updatedPlayer,
          club,
          leagueTable: nextTable,
          aiScorers: nextAiScorers,
          seasonNumber: prev.season,
          clubLeagueOverrides: prev.clubLeagueOverrides || {},
        });

        return {
          ...prev,
          phase: 'END_OF_SEASON',
          player: adv.updatedPlayer,
          leagueTable: nextTable,
          aiScorers: nextAiScorers,
          weeklyActionsTaken: [],
          studiedThisWeek: false,
          pendingDilemma: null,
          transferOffers: [],
          loanOffers: [],
          seasonSummary: evaluation,
          newsFeed: [...logs, ...prev.newsFeed].slice(0, 20),
          lastSavedAt: new Date().toISOString(),
        };
      }

      const nextDilemma = rollWeeklyDilemma(adv.updatedPlayer, club, adv.nextWeek, prev.season);
      const { transferOffers, loanOffers } = generateTransferAndLoanOffers(
        adv.updatedPlayer,
        club,
        adv.nextWeek
      );

      return {
        ...prev,
        week: adv.nextWeek,
        player: adv.updatedPlayer,
        leagueTable: nextTable,
        aiScorers: nextAiScorers,
        weeklyActionsTaken: [],
        studiedThisWeek: false,
        pendingDilemma: nextDilemma,
        transferOffers,
        loanOffers,
        newsFeed: [...logs, ...prev.newsFeed].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const proceedWeekOrMatch = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.player.club_id) return prev;
      // Injured players must advance via Rehab mode
      if (prev.player.injury_weeks > 0) return prev;

      const fixture = getPlayerFixtureForWeek(prev.schedule, prev.week, prev.player.club_id);

      if (fixture) {
        return {
          ...prev,
          phase: 'MATCH',
          activeMatchLock: {
            season: prev.season,
            week: prev.week,
            round: fixture.round,
          },
        };
      }

      const club = getClubById(prev.player.club_id);
      const adv = advanceWeek({
        player: prev.player,
        club,
        currentWeek: prev.week,
        studiedThisWeek: prev.studiedThisWeek,
      });

      const newLogs = adv.events.map((msg, i) => ({
        id: Date.now() + i,
        week: prev.week,
        season: prev.season,
        type: msg.includes('📚') ? 'WARNING' : 'INFO',
        text: msg,
      }));

      if (adv.seasonEnded) {
        const evaluation = evaluateEndOfSeason({
          player: adv.updatedPlayer,
          club,
          leagueTable: prev.leagueTable,
          aiScorers: prev.aiScorers,
          seasonNumber: prev.season,
          clubLeagueOverrides: prev.clubLeagueOverrides || {},
        });

        return {
          ...prev,
          phase: 'END_OF_SEASON',
          player: adv.updatedPlayer,
          weeklyActionsTaken: [],
          studiedThisWeek: false,
          pendingDilemma: null,
          transferOffers: [],
          loanOffers: [],
          seasonSummary: evaluation,
          newsFeed: [...newLogs, ...prev.newsFeed].slice(0, 20),
          lastSavedAt: new Date().toISOString(),
        };
      }

      const nextDilemma = rollWeeklyDilemma(adv.updatedPlayer, club, adv.nextWeek, prev.season);
      const nextDate = getGameDate(prev.season, adv.nextWeek);
      const nextIntlCallUp = rollInternationalCallUp(
        adv.updatedPlayer,
        prev.season,
        adv.nextWeek,
        nextDate.formatted
      );
      const { transferOffers, loanOffers } = generateTransferAndLoanOffers(
        adv.updatedPlayer,
        club,
        adv.nextWeek
      );

      return {
        ...prev,
        week: adv.nextWeek,
        player: adv.updatedPlayer,
        weeklyActionsTaken: [],
        studiedThisWeek: false,
        pendingDilemma: nextIntlCallUp ? null : nextDilemma,
        pendingIntlCallUp: nextIntlCallUp,
        transferOffers,
        loanOffers,
        newsFeed: [...newLogs, ...prev.newsFeed].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const completeMatch = useCallback(
    ({
      homeScore,
      awayScore,
      goals,
      assists,
      keyMomentsSuccess = 0,
      keyMomentsFail = 0,
      played,
      isStarter,
      minutesPlayed = null,
      fixture,
      yellowCards = 0,
      redCard = false,
      mentality = 'BALANCED',
      tacticFitScore = null,
      interviewOutcome = null,
      interviewSkippedScenario = null,
    }) => {
      setState((prev) => {
        if (!prev.player || !prev.player.club_id) return prev;
        const club = getClubById(prev.player.club_id);

        const matchOutcome = finalizePlayerMatch({
          player: prev.player,
          isHome: fixture.isHome,
          homeScore,
          awayScore,
          goals,
          assists,
          keyMomentsSuccess,
          keyMomentsFail,
          yellowCards,
          redCard,
          mentality,
          played,
          isStarter,
        });

        // Track cumulative season yellow cards (every 5th yellow triggers +1 match suspension)
        const prevYellows = matchOutcome.updatedPlayer.season_stats?.yellow_cards ?? 0;
        const addedYellows = played ? yellowCards : 0;
        const addedReds = played && redCard ? 1 : 0;
        const addedMinutes = played ? (minutesPlayed ?? (isStarter ? 90 : 30)) : 0;
        const addedStarts = played && isStarter ? 1 : 0;
        const addedSubs = played && !isStarter ? 1 : 0;
        const addedWin = played && matchOutcome.result === 'WIN' ? 1 : 0;
        const addedDraw = played && matchOutcome.result === 'DRAW' ? 1 : 0;
        const addedLoss = played && matchOutcome.result === 'LOSS' ? 1 : 0;
        const addedKmOk = played ? keyMomentsSuccess : 0;
        const addedKmTotal = played ? keyMomentsSuccess + keyMomentsFail : 0;
        const matchRatingVal = played ? (matchOutcome.matchRating ?? 6.5) : 0;

        const nextYellows = prevYellows + addedYellows;
        const yellowBanTriggered =
          played && Math.floor(nextYellows / 5) > Math.floor(prevYellows / 5);
        const yellowSuspensionWeeks = yellowBanTriggered
          ? Math.floor(nextYellows / 5) - Math.floor(prevYellows / 5)
          : 0;
        const newlyEarnedSuspensions =
          (played ? matchOutcome.suspendedWeeks || 0 : 0) + yellowSuspensionWeeks;

        const prevSeasonStats = matchOutcome.updatedPlayer.season_stats || {};
        const prevCareerStats = matchOutcome.updatedPlayer.career_stats || {};
        const nextCareerMatches = prevCareerStats.matches || 0;
        const nextCareerRatingSum = Number(
          ((prevCareerStats.rating_sum || 0) + matchRatingVal).toFixed(2)
        );
        const nextCareerRatedMatches =
          (prevCareerStats.rated_matches || 0) + (played ? 1 : 0);

        // Apply complete match statistics (minutes, cards, starts/subs, W/D/L, career rating)
        let playerAfterMatch = {
          ...matchOutcome.updatedPlayer,
          season_stats: {
            ...prevSeasonStats,
            yellow_cards: nextYellows,
            red_cards: (prevSeasonStats.red_cards || 0) + addedReds,
            minutes_played: (prevSeasonStats.minutes_played || 0) + addedMinutes,
            starts: (prevSeasonStats.starts || 0) + addedStarts,
            sub_appearances: (prevSeasonStats.sub_appearances || 0) + addedSubs,
            wins: (prevSeasonStats.wins || 0) + addedWin,
            draws: (prevSeasonStats.draws || 0) + addedDraw,
            losses: (prevSeasonStats.losses || 0) + addedLoss,
            key_moments_success: (prevSeasonStats.key_moments_success || 0) + addedKmOk,
            key_moments_total: (prevSeasonStats.key_moments_total || 0) + addedKmTotal,
          },
          career_stats: {
            ...prevCareerStats,
            yellow_cards: (prevCareerStats.yellow_cards || 0) + addedYellows,
            red_cards: (prevCareerStats.red_cards || 0) + addedReds,
            minutes_played: (prevCareerStats.minutes_played || 0) + addedMinutes,
            starts: (prevCareerStats.starts || 0) + addedStarts,
            sub_appearances: (prevCareerStats.sub_appearances || 0) + addedSubs,
            wins: (prevCareerStats.wins || 0) + addedWin,
            draws: (prevCareerStats.draws || 0) + addedDraw,
            losses: (prevCareerStats.losses || 0) + addedLoss,
            key_moments_success: (prevCareerStats.key_moments_success || 0) + addedKmOk,
            key_moments_total: (prevCareerStats.key_moments_total || 0) + addedKmTotal,
            rating_sum: nextCareerRatingSum,
            rated_matches: nextCareerRatedMatches,
            avg_rating:
              nextCareerRatedMatches > 0
                ? Number((nextCareerRatingSum / nextCareerRatedMatches).toFixed(2))
                : nextCareerMatches > 0
                  ? prevCareerStats.avg_rating || 0
                  : 0,
          },
        };

        const activeLeague = getLeagueById(prev.leagueId);
        const matchFame = calculateMatchFameImpact({
          player: playerAfterMatch,
          club,
          league: activeLeague,
          played,
          rating: matchOutcome.matchRating ?? 6.5,
          goals,
          assists,
          isMotm: matchOutcome.isMotm,
          redCard,
          result: matchOutcome.result,
        });

        let interviewFame = { followersDelta: 0, reputationDelta: 0, socialNote: null };
        if (interviewOutcome) {
          interviewFame = calculateInterviewFameImpact({
            player: playerAfterMatch,
            club,
            league: activeLeague,
            scenario: interviewOutcome.scenario || 'STANDARD',
            choiceId: interviewOutcome.choiceId,
            skipped: false,
          });
        } else if (interviewSkippedScenario) {
          interviewFame = calculateInterviewFameImpact({
            player: playerAfterMatch,
            club,
            league: activeLeague,
            scenario: interviewSkippedScenario,
            skipped: true,
          });
        }

        const totalFollowersDelta = matchFame.followersDelta + interviewFame.followersDelta;
        const totalRepDelta = matchFame.reputationDelta + interviewFame.reputationDelta;
        const nextFollowers = Math.max(50, Math.round((playerAfterMatch.followers ?? 250) + totalFollowersDelta));
        const nextReputation = clamp((playerAfterMatch.reputation ?? 12) + totalRepDelta, 0, 100);

        const dateStr = getGameDate(prev.season, prev.week).formatted;
        const prevSocialFeed = Array.isArray(playerAfterMatch.social_feed) ? playerAfterMatch.social_feed : [];
        const newSocialItems = [];
        if (totalFollowersDelta !== 0 || matchFame.socialNote || interviewFame.socialNote) {
          newSocialItems.push({
            id: Date.now() + 8,
            date: dateStr,
            followersDelta: totalFollowersDelta,
            reputationDelta: totalRepDelta,
            note:
              interviewFame.socialNote ||
              matchFame.socialNote ||
              (totalFollowersDelta > 0
                ? `📱 ผลงานในเกมกับ ${fixture.opponentClub?.short_name || 'คู่แข่ง'} ดึงผู้ติดตามเพิ่ม ${formatFollowerDelta(totalFollowersDelta)}`
                : `📉 ยอดผู้ติดตามเปลี่ยน ${formatFollowerDelta(totalFollowersDelta)} หลังจบเกม`),
          });
        }

        playerAfterMatch = {
          ...playerAfterMatch,
          followers: nextFollowers,
          reputation: nextReputation,
          social_feed: [...newSocialItems, ...prevSocialFeed].slice(0, 12),
        };

        if (interviewOutcome) {
          const prevHeadlines = Array.isArray(playerAfterMatch.recent_headlines)
            ? playerAfterMatch.recent_headlines
            : [];
          const nextHeadlines = interviewOutcome.headline
            ? [
                {
                  id: Date.now() + 5,
                  week: prev.week,
                  season: prev.season,
                  headline: interviewOutcome.headline,
                  toneLabel: interviewOutcome.toneLabel || '',
                },
                ...prevHeadlines,
              ].slice(0, 10)
            : prevHeadlines;

          playerAfterMatch = {
            ...playerAfterMatch,
            coach_trust: clamp(
              (playerAfterMatch.coach_trust ?? 50) + (interviewOutcome.trustDelta || 0),
              0,
              100
            ),
            team_chemistry: clamp(
              (playerAfterMatch.team_chemistry ?? 65) + (interviewOutcome.chemistryDelta || 0),
              0,
              100
            ),
            media_hype: clamp(
              (playerAfterMatch.media_hype ?? 15) + (interviewOutcome.hypeDelta || 0),
              0,
              100
            ),
            morale: clamp(
              (playerAfterMatch.morale ?? 70) + (interviewOutcome.moraleDelta || 0),
              0,
              100
            ),
            recent_headlines: nextHeadlines,
          };
        }

        const { updatedTable, roundResults } = updateLeagueTableWithRound(
          prev.leagueTable,
          fixture.allFixtures,
          prev.player.club_id,
          { homeGoals: homeScore, awayGoals: awayScore }
        );

        const nextAiScorers = advanceAIScorersForRound(prev.aiScorers);

        const adv = advanceWeek({
          player: playerAfterMatch,
          club,
          currentWeek: prev.week,
          studiedThisWeek: prev.studiedThisWeek,
        });

        // Apply newly earned match suspension AFTER advanceWeek so it takes effect starting next week
        const finalPlayer =
          newlyEarnedSuspensions > 0
            ? {
                ...adv.updatedPlayer,
                suspended_weeks: (adv.updatedPlayer.suspended_weeks || 0) + newlyEarnedSuspensions,
              }
            : adv.updatedPlayer;

        const scoreLine = `${fixture.homeClub.short_name} ${homeScore} - ${awayScore} ${fixture.awayClub.short_name}`;
        const motmTag = matchOutcome.isMotm ? ' ⭐ MOTM!' : '';
        const matchLogText = played
          ? `⚽ นัดที่ ${fixture.round}: ${scoreLine} | เรตติ้ง ${matchOutcome.matchRating?.toFixed(1)}${motmTag} (${goals} ประตู, ${assists} แอสซิสต์)`
          : `🏟️ นัดที่ ${fixture.round}: ${scoreLine} (ไม่ได้ลงสนาม)`;

        const matchNews = [
          {
            id: Date.now() + 1,
            week: prev.week,
            season: prev.season,
            type:
              matchOutcome.isMotm || matchOutcome.result === 'WIN'
                ? 'SUCCESS'
                : matchOutcome.result === 'LOSS'
                  ? 'WARNING'
                  : 'INFO',
            text: matchLogText,
          },
        ];

        if (played && redCard) {
          matchNews.unshift({
            id: Date.now() + 3,
            week: prev.week,
            season: prev.season,
            type: 'DANGER',
            text: `🟥 โดนใบแดงไล่ออกในเกมกับ ${fixture.opponentClub?.short_name || 'คู่แข่ง'}! ติดโทษแบนห้ามลงสนาม 1 นัด`,
          });
        }

        if (yellowBanTriggered) {
          matchNews.unshift({
            id: Date.now() + 4,
            week: prev.week,
            season: prev.season,
            type: 'WARNING',
            text: `🟨 สะสมใบเหลืองครบ ${nextYellows} ใบในฤดูกาลนี้! ติดโทษแบนห้ามลงสนาม +1 นัด`,
          });
        }

        if (interviewOutcome?.headline) {
          matchNews.unshift({
            id: Date.now() + 6,
            week: prev.week,
            season: prev.season,
            type: 'INFO',
            text: `🎙️ พาดหัวสื่อ: ${interviewOutcome.headline}`,
          });
        }

        if (totalFollowersDelta !== 0) {
          matchNews.unshift({
            id: Date.now() + 7,
            week: prev.week,
            season: prev.season,
            type: totalFollowersDelta > 0 ? 'SUCCESS' : 'WARNING',
            text: `📱 โซเชียล: ผู้ติดตาม ${formatFollowerDelta(totalFollowersDelta)} (รวม ${nextFollowers.toLocaleString('en-US')}) ${
              totalRepDelta !== 0
                ? `| ชื่อเสียง ${totalRepDelta > 0 ? `+${totalRepDelta}` : totalRepDelta}`
                : ''
            }`,
          });
        }

        if (matchOutcome.injuryOccurred && matchOutcome.injuryResult) {
          const inj = matchOutcome.injuryResult;
          matchNews.unshift({
            id: Date.now() + 2,
            week: prev.week,
            season: prev.season,
            type: 'DANGER',
            text: `🚑 บาดเจ็บระหว่างแข่ง (${inj.severityLabel}): ${inj.injuryName} พัก ${inj.weeks} สัปดาห์!${
              inj.permanentDrops ? ' (Pace -2, Physical -2 ถาวร)' : ''
            }`,
          });
        }

        adv.events.forEach((msg, idx) => {
          matchNews.push({
            id: Date.now() + 10 + idx,
            week: prev.week,
            season: prev.season,
            type: msg.includes('📚') ? 'WARNING' : 'INFO',
            text: msg,
          });
        });

        const summary = {
          week: prev.week,
          round: fixture.round,
          homeClub: fixture.homeClub,
          awayClub: fixture.awayClub,
          homeScore,
          awayScore,
          goals,
          assists,
          played,
          yellowCards,
          redCard,
          mentality,
          tacticFitScore,
          interviewOutcome,
          matchRating: matchOutcome.matchRating,
          isMotm: matchOutcome.isMotm,
          trustDelta: matchOutcome.trustDelta + (interviewOutcome?.trustDelta || 0),
          moraleDelta: matchOutcome.moraleDelta + (interviewOutcome?.moraleDelta || 0),
          injuryOccurred: matchOutcome.injuryOccurred,
          injuryWeeks: matchOutcome.injuryWeeks,
          injuryResult: matchOutcome.injuryResult,
          result: matchOutcome.result,
          roundResults,
        };

        if (adv.seasonEnded) {
          const evaluation = evaluateEndOfSeason({
            player: finalPlayer,
            club,
            leagueTable: updatedTable,
            aiScorers: nextAiScorers,
            seasonNumber: prev.season,
            clubLeagueOverrides: prev.clubLeagueOverrides || {},
          });

          return {
            ...prev,
            phase: 'END_OF_SEASON',
            player: finalPlayer,
            leagueTable: updatedTable,
            aiScorers: nextAiScorers,
            weeklyActionsTaken: [],
            studiedThisWeek: false,
            pendingDilemma: null,
            transferOffers: [],
            loanOffers: [],
            activeMatchLock: null,
            lastMatchSummary: summary,
            seasonSummary: evaluation,
            newsFeed: [...matchNews, ...prev.newsFeed].slice(0, 20),
            lastSavedAt: new Date().toISOString(),
          };
        }

        const nextDilemma = rollWeeklyDilemma(finalPlayer, club, adv.nextWeek, prev.season);
        const nextDate = getGameDate(prev.season, adv.nextWeek);
        const nextIntlCallUp = rollInternationalCallUp(
          finalPlayer,
          prev.season,
          adv.nextWeek,
          nextDate.formatted
        );
        const { transferOffers, loanOffers } = generateTransferAndLoanOffers(
          finalPlayer,
          club,
          adv.nextWeek
        );

        return {
          ...prev,
          phase: 'DASHBOARD',
          week: adv.nextWeek,
          player: finalPlayer,
          leagueTable: updatedTable,
          aiScorers: nextAiScorers,
          weeklyActionsTaken: [],
          studiedThisWeek: false,
          pendingDilemma: nextIntlCallUp ? null : nextDilemma,
          pendingIntlCallUp: nextIntlCallUp,
          transferOffers,
          loanOffers,
          activeMatchLock: null,
          lastMatchSummary: summary,
          newsFeed: [...matchNews, ...prev.newsFeed].slice(0, 20),
          lastSavedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  const resolveWeeklyDilemma = useCallback((outcome) => {
    setState((prev) => {
      if (!prev.player || !outcome?.updatedPlayer) {
        return { ...prev, pendingDilemma: null };
      }
      const club = prev.player.club_id ? getClubById(prev.player.club_id) : null;
      const { transferOffers, loanOffers } = club
        ? generateTransferAndLoanOffers(outcome.updatedPlayer, club, prev.week)
        : { transferOffers: prev.transferOffers, loanOffers: prev.loanOffers };

      const newsItem = {
        id: Date.now() + Math.random(),
        week: prev.week,
        season: prev.season,
        type: outcome.wasRisky && !outcome.success ? 'WARNING' : 'INFO',
        text: outcome.logMessage || 'ดำเนินการเหตุการณ์ประจำสัปดาห์เรียบร้อย',
      };

      return {
        ...prev,
        player: outcome.updatedPlayer,
        pendingDilemma: null,
        transferOffers,
        loanOffers,
        newsFeed: [newsItem, ...prev.newsFeed].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const selectAgent = useCallback((agentId) => {
    setState((prev) => {
      if (!prev.player) return prev;
      const agent = getAgentById(agentId);
      if (!agent || agent.id === prev.player.agent_id) return prev;

      const check = canHireAgent(agent, prev.player);
      if (!check.eligible) return prev;

      const updatedPlayer = {
        ...prev.player,
        agent_id: agent.id,
        money: Math.max(0, Math.round((prev.player.money ?? 0) - check.effectiveFee)),
      };

      const club = updatedPlayer.club_id ? getClubById(updatedPlayer.club_id) : null;
      const { transferOffers, loanOffers } = club
        ? generateTransferAndLoanOffers(updatedPlayer, club, prev.week)
        : { transferOffers: prev.transferOffers, loanOffers: prev.loanOffers };
      const sym =
        getCountryById(
          (club?.league_id ? getLeagueById(club.league_id)?.country_id : null) ||
            updatedPlayer.nationality_id ||
            'THA'
        )?.currency_symbol || '฿';

      const feeText =
        check.effectiveFee > 0
          ? ` (ค่าธรรมเนียมแรกเข้า -${sym}${check.effectiveFee.toLocaleString('th-TH')})`
          : '';

      return {
        ...prev,
        player: updatedPlayer,
        transferOffers,
        loanOffers,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            type: 'SUCCESS',
            text: `🤝 เซ็นสัญญาร่วมงานกับเอเย่นต์ "${agent.name}"${feeText}`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const signContractDeal = useCallback((newContract) => {
    playTrophyFanfare();
    setState((prev) => {
      if (!prev.player || !newContract) return prev;
      const bonus = Math.max(0, Math.round(newContract.signing_bonus || 0));
      const updatedPlayer = {
        ...prev.player,
        contract: {
          ...newContract,
          club_id: prev.player.club_id ?? newContract.club_id,
          renewed_season: newContract.renewed_season ?? prev.season,
        },
        money: (prev.player.money ?? 0) + bonus,
        morale: clamp((prev.player.morale ?? 70) + 4, 0, 100),
      };

      const club = updatedPlayer.club_id ? getClubById(updatedPlayer.club_id) : null;
      const { transferOffers, loanOffers } = club
        ? generateTransferAndLoanOffers(updatedPlayer, club, prev.week)
        : { transferOffers: prev.transferOffers, loanOffers: prev.loanOffers };
      const sym =
        getCountryById(
          (club?.league_id ? getLeagueById(club.league_id)?.country_id : null) ||
            updatedPlayer.nationality_id ||
            'THA'
        )?.currency_symbol || '฿';

      const bonusText =
        bonus > 0 ? ` พร้อมโบนัสเซ็นสัญญา +${sym}${bonus.toLocaleString('th-TH')}` : '';

      return {
        ...prev,
        player: updatedPlayer,
        transferOffers,
        loanOffers,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            type: 'SUCCESS',
            text: `✍️ ต่อสัญญาใหม่กับ ${club?.name || 'สโมสร'} สำเร็จ! ค่าเหนื่อย ${sym}${(
              newContract.gross_wage || 0
            ).toLocaleString('th-TH')}/สัปดาห์ (${newContract.years_left || 1} ปี)${bonusText}`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const acceptTransferOffer = useCallback((offer) => {
    playTrophyFanfare();
    setState((prev) => {
      if (!prev.player || !offer?.club_id) return prev;
      const targetClub = getClubById(offer.club_id) || offer.club;
      if (!targetClub) return prev;

      if (authUser?.id) {
        publishServerEvent({
          userId: authUser.id,
          playerName: prev.player.name,
          nationalityId: prev.player.nationality_id,
          eventType: 'TRANSFER',
          headline: `ย้ายร่วมทัพ ${targetClub.name}${offer.isFavoriteClub ? ' (สโมสรในฝัน!)' : ''}`,
          clubId: targetClub.id,
          clubName: targetClub.name,
          season: prev.season,
        }).catch(() => {});
      }

      const prevLeague = getLeagueById(prev.leagueId);
      const prevCountryId =
        prevLeague?.country_id || prev.trialRegion?.countryId || prev.player.nationality_id || 'THA';
      const nextLeagueId = offer.league_id || targetClub.league_id;
      const nextLeague = getLeagueById(nextLeagueId);
      const nextCountryId = nextLeague?.country_id || targetClub.country_id || prevCountryId;
      const isSeniorLeague = nextLeague ? nextLeague.type === 'SENIOR' : nextLeagueId === 'THA_SENIOR_1';
      const nextSquadRole =
        offer.targetSquadRole ||
        (isSeniorLeague ? 'FIRST_TEAM' : prev.player.squad_role);
      const signingBonus = Math.max(0, Math.round(offer.contract?.signing_bonus || 0));
      const statusBaseline =
        SQUAD_STATUS_META[offer.contract?.squad_status]?.trustBaseline ?? 56;
      const sym = getCountryById(nextCountryId)?.currency_symbol || '฿';

      const transferFame = calculateMilestoneFameImpact(prev.player, 'TRANSFER', {
        clubRep: targetClub.reputation,
        isFavoriteClub: offer.isFavoriteClub,
      });

      const leagueChanged = nextLeagueId !== prev.leagueId;
      const fxRes = convertPlayerFinancesForCountry(prev.player, prevCountryId, nextCountryId);
      let workingPlayer = fxRes.updatedPlayer;
      let clearedStaffCount = 0;
      if (leagueChanged) {
        const staffRes = clearPersonalStaffOnLeagueTransfer(workingPlayer);
        workingPlayer = staffRes.updatedPlayer;
        clearedStaffCount = staffRes.clearedCount;
      }

      const updatedPlayer = {
        ...workingPlayer,
        club_id: targetClub.id,
        squad_role: nextSquadRole,
        loan_from_club_id: null,
        transfer_listed: false,
        contract: {
          ...offer.contract,
          club_id: targetClub.id,
          is_pro: isSeniorLeague,
        },
        money: (workingPlayer.money ?? 0) + signingBonus,
        followers: Math.max(50, Math.round((workingPlayer.followers ?? 250) + transferFame.followersDelta)),
        reputation: clamp((workingPlayer.reputation ?? 12) + transferFame.reputationDelta, 0, 100),
        coach_trust: statusBaseline,
        morale: clamp((workingPlayer.morale ?? 70) + (offer.isFavoriteClub ? 14 : 8), 0, 100),
        team_chemistry: 55,
      };

      const nextSchedule = leagueChanged ? generateLeagueSchedule(nextLeagueId) : prev.schedule;
      const nextLeagueTable = leagueChanged
        ? initializeLeagueTable(nextLeagueId)
        : prev.leagueTable;
      const nextAiScorers = leagueChanged
        ? generateAITopScorers(nextLeagueId, targetClub.id)
        : prev.aiScorers.map((s) => ({ ...s, isPlayerClub: s.club_id === targetClub.id }));

      const extraNotes = [];
      if (fxRes.converted) {
        extraNotes.push(
          `💱 แปลงเงินสดและพอร์ตการลงทุนเป็นสกุล ${sym} อัตโนมัติ (ยอดเงินสดหลังแปลง ${sym}${fxRes.newMoney.toLocaleString('th-TH')})`
        );
      }
      if (clearedStaffCount > 0) {
        extraNotes.push(
          `👥 ทีมงานส่วนตัวชุดเดิม (${clearedStaffCount} ตำแหน่ง) สิ้นสุดสัญญาหลังย้ายข้ามลีก — สามารถจ้างทีมงานใหม่ในลีกนี้ได้ทันที`
        );
      }

      return {
        ...prev,
        leagueId: nextLeagueId,
        player: updatedPlayer,
        schedule: nextSchedule,
        leagueTable: nextLeagueTable,
        aiScorers: nextAiScorers,
        transferOffers: [],
        loanOffers: [],
        newsFeed: [
          ...extraNotes.map((txt, idx) => ({
            id: Date.now() + idx + 1,
            week: prev.week,
            season: prev.season,
            type: 'INFO',
            text: txt,
          })),
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            type: 'SUCCESS',
            text: `🚨 OFFICIAL! ย้ายร่วมทัพ ${targetClub.name} ด้วยค่าตัว ${sym}${(
              offer.transferFee || 0
            ).toLocaleString('th-TH')} (โบนัสเซ็นสัญญา +${sym}${signingBonus.toLocaleString('th-TH')})`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const acceptLoanOffer = useCallback((offer) => {
    setState((prev) => {
      if (!prev.player || !offer?.club_id) return prev;
      const targetClub = getClubById(offer.club_id) || offer.club;
      if (!targetClub) return prev;

      const prevLeague = getLeagueById(prev.leagueId);
      const prevCountryId =
        prevLeague?.country_id || prev.trialRegion?.countryId || prev.player.nationality_id || 'THA';
      const nextLeagueId = offer.league_id || targetClub.league_id;
      const nextLeague = getLeagueById(nextLeagueId);
      const nextCountryId = nextLeague?.country_id || targetClub.country_id || prevCountryId;
      const parentClubId = offer.parent_club_id || prev.player.club_id;
      const leagueChanged = nextLeagueId !== prev.leagueId;

      const fxRes = convertPlayerFinancesForCountry(prev.player, prevCountryId, nextCountryId);
      let workingPlayer = fxRes.updatedPlayer;
      if (leagueChanged) {
        workingPlayer = clearPersonalStaffOnLeagueTransfer(workingPlayer).updatedPlayer;
      }

      const updatedPlayer = {
        ...workingPlayer,
        loan_from_club_id: parentClubId,
        club_id: targetClub.id,
        squad_role: offer.targetSquadRole || 'FIRST_TEAM',
        transfer_listed: false,
        contract: {
          ...offer.contract,
          club_id: targetClub.id,
          is_pro: true,
        },
        coach_trust: 62,
        morale: clamp((workingPlayer.morale ?? 70) + 6, 0, 100),
        team_chemistry: 58,
      };

      const nextSchedule = leagueChanged ? generateLeagueSchedule(nextLeagueId) : prev.schedule;
      const nextLeagueTable = leagueChanged
        ? initializeLeagueTable(nextLeagueId)
        : prev.leagueTable;
      const nextAiScorers = leagueChanged
        ? generateAITopScorers(nextLeagueId, targetClub.id)
        : prev.aiScorers.map((s) => ({ ...s, isPlayerClub: s.club_id === targetClub.id }));

      return {
        ...prev,
        leagueId: nextLeagueId,
        player: updatedPlayer,
        schedule: nextSchedule,
        leagueTable: nextLeagueTable,
        aiScorers: nextAiScorers,
        transferOffers: [],
        loanOffers: [],
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            type: 'SUCCESS',
            text: `🔄 ย้ายยืมตัวสู่ ${targetClub.name} จนจบฤดูกาล เพื่อเก็บประสบการณ์ลงตัวจริงชุดใหญ่!`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const toggleTransferList = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.player.club_id || prev.player.loan_from_club_id) return prev;
      const nextListed = !prev.player.transfer_listed;
      const updatedPlayer = {
        ...prev.player,
        transfer_listed: nextListed,
        coach_trust: nextListed
          ? clamp((prev.player.coach_trust ?? 50) - 12, 0, 100)
          : prev.player.coach_trust,
      };

      const club = getClubById(updatedPlayer.club_id);
      const { transferOffers, loanOffers } = generateTransferAndLoanOffers(
        updatedPlayer,
        club,
        prev.week
      );

      return {
        ...prev,
        player: updatedPlayer,
        transferOffers,
        loanOffers,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            type: nextListed ? 'WARNING' : 'INFO',
            text: nextListed
              ? '📋 ยื่นคำร้องขอย้ายทีมอย่างเป็นทางการ! แมวมองคู่แข่งเริ่มสนใจมากขึ้น (Coach Trust -12)'
              : '📋 ถอนชื่อออกจากบัญชีย้ายทีมและขออยู่สู้ต่อกับสโมสร',
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  // ==================== LIFESTYLE & INVESTMENT ACTIONS ====================
  const setLifestyleTier = useCallback((tierId) => {
    setState((prev) => {
      if (!prev.player) return prev;
      const tier = getLifestyleTier(tierId);
      const ls = ensureLifestyleState(prev.player);
      const updatedPlayer = {
        ...prev.player,
        lifestyle: {
          ...ls,
          tierId: tier.id,
        },
      };
      const dateStr = getGameDate(prev.season, prev.week).formatted;
      return {
        ...prev,
        player: updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: 'INFO',
            text: `🏠 ปรับระดับการใช้ชีวิตเป็น "${tier.name}" เรียบร้อยแล้ว`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const selectOrBuyHouse = useCallback((houseId) => {
    playCash();
    let resRef = { ok: false };
    setState((prev) => {
      if (!prev.player) return prev;
      const leagueCountryId =
        getLeagueById(prev.leagueId)?.country_id ||
        prev.trialRegion?.countryId ||
        prev.player.nationality_id ||
        'ENG';
      const outcome = buyOrMoveHouse(prev.player, houseId, leagueCountryId);
      resRef = outcome;
      if (!outcome.ok) return prev;

      const sym = getCountryById(leagueCountryId)?.currency_symbol || '£';
      const dateStr = getGameDate(prev.season, prev.week).formatted;
      const msg =
        outcome.action === 'BOUGHT'
          ? `🏡 ซื้อบ้านใหม่ "${outcome.house.name}" (-${sym}${outcome.price.toLocaleString('th-TH')}) และย้ายเข้าอยู่เรียบร้อย!`
          : `🏠 ย้ายเข้าพักอาศัยที่ "${outcome.house.name}" เรียบร้อยแล้ว`;

      return {
        ...prev,
        player: outcome.updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: outcome.action === 'BOUGHT' ? 'SUCCESS' : 'INFO',
            text: msg,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  const buyShoppingItem = useCallback((itemId) => {
    playCash();
    let resRef = { ok: false };
    setState((prev) => {
      if (!prev.player) return prev;
      const leagueCountryId =
        getLeagueById(prev.leagueId)?.country_id ||
        prev.trialRegion?.countryId ||
        prev.player.nationality_id ||
        'ENG';
      const outcome = purchaseShoppingItem(
        prev.player,
        itemId,
        leagueCountryId,
        prev.season,
        prev.week
      );
      resRef = outcome;
      if (!outcome.ok) return prev;

      const sym = getCountryById(leagueCountryId)?.currency_symbol || '£';
      const dateStr = getGameDate(prev.season, prev.week).formatted;
      return {
        ...prev,
        player: outcome.updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: 'SUCCESS',
            text: `🛒 ช้อปปิ้งซื้อ "${outcome.item.name}" (-${sym}${outcome.price.toLocaleString('th-TH')}) — ${outcome.item.effectText}`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  const checkoutShoppingCart = useCallback((cartItems) => {
    let resRef = { ok: false };
    setState((prev) => {
      if (!prev.player) return prev;
      const leagueCountryId =
        getLeagueById(prev.leagueId)?.country_id ||
        prev.trialRegion?.countryId ||
        prev.player.nationality_id ||
        'ENG';
      const outcome = purchaseShoppingCart(
        prev.player,
        cartItems,
        leagueCountryId,
        prev.season,
        prev.week
      );
      resRef = outcome;
      if (!outcome.ok) return prev;

      const sym = getCountryById(leagueCountryId)?.currency_symbol || '£';
      const dateStr = getGameDate(prev.season, prev.week).formatted;
      return {
        ...prev,
        player: outcome.updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: 'SUCCESS',
            text: `🛍️ สั่งซื้อสินค้า PitchMall ${outcome.totalItemsBought} ชิ้นสำเร็จ (-${sym}${outcome.totalSpent.toLocaleString('th-TH')})`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  const buyLifestyleItem = useCallback((itemId) => {
    playCash();
    let resRef = { ok: false };
    setState((prev) => {
      if (!prev.player) return prev;
      const activeLeague = getLeagueById(prev.leagueId);
      const leagueCountryId =
        activeLeague?.country_id ||
        prev.trialRegion?.countryId ||
        prev.player.nationality_id ||
        'ENG';
      const outcome = purchaseLifestyleItem(prev.player, itemId, leagueCountryId, activeLeague);
      resRef = outcome;
      if (!outcome.ok) return prev;

      const sym = getCountryById(leagueCountryId)?.currency_symbol || '£';
      const dateStr = getGameDate(prev.season, prev.week).formatted;
      return {
        ...prev,
        player: outcome.updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: 'SUCCESS',
            text: `🛍️ ซื้อ/อัปเกรด "${outcome.item.name}" (-${sym}${outcome.price.toLocaleString('th-TH')}) — ${outcome.item.effectText}`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  const investMoney = useCallback((productId, amount) => {
    let resRef = { ok: false };
    setState((prev) => {
      if (!prev.player) return prev;
      const leagueCountryId =
        getLeagueById(prev.leagueId)?.country_id ||
        prev.trialRegion?.countryId ||
        prev.player.nationality_id ||
        'ENG';
      const outcome = investInProduct(prev.player, productId, amount, leagueCountryId);
      resRef = outcome;
      if (!outcome.ok) return prev;

      const sym = getCountryById(leagueCountryId)?.currency_symbol || '£';
      const dateStr = getGameDate(prev.season, prev.week).formatted;
      return {
        ...prev,
        player: outcome.updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: 'SUCCESS',
            text: `📈 ลงทุนใน "${outcome.product.shortName}" จำนวน ${sym}${outcome.amount.toLocaleString('th-TH')} สำเร็จ`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  const withdrawInvestment = useCallback((productId, ratio = 1) => {
    let resRef = { ok: false };
    setState((prev) => {
      if (!prev.player) return prev;
      const leagueCountryId =
        getLeagueById(prev.leagueId)?.country_id ||
        prev.trialRegion?.countryId ||
        prev.player.nationality_id ||
        'ENG';
      const outcome = withdrawFromProduct(prev.player, productId, ratio);
      resRef = outcome;
      if (!outcome.ok) return prev;

      const sym = getCountryById(leagueCountryId)?.currency_symbol || '£';
      const dateStr = getGameDate(prev.season, prev.week).formatted;
      return {
        ...prev,
        player: outcome.updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: 'INFO',
            text: `💰 ถอนเงินลงทุนกลับเข้ากระเป๋า +${sym}${outcome.amount.toLocaleString('th-TH')}`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  // ==================== BRAND ENDORSEMENT & ADVERTISING ACTIONS (18+) ====================
  const acceptBrandOffer = useCallback((offerId) => {
    playCash();
    let resRef = { ok: false, reason: 'ไม่สามารถรับงานโฆษณาได้' };
    setState((prev) => {
      if (!prev.player) return prev;
      const club = prev.player.club_id ? getClubById(prev.player.club_id) : null;
      const league = club?.league_id ? getLeagueById(club.league_id) : getLeagueById(prev.leagueId);
      const countryId = league?.country_id || prev.player.nationality_id || 'ENG';
      const outcome = acceptBrandEndorsement(
        prev.player,
        offerId,
        countryId,
        prev.week,
        prev.season
      );
      resRef = outcome;
      if (!outcome.ok) return prev;

      const dateStr = getGameDate(prev.season, prev.week).formatted;
      const { offer, currencySymbol: sym } = outcome;
      const updatedPlayer = {
        ...outcome.updatedPlayer,
        social_feed: [
          {
            id: Date.now() + 14,
            date: dateStr,
            followersDelta: offer.followerBoost,
            reputationDelta: offer.repBonus,
            note: `🎬 เปิดตัวเป็นพรีเซ็นเตอร์ ${offer.brandName}! ผู้ติดตาม ${formatFollowerDelta(offer.followerBoost)}`,
          },
          ...(outcome.updatedPlayer.social_feed || []),
        ].slice(0, 12),
      };

      const msg =
        offer.dealType === 'AMBASSADOR'
          ? `🎬 เซ็นสัญญาแบรนด์แอมบาสเดอร์ "${offer.brandName}"! รับค่าเซ็น ${sym}${offer.signingFee.toLocaleString('th-TH')} + ${sym}${offer.weeklyFee.toLocaleString('th-TH')}/สัปดาห์ (${offer.durationWeeks} สัปดาห์)`
          : `🎬 ถ่ายทำโฆษณา "${offer.brandName}" สำเร็จ! รับค่าตัว ${sym}${offer.signingFee.toLocaleString('th-TH')} และผู้ติดตาม ${formatFollowerDelta(offer.followerBoost)}`;

      return {
        ...prev,
        player: updatedPlayer,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: dateStr,
            type: 'SUCCESS',
            text: msg,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  const declineBrandOffer = useCallback((offerId) => {
    setState((prev) => {
      if (!prev.player) return prev;
      const end = ensureEndorsementState(prev.player);
      return {
        ...prev,
        player: {
          ...prev.player,
          endorsements: {
            ...end,
            pendingOffers: end.pendingOffers.filter((o) => o.id !== offerId),
          },
        },
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const refreshBrandOffers = useCallback(() => {
    let resRef = { ok: false, reason: '' };
    setState((prev) => {
      if (!prev.player) return prev;
      if ((prev.player.age || 16) < ENDORSEMENT_MIN_AGE) {
        resRef = { ok: false, reason: 'ต้องมีอายุครบ 18 ปีบริบูรณ์จึงจะติดต่อรับงานโฆษณาได้' };
        return prev;
      }
      const end = ensureEndorsementState(prev.player);
      const refreshKey = `S${prev.season}W${prev.week}`;
      if (end.lastRefreshKey === refreshKey && end.pendingOffers.length > 0) {
        resRef = { ok: false, reason: 'คุณค้นหาดีลแบรนด์ใหม่ในสัปดาห์นี้ไปแล้ว รอสัปดาห์ถัดไปครับ' };
        return prev;
      }
      const club = prev.player.club_id ? getClubById(prev.player.club_id) : null;
      const league = club?.league_id ? getLeagueById(club.league_id) : getLeagueById(prev.leagueId);
      const countryId = league?.country_id || prev.player.nationality_id || 'ENG';
      const offers = generateBrandOffers(prev.player, countryId, prev.week, prev.season);
      resRef = { ok: true, count: offers.length };
      return {
        ...prev,
        player: {
          ...prev.player,
          endorsements: {
            ...end,
            pendingOffers: offers,
            lastOfferWeek: prev.week,
            lastRefreshKey: refreshKey,
          },
        },
        lastSavedAt: new Date().toISOString(),
      };
    });
    return resRef;
  }, []);

  // ==================== NATIONAL TEAM & WORLD CUP ACTIONS ====================
  const playInternationalQualifier = useCallback((approach = 'BALANCED') => {
    let matchResRef = null;
    setState((prev) => {
      if (!prev.player || !prev.pendingIntlCallUp) return prev;
      const callUp = prev.pendingIntlCallUp;
      const res = simulateInternationalMatch({
        player: prev.player,
        playerNation: callUp.playerNation,
        opponentNation: callUp.opponentNation,
        approach,
        stageLabel: 'ฟุตบอลโลกรอบคัดเลือก',
        allowDraw: true,
      });
      matchResRef = res;

      const intl = ensureInternationalState(prev.player);
      const ptsGain = res.won ? 3 : res.drew ? 1 : 0;
      const logEntry = {
        id: Date.now(),
        date: callUp.dateFormatted,
        season: prev.season,
        stage: 'รอบคัดเลือกฟุตบอลโลก',
        opponent: callUp.opponentNation.name,
        opponentFlag: callUp.opponentNation.flag,
        score: `${res.myGoals} - ${res.oppGoals}`,
        result: res.result,
        goals: res.playerGoals,
        assists: res.playerAssists,
        rating: res.rating,
      };

      const intlFame = calculateMilestoneFameImpact(prev.player, 'INTL_QUALIFIER', {
        won: res.won,
        goals: res.playerGoals,
      });

      const updatedPlayer = {
        ...prev.player,
        fatigue: clamp((prev.player.fatigue ?? 15) + res.fatigueGain, 0, 100),
        morale: clamp((prev.player.morale ?? 75) + res.moraleDelta, 0, 100),
        media_hype: clamp((prev.player.media_hype ?? 15) + res.hypeGain, 0, 100),
        followers: Math.max(50, Math.round((prev.player.followers ?? 250) + intlFame.followersDelta)),
        reputation: clamp((prev.player.reputation ?? 12) + intlFame.reputationDelta, 0, 100),
        social_feed: [
          {
            id: Date.now() + 9,
            date: callUp.dateFormatted,
            followersDelta: intlFame.followersDelta,
            reputationDelta: intlFame.reputationDelta,
            note: `🌍 ลงรับใช้ทีมชาติ${callUp.playerNation.name} (${res.myGoals}-${res.oppGoals} ${callUp.opponentNation.name}) ผู้ติดตาม ${formatFollowerDelta(intlFame.followersDelta)}!`,
          },
          ...(prev.player.social_feed || []),
        ].slice(0, 12),
        international: {
          ...intl,
          caps: intl.caps + 1,
          goals: intl.goals + res.playerGoals,
          assists: intl.assists + res.playerAssists,
          qualifiersPlayed: intl.qualifiersPlayed + 1,
          qualifierWins: intl.qualifierWins + (res.won ? 1 : 0),
          qualifierPoints: intl.qualifierPoints + ptsGain,
          lastCallUpSeason: prev.season,
          recentCapsLog: [logEntry, ...intl.recentCapsLog].slice(0, 12),
        },
      };

      return {
        ...prev,
        player: updatedPlayer,
        pendingIntlCallUp: null,
        lastIntlMatchResult: res,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            date: callUp.dateFormatted,
            type: res.won ? 'SUCCESS' : 'INFO',
            text: `🌍 ทีมชาติ${callUp.playerNation.name} ${res.myGoals}-${res.oppGoals} ${callUp.opponentNation.name} | เรตติ้ง ${res.rating.toFixed(1)} (${res.playerGoals}G ${res.playerAssists}A)`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    return matchResRef;
  }, []);

  const declineInternationalCallUp = useCallback(() => {
    setState((prev) => {
      if (!prev.pendingIntlCallUp) return prev;
      return {
        ...prev,
        pendingIntlCallUp: null,
        newsFeed: [
          {
            id: Date.now(),
            week: prev.week,
            season: prev.season,
            type: 'WARNING',
            text: '🌍 ถอนตัวจากแคมป์ทีมชาติรอบนี้เพื่อรักษาสภาพร่างกายกับสโมสร',
          },
          ...prev.newsFeed,
        ].slice(0, 20),
      };
    });
  }, []);

  const dismissIntlMatchResult = useCallback(() => {
    setState((prev) => ({ ...prev, lastIntlMatchResult: null }));
  }, []);

  const enterWorldCup = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.seasonSummary) return prev;
      const wcYear = prev.seasonSummary.endYear || 2030;
      const tournament = createWorldCupTournament(prev.player, wcYear);
      return {
        ...prev,
        phase: 'WORLD_CUP',
        activeWorldCup: tournament,
      };
    });
  }, []);

  const playWorldCupMatch = useCallback((approach = 'BALANCED') => {
    let resultRef = null;
    setState((prev) => {
      if (!prev.player || !prev.activeWorldCup) return prev;
      const { tournament, matchResult } = playWorldCupStep(
        prev.activeWorldCup,
        prev.player,
        approach
      );
      resultRef = matchResult;
      return {
        ...prev,
        activeWorldCup: tournament,
      };
    });
    return resultRef;
  }, []);

  const finishWorldCupAndContinue = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.seasonSummary) return prev;
      const wc = prev.activeWorldCup;
      let playerWithWc = prev.player;

      if (wc) {
        const intl = ensureInternationalState(prev.player);
        const trophies = ensureTrophies(prev.player);
        const existingIntlIds = new Set(trophies.international.map((t) => t.id));
        const newIntlAwards = (wc.awards || []).filter((a) => !existingIntlIds.has(a.id));

        const wcRecord = {
          year: wc.year,
          host: wc.host,
          nation: wc.playerNation.name,
          flag: wc.playerNation.flag,
          outcome: wc.finalOutcome,
          outcomeLabel: WORLD_CUP_OUTCOME_LABELS[wc.finalOutcome] || wc.finalOutcome,
          matches: wc.tournamentStats.matches,
          goals: wc.tournamentStats.goals,
          assists: wc.tournamentStats.assists,
          avgRating:
            wc.tournamentStats.matches > 0
              ? Number((wc.tournamentStats.ratingSum / wc.tournamentStats.matches).toFixed(2))
              : 0,
        };

        const outcomeRank = {
          CHAMPION: 6,
          RUNNER_UP: 5,
          SEMI_FINAL: 4,
          QUARTER_FINAL: 3,
          ROUND_OF_16: 2,
          GROUP_STAGE: 1,
        };
        const bestFinish =
          !intl.bestFinish ||
          (outcomeRank[wc.finalOutcome] || 0) > (outcomeRank[intl.bestFinish] || 0)
            ? wc.finalOutcome
            : intl.bestFinish;

        const wcFame = calculateMilestoneFameImpact(prev.player, 'WORLD_CUP_FINISH', {
          outcome: wc.finalOutcome,
        });

        playerWithWc = {
          ...prev.player,
          media_hype: clamp(
            (prev.player.media_hype ?? 15) +
              (wc.finalOutcome === 'CHAMPION' ? 25 : wc.finalOutcome === 'RUNNER_UP' ? 15 : 8),
            0,
            100
          ),
          followers: Math.max(50, Math.round((prev.player.followers ?? 250) + wcFame.followersDelta)),
          reputation: clamp((prev.player.reputation ?? 12) + wcFame.reputationDelta, 0, 100),
          social_feed: [
            {
              id: Date.now() + 11,
              date: `มิ.ย. ${wc.year}`,
              followersDelta: wcFame.followersDelta,
              reputationDelta: wcFame.reputationDelta,
              note: `🏆 ฟุตบอลโลก ${wc.year} (${WORLD_CUP_OUTCOME_LABELS[wc.finalOutcome]}) ผู้ติดตามทั่วโลกพุ่ง ${formatFollowerDelta(wcFame.followersDelta)}!`,
            },
            ...(prev.player.social_feed || []),
          ].slice(0, 12),
          trophies: {
            ...trophies,
            international: [...newIntlAwards, ...trophies.international],
          },
          international: {
            ...intl,
            caps: intl.caps + wc.tournamentStats.matches,
            goals: intl.goals + wc.tournamentStats.goals,
            assists: intl.assists + wc.tournamentStats.assists,
            worldCupsPlayed: intl.worldCupsPlayed + 1,
            bestFinish,
            worldCupHistory: [wcRecord, ...intl.worldCupHistory],
          },
        };
      }

      const club = getClubById(playerWithWc.club_id);
      const next = buildNextSeasonState({
        player: playerWithWc,
        club,
        evaluation: prev.seasonSummary,
        currentSeason: prev.season,
      });

      const nextTrialRegion =
        next.phase === 'TRIALS' ? rollRandomRegionAndTrials() : prev.trialRegion;
      const nextLeagueId =
        next.phase === 'TRIALS' && nextTrialRegion ? nextTrialRegion.youthLeagueId : next.leagueId;

      const nextClub = next.player.club_id ? getClubById(next.player.club_id) : null;
      const nextLeagueObj = nextLeagueId ? getLeagueById(nextLeagueId) : null;
      const prevRank = prev.seasonSummary?.teamRank ?? null;
      const startDate = getGameDate(next.season, 1);
      const nextContinentalCup =
        next.phase === 'DASHBOARD' &&
        nextClub &&
        nextLeagueObj &&
        isClubEligibleForContinentalCup(nextClub, nextLeagueObj, prevRank)
          ? createContinentalTournament({
              club: nextClub,
              league: nextLeagueObj,
              season: next.season,
              seasonLabel: startDate.seasonLabel,
            })
          : null;

      const { transferOffers, loanOffers } =
        next.phase === 'DASHBOARD' && nextClub
          ? generateTransferAndLoanOffers(next.player, nextClub, 1)
          : { transferOffers: [], loanOffers: [] };

      return {
        ...prev,
        ...next,
        leagueId: nextLeagueId,
        trialRegion: nextTrialRegion,
        activeWorldCup: null,
        continentalCup: nextContinentalCup,
        weeklyActionsTaken: [],
        studiedThisWeek: false,
        lastMatchSummary: null,
        failedTrialClubIds: [],
        pendingDilemma: null,
        pendingIntlCallUp: null,
        transferOffers,
        loanOffers,
        newsFeed: [
          {
            id: Date.now(),
            week: 1,
            season: next.season,
            date: startDate.formatted,
            type: 'SUCCESS',
            text: wc
              ? `🌍 จบศึกฟุตบอลโลก ${wc.year} (${WORLD_CUP_OUTCOME_LABELS[wc.finalOutcome]}) — เริ่มฤดูกาล ${startDate.seasonLabel} (อายุ ${next.player.age} ปี)`
              : `เริ่มต้นฤดูกาล ${startDate.seasonLabel} (อายุ ${next.player.age} ปี)`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    setActiveTab('HOME');
  }, []);

  const continueToNextSeason = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.seasonSummary) return prev;
      const club = getClubById(prev.player.club_id);
      const league = club?.league_id ? getLeagueById(club.league_id) : getLeagueById(prev.leagueId);
      const endingDate = getGameDate(prev.season, prev.week);

      if (authUser?.id) {
        const evalObj = prev.seasonSummary;
        const wonNames = [
          ...(evalObj.newAwards?.clubTrophies || []).map((t) => t.name),
          ...(evalObj.newAwards?.individualAwards || []).map((a) => a.name),
        ];
        recordSeasonHistory({
          userId: authUser.id,
          season: prev.season,
          seasonLabel: endingDate.seasonLabel,
          age: prev.player.age,
          clubId: club?.id || prev.player.club_id,
          clubName: club?.name || 'Free Agent',
          leagueName: league?.name || '',
          ovr: calculateOVR(prev.player.attributes, prev.player.position),
          matches: prev.player.season_stats?.matches || 0,
          goals: prev.player.season_stats?.goals || 0,
          assists: prev.player.season_stats?.assists || 0,
          avgRating: prev.player.season_stats?.avg_rating || 0,
          trophiesWon: wonNames,
        }).catch(() => {});

        if (wonNames.length > 0) {
          publishServerEvent({
            userId: authUser.id,
            playerName: prev.player.name,
            nationalityId: prev.player.nationality_id,
            eventType: wonNames.some((n) => n.includes('Ballon')) ? 'AWARD' : 'TROPHY',
            headline: `คว้าเกียรติยศฤดูกาล ${endingDate.seasonLabel}: ${wonNames.slice(0, 2).join(', ')}`,
            clubId: club?.id || null,
            clubName: club?.name || '',
            season: prev.season,
          }).catch(() => {});
        }
      }
      const next = buildNextSeasonState({
        player: prev.player,
        club,
        evaluation: prev.seasonSummary,
        currentSeason: prev.season,
      });

      const nextTrialRegion =
        next.phase === 'TRIALS' ? rollRandomRegionAndTrials() : prev.trialRegion;
      const nextLeagueId =
        next.phase === 'TRIALS' && nextTrialRegion ? nextTrialRegion.youthLeagueId : next.leagueId;

      const nextClub = next.player.club_id ? getClubById(next.player.club_id) : null;
      const nextLeagueObj = nextLeagueId ? getLeagueById(nextLeagueId) : null;
      const prevRank = prev.seasonSummary?.teamRank ?? null;
      const startDate = getGameDate(next.season, 1);
      const nextContinentalCup =
        next.phase === 'DASHBOARD' &&
        nextClub &&
        nextLeagueObj &&
        isClubEligibleForContinentalCup(nextClub, nextLeagueObj, prevRank)
          ? createContinentalTournament({
              club: nextClub,
              league: nextLeagueObj,
              season: next.season,
              seasonLabel: startDate.seasonLabel,
            })
          : null;

      const { transferOffers, loanOffers } =
        next.phase === 'DASHBOARD' && nextClub
          ? generateTransferAndLoanOffers(next.player, nextClub, 1)
          : { transferOffers: [], loanOffers: [] };

      return {
        ...prev,
        ...next,
        leagueId: nextLeagueId,
        trialRegion: nextTrialRegion,
        activeWorldCup: null,
        continentalCup: nextContinentalCup,
        weeklyActionsTaken: [],
        studiedThisWeek: false,
        lastMatchSummary: null,
        failedTrialClubIds: [],
        pendingDilemma: null,
        pendingIntlCallUp: null,
        transferOffers,
        loanOffers,
        newsFeed: [
          {
            id: Date.now(),
            week: 1,
            season: next.season,
            date: startDate.formatted,
            type: next.phase === 'TRIALS' ? 'WARNING' : 'SUCCESS',
            text:
              next.phase === 'TRIALS'
                ? `[${startDate.formatted}] เริ่มต้นฤดูกาล ${startDate.seasonLabel} (อายุ ${next.player.age} ปี) — สุ่มภูมิภาคคัดตัวใหม่: ${nextTrialRegion?.regionLabel || ''}`
                : `[${startDate.formatted}] เริ่มต้นฤดูกาล ${startDate.seasonLabel} (อายุ ${next.player.age} ปี) ในบทบาท ${next.player.squad_role}!`,
          },
          ...prev.newsFeed,
        ].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
    });
    setActiveTab('HOME');
  }, []);

  const playContinentalCupRound = useCallback(
    (approach = 'BALANCED') => {
      let resultRef = null;
      setState((prev) => {
        if (!prev.player || !prev.continentalCup || prev.continentalCup.status !== 'ACTIVE') {
          return prev;
        }
        const club = prev.player.club_id ? getClubById(prev.player.club_id) : null;
        const league = club?.league_id ? getLeagueById(club.league_id) : getLeagueById(prev.leagueId);
        const sim = simulateContinentalCupMatch({
          tournament: prev.continentalCup,
          player: prev.player,
          club,
          league,
          approach,
        });
        if (!sim) return prev;
        resultRef = sim;

        const trophies = ensureTrophies(prev.player);
        const nextClubList = sim.isChampion
          ? [
              {
                id: `${prev.continentalCup.trophyId}_S${prev.season}`,
                title: prev.continentalCup.trophyName,
                clubName: club?.name || prev.continentalCup.clubName,
                season: prev.season,
                seasonTag: prev.continentalCup.seasonLabel,
              },
              ...(trophies.club || []),
            ]
          : trophies.club || [];

        const dateStr = getGameDate(prev.season, prev.week).formatted;
        const penStr = sim.roundResult.penalties
          ? ` (จุดโทษ ${sim.roundResult.penalties.myPen}-${sim.roundResult.penalties.oppPen})`
          : '';
        const newsText = sim.isChampion
          ? `${prev.continentalCup.icon} แชมป์ ${prev.continentalCup.name}! ${club?.short_name || ''} ชนะ ${sim.round.opponent.name} ${sim.roundResult.myGoals}-${sim.roundResult.oppGoals}${penStr}!`
          : `${prev.continentalCup.icon} ${prev.continentalCup.shortName} ${sim.round.label}: ${club?.short_name || ''} ${sim.roundResult.myGoals}-${sim.roundResult.oppGoals}${penStr} ${sim.round.opponent.short_name} (${sim.won ? 'เข้ารอบ!' : 'ตกรอบ'})`;

        if (sim.isChampion && authUser?.id) {
          publishServerEvent({
            userId: authUser.id,
            playerName: prev.player.name,
            nationalityId: prev.player.nationality_id,
            eventType: 'TROPHY',
            headline: `คว้าแชมป์ ${prev.continentalCup.name} กับ ${club?.name || ''} (ชนะ ${sim.round.opponent.name} ${sim.roundResult.myGoals}-${sim.roundResult.oppGoals}${penStr})!`,
            clubId: club?.id || null,
            clubName: club?.name || '',
            season: prev.season,
          }).catch(() => {});
        }

        const updatedPlayer = {
          ...prev.player,
          money: (prev.player.money || 0) + (sim.prizeMoney || 0),
          fatigue: clamp((prev.player.fatigue ?? 15) + sim.fatigueGain, 0, 100),
          morale: clamp((prev.player.morale ?? 75) + (sim.isChampion ? 18 : sim.won ? 8 : -7), 0, 100),
          followers: Math.max(50, Math.round((prev.player.followers ?? 250) + sim.followersDelta)),
          reputation: clamp((prev.player.reputation ?? 12) + sim.reputationDelta, 0, 100),
          career_stats: {
            ...prev.player.career_stats,
            matches: (prev.player.career_stats?.matches || 0) + 1,
            starts: (prev.player.career_stats?.starts || 0) + 1,
            minutes_played: (prev.player.career_stats?.minutes_played || 0) + 90,
            goals: (prev.player.career_stats?.goals || 0) + sim.roundResult.playerGoals,
            assists: (prev.player.career_stats?.assists || 0) + sim.roundResult.playerAssists,
            wins: (prev.player.career_stats?.wins || 0) + (sim.won ? 1 : 0),
            losses: (prev.player.career_stats?.losses || 0) + (sim.won ? 0 : 1),
          },
          trophies: {
            ...trophies,
            club: nextClubList,
          },
          social_feed: [
            {
              id: Date.now() + 21,
              date: dateStr,
              followersDelta: sim.followersDelta,
              reputationDelta: sim.reputationDelta,
              note: sim.isChampion
                ? `🏆 โลกฟุตบอลสะเทือน! คว้าแชมป์ ${prev.continentalCup.name} ผู้ติดตาม ${formatFollowerDelta(sim.followersDelta)}`
                : `${prev.continentalCup.icon} ลงเตะ ${prev.continentalCup.shortName} ${sim.round.shortLabel} (${sim.roundResult.rating.toFixed(1)}) ผู้ติดตาม ${formatFollowerDelta(sim.followersDelta)}`,
            },
            ...(prev.player.social_feed || []),
          ].slice(0, 12),
        };

        return {
          ...prev,
          continentalCup: sim.updatedTournament,
          player: updatedPlayer,
          newsFeed: [
            {
              id: Date.now(),
              week: prev.week,
              season: prev.season,
              date: dateStr,
              type: sim.won ? 'SUCCESS' : 'WARNING',
              text: newsText,
            },
            ...prev.newsFeed,
          ].slice(0, 20),
          lastSavedAt: new Date().toISOString(),
        };
      });
      if (resultRef?.isChampion) {
        playTrophyFanfare();
      } else if (resultRef) {
        playWhistleFullTime();
      }
      return resultRef;
    },
    [authUser?.id]
  );

  const dismissCupMatchResult = useCallback(() => {
    setState((prev) => ({ ...prev, lastCupMatchResult: null }));
  }, []);

  // ==================== UNIFIED LIVE MATCH LAUNCHERS (CUP / QUALIFIER / WORLD CUP) ====================
  const startContinentalCupMatch = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.continentalCup || prev.continentalCup.status !== 'ACTIVE') {
        return prev;
      }
      const round = prev.continentalCup.rounds[prev.continentalCup.currentRoundIndex];
      if (!round || round.played || prev.week < round.unlockWeek || !round.opponent) {
        return prev;
      }
      const myClub = prev.player.club_id ? getClubById(prev.player.club_id) : null;
      const oppClub = getClubById(round.opponent.id) || round.opponent;
      if (!myClub || !oppClub) return prev;

      const cupLogoUrl = resolveContinentalCupLogoUrl(prev.continentalCup.confederationId || 'UEFA');
      return {
        ...prev,
        phase: 'MATCH',
        activeMatchContext: {
          type: 'CONTINENTAL_CUP',
          title: `${prev.continentalCup.name} • ${round.label}`,
          shortBadge: `${prev.continentalCup.shortName} • ${round.shortLabel}`,
          competitionLogoUrl: cupLogoUrl,
          allowDraw: false,
          isHome: true,
          homeClub: myClub,
          awayClub: oppClub,
          opponentClub: oppClub,
          roundLabel: round.label,
        },
      };
    });
  }, []);

  const startInternationalQualifierMatch = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.pendingIntlCallUp) return prev;
      const callUp = prev.pendingIntlCallUp;
      const homeClub = nationToClubShape(callUp.playerNation, true);
      const awayClub = nationToClubShape(callUp.opponentNation, false);
      return {
        ...prev,
        phase: 'MATCH',
        activeMatchContext: {
          type: 'INTL_QUALIFIER',
          title: `${callUp.title} • ${callUp.dateFormatted}`,
          shortBadge: 'FIFA QUALIFIER',
          competitionLogoUrl: FIFA_WORLD_CUP_LOGO_URL,
          allowDraw: true,
          isHome: true,
          homeClub,
          awayClub,
          opponentClub: awayClub,
          roundLabel: 'รอบคัดเลือกฟุตบอลโลก',
        },
      };
    });
  }, []);

  const startWorldCupMatch = useCallback(() => {
    setState((prev) => {
      if (!prev.player || !prev.activeWorldCup || prev.activeWorldCup.stage === 'COMPLETE') {
        return prev;
      }
      const wc = prev.activeWorldCup;
      const stageTitles = {
        INTER_PLAYOFF: 'รอบเพลย์ออฟข้ามทวีป',
        GROUP: `รอบแบ่งกลุ่ม นัดที่ ${wc.groupMatchIndex + 1}/3`,
        R32: 'รอบ 32 ทีมสุดท้าย',
        R16: 'รอบ 16 ทีมสุดท้าย',
        QF: 'รอบ 8 ทีมสุดท้าย',
        SF: 'รอบรองชนะเลิศ',
        FINAL: 'รอบชิงชนะเลิศฟุตบอลโลก',
      };
      const stageLabel = stageTitles[wc.stage] || wc.stage;
      const homeClub = nationToClubShape(wc.playerNation, true);
      const awayClub = nationToClubShape(wc.currentOpponent, false);
      return {
        ...prev,
        phase: 'MATCH',
        activeMatchContext: {
          type: 'WORLD_CUP',
          title: `FIFA World Cup ${wc.year} • ${stageLabel}`,
          shortBadge: `WORLD CUP ${wc.year}`,
          competitionLogoUrl: FIFA_WORLD_CUP_LOGO_URL,
          allowDraw: wc.stage === 'GROUP',
          isHome: true,
          homeClub,
          awayClub,
          opponentClub: awayClub,
          roundLabel: stageLabel,
        },
      };
    });
  }, []);

  const completeSpecialMatch = useCallback(
    (liveData) => {
      let postReturnTab = null;
      let isChampFlag = false;

      setState((prev) => {
        const ctx = prev.activeMatchContext;
        if (!prev.player || !ctx) return { ...prev, activeMatchContext: null, phase: 'DASHBOARD' };

        const myGoals = ctx.isHome ? liveData.homeScore : liveData.awayScore;
        const oppGoals = ctx.isHome ? liveData.awayScore : liveData.homeScore;
        const penalties = liveData.penalties || null;
        const won = penalties
          ? penalties.myPen > penalties.oppPen
          : myGoals > oppGoals;
        const drew = !penalties && myGoals === oppGoals;
        const rating = Number((liveData.rating ?? 6.5).toFixed(1));
        const isMotm = Boolean(liveData.isMotm);
        const playerGoals = liveData.goals ?? 0;
        const playerAssists = liveData.assists ?? 0;
        const minutesPlayed = liveData.minutesPlayed ?? 90;
        const yellowCards = liveData.yellowCards ?? 0;
        const redCard = Boolean(liveData.redCard);

        // 1) CONTINENTAL CUP (UCL / ACL / Libertadores / etc.)
        if (ctx.type === 'CONTINENTAL_CUP' && prev.continentalCup?.status === 'ACTIVE') {
          const club = prev.player.club_id ? getClubById(prev.player.club_id) : null;
          const league = club?.league_id
            ? getLeagueById(club.league_id)
            : getLeagueById(prev.leagueId);
          const sim = simulateContinentalCupMatch({
            tournament: prev.continentalCup,
            player: prev.player,
            club,
            league,
            approach: liveData.mentality || 'BALANCED',
            liveResult: {
              myGoals,
              oppGoals,
              penalties,
              won,
              playerGoals,
              playerAssists,
              rating,
              isMotm,
            },
          });
          if (!sim) {
            postReturnTab = 'LEAGUE';
            return { ...prev, activeMatchContext: null, phase: 'DASHBOARD' };
          }
          isChampFlag = Boolean(sim.isChampion);
          postReturnTab = 'LEAGUE';

          const trophies = ensureTrophies(prev.player);
          const nextClubList = sim.isChampion
            ? [
                {
                  id: `${prev.continentalCup.trophyId}_S${prev.season}`,
                  title: prev.continentalCup.trophyName,
                  clubName: club?.name || prev.continentalCup.clubName,
                  season: prev.season,
                  seasonTag: prev.continentalCup.seasonLabel,
                },
                ...(trophies.club || []),
              ]
            : trophies.club || [];

          const dateStr = getGameDate(prev.season, prev.week).formatted;
          const penStr = penalties ? ` (จุดโทษ ${penalties.myPen}-${penalties.oppPen})` : '';
          const newsText = sim.isChampion
            ? `${prev.continentalCup.icon} แชมป์ ${prev.continentalCup.name}! ${club?.short_name || ''} ชนะ ${sim.round.opponent.name} ${myGoals}-${oppGoals}${penStr}!`
            : `${prev.continentalCup.icon} ${prev.continentalCup.shortName} ${sim.round.label}: ${club?.short_name || ''} ${myGoals}-${oppGoals}${penStr} ${sim.round.opponent.short_name} (${sim.won ? 'เข้ารอบ!' : 'ตกรอบ'})`;

          if (sim.isChampion && authUser?.id) {
            publishServerEvent({
              userId: authUser.id,
              playerName: prev.player.name,
              nationalityId: prev.player.nationality_id,
              eventType: 'TROPHY',
              headline: `คว้าแชมป์ ${prev.continentalCup.name} กับ ${club?.name || ''} (ชนะ ${sim.round.opponent.name} ${myGoals}-${oppGoals}${penStr})!`,
              clubId: club?.id || null,
              clubName: club?.name || '',
              season: prev.season,
            }).catch(() => {});
          }

          const updatedPlayer = {
            ...prev.player,
            money: (prev.player.money || 0) + (sim.prizeMoney || 0),
            fatigue: clamp((prev.player.fatigue ?? 15) + sim.fatigueGain, 0, 100),
            morale: clamp((prev.player.morale ?? 75) + (sim.isChampion ? 18 : sim.won ? 8 : -7), 0, 100),
            followers: Math.max(50, Math.round((prev.player.followers ?? 250) + sim.followersDelta)),
            reputation: clamp((prev.player.reputation ?? 12) + sim.reputationDelta, 0, 100),
            career_stats: {
              ...prev.player.career_stats,
              matches: (prev.player.career_stats?.matches || 0) + 1,
              starts: (prev.player.career_stats?.starts || 0) + 1,
              minutes_played: (prev.player.career_stats?.minutes_played || 0) + minutesPlayed,
              goals: (prev.player.career_stats?.goals || 0) + playerGoals,
              assists: (prev.player.career_stats?.assists || 0) + playerAssists,
              yellow_cards: (prev.player.career_stats?.yellow_cards || 0) + yellowCards,
              red_cards: (prev.player.career_stats?.red_cards || 0) + (redCard ? 1 : 0),
              wins: (prev.player.career_stats?.wins || 0) + (sim.won ? 1 : 0),
              losses: (prev.player.career_stats?.losses || 0) + (sim.won ? 0 : 1),
            },
            trophies: { ...trophies, club: nextClubList },
            social_feed: [
              {
                id: Date.now() + 21,
                date: dateStr,
                followersDelta: sim.followersDelta,
                reputationDelta: sim.reputationDelta,
                note: sim.isChampion
                  ? `🏆 โลกฟุตบอลสะเทือน! คว้าแชมป์ ${prev.continentalCup.name} ผู้ติดตาม ${formatFollowerDelta(sim.followersDelta)}`
                  : `${prev.continentalCup.icon} ลงเตะ ${prev.continentalCup.shortName} ${sim.round.shortLabel} (${rating.toFixed(1)}) ผู้ติดตาม ${formatFollowerDelta(sim.followersDelta)}`,
              },
              ...(prev.player.social_feed || []),
            ].slice(0, 12),
          };

          return {
            ...prev,
            phase: 'DASHBOARD',
            activeMatchContext: null,
            continentalCup: sim.updatedTournament,
            lastCupMatchResult: sim,
            player: updatedPlayer,
            newsFeed: [
              {
                id: Date.now(),
                week: prev.week,
                season: prev.season,
                date: dateStr,
                type: sim.won ? 'SUCCESS' : 'WARNING',
                text: newsText,
              },
              ...prev.newsFeed,
            ].slice(0, 20),
            lastSavedAt: new Date().toISOString(),
          };
        }

        // 2) INTERNATIONAL WORLD CUP QUALIFIER
        if (ctx.type === 'INTL_QUALIFIER' && prev.pendingIntlCallUp) {
          const callUp = prev.pendingIntlCallUp;
          const res = {
            stageLabel: 'ฟุตบอลโลกรอบคัดเลือก',
            playerNation: callUp.playerNation,
            opponentNation: callUp.opponentNation,
            myGoals,
            oppGoals,
            decidedByPenalties: false,
            penaltyScore: null,
            result: won ? 'WIN' : drew ? 'DRAW' : 'LOSS',
            won,
            drew,
            playerGoals,
            playerAssists,
            rating,
            isMotm,
            fatigueGain: 8,
            hypeGain: (won ? 4 : 1) + playerGoals * 3 + (isMotm ? 3 : 0),
            moraleDelta: won ? 6 : drew ? 2 : -4,
          };

          const intl = ensureInternationalState(prev.player);
          const ptsGain = won ? 3 : drew ? 1 : 0;
          const logEntry = {
            id: Date.now(),
            date: callUp.dateFormatted,
            season: prev.season,
            stage: 'รอบคัดเลือกฟุตบอลโลก',
            opponent: callUp.opponentNation.name,
            opponentFlag: callUp.opponentNation.flag,
            score: `${myGoals} - ${oppGoals}`,
            result: res.result,
            goals: playerGoals,
            assists: playerAssists,
            rating,
          };

          const intlFame = calculateMilestoneFameImpact(prev.player, 'INTL_QUALIFIER', {
            won,
            goals: playerGoals,
          });

          const updatedPlayer = {
            ...prev.player,
            fatigue: clamp((prev.player.fatigue ?? 15) + res.fatigueGain, 0, 100),
            morale: clamp((prev.player.morale ?? 75) + res.moraleDelta, 0, 100),
            media_hype: clamp((prev.player.media_hype ?? 15) + res.hypeGain, 0, 100),
            followers: Math.max(50, Math.round((prev.player.followers ?? 250) + intlFame.followersDelta)),
            reputation: clamp((prev.player.reputation ?? 12) + intlFame.reputationDelta, 0, 100),
            social_feed: [
              {
                id: Date.now() + 9,
                date: callUp.dateFormatted,
                followersDelta: intlFame.followersDelta,
                reputationDelta: intlFame.reputationDelta,
                note: `🌍 ลงรับใช้ทีมชาติ${callUp.playerNation.name} (${myGoals}-${oppGoals} ${callUp.opponentNation.name}) ผู้ติดตาม ${formatFollowerDelta(intlFame.followersDelta)}!`,
              },
              ...(prev.player.social_feed || []),
            ].slice(0, 12),
            international: {
              ...intl,
              caps: intl.caps + 1,
              goals: intl.goals + playerGoals,
              assists: intl.assists + playerAssists,
              qualifiersPlayed: intl.qualifiersPlayed + 1,
              qualifierWins: intl.qualifierWins + (won ? 1 : 0),
              qualifierPoints: intl.qualifierPoints + ptsGain,
              lastCallUpSeason: prev.season,
              recentCapsLog: [logEntry, ...intl.recentCapsLog].slice(0, 12),
            },
          };

          return {
            ...prev,
            phase: 'DASHBOARD',
            activeMatchContext: null,
            player: updatedPlayer,
            pendingIntlCallUp: null,
            lastIntlMatchResult: res,
            newsFeed: [
              {
                id: Date.now(),
                week: prev.week,
                season: prev.season,
                date: callUp.dateFormatted,
                type: won ? 'SUCCESS' : 'INFO',
                text: `🌍 ทีมชาติ${callUp.playerNation.name} ${myGoals}-${oppGoals} ${callUp.opponentNation.name} | เรตติ้ง ${rating.toFixed(1)} (${playerGoals}G ${playerAssists}A)`,
              },
              ...prev.newsFeed,
            ].slice(0, 20),
            lastSavedAt: new Date().toISOString(),
          };
        }

        // 3) FIFA WORLD CUP TOURNAMENT MATCH
        if (ctx.type === 'WORLD_CUP' && prev.activeWorldCup) {
          const { tournament } = playWorldCupStep(prev.activeWorldCup, prev.player, 'BALANCED', {
            myGoals,
            oppGoals,
            decidedByPenalties: Boolean(penalties),
            penaltyScore: penalties ? `${penalties.myPen} - ${penalties.oppPen}` : null,
            won,
            drew,
            playerGoals,
            playerAssists,
            rating,
            isMotm,
          });
          if (tournament?.finalOutcome === 'CHAMPION') isChampFlag = true;
          return {
            ...prev,
            phase: 'WORLD_CUP',
            activeMatchContext: null,
            activeWorldCup: tournament,
            lastSavedAt: new Date().toISOString(),
          };
        }

        return { ...prev, activeMatchContext: null, phase: 'DASHBOARD' };
      });

      if (postReturnTab) {
        setActiveTab(postReturnTab);
      }
      if (isChampFlag) {
        playTrophyFanfare();
      }
    },
    [authUser?.id]
  );

  const resetCareer = useCallback(() => {
    if (sessionMode === 'GOOGLE') {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      if (authUser?.id) {
        deleteServerCareer(authUser.id).catch(() => {});
      }
    }
    setCloudSlotData({ loading: false, saveState: null, updatedAt: null });
    setState(DEFAULT_STATE);
    setActiveTab('HOME');
    setAppScreen('SAVE_SELECT');
  }, [authUser?.id, sessionMode]);

  const enterAsGuest = useCallback(() => {
    setSessionMode('GUEST');
    setState(DEFAULT_STATE);
    setActiveTab('HOME');
    setAppScreen('SAVE_SELECT');
  }, []);

  const returnToLogin = useCallback(() => {
    setSessionMode(null);
    setState(DEFAULT_STATE);
    setActiveTab('HOME');
    setAppScreen('LOGIN');
  }, []);

  const goToSaveSelect = useCallback(() => {
    if (sessionMode === 'GOOGLE' && authUser?.id) {
      fetchCloudSlot(authUser.id);
    }
    setAppScreen('SAVE_SELECT');
  }, [sessionMode, authUser?.id, fetchCloudSlot]);

  const startNewCareerFromSlot = useCallback(() => {
    setState(DEFAULT_STATE);
    setActiveTab('HOME');
    setAppScreen('GAME');
  }, []);

  const continueCareerFromSlot = useCallback((saveStateToLoad = null) => {
    if (saveStateToLoad?.player) {
      const migratedPlayer = migratePlayer(saveStateToLoad.player);
      const safePhase =
        saveStateToLoad.phase === 'MATCH' ? 'DASHBOARD' : saveStateToLoad.phase || 'DASHBOARD';
      setState({
        ...DEFAULT_STATE,
        ...saveStateToLoad,
        player: migratedPlayer,
        phase: safePhase,
      });
    }
    setActiveTab('HOME');
    setAppScreen('GAME');
  }, []);

  const deleteSlotAndCreateNew = useCallback(async () => {
    if (sessionMode === 'GOOGLE') {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      if (authUser?.id) {
        await deleteServerCareer(authUser.id).catch(() => {});
      }
    }
    setCloudSlotData({ loading: false, saveState: null, updatedAt: null });
    setState(DEFAULT_STATE);
    setActiveTab('HOME');
    setAppScreen('GAME');
  }, [sessionMode, authUser?.id]);

  // ==================== SUPABASE AUTH & SHARED SERVER SYNC ====================
  const syncNow = useCallback(async () => {
    if (!authUser?.id || !state?.player) {
      return { ok: false, reason: 'กรุณาเข้าสู่ระบบและสร้างตัวละครก่อนซิงก์' };
    }
    setCloudSyncStatus('syncing');
    const res = await syncCareerToServer({
      userId: authUser.id,
      state,
      currentClub,
      currentLeague,
      currentCountry,
      currencySymbol,
    });
    if (res.ok) {
      // Also snapshot current season progress into career_season_history so Transfermarkt history is always live!
      recordSeasonHistory({
        userId: authUser.id,
        season: state.season,
        seasonLabel: gameDate.seasonLabel,
        age: state.player.age,
        clubId: currentClub?.id || state.player.club_id,
        clubName: currentClub?.name || 'Free Agent',
        leagueName: currentLeague?.name || '',
        ovr: calculateOVR(state.player.attributes, state.player.position),
        matches: state.player.season_stats?.matches || 0,
        goals: state.player.season_stats?.goals || 0,
        assists: state.player.season_stats?.assists || 0,
        avgRating: state.player.season_stats?.avg_rating || 0,
        trophiesWon: [],
      }).catch(() => {});
      setCloudSyncStatus('synced');
      setLastCloudSyncedAt(res.syncedAt);
    } else {
      setCloudSyncStatus('error');
    }
    return res;
  }, [authUser?.id, state, currentClub, currentLeague, currentCountry, currencySymbol]);

  const restoreFromCloud = useCallback(async (explicitUserId = null) => {
    const uid = explicitUserId || authUser?.id;
    if (!uid) return { ok: false, error: 'ยังไม่ได้เข้าสู่ระบบ' };
    const res = await loadCloudSave(uid);
    if (!res.ok || !res.saveState?.player) {
      return { ok: false, error: res.error || 'ไม่พบข้อมูลเซฟบน Cloud' };
    }
    const hydrated = {
      ...DEFAULT_STATE,
      ...res.saveState,
      player: migratePlayer(res.saveState.player),
      phase: res.saveState.phase === 'MATCH' ? 'DASHBOARD' : res.saveState.phase || 'DASHBOARD',
    };
    setState(hydrated);
    setActiveTab('HOME');
    return { ok: true };
  }, [authUser?.id]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return { ok: false, error: 'ยังไม่ได้ตั้งค่า Supabase' };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const signInWithEmail = useCallback(
    async (email, password) => {
      if (!supabase) return { ok: false, error: 'ยังไม่ได้ตั้งค่า Supabase' };
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, error: error.message };
      const user = data?.user;
      if (user) {
        setAuthUser(user);
        // Auto-load Cloud Save if player currently has no local career
        if (!state.player) {
          const restored = await restoreFromCloud(user.id);
          return { ok: true, restoredCloudSave: restored.ok };
        }
      }
      return { ok: true, restoredCloudSave: false };
    },
    [state.player, restoreFromCloud]
  );

  const signUpWithEmail = useCallback(async (email, password) => {
    if (!supabase) return { ok: false, error: 'ยังไม่ได้ตั้งค่า Supabase' };
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { ok: false, error: error.message };
    const hasSession = Boolean(data?.session);
    if (data?.user && hasSession) {
      setAuthUser(data.user);
    }
    return { ok: true, needsEmailConfirm: !hasSession };
  }, []);

  const signOutAccount = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setAuthUser(null);
    setSessionMode(null);
    setState(DEFAULT_STATE);
    setCloudSlotData({ loading: false, saveState: null, updatedAt: null });
    setCloudSyncStatus('idle');
    setLastCloudSyncedAt(null);
    setAppScreen('LOGIN');
  }, []);

  // Debounced Auto-Sync to Shared Server whenever signed-in Google player progresses (never in Guest mode)
  useEffect(() => {
    if (sessionMode !== 'GOOGLE' || !authUser?.id || !state?.player || state.phase === 'CREATION') return;
    const timer = setTimeout(() => {
      syncCareerToServer({
        userId: authUser.id,
        state,
        currentClub,
        currentLeague,
        currentCountry,
        currencySymbol,
      })
        .then((res) => {
          if (res.ok) {
            setCloudSyncStatus('synced');
            setLastCloudSyncedAt(res.syncedAt);
          }
        })
        .catch(() => {});
    }, 1800);
    return () => clearTimeout(timer);
  }, [
    authUser?.id,
    state.week,
    state.season,
    state.phase,
    state.player?.club_id,
    state.player?.followers,
    state.player?.money,
    state.player?.attributes,
    state.player?.trophies,
  ]);

  const value = {
    state,
    activeTab,
    setActiveTab,
    inspectedClubId,
    openClubProfile,
    closeClubProfile,
    authUser,
    authLoading,
    sessionMode,
    appScreen,
    setAppScreen,
    cloudSlotData,
    enterAsGuest,
    returnToLogin,
    goToSaveSelect,
    startNewCareerFromSlot,
    continueCareerFromSlot,
    deleteSlotAndCreateNew,
    authModalOpen,
    setAuthModalOpen,
    cloudSyncStatus,
    lastCloudSyncedAt,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOutAccount,
    syncNow,
    restoreFromCloud,
    theme,
    toggleTheme,
    gameDate,
    totalSeasonWeeks,
    currentClub,
    currentLeague,
    currentCountry,
    currencySymbol,
    dbVersion,
    currentFixture,
    continentalCupReadyRound,
    playContinentalCupRound,
    dismissCupMatchResult,
    startContinentalCupMatch,
    startInternationalQualifierMatch,
    startWorldCupMatch,
    completeSpecialMatch,
    createPlayer,
    updatePlayerAvatar,
    signTrialContract,
    recordTrialFailure,
    performActivity,
    performRehabWeek,
    proceedWeekOrMatch,
    completeMatch,
    resolveWeeklyDilemma,
    selectAgent,
    signContractDeal,
    acceptTransferOffer,
    acceptLoanOffer,
    toggleTransferList,
    setLifestyleTier,
    selectOrBuyHouse,
    buyShoppingItem,
    checkoutShoppingCart,
    buyLifestyleItem,
    investMoney,
    withdrawInvestment,
    acceptBrandOffer,
    declineBrandOffer,
    refreshBrandOffers,
    playInternationalQualifier,
    declineInternationalCallUp,
    dismissIntlMatchResult,
    enterWorldCup,
    playWorldCupMatch,
    finishWorldCupAndContinue,
    continueToNextSeason,
    resetCareer,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
