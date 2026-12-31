import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HIGHWAY_INTERCHANGES,
  HIGHWAY_PLAZA_INTERACTABLES,
  HIGHWAY_SERVICE_PLAZAS,
  HIGHWAY_TOLL_PLAZAS,
  HighwayOperationsEngine,
  ISLAND_EXPRESSWAY_CORRIDORS,
  isSegmentClassifiedAsExpressway,
} from './highwayNetwork';
import { ISLAND_HIGHWAY_SEGMENTS, globalGPSManager } from './GPSManager';
import { findNearestViceBayInteractable } from '../world/viceBayInteractions';
import { sampleBiomeAndHeight } from '../world/islandGeography';

test('Phase 29 Highways: 10 named expressway corridors, interchanges, tolls & service plazas verified', () => {
  assert.equal(ISLAND_EXPRESSWAY_CORRIDORS.length, 10);
  assert.equal(HIGHWAY_INTERCHANGES.length, 10);
  assert.equal(HIGHWAY_TOLL_PLAZAS.length, 6);
  assert.equal(HIGHWAY_SERVICE_PLAZAS.length, 8);
  assert.equal(HIGHWAY_PLAZA_INTERACTABLES.length, 24);

  const highwaySegments = ISLAND_HIGHWAY_SEGMENTS.filter((s) => s.roadType === 'highway');
  assert.ok(highwaySegments.length >= 17, `Expected at least 17 expressway segments, got ${highwaySegments.length}`);
  for (const seg of highwaySegments) {
    assert.equal(
      isSegmentClassifiedAsExpressway(seg.id),
      true,
      `Expressway segment ${seg.id} must belong to a classified corridor`
    );
    assert.equal(seg.speedLimitKmh, 120);
  }

  for (const ic of HIGHWAY_INTERCHANGES) {
    assert.ok(ic.exitNumber.startsWith('EXIT '));
    assert.ok(ic.connectedNodeIds.length >= 4);
    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: ic.x, y: 0, z: ic.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route must reach interchange ${ic.name}`);
  }
});

test('Phase 29 Service Plazas & Toll Operations: fuel, rest lounge, safety inspection & ETC toll workflow', () => {
  const ops = new HighwayOperationsEngine();

  for (const plaza of HIGHWAY_SERVICE_PLAZAS) {
    const sample = sampleBiomeAndHeight(plaza.x, plaza.z);
    assert.equal(sample.isLand, true, `Service plaza ${plaza.name} must sit on dry island ground`);

    const fuelObj = HIGHWAY_PLAZA_INTERACTABLES.find((i) => i.id === `int_hwy_fuel_${plaza.id}`);
    assert.ok(fuelObj);
    const nearest = findNearestViceBayInteractable(fuelObj!.x, fuelObj!.y, fuelObj!.z);
    assert.equal(nearest?.id, fuelObj!.id);
  }

  const fuelOutcome = ops.executeInteraction(`int_hwy_fuel_${HIGHWAY_SERVICE_PLAZAS[0].id}`);
  assert.ok(fuelOutcome);
  assert.equal(fuelOutcome!.creditDelta, -25);

  const restOutcome = ops.executeInteraction(`int_hwy_rest_${HIGHWAY_SERVICE_PLAZAS[0].id}`);
  assert.ok(restOutcome);
  assert.equal(restOutcome!.healthRestore, true);

  const inspectOutcome = ops.executeInteraction(`int_hwy_inspect_${HIGHWAY_SERVICE_PLAZAS[1].id}`);
  assert.ok(inspectOutcome);
  assert.equal(inspectOutcome!.creditDelta, -15);

  const tollOutcome = ops.recordTollPass(HIGHWAY_TOLL_PLAZAS[0].id);
  assert.ok(tollOutcome);
  assert.equal(tollOutcome!.creditDelta, -HIGHWAY_TOLL_PLAZAS[0].tollFeeUsd);

  const telemetry = ops.getTelemetry();
  assert.equal(telemetry.refuelCount, 1);
  assert.equal(telemetry.restCount, 1);
  assert.equal(telemetry.inspectionCount, 1);
  assert.equal(telemetry.tollsPaidCount, 1);
  assert.equal(telemetry.visitedPlazasCount, 2);
});
