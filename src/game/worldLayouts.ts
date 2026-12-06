import { MAP_HEIGHT, MAP_WIDTH } from './catalog';
import type { FarmTile, ForageKind, ForageNode, OreType, Season, WorldMapId } from './types';
import { getPortalsForMap } from './worldMaps';

export const CURRENT_LAYOUT_VERSION = 4;

function makeBaseGrid(
  width: number,
  height: number,
  borderKind: FarmTile['kind'] = 'tree',
  fillKind: FarmTile['kind'] = 'grass'
): FarmTile[] {
  const tiles: FarmTile[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isBorder = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      tiles.push({
        x,
        y,
        kind: isBorder ? borderKind : fillKind,
        tilled: false,
        watered: false,
        weed: false,
        rock: false,
        ore: null,
        forage: null,
        gadget: null,
        crop: null,
      });
    }
  }
  return tiles;
}

function getTileAt(tiles: FarmTile[], width: number, x: number, y: number): FarmTile | undefined {
  if (x < 0 || y < 0 || x >= width) return undefined;
  const idx = y * width + x;
  const t = tiles[idx];
  return t && t.x === x && t.y === y ? t : tiles.find((e) => e.x === x && e.y === y);
}

function paintRect(
  tiles: FarmTile[],
  width: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: FarmTile['kind'],
  buildingId?: string
) {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      const t = getTileAt(tiles, width, x, y);
      if (!t) continue;
      t.kind = kind;
      t.buildingId = buildingId;
      if (kind !== 'farmable') {
        t.tilled = false;
        t.watered = false;
        t.crop = null;
      }
      if (kind === 'water' || kind === 'building' || kind === 'cave_wall' || kind === 'tree') {
        t.weed = false;
        t.rock = false;
        t.ore = null;
        t.forage = null;
      }
    }
  }
}

function carveLine(
  tiles: FarmTile[],
  width: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: FarmTile['kind'] = 'path'
) {
  let cx = x1;
  let cy = y1;
  const setWalk = (x: number, y: number) => {
    const t = getTileAt(tiles, width, x, y);
    if (!t || t.kind === 'building') return;
    if (t.kind === 'water' && kind === 'path') {
      t.kind = 'bridge';
    } else {
      t.kind = kind;
    }
    t.rock = false;
    t.ore = null;
    t.forage = null;
    t.weed = false;
  };
  setWalk(cx, cy);
  while (cx !== x2) {
    cx += cx < x2 ? 1 : -1;
    setWalk(cx, cy);
  }
  while (cy !== y2) {
    cy += cy < y2 ? 1 : -1;
    setWalk(cx, cy);
  }
}

function ensurePortalClearings(tiles: FarmTile[], width: number, height: number, mapId: WorldMapId) {
  const portals = getPortalsForMap(mapId);
  for (const p of portals) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = p.tx + dx;
        const ny = p.ty + dy;
        if (nx <= 0 || ny <= 0 || nx >= width - 1 || ny >= height - 1) continue;
        const t = getTileAt(tiles, width, nx, ny);
        if (!t) continue;
        if (dx === 0 && dy === 0) {
          if (t.kind === 'water' && p.kind === 'boat_dock') {
            t.kind = 'bridge';
          } else if (t.kind === 'building' || t.kind === 'tree' || t.kind === 'cave_wall' || t.kind === 'water') {
            t.kind = 'path';
          }
          t.rock = false;
          t.ore = null;
          t.forage = null;
          t.gadget = null;
        } else if (t.kind === 'cave_wall' || t.kind === 'tree') {
          t.kind = 'path';
        }
      }
    }
    // Also ensure arrival spawn tile is guaranteed walkable
    const sx = Math.max(1, Math.min(width - 2, Math.floor(p.spawnTx)));
    const sy = Math.max(1, Math.min(height - 2, Math.floor(p.spawnTy)));
    const st = getTileAt(tiles, width, sx, sy);
    if (st && (st.kind === 'tree' || st.kind === 'cave_wall' || st.kind === 'water' || st.kind === 'building')) {
      if (st.kind !== 'building') st.kind = 'path';
      st.rock = false;
      st.ore = null;
      st.forage = null;
    }
  }
}

function placeForageNode(
  tiles: FarmTile[],
  width: number,
  x: number,
  y: number,
  node: ForageNode
) {
  const t = getTileAt(tiles, width, x, y);
  if (!t || (t.kind !== 'grass' && t.kind !== 'path')) return;
  if (t.buildingId || t.rock || t.gadget) return;
  t.forage = node;
}

