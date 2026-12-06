import * as THREE from 'three';
import type { AccessoryStyle, AuraStyle, EyewearStyle, HatStyle, OutfitStyle } from '../game/types';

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

  const outfitGroup = new THREE.Group();
  outfitGroup.name = 'OutfitGroup';
  chest.add(outfitGroup);

  const overallsBib = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), pantsMat);
  overallsBib.name = 'OverallsBib';
  overallsBib.scale.set(0.17, 0.14, 0.145);
  overallsBib.position.set(0, -0.16, 0.035);
  const strapL = new THREE.Mesh(new THREE.CapsuleGeometry(0.027, 0.19, 4, 8), pantsMat);
  strapL.name = 'StrapL';
  strapL.position.set(-0.11, 0.02, 0.035);
  strapL.rotation.z = -0.08;
  const strapR = strapL.clone();
  strapR.name = 'StrapR';
  strapR.position.x = 0.11;
  strapR.rotation.z = 0.08;
  const tunicSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.28, 0.24, 12),
    new THREE.MeshStandardMaterial({ color: initialAppearance.apronColor || '#f5ecd9', roughness: 0.75 })
  );
  tunicSkirt.name = 'TunicSkirt';
  tunicSkirt.position.set(0, -0.28, 0);
  const vestPanelL = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.36, 0.28),
    new THREE.MeshStandardMaterial({ color: '#784824', roughness: 0.7 })
  );
  vestPanelL.name = 'VestPanelL';
  vestPanelL.position.set(-0.13, -0.02, 0.005);
  const vestPanelR = vestPanelL.clone();
  vestPanelR.name = 'VestPanelR';
  vestPanelR.position.x = 0.13;
  outfitGroup.add(overallsBib, strapL, strapR, tunicSkirt, vestPanelL, vestPanelR);

  // Accessory group on Chest
  const accessoryGroup = new THREE.Group();
  chest.add(accessoryGroup);
  const scarfTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.045, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.78 })
  );
  scarfTorus.rotation.x = Math.PI / 2;
  scarfTorus.position.set(0, 0.16, 0.01);
  const scarfTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.22, 0.04),
    scarfTorus.material as THREE.Material
  );
  scarfTail.position.set(0.08, 0.04, 0.14);
  scarfTail.rotation.z = -0.18;

  const backpack = new THREE.Group();
  const packMain = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.32, 0.16),
    new THREE.MeshStandardMaterial({ color: '#8d5524', roughness: 0.75 })
  );
  const packFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.31, 0.1, 0.175),
    new THREE.MeshStandardMaterial({ color: '#6b3e1b', roughness: 0.7 })
  );
  packFlap.position.set(0, 0.12, 0);
  const packBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.05, 0.185),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.7, roughness: 0.3 })
  );
  packBuckle.position.set(0, 0.07, 0);
  backpack.add(packMain, packFlap, packBuckle);
  backpack.position.set(0, -0.02, -0.18);

  const flowerPin = new THREE.Group();
  const pinCenter = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.5 })
  );
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.5 })
    );
    petal.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0);
    flowerPin.add(petal);
  }
  flowerPin.add(pinCenter);
  flowerPin.position.set(-0.12, 0.08, 0.155);

  accessoryGroup.add(scarfTorus, scarfTail, backpack, flowerPin);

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
  hairBack.scale.set(0.19, initialAppearance.isFemale ? 0.19 : 0.13, 0.11);
  hairBack.position.set(0, initialAppearance.isFemale ? 0.08 : 0.15, -0.17);
  const bangs = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), hairMat);
  bangs.name = 'Bangs';
  bangs.scale.set(0.17, 0.055, 0.065);
  bangs.position.set(0, 0.34, 0.16);
  headGroup.add(cranium, eyeL, eyeR, cheekL, cheekR, nose, hairCrown, hairBack, bangs);

  // Hats
  const hatGroup = new THREE.Group();
  hatGroup.name = 'HatGroup';
  hatGroup.position.set(0, 0.38, 0);
  headGroup.add(hatGroup);

  const strawMat = new THREE.MeshStandardMaterial({ color: '#ecc96b', roughness: 0.78 });
  const strawRibbonMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });
  const strawHat = new THREE.Group();
  strawHat.name = 'StrawHat';
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.04, 18), strawMat);
  brim.name = 'StrawHatBrim';
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.16, 16), strawMat);
  crown.name = 'StrawHatCrown';
  crown.position.y = 0.09;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.244, 0.244, 0.045, 16), strawRibbonMat);
  ribbon.name = 'StrawHatRibbon';
  ribbon.position.y = 0.04;
  strawHat.add(brim, crown, ribbon);

  const luckyHat = new THREE.Group();
  const luckyMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.6 });
  const luckyCrown = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.22, 18), luckyMat);
  luckyCrown.position.y = 0.08;
  const luckyStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.4, metalness: 0.2 })
  );
  luckyStar.position.set(0, 0.1, 0.22);
  luckyHat.add(luckyCrown, luckyStar);

  const bandanaHat = new THREE.Group();
  const bandanaCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    shirtMat
  );
  bandanaCap.position.y = -0.14;
  const bandanaKnot = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), shirtMat);
  bandanaKnot.rotation.x = -Math.PI * 0.6;
  bandanaKnot.position.set(0, -0.06, -0.26);
  bandanaHat.add(bandanaCap, bandanaKnot);

  hatGroup.add(strawHat, luckyHat, bandanaHat);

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

  const applyAppearance = (appearance: CharacterAppearance) => {
    shirtMat.color.set(appearance.shirtColor);
    if (appearance.pantsColor) pantsMat.color.set(appearance.pantsColor);
    if (appearance.hairColor) hairMat.color.set(appearance.hairColor);
    if (appearance.skinColor) skinMat.color.set(appearance.skinColor);

    strawHat.visible = appearance.hatStyle === 'straw';
    luckyHat.visible = appearance.hatStyle === 'lucky';
    bandanaHat.visible = appearance.hatStyle === 'bandana';

    overallsBib.visible = appearance.outfitStyle === 'overalls';
    strapL.visible = appearance.outfitStyle === 'overalls';
    strapR.visible = appearance.outfitStyle === 'overalls';
    tunicSkirt.visible = appearance.outfitStyle === 'tunic';
    vestPanelL.visible = appearance.outfitStyle === 'vest';
    vestPanelR.visible = appearance.outfitStyle === 'vest';

    scarfTorus.visible = appearance.accessory === 'scarf';
    scarfTail.visible = appearance.accessory === 'scarf';
    backpack.visible = appearance.accessory === 'backpack';
    flowerPin.visible = appearance.accessory === 'flower_pin';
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
      mixer.update(delta);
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
