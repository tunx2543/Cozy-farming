import {
  CROPS,
  DAYS_PER_SEASON,
  FESTIVALS,
  ITEMS,
  MAP_HEIGHT,
  MAP_WIDTH,
  SHOP_UPGRADE_REQUIREMENTS,
  VILLAGERS,
  WEATHER_CATALOG,
} from './catalog';
import type {
  AnimalEntity,
  FarmTile,
  FestivalDef,
  GuildData,
  OreType,
  Season,
  WeatherEffect,
  WeatherType,
  WorldMapId,
} from './types';

export function createInitialFarmGrid(
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random
): FarmTile[] {
  const tiles: FarmTile[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let kind: FarmTile['kind'] = 'grass';
      let buildingId: string | undefined;

      // Perimeter trees (leaving clear wide paths inside)
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        kind = 'tree';
      }

      // Farmhouse (top-left x: 2..5, y: 2..4)
      if (x >= 2 && x <= 5 && y >= 2 && y <= 4) {
        kind = 'building';
        buildingId = 'farmhouse';
      }

      // Shipping bin (x: 6, y: 4)
      if (x === 6 && y === 4) {
        kind = 'building';
        buildingId = 'shipping_bin';
      }

      // Animal Barn (x: 2..5, y: 12..14)
      if (x >= 2 && x <= 5 && y >= 12 && y <= 14) {
        kind = 'building';
        buildingId = 'barn';
      }

      // Pond & Well (x: 11..14, y: 13..15)
      if (x >= 11 && x <= 14 && y >= 13 && y <= 15) {
        kind = 'water';
      }

      // Main Farmable Soil Area (x: 4..13, y: 6..11)
      if (x >= 4 && x <= 13 && y >= 6 && y <= 11) {
        kind = 'farmable';
      }

      // Paths connecting Farmhouse -> Farm -> Bridge -> Town Plaza
      if ((x === 3 && y === 5) || (y === 8 && x >= 14 && x <= 17) || (y === 9 && x >= 14 && x <= 17)) {
        kind = 'path';
      }

      // River & Wooden Bridge separating Farm & Town (x: 15, y: 1..16 except bridge at y=8..9)
      if (x === 15 && y >= 1 && y <= height - 2) {
        kind = y === 8 || y === 9 ? 'bridge' : 'water';
      }

      // Town Cobblestone Plaza (x: 18..25, y: 6..13)
      if (x >= 18 && x <= 25 && y >= 6 && y <= 13) {
        kind = 'plaza';
      }

      // Windmill (between farm & town river bank x: 17..18, y: 2..4)
      if (x >= 17 && x <= 18 && y >= 2 && y <= 4) {
        kind = 'building';
        buildingId = 'windmill';
      }

      // Somchai's Upgradeable General Shop (x: 20..24, y: 2..4)
      if (x >= 20 && x <= 24 && y >= 2 && y <= 4) {
        kind = 'building';
        buildingId = 'shop';
      }

      // Guild & Central Marketplace Board (x: 18..20, y: 14..15)
      if (x >= 18 && x <= 20 && y >= 14 && y <= 15) {
        kind = 'building';
        buildingId = 'guild_market';
      }

      // Plaza Fountain (x: 21..22, y: 9..10)
      if ((x === 21 || x === 22) && (y === 9 || y === 10)) {
        kind = 'building';
        buildingId = 'fountain';
      }

      const weed = kind === 'farmable' && x >= 10 && rng() < 0.25;
      const rock = kind === 'farmable' && !weed && x >= 12 && rng() < 0.12;

      let gadget: FarmTile['gadget'] = null;
      if (kind === 'grass') {
        if (x === 9 && y === 4) {
          gadget = 'stone_well';
        } else if (y === 5 && ((x >= 4 && x <= 6) || (x >= 9 && x <= 12))) {
          gadget = 'fence';
        } else if (x === 8 && y === 5) {
          gadget = 'gate';
        } else if (y === 12 && (x === 6 || x === 7 || x === 9 || x === 10)) {
          gadget = 'fence';
        } else if (x === 8 && y === 12) {
          gadget = 'gate';
        } else if (x === 6 && y === 13) {
          gadget = 'hay_bale';
        } else if ((x === 2 && y === 5) || (x === 19 && y === 5)) {
          gadget = 'flower_bed';
        }
      }

      tiles.push({
        x,
        y,
        kind,
        tilled: kind === 'farmable' && x >= 5 && x <= 7 && y >= 7 && y <= 9,
        watered: false,
        weed,
        rock,
        gadget,
        crop: null,
        buildingId,
      });
    }
  }

  // Starter crops on two tilled plots so first-time farm looks alive
  const starterPlot = tiles.find((t) => t.x === 5 && t.y === 7);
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

  return tiles;
}