function pickSeasonalForestForage(season: Season, rng: () => number): ForageNode {
  const r = rng();
  if (season === 'spring') {
    if (r < 0.3) return { kind: 'herb', itemId: 'forest_herb', quantity: 1 };
    if (r < 0.55) return { kind: 'flower', itemId: 'wild_flower', quantity: 1 };
    if (r < 0.78) return { kind: 'berry', itemId: 'wild_berry', quantity: 1 };
    if (r < 0.9) return { kind: 'mushroom', itemId: 'wild_mushroom', quantity: 1 };
    return { kind: 'wood', itemId: 'hardwood', quantity: 1 };
  }
  if (season === 'summer') {
    if (r < 0.36) return { kind: 'berry', itemId: 'wild_berry', quantity: 1 };
    if (r < 0.62) return { kind: 'herb', itemId: 'forest_herb', quantity: 1 };
    if (r < 0.82) return { kind: 'wood', itemId: 'hardwood', quantity: 1 };
    return { kind: 'flower', itemId: 'wild_flower', quantity: 1 };
  }
  if (season === 'autumn') {
    if (r < 0.42) return { kind: 'mushroom', itemId: 'wild_mushroom', quantity: 1 };
    if (r < 0.68) return { kind: 'wood', itemId: 'hardwood', quantity: 1 };
    if (r < 0.88) return { kind: 'herb', itemId: 'forest_herb', quantity: 1 };
    return { kind: 'berry', itemId: 'wild_berry', quantity: 1 };
  }
  // winter
  if (r < 0.45) return { kind: 'winter_herb', itemId: 'winter_herb', quantity: 1, rare: true };
  if (r < 0.8) return { kind: 'wood', itemId: 'hardwood', quantity: 1 };
  return { kind: 'mushroom', itemId: 'wild_mushroom', quantity: 1 };
}

export function seedSeasonalForageables(
  tiles: FarmTile[],
  mapId: WorldMapId,
  season: Season,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random,
  openedChests: string[] = []
): number {
  const portals = getPortalsForMap(mapId);
  let count = 0;

  const isNearPortal = (tx: number, ty: number) =>
    portals.some((p) => Math.hypot(p.tx - tx, p.ty - ty) <= 2.2);

  if (mapId === 'whisperwood') {
    for (const t of tiles) {
      if (t.forage) {
        count++;
        continue;
      }
      if (t.kind !== 'grass' || t.rock || t.gadget || t.buildingId || isNearPortal(t.x, t.y)) continue;
      if (t.x >= 3 && t.x <= 5 && t.y >= 3 && t.y <= 4) continue;
      if (rng() < 0.085) {
        t.forage = pickSeasonalForestForage(season, rng);
        count++;
      }
    }
    const chestId = 'chest_whisperwood_secret';
    if (!openedChests.includes(chestId)) {
      placeForageNode(tiles, width, 4, 3, {
        kind: 'treasure_chest',
        itemId: 'ancient_relic',
        quantity: 1,
        rare: true,
        chestId,
      });
    }
  } else if (mapId === 'suncoast') {
    for (const t of tiles) {
      if (t.forage) {
        count++;
        continue;
      }
      if (t.x < 10 || t.x > 18 || t.kind === 'water' || t.kind === 'building' || t.rock || isNearPortal(t.x, t.y)) {
        continue;
      }
      if (rng() < 0.1) {
        t.forage =
          rng() < 0.65
            ? { kind: 'seashell', itemId: 'seashell', quantity: 1 }
            : { kind: 'driftwood', itemId: 'driftwood', quantity: 1 };
        count++;
      }
    }
  } else if (mapId === 'starlight_island') {
    for (const t of tiles) {
      if (t.forage) {
        count++;
        continue;
      }
      if (t.kind !== 'grass' || t.rock || t.buildingId || isNearPortal(t.x, t.y)) continue;
      if (rng() < 0.11) {
        t.forage =
          rng() < 0.72
            ? { kind: 'seashell', itemId: 'seashell', quantity: 1, rare: true }
            : { kind: 'driftwood', itemId: 'driftwood', quantity: 1 };
        count++;
      }
    }
    const chestId = 'chest_starlight_island';
    if (!openedChests.includes(chestId)) {
      placeForageNode(tiles, width, 19, 13, {
        kind: 'treasure_chest',
        itemId: 'diamond_gem',
        quantity: 1,
        rare: true,
        chestId,
      });
    }
  } else if (mapId === 'frostpeak') {
    for (const t of tiles) {
      if (t.forage) {
        count++;
        continue;
      }
      if (t.kind !== 'grass' || t.rock || t.buildingId || isNearPortal(t.x, t.y)) continue;
      if (rng() < 0.065) {
        t.forage =
          rng() < 0.68
            ? { kind: 'winter_herb', itemId: 'winter_herb', quantity: 1, rare: true }
            : { kind: 'wood', itemId: 'hardwood', quantity: 1 };
        count++;
      }
    }
  } else if (mapId === 'mountain_pass') {
    for (const t of tiles) {
      if (t.forage) {
        count++;
        continue;
      }
      if (t.kind !== 'grass' || t.rock || t.buildingId || isNearPortal(t.x, t.y)) continue;
      if (rng() < 0.045) {
        t.forage =
          rng() < 0.55
            ? { kind: 'herb', itemId: 'forest_herb', quantity: 1 }
            : { kind: 'wood', itemId: 'hardwood', quantity: 1 };
        count++;
      }
    }
  } else if (mapId === 'goldenfield' || mapId === 'sakura_ridge' || mapId === 'lavender_vale' || mapId === 'moonlake') {
    for (const t of tiles) {
      if (t.forage) {
        count++;
        continue;
      }
      if (t.kind !== 'grass' || t.rock || t.buildingId || isNearPortal(t.x, t.y)) continue;
      if (rng() < 0.06) {
        const node: ForageNode =
          mapId === 'goldenfield'
            ? rng() < 0.55
              ? { kind: 'mushroom', itemId: 'wild_mushroom', quantity: 1 }
              : { kind: 'berry', itemId: 'wild_berry', quantity: 1 }
            : mapId === 'sakura_ridge' || mapId === 'lavender_vale'
              ? rng() < 0.65
                ? { kind: 'flower', itemId: 'wild_flower', quantity: 1 }
                : { kind: 'herb', itemId: 'forest_herb', quantity: 1 }
              : rng() < 0.55
                ? { kind: 'herb', itemId: 'forest_herb', quantity: 1 }
                : { kind: 'flower', itemId: 'wild_flower', quantity: 1 };
        t.forage = node;
        count++;
      }
    }
  } else if (mapId === 'deep_cavern') {
    const chestId = 'chest_deep_cavern_vault';
    if (!openedChests.includes(chestId)) {
      placeForageNode(tiles, width, 24, 3, {
        kind: 'treasure_chest',
        itemId: 'diamond_gem',
        quantity: 2,
        rare: true,
        chestId,
      });
    }
  } else if (mapId === 'ice_cavern') {
    const chestId = 'chest_ice_cavern_relic';
    if (!openedChests.includes(chestId)) {
      placeForageNode(tiles, width, 4, 3, {
        kind: 'treasure_chest',
        itemId: 'ancient_relic',
        quantity: 1,
        rare: true,
        chestId,
      });
    }
  }

  return count;
}

