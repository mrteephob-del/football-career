import { useState } from 'react';
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Coins,
  Dumbbell,
  HeartPulse,
  Megaphone,
  Plus,
  Sparkles,
  Stethoscope,
  Utensils,
} from 'lucide-react';
import {
  LIFESTYLE_ITEMS,
  getRegionalStaffItemStats,
  getStaffMarketQuality,
} from '../engine/lifestyleEngine';
import { formatCurrency } from '../engine/playerEngine';
import PlayerAvatar from './ui/PlayerAvatar';
import GameIcon3D from './ui/GameIcon3D';
import { playClick } from '../lib/soundEngine';

/**
 * 6 Personal Entourage Seats arranged around the 3D Perspective Conference Table,
 * matching the user's exact boardroom sketch (Top, Left-1, Left-2, Right-1, Right-2, Bottom).
 */
export const STAFF_SEATS = [
  {
    id: 'COACHING',
    seatPos: 'TOP',
    title: 'โค้ชฝึกซ้อม & วิเคราะห์เกม',
    shortTitle: 'ฝึกซ้อม & แท็กติก',
    icon: Dumbbell,
    icon3d: 'training',
    accent: '#8B5CF6',
    itemIds: ['PRO_BOOTS', 'STRENGTH_COACH', 'VIDEO_ANALYST'],
  },
  {
    id: 'NUTRITION',
    seatPos: 'LEFT_TOP',
    title: 'โภชนาการ & การกิน',
    shortTitle: 'โภชนาการ',
    icon: Utensils,
    icon3d: 'lifestyle',
    accent: '#10B981',
    itemIds: ['SUPPLEMENT_PLAN', 'PERSONAL_CHEF'],
  },
  {
    id: 'PHYSIO',
    seatPos: 'LEFT_BOTTOM',
    title: 'กายภาพ & ฟื้นฟูร่างกาย',
    shortTitle: 'กายภาพบำบัด',
    icon: HeartPulse,
    icon3d: 'fire',
    accent: '#0EA5E9',
    itemIds: ['HOME_GYM', 'PRIVATE_PHYSIO'],
  },
  {
    id: 'MEDICAL',
    seatPos: 'RIGHT_TOP',
    title: 'การแพทย์ & สุขภาพ',
    shortTitle: 'แพทย์กีฬา',
    icon: Stethoscope,
    icon3d: 'star',
    accent: '#06B6D4',
    itemIds: ['SPORTS_DOCTOR', 'SLEEP_RECOVERY_LAB'],
  },
  {
    id: 'PSYCHOLOGY',
    seatPos: 'RIGHT_BOTTOM',
    title: 'จิตวิทยาการกีฬา',
    shortTitle: 'จิตวิทยา',
    icon: Brain,
    icon3d: 'profile',
    accent: '#F59E0B',
    itemIds: ['SPORTS_PSYCHOLOGIST'],
  },
  {
    id: 'PR_IMAGE',
    seatPos: 'BOTTOM',
    title: 'ภาพลักษณ์ & PR ส่วนตัว',
    shortTitle: 'ภาพลักษณ์ & PR',
    icon: Megaphone,
    icon3d: 'sponsor',
    accent: '#EC4899',
    itemIds: ['PR_SOCIAL_MANAGER', 'SPORTS_CAR', 'LUXURY_CONDO'],
  },
];

