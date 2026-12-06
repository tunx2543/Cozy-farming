import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceAllTilesDay,
  advanceCalendarDay,
  calculateGuildLevel,
  calculateSellPrice,
  canProposeMarriage,
  canUpgradeShop,
  createInitialFarmGrid,
  findWalkPath,
  getGiftAffectionGain,
} from './rules';

test('calendar advances smoothly across all 4 seasons and increments year', () => {
  assert.deepEqual(advanceCalendarDay(1, 'spring', 1), { year: 1, season: 'spring', day: 2 });
  assert.deepEqual(advanceCalendarDay(1, 'spring', 10), { year: 1, season: 'summer', day: 1 });
  assert.deepEqual(advanceCalendarDay(1, 'winter', 10), { year: 2, season: 'spring', day: 1 });
});

test('rainy weather auto-waters crops and boosts water-loving crop growth', () => {
  const tiles = createInitialFarmGrid(28, 18, () => 0.99);
  const plot = tiles.find((t) => t.x === 5 && t.y === 7)!;
  plot.crop = {
    cropId: 'turnip',
    stage: 0,
    daysGrown: 0,
    watered: false,
    fertilized: false,
    wilted: false,
    qualityBonus: 0,
  };

  // Rainy day with deterministic rng=0.1 (< 0.35 growth bonus) should grow +2 days & leave soil watered
  const res = advanceAllTilesDay(tiles, 'spring', 'rainy', () => 0.1);
  const nextPlot = res.tiles.find((t) => t.x === 5 && t.y === 7)!;
  assert.equal(nextPlot.watered, true);
  assert.equal(nextPlot.crop?.daysGrown, 2);
  assert.equal(nextPlot.crop?.stage, 3);
  assert.equal(nextPlot.crop?.wilted, false);
});

test('heatwave wilts unwatered heat-sensitive crops while sprinkler prevents wilting', () => {
  const tiles = createInitialFarmGrid(28, 18, () => 0.99);
  const unprotected = tiles.find((t) => t.x === 6 && t.y === 7)!;
  unprotected.tilled = true;
  unprotected.watered = false;
  unprotected.crop = {
    cropId: 'turnip',
    stage: 1,
    daysGrown: 1,
    watered: false,
    fertilized: false,
    wilted: false,
    qualityBonus: 0,
  };

  // Place sprinkler at (8,8) covering (9,8)
  const sprinklerTile = tiles.find((t) => t.x === 8 && t.y === 8)!;
  sprinklerTile.gadget = 'sprinkler';
  const protectedPlot = tiles.find((t) => t.x === 9 && t.y === 8)!;
  protectedPlot.tilled = true;
  protectedPlot.watered = false;
  protectedPlot.crop = {
    cropId: 'turnip',
    stage: 1,
    daysGrown: 1,
    watered: false,
    fertilized: false,
    wilted: false,
    qualityBonus: 0,
  };

  const res = advanceAllTilesDay(tiles, 'autumn', 'heatwave', () => 0.5);
  assert.equal(res.tiles.find((t) => t.x === 6 && t.y === 7)!.crop?.wilted, true);
  assert.equal(res.tiles.find((t) => t.x === 9 && t.y === 8)!.crop?.wilted, false);
});

test('scarecrow protects crops from storm damage', () => {
  const tiles = createInitialFarmGrid(28, 18, () => 0.99);
  const scarecrowTile = tiles.find((t) => t.x === 6 && t.y === 8)!;
  scarecrowTile.gadget = 'scarecrow';

  const protectedPlot = tiles.find((t) => t.x === 7 && t.y === 8)!;
  protectedPlot.tilled = true;
  protectedPlot.crop = {
    cropId: 'strawberry',
    stage: 1,
    daysGrown: 1,
    watered: true,
    fertilized: false,
    wilted: false,
    qualityBonus: 0,
  };

  const unprotectedPlot = tiles.find((t) => t.x === 12 && t.y === 8)!;
  unprotectedPlot.tilled = true;
  unprotectedPlot.crop = {
    cropId: 'strawberry',
    stage: 1,
    daysGrown: 1,
    watered: true,
    fertilized: false,
    wilted: false,
    qualityBonus: 0,
  };

  // rng=0.05 (< 0.22 storm damage chance)
  const res = advanceAllTilesDay(tiles, 'spring', 'storm', () => 0.05);
  assert.equal(res.tiles.find((t) => t.x === 7 && t.y === 8)!.crop?.wilted, false);
  assert.equal(res.tiles.find((t) => t.x === 12 && t.y === 8)!.crop?.wilted, true);
});

