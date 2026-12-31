import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  MegaPopulationSimulation,
  MegaPopulationVisualManager,
  MEGA_NPC_COUNT,
} from './MegaPopulationManager';
import { UNIQUE_100_NPC_REGISTRY } from './UniqueNPCRegistry';
import { NPCSystemManager } from './NPCSystem';
import { ISLAND_SETTLEMENTS } from '../world/islandGeography';

const TOTAL_ISLAND_NPCS = MEGA_NPC_COUNT;

test('MegaPopulation progressive scale benchmarks (1k -> 10k -> 100k -> 600k) stay fast, disjoint, and bounded in RAM', () => {
  const scales = [1_000, 10_000, 100_000, TOTAL_ISLAND_NPCS];
  const benchmarkRows: Array<{
    scale: number;
    initMs: number;
    soaMB: number;
    viceBayStepMs: number;
    redwoodStepMs: number;
    tier1: number;
    tier2: number;
    tier3: number;
    tier4: number;
  }> = [];

  for (const scale of scales) {
    const t0 = performance.now();
    const sim = new MegaPopulationSimulation(scale, 15.5);
    const initMs = Number((performance.now() - t0).toFixed(2));

    // Warm one frame, then benchmark Vice Bay metro core & outer Redwood Sanctuary
    sim.step(1 / 60, 15.5, 0, 14);
    const mVB = sim.step(1 / 60, 15.5, 0, 14);
    const mRW = sim.step(1 / 60, 15.5, -28500, -13500);

    assert.equal(mVB.totalIdentities, scale);
    assert.equal(
      mVB.tier1Full3DCount +
        mVB.tier2Simplified3DCount +
        mVB.tier3CellSimulatedCount +
        mVB.tier4StatisticalCount,
      scale
    );
    assert.equal(
      mRW.tier1Full3DCount +
        mRW.tier2Simplified3DCount +
        mRW.tier3CellSimulatedCount +
        mRW.tier4StatisticalCount,
      scale
    );

    const soaMB = Number((mVB.soaMemoryBytes / (1024 * 1024)).toFixed(2));
    benchmarkRows.push({
      scale,
      initMs,
      soaMB,
      viceBayStepMs: mVB.lastStepDurationMs,
      redwoodStepMs: mRW.lastStepDurationMs,
      tier1: mVB.tier1Full3DCount,
      tier2: mVB.tier2Simplified3DCount,
      tier3: mVB.tier3CellSimulatedCount,
      tier4: mVB.tier4StatisticalCount,
    });

    if (scale === TOTAL_ISLAND_NPCS) {
      assert.ok(initMs < 4000, `600k init took too long: ${initMs}ms`);
      assert.ok(soaMB < 45, `600k SOA memory exceeded budget: ${soaMB}MB`);
      assert.ok(mVB.lastStepDurationMs < 20, `Vice Bay step exceeded budget: ${mVB.lastStepDurationMs}ms`);
      assert.ok(mRW.lastStepDurationMs < 10, `Redwood step exceeded budget: ${mRW.lastStepDurationMs}ms`);
    }
  }

  console.log('MegaPopulation Progressive Benchmarks:', JSON.stringify(benchmarkRows));
});

test('600,000 NPCs reuse UniqueNPCRegistry 100 archetypes with combinatorial appearance diversity across 25 settlements', () => {
  assert.equal(UNIQUE_100_NPC_REGISTRY.length, 100);
  const sim = new MegaPopulationSimulation(TOTAL_ISLAND_NPCS, 11.0);

  const distinctShirts = new Set<number>();
  const distinctHair = new Set<number>();
  const distinctSettlements = new Set<string>();
  const distinctTemplates = new Set<string>();

  for (let i = 0; i < TOTAL_ISLAND_NPCS; i += 2400) {
    const h = sim.hydrateNPCSpec(i);
    assert.ok(h.citizen.citizenId.startsWith('CIT-'));
    assert.ok(h.appearance.proportions.heightScale >= 0.88 && h.appearance.proportions.heightScale <= 1.12);
    distinctShirts.add(h.appearance.outfit.upperColorHex);
    distinctHair.add(h.appearance.hairColorHex);
    distinctSettlements.add(h.settlement.id);
    distinctTemplates.add(h.template.id);
  }

  assert.ok(distinctShirts.size >= 8, `Expected diverse shirt colors, got ${distinctShirts.size}`);
  assert.ok(distinctHair.size >= 5, `Expected diverse hair colors, got ${distinctHair.size}`);
  assert.ok(distinctTemplates.size >= 30, `Expected wide archetype mix, got ${distinctTemplates.size}`);
  assert.ok(
    distinctSettlements.size >= ISLAND_SETTLEMENTS.length - 3,
    `Expected NPC distribution across 25 settlements, got ${distinctSettlements.size}`
  );
});

test('MegaPopulation persistent interaction deltas survive export/import and Three.js LOD pooling obeys strict GPU slot caps', () => {
  const simA = new MegaPopulationSimulation(25_000, 14.0);
  const recorded = simA.recordInteraction(1420, 5, 14.25);
  assert.equal(recorded.interactionCount, 1);
  assert.equal(recorded.relationshipDelta, 5);

  const exported = simA.exportPersistentDeltas();
  assert.equal(exported.length, 1);

  const simB = new MegaPopulationSimulation(25_000, 14.0);
  simB.importPersistentDeltas(exported);
  const restored = simB.getPersistentDelta(1420);
  assert.ok(restored);
  assert.equal(restored.interactionCount, 1);
  assert.equal(restored.relationshipDelta, 5);
  assert.equal(restored.lastSpokenHour, 14.25);

  const scene = new THREE.Scene();
  const visualMgr = new MegaPopulationVisualManager(scene, true, 12_000, 15.5);
  const res = visualMgr.update(1 / 60, 15.5, 'clear', 0, 14, 1.0);
  assert.ok(res.metrics.activeTier1RigCount <= 5);
  assert.ok(res.metrics.activeTier2MeshCount <= 10);
  visualMgr.dispose();

  const npcSys = new NPCSystemManager(scene, 6);
  npcSys.update(1 / 60, 15.5, 'clear', 0, 14, true, 1.0);
  const sysMetrics = npcSys.getMegaPopulationMetrics();
  assert.ok(sysMetrics !== null);
  assert.equal(sysMetrics!.totalIdentities, TOTAL_ISLAND_NPCS);
  npcSys.dispose(scene);
});