function StaffSeatCard({ seat, ownedItems, onSelect }) {
  const Icon = seat.icon;
  const seatItems = seat.itemIds
    .map((id) => LIFESTYLE_ITEMS.find((i) => i.id === id))
    .filter(Boolean);
  const hiredItems = seatItems.filter((i) => ownedItems.includes(i.id));
  const isFilled = hiredItems.length > 0;
  const isMaxed = hiredItems.length === seatItems.length;
  const latestHired = hiredItems[hiredItems.length - 1];

  return (
    <button
      type="button"
      onClick={() => {
        playClick();
        onSelect(seat);
      }}
      style={
        isFilled
          ? {
              borderColor: `${seat.accent}88`,
              boxShadow: `0 10px 26px rgba(0,0,0,0.45), 0 0 18px ${seat.accent}25`,
            }
          : undefined
      }
      className={`group relative w-full text-left rounded-xl p-3 border-2 transition-all duration-200 cursor-pointer hover:-translate-y-1 ${
        isFilled
          ? 'bg-[#121D30]/95 text-white'
          : 'bg-[#0C1422]/90 border-dashed border-slate-600/80 hover:border-emerald-400/80 text-slate-200'
      }`}
    >
      {/* Top Status Strip */}
      <div className="flex items-center justify-between gap-1.5 mb-2">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/15"
          style={{ background: isFilled ? `${seat.accent}33` : 'rgba(255,255,255,0.06)' }}
        >
          <GameIcon3D name={seat.icon3d} size={20} fallback={Icon} />
        </div>

        <span
          className={`font-stat text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
            isMaxed
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
              : isFilled
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                : 'bg-white/5 text-slate-400 border-white/10'
          }`}
        >
          {hiredItems.length}/{seatItems.length}
        </span>
      </div>

      {/* Role Title */}
      <p className="text-xs font-extrabold text-white leading-tight truncate">{seat.title}</p>

      {/* Hired Name or Empty Prompt */}
      {isFilled ? (
        <p className="text-[10.5px] text-emerald-300 font-semibold truncate mt-1">
          ✓ {latestHired.name}
        </p>
      ) : (
        <p className="text-[10.5px] text-slate-400 group-hover:text-emerald-300 font-semibold mt-1 inline-flex items-center gap-1 transition-colors">
          <Plus className="w-3 h-3" />
          <span>คลิกเลือกจ้างตำแหน่งนี้</span>
        </p>
      )}
    </button>
  );
}

const BOARDROOM_PHOTOS = [
  'https://images.unsplash.com/photo-1794415287131-2b8bbb5e06b5?auto=format&fit=crop&w=1600&q=85',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=85',
];

