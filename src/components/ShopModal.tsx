import React, { useState } from 'react';
import { ArrowUpCircle, Shirt, X } from 'lucide-react';
import { ANIMAL_SPRITE_MAP, GENERATED_ART } from '../game/assets';
import { ANIMAL_PRICES, CROPS, ITEMS, SEASON_INFO, SHOP_UPGRADE_REQUIREMENTS } from '../game/catalog';
import { calculateSellPrice, canUpgradeShop } from '../game/rules';
import type { AnimalKind, PlayerProgress, Season, WeatherType } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface ShopModalProps {
  player: PlayerProgress;
  season: Season;
  weather: WeatherType;
  guildLevel: number;
  onClose: () => void;
  onBuyItem: (itemId: string, qty: number) => void;
  onSellItem: (itemId: string, qty: number) => void;
  onUpgradeShop: () => void;
  onUpgradeWateringCan: () => void;
  onBuyAnimal: (kind: AnimalKind) => void;
  onOpenWardrobe?: () => void;
}

type BuyCategory = 'all' | 'seed' | 'decor' | 'furniture' | 'tool' | 'consumable';

export const ShopModal: React.FC<ShopModalProps> = ({
  player,
  season,
  weather,
  guildLevel,
  onClose,
  onBuyItem,
  onSellItem,
  onUpgradeShop,
  onUpgradeWateringCan,
  onBuyAnimal,
  onOpenWardrobe,
}) => {
  const [tab, setTab] = useState<'buy' | 'animals' | 'sell'>('buy');
  const [buyCategory, setBuyCategory] = useState<BuyCategory>('all');

  const nextUpgrade = SHOP_UPGRADE_REQUIREMENTS[player.shopLevel];
  const upgradeCheck = canUpgradeShop(player.shopLevel, player.gold, player.totalShippedValue);

  const buyableItems = Object.values(ITEMS).filter((item) => {
    if (typeof item.buyPrice !== 'number' || item.buyPrice <= 0) return false;
    if (buyCategory === 'seed') return item.category === 'seed';
    if (buyCategory === 'decor') return item.category === 'gadget';
    if (buyCategory === 'furniture') return item.category === 'furniture';
    if (buyCategory === 'tool') return item.category === 'tool';
    if (buyCategory === 'consumable') {
      return item.category === 'food' || item.category === 'gift' || item.category === 'special';
    }
    return true;
  });

  const sellableSlots = player.inventory.filter((s) => {
    const def = ITEMS[s.itemId];
    return s.quantity > 0 && def && typeof def.sellPrice === 'number' && def.sellPrice > 0;
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ร้านค้าลุงสมชาย"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex items-center gap-3">
            <img
              src={GENERATED_ART.portraits.somchai}
              alt="ลุงสมชาย"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg border border-[#d8be90] object-cover pixelated"
            />
            <div>
              <h2 className="font-display text-lg font-bold">
                ร้านค้าลุงสมชาย · ระดับ Lv.{player.shopLevel}
              </h2>
              <p className="text-xs text-[#e5d2ad]">
                ฤดูกาลปัจจุบัน: {SEASON_INFO[season].nameTh} · เงินของคุณ{' '}
                <span className="font-mono-num font-bold text-[#fde047]">{player.gold}G</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 bg-[#2d180a] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('buy')}
                className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'buy' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                ซื้อของและเฟอร์นิเจอร์
              </button>
              <button
                type="button"
                onClick={() => setTab('animals')}
                className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'animals' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                สัตว์เลี้ยงและปศุสัตว์
              </button>
              <button
                type="button"
                onClick={() => setTab('sell')}
                className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'sell' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                ขายผลผลิต ({sellableSlots.length})
              </button>
            </div>
            {onOpenWardrobe && (
              <button
                type="button"
                onClick={onOpenWardrobe}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#fce7f3] text-[#831843] border border-[#f472b6] hover:bg-[#fbcfe8] inline-flex items-center gap-1 cursor-pointer"
              >
                <Shirt className="w-3.5 h-3.5" />
                <span>ชุดแฟชั่น 3D</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดร้านค้า"
              className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Shop Upgrade Bar */}
        <div className="px-5 py-3 bg-[#eedec0] border-b-2 border-[#c89e64] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {nextUpgrade ? (
            <>
              <div className="text-xs text-[#4d2c14]">
                <div className="font-bold flex items-center gap-1.5">
                  <ArrowUpCircle className="w-4 h-4 text-[#c26d1f]" />
                  <span>
                    อัปเกรดร้านค้าเป็น Lv.{nextUpgrade.nextLevel} ({nextUpgrade.goldCost}G · ยอดขายสะสม{' '}
                    <span className="font-mono-num">
                      {player.totalShippedValue}/{nextUpgrade.minShipped}G
                    </span>
                    )
                  </span>
                </div>
                <p className="text-[#6e4c2f] mt-0.5">{nextUpgrade.unlocksTh}</p>
              </div>
              <button
                type="button"
                disabled={!upgradeCheck.ok}
                onClick={onUpgradeShop}
                className="wood-btn px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
              >
                อัปเกรดร้านค้า ({nextUpgrade.goldCost}G)
              </button>
            </>
          ) : (
            <div className="text-xs font-bold text-[#15803d]">
              ร้านค้าลุงสมชายอัปเกรดถึงระดับสูงสุด Lv.3 แล้ว! ปลดล็อกสินค้าครบทุกหมวดหมู่
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto pixel-scroll flex-1">
          {tab === 'buy' && (
            <div className="space-y-4">
              {/* Tool Upgrade Card */}
              {player.wateringCanLevel < 2 && (
                <div className="p-3.5 rounded-lg bg-[#e0f2fe] border-2 border-[#0284c7] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-white/80 border border-[#0284c7] shrink-0">
                      <ItemIcon itemId="watering_can" wateringCanLevel={2} size={36} />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-[#0c4a6e]">
                        อัปเกรดบัวรดน้ำทองแดง (Lv.2) — รดน้ำทีเดียว 3 ช่อง!
                      </div>
                      <p className="text-xs text-[#0369a1]">
                        ต้องการร้านค้า Lv.2 ขึ้นไป · ราคา 260G
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={player.shopLevel < 2 || player.gold < 260}
                    onClick={onUpgradeWateringCan}
                    className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#0284c7] text-white hover:bg-[#0369a1] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    อัปเกรดบัวรดน้ำ (260G)
                  </button>
                </div>
              )}

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'ทั้งหมด' },
                    { id: 'seed', label: 'เมล็ดพันธุ์' },
                    { id: 'decor', label: 'ของตกแต่งฟาร์ม' },
                    { id: 'furniture', label: 'ของตกแต่งบ้าน' },
                    { id: 'tool', label: 'เครื่องมือ' },
                    { id: 'consumable', label: 'อาหารและของขวัญ' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setBuyCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 cursor-pointer whitespace-nowrap ${
                      buyCategory === cat.id
                        ? 'bg-[#e89b3c] text-[#2c1708] border-[#5a3820]'
                        : 'bg-[#eedec0] text-[#4d2c14] border-[#b58b57] hover:bg-[#e5cfa4]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {buyCategory === 'decor' && (
                <div className="rounded-lg border border-[#7b9b4b] bg-[#edf5df] px-3 py-2 text-xs text-[#365314]">
                  ซื้อของตกแต่งฟาร์มแล้วจะเก็บไว้ในกระเป๋า เลือกไอเทมบนแถบเครื่องมือ แล้วแตะพื้นหญ้าหรือพื้นที่ว่างในฟาร์มเพื่อวางได้
                </div>
              )}
              {buyCategory === 'furniture' && (
                <div className="rounded-lg border border-[#b58b57] bg-[#fff4d8] px-3 py-2 text-xs text-[#6e4c2f]">
                  เฟอร์นิเจอร์ที่ซื้อจะเก็บในกระเป๋า จากนั้นเข้าไปในบ้านไร่และเปิดเมนูตกแต่งบ้านเพื่อวาง ย้าย หมุน หรือเก็บกลับได้
                </div>
              )}
              {buyCategory === 'tool' && (
                <div className="rounded-lg border border-[#8ba7c8] bg-[#eaf3ff] px-3 py-2 text-xs text-[#1e40af]">
                  หมวดนี้เป็นอุปกรณ์ใช้งาน ไม่ใช่ของตกแต่ง
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {buyableItems.map((item) => {
                  const locked = (item.shopLevelRequired || 1) > player.shopLevel;
                  const price = item.buyPrice || 0;
                  const crop = item.cropId ? CROPS[item.cropId] : null;
                  const inSeason = !crop || crop.seasons.includes(season);
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-lg border-2 flex items-center justify-between gap-3 ${
                        locked ? 'bg-[#e7decb] border-[#b5a387] opacity-75' : 'bg-[#fffaf0] border-[#8d5b34]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="p-2 rounded-lg bg-[#eedec0] border border-[#b58b57] shrink-0">
                          <ItemIcon itemId={item.id} size={28} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#2f1f14] truncate">
                            {item.nameTh}
                          </div>
                          <p className="text-xs text-[#6e4c2f]">{item.descriptionTh}</p>
                          <div className="text-[11px] font-mono-num mt-1 text-[#5a3820]">
                            ราคา <span className="font-bold">{price}G</span>
                            {crop && (
                              <span className={inSeason ? ' text-[#15803d]' : ' text-[#b45309]'}>
                                {' '}
                                · {inSeason ? 'ปลูกฤดูนี้ได้' : 'นอกฤดู (ต้องใช้เรือนกระจก)'}
                              </span>
                            )}
                            {locked && (
                              <span className="text-[#be123c] font-bold">
                                {' '}
                                · ปลดล็อกร้าน Lv.{item.shopLevelRequired}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={locked || player.gold < price}
                          onClick={() => onBuyItem(item.id, 1)}
                          className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          ซื้อ x1
                        </button>
                        {item.category === 'seed' && (
                          <button
                            type="button"
                            disabled={locked || player.gold < price * 5}
                            onClick={() => onBuyItem(item.id, 5)}
                            className="px-3 py-1 rounded-lg text-[11px] font-bold bg-[#eedec0] border border-[#8d5b34] hover:bg-[#e5cfa4] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                          >
                            ซื้อ x5
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'animals' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(ANIMAL_PRICES) as AnimalKind[]).map((kind) => {
                const info = ANIMAL_PRICES[kind];
                const locked = info.shopLevel > player.shopLevel;
                const isPet = kind === 'dog' || kind === 'cat' || kind === 'rabbit';
                const spriteUrl = ANIMAL_SPRITE_MAP[kind]?.idle;

                return (
                  <div
                    key={kind}
                    className={`p-3.5 rounded-lg border-2 flex items-center justify-between gap-3 ${
                      locked ? 'bg-[#e7decb] border-[#b5a387] opacity-75' : 'bg-[#fffaf0] border-[#8d5b34]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-16 rounded-lg bg-[#eedec0] border border-[#b58b57] flex items-center justify-center shrink-0">
                        {spriteUrl ? (
                          <img
                            src={spriteUrl}
                            alt={info.nameTh}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 object-contain pixelated"
                          />
                        ) : (
                          <span className="font-display font-bold text-sm text-[#5a3820]">
                            {kind === 'horse' ? 'ม้า' : info.nameTh.slice(0, 4)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display font-bold text-base text-[#2f1f14] truncate">
                          {info.nameTh}
                        </h4>
                        <p className="text-xs text-[#6e4c2f] flex flex-wrap items-center gap-1">
                          {kind === 'horse' ? (
                            <span>ม้าแสนรู้ประจำฟาร์ม ช่วยสร้างชีวิตชีวาและวิ่งเล่นในทุ่งหญ้า</span>
                          ) : isPet ? (
                            <span>สัตว์เลี้ยงคู่ใจ วิ่งเล่นในฟาร์มและเพิ่มความสุขทุกวัน</span>
                          ) : (
                            <>
                              <span>ปศุสัตว์ให้ผลผลิต</span>
                              {info.productId && <ItemIcon itemId={info.productId} size={16} />}
                              <span>{ITEMS[info.productId!]?.nameTh} ทุกเช้าเมื่อดูแล</span>
                            </>
                          )}
                        </p>
                        <div className="text-xs font-mono-num mt-1 text-[#5a3820]">
                          ราคา {info.price}G {locked ? `· ปลดล็อกร้าน Lv.${info.shopLevel}` : ''}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={locked || player.gold < info.price}
                      onClick={() => onBuyAnimal(kind)}
                      className="wood-btn px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                    >
                      รับเลี้ยง
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'sell' && (
            <div className="space-y-3">
              <p className="text-xs text-[#6e4c2f]">
                ราคาขายคำนวณตามโบนัสสภาพอากาศวันนี้และบัฟกิลด์ระดับ Lv.{guildLevel} เรียบร้อยแล้ว
              </p>
              {sellableSlots.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#754f2f] bg-[#fffaf0] rounded-lg border border-[#c89e64]">
                  ยังไม่มีผลผลิตในกระเป๋า ลองเก็บเกี่ยวผัก ตกปลา ทำอาหาร ไข่ หรือนมสดมาขายที่นี่ได้เลย
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sellableSlots.map((slot) => {
                    const def = ITEMS[slot.itemId]!;
                    const unitPrice = calculateSellPrice(slot.itemId, weather, guildLevel, 0);
                    return (
                      <div
                        key={slot.itemId}
                        className="p-3 rounded-lg bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <ItemIcon itemId={slot.itemId} size={26} />
                          <div>
                            <div className="font-display font-bold text-sm text-[#2f1f14]">
                              {def.nameTh} <span className="font-mono-num">x{slot.quantity}</span>
                            </div>
                            <div className="text-xs font-mono-num text-[#15803d]">
                              ราคาวันนี้ {unitPrice}G / ชิ้น
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSellItem(slot.itemId, 1)}
                            className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            ขาย 1
                          </button>
                          {slot.quantity > 1 && (
                            <button
                              type="button"
                              onClick={() => onSellItem(slot.itemId, slot.quantity)}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#15803d] text-white hover:bg-[#166534] cursor-pointer whitespace-nowrap"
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
          )}
        </div>
      </div>
    </div>
  );
};
