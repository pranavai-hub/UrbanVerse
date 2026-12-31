import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INDOOR_LIGHTING_PROFILES,
  auditGlobalLightingPhase48,
  computeGlobalLightingFrame,
  computeTexelSnappedShadowAnchor,
  resolveDaylightPeriod,
  resolveShadowQualityConfig,
} from './globalLightingSystem';

test('Phase 48: global lighting produces coherent morning, midday, afternoon, sunset, and night transitions across all 17 locations', () => {
  const audit = auditGlobalLightingPhase48();
  assert.equal(audit.locationsTested, 17);
  assert.equal(audit.timesOfDayTested, 5);
  assert.equal(audit.buildingTypesCovered, 14);
  assert.equal(audit.reflectionBucketsSupported, 4);
  assert.equal(audit.maxShadowCastingLights, 1);
  assert.equal(audit.daylightMonotonicMiddayPeak, true);
  assert.equal(audit.nightEmissiveBoundsValid, true);
  assert.equal(audit.indoorExposureBalanced, true);
  assert.equal(audit.pbrCompatibilityValid, true);
  assert.equal(audit.allPassed, true);

  assert.equal(resolveDaylightPeriod(6.2), 'dawn');
  assert.equal(resolveDaylightPeriod(9.0), 'morning');
  assert.equal(resolveDaylightPeriod(12.5), 'midday');
  assert.equal(resolveDaylightPeriod(15.5), 'afternoon');
  assert.equal(resolveDaylightPeriod(18.1), 'sunset');
  assert.equal(resolveDaylightPeriod(23.0), 'night');

  // Verify reflection bucket switches smoothly with daylight & weather
  assert.equal(
    computeGlobalLightingFrame({
      worldHour: 12.5,
      cloudCoverage: 0.1,
      rainIntensity: 0,
      fogDensityNorm: 0.05,
    }).reflectionBucket,
    'day_clear'
  );
  assert.equal(
    computeGlobalLightingFrame({
      worldHour: 12.5,
      cloudCoverage: 0.8,
      rainIntensity: 0.4,
      fogDensityNorm: 0.3,
    }).reflectionBucket,
    'day_overcast'
  );
  assert.equal(
    computeGlobalLightingFrame({
      worldHour: 18.15,
      cloudCoverage: 0.2,
      rainIntensity: 0,
      fogDensityNorm: 0.1,
    }).reflectionBucket,
    'sunset_golden'
  );
  assert.equal(
    computeGlobalLightingFrame({
      worldHour: 23.0,
      cloudCoverage: 0.2,
      rainIntensity: 0,
      fogDensityNorm: 0.1,
    }).reflectionBucket,
    'night_urban'
  );
});

test('Phase 48: shadow quality tiers, texel snapping stability, and 14 indoor lighting profiles stay within physical bounds', () => {
  const sw = resolveShadowQualityConfig('High', true, false);
  const mobile = resolveShadowQualityConfig('High', false, true);
  const desktopHigh = resolveShadowQualityConfig('High', false, false);
  const desktopUltra = resolveShadowQualityConfig('Ultra', false, false);

  assert.equal(sw.enabled, false);
  assert.equal(mobile.mapSize, 1024);
  assert.equal(desktopHigh.mapSize, 1536);
  assert.equal(desktopUltra.mapSize, 2048);

  // Sub-texel player motion must snap to the same shadow anchor to eliminate shimmer
  const a1 = computeTexelSnappedShadowAnchor(100.01, 2.0, -40.01, desktopHigh);
  const a2 = computeTexelSnappedShadowAnchor(100.03, 2.01, -40.02, desktopHigh);
  assert.deepEqual(a1, a2);

  assert.equal(Object.keys(INDOOR_LIGHTING_PROFILES).length, 14);
  for (const profile of Object.values(INDOOR_LIGHTING_PROFILES)) {
    assert.equal(profile.decay, 2);
    assert.ok(profile.intensity >= 14 && profile.intensity <= 26);
    assert.ok(profile.envIntensityIndoor >= 0.2 && profile.envIntensityIndoor <= 0.45);
  }
});
