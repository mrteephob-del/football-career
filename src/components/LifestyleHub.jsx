import { useState, useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BedDouble,
  Briefcase,
  CheckCircle2,
  Coins,
  Eye,
  Home,
  Lock,
  Maximize2,
  Megaphone,
  Moon,
  PiggyBank,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  HOUSING_CATALOG,
  INVESTMENT_MIN_AGE,
  INVESTMENT_PRODUCTS,
  LIFESTYLE_ITEMS,
  calculateNetWorth,
  ensureLifestyleState,
  getHouseById,
  getLifestyleBonuses,
  getScaledPrice,
  getScaledUpkeep,
} from '../engine/lifestyleEngine';
import HouseModelVisual from './HouseModelVisual';
import ShoppingMall from './ShoppingMall';
import {
  BRAND_TIERS,
  ENDORSEMENT_MIN_AGE,
  MAX_ACTIVE_BRAND_DEALS,
  ensureEndorsementState,
  getCommercialTier,
} from '../engine/sponsorshipEngine';
import { formatFollowers, formatFollowerDelta } from '../engine/fameEngine';
import { formatCurrency } from '../engine/playerEngine';
import { useGame } from '../context/GameContext';

export default function LifestyleHub() {
  const {
    state,
    currentCountry,
    currencySymbol,
    selectOrBuyHouse,
    buyShoppingItem,
    buyLifestyleItem,
    investMoney,
    withdrawInvestment,
    acceptBrandOffer,
    declineBrandOffer,
    refreshBrandOffers,
  } = useGame();
  const { player } = state;

  const [subTab, setSubTab] = useState('LIFESTYLE'); // 'LIFESTYLE' | 'MALL' | 'INVEST' | 'SPONSOR' | 'SHOP'
  const [shopCategory, setShopCategory] = useState('ALL');
  const [notice, setNotice] = useState(null);
  const [houseTimeMode, setHouseTimeMode] = useState('night'); // 'day' | 'night'
  const [previewHouseId, setPreviewHouseId] = useState(null);

  const countryId = currentCountry?.id || 'ENG';
  const ls = useMemo(() => ensureLifestyleState(player), [player]);
  const currentHouse = useMemo(() => getHouseById(ls.currentHouseId), [ls.currentHouseId]);
  const previewHouse = useMemo(
    () => (previewHouseId ? getHouseById(previewHouseId) : null),
    [previewHouseId]
  );
  const endorsements = useMemo(() => ensureEndorsementState(player), [player]);
  const bonuses = useMemo(() => getLifestyleBonuses(player), [player]);
  const netWorth = useMemo(() => calculateNetWorth(player, countryId), [player, countryId]);

  if (!player) return null;

  const sym = currencySymbol || '£';
  const cashflow = ls.lastWeeklyCashflow || {};
  const isAdult = (player.age || 16) >= ENDORSEMENT_MIN_AGE;
  const commercialTier = getCommercialTier(player.followers || 250);
  const weeklyEndorsementIncome = endorsements.activeDeals.reduce(
    (sum, d) => sum + (d.weeklyFee || 0),
    0
  );

  const handleSelectOrBuyHouse = (house) => {
    const res = selectOrBuyHouse(house.id);
    if (res?.ok) {
      setNotice({
        type: 'success',
        text:
          res.action === 'BOUGHT'
            ? `ซื้อ "${house.name}" สำเร็จ (-${formatCurrency(res.price, sym)}) และย้ายเข้าอยู่เรียบร้อย!`
            : `ย้ายเข้าพักอาศัยที่ "${house.name}" เรียบร้อยแล้ว`,
      });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'ไม่สามารถดำเนินการได้' });
    }
  };

  const handleAcceptBrand = (offer) => {
    const res = acceptBrandOffer(offer.id);
    if (res?.ok) {
      setNotice({
        type: 'success',
        text:
          offer.dealType === 'AMBASSADOR'
            ? `เซ็นสัญญาพรีเซ็นเตอร์ "${offer.brandName}" สำเร็จ! รับค่าเซ็น ${formatCurrency(offer.signingFee, sym)} + ${formatCurrency(offer.weeklyFee, sym)}/สัปดาห์`
            : `ถ่ายโฆษณา "${offer.brandName}" สำเร็จ! รับค่าตัว ${formatCurrency(offer.signingFee, sym)} และผู้ติดตาม ${formatFollowerDelta(offer.followerBoost)}`,
      });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'ไม่สามารถรับงานโฆษณานี้ได้' });
    }
  };

  const handleRefreshBrands = () => {
    const res = refreshBrandOffers();
    if (res?.ok) {
      setNotice({
        type: 'success',
        text: `เอเย่นต์ติดต่อแบรนด์สำเร็จ! พบข้อเสนอโฆษณาใหม่ ${res.count} รายการ`,
      });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'ไม่สามารถค้นหาดีลใหม่ได้ในขณะนี้' });
    }
  };

  const handleBuyShopItem = (item) => {
    const res = buyShoppingItem(item.id);
    if (res?.ok) {
      setNotice({
        type: 'success',
        text: `ซื้อ "${item.name}" สำเร็จ! (${item.effectText})`,
      });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'ไม่สามารถซื้อสินค้านี้ได้' });
    }
  };

  const handleBuyItem = (item) => {
    const res = buyLifestyleItem(item.id);
    if (res?.ok) {
      setNotice({ type: 'success', text: `ซื้อ "${item.name}" สำเร็จ! (${item.effectText})` });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'ไม่สามารถซื้อรายการนี้ได้' });
    }
  };

  const handleInvest = (product, multiplier = 1) => {
    const unit = getScaledPrice(product.minUnitThb, countryId) * multiplier;
    const res = investMoney(product.id, unit);
    if (res?.ok) {
      setNotice({
        type: 'success',
        text: `ลงทุนใน ${product.shortName} จำนวน ${formatCurrency(unit, sym)} เรียบร้อยแล้ว`,
      });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'เงินสดไม่เพียงพอสำหรับการลงทุน' });
    }
  };

  const handleWithdraw = (product, ratio) => {
    const res = withdrawInvestment(product.id, ratio);
    if (res?.ok) {
      setNotice({
        type: 'success',
        text: `ถอนเงินจาก ${product.shortName} กลับเข้ากระเป๋า +${formatCurrency(res.amount, sym)}`,
      });
    } else {
      setNotice({ type: 'error', text: res?.reason || 'ไม่สามารถถอนเงินได้' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Wealth Summary Hero */}
      <section className="rounded-3xl bg-slate-900 text-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <PiggyBank className="w-3.5 h-3.5" />
              ชีวิตประจำวัน & พอร์ตการลงทุน (Life & Wealth)
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
              มูลค่าสุทธิ {formatCurrency(netWorth.totalNetWorth, sym)}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              บริหารค่าครองชีพ อัปเกรดทีมดูแลส่วนตัว และสร้าง Passive Income จากการลงทุนทุกสัปดาห์
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/10 px-3.5 py-2.5">
              <p className="text-[10px] text-slate-300 font-semibold">เงินสดพร้อมใช้</p>
              <p className="font-stat font-extrabold text-sm sm:text-base text-white mt-0.5">
                {formatCurrency(netWorth.cash, sym)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 px-3.5 py-2.5">
              <p className="text-[10px] text-emerald-200 font-semibold">พอร์ตลงทุน</p>
              <p className="font-stat font-extrabold text-sm sm:text-base text-emerald-300 mt-0.5">
                {formatCurrency(netWorth.portfolioValue, sym)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 px-3.5 py-2.5">
              <p className="text-[10px] text-amber-200 font-semibold">ทรัพย์สินสะสม</p>
              <p className="font-stat font-extrabold text-sm sm:text-base text-amber-300 mt-0.5">
                {formatCurrency(netWorth.assetsValue, sym)}
              </p>
            </div>
          </div>
        </div>

        {/* Active Lifestyle Passive Bonuses Strip */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-slate-400 font-semibold">โบนัสจากไลฟ์สไตล์ปัจจุบัน:</span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 font-bold">
            XP ซ้อม +{Math.round(bonuses.trainingXpBonus * 100)}%
          </span>
          <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-200 font-bold">
            ฟื้นความล้า {bonuses.fatigueBonus}/สัปดาห์
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-200 font-bold">
            ลดเสี่ยงบาดเจ็บ -{Math.round(bonuses.injuryReduction * 100)}%
          </span>
          {cashflow.passiveIncome > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-violet-500/25 text-violet-200 font-bold">
              ปันผลสัปดาห์ล่าสุด +{formatCurrency(cashflow.passiveIncome, sym)}
            </span>
          )}
        </div>
      </section>

      {notice && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-bold flex items-center justify-between gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Clean Sub-Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {[
          { id: 'LIFESTYLE', label: 'บ้าน & ที่อยู่อาศัย', icon: Home },
          { id: 'MALL', label: 'ช้อปปิ้งของใช้', icon: ShoppingCart },
          { id: 'SHOP', label: 'อุปกรณ์ & ทีมส่วนตัว', icon: ShoppingBag },
          { id: 'INVEST', label: 'การลงทุน', icon: TrendingUp, locked: !isAdult },
          {
            id: 'SPONSOR',
            label: 'โฆษณา & พรีเซ็นเตอร์',
            icon: Megaphone,
            locked: !isAdult,
            badge:
              isAdult && endorsements.pendingOffers.length > 0
                ? endorsements.pendingOffers.length
                : null,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center justify-center gap-2 py-3 px-3 rounded-2xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.locked && (
                <Lock className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white/80' : 'text-amber-500'}`} />
              )}
              {tab.badge && (
                <span
                  className={`font-stat text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white text-emerald-700' : 'bg-amber-500 text-white'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB: E-COMMERCE SHOPPING MALL ==================== */}
      {subTab === 'MALL' && <ShoppingMall onNotice={setNotice} />}

      {/* ==================== TAB 4: BRAND ENDORSEMENTS & ADVERTISING (18+) ==================== */}
      {subTab === 'SPONSOR' && (
        <section className="space-y-5">
          {!isAdult ? (
            /* Locked State for Players Under 18 */
            <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-4 shadow-2xs">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-lg font-extrabold text-slate-900">
                  ระบบโฆษณา & พรีเซ็นเตอร์แบรนด์ (ปลดล็อกเมื่ออายุ 18 ปี)
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  ปัจจุบันคุณอายุ <strong className="text-slate-900">{player.age} ปี</strong>{' '}
                  (อีก {Math.max(1, ENDORSEMENT_MIN_AGE - (player.age || 16))} ฤดูกาลจะปลดล็อก) —
                  ตามกฎสัญญาเชิงพาณิชย์ นักเตะต้องมีอายุครบ 18 ปีบริบูรณ์จึงจะรับงานพรีเซ็นเตอร์ได้
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-slate-50 border border-slate-200/70 px-5 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-violet-700">
                  <Users className="w-4 h-4" />
                  ผู้ติดตามสะสมปัจจุบัน: {formatFollowers(player.followers || 250)} คน
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600">
                  สะสมผู้ติดตามไว้ตั้งแต่ตอนนี้ ยิ่งผู้ติดตามเยอะ ค่าตัวโฆษณาตอนอายุ 18 ยิ่งพุ่งสูง!
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Commercial Value Summary Banner */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${commercialTier.badgeClass}`}
                    >
                      {commercialTier.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-violet-700">
                      <Users className="w-3.5 h-3.5" />
                      {formatFollowers(player.followers || 250)} ผู้ติดตาม
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    ค่าตัวโฆษณาและระดับแบรนด์ที่ติดต่อเข้ามาจะคำนวณโดยตรงจาก{' '}
                    <strong className="text-slate-800">ยอดผู้ติดตาม + ชื่อเสียง</strong> ของคุณ
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2 text-right">
                    <p className="text-[10px] font-bold text-slate-400">รายได้โฆษณาสะสม</p>
                    <p className="font-stat font-extrabold text-sm text-emerald-700">
                      {formatCurrency(endorsements.totalEarnings || 0, sym)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRefreshBrands}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>หาดีลแบรนด์ใหม่</span>
                  </button>
                </div>
              </div>

              {/* Active Brand Ambassador Contracts */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-600" />
                    สัญญาพรีเซ็นเตอร์ที่กำลังดำเนินการ ({endorsements.activeDeals.length}/
                    {MAX_ACTIVE_BRAND_DEALS})
                  </h3>
                  {weeklyEndorsementIncome > 0 && (
                    <span className="font-stat text-xs font-extrabold text-emerald-700">
                      รับรายสัปดาห์ +{formatCurrency(weeklyEndorsementIncome, sym)}/wk
                    </span>
                  )}
                </div>

                {endorsements.activeDeals.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-5 text-center text-xs text-slate-500">
                    ยังไม่มีสัญญาพรีเซ็นเตอร์ระยะยาว — เลือกรับข้อเสนอแบบ &quot;แบรนด์แอมบาสเดอร์&quot; ด้านล่างเพื่อรับรายได้เข้ากระเป๋าทุกสัปดาห์
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {endorsements.activeDeals.map((deal) => {
                      const pct = Math.round(
                        (((deal.totalWeeks - deal.weeksLeft) / Math.max(1, deal.totalWeeks)) * 100)
                      );
                      const tierMeta = BRAND_TIERS[deal.tier] || BRAND_TIERS.LOCAL;
                      return (
                        <div
                          key={deal.id}
                          className="bg-white rounded-2xl border border-emerald-200/80 p-4 space-y-3 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                                {deal.icon}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-extrabold text-slate-900 truncate">
                                  {deal.brandName}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">{deal.category}</p>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${tierMeta.badgeClass}`}
                            >
                              {deal.weeksLeft} wk
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs bg-emerald-50/70 rounded-xl px-3 py-2">
                            <span className="text-slate-600 font-semibold">ค่าตัวรายสัปดาห์</span>
                            <span className="font-stat font-extrabold text-emerald-700">
                              +{formatCurrency(deal.weeklyFee, sym)}/wk
                            </span>
                          </div>

                          <div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                              <span>ความคืบหน้าสัญญา</span>
                              <span className="font-stat font-bold text-slate-600">
                                รับแล้ว {formatCurrency(deal.totalEarned || 0, sym)}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all"
                                style={{ width: `${Math.max(8, pct)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pending Brand Endorsement Offers */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-amber-500" />
                    ข้อเสนอโฆษณา & พรีเซ็นเตอร์ที่ติดต่อเข้ามา ({endorsements.pendingOffers.length})
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    ยิ่งผู้ติดตามมาก ค่าตัวและระดับแบรนด์ยิ่งสูง
                  </span>
                </div>

                {endorsements.pendingOffers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center space-y-3">
                    <p className="text-xs text-slate-500">
                      ยังไม่มีข้อเสนอแบรนด์ใหม่ในกล่องข้อความ — กดปุ่มด้านล่างเพื่อให้เอเย่นต์เสนอโปรไฟล์ของคุณให้แบรนด์ต่างๆ
                    </p>
                    <button
                      type="button"
                      onClick={handleRefreshBrands}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>ค้นหาข้อเสนอโฆษณาตอนนี้</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {endorsements.pendingOffers.map((offer) => {
                      const tierMeta = BRAND_TIERS[offer.tier] || BRAND_TIERS.LOCAL;
                      const isAmbassador = offer.dealType === 'AMBASSADOR';
                      const slotsFull =
                        isAmbassador && endorsements.activeDeals.length >= MAX_ACTIVE_BRAND_DEALS;

                      return (
                        <div
                          key={offer.id}
                          className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 shadow-2xs"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl shrink-0">
                                  {offer.icon}
                                </span>
                                <div className="min-w-0">
                                  <h4 className="text-sm font-extrabold text-slate-900 truncate">
                                    {offer.brandName}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {offer.category}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => declineBrandOffer(offer.id)}
                                title="ปฏิเสธข้อเสนอนี้"
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tierMeta.badgeClass}`}
                              >
                                {tierMeta.label}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isAmbassador
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {isAmbassador
                                  ? `พรีเซ็นเตอร์ ${offer.durationWeeks} สัปดาห์`
                                  : 'งานโฆษณาชิ้นเดียว'}
                              </span>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">{offer.tagline}</p>

                            {/* Payout Breakdown */}
                            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                  {isAmbassador ? 'ค่าเซ็นสัญญาแรกเข้า' : 'ค่าตัวถ่ายโฆษณา'}
                                </span>
                                <span className="font-stat font-extrabold text-emerald-700 text-sm">
                                  +{formatCurrency(offer.signingFee, sym)}
                                </span>
                              </div>
                              {isAmbassador && (
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-500">
                                    ค่าตัวรายสัปดาห์ ({offer.durationWeeks} wk)
                                  </span>
                                  <span className="font-stat font-bold text-slate-900">
                                    +{formatCurrency(offer.weeklyFee, sym)}/wk
                                  </span>
                                </div>
                              )}
                              <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-[11px]">
                                <span className="text-violet-700 font-bold">
                                  ผู้ติดตาม {formatFollowerDelta(offer.followerBoost)} • ชื่อเสียง +
                                  {offer.repBonus}
                                </span>
                                <span className="text-amber-700 font-bold">
                                  ความล้า +{offer.fatigueCost}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={slotsFull}
                            onClick={() => handleAcceptBrand(offer)}
                            className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all ${
                              slotsFull
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
                            }`}
                          >
                            {slotsFull
                              ? `สัญญาพรีเซ็นเตอร์เต็ม (${MAX_ACTIVE_BRAND_DEALS}/${MAX_ACTIVE_BRAND_DEALS})`
                              : isAmbassador
                                ? 'เซ็นสัญญาพรีเซ็นเตอร์'
                                : 'รับงานถ่ายโฆษณา'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {/* ==================== TAB 1: INVESTMENTS ==================== */}
      {subTab === 'INVEST' && (
        <section className="space-y-4">
          {!isAdult ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-4 shadow-2xs">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-lg font-extrabold text-slate-900">
                  ระบบการลงทุน & พอร์ตสินทรัพย์ (ปลดล็อกเมื่ออายุ {INVESTMENT_MIN_AGE} ปี)
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  ปัจจุบันคุณอายุ <strong className="text-slate-900">{player.age} ปี</strong>{' '}
                  (อีก {Math.max(1, INVESTMENT_MIN_AGE - (player.age || 16))} ฤดูกาลจะปลดล็อก) —
                  ต้องมีอายุครบ {INVESTMENT_MIN_AGE} ปีบริบูรณ์จึงจะเปิดบัญชีลงทุนในพันธบัตร กองทุน หุ้น อสังหาฯ และธุรกิจส่วนตัวได้
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-slate-50 border border-slate-200/70 px-5 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                  <Wallet className="w-4 h-4" />
                  เงินสดออมปัจจุบัน: {formatCurrency(netWorth.cash, sym)}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600">
                  เก็บออมเงินสดไว้ตอนนี้ แล้วนำมาสร้าง Passive Income ทันทีเมื่ออายุครบ 18 ปี!
                </span>
              </div>
            </div>
          ) : (
            <>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900">ภาวะตลาดสัปดาห์นี้:</strong>{' '}
              {cashflow.marketMood === 'BULL'
                ? '🟢 ตลาดขาขึ้น (Bullish) — หุ้นและกองทุนเติบโตดี'
                : cashflow.marketMood === 'BEAR'
                  ? '🟠 ตลาดผันผวน (Bearish) — สินทรัพย์เสี่ยงอาจย่อตัว'
                  : '⚪ ตลาดทรงตัว (Neutral) — เหมาะสำหรับทยอยลงทุน'}
            </div>
            <span className="font-stat text-xs font-bold text-emerald-700">
              รายได้ปันผลสะสมทั้งหมด: {formatCurrency(ls.totalPassiveIncomeEarned || 0, sym)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {INVESTMENT_PRODUCTS.map((product) => {
              const unit = getScaledPrice(product.minUnitThb, countryId);
              const holding = ls.investments[product.id];
              const currentVal = Math.round(holding?.currentValue || 0);
              const invested = Math.round(holding?.invested || 0);
              const profit = currentVal - invested;
              const locked = Boolean(product.minHype && (player.media_hype || 0) < product.minHype);

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 shadow-2xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {product.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {product.description}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                        เสี่ยง: {product.riskLevel}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] text-slate-400 font-semibold">มูลค่าที่ถืออยู่</p>
                        <p className="font-stat font-extrabold text-base text-slate-900 mt-0.5">
                          {formatCurrency(currentVal, sym)}
                        </p>
                        {invested > 0 && (
                          <p
                            className={`font-stat text-[11px] font-bold mt-0.5 ${
                              profit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {profit >= 0 ? '+' : ''}
                            {formatCurrency(profit, sym)}
                          </p>
                        )}
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] text-slate-400 font-semibold">
                          {product.payoutMode === 'CASH_DIVIDEND' ? 'ปันผลรับแล้ว' : 'ลงทุนขั้นต่ำ / หน่วย'}
                        </p>
                        <p className="font-stat font-extrabold text-base text-emerald-700 mt-0.5">
                          {product.payoutMode === 'CASH_DIVIDEND'
                            ? formatCurrency(holding?.totalDividends || 0, sym)
                            : formatCurrency(unit, sym)}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {product.payoutMode === 'CASH_DIVIDEND'
                            ? 'จ่ายเงินสดทุกสัปดาห์'
                            : 'ทบต้นในพอร์ต'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {locked ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-2">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>ปลดล็อกเมื่อ Media Hype ≥ {product.minHype} (ปัจจุบัน {player.media_hype || 15})</span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={(player.money || 0) < unit}
                        onClick={() => handleInvest(product, 1)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>ลงทุน {formatCurrency(unit, sym)}</span>
                      </button>
                      <button
                        type="button"
                        disabled={(player.money || 0) < unit * 5}
                        onClick={() => handleInvest(product, 5)}
                        className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <span>x5</span>
                      </button>
                      {currentVal > 0 && (
                        <button
                          type="button"
                          onClick={() => handleWithdraw(product, 1)}
                          className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          <span>ขายทั้งหมด</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
            </>
          )}
        </section>
      )}

      {/* ==================== TAB 2: HOUSING & RESIDENCE MODELS ==================== */}
      {subTab === 'LIFESTYLE' && (
        <section className="space-y-5">
          {/* Featured Current Residence Showcase with Day/Night Model */}
          <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-2xs grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 relative bg-slate-900 min-h-[210px] sm:min-h-[240px]">
              <HouseModelVisual houseId={currentHouse.id} mode={houseTimeMode} />
              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow-xs">
                  🏡 บ้านปัจจุบันของคุณ
                </span>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-900/75 text-white backdrop-blur-xs">
                  {currentHouse.tierLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setHouseTimeMode((m) => (m === 'night' ? 'day' : 'night'))}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-bold backdrop-blur-xs cursor-pointer transition-colors"
                title="สลับแสงกลางวัน / กลางคืน"
              >
                {houseTimeMode === 'night' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                    <span>กลางวัน</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-sky-300" />
                    <span>กลางคืน</span>
                  </>
                )}
              </button>
            </div>

            <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900">{currentHouse.name}</h3>
                    <p className="text-xs text-slate-400 font-semibold">{currentHouse.english}</p>
                  </div>
                  <span className="font-stat text-xs font-extrabold px-3 py-1.5 rounded-xl bg-slate-900 text-white shrink-0">
                    -{formatCurrency(getScaledUpkeep(currentHouse.weeklyUpkeepThb, countryId), sym)}/สัปดาห์
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {currentHouse.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-1">
                  <span className="inline-flex items-center gap-1 font-bold">
                    <Maximize2 className="w-3.5 h-3.5 text-emerald-600" />
                    {currentHouse.areaSqm.toLocaleString()} ตร.ม.
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold">
                    <BedDouble className="w-3.5 h-3.5 text-emerald-600" />
                    {currentHouse.bedrooms} ห้องนอน
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                    <Home className="w-3.5 h-3.5" />
                    เป็นเจ้าของแล้ว {ls.ownedHouses.length}/{HOUSING_CATALOG.length} หลัง
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {currentHouse.features.map((feat) => (
                    <span
                      key={feat}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200/70 text-emerald-800"
                    >
                      ✓ {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                คลิกที่โมเดลบ้านแต่ละหลังด้านล่างเพื่อดูแบบจำลองขนาดใหญ่ • อสังหาริมทรัพย์ที่ซื้อจะถูกนับรวมในมูลค่าทรัพย์สินสุทธิ (Net Worth)
              </div>
            </div>
          </div>

          {/* 8-Tier House Catalog Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {HOUSING_CATALOG.map((house) => {
              const isCurrent = ls.currentHouseId === house.id;
              const isOwned = ls.ownedHouses.includes(house.id);
              const price = house.priceThb > 0 ? getScaledPrice(house.priceThb, countryId) : 0;
              const upkeep = getScaledUpkeep(house.weeklyUpkeepThb, countryId);
              const canAfford = isOwned || (player.money || 0) >= price;

              return (
                <div
                  key={house.id}
                  className={`rounded-2xl border bg-white overflow-hidden flex flex-col justify-between transition-all shadow-2xs ${
                    isCurrent
                      ? 'border-emerald-600 ring-2 ring-emerald-500/25'
                      : 'border-slate-200/80 hover:border-emerald-400'
                  }`}
                >
                  <div>
                    {/* Architectural Model Thumbnail */}
                    <button
                      type="button"
                      onClick={() => setPreviewHouseId(house.id)}
                      className="relative w-full h-36 bg-slate-900 overflow-hidden group block cursor-pointer"
                      title={`คลิกเพื่อดูโมเดล ${house.name} ขนาดใหญ่`}
                    >
                      <HouseModelVisual
                        houseId={house.id}
                        mode={houseTimeMode}
                        className="group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2 left-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-900/80 text-white backdrop-blur-xs">
                        {house.tierLabel}
                      </span>
                      {isCurrent && (
                        <span className="absolute top-2 right-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                          กำลังอยู่
                        </span>
                      )}
                      {!isCurrent && isOwned && (
                        <span className="absolute top-2 right-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-600 text-white">
                          เป็นเจ้าของ
                        </span>
                      )}
                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <Eye className="w-3 h-3" /> ดูโมเดล
                      </span>
                    </button>

                    {/* House Details */}
                    <div className="p-4 space-y-2.5">
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 leading-tight">
                          {house.name}
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {house.areaSqm.toLocaleString()} ตร.ม. • {house.bedrooms} ห้องนอน
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                        <div>
                          <p className="text-[10px] text-slate-400 font-semibold">ราคาซื้อ</p>
                          <p className="font-stat font-extrabold text-slate-900">
                            {price === 0 ? 'ฟรี' : formatCurrency(price, sym)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-slate-400 font-semibold">ค่าดูแล/สัปดาห์</p>
                          <p className="font-stat font-bold text-rose-600">
                            -{formatCurrency(upkeep, sym)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {house.features.slice(0, 3).map((feat) => (
                          <span
                            key={feat}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50/70 text-emerald-800 border border-emerald-200/60"
                          >
                            {feat}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Buy / Move-in Action */}
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      disabled={isCurrent || !canAfford}
                      onClick={() => handleSelectOrBuyHouse(house)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                        isCurrent
                          ? 'bg-emerald-100 text-emerald-800 cursor-default'
                          : isOwned
                            ? 'bg-slate-900 hover:bg-emerald-600 text-white cursor-pointer'
                            : canAfford
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isCurrent ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>พักอาศัยอยู่ที่นี่</span>
                        </>
                      ) : isOwned ? (
                        <>
                          <Home className="w-3.5 h-3.5" />
                          <span>ย้ายเข้าอยู่</span>
                        </>
                      ) : canAfford ? (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span>ซื้อบ้าน ({formatCurrency(price, sym)})</span>
                        </>
                      ) : (
                        <span>เงินสดไม่พอ</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Enlarged Interactive House Model Preview Modal */}
      {previewHouse && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
          onClick={() => setPreviewHouseId(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-64 sm:h-72 bg-slate-900">
              <HouseModelVisual houseId={previewHouse.id} mode={houseTimeMode} />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-slate-900/80 text-white backdrop-blur-xs">
                  {previewHouse.tierLabel}
                </span>
              </div>
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHouseTimeMode((m) => (m === 'night' ? 'day' : 'night'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-bold backdrop-blur-xs cursor-pointer"
                >
                  {houseTimeMode === 'night' ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-300" />
                      <span>โหมดกลางวัน</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-sky-300" />
                      <span>โหมดกลางคืน</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewHouseId(null)}
                  className="w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900">{previewHouse.name}</h3>
                  <p className="text-xs text-slate-400 font-semibold">
                    {previewHouse.english} • {previewHouse.areaSqm.toLocaleString()} ตร.ม. •{' '}
                    {previewHouse.bedrooms} ห้องนอน
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-stat font-extrabold text-lg text-emerald-700">
                    {previewHouse.priceThb === 0
                      ? 'ฟรี'
                      : formatCurrency(getScaledPrice(previewHouse.priceThb, countryId), sym)}
                  </p>
                  <p className="text-[11px] font-stat font-bold text-rose-600">
                    ค่าดูแล -{formatCurrency(getScaledUpkeep(previewHouse.weeklyUpkeepThb, countryId), sym)}/สัปดาห์
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {previewHouse.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {previewHouse.features.map((feat) => (
                  <span
                    key={feat}
                    className="text-xs font-semibold px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800"
                  >
                    ✓ {feat}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: GEAR, PERSONAL STAFF & ASSETS ==================== */}
      {subTab === 'SHOP' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LIFESTYLE_ITEMS.map((item) => {
            const owned = ls.ownedItems.includes(item.id);
            const price = getScaledPrice(item.priceThb, countryId);
            const canAfford = (player.money || 0) >= price;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 bg-white flex flex-col justify-between gap-4 ${
                  owned ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200/80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        {item.category === 'STAFF'
                          ? 'ทีมดูแลส่วนตัว'
                          : item.category === 'ASSET'
                            ? 'ทรัพย์สินหรู'
                            : 'อุปกรณ์ & สุขภาพ'}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 mt-0.5">{item.name}</h3>
                    </div>
                    <span className="font-stat font-extrabold text-sm text-slate-900 shrink-0">
                      {formatCurrency(price, sym)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">{item.description}</p>
                  <p className="mt-3 text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.effectText}</span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={owned || !canAfford}
                  onClick={() => handleBuyItem(item)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                    owned
                      ? 'bg-emerald-100 text-emerald-800 cursor-default'
                      : canAfford
                        ? 'bg-slate-900 hover:bg-emerald-600 text-white cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {owned ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ครอบครองแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Coins className="w-3.5 h-3.5" />
                      <span>{canAfford ? `ซื้อ / จ้าง (${formatCurrency(price, sym)})` : 'เงินสดไม่พอ'}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
