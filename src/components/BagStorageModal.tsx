import React, { useState } from 'react';
import { ArrowRightLeft, Backpack, Box, Shirt, X } from 'lucide-react';
import { ITEMS } from '../game/catalog';
import type { HatStyle, InventorySlot, PlayerProgress } from '../game/types';
import { FarmerAvatar } from './FarmerAvatar';
import { ItemIcon } from './ItemIcon';

interface BagStorageModalProps {
  initialTab?: 'bag' | 'storage' | 'outfit';
  player: PlayerProgress;
  onClose: () => void;
  onSelectHotbar: (index: number) => void;
  onEquipToHotbar: (itemId: string) => void;
  onEatItem: (itemId: string) => void;
  onDepositToStorage: (itemId: string, qty: number) => void;
  onWithdrawFromStorage: (itemId: string, qty: number) => void;
  onUpdateAppearance: (color: string, hatStyle: HatStyle) => void;
}

const OUTFIT_COLORS = [
  { hex: '#e05646', name: 'แดงชาวไร่' },
  { hex: '#3b82f6', name: 'ฟ้าท้องฟ้า' },
  { hex: '#10b981', name: 'เขียวมรกต' },
  { hex: '#d97706', name: 'ส้มอำพัน' },
  { hex: '#8b5cf6', name: 'ม่วงลาเวนเดอร์' },
  { hex: '#ec4899', name: 'ชมพูซากุระ' },
];

