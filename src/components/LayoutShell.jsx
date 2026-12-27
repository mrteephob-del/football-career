import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Crown,
  Dumbbell,
  Globe,
  HardDrive,
  LayoutDashboard,
  Moon,
  PiggyBank,
  Play,
  RotateCcw,
  Sun,
  Trophy,
  UserCircle2,
  Users,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { SQUAD_ROLE_LABELS, getNationalityById } from '../data/mockDatabase';
import { calculateOVR, formatCurrency } from '../engine/playerEngine';
import { formatFollowers } from '../engine/fameEngine';
import { getDifficultyConfig } from '../engine/difficultyEngine';
import { TOTAL_SEASON_WEEKS } from '../engine/calendarEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';
import PitchPathLogo from './ui/PitchPathLogo';
import PlayerAvatar from './ui/PlayerAvatar';
import GameIcon3D from './ui/GameIcon3D';
import ClubProfileModal from './ClubProfileModal';
import SeasonCalendarModal from './SeasonCalendarModal';
import {
  isSoundEnabled,
  playClick,
  playTabSwitch,
  subscribeSoundChange,
  toggleSound,
} from '../lib/soundEngine';

const NAV_ITEMS = [
  { id: 'HOME', label: 'ภาพรวม', shortLabel: 'ภาพรวม', icon: LayoutDashboard, icon3d: 'home' },
  { id: 'PROFILE', label: 'ตัวละคร', shortLabel: 'ตัวละคร', icon: UserCircle2, icon3d: 'profile' },
  { id: 'TRAINING', label: 'ฝึกซ้อม', shortLabel: 'ซ้อม', icon: Dumbbell, icon3d: 'training' },
  { id: 'LEAGUE', label: 'ตารางลีก', shortLabel: 'ลีก', icon: Trophy, icon3d: 'league' },
  { id: 'MARKET', label: 'ตลาดซื้อขาย', shortLabel: 'ตลาด', icon: Briefcase, icon3d: 'market' },
  { id: 'LIFESTYLE', label: 'ไลฟ์สไตล์', shortLabel: 'ไลฟ์สไตล์', icon: PiggyBank, icon3d: 'lifestyle' },
  { id: 'NATIONAL', label: 'ทีมชาติ', shortLabel: 'ทีมชาติ', icon: Globe, icon3d: 'national' },
  { id: 'SERVER', label: 'Leaderboard', shortLabel: 'อันดับ', icon: Crown, icon3d: 'leaderboard' },
];

