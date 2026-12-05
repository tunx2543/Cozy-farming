import * as THREE from 'three';
import type { CharacterAppearance, HumanoidRig } from './characterRig';
import {
  type BoneMap,
  type CharacterModelId,
  createGlbPlayerRig,
} from './meshyCharacter';

interface NpcProfileConfig {
  baseModel: CharacterModelId;
  targetHeight: number;
  appearance: CharacterAppearance;
  glbTintHex: string;
}

const NPC_CONFIGS: Record<string, NpcProfileConfig> = {
  mina: {
    baseModel: 'farmer_female',
    targetHeight: 1.58,
    glbTintHex: '#f7b2ad',
    appearance: {
      shirtColor: '#f28482',
      pantsColor: '#f9d5cf',
      apronColor: '#f6ebd5',
      hairColor: '#7c3f1d',
      skinColor: '#f7d0b5',
      hatStyle: 'straw',
      outfitStyle: 'tunic',
      accessory: 'none',
      isFemale: true,
    },
  },
  lila: {
    baseModel: 'farmer_female',
    targetHeight: 1.61,
    glbTintHex: '#b7d7a8',
    appearance: {
      shirtColor: '#f5ecd9',
      pantsColor: '#3f5742',
      apronColor: '#4b644a',
      hairColor: '#8b341b',
      skinColor: '#f7d5be',
      hatStyle: 'none',
      outfitStyle: 'vest',
      accessory: 'none',
      isFemale: true,
    },
  },
  hana: {
    baseModel: 'farmer_female',
    targetHeight: 1.62,
    glbTintHex: '#fca5a5',
    appearance: {
      shirtColor: '#c82333',
      pantsColor: '#2c5282',
      hairColor: '#6b3a1e',
      skinColor: '#f1c29e',
      hatStyle: 'none',
      outfitStyle: 'overalls',
      accessory: 'backpack',
      isFemale: true,
    },
  },
  somchai: {
    baseModel: 'farmer_male',
    targetHeight: 1.72,
    glbTintHex: '#d6d3b8',
    appearance: {
      shirtColor: '#efe6d5',
      pantsColor: '#4a321f',
      hairColor: '#d9dee5',
      skinColor: '#ebc09b',
      hatStyle: 'straw',
      outfitStyle: 'vest',
      accessory: 'none',
      isFemale: false,
    },
  },
};

function makeMat(color: string, roughness = 0.72, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function setShadow(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function buildFlower(petalColor: string, centerColor: string, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const petalMat = makeMat(petalColor, 0.55);
  const centerMat = makeMat(centerColor, 0.5);
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.024 * scale, 8, 8), centerMat);
  g.add(center);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.022 * scale, 8, 8), petalMat);
    petal.scale.set(1.15, 0.75, 0.75);
    petal.position.set(Math.cos(a) * 0.034 * scale, Math.sin(a) * 0.034 * scale, 0);
    g.add(petal);
  }
  return g;
}

function buildBraidedPigtail(
  side: -1 | 1,
  hairMat: THREE.Material,
  tieColor: string
): THREE.Group {
  const g = new THREE.Group();
  const segments = [
    { x: side * 0.21, y: 0.13, z: -0.02, r: 0.056 },
    { x: side * 0.205, y: 0.055, z: 0.035, r: 0.05 },
    { x: side * 0.185, y: -0.015, z: 0.085, r: 0.045 },
    { x: side * 0.165, y: -0.08, z: 0.115, r: 0.039 },
  ];
  segments.forEach((s) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(s.r, 10, 10), hairMat);
    puff.position.set(s.x, s.y, s.z);
    g.add(puff);
  });
  const tie = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.011, 6, 12),
    makeMat(tieColor, 0.6)
  );
  tie.rotation.x = Math.PI / 2;
  tie.position.set(side * 0.16, -0.11, 0.12);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.065, 8), hairMat);
  tip.rotation.x = Math.PI;
  tip.position.set(side * 0.155, -0.145, 0.125);
  g.add(tie, tip);
  setShadow(g);
  return g;
}

