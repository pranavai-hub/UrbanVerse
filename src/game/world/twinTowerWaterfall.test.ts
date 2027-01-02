import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WATERFALL_DESKTOP_DROP_COUNT,
  WATERFALL_DROP_VERTEX_SHADER,
  WATERFALL_GRAVITY_MPS2,
  WATERFALL_HEIGHT_M,
  WATERFALL_MIST_GROUND_FADE_M,
  WATERFALL_MIST_OPACITY,
  WATERFALL_MIST_SPRITE_COUNT,
  WATERFALL_MIST_VERTEX_SHADER,
  WATERFALL_MOBILE_DROP_COUNT,
  WATERFALL_SITE,
  WATERFALL_TERMINAL_SPEED_MPS,
  WATERFALL_TOWER_HEIGHT_M,
  computeWaterfallBallistics,
  evaluateWaterfallDropKinematics,
  resolveWaterfallDropCount,
} from './twinTowerWaterfall';
import {
  VICE_BAY_MAIN_ATTRACTION,
  VICE_BAY_MAIN_ATTRACTIONS,
  getViceBayDistrict18At,
} from './viceBayDistricts';

test('waterfall counts, opacity, gravity, and height match spec', () => {
  assert.equal(WATERFALL_HEIGHT_M, 120.0);
  assert.equal(WATERFALL_GRAVITY_MPS2, 9.8);
  assert.equal(WATERFALL_TERMINAL_SPEED_MPS, 25.0);
  assert.equal(WATERFALL_DESKTOP_DROP_COUNT, 40_000);
  assert.equal(WATERFALL_MOBILE_DROP_COUNT, 8_000);
  assert.equal(resolveWaterfallDropCount(false), 40_000);
  assert.equal(resolveWaterfallDropCount(true), 8_000);
  assert.equal(WATERFALL_MIST_SPRITE_COUNT, 1_500);
  assert.equal(WATERFALL_MIST_OPACITY, 0.05);
  assert.ok(WATERFALL_MIST_GROUND_FADE_M >= 2.0);
});

test('waterfall drops accelerate at 9.8 m/s² and cap smoothly at 25 m/s over 120 m', () => {
  const b = computeWaterfallBallistics(120, 9.8, 25);
  assert.ok(Math.abs(b.timeToTerminalS - 25 / 9.8) < 1e-6);
  assert.ok(Math.abs(b.totalFallDurationS - 6.0755) < 0.01);

  const early = evaluateWaterfallDropKinematics(0.5, b);
  const mid = evaluateWaterfallDropKinematics(1.5, b);
  const fast = evaluateWaterfallDropKinematics(3.5, b);
  const end = evaluateWaterfallDropKinematics(b.totalFallDurationS, b);

  assert.ok(Math.abs(early.speedMps - 4.9) < 1e-5);
  assert.ok(Math.abs(mid.speedMps - 14.7) < 1e-5);
  assert.equal(fast.speedMps, 25.0);
  assert.ok(mid.speedMps > early.speedMps);
  assert.ok(fast.speedMps > mid.speedMps);
  assert.ok(Math.abs(end.dropMeters - 120.0) < 0.01);
});

test('vertex shaders implement gravity acceleration, speed stretching, and soft ground fade', () => {
  assert.ok(WATERFALL_DROP_VERTEX_SHADER.includes('0.5 * g * age * age'));
  assert.ok(WATERFALL_DROP_VERTEX_SHADER.includes('uTerminalSpeed'));
  assert.ok(WATERFALL_DROP_VERTEX_SHADER.includes('lengthM = width *'));
  assert.ok(WATERFALL_MIST_VERTEX_SHADER.includes('groundFade'));
  assert.ok(WATERFALL_MIST_VERTEX_SHADER.includes('uGroundFadeM'));
  assert.ok(WATERFALL_MIST_VERTEX_SHADER.includes('uMistOpacity'));
});

test('waterfall tower is registered as Vice Bay main city attraction matching WATERFALL_SITE', () => {
  assert.equal(VICE_BAY_MAIN_ATTRACTION.isMainAttraction, true);
  assert.equal(VICE_BAY_MAIN_ATTRACTION.rank, 1);
  assert.equal(VICE_BAY_MAIN_ATTRACTION.worldX, WATERFALL_SITE.x);
  assert.equal(VICE_BAY_MAIN_ATTRACTION.worldZ, WATERFALL_SITE.z);
  assert.equal(VICE_BAY_MAIN_ATTRACTION.heightM, WATERFALL_HEIGHT_M);
  assert.equal(VICE_BAY_MAIN_ATTRACTION.towerHeightM, WATERFALL_TOWER_HEIGHT_M);
  assert.equal(VICE_BAY_MAIN_ATTRACTIONS[0]?.id, VICE_BAY_MAIN_ATTRACTION.id);
  const dist = getViceBayDistrict18At(
    VICE_BAY_MAIN_ATTRACTION.worldX,
    VICE_BAY_MAIN_ATTRACTION.worldZ
  );
  assert.equal(dist?.id, VICE_BAY_MAIN_ATTRACTION.districtId);
  // Overlook sits west of open lagoon on the coastal promenade road (X = 40.5)
  assert.ok(VICE_BAY_MAIN_ATTRACTION.overlookX < 52);
});
