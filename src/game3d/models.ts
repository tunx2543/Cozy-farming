import * as THREE from 'three';
import type { AnimalKind, FurnitureKind, GadgetType, OreType, Season, WorldMapId } from '../game/types';
import type { TextureLibrary } from './textures';

export interface AnimalRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legs: THREE.Object3D[];
  wings?: THREE.Object3D[];
  tail?: THREE.Object3D;
  productBadge: THREE.Mesh;
  update: (delta: number, isMoving: boolean, isEating: boolean, isResting: boolean) => void;
}

export function createAnimalRig(kind: AnimalKind): AnimalRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  const legs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let tail: THREE.Object3D | undefined;

  const coat = (color: string, roughness = 0.78) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

  const eyeMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.25 });
  const noseMat = new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.72 });
  const makeEllipsoid = (radius: number, color: THREE.Material, scale: [number, number, number], segments = 20) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(12, Math.floor(segments * 0.7))), color);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  if (kind === 'cow') {
    const whiteMat = coat('#f8fafc', 0.8);
    const spotMat = coat('#27272a', 0.8);
    const snoutMat = coat('#f9a8d4', 0.7);
    const hornMat = coat('#fde68a', 0.5);

    const torso = makeEllipsoid(0.52, whiteMat, [0.72, 0.58, 1.08], 24);
    torso.position.y = 0.58;
    const spot1 = makeEllipsoid(0.22, spotMat, [1.55, 0.72, 0.78], 18);
    spot1.position.set(0, 0.69, -0.1);
    const spot2 = makeEllipsoid(0.18, spotMat, [1.55, 0.68, 0.72], 18);
    spot2.position.set(0, 0.56, 0.28);
    const udder = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), snoutMat);
    udder.position.set(0, 0.32, -0.2);

    head.position.set(0, 0.72, 0.52);
    const skull = makeEllipsoid(0.23, whiteMat, [0.9, 0.82, 0.9], 20);
    const snout = makeEllipsoid(0.13, snoutMat, [1.35, 0.72, 0.82], 18);
    snout.position.set(0, -0.08, 0.22);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), spotMat);
    earL.position.set(-0.24, 0.08, -0.05);
    const earR = earL.clone();
    earR.position.x = 0.24;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8), hornMat);
    hornL.position.set(-0.14, 0.22, 0);
    hornL.rotation.z = 0.28;
    const hornR = hornL.clone();
    hornR.position.x = 0.14;
    hornR.rotation.z = -0.28;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eL.position.set(-0.13, 0.06, 0.2);
    const eR = eL.clone();
    eR.position.x = 0.13;
    head.add(skull, snout, earL, earR, hornL, hornR, eL, eR);

    const legCoords = [
      [-0.2, 0.36, 0.34],
      [0.2, 0.36, 0.34],
      [-0.2, 0.36, -0.34],
      [0.2, 0.36, -0.34],
    ];
    legCoords.forEach(([lx, ly, lz]) => {
      const legPiv = new THREE.Group();
      legPiv.position.set(lx, ly, lz);
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.36, 8), whiteMat);
      legMesh.position.y = -0.18;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.07, 8), spotMat);
      hoof.position.y = -0.33;
      legPiv.add(legMesh, hoof);
      body.add(legPiv);
      legs.push(legPiv);
    });

    const tailPiv = new THREE.Group();
    tailPiv.position.set(0, 0.7, -0.48);
    const tailStr = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.36, 6), whiteMat);
    tailStr.position.y = -0.18;
    const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), spotMat);
    tailTuft.position.y = -0.36;
    tailPiv.add(tailStr, tailTuft);
    tail = tailPiv;

    body.add(torso, spot1, spot2, udder, head, tailPiv);
  } else if (kind === 'horse') {
    const chestnutMat = coat('#9a4e24', 0.72);
    const maneMat = coat('#29180e', 0.85);
    const saddleMat = coat('#b91c1c', 0.65);

    const torso = makeEllipsoid(0.55, chestnutMat, [0.66, 0.56, 1.08], 24);
    torso.position.y = 0.78;
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.14, 0.42), saddleMat);
    saddle.position.set(0, 0.98, 0.02);

    head.position.set(0, 1.02, 0.5);
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 6, 12), chestnutMat);
    neck.rotation.x = 0.42;
    neck.position.set(0, 0.14, 0.1);
    const mane = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.4, 5, 10), maneMat);
    mane.rotation.x = 0.42;
    mane.position.set(0, 0.19, -0.02);
    const muzzle = makeEllipsoid(0.2, chestnutMat, [0.62, 0.58, 1.05], 18);
    muzzle.rotation.x = 0.28;
    muzzle.position.set(0, 0.34, 0.34);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), chestnutMat);
    earL.position.set(-0.09, 0.46, 0.2);
    const earR = earL.clone();
    earR.position.x = 0.09;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eL.position.set(-0.11, 0.37, 0.34);
    const eR = eL.clone();
    eR.position.x = 0.11;
    head.add(neck, mane, muzzle, earL, earR, eL, eR);

    [
      [-0.19, 0.56, 0.38],
      [0.19, 0.56, 0.38],
      [-0.19, 0.56, -0.4],
      [0.19, 0.56, -0.4],
    ].forEach(([lx, ly, lz]) => {
      const legPiv = new THREE.Group();
      legPiv.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.54, 8), chestnutMat);
      leg.position.y = -0.27;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.08, 8), maneMat);
      hoof.position.y = -0.52;
      legPiv.add(leg, hoof);
      body.add(legPiv);
      legs.push(legPiv);
    });

    const tailPiv = new THREE.Group();
    tailPiv.position.set(0, 0.88, -0.54);
    const tailHair = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 8), maneMat);
    tailHair.rotation.x = Math.PI + 0.25;
    tailHair.position.set(0, -0.24, -0.06);
    tailPiv.add(tailHair);
    tail = tailPiv;
    body.add(torso, saddle, head, tailPiv);
  } else if (kind === 'sheep') {
    const woolMat = coat('#fef9ee', 0.95);
    const faceMat = coat('#3f3f46', 0.75);
    const puffCoords = [
      [0, 0.5, 0, 0.36],
      [-0.14, 0.52, 0.18, 0.24],
      [0.14, 0.52, 0.18, 0.24],
      [-0.14, 0.52, -0.18, 0.24],
      [0.14, 0.52, -0.18, 0.24],
      [0, 0.56, -0.22, 0.24],
    ];
    puffCoords.forEach(([px, py, pz, r]) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), woolMat);
      puff.position.set(px, py, pz);
      body.add(puff);
    });

    head.position.set(0, 0.58, 0.36);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), faceMat);
    const fleeceCap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), woolMat);
    fleeceCap.position.set(0, 0.12, -0.02);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.05), faceMat);
    earL.position.set(-0.18, 0.03, 0);
    const earR = earL.clone();
    earR.position.x = 0.18;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
    eL.position.set(-0.08, 0.04, 0.15);
    const eR = eL.clone();
    eR.position.x = 0.08;
    head.add(skull, fleeceCap, earL, earR, eL, eR);

    [
      [-0.15, 0.3, 0.18],
      [0.15, 0.3, 0.18],
      [-0.15, 0.3, -0.18],
      [0.15, 0.3, -0.18],
    ].forEach(([lx, ly, lz]) => {
      const legPiv = new THREE.Group();
      legPiv.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.3, 8), faceMat);
      leg.position.y = -0.15;
      legPiv.add(leg);
      body.add(legPiv);
      legs.push(legPiv);
    });
    body.add(head);
  } else if (kind === 'pig') {
    const pinkMat = coat('#f9a8d4', 0.72);
    const snoutMat = coat('#f472b6', 0.65);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), pinkMat);
    torso.scale.set(0.95, 0.85, 1.32);
    torso.position.y = 0.42;

    head.position.set(0, 0.48, 0.42);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), pinkMat);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.1, 12), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.21);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 6), pinkMat);
    earL.position.set(-0.14, 0.18, 0.03);
    earL.rotation.z = 0.35;
    const earR = earL.clone();
    earR.position.x = 0.14;
    earR.rotation.z = -0.35;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
    eL.position.set(-0.1, 0.06, 0.18);
    const eR = eL.clone();
    eR.position.x = 0.1;
    head.add(skull, snout, earL, earR, eL, eR);

    [
      [-0.16, 0.24, 0.2],
      [0.16, 0.24, 0.2],
      [-0.16, 0.24, -0.2],
      [0.16, 0.24, -0.2],
    ].forEach(([lx, ly, lz]) => {
      const legPiv = new THREE.Group();
      legPiv.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.24, 8), pinkMat);
      leg.position.y = -0.12;
      legPiv.add(leg);
      body.add(legPiv);
      legs.push(legPiv);
    });
    const tailPiv = new THREE.Group();
    tailPiv.position.set(0, 0.46, -0.45);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 6, 10), snoutMat);
    tailPiv.add(curl);
    tail = tailPiv;
    body.add(torso, head, tailPiv);
  } else if (kind === 'chicken' || kind === 'duck') {
    const featherMat = coat(kind === 'chicken' ? '#fffbeb' : '#fef3c7', 0.8);
    const beakMat = coat('#f59e0b', 0.55);
    const combMat = coat('#ef4444', 0.6);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), featherMat);
    torso.scale.set(0.95, 0.9, 1.25);
    torso.position.y = 0.28;

    const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), featherMat);
    wingL.scale.set(0.35, 0.75, 1.1);
    wingL.position.set(-0.18, 0.3, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.18;
    wings.push(wingL, wingR);

    head.position.set(0, 0.42, 0.18);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), featherMat);
    const beak = new THREE.Mesh(
      kind === 'duck' ? new THREE.BoxGeometry(0.1, 0.04, 0.14) : new THREE.ConeGeometry(0.045, 0.1, 8),
      beakMat
    );
    if (kind === 'chicken') beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.13);
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
    eL.position.set(-0.07, 0.03, 0.09);
    const eR = eL.clone();
    eR.position.x = 0.07;
    head.add(skull, beak, eL, eR);
    if (kind === 'chicken') {
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.12), combMat);
      comb.position.set(0, 0.12, 0.02);
      head.add(comb);
    }

    [-0.08, 0.08].forEach((lx) => {
      const legPiv = new THREE.Group();
      legPiv.position.set(lx, 0.14, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), beakMat);
      leg.position.y = -0.07;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.1), beakMat);
      foot.position.set(0, -0.13, 0.03);
      legPiv.add(leg, foot);
      body.add(legPiv);
      legs.push(legPiv);
    });
    body.add(torso, wingL, wingR, head);
  } else if (kind === 'rabbit') {
    const furMat = coat('#f5f5f4', 0.88);
    const earInnerMat = coat('#fbcfe8', 0.7);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), furMat);
    torso.scale.set(0.9, 0.85, 1.25);
    torso.position.y = 0.22;

    head.position.set(0, 0.34, 0.2);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), furMat);
    const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 4, 6), furMat);
    earL.position.set(-0.06, 0.2, -0.02);
    earL.rotation.z = 0.14;
    const earR = earL.clone();
    earR.position.x = 0.06;
    earR.rotation.z = -0.14;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), earInnerMat);
    nose.position.set(0, -0.02, 0.14);
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eL.position.set(-0.07, 0.04, 0.11);
    const eR = eL.clone();
    eR.position.x = 0.07;
    head.add(skull, earL, earR, nose, eL, eR);

    const puffTail = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), furMat);
    puffTail.position.set(0, 0.22, -0.26);
    tail = puffTail;

    [-0.1, 0.1].forEach((lx) => {
      const legPiv = new THREE.Group();
      legPiv.position.set(lx, 0.12, 0.08);
      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.14), furMat);
      paw.position.y = -0.06;
      legPiv.add(paw);
      body.add(legPiv);
      legs.push(legPiv);
    });
    body.add(torso, head, puffTail);
  } else {
    // Dog (Shiba) or Cat
    const isDog = kind === 'dog';
    const furMat = coat(isDog ? '#e08d3c' : '#f59e0b', 0.8);
    const creamMat = coat('#fef3c7', 0.82);
    const collarMat = coat(isDog ? '#dc2626' : '#0284c7', 0.55);

    const torso = makeEllipsoid(0.3, furMat, [0.72, 0.66, 1.05], 20);
    torso.position.y = 0.34;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), collarMat);
    collar.position.set(0, 0.42, 0.24);
    collar.rotation.x = Math.PI / 3;

    head.position.set(0, 0.5, 0.28);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), furMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.14), creamMat);
    snout.position.set(0, -0.04, 0.16);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    nose.position.set(0, -0.01, 0.23);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 6), furMat);
    earL.position.set(-0.11, 0.17, 0);
    const earR = earL.clone();
    earR.position.x = 0.11;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
    eL.position.set(-0.08, 0.05, 0.15);
    const eR = eL.clone();
    eR.position.x = 0.08;
    head.add(skull, snout, nose, earL, earR, eL, eR);

    [
      [-0.1, 0.22, 0.18],
      [0.1, 0.22, 0.18],
      [-0.1, 0.22, -0.18],
      [0.1, 0.22, -0.18],
    ].forEach(([lx, ly, lz]) => {
      const legPiv = new THREE.Group();
      legPiv.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.22, 8), creamMat);
      leg.position.y = -0.11;
      legPiv.add(leg);
      body.add(legPiv);
      legs.push(legPiv);
    });

    const tailPiv = new THREE.Group();
    tailPiv.position.set(0, 0.44, -0.27);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 6), furMat);
    tailMesh.rotation.x = -0.6;
    tailMesh.position.set(0, 0.1, -0.08);
    tailPiv.add(tailMesh);
    tail = tailPiv;
    body.add(torso, collar, head, tailPiv);
  }

  // Soft organic anatomy accents keep the farm animals from reading as block-built toys.
  if (kind === 'cow') {
    const nostrilL = makeEllipsoid(0.018, noseMat, [1, 1, 0.55], 10);
    nostrilL.position.set(-0.065, -0.08, 0.33);
    const nostrilR = nostrilL.clone();
    nostrilR.position.x = 0.065;
    head.add(nostrilL, nostrilR);
    const dewlap = makeEllipsoid(0.09, coat('#f9a8d4', 0.7), [0.72, 1.15, 0.65], 14);
    dewlap.position.set(0, -0.2, 0.08);
    head.add(dewlap);
  } else if (kind === 'horse') {
    const blaze = makeEllipsoid(0.055, coat('#f5e9d8', 0.9), [0.48, 1.45, 0.48], 14);
    blaze.position.set(0, 0.2, 0.49);
    head.add(blaze);
    const cheekL = makeEllipsoid(0.11, coat('#8b5e3c', 0.82), [0.78, 0.85, 0.7], 16);
    cheekL.position.set(-0.13, 0.04, 0.16);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.13;
    head.add(cheekL, cheekR);
  } else if (kind === 'pig') {
    const nostrilL = makeEllipsoid(0.022, noseMat, [0.75, 1, 0.45], 10);
    nostrilL.position.set(-0.045, -0.04, 0.27);
    const nostrilR = nostrilL.clone();
    nostrilR.position.x = 0.045;
    head.add(nostrilL, nostrilR);
  } else if (kind === 'chicken' || kind === 'duck') {
    const breast = makeEllipsoid(0.12, coat('#fff7e6', 0.82), [0.9, 0.92, 0.72], 16);
    breast.position.set(0, 0.2, 0.14);
    body.add(breast);
  }

  body.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // Floating product-ready indicator gem
  const badge = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#f59e0b',
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.3,
    })
  );
  badge.position.set(0, kind === 'horse' || kind === 'cow' ? 1.55 : 0.95, 0);
  badge.visible = false;

  root.add(body, badge);

  let phase = Math.random() * 10;
  return {
    root,
    body,
    head,
    legs,
    wings,
    tail,
    productBadge: badge,
    update(delta: number, isMoving: boolean, isEating: boolean, isResting: boolean) {
      phase += delta * (isMoving ? 9 : 2.6);
      if (badge.visible) {
        badge.rotation.y += delta * 2.4;
        badge.position.y = (kind === 'horse' || kind === 'cow' ? 1.55 : 0.95) + Math.sin(phase) * 0.06;
      }

      if (isResting) {
        body.position.y = THREE.MathUtils.damp(body.position.y, -0.14, 6, delta);
        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, 0.25, 4, delta);
        legs.forEach((l) => {
          l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 6, delta);
        });
      } else {
        body.position.y = THREE.MathUtils.damp(body.position.y, isMoving ? Math.abs(Math.sin(phase)) * 0.05 : 0, 10, delta);
        if (isMoving) {
          legs.forEach((l, idx) => {
            const sign = idx % 2 === 0 ? 1 : -1;
            const pair = idx < 2 ? 1 : -1;
            l.rotation.x = Math.sin(phase) * 0.45 * sign * pair;
          });
          head.rotation.x = Math.sin(phase * 2) * 0.06;
          wings.forEach((w, idx) => {
            w.rotation.z = (idx === 0 ? -1 : 1) * (0.1 + Math.abs(Math.sin(phase)) * 0.25);
          });
        } else {
          legs.forEach((l) => {
            l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 8, delta);
          });
          wings.forEach((w) => {
            w.rotation.z = THREE.MathUtils.damp(w.rotation.z, 0, 8, delta);
          });
          head.rotation.x = isEating
            ? 0.48 + Math.sin(phase * 3) * 0.14
            : Math.sin(phase * 0.7) * 0.06;
        }
      }
      if (tail) {
        tail.rotation.y = Math.sin(phase * 2.2) * 0.32;
      }
    },
  };
}

