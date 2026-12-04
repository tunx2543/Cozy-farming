import React, { useEffect, useRef } from 'react';
import { CROPS, MAP_HEIGHT, MAP_WIDTH, SIDE_QUESTS, VILLAGERS } from '../game/catalog';
import {
  drawBuildingPixelArt,
  getAnimalSprite,
  getCharacterSprite,
  getCropSprite,
  getFarmDecorationSprite,
  getDebrisSprite,
  getFarmSoilSprite,
  getGadgetSprite,
  getGrassTileSprite,
  getPathTileSprite,
  getTreeSprite,
} from '../game/pixelSprites';
import { findWalkPath } from '../game/rules';
import type {
  AnimalEntity,
  FarmTile,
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
  const stormFlashRef = useRef(0);

  // Store latest props in refs so rAF never tears down
  const propsRef = useRef({
    room,
    player,
    onlinePlayers,
    paused,
    timeOfDay,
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
      swingAnimRef.current = 0.22;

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
      const activeItem = p.player.inventory[p.player.hotbarSelection]?.itemId;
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
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysRef.current.add(k);
      }
      if ((k === ' ' || k === 'e') && !e.repeat) {
        if (propsRef.current.paused) return;
        e.preventDefault();
        const { tx, ty } = getFacingTile();
        // Check if standing right next to a building door or villager first
        const room = propsRef.current.room;
        if (room) {
          const curTile = room.tiles.find((t) => t.x === tx && t.y === ty);
          if (curTile?.buildingId) {
            handleTriggerAt(tx, ty);
            return;
          }
          // Check villager within 2 tiles of player
          const pPos = posRef.current;
          for (const v of Object.values(VILLAGERS)) {
            if (Math.hypot(v.homeX + 0.5 - pPos.x, v.homeY + 0.5 - pPos.y) <= 2.1) {
              propsRef.current.onVillagerInteract(v.id);
              return;
            }
          }
          // Check animal within 1.8 tiles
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

    const isWalkable = (room: RoomState, wx: number, wy: number) => {
      const tx = Math.floor(wx);
      const ty = Math.floor(wy);
      if (tx < 1 || ty < 1 || tx >= room.width - 1 || ty >= room.height - 1) return false;
      const tile = room.tiles.find((t) => t.x === tx && t.y === ty);
      if (!tile) return false;
      if (tile.kind === 'water' || tile.kind === 'tree' || tile.kind === 'building') return false;
      return true;
    };

    const computeCamera = (cw: number, ch: number) => {
      const worldW = MAP_WIDTH * TILE_SIZE;
      const worldH = MAP_HEIGHT * TILE_SIZE;
      const topPad = 76; // keep top HUD clear of Farmhouse & Shop roofs
      let camX = posRef.current.x * TILE_SIZE - cw / 2;
      let camY = posRef.current.y * TILE_SIZE - ch / 2;
      if (worldW <= cw) {
        camX = -(cw - worldW) / 2;
      } else {
        camX = Math.max(0, Math.min(worldW - cw, camX));
      }
      if (worldH + topPad <= ch) {
        camY = -(ch - worldH + topPad) / 2;
      } else {
        camY = Math.max(-topPad, Math.min(worldH - ch + 24, camY));
      }
      return { camX: Math.round(camX), camY: Math.round(camY) };
    };

    const clientToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const { camX, camY } = computeCamera(canvas.width, canvas.height);
      const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width + camX;
      const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height + camY;
      return {
        wx: sx / TILE_SIZE,
        wy: sy / TILE_SIZE,
        tx: Math.floor(sx / TILE_SIZE),
        ty: Math.floor(sy / TILE_SIZE),
      };
    };

    const faceToward = (targetX: number, targetY: number) => {
      const dx = targetX - posRef.current.x;
      const dy = targetY - posRef.current.y;
      if (Math.abs(dx) >= Math.abs(dy)) {
        posRef.current.dir = dx >= 0 ? 'right' : 'left';
      } else {
        posRef.current.dir = dy >= 0 ? 'down' : 'up';
      }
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

      const dist = Math.hypot(tx + 0.5 - posRef.current.x, ty + 0.5 - posRef.current.y);
      if (dist <= 1.65 && (tile?.kind === 'farmable' || tile?.kind === 'water')) {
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

        const speed = 4.6;
        if (mx !== 0 || my !== 0) {
          walkPathRef.current = [];
          walkPendingActionRef.current = null;
          pointerDragRef.current.dragged = false;

          const len = Math.hypot(mx, my);
          mx /= len;
          my /= len;
          const nx = posRef.current.x + mx * speed * dt;
          const ny = posRef.current.y + my * speed * dt;

          if (Math.abs(mx) >= Math.abs(my)) {
            posRef.current.dir = mx > 0 ? 'right' : 'left';
          } else {
            posRef.current.dir = my > 0 ? 'down' : 'up';
          }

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
          if (dist > 0.16) {
            const step = Math.min(dist, speed * dt);
            const ux = dx / dist;
            const uy = dy / dist;
            if (Math.abs(ux) >= Math.abs(uy)) {
              posRef.current.dir = ux > 0 ? 'right' : 'left';
            } else {
              posRef.current.dir = uy > 0 ? 'down' : 'up';
            }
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
            if (dist <= 0.08) {
              posRef.current.x = wp.x;
              posRef.current.y = wp.y;
              walkPathRef.current.shift();
              continue;
            }
            if (Math.abs(dx) >= Math.abs(dy)) {
              posRef.current.dir = dx > 0 ? 'right' : 'left';
            } else {
              posRef.current.dir = dy > 0 ? 'down' : 'up';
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
            if (Math.hypot(wp.x - posRef.current.x, wp.y - posRef.current.y) <= 0.08) {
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
          canvas.dataset.playerX = posRef.current.x.toFixed(2);
          canvas.dataset.playerY = posRef.current.y.toFixed(2);
          if (now - lastMoveEmitRef.current > 90) {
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
        const { camX, camY } = computeCamera(canvas.width, canvas.height);
        ctx.save();
        ctx.translate(-camX, -camY);
        ctx.imageSmoothingEnabled = false;

        const biome = curRoom.mapId || 'meadow';
        const waterFrame = Math.floor(now / 550) % 2;

        // 1. Ground pass: paint every tile first so tall pixel-art props never get covered by later grass.
        for (const tile of curRoom.tiles) {
          const px = tile.x * TILE_SIZE;
          const py = tile.y * TILE_SIZE;
          if (
            px + TILE_SIZE < camX ||
            py + TILE_SIZE < camY ||
            px > camX + canvas.width ||
            py > camY + canvas.height
          ) continue;

          if (tile.kind === 'farmable') {
            const sp = getFarmSoilSprite(tile.tilled, tile.watered, curRoom.season, biome);
            ctx.drawImage(sp, px, py, TILE_SIZE, TILE_SIZE);
          } else if (tile.kind === 'path' || tile.kind === 'plaza' || tile.kind === 'bridge' || tile.kind === 'water') {
            const sp = getPathTileSprite(tile.kind, waterFrame, biome);
            ctx.drawImage(sp, px, py, TILE_SIZE, TILE_SIZE);
          } else {
            const variant = (tile.x * 7 + tile.y * 13) % 6;
            const sp = getGrassTileSprite(curRoom.season, variant, biome);
            ctx.drawImage(sp, px, py, TILE_SIZE, TILE_SIZE);
          }
        }

        // 2. Object pass: illustrated props are drawn above the ground as independent world objects.
        for (const tile of curRoom.tiles) {
          const px = tile.x * TILE_SIZE;
          const py = tile.y * TILE_SIZE;
          if (
            px + TILE_SIZE < camX - 20 ||
            py + TILE_SIZE < camY - 20 ||
            px > camX + canvas.width + 20 ||
            py > camY + canvas.height + 20
          ) continue;

          if (tile.kind === 'tree') {
            // 64px atlas tree anchored by its trunk; the canopy extends into neighboring tiles.
            ctx.drawImage(getTreeSprite(curRoom.season, biome), px - 8, py - 16, 64, 64);
          } else if (tile.kind === 'grass') {
            // Deterministic scatter keeps the meadow decorative without changing collision or farm logic.
            const scatter = Math.abs(Math.sin(tile.x * 12.9898 + tile.y * 78.233) * 43758.5453) % 1;
            if (scatter < 0.035) {
              ctx.drawImage(getFarmDecorationSprite('bush'), px, py - 2, TILE_SIZE, TILE_SIZE);
            } else if (scatter < 0.145) {
              ctx.drawImage(getFarmDecorationSprite('flowers'), px, py, TILE_SIZE, TILE_SIZE);
            }
          }
          if (tile.weed) {
            ctx.drawImage(getDebrisSprite('weed', biome), px, py, TILE_SIZE, TILE_SIZE);
          }
          if (tile.rock) {
            ctx.drawImage(getDebrisSprite('rock', biome), px, py, TILE_SIZE, TILE_SIZE);
          }
          if (tile.gadget) {
            ctx.drawImage(getGadgetSprite(tile.gadget), px, py, TILE_SIZE, TILE_SIZE);
          }

          // Crops grow from the soil and use the full illustrated atlas cell when mature.
          if (tile.crop) {
            const cropDef = CROPS[tile.crop.cropId];
            const sp = getCropSprite(tile.crop.cropId, tile.crop.stage, tile.crop.wilted);
            const sway =
              !tile.crop.wilted && tile.crop.stage >= 2
                ? Math.round(Math.sin(now / 420 + tile.x * 0.7) * 1.5)
                : 0;
            if (tile.crop.stage >= 3 && !tile.crop.wilted) {
              ctx.drawImage(sp, px - 8 + sway, py - 16, 64, 64);
            } else {
              ctx.drawImage(sp, px + sway, py - 4, TILE_SIZE, TILE_SIZE);
            }

            if (tile.crop.fertilized && !tile.crop.wilted) {
              ctx.fillStyle = '#fde047';
              ctx.fillRect(px + 6, py + TILE_SIZE - 8, 4, 4);
            }
            if (cropDef && tile.crop.stage >= cropDef.maxStage && !tile.crop.wilted) {
              const bob = Math.sin(now / 260 + tile.x) * 3;
              ctx.fillStyle = '#fde047';
              ctx.fillRect(px + TILE_SIZE / 2 - 3, py - 6 + bob, 6, 6);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(px + TILE_SIZE / 2 - 1, py - 4 + bob, 2, 2);
            }
          }
        }

        // Region-specific ambience: fireflies, lake glints and coastal sunlight.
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
        drawBuildingPixelArt(ctx, 'shop', 20 * TILE_SIZE, 2 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'fountain', 21 * TILE_SIZE, 9 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);
        drawBuildingPixelArt(ctx, 'guild_market', 18 * TILE_SIZE, 14 * TILE_SIZE, TILE_SIZE, curPlayer.shopLevel, now);

        // Building pixel placards (anchored at bottom front edge so top HUD never covers them)
        const drawSign = (label: string, sx: number, sy: number) => {
          ctx.font = 'bold 11px "Noto Sans Thai", sans-serif';
          let tw = signWidthCache.get(label);
          if (tw === undefined) {
            tw = ctx.measureText(label).width + 12;
            signWidthCache.set(label, tw);
          }
          ctx.fillStyle = 'rgba(42, 24, 12, 0.88)';
          ctx.fillRect(sx - tw / 2, sy - 14, tw, 17);
          ctx.strokeStyle = '#d8be90';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx - tw / 2, sy - 14, tw, 17);
          ctx.fillStyle = '#fdf3dc';
          ctx.textAlign = 'center';
          ctx.fillText(label, sx, sy - 2);
        };
        drawSign('บ้านไร่ (พักผ่อน)', 4 * TILE_SIZE, 5 * TILE_SIZE + 14);
        drawSign('กล่องขาย', 6.5 * TILE_SIZE, 5 * TILE_SIZE + 14);
        drawSign('โรงนาสัตว์', 4 * TILE_SIZE, 15 * TILE_SIZE + 14);
        drawSign(`ร้านลุงสมชาย Lv.${curPlayer.shopLevel}`, 22.5 * TILE_SIZE, 5 * TILE_SIZE + 14);
        drawSign('กิลด์และตลาดกลาง', 19.5 * TILE_SIZE, 16 * TILE_SIZE + 14);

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

        // Touch/Click Walk Destination Indicator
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

        // 4. Animals (with gentle idle wander bob)
        for (let i = 0; i < curRoom.animals.length; i++) {
          const a = curRoom.animals[i];
          const phase = now / 1000 + i * 1.73 + a.x * 0.37;
          const frame = Math.floor(now / (a.kind === 'chicken' ? 520 : 760) + i) % 2;
          const sp = getAnimalSprite(a.kind, frame);
          const ox = Math.sin(now / 1500 + i * 2) * 5;
          const peck = a.kind === 'chicken' ? Math.max(0, Math.sin(phase * 1.8)) * 2.2 : 0;
          const breathe = a.kind === 'cow' || a.kind === 'sheep' ? Math.sin(phase * 1.25) * 1.1 : 0;
          const bob = Math.sin(phase * 2.1) * (a.kind === 'chicken' ? 0.8 : 0.45) + breathe - peck;
          const ax = a.x * TILE_SIZE + ox;
          const ay = a.y * TILE_SIZE + bob;

          // Contact shadow stays anchored to the ground while the animal breathes and moves.
          ctx.fillStyle = 'rgba(42, 32, 23, 0.2)';
          ctx.beginPath();
          ctx.ellipse(ax + TILE_SIZE / 2, a.y * TILE_SIZE + TILE_SIZE - 5, 13, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(sp, ax - 4, ay - 9, TILE_SIZE + 8, TILE_SIZE + 8);

          if (a.productReady) {
            const bob = Math.sin(now / 260) * 3;
            ctx.fillStyle = '#fff9db';
            ctx.fillRect(ax + 15, ay - 12 + bob, 18, 13);
            ctx.strokeStyle = '#5a3820';
            ctx.lineWidth = 1;
            ctx.strokeRect(ax + 15, ay - 12 + bob, 18, 13);
            ctx.fillStyle = '#d97706';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★', ax + 24, ay - 2 + bob);
          }
        }

        // 5. Villagers — recognizable color palettes, idle glances and readable quest badges.
        const villagerStyles: Record<string, { shirt: string; hat: string; hair: string }> = {
          mina: { shirt: '#f472b6', hat: '#f6c86b', hair: '#6b3e26' },
          lila: { shirt: '#52b788', hat: '#b7e4c7', hair: '#8b4513' },
          hana: { shirt: '#e63946', hat: '#f4a261', hair: '#5c3317' },
          somchai: { shirt: '#8d6e63', hat: '#d4a373', hair: '#e5e7eb' },
        };

        for (const v of Object.values(VILLAGERS)) {
          const st = villagerStyles[v.id] || villagerStyles.somchai;
          const phase = now / 1000 + v.homeX * 0.73 + v.homeY * 0.41;
          const frame = Math.floor(now / 520 + v.homeX) % 2;
          const glance = Math.floor((now / 2600 + v.homeX * 0.31) % 4);
          const directions = ['down', 'left', 'down', 'right'] as const;
          const dir = directions[glance];
          const vx = v.homeX * TILE_SIZE;
          const vy = v.homeY * TILE_SIZE + Math.sin(phase * 1.7) * 1.5;
          const sp = getCharacterSprite(v.id, st.shirt, st.hat, st.hair, frame, dir);

          // Soft ground shadow makes the villager feel planted in the world.
          ctx.fillStyle = 'rgba(39, 31, 22, 0.22)';
          ctx.beginPath();
          ctx.ellipse(vx + TILE_SIZE / 2, vy + TILE_SIZE - 5, 12, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(sp, vx - 4, vy - 13, TILE_SIZE + 8, TILE_SIZE + 8);
          drawSign(v.nameTh, vx + TILE_SIZE / 2, vy - 8);

          const availableQ = SIDE_QUESTS.find(
            (q) => q.villagerId === v.id && !curPlayer.completedQuests.includes(q.id)
          );
          if (availableQ) {
            const hasItems =
              (curPlayer.inventory.find((s) => s.itemId === availableQ.requiredItemId)?.quantity || 0) >=
              availableQ.requiredQty;
            const pulse = 1 + Math.sin(now / 180) * 0.08;
            const bx = vx + TILE_SIZE / 2;
            const by = vy - 34;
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
          const sp = getCharacterSprite(peer.id, peer.color, peer.hatColor, '#4a2c16', frame, peer.dir);
          const px = peer.x * TILE_SIZE - TILE_SIZE / 2;
          const py = peer.y * TILE_SIZE - TILE_SIZE / 2;
          ctx.drawImage(sp, px - 4, py - 13, TILE_SIZE + 8, TILE_SIZE + 8);
          drawSign(peer.name, peer.x * TILE_SIZE, py - 8);

          if (peer.chatBubble && peer.chatExpiresAt && peer.chatExpiresAt > Date.now()) {
            ctx.font = '11px "Noto Sans Thai", sans-serif';
            const bw = Math.min(180, ctx.measureText(peer.chatBubble).width + 14);
            ctx.fillStyle = '#fffdf7';
            ctx.fillRect(peer.x * TILE_SIZE - bw / 2, py - 42, bw, 20);
            ctx.strokeStyle = '#3a2314';
            ctx.strokeRect(peer.x * TILE_SIZE - bw / 2, py - 42, bw, 20);
            ctx.fillStyle = '#2f1f14';
            ctx.textAlign = 'center';
            ctx.fillText(peer.chatBubble.slice(0, 26), peer.x * TILE_SIZE, py - 28);
          }
        }

        // 7. Local Player
        const pPos = posRef.current;
        const pFrame = Math.floor(pPos.walkDist * 2.5) % 2;
        const pSprite = getCharacterSprite(
          'local',
          curPlayer.avatarColor,
          '#f59e0b',
          '#4d2c14',
          pFrame,
          pPos.dir
        );
        const lpx = pPos.x * TILE_SIZE - TILE_SIZE / 2;
        const lpy = pPos.y * TILE_SIZE - TILE_SIZE / 2 - (swingAnimRef.current > 0 ? 4 : 0);
        ctx.drawImage(pSprite, lpx - 4, lpy - 13, TILE_SIZE + 8, TILE_SIZE + 8);
        drawSign(curPlayer.playerName, pPos.x * TILE_SIZE, lpy - 8);

        // 7.5. Foreground canopy pass: tree crowns overlap characters naturally,
        // while trunks remain behind them so the player can walk around tree bases.
        for (const tile of curRoom.tiles) {
          if (tile.kind !== 'tree') continue;
          const px = tile.x * TILE_SIZE;
          const py = tile.y * TILE_SIZE;
          const nearViewport =
            px + 64 >= camX && py + 48 >= camY &&
            px <= camX + canvas.width && py <= camY + canvas.height;
          if (!nearViewport) continue;
          const crown = getTreeSprite(curRoom.season, biome);
          ctx.drawImage(crown, 0, 0, 64, 38, px - 8, py - 16, 64, 38);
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
