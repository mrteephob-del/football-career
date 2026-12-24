import { CheckCircle2, Coins, Lock } from 'lucide-react';
import {
  SHOPPING_CATALOG,
  SHOPPING_CATEGORIES,
  getScaledShopPrice,
  getShoppingItemLimitStatus,
} from '../engine/lifestyleEngine';
import { formatCurrency } from '../engine/playerEngine';
import { useGame } from '../context/GameContext';

const CATEGORY_STAGE_STYLE = {
  FOOD: 'from-amber-950 via-slate-900 to-slate-950 border-amber-500/20',
  SPORT: 'from-emerald-950 via-slate-900 to-slate-950 border-emerald-500/20',
  FASHION: 'from-violet-950 via-slate-900 to-slate-950 border-violet-500/20',
  GADGET: 'from-sky-950 via-slate-900 to-slate-950 border-sky-500/20',
  HOME: 'from-teal-950 via-slate-900 to-slate-950 border-teal-500/20',
  VEHICLE: 'from-slate-800 via-slate-900 to-slate-950 border-slate-500/25',
  LUXURY: 'from-amber-900/90 via-slate-900 to-slate-950 border-amber-400/30',
};

function buildImpactChips(item) {
  const chips = [];
  if (item.fatigueDelta) {
    chips.push({ label: `ความล้า ${item.fatigueDelta > 0 ? '+' : ''}${item.fatigueDelta}`, tone: 'emerald' });
  }
  if (item.fitnessDelta) {
    chips.push({ label: `ความฟิต +${item.fitnessDelta}`, tone: 'emerald' });
  }
  if (item.moraleDelta) {
    chips.push({ label: `กำลังใจ +${item.moraleDelta}`, tone: 'sky' });
  }
  if (item.chemistryDelta) {
    chips.push({ label: `เคมีทีม +${item.chemistryDelta}`, tone: 'sky' });
  }
  if (item.followersDelta) {
    chips.push({ label: `ผู้ติดตาม +${item.followersDelta.toLocaleString()}`, tone: 'violet' });
  }
  if (item.reputationDelta) {
    chips.push({ label: `ชื่อเสียง +${item.reputationDelta}`, tone: 'amber' });
  }
  if (item.hypeDelta) {
    chips.push({ label: `Hype +${item.hypeDelta}`, tone: 'amber' });
  }
  if (item.fatigueBonus) {
    chips.push({ label: `ฟื้นล้า ${item.fatigueBonus}/wk`, tone: 'emerald' });
  }
  if (item.trainingXpBonus) {
    chips.push({ label: `XP +${Math.round(item.trainingXpBonus * 100)}%`, tone: 'emerald' });
  }
  if (item.injuryReduction) {
    chips.push({ label: `ลดเจ็บ -${Math.round(item.injuryReduction * 100)}%`, tone: 'sky' });
  }
  if (!item.consumable && item.resaleRate > 0) {
    chips.push({ label: `ทรัพย์สิน ${Math.round(item.resaleRate * 100)}%`, tone: 'slate' });
  }
  return chips;
}

export default function ShoppingMall({ onNotice }) {
  const { state, currentCountry, currencySymbol, buyShoppingItem } = useGame();
  const { player, season = 1, week = 1 } = state;

  if (!player) return null;

  const countryId = currentCountry?.id || 'ENG';
  const sym = currencySymbol || '£';

  const handleBuy = (item) => {
    const res = buyShoppingItem(item.id);
    if (res?.ok) {
      onNotice?.({
        type: 'success',
        text: `ซื้อ "${item.name}" สำเร็จ! (${item.effectText})`,
      });
    } else {
      onNotice?.({ type: 'error', text: res?.reason || 'ไม่สามารถซื้อรายการนี้ได้' });
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {SHOPPING_CATALOG.map((item) => {
        const price = getScaledShopPrice(item.priceThb, countryId);
        const limitStatus = getShoppingItemLimitStatus(player, item, season, week);
        const canAfford = (player.money || 0) >= price;
        const canBuy = limitStatus.allowed && canAfford;
        const catMeta = SHOPPING_CATEGORIES.find((c) => c.id === item.category);
        const stageCls = CATEGORY_STAGE_STYLE[item.category] || CATEGORY_STAGE_STYLE.FOOD;
        const chips = buildImpactChips(item);

        return (
          <div
            key={item.id}
            className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all group ${
              limitStatus.owned
                ? 'border-emerald-500/70 ring-1 ring-emerald-500/20'
                : 'border-slate-200/80 hover:border-emerald-400'
            }`}
          >
            <div>
              {/* Large Dark Showcase Stage */}
              <div
                className={`relative h-36 bg-gradient-to-br ${stageCls} border-b flex items-center justify-center overflow-hidden`}
              >
                <span className="text-6xl group-hover:scale-110 transition-transform duration-300 drop-shadow-md select-none">
                  {item.icon}
                </span>

                {/* Category Badge Top-Left */}
                <span className="absolute top-3 left-3 text-[10px] font-extrabold px-2.5 py-1 rounded bg-white/10 text-slate-200 border border-white/15 backdrop-blur-xs">
                  {catMeta?.label || 'ทั่วไป'}
                </span>

                {/* Quota / Ownership / Age Gate Badge Top-Right */}
                <span
                  className={`absolute top-3 right-3 text-[10px] font-extrabold px-2.5 py-1 rounded ${
                    limitStatus.owned
                      ? 'bg-emerald-500 text-slate-950'
                      : limitStatus.lockedByAge || limitStatus.quotaReached
                        ? 'bg-rose-500/25 text-rose-200 border border-rose-400/35'
                        : item.consumable
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                          : 'bg-amber-400/20 text-amber-200 border border-amber-400/35'
                  }`}
                >
                  {limitStatus.limitLabel}
                </span>

                {/* Price Tag Bottom-Right */}
                <span className="absolute bottom-3 right-3 font-stat font-extrabold text-base px-3 py-1 rounded-lg bg-slate-950/85 text-white border border-white/15">
                  {formatCurrency(price, sym)}
                </span>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-3">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                    {item.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Semantic Impact Chips */}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {chips.map((chip) => {
                    const cls =
                      chip.tone === 'emerald'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : chip.tone === 'sky'
                          ? 'bg-sky-50 border-sky-200 text-sky-800'
                          : chip.tone === 'violet'
                            ? 'bg-violet-50 border-violet-200 text-violet-800'
                            : chip.tone === 'amber'
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-slate-50 border-slate-200 text-slate-700';
                    return (
                      <span
                        key={chip.label}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${cls}`}
                      >
                        {chip.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="px-5 pb-5">
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => handleBuy(item)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all ${
                  limitStatus.owned
                    ? 'bg-emerald-100 text-emerald-800 cursor-default'
                    : canBuy
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {limitStatus.owned ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>เป็นเจ้าของแล้ว</span>
                  </>
                ) : limitStatus.lockedByAge ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>{limitStatus.reason}</span>
                  </>
                ) : limitStatus.quotaReached ? (
                  <span>{limitStatus.reason}</span>
                ) : canAfford ? (
                  <>
                    <Coins className="w-4 h-4" />
                    <span>
                      {item.consumable
                        ? `ซื้อใช้เลย (${formatCurrency(price, sym)})`
                        : `ซื้อเก็บเข้าคลัง (${formatCurrency(price, sym)})`}
                    </span>
                  </>
                ) : (
                  <span>เงินสดไม่พอ ({formatCurrency(price, sym)})</span>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
