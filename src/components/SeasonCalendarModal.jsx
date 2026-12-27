import { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { buildSeasonCalendar } from '../engine/seasonCalendarEngine';
import { FIFA_WORLD_CUP_LOGO_URL } from '../data/packs/clubLogos';
import { ClubBadge } from './ui/StatHelpers';
import GameIcon3D from './ui/GameIcon3D';

const WEEKDAYS_TH = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

const CATEGORY_CHIP_STYLES = {
  LEAGUE: {
    chip: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  CONTINENTAL_CUP: {
    chip: 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  INTERNATIONAL: {
    chip: 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100',
    dot: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  WORLD_CUP: {
    chip: 'bg-amber-400 text-slate-950 border-amber-500 hover:bg-amber-300',
    dot: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  AWARDS: {
    chip: 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100',
    dot: 'bg-amber-400',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  MILESTONE: {
    chip: 'bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100',
    dot: 'bg-violet-500',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
  },
};

function buildMonthGridCells(year, month) {
  const firstDayOfWeek = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = [];

  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ year, month, day: d, iso });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export default function SeasonCalendarModal({ open, onClose }) {
  const {
    state,
    gameDate,
    currentClub,
    currentLeague,
    totalSeasonWeeks,
    startContinentalCupMatch,
    openClubProfile,
  } = useGame();

  const calendar = useMemo(
    () =>
      buildSeasonCalendar({
        state,
        currentClub,
        currentLeague,
        totalSeasonWeeks,
      }),
    [state, currentClub, currentLeague, totalSeasonWeeks]
  );

  const currentMonthKey = `${gameDate.year}-${String(gameDate.month).padStart(2, '0')}`;

  const [activeMonthIdx, setActiveMonthIdx] = useState(0);
  const [selectedIso, setSelectedIso] = useState(gameDate.iso);

  // Sync to current in-game month & date whenever modal opens
  useEffect(() => {
    if (!open || calendar.months.length === 0) return;
    const foundIdx = calendar.months.findIndex((m) => m.key === currentMonthKey);
    setActiveMonthIdx(foundIdx >= 0 ? foundIdx : 0);

    // Select today if it has an event, otherwise select the nearest upcoming event in this month (or today)
    const todayHasEvent = calendar.events.some((e) => e.iso === gameDate.iso);
    if (todayHasEvent) {
      setSelectedIso(gameDate.iso);
    } else {
      const nextInMonth = calendar.events.find(
        (e) =>
          e.year === gameDate.year &&
          e.month === gameDate.month &&
          e.status !== 'PAST' &&
          e.status !== 'ELIMINATED'
      );
      setSelectedIso(nextInMonth?.iso || gameDate.iso);
    }
  }, [open, currentMonthKey, gameDate.iso, gameDate.year, gameDate.month, calendar.months, calendar.events]);

  const eventsByIso = useMemo(() => {
    const map = new Map();
    for (const ev of calendar.events) {
      if (!map.has(ev.iso)) map.set(ev.iso, []);
      map.get(ev.iso).push(ev);
    }
    return map;
  }, [calendar.events]);

  const eventsCountByMonth = useMemo(() => {
    const map = new Map();
    for (const ev of calendar.events) {
      const mk = `${ev.year}-${String(ev.month).padStart(2, '0')}`;
      if (!map.has(mk)) map.set(mk, { total: 0, special: false });
      const entry = map.get(mk);
      entry.total += 1;
      if (['CONTINENTAL_CUP', 'INTERNATIONAL', 'WORLD_CUP', 'AWARDS'].includes(ev.category)) {
        entry.special = true;
      }
    }
    return map;
  }, [calendar.events]);

  if (!open || !state.player || calendar.months.length === 0) return null;

  const activeMonth = calendar.months[activeMonthIdx] || calendar.months[0];
  const gridCells = buildMonthGridCells(activeMonth.year, activeMonth.month);
  const selectedEvents = eventsByIso.get(selectedIso) || [];
  const { nextWorldCup, summary } = calendar;

  const jumpToEvent = (ev) => {
    if (!ev) return;
    const mk = `${ev.year}-${String(ev.month).padStart(2, '0')}`;
    const idx = calendar.months.findIndex((m) => m.key === mk);
    if (idx >= 0) setActiveMonthIdx(idx);
    setSelectedIso(ev.iso);
  };

  const jumpToToday = () => {
    const idx = calendar.months.findIndex((m) => m.key === currentMonthKey);
    if (idx >= 0) setActiveMonthIdx(idx);
    setSelectedIso(gameDate.iso);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 w-full max-w-6xl max-h-[92vh] shadow-2xl overflow-hidden flex flex-col animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP DARK HEADER BAR */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white px-4 sm:px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <GameIcon3D name="calendar" size={22} fallback={Calendar} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white">
                    ปฏิทินฤดูกาล {calendar.seasonLabel}
                  </h2>
                  <button
                    type="button"
                    onClick={jumpToToday}
                    className="font-stat text-[10.5px] font-extrabold px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-400/30 transition-colors cursor-pointer"
                    title="กลับไปเดือนปัจจุบัน"
                  >
                    วันนี้: {gameDate.fullFormatted} (W{state.week}/{totalSeasonWeeks})
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {nextWorldCup && (
                <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/30">
                  <span className="w-5 h-5 rounded bg-white/95 p-0.5 flex items-center justify-center shrink-0">
                    <img
                      src={FIFA_WORLD_CUP_LOGO_URL}
                      alt="FIFA World Cup"
                      className="w-full h-full object-contain"
                    />
                  </span>
                  <span className="text-[11px] font-bold text-amber-200">
                    WC {nextWorldCup.year}:{' '}
                    {nextWorldCup.isThisSeason ? 'มิ.ย. นี้!' : `อีก ${nextWorldCup.seasonsAway} ฤดูกาล`}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
                title="ปิดปฏิทิน"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Month Selector Strip (July -> May/June) */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {calendar.months.map((m, idx) => {
              const active = idx === activeMonthIdx;
              const isCurrent = m.key === currentMonthKey;
              const meta = eventsCountByMonth.get(m.key);
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setActiveMonthIdx(idx)}
                  className={`relative px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                    active
                      ? 'bg-emerald-500 text-white border-emerald-400 shadow-xs'
                      : isCurrent
                        ? 'bg-white/15 text-emerald-200 border-emerald-400/40 hover:bg-white/20'
                        : 'bg-white/[0.06] text-slate-300 border-white/10 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <span>{m.shortLabel}</span>
                  {meta?.special && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* MAIN 2-COLUMN WORKSPACE: REAL CALENDAR GRID + DETAIL INSPECTOR */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 bg-[#F8F7F3]">
          {/* LEFT 8 COLS: REAL 7-COLUMN MONTHLY CALENDAR TABLE */}
          <div className="lg:col-span-8 p-3.5 sm:p-4 flex flex-col">
            {/* Month Nav Bar + Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeMonthIdx <= 0}
                  onClick={() => setActiveMonthIdx((i) => Math.max(0, i - 1))}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h3 className="font-display font-extrabold text-base sm:text-lg text-slate-900 min-w-[155px] text-center">
                  {activeMonth.label}
                </h3>
                <button
                  type="button"
                  disabled={activeMonthIdx >= calendar.months.length - 1}
                  onClick={() =>
                    setActiveMonthIdx((i) => Math.min(calendar.months.length - 1, i + 1))
                  }
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Color Legend */}
              <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] font-bold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  ลีก
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  ถ้วยทวีป
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  ฟีฟ่าเดย์
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  รางวัล/บอลโลก
                </span>
              </div>
            </div>

            {/* 7-Column Calendar Grid */}
            <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs flex-1 flex flex-col">
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 bg-slate-900 text-white text-center text-[11px] font-extrabold uppercase tracking-wider">
                {WEEKDAYS_TH.map((wd, idx) => (
                  <div
                    key={wd}
                    className={`py-2 border-r border-white/10 last:border-r-0 ${
                      idx === 0 || idx === 6 ? 'text-amber-300' : 'text-slate-200'
                    }`}
                  >
                    {wd}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div className="grid grid-cols-7 flex-1 auto-rows-fr">
                {gridCells.map((cell, idx) => {
                  if (!cell) {
                    return (
                      <div
                        key={`EMPTY_${idx}`}
                        className="min-h-[78px] sm:min-h-[86px] bg-slate-50/70 border-r border-b border-slate-100 last:border-r-0"
                      />
                    );
                  }

                  const dayEvents = eventsByIso.get(cell.iso) || [];
                  const isToday = cell.iso === gameDate.iso;
                  const isSelected = cell.iso === selectedIso;
                  const hasEvents = dayEvents.length > 0;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedIso(cell.iso)}
                      className={`min-h-[78px] sm:min-h-[86px] p-1.5 border-r border-b border-slate-100 text-left flex flex-col justify-between transition-all cursor-pointer relative ${
                        isSelected
                          ? 'bg-emerald-50/80 ring-2 ring-inset ring-emerald-500 z-10'
                          : isToday
                            ? 'bg-amber-50/50 hover:bg-amber-50'
                            : hasEvents
                              ? 'bg-white hover:bg-slate-50'
                              : 'bg-white hover:bg-slate-50/70'
                      }`}
                    >
                      {/* Top row: Day number + Today pill */}
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span
                          className={`font-stat text-xs font-extrabold w-6 h-6 rounded-full flex items-center justify-center ${
                            isToday
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : isSelected
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-700'
                          }`}
                        >
                          {cell.day}
                        </span>
                        {isToday && (
                          <span className="hidden sm:inline text-[9px] font-extrabold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                            วันนี้
                          </span>
                        )}
                      </div>

                      {/* Event Chips Inside Cell */}
                      <div className="space-y-1 w-full mt-1">
                        {dayEvents.slice(0, 2).map((ev) => {
                          const st = CATEGORY_CHIP_STYLES[ev.category] || CATEGORY_CHIP_STYLES.LEAGUE;
                          const dimmed = ev.status === 'PAST' || ev.status === 'ELIMINATED';
                          return (
                            <div
                              key={ev.id}
                              className={`w-full rounded-md border px-1 py-0.5 text-[9.5px] font-extrabold truncate flex items-center gap-1 ${st.chip} ${
                                dimmed ? 'opacity-55' : ''
                              }`}
                            >
                              {ev.club?.logo_url ? (
                                <img
                                  src={ev.club.logo_url}
                                  alt=""
                                  className="w-3 h-3 object-contain shrink-0"
                                />
                              ) : ev.logoUrl ? (
                                <img
                                  src={ev.logoUrl}
                                  alt=""
                                  className="w-3 h-3 object-contain shrink-0"
                                />
                              ) : (
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.dot}`} />
                              )}
                              <span className="truncate">{ev.shortChip}</span>
                            </div>
                          );
                        })}
                        {dayEvents.length > 2 && (
                          <span className="block text-[9px] font-bold text-slate-400 pl-1">
                            +{dayEvents.length - 2} เพิ่มเติม
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT 4 COLS: CLICKABLE DAY / EVENT DETAIL INSPECTOR */}
          <aside className="lg:col-span-4 p-3.5 sm:p-4 lg:border-l border-slate-200/80 bg-white flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    รายละเอียดวันที่เลือก
                  </p>
                  <p className="font-display font-extrabold text-sm text-slate-900 mt-0.5">
                    {selectedEvents[0]?.fullDate || selectedIso}
                  </p>
                </div>
                <span className="font-stat text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {selectedEvents.length} กิจกรรม
                </span>
              </div>

              {selectedEvents.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 text-center space-y-2.5">
                  <p className="text-xs font-extrabold text-slate-700">
                    ไม่มีโปรแกรมการแข่งขันในวันนี้
                  </p>
                  <p className="text-[11px] text-slate-500">
                    กดที่ช่องวันที่มีแถบสีบนปฏิทิน หรือกดปุ่มด้านล่างเพื่อข้ามไปดูโปรแกรมสำคัญถัดไป
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedEvents.map((ev) => {
                    const st = CATEGORY_CHIP_STYLES[ev.category] || CATEGORY_CHIP_STYLES.LEAGUE;
                    return (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                      >
                        {/* Category & Status */}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${st.badge}`}
                          >
                            {ev.categoryLabel}
                          </span>
                          <span className="font-stat text-[10.5px] font-bold text-slate-500">
                            {ev.status === 'TODAY'
                              ? 'สัปดาห์นี้'
                              : ev.status === 'READY'
                                ? 'พร้อมลงสนาม!'
                                : ev.status === 'PAST'
                                  ? 'ผ่านไปแล้ว'
                                  : ev.status === 'ELIMINATED'
                                    ? 'ตกรอบแล้ว'
                                    : `อีก ${ev.weeksUntil} สัปดาห์`}
                          </span>
                        </div>

                        {/* Matchup / Event Hero */}
                        {ev.club ? (
                          <div className="rounded-xl bg-white border border-slate-200/80 p-3 flex items-center justify-between gap-2">
                            <div className="flex flex-col items-center text-center flex-1 min-w-0">
                              <ClubBadge club={ev.myClub || currentClub} size="sm" />
                              <span className="text-[11px] font-extrabold text-slate-900 truncate w-full mt-1">
                                {(ev.myClub || currentClub)?.short_name}
                              </span>
                            </div>
                            <span className="font-stat text-xs font-extrabold text-emerald-600 px-1">
                              VS
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                openClubProfile(ev.club.id);
                              }}
                              className="flex flex-col items-center text-center flex-1 min-w-0 hover:opacity-80 cursor-pointer"
                              title={`ดูโปรไฟล์ ${ev.club.name}`}
                            >
                              <ClubBadge club={ev.club} size="sm" />
                              <span className="text-[11px] font-extrabold text-slate-900 truncate w-full mt-1">
                                {ev.club.short_name}
                              </span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            {ev.logoUrl ? (
                              <span className="w-11 h-11 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                                <img
                                  src={ev.logoUrl}
                                  alt={ev.categoryLabel}
                                  className="w-full h-full object-contain"
                                />
                              </span>
                            ) : (
                              <span className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                                <GameIcon3D
                                  name={ev.category === 'AWARDS' ? 'trophy' : 'handshake'}
                                  size={26}
                                />
                              </span>
                            )}
                            <div className="min-w-0">
                              <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                                {ev.title}
                              </h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">{ev.subtitle}</p>
                            </div>
                          </div>
                        )}

                        {ev.club && (
                          <div>
                            <h4 className="text-sm font-extrabold text-slate-900">{ev.title}</h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">{ev.subtitle}</p>
                          </div>
                        )}

                        {/* Structured Detail Rows */}
                        {Array.isArray(ev.details) && ev.details.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                            {ev.details.map((row) => (
                              <div
                                key={row.label}
                                className="flex items-start justify-between gap-2 text-[11px]"
                              >
                                <span className="text-slate-500 shrink-0">{row.label}</span>
                                <span className="font-bold text-slate-800 text-right">
                                  {row.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {ev.actionType === 'PLAY_CUP' && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                startContinentalCupMatch();
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>ลงสนามศึกถ้วยทวีป</span>
                            </button>
                          )}
                          {ev.club && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                openClubProfile(ev.club.id);
                              }}
                              className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold cursor-pointer"
                            >
                              ดูข้อมูลสโมสร {ev.club.short_name}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Quick Jump Shortcuts */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                ทางลัดข้ามไปวันสำคัญ
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {summary?.nextLeagueMatch && (
                  <button
                    type="button"
                    onClick={() => jumpToEvent(summary.nextLeagueMatch)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/80 text-xs transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="font-extrabold text-emerald-900 truncate">
                      นัดลีกถัดไป: {summary.nextLeagueMatch.shortChip}
                    </span>
                    <span className="font-stat text-[10.5px] font-bold text-emerald-700 shrink-0">
                      {summary.nextLeagueMatch.dayLabel}
                    </span>
                  </button>
                )}
                {summary?.nextSpecialEvent && (
                  <button
                    type="button"
                    onClick={() => jumpToEvent(summary.nextSpecialEvent)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200 text-xs transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="font-extrabold text-amber-950 truncate">
                      อีเวนต์ใหญ่: {summary.nextSpecialEvent.shortChip}
                    </span>
                    <span className="font-stat text-[10.5px] font-bold text-amber-800 shrink-0">
                      {summary.nextSpecialEvent.dayLabel}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
