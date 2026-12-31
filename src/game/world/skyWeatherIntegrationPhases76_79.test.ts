import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeCloudLayerState,
  computeMoonState,
  computeSunState,
  generateStarfieldData,
  resolveDetailedDaylightPhase,
  resolveLunarPhaseName,
} from './celestialAndSkyMath';
import { WorldAtmosphereController } from './worldAtmosphereSystem';
import { computeGlobalLightingFrame } from './globalLightingSystem';
import {
  DynamicWeatherSimulationEngine,
  computeSurfacePuddleAndRunoff,
  computeWeatherAudioTargets,
  evaluateActiveStormCell,
} from './dynamicWeatherSimulation';
import { runPhase79WorldIntegrationAudit } from './worldIntegrationAuditPhase79';

describe('Phases 76–79: Sky, Clouds, Sun, Moon, Stars, Weather, Storms & World Integration', () => {
  it('resolves all 11 daylight phases, continuous sun arc, and lunar phases accurately', () => {
    const phases = new Set([
      resolveDetailedDaylightPhase(4.5),
      resolveDetailedDaylightPhase(6.0),
      resolveDetailedDaylightPhase(7.0),
      resolveDetailedDaylightPhase(9.5),
      resolveDetailedDaylightPhase(12.2),
      resolveDetailedDaylightPhase(15.0),
      resolveDetailedDaylightPhase(17.1),
      resolveDetailedDaylightPhase(18.3),
      resolveDetailedDaylightPhase(19.6),
      resolveDetailedDaylightPhase(21.2),
      resolveDetailedDaylightPhase(0.5),
    ]);
    assert.equal(phases.size, 11);

    const noonSun = computeSunState(12.0, 'summer');
    const midnightSun = computeSunState(0.0, 'summer');
    assert.equal(noonSun.isAboveHorizon, true);
    assert.equal(midnightSun.isAboveHorizon, false);
    assert.ok(noonSun.elevationRad > 0.7);

    assert.equal(resolveLunarPhaseName(0.0), 'new_moon');
    assert.equal(resolveLunarPhaseName(0.25), 'first_quarter');
    assert.equal(resolveLunarPhaseName(0.5), 'full_moon');
    assert.equal(resolveLunarPhaseName(0.75), 'last_quarter');

    const fullMoon = computeMoonState(0.0, 14.765);
    assert.ok(fullMoon.illuminationFraction > 0.9);
    const newMoon = computeMoonState(0.0, 0.0);
    assert.ok(newMoon.illuminationFraction < 0.05);
  });

  it('builds deterministic starfield with constellations and updates WorldAtmosphereController cleanly', () => {
    const stars = generateStarfieldData(2200, 77076);
    assert.equal(stars.count, 2200);
    assert.ok(stars.constellationNames.length >= 4);
    assert.equal(stars.positions.length, 2200 * 3);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a101d);
    scene.fog = new THREE.FogExp2(0x0a101d, 0.0005);
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.2, 2400);
    const ctrl = new WorldAtmosphereController(scene, 1200);
    const weatherEngine = new DynamicWeatherSimulationEngine();
    const wFrame = weatherEngine.step({
      dt: 0.1,
      elapsedSec: 5,
      worldX: 0,
      worldZ: 14,
      elevationM: 2,
      worldHour: 23.5,
      daySeed: 1,
      season: 'summer',
      userWeatherState: 'clear',
      insideBuildingName: null,
      isMobileOrSoftwareGl: false,
      maxRainParticlesCap: 200,
    });
    const lFrame = computeGlobalLightingFrame({
      worldHour: 23.5,
      cloudCoverage: wFrame.cloudCoverage,
      rainIntensity: wFrame.rainIntensity,
      fogDensityNorm: 0.05,
    });
    ctrl.update({ dt: 0.1, camera: cam, worldX: 0, worldZ: 14, lighting: lFrame, weather: wFrame });
    const cel = ctrl.getCelestialStats();
    assert.equal(cel.starCount, 1200);
    assert.ok(cel.starVisibility > 0.5);
    ctrl.dispose();
    assert.equal(scene.children.length, 0);
  });

  it('evaluates multi-layer wind-coupled clouds, moving storm cells, puddles/runoff, and audio targets', () => {
    const clouds = computeCloudLayerState({
      cloudCoverage: 0.78,
      rainIntensity: 0.65,
      nightFactor: 0.1,
      sunsetFactor: 0.0,
      wind: { directionRad: 0.4, dirX: 0.92, dirZ: 0.39, speedMs: 14, normalizedStrength: 0.7, gustFactor: 0.3 },
      elapsedSec: 18,
      cameraAltitudeM: 12,
    });
    assert.equal(clouds.strata.length, 3);
    assert.ok(clouds.strata[0].driftSpeedX > clouds.strata[2].driftSpeedX);
    assert.ok(clouds.cloudShadowAttenuation > 0.3);

    const stormRef = evaluateActiveStormCell(0, 0, 100, 0.7);
    const storm = evaluateActiveStormCell(stormRef.centerX, stormRef.centerZ, 100, 0.7);
    assert.ok(storm.intensity01 > 0.4);
    assert.equal(storm.isOverhead, true);
    assert.ok(storm.radiusM > 1000);

    const runoff = computeSurfacePuddleAndRunoff(0.85, 0.8, false);
    assert.ok(runoff.puddleCoverage01 > 0.7);
    assert.ok(runoff.windowRainStreak01 > 0.8);
    assert.equal(computeSurfacePuddleAndRunoff(0.85, 0.8, true).windowRainStreak01, 0);

    const audio = computeWeatherAudioTargets({
      rainIntensity: 0.8,
      windStrength01: 0.6,
      lightningFlash: 0.9,
      isIndoors: false,
      nearWater: true,
      inForest: false,
    });
    assert.equal(audio.rainSurfaceMode, 'water');
    assert.equal(audio.windBiomeMode, 'coastal');
    assert.ok(audio.thunderVolume > 0.5);
  });

  it('passes Phase 79 complete world-wide system integration audit', () => {
    const audit = runPhase79WorldIntegrationAudit();
    assert.equal(audit.passed, true, `Anomalies: ${audit.anomalies.join('; ')}`);
    assert.ok(audit.locationsCount >= 17);
    assert.equal(audit.locationsWithFiniteElevation, audit.locationsCount);
    assert.equal(audit.npcPopulationIdentityTarget, 600_000);
    assert.equal(audit.wildlifeIdentityTarget, 200_000);
    assert.equal(audit.totalUnifiedVehicles, 249);
    assert.equal(audit.allRiversFlowDownhillToOcean, true);
    assert.equal(audit.weatherAuditPassed, true);
    assert.equal(audit.lightingAuditPassed, true);
    assert.equal(audit.voiceServiceStatus, 'procedural_audio_only_missing_external_stt_credentials');
  });
});
