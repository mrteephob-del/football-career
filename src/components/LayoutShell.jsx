import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Cloud,
  Crown,
  Dumbbell,
  Globe,
  LayoutDashboard,
  Moon,
  PiggyBank,
  RotateCcw,
  Sparkles,
  Sun,
  Trophy,
  UserCircle2,
  Users,
  Wallet,
} from 'lucide-react';
import { SQUAD_ROLE_LABELS, getNationalityById } from '../data/mockDatabase';
import { calculateOVR, formatCurrency } from '../engine/playerEngine';
import { formatFollowers, getReputationTier } from '../engine/fameEngine';
import { getDifficultyConfig } from '../engine/difficultyEngine';
import { TOTAL_SEASON_WEEKS } from '../engine/calendarEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';
import PitchPathLogo from './ui/PitchPathLogo';
import ClubProfileModal from './ClubProfileModal';

const NAV_ITEMS = [
  { id: 'HOME', label: 'หน้าหลัก', shortLabel: 'หลัก', icon: LayoutDashboard },
  { id: 'TRAINING', label: 'ฝึกซ้อม', shortLabel: 'ซ้อม', icon: Dumbbell },
  { id: 'LEAGUE', label: 'ตารางลีก', shortLabel: 'ลีก', icon: Trophy },
  { id: 'NATIONAL', label: 'ทีมชาติ & บอลโลก', shortLabel: 'ทีมชาติ', icon: Globe },
  { id: 'LIFESTYLE', label: 'ชีวิต & การลงทุน', shortLabel: 'ลงทุน', icon: PiggyBank },
  { id: 'MARKET', label: 'ตลาด & สัญญา', shortLabel: 'สัญญา', icon: Briefcase },
  { id: 'SERVER', label: 'เซิร์ฟเวอร์ & อันดับ', shortLabel: 'อันดับ', icon: Crown },
  { id: 'PROFILE', label: 'โปรไฟล์ & รางวัล', shortLabel: 'โปรไฟล์', icon: UserCircle2 },
];

