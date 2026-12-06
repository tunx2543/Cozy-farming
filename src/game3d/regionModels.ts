import * as THREE from 'three';
import type { ForageNode, InteriorKind } from '../game/types';
import type { RegionPortalDef } from '../game/worldMaps';
import { createInteriorSceneGroup, type InteriorInteractable } from './models';
import type { TextureLibrary } from './textures';

export interface RegionInteriorInteractable {
  id: InteriorInteractable['id'] | 'service_station';
  labelTh: string;
  position: THREE.Vector3;
}

function makePortalBoardTexture(label: string, bg = '#3b2415', border = '#e8bd72'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 22);
  ctx.fill();
  ctx.stroke();
  let fontSize = 48;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  do {
    ctx.font = `bold ${fontSize}px "Noto Sans Thai", sans-serif`;
    if (ctx.measureText(label).width <= canvas.width - 72) break;
    fontSize -= 2;
  } while (fontSize > 24);
  ctx.fillStyle = '#fff8e6';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addSignBoard(group: THREE.Group, label: string, y: number, tex: TextureLibrary, z = 0) {
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#6f431f'), roughness: 0.78 });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.62, 0.16), woodMat);
  signBoard.position.set(0, y, z);
  const faceMat = new THREE.MeshBasicMaterial({
    map: makePortalBoardTexture(label),
    toneMapped: false,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(2.88, 0.44), faceMat);
  front.position.set(0, y, z + 0.09);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.88, 0.44), faceMat);
  back.position.set(0, y, z - 0.09);
  back.rotation.y = Math.PI;
  group.add(signBoard, front, back);
}

/**
 * Multi-part stylized 3D models for Village, Farm, and Coast buildings.
 * Zero single-primitive placeholder boxes.
 */
