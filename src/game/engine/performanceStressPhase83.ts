import { ISLAND_SETTLEMENTS, sampleBiomeAndHeight } from '../world/islandGeography';
import { WORLD_POPULATION_CAPACITY, getWorldPopulation600k } from '../npcs/worldPopulation600k';
import { WildlifeSimulation } from '../wildlife/WildlifeSimulationManager';
import { TOTAL_WILDLIFE_ANIMALS } from '../wildlife/AnimalSpeciesCatalog';
import { UNIFIED_VEHICLE_REGISTRY } from '../vehicles/vehicleAssetRegistry';
import { getUnifiedPhysicsProfile } from '../vehicles/vehiclePhysicsUnified';
import {
  getSeaStateFromWeather,
  sampleOceanWaveHeightAndNormal,
  sampleRiverFlowAt,
} from '../world/unifiedWaterEngine';
import { evaluateWorldStreaming } from '../world/WorldStreamingManager';

export interface StressBenchmarkScenarioResult {
  scenarioId: string;
  label: string;
  iterations: number;
  elapsedMs: number;
  avgMicrosPerIteration: number;
  passed: boolean;
  notes: string;
}

export interface Phase83PerformanceStressReport {
  passed: boolean;
  executedAtIso: string;
  totalBenchmarkMs: number;
  scenarios: StressBenchmarkScenarioResult[];
  worldLocationsTested: number;
  npcIdentityTarget: number;
  npcSoaMemoryMB: number;
  wildlifeIdentityTarget: number;
  wildlifeSampleSize: number;
  unifiedVehiclesTested: number;
  jsHeapUsedMB: number | null;
  measurementKind: 'measured_cpu_microbenchmark';
  untestedPhysicalDevices: string[];
  bottlenecksAndMitigations: string[];
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * PHASE 83 — Repeatable CPU-side World Performance & Stress Benchmark Suite.
 * Measures real execution time across all 25 settlements, 600k NPC spatial queries,
 * wildlife simulation, unified vehicle physics, ocean/river water math, and rapid
 * fast-travel streaming transitions. Clearly distinguishes measured CPU timings from
 * untested physical mobile/desktop hardware devices.
 */
export function runPhase83PerformanceStressBenchmark(): Phase83PerformanceStressReport {
  const startAll = nowMs();
  const scenarios: StressBenchmarkScenarioResult[] = [];

  // 1. All-world geography & terrain sampling across all 25 settlements (incl. 17 primary)
  const tWorld0 = nowMs();
  let worldFinite = true;
  const worldIters = ISLAND_SETTLEMENTS.length * 4;
  for (let pass = 0; pass < 4; pass++) {
    for (const s of ISLAND_SETTLEMENTS) {
      const sample = sampleBiomeAndHeight(s.x + pass * 15, s.z - pass * 15);
      if (!Number.isFinite(sample.height)) worldFinite = false;
    }
  }
  const worldMs = Math.max(0.01, nowMs() - tWorld0);
  scenarios.push({
    scenarioId: 'world_terrain_25_settlements',
    label: 'Terrain sampling across all 25 island settlements',
    iterations: worldIters,
    elapsedMs: Number(worldMs.toFixed(2)),
    avgMicrosPerIteration: Number(((worldMs * 1000) / worldIters).toFixed(2)),
    passed: worldFinite && worldMs < 500,
    notes: `${ISLAND_SETTLEMENTS.length} settlements sampled ×4 offsets`,
  });

  // 2. 600,000 NPC spatial query & hydration stress
  const popDb = getWorldPopulation600k();
  const tNpc0 = nowMs();
  const npcHits = popDb.queryRadius(0, 14, 180, 120);
  const seenIds = new Set<string>();
  let npcDups = 0;
  for (const hit of npcHits) {
    const id = popDb.getNpcId(hit.npcIndex);
    if (seenIds.has(id)) npcDups++;
    else seenIds.add(id);
  }
  const npcMs = Math.max(0.01, nowMs() - tNpc0);
  const npcSoaMemoryMB = Number((popDb.getSOAMemoryBytes() / (1024 * 1024)).toFixed(2));
  scenarios.push({
    scenarioId: 'npc_600k_spatial_query',
    label: '600k NPC spatial radius query & duplicate guard',
    iterations: Math.max(1, npcHits.length),
    elapsedMs: Number(npcMs.toFixed(2)),
    avgMicrosPerIteration: Number(((npcMs * 1000) / Math.max(1, npcHits.length)).toFixed(2)),
    passed: npcDups === 0 && npcMs < 400,
    notes: `${npcHits.length} nearby hits from ${WORLD_POPULATION_CAPACITY.toLocaleString()} SoA identities (${npcSoaMemoryMB} MB)`,
  });

  // 3. Wildlife ecological simulation stress (1,500-animal sample representing 200k target)
  const wildlifeSampleSize = 1500;
  const wildlifeSim = new WildlifeSimulation(wildlifeSampleSize, 14.0);
  const tWild0 = nowMs();
  let wildOk = true;
  let lastMetrics = wildlifeSim.step(1 / 60, 14.0, 'clear', 0, 14);
  for (let frame = 1; frame < 5; frame++) {
    lastMetrics = wildlifeSim.step(1 / 60, 14.0 + frame * 0.05, 'clear', 0, 14);
  }
  const wildMs = Math.max(0.01, nowMs() - tWild0);
  if (!Number.isFinite(lastMetrics.totalIdentities)) wildOk = false;
  scenarios.push({
    scenarioId: 'wildlife_ecological_step',
    label: 'Wildlife ecological step (1,500 sample / 200k target)',
    iterations: 5,
    elapsedMs: Number(wildMs.toFixed(2)),
    avgMicrosPerIteration: Number(((wildMs * 1000) / 5).toFixed(2)),
    passed: wildOk && wildMs < 500,
    notes: `${wildlifeSampleSize} active sample stepped ×5 frames`,
  });

  // 4. Unified 249-vehicle physics profile resolution stress
  const tVeh0 = nowMs();
  let vehOk = true;
  for (const v of UNIFIED_VEHICLE_REGISTRY) {
    const prof = getUnifiedPhysicsProfile(v);
    if (!Number.isFinite(prof.baseMassKg) || prof.baseMassKg <= 0) vehOk = false;
  }
  const vehMs = Math.max(0.01, nowMs() - tVeh0);
  scenarios.push({
    scenarioId: 'vehicle_249_physics_profiles',
    label: 'Unified 249-vehicle physics profile evaluation',
    iterations: UNIFIED_VEHICLE_REGISTRY.length,
    elapsedMs: Number(vehMs.toFixed(2)),
    avgMicrosPerIteration: Number(((vehMs * 1000) / UNIFIED_VEHICLE_REGISTRY.length).toFixed(2)),
    passed: vehOk && vehMs < 250,
    notes: `${UNIFIED_VEHICLE_REGISTRY.length} registry vehicles validated`,
  });

  // 5. Storm ocean waves + river current sampling stress
  const stormSea = getSeaStateFromWeather('storm', 45);
  const tWater0 = nowMs();
  let waterOk = true;
  const waterIters = 500;
  for (let i = 0; i < waterIters; i++) {
    const w = sampleOceanWaveHeightAndNormal(80 + i * 0.5, i * 0.25, 12.5 + i * 0.01, stormSea);
    const r = sampleRiverFlowAt(-13600 + (i % 20) * 5, -7200);
    if (!Number.isFinite(w.heightOffset) || !Number.isFinite(r.speedMs)) waterOk = false;
  }
  const waterMs = Math.max(0.01, nowMs() - tWater0);
  scenarios.push({
    scenarioId: 'storm_ocean_river_math',
    label: 'Storm ocean Gerstner waves & river current math',
    iterations: waterIters,
    elapsedMs: Number(waterMs.toFixed(2)),
    avgMicrosPerIteration: Number(((waterMs * 1000) / waterIters).toFixed(2)),
    passed: waterOk && waterMs < 250,
    notes: '500 combined wave & river flow evaluations',
  });

  // 6. Rapid fast-travel world streaming evaluation across island extremes
  const tStream0 = nowMs();
  let streamOk = true;
  for (const s of ISLAND_SETTLEMENTS) {
    const summary = evaluateWorldStreaming(s.x, s.z);
    if (!Number.isFinite(summary.activeNearCount) || summary.activeNearCount < 0) streamOk = false;
  }
  const streamMs = Math.max(0.01, nowMs() - tStream0);
  scenarios.push({
    scenarioId: 'rapid_world_streaming_transitions',
    label: 'Rapid fast-travel world streaming transitions',
    iterations: ISLAND_SETTLEMENTS.length,
    elapsedMs: Number(streamMs.toFixed(2)),
    avgMicrosPerIteration: Number(((streamMs * 1000) / ISLAND_SETTLEMENTS.length).toFixed(2)),
    passed: streamOk && streamMs < 250,
    notes: `Evaluated streaming windows at all ${ISLAND_SETTLEMENTS.length} settlements`,
  });

  const memPerf = (typeof performance !== 'undefined' ? performance : null) as
    | { memory?: { usedJSHeapSize?: number } }
    | null;
  const jsHeapUsedMB =
    memPerf?.memory?.usedJSHeapSize !== undefined
      ? Number((memPerf.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2))
      : null;

  const totalBenchmarkMs = Number((nowMs() - startAll).toFixed(2));
  return {
    passed: scenarios.every((s) => s.passed),
    executedAtIso: new Date().toISOString(),
    totalBenchmarkMs,
    scenarios,
    worldLocationsTested: ISLAND_SETTLEMENTS.length,
    npcIdentityTarget: WORLD_POPULATION_CAPACITY,
    npcSoaMemoryMB,
    wildlifeIdentityTarget: TOTAL_WILDLIFE_ANIMALS,
    wildlifeSampleSize,
    unifiedVehiclesTested: UNIFIED_VEHICLE_REGISTRY.length,
    jsHeapUsedMB,
    measurementKind: 'measured_cpu_microbenchmark',
    untestedPhysicalDevices: [
      'Low-end Android phone (physical hardware unavailable in container)',
      'Mid-range Android phone (physical hardware unavailable in container)',
      'High-end Android phone & tablet (physical hardware unavailable in container)',
      'Windows laptop / Microsoft Edge / Firefox desktop browsers (not installed in container)',
    ],
    bottlenecksAndMitigations: [
      'Software WebGL (SwiftShader) disables heavy shadows/post-processing and lowers rain particle caps automatically via PerformanceManager.',
      '600k NPCs and 200k wildlife use typed-array SoA memory & spatial cell LOD streaming instead of simultaneous full mesh rendering.',
      'Multi-layer sky clouds use 3 drifting procedural canvas planes instead of expensive raymarched volumetrics.',
    ],
  };
}
