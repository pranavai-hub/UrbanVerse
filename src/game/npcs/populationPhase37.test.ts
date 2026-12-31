import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SETTLEMENT_POPULATION_PROFILES,
  WORLD_POPULATION_CAPACITY,
  WorldPopulation600kDatabase,
} from './worldPopulation600k';
import { NPC_100_PROFESSION_TEMPLATES } from './npcCharacterDesignLibrary';

test('Phase 37: Materializes 600,000 unique persistent NPC identities across all 17 locations with realistic non-uniform density', () => {
  const db = new WorldPopulation600kDatabase(WORLD_POPULATION_CAPACITY);
  const report = db.validatePopulation();

  assert.equal(report.valid, true, `Validation issues: ${report.issues.join('; ')}`);
  assert.equal(report.totalIdentities, 600_000);
  assert.equal(SETTLEMENT_POPULATION_PROFILES.length, 17);
  assert.equal(report.permanentResidents + report.temporaryVisitors, 600_000);
  assert.ok(report.permanentResidents > 480_000, 'Permanent residents should make up majority of island');
  assert.ok(report.temporaryVisitors >= 80_000, 'Temporary visitors should be tracked separately');

  // Verify geographically realistic density (cities >> wilderness/mountains)
  assert.ok(report.settlementCounts.vice_bay_city > 100_000);
  assert.ok(report.settlementCounts.metrovale_city > 100_000);
  assert.ok(report.settlementCounts.vice_bay_city > report.settlementCounts.frostpeak_mountains * 20);
  assert.ok(report.settlementCounts.sunridge_hills > report.settlementCounts.evergreen_forest * 5);

  // Verify 100% valid residential & workplace assignments
  assert.equal(report.residentialCoverageRatio, 1);
  assert.equal(report.workplaceCoverageRatio, 1);
  assert.ok(report.residentialBuildingCount >= 55);
  assert.ok(report.workplaceFacilityCount >= 80);

  // Memory & init budget check
  assert.ok(report.soaMemoryMB < 48, `Expected SOA RAM < 48MB, got ${report.soaMemoryMB}MB`);
  assert.ok(report.initDurationMs < 4000, `600k init took too long: ${report.initDurationMs}ms`);

  console.log(
    'Phase 37 Population Summary:',
    JSON.stringify({
      total: report.totalIdentities,
      permanent: report.permanentResidents,
      visitors: report.temporaryVisitors,
      soaMemoryMB: report.soaMemoryMB,
      initMs: report.initDurationMs,
      buildings: report.residentialBuildingCount,
      workplaces: report.workplaceFacilityCount,
    })
  );
});

test('Phase 37: Deterministic Phase 36 identity hydration, visitor origin/destination tracking, and persistence across reload', () => {
  const dbA = new WorldPopulation600kDatabase(60_000);
  const idFirst = dbA.hydrateFullIdentity(12_345);
  const idSecond = dbA.hydrateFullIdentity(12_345);

  // Deterministic identity consistency
  assert.deepEqual(idFirst, idSecond);
  assert.ok(idFirst.templateIndex >= 0 && idFirst.templateIndex < NPC_100_PROFESSION_TEMPLATES.length);
  assert.ok(idFirst.residenceBuildingId !== null);
  assert.ok(idFirst.workplaceFacilityId !== null);
  assert.ok(idFirst.appearance.id === idFirst.id);

  // Find a temporary visitor and confirm separate origin & destination records
  let visitorIdx = -1;
  for (let i = 100; i < dbA.capacity; i++) {
    if (dbA.roleCode[i] === 2) {
      visitorIdx = i;
      break;
    }
  }
  assert.ok(visitorIdx >= 0, 'Expected at least one temporary visitor');
  const visitor = dbA.hydrateFullIdentity(visitorIdx);
  assert.equal(visitor.isTemporaryVisitor, true);
  assert.equal(visitor.householdId, null);
  assert.ok(visitor.destinationFacilityId !== null);
  assert.notEqual(visitor.originSettlementId, visitor.workSettlementId);

  // Sparse persistence export/import round-trip
  dbA.recordPersistentDelta({
    npcIndex: 12_345,
    familiarityDelta: 14,
    interactionCount: 3,
    lastActivityCode: 5,
    lastUpdatedHour: 16.5,
  });
  const exported = dbA.exportPersistentDeltas();
  assert.equal(exported.length, 1);

  const dbB = new WorldPopulation600kDatabase(60_000);
  dbB.importPersistentDeltas(exported);
  const restored = dbB.getPersistentDelta(12_345);
  assert.ok(restored);
  assert.equal(restored.familiarityDelta, 14);
  assert.equal(restored.interactionCount, 3);
  assert.equal(dbB.hydrateFullIdentity(12_345).displayName, idFirst.displayName);
});

test('Phase 37: CSR spatial indexing and 4-tier streaming load/unload cleanly around player movement', () => {
  const db = new WorldPopulation600kDatabase(WORLD_POPULATION_CAPACITY);

  // Stream around Vice Bay City
  const firstWindow = db.updateStreamingWindow(-140, 80, 12, 24, 48);
  assert.ok(firstWindow.queryDurationMs < 25, `Spatial query too slow: ${firstWindow.queryDurationMs}ms`);
  assert.ok(
    firstWindow.loadedNear.length + firstWindow.loadedMedium.length + firstWindow.loadedFar.length > 0,
    'Expected active streamed NPCs inside Vice Bay City'
  );
  assert.ok(firstWindow.loadedNear.length <= 12);
  assert.ok(firstWindow.loadedMedium.length <= 24);
  assert.ok(firstWindow.loadedFar.length <= 48);

  // Teleport player across island to Frostpeak Mountains -> prior Vice Bay NPCs must cleanly unload
  const secondWindow = db.updateStreamingWindow(-11400, -8900, 12, 24, 48);
  assert.ok(secondWindow.unloadedCount > 0, 'Expected previous area NPCs to unload cleanly');
  const activeCounts = db.getActiveStreamedCounts();
  assert.equal(
    activeCounts.near + activeCounts.medium + activeCounts.far + activeCounts.outside,
    WORLD_POPULATION_CAPACITY
  );
});
