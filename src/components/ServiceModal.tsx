import React from 'react';
import { BedDouble, Check, Flame, Hammer, Heart, Sparkles, UtensilsCrossed, X, Zap } from 'lucide-react';
import { ITEMS } from '../game/catalog';
import type { PlayerProgress, WeatherType } from '../game/types';
import { calculateSellPrice } from '../game/rules';
import { ItemIcon } from './ItemIcon';

export type VillageServiceKind = 'blacksmith' | 'restaurant' | 'clinic' | 'inn';

interface ServiceModalProps {
  kind: VillageServiceKind;
  player: PlayerProgress;
  weather: WeatherType;
  guildLevel: number;
  onClose: () => void;
  onUpgradePickaxe: () => void;
  onUpgradeHoe: () => void;
  onUpgradeWateringCan: () => void;
  onSellOreBonus: (itemId: string, qty: number) => void;
  onBuyMeal: (itemId: string) => void;
  onOpenCooking: () => void;
  onClinicHeal: () => void;
  onBuyElixir: () => void;
  onInnRest: () => void;
}

const BISTRO_MENU = [
  'herbal_salad',
  'honey_toast',
  'turnip_soup',
  'seafood_skewer',
  'energy_bento',
  'berry_jam',
];

const ORE_IDS = [
  'copper_ore',
  'iron_ore',
  'silver_ore',
  'gold_ore',
  'amethyst_gem',
  'emerald_gem',
  'diamond_gem',
  'stone_ore',
  'ancient_relic',
];

