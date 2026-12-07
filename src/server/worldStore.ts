import fs from 'node:fs';
import path from 'node:path';
import { ANIMAL_PRICES, CROPS, ITEMS } from '../game/catalog';
import {
  advanceAllTilesDay,
  advanceCalendarDay,
  calculateGuildLevel,
  createInitialAnimals,
  createSeedGuilds,
  getGuildBuffs,
  pickWeatherForSeason,
} from '../game/rules';
import {
  CURRENT_LAYOUT_VERSION,
  createRegionGrid,
  seedRegionOres,
  seedSeasonalForageables,
} from '../game/worldLayouts';
import { isCaveMapId, isWorldMapId } from '../game/worldMaps';
import type { FarmEmploymentJob, FarmJobTask, ServerAnnouncement } from '../game/types';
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

export interface PersistedWorld {
  rooms: Record<string, RoomState>;
  guilds: GuildData[];
  market: MarketListing[];
  employmentJobs?: FarmEmploymentJob[];
  announcements?: ServerAnnouncement[];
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
    mapId === 'frostpeak' || mapId === 'ice_cavern'
      ? 'winter'
      : mapId === 'goldenfield'
        ? 'autumn'
        : mapId === 'suncoast' || mapId === 'starlight_island' || mapId === 'moonlake'
          ? 'summer'
          : 'spring';

  const tiles = createRegionGrid(mapId, season);

  return {
    roomId,
    mapId,
    layoutVersion: CURRENT_LAYOUT_VERSION,
    expandedFarmUnlocked: false,
    openedChests: [],
    width: 28,
    height: 18,
    year: 1,
    season,
    day: 1,
    weather: mapId === 'frostpeak' ? 'snow' : 'sunny',
    tomorrowWeather: pickWeatherForSeason(season),
    tiles,
    animals: mapId === 'meadow' ? createInitialAnimals() : [],
    festivalAttendees: [],
    lastUpdated: Date.now(),
  };
}

export class WorldStore {
  private data: PersistedWorld;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private persistenceHandler: ((snapshot: PersistedWorld) => void) | null = null;

  constructor() {
    this.data = this.loadFromDisk();
  }

  setPersistenceHandler(handler: ((snapshot: PersistedWorld) => void) | null): void {
    this.persistenceHandler = handler;
  }

  getPersistenceSnapshot(): PersistedWorld {
    return structuredClone(this.data);
  }

  hydrateFromPersistence(snapshot: Partial<PersistedWorld>): void {
    if (snapshot.rooms && typeof snapshot.rooms === 'object') {
      const validRooms = Object.fromEntries(
        Object.entries(snapshot.rooms).filter(([roomId, room]) =>
          typeof roomId === 'string' && room && room.roomId === roomId && Array.isArray(room.tiles)
        )
      ) as Record<string, RoomState>;
      this.data.rooms = { ...this.data.rooms, ...validRooms };
    }
    if (Array.isArray(snapshot.guilds)) this.data.guilds = snapshot.guilds;
    if (Array.isArray(snapshot.market)) this.data.market = snapshot.market;
    if (Array.isArray(snapshot.employmentJobs)) this.data.employmentJobs = snapshot.employmentJobs;
    if (Array.isArray(snapshot.announcements)) this.data.announcements = snapshot.announcements.slice(-20);
  }