export function pickCaveOreForFloor(mapId: WorldMapId, rng: () => number): OreType {
  const r = rng();
  if (mapId === 'deep_cavern') {
    if (r < 0.16) return 'diamond_gem';
    if (r < 0.36) return 'emerald_gem';
    if (r < 0.56) return 'amethyst_gem';
    if (r < 0.8) return 'gold_ore';
    return 'silver_ore';
  }
  if (mapId === 'azure_grotto') {
    if (r < 0.14) return 'amethyst_gem';
    if (r < 0.3) return 'gold_ore';
    if (r < 0.62) return 'silver_ore';
    if (r < 0.85) return 'iron_ore';
    return 'copper_ore';
  }
  if (mapId === 'ice_cavern') {
    if (r < 0.18) return 'diamond_gem';
    if (r < 0.45) return 'silver_ore';
    if (r < 0.72) return 'gold_ore';
    return 'iron_ore';
  }
  if (mapId === 'frostpeak') {
    if (r < 0.25) return 'silver_ore';
    if (r < 0.5) return 'gold_ore';
    if (r < 0.8) return 'iron_ore';
    return 'copper_ore';
  }
  if (mapId === 'mountain_pass') {
    if (r < 0.42) return 'copper_ore';
    if (r < 0.7) return 'iron_ore';
    return 'stone';
  }
  // crystal_cave F1
  if (r < 0.12) return 'amethyst_gem';
  if (r < 0.24) return 'silver_ore';
  if (r < 0.52) return 'iron_ore';
  if (r < 0.82) return 'copper_ore';
  return 'stone';
}

export function seedRegionOres(
  tiles: FarmTile[],
  mapId: WorldMapId,
  width: number = MAP_WIDTH,
  rng: () => number = Math.random
): number {
  const portals = getPortalsForMap(mapId);
  let seeded = 0;
  const density =
    mapId === 'deep_cavern'
      ? 0.22
      : mapId === 'azure_grotto' || mapId === 'crystal_cave' || mapId === 'ice_cavern'
        ? 0.19
        : mapId === 'frostpeak' || mapId === 'mountain_pass'
          ? 0.055
          : 0;
  if (density === 0) return 0;

  for (const t of tiles) {
    if (t.kind !== 'grass') continue;
    if (t.forage || t.buildingId || t.gadget) continue;
    if (t.x >= 12 && t.x <= 16 && t.y >= 8 && t.y <= 10) continue;
    if (portals.some((p) => Math.hypot(p.tx - t.x, p.ty - t.y) <= 2.2)) continue;
    if (t.rock && t.ore) continue;
    if (rng() < density) {
      t.rock = true;
      t.ore = pickCaveOreForFloor(mapId, rng);
      seeded++;
    }
  }
  void width;
  return seeded;
}