function pickCaveOreType(mapId: WorldMapId, rng: () => number): OreType {
  const r = rng();
  if (mapId === 'deep_cavern') {
    if (r < 0.14) return 'diamond_gem';
    if (r < 0.34) return 'emerald_gem';
    if (r < 0.56) return 'amethyst_gem';
    if (r < 0.78) return 'gold_ore';
    if (r < 0.92) return 'iron_ore';
    return 'copper_ore';
  }
  if (r < 0.1) return 'amethyst_gem';
  if (r < 0.22) return 'gold_ore';
  if (r < 0.45) return 'iron_ore';
  if (r < 0.76) return 'copper_ore';
  return 'stone';
}

export function seedCaveOres(
  tiles: FarmTile[],
  mapId: WorldMapId,
  rng: () => number = Math.random
): number {
  let seeded = 0;
  for (const t of tiles) {
    if (t.kind !== 'grass') continue;
    // Keep spawn & portal corridors completely clear of ore boulders
    if (t.x >= 13 && t.x <= 18 && t.y >= 7 && t.y <= 11) continue;
    if (Math.hypot(t.x - 13, t.y - 1) <= 1.8) continue;
    if (Math.hypot(t.x - 26, t.y - 9) <= 1.8) continue;
    if (Math.hypot(t.x - 13, t.y - 16) <= 1.8) continue;
    if (Math.hypot(t.x - 1, t.y - 9) <= 1.8) continue;
    if (t.rock && t.ore) continue;
    if (rng() < (mapId === 'deep_cavern' ? 0.2 : 0.18)) {
      t.rock = true;
      t.ore = pickCaveOreType(mapId, rng);
      seeded++;
    }
  }
  return seeded;
}

export function createCaveGrid(
  mapId: WorldMapId,
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT,
  rng: () => number = Math.random
): FarmTile[] {
  const tiles: FarmTile[] = [];
  const wallSet = new Set<string>();
  const waterSet = new Set<string>();

  // Natural cavern rock pillars forming winding mining chambers
  const pillarGroups: Array<[number, number, number, number]> =
    mapId === 'deep_cavern'
      ? [
          [4, 4, 6, 6],
          [8, 12, 10, 14],
          [17, 3, 19, 5],
          [22, 12, 24, 14],
          [4, 11, 5, 13],
        ]
      : [
          [5, 3, 7, 5],
          [9, 12, 11, 14],
          [18, 4, 20, 6],
          [21, 12, 23, 14],
          [4, 12, 5, 14],
        ];

  for (const [x1, y1, x2, y2] of pillarGroups) {
    for (let py = y1; py <= y2; py++) {
      for (let px = x1; px <= x2; px++) {
        wallSet.add(`${px},${py}`);
      }
    }
  }

  // Underground mineral pool for cave ambience & rare fishing
  for (let wy = 5; wy <= 7; wy++) {
    for (let wx = 22; wx <= 24; wx++) {
      waterSet.add(`${wx},${wy}`);
      wallSet.delete(`${wx},${wy}`);
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let kind: FarmTile['kind'] = 'grass';
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        kind = 'cave_wall';
      } else if (wallSet.has(`${x},${y}`)) {
        kind = 'cave_wall';
      } else if (waterSet.has(`${x},${y}`)) {
        kind = 'water';
      } else if (
        (y === 9 && x >= 1 && x <= 26) ||
        (x === 13 && y >= 1 && y <= 16) ||
        (x === 17 && y >= 8 && y <= 10)
      ) {
        kind = 'path';
      }

      tiles.push({
        x,
        y,
        kind,
        tilled: false,
        watered: false,
        weed: false,
        rock: false,
        ore: null,
        gadget: null,
        crop: null,
      });
    }
  }

  seedCaveOres(tiles, mapId, rng);
  return tiles;
}

