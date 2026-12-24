import { useState, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crosshair,
  Flame,
  Globe,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getNationalityById, getTrialClubs } from '../data/mockDatabase';
import { calculateOVR, formatCurrency } from '../engine/playerEngine';
import {
  PHYSICAL_APPROACHES,
  TECHNICAL_APPROACHES,
  TRIAL_MATCH_BASE_SCORE,
  calculatePassThreshold,
  calculatePositionTechStat,
  calculateTrialMatchScore,
  evaluatePhysicalTest,
  evaluateTechnicalDrill,
  generateTrialKeyMoments,
  resolveTrialKeyMoment,
  evaluateTrialFinalResult,
} from '../engine/trialEngine';
import { ACTION_CONFIG } from '../engine/matchEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';

function StageThresholdBar({ label, weightLabel, score, threshold }) {
  const diff = Number((score - threshold).toFixed(1));
  const passedStage = score >= threshold;
  const nearStage = score >= threshold - 5;

  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div>
          <span className="font-bold text-slate-800">{label}</span>
          <span className="ml-1.5 text-[11px] text-slate-400">({weightLabel})</span>
        </div>
        <div className="flex items-center gap-2 font-stat">
          <span
            className={`font-extrabold text-sm ${
              passedStage ? 'text-emerald-700' : nearStage ? 'text-amber-600' : 'text-rose-600'
            }`}
          >
            {score.toFixed(1)}
          </span>
          <span className="text-[11px] text-slate-400">/ เกณฑ์ {threshold.toFixed(1)}</span>
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              passedStage
                ? 'bg-emerald-100 text-emerald-700'
                : nearStage
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-rose-100 text-rose-700'
            }`}
          >
            {diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Progress bar with vertical Club Threshold marker */}
      <div className="relative h-2.5 w-full rounded-full bg-slate-200/80 overflow-visible">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            passedStage ? 'bg-emerald-600' : nearStage ? 'bg-amber-500' : 'bg-rose-500'
          }`}
          style={{ width: `${Math.min(100, Math.max(2, score))}%` }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-slate-900 rounded-full"
          style={{ left: `${Math.min(98, Math.max(2, threshold))}%` }}
          title={`เกณฑ์ผ่านสโมสร: ${threshold}`}
        />
      </div>
    </div>
  );
}