/**
 * Builds Greenvale Farm (`meadow`) preserving exact starter tile coordinates
 * tested in rules.test.ts while upgrading with Chicken Coop, Storage Shed,
 * Fruit Orchard, and Expandable Farmland.
 */
export function buildGreenvaleFarmGrid(
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'tree', 'grass');

  // Farmhouse (top-left x: 2..5, y: 2..4)
  paintRect(tiles, width, 2, 2, 5, 4, 'building', 'farmhouse');

  // Shipping bin (x: 6, y: 4)
  paintRect(tiles, width, 6, 4, 6, 4, 'building', 'shipping_bin');

  // Animal Barn (x: 2..5, y: 12..14)
  paintRect(tiles, width, 2, 12, 5, 14, 'building', 'barn');

  // Pond & Fishing Dock (x: 11..14, y: 13..15)
  paintRect(tiles, width, 11, 13, 14, 15, 'water');

  // Main Farmable Soil Area (x: 4..13, y: 6..11)
  paintRect(tiles, width, 4, 6, 13, 11, 'farmable');

  // Expandable Farmland (south farm meadow x: 4..10, y: 15..16)
  for (let y = 15; y <= 16; y++) {
    for (let x = 4; x <= 10; x++) {
      const t = getTileAt(tiles, width, x, y);
      if (t) t.expandablePlot = true;
    }
  }

  // River & Wooden Bridge separating West Farmstead & East Orchard/Outbuildings
  for (let y = 1; y <= height - 2; y++) {
    const t = getTileAt(tiles, width, 15, y);
    if (t) t.kind = y === 8 || y === 9 ? 'bridge' : 'water';
  }

  // Connecting paths across Farm
  carveLine(tiles, width, 3, 5, 3, 6, 'path');
  carveLine(tiles, width, 13, 1, 13, 6, 'path'); // North trail to Whispering Woods
  carveLine(tiles, width, 13, 11, 13, 16, 'path'); // South trail to Goldenfield
  paintRect(tiles, width, 14, 8, 26, 9, 'path'); // Main road across bridge -> East gate to Willowbrook Village
  const bridge1 = getTileAt(tiles, width, 15, 8);
  const bridge2 = getTileAt(tiles, width, 15, 9);
  if (bridge1) bridge1.kind = 'bridge';
  if (bridge2) bridge2.kind = 'bridge';

  // East Farm Yard & Outbuildings (preserves walkable (20, 10) & building at (22, 3) for rules.test.ts)
  paintRect(tiles, width, 18, 6, 25, 12, 'plaza');

  // Windmill / Grain Silo (x: 17..18, y: 2..4)
  paintRect(tiles, width, 17, 2, 18, 4, 'building', 'windmill');

  // Farm Storage Shed (x: 21..23, y: 2..4 — includes (22, 3), door walks to y=5)
  paintRect(tiles, width, 21, 2, 23, 4, 'building', 'storage_shed');

  // Chicken Coop in South-East Pasture (x: 18..20, y: 14..15)
  paintRect(tiles, width, 18, 14, 20, 15, 'building', 'coop');

  // Fruit Tree Orchard (harvestable fruit trees!)
  const orchardCoords: Array<[number, number]> = [
    [24, 13],
    [25, 14],
    [23, 15],
    [25, 5],
  ];
  for (const [ox, oy] of orchardCoords) {
    const ot = getTileAt(tiles, width, ox, oy);
    if (ot) {
      ot.kind = 'tree';
      ot.fruitReady = true;
    }
  }

  // Starter crops, weeds, rocks & fences
  for (const t of tiles) {
    if (t.kind === 'farmable') {
      if (t.x >= 5 && t.x <= 7 && t.y >= 7 && t.y <= 9) {
        t.tilled = true;
      } else {
        const weed = t.x >= 10 && rng() < 0.25;
        const rock = !weed && t.x >= 12 && rng() < 0.12;
        t.weed = weed;
        t.rock = rock;
      }
    } else if (t.kind === 'grass') {
      if (t.x === 9 && t.y === 4) t.gadget = 'stone_well';
      else if (t.y === 5 && ((t.x >= 4 && t.x <= 6) || (t.x >= 9 && t.x <= 12))) t.gadget = 'fence';
      else if (t.x === 8 && t.y === 5) t.gadget = 'gate';
      else if (t.y === 12 && (t.x === 6 || t.x === 7 || t.x === 9 || t.x === 10)) t.gadget = 'fence';
      else if (t.x === 8 && t.y === 12) t.gadget = 'gate';
      else if (t.x === 6 && t.y === 13) t.gadget = 'hay_bale';
      else if ((t.x === 2 && t.y === 5) || (t.x === 19 && t.y === 5)) t.gadget = 'flower_bed';
      else if (t.x === 14 && t.y === 7) t.gadget = 'signpost';
      else if ((t.x === 10 && t.y === 14) || (t.x === 16 && t.y === 13)) t.gadget = 'decor_rock';
      else if (
        (t.x === 16 && t.y === 6) ||
        (t.x === 16 && t.y === 11) ||
        (t.x === 2 && t.y === 11) ||
        (t.x === 20 && t.y === 5)
      ) {
        t.gadget = 'bush';
      } else if (t.x === 25 && t.y === 3) {
        t.gadget = 'crystal_cluster';
      }
    }
  }

  const starterPlot = getTileAt(tiles, width, 5, 7);
  if (starterPlot) {
    starterPlot.crop = {
      cropId: 'turnip',
      stage: 2,
      daysGrown: 1,
      watered: false,
      fertilized: false,
      wilted: false,
      qualityBonus: 0,
    };
  }

  ensurePortalClearings(tiles, width, height, 'meadow');
  return tiles;
}

