import { SPRITE_BASE } from './assets';
import type { WorldMapId } from './types';

export const WORLD_MAPS: {
  id: WorldMapId;
  nameTh: string;
  taglineTh: string;
  descriptionTh: string;
  sprite: string;
  accentColor: string;
}[] = [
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
];

export function isWorldMapId(value: string): value is WorldMapId {
  return WORLD_MAPS.some((map) => map.id === value);
}
// The same route graph drives both the 3D gates and the world-map travel UI.
// Players can only select the current region or a region connected by a visible exit.
export const WORLD_MAP_ROUTES: Record<WorldMapId, { north: WorldMapId; east: WorldMapId; south: WorldMapId }> = {
  // Every exit has a matching return gate on the destination map.
  // The graph forms one connected loop with three exits per region.
  meadow: { north: 'whisperwood', east: 'suncoast', south: 'goldenfield' },
  whisperwood: { north: 'frostpeak', east: 'moonlake', south: 'meadow' },
  frostpeak: { north: 'suncoast', east: 'goldenfield', south: 'whisperwood' },
  suncoast: { north: 'moonlake', east: 'frostpeak', south: 'meadow' },
  moonlake: { north: 'goldenfield', east: 'whisperwood', south: 'suncoast' },
  goldenfield: { north: 'meadow', east: 'frostpeak', south: 'moonlake' },
};

export function getConnectedWorldMaps(mapId: WorldMapId): WorldMapId[] {
  return [...new Set(Object.values(WORLD_MAP_ROUTES[mapId] || WORLD_MAP_ROUTES.meadow))];
}
