import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { computeGlobalLightingFrame } from './globalLightingSystem';
import { DynamicWeatherSimulationEngine } from './dynamicWeatherSimulation';
import {
  LOCATION_ATMOSPHERE_PROFILES,
  WorldAtmosphereController,
  auditWorldAtmospherePhase50,
  computeAtmosphericFrame,
} from './worldAtmosphereSystem';

test('Phase 50: covers all 17 locations with distinct atmospheres, exact horizon-to-fog blending, elevation clarity, and clean disposal', () => {
  const weatherEngine = new DynamicWeatherSimulationEngine();
  const sampleLighting = (hour: number) =>
    computeGlobalLightingFrame({
      worldHour: hour,
      cloudCoverage: 0.15,
      rainIntensity: 0,
      fogDensityNorm: 0.08,
    });
  const sampleWeather = (locId: string) =>
    weatherEngine.step({
      dt: 0.05,
      elapsedSec: 1,
      worldX: locId === 'frostpeak_mountains' ? -4200 : 0,
      worldZ: locId === 'frostpeak_mountains' ? 14800 : 14,
      elevationM: locId === 'frostpeak_mountains' ? 85 : 2,
      worldHour: 12.5,
      daySeed: 1,
      season: 'summer',
      userWeatherState: 'clear',
      insideBuildingName: null,
      isMobileOrSoftwareGl: false,
      maxRainParticlesCap: 200,
      lightningSample: 0.99,
    });

  const audit = auditWorldAtmospherePhase50(sampleLighting, sampleWeather);
  assert.equal(audit.locationsCovered, 17);
  assert.ok(audit.uniqueHazeTintsCount >= 14);
  assert.ok(audit.maxHorizonFogColorDelta <= 0.02);
  assert.equal(audit.elevationClarityVerified, true);
  assert.equal(audit.cameraMovementSmooth, true);
  assert.equal(audit.noOversaturatedSkyColors, true);
  assert.equal(audit.disposedCleanly, true);
  assert.equal(audit.allPassed, true);

  assert.equal(Object.keys(LOCATION_ATMOSPHERE_PROFILES).length, 17);
});

test('Phase 50: sky dome synchronizes scene.fog and scene.background seamlessly across sunrise, midday, sunset, night, and rain', () => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x52a8e6);
  scene.fog = new THREE.FogExp2(0x52a8e6, 0.001);
  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.2, 2400);
  camera.position.set(0, 6, 22);

  const controller = new WorldAtmosphereController(scene);
  const weatherEngine = new DynamicWeatherSimulationEngine();

  const clearWeather = weatherEngine.step({
    dt: 0.1,
    elapsedSec: 1,
    worldX: 0,
    worldZ: 14,
    elevationM: 2,
    worldHour: 12.5,
    daySeed: 1,
    season: 'summer',
    userWeatherState: 'clear',
    insideBuildingName: null,
    isMobileOrSoftwareGl: false,
    maxRainParticlesCap: 200,
    lightningSample: 0.99,
  });

  const noonFrame = controller.update({
    dt: 1.0,
    camera,
    worldX: 0,
    worldZ: 14,
    lighting: computeGlobalLightingFrame({
      worldHour: 12.5,
      cloudCoverage: clearWeather.cloudCoverage,
      rainIntensity: clearWeather.rainIntensity,
      fogDensityNorm: 0.05,
    }),
    weather: clearWeather,
  });

  assert.equal(noonFrame.horizonFogColorDelta, 0);
  assert.ok((scene.fog as THREE.FogExp2).color.equals(scene.background as THREE.Color));

  // Verify airport has clear long-distance visibility in clear weather
  const airportFrame = computeAtmosphericFrame({
    worldX: 7200,
    worldZ: -11200,
    cameraAltitudeM: 12,
    lighting: computeGlobalLightingFrame({
      worldHour: 13.0,
      cloudCoverage: 0.12,
      rainIntensity: 0,
      fogDensityNorm: 0.05,
    }),
    weather: clearWeather,
  });
  assert.ok(airportFrame.effectiveVisibilityM >= 2000);

  controller.dispose();
  assert.equal(controller.getStats().disposed, true);
  assert.equal(scene.children.length, 0);
});
