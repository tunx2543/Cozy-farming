import { VILLAGERS } from '../game/catalog';
import { findWalkPath } from '../game/rules';
import type { FarmTile, WeatherType } from '../game/types';

export interface NpcScheduleTarget {
  tx: number;
  ty: number;
  activity: 'idle' | 'walk' | 'work' | 'sleep';
  activityLabelTh: string;
  workAnimation?: 'idle' | 'watering' | 'hoeing' | 'planting' | 'harvesting' | 'fishing' | 'petting' | 'work' | 'wave';
  heldTool?: string;
  /** Direction to face once the villager reaches this station (radians, +Z is 0). */
  faceAngle?: number;
}

export function getNpcTargetForTime(
  villagerId: string,
  timeOfDay: number,
  weather: WeatherType
): NpcScheduleTarget {
  const v = VILLAGERS[villagerId];
  if (!v) return { tx: 20, ty: 8, activity: 'idle', activityLabelTh: 'พักผ่อน' };

  const rainy = weather === 'rainy' || weather === 'storm';

  if (timeOfDay < 0.3) {
    return { tx: v.homeX, ty: v.homeY, activity: 'idle', activityLabelTh: 'ตื่นนอนตอนเช้า' };
  }
  if (timeOfDay >= 0.82) {
    return { tx: v.homeX, ty: v.homeY, activity: 'sleep', activityLabelTh: 'กลับบ้านเข้านอน' };
  }

  if (villagerId === 'mina') {
    if (timeOfDay < 0.5) {
      return rainy
        ? { tx: 21, ty: 6, activity: 'work', activityLabelTh: 'ดูแลดอกไม้หน้าร้าน', workAnimation: 'watering', heldTool: 'watering_can', faceAngle: Math.PI }
        : { tx: 19, ty: 7, activity: 'work', activityLabelTh: 'จัดแปลงดอกไม้', workAnimation: 'watering', heldTool: 'watering_can', faceAngle: Math.PI };
    }
    if (timeOfDay < 0.68) {
      return { tx: 20, ty: 8, activity: 'work', activityLabelTh: 'ทักทายผู้คนที่ลานหมู่บ้าน', workAnimation: 'wave', heldTool: 'hand', faceAngle: 1.89 };
    }
    return { tx: 20, ty: 10, activity: 'idle', activityLabelTh: 'เดินเล่นที่ลานน้ำพุ', faceAngle: 1.89 };
  }

  if (villagerId === 'lila') {
    if (timeOfDay < 0.48) {
      return rainy
        ? { tx: 23, ty: 8, activity: 'work', activityLabelTh: 'จดบันทึกสภาพอากาศ' }
        : { tx: 17, ty: 6, activity: 'work', activityLabelTh: 'สำรวจพืชริมแม่น้ำ', workAnimation: 'fishing', heldTool: 'fishing_rod', faceAngle: Math.PI / 2 };
    }
    if (timeOfDay < 0.68) {
      return { tx: 23, ty: 11, activity: 'work', activityLabelTh: 'ศึกษาพืชสมุนไพร', workAnimation: 'planting', heldTool: 'hand', faceAngle: Math.PI };
    }
    return { tx: 22, ty: 11, activity: 'idle', activityLabelTh: 'ชมวิวที่จัตุรัสหมู่บ้าน' };
  }

  if (villagerId === 'hana') {
    if (timeOfDay < 0.48) {
      return { tx: 16, ty: 8, activity: 'work', activityLabelTh: 'ตรวจดูสะพานไม้', workAnimation: 'wave', heldTool: 'hand', faceAngle: -1.1 };
    }
    if (timeOfDay < 0.68) {
      return { tx: 7, ty: 12, activity: 'work', activityLabelTh: 'แวะมาดูสัตว์เลี้ยงที่ฟาร์ม', workAnimation: 'petting', heldTool: 'hand', faceAngle: -1.29 };
    }
    return { tx: 19, ty: 12, activity: 'work', activityLabelTh: 'คุยเล่นที่ตลาดกิลด์', workAnimation: 'wave', heldTool: 'hand', faceAngle: 0 };
  }

  // somchai
  if (timeOfDay < 0.65) {
    return { tx: 22, ty: 5, activity: 'work', activityLabelTh: 'เปิดร้านค้าหมู่บ้าน', workAnimation: 'wave', heldTool: 'hand', faceAngle: Math.PI };
  }
  return { tx: 20, ty: 9, activity: 'idle', activityLabelTh: 'ตรวจตราความเรียบร้อยลานหมู่บ้าน', workAnimation: 'idle', heldTool: '', faceAngle: 1.89 };
}

export interface NpcRuntimeState {
  id: string;
  x: number; // tile float coordinates
  y: number;
  dirAngle: number;
  path: Array<{ x: number; y: number }>;
  lastTargetKey: string;
  pathRetryTimer: number;
  state: 'idle' | 'walk' | 'work' | 'sleep';
  activityLabelTh: string;
  workAnimation: 'idle' | 'watering' | 'hoeing' | 'planting' | 'harvesting' | 'fishing' | 'petting' | 'work' | 'wave';
  heldTool: string;
}

export function createInitialNpcStates(): NpcRuntimeState[] {
  return Object.values(VILLAGERS).map((v) => ({
    id: v.id,
    x: v.homeX + 0.5,
    y: v.homeY + 0.5,
    dirAngle: 0,
    path: [],
    lastTargetKey: '',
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
  delta: number
) {
  const target = getNpcTargetForTime(npc.id, timeOfDay, weather);
  const key = `${target.tx},${target.ty}`;
  npc.activityLabelTh = target.activityLabelTh;
  npc.workAnimation = target.workAnimation || (target.activity === 'work' ? 'work' : 'idle');
  npc.heldTool = target.heldTool || '';

  if (npc.lastTargetKey !== key) {
    npc.lastTargetKey = key;
    npc.path = findWalkPath(tiles, width, height, npc.x, npc.y, target.tx, target.ty);
    npc.pathRetryTimer = 1.5;
  }

  // A schedule is only considered active after the villager reaches the station.
  // If a station is temporarily blocked, retry pathfinding instead of playing a
  // work animation in the middle of the road.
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
      npc.activityLabelTh = 'กำลังหาทางไปยังจุดหมาย';
    }
  }
}
