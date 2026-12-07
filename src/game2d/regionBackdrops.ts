import type { WorldMapId } from '../game/types';

export interface RegionBackdrop {
  src: string;
  fit: 'cover';
  position: string;
  parallax: number;
  overlay: string;
}

/**
 * Original CC0 painted backgrounds imported with adjacent SOURCE.md/LICENSE.txt.
 * These are atmosphere layers only; walkable tiles and collision always come
 * from worldLayouts and are rendered independently.
 */
const REGION_BACKDROPS: Partial<Record<WorldMapId, RegionBackdrop>> = {
  mountain_pass: {
    src: '/assets/2d/backgrounds/landscapes/coldmountain.png',
    fit: 'cover',
    position: 'center 42%',
    parallax: 0.16,
    overlay: 'rgba(42, 58, 65, 0.10)',
  },
  frostpeak: {
    src: '/assets/2d/backgrounds/landscapes/coldmountain.png',
    fit: 'cover',
    position: 'center 38%',
    parallax: 0.12,
    overlay: 'rgba(73, 103, 122, 0.08)',
  },
  ice_cavern: {
    src: '/assets/2d/backgrounds/landscapes/coldmountain.png',
    fit: 'cover',
    position: 'center 56%',
    parallax: 0.08,
    overlay: 'rgba(28, 65, 88, 0.22)',
  },
  whisperwood: {
    src: '/assets/2d/backgrounds/landscapes/sunsetintheswamp.png',
    fit: 'cover',
    position: 'center 52%',
    parallax: 0.18,
    overlay: 'rgba(40, 55, 40, 0.16)',
  },
  moonlake: {
    src: '/assets/2d/backgrounds/landscapes/sunsetintheswamp.png',
    fit: 'cover',
    position: 'center 44%',
    parallax: 0.14,
    overlay: 'rgba(37, 56, 76, 0.18)',
  },
};

export function getRegionBackdrop(mapId: WorldMapId): RegionBackdrop | null {
  return REGION_BACKDROPS[mapId] ?? null;
}