export function createRegionBuildingModel(buildingId: string, tex: TextureLibrary): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), roughness: 0.88 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#5a3519'), roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#8a5429'), roughness: 0.75 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#fde68a',
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  if (buildingId === 'blacksmith') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 2.8, 4.4),
      new THREE.MeshStandardMaterial({ map: tex.getStone(), color: '#8f98a3', roughness: 0.88 })
    );
    body.position.y = 1.4;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.1, 2.1, 4),
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#374151'), roughness: 0.75 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.8;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.6, 1.15), stoneMat);
    chimney.position.set(-1.95, 2.3, -1.2);
    // Glowing forge hearth outside right
    const forgeBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.3), stoneMat);
    forgeBox.position.set(2.2, 0.55, 0.4);
    const embers = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#f97316', emissiveIntensity: 1.4 })
    );
    embers.position.set(2.2, 1.05, 0.4);
    // Anvil on stump outside front
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.58, 10), woodMat);
    stump.position.set(1.85, 0.29, 2.2);
    const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.8, roughness: 0.28 });
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.42), ironMat);
    anvilBase.position.set(1.85, 0.68, 2.2);
    const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 8), ironMat);
    anvilHorn.rotation.z = -Math.PI / 2;
    anvilHorn.position.set(2.22, 0.72, 2.2);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.9, 0.16), darkWoodMat);
    door.position.set(-0.4, 0.95, 2.22);
    group.add(body, roof, chimney, forgeBox, embers, stump, anvilBase, anvilHorn, door);
  } else if (buildingId === 'restaurant') {
    const plaster = new THREE.MeshStandardMaterial({ map: tex.getPlaster('#fff3d6'), roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.9, 4.6), plaster);
    body.position.y = 1.45;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.8, 2.1, 4),
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#b91c1c'), roughness: 0.72 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.9;
    // Striped bistro awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.18, 1.35),
      new THREE.MeshStandardMaterial({ map: tex.getStripedAwning('#dc2626', '#fff7ed'), roughness: 0.6 })
    );
    awning.position.set(0, 2.2, 2.85);
    awning.rotation.x = 0.28;
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(5.42, 0.22, 0.12),
      new THREE.MeshStandardMaterial({ map: tex.getStripedAwning('#dc2626', '#fff7ed'), roughness: 0.65 })
    );
    trim.position.set(0, 1.98, 3.48);
    // Warm bistro windows + door
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.95, 0.16), darkWoodMat);
    door.position.set(0, 0.975, 2.32);
    [-1.85, 1.85].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.16), glassMat);
      win.position.set(wx, 1.55, 2.32);
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), woodMat);
      table.position.set(wx, 0.68, 3.1);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.68, 8), darkWoodMat);
      leg.position.set(wx, 0.34, 3.1);
      group.add(win, table, leg);
    });
    group.add(body, roof, awning, trim, door);
  } else if (buildingId === 'inn') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 4.1, 4.8),
      new THREE.MeshStandardMaterial({ map: tex.getPlaster('#fde8c8'), roughness: 0.85 })
    );
    body.position.y = 2.05;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.22, 4.95), darkWoodMat);
    belt.position.y = 2.2;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.1, 2.3, 4),
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#1d4ed8'), roughness: 0.72 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.2;
    const porch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.2), woodMat);
    porch.position.set(0, 0.1, 2.8);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.0, 0.18), darkWoodMat);
    door.position.set(0, 1.0, 2.42);
    // Warm upper windows + lantern
    [-1.8, 0, 1.8].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.16), glassMat);
      win.position.set(wx, 3.15, 2.42);
      group.add(win);
    });
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 1.2 })
    );
    lantern.position.set(1.1, 2.1, 2.75);
    group.add(body, belt, roof, porch, door, lantern);
  } else if (buildingId === 'clinic') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 3.0, 4.4),
      new THREE.MeshStandardMaterial({ map: tex.getPlaster('#f0fdf4'), roughness: 0.78 })
    );
    body.position.y = 1.5;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.6, 2.1, 4),
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#0d9488'), roughness: 0.7 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.0;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.95, 0.16), woodMat);
    door.position.set(0, 0.98, 2.22);
    // Medical emblem cross
    const crossMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.12), crossMat);
    crossV.position.set(0, 2.55, 2.28);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.12), crossMat);
    crossH.position.set(0, 2.55, 2.28);
    [-1.9, 1.9].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.95, 0.16), glassMat);
      win.position.set(wx, 1.55, 2.22);
      group.add(win);
    });
    group.add(body, roof, door, crossV, crossH);
  } else if (buildingId === 'coop') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.1, 3.4),
      new THREE.MeshStandardMaterial({ map: tex.getPlaster('#fee2e2'), roughness: 0.85 })
    );
    body.position.y = 1.25;
    const stilts = [
      [-1.8, 0.22, -1.3],
      [1.8, 0.22, -1.3],
      [-1.8, 0.22, 1.3],
      [1.8, 0.22, 1.3],
    ];
    stilts.forEach(([sx, sy, sz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.28), darkWoodMat);
      leg.position.set(sx, sy, sz);
      group.add(leg);
    });
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 1.55, 4),
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#c2410c'), roughness: 0.76 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.05;
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.45), woodMat);
    ramp.position.set(0, 0.28, 2.15);
    ramp.rotation.x = 0.36;
    const archDoor = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.18), darkWoodMat);
    archDoor.position.set(0, 0.95, 1.72);
    const nestBox = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 1.8), woodMat);
    nestBox.position.set(2.45, 1.0, 0);
    group.add(body, roof, ramp, archDoor, nestBox);
  } else if (buildingId === 'storage_shed') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.5, 4.0), woodMat);
    body.position.y = 1.25;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.8, 1.75, 4),
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#65a30d'), roughness: 0.78 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.35;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.95, 0.18), darkWoodMat);
    door.position.set(0, 0.98, 2.02);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.85), woodMat);
    crate.position.set(-1.7, 0.38, 2.25);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.88, 10), darkWoodMat);
    barrel.position.set(1.65, 0.44, 2.25);
    group.add(body, roof, door, crate, barrel);
  } else if (buildingId === 'npc_house') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.75, 4.4),
      new THREE.MeshStandardMaterial({ map: tex.getPlaster('#fef3c7'), roughness: 0.84 })
    );
    body.position.y = 1.38;
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.42, 4.6), stoneMat);
    base.position.y = 0.21;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.4, 2.0, 4),
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#9333ea'), roughness: 0.72 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.72;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.85, 0.16), darkWoodMat);
    door.position.set(-0.6, 0.95, 2.22);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 0.16), glassMat);
    win.position.set(1.3, 1.45, 2.22);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.8, 0.75), stoneMat);
    chimney.position.set(1.85, 2.4, -1.2);
    group.add(base, body, roof, door, win, chimney);
  } else if (buildingId === 'lighthouse') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.0, 1.15, 14), stoneMat);
    base.position.y = 0.575;
    const creamMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.68 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.68 });
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.56, 2.2, 14), creamMat);
    tier1.position.y = 2.22;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.36, 1.8, 14), redMat);
    tier2.position.y = 4.22;
    const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.16, 1.8, 14), creamMat);
    tier3.position.y = 6.02;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.28, 0.24, 14), darkWoodMat);
    deck.position.y = 7.02;
    const railRing = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.045, 6, 16), darkWoodMat);
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = 7.46;
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 6), darkWoodMat);
      post.position.set(Math.cos(a) * 1.28, 7.26, Math.sin(a) * 1.28);
      group.add(post);
    }
    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.78, 1.0, 14),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 1.5, roughness: 0.15 })
    );
    lanternGlass.position.y = 7.62;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.96, 14), redMat);
    cap.position.y = 8.56;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.55, 6), darkWoodMat);
    spire.position.y = 9.25;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.48, 0.25), darkWoodMat);
    door.position.set(0, 0.78, 1.78);
    group.add(base, tier1, tier2, tier3, deck, railRing, lanternGlass, cap, spire, door);
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