export interface BuildingModelHandle {
  group: THREE.Group;
  doorPivot?: THREE.Group;
  windmillBlades?: THREE.Group;
  waterJet?: THREE.Mesh;
  windowMats: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
}

export function createBuildingModel(
  buildingId: string,
  tex: TextureLibrary,
  isSoftwareGl = false
): BuildingModelHandle {
  const group = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];

  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#8f592d'), roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#523018'), roughness: 0.75 });
  const plasterMat = new THREE.MeshStandardMaterial({ map: tex.getPlaster('#f6ebd4'), roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), roughness: 0.9 });

  const makeWindow = (w = 0.65, h = 0.7) => {
    const winMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#fbbf24',
      emissiveIntensity: 0.15,
      roughness: 0.2,
      metalness: 0.15,
    });
    windowMats.push(winMat);
    const frame = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), winMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.07, 0.12), darkWoodMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, h + 0.08, 0.12), darkWoodMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.08, 0.18), darkWoodMat);
    sill.position.y = -h * 0.5 - 0.03;
    frame.add(glass, crossH, crossV, sill);
    return frame;
  };

  if (buildingId === 'farmhouse') {
    const roofMat = new THREE.MeshStandardMaterial({ map: tex.getRoof('#c94d34'), roughness: 0.7 });
    const trimTimberMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#683f22'), roughness: 0.78 });

    // Foundation & Walls (fits ~4x3 tiles -> 7.2 x 5.4 world units, tile=2)
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.48, 5.1), stoneMat);
    base.position.y = 0.24;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.75, 4.6), plasterMat);
    walls.position.y = 1.82;

    // Timber corner pillars & half-timbered gable wall framing
    [
      [-3.18, 1.82, 2.28],
      [3.18, 1.82, 2.28],
      [-3.18, 1.82, -2.28],
      [3.18, 1.82, -2.28],
    ].forEach(([px, py, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.82, 0.24), darkWoodMat);
      post.position.set(px, py, pz);
      group.add(post);
    });
    [-1, 1].forEach((side) => {
      const sideGableBrace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), trimTimberMat);
      sideGableBrace.position.set(side * 3.22, 1.82, 0);
      const sideHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 4.62), trimTimberMat);
      sideHoriz.position.set(side * 3.22, 1.9, 0);
      group.add(sideGableBrace, sideHoriz);
    });

    // Extruded pitched gable roof
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-3.72, 0);
    gableShape.lineTo(3.72, 0);
    gableShape.lineTo(0, 2.25);
    gableShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(gableShape, {
      depth: 5.3,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
    });
    roofGeo.translate(0, 3.12, -2.65);
    const roof = new THREE.Mesh(roofGeo, roofMat);

    // Twin front roof dormer windows with terracotta gable caps
    const dormerShape = new THREE.Shape();
    dormerShape.moveTo(-0.62, 0);
    dormerShape.lineTo(0.62, 0);
    dormerShape.lineTo(0, 0.48);
    dormerShape.closePath();
    const dormerRoofGeo = new THREE.ExtrudeGeometry(dormerShape, {
      depth: 1.05,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    [-1.65, 1.65].forEach((dx) => {
      const dBody = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.85, 0.95), plasterMat);
      dBody.position.set(dx, 3.92, 1.48);
      const dRoof = new THREE.Mesh(dormerRoofGeo, roofMat);
      dRoof.position.set(dx, 4.32, 0.96);
      const dWin = makeWindow(0.55, 0.52);
      dWin.position.set(dx, 3.94, 1.98);
      group.add(dBody, dRoof, dWin);
    });

    // Chimney + terracotta chimney pot
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.35, 0.8), stoneMat);
    chimney.position.set(-2.05, 4.45, -0.85);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 0.98), stoneMat);
    chimneyCap.position.set(-2.05, 5.62, -0.85);
    const chimneyPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.78 })
    );
    chimneyPot.position.set(-2.05, 5.84, -0.85);

    // Timber Porch, Steps, Pillars & Porch Overhang Rooflet
    const porch = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.24, 1.55), woodMat);
    porch.position.set(0, 0.26, 2.86);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.65), woodMat);
    step.position.set(0, 0.08, 3.74);
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.14, 1.55), roofMat);
    porchRoof.position.set(0, 2.68, 2.95);
    porchRoof.rotation.x = 0.24;
    [-1.4, 1.4].forEach((px) => {
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), stoneMat);
      pBase.position.set(px, 0.5, 3.45);
      const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.05, 0.18), darkWoodMat);
      pCol.position.set(px, 1.62, 3.45);
      group.add(pBase, pCol);
    });

    // Hinged animated front door (left hinge at x = -0.58)
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.1, 0.22), darkWoodMat);
    doorFrame.position.set(0, 1.35, 2.3);
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.58, 0.42, 2.35);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.92, 0.1), woodMat);
    doorLeaf.position.set(0.58, 0.96, 0);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8, roughness: 0.25 })
    );
    knob.position.set(1.02, 0.95, 0.07);
    doorPivot.add(doorLeaf, knob);

    // Front & side windows with blooming flower boxes
    const winL = makeWindow(0.85, 0.85);
    winL.position.set(-1.95, 1.85, 2.33);
    const winR = makeWindow(0.85, 0.85);
    winR.position.set(1.95, 1.85, 2.33);
    const bloomColors = ['#f43f5e', '#facc15', '#f9a8d4', '#fb923c'];
    [-1.95, 1.95].forEach((fx) => {
      const fBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.3), woodMat);
      fBox.position.set(fx, 1.26, 2.44);
      const fLeaves = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.18, 0.24),
        new THREE.MeshStandardMaterial({ color: '#38a13c', roughness: 0.82 })
      );
      fLeaves.position.set(fx, 1.4, 2.44);
      group.add(fBox, fLeaves);
      for (let b = 0; b < 4; b++) {
        const bl = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 7, 6),
          new THREE.MeshStandardMaterial({ color: bloomColors[b], roughness: 0.5 })
        );
        bl.position.set(fx - 0.32 + b * 0.21, 1.5, 2.46 + (b % 2) * 0.04);
        group.add(bl);
      }
    });

    // Porch Lantern
    const lanternGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.18),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.85 })
    );
    lanternGlass.position.set(0.95, 2.15, 2.52);

    group.add(
      base,
      walls,
      roof,
      chimney,
      chimneyCap,
      chimneyPot,
      porch,
      step,
      porchRoof,
      doorFrame,
      doorPivot,
      winL,
      winR,
      lanternGlass
    );
    if (!isSoftwareGl) {
      const pLight = new THREE.PointLight('#fbbf24', 0.85, 9, 1.8);
      pLight.position.set(0.95, 2.1, 2.95);
      lanternLights.push(pLight);
      group.add(pLight);
    }

    group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { group, doorPivot, windowMats, lanternLights };
  }

  if (buildingId === 'barn') {
    const redMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#b93829'), roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#faf5eb', roughness: 0.72 });
    const roofMat = new THREE.MeshStandardMaterial({ map: tex.getRoof('#57534e'), roughness: 0.78 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 5.0), stoneMat);
    base.position.y = 0.175;
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.9, 4.6), redMat);
    body.position.y = 1.75;

    const gable = new THREE.Shape();
    gable.moveTo(-3.58, 0);
    gable.lineTo(-2.35, 1.62);
    gable.lineTo(0, 2.38);
    gable.lineTo(2.35, 1.62);
    gable.lineTo(3.58, 0);
    gable.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: 5.05, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 });
    roofGeo.translate(0, 3.18, -2.52);
    const roof = new THREE.Mesh(roofGeo, roofMat);

    // Double white X-braced barn doors
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.34, 2.18, 0.18), trimMat);
    doorFrame.position.set(0, 1.32, 2.28);
    const doorInner = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.96, 0.22), darkWoodMat);
    doorInner.position.set(0, 1.26, 2.29);
    [-0.52, 0.52].forEach((dx) => {
      const diag1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.06), trimMat);
      diag1.position.set(dx, 1.26, 2.41);
      diag1.rotation.z = 0.48;
      const diag2 = diag1.clone();
      diag2.rotation.z = -0.48;
      group.add(diag1, diag2);
    });

    // Hayloft window + pulley beam + roof cupola
    const loftWin = makeWindow(0.86, 0.74);
    loftWin.position.set(0, 3.85, 2.46);
    const pulleyBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.85), darkWoodMat);
    pulleyBeam.position.set(0, 4.92, 2.68);
    const cupolaBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.9), trimMat);
    cupolaBase.position.set(0, 5.72, 0);
    const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.56, 4), roofMat);
    cupolaRoof.rotation.y = Math.PI / 4;
    cupolaRoof.position.set(0, 6.32, 0);

    // Cozy side wooden lean-to shelter + hay bale
    const leanRoof = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 3.2), roofMat);
    leanRoof.position.set(-3.72, 2.02, 0);
    leanRoof.rotation.z = 0.34;
    [-1.35, 1.35].forEach((lz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.14), darkWoodMat);
      post.position.set(-4.15, 0.92, lz);
      group.add(post);
    });
    const hayBale = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.68, 10),
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.92 })
    );
    hayBale.rotation.x = Math.PI / 2;
    hayBale.position.set(-3.75, 0.38, 0.45);

    group.add(base, body, roof, doorFrame, doorInner, loftWin, pulleyBeam, cupolaBase, cupolaRoof, leanRoof, hayBale);
  } else if (buildingId === 'shop') {
    const wallMat = new THREE.MeshStandardMaterial({ map: tex.getPlaster('#fef3c7'), roughness: 0.82 });
    const roofMat = new THREE.MeshStandardMaterial({ map: tex.getRoof('#c94d34'), roughness: 0.72 });
    const awningMat = new THREE.MeshStandardMaterial({
      map: tex.getStripedAwning('#dc2626', '#fff7ed'),
      roughness: 0.68,
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.38, 5.0), stoneMat);
    base.position.y = 0.19;
    const body = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.8, 4.6), wallMat);
    body.position.y = 1.72;

    const gable = new THREE.Shape();
    gable.moveTo(-4.48, 0);
    gable.lineTo(4.48, 0);
    gable.lineTo(0, 2.05);
    gable.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: 5.15, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07 });
    roofGeo.translate(0, 3.1, -2.57);
    const roof = new THREE.Mesh(roofGeo, roofMat);

    // Pitched dormer window centered above sign
    const dBody = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.9, 1.05), wallMat);
    dBody.position.set(0, 4.05, 1.4);
    const dCap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.65, 4), roofMat);
    dCap.rotation.y = Math.PI / 4;
    dCap.position.set(0, 4.78, 1.4);
    const dWin = makeWindow(0.72, 0.56);
    dWin.position.set(0, 4.05, 1.94);

    // Striped red & cream shop awning + timber brackets
    const awning = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.14, 1.38), awningMat);
    awning.position.set(0, 2.48, 2.86);
    awning.rotation.x = 0.24;
    const awningValence = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.2, 0.1), awningMat);
    awningValence.position.set(0, 2.24, 3.5);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.78, 0.76), woodMat);
    counter.position.set(-1.6, 0.66, 2.66);

    // Produce baskets & crates displayed along front counter
    const appleBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.24, 9), woodMat);
    appleBasket.position.set(-2.5, 1.15, 2.68);
    const redApples = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.45 })
    );
    redApples.position.set(-2.5, 1.28, 2.68);
    const citrusBasket = appleBasket.clone();
    citrusBasket.position.x = -1.6;
    const oranges = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 })
    );
    oranges.position.set(-1.6, 1.28, 2.68);
    const vegCrate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.52), woodMat);
    vegCrate.position.set(-0.75, 1.22, 2.68);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.05, 0.16), darkWoodMat);
    door.position.set(1.7, 1.32, 2.3);
    const w1 = makeWindow(1.25, 0.92);
    w1.position.set(-1.6, 1.78, 2.32);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.66, 0.16),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.48 })
    );
    sign.position.set(0, 3.42, 2.55);

    group.add(
      base,
      body,
      roof,
      dBody,
      dCap,
      dWin,
      awning,
      awningValence,
      counter,
      appleBasket,
      redApples,
      citrusBasket,
      oranges,
      vegCrate,
      door,
      w1,
      sign
    );
  } else if (buildingId === 'windmill') {
    const towerMat = new THREE.MeshStandardMaterial({ map: tex.getPlaster('#f5ecd8'), roughness: 0.8 });
    const roofMat = new THREE.MeshStandardMaterial({ map: tex.getRoof('#b45309'), roughness: 0.68 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.55, roughness: 0.35 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.54, 1.82, 0.65, 14), stoneMat);
    base.position.y = 0.325;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.54, 4.45, 14), towerMat);
    tower.position.y = 2.82;
    // Timber belt rings + mid-level wooden balcony
    [1.8, 3.35, 4.95].forEach((ry, idx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.42 - idx * 0.14, 0.06, 6, 16), darkWoodMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      group.add(ring);
    });
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.56, 0.14, 14), woodMat);
    balcony.position.y = 2.48;
    const railRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.04, 6, 16), darkWoodMat);
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = 2.95;

    const coneRoof = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.68, 14), roofMat);
    coneRoof.position.y = 5.78;
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.72, 6), brassMat);
    finial.position.y = 6.85;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.42, 0.25), darkWoodMat);
    door.position.set(0, 1.0, 1.42);
    const grainSack = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: '#e6c280', roughness: 0.9 })
    );
    grainSack.scale.set(1.1, 0.9, 0.95);
    grainSack.position.set(0.85, 0.26, 1.58);

    // 4-blade rotating framed lattice windmill hub
    const bladesPivot = new THREE.Group();
    bladesPivot.position.set(0, 4.42, 1.36);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 10), darkWoodMat);
    hub.rotation.x = Math.PI / 2;
    bladesPivot.add(hub);

    const sailMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.82 });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.38, 0.08), darkWoodMat);
      spar.position.y = 1.18;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.78, 0.035), sailMat);
      sail.position.set(0.28, 1.38, 0.02);
      const outerEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.82, 0.06), darkWoodMat);
      outerEdge.position.set(0.56, 1.38, 0.02);
      for (let r = 0; r < 4; r++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.055), darkWoodMat);
        rib.position.set(0.28, 0.68 + r * 0.46, 0.03);
        arm.add(rib);
      }
      arm.add(spar, sail, outerEdge);
      bladesPivot.add(arm);
    }

    group.add(base, tower, balcony, railRing, coneRoof, finial, door, grainSack, bladesPivot);
    group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { group, windmillBlades: bladesPivot, windowMats, lanternLights };
  } else if (buildingId === 'guild_market') {
    const roofMat = new THREE.MeshStandardMaterial({ map: tex.getRoof('#1d4ed8'), roughness: 0.7 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 3.6), stoneMat);
    floor.position.y = 0.14;
    [
      [-2.4, 1.4, 1.45],
      [2.4, 1.4, 1.45],
      [-2.4, 1.4, -1.45],
      [2.4, 1.4, -1.45],
    ].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 8), darkWoodMat);
      p.position.set(px, py, pz);
      group.add(p);
    });
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.6, 4), roofMat);
    canopy.rotation.y = Math.PI / 4;
    canopy.position.y = 3.4;
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 0.18), woodMat);
    board.position.set(0, 1.45, 0);
    const notice = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.22), plasterMat);
    notice.position.set(0, 1.48, 0);
    group.add(floor, canopy, board, notice);
  } else if (buildingId === 'fountain') {
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.85,
    });
    const basinPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.75, 0),
      new THREE.Vector2(1.85, 0.45),
      new THREE.Vector2(1.55, 0.48),
      new THREE.Vector2(1.45, 0.2),
      new THREE.Vector2(0, 0.2),
    ];
    const basin = new THREE.Mesh(new THREE.LatheGeometry(basinPts, 20), stoneMat);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.22, 20), waterMat);
    water.position.y = 0.25;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.35, 12), stoneMat);
    pillar.position.y = 0.85;
    const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.25, 0.32, 16), stoneMat);
    upperBowl.position.y = 1.55;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), stoneMat);
    finial.position.y = 1.85;
    const waterJet = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.65, 12), waterMat);
    waterJet.position.y = 2.15;
    group.add(basin, water, pillar, upperBowl, finial, waterJet);
    group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { group, waterJet, windowMats, lanternLights };
  } else if (buildingId === 'shipping_bin') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 1.05), woodMat);
    chest.position.y = 0.425;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.22, 1.14), darkWoodMat);
    lid.position.y = 0.94;
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.92, 1.16),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.7, roughness: 0.35 })
    );
    strap.position.set(-0.4, 0.55, 0);
    const strap2 = strap.clone();
    strap2.position.x = 0.4;
    group.add(chest, lid, strap, strap2);
  }

  // Architectural finishing pass: timber framing, roof ridge caps and warm entry lights.
  // These details are attached to the existing building meshes, preserving collision bounds.
  const addTrim = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.z = rz;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  if (buildingId === 'farmhouse' || buildingId === 'barn' || buildingId === 'shop') {
    const trimMaterial = new THREE.MeshStandardMaterial({ map: tex.getWood('#684326'), roughness: 0.82 });
    const lightMaterial = new THREE.MeshStandardMaterial({
      color: '#fff1b8',
      emissive: '#f59e0b',
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    const width = buildingId === 'shop' ? 8.2 : 6.4;
    const wallHeight = buildingId === 'barn' ? 2.9 : 2.7;
    // Corner posts and lower/upper facade rails create a readable timber-frame silhouette.
    [-width / 2 + 0.16, width / 2 - 0.16].forEach((x) => {
      addTrim(new THREE.BoxGeometry(0.18, wallHeight, 0.16), trimMaterial, x, 1.72, 2.34);
    });
    [0.48, wallHeight + 0.32].forEach((y) => {
      addTrim(new THREE.BoxGeometry(width, 0.13, 0.18), trimMaterial, 0, y, 2.36);
    });
    // Roof ridge beam and eave fascia add depth to the existing pitched roofs.
    if (buildingId !== 'shop') {
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.25, 10), trimMaterial);
      ridge.rotation.x = Math.PI / 2;
      ridge.position.set(0, 5.24, 0);
      group.add(ridge);
      [-3.48, 3.48].forEach((x) => {
        addTrim(new THREE.BoxGeometry(0.16, 0.18, 5.35), trimMaterial, x, 3.18, 0);
      });
    } else {
      [-4.35, 4.35].forEach((x) => {
        addTrim(new THREE.BoxGeometry(0.14, 0.16, 5.2), trimMaterial, x, 3.12, 0);
      });
    }
    // Small warm wall lanterns flank the entry and make the facade feel inhabited.
    const lanternX = buildingId === 'shop' ? 2.65 : 1.28;
    [-1, 1].forEach((side) => {
      addTrim(new THREE.BoxGeometry(0.12, 0.34, 0.12), trimMaterial, lanternX * side, 2.0, 2.48);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), lightMaterial);
      lamp.position.set(lanternX * side, 1.86, 2.58);
      group.add(lamp);
    });
    // Roof-end decorative timber braces.
    if (buildingId === 'farmhouse' || buildingId === 'barn') {
      [-2.05, 2.05].forEach((x) => {
        addTrim(new THREE.BoxGeometry(0.12, 0.82, 0.14), trimMaterial, x, 3.38, 2.38, x < 0 ? -0.48 : 0.48);
      });
    }
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group, windowMats, lanternLights };
}