test('romance gifting and marriage proposal validation', () => {
  const loved = getGiftAffectionGain('mina', 'strawberry');
  assert.equal(loved.reaction, 'loved');
  assert.equal(loved.heartsGain, 1.5);

  const tooLow = canProposeMarriage('mina', { mina: 4 }, true, null);
  assert.equal(tooLow.ok, false);

  const noFeather = canProposeMarriage('mina', { mina: 6.5 }, false, null);
  assert.equal(noFeather.ok, false);

  const ready = canProposeMarriage('mina', { mina: 6.5 }, true, null);
  assert.equal(ready.ok, true);
});

test('shop upgrade requirements, guild levels, and weather+guild sell pricing', () => {
  assert.equal(canUpgradeShop(1, 350, 150).ok, true);
  assert.equal(canUpgradeShop(1, 200, 150).ok, false);
  assert.equal(calculateGuildLevel(180), 2);
  // Turnip base 55 * sunny(1.1) * guildLv2(1.1) = 66.55 -> 67
  assert.equal(calculateSellPrice('turnip', 'sunny', 2, 0), 67);
});

test('touch-to-walk BFS pathfinding crosses the wooden bridge and stops adjacent to buildings', () => {
  const tiles = createInitialFarmGrid(28, 18, () => 0.99);
  // Walk from farmyard (7.5, 8.5) across river bridge (x=15, y=8..9) to Town Plaza (20, 10)
  const pathToTown = findWalkPath(tiles, 28, 18, 7.5, 8.5, 20, 10);
  assert.ok(pathToTown.length > 0);
  const last = pathToTown[pathToTown.length - 1];
  assert.equal(last.x, 20.5);
  assert.equal(last.y, 10.5);
  // Must pass through bridge x=15
  assert.ok(pathToTown.some((p) => Math.floor(p.x) === 15 && (Math.floor(p.y) === 8 || Math.floor(p.y) === 9)));

  // Tapping directly on Somchai's Shop building (22, 3) resolves to walkable spot adjacent to shop
  const pathToShop = findWalkPath(tiles, 28, 18, 20.5, 6.5, 22, 3);
  assert.ok(pathToShop.length > 0);
  const shopGoal = pathToShop[pathToShop.length - 1];
  assert.equal(Math.floor(shopGoal.y), 5);
});

import { createRegionGrid } from './worldLayouts';
import { getPortalsForMap, isCaveMapId, REGION_PORTALS, WORLD_MAPS } from './worldMaps';
import { isTileWalkable } from './rules';
import { WorldStore } from '../server/worldStore';

test('all 15 world regions generate valid 28x18 grids with walkable portal spawns and bidirectional links', () => {
  assert.equal(WORLD_MAPS.length, 15);
  for (const meta of WORLD_MAPS) {
    const tiles = createRegionGrid(meta.id, 'spring', 28, 18, () => 0.5);
    assert.equal(tiles.length, 28 * 18, `${meta.id} should have 504 tiles`);

    const portals = getPortalsForMap(meta.id);
    assert.ok(portals.length > 0, `${meta.id} should have at least 1 portal`);
    for (const portal of portals) {
      const portalTile = tiles.find((t) => t.x === portal.tx && t.y === portal.ty);
      assert.ok(portalTile, `Portal tile ${portal.id} must exist`);
      assert.equal(isTileWalkable(tiles, 28, 18, portal.tx, portal.ty), true, `Portal tile ${portal.id} must be walkable`);

      // Check arrival spawn in destination region is walkable
      const destTiles = createRegionGrid(portal.targetMapId, 'spring', 28, 18, () => 0.5);
      const sx = Math.floor(portal.spawnTx);
      const sy = Math.floor(portal.spawnTy);
      const spawnTile = destTiles.find((t) => t.x === sx && t.y === sy);
      assert.ok(spawnTile, `Spawn tile for ${portal.id} -> ${portal.targetMapId} must exist`);
      assert.equal(
        isTileWalkable(destTiles, 28, 18, sx, sy),
        true,
        `Spawn (${sx},${sy}) in ${portal.targetMapId} for ${portal.id} must be walkable`
      );

      // Verify return link exists from destination back to source (either direct or mountain lift loop)
      const destPortals = REGION_PORTALS[portal.targetMapId] || [];
      assert.ok(
        destPortals.some((dp) => dp.targetMapId === meta.id) ||
          (meta.id === 'mountain_pass' && portal.targetMapId === 'crystal_cave') ||
          (meta.id === 'deep_cavern' && portal.targetMapId === 'mountain_pass'),
        `Return connection missing between ${meta.id} and ${portal.targetMapId}`
      );
    }
  }
});

