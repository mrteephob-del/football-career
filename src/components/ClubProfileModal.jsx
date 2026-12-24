import { useMemo } from 'react';
import {
  Building2,
  Compass,
  Dumbbell,
  Globe,
  Heart,
  Layers,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  EXTRA_NAME_POOLS,
  NAME_POOLS_BY_COUNTRY,
  getClubById,
  getCountryById,
  getLeagueById,
} from '../data/mockDatabase';
import { calculateOVR, formatCurrency } from '../engine/playerEngine';
import { TACTIC_PROFILES } from '../engine/matchEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge } from './ui/StatHelpers';

function seededHash(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

const SQUAD_SLOTS = [
  { pos: 'GK', role: 'ผู้รักษาประตู' },
  { pos: 'CB', role: 'กองหลังตัวกลาง' },
  { pos: 'CB', role: 'กองหลังตัวกลาง' },
  { pos: 'CM', role: 'กองกลางตัวรับ' },
  { pos: 'CM', role: 'กองกลางตัวคุมเกม' },
  { pos: 'LW', role: 'ปีกซ้าย' },
  { pos: 'RW', role: 'ปีกขวา' },
  { pos: 'ST', role: 'กองหน้าตัวเป้า' },
];

function generateDeterministicSquad(club, countryId, isYouth, userPlayer, isUserClub) {
  const pool =
    NAME_POOLS_BY_COUNTRY[countryId] ||
    EXTRA_NAME_POOLS[countryId] ||
    NAME_POOLS_BY_COUNTRY.ENG;
  const firsts = pool.first || ['Alex', 'Lucas', 'Marco', 'David', 'Daniel', 'Liam', 'Mateo', 'Leo'];
  const lasts = pool.last || ['Silva', 'Santos', 'Miller', 'Rossi', 'Garcia', 'Smith', 'Costa', 'Weber'];
  const rosterNames = Array.isArray(club.roster_names) ? club.roster_names : [];

  const baseOvr = isYouth
    ? Math.max(46, Math.round(35 + (club.reputation || 68) * 0.27))
    : Math.max(58, Math.round(44 + (club.reputation || 72) * 0.42));

  const userSlotIdx = isUserClub
    ? Math.max(0, SQUAD_SLOTS.findIndex((s) => s.pos === userPlayer?.position))
    : -1;

  return SQUAD_SLOTS.map((slot, idx) => {
    if (isUserClub && idx === userSlotIdx && userPlayer) {
      return {
        id: 'USER_PLAYER',
        name: userPlayer.name,
        position: userPlayer.position,
        age: userPlayer.age,
        ovr: calculateOVR(userPlayer.attributes, userPlayer.position),
        isUser: true,
      };
    }

    const seed = seededHash(`${club.id}_${idx}`);
    const customName = rosterNames[idx];
    const name =
      customName || `${firsts[seed % firsts.length]} ${lasts[(seed >> 3) % lasts.length]}`;
    const age = isYouth ? 16 + (seed % 3) : 19 + (seed % 13);
    const ovrVariance = (seed % 7) - 3;
    const ovr = Math.max(44, Math.min(93, baseOvr + ovrVariance));

    return {
      id: `${club.id}_P_${idx}`,
      name,
      position: slot.pos,
      age,
      ovr,
      isUser: false,
    };
  }).sort((a, b) => b.ovr - a.ovr);
}

function getReputationRankLabel(rep = 65) {
  if (rep >= 86) return 'ยักษ์ใหญ่ระดับโลก';
  if (rep >= 78) return 'ทีมลุ้นแชมป์ / บอลทวีป';
  if (rep >= 68) return 'ทีมแกร่งประจำลีก';
  if (rep >= 58) return 'ทีมระดับกลาง / พัฒนาดาวรุ่ง';
  return 'สโมสรท้องถิ่น';
}

export default function ClubProfileModal() {
  const { state, inspectedClubId, openClubProfile, closeClubProfile } = useGame();
  const { player, leagueTable, clubLeagueOverrides } = state;

  const club = useMemo(
    () => (inspectedClubId ? getClubById(inspectedClubId, clubLeagueOverrides) : null),
    [inspectedClubId, clubLeagueOverrides]
  );

  const league = useMemo(
    () => (club?.league_id ? getLeagueById(club.league_id) : null),
    [club?.league_id]
  );

  const country = useMemo(
    () => (league?.country_id ? getCountryById(league.country_id) : getCountryById('ENG')),
    [league?.country_id]
  );

  const parentClub = useMemo(
    () => (club?.parent_club_id ? getClubById(club.parent_club_id, clubLeagueOverrides) : null),
    [club?.parent_club_id, clubLeagueOverrides]
  );

  const squad = useMemo(() => {
    if (!club) return [];
    const isYouth = league?.type === 'YOUTH';
    const isUserClub = player?.club_id === club.id;
    return generateDeterministicSquad(club, country?.id || 'ENG', isYouth, player, isUserClub);
  }, [club, league?.type, country?.id, player]);

  if (!inspectedClubId || !club) return null;

  const isUserClub = player?.club_id === club.id;
  const favIdx = Array.isArray(player?.favorite_clubs)
    ? player.favorite_clubs.indexOf(club.id)
    : -1;
  const tableIdx = leagueTable.findIndex((r) => r.club_id === club.id);
  const tableRow = tableIdx >= 0 ? leagueTable[tableIdx] : null;
  const tacticProfile = TACTIC_PROFILES[club.tactic_style] || TACTIC_PROFILES.POSSESSION;
  const sym = country?.currency_symbol || '£';
  const parentLeague = league?.parent_league_id ? getLeagueById(league.parent_league_id) : null;
  const childLeague = league?.child_league_id ? getLeagueById(league.child_league_id) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
      onClick={closeClubProfile}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Club Stadium Banner Header */}
        <div
          className="relative p-6 text-white overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${club.primary_color || '#06251C'} 0%, #07131E 85%)`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/15 pointer-events-none" />
          <button
            type="button"
            onClick={closeClubProfile}
            className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-black/30 hover:bg-black/50 text-white border border-white/15 cursor-pointer"
            aria-label="ปิดหน้าโปรไฟล์ทีม"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 pr-10">
            <ClubBadge club={club} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                <span className="text-[10px] font-stat font-extrabold px-2 py-0.5 rounded-md bg-white/15 border border-white/20 text-white">
                  {club.short_name}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/25 border border-emerald-400/35 text-emerald-200">
                  {league?.type === 'YOUTH' ? 'YOUTH ACADEMY' : `DIVISION ${league?.tier || 1}`}
                </span>
                {isUserClub && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-400/25 border border-amber-300/40 text-amber-200">
                    ⭐ สโมสรปัจจุบันของคุณ
                  </span>
                )}
                {favIdx !== -1 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/30 border border-rose-400/40 text-rose-100 inline-flex items-center gap-1">
                    <Heart className="w-3 h-3 fill-current" />
                    สโมสรในฝัน #{favIdx + 1}
                  </span>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight truncate">
                {club.name}
              </h2>
              <p className="text-xs text-slate-200 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  {country?.flag || '🌍'} {country?.name} ({country?.confederation_id})
                </span>
                <span>•</span>
                <span>{league?.name || 'ไม่ระบุลีก'}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* 4 Key Club Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
              <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                ชื่อเสียงสโมสร
              </p>
              <p className="font-stat font-extrabold text-2xl text-slate-900 mt-1">
                {club.reputation}
                <span className="text-xs font-normal text-slate-400">/99</span>
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                {getReputationRankLabel(club.reputation)}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
              <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Dumbbell className="w-3.5 h-3.5 text-emerald-600" />
                ศูนย์ฝึกเยาวชน
              </p>
              <p className="font-stat font-extrabold text-2xl text-emerald-700 mt-1">
                {club.youth_rating}
                <span className="text-xs font-normal text-slate-400">/99</span>
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                โบนัสซ้อม ×{club.facilities_bonus || 1.1}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
              <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-sky-600" />
                ค่าเหนื่อยเฉลี่ย
              </p>
              <p className="font-stat font-extrabold text-lg text-slate-900 mt-1 truncate">
                {formatCurrency(club.weekly_allowance || 1500, sym)}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                ต่อสัปดาห์ • ภาษี {Math.round((country?.tax_rate ?? 0.25) * 100)}%
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
              <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-violet-600" />
                สไตล์การเล่น
              </p>
              <p className="text-xs font-extrabold text-slate-900 mt-1.5 leading-snug">
                {club.tactic_label || tacticProfile.label}
              </p>
              <p className="text-[10px] font-stat text-slate-400 mt-0.5">{club.tactic_style}</p>
            </div>
          </div>

          {/* Current Season Table Standing (if club is in player's active league) */}
          {tableRow && (
            <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white font-stat font-extrabold text-lg flex items-center justify-center shrink-0">
                  #{tableIdx + 1}
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                    ผลงานฤดูกาลปัจจุบันใน {league?.name}
                  </p>
                  <p className="font-stat text-xs text-slate-600 mt-0.5">
                    แข่ง {tableRow.played} • ชนะ {tableRow.won} • เสมอ {tableRow.drawn} • แพ้ {tableRow.lost} • ประตู {tableRow.gf}:{tableRow.ga} ({tableRow.gd > 0 ? `+${tableRow.gd}` : tableRow.gd}) •{' '}
                    <strong className="text-emerald-700">{tableRow.points} แต้ม</strong>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {(tableRow.form || []).slice(-5).map((r, i) => (
                  <span
                    key={i}
                    className={`w-6 h-6 rounded-md font-stat text-[11px] font-bold inline-flex items-center justify-center ${
                      r === 'W'
                        ? 'bg-emerald-600 text-white'
                        : r === 'D'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-rose-500 text-white'
                    }`}
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Description + Pyramid Pathway */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                ข้อมูลสโมสร & โครงสร้างลีก
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {club.description || `${club.name} ลงแข่งขันใน${league?.name || 'ลีกอาชีพ'} ด้วยสไตล์${club.tactic_label}`}
              </p>

              <div className="space-y-2 pt-2 border-t border-slate-200/70 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> ภูมิภาค
                  </span>
                  <span className="font-bold text-slate-900">{country?.confederation_id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" /> ระดับดิวิชัน
                  </span>
                  <span className="font-bold text-slate-900">
                    {league?.type === 'YOUTH' ? 'ลีกเยาวชน' : `Division ${league?.tier || 1}`}
                  </span>
                </div>
                {parentLeague && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">เลื่อนชั้นสู่</span>
                    <span className="font-bold text-emerald-700 truncate max-w-[150px]">
                      {parentLeague.name}
                    </span>
                  </div>
                )}
                {childLeague && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">ตกชั้นลงสู่</span>
                    <span className="font-bold text-rose-600 truncate max-w-[150px]">
                      {childLeague.name}
                    </span>
                  </div>
                )}
              </div>

              {parentClub && (
                <button
                  type="button"
                  onClick={() => openClubProfile(parentClub.id)}
                  className="w-full mt-2 flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <ClubBadge club={parentClub} size="xs" />
                    <span className="truncate">ดูทีมชุดใหญ่: {parentClub.name}</span>
                  </span>
                  <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                </button>
              )}
            </div>

            {/* Key Squad Players Roster */}
            <div className="md:col-span-7 rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  ขุมกำลังหลักของทีม ({squad.length} นักเตะเด่น)
                </h3>
                <span className="text-[10px] text-slate-400 font-stat">
                  AVG OVR{' '}
                  {squad.length
                    ? Math.round(squad.reduce((s, p) => s + p.ovr, 0) / squad.length)
                    : '-'}
                </span>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {squad.map((member) => (
                  <div
                    key={member.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs border ${
                      member.isUser
                        ? 'bg-emerald-50 border-emerald-400 font-bold'
                        : 'bg-white border-slate-200/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-900 text-white w-8 text-center shrink-0">
                        {member.position}
                      </span>
                      <span className="font-bold text-slate-900 truncate">
                        {member.name}
                        {member.isUser && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                            คุณ
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-stat text-[11px] text-slate-400">{member.age} ปี</span>
                      <OvrBadge ovr={member.ovr} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