export const BagStorageModal: React.FC<BagStorageModalProps> = ({
  initialTab = 'bag',
  player,
  onClose,
  onSelectHotbar,
  onEquipToHotbar,
  onEatItem,
  onDepositToStorage,
  onWithdrawFromStorage,
  onUpdateAppearance,
}) => {
  const [tab, setTab] = useState<'bag' | 'storage' | 'outfit'>(initialTab);
  const storageSlots: InventorySlot[] = player.storage || [];
  const hasLuckyHat = player.inventory.some((s) => s.itemId === 'lucky_hat' && s.quantity > 0) ||
    storageSlots.some((s) => s.itemId === 'lucky_hat' && s.quantity > 0);
  const currentHatStyle: HatStyle = player.hatStyle || 'straw';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="กระเป๋า คลังเก็บของ และเครื่องแต่งกาย"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-bold">กระเป๋า คลังเก็บของ และชุดชาวไร่</h2>
            <div className="flex items-center gap-1 p-0.5 bg-[#2d180a] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('bag')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'bag' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                <Backpack className="w-3.5 h-3.5" />
                <span>กระเป๋า ({player.inventory.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('storage')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'storage' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>คลังเก็บของ ({storageSlots.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('outfit')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'outfit' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                <Shirt className="w-3.5 h-3.5" />
                <span>ชุดและอุปกรณ์</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างกระเป๋า"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll flex-1 space-y-4">
          {tab === 'bag' && (
            <>
              <p className="text-xs text-[#6e4c2f]">
                ช่อง 1–9 แสดงบนแถบลัดด้านล่างหน้าจอ กด “ถือใช้งาน” เพื่อสลับไอเทมมาไว้บนแถบลัด หรือ “เก็บเข้าคลัง” เพื่อประหยัดพื้นที่
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {player.inventory.map((slot, idx) => {
                  const def = ITEMS[slot.itemId];
                  if (!def) return null;
                  const inHotbar = idx < 9;
                  const isActive = idx === player.hotbarSelection;
                  return (
                    <div
                      key={slot.itemId}
                      className={`p-3 rounded-lg border-2 flex flex-col justify-between gap-2.5 ${
                        isActive
                          ? 'bg-[#fff7d6] border-[#d97706]'
                          : 'bg-[#fffaf0] border-[#8d5b34]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="p-2 rounded-lg bg-[#eedec0] border border-[#b58b57] shrink-0">
                          <ItemIcon
                            itemId={slot.itemId}
                            size={30}
                            wateringCanLevel={player.wateringCanLevel}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display font-bold text-sm text-[#2f1f14] truncate">
                              {def.nameTh}
                            </span>
                            {def.category !== 'tool' && (
                              <span className="text-xs font-mono-num font-bold text-[#9a4d09]">
                                x{slot.quantity}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6e4c2f] mt-0.5">{def.descriptionTh}</p>
                          {inHotbar && (
                            <span className="inline-block mt-1 text-[10px] font-mono-num font-bold text-[#15803d]">
                              แถบลัดช่อง [{idx + 1}] {isActive ? '· กำลังถือ' : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (inHotbar) {
                              onSelectHotbar(idx);
                            } else {
                              onEquipToHotbar(slot.itemId);
                            }
                          }}
                          className="wood-btn px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer"
                        >
                          {isActive ? 'ถืออยู่' : 'ถือใช้งาน'}
                        </button>
                        {def.staminaRestore && slot.quantity > 0 && (
                          <button
                            type="button"
                            onClick={() => onEatItem(slot.itemId)}
                            className="px-2.5 py-1 rounded text-[11px] font-bold bg-[#15803d] text-white hover:bg-[#166534] cursor-pointer"
                          >
                            กิน (+{def.staminaRestore})
                          </button>
                        )}
                        {def.category !== 'tool' && slot.quantity > 0 && (
                          <button
                            type="button"
                            onClick={() => onDepositToStorage(slot.itemId, 1)}
                            className="px-2.5 py-1 rounded text-[11px] font-bold bg-[#eedec0] border border-[#8d5b34] text-[#2f1f14] hover:bg-[#e5cfa4] cursor-pointer"
                          >
                            เก็บเข้าคลัง
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'storage' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Farm Storage Chest */}
              <div className="p-4 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-[#2f1f14]">
                    หีบคลังเก็บของฟาร์ม ({storageSlots.length} รายการ)
                  </h3>
                  <ArrowRightLeft className="w-4 h-4 text-[#8d5b34]" />
                </div>
                {storageSlots.length === 0 ? (
                  <p className="text-xs text-[#754f2f] py-6 text-center">
                    คลังเก็บของยังว่างเปล่า เลือกไอเทมจากกระเป๋าด้านขวาเพื่อฝากเก็บไว้ใช้ฤดูถัดไป
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[48vh] overflow-y-auto pixel-scroll pr-1">
                    {storageSlots.map((slot) => {
                      const def = ITEMS[slot.itemId];
                      if (!def) return null;
                      return (
                        <div
                          key={slot.itemId}
                          className="p-2.5 rounded-lg bg-[#f6ebd5] border border-[#b58b57] flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ItemIcon itemId={slot.itemId} size={26} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#2f1f14] truncate">{def.nameTh}</div>
                              <div className="text-[11px] font-mono-num text-[#6e4c2f]">จำนวน {slot.quantity}</div>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onWithdrawFromStorage(slot.itemId, 1)}
                              className="wood-btn px-2 py-1 rounded text-[11px] font-bold cursor-pointer"
                            >
                              เบิก 1
                            </button>
                            {slot.quantity > 1 && (
                              <button
                                type="button"
                                onClick={() => onWithdrawFromStorage(slot.itemId, slot.quantity)}
                                className="px-2 py-1 rounded text-[11px] font-bold bg-[#eedec0] border border-[#8d5b34] text-[#2f1f14] cursor-pointer"
                              >
                                ทั้งหมด
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bag -> Storage Transfer */}
              <div className="p-4 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-3">
                <h3 className="font-display font-bold text-base text-[#2f1f14]">ฝากไอเทมจากกระเป๋าเข้าคลัง</h3>
                <div className="space-y-2 max-h-[48vh] overflow-y-auto pixel-scroll pr-1">
                  {player.inventory
                    .filter((s) => ITEMS[s.itemId]?.category !== 'tool' && s.quantity > 0)
                    .map((slot) => {
                      const def = ITEMS[slot.itemId]!;
                      return (
                        <div
                          key={slot.itemId}
                          className="p-2.5 rounded-lg bg-[#fffaf0] border border-[#b58b57] flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ItemIcon itemId={slot.itemId} size={26} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#2f1f14] truncate">{def.nameTh}</div>
                              <div className="text-[11px] font-mono-num text-[#6e4c2f]">ในกระเป๋า {slot.quantity}</div>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onDepositToStorage(slot.itemId, 1)}
                              className="wood-btn px-2 py-1 rounded text-[11px] font-bold cursor-pointer"
                            >
                              ฝาก 1
                            </button>
                            {slot.quantity > 1 && (
                              <button
                                type="button"
                                onClick={() => onDepositToStorage(slot.itemId, slot.quantity)}
                                className="px-2 py-1 rounded text-[11px] font-bold bg-[#eedec0] border border-[#8d5b34] text-[#2f1f14] cursor-pointer"
                              >
                                ทั้งหมด
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {tab === 'outfit' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Live Character Showcase */}
              <div className="md:col-span-5 p-4 rounded-xl bg-[#eedec0] border-2 border-[#8d5b34] flex flex-col items-center justify-center gap-3">
                <div
                  className="w-32 h-32 rounded-xl border-2 border-[#5a3820] flex items-center justify-center shadow-inner"
                  style={{ backgroundColor: `${player.avatarColor}22` }}
                >
                  <FarmerAvatar
                    shirtColor={player.avatarColor}
                    hatStyle={currentHatStyle}
                    size={108}
                  />
                </div>
                <div className="text-center">
                  <div className="font-display text-lg font-bold text-[#2f1f14]">{player.playerName}</div>
                  <div className="text-xs text-[#6e4c2f]">
                    พลังสูงสุด {player.maxStamina} · บัวรดน้ำ Lv.{player.wateringCanLevel}
                  </div>
                </div>
              </div>

              {/* Outfit Color, Hat Style & Active Tools */}
              <div className="md:col-span-7 space-y-4">
                <div className="p-4 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-3">
                  <h3 className="font-display font-bold text-sm text-[#2f1f14]">เปลี่ยนสีเสื้อผ้าชาวไร่</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {OUTFIT_COLORS.map((c) => {
                      const active = player.avatarColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => onUpdateAppearance(c.hex, currentHatStyle)}
                          className={`flex items-center gap-2 p-2 rounded-lg border-2 text-xs font-semibold cursor-pointer ${
                            active
                              ? 'bg-[#fff7d6] border-[#d97706]'
                              : 'bg-[#f6ebd5] border-[#bfa074] hover:bg-[#fffdf7]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-sm border border-[#2c1708] shrink-0"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span className="truncate">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-3">
                  <h3 className="font-display font-bold text-sm text-[#2f1f14]">เลือกหมวกและเครื่องประดับ</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateAppearance(player.avatarColor, 'straw')}
                      className={`p-2.5 rounded-lg border-2 text-left cursor-pointer ${
                        currentHatStyle === 'straw'
                          ? 'bg-[#fff7d6] border-[#d97706]'
                          : 'bg-[#f6ebd5] border-[#bfa074]'
                      }`}
                    >
                      <div className="font-bold text-xs text-[#2f1f14]">หมวกฟางคลาสสิก</div>
                      <div className="text-[11px] text-[#6e4c2f]">ชุดมาตรฐานหุบเขาแสงตะวัน</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateAppearance(player.avatarColor, 'bandana')}
                      className={`p-2.5 rounded-lg border-2 text-left cursor-pointer ${
                        currentHatStyle === 'bandana'
                          ? 'bg-[#fff7d6] border-[#d97706]'
                          : 'bg-[#f6ebd5] border-[#bfa074]'
                      }`}
                    >
                      <div className="font-bold text-xs text-[#2f1f14]">หมวกสีเข้าชุด</div>
                      <div className="text-[11px] text-[#6e4c2f]">ย้อมสีหมวกเข้ากับสีเสื้อ</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateAppearance(player.avatarColor, 'lucky')}
                      className={`p-2.5 rounded-lg border-2 text-left cursor-pointer ${
                        currentHatStyle === 'lucky'
                          ? 'bg-[#fff7d6] border-[#d97706]'
                          : 'bg-[#f6ebd5] border-[#bfa074]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <ItemIcon itemId="lucky_hat" size={18} />
                        <span className="font-bold text-xs text-[#2f1f14]">หมวกนำโชค</span>
                      </div>
                      <div className="text-[11px] text-[#15803d]">
                        {hasLuckyHat ? 'ปลดล็อกแล้ว' : 'สวมใส่ลุคสีเขียวมงคล'}
                      </div>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34]">
                  <h3 className="font-display font-bold text-sm text-[#2f1f14] mb-2">เครื่องมือทำฟาร์มที่สวมใส่</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-lg bg-[#eedec0] border border-[#b58b57] flex items-center gap-2">
                      <ItemIcon itemId="hoe" size={26} />
                      <div className="text-xs font-bold text-[#2f1f14]">จอบ Lv.1</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#eedec0] border border-[#b58b57] flex items-center gap-2">
                      <ItemIcon itemId="watering_can" size={26} wateringCanLevel={player.wateringCanLevel} />
                      <div className="text-xs font-bold text-[#2f1f14]">
                        บัวรดน้ำ Lv.{player.wateringCanLevel}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#eedec0] border border-[#b58b57] flex items-center gap-2">
                      <ItemIcon itemId="hand" size={26} />
                      <div className="text-xs font-bold text-[#2f1f14]">ตะกร้าเก็บเกี่ยว</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
