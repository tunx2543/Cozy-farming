import React, { useState } from 'react';
import { ArrowRightLeft, Backpack, Box, Shirt, X } from 'lucide-react';
import { ITEMS } from '../game/catalog';
import type {
  AccessoryStyle,
  CharacterId,
  HatStyle,
  InventorySlot,
  OutfitStyle,
  PlayerProgress,
} from '../game/types';
import { CharacterPreview3D } from './CharacterPreview3D';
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
  onChangeCharacter: (characterId: CharacterId) => void;
  onUpdateAppearance: (
    color: string,
    hatStyle: HatStyle,
    outfitStyle: OutfitStyle,
    accessory: AccessoryStyle
  ) => void;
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
  onChangeCharacter,
  onUpdateAppearance,
}) => {
  const [tab, setTab] = useState<'bag' | 'storage' | 'outfit'>(initialTab);
  const storageSlots: InventorySlot[] = player.storage || [];
  const hasLuckyHat =
    player.inventory.some((s) => s.itemId === 'lucky_hat' && s.quantity > 0) ||
    storageSlots.some((s) => s.itemId === 'lucky_hat' && s.quantity > 0);
  const currentCharacterId: CharacterId =
    player.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male';
  const currentHatStyle: HatStyle = player.hatStyle || 'straw';
  const currentOutfitStyle: OutfitStyle = player.outfitStyle || 'overalls';
  const currentAccessory: AccessoryStyle = player.accessory || 'none';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="กระเป๋า คลังเก็บของ และเครื่องแต่งกาย"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-bold">กระเป๋า คลังเก็บของ และชุดชาวไร่ 3D</h2>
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
                <span>แต่งตัว 3D</span>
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
              {/* Interactive 3D Character Showcase */}
              <div className="md:col-span-5 p-4 rounded-xl bg-[#eedec0] border-2 border-[#8d5b34] flex flex-col items-center justify-center gap-3">
                <CharacterPreview3D
                  characterId={currentCharacterId}
                  avatarColor={player.avatarColor}
                  hatStyle={currentHatStyle}
                  outfitStyle={currentOutfitStyle}
                  accessory={currentAccessory}
                  animState="idle"
                  className="w-full h-56 rounded-xl border-2 border-[#5a3820] bg-gradient-to-b from-[#dbeafe] via-[#ecfccb] to-[#d9f99d] shadow-inner"
                />
                <div className="text-center">
                  <div className="font-display text-lg font-bold text-[#2f1f14]">{player.playerName}</div>
                  <div className="text-xs text-[#6e4c2f]">
                    พลังสูงสุด {player.maxStamina} · บัวรดน้ำ Lv.{player.wateringCanLevel}
                  </div>
                  <div className="text-[11px] text-[#15803d] font-semibold mt-1">
                    ลากบนตัวละครเพื่อหมุนดู 360° · อัปเดตในฟาร์มทันที
                  </div>
                </div>
              </div>

              {/* Character Selector, Outfit Color, Style, Hat & Accessories */}
              <div className="md:col-span-7 space-y-3.5">
                <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-[#2f1f14]">เลือกตัวละคร 3D (ชาย / หญิง)</h3>
                    <span className="text-[10px] font-semibold text-[#15803d]">ไม่รีเซ็ตความคืบหน้าฟาร์ม</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeCharacter('farmer_male')}
                      className={`p-2 rounded-lg border-2 text-center font-display font-bold text-xs cursor-pointer ${
                        currentCharacterId === 'farmer_male'
                          ? 'bg-[#4d2c14] text-[#fde047] border-[#2c1708]'
                          : 'bg-[#f6ebd5] text-[#2f1f14] border-[#bfa074] hover:bg-[#fffdf7]'
                      }`}
                    >
                      ชาวไร่ชาย (Male)
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeCharacter('farmer_female')}
                      className={`p-2 rounded-lg border-2 text-center font-display font-bold text-xs cursor-pointer ${
                        currentCharacterId === 'farmer_female'
                          ? 'bg-[#9d174d] text-[#fdf2f8] border-[#500724]'
                          : 'bg-[#f6ebd5] text-[#2f1f14] border-[#bfa074] hover:bg-[#fdf2f8]'
                      }`}
                    >
                      ชาวไร่หญิง (Female)
                    </button>
                  </div>
                </div>

                {currentCharacterId === 'farmer_female' && (
                  <div className="p-3 rounded-xl bg-[#fdf2f8] border-2 border-[#f472b6] text-xs text-[#831843]">
                    ตัวละครชาวไร่หญิงใช้โมเดล 3D ทรงผม และชุดต้นฉบับอย่างสมบูรณ์
                    (การเปลี่ยนสีเสื้อและหมวกด้านล่างจะใช้สำหรับตัวละครชาวไร่ชาย)
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-2.5">
                  <h3 className="font-display font-bold text-sm text-[#2f1f14]">เปลี่ยนสีเสื้อผ้าชาวไร่</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {OUTFIT_COLORS.map((c) => {
                      const active = player.avatarColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() =>
                            onUpdateAppearance(c.hex, currentHatStyle, currentOutfitStyle, currentAccessory)
                          }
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

                {/* Outfit Style */}
                <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-2.5">
                  <h3 className="font-display font-bold text-sm text-[#2f1f14]">สไตล์ชุดแต่งกาย</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'overalls', label: 'ชุดเอี๊ยมฟาร์ม', desc: 'เอี๊ยมยีนส์คลาสสิก' },
                        { id: 'tunic', label: 'เสื้อลินินยาว', desc: 'สบายๆ สไตล์ชาวสวน' },
                        { id: 'vest', label: 'เสื้อกั๊กนักผจญภัย', desc: 'คล่องตัวกระฉับกระเฉง' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          onUpdateAppearance(player.avatarColor, currentHatStyle, st.id, currentAccessory)
                        }
                        className={`p-2 rounded-lg border-2 text-left cursor-pointer ${
                          currentOutfitStyle === st.id
                            ? 'bg-[#fff7d6] border-[#d97706]'
                            : 'bg-[#f6ebd5] border-[#bfa074]'
                        }`}
                      >
                        <div className="font-bold text-xs text-[#2f1f14]">{st.label}</div>
                        <div className="text-[10px] text-[#6e4c2f]">{st.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hat & Accessory */}
                <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-3">
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#2f1f14] mb-2">เลือกหมวก</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'straw', label: 'หมวกฟาง' },
                          { id: 'bandana', label: 'หมวกเข้าชุด' },
                          { id: 'lucky', label: hasLuckyHat ? 'นำโชค ♥' : 'หมวกนำโชค' },
                          { id: 'none', label: 'ไม่ใส่หมวก' },
                        ] as const
                      ).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() =>
                            onUpdateAppearance(player.avatarColor, h.id, currentOutfitStyle, currentAccessory)
                          }
                          className={`p-2 rounded-lg border-2 text-center font-bold text-xs cursor-pointer ${
                            currentHatStyle === h.id
                              ? 'bg-[#fff7d6] border-[#d97706]'
                              : 'bg-[#f6ebd5] border-[#bfa074]'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-sm text-[#2f1f14] mb-2">เครื่องประดับ</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'none', label: 'ไม่ใส่' },
                          { id: 'scarf', label: 'ผ้าพันคอ' },
                          { id: 'backpack', label: 'กระเป๋าเป้' },
                          { id: 'flower_pin', label: 'ดอกไม้ประดับ' },
                        ] as const
                      ).map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() =>
                            onUpdateAppearance(player.avatarColor, currentHatStyle, currentOutfitStyle, acc.id)
                          }
                          className={`p-2 rounded-lg border-2 text-center font-bold text-xs cursor-pointer ${
                            currentAccessory === acc.id
                              ? 'bg-[#fff7d6] border-[#d97706]'
                              : 'bg-[#f6ebd5] border-[#bfa074]'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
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