export function createInitialAnimals(): AnimalEntity[] {
  return [
    {
      id: 'pet_dog_1',
      kind: 'dog',
      nameTh: 'เจ้าโบ้',
      x: 7,
      y: 5,
      affection: 2,
      pettedToday: false,
      fedToday: false,
      productReady: false,
      isPet: true,
    },
    {
      id: 'livestock_chicken_1',
      kind: 'chicken',
      nameTh: 'กุ๊กไก่',
      x: 7,
      y: 13,
      affection: 1,
      pettedToday: false,
      fedToday: false,
      productReady: true,
      isPet: false,
    },
    {
      id: 'livestock_duck_1',
      kind: 'duck',
      nameTh: 'เป็ดก๊าบ',
      x: 10,
      y: 13,
      affection: 1,
      pettedToday: false,
      fedToday: false,
      productReady: true,
      isPet: false,
    },
    {
      id: 'livestock_rabbit_1',
      kind: 'rabbit',
      nameTh: 'ปุกปุย',
      x: 8,
      y: 14,
      affection: 1,
      pettedToday: false,
      fedToday: false,
      productReady: false,
      isPet: false,
    },
  ];
}

export function pickWeatherForSeason(season: Season, rng: () => number = Math.random): WeatherType {
  const r = rng();
  switch (season) {
    case 'spring':
      if (r < 0.55) return 'sunny';
      if (r < 0.88) return 'rainy';
      return 'storm';
    case 'summer':
      if (r < 0.48) return 'sunny';
      if (r < 0.72) return 'heatwave';
      if (r < 0.88) return 'rainy';
      return 'storm';
    case 'autumn':
      if (r < 0.52) return 'sunny';
      if (r < 0.82) return 'rainy';
      return 'storm';
    case 'winter':
      if (r < 0.58) return 'snow';
      if (r < 0.9) return 'sunny';
      return 'storm';
  }
}

export function getWeatherCropEffect(weather: WeatherType): WeatherEffect {
  return WEATHER_CATALOG[weather];
}

export function advanceCalendarDay(
  year: number,
  season: Season,
  day: number
): { year: number; season: Season; day: number } {
  const order: Season[] = ['spring', 'summer', 'autumn', 'winter'];
  if (day < DAYS_PER_SEASON) {
    return { year, season, day: day + 1 };
  }
  const idx = order.indexOf(season);
  if (idx < order.length - 1) {
    return { year, season: order[idx + 1], day: 1 };
  }
  return { year: year + 1, season: 'spring', day: 1 };
}

export function getFestivalForDay(season: Season, day: number): FestivalDef | null {
  return FESTIVALS.find((f) => f.season === season && f.day === day) || null;
}

export function hasScarecrowProtection(tiles: FarmTile[], x: number, y: number): boolean {
  return tiles.some(
    (t) => t.gadget === 'scarecrow' && Math.abs(t.x - x) <= 2 && Math.abs(t.y - y) <= 2
  );
}

export function hasSprinklerCoverage(tiles: FarmTile[], x: number, y: number): boolean {
  return tiles.some(
    (t) => t.gadget === 'sprinkler' && Math.abs(t.x - x) <= 1 && Math.abs(t.y - y) <= 1
  );
}