export function buildWillowbrookGrid(width: number = MAP_WIDTH, height: number = MAP_HEIGHT): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'tree', 'grass');

  // Village cobblestone square
  paintRect(tiles, width, 8, 6, 19, 12, 'plaza');

  // Main cross roads
  carveLine(tiles, width, 1, 9, 26, 9, 'path'); // West Farm <-> Plaza <-> East Sunpetal Coast
  carveLine(tiles, width, 13, 6, 13, 16, 'path'); // South Moonlake road
  carveLine(tiles, width, 6, 1, 6, 9, 'path'); // NW Whispering Woods road
  carveLine(tiles, width, 20, 1, 20, 9, 'path'); // NE Mountain Pass road

  // Decorative canal/brook on West edge with bridge
  for (let y = 1; y <= height - 2; y++) {
    if (y === 8 || y === 9) continue;
    if (y <= 6 || y >= 12) {
      const t = getTileAt(tiles, width, 2, y);
      if (t) t.kind = 'water';
    }
  }
  const br = getTileAt(tiles, width, 2, 9);
  if (br) br.kind = 'bridge';

  // Functional Enterable Village Buildings
  paintRect(tiles, width, 3, 2, 5, 4, 'building', 'shop'); // General Store
  paintRect(tiles, width, 9, 2, 11, 4, 'building', 'blacksmith'); // Blacksmith
  paintRect(tiles, width, 15, 2, 18, 4, 'building', 'restaurant'); // Restaurant / Bakery
  paintRect(tiles, width, 22, 2, 25, 4, 'building', 'clinic'); // Clinic
  paintRect(tiles, width, 3, 13, 6, 15, 'building', 'inn'); // Willowbrook Inn
  paintRect(tiles, width, 15, 14, 17, 15, 'building', 'guild_market'); // Guild & Market Board
  paintRect(tiles, width, 21, 13, 24, 15, 'building', 'npc_house'); // Villager Cottage

  // Village Square Fountain
  paintRect(tiles, width, 13, 8, 14, 9, 'building', 'fountain');

  // Decorative gardens & flower beds
  const flowerSpots: Array<[number, number]> = [
    [8, 6],
    [19, 6],
    [8, 12],
    [19, 12],
    [11, 8],
    [16, 8],
    [4, 5],
    [17, 5],
  ];
  for (const [fx, fy] of flowerSpots) {
    const t = getTileAt(tiles, width, fx, fy);
    if (t && t.kind !== 'building') t.gadget = 'flower_bed';
  }

  ensurePortalClearings(tiles, width, height, 'willowbrook');
  return tiles;
}

export function buildWhisperwoodGrid(
  season: Season,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random,
  openedChests: string[] = []
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'tree', 'grass');

  // Dense interior forest groves separating clearings & secret paths
  const groves: Array<[number, number, number, number]> = [
    [6, 2, 10, 5],
    [16, 2, 18, 5],
    [3, 11, 7, 14],
    [16, 11, 19, 14],
    [22, 11, 25, 13],
    [2, 5, 4, 7],
  ];
  for (const [x1, y1, x2, y2] of groves) {
    paintRect(tiles, width, x1, y1, x2, y2, 'tree');
  }

  // Forest stream & small waterfall pool
  paintRect(tiles, width, 19, 3, 23, 6, 'water');
  carveLine(tiles, width, 21, 6, 21, 12, 'water');

  // Winding trails & hidden path to North-West secret chest clearing
  carveLine(tiles, width, 1, 9, 26, 9, 'path'); // East-West trail + wooden bridge at x=21
  carveLine(tiles, width, 13, 1, 13, 16, 'path'); // North-South trail
  carveLine(tiles, width, 22, 9, 22, 16, 'path'); // SE branch to Willowbrook
  carveLine(tiles, width, 13, 7, 5, 7, 'path');
  carveLine(tiles, width, 5, 7, 5, 3, 'path'); // Secret path into NW grove!
  paintRect(tiles, width, 3, 2, 5, 4, 'grass'); // Secret clearing

  const streamBridge = getTileAt(tiles, width, 21, 9);
  if (streamBridge) streamBridge.kind = 'bridge';

  ensurePortalClearings(tiles, width, height, 'whisperwood');
  seedSeasonalForageables(tiles, 'whisperwood', season, width, height, rng, openedChests);
  return tiles;
}