export const ServiceModal: React.FC<ServiceModalProps> = ({
  kind,
  player,
  weather,
  guildLevel,
  onClose,
  onUpgradePickaxe,
  onUpgradeHoe,
  onUpgradeWateringCan,
  onSellOreBonus,
  onBuyMeal,
  onOpenCooking,
  onClinicHeal,
  onBuyElixir,
  onInnRest,
}) => {
  const pickaxeLevel = player.pickaxeLevel || 1;
  const hoeLevel = player.hoeLevel || 1;
  const copperCount = player.inventory.find((s) => s.itemId === 'copper_ore')?.quantity || 0;
  const silverCount = player.inventory.find((s) => s.itemId === 'silver_ore')?.quantity || 0;
  const ironCount = player.inventory.find((s) => s.itemId === 'iron_ore')?.quantity || 0;

  const headerMeta: Record<VillageServiceKind, { title: string; sub: string; icon: React.ReactNode }> = {
    blacksmith: {
      title: 'โรงตีเหล็กวิลโลว์บรู๊ค (Blacksmith)',
      sub: 'อัปเกรดเครื่องมือเกษตร-เหมืองแร่ และรับซื้อแร่อัญมณีราคาพิเศษ +20%',
      icon: <Hammer className="w-5 h-5 text-[#9a3412]" />,
    },
    restaurant: {
      title: 'ร้านอาหารและบิสโทรวิลโลว์ (Restaurant)',
      sub: 'เมนูอบอุ่นจากวัตถุดิบท้องถิ่น ฟื้นพลังทันทีหรือพกติดตัวเดินทาง',
      icon: <UtensilsCrossed className="w-5 h-5 text-[#b45309]" />,
    },
    clinic: {
      title: 'คลินิกสุขภาพวิลโลว์บรู๊ค (Clinic)',
      sub: 'ตรวจสุขภาพ ฟื้นพลังงานเต็มร้อย และจำหน่ายน้ำยาฟื้นพลังสูตรเข้มข้น',
      icon: <Heart className="w-5 h-5 text-[#e11d48]" />,
    },
    inn: {
      title: 'โรงแรมวิลโลว์บรู๊ค (Willowbrook Inn)',
      sub: 'พักผ่อนค้างคืนอย่างสบายใจ ตื่นรับวันใหม่พร้อมพลังงานเต็มเปี่ยม',
      icon: <BedDouble className="w-5 h-5 text-[#1d4ed8]" />,
    },
  };

  const meta = headerMeta[kind];
  const mineralSlots = player.inventory.filter(
    (s) => ORE_IDS.includes(s.itemId) && s.quantity > 0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65"
      role="dialog"
      aria-label={meta.title}
    >
      <div className="wood-panel w-full max-w-2xl max-h-[88dvh] rounded-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 bg-[#e6c999] border-b-2 border-[#6b3e1b] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#fff8e6] border-2 border-[#6b3e1b] flex items-center justify-center shrink-0">
              {meta.icon}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#3b200d] truncate">
                {meta.title}
              </h2>
              <p className="text-[11px] text-[#6e4c2f] truncate">{meta.sub}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-[#fff7d6] border-2 border-[#b45309] font-mono-num font-bold text-xs text-[#78350f]">
              {player.gold.toLocaleString()} G
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="w-8 h-8 rounded-lg bg-[#fff8e6] border-2 border-[#6b3e1b] flex items-center justify-center text-[#3b200d] hover:bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto pixel-scroll space-y-4">
          {kind === 'blacksmith' && (
            <>
              <div className="space-y-2.5">
                <h3 className="font-display font-bold text-sm text-[#4d2c14]">
                  อัปเกรดเครื่องมือช่าง
                </h3>

                {/* Pickaxe Upgrade */}
                <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#a87543] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#f4e4c1] border border-[#8d5b34] flex items-center justify-center">
                      <ItemIcon itemId="pickaxe" size={28} />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-[#2f1f14]">
                        อีเต้อขุดแร่ (ปัจจุบัน Lv.{pickaxeLevel})
                      </div>
                      <div className="text-xs text-[#6e4c2f]">
                        {pickaxeLevel === 1
                          ? 'Lv.2: ขุดหินใช้พลังงานลดลงเหลือ 2 และได้แร่เพิ่ม'
                          : pickaxeLevel === 2
                            ? 'Lv.3: โอกาสได้แร่และอัญมณีเพิ่ม x2 ในเหมืองลึก'
                            : 'อัปเกรดถึงระดับสูงสุด (Lv.3) แล้ว!'}
                      </div>
                    </div>
                  </div>
                  {pickaxeLevel === 1 ? (
                    <button
                      type="button"
                      disabled={player.gold < 280 || copperCount < 3}
                      onClick={onUpgradePickaxe}
                      className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-45 cursor-pointer"
                    >
                      อัปเกรด Lv.2 · 280G + แร่ทองแดง 3 ({copperCount}/3)
                    </button>
                  ) : pickaxeLevel === 2 ? (
                    <button
                      type="button"
                      disabled={player.gold < 650 || silverCount + ironCount < 3}
                      onClick={onUpgradePickaxe}
                      className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-45 cursor-pointer"
                    >
                      อัปเกรด Lv.3 · 650G + แร่เงิน/เหล็ก 3 ({silverCount + ironCount}/3)
                    </button>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#dcfce7] border border-[#15803d] text-xs font-bold text-[#14532d] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> เต็มระดับ
                    </span>
                  )}
                </div>

                {/* Hoe Upgrade */}
                <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#a87543] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#f4e4c1] border border-[#8d5b34] flex items-center justify-center">
                      <ItemIcon itemId="hoe" size={28} />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-[#2f1f14]">
                        จอบพรวนดิน (ปัจจุบัน Lv.{hoeLevel})
                      </div>
                      <div className="text-xs text-[#6e4c2f]">
                        {hoeLevel === 1
                          ? 'Lv.2: พรวนดินกว้าง 3 ช่องในครั้งเดียว!'
                          : 'พรวนดิน 3 ช่องพร้อมกันได้แล้ว!'}
                      </div>
                    </div>
                  </div>
                  {hoeLevel < 2 ? (
                    <button
                      type="button"
                      disabled={player.gold < 240 || copperCount < 3}
                      onClick={onUpgradeHoe}
                      className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-45 cursor-pointer"
                    >
                      อัปเกรด Lv.2 · 240G + แร่ทองแดง 3 ({copperCount}/3)
                    </button>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#dcfce7] border border-[#15803d] text-xs font-bold text-[#14532d] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> เต็มระดับ
                    </span>
                  )}
                </div>

                {/* Watering Can Upgrade */}
                <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#a87543] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#f4e4c1] border border-[#8d5b34] flex items-center justify-center">
                      <ItemIcon
                        itemId="watering_can"
                        size={28}
                        wateringCanLevel={player.wateringCanLevel}
                      />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-[#2f1f14]">
                        บัวรดน้ำทองแดง (ปัจจุบัน Lv.{player.wateringCanLevel})
                      </div>
                      <div className="text-xs text-[#6e4c2f]">
                        {player.wateringCanLevel < 2
                          ? 'รดน้ำทีเดียว 3 ช่องต่อเนื่องทันที'
                          : 'รดน้ำ 3 ช่องพร้อมกันเรียบร้อยแล้ว'}
                      </div>
                    </div>
                  </div>
                  {player.wateringCanLevel < 2 ? (
                    <button
                      type="button"
                      disabled={player.gold < 260}
                      onClick={onUpgradeWateringCan}
                      className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-45 cursor-pointer"
                    >
                      อัปเกรด · 260G
                    </button>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#dcfce7] border border-[#15803d] text-xs font-bold text-[#14532d] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> เต็มระดับ
                    </span>
                  )}
                </div>
              </div>

              {/* Ore Appraisal & Smelting Buyback */}
              <div className="space-y-2">
                <h3 className="font-display font-bold text-sm text-[#4d2c14]">
                  รับซื้อแร่และอัญมณี (โบนัสโรงตีเหล็ก +20%)
                </h3>
                {mineralSlots.length === 0 ? (
                  <div className="p-3 rounded-xl bg-[#f6e8cb] border border-[#bfa074] text-xs text-[#6e4c2f]">
                    ยังไม่มีแร่หรืออัญมณีในกระเป๋า · ลองไปขุดแร่ที่เหมืองคริสตัลดีปหรือถ้ำน้ำแข็งฟรอสต์พีค!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {mineralSlots.map((slot) => {
                      const def = ITEMS[slot.itemId];
                      if (!def) return null;
                      const base = calculateSellPrice(slot.itemId, weather, guildLevel, 0);
                      const bonusUnit = Math.round(base * 1.2);
                      return (
                        <div
                          key={slot.itemId}
                          className="p-2.5 rounded-xl bg-[#fffaf0] border border-[#a87543] flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <ItemIcon itemId={slot.itemId} size={28} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#2f1f14] truncate">
                                {def.nameTh} x{slot.quantity}
                              </div>
                              <div className="text-[11px] font-mono-num text-[#b45309]">
                                {bonusUnit}G / ชิ้น
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onSellOreBonus(slot.itemId, 1)}
                              className="px-2 py-1 rounded-lg bg-[#fde68a] border border-[#b45309] text-[11px] font-bold text-[#4d2c14] cursor-pointer"
                            >
                              ขาย 1
                            </button>
                            {slot.quantity > 1 && (
                              <button
                                type="button"
                                onClick={() => onSellOreBonus(slot.itemId, slot.quantity)}
                                className="wood-btn px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                ขายหมด
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {kind === 'restaurant' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm text-[#4d2c14]">
                  เมนูพิเศษประจำวัน
                </h3>
                <button
                  type="button"
                  onClick={onOpenCooking}
                  className="px-3 py-1.5 rounded-lg bg-[#ea580c] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>เปิดครัวทำอาหารเอง</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BISTRO_MENU.map((itemId) => {
                  const def = ITEMS[itemId];
                  if (!def || !def.buyPrice) return null;
                  const canAfford = player.gold >= def.buyPrice;
                  return (
                    <div
                      key={itemId}
                      className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#a87543] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon itemId={itemId} size={32} />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-xs sm:text-sm text-[#2f1f14] truncate">
                            {def.nameTh}
                          </div>
                          <div className="text-[11px] text-[#15803d] font-semibold">
                            +{def.staminaRestore || 35} พลังงาน
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyMeal(itemId)}
                        className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-45 shrink-0 cursor-pointer"
                      >
                        ซื้อ {def.buyPrice}G
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {kind === 'clinic' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#fff1f2] border-2 border-[#fda4af] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#ffe4e6] border-2 border-[#e11d48] flex items-center justify-center">
                    <Zap className="w-6 h-6 text-[#e11d48]" />
                  </span>
                  <div>
                    <div className="font-display font-bold text-sm text-[#881337]">
                      รักษาอาการอ่อนล้า (ฟื้นฟูพลังงานเต็ม {player.maxStamina})
                    </div>
                    <div className="text-xs text-[#9f1239]">
                      พลังงานปัจจุบัน: {Math.round(player.stamina)} / {player.maxStamina}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={player.gold < 80 || player.stamina >= player.maxStamina}
                  onClick={onClinicHeal}
                  className="px-4 py-2 rounded-xl bg-[#e11d48] text-white font-display font-bold text-xs hover:bg-[#be123c] disabled:opacity-45 cursor-pointer"
                >
                  รับการรักษา · 80G
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#fffaf0] border-2 border-[#a87543] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ItemIcon itemId="miracle_elixir" size={36} />
                  <div>
                    <div className="font-display font-bold text-sm text-[#2f1f14]">
                      {ITEMS.miracle_elixir.nameTh}
                    </div>
                    <div className="text-xs text-[#6e4c2f]">
                      {ITEMS.miracle_elixir.descriptionTh}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={player.gold < (ITEMS.miracle_elixir.buyPrice || 180)}
                  onClick={onBuyElixir}
                  className="wood-btn px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-45 cursor-pointer"
                >
                  ซื้อ {ITEMS.miracle_elixir.buyPrice || 180}G
                </button>
              </div>
            </div>
          )}

          {kind === 'inn' && (
            <div className="p-4 rounded-xl bg-[#eff6ff] border-2 border-[#93c5fd] space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-2xl bg-[#dbeafe] border-2 border-[#2563eb] flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6 text-[#1d4ed8]" />
                </span>
                <div>
                  <div className="font-display font-bold text-base text-[#1e3a8a]">
                    เข้าพักที่โรงแรมวิลโลว์บรู๊ค
                  </div>
                  <div className="text-xs text-[#1e40af]">
                    นอนหลับพักผ่อนข้ามคืน พืชในฟาร์มเติบโตต่อ และฟื้นพลังงานเต็ม {player.maxStamina}/{player.maxStamina}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onInnRest}
                className="w-full py-2.5 rounded-xl bg-[#2563eb] text-white font-display font-bold text-sm hover:bg-[#1d4ed8] flex items-center justify-center gap-2 cursor-pointer"
              >
                <BedDouble className="w-4 h-4" />
                <span>
                  {player.gold >= 40
                    ? 'เข้าพักค้างคืน (40G) · ข้ามสู่วันใหม่'
                    : 'เข้าพักฟรีสำหรับนักเดินทาง · ข้ามสู่วันใหม่'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
