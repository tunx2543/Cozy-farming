import * as THREE from 'three';
import type { CharacterAppearance, HumanoidRig } from './characterRig';
import {
  type BoneMap,
  type CharacterModelId,
  createGlbPlayerRig,
} from './meshyCharacter';

interface NpcPalette {
  hairBase: string;
  hairHighlight: string;
  hairShadow: string;
  topColor: string;
  bottomColor: string;
  bootColor: string;
  hairMix: number;
  clothMix: number;
}

interface NpcProfileConfig {
  baseModel: CharacterModelId;
  targetHeight: number;
  appearance: CharacterAppearance;
  palette: NpcPalette;
}

const NPC_CONFIGS: Record<string, NpcProfileConfig> = {
  mina: {
    baseModel: 'farmer_female',
    targetHeight: 1.58,
    appearance: {
      shirtColor: '#f38e86',
      pantsColor: '#f7c5be',
      apronColor: '#faf2e4',
      hairColor: '#7c3f1d',
      skinColor: '#f7d0b5',
      hatStyle: 'none',
      outfitStyle: 'tunic',
      accessory: 'none',
      isFemale: true,
    },
    palette: {
      hairBase: '#7c3f1d',
      hairHighlight: '#a95b2d',
      hairShadow: '#4f240d',
      topColor: '#f28b82',
      bottomColor: '#f7c9c2',
      bootColor: '#8d5534',
      hairMix: 0.88,
      clothMix: 0.9,
    },
  },
  lila: {
    baseModel: 'farmer_female',
    targetHeight: 1.61,
    appearance: {
      shirtColor: '#f5ecd8',
      pantsColor: '#2f4e3c',
      apronColor: '#5c7f52',
      hairColor: '#9b3a1e',
      skinColor: '#f6d4bd',
      hatStyle: 'none',
      outfitStyle: 'tunic',
      accessory: 'none',
      isFemale: true,
    },
    palette: {
      hairBase: '#9b3a1e',
      hairHighlight: '#c75933',
      hairShadow: '#63200d',
      topColor: '#f3ebd8',
      bottomColor: '#31523f',
      bootColor: '#4c3828',
      hairMix: 0.92,
      clothMix: 0.92,
    },
  },
  hana: {
    baseModel: 'farmer_female',
    targetHeight: 1.62,
    appearance: {
      shirtColor: '#c92a35',
      pantsColor: '#2c4d7a',
      hairColor: '#4b2714',
      skinColor: '#f0c09b',
      hatStyle: 'none',
      outfitStyle: 'overalls',
      accessory: 'none',
      isFemale: true,
    },
    palette: {
      hairBase: '#4b2714',
      hairHighlight: '#734022',
      hairShadow: '#2b1408',
      topColor: '#c82834',
      bottomColor: '#2b4d7c',
      bootColor: '#6f4120',
      hairMix: 0.88,
      clothMix: 0.92,
    },
  },
  somchai: {
    baseModel: 'farmer_male',
    targetHeight: 1.72,
    appearance: {
      shirtColor: '#f0e7d5',
      pantsColor: '#4a3525',
      hairColor: '#dce1e8',
      skinColor: '#eac09b',
      hatStyle: 'none',
      outfitStyle: 'vest',
      accessory: 'none',
      isFemale: false,
    },
    palette: {
      hairBase: '#dce1e8',
      hairHighlight: '#f4f7fb',
      hairShadow: '#9ba5b4',
      topColor: '#efe6d4',
      bottomColor: '#4a3525',
      bootColor: '#342216',
      hairMix: 0.95,
      clothMix: 0.85,
    },
  },
};

/* -------------------------------------------------------------------------- */
/* Procedural CanvasTexture Library (module-cached, sRGB color space)         */
/* -------------------------------------------------------------------------- */

const textureCache = new Map<string, THREE.CanvasTexture>();

function getOrCreateCanvasTexture(
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  tex.userData.sharedAsset = true;
  textureCache.set(key, tex);
  return tex;
}

function getHairStrandTexture(base: string, hi: string, shadow: string): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    `hair:${base}:${hi}:${shadow}`,
    256,
    (ctx, s) => {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, shadow);
      grad.addColorStop(0.28, base);
      grad.addColorStop(0.55, hi);
      grad.addColorStop(0.85, base);
      grad.addColorStop(1, shadow);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);

      // Fine vertical strand variation + silk highlight band
      for (let i = 0; i < 190; i++) {
        const x = (i * 17) % s;
        ctx.strokeStyle = i % 3 === 0 ? hi : shadow;
        ctx.globalAlpha = i % 3 === 0 ? 0.22 : 0.25;
        ctx.lineWidth = 1 + (i % 3);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 4, s * 0.33, x - 4, s * 0.66, x, s);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.22;
      const sheen = ctx.createLinearGradient(0, s * 0.34, 0, s * 0.52);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0.7)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, s * 0.34, s, s * 0.18);
      ctx.globalAlpha = 1;
    },
    2,
    1
  );
}

function getFloralApronTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture('fabric:mina_floral_apron', 256, (ctx, s) => {
    ctx.fillStyle = '#fbf3e4';
    ctx.fillRect(0, 0, s, s);

    // Subtle linen weave
    ctx.strokeStyle = 'rgba(186, 160, 128, 0.18)';
    ctx.lineWidth = 1;
    for (let i = 0; i < s; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }

    // Dainty rosebuds & forget-me-nots
    for (let gy = 24; gy < s; gy += 52) {
      for (let gx = 20; gx < s; gx += 52) {
        const ox = gx + ((gy / 52) % 2 === 0 ? 0 : 22);
        // Leaves
        ctx.fillStyle = '#6da368';
        ctx.beginPath();
        ctx.ellipse(ox - 7, gy + 4, 6, 3, -0.5, 0, Math.PI * 2);
        ctx.ellipse(ox + 7, gy + 4, 6, 3, 0.5, 0, Math.PI * 2);
        ctx.fill();
        // Flower
        ctx.fillStyle = (gx + gy) % 104 === 0 ? '#7fb4f5' : '#f47280';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(ox + Math.cos(a) * 5, gy + Math.sin(a) * 5, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(ox, gy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Scalloped coral & lace trim border near bottom
    ctx.fillStyle = '#ee7b74';
    ctx.fillRect(0, s - 28, s, 8);
    ctx.fillStyle = '#ffffff';
    for (let x = 8; x < s; x += 16) {
      ctx.beginPath();
      ctx.arc(x, s - 12, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function getCoralGinghamTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    'fabric:mina_gingham',
    256,
    (ctx, s) => {
      ctx.fillStyle = '#fbe3de';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(241, 130, 122, 0.42)';
      const step = 32;
      for (let i = 0; i < s; i += step * 2) {
        ctx.fillRect(i, 0, step, s);
        ctx.fillRect(0, i, s, step);
      }
    },
    3,
    3
  );
}

function getBotanicalLinenTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    'fabric:lila_botanical',
    256,
    (ctx, s) => {
      ctx.fillStyle = '#628258';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(38, 56, 34, 0.22)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < s; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, s);
        ctx.stroke();
      }
      // Golden botanical leaf embroidery sprigs
      for (let gy = 36; gy < s; gy += 64) {
        for (let gx = 32; gx < s; gx += 64) {
          ctx.strokeStyle = '#d9c589';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(gx, gy + 16);
          ctx.quadraticCurveTo(gx + 5, gy, gx, gy - 16);
          ctx.stroke();
          ctx.fillStyle = '#e7d8a3';
          for (const dy of [-8, 0, 8]) {
            ctx.beginPath();
            ctx.ellipse(gx - 7, gy + dy, 6, 2.8, -0.45, 0, Math.PI * 2);
            ctx.ellipse(gx + 7, gy + dy - 2, 6, 2.8, 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    },
    2,
    2
  );
}

function getForestSkirtTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    'fabric:lila_forest_skirt',
    256,
    (ctx, s) => {
      ctx.fillStyle = '#31523f';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(24, 42, 31, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < s; i += 12) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, s);
        ctx.stroke();
      }
      // Woven golden-sage trim stripe near bottom
      ctx.fillStyle = '#b9a86b';
      ctx.fillRect(0, s - 34, s, 6);
      ctx.fillStyle = '#6c9164';
      ctx.fillRect(0, s - 22, s, 8);
    },
    2,
    1
  );
}

function getBuffaloPlaidTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    'fabric:hana_plaid',
    256,
    (ctx, s) => {
      ctx.fillStyle = '#c82430';
      ctx.fillRect(0, 0, s, s);
      const cell = 32;
      for (let y = 0; y < s; y += cell) {
        for (let x = 0; x < s; x += cell) {
          const evenX = (x / cell) % 2 === 0;
          const evenY = (y / cell) % 2 === 0;
          if (!evenX && !evenY) {
            ctx.fillStyle = '#281113';
            ctx.fillRect(x, y, cell, cell);
          } else if (evenX !== evenY) {
            ctx.fillStyle = 'rgba(42, 12, 15, 0.48)';
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
      // Diagonal flannel twill texture lines
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let i = -s; i < s * 2; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + s, s);
        ctx.stroke();
      }
    },
    2,
    2
  );
}

function getDenimOverallsTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    'fabric:hana_denim',
    256,
    (ctx, s) => {
      ctx.fillStyle = '#2d5282';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(205, 224, 248, 0.14)';
      ctx.lineWidth = 1.2;
      for (let i = -s; i < s * 2; i += 5) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + s, s);
        ctx.stroke();
      }
      // Subtle seam topstitching
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#e8a849';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.setLineDash([]);
    },
    2,
    2
  );
}

function getPolkaBandanaTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    'fabric:hana_bandana',
    256,
    (ctx, s) => {
      ctx.fillStyle = '#d4262f';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#fef4f4';
      for (let y = 16; y < s; y += 32) {
        for (let x = 16; x < s; x += 32) {
          const ox = x + ((y / 32) % 2 === 0 ? 0 : 16);
          ctx.beginPath();
          ctx.arc(ox % s, y, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    2,
    1
  );
}

function getTweedVestTexture(): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    'fabric:somchai_tweed',
    256,
    (ctx, s) => {
      ctx.fillStyle = '#68793e';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(42, 52, 22, 0.34)';
      ctx.lineWidth = 2;
      for (let y = 0; y < s; y += 10) {
        for (let x = 0; x < s; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 8, y + 6);
          ctx.lineTo(x + 16, y);
          ctx.stroke();
        }
      }
    },
    2,
    2
  );
}

function getStrawWeaveTexture(baseHex: string, darkHex: string): THREE.CanvasTexture {
  return getOrCreateCanvasTexture(
    `fabric:straw:${baseHex}:${darkHex}`,
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = darkHex;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2.5;
      for (let y = 4; y < s; y += 8) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.22;
      for (let x = 0; x < s; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, s);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    4,
    2
  );
}

/* -------------------------------------------------------------------------- */
/* Material & Shadow Helpers                                                  */
/* -------------------------------------------------------------------------- */

function makeMat(
  color: string,
  roughness = 0.72,
  metalness = 0.04,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function makeHairMat(palette: NpcPalette): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getHairStrandTexture(palette.hairBase, palette.hairHighlight, palette.hairShadow),
    roughness: 0.48,
    metalness: 0.06,
  });
}

function makeFabricMat(
  map: THREE.Texture,
  color = '#ffffff',
  roughness = 0.82,
  side: THREE.Side = THREE.FrontSide
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    map,
    roughness,
    metalness: 0.02,
    sheen: 0.42,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color('#ffffff'),
    side,
  });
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
  const petalMat = makeMat(petalColor, 0.52);
  const centerMat = makeMat(centerColor, 0.48);
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.024 * scale, 10, 10), centerMat);
  g.add(center);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.021 * scale, 10, 8), petalMat);
    petal.scale.set(1.22, 0.74, 0.65);
    petal.rotation.z = a;
    petal.position.set(Math.cos(a) * 0.032 * scale, Math.sin(a) * 0.032 * scale, 0);
    g.add(petal);
  }
  return g;
}

function createExtrudedRoundedShape(
  w: number,
  h: number,
  r: number,
  depth: number,
  bevel = 0.008
): THREE.ExtrudeGeometry {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.85, hh * 0.85);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

function buildTaperedStrandTube(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  tubularSegments = 16,
  radialSegments = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geo.attributes.position;
  const ringVerts = radialSegments + 1;

  for (let tIdx = 0; tIdx <= tubularSegments; tIdx++) {
    const u = tIdx / tubularSegments;
    const center = curve.getPointAt(u);
    const radius = baseRadius * (1 - u) + tipRadius * u;
    const start = tIdx * ringVerts;
    for (let j = 0; j < ringVerts; j++) {
      const idx = start + j;
      if (idx >= pos.count) break;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * radius, center.y + vy * radius, center.z + vz * radius);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/* 4 Completely Distinct 3D Hairstyles (shared unit space, scaled per head)   */
/* Reference head radius = 0.16, face front = +Z, crown top = +Y              */
/* -------------------------------------------------------------------------- */

function buildWovenBraid(
  side: -1 | 1,
  hairMat: THREE.Material,
  tieMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const linkCount = 7;
  for (let i = 0; i < linkCount; i++) {
    const t = i / (linkCount - 1);
    const y = 0.01 - t * 0.22;
    const x = side * (0.145 - t * 0.035) + (i % 2 === 0 ? -0.008 : 0.008) * side;
    const z = -0.01 + Math.sin(t * Math.PI * 0.65) * 0.095;
    const r = 0.036 * (1 - t * 0.36);

    const plait = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), hairMat);
    plait.scale.set(1.12, 0.82, 0.92);
    plait.rotation.z = side * (i % 2 === 0 ? 0.35 : -0.35);
    plait.position.set(x, y, z);
    g.add(plait);
  }

  // Ribbon band & little bow loops
  const tieY = -0.225;
  const tieX = side * 0.108;
  const tieZ = 0.075;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 12), tieMat);
  tie.rotation.x = Math.PI / 2;
  tie.position.set(tieX, tieY, tieZ);

  const bowL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), tieMat);
  bowL.scale.set(1.4, 0.7, 0.6);
  bowL.position.set(tieX - 0.016, tieY, tieZ + 0.014);
  const bowR = bowL.clone();
  bowR.position.x = tieX + 0.016;

  // Tapered brush tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.052, 8), hairMat);
  tip.rotation.x = Math.PI;
  tip.position.set(tieX, tieY - 0.032, tieZ);

  g.add(tie, bowL, bowR, tip);
  return g;
}

