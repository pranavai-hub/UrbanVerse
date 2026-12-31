import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DAY_NIGHT_HOURS_PER_SEC,
  advanceTimeOfDay,
  globalWeatherManager,
} from '../weather/WeatherManager';
import { computeGlobalLightingFrame } from './globalLightingSystem';
import { STAGE6_LAMP_COORDS } from './stage6NatureAndStreetDetail';
import {
  STAGE7_CYCLE_SECONDS,
  STAGE7_RAIN_ROAD_METALNESS,
  STAGE7_RAIN_ROAD_ROUGHNESS,
  STAGE7_SUNSET_HEX,
  computeEnginePitchHz,
  computeFountainAudioGain,
  createStreetLampGroundPools,
  shouldPlayDaytimeBirds,
  skipAheadTimeOfDay,
} from './stage7DayNightWeatherSound';

test('Stage 7 day-night cycle completes 24 hours in exactly 5 minutes (300 s)', () => {
  assert.equal(STAGE7_CYCLE_SECONDS, 300);
  assert.ok(Math.abs(DEFAULT_DAY_NIGHT_HOURS_PER_SEC - 24 / 300) < 1e-6);
  const start = 7.2;
  const afterHalf = advanceTimeOfDay(start, 150);
  assert.ok(Math.abs(afterHalf - 19.2) < 1e-4);
  const afterFull = advanceTimeOfDay(start, 300);
  assert.ok(Math.abs(afterFull - start) < 1e-4);
});

test('Stage 7 T skip-ahead cycles cleanly through morning -> noon -> sunset -> night -> morning', () => {
  const h1 = skipAheadTimeOfDay(7.2);
  assert.equal(h1, 12.5);
  const h2 = skipAheadTimeOfDay(h1);
  assert.equal(h2, 18.15);
  const h3 = skipAheadTimeOfDay(h2);
  assert.equal(h3, 22.0);
  const h4 = skipAheadTimeOfDay(h3);
  assert.equal(h4, 7.2);
});

test('Stage 7 sunset turns orange (#ff8a4a) and night stays dark but readable with glowing lamps & windows', () => {
  const sunset = computeGlobalLightingFrame({
    worldHour: 18.0,
    cloudCoverage: 0,
    rainIntensity: 0,
    fogDensityNorm: 0,
  });
  assert.ok(sunset.sunsetFactor > 0.65);
  const sr = (sunset.sunColorHex >> 16) & 0xff;
  const sg = (sunset.sunColorHex >> 8) & 0xff;
  const sb = sunset.sunColorHex & 0xff;
  const tr = (STAGE7_SUNSET_HEX >> 16) & 0xff;
  const tg = (STAGE7_SUNSET_HEX >> 8) & 0xff;
  const tb = STAGE7_SUNSET_HEX & 0xff;
  assert.ok(Math.abs(sr - tr) <= 24, `sunset R ${sr} near ${tr}`);
  assert.ok(Math.abs(sg - tg) <= 24, `sunset G ${sg} near ${tg}`);
  assert.ok(Math.abs(sb - tb) <= 24, `sunset B ${sb} near ${tb}`);

  const night = computeGlobalLightingFrame({
    worldHour: 22.5,
    cloudCoverage: 0,
    rainIntensity: 0,
    fogDensityNorm: 0,
  });
  assert.ok(night.nightFactor > 0.9);
  assert.ok(night.hemiIntensity >= 0.28, 'Night must stay dark but readable');
  assert.ok(night.nightTargets.streetlightsEmissive > 1.4);
  assert.ok(night.nightTargets.buildingWindowsEmissive > 0.5);
  assert.ok(night.nightTargets.vehicleLightsFactor > 0.9);
});

test('Stage 7 rain road wetness matches roughness 0.22 & metalness 0.25 and lamp pools toggle cleanly', () => {
  const rain = globalWeatherManager.getParams('rain');
  assert.equal(rain.roadRoughness, STAGE7_RAIN_ROAD_ROUGHNESS);
  assert.equal(rain.roadMetalness, STAGE7_RAIN_ROAD_METALNESS);
  assert.equal(rain.roadRoughness, 0.22);
  assert.equal(rain.roadMetalness, 0.25);

  const pools = createStreetLampGroundPools(STAGE6_LAMP_COORDS);
  assert.equal(pools.poolCount, STAGE6_LAMP_COORDS.length);
  assert.equal(pools.group.visible, false);
  pools.setIntensity(0.9);
  assert.equal(pools.group.visible, true);
  assert.ok(pools.getIntensity() > 0.85);
  pools.setIntensity(0);
  assert.equal(pools.group.visible, false);
  pools.dispose();
});

test('Stage 7 fountain sound is louder when near, birds play only by day without rain, and engine pitch follows speed', () => {
  const near = computeFountainAudioGain(2);
  const mid = computeFountainAudioGain(16);
  const far = computeFountainAudioGain(45);
  assert.ok(near > mid && mid > far && far === 0);

  assert.equal(shouldPlayDaytimeBirds(0.05, 0.0), true);
  assert.equal(shouldPlayDaytimeBirds(0.85, 0.0), false);
  assert.equal(shouldPlayDaytimeBirds(0.05, 0.7), false);

  const idlePitch = computeEnginePitchHz(0);
  const cityPitch = computeEnginePitchHz(40);
  const fastPitch = computeEnginePitchHz(110);
  assert.ok(idlePitch < cityPitch && cityPitch < fastPitch);
});
