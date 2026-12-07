import * as THREE from 'three';
import type { Season, WorldMapId } from '../game/types';

export interface TextureLibrary {
  getGrass(season: Season, mapId: WorldMapId): THREE.CanvasTexture;
  loadPbrSurface(surface: 'grass' | 'forest' | 'sand' | 'rock' | 'cave' | 'dirt' | 'autumn'): Promise<{ map: THREE.Texture; normalMap: THREE.Texture }>;
  getDirtPath(): THREE.CanvasTexture;
  getPlazaCobble(): THREE.CanvasTexture;
  getSoil(watered: boolean): THREE.CanvasTexture;
  getSoilBump(): THREE.CanvasTexture;
  getWood(tint?: string): THREE.CanvasTexture;
  getRoof(colorHex: string): THREE.CanvasTexture;
  getPlaster(tint?: string): THREE.CanvasTexture;
  getStone(): THREE.CanvasTexture;
  getWater(): THREE.CanvasTexture;
  getBark(tint?: string): THREE.CanvasTexture;
  getFoliage(colorHex: string): THREE.CanvasTexture;
  getContactShadow(): THREE.CanvasTexture;
  getRug(): THREE.CanvasTexture;
  getStripedAwning(colorA?: string, colorB?: string): THREE.CanvasTexture;
  dispose(): void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTextureLibrary(maxAnisotropy: number): TextureLibrary {
  const cache = new Map<string, THREE.CanvasTexture>();
  const pbrTextures = new Set<THREE.Texture>();
  const pbrPromises = new Map<string, Promise<{ map: THREE.Texture; normalMap: THREE.Texture }>>();
  const pbrLoader = new THREE.TextureLoader();
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    return [canvas, ctx];
  }

  function register(
    key: string,
    canvas: HTMLCanvasElement,
    isColor = true,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    cache.set(key, tex);
    return tex;
  }