function buildMinaHatAndHair(palette: NpcPalette): THREE.Group {
  const group = new THREE.Group();
  const hairMat = makeHairMat(palette);
  const ribbonMat = makeMat('#e05a2b', 0.58);
  const strawMat = makeFabricMat(getStrawWeaveTexture('#f0d076', '#c59c3c'), '#ffffff', 0.85, THREE.DoubleSide);

  // Sculpted hair cap + asymmetrical side-swept bangs + temple curls
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat
  );
  crown.position.set(0, 0.012, -0.012);
  group.add(crown);

  const bangSweepL = new THREE.Mesh(
    buildTaperedStrandTube(
      [
        new THREE.Vector3(0.04, 0.118, 0.095),
        new THREE.Vector3(-0.045, 0.095, 0.138),
        new THREE.Vector3(-0.125, 0.048, 0.118),
        new THREE.Vector3(-0.148, -0.015, 0.068),
      ],
      0.036,
      0.014
    ),
    hairMat
  );
  const bangSweepR = new THREE.Mesh(
    buildTaperedStrandTube(
      [
        new THREE.Vector3(0.045, 0.118, 0.092),
        new THREE.Vector3(0.108, 0.088, 0.122),
        new THREE.Vector3(0.145, 0.032, 0.088),
        new THREE.Vector3(0.148, -0.03, 0.052),
      ],
      0.032,
      0.013
    ),
    hairMat
  );
  const curlL = new THREE.Mesh(
    buildTaperedStrandTube(
      [
        new THREE.Vector3(-0.138, 0.045, 0.06),
        new THREE.Vector3(-0.15, -0.035, 0.085),
        new THREE.Vector3(-0.132, -0.095, 0.105),
      ],
      0.018,
      0.008
    ),
    hairMat
  );
  const curlR = new THREE.Mesh(
    buildTaperedStrandTube(
      [
        new THREE.Vector3(0.138, 0.045, 0.06),
        new THREE.Vector3(0.15, -0.035, 0.085),
        new THREE.Vector3(0.132, -0.095, 0.105),
      ],
      0.018,
      0.008
    ),
    hairMat
  );
  group.add(bangSweepL, bangSweepR, curlL, curlR);

  // Twin woven braids draped forward over chest
  group.add(buildWovenBraid(-1, hairMat, ribbonMat));
  group.add(buildWovenBraid(1, hairMat, ribbonMat));

  // Curved Lathe straw sun hat tilted gently back so bangs & eyes show cleanly
  const hat = new THREE.Group();
  const brimPts = [
    new THREE.Vector2(0.155, 0.025),
    new THREE.Vector2(0.22, 0.012),
    new THREE.Vector2(0.275, -0.005),
    new THREE.Vector2(0.305, -0.024),
  ];
  const brim = new THREE.Mesh(new THREE.LatheGeometry(brimPts, 24), strawMat);
  const domePts = [
    new THREE.Vector2(0.165, 0.02),
    new THREE.Vector2(0.162, 0.075),
    new THREE.Vector2(0.135, 0.118),
    new THREE.Vector2(0.06, 0.132),
    new THREE.Vector2(0.001, 0.134),
  ];
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 22), strawMat);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.167, 0.171, 0.032, 22), ribbonMat);
  ribbon.position.y = 0.04;

  // Blue forget-me-not + white daisy floral cluster + leaves
  const cluster = new THREE.Group();
  const blueFlower = buildFlower('#60a5fa', '#facc15', 0.82);
  const whiteFlower = buildFlower('#ffffff', '#fbbf24', 0.65);
  whiteFlower.position.set(-0.036, 0.015, 0.022);
  const leafMat = makeMat('#22c55e', 0.65);
  const leafA = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), leafMat);
  leafA.scale.set(1.6, 0.4, 0.7);
  leafA.position.set(0.032, -0.008, -0.012);
  const leafB = leafA.clone();
  leafB.position.set(-0.048, -0.008, 0.018);
  cluster.add(blueFlower, whiteFlower, leafA, leafB);
  cluster.position.set(0.155, 0.052, 0.088);
  cluster.rotation.y = 0.52;
  cluster.rotation.x = -0.18;

  hat.add(brim, dome, ribbon, cluster);
  hat.position.set(0, 0.115, -0.022);
  hat.rotation.x = -0.18;
  group.add(hat);

  setShadow(group);
  return group;
}

function buildLilaLongWavyHair(palette: NpcPalette): THREE.Group {
  const group = new THREE.Group();
  const hairMat = makeHairMat(palette);

  // Smooth crown cap with center part
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat
  );
  crown.position.set(0, 0.014, -0.012);
  group.add(crown);

  // Center-parted S-curved curtain bangs framing temples (NO hat, NO twin braids!)
  for (const side of [-1, 1] as const) {
    const curtain = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(side * 0.015, 0.135, 0.092),
          new THREE.Vector3(side * 0.085, 0.102, 0.132),
          new THREE.Vector3(side * 0.145, 0.025, 0.105),
          new THREE.Vector3(side * 0.155, -0.085, 0.062),
          new THREE.Vector3(side * 0.138, -0.185, 0.048),
        ],
        0.032,
        0.011,
        18,
        8
      ),
      hairMat
    );
    group.add(curtain);
  }

  // Half-up twisted back crown locks meeting under an emerald botanical ribbon clasp
  const claspMat = makeMat('#3b6e4c', 0.62);
  const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), claspMat);
  clasp.scale.set(1.3, 0.85, 0.7);
  clasp.position.set(0, 0.055, -0.176);
  group.add(clasp);

  for (const side of [-1, 1] as const) {
    const twist = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(side * 0.145, 0.068, 0.03),
          new THREE.Vector3(side * 0.115, 0.062, -0.105),
          new THREE.Vector3(side * 0.02, 0.056, -0.172),
        ],
        0.024,
        0.018,
        12,
        8
      ),
      hairMat
    );
    group.add(twist);
  }

  // 5 Long undulating wavy back locks cascading past shoulders
  const waveOffsets = [-0.115, -0.058, 0, 0.058, 0.115];
  waveOffsets.forEach((ox, idx) => {
    const midLift = idx % 2 === 0 ? -0.022 : 0.012;
    const zBase = -0.158 + Math.abs(ox) * 0.25;
    const lock = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(ox * 0.9, 0.072, zBase + 0.025),
          new THREE.Vector3(ox * 1.15, -0.04, zBase - 0.028),
          new THREE.Vector3(ox * 1.1, -0.165, zBase + midLift - 0.012),
          new THREE.Vector3(ox * 1.18, -0.285, zBase - 0.022),
          new THREE.Vector3(ox * 1.04, -0.365, zBase + 0.015),
        ],
        0.042,
        0.012,
        20,
        8
      ),
      hairMat
    );
    group.add(lock);
  });

  // White daisy & sage leaf hairpin on right temple
  const pinGroup = new THREE.Group();
  const daisy = buildFlower('#ffffff', '#facc15', 0.85);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), makeMat('#22c55e', 0.65));
  leaf.scale.set(1.5, 0.45, 0.7);
  leaf.position.set(0.026, -0.012, -0.005);
  pinGroup.add(daisy, leaf);
  pinGroup.position.set(-0.154, 0.075, 0.078);
  pinGroup.rotation.y = -0.78;
  group.add(pinGroup);

  setShadow(group);
  return group;
}

function buildHanaPonytailAndBandana(palette: NpcPalette): THREE.Group {
  const group = new THREE.Group();
  const hairMat = makeHairMat(palette);
  const bandanaMat = makeFabricMat(getPolkaBandanaTexture(), '#ffffff', 0.72, THREE.DoubleSide);
  const tieMat = makeMat('#d4262f', 0.6);

  // Sleek cropped hair cap
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.166, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  crown.position.set(0, 0.016, -0.012);
  group.add(crown);

  // Choppy energetic tomboy bangs across forehead + ear-tucked side wisps
  const bangAngles = [-0.62, -0.3, 0.0, 0.3, 0.62];
  bangAngles.forEach((ang, idx) => {
    const len = idx % 2 === 0 ? 0.078 : 0.062;
    const tx = Math.sin(ang) * 0.145;
    const tz = Math.cos(ang) * 0.135;
    const bang = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(tx * 0.85, 0.135, tz * 0.85),
          new THREE.Vector3(tx, 0.095, tz + 0.012),
          new THREE.Vector3(tx * 1.06 + (idx - 2) * 0.008, 0.135 - len, tz + 0.008),
        ],
        0.022,
        0.005,
        8,
        6
      ),
      hairMat
    );
    group.add(bang);
  });

  // Short ear-tucked spiky wisps
  for (const side of [-1, 1] as const) {
    const wisp = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(side * 0.145, 0.045, 0.025),
          new THREE.Vector3(side * 0.156, -0.025, 0.042),
          new THREE.Vector3(side * 0.142, -0.065, 0.022),
        ],
        0.018,
        0.005,
        8,
        6
      ),
      hairMat
    );
    group.add(wisp);
  }

  // High energetic spiky/fluffy ponytail anchored high at upper back crown
  const ponyAnchor = new THREE.Group();
  ponyAnchor.position.set(0, 0.118, -0.145);

  const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 8, 16), tieMat);
  scrunchie.rotation.x = Math.PI * 0.35;
  ponyAnchor.add(scrunchie);

  const tuftConfigs: Array<[number, number, number, number]> = [
    [0, 0.045, -0.14, 0.046],
    [-0.042, 0.025, -0.125, 0.034],
    [0.042, 0.025, -0.125, 0.034],
    [0, -0.02, -0.135, 0.038],
  ];
  tuftConfigs.forEach(([ox, oy, oz, rad]) => {
    const tuft = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(ox * 0.55, oy + 0.055, oz * 0.52),
          new THREE.Vector3(ox, oy - 0.015, oz),
          new THREE.Vector3(ox * 1.15, oy - 0.11, oz * 1.08),
        ],
        rad,
        0.008,
        14,
        8
      ),
      hairMat
    );
    ponyAnchor.add(tuft);
  });
  group.add(ponyAnchor);

  // Polka-dot headband + crisp sculpted folded bow ears
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.024, 10, 26), bandanaMat);
  band.rotation.x = Math.PI * 0.42;
  band.position.set(0, 0.088, 0.002);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bandanaMat);
  knot.position.set(0, 0.145, 0.105);

  const earGeo = createExtrudedRoundedShape(0.056, 0.032, 0.012, 0.014, 0.005);
  const earL = new THREE.Mesh(earGeo, bandanaMat);
  earL.rotation.z = 0.55;
  earL.rotation.x = 0.25;
  earL.position.set(-0.038, 0.165, 0.1);
  const earR = new THREE.Mesh(earGeo, bandanaMat);
  earR.rotation.z = -0.55;
  earR.rotation.x = 0.25;
  earR.position.set(0.038, 0.165, 0.1);

  group.add(band, knot, earL, earR);

  // Subtle warm freckles across nose & cheeks
  const freckleMat = makeMat('#b45309', 0.85);
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), freckleMat);
      f.position.set(side * (0.048 + i * 0.015), -0.008 + (i % 2) * 0.008, 0.142 - i * 0.006);
      group.add(f);
    }
  }

  setShadow(group);
  return group;
}