export function advanceAllTilesDay(
  tiles: FarmTile[],
  season: Season,
  weather: WeatherType,
  rng: () => number = Math.random
): { tiles: FarmTile[]; stormDamagedCount: number; wiltedCount: number; grownCount: number } {
  const effect = getWeatherCropEffect(weather);
  let stormDamagedCount = 0;
  let wiltedCount = 0;
  let grownCount = 0;

  const updated = tiles.map((tile) => {
    const nextTile: FarmTile = {
      ...tile,
      crop: tile.crop ? { ...tile.crop } : null,
    };

    const sprinklerCovers = hasSprinklerCoverage(tiles, tile.x, tile.y);
    const scarecrowProtected = hasScarecrowProtection(tiles, tile.x, tile.y);
    const isGreenhouse = tile.gadget === 'greenhouse_bed';

    // Check if watered yesterday OR auto-watered by weather/sprinkler
    const wasWatered = tile.watered || effect.autoWater || sprinklerCovers;

    if (nextTile.crop) {
      const def = CROPS[nextTile.crop.cropId];
      if (!def) {
        nextTile.crop = null;
      } else {
        // 1. Season / Frost check
        const validSeason = def.seasons.includes(season) || isGreenhouse;
        const frozenBySnow = effect.frostFreeze && !def.winterHardy && !isGreenhouse;

        if (!validSeason || frozenBySnow) {
          if (!isGreenhouse) {
            nextTile.crop.wilted = true;
            wiltedCount++;
          }
        } else if (!nextTile.crop.wilted) {
          // 2. Storm damage check (if unprotected & not stormSturdy)
          if (
            effect.stormDamageChance > 0 &&
            !scarecrowProtected &&
            !isGreenhouse &&
            !def.stormSturdy &&
            rng() < effect.stormDamageChance
          ) {
            nextTile.crop.wilted = true;
            stormDamagedCount++;
          } else if (effect.heatWiltRisk && !wasWatered && !def.heatTolerant && !isGreenhouse) {
            // 3. Heatwave drought check: unwatered non-tolerant crops wilt!
            nextTile.crop.wilted = true;
            wiltedCount++;
          } else if (wasWatered) {
            // 4. Growth progression
            let growthStep = 1;
            if (def.waterLoving && effect.growthBonus > 0 && rng() < effect.growthBonus) {
              growthStep = 2;
            }
            if (nextTile.crop.fertilized && rng() < 0.35) {
              nextTile.crop.qualityBonus = Math.min(2, nextTile.crop.qualityBonus + 1);
            }
            nextTile.crop.daysGrown += growthStep;
            const ratio = Math.min(1, nextTile.crop.daysGrown / def.daysToGrow);
            nextTile.crop.stage = Math.min(def.maxStage, Math.floor(ratio * def.maxStage));
            if (nextTile.crop.stage >= def.maxStage) {
              grownCount++;
            }
          }
        }
      }
    }

    // Morning soil hydration state for the new day:
    // Auto-watered if raining/snowing/storm OR covered by sprinkler
    nextTile.watered = nextTile.tilled && (effect.autoWater || sprinklerCovers);
    if (nextTile.crop) {
      nextTile.crop.watered = nextTile.watered;
    }

    return nextTile;
  });

  return { tiles: updated, stormDamagedCount, wiltedCount, grownCount };
}

export function calculateGuildLevel(xp: number): number {
  if (xp >= 1200) return 5;
  if (xp >= 700) return 4;
  if (xp >= 350) return 3;
  if (xp >= 150) return 2;
  return 1;
}

export function getGuildBuffs(level: number): {
  sellMultiplier: number;
  staminaBonus: number;
  buffsTh: string[];
} {
  const buffsTh: string[] = ['แชทกิลด์และคลังร่วม'];
  let sellMultiplier = 1.0;
  let staminaBonus = 0;

  if (level >= 2) {
    sellMultiplier = 1.1;
    buffsTh.push('ราคาขายผลผลิต +10%');
  }
  if (level >= 3) {
    staminaBonus = 15;
    buffsTh.push('พลังงานสูงสุด +15');
  }
  if (level >= 4) {
    sellMultiplier = 1.2;
    buffsTh.push('ราคาขายผลผลิต +20%');
  }
  if (level >= 5) {
    staminaBonus = 30;
    buffsTh.push('พรแห่งแสงตะวัน: พลังงาน +30');
  }

  return { sellMultiplier, staminaBonus, buffsTh };
}

