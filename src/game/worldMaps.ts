import type { WorldMapId } from './types';

const SPRITE_BASE = '/assets/sprites';

export type PortalDirection = 'north' | 'east' | 'south' | 'west';

export type PortalKind =
  | 'road_gate'
  | 'bridge_gate'
  | 'mine_entrance'
  | 'cave_exit'
  | 'ladder_down'
  | 'ladder_up'
  | 'boat_dock'
  | 'ice_cave'
  | 'mine_lift';

export interface RegionPortalDef {
  id: string;
  tx: number;
  ty: number;
  kind: PortalKind;
  targetMapId: WorldMapId;
  spawnTx: number;
  spawnTy: number;
  labelTh: string;
  direction?: PortalDirection;
}

export interface WorldMapMeta {
  id: WorldMapId;
  nameTh: string;
  nameEn: string;
  taglineTh: string;
  descriptionTh: string;
  sprite: string;
  accentColor: string;
  isCave?: boolean;
  caveFloor?: number;
  category: 'core' | 'underground' | 'wilds';
  mapX: number; // 0..100 for connected world map UI
  mapY: number; // 0..100 for connected world map UI
  highlightsTh: string[];
}

export const WORLD_MAPS: WorldMapMeta[] = [
  {
    id: 'meadow',
    nameTh: 'กรีนเวล ฟาร์ม (Greenvale Farm)',
    nameEn: 'Greenvale Farm',
    taglineTh: 'ไร่หลัก · บ้านไร่ · โรงนา · เล้าไก่ · สวนผลไม้',
    descriptionTh: 'ฟาร์มหลักที่เต็มไปด้วยแปลงผักขยายพื้นที่ได้ สวนแอปเปิล โรงนา เล้าไก่ บ่อน้ำ และโรงเก็บของ',
    sprite: `${SPRITE_BASE}/building_farmhouse.png`,
    accentColor: '#6ab04c',
    category: 'core',
    mapX: 20,
    mapY: 56,
    highlightsTh: ['บ้านไร่ (เข้าออกได้)', 'แปลงผัก + ขยายไร่', 'สวนผลไม้', 'โรงนา & เล้าไก่', 'บ่อน้ำ & โรงเก็บของ'],
  },
  {
    id: 'willowbrook',
    nameTh: 'หมู่บ้านวิลโลว์บรู๊ค (Willowbrook Village)',
    nameEn: 'Willowbrook Village',
    taglineTh: 'จัตุรัสหมู่บ้าน · ร้านค้า · ช่างตีเหล็ก · ร้านอาหาร · โรงแรม · คลินิก',
    descriptionTh: 'ศูนย์กลางชุมชนสุดอบอุ่น พร้อมลานน้ำพุ สวนดอกไม้ และอาคารบริการครบครันที่เข้าออกได้จริง',
    sprite: `${SPRITE_BASE}/building_fountain.png`,
    accentColor: '#f59e0b',
    category: 'core',
    mapX: 48,
    mapY: 54,
    highlightsTh: ['ร้านค้าทั่วไป', 'โรงตีเหล็ก (อัปเกรด)', 'ร้านอาหารวิลโลว์', 'โรงแรม & คลินิก', 'บ้านชาวบ้าน'],
  },
  {
    id: 'whisperwood',
    nameTh: 'ป่ากระซิบ (Whispering Woods)',
    nameEn: 'Whispering Woods',
    taglineTh: 'ป่าทึบ · ลำธาร · น้ำตก · เห็ด & สมุนไพรตามฤดู',
    descriptionTh: 'ป่าใหญ่ที่มีทางแยกหลายสาย ลำธาร น้ำตกเล็ก แหล่งเก็บเห็ด เบอร์รี ดอกไม้ และหีบสมบัติลับ',
    sprite: `${SPRITE_BASE}/tree_oak.png`,
    accentColor: '#2f855a',
    category: 'core',
    mapX: 34,
    mapY: 32,
    highlightsTh: ['เห็ดป่า & สมุนไพร', 'เบอร์รี & ไม้เนื้อแข็ง', 'ลำธาร & น้ำตก', 'ลานลับและหีบสมบัติ'],
  },
  {
    id: 'mountain_pass',
    nameTh: 'ช่องเขาคริสตัลดีป (Crystaldeep Pass)',
    nameEn: 'Crystaldeep Mountain Pass',
    taglineTh: 'เชิงเขาหิน · น้ำตกภูเขา · ปากทางเข้าเหมืองแร่',
    descriptionTh: 'เส้นทางภูเขาหินสู่ปากทางเข้าเหมืองคริสตัลดีปที่มีโครงไม้และโคมไฟส่องสว่าง',
    sprite: `${SPRITE_BASE}/building_windmill.png`,
    accentColor: '#64748b',
    category: 'core',
    mapX: 60,
    mapY: 28,
    highlightsTh: ['ปากถ้ำเหมืองคริสตัลดีป', 'แคมป์นักขุดแร่', 'น้ำตกหน้าผา', 'ทางขึ้นฟรอสต์พีค'],
  },
  {
    id: 'crystal_cave',
    nameTh: 'เหมืองคริสตัลดีป ชั้น 1',
    nameEn: 'Crystaldeep Mine F1',
    taglineTh: 'อุโมงค์แร่ทองแดง เหล็ก และอเมทิสต์',
    descriptionTh: 'ชั้นบนของเหมืองใต้ดิน มีรางไม้ คบเพลิง สายแร่ทองแดง เหล็ก และบันไดลงสู่ชั้นที่ 2',
    sprite: `${SPRITE_BASE}/building_windmill.png`,
    accentColor: '#8b5cf6',
    isCave: true,
    caveFloor: 1,
    category: 'underground',
    mapX: 74,
    mapY: 18,
    highlightsTh: ['แร่ทองแดง & เหล็ก', 'อเมทิสต์ม่วง', 'ทางออกกลับเชิงเขา', 'บันไดลงชั้น 2'],
  },
  {
    id: 'azure_grotto',
    nameTh: 'เหมืองคริสตัลดีป ชั้น 2 · ถ้ำทะเลสาบฟ้า',
    nameEn: 'Azure Grotto F2',
    taglineTh: 'ทะเลสาบใต้ดิน · น้ำตกเรืองแสง · แร่เงินบริสุทธิ์',
    descriptionTh: 'โถงถ้ำสีฟ้าครามที่มีทะเลสาบใต้ดิน สะพานไม้พาดข้าม สายแร่เงิน เหล็ก และบันไดสู่ชั้นลึก',
    sprite: `${SPRITE_BASE}/building_fountain.png`,
    accentColor: '#0ea5e9',
    isCave: true,
    caveFloor: 2,
    category: 'underground',
    mapX: 84,
    mapY: 28,
    highlightsTh: ['ทะเลสาบ & น้ำตกใต้ดิน', 'แร่เงินบริสุทธิ์', 'จุดตกปลาถ้ำลึก', 'บันไดขึ้น/ลงชั้น 3'],
  },
  {
    id: 'deep_cavern',
    nameTh: 'เหมืองคริสตัลดีป ชั้น 3 · โถงสมบัติอัญมณี',
    nameEn: 'Deep Gemstone Vault F3',
    taglineTh: 'โถงทองคำ · มรกต · เพชร · ห้องสมบัติลับ',
    descriptionTh: 'ชั้นลึกที่สุดของเหมืองคริสตัลดีป เต็มไปด้วยผลึกมรกต ทองคำ เพชร และลิฟต์เหมืองกลับสู่เชิงเขา',
    sprite: `${SPRITE_BASE}/building_guild_market.png`,
    accentColor: '#10b981',
    isCave: true,
    caveFloor: 3,
    category: 'underground',
    mapX: 90,
    mapY: 42,
    highlightsTh: ['แร่ทองคำ มรกต & เพชร', 'ห้องสมบัติลับ', 'ลิฟต์กลับปากถ้ำ', 'บันไดขึ้นชั้น 2'],
  },
  {
    id: 'suncoast',
    nameTh: 'ชายฝั่งซันเพทัล (Sunpetal Coast)',
    nameEn: 'Sunpetal Coast',
    taglineTh: 'หาดทราย · ท่าเรือ · ประภาคาร · เรือข้ามเกาะ',
    descriptionTh: 'ชายหาดสีทองริมมหาสมุทรสีฟ้า พร้อมท่าเรือตกปลา ประภาคาร เปลือกหอย ไม้ลอยน้ำ และเรือไปเกาะสตาร์ไลท์',
    sprite: `${SPRITE_BASE}/tree_palm.png`,
    accentColor: '#14b8a6',
    category: 'core',
    mapX: 74,
    mapY: 64,
    highlightsTh: ['ประภาคารซันเพทัล', 'ท่าเรือตกปลาทะเล', 'เปลือกหอย & ไม้ลอยน้ำ', 'เรือข้ามฟากสู่เกาะ'],
  },
  {
    id: 'starlight_island',
    nameTh: 'เกาะสตาร์ไลท์ (Starlight Island)',
    nameEn: 'Starlight Island',
    taglineTh: 'เกาะกลางทะเล · หอยมุกหายาก · สมบัติลับ',
    descriptionTh: 'เกาะขนาดเล็กกลางทะเลที่เดินทางด้วยเรือจากท่าเรือซันเพทัล มีประภาคารโบราณและหีบสมบัติ',
    sprite: `${SPRITE_BASE}/tree_palm.png`,
    accentColor: '#06b6d4',
    category: 'wilds',
    mapX: 90,
    mapY: 74,
    highlightsTh: ['ท่าเรือกลับชายฝั่ง', 'ตกปลาทะเลลึก', 'เปลือกหอยหายาก', 'หีบสมบัติลับ'],
  },
  {
    id: 'frostpeak',
    nameTh: 'ที่ราบสูงฟรอสต์พีค (Frostpeak Highlands)',
    nameEn: 'Frostpeak Highlands',
    taglineTh: 'ภูเขาหิมะ · ทะเลสาบน้ำแข็ง · ป่าสน · สมุนไพรหิมะ',
    descriptionTh: 'ยอดเขาหิมะขาวโพลน มีทะเลสาบน้ำแข็ง แร่หายาก สมุนไพรฤดูหนาว และทางเข้าถ้ำน้ำแข็งลับ',
    sprite: `${SPRITE_BASE}/tree_pine.png`,
    accentColor: '#60a5fa',
    category: 'core',
    mapX: 46,
    mapY: 14,
    highlightsTh: ['ทะเลสาบน้ำแข็ง', 'สมุนไพรหิมะเกล็ดแก้ว', 'สายแร่บนภูเขา', 'ปากถ้ำน้ำแข็งลับ'],
  },
  {
    id: 'ice_cavern',
    nameTh: 'ถ้ำน้ำแข็งฟรอสต์พีค (Frostpeak Ice Cavern)',
    nameEn: 'Frostpeak Ice Cavern',
    taglineTh: 'ถ้ำคริสตัลน้ำแข็ง · สายแร่เงิน & เพชร · สมบัติลับ',
    descriptionTh: 'ถ้ำน้ำแข็งเรืองแสงสีฟ้าใต้เทือกเขาฟรอสต์พีค มีบ่อน้ำแข็ง สายแร่ล้ำค่า และหีบสมบัติลับ',
    sprite: `${SPRITE_BASE}/tree_pine.png`,
    accentColor: '#38bdf8',
    isCave: true,
    caveFloor: 1,
    category: 'underground',
    mapX: 60,
    mapY: 10,
    highlightsTh: ['ผนังน้ำแข็งเรืองแสง', 'แร่เงิน & เพชร', 'หีบสมบัติโบราณ', 'ทางออกฟรอสต์พีค'],
  },
  {
    id: 'moonlake',
    nameTh: 'ทะเลสาบจันทรา (Moonlake)',
    nameEn: 'Moonlake',
    taglineTh: 'สายน้ำสีครามและสะพานชมจันทร์',
    descriptionTh: 'ทะเลสาบอันเงียบสงบทางใต้ของหมู่บ้าน เหมาะกับการตกปลาและเก็บดอกไม้ริมฝั่ง',
    sprite: `${SPRITE_BASE}/building_fountain.png`,
    accentColor: '#38bdf8',
    category: 'wilds',
    mapX: 52,
    mapY: 78,
    highlightsTh: ['จุดตกปลาหลัก', 'สะพานชมจันทร์', 'สมุนไพรริมน้ำ'],
  },
  {
    id: 'goldenfield',
    nameTh: 'ทุ่งรวงทอง (Goldenfield)',
    nameEn: 'Goldenfield',
    taglineTh: 'ทุ่งสีอำพัน · สวนเมเปิลฤดูใบไม้ร่วง',
    descriptionTh: 'ทุ่งกว้างทางใต้ของฟาร์ม เต็มไปด้วยต้นเมเปิลสีทอง เบอร์รีป่า และลานผลผลิต',
    sprite: `${SPRITE_BASE}/tree_maple.png`,
    accentColor: '#d97706',
    category: 'wilds',
    mapX: 22,
    mapY: 80,
    highlightsTh: ['ป่าเมเปิลสีทอง', 'เบอร์รี & เห็ด', 'ทางเชื่อมสู่ฟาร์ม'],
  },
  {
    id: 'sakura_ridge',
    nameTh: 'ดอยซากุระ (Sakura Ridge)',
    nameEn: 'Sakura Ridge',
    taglineTh: 'เนินเขาซากุระชมพูบานสะพรั่ง',
    descriptionTh: 'สันเขาซากุระเชื่อมต่อระหว่างป่ากระซิบและชายฝั่ง พร้อมดอกไม้ป่าและจุดชมวิว',
    sprite: `${SPRITE_BASE}/crop_strawberry.png`,
    accentColor: '#f472b6',
    category: 'wilds',
    mapX: 72,
    mapY: 44,
    highlightsTh: ['ดงซากุระ', 'ดอกไม้ป่า', 'ทางลงสู่ชายฝั่ง'],
  },
  {
    id: 'lavender_vale',
    nameTh: 'ทุ่งลาเวนเดอร์ (Lavender Vale)',
    nameEn: 'Lavender Vale',
    taglineTh: 'หุบเขาสีม่วงพาสเทลและสมุนไพรหอม',
    descriptionTh: 'ทุ่งดอกลาเวนเดอร์อันเงียบสงบระหว่างเขาฟรอสต์พีคและดอยซากุระ',
    sprite: `${SPRITE_BASE}/crop_moonflower.png`,
    accentColor: '#a855f7',
    category: 'wilds',
    mapX: 22,
    mapY: 18,
    highlightsTh: ['ทุ่งดอกไม้สีม่วง', 'สมุนไพรหายาก', 'ทางเชื่อมหุบเขา'],
  },
];

