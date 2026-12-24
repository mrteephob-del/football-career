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
  ATTRIBUTE_META,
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
  generatePointBuyAttributes,
  getPositionPointBuyBase,
} from '../engine/playerEngine';
import { getGameDate } from '../engine/calendarEngine';
import { DIFFICULTY_LEVELS, getDifficultyConfig } from '../engine/difficultyEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';
import PitchPathLogo from './ui/PitchPathLogo';

const STAT_KEYS = [
  'pace',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'physical',
  'determination',
  'composure',
];

export default function YouthCreation() {
  const { createPlayer, dbVersion, theme, toggleTheme, authUser, setAuthModalOpen } = useGame();

  const [step, setStep] = useState(1); // 1: Identity & Nation | 2: Top 3 Favorite Clubs | 3: Position & Custom Stats

  // Step 1: Identity & Difficulty
  const [difficulty, setDifficulty] = useState('REALISTIC');
  const [nationalityId, setNationalityId] = useState('THA');
  const [name, setName] = useState(() => generateRandomName('THA'));
  const [preferredFoot, setPreferredFoot] = useState('RIGHT');
  const [nameError, setNameError] = useState('');

  const diffConfig = useMemo(() => getDifficultyConfig(difficulty), [difficulty]);
  const activePointBuyBudget = diffConfig.pointBuyBudget || POINT_BUY_BUDGET;

  // Step 2: Top 3 Favorite Clubs
  const allClubs = useMemo(() => getAllSeniorClubs(), [dbVersion]);
  const [favoriteClubs, setFavoriteClubs] = useState([]);
  const [clubSearch, setClubSearch] = useState('');
  const [clubRegionFilter, setClubRegionFilter] = useState('UEFA');
  const [clubCountryFilter, setClubCountryFilter] = useState('ALL');
  const [clubTierFilter, setClubTierFilter] = useState('ALL'); // 'ALL' | 1 | 2 | 3

  // Step 3: Position & Point-Buy Attributes
  const [position, setPosition] = useState('ST');
  const [baseStats, setBaseStats] = useState(() => getPositionPointBuyBase('ST'));
  const [attributes, setAttributes] = useState(() => generatePointBuyAttributes('ST'));

  const startDate = useMemo(() => getGameDate(1, 1), []);
  const selectedNation = useMemo(() => getNationalityById(nationalityId), [nationalityId]);
  const selectedPos = useMemo(() => POSITIONS.find((p) => p.id === position), [position]);

  const pointsUsed = useMemo(() => {
    return STAT_KEYS.reduce((sum, key) => sum + ((attributes[key] || 0) - (baseStats[key] || 0)), 0);
  }, [attributes, baseStats]);

  const pointsRemaining = activePointBuyBudget - pointsUsed;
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

  // Group filtered clubs cleanly by Country + Division Tier (Division 1 -> 2 -> 3)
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

  const handleRegionFilterChange = (nextRegion) => {
    setClubRegionFilter(nextRegion);
    setClubCountryFilter('ALL');
  };

  const handleNationalityChange = (nextNatId) => {
    setNationalityId(nextNatId);
    setName(generateRandomName(nextNatId));
  };

  const toggleFavoriteClub = (clubId) => {
    setFavoriteClubs((prev) => {
      if (prev.includes(clubId)) {
        return prev.filter((id) => id !== clubId);
      }
      if (prev.length >= 3) return prev;
      return [...prev, clubId];
    });
  };

  const handleDifficultyChange = (nextDiff) => {
    setDifficulty(nextDiff);
    const nextBudget = getDifficultyConfig(nextDiff).pointBuyBudget || POINT_BUY_BUDGET;
    setAttributes(generatePointBuyAttributes(position, nextBudget));
  };

  const handlePositionChange = (posId) => {
    const nextBase = getPositionPointBuyBase(posId);
    setPosition(posId);
    setBaseStats(nextBase);
    setAttributes(generatePointBuyAttributes(posId, activePointBuyBudget));
  };

  const adjustStat = (key, delta) => {
    setAttributes((prev) => {
      const current = prev[key];
      const next = current + delta;
      if (next < POINT_BUY_MIN_STAT || next > POINT_BUY_MAX_STAT) return prev;
      if (delta > 0 && pointsRemaining < delta) return prev;
      return { ...prev, [key]: next };
    });
  };

  const setStatDirect = (key, targetVal) => {
    const clampedTarget = Math.max(POINT_BUY_MIN_STAT, Math.min(POINT_BUY_MAX_STAT, Number(targetVal)));
    setAttributes((prev) => {
      const delta = clampedTarget - prev[key];
      if (delta > pointsRemaining) {
        return { ...prev, [key]: prev[key] + pointsRemaining };
      }
      return { ...prev, [key]: clampedTarget };
    });
  };

  const handleResetStats = () => {
    setAttributes({ ...baseStats });
  };

  const handleRandomizeStats = () => {
    setAttributes(generatePointBuyAttributes(position, activePointBuyBudget));
  };

  const goNextStep = () => {
    if (step === 1 && !name.trim()) {
      setNameError('กรุณากรอกชื่อ-นามสกุลนักเตะก่อนดำเนินการต่อ');
      return;
    }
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
    });
  };

  const favoriteClubObjects = useMemo(
    () => favoriteClubs.map((id) => allClubs.find((c) => c.id === id)).filter(Boolean),
    [favoriteClubs, allClubs]
  );

  return (
    <div className="min-h-screen bg-[#F8F7F3] py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-[1440px] mx-auto">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2.5">
              <PitchPathLogo size={42} subtitle="FOOTBALL CAREER SIM" />
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{startDate.formatted} • ฤดูกาล {startDate.seasonLabel}</span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              สร้างนักเตะของคุณ
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              ออกแบบตัวละคร เลือกสโมสรในฝัน 3 อันดับ และปรับแต่งค่าพลังเอง — จากนั้นระบบจะสุ่มภูมิภาคและสโมสรที่เปิดรับคัดตัวให้คุณ!
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
            >
              <Cloud className="w-4 h-4" />
              <span>{authUser ? authUser.email.split('@')[0] : 'เข้าสู่ระบบ / โหลดเซฟ'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
              title="สลับโหมดสว่าง / มืด"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
              <span>{theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
            </button>
          </div>
        </header>

        {/* Clean 3-Step Indicator */}
        <nav className="grid grid-cols-3 gap-2.5 mb-6">
          {[
            { num: 1, title: 'ข้อมูล & สัญชาติ', icon: User },
            { num: 2, title: 'สโมสรที่ชอบ 3 อันดับ', icon: Heart },
            { num: 3, title: 'ตำแหน่ง & ค่าพลัง', icon: Sliders },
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
                className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : done
                      ? 'bg-white border-emerald-300 text-slate-800'
                      : 'bg-white border-slate-200/80 text-slate-500 hover:border-slate-300'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-stat font-extrabold shrink-0 ${
                    active
                      ? 'bg-white/20 text-white'
                      : done
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : item.num}
                </span>
                <div className="min-w-0">
                  <p className={`text-[10px] font-semibold uppercase ${active ? 'text-emerald-100' : 'text-slate-400'}`}>
                    ขั้นตอนที่ {item.num}
                  </p>
                  <p className="text-xs sm:text-sm font-bold truncate flex items-center gap-1">
                    <Icon className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
                    <span className="truncate">{item.title}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        <form onSubmit={handleStartCareer} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT MAIN STEP CARD */}
          <div className="lg:col-span-8 space-y-5">
            {/* ==================== STEP 1: NAME, NATIONALITY & FOOT ==================== */}
            {step === 1 && (
              <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-6">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">1. ข้อมูลพื้นฐานและสัญชาติ</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    สัญชาติที่เลือกจะเป็นทีมชาติของคุณสำหรับการคัดเลือกไปลุยศึกฟุตบอลโลกในอนาคต
                  </p>
                </div>

                {/* Name Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    ชื่อ - นามสกุล นักเตะ
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      placeholder="กรอกชื่อ-นามสกุลนักเตะ"
                      maxLength={34}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setName(generateRandomName(nationalityId));
                        setNameError('');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-xs font-bold text-slate-700 transition-colors cursor-pointer shrink-0"
                    >
                      <Dices className="w-4 h-4 text-emerald-600" />
                      <span>สุ่มชื่อ</span>
                    </button>
                  </div>
                  {nameError && <p className="text-xs text-rose-600 font-semibold mt-1.5">{nameError}</p>}
                </div>

                {/* Nationality Grid */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                      เลือกสัญชาติ (16 ชาติทั่วโลก)
                    </label>
                    <span className="text-[11px] text-slate-400">
                      เลือกแล้ว: {selectedNation.flag} {selectedNation.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {NATIONALITIES.map((nat) => {
                      const active = nationalityId === nat.id;
                      return (
                        <button
                          key={nat.id}
                          type="button"
                          onClick={() => handleNationalityChange(nat.id)}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500/30'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className="text-lg leading-none shrink-0">{nat.flag}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{nat.name}</p>
                            <p className="text-[10px] text-slate-400 font-stat">{nat.confederation}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preferred Foot */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    เท้าที่ถนัด
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {PREFERRED_FEET.map((foot) => {
                      const active = preferredFoot === foot.id;
                      return (
                        <button
                          key={foot.id}
                          type="button"
                          onClick={() => setPreferredFoot(foot.id)}
                          className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          <Footprints className="w-3.5 h-3.5" />
                          <span>{foot.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Difficulty Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    ระดับความยาก (Difficulty)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {DIFFICULTY_LEVELS.map((d) => {
                      const active = difficulty === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => handleDifficultyChange(d.id)}
                          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900">{d.label}</span>
                            {active && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">{d.description}</p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {d.summaryBullets.slice(0, 2).map((b) => (
                              <span
                                key={b}
                                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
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

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={goNextStep}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3 shadow-xs transition-colors cursor-pointer"
                  >
                    <span>ถัดไป: เลือกสโมสรที่ชอบ 3 อันดับ</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            {/* ==================== STEP 2: TOP 3 FAVORITE CLUBS ==================== */}
            {step === 2 && (
              <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      2. เลือกสโมสรที่ชอบ 3 อันดับ (Favorite Clubs)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      คลิกเลือกสโมสรในฝันของคุณเรียงตามลำดับ 1 → 3 (เลือกแล้ว {favoriteClubs.length}/3 สโมสร)
                    </p>
                  </div>
                  {favoriteClubs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFavoriteClubs([])}
                      className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      ล้างที่เลือก
                    </button>
                  )}
                </div>

                {/* Selected Top 3 Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[0, 1, 2].map((idx) => {
                    const club = favoriteClubObjects[idx];
                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                          club
                            ? 'border-emerald-300 bg-emerald-50/60'
                            : 'border-dashed border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-stat font-extrabold flex items-center justify-center shrink-0 ${
                              club ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          {club ? (
                            <>
                              <ClubBadge club={club} size="xs" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{club.name}</p>
                                <p className="text-[10px] text-slate-500 truncate">{club.country_flag} {club.country_name}</p>
                              </div>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">อันดับที่ {idx + 1}</span>
                          )}
                        </div>
                        {club && (
                          <button
                            type="button"
                            onClick={() => toggleFavoriteClub(club.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Clean Organized Filter Bar: Search + Division Tier + Region + Country */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-3">
                  {/* Row 1: Full-width Search + Division Filter */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={clubSearch}
                        onChange={(e) => setClubSearch(e.target.value)}
                        placeholder="ค้นหาชื่อสโมสร, ลีก หรือประเทศ..."
                        className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3.5 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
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
                          className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            clubTierFilter === t.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Row 2: 6 Regions Tabs */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleRegionFilterChange('ALL')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        clubRegionFilter === 'ALL'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      🌐 ทุกภูมิภาค
                    </button>
                    {GLOBAL_CONFEDERATIONS.map((conf) => (
                      <button
                        key={conf.id}
                        type="button"
                        onClick={() => handleRegionFilterChange(conf.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                          clubRegionFilter === conf.id
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        {conf.icon} {conf.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  {/* Row 3: Countries inside Selected Region */}
                  {clubCountries.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70">
                      <button
                        type="button"
                        onClick={() => setClubCountryFilter('ALL')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          clubCountryFilter === 'ALL'
                            ? 'bg-slate-800 text-white border-slate-800'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        ทุกประเทศ
                      </button>
                      {clubCountries.map((co) => (
                        <button
                          key={co.countryName}
                          type="button"
                          onClick={() => setClubCountryFilter(co.countryName)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            clubCountryFilter === co.countryName
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          {co.flag} {co.countryName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Club Picker Grouped Cleanly by Division */}
                <div className="space-y-4 max-h-88 overflow-y-auto pr-1">
                  {groupedClubDivisions.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-6 text-center text-xs text-slate-500">
                      ไม่พบสโมสรที่ตรงกับตัวกรอง ลองเปลี่ยนภูมิภาคหรือดิวิชัน
                    </div>
                  ) : (
                    groupedClubDivisions.map((group) => {
                      const tierBadgeClass =
                        group.tier === 1
                          ? 'bg-emerald-600 text-white'
                          : group.tier === 2
                            ? 'bg-sky-600 text-white'
                            : 'bg-amber-600 text-white';

                      return (
                        <div key={group.leagueId} className="space-y-2">
                          <div className="flex items-center justify-between gap-2 sticky top-0 z-10 bg-white/95 backdrop-blur-xs py-1.5 border-b border-slate-100">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`font-stat text-[10px] font-extrabold px-2 py-0.5 rounded-md shrink-0 ${tierBadgeClass}`}>
                                DIV {group.tier}
                              </span>
                              <span className="text-sm leading-none">{group.countryFlag}</span>
                              <h3 className="text-xs font-extrabold text-slate-900 truncate">
                                {group.leagueName}
                              </h3>
                            </div>
                            <span className="font-stat text-[10px] font-semibold text-slate-400 shrink-0">
                              {group.clubs.length} สโมสร
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                                    isSelected
                                      ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/30 cursor-pointer'
                                      : disabled
                                        ? 'border-slate-100 bg-slate-50/60 opacity-50 cursor-not-allowed'
                                        : 'border-slate-200 bg-white hover:border-emerald-400 cursor-pointer'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <ClubBadge club={club} size="sm" />
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-slate-900 truncate">{club.name}</p>
                                      <p className="text-[10px] text-slate-400 font-stat">
                                        {club.short_name} • Rep {club.reputation}
                                      </p>
                                    </div>
                                  </div>
                                  {isSelected ? (
                                    <span className="font-stat text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-600 text-white shrink-0">
                                      #{rankIndex + 1}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                      เลือก
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs px-4 py-3 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>ย้อนกลับ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3 shadow-xs transition-colors cursor-pointer"
                  >
                    <span>ถัดไป: เลือกตำแหน่ง & ปรับค่าพลัง</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            {/* ==================== STEP 3: POSITION & CUSTOM POINT-BUY STATS ==================== */}
            {step === 3 && (
              <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-6">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    3. เลือกตำแหน่ง และปรับแต่งค่าพลังเอง
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    เลือกตำแหน่งหลัก แล้วแจกแต้มปรับแต่งค่าพลังทั้ง 8 ค่าตามสไตล์การเล่นที่คุณต้องการ (สูงสุด 75/ค่า เพื่อความสมดุลวัย 15 ปี)
                  </p>
                </div>

                {/* Position Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {POSITIONS.map((pos) => {
                    const active = position === pos.id;
                    return (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => handlePositionChange(pos.id)}
                        className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`font-stat font-bold text-xs px-2 py-0.5 rounded-md ${
                              active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {pos.id}
                          </span>
                          {active && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                        </div>
                        <p className="text-xs font-bold text-slate-900">{pos.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{pos.description}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Point-Buy Budget Bar */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      แต้มปรับแต่งค่าพลังคงเหลือ (Point-Buy Budget)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ใช้ไปแล้ว {pointsUsed} / {activePointBuyBudget} แต้ม ({diffConfig.shortLabel}) • ดึงค่าอื่นลดลงเพื่อเอาแต้มไปเพิ่มจุดเด่นได้
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-stat font-extrabold text-lg px-3.5 py-1 rounded-xl border ${
                        pointsRemaining > 0
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-900 text-white border-slate-900'
                      }`}
                    >
                      เหลือ {pointsRemaining} แต้ม
                    </span>
                    <button
                      type="button"
                      onClick={handleRandomizeStats}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 text-xs font-bold text-slate-700 cursor-pointer"
                      title="สุ่มแจกแต้มให้สมดุลตามตำแหน่ง"
                    >
                      <Dices className="w-3.5 h-3.5 text-emerald-600" />
                      <span>สุ่มแต้ม</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetStats}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
                      title="รีเซ็ตค่าพลังพื้นฐาน"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Interactive Stat Sliders + +/- Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STAT_KEYS.map((key) => {
                    const meta = ATTRIBUTE_META[key];
                    const val = attributes[key];
                    const isKeyStat = selectedPos?.keyStats?.includes(key);

                    return (
                      <div
                        key={key}
                        className={`rounded-2xl border p-3.5 space-y-2 ${
                          isKeyStat
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-slate-200/80 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-extrabold text-slate-900">{meta.label}</span>
                              {isKeyStat && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                                  หลัก
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500">{meta.thai}</p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => adjustStat(key, -1)}
                              disabled={val <= POINT_BUY_MIN_STAT}
                              className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5 text-slate-700" />
                            </button>
                            <span className="font-stat font-extrabold text-base w-8 text-center text-slate-900">
                              {val}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustStat(key, 1)}
                              disabled={val >= POINT_BUY_MAX_STAT || pointsRemaining <= 0}
                              className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-emerald-700" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="range"
                          min={POINT_BUY_MIN_STAT}
                          max={POINT_BUY_MAX_STAT}
                          value={val}
                          onChange={(e) => setStatDirect(key, e.target.value)}
                          className="w-full accent-emerald-600 cursor-pointer h-1.5"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs px-4 py-3 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>ย้อนกลับ</span>
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>สร้างตัวละคร & สุ่มภูมิภาคคัดตัว</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* RIGHT LIVE FUT-STYLE PLAYER CARD */}
          <div className="lg:col-span-4">
            <aside className="fut-card rounded-3xl p-5 sm:p-6 sticky top-6 space-y-5 text-white">
              <div className="relative flex items-start justify-between gap-3 pb-4 border-b border-white/15">
                <div className="min-w-0">
                  <p className="text-[10px] font-display font-bold uppercase tracking-widest text-emerald-300">
                    CAREER PLAYER CARD
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-white mt-0.5 truncate">
                    {name.trim() || 'นักเตะใหม่'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {selectedNation.flag} {selectedNation.name} • อายุ 15 ปี • {selectedPos?.id}
                  </p>
                </div>
                <div className="flex flex-col items-center px-3.5 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 shrink-0">
                  <span className="font-display font-extrabold text-3xl text-emerald-300 leading-none">
                    {ovr}
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-amber-300 mt-0.5">
                    OVR
                  </span>
                </div>
              </div>

              {/* Favorite Clubs Preview */}
              <div className="relative">
                <p className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-400" />
                  สโมสรที่ชอบ Top 3
                </p>
                {favoriteClubObjects.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5">
                    ยังไม่ได้เลือก (เลือกได้ในขั้นตอนที่ 2)
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {favoriteClubObjects.map((club, idx) => (
                      <div
                        key={club.id}
                        className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-3 py-2 text-xs"
                      >
                        <span className="font-stat font-bold text-amber-300 w-4">#{idx + 1}</span>
                        <ClubBadge club={club} size="xs" />
                        <span className="font-semibold text-white truncate">{club.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Compact 8-Stat Summary */}
              <div className="relative">
                <p className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                  ค่าพลังตั้งต้น
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {STAT_KEYS.map((key) => (
                    <div
                      key={key}
                      className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5 text-xs"
                    >
                      <span className="text-slate-300 truncate">{ATTRIBUTE_META[key].label}</span>
                      <span className="font-stat font-extrabold text-emerald-300">{attributes[key]}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Random Region Explanation */}
              <div className="relative rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-3.5 text-xs text-emerald-100 space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-emerald-300">
                  <Globe className="w-3.5 h-3.5" />
                  สุ่มภูมิภาค & สโมสรคัดตัวทั่วโลก
                </p>
                <p className="text-[11px] leading-relaxed text-emerald-100/80">
                  เมื่อกดเริ่มเกม ระบบจะสุ่มภูมิภาคจากทั้ง 6 ทวีป พร้อมสโมสรที่เปิดรับคัดตัวให้คุณลงสนามทดสอบฝีเท้าทันที!
                </p>
              </div>
            </aside>
          </div>
        </form>
      </div>
    </div>
  );
}
