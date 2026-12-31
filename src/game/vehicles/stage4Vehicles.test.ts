import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  STAGE4_AMBER_DURATION_SEC,
  STAGE4_CAR_PAINT_COLORS,
  STAGE4_SIGNAL_CYCLE_SEC,
  WheelRigEntry,
  computeStage4SignalPhase,
  createRoundedStage4CarMesh,
  createStage4AutoRickshawMesh,
  createStage4BicycleWithRider,
  createStage4BusMesh,
  createStage4DeliveryVanMesh,
  createStage4ScooterWithRider,
  createStage4TruckMesh,
  updateVehicleWheelsAndSteer,
} from './stage4Vehicles';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Stage 4 traffic signals run an exact 10-second cycle with 2-second amber phases', () => {
  assert.equal(STAGE4_SIGNAL_CYCLE_SEC, 10);
  assert.equal(STAGE4_AMBER_DURATION_SEC, 2);

  assert.deepEqual(computeStage4SignalPhase(0.5), { ns: 'green', ew: 'red', wrappedTimer: 0.5 });
  assert.deepEqual(computeStage4SignalPhase(3.5), { ns: 'amber', ew: 'red', wrappedTimer: 3.5 });
  assert.deepEqual(computeStage4SignalPhase(4.9), { ns: 'amber', ew: 'red', wrappedTimer: 4.9 });
  assert.deepEqual(computeStage4SignalPhase(6.0), { ns: 'red', ew: 'green', wrappedTimer: 6.0 });
  assert.deepEqual(computeStage4SignalPhase(8.5), { ns: 'red', ew: 'amber', wrappedTimer: 8.5 });
  assert.deepEqual(computeStage4SignalPhase(10.5), { ns: 'green', ew: 'red', wrappedTimer: 0.5 });

  let nsAmberSamples = 0;
  let ewAmberSamples = 0;
  for (let i = 0; i < 100; i++) {
    const p = computeStage4SignalPhase(i * 0.1);
    if (p.ns === 'amber') nsAmberSamples++;
    if (p.ew === 'amber') ewAmberSamples++;
  }
  assert.equal(nsAmberSamples, 20, 'NS amber must last exactly 2.0 s');
  assert.equal(ewAmberSamples, 20, 'EW amber must last exactly 2.0 s');
});

test('Stage 4 rounded vehicle fleet covers all 7 metallic paint colors and wheel spin/steer', () => {
  const colorNames = Object.keys(STAGE4_CAR_PAINT_COLORS);
  assert.deepEqual(colorNames, ['red', 'blue', 'white', 'black', 'silver', 'yellow', 'green']);

  const fleet = [
    createRoundedStage4CarMesh(STAGE4_CAR_PAINT_COLORS.red, 'sedan'),
    createRoundedStage4CarMesh(STAGE4_CAR_PAINT_COLORS.blue, 'taxi'),
    createStage4BusMesh(),
    createStage4DeliveryVanMesh(),
    createStage4TruckMesh(),
    createStage4AutoRickshawMesh('VB 03 AU 219'),
    createStage4BicycleWithRider(STAGE4_CAR_PAINT_COLORS.red, 0xf59e0b),
    createStage4ScooterWithRider(STAGE4_CAR_PAINT_COLORS.blue, 0xe11d48),
  ];

  for (const v of fleet) {
    const wheels = v.userData.stage4Wheels as WheelRigEntry[] | undefined;
    assert.ok(wheels && wheels.length >= 2, 'vehicle must expose spoked wheel rig');
    assert.ok(wheels.some((w) => w.isFront), 'vehicle must expose front steering wheel');
    const prevSpin = wheels[0].spinPivot.rotation.x;
    updateVehicleWheelsAndSteer(v, 5.0, 0.25, 0.2);
    assert.ok(wheels[0].spinPivot.rotation.x > prevSpin, 'wheel must spin forward with speed');
    assert.equal(wheels.find((w) => w.isFront)!.steerPivot.rotation.y, 0.25);
    const rear = wheels.find((w) => !w.isFront);
    if (rear) assert.equal(rear.steerPivot.rotation.y, 0, 'rear wheels must not steer');
  }
});

test('LivingCityManager spawns auto-rickshaw, bicycle & scooter and brakes for pedestrians', () => {
  const scene = new THREE.Scene();
  const city = new LivingCityManager(scene);
  try {
    const fleet = city.getTrafficFleet();
    assert.ok(fleet.some((c) => c.vehicleClass === 'auto_rickshaw'));
    assert.ok(fleet.some((c) => c.vehicleClass === 'bicycle'));
    assert.ok(fleet.some((c) => c.vehicleClass === 'scooter'));

    // Place a pedestrian directly in front of the auto-rickshaw bumper and verify braking
    const auto = fleet.find((c) => c.id === 'veh_stage4_auto_1')!;
    const initialSpeed = auto.currentSpeed;
    const pedPos = [{ x: auto.laneX, z: auto.z + auto.dirZ * 4.4 }];
    for (let i = 0; i < 15; i++) {
      city.update(0.05, 50, 0, 12, pedPos);
    }
    assert.ok(
      auto.currentSpeed < initialSpeed * 0.5,
      `Expected braking for pedestrian: ${auto.currentSpeed} vs ${initialSpeed}`
    );
  } finally {
    city.dispose(scene);
  }
});
