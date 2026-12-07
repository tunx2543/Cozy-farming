import * as THREE from 'three';
import type { RoomState, WorldMapId } from '../game/types';
import type { TextureLibrary } from './textures';
import { createTreeModel } from './models';
import { createBoatMesh, createRegionBuildingModel } from './regionModels';

export interface RegionSceneryResult {
  group: THREE.Group;
  animatedMeshes: THREE.Object3D[];
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; maxY: number }>;
}

function getBiomeFloorPalette(mapId: WorldMapId, season: RoomState['season']) {
  if (mapId === 'crystal_cave') {
    return {
      outerGround: '#241f31',
      cliff: '#38304a',
      water: '#3b82f6',
      grassTuft: '#7c3aed',
      accentTuft: '#c084fc',
    };
  }
  if (mapId === 'azure_grotto') {
    return {
      outerGround: '#132436',
      cliff: '#1e3a5f',
      water: '#06b6d4',
      grassTuft: '#38bdf8',
      accentTuft: '#a5f3fc',
    };
  }
  if (mapId === 'deep_cavern') {
    return {
      outerGround: '#161324',
      cliff: '#261e3d',
      water: '#10b981',
      grassTuft: '#34d399',
      accentTuft: '#facc15',
    };
  }
  if (mapId === 'ice_cavern') {
    return {
      outerGround: '#102a43',
      cliff: '#38bdf8',
      water: '#7dd3fc',
      grassTuft: '#bae6fd',
      accentTuft: '#e0f2fe',
    };
  }
  if (mapId === 'suncoast' || mapId === 'starlight_island') {
    return {
      outerGround: '#0284c7',
      cliff: '#e8d098',
      water: '#0ea5e9',
      grassTuft: '#4ade80',
      accentTuft: '#f472b6',
    };
  }
  if (mapId === 'frostpeak') {
    return {
      outerGround: '#dbeafe',
      cliff: '#94a3b8',
      water: '#93c5fd',
      grassTuft: '#cbd5e1',
      accentTuft: '#7dd3fc',
    };
  }
  if (mapId === 'mountain_pass') {
    return {
      outerGround: '#57534e',
      cliff: '#78716c',
      water: '#0284c7',
      grassTuft: '#65a30d',
      accentTuft: '#a8a29e',
    };
  }
  if (mapId === 'whisperwood') {
    return {
      outerGround: '#274e36',
      cliff: '#365e44',
      water: '#0ea5e9',
      grassTuft: '#22c55e',
      accentTuft: '#fde047',
    };
  }
  if (mapId === 'sakura_ridge') {
    return {
      outerGround: '#6ea858',
      cliff: '#7c9a68',
      water: '#38bdf8',
      grassTuft: '#84cc16',
      accentTuft: '#f9a8d4',
    };
  }
  if (mapId === 'lavender_vale') {
    return {
      outerGround: '#5c8f52',
      cliff: '#6b7e5c',
      water: '#38bdf8',
      grassTuft: '#84cc16',
      accentTuft: '#c084fc',
    };
  }
  if (mapId === 'goldenfield' || season === 'autumn') {
    return {
      outerGround: '#b47835',
      cliff: '#926029',
      water: '#0284c7',
      grassTuft: '#f59e0b',
      accentTuft: '#ef4444',
    };
  }
  if (season === 'winter') {
    return {
      outerGround: '#cfe6f2',
      cliff: '#94a3b8',
      water: '#7dd3fc',
      grassTuft: '#cbd5e1',
      accentTuft: '#93c5fd',
    };
  }
  return {
    outerGround: '#4d8a3f',
    cliff: '#5b9445',
    water: '#0ea5e9',
    grassTuft: '#65a30d',
    accentTuft: '#fb7185',
  };
}

/**
 * Builds distinct 3D environmental scenery & rich handcrafted 3D objects for every region:
 * - Coordinates match Farm3DViewport's centered world grid (`toWorldX`, `toWorldZ`)
 * - Multi-part props: street lamps, park benches, patio umbrellas, market stalls, farm carts,
 *   campfires, minecarts & rails, glowing crystal spires, fallen hollow logs, stone lanterns,
 *   harbor cargo & moored rowboats, buoys, Torii gates, apiary hives, and snowmen.
 * - Instanced foliage / wildflowers / cave crystal shards with frustumCulled=true for mobile FPS.
 */
