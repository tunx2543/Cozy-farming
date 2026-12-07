import React, { useEffect, useImperativeHandle, useRef } from 'react';
import type { AnimalEntity, RoomState, WorldMapId } from '../game/types';
import { CROPS, VILLAGERS } from '../game/catalog';
import { ANIMAL_SPRITE_MAP, getCropStageSpriteUrl } from '../game/assets';
import { isTileWalkable } from '../game/rules';
import { getPortalsForMap } from '../game/worldMaps';
import { createInitialNpcStates, isNpcPresentInMap, updateNpcMovement } from '../game3d/npcSchedule';
import type { Farm3DViewportProps, Farm3DViewportHandle } from '../game3d/Farm3DViewport';
import { getRegionSceneArt } from './regionSceneAssets';
import { getPaintedBuildingSprite, getPaintedNatureSprite, getPaintedPeopleSheet, type PaintedBuildingKind, type PaintedNatureKind } from './zuujisCatalog';

const TILE_W = 112;
const TILE_H = 56;
const PALETTES: Record<string, { grass: string; path: string; soil: string; water: string; stone: string; edge: string }> = {
  meadow: { grass: '#8da96b', path: '#c6ad82', soil: '#76583e', water: '#6daeb7', stone: '#898d83', edge: '#587b4c' },
  willowbrook: { grass: '#9bb47a', path: '#cbb58e', soil: '#765c48', water: '#75b5bb', stone: '#aaa18e', edge: '#66865b' },
  whisperwood: { grass: '#557b55', path: '#9c8967', soil: '#57483d', water: '#4d9691', stone: '#777e70', edge: '#345b3d' },
  mountain_pass: { grass: '#87958a', path: '#aaa99b', soil: '#655d54', water: '#6b9fab', stone: '#858c8b', edge: '#626f69' },
  crystal_cave: { grass: '#626a78', path: '#88869a', soil: '#4d4a5a', water: '#4695ad', stone: '#85849b', edge: '#414858' },
  azure_grotto: { grass: '#4d7581', path: '#8ba7a8', soil: '#405a66', water: '#31a5c0', stone: '#829eaa', edge: '#304f63' },
  deep_cavern: { grass: '#615d70', path: '#9b8ca3', soil: '#474354', water: '#49899a', stone: '#9489a0', edge: '#38374d' },
  suncoast: { grass: '#d4c18e', path: '#e4d3ad', soil: '#987a50', water: '#43a9c4', stone: '#c0b39a', edge: '#ae9665' },
  starlight_island: { grass: '#d5c38f', path: '#e5d7b1', soil: '#9a8058', water: '#319dbb', stone: '#b8b7a7', edge: '#a88f64' },
  frostpeak: { grass: '#d2e0df', path: '#eaf0ed', soil: '#8cabb4', water: '#83b7c8', stone: '#a6b6c1', edge: '#9fb7bd' },
  ice_cavern: { grass: '#a9cbd7', path: '#d9eef1', soil: '#65899d', water: '#62b8d2', stone: '#91b7c5', edge: '#6f98ae' },
  moonlake: { grass: '#82a98a', path: '#c3bd9c', soil: '#665e50', water: '#4b9eb5', stone: '#9b9e8e', edge: '#577b69' },
  goldenfield: { grass: '#bca66f', path: '#d6c08b', soil: '#806744', water: '#789c9c', stone: '#9a9079', edge: '#90784f' },
  sakura_ridge: { grass: '#a3a184', path: '#d6c2ae', soil: '#776454', water: '#78aeb1', stone: '#aaa18f', edge: '#777660' },
  lavender_vale: { grass: '#9c9bb5', path: '#d0c5dc', soil: '#71677e', water: '#78a9b1', stone: '#a7a0b1', edge: '#74728e' },
};

const BUILDING_BY_ID: Record<string, PaintedBuildingKind> = {
  farmhouse: 'homestead', storage_shed: 'barn', shop: 'market', blacksmith: 'repair_shop',
  restaurant: 'bakery', clinic: 'clinic', inn: 'cottage', npc_house: 'cottage',
  barn: 'barn', greenhouse: 'greenhouse', guild_market: 'market', shipping_bin: 'allotments',
  fountain: 'park', windmill: 'wind', boat_house: 'boathouse', library: 'library',
};

