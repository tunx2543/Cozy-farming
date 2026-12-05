import * as THREE from 'three';
import type { Season, WorldMapId } from '../game/types';

export interface TextureLibrary {
  getGrass(season: Season, mapId: WorldMapId): THREE.CanvasTexture;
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

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(season.length * 911 + mapId.length * 37);

      let base = '#6eb84a';
      let mid = '#5da43c';
      let highlight = '#86cf5b';
      let speck = '#a7e074';

      if (mapId === 'crystal_cave') {
        base = '#3a3447';
        mid = '#2c2738';
        highlight = '#4b435c';
        speck = '#8b5cf6';
      } else if (mapId === 'deep_cavern') {
        base = '#24353c';
        mid = '#1a272d';
        highlight = '#324852';
        speck = '#10b981';
      } else if (mapId === 'sakura_ridge') {
        base = '#78b85c';
        mid = '#62a348';
        highlight = '#95cf78';
        speck = '#fbcfe8';
      } else if (mapId === 'lavender_vale') {
        base = '#6ca868';
        mid = '#58915a';
        highlight = '#84bf7f';
        speck = '#c084fc';
      } else if (mapId === 'suncoast') {
        base = '#d4be82';
        mid = '#c5ae70';
        highlight = '#e3d096';
        speck = '#f2e4b6';
      } else if (mapId === 'frostpeak' || season === 'winter') {
        base = '#d8e8f2';
        mid = '#c4d8e8';
        highlight = '#edf6fc';
        speck = '#a6c4db';
      } else if (mapId === 'goldenfield' || season === 'autumn') {
        base = '#c49b3d';
        mid = '#aa812a';
        highlight = '#dcb452';
        speck = '#e07a38';
      } else if (mapId === 'whisperwood') {
        base = '#4f8c46';
        mid = '#3e7337';
        highlight = '#64a357';
        speck = '#7bb86a';
      } else if (mapId === 'moonlake') {
        base = '#72a99a';
        mid = '#5c9188';
        highlight = '#9bcbb7';
        speck = '#c0dfc8';
      } else if (season === 'summer') {
        base = '#5aa83f';
        mid = '#488f31';
        highlight = '#72bf53';
        speck = '#8bd468';
      }

      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);

      // Soft organic patches
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = i % 2 === 0 ? mid : highlight;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.ellipse(
          rand() * 256,
          rand() * 256,
          12 + rand() * 24,
          10 + rand() * 20,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Subtle grass blade strokes
      for (let i = 0; i < 240; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        ctx.strokeStyle = i % 3 === 0 ? speck : mid;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 4, y - 5 - rand() * 5);
        ctx.stroke();
      }

      return register(key, c, true, 12, 12);
    },

    getDirtPath() {
      const key = 'dirt_path';
      const existing = cache.get(key);
      if (existing) return existing;

      const [c, ctx] = makeCanvas(256);
      const rand = seededRand(404);
      ctx.fillStyle = '#c49862';
      ctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#b2844e' : '#d2a874';
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 256, 5 + rand() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#9c7853' : '#dfd0b8';
        ctx.beginPath();
        ctx.ellipse(
          rand() * 256,
          rand() * 256,
          2 + rand() * 3.5,
          1.5 + rand() * 2.5,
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
      ctx.fillStyle = '#8b7b6b';
      ctx.fillRect(0, 0, 256, 256);

      const rows = 8;
      const cols = 6;
      const rowH = 256 / rows;
      const colW = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let col = -1; col <= cols; col++) {
          const x = col * colW + offset + 2;
          const y = r * rowH + 2;
          const w = colW - 4;
          const h = rowH - 4;
          const v = 175 + Math.floor(rand() * 32);
          ctx.fillStyle = `rgb(${v}, ${v - 10}, ${v - 22})`;
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, 5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,250,240,0.28)';
          ctx.lineWidth = 1.2;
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
      ctx.fillStyle = watered ? '#4a2e19' : '#855834';
      ctx.fillRect(0, 0, 128, 128);

      // Furrow stripes
      for (let y = 0; y < 128; y += 16) {
        ctx.fillStyle = watered ? '#361f0f' : '#6d4424';
        ctx.fillRect(0, y, 128, 6);
        ctx.fillStyle = watered ? '#5b3a22' : '#9c6b42';
        ctx.fillRect(0, y + 7, 128, 5);
      }

      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,235,205,0.08)';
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
        ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(0, y, 256, plankH);
        ctx.fillStyle = 'rgba(42, 22, 8, 0.55)';
        ctx.fillRect(0, y, 256, 2);

        // Wood grain streaks
        for (let g = 0; g < 16; g++) {
          ctx.strokeStyle = 'rgba(48, 25, 10, 0.2)';
          ctx.lineWidth = 1;
          const gy = y + 4 + rand() * (plankH - 8);
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(85, gy + (rand() - 0.5) * 4, 170, gy + (rand() - 0.5) * 4, 256, gy);
          ctx.stroke();
        }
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
          ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
          ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
          ctx.strokeStyle = 'rgba(25, 12, 5, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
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
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 95, 55, 0.06)' : 'rgba(255, 255, 255, 0.14)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 256, 3 + rand() * 10, 0, Math.PI * 2);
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
      ctx.fillStyle = '#6f7378';
      ctx.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 6; r++) {
        const y = r * (256 / 6);
        const shift = (r % 2) * 24;
        for (let col = -1; col < 6; col++) {
          const x = col * 52 + shift;
          const lum = 115 + Math.floor(rand() * 40);
          ctx.fillStyle = `rgb(${lum}, ${lum - 2}, ${lum - 5})`;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, 48, 38, 6);
          ctx.fill();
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

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 2;
      for (let y = 16; y < 256; y += 32) {
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const wy = y + Math.sin((x / 256) * Math.PI * 4) * 5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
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
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(30,15,5,0.28)' : 'rgba(205,155,105,0.16)';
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
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.15)' : 'rgba(0,30,0,0.14)';
        ctx.beginPath();
        ctx.arc(rand() * 128, rand() * 128, 4 + rand() * 9, 0, Math.PI * 2);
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

    dispose() {
      for (const tex of cache.values()) {
        tex.dispose();
      }
      cache.clear();
    },
  };
}
