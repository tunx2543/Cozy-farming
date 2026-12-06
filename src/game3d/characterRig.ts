import * as THREE from 'three';
import type { AccessoryStyle, AuraStyle, EyewearStyle, HatStyle, OutfitStyle } from '../game/types';
import {
  buildAccessoryFashionMeshes,
  buildAuraFashionMesh,
  buildEyewearFashionMesh,
  buildHatFashionMesh,
  disposeFashionGroup,
} from './fashionMesh';

export type HumanoidAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'turn'
  | 'turn_left'
  | 'turn_right'
  | 'jump'
  | 'watering'
  | 'hoeing'
  | 'planting'
  | 'harvesting'
  | 'fishing'
  | 'petting'
  | 'interacting'
  | 'work'
  | 'wave';

export interface CharacterAppearance {
  shirtColor: string;
  hatStyle: HatStyle;
  outfitStyle: OutfitStyle;
  accessory: AccessoryStyle;
  eyewear?: EyewearStyle;
  aura?: AuraStyle;
  hairColor?: string;
  skinColor?: string;
  pantsColor?: string;
  isFemale?: boolean;
  apronColor?: string;
}

export interface HumanoidRig {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<HumanoidAnimState, THREE.AnimationAction>;
  currentState: HumanoidAnimState;
  setAppearance: (appearance: CharacterAppearance) => void;
  setHeldTool: (toolId: string) => void;
  playAnimation: (state: HumanoidAnimState, fadeDuration?: number) => void;
  update: (delta: number) => void;
  dispose?: () => void;
}

function createSkinMaterial(color: string) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.65,
    metalness: 0.02,
  });
}

function buildSkinnedTorsoGeometry(width: number, height: number, depth: number, centerY: number): THREE.BufferGeometry {
  // Rounded ellipsoid body: smooth silhouette instead of a box-shaped torso.
  const geo = new THREE.SphereGeometry(1, 20, 16);
  const pos = geo.attributes.position;
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < pos.count; i++) {
    const unitY = pos.getY(i);
    const normY = (unitY + 1) * 0.5; // 0 bottom .. 1 top
    // Rounded chest, gently tapered waist and fuller lower torso.
    const waistFactor = 1 - Math.sin(normY * Math.PI) * 0.075;
    pos.setX(i, pos.getX(i) * (width * 0.5) * waistFactor);
    pos.setZ(i, pos.getZ(i) * (depth * 0.5) * waistFactor);
    pos.setY(i, unitY * (height * 0.5) + centerY);

    // Bone 0 = Hips, Bone 1 = Spine, Bone 2 = Chest
    if (normY < 0.35) {
      skinIndices.push(0, 1, 0, 0);
      skinWeights.push(0.75, 0.25, 0, 0);
    } else if (normY < 0.72) {
      skinIndices.push(1, 2, 0, 0);
      skinWeights.push(0.65, 0.35, 0, 0);
    } else {
      skinIndices.push(2, 1, 0, 0);
      skinWeights.push(0.85, 0.15, 0, 0);
    }
  }

  geo.computeVertexNormals();
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  return geo;
}

export function buildHeldToolMesh(toolId: string): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a552b', roughness: 0.72, metalness: 0.05 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.82 });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.32, metalness: 0.68 });

  if (toolId === 'hoe') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.82, 8), woodMat);
    handle.rotation.x = Math.PI * 0.38;
    handle.position.set(0, -0.05, 0.25);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.07, 8), metalMat);
    collar.position.set(0, -0.26, 0.53);
    collar.rotation.x = Math.PI * 0.38;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.07, 0);
    bladeShape.lineTo(0.07, 0);
    bladeShape.lineTo(0.05, -0.2);
    bladeShape.lineTo(-0.05, -0.2);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005 });
    const blade = new THREE.Mesh(bladeGeo, metalMat);
    blade.position.set(0, -0.26, 0.56);
    blade.rotation.x = -0.2;
    group.add(handle, collar, blade);
  } else if (toolId === 'pickaxe') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.86, 8), woodMat);
    handle.rotation.x = Math.PI * 0.38;
    handle.position.set(0, -0.04, 0.27);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.11), metalMat);
    collar.position.set(0, -0.26, 0.55);
    const pickLeft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), metalMat);
    pickLeft.rotation.z = Math.PI / 2;
    pickLeft.rotation.y = 0.15;
    pickLeft.position.set(-0.16, -0.27, 0.55);
    const pickRight = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), metalMat);
    pickRight.rotation.z = -Math.PI / 2;
    pickRight.rotation.y = -0.15;
    pickRight.position.set(0.16, -0.27, 0.55);
    group.add(handle, collar, pickLeft, pickRight);
  } else if (toolId === 'watering_can') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 12), copperMat);
    body.position.set(0, -0.1, 0.14);
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.12, 0.24),
      new THREE.Vector3(0, -0.04, 0.38),
      new THREE.Vector3(0, 0.04, 0.45),
    ]);
    const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 10, 0.024, 8, false), copperMat);
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.025, 0.04, 10), metalMat);
    rose.position.set(0, 0.05, 0.46);
    rose.rotation.x = Math.PI * 0.35;
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.12),
      new THREE.Vector3(0, 0.12, 0.03),
      new THREE.Vector3(0, -0.08, 0.02),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 10, 0.018, 6, false), copperMat);
    group.add(body, spout, rose, handle);
  } else if (toolId === 'fishing_rod') {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.026, 1.35, 8), woodMat);
    rod.rotation.x = Math.PI * 0.35;
    rod.position.set(0, 0.18, 0.48);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), metalMat);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(0, -0.04, 0.16);
    const tipLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.55, 4),
      new THREE.MeshBasicMaterial({ color: '#e2e8f0' })
    );
    tipLine.position.set(0, 0.2, 1.02);
    group.add(rod, reel, tipLine);
  } else if (toolId === 'hand') {
    const basketMat = new THREE.MeshStandardMaterial({ color: '#c88a4b', roughness: 0.8 });
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.11, 0.01),
      new THREE.Vector2(0.15, 0.14),
      new THREE.Vector2(0.13, 0.15),
      new THREE.Vector2(0.09, 0.03),
      new THREE.Vector2(0.01, 0.03),
    ];
    const basket = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), basketMat);
    basket.position.set(0, -0.18, 0.1);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 6, 14, Math.PI), woodMat);
    arch.position.set(0, -0.04, 0.1);
    group.add(basket, arch);
  } else if (toolId.startsWith('seed_')) {
    const pouchMat = new THREE.MeshStandardMaterial({ color: '#d8b47c', roughness: 0.85 });
    const labelMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.6 });
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.06), pouchMat);
    pouch.position.set(0, -0.06, 0.12);
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.068), labelMat);
    label.position.set(0, -0.06, 0.12);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 10), woodMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, 0.03, 0.12);
    group.add(pouch, label, tie);
  }
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
    }
  });
  return group;
}