function buildSomchaiHairBeardAndHat(palette: NpcPalette): THREE.Group {
  const group = new THREE.Group();
  const hairMat = makeHairMat(palette);

  // Combed silver-white hair crown, temples & sideburns
  const silverCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat
  );
  silverCap.position.set(0, 0.02, -0.012);
  group.add(silverCap);

  for (const side of [-1, 1] as const) {
    const sideburn = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(side * 0.145, 0.045, 0.02),
          new THREE.Vector3(side * 0.148, -0.035, 0.048),
          new THREE.Vector3(side * 0.125, -0.095, 0.068),
        ],
        0.024,
        0.014,
        10,
        8
      ),
      hairMat
    );
    group.add(sideburn);
  }

  // Groomed full silver beard + curved mustache + bushy eyebrows
  const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), hairMat);
  chinBeard.scale.set(1.08, 0.98, 0.72);
  chinBeard.position.set(0, -0.098, 0.088);

  const beardTip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hairMat);
  beardTip.scale.set(0.95, 1.08, 0.65);
  beardTip.position.set(0, -0.145, 0.085);

  for (const side of [-1, 1] as const) {
    const stache = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(0, -0.048, 0.148),
          new THREE.Vector3(side * 0.036, -0.052, 0.144),
          new THREE.Vector3(side * 0.068, -0.068, 0.122),
        ],
        0.018,
        0.008,
        8,
        6
      ),
      hairMat
    );
    const brow = new THREE.Mesh(
      buildTaperedStrandTube(
        [
          new THREE.Vector3(side * 0.022, 0.048, 0.144),
          new THREE.Vector3(side * 0.052, 0.055, 0.142),
          new THREE.Vector3(side * 0.078, 0.044, 0.125),
        ],
        0.012,
        0.007,
        8,
        6
      ),
      hairMat
    );
    group.add(stache, brow);
  }
  group.add(chinBeard, beardTip);

  // Mayor charcoal-espresso textured fedora hat (LatheGeometry curved brim + pinched crown)
  const hat = new THREE.Group();
  const hatMat = makeFabricMat(getStrawWeaveTexture('#52453a', '#312821'), '#ffffff', 0.84, THREE.DoubleSide);
  const bandMat = makeMat('#7c4a24', 0.58);
  const brassMat = makeMat('#eab308', 0.25, 0.85);

  const hatPts = [
    new THREE.Vector2(0.001, 0.132),
    new THREE.Vector2(0.095, 0.13),
    new THREE.Vector2(0.145, 0.115),
    new THREE.Vector2(0.165, 0.025),
    new THREE.Vector2(0.245, 0.012),
    new THREE.Vector2(0.295, 0.016),
  ];
  const hatMesh = new THREE.Mesh(new THREE.LatheGeometry(hatPts, 24), hatMat);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.172, 0.032, 22), bandMat);
  band.position.y = 0.04;
  const pin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.012), brassMat);
  pin.position.set(-0.155, 0.042, 0.068);
  pin.rotation.y = -1.1;

  hat.add(hatMesh, band, pin);
  hat.position.set(0, 0.085, -0.008);
  hat.rotation.x = -0.04;
  group.add(hat);

  setShadow(group);
  return group;
}

/* -------------------------------------------------------------------------- */
/* 4 Completely Distinct 3D Outfits                                           */
/* -------------------------------------------------------------------------- */

interface OutfitAnchors {
  chest: THREE.Object3D;
  hips: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  rightForeArm?: THREE.Object3D;
  isFallback: boolean;
  bodyScale: number;
}

function buildMinaOutfit(anchors: OutfitAnchors): void {
  const s = anchors.bodyScale;
  const apronMat = makeFabricMat(getFloralApronTexture(), '#ffffff', 0.8, THREE.DoubleSide);
  const ginghamMat = makeFabricMat(getCoralGinghamTexture(), '#ffffff', 0.82, THREE.DoubleSide);
  const coralRibbonMat = makeMat('#ee6f68', 0.62);
  const creamMat = makeMat('#fff8ee', 0.78);

  // 1. Chest: Sculpted cream florist apron bib + curved straps + floral pocket + coral sash
  const chestGroup = new THREE.Group();
  const bib = new THREE.Mesh(createExtrudedRoundedShape(0.21 * s, 0.27 * s, 0.04 * s, 0.026 * s, 0.008 * s), apronMat);
  bib.position.set(0, -0.075 * s, (anchors.isFallback ? 0.132 : 0.118) * s);

  const pocket = new THREE.Mesh(createExtrudedRoundedShape(0.105 * s, 0.08 * s, 0.02 * s, 0.016 * s, 0.005 * s), creamMat);
  pocket.position.set(0, -0.115 * s, (anchors.isFallback ? 0.148 : 0.134) * s);
  const pocketRose = buildFlower('#fb7185', '#facc15', 0.56 * s);
  pocketRose.position.set(0, -0.112 * s, (anchors.isFallback ? 0.16 : 0.146) * s);

  // Curved shoulder straps over shoulders to back
  for (const side of [-1, 1] as const) {
    const strap = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.082 * s, 0.045 * s, 0.115 * s),
          new THREE.Vector3(side * 0.088 * s, 0.125 * s, 0.02 * s),
          new THREE.Vector3(side * 0.075 * s, 0.065 * s, -0.115 * s),
          new THREE.Vector3(side * 0.055 * s, -0.16 * s, -0.12 * s),
        ]),
        16,
        0.016 * s,
        8,
        false
      ),
      apronMat
    );
    chestGroup.add(strap);
  }

  // Scalloped cream collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105 * s, 0.02 * s, 8, 20), creamMat);
  collar.rotation.x = Math.PI * 0.47;
  collar.position.set(0, 0.112 * s, 0.008 * s);

  chestGroup.add(bib, pocket, pocketRose, collar);
  setShadow(chestGroup);
  anchors.chest.add(chestGroup);

  // 2. Hips: Flared Lathe petal-pink skirt + ivory floral apron overskirt + coral waist sash + back bow
  const hipsGroup = new THREE.Group();
  const skirtPts = [
    new THREE.Vector2(0.145 * s, 0.11 * s),
    new THREE.Vector2(0.185 * s, 0.02 * s),
    new THREE.Vector2(0.252 * s, -0.16 * s),
    new THREE.Vector2(0.278 * s, -0.3 * s),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtPts, 24);
  const skirt = new THREE.Mesh(skirtGeo, ginghamMat);
  skirt.scale.set(1.0, 1.0, 1.12);

  // Front floral apron panel over skirt
  const apronSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.162 * s, 0.268 * s, 0.34 * s, 18, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    apronMat
  );
  apronSkirt.scale.set(1.0, 1.0, 1.12);
  apronSkirt.position.set(0, -0.08 * s, 0.012 * s);

  // Coral waist sash & back bow
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.155 * s, 0.022 * s, 8, 22), coralRibbonMat);
  sash.rotation.x = Math.PI * 0.5;
  sash.scale.set(1.0, 1.12, 1.0);
  sash.position.set(0, 0.095 * s, 0);

  const backBow = new THREE.Group();
  const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.025 * s, 10, 8), coralRibbonMat);
  const loopGeo = createExtrudedRoundedShape(0.072 * s, 0.042 * s, 0.018 * s, 0.018 * s, 0.005 * s);
  const loopL = new THREE.Mesh(loopGeo, coralRibbonMat);
  loopL.rotation.z = 0.22;
  loopL.position.set(-0.045 * s, 0.006 * s, 0);
  const loopR = new THREE.Mesh(loopGeo, coralRibbonMat);
  loopR.rotation.z = -0.22;
  loopR.position.set(0.045 * s, 0.006 * s, 0);
  const tailL = new THREE.Mesh(createExtrudedRoundedShape(0.028 * s, 0.11 * s, 0.008 * s, 0.01 * s, 0.003 * s), coralRibbonMat);
  tailL.rotation.z = -0.22;
  tailL.position.set(-0.026 * s, -0.062 * s, 0);
  const tailR = tailL.clone();
  tailR.rotation.z = 0.22;
  tailR.position.x = 0.026 * s;
  backBow.add(bowCenter, loopL, loopR, tailL, tailR);
  backBow.position.set(0, 0.058 * s, -0.172 * s);

  hipsGroup.add(skirt, apronSkirt, sash, backBow);
  if (anchors.isFallback) hipsGroup.position.set(0, -0.02, 0);
  setShadow(hipsGroup);
  anchors.hips.add(hipsGroup);

  // 3. Arm puff sleeve cuffs
  [anchors.leftArm, anchors.rightArm].forEach((arm, idx) => {
    if (!arm) return;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.058 * s, 0.016 * s, 8, 16), creamMat);
    if (anchors.isFallback) {
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(idx === 0 ? -0.02 : 0.02, -0.2, 0);
    } else {
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0.145, 0);
    }
    setShadow(cuff);
    arm.add(cuff);
  });
}

