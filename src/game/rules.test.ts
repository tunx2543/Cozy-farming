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
