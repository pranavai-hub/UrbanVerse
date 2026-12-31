import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIFIED_VEHICLE_REGISTRY,
  auditPhase61VehicleRegistry,
  createInstancedVehicleBatch,
  getUnifiedVehicleRecord,
  getVehicleSpawnsForFacility,
  getVehiclesByCategoryGroup,
  selectVehicleLodTier,
  sharedVehicleAssetCache,
} from './vehicleAssetRegistry';
import { VEHICLE_CATALOG, TOTAL_VEHICLE_COUNT } from './vehicleCatalog';
import { createCivilianTrafficCar, createSportsCarRig } from './vehicleModel';
import { getSeatedPostureForArchetype } from './vehicleInteriors';
import {
  PAINT_FINISH_OPTIONS,
  computeVisualDamageDescriptors,
  createPristineExtendedCondition,
} from './vehicleConditionAndCustomisation';
import {
  createInitialDynamicsState,
  getUnifiedPhysicsProfile,
  getWaterlineY,
  stepUnifiedVehicleDynamics,
} from './vehiclePhysicsUnified';
import {
  adjustVehicleCargo,
  alightPassenger,
  boardPassenger,
  computeVehicleAudioFrame,
  createDefaultLightingControlState,
  updateVehicleAnimationsAndLights,
} from './vehicleAnimationAndAudio';

test('Phase 61: Unified vehicle registry preserves 212 catalog IDs, adds supplemental subtypes, and has zero duplicate IDs', () => {
  assert.equal(TOTAL_VEHICLE_COUNT, 212);
  const audit = auditPhase61VehicleRegistry();
  assert.equal(audit.baseCatalogCount, 212);
  assert.ok(audit.supplementCount >= 30, 'Expected supplemental vehicles for bicycles, ships, gliders, transit, industrial');
  assert.equal(audit.hasDuplicateIds, false);
  assert.equal(audit.uniqueIdsCount, audit.totalVehicles);
  assert.equal(audit.allHavePositiveDimensions, true);
  assert.equal(audit.allHaveFictionalBranding, true);
  assert.equal(audit.allHaveGltfSchema, true);
  assert.equal(audit.allHaveAnimationPivots, true);

  // Every original catalog ID must remain resolvable in the unified registry
  for (const cat of VEHICLE_CATALOG) {
    const rec = getUnifiedVehicleRecord(cat.id);
    assert.equal(rec.catalogId, cat.id);
  }

  // Category groups must all be populated
  for (const group of [
    'road_car',
    'two_wheeler',
    'transit_commercial',
    'emergency',
    'industrial_offroad',
    'marine',
    'aviation',
    'rail',
    'recreational',
  ] as const) {
    assert.ok(
      getVehiclesByCategoryGroup(group).length > 0,
      `Expected vehicles in group ${group}`
    );
  }

  // Facility spawning and LOD tier mapping
  assert.ok(getVehicleSpawnsForFacility('airport').length >= 5);
  assert.ok(getVehicleSpawnsForFacility('harbor').length >= 5);
  assert.ok(getVehicleSpawnsForFacility('emergency_station').length >= 3);
  assert.equal(selectVehicleLodTier(20), 'LOD0_FULL');
  assert.equal(selectVehicleLodTier(90), 'LOD1_MID');
  assert.equal(selectVehicleLodTier(280), 'LOD2_LOW');
  assert.equal(selectVehicleLodTier(600), 'CULLED');

  // Instanced batch helper creates valid InstancedMesh using shared cache
  const batch = createInstancedVehicleBatch(8, UNIFIED_VEHICLE_REGISTRY[0].dimensions, '#38bdf8');
  assert.equal(batch.count, 8);
  assert.ok(sharedVehicleAssetCache.getStats().cachedGeometries >= 1);
});

