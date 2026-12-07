import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  AccessoryStyle,
  AnimalKind,
  AuraStyle,
  ChatMessage,
  EyewearStyle,
  HatStyle,
  OnlinePlayer,
  OutfitStyle,
} from './src/game/types';
import {
  VALID_ACCESSORY_STYLES,
  VALID_AURA_STYLES,
  VALID_EYEWEAR_STYLES,
  VALID_HAT_STYLES,
  VALID_OUTFIT_STYLES,
} from './src/game/fashionCatalog';
import { WorldStore } from './src/server/worldStore';
import { isSupabasePersistenceConfigured, loadPlayerSave, requireSupabaseUser, writePlayerSave, loadWorldSnapshot, persistWorldSnapshot, verifySupabaseIdentity, refreshSupabaseSession, getPlayerWalletBalance, applyPlayerWalletDelta } from './src/server/supabaseStore';

function readCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return undefined;
}

const PORT = Number(readCliArg('--port') || process.env.PORT || 3000);
const HOST = readCliArg('--host') || process.env.HOST || '0.0.0.0';
const store = new WorldStore();

interface ClientSession {
  ws: WebSocket;
  playerId: string;
  playerName: string;
  roomId: string;
  player: OnlinePlayer;
}

const clients = new Map<WebSocket, ClientSession>();
const roomChats = new Map<string, ChatMessage[]>();
const guildChats = new Map<string, ChatMessage[]>();
const serverChats: ChatMessage[] = [];
const mayorAnnouncementCooldowns = new Map<string, number>();

// Connection-level abuse controls. These reduce accidental flooding but do not
// replace verified identity or server-authoritative inventory/economy checks.
const messageWindows = new WeakMap<WebSocket, { startedAt: number; count: number; lastChatAt: number }>();
const MAX_MESSAGE_BYTES = 8 * 1024;
const MAX_MESSAGES_PER_SECOND = 30;
const CHAT_COOLDOWN_MS = 650;
const MAX_PLAYERS_PER_ROOM = 32;
const VALID_DIRECTIONS = new Set(['up', 'down', 'left', 'right']);
const VALID_ACTIONS = new Set([
  'till', 'water', 'water_wide', 'plant', 'harvest', 'fertilize',
  'place_gadget', 'clear', 'mine', 'forage', 'harvest_tree',
  'open_chest', 'expand_farm',
]);
const VALID_ANIMAL_ACTIONS = new Set(['pet', 'feed', 'collect']);
const VALID_ANIMAL_KINDS = new Set<AnimalKind>([
  'dog', 'cat', 'chicken', 'cow', 'sheep', 'pig', 'duck', 'rabbit', 'horse',
]);

function safeCoordinate(value: unknown, fallback: number, max: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.min(max, parsed));
}

function safeHexColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function getRoomPlayers(roomId: string): OnlinePlayer[] {
  const list: OnlinePlayer[] = [];
  for (const session of clients.values()) {
    if (session.roomId === roomId) {
      list.push(session.player);
    }
  }
  return list;
}

function broadcastToRoom(roomId: string, msg: unknown, excludeWs?: WebSocket) {
  const payload = JSON.stringify(msg);
  for (const session of clients.values()) {
    if (session.roomId === roomId && session.ws !== excludeWs && session.ws.readyState === WebSocket.OPEN) {
      session.ws.send(payload);
    }
  }
}

function broadcastAll(msg: unknown) {
  const payload = JSON.stringify(msg);
  for (const session of clients.values()) {
    if (session.ws.readyState === WebSocket.OPEN) {
      session.ws.send(payload);
    }
  }
}

