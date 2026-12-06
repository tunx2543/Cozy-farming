import { VILLAGERS } from '../game/catalog';
import { findWalkPath } from '../game/rules';
import type { FarmTile, WeatherType, WorldMapId } from '../game/types';

export interface NpcScheduleTarget {
  tx: number;
  ty: number;
  activity: 'idle' | 'walk' | 'work' | 'sleep';
  activityLabelTh: string;
  workAnimation?: 'idle' | 'watering' | 'hoeing' | 'planting' | 'harvesting' | 'fishing' | 'petting' | 'work' | 'wave';
  heldTool?: string;
  faceAngle?: number;
}

export function isNpcPresentInMap(villagerId: string, mapId?: WorldMapId | null): boolean {
  const m = mapId || 'meadow';
  if (m === 'willowbrook') return true; // All 4 core townsfolk gather in Willowbrook Village!
  if (m === 'meadow') return villagerId === 'hana' || villagerId === 'lila'; // Hana & Lila visit the farm
  if (m === 'suncoast') return villagerId === 'mina'; // Mina visits the coastal harbor boardwalk
  return false;
}

export function getNpcTargetForTime(
  villagerId: string,
  timeOfDay: number,
  weather: WeatherType,
  mapId: WorldMapId = 'meadow'
): NpcScheduleTarget {
  const v = VILLAGERS[villagerId];
  if (!v) return { tx: 13, ty: 9, activity: 'idle', activityLabelTh: 'พักผ่อน' };
  const rainy = weather === 'rainy' || weather === 'storm';

  if (mapId === 'willowbrook') {
    if (villagerId === 'somchai') {
      return timeOfDay < 0.62
        ? { tx: 4, ty: 5, activity: 'work', activityLabelTh: 'เปิดร้านค้าหมู่บ้าน', workAnimation: 'wave', heldTool: 'hand', faceAngle: 0 }
        : { tx: 12, ty: 9, activity: 'idle', activityLabelTh: 'เดินตรวจตราลานน้ำพุ', faceAngle: 0.4 };
    }
    if (villagerId === 'mina') {
      return timeOfDay < 0.55
        ? { tx: 16, ty: 5, activity: 'work', activityLabelTh: 'ดูแลดอกไม้หน้าร้านอาหาร', workAnimation: 'watering', heldTool: 'watering_can', faceAngle: 0 }
        : { tx: 15, ty: 10, activity: 'work', activityLabelTh: 'พูดคุยที่จัตุรัสหมู่บ้าน', workAnimation: 'wave', heldTool: 'hand', faceAngle: -0.6 };
    }
    if (villagerId === 'lila') {
      return rainy
        ? { tx: 23, ty: 5, activity: 'work', activityLabelTh: 'แวะปรึกษาสมุนไพรที่คลินิก', faceAngle: 0 }
        : { tx: 11, ty: 10, activity: 'work', activityLabelTh: 'จดบันทึกดอกไม้ในสวน', workAnimation: 'planting', heldTool: 'hand', faceAngle: 0.8 };
    }
    // hana in willowbrook
    return timeOfDay < 0.52
      ? { tx: 10, ty: 5, activity: 'work', activityLabelTh: 'สั่งตีเครื่องมือที่โรงตีเหล็ก', workAnimation: 'wave', heldTool: 'hand', faceAngle: Math.PI }
      : { tx: 14, ty: 11, activity: 'idle', activityLabelTh: 'พักผ่อนริมลานหมู่บ้าน', faceAngle: 0 };
  }

  if (mapId === 'suncoast') {
    return {
      tx: 14,
      ty: 9,
      activity: 'work',
      activityLabelTh: 'ชมวิวหาดซันเพทัลและเก็บเปลือกหอย',
      workAnimation: 'wave',
      heldTool: 'hand',
      faceAngle: Math.PI / 2,
    };
  }

  // Default: meadow (Greenvale Farm)
  if (timeOfDay < 0.25) {
    return { tx: 14, ty: 8, activity: 'idle', activityLabelTh: 'เดินข้ามสะพานเข้าฟาร์ม' };
  }
  if (villagerId === 'hana') {
    if (timeOfDay < 0.55) {
      return { tx: 7, ty: 12, activity: 'work', activityLabelTh: 'ช่วยดูแลสัตว์เลี้ยงในฟาร์ม', workAnimation: 'petting', heldTool: 'hand', faceAngle: -1.29 };
    }
    return { tx: 18, ty: 12, activity: 'work', activityLabelTh: 'ตรวจดูเล้าไก่และโรงเก็บของ', workAnimation: 'wave', heldTool: 'hand', faceAngle: 0 };
  }

  // lila on meadow
  if (rainy) {
    return { tx: 19, ty: 8, activity: 'work', activityLabelTh: 'บันทึกปริมาณฝนประจำวัน', faceAngle: 0 };
  }
  return { tx: 10, ty: 12, activity: 'work', activityLabelTh: 'สำรวจพืชริมสระน้ำฟาร์ม', workAnimation: 'fishing', heldTool: 'fishing_rod', faceAngle: 0 };
}

