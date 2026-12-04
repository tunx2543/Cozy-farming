import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble,
  Calendar,
  Heart,
  MessageSquare,
  Pause,
  Shield,
  ShoppingBag,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimalsModal } from './components/AnimalsModal';
import { FarmCanvas } from './components/FarmCanvas';
import { FestivalCalendarModal } from './components/FestivalCalendarModal';
import { GuildMarketModal } from './components/GuildMarketModal';
import { ItemIcon } from './components/ItemIcon';
import { RomanceQuestModal } from './components/RomanceQuestModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { WORLD_MAPS } from './game/worldMaps';
import {
  ANIMAL_PRICES,
  CROPS,
  FESTIVALS,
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
  GuildData,
  MarketListing,
  OnlinePlayer,
  PlayerProgress,
  RoomState,
  Season,
  WorldMapId,
} from './game/types';

type ActiveModal =
  | null
  | { type: 'romance'; villagerId?: string; tab?: 'villagers' | 'quests' }
  | { type: 'shop' }
  | { type: 'guild_market'; tab?: 'guild' | 'market' }
  | { type: 'festival' }
  | { type: 'animals' };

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
    hotbarSelection: 0,
  };
}

function loadPlayerProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProgress;
      if (parsed && parsed.playerId && Array.isArray(parsed.inventory)) {
        return parsed;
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
  const [selectedMapId, setSelectedMapId] = useState<WorldMapId>('meadow');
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
  const [chatInput, setChatInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState(0.28);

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
            roomId: selectedMapId === 'meadow' ? roomId : `${selectedMapId}::${roomId}`,
            playerId: playerRef.current.playerId,
            playerName: playerRef.current.playerName || 'ต้นกล้า',
            color: playerRef.current.avatarColor,
            hatColor: '#f59e0b',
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
  }, [screenState, roomId, selectedMapId, addInventoryItem, consumeInventoryItem, showToast]);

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
      sendWs({ type: 'player_move', x, y, dir });
    },
    [sendWs]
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
        mapId={selectedMapId}
        onChangeName={(name) => setPlayer((p) => ({ ...p, playerName: name }))}
        onChangeMap={(id) => setSelectedMapId(id)}
        onChangeRoom={(r) => setRoomId(r)}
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
  const activeMap = WORLD_MAPS.find((map) => map.id === (room?.mapId || selectedMapId)) || WORLD_MAPS[0];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1e2b18]">
      {/* Isolated Full-Bleed 2D Pixel Art World Canvas */}
      <FarmCanvas
        room={room}
        player={player}
        onlinePlayers={onlinePlayers}
        paused={screenState === 'paused' || Boolean(activeModal)}
        timeOfDay={timeOfDay}
        onPlayerMove={handlePlayerMove}
        onTileInteract={handleTileInteract}
        onAnimalInteract={handleAnimalInteract}
        onVillagerInteract={(vid) => setActiveModal({ type: 'romance', villagerId: vid, tab: 'villagers' })}
        onBuildingInteract={handleBuildingInteract}
      />

      {/* Pointer Pass-Through HUD Wrapper */}
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 md:p-4">
        {/* Top Row: Left Status Plaque + Right Action Toolbar */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          {/* Top-Left World-Matched Wooden Status Plaque */}
          <div className="pointer-events-auto wood-panel rounded-xl px-3.5 py-2 flex flex-col gap-1 max-w-sm">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-bold text-[#2f1f14]">
              <span className="rounded-md bg-[#e8d2a8] border border-[#a17a4b] px-1.5 py-0.5 text-[11px]">{activeMap.icon} {activeMap.nameTh}</span>
              <span className="font-display">
                ปี {room?.year || 1} · {seasonInfo.nameTh} วันที่ {room?.day || 1}/10
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0369a1]">{weatherInfo.labelTh}</span>
              <span className="text-[11px] font-normal text-[#6e4c2f]">
                (พรุ่งนี้: {tomorrowInfo.labelTh})
              </span>
            </div>

            <div className="text-[11px] text-[#5a3820] leading-tight truncate" title={weatherInfo.effectSummaryTh}>
              อากาศ: {weatherInfo.effectSummaryTh}
            </div>

            <div className="flex items-center gap-3">
              <div className="font-mono-num text-xs font-bold text-[#9a4d09] whitespace-nowrap">
                เงิน <span data-testid="hud-gold">{player.gold}</span>G
              </div>

              <div className="flex items-center gap-1.5 flex-1 min-w-[115px]">
                <span className="text-[11px] font-bold text-[#4d2c14] whitespace-nowrap">
                  พลัง {Math.round(player.stamina)}/{player.maxStamina}
                </span>
                <div className="flex-1 h-2 bg-[#d6c29f] border border-[#5a3820] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#22c55e] transition-all duration-150"
                    style={{
                      width: `${Math.min(100, Math.round((player.stamina / player.maxStamina) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Top-Right Compact Timber Action Toolbar */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setActiveModal({ type: 'romance', tab: 'villagers' });
              }}
              className="wood-panel-dark px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-[#4f311d] cursor-pointer whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5 text-[#fb7185]" />
              <span>ความรักและเควส</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setActiveModal({ type: 'shop' });
              }}
              className="wood-panel-dark px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-[#4f311d] cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#fbbf24]" />
              <span>ร้านค้า Lv.{player.shopLevel}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setActiveModal({ type: 'animals' });
              }}
              className="wood-panel-dark px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-[#4f311d] cursor-pointer whitespace-nowrap"
            >
              <span>สัตว์เลี้ยง ({room?.animals.length || 0})</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setActiveModal({ type: 'festival' });
              }}
              className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                todayFestival
                  ? 'bg-[#e11d48] text-white border-2 border-[#fecdd3]'
                  : 'wood-panel-dark hover:bg-[#4f311d]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-[#fde047]" />
              <span>{todayFestival ? 'เทศกาลวันนี้!' : 'เทศกาล'}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setActiveModal({ type: 'guild_market', tab: 'guild' });
              }}
              className="wood-panel-dark px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-[#4f311d] cursor-pointer whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-[#4ade80]" />
              <span>กิลด์และตลาดกลาง</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                sendWs({ type: 'advance_day' });
              }}
              className="wood-btn px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BedDouble className="w-3.5 h-3.5" />
              <span>นอนพัก (วันถัดไป)</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="แชทและผู้เล่นออนไลน์"
              onClick={(e) => {
                e.currentTarget.blur();
                setChatOpen((v) => !v);
              }}
              className="wood-panel-dark px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-[#4f311d] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span className="font-mono-num">{onlinePlayers.length || 1}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              onClick={(e) => {
                e.currentTarget.blur();
                const next = !muted;
                soundFx.muted = next;
                setMuted(next);
              }}
              className="wood-panel-dark p-2 rounded-lg hover:bg-[#4f311d] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="หยุดเกม"
              onClick={(e) => {
                e.currentTarget.blur();
                setScreenState('paused');
              }}
              className="wood-panel-dark p-2 rounded-lg hover:bg-[#4f311d] cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div className="mx-auto pointer-events-none px-4 py-2 rounded-lg bg-[#2c1708]/95 border-2 border-[#e89b3c] text-[#fdf3dc] text-xs md:text-sm font-semibold shadow-lg">
            {toast}
          </div>
        )}

        {/* Bottom Row: Co-op Chat Drawer (Left) + Hotbar Dock (Center) */}
        <div className="flex items-end justify-between gap-3">
          {/* Co-op Room Presence & Chat */}
          <div className="pointer-events-auto">
            {chatOpen && (
              <div className="wood-panel rounded-xl w-72 p-3 mb-2 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#4d2c14]">
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>ห้อง Co-op: {roomId} ({onlinePlayers.length} คน)</span>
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
          </div>

          {/* Center Hotbar Dock */}
          <div className="pointer-events-auto mx-auto wood-panel rounded-xl px-3 py-2 flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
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
                    className={`relative w-12 h-12 rounded-lg flex flex-col items-center justify-center border-2 transition-transform cursor-pointer ${
                      active
                        ? 'bg-[#fff7d6] border-[#d97706] -translate-y-1 shadow-md'
                        : 'bg-[#eedec0] border-[#8d5b34] hover:bg-[#fffaf0]'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[9px] font-mono-num font-bold text-[#754f2f]">
                      {idx + 1}
                    </span>
                    <ItemIcon itemId={slot.itemId} size={24} />
                    {def.category !== 'tool' && (
                      <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-num font-bold text-[#2f1f14]">
                        {slot.quantity}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedItem && (
              <div className="flex items-center gap-3 text-xs text-[#4d2c14]">
                <span className="font-bold">{selectedItem.nameTh}</span>
                <span className="text-[#6e4c2f] hidden sm:inline">· {selectedItem.descriptionTh}</span>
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
                    className="px-2 py-0.5 rounded bg-[#22c55e] text-white font-bold cursor-pointer"
                  >
                    กิน (+{selectedItem.staminaRestore} พลัง) [F]
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="w-12 hidden md:block" />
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
