import React, { useState } from 'react';
import { Check, Crown, Eye, Glasses, Lock, Palette, Shirt, ShoppingBag, Sparkles } from 'lucide-react';
import {
  DEFAULT_OWNED_FASHION_IDS,
  FASHION_CATALOG,
  FASHION_COLOR_SWATCHES,
  isFashionUnlocked,
  type FashionItemDef,
  type FashionSlotCategory,
} from '../game/fashionCatalog';
import type {
  AccessoryStyle,
  AuraStyle,
  CharacterId,
  EyewearStyle,
  HatStyle,
  OutfitStyle,
} from '../game/types';
import type { HumanoidAnimState } from '../game3d/characterRig';
import { CharacterPreview3D } from './CharacterPreview3D';

interface FashionWardrobePanelProps {
  characterId: CharacterId;
  playerName: string;
  avatarColor: string;
  hatStyle: HatStyle;
  outfitStyle: OutfitStyle;
  accessory: AccessoryStyle;
  eyewear: EyewearStyle;
  aura: AuraStyle;
  ownedFashionIds?: string[];
  gold?: number;
  subLabel?: string;
  onChangeAppearance: (
    color: string,
    hatStyle: HatStyle,
    outfitStyle: OutfitStyle,
    accessory: AccessoryStyle,
    eyewear: EyewearStyle,
    aura: AuraStyle
  ) => void;
  onBuyFashion?: (fashionId: string) => void;
}

const CATEGORY_TABS: Array<{ id: FashionSlotCategory; label: string; icon: React.ReactNode }> = [
  { id: 'hat', label: 'หมวก & ผม', icon: <Crown className="w-3.5 h-3.5" /> },
  { id: 'outfit', label: 'ชุดแฟชั่น', icon: <Shirt className="w-3.5 h-3.5" /> },
  { id: 'eyewear', label: 'แว่นตา', icon: <Glasses className="w-3.5 h-3.5" /> },
  { id: 'accessory', label: 'ปีก & หลัง', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'aura', label: 'ออร่า', icon: <Sparkles className="w-3.5 h-3.5" /> },
];

const RARITY_STYLES: Record<
  FashionItemDef['rarity'],
  { label: string; badgeClass: string }
> = {
  starter: { label: 'พื้นฐาน', badgeClass: 'bg-[#e2e8f0] text-[#334155]' },
  cozy: { label: 'อบอุ่น', badgeClass: 'bg-[#dcfce7] text-[#166534]' },
  rare: { label: 'หายาก', badgeClass: 'bg-[#fce7f3] text-[#9d174d]' },
  legend: { label: 'ตำนาน', badgeClass: 'bg-[#fef3c7] text-[#92400e]' },
};

