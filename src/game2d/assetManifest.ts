import type { WorldMapId } from '../game/types';

export type AssetPackId =
  | 'grab3d-farm'
  | 'grab3d-nature'
  | 'grab3d-village'
  | 'grab3d-characters'
  | 'grab3d-furniture'
  | 'grab3d-icons'
  | 'dotplays-farm-free'
  | 'oil-landscapes'
  | 'zuujis-backgrounds'
  | 'zuujis-nature'
  | 'zuujis-buildings'
  | 'zuujis-people'
  | 'zuujis-props'
  | 'zuujis-ground-up';

export type AssetRole =
  | 'ground'
  | 'background'
  | 'water'
  | 'crop'
  | 'building'
  | 'nature'
  | 'animal'
  | 'character'
  | 'furniture'
  | 'item-icon'
  | 'effect'
  | 'coast'
  | 'cave'
  | 'winter';

export interface AssetPackSource {
  id: AssetPackId;
  title: string;
  sourceUrl: string;
  license: 'CC0-1.0' | 'commercial-game-use';
  attribution: string | null;
  importStatus: 'researched' | 'downloaded' | 'verified' | 'integrated';
}

export interface BiomeAssetPlan {
  mapId: WorldMapId;
  palette: {
    ground: string;
    groundShadow: string;
    foliage: string;
    water: string;
    stone: string;
    accent: string;
  };
  requiredRoles: AssetRole[];
  primaryPacks: AssetPackId[];
}

/**
 * Sources are metadata only until their original files and license documents
 * are imported into public/assets/2d. Never treat this registry as proof that
 * an image already exists locally.
 */
export const ASSET_PACK_SOURCES: Record<AssetPackId, AssetPackSource> = {
  'grab3d-farm': {
    id: 'grab3d-farm',
    title: 'Grab3D Cozy Isometric Farm Sprites',
    sourceUrl: 'https://grab3d.com/sprites/cozy-isometric-farm/',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'researched',
  },
  'grab3d-nature': {
    id: 'grab3d-nature',
    title: 'Grab3D Cozy Isometric Nature Sprites',
    sourceUrl: 'https://grab3d.com/sprites/cozy-isometric-nature/',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'researched',
  },
  'grab3d-village': {
    id: 'grab3d-village',
    title: 'Grab3D Cozy Isometric Village Sprites',
    sourceUrl: 'https://grab3d.com/sprites/cozy-isometric-village/',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'researched',
  },
  'grab3d-characters': {
    id: 'grab3d-characters',
    title: 'Grab3D Character Sprites, 8 Directions',
    sourceUrl: 'https://grab3d.com/sprites/',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'researched',
  },
  'grab3d-furniture': {
    id: 'grab3d-furniture',
    title: 'Grab3D Cozy Isometric Furniture Sprites',
    sourceUrl: 'https://grab3d.com/sprites/',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'researched',
  },
  'grab3d-icons': {
    id: 'grab3d-icons',
    title: 'Grab3D Cozy Item Icons',
    sourceUrl: 'https://grab3d.com/sprites/',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'researched',
  },
  'zuujis-backgrounds': {
    id: 'zuujis-backgrounds',
    title: 'Zuujis Painted Parallax Backgrounds',
    sourceUrl: 'https://github.com/zuujis-cc0/free-game-assets-backgrounds',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'verified',
  },
  'zuujis-nature': {
    id: 'zuujis-nature',
    title: 'Zuujis Painted Isometric Nature',
    sourceUrl: 'https://github.com/zuujis-cc0/free-game-assets-nature',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'verified',
  },
  'zuujis-buildings': {
    id: 'zuujis-buildings',
    title: 'Zuujis Painted Isometric Buildings',
    sourceUrl: 'https://github.com/zuujis-cc0/free-game-assets-buildings',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'verified',
  },
  'zuujis-people': {
    id: 'zuujis-people',
    title: 'Zuujis Painted People and Creatures',
    sourceUrl: 'https://github.com/zuujis-cc0/free-game-assets-people',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'verified',
  },
  'zuujis-ground-up': {
    id: 'zuujis-ground-up',
    title: 'Zuujis From the Ground Up Painted UI and Menu Art',
    sourceUrl: 'https://github.com/zuujis-cc0/free-game-assets-from-the-ground-up',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'verified',
  },
  'zuujis-props': {
    id: 'zuujis-props',
    title: 'Zuujis Painted Outdoor Props',
    sourceUrl: 'https://github.com/zuujis-cc0/free-game-assets-props',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'verified',
  },
  'oil-landscapes': {
    id: 'oil-landscapes',
    title: 'Oil Painting Landscapes (OpenGameArt)',
    sourceUrl: 'https://opengameart.org/content/oil-painting-landscapes',
    license: 'CC0-1.0',
    attribution: null,
    importStatus: 'verified',
  },
  'dotplays-farm-free': {
    id: 'dotplays-farm-free',
    title: 'Cozy Farm — HD Isometric Farming Tileset FREE',
    sourceUrl: 'https://dotplays.itch.io/cozy-farm-hd-isometric-farming-tileset',
    license: 'commercial-game-use',
    attribution: 'Cozy Farm Iso by dotplays (appreciated, not required)',
    importStatus: 'researched',
  },
};