export const CAVE_MAP_IDS: WorldMapId[] = ['crystal_cave', 'azure_grotto', 'deep_cavern', 'ice_cavern'];

export function isCaveMapId(mapId?: string | null): boolean {
  return (
    mapId === 'crystal_cave' ||
    mapId === 'azure_grotto' ||
    mapId === 'deep_cavern' ||
    mapId === 'ice_cavern'
  );
}

export function isWorldMapId(value: string): value is WorldMapId {
  return WORLD_MAPS.some((map) => map.id === value);
}

/**
 * Exact bidirectional portals with realistic geographical anchors and arrival spawn coordinates.
 */
export const REGION_PORTALS: Record<WorldMapId, RegionPortalDef[]> = {
  meadow: [
    {
      id: 'meadow_to_whisperwood',
      tx: 13,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'whisperwood',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'เส้นทางสู่ป่ากระซิบ',
      direction: 'north',
    },
    {
      id: 'meadow_to_willowbrook',
      tx: 26,
      ty: 9,
      kind: 'bridge_gate',
      targetMapId: 'willowbrook',
      spawnTx: 2.3,
      spawnTy: 9.5,
      labelTh: 'สะพานเข้าหมู่บ้านวิลโลว์บรู๊ค',
      direction: 'east',
    },
    {
      id: 'meadow_to_goldenfield',
      tx: 13,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'goldenfield',
      spawnTx: 13.5,
      spawnTy: 2.4,
      labelTh: 'เส้นทางสู่ทุ่งรวงทอง',
      direction: 'south',
    },
  ],
  willowbrook: [
    {
      id: 'willow_to_meadow',
      tx: 1,
      ty: 9,
      kind: 'bridge_gate',
      targetMapId: 'meadow',
      spawnTx: 24.8,
      spawnTy: 9.5,
      labelTh: 'สะพานกลับกรีนเวล ฟาร์ม',
      direction: 'west',
    },
    {
      id: 'willow_to_whisperwood',
      tx: 6,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'whisperwood',
      spawnTx: 22.5,
      spawnTy: 15.2,
      labelTh: 'ทางเดินสู่ป่ากระซิบ',
      direction: 'north',
    },
    {
      id: 'willow_to_mountain',
      tx: 20,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'mountain_pass',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'เส้นทางขึ้นเขาและเหมืองแร่',
      direction: 'north',
    },
    {
      id: 'willow_to_suncoast',
      tx: 26,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'suncoast',
      spawnTx: 2.3,
      spawnTy: 9.5,
      labelTh: 'ถนนสู่ชายฝั่งซันเพทัล',
      direction: 'east',
    },
    {
      id: 'willow_to_moonlake',
      tx: 13,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'moonlake',
      spawnTx: 13.5,
      spawnTy: 2.4,
      labelTh: 'ทางเดินสู่ทะเลสาบจันทรา',
      direction: 'south',
    },
  ],
  whisperwood: [
    {
      id: 'wood_to_meadow',
      tx: 13,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'meadow',
      spawnTx: 13.5,
      spawnTy: 2.4,
      labelTh: 'กลับสู่กรีนเวล ฟาร์ม',
      direction: 'south',
    },
    {
      id: 'wood_to_willowbrook',
      tx: 22,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'willowbrook',
      spawnTx: 6.5,
      spawnTy: 2.4,
      labelTh: 'ไปหมู่บ้านวิลโลว์บรู๊ค',
      direction: 'south',
    },
    {
      id: 'wood_to_frostpeak',
      tx: 13,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'frostpeak',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'ทางขึ้นที่ราบสูงฟรอสต์พีค',
      direction: 'north',
    },
    {
      id: 'wood_to_mountain',
      tx: 26,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'mountain_pass',
      spawnTx: 2.3,
      spawnTy: 9.5,
      labelTh: 'ลัดสู่ช่องเขาคริสตัลดีป',
      direction: 'east',
    },
    {
      id: 'wood_to_lavender',
      tx: 1,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'lavender_vale',
      spawnTx: 24.8,
      spawnTy: 9.5,
      labelTh: 'เส้นทางสู่ทุ่งลาเวนเดอร์',
      direction: 'west',
    },
  ],
  mountain_pass: [
    {
      id: 'mount_to_willowbrook',
      tx: 13,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'willowbrook',
      spawnTx: 20.5,
      spawnTy: 2.4,
      labelTh: 'ลงเขาไปหมู่บ้านวิลโลว์บรู๊ค',
      direction: 'south',
    },
    {
      id: 'mount_to_whisperwood',
      tx: 1,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'whisperwood',
      spawnTx: 24.8,
      spawnTy: 9.5,
      labelTh: 'เข้าสู่ป่ากระซิบ',
      direction: 'west',
    },
    {
      id: 'mount_to_frostpeak',
      tx: 4,
      ty: 2,
      kind: 'road_gate',
      targetMapId: 'frostpeak',
      spawnTx: 24.5,
      spawnTy: 9.5,
      labelTh: 'ไต่เขาไปฟรอสต์พีค',
      direction: 'north',
    },
    {
      id: 'mount_to_mine_f1',
      tx: 14,
      ty: 3,
      kind: 'mine_entrance',
      targetMapId: 'crystal_cave',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'เข้าเหมืองคริสตัลดีป (ชั้น 1)',
    },
    {
      id: 'mount_to_sakura',
      tx: 26,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'sakura_ridge',
      spawnTx: 2.3,
      spawnTy: 9.5,
      labelTh: 'เส้นทางสู่ดอยซากุระ',
      direction: 'east',
    },
  ],
  crystal_cave: [
    {
      id: 'f1_exit_mountain',
      tx: 13,
      ty: 16,
      kind: 'cave_exit',
      targetMapId: 'mountain_pass',
      spawnTx: 14.5,
      spawnTy: 4.8,
      labelTh: 'ออกจากเหมืองสู่ช่องเขาคริสตัลดีป',
      direction: 'south',
    },
    {
      id: 'f1_ladder_f2',
      tx: 24,
      ty: 3,
      kind: 'ladder_down',
      targetMapId: 'azure_grotto',
      spawnTx: 3.5,
      spawnTy: 14.5,
      labelTh: 'ลงบันไดสู่ชั้น 2 (ถ้ำทะเลสาบฟ้า)',
    },
  ],
  azure_grotto: [
    {
      id: 'f2_ladder_f1',
      tx: 3,
      ty: 15,
      kind: 'ladder_up',
      targetMapId: 'crystal_cave',
      spawnTx: 23.5,
      spawnTy: 4.2,
      labelTh: 'ขึ้นบันไดกลับชั้น 1',
    },
    {
      id: 'f2_ladder_f3',
      tx: 24,
      ty: 14,
      kind: 'ladder_down',
      targetMapId: 'deep_cavern',
      spawnTx: 4.0,
      spawnTy: 4.0,
      labelTh: 'ลงบันไดสู่ชั้น 3 (โถงสมบัติอัญมณี)',
    },
  ],
  deep_cavern: [
    {
      id: 'f3_ladder_f2',
      tx: 3,
      ty: 3,
      kind: 'ladder_up',
      targetMapId: 'azure_grotto',
      spawnTx: 23.2,
      spawnTy: 13.5,
      labelTh: 'ขึ้นบันไดกลับชั้น 2',
    },
    {
      id: 'f3_lift_mountain',
      tx: 13,
      ty: 16,
      kind: 'mine_lift',
      targetMapId: 'mountain_pass',
      spawnTx: 14.5,
      spawnTy: 4.8,
      labelTh: 'ลิฟต์เหมืองด่วนกลับปากถ้ำ',
      direction: 'south',
    },
  ],
  suncoast: [
    {
      id: 'coast_to_willowbrook',
      tx: 1,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'willowbrook',
      spawnTx: 24.8,
      spawnTy: 9.5,
      labelTh: 'กลับหมู่บ้านวิลโลว์บรู๊ค',
      direction: 'west',
    },
    {
      id: 'coast_to_sakura',
      tx: 13,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'sakura_ridge',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'ขึ้นเนินเขาดอยซากุระ',
      direction: 'north',
    },
    {
      id: 'coast_to_moonlake',
      tx: 13,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'moonlake',
      spawnTx: 24.5,
      spawnTy: 9.5,
      labelTh: 'เส้นทางริมน้ำไปทะเลสาบจันทรา',
      direction: 'south',
    },
    {
      id: 'coast_boat_island',
      tx: 22,
      ty: 10,
      kind: 'boat_dock',
      targetMapId: 'starlight_island',
      spawnTx: 4.5,
      spawnTy: 9.5,
      labelTh: 'ล่องเรือข้ามไปเกาะสตาร์ไลท์',
      direction: 'east',
    },
  ],
  starlight_island: [
    {
      id: 'island_boat_coast',
      tx: 3,
      ty: 9,
      kind: 'boat_dock',
      targetMapId: 'suncoast',
      spawnTx: 21.0,
      spawnTy: 10.5,
      labelTh: 'ล่องเรือกลับท่าเรือซันเพทัล',
      direction: 'west',
    },
  ],
  frostpeak: [
    {
      id: 'frost_to_whisperwood',
      tx: 13,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'whisperwood',
      spawnTx: 13.5,
      spawnTy: 2.4,
      labelTh: 'ลงเขาไปป่ากระซิบ',
      direction: 'south',
    },
    {
      id: 'frost_to_mountain',
      tx: 26,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'mountain_pass',
      spawnTx: 4.8,
      spawnTy: 3.4,
      labelTh: 'เดินลงไปช่องเขาคริสตัลดีป',
      direction: 'east',
    },
    {
      id: 'frost_to_lavender',
      tx: 1,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'lavender_vale',
      spawnTx: 13.5,
      spawnTy: 2.4,
      labelTh: 'ทางเดินลงทุ่งลาเวนเดอร์',
      direction: 'west',
    },
    {
      id: 'frost_to_ice_cave',
      tx: 19,
      ty: 3,
      kind: 'ice_cave',
      targetMapId: 'ice_cavern',
      spawnTx: 13.5,
      spawnTy: 15.0,
      labelTh: 'เข้าถ้ำน้ำแข็งลับฟรอสต์พีค',
    },
  ],
  ice_cavern: [
    {
      id: 'ice_cave_exit',
      tx: 13,
      ty: 16,
      kind: 'cave_exit',
      targetMapId: 'frostpeak',
      spawnTx: 19.5,
      spawnTy: 4.6,
      labelTh: 'ออกจากถ้ำกลับที่ราบสูงฟรอสต์พีค',
      direction: 'south',
    },
  ],
  moonlake: [
    {
      id: 'moon_to_willowbrook',
      tx: 13,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'willowbrook',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'กลับหมู่บ้านวิลโลว์บรู๊ค',
      direction: 'north',
    },
    {
      id: 'moon_to_suncoast',
      tx: 26,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'suncoast',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'ไปชายฝั่งซันเพทัล',
      direction: 'east',
    },
    {
      id: 'moon_to_goldenfield',
      tx: 1,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'goldenfield',
      spawnTx: 24.8,
      spawnTy: 9.5,
      labelTh: 'เดินไปทุ่งรวงทอง',
      direction: 'west',
    },
  ],
  goldenfield: [
    {
      id: 'gold_to_meadow',
      tx: 13,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'meadow',
      spawnTx: 13.5,
      spawnTy: 15.2,
      labelTh: 'กลับสู่กรีนเวล ฟาร์ม',
      direction: 'north',
    },
    {
      id: 'gold_to_moonlake',
      tx: 26,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'moonlake',
      spawnTx: 2.3,
      spawnTy: 9.5,
      labelTh: 'ไปทะเลสาบจันทรา',
      direction: 'east',
    },
  ],
  sakura_ridge: [
    {
      id: 'sakura_to_suncoast',
      tx: 13,
      ty: 16,
      kind: 'road_gate',
      targetMapId: 'suncoast',
      spawnTx: 13.5,
      spawnTy: 2.4,
      labelTh: 'ลงสู่ชายฝั่งซันเพทัล',
      direction: 'south',
    },
    {
      id: 'sakura_to_mountain',
      tx: 1,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'mountain_pass',
      spawnTx: 24.8,
      spawnTy: 9.5,
      labelTh: 'ไปช่องเขาคริสตัลดีป',
      direction: 'west',
    },
  ],
  lavender_vale: [
    {
      id: 'lavender_to_frostpeak',
      tx: 13,
      ty: 1,
      kind: 'road_gate',
      targetMapId: 'frostpeak',
      spawnTx: 2.3,
      spawnTy: 9.5,
      labelTh: 'ขึ้นเขาฟรอสต์พีค',
      direction: 'north',
    },
    {
      id: 'lavender_to_whisperwood',
      tx: 26,
      ty: 9,
      kind: 'road_gate',
      targetMapId: 'whisperwood',
      spawnTx: 2.3,
      spawnTy: 9.5,
      labelTh: 'เข้าสู่ป่ากระซิบ',
      direction: 'east',
    },
  ],
};

