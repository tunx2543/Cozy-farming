import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CROPS, ITEMS, MAP_HEIGHT, MAP_WIDTH, VILLAGERS } from '../game/catalog';
import { isTileWalkable } from '../game/rules';
import type {
  AnimalEntity,
  FarmTile,
  OnlinePlayer,
  PlacedFurniture,
  PlayerProgress,
  RoomState,
  Season,
  WeatherType,
  WorldMapId,
} from '../game/types';
import {
  WORLD_MAPS,
  findReturnSpawn,
  getPortalsForMap,
  isCaveMapId,
  type RegionPortalDef,
} from '../game/worldMaps';
import type { InteriorKind } from '../game/types';
import {
  createHumanoidRig,
  type HumanoidAnimState,
  type HumanoidRig,
} from './characterRig';
import { createGlbPlayerRig, type CharacterModelId } from './meshyCharacter';
import { createNpcRig } from './npcCharacter';
import {
  type AnimalRig,
  type BuildingModelHandle,
  createAnimalRig,
  createBuildingModel,
  createCaveWallModel,
  createCropModel,
  createFurnitureModel,
  createOreNodeModel,
  createPropModel,
  createTreeModel,
} from './models';
import {
  createExpandSignModel,
  createForageNodeModel,
  createRegionBuildingModel,
  createRegionPortalModel,
  createThemedInteriorSceneGroup,
  type RegionInteriorInteractable,
} from './regionModels';
import { buildRegionScenery } from './regionScenery';
import {
  createInitialNpcStates,
  isNpcPresentInMap,
  type NpcRuntimeState,
  updateNpcMovement,
} from './npcSchedule';
import { createTextureLibrary, type TextureLibrary } from './textures';

export const TILE_SIZE_3D = 2.0;

export function tileToWorld(tx: number, ty: number): { x: number; z: number } {
  return {
    x: (tx - MAP_WIDTH / 2 + 0.5) * TILE_SIZE_3D,
    z: (ty - MAP_HEIGHT / 2 + 0.5) * TILE_SIZE_3D,
  };
}

export function gridPosToWorld(gx: number, gy: number): { x: number; z: number } {
  return {
    x: (gx - MAP_WIDTH / 2) * TILE_SIZE_3D,
    z: (gy - MAP_HEIGHT / 2) * TILE_SIZE_3D,
  };
}

export function worldToGridPos(wx: number, wz: number): { gx: number; gy: number } {
  return {
    gx: wx / TILE_SIZE_3D + MAP_WIDTH / 2,
    gy: wz / TILE_SIZE_3D + MAP_HEIGHT / 2,
  };
}

export function worldToTile(wx: number, wz: number): { tx: number; ty: number } {
  return {
    tx: Math.floor(wx / TILE_SIZE_3D + MAP_WIDTH / 2),
    ty: Math.floor(wz / TILE_SIZE_3D + MAP_HEIGHT / 2),
  };
}

export interface ContextPrompt {
  kind:
    | 'tile'
    | 'door_enter'
    | 'door_exit'
    | 'bed'
    | 'stove'
    | 'chest'
    | 'service_station'
    | 'villager'
    | 'animal'
    | 'building'
    | 'fish'
    | 'portal';
  labelTh: string;
  targetId?: string;
  tx?: number;
  ty?: number;
}

export interface Farm3DViewportHandle {
  triggerAction: () => void;
  triggerJump: () => void;
  rotateCameraBy: (deltaYaw: number) => void;
  setJoystickVector: (x: number, y: number) => void;
  enterHouse: (kind?: InteriorKind, exitX?: number, exitY?: number) => void;
  exitHouse: () => void;
}

export interface Farm3DViewportProps {
  mode: 'title' | 'playing';
  sceneLocation: 'exterior' | 'interior';
  interiorKind?: InteriorKind;
  pendingSpawn?: { mapId: WorldMapId; x: number; y: number } | null;
  onConsumePendingSpawn?: () => void;
  room: RoomState | null;
  player: PlayerProgress;
  onlinePlayers: OnlinePlayer[];
  paused: boolean;
  timeOfDay: number;
  isRunning: boolean;
  cameraZoom: number;
  fishingState: 'idle' | 'casting' | 'waiting' | 'bite';
  onSceneLocationChange: (loc: 'exterior' | 'interior', kind?: InteriorKind) => void;
  onPlayerMove: (x: number, y: number, dir: 'down' | 'up' | 'left' | 'right') => void;
  onTileInteract: (tx: number, ty: number) => void;
  onAnimalInteract: (animal: AnimalEntity) => void;
  onVillagerInteract: (villagerId: string, scheduleLabel?: string) => void;
  onBuildingInteract: (buildingId: string) => void;
  onInteriorInteract: (
    id: 'bed' | 'stove' | 'storage_chest' | 'exit_door' | 'service_station',
    interiorKind?: InteriorKind
  ) => void;
  onFishingAction: () => void;
  onPortalTravel: (portal: RegionPortalDef) => void;
  onPromptChange?: (prompt: ContextPrompt | null) => void;
  onCameraZoomChange?: (zoom: number) => void;
}

const ENTERABLE_BUILDINGS: Record<
  string,
  { kind: InteriorKind; labelTh: string; doorTx: number; doorTy: number }
> = {
  farmhouse: { kind: 'farmhouse', labelTh: 'เข้าไปในบ้านไร่', doorTx: 3.5, doorTy: 5.4 },
  storage_shed: { kind: 'storage_shed', labelTh: 'เข้าไปในโรงเก็บของ', doorTx: 22.0, doorTy: 5.5 },
  shop: { kind: 'shop', labelTh: 'เข้าร้านค้าวิลโลว์บรู๊ค', doorTx: 4.5, doorTy: 5.5 },
  blacksmith: { kind: 'blacksmith', labelTh: 'เข้าโรงตีเหล็ก', doorTx: 10.0, doorTy: 5.5 },
  restaurant: { kind: 'restaurant', labelTh: 'เข้าร้านอาหารวิลโลว์', doorTx: 16.5, doorTy: 5.5 },
  clinic: { kind: 'clinic', labelTh: 'เข้าคลินิกสุขภาพ', doorTx: 23.5, doorTy: 5.5 },
  inn: { kind: 'inn', labelTh: 'เข้าโรงแรมวิลโลว์บรู๊ค', doorTx: 4.5, doorTy: 12.2 },
  npc_house: { kind: 'npc_house', labelTh: 'เข้าบ้านพักชาวบ้าน', doorTx: 22.5, doorTy: 12.2 },
};

// Module-scoped scratch math objects (Zero-GC render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _duskColor = new THREE.Color('#f59e0b');
const _nightColor = new THREE.Color('#131c36');