export function createTreeModel(
  variant: 'oak' | 'pine' | 'maple' | 'sakura' | 'palm' | 'apple',
  season: Season,
  tex: TextureLibrary,
  fruitReady = false
): THREE.Group {
  const group = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    map: tex.getBark(variant === 'palm' ? '#8c6239' : '#633e22'),
    roughness: 0.88,
  });
  const addMesh = (mesh: THREE.Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Flared root buttresses grounding the tree cleanly into soil
  if (variant !== 'palm') {
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + 0.35;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 6), barkMat);
      root.rotation.z = Math.cos(a) * 0.55;
      root.rotation.x = Math.sin(a) * 0.55;
      addMesh(root, Math.cos(a) * 0.24, 0.2, Math.sin(a) * 0.24);
    }
  }

  if (variant === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 2.25, 12), barkMat);
    addMesh(trunk, 0, 1.12, 0);
    const leafHex = season === 'winter' ? '#dbeafe' : '#24663a';
    const topLeafHex = season === 'winter' ? '#eff6ff' : '#35884a';
    const leafMat = new THREE.MeshStandardMaterial({ map: tex.getFoliage(leafHex), roughness: 0.88 });
    const topLeafMat = new THREE.MeshStandardMaterial({ map: tex.getFoliage(topLeafHex), roughness: 0.82 });
    [
      { y: 1.55, r: 1.36, h: 1.72 },
      { y: 2.35, r: 1.12, h: 1.58 },
      { y: 3.12, r: 0.86, h: 1.44 },
      { y: 3.8, r: 0.58, h: 1.2 },
      { y: 4.35, r: 0.34, h: 0.86 },
    ].forEach((tier, index) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 14, 3), index >= 3 ? topLeafMat : leafMat);
      cone.rotation.y = index * 0.42;
      addMesh(cone, 0, tier.y, 0);
    });
  } else if (variant === 'palm') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.12, 1.35, 0.04),
      new THREE.Vector3(0.32, 2.9, 0.1),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.2, 10, false), barkMat);
    addMesh(trunk, 0, 0, 0);
    const crown = new THREE.Vector3(0.32, 2.9, 0.1);
    const leafMat = new THREE.MeshStandardMaterial({ map: tex.getFoliage('#2ea04e'), roughness: 0.75, side: THREE.DoubleSide });
    const cocoMat = new THREE.MeshStandardMaterial({ color: '#5c3a1e', roughness: 0.72 });
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2;
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), cocoMat);
      addMesh(coco, crown.x + Math.cos(ca) * 0.22, crown.y - 0.12, crown.z + Math.sin(ca) * 0.22);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const end = new THREE.Vector3(crown.x + Math.cos(a) * 1.65, 2.25 + Math.sin(i * 1.7) * 0.2, crown.z + Math.sin(a) * 1.65);
      const curveLeaf = new THREE.QuadraticBezierCurve3(
        crown,
        new THREE.Vector3(crown.x + Math.cos(a) * 1.0, 3.8, crown.z + Math.sin(a) * 1.0),
        end
      );
      const frond = new THREE.Mesh(new THREE.TubeGeometry(curveLeaf, 14, 0.045, 6, false), leafMat);
      addMesh(frond, 0, 0, 0);
      for (let j = 1; j <= 6; j++) {
        const t = j / 7;
        const p = curveLeaf.getPoint(t);
        const leaflet = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.68, 5), leafMat);
        leaflet.rotation.z = Math.cos(a) * 0.74 + 0.36;
        leaflet.rotation.x = Math.sin(a) * 0.74;
        addMesh(leaflet, p.x, p.y, p.z);
      }
    }
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 2.1, 12), barkMat);
    addMesh(trunk, 0, 1.05, 0);
    const branchAngles = [0.4, 2.1, 3.8, 5.4];
    branchAngles.forEach((a, i) => {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 1.2, 8), barkMat);
      const bx = Math.cos(a) * 0.38;
      const by = 1.85 + (i % 2) * 0.22;
      const bz = Math.sin(a) * 0.38;
      branch.rotation.z = Math.cos(a) * 0.72;
      branch.rotation.x = Math.sin(a) * 0.72;
      addMesh(branch, bx, by, bz);
    });
    let leafColor = '#4ca638';
    let highlightColor = '#74c64b';
    if (variant === 'sakura') {
      leafColor = '#f49ac1';
      highlightColor = '#ffc8e0';
    } else if (variant === 'maple' || season === 'autumn') {
      leafColor = '#d97706';
      highlightColor = '#f59e0b';
    } else if (season === 'winter') {
      leafColor = '#bfdbfe';
      highlightColor = '#e0f2fe';
    }
    const leafMat = new THREE.MeshStandardMaterial({ map: tex.getFoliage(leafColor), roughness: 0.82 });
    const topMat = new THREE.MeshStandardMaterial({ map: tex.getFoliage(highlightColor), roughness: 0.78 });
    const crownShape = [
      [0, 3.05, 0, 1.12], [-0.74, 2.74, 0.28, 0.8], [0.74, 2.74, -0.28, 0.82],
      [0.12, 2.84, 0.74, 0.78], [-0.18, 2.88, -0.74, 0.76],
      [-0.5, 3.4, -0.32, 0.72], [0.5, 3.44, 0.34, 0.74],
      [0.05, 3.78, 0.02, 0.72], [0.84, 3.1, 0.48, 0.58],
    ];
    crownShape.forEach(([x, y, z, r], i) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), y > 3.3 ? topMat : leafMat);
      puff.scale.set(1 + (i % 3) * 0.08, 0.82 + (i % 2) * 0.12, 0.94);
      addMesh(puff, x, y, z);
    });
    if (variant === 'apple' && fruitReady) {
      const appleMat = new THREE.MeshStandardMaterial({ color: '#dc3434', roughness: 0.32 });
      const leafAccent = new THREE.MeshStandardMaterial({ color: '#3d8b42', roughness: 0.78 });
      [[-0.72, 2.65, 0.68], [0.62, 2.9, 0.62], [0.05, 2.42, 0.94], [-0.2, 3.35, -0.72], [0.7, 3.2, -0.35]].forEach(([x, y, z]) => {
        const apple = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), appleMat);
        addMesh(apple, x, y, z);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), leafAccent);
        leaf.scale.set(1.8, 0.35, 0.8);
        leaf.rotation.z = -0.4;
        addMesh(leaf, x + 0.06, y + 0.13, z);
      });
    }
  }

  // Layered canopy finish: sunlit upper highlights + shaded outer clusters
  if (variant !== 'palm') {
    const canopyHex =
      variant === 'sakura' ? '#ffb7d5' :
      variant === 'maple' || season === 'autumn' ? '#f59e0b' :
      season === 'winter' ? '#e2f1fa' :
      variant === 'pine' ? '#2e7845' : '#65b548';
    const clusterGeo = new THREE.IcosahedronGeometry(0.4, 1);
    const clusterCount = variant === 'pine' ? 9 : 16;
    for (let i = 0; i < clusterCount; i++) {
      const angle = (i / clusterCount) * Math.PI * 2 + 0.18;
      const radius = variant === 'pine' ? 0.56 + (i % 2) * 0.18 : 0.78 + (i % 3) * 0.14;
      const y = variant === 'pine' ? 1.85 + (i % 4) * 0.58 : 2.55 + (i % 4) * 0.34;
      const tint = new THREE.Color(canopyHex).multiplyScalar(0.86 + (i % 5) * 0.065);
      const clusterMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.84 });
      const cluster = new THREE.Mesh(clusterGeo, clusterMat);
      cluster.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const scale = 0.74 + (i % 4) * 0.13;
      cluster.scale.set(scale * 1.12, scale * 0.78, scale);
      cluster.rotation.set((i % 3) * 0.17, angle, (i % 4) * 0.11);
      cluster.castShadow = true;
      cluster.receiveShadow = true;
      group.add(cluster);
    }
    if (variant === 'sakura') {
      const petalMat = new THREE.MeshStandardMaterial({ color: '#ffe4ef', roughness: 0.65 });
      for (let i = 0; i < 24; i++) {
        const a = i * 2.399963;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 6), petalMat);
        petal.scale.set(1.5, 0.35, 0.85);
        petal.position.set(Math.cos(a) * (0.45 + (i % 5) * 0.18), 2.65 + (i % 5) * 0.22, Math.sin(a) * (0.45 + (i % 5) * 0.18));
        group.add(petal);
      }
      // Fallen blossom petals scattered gently around roots
      for (let i = 0; i < 8; i++) {
        const a = i * 0.82;
        const fallen = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), petalMat);
        fallen.scale.set(1.4, 0.2, 1.0);
        fallen.position.set(Math.cos(a) * (0.6 + (i % 3) * 0.35), 0.025, Math.sin(a) * (0.6 + (i % 3) * 0.35));
        group.add(fallen);
      }
    }
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