function buildMayorHat(hatColor: string, ribbonColor: string): THREE.Group {
  const hat = new THREE.Group();
  const bodyMat = makeMat(hatColor, 0.78);
  const ribMat = makeMat(ribbonColor, 0.62);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.43, 0.04, 18), bodyMat);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.16, 16), bodyMat);
  crown.position.y = 0.09;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.244, 0.244, 0.045, 16), ribMat);
  ribbon.position.y = 0.04;
  hat.add(brim, crown, ribbon);
  setShadow(hat);
  return hat;
}

function buildBeardAndBrows(hairMat: THREE.Material): THREE.Group {
  const beardGroup = new THREE.Group();

  const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), hairMat);
  chinBeard.scale.set(1.12, 1.05, 0.85);
  chinBeard.position.set(0, 0.055, 0.125);

  const lowerTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), hairMat);
  lowerTip.scale.set(1.05, 1.15, 0.75);
  lowerTip.position.set(0, -0.01, 0.13);

  const sideBurnL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), hairMat);
  sideBurnL.scale.set(0.65, 1.35, 0.85);
  sideBurnL.position.set(-0.18, 0.12, 0.08);
  const sideBurnR = sideBurnL.clone();
  sideBurnR.position.x = 0.18;

  const mustacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.055, 5, 10), hairMat);
  mustacheL.rotation.z = Math.PI * 0.42;
  mustacheL.position.set(-0.048, 0.125, 0.228);
  const mustacheR = mustacheL.clone();
  mustacheR.rotation.z = -Math.PI * 0.42;
  mustacheR.position.x = 0.048;

  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.025), hairMat);
  browL.rotation.z = 0.1;
  browL.position.set(-0.085, 0.262, 0.22);
  const browR = browL.clone();
  browR.rotation.z = -0.1;
  browR.position.x = 0.085;

  beardGroup.add(chinBeard, lowerTip, sideBurnL, sideBurnR, mustacheL, mustacheR, browL, browR);
  setShadow(beardGroup);
  return beardGroup;
}

function buildHanaHeadbandAndPonytail(hairMat: THREE.Material): {
  ponytail: THREE.Group;
  headband: THREE.Group;
} {
  const ponytail = new THREE.Group();
  const tie = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.015, 8, 14),
    makeMat('#dc2626', 0.6)
  );
  tie.rotation.x = Math.PI * 0.35;
  tie.position.set(0, 0.28, -0.235);
  const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
  puff1.scale.set(0.95, 1.15, 1.2);
  puff1.position.set(0, 0.26, -0.32);
  const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), hairMat);
  puff2.scale.set(0.9, 1.35, 0.95);
  puff2.position.set(0, 0.15, -0.36);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.14, 10), hairMat);
  tip.rotation.x = -Math.PI * 0.88;
  tip.position.set(0, 0.04, -0.35);
  ponytail.add(tie, puff1, puff2, tip);
  setShadow(ponytail);

  const headband = new THREE.Group();
  const bandMat = makeMat('#dc2626', 0.65);
  const dotMat = makeMat('#fef2f2', 0.65);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.028, 8, 22), bandMat);
  band.rotation.x = Math.PI * 0.42;
  band.position.set(0, 0.32, 0.02);
  headband.add(band);

  for (const ang of [-0.65, -0.25, 0.25, 0.65]) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), dotMat);
    dot.position.set(Math.sin(ang) * 0.255, 0.345, Math.cos(ang) * 0.24);
    headband.add(dot);
  }

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), bandMat);
  knot.position.set(0, 0.39, 0.155);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 8), bandMat);
  earL.rotation.z = 0.72;
  earL.rotation.x = 0.25;
  earL.position.set(-0.055, 0.42, 0.15);
  const earR = earL.clone();
  earR.rotation.z = -0.72;
  earR.position.x = 0.055;
  headband.add(knot, earL, earR);
  setShadow(headband);

  return { ponytail, headband };
}