test('Crystaldeep Mine has 3 visually distinct underground floors plus Ice Cavern with ores and chests', () => {
  const f1 = createRegionGrid('crystal_cave', 'spring', 28, 18, () => 0.08);
  const f2 = createRegionGrid('azure_grotto', 'spring', 28, 18, () => 0.08);
  const f3 = createRegionGrid('deep_cavern', 'spring', 28, 18, () => 0.08);
  const ice = createRegionGrid('ice_cavern', 'winter', 28, 18, () => 0.08);

  assert.equal(isCaveMapId('crystal_cave'), true);
  assert.equal(isCaveMapId('azure_grotto'), true);
  assert.equal(isCaveMapId('deep_cavern'), true);
  assert.equal(isCaveMapId('ice_cavern'), true);

  // Floor 2 has an underground lake & bridges
  assert.ok(f2.some((t) => t.kind === 'water'));
  assert.ok(f2.some((t) => t.kind === 'bridge'));
  // Floor 1 & Floor 3 have distinct walkable tiles and treasure chests
  assert.ok(f1.some((t) => t.ore));
  assert.ok(f3.some((t) => t.forage?.kind === 'treasure_chest'));
  assert.ok(ice.some((t) => t.forage?.kind === 'treasure_chest'));
});

test('WorldStore supports foraging, treasure chests, orchard harvesting, and farm expansion', () => {
  const store = new WorldStore();
  const roomKey = `t_expand_${Date.now()}`;
  const room = store.getOrCreateRoom(roomKey);

  const expandTile = room.tiles.find((t) => t.expandablePlot);
  assert.ok(expandTile, 'Greenvale farm should have expandable plots');

  const expandRes = store.applyTileAction(roomKey, {
    action: 'expand_farm',
    tx: expandTile.x,
    ty: expandTile.y,
  });
  assert.equal(expandRes.ok, true);
  assert.ok(expandRes.changedTiles.length >= 10);
  assert.equal(expandRes.changedTiles[0].kind, 'farmable');

  const orchardTree = room.tiles.find((t) => t.kind === 'tree' && t.fruitReady);
  assert.ok(orchardTree, 'Greenvale farm should have fruit-ready orchard trees');
  const treeRes = store.applyTileAction(roomKey, {
    action: 'harvest_tree',
    tx: orchardTree.x,
    ty: orchardTree.y,
  });
  assert.equal(treeRes.ok, true);
  assert.equal(treeRes.harvested?.itemId, 'apple');

  const woodsKey = `whisperwood::${roomKey}`;
  const woods = store.getOrCreateRoom(woodsKey);
  const chestTile = woods.tiles.find((t) => t.forage?.kind === 'treasure_chest');
  assert.ok(chestTile, 'Whispering Woods should have a hidden treasure chest');
  const chestRes = store.applyTileAction(woodsKey, {
    action: 'open_chest',
    tx: chestTile.x,
    ty: chestTile.y,
  });
  assert.equal(chestRes.ok, true);
  assert.equal(chestRes.harvested?.itemId, 'ancient_relic');
});