test('Phases 62-67: Multi-category 3D rig builds detailed wheels, switches all archetypes, toggles LOD2 proxy, and disposes cleanly', () => {
  const rig = createSportsCarRig('#e11d48', '#38bdf8', true);
  assert.equal(rig.wheels.length, 4);
  // Each wheel assembly has spinning tire/rim/disc child[0] and stationary caliper child[1]
  for (const w of rig.wheels) {
    assert.ok(w.children.length >= 2);
    assert.equal(w.children[0].name, 'wheel_spin');
  }

  // Road car
  rig.applyArchetype('road_car', 'supercar', '#dc2626', '#f8fafc');
  assert.equal(rig.attachments.rearWingGroup.visible, true);

  // Two-wheeler bicycle (only 2 centered wheels visible)
  rig.applyArchetype('two_wheeler', 'bicycle_road', '#ef4444', '#f8fafc');
  assert.equal(rig.attachments.twoWheelerGroup.visible, true);
  assert.equal(rig.wheels[0].visible, true);
  assert.equal(rig.wheels[1].visible, false);
  assert.equal(rig.wheels[2].visible, true);
  assert.equal(rig.wheels[3].visible, false);

  // Double-decker bus
  rig.applyArchetype('transit_commercial', 'double_decker_bus', '#dc2626', '#f8fafc');
  assert.equal(rig.attachments.busBodyGroup.visible, true);

  // Emergency vehicle
  rig.applyArchetype('emergency', 'ambulance', '#f8fafc', '#dc2626');
  assert.equal(rig.attachments.emergencyLightbarGroup.visible, true);

  // Industrial mixer truck
  rig.applyArchetype('industrial_offroad', 'mixer_truck', '#f59e0b', '#1e293b');
  assert.equal(rig.attachments.industrialGroup.visible, true);
  assert.equal(rig.attachments.industrialMixerDrum.visible, true);

  // Marine submersible
  rig.applyArchetype('marine', 'submersible', '#eab308', '#0f172a');
  assert.equal(rig.attachments.submersibleGroup.visible, true);
  assert.equal(rig.wheels[0].visible, false);

  // Aviation helicopter
  rig.applyArchetype('aviation', 'helicopter_rescue', '#dc2626', '#f8fafc');
  assert.equal(rig.attachments.aircraftGroup.visible, true);
  assert.equal(rig.attachments.aircraftMainRotor.visible, true);
  assert.equal(rig.attachments.aircraftPropeller.visible, false);

  // LOD2 proxy switch & culling
  rig.setLodTier('LOD2_LOW');
  assert.equal(rig.attachments.lod2ProxyMesh.visible, true);
  assert.equal(rig.interiorGroup.visible, false);
  rig.setLodTier('CULLED');
  assert.equal(rig.root.visible, false);
  rig.setLodTier('LOD0_FULL');
  assert.equal(rig.root.visible, true);

  rig.dispose();
});

test('Phase 68: Interior seating postures, steering/gear/pedal response, and dashboard telemetry', () => {
  const carPosture = getSeatedPostureForArchetype('supercar');
  const bikePosture = getSeatedPostureForArchetype('bicycle_road');
  const motoPosture = getSeatedPostureForArchetype('sport_motorcycle');
  const heliPosture = getSeatedPostureForArchetype('helicopter');
  assert.equal(carPosture.isCockpitEnclosed, true);
  assert.equal(bikePosture.isStraddleSeat, true);
  assert.equal(motoPosture.isStraddleSeat, true);
  assert.equal(heliPosture.isCockpitEnclosed, true);

  const rig = createSportsCarRig('#2563eb', '#38bdf8', true);
  rig.setSteeringAngle(0.4);
  assert.ok(rig.steeringWheelPivot.rotation.z < 0);

  rig.updateDashboard(
    {
      speedKmh: 120,
      rpmRatio: 0.78,
      gear: 4,
      fuelPercent: 64,
      isElectric: false,
      headlightsOn: true,
      highBeamsOn: true,
      leftIndicatorOn: true,
      rightIndicatorOn: false,
      hazardOn: false,
      handbrakeOn: false,
      wipersOn: false,
      warningEngine: false,
      altitudeMeters: 0,
      depthMeters: 0,
      headingDeg: 90,
      attachmentPercent: 0,
      sirenActive: false,
    },
    true
  );
  assert.ok(rig.interiorRig.cabinLightMat.emissiveIntensity > 0.1);
  assert.ok(rig.interiorRig.gearLeverPivot.rotation.x > 0);
  rig.dispose();
});