function buildLilaOutfit(anchors: OutfitAnchors): void {
  const s = anchors.bodyScale;
  const vestMat = makeFabricMat(getBotanicalLinenTexture(), '#ffffff', 0.82, THREE.DoubleSide);
  const skirtMat = makeFabricMat(getForestSkirtTexture(), '#ffffff', 0.84, THREE.DoubleSide);
  const leatherMat = makeMat('#7c4a24', 0.65);
  const brassMat = makeMat('#eab308', 0.26, 0.84);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#4ade80',
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.55,
    thickness: 0.2,
  });

  // 1. Chest: Draped sage botanical capelet shawl + golden leaf brooch + bead necklace + cross-body strap
  const chestGroup = new THREE.Group();
  const shawlPts = [
    new THREE.Vector2(0.095 * s, 0.118 * s),
    new THREE.Vector2(0.165 * s, 0.072 * s),
    new THREE.Vector2(0.215 * s, 0.005 * s),
    new THREE.Vector2(0.228 * s, -0.048 * s),
  ];
  const shawl = new THREE.Mesh(new THREE.LatheGeometry(shawlPts, 24), vestMat);
  shawl.scale.set(1.06, 1.0, 0.88);

  // Botanical embroidered vest front panels
  const panelGeo = createExtrudedRoundedShape(0.088 * s, 0.27 * s, 0.02 * s, 0.026 * s, 0.008 * s);
  const panelL = new THREE.Mesh(panelGeo, vestMat);
  panelL.position.set(-0.078 * s, -0.075 * s, (anchors.isFallback ? 0.125 : 0.11) * s);
  const panelR = panelL.clone();
  panelR.position.x = 0.078 * s;

  // Golden leaf clasp brooch at collarbone
  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.024 * s, 1), brassMat);
  brooch.scale.set(1.2, 0.75, 0.6);
  brooch.position.set(0, 0.075 * s, (anchors.isFallback ? 0.145 : 0.128) * s);

  // Wooden bead necklace
  const beadNecklace = new THREE.Group();
  const beadMat = makeMat('#5c3317', 0.6);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.42 + (i / 10) * Math.PI * 0.84;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.013 * s, 8, 6), beadMat);
    bead.position.set(Math.sin(a) * 0.092 * s, 0.105 * s - Math.cos(a) * 0.018 * s, Math.cos(a) * 0.102 * s);
    beadNecklace.add(bead);
  }

  // Cross-body leather satchel strap
  const crossStrap = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.105 * s, 0.11 * s, 0.085 * s),
        new THREE.Vector3(0.015 * s, 0.01 * s, 0.135 * s),
        new THREE.Vector3(0.14 * s, -0.17 * s, 0.075 * s),
        new THREE.Vector3(0.12 * s, -0.17 * s, -0.095 * s),
        new THREE.Vector3(-0.095 * s, 0.11 * s, -0.095 * s),
      ]),
      24,
      0.015 * s,
      8,
      true
    ),
    leatherMat
  );

  chestGroup.add(shawl, panelL, panelR, brooch, beadNecklace, crossStrap);
  setShadow(chestGroup);
  anchors.chest.add(chestGroup);

  // 2. Hips: Sleek A-line forest-emerald midi skirt + herbalist satchel & green elixir glass vial
  const hipsGroup = new THREE.Group();
  const skirtPts = [
    new THREE.Vector2(0.142 * s, 0.11 * s),
    new THREE.Vector2(0.174 * s, 0.01 * s),
    new THREE.Vector2(0.218 * s, -0.2 * s),
    new THREE.Vector2(0.242 * s, -0.4 * s),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 24), skirtMat);
  skirt.scale.set(1.0, 1.0, 1.1);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.148 * s, 0.018 * s, 8, 22), leatherMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.scale.set(1.0, 1.1, 1.0);
  belt.position.set(0, 0.095 * s, 0);

  // Satchel bag on right hip
  const satchel = new THREE.Group();
  const bagBody = new THREE.Mesh(createExtrudedRoundedShape(0.11 * s, 0.115 * s, 0.022 * s, 0.055 * s, 0.01 * s), leatherMat);
  const bagFlap = new THREE.Mesh(createExtrudedRoundedShape(0.116 * s, 0.052 * s, 0.018 * s, 0.062 * s, 0.008 * s), makeMat('#5c3419', 0.65));
  bagFlap.position.set(0, 0.032 * s, 0.004 * s);
  const bagBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.024 * s, 0.022 * s, 0.014 * s), brassMat);
  bagBuckle.position.set(0, 0.008 * s, 0.035 * s);
  // Corked elixir vial peeking out of satchel
  const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * s, 0.016 * s, 0.055 * s, 10), glassMat);
  vial.position.set(-0.032 * s, 0.068 * s, 0.005 * s);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.011 * s, 0.01 * s, 0.015 * s, 8), makeMat('#c49a6c', 0.8));
  cork.position.set(-0.032 * s, 0.098 * s, 0.005 * s);
  satchel.add(bagBody, bagFlap, bagBuckle, vial, cork);
  satchel.position.set(0.185 * s, 0.01 * s, 0.035 * s);
  satchel.rotation.y = Math.PI * 0.45;
  satchel.rotation.z = -0.15;

  hipsGroup.add(skirt, belt, satchel);
  if (anchors.isFallback) hipsGroup.position.set(0, -0.02, 0);
  setShadow(hipsGroup);
  anchors.hips.add(hipsGroup);
}

