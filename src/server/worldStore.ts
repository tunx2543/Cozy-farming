import fs from 'node:fs';
import path from 'node:path';
import { ANIMAL_PRICES, CROPS, ITEMS } from '../game/catalog';
import {
  advanceAllTilesDay,
  advanceCalendarDay,
  calculateGuildLevel,
  createCaveGrid,
  createInitialAnimals,
  createInitialFarmGrid,
  createSeedGuilds,
  getGuildBuffs,
  pickWeatherForSeason,
  seedCaveOres,
} from '../game/rules';
import { isCaveMapId, isWorldMapId } from '../game/worldMaps';
import type {
  AnimalEntity,
  AnimalKind,
  FarmTile,
  GadgetType,
  GlobalMultiplayerState,
  GuildData,
  MarketListing,
  RoomState,
} from '../game/types';

interface PersistedWorld {
  rooms: Record<string, RoomState>;
  guilds: GuildData[];
  market: MarketListing[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'sunvale-world.json');

function createSeedMarket(): MarketListing[] {
  const now = Date.now();
  return [
    {
      id: 'mkt_seed_1',
      sellerId: 'npc_mina',
      sellerName: 'มีนา (ร้านดอกไม้)',
      itemId: 'strawberry',
      quantity: 2,
      priceGold: 220,
      createdAt: now - 360000,
    },
    {
      id: 'mkt_seed_2',
      sellerId: 'npc_hana',
      sellerName: 'ฮานะ (โรงนา)',
      itemId: 'milk',
      quantity: 2,
      priceGold: 190,
      createdAt: now - 240000,
    },
    {
      id: 'mkt_seed_3',
      sellerId: 'npc_lila',
      sellerName: 'ลิลา (เรือนกระจก)',
      itemId: 'tomato',
      quantity: 3,
      priceGold: 0,
      barterItemId: 'turnip',
      barterQty: 2,
      createdAt: now - 120000,
    },
    {
      id: 'mkt_seed_4',
      sellerId: 'npc_somchai',
      sellerName: 'ลุงสมชาย',
      itemId: 'fertilizer',
      quantity: 3,
      priceGold: 85,
      createdAt: now - 60000,
    },
  ];
}

function createFreshRoom(roomId: string): RoomState {
  const requestedMapId = roomId.includes('::') ? roomId.split('::')[0] : 'meadow';
  const mapId = isWorldMapId(requestedMapId) ? requestedMapId : 'meadow';
  const isCave = isCaveMapId(mapId);

  const season: RoomState['season'] =
    mapId === 'frostpeak'
      ? 'winter'
      : mapId === 'goldenfield'
        ? 'autumn'
        : mapId === 'suncoast' || mapId === 'moonlake'
          ? 'summer'
          : 'spring';

  if (isCave) {
    return {
      roomId,
      mapId,
      width: 28,
      height: 18,
      year: 1,
      season: 'spring',
      day: 1,
      weather: 'sunny',
      tomorrowWeather: 'sunny',
      tiles: createCaveGrid(mapId),
      animals: [],
      festivalAttendees: [],
      lastUpdated: Date.now(),
    };
  }

  const tiles = createInitialFarmGrid();
  const starterCrop =
    mapId === 'frostpeak'
      ? 'winter_radish'
      : mapId === 'suncoast' || mapId === 'moonlake'
        ? 'tomato'
        : mapId === 'sakura_ridge'
          ? 'strawberry'
          : mapId === 'lavender_vale'
            ? 'moonflower'
            : 'turnip';
  const starterPlot = tiles.find((tile) => tile.x === 5 && tile.y === 7);
  if (starterPlot?.crop) starterPlot.crop.cropId = starterCrop;
  const addTree = (x: number, y: number) => {
    const tile = tiles.find((entry) => entry.x === x && entry.y === y);
    if (tile && tile.kind === 'grass') tile.kind = 'tree';
  };
  const addWater = (x: number, y: number) => {
    const tile = tiles.find((entry) => entry.x === x && entry.y === y);
    if (tile && tile.kind === 'grass') tile.kind = 'water';
  };
  if (mapId === 'whisperwood') {
    [[8, 1], [9, 1], [10, 1], [11, 1], [8, 2], [9, 3], [10, 4], [11, 5], [24, 5], [25, 5], [24, 6], [8, 15], [9, 15], [10, 15], [24, 15], [25, 15]].forEach(([x, y]) => addTree(x, y));
  } else if (mapId === 'moonlake') {
    [[24, 5], [25, 5], [26, 5], [24, 6], [25, 6], [26, 6], [24, 7], [25, 7], [26, 7], [8, 15], [9, 15], [10, 15]].forEach(([x, y]) => addWater(x, y));
  } else if (mapId === 'goldenfield') {
    [[8, 1], [9, 1], [10, 1], [24, 5], [25, 5], [8, 15], [9, 15], [24, 15], [25, 15]].forEach(([x, y]) => addTree(x, y));
  } else if (mapId === 'frostpeak') {
    [[8, 1], [9, 1], [10, 1], [11, 1], [24, 5], [25, 5], [8, 15], [9, 15], [10, 15], [24, 15], [25, 15]].forEach(([x, y]) => addTree(x, y));
  } else if (mapId === 'suncoast') {
    [[8, 1], [9, 1], [10, 1], [24, 5], [25, 5], [8, 15], [9, 15], [24, 15], [25, 15]].forEach(([x, y]) => addTree(x, y));
    [[25, 11], [26, 11], [25, 12], [26, 12]].forEach(([x, y]) => addWater(x, y));
  } else if (mapId === 'sakura_ridge') {
    [[8, 1], [9, 1], [10, 1], [8, 3], [9, 4], [24, 5], [25, 5], [8, 15], [9, 15], [24, 14], [25, 15]].forEach(([x, y]) => addTree(x, y));
  } else if (mapId === 'lavender_vale') {
    [[8, 1], [9, 1], [10, 1], [11, 2], [24, 5], [25, 5], [24, 6], [8, 15], [9, 15], [24, 15]].forEach(([x, y]) => addTree(x, y));
  }
  return {
    roomId,
    mapId,
    width: 28,
    height: 18,
    year: 1,
    season,
    day: 1,
    weather: mapId === 'frostpeak' ? 'snow' : 'sunny',
    tomorrowWeather: pickWeatherForSeason(season),
    tiles,
    animals: createInitialAnimals(),
    festivalAttendees: [],
    lastUpdated: Date.now(),
  };
}

export class WorldStore {
  private data: PersistedWorld;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.data = this.loadFromDisk();
  }

