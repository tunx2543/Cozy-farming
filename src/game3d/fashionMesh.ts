import * as THREE from 'three';
import type {
  AccessoryStyle,
  AuraStyle,
  EyewearStyle,
  HatStyle,
  OutfitStyle,
} from '../game/types';

export function disposeFashionGroup(group: THREE.Object3D): void {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m?.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
  }
}

function makeMat(
  color: string,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.6,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : undefined,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

export function buildHatFashionMesh(hatStyle: HatStyle, accentColor: string): THREE.Group | null {
  if (!hatStyle || hatStyle === 'none') return null;
  const g = new THREE.Group();
  const accentMat = makeMat(accentColor, { roughness: 0.55 });
  const goldMat = makeMat('#facc15', { roughness: 0.25, metalness: 0.72 });

  if (hatStyle === 'straw') {
    const strawMat = makeMat('#ecd074', { roughness: 0.8 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.32, 0.024, 20), strawMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.11, 18), strawMat);
    crown.position.y = 0.062;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.032, 18), accentMat);
    ribbon.position.y = 0.025;
    g.add(brim, crown, ribbon);
  } else if (hatStyle === 'lucky') {
    const luckyMat = makeMat('#eab308', { roughness: 0.45, metalness: 0.18 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.02, 18), luckyMat);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.17, 18), luckyMat);
    crown.position.y = 0.085;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.042, 0),
      makeMat('#22c55e', { emissive: '#16a34a', emissiveIntensity: 0.4, metalness: 0.3 })
    );
    star.position.set(0, 0.075, 0.145);
    g.add(brim, crown, star);
  } else if (hatStyle === 'bandana') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.178, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      accentMat
    );
    cap.position.y = -0.075;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 8, 20), makeMat('#fff7e2'));
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.045;
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 8), accentMat);
    knot.rotation.x = -Math.PI * 0.6;
    knot.position.set(0, -0.045, -0.175);
    g.add(cap, band, knot);
  } else if (hatStyle === 'beret') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 12), accentMat);
    dome.scale.set(1.08, 0.46, 1.08);
    dome.position.set(0.018, 0.02, -0.01);
    dome.rotation.z = -0.18;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 8, 20), makeMat('#292524'));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.02;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.045, 6), makeMat('#292524'));
    stem.position.set(0.02, 0.095, -0.01);
    g.add(dome, rim, stem);
  } else if (hatStyle === 'sun_visor') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      accentMat
    );
    cap.position.y = -0.04;
    const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.016, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84), makeMat('#fffbeb'));
    bill.position.set(0, -0.01, 0.06);
    bill.rotation.x = 0.08;
    const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), goldMat);
    emblem.position.set(0, 0.04, 0.15);
    g.add(cap, bill, emblem);
  } else if (hatStyle === 'flower_crown') {
    const vine = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 22), makeMat('#4d7c0f'));
    vine.rotation.x = Math.PI / 2;
    vine.position.y = -0.02;
    g.add(vine);
    const colors = ['#fb7185', '#facc15', '#f472b6', '#ffffff', '#a78bfa', '#38bdf8', '#fb7185', '#facc15'];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const flower = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.036, 0),
        makeMat(colors[i], { roughness: 0.45 })
      );
      flower.position.set(Math.sin(ang) * 0.172, -0.012, Math.cos(ang) * 0.172);
      g.add(flower);
    }
  } else if (hatStyle === 'cat_ears') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.014, 8, 20, Math.PI), makeMat('#1f2937'));
    band.position.y = -0.06;
    const outerMat = makeMat(accentColor, { roughness: 0.65 });
    const innerMat = makeMat('#fda4af', { roughness: 0.7 });
    [-0.105, 0.105].forEach((ex, idx) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.125, 4), outerMat);
      ear.position.set(ex, 0.085, 0.01);
      ear.rotation.z = idx === 0 ? 0.25 : -0.25;
      ear.rotation.y = Math.PI / 4;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 4), innerMat);
      inner.position.set(ex, 0.08, 0.022);
      inner.rotation.z = idx === 0 ? 0.25 : -0.25;
      inner.rotation.y = Math.PI / 4;
      g.add(ear, inner);
    });
    g.add(band);
  } else if (hatStyle === 'wizard') {
    const wizMat = makeMat(accentColor === '#f8fafc' ? '#4338ca' : accentColor, { roughness: 0.55 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.022, 18), wizMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 16), wizMat);
    cone.position.set(0, 0.165, -0.015);
    cone.rotation.x = -0.14;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.164, 0.036, 16), goldMat);
    band.position.y = 0.03;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.035, 0),
      makeMat('#fef08a', { emissive: '#f59e0b', emissiveIntensity: 0.8 })
    );
    star.position.set(0, 0.04, 0.162);
    g.add(brim, cone, band, star);
  } else if (hatStyle === 'crown') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.065, 12), goldMat);
    base.position.y = 0.01;
    g.add(base);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.085, 5), goldMat);
      tip.position.set(Math.sin(ang) * 0.13, 0.075, Math.cos(ang) * 0.13);
      g.add(tip);
    }
    const ruby = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      makeMat('#ef4444', { emissive: '#dc2626', emissiveIntensity: 0.5, metalness: 0.25 })
    );
    ruby.position.set(0, 0.025, 0.146);
    g.add(ruby);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return g;
}