/**
 * Multi-part 3D Portals & Entrances:
 * - mine_entrance: Cliff rock surround, timber arch canopy, hanging warm amber lanterns, wooden plank walkway
 * - ice_cave: Translucent glacier arch with glowing cyan interior
 * - boat_dock: Detailed wooden boat + sail + mooring dock
 * - ladder_up / ladder_down / mine_lift / cave_exit / road_gate / bridge_gate
 */
export function createRegionPortalModel(
  portal: RegionPortalDef,
  accentColor: string,
  tex: TextureLibrary
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#6f431f'), roughness: 0.78 });
  const plankMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#a36b38'), roughness: 0.8 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), color: '#6b7280', roughness: 0.92 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  if (portal.kind === 'mine_entrance') {
    const mossMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.34 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.75,
      roughness: 0.16,
      metalness: 0.2,
    });

    // Mossy cliff rock surround
    const rockSpecs: Array<[number, number, number, number, number]> = [
      [-1.85, 1.5, -0.5, 1.38, 1.42],
      [1.85, 1.45, -0.5, 1.34, 1.38],
      [0, 3.05, -0.9, 1.98, 1.18],
      [-1.2, 2.55, -0.7, 1.12, 1.12],
      [1.2, 2.5, -0.7, 1.12, 1.12],
      [-2.15, 0.45, 0.55, 0.68, 0.85],
      [2.15, 0.45, 0.5, 0.65, 0.85],
    ];
    rockSpecs.forEach(([rx, ry, rz, rad, sy], i) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), stoneMat);
      rock.position.set(rx, ry, rz);
      rock.scale.set(1.1, sy, 1.0);
      rock.rotation.set(i * 0.4, i * 0.9, 0.2);
      group.add(rock);
      if (i < 5) {
        const moss = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.52, 7, 6), mossMat);
        moss.scale.set(1.2, 0.35, 1.0);
        moss.position.set(rx, ry + rad * sy * 0.62, rz + 0.15);
        group.add(moss);
      }
    });

    // Recessed dark tunnel cavity
    const darkOpening = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.15, 0.9),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.98 })
    );
    darkOpening.position.set(0, 1.08, -0.45);

    // Stout timber arch posts + angled plank roof canopy
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.15, 0.28), woodMat);
    postL.position.set(-0.98, 1.08, 0.28);
    const postR = postL.clone();
    postR.position.x = 0.98;
    const header = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 0.34), woodMat);
    header.position.set(0, 2.12, 0.28);
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 1.15), plankMat);
    roofL.position.set(-0.62, 2.48, 0.15);
    roofL.rotation.z = 0.38;
    const roofR = roofL.clone();
    roofR.position.x = 0.62;
    roofR.rotation.z = -0.38;

    // Wooden sleepers + steel minecart rails emerging from tunnel
    for (let p = 0; p < 5; p++) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.18), woodMat);
      tie.position.set(0, 0.04, 0.22 + p * 0.44);
      group.add(tie);
    }
    [-0.42, 0.42].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.2), ironMat);
      rail.position.set(rx, 0.095, 1.08);
      group.add(rail);
    });

    // Flanking glowing blue crystal clusters
    [
      [-1.78, 0.68, 0.95, 0.22, -0.25],
      [-1.55, 0.5, 1.15, 0.16, 0.3],
      [1.76, 0.66, 0.92, 0.22, 0.25],
      [1.54, 0.48, 1.12, 0.15, -0.28],
    ].forEach(([cx, cy, cz, cr, tilt], idx) => {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(cr, 0), crystalMat);
      crystal.scale.set(0.75, 2.1, 0.75);
      crystal.position.set(cx, cy, cz);
      crystal.rotation.set(0.18, idx * 0.6, tilt);
      group.add(crystal);
    });

    // Hanging lantern pole on left + glowing lanterns
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.35, 7), woodMat);
    pole.position.set(-1.55, 1.15, 0.95);
    pole.rotation.z = 0.16;
    const lanternL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternGlowMat);
    lanternL.position.set(-1.72, 2.0, 1.02);
    const lanternTop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lanternGlowMat);
    lanternTop.position.set(0, 1.94, 0.35);
    lanternTop.name = `portal_${portal.targetMapId}`;

    group.add(darkOpening, postL, postR, header, roofL, roofR, pole, lanternL, lanternTop);
    addSignBoard(group, portal.labelTh, 3.65, tex, 0.3);
  } else if (portal.kind === 'ice_cave') {
    const iceMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#0284c7',
      emissiveIntensity: 0.38,
      roughness: 0.25,
      metalness: 0.1,
    });
    const archPositions: Array<[number, number, number, number]> = [
      [-1.35, 1.35, 0, 1.05],
      [1.35, 1.35, 0, 1.05],
      [-0.7, 2.45, 0, 0.9],
      [0.7, 2.45, 0, 0.9],
      [0, 2.9, 0, 0.95],
    ];
    archPositions.forEach(([ax, ay, az, r], idx) => {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), iceMat);
      shard.scale.set(0.95, 1.35, 0.9);
      shard.position.set(ax, ay, az);
      shard.rotation.y = idx * 0.7;
      group.add(shard);
    });
    const voidBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 2.0, 0.7),
      new THREE.MeshStandardMaterial({ color: '#0c4a6e', emissive: '#0369a1', emissiveIntensity: 0.45 })
    );
    voidBox.position.set(0, 1.0, -0.3);
    voidBox.name = `portal_${portal.targetMapId}`;
    group.add(voidBox);
    addSignBoard(group, portal.labelTh, 3.55, tex, 0.35);
  } else if (portal.kind === 'boat_dock') {
    const boat = createBoatMesh(tex, true);
    boat.position.set(0, 0.12, 0);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.85, 8), woodMat);
    bollard.position.set(-1.15, 0.4, 0.72);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), lanternGlowMat);
    beacon.position.set(-1.15, 0.92, 0.72);
    beacon.name = `portal_${portal.targetMapId}`;
    group.add(boat, bollard, beacon);
    addSignBoard(group, portal.labelTh, 2.85, tex, 0);
  } else if (portal.kind === 'ladder_down' || portal.kind === 'ladder_up') {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 1.75), woodMat);
    rim.position.y = 0.1;
    const pitMat = new THREE.MeshStandardMaterial({
      color: portal.kind === 'ladder_down' ? '#0f172a' : '#fef08a',
      emissive: portal.kind === 'ladder_down' ? '#1e1b4b' : '#f59e0b',
      emissiveIntensity: portal.kind === 'ladder_down' ? 0.3 : 0.75,
    });
    const pit = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 1.25), pitMat);
    pit.position.y = 0.18;
    const railL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), plankMat);
    railL.position.set(-0.36, 1.05, -0.15);
    railL.rotation.x = 0.25;
    const railR = railL.clone();
    railR.position.x = 0.36;
    for (let r = 0; r < 5; r++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), plankMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 0.32 + r * 0.36, -0.32 + r * 0.09);
      group.add(rung);
    }
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.9 })
    );
    crystal.position.set(0.85, 1.2, 0.4);
    crystal.name = `portal_${portal.targetMapId}`;
    group.add(rim, pit, railL, railR, crystal);
    addSignBoard(group, portal.labelTh, 2.65, tex, 0);
  } else if (portal.kind === 'mine_lift') {
    const ironMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.75, roughness: 0.32 });
    const platform = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 2.1), woodMat);
    platform.position.y = 0.12;
    [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.7, 0.14), ironMat);
      post.position.set(px, 1.45, pz);
      group.add(post);
    });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 2.1), ironMat);
    topBar.position.y = 2.8;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#34d399', emissive: '#10b981', emissiveIntensity: 1.2 })
    );
    beacon.position.set(0, 2.45, 0);
    beacon.name = `portal_${portal.targetMapId}`;
    group.add(platform, topBar, beacon);
    addSignBoard(group, portal.labelTh, 3.4, tex, 0);
  } else {
    // road_gate, bridge_gate, cave_exit
    const crystalMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.78,
      roughness: 0.22,
    });
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.2, 8), woodMat);
    postL.position.set(-1.15, 1.6, 0);
    const postR = postL.clone();
    postR.position.x = 1.15;
    const plinthL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), stoneMat);
    plinthL.position.set(-1.15, 0.225, 0);
    const plinthR = plinthL.clone();
    plinthR.position.x = 1.15;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.3, 0.34), woodMat);
    beam.position.set(0, 2.65, 0);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
    lantern.position.set(0, 2.18, 0);
    lantern.name = `portal_${portal.targetMapId}`;
    group.add(plinthL, plinthR, postL, postR, beam, lantern);
    addSignBoard(group, portal.labelTh, 3.32, tex, 0);
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export function createBoatMesh(tex: TextureLibrary, withSails = true): THREE.Group {
  const boat = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#8f4a21'), roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#d49b63'), roughness: 0.72 });
  const floorMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#5c3419'), roughness: 0.8 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.78, side: THREE.DoubleSide });

  // Pointed curved boat hull silhouette extruded vertically
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.18, -0.44);
  hullShape.quadraticCurveTo(-0.2, -0.78, 1.38, 0);
  hullShape.quadraticCurveTo(-0.2, 0.78, -1.18, 0.44);
  hullShape.quadraticCurveTo(-1.32, 0, -1.18, -0.44);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.translate(0, 0.24, 0);
  const hull = new THREE.Mesh(hullGeo, hullMat);

  // Recessed dark plank interior + raised gunwale trim
  const innerDeck = new THREE.Mesh(hullGeo.clone(), floorMat);
  innerDeck.scale.set(0.84, 0.4, 0.76);
  innerDeck.position.set(0.02, 0.16, 0);

  const rimGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.03,
  });
  rimGeo.rotateX(Math.PI / 2);
  rimGeo.translate(0, 0.31, 0);
  const rim = new THREE.Mesh(rimGeo, trimMat);
  rim.scale.set(1.03, 1.0, 1.03);

  // Two cross-thwart wooden benches
  [-0.55, 0.28].forEach((bx, idx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, idx === 0 ? 0.92 : 0.88), trimMat);
    bench.position.set(bx, 0.34, 0);
    boat.add(bench);
  });

  if (withSails) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 2.55, 8), trimMat);
    mast.position.set(0.12, 1.48, 0);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.32, 6), trimMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.set(-0.48, 0.85, 0.02);

    const mainSailShape = new THREE.Shape();
    mainSailShape.moveTo(0, 0);
    mainSailShape.lineTo(-1.18, 0.05);
    mainSailShape.quadraticCurveTo(-0.42, 1.15, 0, 1.85);
    mainSailShape.closePath();
    const mainSail = new THREE.Mesh(new THREE.ShapeGeometry(mainSailShape), sailMat);
    mainSail.position.set(0.08, 0.88, 0.02);
    mainSail.rotation.y = 0.14;

    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(1.05, -0.32);
    jibShape.quadraticCurveTo(0.42, 0.72, 0, 1.55);
    jibShape.closePath();
    const jibSail = new THREE.Mesh(new THREE.ShapeGeometry(jibShape), sailMat);
    jibSail.position.set(0.16, 0.78, -0.02);
    jibSail.rotation.y = -0.14;

    boat.add(mast, boom, mainSail, jibSail);
  } else {
    // Twin resting wooden oars on rowboat
    [-0.45, 0.45].forEach((oz, idx) => {
      const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.35, 6), trimMat);
      oar.rotation.z = Math.PI / 2;
      oar.rotation.y = idx === 0 ? 0.12 : -0.12;
      oar.position.set(-0.1, 0.36, oz);
      boat.add(oar);
    });
  }

  boat.add(hull, innerDeck, rim);
  boat.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return boat;
}