// Harvestable produce meshes: organic silhouettes, layered materials and fine surface details.
function createProduceFruit(cropId: string): THREE.Group {
  const fruit = new THREE.Group();
  const standard = (color: string, roughness = 0.38) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.01 });
  const green = standard('#2f873c', 0.72);
  const seedMat = standard('#f7e7a5', 0.5);
  const stemMat = standard('#477333', 0.78);

  if (cropId === 'strawberry') {
    const skin = standard('#c91f35', 0.29);
    const profile = [
      new THREE.Vector2(0.012, -0.19), new THREE.Vector2(0.055, -0.16),
      new THREE.Vector2(0.105, -0.09), new THREE.Vector2(0.145, 0.005),
      new THREE.Vector2(0.137, 0.085), new THREE.Vector2(0.105, 0.15),
      new THREE.Vector2(0.055, 0.19), new THREE.Vector2(0.012, 0.205),
    ];
    const berry = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), skin);
    berry.castShadow = true;
    berry.receiveShadow = true;
    fruit.add(berry);
    // Individually modeled achenes follow the fruit's curved surface.
    for (let row = 0; row < 5; row++) {
      const y = -0.125 + row * 0.062;
      const radius = row < 2 ? 0.095 + row * 0.027 : 0.145 - (row - 2) * 0.025;
      const count = row % 2 === 0 ? 8 : 9;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + row * 0.31;
        const seed = new THREE.Mesh(new THREE.SphereGeometry(0.009, 7, 6), seedMat);
        seed.scale.set(0.72, 1.35, 0.55);
        seed.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
        seed.rotation.y = -a;
        fruit.add(seed);
      }
    }
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), green);
    crown.scale.set(1, 0.32, 1);
    crown.position.y = 0.19;
    fruit.add(crown);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 7), green);
      leaf.scale.set(1.15, 0.16, 0.42);
      leaf.position.set(Math.cos(a) * 0.055, 0.205, Math.sin(a) * 0.055);
      leaf.rotation.y = -a;
      leaf.rotation.z = Math.cos(a) * 0.16;
      fruit.add(leaf);
    }
  } else if (cropId === 'tomato') {
    const skin = standard('#bd2028', 0.27);
    const geo = new THREE.SphereGeometry(0.155, 32, 24);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const angle = Math.atan2(z, x);
      const lobe = 1 + 0.045 * Math.cos(angle * 5) * Math.pow(Math.max(0, 1 - Math.abs(y)), 0.5);
      p.setXYZ(i, x * lobe, y * 0.88, z * lobe);
    }
    geo.computeVertexNormals();
    const tomato = new THREE.Mesh(geo, skin);
    tomato.castShadow = true;
    tomato.receiveShadow = true;
    fruit.add(tomato);
    const calyxBase = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.035, 10), green);
    calyxBase.position.y = 0.137;
    fruit.add(calyxBase);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI * 2 / 6;
      const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.105, 7), green);
      sepal.scale.set(1, 0.45, 0.55);
      sepal.position.set(Math.cos(a) * 0.045, 0.16, Math.sin(a) * 0.045);
      sepal.rotation.z = Math.cos(a) * 0.85;
      sepal.rotation.x = Math.sin(a) * 0.85;
      fruit.add(sepal);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.09, 7), stemMat);
    stem.position.y = 0.19;
    stem.rotation.z = -0.18;
    fruit.add(stem);
  } else if (cropId === 'pumpkin') {
    const skin = standard('#e87522', 0.42);
    const geo = new THREE.SphereGeometry(0.205, 40, 28);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const r = 1 + 0.105 * Math.cos(a * 9);
      p.setXYZ(i, x * r * 1.08, y * (0.86 + 0.08 * Math.cos(a * 9)), z * r * 1.08);
    }
    geo.computeVertexNormals();
    const pumpkin = new THREE.Mesh(geo, skin);
    pumpkin.castShadow = true;
    pumpkin.receiveShadow = true;
    fruit.add(pumpkin);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.14, 9), stemMat);
    stem.position.y = 0.22;
    stem.rotation.z = -0.22;
    fruit.add(stem);
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9;
      const rib = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), standard('#f79a42', 0.5));
      rib.scale.set(0.8, 7, 0.8);
      rib.position.set(Math.cos(a) * 0.19, 0.015, Math.sin(a) * 0.19);
      fruit.add(rib);
    }
  } else if (cropId === 'corn') {
    const husk = standard('#6e9b38', 0.78);
    const kernel = standard('#f5c842', 0.34);
    const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 6, 16), kernel);
    cob.rotation.z = -0.12;
    fruit.add(cob);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 8; col++) {
        const a = col * Math.PI * 2 / 8 + (row % 2) * 0.18;
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.012, 7, 6), standard('#ffdf70', 0.3));
        k.scale.set(0.8, 1.1, 0.72);
        k.position.set(Math.cos(a) * 0.069, -0.15 + row * 0.075, Math.sin(a) * 0.069);
        fruit.add(k);
      }
    }
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 7), husk);
      leaf.position.set((i - 1) * 0.045, -0.03, 0.04);
      leaf.rotation.z = (i - 1) * 0.48;
      fruit.add(leaf);
    }
  } else {
    const colors: Record<string, string> = {
      turnip: '#eee6d7', sweet_potato: '#a65b46', winter_radish: '#e7f1f4',
    };
    const skin = standard(colors[cropId] || '#d6a66d', 0.52);
    const points = cropId === 'sweet_potato'
      ? [new THREE.Vector2(0.01,-0.22),new THREE.Vector2(0.08,-0.18),new THREE.Vector2(0.15,-0.08),new THREE.Vector2(0.16,0.04),new THREE.Vector2(0.12,0.15),new THREE.Vector2(0.04,0.2),new THREE.Vector2(0.01,0.21)]
      : [new THREE.Vector2(0.01,-0.23),new THREE.Vector2(0.07,-0.17),new THREE.Vector2(0.14,-0.05),new THREE.Vector2(0.13,0.08),new THREE.Vector2(0.08,0.17),new THREE.Vector2(0.01,0.2)];
    const root = new THREE.Mesh(new THREE.LatheGeometry(points, 28), skin);
    root.castShadow = true;
    root.receiveShadow = true;
    fruit.add(root);
    if (cropId === 'turnip') {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12), standard('#a77a4c', 0.75));
      shoulder.scale.set(1, 0.3, 1);
      shoulder.position.y = 0.13;
      fruit.add(shoulder);
    }
    const rootTip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.11, 8), standard('#b89a70', 0.75));
    rootTip.position.y = -0.25;
    rootTip.rotation.z = Math.PI;
    fruit.add(rootTip);
  }
  fruit.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return fruit;
}

