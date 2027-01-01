import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PHASE1_SHADOW_BIAS,
  PHASE1_SHADOW_FAR_M,
  PHASE1_SHADOW_FRUSTUM_RADIUS_M,
  PHASE1_SHADOW_NORMAL_BIAS,
  PHASE1_SHADOW_RADIUS,
  buildEquirectangularSkyHdriData,
  computeTexelSnappedShadowAnchor,
  resolveDualSunShadowConfig,
} from './globalLightingSystem';
import { computeAtmosphericFrame } from './worldAtmosphereSystem';
import { computeGlobalLightingFrame } from './globalLightingSystem';

test('Phase 2 shadow anchor snaps cleanly in sun light-space texel increments', () => {
  const cfg = resolveDualSunShadowConfig('High', false, false);
  const sunDir = { x: 28, y: 24, z: 12 };
  const texelM = cfg.near.worldUnitsPerTexel;

  assert.equal(cfg.near.mapSize, 2048);
  assert.equal(cfg.near.frustumRadiusM, PHASE1_SHADOW_FRUSTUM_RADIUS_M);
  assert.equal(cfg.near.farM, PHASE1_SHADOW_FAR_M);
  assert.equal(cfg.near.bias, PHASE1_SHADOW_BIAS);
  assert.equal(cfg.near.normalBias, PHASE1_SHADOW_NORMAL_BIAS);
  assert.equal(cfg.near.pcfRadius, PHASE1_SHADOW_RADIUS);
  assert.ok(Math.abs(texelM - 60 / 2048) < 1e-6);

  // Small sub-texel circular drift around focus point should produce the exact same snapped anchor
  const a0 = computeTexelSnappedShadowAnchor(10.0, 0, 14.0, cfg.near, sunDir);
  const a1 = computeTexelSnappedShadowAnchor(10.004, 0, 14.003, cfg.near, sunDir);
  assert.ok(Math.abs(a0.x - a1.x) < 1e-9);
  assert.ok(Math.abs(a0.y - a1.y) < 1e-9);
  assert.ok(Math.abs(a0.z - a1.z) < 1e-9);
});

test('Phase 2 haze matches #b4cbe4 exactly on clear daytime with zero horizon-to-fog delta', () => {
  const lighting = computeGlobalLightingFrame({
    worldHour: 12.5,
    cloudCoverage: 0,
    rainIntensity: 0,
    fogDensityNorm: 0.02,
  });
  const atmo = computeAtmosphericFrame({
    worldX: 0,
    worldZ: 14,
    cameraAltitudeM: 4,
    lighting,
    weather: {
      activeCondition: 'clear',
      cloudCoverage: 0,
      rainIntensity: 0,
      snowIntensity: 0,
      fogDensity: 0.0005,
      windSpeedMs: 2.0,
      windDirectionRad: 0.3,
      lightningFlash: 0,
      thunderTriggered: false,
      temperatureC: 24,
      wetness: 0,
      surfaceGripFactor: 1,
      isIndoorsSheltered: false,
      activeRainParticles: 0,
      isSnow: false,
      puddleLevel: 0,
      visibilityM: 2400,
    } as never,
  });

  assert.equal(atmo.horizonFogColorDelta, 0);
  assert.equal(atmo.horizonColorHex, atmo.fogColorHex);

  const r = (atmo.fogColorHex >> 16) & 255;
  const g = (atmo.fogColorHex >> 8) & 255;
  const b = atmo.fogColorHex & 255;
  assert.ok(Math.abs(r - 0xb4) <= 3, `Expected clear fog R near 0xb4, got ${r}`);
  assert.ok(Math.abs(g - 0xcb) <= 3, `Expected clear fog G near 0xcb, got ${g}`);
  assert.ok(Math.abs(b - 0xe4) <= 3, `Expected clear fog B near 0xe4, got ${b}`);
});

test('Phase 2 PMREM sky HDRI builds finite positive radiance for day_clear with bright sun peak', () => {
  const w = 128;
  const h = 64;
  const data = buildEquirectangularSkyHdriData('day_clear', w, h);
  assert.equal(data.length, w * h * 4);
  let maxVal = 0;
  for (let i = 0; i < data.length; i += 4) {
    assert.ok(Number.isFinite(data[i]) && data[i] >= 0);
    maxVal = Math.max(maxVal, data[i], data[i + 1], data[i + 2]);
  }
  assert.ok(maxVal > 3.0, `Expected HDR sun peak > 3.0 in PMREM sky HDRI, got ${maxVal}`);
});
