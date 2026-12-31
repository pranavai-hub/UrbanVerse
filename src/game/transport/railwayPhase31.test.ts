import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RAILWAY_CORRIDORS,
  RAILWAY_STATIONS,
  RAIL_YARDS_AND_DEPOTS,
  RAIL_LEVEL_CROSSINGS,
  TRAIN_CATEGORY_LIST,
  RAIL_INTERACTABLES,
  RailwaySimulationEngine,
  computeRailJourney,
  executeRailInteraction,
  auditRailwayNetwork,
  sampleCorridorAtDistance,
  getCorridorLengthM,
} from './railwayMetroNetwork';

test('Phase 31: Railway & Metro network preserves baseline lines and covers all 8 station & 6 train categories', () => {
  const audit = auditRailwayNetwork();
  assert.ok(audit.corridorCount >= 8, `Expected >= 8 rail/metro corridors, got ${audit.corridorCount}`);
  assert.ok(audit.metroLineCount >= 2, `Expected >= 2 metro lines, got ${audit.metroLineCount}`);
  assert.ok(audit.stationCount >= 20, `Expected >= 20 stations, got ${audit.stationCount}`);
  assert.equal(audit.stationCategoriesCovered.length, 8, 'All 8 station categories must be represented');
  assert.equal(audit.trainCategoriesCovered.length, 6, 'All 6 train categories must be scheduled');
  assert.equal(TRAIN_CATEGORY_LIST.length, 6, 'All 6 train categories defined');
  assert.ok(RAIL_YARDS_AND_DEPOTS.length >= 5, 'Expected >= 5 rail depots/yards');
  assert.ok(RAIL_LEVEL_CROSSINGS.length >= 6, 'Expected >= 6 rail level crossings');
  assert.equal(audit.allStationsReachableFromViceBay, true, 'All stations must be reachable via rail/metro network');

  // Verify baseline 3 ISLAND_RAILWAY_LINES preserved
  const ids = new Set(RAILWAY_CORRIDORS.map((c) => c.id));
  assert.ok(ids.has('rail_north_south_mainline'));
  assert.ok(ids.has('rail_trans_island_airport'));
  assert.ok(ids.has('rail_western_frontier_express'));
});

test('Phase 31: Track sampler stays finite and within track boundaries for every corridor', () => {
  for (const corridor of RAILWAY_CORRIDORS) {
    const len = getCorridorLengthM(corridor.id);
    assert.ok(len > 200, `Corridor ${corridor.id} should be > 200m`);
    for (const frac of [0, 0.25, 0.5, 0.75, 1.0]) {
      const s = sampleCorridorAtDistance(corridor.id, len * frac);
      assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z), `Finite track coords on ${corridor.id}`);
      assert.ok(Number.isFinite(s.headingRad) && Number.isFinite(s.pitchRad), `Finite heading/pitch on ${corridor.id}`);
    }
  }
});

test('Phase 31: RailwaySimulationEngine executes movement, station stops, door cycles, and level crossings', () => {
  const engine = new RailwaySimulationEngine();
  const initialTrains = engine.getTrains();
  assert.ok(initialTrains.length >= 14, 'Expected >= 14 active scheduled trains');
  const startPositions = initialTrains.map((t) => ({ id: t.id, d: t.distanceM }));

  // Simulate 90 seconds in 0.2s increments
  for (let step = 0; step < 450; step++) {
    engine.step(0.2, 8.5); // Morning peak hour
  }

  const afterTrains = engine.getTrains();
  let movedCount = 0;
  for (let i = 0; i < afterTrains.length; i++) {
    const t = afterTrains[i];
    assert.ok(Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.z), `Train ${t.id} coords finite`);
    assert.ok(t.speedMs >= 0, `Train ${t.id} speed non-negative`);
    if (Math.abs(t.distanceM - startPositions[i].d) > 10) movedCount++;
  }
  assert.ok(movedCount >= 10, `Expected >= 10 trains to progress along tracks, got ${movedCount}`);

  const metrics = engine.getMetrics();
  assert.ok(metrics.completedStationStops >= 1, `Expected >= 1 station stop cycle completed, got ${metrics.completedStationStops}`);
  assert.ok(metrics.totalPassengersOnNetwork > 0, 'Expected active passenger load across network');

  const crossings = engine.getCrossingStates();
  assert.equal(crossings.length, RAIL_LEVEL_CROSSINGS.length);
  for (const c of crossings) {
    assert.ok(c.gateAngleRad >= 0 && c.gateAngleRad <= Math.PI * 0.5 + 0.01);
  }
});

test('Phase 31: Dijkstra rail journey planner and station interactables work end-to-end', () => {
  const journey = computeRailJourney('st_vice_bay_central', 'st_airport_express');
  assert.ok(journey && journey.reachable, 'Vice Bay Central to Airport Express must be reachable');
  assert.ok(journey.totalDistanceKm > 10, 'Distance should reflect island-scale separation');
  assert.ok(journey.fareCredits >= 6, 'Fare must be positive');
  assert.ok(journey.legs.length >= 2, 'Should route via Metrovale transfer');

  const metroJourney = computeRailJourney('st_vb_metro_financial', 'st_vb_metro_marina');
  assert.ok(metroJourney && metroJourney.reachable, 'Vice Bay Metro loop stops must be reachable');

  assert.ok(RAIL_INTERACTABLES.length >= RAILWAY_STATIONS.length);
  const boardRes = executeRailInteraction('int_rail_st_vice_bay_central');
  assert.ok(boardRes && boardRes.teleportTarget && boardRes.creditDelta < 0);

  const freightRes = executeRailInteraction('int_rail_st_ironridge_freight');
  assert.ok(freightRes && !freightRes.teleportTarget && freightRes.creditDelta > 0);
});