export interface NpcRuntimeState {
  id: string;
  x: number;
  y: number;
  dirAngle: number;
  path: Array<{ x: number; y: number }>;
  lastTargetKey: string;
  lastMapId: WorldMapId;
  pathRetryTimer: number;
  state: 'idle' | 'walk' | 'work' | 'sleep';
  activityLabelTh: string;
  workAnimation: 'idle' | 'watering' | 'hoeing' | 'planting' | 'harvesting' | 'fishing' | 'petting' | 'work' | 'wave';
  heldTool: string;
}

export function createInitialNpcStates(): NpcRuntimeState[] {
  return Object.values(VILLAGERS).map((v) => ({
    id: v.id,
    x: 13.5,
    y: 9.5,
    dirAngle: 0,
    path: [],
    lastTargetKey: '',
    lastMapId: 'meadow',
    pathRetryTimer: 0,
    state: 'idle',
    activityLabelTh: 'เริ่มต้นวันใหม่',
    workAnimation: 'idle',
    heldTool: '',
  }));
}

export function updateNpcMovement(
  npc: NpcRuntimeState,
  tiles: FarmTile[],
  width: number,
  height: number,
  timeOfDay: number,
  weather: WeatherType,
  delta: number,
  mapId: WorldMapId = 'meadow'
) {
  const target = getNpcTargetForTime(npc.id, timeOfDay, weather, mapId);
  if (npc.lastMapId !== mapId) {
    npc.lastMapId = mapId;
    npc.x = target.tx + 0.5;
    npc.y = target.ty + 0.5;
    npc.path = [];
    npc.lastTargetKey = `${mapId}:${target.tx},${target.ty}`;
  }

  const key = `${mapId}:${target.tx},${target.ty}`;
  npc.activityLabelTh = target.activityLabelTh;
  npc.workAnimation = target.workAnimation || (target.activity === 'work' ? 'work' : 'idle');
  npc.heldTool = target.heldTool || '';

  if (npc.lastTargetKey !== key) {
    npc.lastTargetKey = key;
    npc.path = findWalkPath(tiles, width, height, npc.x, npc.y, target.tx, target.ty);
    npc.pathRetryTimer = 1.5;
  }

  if (npc.path.length === 0) {
    const stationDistance = Math.hypot(npc.x - (target.tx + 0.5), npc.y - (target.ty + 0.5));
    if (stationDistance > 1.05) {
      npc.pathRetryTimer -= delta;
      if (npc.pathRetryTimer <= 0) {
        npc.path = findWalkPath(tiles, width, height, npc.x, npc.y, target.tx, target.ty);
        npc.pathRetryTimer = 1.5;
      }
    }
  }

  if (npc.path.length > 0) {
    const wp = npc.path[0];
    const dx = wp.x - npc.x;
    const dy = wp.y - npc.y;
    const dist = Math.hypot(dx, dy);
    const speed = 1.65;
    if (dist < 0.08) {
      npc.x = wp.x;
      npc.y = wp.y;
      npc.path.shift();
    } else {
      npc.x += (dx / dist) * Math.min(dist, speed * delta);
      npc.y += (dy / dist) * Math.min(dist, speed * delta);
      npc.dirAngle = Math.atan2(dx, dy);
    }
    npc.state = 'walk';
  } else {
    const stationDistance = Math.hypot(npc.x - (target.tx + 0.5), npc.y - (target.ty + 0.5));
    if (stationDistance <= 1.05) {
      npc.state = target.activity === 'walk' ? 'idle' : target.activity;
      if (target.faceAngle !== undefined) npc.dirAngle = target.faceAngle;
    } else {
      npc.state = 'idle';
      npc.activityLabelTh = 'กำลังเดินเล่น';
    }
  }
}
