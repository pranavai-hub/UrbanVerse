import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildEquirectangularSkyHdriData,
  computeGlobalLightingFrame,
  inspectSkyHdriRadiance,
} from './globalLightingSystem';

test('morningSkyHdri: linear HDR equirectangular morning sky has peak sun > 1.0, warm horizon, and azure zenith', () => {
  const data = buildEquirectangularSkyHdriData('morning_golden', 256, 128);
  assert.equal(data.length, 256 * 128 * 4);

  const stats = inspectSkyHdriRadiance(data, 256, 128);
  assert.ok(stats.peakLuminance > 5.0, `expected HDR peak > 5.0, got ${stats.peakLuminance}`);
  assert.ok(
    stats.horizonWarmthRatio > 1.05,
    `expected warm peach-gold morning horizon (R>B), got ratio ${stats.horizonWarmthRatio}`
  );
  assert.ok(
    stats.zenithBlueDominance > 1.5,
    `expected crisp blue morning zenith (B>R), got ratio ${stats.zenithBlueDominance}`
  );
});

test('morningSkyHdri: 07:11 AM selects morning_golden HDRI bucket with low warm directional sun', () => {
  const morning = computeGlobalLightingFrame({
    worldHour: 7.18,
    cloudCoverage: 0.14,
    rainIntensity: 0,
    fogDensityNorm: 0.05,
  });
  assert.equal(morning.reflectionBucket, 'morning_golden');

  const elevDeg = Math.asin(morning.sunDirection.y) * (180 / Math.PI);
  assert.ok(elevDeg >= 12 && elevDeg <= 25, `expected low morning sun (12-25 deg), got ${elevDeg}`);

  const r = (morning.sunColorHex >> 16) & 0xff;
  const g = (morning.sunColorHex >> 8) & 0xff;
  const b = morning.sunColorHex & 0xff;
  assert.ok(r > g && g > b, `expected warm golden sun color, got #${morning.sunColorHex.toString(16)}`);
  assert.ok(morning.sunDirection.x > 0.7, 'expected morning sun rising from the east (+X)');
});
