import { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Dices,
  Footprints,
  Globe,
  Heart,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import {
  GLOBAL_CONFEDERATIONS,
  NATIONALITIES,
  POSITIONS,
  PREFERRED_FEET,
  generateRandomName,
  getAllSeniorClubs,
  getNationalityById,
} from '../data/mockDatabase';
import {
  POINT_BUY_BUDGET,
  POINT_BUY_MAX_STAT,
  POINT_BUY_MIN_STAT,
  calculateOVR,
  generateDetailedPointBuyAttributes,
  getPositionDetailedPointBuyBase,
} from '../engine/playerEngine';
import {
  SUB_ATTRIBUTE_KEYS,
  SUB_ATTRIBUTE_META,
  SUB_GROUPS,
  syncCoreFromDetailed,
} from '../engine/detailedAttributes';
import { getGameDate } from '../engine/calendarEngine';
import { DIFFICULTY_LEVELS, getDifficultyConfig } from '../engine/difficultyEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge } from './ui/StatHelpers';
import PitchPathLogo from './ui/PitchPathLogo';
import PlayerAvatar, {
  ACCESSORIES,
  DEFAULT_AVATAR,
  EXPRESSIONS,
  FACIAL_HAIR,
  HAIR_COLORS,
  HAIR_STYLES,
  SKIN_TONES,
  generateRandomAvatar,
} from './ui/PlayerAvatar';
import { playClick } from '../lib/soundEngine';

export default function YouthCreation() {
  const { createPlayer, dbVersion, theme, toggleTheme, authUser, setAuthModalOpen } = useGame();

  const [step, setStep] = useState(1); // 1: Identity & Look | 2: Top 3 Favorite Clubs | 3: Position & 24 FM Attributes

  // Step 1: Identity, Appearance & Difficulty
  const [difficulty, setDifficulty] = useState('REALISTIC');
  const [nationalityId, setNationalityId] = useState('THA');
  const [name, setName] = useState(() => generateRandomName('THA'));
  const [preferredFoot, setPreferredFoot] = useState('RIGHT');
  const [avatar, setAvatar] = useState(DEFAULT_AVATAR);
  const [nameError, setNameError] = useState('');

  const diffConfig = useMemo(() => getDifficultyConfig(difficulty), [difficulty]);
  const activePointBuyBudget = (diffConfig.pointBuyBudget || POINT_BUY_BUDGET) * 3;

  // Step 2: Top 3 Favorite Clubs
  const allClubs = useMemo(() => getAllSeniorClubs(), [dbVersion]);
  const [favoriteClubs, setFavoriteClubs] = useState([]);
  const [clubSearch, setClubSearch] = useState('');
  const [clubRegionFilter, setClubRegionFilter] = useState('UEFA');
  const [clubCountryFilter, setClubCountryFilter] = useState('ALL');
  const [clubTierFilter, setClubTierFilter] = useState('ALL');

  // Step 3: Position & 24-Attribute Point-Buy
  const [position, setPosition] = useState('ST');
  const [baseDetailedStats, setBaseDetailedStats] = useState(() => getPositionDetailedPointBuyBase('ST'));
  const [detailedAttributes, setDetailedAttributes] = useState(() =>
    generateDetailedPointBuyAttributes('ST', POINT_BUY_BUDGET * 3)
  );

  const startDate = useMemo(() => getGameDate(1, 1), []);
  const selectedNation = useMemo(() => getNationalityById(nationalityId), [nationalityId]);
  const selectedPos = useMemo(() => POSITIONS.find((p) => p.id === position), [position]);

  const pointsUsed = useMemo(() => {
    return SUB_ATTRIBUTE_KEYS.reduce(
      (sum, key) => sum + ((detailedAttributes[key] || 0) - (baseDetailedStats[key] || 0)),
      0
    );
  }, [detailedAttributes, baseDetailedStats]);

  const pointsRemaining = activePointBuyBudget - pointsUsed;
  const attributes = useMemo(() => syncCoreFromDetailed(detailedAttributes), [detailedAttributes]);
  const ovr = useMemo(() => calculateOVR(attributes, position), [attributes, position]);

  const clubCountries = useMemo(() => {
    const map = new Map();
    for (const c of allClubs) {
      if (clubRegionFilter !== 'ALL' && c.confederation_id !== clubRegionFilter) continue;
      if (c.country_name && !map.has(c.country_name)) {
        map.set(c.country_name, {
          countryName: c.country_name,
          flag: c.country_flag || '🌍',
          confederation: c.confederation_id,
        });
      }
    }
    return Array.from(map.values());
  }, [allClubs, clubRegionFilter]);

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    return allClubs.filter((c) => {
      if (!q && clubRegionFilter !== 'ALL' && c.confederation_id !== clubRegionFilter) return false;
      if (!q && clubCountryFilter !== 'ALL' && c.country_name !== clubCountryFilter) return false;
      if (clubTierFilter !== 'ALL' && (c.league_tier || 1) !== clubTierFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.short_name.toLowerCase().includes(q) ||
        c.league_name.toLowerCase().includes(q) ||
        c.country_name.toLowerCase().includes(q)
      );
    });
  }, [allClubs, clubSearch, clubRegionFilter, clubCountryFilter, clubTierFilter]);

  const groupedClubDivisions = useMemo(() => {
    const groups = new Map();
    for (const c of filteredClubs) {
      const key = c.league_id;
      if (!groups.has(key)) {
        groups.set(key, {
          leagueId: c.league_id,
          leagueName: c.league_name,
          leagueShort: c.league_short,
          tier: c.league_tier || 1,
          countryName: c.country_name,
          countryFlag: c.country_flag || '🌍',
          clubs: [],
        });
      }
      groups.get(key).clubs.push(c);
    }
    return Array.from(groups.values()).sort((a, b) => {
      if (a.countryName !== b.countryName) return a.countryName.localeCompare(b.countryName, 'th');
      return a.tier - b.tier;
    });
  }, [filteredClubs]);

  const updateAvatar = (key, val) => {
    playClick();
    setAvatar((prev) => ({ ...prev, [key]: val }));
  };

  const handleRandomAvatar = () => {
    playClick();
    setAvatar(generateRandomAvatar());
  };

  const handleRegionFilterChange = (nextRegion) => {
    setClubRegionFilter(nextRegion);
    setClubCountryFilter('ALL');
  };

  const handleNationalityChange = (nextNatId) => {
    playClick();
    setNationalityId(nextNatId);
    setName(generateRandomName(nextNatId));
  };

  const toggleFavoriteClub = (clubId) => {
    playClick();
    setFavoriteClubs((prev) => {
      if (prev.includes(clubId)) return prev.filter((id) => id !== clubId);
      if (prev.length >= 3) return prev;
      return [...prev, clubId];
    });
  };

  const handleDifficultyChange = (nextDiff) => {
    playClick();
    setDifficulty(nextDiff);
    const nextBudget = (getDifficultyConfig(nextDiff).pointBuyBudget || POINT_BUY_BUDGET) * 3;
    setDetailedAttributes(generateDetailedPointBuyAttributes(position, nextBudget));
  };

  const handlePositionChange = (posId) => {
    playClick();
    const nextBase = getPositionDetailedPointBuyBase(posId);
    setPosition(posId);
    setBaseDetailedStats(nextBase);
    setDetailedAttributes(generateDetailedPointBuyAttributes(posId, activePointBuyBudget));
  };

  const adjustStat = (key, delta) => {
    setDetailedAttributes((prev) => {
      const current = prev[key];
      const next = current + delta;
      if (next < POINT_BUY_MIN_STAT || next > POINT_BUY_MAX_STAT) return prev;
      if (delta > 0 && pointsRemaining < delta) return prev;
      return { ...prev, [key]: next };
    });
  };

  const handleResetStats = () => {
    playClick();
    setDetailedAttributes({ ...baseDetailedStats });
  };

  const handleRandomizeStats = () => {
    playClick();
    setDetailedAttributes(generateDetailedPointBuyAttributes(position, activePointBuyBudget));
  };

  const goNextStep = () => {
    if (step === 1 && !name.trim()) {
      setNameError('กรุณากรอกชื่อ-นามสกุลนักเตะก่อนดำเนินการต่อ');
      return;
    }
    playClick();
    setStep((s) => Math.min(3, s + 1));
  };

  const handleStartCareer = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setStep(1);
      setNameError('กรุณากรอกชื่อ-นามสกุลนักเตะก่อนเริ่มอาชีพ');
      return;
    }
    createPlayer({
      name: name.trim(),
      position,
      preferred_foot: preferredFoot,
      nationality_id: nationalityId,
      favorite_clubs: favoriteClubs,
      difficulty,
      attributes,
      detailed_attributes: detailedAttributes,
      avatar,
    });
  };

  const favoriteClubObjects = useMemo(
    () => favoriteClubs.map((id) => allClubs.find((c) => c.id === id)).filter(Boolean),
    [favoriteClubs, allClubs]
  );

  const getFmStatColor = (val) => {
    if (val >= 65) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (val >= 52) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-slate-600 bg-slate-100 border-slate-200';
  };

  return (
    <form
      onSubmit={handleStartCareer}
      className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#EEF1F6]"
    >
      {/* ==================== 1. FM TOP COMMAND BAR (56px) ==================== */}
      <header className="h-14 shrink-0 bg-[#0B131E] text-white border-b border-emerald-500/20 px-4 sm:px-6 flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <PitchPathLogo size={32} subtitle="FM CAREER CREATOR" darkSurface />
          <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold">
            
            {startDate.formatted} • {startDate.seasonLabel}
          </span>
        </div>

        {/* Center FM Stepper Tabs */}
        <nav className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10">
          {[
            { num: 1, title: 'ข้อมูล & หน้าตา', short: '1. ข้อมูล', icon: User },
            { num: 2, title: 'สโมสรที่ชอบ', short: '2. ทีมที่ชอบ', icon: Heart },
            { num: 3, title: 'ตำแหน่ง & 24 ค่าพลัง', short: '3. ค่าพลัง', icon: Sliders },
          ].map((item) => {
            const Icon = item.icon;
            const active = step === item.num;
            const done = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num > 1 && !name.trim()) {
                    setNameError('กรุณากรอกชื่อ-นามสกุลก่อน');
                    return;
                  }
                  setStep(item.num);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                    : done
                      ? 'bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-stat font-extrabold ${
                    active ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {done ? null : item.num}
                </span>
                
                <span className="hidden sm:inline whitespace-nowrap">{item.title}</span>
                <span className="sm:hidden whitespace-nowrap">{item.short}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
          >
            
            <span className="hidden sm:inline">{authUser ? authUser.email.split('@')[0] : 'เข้าสู่ระบบ'}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-slate-200 cursor-pointer"
            title="สลับโหมดสว่าง / มืด"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-sky-300" />}
          </button>
        </div>
      </header>

      {/* ==================== 2. MAIN FM SPLIT STUDIO (FITS VIEWPORT) ==================== */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT STAGE (4 cols): FM CHARACTER SPOTLIGHT PODIUM */}
        <aside className="lg:col-span-4 relative overflow-hidden bg-gradient-to-b from-[#131C2E] via-[#0E1624] to-[#0A101B] text-white border-b lg:border-b-0 lg:border-r border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-3">
          {/* Subtle Stadium Spotlight Glow */}
          <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-emerald-500/15 blur-3xl" />

          {/* Top: FM Profile Header + OVR Shield */}
          <div className="relative flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-display font-extrabold uppercase tracking-widest text-emerald-400">
                PLAYER PROFILE PREVIEW
              </p>
              <p className="text-[11px] text-slate-400">อายุ 15 ปี • นักเตะเยาวชนคัดตัว</p>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40">
              <span className="font-display font-extrabold text-2xl text-emerald-300 leading-none">
                {ovr}
              </span>
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-amber-300">
                OVR
              </span>
            </div>
          </div>

          {/* Center: Spotlight Avatar Podium */}
          <div className="relative flex flex-col items-center text-center my-auto py-1">
            <div className="relative">
              <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-3xl bg-gradient-to-b from-emerald-500/25 via-slate-900 to-slate-950 border-2 border-emerald-400/45 shadow-[0_0_32px_rgba(16,185,129,0.2)] overflow-hidden flex items-center justify-center">
                <PlayerAvatar
                  avatar={avatar}
                  seedName={name}
                  jerseyColor="#059669"
                  size={136}
                />
              </div>
              <span className="absolute -bottom-2 -right-2 text-lg leading-none bg-slate-950 border border-white/20 rounded-lg px-1.5 py-1 shadow-md">
                {selectedNation.flag}
              </span>
              <span className="absolute -top-2 -left-2 font-stat text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-500 text-slate-950 shadow-md">
                {selectedPos?.id}
              </span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-3 tracking-tight truncate max-w-full">
              {name.trim() || 'นักเตะใหม่'}
            </h2>

            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1.5">
              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-slate-200">
                {selectedNation.name}
              </span>
              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-slate-200">
                {PREFERRED_FEET.find((f) => f.id === preferredFoot)?.label.split(' ')[0]}
              </span>
              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/30 text-amber-300">
                {diffConfig.shortLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRandomAvatar}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-extrabold text-white transition-colors cursor-pointer"
            >
              
              <span>สุ่มหน้าตานักเตะ</span>
            </button>
          </div>

          {/* Bottom: Compact FM 6-Stat Bars + Favorite Clubs */}
          <div className="relative space-y-2.5 pt-3 border-t border-white/10">
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { key: 'pace', short: 'PAC', bar: 'bg-amber-400' },
                { key: 'shooting', short: 'SHO', bar: 'bg-rose-400' },
                { key: 'passing', short: 'PAS', bar: 'bg-emerald-400' },
                { key: 'dribbling', short: 'DRI', bar: 'bg-teal-400' },
                { key: 'defending', short: 'DEF', bar: 'bg-sky-400' },
                { key: 'physical', short: 'PHY', bar: 'bg-orange-400' },
              ].map((s) => (
                <div key={s.key} className="rounded-lg bg-white/[0.06] border border-white/10 px-2 py-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-display font-extrabold text-slate-400">{s.short}</span>
                    <span className="font-stat font-extrabold text-xs text-white">{attributes[s.key]}</span>
                  </div>
                  <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${attributes[s.key]}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-2.5 py-2">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                <span className="flex items-center gap-1">
                  
                  สโมสรที่ชอบ ({favoriteClubObjects.length}/3)
                </span>
                <span className="text-emerald-400">DET {attributes.determination} • COM {attributes.composure}</span>
              </div>
              {favoriteClubObjects.length === 0 ? (
                <p className="text-[10.5px] text-slate-500">ยังไม่ได้เลือกสโมสรที่ชอบ</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {favoriteClubObjects.map((club, idx) => (
                    <span
                      key={club.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-[10.5px] font-bold text-white"
                    >
                      <span className="text-amber-300 font-stat">#{idx + 1}</span>
                      <ClubBadge club={club} size="xs" />
                      <span className="truncate max-w-[90px]">{club.short_name || club.name}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT WORKSPACE (8 cols): FM CONTROL PANEL (NO PAGE SCROLL) */}
        <main className="lg:col-span-8 min-h-0 flex flex-col p-3.5 sm:p-5 overflow-y-auto lg:overflow-hidden">
          {/* ==================== STEP 1: FM IDENTITY & APPEARANCE ==================== */}
          {step === 1 && (
            <div className="flex-1 min-h-0 flex flex-col justify-between gap-3">
              {/* Row 1: Name + Preferred Foot */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs">
                <div className="md:col-span-7">
                  <label className="block text-[10.5px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    ชื่อ - นามสกุล นักเตะ (PLAYER NAME)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      placeholder="กรอกชื่อ-นามสกุลนักเตะ"
                      maxLength={34}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setName(generateRandomName(nationalityId));
                        setNameError('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-xs font-extrabold text-slate-700 cursor-pointer shrink-0"
                    >
                      
                      <span>สุ่มชื่อ</span>
                    </button>
                  </div>
                  {nameError && <p className="text-[11px] text-rose-600 font-bold mt-1">{nameError}</p>}
                </div>

                <div className="md:col-span-5">
                  <label className="block text-[10.5px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    เท้าที่ถนัด (PREFERRED FOOT)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PREFERRED_FEET.map((foot) => {
                      const active = preferredFoot === foot.id;
                      return (
                        <button
                          key={foot.id}
                          type="button"
                          onClick={() => {
                            playClick();
                            setPreferredFoot(foot.id);
                          }}
                          className={`flex items-center justify-center gap-1 px-2 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          
                          <span className="truncate">{foot.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 2: Compact Appearance Studio (No Duplicate Avatar!) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-display font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <span className="w-1.5 h-3.5 rounded-full bg-emerald-600" />
                    APPEARANCE • ปรับแต่งหน้าตานักเตะ
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  {/* Skin + Hair Color */}
                  <div className="md:col-span-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-slate-600 w-12 shrink-0">สีผิว</span>
                      <div className="flex flex-wrap items-center gap-1.5 flex-1">
                        {SKIN_TONES.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            title={s.label}
                            onClick={() => updateAvatar('skin', s.id)}
                            className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                              avatar.skin === s.id
                                ? 'border-emerald-500 scale-110 ring-2 ring-emerald-400/40'
                                : 'border-slate-300 hover:scale-105'
                            }`}
                            style={{ backgroundColor: s.base }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-slate-600 w-12 shrink-0">สีผม</span>
                      <div className="flex flex-wrap items-center gap-1.5 flex-1">
                        {HAIR_COLORS.map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            title={h.label}
                            onClick={() => updateAvatar('hairColor', h.id)}
                            className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                              avatar.hairColor === h.id
                                ? 'border-emerald-500 scale-110 ring-2 ring-emerald-400/40'
                                : 'border-slate-300 hover:scale-105'
                            }`}
                            style={{ backgroundColor: h.hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <span className="text-[11px] font-extrabold text-slate-600 w-12 shrink-0 pt-1">หนวด</span>
                      <div className="flex flex-wrap gap-1 flex-1">
                        {FACIAL_HAIR.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => updateAvatar('facialHair', f.id)}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                              avatar.facialHair === f.id
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Hair Style + Expression + Accessory */}
                  <div className="md:col-span-7 space-y-2 md:border-l md:border-slate-100 md:pl-3">
                    <div className="flex items-start gap-2">
                      <span className="text-[11px] font-extrabold text-slate-600 w-14 shrink-0 pt-0.5">ทรงผม</span>
                      <div className="flex flex-wrap gap-1 flex-1">
                        {HAIR_STYLES.map((hs) => (
                          <button
                            key={hs.id}
                            type="button"
                            onClick={() => updateAvatar('hairStyle', hs.id)}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                              avatar.hairStyle === hs.id
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                            }`}
                          >
                            {hs.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <span className="text-[11px] font-extrabold text-slate-600 w-14 shrink-0 pt-0.5">แววตา</span>
                      <div className="flex flex-wrap gap-1 flex-1">
                        {EXPRESSIONS.map((ex) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => updateAvatar('expression', ex.id)}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                              avatar.expression === ex.id
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                            }`}
                          >
                            {ex.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <span className="text-[11px] font-extrabold text-slate-600 w-14 shrink-0 pt-0.5">ไอเทม</span>
                      <div className="flex flex-wrap gap-1 flex-1">
                        {ACCESSORIES.map((acc) => (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => updateAvatar('accessory', acc.id)}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                              avatar.accessory === acc.id
                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                            }`}
                          >
                            {acc.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 3: Compact 16-Nation Flag Grid (2 Rows × 8 Cols on Desktop!) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-display font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    
                    NATIONALITY • สัญชาติ (16 ชาติ)
                  </span>
                  <span className="text-[11px] font-extrabold text-emerald-700">
                    {selectedNation.flag} {selectedNation.name} ({selectedNation.confederation})
                  </span>
                </div>
                <div className="grid grid-cols-4 xl:grid-cols-8 gap-1.5">
                  {NATIONALITIES.map((nat) => {
                    const active = nationalityId === nat.id;
                    return (
                      <button
                        key={nat.id}
                        type="button"
                        onClick={() => handleNationalityChange(nat.id)}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500/40'
                            : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-sm leading-none shrink-0">{nat.flag}</span>
                        <span className="text-[11px] font-bold text-slate-900 truncate">{nat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 4: Compact Difficulty Selector */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs space-y-2">
                <span className="text-[10.5px] font-display font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <span className="w-1.5 h-3.5 rounded-full bg-amber-500" />
                  DIFFICULTY • ระดับความยากของอาชีพ
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {DIFFICULTY_LEVELS.map((d) => {
                    const active = difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleDifficultyChange(d.id)}
                        className={`text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-600 bg-emerald-50/80 ring-1 ring-emerald-500/40'
                            : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-slate-900">{d.label}</span>
                          {active && null}
                        </div>
                        <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-1">{d.description}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {d.summaryBullets.slice(0, 2).map((b) => (
                            <span
                              key={b}
                              className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200/80 text-slate-700"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== STEP 2: TOP 3 FAVORITE CLUBS (INTERNAL SCROLL) ==================== */}
          {step === 2 && (
            <div className="flex-1 min-h-0 flex flex-col gap-3 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <span className="w-1.5 h-4 rounded-full bg-rose-500" />
                  FAVORITE CLUBS • เลือกสโมสรที่ชอบ 3 อันดับ
                </span>
                {favoriteClubs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFavoriteClubs([])}
                    className="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    ล้างที่เลือก
                  </button>
                )}
              </div>

              {/* Selected Top 3 Slots */}
              <div className="grid grid-cols-3 gap-2 shrink-0">
                {[0, 1, 2].map((idx) => {
                  const club = favoriteClubObjects[idx];
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
                        club
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : 'border-dashed border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md text-[10px] font-stat font-extrabold flex items-center justify-center shrink-0 ${
                            club ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        {club ? (
                          <>
                            <ClubBadge club={club} size="xs" />
                            <span className="text-xs font-bold text-slate-900 truncate">{club.name}</span>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">อันดับที่ {idx + 1}</span>
                        )}
                      </div>
                      {club && (
                        <button
                          type="button"
                          onClick={() => toggleFavoriteClub(club.id)}
                          className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Compact Filter Bar */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 space-y-2 shrink-0">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={clubSearch}
                      onChange={(e) => setClubSearch(e.target.value)}
                      placeholder="ค้นหาชื่อสโมสร, ลีก หรือประเทศ..."
                      className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {[
                      { id: 'ALL', label: 'ทุกดิวิชัน' },
                      { id: 1, label: 'Div 1' },
                      { id: 2, label: 'Div 2' },
                      { id: 3, label: 'Div 3' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setClubTierFilter(t.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          clubTierFilter === t.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleRegionFilterChange('ALL')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                      clubRegionFilter === 'ALL'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    🌐 ทั้งหมด
                  </button>
                  {GLOBAL_CONFEDERATIONS.map((conf) => (
                    <button
                      key={conf.id}
                      type="button"
                      onClick={() => handleRegionFilterChange(conf.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                        clubRegionFilter === conf.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {conf.icon} {conf.name.split(' ')[0]}
                    </button>
                  ))}
                  {clubCountries.length > 0 && (
                    <select
                      value={clubCountryFilter}
                      onChange={(e) => setClubCountryFilter(e.target.value)}
                      className="ml-auto rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                    >
                      <option value="ALL">ทุกประเทศในภูมิภาค</option>
                      {clubCountries.map((co) => (
                        <option key={co.countryName} value={co.countryName}>
                          {co.flag} {co.countryName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Scrollable Club Grid inside Locked Viewport */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
                {groupedClubDivisions.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-6 text-center text-xs text-slate-500">
                    ไม่พบสโมสรที่ตรงกับตัวกรอง
                  </div>
                ) : (
                  groupedClubDivisions.map((group) => (
                    <div key={group.leagueId} className="space-y-1.5">
                      <div className="flex items-center justify-between sticky top-0 z-10 bg-white/95 py-1 border-b border-slate-100">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-stat text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                            DIV {group.tier}
                          </span>
                          <span className="text-xs">{group.countryFlag}</span>
                          <h3 className="text-xs font-extrabold text-slate-900 truncate">{group.leagueName}</h3>
                        </div>
                        <span className="font-stat text-[10px] text-slate-400">{group.clubs.length} ทีม</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1.5">
                        {group.clubs.map((club) => {
                          const rankIndex = favoriteClubs.indexOf(club.id);
                          const isSelected = rankIndex !== -1;
                          const disabled = !isSelected && favoriteClubs.length >= 3;
                          return (
                            <button
                              key={club.id}
                              type="button"
                              disabled={disabled}
                              onClick={() => toggleFavoriteClub(club.id)}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-left transition-all ${
                                isSelected
                                  ? 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-400/40 cursor-pointer'
                                  : disabled
                                    ? 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'
                                    : 'border-slate-200 bg-white hover:border-emerald-400 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <ClubBadge club={club} size="xs" />
                                <span className="text-xs font-bold text-slate-900 truncate">{club.name}</span>
                              </div>
                              {isSelected && (
                                <span className="font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white shrink-0">
                                  #{rankIndex + 1}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ==================== STEP 3: INTERACTIVE PITCH POSITION PICKER + FM 24-ATTRIBUTE SHEET ==================== */}
          {step === 3 && (
            <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3">
              {/* LEFT (5 cols): INTERACTIVE FOOTBALL PITCH POSITION PICKER */}
              <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-3 shadow-2xs flex flex-col gap-2.5 min-h-0">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <span className="text-[10.5px] font-display font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <span className="w-1.5 h-3.5 rounded-full bg-emerald-600" />
                    POSITION • เลือกตำแหน่งบนสนาม
                  </span>
                  <span className="font-stat text-xs font-extrabold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                    {selectedPos?.id}
                  </span>
                </div>

                {/* Vertical Football Pitch with 17 Clickable White Circular Nodes */}
                <div className="relative flex-1 min-h-[340px] w-full rounded-xl overflow-hidden bg-[#3B7233] border-2 border-[#2D5A27] shadow-inner select-none">
                  {/* Subtle Mowed Grass Stripes */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(to bottom, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 36px, transparent 36px, transparent 72px)',
                    }}
                  />

                  {/* Crisp White Pitch Markings SVG */}
                  <svg
                    viewBox="0 0 300 420"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                  >
                    {/* Outer Touchline */}
                    <rect x="12" y="12" width="276" height="396" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    {/* Halfway Line */}
                    <line x1="12" y1="210" x2="288" y2="210" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    {/* Center Circle */}
                    <circle cx="150" cy="210" r="46" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    {/* Top Penalty Box & 6-Yard Box */}
                    <rect x="70" y="12" width="160" height="76" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    <rect x="108" y="12" width="84" height="32" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    {/* Top Penalty Arc */}
                    <path d="M 110 88 A 46 46 0 0 0 190 88" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    {/* Bottom Penalty Box & 6-Yard Box */}
                    <rect x="70" y="332" width="160" height="76" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    <rect x="108" y="376" width="84" height="32" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                    {/* Bottom Penalty Arc */}
                    <path d="M 110 332 A 46 46 0 0 1 190 332" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.92" />
                  </svg>

                  {/* 17 Clickable Position Nodes */}
                  {[
                    { id: 'ST', x: 50, y: 11 },
                    { id: 'LF', x: 27, y: 21 },
                    { id: 'CF', x: 50, y: 21 },
                    { id: 'RF', x: 73, y: 21 },
                    { id: 'LW', x: 13, y: 25 },
                    { id: 'RW', x: 87, y: 25 },
                    { id: 'CAM', x: 50, y: 32 },
                    { id: 'LM', x: 22, y: 44 },
                    { id: 'CM', x: 50, y: 44 },
                    { id: 'RM', x: 78, y: 44 },
                    { id: 'CDM', x: 50, y: 60 },
                    { id: 'LWB', x: 13, y: 66 },
                    { id: 'RWB', x: 87, y: 66 },
                    { id: 'LB', x: 28, y: 74 },
                    { id: 'CB', x: 50, y: 74 },
                    { id: 'RB', x: 72, y: 74 },
                    { id: 'GK', x: 50, y: 90 },
                  ].map((node) => {
                    const active = position === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => handlePositionChange(node.id)}
                        style={{ left: `${node.x}%`, top: `${node.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full font-stat text-[11px] font-extrabold flex items-center justify-center transition-all cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950 ring-[3px] ring-white scale-115 shadow-[0_0_16px_rgba(251,191,36,0.8)] z-10'
                            : 'bg-white text-[#2A5924] hover:bg-emerald-50 hover:scale-110 shadow-md'
                        }`}
                      >
                        {node.id}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Position Info Strip */}
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-900">
                      {selectedPos?.name}{' '}
                      <span className="font-normal text-slate-500">({selectedPos?.english})</span>
                    </p>
                  </div>
                  <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-1">
                    {selectedPos?.description}
                  </p>
                </div>
              </div>

              {/* RIGHT (7 cols): BUDGET BAR + BALANCED 12+12 FM ATTRIBUTE COLUMNS */}
              <div className="xl:col-span-7 flex flex-col gap-2.5 min-h-0">
                {/* Point-Buy Budget Bar */}
                <div className="bg-white rounded-2xl border border-slate-200/90 px-3 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div>
                    <p className="text-[10.5px] font-display font-extrabold uppercase tracking-wider text-slate-500">
                      POINT-BUY ATTRIBUTES (24 ค่าพลัง)
                    </p>
                    <p className="text-[10.5px] text-slate-500">
                      ★ = ค่าพลังหลักของตำแหน่ง {selectedPos?.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`font-stat font-extrabold text-xs px-2.5 py-1.5 rounded-lg border ${
                        pointsRemaining > 0
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-900 text-white border-slate-900'
                      }`}
                    >
                      แต้มคงเหลือ: {pointsRemaining}/{activePointBuyBudget}
                    </span>
                    <button
                      type="button"
                      onClick={handleRandomizeStats}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      
                      <span>สุ่ม</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetStats}
                      className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
                      title="รีเซ็ตค่าพลังพื้นฐาน"
                    >
                      รีเซ็ต
                    </button>
                  </div>
                </div>

                {/* Balanced 2-Column 24-Attribute Sheet (Left: Physical 6 + Mental 6 = 12 | Right: Technical = 12) */}
                <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Column 1: Physical (6) + Mental (6) */}
                  <div className="flex flex-col gap-2.5 min-h-0">
                    {[SUB_GROUPS[0], SUB_GROUPS[2]].map((group) => (
                      <div
                        key={group.id}
                        className="bg-white rounded-2xl border border-slate-200/90 p-2.5 shadow-2xs flex flex-col flex-1 min-h-0"
                      >
                        <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-slate-100 shrink-0">
                          <span
                            className={`text-[10px] font-display font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${group.tone}`}
                          >
                            {group.label}
                          </span>
                          <span className="font-stat text-[10px] font-bold text-slate-400">
                            {group.keys.length} ค่า
                          </span>
                        </div>
                        <div className="space-y-0.5 flex-1 overflow-y-auto">
                          {group.keys.map((key) => {
                            const meta = SUB_ATTRIBUTE_META[key];
                            const val = detailedAttributes[key];
                            const isKeyStat = selectedPos?.keyStats?.includes(meta.parent);
                            return (
                              <div
                                key={key}
                                className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border ${
                                  isKeyStat
                                    ? 'border-emerald-200/80 bg-emerald-50/40'
                                    : 'border-transparent hover:bg-slate-50'
                                }`}
                              >
                                <div className="min-w-0 flex items-center gap-1">
                                  {isKeyStat && <span className="text-[10px] text-emerald-600">★</span>}
                                  <span className="text-[11px] font-bold text-slate-800 truncate">
                                    {meta.thai}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => adjustStat(key, -1)}
                                    disabled={val <= POINT_BUY_MIN_STAT}
                                    className="w-5 h-5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5 text-slate-700" />
                                  </button>
                                  <span
                                    className={`font-stat font-extrabold text-[11.5px] w-7 text-center py-0.5 rounded border leading-none ${getFmStatColor(
                                      val
                                    )}`}
                                  >
                                    {val}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => adjustStat(key, 1)}
                                    disabled={val >= POINT_BUY_MAX_STAT || pointsRemaining <= 0}
                                    className="w-5 h-5 rounded border border-slate-200 bg-white hover:bg-emerald-50 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="w-2.5 h-2.5 text-emerald-700" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Column 2: Technical (12) */}
                  {(() => {
                    const group = SUB_GROUPS[1];
                    return (
                      <div className="bg-white rounded-2xl border border-slate-200/90 p-2.5 shadow-2xs flex flex-col min-h-0">
                        <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-slate-100 shrink-0">
                          <span
                            className={`text-[10px] font-display font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${group.tone}`}
                          >
                            {group.label}
                          </span>
                          <span className="font-stat text-[10px] font-bold text-slate-400">
                            {group.keys.length} ค่า
                          </span>
                        </div>
                        <div className="space-y-0.5 flex-1 overflow-y-auto">
                          {group.keys.map((key) => {
                            const meta = SUB_ATTRIBUTE_META[key];
                            const val = detailedAttributes[key];
                            const isKeyStat = selectedPos?.keyStats?.includes(meta.parent);
                            return (
                              <div
                                key={key}
                                className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border ${
                                  isKeyStat
                                    ? 'border-emerald-200/80 bg-emerald-50/40'
                                    : 'border-transparent hover:bg-slate-50'
                                }`}
                              >
                                <div className="min-w-0 flex items-center gap-1">
                                  {isKeyStat && <span className="text-[10px] text-emerald-600">★</span>}
                                  <span className="text-[11px] font-bold text-slate-800 truncate">
                                    {meta.thai}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => adjustStat(key, -1)}
                                    disabled={val <= POINT_BUY_MIN_STAT}
                                    className="w-5 h-5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5 text-slate-700" />
                                  </button>
                                  <span
                                    className={`font-stat font-extrabold text-[11.5px] w-7 text-center py-0.5 rounded border leading-none ${getFmStatColor(
                                      val
                                    )}`}
                                  >
                                    {val}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => adjustStat(key, 1)}
                                    disabled={val >= POINT_BUY_MAX_STAT || pointsRemaining <= 0}
                                    className="w-5 h-5 rounded border border-slate-200 bg-white hover:bg-emerald-50 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="w-2.5 h-2.5 text-emerald-700" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================== 3. FM BOTTOM ACTION FOOTER BAR (56px) ==================== */}
      <footer className="h-14 shrink-0 bg-white border-t border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-extrabold text-xs px-4 py-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ย้อนกลับ</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
              ขั้นตอนที่ 1/3 • ปรับแต่งตัวละครและเลือกสัญชาติ
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {step < 3 ? (
            <button
              type="button"
              onClick={goNextStep}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-sm transition-colors cursor-pointer"
            >
              <span>
                {step === 1 ? 'ถัดไป: เลือกสโมสรที่ชอบ 3 ทีม' : 'ถัดไป: ตำแหน่ง & 24 ค่าพลัง'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs sm:text-sm px-6 py-2.5 shadow-md transition-all cursor-pointer"
            >
              
              <span>สร้างตัวละคร & สุ่มภูมิภาคคัดตัว</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </footer>
    </form>
  );
}