async function startServer() {
  if (isSupabasePersistenceConfigured()) {
    try {
      const remoteSnapshot = await loadWorldSnapshot();
      if (remoteSnapshot) {
        store.hydrateFromPersistence(remoteSnapshot);
        console.log('Loaded shared farm world from Supabase.');
      } else {
        console.log('No shared world found in Supabase; preserving and seeding the existing local world.');
      }
      store.setPersistenceHandler((snapshot) => {
        void persistWorldSnapshot(snapshot).catch((error) => {
          console.error('Could not persist shared farm world:', error);
        });
      });
      // Write the merged snapshot once so local seed rooms are also available to every instance.
      await persistWorldSnapshot(store.getPersistenceSnapshot());
    } catch (error) {
      // Never overwrite a possibly healthy remote world when its initial read fails.
      console.error('Supabase world bootstrap failed; continuing with local fallback only:', error);
    }
  }

  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Same-origin, allow-listed proxy for CC0 Grab3D GLB assets.
  // Grab3D does not send browser CORS headers; server-side fetch keeps the
  // source private from arbitrary client URLs and validates every GLB response.
  const remoteAssetSources: Record<string, string> = {
    'farm-stand': 'https://grab3d.com/dl/farm-stand/farm-stand.glb',
    'market-stall': 'https://grab3d.com/dl/market-stall/market-stall.glb',
    'village-well': 'https://grab3d.com/dl/village-well/village-well.glb',
    'apple-tree': 'https://grab3d.com/dl/apple-tree/apple-tree.glb',
    'oak-tree': 'https://grab3d.com/dl/oak-tree/oak-tree.glb',
    'pine-tree': 'https://grab3d.com/dl/pine-tree/pine-tree.glb',
    'snowy-pine-tree': 'https://grab3d.com/dl/snowy-pine-tree/snowy-pine-tree.glb',
    'apple-crate': 'https://grab3d.com/dl/apple-crate/apple-crate.glb',
    'beehive': 'https://grab3d.com/dl/beehive/beehive.glb',
    'chicken-feeder': 'https://grab3d.com/dl/chicken-feeder/chicken-feeder.glb',
    'compost-bin': 'https://grab3d.com/dl/compost-bin/compost-bin.glb',
    'corn-crib': 'https://grab3d.com/dl/corn-crib/corn-crib.glb',
    'dry-stone-wall': 'https://grab3d.com/dl/stone-wall/stone-wall.glb',
    'duck-pond': 'https://grab3d.com/dl/duck-pond/duck-pond.glb',
    'egg-basket': 'https://grab3d.com/dl/egg-basket/egg-basket.glb',
    'farm-gate': 'https://grab3d.com/dl/farm-gate/farm-gate.glb',
    'feed-trough': 'https://grab3d.com/dl/feed-trough/feed-trough.glb',
    'grain-bin': 'https://grab3d.com/dl/grain-bin/grain-bin.glb',
    'hay-bale-stack': 'https://grab3d.com/dl/hay-bale-stack/hay-bale-stack.glb',
    'rabbit-hutch': 'https://grab3d.com/dl/rabbit-hutch/rabbit-hutch.glb',
    'round-hay-bale': 'https://grab3d.com/dl/hay-bale/hay-bale.glb',
    'vegetable-garden': 'https://grab3d.com/dl/vegetable-garden/vegetable-garden.glb',
    'water-trough': 'https://grab3d.com/dl/water-trough/water-trough.glb',
    'weathervane': 'https://grab3d.com/dl/weathervane/weathervane.glb',
    'windpump': 'https://grab3d.com/dl/windpump/windpump.glb',
    'wooden-fence': 'https://grab3d.com/dl/wooden-fence/wooden-fence.glb',
    'bird-bath': 'https://grab3d.com/dl/bird-bath/bird-bath.glb',
    'flower-planter': 'https://grab3d.com/dl/flower-planter/flower-planter.glb',
    'garden-arbor': 'https://grab3d.com/dl/garden-arbor/garden-arbor.glb',
    'garden-gnome': 'https://grab3d.com/dl/garden-gnome/garden-gnome.glb',
    'garden-lantern': 'https://grab3d.com/dl/garden-lantern/garden-lantern.glb',
    'garden-string-lights': 'https://grab3d.com/dl/string-lights/string-lights.glb',
    'garden-trellis': 'https://grab3d.com/dl/garden-trellis/garden-trellis.glb',
    'hedge-row': 'https://grab3d.com/dl/hedge-row/hedge-row.glb',
    'pergola': 'https://grab3d.com/dl/pergola/pergola.glb',
    'picket-fence': 'https://grab3d.com/dl/picket-fence/picket-fence.glb',
    'potting-bench': 'https://grab3d.com/dl/potting-bench/potting-bench.glb',
    'rain-barrel': 'https://grab3d.com/dl/rain-barrel/rain-barrel.glb',
    'fruit-basket': 'https://grab3d.com/dl/fruit-basket/fruit-basket.glb',
    'vegetable-crate': 'https://grab3d.com/dl/vegetable-crate/vegetable-crate.glb',
    'stilt-house': 'https://grab3d.com/dl/stilt-house/stilt-house.glb',
    'bamboo-stalks': 'https://grab3d.com/dl/bamboo-stalk/bamboo-stalk.glb',
    'japanese-bridge': 'https://grab3d.com/dl/japanese-bridge/japanese-bridge.glb',
    'stone-lantern': 'https://grab3d.com/dl/stone-lantern/stone-lantern.glb',
    'zen-garden': 'https://grab3d.com/dl/zen-garden/zen-garden.glb',
    'autumn-tree': 'https://grab3d.com/dl/autumn-tree/autumn-tree.glb',
    'birch-tree': 'https://grab3d.com/dl/birch-tree/birch-tree.glb',
    'willow-tree': 'https://grab3d.com/dl/willow-tree/willow-tree.glb',
    'cherry-blossom-tree': 'https://grab3d.com/dl/cherry-blossom-tree/cherry-blossom-tree.glb',
    'dead-tree': 'https://grab3d.com/dl/dead-tree/dead-tree.glb',
    'bush': 'https://grab3d.com/dl/bush/bush.glb',
    'hedge': 'https://grab3d.com/dl/hedge/hedge.glb',
    'fern': 'https://grab3d.com/dl/fern/fern.glb',
    'lavender-bush': 'https://grab3d.com/dl/lavender-bush/lavender-bush.glb',
    'rose': 'https://grab3d.com/dl/rose/rose.glb',
    'daisy-patch': 'https://grab3d.com/dl/daisy-patch/daisy-patch.glb',
    'tulip': 'https://grab3d.com/dl/tulip/tulip.glb',
    'boulder-rock-set': 'https://grab3d.com/dl/boulder-rock-set/boulder-rock-set.glb',
    'small-rock-set': 'https://grab3d.com/dl/small-rock-set/small-rock-set.glb',
    'tree-stump': 'https://grab3d.com/dl/tree-stump/tree-stump.glb',
    'fallen-log': 'https://grab3d.com/dl/fallen-log/fallen-log.glb',
    'toadstool-cluster': 'https://grab3d.com/dl/toadstool-cluster/toadstool-cluster.glb',
    'forest-mushroom': 'https://grab3d.com/dl/forest-mushroom/forest-mushroom.glb',
    'pond': 'https://grab3d.com/dl/pond/pond.glb',
    'cattail': 'https://grab3d.com/dl/cattail/cattail.glb',
    'mine-entrance-tunnel': 'https://grab3d.com/dl/mine-entrance-tunnel/mine-entrance-tunnel.glb',
    'loaded-mine-cart': 'https://grab3d.com/dl/mine-cart-loaded/mine-cart-loaded.glb',
    'mine-lantern-post': 'https://grab3d.com/dl/mine-lantern-post/mine-lantern-post.glb',
    'mine-rail-straight': 'https://grab3d.com/dl/mine-rail-straight/mine-rail-straight.glb',
    'mine-support-beams': 'https://grab3d.com/dl/mine-support-beams/mine-support-beams.glb',
    'crystal-ore-boulder': 'https://grab3d.com/dl/ore-rock-crystal/ore-rock-crystal.glb',
    'copper-ore-boulder': 'https://grab3d.com/dl/ore-rock-copper/ore-rock-copper.glb',
    'iron-ore-boulder': 'https://grab3d.com/dl/ore-rock-iron/ore-rock-iron.glb',
    'gold-ore-boulder': 'https://grab3d.com/dl/ore-rock-gold/ore-rock-gold.glb',
    'ore-crate': 'https://grab3d.com/dl/ore-crate-resource/ore-crate-resource.glb',
    'cozy-smelting-furnace': 'https://grab3d.com/dl/smelting-furnace/smelting-furnace.glb',
    'ore-crusher': 'https://grab3d.com/dl/ore-crusher-machine/ore-crusher-machine.glb',
    'ore-storage-silo': 'https://grab3d.com/dl/resource-storage-silo/resource-storage-silo.glb',
    'mining-camp-tent': 'https://grab3d.com/dl/mining-camp-tent/mining-camp-tent.glb',
    'foxglove': 'https://grab3d.com/dl/foxglove/foxglove.glb',
    'hydrangea-bush': 'https://grab3d.com/dl/hydrangea/hydrangea.glb',
    'wheat-stalks': 'https://grab3d.com/dl/wheat-stalk/wheat-stalk.glb',
    'common-reed': 'https://grab3d.com/dl/reed/reed.glb',
    // tevy CC0 vegetation models. Pinned v1 LOD1 files keep the live map light on mobile.
    'wild-grass-clump': 'https://tevy.dev/models/grass-clump/v1/lod1.glb',
    'meadow-grass-patch': 'https://tevy.dev/models/meadow-grass-patch/v1/lod1.glb',
    'wildflower-patch': 'https://tevy.dev/models/wildflower-patch/v1/lod1.glb',
    'clover-patch': 'https://tevy.dev/models/clover-patch/v1/lod1.glb',
    'bracken-fern': 'https://tevy.dev/models/bracken-fern/v1/lod1.glb',
    'male-fern': 'https://tevy.dev/models/male-fern/v1/lod1.glb',
    'bilberry-bush': 'https://tevy.dev/models/bilberry-bush/v1/lod1.glb',
  };
  // Same-origin, allow-listed CC0 PBR terrain textures. Only fixed raw image URLs are reachable.
  const remoteTerrainTextureSources: Record<string, string> = {
    'grass-color': 'https://raw.githubusercontent.com/adithya-s-k/RCForge/main/public/scenery/turf-color.jpg',
    'grass-normal': 'https://raw.githubusercontent.com/adithya-s-k/RCForge/main/public/scenery/turf-normal.jpg',
    'forest-color': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/mud_forest/1k/mud_forest_diff_1k.jpg',
    'forest-normal': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/mud_forest/1k/mud_forest_nor_gl_1k.jpg',
    'sand-color': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/park_sand/1k/park_sand_diff_1k.jpg',
    'sand-normal': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/park_sand/1k/park_sand_nor_gl_1k.jpg',
    'rock-color': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/rocky_terrain_02/1k/rocky_terrain_02_diff_1k.jpg',
    'rock-normal': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/rocky_terrain_02/1k/rocky_terrain_02_nor_gl_1k.jpg',
    'cave-color': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/rock_ground_02/1k/rock_ground_02_diff_1k.jpg',
    'cave-normal': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/rock_ground_02/1k/rock_ground_02_nor_gl_1k.jpg',
    'dirt-color': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/park_dirt/1k/park_dirt_diff_1k.jpg',
    'dirt-normal': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/park_dirt/1k/park_dirt_nor_gl_1k.jpg',
    'autumn-color': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/red_laterite_soil_stones/1k/red_laterite_soil_stones_diff_1k.jpg',
    'autumn-normal': 'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-ground-and-terrain-4/main/red_laterite_soil_stones/1k/red_laterite_soil_stones_nor_gl_1k.jpg',
  };
  const remoteTerrainTextureCache = new Map<string, Buffer>();
  const remoteTerrainTextureLoads = new Map<string, Promise<Buffer>>();

  app.get('/api/terrain-textures/:textureId.jpg', async (req, res) => {
    const textureId = req.params.textureId;
    const sourceUrl = remoteTerrainTextureSources[textureId];
    if (!sourceUrl) {
      res.status(404).json({ ok: false, message: 'ไม่พบพื้นผิวนี้' });
      return;
    }
    try {
      let bytes = remoteTerrainTextureCache.get(textureId);
      if (!bytes) {
        let load = remoteTerrainTextureLoads.get(textureId);
        if (!load) {
          load = fetch(sourceUrl, {
            signal: AbortSignal.timeout(30_000),
            headers: { Accept: 'image/jpeg, application/octet-stream;q=0.9' },
          }).then(async (response) => {
            if (!response.ok) throw new Error(`Terrain texture source returned ${response.status}`);
            const contentType = response.headers.get('content-type') || '';
            if (!contentType.includes('image/jpeg') && !contentType.includes('application/octet-stream')) {
              throw new Error('Terrain texture source did not return a JPEG image');
            }
            const data = Buffer.from(await response.arrayBuffer());
            if (data.length < 4 || data.length > 6 * 1024 * 1024 || data[0] !== 0xff || data[1] !== 0xd8) {
              throw new Error('Terrain texture failed JPEG validation or exceeded the size limit');
            }
            remoteTerrainTextureCache.set(textureId, data);
            return data;
          });
          remoteTerrainTextureLoads.set(textureId, load);
          load.catch(() => remoteTerrainTextureLoads.delete(textureId));
        }
        bytes = await load;
      }
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      res.send(bytes);
    } catch (error) {
      console.error(`[terrain-texture] ${textureId}:`, error);
      res.status(502).json({ ok: false, message: 'โหลดพื้นผิวภูมิประเทศไม่สำเร็จ' });
    }
  });

  const remoteAssetCache = new Map<string, Buffer>();
  const remoteAssetLoads = new Map<string, Promise<Buffer>>();

  app.get('/api/assets/:assetId.glb', async (req, res) => {
    const assetId = req.params.assetId;
    const sourceUrl = remoteAssetSources[assetId];
    if (!sourceUrl) {
      res.status(404).json({ ok: false, message: 'ไม่พบโมเดลนี้' });
      return;
    }
    try {
      let bytes = remoteAssetCache.get(assetId);
      if (!bytes) {
        let load = remoteAssetLoads.get(assetId);
        if (!load) {
          load = fetch(sourceUrl, {
            signal: AbortSignal.timeout(45_000),
            headers: { Accept: 'model/gltf-binary, application/octet-stream;q=0.9, */*;q=0.8' },
          }).then(async (upstream) => {
            if (!upstream.ok) throw new Error(`Grab3D returned HTTP ${upstream.status} for ${assetId}`);
            const contentType = upstream.headers.get('content-type') || '';
            if (!contentType.includes('model/gltf-binary') && !contentType.includes('application/octet-stream')) {
              throw new Error(`Unexpected GLB content type for ${assetId}: ${contentType || 'missing'}`);
            }
            const data = Buffer.from(await upstream.arrayBuffer());
            if (data.length > 12 * 1024 * 1024) {
              throw new Error(`GLB for ${assetId} exceeds the 12 MB runtime asset limit`);
            }
            if (data.length < 12 || data.subarray(0, 4).toString('ascii') !== 'glTF') {
              throw new Error(`Grab3D response for ${assetId} is not a valid GLB file`);
            }
            remoteAssetCache.set(assetId, data);
            return data;
          }).finally(() => remoteAssetLoads.delete(assetId));
          remoteAssetLoads.set(assetId, load);
        }
        bytes = await load;
      }
      res.setHeader('Content-Type', 'model/gltf-binary');
      res.setHeader('Content-Length', String(bytes.length));
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      res.status(200).send(bytes);
    } catch (error) {
      console.error(`Remote GLB proxy failed for ${assetId}:`, error);
      res.status(502).json({ ok: false, message: 'โหลดโมเดล 3D ไม่สำเร็จ' });
    }
  });

  // Version metadata and data-only live content updates. Never serve executable OTA code.
  const appUpdateManifest = {
    schemaVersion: 1,
    latestAppVersion: '1.0.0',
    minimumSupportedAppVersion: '1.0.0',
    apkDownloadUrl: null as string | null,
    releaseNotes: [] as string[],
  };

  app.get('/api/app-update/manifest', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(appUpdateManifest);
  });

  app.get('/api/game-content', async (_req, res) => {
    const contentPath = process.env.NODE_ENV === 'production'
      ? path.resolve(process.cwd(), 'dist/live-game-content.json')
      : path.resolve(process.cwd(), 'public/live-game-content.json');
    try {
      const content = await readFile(contentPath, 'utf8');
      const parsed = JSON.parse(content);
      res.setHeader('Cache-Control', 'no-store');
      res.json(parsed);
    } catch (error) {
      console.error('Could not read live game content:', error);
      res.status(503).json({ ok: false, message: 'Live game content is temporarily unavailable' });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, connectedPlayers: clients.size });
  });

  app.post('/api/auth/refresh', refreshSupabaseSession);

  app.post('/api/auth/guest', async (_req, res) => {
    if (!isSupabasePersistenceConfigured()) {
      res.status(503).json({ ok: false, code: 'SUPABASE_NOT_CONFIGURED', message: 'ระบบบัญชียังไม่พร้อม กรุณาตั้งค่า Supabase ก่อน' });
      return;
    }
    try {
      const base = process.env.SUPABASE_URL!.replace(/\/$/, '');
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
      // Supabase Auth anonymous sign-in creates a distinct user UUID for this guest.
      const upstream = await fetch(base + '/auth/v1/signup', {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { account_type: 'guest' } }),
        signal: AbortSignal.timeout(10_000),
      });
      const payload = await upstream.json() as Record<string, unknown>;
      if (!upstream.ok) {
        const message = typeof payload.msg === 'string' ? payload.msg : typeof payload.message === 'string' ? payload.message : 'เข้าเล่นแบบ Guest ไม่สำเร็จ';
        res.status(upstream.status >= 500 ? 502 : upstream.status).json({ ok: false, message });
        return;
      }
      if (!payload.access_token || !payload.refresh_token) {
        res.status(502).json({ ok: false, message: 'Supabase ไม่ได้ส่งเซสชัน Guest กลับมา ตรวจสอบการเปิด Anonymous Sign-Ins ใน Supabase Auth' });
        return;
      }
      res.status(200).json({ ...payload, account_type: 'guest' });
    } catch (error) {
      console.error('Supabase guest sign-in failed:', error);
      res.status(502).json({ ok: false, message: 'เชื่อมต่อระบบ Guest ไม่สำเร็จ' });
    }
  });

  app.post('/api/auth/:mode', async (req, res) => {
    if (!isSupabasePersistenceConfigured()) { res.status(503).json({ ok: false, message: 'ระบบบัญชียังไม่พร้อม' }); return; }
    const mode = req.params.mode;
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 254) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!['login', 'signup'].includes(mode) || !email || password.length < 8 || password.length > 128) { res.status(400).json({ ok: false, message: 'ข้อมูลบัญชีไม่ถูกต้อง' }); return; }
    try {
      const base = process.env.SUPABASE_URL!.endsWith('/') ? process.env.SUPABASE_URL!.slice(0, -1) : process.env.SUPABASE_URL!;
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
      const endpoint = mode === 'login' ? '/auth/v1/token?grant_type=password' : '/auth/v1/signup';
      const upstream = await fetch(base + endpoint, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(10_000) });
      const payload = await upstream.json() as Record<string, unknown>;
      if (!upstream.ok) { res.status(upstream.status >= 500 ? 502 : upstream.status).json({ ok: false, message: typeof payload.msg === 'string' ? payload.msg : typeof payload.message === 'string' ? payload.message : 'สมัครหรือเข้าสู่ระบบไม่สำเร็จ' }); return; }
      res.status(200).json(payload);
    } catch (error) { console.error('Supabase auth request failed:', error); res.status(502).json({ ok: false, message: 'ติดต่อระบบบัญชีไม่สำเร็จ' }); }
  });

  app.get('/api/persistence/status', (_req, res) => {
    res.json({ ok: true, provider: 'supabase', configured: isSupabasePersistenceConfigured() });
  });

  app.get('/api/player/save', requireSupabaseUser, loadPlayerSave);
  app.put('/api/player/save', requireSupabaseUser, writePlayerSave);

  app.get('/api/global', (_req, res) => {
    res.json(store.getGlobalState());
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let authenticatedUserId: string | null = null;
    let authenticatedIsMayor = false;
    let authenticationPending = false;

    ws.on('message', (raw) => {
      const now = Date.now();
      const payload = Buffer.isBuffer(raw)
        ? raw
        : Array.isArray(raw)
          ? Buffer.concat(raw)
          : Buffer.from(raw as ArrayBuffer);
      if (payload.byteLength > MAX_MESSAGE_BYTES) {
        ws.close(1009, 'Message too large');
        return;
      }

      const windowState = messageWindows.get(ws) || {
        startedAt: now,
        count: 0,
        lastChatAt: 0,
      };
      if (now - windowState.startedAt >= 1000) {
        windowState.startedAt = now;
        windowState.count = 0;
      }
      windowState.count += 1;
      messageWindows.set(ws, windowState);
      if (windowState.count > MAX_MESSAGES_PER_SECOND) {
        ws.close(1008, 'Rate limit exceeded');
        return;
      }

      try {
        const msg = JSON.parse(payload.toString('utf8'));
        if (msg?.type === 'chat_message') {
          if (now - windowState.lastChatAt < CHAT_COOLDOWN_MS) return;
          windowState.lastChatAt = now;
        }
        if (!authenticatedUserId) {
          if (msg.type !== 'authenticate' || authenticationPending) {
            ws.send(JSON.stringify({ type: 'auth_error', messageTh: 'กรุณาเข้าสู่ระบบก่อนเชื่อมต่อออนไลน์' }));
            ws.close(1008, 'Authentication required');
            return;
          }
          authenticationPending = true;
          void verifySupabaseIdentity(String(msg.accessToken || '')).then(async (identity) => {
            if (!identity) {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'auth_error', messageTh: 'เซสชันไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' }));
                ws.close(1008, 'Invalid session');
              }
              return;
            }
            let walletBalance: number;
            try {
              walletBalance = await getPlayerWalletBalance(identity.id);
            } catch (error) {
              console.error('Could not initialize authoritative player wallet:', error);
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'auth_error', messageTh: 'ระบบกระเป๋าเงินยังไม่พร้อม กรุณาลองใหม่ภายหลัง' }));
                ws.close(1011, 'Wallet unavailable');
              }
              return;
            }
            authenticatedUserId = identity.id;
            authenticatedIsMayor = identity.isMayor;
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'auth_success', playerId: identity.id, isMayor: identity.isMayor }));
              ws.send(JSON.stringify({ type: 'wallet_update', balance: walletBalance }));
            }
          }).catch(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'auth_error', messageTh: 'ตรวจสอบบัญชีไม่สำเร็จ' }));
              ws.close(1011, 'Authentication unavailable');
            }
          });
          return;
        }
        void handleWsMessage(ws, msg, authenticatedUserId, authenticatedIsMayor).catch((error) => console.error('WebSocket action failed:', error));
      } catch (err) {
        console.warn('Invalid WS message:', err);
      }
    });

    ws.on('close', () => {
      const session = clients.get(ws);
      if (session) {
        clients.delete(ws);
        broadcastToRoom(session.roomId, {
          type: 'player_left',
          playerId: session.playerId,
        });
      }
    });
  });

  async function publishWalletBalance(playerId: string, balance: number) {
    const playerSession = [...clients.values()].find((client) => client.playerId === playerId);
    if (playerSession?.ws.readyState === WebSocket.OPEN) {
      playerSession.ws.send(JSON.stringify({ type: 'wallet_update', balance }));
    }
  }

  async function payEmploymentPayouts(payouts: Array<{ job: import('./src/game/types').FarmEmploymentJob; playerId: string; wage: number }>) {
    for (const payout of payouts) {
      try {
        const result = await applyPlayerWalletDelta(
          payout.playerId,
          payout.wage,
          'employment_payout',
          `employment-payout:${payout.job.id}:${payout.playerId}`,
        );
        await publishWalletBalance(payout.playerId, result.balance);
        const workerSession = [...clients.values()].find((client) => client.playerId === payout.playerId);
        workerSession?.ws.send(JSON.stringify({ type: 'employment_payout', jobId: payout.job.id, title: payout.job.title }));
        if (payout.job.status === 'completed') {
          const refund = Math.max(0, payout.job.maxWorkers - payout.job.acceptedWorkers.length) * payout.job.wage;
          if (refund > 0) {
            const refundResult = await applyPlayerWalletDelta(
              payout.job.employerId,
              refund,
              'employment_unused_refund',
              `employment-unused-refund:${payout.job.id}`,
            );
            await publishWalletBalance(payout.job.employerId, refundResult.balance);
          }
        }
      } catch (error) {
        console.error('Employment payout failed; rolling back completion:', error);
        store.rollbackEmploymentPayout(payout.job.id, payout.playerId);
        const workerSession = [...clients.values()].find((client) => client.playerId === payout.playerId);
        workerSession?.ws.send(JSON.stringify({ type: 'employment_result', ok: false, messageTh: 'จ่ายค่าจ้างไม่สำเร็จ ระบบจะลองใหม่เมื่อทำงานครบอีกครั้ง' }));
      }
    }
    broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
  }

  async function handleWsMessage(ws: WebSocket, msg: any, authenticatedUserId: string, authenticatedIsMayor: boolean) {
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'join_room') {
      const roomId = String(msg.roomId || 'sunvale-1').trim().slice(0, 32) || 'sunvale-1';
      // Identity is derived from the verified Supabase session, never from client-supplied playerId.
      const playerId = authenticatedUserId;
      const requestedName = String(msg.playerName || 'ชาวไร่').replace(/[<>\\u0000-\\u001f]/g, '').trim().slice(0, 24) || 'ชาวไร่';
      const playerName = authenticatedIsMayor ? 'ธัญ' : requestedName;
      const roomOccupancy = [...clients.values()].filter((client) => client.roomId === roomId && client.ws !== ws).length;
      if (roomOccupancy >= MAX_PLAYERS_PER_ROOM) {
        ws.send(JSON.stringify({ type: 'join_error', messageTh: 'ห้องนี้มีผู้เล่นครบแล้ว กรุณาเลือกห้องอื่น' }));
        return;
      }
      const color = safeHexColor(msg.color, '#d97706');
      const hatColor = safeHexColor(msg.hatColor, '#f59e0b');
      const hatStyle: HatStyle = VALID_HAT_STYLES.has(msg.hatStyle) ? msg.hatStyle : 'straw';
      const outfitStyle: OutfitStyle = VALID_OUTFIT_STYLES.has(msg.outfitStyle) ? msg.outfitStyle : 'overalls';
      const accessory: AccessoryStyle = VALID_ACCESSORY_STYLES.has(msg.accessory) ? msg.accessory : 'none';
      const eyewear: EyewearStyle = VALID_EYEWEAR_STYLES.has(msg.eyewear) ? msg.eyewear : 'none';
      const aura: AuraStyle = VALID_AURA_STYLES.has(msg.aura) ? msg.aura : 'none';
      const characterId = msg.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male';

      const player: OnlinePlayer = {
        id: playerId,
        name: playerName,
        roomId,
        x: safeCoordinate(msg.x, 8, 27),
        y: safeCoordinate(msg.y, 8, 17),
        dir: 'down',
        color,
        hatColor,
        hatStyle,
        outfitStyle,
        accessory,
        eyewear,
        aura,
        characterId,
        isMayor: authenticatedIsMayor,
        title: authenticatedIsMayor ? 'ผู้ใหญ่บ้าน' : undefined,
      };

      const prev = clients.get(ws);
      if (prev && prev.roomId !== roomId) {
        broadcastToRoom(prev.roomId, { type: 'player_left', playerId: prev.playerId }, ws);
      }

      clients.set(ws, { ws, playerId, playerName, roomId, player });
      const room = store.getOrCreateRoom(roomId);
      const chatHistory = roomChats.get(roomId) || [];

      ws.send(
        JSON.stringify({
          type: 'init_state',
          room,
          players: getRoomPlayers(roomId),
          global: store.getGlobalState(),
          chatHistory,
          serverChatHistory: serverChats.slice(-50),
        })
      );

      broadcastToRoom(roomId, { type: 'player_joined', player }, ws);
      return;
    }

    const session = clients.get(ws);
    if (!session) return;

    if (msg.type === 'player_move') {
      session.player.x = safeCoordinate(msg.x, session.player.x, 27);
      session.player.y = safeCoordinate(msg.y, session.player.y, 17);
      if (typeof msg.dir === 'string' && VALID_DIRECTIONS.has(msg.dir)) {
        session.player.dir = msg.dir as OnlinePlayer['dir'];
      }
      if (typeof msg.color === 'string') session.player.color = msg.color;
      if (VALID_HAT_STYLES.has(msg.hatStyle)) {
        session.player.hatStyle = msg.hatStyle;
      }
      if (VALID_OUTFIT_STYLES.has(msg.outfitStyle)) {
        session.player.outfitStyle = msg.outfitStyle;
      }
      if (VALID_ACCESSORY_STYLES.has(msg.accessory)) {
        session.player.accessory = msg.accessory;
      }
      if (VALID_EYEWEAR_STYLES.has(msg.eyewear)) {
        session.player.eyewear = msg.eyewear;
      }
      if (VALID_AURA_STYLES.has(msg.aura)) {
        session.player.aura = msg.aura;
      }
      if (msg.characterId === 'farmer_female' || msg.characterId === 'farmer_male') {
        session.player.characterId = msg.characterId;
      }
      if (msg.lastAction) {
        session.player.lastAction = String(msg.lastAction);
        session.player.lastActionAt = Date.now();
      }
      broadcastToRoom(
        session.roomId,
        { type: 'player_moved', player: session.player },
        ws
      );
      return;
    }

    if (msg.type === 'farm_action') {
      if (typeof msg.action !== 'string' || !VALID_ACTIONS.has(msg.action)) return;
      const tx = Number(msg.tx);
      const ty = Number(msg.ty);
      if (!Number.isInteger(tx) || !Number.isInteger(ty) || tx < 0 || tx >= 28 || ty < 0 || ty >= 18) return;
      const itemId = typeof msg.itemId === 'string' ? msg.itemId.slice(0, 64) : undefined;
      const res = store.applyTileAction(session.roomId, {
        action: msg.action as Parameters<WorldStore['applyTileAction']>[1]['action'],
        tx,
        ty,
        itemId,
      });

      ws.send(
        JSON.stringify({
          type: 'action_result',
          requestId: msg.requestId,
          ...res,
        })
      );

      if (res.ok) {
        const task = msg.action === 'water' || msg.action === 'water_wide' ? 'water'
          : msg.action === 'harvest' ? 'harvest' : null;
        if (task) {
          const payouts = store.recordEmploymentAction(session.playerId, session.roomId, task);
          if (payouts.length) await payEmploymentPayouts(payouts);
        }
      }

      if (res.ok && res.changedTiles.length > 0) {
        broadcastToRoom(session.roomId, {
          type: 'tiles_updated',
          tiles: res.changedTiles,
          actorName: session.playerName,
        });
      }
      return;
    }

    if (msg.type === 'animal_action') {
      if (typeof msg.action !== 'string' || !VALID_ANIMAL_ACTIONS.has(msg.action) || typeof msg.animalId !== 'string' || msg.animalId.length > 80) return;
      const res = store.applyAnimalAction(session.roomId, msg.animalId, msg.action as 'pet' | 'feed' | 'collect');
      ws.send(
        JSON.stringify({
          type: 'animal_action_result',
          requestId: msg.requestId,
          ...res,
        })
      );

      if (res.ok) {
        const payouts = store.recordEmploymentAction(session.playerId, session.roomId, 'animal_care');
        if (payouts.length) await payEmploymentPayouts(payouts);
      }
      if (res.ok && res.animal) {
        broadcastToRoom(session.roomId, {
          type: 'animal_updated',
          animal: res.animal,
        });
      }
      return;
    }

    if (msg.type === 'buy_animal') {
      if (typeof msg.kind !== 'string' || !VALID_ANIMAL_KINDS.has(msg.kind as AnimalKind)) return;
      const animal = store.addAnimal(session.roomId, msg.kind as AnimalKind);
      broadcastToRoom(session.roomId, {
        type: 'animal_added',
        animal,
        ownerName: session.playerName,
      });
      return;
    }

    if (msg.type === 'sell_animal') {
      const removed = store.removeAnimal(session.roomId, String(msg.animalId));
      if (removed) {
        broadcastToRoom(session.roomId, {
          type: 'animal_removed',
          animalId: removed.id,
          animalName: removed.nameTh,
        });
      }
      return;
    }

    if (msg.type === 'advance_day') {
      const res = store.advanceDay(session.roomId);
      broadcastToRoom(session.roomId, {
        type: 'day_advanced',
        room: res.room,
        summary: res.summary,
        triggeredBy: session.playerName,
      });
      return;
    }

    if (msg.type === 'festival_join') {
      const room = store.joinFestival(session.roomId, session.playerName);
      broadcastToRoom(session.roomId, {
        type: 'festival_updated',
        festivalAttendees: room.festivalAttendees,
        joinedPlayer: session.playerName,
      });
      return;
    }

    if (msg.type === 'mayor_announcement') {
      if (!authenticatedIsMayor || !session.player.isMayor || session.player.id !== authenticatedUserId) {
        ws.send(JSON.stringify({ type: 'mayor_announcement_result', ok: false, messageTh: 'เฉพาะผู้ใหญ่บ้านที่ยืนยันตัวตนแล้วเท่านั้นที่ประกาศได้' }));
        return;
      }
      const now = Date.now();
      const previous = mayorAnnouncementCooldowns.get(session.playerId) || 0;
      if (now - previous < 30_000) {
        ws.send(JSON.stringify({ type: 'mayor_announcement_result', ok: false, messageTh: 'กรุณารอ 30 วินาทีก่อนประกาศอีกครั้ง' }));
        return;
      }
      const announcementText = String(msg.text || '').replace(/[<>\\u0000-\\u001f]/g, '').trim().slice(0, 220);
      if (announcementText.length < 3) {
        ws.send(JSON.stringify({ type: 'mayor_announcement_result', ok: false, messageTh: 'ประกาศต้องมีอย่างน้อย 3 ตัวอักษร' }));
        return;
      }
      mayorAnnouncementCooldowns.set(session.playerId, now);
      const announcement = store.createServerAnnouncement(session.playerId, 'ธัญ · ผู้ใหญ่บ้าน', announcementText);
      broadcastAll({ type: 'server_announcement', announcement });
      broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      ws.send(JSON.stringify({ type: 'mayor_announcement_result', ok: true, messageTh: 'ประกาศถึงผู้เล่นทุกคนบนเซิร์ฟเวอร์แล้ว' }));
      return;
    }

    if (msg.type === 'chat_message') {
      const text = String(msg.text || '').trim().slice(0, msg.channel === 'server' ? 180 : 140);
      if (!text) return;
      const channel = msg.channel === 'guild' ? 'guild' : msg.channel === 'server' ? 'server' : 'room';
      const chatMsg: ChatMessage = {
        id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: session.playerId,
        senderName: session.playerName,
        channel,
        guildId: msg.guildId,
        text,
        timestamp: Date.now(),
      };

      if (channel === 'room') {
        session.player.chatBubble = text;
        session.player.chatExpiresAt = Date.now() + 4500;
        const list = roomChats.get(session.roomId) || [];
        list.push(chatMsg);
        if (list.length > 50) list.shift();
        roomChats.set(session.roomId, list);
        broadcastToRoom(session.roomId, { type: 'chat_message', message: chatMsg });
      } else if (channel === 'server') {
        serverChats.push(chatMsg);
        if (serverChats.length > 50) serverChats.shift();
        broadcastAll({ type: 'chat_message', message: chatMsg });
      } else if (msg.guildId) {
        const list = guildChats.get(msg.guildId) || [];
        list.push(chatMsg);
        if (list.length > 50) list.shift();
        guildChats.set(msg.guildId, list);
        broadcastAll({ type: 'chat_message', message: chatMsg });
      }
      return;
    }

    if (msg.type === 'employment_create') {
      const title = String(msg.title || '').trim().slice(0, 48);
      const task = ['any', 'water', 'harvest', 'animal_care'].includes(msg.task) ? msg.task : 'any';
      const targetActions = Math.max(1, Math.min(100, Math.floor(Number(msg.targetActions) || 1)));
      const wage = Math.max(1, Math.min(100000, Math.floor(Number(msg.wage) || 0)));
      const maxWorkers = Math.max(1, Math.min(5, Math.floor(Number(msg.maxWorkers) || 1)));
      const requestId = typeof msg.requestId === 'string' ? msg.requestId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : '';
      if (!title || !wage || requestId.length < 8) {
        ws.send(JSON.stringify({ type: 'employment_result', ok: false, messageTh: 'ข้อมูลประกาศหรือรหัสคำขอไม่ถูกต้อง' }));
        return;
      }
      const reserveReference = `employment-reserve:${requestId}`;
      let reservation: { balance: number; replayed: boolean };
      try {
        reservation = await applyPlayerWalletDelta(
          session.playerId,
          -(wage * maxWorkers),
          'employment_reserve',
          reserveReference,
        );
      } catch (error) {
        const message = String(error);
        ws.send(JSON.stringify({
          type: 'employment_result',
          ok: false,
          messageTh: message.includes('insufficient_funds') ? 'เงินในกระเป๋าไม่พอสำหรับสำรองค่าจ้าง' : 'ระบบสำรองค่าจ้างขัดข้อง กรุณาลองใหม่',
        }));
        return;
      }
      if (reservation.replayed) {
        ws.send(JSON.stringify({ type: 'employment_result', ok: false, messageTh: 'คำขอนี้ถูกดำเนินการแล้ว กรุณาตรวจสอบรายการงาน' }));
        ws.send(JSON.stringify({ type: 'wallet_update', balance: reservation.balance }));
        return;
      }
      let job;
      try {
        job = store.createEmploymentJob({ roomId: session.roomId, employerId: session.playerId, employerName: session.playerName, title, task, targetActions, wage, maxWorkers });
      } catch (error) {
        const rollback = await applyPlayerWalletDelta(session.playerId, wage * maxWorkers, 'employment_reserve_rollback', `employment-reserve-rollback:${requestId}`);
        await publishWalletBalance(session.playerId, rollback.balance);
        throw error;
      }
      await publishWalletBalance(session.playerId, reservation.balance);
      broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      ws.send(JSON.stringify({ type: 'employment_result', ok: true, messageTh: 'ลงประกาศแล้วและสำรองค่าจ้างในกระเป๋าเซิร์ฟเวอร์เรียบร้อย' }));
      return;
    }

    if (msg.type === 'employment_apply') {
      const result = store.applyForEmployment(String(msg.jobId || ''), session.playerId, session.playerName);
      ws.send(JSON.stringify({ type: 'employment_result', ...result, messageTh: result.messageTh || 'ส่งใบสมัครแล้ว' }));
      broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      return;
    }

    if (msg.type === 'employment_cancel') {
      const result = store.cancelEmploymentJob(String(msg.jobId || ''), session.playerId);
      if (result.ok && result.refund > 0) {
        try {
          const wallet = await applyPlayerWalletDelta(session.playerId, result.refund, 'employment_cancel_refund', `employment-cancel-refund:${String(msg.jobId)}`);
          await publishWalletBalance(session.playerId, wallet.balance);
        } catch (error) {
          console.error('Employment cancellation refund failed:', error);
          store.rollbackEmploymentCancellation(String(msg.jobId || ''));
          broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
          ws.send(JSON.stringify({ type: 'employment_result', ok: false, messageTh: 'คืนเงินไม่สำเร็จ ระบบเปิดประกาศกลับเพื่อให้ลองยกเลิกใหม่ได้' }));
          return;
        }
      }
      ws.send(JSON.stringify({ type: 'employment_result', ok: result.ok, messageTh: result.messageTh || 'ยกเลิกประกาศและคืนเงินสำรองแล้ว' }));
      broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      return;
    }

    if (msg.type === 'employment_decide') {
      const result = store.decideEmploymentApplicant(String(msg.jobId || ''), session.playerId, String(msg.applicantId || ''), msg.accept === true);
      if (result.ok && msg.accept === true && result.job) {
        const hiredSession = [...clients.values()].find((c) => c.playerId === String(msg.applicantId));
        hiredSession?.ws.send(JSON.stringify({ type: 'employment_hired', roomId: result.job.roomId, jobTitle: result.job.title }));
      }
      ws.send(JSON.stringify({ type: 'employment_result', ...result, messageTh: result.messageTh || (msg.accept ? 'รับเข้าทำงานแล้ว' : 'ปฏิเสธใบสมัครแล้ว') }));
      broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      return;
    }

    if (msg.type === 'guild_create') {
      const guild = store.createGuild(msg.name, msg.emblem || 'sun', session.playerName);
      ws.send(JSON.stringify({ type: 'guild_joined', guildId: guild.id }));
      broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      return;
    }

    if (msg.type === 'guild_join') {
      const guild = store.joinGuild(String(msg.guildId), session.playerName);
      if (guild) {
        ws.send(JSON.stringify({ type: 'guild_joined', guildId: guild.id }));
        broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      }
      return;
    }

    if (msg.type === 'guild_contribute') {
      const guild = store.contributeGuild(
        String(msg.guildId),
        Number(msg.goldAmount || 0),
        Number(msg.cropCount || 0)
      );
      if (guild) {
        broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      }
      return;
    }

    if (msg.type === 'market_list') {
      store.createMarketListing({
        sellerId: session.playerId,
        sellerName: session.playerName,
        itemId: String(msg.itemId),
        quantity: Math.max(1, Number(msg.quantity || 1)),
        priceGold: Math.max(0, Number(msg.priceGold || 0)),
        barterItemId: msg.barterItemId || undefined,
        barterQty: msg.barterQty ? Math.max(1, Number(msg.barterQty)) : undefined,
      });
      broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      return;
    }

    if (msg.type === 'market_buy') {
      const removed = store.removeMarketListing(String(msg.listingId));
      ws.send(
        JSON.stringify({
          type: 'market_buy_result',
          requestId: msg.requestId,
          ok: Boolean(removed),
          listing: removed,
        })
      );
      if (removed) {
        broadcastAll({ type: 'global_updated', global: store.getGlobalState() });
      }
      return;
    }
  }

  let viteInstance: { middlewares: express.RequestHandler; close: () => Promise<void> } | null = null;

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vitePromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: disableHmr ? false : { server, path: '/vite-hmr' },
          ws: disableHmr ? false : undefined,
        },
        appType: 'spa',
      });
      viteInstance = vite;
      return vite;
    })();

    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
      process.exit(1);
    });

    app.use((req, res, next) => {
      if (viteInstance) {
        viteInstance.middlewares(req, res, next);
        return;
      }
      vitePromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.on('error', (err) => {
    console.error('HTTP server error:', err);
    process.exit(1);
  });

  server.listen(PORT, HOST, () => {
    console.log(`Sunvale Harvest server listening on http://${HOST}:${PORT}`);
  });

  const shutdown = async () => {
    wss.close();
    if (viteInstance) {
      await viteInstance.close().catch(() => {});
    }
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Sunvale Harvest server:', err);
  process.exit(1);
});