function buildHanaOutfit(anchors: OutfitAnchors): void {
  const s = anchors.bodyScale;
  const plaidMat = makeFabricMat(getBuffaloPlaidTexture(), '#ffffff', 0.84, THREE.DoubleSide);
  const denimMat = makeFabricMat(getDenimOverallsTexture(), '#ffffff', 0.8, THREE.DoubleSide);
  const leatherMat = makeMat('#6b3e1b', 0.68);
  const brassMat = makeMat('#f59e0b', 0.25, 0.85);
  const bedrollMat = makeMat('#eab308', 0.82);

  // 1. Chest: Flannel collar + Indigo Denim Carpenter Overalls Bib + Straps + Brass Buckles + Backpack
  const chestGroup = new THREE.Group();
  const zFront = (anchors.isFallback ? 0.132 : 0.116) * s;

  // Folded plaid collar lapels
  const collarL = new THREE.Mesh(createExtrudedRoundedShape(0.065 * s, 0.048 * s, 0.01 * s, 0.018 * s, 0.004 * s), plaidMat);
  collarL.rotation.z = 0.45;
  collarL.position.set(-0.058 * s, 0.112 * s, 0.078 * s);
  const collarR = collarL.clone();
  collarR.rotation.z = -0.45;
  collarR.position.x = 0.058 * s;

  // Overalls bib & front utility pocket
  const bib = new THREE.Mesh(createExtrudedRoundedShape(0.21 * s, 0.25 * s, 0.024 * s, 0.03 * s, 0.008 * s), denimMat);
  bib.position.set(0, -0.075 * s, zFront);
  const bibPocket = new THREE.Mesh(createExtrudedRoundedShape(0.11 * s, 0.08 * s, 0.012 * s, 0.016 * s, 0.004 * s), denimMat);
  bibPocket.position.set(0, -0.078 * s, zFront + 0.016 * s);

  // Shoulder straps & brass buckles
  for (const side of [-1, 1] as const) {
    const strap = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.082 * s, 0.045 * s, zFront),
          new THREE.Vector3(side * 0.092 * s, 0.125 * s, 0.01 * s),
          new THREE.Vector3(side * 0.08 * s, 0.045 * s, -0.11 * s),
          new THREE.Vector3(side * 0.075 * s, -0.16 * s, -0.11 * s),
        ]),
        16,
        0.018 * s,
        8,
        false
      ),
      denimMat
    );
    const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * s, 0.016 * s, 0.014 * s, 12), brassMat);
    buckle.rotation.x = Math.PI / 2;
    buckle.position.set(side * 0.082 * s, 0.03 * s, zFront + 0.012 * s);
    chestGroup.add(strap, buckle);
  }

  // Rancher Explorer Backpack with rolled ochre blanket bedroll
  const pack = new THREE.Group();
  const packBody = new THREE.Mesh(createExtrudedRoundedShape(0.22 * s, 0.24 * s, 0.04 * s, 0.11 * s, 0.015 * s), makeMat('#8d5524', 0.76));
  const packFlap = new THREE.Mesh(createExtrudedRoundedShape(0.23 * s, 0.095 * s, 0.03 * s, 0.122 * s, 0.012 * s), leatherMat);
  packFlap.position.set(0, 0.085 * s, -0.005 * s);
  const packBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.042 * s, 0.034 * s, 0.018 * s), brassMat);
  packBuckle.position.set(0, 0.042 * s, -0.068 * s);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * s, 0.042 * s, 0.24 * s, 12), bedrollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.155 * s, 0);
  pack.add(packBody, packFlap, packBuckle, bedroll);
  pack.position.set(0, -0.015 * s, -0.155 * s);

  chestGroup.add(collarL, collarR, bib, bibPocket, pack);
  setShadow(chestGroup);
  anchors.chest.add(chestGroup);

  // 2. Hips: Denim waistband + carpenter leather tool belt + small wooden mallet on hip
  const hipsGroup = new THREE.Group();
  const denimWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.158 * s, 0.172 * s, 0.14 * s, 20), denimMat);
  denimWaist.scale.set(1.0, 1.0, 1.08);
  denimWaist.position.set(0, 0.052 * s, 0);

  const toolBelt = new THREE.Mesh(new THREE.TorusGeometry(0.165 * s, 0.02 * s, 8, 22), leatherMat);
  toolBelt.rotation.x = Math.PI * 0.5;
  toolBelt.scale.set(1.0, 1.08, 1.0);
  toolBelt.position.set(0, 0.085 * s, 0);

  const beltBuckle = new THREE.Mesh(createExtrudedRoundedShape(0.05 * s, 0.038 * s, 0.008 * s, 0.016 * s, 0.003 * s), brassMat);
  beltBuckle.position.set(0, 0.085 * s, 0.175 * s);

  // Little carpenter hammer tucked in left hip loop
  const mallet = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011 * s, 0.013 * s, 0.16 * s, 8), makeMat('#a16207', 0.72));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * s, 0.022 * s, 0.068 * s, 10), makeMat('#64748b', 0.35, 0.75));
  head.rotation.z = Math.PI / 2;
  head.position.y = 0.075 * s;
  mallet.add(handle, head);
  mallet.position.set(-0.175 * s, -0.01 * s, 0.04 * s);
  mallet.rotation.z = 0.25;

  hipsGroup.add(denimWaist, toolBelt, beltBuckle, mallet);
  if (anchors.isFallback) hipsGroup.position.set(0, -0.02, 0);
  setShadow(hipsGroup);
  anchors.hips.add(hipsGroup);

  // 3. Rolled plaid elbow cuffs + leather wrist cuff on right forearm
  [anchors.leftArm, anchors.rightArm].forEach((arm, idx) => {
    if (!arm) return;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.06 * s, 0.017 * s, 8, 14), plaidMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(anchors.isFallback ? (idx === 0 ? -0.02 : 0.02) : 0, anchors.isFallback ? -0.19 : 0.145, 0);
    setShadow(cuff);
    arm.add(cuff);
  });

  if (anchors.rightForeArm) {
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * s, 0.045 * s, 0.036 * s, 12), leatherMat);
    wrist.position.set(0, anchors.isFallback ? -0.34 : 0.165, 0);
    setShadow(wrist);
    anchors.rightForeArm.add(wrist);
  }
}

function buildSomchaiOutfit(anchors: OutfitAnchors): void {
  const s = anchors.bodyScale;
  const tweedMat = makeFabricMat(getTweedVestTexture(), '#ffffff', 0.85, THREE.DoubleSide);
  const walnutLeatherMat = makeMat('#694124', 0.64);
  const brassMat = makeMat('#eab308', 0.25, 0.85);
  const beadMat = makeMat('#4b2e19', 0.62);

  // 1. Chest: Tailored Olive Tweed Waistcoat (two open lapels, pocket welts, brass buttons, gold watch chain)
  const chestGroup = new THREE.Group();
  const zFront = (anchors.isFallback ? 0.128 : 0.102) * s;

  for (const side of [-1, 1] as const) {
    const panel = new THREE.Mesh(createExtrudedRoundedShape(0.1 * s, 0.28 * s, 0.02 * s, 0.028 * s, 0.008 * s), tweedMat);
    panel.position.set(side * 0.072 * s, -0.068 * s, zFront);

    // Notched walnut-trim lapel
    const lapel = new THREE.Mesh(createExtrudedRoundedShape(0.046 * s, 0.11 * s, 0.01 * s, 0.016 * s, 0.004 * s), walnutLeatherMat);
    lapel.rotation.z = side * 0.28;
    lapel.position.set(side * 0.045 * s, 0.045 * s, zFront + 0.015 * s);

    // Lower walnut pocket welt
    const welt = new THREE.Mesh(createExtrudedRoundedShape(0.068 * s, 0.022 * s, 0.006 * s, 0.014 * s, 0.003 * s), walnutLeatherMat);
    welt.position.set(side * 0.074 * s, -0.125 * s, zFront + 0.016 * s);

    chestGroup.add(panel, lapel, welt);
  }

  // Back vest panel & waist cinch strap
  const backPanel = new THREE.Mesh(createExtrudedRoundedShape(0.22 * s, 0.27 * s, 0.03 * s, 0.024 * s, 0.008 * s), tweedMat);
  backPanel.position.set(0, -0.068 * s, -0.118 * s);
  const cinch = new THREE.Mesh(createExtrudedRoundedShape(0.14 * s, 0.024 * s, 0.008 * s, 0.012 * s, 0.003 * s), walnutLeatherMat);
  cinch.position.set(0, -0.12 * s, -0.132 * s);
  chestGroup.add(backPanel, cinch);

  // Brass waistcoat buttons
  for (const yOff of [0.005, -0.06, -0.125]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.013 * s, 0.013 * s, 0.014 * s, 10), brassMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0.028 * s, yOff * s, zFront + 0.016 * s);
    chestGroup.add(btn);
  }

  // Draped golden pocket-watch chain across front vest
  const chain = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.028 * s, -0.06 * s, zFront + 0.018 * s),
        new THREE.Vector3(0.062 * s, -0.105 * s, zFront + 0.022 * s),
        new THREE.Vector3(0.088 * s, -0.098 * s, zFront + 0.018 * s),
      ]),
      10,
      0.006 * s,
      6,
      false
    ),
    brassMat
  );
  chestGroup.add(chain);

  // Wooden bead necklace tucked inside shirt collar
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.36 + (i / 8) * Math.PI * 0.72;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.013 * s, 8, 6), beadMat);
    bead.position.set(Math.sin(a) * 0.085 * s, 0.11 * s - Math.cos(a) * 0.015 * s, Math.cos(a) * 0.09 * s);
    chestGroup.add(bead);
  }

  setShadow(chestGroup);
  anchors.chest.add(chestGroup);

  // 2. Hips: Merchant leather belt + brass buckle + drawstring coin pouch
  const hipsGroup = new THREE.Group();
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.154 * s, 0.02 * s, 8, 22), walnutLeatherMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.scale.set(1.0, 1.06, 1.0);
  belt.position.set(0, 0.075 * s, 0);

  const buckle = new THREE.Mesh(createExtrudedRoundedShape(0.048 * s, 0.036 * s, 0.008 * s, 0.016 * s, 0.003 * s), brassMat);
  buckle.position.set(0, 0.075 * s, 0.165 * s);

  const coinPouch = new THREE.Group();
  const pouchBag = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 12, 10), walnutLeatherMat);
  pouchBag.scale.set(0.95, 1.2, 0.85);
  const pouchCinch = new THREE.Mesh(new THREE.TorusGeometry(0.025 * s, 0.007 * s, 6, 12), brassMat);
  pouchCinch.rotation.x = Math.PI / 2;
  pouchCinch.position.y = 0.035 * s;
  coinPouch.add(pouchBag, pouchCinch);
  coinPouch.position.set(0.168 * s, -0.01 * s, 0.035 * s);

  hipsGroup.add(belt, buckle, coinPouch);
  if (anchors.isFallback) hipsGroup.position.set(0, -0.02, 0);
  setShadow(hipsGroup);
  anchors.hips.add(hipsGroup);
}