test('Phase 69: Unified physics enforces load mass, surface traction, ABS/EV regen, trailer articulation, two-wheeler lean, marine/sub, and aviation lift', () => {
  const evCar = getUnifiedVehicleRecord('sup_taxi_shared');
  const evProf = getUnifiedPhysicsProfile(evCar);
  assert.equal(evProf.hasRegenBraking, true);
  assert.equal(evProf.hasAbs, true);

  // Heavy EV braking activates regen & recovers energy slightly
  let evState = { ...createInitialDynamicsState(), speedMps: 22, energyPercent: 80 };
  evState = stepUnifiedVehicleDynamics({
    profile: evProf,
    state: evState,
    throttle: 0,
    steer: 0,
    brake: true,
    altitudeInput: 0,
    surface: 'wet_road',
    dt: 0.05,
  });
  assert.equal(evState.regenActive, true);
  assert.equal(evState.absActive, true);
  assert.ok(evState.energyPercent > 80);

  // Trailer truck articulation bounds & load mass slowdown
  const semiRec = getUnifiedVehicleRecord('sup_truck_container');
  const semiProf = getUnifiedPhysicsProfile(semiRec);
  assert.equal(semiProf.trailerCapable, true);
  const emptyTruck = stepUnifiedVehicleDynamics({
    profile: semiProf,
    state: { ...createInitialDynamicsState(), loadedCargoKg: 0 },
    throttle: 1,
    steer: 0.8,
    brake: false,
    altitudeInput: 0,
    surface: 'asphalt',
    dt: 0.05,
  });
  const loadedTruck = stepUnifiedVehicleDynamics({
    profile: semiProf,
    state: { ...createInitialDynamicsState(), loadedCargoKg: 18000 },
    throttle: 1,
    steer: 0.8,
    brake: false,
    altitudeInput: 0,
    surface: 'asphalt',
    dt: 0.05,
  });
  assert.ok(loadedTruck.speedMps < emptyTruck.speedMps, 'Loaded cargo truck must accelerate slower');
  assert.ok(Math.abs(emptyTruck.trailerHitchAngleRad) > 0);

  // Bicycle pedal phase advances while moving under throttle
  const bikeProf = getUnifiedPhysicsProfile(getUnifiedVehicleRecord('sup_bike_road_aero'));
  assert.equal(bikeProf.isBicycle, true);
  const bikeState = stepUnifiedVehicleDynamics({
    profile: bikeProf,
    state: createInitialDynamicsState(),
    throttle: 1,
    steer: 0.5,
    brake: false,
    altitudeInput: 0,
    surface: 'asphalt',
    dt: 0.05,
  });
  assert.ok(bikeState.pedalPhaseRad > 0);

  // Fixed-wing needs forward speed for lift; helicopter hovers vertically from 0 speed
  const jetProf = getUnifiedPhysicsProfile(getUnifiedVehicleRecord('sup_air_widebody'));
  const heliProf = getUnifiedPhysicsProfile(getUnifiedVehicleRecord('sup_air_police_heli'));
  const jetZero = stepUnifiedVehicleDynamics({
    profile: jetProf,
    state: createInitialDynamicsState(),
    throttle: 0,
    steer: 0,
    brake: false,
    altitudeInput: 1,
    surface: 'asphalt',
    dt: 0.05,
  });
  const heliHover = stepUnifiedVehicleDynamics({
    profile: heliProf,
    state: createInitialDynamicsState(),
    throttle: 0,
    steer: 0,
    brake: false,
    altitudeInput: 1,
    surface: 'asphalt',
    dt: 0.05,
  });
  assert.equal(jetZero.altitudeM, 0);
  assert.ok(heliHover.altitudeM > 0.3);

  // Submersible depth changes below waterline
  const subRec = UNIFIED_VEHICLE_REGISTRY.find((v) => v.archetype === 'submersible')!;
  const subProf = getUnifiedPhysicsProfile(subRec);
  const subState = stepUnifiedVehicleDynamics({
    profile: subProf,
    state: createInitialDynamicsState(),
    throttle: 0.4,
    steer: 0,
    brake: false,
    altitudeInput: -1,
    surface: 'water',
    dt: 0.05,
  });
  assert.ok(subState.submergeDepthM > 0);
  assert.ok(getWaterlineY(subState.submergeDepthM) < getWaterlineY(0));
});

