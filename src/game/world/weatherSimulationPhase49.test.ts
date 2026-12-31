import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DynamicWeatherSimulationEngine,
  EXTENDED_WEATHER_PRESETS,
  LOCATION_WEATHER_PROFILES,
  auditWeatherSimulationPhase49,
  computeLocationFogDensity,
  evaluateRegionalWeather,
  isPointShelteredIndoors,
} from './dynamicWeatherSimulation';

test('Phase 49: supports all 11 weather conditions, regional weather variations across all 17 locations, and zero contradictions', () => {
  const audit = auditWeatherSimulationPhase49();
  assert.equal(audit.supportedConditionsCount, 11);
  assert.equal(audit.locationsCovered, 17);
  assert.ok(audit.distinctRegionalConditionsObserved >= 3);
  assert.equal(audit.contradictoryStatesCount, 0);
  assert.equal(audit.transitionSmoothnessPassed, true);
  assert.equal(audit.indoorRainSuppressed, true);
  assert.equal(audit.permanentFogAvoided, true);
  assert.equal(audit.windVectorNormalized, true);
  assert.equal(audit.mobileRainCapEnforced, true);
  assert.equal(audit.allPassed, true);

  assert.equal(Object.keys(EXTENDED_WEATHER_PRESETS).length, 11);
  assert.equal(Object.keys(LOCATION_WEATHER_PROFILES).length, 17);

  // Deterministic regional weather must return identical condition for same seed
  const w1 = evaluateRegionalWeather('frostpeak_mountains', 9.0, 12, 'winter');
  const w2 = evaluateRegionalWeather('frostpeak_mountains', 9.0, 12, 'winter');
  assert.equal(w1, w2);
});

test('Phase 49: rain particles stay sheltered indoors, morning mist fades by midday, and mobile caps stay bounded', () => {
  const morningLake = computeLocationFogDensity({
    locationId: 'zenith_lake',
    condition: 'clear',
    worldHour: 6.75,
    elevationM: 25,
  });
  const middayLake = computeLocationFogDensity({
    locationId: 'zenith_lake',
    condition: 'clear',
    worldHour: 13.0,
    elevationM: 25,
  });
  assert.ok(morningLake.fogDensity > middayLake.fogDensity);
  assert.ok(middayLake.visibilityMeters >= 1600);

  // Building footprint shelter test
  const sampleBuildings = [{ minX: -10, maxX: 10, minZ: -10, maxZ: 10 }];
  assert.equal(isPointShelteredIndoors(0, 0, null, sampleBuildings), true);
  assert.equal(isPointShelteredIndoors(25, 25, null, sampleBuildings), false);
  assert.equal(isPointShelteredIndoors(25, 25, 'Vice Bay Hotel', sampleBuildings), true);

  // Smooth wind & rain particle mobile cap
  const engine = new DynamicWeatherSimulationEngine();
  let lastFrame = engine.step({
    dt: 0.25,
    elapsedSec: 1,
    worldX: -16800,
    worldZ: -11600,
    elevationM: 6,
    worldHour: 15.0,
    daySeed: 3,
    season: 'summer',
    userWeatherState: 'heavy_rain',
    insideBuildingName: null,
    isMobileOrSoftwareGl: true,
    maxRainParticlesCap: 120,
    lightningSample: 0.99,
  });
  for (let i = 0; i < 12; i++) {
    lastFrame = engine.step({
      dt: 0.25,
      elapsedSec: 2 + i * 0.25,
      worldX: -16800,
      worldZ: -11600,
      elevationM: 6,
      worldHour: 15.0,
      daySeed: 3,
      season: 'summer',
      userWeatherState: 'heavy_rain',
      insideBuildingName: null,
      isMobileOrSoftwareGl: true,
      maxRainParticlesCap: 120,
      lightningSample: 0.99,
    });
  }
  assert.ok(lastFrame.activeRainParticles > 0 && lastFrame.activeRainParticles <= 120);
  assert.ok(lastFrame.surfaceWetness > 0.7);
  assert.ok(lastFrame.vehicleTractionFactor >= 0.76 && lastFrame.vehicleTractionFactor <= 1.0);
});