// Derived compatibility lookup
export const WORLD_MAP_ROUTES: Record<WorldMapId, Partial<Record<PortalDirection, WorldMapId>>> = Object.fromEntries(
  (Object.keys(REGION_PORTALS) as WorldMapId[]).map((mapId) => {
    const dirMap: Partial<Record<PortalDirection, WorldMapId>> = {};
    for (const p of REGION_PORTALS[mapId]) {
      if (p.direction) dirMap[p.direction] = p.targetMapId;
    }
    return [mapId, dirMap];
  })
) as Record<WorldMapId, Partial<Record<PortalDirection, WorldMapId>>>;

export function getPortalsForMap(mapId?: WorldMapId | null): RegionPortalDef[] {
  return REGION_PORTALS[mapId || 'meadow'] || REGION_PORTALS.meadow;
}

export function getConnectedWorldMaps(mapId: WorldMapId): WorldMapId[] {
  const portals = getPortalsForMap(mapId);
  return [...new Set(portals.map((p) => p.targetMapId))];
}

export function findReturnSpawn(fromMapId: WorldMapId, toMapId: WorldMapId): { x: number; y: number } {
  const direct = getPortalsForMap(fromMapId).find((p) => p.targetMapId === toMapId);
  if (direct) return { x: direct.spawnTx, y: direct.spawnTy };
  const reverse = getPortalsForMap(toMapId).find((p) => p.targetMapId === fromMapId);
  if (reverse) return { x: Math.min(25.5, Math.max(2.5, reverse.tx + 0.5)), y: Math.min(15.5, Math.max(2.5, reverse.ty + 0.5)) };
  return { x: 13.5, y: 9.5 };
}