export function createCropModel(cropId: string, stage: number, wilted: boolean): THREE.Group {
  const group = new THREE.Group();
  if (wilted) {
    const wiltMat = new THREE.MeshStandardMaterial({ color: '#78552b', roughness: 0.92 });
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 5), wiltMat);
      leaf.position.set((i - 1) * 0.14, 0.1, 0);
      leaf.rotation.z = 0.8 + i * 0.2;
      group.add(leaf);
    }
    return group;
  }

  const leafMat = new THREE.MeshStandardMaterial({ color: '#38a13c', roughness: 0.78 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: '#277a2b', roughness: 0.82 });

  if (stage === 0) {
    // Planted seeds mound
    const seedMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.7 });
    [-0.14, 0.12, 0].forEach((sx, i) => {
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), seedMat);
      seed.position.set(sx, 0.05, i === 2 ? 0.14 : -0.08);
      group.add(seed);
    });
    return group;
  }

  if (stage === 1) {
    // Twin cotyledon sprout
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 6), leafMat);
    stem.position.y = 0.11;
    const leafL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), leafMat);
    leafL.scale.set(1.3, 0.4, 0.8);
    leafL.position.set(-0.1, 0.22, 0);
    const leafR = leafL.clone();
    leafR.position.x = 0.1;
    group.add(stem, leafL, leafR);
    return group;
  }

  const scale = stage === 2 ? 0.72 : 1.05;
  // Stage 2 (growing bush) & Stage 3 (mature harvestable fruit/crop)
  if (cropId === 'corn') {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.05 * scale, 8), darkLeafMat);
    stalk.position.y = 0.52 * scale;
    group.add(stalk);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.1), leafMat);
      blade.position.set((i % 2 === 0 ? -1 : 1) * 0.15, (0.28 + i * 0.18) * scale, 0);
      blade.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.45;
      group.add(blade);
    }
    if (stage >= 3) {
      const cobMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 });
      const cob1 = createProduceFruit('corn');
      cob1.scale.setScalar(0.76);
      cob1.position.set(0.11, 0.62, 0.06);
      cob1.rotation.z = -0.35;
      const cob2 = createProduceFruit('corn');
      cob2.scale.setScalar(0.68);
      cob2.position.set(-0.11, 0.5, -0.04);
      cob2.rotation.z = 0.35;
      group.add(cob1, cob2);
    }
  } else if (cropId === 'pumpkin') {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18 * scale, 8, 6), darkLeafMat);
      leaf.scale.set(1.2, 0.35, 1.2);
      leaf.position.set(Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.24);
      group.add(leaf);
    }
    if (stage >= 3) {
      const pumpkin = createProduceFruit('pumpkin');
      pumpkin.scale.setScalar(0.92);
      pumpkin.position.y = 0.22;
      group.add(pumpkin);
    }
  } else if (cropId === 'moonflower') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6 * scale, 8), darkLeafMat);
    stem.position.y = 0.3 * scale;
    group.add(stem);
    if (stage >= 3) {
      const petalMat = new THREE.MeshStandardMaterial({
        color: '#fde047',
        emissive: '#f59e0b',
        emissiveIntensity: 0.65,
        roughness: 0.3,
      });
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), petalMat);
        petal.scale.set(1.2, 0.35, 0.7);
        petal.position.set(Math.cos(a) * 0.16, 0.62, Math.sin(a) * 0.16);
        petal.rotation.y = -a;
        group.add(petal);
      }
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.9 })
      );
      core.position.y = 0.64;
      group.add(core);
    }
  } else {
    // Turnip, Strawberry, Tomato, Sweet Potato, Winter Radish
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 0.36 * scale, 6), i % 2 === 0 ? leafMat : darkLeafMat);
      leaf.position.set(Math.cos(a) * 0.12, 0.25 * scale, Math.sin(a) * 0.12);
      leaf.rotation.z = Math.cos(a) * 0.4;
      leaf.rotation.x = Math.sin(a) * 0.4;
      group.add(leaf);
    }
    if (stage >= 3) {
      const fruitColors: Record<string, string> = {
        turnip: '#f8fafc',
        strawberry: '#ef4444',
        tomato: '#dc2626',
        sweet_potato: '#a855f7',
        winter_radish: '#e0f2fe',
      };
      const fruitMat = new THREE.MeshStandardMaterial({
        color: fruitColors[cropId] || '#ef4444',
        roughness: 0.45,
      });
      if (cropId === 'strawberry' || cropId === 'tomato') {
        [
          [-0.14, 0.24, 0.12],
          [0.14, 0.28, -0.08],
          [0.02, 0.22, 0.16],
        ].forEach(([fx, fy, fz], index) => {
          const produce = createProduceFruit(cropId);
          produce.scale.setScalar(cropId === 'strawberry' ? 0.62 : 0.76);
          produce.position.set(fx, fy, fz);
          produce.rotation.y = index * 2.1;
          group.add(produce);
        });
      } else {
        const produce = createProduceFruit(cropId);
        produce.scale.setScalar(0.88);
        produce.position.y = 0.15;
        group.add(produce);
      }
    }
  }

  // Mature crop finishing details: leaf veins, fruit calyxes and surface highlights.
  if (stage >= 2) {
    const veinMat = new THREE.MeshStandardMaterial({ color: '#74b85b', roughness: 0.88 });
    const addLeafVeins = (count: number, radius: number, y: number) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, radius, 5), veinMat);
        vein.position.set(Math.cos(a) * radius * 0.34, y, Math.sin(a) * radius * 0.34);
        vein.rotation.z = Math.cos(a) * 0.48;
        vein.rotation.x = Math.sin(a) * 0.48;
        group.add(vein);
      }
    };
    if (cropId === 'pumpkin') {
      addLeafVeins(6, 0.52, 0.19);
      if (stage >= 3) {
        const ribMat = new THREE.MeshStandardMaterial({ color: '#fb923c', roughness: 0.58 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rib = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), ribMat);
          rib.position.set(Math.cos(a) * 0.19, 0.25, Math.sin(a) * 0.19);
          rib.scale.set(0.7, 2.5, 0.7);
          group.add(rib);
        }
      }
    } else if (cropId === 'strawberry' && stage >= 3) {
      const seedMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.55 });
      [[-0.18,0.28,0.12],[-0.12,0.34,0.15],[-0.08,0.22,0.2],[0.08,0.3,-0.08],[0.16,0.24,-0.06],[0.02,0.36,0.02]].forEach(([x,y,z]) => {
        const seed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), seedMat);
        seed.position.set(x,y,z);
        group.add(seed);
      });
    } else if (cropId === 'tomato' && stage >= 3) {
      const calyxMat = new THREE.MeshStandardMaterial({ color: '#287a35', roughness: 0.8 });
      for (const [x, y, z] of [[-0.14,0.34,0.12],[0.14,0.37,-0.08],[0.02,0.31,0.16]]) {
        for (let leaf = 0; leaf < 5; leaf++) {
          const a = (leaf / 5) * Math.PI * 2;
          const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 5), calyxMat);
          sepal.position.set(x + Math.cos(a) * 0.045, y, z + Math.sin(a) * 0.045);
          sepal.rotation.z = Math.cos(a) * 0.8;
          sepal.rotation.x = Math.sin(a) * 0.8;
          group.add(sepal);
        }
      }
    } else if (cropId === 'corn') {
      const huskMat = new THREE.MeshStandardMaterial({ color: '#8bbd45', roughness: 0.84 });
      if (stage >= 3) {
        [-0.14, 0.14].forEach((x, i) => {
          const husk = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 6), huskMat);
          husk.position.set(x, 0.48, i === 0 ? 0.08 : -0.04);
          husk.rotation.z = i === 0 ? 0.38 : -0.38;
          group.add(husk);
        });
      }
    }
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export function createPropModel(gadgetType: GadgetType, tex: TextureLibrary): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#8f592d'), roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#5c3419'), roughness: 0.8 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), roughness: 0.88 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.75, roughness: 0.3 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#27303f', metalness: 0.65, roughness: 0.34 });

  if (gadgetType === 'fence' || gadgetType === 'gate') {
    const railMat =
      gadgetType === 'gate'
        ? new THREE.MeshStandardMaterial({ map: tex.getWood('#c27829'), roughness: 0.72 })
        : woodMat;
    [-0.75, 0.75].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.96, 0.2), woodMat);
      post.position.set(px, 0.48, 0);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 4), darkWoodMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(px, 1.02, 0);
      group.add(post, cap);
    });
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.09), railMat);
    railTop.position.set(0, 0.74, 0);
    const railBot = railTop.clone();
    railBot.position.y = 0.36;
    group.add(railTop, railBot);
    if (gadgetType === 'gate') {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.12), ironMat);
      latch.position.set(0.55, 0.55, 0);
      group.add(latch);
    }
  } else if (gadgetType === 'sprinkler') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.16, 10), metalMat);
    base.position.y = 0.08;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.36, 8), metalMat);
    stem.position.y = 0.32;
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.06, 0.06),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.6, roughness: 0.25 })
    );
    arm.position.y = 0.5;
    arm.name = 'sprinklerSpinner';
    group.add(base, stem, arm);
  } else if (gadgetType === 'scarecrow') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.45, 8), woodMat);
    pole.position.y = 0.725;
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), woodMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.y = 1.05;
    const shirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.48, 0.22),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.85 })
    );
    shirt.position.y = 0.96;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.85 })
    );
    head.position.y = 1.36;
    const hat = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.2, 12),
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.75 })
    );
    hat.position.y = 1.56;
    group.add(pole, cross, shirt, head, hat);
  } else if (gadgetType === 'greenhouse_bed') {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      roughness: 0.15,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 1.78), frameMat);
    border.position.y = 0.11;
    const archL = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 6, 14, Math.PI), frameMat);
    archL.position.set(0, 0.2, -0.78);
    const archR = archL.clone();
    archR.position.z = 0.78;
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1.56, 12, 1, true, 0, Math.PI), glassMat);
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.position.y = 0.2;
    group.add(border, archL, archR, canopy);
  } else if (gadgetType === 'hay_bale') {
    const hayMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.92 });
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.82, 12), hayMat);
    bale.rotation.z = Math.PI / 2;
    bale.position.y = 0.45;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 6, 14), woodMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(-0.2, 0.45, 0);
    const strap2 = strap.clone();
    strap2.position.x = 0.2;
    group.add(bale, strap, strap2);
  } else if (gadgetType === 'flower_bed') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 1.48), woodMat);
    box.position.y = 0.12;
    const dirt = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.26, 1.32),
      new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.95 })
    );
    dirt.position.y = 0.13;
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#38a13c', roughness: 0.82 });
    const centerMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.45 });
    const foliageMound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), foliageMat);
    foliageMound.scale.set(1.1, 0.35, 1.1);
    foliageMound.position.y = 0.26;
    group.add(box, dirt, foliageMound);
    const colors = ['#fb7185', '#facc15', '#f472b6', '#fb923c', '#38bdf8', '#c084fc', '#f43f5e', '#fff7ed'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const rad = 0.24 + (i % 2) * 0.22;
      const fx = Math.cos(a) * rad;
      const fz = Math.sin(a) * rad;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.3, 6), foliageMat);
      stem.position.set(fx, 0.35, fz);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 7),
        new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.45 })
      );
      bloom.scale.set(1.2, 0.55, 1.2);
      bloom.position.set(fx, 0.52, fz);
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), centerMat);
      center.position.set(fx, 0.56, fz);
      group.add(stem, bloom, center);
    }
  } else if (gadgetType === 'stone_well') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.72, 12), stoneMat);
    rim.position.y = 0.36;
    const curb = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.11, 6, 14), stoneMat);
    curb.rotation.x = Math.PI / 2;
    curb.position.y = 0.72;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.12 })
    );
    water.position.y = 0.64;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), darkWoodMat);
    postL.position.set(-0.66, 1.32, 0);
    const postR = postL.clone();
    postR.position.x = 0.66;

    // Windlass crank & hanging bucket
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.38, 8), woodMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 1.42, 0);
    const crank = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), ironMat);
    crank.position.set(0.78, 1.34, 0.08);
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6),
      new THREE.MeshStandardMaterial({ color: '#d6b47c', roughness: 0.9 })
    );
    rope.position.set(0, 1.15, 0);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 8), woodMat);
    bucket.position.set(0, 0.88, 0);

    // Pitched gable wood-shingled well roof
    const wGable = new THREE.Shape();
    wGable.moveTo(-1.05, 0);
    wGable.lineTo(1.05, 0);
    wGable.lineTo(0, 0.72);
    wGable.closePath();
    const wRoofGeo = new THREE.ExtrudeGeometry(wGable, {
      depth: 1.65,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    wRoofGeo.translate(0, 1.98, -0.825);
    const roof = new THREE.Mesh(
      wRoofGeo,
      new THREE.MeshStandardMaterial({ map: tex.getRoof('#9a4822'), roughness: 0.72 })
    );
    group.add(rim, curb, water, postL, postR, axle, crank, rope, bucket, roof);
  } else if (gadgetType === 'lamp_post') {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.24, 8), stoneMat);
    plinth.position.y = 0.12;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.42, 8), ironMat);
    base.position.y = 0.44;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 1.85, 8), ironMat);
    pole.position.y = 1.56;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.12, 6), ironMat);
    collar.position.y = 2.48;
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.14, 0.36, 6),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.25,
        roughness: 0.2,
      })
    );
    glass.position.y = 2.72;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 6), ironMat);
    cap.position.y = 2.98;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), ironMat);
    finial.position.y = 3.12;
    group.add(plinth, base, pole, collar, glass, cap, finial);
  } else if (gadgetType === 'signpost') {
    const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.18, 7), stoneMat);
    stoneBase.position.y = 0.09;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 1.55, 8), darkWoodMat);
    post.position.y = 0.85;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 6), darkWoodMat);
    cap.position.y = 1.66;
    const board1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 0.08), woodMat);
    board1.position.set(0.18, 1.38, 0.06);
    board1.rotation.y = 0.15;
    const tip1 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 4), woodMat);
    tip1.rotation.z = -Math.PI / 2;
    tip1.rotation.y = 0.15;
    tip1.position.set(0.72, 1.38, -0.02);
    const board2 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.08), woodMat);
    board2.position.set(-0.16, 1.05, 0.05);
    board2.rotation.y = -0.18;
    const tip2 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 4), woodMat);
    tip2.rotation.z = Math.PI / 2;
    tip2.rotation.y = -0.18;
    tip2.position.set(-0.66, 1.05, -0.04);
    group.add(stoneBase, post, cap, board1, tip1, board2, tip2);
  } else if (gadgetType === 'farm_cart') {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.96), woodMat);
    bed.position.y = 0.48;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.32, 0.07), woodMat);
    sideL.position.set(0, 0.68, 0.44);
    const sideR = sideL.clone();
    sideR.position.z = -0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.95), woodMat);
    back.position.set(-0.69, 0.68, 0);
    const frontRail = back.clone();
    frontRail.position.x = 0.69;
    [-0.53, 0.53].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 6, 14), darkWoodMat);
      wheel.position.set(0.05, 0.35, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 8), ironMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0.05, 0.35, wz);
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.04), woodMat);
        spoke.position.set(0.05, 0.35, wz);
        spoke.rotation.z = (s * Math.PI) / 3;
        group.add(spoke);
      }
      group.add(wheel, hub);
    });
    [-0.28, 0.28].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.06), darkWoodMat);
      handle.position.set(0.95, 0.44, hz);
      handle.rotation.z = -0.14;
      group.add(handle);
    });
    const sack = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: '#e6c280', roughness: 0.9 })
    );
    sack.scale.set(1.15, 0.85, 0.95);
    sack.position.set(-0.24, 0.72, -0.14);
    const pumpkin = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 9, 7),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 })
    );
    pumpkin.scale.set(1.15, 0.85, 1.15);
    pumpkin.position.set(0.28, 0.68, 0.14);
    group.add(bed, sideL, sideR, back, frontRail, sack, pumpkin);
  } else if (gadgetType === 'bush') {
    const baseLeaf = new THREE.MeshStandardMaterial({ color: '#2f8532', roughness: 0.88 });
    const midLeaf = new THREE.MeshStandardMaterial({ color: '#4ab142', roughness: 0.84 });
    const topLeaf = new THREE.MeshStandardMaterial({ color: '#78cf52', roughness: 0.8 });
    [
      [0, 0.42, 0, 0.56, midLeaf],
      [-0.36, 0.32, 0.22, 0.42, baseLeaf],
      [0.36, 0.34, -0.18, 0.42, baseLeaf],
      [0.14, 0.36, 0.36, 0.38, midLeaf],
      [-0.18, 0.34, -0.34, 0.38, baseLeaf],
      [0.04, 0.64, 0.04, 0.38, topLeaf],
    ].forEach(([bx, by, bz, r, mat]) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r as number, 1), mat as THREE.Material);
      puff.position.set(bx as number, by as number, bz as number);
      puff.scale.set(1.08, 0.86, 1.05);
      group.add(puff);
    });
    const berryMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.5 });
    [[-0.22, 0.56, 0.3], [0.28, 0.52, 0.22], [0.02, 0.74, -0.12]].forEach(([fx, fy, fz]) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), berryMat);
      fl.position.set(fx, fy, fz);
      group.add(fl);
    });
  } else if (gadgetType === 'decor_rock') {
    const rockMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), color: '#a8a29e', roughness: 0.92, flatShading: true });
    const mossMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.88 });
    const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), rockMat);
    mainRock.scale.set(1.18, 0.82, 0.96);
    mainRock.position.set(-0.06, 0.36, 0);
    mainRock.rotation.set(0.25, 0.6, 0.12);
    const sideRock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), rockMat);
    sideRock1.position.set(0.42, 0.2, 0.24);
    sideRock1.rotation.set(0.4, 1.1, -0.2);
    const sideRock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), rockMat);
    sideRock2.position.set(-0.46, 0.16, -0.22);
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 6), mossMat);
    moss.scale.set(1.3, 0.35, 1.0);
    moss.position.set(-0.18, 0.68, 0.08);
    group.add(mainRock, sideRock1, sideRock2, moss);
  } else if (gadgetType === 'crystal_cluster') {
    const baseRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.46, 0),
      new THREE.MeshStandardMaterial({ map: tex.getStone(), color: '#64748b', roughness: 0.9, flatShading: true })
    );
    baseRock.scale.set(1.25, 0.45, 1.15);
    baseRock.position.y = 0.14;
    group.add(baseRock);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.22,
    });
    const highlightMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.18,
    });
    const spires: Array<[number, number, number, number, number, number, number]> = [
      [0, 0.78, 0, 0.24, 2.35, 0.04, -0.05],
      [-0.28, 0.52, 0.18, 0.16, 1.9, 0.28, 0.36],
      [0.28, 0.56, -0.14, 0.17, 2.0, -0.24, -0.32],
      [0.16, 0.42, 0.28, 0.13, 1.6, 0.35, -0.22],
      [-0.22, 0.4, -0.24, 0.12, 1.5, -0.32, 0.26],
    ];
    spires.forEach(([cx, cy, cz, r, sy, rx, rz], idx) => {
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), idx === 0 ? highlightMat : crystalMat);
      spire.scale.set(0.75, sy, 0.75);
      spire.position.set(cx, cy, cz);
      spire.rotation.set(rx, idx * 0.7, rz);
      group.add(spire);
    });
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

function createPortalSignTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#3b2415';
  ctx.strokeStyle = '#e8bd72';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 22);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 238, 190, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  let fontSize = 54;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  do {
    ctx.font = 'bold ' + fontSize + 'px "Noto Sans Thai", sans-serif';
    if (ctx.measureText(label).width <= canvas.width - 92) break;
    fontSize -= 2;
  } while (fontSize > 28);
  ctx.fillStyle = '#fff4d6'; ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'; ctx.shadowBlur = 5;
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

export function createBiomePortalModel(
  targetMapId: WorldMapId,
  accentColor: string,
  tex: TextureLibrary,
  destinationLabel = 'เส้นทางเดิน'
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#6f431f'), roughness: 0.78 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), roughness: 0.88 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.3,
  });

  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.4, 8), woodMat);
  postL.position.set(-1.15, 1.7, 0);
  const postR = postL.clone();
  postR.position.x = 1.15;
  const plinthL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), stoneMat);
  plinthL.position.set(-1.15, 0.225, 0);
  const plinthR = plinthL.clone();
  plinthR.position.x = 1.15;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.32, 0.34), woodMat);
  beam.position.set(0, 2.65, 0);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
  lantern.position.set(0, 2.2, 0);
  lantern.name = `portal_${targetMapId}`;

  // Destination sign: players can identify the correct road before reaching the gate.
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.64, 0.18), woodMat);
  signBoard.position.set(0, 3.34, 0);
  const signFaceMat = new THREE.MeshBasicMaterial({
    map: createPortalSignTexture(destinationLabel),
    toneMapped: false,
  });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.82, 0.46), signFaceMat);
  signFace.position.set(0, 3.34, 0.101);
  const signFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(2.82, 0.46), signFaceMat);
  signFaceBack.position.set(0, 3.34, -0.101);
  signFaceBack.rotation.y = Math.PI;
  group.add(plinthL, plinthR, postL, postR, beam, lantern, signBoard, signFace, signFaceBack);
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export function createOreNodeModel(oreKind: OreType, tex: TextureLibrary): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    map: tex.getStone(),
    color: '#52525b',
    roughness: 0.9,
  });

  const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), baseMat);
  boulder.scale.set(1.18, 0.84, 1.05);
  boulder.position.y = 0.34;
  group.add(boulder);

  const subBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), baseMat);
  subBoulder.position.set(0.32, 0.2, 0.16);
  group.add(subBoulder);

  const oreSpecs: Record<OreType, { color: string; emissive: string; emissiveIntensity: number; crystal: boolean }> = {
    stone: { color: '#9ca3af', emissive: '#000000', emissiveIntensity: 0, crystal: false },
    copper_ore: { color: '#ea580c', emissive: '#7c2d12', emissiveIntensity: 0.18, crystal: false },
    iron_ore: { color: '#93c5fd', emissive: '#1d4ed8', emissiveIntensity: 0.2, crystal: false },
    silver_ore: { color: '#e2e8f0', emissive: '#64748b', emissiveIntensity: 0.28, crystal: false },
    gold_ore: { color: '#facc15', emissive: '#a16207', emissiveIntensity: 0.34, crystal: false },
    amethyst_gem: { color: '#c084fc', emissive: '#7e22ce', emissiveIntensity: 0.65, crystal: true },
    emerald_gem: { color: '#34d399', emissive: '#047857', emissiveIntensity: 0.65, crystal: true },
    diamond_gem: { color: '#67e8f9', emissive: '#0891b2', emissiveIntensity: 0.8, crystal: true },
  };
  const spec = oreSpecs[oreKind];
  const oreMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    emissive: spec.emissive,
    emissiveIntensity: spec.emissiveIntensity,
    roughness: spec.crystal ? 0.18 : 0.36,
    metalness: spec.crystal ? 0.25 : 0.72,
  });

  const offsets: Array<[number, number, number, number]> = [
    [-0.18, 0.56, 0.12, 0.35],
    [0.18, 0.52, -0.1, -0.3],
    [0.02, 0.62, -0.22, 0.12],
    [-0.08, 0.44, 0.3, 0.45],
  ];
  offsets.forEach(([ox, oy, oz, rot], idx) => {
    const mesh = spec.crystal
      ? new THREE.Mesh(new THREE.OctahedronGeometry(0.16 - idx * 0.015, 0), oreMat)
      : new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 - idx * 0.01, 0), oreMat);
    mesh.position.set(ox, oy, oz);
    if (spec.crystal) {
      mesh.scale.set(0.85, 1.55, 0.85);
    }
    mesh.rotation.set(rot, idx * 1.1, rot * 0.6);
    group.add(mesh);
  });

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export function createCaveWallModel(
  tx: number,
  ty: number,
  mapId: WorldMapId,
  tex: TextureLibrary
): THREE.Group {
  const group = new THREE.Group();
  const isDeep = mapId === 'deep_cavern';
  const rockMat = new THREE.MeshStandardMaterial({
    map: tex.getStone(),
    color: isDeep ? '#2a3640' : '#3d364d',
    roughness: 0.94,
  });

  const seed = ((tx * 37 + ty * 73) % 10) / 10;
  const h = 2.15 + seed * 1.35;
  const mainPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.08, h, 7), rockMat);
  mainPillar.position.y = h * 0.5;
  mainPillar.rotation.y = seed * Math.PI * 2;
  group.add(mainPillar);

  const sideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62 + seed * 0.16, 0), rockMat);
  sideRock.scale.set(1.15, 0.88, 1.0);
  sideRock.position.set((seed - 0.5) * 0.6, 0.46, (0.5 - seed) * 0.5);
  group.add(sideRock);

  if ((tx + ty) % 3 === 0) {
    const crystalColor = isDeep ? '#34d399' : '#a855f7';
    const crystalMat = new THREE.MeshStandardMaterial({
      color: crystalColor,
      emissive: crystalColor,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.25,
    });
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
    shard.scale.set(0.75, 1.7, 0.75);
    shard.position.set(0.45, 0.92, 0.35);
    shard.rotation.z = -0.32;
    group.add(shard);
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export function createFurnitureModel(kind: FurnitureKind, tex: TextureLibrary): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#8f592d'), roughness: 0.72 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#523018'), roughness: 0.76 });

  if (kind === 'sofa') {
    const cushionMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.82 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.34, 0.9), woodMat);
    base.position.y = 0.22;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.24, 0.78), cushionMat);
    seat.position.set(0, 0.48, 0.04);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.65, 0.22), cushionMat);
    back.position.set(0, 0.78, -0.32);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.86), woodMat);
    armL.position.set(-0.92, 0.52, 0);
    const armR = armL.clone();
    armR.position.x = 0.92;
    group.add(base, seat, back, armL, armR);
  } else if (kind === 'dining_table') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 1.1), woodMat);
    top.position.y = 0.78;
    [
      [-0.7, 0.38, -0.42],
      [0.7, 0.38, -0.42],
      [-0.7, 0.38, 0.42],
      [0.7, 0.38, 0.42],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), darkWoodMat);
      leg.position.set(lx, ly, lz);
      group.add(leg);
    });
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 0.26, 10),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.3 })
    );
    vase.position.y = 0.96;
    group.add(top, vase);
  } else if (kind === 'lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 12), darkWoodMat);
    base.position.y = 0.04;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 8), darkWoodMat);
    pole.position.y = 0.8;
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.36, 0.42, 14),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fbbf24', emissiveIntensity: 0.65, roughness: 0.6 })
    );
    shade.position.y = 1.62;
    group.add(base, pole, shade);
  } else if (kind === 'bookshelf') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.48), woodMat);
    frame.position.y = 1.0;
    group.add(frame);
    const bookColors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7'];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 5; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.36, 0.34),
          new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.7 })
        );
        book.position.set(-0.48 + b * 0.24, 0.45 + row * 0.52, 0.1);
        group.add(book);
      }
    }
  } else if (kind === 'plant_pot') {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.2, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.75 })
    );
    pot.position.y = 0.21;
    const leavesMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), leavesMat);
      leaf.scale.set(0.8, 1.4, 0.8);
      leaf.position.set(Math.cos(a) * 0.14, 0.62, Math.sin(a) * 0.14);
      group.add(leaf);
    }
    group.add(pot);
  } else {
    // rug
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.04, 2.2),
      new THREE.MeshStandardMaterial({ map: tex.getRug(), roughness: 0.92 })
    );
    rug.position.y = 0.02;
    group.add(rug);
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export interface InteriorInteractable {
  id: 'bed' | 'stove' | 'exit_door' | 'storage_chest';
  labelTh: string;
  position: THREE.Vector3;
}