export function buildEyewearFashionMesh(eyewear: EyewearStyle | undefined): THREE.Group | null {
  if (!eyewear || eyewear === 'none') return null;
  const g = new THREE.Group();

  if (eyewear === 'round_glasses') {
    const frameMat = makeMat('#d97706', { roughness: 0.25, metalness: 0.78 });
    const lensMat = makeMat('#bae6fd', { roughness: 0.1, transparent: true, opacity: 0.35 });
    [-0.052, 0.052].forEach((lx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0055, 8, 18), frameMat);
      rim.position.set(lx, 0, 0);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 14), lensMat);
      lens.position.set(lx, 0, -0.002);
      g.add(rim, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.006, 0.006), frameMat);
    g.add(bridge);
  } else if (eyewear === 'sunglasses') {
    const frameMat = makeMat('#0f172a', { roughness: 0.25, metalness: 0.45 });
    const glassMat = makeMat('#1e293b', { roughness: 0.12, metalness: 0.75 });
    [-0.054, 0.054].forEach((lx) => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.044, 0.012), glassMat);
      lens.position.set(lx, 0, 0);
      g.add(lens);
    });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.01, 0.014), frameMat);
    topBar.position.y = 0.022;
    g.add(topBar);
  } else if (eyewear === 'monocle') {
    const goldMat = makeMat('#facc15', { roughness: 0.2, metalness: 0.85 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 8, 18), goldMat);
    rim.position.set(0.052, 0, 0);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.035, 14),
      makeMat('#fef9c3', { transparent: true, opacity: 0.32, roughness: 0.1 })
    );
    lens.position.set(0.052, 0, -0.002);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.085, 6), goldMat);
    chain.position.set(0.086, -0.042, -0.01);
    chain.rotation.z = 0.18;
    g.add(rim, lens, chain);
  } else if (eyewear === 'star_shades') {
    const starMat = makeMat('#ec4899', { emissive: '#db2777', emissiveIntensity: 0.35, roughness: 0.22 });
    const goldMat = makeMat('#fde047', { roughness: 0.25, metalness: 0.7 });
    [-0.056, 0.056].forEach((lx) => {
      const star = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 5), starMat);
      star.rotation.x = Math.PI / 2;
      star.position.set(lx, 0, 0);
      g.add(star);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.008), goldMat);
    g.add(bridge);
  }

  return g;
}

export interface FashionAccessoryBuild {
  neckGroup?: THREE.Group;
  backGroup?: THREE.Group;
  waistGroup?: THREE.Group;
  animatedParts: THREE.Object3D[];
}

