import * as THREE from 'three';

// Harvestable produce meshes: organic silhouettes, layered materials and fine surface details.
export function createProduceFruit(cropId: string): THREE.Group {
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

