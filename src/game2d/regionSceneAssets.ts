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
  return { kind: 'parallax', sceneId, layers: getParallaxLayers(sceneId) };
}
