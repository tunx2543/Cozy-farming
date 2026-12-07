import type { Season, WorldMapId } from '../game/types';
import {
  getPaintedTownPanorama,
  getParallaxLayers,
  getRegionParallaxScene,
  type PaintedTownTime,
} from './zuujisCatalog';

export type RegionSceneArt =
  | { kind: 'parallax'; sceneId: string; layers: ReturnType<typeof getParallaxLayers>; overlay: string }
  | { kind: 'panorama'; src: string; time: PaintedTownTime };

/**
 * Returns only local, imported scene artwork. Null means the map still needs a
 * matching background pack; the renderer must not substitute an unrelated
 * biome image or invent a remote URL.
 */
export function getRegionSceneArt(
  mapId: WorldMapId,
  timeOfDay: number,
  season: Season
): RegionSceneArt | null {
  if (mapId === 'willowbrook') {
    const time: PaintedTownTime = timeOfDay >= 0.78 ? 'night' : 'day';
    return { kind: 'panorama', time, src: getPaintedTownPanorama(time) };
  }

  if (mapId === 'frostpeak' && season === 'winter') {
    return {
      kind: 'panorama',
      time: 'winter',
      src: getPaintedTownPanorama('winter'),
    };
  }

  const sceneId = getRegionParallaxScene(mapId);
  if (!sceneId) return null;
  const overlay = mapId === 'crystal_cave' || mapId === 'azure_grotto' || mapId === 'deep_cavern'
    ? 'rgba(10,24,42,0.78)'
    : mapId === 'suncoast' || mapId === 'starlight_island'
      ? 'rgba(255,205,130,0.10)'
      : mapId === 'frostpeak' || mapId === 'ice_cavern' || mapId === 'mountain_pass'
        ? 'rgba(150,205,255,0.12)'
        : 'rgba(0,0,0,0)';
  return { kind: 'parallax', sceneId, layers: getParallaxLayers(sceneId), overlay };
}