function makeClip(
  name: string,
  duration: number,
  tracks: Array<{ node: string; prop: 'rotation' | 'position'; times: number[]; values: number[] }>
): THREE.AnimationClip {
  const kfTracks = tracks.map((t) => {
    if (t.prop === 'rotation') {
      const quats: number[] = [];
      const euler = new THREE.Euler();
      const quat = new THREE.Quaternion();
      for (let i = 0; i < t.values.length; i += 3) {
        euler.set(t.values[i], t.values[i + 1], t.values[i + 2]);
        quat.setFromEuler(euler);
        quats.push(quat.x, quat.y, quat.z, quat.w);
      }
      return new THREE.QuaternionKeyframeTrack(`${t.node}.quaternion`, t.times, quats);
    }
    return new THREE.VectorKeyframeTrack(`${t.node}.position`, t.times, t.values);
  });
  return new THREE.AnimationClip(name, duration, kfTracks);
}

export function createHumanoidRig(initialAppearance: CharacterAppearance): HumanoidRig {
  const root = new THREE.Group();

  // Bone hierarchy (real skeletal rig, hips at y=0.56 so boot soles touch y=0.00)
  const hipsBaseY = 0.56;
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  hips.position.set(0, hipsBaseY, 0);

  const spine = new THREE.Bone();
  spine.name = 'Spine';
  spine.position.set(0, 0.16, 0);

  const chest = new THREE.Bone();
  chest.name = 'Chest';
  chest.position.set(0, 0.22, 0);

  const headBone = new THREE.Bone();
  headBone.name = 'Head';
  headBone.position.set(0, 0.24, 0);

  const leftArm = new THREE.Bone();
  leftArm.name = 'LeftArm';
  leftArm.position.set(-0.26, 0.14, 0);

  const rightArm = new THREE.Bone();
  rightArm.name = 'RightArm';
  rightArm.position.set(0.26, 0.14, 0);

  const leftLeg = new THREE.Bone();
  leftLeg.name = 'LeftLeg';
  leftLeg.position.set(-0.12, -0.04, 0);

  const rightLeg = new THREE.Bone();
  rightLeg.name = 'RightLeg';
  rightLeg.position.set(0.12, -0.04, 0);

  hips.add(spine, leftLeg, rightLeg);
  spine.add(chest);
  chest.add(headBone, leftArm, rightArm);
  root.add(hips);

  // Materials
  const shirtMat = new THREE.MeshStandardMaterial({
    color: initialAppearance.shirtColor,
    roughness: 0.72,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: initialAppearance.pantsColor || '#2f4b7c',
    roughness: 0.78,
    metalness: 0.02,
  });
  const skinMat = createSkinMaterial(initialAppearance.skinColor || '#f5cba7');
  const hairMat = new THREE.MeshStandardMaterial({
    color: initialAppearance.hairColor || '#4a2c16',
    roughness: 0.65,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#5c3419', roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1f1610', roughness: 0.25 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: '#f28b82', roughness: 0.8 });

  // Skinned Torso (uses Hips/Spine/Chest bones in root space with proper bind-pose matrices)
  const torsoGeo = buildSkinnedTorsoGeometry(0.42, 0.52, 0.26, 0.8);
  const torsoMesh = new THREE.SkinnedMesh(torsoGeo, shirtMat);
  torsoMesh.position.set(0, 0, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoMesh.frustumCulled = false;
  root.add(torsoMesh);
  root.updateMatrixWorld(true);

  const skeleton = new THREE.Skeleton([
    hips,
    spine,
    chest,
    headBone,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  ]);
  skeleton.calculateInverses();
  torsoMesh.bind(skeleton, new THREE.Matrix4());

  // Outfit layers attached to Spine/Chest bones
  // Soft neck and pelvis volumes overlap the torso to hide the "stacked parts" look.
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.10, 5, 14), skinMat);
  neck.position.set(0, 0.015, 0.005);
  headBone.add(neck);
  neck.castShadow = true;
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), pantsMat);
  pelvis.scale.set(0.205, 0.145, 0.145);
  pelvis.position.set(0, -0.045, 0);
  hips.add(pelvis);
  pelvis.castShadow = true;

  const accentClothMat = new THREE.MeshStandardMaterial({
    color: initialAppearance.shirtColor || '#d97706',
    roughness: 0.65,
    metalness: 0.04,
  });
  const creamClothMat = new THREE.MeshStandardMaterial({
    color: initialAppearance.apronColor || '#f5ecd9',
    roughness: 0.75,
  });
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#784824', roughness: 0.72 });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    roughness: 0.26,
    metalness: 0.76,
  });
  const darkFabricMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 });
  const sakuraPinkMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.52 });
  const sakuraSoftMat = new THREE.MeshStandardMaterial({ color: '#fbcfe8', roughness: 0.58 });

  // Chest-mounted 3D Clothing Layer
  const outfitChestGroup = new THREE.Group();
  outfitChestGroup.name = 'OutfitChestGroup';
  chest.add(outfitChestGroup);

  // Hips-mounted 3D Clothing Layer (moves naturally with lower body)
  const outfitHipsGroup = new THREE.Group();
  outfitHipsGroup.name = 'OutfitHipsGroup';
  hips.add(outfitHipsGroup);

  // 1. Overalls (ชุดเอี๊ยมฟาร์ม)
  const overallsChest = new THREE.Group();
  const overallsBib = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), pantsMat);
  overallsBib.scale.set(0.175, 0.145, 0.148);
  overallsBib.position.set(0, -0.16, 0.032);
  const overallsPocket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.03), pantsMat);
  overallsPocket.position.set(0, -0.13, 0.145);
  const strapL = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.2, 4, 8), pantsMat);
  strapL.position.set(-0.11, 0.02, 0.035);
  strapL.rotation.z = -0.08;
  const strapR = strapL.clone();
  strapR.position.x = 0.11;
  strapR.rotation.z = 0.08;
  [-0.105, 0.105].forEach((bx) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 8), goldTrimMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, -0.06, 0.142);
    overallsChest.add(btn);
  });
  overallsChest.add(overallsBib, overallsPocket, strapL, strapR);

  const overallsHips = new THREE.Group();
  const overallsBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.215, 0.048, 16), leatherMat);
  overallsBelt.scale.set(1, 1, 0.72);
  overallsBelt.position.set(0, 0.025, 0);
  const overallsBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.024), goldTrimMat);
  overallsBuckle.position.set(0, 0.025, 0.155);
  overallsHips.add(overallsBelt, overallsBuckle);

  // 2. Tunic (ชุดลินินยาว)
  const tunicChest = new THREE.Group();
  const tunicCollar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.026, 8, 16), creamClothMat);
  tunicCollar.rotation.x = Math.PI / 2;
  tunicCollar.position.set(0, 0.11, 0.012);
  const tunicLapel = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.025), creamClothMat);
  tunicLapel.position.set(0, 0.0, 0.125);
  tunicChest.add(tunicCollar, tunicLapel);

  const tunicHips = new THREE.Group();
  const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.295, 0.28, 16), creamClothMat);
  tunicSkirt.scale.set(1, 1, 0.78);
  tunicSkirt.position.set(0, -0.08, 0);
  const tunicHem = new THREE.Mesh(new THREE.CylinderGeometry(0.288, 0.302, 0.042, 16), accentClothMat);
  tunicHem.scale.set(1, 1, 0.78);
  tunicHem.position.set(0, -0.2, 0);
  const tunicSash = new THREE.Mesh(new THREE.CylinderGeometry(0.216, 0.22, 0.068, 16), accentClothMat);
  tunicSash.scale.set(1, 1, 0.74);
  tunicSash.position.set(0, 0.04, 0);
  const sashTailL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.022), accentClothMat);
  sashTailL.position.set(-0.08, -0.06, 0.16);
  sashTailL.rotation.z = 0.15;
  const sashTailR = sashTailL.clone();
  sashTailR.position.x = 0.08;
  sashTailR.rotation.z = -0.15;
  tunicHips.add(tunicSkirt, tunicHem, tunicSash, sashTailL, sashTailR);

  // 3. Vest (ชุดกั๊กนักผจญภัย)
  const vestChest = new THREE.Group();
  const vestPanelL = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.36, 0.285), leatherMat);
  vestPanelL.position.set(-0.125, -0.04, 0.005);
  const vestPanelR = vestPanelL.clone();
  vestPanelR.position.x = 0.125;
  const vestBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.08), leatherMat);
  vestBack.position.set(0, -0.04, -0.105);
  const vestCollar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.024, 8, 16), creamClothMat);
  vestCollar.rotation.x = Math.PI / 2;
  vestCollar.position.set(0, 0.11, 0.012);
  [-0.02, -0.1, -0.18].forEach((by) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), goldTrimMat);
    b.position.set(-0.075, by, 0.152);
    vestChest.add(b);
  });
  vestChest.add(vestPanelL, vestPanelR, vestBack, vestCollar);

  const vestHips = new THREE.Group();
  const vestBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.214, 0.218, 0.045, 16), darkFabricMat);
  vestBelt.scale.set(1, 1, 0.72);
  vestBelt.position.set(0, 0.03, 0);
  const vestBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.052, 0.024), goldTrimMat);
  vestBuckle.position.set(0, 0.03, 0.158);
  vestHips.add(vestBelt, vestBuckle);

  // 4. Explorer (ชุดนักสำรวจหุบเขา)
  const explorerChest = new THREE.Group();
  const expFlapL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.35, 0.28), accentClothMat);
  expFlapL.position.set(-0.118, -0.05, 0.004);
  const expFlapR = expFlapL.clone();
  expFlapR.position.x = 0.118;
  const expCollar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.03, 8, 16), leatherMat);
  expCollar.rotation.x = Math.PI / 2;
  expCollar.position.set(0, 0.105, 0.01);
  const bandolier = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.29), leatherMat);
  bandolier.position.set(0, -0.03, 0.006);
  bandolier.rotation.z = 0.56;
  const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.024, 12), goldTrimMat);
  compass.rotation.x = Math.PI / 2;
  compass.position.set(0.07, -0.04, 0.155);
  const expBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), sakuraPinkMat);
  expBadge.position.set(-0.085, 0.055, 0.148);
  explorerChest.add(expFlapL, expFlapR, expCollar, bandolier, compass, expBadge);

  const explorerHips = new THREE.Group();
  const expBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.222, 0.055, 16), leatherMat);
  expBelt.scale.set(1, 1, 0.74);
  expBelt.position.set(0, 0.03, 0);
  const expPouchL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.075), leatherMat);
  expPouchL.position.set(-0.21, -0.01, 0.04);
  const expPouchR = expPouchL.clone();
  expPouchR.position.x = 0.21;
  const expSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.255, 0.18, 16), accentClothMat);
  expSkirt.scale.set(1, 1, 0.75);
  expSkirt.position.set(0, -0.04, 0);
  explorerHips.add(expBelt, expPouchL, expPouchR, expSkirt);

  // 5. Sakura (ชุดโอบิซากุระ / กิโมโน)
  const sakuraChest = new THREE.Group();
  const kimonoWrapL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.32, 0.28), sakuraSoftMat);
  kimonoWrapL.position.set(-0.045, -0.03, 0.008);
  kimonoWrapL.rotation.z = -0.35;
  const kimonoWrapR = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.32, 0.285), accentClothMat);
  kimonoWrapR.position.set(0.045, -0.03, 0.01);
  kimonoWrapR.rotation.z = 0.35;
  const kimonoInnerCollar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.025, 8, 16), creamClothMat);
  kimonoInnerCollar.rotation.x = Math.PI / 2;
  kimonoInnerCollar.position.set(0, 0.105, 0.012);
  sakuraChest.add(kimonoWrapL, kimonoWrapR, kimonoInnerCollar);

  const sakuraHips = new THREE.Group();
  const sakuraSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.305, 0.34, 18), accentClothMat);
  sakuraSkirt.scale.set(1, 1, 0.78);
  sakuraSkirt.position.set(0, -0.12, 0);
  const sakuraHem = new THREE.Mesh(new THREE.CylinderGeometry(0.296, 0.312, 0.055, 18), sakuraSoftMat);
  sakuraHem.scale.set(1, 1, 0.78);
  sakuraHem.position.set(0, -0.26, 0);
  const obiBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.225, 0.125, 18), sakuraPinkMat);
  obiBelt.scale.set(1, 1, 0.75);
  obiBelt.position.set(0, 0.035, 0);
  const obiCord = new THREE.Mesh(new THREE.CylinderGeometry(0.226, 0.226, 0.026, 18), goldTrimMat);
  obiCord.scale.set(1, 1, 0.76);
  obiCord.position.set(0, 0.035, 0);
  const obiKnot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), sakuraPinkMat);
  obiKnot.position.set(0, 0.035, -0.175);
  const obiLoopL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.035), sakuraSoftMat);
  obiLoopL.position.set(-0.085, 0.045, -0.178);
  obiLoopL.rotation.z = 0.22;
  const obiLoopR = obiLoopL.clone();
  obiLoopR.position.x = 0.085;
  obiLoopR.rotation.z = -0.22;
  sakuraHips.add(sakuraSkirt, sakuraHem, obiBelt, obiCord, obiKnot, obiLoopL, obiLoopR);

  // 6. Royal (ชุดยศขุนนางแห่งหุบเขา)
  const royalChest = new THREE.Group();
  [-0.225, 0.225].forEach((ex) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.15), goldTrimMat);
    ep.position.set(ex, 0.115, 0);
    royalChest.add(ep);
  });
  const royalSash = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.42, 0.29), accentClothMat);
  royalSash.position.set(0, -0.03, 0.008);
  royalSash.rotation.z = -0.54;
  const royalCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), goldTrimMat);
  royalCrest.position.set(0.085, 0.04, 0.155);
  const royalCollar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.028, 8, 16), goldTrimMat);
  royalCollar.rotation.x = Math.PI / 2;
  royalCollar.position.set(0, 0.11, 0.012);
  royalChest.add(royalSash, royalCrest, royalCollar);

  const royalHips = new THREE.Group();
  const royalBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.222, 0.055, 16), goldTrimMat);
  royalBelt.scale.set(1, 1, 0.74);
  royalBelt.position.set(0, 0.03, 0);
  const royalCoat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.224, 0.295, 0.28, 16, 1, false, Math.PI * 0.2, Math.PI * 1.6),
    darkFabricMat
  );
  royalCoat.scale.set(1, 1, 0.78);
  royalCoat.position.set(0, -0.09, 0);
  const royalCoatTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.302, 0.038, 16, 1, false, Math.PI * 0.2, Math.PI * 1.6),
    goldTrimMat
  );
  royalCoatTrim.scale.set(1, 1, 0.78);
  royalCoatTrim.position.set(0, -0.22, 0);
  royalHips.add(royalBelt, royalCoat, royalCoatTrim);

  outfitChestGroup.add(overallsChest, tunicChest, vestChest, explorerChest, sakuraChest, royalChest);
  outfitHipsGroup.add(overallsHips, tunicHips, vestHips, explorerHips, sakuraHips, royalHips);

  // Calibrated 3D fashion sockets (matching fashionMesh.ts builders for hats, eyewear, wings/cape/tail, auras)
  const fashionNeckSocket = new THREE.Group();
  fashionNeckSocket.position.set(0, 0.175, 0.01);
  fashionNeckSocket.scale.setScalar(1.38);
  chest.add(fashionNeckSocket);

  const fashionBackSocket = new THREE.Group();
  fashionBackSocket.position.set(0, 0.02, -0.135);
  fashionBackSocket.scale.setScalar(1.28);
  chest.add(fashionBackSocket);

  const fashionWaistSocket = new THREE.Group();
  fashionWaistSocket.position.set(0, -0.01, -0.02);
  fashionWaistSocket.scale.setScalar(1.18);
  hips.add(fashionWaistSocket);

  const fashionAuraSocket = new THREE.Group();
  fashionAuraSocket.scale.setScalar(1.12);
  root.add(fashionAuraSocket);

  // Head assembly
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headBone.add(headGroup);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  cranium.name = 'Cranium';
  cranium.scale.set(1, 0.96, 0.96);
  cranium.position.y = 0.2;
  cranium.castShadow = true;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  eyeL.name = 'EyeL';
  eyeL.position.set(-0.085, 0.21, 0.21);
  const eyeR = eyeL.clone();
  eyeR.name = 'EyeR';
  eyeR.position.x = 0.085;

  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), cheekMat);
  cheekL.name = 'CheekL';
  cheekL.scale.set(1.1, 0.6, 0.5);
  cheekL.position.set(-0.13, 0.16, 0.19);
  const cheekR = cheekL.clone();
  cheekR.name = 'CheekR';
  cheekR.position.x = 0.13;

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
  nose.name = 'Nose';
  nose.position.set(0, 0.18, 0.235);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCrown.name = 'HairCrown';
  hairCrown.position.set(0, 0.22, -0.01);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), hairMat);
  hairBack.name = 'HairBack';
  hairBack.scale.set(0.19, initialAppearance.isFemale ? 0.21 : 0.13, 0.11);
  hairBack.position.set(0, initialAppearance.isFemale ? 0.06 : 0.15, -0.17);
  const bangs = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), hairMat);
  bangs.name = 'Bangs';
  bangs.scale.set(0.17, 0.055, 0.065);
  bangs.position.set(0, 0.34, 0.16);
  headGroup.add(cranium, eyeL, eyeR, cheekL, cheekR, nose, hairCrown, hairBack, bangs);

  // Calibrated Hat & Eyewear Sockets on Head
  const fashionHatSocket = new THREE.Group();
  fashionHatSocket.name = 'FashionHatSocket';
  fashionHatSocket.position.set(0, 0.365, 0);
  fashionHatSocket.scale.setScalar(1.48);
  headGroup.add(fashionHatSocket);

  const fashionEyewearSocket = new THREE.Group();
  fashionEyewearSocket.name = 'FashionEyewearSocket';
  fashionEyewearSocket.position.set(0, 0.212, 0.236);
  fashionEyewearSocket.scale.setScalar(1.46);
  headGroup.add(fashionEyewearSocket);

  // Arms & Hands
  const buildArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    // Rounded shoulder cap overlaps the chest and sleeve, creating a continuous silhouette.
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 14), shirtMat);
    shoulder.scale.set(1.08, 1.0, 0.96);
    shoulder.position.set(-side * 0.018, -0.015, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.071, 0.15, 6, 14), shirtMat);
    sleeve.position.y = -0.13;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.105, 5, 12), skinMat);
    forearm.position.y = -0.3;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), skinMat);
    hand.scale.set(1, 0.9, 0.92);
    hand.position.y = -0.41;
    sleeve.castShadow = true;
    forearm.castShadow = true;
    g.add(shoulder, sleeve, forearm, hand);
    g.position.x = side * 0.02;
    return { g, hand };
  };
  const armLParts = buildArm(-1);
  const armRParts = buildArm(1);
  leftArm.add(armLParts.g);
  rightArm.add(armRParts.g);

  // Tool socket on right hand
  const toolSocket = new THREE.Group();
  toolSocket.position.set(0, -0.4, 0.04);
  rightArm.add(toolSocket);

  // Legs & Boots
  const buildLeg = () => {
    const g = new THREE.Group();
    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 14), pantsMat);
    hipJoint.position.y = -0.045;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.20, 6, 14), pantsMat);
    thigh.position.y = -0.18;
    const boot = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), bootMat);
    boot.scale.set(0.078, 0.085, 0.12);
    boot.position.set(0, -0.42, 0.055);
    const sole = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#2b180c', roughness: 0.9 })
    );
    sole.scale.set(0.08, 0.018, 0.125);
    sole.position.set(0, -0.49, 0.055);
    thigh.castShadow = true;
    boot.castShadow = true;
    g.add(hipJoint, thigh, boot, sole);
    return g;
  };
  leftLeg.add(buildLeg());
  rightLeg.add(buildLeg());

  // Build AnimationClips targeting bone names
  const mixer = new THREE.AnimationMixer(root);
  const clips: Record<HumanoidAnimState, THREE.AnimationClip> = {
    idle: makeClip('idle', 2.0, [
      { node: 'Hips', prop: 'position', times: [0, 1, 2], values: [0, hipsBaseY, 0, 0, hipsBaseY + 0.02, 0, 0, hipsBaseY, 0] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 1, 2], values: [0.05, 0, 0.08, -0.04, 0, 0.1, 0.05, 0, 0.08] },
      { node: 'RightArm', prop: 'rotation', times: [0, 1, 2], values: [-0.04, 0, -0.08, 0.05, 0, -0.1, -0.04, 0, -0.08] },
      { node: 'LeftLeg', prop: 'rotation', times: [0, 2], values: [0, 0, 0, 0, 0, 0] },
      { node: 'RightLeg', prop: 'rotation', times: [0, 2], values: [0, 0, 0, 0, 0, 0] },
    ]),
    walk: makeClip('walk', 0.64, [
      {
        node: 'Hips',
        prop: 'position',
        times: [0, 0.16, 0.32, 0.48, 0.64],
        values: [0, hipsBaseY, 0, 0, hipsBaseY + 0.05, 0, 0, hipsBaseY, 0, 0, hipsBaseY + 0.05, 0, 0, hipsBaseY, 0],
      },
      { node: 'LeftLeg', prop: 'rotation', times: [0, 0.16, 0.32, 0.48, 0.64], values: [0.55, 0, 0, 0, 0, 0, -0.55, 0, 0, 0, 0, 0, 0.55, 0, 0] },
      { node: 'RightLeg', prop: 'rotation', times: [0, 0.16, 0.32, 0.48, 0.64], values: [-0.55, 0, 0, 0, 0, 0, 0.55, 0, 0, 0, 0, 0, -0.55, 0, 0] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 0.32, 0.64], values: [-0.48, 0, 0.08, 0.48, 0, 0.08, -0.48, 0, 0.08] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.32, 0.64], values: [0.48, 0, -0.08, -0.48, 0, -0.08, 0.48, 0, -0.08] },
    ]),
    run: makeClip('run', 0.44, [
      {
        node: 'Hips',
        prop: 'position',
        times: [0, 0.11, 0.22, 0.33, 0.44],
        values: [0, hipsBaseY - 0.02, 0, 0, hipsBaseY + 0.09, 0, 0, hipsBaseY - 0.02, 0, 0, hipsBaseY + 0.09, 0, 0, hipsBaseY - 0.02, 0],
      },
      { node: 'Spine', prop: 'rotation', times: [0, 0.44], values: [0.18, 0, 0, 0.18, 0, 0] },
      { node: 'LeftLeg', prop: 'rotation', times: [0, 0.22, 0.44], values: [0.85, 0, 0, -0.85, 0, 0, 0.85, 0, 0] },
      { node: 'RightLeg', prop: 'rotation', times: [0, 0.22, 0.44], values: [-0.85, 0, 0, 0.85, 0, 0, -0.85, 0, 0] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 0.22, 0.44], values: [-0.85, 0, 0.12, 0.85, 0, 0.12, -0.85, 0, 0.12] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.22, 0.44], values: [0.85, 0, -0.12, -0.85, 0, -0.12, 0.85, 0, -0.12] },
    ]),
    turn: makeClip('turn', 0.35, [
      { node: 'Hips', prop: 'rotation', times: [0, 0.17, 0.35], values: [0, 0, 0.08, 0, 0, -0.08, 0, 0, 0] },
      { node: 'LeftLeg', prop: 'rotation', times: [0, 0.17, 0.35], values: [0.22, 0, 0, -0.22, 0, 0, 0, 0, 0] },
      { node: 'RightLeg', prop: 'rotation', times: [0, 0.17, 0.35], values: [-0.22, 0, 0, 0.22, 0, 0, 0, 0, 0] },
    ]),
    turn_left: makeClip('turn_left', 0.36, [
      { node: 'Hips', prop: 'rotation', times: [0, 0.18, 0.36], values: [0, 0.08, 0.06, 0, 0.18, 0, 0, 0, 0] },
      { node: 'Chest', prop: 'rotation', times: [0, 0.18, 0.36], values: [0, 0.14, 0, 0, 0.22, 0, 0, 0, 0] },
      { node: 'LeftLeg', prop: 'rotation', times: [0, 0.18, 0.36], values: [0.25, 0, 0, -0.15, 0, 0, 0, 0, 0] },
      { node: 'RightLeg', prop: 'rotation', times: [0, 0.18, 0.36], values: [-0.25, 0, 0, 0.15, 0, 0, 0, 0, 0] },
    ]),
    turn_right: makeClip('turn_right', 0.36, [
      { node: 'Hips', prop: 'rotation', times: [0, 0.18, 0.36], values: [0, -0.08, -0.06, 0, -0.18, 0, 0, 0, 0] },
      { node: 'Chest', prop: 'rotation', times: [0, 0.18, 0.36], values: [0, -0.14, 0, 0, -0.22, 0, 0, 0, 0] },
      { node: 'LeftLeg', prop: 'rotation', times: [0, 0.18, 0.36], values: [-0.25, 0, 0, 0.15, 0, 0, 0, 0, 0] },
      { node: 'RightLeg', prop: 'rotation', times: [0, 0.18, 0.36], values: [0.25, 0, 0, -0.15, 0, 0, 0, 0, 0] },
    ]),
    jump: makeClip('jump', 0.55, [
      { node: 'Hips', prop: 'position', times: [0, 0.25, 0.55], values: [0, hipsBaseY, 0, 0, hipsBaseY + 0.1, 0, 0, hipsBaseY, 0] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 0.25, 0.55], values: [0, 0, 0.2, -0.4, 0, 1.3, 0, 0, 0.1] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.25, 0.55], values: [0, 0, -0.2, -0.4, 0, -1.3, 0, 0, -0.1] },
      { node: 'LeftLeg', prop: 'rotation', times: [0, 0.25, 0.55], values: [0, 0, 0, -0.45, 0, 0, 0, 0, 0] },
      { node: 'RightLeg', prop: 'rotation', times: [0, 0.25, 0.55], values: [0, 0, 0, 0.35, 0, 0, 0, 0, 0] },
    ]),
    hoeing: makeClip('hoeing', 0.48, [
      { node: 'Spine', prop: 'rotation', times: [0, 0.2, 0.36, 0.48], values: [0, 0, 0, -0.15, 0, 0, 0.45, 0, 0, 0, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.2, 0.36, 0.48], values: [0, 0, 0, -2.1, 0, -0.1, 0.4, 0, -0.1, 0, 0, 0] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 0.2, 0.36, 0.48], values: [0, 0, 0, -1.2, 0, 0.2, 0.2, 0, 0.2, 0, 0, 0] },
    ]),
    watering: makeClip('watering', 0.55, [
      { node: 'Spine', prop: 'rotation', times: [0, 0.25, 0.55], values: [0, 0, 0, 0.25, 0, 0, 0, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.2, 0.4, 0.55], values: [0, 0, 0, -0.95, 0, 0.1, -1.1, 0, -0.15, 0, 0, 0] },
    ]),
    planting: makeClip('planting', 0.48, [
      { node: 'Hips', prop: 'position', times: [0, 0.22, 0.48], values: [0, hipsBaseY, 0, 0, hipsBaseY - 0.14, 0, 0, hipsBaseY, 0] },
      { node: 'Spine', prop: 'rotation', times: [0, 0.22, 0.48], values: [0, 0, 0, 0.55, 0, 0, 0, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.22, 0.48], values: [0, 0, 0, -0.75, 0, 0, 0, 0, 0] },
    ]),
    harvesting: makeClip('harvesting', 0.48, [
      { node: 'Hips', prop: 'position', times: [0, 0.2, 0.48], values: [0, hipsBaseY, 0, 0, hipsBaseY - 0.12, 0, 0, hipsBaseY, 0] },
      { node: 'Spine', prop: 'rotation', times: [0, 0.2, 0.48], values: [0, 0, 0, 0.42, 0, 0, 0, 0, 0] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 0.2, 0.48], values: [0, 0, 0, -0.9, 0, 0.2, 0, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.2, 0.48], values: [0, 0, 0, -0.9, 0, -0.2, 0, 0, 0] },
    ]),
    fishing: makeClip('fishing', 1.6, [
      { node: 'Spine', prop: 'rotation', times: [0, 0.8, 1.6], values: [-0.06, 0, 0, 0.04, 0, 0, -0.06, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.8, 1.6], values: [-0.95, 0, -0.1, -1.05, 0, -0.1, -0.95, 0, -0.1] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 0.8, 1.6], values: [-0.65, 0, 0.25, -0.72, 0, 0.25, -0.65, 0, 0.25] },
    ]),
    petting: makeClip('petting', 0.55, [
      { node: 'Spine', prop: 'rotation', times: [0, 0.25, 0.55], values: [0, 0, 0, 0.4, 0, 0, 0, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.18, 0.36, 0.55], values: [-0.6, 0, 0, -0.9, 0, 0.2, -0.75, 0, -0.2, 0, 0, 0] },
    ]),
    interacting: makeClip('interacting', 0.6, [
      { node: 'Spine', prop: 'rotation', times: [0, 0.25, 0.6], values: [0, 0, 0, 0.14, 0, 0, 0, 0, 0] },
      { node: 'Head', prop: 'rotation', times: [0, 0.2, 0.4, 0.6], values: [0, 0, 0, 0.14, 0, 0, -0.04, 0, 0, 0, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.25, 0.6], values: [0, 0, 0, -0.72, 0.15, -0.08, 0, 0, 0] },
    ]),
    work: makeClip('work', 1.4, [
      { node: 'Spine', prop: 'rotation', times: [0, 0.7, 1.4], values: [0, 0, 0, 0.18, 0, 0, 0, 0, 0] },
      { node: 'RightArm', prop: 'rotation', times: [0, 0.35, 0.7, 1.05, 1.4], values: [-0.5, 0, 0, -0.85, 0, 0, -0.5, 0, 0, -0.85, 0, 0, -0.5, 0, 0] },
      { node: 'LeftArm', prop: 'rotation', times: [0, 0.7, 1.4], values: [-0.4, 0, 0.1, -0.55, 0, 0.1, -0.4, 0, 0.1] },
    ]),
    wave: makeClip('wave', 1.0, [
      { node: 'RightArm', prop: 'rotation', times: [0, 0.25, 0.5, 0.75, 1.0], values: [-2.4, 0, -0.4, -2.4, 0, -0.8, -2.4, 0, -0.4, -2.4, 0, -0.8, -2.4, 0, -0.4] },
      { node: 'Head', prop: 'rotation', times: [0, 0.5, 1.0], values: [0, 0, 0.08, 0, 0, -0.08, 0, 0, 0] },
    ]),
  };

  const actions = {} as Record<HumanoidAnimState, THREE.AnimationAction>;
  (Object.keys(clips) as HumanoidAnimState[]).forEach((key) => {
    const action = mixer.clipAction(clips[key]);
    if (
      key === 'hoeing' ||
      key === 'watering' ||
      key === 'planting' ||
      key === 'harvesting' ||
      key === 'petting' ||
      key === 'interacting' ||
      key === 'jump'
    ) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    actions[key] = action;
  });

  let currentState: HumanoidAnimState = 'idle';
  actions.idle.play();

  let animatedFashionParts: THREE.Object3D[] = [];
  let fashionAnimTime = 0;
  let lastFashionSig = '';

  const clearDynamicFashionSockets = () => {
    disposeFashionGroup(fashionHatSocket);
    disposeFashionGroup(fashionEyewearSocket);
    disposeFashionGroup(fashionNeckSocket);
    disposeFashionGroup(fashionBackSocket);
    disposeFashionGroup(fashionWaistSocket);
    disposeFashionGroup(fashionAuraSocket);
    animatedFashionParts = [];
  };

  const OUTFIT_PANTS_PALETTE: Record<OutfitStyle, string> = {
    overalls: '#2f4b7c',
    tunic: '#d6ccb8',
    vest: '#334155',
    explorer: '#6b5b45',
    sakura: '#312e81',
    royal: '#1e293b',
  };

  const applyAppearance = (appearance: CharacterAppearance) => {
    const outfit = appearance.outfitStyle || 'overalls';
    const hat = appearance.hatStyle || 'straw';
    const accessory = appearance.accessory || 'none';
    const eyewear = appearance.eyewear || 'none';
    const aura = appearance.aura || 'none';
    const shirtHex = appearance.shirtColor || '#d97706';

    shirtMat.color.set(shirtHex);
    accentClothMat.color.set(shirtHex);
    if (appearance.pantsColor) {
      pantsMat.color.set(appearance.pantsColor);
    } else {
      pantsMat.color.set(OUTFIT_PANTS_PALETTE[outfit] || '#2f4b7c');
    }
    if (appearance.apronColor) {
      creamClothMat.color.set(appearance.apronColor);
    } else {
      creamClothMat.color.set('#f5ecd9');
    }
    if (appearance.hairColor) hairMat.color.set(appearance.hairColor);
    if (appearance.skinColor) skinMat.color.set(appearance.skinColor);

    if (typeof appearance.isFemale === 'boolean') {
      hairBack.scale.set(0.19, appearance.isFemale ? 0.21 : 0.13, 0.11);
      hairBack.position.set(0, appearance.isFemale ? 0.06 : 0.15, -0.17);
    }

    overallsChest.visible = outfit === 'overalls';
    overallsHips.visible = outfit === 'overalls';
    tunicChest.visible = outfit === 'tunic';
    tunicHips.visible = outfit === 'tunic';
    vestChest.visible = outfit === 'vest';
    vestHips.visible = outfit === 'vest';
    explorerChest.visible = outfit === 'explorer';
    explorerHips.visible = outfit === 'explorer';
    sakuraChest.visible = outfit === 'sakura';
    sakuraHips.visible = outfit === 'sakura';
    royalChest.visible = outfit === 'royal';
    royalHips.visible = outfit === 'royal';

    const sig = `${shirtHex}|${hat}|${outfit}|${accessory}|${eyewear}|${aura}`;
    if (sig === lastFashionSig) return;
    lastFashionSig = sig;
    clearDynamicFashionSockets();

    const hatMesh = buildHatFashionMesh(hat, shirtHex);
    if (hatMesh) fashionHatSocket.add(hatMesh);

    const eyeMesh = buildEyewearFashionMesh(eyewear);
    if (eyeMesh) fashionEyewearSocket.add(eyeMesh);

    const accBuild = buildAccessoryFashionMeshes(accessory, shirtHex);
    if (accBuild.neckGroup) fashionNeckSocket.add(accBuild.neckGroup);
    if (accBuild.backGroup) fashionBackSocket.add(accBuild.backGroup);
    if (accBuild.waistGroup) fashionWaistSocket.add(accBuild.waistGroup);
    if (accBuild.animatedParts.length > 0) {
      animatedFashionParts.push(...accBuild.animatedParts);
    }

    const auraMesh = buildAuraFashionMesh(aura);
    if (auraMesh) fashionAuraSocket.add(auraMesh);
  };

  applyAppearance(initialAppearance);

  let currentToolId = '';
  const setHeldTool = (toolId: string) => {
    if (toolId === currentToolId) return;
    currentToolId = toolId;
    while (toolSocket.children.length > 0) {
      const child = toolSocket.children[0];
      toolSocket.remove(child);
    }
    if (toolId) {
      const toolMesh = buildHeldToolMesh(toolId);
      toolSocket.add(toolMesh);
    }
  };

  const playAnimation = (state: HumanoidAnimState, fadeDuration = 0.14) => {
    if (state === currentState) {
      if (actions[state].loop === THREE.LoopOnce && !actions[state].isRunning()) {
        actions[state].reset().play();
      }
      return;
    }
    const prev = actions[currentState];
    const next = actions[state];
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    prev.crossFadeTo(next, fadeDuration, true);
    currentState = state;
  };

  return {
    root,
    mixer,
    actions,
    get currentState() {
      return currentState;
    },
    setAppearance: applyAppearance,
    setHeldTool,
    playAnimation,
    update(delta: number) {
      fashionAnimTime += delta;
      mixer.update(delta);
      for (let i = 0; i < animatedFashionParts.length; i++) {
        const part = animatedFashionParts[i];
        if (part.userData.isWing) {
          const side = (part.userData.wingSide as number) || 1;
          part.rotation.y = side * (0.12 + Math.sin(fashionAnimTime * 4.2) * 0.14);
        } else if (part.userData.isCape) {
          part.rotation.x = 0.08 + Math.sin(fashionAnimTime * 3.1) * 0.06;
        } else if (part.userData.isTail) {
          part.rotation.y = Math.sin(fashionAnimTime * 4.5) * 0.25;
        }
      }
      if (fashionAuraSocket.children.length > 0) {
        const auraObj = fashionAuraSocket.children[0];
        auraObj.rotation.y += delta * 0.9;
        for (let i = 0; i < auraObj.children.length; i++) {
          const c = auraObj.children[i];
          if (typeof c.userData.auraPhase === 'number') {
            c.position.y += Math.sin(fashionAnimTime * 2.6 + c.userData.auraPhase) * delta * 0.14;
          }
        }
      }
    },
    dispose() {
      clearDynamicFashionSockets();
      skeleton.dispose();
    },
  };
}

