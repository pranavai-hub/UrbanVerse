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
  WATERFALL_TERMINAL_SPEED_MPS,
  computeWaterfallBallistics,
  evaluateWaterfallDropKinematics,
  resolveWaterfallDropCount,
} from './twinTowerWaterfall';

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
