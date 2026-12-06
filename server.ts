import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  AccessoryStyle,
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

// Basic connection-level abuse protection. This is not a substitute for account
// authentication or server-authoritative player inventories/economy.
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
const VALID_ANIMAL_KINDS = new Set(['chicken', 'cow', 'sheep', 'goat', 'duck', 'dog', 'cat']);

function safeCoordinate(value: unknown, fallback: number, max: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.min(max, parsed));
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
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, connectedPlayers: clients.size });
  });

  app.get('/api/global', (_req, res) => {
    res.json(store.getGlobalState());
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      const now = Date.now();
      if (raw.length > MAX_MESSAGE_BYTES) {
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
      if (windowState.count > MAX_MESSAGES_PER_SECOND) {
        ws.close(1008, 'Rate limit exceeded');
        return;
      }

      try {
        const msg = JSON.parse(raw.toString());
        if (msg?.type === 'chat_message') {
          if (now - windowState.lastChatAt < CHAT_COOLDOWN_MS) return;
          windowState.lastChatAt = now;
        }
        messageWindows.set(ws, windowState);
        handleWsMessage(ws, msg);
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

  function handleWsMessage(ws: WebSocket, msg: any) {
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'join_room') {
      const roomId = String(msg.roomId || 'sunvale-1').trim().slice(0, 32) || 'sunvale-1';
      const playerId = String(msg.playerId || `p_${Date.now()}`).trim().slice(0, 64);
      const playerName = String(msg.playerName || 'ชาวไร่').replace(/[<>\\u0000-\\u001f]/g, '').trim().slice(0, 24) || 'ชาวไร่';
      const roomOccupancy = [...clients.values()].filter((client) => client.roomId === roomId && client.ws !== ws).length;
      if (roomOccupancy >= MAX_PLAYERS_PER_ROOM) {
        ws.send(JSON.stringify({ type: 'join_error', messageTh: 'ห้องนี้มีผู้เล่นครบแล้ว กรุณาเลือกห้องอื่น' }));
        return;
      }
      const color = String(msg.color || '#d97706');
      const hatColor = String(msg.hatColor || '#f59e0b');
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
      if (!VALID_ANIMAL_ACTIONS.has(msg.action) || typeof msg.animalId !== 'string' || msg.animalId.length > 80) return;
      const res = store.applyAnimalAction(session.roomId, msg.animalId, msg.action);
      ws.send(
        JSON.stringify({
          type: 'animal_action_result',
          requestId: msg.requestId,
          ...res,
        })
      );
      if (res.ok && res.animal) {
        broadcastToRoom(session.roomId, {
          type: 'animal_updated',
          animal: res.animal,
        });
      }
      return;
    }

    if (msg.type === 'buy_animal') {
      if (typeof msg.kind !== 'string' || !VALID_ANIMAL_KINDS.has(msg.kind)) return;
      const animal = store.addAnimal(session.roomId, msg.kind as Parameters<WorldStore['addAnimal']>[1]);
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

    if (msg.type === 'chat_message') {
      const text = String(msg.text || '').trim().slice(0, 140);
      if (!text) return;
      const channel = msg.channel === 'guild' ? 'guild' : 'room';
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
      } else if (msg.guildId) {
        const list = guildChats.get(msg.guildId) || [];
        list.push(chatMsg);
        if (list.length > 50) list.shift();
        guildChats.set(msg.guildId, list);
        broadcastAll({ type: 'chat_message', message: chatMsg });
      }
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
