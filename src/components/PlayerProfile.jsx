import {
  Award,
  Briefcase,
  FileSignature,
  Flame,
  Globe,
  Heart,
  History,
  Medal,
  Newspaper,
  PiggyBank,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import {
  ATTRIBUTE_META,
  POSITIONS,
  PREFERRED_FEET,
  SQUAD_ROLE_LABELS,
  getClubById,
  getNationalityById,
} from '../data/mockDatabase';
import { calculateMarketValue, calculateOVR, formatCurrency } from '../engine/playerEngine';
import { SQUAD_STATUS_META, createInitialContract } from '../engine/contractEngine';
import { getAgentById } from '../engine/transferEngine';
import { ensureTrophies } from '../engine/awardsEngine';
import { ensureInternationalState } from '../engine/worldCupEngine';
import { calculateNetWorth } from '../engine/lifestyleEngine';
import { formatFollowerDelta, formatFollowers, getReputationTier } from '../engine/fameEngine';
import { useGame } from '../context/GameContext';
import { ClubBadge, OvrBadge, StatBar } from './ui/StatHelpers';

export default function PlayerProfile() {
  const { state, gameDate, currentClub, currentCountry, currencySymbol, setActiveTab } = useGame();
  const { player, season } = state;

  if (!player) return null;

  const ovr = calculateOVR(player.attributes, player.position);
  const marketValue = calculateMarketValue(player);
  const posMeta = POSITIONS.find((p) => p.id === player.position);
  const footMeta = PREFERRED_FEET.find((f) => f.id === player.preferred_foot);
  const nation = getNationalityById(player.nationality_id);
  const sym = currencySymbol || currentCountry?.currency_symbol || '£';
  const activeContract =
    player.contract || (currentClub ? createInitialContract(currentClub, player.squad_role) : null);
  const contractStatusMeta = SQUAD_STATUS_META[activeContract?.squad_status] || SQUAD_STATUS_META.YOUTH;
  const agent = getAgentById(player.agent_id);
  const mediaHype = player.media_hype ?? 15;
  const reputation = player.reputation ?? 12;
  const repTier = getReputationTier(reputation);
  const followers = player.followers ?? 250;
  const socialFeed = Array.isArray(player.social_feed) ? player.social_feed : [];
  const teamChemistry = player.team_chemistry ?? 65;
  const yellowCards = player.season_stats?.yellow_cards ?? 0;
  const recentHeadlines = Array.isArray(player.recent_headlines) ? player.recent_headlines : [];

  const favoriteClubObjs = (player.favorite_clubs || [])
    .map((id) => getClubById(id))
    .filter(Boolean);
  const trophies = ensureTrophies(player);
  const totalTrophies =
    trophies.club.length + trophies.individual.length + trophies.international.length;
  const intl = ensureInternationalState(player);
  const netWorth = calculateNetWorth(player, currentCountry?.id || 'ENG');

  return (
    <div className="space-y-6">
      {/* Player Identity Header */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 text-white flex flex-col items-center justify-center shrink-0">
              <span className="font-stat font-extrabold text-xl leading-none">{player.position}</span>
              <span className="text-[10px] text-emerald-400 font-semibold mt-1">{player.age} ปี</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-extrabold text-slate-900">{player.name}</h2>
                <OvrBadge ovr={ovr} size="md" />
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {posMeta?.name} ({posMeta?.english}) • {SQUAD_ROLE_LABELS[player.squad_role]}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <span>{nation.flag}</span>
                  <span>สัญชาติ{nation.name} ({nation.confederation})</span>
                </span>
                <span>•</span>
                <span>เท้าถนัด: {footMeta?.label.split(' ')[0]}</span>
                <span>•</span>
                <span>ทีมชาติ: {intl.caps} นัด / {intl.goals} ประตู</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center justify-end gap-1">
                <TrendingUp className="w-3 h-3" />
                มูลค่าตลาด
              </p>
              <p className="font-stat font-extrabold text-lg text-emerald-900 mt-0.5">
                {formatCurrency(marketValue, sym)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('LIFESTYLE')}
              className="rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 px-4 py-3 text-right transition-colors cursor-pointer"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-end gap-1">
                <PiggyBank className="w-3 h-3 text-emerald-600" />
                ทรัพย์สินสุทธิ
              </p>
              <p className="font-stat font-extrabold text-lg text-slate-900 mt-0.5">
                {formatCurrency(netWorth.totalNetWorth, sym)}
              </p>
            </button>
          </div>
        </div>

        {/* Favorite Clubs Top 3 Strip */}
        {favoriteClubObjs.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5 mr-1">
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              สโมสรในฝัน Top 3:
            </span>
            {favoriteClubObjs.map((club, idx) => (
              <span
                key={club.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs font-bold text-slate-800"
              >
                <span className="font-stat text-emerald-700">#{idx + 1}</span>
                <ClubBadge club={club} size="xs" />
                <span>{club.name}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* TROPHY CABINET: CLUB, INDIVIDUAL & INTERNATIONAL AWARDS */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h3 className="text-base font-extrabold text-slate-900">
              ตู้เกียรติยศ (Trophy Cabinet — รางวัลสโมสร, รางวัลส่วนตัว & ทีมชาติ)
            </h3>
          </div>
          <span className="font-stat text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            รวม {totalTrophies} รางวัล
          </span>
        </div>

        {totalTrophies === 0 ? (
          <p className="text-xs text-slate-500 bg-slate-50 rounded-2xl p-4">
            ยังไม่มีถ้วยรางวัลหรือรางวัลส่วนตัว — จบฤดูกาลเพื่อลุ้นแชมป์ลีก, ฟุตบอลถ้วย, ดาวซัลโว, นักเตะยอดเยี่ยม และฟุตบอลโลก!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Club Awards */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                รางวัลสโมสร ({trophies.club.length})
              </p>
              {trophies.club.length === 0 ? (
                <p className="text-[11px] text-slate-400">ยังไม่มีรางวัลสโมสร</p>
              ) : (
                trophies.club.map((t) => (
                  <div key={t.id} className="rounded-xl bg-white border border-slate-200/70 p-2.5 text-xs">
                    <p className="font-bold text-slate-900">{t.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {t.clubName} • {t.seasonTag || t.year}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Individual Awards */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Medal className="w-4 h-4 text-emerald-600" />
                รางวัลส่วนตัว ({trophies.individual.length})
              </p>
              {trophies.individual.length === 0 ? (
                <p className="text-[11px] text-slate-400">ยังไม่มีรางวัลส่วนตัว</p>
              ) : (
                trophies.individual.map((t) => (
                  <div key={t.id} className="rounded-xl bg-white border border-slate-200/70 p-2.5 text-xs">
                    <p className="font-bold text-slate-900">{t.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {t.clubName} • {t.seasonTag || t.year}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* International / World Cup Awards */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-sky-600" />
                ทีมชาติ & ฟุตบอลโลก ({trophies.international.length})
              </p>
              {trophies.international.length === 0 ? (
                <p className="text-[11px] text-slate-400">ยังไม่มีรางวัลทีมชาติ</p>
              ) : (
                trophies.international.map((t) => (
                  <div key={t.id} className="rounded-xl bg-white border border-amber-200 p-2.5 text-xs">
                    <p className="font-bold text-slate-900">{t.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {t.clubName} • {t.year}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* Reputation, Social Followers, Chemistry & Contract Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              ชื่อเสียง (Reputation)
            </span>
            <span className="font-stat font-extrabold text-slate-900">{reputation}/100</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all"
              style={{ width: `${Math.min(100, Math.max(2, reputation))}%` }}
            />
          </div>
          <p className="text-[11px] font-bold text-amber-700 mt-1.5">
            {repTier.label} ({repTier.english})
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-violet-600" />
              ผู้ติดตาม (Followers)
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700">
              Hype {mediaHype}
            </span>
          </div>
          <p className="font-stat font-extrabold text-2xl text-slate-900 mt-1">
            {formatFollowers(followers)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {followers.toLocaleString('en-US')} บัญชีทั่วโลก
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-emerald-600" />
              เคมีทีม & วินัย
            </span>
            <span className="font-stat font-extrabold text-slate-900">{teamChemistry}/100</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${Math.min(100, Math.max(0, teamChemistry))}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            {(player.suspended_weeks || 0) > 0 ? (
              <span className="font-bold text-rose-600">ติดโทษแบน {player.suspended_weeks} นัด</span>
            ) : (
              `ใบเหลืองสะสม ${yellowCards} ใบ (ครบ 5 ใบแบน 1 นัด)`
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('MARKET')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-400 p-4 shadow-2xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <FileSignature className="w-4 h-4 text-emerald-600" />
              สัญญา & เอเย่นต์
            </span>
            <span className="font-stat text-[11px] font-bold text-emerald-700">
              {activeContract ? `${activeContract.years_left} ปี` : 'ฟรีเอเย่นต์'}
            </span>
          </div>
          <p className="font-stat font-extrabold text-sm text-slate-900 mt-1.5 truncate">
            {activeContract
              ? `${formatCurrency(activeContract.gross_wage, sym)}/wk • ${contractStatusMeta.label}`
              : 'ยังไม่มีสัญญา'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1 truncate">
            <Briefcase className="w-3 h-3 shrink-0" />
            <span className="truncate">{agent.name}</span>
          </p>
        </button>
      </section>

      {/* Attributes & Career Totals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-slate-900">ค่าพลังนักเตะ (Core Attributes 1-99)</h3>
            </div>
            <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
              ไฮไลต์ = ค่าพลังหลักตามตำแหน่ง
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
            {Object.entries(ATTRIBUTE_META).map(([key, meta]) => (
              <StatBar
                key={key}
                label={meta.label}
                thaiLabel={meta.thai}
                value={player.attributes[key]}
                highlight={posMeta?.keyStats.includes(key)}
              />
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                สถิติฤดูกาลปัจจุบัน ({gameDate.seasonLabel})
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] text-slate-400 font-semibold">ลงสนาม</p>
                <p className="font-stat font-extrabold text-xl text-slate-900">{player.season_stats.matches}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] text-slate-400 font-semibold">เรตติ้งเฉลี่ย</p>
                <p className="font-stat font-extrabold text-xl text-emerald-700">
                  {player.season_stats.avg_rating ? player.season_stats.avg_rating.toFixed(2) : '-'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] text-slate-400 font-semibold">ประตู</p>
                <p className="font-stat font-extrabold text-xl text-slate-900">{player.season_stats.goals}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] text-slate-400 font-semibold">แอสซิสต์</p>
                <p className="font-stat font-extrabold text-xl text-slate-900">{player.season_stats.assists}</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              สถิติรวมตลอดอาชีพ (Career Totals)
            </p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-900 text-white p-2.5">
                <p className="text-[10px] text-slate-400">นัดรวม</p>
                <p className="font-stat font-bold text-lg">{player.career_stats.matches}</p>
              </div>
              <div className="rounded-xl bg-slate-900 text-white p-2.5">
                <p className="text-[10px] text-slate-400">ประตูรวม</p>
                <p className="font-stat font-bold text-lg text-emerald-400">{player.career_stats.goals}</p>
              </div>
              <div className="rounded-xl bg-slate-900 text-white p-2.5">
                <p className="text-[10px] text-slate-400">แอสซิสต์รวม</p>
                <p className="font-stat font-bold text-lg text-sky-400">{player.career_stats.assists}</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Social Media Follower Reactions & Media Headlines */}
      {(socialFeed.length > 0 || recentHeadlines.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-violet-600" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  กระแสผู้ติดตามล่าสุด (Social Pulse)
                </h3>
              </div>
              <span className="font-stat text-xs font-bold text-violet-700">
                {formatFollowers(followers)}
              </span>
            </div>
            {socialFeed.length === 0 ? (
              <p className="text-xs text-slate-400">ยังไม่มีความเคลื่อนไหวในโซเชียล</p>
            ) : (
              <div className="space-y-2">
                {socialFeed.slice(0, 6).map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">{ev.note}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{ev.date}</p>
                    </div>
                    <span
                      className={`font-stat text-xs font-extrabold shrink-0 px-2 py-0.5 rounded-md ${
                        ev.followersDelta >= 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {formatFollowerDelta(ev.followersDelta)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center gap-2 mb-3">
              <Newspaper className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-slate-900">พาดหัวข่าวล่าสุด</h3>
            </div>
            {recentHeadlines.length === 0 ? (
              <p className="text-xs text-slate-400">ยังไม่มีข่าวสัมภาษณ์หลังเกม</p>
            ) : (
              <div className="space-y-2">
                {recentHeadlines.slice(0, 6).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs flex items-center justify-between gap-3"
                  >
                    <span className="font-semibold text-slate-800">
                      {typeof item === 'string' ? item : item.headline}
                    </span>
                    {typeof item !== 'string' && item.week && (
                      <span className="font-stat text-[10px] font-bold text-slate-400 shrink-0">
                        S{item.season} W{item.week}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Career History Table */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-extrabold text-slate-900">ประวัติการค้าแข้งรายฤดูกาล</h3>
        </div>

        {player.history.length === 0 ? (
          <p className="text-xs text-slate-400">
            ยังไม่มีประวัติฤดูกาลที่ผ่านมา — จบฤดูกาลแรก (สัปดาห์ที่ 30) เพื่อบันทึกประวัติอาชีพของคุณ
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-100">
                  <th className="py-2.5 px-3">ฤดูกาล</th>
                  <th className="py-2.5 px-3">อายุ</th>
                  <th className="py-2.5 px-3">สโมสร</th>
                  <th className="py-2.5 px-3">ระดับชุด</th>
                  <th className="py-2.5 px-3 text-center">OVR</th>
                  <th className="py-2.5 px-3 text-center">อันดับทีม</th>
                  <th className="py-2.5 px-3 text-center">นัด</th>
                  <th className="py-2.5 px-3 text-center">ประตู</th>
                  <th className="py-2.5 px-3 text-center">แอสซิสต์</th>
                  <th className="py-2.5 px-3 text-center">เรตติ้ง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {player.history.map((h) => (
                  <tr key={h.season}>
                    <td className="py-2.5 px-3 font-stat font-bold">{h.seasonLabel || `S${h.season}`}</td>
                    <td className="py-2.5 px-3 font-stat">{h.age}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{h.club_name}</td>
                    <td className="py-2.5 px-3">{h.squad_role}</td>
                    <td className="py-2.5 px-3 text-center font-stat font-bold">{h.ovr}</td>
                    <td className="py-2.5 px-3 text-center font-stat">#{h.team_rank}</td>
                    <td className="py-2.5 px-3 text-center font-stat">{h.matches}</td>
                    <td className="py-2.5 px-3 text-center font-stat font-bold text-emerald-700">{h.goals}</td>
                    <td className="py-2.5 px-3 text-center font-stat">{h.assists}</td>
                    <td className="py-2.5 px-3 text-center font-stat font-bold">
                      {h.avg_rating ? h.avg_rating.toFixed(2) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