export function buildRegionScenery(
  room: RoomState,
  tex: TextureLibrary,
  tileSize: number
): RegionSceneryResult {
  const group = new THREE.Group();
  const animatedMeshes: THREE.Object3D[] = [];
  const colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; maxY: number }> = [];
  const mapId: WorldMapId = room.mapId || 'meadow';
  const palette = getBiomeFloorPalette(mapId, room.season);

  const toWorldX = (tx: number) => (tx - room.width * 0.5 + 0.5) * tileSize;
  const toWorldZ = (ty: number) => (ty - room.height * 0.5 + 0.5) * tileSize;

  const worldH = room.height * tileSize;
  const isCave =
    mapId === 'crystal_cave' ||
    mapId === 'azure_grotto' ||
    mapId === 'deep_cavern' ||
    mapId === 'ice_cavern';
  const isCoastal = mapId === 'suncoast' || mapId === 'starlight_island';

  // Shared materials reused across props in this region
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#7c4720'), roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#4b2912'), roughness: 0.82 });
  const lightWoodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#a86b38'), roughness: 0.75 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), color: '#8f96a1', roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.35 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  const whiteClothMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.75 });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.88 });

  // Helper prop builders
  const addProp = (
    obj: THREE.Object3D,
    tx: number,
    ty: number,
    rotY = 0,
    yOffset = 0,
    colliderHalf?: { hx: number; hz: number; maxY?: number }
  ) => {
    const wx = toWorldX(tx);
    const wz = toWorldZ(ty);
    obj.position.set(wx, yOffset, wz);
    obj.rotation.y = rotY;
    obj.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    group.add(obj);
    if (colliderHalf) {
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      const rx = colliderHalf.hx * cos + colliderHalf.hz * sin;
      const rz = colliderHalf.hx * sin + colliderHalf.hz * cos;
      colliders.push({
        minX: wx - rx,
        maxX: wx + rx,
        minZ: wz - rz,
        maxZ: wz + rz,
        maxY: colliderHalf.maxY ?? 1.8,
      });
    }
    return obj;
  };

  const addLampPost = (tx: number, ty: number, style: 'iron' | 'wooden' | 'torch' | 'ice' = 'iron') => {
    const g = new THREE.Group();
    if (style === 'torch') {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.75, 6), stoneMat);
      stand.position.y = 0.375;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.25, 8), ironMat);
      bowl.position.y = 0.86;
      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color: '#fb923c',
          emissive: '#f97316',
          emissiveIntensity: 1.35,
        })
      );
      flame.scale.set(0.9, 1.45, 0.9);
      flame.position.y = 1.15;
      flame.userData.isEmber = true;
      animatedMeshes.push(flame);
      g.add(stand, bowl, flame);
    } else if (style === 'ice') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.65, 6), stoneMat);
      base.position.y = 0.325;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({
          color: '#bae6fd',
          emissive: '#0ea5e9',
          emissiveIntensity: 1.0,
          roughness: 0.2,
        })
      );
      crystal.scale.set(0.9, 1.6, 0.9);
      crystal.position.y = 0.95;
      crystal.userData.isCrystalPulse = true;
      animatedMeshes.push(crystal);
      g.add(base, crystal);
    } else {
      const mat = style === 'wooden' ? darkWoodMat : ironMat;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 8), stoneMat);
      plinth.position.y = 0.11;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.36, 8), mat);
      base.position.y = 0.38;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.85, 8), mat);
      pole.position.y = 1.48;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.1, 6), mat);
      collar.position.y = 2.4;
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.32, 6), lanternMat);
      bulb.position.y = 2.6;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 6), mat);
      cap.position.y = 2.84;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), mat);
      finial.position.y = 2.98;
      g.add(plinth, base, pole, collar, bulb, cap, finial);
    }
    return addProp(g, tx, ty);
  };

  const addBench = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.54), lightWoodMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.44, 0.1), woodMat);
    back.position.set(0, 0.74, -0.21);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.48), ironMat);
    legL.position.set(-0.62, 0.22, 0);
    const legR = legL.clone();
    legR.position.x = 0.62;
    g.add(seat, back, legL, legR);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.72, hz: 0.28, maxY: 0.95 });
  };

  const addCartWithCrates = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 1.05), woodMat);
    bed.position.y = 0.52;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.34, 0.08), lightWoodMat);
    sideL.position.set(0, 0.72, 0.48);
    const sideR = sideL.clone();
    sideR.position.z = -0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 1.04), lightWoodMat);
    back.position.set(-0.74, 0.72, 0);
    [-0.58, 0.58].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 6, 14), darkWoodMat);
      wheel.position.set(0.1, 0.36, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 8), ironMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0.1, 0.36, wz);
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.64, 0.04), lightWoodMat);
        spoke.position.set(0.1, 0.36, wz);
        spoke.rotation.z = (s * Math.PI) / 3;
        g.add(spoke);
      }
      g.add(wheel, hub);
    });
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 0.07), darkWoodMat);
    handleL.position.set(1.05, 0.48, 0.32);
    handleL.rotation.z = -0.15;
    const handleR = handleL.clone();
    handleR.position.z = -0.32;
    const sack = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: '#e6c280', roughness: 0.9 })
    );
    sack.scale.set(1.2, 0.85, 0.95);
    sack.position.set(-0.22, 0.78, -0.12);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.48), lightWoodMat);
    crate.position.set(0.28, 0.8, 0.18);
    g.add(bed, sideL, sideR, back, handleL, handleR, sack, crate);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.82, hz: 0.56, maxY: 1.1 });
  };

  const addBarrelAndCrates = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.82, 10), woodMat);
    barrel1.position.set(-0.34, 0.41, 0);
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.08, 10), ironMat);
    hoop.position.set(-0.34, 0.62, 0);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.62), lightWoodMat);
    crate.position.set(0.32, 0.28, 0.14);
    const crateTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), woodMat);
    crateTop.position.set(0.3, 0.75, 0.12);
    crateTop.rotation.y = 0.35;
    g.add(barrel1, hoop, crate, crateTop);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.64, hz: 0.42, maxY: 1.0 });
  };

  const addMarketStall = (tx: number, ty: number, rotY = 0, awningColor = '#dc2626') => {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.78, 0.85), woodMat);
    counter.position.set(0, 0.39, 0.1);
    [-0.86, 0.86].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.05, 0.1), darkWoodMat);
      post.position.set(px, 1.02, -0.25);
      g.add(post);
    });
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.12, 1.3),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.68 })
    );
    awning.position.set(0, 1.98, 0.15);
    awning.rotation.x = 0.26;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.14, 0.14), whiteClothMat);
    stripe.position.set(0, 1.82, 0.76);
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.85 })
    );
    basket.position.set(-0.42, 0.88, 0.12);
    const apples = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.45 })
    );
    apples.position.set(-0.42, 1.0, 0.12);
    const veg = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.55 })
    );
    veg.position.set(0.38, 0.92, 0.12);
    g.add(counter, awning, stripe, basket, apples, veg);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.95, hz: 0.45, maxY: 2.1 });
  };

  const addPatioTable = (tx: number, ty: number, umbrellaColor = '#ef4444', rotY = 0) => {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 12), lightWoodMat);
    top.position.y = 0.72;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 8), darkWoodMat);
    leg.position.y = 0.36;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), woodMat);
    pole.position.y = 1.1;
    const umbrella = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.52, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.68, side: THREE.DoubleSide })
    );
    umbrella.position.y = 2.15;
    [-0.78, 0.78].forEach((sx) => {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.44, 8), woodMat);
      stool.position.set(sx, 0.22, 0);
      g.add(stool);
    });
    g.add(top, leg, pole, umbrella);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.62, hz: 0.58, maxY: 2.2 });
  };

  const addFlowerPlanter = (tx: number, ty: number) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.68), stoneMat);
    box.position.y = 0.21;
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.08, 0.54),
      new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.95 })
    );
    soil.position.y = 0.42;
    const colors = ['#f43f5e', '#facc15', '#a855f7'];
    [-0.28, 0, 0.28].forEach((fx, idx) => {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mossMat);
      bush.position.set(fx, 0.54, 0);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 6),
        new THREE.MeshStandardMaterial({ color: colors[idx], roughness: 0.55 })
      );
      bloom.position.set(fx, 0.66, 0.04);
      g.add(bush, bloom);
    });
    g.add(box, soil);
    return addProp(g, tx, ty, 0, 0, { hx: 0.5, hz: 0.34, maxY: 0.8 });
  };

  const addNoticeBoard = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    [-0.68, 0.68].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 0.14), darkWoodMat);
      post.position.set(px, 0.875, 0);
      g.add(post);
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.92, 0.1), lightWoodMat);
    board.position.set(0, 1.25, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 0.48), woodMat);
    roof.position.set(0, 1.78, 0);
    const note1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.02), whiteClothMat);
    note1.position.set(-0.34, 1.28, 0.06);
    const note2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.36, 0.02),
      new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.8 })
    );
    note2.position.set(0.24, 1.22, 0.06);
    note2.rotation.z = -0.08;
    g.add(board, roof, note1, note2);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.72, hz: 0.24, maxY: 1.9 });
  };

  const addCampfire = (tx: number, ty: number, withTent = false) => {
    const g = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stoneMat);
      pebble.position.set(Math.cos(ang) * 0.48, 0.12, Math.sin(ang) * 0.48);
      g.add(pebble);
    }
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 6), darkWoodMat);
    log1.rotation.set(0, 0.4, Math.PI / 2 - 0.18);
    log1.position.y = 0.14;
    const log2 = log1.clone();
    log2.rotation.y = -0.7;
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshStandardMaterial({
        color: '#fb923c',
        emissive: '#f97316',
        emissiveIntensity: 1.4,
      })
    );
    flame.scale.set(0.95, 1.5, 0.95);
    flame.position.y = 0.38;
    flame.userData.isEmber = true;
    animatedMeshes.push(flame);
    g.add(log1, log2, flame);

    if (withTent) {
      const tent = new THREE.Mesh(
        new THREE.ConeGeometry(1.35, 1.55, 4),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.82 })
      );
      tent.rotation.y = Math.PI / 4;
      tent.position.set(-1.65, 0.77, -1.1);
      g.add(tent);
    }
    return addProp(g, tx, ty, 0, 0, { hx: 0.52, hz: 0.52, maxY: 1.2 });
  };

  const addHollowLog = (tx: number, ty: number, rotY = 0.4) => {
    const g = new THREE.Group();
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.1, 8), darkWoodMat);
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.3;
    const moss = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.34), mossMat);
    moss.position.set(0.1, 0.6, 0);
    const mushCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.6 })
    );
    mushCap.position.set(-0.45, 0.64, 0.14);
    g.add(log, moss, mushCap);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.95, hz: 0.35, maxY: 0.8 });
  };

  const addWoodpile = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.48, 9), woodMat);
    stump.position.set(-0.52, 0.24, 0);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3 - row; col++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.85, 7), lightWoodMat);
        l.rotation.z = Math.PI / 2;
        l.position.set(0.28, 0.14 + row * 0.22, (col - (2 - row) * 0.5) * 0.26);
        g.add(l);
      }
    }
    g.add(stump);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.72, hz: 0.42, maxY: 0.7 });
  };

  const addStoneLantern = (tx: number, ty: number) => {
    const g = new THREE.Group();
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.45, 6), stoneMat);
    ped.position.y = 0.225;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.68, 6), stoneMat);
    shaft.position.y = 0.78;
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), lanternMat);
    glow.position.y = 1.24;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.28, 6), stoneMat);
    roof.position.y = 1.52;
    g.add(ped, shaft, glow, roof);
    return addProp(g, tx, ty);
  };

  const addMineCart = (tx: number, ty: number, rotY = 0, oreColor = '#fb923c') => {
    const g = new THREE.Group();
    // Wooden rail ties + iron tracks
    for (let i = -2; i <= 2; i++) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.15), darkWoodMat);
      tie.position.set(i * 0.48, 0.03, 0);
      g.add(tie);
    }
    [-0.4, 0.4].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.07), ironMat);
      rail.position.set(0, 0.08, rz);
      g.add(rail);
    });
    const cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.56, 0.82), ironMat);
    cartBody.position.y = 0.52;
    [-0.36, 0.36].forEach((wx) => {
      [-0.44, 0.44].forEach((wz) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 8), ironMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.2, wz);
        g.add(w);
      });
    });
    const oreMat = new THREE.MeshStandardMaterial({
      color: oreColor,
      emissive: oreColor,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    [-0.25, 0.1, 0.32].forEach((ox, idx) => {
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), oreMat);
      chunk.position.set(ox, 0.84, (idx - 1) * 0.16);
      g.add(chunk);
    });
    g.add(cartBody);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.72, hz: 0.48, maxY: 1.0 });
  };

  const addCrystalSpire = (tx: number, ty: number, color: string, emissive: string, scale = 1) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: 0.68,
      roughness: 0.2,
      metalness: 0.2,
    });
    const specs: Array<[number, number, number, number, number]> = [
      [0, 0.85, 0, 0.36, 0],
      [-0.32, 0.52, 0.2, 0.24, 0.32],
      [0.3, 0.58, -0.18, 0.22, -0.28],
    ];
    specs.forEach(([cx, cy, cz, r, tilt], idx) => {
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), mat);
      spire.scale.set(0.85, 2.2, 0.85);
      spire.position.set(cx, cy, cz);
      spire.rotation.set(tilt, idx * 0.9, -tilt);
      g.add(spire);
    });
    g.scale.setScalar(scale);
    g.userData.baseScale = scale;
    g.userData.isCrystalPulse = true;
    animatedMeshes.push(g);
    return addProp(g, tx, ty, 0, 0, { hx: 0.48 * scale, hz: 0.48 * scale, maxY: 2.0 * scale });
  };

  const addBeachUmbrella = (tx: number, ty: number, color: string, rotY = 0) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.15, 6), lightWoodMat);
    pole.position.y = 1.07;
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.25, 0.52, 8),
      new THREE.MeshStandardMaterial({ color, roughness: 0.65, side: THREE.DoubleSide })
    );
    canopy.position.y = 2.12;
    const towel = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.04, 1.55),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9 })
    );
    towel.position.set(0.68, 0.02, 0.2);
    g.add(pole, canopy, towel);
    return addProp(g, tx, ty, rotY);
  };

  const addRowboat = (tx: number, ty: number, rotY = 0.25) => {
    const g = createBoatMesh(tex, false);
    g.userData.isBobbing = true;
    g.userData.bobSeed = tx * 1.3 + ty;
    animatedMeshes.push(g);
    return addProp(g, tx, ty, rotY, -0.04);
  };

  const addOceanBuoy = (tx: number, ty: number) => {
    const g = new THREE.Group();
    const floatBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.48, 0.35, 10),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 })
    );
    floatBase.position.y = 0.1;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.42, 8), whiteClothMat);
    band.position.y = 0.45;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), lanternMat);
    beacon.position.y = 0.78;
    g.add(floatBase, band, beacon);
    g.userData.isBobbing = true;
    g.userData.bobSeed = tx * 1.9 + ty;
    animatedMeshes.push(g);
    return addProp(g, tx, ty, 0, -0.04);
  };

  const addSnowman = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), snowMat);
    bot.position.y = 0.42;
    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), snowMat);
    mid.position.y = 1.04;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), snowMat);
    head.position.y = 1.52;
    const scarf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.7 })
    );
    scarf.position.y = 1.3;
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.22, 6),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6 })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.52, 0.28);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10), ironMat);
    hat.position.y = 1.82;
    g.add(bot, mid, head, scarf, nose, hat);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.45, hz: 0.45, maxY: 1.9 });
  };

  const addToriiOrArch = (tx: number, ty: number, color: string, rotY = 0) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.62 });
    [-1.05, 1.05].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.55, 8), mat);
      col.position.set(px, 1.275, 0);
      g.add(col);
    });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.22, 0.28), mat);
    topBar.position.y = 2.55;
    const subBar = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.14, 0.18), mat);
    subBar.position.y = 2.08;
    g.add(topBar, subBar);
    return addProp(g, tx, ty, rotY);
  };

  const addApiaryHives = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    [-0.45, 0.45].forEach((hx, idx) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.56), darkWoodMat);
      stand.position.set(hx, 0.15, 0);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.58, 0.5),
        new THREE.MeshStandardMaterial({ color: idx === 0 ? '#fde047' : '#f59e0b', roughness: 0.72 })
      );
      box.position.set(hx, 0.58, 0);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.58), lightWoodMat);
      lid.position.set(hx, 0.92, 0);
      g.add(stand, box, lid);
    });
    return addProp(g, tx, ty, rotY, 0, { hx: 0.72, hz: 0.34, maxY: 1.05 });
  };

  // 1. Region outer horizon ground / ocean plane centered at (0, 0)
  const outerMat = new THREE.MeshStandardMaterial({
    color: palette.outerGround,
    roughness: isCoastal ? 0.24 : 0.92,
    metalness: isCoastal ? 0.15 : 0.02,
  });
  const outerPlane = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), outerMat);
  outerPlane.rotation.x = -Math.PI / 2;
  outerPlane.position.set(0, -0.28, 0);
  outerPlane.receiveShadow = true;
  group.add(outerPlane);

  // 2. Coastal Ocean Surf / Mountain Skyline Peaks
  if (mapId === 'suncoast') {
    const foamMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.45 });
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(3.8, worldH + 20), foamMat);
    surf.rotation.x = -Math.PI / 2;
    surf.position.set(toWorldX(19.6), 0.02, 0);
    animatedMeshes.push(surf);
    group.add(surf);
  } else if (mapId === 'mountain_pass' || mapId === 'frostpeak') {
    const peakMat = new THREE.MeshStandardMaterial({
      color: mapId === 'frostpeak' ? '#e2e8f0' : '#64748b',
      roughness: 0.9,
      flatShading: true,
    });
    const peakGeo = new THREE.ConeGeometry(4.8, 9.2, 6);
    const peakCount = 14;
    const peakInst = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
    peakInst.frustumCulled = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < peakCount; i++) {
      const px = -34 + i * 5.4;
      const pz = -23.5 - (i % 2) * 3.5;
      const scale = 0.85 + ((i * 17) % 5) * 0.2;
      dummy.position.set(px, 3.8 * scale, pz);
      dummy.rotation.y = i * 0.65;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      peakInst.setMatrixAt(i, dummy.matrix);
    }
    peakInst.instanceMatrix.needsUpdate = true;
    peakInst.computeBoundingSphere();
    group.add(peakInst);
  }

  // 3. Waterfalls in Whispering Woods, Mountain Pass, Azure Grotto (centered coords!)
  if (mapId === 'whisperwood' || mapId === 'mountain_pass' || mapId === 'azure_grotto') {
    const wfTile =
      mapId === 'whisperwood'
        ? { tx: 21.0, ty: 3.1 }
        : mapId === 'mountain_pass'
          ? { tx: 23.0, ty: 2.9 }
          : { tx: 13.5, ty: 4.9 };

    const wfX = toWorldX(wfTile.tx);
    const wfZ = toWorldZ(wfTile.ty);

    const rockBackdrop = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.6, 0),
      new THREE.MeshStandardMaterial({ color: palette.cliff, roughness: 0.9, flatShading: true })
    );
    rockBackdrop.scale.set(1.5, 1.35, 0.8);
    rockBackdrop.position.set(wfX, 1.8, wfZ - 0.8);

    const cascade = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 3.8),
      new THREE.MeshStandardMaterial({
        color: mapId === 'azure_grotto' ? '#22d3ee' : '#7dd3fc',
        emissive: mapId === 'azure_grotto' ? '#0891b2' : '#0284c7',
        emissiveIntensity: mapId === 'azure_grotto' ? 0.65 : 0.25,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
      })
    );
    cascade.position.set(wfX, 1.9, wfZ);
    cascade.rotation.x = -0.18;
    cascade.userData.isWaterfall = true;
    animatedMeshes.push(cascade);

    const splashRing = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1.45, 16),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(wfX, 0.04, wfZ + 0.9);
    splashRing.userData.isSplash = true;
    animatedMeshes.push(splashRing);

    group.add(rockBackdrop, cascade, splashRing);
  }

  // Farmstead dressing: handcrafted, lightweight props with collision where appropriate.
  const addHayBales = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const hayMat = new THREE.MeshStandardMaterial({ color: '#d6a64d', roughness: 0.96 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.9 });
    [[-0.38, 0.38, 0], [0.38, 0.38, 0], [0, 0.98, -0.08]].forEach(([x, y, z]) => {
      const bale = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.72, 0.72), hayMat);
      bale.position.set(x, y, z);
      bale.rotation.y = x * 0.22;
      const twine = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.045, 0.045), ropeMat);
      twine.position.set(x, y, 0.02);
      g.add(bale, twine);
    });
    return addProp(g, tx, ty, rotY, 0, { hx: 0.9, hz: 0.55, maxY: 1.4 });
  };

  const addWaterTrough = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const tubMat = new THREE.MeshStandardMaterial({ color: '#80502d', roughness: 0.86 });
    const waterMat = new THREE.MeshStandardMaterial({ color: '#65c8df', roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.88 });
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.48, 0.66), tubMat);
    tub.position.y = 0.3;
    const water = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.035, 0.48), waterMat);
    water.position.set(0, 0.55, 0);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.08, 0.74), lightWoodMat);
    rim.position.y = 0.53;
    g.add(tub, water, rim);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.72, hz: 0.42, maxY: 0.72 });
  };

  const addFeedStation = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const legs = [-0.52, 0.52].flatMap((x) => [-0.22, 0.22].map((z) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.09), darkWoodMat);
      leg.position.set(x, 0.31, z);
      return leg;
    }));
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.22, 0.62), lightWoodMat);
    box.position.y = 0.57;
    const grain = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.38), new THREE.MeshStandardMaterial({ color: '#d6b46a', roughness: 0.95 }));
    grain.position.set(0, 0.72, 0);
    g.add(...legs, box, grain);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.72, hz: 0.42, maxY: 0.9 });
  };

  const addFenceRun = (tx: number, ty: number, count = 4, alongX = true) => {
    const g = new THREE.Group();
    const postMat = darkWoodMat;
    const railMat = lightWoodMat;
    const span = (count - 1) * 0.92;
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), postMat);
      p.position.set(alongX ? -span / 2 + i * 0.92 : 0, 0.52, alongX ? 0 : -span / 2 + i * 0.92);
      g.add(p);
    }
    for (const y of [0.38, 0.82]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(alongX ? span + 0.16 : 0.12, 0.13, alongX ? 0.12 : span + 0.16), railMat);
      rail.position.y = y;
      g.add(rail);
    }
    return addProp(g, tx, ty, 0, 0, { hx: alongX ? span / 2 + 0.12 : 0.16, hz: alongX ? 0.16 : span / 2 + 0.12, maxY: 1.1 });
  };

  const addScarecrow = (tx: number, ty: number, rotY = 0) => {
    const g = new THREE.Group();
    const strawMat = new THREE.MeshStandardMaterial({ color: '#d5a34d', roughness: 0.95 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#6688a0', roughness: 0.86 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), strawMat);
    head.position.y = 1.72;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.72, 8), shirtMat);
    body.position.y = 1.05;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.2, 7), darkWoodMat);
    post.position.y = 1.05;
    const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.25, 7), lightWoodMat);
    arms.position.y = 1.42;
    arms.rotation.z = Math.PI / 2;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.3, 8), new THREE.MeshStandardMaterial({ color: '#9a6335', roughness: 0.9 }));
    hat.position.y = 2.0;
    g.add(post, body, arms, head, hat);
    return addProp(g, tx, ty, rotY, 0, { hx: 0.38, hz: 0.38, maxY: 2.2 });
  };

  // 4. Region-Specific Handcrafted 3D Objects & Landmarks!
  if (mapId === 'meadow') {
    addNoticeBoard(7.4, 4.3, 0.18);
    addCartWithCrates(6.4, 14.3, -0.45);
    addBarrelAndCrates(20.2, 4.4, 0.1);
    addBarrelAndCrates(24.2, 4.4, -0.35);
    addWoodpile(21.6, 14.8, 0.3);
    addBench(10.4, 14.0, Math.PI / 2);
    addLampPost(14.0, 10.4, 'wooden');
    addLampPost(16.3, 10.4, 'wooden');
    addLampPost(18.4, 6.4, 'iron');
    addLampPost(24.4, 6.4, 'iron');
    addFlowerPlanter(18.4, 11.6);
    // Cozy livestock corner and working-farm details along the eastern boundary.
    addFenceRun(22.0, 10.2, 5, true);
    addFenceRun(24.0, 12.0, 3, false);
    addHayBales(21.4, 13.2, -0.18);
    addWaterTrough(24.0, 14.6, Math.PI / 2);
    addFeedStation(19.2, 14.8, -0.12);
    addScarecrow(12.4, 3.2, 0.12);

    // Distant sunlit storybook valley diorama landmarks (strictly outside 28x18 playable farm!)
    const dioramaGroup = new THREE.Group();

    // 4a. Rolling sunlit distant mountain skyline along northern horizon
    const mountainMat = new THREE.MeshStandardMaterial({
      color: '#6b8fae',
      roughness: 0.92,
      flatShading: true,
    });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: '#eef6fc', roughness: 0.85, flatShading: true });
    [
      [-38, -36, 9.5, 16.5],
      [-22, -39, 11.5, 20.5],
      [-4, -37, 8.8, 15.0],
      [14, -40, 12.0, 21.5],
      [32, -37, 9.2, 16.0],
    ].forEach(([mx, mz, mr, mh], idx) => {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mountainMat);
      peak.position.set(mx, mh * 0.42, mz);
      peak.rotation.y = idx * 0.55;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.38, mh * 0.34, 6), snowCapMat);
      cap.position.set(mx, mh * 0.77, mz);
      cap.rotation.y = idx * 0.55;
      dioramaGroup.add(peak, cap);
    });

    // 4b. Cascading mountain cliff waterfall feeding north river source (x=15 -> wx=3.0)
    const wfX = toWorldX(15.0);
    const wfZ = -21.8;
    const cliffMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), color: '#78716c', roughness: 0.92, flatShading: true });
    [
      [wfX - 3.6, 3.2, wfZ - 0.8, 3.2, 1.4],
      [wfX + 3.6, 3.0, wfZ - 0.8, 3.1, 1.35],
      [wfX, 5.2, wfZ - 2.2, 4.2, 1.15],
    ].forEach(([rx, ry, rz, rr, sy], i) => {
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), cliffMat);
      boulder.scale.set(1.25, sy, 0.95);
      boulder.position.set(rx, ry, rz);
      boulder.rotation.set(0.2 * i, 0.7 * i, 0);
      dioramaGroup.add(boulder);
    });
    const wfCascade = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 5.4),
      new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        emissive: '#0284c7',
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      })
    );
    wfCascade.position.set(wfX, 2.55, wfZ + 0.4);
    wfCascade.rotation.x = -0.16;
    wfCascade.userData.isWaterfall = true;
    animatedMeshes.push(wfCascade);
    const wfSplash = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 2.1, 18),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    wfSplash.rotation.x = -Math.PI / 2;
    wfSplash.position.set(wfX, 0.08, wfZ + 1.9);
    wfSplash.userData.isSplash = true;
    animatedMeshes.push(wfSplash);
    dioramaGroup.add(wfCascade, wfSplash);

    // 4c. East-southeast coastal cove vista with turquoise ocean, sandy shore, lighthouse, palms & sailboat
    const coveWater = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 48),
      new THREE.MeshStandardMaterial({
        color: '#1ea7d6',
        roughness: 0.16,
        metalness: 0.18,
        transparent: true,
        opacity: 0.92,
      })
    );
    coveWater.rotation.x = -Math.PI / 2;
    coveWater.position.set(55, 0.14, 6);
    const sandyShore = new THREE.Mesh(
      new THREE.CircleGeometry(18, 20),
      new THREE.MeshStandardMaterial({ color: '#ead29c', roughness: 0.88 })
    );
    sandyShore.rotation.x = -Math.PI / 2;
    sandyShore.scale.set(0.75, 1.35, 1);
    sandyShore.position.set(35, 0.11, 8);
    const headlandCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), cliffMat);
    headlandCliff.scale.set(1.25, 0.85, 1.15);
    headlandCliff.position.set(43.5, 1.4, -7.5);
    const coveLighthouse = createRegionBuildingModel('lighthouse', tex);
    coveLighthouse.position.set(43.5, 3.3, -7.5);
    coveLighthouse.scale.setScalar(0.92);
    const coveSailboat = createBoatMesh(tex, true);
    coveSailboat.position.set(40.5, 0.2, 9.5);
    coveSailboat.rotation.y = -0.55;
    coveSailboat.scale.setScalar(1.25);
    coveSailboat.userData.isBobbing = true;
    coveSailboat.userData.bobSeed = 4.2;
    animatedMeshes.push(coveSailboat);
    const covePier = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 1.5), woodMat);
    covePier.position.set(35.5, 0.32, 9.5);
    const covePalm1 = createTreeModel('palm', room.season, tex);
    covePalm1.position.set(33.2, 0.16, 4.5);
    covePalm1.rotation.y = 0.7;
    const covePalm2 = createTreeModel('palm', room.season, tex);
    covePalm2.position.set(34.2, 0.16, 14.5);
    covePalm2.rotation.y = -0.9;
    dioramaGroup.add(coveWater, sandyShore, headlandCliff, coveLighthouse, coveSailboat, covePier, covePalm1, covePalm2);

    // 4d. Sparkling azure crystal outcrops on northern & southeastern scenic ridges
    const blueCrystalMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.2,
    });
    [
      [14.5, 0.35, -21.2, 1.25],
      [32.5, 0.4, 18.2, 1.1],
    ].forEach(([cx, cy, cz, sc]) => {
      const cluster = new THREE.Group();
      cluster.position.set(cx, cy, cz);
      cluster.scale.setScalar(sc);
      [
        [0, 0.75, 0, 0.28, 2.2, 0],
        [-0.3, 0.48, 0.2, 0.2, 1.8, 0.34],
        [0.32, 0.52, -0.18, 0.2, 1.85, -0.3],
      ].forEach(([sx, sy, sz, sr, sh, tilt], idx) => {
        const sp = new THREE.Mesh(new THREE.OctahedronGeometry(sr, 0), blueCrystalMat);
        sp.scale.set(0.8, sh, 0.8);
        sp.position.set(sx, sy, sz);
        sp.rotation.set(tilt * 0.5, idx * 0.8, tilt);
        cluster.add(sp);
      });
      cluster.userData.baseScale = sc;
      cluster.userData.isCrystalPulse = true;
      animatedMeshes.push(cluster);
      dioramaGroup.add(cluster);
    });

    dioramaGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    group.add(dioramaGroup);
  } else if (mapId === 'willowbrook') {
    // Lamps & Benches in Town Square (clear of y=9 / x=13 roads and flower beds)
    addLampPost(8.5, 6.5, 'iron');
    addLampPost(18.5, 6.5, 'iron');
    addLampPost(8.5, 11.5, 'iron');
    addLampPost(18.5, 11.5, 'iron');
    addLampPost(3.2, 8.2, 'wooden');
    addLampPost(3.2, 10.8, 'wooden');
    addBench(10.2, 7.1, 0.35);
    addBench(17.2, 7.1, -0.35);
    addBench(10.2, 11.2, Math.PI - 0.35);
    addBench(17.2, 11.2, Math.PI + 0.35);
    // Notice board + Shop crates + Blacksmith cart + Bistro patio + Market stalls + Planters
    addNoticeBoard(9.2, 7.8, 0.35);
    addBarrelAndCrates(7.2, 4.4, 0.15);
    addCartWithCrates(8.2, 5.1, 0.25);
    addBarrelAndCrates(11.9, 4.7, -0.2);
    addPatioTable(14.1, 4.6, '#dc2626', 0);
    addPatioTable(19.3, 4.6, '#f59e0b', 0.5);
    // Real CC0 market-stall GLBs are placed by Farm3DViewport at these anchors.
    addFlowerPlanter(12.2, 6.4);
    addFlowerPlanter(15.2, 6.4);
    addFlowerPlanter(12.2, 11.8);
    addFlowerPlanter(15.2, 11.8);
  } else if (mapId === 'whisperwood') {
    addHollowLog(8.5, 7.2, 0.35);
    addHollowLog(17.5, 7.2, -0.4);
    addWoodpile(10.2, 11.5, 0.2);
    addWoodpile(20.2, 14.2, -0.5);
    addCampfire(15.2, 11.2, false);
    addStoneLantern(11.8, 7.8);
    addStoneLantern(6.2, 5.8);
    addStoneLantern(3.2, 3.8);
    addStoneLantern(19.2, 7.8);
    addCrystalSpire(19.4, 6.8, '#f472b6', '#db2777', 0.65);
    addCrystalSpire(9.2, 14.2, '#fb923c', '#c2410c', 0.58);
  } else if (mapId === 'mountain_pass') {
    addCampfire(10.5, 11.5, true);
    addCartWithCrates(16.4, 11.3, -0.5);
    addBarrelAndCrates(11.8, 11.2, 0.2);
    addMineCart(14.8, 5.6, Math.PI / 2, '#fb923c');
    addMineCart(13.1, 6.9, Math.PI / 2, '#93c5fd');
    addLampPost(11.8, 8.2, 'wooden');
    addLampPost(16.2, 8.2, 'wooden');
    addLampPost(5.3, 4.2, 'wooden');
  } else if (mapId === 'crystal_cave') {
    addMineCart(6.5, 10.2, 0, '#fb923c');
    addMineCart(19.5, 7.8, 0, '#c084fc');
    addLampPost(11.5, 8.2, 'torch');
    addLampPost(16.5, 8.2, 'torch');
    addLampPost(11.5, 13.2, 'torch');
    addLampPost(22.5, 5.2, 'torch');
    addCrystalSpire(3.2, 6.8, '#c084fc', '#7e22ce', 1.15);
    addCrystalSpire(8.5, 4.2, '#c084fc', '#7e22ce', 0.95);
    addCrystalSpire(21.2, 7.2, '#a855f7', '#6b21a8', 1.1);
    addCrystalSpire(16.2, 13.5, '#c084fc', '#7e22ce', 0.9);
    addBarrelAndCrates(14.8, 14.2, 0.2);
    addBarrelAndCrates(22.8, 4.2, -0.4);
  } else if (mapId === 'azure_grotto') {
    addCrystalSpire(8.2, 4.2, '#38bdf8', '#0284c7', 1.2);
    addCrystalSpire(18.2, 4.2, '#22d3ee', '#0891b2', 1.15);
    addCrystalSpire(8.2, 12.2, '#38bdf8', '#0284c7', 1.05);
    addCrystalSpire(18.2, 11.8, '#22d3ee', '#0891b2', 1.0);
    addLampPost(9.2, 7.8, 'ice');
    addLampPost(17.2, 7.8, 'ice');
    addLampPost(13.5, 5.2, 'ice');
    addLampPost(13.5, 11.2, 'ice');
    addLampPost(4.5, 14.2, 'torch');
    addLampPost(22.8, 13.2, 'torch');
    addRowboat(11.2, 6.5, 0.45);
    addBarrelAndCrates(4.8, 13.2, 0.3);
  } else if (mapId === 'deep_cavern') {
    addCrystalSpire(4.2, 4.2, '#34d399', '#059669', 1.25);
    addCrystalSpire(8.5, 7.5, '#facc15', '#b45309', 1.1);
    addCrystalSpire(15.5, 4.5, '#34d399', '#059669', 1.2);
    addCrystalSpire(15.5, 12.5, '#67e8f9', '#0891b2', 1.15);
    addCrystalSpire(20.5, 12.5, '#34d399', '#059669', 1.1);
    addLampPost(20.2, 4.2, 'torch');
    addLampPost(23.5, 4.5, 'torch');
    addLampPost(11.5, 13.5, 'torch');
    addLampPost(15.2, 13.5, 'torch');
    addMineCart(6.5, 10.2, 0.15, '#facc15');
    addBarrelAndCrates(14.5, 14.6, -0.3);
  } else if (mapId === 'ice_cavern') {
    addCrystalSpire(6.5, 6.5, '#bae6fd', '#0284c7', 1.25);
    addCrystalSpire(15.5, 6.5, '#7dd3fc', '#0369a1', 1.15);
    addCrystalSpire(10.5, 14.2, '#bae6fd', '#0284c7', 1.1);
    addCrystalSpire(17.5, 12.5, '#e0f2fe', '#38bdf8', 1.2);
    addLampPost(11.5, 13.5, 'ice');
    addLampPost(15.2, 13.5, 'ice');
    addLampPost(5.5, 3.8, 'ice');
    addBarrelAndCrates(14.8, 14.5, 0.25);
  } else if (mapId === 'suncoast') {
    addBeachUmbrella(14.8, 5.8, '#ef4444', 0.2);
    addBeachUmbrella(15.6, 12.2, '#0ea5e9', -0.4);
    addBeachUmbrella(12.6, 14.2, '#f59e0b', 0.5);
    addBarrelAndCrates(18.2, 8.1, 0.1);
    addBarrelAndCrates(18.2, 11.2, -0.25);
    addBench(17.2, 8.2, Math.PI / 2);
    addCampfire(11.2, 11.2, false);
    addOceanBuoy(23.5, 5.2);
    addOceanBuoy(24.2, 13.8);
    addRowboat(22.8, 15.2, -0.35);
    addLampPost(17.2, 5.2, 'wooden');
  } else if (mapId === 'starlight_island') {
    addCampfire(10.5, 7.8, true);
    addBench(12.2, 7.8, -Math.PI / 2);
    addBeachUmbrella(15.8, 10.6, '#14b8a6', 0.35);
    addToriiOrArch(18.2, 12.2, '#b45309', 0.25);
    addStoneLantern(16.5, 4.8);
    addBarrelAndCrates(5.2, 8.2, 0.2);
    addOceanBuoy(2.2, 5.5);
    addOceanBuoy(24.8, 12.5);
  } else if (mapId === 'frostpeak') {
    addCampfire(11.5, 11.5, true);
    addSnowman(15.2, 11.8, -0.35);
    addWoodpile(9.8, 11.8, 0.4);
    addCrystalSpire(3.5, 5.2, '#bae6fd', '#0284c7', 1.0);
    addCrystalSpire(10.5, 4.8, '#e0f2fe', '#38bdf8', 0.9);
    addLampPost(17.8, 7.5, 'wooden');
    addLampPost(17.8, 4.5, 'wooden');
    addLampPost(4.5, 11.5, 'wooden');
  } else if (mapId === 'moonlake') {
    addToriiOrArch(13.5, 5.2, '#0284c7', 0);
    addStoneLantern(12.0, 5.2);
    addStoneLantern(15.0, 5.2);
    addStoneLantern(12.0, 12.2);
    addStoneLantern(15.0, 12.2);
    addRowboat(11.2, 7.2, 0.4);
    addCampfire(6.5, 7.5, false);
    addBench(20.5, 11.2, -Math.PI / 2);
  } else if (mapId === 'goldenfield') {
    addCartWithCrates(12.2, 4.8, 0.3);
    addBarrelAndCrates(14.8, 12.5, -0.2);
    addWoodpile(4.2, 7.5, 0.25);
    addCampfire(23.5, 10.8, false);
    addLampPost(8.5, 4.5, 'wooden');
    addLampPost(18.5, 13.5, 'wooden');
  } else if (mapId === 'sakura_ridge') {
    addToriiOrArch(13.5, 5.2, '#dc2626', 0);
    addToriiOrArch(13.5, 12.2, '#dc2626', 0);
    addPatioTable(11.2, 7.2, '#dc2626', 0.2);
    addBench(16.2, 10.2, -Math.PI / 2);
    addStoneLantern(9.5, 6.2);
    addStoneLantern(17.5, 6.2);
    addStoneLantern(9.5, 11.2);
    addStoneLantern(17.5, 11.2);
  } else if (mapId === 'lavender_vale') {
    addApiaryHives(9.2, 6.2, 0.25);
    addApiaryHives(16.2, 6.2, -0.2);
    addToriiOrArch(13.5, 5.5, '#7c3aed', 0);
    addBench(11.2, 11.5, 0);
    addRowboat(20.2, 12.5, 0.35);
    addStoneLantern(17.8, 12.8);
  }

  // 5. Cave crystals remain instanced. Outdoor ground cover is now made from
  // actual CC0 GLB plant assets placed by the active biome in Farm3DViewport.
  if (isCave) {
    const crystalGeo = new THREE.OctahedronGeometry(0.18, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: palette.grassTuft,
      emissive: palette.grassTuft,
      emissiveIntensity: 0.58,
      roughness: 0.25,
    });
    const crystalPoints: Array<{ x: number; z: number; scale: number; yaw: number }> = [];
    for (const tile of room.tiles) {
      if (tile.kind !== 'grass' || tile.rock || tile.ore || tile.gadget || tile.buildingId) continue;
      const hash = Math.abs((tile.x * 37 + tile.y * 91) % 11);
      if (hash !== 2 && hash !== 7) continue;
      crystalPoints.push({
        x: toWorldX(tile.x) + (((tile.x % 3) - 1) * 0.36),
        z: toWorldZ(tile.y) + (((tile.y % 3) - 1) * 0.36),
        scale: 0.72 + (hash % 3) * 0.2,
        yaw: ((tile.x * 3 + tile.y) % 6) * 0.8,
      });
    }
    if (crystalPoints.length > 0) {
      const crystals = new THREE.InstancedMesh(crystalGeo, crystalMat, crystalPoints.length);
      crystals.frustumCulled = true;
      crystals.castShadow = false;
      const dummy = new THREE.Object3D();
      crystalPoints.forEach((point, index) => {
        dummy.position.set(point.x, 0.18 * point.scale, point.z);
        dummy.rotation.set(0, point.yaw, 0);
        dummy.scale.set(point.scale, point.scale * 1.55, point.scale);
        dummy.updateMatrix();
        crystals.setMatrixAt(index, dummy.matrix);
      });
      crystals.instanceMatrix.needsUpdate = true;
      crystals.computeBoundingSphere();
      group.add(crystals);
    }
  }

  return { group, animatedMeshes, colliders };
}