export function buildAccessoryFashionMeshes(
  accessory: AccessoryStyle,
  accentColor: string
): FashionAccessoryBuild {
  const result: FashionAccessoryBuild = { animatedParts: [] };
  if (!accessory || accessory === 'none') return result;

  const accentMat = makeMat(accentColor, { roughness: 0.62 });

  if (accessory === 'scarf') {
    const g = new THREE.Group();
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.034, 8, 18), accentMat);
    wrap.rotation.x = Math.PI / 2;
    const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.19, 0.025), accentMat);
    tail1.position.set(0.055, -0.1, 0.11);
    tail1.rotation.set(-0.22, 0, -0.12);
    const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.14, 0.022), makeMat('#fef3c7'));
    tail2.position.set(-0.025, -0.08, 0.115);
    tail2.rotation.set(-0.18, 0, 0.14);
    g.add(wrap, tail1, tail2);
    result.neckGroup = g;
  } else if (accessory === 'flower_pin') {
    const g = new THREE.Group();
    const petalMat = makeMat('#fb7185', { roughness: 0.45 });
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), makeMat('#facc15'));
    g.add(center);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 7, 5), petalMat);
      p.position.set(Math.cos(ang) * 0.028, Math.sin(ang) * 0.028, 0);
      g.add(p);
    }
    g.position.set(0.095, -0.05, 0.115);
    result.neckGroup = g;
  } else if (accessory === 'backpack') {
    const g = new THREE.Group();
    const leatherMat = makeMat('#92400e', { roughness: 0.72 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.13), leatherMat);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.09, 0.14), accentMat);
    flap.position.y = 0.1;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), makeMat('#facc15', { metalness: 0.7 }));
    buckle.position.set(0, 0.055, -0.07);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.04), makeMat('#b45309'));
    pocket.position.set(0, -0.06, -0.075);
    g.add(pack, flap, buckle, pocket);
    result.backGroup = g;
  } else if (accessory === 'ribbon_bow') {
    const g = new THREE.Group();
    const bowMat = makeMat(accentColor, { roughness: 0.48 });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bowMat);
    [-1, 1].forEach((side) => {
      const loop = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 6), bowMat);
      loop.rotation.z = side * (Math.PI / 2 - 0.18);
      loop.position.set(side * 0.09, 0.015, -0.01);
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.22, 0.018), bowMat);
      ribbon.position.set(side * 0.05, -0.12, -0.015);
      ribbon.rotation.z = side * -0.22;
      g.add(loop, ribbon);
    });
    g.add(knot);
    result.backGroup = g;
  } else if (accessory === 'cape') {
    const g = new THREE.Group();
    const capeMat = makeMat(accentColor, { roughness: 0.7, side: THREE.DoubleSide });
    const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.68, 8, 1, true, -Math.PI * 0.35, Math.PI * 0.7), capeMat);
    mantle.rotation.y = Math.PI;
    mantle.position.set(0, -0.28, -0.03);
    mantle.userData.isCape = true;
    const claspL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), makeMat('#facc15', { metalness: 0.75 }));
    claspL.position.set(-0.12, 0.06, 0.04);
    const claspR = claspL.clone();
    claspR.position.x = 0.12;
    g.add(mantle, claspL, claspR);
    result.animatedParts.push(mantle);
    result.backGroup = g;
  } else if (accessory === 'angel_wings') {
    const g = new THREE.Group();
    const featherMat = makeMat('#ffffff', {
      roughness: 0.38,
      emissive: '#e0f2fe',
      emissiveIntensity: 0.25,
    });
    [-1, 1].forEach((side) => {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.07, 0.04, -0.02);
      wingPivot.userData.wingSide = side;
      wingPivot.userData.isWing = true;
      for (let i = 0; i < 3; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28 - i * 0.04, 0.085, 0.028), featherMat);
        blade.position.set(side * (0.16 - i * 0.025), 0.1 - i * 0.09, -0.04);
        blade.rotation.z = side * (0.35 - i * 0.28);
        blade.rotation.y = side * -0.28;
        wingPivot.add(blade);
      }
      result.animatedParts.push(wingPivot);
      g.add(wingPivot);
    });
    result.backGroup = g;
  } else if (accessory === 'fairy_wings') {
    const g = new THREE.Group();
    const wingMat = makeMat('#7dd3fc', {
      roughness: 0.2,
      emissive: '#38bdf8',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const trimMat = makeMat('#f472b6', {
      emissive: '#ec4899',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    [-1, 1].forEach((side) => {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.055, 0.02, -0.02);
      wingPivot.userData.wingSide = side;
      wingPivot.userData.isWing = true;
      const upper = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), wingMat);
      upper.scale.set(1.35, 0.85, 1);
      upper.position.set(side * 0.17, 0.1, -0.04);
      upper.rotation.y = side * -0.35;
      upper.rotation.z = side * 0.32;
      const lower = new THREE.Mesh(new THREE.CircleGeometry(0.125, 10), trimMat);
      lower.scale.set(1.2, 0.8, 1);
      lower.position.set(side * 0.13, -0.08, -0.04);
      lower.rotation.y = side * -0.35;
      lower.rotation.z = side * -0.22;
      wingPivot.add(upper, lower);
      result.animatedParts.push(wingPivot);
      g.add(wingPivot);
    });
    result.backGroup = g;
  } else if (accessory === 'cat_tail') {
    const g = new THREE.Group();
    const tailPivot = new THREE.Group();
    tailPivot.userData.isTail = true;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.04, -0.14),
      new THREE.Vector3(0.04, 0.08, -0.26),
      new THREE.Vector3(0.07, 0.2, -0.28),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.024, 8, false), accentMat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), makeMat('#fffbeb'));
    tip.position.set(0.07, 0.2, -0.28);
    tailPivot.add(tail, tip);
    result.animatedParts.push(tailPivot);
    g.add(tailPivot);
    result.waistGroup = g;
  }

  return result;
}

