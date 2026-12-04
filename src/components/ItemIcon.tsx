import React from 'react';
import { ITEM_SPRITE_MAP, SPRITE_BASE } from '../game/assets';

interface ItemIconProps {
  itemId: string;
  size?: number;
  wateringCanLevel?: number;
  alt?: string;
  className?: string;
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