  private upgradeRoomDefaults(room: RoomState): boolean {
    if ((room.layoutVersion ?? 0) >= CURRENT_LAYOUT_VERSION) return false;
    const mapId = room.mapId && isWorldMapId(room.mapId) ? room.mapId : 'meadow';

    if (mapId === 'meadow') {
      // Preserve player crops & tilled farmable soil on meadow while upgrading buildings/orchard/expandable strip
      const fresh = createRegionGrid('meadow', room.season);
      const oldByCoord = new Map(room.tiles.map((t) => [`${t.x},${t.y}`, t]));
      room.tiles = fresh.map((ft) => {
        const old = oldByCoord.get(`${ft.x},${ft.y}`);
        if (old && old.kind === 'farmable' && ft.kind === 'farmable') {
          return { ...ft, tilled: old.tilled, watered: old.watered, crop: old.crop, gadget: old.gadget, weed: old.weed, rock: old.rock };
        }
        return ft;
      });
    } else {
      room.tiles = createRegionGrid(mapId, room.season, 28, 18, Math.random, room.openedChests || []);
      room.animals = [];
    }
    room.layoutVersion = CURRENT_LAYOUT_VERSION;
    room.lastUpdated = Date.now();
    return true;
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
      employmentJobs: [],
      announcements: [],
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
      try {
        this.persistenceHandler?.(this.getPersistenceSnapshot());
      } catch (err) {
        console.error('Failed scheduling Supabase world persistence:', err);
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
      if (this.upgradeRoomDefaults(existing)) {
        this.scheduleSave();
      }
      if (isCaveMapId(existing.mapId)) {
        const remainingOres = existing.tiles.filter((t) => t.rock && t.ore).length;
        if (remainingOres < 4) {
          seedRegionOres(existing.tiles, existing.mapId!);
          this.scheduleSave();
        }
      }
    }
    return this.data.rooms[cleanId];
  }

  createServerAnnouncement(authorId: string, authorName: string, text: string): ServerAnnouncement {
    const announcement: ServerAnnouncement = {
      id: `announcement_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      authorId,
      authorName,
      text: text.trim().slice(0, 220),
      createdAt: Date.now(),
    };
    this.data.announcements = [...(this.data.announcements || []), announcement].slice(-20);
    this.scheduleSave();
    return announcement;
  }

  getGlobalState(): GlobalMultiplayerState {
    return {
      guilds: this.data.guilds,
      market: this.data.market,
      employmentJobs: this.data.employmentJobs || [],
      announcements: this.data.announcements || [],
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
        | 'mine'
        | 'forage'
        | 'harvest_tree'
        | 'open_chest'
        | 'expand_farm';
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
        oreKind === 'stone' || oreKind === 'copper_ore' || oreKind === 'iron_ore' || oreKind === 'silver_ore'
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

    if (payload.action === 'forage') {
      if (!tile.forage || tile.forage.kind === 'treasure_chest') {
        return { ok: false, changedTiles: [], messageTh: 'ตรงนี้ไม่มีของป่าหรือทรัพยากรให้เก็บ' };
      }
      const harvested = {
        itemId: tile.forage.itemId,
        quantity: tile.forage.quantity,
        qualityBonus: tile.forage.rare ? 1 : 0,
      };
      tile.forage = null;
      changed.push(tile);
      this.scheduleSave();
      return {
        ok: true,
        changedTiles: changed,
        harvested,
      };
    }

    if (payload.action === 'open_chest') {
      if (!tile.forage || tile.forage.kind !== 'treasure_chest') {
        return { ok: false, changedTiles: [], messageTh: 'หีบสมบัตินี้ถูกเปิดไปแล้ว' };
      }
      const harvested = {
        itemId: tile.forage.itemId,
        quantity: tile.forage.quantity,
        qualityBonus: 2,
      };
      if (tile.forage.chestId) {
        room.openedChests = room.openedChests || [];
        if (!room.openedChests.includes(tile.forage.chestId)) {
          room.openedChests.push(tile.forage.chestId);
        }
      }
      tile.forage = null;
      changed.push(tile);
      this.scheduleSave();
      return {
        ok: true,
        changedTiles: changed,
        harvested,
        messageTh: 'เปิดหีบสมบัติลับสำเร็จ!',
      };
    }

    if (payload.action === 'harvest_tree') {
      if (tile.kind !== 'tree' || !tile.fruitReady) {
        return { ok: false, changedTiles: [], messageTh: 'ต้นไม้นี้ยังไม่มีผลไม้สุกให้เก็บ' };
      }
      tile.fruitReady = false;
      changed.push(tile);
      this.scheduleSave();
      return {
        ok: true,
        changedTiles: changed,
        harvested: { itemId: 'apple', quantity: 2, qualityBonus: 0 },
      };
    }

    if (payload.action === 'expand_farm') {
      if (room.expandedFarmUnlocked) {
        return { ok: false, changedTiles: [], messageTh: 'ขยายแปลงฟาร์มฝั่งใต้ครบแล้ว' };
      }
      for (const t of room.tiles) {
        if (t.expandablePlot) {
          t.kind = 'farmable';
          t.expandablePlot = false;
          changed.push(t);
        }
      }
      if (changed.length === 0) {
        return { ok: false, changedTiles: [], messageTh: 'ไม่พบพื้นที่ขยายแปลง' };
      }
      room.expandedFarmUnlocked = true;
      this.scheduleSave();
      return {
        ok: true,
        changedTiles: changed,
        messageTh: `ขยายพื้นที่เพาะปลูกเพิ่มอีก ${changed.length} แปลงเรียบร้อย!`,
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
        : tile.kind === 'grass' ||
          tile.kind === 'farmable' ||
          ((gType === 'flower_bed' || gType === 'lamp_post' || gType === 'signpost') && tile.kind === 'plaza');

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

    // Replenish cave ores & seasonal regional forageables each new day
    for (const r of Object.values(this.data.rooms)) {
      if (isCaveMapId(r.mapId) || r.mapId === 'frostpeak' || r.mapId === 'mountain_pass') {
        seedRegionOres(r.tiles, r.mapId!);
      }
      if (r.mapId) {
        seedSeasonalForageables(r.tiles, r.mapId, room.season, r.width, r.height, Math.random, r.openedChests || []);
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

  getEmploymentJobs(): FarmEmploymentJob[] {
    return this.data.employmentJobs || (this.data.employmentJobs = []);
  }

  createEmploymentJob(input: Omit<FarmEmploymentJob, 'id' | 'createdAt' | 'applicants' | 'acceptedWorkers' | 'status'>): FarmEmploymentJob {
    const job: FarmEmploymentJob = {
      ...input,
      id: `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      applicants: [], acceptedWorkers: [], status: 'open', createdAt: Date.now(),
    };
    this.getEmploymentJobs().unshift(job);
    this.scheduleSave();
    return job;
  }

