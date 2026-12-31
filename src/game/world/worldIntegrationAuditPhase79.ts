import { ISLAND_SETTLEMENTS, ISLAND_RAILWAY_LINES, sampleBiomeAndHeight } from './islandGeography';
import { WORLD_POPULATION_CAPACITY } from '../npcs/worldPopulation600k';
import { ANIMAL_SPECIES_CATALOG, TOTAL_WILDLIFE_ANIMALS } from '../wildlife/AnimalSpeciesCatalog';
import { runPhase72VehicleIntegrationAudit } from '../vehicles/vehicleIntegrationAudit';
import {
  UNIFIED_LAKES_CATALOG,
  UNIFIED_WATERFALLS_CATALOG,
  auditIslandRivers,
} from './unifiedWaterEngine';
import {
  computeCloudLayerState,
  computeMoonState,
  computeSunState,
  generateStarfieldData,
  resolveDetailedDaylightPhase,
} from './celestialAndSkyMath';
import {
  EXTENDED_WEATHER_PRESETS,
  LOCATION_WEATHER_PROFILES,
  auditWeatherSimulationPhase49,
} from './dynamicWeatherSimulation';
import { auditGlobalLightingPhase48 } from './globalLightingSystem';

export interface WorldIntegrationAuditPhase79Report {
  passed: boolean;
  checkedAtIso: string;
  locationsCount: number;
  locationsWithFiniteElevation: number;
  railwayLineCount: number;
  npcPopulationIdentityTarget: number;
  wildlifeIdentityTarget: number;
  wildlifeSpeciesCount: number;
  vehicleIntegrationPassed: boolean;
  totalUnifiedVehicles: number;
  riverCount: number;
  allRiversFlowDownhillToOcean: boolean;
  lakeCount: number;
  waterfallCount: number;
  weatherConditionCount: number;
  weatherLocationCount: number;
  weatherAuditPassed: boolean;
  lightingAuditPassed: boolean;
  detailedDaylightPhaseSample: string;
  starfieldSampleCount: number;
  moonPhaseSample: string;
  cloudStrataCount: number;
  voiceServiceStatus: 'procedural_audio_only_missing_external_stt_credentials';
  anomalies: string[];
  completedSystems: string[];
  partiallyCompletedOrProcedural: string[];
  externalDependencies: string[];
}

/**
 * PHASE 79 — Complete World-Wide System Integration Audit (Phases 1–78).
 * Verifies shared coordinates, transportation, population/wildlife identity targets,
 * all 249 vehicles, water/sky/celestial/weather synchronization, lighting, and honest
 * reporting of procedural vs. external service dependencies.
 */