function customizeFallbackNpc(villagerId: string, fallbackRoot: THREE.Group, cfg: NpcProfileConfig): void {
  const headGroup = fallbackRoot.getObjectByName('HeadGroup');
  const chest = fallbackRoot.getObjectByName('Chest');
  const leftArm = fallbackRoot.getObjectByName('LeftArm');
  const rightArm = fallbackRoot.getObjectByName('RightArm');
  const hairBack = fallbackRoot.getObjectByName('HairBack');
  const bangs = fallbackRoot.getObjectByName('Bangs');
  const eyeL = fallbackRoot.getObjectByName('EyeL') as THREE.Mesh | undefined;
  const strawHat = fallbackRoot.getObjectByName('StrawHat');
  const strawBrim = fallbackRoot.getObjectByName('StrawHatBrim') as THREE.Mesh | undefined;
  const strawRibbon = fallbackRoot.getObjectByName('StrawHatRibbon') as THREE.Mesh | undefined;
  const vestPanelL = fallbackRoot.getObjectByName('VestPanelL') as THREE.Mesh | undefined;

  const hairMat = makeMat(cfg.appearance.hairColor || '#4a2c16', 0.65);

  if (villagerId === 'mina') {
    // Straw hat with coral-orange ribbon and blue + white floral cluster
    if (strawRibbon?.material) {
      (strawRibbon.material as THREE.MeshStandardMaterial).color.set('#e05a2b');
    }
    if (strawHat) {
      const cluster = new THREE.Group();
      const blueFlower = buildFlower('#60a5fa', '#facc15', 1.15);
      blueFlower.position.set(0, 0.01, 0);
      const whiteFlower = buildFlower('#ffffff', '#fbbf24', 0.88);
      whiteFlower.position.set(-0.055, 0.02, 0.035);
      const leaf1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 6, 6),
        makeMat('#22c55e', 0.7)
      );
      leaf1.scale.set(1.6, 0.45, 0.8);
      leaf1.position.set(0.04, -0.005, -0.02);
      cluster.add(blueFlower, whiteFlower, leaf1);
      cluster.position.set(0.25, 0.055, 0.14);
      cluster.rotation.y = 0.45;
      cluster.rotation.x = -0.15;
      strawHat.add(cluster);
    }

    // Braided pigtails + cheek framing hair tufts
    if (headGroup) {
      if (hairBack) {
        hairBack.scale.set(0.18, 0.13, 0.1);
        hairBack.position.set(0, 0.13, -0.17);
      }
      headGroup.add(buildBraidedPigtail(-1, hairMat, '#e05a2b'));
      headGroup.add(buildBraidedPigtail(1, hairMat, '#e05a2b'));
    }

    // Cream florist apron bib + floral pocket + back bow
    if (chest) {
      const apronMat = makeMat('#f6ebd5', 0.78);
      const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.045), apronMat);
      bib.position.set(0, -0.06, 0.125);
      const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.22, 0.05), apronMat);
      strapL.position.set(-0.095, 0.08, 0.11);
      const strapR = strapL.clone();
      strapR.position.x = 0.095;
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.08, 0.025),
        makeMat('#efe1c3', 0.8)
      );
      pocket.position.set(0, -0.105, 0.145);
      const pocketFlower = buildFlower('#fb7185', '#facc15', 0.55);
      pocketFlower.position.set(0, -0.105, 0.16);
      const bowBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.05), apronMat);
      bowBack.position.set(0, -0.16, -0.14);
      chest.add(bib, strapL, strapR, pocket, pocketFlower, bowBack);
    }

    // Puff sleeve cuffs on arms
    const cuffMat = makeMat('#f9a8a5', 0.72);
    [leftArm, rightArm].forEach((arm) => {
      if (!arm) return;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 6, 12), cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(arm === leftArm ? -0.02 : 0.02, -0.2, 0);
      arm.add(cuff);
    });
  } else if (villagerId === 'lila') {
    // Emerald eyes matching portrait
    if (eyeL?.material) {
      (eyeL.material as THREE.MeshStandardMaterial).color.set('#15803d');
    }

    // Botanical sage vest + long skirt + herbal pouch necklace
    if (vestPanelL?.material) {
      (vestPanelL.material as THREE.MeshStandardMaterial).color.set('#6a8e58');
    }
    if (chest) {
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.215, 0.285, 0.25, 14),
        makeMat('#4b644a', 0.78)
      );
      skirt.position.set(0, -0.28, 0);
      skirt.castShadow = true;

      // Bead necklace + herbal pouch
      const necklace = new THREE.Mesh(
        new THREE.TorusGeometry(0.125, 0.015, 6, 16),
        makeMat('#6b3e1b', 0.7)
      );
      necklace.rotation.x = Math.PI * 0.46;
      necklace.position.set(0, 0.145, 0.035);
      const pouch = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.09, 0.035),
        makeMat('#c2a57c', 0.82)
      );
      pouch.position.set(0, 0.045, 0.14);
      const leafBadge = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 6, 6),
        makeMat('#22c55e', 0.65)
      );
      leafBadge.position.set(0, 0.045, 0.16);
      chest.add(skirt, necklace, pouch, leafBadge);
    }

    // Parted auburn hair + twin front braids + daisy hair clip
    if (headGroup) {
      if (bangs) bangs.visible = false;
      const partL = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 10), hairMat);
      partL.scale.set(0.095, 0.065, 0.075);
      partL.rotation.z = 0.35;
      partL.position.set(-0.1, 0.33, 0.165);
      const partR = partL.clone();
      partR.rotation.z = -0.35;
      partR.position.x = 0.1;

      const daisy = buildFlower('#ffffff', '#facc15', 0.9);
      daisy.position.set(-0.19, 0.28, 0.145);
      daisy.rotation.y = -0.65;

      headGroup.add(partL, partR, daisy);
      headGroup.add(buildBraidedPigtail(-1, hairMat, '#4d7c0f'));
      headGroup.add(buildBraidedPigtail(1, hairMat, '#4d7c0f'));
    }
  } else if (villagerId === 'hana') {
    // High ponytail + red polka-dot bow headband + freckles
    if (headGroup) {
      if (hairBack) hairBack.visible = false;
      const { ponytail, headband } = buildHanaHeadbandAndPonytail(hairMat);
      headGroup.add(ponytail, headband);

      const freckleMat = makeMat('#b45309', 0.85);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.007, 5, 5), freckleMat);
          dot.position.set(side * (0.105 + i * 0.018), 0.165 + (i % 2) * 0.012, 0.218);
          headGroup.add(dot);
        }
      }
    }

    // Brass overall buttons + leather wristband
    if (chest) {
      const btnMat = makeMat('#cbd5e1', 0.35, 0.75);
      const btnL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), btnMat);
      btnL.rotation.x = Math.PI / 2;
      btnL.position.set(-0.11, -0.055, 0.142);
      const btnR = btnL.clone();
      btnR.position.x = 0.11;
      chest.add(btnL, btnR);
    }
    if (rightArm) {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, 0.04, 10),
        makeMat('#5c3419', 0.7)
      );
      cuff.position.set(0.02, -0.34, 0);
      rightArm.add(cuff);
    }
  } else if (villagerId === 'somchai') {
    // Mayor dark woven hat
    if (strawBrim?.material) {
      (strawBrim.material as THREE.MeshStandardMaterial).color.set('#4a3f35');
    }
    if (strawRibbon?.material) {
      (strawRibbon.material as THREE.MeshStandardMaterial).color.set('#7c4a24');
    }

    // Olive-moss mayor vest + wooden buttons + wooden bead necklace
    if (vestPanelL?.material) {
      (vestPanelL.material as THREE.MeshStandardMaterial).color.set('#6b7c3f');
    }
    if (chest) {
      const necklace = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.016, 6, 16),
        makeMat('#4b2e19', 0.65)
      );
      necklace.rotation.x = Math.PI * 0.45;
      necklace.position.set(0, 0.145, 0.035);

      const btnMat = makeMat('#a16207', 0.6);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), btnMat);
      b1.rotation.x = Math.PI / 2;
      b1.position.set(-0.085, 0.01, 0.15);
      const b2 = b1.clone();
      b2.position.y = -0.08;
      chest.add(necklace, b1, b2);
    }

    // Silver-white beard, mustache, and bushy eyebrows
    if (headGroup) {
      headGroup.add(buildBeardAndBrows(hairMat));
    }
  }
}

