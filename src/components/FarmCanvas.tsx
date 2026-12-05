import React, { useEffect, useRef } from 'react';
import { ANIMAL_PRICES, CROPS, ITEMS, MAP_HEIGHT, MAP_WIDTH, SIDE_QUESTS, VILLAGERS } from '../game/catalog';
import {
  type CharacterActionState,
  drawBuildingPixelArt,
  getAnimalSprite,
  getBridgeOverlaySprite,
  getCharacterSprite,
  getCropSprite,
  getDebrisSprite,
  getEnvironmentPropSprite,
  getFarmDecorationSprite,
  getFarmSoilSprite,
  getGadgetSprite,
  getGrassTileSprite,
  getItemSpriteCanvasImage,
  getPathTileSprite,
  getTreeSprite,
  preloadAllGameSprites,
} from '../game/pixelSprites';
import { findWalkPath, isTileWalkable } from '../game/rules';
import type {
  AnimalEntity,
  OnlinePlayer,
  PlayerProgress,
  RoomState,
  WeatherType,
} from '../game/types';

const TILE_SIZE = 48; // 16px pixel art scaled 3x integer

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'weather' | 'spark' | 'smoke' | 'heart' | 'water';
}

export interface FarmCanvasProps {
  room: RoomState | null;
  player: PlayerProgress;
  onlinePlayers: OnlinePlayer[];
  paused: boolean;
  timeOfDay: number; // 0..1 (0.25 morning, 0.5 noon, 0.75 dusk, 0.9 night)
  isRunning?: boolean;
  cameraZoom?: number;
  onPlayerMove: (x: number, y: number, dir: 'down' | 'up' | 'left' | 'right') => void;
  onTileInteract: (tx: number, ty: number) => void;
  onAnimalInteract: (animal: AnimalEntity) => void;
  onVillagerInteract: (villagerId: string) => void;
  onBuildingInteract: (buildingId: string) => void;
}

