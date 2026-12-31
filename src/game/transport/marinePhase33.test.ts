import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ISLAND_MARINE_FACILITIES,
  MARINE_VEHICLE_CATEGORY_LIST,
  MARINE_ROUTES,
  MARINE_INTERACTABLES,
  MarinePhysicsAndTrafficEngine,
  computeMarineRoute,
  executeMarineInteraction,
  auditMarineNetwork,
} from './marineNetwork';
import { getCoastlineSignedDistance, sampleWaterBodyAt } from '../world/islandGeography';

test('Phase 33: Marine network covers all 10 facility categories, all 12 vessel categories, and water-only routes', () => {
  const audit = auditMarineNetwork();
  assert.ok(audit.facilityCount >= 12, `Expected >= 12 marine facilities, got ${audit.facilityCount}`);
  assert.equal(audit.facilityCategoriesCovered.length, 10, 'All 10 marine facility categories must be represented');
  assert.equal(audit.vehicleCategoriesCovered.length, 12, 'All 12 marine vehicle categories must be scheduled');
  assert.equal(MARINE_VEHICLE_CATEGORY_LIST.length, 12, 'All 12 marine vehicle categories defined');
  assert.ok(audit.routeCount >= 14, `Expected >= 14 marine routes, got ${audit.routeCount}`);
  assert.equal(audit.allOceanWaypointsStrictlyInWater, true, 'All ocean shipping/ferry waypoints must be strictly in navigable ocean water');
  assert.equal(audit.allLakeWaypointsStrictlyInWater, true, 'All lake vessel waypoints must remain inside freshwater lakes');
  assert.ok(ISLAND_MARINE_FACILITIES.some((f) => f.id === 'mar_port_royale_container'));
});

test('Phase 33: MarinePhysicsAndTrafficEngine keeps all vessels in navigable water with buoyancy/pitch/roll', () => {
  const engine = new MarinePhysicsAndTrafficEngine();
  const initial = engine.getVessels();
  assert.equal(initial.length, MARINE_ROUTES.length);

  // Simulate 120 seconds of water-based navigation & wave physics
  for (let i = 0; i < 600; i++) {
    engine.step(0.2, 9.0);
  }

  let movedVessels = 0;
  for (const v of engine.getVessels()) {
    assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), `Vessel ${v.id} coords finite`);
    assert.ok(Number.isFinite(v.pitchRad) && Number.isFinite(v.rollRad), `Vessel ${v.id} attitude finite`);
    if (v.waterDomain === 'ocean') {
      const sdf = getCoastlineSignedDistance(v.x, v.z);
      assert.ok(sdf < 0, `Ocean vessel ${v.id} must stay strictly in ocean water (got sdf=${sdf.toFixed(1)})`);
    } else {
      assert.equal(sampleWaterBodyAt(v.x, v.z).inWater, true, `Freshwater vessel ${v.id} must stay inside lake`);
    }
    if (v.totalDistanceM > 40) movedVessels++;
  }
  assert.equal(movedVessels, initial.length, 'Every vessel must advance along its water route');
});

test('Phase 33: Water-only marine route planner and ferry/cargo/lake interactables work end-to-end', () => {
  const plan = computeMarineRoute('mar_port_royale_ferry', 'mar_oceanview_ferry_marina');
  assert.ok(plan && plan.reachable, 'Ocean port-to-port ferry route must be reachable');
  assert.equal(plan.allWaypointsInWater, true, 'Computed marine route must never cut across land');
  assert.ok(plan.distanceNauticalMiles > 5, 'Should compute nautical miles around southern coast');
  assert.ok(plan.fareCredits >= 12);

  // Ocean to freshwater lake must correctly report unreachable by water
  const blocked = computeMarineRoute('mar_port_royale_ferry', 'mar_zenith_lake_dock');
  assert.ok(blocked && !blocked.reachable, 'Ocean port cannot sail directly into highland Zenith Lake');

  assert.ok(MARINE_INTERACTABLES.length >= 11);
  const ferryRes = executeMarineInteraction('int_mar_ferry_mar_port_royale_ferry');
  assert.ok(ferryRes && ferryRes.teleportTarget && ferryRes.creditDelta < 0);

  const cargoRes = executeMarineInteraction('int_mar_cargo_mar_port_royale_container');
  assert.ok(cargoRes && !cargoRes.teleportTarget && cargoRes.creditDelta > 0);

  const lakeRes = executeMarineInteraction('int_mar_lake_mar_zenith_lake_dock');
  assert.ok(lakeRes && lakeRes.creditDelta < 0);
});