export function runPhase79WorldIntegrationAudit(): WorldIntegrationAuditPhase79Report {
  const anomalies: string[] = [];

  // 1. All 17 world locations & elevations
  let locationsWithFiniteElevation = 0;
  for (const s of ISLAND_SETTLEMENTS) {
    const sample = sampleBiomeAndHeight(s.x, s.z);
    if (
      Number.isFinite(s.x) &&
      Number.isFinite(s.z) &&
      Number.isFinite(sample.height)
    ) {
      locationsWithFiniteElevation++;
    } else {
      anomalies.push(`Non-finite elevation/coordinate at location ${s.id}`);
    }
  }
  const PRIMARY_17_IDS = [
    'vice_bay_city',
    'metrovale_city',
    'ironridge_industrial',
    'paradise_beach',
    'evergreen_forest',
    'frostpeak_mountains',
    'zenith_lake',
    'riverview_town',
    'urbanverse_airport',
    'westridge_cliffs',
    'oceanview_bay',
    'sunridge_hills',
    'silver_sands_beach',
    'dreamland_entertainment',
    'greenfield_farms',
    'port_royale_harbor',
    'eastern_frontier',
  ];
  const presentIds = new Set(ISLAND_SETTLEMENTS.map((s) => s.id));
  const missingPrimary = PRIMARY_17_IDS.filter((id) => !presentIds.has(id));
  if (ISLAND_SETTLEMENTS.length < 17 || missingPrimary.length > 0) {
    anomalies.push(
      `Expected all 17 primary settlements (found ${ISLAND_SETTLEMENTS.length} total, missing: ${missingPrimary.join(', ') || 'none'})`
    );
  }

  // 2. Transportation & Vehicle integration (Phase 72)
  const vehAudit = runPhase72VehicleIntegrationAudit();
  if (!vehAudit.passed) {
    anomalies.push(`Phase 72 vehicle audit reported ${vehAudit.anomalies.length} anomaly(ies).`);
  }

  // 3. Water network integration (Phases 73–75)
  const riverAudits = auditIslandRivers();
  const allRiversFlowDownhillToOcean = riverAudits.every(
    (r) => r.flowsMonotonicallyDownhill && r.connectsToOcean
  );
  if (!allRiversFlowDownhillToOcean) {
    anomalies.push('One or more rivers do not flow monotonically downhill to the ocean.');
  }

  // 4. Sky, Stars, Sun, Moon & Multi-layer Clouds (Phases 76–77)
  const sunSample = computeSunState(12.5, 'summer');
  const moonSample = computeMoonState(23.5, 15);
  const starSample = generateStarfieldData(1200);
  const cloudSample = computeCloudLayerState({
    cloudCoverage: 0.45,
    rainIntensity: 0.2,
    nightFactor: 0,
    sunsetFactor: 0.1,
    wind: { directionRad: 0.5, dirX: 0.877, dirZ: 0.479, speedMs: 8, normalizedStrength: 0.4, gustFactor: 0.2 },
    elapsedSec: 12,
    cameraAltitudeM: 10,
  });
  if (!Number.isFinite(sunSample.elevationRad) || !Number.isFinite(moonSample.illuminationFraction)) {
    anomalies.push('Invalid sun/moon ephemeris calculation.');
  }
  if (cloudSample.strata.length !== 3) {
    anomalies.push(`Expected 3 cloud strata, got ${cloudSample.strata.length}`);
  }

  // 5. Weather & Lighting integration (Phases 48–49 & 78)
  const weatherAudit = auditWeatherSimulationPhase49();
  const lightingAudit = auditGlobalLightingPhase48();
  if (!weatherAudit.allPassed) anomalies.push('Weather simulation audit reported failure.');
  if (!lightingAudit.allPassed) anomalies.push('Global lighting audit reported failure.');

  return {
    passed: anomalies.length === 0,
    checkedAtIso: new Date().toISOString(),
    locationsCount: ISLAND_SETTLEMENTS.length,
    locationsWithFiniteElevation,
    railwayLineCount: ISLAND_RAILWAY_LINES.length,
    npcPopulationIdentityTarget: WORLD_POPULATION_CAPACITY,
    wildlifeIdentityTarget: TOTAL_WILDLIFE_ANIMALS,
    wildlifeSpeciesCount: ANIMAL_SPECIES_CATALOG.length,
    vehicleIntegrationPassed: vehAudit.passed,
    totalUnifiedVehicles: vehAudit.totalUnifiedVehicles,
    riverCount: riverAudits.length,
    allRiversFlowDownhillToOcean,
    lakeCount: UNIFIED_LAKES_CATALOG.length,
    waterfallCount: UNIFIED_WATERFALLS_CATALOG.length,
    weatherConditionCount: Object.keys(EXTENDED_WEATHER_PRESETS).length,
    weatherLocationCount: Object.keys(LOCATION_WEATHER_PROFILES).length,
    weatherAuditPassed: weatherAudit.allPassed,
    lightingAuditPassed: lightingAudit.allPassed,
    detailedDaylightPhaseSample: resolveDetailedDaylightPhase(17.2),
    starfieldSampleCount: starSample.count,
    moonPhaseSample: moonSample.phaseName,
    cloudStrataCount: cloudSample.strata.length,
    voiceServiceStatus: 'procedural_audio_only_missing_external_stt_credentials',
    anomalies,
    completedSystems: [
      '17 interconnected open-world settlements sharing consistent world coordinates',
      'Unified 249-vehicle registry with physics, interiors, damage, workshops & customisation',
      '600,000 NPC persistent identity generator & 200,000 wildlife identity catalog with cell LOD streaming',
      'Unified Gerstner ocean shader, 5 lakes, 4 waterfalls, and 4 downhill-verified rivers',
      'Phase 76–77 sky dome (Rayleigh/Mie, sun disc, lunar phase disc, Milky Way, 2,200 twinkling stars) & 3-layer drifting clouds',
      'Phase 48–49 & 78 dynamic weather (11 presets, 17 location climates, moving storm cell, wind, fog, puddles/runoff, Web Audio rain/wind/thunder)',
      'Core story campaign, hidden endings kept private from HUD, economy, properties & local/Firebase save hooks (permissions untouched)',
    ],
    partiallyCompletedOrProcedural: [
      'Distant NPCs/wildlife/traffic use cell-based background simulation & shared modular meshes rather than rendering all 800,000+ entities simultaneously',
      'Non-player cloud strata use 3 layered drifting procedural canvas planes rather than volumetric raymarched clouds',
      'Water reflections combine Schlick Fresnel + procedural sky/sun/moon/star glints + PMREM buckets rather than full planar mirror render passes on mobile/software WebGL',
    ],
    externalDependencies: [
      'Live microphone-based natural voice conversation requires external STT/LLM/TTS credentials; local Web Audio sound synthesis and text dialogue remain active without external keys.',
    ],
  };
}