export function buildOutfitAccentMesh(
  outfitStyle: OutfitStyle,
  accentColor: string
): { torsoGroup?: THREE.Group; waistGroup?: THREE.Group } {
  const accentMat = makeMat(accentColor, { roughness: 0.58 });
  const goldMat = makeMat('#facc15', { roughness: 0.25, metalness: 0.72 });
  const leatherMat = makeMat('#78350f', { roughness: 0.72 });

  if (outfitStyle === 'overalls') {
    const waistGroup = new THREE.Group();
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.18, 0.042, 18), leatherMat);
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.055), accentMat);
    pouch.position.set(0.155, -0.03, 0.06);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.02), goldMat);
    buckle.position.set(0, 0, 0.175);
    waistGroup.add(belt, pouch, buckle);
    return { waistGroup };
  }

  if (outfitStyle === 'tunic') {
    const waistGroup = new THREE.Group();
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.185, 0.068, 18), accentMat);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.02), accentMat);
    tailL.position.set(-0.08, -0.1, 0.165);
    tailL.rotation.z = 0.14;
    const tailR = tailL.clone();
    tailR.position.x = 0.08;
    tailR.rotation.z = -0.14;
    waistGroup.add(sash, tailL, tailR);
    return { waistGroup };
  }

  if (outfitStyle === 'vest') {
    const torsoGroup = new THREE.Group();
    [-0.1, 0.1].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.26, 0.24), accentMat);
      strap.position.set(sx, -0.02, 0.01);
      torsoGroup.add(strap);
    });
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), goldMat);
    buckle.position.set(0, -0.1, 0.14);
    torsoGroup.add(buckle);
    return { torsoGroup };
  }

  if (outfitStyle === 'explorer') {
    const torsoGroup = new THREE.Group();
    const bandolier = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.26), leatherMat);
    bandolier.rotation.z = 0.52;
    const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 10), goldMat);
    compass.rotation.x = Math.PI / 2;
    compass.position.set(0.06, -0.02, 0.135);
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), accentMat);
    badge.position.set(-0.07, 0.06, 0.135);
    torsoGroup.add(bandolier, compass, badge);
    return { torsoGroup };
  }

  if (outfitStyle === 'sakura') {
    const waistGroup = new THREE.Group();
    const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.188, 0.11, 18), accentMat);
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.028, 18), makeMat('#fbcfe8'));
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), makeMat('#f472b6'));
    bowCenter.position.set(0, 0, -0.185);
    const loopL = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.03), makeMat('#f9a8d4'));
    loopL.position.set(-0.07, 0.01, -0.185);
    loopL.rotation.z = 0.2;
    const loopR = loopL.clone();
    loopR.position.x = 0.07;
    loopR.rotation.z = -0.2;
    waistGroup.add(obi, ribbon, bowCenter, loopL, loopR);
    return { waistGroup };
  }

  // 'royal'
  const torsoGroup = new THREE.Group();
  const waistGroup = new THREE.Group();
  [-0.175, 0.175].forEach((ex) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.12), goldMat);
    ep.position.set(ex, 0.08, 0.01);
    torsoGroup.add(ep);
  });
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.34, 0.26), accentMat);
  sash.rotation.z = -0.5;
  torsoGroup.add(sash);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.182, 0.05, 18), goldMat);
  waistGroup.add(belt);
  return { torsoGroup, waistGroup };
}

export function buildAuraFashionMesh(aura: AuraStyle | undefined): THREE.Group | null {
  if (!aura || aura === 'none') return null;
  const g = new THREE.Group();
  g.userData.isFashionAura = true;

  if (aura === 'fireflies') {
    const orbMat = makeMat('#fef08a', { emissive: '#facc15', emissiveIntensity: 1.25 });
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 6), orbMat);
      orb.position.set(Math.cos(ang) * 0.56, 0.5 + (i % 3) * 0.38, Math.sin(ang) * 0.56);
      orb.userData.auraPhase = i * 0.9;
      g.add(orb);
    }
  } else if (aura === 'petals') {
    const pMat = makeMat('#f9a8d4', { emissive: '#f472b6', emissiveIntensity: 0.45, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.CircleGeometry(0.045, 5), pMat);
      petal.position.set(Math.cos(ang) * 0.58, 0.4 + (i % 4) * 0.28, Math.sin(ang) * 0.58);
      petal.rotation.set(0.6, ang, 0.4);
      petal.userData.auraPhase = i * 0.8;
      g.add(petal);
    }
  } else if (aura === 'heart_halo') {
    const hMat = makeMat('#fb7185', { emissive: '#e11d48', emissiveIntensity: 0.75 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), hMat);
      gem.scale.set(1.1, 1.1, 0.55);
      gem.position.set(Math.cos(ang) * 0.52, 0.85 + (i % 2) * 0.35, Math.sin(ang) * 0.52);
      gem.userData.auraPhase = i * 1.05;
      g.add(gem);
    }
  } else if (aura === 'starlight') {
    const ringMat = makeMat('#38bdf8', {
      emissive: '#0ea5e9',
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.56, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);

    const starMat = makeMat('#fde047', { emissive: '#f59e0b', emissiveIntensity: 1.1 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), starMat);
      star.position.set(Math.cos(ang) * 0.58, 0.55 + (i % 3) * 0.36, Math.sin(ang) * 0.58);
      star.userData.auraPhase = i * 1.1;
      g.add(star);
    }
  }

  return g;
}
