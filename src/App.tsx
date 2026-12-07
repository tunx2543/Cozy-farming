import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGameWebSocketUrl, resolveGameApiUrl } from './platform/nativeRuntime';
import { fetchLiveUpdates, type LiveUpdateState } from './platform/updateClient';
import {
  Backpack,
  BriefcaseBusiness,
  BedDouble,
  Calendar,
  Check,
  CloudRain,
  CloudSnow,
  Flame,
  Footprints,
  Heart,
  Home,
  Map as MapIcon,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pause,
  Save,
  Settings,
  Shield,
  Shirt,
  Sofa,
  Sprout,
  Store,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimalsModal } from './components/AnimalsModal';
import { BagStorageModal } from './components/BagStorageModal';
import { CookingModal } from './components/CookingModal';
import { FarmGuideDecorModal } from './components/FarmGuideDecorModal';
import { FarmMiniMap } from './components/FarmMiniMap';
import { FarmerAvatar } from './components/FarmerAvatar';
import { FestivalCalendarModal } from './components/FestivalCalendarModal';
import { GuildMarketModal } from './components/GuildMarketModal';
import { EmploymentModal } from './components/EmploymentModal';
import { HouseDecorModal } from './components/HouseDecorModal';
import { ItemIcon } from './components/ItemIcon';
import { MobileControls } from './components/MobileControls';
import { RomanceQuestModal } from './components/RomanceQuestModal';
import { SettingsModal } from './components/SettingsModal';
import { ServiceModal, type VillageServiceKind } from './components/ServiceModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import {
  ANIMAL_PRICES,
  COOKING_RECIPES,
  CROPS,
  FURNITURE_CATALOG,
  ITEMS,
  SEASON_INFO,
  SIDE_QUESTS,
  VILLAGERS,
  WEATHER_CATALOG,
} from './game/catalog';
import {
  advanceAllTilesDay,
  advanceCalendarDay,
  calculateSellPrice,
  canProposeMarriage,
  canUpgradeShop,
  createInitialAnimals,
  getFestivalForDay,
  getGiftAffectionGain,
  getGuildBuffs,
  pickWeatherForSeason,
} from './game/rules';
import { CURRENT_LAYOUT_VERSION, createRegionGrid } from './game/worldLayouts';
import {
  DEFAULT_OWNED_FASHION_IDS,
  FASHION_CATALOG,
  isFashionUnlocked,
} from './game/fashionCatalog';
import { soundFx } from './game/soundFx';
import type {
  AccessoryStyle,
  AnimalEntity,
  AnimalKind,
  AuraStyle,
  ChatMessage,
  EyewearStyle,
  FarmTile,
  FurnitureKind,
  GameScreenState,
  GlobalMultiplayerState,
  HatStyle,
  InteriorKind,
  MarketListing,
  FarmJobTask,
  OnlinePlayer,
  OutfitStyle,
  PlayerProgress,
  RoomState,
  Season,
  WorldMapId,
} from './game/types';
import {
  findReturnSpawn,
  isCaveMapId,
  isWorldMapId,
  type RegionPortalDef,
  WORLD_MAPS,
} from './game/worldMaps';
import { useViewportLayout } from './game/useViewportLayout';
import {
  type ContextPrompt,
  Farm3DViewport,
  type Farm3DViewportHandle,
} from './game3d/Farm3DViewport';
import { Farm2DViewport } from './game2d/Farm2DViewport';

type ActiveModal =
  | null
  | { type: 'romance'; villagerId?: string; tab?: 'villagers' | 'quests'; scheduleHint?: string }
  | { type: 'shop' }
  | { type: 'service'; kind: VillageServiceKind }
  | { type: 'guild_market'; tab?: 'guild' | 'market' }
  | { type: 'employment' }
  | { type: 'festival' }
  | { type: 'animals' }
  | { type: 'bag'; tab?: 'bag' | 'storage' | 'outfit' }
  | { type: 'planting'; tab?: 'planting' | 'decor' }
  | { type: 'map' }
  | { type: 'settings' }
  | { type: 'cooking' }
  | { type: 'house_decor' };

const STORAGE_KEY = 'sunvale_harvest_player_v1';
const CLOUD_TOKEN_KEY = 'cozy_farming_supabase_access_token_v1';
const CLOUD_REFRESH_TOKEN_KEY = 'cozy_farming_supabase_refresh_token_v1';
const GUEST_ID_KEY = 'cozy_farming_guest_id_v1';
const ensureLocalGuestSession = () => {
  try {
    let guestId = localStorage.getItem(GUEST_ID_KEY);
    if (!guestId) {
      guestId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(GUEST_ID_KEY, guestId);
    }
    localStorage.setItem('cozy_farming_account_type_v1', 'guest');
    window.dispatchEvent(new Event('cozy-auth-changed'));
    return guestId;
  } catch {
    return '';
  }
};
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
    pickaxeLevel: 1,
    hoeLevel: 1,
    discoveredMaps: ['meadow'],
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
      { itemId: 'fishing_rod', quantity: 1 },
      { itemId: 'pickaxe', quantity: 1 },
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
    outfitStyle: 'overalls',
    accessory: 'none',
    eyewear: 'none',
    aura: 'none',
    ownedFashionIds: [...DEFAULT_OWNED_FASHION_IDS],
    characterId: 'farmer_male',
    furniture: [{ id: 'furn_init_1', kind: 'plant_pot', x: 3.6, z: -2.9, rotation: 0 }],
    npcMemories: {},
    hotbarSelection: 0,
  };
}