  applyForEmployment(jobId: string, playerId: string, playerName: string): { ok: boolean; messageTh?: string } {
    const job = this.getEmploymentJobs().find((j) => j.id === jobId);
    if (!job || !['open', 'in_progress'].includes(job.status) || job.acceptedWorkers.length >= job.maxWorkers) return { ok: false, messageTh: 'ประกาศนี้ปิดรับสมัครแล้ว' };
    if (job.employerId === playerId || job.acceptedWorkers.some((w) => w.playerId === playerId)) return { ok: false, messageTh: 'คุณเป็นเจ้าของงานหรือรับงานนี้แล้ว' };
    if (this.getEmploymentJobs().some((j) => j.status === 'in_progress' && j.acceptedWorkers.some((worker) => worker.playerId === playerId && !worker.paid))) return { ok: false, messageTh: 'คุณมีสัญญาจ้างที่กำลังทำอยู่แล้ว' };
    if (job.applicants.some((a) => a.playerId === playerId)) return { ok: false, messageTh: 'คุณสมัครงานนี้แล้ว' };
    job.applicants.push({ playerId, playerName, appliedAt: Date.now() });
    this.scheduleSave();
    return { ok: true };
  }

  decideEmploymentApplicant(jobId: string, employerId: string, applicantId: string, accept: boolean): { ok: boolean; job?: FarmEmploymentJob; messageTh?: string } {
    const job = this.getEmploymentJobs().find((j) => j.id === jobId);
    if (!job || job.employerId !== employerId || !['open', 'in_progress'].includes(job.status)) return { ok: false, messageTh: 'ไม่มีสิทธิ์จัดการประกาศนี้' };
    if (accept && this.getEmploymentJobs().some((other) => other.id !== jobId && other.status === 'in_progress' && other.acceptedWorkers.some((worker) => worker.playerId === applicantId && !worker.paid))) return { ok: false, messageTh: 'ผู้สมัครมีสัญญาจ้างที่กำลังทำอยู่แล้ว' };
    const index = job.applicants.findIndex((a) => a.playerId === applicantId);
    if (index < 0) return { ok: false, messageTh: 'ไม่พบผู้สมัคร' };
    const [applicant] = job.applicants.splice(index, 1);
    if (accept) {
      if (job.acceptedWorkers.length >= job.maxWorkers) return { ok: false, messageTh: 'รับคนงานครบแล้ว' };
      job.acceptedWorkers.push({ playerId: applicant.playerId, playerName: applicant.playerName, progress: 0, paid: false });
      job.status = 'in_progress';
    }
    this.scheduleSave();
    return { ok: true, job };
  }

