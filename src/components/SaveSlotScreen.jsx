import { useState } from 'react';
import {
  Calendar,
  Cloud,
  HardDrive,
  LogOut,
  Moon,
  Play,
  PlusCircle,
  Shield,
  Sun,
  Trash2,
  Trophy,
  UserRound,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { getClubById, getLeagueById, getNationalityById, SQUAD_ROLE_LABELS } from '../data/mockDatabase';
import { calculateOVR } from '../engine/playerEngine';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';
import PitchPathLogo from './ui/PitchPathLogo';
import PlayerAvatar from './ui/PlayerAvatar';

function countTrophies(player) {
  const t = player?.trophies;
  if (!t) return 0;
  return (
    (Array.isArray(t.club) ? t.club.length : 0) +
    (Array.isArray(t.clubTrophies) ? t.clubTrophies.length : 0) +
    (Array.isArray(t.individual) ? t.individual.length : 0) +
    (Array.isArray(t.individualAwards) ? t.individualAwards.length : 0) +
    (Array.isArray(t.international) ? t.international.length : 0) +
    (Array.isArray(t.internationalTrophies) ? t.internationalTrophies.length : 0)
  );
}

export default function SaveSlotScreen() {
  const {
    state,
    authUser,
    sessionMode,
    cloudSlotData,
    theme,
    toggleTheme,
    signInWithGoogle,
    signOutAccount,
    returnToLogin,
    startNewCareerFromSlot,
    continueCareerFromSlot,
    deleteSlotAndCreateNew,
  } = useGame();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isDark = theme === 'dark';
  const isGoogle = sessionMode === 'GOOGLE' && Boolean(authUser);

  const slotSaveState = isGoogle
    ? cloudSlotData.saveState?.player
      ? cloudSlotData.saveState
      : state.player
        ? state
        : null
    : state.player
      ? state
      : null;

  const savedPlayer = slotSaveState?.player || null;
  const savedClub = savedPlayer?.club_id ? getClubById(savedPlayer.club_id) : null;
  const savedLeague = slotSaveState?.leagueId ? getLeagueById(slotSaveState.leagueId) : null;
  const savedNation = savedPlayer?.nationality_id
    ? getNationalityById(savedPlayer.nationality_id)
    : null;
  const savedOvr = savedPlayer ? calculateOVR(savedPlayer.attributes, savedPlayer.position) : 0;
  const totalTrophies = savedPlayer ? countTrophies(savedPlayer) : 0;

  const handleConfirmDelete = async () => {
    setDeleting(true);
    await deleteSlotAndCreateNew();
    setDeleting(false);
    setConfirmDelete(false);
  };

  return (
    <div
      className={`min-h-screen w-full relative overflow-hidden flex flex-col transition-colors duration-200 ${
        isDark ? 'bg-[#071019] text-white' : 'bg-[#EEF2F0] text-slate-900'
      }`}
    >
      {/* Ambient Floodlight Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(16,185,129,0.2), transparent 70%), radial-gradient(ellipse 40% 35% at 15% 85%, rgba(56,189,248,0.1), transparent 70%)'
            : 'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(16,185,129,0.14), transparent 70%), radial-gradient(ellipse 40% 35% at 15% 85%, rgba(56,189,248,0.08), transparent 70%)',
        }}
      />

      {/* Top Account Header */}
      <header
        className={`relative z-10 w-full px-5 sm:px-8 py-4 border-b backdrop-blur-md flex flex-wrap items-center justify-between gap-3 ${
          isDark
            ? 'border-white/10 bg-slate-950/60'
            : 'border-slate-200/80 bg-white/90'
        }`}
      >
        <PitchPathLogo size={36} subtitle="SELECT SAVE SLOT" darkSurface={isDark} />

        <div className="flex flex-wrap items-center gap-2">
          {isGoogle ? (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                isDark
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              
              <span className="truncate max-w-[180px] sm:max-w-[240px]">{authUser.email}</span>
            </div>
          ) : (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                isDark
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              
              <span>โหมด Guest • ไม่บันทึกข้อมูล</span>
            </div>
          )}

          {!isGoogle && (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white hover:bg-slate-100 text-slate-900'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              เข้าสู่ระบบ Google
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className={`inline-flex items-center justify-center p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-amber-300'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
            title="สลับโหมดสว่าง / มืด"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={isGoogle ? signOutAccount : returnToLogin}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            
            <span>{isGoogle ? 'ออกจากระบบ' : 'กลับหน้าเข้าสู่ระบบ'}</span>
          </button>
        </div>
      </header>

      {/* Main Save Slot Stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl space-y-5">
          {/* Title Row */}
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span
                className={`text-[11px] font-extrabold uppercase tracking-[0.2em] ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
                }`}
              >
                CAREER SAVE MANAGEMENT
              </span>
              <h1
                className={`font-display text-2xl sm:text-3xl font-extrabold mt-0.5 ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                เลือกช่องเซฟของคุณ
              </h1>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 font-stat text-xs font-extrabold px-3 py-1 rounded-full border ${
                isDark
                  ? 'bg-white/10 border-white/15 text-slate-200'
                  : 'bg-white border-slate-200 text-slate-700 shadow-xs'
              }`}
            >
              
              ช่องเซฟ {savedPlayer ? '1' : '0'} / 1
            </span>
          </div>

          {/* SINGLE SAVE SLOT (1/1) */}
          {isGoogle && cloudSlotData.loading ? (
            <div
              className={`rounded-2xl border p-10 text-center space-y-3 ${
                isDark
                  ? 'bg-[#0F1929]/90 border-white/12'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-500 animate-spin mx-auto" />
              <p className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                กำลังตรวจสอบข้อมูลเซฟบน Cloud...
              </p>
            </div>
          ) : !savedPlayer ? (
            /* EMPTY SLOT 1 — Click to enter Character Creation */
            <button
              type="button"
              onClick={startNewCareerFromSlot}
              className={`group w-full text-left rounded-2xl border-2 border-dashed p-7 sm:p-9 transition-all cursor-pointer ${
                isDark
                  ? 'bg-[#0F1929]/90 hover:bg-[#132238] border-emerald-400/40 hover:border-emerald-400 shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
                  : 'bg-white hover:bg-emerald-50/40 border-emerald-400/70 hover:border-emerald-600 shadow-[0_14px_35px_rgba(15,23,42,0.07)]'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div
                    className={`w-16 h-16 rounded-2xl border flex items-center justify-center group-hover:scale-105 transition-transform shrink-0 ${
                      isDark
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-400'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                    }`}
                  >
                    
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <span
                        className={`font-stat text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded ${
                          isDark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        SLOT 01
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          isDark ? 'text-emerald-400' : 'text-emerald-700'
                        }`}
                      >
                        {isGoogle ? 'Cloud Save พร้อมใช้งาน' : 'ชั่วคราว (ไม่บันทึก)'}
                      </span>
                    </div>
                    <h2
                      className={`text-xl font-extrabold mt-1.5 transition-colors ${
                        isDark
                          ? 'text-white group-hover:text-emerald-300'
                          : 'text-slate-900 group-hover:text-emerald-700'
                      }`}
                    >
                      ช่องเซฟที่ 1 (ว่าง) — สร้างตัวละครใหม่
                    </h2>
                    <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      คลิกเพื่อเข้าสู่หน้าสร้างนักเตะ กำหนดชื่อ สัญชาติ ตำแหน่ง และค่าพลังเริ่มต้น
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 group-hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg transition-colors shrink-0">
                  <Play className="w-4 h-4 fill-current" />
                  เริ่มสร้างตัวละคร
                </span>
              </div>
            </button>
          ) : (
            /* OCCUPIED SLOT 1 — Continue or Delete & Create New */
            <div
              className={`rounded-2xl border overflow-hidden ${
                isDark
                  ? 'bg-[#0F1929]/95 border-emerald-400/35 shadow-[0_24px_60px_rgba(0,0,0,0.55)]'
                  : 'bg-white border-emerald-300 shadow-[0_18px_45px_rgba(15,23,42,0.08)]'
              }`}
            >
              {/* Slot Header */}
              <div
                className={`px-6 py-4 border-b flex flex-wrap items-center justify-between gap-2 ${
                  isDark
                    ? 'bg-gradient-to-r from-emerald-600/20 via-slate-900/60 to-slate-950 border-white/10'
                    : 'bg-gradient-to-r from-emerald-50 via-white to-white border-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`font-stat text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                      isDark
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    SLOT 01
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {isGoogle ? 'บันทึกบน Cloud' : 'เซสชันชั่วคราว (ไม่บันทึก)'}
                  </span>
                </div>
                {isGoogle && (cloudSlotData.updatedAt || slotSaveState?.lastSavedAt) && (
                  <span className="font-stat text-[11px] text-slate-400">
                    บันทึกล่าสุด:{' '}
                    {new Date(
                      cloudSlotData.updatedAt || slotSaveState.lastSavedAt
                    ).toLocaleString('th-TH', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                )}
              </div>

              {/* Player Career Summary */}
              <div className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <PlayerAvatar
                      avatar={savedPlayer.avatar}
                      seedName={savedPlayer.name}
                      club={savedClub}
                      size={64}
                      rounded="rounded-2xl"
                    />
                    <OvrBadge ovr={savedOvr} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {savedNation && <span className="text-lg">{savedNation.flag}</span>}
                        <h2
                          className={`text-xl sm:text-2xl font-extrabold truncate ${
                            isDark ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {savedPlayer.name}
                        </h2>
                      </div>
                      <div
                        className={`flex flex-wrap items-center gap-2 text-xs mt-1 ${
                          isDark ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        <span className="font-stat font-extrabold text-emerald-600">
                          {savedPlayer.position}
                        </span>
                        <span>• อายุ {savedPlayer.age} ปี</span>
                        <span>• {SQUAD_ROLE_LABELS[savedPlayer.squad_role] || savedPlayer.squad_role}</span>
                      </div>
                    </div>
                  </div>

                  {savedClub && (
                    <div
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 ${
                        isDark
                          ? 'bg-white/[0.06] border-white/10'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <ClubBadge club={savedClub} size="sm" />
                      <div>
                        <p
                          className={`text-xs font-extrabold ${
                            isDark ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {savedClub.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {savedLeague?.name || 'สโมสรปัจจุบัน'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div
                    className={`rounded-xl border p-3 ${
                      isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-emerald-500" />
                      ฤดูกาล / สัปดาห์
                    </p>
                    <p
                      className={`font-stat font-extrabold text-base mt-0.5 ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      S{slotSaveState.season || 1} • W{slotSaveState.week || 1}
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border p-3 ${
                      isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      
                      ลงสนาม
                    </p>
                    <p
                      className={`font-stat font-extrabold text-base mt-0.5 ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {savedPlayer.career_stats?.matches || 0} นัด
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border p-3 ${
                      isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <p className="text-[10px] font-bold text-slate-400">ประตู / แอสซิสต์</p>
                    <p className="font-stat font-extrabold text-base text-emerald-600 mt-0.5">
                      {savedPlayer.career_stats?.goals || 0} / {savedPlayer.career_stats?.assists || 0}
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border p-3 ${
                      isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      
                      ถ้วย & รางวัล
                    </p>
                    <p className="font-stat font-extrabold text-base text-amber-600 mt-0.5">
                      {totalTrophies} รางวัล
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div
                  className={`pt-3 border-t flex flex-wrap items-center justify-between gap-3 ${
                    isDark ? 'border-white/10' : 'border-slate-100'
                  }`}
                >
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400/30 text-rose-300'
                          : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                      }`}
                    >
                      
                      ลบเซฟเพื่อสร้างตัวละครใหม่
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-rose-600">ยืนยันลบเซฟนี้?</span>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleConfirmDelete}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        {deleting ? 'กำลังลบ...' : 'ลบและสร้างใหม่'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          isDark
                            ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        ยกเลิก
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => continueCareerFromSlot(slotSaveState)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold shadow-lg transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    เข้าเล่นต่อ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
