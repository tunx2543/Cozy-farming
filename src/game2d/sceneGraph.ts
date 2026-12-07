import type { FarmTile } from '../game/types';
import { gridToIso, isoDepthKey, type IsoPoint } from './isometric';

export type WorldRenderKind =
  | 'ground'
  | 'crop'
  | 'gadget'
  | 'ore'
  | 'forage'
  | 'building'
  | 'prop'
  | 'animal'
  | 'npc'
  | 'player'
  | 'online-player'
  | 'effect';

export interface WorldRenderItem {
  id: string;
  kind: WorldRenderKind;
  assetKey: string;
  gridX: number;
  gridY: number;
  layer: number;
  depth: number;
  position: IsoPoint;
  tile?: FarmTile;
}

const TILE_ASSET: Record<FarmTile['kind'], string> = {
  grass: 'ground.grass',
  farmable: 'ground.farmable',
  path: 'ground.path',
  plaza: 'ground.plaza',
  water: 'ground.water',
  bridge: 'ground.bridge',
  tree: 'ground.tree-base',
  building: 'ground.building-base',
  cave_wall: 'ground.cave-wall',
};

function makeItem(
  id: string,
  kind: WorldRenderKind,
  assetKey: string,
  gridX: number,
  gridY: number,
  layer: number,
  tile?: FarmTile
): WorldRenderItem {
  return {
    id,
    kind,
    assetKey,
    gridX,
    gridY,
    layer,
    depth: isoDepthKey(gridX, gridY, layer),
    position: gridToIso(gridX, gridY),
    tile,
  };
}

/**
 * Converts authoritative tile state into a deterministic isometric draw list.
 * Gameplay state is not mutated; each crop/prop remains attached to its tile.
 */
export function buildTileRenderItems(tiles: readonly FarmTile[]): WorldRenderItem[] {
  const items: WorldRenderItem[] = [];

  for (const tile of tiles) {
    items.push(
      makeItem(
        `tile:${tile.x}:${tile.y}`,
        'ground',
        TILE_ASSET[tile.kind],
        tile.x,
        tile.y,
        0,
        tile
      )
    );

    if (tile.crop) {
      items.push(
        makeItem(
          `crop:${tile.x}:${tile.y}`,
          'crop',
          `crop.${tile.crop.cropId}.stage-${tile.crop.stage}${tile.crop.wilted ? '.wilted' : ''}`,
          tile.x + 0.5,
          tile.y + 0.5,
          30,
          tile
        )
      );
    }

    if (tile.gadget) {
      items.push(
        makeItem(
          `gadget:${tile.x}:${tile.y}`,
          'gadget',
          `gadget.${tile.gadget}`,
          tile.x + 0.5,
          tile.y + 0.5,
          35,
          tile
        )
      );
    }

    if (tile.ore) {
      items.push(
        makeItem(
          `ore:${tile.x}:${tile.y}`,
          'ore',
          `ore.${tile.ore}`,
          tile.x + 0.5,
          tile.y + 0.5,
          40,
          tile
        )
      );
    }

    if (tile.forage) {
      items.push(
        makeItem(
          `forage:${tile.x}:${tile.y}`,
          'forage',
          `forage.${tile.forage.kind}`,
          tile.x + 0.5,
          tile.y + 0.5,
          45,
          tile
        )
      );
    }
  }

  return items.sort((a, b) => a.depth - b.depth || a.id.localeCompare(b.id));
}

/** Stable sort for mixed actors and large props; always sort by ground anchor. */
export function sortWorldRenderItems(items: readonly WorldRenderItem[]): WorldRenderItem[] {
  return [...items].sort((a, b) => a.depth - b.depth || a.id.localeCompare(b.id));
}

/** Ground anchor helper for sprites that extend above their occupied footprint. */
export function getRenderAnchor(
  gridX: number,
  gridY: number,
  offsetX = 0,
  offsetY = 0
): IsoPoint {
  const point = gridToIso(gridX, gridY);
  return { x: point.x + offsetX, y: point.y + offsetY };
}
