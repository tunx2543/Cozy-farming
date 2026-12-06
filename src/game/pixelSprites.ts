import { ITEM_SPRITE_MAP, SPRITE_BASE } from './assets';
import type { AnimalKind, GadgetType, HatStyle, Season, WorldMapId } from './types';

export type CharacterActionState = 'idle' | 'walk' | 'run' | 'hoe' | 'water' | 'harvest';

const imageRegistry = new Map<string, HTMLImageElement>();
const spriteCache = new Map<string, HTMLCanvasElement>();
const swapVersionMap = new Map<string, number>();

function loadPng(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageRegistry.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = url;
    imageRegistry.set(url, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function preloadAllGameSprites(): void {
  if (typeof Image === 'undefined') return;
  const urls = new Set<string>([
    // Villagers
    `${SPRITE_BASE}/villager_hana.png`,
    `${SPRITE_BASE}/villager_lila.png`,
    `${SPRITE_BASE}/villager_mina.png`,
    `${SPRITE_BASE}/villager_somchai.png`,
    // Ground tiles & props
    `${SPRITE_BASE}/tile_grass.png`,
    `${SPRITE_BASE}/tile_grass_flower.png`,
    `${SPRITE_BASE}/tile_soil_tilled.png`,
    `${SPRITE_BASE}/tile_soil_watered.png`,
    `${SPRITE_BASE}/tile_path.png`,
    `${SPRITE_BASE}/tile_plaza.png`,
    `${SPRITE_BASE}/tile_water.png`,
    `${SPRITE_BASE}/tile_pond.png`,
    `${SPRITE_BASE}/tile_waterfall.png`,
    `${SPRITE_BASE}/prop_rock.png`,
    `${SPRITE_BASE}/prop_bridge.png`,
    // Trees & props
    `${SPRITE_BASE}/tree_sakura.png`,
    `${SPRITE_BASE}/tree_apple.png`,
    `${SPRITE_BASE}/tree_willow.png`,
    `${SPRITE_BASE}/tree_oak.png`,
    `${SPRITE_BASE}/tree_maple.png`,
    `${SPRITE_BASE}/tree_pine.png`,
    `${SPRITE_BASE}/tree_palm.png`,
    `${SPRITE_BASE}/prop_bush.png`,
    `${SPRITE_BASE}/prop_flowers.png`,
    `${SPRITE_BASE}/prop_flowers_pink.png`,
    `${SPRITE_BASE}/prop_flower_bed_fenced.png`,
    `${SPRITE_BASE}/prop_fence.png`,
    `${SPRITE_BASE}/prop_fence_gate.png`,
    `${SPRITE_BASE}/prop_well.png`,
    `${SPRITE_BASE}/prop_hay.png`,
    `${SPRITE_BASE}/prop_hay_crate.png`,
    `${SPRITE_BASE}/prop_hay_cart.png`,
    `${SPRITE_BASE}/prop_barrel.png`,
    `${SPRITE_BASE}/prop_chest.png`,
    `${SPRITE_BASE}/prop_crate.png`,
    `${SPRITE_BASE}/prop_lamp.png`,
    `${SPRITE_BASE}/prop_clothesline.png`,
    `${SPRITE_BASE}/prop_market_stall.png`,
    `${SPRITE_BASE}/prop_notice_board.png`,
    `${SPRITE_BASE}/prop_bench.png`,
    `${SPRITE_BASE}/prop_mailbox.png`,
    `${SPRITE_BASE}/prop_signpost.png`,
    `${SPRITE_BASE}/gadget_sprinkler.png`,
    `${SPRITE_BASE}/gadget_scarecrow.png`,
    `${SPRITE_BASE}/gadget_greenhouse.png`,
    // Buildings
    `${SPRITE_BASE}/building_farmhouse.png`,
    `${SPRITE_BASE}/building_barn.png`,
    `${SPRITE_BASE}/building_shop.png`,
    `${SPRITE_BASE}/building_windmill.png`,
    `${SPRITE_BASE}/building_guild_market.png`,
    `${SPRITE_BASE}/building_fountain.png`,
    `${SPRITE_BASE}/building_shipping_bin.png`,
    // Farmer frames
    `${SPRITE_BASE}/farmer_down_idle.png`,
    `${SPRITE_BASE}/farmer_down_walk1.png`,
    `${SPRITE_BASE}/farmer_down_walk2.png`,
    `${SPRITE_BASE}/farmer_up_idle.png`,
    `${SPRITE_BASE}/farmer_up_walk1.png`,
    `${SPRITE_BASE}/farmer_up_walk2.png`,
    `${SPRITE_BASE}/farmer_left_idle.png`,
    `${SPRITE_BASE}/farmer_left_walk1.png`,
    `${SPRITE_BASE}/farmer_left_walk2.png`,
    `${SPRITE_BASE}/farmer_left_run.png`,
    `${SPRITE_BASE}/farmer_right_idle.png`,
    `${SPRITE_BASE}/farmer_right_walk1.png`,
    `${SPRITE_BASE}/farmer_right_walk2.png`,
    `${SPRITE_BASE}/farmer_right_run.png`,
    `${SPRITE_BASE}/farmer_action_hoe.png`,
    `${SPRITE_BASE}/farmer_action_water.png`,
    `${SPRITE_BASE}/farmer_action_harvest.png`,
    // Animals
    `${SPRITE_BASE}/animal_cow_idle.png`,
    `${SPRITE_BASE}/animal_cow_walk.png`,
    `${SPRITE_BASE}/animal_sheep_idle.png`,
    `${SPRITE_BASE}/animal_sheep_walk.png`,
    `${SPRITE_BASE}/animal_pig_idle.png`,
    `${SPRITE_BASE}/animal_pig_walk.png`,
    `${SPRITE_BASE}/animal_chicken_idle.png`,
    `${SPRITE_BASE}/animal_chicken_walk.png`,
    `${SPRITE_BASE}/animal_duck_idle.png`,
    `${SPRITE_BASE}/animal_duck_walk.png`,
    `${SPRITE_BASE}/animal_rabbit_idle.png`,
    `${SPRITE_BASE}/animal_dog_idle.png`,
    `${SPRITE_BASE}/animal_cat_idle.png`,
    // Crops wilted + base stages
    `${SPRITE_BASE}/crop_stage_wilted.png`,
    ...Object.values(ITEM_SPRITE_MAP),
  ]);

  const cropIds = [
    'turnip',
    'strawberry',
    'corn',
    'tomato',
    'pumpkin',
    'sweet_potato',
    'winter_radish',
    'moonflower',
  ];
  for (const cid of cropIds) {
    for (let s = 0; s <= 3; s++) {
      urls.add(`${SPRITE_BASE}/crop_${cid}_stage${s}.png`);
    }
  }
  for (const url of urls) {
    loadPng(url);
  }
}

function getOffscreenCanvas(
  key: string,
  wPx: number,
  hPx: number,
  painter: (pCtx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = wPx;
  c.height = hPx;
  const pCtx = c.getContext('2d')!;
  pCtx.imageSmoothingEnabled = false;
  painter(pCtx);
  spriteCache.set(key, c);
  return c;
}

function makeFallbackCanvas(wPx: number, hPx: number, painter: (pCtx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = wPx;
  c.height = hPx;
  const pCtx = c.getContext('2d')!;
  pCtx.imageSmoothingEnabled = false;
  painter(pCtx);
  return c;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  const r = parseInt(clean.slice(0, 2), 16) || 200;
  const g = parseInt(clean.slice(2, 4), 16) || 100;
  const b = parseInt(clean.slice(4, 6), 16) || 80;
  return [r, g, b];
}

function blendColor(
  srcR: number,
  srcG: number,
  srcB: number,
  targetRgb: [number, number, number],
  strength = 0.85
): [number, number, number] {
  const lum = (0.299 * srcR + 0.587 * srcG + 0.114 * srcB) / 180;
  const factor = Math.max(0.45, Math.min(1.28, lum));
  const tr = Math.min(255, Math.round(targetRgb[0] * factor));
  const tg = Math.min(255, Math.round(targetRgb[1] * factor));
  const tb = Math.min(255, Math.round(targetRgb[2] * factor));
  return [
    Math.round(srcR * (1 - strength) + tr * strength),
    Math.round(srcG * (1 - strength) + tg * strength),
    Math.round(srcB * (1 - strength) + tb * strength),
  ];
}

export function getGrassTileSprite(
  season: Season,
  variant: number,
  biome: WorldMapId = 'meadow'
): HTMLCanvasElement {
  const vIdx = variant % 6;
  const useFlower = vIdx === 1 || vIdx === 4;
  const file = useFlower ? 'tile_grass_flower.png' : 'tile_grass.png';
  const realImg = loadPng(`${SPRITE_BASE}/${file}`);
  const key = `grass_real64_${biome}_${season}_${vIdx}`;
  if (realImg) {
    return getOffscreenCanvas(key, 64, 64, (p) => {
      // Subtle rotation/mirror per variant so neighboring grass tiles look natural & seamless
      p.save();
      if (vIdx === 2 || vIdx === 5) {
        p.translate(64, 0);
        p.scale(-1, 1);
      } else if (vIdx === 3) {
        p.translate(0, 64);
        p.scale(1, -1);
      }
      p.drawImage(realImg, 0, 0, 64, 64);
      p.restore();

      const overlay =
        season === 'winter' || biome === 'frostpeak'
          ? 'rgba(219, 238, 252, 0.56)'
          : season === 'autumn' || biome === 'goldenfield'
            ? 'rgba(217, 130, 24, 0.30)'
            : biome === 'whisperwood'
              ? 'rgba(18, 72, 42, 0.28)'
              : biome === 'moonlake'
                ? 'rgba(20, 164, 154, 0.20)'
                : biome === 'suncoast'
                  ? 'rgba(234, 196, 56, 0.22)'
                  : season === 'summer'
                    ? 'rgba(250, 204, 21, 0.08)'
                    : '';
      if (overlay) {
        p.fillStyle = overlay;
        p.fillRect(0, 0, 64, 64);
      }
    });
  }

  return makeFallbackCanvas(32, 32, (p) => {
    p.fillStyle = season === 'winter' ? '#cbdde2' : season === 'autumn' ? '#b88443' : '#69a94b';
    p.fillRect(0, 0, 32, 32);
  });
}

export function getFarmSoilSprite(
  tilled: boolean,
  watered: boolean,
  season: Season,
  biome: WorldMapId = 'meadow'
): HTMLCanvasElement {
  const file = watered ? 'tile_soil_watered.png' : 'tile_soil_tilled.png';
  const realImg = loadPng(`${SPRITE_BASE}/${file}`);
  const grassImg = loadPng(`${SPRITE_BASE}/tile_grass.png`);
  const key = `soil_real64_v2_${biome}_${season}_${tilled}_${watered}`;
  if (realImg) {
    return getOffscreenCanvas(key, 64, 64, (p) => {
      if (!tilled && !watered && grassImg) {
        // Untilled farmable ground: sunlit meadow clearing with soft warm sandy loam
        p.drawImage(grassImg, 0, 0, 64, 64);
        p.fillStyle = 'rgba(218, 178, 120, 0.42)';
        p.fillRect(3, 3, 58, 58);
        p.fillStyle = 'rgba(176, 134, 82, 0.25)';
        p.fillRect(7, 7, 50, 50);
      } else {
        p.drawImage(realImg, 0, 0, 64, 64);
      }
      if (season === 'winter' && biome !== 'suncoast' && !watered) {
        p.fillStyle = 'rgba(219, 234, 254, 0.26)';
        p.fillRect(0, 0, 64, 64);
      }
    });
  }

  return makeFallbackCanvas(32, 32, (p) => {
    p.fillStyle = watered ? '#543a2c' : tilled ? '#8d5b34' : '#b78a59';
    p.fillRect(0, 0, 32, 32);
  });
}

export function getPathTileSprite(
  kind: 'path' | 'plaza' | 'bridge' | 'water',
  frame = 0,
  biome: WorldMapId = 'meadow'
): HTMLCanvasElement {
  if (kind === 'bridge') {
    const key = `bridge_plank_${biome}`;
    return getOffscreenCanvas(key, 48, 48, (p) => {
      p.fillStyle = '#513b2b';
      p.fillRect(0, 0, 48, 48);
      p.fillStyle = '#a87543';
      p.fillRect(1, 2, 46, 44);
      for (let x = 2; x < 46; x += 8) {
        p.fillStyle = '#d8a86e';
        p.fillRect(x, 4, 6, 40);
        p.fillStyle = '#754a2a';
        p.fillRect(x + 6, 4, 1, 40);
      }
      p.fillStyle = '#633c1e';
      p.fillRect(0, 0, 48, 4);
      p.fillRect(0, 44, 48, 4);
    });
  }

  const file =
    kind === 'water'
      ? 'tile_water.png'
      : kind === 'plaza'
        ? 'tile_plaza.png'
        : 'tile_path.png';
  const realImg = loadPng(`${SPRITE_BASE}/${file}`);
  const f = frame % 2;
  const key = `path_real64_${kind}_${biome}_${f}`;
  if (realImg) {
    return getOffscreenCanvas(key, 64, 64, (p) => {
      if (kind === 'water' && f === 1) {
        p.save();
        p.translate(0, 64);
        p.scale(1, -1);
        p.drawImage(realImg, 0, 0, 64, 64);
        p.restore();
        p.fillStyle = 'rgba(224, 247, 255, 0.16)';
        p.fillRect(10, 18, 16, 3);
        p.fillRect(36, 44, 14, 3);
      } else {
        p.drawImage(realImg, 0, 0, 64, 64);
      }
      if (kind === 'water') {
        const wTint =
          biome === 'whisperwood'
            ? 'rgba(22, 101, 84, 0.25)'
            : biome === 'frostpeak'
              ? 'rgba(219, 244, 255, 0.28)'
              : biome === 'suncoast'
                ? 'rgba(20, 184, 166, 0.22)'
                : '';
        if (wTint) {
          p.fillStyle = wTint;
          p.fillRect(0, 0, 64, 64);
        }
      } else if (kind === 'path' && biome === 'frostpeak') {
        p.fillStyle = 'rgba(224, 242, 254, 0.38)';
        p.fillRect(0, 0, 64, 64);
      } else if (kind === 'path' && biome === 'whisperwood') {
        p.fillStyle = 'rgba(30, 58, 38, 0.22)';
        p.fillRect(0, 0, 64, 64);
      }
    });
  }

  return makeFallbackCanvas(32, 32, (p) => {
    p.fillStyle = kind === 'water' ? '#287eb4' : kind === 'plaza' ? '#c2b097' : '#c69b68';
    p.fillRect(0, 0, 32, 32);
  });
}

export function getBridgeOverlaySprite(): HTMLImageElement | null {
  return loadPng(`${SPRITE_BASE}/prop_bridge.png`);
}

export type EnvironmentPropKey =
  | 'barrel'
  | 'mailbox'
  | 'signpost'
  | 'hay_cart'
  | 'bench'
  | 'lamp'
  | 'flower_bed_fenced'
  | 'market_stall'
  | 'notice_board'
  | 'clothesline'
  | 'chest'
  | 'crate'
  | 'waterfall'
  | 'pond';

export function getEnvironmentPropSprite(prop: EnvironmentPropKey): HTMLImageElement | null {
  const map: Record<EnvironmentPropKey, string> = {
    barrel: 'prop_barrel.png',
    mailbox: 'prop_mailbox.png',
    signpost: 'prop_signpost.png',
    hay_cart: 'prop_hay_cart.png',
    bench: 'prop_bench.png',
    lamp: 'prop_lamp.png',
    flower_bed_fenced: 'prop_flower_bed_fenced.png',
    market_stall: 'prop_market_stall.png',
    notice_board: 'prop_notice_board.png',
    clothesline: 'prop_clothesline.png',
    chest: 'prop_chest.png',
    crate: 'prop_crate.png',
    waterfall: 'tile_waterfall.png',
    pond: 'tile_pond.png',
  };
  return loadPng(`${SPRITE_BASE}/${map[prop]}`);
}

export function getTreeSprite(
  season: Season,
  biome: WorldMapId = 'meadow',
  variant = 0
): HTMLCanvasElement | HTMLImageElement {
  let file = 'tree_oak.png';
  const v = ((variant % 4) + 4) % 4;
  if (biome === 'suncoast') {
    file = v === 0 ? 'tree_apple.png' : 'tree_palm.png';
  } else if (biome === 'frostpeak' || season === 'winter') {
    file = 'tree_pine.png';
  } else if (biome === 'goldenfield' || season === 'autumn') {
    file = v === 1 ? 'tree_oak.png' : 'tree_maple.png';
  } else if (season === 'spring') {
    file =
      v === 0
        ? 'tree_sakura.png'
        : v === 1
          ? 'tree_apple.png'
          : v === 2
            ? 'tree_oak.png'
            : 'tree_willow.png';
  } else {
    file = v === 0 ? 'tree_apple.png' : v === 1 ? 'tree_willow.png' : 'tree_oak.png';
  }
  const real = loadPng(`${SPRITE_BASE}/${file}`);
  if (real) return real;
  return makeFallbackCanvas(64, 64, (p) => {
    p.fillStyle = '#5c3820';
    p.fillRect(28, 40, 8, 20);
    p.fillStyle = '#4a8e3b';
    p.beginPath();
    p.arc(32, 26, 18, 0, Math.PI * 2);
    p.fill();
  });
}

export function getFarmDecorationSprite(
  type: 'bush' | 'flowers' | 'flowers_pink'
): HTMLCanvasElement | HTMLImageElement {
  const file =
    type === 'bush'
      ? 'prop_bush.png'
      : type === 'flowers_pink'
        ? 'prop_flowers_pink.png'
        : 'prop_flowers.png';
  const real = loadPng(`${SPRITE_BASE}/${file}`);
  if (real) return real;
  return makeFallbackCanvas(32, 32, (p) => {
    p.fillStyle = type === 'bush' ? '#4a8e3b' : '#f472b6';
    p.fillRect(6, 8, 20, 16);
  });
}

export function getDebrisSprite(type: 'weed' | 'rock', biome: WorldMapId = 'meadow'): HTMLCanvasElement | HTMLImageElement {
  if (type === 'rock') {
    const real = loadPng(`${SPRITE_BASE}/prop_rock.png`);
    if (real) return real;
  }
  const key = `debris_hd32_${type}_${biome}`;
  return getOffscreenCanvas(key, 32, 32, (p) => {
    if (type === 'weed') {
      const dark = biome === 'whisperwood' ? '#1c4028' : '#2d5c20';
      const mid = biome === 'whisperwood' ? '#366f3e' : '#529c36';
      const tip = biome === 'suncoast' ? '#c8c864' : '#85d656';
      p.fillStyle = 'rgba(20, 32, 12, 0.25)';
      p.fillRect(6, 25, 20, 4);
      const blades = [
        [8, 26, 3, 12],
        [12, 26, 3, 16],
        [16, 26, 3, 18],
        [20, 26, 3, 14],
        [23, 26, 2, 10],
      ];
      for (const [bx, by, bw, bh] of blades) {
        p.fillStyle = dark;
        p.fillRect(bx - 1, by - bh - 1, bw + 2, bh + 1);
        p.fillStyle = mid;
        p.fillRect(bx, by - bh, bw, bh);
        p.fillStyle = tip;
        p.fillRect(bx, by - bh, bw, 4);
      }
      return;
    }
    p.fillStyle = 'rgba(24, 24, 30, 0.28)';
    p.fillRect(5, 24, 22, 4);
    p.fillStyle = '#6f7785';
    p.fillRect(8, 12, 16, 12);
  });
}

export function getGadgetSprite(type: GadgetType): HTMLCanvasElement | HTMLImageElement {
  const fileMap: Record<GadgetType, string | null> = {
    sprinkler: 'gadget_sprinkler.png',
    scarecrow: 'gadget_scarecrow.png',
    greenhouse_bed: 'gadget_greenhouse.png',
    fence: 'prop_fence.png',
    gate: 'prop_fence_gate.png',
    hay_bale: 'prop_hay.png',
    flower_bed: 'prop_flowers.png',
    stone_well: 'prop_well.png',
    lamp_post: 'prop_lamp.png',
    signpost: 'prop_signpost.png',
    farm_cart: 'prop_hay_cart.png',
    bush: 'prop_bush.png',
    decor_rock: 'prop_rock.png',
    crystal_cluster: null,
  };
  const file = fileMap[type];
  if (file) {
    const real = loadPng(`${SPRITE_BASE}/${file}`);
    if (real) return real;
  }
  if (type === 'crystal_cluster') {
    return makeFallbackCanvas(32, 32, (p) => {
      p.fillStyle = '#475569';
      p.fillRect(7, 23, 18, 5);
      p.fillStyle = '#0284c7';
      p.fillRect(12, 6, 8, 19);
      p.fillStyle = '#38bdf8';
      p.fillRect(13, 4, 6, 19);
      p.fillRect(7, 13, 5, 11);
      p.fillRect(20, 14, 5, 10);
      p.fillStyle = '#bae6fd';
      p.fillRect(14, 6, 2, 13);
    });
  }
  return makeFallbackCanvas(32, 32, (p) => {
    p.fillStyle = '#a87543';
    p.fillRect(6, 6, 20, 20);
  });
}

export function getCropSprite(cropId: string, stage: number, wilted: boolean): HTMLCanvasElement | HTMLImageElement {
  if (wilted) {
    const w = loadPng(`${SPRITE_BASE}/crop_stage_wilted.png`);
    if (w) return w;
  } else {
    const s = Math.max(0, Math.min(3, stage));
    const perCrop = loadPng(`${SPRITE_BASE}/crop_${cropId}_stage${s}.png`);
    if (perCrop) return perCrop;
    const baseStage =
      s === 0 ? 'crop_stage_seed.png' : s === 1 ? 'crop_stage_sprout.png' : s === 2 ? 'crop_stage_growing.png' : `crop_${cropId}.png`;
    const fb = loadPng(`${SPRITE_BASE}/${baseStage}`);
    if (fb) return fb;
  }
  return makeFallbackCanvas(32, 32, (p) => {
    p.fillStyle = wilted ? '#785a3a' : '#4fa83c';
    p.fillRect(10, 10, 12, 16);
  });
}

export function getAnimalSprite(kind: AnimalKind, frame: number): HTMLCanvasElement | HTMLImageElement {
  const f = frame % 2;
  const idleUrl = `${SPRITE_BASE}/animal_${kind}_idle.png`;
  const walkUrl =
    kind === 'cow' || kind === 'sheep' || kind === 'pig' || kind === 'chicken' || kind === 'duck'
      ? `${SPRITE_BASE}/animal_${kind}_walk.png`
      : idleUrl;
  const img = loadPng(f === 1 ? walkUrl : idleUrl) || loadPng(idleUrl);
  if (img) return img;
  return makeFallbackCanvas(32, 32, (p) => {
    p.fillStyle = '#e8d5b5';
    p.fillRect(6, 10, 20, 14);
  });
}

function getHatTargetHex(shirtColor: string, hatStyle: HatStyle): string {
  if (hatStyle === 'lucky') return '#22c55e';
  if (hatStyle === 'bandana') return shirtColor;
  return '#eab308';
}

function resolveFarmerFrameFile(
  direction: 'down' | 'up' | 'left' | 'right',
  frame: number,
  state: CharacterActionState
): string {
  if (state === 'hoe') return 'farmer_action_hoe.png';
  if (state === 'water') return 'farmer_action_water.png';
  if (state === 'harvest') return 'farmer_action_harvest.png';

  if (state === 'run') {
    if (direction === 'left') return 'farmer_left_run.png';
    if (direction === 'right') return 'farmer_right_run.png';
    return frame % 2 === 0 ? `farmer_${direction}_walk1.png` : `farmer_${direction}_walk2.png`;
  }
  if (state === 'walk') {
    return frame % 2 === 0 ? `farmer_${direction}_walk1.png` : `farmer_${direction}_walk2.png`;
  }
  return `farmer_${direction}_idle.png`;
}

const DEDICATED_VILLAGERS = new Set(['hana', 'lila', 'mina', 'somchai']);

/**
 * Strict pixel-safe tinting helper:
 * - Never touches peach skin (`g >= 115 && b >= 92`) or dark outlines (`r < 72`).
 * - Recolors red shirt/bandana ONLY inside torso vertical band (`0.43..0.80`) with strict red ratio (`r > g * 1.85 && r > b * 1.9`).
 * - Recolors straw hat ONLY inside head top band (`< 0.42`) when hatStyle !== 'straw'.
 */
export function applyFarmerColorTint(
  imgData: ImageData,
  w: number,
  h: number,
  shirtColor: string,
  hatStyle: HatStyle
): void {
  const shirtRgb = hexToRgb(shirtColor);
  const hatRgb = hexToRgb(getHatTargetHex(shirtColor, hatStyle));
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 30) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    // Preserve dark outlines and skin tones strictly
    if (r < 72 && g < 60 && b < 60) continue;
    if (g >= 115 && b >= 92) continue;

    const py = Math.floor((i / 4) / w);

    // 1. Red shirt & bandana pixels (strict torso/neck band + strong red dominance)
    if (
      py >= h * 0.42 &&
      py <= h * 0.80 &&
      r > 118 &&
      g < 95 &&
      b < 95 &&
      r > g * 1.85 &&
      r > b * 1.9
    ) {
      const [nr, ng, nb] = blendColor(r, g, b, shirtRgb, 0.88);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
      continue;
    }

    // 2. Golden straw hat pixels (strict upper 42% of sprite, only when non-default hat selected)
    if (
      hatStyle !== 'straw' &&
      py < h * 0.42 &&
      r > 160 &&
      g > 110 &&
      b < 92 &&
      r > b * 1.85
    ) {
      const [nr, ng, nb] = blendColor(r, g, b, hatRgb, 0.78);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
  }
}

export function getCharacterSprite(
  id: string,
  shirtColor: string,
  hatColor: string,
  _hairColor: string,
  frame: number,
  direction: 'down' | 'up' | 'left' | 'right' = 'down',
  state: CharacterActionState = 'idle',
  hatStyle: HatStyle = 'straw'
): HTMLCanvasElement {
  const f = frame % 2;

  // Dedicated high-detail villager PNG sprites (no color distortion)
  if (DEDICATED_VILLAGERS.has(id)) {
    const vKey = `villager_png_${id}_${direction}`;
    const vCached = spriteCache.get(vKey);
    if (vCached && swapVersionMap.get(vKey) === 1) return vCached;

    const vImg = loadPng(`${SPRITE_BASE}/villager_${id}.png`);
    if (!vImg) {
      return makeFallbackCanvas(64, 64, () => {});
    }
    const vw = vImg.naturalWidth || 100;
    const vh = vImg.naturalHeight || 140;
    const canvas = document.createElement('canvas');
    canvas.width = vw;
    canvas.height = vh;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    if (direction === 'left') {
      ctx.save();
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(vImg, 0, 0, vw, vh);
      ctx.restore();
    } else {
      ctx.drawImage(vImg, 0, 0, vw, vh);
    }
    spriteCache.set(vKey, canvas);
    swapVersionMap.set(vKey, 1);
    return canvas;
  }

  const key = `char_png_v2_${id}_${shirtColor}_${hatColor}_${direction}_${f}_${state}_${hatStyle}`;
  const cached = spriteCache.get(key);
  if (cached && swapVersionMap.get(key) === 1) return cached;

  const file = resolveFarmerFrameFile(direction, f, state);
  const srcImg = loadPng(`${SPRITE_BASE}/${file}`);

  if (!srcImg) {
    return makeFallbackCanvas(64, 64, () => {});
  }

  const w = srcImg.naturalWidth || 128;
  const h = srcImg.naturalHeight || 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Action sprites have distinct native facings:
  // - hoe & harvest natively face RIGHT -> mirror horizontally when facing LEFT
  // - water natively faces LEFT -> mirror horizontally when facing RIGHT
  const shouldMirrorAction =
    ((state === 'hoe' || state === 'harvest') && direction === 'left') ||
    (state === 'water' && direction === 'right');

  if (shouldMirrorAction) {
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(srcImg, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(srcImg, 0, 0, w, h);
  }

  const isDefaultPlayer =
    shirtColor.toLowerCase() === '#e05646' && hatStyle === 'straw';

  if (!isDefaultPlayer) {
    const imgData = ctx.getImageData(0, 0, w, h);
    applyFarmerColorTint(imgData, w, h, shirtColor, hatStyle);
    ctx.putImageData(imgData, 0, 0);
  }

  spriteCache.set(key, canvas);
  swapVersionMap.set(key, 1);
  return canvas;
}

export function getFarmerPreviewDataUrl(shirtColor: string, hatStyle: HatStyle, portraitOnly = false): string | null {
  if (typeof document === 'undefined') return null;
  const srcImg = loadPng(`${SPRITE_BASE}/farmer_down_idle.png`);
  if (!srcImg) return null;
  const sprite = getCharacterSprite('preview', shirtColor, '#f59e0b', '#4d2c14', 0, 'down', 'idle', hatStyle);
  if (!portraitOnly) {
    return sprite.toDataURL();
  }
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const pCtx = c.getContext('2d')!;
  pCtx.imageSmoothingEnabled = false;
  const cropH = Math.floor(sprite.height * 0.64);
  pCtx.drawImage(sprite, 0, 0, sprite.width, cropH, 6, 4, 84, 88);
  return c.toDataURL();
}

export function getItemSpriteCanvasImage(itemId: string, wateringCanLevel = 1): HTMLImageElement | null {
  const resolvedId =
    itemId === 'watering_can' && wateringCanLevel >= 2 ? 'watering_can_copper' : itemId;
  const url = ITEM_SPRITE_MAP[resolvedId];
  if (!url) return null;
  return loadPng(url);
}

export function drawBuildingPixelArt(
  ctx: CanvasRenderingContext2D,
  buildingId: string,
  px: number,
  py: number,
  tileSize: number,
  shopLevel: number,
  timeMs: number
) {
  ctx.imageSmoothingEnabled = false;

  const drawRealBuilding = (
    file: string,
    targetX: number,
    targetY: number,
    targetW: number,
    targetH: number
  ): boolean => {
    const img = loadPng(`${SPRITE_BASE}/${file}`);
    if (!img) return false;
    ctx.save();
    ctx.fillStyle = 'rgba(26, 16, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      targetX + targetW / 2,
      targetY + targetH - 6,
      targetW * 0.44,
      Math.max(8, targetH * 0.08),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.drawImage(img, targetX, targetY, targetW, targetH);
    ctx.restore();
    return true;
  };

  if (buildingId === 'farmhouse') {
    const w = tileSize * 4.2;
    const h = tileSize * 3.55;
    if (drawRealBuilding('building_farmhouse.png', px - tileSize * 0.1, py - tileSize * 0.55, w, h)) {
      return;
    }
  }

  if (buildingId === 'barn') {
    const w = tileSize * 4.2;
    const h = tileSize * 3.55;
    if (drawRealBuilding('building_barn.png', px - tileSize * 0.1, py - tileSize * 0.55, w, h)) {
      return;
    }
  }

  if (buildingId === 'shop') {
    const w = tileSize * 5.0;
    const h = tileSize * 3.5;
    if (drawRealBuilding('building_shop.png', px, py - tileSize * 0.5, w, h)) {
      // Shop Level Pennant Badge on roof corner
      const badgeColor =
        shopLevel >= 3 ? '#f59e0b' : shopLevel === 2 ? '#0284c7' : '#dc2626';
      ctx.fillStyle = '#2c1708';
      ctx.fillRect(px + w - 42, py - 4, 34, 16);
      ctx.fillStyle = badgeColor;
      ctx.fillRect(px + w - 40, py - 2, 30, 12);
      ctx.fillStyle = '#fffbeb';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Lv.${shopLevel}`, px + w - 25, py + 7);
      return;
    }
  }

  if (buildingId === 'shipping_bin') {
    const size = tileSize * 1.18;
    if (drawRealBuilding('building_shipping_bin.png', px - 4, py - 8, size, size)) {
      return;
    }
  }

  if (buildingId === 'fountain') {
    const w = tileSize * 2.25;
    const h = tileSize * 2.25;
    if (drawRealBuilding('building_fountain.png', px - tileSize * 0.12, py - tileSize * 0.25, w, h)) {
      // Sparkling water glint overlay
      const f = Math.floor(timeMs / 240) % 2;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.fillRect(px + tileSize - 2, py + 6 - f * 3, 4, 5);
      ctx.fillRect(px + tileSize - 10 - f * 2, py + 14 + f * 2, 4, 3);
      ctx.fillRect(px + tileSize + 8 + f * 2, py + 14 + f * 2, 4, 3);
      return;
    }
  }

  if (buildingId === 'guild_market') {
    const w = tileSize * 3.2;
    const h = tileSize * 2.7;
    if (drawRealBuilding('building_guild_market.png', px - tileSize * 0.1, py - tileSize * 0.7, w, h)) {
      return;
    }
  }

  if (buildingId === 'windmill') {
    const w = tileSize * 2.4;
    const h = tileSize * 3.6;
    if (drawRealBuilding('building_windmill.png', px - tileSize * 0.2, py - tileSize * 0.65, w, h)) {
      // Gentle rotating sail gleam highlight
      const angle = timeMs / 950;
      const cx = px + tileSize;
      const cy = py + tileSize * 0.65;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(255, 246, 200, 0.28)';
      ctx.fillRect(-2, -16, 4, 32);
      ctx.fillRect(-16, -2, 32, 4);
      ctx.restore();
      return;
    }
  }

  // Fallback shadow frame while PNG finishes decoding
  ctx.fillStyle = 'rgba(92, 56, 32, 0.45)';
  ctx.fillRect(px + 4, py + 4, tileSize * 2 - 8, tileSize * 2 - 8);
}
