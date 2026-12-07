export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherType = 'sunny' | 'rainy' | 'storm' | 'heatwave' | 'snow';

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type TileKind =
  | 'grass'
  | 'farmable'
  | 'path'
  | 'plaza'
  | 'water'
  | 'bridge'
  | 'tree'
  | 'building'
  | 'cave_wall';

export type OreType =
  | 'stone'
  | 'copper_ore'
  | 'iron_ore'
  | 'silver_ore'
  | 'gold_ore'
  | 'amethyst_gem'
  | 'emerald_gem'
  | 'diamond_gem';

export type ForageKind =
  | 'mushroom'
  | 'herb'
  | 'flower'
  | 'berry'
  | 'wood'
  | 'seashell'
  | 'driftwood'
  | 'winter_herb'
  | 'treasure_chest';

export type InteriorKind =
  | 'farmhouse'
  | 'shop'
  | 'blacksmith'
  | 'restaurant'
  | 'inn'
  | 'clinic'
  | 'npc_house'
  | 'storage_shed';

export type GadgetType =
  | 'sprinkler'
  | 'scarecrow'
  | 'greenhouse_bed'
  | 'fence'
  | 'gate'
  | 'hay_bale'
  | 'flower_bed'
  | 'stone_well'
  | 'lamp_post'
  | 'signpost'
  | 'farm_cart'
  | 'bush'
  | 'decor_rock'
  | 'crystal_cluster';

export type HatStyle =
  | 'straw'
  | 'lucky'
  | 'bandana'
  | 'flower_crown'
  | 'beret'
  | 'cat_ears'
  | 'sun_visor'
  | 'wizard'
  | 'crown'
  | 'none';
export type OutfitStyle = 'overalls' | 'tunic' | 'vest' | 'royal' | 'sakura' | 'explorer';
export type AccessoryStyle =
  | 'none'
  | 'scarf'
  | 'backpack'
  | 'flower_pin'
  | 'angel_wings'
  | 'fairy_wings'
  | 'cape'
  | 'ribbon_bow'
  | 'cat_tail';
export type EyewearStyle = 'none' | 'round_glasses' | 'sunglasses' | 'monocle' | 'star_shades';
export type AuraStyle = 'none' | 'petals' | 'fireflies' | 'starlight' | 'heart_halo';
export type CharacterId = 'farmer_male' | 'farmer_female';
export type FurnitureKind = 'sofa' | 'dining_table' | 'lamp' | 'bookshelf' | 'plant_pot' | 'rug';

export interface PlacedFurniture {
  id: string;
  kind: FurnitureKind;
  x: number;
  z: number;
  rotation: number;
}

export interface CookingRecipe {
  id: string;
  resultItemId: string;
  nameTh: string;
  ingredients: Array<{ itemId: string; qty: number }>;
  staminaRestore: number;
  sellPrice: number;
  descriptionTh: string;
}

export interface PlantedCrop {
  cropId: string;
  stage: number; // 0 .. maxStage
  daysGrown: number;
  watered: boolean;
  fertilized: boolean;
  wilted: boolean;
  qualityBonus: number; // 0 = normal, 1 = silver, 2 = gold
}

export interface ForageNode {
  kind: ForageKind;
  itemId: string;
  quantity: number;
  rare?: boolean;
  chestId?: string;
}

export interface FarmTile {
  x: number;
  y: number;
  kind: TileKind;
  tilled: boolean;
  watered: boolean;
  weed: boolean;
  rock: boolean;
  ore?: OreType | null;
  forage?: ForageNode | null;
  expandablePlot?: boolean;
  gadget: GadgetType | null;
  crop: PlantedCrop | null;
  buildingId?: string;
  fruitReady?: boolean;
}

export interface CropDef {
  id: string;
  nameTh: string;
  nameEn: string;
  seasons: Season[];
  seedPrice: number;
  sellPrice: number;
  daysToGrow: number;
  maxStage: number;
  waterLoving?: boolean; // grows faster in rain
  heatTolerant?: boolean; // resists heatwave wilt
  stormSturdy?: boolean; // resists storm damage
  winterHardy?: boolean; // grows in winter naturally
  regrows?: boolean;
  descriptionTh: string;
}

export interface ItemDef {
  id: string;
  nameTh: string;
  category:
    | 'tool'
    | 'seed'
    | 'produce'
    | 'animal_product'
    | 'gadget'
    | 'gift'
    | 'food'
    | 'special'
    | 'fish'
    | 'mineral'
    | 'furniture';
  buyPrice?: number;
  sellPrice?: number;
  shopLevelRequired?: number;
  staminaRestore?: number;
  cropId?: string;
  gadgetType?: GadgetType;
  furnitureKind?: FurnitureKind;
  descriptionTh: string;
}

export type AnimalKind =
  | 'dog'
  | 'cat'
  | 'chicken'
  | 'cow'
  | 'sheep'
  | 'pig'
  | 'duck'
  | 'rabbit'
  | 'horse';

export interface AnimalEntity {
  id: string;
  kind: AnimalKind;
  nameTh: string;
  x: number;
  y: number;
  affection: number;
  pettedToday: boolean;
  fedToday: boolean;
  productReady: boolean;
  isPet: boolean;
  health?: number;
  happiness?: number;
}