  cancelEmploymentJob(jobId: string, employerId: string): { ok: boolean; refund: number; job?: FarmEmploymentJob; messageTh?: string } {
    const job = this.getEmploymentJobs().find((j) => j.id === jobId);
    if (!job || job.employerId !== employerId || job.acceptedWorkers.length > 0 || job.status !== 'open') {
      return { ok: false, refund: 0, messageTh: 'ยกเลิกได้เฉพาะงานที่ยังไม่มีคนรับเข้าทำงาน' };
    }
    job.status = 'cancelled';
    const refund = job.wage * job.maxWorkers;
    this.scheduleSave();
    return { ok: true, refund, job };
  }

  recordEmploymentAction(playerId: string, roomId: string, task: FarmJobTask): Array<{ job: FarmEmploymentJob; playerId: string; wage: number }> {
    const payouts: Array<{ job: FarmEmploymentJob; playerId: string; wage: number }> = [];
    let changed = false;
    for (const job of this.getEmploymentJobs()) {
      if (job.status !== 'in_progress' || job.roomId !== roomId || (job.task !== 'any' && job.task !== task)) continue;
      const worker = job.acceptedWorkers.find((w) => w.playerId === playerId && !w.paid);
      if (!worker) continue;
      worker.progress = Math.min(job.targetActions, worker.progress + 1);
      changed = true;
      if (worker.progress >= job.targetActions) {
        worker.paid = true;
        payouts.push({ job, playerId, wage: job.wage });
      }
      if (job.acceptedWorkers.length > 0 && job.acceptedWorkers.every((w) => w.paid)) job.status = 'completed';
    }
    if (changed) this.scheduleSave();
    return payouts;
  }

  rollbackEmploymentCancellation(jobId: string): void {
    const job = this.getEmploymentJobs().find((entry) => entry.id === jobId);
    if (!job || job.status !== 'cancelled' || job.acceptedWorkers.length > 0) return;
    job.status = 'open';
    this.scheduleSave();
  }

  rollbackEmploymentPayout(jobId: string, playerId: string): void {
    const job = this.getEmploymentJobs().find((entry) => entry.id === jobId);
    const worker = job?.acceptedWorkers.find((entry) => entry.playerId === playerId);
    if (!job || !worker || !worker.paid) return;
    worker.paid = false;
    worker.progress = Math.max(0, job.targetActions - 1);
    job.status = 'in_progress';
    this.scheduleSave();
  }

  removeMarketListing(listingId: string): MarketListing | null {
    const idx = this.data.market.findIndex((m) => m.id === listingId);
    if (idx === -1) return null;
    const [removed] = this.data.market.splice(idx, 1);
    this.scheduleSave();
    return removed;
  }
}
