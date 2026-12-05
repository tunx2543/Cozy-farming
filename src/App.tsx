import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  BedDouble,
  Calendar,
  Check,
  CloudRain,
  CloudSnow,
  Footprints,
  Heart,
  Map as MapIcon,
  MessageSquare,
  Pause,
  Settings,
  Shield,
  Sprout,
  Store,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AnimalsModal } from './components/AnimalsModal';
import { BagStorageModal } from './components/BagStorageModal';
import { Farm3DCanvas } from './components/Farm3DCanvas';
import { FarmGuideDecorModal } from './components/FarmGuideDecorModal';
import { FarmerAvatar } from './components/FarmerAvatar';
import { FestivalCalendarModal } from './components/FestivalCalendarModal';
import { GuildMarketModal } from './components/GuildMarketModal';
import { ItemIcon } from './components/ItemIcon';
import { RomanceQuestModal } from './components/RomanceQuestModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import {
  ANIMAL_PRICES,
  CROPS,
  ITEMS,
  SEASON_INFO,
  SIDE_QUESTS,
  VILLAGERS,
  WEATHER_CATALOG,
} from './game/catalog';
import {
  calculateSellPrice,
  canProposeMarriage,
  canUpgradeShop,
  getFestivalForDay,
  getGiftAffectionGain,
  getGuildBuffs,
} from './game/rules';
import { soundFx } from './game/soundFx';
import type {
  AnimalEntity,
  AnimalKind,
  ChatMessage,
  FarmTile,
  GameScreenState,
  GlobalMultiplayerState,
  HatStyle,
  MarketListing,
  OnlinePlayer,
  PlayerProgress,
  RoomState,
  Season,
} from './game/types';

type ActiveModal =
  | null
  | { type: 'romance'; villagerId?: string; tab?: 'villagers' | 'quests' }
  | { type: 'shop' }
  | { type: 'guild_market'; tab?: 'guild' | 'market' }
  | { type: 'festival' }
  | { type: 'animals' }
  | { type: 'bag'; tab?: 'bag' | 'storage' | 'outfit' }
  | { type: 'planting'; tab?: 'planting' | 'decor' }
  | { type: 'map' }
  | { type: 'settings' };

const STORAGE_KEY = 'sunvale_harvest_player_v1';
const AVATAR_COLORS = ['#e05646', '#3b82f6', '#10b981', '#d97706', '#8b5cf6'];

function createDefaultPlayer(name = 'ต้นกล้า'): PlayerProgress {
  const id = `p_${Math.random().toString(36).slice(2, 10)}`;
  return {
    playerId: id,
    playerName: name,
    avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    gold: 350,
    stamina: 100,
    maxStamina: 100,
    shopLevel: 1,
    wateringCanLevel: 1,
    totalShippedValue: 0,
    guildId: 'guild_sunvale',
    marriedTo: null,
    hearts: { mina: 1, lila: 0.5, hana: 0.5, somchai: 1 },
    talkedToday: {},
    giftedToday: {},
    acceptedQuests: ['q_mina_turnip'],
    completedQuests: [],
    festivalAttendedKeys: [],
    inventory: [
      { itemId: 'hoe', quantity: 1 },
      { itemId: 'watering_can', quantity: 1 },
      { itemId: 'hand', quantity: 1 },
      { itemId: 'seed_turnip', quantity: 5 },
      { itemId: 'seed_strawberry', quantity: 2 },
      { itemId: 'energy_bento', quantity: 1 },
      { itemId: 'flower_bouquet', quantity: 1 },
    ],
    storage: [
      { itemId: 'fence', quantity: 4 },
      { itemId: 'flower_bed', quantity: 2 },
    ],
    hatStyle: 'straw',
    hotbarSelection: 0,
  };
}

function loadPlayerProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProgress;
      if (parsed && parsed.playerId && Array.isArray(parsed.inventory)) {
        return {
          ...parsed,
          storage: Array.isArray(parsed.storage) ? parsed.storage : [],
          hatStyle: parsed.hatStyle || 'straw',
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return createDefaultPlayer();
}

export default function App() {
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screenState, setScreenState] = useState<GameScreenState>(
    initialAutostart ? 'playing' : 'title'
  );
  const [player, setPlayer] = useState<PlayerProgress>(loadPlayerProgress);
  const [roomId, setRoomId] = useState<string>('sunvale-1');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>([]);
  const [globalState, setGlobalState] = useState<GlobalMultiplayerState>({
    guilds: [],
    market: [],
  });
  const [roomChats, setRoomChats] = useState<ChatMessage[]>([]);
  const [guildChats, setGuildChats] = useState<ChatMessage[]>([]);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [cameraZoom, setCameraZoom] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState(0.28);
  const [playerTilePos, setPlayerTilePos] = useState({ x: 7, y: 8 });

  const wsRef = useRef<WebSocket | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerRef = useRef(player);
  playerRef.current = player;
  const roomRef = useRef(room);
  roomRef.current = room;
  const globalRef = useRef(globalState);
  globalRef.current = globalState;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3400);
  }, []);

  // Sync body state attribute
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Persist player progress
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    } catch {
      // ignore
    }
  }, [player]);

  // Gentle in-game clock progression while playing
  useEffect(() => {
    if (screenState !== 'playing') return;
    const id = setInterval(() => {
      setTimeOfDay((t) => (t >= 0.88 ? 0.88 : t + 0.004));
    }, 1000);
    return () => clearInterval(id);
  }, [screenState]);

  const addInventoryItem = useCallback((itemId: string, qty: number) => {
    setPlayer((prev) => {
      const idx = prev.inventory.findIndex((s) => s.itemId === itemId);
      const nextInv = [...prev.inventory];
      if (idx >= 0) {
        nextInv[idx] = { ...nextInv[idx], quantity: nextInv[idx].quantity + qty };
      } else {
        nextInv.push({ itemId, quantity: qty });
      }
      return { ...prev, inventory: nextInv };
    });
  }, []);

  const consumeInventoryItem = useCallback((itemId: string, qty: number) => {
    setPlayer((prev) => {
      const nextInv = prev.inventory
        .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - qty } : s))
        .filter((s) => s.quantity > 0 || ITEMS[s.itemId]?.category === 'tool');
      return { ...prev, inventory: nextInv };
    });
  }, []);

  const activeGuild = useMemo(
    () => globalState.guilds.find((g) => g.id === player.guildId) || null,
    [globalState.guilds, player.guildId]
  );

  // WebSocket Multiplayer Connection
  useEffect(() => {
    if (screenState === 'title') return;
    let closedByCleanup = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'join_room',
            roomId,
            playerId: playerRef.current.playerId,
            playerName: playerRef.current.playerName || 'ต้นกล้า',
            color: playerRef.current.avatarColor,
            hatColor: '#f59e0b',
            hatStyle: playerRef.current.hatStyle || 'straw',
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'init_state') {
            setRoom(msg.room);
            setOnlinePlayers(msg.players || []);
            if (msg.global) setGlobalState(msg.global);
            if (msg.chatHistory) setRoomChats(msg.chatHistory);
          } else if (msg.type === 'player_joined') {
            setOnlinePlayers((prev) => {
              if (prev.some((p) => p.id === msg.player.id)) return prev;
              return [...prev, msg.player];
            });
            if (msg.player.id !== playerRef.current.playerId) {
              showToast(`${msg.player.name} เข้ามาช่วยดูแลฟาร์มแล้ว!`);
            }
          } else if (msg.type === 'player_left') {
            setOnlinePlayers((prev) => prev.filter((p) => p.id !== msg.playerId));
          } else if (msg.type === 'player_moved') {
            setOnlinePlayers((prev) => {
              const exists = prev.some((p) => p.id === msg.player.id);
              if (!exists) return [...prev, msg.player];
              return prev.map((p) => (p.id === msg.player.id ? { ...p, ...msg.player } : p));
            });
          } else if (msg.type === 'tiles_updated') {
            setRoom((prev) => {
              if (!prev) return prev;
              const map = new Map<string, FarmTile>(
                (msg.tiles as FarmTile[]).map((t) => [`${t.x},${t.y}`, t])
              );
              return {
                ...prev,
                tiles: prev.tiles.map((t) => map.get(`${t.x},${t.y}`) || t),
              };
            });
          } else if (msg.type === 'action_result') {
            if (!msg.ok && msg.messageTh) {
              showToast(msg.messageTh);
            }
            if (msg.ok && msg.consumedItemId) {
              consumeInventoryItem(msg.consumedItemId, 1);
            }
            if (msg.ok && msg.harvested) {
              soundFx.playHarvest();
              addInventoryItem(msg.harvested.itemId, msg.harvested.quantity);
              const def = ITEMS[msg.harvested.itemId];
              showToast(`เก็บเกี่ยว ${def?.nameTh || msg.harvested.itemId} x${msg.harvested.quantity}!`);
            }
          } else if (msg.type === 'animal_updated') {
            setRoom((prev) =>
              prev
                ? {
                    ...prev,
                    animals: prev.animals.map((a) => (a.id === msg.animal.id ? msg.animal : a)),
                  }
                : prev
            );
          } else if (msg.type === 'animal_added') {
            setRoom((prev) => {
              if (!prev) return prev;
              if (prev.animals.some((a) => a.id === msg.animal.id)) return prev;
              return { ...prev, animals: [...prev.animals, msg.animal] };
            });
            showToast(`มีสมาชิกใหม่ในฟาร์ม: ${msg.animal.nameTh}!`);
          } else if (msg.type === 'animal_action_result') {
            if (msg.messageTh) showToast(msg.messageTh);
            if (msg.ok && msg.collectedItemId) {
              soundFx.playHarvest();
              addInventoryItem(msg.collectedItemId, 1);
              showToast(`เก็บผลผลิต ${ITEMS[msg.collectedItemId]?.nameTh}!`);
            }
          } else if (msg.type === 'day_advanced') {
            setRoom(msg.room);
            setTimeOfDay(0.25);
            const gBuff = getGuildBuffs(
              globalRef.current.guilds.find((g) => g.id === playerRef.current.guildId)?.level || 1
            );
            const spouse = playerRef.current.marriedTo
              ? VILLAGERS[playerRef.current.marriedTo]
              : null;
            setPlayer((prev) => ({
              ...prev,
              maxStamina: 100 + gBuff.staminaBonus,
              stamina: 100 + gBuff.staminaBonus,
              talkedToday: {},
              giftedToday: {},
            }));
            const wInfo = WEATHER_CATALOG[msg.room.weather as keyof typeof WEATHER_CATALOG];
            const fest = getFestivalForDay(msg.room.season, msg.room.day);
            const nextSeason = msg.room.season as Season;
            let morningMsg = `เช้าวันใหม่ (${SEASON_INFO[nextSeason].nameTh} วันที่ ${msg.room.day}) · อากาศ: ${wInfo.labelTh}`;
            if (msg.summary?.stormDamagedCount > 0) {
              morningMsg += ` · พายุพัดพืชเสียหาย ${msg.summary.stormDamagedCount} แปลง!`;
            } else if (fest) {
              morningMsg += ` · วันนี้มี ${fest.nameTh}!`;
            } else if (spouse) {
              morningMsg += ` · ${spouse.nameTh}ทำมื้อเช้าให้แล้ว ♥`;
            }
            showToast(morningMsg);
          } else if (msg.type === 'festival_updated') {
            setRoom((prev) =>
              prev ? { ...prev, festivalAttendees: msg.festivalAttendees } : prev
            );
          } else if (msg.type === 'chat_message') {
            const cm: ChatMessage = msg.message;
            if (cm.channel === 'guild') {
              setGuildChats((prev) => [...prev.slice(-49), cm]);
            } else {
              setRoomChats((prev) => [...prev.slice(-49), cm]);
              setOnlinePlayers((prev) =>
                prev.map((p) =>
                  p.id === cm.senderId
                    ? { ...p, chatBubble: cm.text, chatExpiresAt: Date.now() + 4500 }
                    : p
                )
              );
            }
          } else if (msg.type === 'global_updated') {
            setGlobalState(msg.global);
          } else if (msg.type === 'guild_joined') {
            setPlayer((prev) => ({ ...prev, guildId: msg.guildId }));
            showToast('เข้าร่วมกิลด์เรียบร้อย!');
          } else if (msg.type === 'market_buy_result') {
            if (!msg.ok || !msg.listing) {
              showToast('รายการนี้ถูกซื้อไปแล้ว');
              return;
            }
            const l: MarketListing = msg.listing;
            if (l.sellerId === playerRef.current.playerId) {
              addInventoryItem(l.itemId, l.quantity);
              showToast(`ถอนรายการ ${ITEMS[l.itemId]?.nameTh} กลับกระเป๋าแล้ว`);
            } else {
              soundFx.playCoin();
              if (l.barterItemId) {
                consumeInventoryItem(l.barterItemId, l.barterQty || 1);
              } else {
                setPlayer((prev) => ({ ...prev, gold: prev.gold - l.priceGold }));
              }
              addInventoryItem(l.itemId, l.quantity);
              showToast(`แลกเปลี่ยนสำเร็จ! ได้รับ ${ITEMS[l.itemId]?.nameTh} x${l.quantity}`);
            }
          }
        } catch {
          // ignore malformed ws message
        }
      };

      ws.onclose = () => {
        if (!closedByCleanup) {
          reconnectTimer = setTimeout(connect, 1500);
        }
      };
    };

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [screenState, roomId, addInventoryItem, consumeInventoryItem, showToast]);

  const sendWs = useCallback((payload: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  // Global keyboard shortcuts (hotbar 1-9, Escape/P pause, F eat food)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (screenState === 'title') return;

      if (e.key === 'Escape' || (e.key.toLowerCase() === 'p' && !activeModal)) {
        e.preventDefault();
        if (activeModal) {
          setActiveModal(null);
        } else {
          setScreenState((s) => (s === 'playing' ? 'paused' : 'playing'));
        }
        return;
      }

      if (screenState !== 'playing' || activeModal) return;

      if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        setPlayer((prev) => ({
          ...prev,
          hotbarSelection: Math.min(idx, Math.max(0, prev.inventory.length - 1)),
        }));
      }
      if (e.key.toLowerCase() === 'f') {
        const slot = playerRef.current.inventory[playerRef.current.hotbarSelection];
        const def = slot ? ITEMS[slot.itemId] : null;
        if (slot && def?.staminaRestore && slot.quantity > 0) {
          consumeInventoryItem(slot.itemId, 1);
          soundFx.playHeart();
          setPlayer((prev) => ({
            ...prev,
            stamina: Math.min(prev.maxStamina, prev.stamina + def.staminaRestore!),
          }));
          showToast(`รับประทาน ${def.nameTh} ฟื้นฟูพลังงาน +${def.staminaRestore}!`);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screenState, activeModal, consumeInventoryItem, showToast]);

  const handleStartGame = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setPlayer((prev) => ({
      ...prev,
      playerName: prev.playerName.trim() || 'ต้นกล้า',
    }));
    setScreenState('playing');
  }, []);

  const handlePlayerMove = useCallback(
    (x: number, y: number, dir: 'down' | 'up' | 'left' | 'right') => {
      const tx = Math.floor(x);
      const ty = Math.floor(y);
      setPlayerTilePos((prev) => (prev.x === tx && prev.y === ty ? prev : { x: tx, y: ty }));
      sendWs({
        type: 'player_move',
        x,
        y,
        dir,
        color: playerRef.current.avatarColor,
        hatStyle: playerRef.current.hatStyle || 'straw',
      });
    },
    [sendWs]
  );

  const handleEquipToHotbar = useCallback((itemId: string) => {
    setPlayer((prev) => {
      const idx = prev.inventory.findIndex((s) => s.itemId === itemId);
      if (idx < 0) return prev;
      if (idx < 9) {
        return { ...prev, hotbarSelection: idx };
      }
      const nextInv = [...prev.inventory];
      const targetSlotIdx = Math.min(8, Math.max(3, nextInv.length - 1));
      const [picked] = nextInv.splice(idx, 1);
      nextInv.splice(targetSlotIdx, 0, picked);
      return {
        ...prev,
        inventory: nextInv,
        hotbarSelection: targetSlotIdx,
      };
    });
  }, []);

  const handleDepositToStorage = useCallback(
    (itemId: string, qty: number) => {
      const def = ITEMS[itemId];
      if (!def || def.category === 'tool' || qty <= 0) return;
      setPlayer((prev) => {
        const invSlot = prev.inventory.find((s) => s.itemId === itemId);
        if (!invSlot || invSlot.quantity <= 0) return prev;
        const moveQty = Math.min(qty, invSlot.quantity);
        const nextInv = prev.inventory
          .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - moveQty } : s))
          .filter((s) => s.quantity > 0 || ITEMS[s.itemId]?.category === 'tool');

        const curStorage = prev.storage ? [...prev.storage] : [];
        const sIdx = curStorage.findIndex((s) => s.itemId === itemId);
        if (sIdx >= 0) {
          curStorage[sIdx] = { ...curStorage[sIdx], quantity: curStorage[sIdx].quantity + moveQty };
        } else {
          curStorage.push({ itemId, quantity: moveQty });
        }
        return {
          ...prev,
          inventory: nextInv,
          storage: curStorage,
          hotbarSelection: Math.min(prev.hotbarSelection, Math.max(0, nextInv.length - 1)),
        };
      });
      showToast(`เก็บ ${def.nameTh} x${qty} เข้าคลังฟาร์มแล้ว`);
    },
    [showToast]
  );

  const handleWithdrawFromStorage = useCallback(
    (itemId: string, qty: number) => {
      const def = ITEMS[itemId];
      if (!def || qty <= 0) return;
      setPlayer((prev) => {
        const curStorage = prev.storage ? [...prev.storage] : [];
        const sSlot = curStorage.find((s) => s.itemId === itemId);
        if (!sSlot || sSlot.quantity <= 0) return prev;
        const moveQty = Math.min(qty, sSlot.quantity);
        const nextStorage = curStorage
          .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - moveQty } : s))
          .filter((s) => s.quantity > 0);

        const nextInv = [...prev.inventory];
        const iIdx = nextInv.findIndex((s) => s.itemId === itemId);
        if (iIdx >= 0) {
          nextInv[iIdx] = { ...nextInv[iIdx], quantity: nextInv[iIdx].quantity + moveQty };
        } else {
          nextInv.push({ itemId, quantity: moveQty });
        }
        return {
          ...prev,
          inventory: nextInv,
          storage: nextStorage,
        };
      });
      showToast(`เบิก ${def.nameTh} x${qty} ใส่กระเป๋าแล้ว`);
    },
    [showToast]
  );

  const handleUpdateAppearance = useCallback(
    (color: string, hatStyle: HatStyle) => {
      setPlayer((prev) => ({ ...prev, avatarColor: color, hatStyle }));
      sendWs({ type: 'player_move', color, hatStyle });
      showToast('เปลี่ยนชุดชาวไร่เรียบร้อย!');
    },
    [sendWs, showToast]
  );

  const handleTileInteract = useCallback(
    (tx: number, ty: number) => {
      const curRoom = roomRef.current;
      const curPlayer = playerRef.current;
      if (!curRoom) return;

      const tile = curRoom.tiles.find((t) => t.x === tx && t.y === ty);
      if (!tile) return;

      // Refill stamina/water cue near pond
      if (tile.kind === 'water') {
        showToast('ตักน้ำใส่บัวรดน้ำเต็มแล้ว!');
        soundFx.playWater();
        return;
      }

      const slot = curPlayer.inventory[curPlayer.hotbarSelection];
      const itemDef = slot ? ITEMS[slot.itemId] : undefined;

      // Smart harvest if mature or wilted crop is on tile when using basket/hand or clicking crop
      if (tile.crop && (itemDef?.id === 'hand' || (tile.crop.stage >= (CROPS[tile.crop.cropId]?.maxStage || 3)))) {
        if (curPlayer.stamina < 2) {
          showToast('พลังงานไม่พอ! กินอาหาร หรือเข้านอนเพื่อฟื้นฟูพลัง');
          return;
        }
        setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 2) }));
        sendWs({ type: 'farm_action', action: 'harvest', tx, ty });
        return;
      }

      if (!itemDef) return;

      if (itemDef.id === 'hoe') {
        if (curPlayer.stamina < 3) {
          showToast('พลังงานหมดแล้ว ลองพักผ่อนเข้านอนหรือกินข้าวกล่อง');
          return;
        }
        soundFx.playTill();
        setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 3) }));
        sendWs({ type: 'farm_action', action: 'till', tx, ty });
      } else if (itemDef.id === 'watering_can') {
        if (curPlayer.stamina < 2) {
          showToast('พลังงานหมดแล้ว!');
          return;
        }
        soundFx.playWater();
        setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 2) }));
        sendWs({
          type: 'farm_action',
          action: curPlayer.wateringCanLevel >= 2 ? 'water_wide' : 'water',
          tx,
          ty,
        });
      } else if (itemDef.category === 'seed') {
        soundFx.playPlant();
        sendWs({ type: 'farm_action', action: 'plant', tx, ty, itemId: itemDef.id });
      } else if (itemDef.id === 'fertilizer') {
        soundFx.playPlant();
        sendWs({ type: 'farm_action', action: 'fertilize', tx, ty, itemId: itemDef.id });
      } else if (itemDef.gadgetType) {
        soundFx.playTill();
        sendWs({ type: 'farm_action', action: 'place_gadget', tx, ty, itemId: itemDef.id });
      } else if (itemDef.staminaRestore) {
        consumeInventoryItem(itemDef.id, 1);
        soundFx.playHeart();
        setPlayer((p) => ({
          ...p,
          stamina: Math.min(p.maxStamina, p.stamina + itemDef.staminaRestore!),
        }));
        showToast(`รับประทาน ${itemDef.nameTh} +${itemDef.staminaRestore} พลังงาน!`);
      } else if (itemDef.id === 'hand') {
        sendWs({ type: 'farm_action', action: 'clear', tx, ty });
      }
    },
    [sendWs, showToast, consumeInventoryItem]
  );

  const handleAnimalInteract = useCallback(
    (animal: AnimalEntity) => {
      soundFx.playAnimal(animal.kind);
      if (!animal.isPet && animal.productReady) {
        sendWs({ type: 'animal_action', animalId: animal.id, action: 'collect' });
      } else {
        sendWs({ type: 'animal_action', animalId: animal.id, action: 'pet' });
      }
    },
    [sendWs]
  );

  const handleBuildingInteract = useCallback(
    (buildingId: string) => {
      if (buildingId === 'farmhouse') {
        sendWs({ type: 'advance_day' });
      } else if (buildingId === 'shop') {
        setActiveModal({ type: 'shop' });
      } else if (buildingId === 'barn') {
        setActiveModal({ type: 'animals' });
      } else if (buildingId === 'guild_market') {
        setActiveModal({ type: 'guild_market', tab: 'market' });
      } else if (buildingId === 'fountain') {
        setActiveModal({ type: 'festival' });
      } else if (buildingId === 'shipping_bin') {
        const curPlayer = playerRef.current;
        const curRoom = roomRef.current;
        const slot = curPlayer.inventory[curPlayer.hotbarSelection];
        const def = slot ? ITEMS[slot.itemId] : null;
        if (slot && def && def.sellPrice && curRoom) {
          const unitPrice = calculateSellPrice(
            slot.itemId,
            curRoom.weather,
            activeGuild?.level || 1,
            0
          );
          consumeInventoryItem(slot.itemId, 1);
          soundFx.playCoin();
          setPlayer((p) => ({
            ...p,
            gold: p.gold + unitPrice,
            totalShippedValue: p.totalShippedValue + unitPrice,
          }));
          showToast(`ส่งขาย ${def.nameTh} ได้เงิน +${unitPrice}G!`);
        } else {
          setActiveModal({ type: 'shop' });
        }
      }
    },
    [sendWs, activeGuild, consumeInventoryItem, showToast]
  );

  // Romance & Quest handlers
  const handleTalkVillager = useCallback((villagerId: string): string => {
    const v = VILLAGERS[villagerId];
    if (!v) return '';
    const already = playerRef.current.talkedToday[villagerId];
    if (!already) {
      soundFx.playHeart();
      setPlayer((prev) => ({
        ...prev,
        talkedToday: { ...prev.talkedToday, [villagerId]: true },
        hearts: {
          ...prev.hearts,
          [villagerId]: Math.min(10, (prev.hearts[villagerId] || 0) + 0.25),
        },
      }));
    }
    if (playerRef.current.marriedTo === villagerId) {
      return v.marriedDialogues[Math.floor(Math.random() * v.marriedDialogues.length)];
    }
    if ((playerRef.current.hearts[villagerId] || 0) >= 5) {
      return v.highHeartDialogues[Math.floor(Math.random() * v.highHeartDialogues.length)];
    }
    return v.dialogues[Math.floor(Math.random() * v.dialogues.length)];
  }, []);

  const handleGiftVillager = useCallback(
    (villagerId: string, itemId: string): string => {
      if (playerRef.current.giftedToday[villagerId]) {
        return 'วันนี้มอบของขวัญให้ไปแล้ว พรุ่งนี้ค่อยนำมาให้ใหม่นะ!';
      }
      const res = getGiftAffectionGain(villagerId, itemId);
      consumeInventoryItem(itemId, 1);
      soundFx.playHeart();
      setPlayer((prev) => ({
        ...prev,
        giftedToday: { ...prev.giftedToday, [villagerId]: true },
        hearts: {
          ...prev.hearts,
          [villagerId]: Math.min(10, (prev.hearts[villagerId] || 0) + res.heartsGain),
        },
      }));
      showToast(`ความสัมพันธ์ +${res.heartsGain} ดวงใจ!`);
      return res.replyTh;
    },
    [consumeInventoryItem, showToast]
  );

  const handlePropose = useCallback(
    (villagerId: string): { ok: boolean; message: string } => {
      const hasBlue = playerRef.current.inventory.some(
        (s) => s.itemId === 'blue_feather' && s.quantity > 0
      );
      const check = canProposeMarriage(
        villagerId,
        playerRef.current.hearts,
        hasBlue,
        playerRef.current.marriedTo
      );
      if (!check.ok) {
        return { ok: false, message: check.reasonTh || 'ยังไม่ตรงตามเงื่อนไข' };
      }
      consumeInventoryItem('blue_feather', 1);
      soundFx.playFanfare();
      const v = VILLAGERS[villagerId];
      setPlayer((prev) => ({
        ...prev,
        marriedTo: villagerId,
        hearts: { ...prev.hearts, [villagerId]: 10 },
      }));
      showToast(`ยินดีด้วย! คุณแต่งงานกับ${v.nameTh}แล้ว!`);
      return {
        ok: true,
        message: `ตกลงค่ะ! ตั้งแต่วันนี้ไปเราจะเป็นครอบครัวเดียวกันที่หุบเขาแสงตะวันตลอดไปนะ ♥`,
      };
    },
    [consumeInventoryItem, showToast]
  );

  const handleAcceptQuest = useCallback(
    (questId: string) => {
      setPlayer((prev) =>
        prev.acceptedQuests.includes(questId)
          ? prev
          : { ...prev, acceptedQuests: [...prev.acceptedQuests, questId] }
      );
      showToast('รับเควสเรียบร้อยแล้ว!');
    },
    [showToast]
  );

  const handleCompleteQuest = useCallback(
    (questId: string) => {
      const q = SIDE_QUESTS.find((item) => item.id === questId);
      if (!q) return;
      const owned =
        playerRef.current.inventory.find((s) => s.itemId === q.requiredItemId)?.quantity || 0;
      if (owned < q.requiredQty) return;

      consumeInventoryItem(q.requiredItemId, q.requiredQty);
      soundFx.playFanfare();
      setPlayer((prev) => ({
        ...prev,
        gold: prev.gold + q.rewardGold,
        completedQuests: [...prev.completedQuests, q.id],
        hearts: {
          ...prev.hearts,
          [q.villagerId]: Math.min(10, (prev.hearts[q.villagerId] || 0) + q.rewardHearts),
        },
      }));
      if (q.rewardItemId) {
        addInventoryItem(q.rewardItemId, q.rewardItemQty || 1);
      }
      showToast(`ส่งเควส "${q.titleTh}" สำเร็จ! รับ ${q.rewardGold}G และไอเทมพิเศษ`);
    },
    [consumeInventoryItem, addInventoryItem, showToast]
  );

  // Shop handlers
  const handleBuyItem = useCallback(
    (itemId: string, qty: number) => {
      const def = ITEMS[itemId];
      if (!def || !def.buyPrice) return;
      const total = def.buyPrice * qty;
      if (playerRef.current.gold < total) return;
      soundFx.playCoin();
      setPlayer((prev) => ({ ...prev, gold: prev.gold - total }));
      addInventoryItem(itemId, qty);
      showToast(`ซื้อ ${def.nameTh} x${qty} แล้ว`);
    },
    [addInventoryItem, showToast]
  );

  const handleSellItem = useCallback(
    (itemId: string, qty: number) => {
      const curRoom = roomRef.current;
      if (!curRoom) return;
      const unitPrice = calculateSellPrice(itemId, curRoom.weather, activeGuild?.level || 1, 0);
      const total = unitPrice * qty;
      consumeInventoryItem(itemId, qty);
      soundFx.playCoin();
      setPlayer((prev) => ({
        ...prev,
        gold: prev.gold + total,
        totalShippedValue: prev.totalShippedValue + total,
      }));
      showToast(`ขาย ${ITEMS[itemId]?.nameTh} x${qty} รับเงิน +${total}G`);
    },
    [activeGuild, consumeInventoryItem, showToast]
  );

  const handleUpgradeShop = useCallback(() => {
    const check = canUpgradeShop(
      playerRef.current.shopLevel,
      playerRef.current.gold,
      playerRef.current.totalShippedValue
    );
    if (!check.ok || !check.nextLevel || !check.goldCost) return;
    soundFx.playFanfare();
    setPlayer((prev) => ({
      ...prev,
      gold: prev.gold - check.goldCost!,
      shopLevel: check.nextLevel!,
    }));
    showToast(`อัปเกรดร้านค้าลุงสมชายเป็น Lv.${check.nextLevel} สำเร็จ!`);
  }, [showToast]);

  const handleUpgradeWateringCan = useCallback(() => {
    if (playerRef.current.shopLevel < 2 || playerRef.current.gold < 260) return;
    soundFx.playFanfare();
    setPlayer((prev) => ({
      ...prev,
      gold: prev.gold - 260,
      wateringCanLevel: 2,
    }));
    showToast('อัปเกรดบัวรดน้ำทองแดงแล้ว! รดน้ำทีเดียว 3 ช่องพร้อมกัน');
  }, [showToast]);

  const handleBuyAnimal = useCallback(
    (kind: AnimalKind) => {
      const info = ANIMAL_PRICES[kind];
      if (playerRef.current.gold < info.price || info.shopLevel > playerRef.current.shopLevel) return;
      soundFx.playAnimal(kind);
      setPlayer((prev) => ({ ...prev, gold: prev.gold - info.price }));
      sendWs({ type: 'buy_animal', kind });
    },
    [sendWs]
  );

  // Festival handler
  const handleJoinFestival = useCallback(
    (partnerId?: string) => {
      const curRoom = roomRef.current;
      if (!curRoom) return;
      const fest = getFestivalForDay(curRoom.season, curRoom.day);
      if (!fest) return;
      const key = `${curRoom.year}-${curRoom.season}-${curRoom.day}`;
      if (playerRef.current.festivalAttendedKeys.includes(key)) return;

      soundFx.playFanfare();
      sendWs({ type: 'festival_join' });
      addInventoryItem(fest.rewardItemId, 1);
      setPlayer((prev) => {
        const nextHearts = { ...prev.hearts };
        if (partnerId) {
          nextHearts[partnerId] = Math.min(10, (nextHearts[partnerId] || 0) + fest.rewardHearts);
        }
        return {
          ...prev,
          gold: prev.gold + fest.rewardGold,
          hearts: nextHearts,
          festivalAttendedKeys: [...prev.festivalAttendedKeys, key],
        };
      });
      showToast(
        `ร่วม ${fest.nameTh} สำเร็จ! รับ ${fest.rewardGold}G และ ${ITEMS[fest.rewardItemId]?.nameTh}`
      );
    },
    [sendWs, addInventoryItem, showToast]
  );

  if (screenState === 'title') {
    return (
      <TitleScreen
        playerName={player.playerName}
        roomId={roomId}
        avatarColor={player.avatarColor}
        hatStyle={player.hatStyle || 'straw'}
        onChangeName={(name) => setPlayer((p) => ({ ...p, playerName: name }))}
        onChangeRoom={(r) => setRoomId(r)}
        onChangeAppearance={(color, hatStyle) =>
          setPlayer((p) => ({ ...p, avatarColor: color, hatStyle }))
        }
        onStart={handleStartGame}
      />
    );
  }

  const seasonInfo = room ? SEASON_INFO[room.season] : SEASON_INFO.spring;
  const weatherInfo = room ? WEATHER_CATALOG[room.weather] : WEATHER_CATALOG.sunny;
  const tomorrowInfo = room
    ? WEATHER_CATALOG[room.tomorrowWeather]
    : WEATHER_CATALOG.rainy;
  const todayFestival = room ? getFestivalForDay(room.season, room.day) : null;
  const selectedSlot = player.inventory[player.hotbarSelection];
  const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;

  const gameClockLabel = (() => {
    const totalMins = Math.floor(timeOfDay * 24 * 60);
    const hh = String(Math.floor(totalMins / 60) % 24).padStart(2, '0');
    const mm = String(Math.floor((totalMins % 60) / 10) * 10).padStart(2, '0');
    return `${hh}:${mm}`;
  })();

  const activeQuest =
    SIDE_QUESTS.find(
      (q) =>
        player.acceptedQuests.includes(q.id) &&
        !player.completedQuests.includes(q.id)
    ) ||
    SIDE_QUESTS.find((q) => !player.completedQuests.includes(q.id)) ||
    null;
  const activeQuestOwned = activeQuest
    ? player.inventory.find((s) => s.itemId === activeQuest.requiredItemId)?.quantity || 0
    : 0;
  const latestChat = roomChats[roomChats.length - 1];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1e2b18]">
      {/* Isolated Full-Bleed 2D Pixel Art World Canvas */}
      <Farm3DCanvas
        room={room}
        player={player}
        onlinePlayers={onlinePlayers}
        paused={screenState === 'paused' || Boolean(activeModal)}
        timeOfDay={timeOfDay}
        isRunning={isRunning}
        cameraZoom={cameraZoom}
        onPlayerMove={handlePlayerMove}
        onTileInteract={handleTileInteract}
        onAnimalInteract={handleAnimalInteract}
        onVillagerInteract={(vid) => setActiveModal({ type: 'romance', villagerId: vid, tab: 'villagers' })}
        onBuildingInteract={handleBuildingInteract}
      />

      {/* Wooden Cozy-Farming RPG HUD (exact match to reference) */}
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
        {/* TOP ROW */}
        <div className="flex items-start justify-between gap-2">
          {/* TOP-LEFT: Circular Gold-Wooden Portrait + Vitality/Stamina/Day Bars + Quest Card */}
          <div className="flex flex-col items-start gap-2">
            <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
              {/* Circular Portrait Frame with Lv. Badge */}
              <button
                type="button"
                tabIndex={-1}
                aria-label="เปิดหน้าต่างชุดและกระเป๋า"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setActiveModal({ type: 'bag', tab: 'outfit' });
                }}
                className="relative w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-full bg-[#e6f3ff] border-[3px] border-[#6b3e1b] ring-2 ring-[#f4c55b] shadow-[0_4px_0_rgba(42,24,12,0.55)] flex items-center justify-center shrink-0 cursor-pointer hover:brightness-105"
              >
                <FarmerAvatar
                  shirtColor={player.avatarColor}
                  hatStyle={player.hatStyle || 'straw'}
                  portraitOnly
                  size={56}
                  className="rounded-full"
                />
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#6b3e1b] border border-[#f5d08a] text-[10px] font-mono-num font-bold text-[#fff8e1] leading-none whitespace-nowrap shadow">
                  Lv. {player.shopLevel}
                </span>
              </button>

              {/* Stacked Red Heart Bar + Blue Stamina Bar + Green Progress Bar */}
              <div className="flex flex-col gap-1 min-w-[138px] sm:min-w-[172px]">
                {/* Red Vitality / Farm Wellness Bar */}
                <div className="relative flex items-center">
                  <span className="z-10 w-6 h-6 -mr-2.5 rounded-full bg-[#ef4444] border-2 border-[#6b3e1b] shadow flex items-center justify-center shrink-0">
                    <Heart className="w-3.5 h-3.5 text-white fill-white" />
                  </span>
                  <div className="relative flex-1 h-5 bg-[#4a260e] border-2 border-[#6b3e1b] rounded-full overflow-hidden shadow-[inset_0_2px_3px_rgba(0,0,0,0.5)]">
                    <div
                      className="h-full bg-gradient-to-b from-[#f87171] via-[#ef4444] to-[#b91c1c] rounded-full transition-all duration-200"
                      style={{ width: '100%' }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center pl-2 font-mono-num text-[11px] font-bold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
                      100 / 100
                    </span>
                  </div>
                </div>

                {/* Blue Stamina Bar */}
                <div className="relative flex items-center">
                  <span className="z-10 w-6 h-6 -mr-2.5 rounded-full bg-[#38bdf8] border-2 border-[#6b3e1b] shadow flex items-center justify-center shrink-0">
                    <Zap className="w-3.5 h-3.5 text-white fill-white" />
                  </span>
                  <div className="relative flex-1 h-5 bg-[#24150b] border-2 border-[#6b3e1b] rounded-full overflow-hidden shadow-[inset_0_2px_3px_rgba(0,0,0,0.5)]">
                    <div
                      className="h-full bg-gradient-to-b from-[#7dd3fc] via-[#0ea5e9] to-[#0369a1] rounded-full transition-all duration-150"
                      style={{
                        width: `${Math.min(100, Math.round((player.stamina / player.maxStamina) * 100))}%`,
                      }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center pl-2 font-mono-num text-[11px] font-bold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
                      {Math.round(player.stamina)} / {player.maxStamina}
                    </span>
                  </div>
                </div>

                {/* Compact Green Season-Day Progress Bar */}
                <div
                  className="flex items-center gap-1 pl-0.5"
                  title={`${weatherInfo.labelTh}: ${weatherInfo.effectSummaryTh} (พรุ่งนี้: ${tomorrowInfo.labelTh})`}
                >
                  <span className="w-4 h-4 rounded-full bg-[#e6a52f] border border-[#6b3e1b] flex items-center justify-center shrink-0">
                    <Sprout className="w-2.5 h-2.5 text-[#3b200d]" />
                  </span>
                  <div className="w-24 sm:w-28 h-2.5 bg-[#2a1b0e]/85 border border-[#6b3e1b] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#84cc16] to-[#22c55e] rounded-full transition-all"
                      style={{ width: `${Math.min(100, ((room?.day || 1) / 10) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-[#fff8e1] [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] hidden sm:inline">
                    {weatherInfo.labelTh}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Quest Card beneath Portrait */}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setActiveModal({ type: 'romance', tab: 'quests' });
              }}
              className="pointer-events-auto text-left rounded-xl px-3 py-2 bg-[#221912]/74 border border-[#a97843]/75 text-[#fff8e6] shadow-lg max-w-[215px] sm:max-w-[250px] hover:bg-[#322216]/88 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#fbbf24]">
                <span className="w-4 h-4 rounded-full bg-[#f59e0b] border border-[#3b200d] text-[#2c1708] text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                  !
                </span>
                <span className="truncate">
                  {activeQuest ? activeQuest.titleTh : 'เริ่มต้นชีวิตฟาร์ม'}
                </span>
              </div>
              <div className="mt-1.5 space-y-1 text-[11px] leading-snug">
                {activeQuest ? (
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-3.5 h-3.5 rounded-[3px] border inline-flex items-center justify-center shrink-0 ${
                        activeQuestOwned >= activeQuest.requiredQty
                          ? 'bg-[#22c55e] border-[#bbf7d0] text-white'
                          : 'bg-[#24180e]/70 border-[#a3e635]'
                      }`}
                    >
                      {activeQuestOwned >= activeQuest.requiredQty && <Check className="w-2.5 h-2.5" />}
                    </span>
                    <span className="truncate text-[#fff8e6]">
                      ส่ง {ITEMS[activeQuest.requiredItemId]?.nameTh} ({Math.min(activeQuestOwned, activeQuest.requiredQty)}/{activeQuest.requiredQty})
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[#86efac]">
                    <span className="w-3.5 h-3.5 rounded-[3px] bg-[#22c55e] border border-[#bbf7d0] text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                    <span>ส่งเควสครบทั้งหมดแล้ว!</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3.5 h-3.5 rounded-[3px] border inline-flex items-center justify-center shrink-0 ${
                      (room?.animals.filter((a) => a.pettedToday || a.fedToday).length || 0) >=
                        (room?.animals.length || 1)
                        ? 'bg-[#22c55e] border-[#bbf7d0] text-white'
                        : 'bg-[#24180e]/70 border-[#a3e635]'
                    }`}
                  >
                    {(room?.animals.filter((a) => a.pettedToday || a.fedToday).length || 0) >=
                      (room?.animals.length || 1) && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span className="truncate text-[#f3e6cb]">
                    ดูแลสัตว์เลี้ยง ({room?.animals.filter((a) => a.pettedToday || a.fedToday).length || 0}/
                    {room?.animals.length || 0})
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* TOP-RIGHT: Season/Day/Clock Plaque + Gold Coin Pill & Gear */}
          <div className="flex flex-col items-end gap-1.5">
            {/* Season, Day & Time Plaque */}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setActiveModal({ type: 'festival' });
              }}
              className={`pointer-events-auto bg-[#f6deb1] border-[3px] border-[#6b3e1b] rounded-2xl shadow-[inset_0_0_0_2px_#fff1ce,0_4px_0_rgba(42,24,12,0.52)] px-3 sm:px-3.5 py-1.5 flex items-center gap-2.5 cursor-pointer hover:brightness-105 ${
                todayFestival ? 'ring-2 ring-[#fb7185]' : ''
              }`}
            >
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#fde047] to-[#f59e0b] border-2 border-[#b45309] flex items-center justify-center shrink-0 shadow-sm">
                {room?.weather === 'rainy' || room?.weather === 'storm' ? (
                  <CloudRain className="w-4 h-4 text-[#1e3a8a]" />
                ) : room?.weather === 'snow' ? (
                  <CloudSnow className="w-4 h-4 text-[#0369a1]" />
                ) : (
                  <Sun className="w-5 h-5 text-[#92400e]" />
                )}
              </span>
              <div className="text-center leading-tight min-w-[92px] sm:min-w-[110px]">
                <div className="font-display font-bold text-xs sm:text-sm text-[#4a260e] whitespace-nowrap">
                  {seasonInfo.nameTh} วันที่ {room?.day || 1}
                </div>
                <div className="font-mono-num text-sm sm:text-base font-bold text-[#5a3214]">
                  {todayFestival ? `${gameClockLabel} · งานเทศกาล` : gameClockLabel}
                </div>
              </div>
            </button>

            {/* Gold Coin Pill & Square Gear Button */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <div className="bg-[#f6deb1] border-[3px] border-[#6b3e1b] rounded-full shadow-[inset_0_0_0_2px_#fff1ce,0_3px_0_rgba(42,24,12,0.48)] pl-1.5 pr-3.5 py-1 flex items-center gap-2 min-w-[108px] justify-between">
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#fde047] to-[#d97706] border-2 border-[#78350f] text-[#78350f] text-[10px] font-bold inline-flex items-center justify-center shrink-0 shadow-sm">
                  G
                </span>
                <span
                  data-testid="hud-gold"
                  className="font-mono-num font-bold text-sm sm:text-base text-[#3f220d]"
                >
                  {player.gold.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                tabIndex={-1}
                aria-label="ตั้งค่าเกม"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setActiveModal({ type: 'settings' });
                }}
                className="w-9 h-9 bg-[#f6deb1] border-[3px] border-[#6b3e1b] rounded-xl shadow-[inset_0_0_0_2px_#fff1ce,0_3px_0_rgba(42,24,12,0.48)] flex items-center justify-center hover:bg-[#fff3d6] cursor-pointer"
              >
                <Settings className="w-5 h-5 text-[#4d2c14]" />
              </button>
            </div>
          </div>
        </div>

        {/* Center Toast Banner */}
        {toast && (
          <div className="mx-auto pointer-events-none px-4 py-1.5 rounded-xl bg-[#2c1708]/95 border-2 border-[#e89b3c] text-[#fdf3dc] text-xs sm:text-sm font-semibold shadow-lg text-center max-w-[90vw]">
            {toast}
          </div>
        )}

        {/* BOTTOM ROW: Chat Ticker (Left) + Single-Row Hotbar (Center) + Vertical 4-Button Wooden Dock (Right) */}
        <div className="flex items-end justify-between gap-2">
          {/* Bottom-Left Co-op Chat Pill & Drawer */}
          <div className="pointer-events-auto relative shrink-0">
            {chatOpen && (
              <div className="wood-panel rounded-xl w-68 sm:w-72 p-3 mb-2 space-y-2 shadow-2xl">
                <div className="flex items-center justify-between text-xs font-bold text-[#4d2c14]">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#0369a1]" />
                    <span>ห้อง {roomId} ({onlinePlayers.length || 1} คน)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setChatOpen(false)}
                    className="text-[#754f2f] hover:text-[#2f1f14] cursor-pointer"
                  >
                    ซ่อน
                  </button>
                </div>
                <div className="text-[11px] text-[#6e4c2f] truncate">
                  ออนไลน์: {onlinePlayers.map((p) => p.name).join(', ') || player.playerName}
                </div>
                <div className="h-28 overflow-y-auto bg-[#fffdf7] border border-[#bfa074] rounded-lg p-2 space-y-1 text-xs pixel-scroll">
                  {roomChats.length === 0 ? (
                    <div className="text-[#785334]">พิมพ์ทักทายเพื่อนในฟาร์มได้เลย!</div>
                  ) : (
                    roomChats.map((c) => (
                      <div key={c.id}>
                        <span className="font-bold text-[#8d4b18]">{c.senderName}: </span>
                        <span>{c.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form
                  className="flex gap-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatInput.trim()) return;
                    sendWs({ type: 'chat_message', channel: 'room', text: chatInput });
                    setChatInput('');
                  }}
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="พิมพ์ข้อความ..."
                    className="flex-1 px-2.5 py-1 rounded-md bg-white border border-[#8d5b34] text-xs"
                  />
                  <button type="submit" className="wood-btn px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer">
                    ส่ง
                  </button>
                </form>
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label="แชทและผู้เล่นออนไลน์"
              onClick={(e) => {
                e.currentTarget.blur();
                setChatOpen((v) => !v);
              }}
              className="bg-[#1e1610]/78 border border-[#8d5b34]/75 px-3 py-1.5 rounded-full text-xs flex items-center gap-2 hover:bg-[#342317] cursor-pointer max-w-[44px] sm:max-w-[260px] shadow-md"
            >
              <span className="w-5 h-5 rounded-full bg-[#f59e0b] text-[#3b200d] inline-flex items-center justify-center shrink-0">
                <MessageSquare className="w-3 h-3" />
              </span>
              <span className="hidden sm:inline truncate text-[#fff8e6] font-medium">
                {latestChat
                  ? `${latestChat.senderName}: ${latestChat.text}`
                  : 'ยินดีต้อนรับสู่ Sunvale Harvest!'}
              </span>
            </button>
          </div>

          {/* Bottom-Center Single-Row Wooden Hotbar */}
          <div className="pointer-events-auto flex-1 min-w-0 flex flex-col items-center gap-1">
            {selectedItem && (
              <div className="px-2.5 py-0.5 rounded-full bg-[#24160c]/80 border border-[#a97843] text-[#fff8e6] text-[11px] flex items-center gap-2 max-w-full shadow">
                <span className="font-bold truncate">{selectedItem.nameTh}</span>
                {selectedItem.staminaRestore && selectedSlot && selectedSlot.quantity > 0 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      consumeInventoryItem(selectedItem.id, 1);
                      soundFx.playHeart();
                      setPlayer((p) => ({
                        ...p,
                        stamina: Math.min(p.maxStamina, p.stamina + selectedItem.staminaRestore!),
                      }));
                      showToast(`รับประทาน ${selectedItem.nameTh} +${selectedItem.staminaRestore} พลังงาน`);
                    }}
                    className="px-2 py-0.5 rounded-full bg-[#22c55e] text-white text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    กิน +{selectedItem.staminaRestore}
                  </button>
                )}
              </div>
            )}

            <div className="bg-[#ebd2a4] border-[3px] border-[#6b3e1b] rounded-2xl shadow-[inset_0_0_0_2px_#fff3d4,0_5px_0_rgba(42,24,12,0.58)] px-1.5 sm:px-2 py-1.5 max-w-full overflow-x-auto pixel-scroll">
              <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap">
                {player.inventory.slice(0, 9).map((slot, idx) => {
                  const def = ITEMS[slot.itemId];
                  if (!def) return null;
                  const active = player.hotbarSelection === idx;
                  return (
                    <button
                      key={slot.itemId}
                      type="button"
                      tabIndex={-1}
                      aria-label={`${def.nameTh} ช่อง ${idx + 1}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setPlayer((p) => ({ ...p, hotbarSelection: idx }));
                      }}
                      className={`relative w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex flex-col items-center justify-center border-2 transition-transform shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#fffaf0] border-[#f59e0b] -translate-y-0.5 shadow-md ring-2 ring-[#fde047]'
                          : 'bg-[#f6e4be] border-[#a87543] hover:bg-[#fff6dc]'
                      }`}
                    >
                      <span className="absolute top-0.5 left-1 text-[8px] sm:text-[9px] font-mono-num font-bold text-[#754f2f]">
                        {idx + 1}
                      </span>
                      <ItemIcon
                        itemId={slot.itemId}
                        size={26}
                        wateringCanLevel={player.wateringCanLevel}
                      />
                      {def.category !== 'tool' && (
                        <span className="absolute bottom-0 right-1 text-[9px] sm:text-[10px] font-mono-num font-bold text-[#2f1f14]">
                          {slot.quantity}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom-Right Vertical 4-Button Wooden RPG Dock (Bag, Map, Shop, Friends) */}
          <div className="pointer-events-auto relative shrink-0">
            {moreMenuOpen && (
              <div className="wood-panel rounded-xl p-2 w-52 space-y-1 shadow-2xl absolute right-full mr-2 bottom-0">
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setActiveModal({ type: 'romance', tab: 'villagers' });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#e11d48]" />
                  <span>ชาวบ้าน & เควสความรัก</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setActiveModal({ type: 'animals' });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[#d97706]" />
                  <span>สัตว์เลี้ยง ({room?.animals.length || 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setActiveModal({ type: 'guild_market', tab: 'guild' });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#15803d]" />
                  <span>กิลด์ & ตลาดกลาง</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setActiveModal({ type: 'festival' });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#b45309]" />
                  <span>{todayFestival ? 'เทศกาลวันนี้!' : 'ปฏิทินเทศกาล'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setActiveModal({ type: 'planting', tab: 'planting' });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                >
                  <Sprout className="w-4 h-4 text-[#16a34a]" />
                  <span>คู่มือปลูกผัก & ของแต่ง</span>
                </button>
                <div className="border-t border-[#bfa074] my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    sendWs({ type: 'advance_day' });
                  }}
                  className="wood-btn w-full px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <BedDouble className="w-4 h-4" />
                  <span>นอนพัก (วันถัดไป)</span>
                </button>
                <div className="grid grid-cols-3 gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsRunning((v) => !v)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer border ${
                      isRunning
                        ? 'bg-[#15803d] text-white border-[#14532d]'
                        : 'bg-[#eedec0] text-[#2f1f14] border-[#8d5b34]'
                    }`}
                  >
                    <Footprints className="w-3.5 h-3.5" />
                    <span>{isRunning ? 'วิ่ง' : 'เดิน'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                    onClick={() => {
                      const next = !muted;
                      soundFx.muted = next;
                      setMuted(next);
                    }}
                    className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-[#eedec0] text-[#2f1f14] border border-[#8d5b34] flex items-center justify-center cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label="หยุดเกม"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setScreenState('paused');
                    }}
                    className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-[#eedec0] text-[#2f1f14] border border-[#8d5b34] flex items-center justify-center cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5 sm:gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMoreMenuOpen(false);
                  setActiveModal({ type: 'bag', tab: 'bag' });
                }}
                className="w-12 h-12 sm:w-[60px] sm:h-[60px] rounded-2xl bg-[#f4dbb0] border-[3px] border-[#6b3e1b] shadow-[inset_0_0_0_2px_#fff4d8,0_4px_0_rgba(42,24,12,0.55)] flex flex-col items-center justify-center gap-0.5 hover:bg-[#fff3d2] cursor-pointer"
              >
                <Backpack className="w-5 h-5 sm:w-6 sm:h-6 text-[#9a4d12]" />
                <span className="text-[10px] sm:text-[11px] font-display font-bold text-[#3b200d] leading-none">
                  กระเป๋า
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMoreMenuOpen(false);
                  setActiveModal({ type: 'map' });
                }}
                className="w-12 h-12 sm:w-[60px] sm:h-[60px] rounded-2xl bg-[#f4dbb0] border-[3px] border-[#6b3e1b] shadow-[inset_0_0_0_2px_#fff4d8,0_4px_0_rgba(42,24,12,0.55)] flex flex-col items-center justify-center gap-0.5 hover:bg-[#fff3d2] cursor-pointer"
              >
                <MapIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[#0284c7]" />
                <span className="text-[10px] sm:text-[11px] font-display font-bold text-[#3b200d] leading-none">
                  แผนที่
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMoreMenuOpen(false);
                  setActiveModal({ type: 'shop' });
                }}
                className="w-12 h-12 sm:w-[60px] sm:h-[60px] rounded-2xl bg-[#f4dbb0] border-[3px] border-[#6b3e1b] shadow-[inset_0_0_0_2px_#fff4d8,0_4px_0_rgba(42,24,12,0.55)] flex flex-col items-center justify-center gap-0.5 hover:bg-[#fff3d2] cursor-pointer"
              >
                <Store className="w-5 h-5 sm:w-6 sm:h-6 text-[#b91c1c]" />
                <span className="text-[10px] sm:text-[11px] font-display font-bold text-[#3b200d] leading-none">
                  ร้านค้า
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMoreMenuOpen((v) => !v);
                }}
                className={`w-12 h-12 sm:w-[60px] sm:h-[60px] rounded-2xl border-[3px] border-[#6b3e1b] shadow-[inset_0_0_0_2px_#fff4d8,0_4px_0_rgba(42,24,12,0.55)] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  moreMenuOpen || todayFestival
                    ? 'bg-[#fde68a] ring-2 ring-[#f59e0b]'
                    : 'bg-[#f4dbb0] hover:bg-[#fff3d2]'
                }`}
              >
                <Users className="w-5 h-5 sm:w-6 sm:h-6 text-[#6b3e1b]" />
                <span className="text-[10px] sm:text-[11px] font-display font-bold text-[#3b200d] leading-none">
                  เพื่อน
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {activeModal?.type === 'romance' && (
        <RomanceQuestModal
          initialVillagerId={activeModal.villagerId}
          initialTab={activeModal.tab}
          player={player}
          season={room?.season || 'spring'}
          onClose={() => setActiveModal(null)}
          onTalk={handleTalkVillager}
          onGift={handleGiftVillager}
          onPropose={handlePropose}
          onAcceptQuest={handleAcceptQuest}
          onCompleteQuest={handleCompleteQuest}
        />
      )}

      {activeModal?.type === 'shop' && (
        <ShopModal
          player={player}
          season={room?.season || 'spring'}
          weather={room?.weather || 'sunny'}
          guildLevel={activeGuild?.level || 1}
          onClose={() => setActiveModal(null)}
          onBuyItem={handleBuyItem}
          onSellItem={handleSellItem}
          onUpgradeShop={handleUpgradeShop}
          onUpgradeWateringCan={handleUpgradeWateringCan}
          onBuyAnimal={handleBuyAnimal}
        />
      )}

      {activeModal?.type === 'guild_market' && (
        <GuildMarketModal
          initialTab={activeModal.tab}
          player={player}
          guilds={globalState.guilds}
          market={globalState.market}
          guildChats={guildChats}
          onClose={() => setActiveModal(null)}
          onCreateGuild={(name, emblem) => sendWs({ type: 'guild_create', name, emblem })}
          onJoinGuild={(guildId) => sendWs({ type: 'guild_join', guildId })}
          onContributeGuild={(guildId, goldAmount, cropItemId) => {
            if (goldAmount > 0 && player.gold >= goldAmount) {
              setPlayer((p) => ({ ...p, gold: p.gold - goldAmount }));
              sendWs({ type: 'guild_contribute', guildId, goldAmount, cropCount: 0 });
              showToast(`สมทบทุนกิลด์ ${goldAmount}G แล้ว!`);
            } else if (cropItemId) {
              consumeInventoryItem(cropItemId, 1);
              sendWs({ type: 'guild_contribute', guildId, goldAmount: 0, cropCount: 1 });
              showToast(`ส่ง ${ITEMS[cropItemId]?.nameTh} เข้าคลังกิลด์แล้ว!`);
            }
          }}
          onSendGuildChat={(guildId, text) =>
            sendWs({ type: 'chat_message', channel: 'guild', guildId, text })
          }
          onCreateMarketListing={(itemId, quantity, priceGold, barterItemId, barterQty) => {
            consumeInventoryItem(itemId, quantity);
            sendWs({
              type: 'market_list',
              itemId,
              quantity,
              priceGold,
              barterItemId,
              barterQty,
            });
            showToast(`ลงประกาศ ${ITEMS[itemId]?.nameTh} x${quantity} ในตลาดกลางแล้ว`);
          }}
          onBuyMarketListing={(listing) => {
            sendWs({ type: 'market_buy', listingId: listing.id });
          }}
        />
      )}

      {activeModal?.type === 'festival' && room && (
        <FestivalCalendarModal
          room={room}
          player={player}
          onClose={() => setActiveModal(null)}
          onJoinFestival={handleJoinFestival}
        />
      )}

      {activeModal?.type === 'animals' && room && (
        <AnimalsModal
          animals={room.animals}
          onClose={() => setActiveModal(null)}
          onAnimalAction={(animalId, action) => {
            soundFx.playHeart();
            sendWs({ type: 'animal_action', animalId, action });
          }}
        />
      )}

      {activeModal?.type === 'bag' && (
        <BagStorageModal
          initialTab={activeModal.tab}
          player={player}
          onClose={() => setActiveModal(null)}
          onSelectHotbar={(idx) => setPlayer((p) => ({ ...p, hotbarSelection: idx }))}
          onEquipToHotbar={handleEquipToHotbar}
          onEatItem={(itemId) => {
            const def = ITEMS[itemId];
            if (!def?.staminaRestore) return;
            consumeInventoryItem(itemId, 1);
            soundFx.playHeart();
            setPlayer((p) => ({
              ...p,
              stamina: Math.min(p.maxStamina, p.stamina + def.staminaRestore!),
            }));
            showToast(`รับประทาน ${def.nameTh} +${def.staminaRestore} พลังงาน!`);
          }}
          onDepositToStorage={handleDepositToStorage}
          onWithdrawFromStorage={handleWithdrawFromStorage}
          onUpdateAppearance={handleUpdateAppearance}
        />
      )}

      {activeModal?.type === 'planting' && (
        <FarmGuideDecorModal
          initialTab={activeModal.tab}
          player={player}
          season={room?.season || 'spring'}
          onClose={() => setActiveModal(null)}
          onEquipItem={handleEquipToHotbar}
          onOpenShop={() => setActiveModal({ type: 'shop' })}
        />
      )}

      {activeModal?.type === 'map' && (
        <WorldMapModal
          room={room}
          playerX={playerTilePos.x}
          playerY={playerTilePos.y}
          onlinePlayers={onlinePlayers}
          localPlayerId={player.playerId}
          currentRoomId={roomId}
          onClose={() => setActiveModal(null)}
          onSwitchBiome={(mapId) => {
            const baseRoom = roomId.includes('::') ? roomId.split('::').slice(1).join('::') : roomId;
            const nextRoom = `${mapId}::${baseRoom}`;
            setRoomId(nextRoom);
            setActiveModal(null);
            showToast(`เดินทางไปยังโซนใหม่เรียบร้อย!`);
          }}
          onOpenPlantingGuide={() => setActiveModal({ type: 'planting', tab: 'planting' })}
        />
      )}

      {activeModal?.type === 'settings' && (
        <SettingsModal
          player={player}
          roomId={roomId}
          muted={muted}
          isRunning={isRunning}
          cameraZoom={cameraZoom}
          onClose={() => setActiveModal(null)}
          onToggleMute={() => {
            const next = !muted;
            soundFx.muted = next;
            setMuted(next);
          }}
          onToggleRun={() => setIsRunning((v) => !v)}
          onChangeZoom={(z) => setCameraZoom(z)}
          onChangeName={(name) => {
            setPlayer((p) => ({ ...p, playerName: name }));
            sendWs({
              type: 'join_room',
              roomId,
              playerId: playerRef.current.playerId,
              playerName: name,
              color: playerRef.current.avatarColor,
              hatColor: '#f59e0b',
              hatStyle: playerRef.current.hatStyle || 'straw',
            });
            showToast(`เปลี่ยนชื่อเป็น ${name} แล้ว`);
          }}
          onChangeRoom={(nextRoom) => {
            setRoomId(nextRoom);
            showToast(`ย้ายไปยังห้อง ${nextRoom}`);
          }}
          onChangeAppearance={handleUpdateAppearance}
          onBackToTitle={() => {
            setActiveModal(null);
            setScreenState('title');
          }}
        />
      )}

      {/* Pause Modal */}
      {screenState === 'paused' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          role="dialog"
          aria-label="หยุดเกมชั่วคราว"
        >
          <div className="wood-panel w-full max-w-sm rounded-xl p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#2f1f14]">พักเบรกทำฟาร์ม</h2>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-num bg-[#eedec0] p-3 rounded-lg border border-[#b58b57]">
              <div>
                <div className="text-[#6e4c2f]">เงินคงเหลือ</div>
                <div className="font-bold text-base text-[#9a4d09]">{player.gold}G</div>
              </div>
              <div>
                <div className="text-[#6e4c2f]">เควสสำเร็จ</div>
                <div className="font-bold text-base text-[#15803d]">
                  {player.completedQuests.length}/{SIDE_QUESTS.length}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setScreenState('playing')}
                className="wood-btn w-full py-2.5 rounded-lg font-display font-bold cursor-pointer"
              >
                เล่นต่อ
              </button>
              <button
                type="button"
                onClick={() => {
                  setScreenState('playing');
                  setActiveModal({ type: 'settings' });
                }}
                className="w-full py-2.5 rounded-lg font-display font-bold bg-[#fffaf0] border-2 border-[#8d5b34] text-[#2f1f14] hover:bg-[#f6ebd5] cursor-pointer"
              >
                ตั้งค่าเกม
              </button>
              <button
                type="button"
                onClick={() => setScreenState('title')}
                className="w-full py-2.5 rounded-lg font-display font-bold bg-[#eedec0] border-2 border-[#8d5b34] text-[#2f1f14] hover:bg-[#e5cfa4] cursor-pointer"
              >
                กลับหน้าหลัก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