function attachOutfitAndHair(
  villagerId: string,
  head: THREE.Object3D,
  headScale: number,
  headOffset: THREE.Vector3,
  anchors: OutfitAnchors,
  palette: NpcPalette
): void {
  let hairGroup: THREE.Group;
  if (villagerId === 'mina') {
    hairGroup = buildMinaHatAndHair(palette);
  } else if (villagerId === 'lila') {
    hairGroup = buildLilaLongWavyHair(palette);
  } else if (villagerId === 'hana') {
    hairGroup = buildHanaPonytailAndBandana(palette);
  } else {
    hairGroup = buildSomchaiHairBeardAndHat(palette);
  }
  hairGroup.scale.setScalar(headScale);
  hairGroup.position.copy(headOffset);
  head.add(hairGroup);

  if (villagerId === 'mina') {
    buildMinaOutfit(anchors);
  } else if (villagerId === 'lila') {
    buildLilaOutfit(anchors);
  } else if (villagerId === 'hana') {
    buildHanaOutfit(anchors);
  } else {
    buildSomchaiOutfit(anchors);
  }
}

/* -------------------------------------------------------------------------- */
/* GLB Per-Vertex Body-Region Recolor + Hair Silhouette Tuck                  */
/* -------------------------------------------------------------------------- */