export default function LayoutShell({ children }) {
  const {
    state,
    activeTab,
    setActiveTab,
    openClubProfile,
    authUser,
    cloudSyncStatus,
    setAuthModalOpen,
    theme,
    toggleTheme,
    gameDate,
    totalSeasonWeeks,
    currentClub,
    currentLeague,
    currencySymbol,
    resetCareer,
  } = useGame();
  const { player, season, week, lastSavedAt } = state;

  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((i) => i.id === activeTab));
  const prevIdxRef = useRef(activeIdx);
  const [navDirection, setNavDirection] = useState('down');

  useEffect(() => {
    if (activeIdx !== prevIdxRef.current) {
      setNavDirection(activeIdx > prevIdxRef.current ? 'down' : 'up');
      prevIdxRef.current = activeIdx;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeIdx]);

  if (!player) return null;
  const ovr = calculateOVR(player.attributes, player.position);
  const nation = getNationalityById(player.nationality_id);

  const handleConfirmReset = () => {
    if (window.confirm('ต้องการลบเซฟปัจจุบันและเริ่มอาชีพนักเตะใหม่ตั้งแต่ต้นใช่หรือไม่?')) {
      resetCareer();
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F3] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 z-30">
        {/* Brand */}
        <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between">
          <PitchPathLogo size={38} subtitle={`ฤดูกาล ${gameDate.seasonLabel}`} />
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            title={theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>
        </div>

        {/* FUT-Style Player Career Card */}
        <div className="p-3.5 border-b border-slate-100">
          <div className="fut-card rounded-2xl p-4 text-white">
            <div className="relative flex items-start justify-between gap-2">
              <div className="flex flex-col items-center leading-none">
                <span className="font-display font-extrabold text-4xl text-emerald-300 tracking-tight">
                  {ovr}
                </span>
                <span className="font-stat text-[11px] font-extrabold text-amber-300 mt-0.5 tracking-widest">
                  {player.position}
                </span>
                <span className="text-base mt-1" title={nation.name}>
                  {nation.flag}
                </span>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                {currentClub && (
                  <button
                    type="button"
                    onClick={() => openClubProfile(currentClub.id)}
                    className="rounded-xl hover:scale-105 transition-transform cursor-pointer"
                    title={`ดูโปรไฟล์สโมสร ${currentClub.name}`}
                  >
                    <ClubBadge club={currentClub} size="md" />
                  </button>
                )}
                <div className="flex items-center gap-1">
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                      getDifficultyConfig(player.difficulty).badgeClass
                    }`}
                  >
                    {getDifficultyConfig(player.difficulty).shortLabel}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-emerald-200 border border-white/15">
                    อายุ {player.age} ปี
                  </span>
                </div>
              </div>
            </div>

            <div className="relative mt-3 pt-2.5 border-t border-white/15">
              <p className="font-display font-extrabold text-lg text-white leading-tight truncate">
                {player.name}
              </p>
              {currentClub ? (
                <button
                  type="button"
                  onClick={() => openClubProfile(currentClub.id)}
                  className="text-[11px] text-slate-300 hover:text-emerald-300 hover:underline truncate mt-0.5 text-left w-full transition-colors cursor-pointer"
                  title="คลิกเพื่อดูโปรไฟล์สโมสร"
                >
                  {currentClub.name}
                </button>
              ) : (
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  {SQUAD_ROLE_LABELS[player.squad_role]}
                </p>
              )}
              <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 font-stat font-bold text-violet-300">
                  <Users className="w-3 h-3" />
                  {formatFollowers(player.followers ?? 250)}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-300 truncate">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="truncate">{getReputationTier(player.reputation ?? 12).label}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Game Console Navigation Links with Smooth Sliding Active Pill */}
        <nav className="flex-1 p-3 overflow-y-auto">
          <div className="relative">
            {/* Sliding Active Pill Background + Left Accent Bar */}
            <div
              aria-hidden="true"
              className="nav-sliding-pill pointer-events-none absolute left-0 right-0 top-0 h-11 rounded-xl bg-emerald-500/15 border-l-4 border-emerald-500 shadow-2xs"
              style={{ transform: `translateY(${activeIdx * 48}px)` }}
            />

            <div className="relative flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full h-11 flex items-center gap-3 px-4 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                      active
                        ? 'text-emerald-700'
                        : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        active ? 'text-emerald-500 scale-110' : ''
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom Auto-Save & Reset */}
        <div className="p-4 border-t border-slate-100 space-y-2.5">
          {lastSavedAt && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>บันทึกอัตโนมัติลงเครื่องแล้ว</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleConfirmReset}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 py-2 px-3 rounded-xl border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>เริ่มอาชีพใหม่</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper — Full Fluid Width */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-24 lg:pb-8">
        {/* Top Broadcast Utility Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-2.5">
          <div className="w-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden">
                <ClubBadge club={currentClub} size="sm" />
              </div>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-800 shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{gameDate.fullFormatted}</span>
                </span>
                <span className="hidden sm:inline text-xs font-bold text-slate-700 truncate">
                  {currentLeague?.name || 'ลีกเยาวชน'}
                </span>
                <span className="hidden md:inline font-stat text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                  W{week}/{totalSeasonWeeks || TOTAL_SEASON_WEEKS}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  authUser
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-400'
                }`}
                title={authUser ? `เชื่อมต่อแล้ว: ${authUser.email}` : 'เข้าสู่ระบบ / สมัครสมาชิกเซิร์ฟเวอร์'}
              >
                <Cloud className={`w-3.5 h-3.5 ${authUser ? 'text-emerald-600' : 'text-slate-500'}`} />
                <span className="hidden sm:inline">
                  {authUser
                    ? cloudSyncStatus === 'syncing'
                      ? 'กำลังซิงก์...'
                      : 'Cloud Online'
                    : 'เข้าสู่ระบบ'}
                </span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="lg:hidden inline-flex items-center justify-center p-2 rounded-xl bg-white border border-slate-200 text-slate-600 cursor-pointer"
                title="สลับโหมดสว่าง / มืด"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('LIFESTYLE')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-xs font-stat font-bold text-slate-800 transition-colors cursor-pointer"
                title="ชีวิต & การลงทุน"
              >
                <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                <span>{formatCurrency(player.money, currencySymbol)}</span>
              </button>
              <div className="lg:hidden">
                <OvrBadge ovr={ovr} size="sm" />
              </div>
            </div>
          </div>
        </header>

        {/* Page Body — Edge-to-Edge Full Width with Directional Smooth Page Transition */}
        <main className="flex-1 px-4 sm:px-6 py-5">
          <div
            key={activeTab}
            className={`w-full stagger-page ${
              navDirection === 'up' ? 'animate-view-enter-up' : 'animate-view-enter'
            }`}
          >
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-30 px-1.5 py-1.5">
        <div className="grid grid-cols-8 gap-0.5 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                  active ? 'text-emerald-600 bg-emerald-50/70' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
      {/* Global Club Profile Modal */}
      <ClubProfileModal />
    </div>
  );
}