export default function PersonalStaffRoom({
  player,
  currentClub,
  currentLeague = null,
  currentCountry = null,
  ownedItems = [],
  countryId = 'ENG',
  sym = '£',
  onBuyItem,
}) {
  const [selectedSeatId, setSelectedSeatId] = useState(null);
  const [photoIdx, setPhotoIdx] = useState(0);

  const marketQuality = getStaffMarketQuality(currentLeague, currentCountry);
  const starsText = '★'.repeat(marketQuality.stars) + '☆'.repeat(5 - marketQuality.stars);

  const selectedSeat = STAFF_SEATS.find((s) => s.id === selectedSeatId) || null;
  const filledSeatsCount = STAFF_SEATS.filter((seat) =>
    seat.itemIds.some((id) => ownedItems.includes(id))
  ).length;

  // ==================== VIEW 2: DEDICATED ROLE HIRING SCREEN ====================
  if (selectedSeat) {
    const Icon = selectedSeat.icon;
    const candidates = selectedSeat.itemIds
      .map((id) => LIFESTYLE_ITEMS.find((i) => i.id === id))
      .filter(Boolean);

    return (
      <section className="space-y-4 animate-phase-enter">
        {/* Top Back Bar */}
        <div className="bg-white rounded-xl border border-slate-200/80 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <button
            type="button"
            onClick={() => {
              playClick();
              setSelectedSeatId(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับไปที่โต๊ะทีมงาน</span>
          </button>

          <div className="flex items-center gap-2.5">
            <GameIcon3D name={selectedSeat.icon3d} size={24} fallback={Icon} />
            <div className="text-right">
              <p className="text-sm font-extrabold text-slate-900">{selectedSeat.title}</p>
              <p className="text-[11px] text-slate-500">
                มาตรฐานตลาดทีมงานลีกนี้: <strong className="text-amber-600">{starsText}</strong>{' '}
                {marketQuality.label} (x{marketQuality.qualityMult})
              </p>
            </div>
          </div>
        </div>

        {/* Candidate Hiring Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {candidates.map((item) => {
            const owned = ownedItems.includes(item.id);
            const regional = getRegionalStaffItemStats(item, currentLeague, currentCountry);
            const price = regional.price;
            const canAfford = (player.money || 0) >= price;

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-5 bg-white flex flex-col justify-between gap-4 transition-all ${
                  owned
                    ? 'border-emerald-400 bg-emerald-50/30 ring-1 ring-emerald-400/30'
                    : 'border-slate-200/80 hover:border-emerald-400'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{item.name}</h3>
                    <span className="font-stat font-extrabold text-sm text-slate-900 shrink-0">
                      {formatCurrency(price, sym)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">{item.description}</p>
                  <p className="mt-3 text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                    
                    <span>{regional.effectText}</span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={owned || !canAfford}
                  onClick={() => onBuyItem(item)}
                  className={`w-full py-2.5 px-4 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                    owned
                      ? 'bg-emerald-100 text-emerald-800 cursor-default'
                      : canAfford
                        ? 'bg-slate-900 hover:bg-emerald-600 text-white cursor-pointer shadow-xs'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {owned ? (
                    <>
                      
                      <span>จ้างประจำตำแหน่งแล้ว</span>
                    </>
                  ) : (
                    <>
                      
                      <span>
                        {canAfford
                          ? `เซ็นสัญญาจ้าง (${formatCurrency(price, sym)})`
                          : 'เงินสดไม่พอ'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // ==================== VIEW 1: 3D PERSPECTIVE BOARDROOM TABLE ====================
  const topSeat = STAFF_SEATS.find((s) => s.seatPos === 'TOP');
  const leftTop = STAFF_SEATS.find((s) => s.seatPos === 'LEFT_TOP');
  const leftBottom = STAFF_SEATS.find((s) => s.seatPos === 'LEFT_BOTTOM');
  const rightTop = STAFF_SEATS.find((s) => s.seatPos === 'RIGHT_TOP');
  const rightBottom = STAFF_SEATS.find((s) => s.seatPos === 'RIGHT_BOTTOM');
  const bottomSeat = STAFF_SEATS.find((s) => s.seatPos === 'BOTTOM');

  return (
    <section className="relative rounded-xl overflow-hidden border border-slate-700/80 bg-[#080E18] p-5 sm:p-8 shadow-xl min-h-[540px] flex flex-col justify-center">
      {/* Real Executive Boardroom Conference Table Photograph */}
      {photoIdx < BOARDROOM_PHOTOS.length && (
        <img
          src={BOARDROOM_PHOTOS[photoIdx]}
          alt="Executive Boardroom Conference Table"
          onError={() => setPhotoIdx((i) => i + 1)}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center scale-[1.02] select-none"
        />
      )}

      {/* Cinematic Dark Vignette so the Real Table Shows Clearly & Seat Cards Stay Ultra-Crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 55% 48% at 50% 52%, rgba(7,12,22,0.22) 0%, rgba(7,12,22,0.72) 72%, rgba(5,9,17,0.92) 100%)',
        }}
      />

      {/* Desktop 6-Seat Layout Around the Real Conference Table */}
      <div className="relative z-10 hidden md:flex flex-col items-center justify-between gap-6 py-2">
        {/* TOP SEAT (หัวโต๊ะบน) */}
        <div className="w-60 backdrop-blur-md">
          <StaffSeatCard
            seat={topSeat}
            ownedItems={ownedItems}
            onSelect={(s) => setSelectedSeatId(s.id)}
          />
        </div>

        {/* MIDDLE ROW: 2 LEFT SEATS | OPEN REAL TABLE CENTER | 2 RIGHT SEATS */}
        <div className="w-full max-w-5xl grid grid-cols-12 gap-5 items-center">
          {/* Left 2 Seats */}
          <div className="col-span-3 flex flex-col justify-between gap-10">
            <div className="backdrop-blur-md">
              <StaffSeatCard
                seat={leftTop}
                ownedItems={ownedItems}
                onSelect={(s) => setSelectedSeatId(s.id)}
              />
            </div>
            <div className="backdrop-blur-md">
              <StaffSeatCard
                seat={leftBottom}
                ownedItems={ownedItems}
                onSelect={(s) => setSelectedSeatId(s.id)}
              />
            </div>
          </div>

          {/* Center Floating Command Plaque over the Real Conference Table */}
          <div className="col-span-6 flex flex-col items-center justify-center py-8">
            <div className="rounded-2xl bg-slate-950/65 backdrop-blur-md border border-[#D4AF37]/45 px-6 py-4 flex flex-col items-center text-center shadow-[0_18px_40px_rgba(0,0,0,0.65)]">
              <PlayerAvatar
                avatar={player.avatar}
                seedName={player.name}
                club={currentClub}
                size={64}
                rounded="rounded-full"
                className="ring-2 ring-[#D4AF37]/70 shadow-lg"
              />
              <span className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#E8C568]">
                PERSONAL STAFF ROOM
              </span>
              <p className="font-display font-extrabold text-base text-white mt-0.5">
                โต๊ะประชุมทีมงานส่วนตัว
              </p>
              <span className="mt-1.5 font-stat text-[11px] font-bold px-3 py-0.5 rounded-full bg-black/45 border border-[#D4AF37]/40 text-[#F6E3B4]">
                ประจำการแล้ว {filledSeatsCount} / 6 ตำแหน่ง
              </span>
              <span
                className={`mt-1.5 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${marketQuality.badgeTone}`}
              >
                {starsText} {marketQuality.label} (x{marketQuality.qualityMult})
              </span>
            </div>
          </div>

          {/* Right 2 Seats */}
          <div className="col-span-3 flex flex-col justify-between gap-10">
            <div className="backdrop-blur-md">
              <StaffSeatCard
                seat={rightTop}
                ownedItems={ownedItems}
                onSelect={(s) => setSelectedSeatId(s.id)}
              />
            </div>
            <div className="backdrop-blur-md">
              <StaffSeatCard
                seat={rightBottom}
                ownedItems={ownedItems}
                onSelect={(s) => setSelectedSeatId(s.id)}
              />
            </div>
          </div>
        </div>

        {/* BOTTOM SEAT (ท้ายโต๊ะล่าง) */}
        <div className="w-60 backdrop-blur-md">
          <StaffSeatCard
            seat={bottomSeat}
            ownedItems={ownedItems}
            onSelect={(s) => setSelectedSeatId(s.id)}
          />
        </div>
      </div>

      {/* Mobile Responsive Grid Fallback */}
      <div className="relative z-10 md:hidden space-y-4">
        <div className="rounded-xl bg-[#16120E] border border-[#D4AF37]/40 p-4 flex items-center gap-3">
          <PlayerAvatar
            avatar={player.avatar}
            seedName={player.name}
            club={currentClub}
            size={50}
            rounded="rounded-full"
          />
          <div>
            <p className="text-xs font-extrabold text-[#F6E3B4]">โต๊ะประชุมทีมงานส่วนตัว</p>
            <p className="font-stat text-[11px] text-slate-300 mt-0.5">
              ประจำการแล้ว {filledSeatsCount} / 6 ตำแหน่ง • แตะที่ตำแหน่งเพื่อจ้าง
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {STAFF_SEATS.map((seat) => (
            <StaffSeatCard
              key={seat.id}
              seat={seat}
              ownedItems={ownedItems}
              onSelect={(s) => setSelectedSeatId(s.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