export function createInteriorSceneGroup(
  tex: TextureLibrary,
  isSoftwareGl = false
): {
  group: THREE.Group;
  interactables: InteriorInteractable[];
  fireLight?: THREE.PointLight;
} {
  const group = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#a36b3d'), roughness: 0.75 });
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.getPlaster('#f7eed7'), roughness: 0.86 });
  const beamMat = new THREE.MeshStandardMaterial({ map: tex.getWood('#5c361a'), roughness: 0.78 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.getStone(), roughness: 0.9 });

  // Room dimensions: 12 x 10 units (x: -6..6, z: -5..5)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 10), floorMat);
  floor.position.y = -0.1;
  floor.receiveShadow = true;

  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(12.4, 4.2, 0.3), wallMat);
  wallBack.position.set(0, 2.1, -5.0);
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 10.2), wallMat);
  wallLeft.position.set(-6.0, 2.1, 0);
  const wallRight = wallLeft.clone();
  wallRight.position.x = 6.0;

  // Front wall with open doorway in center
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.2, 0.3), wallMat);
  frontL.position.set(-3.7, 2.1, 5.0);
  const frontR = frontL.clone();
  frontR.position.x = 3.7;
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 0.3), wallMat);
  frontHeader.position.set(0, 3.5, 5.0);

  // Exit door frame, recessed door panel & rug
  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.7, 0.22), beamMat);
  exitDoor.position.set(0, 1.35, 4.92);
  const exitDoorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 2.45, 0.14),
    new THREE.MeshStandardMaterial({ map: tex.getWood('#7c4720'), roughness: 0.75 })
  );
  exitDoorPanel.position.set(0, 1.24, 4.86);
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.04, 1.1),
    new THREE.MeshStandardMaterial({ map: tex.getRug(), roughness: 0.9 })
  );
  welcomeMat.position.set(0, 0.02, 4.0);

  // Overhead timber beams & enclosed ceiling slab (prevents upward void clipping)
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(12.4, 0.22, 10.4),
    new THREE.MeshStandardMaterial({ map: tex.getWood('#6d4122'), roughness: 0.85 })
  );
  ceiling.position.set(0, 4.26, 0);
  group.add(ceiling, exitDoorPanel);
  [-3, 0, 3].forEach((bx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 10), beamMat);
    beam.position.set(bx, 4.05, 0);
    group.add(beam);
  });

  // Sunlit window on back wall
  const windowGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.4, 0.15),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#fef08a', emissiveIntensity: 0.55 })
  );
  windowGlass.position.set(-1.5, 2.3, -4.82);
  const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.56, 0.1), beamMat);
  windowFrame.position.set(-1.5, 2.3, -4.86);

  // Center Hearth / Fireplace on back wall
  const fireplace = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.6, 0.9), stoneMat);
  fireplace.position.set(1.2, 1.3, -4.5);
  const hearthOpening = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.95, 0.45),
    new THREE.MeshStandardMaterial({ color: '#1f1610', roughness: 0.95 })
  );
  hearthOpening.position.set(1.2, 0.55, -4.15);
  const embers = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#f97316', emissiveIntensity: 1.4 })
  );
  embers.position.set(1.2, 0.28, -4.12);

  // Bedroom area (Back-Left: Bed)
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-4.3, 0, -3.2);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 2.8), beamMat);
  bedFrame.position.y = 0.25;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.25, 0.2), beamMat);
  headboard.position.set(0, 0.65, -1.3);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.25, 2.6),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.85 })
  );
  mattress.position.y = 0.55;
  const quilt = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.28, 1.85),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.82 })
  );
  quilt.position.set(0, 0.57, 0.35);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.18, 0.52),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })
  );
  pillow.position.set(0, 0.72, -0.9);
  bedGroup.add(bedFrame, headboard, mattress, quilt, pillow);

  // Kitchen area (Right wall: Stove & Counter & Cooking Pot)
  const kitchenGroup = new THREE.Group();
  kitchenGroup.position.set(4.8, 0, -2.6);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 3.2), beamMat);
  counter.position.y = 0.475;
  const stoveTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.12, 1.25),
    new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.35 })
  );
  stoveTop.position.set(-0.04, 0.98, -0.7);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.24, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.75, roughness: 0.25 })
  );
  pot.position.set(-0.04, 1.18, -0.7);
  const stew = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.3 })
  );
  stew.position.set(-0.04, 1.31, -0.7);
  kitchenGroup.add(counter, stoveTop, pot, stew);

  // Storage Chest (Left wall)
  const chestGroup = new THREE.Group();
  chestGroup.position.set(-5.1, 0, 1.2);
  const chestBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.75, 1.4),
    new THREE.MeshStandardMaterial({ map: tex.getWood('#9c6234'), roughness: 0.75 })
  );
  chestBody.position.y = 0.375;
  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.18, 1.46), beamMat);
  chestLid.position.y = 0.82;
  chestGroup.add(chestBody, chestLid);

  // Center woven rug
  const centerRug = createFurnitureModel('rug', tex);
  centerRug.position.set(0, 0.01, 0.2);

  group.add(
    floor,
    wallBack,
    wallLeft,
    wallRight,
    frontL,
    frontR,
    frontHeader,
    exitDoor,
    welcomeMat,
    windowFrame,
    windowGlass,
    fireplace,
    hearthOpening,
    embers,
    bedGroup,
    kitchenGroup,
    chestGroup,
    centerRug
  );

  let fireLight: THREE.PointLight | undefined;
  if (!isSoftwareGl) {
    fireLight = new THREE.PointLight('#fb923c', 2.4, 14, 1.5);
    fireLight.position.set(1.2, 1.0, -3.5);
    group.add(fireLight);
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const interactables: InteriorInteractable[] = [
    { id: 'bed', labelTh: 'นอนพักผ่อน (เปลี่ยนวันใหม่)', position: new THREE.Vector3(-4.1, 0, -2.5) },
    { id: 'stove', labelTh: 'ทำอาหารที่เตาครัว', position: new THREE.Vector3(4.2, 0, -2.8) },
    { id: 'storage_chest', labelTh: 'เปิดหีบเก็บของ & ตู้เสื้อผ้า', position: new THREE.Vector3(-4.6, 0, 1.2) },
    { id: 'exit_door', labelTh: 'เดินออกนอกบ้านไร่', position: new THREE.Vector3(0, 0, 4.4) },
  ];

  return { group, interactables, fireLight };
}