export function buildMountainPassGrid(
  season: Season,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'cave_wall', 'grass');

  // Rocky cliff formations & north face around Mine Entrance
  paintRect(tiles, width, 1, 1, 11, 2, 'cave_wall');
  paintRect(tiles, width, 17, 1, 26, 2, 'cave_wall');
  paintRect(tiles, width, 12, 1, 16, 2, 'cave_wall');
  paintRect(tiles, width, 6, 6, 9, 8, 'cave_wall');
  paintRect(tiles, width, 18, 11, 21, 13, 'cave_wall');

  // Mountain waterfall & emerald basin
  paintRect(tiles, width, 21, 3, 25, 6, 'water');

  // Winding trails
  carveLine(tiles, width, 13, 16, 13, 10, 'path');
  carveLine(tiles, width, 13, 10, 14, 10, 'path');
  carveLine(tiles, width, 14, 10, 14, 3, 'path'); // Approaches Mine Entrance at (14, 3)!
  carveLine(tiles, width, 1, 9, 26, 9, 'path');
  carveLine(tiles, width, 4, 2, 4, 9, 'path'); // NW climb to Frostpeak

  // Decorative pines along mountain ridges
  [[3, 5], [3, 13], [24, 14], [10, 13], [17, 5]].forEach(([tx, ty]) => {
    const t = getTileAt(tiles, width, tx, ty);
    if (t && t.kind === 'grass') t.kind = 'tree';
  });

  ensurePortalClearings(tiles, width, height, 'mountain_pass');
  seedRegionOres(tiles, 'mountain_pass', width, rng);
  seedSeasonalForageables(tiles, 'mountain_pass', season, width, height, rng);
  return tiles;
}

export function buildCaveFloorGrid(
  mapId: 'crystal_cave' | 'azure_grotto' | 'deep_cavern' | 'ice_cavern',
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random,
  openedChests: string[] = []
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'cave_wall', 'grass');

  if (mapId === 'crystal_cave') {
    // Floor 1: Winding tunnel ribs & mine track corridor
    const walls: Array<[number, number, number, number]> = [
      [4, 3, 7, 5],
      [9, 12, 11, 14],
      [17, 4, 19, 6],
      [21, 11, 24, 13],
      [4, 11, 5, 13],
    ];
    walls.forEach(([x1, y1, x2, y2]) => paintRect(tiles, width, x1, y1, x2, y2, 'cave_wall'));
    paintRect(tiles, width, 12, 5, 15, 7, 'water'); // Underground mineral spring
    carveLine(tiles, width, 13, 16, 13, 9, 'path');
    carveLine(tiles, width, 4, 9, 24, 9, 'path');
    carveLine(tiles, width, 24, 9, 24, 3, 'path'); // Path to Ladder Down F2
  } else if (mapId === 'azure_grotto') {
    // Floor 2: Dramatic Azure Underground Lake with Catwalk Bridges!
    const walls: Array<[number, number, number, number]> = [
      [3, 3, 6, 5],
      [20, 3, 24, 5],
      [6, 13, 8, 15],
      [18, 12, 20, 14],
    ];
    walls.forEach(([x1, y1, x2, y2]) => paintRect(tiles, width, x1, y1, x2, y2, 'cave_wall'));

    // Central Azure Lake
    paintRect(tiles, width, 9, 5, 17, 11, 'water');
    // Catwalk wooden bridge across the Azure Lake!
    paintRect(tiles, width, 9, 8, 17, 9, 'bridge');
    paintRect(tiles, width, 13, 5, 14, 11, 'bridge');

    carveLine(tiles, width, 3, 15, 3, 9, 'path'); // From F1 Ladder Up
    carveLine(tiles, width, 3, 9, 9, 9, 'path');
    carveLine(tiles, width, 17, 9, 24, 9, 'path');
    carveLine(tiles, width, 24, 9, 24, 14, 'path'); // To F3 Ladder Down
  } else if (mapId === 'deep_cavern') {
    // Floor 3: Deep Gemstone Vault & Secret Chamber
    const walls: Array<[number, number, number, number]> = [
      [5, 5, 7, 7],
      [8, 12, 10, 14],
      [17, 3, 19, 6],
      [21, 9, 25, 10],
      [21, 5, 22, 6], // Forms secret chamber entrance at (23..25, 2..4)!
    ];
    walls.forEach(([x1, y1, x2, y2]) => paintRect(tiles, width, x1, y1, x2, y2, 'cave_wall'));

    paintRect(tiles, width, 2, 11, 4, 14, 'water');
    paintRect(tiles, width, 22, 13, 25, 15, 'water');
    carveLine(tiles, width, 3, 3, 3, 9, 'path'); // Ladder Up to F2
    carveLine(tiles, width, 3, 9, 20, 9, 'path');
    carveLine(tiles, width, 13, 9, 13, 16, 'path'); // Mine Lift Exit
    carveLine(tiles, width, 20, 9, 20, 3, 'path');
    carveLine(tiles, width, 20, 3, 24, 3, 'path'); // Into Secret Treasure Chamber!
  } else {
    // Ice Cavern
    const walls: Array<[number, number, number, number]> = [
      [6, 3, 8, 5],
      [10, 11, 12, 13],
      [17, 3, 20, 5],
      [22, 12, 24, 14],
    ];
    walls.forEach(([x1, y1, x2, y2]) => paintRect(tiles, width, x1, y1, x2, y2, 'cave_wall'));
    paintRect(tiles, width, 19, 7, 23, 10, 'water'); // Subterranean frozen pool
    carveLine(tiles, width, 13, 16, 13, 9, 'path');
    carveLine(tiles, width, 4, 9, 18, 9, 'path');
    carveLine(tiles, width, 4, 9, 4, 3, 'path');
  }

  ensurePortalClearings(tiles, width, height, mapId);
  seedRegionOres(tiles, mapId, width, rng);
  seedSeasonalForageables(tiles, mapId, 'winter', width, height, rng, openedChests);
  return tiles;
}