const commonNature: AssetPackId[] = ['grab3d-nature', 'grab3d-village'];
const commonFarm: AssetPackId[] = ['grab3d-farm', 'grab3d-nature'];
const commonPainted: AssetPackId[] = ['zuujis-backgrounds', 'zuujis-nature', 'zuujis-buildings', 'zuujis-people', 'zuujis-props', 'zuujis-ground-up'];

export const BIOME_ASSET_PLAN: Record<WorldMapId, BiomeAssetPlan> = {
  meadow: {
    mapId: 'meadow',
    palette: { ground: '#88ad68', groundShadow: '#5f8050', foliage: '#477d49', water: '#6ca9b2', stone: '#9a927e', accent: '#e5c77c' },
    requiredRoles: ['background', 'ground', 'crop', 'building', 'nature', 'animal', 'character', 'furniture', 'item-icon', 'effect'],
    primaryPacks: [...commonPainted, ...commonFarm, 'grab3d-characters', 'grab3d-furniture', 'grab3d-icons', 'dotplays-farm-free', 'oil-landscapes'],
  },
  willowbrook: {
    mapId: 'willowbrook',
    palette: { ground: '#9db77d', groundShadow: '#718b61', foliage: '#4f8053', water: '#77aeb3', stone: '#aaa18e', accent: '#d9b978' },
    requiredRoles: ['ground', 'building', 'nature', 'character', 'furniture', 'item-icon'],
    primaryPacks: ['grab3d-village', 'grab3d-nature', 'grab3d-characters', 'grab3d-furniture', 'grab3d-icons', 'oil-landscapes'],
  },
  whisperwood: {
    mapId: 'whisperwood',
    palette: { ground: '#567b55', groundShadow: '#34563d', foliage: '#315f3e', water: '#5e9d98', stone: '#777d6d', accent: '#c1a36b' },
    requiredRoles: ['ground', 'nature', 'character', 'animal', 'effect'],
    primaryPacks: [...commonNature, 'oil-landscapes'],
  },
  mountain_pass: {
    mapId: 'mountain_pass',
    palette: { ground: '#8d968c', groundShadow: '#626c68', foliage: '#607b63', water: '#6d9eaa', stone: '#858a8a', accent: '#b8a98b' },
    requiredRoles: ['ground', 'nature', 'building', 'cave', 'character'],
    primaryPacks: commonNature,
  },
  crystal_cave: {
    mapId: 'crystal_cave',
    palette: { ground: '#686c78', groundShadow: '#414858', foliage: '#536b66', water: '#4e9eb3', stone: '#727d91', accent: '#a98bd1' },
    requiredRoles: ['ground', 'cave', 'effect', 'character'],
    primaryPacks: commonNature,
  },
  azure_grotto: {
    mapId: 'azure_grotto',
    palette: { ground: '#4d7182', groundShadow: '#304f63', foliage: '#447d7a', water: '#38a6c2', stone: '#748b9a', accent: '#8ad6e8' },
    requiredRoles: ['ground', 'cave', 'water', 'effect', 'character'],
    primaryPacks: commonNature,
  },
  deep_cavern: {
    mapId: 'deep_cavern',
    palette: { ground: '#625f72', groundShadow: '#38374d', foliage: '#526b5f', water: '#4b8f9e', stone: '#8d839a', accent: '#c8ad69' },
    requiredRoles: ['ground', 'cave', 'effect', 'item-icon', 'character'],
    primaryPacks: commonNature,
  },
  suncoast: {
    mapId: 'suncoast',
    palette: { ground: '#d7c28e', groundShadow: '#ae9665', foliage: '#5c9b69', water: '#45a8c2', stone: '#c0b39a', accent: '#e9d38b' },
    requiredRoles: ['ground', 'coast', 'nature', 'building', 'character', 'animal'],
    primaryPacks: commonNature,
  },
  starlight_island: {
    mapId: 'starlight_island',
    palette: { ground: '#d6c28e', groundShadow: '#a88f64', foliage: '#5b956d', water: '#2f9dbb', stone: '#b5b3a4', accent: '#c6d9e2' },
    requiredRoles: ['ground', 'coast', 'nature', 'building', 'character', 'animal'],
    primaryPacks: commonNature,
  },
  frostpeak: {
    mapId: 'frostpeak',
    palette: { ground: '#d4e0df', groundShadow: '#9fb7bd', foliage: '#557a78', water: '#83b7c8', stone: '#a6b6c1', accent: '#edf4f2' },
    requiredRoles: ['ground', 'winter', 'nature', 'cave', 'character'],
    primaryPacks: commonNature,
  },
  ice_cavern: {
    mapId: 'ice_cavern',
    palette: { ground: '#a8c8d5', groundShadow: '#6f98ae', foliage: '#4f8191', water: '#65b9d2', stone: '#8caebe', accent: '#e4f7fb' },
    requiredRoles: ['ground', 'winter', 'cave', 'effect', 'character'],
    primaryPacks: commonNature,
  },
  moonlake: {
    mapId: 'moonlake',
    palette: { ground: '#83a98a', groundShadow: '#577b69', foliage: '#467d65', water: '#4b9eb5', stone: '#9b9e8e', accent: '#c4d4c8' },
    requiredRoles: ['ground', 'water', 'nature', 'character', 'animal'],
    primaryPacks: commonNature,
  },
  goldenfield: {
    mapId: 'goldenfield',
    palette: { ground: '#bca66f', groundShadow: '#90784f', foliage: '#8d9854', water: '#789c9c', stone: '#9a9079', accent: '#d5a34f' },
    requiredRoles: ['ground', 'crop', 'nature', 'character', 'animal'],
    primaryPacks: commonFarm,
  },
  sakura_ridge: {
    mapId: 'sakura_ridge',
    palette: { ground: '#9d9b83', groundShadow: '#777660', foliage: '#6d9469', water: '#78aeb1', stone: '#aaa18f', accent: '#e9a8bd' },
    requiredRoles: ['ground', 'nature', 'character', 'effect'],
    primaryPacks: commonNature,
  },
  lavender_vale: {
    mapId: 'lavender_vale',
    palette: { ground: '#9b9ab4', groundShadow: '#74728e', foliage: '#70896d', water: '#78a9b1', stone: '#a7a0b1', accent: '#b5a1d9' },
    requiredRoles: ['ground', 'nature', 'character', 'effect'],
    primaryPacks: commonNature,
  },
};

export function getBiomeAssetPlan(mapId: WorldMapId): BiomeAssetPlan {
  return BIOME_ASSET_PLAN[mapId];
}