function imageCache() {
  const cache = new Map<string, HTMLImageElement>();
  return (src: string): HTMLImageElement | null => {
    const old = cache.get(src);
    if (old) return old.complete && old.naturalWidth ? old : null;
    const img = new Image();
    img.src = src;
    cache.set(src, img);
    return null;
  };
}

function seasonNature(mapId: WorldMapId, season: RoomState['season']): PaintedNatureKind {
  if (mapId === 'mountain_pass' || mapId === 'frostpeak' || mapId === 'ice_cavern') return 'pine';
  if (mapId === 'suncoast' || mapId === 'starlight_island') return 'bush';
  if (mapId === 'crystal_cave' || mapId === 'azure_grotto' || mapId === 'deep_cavern') return 'bush';
  if (mapId === 'whisperwood') return season === 'autumn' ? 'maple' : season === 'winter' ? 'pine' : 'oak';
  if (mapId === 'goldenfield' || mapId === 'sakura_ridge') return season === 'autumn' ? 'maple' : season === 'winter' ? 'pine' : 'birch';
  return season === 'autumn' ? 'maple' : season === 'winter' ? 'pine' : season === 'summer' ? 'oak' : 'birch';
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, edge: string) {
  ctx.beginPath();
  ctx.moveTo(x, y - TILE_H / 2);
  ctx.lineTo(x + TILE_W / 2, y);
  ctx.lineTo(x, y + TILE_H / 2);
  ctx.lineTo(x - TILE_W / 2, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function actorColor(kind: string) {
  const colors: Record<string, string> = { dog: '#b87a48', cat: '#d2a36e', chicken: '#f2d5a0', cow: '#e9e2d4', sheep: '#eee8d9', pig: '#e6a5a0', duck: '#e5c55c', rabbit: '#ddd2c5', horse: '#8e6045' };
  return colors[kind] || '#d2a36e';
}

export const Farm2DViewport = React.forwardRef<Farm3DViewportHandle, Farm3DViewportProps>(
  function Farm2DViewport(props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;
    const playerPos = useRef({ x: 7.5, y: 8.5, dir: 'down' as 'down' | 'up' | 'left' | 'right' });
    const npcStates = useRef(createInitialNpcStates());
    const keys = useRef(new Set<string>());
    const joystick = useRef({ x: 0, y: 0 });
    const zoom = useRef(props.cameraZoom || 1);
    const actionPending = useRef(false);
    const lastSync = useRef(0);
    const promptKey = useRef('');
    const frame = useRef(0);
    const images = useRef<ReturnType<typeof imageCache> | null>(null);
    if (!images.current) images.current = imageCache();

    const triggerAction = () => {
      if (propsRef.current.sceneLocation === 'interior') {
        propsRef.current.onInteriorInteract('exit_door', propsRef.current.interiorKind);
        return;
      }
      const p = playerPos.current;
      const tile = propsRef.current.room?.tiles.find(t => Math.abs(t.x - p.x) < 1.1 && Math.abs(t.y - p.y) < 1.1);
      if (tile) propsRef.current.onTileInteract(tile.x, tile.y);
      else propsRef.current.onFishingAction();
    };

    useImperativeHandle(ref, () => ({
      triggerAction() { actionPending.current = true; },
      triggerJump() {},
      rotateCameraBy() {},
      setJoystickVector(x, y) { joystick.current = { x, y }; },
      enterHouse(kind, exitX, exitY) {
        const p = playerPos.current;
        propsRef.current.onSceneLocationChange('interior', kind || 'farmhouse');
        if (exitX !== undefined) p.x = exitX;
        if (exitY !== undefined) p.y = exitY;
      },
      exitHouse() { propsRef.current.onSceneLocationChange('exterior'); },
    }), []);

    useEffect(() => {
      if (props.pendingSpawn) {
        playerPos.current = { x: props.pendingSpawn.x, y: props.pendingSpawn.y, dir: 'down' };
        props.onConsumePendingSpawn?.();
      }
    }, [props.pendingSpawn]);

    useEffect(() => {
      zoom.current = props.cameraZoom || 1;
    }, [props.cameraZoom]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      let raf = 0;
      let last = performance.now();
      let moveAccumulator = 0;
      const onKeyDown = (e: KeyboardEvent) => {
        if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D',' '].includes(e.key)) e.preventDefault();
        keys.current.add(e.key.toLowerCase());
        if (e.key === ' ' || e.key.toLowerCase() === 'e') actionPending.current = true;
      };
      const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);

      const draw = (now: number) => {
        const current = propsRef.current;
        const room = current.room;
        const rect = canvas.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        frame.current += dt * 8;
        if (!current.paused && current.mode === 'playing' && current.sceneLocation === 'exterior') {
          const k = keys.current;
          let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0) + joystick.current.x;
          let dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0) + joystick.current.y;
          const len = Math.hypot(dx, dy);
          if (len > 1) { dx /= len; dy /= len; }
          if (len > 0.08 && room) {
            const p = playerPos.current;
            const speed = current.isRunning ? 5.2 : 3.3;
            const nx = p.x + dx * speed * dt;
            const ny = p.y + dy * speed * dt;
            const walkable = (x: number, y: number) =>
              isTileWalkable(room.tiles, room.width, room.height, Math.floor(x), Math.floor(y));
            if (walkable(nx, p.y)) p.x = nx;
            if (walkable(p.x, ny)) p.y = ny;
            p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
            moveAccumulator += dt;
            if (moveAccumulator > 0.12) {
              moveAccumulator = 0;
              current.onPlayerMove(p.x, p.y, p.dir);
            }
          }
        }
        if (actionPending.current) { actionPending.current = false; triggerAction(); }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const mapId = room?.mapId || 'meadow';
        const palette = PALETTES[mapId] || PALETTES.meadow;
        const p = playerPos.current;
        const zoomNow = zoom.current;
        const centerX = w / 2 - (p.x - p.y) * TILE_W / 2 * zoomNow;
        const centerY = h / 2 - (p.x + p.y) * TILE_H / 2 * zoomNow;
        const project = (x: number, y: number) => ({
          x: centerX + (x - y) * TILE_W / 2 * zoomNow,
          y: centerY + (x + y) * TILE_H / 2 * zoomNow,
        });

        const art = room ? getRegionSceneArt(mapId, current.timeOfDay, room.season) : null;
        const bg = art?.kind === 'panorama' ? images.current?.(art.src) : null;
        if (bg) {
          const scale = Math.max(w / bg.width, h / bg.height);
          const bw = bg.width * scale, bh = bg.height * scale;
          ctx.drawImage(bg, (w - bw) / 2, (h - bh) / 2, bw, bh);
        } else {
          const cave = mapId === 'crystal_cave' || mapId === 'azure_grotto' || mapId === 'deep_cavern' || mapId === 'ice_cavern';
          const gradient = ctx.createLinearGradient(0, 0, 0, h);
          gradient.addColorStop(0, cave ? '#283b4a' : '#b8d1bd');
          gradient.addColorStop(1, cave ? '#111e2b' : '#d7c9a8');
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, w, h);
        }
        if (art?.kind === 'parallax') {
          art.layers.forEach((layer, i) => {
            const img = images.current?.(layer.src);
            if (!img) return;
            const scale = Math.max(w / img.width, h / img.height);
            const bh = img.height * scale;
            const bw = img.width * scale;
            const offset = ((p.x - p.y) * layer.speed * 3) % Math.max(1, bw - w);
            ctx.globalAlpha = i === 0 ? 0.45 : 0.8;
            ctx.drawImage(img, -offset, h - bh, bw, bh);
            ctx.globalAlpha = 1;
          });
        }

        if (room) {
          npcStates.current.forEach(npc => {
            if (isNpcPresentInMap(npc.id, mapId as WorldMapId)) {
              updateNpcMovement(npc, room.tiles, room.width, room.height, current.timeOfDay, room.weather, dt, mapId as WorldMapId);
            }
          });
          const tiles = [...room.tiles].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
          for (const tile of tiles) {
            const pt = project(tile.x + 0.5, tile.y + 0.5);
            if (pt.x < -TILE_W || pt.x > w + TILE_W || pt.y < -TILE_H || pt.y > h + TILE_H) continue;
            const tileSprite = tile.kind === 'water'
              ? '/assets/sprites/tile_water.png'
              : tile.kind === 'bridge'
                ? '/assets/sprites/prop_bridge.png'
                : tile.kind === 'path'
                  ? '/assets/sprites/tile_path.png'
                  : tile.kind === 'plaza'
                    ? '/assets/sprites/tile_plaza.png'
                    : tile.tilled
                      ? (tile.watered ? '/assets/sprites/tile_soil_watered.png' : '/assets/sprites/tile_soil_tilled.png')
                      : tile.kind === 'farmable'
                        ? '/assets/sprites/tile_grass_flower.png'
                        : '/assets/sprites/tile_grass.png';
            const groundImage = images.current?.(tileSprite);
            if (groundImage) {
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y - TILE_H / 2 * zoomNow);
              ctx.lineTo(pt.x + TILE_W / 2 * zoomNow, pt.y);
              ctx.lineTo(pt.x, pt.y + TILE_H / 2 * zoomNow);
              ctx.lineTo(pt.x - TILE_W / 2 * zoomNow, pt.y);
              ctx.closePath();
              ctx.clip();
              ctx.drawImage(groundImage, pt.x - TILE_W / 2 * zoomNow, pt.y - TILE_H / 2 * zoomNow, TILE_W * zoomNow, TILE_H * zoomNow);
              ctx.restore();
            }
            if (tile.crop) {
              const crop = CROPS[tile.crop.cropId];
              const cropImage = images.current?.(getCropStageSpriteUrl(tile.crop.cropId, tile.crop.stage, tile.crop.wilted));
              if (cropImage) {
                const growth = (tile.crop.stage + 1) / Math.max(1, crop?.maxStage || 4);
                const size = (22 + growth * 30) * zoomNow;
                ctx.drawImage(cropImage, pt.x - size / 2, pt.y - size * 1.65, size, size * 1.65);
              }
            }
            if (tile.gadget) {
              const gadgetSprite = tile.gadget.includes('sprinkler')
                ? '/assets/sprites/gadget_sprinkler.png'
                : tile.gadget.includes('scarecrow')
                  ? '/assets/sprites/gadget_scarecrow.png'
                  : '/assets/sprites/gadget_greenhouse.png';
              const gadgetImage = images.current?.(gadgetSprite);
              if (gadgetImage) ctx.drawImage(gadgetImage, pt.x - 23 * zoomNow, pt.y - 49 * zoomNow, 46 * zoomNow, 49 * zoomNow);
            }
            if (tile.kind === 'tree' || tile.gadget === 'bush' || tile.gadget === 'decor_rock') {
              const natureKind = tile.gadget === 'decor_rock' ? null : seasonNature(mapId as WorldMapId, room.season);
              const src = natureKind ? getPaintedNatureSprite(natureKind, room.season) : '';
              const img = src ? images.current?.(src) : null;
              if (img) ctx.drawImage(img, pt.x - 43 * zoomNow, pt.y - 104 * zoomNow, 86 * zoomNow, 112 * zoomNow);
              else {
                ctx.fillStyle = tile.gadget === 'decor_rock' ? '#8b9294' : '#4e8050';
                ctx.beginPath(); ctx.ellipse(pt.x, pt.y - 34 * zoomNow, 28 * zoomNow, 35 * zoomNow, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#76543b'; ctx.fillRect(pt.x - 5 * zoomNow, pt.y - 12 * zoomNow, 10 * zoomNow, 20 * zoomNow);
              }
            }
            if (tile.kind === 'building' && tile.buildingId) {
              const building = BUILDING_BY_ID[tile.buildingId] || 'cottage';
              const img = images.current?.(getPaintedBuildingSprite(building));
              if (img) ctx.drawImage(img, pt.x - 62 * zoomNow, pt.y - 112 * zoomNow, 124 * zoomNow, 120 * zoomNow);
              else { ctx.fillStyle = '#a77d58'; ctx.fillRect(pt.x - 30 * zoomNow, pt.y - 55 * zoomNow, 60 * zoomNow, 55 * zoomNow); }
            }
            if (tile.ore || tile.rock || tile.forage) {
              ctx.fillStyle = tile.ore ? '#a6a9bd' : tile.forage?.kind === 'flower' ? '#e5a9c1' : '#9a8668';
              ctx.beginPath(); ctx.arc(pt.x, pt.y - 9 * zoomNow, 7 * zoomNow, 0, Math.PI * 2); ctx.fill();
            }
          }

          const actors: Array<{ x: number; y: number; kind: string; name: string; color: string; draw: () => void }> = [];
          room.animals.forEach((animal: AnimalEntity) => actors.push({ x: animal.x, y: animal.y, kind: 'animal', name: animal.nameTh, color: actorColor(animal.kind), draw: () => {
            const q = project(animal.x + 0.5, animal.y + 0.5);
            const animalArt = ANIMAL_SPRITE_MAP[animal.kind];
            const animalImage = animalArt ? images.current?.(animalArt.idle) : null;
            if (animalImage) {
              const size = animal.kind === 'cow' || animal.kind === 'horse' ? 54 : 42;
              ctx.drawImage(animalImage, q.x - size * zoomNow / 2, q.y - size * zoomNow, size * zoomNow, size * zoomNow);
            }
          }}));
          npcStates.current.filter(npc => isNpcPresentInMap(npc.id, mapId as WorldMapId)).forEach(npc => {
            const villager = VILLAGERS[npc.id];
            if (!villager) return;
            actors.push({ x: npc.x, y: npc.y, kind: 'npc', name: villager.nameTh, color: '#d98e74', draw: () => {
              const q = project(npc.x, npc.y);
              const sheet = getPaintedPeopleSheet(npc.state === 'work' ? 'work' : 'walk');
              const image = images.current?.(sheet.src);
              const row = npc.dirAngle < -1.1 ? 1 : npc.dirAngle > 1.1 ? 2 : npc.dirAngle < 0 ? 0 : 3;
              if (image) ctx.drawImage(image, 0, Math.min(row, sheet.rows - 1) * sheet.frameHeight, sheet.frameWidth, sheet.frameHeight, q.x - 21 * zoomNow, q.y - 51 * zoomNow, 42 * zoomNow, 51 * zoomNow);
              else { ctx.fillStyle = '#d98e74'; ctx.beginPath(); ctx.arc(q.x, q.y - 17 * zoomNow, 8 * zoomNow, 0, Math.PI * 2); ctx.fill(); }
              ctx.fillStyle = '#fff7e8'; ctx.font = `${10 * zoomNow}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(villager.nameTh, q.x, q.y - 54 * zoomNow);
            }});
          });
          current.onlinePlayers.forEach(o => actors.push({ x: o.x, y: o.y, kind: 'online', name: o.name, color: o.color, draw: () => {
            const q = project(o.x, o.y);
            const sheet = getPaintedPeopleSheet('walk');
            const image = images.current?.(sheet.src);
            const row = o.dir === 'up' ? 0 : o.dir === 'left' ? 1 : o.dir === 'right' ? 2 : 3;
            if (image) ctx.drawImage(image, 0, row * sheet.frameHeight, sheet.frameWidth, sheet.frameHeight, q.x - 21 * zoomNow, q.y - 51 * zoomNow, 42 * zoomNow, 51 * zoomNow);
            else { ctx.fillStyle = o.color || '#6da7d6'; ctx.beginPath(); ctx.arc(q.x, q.y - 17 * zoomNow, 8 * zoomNow, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = '#fff'; ctx.font = `${10 * zoomNow}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(o.name, q.x, q.y - 54 * zoomNow);
          }}));
          actors.push({ x: p.x, y: p.y, kind: 'player', name: current.player.playerName, color: current.player.avatarColor, draw: () => {
            const q = project(p.x, p.y);
            ctx.fillStyle = 'rgba(30,40,30,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 11 * zoomNow, 5 * zoomNow, 0, 0, Math.PI * 2); ctx.fill();
            const peopleSheet = getPaintedPeopleSheet('walk');
            const peopleImage = images.current?.(peopleSheet.src);
            if (peopleImage) {
              const directionRow = p.dir === 'up' ? 0 : p.dir === 'left' ? 1 : p.dir === 'right' ? 2 : 3;
              const animationFrame = Math.floor(frame.current) % peopleSheet.columns;
              ctx.drawImage(
                peopleImage,
                animationFrame * peopleSheet.frameWidth,
                directionRow * peopleSheet.frameHeight,
                peopleSheet.frameWidth,
                peopleSheet.frameHeight,
                q.x - 24 * zoomNow,
                q.y - 57 * zoomNow,
                48 * zoomNow,
                58 * zoomNow
              );
            } else {
              ctx.fillStyle = current.player.avatarColor || '#d78a56'; ctx.beginPath(); ctx.arc(q.x, q.y - 18 * zoomNow, 8 * zoomNow, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#f3d5b4'; ctx.fillRect(q.x - 7 * zoomNow, q.y - 13 * zoomNow, 14 * zoomNow, 13 * zoomNow);
              ctx.fillStyle = '#6b4b36'; ctx.fillRect(q.x - 8 * zoomNow, q.y - 25 * zoomNow, 16 * zoomNow, 6 * zoomNow);
              ctx.fillStyle = '#4d433b'; ctx.fillRect(q.x - 7 * zoomNow, q.y - 1 * zoomNow, 5 * zoomNow, 5 * zoomNow); ctx.fillRect(q.x + 2 * zoomNow, q.y - 1 * zoomNow, 5 * zoomNow, 5 * zoomNow);
            }
            ctx.fillStyle = '#fff'; ctx.font = `${11 * zoomNow}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(current.player.playerName, q.x, q.y - 34 * zoomNow);
          }});
          actors.sort((a, b) => a.x + a.y - (b.x + b.y));
          actors.forEach(a => a.draw());

          const portals = getPortalsForMap(mapId as WorldMapId);
          portals.forEach(portal => {
            const q = project(portal.tx + 0.5, portal.ty + 0.5);
            ctx.fillStyle = 'rgba(247,213,135,.22)'; ctx.beginPath(); ctx.ellipse(q.x, q.y - 12 * zoomNow, 22 * zoomNow, 12 * zoomNow, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f4d38a'; ctx.lineWidth = 2 * zoomNow; ctx.stroke();
            ctx.fillStyle = '#fff3c8'; ctx.font = `${9 * zoomNow}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(portal.labelTh, q.x, q.y - 28 * zoomNow);
          });
        }

        if (current.sceneLocation === 'interior') {
          ctx.fillStyle = '#8b694d'; ctx.fillRect(w * .18, h * .12, w * .64, h * .72);
          ctx.fillStyle = '#d2b68b'; ctx.fillRect(w * .2, h * .16, w * .6, h * .66);
          ctx.strokeStyle = '#6e4b35'; ctx.lineWidth = 8; ctx.strokeRect(w * .2, h * .16, w * .6, h * .66);
          ctx.fillStyle = '#fff0d4'; ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('บ้านไร่', w / 2, h * .28);
          const furniture = [
            { id: 'bed', x: w * .28, y: h * .35, label: 'เตียงนอน', color: '#9a6d83' },
            { id: 'stove', x: w * .62, y: h * .35, label: 'เตา', color: '#77716b' },
            { id: 'storage_chest', x: w * .28, y: h * .57, label: 'หีบเก็บของ', color: '#9b7044' },
            { id: 'service_station', x: w * .62, y: h * .57, label: 'โต๊ะทำงาน', color: '#8a6448' },
          ] as const;
          furniture.forEach(item => {
            ctx.fillStyle = item.color;
            ctx.fillRect(item.x - 27, item.y - 18, 54, 36);
            ctx.strokeStyle = 'rgba(65,45,30,.7)'; ctx.lineWidth = 2;
            ctx.strokeRect(item.x - 27, item.y - 18, 54, 36);
            ctx.fillStyle = '#fff7e8'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(item.label, item.x, item.y + 34);
          });
          ctx.fillStyle = '#8c5e42'; ctx.fillRect(w * .42, h * .68, w * .16, h * .12);
          ctx.fillStyle = '#fff7e8'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('ประตูออก', w * .5, h * .84);
        }

        if (now - lastSync.current > 140) {
          lastSync.current = now;
          const key = current.sceneLocation + ':' + (current.room?.mapId || 'meadow');
          if (promptKey.current !== key) { promptKey.current = key; current.onPromptChange?.(null); }
        }
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
      return () => {
        cancelAnimationFrame(raf);
        observer.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }, []);

    const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      const room = propsRef.current.room;
      if (!canvas || !room) return;
      const rect = canvas.getBoundingClientRect();
      if (propsRef.current.sceneLocation === 'interior') {
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const zones = [
          { id: 'bed' as const, x: rect.width * .28, y: rect.height * .35 },
          { id: 'stove' as const, x: rect.width * .62, y: rect.height * .35 },
          { id: 'storage_chest' as const, x: rect.width * .28, y: rect.height * .57 },
          { id: 'service_station' as const, x: rect.width * .62, y: rect.height * .57 },
          { id: 'exit_door' as const, x: rect.width * .5, y: rect.height * .74 },
        ];
        const target = zones.find(zone => Math.abs(x - zone.x) <= 42 && Math.abs(y - zone.y) <= 42);
        if (target) propsRef.current.onInteriorInteract(target.id, propsRef.current.interiorKind);
        return;
      }
      const p = playerPos.current;
      const zoomNow = zoom.current;
      const x = (event.clientX - rect.left - rect.width / 2) / zoomNow / (TILE_W / 2) + p.x - p.y;
      const y = (event.clientY - rect.top - rect.height / 2) / zoomNow / (TILE_H / 2) + p.x + p.y;
      const gx = Math.floor((x + y) / 2);
      const gy = Math.floor((y - x) / 2);
      const animal = room.animals.find(a => Math.abs(a.x - gx) <= 1 && Math.abs(a.y - gy) <= 1);
      if (animal) { propsRef.current.onAnimalInteract(animal); return; }
      const villager = npcStates.current.find(npc =>
        isNpcPresentInMap(npc.id, room.mapId || 'meadow') &&
        Math.hypot(npc.x - (gx + 0.5), npc.y - (gy + 0.5)) <= 1.5 &&
        Math.hypot(npc.x - playerPos.current.x, npc.y - playerPos.current.y) <= 3.6
      );
      if (villager) { propsRef.current.onVillagerInteract(villager.id, villager.activityLabelTh); return; }
      const portal = getPortalsForMap(room.mapId || 'meadow').find(v => Math.abs(v.tx - gx) <= 1 && Math.abs(v.ty - gy) <= 1);
      if (portal) { propsRef.current.onPortalTravel(portal); return; }
      const tile = room.tiles.find(t => t.x === gx && t.y === gy);
      if (tile?.kind === 'building' && tile.buildingId) { propsRef.current.onBuildingInteract(tile.buildingId); return; }
      if (tile) propsRef.current.onTileInteract(gx, gy);
    };

    return (
      <div className="absolute inset-0 overflow-hidden" style={{ background: '#8fae8b', touchAction: 'none' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onWheel={(e) => {
            const next = Math.max(0.7, Math.min(1.5, zoom.current + (e.deltaY < 0 ? 0.08 : -0.08)));
            zoom.current = next;
            propsRef.current.onCameraZoomChange?.(next);
          }}
          className="h-full w-full outline-none"
          aria-label="โลกฟาร์ม 2D มุมมอง Isometric"
        />
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[#29402f]/75 px-4 py-2 text-xs font-semibold text-white shadow-lg pointer-events-none">
          WASD / ลูกศร เพื่อเดิน · แตะวัตถุเพื่อโต้ตอบ
        </div>
      </div>
    );
  }
);

Farm2DViewport.displayName = 'Farm2DViewport';