export interface VillagerDef {
  id: string;
  nameTh: string;
  roleTh: string;
  isBachelorette: boolean;
  homeX: number;
  homeY: number;
  lovedItems: string[];
  likedItems: string[];
  personalityTh: string;
  dialogues: string[];
  highHeartDialogues: string[];
  marriedDialogues: string[];
  specialRewardItemId: string;
}

export interface QuestDef {
  id: string;
  villagerId: string;
  titleTh: string;
  descriptionTh: string;
  requiredItemId: string;
  requiredQty: number;
  rewardGold: number;
  rewardHearts: number;
  rewardItemId?: string;
  rewardItemQty?: number;
  minShopLevel?: number;
}

export interface FestivalDef {
  id: string;
  season: Season;
  day: number;
  nameTh: string;
  descriptionTh: string;
  activityType: 'dance' | 'fireworks' | 'contest' | 'gift_exchange';
  rewardGold: number;
  rewardHearts: number;
  rewardItemId: string;
}

export interface WeatherEffect {
  weather: WeatherType;
  labelTh: string;
  autoWater: boolean;
  growthBonus: number; // e.g., +0.25 for rain on water-loving
  priceMultiplier: number; // e.g., 1.15 on sunny sugar boost
  stormDamageChance: number; // 0..1
  heatWiltRisk: boolean;
  frostFreeze: boolean;
  effectSummaryTh: string;
}

export interface OnlinePlayer {
  id: string;
  name: string;
  roomId: string;
  x: number;
  y: number;
  dir: 'down' | 'up' | 'left' | 'right';
  color: string;
  hatColor: string;
  hatStyle?: HatStyle;
  outfitStyle?: OutfitStyle;
  accessory?: AccessoryStyle;
  eyewear?: EyewearStyle;
  aura?: AuraStyle;
  characterId?: CharacterId;
  isMayor?: boolean;
  title?: string;
  lastAction?: string;
  lastActionAt?: number;
  chatBubble?: string;
  chatExpiresAt?: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  channel: 'room' | 'guild' | 'server';
  guildId?: string;
  text: string;
  timestamp: number;
}

export interface GuildData {
  id: string;
  name: string;
  emblem: 'sun' | 'leaf' | 'wheat' | 'moon';
  leaderName: string;
  members: string[];
  xp: number;
  level: number;
  treasuryGold: number;
  cropsContributed: number;
  buffsTh: string[];
}

export interface MarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  itemId: string;
  quantity: number;
  priceGold: number; // if barterItemId is set, 0 or optional
  barterItemId?: string;
  barterQty?: number;
  createdAt: number;
}

export type WorldMapId =
  | 'meadow'
  | 'willowbrook'
  | 'whisperwood'
  | 'mountain_pass'
  | 'crystal_cave'
  | 'azure_grotto'
  | 'deep_cavern'
  | 'suncoast'
  | 'starlight_island'
  | 'frostpeak'
  | 'ice_cavern'
  | 'moonlake'
  | 'goldenfield'
  | 'sakura_ridge'
  | 'lavender_vale';

export interface RoomState {
  roomId: string;
  mapId?: WorldMapId;
  layoutVersion?: number;
  expandedFarmUnlocked?: boolean;
  openedChests?: string[];
  width: number;
  height: number;
  year: number;
  season: Season;
  day: number; // 1..10 per season
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  tiles: FarmTile[];
  animals: AnimalEntity[];
  festivalAttendees: string[];
  lastUpdated: number;
}

export type FarmJobTask = 'any' | 'water' | 'harvest' | 'animal_care';
export type FarmJobStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export interface FarmEmploymentJob {
  id: string; roomId: string; employerId: string; employerName: string; title: string;
  task: FarmJobTask; targetActions: number; wage: number; maxWorkers: number;
  acceptedWorkers: Array<{ playerId: string; playerName: string; progress: number; paid: boolean }>;
  applicants: Array<{ playerId: string; playerName: string; appliedAt: number }>;
  status: FarmJobStatus; createdAt: number;
}
export interface ServerAnnouncement {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: number;
}
export interface GlobalMultiplayerState {
  guilds: GuildData[];
  market: MarketListing[];
  employmentJobs: FarmEmploymentJob[];
  announcements: ServerAnnouncement[];
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface PlayerProgress {
  playerId: string;
  playerName: string;
  avatarColor: string;
  gold: number;
  stamina: number;
  maxStamina: number;
  shopLevel: number; // 1..3
  wateringCanLevel: number; // 1..2 (Lv2 waters 3 tiles!)
  pickaxeLevel?: number; // 1..3
  hoeLevel?: number; // 1..2
  discoveredMaps?: WorldMapId[];
  totalShippedValue: number;
  guildId: string | null;
  marriedTo: string | null;
  hearts: Record<string, number>; // villagerId -> 0..10 (can have fractional 0.5)
  talkedToday: Record<string, boolean>;
  giftedToday: Record<string, boolean>;
  acceptedQuests: string[];
  completedQuests: string[];
  festivalAttendedKeys: string[]; // e.g., "1-spring-4"
  inventory: InventorySlot[];
  storage?: InventorySlot[];
  hatStyle?: HatStyle;
  outfitStyle?: OutfitStyle;
  accessory?: AccessoryStyle;
  eyewear?: EyewearStyle;
  aura?: AuraStyle;
  ownedFashionIds?: string[];
  characterId?: CharacterId;
  furniture?: PlacedFurniture[];
  npcMemories?: Record<string, string[]>;
  hotbarSelection: number;
}