test('Phase 70: Event-driven animations, lights, wipers, spatial audio attenuation/Doppler, and passenger/cargo boarding', () => {
  const rig = createSportsCarRig('#ef4444', '#38bdf8', true);
  rig.applyArchetype('industrial_offroad', 'mixer_truck', '#f59e0b', '#0f172a');
  const lights = {
    ...createDefaultLightingControlState(),
    highBeamsOn: true,
    hazardOn: true,
    isBraking: true,
    isReversing: true,
    wipersOn: false,
    sirenOn: true,
  };

  const anim = updateVehicleAnimationsAndLights({
    rig,
    elapsedSec: 0.05,
    dt: 1 / 60,
    speedMps: 10,
    steerRad: 0.3,
    wheelRotationRad: 2.1,
    attachmentRatio: 0.65,
    lights,
    nightFactor: 0.8,
    isRaining: true,
    archetype: 'mixer_truck',
    categoryGroup: 'industrial_offroad',
    altitudeMeters: 0,
  });
  assert.equal(anim.wipersActive, true, 'Rain must auto-activate windshield wipers');
  assert.ok(Math.abs(rig.wheels[0].children[0].rotation.x - 2.1) < 0.001);
  assert.equal(rig.wheels[0].children[1].rotation.x, 0, 'Brake caliper must remain stationary');
  assert.ok(rig.attachments.industrialBoomPivot.rotation.x < -0.4);
  assert.ok(rig.attachments.industrialMixerDrum.rotation.z > 0);
  assert.ok(rig.attachments.reverseLightMat.emissiveIntensity > 1.0);
  rig.dispose();

  // Spatial audio attenuation, Doppler shift & cabin muffling
  const nearExt = computeVehicleAudioFrame({
    propulsion: 'petrol',
    categoryGroup: 'road_car',
    speedKmh: 90,
    throttle: 0.8,
    distanceM: 0,
    isInsideCabin: false,
    isSirenActive: false,
    isHornActive: false,
    relativeApproachSpeedMps: 25,
  });
  const nearCabin = computeVehicleAudioFrame({
    propulsion: 'petrol',
    categoryGroup: 'road_car',
    speedKmh: 90,
    throttle: 0.8,
    distanceM: 0,
    isInsideCabin: true,
    isSirenActive: false,
    isHornActive: false,
  });
  const farAway = computeVehicleAudioFrame({
    propulsion: 'petrol',
    categoryGroup: 'road_car',
    speedKmh: 90,
    throttle: 0.8,
    distanceM: 120,
    isInsideCabin: false,
    isSirenActive: false,
    isHornActive: false,
  });
  assert.ok(nearExt.dopplerFactor > 1.0);
  assert.ok(nearCabin.filterCutoffHz < nearExt.filterCutoffHz);
  assert.equal(farAway.mutedByDistance, true);
  assert.equal(farAway.volume, 0);

  // Passenger boarding capacity & cargo clamping
  let busState = {
    vehicleId: 'bus_1',
    seatCapacity: 2,
    passengerIds: [] as string[],
    cargoWeightKg: 0,
    cargoCapacityKg: 500,
    doorsOpen: true,
  };
  const b1 = boardPassenger(busState, 'npc_1');
  assert.equal(b1.boarded, true);
  const b2 = boardPassenger(b1.state, 'npc_2');
  assert.equal(b2.boarded, true);
  const b3 = boardPassenger(b2.state, 'npc_3');
  assert.equal(b3.boarded, false, 'Bus cannot exceed seat capacity');
  busState = alightPassenger(b2.state, 'npc_1');
  assert.equal(busState.passengerIds.length, 1);
  busState = adjustVehicleCargo(busState, 900);
  assert.equal(busState.cargoWeightKg, 500, 'Cargo must clamp to capacity');
});

test('Vehicle PBR calibration: car paint 0.36, chrome 0.16, leather 0.56, tires 0.88', () => {
  const gloss = PAINT_FINISH_OPTIONS.find((f) => f.id === 'gloss');
  assert.equal(gloss?.roughness, 0.36);

  const rig = createSportsCarRig('#e11d48', '#38bdf8', true);
  assert.equal(rig.bodyPaintMat.roughness, 0.36);
  assert.equal(rig.rimMat.roughness, 0.16);
  assert.equal(rig.exhaustMat.roughness, 0.16);
  assert.equal(rig.interiorRig.seatMat.roughness, 0.56);
  assert.equal(rig.tireMat.roughness, 0.88);

  rig.applyDamageVisuals({
    bodyCondition: 100,
    paintCondition: 100,
    engineCondition: 100,
    tireCondition: 100,
  });
  assert.equal(rig.bodyPaintMat.roughness, 0.36);

  const pristine = createPristineExtendedCondition(true, 0);
  rig.applyExtendedDamageVisuals(computeVisualDamageDescriptors(pristine), 'gloss');
  assert.equal(rig.bodyPaintMat.roughness, 0.36);
  assert.equal(rig.tireMat.roughness, 0.88);
  rig.dispose();

  const sedan = createCivilianTrafficCar(0x3b82f6, 'sedan');
  const mats: Array<{ roughness?: number; metalness?: number }> = [];
  sedan.traverse((c) => {
    if ('material' in c && c.material) {
      mats.push(c.material as { roughness?: number; metalness?: number });
    }
  });
  assert.ok(mats.some((m) => m.roughness === 0.36), 'Traffic car body paint roughness must be 0.36');
  assert.ok(mats.some((m) => m.roughness === 0.16), 'Traffic car chrome rim roughness must be 0.16');
  assert.ok(mats.some((m) => m.roughness === 0.88), 'Traffic car tire roughness must be 0.88');
});
