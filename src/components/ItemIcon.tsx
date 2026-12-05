import React from 'react';
import {
  Apple,
  Armchair,
  BookOpen,
  Fish,
  Flower2,
  Gem,
  LampFloor,
  Mountain,
  Pickaxe,
  Soup,
  Utensils,
} from 'lucide-react';
import { ITEM_SPRITE_MAP, SPRITE_BASE } from '../game/assets';

interface ItemIconProps {
  itemId: string;
  size?: number;
  wateringCanLevel?: number;
  alt?: string;
  className?: string;
}

function FishingRodSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 20 L16 4" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M16 4 Q19 6 19 14" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 1" />
      <circle cx="19" cy="16" r="2.2" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1" />
      <circle cx="8" cy="15" r="2" fill="#d97706" stroke="#451a03" strokeWidth="1" />
    </svg>
  );
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  itemId,
  size = 24,
  wateringCanLevel = 1,
  alt = '',
  className = '',
}) => {
  const resolvedId =
    itemId === 'watering_can' && wateringCanLevel >= 2 ? 'watering_can_copper' : itemId;

  if (resolvedId === 'fishing_rod') {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
      >
        <FishingRodSvg size={size} />
      </span>
    );
  }

  if (resolvedId === 'pickaxe') {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-md bg-[#e2e8f0] text-[#334155] shrink-0 ${className}`}
      >
        <Pickaxe size={Math.round(size * 0.72)} />
      </span>
    );
  }

  if (
    resolvedId === 'stone_ore' ||
    resolvedId === 'copper_ore' ||
    resolvedId === 'iron_ore' ||
    resolvedId === 'gold_ore'
  ) {
    const styleMap: Record<string, string> = {
      stone_ore: 'bg-[#e2e8f0] text-[#475569]',
      copper_ore: 'bg-[#ffedd5] text-[#c2410c]',
      iron_ore: 'bg-[#dbeafe] text-[#1e40af]',
      gold_ore: 'bg-[#fef3c7] text-[#b45309]',
    };
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-md ${styleMap[resolvedId]} shrink-0 ${className}`}
      >
        <Mountain size={Math.round(size * 0.72)} />
      </span>
    );
  }

  if (
    resolvedId === 'amethyst_gem' ||
    resolvedId === 'emerald_gem' ||
    resolvedId === 'diamond_gem'
  ) {
    const gemMap: Record<string, string> = {
      amethyst_gem: 'bg-[#f3e8ff] text-[#7e22ce]',
      emerald_gem: 'bg-[#dcfce7] text-[#15803d]',
      diamond_gem: 'bg-[#cffafe] text-[#0891b2]',
    };
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-md ${gemMap[resolvedId]} shrink-0 ${className}`}
      >
        <Gem size={Math.round(size * 0.72)} />
      </span>
    );
  }

  if (resolvedId === 'apple') {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-md bg-[#fee2e2] text-[#dc2626] shrink-0 ${className}`}
      >
        <Apple size={Math.round(size * 0.72)} />
      </span>
    );
  }

  if (resolvedId === 'crucian_carp' || resolvedId === 'river_trout' || resolvedId === 'golden_koi') {
    const bg =
      resolvedId === 'golden_koi'
        ? 'bg-[#fef3c7] text-[#d97706]'
        : resolvedId === 'river_trout'
          ? 'bg-[#e0f2fe] text-[#0284c7]'
          : 'bg-[#f1f5f9] text-[#475569]';
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-md ${bg} shrink-0 ${className}`}
      >
        <Fish size={Math.round(size * 0.72)} />
      </span>
    );
  }

  if (
    resolvedId === 'grilled_fish' ||
    resolvedId === 'strawberry_pie' ||
    resolvedId === 'corn_soup' ||
    resolvedId === 'herb_omelet' ||
    resolvedId === 'moonflower_tea'
  ) {
    const isSoup = resolvedId === 'corn_soup' || resolvedId === 'moonflower_tea';
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-md bg-[#ffedd5] text-[#c2410c] shrink-0 ${className}`}
      >
        {isSoup ? <Soup size={Math.round(size * 0.72)} /> : <Utensils size={Math.round(size * 0.72)} />}
      </span>
    );
  }

  if (resolvedId.startsWith('furniture_')) {
    const iconSize = Math.round(size * 0.7);
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-md bg-[#fef3c7] text-[#78350f] shrink-0 ${className}`}
      >
        {resolvedId === 'furniture_lamp' ? (
          <LampFloor size={iconSize} />
        ) : resolvedId === 'furniture_bookshelf' ? (
          <BookOpen size={iconSize} />
        ) : resolvedId === 'furniture_plant' ? (
          <Flower2 size={iconSize} className="text-[#15803d]" />
        ) : (
          <Armchair size={iconSize} />
        )}
      </span>
    );
  }

  const src =
    ITEM_SPRITE_MAP[resolvedId] ||
    (itemId.startsWith('seed_') ? `${SPRITE_BASE}/item_seed_packet.png` : `${SPRITE_BASE}/item_hand.png`);

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      referrerPolicy="no-referrer"
      style={{ width: size, height: size }}
      className={`object-contain pixelated select-none shrink-0 ${className}`}
    />
  );
};