export function buildSuncoastGrid(
  season: Season,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'tree', 'grass');

  // Golden beach belt (tiles x: 11..19 rendered sandy-warm via path/beach cues)
  paintRect(tiles, width, 12, 1, 19, 16, 'path');

  // Deep Ocean on East side (x: 20..26)
  paintRect(tiles, width, 20, 1, 26, 16, 'water');

  // Wooden Harbor Pier & Fishing Docks projecting into the ocean!
  paintRect(tiles, width, 18, 9, 22, 10, 'bridge');

  // Coastal Lighthouse (x: 16..17, y: 2..4)
  paintRect(tiles, width, 16, 2, 17, 4, 'building', 'lighthouse');

  // Coastal Cliff Café / Harbor Shack (x: 5..7, y: 3..5)
  paintRect(tiles, width, 5, 3, 7, 5, 'building', 'npc_house');

  // Roads connecting West Village, North Sakura Ridge, South Moonlake, and Harbor Pier
  carveLine(tiles, width, 1, 9, 19, 9, 'path');
  carveLine(tiles, width, 13, 1, 13, 16, 'path');

  // Palm clusters on west shore
  [[3, 12], [4, 13], [8, 4], [9, 13]].forEach(([tx, ty]) => {
    const t = getTileAt(tiles, width, tx, ty);
    if (t && t.kind === 'grass') t.kind = 'tree';
  });

  ensurePortalClearings(tiles, width, height, 'suncoast');
  seedSeasonalForageables(tiles, 'suncoast', season, width, height, rng);
  return tiles;
}

export function buildStarlightIslandGrid(
  season: Season,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random,
  openedChests: string[] = []
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'water', 'water');

  // Lush central island oasis (x: 4..23, y: 3..14)
  paintRect(tiles, width, 5, 4, 22, 13, 'grass');
  paintRect(tiles, width, 4, 6, 23, 11, 'path'); // Sandy ring / beach edge

  // Wooden Arrival Pier on West shore
  paintRect(tiles, width, 2, 9, 5, 10, 'bridge');
  carveLine(tiles, width, 5, 9, 19, 9, 'path');

  // Island Beacon / Shrine
  paintRect(tiles, width, 13, 4, 14, 5, 'building', 'lighthouse');

  // Palm grove framing island edges
  [[7, 5], [8, 12], [17, 5], [20, 7], [15, 12]].forEach(([tx, ty]) => {
    const t = getTileAt(tiles, width, tx, ty);
    if (t && t.kind === 'grass') t.kind = 'tree';
  });

  ensurePortalClearings(tiles, width, height, 'starlight_island');
  seedSeasonalForageables(tiles, 'starlight_island', season, width, height, rng, openedChests);
  return tiles;
}

