import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCOMOTION_GAIT_SPEEDS } from '../characters/locomotionController';
import { getStage5WallColliders } from '../world/stage5BuildingsAndShops';
import {
  STAGE8_RUN_SPEED_MPS,
  STAGE8_STARTING_WALLET_INR,
  STAGE8_WALK_SPEED_MPS,
  buildStage8ShopDirection,
  createInitialWalletState,
  findNearestStage8Bench,
  findNearestStage8Shop,
  purchaseShopItem,
  resolveCarEntryAnimationPose,
  resolveSolidAabbWalls,
  resolveSolidCircleObstacles,
} from './stage8PlaySystem';

test('Stage 8 enforces exact 1.4 m/s walk and 4.0 m/s run speeds', () => {
  assert.equal(STAGE8_WALK_SPEED_MPS, 1.4);
  assert.equal(STAGE8_RUN_SPEED_MPS, 4.0);
  assert.equal(LOCOMOTION_GAIT_SPEEDS.walk, 1.4);
  assert.equal(LOCOMOTION_GAIT_SPEEDS.sprint, 4.0);
});

test('Stage 8 solid collisions push player out of trees/poles/people/vehicles and Stage 5 walls', () => {
  const circ = resolveSolidCircleObstacles(0.1, 0, 0.34, [
    { id: 'tree', x: 0, z: 0, radius: 0.42 },
  ]);
  assert.equal(circ.collided, true);
  assert.ok(Math.hypot(circ.x, circ.z) >= 0.75);

  const walls = getStage5WallColliders();
  assert.ok(walls.length > 0);
  const w0 = walls[0];
  const insideX = (w0.minX + w0.maxX) * 0.5;
  const insideZ = (w0.minZ + w0.maxZ) * 0.5;
  const wRes = resolveSolidAabbWalls(insideX, insideZ, 0.36, [w0]);
  assert.equal(wRes.collided, true);
  const stillInside =
    wRes.x > w0.minX && wRes.x < w0.maxX && wRes.z > w0.minZ && wRes.z < w0.maxZ;
  assert.equal(stillInside, false);
});

test('Stage 8 benches, shops, greeting directions & ₹2000 wallet purchases work accurately', () => {
  const bench = findNearestStage8Bench(23.0, 20.5, 2.5);
  assert.ok(bench && bench.id === 's8_bench_park_w');

  const bakery = findNearestStage8Shop(-72.5, -28.0, 5.0);
  assert.ok(bakery && bakery.key === 'BAKERY');

  const greet = buildStage8ShopDirection(0, 14, 'Priya Nair', 'BAKERY');
  assert.match(greet.line, /Priya Nair/);
  assert.match(greet.line, /BAKERY/);
  assert.ok(greet.distanceM > 30);

  let wallet = createInitialWalletState();
  assert.equal(wallet.walletInr, STAGE8_STARTING_WALLET_INR);
  assert.equal(wallet.bagCount, 0);

  const r1 = purchaseShopItem(wallet, 'BAKERY', 'Sourdough Loaf', 120);
  assert.equal(r1.ok, true);
  wallet = r1.nextState;
  assert.equal(wallet.walletInr, 1880);
  assert.equal(wallet.bagCount, 1);

  const rFail = purchaseShopItem(wallet, 'CYCLES', 'Road Bicycle', 2500);
  assert.equal(rFail.ok, false);
  assert.equal(rFail.nextState.walletInr, 1880);
  assert.equal(rFail.nextState.bagCount, 1);
});

test('Stage 8 car entry/exit sequence steps smoothly through door, feet, seat, close & hands on wheel', () => {
  assert.equal(resolveCarEntryAnimationPose(0.05).stage, 'walk_to_door');
  assert.equal(resolveCarEntryAnimationPose(0.3).stage, 'open_door');
  assert.ok(resolveCarEntryAnimationPose(0.3).doorOpenRatio > 0.5);
  assert.equal(resolveCarEntryAnimationPose(0.47).stage, 'step_in_left_foot');
  assert.equal(resolveCarEntryAnimationPose(0.65).stage, 'step_in_right_foot');
  assert.equal(resolveCarEntryAnimationPose(0.82).stage, 'sit_close_door');
  const final = resolveCarEntryAnimationPose(1.0);
  assert.equal(final.stage, 'hands_on_wheel');
  assert.equal(final.doorOpenRatio, 0);
  assert.equal(final.seatBlend, 1);
  assert.equal(final.handOnWheelBlend, 1);
});