export function calculateSellPrice(
  itemId: string,
  weather: WeatherType,
  guildLevel: number = 1,
  qualityBonus: number = 0
): number {
  const item = ITEMS[itemId];
  if (!item || !item.sellPrice) return 0;
  const weatherMod = WEATHER_CATALOG[weather].priceMultiplier;
  const guildMod = getGuildBuffs(guildLevel).sellMultiplier;
  const qualityMod = qualityBonus === 2 ? 1.5 : qualityBonus === 1 ? 1.25 : 1.0;
  return Math.round(item.sellPrice * weatherMod * guildMod * qualityMod);
}

export function getGiftAffectionGain(villagerId: string, itemId: string): {
  heartsGain: number;
  reaction: 'loved' | 'liked' | 'neutral';
  replyTh: string;
} {
  const v = VILLAGERS[villagerId];
  if (!v) {
    return { heartsGain: 0.25, reaction: 'neutral', replyTh: 'ขอบคุณนะ' };
  }
  if (v.lovedItems.includes(itemId)) {
    return {
      heartsGain: 1.5,
      reaction: 'loved',
      replyTh: `ว้าว! นี่มันของโปรดของ${v.nameTh}เลย ขอบคุณมากๆ นะ! ♥`,
    };
  }
  if (v.likedItems.includes(itemId)) {
    return {
      heartsGain: 0.75,
      reaction: 'liked',
      replyTh: `ดีใจจัง ขอบคุณสำหรับของขวัญชิ้นนี้นะ!`,
    };
  }
  return {
    heartsGain: 0.25,
    reaction: 'neutral',
    replyTh: `ขอบใจนะที่นึกถึงกัน`,
  };
}

export function canProposeMarriage(
  villagerId: string,
  hearts: Record<string, number>,
  hasBlueFeather: boolean,
  marriedTo: string | null
): { ok: boolean; reasonTh?: string } {
  const v = VILLAGERS[villagerId];
  if (!v || !v.isBachelorette) {
    return { ok: false, reasonTh: 'ไม่สามารถขอตัวละครนี้แต่งงานได้' };
  }
  if (marriedTo) {
    return { ok: false, reasonTh: `คุณแต่งงานกับ${VILLAGERS[marriedTo]?.nameTh ?? marriedTo}แล้ว` };
  }
  const currentHearts = hearts[villagerId] ?? 0;
  if (currentHearts < 6) {
    return { ok: false, reasonTh: `ต้องมีความสัมพันธ์อย่างน้อย 6 ดวงใจ (ปัจจุบัน ${currentHearts.toFixed(1)})` };
  }
  if (!hasBlueFeather) {
    return { ok: false, reasonTh: 'ต้องมี "ขนนกสีฟ้าแห่งคำสัญญา" จากร้านค้า Lv.3 ก่อน' };
  }
  return { ok: true };
}

export function canUpgradeShop(
  currentLevel: number,
  gold: number,
  totalShipped: number
): { ok: boolean; reasonTh?: string; nextLevel?: number; goldCost?: number } {
  const req = SHOP_UPGRADE_REQUIREMENTS[currentLevel];
  if (!req) {
    return { ok: false, reasonTh: 'ร้านค้าอัปเกรดถึงระดับสูงสุด (Lv.3) แล้ว' };
  }
  if (totalShipped < req.minShipped) {
    return {
      ok: false,
      reasonTh: `ต้องมียอดขายผลผลิตสะสมอย่างน้อย ${req.minShipped}G (ปัจจุบัน ${totalShipped}G)`,
    };
  }
  if (gold < req.goldCost) {
    return {
      ok: false,
      reasonTh: `ต้องใช้เงิน ${req.goldCost}G เพื่ออัปเกรดร้านค้า`,
    };
  }
  return { ok: true, nextLevel: req.nextLevel, goldCost: req.goldCost };
}