export default function LayoutShell({ children }) {
  const {
    state,
    activeTab,
    setActiveTab,
    openClubProfile,
    authUser,
    sessionMode,
    goToSaveSelect,
    cloudSyncStatus,
    setAuthModalOpen,
    theme,
    toggleTheme,
    gameDate,
    totalSeasonWeeks,
    currentClub,
    currentLeague,
    currentFixture,
    currencySymbol,
    proceedWeekOrMatch,
    resetCareer,
  } = useGame();
  const { player, week } = state;

  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((i) => i.id === activeTab));
  const prevIdxRef = useRef(activeIdx);
  const [navDirection, setNavDirection] = useState('down');
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => subscribeSoundChange(setSoundOn), []);

  useEffect(() => {
    if (activeIdx !== prevIdxRef.current) {
      playTabSwitch();
      setNavDirection(activeIdx > prevIdxRef.current ? 'down' : 'up');
      prevIdxRef.current = activeIdx;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeIdx]);

  if (!player) return null;

  const ovr = calculateOVR(player.attributes, player.position);
  const nation = getNationalityById(player.nationality_id);
  const clubColor = currentClub?.primary_color || '#059669';
  const clubSecondary = currentClub?.secondary_color || '#34D399';
  const hasUpcomingMatch = Boolean(currentFixture);

  const handleConfirmReset = () => {
    if (window.confirm('คุณต้องการล้างอาชีพปัจจุบันและเริ่มใหม่ทั้งหมดใช่หรือไม่?')) {
      resetCareer();
    }
  };

  const handleContinueCommand = () => {
    playClick();
    proceedWeekOrMatch?.();
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col lg:flex-row transition-colors"
      style={{
        '--club-primary': clubColor,
        '--club-secondary': clubSecondary,
      }}
    >
      {/* ==================== FOOTBALL MANAGER DARK TACTICAL LEFT RAIL ==================== */}
      <aside className="fm-rail hidden lg:flex lg:flex-col lg:w-[228px] lg:fixed lg:inset-y-0 lg:left-0 z-30 text-white">
        {/* Top Brand Crown */}
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-black/25">
          <PitchPathLogo size={32} subtitle={`S${state.season || 1} • ${gameDate.seasonLabel}`} darkSurface />
        </div>

        {/* Compact Tactical Player Identity Strip */}
        <div className="px-3.5 py-3 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <PlayerAvatar
              avatar={player.avatar}
              seedName={player.name}
              club={currentClub}
              size={44}
              rounded="rounded-lg"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-extrabold text-sm text-white truncate">
                  {player.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                <span className="font-stat font-extrabold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {ovr}
                </span>
                <span className="font-stat font-bold text-amber-300">{player.position}</span>
                <span className="text-slate-400">• {player.age} ปี</span>
                <span title={nation.name}>{nation.flag}</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[10.5px]">
            {currentClub ? (
              <button
                type="button"
                onClick={() => openClubProfile(currentClub.id)}
                className="flex items-center gap-1.5 text-slate-300 hover:text-white truncate cursor-pointer"
                title={`ดูโปรไฟล์สโมสร ${currentClub.name}`}
              >
                <ClubBadge club={currentClub} size="xs" />
                <span className="truncate font-semibold">{currentClub.name}</span>
              </button>
            ) : (
              <span className="text-slate-400 truncate">{SQUAD_ROLE_LABELS[player.squad_role]}</span>
            )}
            <span className="inline-flex items-center gap-1 font-stat font-bold text-violet-300 shrink-0 ml-1">
              
              {formatFollowers(player.followers ?? 250)}
            </span>
          </div>
        </div>

        {/* Tactical Navigation Rail */}
        <nav className="flex-1 py-2.5 px-2 overflow-y-auto space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                style={
                  active
                    ? {
                        borderLeftColor: clubColor,
                        background: `linear-gradient(90deg, ${clubColor}33 0%, rgba(255,255,255,0.04) 100%)`,
                      }
                    : undefined
                }
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-r-md text-[13px] font-bold border-l-[3px] transition-all cursor-pointer ${
                  active
                    ? 'text-white shadow-xs'
                    : 'border-transparent text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <GameIcon3D
                  name={item.icon3d}
                  size={21}
                  fallback={Icon}
                  className={`transition-transform ${active ? 'scale-110' : 'opacity-85 group-hover:opacity-100'}`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Rail Footer: Save Mode + Slot & Reset */}
        <div className="p-3 border-t border-white/10 bg-black/30 space-y-2">
          <div className="flex items-center justify-between gap-1 text-[10.5px]">
            {sessionMode === 'GOOGLE' && authUser ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
                
                <span>Cloud Auto-Save</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-400 font-bold">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Guest (ไม่บันทึก)</span>
              </span>
            )}
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                getDifficultyConfig(player.difficulty).badgeClass
              }`}
            >
              {getDifficultyConfig(player.difficulty).shortLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={goToSaveSelect}
              className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/12 py-1.5 px-2 rounded-md border border-white/10 transition-colors cursor-pointer"
              title="กลับหน้าเลือกช่องเซฟ"
            >
              
              <span>ช่องเซฟ</span>
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-slate-400 hover:text-rose-300 bg-white/[0.04] hover:bg-rose-500/15 py-1.5 px-2 rounded-md border border-white/10 hover:border-rose-400/30 transition-colors cursor-pointer"
              title="เริ่มอาชีพใหม่"
            >
              
              <span>เริ่มใหม่</span>
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== MAIN TACTICAL WORKSPACE ==================== */}
      <div className="flex-1 lg:pl-[228px] flex flex-col min-h-screen pb-20 lg:pb-6">
        {/* CLUB-COLORED FM TOP COMMAND BAR */}
        <header
          className="fm-topbar sticky top-0 z-20 px-4 sm:px-6 py-3.5 text-white"
          style={{
            background: `linear-gradient(90deg, ${clubColor} 0%, #101A2C 42%, #09101C 100%)`,
          }}
        >
          <div className="w-full flex items-center justify-between gap-3">
            {/* Left: Club Identity, League & Calendar */}
            <div className="flex items-center gap-3.5 min-w-0">
              {currentClub && (
                <button
                  type="button"
                  onClick={() => openClubProfile(currentClub.id)}
                  className="shrink-0 hover:scale-105 transition-transform cursor-pointer"
                  title={currentClub.name}
                >
                  <ClubBadge club={currentClub} size="md" />
                </button>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-display font-extrabold text-lg sm:text-xl tracking-wide text-white truncate leading-tight">
                    {currentClub?.name || player.name}
                  </span>
                  <span className="hidden sm:inline font-stat text-xs font-extrabold px-2 py-0.5 rounded bg-black/35 border border-white/15 text-amber-300 shrink-0">
                    W{week}/{totalSeasonWeeks || TOTAL_SEASON_WEEKS}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-white/85 truncate mt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setCalendarOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 font-bold text-white px-2 py-0.5 -ml-2 rounded-md bg-white/[0.08] hover:bg-white/[0.18] border border-white/15 transition-colors cursor-pointer shrink-0"
                    title="เปิดปฏิทินโปรแกรมการแข่งขันทั้งหมด (ลีก / ถ้วยทวีป / ฟีฟ่าเดย์ / บอลโลก / งานประกาศรางวัล)"
                  >
                    <GameIcon3D name="calendar" size={16} fallback={Calendar} />
                    <span>{gameDate.fullFormatted}</span>
                    <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                      ปฏิทิน
                    </span>
                  </button>
                  <span className="hidden md:inline text-white/40">•</span>
                  <span className="hidden md:inline truncate">
                    {currentLeague?.name || 'ลีกเยาวชน'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Utility Pills + ICONIC FM CONTINUE / MATCHDAY BUTTON */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('LIFESTYLE')}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-black/35 hover:bg-black/50 border border-white/15 text-xs sm:text-sm font-stat font-extrabold text-emerald-300 transition-colors cursor-pointer"
                title="ไลฟ์สไตล์ & การเงิน"
              >
                <GameIcon3D name="wallet" size={19} fallback={Wallet} />
                <span>{formatCurrency(player.money, currencySymbol)}</span>
              </button>

              <button
                type="button"
                onClick={toggleSound}
                className="inline-flex items-center justify-center p-2.5 rounded-lg bg-black/35 hover:bg-black/50 border border-white/15 text-white/85 hover:text-white transition-colors cursor-pointer"
                title={soundOn ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
              >
                {soundOn ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center justify-center p-2.5 rounded-lg bg-black/35 hover:bg-black/50 border border-white/15 text-white/85 hover:text-white transition-colors cursor-pointer"
                title="สลับโหมดสว่าง / มืด"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-300" />
                ) : (
                  <Moon className="w-4 h-4 text-sky-300" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-black/35 hover:bg-black/50 border border-white/15 text-xs font-bold text-white/90 transition-colors cursor-pointer"
                title={authUser ? `เชื่อมต่อแล้ว: ${authUser.email}` : 'เข้าสู่ระบบ'}
              >
                <Cloud className={`w-4 h-4 ${authUser ? 'text-emerald-400' : 'text-amber-300'}`} />
                <span>
                  {authUser
                    ? cloudSyncStatus === 'syncing'
                      ? 'ซิงก์...'
                      : 'Cloud'
                    : 'Guest'}
                </span>
              </button>

              {/* ICONIC FM CONTINUE / KICK-OFF COMMAND BUTTON */}
              <button
                type="button"
                onClick={handleContinueCommand}
                className="fm-continue-btn inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 text-sm font-extrabold uppercase tracking-wider text-white cursor-pointer"
                style={{
                  background: hasUpcomingMatch
                    ? 'linear-gradient(180deg, #F97316 0%, #EA580C 100%)'
                    : 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
                }}
              >
                {hasUpcomingMatch ? (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>ลงแข่ง</span>
                  </>
                ) : (
                  <>
                    <span>ดำเนินการต่อ</span>
                    <ChevronRight className="w-4 h-4 -mr-1" />
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Page Body — Sharp FM Tactical Workspace */}
        <main className="fm-workspace flex-1 px-4 sm:px-5 py-4">
          <div
            key={activeTab}
            className={`w-full ${
              navDirection === 'down' ? 'animate-page-enter-down' : 'animate-page-enter-up'
            }`}
          >
            {children}
          </div>
        </main>
      </div>

      {/* Global Club Profile Inspector Modal */}
      <ClubProfileModal />

      {/* Interactive Season Calendar Modal */}
      <SeasonCalendarModal open={calendarOpen} onClose={() => setCalendarOpen(false)} />

      {/* Mobile Dark Tactical Bottom Dock */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#080E19]/95 backdrop-blur-md border-t border-white/15 px-1.5 py-1.5 grid grid-cols-8 gap-0.5 text-white">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              style={active ? { color: clubSecondary } : undefined}
              className={`flex flex-col items-center justify-center py-1 rounded-md text-[9px] font-bold transition-colors cursor-pointer ${
                active ? 'bg-white/10' : 'text-slate-400'
              }`}
            >
              <GameIcon3D name={item.icon3d} size={20} fallback={Icon} className="mb-0.5" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
