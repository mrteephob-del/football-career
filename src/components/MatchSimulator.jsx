import { useState, useEffect, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Compass,
  FastForward,
  Flame,
  Mic,
  Pause,
  Play,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import {
  playAlert,
  playClick,
  playGoalRoar,
  playKick,
  playLevelUp,
  playMiss,
  playWhistleFullTime,
  playWhistleShort,
} from '../lib/soundEngine';
import {
  ACTION_CONFIG,
  MENTALITY_PROFILES,
  applyPostMatchEffects,
  calculateMatchRating,
  calculateTacticFit,
  evaluateStartingLineup,
  generateMatchKeyMoments,
  generateRadarSnapshot,
  generateSquadRival,
  getPlayerDotIndex,
  recalculateMomentOptions,
  resolveMatchKeyMoment,
  simulateBackgroundTick,
} from '../engine/matchEngine.js';
import {
  shouldTriggerInterview,
  generateInterviewEvent,
  resolveInterviewChoice,
} from '../engine/mediaEngine.js';
import {
  calculateInterviewFameImpact,
  calculateMatchFameImpact,
  formatFollowerDelta,
} from '../engine/fameEngine.js';
import { useGame } from '../context/GameContext';
import { ClubBadge } from './ui/StatHelpers';

const MENTALITY_ORDER = ['DEFENSIVE', 'BALANCED', 'ATTACKING'];

function formatDeltaBadge(label, val) {
  if (!val) return null;
  const positive = val > 0;
  return (
    <span
      key={label}
      className={`font-stat text-[10px] font-bold px-1.5 py-0.5 rounded ${
        positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      {label} {positive ? `+${val}` : val}
    </span>
  );
}

export default function MatchSimulator() {
  const {
    state,
    currentClub: leagueCurrentClub,
    currentLeague,
    currentFixture: leagueCurrentFixture,
    completeMatch,
    completeSpecialMatch,
  } = useGame();
  const { player } = state;
  const specialCtx = state.activeMatchContext;
  const isSpecialMatch = Boolean(specialCtx);
  const isNationalMatch =
    specialCtx?.type === 'WORLD_CUP' || specialCtx?.type === 'INTL_QUALIFIER';

  const currentFixture = useMemo(() => {
    if (!specialCtx) return leagueCurrentFixture;
    return {
      round: specialCtx.roundLabel,
      week: state.week,
      isHome: specialCtx.isHome,
      homeClub: specialCtx.homeClub,
      awayClub: specialCtx.awayClub,
      opponentClub: specialCtx.opponentClub,
    };
  }, [specialCtx, leagueCurrentFixture, state.week]);

  const currentClub = specialCtx
    ? specialCtx.isHome
      ? specialCtx.homeClub
      : specialCtx.awayClub
    : leagueCurrentClub;

  const isUnavailable =
    !isSpecialMatch &&
    ((player?.injury_weeks ?? 0) > 0 ||
      (player?.grounded_weeks ?? 0) > 0 ||
      (player?.suspended_weeks ?? 0) > 0);

  const unavailableReason =
    (player?.injury_weeks ?? 0) > 0
      ? 'กำลังบาดเจ็บ'
      : (player?.suspended_weeks ?? 0) > 0
        ? 'ติดโทษแบนจากใบแดง/ใบเหลือง'
        : 'ถูกสั่งพักซ้อมเรื่องการเรียน';

  const tacticFit = useMemo(
    () => calculateTacticFit(player, currentClub),
    [player, currentClub]
  );

  const squadRival = useMemo(
    () => generateSquadRival(player, currentClub),
    [player, currentClub]
  );

  const lineupEval = useMemo(
    () => evaluateStartingLineup(player, squadRival),
    [player, squadRival]
  );

  const isStarter = isSpecialMatch ? true : !isUnavailable && lineupEval.isStarter;
  const isSub = !isSpecialMatch && !isUnavailable && !isStarter;

  const [mentality, setMentality] = useState('BALANCED');
  const [penalties, setPenalties] = useState(null);

  const keyMoments = useMemo(() => {
    if (!currentFixture || !player || !currentClub || isUnavailable) return [];
    return generateMatchKeyMoments(player, currentClub, currentFixture.opponentClub, isStarter, {
      tacticFitMod: tacticFit.tacticFitMod,
    });
  }, [currentFixture, player, currentClub, isStarter, isUnavailable, tacticFit.tacticFitMod]);

  const [minute, setMinute] = useState(0);
  // 'PREMATCH' | 'PLAYING' | 'HALFTIME' | 'PAUSED_MOMENT' | 'MOMENT_RESULT' | 'FULLTIME'
  const [status, setStatus] = useState('PREMATCH');
  const [speed, setSpeed] = useState(1);
  const [isManualPause, setIsManualPause] = useState(false);

  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [goals, setGoals] = useState(0);
  const [assists, setAssists] = useState(0);
  const [keyMomentsSuccess, setKeyMomentsSuccess] = useState(0);
  const [keyMomentsFail, setKeyMomentsFail] = useState(0);
  const [yellowCards, setYellowCards] = useState(0);
  const [redCard, setRedCard] = useState(false);
  const [sentOffMinute, setSentOffMinute] = useState(null);

  const [activeMoment, setActiveMoment] = useState(null);
  const [momentOutcome, setMomentOutcome] = useState(null);
  const [handledMomentIds, setHandledMomentIds] = useState([]);
  const [showFormula, setShowFormula] = useState(false);

  const [interviewOutcome, setInterviewOutcome] = useState(null);
  const [interviewSkipped, setInterviewSkipped] = useState(false);

  const radarTacticConfig = useMemo(
    () => ({
      homeTactic: currentFixture?.homeClub?.tactic_style || null,
      awayTactic: currentFixture?.awayClub?.tactic_style || null,
      mentality,
    }),
    [currentFixture?.homeClub?.tactic_style, currentFixture?.awayClub?.tactic_style, mentality]
  );

  const [radar, setRadar] = useState(() =>
    generateRadarSnapshot(0, null, currentFixture?.isHome ?? true, radarTacticConfig)
  );
  const [smoothRadar, setSmoothRadar] = useState(() => radar);
  const [ballTrail, setBallTrail] = useState([]);
  const targetRadarRef = useRef(radar);
  const currentRadarRef = useRef(radar);
  const [commentary, setCommentary] = useState([]);
  const commentaryEndRef = useRef(null);

  useEffect(() => {
    targetRadarRef.current = radar;
  }, [radar]);

  // 60fps smooth interpolation loop for 2D Tactical Radar (players + ball + faded ball trail)
  useEffect(() => {
    let rafId = null;
    let lastTime = performance.now();
    let frameCount = 0;

    const lerp = (a, b, t) => a + (b - a) * t;

    const animate = (now) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const target = targetRadarRef.current;
      const cur = currentRadarRef.current;
      const isLive = status === 'PLAYING' && !isManualPause;
      const followRate = isLive ? (speed === 2 ? 7.5 : 5.2) : 6.0;
      const playerFactor = 1 - Math.exp(-followRate * dt);
      const ballFactor = 1 - Math.exp(-(followRate * 1.45) * dt);
      const tSec = now * 0.001;

      const nextHome = target.homePlayers.map((tp, idx) => {
        const cp = cur.homePlayers[idx] || tp;
        // Subtle organic off-ball movement while match is live
        const swayX = isLive && idx > 0 ? Math.sin(tSec * 2.1 + idx * 1.7) * 0.65 : 0;
        const swayY = isLive && idx > 0 ? Math.cos(tSec * 1.8 + idx * 2.3) * 0.9 : 0;
        return {
          ...tp,
          x: lerp(cp.x, tp.x + swayX, playerFactor),
          y: lerp(cp.y, tp.y + swayY, playerFactor),
        };
      });

      const nextAway = target.awayPlayers.map((tp, idx) => {
        const cp = cur.awayPlayers[idx] || tp;
        const swayX = isLive && idx > 0 ? Math.cos(tSec * 2.0 + idx * 1.9) * 0.65 : 0;
        const swayY = isLive && idx > 0 ? Math.sin(tSec * 1.7 + idx * 2.1) * 0.9 : 0;
        return {
          ...tp,
          x: lerp(cp.x, tp.x + swayX, playerFactor),
          y: lerp(cp.y, tp.y + swayY, playerFactor),
        };
      });

      const nextBall = {
        x: lerp(cur.ball.x, target.ball.x, ballFactor),
        y: lerp(cur.ball.y, target.ball.y, ballFactor),
      };

      const nextSnapshot = {
        homePlayers: nextHome,
        awayPlayers: nextAway,
        ball: nextBall,
      };
      currentRadarRef.current = nextSnapshot;
      setSmoothRadar(nextSnapshot);

      frameCount += 1;
      if (isLive && frameCount % 3 === 0) {
        setBallTrail((prev) => [...prev.slice(-5), { x: nextBall.x, y: nextBall.y }]);
      } else if (!isLive && frameCount % 10 === 0) {
        setBallTrail([]);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [status, isManualPause, speed]);

  const playerDotIdx = getPlayerDotIndex(player?.position);

  // Recalculate active moment option odds dynamically if mentality changes
  const liveActiveMoment = useMemo(() => {
    if (!activeMoment || !player) return activeMoment;
    return recalculateMomentOptions(player, activeMoment, {
      tacticFitMod: tacticFit.tacticFitMod,
      mentality,
    });
  }, [activeMoment, player, tacticFit.tacticFitMod, mentality]);

  useEffect(() => {
    commentaryEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [commentary]);

  // Refresh radar formation immediately when mentality changes before kick-off or at half-time
  useEffect(() => {
    if (status === 'PREMATCH' || status === 'HALFTIME') {
      setRadar(generateRadarSnapshot(minute, null, currentFixture?.isHome ?? true, radarTacticConfig));
    }
  }, [mentality, status, minute, currentFixture?.isHome, radarTacticConfig]);

  // Main Simulation Clock
  useEffect(() => {
    if (status !== 'PLAYING' || isManualPause || !currentFixture) return;

    const tickMs = speed === 2 ? 150 : 320;
    const timer = setInterval(() => {
      setMinute((prevMin) => {
        const nextMin = prevMin + 1;

        if (nextMin > 90) {
          setStatus('FULLTIME');
          setCommentary((prev) => [
            ...prev,
            {
              id: 'FT',
              minute: 90,
              type: 'WHISTLE',
              text: '🏁 หมดเวลาการแข่งขัน 90 นาที! ผู้ตัดสินเป่านกหวีดยาวจบเกม',
            },
          ]);
          return 90;
        }

        if (!redCard) {
          const triggered = keyMoments.find(
            (km) => km.minute === nextMin && !handledMomentIds.includes(km.id)
          );

          if (triggered) {
            setActiveMoment(triggered);
            setStatus('PAUSED_MOMENT');
            setRadar(
              generateRadarSnapshot(nextMin, triggered.zone, currentFixture.isHome, radarTacticConfig)
            );
            setCommentary((prev) => [
              ...prev,
              {
                id: `KM_START_${nextMin}`,
                minute: nextMin,
                type: 'KEY_MOMENT',
                text: `${triggered.isSetPiece ? '🎯 SET-PIECE!' : '⚡ KEY MOMENT!'} ${triggered.title}`,
              },
            ]);
            return nextMin;
          }
        }

        if (isSub && !redCard && nextMin === 60) {
          setCommentary((prev) => [
            ...prev,
            {
              id: 'SUB_ON',
              minute: 60,
              type: 'SUCCESS',
              text: `🔄 โค้ชเรียกคุณลงสนาม! ${player.name} ลงมาเป็นตัวสำรองในช่วง 30 นาทีสุดท้าย`,
            },
          ]);
        }

        if (nextMin === 45) {
          setCommentary((prev) => [
            ...prev,
            {
              id: 'HT',
              minute: 45,
              type: 'WHISTLE',
              text: '⏱️ หมดเวลาครึ่งแรก ทั้งสองทีมเดินเข้าห้องแต่งตัวเพื่อปรับแท็คติก',
            },
          ]);
          if (!isUnavailable && !redCard) {
            setStatus('HALFTIME');
            return nextMin;
          }
        }

        if (nextMin % 2 === 0) {
          setRadar(generateRadarSnapshot(nextMin, null, currentFixture.isHome, radarTacticConfig));
        }

        if (nextMin % 6 === 0) {
          const tick = simulateBackgroundTick(
            nextMin,
            currentFixture.homeClub,
            currentFixture.awayClub,
            currentFixture.isHome,
            mentality
          );
          if (tick.homeGoal > 0) setHomeScore((s) => s + tick.homeGoal);
          if (tick.awayGoal > 0) setAwayScore((s) => s + tick.awayGoal);
          if (tick.zone) {
            setRadar(
              generateRadarSnapshot(nextMin, tick.zone, currentFixture.isHome, radarTacticConfig)
            );
          }
          setCommentary((prev) => [
            ...prev,
            { id: `T_${nextMin}`, minute: nextMin, type: tick.type, text: tick.text },
          ]);
        }

        return nextMin;
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [
    status,
    isManualPause,
    speed,
    currentFixture,
    keyMoments,
    handledMomentIds,
    isSub,
    isUnavailable,
    redCard,
    mentality,
    radarTacticConfig,
    player,
  ]);

  const hasFatiguePenalty = (player?.fatigue ?? 0) > 60;
  const fatiguePenaltyVal = hasFatiguePenalty
    ? Number((((player?.fatigue ?? 0) - 60) * 0.45).toFixed(1))
    : 0;

  const playerTeamScore = currentFixture?.isHome ? homeScore : awayScore;
  const oppTeamScore = currentFixture?.isHome ? awayScore : homeScore;
  const goalDiff = playerTeamScore - oppTeamScore;
  const teamResult = penalties
    ? penalties.won
      ? 'WIN'
      : 'LOSS'
    : goalDiff > 0
      ? 'WIN'
      : goalDiff === 0
        ? 'DRAW'
        : 'LOSS';
  const matchResultLabel = penalties
    ? penalties.won
      ? `ชนะดวลจุดโทษ (${penalties.myPen}-${penalties.oppPen})`
      : `แพ้ดวลจุดโทษ (${penalties.myPen}-${penalties.oppPen})`
    : teamResult === 'WIN'
      ? 'ชัยชนะ (WIN)'
      : teamResult === 'DRAW'
        ? 'เสมอ (DRAW)'
        : 'พ่ายแพ้ (LOSS)';

  // Exact live & final Match Rating using `calculateMatchRating` + `applyPostMatchEffects`
  const currentMatchStats = {
    goals,
    assists,
    keyMomentsSuccess,
    keyMomentsFail,
    goalsConceded: oppTeamScore,
    yellowCards,
    redCard,
  };
  const exactRating = player
    ? calculateMatchRating(player, currentMatchStats, teamResult, goalDiff)
    : 6.0;
  const postMatchPreview = player
    ? applyPostMatchEffects(player, exactRating, currentMatchStats)
    : { isMotm: false, trustDelta: 0, moraleDelta: 0 };
  const effectiveTrustDelta = postMatchPreview.trustDelta + (redCard ? -6 : 0);

  // Post-match Mixed Zone interview trigger (First Team / Senior league matches only)
  const interviewEvent = useMemo(() => {
    if (isSpecialMatch || status !== 'FULLTIME' || isUnavailable || !player || !currentFixture) {
      return null;
    }
    const isFirstTeam = player.squad_role === 'FIRST_TEAM' && currentLeague?.type !== 'YOUTH';
    if (!isFirstTeam) return null;
    const summaryForMedia = {
      isFirstTeam,
      isMotm: postMatchPreview.isMotm,
      goals,
      assists,
      goalDiff,
      homeScore,
      awayScore,
      redCard,
      yellowCards,
      rating: exactRating,
      result: teamResult,
      played: !isUnavailable,
    };
    if (!shouldTriggerInterview(summaryForMedia)) return null;
    return generateInterviewEvent(player, currentFixture, summaryForMedia);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  if (!currentFixture || !player || !currentClub) return null;

  const needsInterviewAction = Boolean(interviewEvent && !interviewOutcome && !interviewSkipped);

  // Rating badge color: Emerald >= 7.5, Amber 6.0-7.4, Rose < 6.0
  const ratingBadgeClass =
    exactRating >= 7.5
      ? 'bg-emerald-600 text-white'
      : exactRating >= 6.0
        ? 'bg-amber-500 text-white'
        : 'bg-rose-600 text-white';

  const handleSelectMentality = (nextMentality) => {
    if (nextMentality === mentality) return;
    setMentality(nextMentality);
    if (status === 'PLAYING' || status === 'HALFTIME') {
      const profile = MENTALITY_PROFILES[nextMentality];
      setCommentary((prev) => [
        ...prev,
        {
          id: `TAC_${minute}_${nextMentality}_${Date.now()}`,
          minute: Math.max(1, minute),
          type: 'INFO',
          text: `📋 ปรับแท็คติกข้างสนาม: เปลี่ยนเป็น "${profile.label}"`,
        },
      ]);
    }
  };

  // Play match state transition sounds & resolve Knockout Penalty Shootout on 90' draw
  useEffect(() => {
    if (status === 'PAUSED_MOMENT') playAlert();
    else if (status === 'HALFTIME') playWhistleShort();
    else if (status === 'FULLTIME') {
      playWhistleFullTime();
      if (specialCtx && !specialCtx.allowDraw && homeScore === awayScore && !penalties) {
        const composureEdge = ((player?.attributes?.composure || 55) - 55) * 0.005;
        const winChance = Math.min(0.75, Math.max(0.32, 0.52 + composureEdge));
        const wonPen = Math.random() < winChance;
        const basePen = 3 + Math.floor(Math.random() * 3);
        const penResult = wonPen
          ? { myPen: basePen + 1, oppPen: basePen, won: true }
          : { myPen: basePen, oppPen: basePen + 1, won: false };
        setPenalties(penResult);
        setCommentary((prev) => [
          ...prev,
          {
            id: 'PEN_SHOOTOUT',
            minute: 90,
            type: wonPen ? 'GOAL' : 'WARNING',
            text: `🎯 เสมอใน 90 นาที! ตัดสินด้วยการดวลจุดโทษ: ${currentClub?.short_name || ''} ${penResult.myPen} - ${penResult.oppPen} ${currentFixture?.opponentClub?.short_name || ''} (${wonPen ? 'ชนะดวลจุดโทษ!' : 'แพ้ดวลจุดโทษ'})`,
          },
        ]);
      }
    }
  }, [status, specialCtx, homeScore, awayScore, penalties, player?.attributes?.composure, currentClub?.short_name, currentFixture?.opponentClub?.short_name]);

  const handleKickOff = () => {
    playWhistleShort();
    const startMsg = isUnavailable
      ? `🏟️ คิกออฟ! คุณนั่งเชียร์เพื่อนร่วมทีมอยู่บนอัฒจันทร์ (${unavailableReason})`
      : isStarter
        ? `🏟️ คิกออฟ! ${player.name} ออกสตาร์ทเป็น 11 ตัวจริงตำแหน่ง ${player.position} (แท็คติก: ${MENTALITY_PROFILES[mentality].shortLabel})`
        : `🏟️ คิกออฟ! ${player.name} มีชื่อเป็นตัวสำรอง รอโอกาสลงสนามในครึ่งหลัง (คู่แข่ง ${squadRival.name} ได้ลงตัวจริงก่อน)`;

    setCommentary([{ id: 'KO', minute: 1, type: 'WHISTLE', text: startMsg }]);
    setMinute(1);
    setStatus('PLAYING');
  };

  const handleResumeHalfTime = () => {
    playWhistleShort();
    setCommentary((prev) => [
      ...prev,
      {
        id: 'HT_RESUME',
        minute: 46,
        type: 'WHISTLE',
        text: `▶️ เริ่มครึ่งหลัง! ทีมลงสนามด้วยแผน "${MENTALITY_PROFILES[mentality].label}"`,
      },
    ]);
    setStatus('PLAYING');
  };

  const handleQuickSimToEnd = () => {
    let h = homeScore;
    let a = awayScore;
    const logs = [...commentary];
    for (let m = Math.max(1, minute + 1); m <= 90; m += 6) {
      const tick = simulateBackgroundTick(
        m,
        currentFixture.homeClub,
        currentFixture.awayClub,
        currentFixture.isHome,
        mentality
      );
      if (tick.homeGoal > 0 || tick.awayGoal > 0) {
        h += tick.homeGoal;
        a += tick.awayGoal;
        logs.push({ id: `SIM_${m}`, minute: m, type: 'GOAL', text: tick.text });
      }
    }
    logs.push({ id: 'FT_SIM', minute: 90, type: 'WHISTLE', text: '🏁 จบเกม 90 นาที' });
    setHomeScore(h);
    setAwayScore(a);
    setMinute(90);
    setCommentary(logs);
    setStatus('FULLTIME');
  };

  const handleChooseOption = (optionId) => {
    playKick();
    const res = resolveMatchKeyMoment(player, liveActiveMoment || activeMoment, optionId, {
      tacticFitMod: tacticFit.tacticFitMod,
      mentality,
      currentYellowCards: yellowCards,
    });
    setMomentOutcome(res);
    setHandledMomentIds((prev) => [...prev, activeMoment.id]);

    if (res.playerGoal > 0 || res.playerAssist > 0) {
      setTimeout(() => playGoalRoar(), 110);
    } else if (res.success) {
      setTimeout(() => playLevelUp(), 110);
    } else {
      setTimeout(() => playMiss(), 120);
    }

    if (res.success) {
      setKeyMomentsSuccess((c) => c + 1);
    } else {
      setKeyMomentsFail((c) => c + 1);
    }

    if (res.yellowCard) {
      setYellowCards((y) => Math.min(2, y + 1));
    }
    if (res.redCard) {
      setRedCard(true);
      setSentOffMinute(res.minute);
    }

    if (res.playerGoal > 0) {
      setGoals((g) => g + res.playerGoal);
      if (currentFixture.isHome) setHomeScore((s) => s + res.playerGoal);
      else setAwayScore((s) => s + res.playerGoal);
    }
    if (res.playerAssist > 0) {
      setAssists((a) => a + res.playerAssist);
      if (currentFixture.isHome) setHomeScore((s) => s + res.playerAssist);
      else setAwayScore((s) => s + res.playerAssist);
    }
    if (res.opponentGoal > 0) {
      if (currentFixture.isHome) setAwayScore((s) => s + res.opponentGoal);
      else setHomeScore((s) => s + res.opponentGoal);
    }

    setCommentary((prev) => [
      ...prev,
      {
        id: `KM_RES_${res.minute}`,
        minute: res.minute,
        type: res.redCard ? 'WARNING' : res.success ? 'SUCCESS' : 'WARNING',
        text: `${res.redCard ? '🟥' : res.success ? '✨' : '❌'} ${res.commentary}`,
      },
    ]);

    setStatus('MOMENT_RESULT');
  };

  const handleResumeAfterMoment = () => {
    setActiveMoment(null);
    setMomentOutcome(null);
    setStatus('PLAYING');
  };

  const handleAnswerInterview = (choiceId) => {
    if (!interviewEvent) return;
    playClick();
    const outcome = resolveInterviewChoice(player, interviewEvent, choiceId);
    setInterviewOutcome(outcome);
  };

  const handleConfirmFinish = () => {
    const minutesPlayed = isUnavailable
      ? 0
      : redCard && sentOffMinute
        ? isStarter
          ? Math.max(1, sentOffMinute)
          : Math.max(1, sentOffMinute - 60)
        : isStarter
          ? 90
          : 30;
    if (isSpecialMatch) {
      completeSpecialMatch({
        homeScore,
        awayScore,
        goals,
        assists,
        rating: exactRating,
        isMotm: postMatchPreview.isMotm,
        penalties,
        minutesPlayed,
        yellowCards,
        redCard,
        mentality,
      });
      return;
    }
    completeMatch({
      homeScore,
      awayScore,
      goals,
      assists,
      keyMomentsSuccess,
      keyMomentsFail,
      played: !isUnavailable,
      isStarter,
      minutesPlayed,
      fixture: currentFixture,
      yellowCards,
      redCard,
      mentality,
      tacticFitScore: tacticFit.fitScore,
      interviewOutcome: interviewOutcome || null,
      interviewSkippedScenario: interviewSkipped ? interviewEvent?.scenario || null : null,
    });
  };

  const matchFamePreview = useMemo(() => {
    if (status !== 'FULLTIME' || isUnavailable || !player || !currentClub) {
      return { followersDelta: 0, reputationDelta: 0, socialNote: null };
    }
    const res =
      playerTeamScore > oppTeamScore
        ? 'WIN'
        : playerTeamScore < oppTeamScore
          ? 'LOSS'
          : 'DRAW';
    return calculateMatchFameImpact({
      player,
      club: currentClub,
      league: currentLeague,
      played: !isUnavailable,
      rating: exactRating,
      goals,
      assists,
      isMotm: postMatchPreview.isMotm,
      redCard,
      result: res,
    });
  }, [
    status,
    isUnavailable,
    player,
    currentClub,
    currentLeague,
    playerTeamScore,
    oppTeamScore,
    exactRating,
    goals,
    assists,
    postMatchPreview.isMotm,
    redCard,
  ]);

  const interviewFamePreview = useMemo(() => {
    if (status !== 'FULLTIME' || !player || !currentClub) {
      return { followersDelta: 0, reputationDelta: 0, socialNote: null };
    }
    if (interviewOutcome) {
      return calculateInterviewFameImpact({
        player,
        club: currentClub,
        league: currentLeague,
        scenario: interviewOutcome.scenario || interviewEvent?.scenario || 'STANDARD',
        choiceId: interviewOutcome.choiceId,
        skipped: false,
      });
    }
    if (interviewSkipped && interviewEvent) {
      return calculateInterviewFameImpact({
        player,
        club: currentClub,
        league: currentLeague,
        scenario: interviewEvent.scenario || 'STANDARD',
        skipped: true,
      });
    }
    return { followersDelta: 0, reputationDelta: 0, socialNote: null };
  }, [status, player, currentClub, currentLeague, interviewOutcome, interviewSkipped, interviewEvent]);

  const totalFollowersPreview = matchFamePreview.followersDelta + interviewFamePreview.followersDelta;
  const totalRepPreview = matchFamePreview.reputationDelta + interviewFamePreview.reputationDelta;

  return (
    <div className="min-h-screen bg-[#F8F7F3] py-5 px-4 sm:px-6 relative">
      <div className="w-full max-w-[1440px] mx-auto space-y-5">
        {/* Top Broadcast Scoreboard */}
        <div className="pitch-hero text-white rounded-2xl p-4 sm:p-5 shadow-md border border-emerald-500/20">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3">
            <span className="font-semibold inline-flex items-center gap-2">
              {specialCtx?.competitionLogoUrl && (
                <span className="w-5 h-5 rounded bg-white/95 p-0.5 inline-flex items-center justify-center shrink-0">
                  <img
                    src={specialCtx.competitionLogoUrl}
                    alt={specialCtx.shortBadge}
                    className="w-full h-full object-contain"
                  />
                </span>
              )}
              <span>
                {specialCtx
                  ? specialCtx.title
                  : `แมตช์ลีกนัดที่ ${currentFixture.round} / 18 • สัปดาห์ที่ ${currentFixture.week}`}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-stat font-bold text-emerald-400">
              <span
                className={`w-2 h-2 rounded-full ${
                  status === 'PLAYING' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
              />
              {status === 'PREMATCH'
                ? 'PRE-MATCH'
                : status === 'HALFTIME'
                  ? 'HALF TIME'
                  : status === 'FULLTIME'
                    ? 'FULL TIME'
                    : `${minute}' LIVE`}
            </span>
          </div>

          <div className="grid grid-cols-3 items-center gap-2">
            {/* Home Club */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <ClubBadge club={currentFixture.homeClub} size="md" />
              <div className="min-w-0">
                <p className="font-bold text-xs sm:text-base truncate">{currentFixture.homeClub.name}</p>
                <p className="text-[11px] text-slate-400">
                  {currentFixture.isHome ? 'ทีมของคุณ (เหย้า)' : 'เจ้าบ้าน'}
                </p>
              </div>
            </div>

            {/* Score & Clock */}
            <div className="text-center">
              <div className="inline-flex items-center gap-3 bg-white/10 rounded-2xl px-4 sm:px-6 py-2">
                <span className="font-stat font-extrabold text-2xl sm:text-4xl">{homeScore}</span>
                <span className="text-slate-400 font-bold">-</span>
                <span className="font-stat font-extrabold text-2xl sm:text-4xl">{awayScore}</span>
              </div>
              <p className="font-stat text-xs font-bold text-emerald-400 mt-1.5">{minute}&apos; / 90&apos;</p>
            </div>

            {/* Away Club */}
            <div className="flex items-center justify-end gap-2.5 sm:gap-3 text-right">
              <div className="min-w-0">
                <p className="font-bold text-xs sm:text-base truncate">{currentFixture.awayClub.name}</p>
                <p className="text-[11px] text-slate-400">
                  {!currentFixture.isHome ? 'ทีมของคุณ (เยือน)' : 'ทีมเยือน'}
                </p>
              </div>
              <ClubBadge club={currentFixture.awayClub} size="md" />
            </div>
          </div>

          {/* Player Live Match Bar */}
          {!isUnavailable && (
            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded-md font-bold ${
                    redCard
                      ? 'bg-rose-500/25 text-rose-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {redCard
                    ? `โดนไล่ออก (${sentOffMinute}')`
                    : isStarter
                      ? '11 ตัวจริง'
                      : 'ตัวสำรอง (ลงนาที 60)'}
                </span>
                <span className="font-semibold text-slate-200">
                  {player.name} ({player.position})
                </span>
                {/* Discipline Card Badges */}
                {yellowCards > 0 && (
                  <span
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300 font-stat text-[11px] font-bold"
                    title="ใบเหลือง"
                  >
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-amber-400 inline-block" />
                    {yellowCards > 1 ? `×${yellowCards}` : ''}
                  </span>
                )}
                {redCard && (
                  <span
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-500/50 text-rose-300 font-stat text-[11px] font-bold"
                    title="ใบแดง (แบนนัดหน้า)"
                  >
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-rose-500 inline-block" />
                    RED
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3.5 font-stat">
                <span className="hidden sm:inline text-slate-400">
                  แผน:{' '}
                  <strong className="text-slate-200">
                    {MENTALITY_PROFILES[mentality].shortLabel}
                  </strong>
                </span>
                <span>
                  ประตู: <strong className="text-emerald-400">{goals}</strong>
                </span>
                <span>
                  แอสซิสต์: <strong className="text-sky-400">{assists}</strong>
                </span>
                <span>
                  Live Rating:{' '}
                  <strong className={`px-2 py-0.5 rounded-md ${ratingBadgeClass}`}>
                    {exactRating.toFixed(1)}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Tactical Fit + Squad Rival Briefing Strip (Club League & Continental Cup) */}
        {!isUnavailable && !isNationalMatch && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Tactical Style Fit Card */}
            <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  
                  <span>Tactical Style Fit</span>
                </div>
                <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                  {tacticFit.tacticLabel}
                </p>
                <p className="text-[11px] text-slate-500">{tacticFit.tierLabel}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="font-stat font-extrabold text-lg text-slate-900">
                  {tacticFit.fitScore}
                  <span className="text-xs text-slate-400">/100</span>
                </span>
                <span
                  className={`block font-stat text-[11px] font-bold ${
                    tacticFit.tacticFitMod > 0
                      ? 'text-emerald-600'
                      : tacticFit.tacticFitMod < 0
                        ? 'text-rose-600'
                        : 'text-slate-500'
                  }`}
                >
                  {tacticFit.tacticFitMod > 0
                    ? `+${tacticFit.tacticFitMod}% โบนัสแผน`
                    : tacticFit.tacticFitMod < 0
                      ? `${tacticFit.tacticFitMod}% ปรับตัว`
                      : 'สมดุล (0%)'}
                </span>
              </div>
            </div>

            {/* Squad Rival Selection Comparison */}
            <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  
                  <span>แย่งตำแหน่ง {player.position} ({isStarter ? 'คุณชนะคัดเลือก' : 'สำรอง'})</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs">
                  <span className="font-bold text-slate-900">
                    คุณ <span className="font-stat text-emerald-700">OVR {lineupEval.playerOvr}</span>{' '}
                    <span className="font-stat text-[11px] text-slate-500">
                      (Score {lineupEval.playerSelectionScore})
                    </span>
                  </span>
                  <span className="text-slate-300 font-bold">vs</span>
                  <span className="font-semibold text-slate-600">
                    {squadRival.name}{' '}
                    <span className="font-stat text-slate-700">OVR {squadRival.ovr}</span>{' '}
                    <span className="font-stat text-[11px] text-slate-400">
                      (Score {lineupEval.rivalSelectionScore})
                    </span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">{lineupEval.reasonText}</p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold shrink-0 ${
                  isStarter
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {isStarter ? '11 ตัวจริง' : 'ตัวสำรอง'}
              </span>
            </div>
          </div>
        )}

        {/* Main 2-Column Match View: 2D Tactical Radar + Live Commentary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 2D Tactical Radar & Controls */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  2D Tactical Radar
                </span>
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: currentFixture.homeClub.primary_color }}
                    />
                    {currentFixture.homeClub.short_name}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: currentFixture.awayClub.primary_color }}
                    />
                    {currentFixture.awayClub.short_name}
                  </span>
                  {!isUnavailable && !redCard && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <span className="w-2.5 h-2.5 rounded-full ring-2 ring-amber-400 bg-white inline-block" />
                      คุณ
                    </span>
                  )}
                </div>
              </div>

              {/* Minimalist 2D SVG Pitch */}
              <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden border border-emerald-700/30 bg-[#059669]">
                <svg viewBox="0 0 100 62" className="w-full h-full">
                  {[0, 20, 40, 60, 80].map((x) => (
                    <rect key={x} x={x} y={0} width={10} height={62} fill="#047857" opacity="0.28" />
                  ))}
                  <rect
                    x="2"
                    y="2"
                    width="96"
                    height="58"
                    fill="none"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.45"
                  />
                  <line
                    x1="50"
                    y1="2"
                    x2="50"
                    y2="60"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.45"
                  />
                  <circle
                    cx="50"
                    cy="31"
                    r="8"
                    fill="none"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.45"
                  />
                  <circle cx="50" cy="31" r="0.8" fill="rgba(255,255,255,0.8)" />
                  <rect
                    x="2"
                    y="15"
                    width="13"
                    height="32"
                    fill="none"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.45"
                  />
                  <rect
                    x="2"
                    y="22"
                    width="5"
                    height="18"
                    fill="none"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.45"
                  />
                  <rect
                    x="85"
                    y="15"
                    width="13"
                    height="32"
                    fill="none"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.45"
                  />
                  <rect
                    x="93"
                    y="22"
                    width="5"
                    height="18"
                    fill="none"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.45"
                  />

                  {/* Subtle Ball Motion Trail */}
                  {ballTrail.length > 1 &&
                    ballTrail.map((pt, idx) => {
                      const cy = (pt.y / 100) * 58 + 2;
                      const opacity = ((idx + 1) / (ballTrail.length + 1)) * 0.42;
                      const r = 0.55 + (idx / ballTrail.length) * 0.55;
                      return (
                        <circle
                          key={`TR_${idx}`}
                          cx={pt.x}
                          cy={cy}
                          r={r}
                          fill="#FFFFFF"
                          opacity={opacity}
                        />
                      );
                    })}

                  {smoothRadar.homePlayers.map((p, idx) => {
                    const isUser = !isUnavailable && currentFixture.isHome && idx === playerDotIdx;
                    if (isUser && redCard) return null;
                    const cy = (p.y / 100) * 58 + 2;
                    return (
                      <g key={`H_${idx}`} transform={`translate(${p.x.toFixed(2)}, ${cy.toFixed(2)})`}>
                        <circle cx="0" cy="0.5" r={isUser ? '2.2' : '1.75'} fill="rgba(0,0,0,0.22)" />
                        {isUser && (
                          <>
                            <circle
                              cx="0"
                              cy="0"
                              r="4.2"
                              fill="none"
                              stroke="#FBBF24"
                              strokeWidth="0.55"
                              opacity="0.45"
                            />
                            <circle cx="0" cy="0" r="3.2" fill="none" stroke="#FBBF24" strokeWidth="0.9" />
                          </>
                        )}
                        <circle
                          cx="0"
                          cy="0"
                          r={isUser ? '2.1' : '1.7'}
                          fill={currentFixture.homeClub.primary_color}
                          stroke="#FFFFFF"
                          strokeWidth="0.45"
                        />
                      </g>
                    );
                  })}

                  {smoothRadar.awayPlayers.map((p, idx) => {
                    const isUser = !isUnavailable && !currentFixture.isHome && idx === playerDotIdx;
                    if (isUser && redCard) return null;
                    const cy = (p.y / 100) * 58 + 2;
                    return (
                      <g key={`A_${idx}`} transform={`translate(${p.x.toFixed(2)}, ${cy.toFixed(2)})`}>
                        <circle cx="0" cy="0.5" r={isUser ? '2.2' : '1.75'} fill="rgba(0,0,0,0.22)" />
                        {isUser && (
                          <>
                            <circle
                              cx="0"
                              cy="0"
                              r="4.2"
                              fill="none"
                              stroke="#FBBF24"
                              strokeWidth="0.55"
                              opacity="0.45"
                            />
                            <circle cx="0" cy="0" r="3.2" fill="none" stroke="#FBBF24" strokeWidth="0.9" />
                          </>
                        )}
                        <circle
                          cx="0"
                          cy="0"
                          r={isUser ? '2.1' : '1.7'}
                          fill={currentFixture.awayClub.primary_color}
                          stroke="#FFFFFF"
                          strokeWidth="0.45"
                        />
                      </g>
                    );
                  })}

                  <g
                    transform={`translate(${smoothRadar.ball.x.toFixed(2)}, ${((smoothRadar.ball.y / 100) * 58 + 2).toFixed(2)})`}
                  >
                    <circle cx="0" cy="0.45" r="1.45" fill="rgba(0,0,0,0.28)" />
                    <circle
                      cx="0"
                      cy="0"
                      r="1.4"
                      fill="#FFFFFF"
                      stroke="#0F172A"
                      strokeWidth="0.55"
                    />
                  </g>
                </svg>

                {/* PRE-MATCH OVERLAY */}
                {status === 'PREMATCH' && (
                  <div className="absolute inset-0 bg-slate-900/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center text-white">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
                      Matchday Ready • {tacticFit.tacticLabel}
                    </p>
                    <h3 className="text-lg sm:text-xl font-extrabold mb-4">
                      {currentFixture.homeClub.short_name} vs {currentFixture.awayClub.short_name}
                    </h3>

                    <button
                      type="button"
                      onClick={handleKickOff}
                      className="inline-flex items-center gap-2 bg-[#059669] hover:bg-[#10B981] text-white font-bold text-sm px-6 py-3 rounded-xl shadow-lg transition-all cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>เขี่ยบอลเริ่มเกม (Kick-Off)</span>
                    </button>
                  </div>
                )}

                {/* HALF-TIME TACTICAL ADJUSTMENT OVERLAY */}
                {status === 'HALFTIME' && (
                  <div className="absolute inset-0 bg-slate-900/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center text-white">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                      Half-Time Briefing (45&apos;)
                    </span>
                    <h3 className="text-lg font-extrabold mb-1">
                      พักครึ่ง: {currentFixture.homeClub.short_name} {homeScore} - {awayScore}{' '}
                      {currentFixture.awayClub.short_name}
                    </h3>
                    <p className="text-[11px] text-slate-300 mb-3">
                      ปรับแผนการเล่นสำหรับครึ่งหลังได้ทันที
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 w-full max-w-sm mb-2">
                      {MENTALITY_ORDER.map((mId) => {
                        const prof = MENTALITY_PROFILES[mId];
                        const active = mentality === mId;
                        return (
                          <button
                            key={mId}
                            type="button"
                            onClick={() => handleSelectMentality(mId)}
                            className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-emerald-500 text-white border-emerald-400'
                                : 'bg-slate-800/80 text-slate-200 border-white/15 hover:bg-slate-700/80'
                            }`}
                          >
                            {prof.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-slate-300 mb-4">
                      {MENTALITY_PROFILES[mentality].description}
                    </p>
                    <button
                      type="button"
                      onClick={handleResumeHalfTime}
                      className="inline-flex items-center gap-2 bg-[#059669] hover:bg-[#10B981] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-lg transition-all cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>ลงสนามครึ่งหลัง</span>
                    </button>
                  </div>
                )}
              </div>

              {/* LIVE CONTROLS + TOUCHLINE MENTALITY SWITCHER */}
              {status === 'PLAYING' && (
                <div className="mt-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsManualPause((p) => !p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {isManualPause ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        <span>{isManualPause ? 'เล่นต่อ' : 'พักชั่วคราว'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                          speed === 2
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <FastForward className="w-3.5 h-3.5" />
                        <span>ความเร็ว {speed}x</span>
                      </button>
                    </div>

                    {(isUnavailable || redCard) && (
                      <button
                        type="button"
                        onClick={handleQuickSimToEnd}
                        className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        ข้ามไปจบเกมทันที →
                      </button>
                    )}
                  </div>

                  {!isUnavailable && !redCard && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                        
                        <span>Mentality ข้างสนาม:</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {MENTALITY_ORDER.map((mId) => {
                          const prof = MENTALITY_PROFILES[mId];
                          const active = mentality === mId;
                          return (
                            <button
                              key={mId}
                              type="button"
                              onClick={() => handleSelectMentality(mId)}
                              title={prof.description}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {prof.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* KEY MOMENT POP-UP MODAL — CRISP BROADCAST DECISION UI */}
            {(status === 'PAUSED_MOMENT' || status === 'MOMENT_RESULT') && liveActiveMoment && (
              <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop">
                <div
                  className={`bg-white rounded-2xl border overflow-hidden max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-modal-pop ${
                    liveActiveMoment.isSetPiece ? 'border-amber-500/80' : 'border-emerald-500/80'
                  }`}
                >
                  {/* Dark Broadcast Situation Header */}
                  <div className="pitch-hero px-5 py-4 text-white border-b border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${
                          liveActiveMoment.isSetPiece
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35'
                            : 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/35'
                        }`}
                      >
                        {liveActiveMoment.isSetPiece ? null : null}
                        {liveActiveMoment.isSetPiece ? 'SET PIECE' : 'KEY MOMENT'} • {liveActiveMoment.minute}&apos;
                      </span>

                      <div className="flex items-center gap-1.5 font-stat text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-white/10 text-slate-200 font-bold">
                          คู่แข่ง OVR {liveActiveMoment.opponentOvr}
                        </span>
                        {hasFatiguePenalty && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/40 text-rose-200 font-bold"
                            title={`ความล้า ${player.fatigue}/100 ลดโอกาสสำเร็จทุกแอ็กชัน -${fatiguePenaltyVal}%`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            ล้า -{fatiguePenaltyVal}%
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                      {liveActiveMoment.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                      {liveActiveMoment.description}
                    </p>
                  </div>

                  {/* Body */}
                  <div className="p-4 sm:p-5">
                    {status === 'PAUSED_MOMENT' ? (
                      <div className="space-y-2.5">
                        {liveActiveMoment.options.map((opt) => {
                          const bd = opt.probBreakdown;
                          const actionStyle =
                            opt.actionType === 'SHOOT' || opt.actionType === 'FREE_KICK' || opt.actionType === 'PENALTY'
                              ? { icon: '🎯', tag: 'ยิงประตู', pill: 'bg-emerald-600 text-white' }
                              : opt.actionType === 'DRIBBLE'
                                ? { icon: '⚡', tag: 'เลี้ยงบอล', pill: 'bg-amber-500 text-slate-950' }
                                : opt.actionType === 'PASS' || opt.actionType === 'CROSS'
                                  ? { icon: '↗️', tag: 'จ่ายบอล', pill: 'bg-sky-600 text-white' }
                                  : opt.actionType === 'TACKLE'
                                    ? { icon: '🛡️', tag: 'เข้าสกัด', pill: 'bg-rose-600 text-white' }
                                    : { icon: '⚽', tag: ACTION_CONFIG[opt.actionType]?.label || opt.actionType, pill: 'bg-violet-600 text-white' };

                          const barColor =
                            opt.chance >= 65
                              ? 'bg-emerald-500'
                              : opt.chance >= 40
                                ? 'bg-amber-500'
                                : 'bg-rose-500';
                          const textColor =
                            opt.chance >= 65
                              ? 'text-emerald-600'
                              : opt.chance >= 40
                                ? 'text-amber-600'
                                : 'text-rose-600';

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleChooseOption(opt.id)}
                              className="w-full text-left p-3.5 rounded-xl bg-slate-50/80 hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-500 transition-all flex items-center justify-between gap-4 cursor-pointer group"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <span className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-lg shrink-0 shadow-2xs">
                                  {actionStyle.icon}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${actionStyle.pill} shrink-0`}>
                                      {actionStyle.tag}
                                    </span>
                                    {opt.actionType === 'TACKLE' && (
                                      <span className="text-[10px] font-bold text-rose-600">
                                        เสี่ยงใบเหลือง
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-extrabold text-sm text-slate-900 group-hover:text-emerald-700 leading-snug mt-1">
                                    {opt.label}
                                  </p>
                                  {showFormula && bd && (
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[10px] font-stat text-slate-500">
                                      <span>ฐาน {bd.baseRate}%</span>
                                      <span className={bd.statDiff >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                                        พลัง {bd.statDiff >= 0 ? `+${bd.statDiff}` : bd.statDiff}%
                                      </span>
                                      <span className={bd.moraleMod >= 0 ? 'text-sky-600' : 'text-amber-600'}>
                                        ใจ {bd.moraleMod >= 0 ? `+${bd.moraleMod}` : bd.moraleMod}%
                                      </span>
                                      {bd.hasFatiguePenalty && (
                                        <span className="text-rose-600 font-bold">ล้า -{bd.fatiguePenalty}%</span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Clean Chance Gauge */}
                              <div className="w-20 shrink-0 text-right">
                                <span className={`font-stat font-extrabold text-xl leading-none ${textColor}`}>
                                  {opt.chance}%
                                </span>
                                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden mt-1.5">
                                  <div
                                    className={`h-full rounded-full ${barColor}`}
                                    style={{ width: `${Math.min(100, Math.max(6, opt.chance))}%` }}
                                  />
                                </div>
                              </div>
                            </button>
                          );
                        })}

                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setShowFormula((v) => !v)}
                            className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showFormula ? 'ซ่อนรายละเอียดตัวคูณ ▲' : 'ดูรายละเอียดตัวคูณ ▼'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      momentOutcome && (
                        <div
                          className={`rounded-xl border p-4 ${
                            momentOutcome.redCard
                              ? 'bg-rose-50 border-rose-300'
                              : momentOutcome.success
                                ? 'bg-emerald-50 border-emerald-200'
                                : 'bg-rose-50 border-rose-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 font-bold text-sm">
                              {momentOutcome.redCard ? (
                                <>
                                  
                                  <span className="text-rose-800">โดนใบแดงไล่ออกจากสนาม! (แบนนัดหน้า)</span>
                                </>
                              ) : momentOutcome.success ? (
                                <>
                                  
                                  <span className="text-emerald-800">
                                    ตัดสินใจเฉียบขาด! (โอกาส {momentOutcome.chance}%)
                                  </span>
                                </>
                              ) : (
                                <>
                                  
                                  <span className="text-rose-800">
                                จังหวะนี้พลาดไป (โอกาส {momentOutcome.chance}%)
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {momentOutcome.yellowCard && !momentOutcome.redCard && (
                            <span className="font-stat text-xs font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300">
                              🟨 ใบเหลือง
                            </span>
                          )}
                          {momentOutcome.redCard && (
                            <span className="font-stat text-xs font-bold px-2 py-0.5 rounded-md bg-rose-600 text-white">
                              🟥 -1.5 Rating
                            </span>
                          )}
                          <span className="font-stat text-xs font-bold px-2 py-0.5 rounded-md bg-white text-slate-800 border border-slate-200">
                            Key Moment {momentOutcome.success ? '+0.4' : '-0.35'}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700">{momentOutcome.commentary}</p>
                      <button
                        type="button"
                        onClick={handleResumeAfterMoment}
                        className="mt-3.5 inline-flex items-center gap-2 bg-slate-900 hover:bg-[#059669] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{momentOutcome.redCard ? 'รับชมเกมต่อจากห้องแต่งตัว' : 'แข่งขันต่อ'}</span>
                      </button>
                    </div>
                  )
                )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Live Text Commentary */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs h-full flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  
                  Live Text Commentary
                </span>
                <span className="font-stat text-xs text-slate-400">{commentary.length} เหตุการณ์</span>
              </div>

              <div className="flex-1 overflow-y-auto max-h-[450px] py-3 space-y-2.5 pr-1">
                {commentary.length === 0 ? (
                  <div className="text-center py-12 text-xs text-slate-400">
                    กด &quot;เขี่ยบอลเริ่มเกม&quot; เพื่อรับชมการถ่ายทอดสดและจังหวะสำคัญ
                  </div>
                ) : (
                  commentary.map((ev) => (
                    <div
                      key={ev.id}
                      className={`rounded-xl px-3 py-2.5 text-xs border ${
                        ev.type === 'GOAL' || ev.type === 'SUCCESS'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                          : ev.type === 'KEY_MOMENT'
                            ? 'bg-amber-50 border-amber-200 text-amber-900 font-bold'
                            : ev.type === 'WHISTLE'
                              ? 'bg-slate-900 border-slate-900 text-white font-semibold'
                              : ev.type === 'WARNING'
                                ? 'bg-rose-50 border-rose-200 text-rose-800'
                                : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`}
                    >
                      <span className="font-stat font-bold opacity-75 mr-2">{ev.minute}&apos;</span>
                      <span>{ev.text}</span>
                    </div>
                  ))
                )}
                <div ref={commentaryEndRef} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* POST-MATCH SUMMARY MODAL — BROADCAST FULL-TIME & MIXED ZONE */}
      {status === 'FULLTIME' && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col animate-modal-pop">
            {/* 1. Dark Stadium Broadcast Scoreboard Hero */}
            <div className="pitch-hero px-5 py-5 text-white border-b border-white/10 shrink-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-white/10 text-emerald-300 border border-emerald-400/30">
                    FULL TIME • {specialCtx ? specialCtx.shortBadge : `นัดที่ ${currentFixture.round}`}
                  </span>
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded ${
                      teamResult === 'WIN'
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : teamResult === 'LOSS'
                          ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                          : 'bg-slate-500/30 text-slate-200 border border-white/20'
                    }`}
                  >
                    {matchResultLabel}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {redCard && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-rose-600 text-white">
                      🟥 ใบแดง
                    </span>
                  )}
                  {!isUnavailable && postMatchPreview.isMotm && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                      
                      MOTM
                    </span>
                  )}
                </div>
              </div>

              {/* Giant Broadcast Scoreline */}
              <div className="flex items-center justify-between gap-3 py-1">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <ClubBadge club={currentFixture.homeClub} size="md" />
                  <div className="min-w-0">
                    <p className="font-display font-extrabold text-lg sm:text-xl text-white truncate leading-tight">
                      {currentFixture.homeClub.short_name}
                    </p>
                    <p className="text-[10px] text-slate-300 truncate">{currentFixture.homeClub.name}</p>
                  </div>
                </div>

                <div className="text-center px-3 shrink-0">
                  <div className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight flex items-center justify-center gap-2">
                    <span>{homeScore}</span>
                    <span className="text-emerald-400/60 text-2xl">-</span>
                    <span>{awayScore}</span>
                  </div>
                  {penalties && (
                    <span className="inline-block mt-1 text-[10px] font-stat font-extrabold px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40">
                      จุดโทษ {penalties.myPen} - {penalties.oppPen}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1 text-right">
                  <div className="min-w-0">
                    <p className="font-display font-extrabold text-lg sm:text-xl text-white truncate leading-tight">
                      {currentFixture.awayClub.short_name}
                    </p>
                    <p className="text-[10px] text-slate-300 truncate">{currentFixture.awayClub.name}</p>
                  </div>
                  <ClubBadge club={currentFixture.awayClub} size="md" />
                </div>
              </div>

              {/* Integrated Player Performance Bar */}
              {!isUnavailable && (
                <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl font-stat font-extrabold text-xl flex items-center justify-center shadow-sm shrink-0 ${ratingBadgeClass}`}
                    >
                      {exactRating.toFixed(1)}
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white">
                        Match Rating {postMatchPreview.isMotm ? '⭐ แมนออฟเดอะแมตช์' : ''}
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        {goals} ประตู • {assists} แอสซิสต์ • Key Moments {keyMomentsSuccess}/
                        {keyMomentsSuccess + keyMomentsFail}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(player.position === 'GK' || player.position === 'CB') && oppTeamScore === 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                        Clean Sheet
                      </span>
                    )}
                    {yellowCards > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-400/20 text-amber-200">
                        🟨 ใบเหลือง {yellowCards}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Scrollable Body: Impact Strip + Press Interview */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {!isUnavailable ? (
                <>
                  {/* Compact 4-Metric Impact Row */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      {
                        label: 'โค้ช',
                        val: effectiveTrustDelta > 0 ? `+${effectiveTrustDelta}` : `${effectiveTrustDelta}`,
                        num: effectiveTrustDelta,
                        icon: ShieldCheck,
                        iconCls: 'text-emerald-600',
                      },
                      {
                        label: 'กำลังใจ',
                        val:
                          postMatchPreview.moraleDelta > 0
                            ? `+${postMatchPreview.moraleDelta}`
                            : `${postMatchPreview.moraleDelta}`,
                        num: postMatchPreview.moraleDelta,
                        icon: Smile,
                        iconCls: 'text-sky-600',
                      },
                      {
                        label: 'ผู้ติดตาม',
                        val: formatFollowerDelta(totalFollowersPreview),
                        num: totalFollowersPreview,
                        icon: Users,
                        iconCls: 'text-violet-600',
                      },
                      {
                        label: 'ชื่อเสียง',
                        val: totalRepPreview > 0 ? `+${totalRepPreview}` : `${totalRepPreview}`,
                        num: totalRepPreview,
                        icon: Sparkles,
                        iconCls: 'text-amber-500',
                      },
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <div
                          key={m.label}
                          className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2.5 text-center"
                        >
                          <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-slate-500">
                            <Icon className={`w-3 h-3 ${m.iconCls}`} />
                            <span>{m.label}</span>
                          </div>
                          <p
                            className={`font-stat font-extrabold text-sm sm:text-base mt-0.5 ${
                              m.num > 0
                                ? 'text-emerald-600'
                                : m.num < 0
                                  ? 'text-rose-600'
                                  : 'text-slate-500'
                            }`}
                          >
                            {m.val}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* MIXED ZONE PRESS INTERVIEW (NO STAT SPOILERS ON CHOICES!) */}
                  {interviewEvent && !interviewSkipped && (
                    <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center shrink-0">
                            
                          </span>
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">
                              {interviewEvent.badgeLabel}
                            </p>
                            <p className="text-[10px] text-slate-500">{interviewEvent.journalist}</p>
                          </div>
                        </div>
                        {!interviewOutcome && (
                          <button
                            type="button"
                            onClick={() => setInterviewSkipped(true)}
                            className="text-[11px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            เดินผ่านสื่อ →
                          </button>
                        )}
                      </div>

                      <blockquote className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed bg-white rounded-xl px-3.5 py-3 border-l-4 border-l-emerald-500 border border-slate-200/80">
                        “{interviewEvent.question}”
                      </blockquote>

                      {!interviewOutcome ? (
                        <div className="space-y-2">
                          {interviewEvent.choices.map((ch, idx) => {
                            const toneAccent =
                              idx === 0
                                ? 'border-l-emerald-500'
                                : idx === 1
                                  ? 'border-l-amber-500'
                                  : 'border-l-rose-500';
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => handleAnswerInterview(ch.id)}
                                className={`w-full text-left px-3.5 py-3 rounded-xl bg-white border border-slate-200 border-l-4 ${toneAccent} hover:border-emerald-500 hover:bg-emerald-50/40 transition-all cursor-pointer space-y-1`}
                              >
                                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wide text-slate-500">
                                  {ch.toneLabel}
                                </span>
                                <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-snug">
                                  {ch.label}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-white border border-emerald-200 p-3.5 space-y-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                            📰 พาดหัวข่าวหลังเกม
                          </span>
                          <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                            {interviewOutcome.headline}
                          </p>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            {interviewOutcome.reactionText}
                          </p>
                          {interviewFamePreview.socialNote && (
                            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-slate-700">
                                {interviewFamePreview.socialNote}
                              </span>
                              <span
                                className={`font-stat font-extrabold px-2 py-0.5 rounded ${
                                  interviewFamePreview.followersDelta >= 0
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                ผู้ติดตาม {formatFollowerDelta(interviewFamePreview.followersDelta)}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 flex items-center gap-2.5">
                  
                  <span>
                    คุณไม่ได้ลงสนามในนัดนี้ ({unavailableReason}) ตารางคะแนนลีกและผลการแข่งขันคู่อื่นจะถูกอัปเดตทันที
                  </span>
                </div>
              )}
            </div>

            {/* 3. Sticky Footer Action */}
            <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/70 shrink-0">
              <button
                type="button"
                disabled={needsInterviewAction}
                onClick={handleConfirmFinish}
                className={`w-full inline-flex items-center justify-center gap-2 font-extrabold text-sm py-3 px-5 rounded-xl transition-all ${
                  needsInterviewAction
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                }`}
              >
                
                <span>
                  {needsInterviewAction
                    ? 'เลือกคำตอบให้สัมภาษณ์สื่อ (หรือกดเดินผ่านสื่อ) เพื่อไปต่อ'
                    : specialCtx?.type === 'WORLD_CUP'
                      ? 'ยืนยันผลการแข่งขัน & กลับสู่ฟุตบอลโลก'
                      : specialCtx?.type === 'CONTINENTAL_CUP'
                        ? 'ยืนยันผลการแข่งขัน & ดูสายการแข่งขันถ้วยทวีป'
                        : 'ยืนยันผลการแข่งขัน & กลับหน้าหลัก'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