function hasExistingSave(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

function loadPlayerProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProgress;
      if (parsed && parsed.playerId && Array.isArray(parsed.inventory)) {
        const hasRod = parsed.inventory.some((s) => s.itemId === 'fishing_rod');
        let nextInv = hasRod
          ? [...parsed.inventory]
          : [
              ...parsed.inventory.slice(0, 3),
              { itemId: 'fishing_rod', quantity: 1 },
              ...parsed.inventory.slice(3),
            ];
        if (!nextInv.some((s) => s.itemId === 'pickaxe')) {
          const insertIdx = Math.min(4, nextInv.length);
          nextInv = [
            ...nextInv.slice(0, insertIdx),
            { itemId: 'pickaxe', quantity: 1 },
            ...nextInv.slice(insertIdx),
          ];
        }
        return {
          ...parsed,
          pickaxeLevel: parsed.pickaxeLevel || 1,
          hoeLevel: parsed.hoeLevel || 1,
          discoveredMaps:
            Array.isArray(parsed.discoveredMaps) && parsed.discoveredMaps.length > 0
              ? parsed.discoveredMaps
              : ['meadow'],
          inventory: nextInv,
          storage: Array.isArray(parsed.storage) ? parsed.storage : [],
          hatStyle: parsed.hatStyle || 'straw',
          outfitStyle: parsed.outfitStyle || 'overalls',
          accessory: parsed.accessory || 'none',
          eyewear: parsed.eyewear || 'none',
          aura: parsed.aura || 'none',
          ownedFashionIds: Array.from(
            new Set([
              ...DEFAULT_OWNED_FASHION_IDS,
              ...(Array.isArray(parsed.ownedFashionIds) ? parsed.ownedFashionIds : []),
            ])
          ),
          characterId: parsed.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
          furniture: Array.isArray(parsed.furniture)
            ? parsed.furniture
            : [{ id: 'furn_init_1', kind: 'plant_pot', x: 3.6, z: -2.9, rotation: 0 }],
          npcMemories: parsed.npcMemories || {},
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return createDefaultPlayer();
}

function createPreviewRoom(roomId: string): RoomState {
  const requestedMapId = roomId.includes('::') ? roomId.split('::')[0] : 'meadow';
  const mapId: WorldMapId = isWorldMapId(requestedMapId) ? requestedMapId : 'meadow';
  const season: Season =
    mapId === 'frostpeak' || mapId === 'ice_cavern'
      ? 'winter'
      : mapId === 'goldenfield'
        ? 'autumn'
        : mapId === 'suncoast' || mapId === 'starlight_island' || mapId === 'moonlake'
          ? 'summer'
          : 'spring';
  return {
    roomId,
    mapId,
    layoutVersion: CURRENT_LAYOUT_VERSION,
    expandedFarmUnlocked: false,
    openedChests: [],
    width: 28,
    height: 18,
    year: 1,
    season,
    day: 1,
    weather: mapId === 'frostpeak' ? 'snow' : 'sunny',
    tomorrowWeather: pickWeatherForSeason(season),
    tiles: createRegionGrid(mapId, season),
    animals: mapId === 'meadow' ? createInitialAnimals() : [],
    festivalAttendees: [],
    lastUpdated: Date.now(),
  };
}

export default function App() {
  const use2DRenderer = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('renderer') === '2d';
  const ActiveFarmViewport = use2DRenderer ? Farm2DViewport : Farm3DViewport;
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [hasSavedGame, setHasSavedGame] = useState<boolean>(hasExistingSave);
  const [authToken, setAuthToken] = useState<string>(() => {
    try { return localStorage.getItem(CLOUD_TOKEN_KEY) || ''; } catch { return ''; }
  });
  const [screenState, setScreenState] = useState<GameScreenState>(
    initialAutostart ? 'playing' : 'title'
  );
  const [player, setPlayer] = useState<PlayerProgress>(loadPlayerProgress);
  const [roomId, setRoomId] = useState<string>('sunvale-1');
  const [room, setRoom] = useState<RoomState | null>(() => createPreviewRoom('sunvale-1'));
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>([]);
  const [globalState, setGlobalState] = useState<GlobalMultiplayerState>({
    guilds: [],
    market: [],
    employmentJobs: [],
    announcements: [],
  });
  const [roomChats, setRoomChats] = useState<ChatMessage[]>([]);
  const [guildChats, setGuildChats] = useState<ChatMessage[]>([]);
  const [serverChats, setServerChats] = useState<ChatMessage[]>([]);
  const [activeChatChannel, setActiveChatChannel] = useState<'room' | 'server'>('room');
  const [announcementInput, setAnnouncementInput] = useState('');
  const [isMayor, setIsMayor] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [cameraZoom, setCameraZoom] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [liveUpdateState, setLiveUpdateState] = useState<LiveUpdateState | null>(null);
  const [showLiveContentNotice, setShowLiveContentNotice] = useState(false);
  const [liveUpdateDismissed, setLiveUpdateDismissed] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState(0.28);
  const [playerTilePos, setPlayerTilePos] = useState({ x: 7, y: 8 });
  const [sceneLocation, setSceneLocation] = useState<'exterior' | 'interior'>('exterior');
  const [interiorKind, setInteriorKind] = useState<InteriorKind>('farmhouse');
  const [pendingSpawn, setPendingSpawn] = useState<{ mapId: WorldMapId; x: number; y: number } | null>(null);
  const [contextPrompt, setContextPrompt] = useState<ContextPrompt | null>(null);
  const [fishingState, setFishingState] = useState<'idle' | 'casting' | 'waiting' | 'bite'>('idle');
  const [showMobileControls, setShowMobileControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      window.innerWidth < 768
    );
  });
  const { isShortLandscape, isTouchDevice, isFullscreen, toggleLandscapeFullscreen } =
    useViewportLayout();

  const viewportRef = useRef<Farm3DViewportHandle | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fishTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const pendingTileRollbacksRef = useRef<Map<string, FarmTile[]>>(new Map());
  const actionReqSeqRef = useRef(0);
  const playerRef = useRef(player);
  playerRef.current = player;
  const roomRef = useRef(room);
  roomRef.current = room;
  const globalRef = useRef(globalState);
  globalRef.current = globalState;
  const fishingStateRef = useRef(fishingState);
  fishingStateRef.current = fishingState;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3400);
  }, []);

  const handleToggleLandscapeFullscreen = useCallback(async () => {
    const wasFullscreen = Boolean(document.fullscreenElement);
    const res = await toggleLandscapeFullscreen();
    if (!wasFullscreen) {
      if (res.entered && res.orientationLocked) {
        showToast('เปิดโหมดเล่นแนวนอนเต็มจอแล้ว!');
      } else if (res.entered) {
        showToast('เข้าสู่โหมดเต็มจอแล้ว · หมุนเครื่องเป็นแนวนอนเพื่อเล่นได้ถนัดยิ่งขึ้น!');
      } else {
        showToast('หมุนโทรศัพท์เป็นแนวนอนเพื่อเล่นเต็มจอได้เลย (บางเบราว์เซอร์ต้องหมุนเครื่องเอง)');
      }
    }
  }, [toggleLandscapeFullscreen, showToast]);

  const clearFishTimers = useCallback(() => {
    fishTimersRef.current.forEach((t) => clearTimeout(t));
    fishTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearFishTimers();
  }, [clearFishTimers]);

  useEffect(() => {
    const syncAuthToken = () => {
      let nextToken = '';
      try { nextToken = localStorage.getItem(CLOUD_TOKEN_KEY) || ''; } catch { nextToken = ''; }
      setAuthToken(nextToken);
      if (!nextToken) setScreenState('title');
    };
    window.addEventListener('cozy-auth-changed', syncAuthToken);
    return () => window.removeEventListener('cozy-auth-changed', syncAuthToken);
  }, []);

  // Poll trusted version metadata and data-only live content; never execute remote JavaScript.
  useEffect(() => {
    let active = true;
    const checkLiveUpdates = async () => {
      try {
        const result = await fetchLiveUpdates();
        if (!active) return;
        setLiveUpdateState(result);
        const contentVersion = result.content?.contentVersion || '';
        let seenVersion = '';
        try { seenVersion = localStorage.getItem('cozy_live_content_version_v1') || ''; } catch { /* optional storage */ }
        setShowLiveContentNotice(Boolean(contentVersion && contentVersion !== seenVersion &&
          (result.content?.announcement || (result.content?.patchNotes?.length || 0) > 0)));
        setLiveUpdateDismissed(false);
      } catch {
        // Keep the game playable when the update service is temporarily unavailable.
      }
    };
    void checkLiveUpdates();
    const interval = window.setInterval(() => void checkLiveUpdates(), 5 * 60 * 1000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);
  // Sync body state attribute
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Persist player progress (debounced so rapid farm actions don't block main thread)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
        setHasSavedGame((prev) => (prev ? prev : true));
      } catch {
        // ignore
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [player]);

  useEffect(() => {
    const flushSave = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(playerRef.current));
      } catch {
        // ignore
      }
    };
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.removeEventListener('beforeunload', flushSave);
      flushSave();
    };
  }, []);

  // Keep preview room aligned with selected biome while on title screen before WS responds
  useEffect(() => {
    if (screenState === 'title') {
      setRoom((prev) => {
        const expectedMapId = roomId.includes('::') ? roomId.split('::')[0] : 'meadow';
        if (!prev || prev.roomId !== roomId || prev.mapId !== expectedMapId) {
          return createPreviewRoom(roomId);
        }
        return prev;
      });
    }
  }, [roomId, screenState]);

  // Track discovered regions automatically
  useEffect(() => {
    const activeMapId = room?.mapId;
    if (screenState !== 'playing' || !activeMapId) return;
    setPlayer((prev) => {
      const existing = prev.discoveredMaps || ['meadow'];
      if (existing.includes(activeMapId)) return prev;
      return { ...prev, discoveredMaps: [...existing, activeMapId] };
    });
  }, [room?.mapId, screenState]);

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
      return {
        ...prev,
        inventory: nextInv,
        hotbarSelection: Math.min(prev.hotbarSelection, Math.max(0, nextInv.length - 1)),
      };
    });
  }, []);

  const activeGuild = useMemo(
    () => globalState.guilds.find((g) => g.id === player.guildId) || null,
    [globalState.guilds, player.guildId]
  );

  // WebSocket Multiplayer Connection (connects in both title & playing for live 3D state)
  useEffect(() => {
    let closedByCleanup = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const ws = new WebSocket(getGameWebSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        // Send the access token as the first WebSocket frame, never in the URL.
        ws.send(JSON.stringify({ type: 'authenticate', accessToken: authToken }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'auth_success') {
            setIsMayor(Boolean(msg.isMayor));
            if (typeof msg.playerId === 'string') {
              setPlayer((prev) => ({ ...prev, playerId: msg.playerId }));
            }
            ws.send(JSON.stringify({
              type: 'join_room',
              roomId,
              playerName: playerRef.current.playerName || 'ต้นกล้า',
              color: playerRef.current.avatarColor,
              hatColor: '#f59e0b',
              hatStyle: playerRef.current.hatStyle || 'straw',
              outfitStyle: playerRef.current.outfitStyle || 'overalls',
              accessory: playerRef.current.accessory || 'none',
              eyewear: playerRef.current.eyewear || 'none',
              aura: playerRef.current.aura || 'none',
              characterId: playerRef.current.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
            }));
          } else if (msg.type === 'init_state') {
            setRoom(msg.room);
            setOnlinePlayers(msg.players || []);
            if (msg.global) setGlobalState(msg.global);
            if (msg.chatHistory) setRoomChats(msg.chatHistory);
            if (msg.serverChatHistory) setServerChats(msg.serverChatHistory);
          } else if (msg.type === 'auth_error') {
            void (async () => {
              const refreshToken = (() => {
                try { return localStorage.getItem(CLOUD_REFRESH_TOKEN_KEY) || ''; } catch { return ''; }
              })();
              if (refreshToken) {
                try {
                  const response = await fetch(resolveGameApiUrl('/api/auth/refresh'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refreshToken }),
                  });
                  const data = await response.json();
                  if (response.ok && data.access_token && data.refresh_token) {
                    localStorage.setItem(CLOUD_TOKEN_KEY, data.access_token);
                    localStorage.setItem(CLOUD_REFRESH_TOKEN_KEY, data.refresh_token);
                    setScreenState('title');
                    setActiveModal({ type: 'settings' });
                    setAuthToken(data.access_token);
                    window.dispatchEvent(new Event('cozy-auth-changed'));
                    showToast('ต่ออายุบัญชีออนไลน์แล้ว กำลังเชื่อมต่อใหม่');
                    return;
                  }
                } catch { /* fall through to sign-in */ }
              }
              try {
                localStorage.removeItem(CLOUD_TOKEN_KEY);
                localStorage.removeItem(CLOUD_REFRESH_TOKEN_KEY);
              } catch { /* ignore */ }
              setAuthToken('');
              setScreenState('title');
              setActiveModal({ type: 'settings' });
              showToast('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
            })();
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
            if (msg.requestId && pendingTileRollbacksRef.current.has(msg.requestId)) {
              const prevTiles = pendingTileRollbacksRef.current.get(msg.requestId);
              pendingTileRollbacksRef.current.delete(msg.requestId);
              if (!msg.ok && prevTiles && prevTiles.length > 0) {
                setRoom((prev) => {
                  if (!prev) return prev;
                  const map = new Map<string, FarmTile>(prevTiles.map((t) => [`${t.x},${t.y}`, t]));
                  return {
                    ...prev,
                    tiles: prev.tiles.map((t) => map.get(`${t.x},${t.y}`) || t),
                  };
                });
              }
            }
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
              const verb = def?.category === 'mineral' ? 'ขุดแร่ได้' : 'เก็บเกี่ยว';
              showToast(`${verb} ${def?.nameTh || msg.harvested.itemId} x${msg.harvested.quantity}!`);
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
          } else if (msg.type === 'animal_removed') {
            setRoom((prev) =>
              prev
                ? {
                    ...prev,
                    animals: prev.animals.filter((a) => a.id !== msg.animalId),
                  }
                : prev
            );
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
            if (cm.channel === 'server') {
              setServerChats((prev) => [...prev.slice(-49), cm]);
            } else if (cm.channel === 'guild') {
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
          } else if (msg.type === 'server_announcement') {
            const announcement = msg.announcement;
            if (announcement?.text) {
              showToast(`📢 ประกาศจากผู้ใหญ่บ้าน: ${announcement.text}`);
              setGlobalState((prev) => ({
                ...prev,
                announcements: [...(prev.announcements || []).filter((a) => a.id !== announcement.id), announcement].slice(-20),
              }));
            }
          } else if (msg.type === 'mayor_announcement_result') {
            showToast(msg.messageTh || (msg.ok ? 'ประกาศสำเร็จ' : 'ประกาศไม่สำเร็จ'));
          } else if (msg.type === 'employment_result') {
            showToast(msg.messageTh || (msg.ok ? 'ดำเนินการสำเร็จ' : 'ดำเนินการไม่สำเร็จ'));
          } else if (msg.type === 'employment_hired') {
            if (typeof msg.roomId === 'string' && msg.roomId) setRoomId(msg.roomId);
            showToast('ได้รับจ้างงานแล้ว กำลังเข้าฟาร์มผู้ว่าจ้าง');
          } else if (msg.type === 'wallet_update') {
            const balance = Math.floor(Number(msg.balance));
            if (Number.isSafeInteger(balance) && balance >= 0) {
              setPlayer((prev) => ({ ...prev, gold: balance }));
            }
          } else if (msg.type === 'employment_refund') {
            if (Number(msg.amount) > 0) showToast('คืนงบจ้างงานที่ไม่ได้ใช้แล้ว');
          } else if (msg.type === 'employment_payout') {
            soundFx.playCoin();
            showToast(`ทำงาน ${msg.title || 'ฟาร์ม'} สำเร็จ รับค่าจ้างเข้ากระเป๋าเซิร์ฟเวอร์แล้ว`);
          } else if (msg.type === 'global_updated') {
            setGlobalState({ guilds: msg.global?.guilds || [], market: msg.global?.market || [], employmentJobs: msg.global?.employmentJobs || [], announcements: msg.global?.announcements || [] });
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

      ws.onclose = (event) => {
        if (!closedByCleanup && event.code !== 1008 && authToken) {
          reconnectTimer = setTimeout(connect, 1500);
        }
      };
    };

    if (!authToken) {
      wsRef.current = null;
      return () => { closedByCleanup = true; };
    }

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [roomId, authToken, addInventoryItem, consumeInventoryItem, showToast]);

  const sendWs = useCallback((payload: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const triggerAdvanceDay = useCallback(() => {
    if (sendWs({ type: 'advance_day' })) return;
    // Offline/preview fallback when WebSocket isn't active
    setRoom((prev) => {
      if (!prev) return prev;
      const cal = advanceCalendarDay(prev.year, prev.season, prev.day);
      const { tiles: nextTiles } = advanceAllTilesDay(prev.tiles, prev.season, prev.weather);
      const nextWeather = prev.tomorrowWeather;
      return {
        ...prev,
        year: cal.year,
        season: cal.season,
        day: cal.day,
        weather: nextWeather,
        tomorrowWeather: pickWeatherForSeason(cal.season),
        tiles: nextTiles,
      };
    });
    setTimeOfDay(0.25);
    setPlayer((prev) => ({
      ...prev,
      stamina: prev.maxStamina,
      talkedToday: {},
      giftedToday: {},
    }));
    soundFx.playFanfare();
    showToast('พักผ่อนรับเช้าวันใหม่เรียบร้อย! พลังงานเต็มแล้ว');
  }, [sendWs, showToast]);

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

  const handleContinueGame = useCallback(() => {
    if (!authToken) ensureLocalGuestSession();
    (document.activeElement as HTMLElement | null)?.blur?.();
    setPlayer((prev) => ({
      ...prev,
      playerName: prev.playerName.trim() || 'ต้นกล้า',
    }));
    setScreenState('playing');
  }, [authToken]);

  const handleGuestLogin = useCallback(() => {
    ensureLocalGuestSession();
    handleContinueGame();
  }, [handleContinueGame]);

  const handleNewGame = useCallback(() => {
    if (!authToken) ensureLocalGuestSession();
    (document.activeElement as HTMLElement | null)?.blur?.();
    const fresh = createDefaultPlayer(playerRef.current.playerName.trim() || 'ต้นกล้า');
    const cur = playerRef.current;
    fresh.avatarColor = cur.avatarColor;
    fresh.hatStyle = isFashionUnlocked(DEFAULT_OWNED_FASHION_IDS, 'hat', cur.hatStyle || 'straw')
      ? cur.hatStyle || 'straw'
      : 'straw';
    fresh.outfitStyle = isFashionUnlocked(DEFAULT_OWNED_FASHION_IDS, 'outfit', cur.outfitStyle || 'overalls')
      ? cur.outfitStyle || 'overalls'
      : 'overalls';
    fresh.accessory = isFashionUnlocked(DEFAULT_OWNED_FASHION_IDS, 'accessory', cur.accessory || 'none')
      ? cur.accessory || 'none'
      : 'none';
    fresh.eyewear = isFashionUnlocked(DEFAULT_OWNED_FASHION_IDS, 'eyewear', cur.eyewear || 'none')
      ? cur.eyewear || 'none'
      : 'none';
    fresh.aura = isFashionUnlocked(DEFAULT_OWNED_FASHION_IDS, 'aura', cur.aura || 'none')
      ? cur.aura || 'none'
      : 'none';
    fresh.characterId =
      cur.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male';
    setPlayer(fresh);
    // Publish the newly selected farmer profile immediately, even before the
    // player takes the first step; remote clients otherwise keep the old avatar.
    sendWs({
      type: 'player_move',
      color: fresh.avatarColor,
      hatStyle: fresh.hatStyle || 'straw',
      outfitStyle: fresh.outfitStyle || 'overalls',
      accessory: fresh.accessory || 'none',
      eyewear: fresh.eyewear || 'none',
      aura: fresh.aura || 'none',
      characterId: fresh.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
    });
    setSceneLocation('exterior');
    setTimeOfDay(0.28);
    setFishingState('idle');
    clearFishTimers();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    setScreenState('playing');
    showToast('เริ่มต้นชีวิตชาวไร่ใหม่ ณ หุบเขาแสงตะวัน 3D!');
  }, [authToken, clearFishTimers, sendWs, showToast]);

  const handleSaveManual = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(playerRef.current));
      setHasSavedGame(true);
      soundFx.playCoin();
      showToast('บันทึกข้อมูลฟาร์มและกระเป๋าเรียบร้อยแล้ว!');
    } catch {
      showToast('ไม่สามารถบันทึกข้อมูลได้');
    }
  }, [showToast]);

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
        outfitStyle: playerRef.current.outfitStyle || 'overalls',
        accessory: playerRef.current.accessory || 'none',
        eyewear: playerRef.current.eyewear || 'none',
        aura: playerRef.current.aura || 'none',
        characterId: playerRef.current.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
      });
    },
    [sendWs]
  );

  const handleSceneLocationChange = useCallback(
    (loc: 'exterior' | 'interior', kind?: InteriorKind) => {
      soundFx.playDoor();
      setSceneLocation(loc);
      if (kind) setInteriorKind(kind);
      setContextPrompt(null);
      if (loc === 'interior') {
        const msgByKind: Record<InteriorKind, string> = {
          farmhouse: 'เข้ามาภายในบ้านไร่แล้ว · เดินไปที่เตียงเพื่อนอน หรือเตาไฟเพื่อทำอาหาร',
          storage_shed: 'เข้ามาในโรงเก็บของแล้ว · ตรวจสอบหีบเก็บของเพื่อฝาก/เบิกไอเทม',
          shop: 'ยินดีต้อนรับสู่ร้านค้าวิลโลว์บรู๊ค · เดินไปที่เคาน์เตอร์เพื่อซื้อขาย',
          blacksmith: 'เข้ามาในโรงตีเหล็กแล้ว · เดินไปที่ทั่งตีเหล็กเพื่ออัปเกรดเครื่องมือ',
          restaurant: 'เข้ามาในร้านอาหารวิลโลว์แล้ว · กดที่เคาน์เตอร์เพื่อสั่งอาหารหรือทำครัว',
          clinic: 'เข้ามาในคลินิกสุขภาพแล้ว · กดที่เตียงตรวจเพื่อรักษาและซื้อยา',
          inn: 'เข้ามาในโรงแรมวิลโลว์บรู๊คแล้ว · กดที่เคาน์เตอร์หรือเตียงเพื่อพักค้างคืน',
          npc_house: 'เข้ามาในบ้านพักชาวบ้านแล้ว · เดินสำรวจและพูดคุยทักทายได้เลย',
        };
        showToast(msgByKind[kind || 'farmhouse']);
      }
    },
    [showToast]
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
    (
      color: string,
      hatStyle: HatStyle,
      outfitStyle: OutfitStyle,
      accessory: AccessoryStyle,
      eyewear: EyewearStyle,
      aura: AuraStyle
    ) => {
      setPlayer((prev) => ({
        ...prev,
        avatarColor: color,
        hatStyle,
        outfitStyle,
        accessory,
        eyewear,
        aura,
      }));
      sendWs({
        type: 'player_move',
        color,
        hatStyle,
        outfitStyle,
        accessory,
        eyewear,
        aura,
        characterId: playerRef.current.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
      });
      showToast('อัปเดตชุดและแฟชั่นตัวละคร 3D เรียบร้อย!');
    },
    [sendWs, showToast]
  );

  const handleBuyFashion = useCallback(
    (fashionId: string) => {
      const def = FASHION_CATALOG.find((item) => item.id === fashionId);
      if (!def) return;
      const cur = playerRef.current;
      const ownedSet = new Set([...DEFAULT_OWNED_FASHION_IDS, ...(cur.ownedFashionIds || [])]);
      if (ownedSet.has(fashionId) || def.priceGold <= 0) {
        const nextHat = def.category === 'hat' ? (def.styleValue as HatStyle) : cur.hatStyle || 'straw';
        const nextOutfit = def.category === 'outfit' ? (def.styleValue as OutfitStyle) : cur.outfitStyle || 'overalls';
        const nextAcc = def.category === 'accessory' ? (def.styleValue as AccessoryStyle) : cur.accessory || 'none';
        const nextEye = def.category === 'eyewear' ? (def.styleValue as EyewearStyle) : cur.eyewear || 'none';
        const nextAura = def.category === 'aura' ? (def.styleValue as AuraStyle) : cur.aura || 'none';
        handleUpdateAppearance(cur.avatarColor, nextHat, nextOutfit, nextAcc, nextEye, nextAura);
        return;
      }
      if (cur.gold < def.priceGold) {
        showToast(`ทองไม่พอ! ต้องใช้ ${def.priceGold}G สำหรับ ${def.nameTh}`);
        return;
      }
      const nextHat = def.category === 'hat' ? (def.styleValue as HatStyle) : cur.hatStyle || 'straw';
      const nextOutfit = def.category === 'outfit' ? (def.styleValue as OutfitStyle) : cur.outfitStyle || 'overalls';
      const nextAcc = def.category === 'accessory' ? (def.styleValue as AccessoryStyle) : cur.accessory || 'none';
      const nextEye = def.category === 'eyewear' ? (def.styleValue as EyewearStyle) : cur.eyewear || 'none';
      const nextAura = def.category === 'aura' ? (def.styleValue as AuraStyle) : cur.aura || 'none';
      ownedSet.add(fashionId);
      setPlayer((prev) => ({
        ...prev,
        gold: prev.gold - def.priceGold,
        ownedFashionIds: Array.from(ownedSet),
        hatStyle: nextHat,
        outfitStyle: nextOutfit,
        accessory: nextAcc,
        eyewear: nextEye,
        aura: nextAura,
      }));
      sendWs({
        type: 'player_move',
        color: cur.avatarColor,
        hatStyle: nextHat,
        outfitStyle: nextOutfit,
        accessory: nextAcc,
        eyewear: nextEye,
        aura: nextAura,
        characterId: cur.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
      });
      soundFx.playFanfare();
      showToast(`ซื้อและสวมใส่ ${def.nameTh} เรียบร้อย! (-${def.priceGold}G)`);
    },
    [handleUpdateAppearance, sendWs, showToast]
  );

  // Fishing flow
  const handleFishingAction = useCallback(() => {
    const curState = fishingStateRef.current;
    const curPlayer = playerRef.current;

    if (curState === 'idle') {
      const hasRod = curPlayer.inventory.some((s) => s.itemId === 'fishing_rod');
      if (!hasRod) {
        showToast('ต้องมีเบ็ดตกปลาก่อน ซื้อได้ที่ร้านลุงสมชาย!');
        return;
      }
      if (curPlayer.stamina < 3) {
        showToast('พลังงานไม่พอสำหรับตกปลา!');
        return;
      }
      clearFishTimers();
      soundFx.playWater();
      setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 3) }));
      setFishingState('casting');
      showToast('เหวี่ยงเบ็ดตกปลาลงน้ำ... รอสักครู่');

      const t1 = setTimeout(() => {
        setFishingState('waiting');
      }, 350);

      const biteDelay = 1600 + Math.floor(Math.random() * 1800);
      const t2 = setTimeout(() => {
        setFishingState('bite');
        soundFx.playCoin();
        showToast('ปลากินเบ็ดแล้ว! กด [E] หรือคลิกเพื่อดึงปลาขึ้นมา!');

        const t3 = setTimeout(() => {
          if (fishingStateRef.current === 'bite') {
            setFishingState('idle');
            showToast('ปลาหลุดไปเสียแล้ว... ลองเหวี่ยงเบ็ดใหม่อีกครั้ง');
          }
        }, 2800);
        fishTimersRef.current.push(t3);
      }, biteDelay);

      fishTimersRef.current.push(t1, t2);
      return;
    }

    if (curState === 'casting' || curState === 'waiting') {
      clearFishTimers();
      setFishingState('idle');
      showToast('เก็บเบ็ดขึ้นจากน้ำแล้ว');
      return;
    }

    if (curState === 'bite') {
      clearFishTimers();
      setFishingState('idle');
      const curRoom = roomRef.current;
      const mapId = curRoom?.mapId || 'meadow';
      const roll = Math.random();
      const koiChance =
        mapId === 'moonlake' || mapId === 'suncoast' || mapId === 'starlight_island' || mapId === 'azure_grotto'
          ? 0.25
          : 0.1;
      const fishId =
        mapId === 'suncoast' || mapId === 'starlight_island'
          ? roll < 0.24
            ? 'golden_koi'
            : roll < 0.65
              ? 'river_trout'
              : 'seashell'
          : roll < koiChance
            ? 'golden_koi'
            : roll < 0.48
              ? 'river_trout'
              : 'crucian_carp';
      soundFx.playHarvest();
      addInventoryItem(fishId, 1);
      showToast(`ตกปลาสำเร็จ! ได้รับ ${ITEMS[fishId]?.nameTh || fishId} x1!`);
    }
  }, [clearFishTimers, addInventoryItem, showToast]);

  const applyOptimisticTiles = useCallback((nextTiles: FarmTile[], previousTiles: FarmTile[]): string => {
    const requestId = `act_${++actionReqSeqRef.current}`;
    if (nextTiles.length > 0) {
      if (pendingTileRollbacksRef.current.size > 20) {
        const oldestKey = pendingTileRollbacksRef.current.keys().next().value;
        if (oldestKey) pendingTileRollbacksRef.current.delete(oldestKey);
      }
      pendingTileRollbacksRef.current.set(requestId, previousTiles);
      const map = new Map<string, FarmTile>(nextTiles.map((t) => [`${t.x},${t.y}`, t]));
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          tiles: prev.tiles.map((t) => map.get(`${t.x},${t.y}`) || t),
        };
      });
    }
    return requestId;
  }, []);

  const handleTileInteract = useCallback(
    (tx: number, ty: number) => {
      const curRoom = roomRef.current;
      const curPlayer = playerRef.current;
      if (!curRoom) return;

      const tile = curRoom.tiles.find((t) => t.x === tx && t.y === ty);
      if (!tile) return;

      const wsConnected = wsRef.current?.readyState === WebSocket.OPEN;
      const slot = curPlayer.inventory[curPlayer.hotbarSelection];
      const itemDef = slot ? ITEMS[slot.itemId] : undefined;

      if (tile.kind === 'water') {
        if (itemDef?.id === 'fishing_rod') {
          handleFishingAction();
          return;
        }
        showToast('ตักน้ำใส่บัวรดน้ำเต็มแล้ว!');
        soundFx.playWater();
        return;
      }

      // Open Hidden Treasure Chest
      if (tile.forage?.kind === 'treasure_chest') {
        const chestLoot = tile.forage;
        soundFx.playTreasure();
        const requestId = applyOptimisticTiles([{ ...tile, forage: null }], [tile]);
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                openedChests: chestLoot.chestId
                  ? [...(prev.openedChests || []), chestLoot.chestId]
                  : prev.openedChests,
              }
            : prev
        );
        if (!wsConnected) {
          addInventoryItem(chestLoot.itemId, chestLoot.quantity);
          showToast(
            `เปิดหีบสมบัติลับ! ได้รับ ${ITEMS[chestLoot.itemId]?.nameTh || chestLoot.itemId} x${chestLoot.quantity}`
          );
        } else {
          sendWs({ type: 'farm_action', requestId, action: 'open_chest', tx, ty });
        }
        return;
      }

      // Collect Forageable (Mushroom, Herb, Berry, Flower, Wood, Seashell, Driftwood, Winter Herb)
      if (tile.forage) {
        const forageLoot = tile.forage;
        soundFx.playForage();
        const requestId = applyOptimisticTiles([{ ...tile, forage: null }], [tile]);
        if (!wsConnected) {
          addInventoryItem(forageLoot.itemId, forageLoot.quantity);
          showToast(
            `เก็บ ${ITEMS[forageLoot.itemId]?.nameTh || forageLoot.itemId} x${forageLoot.quantity}`
          );
        } else {
          sendWs({ type: 'farm_action', requestId, action: 'forage', tx, ty });
        }
        return;
      }

      // Harvest Fruit Orchard Trees
      if (tile.kind === 'tree' && tile.fruitReady) {
        soundFx.playHarvest();
        const requestId = applyOptimisticTiles([{ ...tile, fruitReady: false }], [tile]);
        if (!wsConnected) {
          addInventoryItem('apple', 2);
          showToast('เก็บแอปเปิลแดงจากสวนผลไม้ x2!');
        } else {
          sendWs({ type: 'farm_action', requestId, action: 'harvest_tree', tx, ty });
        }
        return;
      }

      // Expandable Farmland Unlock (350G)
      if (tile.expandablePlot && !curRoom.expandedFarmUnlocked) {
        if (curPlayer.gold < 350) {
          showToast('ต้องใช้ 350G เพื่อขยายแปลงเพาะปลูกฝั่งใต้!');
          return;
        }
        const plotTargets = curRoom.tiles.filter((t) => t.expandablePlot);
        const upgraded = plotTargets.map((t) => ({
          ...t,
          kind: 'farmable' as const,
          expandablePlot: false,
        }));
        soundFx.playFanfare();
        const requestId = applyOptimisticTiles(upgraded, plotTargets);
        setPlayer((p) => ({ ...p, gold: p.gold - 350 }));
        setRoom((prev) => (prev ? { ...prev, expandedFarmUnlocked: true } : prev));
        if (wsConnected) {
          sendWs({ type: 'farm_action', requestId, action: 'expand_farm', tx, ty });
        }
        showToast(`ขยายพื้นที่เพาะปลูกเพิ่มอีก ${upgraded.length} แปลงเรียบร้อย!`);
        return;
      }

      const isCave = isCaveMapId(curRoom.mapId);
      if (tile.ore || (tile.rock && (isCave || itemDef?.id === 'pickaxe'))) {
        const hasPickaxe = curPlayer.inventory.some((s) => s.itemId === 'pickaxe');
        if (!hasPickaxe) {
          showToast('ต้องมีอีเต้อขุดแร่ก่อน ซื้อได้ที่ร้านลุงสมชาย!');
          return;
        }
        const staminaCost = (curPlayer.pickaxeLevel || 1) >= 2 ? 2 : 3;
        if (curPlayer.stamina < staminaCost) {
          showToast('พลังงานไม่พอสำหรับขุดแร่! กินอาหาร หรือเข้านอนเพื่อฟื้นฟูพลัง');
          return;
        }
        soundFx.playMine();
        const requestId = applyOptimisticTiles(
          [{ ...tile, rock: false, ore: null }],
          [tile]
        );
        setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - staminaCost) }));
        if (!wsConnected) {
          const oreId = tile.ore === 'stone' || !tile.ore ? 'stone_ore' : tile.ore;
          const qty = (curPlayer.pickaxeLevel || 1) >= 3 && Math.random() < 0.45 ? 2 : 1;
          addInventoryItem(oreId, qty);
          showToast(`ขุดแร่ได้ ${ITEMS[oreId]?.nameTh || oreId} x${qty}!`);
        } else {
          sendWs({ type: 'farm_action', requestId, action: 'mine', tx, ty });
        }
        return;
      }

      // Smart harvest if mature or wilted crop is on tile when using basket/hand or clicking mature crop
      if (tile.crop && (itemDef?.id === 'hand' || tile.crop.stage >= (CROPS[tile.crop.cropId]?.maxStage || 3))) {
        if (curPlayer.stamina < 2) {
          showToast('พลังงานไม่พอ! กินอาหาร หรือเข้านอนในบ้านเพื่อฟื้นฟูพลัง');
          return;
        }
        const cropDef = CROPS[tile.crop.cropId];
        let nextCrop: FarmTile['crop'] = tile.crop;
        let canOptimistic = false;
        if (tile.crop.wilted) {
          nextCrop = null;
          canOptimistic = true;
        } else if (cropDef && tile.crop.stage >= cropDef.maxStage) {
          nextCrop = cropDef.regrows
            ? { ...tile.crop, stage: 1, daysGrown: Math.max(1, cropDef.daysToGrow - 2) }
            : null;
          canOptimistic = true;
        }
        const requestId = canOptimistic
          ? applyOptimisticTiles([{ ...tile, crop: nextCrop }], [tile])
          : undefined;
        setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 2) }));
        if (!wsConnected && canOptimistic && cropDef && !tile.crop.wilted) {
          soundFx.playHarvest();
          addInventoryItem(cropDef.id, 1);
          showToast(`เก็บเกี่ยว ${cropDef.nameTh} x1!`);
        } else {
          sendWs({ type: 'farm_action', requestId, action: 'harvest', tx, ty });
        }
        return;
      }

      if (!itemDef) return;

      if (itemDef.id === 'hoe') {
        if (curPlayer.stamina < 3) {
          showToast('พลังงานหมดแล้ว ลองพักผ่อนเข้านอนหรือกินข้าวกล่อง');
          return;
        }
        soundFx.playTill();
        if ((curPlayer.hoeLevel || 1) >= 2 && tile.kind === 'farmable' && !tile.weed && !tile.rock && !tile.crop?.wilted) {
          const coords = [
            [tx, ty],
            [tx - 1, ty],
            [tx + 1, ty],
          ];
          const prevs: FarmTile[] = [];
          const nexts: FarmTile[] = [];
          for (const [cx, cy] of coords) {
            const target = curRoom.tiles.find((t) => t.x === cx && t.y === cy);
            if (target && target.kind === 'farmable' && !target.tilled && !target.weed && !target.rock && !target.gadget) {
              prevs.push(target);
              nexts.push({ ...target, tilled: true });
            }
          }
          if (nexts.length > 0) {
            applyOptimisticTiles(nexts, prevs);
            setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 3) }));
            if (wsConnected) {
              nexts.forEach((nt) => {
                sendWs({ type: 'farm_action', action: 'till', tx: nt.x, ty: nt.y });
              });
            }
            return;
          }
        }
        let requestId: string | undefined;
        if (tile.kind === 'farmable') {
          if (tile.weed || tile.rock) {
            requestId = applyOptimisticTiles([{ ...tile, weed: false, rock: false }], [tile]);
          } else if (tile.crop?.wilted) {
            requestId = applyOptimisticTiles([{ ...tile, crop: null }], [tile]);
          } else if (!tile.tilled && !tile.gadget) {
            requestId = applyOptimisticTiles([{ ...tile, tilled: true }], [tile]);
          }
        }
        setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 3) }));
        sendWs({ type: 'farm_action', requestId, action: 'till', tx, ty });
      } else if (itemDef.id === 'watering_can') {
        if (curPlayer.stamina < 2) {
          showToast('พลังงานหมดแล้ว!');
          return;
        }
        soundFx.playWater();
        const isWide = curPlayer.wateringCanLevel >= 2;
        const coords = isWide
          ? [
              [tx, ty],
              [tx + 1, ty],
              [tx - 1, ty],
            ]
          : [[tx, ty]];
        const prevTargets: FarmTile[] = [];
        const nextTargets: FarmTile[] = [];
        for (const [cx, cy] of coords) {
          const target = curRoom.tiles.find((t) => t.x === cx && t.y === cy);
          if (target && target.tilled && !target.watered) {
            prevTargets.push(target);
            nextTargets.push({
              ...target,
              watered: true,
              crop: target.crop ? { ...target.crop, watered: true } : null,
            });
          }
        }
        const requestId =
          nextTargets.length > 0 ? applyOptimisticTiles(nextTargets, prevTargets) : undefined;
        setPlayer((p) => ({ ...p, stamina: Math.max(0, p.stamina - 2) }));
        sendWs({
          type: 'farm_action',
          requestId,
          action: isWide ? 'water_wide' : 'water',
          tx,
          ty,
        });
      } else if (itemDef.category === 'seed') {
        soundFx.playPlant();
        let requestId: string | undefined;
        const cropDef = itemDef.cropId ? CROPS[itemDef.cropId] : undefined;
        const isGreenhouse = tile.gadget === 'greenhouse_bed';
        if (
          cropDef &&
          tile.kind === 'farmable' &&
          tile.tilled &&
          !tile.crop &&
          !tile.weed &&
          !tile.rock &&
          (!tile.gadget || isGreenhouse) &&
          (cropDef.seasons.includes(curRoom.season) || isGreenhouse)
        ) {
          requestId = applyOptimisticTiles(
            [
              {
                ...tile,
                crop: {
                  cropId: cropDef.id,
                  stage: 0,
                  daysGrown: 0,
                  watered: tile.watered,
                  fertilized: false,
                  wilted: false,
                  qualityBonus: 0,
                },
              },
            ],
            [tile]
          );
        }
        if (!wsConnected && requestId) {
          consumeInventoryItem(itemDef.id, 1);
        }
        sendWs({ type: 'farm_action', requestId, action: 'plant', tx, ty, itemId: itemDef.id });
      } else if (itemDef.id === 'fertilizer') {
        soundFx.playPlant();
        let requestId: string | undefined;
        if (tile.crop && !tile.crop.wilted && !tile.crop.fertilized) {
          requestId = applyOptimisticTiles(
            [
              {
                ...tile,
                crop: {
                  ...tile.crop,
                  fertilized: true,
                  qualityBonus: Math.min(2, tile.crop.qualityBonus + 1),
                },
              },
            ],
            [tile]
          );
          if (!wsConnected) consumeInventoryItem('fertilizer', 1);
        }
        sendWs({ type: 'farm_action', requestId, action: 'fertilize', tx, ty, itemId: itemDef.id });
      } else if (itemDef.gadgetType) {
        soundFx.playTill();
        const gType = itemDef.gadgetType;
        const isFarmToolGadget =
          gType === 'sprinkler' || gType === 'scarecrow' || gType === 'greenhouse_bed';
        const validSurface = isFarmToolGadget
          ? tile.kind === 'farmable'
          : tile.kind === 'grass' ||
            tile.kind === 'farmable' ||
            ((gType === 'flower_bed' || gType === 'lamp_post' || gType === 'signpost') && tile.kind === 'plaza');
        let requestId: string | undefined;
        if (validSurface && !tile.weed && !tile.rock && !tile.gadget && (gType === 'greenhouse_bed' || !tile.crop)) {
          requestId = applyOptimisticTiles(
            [
              {
                ...tile,
                tilled: gType === 'greenhouse_bed' ? true : tile.tilled,
                gadget: gType,
              },
            ],
            [tile]
          );
          if (!wsConnected) consumeInventoryItem(itemDef.id, 1);
        }
        sendWs({ type: 'farm_action', requestId, action: 'place_gadget', tx, ty, itemId: itemDef.id });
      } else if (itemDef.staminaRestore) {
        consumeInventoryItem(itemDef.id, 1);
        soundFx.playHeart();
        setPlayer((p) => ({
          ...p,
          stamina: Math.min(p.maxStamina, p.stamina + itemDef.staminaRestore!),
        }));
        showToast(`รับประทาน ${itemDef.nameTh} +${itemDef.staminaRestore} พลังงาน!`);
      } else if (itemDef.id === 'hand') {
        let requestId: string | undefined;
        if (tile.weed || tile.rock || tile.crop?.wilted) {
          requestId = applyOptimisticTiles(
            [
              {
                ...tile,
                weed: false,
                rock: false,
                crop: tile.crop?.wilted ? null : tile.crop,
              },
            ],
            [tile]
          );
        } else if (tile.gadget && !tile.crop) {
          requestId = applyOptimisticTiles([{ ...tile, gadget: null }], [tile]);
          if (!wsConnected) addInventoryItem(tile.gadget, 1);
        }
        sendWs({ type: 'farm_action', requestId, action: 'clear', tx, ty });
      }
    },
    [sendWs, showToast, consumeInventoryItem, addInventoryItem, handleFishingAction, applyOptimisticTiles]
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

  const handleSellAnimal = useCallback(
    (animalId: string) => {
      const curRoom = roomRef.current;
      const target = curRoom?.animals.find((a) => a.id === animalId);
      if (!target) return;
      const info = ANIMAL_PRICES[target.kind];
      const payout = Math.round(info.price * 0.65);
      soundFx.playCoin();
      setPlayer((p) => ({ ...p, gold: p.gold + payout }));
      sendWs({ type: 'sell_animal', animalId });
      showToast(`ขาย ${target.nameTh} ได้รับเงิน +${payout}G!`);
    },
    [sendWs, showToast]
  );

  const handleBuildingInteract = useCallback(
    (buildingId: string) => {
      if (buildingId === 'farmhouse') {
        viewportRef.current?.enterHouse('farmhouse', 3.5, 5.4);
      } else if (buildingId === 'storage_shed') {
        setActiveModal({ type: 'bag', tab: 'storage' });
      } else if (buildingId === 'shop') {
        setActiveModal({ type: 'shop' });
      } else if (buildingId === 'blacksmith') {
        setActiveModal({ type: 'service', kind: 'blacksmith' });
      } else if (buildingId === 'restaurant') {
        setActiveModal({ type: 'service', kind: 'restaurant' });
      } else if (buildingId === 'clinic') {
        setActiveModal({ type: 'service', kind: 'clinic' });
      } else if (buildingId === 'inn') {
        setActiveModal({ type: 'service', kind: 'inn' });
      } else if (buildingId === 'npc_house') {
        setActiveModal({ type: 'romance', tab: 'villagers' });
      } else if (buildingId === 'barn' || buildingId === 'coop') {
        setActiveModal({ type: 'animals' });
      } else if (buildingId === 'guild_market') {
        setActiveModal({ type: 'guild_market', tab: 'market' });
      } else if (buildingId === 'fountain') {
        setActiveModal({ type: 'festival' });
      } else if (buildingId === 'windmill') {
        showToast('กังหันลมกรีนเวล · ช่วยเพิ่มประสิทธิภาพการแปรรูปและระบายอากาศฟาร์ม');
      } else if (buildingId === 'lighthouse') {
        showToast('ประภาคารซันเพทัล · ส่องทางให้เรือข้ามไปยังเกาะสตาร์ไลท์อย่างปลอดภัย');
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
    [activeGuild, consumeInventoryItem, showToast]
  );

  const handleInteriorInteract = useCallback(
    (
      id: 'bed' | 'stove' | 'storage_chest' | 'exit_door' | 'service_station',
      kind?: InteriorKind
    ) => {
      if (id === 'bed') {
        triggerAdvanceDay();
      } else if (id === 'stove') {
        setActiveModal({ type: 'cooking' });
      } else if (id === 'storage_chest') {
        setActiveModal({ type: 'bag', tab: 'storage' });
      } else if (id === 'exit_door') {
        viewportRef.current?.exitHouse();
      } else if (id === 'service_station') {
        const activeKind = kind || interiorKind;
        if (activeKind === 'shop') setActiveModal({ type: 'shop' });
        else if (activeKind === 'blacksmith') setActiveModal({ type: 'service', kind: 'blacksmith' });
        else if (activeKind === 'restaurant') setActiveModal({ type: 'service', kind: 'restaurant' });
        else if (activeKind === 'clinic') setActiveModal({ type: 'service', kind: 'clinic' });
        else if (activeKind === 'inn') setActiveModal({ type: 'service', kind: 'inn' });
        else if (activeKind === 'npc_house') setActiveModal({ type: 'romance', tab: 'villagers' });
        else if (activeKind === 'storage_shed') setActiveModal({ type: 'bag', tab: 'storage' });
      }
    },
    [triggerAdvanceDay, interiorKind]
  );

  const handlePortalTravel = useCallback(
    (portal: RegionPortalDef) => {
      soundFx.playDoor();
      const targetMapId = portal.targetMapId;
      setPendingSpawn({ mapId: targetMapId, x: portal.spawnTx, y: portal.spawnTy });
      setPlayerTilePos({ x: Math.floor(portal.spawnTx), y: Math.floor(portal.spawnTy) });
      setPlayer((prev) => {
        const cur = prev.discoveredMaps || ['meadow'];
        return cur.includes(targetMapId) ? prev : { ...prev, discoveredMaps: [...cur, targetMapId] };
      });
      const baseRoom = roomId.includes('::') ? roomId.split('::').slice(1).join('::') : roomId;
      const nextRoom = targetMapId === 'meadow' ? baseRoom : `${targetMapId}::${baseRoom}`;
      setRoomId(nextRoom);
      const meta = WORLD_MAPS.find((m) => m.id === targetMapId);
      showToast(`เดินทางไปยัง ${meta?.nameTh || targetMapId}!`);
    },
    [roomId, showToast]
  );

  // Cooking handler
  const handleCookRecipe = useCallback(
    (recipeId: string) => {
      const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
      if (!recipe) return;
      const curInv = playerRef.current.inventory;
      const canCook = recipe.ingredients.every(
        (ing) => (curInv.find((s) => s.itemId === ing.itemId)?.quantity || 0) >= ing.qty
      );
      if (!canCook) {
        showToast('วัตถุดิบยังไม่ครบสำหรับเมนูนี้');
        return;
      }
      recipe.ingredients.forEach((ing) => consumeInventoryItem(ing.itemId, ing.qty));
      soundFx.playCook();
      addInventoryItem(recipe.resultItemId, 1);
      showToast(`ปรุง ${recipe.nameTh} เสร็จหอมกรุ่นแล้ว!`);
    },
    [consumeInventoryItem, addInventoryItem, showToast]
  );

  // House Furniture handlers
  const handlePlaceFurniture = useCallback(
    (kind: FurnitureKind, itemId: string) => {
      consumeInventoryItem(itemId, 1);
      soundFx.playTill();
      setPlayer((prev) => ({
        ...prev,
        furniture: [
          ...(prev.furniture || []),
          {
            id: `furn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            kind,
            x: (Math.random() - 0.5) * 2.2,
            z: (Math.random() - 0.5) * 1.6,
            rotation: 0,
          },
        ],
      }));
      showToast(`จัดวาง ${FURNITURE_CATALOG[kind]?.nameTh || 'เฟอร์นิเจอร์'} ในบ้านแล้ว!`);
    },
    [consumeInventoryItem, showToast]
  );

  const handleMoveFurniture = useCallback((id: string, dx: number, dz: number) => {
    setPlayer((prev) => ({
      ...prev,
      furniture: (prev.furniture || []).map((f) =>
        f.id === id
          ? {
              ...f,
              x: Math.max(-4.8, Math.min(4.8, Number((f.x + dx).toFixed(2)))),
              z: Math.max(-3.5, Math.min(3.5, Number((f.z + dz).toFixed(2)))),
            }
          : f
      ),
    }));
  }, []);

  const handleRotateFurniture = useCallback((id: string) => {
    setPlayer((prev) => ({
      ...prev,
      furniture: (prev.furniture || []).map((f) =>
        f.id === id ? { ...f, rotation: (f.rotation + Math.PI / 2) % (Math.PI * 2) } : f
      ),
    }));
  }, []);

  const handleRemoveFurniture = useCallback(
    (id: string) => {
      const target = (playerRef.current.furniture || []).find((f) => f.id === id);
      if (!target) return;
      const meta = FURNITURE_CATALOG[target.kind];
      setPlayer((prev) => ({
        ...prev,
        furniture: (prev.furniture || []).filter((f) => f.id !== id),
      }));
      if (meta?.itemId) addInventoryItem(meta.itemId, 1);
      showToast(`เก็บ ${meta?.nameTh || 'เฟอร์นิเจอร์'} กลับเข้ากระเป๋าแล้ว`);
    },
    [addInventoryItem, showToast]
  );

  // Romance & Quest handlers (with memory tracking)
  const handleTalkVillager = useCallback((villagerId: string): string => {
    const v = VILLAGERS[villagerId];
    if (!v) return '';
    const already = playerRef.current.talkedToday[villagerId];
    const dayLabel = `วันที่ ${roomRef.current?.day || 1}`;
    if (!already) {
      soundFx.playHeart();
      setPlayer((prev) => {
        const oldMem = prev.npcMemories?.[villagerId] || [];
        return {
          ...prev,
          talkedToday: { ...prev.talkedToday, [villagerId]: true },
          hearts: {
            ...prev.hearts,
            [villagerId]: Math.min(10, (prev.hearts[villagerId] || 0) + 0.25),
          },
          npcMemories: {
            ...prev.npcMemories,
            [villagerId]: [...oldMem.slice(-8), `${dayLabel}: พูดคุยทักทายกันอย่างอบอุ่น`],
          },
        };
      });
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
      const dayLabel = `วันที่ ${roomRef.current?.day || 1}`;
      consumeInventoryItem(itemId, 1);
      soundFx.playHeart();
      setPlayer((prev) => {
        const oldMem = prev.npcMemories?.[villagerId] || [];
        return {
          ...prev,
          giftedToday: { ...prev.giftedToday, [villagerId]: true },
          hearts: {
            ...prev.hearts,
            [villagerId]: Math.min(10, (prev.hearts[villagerId] || 0) + res.heartsGain),
          },
          npcMemories: {
            ...prev.npcMemories,
            [villagerId]: [
              ...oldMem.slice(-8),
              `${dayLabel}: มอบ ${ITEMS[itemId]?.nameTh || itemId} (+${res.heartsGain}♥)`,
            ],
          },
        };
      });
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
      const dayLabel = `วันที่ ${roomRef.current?.day || 1}`;
      setPlayer((prev) => {
        const oldMem = prev.npcMemories?.[villagerId] || [];
        return {
          ...prev,
          marriedTo: villagerId,
          hearts: { ...prev.hearts, [villagerId]: 10 },
          npcMemories: {
            ...prev.npcMemories,
            [villagerId]: [...oldMem.slice(-8), `${dayLabel}: ขอแต่งงานด้วยขนนกสีฟ้า ♥`],
          },
        };
      });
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

  const seasonInfo = room ? SEASON_INFO[room.season] : SEASON_INFO.spring;
  const weatherInfo = room ? WEATHER_CATALOG[room.weather] : WEATHER_CATALOG.sunny;
  const tomorrowInfo = room
    ? WEATHER_CATALOG[room.tomorrowWeather]
    : WEATHER_CATALOG.rainy;
  const todayFestival = room ? getFestivalForDay(room.season, room.day) : null;
  const selectedSlot = player.inventory[player.hotbarSelection];
  const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;
  const currentBiomeMeta = WORLD_MAPS.find((m) => m.id === (room?.mapId || 'meadow')) || WORLD_MAPS[0];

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
      {liveUpdateState && !liveUpdateDismissed && (
        liveUpdateState.updateAvailable || liveUpdateState.updateRequired || showLiveContentNotice
      ) && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] w-[min(92vw,440px)] pointer-events-auto">
          <div className="rounded-2xl border-2 border-[#d9a441] bg-[#2b1b10]/95 p-3 text-[#fff7e6] shadow-2xl backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-sm text-[#fbd38d]">
                  {liveUpdateState.updateRequired ? 'ต้องอัปเดตแอปเพื่อเล่นต่อ' : liveUpdateState.updateAvailable ? 'มี Cozy-farming เวอร์ชันใหม่' : liveUpdateState.content?.announcement?.titleTh || 'มีเนื้อหาเกมใหม่'}
                </div>
                {liveUpdateState.content?.announcement?.messageTh && (
                  <p className="mt-1 text-xs leading-relaxed">{liveUpdateState.content.announcement.messageTh}</p>
                )}
                {!liveUpdateState.content?.announcement?.messageTh && showLiveContentNotice && (
                  <ul className="mt-1 list-disc pl-4 text-xs leading-relaxed">
                    {(liveUpdateState.content?.patchNotes || []).slice(0, 3).map((note, index) => <li key={index}>{note}</li>)}
                  </ul>
                )}
                {liveUpdateState.updateAvailable && <p className="mt-1 text-[11px] text-[#f7d9a5]">รุ่นล่าสุด {liveUpdateState.manifest?.latestAppVersion}</p>}
              </div>
              <button type="button" onClick={() => {
                setLiveUpdateDismissed(true);
                setShowLiveContentNotice(false);
                try { const version = liveUpdateState.content?.contentVersion; if (version) localStorage.setItem('cozy_live_content_version_v1', version); } catch { /* optional storage */ }
              }} className="shrink-0 rounded-lg border border-[#b68b55] px-2 py-1 text-xs">รับทราบ</button>
            </div>
            {liveUpdateState.updateAvailable && liveUpdateState.manifest?.apkDownloadUrl && (
              <a href={liveUpdateState.manifest.apkDownloadUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex rounded-lg bg-[#e9a83d] px-3 py-2 text-xs font-bold text-[#28170b]">ดาวน์โหลด APK รุ่นใหม่</a>
            )}
            {liveUpdateState.updateAvailable && !liveUpdateState.manifest?.apkDownloadUrl && (
              <p className="mt-2 text-[11px] text-[#f7d9a5]">มีเวอร์ชันใหม่ แต่ยังไม่ได้กำหนดลิงก์ดาวน์โหลด APK</p>
            )}
          </div>
        </div>
      )}

      {/* Real-time 3D Three.js World Canvas (always live, powers both Title & Gameplay) */}
      <ActiveFarmViewport
        ref={viewportRef}
        mode={screenState === 'title' ? 'title' : 'playing'}
        sceneLocation={sceneLocation}
        interiorKind={interiorKind}
        pendingSpawn={pendingSpawn}
        onConsumePendingSpawn={() => setPendingSpawn(null)}
        room={room}
        player={player}
        onlinePlayers={onlinePlayers}
        paused={screenState !== 'playing' || Boolean(activeModal)}
        timeOfDay={timeOfDay}
        isRunning={isRunning}
        cameraZoom={cameraZoom}
        fishingState={fishingState}
        onSceneLocationChange={handleSceneLocationChange}
        onPlayerMove={handlePlayerMove}
        onTileInteract={handleTileInteract}
        onAnimalInteract={handleAnimalInteract}
        onVillagerInteract={(vid, scheduleLabel) =>
          setActiveModal({ type: 'romance', villagerId: vid, tab: 'villagers', scheduleHint: scheduleLabel })
        }
        onBuildingInteract={handleBuildingInteract}
        onInteriorInteract={handleInteriorInteract}
        onFishingAction={handleFishingAction}
        onPortalTravel={handlePortalTravel}
        onPromptChange={setContextPrompt}
        onCameraZoomChange={setCameraZoom}
      />

      {/* Live 3D Title Overlay */}
      {screenState === 'title' && (
        <TitleScreen
          playerName={player.playerName}
          roomId={roomId}
          characterId={player.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male'}
          avatarColor={player.avatarColor}
          hatStyle={player.hatStyle || 'straw'}
          outfitStyle={player.outfitStyle || 'overalls'}
          accessory={player.accessory || 'none'}
          eyewear={player.eyewear || 'none'}
          aura={player.aura || 'none'}
          ownedFashionIds={player.ownedFashionIds}
          hasSavedGame={hasSavedGame}
          onOpenAccount={() => setActiveModal({ type: 'settings' })}
          onGuestLogin={handleGuestLogin}
          onChangeName={(name) => setPlayer((p) => ({ ...p, playerName: name }))}
          onChangeRoom={(r) => setRoomId(r)}
          onChangeCharacter={(characterId) => {
            setPlayer((p) => ({ ...p, characterId }));
            sendWs({ type: 'player_move', characterId });
          }}
          onChangeAppearance={(color, hatStyle, outfitStyle, accessory, eyewear, aura) => {
            setPlayer((p) => ({
              ...p,
              avatarColor: color,
              hatStyle,
              outfitStyle,
              accessory,
              eyewear,
              aura,
            }));
            sendWs({
              type: 'player_move',
              color,
              hatStyle,
              outfitStyle,
              accessory,
              eyewear,
              aura,
              characterId: playerRef.current.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
            });
          }}
          onContinueGame={handleContinueGame}
          onNewGame={handleNewGame}
          onToggleLandscapeFullscreen={handleToggleLandscapeFullscreen}
        />
      )}

      {/* Gameplay HUD */}
      {screenState !== 'title' && (
        <div
          className={`fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-area-hud ${
            isShortLandscape ? '' : 'sm:p-4'
          }`}
        >
          {/* TOP ROW */}
          <div className="flex items-start justify-between gap-2">
            {/* TOP-LEFT: Portrait + Stamina/Season Bars + Location Badge + Quest Card */}
            <div className={`flex flex-col items-start ${isShortLandscape ? 'gap-1' : 'gap-2'}`}>
              <div className={`pointer-events-auto flex items-center ${isShortLandscape ? 'gap-1.5' : 'gap-2 sm:gap-2.5'}`}>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="เปิดหน้าต่างชุดและกระเป๋า"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setActiveModal({ type: 'bag', tab: 'outfit' });
                  }}
                  className={`relative rounded-full bg-[#e6f3ff] border-[3px] border-[#6b3e1b] ring-2 ring-[#f4c55b] shadow-[0_4px_0_rgba(42,24,12,0.55)] flex items-center justify-center shrink-0 cursor-pointer hover:brightness-105 ${
                    isShortLandscape ? 'w-10 h-10' : 'w-14 h-14 sm:w-[68px] sm:h-[68px]'
                  }`}
                >
                  <FarmerAvatar
                    shirtColor={player.avatarColor}
                    hatStyle={player.hatStyle === 'none' || !player.hatStyle ? 'bandana' : player.hatStyle}
                    portraitOnly
                    size={isShortLandscape ? 38 : 56}
                    className="rounded-full"
                  />
                  <span
                    className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-[#6b3e1b] border border-[#f5d08a] font-mono-num font-bold text-[#fff8e1] leading-none whitespace-nowrap shadow ${
                      isShortLandscape ? 'text-[8px]' : 'text-[10px]'
                    }`}
                  >
                    Lv.{player.shopLevel}
                  </span>
                </button>

                <div className={`flex flex-col ${isShortLandscape ? 'gap-0.5 min-w-[106px]' : 'gap-1 min-w-[138px] sm:min-w-[172px]'}`}>
                  <div className="relative flex items-center">
                    <span
                      className={`z-10 -mr-2.5 rounded-full bg-[#ef4444] border-2 border-[#6b3e1b] shadow flex items-center justify-center shrink-0 ${
                        isShortLandscape ? 'w-4 h-4' : 'w-6 h-6'
                      }`}
                    >
                      <Heart className={`${isShortLandscape ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} text-white fill-white`} />
                    </span>
                    <div
                      className={`relative flex-1 bg-[#4a260e] border-2 border-[#6b3e1b] rounded-full overflow-hidden shadow-[inset_0_2px_3px_rgba(0,0,0,0.5)] ${
                        isShortLandscape ? 'h-4' : 'h-5'
                      }`}
                    >
                      <div
                        className="h-full bg-gradient-to-b from-[#f87171] via-[#ef4444] to-[#b91c1c] rounded-full transition-all duration-200"
                        style={{ width: '100%' }}
                      />
                      <span
                        className={`absolute inset-0 flex items-center justify-center pl-2 font-mono-num font-bold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] ${
                          isShortLandscape ? 'text-[9px]' : 'text-[11px]'
                        }`}
                      >
                        100 / 100
                      </span>
                    </div>
                  </div>

                  <div className="relative flex items-center">
                    <span
                      className={`z-10 -mr-2.5 rounded-full bg-[#38bdf8] border-2 border-[#6b3e1b] shadow flex items-center justify-center shrink-0 ${
                        isShortLandscape ? 'w-4 h-4' : 'w-6 h-6'
                      }`}
                    >
                      <Zap className={`${isShortLandscape ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} text-white fill-white`} />
                    </span>
                    <div
                      className={`relative flex-1 bg-[#24150b] border-2 border-[#6b3e1b] rounded-full overflow-hidden shadow-[inset_0_2px_3px_rgba(0,0,0,0.5)] ${
                        isShortLandscape ? 'h-4' : 'h-5'
                      }`}
                    >
                      <div
                        className="h-full bg-gradient-to-b from-[#7dd3fc] via-[#0ea5e9] to-[#0369a1] rounded-full transition-all duration-150"
                        style={{
                          width: `${Math.min(100, Math.round((player.stamina / player.maxStamina) * 100))}%`,
                        }}
                      />
                      <span
                        className={`absolute inset-0 flex items-center justify-center pl-2 font-mono-num font-bold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] ${
                          isShortLandscape ? 'text-[9px]' : 'text-[11px]'
                        }`}
                      >
                        {Math.round(player.stamina)} / {player.maxStamina}
                      </span>
                    </div>
                  </div>

                  {!isShortLandscape && (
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
                  )}
                </div>
              </div>

              {/* Location & Interior Quick Actions + Compact Landscape Quest Pill */}
              <div className="pointer-events-auto flex flex-wrap items-center gap-1">
                <span
                  className={`rounded-lg bg-[#221912]/85 border border-[#a97843] font-bold text-[#fde68a] flex items-center gap-1 shadow ${
                    isShortLandscape ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                  }`}
                >
                  <Home className={isShortLandscape ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                  <span>
                    {sceneLocation === 'interior'
                      ? interiorKind === 'shop'
                        ? 'ในร้านค้า'
                        : interiorKind === 'blacksmith'
                          ? 'ในโรงตีเหล็ก'
                          : interiorKind === 'restaurant'
                            ? 'ในร้านอาหาร'
                            : interiorKind === 'clinic'
                              ? 'ในคลินิก'
                              : interiorKind === 'inn'
                                ? 'ในโรงแรม'
                                : interiorKind === 'storage_shed'
                                  ? 'ในโรงเก็บของ'
                                  : interiorKind === 'npc_house'
                                    ? 'ในบ้านชาวบ้าน'
                                    : 'ในบ้านไร่ 3D'
                      : currentBiomeMeta.nameTh}
                  </span>
                </span>

                {isShortLandscape && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setActiveModal({ type: 'romance', tab: 'quests' });
                    }}
                    className="rounded-lg px-2 py-0.5 bg-[#221912]/85 border border-[#a97843] text-[10px] font-bold text-[#fbbf24] flex items-center gap-1 shadow max-w-[170px] cursor-pointer"
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-[#f59e0b] text-[#2c1708] text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                      !
                    </span>
                    <span className="truncate">
                      {activeQuest
                        ? `${activeQuest.titleTh} (${Math.min(activeQuestOwned, activeQuest.requiredQty)}/${activeQuest.requiredQty})`
                        : 'เควสครบแล้ว!'}
                    </span>
                  </button>
                )}

                {sceneLocation === 'interior' && (
                  <>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setActiveModal({ type: 'cooking' });
                      }}
                      className={`rounded-lg bg-[#ea580c] border border-[#7c2d12] text-white font-bold flex items-center gap-1 cursor-pointer shadow ${
                        isShortLandscape ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                      }`}
                    >
                      <Flame className={isShortLandscape ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                      <span>ทำอาหาร</span>
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setActiveModal({ type: 'house_decor' });
                      }}
                      className={`rounded-lg bg-[#f4dbb0] border border-[#6b3e1b] text-[#3b200d] font-bold flex items-center gap-1 cursor-pointer shadow ${
                        isShortLandscape ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                      }`}
                    >
                      <Sofa className={isShortLandscape ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                      <span>แต่งบ้าน</span>
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        viewportRef.current?.exitHouse();
                      }}
                      className={`rounded-lg bg-[#eedec0] border border-[#6b3e1b] text-[#3b200d] font-bold cursor-pointer shadow ${
                        isShortLandscape ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                      }`}
                    >
                      ออกนอกบ้าน
                    </button>
                  </>
                )}
              </div>

              {/* Full Active Quest Card (hidden in ultra-short mobile landscape where compact pill above is used) */}
              {!isShortLandscape && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setActiveModal({ type: 'romance', tab: 'quests' });
                  }}
                  className="pointer-events-auto text-left rounded-xl px-3 py-2 bg-[#221912]/78 border border-[#a97843]/80 text-[#fff8e6] shadow-lg max-w-[215px] sm:max-w-[250px] hover:bg-[#322216]/88 cursor-pointer transition-colors"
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
              )}
            </div>

            {/* TOP-RIGHT: Season/Day/Clock Plaque + Gold Pill + Actions + Mobile Horizontal Dock / Desktop MiniMap */}
            <div className={`flex flex-col items-end ${isShortLandscape ? 'gap-1' : 'gap-1.5'}`}>
              <div className={`flex items-center justify-end gap-1.5 ${isShortLandscape ? 'flex-nowrap' : 'flex-col items-end'}`}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setActiveModal({ type: 'festival' });
                  }}
                  className={`pointer-events-auto bg-[#f6deb1] border-[#6b3e1b] rounded-2xl shadow-[inset_0_0_0_2px_#fff1ce,0_3px_0_rgba(42,24,12,0.52)] flex items-center cursor-pointer hover:brightness-105 ${
                    isShortLandscape ? 'border-2 px-2 py-0.5 gap-1.5' : 'border-[3px] px-3 sm:px-3.5 py-1.5 gap-2.5'
                  } ${todayFestival ? 'ring-2 ring-[#fb7185]' : ''}`}
                >
                  <span
                    className={`rounded-full bg-gradient-to-br from-[#fde047] to-[#f59e0b] border-2 border-[#b45309] flex items-center justify-center shrink-0 shadow-sm ${
                      isShortLandscape ? 'w-5 h-5' : 'w-8 h-8'
                    }`}
                  >
                    {room?.weather === 'rainy' || room?.weather === 'storm' ? (
                      <CloudRain className={`${isShortLandscape ? 'w-3 h-3' : 'w-4 h-4'} text-[#1e3a8a]`} />
                    ) : room?.weather === 'snow' ? (
                      <CloudSnow className={`${isShortLandscape ? 'w-3 h-3' : 'w-4 h-4'} text-[#0369a1]`} />
                    ) : (
                      <Sun className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-5 h-5'} text-[#92400e]`} />
                    )}
                  </span>
                  <div className={`text-center leading-tight ${isShortLandscape ? 'flex items-center gap-1.5' : 'min-w-[92px] sm:min-w-[110px]'}`}>
                    <div className={`font-display font-bold text-[#4a260e] whitespace-nowrap ${isShortLandscape ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
                      {seasonInfo.nameTh} {isShortLandscape ? `ว.${room?.day || 1}` : `วันที่ ${room?.day || 1}`}
                    </div>
                    <div className={`font-mono-num font-bold text-[#5a3214] ${isShortLandscape ? 'text-[11px]' : 'text-sm sm:text-base'}`}>
                      {todayFestival ? `${gameClockLabel} · งาน` : gameClockLabel}
                    </div>
                  </div>
                </button>

                {/* Gold Pill + Save + Zoom + Landscape Fullscreen + Settings */}
                <div className="pointer-events-auto flex items-center gap-1">
                  <div
                    className={`bg-[#f6deb1] border-[#6b3e1b] rounded-full shadow-[inset_0_0_0_2px_#fff1ce,0_3px_0_rgba(42,24,12,0.48)] flex items-center justify-between ${
                      isShortLandscape ? 'border-2 pl-1 pr-2 py-0.5 gap-1 min-w-[68px]' : 'border-[3px] pl-1.5 pr-3.5 py-1 gap-2 min-w-[100px]'
                    }`}
                  >
                    <span
                      className={`rounded-full bg-gradient-to-br from-[#fde047] to-[#d97706] border-2 border-[#78350f] text-[#78350f] font-bold inline-flex items-center justify-center shrink-0 shadow-sm ${
                        isShortLandscape ? 'w-4 h-4 text-[8px]' : 'w-6 h-6 text-[10px]'
                      }`}
                    >
                      G
                    </span>
                    <span
                      data-testid="hud-gold"
                      className={`font-mono-num font-bold text-[#3f220d] ${isShortLandscape ? 'text-[11px]' : 'text-sm sm:text-base'}`}
                    >
                      {player.gold.toLocaleString()}
                    </span>
                  </div>

                  {!showMobileControls && (
                    <>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label="ซูมออก"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setCameraZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))));
                        }}
                        className="hidden sm:flex w-8 h-9 bg-[#f6deb1] border-[3px] border-[#6b3e1b] rounded-xl items-center justify-center hover:bg-[#fff3d6] cursor-pointer"
                      >
                        <ZoomOut className="w-4 h-4 text-[#4d2c14]" />
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label="ซูมเข้า"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setCameraZoom((z) => Math.min(1.65, Number((z + 0.15).toFixed(2))));
                        }}
                        className="hidden sm:flex w-8 h-9 bg-[#f6deb1] border-[3px] border-[#6b3e1b] rounded-xl items-center justify-center hover:bg-[#fff3d6] cursor-pointer"
                      >
                        <ZoomIn className="w-4 h-4 text-[#4d2c14]" />
                      </button>
                    </>
                  )}

                  {(isTouchDevice || isShortLandscape) && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={isFullscreen ? 'ออกจากเต็มจอ' : 'เต็มจอแนวนอน'}
                      title={isFullscreen ? 'ออกจากเต็มจอ' : 'เล่นเต็มจอแนวนอน'}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handleToggleLandscapeFullscreen();
                      }}
                      className={`bg-[#f6deb1] border-[#6b3e1b] rounded-xl shadow-[inset_0_0_0_2px_#fff1ce,0_3px_0_rgba(42,24,12,0.48)] flex items-center justify-center hover:bg-[#fff3d6] cursor-pointer ${
                        isShortLandscape ? 'w-7 h-7 border-2' : 'w-9 h-9 border-[3px]'
                      }`}
                    >
                      {isFullscreen ? (
                        <Minimize2 className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#c2410c]`} />
                      ) : (
                        <Maximize2 className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#0369a1]`} />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="บันทึกเกม"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleSaveManual();
                    }}
                    className={`bg-[#f6deb1] border-[#6b3e1b] rounded-xl shadow-[inset_0_0_0_2px_#fff1ce,0_3px_0_rgba(42,24,12,0.48)] flex items-center justify-center hover:bg-[#fff3d6] cursor-pointer ${
                      isShortLandscape ? 'w-7 h-7 border-2' : 'w-9 h-9 border-[3px]'
                    }`}
                  >
                    <Save className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#15803d]`} />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="ตั้งค่าเกม"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setActiveModal({ type: 'settings' });
                    }}
                    className={`bg-[#f6deb1] border-[#6b3e1b] rounded-xl shadow-[inset_0_0_0_2px_#fff1ce,0_3px_0_rgba(42,24,12,0.48)] flex items-center justify-center hover:bg-[#fff3d6] cursor-pointer ${
                      isShortLandscape ? 'w-7 h-7 border-2' : 'w-9 h-9 border-[3px]'
                    }`}
                  >
                    <Settings className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-5 h-5'} text-[#4d2c14]`} />
                  </button>
                </div>
              </div>

              {/* Mobile Horizontal Dock (Top-Right, avoids overlapping MobileControls in both landscape and portrait) */}
              {showMobileControls && (
                <div className="pointer-events-auto relative">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setMoreMenuOpen(false);
                        setActiveModal({ type: 'bag', tab: 'bag' });
                      }}
                      className={`rounded-xl bg-[#f4dbb0] border-2 border-[#6b3e1b] shadow-[inset_0_0_0_1px_#fff4d8,0_3px_0_rgba(42,24,12,0.5)] flex flex-col items-center justify-center hover:bg-[#fff3d2] cursor-pointer ${
                        isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
                      }`}
                    >
                      <Backpack className="w-4 h-4 text-[#9a4d12]" />
                      <span className="text-[8px] font-display font-bold text-[#3b200d] leading-none mt-0.5">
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
                      className={`rounded-xl bg-[#f4dbb0] border-2 border-[#6b3e1b] shadow-[inset_0_0_0_1px_#fff4d8,0_3px_0_rgba(42,24,12,0.5)] flex flex-col items-center justify-center hover:bg-[#fff3d2] cursor-pointer ${
                        isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
                      }`}
                    >
                      <MapIcon className="w-4 h-4 text-[#0284c7]" />
                      <span className="text-[8px] font-display font-bold text-[#3b200d] leading-none mt-0.5">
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
                      className={`rounded-xl bg-[#f4dbb0] border-2 border-[#6b3e1b] shadow-[inset_0_0_0_1px_#fff4d8,0_3px_0_rgba(42,24,12,0.5)] flex flex-col items-center justify-center hover:bg-[#fff3d2] cursor-pointer ${
                        isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
                      }`}
                    >
                      <Store className="w-4 h-4 text-[#b91c1c]" />
                      <span className="text-[8px] font-display font-bold text-[#3b200d] leading-none mt-0.5">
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
                      className={`rounded-xl border-2 border-[#6b3e1b] shadow-[inset_0_0_0_1px_#fff4d8,0_3px_0_rgba(42,24,12,0.5)] flex flex-col items-center justify-center cursor-pointer ${
                        isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
                      } ${
                        moreMenuOpen || todayFestival
                          ? 'bg-[#fde68a] ring-2 ring-[#f59e0b]'
                          : 'bg-[#f4dbb0] hover:bg-[#fff3d2]'
                      }`}
                    >
                      <Users className="w-4 h-4 text-[#6b3e1b]" />
                      <span className="text-[8px] font-display font-bold text-[#3b200d] leading-none mt-0.5">
                        เพื่อน
                      </span>
                    </button>
                  </div>

                  {moreMenuOpen && (
                    <div className="wood-panel rounded-xl p-2 w-52 max-h-[62dvh] overflow-y-auto pixel-scroll space-y-1 shadow-2xl absolute right-0 top-full mt-1.5 z-40">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setActiveModal({ type: 'bag', tab: 'outfit' });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#831843] bg-[#fdf2f8] hover:bg-[#fce7f3] flex items-center gap-2 cursor-pointer"
                      >
                        <Shirt className="w-4 h-4 text-[#db2777]" />
                        <span>แต่งตัว & แฟชั่น 3D</span>
                      </button>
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
                          setActiveModal({ type: 'employment' });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                      >
                        <BriefcaseBusiness className="w-4 h-4 text-[#a65d25]" />
                        <span>ตลาดแรงงาน / จ้างผู้เล่น</span>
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
                          setActiveModal({ type: 'cooking' });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                      >
                        <Flame className="w-4 h-4 text-[#ea580c]" />
                        <span>ทำอาหาร (สูตรครัวบ้านไร่)</span>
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
                          triggerAdvanceDay();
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
                </div>
              )}

              {/* Compact Minimap (Desktop only when not on short landscape) */}
              {sceneLocation === 'exterior' && !isShortLandscape && !showMobileControls && (
                <div
                  className="pointer-events-auto hidden sm:block cursor-pointer"
                  onClick={() => setActiveModal({ type: 'map' })}
                  title="คลิกเพื่อเปิดแผนที่ใหญ่"
                >
                  <FarmMiniMap
                    room={room}
                    playerX={playerTilePos.x}
                    playerY={playerTilePos.y}
                    onlinePlayers={onlinePlayers}
                    localPlayerId={player.playerId}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Center Toast Banner */}
          {toast && (
            <div className="mx-auto pointer-events-none px-3.5 py-1 rounded-xl bg-[#2c1708]/95 border-2 border-[#e89b3c] text-[#fdf3dc] text-xs sm:text-sm font-semibold shadow-lg text-center max-w-[90vw]">
              {toast}
            </div>
          )}

          {/* BOTTOM SECTION */}
          <div className="flex flex-col gap-1">
            {/* Context Interaction Prompt */}
            {(contextPrompt || fishingState !== 'idle') && !activeModal && (
              <div className="mx-auto pointer-events-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    viewportRef.current?.triggerAction();
                  }}
                  className={`px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full border-2 text-[11px] sm:text-xs font-display font-bold shadow-lg flex items-center gap-1.5 cursor-pointer ${
                    fishingState === 'bite'
                      ? 'bg-[#ef4444] border-[#fef08a] text-white animate-bounce'
                      : 'bg-[#2c1708]/90 border-[#f4c55b] text-[#fff8e1] hover:bg-[#4d2c14]'
                  }`}
                >
                  <span className="px-1.5 py-0.5 rounded bg-[#f59e0b] text-[#2c1708] font-mono-num text-[10px] font-bold">
                    E
                  </span>
                  <span>
                    {fishingState === 'bite'
                      ? 'ปลากินเบ็ด! กด [E] ดึงปลา!'
                      : fishingState !== 'idle'
                        ? 'กำลังรอปลากินเบ็ด... (กด E ยกเลิก)'
                        : contextPrompt?.labelTh}
                  </span>
                </button>
              </div>
            )}

            {/* BOTTOM ROW: Left Joystick Spacer (on short landscape) + Chat Ticker + Single-Row Hotbar + Right Dock/Spacer */}
            <div className="flex items-end justify-between gap-1.5 sm:gap-2">
              {showMobileControls && isShortLandscape && <div className="w-[98px] shrink-0" />}

              {/* Bottom-Left Co-op Chat Pill & Drawer */}
              <div className="pointer-events-auto relative shrink-0">
                {chatOpen && (
                  <div
                    className={`wood-panel rounded-xl p-2.5 sm:p-3 mb-2 space-y-2 shadow-2xl ${
                      isShortLandscape ? 'w-72 fixed left-1/2 -translate-x-1/2 bottom-16 z-40' : 'w-72 sm:w-80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#4d2c14]">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#0369a1]" />
                        <span>แชทสด · ห้อง {roomId} ({onlinePlayers.length || 1} คน)</span>
                      </span>
                      <button type="button" onClick={() => setChatOpen(false)} className="text-[#754f2f] hover:text-[#2f1f14] cursor-pointer">ซ่อน</button>
                    </div>
                    <div className="text-[11px] text-[#6e4c2f] truncate">
                      ออนไลน์: {onlinePlayers.map((p) => p.name).join(', ') || player.playerName}
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button type="button" onClick={() => setActiveChatChannel('room')} className={`rounded-md px-2 py-1 text-xs font-bold ${activeChatChannel === 'room' ? 'bg-[#8b5a2b] text-white' : 'bg-[#ead7b6] text-[#59391e]'}`}>แชทในห้อง</button>
                      <button type="button" onClick={() => setActiveChatChannel('server')} className={`rounded-md px-2 py-1 text-xs font-bold ${activeChatChannel === 'server' ? 'bg-[#8b5a2b] text-white' : 'bg-[#ead7b6] text-[#59391e]'}`}>แชททั้งเซิร์ฟ</button>
                    </div>
                    {(globalState.announcements || []).length > 0 && (
                      <div className="rounded-lg border border-[#d49b35] bg-[#fff2c8] p-2 space-y-1">
                        <div className="text-[11px] font-black text-[#875016]">📢 ประกาศล่าสุดจากผู้ใหญ่บ้าน</div>
                        <div className="text-xs text-[#543519] break-words">{globalState.announcements[globalState.announcements.length - 1].text}</div>
                        <div className="text-[10px] text-[#8b6a42]">{new Date(globalState.announcements[globalState.announcements.length - 1].createdAt).toLocaleString('th-TH')}</div>
                      </div>
                    )}
                    <div className={`overflow-y-auto bg-[#fffdf7] border border-[#bfa074] rounded-lg p-2 space-y-1 text-xs pixel-scroll ${isShortLandscape ? 'h-24' : 'h-36'}`}>
                      {(activeChatChannel === 'room' ? roomChats : serverChats).length === 0 ? (
                        <div className="text-[#785334]">{activeChatChannel === 'room' ? 'พิมพ์ทักทายเพื่อนในฟาร์มได้เลย!' : 'เริ่มพูดคุยกับผู้เล่นทุกห้องบนเซิร์ฟเวอร์'}</div>
                      ) : (
                        (activeChatChannel === 'room' ? roomChats : serverChats).map((c) => (
                          <div key={c.id} className="break-words">
                            <span className={`font-bold ${c.channel === 'server' ? 'text-[#176b58]' : 'text-[#8d4b18]'}`}>{c.senderName}: </span>
                            <span className="text-[#3f3023]">{c.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <form
                      className="flex gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!chatInput.trim()) return;
                        sendWs({ type: 'chat_message', channel: activeChatChannel, text: chatInput });
                        setChatInput('');
                      }}
                    >
                      <input
                        type="text"
                        maxLength={activeChatChannel === 'server' ? 180 : 140}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={activeChatChannel === 'room' ? 'ข้อความถึงคนในห้อง...' : 'ข้อความถึงทุกคนในเซิร์ฟ...'}
                        className="min-w-0 flex-1 px-2.5 py-1 rounded-md bg-white border border-[#8d5b34] text-xs"
                      />
                      <button type="submit" className="wood-btn px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer">ส่ง</button>
                    </form>
                    {isMayor && (
                      <form
                        className="border-t border-[#c7a77d] pt-2 space-y-1.5"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (announcementInput.trim().length < 3) return;
                          sendWs({ type: 'mayor_announcement', text: announcementInput });
                          setAnnouncementInput('');
                        }}
                      >
                        <div className="text-[11px] font-black text-[#8a4b16]">📢 แผงประกาศผู้ใหญ่บ้าน · ส่งถึงทั้งเซิร์ฟเวอร์</div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            maxLength={220}
                            value={announcementInput}
                            onChange={(e) => setAnnouncementInput(e.target.value)}
                            placeholder="เขียนประกาศถึงผู้เล่นทุกคน..."
                            className="min-w-0 flex-1 px-2.5 py-1 rounded-md bg-white border border-[#d49b35] text-xs"
                          />
                          <button type="submit" className="rounded-md bg-[#9a5b18] text-white px-2.5 py-1 text-xs font-bold cursor-pointer">ประกาศ</button>
                        </div>
                        <div className="text-[10px] text-[#7b6248]">ระบบตรวจสิทธิ์ผู้ใหญ่บ้านจากบัญชีที่ยืนยันแล้ว · จำกัด 30 วินาทีต่อประกาศ</div>
                      </form>
                    )}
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
                  className={`bg-[#1e1610]/78 border border-[#8d5b34]/75 rounded-full text-xs flex items-center gap-2 hover:bg-[#342317] cursor-pointer shadow-md ${
                    isShortLandscape
                      ? 'p-1.5'
                      : 'px-3 py-1.5 max-w-[44px] sm:max-w-[260px]'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-[#f59e0b] text-[#3b200d] inline-flex items-center justify-center shrink-0">
                    <MessageSquare className="w-3 h-3" />
                  </span>
                  {!isShortLandscape && (
                    <span className="hidden sm:inline truncate text-[#fff8e6] font-medium">
                      {latestChat
                        ? `${latestChat.senderName}: ${latestChat.text}`
                        : 'ยินดีต้อนรับสู่ Sunvale Harvest 3D!'}
                    </span>
                  )}
                </button>
              </div>

              {/* Bottom-Center Single-Row Wooden Hotbar */}
              <div className="pointer-events-auto flex-1 min-w-0 flex flex-col items-center gap-0.5 sm:gap-1">
                {selectedItem && (
                  <div
                    className={`rounded-full bg-[#24160c]/80 border border-[#a97843] text-[#fff8e6] flex items-center gap-2 max-w-full shadow ${
                      isShortLandscape ? 'px-2 py-0 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
                    }`}
                  >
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

                <div
                  className={`bg-[#ebd2a4] border-[#6b3e1b] rounded-2xl shadow-[inset_0_0_0_2px_#fff3d4,0_4px_0_rgba(42,24,12,0.58)] max-w-full overflow-x-auto pixel-scroll ${
                    isShortLandscape ? 'border-2 px-1 py-1' : 'border-[3px] px-1.5 sm:px-2 py-1.5'
                  }`}
                >
                  <div className={`flex items-center flex-nowrap ${isShortLandscape ? 'gap-0.5' : 'gap-1 sm:gap-1.5'}`}>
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
                          className={`relative rounded-xl flex flex-col items-center justify-center border-2 transition-transform shrink-0 cursor-pointer ${
                            isShortLandscape ? 'w-[34px] h-[34px]' : 'w-10 h-10 sm:w-12 sm:h-12'
                          } ${
                            active
                              ? 'bg-[#fffaf0] border-[#f59e0b] -translate-y-0.5 shadow-md ring-2 ring-[#fde047]'
                              : 'bg-[#f6e4be] border-[#a87543] hover:bg-[#fff6dc]'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-1 font-mono-num font-bold text-[#754f2f] ${
                              isShortLandscape ? 'text-[7px]' : 'text-[8px] sm:text-[9px]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <ItemIcon
                            itemId={slot.itemId}
                            size={isShortLandscape ? 20 : 26}
                            wateringCanLevel={player.wateringCanLevel}
                          />
                          {def.category !== 'tool' && (
                            <span
                              className={`absolute bottom-0 right-1 font-mono-num font-bold text-[#2f1f14] ${
                                isShortLandscape ? 'text-[8px]' : 'text-[9px] sm:text-[10px]'
                              }`}
                            >
                              {slot.quantity}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {showMobileControls ? (
                isShortLandscape ? (
                  <div className="w-[114px] shrink-0" />
                ) : (
                  <div className="w-[44px] shrink-0" />
                )
              ) : (
                /* Desktop Bottom-Right 4-Button Wooden Dock */
                <div className="pointer-events-auto relative shrink-0">
                  {moreMenuOpen && (
                    <div className="wood-panel rounded-xl p-2 w-52 space-y-1 shadow-2xl absolute right-full mr-2 bottom-0">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setActiveModal({ type: 'bag', tab: 'outfit' });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#831843] bg-[#fdf2f8] hover:bg-[#fce7f3] flex items-center gap-2 cursor-pointer"
                      >
                        <Shirt className="w-4 h-4 text-[#db2777]" />
                        <span>แต่งตัว & แฟชั่น 3D</span>
                      </button>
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
                          setActiveModal({ type: 'cooking' });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#2f1f14] hover:bg-[#fff7d6] flex items-center gap-2 cursor-pointer"
                      >
                        <Flame className="w-4 h-4 text-[#ea580c]" />
                        <span>ทำอาหาร (สูตรครัวบ้านไร่)</span>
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
                          triggerAdvanceDay();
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
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Virtual Joystick & Action Buttons */}
      {screenState === 'playing' && showMobileControls && !activeModal && (
        <MobileControls
          isRunning={isRunning}
          isShortLandscape={isShortLandscape}
          actionLabel={
            fishingState === 'bite'
              ? 'ดึงปลา!'
              : contextPrompt?.kind === 'villager'
                ? 'คุย'
                : contextPrompt?.kind === 'door_enter'
                  ? 'เข้าประตู'
                  : contextPrompt?.kind === 'door_exit'
                    ? 'ออกนอกประตู'
                    : contextPrompt?.kind === 'service_station'
                      ? 'ใช้บริการ'
                      : contextPrompt?.kind === 'portal'
                        ? 'เดินทาง'
                        : 'ใช้งาน'
          }
          onJoystickMove={(x, y) => viewportRef.current?.setJoystickVector(x, y)}
          onAction={() => viewportRef.current?.triggerAction()}
          onJump={() => viewportRef.current?.triggerJump()}
          onToggleRun={() => setIsRunning((v) => !v)}
          onRotateCamera={(delta) => viewportRef.current?.rotateCameraBy(delta)}
        />
      )}

      {/* Modals */}
      {activeModal?.type === 'romance' && (
        <RomanceQuestModal
          initialVillagerId={activeModal.villagerId}
          initialTab={activeModal.tab}
          scheduleHint={activeModal.scheduleHint}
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
          onOpenWardrobe={() => setActiveModal({ type: 'bag', tab: 'outfit' })}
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

      {activeModal?.type === 'employment' && (
        <EmploymentModal
          playerId={player.playerId}
          playerName={player.playerName}
          roomId={roomId}
          jobs={globalState.employmentJobs || []}
          onClose={() => setActiveModal(null)}
          onCreate={(input) => {
            const requestId = `emp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
            if (!sendWs({ type: 'employment_create', requestId, ...input })) {
              showToast('ยังไม่ได้เชื่อมต่อออนไลน์ ยังไม่ได้ลงประกาศหรือหักเงิน');
              return;
            }
            showToast('กำลังตรวจสอบยอดเงินและสำรองค่าจ้างจากเซิร์ฟเวอร์');
          }}
          onApply={(jobId) => sendWs({ type: 'employment_apply', jobId })}
          onDecide={(jobId, applicantId, accept) => sendWs({ type: 'employment_decide', jobId, applicantId, accept })}
          onCancel={(jobId) => sendWs({ type: 'employment_cancel', jobId })}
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
          onSellAnimal={handleSellAnimal}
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
          onBuyFashion={handleBuyFashion}
        />
      )}

      {activeModal?.type === 'cooking' && (
        <CookingModal
          player={player}
          onClose={() => setActiveModal(null)}
          onCookRecipe={handleCookRecipe}
        />
      )}

      {activeModal?.type === 'house_decor' && (
        <HouseDecorModal
          player={player}
          onClose={() => setActiveModal(null)}
          onPlaceFurniture={handlePlaceFurniture}
          onMoveFurniture={handleMoveFurniture}
          onRotateFurniture={handleRotateFurniture}
          onRemoveFurniture={handleRemoveFurniture}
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

      {activeModal?.type === 'service' && (
        <ServiceModal
          kind={activeModal.kind}
          player={player}
          weather={room?.weather || 'sunny'}
          guildLevel={activeGuild?.level || 1}
          onClose={() => setActiveModal(null)}
          onUpgradePickaxe={() => {
            const lvl = playerRef.current.pickaxeLevel || 1;
            const copper = playerRef.current.inventory.find((s) => s.itemId === 'copper_ore')?.quantity || 0;
            const silver = playerRef.current.inventory.find((s) => s.itemId === 'silver_ore')?.quantity || 0;
            const iron = playerRef.current.inventory.find((s) => s.itemId === 'iron_ore')?.quantity || 0;
            if (lvl === 1 && playerRef.current.gold >= 280 && copper >= 3) {
              consumeInventoryItem('copper_ore', 3);
              soundFx.playFanfare();
              setPlayer((p) => ({ ...p, gold: p.gold - 280, pickaxeLevel: 2 }));
              showToast('อัปเกรดอีเต้อ Lv.2 สำเร็จ! ขุดแร่ประหยัดพลังงานขึ้น');
            } else if (lvl === 2 && playerRef.current.gold >= 650 && silver + iron >= 3) {
              const useSilver = Math.min(3, silver);
              if (useSilver > 0) consumeInventoryItem('silver_ore', useSilver);
              if (3 - useSilver > 0) consumeInventoryItem('iron_ore', 3 - useSilver);
              soundFx.playFanfare();
              setPlayer((p) => ({ ...p, gold: p.gold - 650, pickaxeLevel: 3 }));
              showToast('อัปเกรดอีเต้อ Lv.3 สูงสุดแล้ว!');
            }
          }}
          onUpgradeHoe={() => {
            const copper = playerRef.current.inventory.find((s) => s.itemId === 'copper_ore')?.quantity || 0;
            if ((playerRef.current.hoeLevel || 1) < 2 && playerRef.current.gold >= 240 && copper >= 3) {
              consumeInventoryItem('copper_ore', 3);
              soundFx.playFanfare();
              setPlayer((p) => ({ ...p, gold: p.gold - 240, hoeLevel: 2 }));
              showToast('อัปเกรดจอบ Lv.2 สำเร็จ! พรวนดิน 3 ช่องพร้อมกันได้แล้ว');
            }
          }}
          onUpgradeWateringCan={() => {
            if (playerRef.current.wateringCanLevel < 2 && playerRef.current.gold >= 260) {
              soundFx.playFanfare();
              setPlayer((p) => ({ ...p, gold: p.gold - 260, wateringCanLevel: 2 }));
              showToast('อัปเกรดบัวรดน้ำทองแดง Lv.2 สำเร็จ! รดน้ำทีเดียว 3 ช่อง');
            }
          }}
          onSellOreBonus={(itemId, qty) => {
            const curRoom = roomRef.current;
            if (!curRoom) return;
            const unit = Math.round(
              calculateSellPrice(itemId, curRoom.weather, activeGuild?.level || 1, 0) * 1.2
            );
            const total = unit * qty;
            consumeInventoryItem(itemId, qty);
            soundFx.playCoin();
            setPlayer((p) => ({
              ...p,
              gold: p.gold + total,
              totalShippedValue: p.totalShippedValue + total,
            }));
            showToast(`โรงตีเหล็กซื้อ ${ITEMS[itemId]?.nameTh} x${qty} ราคาพิเศษ +${total}G!`);
          }}
          onBuyMeal={(itemId) => {
            handleBuyItem(itemId, 1);
          }}
          onOpenCooking={() => {
            setActiveModal({ type: 'cooking' });
          }}
          onClinicHeal={() => {
            if (playerRef.current.gold < 80) return;
            soundFx.playHeart();
            setPlayer((p) => ({ ...p, gold: p.gold - 80, stamina: p.maxStamina }));
            showToast('ตรวจสุขภาพที่คลินิกเรียบร้อย! พลังงานฟื้นเต็ม 100%');
          }}
          onBuyElixir={() => {
            handleBuyItem('miracle_elixir', 1);
          }}
          onInnRest={() => {
            const fee = playerRef.current.gold >= 40 ? 40 : 0;
            if (fee > 0) {
              setPlayer((p) => ({ ...p, gold: p.gold - fee }));
            }
            setActiveModal(null);
            triggerAdvanceDay();
          }}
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
          discoveredMaps={player.discoveredMaps}
          onClose={() => setActiveModal(null)}
          onSwitchBiome={(mapId) => {
            const currentMapId = room?.mapId || 'meadow';
            const spawn = findReturnSpawn(currentMapId, mapId);
            soundFx.playDoor();
            setPendingSpawn({ mapId, x: spawn.x, y: spawn.y });
            setPlayerTilePos({ x: Math.floor(spawn.x), y: Math.floor(spawn.y) });
            setPlayer((prev) => {
              const cur = prev.discoveredMaps || ['meadow'];
              return cur.includes(mapId) ? prev : { ...prev, discoveredMaps: [...cur, mapId] };
            });
            const baseRoom = roomId.includes('::') ? roomId.split('::').slice(1).join('::') : roomId;
            const nextRoom = mapId === 'meadow' ? baseRoom : `${mapId}::${baseRoom}`;
            setRoomId(nextRoom);
            setActiveModal(null);
            const meta = WORLD_MAPS.find((m) => m.id === mapId);
            showToast(`เดินทางไปยัง ${meta?.nameTh || mapId} เรียบร้อย!`);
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
          showMobileControls={showMobileControls}
          isFullscreen={isFullscreen}
          onClose={() => setActiveModal(null)}
          onToggleMute={() => {
            const next = !muted;
            soundFx.muted = next;
            setMuted(next);
          }}
          onToggleRun={() => setIsRunning((v) => !v)}
          onToggleMobileControls={() => setShowMobileControls((v) => !v)}
          onToggleLandscapeFullscreen={handleToggleLandscapeFullscreen}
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
              outfitStyle: playerRef.current.outfitStyle || 'overalls',
              accessory: playerRef.current.accessory || 'none',
              eyewear: playerRef.current.eyewear || 'none',
              aura: playerRef.current.aura || 'none',
              characterId: playerRef.current.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
            });
            showToast(`เปลี่ยนชื่อเป็น ${name} แล้ว`);
          }}
          onChangeRoom={(nextRoom) => {
            setRoomId(nextRoom);
            showToast(`ย้ายไปยังห้อง ${nextRoom}`);
          }}
          onChangeAppearance={handleUpdateAppearance}
          onOpenWardrobe={() => setActiveModal({ type: 'bag', tab: 'outfit' })}
          onCloudLoad={(save) => {
            setPlayer(save);
            // Keep the live avatar in sync when a cloud save changes appearance.
            sendWs({
              type: 'player_move',
              color: save.avatarColor,
              hatStyle: save.hatStyle || 'straw',
              outfitStyle: save.outfitStyle || 'overalls',
              accessory: save.accessory || 'none',
              eyewear: save.eyewear || 'none',
              aura: save.aura || 'none',
              characterId: save.characterId === 'farmer_female' ? 'farmer_female' : 'farmer_male',
            });
            setHasSavedGame(true);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch { /* keep in-memory save */ }
            showToast('โหลดความคืบหน้าจากคลาวด์แล้ว');
          }}
          onBackToTitle={() => {
            setActiveModal(null);
            setSceneLocation('exterior');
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
          <div className="wood-panel w-full max-w-sm max-h-[92dvh] overflow-y-auto pixel-scroll rounded-xl p-4 sm:p-6 text-center space-y-3 sm:space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f1f14]">พักเบรกทำฟาร์ม</h2>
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
                onClick={handleSaveManual}
                className="w-full py-2.5 rounded-lg font-display font-bold bg-[#dcfce7] border-2 border-[#15803d] text-[#14532d] hover:bg-[#bbf7d0] cursor-pointer"
              >
                บันทึกความคืบหน้าฟาร์ม
              </button>
              <button
                type="button"
                onClick={() => {
                  setScreenState('playing');
                  setActiveModal({ type: 'settings' });
                }}
                className="w-full py-2.5 rounded-lg font-display font-bold bg-[#fffaf0] border-2 border-[#8d5b34] text-[#2f1f14] hover:bg-[#f6ebd5] cursor-pointer"
              >
                ตั้งค่าเกม 3D
              </button>
              <button
                type="button"
                onClick={() => {
                  setSceneLocation('exterior');
                  setScreenState('title');
                }}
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
