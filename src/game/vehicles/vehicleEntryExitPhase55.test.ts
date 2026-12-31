import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VehicleEntryExitController,
  VehicleInteractablePose,
  VehicleSeatOccupancyManager,
  computeVehicleDoorAnchors,
  findNearestEnterableVehicle,
  resolveNpcVehicleSeatPose,
  resolveSafeVehicleExitPosition,
} from './vehicleInteractionSystem';
import { VICE_BAY_BUILDINGS } from '../world/cities/worldData';

const SAMPLE_CAR: VehicleInteractablePose = {
  vehicleId: 'valkyrie_gt',
  specId: 'valkyrie_gt',
  name: 'Valkyrie GT',
  x: 0,
  y: 0,
  z: 14,
  heading: Math.PI,
  physicsDomain: 'road_4wheel',
  seatCount: 2,
  speed: 0,
};

test('Phase 55: Non-teleporting vehicle entry sequence moves smoothly from foot -> door -> open -> seat -> driving handover', () => {
  const ctrl = new VehicleEntryExitController();
  const actor = { x: -3.2, y: 0, z: 14, vy: 0, heading: 0, grounded: true };

  const nearest = findNearestEnterableVehicle(actor.x, actor.z, [SAMPLE_CAR], ctrl.occupancy, 5.5);
  assert.ok(nearest);
  assert.equal(nearest.seatRole, 'driver');

  const started = ctrl.beginEntry({
    actor,
    vehicle: nearest.vehicle,
    seatRole: nearest.seatRole,
  });
  assert.equal(started, true);
  assert.equal(ctrl.phase, 'approaching_door');

  // Immediate step after 1 frame should NOT teleport player into driver seat
  const step1 = ctrl.step({ dt: 1 / 60, actor, car: SAMPLE_CAR });
  assert.equal(step1.isTransitioning, true);
  assert.equal(step1.inVehicle, false);
  assert.equal(step1.allowOnFootControls, false);
  assert.equal(step1.allowDrivingControls, false);
  const anchor = computeVehicleDoorAnchors(SAMPLE_CAR).driver;
  assert.ok(Math.hypot(actor.x - anchor.seatX, actor.z - anchor.seatZ) > 0.5);

  // Advance simulation ~1.5s to complete approach -> door open -> seat entry
  const observedPhases = new Set<string>();
  let peakDoorOpen = 0;
  let completedEntry = false;
  for (let i = 0; i < 100; i++) {
    const r = ctrl.step({ dt: 1 / 60, actor, car: SAMPLE_CAR });
    observedPhases.add(r.phase);
    peakDoorOpen = Math.max(peakDoorOpen, r.doorOpenRatio);
    if (r.justCompletedEntry) completedEntry = true;
  }

  assert.ok(observedPhases.has('approaching_door'));
  assert.ok(observedPhases.has('opening_door'));
  assert.ok(observedPhases.has('entering_seat'));
  assert.equal(completedEntry, true);
  assert.ok(peakDoorOpen > 0.85, 'Expected door hinge to swing open during entry');
  assert.equal(ctrl.phase, 'seated_in_vehicle');
  assert.equal(ctrl.occupancy.isSeatFree(SAMPLE_CAR.vehicleId, 'driver'), false);

  const seatedStep = ctrl.step({ dt: 1 / 60, actor, car: SAMPLE_CAR });
  assert.equal(seatedStep.inVehicle, true);
  assert.equal(seatedStep.allowDrivingControls, true);
  assert.equal(seatedStep.allowOnFootControls, false);
  assert.ok(Math.hypot(actor.x - anchor.seatX, actor.z - anchor.seatZ) < 0.01);
});

test('Phase 55: Safe exit validation avoids walls/buildings/obstacles and switches back cleanly to on-foot', () => {
  // Car parked with left side very close to a wall
  const blockedCar: VehicleInteractablePose = {
    vehicleId: 'car_wall_hugger',
    x: -10.5,
    y: 0,
    z: 14,
    heading: Math.PI, // +localX points to -X world! Wait: heading PI => cos=-1, so local +X points toward -X world
    speed: 0,
  };
  const fakeWall = [
    {
      id: 'test_wall',
      name: 'Test Wall',
      minX: -14.0,
      maxX: -11.3,
      minZ: 8,
      maxZ: 20,
      height: 10,
      color: '#94a3b8',
      windowColor: '#38bdf8',
      enterable: false,
    },
  ];

  const safeExit = resolveSafeVehicleExitPosition({
    car: blockedCar,
    seatRole: 'driver',
    buildings: fakeWall,
    dynamicObstacles: [],
  });
  assert.equal(safeExit.blockedPrimarySide, true);
  assert.equal(safeExit.side, 'right');
  assert.ok(safeExit.x > fakeWall[0].maxX, 'Exit must choose opposite clear door away from wall');

  // Verify controller full exit sequence
  const ctrl = new VehicleEntryExitController();
  const actor = { x: 0, y: 0, z: 14, vy: 0, heading: 0, grounded: true };
  ctrl.forceSnapSeated(SAMPLE_CAR.vehicleId, 'driver');
  const exitStarted = ctrl.beginExit({
    car: SAMPLE_CAR,
    buildings: VICE_BAY_BUILDINGS,
    dynamicObstacles: [],
  });
  assert.equal(exitStarted, true);

  let exited = false;
  for (let i = 0; i < 60; i++) {
    const r = ctrl.step({ dt: 1 / 60, actor, car: SAMPLE_CAR });
    if (r.justCompletedExit) exited = true;
  }
  assert.equal(exited, true);
  assert.equal(ctrl.phase, 'on_foot');
  assert.equal(ctrl.occupancy.isSeatFree(SAMPLE_CAR.vehicleId, 'driver'), true);

  const onFootStep = ctrl.step({ dt: 1 / 60, actor, car: SAMPLE_CAR });
  assert.equal(onFootStep.allowOnFootControls, true);
  assert.equal(onFootStep.allowDrivingControls, false);
});

test('Phase 55: Seat occupancy prevents double seating and supports NPC passenger/driver compatibility', () => {
  const mgr = new VehicleSeatOccupancyManager();
  assert.equal(mgr.claimSeat('car_1', 'npc_arjun', 'driver'), true);
  assert.equal(mgr.claimSeat('car_1', 'player', 'driver'), false);

  // Nearest search falls back to free passenger seat when NPC already drives car_1
  const match = findNearestEnterableVehicle(
    0.5,
    14,
    [{ ...SAMPLE_CAR, vehicleId: 'car_1' }],
    mgr,
    5.5,
    'player',
    'driver'
  );
  assert.ok(match);
  assert.equal(match.seatRole, 'passenger');
  assert.equal(match.doorAnchor.side, 'right');

  const npcPose = resolveNpcVehicleSeatPose(SAMPLE_CAR, 'passenger');
  assert.ok(Math.hypot(npcPose.x - SAMPLE_CAR.x, npcPose.z - SAMPLE_CAR.z) > 0.3);
});
