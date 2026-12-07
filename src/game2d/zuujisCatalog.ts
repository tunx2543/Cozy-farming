import type { Season, WorldMapId } from '../game/types';

const ROOT = '/assets/2d/zuujis';

export type PaintedNatureKind =
  | 'birch'
  | 'bush'
  | 'fruit-tree'
  | 'hedge'
  | 'maple'
  | 'oak'
  | 'pine';

export type PaintedBuildingKind =
  | 'allotments'
  | 'bakery'
  | 'barn'
  | 'bee_meadow'
  | 'boathouse'
  | 'clinic'
  | 'compost'
  | 'community_centre'
  | 'cottage'
  | 'fish'
  | 'greenhouse'
  | 'homestead'
  | 'library'
  | 'market'
  | 'orchard'
  | 'park'
  | 'reedbed'
  | 'repair_shop'
  | 'waterworks'
  | 'wind';

export type PaintedPeopleAction = 'walk' | 'away' | 'roll' | 'cast' | 'work';
export type PaintedTownTime = 'day' | 'night' | 'winter';
export type ParallaxSceneId = 'meadow-day' | 'forest-dusk' | 'desert-noon' | 'snow-mountains' | 'city-night';

export interface ParallaxLayer {
  src: string;
  speed: number;
}

export interface SpriteSheetLayout {
  src: string;
  columns: number;
  rows: number;
  frameWidth: number;
  frameHeight: number;
  footY: number;
}

const NATURE_KINDS: PaintedNatureKind[] = [
  'birch', 'bush', 'fruit-tree', 'hedge', 'maple', 'oak', 'pine',
];

export function getPaintedNatureSprite(
  kind: PaintedNatureKind,
  season: Season
): string {
  if (!NATURE_KINDS.includes(kind)) {
    throw new Error(`Unknown painted nature sprite: ${kind}`);
  }
  return `${ROOT}/nature/painted/${kind}-${season}.webp`;
}

const BUILDING_LEVELS: Record<PaintedBuildingKind, readonly number[]> = {
  allotments: [1],
  bakery: [1],
  barn: [1, 2, 3],
  bee_meadow: [1],
  boathouse: [1, 2, 3],
  clinic: [1],
  compost: [1],
  community_centre: [1],
  cottage: [1, 2, 3],
  fish: [1],
  greenhouse: [1, 2, 3],
  homestead: [1],
  library: [1],
  market: [1, 2, 3],
  orchard: [1],
  park: [1],
  reedbed: [1],
  repair_shop: [1],
  waterworks: [1],
  wind: [1],
};

export function getPaintedBuildingSprite(
  kind: PaintedBuildingKind,
  requestedLevel = 1
): string {
  const levels = BUILDING_LEVELS[kind];
  const level = levels.includes(requestedLevel)
    ? requestedLevel
    : levels[levels.length - 1];
  return `${ROOT}/buildings/city/${kind}-${level}.webp`;
}

export function getPaintedWindmillFrame(frame: number): string {
  const safeFrame = ((Math.floor(frame) - 1) % 12 + 12) % 12 + 1;
  return `${ROOT}/buildings/city/animated-windmill/wind-1-${String(safeFrame).padStart(2, '0')}.webp`;
}

const PEOPLE_LAYOUTS: Record<PaintedPeopleAction, Omit<SpriteSheetLayout, 'src'>> = {
  walk: { columns: 6, rows: 6, frameWidth: 107, frameHeight: 128, footY: 125 },
  away: { columns: 6, rows: 6, frameWidth: 107, frameHeight: 128, footY: 125 },
  roll: { columns: 6, rows: 1, frameWidth: 107, frameHeight: 128, footY: 125 },
  cast: { columns: 6, rows: 2, frameWidth: 85, frameHeight: 128, footY: 125 },
  work: { columns: 3, rows: 2, frameWidth: 167, frameHeight: 128, footY: 125 },
};