  private upgradeRoomDefaults(room: RoomState): boolean {
    if (isCaveMapId(room.mapId)) return false;
    let changed = false;
    // Ensure windmill exists on legacy saved rooms
    const hasWindmill = room.tiles.some((t) => t.buildingId === 'windmill');
    if (!hasWindmill) {
      for (const tile of room.tiles) {
        if (tile.x >= 17 && tile.x <= 18 && tile.y >= 2 && tile.y <= 4 && tile.kind === 'grass') {
          tile.kind = 'building';
          tile.buildingId = 'windmill';
          changed = true;
        }
      }
    }
    // Ensure starter fences, gate, stone well, hay bale, flower beds exist if no decorations yet
    const hasProps = room.tiles.some(
      (t) =>
        t.gadget === 'fence' ||
        t.gadget === 'gate' ||
        t.gadget === 'stone_well' ||
        t.gadget === 'hay_bale' ||
        t.gadget === 'flower_bed'
    );
    if (!hasProps) {
      const defaults = createInitialFarmGrid(room.width, room.height, () => 0.99);
      for (const defTile of defaults) {
        if (defTile.gadget) {
          const target = room.tiles.find((t) => t.x === defTile.x && t.y === defTile.y);
          if (target && target.kind === 'grass' && !target.gadget && !target.crop && !target.weed && !target.rock) {
            target.gadget = defTile.gadget;
            changed = true;
          }
        }
      }
    }
    // Ensure starter duck & rabbit exist on legacy saved rooms
    if (!room.animals.some((a) => a.kind === 'duck')) {
      room.animals.push({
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
      });
      changed = true;
    }
    if (!room.animals.some((a) => a.kind === 'rabbit')) {
      room.animals.push({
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
      });
      changed = true;
    }
    return changed;
  }

  private loadFromDisk(): PersistedWorld {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as PersistedWorld;
        if (parsed && parsed.rooms && Array.isArray(parsed.guilds) && Array.isArray(parsed.market)) {
          let dirty = false;
          for (const room of Object.values(parsed.rooms)) {
            if (this.upgradeRoomDefaults(room)) {
              dirty = true;
            }
          }
          if (dirty) {
            setTimeout(() => this.scheduleSave(), 50);
          }
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Could not load saved world state, creating fresh seed:', err);
    }

    return {
      rooms: {
        'sunvale-1': createFreshRoom('sunvale-1'),
      },
      guilds: createSeedGuilds(),
      market: createSeedMarket(),
    };
  }

