import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCw, Sofa, Trash2, X } from 'lucide-react';
import { FURNITURE_CATALOG, ITEMS } from '../game/catalog';
import type { FurnitureKind, PlacedFurniture, PlayerProgress } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface HouseDecorModalProps {
  player: PlayerProgress;
  onClose: () => void;
  onPlaceFurniture: (kind: FurnitureKind, itemId: string) => void;
  onMoveFurniture: (id: string, dx: number, dz: number) => void;
  onRotateFurniture: (id: string) => void;
  onRemoveFurniture: (id: string) => void;
}

export const HouseDecorModal: React.FC<HouseDecorModalProps> = ({
  player,
  onClose,
  onPlaceFurniture,
  onMoveFurniture,
  onRotateFurniture,
  onRemoveFurniture,
}) => {
  const placed: PlacedFurniture[] = player.furniture || [];
  const ownedFurnitureItems = player.inventory.filter((s) => {
    const def = ITEMS[s.itemId];
    return s.quantity > 0 && def?.category === 'furniture' && def.furnitureKind;
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ตกแต่งเฟอร์นิเจอร์ในบ้านไร่"
    >
      <div className="wood-panel w-full max-w-3xl max-h-[86vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex items-center gap-2">
            <Sofa className="w-5 h-5 text-[#fde047]" />
            <h2 className="font-display text-lg font-bold">จัดวางเฟอร์นิเจอร์ภายในบ้านไร่ 3D</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างตกแต่งบ้าน"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll space-y-4">
          {/* Place from bag */}
          <div className="p-4 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-2.5">
            <h3 className="font-display font-bold text-sm text-[#2f1f14]">
              เฟอร์นิเจอร์ในกระเป๋าของคุณ (ซื้อเพิ่มได้ที่ร้านลุงสมชาย)
            </h3>
            {ownedFurnitureItems.length === 0 ? (
              <p className="text-xs text-[#6e4c2f]">
                ยังไม่มีเฟอร์นิเจอร์ในกระเป๋า ลองซื้อโซฟา โต๊ะอาหาร โคมไฟ หรือตู้หนังสือจากร้านลุงสมชายมาวางตกแต่งห้องได้เลย
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ownedFurnitureItems.map((slot) => {
                  const def = ITEMS[slot.itemId]!;
                  return (
                    <div
                      key={slot.itemId}
                      className="p-2.5 rounded-lg bg-[#fffaf0] border border-[#8d5b34] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon itemId={slot.itemId} size={26} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2f1f14] truncate">
                            {def.nameTh} <span className="font-mono-num">x{slot.quantity}</span>
                          </div>
                          <div className="text-[10px] text-[#6e4c2f] truncate">{def.descriptionTh}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onPlaceFurniture(def.furnitureKind!, slot.itemId)}
                        className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0"
                      >
                        วางในห้อง
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Placed list */}
          <div className="space-y-2.5">
            <h3 className="font-display font-bold text-sm text-[#2f1f14]">
              เฟอร์นิเจอร์ที่จัดวางอยู่ในบ้าน ({placed.length} ชิ้น)
            </h3>
            {placed.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#fffaf0] border border-[#c89e64] text-center text-xs text-[#754f2f]">
                ยังไม่มีเฟอร์นิเจอร์เพิ่มเติมในห้อง
              </div>
            ) : (
              <div className="space-y-2">
                {placed.map((item) => {
                  const meta = FURNITURE_CATALOG[item.kind];
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon itemId={meta?.itemId || 'furniture_sofa'} size={28} />
                        <div>
                          <div className="font-display font-bold text-sm text-[#2f1f14]">
                            {meta?.nameTh || item.kind}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#6e4c2f]">
                            พิกัด ({item.x.toFixed(1)}, {item.z.toFixed(1)}) · หมุน{' '}
                            {Math.round((item.rotation * 180) / Math.PI)}°
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMoveFurniture(item.id, -0.7, 0)}
                          aria-label="เลื่อนซ้าย"
                          className="p-1.5 rounded-lg bg-[#eedec0] border border-[#8d5b34] hover:bg-[#e5cfa4] cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveFurniture(item.id, 0.7, 0)}
                          aria-label="เลื่อนขวา"
                          className="p-1.5 rounded-lg bg-[#eedec0] border border-[#8d5b34] hover:bg-[#e5cfa4] cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveFurniture(item.id, 0, -0.7)}
                          aria-label="เลื่อนขึ้น"
                          className="p-1.5 rounded-lg bg-[#eedec0] border border-[#8d5b34] hover:bg-[#e5cfa4] cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveFurniture(item.id, 0, 0.7)}
                          aria-label="เลื่อนลง"
                          className="p-1.5 rounded-lg bg-[#eedec0] border border-[#8d5b34] hover:bg-[#e5cfa4] cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRotateFurniture(item.id)}
                          aria-label="หมุน 90 องศา"
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#eedec0] border border-[#8d5b34] hover:bg-[#e5cfa4] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>หมุน</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFurniture(item.id)}
                          aria-label="เก็บเข้ากระเป๋า"
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#fee2e2] border border-[#ef4444] text-[#991b1b] hover:bg-[#fecaca] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>เก็บ</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