  return {
    getGrass(season: Season, mapId: WorldMapId) {
      const key = `grass:${season}:${mapId}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const size = 512;
      const [c, ctx] = makeCanvas(size);
      const rand = seededRand(season.length * 911 + mapId.length * 37);

      let base = '#6cb845';
      let mid = '#549c34';
      let highlight = '#8fd45b';
      let speck = '#b7ec7b';
      let floral: string | null = '#fef08a';

      if (mapId === 'crystal_cave') {
        base = '#3a3447';
        mid = '#2c2738';
        highlight = '#4b435c';
        speck = '#8b5cf6';
        floral = null;
      } else if (mapId === 'deep_cavern') {
        base = '#24353c';
        mid = '#1a272d';
        highlight = '#324852';
        speck = '#10b981';
        floral = null;
      } else if (mapId === 'azure_grotto') {
        base = '#1e3547';
        mid = '#152736';
        highlight = '#2c4a61';
        speck = '#38bdf8';
        floral = null;
      } else if (mapId === 'ice_cavern') {
        base = '#243e54';
        mid = '#1a2f42';
        highlight = '#355875';
        speck = '#7dd3fc';
        floral = null;
      } else if (mapId === 'sakura_ridge') {
        base = '#78b85c';
        mid = '#62a348';
        highlight = '#95cf78';
        speck = '#fbcfe8';
        floral = '#f9a8d4';
      } else if (mapId === 'lavender_vale') {
        base = '#6ca868';
        mid = '#58915a';
        highlight = '#84bf7f';
        speck = '#c084fc';
        floral = '#d8b4fe';
      } else if (mapId === 'suncoast' || mapId === 'starlight_island') {
        base = '#d7c288';
        mid = '#c5ae70';
        highlight = '#e8d7a1';
        speck = '#f7ebd0';
        floral = null;
      } else if (mapId === 'frostpeak' || season === 'winter') {
        base = '#dcecf7';
        mid = '#c5daea';
        highlight = '#f0f8ff';
        speck = '#a6c4db';
        floral = null;
      } else if (mapId === 'goldenfield' || season === 'autumn') {
        base = '#c79c3e';
        mid = '#aa812a';
        highlight = '#e3bb58';
        speck = '#e07a38';
        floral = '#f59e0b';
      } else if (mapId === 'whisperwood') {
        base = '#4f8c46';
        mid = '#3e7337';
        highlight = '#64a357';
        speck = '#7bb86a';
        floral = '#fde68a';
      } else if (mapId === 'moonlake') {
        base = '#72a99a';
        mid = '#5c9188';
        highlight = '#9bcbb7';
        speck = '#c0dfc8';
        floral = '#bae6fd';
      } else if (season === 'summer') {
        base = '#5aa83f';
        mid = '#488f31';
        highlight = '#78c956';
        speck = '#9ae072';
        floral = '#fde047';
      }

      ctx.fillStyle = base;
      ctx.fillRect(0, 0, size, size);

      // Sun-dappled organic meadow patches
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = i % 2 === 0 ? mid : highlight;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.ellipse(
          rand() * size,
          rand() * size,
          16 + rand() * 38,
          12 + rand() * 30,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Painterly grass blade tufts
      for (let i = 0; i < 520; i++) {
        const x = rand() * size;
        const y = rand() * size;
        ctx.strokeStyle = i % 3 === 0 ? speck : mid;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 6, y - 6 - rand() * 7);
        ctx.stroke();
      }

      // Tiny meadow clover & blossom flecks
      if (floral) {
        for (let i = 0; i < 55; i++) {
          const fx = rand() * size;
          const fy = rand() * size;
          ctx.fillStyle = i % 3 === 0 ? '#ffffff' : floral;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.6 + rand() * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      return register(key, c, true, 14, 14);
    },

    loadPbrSurface(surface: 'grass' | 'forest' | 'sand' | 'rock' | 'cave' | 'dirt' | 'autumn') {
      const ids: Record<typeof surface, { color: string; normal: string }> = {
        grass: { color: 'grass-color', normal: 'grass-normal' },
        forest: { color: 'forest-color', normal: 'forest-normal' },
        sand: { color: 'sand-color', normal: 'sand-normal' },
        rock: { color: 'rock-color', normal: 'rock-normal' },
        cave: { color: 'cave-color', normal: 'cave-normal' },
        dirt: { color: 'dirt-color', normal: 'dirt-normal' },
        autumn: { color: 'autumn-color', normal: 'autumn-normal' },
      };
      let pending = pbrPromises.get(surface);
      if (!pending) {
        const loadTexture = async (id: string, isColor: boolean) => {
          const texture = await pbrLoader.loadAsync(`/api/terrain-textures/${id}.jpg`);
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          texture.anisotropy = aniso;
          texture.needsUpdate = true;
          pbrTextures.add(texture);
          return texture;
        };
        pending = Promise.all([
          loadTexture(ids[surface].color, true),
          loadTexture(ids[surface].normal, false),
        ]).then(([map, normalMap]) => ({ map, normalMap }));
        pbrPromises.set(surface, pending);
        pending.catch(() => pbrPromises.delete(surface));
      }
      return pending;
    },

    getDirtPath() {
      const key = 'dirt_path';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(404);
      ctx.fillStyle = '#c89b63';
      ctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#b1824b' : '#dab17a';
        ctx.globalAlpha = 0.36;
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 256, 5 + rand() * 15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Embedded warm stepping stones & sunlit pebbles
      for (let i = 0; i < 28; i++) {
        const sx = rand() * 256;
        const sy = rand() * 256;
        const rw = 8 + rand() * 12;
        const rh = 6 + rand() * 9;
        ctx.fillStyle = i % 2 === 0 ? '#c4b092' : '#b29c7e';
        ctx.beginPath();
        ctx.ellipse(sx, sy, rw, rh, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 62, 34, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      for (let i = 0; i < 75; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#9c7853' : '#ebd9bd';
        ctx.beginPath();
        ctx.ellipse(
          rand() * 256,
          rand() * 256,
          1.8 + rand() * 2.8,
          1.4 + rand() * 2.2,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      return register(key, c, true, 4, 4);
    },

    getPlazaCobble() {
      const key = 'plaza_cobble';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(777);
      ctx.fillStyle = '#7e6e5d';
      ctx.fillRect(0, 0, 256, 256);

      const rows = 8;
      const cols = 6;
      const rowH = 256 / rows;
      const colW = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let col = -1; col <= cols; col++) {
          const x = col * colW + offset + 2.5;
          const y = r * rowH + 2.5;
          const w = colW - 5;
          const h = rowH - 5;
          const v = 182 + Math.floor(rand() * 34);
          const warm = Math.floor(rand() * 14);
          ctx.fillStyle = `rgb(${v + warm}, ${v - 6}, ${v - 22})`;
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, 7);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 250, 238, 0.42)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
      return register(key, c, true, 4, 4);
    },

    getSoil(watered: boolean) {
      const key = `soil:${watered ? 'wet' : 'dry'}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(128);
      const rand = seededRand(watered ? 99 : 55);
      ctx.fillStyle = watered ? '#472a16' : '#855834';
      ctx.fillRect(0, 0, 128, 128);

      // Rich tilled furrow rows
      for (let y = 0; y < 128; y += 16) {
        ctx.fillStyle = watered ? '#311b0c' : '#684021';
        ctx.fillRect(0, y, 128, 6);
        ctx.fillStyle = watered ? '#5c3921' : '#9f6d43';
        ctx.fillRect(0, y + 7, 128, 5);
      }

      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,235,205,0.09)';
        ctx.fillRect(rand() * 128, rand() * 128, 3, 2);
      }
      return register(key, c, true, 1, 1);
    },

    getSoilBump() {
      const key = 'soil_bump';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(128);
      for (let y = 0; y < 128; y++) {
        const ridge = Math.sin((y / 16) * Math.PI * 2) * 0.5 + 0.5;
        const v = Math.round(70 + ridge * 165);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, 128, 1);
      }
      return register(key, c, false, 1, 1);
    },

    getWood(tint = '#9c6234') {
      const key = `wood:${tint}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(tint.charCodeAt(1) * 13);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 256, 256);

      const plankCount = 6;
      const plankH = 256 / plankCount;
      for (let p = 0; p < plankCount; p++) {
        const y = p * plankH;
        ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, y, 256, plankH);
        // Bevel highlight below seam + deep seam
        ctx.fillStyle = 'rgba(35, 18, 6, 0.62)';
        ctx.fillRect(0, y, 256, 2.5);
        ctx.fillStyle = 'rgba(255, 232, 200, 0.14)';
        ctx.fillRect(0, y + 2.5, 256, 1.5);

        // Wood grain streaks
        for (let g = 0; g < 18; g++) {
          ctx.strokeStyle = 'rgba(48, 25, 10, 0.22)';
          ctx.lineWidth = 1.1;
          const gy = y + 5 + rand() * (plankH - 9);
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(85, gy + (rand() - 0.5) * 4, 170, gy + (rand() - 0.5) * 4, 256, gy);
          ctx.stroke();
        }

        // Subtle wooden pegs / nails
        const pegX = ((p * 73 + 28) % 190) + 28;
        ctx.fillStyle = 'rgba(35, 18, 6, 0.45)';
        ctx.beginPath();
        ctx.arc(pegX, y + plankH * 0.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      return register(key, c, true, 1, 1);
    },

    getRoof(colorHex: string) {
      const key = `roof:${colorHex}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(colorHex.charCodeAt(1) * 29);
      ctx.fillStyle = colorHex;
      ctx.fillRect(0, 0, 256, 256);

      const rows = 8;
      const cols = 8;
      const rh = 256 / rows;
      const cw = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const shift = (r % 2) * (cw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const x = col * cw + shift;
          const y = r * rh;
          // Painterly tile shading + curved shingle bottom edge
          ctx.fillStyle = rand() > 0.45 ? 'rgba(255,245,220,0.12)' : 'rgba(25,10,5,0.12)';
          ctx.beginPath();
          ctx.roundRect(x + 1.5, y + 1.5, cw - 3, rh - 2.5, [2, 2, 7, 7]);
          ctx.fill();
          ctx.strokeStyle = 'rgba(25, 10, 5, 0.42)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Warm sun glint at top edge of each shingle
          ctx.fillStyle = 'rgba(255, 240, 210, 0.16)';
          ctx.fillRect(x + 3, y + 2, cw - 6, 2);
        }
      }
      return register(key, c, true, 2, 2);
    },

    getPlaster(tint = '#f6ead4') {
      const key = `plaster:${tint}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(212);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 95, 55, 0.06)' : 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 256, 3 + rand() * 11, 0, Math.PI * 2);
        ctx.fill();
      }
      return register(key, c, true, 1, 1);
    },

    getStone() {
      const key = 'stone';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(888);
      ctx.fillStyle = '#5d6269';
      ctx.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 6; r++) {
        const y = r * (256 / 6);
        const shift = (r % 2) * 24;
        for (let col = -1; col < 6; col++) {
          const x = col * 52 + shift;
          const lum = 122 + Math.floor(rand() * 42);
          const warm = Math.floor(rand() * 12) - 4;
          ctx.fillStyle = `rgb(${lum + warm}, ${lum}, ${lum - 5})`;
          ctx.beginPath();
          ctx.roundRect(x + 2.5, y + 2.5, 47, 37, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 250, 240, 0.22)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      return register(key, c, true, 1, 1);
    },

    getWater() {
      const key = 'water';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.5, '#0ea5e9');
      grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      // Luminous sun-sparkle caustic ripples
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
      ctx.lineWidth = 2.2;
      for (let y = 16; y < 256; y += 28) {
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 14) {
          const wy = y + Math.sin((x / 256) * Math.PI * 4 + y * 0.1) * 4.5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(224, 247, 255, 0.32)';
      const rand = seededRand(515);
      for (let i = 0; i < 36; i++) {
        ctx.beginPath();
        ctx.ellipse(rand() * 256, rand() * 256, 4 + rand() * 8, 1.5 + rand() * 2, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return register(key, c, true, 3, 3);
    },

    getBark(tint = '#6e472b') {
      const key = `bark:${tint}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(128);
      const rand = seededRand(303);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(30,15,5,0.3)' : 'rgba(215,165,115,0.18)';
        ctx.fillRect(rand() * 124, 0, 2 + rand() * 4, 128);
      }
      return register(key, c, true, 1, 2);
    },

    getFoliage(colorHex: string) {
      const key = `foliage:${colorHex}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(128);
      const rand = seededRand(colorHex.charCodeAt(1) * 41);
      ctx.fillStyle = colorHex;
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 110; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,220,0.18)' : 'rgba(0,30,0,0.16)';
        ctx.beginPath();
        ctx.arc(rand() * 128, rand() * 128, 3.5 + rand() * 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return register(key, c, true, 1, 1);
    },

    getContactShadow() {
      const key = 'contact_shadow';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(128);
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
      grad.addColorStop(0, 'rgba(20, 12, 6, 0.55)');
      grad.addColorStop(0.55, 'rgba(20, 12, 6, 0.25)');
      grad.addColorStop(1, 'rgba(20, 12, 6, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      return register(key, c, true, 1, 1);
    },

    getRug() {
      const key = 'rug';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      ctx.fillStyle = '#b43f35';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#f3cf7a';
      ctx.lineWidth = 10;
      ctx.strokeRect(18, 18, 220, 220);
      ctx.strokeStyle = '#60231e';
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 36, 184, 184);
      ctx.fillStyle = '#e4a84b';
      ctx.beginPath();
      ctx.moveTo(128, 64);
      ctx.lineTo(188, 128);
      ctx.lineTo(128, 192);
      ctx.lineTo(68, 128);
      ctx.closePath();
      ctx.fill();
      return register(key, c, true, 1, 1);
    },

    getStripedAwning(colorA = '#dc2626', colorB = '#fff7ed') {
      const key = `awning:${colorA}:${colorB}`;
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const stripes = 8;
      const sw = 256 / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
        ctx.fillRect(i * sw, 0, sw, 256);
      }
      // Subtle fabric shadow gradient
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, 'rgba(0,0,0,0.12)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      return register(key, c, true, 2, 1);
    },

    dispose() {
      for (const tex of cache.values()) {
        tex.dispose();
      }
      for (const tex of pbrTextures) tex.dispose();
      pbrTextures.clear();
      pbrPromises.clear();
      cache.clear();
    },
  };
}