export function buildFrostpeakGrid(
  season: Season,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'tree', 'grass');

  // Frozen reflective lake (x: 4..10, y: 6..10)
  paintRect(tiles, width, 4, 6, 10, 10, 'water');
  // Ice bridge across part of frozen lake
  paintRect(tiles, width, 7, 10, 7, 10, 'bridge');

  // Rocky ridges around NE Ice Cave Entrance (19, 3)
  paintRect(tiles, width, 17, 1, 21, 2, 'cave_wall');

  // Snowy mountain trails
  carveLine(tiles, width, 1, 9, 26, 9, 'path');
  carveLine(tiles, width, 13, 3, 13, 16, 'path');
  carveLine(tiles, width, 13, 9, 19, 9, 'path');
  carveLine(tiles, width, 19, 9, 19, 3, 'path'); // Approach Ice Cave Entrance!

  // Snowy pine clusters
  [[3, 3], [5, 13], [6, 14], [15, 5], [22, 13], [23, 12], [24, 5]].forEach(([tx, ty]) => {
    const t = getTileAt(tiles, width, tx, ty);
    if (t && t.kind === 'grass') t.kind = 'tree';
  });

  ensurePortalClearings(tiles, width, height, 'frostpeak');
  seedRegionOres(tiles, 'frostpeak', width, rng);
  seedSeasonalForageables(tiles, 'frostpeak', season, width, height, rng);
  return tiles;
}

export function buildSideRegionGrid(
  mapId: 'moonlake' | 'goldenfield' | 'sakura_ridge' | 'lavender_vale',
  season: Season,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random
): FarmTile[] {
  const tiles = makeBaseGrid(width, height, 'tree', 'grass');

  if (mapId === 'moonlake') {
    paintRect(tiles, width, 9, 5, 18, 12, 'water');
    paintRect(tiles, width, 13, 5, 14, 12, 'bridge'); // Moon Pier Bridge
    carveLine(tiles, width, 1, 9, 26, 9, 'path');
    carveLine(tiles, width, 13, 1, 13, 16, 'path');
    paintRect(tiles, width, 13, 5, 14, 12, 'bridge');
    const brL = getTileAt(tiles, width, 9, 9);
    const brR = getTileAt(tiles, width, 18, 9);
    if (brL) brL.kind = 'bridge';
    if (brR) brR.kind = 'bridge';
  } else if (mapId === 'goldenfield') {
    paintRect(tiles, width, 5, 6, 11, 11, 'farmable');
    paintRect(tiles, width, 16, 6, 22, 11, 'farmable');
    carveLine(tiles, width, 13, 1, 13, 16, 'path');
    carveLine(tiles, width, 1, 9, 26, 9, 'path');
    [[4, 3], [5, 3], [22, 3], [23, 4], [4, 14], [22, 14]].forEach(([tx, ty]) => {
      const t = getTileAt(tiles, width, tx, ty);
      if (t) {
        t.kind = 'tree';
        t.fruitReady = true;
      }
    });
  } else if (mapId === 'sakura_ridge') {
    paintRect(tiles, width, 10, 6, 17, 11, 'plaza');
    paintRect(tiles, width, 13, 8, 14, 9, 'building', 'fountain');
    carveLine(tiles, width, 1, 9, 26, 9, 'path');
    carveLine(tiles, width, 13, 1, 13, 16, 'path');
    [[6, 4], [8, 4], [19, 4], [21, 5], [7, 14], [20, 14]].forEach(([tx, ty]) => {
      const t = getTileAt(tiles, width, tx, ty);
      if (t && t.kind === 'grass') t.kind = 'tree';
    });
  } else {
    // lavender_vale
    paintRect(tiles, width, 19, 11, 24, 14, 'water');
    carveLine(tiles, width, 1, 9, 26, 9, 'path');
    carveLine(tiles, width, 13, 1, 13, 16, 'path');
    [[5, 5], [7, 5], [16, 4], [18, 4], [6, 13], [8, 14]].forEach(([tx, ty]) => {
      const t = getTileAt(tiles, width, tx, ty);
      if (t && t.kind === 'grass') t.gadget = 'flower_bed';
    });
  }

  ensurePortalClearings(tiles, width, height, mapId);
  seedSeasonalForageables(tiles, mapId, season, width, height, rng);
  return tiles;
}

export function createRegionGrid(
  mapId: WorldMapId,
  season: Season = 'spring',
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random,
  openedChests: string[] = []
): FarmTile[] {
  switch (mapId) {
    case 'meadow':
      return buildGreenvaleFarmGrid(width, height, rng);
    case 'willowbrook':
      return buildWillowbrookGrid(width, height);
    case 'whisperwood':
      return buildWhisperwoodGrid(season, width, height, rng, openedChests);
    case 'mountain_pass':
      return buildMountainPassGrid(season, width, height, rng);
    case 'crystal_cave':
    case 'azure_grotto':
    case 'deep_cavern':
    case 'ice_cavern':
      return buildCaveFloorGrid(mapId, width, height, rng, openedChests);
    case 'suncoast':
      return buildSuncoastGrid(season, width, height, rng);
    case 'starlight_island':
      return buildStarlightIslandGrid(season, width, height, rng, openedChests);
    case 'frostpeak':
      return buildFrostpeakGrid(season, width, height, rng);
    case 'moonlake':
    case 'goldenfield':
    case 'sakura_ridge':
    case 'lavender_vale':
      return buildSideRegionGrid(mapId, season, width, height, rng);
    default:
      return buildGreenvaleFarmGrid(width, height, rng);
  }
}
