import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Cloud,
  CloudUpload,
  Crown,
  Flame,
  Globe,
  History,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  UserCircle2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  ATTRIBUTE_META,
  SQUAD_ROLE_LABELS,
  getClubById,
  getNationalityById,
} from '../data/mockDatabase';
import { formatCurrency } from '../engine/playerEngine';
import { formatFollowers, getReputationTier } from '../engine/fameEngine';
import { getDifficultyConfig } from '../engine/difficultyEngine';
import {
  fetchGlobalLeaderboard,
  fetchPlayerSeasonHistory,
  fetchServerEvents,
} from '../lib/supabaseClient';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge, StatBar } from './ui/StatHelpers';

const SORT_TABS = [
  { id: 'ovr', label: 'ค่าพลัง OVR', icon: Crown },
  { id: 'goals', label: 'ดาวซัลโว', icon: Flame },
  { id: 'trophies', label: 'ถ้วยแชมป์ & รางวัล', icon: Trophy },
  { id: 'followers', label: 'ผู้ติดตาม', icon: Users },
  { id: 'net_worth', label: 'ทรัพย์สินสุทธิ', icon: Wallet },
];

const ATTR_ORDER = [
  'pace',
  'physical',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'composure',
  'determination',
];

export default function ServerLeaderboardHub() {
  const {
    authUser,
    cloudSyncStatus,
    setAuthModalOpen,
    syncNow,
    openClubProfile,
  } = useGame();

  const [sortBy, setSortBy] = useState('ovr');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [rows, setRows] = useState([]);
  const [worldEvents, setWorldEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [inspectedPlayer, setInspectedPlayer] = useState(null);
  const [inspectedHistory, setInspectedHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const [lbRes, evRes] = await Promise.all([
      fetchGlobalLeaderboard({ sortBy, difficultyFilter, limit: 100 }),
      fetchServerEvents(12),
    ]);
    if (lbRes.ok) {
      setRows(lbRes.rows || []);
    } else {
      setErrorMsg(lbRes.error || 'ไม่สามารถโหลดตารางอันดับได้');
    }
    if (evRes.ok) {
      setWorldEvents(evRes.rows || []);
    }
    setLoading(false);
  }, [sortBy, difficultyFilter]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    if (!inspectedPlayer?.user_id) {
      setInspectedHistory([]);
      return;
    }
    let active = true;
    setHistoryLoading(true);
    fetchPlayerSeasonHistory(inspectedPlayer.user_id).then((res) => {
      if (active) {
        setInspectedHistory(res.ok ? res.rows || [] : []);
        setHistoryLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [inspectedPlayer?.user_id]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const hay = `${r.player_name} ${r.club_name} ${r.league_name} ${r.position}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rows, searchQuery]);

  const myRankIdx = useMemo(() => {
    if (!authUser) return -1;
    return rows.findIndex((r) => r.user_id === authUser.id);
  }, [rows, authUser]);

  const handleSyncAndRefresh = async () => {
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    await syncNow();
    await loadLeaderboard();
  };

  return (
    <div className="space-y-5">
      {/* Server Hero Header */}
      <section className="pitch-hero rounded-2xl p-5 sm:p-6 text-white border border-emerald-500/25">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-emerald-400/20 text-emerald-200 border border-emerald-400/35">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SHARED WORLD SERVER • GLOBAL LEADERBOARD
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              ทำเนียบนักเตะเซิร์ฟเวอร์กลาง
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              ดูอันดับ สโมสรปัจจุบัน ค่าพลัง และตู้ถ้วยรางวัลของผู้เล่นทุกคนในเซิร์ฟเวอร์แบบเรียลไทม์
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
              <p className="text-[10px] text-slate-300 font-semibold">นักเตะในเซิร์ฟเวอร์</p>
              <p className="font-stat font-extrabold text-lg text-white">{rows.length}</p>
            </div>
            {myRankIdx >= 0 && (
              <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/35 px-3.5 py-2 text-center">
                <p className="text-[10px] text-emerald-200 font-semibold">อันดับของคุณ</p>
                <p className="font-stat font-extrabold text-lg text-emerald-300">#{myRankIdx + 1}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleSyncAndRefresh}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
            >
              {authUser ? (
                <>
                  <CloudUpload className="w-4 h-4" />
                  <span>{cloudSyncStatus === 'syncing' ? 'กำลังซิงก์...' : 'ซิงก์อันดับของฉัน'}</span>
                </>
              ) : (
                <>
                  <Cloud className="w-4 h-4" />
                  <span>ล็อกอินเพื่อขึ้นบอร์ด</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Live Server World Feed (Transfers, Trophies, Ballon d'Or, World Cup) */}
      {worldEvents.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
              ความเคลื่อนไหวล่าสุดในเซิร์ฟเวอร์ (Live World Feed)
            </h3>
            <span className="text-[10px] font-bold text-slate-400">
              {worldEvents.length} เหตุการณ์ล่าสุด
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {worldEvents.slice(0, 6).map((ev) => {
              const nation = getNationalityById(ev.nationality_id);
              const tagMeta =
                ev.event_type === 'AWARD' || ev.event_type === 'TROPHY'
                  ? { label: '🏆 แชมป์/รางวัล', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                  : ev.event_type === 'WORLD_CUP'
                    ? { label: '🌍 บอลโลก', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' }
                    : { label: '✈️ ย้ายทีม', cls: 'bg-sky-50 text-sky-800 border-sky-200' };
              return (
                <div
                  key={ev.id}
                  className="rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2.5 flex items-start gap-2.5 text-xs"
                >
                  <span className="text-base shrink-0 mt-0.5">{nation.flag}</span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${tagMeta.cls}`}>
                        {tagMeta.label}
                      </span>
                      <span className="font-extrabold text-slate-900 truncate">{ev.player_name}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{ev.headline}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Controls: Sort Tabs + Difficulty Filter + Search */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {SORT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = sortBy === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSortBy(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={loadLeaderboard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-emerald-400 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>รีเฟรช</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อนักเตะ, สโมสร, หรือลีก..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'ALL', label: 'ทุกโหมด' },
              { id: 'REALISTIC', label: 'สมจริง' },
              { id: 'HARDCORE', label: 'ฮาร์ดคอร์' },
              { id: 'CASUAL', label: 'ชิล' },
            ].map((df) => (
              <button
                key={df.id}
                type="button"
                onClick={() => setDifficultyFilter(df.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  difficultyFilter === df.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Leaderboard Table */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {errorMsg ? (
          <div className="p-8 text-center text-xs font-bold text-rose-600">{errorMsg}</div>
        ) : loading ? (
          <div className="p-10 text-center text-xs font-bold text-slate-400">
            กำลังโหลดข้อมูลจากเซิร์ฟเวอร์กลาง...
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Globe className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-extrabold text-slate-700">ยังไม่มีนักเตะในอันดับนี้</p>
            <p className="text-xs text-slate-500">
              ล็อกอินด้วย Google เพื่อเป็นคนแรกที่บันทึกชื่อขึ้นทำเนียบเซิร์ฟเวอร์กลาง!
            </p>
            {!authUser && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                <Cloud className="w-4 h-4" />
                <span>เข้าสู่ระบบ / สมัครสมาชิก</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-100">
                  <th className="py-3 px-4 w-12 text-center">#</th>
                  <th className="py-3 px-3">นักเตะ</th>
                  <th className="py-3 px-3">สโมสรปัจจุบัน</th>
                  <th className="py-3 px-2 text-center">OVR</th>
                  <th className="py-3 px-2 text-center">ประตู / แอสฯ</th>
                  <th className="py-3 px-2 text-center">ถ้วย & รางวัล</th>
                  <th className="py-3 px-3 text-right">ผู้ติดตาม</th>
                  <th className="py-3 px-3 text-right hidden md:table-cell">ทรัพย์สิน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRows.map((row, idx) => {
                  const rank = idx + 1;
                  const isMe = authUser && row.user_id === authUser.id;
                  const nation = getNationalityById(row.nationality_id);
                  const clubObj = row.club_id ? getClubById(row.club_id) : null;
                  const diff = getDifficultyConfig(row.difficulty);

                  return (
                    <tr
                      key={row.user_id}
                      onClick={() => setInspectedPlayer(row)}
                      className={`transition-colors cursor-pointer ${
                        isMe ? 'bg-emerald-50/75 font-semibold' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 px-3 text-center font-stat font-extrabold">
                        {rank === 1 ? (
                          <span className="text-base">🥇</span>
                        ) : rank === 2 ? (
                          <span className="text-base">🥈</span>
                        ) : rank === 3 ? (
                          <span className="text-base">🥉</span>
                        ) : (
                          <span className="text-slate-500">{rank}</span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-lg shrink-0" title={nation.name}>
                            {nation.flag}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900 truncate max-w-[140px] sm:max-w-[200px]">
                                {row.player_name}
                              </span>
                              {isMe && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white shrink-0">
                                  คุณ
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                              <span className="font-stat font-bold text-slate-700">{row.position}</span>
                              <span>• อายุ {row.age}</span>
                              <span>• S{row.season}</span>
                              <span className={`px-1.5 py-0 rounded border text-[9px] font-bold ${diff.badgeClass}`}>
                                {diff.shortLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2 min-w-0">
                          {clubObj && <ClubBadge club={clubObj} size="xs" />}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate max-w-[140px] sm:max-w-[190px]">
                              {row.club_name}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate max-w-[140px] sm:max-w-[190px]">
                              {row.league_name || SQUAD_ROLE_LABELS[row.squad_role]}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-2 text-center">
                        <OvrBadge ovr={row.ovr} size="sm" />
                      </td>

                      <td className="py-3 px-2 text-center font-stat">
                        <span className="font-extrabold text-emerald-700">{row.career_goals}</span>
                        <span className="text-slate-400"> / </span>
                        <span className="font-bold text-slate-700">{row.career_assists}</span>
                      </td>

                      <td className="py-3 px-2 text-center">
                        <div className="inline-flex items-center gap-1 font-stat font-extrabold">
                          <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                            🏆 {row.total_trophies}
                          </span>
                          {row.ballon_dor_count > 0 && (
                            <span
                              className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px]"
                              title={`Ballon d'Or x${row.ballon_dor_count}`}
                            >
                              ⚽x{row.ballon_dor_count}
                            </span>
                          )}
                          {row.world_cup_wins > 0 && (
                            <span
                              className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]"
                              title={`แชมป์ฟุตบอลโลก x${row.world_cup_wins}`}
                            >
                              🌍x{row.world_cup_wins}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-stat font-bold text-violet-700">
                        {formatFollowers(row.followers)}
                      </td>

                      <td className="py-3 px-3 text-right font-stat font-bold text-slate-800 hidden md:table-cell">
                        {formatCurrency(row.net_worth, row.currency_symbol || '£')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ==================== LIVE PLAYER CAREER INSPECTOR MODAL ==================== */}
      {inspectedPlayer && (() => {
        const p = inspectedPlayer;
        const nation = getNationalityById(p.nationality_id);
        const clubObj = p.club_id ? getClubById(p.club_id) : null;
        const diff = getDifficultyConfig(p.difficulty);
        const repTier = getReputationTier(p.reputation ?? 12);
        const clubTrophies = Array.isArray(p.trophies?.clubTrophies) ? p.trophies.clubTrophies : [];
        const indivAwards = Array.isArray(p.trophies?.individualAwards) ? p.trophies.individualAwards : [];
        const intlTrophies = Array.isArray(p.trophies?.internationalTrophies) ? p.trophies.internationalTrophies : [];

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
            onClick={() => setInspectedPlayer(null)}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-modal-pop"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Dark Broadcast Player Header */}
              <div className="pitch-hero px-5 py-5 text-white border-b border-white/10 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-2xl bg-white/10 border border-emerald-400/40 flex flex-col items-center justify-center shrink-0">
                      <span className="font-display font-extrabold text-3xl text-emerald-300 leading-none">
                        {p.ovr}
                      </span>
                      <span className="font-stat text-[10px] font-extrabold text-amber-300 mt-0.5">
                        {p.position}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-base">{nation.flag}</span>
                        <span className="text-[11px] font-bold text-slate-300">
                          {nation.name} • อายุ {p.age} ปี • ฤดูกาลที่ {p.season}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${diff.badgeClass}`}>
                          {diff.shortLabel}
                        </span>
                      </div>
                      <h3 className="font-display font-extrabold text-2xl text-white truncate leading-tight">
                        {p.player_name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        {clubObj ? (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedPlayer(null);
                              openClubProfile(clubObj.id);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:underline cursor-pointer"
                          >
                            <ClubBadge club={clubObj} size="xs" />
                            <span>{p.club_name}</span>
                            {p.league_name && <span className="text-slate-400">• {p.league_name}</span>}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300">{p.club_name}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setInspectedPlayer(null)}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Key Career Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                    <p className="text-[10px] font-bold text-slate-400">ลงสนาม / ประตู / แอสฯ</p>
                    <p className="font-stat font-extrabold text-sm text-slate-900 mt-1">
                      {p.career_matches} / <span className="text-emerald-700">{p.career_goals}</span> / {p.career_assists}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                    <p className="text-[10px] font-bold text-slate-400">ทีมชาติ (นัด/ประตู)</p>
                    <p className="font-stat font-extrabold text-sm text-slate-900 mt-1">
                      {p.international?.caps || 0} นัด / {p.international?.goals || 0} ประตู
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                    <p className="text-[10px] font-bold text-slate-400">ผู้ติดตาม & ชื่อเสียง</p>
                    <p className="font-stat font-extrabold text-sm text-violet-700 mt-1">
                      {formatFollowers(p.followers)} • {repTier.label}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                    <p className="text-[10px] font-bold text-slate-400">ทรัพย์สินสุทธิ</p>
                    <p className="font-stat font-extrabold text-sm text-emerald-700 mt-1">
                      {formatCurrency(p.net_worth, p.currency_symbol || '£')}
                    </p>
                  </div>
                </div>

                {/* 8 Attributes */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <UserCircle2 className="w-4 h-4 text-emerald-600" />
                    ค่าพลังนักเตะ (Attributes)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 bg-slate-50 rounded-xl border border-slate-200/70 p-4">
                    {ATTR_ORDER.map((key) => (
                      <StatBar
                        key={key}
                        label={ATTRIBUTE_META[key]?.label || key}
                        thaiLabel={ATTRIBUTE_META[key]?.thai}
                        value={Number(p.attributes?.[key]) || 50}
                      />
                    ))}
                  </div>
                </div>

                {/* Transfermarkt-Style Season-by-Season Career History */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-sky-600" />
                    ประวัติเส้นทางอาชีพรายฤดูกาล (Career History)
                  </h4>

                  {historyLoading ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-center text-xs text-slate-400">
                      กำลังโหลดประวัติรายฤดูกาล...
                    </div>
                  ) : inspectedHistory.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-center text-xs text-slate-400">
                      ยังไม่มีประวัติบันทึกย้อนหลัง — ระบบจะบันทึกอัตโนมัติเมื่อซิงก์หรือจบฤดูกาล
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-100">
                            <th className="py-2 px-3">ฤดูกาล</th>
                            <th className="py-2 px-2">สโมสร</th>
                            <th className="py-2 px-2 text-center">OVR</th>
                            <th className="py-2 px-2 text-center">นัด</th>
                            <th className="py-2 px-2 text-center">ประตู</th>
                            <th className="py-2 px-2 text-center">แอสฯ</th>
                            <th className="py-2 px-3 text-center">เรตติ้ง</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inspectedHistory.map((h) => (
                            <tr key={h.id} className="hover:bg-slate-50/70">
                              <td className="py-2 px-3 font-stat font-bold text-slate-700 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  {h.season_label || `S${h.season}`}
                                </span>
                              </td>
                              <td className="py-2 px-2">
                                <p className="font-bold text-slate-900 truncate max-w-[150px]">
                                  {h.club_name}
                                </p>
                                {h.trophies_won?.length > 0 && (
                                  <p className="text-[10px] font-bold text-amber-700 truncate max-w-[150px]">
                                    🏆 {h.trophies_won.join(', ')}
                                  </p>
                                )}
                              </td>
                              <td className="py-2 px-2 text-center font-stat font-extrabold text-emerald-700">
                                {h.ovr}
                              </td>
                              <td className="py-2 px-2 text-center font-stat text-slate-600">
                                {h.matches}
                              </td>
                              <td className="py-2 px-2 text-center font-stat font-bold text-slate-900">
                                {h.goals}
                              </td>
                              <td className="py-2 px-2 text-center font-stat text-slate-600">
                                {h.assists}
                              </td>
                              <td className="py-2 px-3 text-center font-stat font-bold text-emerald-700">
                                {Number(h.avg_rating) > 0 ? Number(h.avg_rating).toFixed(2) : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Trophy Cabinet & Awards */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    ตู้ถ้วยแชมป์ & รางวัลเกียรติยศ ({p.total_trophies} รายการ)
                  </h4>

                  {p.total_trophies === 0 ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-center text-xs text-slate-400">
                      ยังไม่มีถ้วยแชมป์หรือรางวัลส่วนตัวในอาชีพนี้
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {[...intlTrophies, ...indivAwards, ...clubTrophies].map((item, idx) => (
                        <div
                          key={`${item.id || 'T'}_${idx}`}
                          className="rounded-xl bg-amber-50/60 border border-amber-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Award className="w-4 h-4 text-amber-600 shrink-0" />
                            <span className="font-extrabold text-slate-900 truncate">
                              {item.name || item.title}
                            </span>
                          </div>
                          <span className="font-stat text-[11px] font-bold text-amber-800 shrink-0">
                            {item.seasonLabel || (item.season ? `ฤดูกาล ${item.season}` : '')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
