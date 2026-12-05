import type { WorldMapId } from './types';

const SPRITE_BASE = '/assets/sprites';

export interface WorldMapMeta {
  id: WorldMapId;
  nameTh: string;
  taglineTh: string;
  descriptionTh: string;
  sprite: string;
  accentColor: string;
  isCave?: boolean;
}

export const WORLD_MAPS: WorldMapMeta[] = [
  {
    id: 'meadow',
    nameTh: 'ทุ่งซันเวล',
    taglineTh: 'บ้านหลังแรก',
    descriptionTh: 'ทุ่งหญ้าเขียวชอุ่ม ฟาร์มและหมู่บ้านอบอุ่น',
    sprite: `${SPRITE_BASE}/building_farmhouse.png`,
    accentColor: '#6ab04c',
  },
  {
    id: 'whisperwood',
    nameTh: 'ป่ากระซิบ',
    taglineTh: 'ป่าลึกและเห็ดเรืองแสง',
    descriptionTh: 'ป่ามอสสีเขียวเข้ม ต้นไม้ใหญ่และทางเดินลับ',
    sprite: `${SPRITE_BASE}/tree_oak.png`,
    accentColor: '#3b7a57',
  },
  {
    id: 'moonlake',
    nameTh: 'ทะเลสาบจันทรา',
    taglineTh: 'สายน้ำสีคราม',
    descriptionTh: 'ริมทะเลสาบสีฟ้าใส หมอกบางและแสงระยิบระยับ',
    sprite: `${SPRITE_BASE}/building_fountain.png`,
    accentColor: '#38bdf8',
  },
  {
    id: 'goldenfield',
    nameTh: 'ทุ่งรวงทอง',
    taglineTh: 'ฤดูใบไม้ร่วง',
    descriptionTh: 'ทุ่งสีอำพัน ใบไม้แดงและสวนผลไม้',
    sprite: `${SPRITE_BASE}/tree_maple.png`,
    accentColor: '#d97706',
  },
  {
    id: 'frostpeak',
    nameTh: 'หุบเขาหิมะ',
    taglineTh: 'ฤดูหนาวแสนสงบ',
    descriptionTh: 'ป่าสนหิมะ พื้นน้ำแข็งและแสงฟ้าหนาว',
    sprite: `${SPRITE_BASE}/tree_pine.png`,
    accentColor: '#60a5fa',
  },
  {
    id: 'suncoast',
    nameTh: 'ชายฝั่งตะวัน',
    taglineTh: 'ทะเลและหาดทราย',
    descriptionTh: 'ชายหาดสีทอง ต้นปาล์มและน้ำทะเลเขียวมรกต',
    sprite: `${SPRITE_BASE}/tree_palm.png`,
    accentColor: '#14b8a6',
  },
  {
    id: 'sakura_ridge',
    nameTh: 'ดอยซากุระ',
    taglineTh: 'กลีบดอกไม้ชมพู',
    descriptionTh: 'เนินเขาซากุระบานสะพรั่งตลอดปี พร้อมสายลมหอมละมุน',
    sprite: `${SPRITE_BASE}/crop_strawberry.png`,
    accentColor: '#f472b6',
  },
  {
    id: 'lavender_vale',
    nameTh: 'ทุ่งลาเวนเดอร์',
    taglineTh: 'หุบเขาสีม่วงพาสเทล',
    descriptionTh: 'ทุ่งดอกไม้สีม่วงอร่าม บรรยากาศเงียบสงบและผ่อนคลาย',
    sprite: `${SPRITE_BASE}/crop_moonflower.png`,
    accentColor: '#a855f7',
  },
  {
    id: 'crystal_cave',
    nameTh: 'ถ้ำคริสตัลขุดแร่',
    taglineTh: 'เหมืองแร่ชั้นบน',
    descriptionTh: 'ถ้ำหินใต้ดินที่เต็มไปด้วยสายแร่ทองแดง เหล็ก และผลึกอเมทิสต์',
    sprite: `${SPRITE_BASE}/building_windmill.png`,
    accentColor: '#8b5cf6',
    isCave: true,
  },
  {
    id: 'deep_cavern',
    nameTh: 'เหมืองอัญมณีลึก',
    taglineTh: 'ถ้ำแร่ล้ำค่าชั้นลึก',
    descriptionTh: 'โถงถ้ำลึกเรืองแสง แหล่งขุดทองคำ มรกต และเพชรหายาก',
    sprite: `${SPRITE_BASE}/building_guild_market.png`,
    accentColor: '#10b981',
    isCave: true,
  },
];

export const CAVE_MAP_IDS: WorldMapId[] = ['crystal_cave', 'deep_cavern'];

export function isCaveMapId(mapId?: string | null): boolean {
  return mapId === 'crystal_cave' || mapId === 'deep_cavern';
}

export function isWorldMapId(value: string): value is WorldMapId {
  return WORLD_MAPS.some((map) => map.id === value);
}

export type PortalDirection = 'north' | 'east' | 'south' | 'west';

// Symmetric bidirectional route graph driving both 3D portals and the world-map travel radar.
export const WORLD_MAP_ROUTES: Record<WorldMapId, Partial<Record<PortalDirection, WorldMapId>>> = {
  meadow: {
    north: 'whisperwood',
    east: 'suncoast',
    south: 'goldenfield',
    west: 'crystal_cave',
  },
  whisperwood: {
    north: 'frostpeak',
    east: 'sakura_ridge',
    south: 'meadow',
    west: 'moonlake',
  },
  frostpeak: {
    east: 'lavender_vale',
    south: 'whisperwood',
  },
  sakura_ridge: {
    north: 'lavender_vale',
    south: 'suncoast',
    west: 'whisperwood',
  },
  lavender_vale: {
    south: 'sakura_ridge',
    west: 'frostpeak',
  },
  suncoast: {
    north: 'sakura_ridge',
    south: 'moonlake',
    west: 'meadow',
  },
  moonlake: {
    north: 'suncoast',
    east: 'whisperwood',
    west: 'goldenfield',
  },
  goldenfield: {
    north: 'meadow',
    east: 'moonlake',
    west: 'deep_cavern',
  },
  crystal_cave: {
    east: 'meadow',
    south: 'deep_cavern',
  },
  deep_cavern: {
    north: 'crystal_cave',
    east: 'goldenfield',
  },
};

export function getConnectedWorldMaps(mapId: WorldMapId): WorldMapId[] {
  const routes = WORLD_MAP_ROUTES[mapId] || WORLD_MAP_ROUTES.meadow;
  return [...new Set(Object.values(routes).filter((v): v is WorldMapId => Boolean(v)))];
}