export const FashionWardrobePanel: React.FC<FashionWardrobePanelProps> = ({
  characterId,
  playerName,
  avatarColor,
  hatStyle,
  outfitStyle,
  accessory,
  eyewear,
  aura,
  ownedFashionIds = DEFAULT_OWNED_FASHION_IDS,
  gold,
  subLabel,
  onChangeAppearance,
  onBuyFashion,
}) => {
  const [activeTab, setActiveTab] = useState<FashionSlotCategory>('hat');
  const [previewPose, setPreviewPose] = useState<HumanoidAnimState>('idle');
  const [tryOnOverride, setTryOnOverride] = useState<Partial<{
    hatStyle: HatStyle;
    outfitStyle: OutfitStyle;
    accessory: AccessoryStyle;
    eyewear: EyewearStyle;
    aura: AuraStyle;
  }> | null>(null);

  const effectiveHat = tryOnOverride?.hatStyle ?? hatStyle;
  const effectiveOutfit = tryOnOverride?.outfitStyle ?? outfitStyle;
  const effectiveAccessory = tryOnOverride?.accessory ?? accessory;
  const effectiveEyewear = tryOnOverride?.eyewear ?? eyewear;
  const effectiveAura = tryOnOverride?.aura ?? aura;

  const isSelectedEquipped = (item: FashionItemDef): boolean => {
    if (item.category === 'hat') return hatStyle === item.styleValue;
    if (item.category === 'outfit') return outfitStyle === item.styleValue;
    if (item.category === 'eyewear') return eyewear === item.styleValue;
    if (item.category === 'accessory') return accessory === item.styleValue;
    return aura === item.styleValue;
  };

  const applyEquippedStyle = (category: FashionSlotCategory, styleValue: string) => {
    setTryOnOverride(null);
    onChangeAppearance(
      avatarColor,
      category === 'hat' ? (styleValue as HatStyle) : hatStyle,
      category === 'outfit' ? (styleValue as OutfitStyle) : outfitStyle,
      category === 'accessory' ? (styleValue as AccessoryStyle) : accessory,
      category === 'eyewear' ? (styleValue as EyewearStyle) : eyewear,
      category === 'aura' ? (styleValue as AuraStyle) : aura
    );
  };

  const handleTryOn = (item: FashionItemDef) => {
    const keyMap: Record<FashionSlotCategory, keyof NonNullable<typeof tryOnOverride>> = {
      hat: 'hatStyle',
      outfit: 'outfitStyle',
      eyewear: 'eyewear',
      accessory: 'accessory',
      aura: 'aura',
    };
    setTryOnOverride({ [keyMap[item.category]]: item.styleValue });
  };

  const itemsInTab = FASHION_CATALOG.filter((item) => item.category === activeTab);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      {/* Left: Live 3D Showcase */}
      <div className="md:col-span-5 p-3.5 rounded-xl bg-[#eedec0] border-2 border-[#8d5b34] flex flex-col items-center gap-2.5">
        <CharacterPreview3D
          characterId={characterId}
          avatarColor={avatarColor}
          hatStyle={effectiveHat}
          outfitStyle={effectiveOutfit}
          accessory={effectiveAccessory}
          eyewear={effectiveEyewear}
          aura={effectiveAura}
          animState={previewPose}
          className="w-full h-56 sm:h-64 rounded-xl border-2 border-[#5a3820] bg-gradient-to-b from-[#dbeafe] via-[#ecfccb] to-[#d9f99d] shadow-inner"
        />

        {tryOnOverride && (
          <div className="w-full px-2.5 py-1.5 rounded-lg bg-[#fef3c7] border border-[#d97706] flex items-center justify-between gap-2 text-[11px] text-[#92400e]">
            <span className="font-semibold truncate">กำลังลองใส่ตัวอย่าง 3D (ยังไม่ซื้อ)</span>
            <button
              type="button"
              onClick={() => setTryOnOverride(null)}
              className="px-2 py-0.5 rounded bg-[#d97706] text-white font-bold shrink-0 cursor-pointer"
            >
              คืนชุดเดิม
            </button>
          </div>
        )}

        {/* Pose Preview Toggle */}
        <div className="flex items-center gap-1 w-full justify-center">
          {(
            [
              { id: 'idle', label: 'ยืนนิ่ง' },
              { id: 'wave', label: 'โบกมือ' },
              { id: 'walk', label: 'เดินโชว์' },
            ] as const
          ).map((pose) => (
            <button
              key={pose.id}
              type="button"
              onClick={() => setPreviewPose(pose.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                previewPose === pose.id
                  ? 'bg-[#4d2c14] text-[#fde047] border-[#2c1708]'
                  : 'bg-[#fffaf0] text-[#5a3820] border-[#bfa074]'
              }`}
            >
              {pose.label}
            </button>
          ))}
        </div>

        <div className="text-center space-y-0.5">
          <div className="font-display text-base font-bold text-[#2f1f14]">
            {playerName || 'ต้นกล้า'} · {characterId === 'farmer_female' ? 'ชาวไร่หญิง' : 'ชาวไร่ชาย'}
          </div>
          {subLabel && <div className="text-[11px] text-[#6e4c2f]">{subLabel}</div>}
          <div className="text-[11px] font-semibold text-[#15803d]">
            ลากหมุนดู 360° · ซิงค์แฟชั่นในห้องออนไลน์ทันที
          </div>
        </div>
      </div>

      {/* Right: Color Swatches + Category Wardrobe & Boutique */}
      <div className="md:col-span-7 space-y-3">
        {/* Theme Accent Color Picker */}
        <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-xs sm:text-sm text-[#2f1f14] flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-[#d97706]" />
              <span>สีธีมแฟชั่น (หมวก · ผ้าพันคอ · โบว์ · สายคาด)</span>
            </h3>
            {typeof gold === 'number' && (
              <span className="px-2 py-0.5 rounded-full bg-[#fef3c7] border border-[#d97706] text-xs font-mono-num font-bold text-[#9a4d09]">
                {gold.toLocaleString()} G
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FASHION_COLOR_SWATCHES.map((c) => {
              const active = avatarColor.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  title={c.nameTh}
                  aria-label={`เลือกสี ${c.nameTh}`}
                  onClick={() =>
                    onChangeAppearance(c.hex, hatStyle, outfitStyle, accessory, eyewear, aura)
                  }
                  className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-transform ${
                    active ? 'border-[#2c1708] scale-110 ring-2 ring-[#f59e0b]' : 'border-[#8d5b34]'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {active && (
                    <Check
                      className={`w-3.5 h-3.5 ${
                        c.hex === '#f8fafc' || c.hex === '#eab308' ? 'text-[#2c1708]' : 'text-white'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#4d2c14]">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 min-w-[82px] flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === t.id
                  ? 'bg-[#e89b3c] text-[#2c1708]'
                  : 'text-[#f3e6cb] hover:bg-[#6e3d19]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Fashion Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[44vh] overflow-y-auto pixel-scroll pr-1">
          {itemsInTab.map((item) => {
            const unlocked = isFashionUnlocked(ownedFashionIds, item.category, item.styleValue);
            const equipped = isSelectedEquipped(item);
            const rarity = RARITY_STYLES[item.rarity];
            const canAfford = typeof gold === 'number' && gold >= item.priceGold;

            return (
              <div
                key={item.id}
                className={`p-2.5 rounded-xl border-2 flex flex-col justify-between gap-2 transition-colors ${
                  equipped
                    ? 'bg-[#fff7d6] border-[#d97706] shadow-sm'
                    : unlocked
                      ? 'bg-[#fffaf0] border-[#bfa074]'
                      : 'bg-[#f6ebd5] border-[#a88252]'
                }`}
              >
                <div className="flex items-start gap-2">
                  <span
                    className="w-7 h-7 rounded-lg border-2 border-[#5a3820] shrink-0 mt-0.5 flex items-center justify-center"
                    style={{ backgroundColor: item.previewColor }}
                  >
                    {!unlocked && <Lock className="w-3.5 h-3.5 text-white drop-shadow" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display font-bold text-xs text-[#2f1f14] truncate">
                        {item.nameTh}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${rarity.badgeClass}`}>
                        {rarity.label}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#6e4c2f] leading-snug mt-0.5">{item.descriptionTh}</p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => applyEquippedStyle(item.category, item.styleValue)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer flex items-center gap-1 ${
                        equipped
                          ? 'bg-[#15803d] text-white'
                          : 'wood-btn'
                      }`}
                    >
                      {equipped && <Check className="w-3 h-3" />}
                      <span>{equipped ? 'สวมใส่อยู่' : 'ใส่เลย'}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleTryOn(item)}
                        className="px-2 py-1 rounded-lg text-[11px] font-bold bg-[#fffaf0] border border-[#8d5b34] text-[#4d2c14] hover:bg-[#fff7d6] flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>ลองใส่</span>
                      </button>
                      {onBuyFashion && (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setTryOnOverride(null);
                            onBuyFashion(item.id);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                            canAfford
                              ? 'bg-[#d97706] hover:bg-[#b45309] text-white cursor-pointer'
                              : 'bg-[#cbd5e1] text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>{item.priceGold}G</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