export const Farm3DViewport = React.forwardRef<Farm3DViewportHandle, Farm3DViewportProps>(
  function Farm3DViewport(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;
    const [webglError, setWebglError] = useState<string | null>(null);
    const [retryNonce, setRetryNonce] = useState(0);

    // Input & simulation refs (never cause React re-renders)
    const keysRef = useRef<Set<string>>(new Set());
    const joystickRef = useRef({ x: 0, y: 0 });
    // World-space destination for touch/mouse tap-to-move. Manual input always takes priority.
    const clickMoveTargetRef = useRef<{ x: number; y: number } | null>(null);
    const playerPosRef = useRef({
      x: 7.5, // tile float X
      y: 8.5, // tile float Y (Z in 3D)
      vy: 0,
      heightY: 0, // vertical jump offset
      yaw: 0,
      dir: 'down' as 'down' | 'up' | 'left' | 'right',
    });
    const interiorPosRef = useRef({ x: 0, z: 3.1, yaw: Math.PI, vy: 0, heightY: 0 });
    const interiorExitRef = useRef({ x: 3.5, y: 5.75 });
    const camYawRef = useRef(0.32);
    const camPitchRef = useRef(0.62);
    const animOverrideRef = useRef<{ state: HumanoidAnimState; remaining: number } | null>(null);
    const lastPromptKeyRef = useRef('');
    const lastMoveSyncRef = useRef(0);
    const triggersRef = useRef({ action: false, jump: false });

    useImperativeHandle(
      ref,
      () => ({
        triggerAction() {
          triggersRef.current.action = true;
        },
        triggerJump() {
          triggersRef.current.jump = true;
        },
        rotateCameraBy(deltaYaw: number) {
          camYawRef.current += deltaYaw;
        },
        setJoystickVector(x: number, y: number) {
          joystickRef.current.x = x;
          joystickRef.current.y = y;
        },
        enterHouse(kind: InteriorKind = 'farmhouse', exitX?: number, exitY?: number) {
          keysRef.current.clear();
          joystickRef.current.x = 0;
          joystickRef.current.y = 0;
          triggersRef.current = { action: false, jump: false };
          interiorExitRef.current = {
            x: exitX ?? playerPosRef.current.x,
            y: exitY ?? playerPosRef.current.y,
          };
          interiorPosRef.current = { x: 0, z: 3.1, yaw: Math.PI, vy: 0, heightY: 0 };
          propsRef.current.onSceneLocationChange('interior', kind);
        },
        exitHouse() {
          keysRef.current.clear();
          joystickRef.current.x = 0;
          joystickRef.current.y = 0;
          triggersRef.current = { action: false, jump: false };
          playerPosRef.current.x = interiorExitRef.current.x;
          playerPosRef.current.y = interiorExitRef.current.y;
          playerPosRef.current.vy = 0;
          playerPosRef.current.heightY = 0;
          playerPosRef.current.yaw = 0;
          propsRef.current.onSceneLocationChange('exterior');
        },
      }),
      []
    );

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      setWebglError(null);

      // Create WebGLRenderer on a single canvas with progressive fallbacks.
      // Never call WEBGL_lose_context.loseContext() on a probe canvas, as Chrome
      // treats intentional context loss as a page fault and blocks WebGL creation.
      const createSafeWebGLRenderer = (): THREE.WebGLRenderer | null => {
        const attempts: Array<() => THREE.WebGLRenderer> = [
          () => {
            const canvas = document.createElement('canvas');
            return new THREE.WebGLRenderer({
              canvas,
              antialias: true,
              powerPreference: 'high-performance',
            });
          },
          () => {
            const canvas = document.createElement('canvas');
            return new THREE.WebGLRenderer({
              canvas,
              antialias: false,
              powerPreference: 'default',
              failIfMajorPerformanceCaveat: false,
            });
          },
          () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('webgl2', {
              antialias: false,
              failIfMajorPerformanceCaveat: false,
            }) as WebGL2RenderingContext | null;
            if (!ctx || ctx.isContextLost()) {
              throw new Error('No WebGL2 context returned');
            }
            return new THREE.WebGLRenderer({ canvas, context: ctx, antialias: false });
          },
        ];

        for (const attempt of attempts) {
          try {
            const instance = attempt();
            const gl = instance.getContext();
            if (gl && !gl.isContextLost()) {
              return instance;
            }
            instance.dispose();
          } catch {
            // Try next fallback configuration
          }
        }
        return null;
      };

      const renderer = createSafeWebGLRenderer();
      if (!renderer) {
        setWebglError(
          'ไม่สามารถเปิดใช้งานกราฟิก 3D (WebGL) ได้ในเบราว์เซอร์ขณะนี้ กรุณาลองรีเฟรชหน้าเว็บหรือเปิดใช้ Hardware Acceleration'
        );
        return;
      }

      const isSoftwareGl = (() => {
        try {
          const gl = renderer.getContext();
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const rendererStr = String(
            gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''
          );
          const vendorStr = String(
            gl.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : gl.VENDOR) || ''
          );
          const combined = `${vendorStr} ${rendererStr}`;
          if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(combined)) {
            return true;
          }
          if (renderer.capabilities.maxTextures < 16 || renderer.capabilities.maxFragmentUniforms < 256) {
            return true;
          }
          return false;
        } catch {
          return true;
        }
      })();

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.2;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      let contextLost = false;
      const handleContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

      const texLib: TextureLibrary = createTextureLibrary(renderer.capabilities.getMaxAnisotropy());

      // CC0 PBR GLBs are loaded through the same-origin server proxy and cached per session.
      // Keep local models as fallbacks so a remote asset outage never blocks the map.
      const remoteGlbLoader = new GLTFLoader();
      const remoteModelPromises = new Map<string, Promise<THREE.Group>>();
      const loadRemoteModel = (assetId: string): Promise<THREE.Group> => {
        let promise = remoteModelPromises.get(assetId);
        if (!promise) {
          promise = remoteGlbLoader.loadAsync(`/api/assets/${assetId}.glb`).then((gltf) => {
            const root = gltf.scene;
            // Clones share immutable GLTF resources; mark them shared so map cleanup
            // does not dispose materials/geometries still used by later map visits.
            root.traverse((obj) => {
              const mesh = obj as THREE.Mesh;
              if (mesh.isMesh) {
                if (mesh.geometry) mesh.geometry.userData.sharedAsset = true;
                const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                materials.forEach((material) => { material.userData.sharedAsset = true; });
              }
            });
            return root;
          });
          remoteModelPromises.set(assetId, promise);
          promise.catch(() => remoteModelPromises.delete(assetId));
        }
        return promise;
      };
      let farmStandModelPromise: Promise<THREE.Group> | null = null;

      // Scene & Sunlit Storybook Sky Dome
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#7ec8ee');
      scene.fog = new THREE.FogExp2('#cbe8eb', 0.0068);

      const createSkyDomeTexture = () => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 512;
        const ctx = c.getContext('2d')!;
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0.0, '#2e88d8');
        grad.addColorStop(0.28, '#5eb3ec');
        grad.addColorStop(0.49, '#bbe6fa');
        grad.addColorStop(0.58, '#eef9ff');
        grad.addColorStop(0.75, '#d2eadc');
        grad.addColorStop(1.0, '#8cc29b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 512);

        // Soft sunlit cumulus clouds above horizon
        const drawCloud = (cx: number, cy: number, scale: number) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(scale, scale * 0.65);
          ctx.fillStyle = 'rgba(205, 229, 248, 0.55)';
          [
            [-42, 12, 34],
            [0, 14, 42],
            [45, 12, 32],
          ].forEach(([px, py, r]) => {
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          [
            [-44, 4, 32],
            [-14, -10, 40],
            [22, -6, 36],
            [50, 6, 28],
          ].forEach(([px, py, r]) => {
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        };
        [
          [110, 195, 1.15],
          [295, 175, 0.9],
          [490, 205, 1.35],
          [715, 182, 1.05],
          [910, 198, 1.2],
        ].forEach(([cx, cy, s]) => drawCloud(cx, cy, s));

        const skyTex = new THREE.CanvasTexture(c);
        skyTex.colorSpace = THREE.SRGBColorSpace;
        skyTex.needsUpdate = true;
        return skyTex;
      };
      const skyDomeGeo = new THREE.SphereGeometry(148, 28, 16);
      const skyDomeMat = new THREE.MeshBasicMaterial({
        map: createSkyDomeTexture(),
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      });
      const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
      skyDome.position.set(0, -6, 0);
      scene.add(skyDome);

      const supportsPmremEnv =
        !isSoftwareGl &&
        renderer.capabilities.isWebGL2 &&
        (renderer.extensions.has('EXT_color_buffer_half_float') ||
          renderer.extensions.has('EXT_color_buffer_float'));

      if (supportsPmremEnv) {
        try {
          const envRoom = new RoomEnvironment();
          const pmrem = new THREE.PMREMGenerator(renderer);
          scene.environment = pmrem.fromScene(envRoom, 0.04).texture;
          envRoom.dispose();
          pmrem.dispose();
        } catch {
          scene.environment = null;
        }
      }

      const camera = new THREE.PerspectiveCamera(
        48,
        (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
        0.2,
        190
      );

      // Lighting Rig (Key Sun + Cool Hemisphere Fill + Rim)
      const hemiLight = new THREE.HemisphereLight('#dcf3ff', '#5d843c', 1.0);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight('#fff2d6', 2.2);
      sunLight.position.set(18, 28, 16);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.set(isSoftwareGl ? 512 : 1536, isSoftwareGl ? 512 : 1536);
      const sd = 26;
      sunLight.shadow.camera.left = -sd;
      sunLight.shadow.camera.right = sd;
      sunLight.shadow.camera.top = sd;
      sunLight.shadow.camera.bottom = -sd;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 75;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight('#93c5fd', 0.38);
      rimLight.position.set(-20, 12, -20);
      scene.add(rimLight);

      // Exterior & Interior Root Groups
      const exteriorGroup = new THREE.Group();
      const interiorGroup = new THREE.Group();
      interiorGroup.visible = false;
      scene.add(exteriorGroup, interiorGroup);

      // Build Dynamic Interior Scene (rebuilt cleanly if switching building type)
      let currentInteriorKind: InteriorKind = propsRef.current.interiorKind || 'farmhouse';
      let interiorBuilt = createThemedInteriorSceneGroup(currentInteriorKind, texLib, isSoftwareGl);
      const interiorRoomContainer = new THREE.Group();
      interiorRoomContainer.add(interiorBuilt.group);
      interiorGroup.add(interiorRoomContainer);
      const interiorFurnitureGroup = new THREE.Group();
      interiorGroup.add(interiorFurnitureGroup);
      let renderedFurnitureSig = '';
      let interiorAssetRevision = 0;

      const ensureInteriorKind = (kind: InteriorKind) => {
        if (kind === currentInteriorKind) return;
        currentInteriorKind = kind;
        const buildRevision = ++interiorAssetRevision;
        while (interiorRoomContainer.children.length > 0) {
          const old = interiorRoomContainer.children[0];
          interiorRoomContainer.remove(old);
          disposeObject3D(old);
        }
        interiorBuilt = createThemedInteriorSceneGroup(kind, texLib, isSoftwareGl);
        interiorRoomContainer.add(interiorBuilt.group);
        interiorFurnitureGroup.visible = kind === 'farmhouse';

        // The produce stalls belong inside Somchai's general store, not scattered
        // around the public village plaza. Keep the middle aisle clear for customers.
        if (kind === 'shop') {
          const addInteriorStock = (assetId: string, x: number, z: number, targetHeight: number, yaw = 0) => {
            loadRemoteModel(assetId).then((sourceModel) => {
              if (buildRevision !== interiorAssetRevision || currentInteriorKind !== 'shop') return;
              const model = sourceModel.clone(true);
              model.traverse((obj) => {
                const mesh = obj as THREE.Mesh;
                if (mesh.isMesh) {
                  mesh.castShadow = true;
                  mesh.receiveShadow = true;
                }
              });
              const bounds = new THREE.Box3().setFromObject(model);
              const size = bounds.getSize(new THREE.Vector3());
              const center = bounds.getCenter(new THREE.Vector3());
              const fitScale = targetHeight / Math.max(size.y, 0.001);
              model.scale.setScalar(fitScale);
              model.position.set(x - center.x * fitScale, -bounds.min.y * fitScale, z - center.z * fitScale);
              model.rotation.y = yaw;
              model.updateMatrixWorld(true);
              interiorRoomContainer.add(model);
            }).catch((error) => {
              console.warn(`[Cozy Farming] Shop interior asset ${assetId} unavailable; built-in shop fixtures remain visible.`, error);
            });
          };

          // Display counters flank the built-in service counter; produce baskets sit beside each stall.
          addInteriorStock('market-stall', -4.05, -1.15, 2.25, Math.PI / 2);
          addInteriorStock('market-stall', 4.05, -1.15, 2.25, -Math.PI / 2);
          addInteriorStock('fruit-basket', -4.0, 1.15, 0.72);
          addInteriorStock('vegetable-crate', 4.0, 1.15, 0.72);
          addInteriorStock('apple-crate', -4.0, 2.05, 0.72);
        }
      };

      const syncInteriorFurniture = (list: PlacedFurniture[] | undefined) => {
        interiorFurnitureGroup.visible = currentInteriorKind === 'farmhouse';
        if (currentInteriorKind !== 'farmhouse') return;
        const items = list || [];
        const sig = JSON.stringify(items);
        if (sig === renderedFurnitureSig) return;
        renderedFurnitureSig = sig;
        while (interiorFurnitureGroup.children.length > 0) {
          interiorFurnitureGroup.remove(interiorFurnitureGroup.children[0]);
        }
        for (const item of items) {
          const mesh = createFurnitureModel(item.kind, texLib);
          mesh.position.set(item.x, 0, item.z);
          mesh.rotation.y = item.rotation;
          interiorFurnitureGroup.add(mesh);
        }
      };

      // Deterministic valley hill height outside playable 28x18 grid ([-28..28] x [-18..18])
      const getValleyHillY = (vx: number, vz: number): number => {
        const curMap = propsRef.current.room?.mapId || 'meadow';
        if (curMap === 'suncoast' || curMap === 'starlight_island') return 0;
        if (curMap === 'meadow' && vx > 29.5 && vz > -14 && vz < 24) {
          // Coastal headland cliff on north-east shore for lighthouse + low cove basin for sailboat
          if (vx > 36.5 && vz < -2.5) {
            return Math.min(2.8, (vx - 36.5) * 0.45);
          }
          if (vx > 34.5) return -0.35;
          return 0.02;
        }
        const edgeDist = Math.max(0, Math.abs(vx) - 29.5, Math.abs(vz) - 19.5);
        return edgeDist > 0
          ? Math.min(8.5, edgeDist * 0.22 + Math.sin(vx * 0.14) * Math.cos(vz * 0.14) * 1.4)
          : 0;
      };

      const getBridgeSurfaceY = (wx: number, wz: number, tiles?: FarmTile[]): number => {
        const curRoom = propsRef.current.room;
        const activeTiles = tiles || curRoom?.tiles;
        if (!activeTiles) return 0;
        const { tx, ty } = worldToTile(wx, wz);
        const tile = activeTiles[ty * MAP_WIDTH + tx];
        if (tile && tile.kind === 'bridge') return 0.18;
        return 0;
      };

      // Exterior Valley Surroundings (high-res flat playable center at y=0, carved water beds, rolling hills outside)
      const valleyGroundGeo = new THREE.PlaneGeometry(180, 180, 112, 112);
      valleyGroundGeo.rotateX(-Math.PI / 2);
      const vPos = valleyGroundGeo.attributes.position;
      const rebuildValleyElevation = (tiles: FarmTile[]) => {
        const waterCenters: Array<{ wx: number; wz: number }> = [];
        for (const t of tiles) {
          if (t.kind === 'water') {
            const wp = tileToWorld(t.x, t.y);
            waterCenters.push({ wx: wp.x, wz: wp.z });
          }
        }
        for (let i = 0; i < vPos.count; i++) {
          const vx = vPos.getX(i);
          const vz = vPos.getZ(i);
          let y = getValleyHillY(vx, vz);
          if (y === 0 && Math.abs(vx) <= 28.5 && Math.abs(vz) <= 18.5) {
            for (let w = 0; w < waterCenters.length; w++) {
              const wc = waterCenters[w];
              const d = Math.max(Math.abs(vx - wc.wx), Math.abs(vz - wc.wz));
              if (d < 1.25) {
                const depth = d < 0.9 ? -0.45 : -0.45 * (1 - (d - 0.9) / 0.35);
                if (depth < y) y = depth;
              }
            }
          }
          vPos.setY(i, y);
        }
        vPos.needsUpdate = true;
        valleyGroundGeo.computeVertexNormals();
      };
      for (let i = 0; i < vPos.count; i++) {
        vPos.setY(i, getValleyHillY(vPos.getX(i), vPos.getZ(i)));
      }
      valleyGroundGeo.computeVertexNormals();
      const valleyGroundMat = new THREE.MeshStandardMaterial({
        map: texLib.getGrass('spring', 'meadow'),
        roughness: 0.94,
        normalScale: new THREE.Vector2(0.32, 0.32),
      });
      let terrainPbrRevision = 0;
      const getBiomeGroundSurface = (mapId: WorldMapId): 'grass' | 'forest' | 'sand' | 'rock' | 'cave' | 'autumn' => {
        if (isCaveMapId(mapId)) return 'cave';
        if (mapId === 'suncoast' || mapId === 'starlight_island' || mapId === 'frostpeak') return 'sand';
        if (mapId === 'mountain_pass') return 'rock';
        if (mapId === 'whisperwood' || mapId === 'moonlake') return 'forest';
        if (mapId === 'goldenfield') return 'autumn';
        return 'grass';
      };
      const getBiomeGroundTint = (mapId: WorldMapId) => {
        if (mapId === 'frostpeak') return '#e8f3fb';
        if (mapId === 'goldenfield') return '#d9b96d';
        if (mapId === 'sakura_ridge') return '#e4efda';
        if (mapId === 'lavender_vale') return '#d9d1e7';
        if (mapId === 'crystal_cave') return '#b8a9c9';
        if (mapId === 'azure_grotto' || mapId === 'ice_cavern') return '#a8d6e8';
        if (mapId === 'deep_cavern') return '#a6c9b5';
        return '#ffffff';
      };
      const valleyGround = new THREE.Mesh(valleyGroundGeo, valleyGroundMat);
      valleyGround.receiveShadow = true;
      exteriorGroup.add(valleyGround);

      // Instanced Outer Forest Trees (72 trees around valley horizon for natural open-world perimeter)
      const outerTrunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.0, 7);
      outerTrunkGeo.translate(0, 1.0, 0);
      const outerCrownGeo = new THREE.ConeGeometry(1.35, 3.2, 8);
      outerCrownGeo.translate(0, 3.2, 0);
      const outerTrunkMat = new THREE.MeshStandardMaterial({ map: texLib.getBark('#5c3a21'), roughness: 0.9 });
      const outerCrownMat = new THREE.MeshStandardMaterial({ map: texLib.getFoliage('#3b7a37'), roughness: 0.85 });
      const outerCount = 72;
      const outerTrunks = new THREE.InstancedMesh(outerTrunkGeo, outerTrunkMat, outerCount);
      const outerCrowns = new THREE.InstancedMesh(outerCrownGeo, outerCrownMat, outerCount);
      for (let i = 0; i < outerCount; i++) {
        const angle = (i / outerCount) * Math.PI * 2;
        const radiusX = 36 + (i % 5) * 6.5;
        const radiusZ = 25 + ((i * 3) % 5) * 5.5;
        let px = Math.cos(angle) * radiusX;
        let pz = Math.sin(angle) * radiusZ;
        if (px > 30.5 && pz > -14 && pz < 24) {
          px = -Math.abs(px);
        }
        const py = Math.max(0, getValleyHillY(px, pz) - 0.15);
        const s = 0.85 + ((i * 17) % 10) * 0.04;
        _scale.set(s, s, s);
        _quat.setFromEuler(_euler.set(0, (i * 1.1) % (Math.PI * 2), 0));
        _vA.set(px, py, pz);
        _mat4.compose(_vA, _quat, _scale);
        outerTrunks.setMatrixAt(i, _mat4);
        outerCrowns.setMatrixAt(i, _mat4);
        _color.setHSL(0.28 + ((i % 7) - 3) * 0.015, 0.45, 0.42 + (i % 3) * 0.04);
        outerCrowns.setColorAt(i, _color);
      }
      outerTrunks.instanceMatrix.needsUpdate = true;
      outerCrowns.instanceMatrix.needsUpdate = true;
      if (outerCrowns.instanceColor) outerCrowns.instanceColor.needsUpdate = true;
      outerTrunks.computeBoundingSphere();
      outerCrowns.computeBoundingSphere();
      exteriorGroup.add(outerTrunks, outerCrowns);


      // Meadow dressing: layered, curved grass blades with gentle shader-driven wind.
      // Dense only on the outer valley ring; crop beds, paths and interaction tiles remain clear.
      const meadowGroup = new THREE.Group();
      const grassBladeGeo = new THREE.BufferGeometry();
      const bladePositions: number[] = [];
      const bladeIndices: number[] = [];
      const bladeWidths = [0.115, 0.105, 0.078, 0.042, 0.008];
      for (let segment = 0; segment < bladeWidths.length; segment++) {
        const t = segment / (bladeWidths.length - 1);
        const y = t * 0.78;
        const bend = t * t * 0.15;
        const half = bladeWidths[segment] * 0.5;
        bladePositions.push(-half + bend, y, 0, half + bend, y, 0.012 * t);
        if (segment < bladeWidths.length - 1) {
          const a = segment * 2;
          bladeIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      grassBladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bladePositions, 3));
      grassBladeGeo.setIndex(bladeIndices);
      grassBladeGeo.computeVertexNormals();
      // Double-sided ribbons retain their fine silhouette from the elevated camera.
      const grassWind = { value: 0 };
      const grassMat = new THREE.MeshStandardMaterial({
        color: '#78ad50',
        roughness: 0.94,
        side: THREE.DoubleSide,
        vertexColors: true,
      });
      grassMat.onBeforeCompile = (shader) => {
        shader.uniforms.uGrassTime = grassWind;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <common>',
          '#include <common>\nuniform float uGrassTime;'
        );
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float grassPhase = uGrassTime * 1.15 + instanceMatrix[3][0] * 0.31 + instanceMatrix[3][2] * 0.23;
          transformed.x += sin(grassPhase + position.y * 2.1) * position.y * 0.105;
          transformed.z += cos(grassPhase * 0.83 + position.y * 1.7) * position.y * 0.035;`
        );
      };
      grassMat.customProgramCacheKey = () => 'cozy-lush-grass-wind-v1';
      const grassClumps = 760;
      const bladesPerClump = 4;
      const grassInstances = new THREE.InstancedMesh(
        grassBladeGeo,
        grassMat,
        grassClumps * bladesPerClump
      );
      grassInstances.castShadow = false;
      grassInstances.receiveShadow = true;
      const grassPalette = ['#477f35', '#5b963d', '#72aa48', '#86b956', '#3f7332'];
      let bladeIndex = 0;
      for (let i = 0; i < grassClumps; i++) {
        const angle = i * 2.399963;
        const radius = 33.5 + ((i * 37) % 205) / 10;
        let px = Math.cos(angle) * radius;
        const pz = Math.sin(angle) * (radius * 0.66);
        if (px > 30.5 && pz > -14 && pz < 24) px = -Math.abs(px);
        const py = getValleyHillY(px, pz);
        for (let blade = 0; blade < bladesPerClump; blade++) {
          const seed = i * 17 + blade * 31;
          const bladeAngle = (blade / bladesPerClump) * Math.PI * 2 + (i % 11) * 0.17;
          const spread = 0.035 + (seed % 7) * 0.018;
          const height = 0.68 + (seed % 9) * 0.055;
          _scale.set(0.78 + (seed % 5) * 0.11, height, 0.82 + (seed % 4) * 0.12);
          _quat.setFromEuler(_euler.set(
            ((seed % 5) - 2) * 0.055,
            bladeAngle,
            ((seed % 7) - 3) * 0.045
          ));
          _vA.set(
            px + Math.cos(bladeAngle) * spread,
            py + 0.015,
            pz + Math.sin(bladeAngle) * spread
          );
          _mat4.compose(_vA, _quat, _scale);
          grassInstances.setMatrixAt(bladeIndex, _mat4);
          _color.set(grassPalette[seed % grassPalette.length]);
          grassInstances.setColorAt(bladeIndex, _color);
          bladeIndex++;
        }
      }
      grassInstances.instanceMatrix.needsUpdate = true;
      if (grassInstances.instanceColor) grassInstances.instanceColor.needsUpdate = true;
      grassInstances.computeBoundingSphere();
      meadowGroup.add(grassInstances);

      // Small seasonal meadow blooms are scattered between the grass clumps.
      const flowerGeo = new THREE.SphereGeometry(0.075, 7, 5);
      const flowerMat = new THREE.MeshStandardMaterial({
        color: '#fff7ed',
        roughness: 0.52,
        emissive: '#fff7ed',
        emissiveIntensity: 0.045,
      });
      const flowerCount = 220;
      const flowerInstances = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
      flowerInstances.castShadow = false;
      const flowerColors = ['#fff7ed', '#f9a8d4', '#facc15', '#c4b5fd', '#93c5fd'];
      for (let i = 0; i < flowerCount; i++) {
        const angle = i * 2.399963 + 0.6;
        const radius = 34 + ((i * 29) % 175) / 10;
        let px = Math.cos(angle) * radius;
        const pz = Math.sin(angle) * (radius * 0.66);
        if (px > 30.5 && pz > -14 && pz < 24) px = -Math.abs(px);
        const py = getValleyHillY(px, pz) + 0.12;
        const scale = 0.48 + ((i * 7) % 8) * 0.075;
        _scale.set(scale, scale * 0.72, scale);
        _quat.setFromEuler(_euler.set(0, angle, 0));
        _vA.set(px, py, pz);
        _mat4.compose(_vA, _quat, _scale);
        flowerInstances.setMatrixAt(i, _mat4);
        _color.set(flowerColors[i % flowerColors.length]);
        flowerInstances.setColorAt(i, _color);
      }
      flowerInstances.instanceMatrix.needsUpdate = true;
      if (flowerInstances.instanceColor) flowerInstances.instanceColor.needsUpdate = true;
      meadowGroup.add(flowerInstances);

      const stoneGeo = new THREE.DodecahedronGeometry(0.38, 0);
      const stoneMat = new THREE.MeshStandardMaterial({ map: texLib.getStone(), roughness: 0.94 });
      const stoneCount = 64;
      const stoneInstances = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCount);
      stoneInstances.castShadow = true;
      for (let i = 0; i < stoneCount; i++) {
        const angle = i * 2.399963 + 1.1;
        const radius = 36 + ((i * 31) % 150) / 10;
        let px = Math.cos(angle) * radius;
        const pz = Math.sin(angle) * (radius * 0.66);
        if (px > 30.5 && pz > -14 && pz < 24) px = -Math.abs(px);
        const py = getValleyHillY(px, pz) + 0.12;
        _scale.set(0.55 + (i % 4) * 0.16, 0.45 + (i % 3) * 0.13, 0.6 + (i % 5) * 0.1);
        _quat.setFromEuler(_euler.set((i % 3) * 0.12, angle, (i % 4) * 0.08));
        _vA.set(px, py, pz);
        _mat4.compose(_vA, _quat, _scale);
        stoneInstances.setMatrixAt(i, _mat4);
      }
      stoneInstances.instanceMatrix.needsUpdate = true;
      meadowGroup.add(stoneInstances);
      exteriorGroup.add(meadowGroup);

      // Underground Cavern Perimeter Cliffs & Crystal Spires (visible only on cave maps)
      const caveSceneryGroup = new THREE.Group();
      caveSceneryGroup.visible = false;
      const cliffMat = new THREE.MeshStandardMaterial({
        map: texLib.getStone(),
        color: '#2c2938',
        roughness: 0.95,
      });
      const caveCrystalMat = new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#7e22ce',
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.25,
      });
      const cliffCount = 34;
      for (let i = 0; i < cliffCount; i++) {
        const angle = (i / cliffCount) * Math.PI * 2;
        const rx = 31.5 + (i % 3) * 2.4;
        const rz = 21.5 + ((i * 2) % 3) * 2.2;
        const cx = Math.cos(angle) * rx;
        const cz = Math.sin(angle) * rz;
        const ch = 4.6 + (i % 4) * 1.45;
        const cliff = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.7, ch, 7), cliffMat);
        cliff.position.set(cx, ch * 0.48, cz);
        cliff.rotation.y = angle;
        caveSceneryGroup.add(cliff);

        if (i % 2 === 0) {
          const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.65 + (i % 3) * 0.16, 0), caveCrystalMat);
          spire.scale.set(0.75, 1.85, 0.75);
          spire.position.set(cx * 0.94, 1.3 + (i % 3) * 0.45, cz * 0.94);
          spire.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.25;
          caveSceneryGroup.add(spire);
        }
      }
      exteriorGroup.add(caveSceneryGroup);

      // Playable Terrain Layer Group + Region Scenery + Static Trees + Buildings + Tile Dynamic Meshes
      const terrainGroup = new THREE.Group();
      const regionSceneryGroup = new THREE.Group();
      const treesGroup = new THREE.Group();
      const dynamicTilesGroup = new THREE.Group();
      const buildingsGroup = new THREE.Group();
      const portalsGroup = new THREE.Group();
      exteriorGroup.add(
        regionSceneryGroup,
        terrainGroup,
        treesGroup,
        dynamicTilesGroup,
        buildingsGroup,
        portalsGroup
      );

      let buildingHandles: Record<string, BuildingModelHandle> = {};
      let buildingColliderBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; maxY: number }> = [];
      let sceneryColliderBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; maxY: number }> = [];
      let animatedSceneryMeshes: THREE.Object3D[] = [];
      const plankMat = new THREE.MeshStandardMaterial({ map: texLib.getWood('#9b6434'), roughness: 0.78 });
      const postMat = new THREE.MeshStandardMaterial({ map: texLib.getWood('#5c3419'), roughness: 0.82 });
      plankMat.userData.sharedAsset = true;
      postMat.userData.sharedAsset = true;

      const placeBuilding = (
        id: string,
        centerTx: number,
        centerTy: number,
        halfW: number,
        halfD: number,
        maxY: number,
        customModel?: THREE.Group
      ) => {
        if (customModel) {
          const pos = tileToWorld(centerTx, centerTy);
          customModel.position.set(pos.x, 0, pos.z);
          buildingsGroup.add(customModel);
        } else {
          const handle = createBuildingModel(id, texLib, isSoftwareGl);
          const pos = tileToWorld(centerTx, centerTy);
          handle.group.position.set(pos.x, 0, pos.z);
          buildingsGroup.add(handle.group);
          buildingHandles[id] = handle;

          if (id === 'shipping_bin') {
            const fallbackGroup = handle.group;
            farmStandModelPromise ??= loadRemoteModel('farm-stand');
            farmStandModelPromise
              .then((sourceModel) => {
                // Ignore stale responses if the player changed maps before the model finished loading.
                if (fallbackGroup.parent !== buildingsGroup) return;
                const model = sourceModel.clone(true);
                model.traverse((obj) => {
                  const mesh = obj as THREE.Mesh;
                  if (mesh.isMesh) {
                    mesh.castShadow = true;
                    mesh.receiveShadow = true;
                  }
                });
                const bounds = new THREE.Box3().setFromObject(model);
                const size = bounds.getSize(new THREE.Vector3());
                const center = bounds.getCenter(new THREE.Vector3());
                const fitScale = Math.min(2.35 / Math.max(size.x, 0.001), 1.9 / Math.max(size.z, 0.001));
                model.scale.setScalar(fitScale);
                model.position.set(
                  pos.x - center.x * fitScale,
                  -bounds.min.y * fitScale,
                  pos.z - center.z * fitScale
                );
                model.updateMatrixWorld(true);
                buildingsGroup.remove(fallbackGroup);
                delete buildingHandles[id];
                disposeObject3D(fallbackGroup);
                buildingsGroup.add(model);
              })
              .catch((error) => {
                // Keep the local fallback model if the external host is unavailable or blocks CORS.
                console.warn('[Cozy Farming] Remote Farm Stand unavailable; using local shipping bin.', error);
              });
          }
        }
        const pos = tileToWorld(centerTx, centerTy);
        buildingColliderBoxes.push({
          minX: pos.x - halfW,
          maxX: pos.x + halfW,
          minZ: pos.z - halfD,
          maxZ: pos.z + halfD,
          maxY,
        });
      };

      // Place a real textured GLB in the live world. Each clone is fitted to a
      // deliberate real-world height, grounded from its bounding box and guarded
      // against late loads from a previous map build.
      let regionBuildRevision = 0;
      const placeRemoteAsset = (
        assetId: string,
        tx: number,
        ty: number,
        targetHeight: number,
        yaw = 0,
        targetGroup: THREE.Group = buildingsGroup,
        castShadow = true,
        receiveShadow = true
      ) => {
        const pos = tileToWorld(tx, ty);
        const revision = regionBuildRevision;
        loadRemoteModel(assetId).then((sourceModel) => {
          if (revision !== regionBuildRevision || !targetGroup.visible) return;
          const model = sourceModel.clone(true);
          model.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh) {
              mesh.castShadow = castShadow;
              mesh.receiveShadow = receiveShadow;
            }
          });
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const fitScale = targetHeight / Math.max(size.y, 0.001);
          model.scale.setScalar(fitScale);
          model.position.set(
            pos.x - center.x * fitScale,
            -bounds.min.y * fitScale,
            pos.z - center.z * fitScale
          );
          model.rotation.y = yaw;
          model.updateMatrixWorld(true);
          targetGroup.add(model);
        }).catch((error) => {
          console.warn(`[Cozy Farming] CC0 model ${assetId} unavailable; local scenery remains visible.`, error);
        });
      };

      // Tile Hover / Target Ring
      const targetRing = new THREE.Mesh(
        new THREE.RingGeometry(0.72, 0.9, 4),
        new THREE.MeshBasicMaterial({
          color: '#fde047',
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
          depthWrite: false,
        })
      );
      targetRing.rotation.x = -Math.PI / 2;
      targetRing.rotation.z = Math.PI / 4;
      targetRing.position.y = 0.025;
      exteriorGroup.add(targetRing);

      // Animated Water Plane (River & Pond)
      const waterMat = new THREE.MeshStandardMaterial({
        map: texLib.getWater(),
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.86,
      });

      // Fishing Bobber 3D Mesh
      const bobber = new THREE.Group();
      const bobberTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 })
      );
      bobberTop.position.y = 0.06;
      const bobberBot = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })
      );
      bobberBot.position.y = -0.02;
      bobber.add(bobberTop, bobberBot);
      bobber.visible = false;
      exteriorGroup.add(bobber);

      // Player Character Rig (3D GLB character, dynamically swaps between farmer_male & farmer_female)
      let activeCharacterId: CharacterModelId =
        propsRef.current.player.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male';
      let playerRig: HumanoidRig = createGlbPlayerRig({
        profileId: activeCharacterId,
        fallbackAppearance: {
          shirtColor: propsRef.current.player.avatarColor || '#d97706',
          hatStyle: propsRef.current.player.hatStyle || 'straw',
          outfitStyle: propsRef.current.player.outfitStyle || 'overalls',
          accessory: propsRef.current.player.accessory || 'none',
          eyewear: propsRef.current.player.eyewear || 'none',
          aura: propsRef.current.player.aura || 'none',
          isFemale: activeCharacterId === 'farmer_female',
        },
      });
      const contactShadowGeo = new THREE.PlaneGeometry(1.05, 1.05);
      contactShadowGeo.rotateX(-Math.PI / 2);
      const contactShadowMat = new THREE.MeshBasicMaterial({
        map: texLib.getContactShadow(),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        opacity: 0.55,
      });
      const playerShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
      playerShadow.position.y = 0.02;
      playerRig.root.add(playerShadow);
      scene.add(playerRig.root);

      const swapPlayerRig = (nextCharId: CharacterModelId) => {
        const prevPos = playerRig.root.position.clone();
        const prevRotY = playerRig.root.rotation.y;
        const prevAnim = playerRig.currentState || 'idle';
        playerRig.root.remove(playerShadow);
        scene.remove(playerRig.root);
        playerRig.dispose?.();

        activeCharacterId = nextCharId;
        const pCur = propsRef.current;
        playerRig = createGlbPlayerRig({
          profileId: nextCharId,
          fallbackAppearance: {
            shirtColor: pCur.player.avatarColor || '#d97706',
            hatStyle: pCur.player.hatStyle || 'straw',
            outfitStyle: pCur.player.outfitStyle || 'overalls',
            accessory: pCur.player.accessory || 'none',
            eyewear: pCur.player.eyewear || 'none',
            aura: pCur.player.aura || 'none',
            isFemale: nextCharId === 'farmer_female',
          },
        });
        playerRig.root.position.copy(prevPos);
        playerRig.root.rotation.y = prevRotY;
        playerRig.root.add(playerShadow);
        const curSlot = pCur.player.inventory[pCur.player.hotbarSelection];
        playerRig.setHeldTool(curSlot?.itemId || '');
        playerRig.playAnimation(prevAnim, 0);
        scene.add(playerRig.root);
      };

      // NPC Rigs + readable floating nameplates (name + live daily activity).
      const npcStates: NpcRuntimeState[] = createInitialNpcStates();
      const npcRigs = new Map<string, HumanoidRig>();
      const npcNameplates = new Map<string, { sprite: THREE.Sprite; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; lastText: string }>();
      const drawNpcNameplate = (
        ctx: CanvasRenderingContext2D,
        canvas: HTMLCanvasElement,
        name: string,
        activity: string
      ) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(36, 29, 22, 0.88)';
        ctx.strokeStyle = '#e8c98b';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(5, 5, canvas.width - 10, canvas.height - 10, 24);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 43px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = '#fff1cc';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 4;
        ctx.fillText(name, canvas.width / 2, 52, canvas.width - 42);
        ctx.font = '29px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = '#d8f3d2';
        ctx.shadowBlur = 2;
        ctx.fillText(activity, canvas.width / 2, 111, canvas.width - 42);
      };
      npcStates.forEach((npc) => {
        const rig = createNpcRig(npc.id);
        const sh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
        sh.position.y = 0.02;
        rig.root.add(sh);
        const pos = gridPosToWorld(npc.x, npc.y);
        rig.root.position.set(pos.x, 0, pos.z);
        const villager = VILLAGERS[npc.id];
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 160;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawNpcNameplate(ctx, canvas, villager?.nameTh || npc.id, npc.activityLabelTh);
          const texture = new THREE.CanvasTexture(canvas);
          texture.colorSpace = THREE.SRGBColorSpace;
          const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, sizeAttenuation: true });
          const sprite = new THREE.Sprite(material);
          sprite.position.set(0, 2.55, 0);
          sprite.scale.set(2.45, 0.62, 1);
          sprite.renderOrder = 3;
          rig.root.add(sprite);
          npcNameplates.set(npc.id, { sprite, canvas, ctx, texture, lastText: npc.activityLabelTh });
        }
        exteriorGroup.add(rig.root);
        npcRigs.set(npc.id, rig);
      });

      // Animals Pool
      const animalRigs = new Map<
        string,
        { rig: AnimalRig; wx: number; wz: number; targetX: number; targetZ: number; waitTimer: number; eating: boolean; resting: boolean }
      >();

      // Online Remote Players Pool + floating nameplates & chat bubbles
      const remoteRigs = new Map<
        string,
        {
          rig: HumanoidRig;
          characterId: CharacterModelId;
          plateSprite: THREE.Sprite;
          plateCanvas: HTMLCanvasElement;
          plateCtx: CanvasRenderingContext2D;
          plateTexture: THREE.CanvasTexture;
          lastPlateKey: string;
        }
      >();
      const drawRemoteNameplate = (
        ctx: CanvasRenderingContext2D,
        canvas: HTMLCanvasElement,
        name: string,
        color: string,
        chatText: string,
        isMayor: boolean,
        title: string
      ) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (chatText) {
          ctx.fillStyle = 'rgba(255, 250, 240, 0.97)';
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.roundRect(14, 2, canvas.width - 28, 58, 18);
          ctx.fill();
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 25px "Noto Sans Thai", sans-serif';
          ctx.fillStyle = '#3f220d';
          ctx.fillText(chatText, canvas.width / 2, 31, canvas.width - 56);
        }
        if (isMayor) {
          const titleText = title || 'ผู้ใหญ่บ้าน';
          ctx.fillStyle = 'rgba(55, 37, 8, 0.96)';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.roundRect(82, 65, canvas.width - 164, 66, 20);
          ctx.fill();
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 34px "Noto Sans Thai", sans-serif';
          ctx.fillStyle = '#ffd700';
          ctx.shadowColor = 'rgba(255, 215, 0, 0.8)';
          ctx.shadowBlur = 12;
          ctx.fillText(`♛ ${titleText} ♛`, canvas.width / 2, 98, canvas.width - 190);
          ctx.shadowBlur = 0;
        }
        const nameTop = isMayor ? 138 : 82;
        const nameHeight = isMayor ? 72 : 72;
        ctx.fillStyle = isMayor ? 'rgba(48, 35, 8, 0.96)' : 'rgba(22, 34, 48, 0.88)';
        ctx.strokeStyle = isMayor ? '#facc15' : (color || '#fbbf24');
        ctx.lineWidth = isMayor ? 8 : 6;
        ctx.beginPath();
        ctx.roundRect(isMayor ? 24 : 50, nameTop, canvas.width - (isMayor ? 48 : 100), nameHeight, 22);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = isMayor ? 'bold 40px "Noto Sans Thai", sans-serif' : 'bold 38px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = isMayor ? '#ffd700' : '#fffbeb';
        ctx.shadowColor = isMayor ? 'rgba(255, 215, 0, 0.85)' : 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = isMayor ? 13 : 4;
        ctx.fillText(name, canvas.width / 2, nameTop + nameHeight / 2, canvas.width - (isMayor ? 78 : 132));
        ctx.shadowBlur = 0;
      };

      // Weather Particle System (Rain / Snow / Petals)
      const particleCount = isSoftwareGl ? 180 : 420;
      const particlePositions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        particlePositions[i * 3] = (Math.random() - 0.5) * 56;
        particlePositions[i * 3 + 1] = Math.random() * 16;
        particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 38;
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
      const particleMat = new THREE.PointsMaterial({
        color: '#e0f2fe',
        size: 0.18,
        transparent: true,
        opacity: 0.75,
      });
      const weatherPoints = new THREE.Points(particleGeo, particleMat);
      weatherPoints.visible = false;
      exteriorGroup.add(weatherPoints);

      // Sync Room Terrain & Tiles when room state changes
      let lastTerrainSig = '';
      let lastDynamicRoomKey = '';
      let lastTilesRef: FarmTile[] | null = null;
      let currentPortals: RegionPortalDef[] = [];

      const disposeObject3D = (rootObj: THREE.Object3D) => {
        rootObj.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry && !mesh.geometry.userData?.sharedAsset) {
            mesh.geometry.dispose();
          }
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => {
                if (!m.userData?.sharedAsset) m.dispose();
              });
            } else if (!mesh.material.userData?.sharedAsset) {
              mesh.material.dispose();
            }
          }
        });
      };

      const clearAndDisposeGroup = (grp: THREE.Group) => {
        while (grp.children.length > 0) {
          const child = grp.children[0];
          grp.remove(child);
          disposeObject3D(child);
        }
      };

      // Shared cached geometries/materials for terrain & dynamic tiles
      const pathMat = new THREE.MeshStandardMaterial({ map: texLib.getDirtPath(), roughness: 0.92 });
      const plazaMat = new THREE.MeshStandardMaterial({ map: texLib.getPlazaCobble(), roughness: 0.84 });
      const basinMat = new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.92 });
      const waterBedGeo = new THREE.PlaneGeometry(TILE_SIZE_3D + 0.12, TILE_SIZE_3D + 0.12);
      waterBedGeo.rotateX(-Math.PI / 2);
      const waterSurfGeo = new THREE.PlaneGeometry(TILE_SIZE_3D, TILE_SIZE_3D);
      waterSurfGeo.rotateX(-Math.PI / 2);
      const slabTileGeo = new THREE.BoxGeometry(TILE_SIZE_3D, 0.04, TILE_SIZE_3D);
      const drySoilMat = new THREE.MeshStandardMaterial({
        map: texLib.getSoil(false),
        bumpMap: texLib.getSoilBump(),
        bumpScale: 0.08,
        roughness: 0.92,
      });
      const wetSoilMat = new THREE.MeshStandardMaterial({
        map: texLib.getSoil(true),
        bumpMap: texLib.getSoilBump(),
        bumpScale: 0.08,
        roughness: 0.45,
      });
      const soilGeo = new THREE.BoxGeometry(1.78, 0.08, 1.78);
      const rockMat = new THREE.MeshStandardMaterial({ map: texLib.getStone(), roughness: 0.9 });
      const rockGeo = new THREE.DodecahedronGeometry(0.36, 0);
      const weedMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.85 });
      const weedGeo = new THREE.ConeGeometry(0.14, 0.48, 5);
      [waterBedGeo, waterSurfGeo, slabTileGeo, soilGeo, rockGeo, weedGeo].forEach((g) => {
        g.userData.sharedAsset = true;
      });
      [pathMat, plazaMat, basinMat, waterMat, drySoilMat, wetSoilMat, rockMat, weedMat].forEach((m) => {
        m.userData.sharedAsset = true;
      });

      const rebuildTerrainForRoom = (room: RoomState) => {
        const mapId: WorldMapId = room.mapId || 'meadow';
        const isCave = isCaveMapId(mapId);
        const terrainSig = `${room.roomId}:${mapId}:${room.season}:${room.expandedFarmUnlocked ? 1 : 0}`;
        if (terrainSig !== lastTerrainSig) {
          lastTerrainSig = terrainSig;
          const pbrRevision = ++terrainPbrRevision;
          valleyGroundMat.map = texLib.getGrass(room.season, mapId);
          valleyGroundMat.normalMap = null;
          valleyGroundMat.color.set('#ffffff');
          valleyGroundMat.needsUpdate = true;
          texLib.loadPbrSurface(getBiomeGroundSurface(mapId)).then(({ map, normalMap }) => {
            if (pbrRevision !== terrainPbrRevision) return;
            map.repeat.set(38, 38);
            normalMap.repeat.set(38, 38);
            valleyGroundMat.map = map;
            valleyGroundMat.normalMap = normalMap;
            valleyGroundMat.color.set(getBiomeGroundTint(mapId));
            valleyGroundMat.needsUpdate = true;
          }).catch((error) => {
            console.warn('[terrain] PBR ground texture unavailable; keeping local fallback', error);
          });
          rebuildValleyElevation(room.tiles);

          const isCoastal = mapId === 'suncoast' || mapId === 'starlight_island';
          const isRocky = mapId === 'mountain_pass';
          outerTrunks.visible = !isCave && !isCoastal && !isRocky;
          outerCrowns.visible = !isCave && !isCoastal && !isRocky;
          meadowGroup.visible = !isCave && !isCoastal;
          caveSceneryGroup.visible = isCave;

          if (isCave) {
            caveCrystalMat.color.set(
              mapId === 'deep_cavern'
                ? '#34d399'
                : mapId === 'azure_grotto'
                  ? '#38bdf8'
                  : mapId === 'ice_cavern'
                    ? '#bae6fd'
                    : '#c084fc'
            );
            caveCrystalMat.emissive.set(
              mapId === 'deep_cavern'
                ? '#047857'
                : mapId === 'azure_grotto'
                  ? '#0284c7'
                  : mapId === 'ice_cavern'
                    ? '#0369a1'
                    : '#7e22ce'
            );
          }

          clearAndDisposeGroup(terrainGroup);
          clearAndDisposeGroup(regionSceneryGroup);
          clearAndDisposeGroup(treesGroup);
          clearAndDisposeGroup(portalsGroup);
          regionBuildRevision += 1;
          clearAndDisposeGroup(buildingsGroup);
          buildingHandles = {};
          buildingColliderBoxes = [];
          sceneryColliderBoxes = [];

          // Build Region Scenery (waterfalls, cliffs, benches, street lamps, instanced foliage/crystals)
          const builtScenery = buildRegionScenery(room, texLib, TILE_SIZE_3D);
          regionSceneryGroup.add(builtScenery.group);
          animatedSceneryMeshes = builtScenery.animatedMeshes;
          sceneryColliderBoxes = builtScenery.colliders;

          // Build Region-Specific Buildings & Landmarks
          if (mapId === 'meadow') {
            placeBuilding('farmhouse', 3.5, 3.0, 3.4, 2.5, 5.2);
            buildingColliderBoxes.push({
              minX: -21.65,
              maxX: -18.35,
              minZ: -8.55,
              maxZ: -7.35,
              maxY: 1.2,
            });
            placeBuilding('shipping_bin', 6.0, 4.0, 1.35, 1.1, 2.8);
            placeBuilding('barn', 3.5, 13.0, 3.4, 2.5, 5.2);
            placeBuilding('windmill', 17.5, 3.0, 1.8, 1.8, 6.2);
            placeBuilding('storage_shed', 22.0, 3.0, 2.5, 2.1, 4.4, createRegionBuildingModel('storage_shed', texLib));
            placeBuilding('coop', 19.0, 14.5, 2.3, 1.8, 3.8, createRegionBuildingModel('coop', texLib));

            // Real fruit-bearing orchard trees frame the outer farm boundary.
            placeRemoteAsset('apple-tree', 24.5, 6.2, 4.02, -0.25, treesGroup);
            placeRemoteAsset('apple-tree', 24.5, 11.0, 4.02, 0.45, treesGroup);
            placeRemoteAsset('apple-tree', 10.5, 16.0, 4.02, 0.8, treesGroup);
            // Expanded CC0 farmyard dressing: production props, livestock support and harvest displays.
            placeRemoteAsset('apple-crate', 7.4, 4.8, 0.72, 0.2, buildingsGroup);
            // Orchard / apiary corner: keep hives away from the animal pen and main path.
            placeRemoteAsset('beehive', 22.5, 6.5, 1.25, 0.15, buildingsGroup);
            // Compact livestock yard beside the coop: feed, water, hay and rabbit shelter form one coherent group.
            placeRemoteAsset('chicken-feeder', 18.0, 15.2, 1.05, 0, buildingsGroup);
            placeRemoteAsset('egg-basket', 19.2, 16.0, 0.65, 0.2, buildingsGroup);
            placeRemoteAsset('rabbit-hutch', 21.4, 14.5, 2.1, 0, buildingsGroup);
            placeRemoteAsset('feed-trough', 17.1, 14.7, 1.15, 0, buildingsGroup);
            placeRemoteAsset('water-trough', 17.2, 16.2, 0.85, 0, buildingsGroup);
            placeRemoteAsset('hay-bale-stack', 15.0, 15.2, 1.7, 0.1, buildingsGroup);
            // Harvest storage and utility corner on the eastern boundary.
            placeRemoteAsset('grain-bin', 26.0, 8.5, 2.2, 0, buildingsGroup);
            placeRemoteAsset('corn-crib', 24.0, 14.5, 3.0, 0, buildingsGroup);
            placeRemoteAsset('windpump', 25.0, 15.0, 4.0, 0.2, buildingsGroup);
            // Working garden sits beside compost and the farmhouse water barrel.
            placeRemoteAsset('rain-barrel', 5.5, 6.0, 0.95, 0, buildingsGroup);
            placeRemoteAsset('compost-bin', 9.0, 5.2, 1.25, 0.1, buildingsGroup);
            placeRemoteAsset('vegetable-garden', 11.2, 5.5, 1.55, 0, buildingsGroup);
            placeRemoteAsset('weathervane', 3.5, 2.2, 1.1, 0, buildingsGroup);
            // Entry gate is deliberately separated from the short fence run.
            placeRemoteAsset('farm-gate', 13.0, 17.0, 1.4, Math.PI / 2, buildingsGroup);
            placeRemoteAsset('wooden-fence', 16.0, 17.0, 1.0, Math.PI / 2, buildingsGroup);
            // Soft flower and shrub borders finish the farm paths without replacing crops.
            placeRemoteAsset('lavender-bush', 9.0, 2.5, 0.65, 0, treesGroup);
            placeRemoteAsset('rose', 11.0, 2.5, 0.8, 0.15, treesGroup);
            placeRemoteAsset('daisy-patch', 13.0, 2.5, 0.45, 0, treesGroup);
            placeRemoteAsset('bush', 25.5, 4.5, 1.1, 0, treesGroup);

            // Wooden Farm Pier at Pond (12.5, 12.2)
            const pierGroup = new THREE.Group();
            const pierPos = tileToWorld(12.5, 12.2);
            pierGroup.position.set(pierPos.x, 0, pierPos.z);
            const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 2.4), plankMat);
            pierDeck.position.set(0, 0.14, 0.7);
            pierGroup.add(pierDeck);
            buildingsGroup.add(pierGroup);
          } else if (mapId === 'willowbrook') {
            placeBuilding('shop', 4.0, 3.0, 3.6, 2.4, 5.0);
            placeBuilding('blacksmith', 10.0, 3.0, 2.7, 2.3, 5.0, createRegionBuildingModel('blacksmith', texLib));
            placeBuilding('restaurant', 16.5, 3.0, 3.3, 2.4, 5.2, createRegionBuildingModel('restaurant', texLib));
            placeBuilding('clinic', 23.5, 3.0, 3.2, 2.3, 5.2, createRegionBuildingModel('clinic', texLib));
            placeBuilding('inn', 4.5, 14.0, 3.3, 2.5, 6.4, createRegionBuildingModel('inn', texLib));
            placeBuilding('guild_market', 16.0, 14.5, 2.8, 1.8, 4.2);
            placeBuilding('npc_house', 22.5, 14.0, 2.9, 2.3, 4.8, createRegionBuildingModel('npc_house', texLib));
            placeBuilding('fountain', 13.5, 8.5, 1.8, 1.8, 2.4);

            // Keep the public square open; the actual produce stalls are loaded inside the shop interior.
            // The well is a small landmark beside the square, not in the central walking line.
            placeRemoteAsset('village-well', 7.0, 11.8, 2.34, 0, buildingsGroup);
            placeRemoteAsset('oak-tree', 25.0, 7.2, 5.6, 0.25, treesGroup);
            // Public garden seating and details stay around the plaza perimeter.
            placeRemoteAsset('flower-planter', 8.8, 8.0, 1.0, 0, buildingsGroup);
            placeRemoteAsset('garden-lantern', 5.0, 10.0, 1.9, 0, buildingsGroup);
            placeRemoteAsset('garden-gnome', 21.0, 8.2, 0.8, 0, buildingsGroup);
            placeRemoteAsset('bird-bath', 23.2, 10.8, 1.25, 0, buildingsGroup);
            placeRemoteAsset('potting-bench', 24.0, 15.8, 1.35, 0, buildingsGroup);
            placeRemoteAsset('pergola', 12.8, 15.6, 2.8, 0, buildingsGroup);
            placeRemoteAsset('garden-string-lights', 13.0, 13.0, 2.2, 0, buildingsGroup);
            placeRemoteAsset('picket-fence', 8.5, 16.2, 1.15, Math.PI / 2, buildingsGroup);
            placeRemoteAsset('hedge-row', 25.0, 12.5, 1.35, Math.PI / 2, treesGroup);
          } else if (mapId === 'whisperwood') {
            // Layered real oak and pine silhouettes form a dense forest edge.
            placeRemoteAsset('oak-tree', 4.5, 4.0, 5.8, 0.2, treesGroup);
            placeRemoteAsset('oak-tree', 22.0, 4.0, 5.8, -0.4, treesGroup);
            placeRemoteAsset('pine-tree', 5.0, 13.0, 5.7, 0.5, treesGroup);
            placeRemoteAsset('pine-tree', 22.0, 13.0, 5.7, -0.2, treesGroup);
            // Real understory, fallen timber and forest floor details from the CC0 nature set.
            placeRemoteAsset('birch-tree', 13.0, 4.0, 6.64, 0.2, treesGroup);
            placeRemoteAsset('willow-tree', 13.5, 14.0, 6.8, -0.3, treesGroup);
            placeRemoteAsset('dead-tree', 25.0, 14.5, 4.51, 0.1, treesGroup);
            placeRemoteAsset('fern', 8.0, 8.0, 0.8, 0, treesGroup);
            placeRemoteAsset('boulder-rock-set', 4.5, 16.0, 1.14, 0.2, treesGroup);
            placeRemoteAsset('fallen-log', 15.5, 15.5, 0.43, 0.1, treesGroup);
            placeRemoteAsset('tree-stump', 19.0, 15.5, 0.48, 0, treesGroup);
            placeRemoteAsset('toadstool-cluster', 11.5, 11.5, 0.25, 0, treesGroup);
            placeRemoteAsset('forest-mushroom', 17.5, 10.5, 0.15, 0, treesGroup);
          } else if (mapId === 'mountain_pass') {
            placeRemoteAsset('pine-tree', 4.0, 4.0, 5.7, 0.2, treesGroup);
            placeRemoteAsset('pine-tree', 23.0, 4.0, 5.7, -0.3, treesGroup);
            placeRemoteAsset('boulder-rock-set', 8.0, 13.0, 1.14, 0.1, treesGroup);
            placeRemoteAsset('small-rock-set', 18.0, 14.0, 0.17, 0, treesGroup);
            placeRemoteAsset('dead-tree', 25.0, 14.0, 4.51, -0.2, treesGroup);
            placeRemoteAsset('fallen-log', 12.0, 15.0, 0.43, 0.2, treesGroup);
          } else if (mapId === 'frostpeak') {
            placeRemoteAsset('snowy-pine-tree', 5.0, 5.0, 5.76, 0.15, treesGroup);
            placeRemoteAsset('snowy-pine-tree', 22.0, 5.0, 5.76, -0.35, treesGroup);
            placeRemoteAsset('snowy-pine-tree', 5.0, 13.0, 5.76, 0.45, treesGroup);
            placeRemoteAsset('birch-tree', 14.0, 4.5, 6.64, 0.1, treesGroup);
            placeRemoteAsset('dead-tree', 25.0, 14.0, 4.51, -0.2, treesGroup);
            placeRemoteAsset('boulder-rock-set', 8.0, 14.0, 1.14, 0.1, treesGroup);
          } else if (mapId === 'suncoast') {
            placeBuilding('lighthouse', 16.5, 3.0, 1.8, 1.8, 9.2, createRegionBuildingModel('lighthouse', texLib));
            placeBuilding('npc_house', 6.0, 4.0, 2.9, 2.3, 4.8, createRegionBuildingModel('npc_house', texLib));
            // Stilted coastal home and garden dressing bring a stronger seaside identity.
            placeRemoteAsset('stilt-house', 23.0, 13.0, 5.2, -0.25, buildingsGroup);
            placeRemoteAsset('dry-stone-wall', 5.0, 16.0, 1.15, Math.PI / 2, buildingsGroup);
            placeRemoteAsset('duck-pond', 12.0, 14.0, 1.0, 0, buildingsGroup);
          } else if (mapId === 'starlight_island') {
            placeBuilding('lighthouse', 13.5, 4.5, 1.8, 1.8, 9.2, createRegionBuildingModel('lighthouse', texLib));
            placeRemoteAsset('willow-tree', 6.0, 13.0, 6.8, 0.2, treesGroup);
            placeRemoteAsset('bush', 22.0, 13.5, 1.1, 0, treesGroup);
            placeRemoteAsset('pond', 17.0, 14.0, 0.85, 0, buildingsGroup);
            placeRemoteAsset('cattail', 19.0, 14.0, 1.52, 0, treesGroup);
          } else if (mapId === 'sakura_ridge') {
            placeBuilding('fountain', 13.5, 8.5, 1.8, 1.8, 2.4);
            // Japanese garden landmarks use a coordinated CC0 kit.
            placeRemoteAsset('japanese-bridge', 18.5, 13.5, 1.6, 0, buildingsGroup);
            placeRemoteAsset('stone-lantern', 8.0, 8.0, 1.55, 0, buildingsGroup);
            placeRemoteAsset('zen-garden', 21.5, 8.0, 1.2, 0, buildingsGroup);
            placeRemoteAsset('bamboo-stalks', 5.0, 12.0, 3.0, 0, treesGroup);
            placeRemoteAsset('cherry-blossom-tree', 25.0, 5.0, 4.31, 0.15, treesGroup);
            placeRemoteAsset('rose', 8.0, 15.5, 0.8, 0, treesGroup);
            placeRemoteAsset('tulip', 10.0, 15.5, 0.44, 0, treesGroup);
            placeRemoteAsset('daisy-patch', 12.0, 15.5, 0.45, 0, treesGroup);
            placeRemoteAsset('fern', 22.0, 15.5, 0.8, 0, treesGroup);
          } else if (mapId === 'moonlake') {
            // Moonlake shoreline: willow canopy, pond edge and reeds.
            placeRemoteAsset('willow-tree', 5.0, 5.0, 6.8, 0.2, treesGroup);
            placeRemoteAsset('pond', 14.0, 12.0, 0.85, 0, buildingsGroup);
            placeRemoteAsset('cattail', 17.0, 12.0, 1.52, 0, treesGroup);
            placeRemoteAsset('common-reed', 10.0, 14.0, 1.8, 0, treesGroup);
            placeRemoteAsset('small-rock-set', 22.0, 14.0, 0.17, 0, treesGroup);
            placeRemoteAsset('daisy-patch', 8.0, 15.0, 0.45, 0, treesGroup);
          } else if (mapId === 'goldenfield') {
            // Amber harvest meadow with autumn canopy and wheat-field accents.
            placeRemoteAsset('autumn-tree', 5.0, 4.0, 6.37, 0.15, treesGroup);
            placeRemoteAsset('autumn-tree', 23.0, 4.0, 6.37, -0.2, treesGroup);
            placeRemoteAsset('wheat-stalks', 9.0, 10.0, 1.8, 0, treesGroup);
            placeRemoteAsset('wheat-stalks', 12.0, 10.0, 1.8, 0.1, treesGroup);
            placeRemoteAsset('hay-bale-stack', 18.0, 14.0, 1.1, 0, buildingsGroup);
            placeRemoteAsset('round-hay-bale', 21.0, 14.5, 1.51, 0.4, buildingsGroup);
            placeRemoteAsset('rose', 25.0, 15.0, 0.8, 0, treesGroup);
          } else if (mapId === 'lavender_vale') {
            // Lavender valley: flowering shrubs and meadow flowers.
            placeRemoteAsset('lavender-bush', 5.0, 5.0, 0.57, 0, treesGroup);
            placeRemoteAsset('lavender-bush', 8.0, 6.0, 0.57, 0.1, treesGroup);
            placeRemoteAsset('lavender-bush', 11.0, 5.5, 0.57, -0.1, treesGroup);
            placeRemoteAsset('foxglove', 16.0, 8.0, 1.4, 0, treesGroup);
            placeRemoteAsset('hydrangea-bush', 22.0, 5.0, 1.5, 0, treesGroup);
            placeRemoteAsset('tulip', 18.0, 14.0, 0.44, 0, treesGroup);
            placeRemoteAsset('daisy-patch', 21.0, 14.0, 0.45, 0, treesGroup);
            placeRemoteAsset('garden-arbor', 14.0, 10.0, 2.5, 0, buildingsGroup);
            placeRemoteAsset('garden-trellis', 17.0, 9.0, 1.8, 0, buildingsGroup);
            placeRemoteAsset('hedge', 25.0, 6.5, 1.1, Math.PI / 2, treesGroup);
          } else if (isCaveMapId(mapId)) {
            // Mine structures, rails, lamps and ore deposits vary by underground floor.
            placeRemoteAsset('mine-entrance-tunnel', 14.0, 3.0, 4.8, 0, buildingsGroup);
            placeRemoteAsset('mine-support-beams', 6.0, 7.0, 2.6, 0, buildingsGroup);
            placeRemoteAsset('mine-support-beams', 22.0, 7.0, 2.6, 0, buildingsGroup);
            placeRemoteAsset('mine-lantern-post', 8.0, 11.0, 2.0, 0, buildingsGroup);
            placeRemoteAsset('mine-lantern-post', 20.0, 11.0, 2.0, 0, buildingsGroup);
            placeRemoteAsset('mine-rail-straight', 14.0, 14.0, 0.35, 0, buildingsGroup);
            placeRemoteAsset('loaded-mine-cart', 16.0, 14.0, 1.35, 0, buildingsGroup);
            if (mapId === 'crystal_cave') {
              placeRemoteAsset('copper-ore-boulder', 5.0, 15.0, 1.5, 0, treesGroup);
              placeRemoteAsset('iron-ore-boulder', 24.0, 15.0, 1.5, 0, treesGroup);
            } else if (mapId === 'azure_grotto') {
              placeRemoteAsset('crystal-ore-boulder', 5.0, 15.0, 1.4, 0, treesGroup);
              placeRemoteAsset('iron-ore-boulder', 24.0, 15.0, 1.5, 0, treesGroup);
            } else if (mapId === 'deep_cavern') {
              placeRemoteAsset('gold-ore-boulder', 5.0, 15.0, 1.5, 0, treesGroup);
              placeRemoteAsset('ore-crate', 22.0, 14.0, 1.4, 0, buildingsGroup);
              placeRemoteAsset('cozy-smelting-furnace', 8.0, 4.0, 2.3, 0, buildingsGroup);
              placeRemoteAsset('ore-storage-silo', 24.0, 4.0, 2.5, 0, buildingsGroup);
            } else if (mapId === 'ice_cavern') {
              placeRemoteAsset('crystal-ore-boulder', 5.0, 15.0, 1.4, 0, treesGroup);
              placeRemoteAsset('ore-crusher', 24.0, 4.0, 2.2, 0, buildingsGroup);
              placeRemoteAsset('mining-camp-tent', 8.0, 4.0, 2.4, 0, buildingsGroup);
            }
          }

          // Real CC0 GLB ground-cover: scatter only on natural grass tiles, never on crops,
          // paths, buildings, rocks or forage. LOD1 models are shared/cached and cast no shadows.
          const vegetationPalette =
            mapId === 'whisperwood'
              ? [
                  { id: 'bracken-fern', height: 0.62 },
                  { id: 'male-fern', height: 0.72 },
                  { id: 'bilberry-bush', height: 0.28 },
                  { id: 'wild-grass-clump', height: 0.42 },
                ]
              : mapId === 'mountain_pass'
                ? [
                    { id: 'bracken-fern', height: 0.52 },
                    { id: 'wild-grass-clump', height: 0.38 },
                    { id: 'clover-patch', height: 0.2 },
                  ]
                : mapId === 'moonlake'
                  ? [
                      { id: 'bracken-fern', height: 0.58 },
                      { id: 'bilberry-bush', height: 0.28 },
                      { id: 'meadow-grass-patch', height: 0.48 },
                    ]
                  : mapId === 'goldenfield'
                    ? [
                        { id: 'meadow-grass-patch', height: 0.52 },
                        { id: 'wildflower-patch', height: 0.38 },
                        { id: 'wild-grass-clump', height: 0.42 },
                      ]
                    : mapId === 'lavender_vale' || mapId === 'sakura_ridge'
                      ? [
                          { id: 'wildflower-patch', height: 0.38 },
                          { id: 'clover-patch', height: 0.2 },
                          { id: 'meadow-grass-patch', height: 0.44 },
                        ]
                      : mapId === 'suncoast' || mapId === 'starlight_island'
                        ? [
                            { id: 'wild-grass-clump', height: 0.38 },
                            { id: 'clover-patch', height: 0.18 },
                          ]
                        : [
                            { id: 'wild-grass-clump', height: 0.4 },
                            { id: 'meadow-grass-patch', height: 0.46 },
                            { id: 'wildflower-patch', height: 0.36 },
                            { id: 'clover-patch', height: 0.2 },
                          ];
          const vegetationLimit =
            isCaveMapId(mapId) || mapId === 'frostpeak'
              ? 0
              : mapId === 'whisperwood' || mapId === 'moonlake' || mapId === 'goldenfield'
                ? 34
                : mapId === 'meadow' || mapId === 'lavender_vale' || mapId === 'sakura_ridge'
                  ? 28
                  : mapId === 'willowbrook'
                    ? 12
                    : 18;
          let vegetationPlaced = 0;
          if (vegetationLimit > 0) {
            for (const tile of room.tiles) {
              if (vegetationPlaced >= vegetationLimit) break;
              if (tile.kind !== 'grass' || tile.crop || tile.forage || tile.rock || tile.ore || tile.gadget || tile.buildingId) continue;
              const seed = Math.abs((tile.x * 73856093) ^ (tile.y * 19349663));
              if (seed % 100 > (mapId === 'whisperwood' ? 66 : 42)) continue;
              const plant = vegetationPalette[seed % vegetationPalette.length];
              const jitterX = (((seed >>> 5) % 100) / 100 - 0.5) * 0.58;
              const jitterY = (((seed >>> 13) % 100) / 100 - 0.5) * 0.58;
              const yaw = ((seed >>> 19) % 628) / 100;
              placeRemoteAsset(
                plant.id,
                tile.x + jitterX,
                tile.y + jitterY,
                plant.height,
                yaw,
                treesGroup,
                false,
                false
              );
              vegetationPlaced += 1;
            }
          }

          // Render tile surfaces cleanly per region (plaza, farmable pads, bridges, paths, water)
          const activePathMat = isCave
            ? new THREE.MeshStandardMaterial({
                map: texLib.getStone(),
                color: mapId === 'ice_cavern' ? '#3b5570' : mapId === 'azure_grotto' ? '#364f6b' : '#5b556b',
                roughness: 0.92,
              })
            : isCoastal
              ? new THREE.MeshStandardMaterial({ color: '#ead29c', roughness: 0.88 })
              : mapId === 'frostpeak'
                ? new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.86 })
                : pathMat;

          const pathSurface: 'grass' | 'forest' | 'sand' | 'rock' | 'cave' | 'dirt' | 'autumn' =
            isCave ? 'cave' : isCoastal || mapId === 'frostpeak' ? 'sand' : mapId === 'mountain_pass' ? 'rock' : mapId === 'whisperwood' || mapId === 'moonlake' ? 'forest' : mapId === 'goldenfield' ? 'autumn' : 'dirt';
          texLib.loadPbrSurface(pathSurface).then(({ map, normalMap }) => {
            if (pbrRevision !== terrainPbrRevision) return;
            map.repeat.set(2.2, 2.2);
            normalMap.repeat.set(2.2, 2.2);
            activePathMat.map = map;
            activePathMat.normalMap = normalMap;
            activePathMat.normalScale.set(0.24, 0.24);
            if (isCoastal) activePathMat.color.set('#ead29c');
            else if (mapId === 'frostpeak') activePathMat.color.set('#e8f3fb');
            else if (mapId === 'goldenfield') activePathMat.color.set('#d9b96d');
            activePathMat.needsUpdate = true;
          }).catch((error) => {
            console.warn('[terrain] PBR path texture unavailable; keeping local fallback', error);
          });

          const farmPadMat = new THREE.MeshStandardMaterial({
            color: room.season === 'winter' ? '#cbd5e1' : '#7ea84c',
            roughness: 0.94,
          });
          const activeWaterMat =
            mapId === 'frostpeak' || mapId === 'ice_cavern'
              ? new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.9 })
              : waterMat;

          const bridgeStoneMat = new THREE.MeshStandardMaterial({ map: texLib.getStone(), color: '#a8a29e', roughness: 0.9 });
          const tileLookup = new Map<string, FarmTile>();
          room.tiles.forEach((t) => tileLookup.set(`${t.x},${t.y}`, t));

          room.tiles.forEach((tile) => {
            const wp = tileToWorld(tile.x, tile.y);
            if (tile.kind === 'plaza') {
              const m = new THREE.Mesh(slabTileGeo, plazaMat);
              m.position.set(wp.x, -0.009, wp.z);
              m.receiveShadow = true;
              terrainGroup.add(m);
            } else if (tile.kind === 'farmable') {
              const m = new THREE.Mesh(slabTileGeo, farmPadMat);
              m.position.set(wp.x, -0.014, wp.z);
              m.receiveShadow = true;
              terrainGroup.add(m);
            } else if (tile.kind === 'path') {
              const m = new THREE.Mesh(slabTileGeo, activePathMat);
              m.position.set(wp.x, -0.011, wp.z);
              m.receiveShadow = true;
              terrainGroup.add(m);
            } else if (tile.kind === 'bridge') {
              const basin = new THREE.Mesh(waterBedGeo, basinMat);
              basin.position.set(wp.x, -0.36, wp.z);
              const waterSurface = new THREE.Mesh(waterSurfGeo, activeWaterMat);
              waterSurface.position.set(wp.x, -0.06, wp.z);

              // Auto-orient bridge crossing axis: if water neighbors are E/W, bridge runs N-S
              const eTile = tileLookup.get(`${tile.x + 1},${tile.y}`);
              const wTile = tileLookup.get(`${tile.x - 1},${tile.y}`);
              const nTile = tileLookup.get(`${tile.x},${tile.y - 1}`);
              const sTile = tileLookup.get(`${tile.x},${tile.y + 1}`);
              const runsNS =
                (eTile?.kind === 'water' || wTile?.kind === 'water') &&
                nTile?.kind !== 'water' &&
                sTile?.kind !== 'water';

              const bridgeGroup = new THREE.Group();
              bridgeGroup.position.set(wp.x, 0, wp.z);
              if (runsNS) bridgeGroup.rotation.y = Math.PI / 2;

              // Gently cambered timber planks + stone arch side curbs + wooden railings
              for (let p = 0; p < 4; p++) {
                const pxOff = (p - 1.5) * 0.5;
                const archLift = (1 - Math.abs(p - 1.5) * 0.45) * 0.05;
                const plank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, TILE_SIZE_3D + 0.02), plankMat);
                plank.position.set(pxOff, 0.11 + archLift, 0);
                plank.castShadow = true;
                plank.receiveShadow = true;
                bridgeGroup.add(plank);
              }
              [-TILE_SIZE_3D * 0.48, TILE_SIZE_3D * 0.48].forEach((sideZ) => {
                const stoneSide = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE_3D + 0.04, 0.34, 0.16), bridgeStoneMat);
                stoneSide.position.set(0, 0.04, sideZ);
                stoneSide.castShadow = true;
                stoneSide.receiveShadow = true;
                const topRail = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE_3D + 0.06, 0.1, 0.12), postMat);
                topRail.position.set(0, 0.62, sideZ);
                topRail.castShadow = true;
                const midRail = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE_3D + 0.04, 0.07, 0.08), plankMat);
                midRail.position.set(0, 0.4, sideZ);
                [-0.84, 0.84].forEach((postX) => {
                  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.14), postMat);
                  post.position.set(postX, 0.42, sideZ);
                  post.castShadow = true;
                  bridgeGroup.add(post);
                });
                bridgeGroup.add(stoneSide, topRail, midRail);
              });
              terrainGroup.add(basin, waterSurface, bridgeGroup);
            } else if (tile.kind === 'water') {
              const basin = new THREE.Mesh(waterBedGeo, basinMat);
              basin.position.set(wp.x, -0.36, wp.z);
              const waterSurface = new THREE.Mesh(waterSurfGeo, activeWaterMat);
              waterSurface.position.set(wp.x, -0.06, wp.z);
              terrainGroup.add(basin, waterSurface);

              // Riverbank rounded shoreline boulders where water meets meadow grass near bridge/pond
              if (mapId === 'meadow' && (tile.x + tile.y) % 2 === 0) {
                const wN = tileLookup.get(`${tile.x - 1},${tile.y}`);
                const eN = tileLookup.get(`${tile.x + 1},${tile.y}`);
                if (wN?.kind === 'grass' || eN?.kind === 'grass') {
                  const side = wN?.kind === 'grass' ? -0.9 : 0.9;
                  const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), bridgeStoneMat);
                  boulder.scale.set(1.15, 0.72, 1.0);
                  boulder.position.set(wp.x + side, 0.02, wp.z + (((tile.x + tile.y) % 3) - 1) * 0.28);
                  boulder.rotation.set(0.2, tile.y * 0.9, 0.1);
                  boulder.castShadow = true;
                  boulder.receiveShadow = true;
                  terrainGroup.add(boulder);
                }
              }
            }
          });

          // Biome sky & haze atmosphere
          const biomeAtmosphere: Record<WorldMapId, { sky: string; fog: string }> = {
            meadow: { sky: '#8ecae6', fog: '#b9dfd0' },
            willowbrook: { sky: '#93d1eb', fog: '#cce5d8' },
            whisperwood: { sky: '#789b86', fog: '#91aa8b' },
            mountain_pass: { sky: '#94b8d0', fog: '#b8cad8' },
            crystal_cave: { sky: '#19162b', fog: '#201b36' },
            azure_grotto: { sky: '#0f273c', fog: '#14344f' },
            deep_cavern: { sky: '#0f1c24', fog: '#142630' },
            suncoast: { sky: '#7fd7e8', fog: '#bfe5e8' },
            starlight_island: { sky: '#67cde6', fog: '#b4e8f0' },
            frostpeak: { sky: '#c5e2f4', fog: '#d8e8f5' },
            ice_cavern: { sky: '#0e2a42', fog: '#143c5c' },
            moonlake: { sky: '#91c4dc', fog: '#b0d2d8' },
            goldenfield: { sky: '#e8c98e', fog: '#d8bd83' },
            sakura_ridge: { sky: '#f9d5e5', fog: '#f5dce8' },
            lavender_vale: { sky: '#c7b8ea', fog: '#d8cef2' },
          };
          const atmosphere = biomeAtmosphere[mapId] || biomeAtmosphere.meadow;
          scene.background = new THREE.Color(atmosphere.sky);
          if (scene.fog instanceof THREE.FogExp2) scene.fog.color.set(atmosphere.fog);

          // Connected Map Portals, Mine Entrances, Ladders & Boats
          currentPortals = getPortalsForMap(mapId);
          currentPortals.forEach((p) => {
            const destMeta = WORLD_MAPS.find((m) => m.id === p.targetMapId) || WORLD_MAPS[0];
            const pModel = createRegionPortalModel(p, destMeta.accentColor, texLib);
            const wp = tileToWorld(p.tx, p.ty);
            pModel.position.set(wp.x, 0, wp.z);
            if (p.kind !== 'mine_entrance' && p.kind !== 'ice_cave' && p.kind !== 'ladder_down' && p.kind !== 'ladder_up' && p.kind !== 'mine_lift') {
              if (p.direction === 'east') pModel.rotation.y = -Math.PI / 2;
              else if (p.direction === 'west') pModel.rotation.y = Math.PI / 2;
              else if (p.direction === 'south') pModel.rotation.y = Math.PI;
            }
            portalsGroup.add(pModel);
          });

          // Static Trees OR Cave Rock Walls
          const defaultTreeVariant =
            mapId === 'frostpeak'
              ? 'pine'
              : mapId === 'goldenfield'
                ? 'maple'
                : isCoastal
                  ? 'palm'
                  : mapId === 'sakura_ridge' || room.season === 'spring'
                    ? 'sakura'
                    : 'oak';
          room.tiles.forEach((tile) => {
            const wp = tileToWorld(tile.x, tile.y);
            if (tile.kind === 'cave_wall') {
              const wall = createCaveWallModel(tile.x, tile.y, mapId, texLib);
              wall.position.set(wp.x, 0, wp.z);
              treesGroup.add(wall);
              return;
            }
            if (tile.kind !== 'tree') return;
            const isOrchard = tile.fruitReady !== undefined;
            const variant = isOrchard
              ? 'apple'
              : mapId === 'meadow'
                ? (tile.x === 26 && (tile.y === 7 || tile.y === 11)) || (tile.x === 16 && tile.y === 1)
                  ? 'sakura'
                  : (tile.x + tile.y) % 4 === 0
                    ? 'pine'
                    : (tile.x + tile.y) % 7 === 0
                      ? 'maple'
                      : 'oak'
                : (tile.x + tile.y) % 5 === 0
                  ? 'pine'
                  : defaultTreeVariant;
            const tree = createTreeModel(variant, room.season, texLib, false);
            tree.position.set(wp.x, 0, wp.z);
            tree.rotation.y = ((tile.x * 7 + tile.y * 13) % 6) * 0.9;
            treesGroup.add(tree);
          });
        }
      };

      interface DynamicTileEntry {
        sig: string;
        tileGroup: THREE.Group;
        swayObj?: THREE.Object3D;
        spinnerObj?: THREE.Object3D;
      }
      const dynamicTileEntries = new Map<string, DynamicTileEntry>();
      let swayTargets: THREE.Object3D[] = [];
      let spinnerTargets: THREE.Object3D[] = [];

      const rebuildDynamicTiles = (room: RoomState) => {
        const dynamicRoomKey = `${room.roomId}:${room.mapId || 'meadow'}:${room.season}`;
        if (dynamicRoomKey === lastDynamicRoomKey && room.tiles === lastTilesRef) {
          return;
        }

        let animationTargetsDirty = false;
        if (dynamicRoomKey !== lastDynamicRoomKey) {
          lastDynamicRoomKey = dynamicRoomKey;
          clearAndDisposeGroup(dynamicTilesGroup);
          dynamicTileEntries.clear();
          animationTargetsDirty = true;
        }
        lastTilesRef = room.tiles;

        room.tiles.forEach((tile) => {
          const key = `${tile.x},${tile.y}`;
          const isExpandSign = tile.expandablePlot && tile.x === 7 && tile.y === 15;
          const sig =
            tile.tilled ||
            tile.watered ||
            tile.weed ||
            tile.rock ||
            tile.ore ||
            tile.forage ||
            tile.fruitReady ||
            tile.expandablePlot ||
            tile.gadget ||
            tile.crop
              ? `${tile.tilled ? 1 : 0}${tile.watered ? 1 : 0}${tile.weed ? 1 : 0}${tile.rock ? 1 : 0}${tile.ore || ''}${
                  tile.forage ? `${tile.forage.kind}:${tile.forage.itemId}` : ''
                }${tile.fruitReady ? 1 : 0}${tile.expandablePlot ? 1 : 0}${tile.gadget || ''}${
                  tile.crop
                    ? `${tile.crop.cropId}:${tile.crop.stage}:${tile.crop.wilted ? 1 : 0}:${tile.crop.fertilized ? 1 : 0}`
                    : ''
                }`
              : '';

          const existing = dynamicTileEntries.get(key);
          if (existing && existing.sig === sig) {
            return;
          }

          if (existing) {
            dynamicTilesGroup.remove(existing.tileGroup);
            disposeObject3D(existing.tileGroup);
            dynamicTileEntries.delete(key);
            if (existing.swayObj || existing.spinnerObj) {
              animationTargetsDirty = true;
            }
          }

          if (!sig) return;

          const wp = tileToWorld(tile.x, tile.y);
          const tileGroup = new THREE.Group();
          let swayObj: THREE.Object3D | undefined;
          let spinnerObj: THREE.Object3D | undefined;

          if (tile.expandablePlot) {
            // Fertile expandable border stake marker
            const marker = new THREE.Mesh(
              new THREE.BoxGeometry(1.76, 0.04, 1.76),
              new THREE.MeshStandardMaterial({ color: '#a3e635', transparent: true, opacity: 0.35 })
            );
            marker.position.set(wp.x, 0.02, wp.z);
            tileGroup.add(marker);
            if (isExpandSign) {
              const sign = createExpandSignModel(texLib);
              sign.position.set(wp.x, 0, wp.z);
              tileGroup.add(sign);
            }
          }

          if (tile.tilled) {
            const soil = new THREE.Mesh(soilGeo, tile.watered ? wetSoilMat : drySoilMat);
            soil.position.set(wp.x, 0.025, wp.z);
            soil.receiveShadow = true;
            tileGroup.add(soil);
          }

          if (tile.weed) {
            for (let w = 0; w < 3; w++) {
              const blade = new THREE.Mesh(weedGeo, weedMat);
              blade.position.set(wp.x + (w - 1) * 0.22, 0.24, wp.z + (w % 2 === 0 ? 0.1 : -0.1));
              blade.rotation.z = (w - 1) * 0.22;
              blade.castShadow = true;
              tileGroup.add(blade);
            }
          }

          if (tile.rock || tile.ore) {
            if (tile.ore) {
              const oreMesh = createOreNodeModel(tile.ore, texLib);
              oreMesh.position.set(wp.x, 0, wp.z);
              oreMesh.rotation.y = ((tile.x * 5 + tile.y * 11) % 6) * 0.9;
              tileGroup.add(oreMesh);
            } else {
              const rock = new THREE.Mesh(rockGeo, rockMat);
              rock.scale.set(1.2, 0.72, 1.0);
              rock.position.set(wp.x, 0.2, wp.z);
              rock.castShadow = true;
              rock.receiveShadow = true;
              tileGroup.add(rock);
            }
          }

          if (tile.forage) {
            const fMesh = createForageNodeModel(tile.forage, texLib);
            fMesh.position.set(wp.x, 0, wp.z);
            if (tile.forage.kind !== 'treasure_chest') {
              fMesh.rotation.y = ((tile.x * 9 + tile.y * 13) % 6) * 0.9;
            }
            tileGroup.add(fMesh);
          }

          if (tile.fruitReady) {
            const appleMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 });
            [
              [-0.45, 2.35, 0.45],
              [0.48, 2.55, 0.32],
              [-0.2, 2.75, -0.45],
              [0.32, 2.25, -0.35],
            ].forEach(([ax, ay, az]) => {
              const apple = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), appleMat);
              apple.position.set(wp.x + ax, ay, wp.z + az);
              tileGroup.add(apple);
            });
          }

          if (tile.gadget) {
            const prop = createPropModel(tile.gadget, texLib);
            prop.position.set(wp.x, 0, wp.z);
            tileGroup.add(prop);
            const spinner = prop.getObjectByName('sprinklerSpinner');
            if (spinner) {
              spinnerObj = spinner;
              animationTargetsDirty = true;
            }
          }

          if (tile.crop) {
            const cropMesh = createCropModel(tile.crop.cropId, tile.crop.stage, tile.crop.wilted);
            cropMesh.position.set(wp.x, 0.065, wp.z);
            cropMesh.userData.swaySeed = tile.x * 1.7 + tile.y * 2.3;
            tileGroup.add(cropMesh);
            swayObj = cropMesh;
            animationTargetsDirty = true;
          }

          dynamicTilesGroup.add(tileGroup);
          dynamicTileEntries.set(key, { sig, tileGroup, swayObj, spinnerObj });
        });

        if (animationTargetsDirty) {
          swayTargets = [];
          spinnerTargets = [];
          dynamicTileEntries.forEach((entry) => {
            if (entry.swayObj) swayTargets.push(entry.swayObj);
            if (entry.spinnerObj) spinnerTargets.push(entry.spinnerObj);
          });
        }
      };

      const syncAnimals = (animals: AnimalEntity[]) => {
        const ids = new Set(animals.map((a) => a.id));
        for (const [id, entry] of animalRigs.entries()) {
          if (!ids.has(id)) {
            exteriorGroup.remove(entry.rig.root);
            animalRigs.delete(id);
          }
        }
        animals.forEach((a) => {
          let entry = animalRigs.get(a.id);
          if (!entry) {
            const rig = createAnimalRig(a.kind);
            const sh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
            sh.position.y = 0.02;
            rig.root.add(sh);
            const wp = tileToWorld(a.x, a.y);
            rig.root.position.set(wp.x, 0, wp.z);
            exteriorGroup.add(rig.root);
            entry = {
              rig,
              wx: wp.x,
              wz: wp.z,
              targetX: wp.x,
              targetZ: wp.z,
              waitTimer: Math.random() * 3,
              eating: false,
              resting: false,
            };
            animalRigs.set(a.id, entry);
          }
          entry.rig.productBadge.visible = Boolean(!a.isPet && a.productReady);
        });
      };

      // Keyboard & Pointer Interaction Listeners
      const clearHeldInputs = () => {
        keysRef.current.clear();
        joystickRef.current.x = 0;
        joystickRef.current.y = 0;
        clickMoveTargetRef.current = null;
        triggersRef.current = { action: false, jump: false };
      };
      const onKeyDown = (e: KeyboardEvent) => {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
        keysRef.current.add(e.code);
        if (propsRef.current.mode === 'playing' && !propsRef.current.paused) {
          if (e.code === 'Space') {
            e.preventDefault();
            triggersRef.current.jump = true;
          } else if (e.code === 'KeyE') {
            e.preventDefault();
            triggersRef.current.action = true;
          }
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keysRef.current.delete(e.code);
      };
      const onVisibilityChange = () => {
        if (document.hidden) clearHeldInputs();
      };

      const activePointers = new Map<number, { x: number; y: number }>();
      let primaryPointerId: number | null = null;
      let dragMoved = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let prevDragX = 0;
      let prevDragY = 0;
      let pinchLastDist: number | null = null;
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();

      const getPinchDistance = (): number | null => {
        if (activePointers.size < 2) return null;
        const pts = Array.from(activePointers.values());
        return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      };

      const onPointerDown = (e: PointerEvent) => {
        if (propsRef.current.mode !== 'playing' || propsRef.current.paused) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 1) {
          primaryPointerId = e.pointerId;
          dragMoved = false;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          prevDragX = e.clientX;
          prevDragY = e.clientY;
          pinchLastDist = null;
        } else if (activePointers.size === 2) {
          dragMoved = true;
          primaryPointerId = null;
          pinchLastDist = getPinchDistance();
        }
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size >= 2) {
          const dist = getPinchDistance();
          if (dist !== null && pinchLastDist !== null && propsRef.current.onCameraZoomChange) {
            const deltaDist = dist - pinchLastDist;
            if (Math.abs(deltaDist) > 1) {
              const nextZoom = THREE.MathUtils.clamp(
                propsRef.current.cameraZoom + deltaDist * 0.004,
                0.65,
                1.65
              );
              propsRef.current.onCameraZoomChange(Number(nextZoom.toFixed(2)));
            }
          }
          pinchLastDist = dist;
          dragMoved = true;
          return;
        }

        if (primaryPointerId !== e.pointerId) return;
        const dx = e.clientX - prevDragX;
        const dy = e.clientY - prevDragY;
        if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 7) {
          dragMoved = true;
        }
        if (dragMoved) {
          camYawRef.current -= dx * 0.0065;
          camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.004, 0.28, 1.08);
        }
        prevDragX = e.clientX;
        prevDragY = e.clientY;
      };
      const onPointerUp = (e: PointerEvent) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) {
          pinchLastDist = null;
        }
        const wasPrimary = primaryPointerId === e.pointerId;
        if (activePointers.size === 0) {
          primaryPointerId = null;
        }
        if (!wasPrimary || dragMoved || e.type === 'pointercancel') return;
        if (propsRef.current.mode !== 'playing' || propsRef.current.paused) return;

        // Raycast click against ground or interior floor
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);

        if (propsRef.current.sceneLocation === 'interior') {
          const hit = new THREE.Vector3();
          const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
          if (raycaster.ray.intersectPlane(floorPlane, hit)) {
            const near = interiorBuilt.interactables.find((it) => it.position.distanceTo(hit) < 2.0);
            if (near) {
              if (near.id !== 'exit_door') {
                animOverrideRef.current = { state: 'interacting', remaining: 0.6 };
              }
              propsRef.current.onInteriorInteract(near.id, currentInteriorKind);
              return;
            }
          }
          triggersRef.current.action = true;
          return;
        }

        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const hit = new THREE.Vector3();
        if (!raycaster.ray.intersectPlane(groundPlane, hit)) return;

        const curRoom = propsRef.current.room;
        const mapId = curRoom?.mapId || 'meadow';
        const isCave = isCaveMapId(mapId);

        if (!isCave) {
          // Check nearby villager click
          for (const npc of npcStates) {
            if (!isNpcPresentInMap(npc.id, mapId)) continue;
            const wp = gridPosToWorld(npc.x, npc.y);
            if (
              Math.hypot(hit.x - wp.x, hit.z - wp.z) < 1.5 &&
              Math.hypot(npc.x - playerPosRef.current.x, npc.y - playerPosRef.current.y) <= 3.6
            ) {
              animOverrideRef.current = { state: 'interacting', remaining: 0.6 };
              propsRef.current.onVillagerInteract(npc.id, npc.activityLabelTh);
              return;
            }
          }
          // Check nearby animal click
          if (curRoom) {
            for (const a of curRoom.animals) {
              const entry = animalRigs.get(a.id);
              const ax = entry ? entry.wx : tileToWorld(a.x, a.y).x;
              const az = entry ? entry.wz : tileToWorld(a.x, a.y).z;
              const aGrid = worldToGridPos(ax, az);
              if (
                Math.hypot(hit.x - ax, hit.z - az) < 1.5 &&
                Math.hypot(aGrid.gx - playerPosRef.current.x, aGrid.gy - playerPosRef.current.y) <= 3.6
              ) {
                animOverrideRef.current = { state: 'petting', remaining: 0.58 };
                propsRef.current.onAnimalInteract(a);
                return;
              }
            }
          }
        }

        const { tx, ty } = worldToTile(hit.x, hit.z);
        // Check clicking a portal/mine entrance/ladder/boat nearby
        const clickedPortal = currentPortals.find((pt) => Math.hypot(pt.tx - tx, pt.ty - ty) <= 1.2);
        if (clickedPortal && Math.hypot(clickedPortal.tx + 0.5 - playerPosRef.current.x, clickedPortal.ty + 0.5 - playerPosRef.current.y) <= 3.4) {
          clearHeldInputs();
          propsRef.current.onPortalTravel(clickedPortal);
          return;
        }

        if (curRoom) {
          const clickedTile = curRoom.tiles.find((t) => t.x === tx && t.y === ty);
          const distTiles = Math.hypot(tx + 0.5 - playerPosRef.current.x, ty + 0.5 - playerPosRef.current.y);
          if (!isCave && clickedTile?.buildingId && distTiles <= 4.0) {
            const enterDef = ENTERABLE_BUILDINGS[clickedTile.buildingId];
            if (enterDef) {
              clearHeldInputs();
              interiorExitRef.current = { x: enterDef.doorTx, y: enterDef.doorTy };
              interiorPosRef.current = { x: 0, z: 3.1, yaw: Math.PI, vy: 0, heightY: 0 };
              propsRef.current.onSceneLocationChange('interior', enterDef.kind);
            } else {
              animOverrideRef.current = { state: 'interacting', remaining: 0.6 };
              propsRef.current.onBuildingInteract(clickedTile.buildingId);
            }
            return;
          }
          if (distTiles <= 3.2) {
            const slot = propsRef.current.player.inventory[propsRef.current.player.hotbarSelection];
            const itemId = slot?.itemId || '';
            if (clickedTile?.kind === 'water' && itemId === 'fishing_rod') {
              propsRef.current.onFishingAction();
              return;
            }
            if (itemId === 'hoe' || itemId === 'pickaxe' || clickedTile?.ore) {
              animOverrideRef.current = { state: 'hoeing', remaining: 0.52 };
            } else if (itemId === 'watering_can') {
              animOverrideRef.current = { state: 'watering', remaining: 0.62 };
            } else if (itemId.startsWith('seed_')) {
              animOverrideRef.current = { state: 'planting', remaining: 0.54 };
            } else {
              animOverrideRef.current = { state: 'harvesting', remaining: 0.52 };
            }
            propsRef.current.onTileInteract(tx, ty);
            return;
          }
        }

        // No nearby interaction was selected: walk toward the tapped ground tile.
        // Existing isWorldWalkable collision checks still govern every movement step.
        const destination = worldToGridPos(hit.x, hit.z);
        const boundedX = THREE.MathUtils.clamp(destination.gx, 1.35, MAP_WIDTH - 1.35);
        const boundedY = THREE.MathUtils.clamp(destination.gy, 1.35, MAP_HEIGHT - 1.35);
        if (Math.hypot(boundedX - playerPosRef.current.x, boundedY - playerPosRef.current.y) > 0.7) {
          clickMoveTargetRef.current = { x: boundedX, y: boundedY };
        }
      };

      const onWheel = (e: WheelEvent) => {
        if (propsRef.current.mode !== 'playing' || !propsRef.current.onCameraZoomChange) return;
        e.preventDefault();
        const next = THREE.MathUtils.clamp(
          propsRef.current.cameraZoom - e.deltaY * 0.001,
          0.65,
          1.65
        );
        propsRef.current.onCameraZoomChange(Number(next.toFixed(2)));
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', clearHeldInputs);
      document.addEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

      const onResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth || window.innerWidth);
        const h = Math.max(1, container.clientHeight || window.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const onOrientationResize = () => {
        onResize();
        window.setTimeout(onResize, 180);
      };
      const resizeObserver =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
      resizeObserver?.observe(container);
      window.addEventListener('resize', onResize);
      window.addEventListener('orientationchange', onOrientationResize);

      // Helper to resolve current context prompt
      const computeContextPrompt = (): ContextPrompt | null => {
        const p = propsRef.current;
        if (p.mode !== 'playing') return null;

        if (p.sceneLocation === 'interior') {
          const ip = interiorPosRef.current;
          let best: RegionInteriorInteractable | null = null;
          let bestDist = 2.2;
          for (const it of interiorBuilt.interactables) {
            const d = Math.hypot(ip.x - it.position.x, ip.z - it.position.z);
            if (d < bestDist) {
              bestDist = d;
              best = it;
            }
          }
          if (!best) return null;
          const kindMap: Record<RegionInteriorInteractable['id'], ContextPrompt['kind']> = {
            bed: 'bed',
            stove: 'stove',
            storage_chest: 'chest',
            service_station: 'service_station',
            exit_door: 'door_exit',
          };
          return { kind: kindMap[best.id], labelTh: best.labelTh, targetId: best.id };
        }

        const curRoom = p.room;
        if (!curRoom) return null;
        const mapId = curRoom.mapId || 'meadow';
        const isCave = isCaveMapId(mapId);
        const pp = playerPosRef.current;

        // 1. Check Enterable Building Doorways in current region
        if (!isCave) {
          for (const [bId, def] of Object.entries(ENTERABLE_BUILDINGS)) {
            if (!curRoom.tiles.some((t) => t.buildingId === bId)) continue;
            if (Math.hypot(pp.x - def.doorTx, pp.y - def.doorTy) < 1.55) {
              return { kind: 'door_enter', labelTh: def.labelTh, targetId: bId };
            }
          }
        }

        // 2. Check Biome Portals, Mine Entrances, Ladders & Boats
        for (const portal of currentPortals) {
          if (Math.hypot(pp.x - (portal.tx + 0.5), pp.y - (portal.ty + 0.5)) < 1.95) {
            return { kind: 'portal', labelTh: portal.labelTh, targetId: portal.id };
          }
        }

        if (!isCave) {
          // 3. Check Villagers in current region
          for (const npc of npcStates) {
            if (!isNpcPresentInMap(npc.id, mapId)) continue;
            if (Math.hypot(pp.x - npc.x, pp.y - npc.y) < 1.95) {
              const v = VILLAGERS[npc.id];
              return {
                kind: 'villager',
                labelTh: `พูดคุยกับ ${v?.nameTh || npc.id}`,
                targetId: npc.id,
              };
            }
          }

          // 4. Check Animals
          for (const a of curRoom.animals) {
            const entry = animalRigs.get(a.id);
            const aGrid = entry ? worldToGridPos(entry.wx, entry.wz) : { gx: a.x + 0.5, gy: a.y + 0.5 };
            if (Math.hypot(pp.x - aGrid.gx, pp.y - aGrid.gy) < 1.7) {
              return {
                kind: 'animal',
                labelTh: a.productReady ? `เก็บผลผลิตจาก ${a.nameTh}` : `ดูแล ${a.nameTh}`,
                targetId: a.id,
              };
            }
          }
        }

        // 5. Tile in front of player
        const fx = Math.floor(pp.x + Math.sin(pp.yaw) * 0.95);
        const fy = Math.floor(pp.y + Math.cos(pp.yaw) * 0.95);
        const frontTile = curRoom.tiles.find((t) => t.x === fx && t.y === fy);

        if (!isCave && frontTile?.buildingId) {
          const enterDef = ENTERABLE_BUILDINGS[frontTile.buildingId];
          if (enterDef) {
            return { kind: 'door_enter', labelTh: enterDef.labelTh, targetId: frontTile.buildingId };
          }
          const labels: Record<string, string> = {
            barn: 'จัดการโรงนา & สัตว์เลี้ยง',
            coop: 'ดูแลเล้าไก่ & เก็บไข่',
            guild_market: 'เปิดกระดานกิลด์ & ตลาดกลาง',
            fountain: 'ดูลานเทศกาลหมู่บ้าน',
            shipping_bin: 'ส่งผลผลิตลงลังขาย',
            windmill: 'กังหันลมบดธัญพืช',
            lighthouse: 'ชมวิวประภาคารซันเพทัล',
          };
          return {
            kind: 'building',
            labelTh: labels[frontTile.buildingId] || 'สำรวจอาคาร',
            targetId: frontTile.buildingId,
          };
        }

        const slot = p.player.inventory[p.player.hotbarSelection];
        const def = slot ? ITEMS[slot.itemId] : undefined;
        if (frontTile?.kind === 'water' && def?.id === 'fishing_rod') {
          return {
            kind: 'fish',
            labelTh: p.fishingState === 'bite' ? 'ปลากินเบ็ด! กดดึงคันเบ็ด!' : 'เหวี่ยงเบ็ดตกปลา',
            tx: fx,
            ty: fy,
          };
        }

        if (frontTile) {
          if (frontTile.forage) {
            if (frontTile.forage.kind === 'treasure_chest') {
              return { kind: 'tile', labelTh: 'เปิดหีบสมบัติลับ!', tx: fx, ty: fy };
            }
            return {
              kind: 'tile',
              labelTh: `เก็บ ${ITEMS[frontTile.forage.itemId]?.nameTh || 'ของป่า'}`,
              tx: fx,
              ty: fy,
            };
          }
          if (frontTile.kind === 'tree' && frontTile.fruitReady) {
            return { kind: 'tile', labelTh: 'เก็บแอปเปิลจากต้นไม้', tx: fx, ty: fy };
          }
          if (frontTile.expandablePlot && !curRoom.expandedFarmUnlocked) {
            return { kind: 'tile', labelTh: 'ขยายพื้นที่ปลูกผักฝั่งใต้ (350G)', tx: fx, ty: fy };
          }
          if (frontTile.ore || (frontTile.rock && isCave)) {
            const oreItemId = frontTile.ore === 'stone' ? 'stone_ore' : frontTile.ore || 'stone_ore';
            return {
              kind: 'tile',
              labelTh: `ขุด ${ITEMS[oreItemId]?.nameTh || 'แร่ในถ้ำ'}`,
              tx: fx,
              ty: fy,
            };
          }
          if (frontTile.crop && frontTile.crop.stage >= (CROPS[frontTile.crop.cropId]?.maxStage || 3)) {
            return { kind: 'tile', labelTh: `เก็บเกี่ยว ${CROPS[frontTile.crop.cropId]?.nameTh}`, tx: fx, ty: fy };
          }
          if (def && !isCave) {
            return { kind: 'tile', labelTh: `ใช้ ${def.nameTh}`, tx: fx, ty: fy };
          }
        }
        return null;
      };

      // Main 3D Simulation & Render Loop
      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;

      const updateAtmosphere = (timeOfDay: number, weather: WeatherType, season: Season, delta: number, elapsed: number) => {
        const isInterior = propsRef.current.sceneLocation === 'interior';
        if (isInterior) {
          skyDome.visible = false;
          _color.set('#1f1510');
          (scene.background as THREE.Color).copy(_color);
          (scene.fog as THREE.FogExp2).color.set('#1f1510');
          (scene.fog as THREE.FogExp2).density = 0.015;
          sunLight.intensity = 0.75;
          sunLight.color.set('#ffe4c4');
          sunLight.position.set(-4, 9, -6);
          sunLight.target.position.set(0, 0, 0);
          hemiLight.intensity = 0.82;
          hemiLight.color.set('#fde68a');
          hemiLight.groundColor.set('#5c381f');
          if (interiorBuilt.fireLight) {
            interiorBuilt.fireLight.intensity = 2.2 + Math.sin(elapsed * 9) * 0.35;
          }
          return;
        }

        const curMapId = propsRef.current.room?.mapId;
        const isCave = isCaveMapId(curMapId);
        const px = playerRig.root.position.x;
        const pz = playerRig.root.position.z;
        if (isCave) {
          skyDome.visible = false;
          const isDeep = curMapId === 'deep_cavern';
          const isAzure = curMapId === 'azure_grotto';
          const isIce = curMapId === 'ice_cavern';
          _color.set(isDeep ? '#0f1c24' : isAzure ? '#0f273c' : isIce ? '#0e2a42' : '#19162b');
          (scene.background as THREE.Color).copy(_color);
          (scene.fog as THREE.FogExp2).color.copy(_color);
          (scene.fog as THREE.FogExp2).density = 0.017;
          sunLight.intensity = 0.95;
          sunLight.color.set(isDeep ? '#a7f3d0' : isAzure || isIce ? '#bae6fd' : '#ddd6fe');
          sunLight.position.set(px + 6, 18, pz + 8);
          sunLight.target.position.set(px, 0, pz);
          hemiLight.intensity = 0.9;
          hemiLight.color.set(isDeep ? '#6ee7b7' : isAzure || isIce ? '#7dd3fc' : '#c4b5fd');
          hemiLight.groundColor.set('#1f1d2e');

          weatherPoints.visible = true;
          particleMat.color.set(isDeep ? '#6ee7b7' : isAzure || isIce ? '#bae6fd' : '#e9d5ff');
          particleMat.size = 0.16;
          const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < particleCount; i++) {
            let py = posAttr.getY(i) - 0.55 * delta;
            const ppx = posAttr.getX(i) + Math.sin(elapsed * 0.8 + i) * 0.25 * delta;
            if (py < 0) {
              py = 10 + Math.random() * 4;
              posAttr.setX(i, px + (Math.random() - 0.5) * 44);
              posAttr.setZ(i, pz + (Math.random() - 0.5) * 34);
            } else {
              posAttr.setX(i, ppx);
            }
            posAttr.setY(i, py);
          }
          posAttr.needsUpdate = true;
          return;
        }

        // Sky & sun arc
        const sunAngle = (timeOfDay - 0.25) * Math.PI * 1.4;
        const nightFactor = timeOfDay > 0.74 ? THREE.MathUtils.clamp((timeOfDay - 0.74) / 0.16, 0, 1) : 0;
        const duskFactor = timeOfDay > 0.62 && timeOfDay <= 0.8 ? Math.sin(((timeOfDay - 0.62) / 0.18) * Math.PI) : 0;

        const daySky =
          weather === 'rainy' || weather === 'storm'
            ? '#64748b'
            : season === 'winter' || curMapId === 'frostpeak'
              ? '#bae6fd'
              : curMapId === 'sakura_ridge'
                ? '#f9d5e5'
                : curMapId === 'lavender_vale'
                  ? '#d8cef2'
                  : curMapId === 'suncoast' || curMapId === 'starlight_island'
                    ? '#74d7eb'
                    : '#7ec8ee';
        _color.set(daySky);
        if (duskFactor > 0) _color.lerp(_duskColor, duskFactor * 0.48);
        if (nightFactor > 0) _color.lerp(_nightColor, nightFactor * 0.92);

        (scene.background as THREE.Color).copy(_color);
        (scene.fog as THREE.FogExp2).color.copy(_color);
        (scene.fog as THREE.FogExp2).density = weather === 'rainy' || weather === 'storm' ? 0.016 : 0.0068;

        skyDome.visible = nightFactor < 0.85;
        skyDome.position.set(px * 0.35, -6, pz * 0.35);
        if (skyDome.visible) {
          skyDomeMat.color.set(
            weather === 'rainy' || weather === 'storm'
              ? '#8fa3b8'
              : curMapId === 'sakura_ridge'
                ? '#ffe0ee'
                : curMapId === 'lavender_vale'
                  ? '#e6ddff'
                  : curMapId === 'goldenfield'
                    ? '#ffebc4'
                    : '#ffffff'
          );
          if (duskFactor > 0) skyDomeMat.color.lerp(_duskColor, duskFactor * 0.45);
          if (nightFactor > 0) skyDomeMat.color.lerp(_nightColor, nightFactor * 0.9);
        }

        sunLight.intensity = THREE.MathUtils.lerp(weather === 'storm' ? 0.85 : 2.15, 0.35, nightFactor);
        sunLight.color.set(duskFactor > 0.3 ? '#fbbf24' : nightFactor > 0.5 ? '#818cf8' : '#fff5db');
        sunLight.position.set(px + Math.cos(sunAngle) * 22, 18 + Math.sin(sunAngle) * 10, pz + 16);
        sunLight.target.position.set(px, 0, pz);

        hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.36, nightFactor);
        hemiLight.color.set(nightFactor > 0.5 ? '#6366f1' : '#d9f2ff');

        // Window night glow
        const glow = nightFactor > 0.25 ? 0.9 : 0.12;
        Object.values(buildingHandles).forEach((bh) => {
          bh.windowMats.forEach((wm) => {
            wm.emissiveIntensity = glow;
          });
          bh.lanternLights.forEach((ll) => {
            ll.intensity = nightFactor > 0.25 ? 1.6 : 0.2;
          });
        });

        // Weather particles
        const showWeather =
          weather === 'rainy' ||
          weather === 'storm' ||
          weather === 'snow' ||
          season === 'spring' ||
          season === 'autumn' ||
          curMapId === 'sakura_ridge';
        weatherPoints.visible = showWeather;
        if (showWeather) {
          const isRain = weather === 'rainy' || weather === 'storm';
          const isSnow = weather === 'snow';
          particleMat.color.set(
            isRain
              ? '#bae6fd'
              : isSnow
                ? '#ffffff'
                : curMapId === 'sakura_ridge' || season === 'spring'
                  ? '#fbcfe8'
                  : '#f97316'
          );
          particleMat.size = isRain ? 0.16 : 0.22;
          const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
          const fallSpeed = isRain ? 18 : isSnow ? 3.2 : 1.8;
          for (let i = 0; i < particleCount; i++) {
            let py = posAttr.getY(i) - fallSpeed * delta;
            let ppx = posAttr.getX(i) + (isRain ? -1.5 : Math.sin(elapsed + i) * 0.6) * delta;
            if (py < 0) {
              py = 14 + Math.random() * 3;
              ppx = px + (Math.random() - 0.5) * 44;
              posAttr.setZ(i, pz + (Math.random() - 0.5) * 34);
            }
            posAttr.setX(i, ppx);
            posAttr.setY(i, py);
          }
          posAttr.needsUpdate = true;
        }
      };

      const isWorldWalkable = (tiles: FarmTile[], wx: number, wz: number): boolean => {
        // Hard playable perimeter safety clamp inside outer tree/cave border
        if (wx < -25.6 || wx > 25.6 || wz < -15.6 || wz > 15.6) return false;
        const r = 0.22;
        const sampleOffsets = [
          [0, 0],
          [-r, -r],
          [r, -r],
          [-r, r],
          [r, r],
        ];
        for (let i = 0; i < sampleOffsets.length; i++) {
          const sx = wx + sampleOffsets[i][0];
          const sz = wz + sampleOffsets[i][1];
          const { tx, ty } = worldToTile(sx, sz);
          if (!isTileWalkable(tiles, MAP_WIDTH, MAP_HEIGHT, tx, ty)) return false;
        }
        // Check tight collider buffer around solid village/farm buildings (surface maps only)
        if (!isCaveMapId(propsRef.current.room?.mapId)) {
          for (const b of buildingColliderBoxes) {
            if (wx > b.minX - 0.28 && wx < b.maxX + 0.28 && wz > b.minZ - 0.28 && wz < b.maxZ + 0.28) {
              return false;
            }
          }
        }
        // Check tight collider buffer around solid handcrafted scenery props across all maps
        for (let i = 0; i < sceneryColliderBoxes.length; i++) {
          const b = sceneryColliderBoxes[i];
          if (wx > b.minX - 0.18 && wx < b.maxX + 0.18 && wz > b.minZ - 0.18 && wz < b.maxZ + 0.18) {
            return false;
          }
        }
        return true;
      };

      const interiorColliderBoxes = [
        { minX: -5.45, maxX: -3.15, minZ: -4.65, maxZ: -1.75 }, // Bed
        { minX: 0.05, maxX: 2.35, minZ: -5.0, maxZ: -3.95 }, // Fireplace
        { minX: 4.05, maxX: 5.55, minZ: -4.3, maxZ: -0.9 }, // Kitchen counter
        { minX: -5.65, maxX: -4.45, minZ: 0.35, maxZ: 2.05 }, // Storage chest
      ];
      const isInteriorWalkable = (ix: number, iz: number): boolean => {
        if (ix < -5.2 || ix > 5.2 || iz < -4.1 || iz > 4.25) return false;
        for (const b of interiorColliderBoxes) {
          if (ix > b.minX && ix < b.maxX && iz > b.minZ && iz < b.maxZ) {
            return false;
          }
        }
        return true;
      };

      const ensureSafePlayerPosition = (tiles: FarmTile[]) => {
        const pp = playerPosRef.current;
        pp.x = THREE.MathUtils.clamp(pp.x, 1.35, MAP_WIDTH - 1.35);
        pp.y = THREE.MathUtils.clamp(pp.y, 1.35, MAP_HEIGHT - 1.35);
        const curWp = gridPosToWorld(pp.x, pp.y);
        if (isWorldWalkable(tiles, curWp.x, curWp.z)) return;
        const startTx = Math.floor(pp.x);
        const startTy = Math.floor(pp.y);
        for (let radius = 1; radius <= 8; radius++) {
          for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
              const cx = startTx + dx + 0.5;
              const cy = startTy + dy + 0.5;
              const wp = gridPosToWorld(cx, cy);
              if (isWorldWalkable(tiles, wp.x, wp.z)) {
                pp.x = cx;
                pp.y = cy;
                return;
              }
            }
          }
        }
        pp.x = 7.5;
        pp.y = 8.5;
      };

      let prevMode = propsRef.current.mode;
      let prevSceneLoc = propsRef.current.sceneLocation;
      let prevPaused = propsRef.current.paused;
      let prevRoomKey = '';
      let prevMapId: WorldMapId | '' = '';

      const stepFrame = () => {
        if (disposed || contextLost) return;
        const delta = Math.min(0.05, clock.getDelta());
        const elapsed = clock.elapsedTime;
        const p = propsRef.current;

        if ((p.paused && !prevPaused) || p.mode !== prevMode || p.sceneLocation !== prevSceneLoc) {
          clearHeldInputs();
        }
        prevPaused = p.paused;

        // 1. Sync room & interior visibility
        const isInterior = p.sceneLocation === 'interior' && p.mode === 'playing';
        exteriorGroup.visible = !isInterior;
        interiorGroup.visible = isInterior;
        if (isInterior) {
          ensureInteriorKind(p.interiorKind || 'farmhouse');
        }

        const roomKey = p.room ? `${p.room.roomId}:${p.room.mapId || 'meadow'}` : '';
        const enteringGameplay = prevMode === 'title' && p.mode === 'playing';
        const shouldSnapCamera =
          p.mode !== prevMode || p.sceneLocation !== prevSceneLoc || (roomKey !== '' && roomKey !== prevRoomKey);
        prevMode = p.mode;
        prevSceneLoc = p.sceneLocation;

        if (p.room) {
          rebuildTerrainForRoom(p.room);
          rebuildDynamicTiles(p.room);
          syncAnimals(p.room.animals);
          if (roomKey !== prevRoomKey) {
            prevRoomKey = roomKey;
            clearHeldInputs();

            const nextMapId = p.room.mapId || 'meadow';
            if (p.pendingSpawn && p.pendingSpawn.mapId === nextMapId) {
              playerPosRef.current.x = p.pendingSpawn.x;
              playerPosRef.current.y = p.pendingSpawn.y;
              p.onConsumePendingSpawn?.();
            } else if (prevMapId && nextMapId !== prevMapId) {
              const fallbackSpawn = findReturnSpawn(prevMapId, nextMapId);
              playerPosRef.current.x = fallbackSpawn.x;
              playerPosRef.current.y = fallbackSpawn.y;
            }
            playerPosRef.current.vy = 0;
            playerPosRef.current.heightY = 0;
            playerPosRef.current.yaw = 0;
            playerPosRef.current.dir = 'down';
            clickMoveTargetRef.current = null;
            prevMapId = nextMapId;
            ensureSafePlayerPosition(p.room.tiles);
          }
        }
        syncInteriorFurniture(p.player.furniture);

        // Sync player character model (male/female), outfit, hat, accessory, and held tool
        const desiredCharacterId: CharacterModelId =
          p.player.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male';
        if (desiredCharacterId !== activeCharacterId) {
          swapPlayerRig(desiredCharacterId);
        }
        const slot = p.player.inventory[p.player.hotbarSelection];
        playerRig.setAppearance({
          shirtColor: p.player.avatarColor || '#d97706',
          hatStyle: p.player.hatStyle || 'straw',
          outfitStyle: p.player.outfitStyle || 'overalls',
          accessory: p.player.accessory || 'none',
          eyewear: p.player.eyewear || 'none',
          aura: p.player.aura || 'none',
          isFemale: desiredCharacterId === 'farmer_female',
        });
        playerRig.setHeldTool(slot?.itemId || '');

        // Animate Windmill blades, Fountain water jet, Crops sway, Sprinklers, Portal beacons, Waterfalls
        if (buildingHandles.windmill?.windmillBlades) {
          buildingHandles.windmill.windmillBlades.rotation.z -= delta * 0.75;
        }
        if (buildingHandles.fountain?.waterJet) {
          buildingHandles.fountain.waterJet.scale.y = 0.88 + Math.sin(elapsed * 7) * 0.16;
        }
        if (buildingHandles.farmhouse?.doorPivot) {
          const pp = playerPosRef.current;
          const nearDoor = p.mode === 'playing' && Math.hypot(pp.x - 3.5, pp.y - 5.2) < 2.2;
          const targetAngle = nearDoor ? -Math.PI * 0.48 : 0;
          buildingHandles.farmhouse.doorPivot.rotation.y = THREE.MathUtils.damp(
            buildingHandles.farmhouse.doorPivot.rotation.y,
            targetAngle,
            8,
            delta
          );
        }
        waterMat.map?.offset.set(elapsed * 0.04, elapsed * 0.025);
        for (let i = 0; i < animatedSceneryMeshes.length; i++) {
          const m = animatedSceneryMeshes[i];
          if (m.userData.isWaterfall) {
            m.scale.y = 0.96 + Math.sin(elapsed * 8) * 0.04;
          } else if (m.userData.isSplash) {
            const s = 0.9 + Math.sin(elapsed * 5) * 0.15;
            m.scale.set(s, s, s);
          } else if (m.userData.isBobbing) {
            const seed = (m.userData.bobSeed as number) || 0;
            m.position.y = -0.03 + Math.sin(elapsed * 2.1 + seed) * 0.06;
            m.rotation.z = Math.sin(elapsed * 1.6 + seed) * 0.04;
          } else if (m.userData.isEmber) {
            const pulse = 1 + Math.sin(elapsed * 11 + i * 1.7) * 0.14;
            m.scale.set(0.92 * pulse, 1.48 * (1 + Math.cos(elapsed * 9 + i) * 0.16), 0.92 * pulse);
          } else if (m.userData.isCrystalPulse) {
            const baseScale = (m.userData.baseScale as number) || 1;
            const pulse = baseScale * (1 + Math.sin(elapsed * 2.6 + i * 1.1) * 0.045);
            m.scale.set(pulse, pulse, pulse);
          }
        }
        for (let i = 0; i < swayTargets.length; i++) {
          const child = swayTargets[i];
          child.rotation.z = Math.sin(elapsed * 1.8 + (child.userData.swaySeed as number)) * 0.045;
        }
        for (let i = 0; i < spinnerTargets.length; i++) {
          spinnerTargets[i].rotation.y += delta * 2.8;
        }
        portalsGroup.children.forEach((portalObj, i) => {
          portalObj.children.forEach((c) => {
            if (c.name.startsWith('portal_')) {
              c.rotation.y += delta * 1.5;
              if (c.position.y > 1.8 && c.position.y < 2.6) {
                c.position.y = 2.15 + Math.sin(elapsed * 2.2 + i) * 0.08;
              }
            }
          });
        });

        // Update Animals
        if (p.room) {
          p.room.animals.forEach((a) => {
            const entry = animalRigs.get(a.id);
            if (!entry) return;
            const dx = entry.targetX - entry.wx;
            const dz = entry.targetZ - entry.wz;
            const dist = Math.hypot(dx, dz);
            let moving = false;
            if (dist > 0.12) {
              moving = true;
              const spd = (a.kind === 'horse' ? 2.1 : 1.15) * delta;
              entry.wx += (dx / dist) * Math.min(dist, spd);
              entry.wz += (dz / dist) * Math.min(dist, spd);
              entry.rig.root.rotation.y = Math.atan2(dx, dz);
            } else {
              entry.waitTimer -= delta;
              if (entry.waitTimer <= 0) {
                entry.waitTimer = 2.0 + Math.random() * 3.5;
                entry.eating = Math.random() < 0.4;
                entry.resting = !entry.eating && Math.random() < 0.25;
                if (!entry.resting && Math.random() < 0.7) {
                  const home = tileToWorld(a.x, a.y);
                  const candX = home.x + (Math.random() - 0.5) * 4.2;
                  const candZ = home.z + (Math.random() - 0.5) * 4.2;
                  if (isWorldWalkable(p.room!.tiles, candX, candZ)) {
                    entry.targetX = candX;
                    entry.targetZ = candZ;
                  }
                  entry.eating = false;
                }
              }
            }
            entry.rig.root.position.set(entry.wx, 0, entry.wz);
            entry.rig.update(delta, moving, entry.eating, entry.resting);
          });
        }

        // Update NPCs (schedule + pathfinding, filtered by active region)
        const curRegionMapId: WorldMapId = p.room?.mapId || 'meadow';
        npcStates.forEach((npc) => {
          const rig = npcRigs.get(npc.id);
          if (!rig) return;
          const visibleHere = Boolean(p.room && !isCaveMapId(curRegionMapId) && isNpcPresentInMap(npc.id, curRegionMapId));
          rig.root.visible = visibleHere;
          if (!visibleHere || p.paused || !p.room) return;

          updateNpcMovement(npc, p.room.tiles, MAP_WIDTH, MAP_HEIGHT, p.timeOfDay, p.room.weather, delta, curRegionMapId);
          const plate = npcNameplates.get(npc.id);
          if (plate && plate.lastText !== npc.activityLabelTh) {
            const villager = VILLAGERS[npc.id];
            drawNpcNameplate(plate.ctx, plate.canvas, villager?.nameTh || npc.id, npc.activityLabelTh);
            plate.texture.needsUpdate = true;
            plate.lastText = npc.activityLabelTh;
          }
          const wp = gridPosToWorld(npc.x, npc.y);
          const npcGroundY = getBridgeSurfaceY(wp.x, wp.z, p.room.tiles);
          rig.root.position.set(wp.x, npcGroundY, wp.z);
          rig.root.rotation.y = npc.dirAngle;
          rig.setHeldTool(npc.state === 'work' ? npc.heldTool : '');
          const anim: HumanoidAnimState =
            npc.state === 'walk'
              ? 'walk'
              : npc.state === 'work'
                ? npc.workAnimation
                : 'idle';
          rig.playAnimation(anim, npc.state === 'work' ? 0.24 : 0.18);
          rig.update(delta);
        });

        // Update Online Remote Players
        const onlineIds = new Set<string>();
        const nowMs = Date.now();
        p.onlinePlayers.forEach((op) => {
          if (op.id === p.player.playerId) return;
          onlineIds.add(op.id);
          const opCharId: CharacterModelId =
            op.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male';
          let entry = remoteRigs.get(op.id);
          if (entry && entry.characterId !== opCharId) {
            exteriorGroup.remove(entry.rig.root);
            entry.plateTexture.dispose();
            (entry.plateSprite.material as THREE.SpriteMaterial).dispose();
            entry.rig.dispose?.();
            remoteRigs.delete(op.id);
            entry = undefined;
          }
          if (!entry) {
            const rig = createGlbPlayerRig({
              profileId: opCharId,
              fallbackAppearance: {
                shirtColor: op.color || '#3b82f6',
                hatStyle: op.hatStyle || 'straw',
                outfitStyle: op.outfitStyle || 'overalls',
                accessory: op.accessory || 'none',
                eyewear: op.eyewear || 'none',
                aura: op.aura || 'none',
                isFemale: opCharId === 'farmer_female',
              },
            });
            const sh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
            sh.position.y = 0.02;
            rig.root.add(sh);

            const plateCanvas = document.createElement('canvas');
            plateCanvas.width = 640;
            plateCanvas.height = 230;
            const plateCtx = plateCanvas.getContext('2d')!;
            const activeChat = op.chatBubble && op.chatExpiresAt && op.chatExpiresAt > nowMs ? op.chatBubble : '';
            drawRemoteNameplate(plateCtx, plateCanvas, op.name || 'เพื่อนร่วมฟาร์ม', op.color || '#fbbf24', activeChat, Boolean(op.isMayor), op.title || 'ผู้ใหญ่บ้าน');
            const plateTexture = new THREE.CanvasTexture(plateCanvas);
            plateTexture.colorSpace = THREE.SRGBColorSpace;
            const plateMaterial = new THREE.SpriteMaterial({
              map: plateTexture,
              transparent: true,
              depthWrite: false,
              sizeAttenuation: true,
            });
            const plateSprite = new THREE.Sprite(plateMaterial);
            plateSprite.position.set(0, 2.65, 0);
            plateSprite.scale.set(2.5, 0.90, 1);
            plateSprite.renderOrder = 3;
            rig.root.add(plateSprite);

            exteriorGroup.add(rig.root);
            entry = {
              rig,
              characterId: opCharId,
              plateSprite,
              plateCanvas,
              plateCtx,
              plateTexture,
              lastPlateKey: `${op.name}|${op.color}|${activeChat}|${op.isMayor ? 'mayor' : 'player'}|${op.title || ''}`,
            };
            remoteRigs.set(op.id, entry);
          }
          const { rig } = entry;
          const activeChat = op.chatBubble && op.chatExpiresAt && op.chatExpiresAt > nowMs ? op.chatBubble : '';
          const plateKey = `${op.name}|${op.color}|${activeChat}|${op.isMayor ? 'mayor' : 'player'}|${op.title || ''}`;
          if (entry.lastPlateKey !== plateKey) {
            drawRemoteNameplate(entry.plateCtx, entry.plateCanvas, op.name || 'เพื่อนร่วมฟาร์ม', op.color || '#fbbf24', activeChat, Boolean(op.isMayor), op.title || 'ผู้ใหญ่บ้าน');
            entry.plateTexture.needsUpdate = true;
            entry.lastPlateKey = plateKey;
          }
          rig.setAppearance({
            shirtColor: op.color || '#3b82f6',
            hatStyle: op.hatStyle || 'straw',
            outfitStyle: op.outfitStyle || 'overalls',
            accessory: op.accessory || 'none',
            eyewear: op.eyewear || 'none',
            aura: op.aura || 'none',
            isFemale: opCharId === 'farmer_female',
          });
          const wp = gridPosToWorld(op.x, op.y);
          const moved = Math.hypot(wp.x - rig.root.position.x, wp.z - rig.root.position.z) > 0.02;
          rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, wp.x, 10, delta);
          rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, wp.z, 10, delta);
          const targetYaw =
            op.dir === 'up' ? Math.PI : op.dir === 'left' ? -Math.PI / 2 : op.dir === 'right' ? Math.PI / 2 : 0;
          rig.root.rotation.y = targetYaw;
          rig.playAnimation(moved ? 'walk' : 'idle');
          rig.update(delta);
        });
        for (const [id, entry] of remoteRigs.entries()) {
          if (!onlineIds.has(id)) {
            exteriorGroup.remove(entry.rig.root);
            entry.plateTexture.dispose();
            (entry.plateSprite.material as THREE.SpriteMaterial).dispose();
            entry.rig.dispose?.();
            remoteRigs.delete(id);
          }
        }

        // Update Title Screen Cinematic Camera OR Gameplay Player + Follow Camera
        if (p.mode === 'title') {
          const homeWp = gridPosToWorld(7.5, 8.5);
          playerRig.root.position.set(homeWp.x, 0, homeWp.z);
          playerRig.root.rotation.y = 0.25;
          playerRig.playAnimation('wave');
          playerRig.update(delta);
          targetRing.visible = false;

          const orbitAngle = elapsed * 0.12 + 0.55;
          camera.position.set(
            homeWp.x + Math.sin(orbitAngle) * 18,
            10.5 + Math.sin(elapsed * 0.25) * 1.2,
            homeWp.z + Math.cos(orbitAngle) * 18
          );
          camera.lookAt(homeWp.x + 2, 1.8, homeWp.z - 2);
        } else {
          // Gameplay mode
          if (keysRef.current.has('KeyQ')) camYawRef.current += delta * 1.6;
          if (keysRef.current.has('KeyR')) camYawRef.current -= delta * 1.6;

          let moveX = joystickRef.current.x;
          let moveY = joystickRef.current.y;
          if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) moveY -= 1;
          if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) moveY += 1;
          if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) moveX -= 1;
          if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) moveX += 1;

          // Tap-to-move is only a fallback; keyboard and joystick remain authoritative.
          const hasManualInput = Math.hypot(moveX, moveY) > 0.08;
          if (!hasManualInput && !isInterior && !p.paused && p.fishingState === 'idle') {
            const destination = clickMoveTargetRef.current;
            if (destination) {
              const dx = destination.x - playerPosRef.current.x;
              const dy = destination.y - playerPosRef.current.y;
              const distance = Math.hypot(dx, dy);
              if (distance <= 0.62) {
                clickMoveTargetRef.current = null;
              } else {
                const worldDx = dx / distance;
                const worldDz = dy / distance;
                const sinYaw = Math.sin(camYawRef.current);
                const cosYaw = Math.cos(camYawRef.current);
                moveX = worldDx * cosYaw - worldDz * sinYaw;
                moveY = worldDx * sinYaw + worldDz * cosYaw;
              }
            }
          } else if (hasManualInput) {
            clickMoveTargetRef.current = null;
          }

          const mag = Math.hypot(moveX, moveY);
          const running = p.isRunning || keysRef.current.has('ShiftLeft') || keysRef.current.has('ShiftRight');
          const moving = !p.paused && mag > 0.08 && p.fishingState === 'idle';

          if (isInterior) {
            targetRing.visible = false;
            bobber.visible = false;
            const ip = interiorPosRef.current;

            if (triggersRef.current.jump && ip.heightY <= 0.01) {
              ip.vy = 5.5;
              animOverrideRef.current = { state: 'jump', remaining: 0.5 };
            }
            triggersRef.current.jump = false;

            if (ip.heightY > 0 || ip.vy > 0) {
              ip.heightY += ip.vy * delta;
              ip.vy -= 15.5 * delta;
              if (ip.heightY <= 0) {
                ip.heightY = 0;
                ip.vy = 0;
              }
            }

            let interiorYawDiff = 0;
            if (moving) {
              const nx = moveX / Math.max(1, mag);
              const nz = moveY / Math.max(1, mag);
              const sinY = Math.sin(camYawRef.current);
              const cosY = Math.cos(camYawRef.current);
              const worldDx = nx * cosY + nz * sinY;
              const worldDz = -nx * sinY + nz * cosY;
              const totalSpd = (running ? 3.25 : 2.15) * delta;
              const subSteps = Math.max(1, Math.ceil(totalSpd / 0.12));
              const stepDist = totalSpd / subSteps;
              for (let s = 0; s < subSteps; s++) {
                const candX = ip.x + worldDx * stepDist;
                const candZ = ip.z + worldDz * stepDist;
                if (isInteriorWalkable(candX, ip.z)) ip.x = candX;
                if (isInteriorWalkable(ip.x, candZ)) ip.z = candZ;
              }
              const targetYaw = Math.atan2(worldDx, worldDz);
              let diff = targetYaw - ip.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              interiorYawDiff = diff;
              ip.yaw += diff * Math.min(1, delta * 12);
            }

            playerRig.root.position.set(ip.x, ip.heightY, ip.z);
            playerRig.root.rotation.y = ip.yaw;
            playerShadow.position.y = -ip.heightY + 0.02;
            playerShadow.scale.setScalar(Math.max(0.55, 1 - ip.heightY * 0.25));

            if (triggersRef.current.action) {
              triggersRef.current.action = false;
              const prompt = computeContextPrompt();
              if (prompt && prompt.targetId) {
                if (prompt.targetId !== 'exit_door') {
                  animOverrideRef.current = { state: 'interacting', remaining: 0.6 };
                }
                p.onInteriorInteract(
                  prompt.targetId as RegionInteriorInteractable['id'],
                  currentInteriorKind
                );
              }
            }

            const override = animOverrideRef.current;
            let activeOverride: HumanoidAnimState | null = null;
            if (override) {
              override.remaining -= delta;
              if (override.remaining > 0) activeOverride = override.state;
              else animOverrideRef.current = null;
            }
            const nextAnim: HumanoidAnimState =
              activeOverride
                ? activeOverride
                : ip.heightY > 0.08
                  ? 'jump'
                  : moving
                    ? running
                      ? 'run'
                      : Math.abs(interiorYawDiff) > 0.42
                        ? interiorYawDiff > 0
                          ? 'turn_left'
                          : 'turn_right'
                        : 'walk'
                    : 'idle';
            playerRig.playAnimation(nextAnim);
            playerRig.update(delta);

            // Interior camera (strictly bounded inside enclosed room walls)
            const camDist = 4.6 / Math.max(0.85, Math.min(1.5, p.cameraZoom));
            _camTarget.set(ip.x, 1.05, ip.z);
            _camDesired.set(
              ip.x + Math.sin(camYawRef.current) * camDist,
              THREE.MathUtils.clamp(2.25 + Math.sin(camPitchRef.current) * 1.45, 2.0, 3.65),
              ip.z + Math.cos(camYawRef.current) * camDist
            );
            _camDesired.x = THREE.MathUtils.clamp(_camDesired.x, -4.85, 4.85);
            _camDesired.z = THREE.MathUtils.clamp(_camDesired.z, -4.1, 4.35);
            if (shouldSnapCamera) {
              camera.position.copy(_camDesired);
            } else {
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 9, delta);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 9, delta);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 9, delta);
            }
            camera.position.x = THREE.MathUtils.clamp(camera.position.x, -5.1, 5.1);
            camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.8, 3.85);
            camera.position.z = THREE.MathUtils.clamp(camera.position.z, -4.3, 4.45);
            camera.lookAt(_camTarget);
          } else {
            // Exterior Farm & Village Movement
            const pp = playerPosRef.current;

            if (triggersRef.current.jump && pp.heightY <= 0.01) {
              pp.vy = 5.4;
              animOverrideRef.current = { state: 'jump', remaining: 0.5 };
            }
            triggersRef.current.jump = false;

            if (pp.heightY > 0 || pp.vy > 0) {
              pp.heightY += pp.vy * delta;
              pp.vy -= 16 * delta;
              if (pp.heightY <= 0) {
                pp.heightY = 0;
                pp.vy = 0;
              }
            }

            let exteriorYawDiff = 0;
            if (moving && p.room) {
              const nx = moveX / Math.max(1, mag);
              const nz = moveY / Math.max(1, mag);
              const sinY = Math.sin(camYawRef.current);
              const cosY = Math.cos(camYawRef.current);
              const worldDx = nx * cosY + nz * sinY;
              const worldDz = -nx * sinY + nz * cosY;

              const totalDist = (running ? 3.85 : 2.45) * delta;
              const subSteps = Math.max(1, Math.ceil(totalDist / 0.14));
              const stepDist = totalDist / subSteps;

              const startWp = gridPosToWorld(pp.x, pp.y);
              let finalWx = startWp.x;
              let finalWz = startWp.z;

              for (let s = 0; s < subSteps; s++) {
                const candWx = finalWx + worldDx * stepDist;
                const candWz = finalWz + worldDz * stepDist;
                if (isWorldWalkable(p.room.tiles, candWx, finalWz)) finalWx = candWx;
                if (isWorldWalkable(p.room.tiles, finalWx, candWz)) finalWz = candWz;
              }

              const nextGrid = worldToGridPos(finalWx, finalWz);
              pp.x = THREE.MathUtils.clamp(nextGrid.gx, 1.35, MAP_WIDTH - 1.35);
              pp.y = THREE.MathUtils.clamp(nextGrid.gy, 1.35, MAP_HEIGHT - 1.35);

              const targetYaw = Math.atan2(worldDx, worldDz);
              let diff = targetYaw - pp.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              exteriorYawDiff = diff;
              pp.yaw += diff * Math.min(1, delta * 12);

              pp.dir =
                Math.abs(worldDx) > Math.abs(worldDz)
                  ? worldDx > 0
                    ? 'right'
                    : 'left'
                  : worldDz > 0
                    ? 'down'
                    : 'up';

              if (performance.now() - lastMoveSyncRef.current > 75) {
                lastMoveSyncRef.current = performance.now();
                p.onPlayerMove(pp.x, pp.y, pp.dir);
              }
            }

            const wp = gridPosToWorld(pp.x, pp.y);
            const groundY = getBridgeSurfaceY(wp.x, wp.z, p.room?.tiles);
            playerRig.root.position.set(wp.x, groundY + pp.heightY, wp.z);
            playerRig.root.rotation.y = pp.yaw;
            playerShadow.position.y = -pp.heightY + 0.02;
            playerShadow.scale.setScalar(Math.max(0.55, 1 - pp.heightY * 0.25));

            // Target Tile Highlight
            const fx = Math.floor(pp.x + Math.sin(pp.yaw) * 0.95);
            const fy = Math.floor(pp.y + Math.cos(pp.yaw) * 0.95);
            const fwp = tileToWorld(fx, fy);
            targetRing.visible = fx >= 1 && fy >= 1 && fx < MAP_WIDTH - 1 && fy < MAP_HEIGHT - 1;
            targetRing.position.set(fwp.x, 0.025, fwp.z);

            // Fishing Bobber positioning
            if (p.fishingState !== 'idle') {
              bobber.visible = true;
              const bDist = 2.4;
              bobber.position.set(
                wp.x + Math.sin(pp.yaw) * bDist,
                p.fishingState === 'bite' ? -0.1 + Math.sin(elapsed * 18) * 0.12 : 0.02 + Math.sin(elapsed * 3) * 0.04,
                wp.z + Math.cos(pp.yaw) * bDist
              );
            } else {
              bobber.visible = false;
            }

            // Handle Action Trigger (E / Action Button)
            if (triggersRef.current.action) {
              triggersRef.current.action = false;
              if (p.fishingState !== 'idle') {
                p.onFishingAction();
              } else {
                const prompt = computeContextPrompt();
                if (prompt) {
                  if (prompt.kind === 'door_enter') {
                    clearHeldInputs();
                    const bId = prompt.targetId || 'farmhouse';
                    const enterDef = ENTERABLE_BUILDINGS[bId] || ENTERABLE_BUILDINGS.farmhouse;
                    interiorExitRef.current = { x: enterDef.doorTx, y: enterDef.doorTy };
                    interiorPosRef.current = { x: 0, z: 3.1, yaw: Math.PI, vy: 0, heightY: 0 };
                    p.onSceneLocationChange('interior', enterDef.kind);
                  } else if (prompt.kind === 'portal' && prompt.targetId) {
                    const targetPortal = currentPortals.find((pt) => pt.id === prompt.targetId);
                    if (targetPortal) {
                      clearHeldInputs();
                      p.onPortalTravel(targetPortal);
                    }
                  } else if (prompt.kind === 'villager' && prompt.targetId) {
                    const npc = npcStates.find((n) => n.id === prompt.targetId);
                    animOverrideRef.current = { state: 'interacting', remaining: 0.6 };
                    p.onVillagerInteract(prompt.targetId, npc?.activityLabelTh);
                  } else if (prompt.kind === 'animal' && prompt.targetId && p.room) {
                    const ani = p.room.animals.find((a) => a.id === prompt.targetId);
                    if (ani) {
                      animOverrideRef.current = { state: 'petting', remaining: 0.58 };
                      p.onAnimalInteract(ani);
                    }
                  } else if (prompt.kind === 'building' && prompt.targetId) {
                    animOverrideRef.current = { state: 'interacting', remaining: 0.6 };
                    p.onBuildingInteract(prompt.targetId);
                  } else if (prompt.kind === 'fish') {
                    p.onFishingAction();
                  } else if (prompt.kind === 'tile' && prompt.tx !== undefined && prompt.ty !== undefined) {
                    const itemId = slot?.itemId || '';
                    const targetTile = p.room?.tiles.find((t) => t.x === prompt.tx && t.y === prompt.ty);
                    if (itemId === 'hoe' || itemId === 'pickaxe' || targetTile?.ore) {
                      animOverrideRef.current = { state: 'hoeing', remaining: 0.58 };
                    } else if (itemId === 'watering_can') {
                      animOverrideRef.current = { state: 'watering', remaining: 0.62 };
                    } else if (itemId.startsWith('seed_')) {
                      animOverrideRef.current = { state: 'planting', remaining: 0.54 };
                    } else {
                      animOverrideRef.current = { state: 'harvesting', remaining: 0.52 };
                    }
                    p.onTileInteract(prompt.tx, prompt.ty);
                  }
                }
              }
            }

            const override = animOverrideRef.current;
            let activeOverride: HumanoidAnimState | null = null;
            if (override) {
              override.remaining -= delta;
              if (override.remaining > 0) activeOverride = override.state;
              else animOverrideRef.current = null;
            }
            const nextAnim: HumanoidAnimState =
              p.fishingState !== 'idle'
                ? 'fishing'
                : activeOverride
                  ? activeOverride
                  : pp.heightY > 0.08
                    ? 'jump'
                    : moving
                      ? running
                        ? 'run'
                        : Math.abs(exteriorYawDiff) > 0.42
                          ? exteriorYawDiff > 0
                            ? 'turn_left'
                            : 'turn_right'
                          : 'walk'
                      : 'idle';
            playerRig.playAnimation(nextAnim, enteringGameplay ? 0 : 0.14);
            playerRig.update(delta);

            // Third-person Elevated Scenic Follow Camera (shows environment, buildings, paths, NPCs)
            const baseDist = 18.8 / p.cameraZoom;
            const horizDist = Math.cos(camPitchRef.current) * baseDist;
            const vertDist = Math.sin(camPitchRef.current) * baseDist + 1.85;
            _camTarget.set(wp.x, groundY + pp.heightY + 1.15, wp.z);
            _camDesired.set(
              wp.x + Math.sin(camYawRef.current) * horizDist,
              Math.max(2.6, groundY + pp.heightY + vertDist),
              wp.z + Math.cos(camYawRef.current) * horizDist
            );

            // Ray-march camera occlusion check against buildings so camera never clips inside roofs/walls
            if (!isCaveMapId(p.room?.mapId)) {
              _vB.copy(_camDesired).sub(_camTarget);
              const fullLen = _vB.length();
              if (fullLen > 0.1) {
                _vB.divideScalar(fullLen);
                let safeDist = fullLen;
                for (let step = 2.0; step < fullLen; step += 0.65) {
                  _vC.copy(_camTarget).addScaledVector(_vB, step);
                  for (const b of buildingColliderBoxes) {
                    if (
                      _vC.x > b.minX &&
                      _vC.x < b.maxX &&
                      _vC.z > b.minZ &&
                      _vC.z < b.maxZ &&
                      _vC.y < b.maxY
                    ) {
                      safeDist = Math.max(3.2, step - 0.5);
                      break;
                    }
                  }
                  if (safeDist < fullLen) break;
                }
                if (safeDist < fullLen) {
                  _camDesired.copy(_camTarget).addScaledVector(_vB, safeDist);
                  _camDesired.y = Math.max(_camDesired.y, 4.2);
                }
              }
            }
            // Never let camera dip under outer valley hills or ground plane
            _camDesired.y = Math.max(_camDesired.y, getValleyHillY(_camDesired.x, _camDesired.z) + 2.4);

            if (shouldSnapCamera) {
              camera.position.copy(_camDesired);
            } else {
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 9, delta);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 9, delta);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 9, delta);
            }
            camera.position.y = Math.max(
              camera.position.y,
              getValleyHillY(camera.position.x, camera.position.z) + 2.0
            );
            camera.lookAt(_camTarget);
          }

          // Emit context prompt only when changed
          if (p.onPromptChange) {
            const prompt = computeContextPrompt();
            const key = prompt ? `${prompt.kind}:${prompt.targetId || ''}:${prompt.tx ?? ''}:${prompt.ty ?? ''}:${prompt.labelTh}` : '';
            if (key !== lastPromptKeyRef.current) {
              lastPromptKeyRef.current = key;
              p.onPromptChange(prompt);
            }
          }
        }

        // Atmosphere & Weather
        updateAtmosphere(
          p.timeOfDay,
          p.room?.weather || 'sunny',
          p.room?.season || 'spring',
          delta,
          elapsed
        );

        if (renderer.getContext().isContextLost?.()) {
          contextLost = true;
          return;
        }
        grassWind.value = elapsed;
        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(stepFrame);
        } else {
          frameId = requestAnimationFrame(stepFrame);
        }
      };

      const afterDraw = (cb: () => void) => {
        if (disposed || contextLost) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || contextLost) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const handleContextRestored = () => {
        if (disposed) return;
        contextLost = false;
        setWebglError(null);
        renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
        stepFrame();
      };
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      stepFrame();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', clearHeldInputs);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        renderer.domElement.removeEventListener('wheel', onWheel);
        resizeObserver?.disconnect();
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onOrientationResize);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        playerRig.dispose?.();
        for (const rig of npcRigs.values()) {
          rig.dispose?.();
        }
        npcRigs.clear();
        for (const entry of remoteRigs.values()) {
          entry.plateTexture.dispose();
          (entry.plateSprite.material as THREE.SpriteMaterial).dispose();
          entry.rig.dispose?.();
        }
        remoteRigs.clear();
        scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry && !mesh.geometry.userData?.sharedAsset) {
            mesh.geometry.dispose();
          }
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => {
                if (!m.userData?.sharedAsset) m.dispose();
              });
            } else if (!mesh.material.userData?.sharedAsset) {
              mesh.material.dispose();
            }
          }
        });
        if (scene.environment) {
          scene.environment.dispose();
          scene.environment = null;
        }
        skyDomeMat.map?.dispose();
        texLib.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [retryNonce]);

    return (
      <div ref={mountRef} className="w-full h-full relative touch-none">
        {webglError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#e7f5dc]/95 p-6 text-center">
            <div className="max-w-md rounded-2xl border-2 border-[#b48a5a] bg-[#fffaf0] p-6 shadow-xl">
              <h2 className="font-display text-lg font-bold text-[#4a2e18]">
                ไม่สามารถเริ่มมุมมอง 3D (WebGL) ได้
              </h2>
              <p className="mt-2 text-sm text-[#6b4828]">{webglError}</p>
              <button
                type="button"
                onClick={() => setRetryNonce((n) => n + 1)}
                className="mt-4 rounded-xl bg-[#d97706] px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-[#b45309]"
              >
                ลองเชื่อมต่อ WebGL อีกครั้ง
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);