/**
 * Stylized multi-part 3D forageable nodes & secret treasure chests.
 */
export function createForageNodeModel(node: ForageNode, tex: TextureLibrary): THREE.Group {
  const group = new THREE.Group();

  if (node.kind === 'mushroom') {
    const stalkMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.8 });
    const capMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.55 });
    const spotMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
    const offsets: Array<[number, number, number]> = [
      [0, 0, 1.0],
      [-0.25, 0.15, 0.72],
      [0.24, -0.1, 0.64],
    ];
    offsets.forEach(([ox, oz, s]) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 0.3 * s, 8), stalkMat);
      stalk.position.set(ox, 0.15 * s, oz);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.22 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
        capMat
      );
      cap.position.set(ox, 0.28 * s, oz);
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.045 * s, 6, 6), spotMat);
      spot.position.set(ox + 0.08 * s, 0.42 * s, oz + 0.06 * s);
      group.add(stalk, cap, spot);
    });
  } else if (node.kind === 'herb' || node.kind === 'winter_herb') {
    const isWinter = node.kind === 'winter_herb';
    const leafMat = new THREE.MeshStandardMaterial({
      color: isWinter ? '#7dd3fc' : '#16a34a',
      emissive: isWinter ? '#0284c7' : '#000000',
      emissiveIntensity: isWinter ? 0.35 : 0,
      roughness: 0.65,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), leafMat);
      leaf.position.set(Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.14);
      leaf.rotation.z = -Math.cos(a) * 0.65;
      leaf.rotation.x = Math.sin(a) * 0.65;
      group.add(leaf);
    }
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({
        color: isWinter ? '#e0f2fe' : '#fde047',
        emissive: isWinter ? '#38bdf8' : '#ca8a04',
        emissiveIntensity: 0.5,
      })
    );
    core.position.y = 0.28;
    group.add(core);
  } else if (node.kind === 'flower') {
    const stemMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.78 });
    const petalColors = ['#f472b6', '#c084fc', '#fbbf24'];
    for (let f = 0; f < 3; f++) {
      const fx = (f - 1) * 0.22;
      const fz = (f % 2 === 0 ? 1 : -1) * 0.12;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.38, 6), stemMat);
      stem.position.set(fx, 0.19, fz);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshStandardMaterial({ color: petalColors[f], roughness: 0.45 })
      );
      bloom.scale.set(1.2, 0.6, 1.2);
      bloom.position.set(fx, 0.4, fz);
      group.add(stem, bloom);
    }
  } else if (node.kind === 'berry') {
    const bushMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), bushMat);
    bush.scale.set(1.15, 0.85, 1.1);
    bush.position.y = 0.3;
    group.add(bush);
    const berryMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.35 });
    [[-0.18, 0.42, 0.22], [0.16, 0.48, 0.18], [0, 0.56, -0.1], [-0.14, 0.32, -0.22], [0.22, 0.34, -0.14]].forEach(
      ([bx, by, bz]) => {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 7), berryMat);
        berry.position.set(bx, by, bz);
        group.add(berry);
      }
    );
  } else if (node.kind === 'wood' || node.kind === 'driftwood') {
    const logMat = new THREE.MeshStandardMaterial({
      map: tex.getWood(node.kind === 'driftwood' ? '#cbd5e1' : '#78350f'),
      roughness: 0.86,
    });
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.92, 8), logMat);
    log1.rotation.z = Math.PI / 2;
    log1.rotation.y = 0.25;
    log1.position.set(0, 0.15, 0.08);
    const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.84, 8), logMat);
    log2.rotation.z = Math.PI / 2;
    log2.rotation.y = -0.35;
    log2.position.set(0.05, 0.32, -0.06);
    group.add(log1, log2);
  } else if (node.kind === 'seashell') {
    const shellMat = new THREE.MeshStandardMaterial({
      color: node.rare ? '#f9a8d4' : '#fde68a',
      emissive: node.rare ? '#db2777' : '#000000',
      emissiveIntensity: node.rare ? 0.25 : 0,
      roughness: 0.35,
    });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 9), shellMat);
    body.rotation.x = Math.PI * 0.42;
    body.position.y = 0.16;
    const spiral = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), shellMat);
    spiral.position.set(0, 0.14, -0.1);
    group.add(body, spiral);
  } else if (node.kind === 'treasure_chest') {
    const chestWood = new THREE.MeshStandardMaterial({ map: tex.getWood('#7c2d12'), roughness: 0.68 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#b45309',
      emissiveIntensity: 0.38,
      metalness: 0.78,
      roughness: 0.24,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.54, 0.66), chestWood);
    box.position.y = 0.27;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.95, 10, 1, false, 0, Math.PI), chestWood);
    lid.rotation.z = Math.PI / 2;
    lid.rotation.y = Math.PI / 2;
    lid.position.y = 0.54;
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.72), goldMat);
    strapL.position.set(-0.3, 0.4, 0);
    const strapR = strapL.clone();
    strapR.position.x = 0.3;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.1), goldMat);
    clasp.position.set(0, 0.5, 0.35);
    const gemBeacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: '#67e8f9', emissive: '#06b6d4', emissiveIntensity: 1.0 })
    );
    gemBeacon.position.set(0, 1.08, 0);
    group.add(box, lid, strapL, strapR, clasp, gemBeacon);
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export function createExpandSignModel(tex: TextureLibrary): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#854d0e'), roughness: 0.78 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.15, 8), woodMat);
  post.position.y = 0.58;
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 0.12), woodMat);
  board.position.set(0, 1.02, 0);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.42),
    new THREE.MeshBasicMaterial({ map: makePortalBoardTexture('ขยายไร่ (350G)', '#422006', '#fde047'), toneMapped: false })
  );
  face.position.set(0, 1.02, 0.065);
  group.add(post, board, face);
  return group;
}

