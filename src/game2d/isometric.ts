export interface IsoPoint {
  x: number;
  y: number;
}

export interface IsoViewport {
  width: number;
  height: number;
  cameraX: number;
  cameraY: number;
  zoom: number;
}

export interface IsoTileMetrics {
  tileWidth: number;
  tileHeight: number;
}

export const DEFAULT_ISO_TILE: IsoTileMetrics = {
  tileWidth: 128,
  tileHeight: 64,
};

/**
 * Converts the existing rectangular world-grid coordinates to a 2:1 dimetric
 * projection. Grid coordinates remain authoritative for gameplay and saves.
 */
export function gridToIso(
  gridX: number,
  gridY: number,
  metrics: IsoTileMetrics = DEFAULT_ISO_TILE
): IsoPoint {
  return {
    x: (gridX - gridY) * (metrics.tileWidth / 2),
    y: (gridX + gridY) * (metrics.tileHeight / 2),
  };
}

/** Inverse of gridToIso; fractional results are intentional for pointer input. */
export function isoToGrid(
  screenX: number,
  screenY: number,
  metrics: IsoTileMetrics = DEFAULT_ISO_TILE
): IsoPoint {
  const halfW = metrics.tileWidth / 2;
  const halfH = metrics.tileHeight / 2;
  const u = screenX / halfW;
  const v = screenY / halfH;
  return {
    x: (u + v) / 2,
    y: (v - u) / 2,
  };
}

/** Converts world-grid coordinates into viewport pixels with camera and zoom. */
export function gridToViewport(
  gridX: number,
  gridY: number,
  viewport: IsoViewport,
  metrics: IsoTileMetrics = DEFAULT_ISO_TILE
): IsoPoint {
  const point = gridToIso(gridX, gridY, metrics);
  return {
    x: (point.x - viewport.cameraX) * viewport.zoom + viewport.width / 2,
    y: (point.y - viewport.cameraY) * viewport.zoom + viewport.height / 2,
  };
}

/** Converts viewport pixels back to fractional world-grid coordinates. */
export function viewportToGrid(
  screenX: number,
  screenY: number,
  viewport: IsoViewport,
  metrics: IsoTileMetrics = DEFAULT_ISO_TILE
): IsoPoint {
  return isoToGrid(
    (screenX - viewport.width / 2) / viewport.zoom + viewport.cameraX,
    (screenY - viewport.height / 2) / viewport.zoom + viewport.cameraY,
    metrics
  );
}

/**
 * Stable painter's-order key. Objects with the same depth use x as a tie-breaker
 * so multiplayer actors and props render deterministically on every client.
 */
export function isoDepthKey(gridX: number, gridY: number, layer = 0): number {
  return (gridX + gridY) * 1_000_000 + gridX * 1_000 + layer;
}

export function sortByIsoDepth<T extends { x: number; y: number; layer?: number }>(
  items: readonly T[]
): T[] {
  return [...items].sort(
    (a, b) =>
      isoDepthKey(a.x, a.y, a.layer ?? 0) - isoDepthKey(b.x, b.y, b.layer ?? 0)
  );
}

/** Project a footprint anchor; large sprites must sort by their ground anchor, not image top. */
export function isoFootprintAnchor(
  gridX: number,
  gridY: number,
  footprintWidth = 1,
  footprintHeight = 1
): IsoPoint {
  return gridToIso(gridX + footprintWidth / 2, gridY + footprintHeight / 2);
}