  private scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      try {
        if (!fs.existsSync(DATA_DIR)) {
          fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        fs.writeFileSync(DATA_FILE, JSON.stringify(this.data), 'utf-8');
      } catch (err) {
        console.error('Failed saving world state:', err);
      }
    }, 300);
  }

  getOrCreateRoom(roomId: string): RoomState {
    const cleanId = roomId.trim().slice(0, 32) || 'sunvale-1';
    if (!this.data.rooms[cleanId]) {
      this.data.rooms[cleanId] = createFreshRoom(cleanId);
      this.scheduleSave();
    } else {
      const existing = this.data.rooms[cleanId];
      if (isCaveMapId(existing.mapId)) {
        const remainingOres = existing.tiles.filter((t) => t.rock && t.ore).length;
        if (remainingOres < 4) {
          seedCaveOres(existing.tiles, existing.mapId!);
          this.scheduleSave();
        }
      }
    }
    return this.data.rooms[cleanId];
  }

  getGlobalState(): GlobalMultiplayerState {
    return {
      guilds: this.data.guilds,
      market: this.data.market,
    };
  }

  applyTileAction(
    roomId: string,
    payload: {
      action:
        | 'till'
        | 'water'
        | 'water_wide'
        | 'plant'
        | 'harvest'
        | 'fertilize'
        | 'place_gadget'
        | 'clear'
        | 'mine';
      tx: number;
      ty: number;
      itemId?: string;
    }
  ): {
    ok: boolean;
    changedTiles: FarmTile[];
    harvested?: { itemId: string; quantity: number; qualityBonus: number };
    consumedItemId?: string;
    messageTh?: string;
  } {
    const room = this.getOrCreateRoom(roomId);
    const getTile = (x: number, y: number) =>
      room.tiles.find((t) => t.x === x && t.y === y);

    const tile = getTile(payload.tx, payload.ty);
    if (!tile) return { ok: false, changedTiles: [], messageTh: 'ตำแหน่งนอกแผนที่' };

    const changed: FarmTile[] = [];

    if (payload.action === 'till') {
      if (tile.kind !== 'farmable') {
        return { ok: false, changedTiles: [], messageTh: 'บริเวณนี้ไม่สามารถพรวนดินได้' };
      }
      if (tile.weed || tile.rock) {
        tile.weed = false;
        tile.rock = false;
        changed.push(tile);
        this.scheduleSave();
        return { ok: true, changedTiles: changed, messageTh: 'กำจัดวัชพืช/หินเรียบร้อย' };
      }
      if (tile.crop && tile.crop.wilted) {
        tile.crop = null;
        changed.push(tile);
        this.scheduleSave();
        return { ok: true, changedTiles: changed, messageTh: 'ถอนพืชที่เหี่ยวเฉาออกแล้ว' };
      }
      if (!tile.tilled && !tile.gadget) {
        tile.tilled = true;
        changed.push(tile);
        this.scheduleSave();
        return { ok: true, changedTiles: changed };
      }
      return { ok: false, changedTiles: [] };
    }

    if (payload.action === 'mine') {
      if (!tile.rock && !tile.ore) {
        return { ok: false, changedTiles: [], messageTh: 'ตรงนี้ไม่มีก้อนหินหรือสายแร่ให้ขุด' };
      }
      const oreKind = tile.ore || 'stone';
      const itemId = oreKind === 'stone' ? 'stone_ore' : oreKind;
      const qty =
        oreKind === 'stone' || oreKind === 'copper_ore' || oreKind === 'iron_ore'
          ? Math.random() < 0.35
            ? 2
            : 1
          : 1;
      tile.rock = false;
      tile.ore = null;
      changed.push(tile);
      this.scheduleSave();
      return {
        ok: true,
        changedTiles: changed,
        harvested: { itemId, quantity: qty, qualityBonus: 0 },
      };
    }

    if (payload.action === 'clear') {
      if (tile.weed || tile.rock || tile.crop?.wilted) {
        tile.weed = false;
        tile.rock = false;
        tile.ore = null;
        if (tile.crop?.wilted) tile.crop = null;
        changed.push(tile);
        this.scheduleSave();
        return { ok: true, changedTiles: changed };
      }
      if (tile.gadget && !tile.crop) {
        const removedGadgetId = tile.gadget;
        tile.gadget = null;
        changed.push(tile);
        this.scheduleSave();
        return {
          ok: true,
          changedTiles: changed,
          harvested: { itemId: removedGadgetId, quantity: 1, qualityBonus: 0 },
        };
      }
      return { ok: false, changedTiles: [] };
    }

    if (payload.action === 'water' || payload.action === 'water_wide') {
      const coords =
        payload.action === 'water_wide'
          ? [
              [payload.tx, payload.ty],
              [payload.tx + 1, payload.ty],
              [payload.tx - 1, payload.ty],
            ]
          : [[payload.tx, payload.ty]];

      for (const [cx, cy] of coords) {
        const target = getTile(cx, cy);
        if (target && target.tilled && !target.watered) {
          target.watered = true;
          if (target.crop) target.crop.watered = true;
          changed.push(target);
        }
      }
      if (changed.length > 0) {
        this.scheduleSave();
        return { ok: true, changedTiles: changed };
      }
      return { ok: false, changedTiles: [], messageTh: 'ไม่มีดินที่พรวนแล้วให้รดน้ำ' };
    }

    if (payload.action === 'plant') {
      const item = payload.itemId ? ITEMS[payload.itemId] : undefined;
      if (!item || item.category !== 'seed' || !item.cropId) {
        return { ok: false, changedTiles: [], messageTh: 'กรุณาเลือกเมล็ดพันธุ์' };
      }
      const cropDef = CROPS[item.cropId];
      if (!cropDef) return { ok: false, changedTiles: [] };

      if (tile.kind !== 'farmable' || !tile.tilled || tile.crop || tile.weed || tile.rock) {
        return { ok: false, changedTiles: [], messageTh: 'ต้องพรวนดินให้ว่างก่อนปลูก!' };
      }
      if (tile.gadget && tile.gadget !== 'greenhouse_bed') {
        return { ok: false, changedTiles: [], messageTh: 'ช่องนี้มีอุปกรณ์ตั้งอยู่' };
      }

      const isGreenhouse = tile.gadget === 'greenhouse_bed';
      if (!cropDef.seasons.includes(room.season) && !isGreenhouse) {
        return {
          ok: false,
          changedTiles: [],
          messageTh: `${cropDef.nameTh} ปลูกไม่ได้ในฤดูนี้ (ต้องใช้แปลงเรือนกระจกอุ่น)`,
        };
      }

      tile.crop = {
        cropId: cropDef.id,
        stage: 0,
        daysGrown: 0,
        watered: tile.watered,
        fertilized: false,
        wilted: false,
        qualityBonus: 0,
      };
      changed.push(tile);
      this.scheduleSave();
      return { ok: true, changedTiles: changed, consumedItemId: item.id };
    }

    if (payload.action === 'fertilize') {
      if (!tile.crop || tile.crop.wilted || tile.crop.fertilized) {
        return { ok: false, changedTiles: [], messageTh: 'ใส่ปุ๋ยได้เฉพาะแปลงที่มีพืชและยังไม่ใส่ปุ๋ย' };
      }
      tile.crop.fertilized = true;
      tile.crop.qualityBonus = Math.min(2, tile.crop.qualityBonus + 1);
      changed.push(tile);
      this.scheduleSave();
      return { ok: true, changedTiles: changed, consumedItemId: 'fertilizer' };
    }

    if (payload.action === 'place_gadget') {
      const item = payload.itemId ? ITEMS[payload.itemId] : undefined;
      if (!item || !item.gadgetType) return { ok: false, changedTiles: [] };
      const gType: GadgetType = item.gadgetType;
      const isFarmToolGadget = gType === 'sprinkler' || gType === 'scarecrow' || gType === 'greenhouse_bed';
      const validSurface = isFarmToolGadget
        ? tile.kind === 'farmable'
        : tile.kind === 'grass' || tile.kind === 'farmable' || (gType === 'flower_bed' && tile.kind === 'plaza');

      if (!validSurface || tile.weed || tile.rock || tile.gadget) {
        return {
          ok: false,
          changedTiles: [],
          messageTh: isFarmToolGadget
            ? 'วางอุปกรณ์นี้ได้เฉพาะพื้นที่แปลงปลูกที่ว่าง'
            : 'วางของตกแต่งได้เฉพาะพื้นหญ้าหรือพื้นที่ฟาร์มที่ว่าง',
        };
      }
      if (gType === 'greenhouse_bed') {
        tile.tilled = true;
      } else if (tile.crop) {
        return { ok: false, changedTiles: [], messageTh: 'มีพืชปลูกอยู่บนช่องนี้' };
      }
      tile.gadget = gType;
      changed.push(tile);
      this.scheduleSave();
      return { ok: true, changedTiles: changed, consumedItemId: item.id };
    }

    if (payload.action === 'harvest') {
      if (!tile.crop) return { ok: false, changedTiles: [] };
      if (tile.crop.wilted) {
        tile.crop = null;
        changed.push(tile);
        this.scheduleSave();
        return { ok: true, changedTiles: changed, messageTh: 'เก็บซากพืชเหี่ยวเฉาออกแล้ว' };
      }
      const cropDef = CROPS[tile.crop.cropId];
      if (!cropDef || tile.crop.stage < cropDef.maxStage) {
        return { ok: false, changedTiles: [], messageTh: 'ผลผลิตยังไม่โตเต็มที่' };
      }
      const harvested = {
        itemId: cropDef.id,
        quantity: 1,
        qualityBonus: tile.crop.qualityBonus,
      };
      if (cropDef.regrows) {
        tile.crop.stage = 1;
        tile.crop.daysGrown = Math.max(1, cropDef.daysToGrow - 2);
      } else {
        tile.crop = null;
      }
      changed.push(tile);
      this.scheduleSave();
      return { ok: true, changedTiles: changed, harvested };
    }

    return { ok: false, changedTiles: [] };
  }

  applyAnimalAction(
    roomId: string,
    animalId: string,
    action: 'pet' | 'feed' | 'collect'
  ): { ok: boolean; animal?: AnimalEntity; collectedItemId?: string; messageTh?: string } {
    const room = this.getOrCreateRoom(roomId);
    const animal = room.animals.find((a) => a.id === animalId);
    if (!animal) return { ok: false };

    if (action === 'pet') {
      if (!animal.pettedToday) {
        animal.pettedToday = true;
        animal.affection = Math.min(10, animal.affection + 1);
      }
      animal.happiness = Math.min(100, (animal.happiness ?? 80) + 15);
      animal.health = Math.min(100, (animal.health ?? 95) + 5);
      this.scheduleSave();
      return { ok: true, animal, messageTh: `ลูบหัว ${animal.nameTh} อย่างเอ็นดู ♥` };
    }

    if (action === 'feed') {
      if (!animal.fedToday) {
        animal.fedToday = true;
        animal.affection = Math.min(10, animal.affection + 0.5);
      }
      animal.health = 100;
      animal.happiness = Math.min(100, (animal.happiness ?? 80) + 12);
      this.scheduleSave();
      return { ok: true, animal, messageTh: `ให้อาหาร ${animal.nameTh} เรียบร้อย` };
    }

    if (action === 'collect') {
      if (animal.isPet || !animal.productReady) {
        return { ok: false, messageTh: `${animal.nameTh} ยังไม่มีผลผลิตให้เก็บตอนนี้` };
      }
      const def = ANIMAL_PRICES[animal.kind];
      if (!def.productId) return { ok: false };
      animal.productReady = false;
      this.scheduleSave();
      return { ok: true, animal, collectedItemId: def.productId };
    }

    return { ok: false };
  }

  addAnimal(roomId: string, kind: AnimalKind): AnimalEntity {
    const room = this.getOrCreateRoom(roomId);
    const isPet = kind === 'dog' || kind === 'cat';
    const def = ANIMAL_PRICES[kind];
    const count = room.animals.filter((a) => a.kind === kind).length + 1;
    const totalPasture = room.animals.filter((a) => !a.isPet).length;
    const animal: AnimalEntity = {
      id: `ani_${kind}_${Date.now().toString(36)}`,
      kind,
      nameTh: count > 1 ? `${def.nameTh} #${count}` : def.nameTh,
      x: isPet ? 7 + (count % 3) : 6 + (totalPasture % 5),
      y: isPet ? 5 : 13 + (Math.floor(totalPasture / 5) % 2),
      affection: 1,
      pettedToday: false,
      fedToday: false,
      productReady: !isPet && Boolean(def.productId),
      isPet,
      health: 100,
      happiness: 90,
    };
    room.animals.push(animal);
    this.scheduleSave();
    return animal;
  }

  removeAnimal(roomId: string, animalId: string): AnimalEntity | null {
    const room = this.getOrCreateRoom(roomId);
    const idx = room.animals.findIndex((a) => a.id === animalId);
    if (idx === -1) return null;
    const [removed] = room.animals.splice(idx, 1);
    this.scheduleSave();
    return removed;
  }

  advanceDay(roomId: string): {
    room: RoomState;
    summary: { stormDamagedCount: number; wiltedCount: number; grownCount: number };
  } {
    const room = this.getOrCreateRoom(roomId);
    const nextCal = advanceCalendarDay(room.year, room.season, room.day);
    room.year = nextCal.year;
    room.season = nextCal.season;
    room.day = nextCal.day;
    room.weather = room.tomorrowWeather;
    room.tomorrowWeather = pickWeatherForSeason(room.season);
    room.festivalAttendees = [];

    const result = advanceAllTilesDay(room.tiles, room.season, room.weather);
    room.tiles = result.tiles;

    // Replenish cave ores across cave rooms each new day
    for (const r of Object.values(this.data.rooms)) {
      if (isCaveMapId(r.mapId)) {
        seedCaveOres(r.tiles, r.mapId!);
        r.lastUpdated = Date.now();
      }
    }

    // Reset animal daily flags and generate products
    room.animals = room.animals.map((a) => {
      const def = ANIMAL_PRICES[a.kind];
      const nextHealth = a.fedToday
        ? Math.min(100, (a.health ?? 90) + 10)
        : Math.max(40, (a.health ?? 90) - 10);
      const nextHappiness = a.pettedToday || a.fedToday
        ? Math.min(100, (a.happiness ?? 85) + 8)
        : Math.max(30, (a.happiness ?? 85) - 8);
      return {
        ...a,
        productReady:
          !a.isPet && Boolean(def?.productId)
            ? a.fedToday || a.pettedToday || a.productReady || Math.random() < 0.7
            : false,
        pettedToday: false,
        fedToday: false,
        health: nextHealth,
        happiness: nextHappiness,
      };
    });

    room.lastUpdated = Date.now();
    this.scheduleSave();

    return {
      room,
      summary: {
        stormDamagedCount: result.stormDamagedCount,
        wiltedCount: result.wiltedCount,
        grownCount: result.grownCount,
      },
    };
  }

  joinFestival(roomId: string, playerName: string): RoomState {
    const room = this.getOrCreateRoom(roomId);
    if (!room.festivalAttendees.includes(playerName)) {
      room.festivalAttendees.push(playerName);
      this.scheduleSave();
    }
    return room;
  }

  createGuild(name: string, emblem: GuildData['emblem'], leaderName: string): GuildData {
    const cleanName = name.trim().slice(0, 32) || 'กิลด์ชาวไร่ใหม่';
    const guild: GuildData = {
      id: `guild_${Date.now().toString(36)}`,
      name: cleanName,
      emblem,
      leaderName,
      members: [leaderName],
      xp: 0,
      level: 1,
      treasuryGold: 0,
      cropsContributed: 0,
      buffsTh: getGuildBuffs(1).buffsTh,
    };
    this.data.guilds.unshift(guild);
    this.scheduleSave();
    return guild;
  }

  joinGuild(guildId: string, playerName: string): GuildData | null {
    // Leave other guilds first for clean membership
    for (const g of this.data.guilds) {
      g.members = g.members.filter((m) => m !== playerName);
    }
    const target = this.data.guilds.find((g) => g.id === guildId);
    if (!target) return null;
    if (!target.members.includes(playerName)) {
      target.members.push(playerName);
    }
    this.scheduleSave();
    return target;
  }

  contributeGuild(guildId: string, goldAmount: number, cropCount: number): GuildData | null {
    const target = this.data.guilds.find((g) => g.id === guildId);
    if (!target) return null;
    target.treasuryGold += Math.max(0, goldAmount);
    target.cropsContributed += Math.max(0, cropCount);
    target.xp += Math.round(goldAmount * 0.5) + cropCount * 25;
    target.level = calculateGuildLevel(target.xp);
    target.buffsTh = getGuildBuffs(target.level).buffsTh;
    this.scheduleSave();
    return target;
  }

  createMarketListing(input: Omit<MarketListing, 'id' | 'createdAt'>): MarketListing {
    const listing: MarketListing = {
      ...input,
      id: `mkt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };
    this.data.market.unshift(listing);
    this.scheduleSave();
    return listing;
  }

  removeMarketListing(listingId: string): MarketListing | null {
    const idx = this.data.market.findIndex((m) => m.id === listingId);
    if (idx === -1) return null;
    const [removed] = this.data.market.splice(idx, 1);
    this.scheduleSave();
    return removed;
  }
}