export function createThemedInteriorSceneGroup(
  kind: InteriorKind,
  tex: TextureLibrary,
  isSoftwareGl = false
): {
  group: THREE.Group;
  interactables: RegionInteriorInteractable[];
  fireLight?: THREE.PointLight;
} {
  if (kind === 'farmhouse') {
    const base = createInteriorSceneGroup(tex, isSoftwareGl);
    return {
      group: base.group,
      interactables: base.interactables,
      fireLight: base.fireLight,
    };
  }

  const group = new THREE.Group();
  const floorColor =
    kind === 'blacksmith'
      ? '#64748b'
      : kind === 'clinic'
        ? '#e2e8f0'
        : kind === 'storage_shed'
          ? '#854d0e'
          : '#a36b3d';
  const wallColor =
    kind === 'clinic'
      ? '#ecfdf5'
      : kind === 'restaurant'
        ? '#fff7ed'
        : kind === 'blacksmith'
          ? '#cbd5e1'
          : '#f7eed7';

  const floorMat = new THREE.MeshStandardMaterial({
    map: kind === 'blacksmith' || kind === 'clinic' ? tex.getStone() : tex.getWood(floorColor),
    color: floorColor,
    roughness: 0.78,
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.getPlaster(wallColor), roughness: 0.85 });
  const beamMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#5c361a'), roughness: 0.78 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 10), floorMat);
  floor.position.y = -0.1;
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(12.4, 4.2, 0.3), wallMat);
  wallBack.position.set(0, 2.1, -5.0);
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 10.2), wallMat);
  wallLeft.position.set(-6.0, 2.1, 0);
  const wallRight = wallLeft.clone();
  wallRight.position.x = 6.0;
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.2, 0.3), wallMat);
  frontL.position.set(-3.7, 2.1, 5.0);
  const frontR = frontL.clone();
  frontR.position.x = 3.7;
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.22, 10.4), beamMat);
  ceiling.position.set(0, 4.26, 0);
  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.7, 0.22), beamMat);
  exitDoor.position.set(0, 1.35, 4.92);
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.04, 1.1),
    new THREE.MeshStandardMaterial({ map: tex.getRug(), roughness: 0.9 })
  );
  welcomeMat.position.set(0, 0.02, 4.0);
  group.add(floor, wallBack, wallLeft, wallRight, frontL, frontR, ceiling, exitDoor, welcomeMat);

  // Main Service Counter / Station at back center
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 1.2), beamMat);
  counter.position.set(0, 0.5, -2.5);
  group.add(counter);

  let serviceLabel = 'พูดคุยใช้บริการ';
  if (kind === 'blacksmith') {
    serviceLabel = 'เปิดโรงตีเหล็ก (อัปเกรดอุปกรณ์ & ขายแร่)';
    const anvil = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.65, 0.65),
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.8, roughness: 0.25 })
    );
    anvil.position.set(-2.5, 0.35, -3.2);
    const forge = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#f97316', emissiveIntensity: 1.4 })
    );
    forge.position.set(2.8, 0.9, -4.1);
    group.add(anvil, forge);
  } else if (kind === 'restaurant') {
    serviceLabel = 'สั่งอาหารและปรุงเมนูอร่อย';
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.3, 0.36, 10),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.4, roughness: 0.35 })
    );
    pot.position.set(0.8, 1.18, -2.5);
    group.add(pot);
  } else if (kind === 'inn') {
    serviceLabel = 'เข้าพักฟื้นพลัง & พักผ่อนข้ามวัน';
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.55, 2.6),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.85 })
    );
    bed.position.set(-3.8, 0.28, -3.0);
    group.add(bed);
  } else if (kind === 'clinic') {
    serviceLabel = 'ตรวจสุขภาพ & เติมพลัง 100%';
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.7, 0.2),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 })
    );
    cross.position.set(0, 2.5, -4.8);
    group.add(cross);
  } else if (kind === 'shop') {
    serviceLabel = 'เปิดร้านค้าทั่วไปลุงสมชาย';
  } else if (kind === 'storage_shed') {
    serviceLabel = 'เปิดคลังเก็บของฟาร์ม';
    [-1.8, 1.8].forEach((cx) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.0), beamMat);
      crate.position.set(cx, 0.5, -3.2);
      group.add(crate);
    });
  } else {
    serviceLabel = 'ชมบ้านชาวบ้าน & พักผ่อน';
  }

  let fireLight: THREE.PointLight | undefined;
  if (!isSoftwareGl) {
    fireLight = new THREE.PointLight(kind === 'clinic' ? '#e0f2fe' : '#fde68a', 2.0, 14, 1.4);
    fireLight.position.set(0, 2.6, -1.8);
    group.add(fireLight);
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const interactables: RegionInteriorInteractable[] = [
    { id: 'service_station', labelTh: serviceLabel, position: new THREE.Vector3(0, 0, -1.7) },
    { id: 'exit_door', labelTh: 'เดินออกนอกอาคาร', position: new THREE.Vector3(0, 0, 4.4) },
  ];

  return { group, interactables, fireLight };
}