export const FarmCanvas: React.FC<FarmCanvasProps> = ({
  room,
  player,
  onlinePlayers,
  paused,
  timeOfDay,
  isRunning = false,
  cameraZoom = 1,
  onPlayerMove,
  onTileInteract,
  onAnimalInteract,
  onVillagerInteract,
  onBuildingInteract,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posRef = useRef({ x: 7.5, y: 8.5, dir: 'down' as 'down' | 'up' | 'left' | 'right', walkDist: 0 });
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const walkPathRef = useRef<Array<{ x: number; y: number }>>([]);
  const walkPendingActionRef = useRef<
    | { kind: 'villager'; id: string }
    | { kind: 'building'; id: string }
    | { kind: 'animal'; animal: AnimalEntity }
    | null
  >(null);
  const pointerDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    clientX: number;
    clientY: number;
    dragged: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    clientX: 0,
    clientY: 0,
    dragged: false,
  });
  const lastMoveEmitRef = useRef(0);
  const swingAnimRef = useRef(0);
  const swingActionRef = useRef<'hoe' | 'water' | 'harvest'>('hoe');
  const stormFlashRef = useRef(0);

  // Store latest props in refs so rAF never tears down
  const propsRef = useRef({
    room,
    player,
    onlinePlayers,
    paused,
    timeOfDay,
    isRunning,
    cameraZoom,
    onPlayerMove,
    onTileInteract,
    onAnimalInteract,
    onVillagerInteract,
    onBuildingInteract,
  });
  propsRef.current = {
    room,
    player,
    onlinePlayers,
    paused,
    timeOfDay,
    isRunning,
    cameraZoom,
    onPlayerMove,
    onTileInteract,
    onAnimalInteract,
    onVillagerInteract,
    onBuildingInteract,
  };

  // Pre-allocated zero-GC particle pool
  const particlesRef = useRef<Particle[]>(
    Array.from({ length: 140 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: '#ffffff',
      kind: 'weather',
    }))
  );

  const spawnParticle = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    color: string,
    kind: Particle['kind']
  ) => {
    const pool = particlesRef.current;
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i].active) {
        pool[i].active = true;
        pool[i].x = x;
        pool[i].y = y;
        pool[i].vx = vx;
        pool[i].vy = vy;
        pool[i].life = 0;
        pool[i].maxLife = maxLife;
        pool[i].size = size;
        pool[i].color = color;
        pool[i].kind = kind;
        return;
      }
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    preloadAllGameSprites();

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas.width = Math.max(320, Math.floor(rect.width));
      canvas.height = Math.max(240, Math.floor(rect.height));
      ctx.imageSmoothingEnabled = false;
    };
    resize();

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const handleTriggerAt = (tx: number, ty: number) => {
      const p = propsRef.current;
      if (p.paused || !p.room) return;
      const activeItem = p.player.inventory[p.player.hotbarSelection]?.itemId;
      swingActionRef.current =
        activeItem === 'watering_can' ? 'water' : activeItem === 'hand' ? 'harvest' : 'hoe';
      swingAnimRef.current = 0.28;

      // 1. Check nearby villager
      for (const v of Object.values(VILLAGERS)) {
        if (Math.hypot(v.homeX - tx, v.homeY - ty) <= 1.2) {
          p.onVillagerInteract(v.id);
          return;
        }
      }

      // 2. Check animal at tile
      const animal = p.room.animals.find((a) => Math.hypot(a.x - tx, a.y - ty) <= 1.1);
      if (animal) {
        swingActionRef.current = 'harvest';
        spawnParticle(
          animal.x * TILE_SIZE + 24,
          animal.y * TILE_SIZE,
          0,
          -28,
          0.9,
          6,
          '#ff5c8a',
          'heart'
        );
        p.onAnimalInteract(animal);
        return;
      }

      // 3. Check building tile
      const tile = p.room.tiles.find((t) => t.x === tx && t.y === ty);
      if (tile?.buildingId) {
        p.onBuildingInteract(tile.buildingId);
        return;
      }

      // 4. Farm tile interaction
      if (activeItem === 'watering_can') {
        for (let i = 0; i < 6; i++) {
          spawnParticle(
            tx * TILE_SIZE + 24 + (Math.random() - 0.5) * 18,
            ty * TILE_SIZE + 20,
            (Math.random() - 0.5) * 35,
            25 + Math.random() * 25,
            0.45,
            4,
            '#60c6f7',
            'water'
          );
        }
      } else {
        if (tile?.crop && tile.crop.stage >= (CROPS[tile.crop.cropId]?.maxStage || 3)) {
          swingActionRef.current = 'harvest';
        }
        for (let i = 0; i < 5; i++) {
          spawnParticle(
            tx * TILE_SIZE + 24 + (Math.random() - 0.5) * 16,
            ty * TILE_SIZE + 28,
            (Math.random() - 0.5) * 40,
            -25 - Math.random() * 25,
            0.4,
            4,
            '#e8b954',
            'spark'
          );
        }
      }

      p.onTileInteract(tx, ty);
    };

    const getFacingTile = () => {
      const pos = posRef.current;
      let tx = Math.floor(pos.x);
      let ty = Math.floor(pos.y);
      if (pos.dir === 'up') ty -= 1;
      if (pos.dir === 'down') ty += 1;
      if (pos.dir === 'left') tx -= 1;
      if (pos.dir === 'right') tx += 1;
      return { tx, ty };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        keysRef.current.add(k);
      }
      if ((k === ' ' || k === 'e') && !e.repeat) {
        if (propsRef.current.paused) return;
        e.preventDefault();
        const { tx, ty } = getFacingTile();
        const room = propsRef.current.room;
        if (room) {
          const curTile = room.tiles.find((t) => t.x === tx && t.y === ty);
          if (curTile?.buildingId) {
            handleTriggerAt(tx, ty);
            return;
          }
          const pPos = posRef.current;
          for (const v of Object.values(VILLAGERS)) {
            if (Math.hypot(v.homeX + 0.5 - pPos.x, v.homeY + 0.5 - pPos.y) <= 2.1) {
              propsRef.current.onVillagerInteract(v.id);
              return;
            }
          }
          const nearAni = room.animals.find(
            (a) => Math.hypot(a.x + 0.5 - pPos.x, a.y + 0.5 - pPos.y) <= 1.8
          );
          if (nearAni) {
            handleTriggerAt(Math.round(nearAni.x), Math.round(nearAni.y));
            return;
          }
        }
        handleTriggerAt(tx, ty);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const clearInputs = () => {
      keysRef.current.clear();
      pointerDragRef.current.active = false;
      pointerDragRef.current.pointerId = null;
      pointerDragRef.current.dragged = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let lastTime = performance.now();
    let wasPaused = false;
    const signWidthCache = new Map<string, number>();

    const isWalkable = (room: RoomState, wx: number, wy: number) =>
      isTileWalkable(room.tiles, room.width, room.height, Math.floor(wx), Math.floor(wy));

    const computeCamera = (cw: number, ch: number) => {
      const zoom = propsRef.current.cameraZoom || 1;
      const viewW = cw / zoom;
      const viewH = ch / zoom;
      const worldW = MAP_WIDTH * TILE_SIZE;
      const worldH = MAP_HEIGHT * TILE_SIZE;
      const topPad = 76;
      let camX = posRef.current.x * TILE_SIZE - viewW / 2;
      let camY = posRef.current.y * TILE_SIZE - viewH / 2;
      if (worldW <= viewW) {
        camX = -(viewW - worldW) / 2;
      } else {
        camX = Math.max(0, Math.min(worldW - viewW, camX));
      }
      if (worldH + topPad <= viewH) {
        camY = -(viewH - worldH + topPad) / 2;
      } else {
        camY = Math.max(-topPad, Math.min(worldH - viewH + 24, camY));
      }
      return { camX: Math.round(camX), camY: Math.round(camY), zoom, viewW, viewH };
    };

    const clientToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const { camX, camY, zoom } = computeCamera(canvas.width, canvas.height);
      const sx = (((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width) / zoom + camX;
      const sy = (((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height) / zoom + camY;
      return {
        wx: sx / TILE_SIZE,
        wy: sy / TILE_SIZE,
        tx: Math.floor(sx / TILE_SIZE),
        ty: Math.floor(sy / TILE_SIZE),
      };
    };

    const resolveDirStable = (
      dx: number,
      dy: number,
      currentDir: 'down' | 'up' | 'left' | 'right'
    ): 'down' | 'up' | 'left' | 'right' => {
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (ax < 0.01 && ay < 0.01) return currentDir;
      if (ax > ay * 1.18) return dx >= 0 ? 'right' : 'left';
      if (ay > ax * 1.18) return dy >= 0 ? 'down' : 'up';
      if (currentDir === 'left' || currentDir === 'right') {
        return dx >= 0 ? 'right' : 'left';
      }
      return dy >= 0 ? 'down' : 'up';
    };

    const faceToward = (targetX: number, targetY: number) => {
      const dx = targetX - posRef.current.x;
      const dy = targetY - posRef.current.y;
      if (Math.hypot(dx, dy) < 0.08) return;
      posRef.current.dir = resolveDirStable(dx, dy, posRef.current.dir);
    };

    const handleTapAt = (clientX: number, clientY: number) => {
      const curRoom = propsRef.current.room;
      if (propsRef.current.paused || !curRoom) return;
      const { wx, wy, tx, ty } = clientToWorld(clientX, clientY);
      if (tx < 0 || ty < 0 || tx >= curRoom.width || ty >= curRoom.height) return;

      const tile = curRoom.tiles.find((t) => t.x === tx && t.y === ty);
      const nearVillager = Object.values(VILLAGERS).find(
        (v) => Math.hypot(v.homeX - tx, v.homeY - ty) <= 1.2 || Math.hypot(v.homeX + 0.5 - wx, v.homeY + 0.5 - wy) <= 0.95
      );

      if (nearVillager) {
        const distToV = Math.hypot(nearVillager.homeX + 0.5 - posRef.current.x, nearVillager.homeY + 0.5 - posRef.current.y);
        if (distToV <= 2.6) {
          walkPathRef.current = [];
          walkPendingActionRef.current = null;
          faceToward(nearVillager.homeX + 0.5, nearVillager.homeY + 0.5);
          propsRef.current.onVillagerInteract(nearVillager.id);
        } else {
          const path = findWalkPath(
            curRoom.tiles,
            curRoom.width,
            curRoom.height,
            posRef.current.x,
            posRef.current.y,
            nearVillager.homeX,
            nearVillager.homeY
          );
          if (path.length > 0) {
            walkPathRef.current = path;
            walkPendingActionRef.current = { kind: 'villager', id: nearVillager.id };
          } else {
            propsRef.current.onVillagerInteract(nearVillager.id);
          }
        }
        return;
      }

      const nearAnimal = curRoom.animals.find(
        (a) => Math.hypot(a.x - tx, a.y - ty) <= 1.1 || Math.hypot(a.x + 0.5 - wx, a.y + 0.5 - wy) <= 0.95
      );
      if (nearAnimal) {
        const distToA = Math.hypot(nearAnimal.x + 0.5 - posRef.current.x, nearAnimal.y + 0.5 - posRef.current.y);
        if (distToA <= 2.2) {
          walkPathRef.current = [];
          walkPendingActionRef.current = null;
          faceToward(nearAnimal.x + 0.5, nearAnimal.y + 0.5);
          handleTriggerAt(Math.round(nearAnimal.x), Math.round(nearAnimal.y));
        } else {
          const path = findWalkPath(
            curRoom.tiles,
            curRoom.width,
            curRoom.height,
            posRef.current.x,
            posRef.current.y,
            nearAnimal.x,
            nearAnimal.y
          );
          if (path.length > 0) {
            walkPathRef.current = path;
            walkPendingActionRef.current = { kind: 'animal', animal: nearAnimal };
          } else {
            handleTriggerAt(Math.round(nearAnimal.x), Math.round(nearAnimal.y));
          }
        }
        return;
      }

      if (tile?.buildingId) {
        const distToB = Math.hypot(tx + 0.5 - posRef.current.x, ty + 0.5 - posRef.current.y);
        if (distToB <= 2.6) {
          walkPathRef.current = [];
          walkPendingActionRef.current = null;
          faceToward(tx + 0.5, ty + 0.5);
          propsRef.current.onBuildingInteract(tile.buildingId);
        } else {
          const path = findWalkPath(
            curRoom.tiles,
            curRoom.width,
            curRoom.height,
            posRef.current.x,
            posRef.current.y,
            tx,
            ty
          );
          if (path.length > 0) {
            walkPathRef.current = path;
            walkPendingActionRef.current = { kind: 'building', id: tile.buildingId };
          } else {
            propsRef.current.onBuildingInteract(tile.buildingId);
          }
        }
        return;
      }

      const activeSlotId = propsRef.current.player.inventory[propsRef.current.player.hotbarSelection]?.itemId;
      const activeItemDef = activeSlotId ? ITEMS[activeSlotId] : undefined;
      const canPlaceDecorNearby =
        Boolean(activeItemDef?.gadgetType) &&
        (tile?.kind === 'grass' || tile?.kind === 'farmable' || tile?.kind === 'plaza');

      const dist = Math.hypot(tx + 0.5 - posRef.current.x, ty + 0.5 - posRef.current.y);
      if (
        dist <= 1.85 &&
        (tile?.kind === 'farmable' ||
          tile?.kind === 'water' ||
          canPlaceDecorNearby ||
          (activeSlotId === 'hand' && tile?.gadget))
      ) {
        walkPathRef.current = [];
        walkPendingActionRef.current = null;
        faceToward(tx + 0.5, ty + 0.5);
        handleTriggerAt(tx, ty);
        return;
      }

      // Tap anywhere else on the map -> smooth BFS pathfind walk to destination
      walkPendingActionRef.current = null;
      const path = findWalkPath(
        curRoom.tiles,
        curRoom.width,
        curRoom.height,
        posRef.current.x,
        posRef.current.y,
        tx,
        ty
      );
      if (path.length > 0) {
        walkPathRef.current = path;
      } else if (isWalkable(curRoom, wx, wy) && Math.hypot(wx - posRef.current.x, wy - posRef.current.y) > 0.18) {
        walkPathRef.current = [{ x: wx, y: wy }];
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (propsRef.current.paused || !propsRef.current.room) return;
      const { tx, ty } = clientToWorld(e.clientX, e.clientY);
      hoverTileRef.current = { x: tx, y: ty };
      pointerDragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        clientX: e.clientX,
        clientY: e.clientY,
        dragged: false,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      const { tx, ty } = clientToWorld(e.clientX, e.clientY);
      hoverTileRef.current = { x: tx, y: ty };

      const drag = pointerDragRef.current;
      if (!drag.active || (drag.pointerId !== null && drag.pointerId !== e.pointerId)) return;
      drag.clientX = e.clientX;
      drag.clientY = e.clientY;
      if (!drag.dragged && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 12) {
        drag.dragged = true;
        walkPathRef.current = [];
        walkPendingActionRef.current = null;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const drag = pointerDragRef.current;
      if (!drag.active || (drag.pointerId !== null && drag.pointerId !== e.pointerId)) return;
      const wasDragged = drag.dragged;
      drag.active = false;
      drag.pointerId = null;
      drag.dragged = false;
      if (!wasDragged) {
        handleTapAt(e.clientX, e.clientY);
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      const drag = pointerDragRef.current;
      if (drag.pointerId === null || drag.pointerId === e.pointerId) {
        drag.active = false;
        drag.pointerId = null;
        drag.dragged = false;
      }
    };

    canvas.dataset.playerX = posRef.current.x.toFixed(2);
    canvas.dataset.playerY = posRef.current.y.toFixed(2);

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const { room: curRoom, player: curPlayer, onlinePlayers: peers, paused: isPaused, timeOfDay: tod } =
        propsRef.current;

      if (isPaused && wasPaused) {
        timerId = setTimeout(() => {
          rafId = requestAnimationFrame(loop);
        }, 250);
        return;
      }
      wasPaused = isPaused;

      let playerMoving = false;
      let playerRunning = Boolean(propsRef.current.isRunning || keysRef.current.has('shift'));

      if (curRoom && !isPaused) {
        // Movement: Keyboard overrides touch path/drag; else drag steering; else tap-to-walk BFS path
        let mx = 0;
        let my = 0;
        let moved = false;
        const keys = keysRef.current;
        if (keys.has('w') || keys.has('arrowup')) my -= 1;
        if (keys.has('s') || keys.has('arrowdown')) my += 1;
        if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
        if (keys.has('d') || keys.has('arrowright')) mx += 1;

        const prevDir = posRef.current.dir;
        const speed = playerRunning ? 6.8 : 4.6;
        if (mx !== 0 || my !== 0) {
          walkPathRef.current = [];
          walkPendingActionRef.current = null;
          pointerDragRef.current.dragged = false;

          const len = Math.hypot(mx, my);
          mx /= len;
          my /= len;
          const nx = posRef.current.x + mx * speed * dt;
          const ny = posRef.current.y + my * speed * dt;

          posRef.current.dir = resolveDirStable(mx, my, posRef.current.dir);

          if (isWalkable(curRoom, nx, posRef.current.y)) {
            posRef.current.x = nx;
          }
          if (isWalkable(curRoom, posRef.current.x, ny)) {
            posRef.current.y = ny;
          }
          posRef.current.walkDist += speed * dt;
          moved = true;
        } else if (pointerDragRef.current.active && pointerDragRef.current.dragged) {
          const { wx, wy } = clientToWorld(pointerDragRef.current.clientX, pointerDragRef.current.clientY);
          const dx = wx - posRef.current.x;
          const dy = wy - posRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.22) {
            const step = Math.min(dist, speed * dt);
            const ux = dx / dist;
            const uy = dy / dist;
            posRef.current.dir = resolveDirStable(ux, uy, posRef.current.dir);
            const nx = posRef.current.x + ux * step;
            const ny = posRef.current.y + uy * step;
            if (isWalkable(curRoom, nx, posRef.current.y)) {
              posRef.current.x = nx;
            }
            if (isWalkable(curRoom, posRef.current.x, ny)) {
              posRef.current.y = ny;
            }
            posRef.current.walkDist += step;
            moved = true;
          }
        } else if (walkPathRef.current.length > 0) {
          let budget = speed * dt;
          while (budget > 0 && walkPathRef.current.length > 0) {
            const wp = walkPathRef.current[0];
            const dx = wp.x - posRef.current.x;
            const dy = wp.y - posRef.current.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= 0.1) {
              posRef.current.x = wp.x;
              posRef.current.y = wp.y;
              walkPathRef.current.shift();
              continue;
            }
            if (dist > 0.14) {
              posRef.current.dir = resolveDirStable(dx, dy, posRef.current.dir);
            }
            const step = Math.min(dist, budget);
            const nx = posRef.current.x + (dx / dist) * step;
            const ny = posRef.current.y + (dy / dist) * step;
            if (isWalkable(curRoom, nx, posRef.current.y)) {
              posRef.current.x = nx;
            }
            if (isWalkable(curRoom, posRef.current.x, ny)) {
              posRef.current.y = ny;
            }
            posRef.current.walkDist += step;
            budget -= step;
            moved = true;
            if (Math.hypot(wp.x - posRef.current.x, wp.y - posRef.current.y) <= 0.1) {
              walkPathRef.current.shift();
            }
          }

          if (walkPathRef.current.length === 0 && walkPendingActionRef.current) {
            const pending = walkPendingActionRef.current;
            walkPendingActionRef.current = null;
            if (pending.kind === 'villager') {
              const v = VILLAGERS[pending.id];
              if (v) faceToward(v.homeX + 0.5, v.homeY + 0.5);
              propsRef.current.onVillagerInteract(pending.id);
            } else if (pending.kind === 'building') {
              propsRef.current.onBuildingInteract(pending.id);
            } else if (pending.kind === 'animal') {
              faceToward(pending.animal.x + 0.5, pending.animal.y + 0.5);
              handleTriggerAt(Math.round(pending.animal.x), Math.round(pending.animal.y));
            }
          }
        }

        if (moved) {
          playerMoving = true;
          if (playerRunning && Math.random() < 0.25) {
            spawnParticle(
              posRef.current.x * TILE_SIZE + (Math.random() - 0.5) * 10,
              posRef.current.y * TILE_SIZE + 12,
              (Math.random() - 0.5) * 20,
              -10,
              0.35,
              4,
              'rgba(220, 200, 165, 0.55)',
              'smoke'
            );
          }
          canvas.dataset.playerX = posRef.current.x.toFixed(2);
          canvas.dataset.playerY = posRef.current.y.toFixed(2);
          if (posRef.current.dir !== prevDir || now - lastMoveEmitRef.current > 85) {
            lastMoveEmitRef.current = now;
            propsRef.current.onPlayerMove(
              Number(posRef.current.x.toFixed(2)),
              Number(posRef.current.y.toFixed(2)),
              posRef.current.dir
            );
          }
        }

        if (swingAnimRef.current > 0) {
          swingAnimRef.current = Math.max(0, swingAnimRef.current - dt);
        }

        // Ambient chimney smoke
        if (Math.random() < 0.08) {
          spawnParticle(
            5 * TILE_SIZE + 14,
            2 * TILE_SIZE + 4,
            6 + Math.random() * 8,
            -22 - Math.random() * 10,
            1.6,
            6,
            'rgba(240,235,230,0.6)',
            'smoke'
          );
        }

        // Weather & seasonal particles
        const weather: WeatherType = curRoom.weather;
        if (weather === 'rainy' || weather === 'storm') {
          const density = weather === 'storm' ? 0.92 : 0.65;
          if (Math.random() < density) {
            const { camX, camY } = computeCamera(canvas.width, canvas.height);
            spawnParticle(
              camX + Math.random() * canvas.width,
              camY - 10,
              weather === 'storm' ? -95 : -45,
              weather === 'storm' ? 420 : 320,
              1.1,
              weather === 'storm' ? 3 : 2,
              weather === 'storm' ? '#a5d8ff' : '#8ecae6',
              'weather'
            );
          }
          if (weather === 'storm' && Math.random() < 0.004) {
            stormFlashRef.current = 0.25;
          }
        } else if (weather === 'snow') {
          if (Math.random() < 0.55) {
            const { camX, camY } = computeCamera(canvas.width, canvas.height);
            spawnParticle(
              camX + Math.random() * canvas.width,
              camY - 10,
              (Math.random() - 0.5) * 35,
              55 + Math.random() * 35,
              3.2,
              4,
              '#ffffff',
              'weather'
            );
          }
        } else if (curRoom.season === 'spring' && Math.random() < 0.14) {
          const { camX, camY } = computeCamera(canvas.width, canvas.height);
          spawnParticle(
            camX + Math.random() * canvas.width,
            camY - 10,
            24 + Math.random() * 20,
            32 + Math.random() * 22,
            3.5,
            4,
            '#ffb3d1',
            'weather'
          );
        } else if (curRoom.season === 'autumn' && Math.random() < 0.14) {
          const { camX, camY } = computeCamera(canvas.width, canvas.height);
          spawnParticle(
            camX + Math.random() * canvas.width,
            camY - 10,
            28 + Math.random() * 20,
            36 + Math.random() * 22,
            3.5,
            4,
            Math.random() < 0.5 ? '#e67e22' : '#d63031',
            'weather'
          );
        }

        if (stormFlashRef.current > 0) {
          stormFlashRef.current = Math.max(0, stormFlashRef.current - dt);
        }

        // Update particles in-place
        const pool = particlesRef.current;
        for (let i = 0; i < pool.length; i++) {
          const pt = pool[i];
          if (!pt.active) continue;
          pt.life += dt;
          if (pt.life >= pt.maxLife) {
            pt.active = false;
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
        }
      }

      // Render frame
      ctx.fillStyle = '#1e2b18';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (curRoom) {
        const { camX, camY, zoom, viewW, viewH } = computeCamera(canvas.width, canvas.height);
        ctx.save();
        ctx.scale(zoom, zoom);
        ctx.translate(-camX, -camY);
        ctx.imageSmoothingEnabled = false;

        const biome = curRoom.mapId || 'meadow';
        const waterFrame = Math.floor(now / 550) % 2;
        const tileGrid = curRoom.tiles;
        const getNeighbor = (nx: number, ny: number) => {
          if (nx < 0 || ny < 0 || nx >= curRoom.width || ny >= curRoom.height) return undefined;
          return tileGrid[ny * curRoom.width + nx];
        };

        // 1. Ground pass: paint every tile + organic edge blending
        for (const tile of curRoom.tiles) {
          const px = tile.x * TILE_SIZE;
          const py = tile.y * TILE_SIZE;
          if (
            px + TILE_SIZE < camX ||
            py + TILE_SIZE < camY ||
            px > camX + viewW ||
            py > camY + viewH
          ) continue;

          if (tile.kind === 'farmable') {
            const sp = getFarmSoilSprite(tile.tilled, tile.watered, curRoom.season, biome);
            ctx.drawImage(sp, px, py, TILE_SIZE, TILE_SIZE);
          } else if (tile.kind === 'bridge') {
            const wsp = getPathTileSprite('water', waterFrame, biome);
            ctx.drawImage(wsp, px, py, TILE_SIZE, TILE_SIZE);
            const bsp = getPathTileSprite('bridge', waterFrame, biome);
            ctx.drawImage(bsp, px, py, TILE_SIZE, TILE_SIZE);
          } else if (tile.kind === 'path' || tile.kind === 'plaza' || tile.kind === 'water') {
            const sp = getPathTileSprite(tile.kind, waterFrame, biome);
            ctx.drawImage(sp, px, py, TILE_SIZE, TILE_SIZE);
          } else {
            const variant = (tile.x * 7 + tile.y * 13) % 6;
            const sp = getGrassTileSprite(curRoom.season, variant, biome);
            ctx.drawImage(sp, px, py, TILE_SIZE, TILE_SIZE);
          }

          // Natural border smoothing between terrain types so tiles never look boxy
          if (tile.kind === 'water') {
            const nTop = getNeighbor(tile.x, tile.y - 1);
            const nBot = getNeighbor(tile.x, tile.y + 1);
            const nL = getNeighbor(tile.x - 1, tile.y);
            const nR = getNeighbor(tile.x + 1, tile.y);
            const isShore = (n?: typeof tile) => n && n.kind !== 'water' && n.kind !== 'bridge';
            ctx.fillStyle = 'rgba(216, 244, 255, 0.52)';
            if (isShore(nTop)) ctx.fillRect(px, py + 3, TILE_SIZE, 2);
            if (isShore(nBot)) ctx.fillRect(px, py + TILE_SIZE - 5, TILE_SIZE, 2);
            if (isShore(nL)) ctx.fillRect(px + 3, py, 2, TILE_SIZE);
            if (isShore(nR)) ctx.fillRect(px + TILE_SIZE - 5, py, 2, TILE_SIZE);
            ctx.fillStyle = '#927955';
            if (isShore(nTop)) ctx.fillRect(px, py, TILE_SIZE, 3);
            if (isShore(nBot)) ctx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);
            if (isShore(nL)) ctx.fillRect(px, py, 3, TILE_SIZE);
            if (isShore(nR)) ctx.fillRect(px + TILE_SIZE - 3, py, 3, TILE_SIZE);
          } else if (tile.kind === 'path' || tile.kind === 'farmable') {
            const nTop = getNeighbor(tile.x, tile.y - 1);
            const nBot = getNeighbor(tile.x, tile.y + 1);
            const nL = getNeighbor(tile.x - 1, tile.y);
            const nR = getNeighbor(tile.x + 1, tile.y);
            const grassEdge = curRoom.season === 'winter' ? 'rgba(220, 238, 250, 0.6)' : 'rgba(98, 160, 62, 0.55)';
            ctx.fillStyle = grassEdge;
            if (nTop?.kind === 'grass') {
              ctx.fillRect(px + 4, py, 8, 3);
              ctx.fillRect(px + 26, py, 10, 2);
            }
            if (nBot?.kind === 'grass') {
              ctx.fillRect(px + 8, py + TILE_SIZE - 3, 10, 3);
              ctx.fillRect(px + 30, py + TILE_SIZE - 2, 8, 2);
            }
            if (nL?.kind === 'grass') {
              ctx.fillRect(px, py + 6, 3, 9);
              ctx.fillRect(px, py + 28, 2, 10);
            }
            if (nR?.kind === 'grass') {
              ctx.fillRect(px + TILE_SIZE - 3, py + 10, 3, 9);
              ctx.fillRect(px + TILE_SIZE - 2, py + 30, 2, 8);
            }
          }
        }

        // 1.3. Pond lilypads, shore rocks & animated fishing bobber (matching Cozy-Farming pond!)
        const pondLilyPads = [
          { x: 11.45, y: 13.55 },
          { x: 13.7, y: 14.4 },
          { x: 12.1, y: 15.1 },
        ];
        for (const pad of pondLilyPads) {
          const lx = pad.x * TILE_SIZE;
          const ly = pad.y * TILE_SIZE + Math.sin(now / 700 + pad.x) * 1.2;
          ctx.fillStyle = '#3f9142';
          ctx.beginPath();
          ctx.ellipse(lx, ly, 9, 6, 0, 0.25, Math.PI * 1.9);
          ctx.fill();
          ctx.fillStyle = '#6ec659';
          ctx.beginPath();
          ctx.ellipse(lx - 1, ly - 1, 6, 4, 0, 0.25, Math.PI * 1.9);
          ctx.fill();
        }
        // Bobber
        const bobY = 14.35 * TILE_SIZE + Math.sin(now / 380) * 1.8;
        const bobX = 12.65 * TILE_SIZE;
        ctx.strokeStyle = 'rgba(224, 247, 255, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(bobX, bobY + 3, 7 + Math.sin(now / 380) * 2, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bobX - 2, bobY - 3, 4, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bobX - 2, bobY, 4, 3);

        // 1.4. River-head Waterfall cascade (x=15, y=1)
        const wfImg = getEnvironmentPropSprite('waterfall');
        if (wfImg) {
          ctx.drawImage(wfImg, 14.72 * TILE_SIZE, 0.8 * TILE_SIZE, TILE_SIZE * 1.56, TILE_SIZE * 1.52);
          const splash = Math.floor(now / 200) % 3;
          ctx.fillStyle = 'rgba(235, 250, 255, 0.85)';
          ctx.fillRect(15.15 * TILE_SIZE + splash * 5, 2.02 * TILE_SIZE, 6, 3);
          ctx.fillRect(15.6 * TILE_SIZE - splash * 4, 2.08 * TILE_SIZE, 7, 3);
        }

        // 1.5. Wooden bridge prop spanning river crossing (x=15, y=8..9)
        const bridgeImg = getBridgeOverlaySprite();
        if (bridgeImg) {
          ctx.save();
          ctx.translate(15.5 * TILE_SIZE, 9 * TILE_SIZE);
          ctx.rotate(Math.PI / 2);
          ctx.drawImage(bridgeImg, -TILE_SIZE * 1.25, -TILE_SIZE * 0.92, TILE_SIZE * 2.5, TILE_SIZE * 1.84);
          ctx.restore();
        }

        // 2. Object pass: trees, bushes, flowers, debris, gadgets & multi-stage crops
        for (const tile of curRoom.tiles) {
          const px = tile.x * TILE_SIZE;
          const py = tile.y * TILE_SIZE;
          if (
            px + TILE_SIZE < camX - 24 ||
            py + TILE_SIZE < camY - 24 ||
            px > camX + viewW + 24 ||
            py > camY + viewH + 24
          ) continue;

          if (tile.kind === 'tree') {
            const tVar = tile.x * 5 + tile.y * 11;
            ctx.drawImage(getTreeSprite(curRoom.season, biome, tVar), px - 14, py - 26, 76, 76);
          } else if (tile.kind === 'grass' && !tile.gadget) {
            const scatter = Math.abs(Math.sin(tile.x * 12.9898 + tile.y * 78.233) * 43758.5453) % 1;
            if (scatter < 0.032) {
              ctx.drawImage(getFarmDecorationSprite('bush'), px + 2, py - 2, TILE_SIZE - 4, TILE_SIZE - 4);
            } else if (scatter < 0.085) {
              ctx.drawImage(getFarmDecorationSprite('flowers_pink'), px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
            } else if (scatter < 0.14) {
              ctx.drawImage(getFarmDecorationSprite('flowers'), px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
            }
          }
          if (tile.weed) {
            ctx.drawImage(getDebrisSprite('weed', biome), px, py, TILE_SIZE, TILE_SIZE);
          }
          if (tile.rock) {
            ctx.drawImage(getDebrisSprite('rock', biome), px, py, TILE_SIZE, TILE_SIZE);
          }
          if (tile.gadget) {
            const gsp = getGadgetSprite(tile.gadget);
            if (tile.gadget === 'stone_well') {
              ctx.drawImage(gsp, px - 6, py - 14, TILE_SIZE + 12, TILE_SIZE + 14);
            } else if (tile.gadget === 'scarecrow') {
              ctx.drawImage(gsp, px - 7, py - 18, TILE_SIZE + 14, TILE_SIZE + 18);
            } else if (tile.gadget === 'fence' || tile.gadget === 'gate') {
              ctx.drawImage(gsp, px, py - 4, TILE_SIZE, TILE_SIZE + 4);
            } else {
              ctx.drawImage(gsp, px, py, TILE_SIZE, TILE_SIZE);
            }
          }

          if (tile.crop) {
            const cropDef = CROPS[tile.crop.cropId];
            const sp = getCropSprite(tile.crop.cropId, tile.crop.stage, tile.crop.wilted);
            const sway =
              !tile.crop.wilted && tile.crop.stage >= 2
                ? Math.round(Math.sin(now / 420 + tile.x * 0.7) * 1.5)
                : 0;
            if (tile.crop.stage >= 3 && !tile.crop.wilted) {
              ctx.drawImage(sp, px - 6 + sway, py - 14, 60, 60);
            } else if (tile.crop.stage === 2 && !tile.crop.wilted) {
              ctx.drawImage(sp, px - 2 + sway, py - 8, TILE_SIZE + 4, TILE_SIZE + 4);
            } else {
              ctx.drawImage(sp, px + sway, py - 2, TILE_SIZE, TILE_SIZE);
            }

            if (tile.crop.fertilized && !tile.crop.wilted) {
              ctx.fillStyle = '#fde047';
              ctx.fillRect(px + 6, py + TILE_SIZE - 8, 4, 4);
            }
            if (cropDef && tile.crop.stage >= cropDef.maxStage && !tile.crop.wilted) {
              const bob = Math.sin(now / 260 + tile.x) * 3;
              ctx.fillStyle = '#fde047';
              ctx.fillRect(px + TILE_SIZE / 2 - 3, py - 8 + bob, 6, 6);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(px + TILE_SIZE / 2 - 1, py - 6 + bob, 2, 2);
            }
          }
        }

        // Region-specific ambience
        if (biome === 'whisperwood') {
          for (let i = 0; i < 9; i++) {
            const fx = (3 + (i * 7) % 22) * TILE_SIZE + Math.sin(now / 620 + i) * 7;
            const fy = (2 + (i * 5) % 13) * TILE_SIZE + Math.cos(now / 760 + i) * 5;
            const pulse = 0.35 + (Math.sin(now / 300 + i * 1.7) + 1) * 0.28;
            ctx.fillStyle = `rgba(207, 255, 137, ${pulse})`;
            ctx.fillRect(fx, fy, 3, 3);
            ctx.fillStyle = `rgba(207, 255, 137, ${pulse * 0.22})`;
            ctx.fillRect(fx - 2, fy - 2, 7, 7);
          }
        } else if (biome === 'moonlake') {
          for (let i = 0; i < 8; i++) {
            const sx = (23 + (i % 3)) * TILE_SIZE + Math.sin(now / 480 + i) * 8;
            const sy = (5 + Math.floor(i / 3)) * TILE_SIZE + Math.cos(now / 530 + i) * 6;
            ctx.fillStyle = 'rgba(226, 250, 255, 0.72)';
            ctx.fillRect(sx, sy, 5, 2);
            ctx.fillStyle = 'rgba(226, 250, 255, 0.28)';
            ctx.fillRect(sx - 3, sy + 3, 9, 1);
          }
        } else if (biome === 'suncoast') {
          for (let i = 0; i < 7; i++) {
            const sx = (23 + (i % 4)) * TILE_SIZE + Math.sin(now / 570 + i) * 7;
            const sy = (7 + Math.floor(i / 4)) * TILE_SIZE + Math.cos(now / 680 + i) * 5;
            ctx.fillStyle = 'rgba(255, 246, 190, 0.68)';
            ctx.fillRect(sx, sy, 4, 2);
            ctx.fillStyle = 'rgba(255, 246, 190, 0.24)';
            ctx.fillRect(sx - 2, sy + 3, 8, 1);
          }
        } else if (biome === 'frostpeak') {
          for (let i = 0; i < 10; i++) {
            const sx = (2 + (i * 5) % 24) * TILE_SIZE + Math.sin(now / 800 + i) * 5;
            const sy = (2 + (i * 3) % 13) * TILE_SIZE + Math.cos(now / 900 + i) * 4;
            ctx.fillStyle = 'rgba(245, 252, 255, 0.55)';
            ctx.fillRect(sx, sy, 2, 2);
          }
        }

        // 2. Multi-tile Buildings (drawn at anchor tile)
        drawBuildingPixelArt(ctx, 'farmhouse', 2 * TILE_SIZE, 2 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'shipping_bin', 6 * TILE_SIZE, 4 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'barn', 2 * TILE_SIZE, 12 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'windmill', 17 * TILE_SIZE, 2 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'shop', 20 * TILE_SIZE, 2 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'fountain', 21 * TILE_SIZE, 9 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'guild_market', 18 * TILE_SIZE, 14 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);

        // 2.5. Cozy Farm & Village Scenery Props (barrels, hay cart, mailbox, benches, lamps, market stalls)
        const drawEnvProp = (
          key: Parameters<typeof getEnvironmentPropSprite>[0],
          tx: number,
          ty: number,
          wTiles: number,
          hTiles: number,
          isLamp = false
        ) => {
          const img = getEnvironmentPropSprite(key);
          if (!img) return;
          const dx = tx * TILE_SIZE;
          const dy = ty * TILE_SIZE;
          const dw = wTiles * TILE_SIZE;
          const dh = hTiles * TILE_SIZE;
          ctx.fillStyle = 'rgba(32, 20, 10, 0.22)';
          ctx.beginPath();
          ctx.ellipse(dx + dw * 0.5, dy + dh - 3, dw * 0.36, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(img, dx, dy, dw, dh);
          if (isLamp && tod > 0.56) {
            const gAlpha = Math.min(0.42, (tod - 0.56) * 1.1);
            const grad = ctx.createRadialGradient(dx + dw * 0.5, dy + dh * 0.28, 4, dx + dw * 0.5, dy + dh * 0.28, 36);
            grad.addColorStop(0, `rgba(255, 224, 120, ${gAlpha})`);
            grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(dx + dw * 0.5 - 36, dy + dh * 0.28 - 36, 72, 72);
          }
        };

        drawEnvProp('barrel', 1.18, 3.82, 0.92, 0.92);
        drawEnvProp('crate', 1.25, 4.68, 1.02, 1.02);
        drawEnvProp('mailbox', 7.05, 4.18, 0.72, 0.95);
        drawEnvProp('clothesline', 7.45, 2.25, 1.45, 1.15);
        drawEnvProp('flower_bed_fenced', 1.95, 5.05, 1.1, 0.95);
        drawEnvProp('flower_bed_fenced', 18.85, 5.05, 1.1, 0.95);
        // New village details: a stone well and short fence accents around the garden.
        drawEnvProp('well', 11.25, 13.35, 1.12, 1.12);
        drawEnvProp('fence', 8.15, 5.25, 1.35, 0.72);
        drawEnvProp('fence_gate', 9.45, 5.22, 0.9, 0.78);
        drawEnvProp('signpost', 13.88, 7.28, 0.72, 0.95);
        drawEnvProp('chest', 1.22, 13.55, 0.82, 0.78);
        drawEnvProp('hay_cart', 5.8, 13.05, 1.4, 1.15);
        drawEnvProp('lamp', 16.45, 7.22, 0.55, 1.35, true);
        drawEnvProp('lamp', 20.1, 8.45, 0.55, 1.35, true);
        drawEnvProp('lamp', 23.35, 8.45, 0.55, 1.35, true);
        drawEnvProp('bench', 21.05, 7.75, 1.05, 0.85);
        drawEnvProp('bench', 21.05, 11.4, 1.05, 0.85);
        drawEnvProp('market_stall', 25.05, 3.85, 1.45, 1.45);
        drawEnvProp('notice_board', 16.95, 14.3, 1.1, 1.1);
        drawEnvProp('market_stall', 21.15, 14.25, 1.4, 1.4);

        // Pond corner stone accents
        const pondRock = getDebrisSprite('rock', biome);
        ctx.drawImage(pondRock, 10.75 * TILE_SIZE, 12.65 * TILE_SIZE, 36, 36);
        ctx.drawImage(pondRock, 14.35 * TILE_SIZE, 15.15 * TILE_SIZE, 34, 34);

        const drawSign = (label: string, sx: number, sy: number) => {
          ctx.font = 'bold 11px "Noto Sans Thai", sans-serif';
          let tw = signWidthCache.get(label);
          if (tw === undefined) {
            tw = ctx.measureText(label).width + 14;
            signWidthCache.set(label, tw);
          }
          ctx.fillStyle = 'rgba(42, 24, 12, 0.86)';
          ctx.beginPath();
          ctx.roundRect(sx - tw / 2, sy - 15, tw, 18, 6);
          ctx.fill();
          ctx.strokeStyle = '#e6c58a';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#fff9e6';
          ctx.textAlign = 'center';
          ctx.fillText(label, sx, sy - 3);
        };

        // Show crisp building sign ONLY when player stands nearby OR cursor hovers that building
        const hoveredTileObj = hoverTileRef.current
          ? getNeighbor(hoverTileRef.current.x, hoverTileRef.current.y)
          : undefined;
        const buildingSigns: Array<{
          id: string;
          label: string;
          cx: number;
          cy: number;
          sx: number;
          sy: number;
        }> = [
          { id: 'farmhouse', label: 'บ้านไร่ (พักผ่อน)', cx: 3.5, cy: 3.5, sx: 4 * TILE_SIZE, sy: 5 * TILE_SIZE + 14 },
          { id: 'shipping_bin', label: 'กล่องขายผลผลิต', cx: 6, cy: 4, sx: 6.5 * TILE_SIZE, sy: 5 * TILE_SIZE + 14 },
          { id: 'barn', label: 'โรงนาสัตว์', cx: 3.5, cy: 13.5, sx: 4 * TILE_SIZE, sy: 15 * TILE_SIZE + 14 },
          { id: 'windmill', label: 'กังหันลม', cx: 17.5, cy: 3.5, sx: 18 * TILE_SIZE, sy: 5 * TILE_SIZE + 14 },
          { id: 'shop', label: `ร้านลุงสมชาย Lv.${curPlayer.shopLevel}`, cx: 22, cy: 3.5, sx: 22.5 * TILE_SIZE, sy: 5 * TILE_SIZE + 14 },
          { id: 'guild_market', label: 'กิลด์และตลาดกลาง', cx: 19, cy: 14.5, sx: 19.5 * TILE_SIZE, sy: 16 * TILE_SIZE + 14 },
        ];
        for (const bs of buildingSigns) {
          const isNear = Math.hypot(posRef.current.x - bs.cx, posRef.current.y - bs.cy) <= 3.1;
          const isHovered = hoveredTileObj?.buildingId === bs.id;
          if (isNear || isHovered) {
            drawSign(bs.label, bs.sx, bs.sy);
          }
        }

        // 3. Facing & Hover Tile Reticle
        const facing = (() => {
          const p = posRef.current;
          let tx = Math.floor(p.x);
          let ty = Math.floor(p.y);
          if (p.dir === 'up') ty -= 1;
          if (p.dir === 'down') ty += 1;
          if (p.dir === 'left') tx -= 1;
          if (p.dir === 'right') tx += 1;
          return { tx, ty };
        })();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.strokeRect(facing.tx * TILE_SIZE + 2, facing.ty * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);

        if (hoverTileRef.current) {
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(
            hoverTileRef.current.x * TILE_SIZE + 1,
            hoverTileRef.current.y * TILE_SIZE + 1,
            TILE_SIZE - 2,
            TILE_SIZE - 2
          );
        }

        if (walkPathRef.current.length > 0) {
          const goal = walkPathRef.current[walkPathRef.current.length - 1];
          const gx = Math.floor(goal.x) * TILE_SIZE;
          const gy = Math.floor(goal.y) * TILE_SIZE;
          const pulse = 3 + Math.sin(now / 180) * 2;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(gx + pulse, gy + pulse, TILE_SIZE - pulse * 2, TILE_SIZE - pulse * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.fillRect(gx + pulse, gy + pulse, TILE_SIZE - pulse * 2, TILE_SIZE - pulse * 2);
        }

        // 4. Animals (with directional facing & gentle hop/wander)
        for (let i = 0; i < curRoom.animals.length; i++) {
          const a = curRoom.animals[i];
          const phase = now / 1000 + i * 1.73 + a.x * 0.37;
          const speedDiv = a.kind === 'chicken' || a.kind === 'duck' ? 420 : 680;
          const frame = Math.floor(now / speedDiv + i) % 2;
          const sp = getAnimalSprite(a.kind, frame);
          const wanderAngle = now / 1500 + i * 2;
          const ox = Math.sin(wanderAngle) * 7;
          const facingLeft = Math.cos(wanderAngle) < 0;
          const hop = a.kind === 'rabbit' ? Math.abs(Math.sin(phase * 3.1)) * 4.5 : 0;
          const peck = a.kind === 'chicken' || a.kind === 'duck' ? Math.max(0, Math.sin(phase * 1.8)) * 2.0 : 0;
          const breathe = a.kind === 'cow' || a.kind === 'sheep' || a.kind === 'pig' ? Math.sin(phase * 1.25) * 1.0 : 0;
          const bob = Math.sin(phase * 2.1) * 0.6 + breathe - peck - hop;
          const ax = a.x * TILE_SIZE + ox;
          const ay = a.y * TILE_SIZE + bob;
          const drawSize = a.kind === 'cow' || a.kind === 'pig' || a.kind === 'sheep' ? TILE_SIZE + 12 : TILE_SIZE + 4;
          const drawOffset = (drawSize - TILE_SIZE) / 2;

          ctx.fillStyle = 'rgba(42, 32, 23, 0.22)';
          ctx.beginPath();
          ctx.ellipse(ax + TILE_SIZE / 2, a.y * TILE_SIZE + TILE_SIZE - 4, 14, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          if (facingLeft) {
            ctx.translate(ax + TILE_SIZE / 2, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(sp, -drawSize / 2, ay - drawOffset - 4, drawSize, drawSize);
          } else {
            ctx.drawImage(sp, ax - drawOffset, ay - drawOffset - 4, drawSize, drawSize);
          }
          ctx.restore();

          if (a.productReady) {
            const productId = ANIMAL_PRICES[a.kind]?.productId;
            const prodImg = productId ? getItemSpriteCanvasImage(productId) : null;
            const badgeBob = Math.sin(now / 260) * 3;
            ctx.fillStyle = '#fff9db';
            ctx.fillRect(ax + 14, ay - 22 + badgeBob, 20, 20);
            ctx.strokeStyle = '#5a3820';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(ax + 14, ay - 22 + badgeBob, 20, 20);
            if (prodImg) {
              ctx.drawImage(prodImg, ax + 16, ay - 20 + badgeBob, 16, 16);
            } else {
              ctx.fillStyle = '#f59e0b';
              ctx.fillRect(ax + 20, ay - 16 + badgeBob, 8, 8);
            }
          }
        }

        // 5. Villagers — transparent 16-bit character sprites with distinct outfits & idle glance
        const villagerStyles: Record<string, { shirt: string; hat: string; hair: string }> = {
          mina: { shirt: '#ec4899', hat: '#fde047', hair: '#6b3e26' },
          lila: { shirt: '#10b981', hat: '#a7f3d0', hair: '#4a2c16' },
          hana: { shirt: '#ef4444', hat: '#f59e0b', hair: '#5c2d16' },
          somchai: { shirt: '#92400e', hat: '#d97706', hair: '#d1d5db' },
        };

        for (const v of Object.values(VILLAGERS)) {
          const st = villagerStyles[v.id] || villagerStyles.somchai;
          const phase = now / 1000 + v.homeX * 0.73 + v.homeY * 0.41;
          const frame = Math.floor(now / 520 + v.homeX) % 2;
          const glance = Math.floor((now / 2600 + v.homeX * 0.31) % 4);
          const directions = ['down', 'left', 'down', 'right'] as const;
          const dir = directions[glance];
          const vx = v.homeX * TILE_SIZE;
          const vy = v.homeY * TILE_SIZE + Math.sin(phase * 1.7) * 1.2;
          const sp = getCharacterSprite(v.id, st.shirt, st.hat, st.hair, frame, dir, 'idle', 'straw');

          ctx.fillStyle = 'rgba(39, 31, 22, 0.24)';
          ctx.beginPath();
          ctx.ellipse(vx + TILE_SIZE / 2, vy + TILE_SIZE - 4, 13, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(sp, vx - 6, vy - 18, TILE_SIZE + 12, TILE_SIZE + 14);
          drawSign(v.nameTh, vx + TILE_SIZE / 2, vy - 12);

          const availableQ = SIDE_QUESTS.find(
            (q) => q.villagerId === v.id && !curPlayer.completedQuests.includes(q.id)
          );
          if (availableQ) {
            const hasItems =
              (curPlayer.inventory.find((s) => s.itemId === availableQ.requiredItemId)?.quantity || 0) >=
              availableQ.requiredQty;
            const pulse = 1 + Math.sin(now / 180) * 0.08;
            const bx = vx + TILE_SIZE / 2;
            const by = vy - 38;
            ctx.save();
            ctx.translate(bx, by);
            ctx.scale(pulse, pulse);
            ctx.fillStyle = 'rgba(38, 27, 16, 0.28)';
            ctx.beginPath();
            ctx.ellipse(0, 9, 11, 3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = hasItems ? '#2f9e68' : '#e6a52f';
            ctx.strokeStyle = '#fff5d8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-9, -9, 18, 18, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fffdf4';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(hasItems ? '✓' : '!', 0, 0.5);
            ctx.restore();
          }
        }

        // 6. Remote Co-op Players
        for (const peer of peers) {
          if (peer.id === curPlayer.playerId) continue;
          const frame = Math.floor(now / 260) % 2;
          const sp = getCharacterSprite(
            peer.id,
            peer.color,
            peer.hatColor,
            '#4a2c16',
            frame,
            peer.dir,
            'walk',
            peer.hatStyle || 'straw'
          );
          const px = peer.x * TILE_SIZE - TILE_SIZE / 2;
          const py = peer.y * TILE_SIZE - TILE_SIZE / 2;
          ctx.fillStyle = 'rgba(39, 31, 22, 0.24)';
          ctx.beginPath();
          ctx.ellipse(px + TILE_SIZE / 2, py + TILE_SIZE - 4, 13, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(sp, px - 6, py - 18, TILE_SIZE + 12, TILE_SIZE + 14);
          drawSign(peer.name, peer.x * TILE_SIZE, py - 12);

          if (peer.chatBubble && peer.chatExpiresAt && peer.chatExpiresAt > Date.now()) {
            ctx.font = '11px "Noto Sans Thai", sans-serif';
            const bw = Math.min(180, ctx.measureText(peer.chatBubble).width + 14);
            ctx.fillStyle = '#fffdf7';
            ctx.fillRect(peer.x * TILE_SIZE - bw / 2, py - 46, bw, 20);
            ctx.strokeStyle = '#3a2314';
            ctx.strokeRect(peer.x * TILE_SIZE - bw / 2, py - 46, bw, 20);
            ctx.fillStyle = '#2f1f14';
            ctx.textAlign = 'center';
            ctx.fillText(peer.chatBubble.slice(0, 26), peer.x * TILE_SIZE, py - 32);
          }
        }

        // 7. Local Player (Idle, Walk, Run, Hoe/Water/Harvest Action)
        const pPos = posRef.current;
        const pFrame = Math.floor(pPos.walkDist * (playerRunning ? 3.4 : 2.5)) % 2;
        const charState: CharacterActionState =
          swingAnimRef.current > 0
            ? swingActionRef.current
            : playerMoving
              ? playerRunning
                ? 'run'
                : 'walk'
              : 'idle';

        const pSprite = getCharacterSprite(
          'local',
          curPlayer.avatarColor,
          '#f59e0b',
          '#4d2c14',
          pFrame,
          pPos.dir,
          charState,
          curPlayer.hatStyle || 'straw'
        );
        const idleBreath = !playerMoving && swingAnimRef.current <= 0 ? Math.sin(now / 360) * 1.1 : 0;
        const lpx = pPos.x * TILE_SIZE - TILE_SIZE / 2;
        const lpy = pPos.y * TILE_SIZE - TILE_SIZE / 2 + idleBreath - (swingAnimRef.current > 0 ? 3 : 0);

        ctx.fillStyle = 'rgba(39, 31, 22, 0.28)';
        ctx.beginPath();
        ctx.ellipse(pPos.x * TILE_SIZE, pPos.y * TILE_SIZE + TILE_SIZE / 2 - 4, 14, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(pSprite, lpx - 6, lpy - 18, TILE_SIZE + 12, TILE_SIZE + 14);

        // 7.5. Foreground canopy pass: tree crowns overlap characters naturally
        for (const tile of curRoom.tiles) {
          if (tile.kind !== 'tree') continue;
          const px = tile.x * TILE_SIZE;
          const py = tile.y * TILE_SIZE;
          const nearViewport =
            px + 72 >= camX && py + 48 >= camY &&
            px - 12 <= camX + viewW && py - 24 <= camY + viewH;
          if (!nearViewport) continue;
          const crown = getTreeSprite(curRoom.season, biome, tile.x * 5 + tile.y * 11);
          const cw = crown instanceof HTMLImageElement ? crown.naturalWidth || 64 : crown.width;
          const ch = crown instanceof HTMLImageElement ? crown.naturalHeight || 64 : crown.height;
          ctx.drawImage(crown, 0, 0, cw, Math.floor(ch * 0.62), px - 14, py - 26, 76, 47);
        }

        // 8. Pooled Particles
        const pool = particlesRef.current;
        for (let i = 0; i < pool.length; i++) {
          const pt = pool[i];
          if (!pt.active) continue;
          ctx.fillStyle = pt.color;
          if (pt.kind === 'weather' && (curRoom.weather === 'rainy' || curRoom.weather === 'storm')) {
            ctx.fillRect(pt.x, pt.y, 2, 10);
          } else if (pt.kind === 'heart') {
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText('♥', pt.x, pt.y);
          } else {
            ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
          }
        }

        ctx.restore();

        // 9. Atmospheric Weather & Time-of-Day Tint
        if (curRoom.weather === 'rainy' || curRoom.weather === 'storm') {
          ctx.fillStyle = curRoom.weather === 'storm' ? 'rgba(18, 30, 52, 0.28)' : 'rgba(30, 55, 85, 0.14)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (curRoom.weather === 'heatwave') {
          ctx.fillStyle = 'rgba(255, 165, 40, 0.12)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (curRoom.weather === 'snow') {
          ctx.fillStyle = 'rgba(210, 235, 255, 0.14)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // Ambient motes make the farm feel alive without obscuring the pixel art.
        // Their positions are deterministic, so they do not flicker or consume random numbers per frame.
        if (tod > 0.72) {
          const nightStrength = Math.min(1, (tod - 0.72) / 0.18);
          for (let i = 0; i < 18; i++) {
            const drift = now * (0.006 + (i % 4) * 0.0015);
            const x = ((i * 137.5 + drift * (i % 2 ? 1 : -1)) % (canvas.width + 24) + canvas.width + 24) % (canvas.width + 24) - 12;
            const y = (i * 83.7 + Math.sin(now / 850 + i * 2.1) * 13) % (canvas.height + 20);
            const pulse = (0.35 + (Math.sin(now / 310 + i * 1.9) + 1) * 0.32) * nightStrength;
            ctx.fillStyle = `rgba(255, 224, 126, ${pulse})`;
            ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
            ctx.fillStyle = `rgba(255, 246, 190, ${pulse * 0.45})`;
            ctx.fillRect(Math.round(x) + 1, Math.round(y) - 2, 1, 7);
          }
        } else if (tod > 0.18 && tod < 0.62 && curRoom.weather !== 'rainy' && curRoom.weather !== 'storm') {
          for (let i = 0; i < 12; i++) {
            const drift = now * (0.008 + (i % 3) * 0.002);
            const x = ((i * 109.3 + drift * (i % 2 ? 1 : -1)) % (canvas.width + 12) + canvas.width + 12) % (canvas.width + 12) - 6;
            const y = (i * 71.9 + Math.sin(now / 1200 + i) * 9) % (canvas.height + 12);
            const alpha = 0.12 + (Math.sin(now / 600 + i * 2) + 1) * 0.08;
            ctx.fillStyle = `rgba(255, 244, 190, ${alpha})`;
            ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
          }
        }

        if (tod > 0.65) {
          const alpha = Math.min(0.38, (tod - 0.65) * 1.1);
          ctx.fillStyle = `rgba(22, 18, 46, ${alpha})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        if (stormFlashRef.current > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${stormFlashRef.current * 1.4})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1e2b18]" data-testid="farm-canvas-container">
      <canvas
        ref={canvasRef}
        className="block w-full h-full pixelated cursor-pointer touch-none select-none"
      />
    </div>
  );
};
