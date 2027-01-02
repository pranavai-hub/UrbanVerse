import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOLUMETRIC_BASE_DENSITY,
  VOLUMETRIC_BILATERAL_BLUR_FRAGMENT_GLSL3,
  VOLUMETRIC_BLUE_NOISE_SIZE,
  VOLUMETRIC_COMPOSITE_FRAGMENT_GLSL3,
  VOLUMETRIC_DEFAULT_ENABLED,
  VOLUMETRIC_DEFAULT_INTENSITY,
  VOLUMETRIC_HALF_HEIGHT_M,
  VOLUMETRIC_HG_G,
  VOLUMETRIC_LIGHT_STEPS,
  VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3,
  VOLUMETRIC_RES_SCALE,
  computeVolumetricEffectiveStrength,
  computeVolumetricHalfSize,
  evaluateHeightDensity,
  evaluateHenyeyGreensteinPhase,
  generateTileableBlueNoise,
} from './volumetricLightPass';

test('volumetric light constants match exact requested specs', () => {
  assert.equal(VOLUMETRIC_LIGHT_STEPS, 24);
  assert.equal(VOLUMETRIC_HG_G, 0.7);
  assert.equal(VOLUMETRIC_HALF_HEIGHT_M, 60.0);
  assert.equal(VOLUMETRIC_RES_SCALE, 0.5);
  assert.equal(VOLUMETRIC_DEFAULT_ENABLED, true);
  assert.ok(VOLUMETRIC_BASE_DENSITY > 0 && VOLUMETRIC_BASE_DENSITY <= 0.002);
  assert.ok(VOLUMETRIC_DEFAULT_INTENSITY > 0 && VOLUMETRIC_DEFAULT_INTENSITY <= 0.6);

  assert.deepEqual(computeVolumetricHalfSize(1280, 720), { width: 640, height: 360 });
  assert.deepEqual(computeVolumetricHalfSize(1, 1), { width: 1, height: 1 });
});

test('Henyey-Greenstein phase (g=0.7) peaks strongly toward the sun', () => {
  const forward = evaluateHenyeyGreensteinPhase(1.0, 0.7);
  const side = evaluateHenyeyGreensteinPhase(0.0, 0.7);
  const backward = evaluateHenyeyGreensteinPhase(-1.0, 0.7);

  assert.ok(forward > side * 20, `expected forward (${forward}) >> side (${side})`);
  assert.ok(side > backward * 2, `expected side (${side}) > backward (${backward})`);
  assert.ok(Math.abs(forward - 1.503) < 0.02);
});

test('air density halves every 60 m of altitude', () => {
  assert.equal(evaluateHeightDensity(0, 0, 60), 1);
  assert.ok(Math.abs(evaluateHeightDensity(60, 0, 60) - 0.5) < 1e-6);
  assert.ok(Math.abs(evaluateHeightDensity(120, 0, 60) - 0.25) < 1e-6);
  assert.ok(Math.abs(evaluateHeightDensity(180, 0, 60) - 0.125) < 1e-6);
  assert.equal(evaluateHeightDensity(-5, 0, 60), 1);
});

test('tileable blue noise has uniform full-range distribution and high-frequency energy', () => {
  const size = VOLUMETRIC_BLUE_NOISE_SIZE;
  const rgba = generateTileableBlueNoise(size, 1337);
  assert.equal(rgba.length, size * size * 4);

  let minV = 255;
  let maxV = 0;
  let sum = 0;
  let neighborDiffSum = 0;
  let neighborCount = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = rgba[(y * size + x) * 4];
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
      sum += v;
      const right = rgba[(y * size + ((x + 1) % size)) * 4];
      const down = rgba[(((y + 1) % size) * size + x) * 4];
      neighborDiffSum += Math.abs(v - right) + Math.abs(v - down);
      neighborCount += 2;
    }
  }
  const mean = sum / (size * size);
  const meanNeighborDiff = neighborDiffSum / neighborCount;
  assert.equal(minV, 0);
  assert.equal(maxV, 255);
  assert.ok(mean > 120 && mean < 135, `unexpected mean=${mean}`);
  // True blue noise separates neighboring values much more than smooth/uniform random (~85)
  assert.ok(
    meanNeighborDiff > 95,
    `expected high-frequency blue-noise separation > 95, got ${meanNeighborDiff.toFixed(1)}`
  );
});

test('effective strength obeys enabled toggle, indoors, night, and clear-day bounds', () => {
  const day = computeVolumetricEffectiveStrength({
    enabled: true,
    intensity: VOLUMETRIC_DEFAULT_INTENSITY,
    sunElevation: 0.3,
    cloudCoverage: 0.1,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0.6,
    isIndoors: false,
  });
  const off = computeVolumetricEffectiveStrength({
    enabled: false,
    intensity: VOLUMETRIC_DEFAULT_INTENSITY,
    sunElevation: 0.3,
    cloudCoverage: 0.1,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0.6,
    isIndoors: false,
  });
  const indoors = computeVolumetricEffectiveStrength({
    enabled: true,
    intensity: VOLUMETRIC_DEFAULT_INTENSITY,
    sunElevation: 0.3,
    cloudCoverage: 0.1,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0.6,
    isIndoors: true,
  });
  const night = computeVolumetricEffectiveStrength({
    enabled: true,
    intensity: VOLUMETRIC_DEFAULT_INTENSITY,
    sunElevation: -0.1,
    cloudCoverage: 0,
    rainIntensity: 0,
    nightFactor: 1,
    sunsetFactor: 0,
    isIndoors: false,
  });
  assert.ok(day > 0.35 && day < 0.7);
  assert.equal(off, 0);
  assert.equal(indoors, 0);
  assert.equal(night, 0);
});

test('GLSL3 shaders sample real shadow maps, HG phase, height density, blue noise, and depth-aware blur', () => {
  assert.match(VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3, /sampler2DShadow\s+tSunShadowNear/);
  assert.match(VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3, /sampler2DShadow\s+tSunShadowWide/);
  assert.match(VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3, /for\s*\(\s*int i = 0;\s*i < VOLUMETRIC_STEPS;\s*i\+\+\s*\)/);
  assert.match(VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3, /henyeyGreenstein/);
  assert.match(VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3, /exp2\(-h \/ max\(1\.0, halfHeightM\)\)/);
  assert.match(VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3, /tBlueNoise/);
  assert.doesNotMatch(VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3, /uSunScreenPos/);
  assert.match(VOLUMETRIC_BILATERAL_BLUR_FRAGMENT_GLSL3, /sigmaDepth/);
  assert.match(VOLUMETRIC_COMPOSITE_FRAGMENT_GLSL3, /upsampleVolumetric/);
});