export default function ClubTrials() {
  const {
    state,
    gameDate,
    theme,
    toggleTheme,
    currencySymbol,
    dbVersion,
    signTrialContract,
    recordTrialFailure,
    resetCareer,
  } = useGame();
  const { player, failedTrialClubIds, season, trialRegion } = state;

  const trialClubs = useMemo(() => {
    const regionCountryId = trialRegion?.countryId || player?.nationality_id || 'ENG';
    const clubs = getTrialClubs(regionCountryId, trialRegion?.trialClubIds);
    return clubs.length > 0 ? clubs : getTrialClubs(regionCountryId);
  }, [trialRegion?.countryId, trialRegion?.trialClubIds, player?.nationality_id, dbVersion]);
  const playerNation = useMemo(
    () => getNationalityById(player?.nationality_id || 'THA'),
    [player?.nationality_id]
  );
  const ovr = useMemo(
    () => (player ? calculateOVR(player.attributes, player.position) : 50),
    [player]
  );

  const [selectedClub, setSelectedClub] = useState(null);
  const [stage, setStage] = useState('SELECT'); // 'SELECT' | 'PHYSICAL' | 'TECHNICAL' | 'MATCH' | 'RESULT'

  const [physicalResult, setPhysicalResult] = useState(null);
  const [technicalResult, setTechnicalResult] = useState(null);
  const [trialMoments, setTrialMoments] = useState([]);
  const [momentIdx, setMomentIdx] = useState(0);
  const [matchResults, setMatchResults] = useState([]);
  const [lastMomentOutcome, setLastMomentOutcome] = useState(null);
  const [finalEvaluation, setFinalEvaluation] = useState(null);

  if (!player) return null;

  const selectedClubThreshold = selectedClub
    ? calculatePassThreshold(selectedClub, player?.difficulty)
    : 55;
  const runningMatchScore = calculateTrialMatchScore(matchResults);
  const posTechPreview = calculatePositionTechStat(player);
  const hasFatiguePenalty = player.fatigue > 60;
  const fatiguePenaltyVal = hasFatiguePenalty ? Number(((player.fatigue - 60) * 0.45).toFixed(1)) : 0;

  const startClubTrial = (club) => {
    setSelectedClub(club);
    setPhysicalResult(null);
    setTechnicalResult(null);
    setTrialMoments(generateTrialKeyMoments(player, club));
    setMomentIdx(0);
    setMatchResults([]);
    setLastMomentOutcome(null);
    setFinalEvaluation(null);
    setStage('PHYSICAL');
  };

  const handlePhysicalChoice = (approachId) => {
    const res = evaluatePhysicalTest(player, selectedClub, approachId);
    setPhysicalResult(res);
  };

  const handleTechnicalChoice = () => {
    const res = evaluateTechnicalDrill(player, selectedClub);
    setTechnicalResult(res);
  };

  const handleTrialMomentChoice = (optionId) => {
    const currentMoment = trialMoments[momentIdx];
    const outcome = resolveTrialKeyMoment(currentMoment, optionId);
    const updatedMatches = [...matchResults, outcome];
    setMatchResults(updatedMatches);
    setLastMomentOutcome(outcome);
  };

  const advanceAfterMoment = () => {
    setLastMomentOutcome(null);
    if (momentIdx + 1 < trialMoments.length) {
      setMomentIdx(momentIdx + 1);
    } else {
      const evaluation = evaluateTrialFinalResult({
        physicalScore: physicalResult.score,
        technicalScore: technicalResult.score,
        matchScores: matchResults,
        club: selectedClub,
        difficulty: player?.difficulty,
      });
      setFinalEvaluation(evaluation);
      setStage('RESULT');
    }
  };

  const handleRetryAnotherClub = () => {
    if (finalEvaluation?.status === 'FAILED') {
      recordTrialFailure(selectedClub, physicalResult?.fatigueGain || 8);
    }
    setSelectedClub(null);
    setStage('SELECT');
  };

  const handleWaitlistRetrial = () => {
    startClubTrial(selectedClub);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F3] py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-[1440px] mx-auto">
        {/* Top Player Strip */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-stat font-bold flex items-center justify-center text-sm">
              {player.position}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">{player.name}</h1>
                <span className="text-xs font-semibold text-slate-500">
                  {playerNation.flag} {playerNation.name}
                </span>
                <OvrBadge ovr={ovr} size="sm" />
              </div>
              <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <Calendar className="w-3 h-3" />
                  {gameDate.formatted} (ฤดูกาล {gameDate.seasonLabel})
                </span>
                <span>• อายุ {player.age} ปี</span>
                <span>• ความฟิต {player.fitness}%</span>
                <span>
                  • เงินทุน{' '}
                  <span className="font-stat font-semibold text-slate-700">
                    {formatCurrency(player.money, currencySymbol)}
                  </span>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            {stage === 'SELECT' && (
              <button
                type="button"
                onClick={resetCareer}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>สร้างตัวละครใหม่</span>
              </button>
            )}
          </div>
        </div>

        {/* STAGE: CLUB SELECTION */}
        {stage === 'SELECT' && (
          <div>
            {/* Randomly Assigned Region Banner */}
            <div className="mb-6 rounded-3xl bg-slate-900 text-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  ภูมิภาคที่ระบบสุ่มให้คุณ (Random Trial Region)
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold">
                  {trialRegion?.regionLabel || 'ตลาดคัดตัวเยาวชน'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  รอบคัดตัวประจำวันที่ {gameDate.formatted} — มีสโมสรสุ่มเปิดรับคัดตัวทั้งหมด{' '}
                  <strong className="text-emerald-300">{trialClubs.length} สโมสร</strong> เลือกทีมที่เหมาะกับพลังของคุณเพื่อชิงสัญญาเยาวชน!
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-center shrink-0">
                <p className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">
                  สโมสรเปิดรับคัดตัว
                </p>
                <p className="font-stat font-extrabold text-2xl text-white">
                  {trialClubs.length} <span className="text-xs font-sans font-normal text-slate-300">สโมสร</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {trialClubs.map((club) => {
                const isFailed = failedTrialClubIds.includes(club.id);
                const passThreshold = calculatePassThreshold(club, player?.difficulty);
                const diffBadge =
                  passThreshold >= 60
                    ? { text: 'คัดตัวยากมาก (Elite)', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                    : passThreshold >= 57
                      ? { text: 'คัดตัวยาก (High)', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
                      : passThreshold >= 54
                        ? { text: 'ปานกลาง (Medium)', cls: 'bg-sky-50 text-sky-700 border-sky-200' }
                        : { text: 'เข้าถึงง่าย (Local)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };

                return (
                  <div
                    key={club.id}
                    className={`bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                      isFailed
                        ? 'border-slate-200 opacity-60'
                        : 'border-slate-200/80 hover:border-emerald-500 hover:shadow-sm'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <ClubBadge club={club} size="md" />
                          <div>
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base">{club.name}</h3>
                            <p className="text-xs text-slate-500">
                              {club.tactic_label} • ชื่อเสียง {club.reputation}
                            </p>
                          </div>
                        </div>
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${diffBadge.cls}`}>
                          {diffBadge.text}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 mt-3 leading-relaxed">{club.description}</p>

                      <div className="grid grid-cols-3 gap-2 mt-4">
                        <div className="rounded-xl bg-slate-50 p-2.5 text-center">
                          <p className="text-[10px] text-slate-400 font-semibold">เกณฑ์ผ่าน</p>
                          <p className="font-stat font-bold text-sm text-slate-900">{passThreshold.toFixed(1)}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-2.5 text-center">
                          <p className="text-[10px] text-slate-400 font-semibold">ระดับศูนย์ซ้อม</p>
                          <p className="font-stat font-bold text-sm text-emerald-700">{club.youth_rating}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-2.5 text-center">
                          <p className="text-[10px] text-slate-400 font-semibold">เบี้ยเลี้ยง/สัปดาห์</p>
                          <p className="font-stat font-bold text-sm text-slate-900">
                            {formatCurrency(club.weekly_allowance, currencySymbol)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isFailed}
                      onClick={() => startClubTrial(club)}
                      className={`mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
                        isFailed
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-slate-900 hover:bg-[#059669] text-white cursor-pointer'
                      }`}
                    >
                      {isFailed ? (
                        <span>ไม่ผ่านการคัดตัวรอบนี้แล้ว</span>
                      ) : (
                        <>
                          <span>สมัครคัดตัวกับ {club.short_name}</span>
                          <ChevronRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* INTERACTIVE TRIAL FLOW */}
        {stage !== 'SELECT' && selectedClub && (
          <div className="space-y-5">
            {/* Trial Stepper Banner */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <ClubBadge club={selectedClub} size="md" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                      Academy Trial Day
                    </p>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                      คัดตัวเข้าทีมเยาวชน {selectedClub.name}
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">Waitlist ขั้นต่ำ</p>
                    <p className="font-stat font-bold text-sm text-amber-600">
                      {(selectedClubThreshold - 5).toFixed(1)}
                    </p>
                  </div>
                  <div className="text-right pl-4 border-l border-slate-200">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">เกณฑ์ผ่านสโมสร</p>
                    <p className="font-stat font-extrabold text-xl text-slate-900">
                      {selectedClubThreshold.toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3-Stage Stepper with live score vs threshold */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-4">
                {[
                  { id: 'PHYSICAL', num: '1', label: 'Physical (25%)', score: physicalResult?.score ?? null },
                  { id: 'TECHNICAL', num: '2', label: 'Technical (35%)', score: technicalResult?.score ?? null },
                  {
                    id: 'MATCH',
                    num: '3',
                    label: 'Trial Match (40%)',
                    score: matchResults.length > 0 ? runningMatchScore : null,
                  },
                ].map((step) => {
                  const isActive = stage === step.id;
                  const isDone = step.score !== null;
                  const aboveThreshold = isDone && step.score >= selectedClubThreshold;

                  return (
                    <div
                      key={step.id}
                      className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between ${
                        isActive
                          ? 'border-emerald-600 bg-emerald-50/70'
                          : isDone
                            ? 'border-slate-200 bg-slate-50'
                            : 'border-slate-100 bg-white opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-stat font-bold flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-emerald-600 text-white'
                              : isDone
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {step.num}
                        </span>
                        <span className="text-xs font-bold text-slate-800 truncate">{step.label}</span>
                      </div>
                      {isDone && (
                        <span
                          className={`font-stat font-bold text-xs shrink-0 ml-1 ${
                            aboveThreshold ? 'text-emerald-700' : 'text-amber-600'
                          }`}
                        >
                          {step.score.toFixed(1)} / {selectedClubThreshold.toFixed(1)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* STAGE 1: PHYSICAL TEST (25%) */}
            {stage === 'PHYSICAL' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-1">
                  <Activity className="w-4 h-4" />
                  <span>ด่านที่ 1 / 3 — Physical Test (น้ำหนัก 25%)</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">ทดสอบความเร็ว 30 เมตร และความอึด Beep Test</h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  สูตรประเมิน: (50% Pace [{player.attributes.pace}] + 50% Physical [{player.attributes.physical}]) × ความฟิต {player.fitness}% (±5)
                </p>

                {!physicalResult ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                    {PHYSICAL_APPROACHES.map((ap) => (
                      <button
                        key={ap.id}
                        type="button"
                        onClick={() => handlePhysicalChoice(ap.id)}
                        className="text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition-all cursor-pointer group"
                      >
                        <p className="font-bold text-sm text-slate-900 group-hover:text-emerald-800">{ap.title}</p>
                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{ap.subtitle}</p>
                        <p className="text-[11px] font-semibold text-amber-600 mt-3">
                          ความล้าสะสม +{ap.fatigueGain}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <StageThresholdBar
                      label="คะแนนด่าน Physical Test"
                      weightLabel="น้ำหนัก 25%"
                      score={physicalResult.score}
                      threshold={selectedClubThreshold}
                    />
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex gap-5">
                        <div>
                          <p className="text-[11px] text-slate-500 font-semibold">สปีด 30 เมตร</p>
                          <p className="font-stat font-extrabold text-lg text-slate-900">
                            {physicalResult.sprint30m}s
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-500 font-semibold">Beep Test</p>
                          <p className="font-stat font-extrabold text-lg text-slate-900">
                            Lv.{physicalResult.beepLevel}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 flex-1 min-w-[220px]">
                        {physicalResult.commentary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStage('TECHNICAL')}
                      className="inline-flex items-center gap-2 bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                    >
                      <span>ไปต่อด่านที่ 2: Technical Drill (35%)</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 2: TECHNICAL DRILL (35%) */}
            {stage === 'TECHNICAL' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-1">
                  <Crosshair className="w-4 h-4" />
                  <span>ด่านที่ 2 / 3 — Technical Drill (น้ำหนัก 35%)</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  ทดสอบทักษะเฉพาะตำแหน่ง ({player.position})
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  เกณฑ์ตำแหน่ง {player.position}: {posTechPreview.formulaLabel} (ฐาน {posTechPreview.posStat}) + 10% Determination ({(player.attributes.determination * 0.1).toFixed(1)})
                </p>

                {!technicalResult ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                    {TECHNICAL_APPROACHES.map((ap) => (
                      <button
                        key={ap.id}
                        type="button"
                        onClick={handleTechnicalChoice}
                        className="text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition-all cursor-pointer group"
                      >
                        <p className="font-bold text-sm text-slate-900 group-hover:text-emerald-800">{ap.title}</p>
                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{ap.subtitle}</p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <StageThresholdBar
                      label={technicalResult.drillName}
                      weightLabel="น้ำหนัก 35%"
                      score={technicalResult.score}
                      threshold={selectedClubThreshold}
                    />
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-700">
                      <p>{technicalResult.commentary}</p>
                      <p className="text-[11px] text-slate-400 mt-2 font-stat">
                        posStat {technicalResult.posStat} + Determination Bonus +{technicalResult.determinationBonus} (ฟอร์มวันแข่ง {technicalResult.rng >= 0 ? `+${technicalResult.rng}` : technicalResult.rng})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStage('MATCH')}
                      className="inline-flex items-center gap-2 bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                    >
                      <span>ลงสนามด่านที่ 3: Trial Match (40%)</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 3: TRIAL MATCH (40%) */}
            {stage === 'MATCH' && trialMoments[momentIdx] && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                    <Flame className="w-4 h-4" />
                    ด่านที่ 3 / 3 — Trial Match (น้ำหนัก 40% • Key Moment {momentIdx + 1}/2)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-stat text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      คะแนนแมตช์: {runningMatchScore} (เริ่ม {TRIAL_MATCH_BASE_SCORE}, สำเร็จ +22 / พลาด -10)
                    </span>
                    <span className="font-stat text-xs font-bold px-2.5 py-1 rounded-full bg-slate-900 text-white">
                      นาทีที่ {trialMoments[momentIdx].minute}&apos;
                    </span>
                  </div>
                </div>

                {hasFatiguePenalty && (
                  <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 flex items-center gap-2 text-xs text-amber-800">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      ความล้าสะสมอยู่ที่ <strong className="font-stat">{player.fatigue}/100</strong> — โอกาสสำเร็จลดลง{' '}
                      <strong className="font-stat">-{fatiguePenaltyVal}%</strong> (Fatigue Penalty)
                    </span>
                  </div>
                )}

                <h3 className="text-xl font-extrabold text-slate-900">{trialMoments[momentIdx].title}</h3>
                <p className="text-sm text-slate-600 mt-1.5">{trialMoments[momentIdx].description}</p>

                {!lastMomentOutcome ? (
                  <div className="space-y-2.5 mt-5">
                    {trialMoments[momentIdx].options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleTrialMomentChoice(opt.id)}
                        className="w-full text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition-all flex items-center justify-between gap-4 cursor-pointer group"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-stat text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                              {opt.actionType}
                            </span>
                            <p className="font-bold text-sm text-slate-900 group-hover:text-emerald-800">
                              {opt.label}
                            </p>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {ACTION_CONFIG[opt.actionType]?.label}: {opt.statLabel}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-semibold text-slate-400 block">โอกาสสำเร็จ</span>
                          <span
                            className={`font-stat font-extrabold text-lg ${
                              opt.chance >= 65
                                ? 'text-emerald-600'
                                : opt.chance >= 40
                                  ? 'text-amber-600'
                                  : 'text-rose-600'
                            }`}
                          >
                            {opt.chance}%
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`mt-5 rounded-xl border p-5 ${
                      lastMomentOutcome.success
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-rose-50/70 border-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        {lastMomentOutcome.success ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            <span className="text-emerald-800">ทำได้ยอดเยี่ยม! (+22 คะแนน)</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-rose-600" />
                            <span className="text-rose-800">พลาดจังหวะสำคัญ (-10 คะแนน)</span>
                          </>
                        )}
                      </div>
                      <span className="font-stat font-bold text-sm text-slate-800">
                        คะแนน Trial Match ปัจจุบัน: {runningMatchScore}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{lastMomentOutcome.commentary}</p>
                    <button
                      type="button"
                      onClick={advanceAfterMoment}
                      className="mt-4 inline-flex items-center gap-2 bg-slate-900 hover:bg-[#059669] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                    >
                      <span>{momentIdx === 0 ? 'เข้าสู่ Key Moment ถัดไป' : 'ดูผลสรุปการคัดตัว'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 4: FINAL RESULT (PASSED / WAITLIST / FAILED) */}
            {stage === 'RESULT' && finalEvaluation && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                        finalEvaluation.status === 'PASSED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : finalEvaluation.status === 'WAITLIST'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-rose-100 text-rose-600'
                      }`}
                    >
                      {finalEvaluation.status === 'PASSED' ? (
                        <Trophy className="w-7 h-7" />
                      ) : finalEvaluation.status === 'WAITLIST' ? (
                        <Clock className="w-7 h-7" />
                      ) : (
                        <ShieldAlert className="w-7 h-7" />
                      )}
                    </div>
                    <div>
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          finalEvaluation.status === 'PASSED'
                            ? 'text-emerald-600'
                            : finalEvaluation.status === 'WAITLIST'
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {finalEvaluation.status === 'PASSED'
                          ? 'PASSED — Youth Contract Offered'
                          : finalEvaluation.status === 'WAITLIST'
                            ? 'WAITLIST — รายชื่อสำรอง (ใกล้เกณฑ์ ≤ 5 คะแนน)'
                            : 'FAILED — ไม่ผ่านเกณฑ์การคัดตัว'}
                      </span>
                      <h3 className="text-2xl font-extrabold text-slate-900">
                        {finalEvaluation.status === 'PASSED'
                          ? 'ผ่านการคัดตัวเข้าอะคาเดมี่!'
                          : finalEvaluation.status === 'WAITLIST'
                            ? 'ติดรายชื่อสำรอง (Waitlist)'
                            : 'ไม่ผ่านเกณฑ์การคัดตัว'}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase">คะแนนรวมสุทธิ / เกณฑ์</p>
                      <p className="font-stat font-extrabold text-2xl text-slate-900">
                        {finalEvaluation.totalScore.toFixed(1)}
                        <span className="text-xs font-normal text-slate-400">
                          {' '}
                          / {finalEvaluation.passThreshold.toFixed(1)}
                        </span>
                      </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-stat font-extrabold text-lg flex items-center justify-center">
                      {finalEvaluation.grade}
                    </div>
                  </div>
                </div>

                {/* Detailed Stage-by-Stage Comparison vs Club PassThreshold */}
                <div className="my-6 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-bold text-slate-700">เปรียบเทียบคะแนนแต่ละด่านกับเกณฑ์ผ่านของสโมสร</span>
                    <span className="font-stat">
                      เส้นสีดำ = เกณฑ์ผ่าน ({finalEvaluation.passThreshold.toFixed(1)})
                    </span>
                  </div>
                  <StageThresholdBar
                    label="ด่านที่ 1: Physical Test"
                    weightLabel="น้ำหนัก 25%"
                    score={finalEvaluation.physicalScore}
                    threshold={finalEvaluation.passThreshold}
                  />
                  <StageThresholdBar
                    label="ด่านที่ 2: Technical Drill"
                    weightLabel="น้ำหนัก 35%"
                    score={finalEvaluation.technicalScore}
                    threshold={finalEvaluation.passThreshold}
                  />
                  <StageThresholdBar
                    label="ด่านที่ 3: Trial Match"
                    weightLabel="น้ำหนัก 40%"
                    score={finalEvaluation.matchScore}
                    threshold={finalEvaluation.passThreshold}
                  />
                </div>

                <p className="text-sm text-slate-700 leading-relaxed mb-6">{finalEvaluation.feedback}</p>

                {finalEvaluation.status === 'PASSED' && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Award className="w-6 h-6 text-emerald-700 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-emerald-800">ข้อเสนอสัญญาเยาวชน (Youth Contract)</p>
                        <p className="text-xs text-emerald-700 mt-0.5">
                          ชุด U17 • เบี้ยเลี้ยง {formatCurrency(selectedClub.weekly_allowance, currencySymbol)}/สัปดาห์ • Coach Trust เริ่มต้น{' '}
                          {finalEvaluation.initialCoachTrust}/100
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => signTrialContract(selectedClub, finalEvaluation)}
                      className="inline-flex items-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-bold text-sm px-6 py-3 rounded-xl shadow-sm transition-colors cursor-pointer"
                    >
                      <span>เซ็นสัญญาและเริ่มฤดูกาลแรก</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {finalEvaluation.status === 'WAITLIST' && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-amber-900">
                      <p className="font-bold">สิทธิ์พิเศษรายชื่อสำรอง (Waitlist)</p>
                      <p className="mt-0.5">
                        คุณสามารถขอทดสอบรอบแก้ตัวกับ {selectedClub.short_name} ได้อีกครั้ง หรือเลือกไปคัดตัวสโมสรอื่น
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleWaitlistRetrial}
                        className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>ทดสอบรอบเสริมอีกครั้ง</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRetryAnotherClub}
                        className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
                      >
                        <span>เลือกสโมสรอื่น</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {finalEvaluation.status === 'FAILED' && (
                  <button
                    type="button"
                    onClick={handleRetryAnotherClub}
                    className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3 rounded-xl transition-colors cursor-pointer"
                  >
                    <span>กลับไปเลือกคัดตัวสโมสรอื่น</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