export function createSeedGuilds(): GuildData[] {
  return [
    {
      id: 'guild_sunvale',
      name: 'กิลด์ชาวไร่แสงตะวัน',
      emblem: 'sun',
      leaderName: 'ลุงสมชาย',
      members: ['ลุงสมชาย', 'ฮานะ'],
      xp: 180,
      level: 2,
      treasuryGold: 420,
      cropsContributed: 18,
      buffsTh: getGuildBuffs(2).buffsTh,
    },
    {
      id: 'guild_blossom',
      name: 'สมาคมบุปผาเขียว',
      emblem: 'leaf',
      leaderName: 'ลิลา',
      members: ['ลิลา', 'มีนา'],
      xp: 95,
      level: 1,
      treasuryGold: 200,
      cropsContributed: 9,
      buffsTh: getGuildBuffs(1).buffsTh,
    },
  ];
}

export function isTileWalkable(
  tiles: FarmTile[],
  width: number,
  height: number,
  tx: number,
  ty: number
): boolean {
  if (tx < 1 || ty < 1 || tx >= width - 1 || ty >= height - 1) return false;
  const tile = tiles[ty * width + tx];
  const resolved =
    tile && tile.x === tx && tile.y === ty ? tile : tiles.find((t) => t.x === tx && t.y === ty);
  if (!resolved) return false;
  if (
    resolved.kind === 'water' ||
    resolved.kind === 'tree' ||
    resolved.kind === 'building' ||
    resolved.kind === 'cave_wall'
  ) {
    return false;
  }
  if (resolved.gadget === 'fence' || resolved.gadget === 'stone_well') {
    return false;
  }
  return true;
}

export function findWalkPath(
  tiles: FarmTile[],
  width: number,
  height: number,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number
): Array<{ x: number; y: number }> {
  const sx = Math.max(1, Math.min(width - 2, Math.floor(startX)));
  const sy = Math.max(1, Math.min(height - 2, Math.floor(startY)));
  let gx = Math.max(1, Math.min(width - 2, Math.floor(targetX)));
  let gy = Math.max(1, Math.min(height - 2, Math.floor(targetY)));

  if (!isTileWalkable(tiles, width, height, gx, gy)) {
    let bestDist = Infinity;
    let bestGoal: { x: number; y: number } | null = null;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cx = gx + dx;
        const cy = gy + dy;
        if (isTileWalkable(tiles, width, height, cx, cy)) {
          const d = Math.hypot(cx - sx, cy - sy) + Math.hypot(dx, dy) * 2;
          if (d < bestDist) {
            bestDist = d;
            bestGoal = { x: cx, y: cy };
          }
        }
      }
    }
    if (!bestGoal) return [];
    gx = bestGoal.x;
    gy = bestGoal.y;
  }

  if (sx === gx && sy === gy) {
    return [];
  }

  const total = width * height;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const queue: number[] = [];
  const startIdx = sy * width + sx;
  const goalIdx = gy * width + gx;

  visited[startIdx] = 1;
  queue.push(startIdx);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  let found = false;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === goalIdx) {
      found = true;
      break;
    }
    const cx = cur % width;
    const cy = Math.floor(cur / width);
    for (let i = 0; i < 4; i++) {
      const nx = cx + dirs[i][0];
      const ny = cy + dirs[i][1];
      if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
      const nIdx = ny * width + nx;
      if (visited[nIdx]) continue;
      if (!isTileWalkable(tiles, width, height, nx, ny)) continue;
      visited[nIdx] = 1;
      parent[nIdx] = cur;
      queue.push(nIdx);
    }
  }

  if (!found) return [];

  const path: Array<{ x: number; y: number }> = [];
  let trace = goalIdx;
  while (trace !== -1 && trace !== startIdx) {
    const tx = trace % width;
    const ty = Math.floor(trace / width);
    path.push({ x: tx + 0.5, y: ty + 0.5 });
    trace = parent[trace];
  }
  path.reverse();
  return path;
}

