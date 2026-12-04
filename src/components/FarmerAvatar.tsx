import React, { useEffect, useRef } from 'react';
import { SPRITE_BASE } from '../game/assets';
import { getCharacterSprite } from '../game/pixelSprites';
import type { HatStyle } from '../game/types';

interface FarmerAvatarProps {
  shirtColor: string;
  hatStyle: HatStyle;
  portraitOnly?: boolean;
  size?: number;
  className?: string;
}

export const FarmerAvatar: React.FC<FarmerAvatarProps> = ({
  shirtColor,
  hatStyle,
  portraitOnly = false,
  size = 56,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const paint = () => {
      if (cancelled) return;
      const sp = getCharacterSprite(
        'ui_preview',
        shirtColor,
        '#f59e0b',
        '#4d2c14',
        0,
        'down',
        'idle',
        hatStyle
      );
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      if (sp.width > 64) {
        if (portraitOnly) {
          const cropH = Math.floor(sp.height * 0.62);
          ctx.drawImage(sp, 0, 0, sp.width, cropH, 2, 2, canvas.width - 4, canvas.height - 4);
        } else {
          const aspect = sp.width / sp.height;
          const dw = Math.min(canvas.width - 4, Math.round((canvas.height - 4) * aspect));
          const dh = Math.round(dw / aspect);
          const dx = Math.floor((canvas.width - dw) / 2);
          const dy = Math.floor((canvas.height - dh) / 2);
          ctx.drawImage(sp, dx, dy, dw, dh);
        }
        return true;
      }
      return false;
    };

    if (!paint()) {
      const img = new Image();
      img.src = `${SPRITE_BASE}/farmer_down_idle.png`;
      img.onload = () => {
        paint();
      };
    }

    return () => {
      cancelled = true;
    };
  }, [shirtColor, hatStyle, portraitOnly, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`pixelated block ${className}`}
      aria-hidden="true"
    />
  );
};
