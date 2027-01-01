import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  SUN_SHADOW_CASCADE_MAP_SIZE,
  SUN_SHADOW_PCF_KERNEL,
  buildDualCascadeDirLightLoopGlsl,
  buildThree3x3PcfGetShadowGlsl,
  computeSunCascadeBlend,
  computeTexelSnappedShadowAnchor,
  installDualCascade3x3PcfShadowShader,
  resolveDualSunShadowConfig,
} from './globalLightingSystem';

test('dualSunShadows: configures two 2048px near and wide sun shadow maps with 3x3 PCF softening', () => {
  const desktop = resolveDualSunShadowConfig('High', false, false);
  assert.equal(desktop.enabled, true);
  assert.equal(desktop.mapSize, SUN_SHADOW_CASCADE_MAP_SIZE);
  assert.equal(desktop.near.mapSize, 2048);
  assert.equal(desktop.wide.mapSize, 2048);
  assert.equal(desktop.pcfKernelSize, SUN_SHADOW_PCF_KERNEL);
  assert.equal(desktop.pcfKernelSize, 3);
  assert.ok(desktop.near.frustumRadiusM < desktop.wide.frustumRadiusM);
  assert.ok(desktop.near.worldUnitsPerTexel < desktop.wide.worldUnitsPerTexel);
  assert.equal(desktop.near.pcfRadius, 3);
  assert.equal(desktop.near.frustumRadiusM, 30);
  assert.equal(desktop.near.farM, 120);
  assert.equal(desktop.near.bias, -0.0005);
  assert.equal(desktop.near.normalBias, 0.02);
  assert.equal(desktop.wide.pcfRadius, 1.0);

  // Sub-texel snapping keeps both cascades shimmer-free
  const nearA = computeTexelSnappedShadowAnchor(10.005, 0, 14.004, desktop.near);
  const nearB = computeTexelSnappedShadowAnchor(10.01, 0, 14.009, desktop.near);
  assert.deepEqual(nearA, nearB);

  const wideA = computeTexelSnappedShadowAnchor(10.01, 0, 14.02, desktop.wide);
  const wideB = computeTexelSnappedShadowAnchor(10.02, 0, 14.03, desktop.wide);
  assert.deepEqual(wideA, wideB);

  // Low preset disables shadows cleanly
  const low = resolveDualSunShadowConfig('Low', false, false);
  assert.equal(low.enabled, false);
  assert.equal(low.near.mapSize, 2048);
  assert.equal(low.wide.mapSize, 2048);
});

test('dualSunShadows: cascade blend smoothly transitions from near (0) to wide (1) without hard seams', () => {
  assert.equal(computeSunCascadeBlend(0.5, 0.5, 0.5), 0);
  assert.equal(computeSunCascadeBlend(0.15, 0.5, 0.5), 0);
  const mid = computeSunCascadeBlend(0.94, 0.5, 0.5);
  assert.ok(mid > 0 && mid < 1, `expected smooth blend in margin, got ${mid}`);
  assert.equal(computeSunCascadeBlend(0.99, 0.5, 0.5), 1);
  assert.equal(computeSunCascadeBlend(1.2, 0.5, 0.5), 1);
  assert.equal(computeSunCascadeBlend(0.5, 0.5, 1.1), 1);
});

test('dualSunShadows: 3x3 PCF GLSL kernel has 9 exact taps and shader patch installs cleanly into Three.js', () => {
  const glsl = buildThree3x3PcfGetShadowGlsl();
  const tapMatches = glsl.match(/texture\(\s*shadowMap,/g) || [];
  assert.equal(tapMatches.length, 9, 'expected exact 3x3 (9-tap) PCF filter');
  assert.ok(glsl.includes('1.0 / 9.0'));

  const loopGlsl = buildDualCascadeDirLightLoopGlsl(0.8, 0.96);
  assert.ok(loopGlsl.includes('directionalShadowMap[ 0 ]'));
  assert.ok(loopGlsl.includes('directionalShadowMap[ 1 ]'));
  assert.ok(loopGlsl.includes('UNROLLED_LOOP_INDEX == 0'));

  const res = installDualCascade3x3PcfShadowShader();
  assert.equal(res.installed, true);
  assert.equal(res.pcfReplaced, true);
  assert.equal(res.cascadeLoopReplaced, true);
  assert.ok(THREE.ShaderChunk.shadowmap_pars_fragment.includes('1.0 / 9.0'));
  assert.ok(THREE.ShaderChunk.lights_fragment_begin.includes('sWideCsm'));
});