export function getNpcAppearance(villagerId: string): CharacterAppearance {
  switch (villagerId) {
    case 'mina':
      return {
        shirtColor: '#f472b6',
        hairColor: '#7c2d12',
        pantsColor: '#fff1f2',
        apronColor: '#fbcfe8',
        hatStyle: 'none',
        outfitStyle: 'tunic',
        accessory: 'flower_pin',
        isFemale: true,
      };
    case 'lila':
      return {
        shirtColor: '#6d28d9',
        hairColor: '#1e1b4b',
        pantsColor: '#312e81',
        apronColor: '#ddd6fe',
        hatStyle: 'none',
        outfitStyle: 'tunic',
        accessory: 'scarf',
        isFemale: true,
      };
    case 'hana':
      return {
        shirtColor: '#ea580c',
        hairColor: '#713f12',
        pantsColor: '#1e3a8a',
        hatStyle: 'bandana',
        outfitStyle: 'overalls',
        accessory: 'backpack',
        isFemale: true,
      };
    case 'somchai':
    default:
      return {
        shirtColor: '#15803d',
        hairColor: '#d1d5db',
        pantsColor: '#451a03',
        hatStyle: 'straw',
        outfitStyle: 'vest',
        accessory: 'none',
        isFemale: false,
      };
  }
}
