import React, { useState } from 'react';
import { Flower2, Sprout, X } from 'lucide-react';
import { getCropStageSpriteUrl } from '../game/assets';
import { CROPS, ITEMS, SEASON_INFO } from '../game/catalog';
import type { PlayerProgress, Season } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface FarmGuideDecorModalProps {
  initialTab?: 'planting' | 'decor';
  player: PlayerProgress;
  season: Season;
  onClose: () => void;
  onEquipItem: (itemId: string) => void;
  onOpenShop: () => void;
}

const DECOR_GADGET_IDS = [
  'fence',
  'gate',
  'signpost',
  'lamp_post',
  'farm_cart',
  'hay_bale',
  'bush',
  'flower_bed',
  'decor_rock',
  'crystal_cluster',
  'stone_well',
  'sprinkler',
  'scarecrow',
  'greenhouse_bed',
];

export const FarmGuideDecorModal: React.FC<FarmGuideDecorModalProps> = ({
  initialTab = 'planting',
  player,
  season,
  onClose,
  onEquipItem,
  onOpenShop,
}) => {
  const [tab, setTab] = useState<'planting' | 'decor'>(initialTab);

  const getOwnedQty = (itemId: string) =>
    player.inventory.find((s) => s.itemId === itemId)?.quantity || 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="หน้าปลูกพืชและตกแต่งฟาร์ม"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-bold">แปลงปลูกพืช 4 ระยะ & ของตกแต่งฟาร์ม</h2>
            <div className="flex items-center gap-1 p-0.5 bg-[#2d180a] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('planting')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'planting' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                <Sprout className="w-3.5 h-3.5" />
                <span>หน้าปลูกพืช (4 ระยะ)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('decor')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'decor' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                <Flower2 className="w-3.5 h-3.5" />
                <span>หน้าตกแต่งฟาร์ม</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างปลูกพืชและตกแต่ง"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll flex-1 space-y-4">
          {tab === 'planting' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5a3820]">
                <span>
                  ฤดูกาลปัจจุบัน: <strong>{SEASON_INFO[season].nameTh}</strong> · พืชทุกชนิดเติบโต 4 ระยะตามวันเวลาในเกม
                </span>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="px-3 py-1 rounded-lg bg-[#eedec0] border border-[#8d5b34] font-bold hover:bg-[#e5cfa4] cursor-pointer"
                >
                  ไปซื้อเมล็ดที่ร้านลุงสมชาย
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.values(CROPS).map((crop) => {
                  const seedId = `seed_${crop.id}`;
                  const ownedSeeds = getOwnedQty(seedId);
                  const inSeason = crop.seasons.includes(season);
                  return (
                    <div
                      key={crop.id}
                      className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-1.5 rounded-lg bg-[#eedec0] border border-[#b58b57]">
                            <ItemIcon itemId={seedId} size={28} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#2f1f14] truncate">
                              {crop.nameTh}
                            </div>
                            <div className="text-[11px] text-[#6e4c2f]">
                              ฤดู: {crop.seasons.map((s) => SEASON_INFO[s].nameTh).join(', ')}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`text-[11px] font-bold ${
                              inSeason ? 'text-[#15803d]' : 'text-[#b45309]'
                            }`}
                          >
                            {inSeason ? 'ปลูกฤดูนี้ได้' : 'นอกฤดู'}
                          </span>
                          <div className="text-[11px] font-mono-num text-[#9a4d09]">
                            โต {crop.daysToGrow} วัน · ขาย {crop.sellPrice}G
                          </div>
                        </div>
                      </div>

                      {/* 4 Distinct Growth Stage Sprites */}
                      <div className="grid grid-cols-4 gap-1.5 bg-[#f6ebd5] p-2 rounded-lg border border-[#c89e64]">
                        {[
                          { stage: 0, label: '1. เมล็ด' },
                          { stage: 1, label: '2. ต้นอ่อน' },
                          { stage: 2, label: '3. กำลังโต' },
                          { stage: 3, label: '4. เก็บเกี่ยว' },
                        ].map((st) => (
                          <div key={st.stage} className="flex flex-col items-center text-center gap-1">
                            <div className="w-12 h-12 rounded bg-[#b78a59]/25 border border-[#b58b57] flex items-center justify-center">
                              <img
                                src={getCropStageSpriteUrl(crop.id, st.stage, false)}
                                alt={`${crop.nameTh} ${st.label}`}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 object-contain pixelated"
                              />
                            </div>
                            <span className="text-[10px] font-semibold text-[#4d2c14]">{st.label}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#5a3820] truncate">{crop.descriptionTh}</span>
                        {ownedSeeds > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              onEquipItem(seedId);
                              onClose();
                            }}
                            className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer"
                          >
                            ถือเมล็ดปลูก ({ownedSeeds})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onOpenShop}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#eedec0] border border-[#8d5b34] text-[#2f1f14] hover:bg-[#e5cfa4] shrink-0 cursor-pointer"
                          >
                            ซื้อ ({crop.seedPrice}G)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5a3820]">
                <span>
                  เลือกรั้ว ประตู กองฟาง แปลงดอกไม้ บ่อน้ำ หรืออุปกรณ์อัตโนมัติ แล้วแตะวางบนพื้นที่ฟาร์ม (ใช้ตะกร้าเก็บกลับคืนได้)
                </span>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="px-3 py-1 rounded-lg bg-[#eedec0] border border-[#8d5b34] font-bold hover:bg-[#e5cfa4] cursor-pointer"
                >
                  ซื้อของตกแต่งเพิ่ม
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DECOR_GADGET_IDS.map((id) => {
                  const def = ITEMS[id];
                  if (!def) return null;
                  const owned = getOwnedQty(id);
                  const isFarmGadget = id === 'sprinkler' || id === 'scarecrow' || id === 'greenhouse_bed';
                  return (
                    <div
                      key={id}
                      className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-lg bg-[#eedec0] border border-[#b58b57] flex items-center justify-center shrink-0">
                          <ItemIcon itemId={id} size={40} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#2f1f14] truncate">
                            {def.nameTh}
                          </div>
                          <p className="text-xs text-[#6e4c2f]">{def.descriptionTh}</p>
                          <div className="text-[11px] font-mono-num text-[#5a3820] mt-1">
                            วางบน: {isFarmGadget ? 'แปลงดินฟาร์ม' : 'พื้นหญ้าหรือดินฟาร์ม'} · มี {owned} ชิ้น
                          </div>
                        </div>
                      </div>

                      {owned > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            onEquipItem(id);
                            onClose();
                          }}
                          className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer"
                        >
                          ถือเพื่อวาง
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenShop}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#eedec0] border border-[#8d5b34] text-[#2f1f14] hover:bg-[#e5cfa4] shrink-0 cursor-pointer"
                        >
                          ซื้อ {def.buyPrice}G
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