function applyGlbBodyRecolorAndHairTuck(
  villagerId: string,
  clonedScene: THREE.Object3D,
  boneMap: BoneMap,
  palette: NpcPalette
): void {
  const isFemale = villagerId !== 'somchai';

  clonedScene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || !mesh.material) return;

    // Clone geometry & material per NPC so shared player GLB template stays 100% untouched
    const geo = mesh.geometry.clone();
    mesh.geometry = geo;

    const pos = geo.attributes.position;
    const count = pos.count;
    const maskArray = new Float32Array(count * 4); // [hairMask, topMask, bottomMask, bootMask]

    const skinned = mesh as THREE.SkinnedMesh;
    const skinIndexAttr = geo.attributes.skinIndex;
    const skinWeightAttr = geo.attributes.skinWeight;
    const bones = skinned.isSkinnedMesh && skinned.skeleton ? skinned.skeleton.bones : [];

    const idxSet = (b?: THREE.Bone) => (b ? bones.indexOf(b) : -1);
    const headIdx = idxSet(boneMap.head);
    const neckIdx = idxSet(boneMap.neck);
    const chestIdx = idxSet(boneMap.spine2);
    const spine1Idx = idxSet(boneMap.spine1);
    const spineIdx = idxSet(boneMap.spine);
    const lShoulderIdx = idxSet(boneMap.leftShoulder);
    const rShoulderIdx = idxSet(boneMap.rightShoulder);
    const lArmIdx = idxSet(boneMap.leftArm);
    const rArmIdx = idxSet(boneMap.rightArm);
    const lForeIdx = idxSet(boneMap.leftForeArm);
    const rForeIdx = idxSet(boneMap.rightForeArm);
    const lHandIdx = idxSet(boneMap.leftHand);
    const rHandIdx = idxSet(boneMap.rightHand);
    const hipsIdx = idxSet(boneMap.hips);
    const lUpLegIdx = idxSet(boneMap.leftUpLeg);
    const rUpLegIdx = idxSet(boneMap.rightUpLeg);
    const lLegIdx = idxSet(boneMap.leftLeg);
    const rLegIdx = idxSet(boneMap.rightLeg);
    const lFootIdx = idxSet(boneMap.leftFoot);
    const rFootIdx = idxSet(boneMap.rightFoot);
    const lToeIdx = idxSet(boneMap.leftToeBase);
    const rToeIdx = idxSet(boneMap.rightToeBase);

    const hasSkin = Boolean(skinIndexAttr && skinWeightAttr && bones.length > 0);
    let normalsDirty = false;

    for (let i = 0; i < count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      let wHead = 0;
      let wNeck = 0;
      let wTorso = 0;
      let wUpperArm = 0;
      let wForeArm = 0;
      let wHand = 0;
      let wBottom = 0;
      let wFoot = 0;

      if (hasSkin) {
        for (let k = 0; k < 4; k++) {
          const bi =
            k === 0
              ? skinIndexAttr.getX(i)
              : k === 1
                ? skinIndexAttr.getY(i)
                : k === 2
                  ? skinIndexAttr.getZ(i)
                  : skinIndexAttr.getW(i);
          const bw =
            k === 0
              ? skinWeightAttr.getX(i)
              : k === 1
                ? skinWeightAttr.getY(i)
                : k === 2
                  ? skinWeightAttr.getZ(i)
                  : skinWeightAttr.getW(i);
          if (bw <= 0.001) continue;
          if (bi === headIdx) wHead += bw;
          else if (bi === neckIdx) wNeck += bw;
          else if (bi === chestIdx || bi === spine1Idx || bi === spineIdx || bi === lShoulderIdx || bi === rShoulderIdx) {
            wTorso += bw;
          } else if (bi === lArmIdx || bi === rArmIdx) wUpperArm += bw;
          else if (bi === lForeIdx || bi === rForeIdx) wForeArm += bw;
          else if (bi === lHandIdx || bi === rHandIdx) wHand += bw;
          else if (bi === hipsIdx || bi === lUpLegIdx || bi === rUpLegIdx || bi === lLegIdx || bi === rLegIdx) {
            wBottom += bw;
          } else if (bi === lFootIdx || bi === rFootIdx || bi === lToeIdx || bi === rToeIdx) {
            wFoot += bw;
          }
        }
      }

      let mHair = 0;
      let mTop = 0;
      let mBottom = 0;
      let mBoot = 0;

      // 1. Head / Hair vs Face skin protection
      if (wHead > 0.35 || y >= 1.41) {
        const isFaceZone = z > 0.032 && y < 1.595 && Math.abs(x) < 0.132;
        const isNeckSkin = y < 1.445 && z > -0.025 && Math.abs(x) < 0.088;
        if (!isFaceZone && !isNeckSkin && (wHead > 0.3 || y > 1.54)) {
          mHair = 1.0;

          // Gently tuck bulging base GLB hair (especially female GLB side/back hair locks)
          // so each NPC's newly sculpted 3D hairstyle replaces the silhouette cleanly.
          if (isFemale && wHead > 0.42 && (z < -0.035 || y > 1.57 || Math.abs(x) > 0.128)) {
            const cx = 0;
            const cy = 1.53;
            const cz = 0.01;
            const tuck = z < -0.05 ? 0.78 : 0.87;
            x = cx + (x - cx) * tuck;
            y = cy + (y - cy) * (y > 1.57 ? 0.84 : 0.94);
            z = cz + (z - cz) * tuck;
            pos.setXYZ(i, x, y, z);
            normalsDirty = true;
          }
        }
      }

      // 2. Boots vs Lower Legs
      if (y < 0.28 || wFoot > 0.48) {
        mBoot = 1.0;
      } else if (wBottom > 0.42 || (y >= 0.28 && y < 0.99 && wHand < 0.25 && wForeArm < 0.25)) {
        mBottom = 1.0;
      }

      // 3. Upper Torso & Sleeves (protecting neck chest skin + hands/forearms)
      const isCollarSkin = y > 1.29 && z > 0.055 && Math.abs(x) < 0.078;
      if (!isCollarSkin && mHair < 0.5 && mBottom < 0.5 && mBoot < 0.5) {
        if (wTorso + wUpperArm > 0.42 && wHand < 0.2 && wForeArm < 0.35) {
          mTop = 1.0;
        } else if (villagerId === 'lila' && wForeArm > 0.4 && y > 0.98 && wHand < 0.25) {
          // Lila wears longer ivory peasant sleeves
          mTop = 0.9;
        }
      }

      // Normalize weights safely
      const total = mHair + mTop + mBottom + mBoot;
      if (total > 1.0) {
        mHair /= total;
        mTop /= total;
        mBottom /= total;
        mBoot /= total;
      }

      maskArray[i * 4] = mHair;
      maskArray[i * 4 + 1] = mTop;
      maskArray[i * 4 + 2] = mBottom;
      maskArray[i * 4 + 3] = mBoot;
    }

    if (normalsDirty) {
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    geo.setAttribute('aNpcMask', new THREE.BufferAttribute(maskArray, 4));

    const patchMaterial = (orig: THREE.Material): THREE.Material => {
      const mat = orig.clone() as THREE.MeshStandardMaterial;
      const hairCol = new THREE.Color(palette.hairBase);
      const topCol = new THREE.Color(palette.topColor);
      const botCol = new THREE.Color(palette.bottomColor);
      const bootCol = new THREE.Color(palette.bootColor);

      mat.customProgramCacheKey = () => 'npc-recolor-v1';
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uNpcHair = { value: hairCol };
        shader.uniforms.uNpcTop = { value: topCol };
        shader.uniforms.uNpcBottom = { value: botCol };
        shader.uniforms.uNpcBoot = { value: bootCol };
        shader.uniforms.uHairMix = { value: palette.hairMix };
        shader.uniforms.uClothMix = { value: palette.clothMix };

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nattribute vec4 aNpcMask;\nvarying vec4 vNpcMask;'
          )
          .replace('#include <color_vertex>', '#include <color_vertex>\nvNpcMask = aNpcMask;');

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec4 vNpcMask;\nuniform vec3 uNpcHair;\nuniform vec3 uNpcTop;\nuniform vec3 uNpcBottom;\nuniform vec3 uNpcBoot;\nuniform float uHairMix;\nuniform float uClothMix;'
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            float npcLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            float npcShade = clamp(0.62 + sqrt(max(npcLum, 0.0)) * 0.72, 0.45, 1.24);
            diffuseColor.rgb = mix(diffuseColor.rgb, uNpcHair * npcShade, clamp(vNpcMask.x, 0.0, 1.0) * uHairMix);
            diffuseColor.rgb = mix(diffuseColor.rgb, uNpcTop * npcShade, clamp(vNpcMask.y, 0.0, 1.0) * uClothMix);
            diffuseColor.rgb = mix(diffuseColor.rgb, uNpcBottom * npcShade, clamp(vNpcMask.z, 0.0, 1.0) * uClothMix);
            diffuseColor.rgb = mix(diffuseColor.rgb, uNpcBoot * npcShade, clamp(vNpcMask.w, 0.0, 1.0) * uClothMix);`
          );
      };
      mat.needsUpdate = true;
      return mat;
    };

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(patchMaterial);
    } else {
      mesh.material = patchMaterial(mesh.material);
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Fallback & GLB Customization Entry Points                                  */
/* -------------------------------------------------------------------------- */

function customizeFallbackNpc(villagerId: string, fallbackRoot: THREE.Group, cfg: NpcProfileConfig): void {
  const headGroup = fallbackRoot.getObjectByName('HeadGroup');
  const chest = fallbackRoot.getObjectByName('Chest');
  const hips = fallbackRoot.getObjectByName('Hips');
  const leftArm = fallbackRoot.getObjectByName('LeftArm');
  const rightArm = fallbackRoot.getObjectByName('RightArm');
  const eyeL = fallbackRoot.getObjectByName('EyeL') as THREE.Mesh | undefined;
  const eyeR = fallbackRoot.getObjectByName('EyeR') as THREE.Mesh | undefined;

  // Hide generic fallback hair/outfit shapes so our bespoke sculpted hairstyles & outfits render cleanly
  [
    'HairCrown',
    'HairBack',
    'Bangs',
    'HatGroup',
    'OverallsBib',
    'StrapL',
    'StrapR',
    'TunicSkirt',
    'VestPanelL',
    'VestPanelR',
  ].forEach((name) => {
    const obj = fallbackRoot.getObjectByName(name);
    if (obj) obj.visible = false;
  });

  if (villagerId === 'lila') {
    if (eyeL?.material) (eyeL.material as THREE.MeshStandardMaterial).color.set('#15803d');
    if (eyeR?.material) (eyeR.material as THREE.MeshStandardMaterial).color.set('#15803d');
  }

  if (headGroup && chest && hips) {
    attachOutfitAndHair(
      villagerId,
      headGroup,
      1.52,
      new THREE.Vector3(0, 0.21, 0),
      {
        chest,
        hips,
        leftArm: leftArm || undefined,
        rightArm: rightArm || undefined,
        rightForeArm: rightArm || undefined,
        isFallback: true,
        bodyScale: 1.24,
      },
      cfg.palette
    );
  }
}

function customizeGlbNpc(villagerId: string, clonedScene: THREE.Object3D, boneMap: BoneMap, cfg: NpcProfileConfig): void {
  applyGlbBodyRecolorAndHairTuck(villagerId, clonedScene, boneMap, cfg.palette);

  const head = boneMap.head || clonedScene;
  const chest = boneMap.spine2 || boneMap.spine1 || boneMap.spine || clonedScene;
  const hips = boneMap.hips || clonedScene;

  // Calibrated to cozy_farmer_female.glb (Head at y~1.444, r~0.16) & cozy_farmer.glb (Head at y~1.388, r~0.16)
  const headOffset = villagerId === 'somchai' ? new THREE.Vector3(0, 0.148, 0.004) : new THREE.Vector3(0, 0.138, 0.002);
  const headScale = villagerId === 'somchai' ? 1.03 : 0.99;

  attachOutfitAndHair(
    villagerId,
    head,
    headScale,
    headOffset,
    {
      chest,
      hips,
      leftArm: boneMap.leftArm,
      rightArm: boneMap.rightArm,
      rightForeArm: boneMap.rightForeArm,
      isFallback: false,
      bodyScale: villagerId === 'somchai' ? 1.02 : 0.96,
    },
    cfg.palette
  );
}

/**
 * Builds an NPC 3D rig using the male or female main character model as the base template,
 * with unique custom outfits and distinct sculpted hairstyles, without modifying the main player models.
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