function customizeGlbNpc(villagerId: string, clonedScene: THREE.Object3D, boneMap: BoneMap, cfg: NpcProfileConfig): void {
  // Clone materials so each NPC stays independent from shared player GLB materials,
  // keeping the original high-detail face & skin texture crisp while adding subtle warmth.
  clonedScene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map((m) => m.clone());
    } else {
      mesh.material = mesh.material.clone();
    }
  });

  const head = boneMap.head || clonedScene;
  const chest = boneMap.spine2 || boneMap.spine1 || boneMap.spine || clonedScene;
  const hips = boneMap.hips || clonedScene;

  if (villagerId === 'mina') {
    // Floral straw hat sized precisely to cozy_farmer_female head (width ~0.36m)
    const hat = buildMayorHat('#edd077', '#e05a2b');
    hat.position.set(0, 0.185, -0.005);
    hat.scale.setScalar(0.62);
    const blueFlower = buildFlower('#60a5fa', '#facc15', 1.15);
    blueFlower.position.set(0.24, 0.065, 0.14);
    const whiteFlower = buildFlower('#ffffff', '#fbbf24', 0.9);
    whiteFlower.position.set(0.18, 0.075, 0.19);
    hat.add(blueFlower, whiteFlower);
    head.add(hat);

    // Cream florist apron + floral pocket + back ribbon bow on torso (front Z ~0.14, back Z ~-0.17)
    const apronMat = makeMat('#f8eedb', 0.78);
    const apronBib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.03), apronMat);
    apronBib.position.set(0, -0.03, 0.138);
    const apronSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.21, 0.2, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      apronMat
    );
    apronSkirt.position.set(0, -0.22, 0.02);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.018), makeMat('#efe1c3', 0.8));
    pocket.position.set(0, -0.08, 0.154);
    const pocketFlower = buildFlower('#fb7185', '#facc15', 0.55);
    pocketFlower.position.set(0, -0.08, 0.166);
    const pinkRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 6, 16), makeMat('#f472b6', 0.68));
    pinkRibbon.rotation.x = Math.PI * 0.48;
    pinkRibbon.position.set(0, 0.11, 0.01);
    chest.add(apronBib, apronSkirt, pocket, pocketFlower, pinkRibbon);
    setShadow(chest);
  } else if (villagerId === 'lila') {
    // White daisy hairpin on right temple
    const daisy = buildFlower('#ffffff', '#facc15', 1.1);
    daisy.position.set(-0.155, 0.145, 0.075);
    daisy.rotation.y = -0.75;
    head.add(daisy);

    // Botanical sage shoulder shawl + herbal pouch satchel + bead necklace
    const sageMat = makeMat('#5d824d', 0.76);
    const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.038, 8, 18), sageMat);
    shawl.rotation.x = Math.PI * 0.48;
    shawl.position.set(0, 0.095, -0.005);
    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 16), makeMat('#6b3e1b', 0.65));
    necklace.rotation.x = Math.PI * 0.48;
    necklace.position.set(0, 0.115, 0.02);
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.036), makeMat('#c2a57c', 0.82));
    pouch.position.set(0, 0.01, 0.148);
    const leafBadge = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), makeMat('#22c55e', 0.6));
    leafBadge.position.set(0, 0.01, 0.168);
    chest.add(shawl, necklace, pouch, leafBadge);
    setShadow(chest);
  } else if (villagerId === 'hana') {
    // Red polka-dot headband with bow ears fitted to cozy_farmer_female head
    const bandGroup = new THREE.Group();
    const bandMat = makeMat('#dc2626', 0.65);
    const dotMat = makeMat('#fef2f2', 0.65);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.022, 8, 22), bandMat);
    band.rotation.x = Math.PI * 0.44;
    band.position.set(0, 0.165, 0.005);
    bandGroup.add(band);
    for (const ang of [-0.6, -0.22, 0.22, 0.6]) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), dotMat);
      dot.position.set(Math.sin(ang) * 0.168, 0.182, Math.cos(ang) * 0.158);
      bandGroup.add(dot);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), bandMat);
    knot.position.set(0, 0.215, 0.11);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 8), bandMat);
    earL.rotation.z = 0.72;
    earL.rotation.x = 0.22;
    earL.position.set(-0.042, 0.238, 0.105);
    const earR = earL.clone();
    earR.rotation.z = -0.72;
    earR.position.x = 0.042;
    bandGroup.add(knot, earL, earR);
    setShadow(bandGroup);
    head.add(bandGroup);

    // Red bandana scarf + leather explorer backpack
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16), bandMat);
    scarf.rotation.x = Math.PI * 0.48;
    scarf.position.set(0, 0.105, 0.01);
    const pack = new THREE.Group();
    const packMain = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.12), makeMat('#8d5524', 0.75));
    const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.13), makeMat('#6b3e1b', 0.7));
    packFlap.position.set(0, 0.1, 0);
    const packBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.14), makeMat('#fbbf24', 0.3, 0.7));
    packBuckle.position.set(0, 0.06, 0);
    pack.add(packMain, packFlap, packBuckle);
    pack.position.set(0, -0.02, -0.175);
    chest.add(scarf, pack);
    setShadow(chest);
  } else if (villagerId === 'somchai') {
    // Mayor dark woven hat fitted to cozy_farmer.glb head (width ~0.34m)
    const hat = buildMayorHat('#4a3f35', '#7c4a24');
    hat.position.set(0, 0.205, -0.005);
    hat.scale.setScalar(0.64);

    // Silver-white beard, mustache, and bushy eyebrows aligned to GLB face (front Z ~0.12)
    const beardHairMat = makeMat(cfg.appearance.hairColor || '#d9dee5', 0.72);
    const beard = new THREE.Group();
    const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), beardHairMat);
    chinBeard.scale.set(1.05, 1.05, 0.75);
    chinBeard.position.set(0, 0.035, 0.092);
    const lowerTip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), beardHairMat);
    lowerTip.scale.set(1.0, 1.15, 0.7);
    lowerTip.position.set(0, -0.015, 0.095);
    const mustacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.042, 5, 10), beardHairMat);
    mustacheL.rotation.z = Math.PI * 0.42;
    mustacheL.position.set(-0.035, 0.082, 0.148);
    const mustacheR = mustacheL.clone();
    mustacheR.rotation.z = -Math.PI * 0.42;
    mustacheR.position.x = 0.035;
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.016, 0.018), beardHairMat);
    browL.rotation.z = 0.1;
    browL.position.set(-0.055, 0.17, 0.142);
    const browR = browL.clone();
    browR.rotation.z = -0.1;
    browR.position.x = 0.055;
    beard.add(chinBeard, lowerTip, mustacheL, mustacheR, browL, browR);
    setShadow(beard);
    head.add(hat, beard);

    // Olive-green mayor sash/vest accent + wooden bead necklace on torso
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 6, 16), makeMat('#4b2e19', 0.65));
    sash.rotation.x = Math.PI * 0.46;
    sash.position.set(0, 0.115, 0.01);
    const oliveVest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.03), makeMat('#6b7c3f', 0.74));
    oliveVest.position.set(0, -0.01, 0.108);
    const btnMat = makeMat('#a16207', 0.58);
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 10), btnMat);
    b1.rotation.x = Math.PI / 2;
    b1.position.set(0, 0.03, 0.125);
    const b2 = b1.clone();
    b2.position.y = -0.04;
    chest.add(sash, oliveVest, b1, b2);
    // Subtle belt buckle on hips
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.025), makeMat('#d97706', 0.4, 0.6));
    belt.position.set(0, 0.02, 0.12);
    hips.add(belt);
    setShadow(chest);
  }
}

/**
 * Builds an NPC 3D rig using the male or female main character model as the base template,
 * without modifying the main player models themselves.
 */
export function createNpcRig(villagerId: string): HumanoidRig {
  const cfg = NPC_CONFIGS[villagerId] || NPC_CONFIGS.somchai;
  const baseDefaultHeight = cfg.baseModel === 'farmer_female' ? 1.62 : 1.7;
  const heightScale = cfg.targetHeight / baseDefaultHeight;

  const rig = createGlbPlayerRig({
    profileId: cfg.baseModel,
    targetHeight: cfg.targetHeight,
    fallbackAppearance: cfg.appearance,
    onFallbackCreated: (fallbackRoot) => {
      if (Math.abs(heightScale - 1) > 0.005) {
        fallbackRoot.scale.setScalar(heightScale);
      }
      customizeFallbackNpc(villagerId, fallbackRoot, cfg);
    },
    onGlbCloned: (clonedScene, boneMap) => {
      customizeGlbNpc(villagerId, clonedScene, boneMap, cfg);
    },
  });

  return rig;
}