export function getPaintedPeopleSheet(action: PaintedPeopleAction): SpriteSheetLayout {
  return {
    src: `${ROOT}/people/painted/${action}.webp`,
    ...PEOPLE_LAYOUTS[action],
  };
}

export type PaintedPropKind =
  | 'bench'
  | 'bike-rack'
  | 'bin'
  | 'compost-heap'
  | 'crane'
  | 'picnic-table'
  | 'rubble'
  | 'scaffold'
  | 'streetlamp';

export function getPaintedPropSprite(kind: PaintedPropKind): string {
  return `${ROOT}/props/painted/${kind}.webp`;
}

const PARALLAX_SPEEDS = [0, 0.22, 0.55, 0.8, 1] as const;

export function getParallaxLayers(scene: ParallaxSceneId): ParallaxLayer[] {
  return PARALLAX_SPEEDS.map((speed, index) => ({
    src: `${ROOT}/backgrounds/${scene}/${index + 1}.png`,
    speed,
  }));
}

export function getPaintedTownPanorama(time: PaintedTownTime): string {
  return `${ROOT}/backgrounds/town/town-${time}.webp`;
}

const REGION_SCENES: Partial<Record<WorldMapId, ParallaxSceneId>> = {
  meadow: 'meadow-day',
  willowbrook: 'meadow-day',
  whisperwood: 'forest-dusk',
  mountain_pass: 'snow-mountains',
  frostpeak: 'snow-mountains',
  ice_cavern: 'snow-mountains',
  moonlake: 'forest-dusk',
  goldenfield: 'meadow-day',
  sakura_ridge: 'meadow-day',
  lavender_vale: 'meadow-day',
  suncoast: 'desert-noon',
  starlight_island: 'desert-noon',
  crystal_cave: 'forest-dusk',
  azure_grotto: 'forest-dusk',
  deep_cavern: 'forest-dusk',
};

export function getRegionParallaxScene(mapId: WorldMapId): ParallaxSceneId | null {
  return REGION_SCENES[mapId] ?? null;
}

export const ZUUJIS_PAINTED_ASSET_ROOT = ROOT;

export type PaintedUiIcon =
  | 'air' | 'autumn' | 'cleanwater' | 'chat' | 'close' | 'day' | 'fire'
  | 'food' | 'goto' | 'hands' | 'health' | 'heat' | 'help' | 'households'
  | 'inventory' | 'journal' | 'land' | 'manure' | 'materials' | 'move'
  | 'night' | 'nutrients' | 'pause' | 'play' | 'power' | 'progress' | 'rain'
  | 'ready' | 'road' | 'school' | 'soil' | 'spring' | 'summer' | 'talk'
  | 'test' | 'university' | 'upgrade' | 'warning' | 'water' | 'winter';

export function getPaintedUiIcon(icon: PaintedUiIcon): string {
  return `${ROOT}/ui-icons/${icon}.webp`;
}

export type PaintedVehicle =
  | 'barge'
  | 'bus'
  | 'cargo-bike'
  | 'fishing-boat'
  | 'handcart'
  | 'rowboat'
  | 'tractor'
  | 'tram'
  | 'truck';

export function getPaintedVehicleSprite(
  vehicle: PaintedVehicle,
  state: 'present' | 'away' = 'present'
): string {
  const suffix = state === 'away' ? '-away' : '';
  return `${ROOT}/vehicles/${vehicle}${suffix}.webp`;
}

export function getPaintedMenuArt(time: PaintedTownTime = 'day'): string {
  if (time === 'day') return `${ROOT}/menu/menu/menu-hero.webp`;
  if (time === 'night') return `${ROOT}/menu/menu/menu-hero-night.webp`;
  return `${ROOT}/menu/menu/menu-hero-winter.webp`;
}

export function getPaintedMenuLogo(): string {
  return `${ROOT}/menu/menu/logo.webp`;
}
