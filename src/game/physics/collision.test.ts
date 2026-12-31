import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  resolveBuildingCollision,
  resolveDynamicObstacleCollisions,
  groundHeightAt,
  distance2D,
} from './collision';
import {
  PhysicsManager,
  SurfacePhysicsManager,
  WaterPhysicsManager,
  CharacterPhysicsController,
  VehiclePhysicsManager,
} from './PhysicsEngine';
import {
  globalGPSManager,
  ISLAND_HIGHWAY_SEGMENTS,
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  isInvalidNavigationPoint,
} from '../navigation/GPSManager';
import {
  CameraManager,
  CharacterCameraController,
  VehicleCameraController,
  InteriorCameraController,
  CameraCollisionController,
  NPCDialogueCameraController,
} from '../camera/CameraManager';
import { TerrainChunkManager } from '../world/TerrainChunkManager';
import {
  VICE_BAY_BUILDINGS,
  getDistrictNameAt,
  FOUR_CITIES,
  GARAGE_VEHICLES,
} from '../world/cities/worldData';
import { INITIAL_MISSIONS } from '../missions/missionDefinitions';
import { globalWeatherManager } from '../weather/WeatherManager';
import { VICE_BAY_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import {
  findActiveMissionTriggerZone,
  inspectNearbyBuildingAccess,
} from '../missions/WorldMissionTriggers';
import {
  SHOP_CATALOG,
  computeInventoryBonuses,
  findNearbyShopZone,
} from '../shops/shopCatalog';
import {
  EMERGENCY_SERVICE_STATIONS,
  ISLAND_COURTHOUSES,
  POLICE_DEPARTMENTS,
  POLICE_OFFICER_NPCS,
  getActiveOfficerScheduleSlot,
  getOfficerContextDialogue,
  getOfficerSimulationTier,
  loadPhase8LawSnapshot,
  parsePhase8LawSnapshot,
} from '../law/LawEnforcementSystem';
import { PoliceManager } from '../npcs/PoliceManager';
import {
  BACKEND_ARCHITECTURE_OPTIONS,
  sanitizePublicIdentity,
} from '../multiplayer/MultiplayerProtocol';
import { createMultiplayerTransport } from '../multiplayer/MultiplayerTransport';
import {
  AuthoritativeSessionHost,
  MultiplayerClientCoordinator,
  filterPeersByInterestRadius,
} from '../multiplayer/MultiplayerEngine';
import {
  clampSensitivity,
  disposeObject3DTree,
  isValidGraphicsPreset,
  recommendGraphicsPresetFromFps,
  resolveQualityProfile,
} from '../engine/PerformanceManager';
import { parseSettingsSnapshot } from '../../stores/useGameStore';
import {
  SHOWROOM_DISPLAY_BAYS,
  VEHICLE_SHOWROOMS,
  findNearestShowroomDisplayBay,
} from '../vehicles/vehicleEcosystem';
import { parsePhase6EconomySnapshot } from '../economy/PropertySystem';
import { parsePhase7CampaignSnapshot } from '../missions/StoryCampaignEngine';

test('four connected cities are active playable regions across the island world', () => {
  assert.equal(FOUR_CITIES.length, 4);
  for (const city of FOUR_CITIES) {
    assert.equal(city.status, 'Active Playable Region');
    assert.ok(typeof city.worldCenter.x === 'number');
    assert.ok(typeof city.worldCenter.z === 'number');
  }
});

test('solid building collision pushes player outside footprint', () => {
  const res = resolveBuildingCollision(-14.2, -20, 0.5, VICE_BAY_BUILDINGS, false);
  assert.equal(res.collided, true);
  assert.ok(res.x >= -13.5, `Expected player to be pushed east of -13.5, got ${res.x}`);
});

test('enterable Apex Luxury Showroom, Coral Galleria, and Veridian Lofts allow player through front doors into interiors', () => {
  const apexDoor = resolveBuildingCollision(14.0, -20.0, 0.45, VICE_BAY_BUILDINGS, false);
  assert.equal(apexDoor.collided, false);
  const insideApex = resolveBuildingCollision(22.0, -20.0, 0.45, VICE_BAY_BUILDINGS, false);
  assert.equal(insideApex.insideBuildingId, 'bldg_apex_showroom');

  const coralDoor = resolveBuildingCollision(-40.0, 20.0, 0.45, VICE_BAY_BUILDINGS, false);
  assert.equal(coralDoor.collided, false);
  const insideCoral = resolveBuildingCollision(-47.0, 20.0, 0.45, VICE_BAY_BUILDINGS, false);
  assert.equal(insideCoral.insideBuildingId, 'bldg_coral_mall');

  const veridianDoor = resolveBuildingCollision(-40.0, -20.0, 0.45, VICE_BAY_BUILDINGS, false);
  assert.equal(veridianDoor.collided, false);
  const insideVeridian = resolveBuildingCollision(-48.0, -20.0, 0.45, VICE_BAY_BUILDINGS, false);
  assert.equal(insideVeridian.insideBuildingId, 'bldg_veridian_residences');
});

test('groundHeightAt returns elevated deck on Marina Pier, sloped sand on beach, Northpoint mountains, and Sunridge hills', () => {
  assert.equal(groundHeightAt(0, 0), 0);
  assert.equal(groundHeightAt(75, 0), 0.35); // Marina Pier deck
  assert.ok(groundHeightAt(60, 25) < 0); // Sloped sandy beach
  assert.ok(groundHeightAt(-75, -35) > 0.8); // Northwest Emerald Ridge Highlands
  assert.ok(groundHeightAt(-95, -120) >= 2.5); // Northpoint Alpine Mountains
  assert.ok(groundHeightAt(-95, 85) >= 1.1); // Sunridge Hills
});

test('Physics Test 1–3: character standing on floor, walking up/down slope, and hitting wall', () => {
  const charCtrl = new CharacterPhysicsController();
  const surfaceMgr = new SurfacePhysicsManager();
  const waterMgr = new WaterPhysicsManager();

  // 1. Standing on floor
  const actor1 = { x: 0, y: 0, z: 12, vy: 0, heading: 0, grounded: true };
  charCtrl.stepCharacter({
    actor: actor1,
    desiredVx: 0,
    desiredVz: 0,
    jumpJustPressed: false,
    jumpMultiplier: 1,
    coyoteTimer: 0.1,
    buildings: VICE_BAY_BUILDINGS,
    surfaceMgr,
    waterMgr,
    weather: 'clear',
    season: 'summer',
    dt: 1 / 60,
  });
  assert.equal(actor1.grounded, true);
  assert.equal(actor1.y, 0);

  // 2. Walking up a slope in Sunridge Hills (-80, 90)
  const actor2 = { x: -80, y: 0, z: 90, vy: 0, heading: 0, grounded: true };
  const slopeRes = charCtrl.stepCharacter({
    actor: actor2,
    desiredVx: -6,
    desiredVz: 0,
    jumpJustPressed: false,
    jumpMultiplier: 1,
    coyoteTimer: 0.1,
    buildings: VICE_BAY_BUILDINGS,
    surfaceMgr,
    waterMgr,
    weather: 'clear',
    season: 'summer',
    dt: 1 / 60,
  });
  assert.ok(actor2.y > 0.5, 'Expected character on Sunridge hill slope');
  assert.ok(slopeRes.slopeAngleDeg >= 0);

  // 3. Hitting a solid building wall
  const actor3 = { x: -13.6, y: 0, z: -20, vy: 0, heading: 0, grounded: true };
  const wallRes = charCtrl.stepCharacter({
    actor: actor3,
    desiredVx: -12,
    desiredVz: 0,
    jumpJustPressed: false,
    jumpMultiplier: 1,
    coyoteTimer: 0.1,
    buildings: VICE_BAY_BUILDINGS,
    surfaceMgr,
    waterMgr,
    weather: 'clear',
    season: 'summer',
    dt: 0.1,
  });
  assert.equal(wallRes.collided, true);
  assert.ok(actor3.x >= -13.55);
});

test('Physics Test 4–6: vehicle accelerating, braking, turning at low vs high speed, and suspension on uneven terrain', () => {
  const vehMgr = new VehiclePhysicsManager();
  const surfaceMgr = new SurfacePhysicsManager();
  const sportsCar = GARAGE_VEHICLES[0];
  const asphalt = surfaceMgr.getSurfaceAt(0, 10, 'clear', 'summer');
  const car = {
    x: 0,
    y: 0,
    z: 10,
    heading: 0,
    speed: 0,
    steerAngle: 0,
    wheelRotation: 0,
  };

  // 4. Accelerating
  for (let i = 0; i < 30; i++) {
    vehMgr.stepVehicle({
      car,
      spec: sportsCar,
      forwardInput: 1,
      steerInput: 0,
      isBraking: false,
      weatherTraction: 1,
      seasonTraction: 1,
      inventorySpeedMult: 1,
      inventoryWetBonus: 0,
      surface: asphalt,
      buildings: VICE_BAY_BUILDINGS,
      dt: 1 / 60,
    });
  }
  const speedAfterAccel = car.speed;
  assert.ok(speedAfterAccel > 6, `Expected vehicle to accelerate, got ${speedAfterAccel}`);
  assert.ok(vehMgr.pitchRad < 0, 'Expected nose-up pitch during acceleration');

  // Braking
  for (let i = 0; i < 20; i++) {
    vehMgr.stepVehicle({
      car,
      spec: sportsCar,
      forwardInput: 0,
      steerInput: 0,
      isBraking: true,
      weatherTraction: 1,
      seasonTraction: 1,
      inventorySpeedMult: 1,
      inventoryWetBonus: 0,
      surface: asphalt,
      buildings: VICE_BAY_BUILDINGS,
      dt: 1 / 60,
    });
  }
  assert.ok(car.speed < speedAfterAccel, 'Expected vehicle speed to decrease under braking');

  // 5. Turning at low vs high speed
  const lowCar = { x: 0, y: 0, z: 0, heading: 0, speed: 8, steerAngle: 0, wheelRotation: 0 };
  vehMgr.stepVehicle({
    car: lowCar,
    spec: sportsCar,
    forwardInput: 0.2,
    steerInput: 1,
    isBraking: false,
    weatherTraction: 1,
    seasonTraction: 1,
    inventorySpeedMult: 1,
    inventoryWetBonus: 0,
    surface: asphalt,
    buildings: VICE_BAY_BUILDINGS,
    dt: 1 / 60,
  });

  const highCar = { x: 0, y: 0, z: 0, heading: 0, speed: 30, steerAngle: 0, wheelRotation: 0 };
  const highRes = vehMgr.stepVehicle({
    car: highCar,
    spec: sportsCar,
    forwardInput: 0.2,
    steerInput: 1,
    isBraking: false,
    weatherTraction: 1,
    seasonTraction: 1,
    inventorySpeedMult: 1,
    inventoryWetBonus: 0,
    surface: asphalt,
    buildings: VICE_BAY_BUILDINGS,
    dt: 1 / 60,
  });
  assert.ok(Math.abs(lowCar.heading) > 0 && Math.abs(highCar.heading) > 0);
  assert.ok(Math.abs(highRes.rollRad) > 0, 'Expected body roll when cornering');

  // 6. Vehicle suspension on uneven mountain/hill terrain
  const hillCar = { x: -75, y: 0, z: -35, heading: 0, speed: 10, steerAngle: 0, wheelRotation: 0 };
  const hillRes = vehMgr.stepVehicle({
    car: hillCar,
    spec: sportsCar,
    forwardInput: 0.5,
    steerInput: 0,
    isBraking: false,
    weatherTraction: 1,
    seasonTraction: 1,
    inventorySpeedMult: 1,
    inventoryWetBonus: 0,
    surface: asphalt,
    buildings: VICE_BAY_BUILDINGS,
    dt: 1 / 60,
  });
  assert.ok(hillCar.y > 0.5);
  assert.equal(hillRes.wheelContact.length, 4);
});

test('Physics Test 7–10: object falling under gravity, hinge door opening, wet road grip change, and buoyancy floating vs sinking', () => {
  const pm = new PhysicsManager();

  // 7. Object falling under gravity
  const crate = pm.bodies[0];
  crate.position.y = 4.5;
  crate.grounded = false;
  for (let i = 0; i < 90; i++) {
    pm.stepRigidBody(crate, 1 / 60, 0);
  }
  assert.ok(
    crate.position.y < 1.0,
    `Expected crate to fall under gravity to ground level, got ${crate.position.y}`
  );
  assert.equal(crate.grounded, true);

  // 8. Door opening on hinge constraint when player approaches
  const door = pm.hingeDoors[0];
  for (let i = 0; i < 30; i++) {
    pm.stepHingeDoor(door, door.pivotX + 0.3, door.pivotZ, 1 / 60);
  }
  assert.ok(Math.abs(door.angleRad) > 0.05, 'Expected hinge door to rotate open when pushed');

  // 9. Wet road and ice/snow surface grip change
  const dryRoad = pm.surfaceManager.getSurfaceAt(0, 0, 'clear', 'summer');
  const wetRoad = pm.surfaceManager.getSurfaceAt(0, 0, 'rain', 'summer');
  const snowRoad = pm.surfaceManager.getSurfaceAt(0, 0, 'snow', 'winter');
  assert.ok(wetRoad.grip < dryRoad.grip, `Expected wet grip (${wetRoad.grip}) < dry grip (${dryRoad.grip})`);
  assert.ok(snowRoad.grip < wetRoad.grip, 'Expected snow road grip < wet road grip');

  // 10. Floating vs sinking object in water (Archimedes buoyancy)
  const floatingCrate = pm.waterManager.computeBuoyancy(
    -0.8,
    1.0,
    0.75,
    45,
    0
  );
  const sinkingAnchor = pm.waterManager.computeBuoyancy(
    -0.8,
    1.0,
    0.5,
    1200,
    0
  );
  assert.equal(floatingCrate.floats, true);
  assert.ok(floatingCrate.netVerticalAccel > 0, 'Expected upward net acceleration for floating crate');
  assert.equal(sinkingAnchor.floats, false);
  assert.ok(sinkingAnchor.netVerticalAccel < 0, 'Expected downward net acceleration for heavy anchor');
});

test('Map & GPS Test: road-following route calculation across 4 regions avoids buildings and water and detects bridges/tunnels', () => {
  for (const node of ROAD_GRAPH_NODES) {
    const mode = node.walkingOnly ? 'walking' : 'driving';
    assert.equal(
      isInvalidNavigationPoint(node.x, node.z, mode),
      false,
      `Road node ${node.id} at (${node.x}, ${node.z}) should not be inside a building or water`
    );
  }

  const toMetrovale = globalGPSManager.calculateRoute(
    { x: 0, y: 0, z: 20 },
    { x: 0, y: 0, z: -105 },
    'driving'
  );
  assert.ok(toMetrovale.waypoints.length >= 4);
  assert.equal(toMetrovale.crossesBridge, true);
  assert.ok(toMetrovale.totalDistanceMeters > 100);

  const toNorthpoint = globalGPSManager.calculateRoute(
    { x: 0, y: 0, z: 20 },
    { x: -60, y: 4.5, z: -85 },
    'driving'
  );
  assert.equal(toNorthpoint.passesTunnel, true);

  const discovery = globalGPSManager.checkExplorationDiscovery(-70, -110, [
    'Ocean Drive Promenade',
  ]);
  assert.equal(discovery.newlyDiscovered, 'Northpoint Alpine & Mirror Lake');
  assert.ok(discovery.updatedDistricts.includes('Northpoint Alpine & Mirror Lake'));
});

test('CameraManager Test: character modes, vehicle category profiles, building occlusion collision, and interior FOV adjustment', () => {
  const charCam = new CharacterCameraController();
  const walkPose = charCam.computePose({
    actorPos: { x: 0, y: 0, z: 0 },
    camYaw: 0,
    camPitch: 0.25,
    moveSpeed: 3,
    isSprinting: false,
    grounded: true,
    isSwimming: false,
  });
  const sprintPose = charCam.computePose({
    actorPos: { x: 0, y: 0, z: 0 },
    camYaw: 0,
    camPitch: 0.25,
    moveSpeed: 9,
    isSprinting: true,
    grounded: true,
    isSwimming: false,
  });
  assert.ok(sprintPose.fov > walkPose.fov, 'Expected wider FOV when sprinting');

  const vehCam = new VehicleCameraController();
  const bikePose = vehCam.computePose({
    carPos: { x: 0, y: 0, z: 0 },
    carHeading: 0,
    carSpeed: 10,
    camYaw: 0,
    camPitch: 0.2,
    perspective: 'chase',
    category: 'Motorcycle',
  });
  const truckPose = vehCam.computePose({
    carPos: { x: 0, y: 0, z: 0 },
    carHeading: 0,
    carSpeed: 10,
    camYaw: 0,
    camPitch: 0.2,
    perspective: 'chase',
    category: 'Truck',
  });
  assert.ok(
    truckPose.position.z > bikePose.position.z,
    'Expected Truck camera further back than Motorcycle'
  );

  const intCam = new InteriorCameraController();
  const interiorPose = intCam.computePose({
    actorPos: { x: 0, y: 0, z: 0 },
    camYaw: 0,
    camPitch: 0.2,
  });
  assert.ok(
    interiorPose.position.z < walkPose.position.z,
    'Expected closer camera inside interiors'
  );

  const camCollision = new CameraCollisionController();
  const target = { x: -12, y: 1.5, z: -20 };
  const desiredInsideBuilding = { x: -20, y: 2.0, z: -20 };
  const resolved = camCollision.resolveCameraWallOcclusion(
    target,
    desiredInsideBuilding,
    VICE_BAY_BUILDINGS,
    null
  );
  assert.equal(resolved.pulledIn, true);
  assert.ok(
    resolved.position.x > desiredInsideBuilding.x,
    'Expected camera pulled closer to target when occluded by building wall'
  );

  const camMgr = new CameraManager();
  const cam = new THREE.PerspectiveCamera(60, 1.77, 0.1, 300);
  const pose = camMgr.computeDesiredPose({
    inVehicle: false,
    insideBuildingName: null,
    actorPos: { x: 0, y: 0, z: 12 },
    carPos: { x: 5, y: 0, z: 12 },
    carHeading: 0,
    carSpeed: 0,
    vehicleCategory: 'Sports Car',
    perspective: 'chase',
    camYaw: 0,
    camPitch: 0.28,
    moveSpeed: 8,
    isSprinting: true,
    grounded: true,
    isSwimming: false,
    buildings: VICE_BAY_BUILDINGS,
  });
  camMgr.applyDampedCamera(cam, pose, 1 / 60);
  assert.equal(pose.activeModule, 'CharacterCameraController');
});

test('story mission, weather, living NPC schedules, mission triggers, and shops continue working without regression', () => {
  const m1 = INITIAL_MISSIONS[0];
  assert.equal(m1.steps[0].requiredCharacter, 'phoenix');
  assert.equal(m1.steps[2].requiredCharacter, 'celeste');

  assert.equal(getDistrictNameAt(0, 10), 'Ocean Drive Promenade');
  assert.equal(getDistrictNameAt(0, -110), 'Metrovale Financial District');
  assert.equal(getDistrictNameAt(-85, 85), 'Sunridge Hillside & Amphitheatre');
  assert.ok(distance2D({ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 4 }) === 5);

  const rainSnapshot = globalWeatherManager.getParams('rain');
  assert.ok(rainSnapshot.rainStreakCount >= 150);

  const arjun = VICE_BAY_CITIZENS[0];
  assert.ok(getActiveScheduleSlot(arjun, 6.2).activity.includes('Wake up'));

  const triggerAtSpawn = findActiveMissionTriggerZone(-3.5, 11.5, 'mission_02_relay');
  assert.equal(triggerAtSpawn?.missionId, INITIAL_MISSIONS[0].id);

  const lockedRes = inspectNearbyBuildingAccess(-13.5, -20, ['bldg_apex_showroom']);
  assert.equal(lockedRes?.isUnlocked, false);

  assert.ok(SHOP_CATALOG.length >= 6);
  const coralShop = findNearbyShopZone(-47, 20);
  assert.equal(coralShop?.id, 'shop_coral_galleria');

  const bonuses = computeInventoryBonuses([
    'item_double_espresso',
    'item_cobalt_jacket',
    'item_ecu_stage2',
    'item_allseason_tires',
  ]);
  assert.equal(bonuses.sprintMultiplier, 1.15);
  assert.equal(bonuses.vehicleSpeedMultiplier, 1.15);
});

import {
  ISLAND_GEOGRAPHY_AUDIT,
  TEN_ISLAND_ZONES,
  TOTAL_ISLAND_AREA_KM2,
  TOTAL_ISLAND_POPULATION,
  getTenZoneAt,
} from '../world/cities/worldData';
import {
  ISLAND_RAILWAY_LINES,
  ISLAND_RIVERS,
  ISLAND_SETTLEMENTS,
  ISLAND_WORLD_BOUNDS,
  IslandRoadType,
  LAKEWOOD_BASIN_SPEC,
  ZENITH_LAKE_SPEC,
  isPointOnIslandLand,
  sampleBiomeAndHeight,
  sampleWaterBodyAt,
} from '../world/islandGeography';
import {
  NAMED_STORY_CAST,
  getCitizenById,
  getSpatialSimulationTelemetry,
} from '../npcs/PopulationSimulator';
import {
  VEHICLE_CATALOG,
  TOTAL_VEHICLE_COUNT,
  getVehicleById,
  simulateMultiDomainVehicleStep,
} from '../vehicles/vehicleCatalog';
import {
  ALL_1200_MISSIONS,
  TOTAL_MISSION_DATABASE_COUNT,
  TEN_STORY_CHAPTERS,
  SIXTEEN_CAMPAIGN_ENDINGS,
  calculateCampaignEnding,
} from '../missions/MissionDatabase';
import {
  HONEST_JOBS_CATALOG,
  LEGITIMATE_BUSINESS_CATALOG,
  REAL_ESTATE_PROPERTIES,
  calculateDailyNetBusinessIncome,
} from '../economy/EconomyManager';

test('10-Zone Island World Structure integrates to >= 2,000 km² real land mass and 600,000 citizens with full GPS connectivity', () => {
  assert.equal(TEN_ISLAND_ZONES.length, 10);
  const sumArea = TEN_ISLAND_ZONES.reduce((acc, z) => acc + z.areaKm2, 0);
  const sumPop = TEN_ISLAND_ZONES.reduce((acc, z) => acc + z.population, 0);
  assert.ok(Math.abs(sumArea - TOTAL_ISLAND_AREA_KM2) <= 0.25);
  assert.ok(
    TOTAL_ISLAND_AREA_KM2 >= 2000 && TOTAL_ISLAND_AREA_KM2 <= 2400,
    `Expected >= 2,000 km² integrated island land area, got ${TOTAL_ISLAND_AREA_KM2} km²`
  );
  assert.ok(
    ISLAND_GEOGRAPHY_AUDIT.actualLandAreaM2 >= 2_000_000_000 &&
      ISLAND_GEOGRAPHY_AUDIT.actualLandAreaM2 <= 2_400_000_000,
    `Expected >= 2,000,000,000 m² land area, got ${ISLAND_GEOGRAPHY_AUDIT.actualLandAreaM2}`
  );
  assert.equal(sumPop, TOTAL_ISLAND_POPULATION);
  assert.equal(sumPop, 600000);

  for (const zone of TEN_ISLAND_ZONES) {
    assert.ok(zone.areaKm2 > 10, `Expected non-trivial integrated area for ${zone.name}, got ${zone.areaKm2}`);
    const resolved = getTenZoneAt(zone.centerX, zone.centerZ);
    assert.equal(resolved.id, zone.id);
    const gpsToZone = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: zone.centerX, y: 0, z: zone.centerZ },
      'driving'
    );
    assert.ok(gpsToZone.waypoints.length >= 2, `Expected valid GPS route to ${zone.name}`);
  }
});

test('600,000 Citizen Population Simulator generates deterministic citizens and 4-tier spatial LOD telemetry', () => {
  const firstCit = getCitizenById(0);
  const firstCitRepeat = getCitizenById(0);
  const lastCit = getCitizenById(599999);
  assert.equal(firstCit.citizenId, 'CIT-000001');
  assert.equal(firstCit.fullName, firstCitRepeat.fullName);
  assert.equal(firstCit.homeZoneId, 'vice_bay_central');
  assert.equal(lastCit.citizenId, 'CIT-600000');
  assert.equal(lastCit.homeZoneId, 'eastern_frontier');
  assert.ok(firstCit.voiceProfile.pitch >= 0.75 && firstCit.voiceProfile.pitch <= 1.3);

  const telemetry = getSpatialSimulationTelemetry(14.0, 12);
  assert.equal(
    telemetry.nearbyFull3DCount +
      telemetry.mediumScheduledCount +
      telemetry.distantBackgroundCount +
      telemetry.unloadedStatisticalCount,
    600000
  );
  assert.equal(NAMED_STORY_CAST.length, 9);
  assert.ok(NAMED_STORY_CAST.some((c) => c.name === 'Phoenix Carter'));
  assert.ok(NAMED_STORY_CAST.some((c) => c.name === 'Celeste Morgan'));
  assert.ok(NAMED_STORY_CAST.some((c) => c.name === 'Victor Moretti'));
});

test('212-Vehicle Catalog spans all 7 categories, includes all 15 requested industrial vehicles, and simulates multi-domain physics', () => {
  assert.equal(TOTAL_VEHICLE_COUNT, 212);
  const requiredIndustrialNames = [
    'Brute Camper',
    'Brute Tipper',
    'HVY Bulldozer',
    'HVY Excavator',
    'HVY Mixer',
    'JoBuilt Flatbed',
    'JoBuilt Phantom',
    'JoBuilt Rubble',
    'MTL Packer',
    'Maibatsu Mule',
    'Vapid Sadler',
    'Vapid Guardian',
    'HVY Airtug',
    'HVY Lifta',
    'Nagasaki Caddy',
  ];
  for (const name of requiredIndustrialNames) {
    assert.ok(
      VEHICLE_CATALOG.some((v) => v.name === name),
      `Expected VEHICLE_CATALOG to include ${name}`
    );
  }

  // Aircraft climb test
  const seaplane = getVehicleById('Aether Pelagic 210 Seaplane');
  const nextAir = simulateMultiDomainVehicleStep(
    seaplane,
    {
      vehicleId: seaplane.id,
      altitudeMeters: 10,
      pitchRad: 0,
      rollRad: 0,
      leanAngleRad: 0,
      submergeDepthMeters: 0,
      attachmentAngleNormalized: 0,
      fuelRemainingPercent: 100,
      mechanicalConditionPercent: 100,
      currentGear: 1,
    },
    {
      throttle: 1,
      steer: 0.4,
      altitudeControl: 1,
      attachmentControl: 0,
      speedMps: 30,
      isRaining: false,
      dt: 0.05,
    }
  );
  assert.ok(nextAir.altitudeMeters > 10, 'Expected aircraft to climb when altitudeControl > 0');

  // Excavator bucket lift test
  const excavator = getVehicleById('HVY Excavator');
  const nextExcavator = simulateMultiDomainVehicleStep(
    excavator,
    {
      vehicleId: excavator.id,
      altitudeMeters: 0,
      pitchRad: 0,
      rollRad: 0,
      leanAngleRad: 0,
      submergeDepthMeters: 0,
      attachmentAngleNormalized: 0.2,
      fuelRemainingPercent: 100,
      mechanicalConditionPercent: 100,
      currentGear: 1,
    },
    {
      throttle: 0,
      steer: 0,
      altitudeControl: 0,
      attachmentControl: 1,
      speedMps: 0,
      isRaining: false,
      dt: 0.05,
    }
  );
  assert.ok(nextExcavator.attachmentAngleNormalized > 0.2);
});

test('1,200-Mission Database, 10 Story Chapters, and 16 Calculated Endings evaluate player decisions accurately', () => {
  assert.equal(TOTAL_MISSION_DATABASE_COUNT, 1200);
  assert.equal(TEN_STORY_CHAPTERS.length, 10);
  assert.equal(SIXTEEN_CAMPAIGN_ENDINGS.length, 16);

  const mainStoryCount = ALL_1200_MISSIONS.filter((m) => m.category === 'MAIN_STORY').length;
  const romanceCount = ALL_1200_MISSIONS.filter((m) => m.category === 'RELATIONSHIP_CELESTE').length;
  assert.equal(mainStoryCount, 100);
  assert.equal(romanceCount, 100);

  const goldenEnding = calculateCampaignEnding({
    completedStoryMissionsCount: 100,
    netWorthDollars: 350000,
    legitimateBusinessesOwned: 5,
    celesteRelationshipScore: 92,
    underworldLoyaltyScore: 12,
    communityStandingScore: 88,
    cooperatedWithInspectorAdrian: true,
  });
  assert.equal(goldenEnding.endingNumber, 1);

  const syndicateEnding = calculateCampaignEnding({
    completedStoryMissionsCount: 100,
    netWorthDollars: 500000,
    legitimateBusinessesOwned: 0,
    celesteRelationshipScore: 22,
    underworldLoyaltyScore: 88,
    communityStandingScore: 25,
    cooperatedWithInspectorAdrian: false,
  });
  assert.equal(syndicateEnding.endingNumber, 5);

  const economySummary = calculateDailyNetBusinessIncome([
    'biz_neon_bites_franchise',
    'biz_apex_auto_dealership',
  ]);
  assert.ok(economySummary.dailyNet > 5000);
  assert.equal(HONEST_JOBS_CATALOG.length, 7);
  assert.equal(LEGITIMATE_BUSINESS_CATALOG.length, 10);
  assert.equal(REAL_ESTATE_PROPERTIES.length, 5);
});

test('Global WeatherManager cycles Clear -> Overcast -> Rain and updates lighting, fog, wet roads, and post-processing profiles', () => {
  const clearNext = globalWeatherManager.getNextWeather('clear', true);
  const overcastNext = globalWeatherManager.getNextWeather(clearNext, true);
  const rainNext = globalWeatherManager.getNextWeather(overcastNext, true);
  assert.equal(clearNext, 'overcast');
  assert.equal(overcastNext, 'rain');
  assert.equal(rainNext, 'clear');

  const clearParams = globalWeatherManager.getParams('clear');
  const overcastParams = globalWeatherManager.getParams('overcast');
  const rainParams = globalWeatherManager.getParams('rain');

  assert.ok(clearParams.sunIntensityMultiplier > overcastParams.sunIntensityMultiplier);
  assert.ok(overcastParams.sunIntensityMultiplier > rainParams.sunIntensityMultiplier);
  assert.ok(clearParams.postProcess.exposure > overcastParams.postProcess.exposure);
  assert.ok(overcastParams.postProcess.exposure > rainParams.postProcess.exposure);
  assert.ok(rainParams.postProcess.bloomStrength > clearParams.postProcess.bloomStrength);
  assert.ok(rainParams.postProcess.rainMistIntensity > overcastParams.postProcess.rainMistIntensity);
  assert.ok(rainParams.roadRoughness < clearParams.roadRoughness);
  assert.ok(rainParams.rainStreakCount >= 180);

  // Smooth atmosphere interpolation converges toward target weather state
  globalWeatherManager.stepAtmosphere(1.5, 'clear', 1);
  const clearSnap = globalWeatherManager.stepAtmosphere(1.5, 'clear', 1);
  const clearExposure = clearSnap.exposure;
  const clearFog = clearSnap.fogDensity;
  const clearClouds = clearSnap.cloudOpacity;

  let rainBlended = globalWeatherManager.stepAtmosphere(0.5, 'rain', 1);
  for (let i = 0; i < 6; i++) {
    rainBlended = globalWeatherManager.stepAtmosphere(0.5, 'rain', 1);
  }
  assert.ok(rainBlended.exposure < clearExposure);
  assert.ok(rainBlended.fogDensity > clearFog);
  assert.ok(rainBlended.cloudOpacity > clearClouds);
});

import { evaluateWorldStreaming } from '../world/WorldStreamingManager';
import { isShopOpenAtHour } from '../shops/shopCatalog';
import { createLedgerEntry } from '../economy/EconomyManager';
import { createSportsCarRig } from '../vehicles/vehicleModel';

test('Part 1 Acceptance: 10-region spatial streaming LOD, shop opening hours, financial ledger & multi-domain 3D vehicle silhouettes', () => {
  const viceBayStream = evaluateWorldStreaming(0, 14);
  assert.equal(viceBayStream.zones.length, 10);
  assert.equal(viceBayStream.activeZoneId, 'vice_bay_central');
  assert.ok(viceBayStream.activeNearCount >= 1);
  assert.equal(
    viceBayStream.activeNearCount + viceBayStream.lodMediumCount + viceBayStream.culledDistantCount,
    10
  );

  const northpointStream = evaluateWorldStreaming(-20500, -16500);
  assert.equal(northpointStream.activeZoneId, 'northpoint_mountains');

  // Shop opening hours
  assert.equal(isShopOpenAtHour('shop_apex_tuning', 14).isOpen, true);
  assert.equal(isShopOpenAtHour('shop_apex_tuning', 2).isOpen, false);
  assert.equal(isShopOpenAtHour('shop_coral_galleria', 22).isOpen, true);

  // Financial transaction ledger record
  const tx = createLedgerEntry('Salary', 'Vice Bay Metro Cab Co. shift', 650, 58150, 15.5);
  assert.equal(tx.category, 'Salary');
  assert.equal(tx.amount, 650);
  assert.equal(tx.timeLabel, '03:30 PM');

  // Multi-domain 3D vehicle rig adaptation
  const rig = createSportsCarRig('#e11d48', '#38bdf8', true);
  rig.applyCatalogDomain('aircraft', '#0284c7', '#38bdf8');
  assert.equal(rig.aircraftGroup.visible, true);
  assert.equal(rig.industrialGroup.visible, false);

  rig.applyCatalogDomain('industrial', '#f59e0b', '#1e293b');
  assert.equal(rig.aircraftGroup.visible, false);
  assert.equal(rig.industrialGroup.visible, true);

  rig.applyCatalogDomain('boat', '#0ea5e9', '#f8fafc');
  assert.equal(rig.watercraftGroup.visible, true);
  assert.equal(rig.wheels[0].visible, false);
});

import {
  migrateCharacterId,
  migrateLegacyDisplayName,
  migrateLegacySavePayload,
} from '../characters/characterMigration';
import {
  getIntroScenePhase,
  STUDIO_BANNER_ASSET,
  STUDIO_EMBLEM_ASSET,
  URBANVERSE_LOGO_ASSET,
} from '../../ui/menus/startupAssets';

test('Character Rename (Phoenix Carter & Celeste Morgan), Legacy Save Migration, and 4-Scene Cinematic Startup Transitions', () => {
  // 1. Legacy ID & display name migration
  assert.equal(migrateCharacterId('pranav'), 'phoenix');
  assert.equal(migrateCharacterId('chandrima'), 'celeste');
  assert.equal(migrateCharacterId('phoenix'), 'phoenix');
  assert.equal(migrateCharacterId('celeste'), 'celeste');
  assert.equal(migrateLegacyDisplayName('Pranav'), 'Phoenix Carter');
  assert.equal(migrateLegacyDisplayName('Pranav (Guest Mode)'), 'Phoenix Carter (Guest Mode)');
  assert.equal(migrateLegacyDisplayName('Chandrima'), 'Celeste Morgan');
  assert.equal(migrateLegacyDisplayName('alex@example.com'), 'alex@example.com');

  // 2. Legacy save payload migration preserves all progression without reset
  const legacySave: Record<string, unknown> = {
    uid: 'legacy-u1',
    displayName: 'Pranav (Guest Mode)',
    activeCharacter: 'chandrima',
    credits: 88400,
    chandrimaRelationshipScore: 78,
    completedMissionIds: ['step_3_chandrima_pier', 'step_4_pranav_bridge', 'step_3_celeste_pier'],
    ownedVehicleIds: ['valkyrie_gt', 'apex_hyperion'],
  };
  const migrated = migrateLegacySavePayload(legacySave);
  assert.equal(migrated.displayName, 'Phoenix Carter (Guest Mode)');
  assert.equal(migrated.activeCharacter, 'celeste');
  assert.equal(migrated.credits, 88400);
  assert.equal(migrated.celesteRelationshipScore, 78);
  assert.equal('chandrimaRelationshipScore' in migrated, false);
  assert.deepEqual(migrated.completedMissionIds, ['step_3_celeste_pier', 'step_4_phoenix_bridge']);
  assert.deepEqual(migrated.ownedVehicleIds, ['valkyrie_gt', 'apex_hyperion']);

  // 3. Zero stale character references across story, 1,200 missions, cast & 16 endings (studio brand preserved)
  assert.equal(NAMED_STORY_CAST.some((c) => /chandrima/i.test(c.name) || /chandrima/i.test(c.bio)), false);
  assert.equal(TEN_STORY_CHAPTERS.some((ch) => /chandrima/i.test(ch.title) || /chandrima/i.test(ch.summary)), false);
  assert.equal(
    ALL_1200_MISSIONS.some(
      (m) =>
        /chandrima/i.test(m.title) ||
        /chandrima/i.test(m.summary) ||
        m.objectiveSteps.some((s) => /chandrima/i.test(s))
    ),
    false
  );
  assert.equal(
    SIXTEEN_CAMPAIGN_ENDINGS.some((e) => /chandrima/i.test(e.epilogueSummary) || /chandrima/i.test(e.celesteOutcome)),
    false
  );
  assert.ok(
    ALL_1200_MISSIONS.some((m) => m.title.includes('PRANAV PC GAME STUDIO')),
    'Expected PRANAV PC GAME STUDIO studio branding to remain preserved'
  );

  // 4. Cinematic 4-Scene startup transitions & exact uploaded asset references
  assert.equal(getIntroScenePhase(0), 'studio_banner');
  assert.equal(getIntroScenePhase(23), 'studio_banner');
  assert.equal(getIntroScenePhase(24), 'studio_emblem');
  assert.equal(getIntroScenePhase(45), 'studio_emblem');
  assert.equal(getIntroScenePhase(46), 'world_flyover');
  assert.equal(getIntroScenePhase(71), 'world_flyover');
  assert.equal(getIntroScenePhase(72), 'urbanverse_reveal');
  assert.equal(getIntroScenePhase(100), 'urbanverse_reveal');
  assert.ok(STUDIO_BANNER_ASSET.endsWith('9fb35355.png'));
  assert.ok(STUDIO_EMBLEM_ASSET.endsWith('6a46db4f.png'));
  assert.ok(URBANVERSE_LOGO_ASSET.endsWith('69365056.png'));
});

import {
  appendMissionHistoryEntry,
  createMissionHistoryEntry,
  filterMissionHistory,
  sanitizeMissionHistoryNames,
  seedInitialMissionHistory,
} from '../missions/missionHistory';

test('MissionHistory tracks completed objectives, enforces Phoenix Carter & Celeste Morgan naming, and filters accurately', () => {
  const seeded = seedInitialMissionHistory();
  assert.ok(seeded.length >= 4);
  for (const item of seeded) {
    assert.equal(/\bpranav\b/i.test(item.objectiveTitle + ' ' + item.summary), false);
    assert.equal(/chandrima/i.test(item.objectiveTitle + ' ' + item.summary), false);
    assert.ok(
      item.characterName === 'Phoenix Carter' ||
        item.characterName === 'Celeste Morgan' ||
        item.characterName === 'Phoenix Carter & Celeste Morgan'
    );
  }

  // Legacy character names are normalized while studio brand stays intact
  assert.equal(
    sanitizeMissionHistoryNames('Pranav met Chandrima at PRANAV PC GAME STUDIO HQ'),
    'Phoenix Carter met Celeste Morgan at PRANAV PC GAME STUDIO HQ'
  );

  const created = createMissionHistoryEntry({
    id: 'test_obj_1',
    objectiveTitle: 'Meet Chandrima at Marina Pier',
    missionTitle: 'Coastal Relay',
    summary: 'Pranav delivered telemetry logs to Chandrima.',
    characterName: 'chandrima',
    category: 'Story Objective',
    district: 'Vice Bay Marina Pier',
    hourOfDay: 18.25,
    rewardCash: 1200,
    rewardReputation: 50,
    choiceLabel: 'Support Chandrima openly',
  });
  assert.equal(created.characterName, 'Celeste Morgan');
  assert.equal(created.objectiveTitle, 'Meet Celeste Morgan at Marina Pier');
  assert.equal(created.summary, 'Phoenix Carter delivered telemetry logs to Celeste Morgan.');
  assert.equal(created.choiceLabel, 'Support Celeste Morgan openly');
  assert.equal(created.completedAtLabel, '06:15 PM');

  // Append prepends newest-first and deduplicates by ID
  const afterAppend = appendMissionHistoryEntry(seeded, created);
  assert.equal(afterAppend[0].id, 'test_obj_1');
  assert.equal(afterAppend.length, seeded.length + 1);
  const afterDedup = appendMissionHistoryEntry(afterAppend, { ...created, rewardCash: 1500 });
  assert.equal(afterDedup.length, seeded.length + 1);
  assert.equal(afterDedup[0].rewardCash, 1500);

  // Character & search filters
  const celesteOnly = filterMissionHistory(afterDedup, 'celeste', '');
  assert.ok(celesteOnly.length >= 2);
  assert.ok(celesteOnly.every((e) => e.characterName === 'Celeste Morgan'));

  const phoenixOnly = filterMissionHistory(afterDedup, 'phoenix', '');
  assert.ok(phoenixOnly.length >= 2);
  assert.ok(phoenixOnly.every((e) => e.characterName === 'Phoenix Carter'));

  const duoOnly = filterMissionHistory(afterDedup, 'duo', '');
  assert.ok(duoOnly.length >= 1);
  assert.ok(duoOnly.every((e) => e.characterName === 'Phoenix Carter & Celeste Morgan'));

  const searchHits = filterMissionHistory(afterDedup, 'all', 'marina pier');
  assert.ok(searchHits.some((e) => e.id === 'test_obj_1'));
});

import {
  LOADING_SCREEN_ART,
  MAIN_MENU_ART,
  INGAME_REFERENCE_ART,
  WORLD_MAP_ART,
} from '../../ui/menus/startupAssets';
import { URBANVERSE_MAP_HOTSPOTS } from '../../ui/map/UrbanverseWorldMap';

test('Official 4-Screen Assets and 2,000 km² Interactive World Map Hotspots are valid and aligned', () => {
  assert.ok(LOADING_SCREEN_ART.endsWith('02b59586.png'));
  assert.ok(MAIN_MENU_ART.endsWith('17a0a244.png'));
  assert.ok(INGAME_REFERENCE_ART.endsWith('1f482b33.png'));
  assert.ok(WORLD_MAP_ART.endsWith('0bf2747c.png'));

  assert.equal(URBANVERSE_MAP_HOTSPOTS.length, 25);
  const requiredRegions = [
    'Frostpeak Mountains',
    'Riverview Town',
    'Zenith Lake',
    'Evergreen Forest',
    'Paradise Beach',
    'Westridge Cliffs',
    'Urbanverse International Airport',
    'Vice Bay City',
    'Metrovale City',
    'Ironridge Industrial Zone',
    'Oceanview Bay',
    'Sunridge Hills',
    'Dreamland Entertainment',
    'Greenfield Farms',
    'Port Royale Harbor',
    'Eastern Frontier',
    'Silver Sands Beach',
    'Azure Lagoon Cove',
    'Silverhorn Alpine Massif',
    'Redwood Wildlife Sanctuary',
    'Clearwater Fjord Port',
    'West Horizon Airfield',
    'Canyon Ridge Town',
    'Golden Plains Ranches',
    'Mistwood Delta Reserve',
  ];
  for (const regionName of requiredRegions) {
    const spot = URBANVERSE_MAP_HOTSPOTS.find((h) => h.name === regionName);
    assert.ok(spot, `Expected world map hotspot for ${regionName}`);
    assert.ok(spot.mapXPercent >= 0 && spot.mapXPercent <= 100);
    assert.ok(spot.mapYPercent >= 0 && spot.mapYPercent <= 100);
  }
});

import {
  hasValidFirebaseConfig,
  isTransientNetworkOrOfflineError,
} from '../../services/firebaseErrorUtils';

test('Firebase error classifier gracefully handles offline/auth-network errors without masking permission denials', () => {
  assert.equal(
    isTransientNetworkOrOfflineError(
      new Error('Failed to get document because the client is offline.')
    ),
    true
  );
  assert.equal(
    isTransientNetworkOrOfflineError(
      new Error('Fetching auth token failed: Firebase: Error (auth/network-request-failed).')
    ),
    true
  );
  assert.equal(
    isTransientNetworkOrOfflineError({ code: 'unavailable', message: 'Backend unreachable' }),
    true
  );
  assert.equal(
    isTransientNetworkOrOfflineError({
      code: 'permission-denied',
      message: 'Missing or insufficient permissions.',
    }),
    false
  );
  assert.equal(
    isTransientNetworkOrOfflineError(new Error('PERMISSION_DENIED on player_saves')),
    false
  );

  assert.equal(
    hasValidFirebaseConfig({
      projectId: 'inspirational-heaven-z5gvv',
      apiKey: 'AIzaSyTest',
      firestoreDatabaseId: 'ai-studio-projecturbanvers-99a55280-36f9-49e9-9baa-7ce8eb5ace87',
    }),
    true
  );
  assert.equal(
    hasValidFirebaseConfig({
      projectId: 'remixed-project-id',
      apiKey: 'AIzaSyTest',
      firestoreDatabaseId: 'default',
    }),
    false
  );
});

import { VICE_BAY_CORE_BUILDINGS } from '../world/cities/worldData';
import {
  VICE_BAY_INTERACTABLES,
  VICE_BAY_BUS_STOPS,
  ELEVATOR_UPPER_FLOOR_Y,
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from '../world/viceBayInteractions';
import { runViceBayPhase1Audit } from '../world/viceBayChecklist';

test('Phase 1 Vice Bay: all 12 buildings are enterable with clear walk-in doorways, interior containment, and connected GPS roads', () => {
  assert.equal(VICE_BAY_CORE_BUILDINGS.length, 12);

  for (const b of VICE_BAY_CORE_BUILDINGS) {
    assert.equal(b.enterable, true, `Expected ${b.name} to be enterable (no decorative-only boxes)`);
    const door = b.walkInDoor ?? {
      x: b.interiorDoor!.x,
      z: b.interiorDoor!.z,
      radius: b.interiorDoor!.radius,
      side: b.interiorDoorSide ?? 'west',
    };

    // Walking right through the doorway must be unobstructed
    const doorCheck = resolveBuildingCollision(door.x, door.z, 0.45, VICE_BAY_BUILDINGS, false);
    assert.equal(
      doorCheck.collided,
      false,
      `Expected open walk-in doorway for ${b.name} at (${door.x}, ${door.z})`
    );

    // Standing at the interior center must register insideBuildingId === b.id
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const insideCheck = resolveBuildingCollision(cx, cz, 0.45, VICE_BAY_BUILDINGS, false);
    assert.equal(
      insideCheck.insideBuildingId,
      b.id,
      `Expected player inside ${b.name} at (${cx}, ${cz})`
    );

    // GPS route from Ocean Drive spawn must connect to every Vice Bay building
    const gps = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door.x, y: 0, z: door.z },
      'driving'
    );
    assert.ok(gps.waypoints.length >= 2, `Expected GPS connectivity to ${b.name}`);
  }
});

test('Phase 1 Vice Bay: doors, multi-floor elevators, seats, computers/ATM, restaurants, hospital, garage, transit bus, 12 NPCs & Phase 1 Audit pass with 0 bugs', () => {
  // Interactive doors for all enterable Vice Bay buildings (12 core + 6 metro landmarks)
  const doors = VICE_BAY_INTERACTABLES.filter((i) => i.type === 'door');
  assert.ok(doors.length >= 12);

  // Elevators work on both Ground (Y=0) and Floor 2 (Y=4.2)
  const hospitalElevG = findNearestViceBayInteractable(-52.5, 0, -67.5);
  assert.equal(hospitalElevG?.type, 'elevator');
  assert.equal(hospitalElevG?.targetFloor, 1);

  const hospitalElevF2 = findNearestViceBayInteractable(-52.5, ELEVATOR_UPPER_FLOOR_Y, -67.5);
  assert.equal(hospitalElevF2?.type, 'elevator');
  assert.equal(hospitalElevF2?.targetFloor, 0);

  // Interactive seats, hospital care, bank ATM, restaurant, garage service & bus stops
  assert.equal(findNearestViceBayInteractable(27, 0, 14.5)?.type, 'seat');
  assert.equal(findNearestViceBayInteractable(-48, 0, -62)?.type, 'hospital_care');
  assert.equal(findNearestViceBayInteractable(-25, 0, 60)?.type, 'bank_atm');
  assert.equal(findNearestViceBayInteractable(29, 0, 58)?.type, 'restaurant');
  assert.equal(findNearestViceBayInteractable(26, 0, 85)?.type, 'garage_service');

  assert.ok(VICE_BAY_BUS_STOPS.length >= 4);
  const nextStop = getBusStopDestination('bus_stop_ocean_central');
  assert.equal(nextStop?.id, 'bus_stop_hospital_north');

  // 16 living Vice Bay citizens with full 24h coverage
  assert.equal(VICE_BAY_CITIZENS.length, 16);
  for (const citizen of VICE_BAY_CITIZENS) {
    for (let hour = 0; hour < 24; hour++) {
      const slot = getActiveScheduleSlot(citizen, hour + 0.5);
      assert.ok(slot.activity.length > 0, `Expected schedule at hour ${hour} for ${citizen.name}`);
    }
  }

  // Drive-in Underground Parking Garage must allow vehicles through west ramp into bay
  const garageEntryVeh = resolveBuildingCollision(14, 85, 1.35, VICE_BAY_BUILDINGS, true);
  assert.equal(garageEntryVeh.collided, false);
  const garageBayVeh = resolveBuildingCollision(26, 85, 1.35, VICE_BAY_BUILDINGS, true);
  assert.equal(garageBayVeh.insideBuildingId, 'bldg_vice_parking_garage');

  // Walkable staircase ramps smoothly from Ground (0m) to Floor 2 Mezzanine (4.2m)
  const stairMid = getInteriorFloorElevationAt(-48.5, -63.5, 0);
  assert.ok(stairMid !== null && stairMid > 0.5 && stairMid < ELEVATOR_UPPER_FLOOR_Y);
  const f2Computer = findNearestViceBayInteractable(-25, ELEVATOR_UPPER_FLOOR_Y, -25);
  assert.equal(f2Computer?.id, 'comp_aethelgard_f2');

  // Programmatic Phase 1 Development Checklist Audit must report 0 remaining bugs
  const audit = runViceBayPhase1Audit();
  assert.equal(audit.summary.totalBuildings, 12);
  assert.equal(audit.summary.enterableBuildings, 12);
  assert.ok(audit.summary.totalCityBuildings >= 5000);
  assert.equal(audit.summary.totalLivingNpcs, 16);
  assert.equal(audit.remainingBugs.length, 0, `Unexpected Phase 1 bugs: ${audit.remainingBugs.join('; ')}`);
  assert.equal(audit.summary.allPassed, true);
});

import {
  GENERATED_CITY_BUILDINGS,
  MINIMUM_REQUIRED_CITY_BUILDINGS,
  TOTAL_WORLD_BUILDINGS_COUNT,
  queryNearbyCityBuildings,
} from '../world/cityBuildingGenerator';

test('Metropolitan Skyline generates 5,000+ non-overlapping 3D buildings with clear roads/coastline and O(1) spatial collision', () => {
  assert.ok(
    GENERATED_CITY_BUILDINGS.length >= MINIMUM_REQUIRED_CITY_BUILDINGS,
    `Expected >= 5000 generated buildings, got ${GENERATED_CITY_BUILDINGS.length}`
  );
  assert.ok(
    TOTAL_WORLD_BUILDINGS_COUNT >= 5000,
    `Expected >= 5000 total world buildings, got ${TOTAL_WORLD_BUILDINGS_COUNT}`
  );

  for (const b of GENERATED_CITY_BUILDINGS) {
    assert.ok(b.width >= 4.0 && b.depth >= 4.0 && b.height >= 7);
    assert.ok(b.groundY >= 0);
    // Must stay west of beach/ocean and clear of Ocean Drive (X = 0) and Route 1 (X = -60)
    assert.ok(b.maxX < 38.0, `Building ${b.id} encroached on coastal beachfront at maxX=${b.maxX}`);
    assert.ok(
      b.maxX < -12.5 || b.minX > 12.5,
      `Building ${b.id} overlapped Ocean Drive at [${b.minX}, ${b.maxX}]`
    );
    assert.ok(
      b.maxX < -70.0 || b.minX > -50.0,
      `Building ${b.id} overlapped West Route 1 Highway at [${b.minX}, ${b.maxX}]`
    );
  }

  // Spatial lookup near an outer downtown block returns nearby buildings and pushes colliding character out
  const sample = GENERATED_CITY_BUILDINGS[Math.floor(GENERATED_CITY_BUILDINGS.length / 2)];
  const nearby = queryNearbyCityBuildings(sample.cx, sample.cz, 20);
  assert.ok(nearby.length >= 1 && nearby.length < 150);
  const hit = resolveBuildingCollision(sample.cx, sample.cz, 0.45, nearby, false);
  assert.equal(hit.collided, true);
});

test('2,050+ km² Natural Irregular Island is surrounded by ocean on all 4 edges, keeps all 25 settlements on dry land, and connects bridges/tunnels', () => {
  // 1. Ocean surrounds every outer boundary edge of ISLAND_WORLD_BOUNDS
  for (let x = ISLAND_WORLD_BOUNDS.minX; x <= ISLAND_WORLD_BOUNDS.maxX; x += 500) {
    assert.equal(isPointOnIslandLand(x, ISLAND_WORLD_BOUNDS.minZ), false, `North edge at x=${x} must be ocean`);
    assert.equal(isPointOnIslandLand(x, ISLAND_WORLD_BOUNDS.maxZ), false, `South edge at x=${x} must be ocean`);
  }
  for (let z = ISLAND_WORLD_BOUNDS.minZ; z <= ISLAND_WORLD_BOUNDS.maxZ; z += 500) {
    assert.equal(isPointOnIslandLand(ISLAND_WORLD_BOUNDS.minX, z), false, `West edge at z=${z} must be ocean`);
    assert.equal(isPointOnIslandLand(ISLAND_WORLD_BOUNDS.maxX, z), false, `East edge at z=${z} must be ocean`);
  }

  // 2. All 25 settlements lie on dry land and are reachable from Vice Bay via connected driving GPS
  assert.equal(ISLAND_SETTLEMENTS.length, 25);
  for (const s of ISLAND_SETTLEMENTS) {
    assert.equal(isPointOnIslandLand(s.x, s.z), true, `Settlement ${s.name} must be on island land`);
    assert.equal(sampleWaterBodyAt(s.x, s.z).inWater, false, `Settlement ${s.name} must not spawn in river/lake water`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: s.x, y: 0, z: s.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `Expected driving route to ${s.name}`);
  }

  // 3. Frostpeak Mountain route passes tunnel, Port Royale route crosses bridge, and alpine peak reaches > 350m
  const frostpeakRoute = globalGPSManager.calculateRoute(
    { x: 0, y: 0, z: 14 },
    { x: -11400, y: 0, z: -8900 },
    'driving'
  );
  assert.equal(frostpeakRoute.passesTunnel, true);
  assert.ok(frostpeakRoute.totalDistanceMeters > 10000);

  const portRoute = globalGPSManager.calculateRoute(
    { x: -6600, y: 0, z: 4600 },
    { x: -100, y: 0, z: 7400 },
    'driving'
  );
  assert.equal(portRoute.crossesBridge, true);

  assert.ok(ISLAND_GEOGRAPHY_AUDIT.maxElevationMeters >= 350);
  assert.ok(sampleBiomeAndHeight(-11400, -9400).height >= 260);
  // 4. groundHeightAt transitions smoothly from Vice Bay origin out into streaming terrain
  assert.equal(groundHeightAt(0, 14), 0);
  const blendDelta = Math.abs(groundHeightAt(-259, 0) - groundHeightAt(-261, 0));
  assert.ok(blendDelta < 2.0, `Expected smooth terrain blend at r=260m, got delta=${blendDelta}`);

  // 5. Phase 2 Transportation Hierarchy: all 7 road types exist and cover intercity routes
  const requiredRoadTypes: IslandRoadType[] = [
    'highway',
    'main',
    'residential',
    'rural',
    'mountain',
    'bridge',
    'tunnel',
  ];
  for (const rt of requiredRoadTypes) {
    assert.ok(
      ROAD_GRAPH_EDGES.some((e) => e.roadType === rt),
      `Expected ROAD_GRAPH_EDGES to include roadType '${rt}'`
    );
  }

  // 6. Island Railway Network links Port Royale, Vice Bay, Ironridge, Metrovale, Airport, and Western Frontier on dry land
  assert.ok(ISLAND_RAILWAY_LINES.length >= 3);
  for (const rail of ISLAND_RAILWAY_LINES) {
    assert.ok(rail.points.length >= 4);
    for (const pt of rail.points) {
      assert.equal(isPointOnIslandLand(pt.x, pt.z), true, `Railway ${rail.name} point must be on land`);
    }
  }
  assert.ok(
    ISLAND_RAILWAY_LINES[0].points.some((p) => Math.hypot(p.x - -100, p.z - 7400) < 10) &&
      ISLAND_RAILWAY_LINES[0].points.some((p) => Math.hypot(p.x - -1100, p.z - -3300) < 10) &&
      ISLAND_RAILWAY_LINES[0].points.some((p) => Math.hypot(p.x - -2400, p.z - -5400) < 10)
  );
  assert.ok(
    ISLAND_RAILWAY_LINES[1].points.some((p) => Math.hypot(p.x - -17400, p.z - -2400) < 10)
  );

  // 7. Rivers & Lakes carved cleanly into terrain and descend downstream
  assert.ok(ISLAND_RIVERS.length >= 4);
  assert.equal(sampleWaterBodyAt(ZENITH_LAKE_SPEC.cx, ZENITH_LAKE_SPEC.cz).inWater, true);
  assert.equal(sampleWaterBodyAt(LAKEWOOD_BASIN_SPEC.cx, LAKEWOOD_BASIN_SPEC.cz).inWater, true);
  for (const river of ISLAND_RIVERS) {
    const first = river.points[0];
    const last = river.points[river.points.length - 1];
    assert.ok(first.waterSurfaceY > last.waterSurfaceY, `Expected ${river.name} to descend downstream`);
    assert.equal(sampleWaterBodyAt(first.x, first.z).inWater, true);
  }

  // 8. Frostpeak Switchback Mountain Pass follows smoothed terrain profile without vertical cliff jumps
  const fpPassIds = [
    'hwy_frostpeak__hwy_fp_pass_hairpin_w',
    'hwy_fp_pass_hairpin_w__hwy_fp_pass_upper',
    'hwy_fp_pass_upper__hwy_fp_pass_lower_w',
    'hwy_fp_pass_lower_w__hwy_fp_pass_mid',
    'hwy_fp_pass_mid__hwy_fp_gorge_bridge',
    'hwy_fp_gorge_bridge__hwy_zenith_west_shore',
    'hwy_zenith_west_shore__hwy_zenith_lake',
  ];
  for (const passSegId of fpPassIds) {
    const fpRoad = ISLAND_HIGHWAY_SEGMENTS.find((s) => s.id === passSegId);
    assert.ok(fpRoad, `Expected Frostpeak Switchback Mountain Pass highway segment: ${passSegId}`);
    const distFp = Math.hypot(fpRoad.bx - fpRoad.ax, fpRoad.bz - fpRoad.az);
    const steps = Math.max(10, Math.round(distFp / 100));
    let prevH = groundHeightAt(fpRoad.ax, fpRoad.az);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = fpRoad.ax + (fpRoad.bx - fpRoad.ax) * t;
      const z = fpRoad.az + (fpRoad.bz - fpRoad.az) * t;
      const h = groundHeightAt(x, z);
      assert.ok(
        Math.abs(h - prevH) < 18,
        `Expected smooth elevation along Frostpeak pass (${passSegId}) at step ${i}/${steps}, delta=${Math.abs(h - prevH).toFixed(2)}m`
      );
      prevH = h;
    }
  }
});

test('Phase 1 Foundation: wetlands/grasslands biomes, full road segment metadata, flush Frostpeak & settlement elevation, and chunk-boundary persistence', () => {
  // 1. Sample across the 2,050+ km² island to verify rich natural biome diversity including wetlands & grasslands
  const biomeCounts = new Map<string, number>();
  for (let x = -50000; x <= 6000; x += 1000) {
    for (let z = -26000; z <= 26000; z += 1000) {
      const sample = sampleBiomeAndHeight(x, z);
      biomeCounts.set(sample.biome, (biomeCounts.get(sample.biome) ?? 0) + 1);
    }
  }
  const requiredBiomes = [
    'ocean',
    'beach',
    'wetland',
    'grassland',
    'farmland',
    'forest',
    'highland',
    'alpine_rock',
    'alpine_snow',
    'river_lake',
  ];
  for (const b of requiredBiomes) {
    assert.ok(
      (biomeCounts.get(b) ?? 0) > 0,
      `Expected natural biome '${b}' to occur across the 2,050+ km² island`
    );
  }

  // 2. Every intercity road segment carries full Phase 1 graph metadata
  assert.ok(ISLAND_HIGHWAY_SEGMENTS.length >= 25);
  for (const seg of ISLAND_HIGHWAY_SEGMENTS) {
    assert.ok(seg.id.length > 0);
    assert.ok(seg.width >= 20, `Expected road ${seg.id} width >= 20m, got ${seg.width}`);
    assert.ok(
      seg.speedLimitKmh >= 50 && seg.speedLimitKmh <= 120,
      `Expected valid speed limit for ${seg.id}, got ${seg.speedLimitKmh}`
    );
    assert.ok(
      seg.connectedRoadIds.length >= 1,
      `Expected road ${seg.id} to connect to at least one neighboring road segment`
    );
  }

  // 3. Frostpeak (-11400, -8900) and all 25 settlements sit 100% flush with surrounding 20 m terrain (no underground pit!)
  for (const s of ISLAND_SETTLEMENTS) {
    const centerH = groundHeightAt(s.x, s.z);
    for (let deg = 0; deg < 360; deg += 45) {
      const rad = (deg * Math.PI) / 180;
      const ringH = groundHeightAt(s.x + Math.cos(rad) * 20, s.z + Math.sin(rad) * 20);
      const delta = Math.abs(ringH - centerH);
      assert.ok(
        delta < 3.5,
        `Settlement ${s.name} at (${s.x}, ${s.z}) has abrupt elevation cliff (${delta.toFixed(2)}m) at ${deg}°`
      );
    }
  }

  // 4. Crossing 512m chunk boundaries preserves exact continuous world coordinates and smooth terrain height
  const chunkBoundaryX = 512;
  const hLeft = groundHeightAt(chunkBoundaryX - 0.25, -400);
  const hRight = groundHeightAt(chunkBoundaryX + 0.25, -400);
  assert.ok(
    Math.abs(hRight - hLeft) < 0.35,
    `Expected seamless height across 512m chunk seam, got delta=${Math.abs(hRight - hLeft).toFixed(3)}m`
  );
});

test('Camera ground-clamping and ray marching prevents clipping beneath steep slopes', () => {
  const camManager = new CameraManager();

  // Test 1: Frostpeak mountain slope at (-11400, -8900)
  const mountainX = -11400;
  const mountainZ = -8900;
  const mountainFloor = groundHeightAt(mountainX, mountainZ);
  assert.ok(mountainFloor >= 390, `Expected mountain summit elevation ~395m, got ${mountainFloor}`);

  // Character camera look-up where pitch might otherwise pull camera below ground
  const charPose = camManager.characterCamera.computePose({
    actorPos: { x: mountainX, y: mountainFloor, z: mountainZ },
    camYaw: 0,
    camPitch: -0.65, // looking steeply up, pitching camera down
    moveSpeed: 0,
    isSprinting: false,
    grounded: true,
    isSwimming: false,
  });
  const camFloor = groundHeightAt(charPose.position.x, charPose.position.z);
  assert.ok(
    charPose.position.y >= camFloor + 0.54,
    `Expected camera Y (${charPose.position.y}) to be safely above terrain floor (${camFloor})`
  );

  // Test 2: Vehicle camera on steep terrain
  const vehPose = camManager.vehicleCamera.computePose({
    carPos: { x: mountainX, y: mountainFloor, z: mountainZ },
    carHeading: 0,
    carSpeed: 10,
    camYaw: Math.PI * 0.5,
    camPitch: -0.5,
    perspective: 'chase',
    category: 'Sports Car',
  });
  const vehCamFloor = groundHeightAt(vehPose.position.x, vehPose.position.z);
  assert.ok(
    vehPose.position.y >= vehCamFloor + 0.64,
    `Expected vehicle camera Y (${vehPose.position.y}) to be safely above terrain floor (${vehCamFloor})`
  );

  // Test 3: CameraCollisionController occlusion ray marching
  const occ = camManager.collisionController.resolveCameraWallOcclusion(
    { x: mountainX, y: mountainFloor + 1.45, z: mountainZ },
    { x: mountainX, y: mountainFloor - 5.0, z: mountainZ + 6 }, // desired pos below ground
    [],
    null
  );
  const occGround = groundHeightAt(occ.position.x, occ.position.z);
  assert.ok(
    occ.position.y >= occGround + 0.54,
    `Expected occluded camera Y (${occ.position.y}) to be clamped above ground (${occGround})`
  );
  assert.equal(occ.pulledIn, true);
});

test('CharacterPhysicsController smooth slope descent snaps grounded state without jitter', () => {
  const charCtrl = new CharacterPhysicsController();
  const surfaceMgr = new SurfacePhysicsManager();
  const waterMgr = new WaterPhysicsManager();

  // Character walking downhill in Sunridge (-80, 90)
  const initialFloor = groundHeightAt(-80, 90);
  const actor = { x: -80, y: initialFloor, z: 90, vy: 0, heading: 0, grounded: true };

  // Step: Walk forward down the slope
  const res = charCtrl.stepCharacter({
    actor,
    desiredVx: 5,
    desiredVz: 0,
    jumpJustPressed: false,
    jumpMultiplier: 1,
    coyoteTimer: 0.1,
    buildings: VICE_BAY_BUILDINGS,
    surfaceMgr,
    waterMgr,
    weather: 'clear',
    season: 'summer',
    dt: 1 / 60,
  });

  const currentFloor = groundHeightAt(actor.x, actor.z);
  assert.equal(actor.grounded, true, 'Expected actor to remain grounded while walking down slope');
  assert.equal(actor.y, currentFloor, 'Expected actor Y to snap cleanly to current slope floor');
  assert.equal(res.isSwimming, false);
});

test('TerrainChunkManager streams LOD 0-1 road ribbons and renders 3D landmarks for all 25 settlements', () => {
  const scene = new THREE.Scene();
  const terrainMgr = new TerrainChunkManager(scene);

  // Update chunks at Frostpeak Mountains (-11400, -8900)
  const stats = terrainMgr.update(-11400, -8900, false, 0);
  assert.ok(stats.loadedChunksCount >= 1, `Expected loaded chunks around Frostpeak, got ${stats.loadedChunksCount}`);
  assert.ok(stats.playerBiome === 'road' || stats.playerBiome === 'alpine_snow');
  assert.ok(stats.playerElevationM >= 390);

  // Verify settlement landmarks exist across all 25 settlements
  assert.equal(ISLAND_SETTLEMENTS.length, 25);
  for (const s of ISLAND_SETTLEMENTS) {
    assert.ok(typeof s.name === 'string');
    assert.ok(typeof s.x === 'number');
    assert.ok(typeof s.z === 'number');
    assert.ok(typeof s.targetElevation === 'number');
  }
});

import { runPhase2WorldConnectivityAudit } from '../world/viceBayChecklist';
import {
  NPCSystemManager,
  getNPCSimulationLevel,
  getNPCConversationOptions,
} from '../npcs/NPCSystem';
import {
  VICE_BAY_SHOP_ZONES,
} from '../shops/shopCatalog';
import {
  LivingCityManager,
  getTrafficDensityMultiplier,
} from '../npcs/livingCityManager';
import {
  getBusScheduleInfo,
} from '../world/viceBayInteractions';

test('Phase 2 World Connectivity Audit & Phase 3 Vice Bay City Audit pass 100% of validation requirements', () => {
  // 1. Phase 2: All 25 settlements connected, 0 unbridged water hits, drivable tunnel/mountain grades, and 5 representative cross-island routes
  const phase2Report = runPhase2WorldConnectivityAudit();
  assert.equal(phase2Report.settlements.length, 25);
  assert.equal(phase2Report.allSettlementsConnected, true, 'All 25 settlements must be connected and verified');
  assert.equal(
    phase2Report.zeroUnbridgedWaterCrossings,
    true,
    `Expected zero unbridged water hits across road segments, found: ${JSON.stringify(
      phase2Report.roadSegments.filter((r) => r.unbridgedWaterHits > 0)
    )}`
  );
  assert.equal(
    phase2Report.allGradesWithinLimits,
    true,
    `Expected all road segment grades <= 24%, found: ${JSON.stringify(
      phase2Report.roadSegments.filter((r) => r.maxGradePct > 24)
    )}`
  );
  assert.equal(phase2Report.allCollisionSurfacesValid, true, 'All road segments must have valid collision surfaces');
  assert.equal(phase2Report.representativeRoutes.length, 5);
  assert.ok(phase2Report.representativeRoutes.every((r) => r.verified));
  assert.equal(phase2Report.allPassed, true);

  // 2. Phase 3: Vice Bay City complete playable city development (12 enterable unlocked buildings, 5000+ skyline, 16 living NPCs, transit loop)
  const phase3Report = runViceBayPhase1Audit();
  assert.equal(phase3Report.summary.totalBuildings, 12);
  assert.equal(phase3Report.summary.enterableBuildings, 12);
  assert.ok(phase3Report.summary.totalCityBuildings >= 5000);
  assert.ok(phase3Report.summary.totalLivingNpcs >= 16);
  assert.equal(phase3Report.remainingBugs.length, 0, `Unexpected bugs: ${phase3Report.remainingBugs.join('; ')}`);
  assert.equal(phase3Report.summary.allPassed, true);

  // Confirm all 12 Vice Bay core buildings are unlocked from the start (no decorative/locked doors)
  for (const b of VICE_BAY_CORE_BUILDINGS) {
    assert.equal(b.enterable, true, `Expected ${b.name} to be enterable`);
    assert.equal(b.initiallyUnlocked, true, `Expected ${b.name} to be initiallyUnlocked`);
  }
});

test('Phase 4 Advanced NPC Population: 16 named Vice Bay citizens, 4-tier simulation LOD, doorway entry/exit, and multi-topic dialogue', () => {
  assert.equal(VICE_BAY_CITIZENS.length, 16);

  // Verify 4 distance simulation levels
  assert.equal(getNPCSimulationLevel(25), 'nearby_full');
  assert.equal(getNPCSimulationLevel(120), 'medium_nav');
  assert.equal(getNPCSimulationLevel(340), 'distant_schedule');
  assert.equal(getNPCSimulationLevel(680), 'unloaded_state');

  // Verify every citizen has age, ageGroup, occupation, workplace, homeLocation, familyTies, 24h schedule, and 4 conversation topics
  for (const citizen of VICE_BAY_CITIZENS) {
    assert.ok((citizen.age ?? 0) >= 18 && (citizen.age ?? 0) <= 85, `Invalid age for ${citizen.name}`);
    assert.ok(
      citizen.ageGroup === 'Young Adult' || citizen.ageGroup === 'Adult' || citizen.ageGroup === 'Senior',
      `Invalid ageGroup for ${citizen.name}`
    );
    assert.ok(typeof citizen.familyTies === 'string' && citizen.familyTies.length > 5, `Missing familyTies for ${citizen.name}`);
    assert.ok(citizen.schedule.length >= 4);

    const options = getNPCConversationOptions(citizen);
    assert.equal(options.length, 4);
    assert.deepEqual(
      options.map((o) => o.topic),
      ['work', 'social', 'district', 'service']
    );
  }

  // Instantiate NPCSystemManager in a headless Three.js scene and verify simulation & conversation selection
  const scene = new THREE.Scene();
  const npcSystem = new NPCSystemManager(scene);
  npcSystem.update(0.5, 11.0, 'clear', 0, 14, true);

  const states = npcSystem.npcs;
  assert.equal(states.length, 16);
  // At hour 11:00 near (0, 14), multiple NPCs are inside buildings and multiple are in nearby_full tier
  assert.ok(states.some((s) => s.simulationLevel === 'nearby_full'));
  assert.ok(states.some((s) => s.isInsideBuilding));

  // Verify multi-option conversation selection returns reward deltas for service topic
  const collabResult = npcSystem.selectConversationOption('npc_elena_vance', 'npc_elena_vance_service');
  assert.ok(collabResult !== null);
  assert.equal(collabResult?.creditDelta, 50);
  assert.equal(collabResult?.relationshipScore, 55);
  assert.ok(collabResult!.line.includes('Vice Bay'));
});

test('Phase 4 Functional Businesses, Multi-Class Traffic Simulation & Route 101 Public Transport', () => {
  // 1. Verify Vice Bay business zones and opening hours (6 core + 3 metro landmarks)
  assert.ok(VICE_BAY_SHOP_ZONES.length >= 6);
  for (const zone of VICE_BAY_SHOP_ZONES) {
    const midDayStatus = isShopOpenAtHour(zone.id, 13.0);
    assert.equal(midDayStatus.isOpen, true, `Expected ${zone.shopName} to be open at 13:00`);
    assert.ok(midDayStatus.hoursLabel.length > 3);
  }

  // 2. Verify all shop catalog items cover supermarket, restaurant/café, clothing, vehicle upgrades, hotel, and entertainment
  assert.ok(SHOP_CATALOG.length >= 14);
  const categories = new Set(SHOP_CATALOG.map((i) => i.category));
  assert.ok(categories.has('Supermarket & Groceries'));
  assert.ok(categories.has('Café & Boosts'));
  assert.ok(categories.has('Apparel & Gear'));
  assert.ok(categories.has('Vehicle Upgrades'));
  assert.ok(categories.has('Hotel & Hospitality'));
  assert.ok(categories.has('Entertainment & Venues'));

  // 3. Verify LivingCityManager multi-class traffic fleet & time-of-day density modulation
  const scene = new THREE.Scene();
  const trafficMgr = new LivingCityManager(scene);
  const peakSummary = trafficMgr.getTrafficFleetSummary(8.5);
  const lateNightSummary = trafficMgr.getTrafficFleetSummary(2.0);

  assert.ok(peakSummary.totalVehicles >= 10);
  assert.ok(peakSummary.classCounts.car >= 2);
  assert.ok(peakSummary.classCounts.bus >= 1);
  assert.ok(peakSummary.classCounts.taxi >= 1);
  assert.ok(peakSummary.classCounts.delivery_van >= 1);
  assert.ok(peakSummary.classCounts.motorcycle >= 1);
  assert.ok(peakSummary.classCounts.municipal_service >= 1);
  assert.equal(peakSummary.classCounts.emergency_response, 3);
  assert.ok(
    getTrafficDensityMultiplier(8.5).densityFactor > getTrafficDensityMultiplier(2.0).densityFactor,
    'Peak commute traffic density must exceed late-night density'
  );
  assert.notEqual(peakSummary.periodLabel, lateNightSummary.periodLabel);

  // Advance traffic simulation through green and red phases
  trafficMgr.update(1.0, 0, 14, 14.0);
  assert.equal(trafficMgr.nsSignalState, 'green');
  trafficMgr.update(15.0, 0, 14, 14.0);
  assert.equal(trafficMgr.nsSignalState, 'red');

  // 4. Verify Route 101/102 Coastal Transit bus schedules across all Vice Bay bus stops
  assert.ok(VICE_BAY_BUS_STOPS.length >= 4);
  for (const stop of VICE_BAY_BUS_STOPS) {
    const peakSched = getBusScheduleInfo(stop.id, 8.5);
    const offPeakSched = getBusScheduleInfo(stop.id, 22.0);
    assert.ok(peakSched !== null);
    assert.ok(offPeakSched !== null);
    assert.equal(peakSched.headwayMinutes, 6);
    assert.equal(offPeakSched.headwayMinutes, 12);
    assert.ok(peakSched.nextArrivalMinutes >= 1 && peakSched.nextArrivalMinutes <= 6);
  }
});

import {
  REQUIRED_16_VEHICLE_CATEGORIES,
  VEHICLE_PAINT_SWATCHES,
  VEHICLE_WHEEL_OPTIONS,
  PERFORMANCE_UPGRADE_STAGES,
  createPristineDamageState,
  getOverallVehicleCondition,
  applyVehicleImpactDamage,
  calculateVehicleRepairCost,
  getDamagePerformanceMultipliers,
  getCustomizedVehicleEffectiveStats,
  getVehicleSimulationTier,
  createInitialPersistentVehicleFleet,
  updatePersistentFleetTiers,
  syncVehicleStateInPersistentFleet,
  getIslandTransportOptions,
} from '../vehicles/vehicleEcosystem';
import { VEHICLE_CATEGORY_PROFILES } from './PhysicsEngine';
import { VEHICLE_CAMERA_CONFIGS } from '../camera/CameraManager';

test('Phase 5 Vehicle Categories, Realistic Driving Physics, 3D Interiors, Hinged Doors & Cockpit Camera', () => {
  // 1. All 16 required vehicle categories exist in GARAGE_VEHICLES, physics profiles, and camera configs
  assert.equal(REQUIRED_16_VEHICLE_CATEGORIES.length, 16);
  for (const cat of REQUIRED_16_VEHICLE_CATEGORIES) {
    const spec = GARAGE_VEHICLES.find((v) => v.category === cat);
    assert.ok(spec, `Expected GARAGE_VEHICLES to include a playable vehicle for category '${cat}'`);
    assert.ok((spec!.lengthM ?? 0) > 1.5 && (spec!.widthM ?? 0) > 0.7 && (spec!.heightM ?? 0) > 0.9);
    assert.ok(VEHICLE_CATEGORY_PROFILES[cat], `Expected physics profile for category '${cat}'`);
    assert.ok(VEHICLE_CAMERA_CONFIGS[cat], `Expected camera config for category '${cat}'`);
  }

  // 2. 3D Vehicle rig provides functional driver/passenger interior, rotating steering wheel, and working left/right doors
  const carRig = createSportsCarRig('#ef4444', '#38bdf8', true);
  assert.equal(carRig.interiorGroup.visible, true);

  // Door swing animation on entry/exit
  carRig.setDoorOpenAmount(0);
  assert.equal(Math.abs(carRig.leftDoorPivot.rotation.y), 0);
  assert.equal(Math.abs(carRig.rightDoorPivot.rotation.y), 0);
  carRig.setDoorOpenAmount(1.0);
  assert.ok(carRig.leftDoorPivot.rotation.y > 0.8, 'Expected left door hinge to swing open outward');
  assert.ok(carRig.rightDoorPivot.rotation.y < -0.8, 'Expected right door hinge to swing open outward');

  // Steering wheel rotation inside cockpit
  carRig.setSteeringAngle(0.45);
  assert.ok(Math.abs(carRig.steeringWheelPivot.rotation.z) > 0.8, 'Expected 3D steering wheel to rotate with steer angle');

  // Apply all 16 categories, 5 wheel styles, and damage visuals cleanly
  for (const cat of REQUIRED_16_VEHICLE_CATEGORIES) {
    carRig.applyVehicleCategory(cat, '#2563eb', '#38bdf8');
    if (cat === 'Boat') {
      assert.equal(carRig.watercraftGroup.visible, true);
    } else {
      assert.equal(carRig.watercraftGroup.visible, false);
    }
  }
  for (const wOpt of VEHICLE_WHEEL_OPTIONS) {
    carRig.applyWheelStyle(wOpt.style);
  }

  // 3. First-person cockpit camera & third-person driving cameras
  const camMgr = new CameraManager();
  const chasePose = camMgr.vehicleCamera.computePose({
    carPos: { x: 0, y: 0, z: 10 },
    carHeading: 0,
    carSpeed: 18,
    camYaw: 0,
    camPitch: 0.15,
    perspective: 'chase',
    category: 'Supercar',
  });
  const cockpitPose = camMgr.vehicleCamera.computePose({
    carPos: { x: 0, y: 0, z: 10 },
    carHeading: 0,
    carSpeed: 18,
    camYaw: 0,
    camPitch: 0.05,
    perspective: 'cockpit',
    category: 'Supercar',
  });
  assert.ok(
    Math.hypot(cockpitPose.position.x - 0, cockpitPose.position.z - 10) < 1.5,
    'Cockpit camera must be positioned inside the vehicle cabin near driver seat'
  );
  assert.ok(
    Math.hypot(chasePose.position.x - 0, chasePose.position.z - 10) > 4.0,
    'Chase camera must follow behind the vehicle'
  );

  // 4. Realistic driving physics: speed-dependent steering & off-road traction difference
  const vehPhys = new VehiclePhysicsManager();
  const surfaceMgr = new SurfacePhysicsManager();
  const asphalt = surfaceMgr.getSurfaceAt(0, 10, 'clear', 'summer');
  const supercarSpec = GARAGE_VEHICLES.find((v) => v.category === 'Supercar')!;
  const offroadSpec = GARAGE_VEHICLES.find((v) => v.category === 'Off-Road Vehicle')!;

  const lowSpeedCar = {
    x: 0,
    y: 0,
    z: -40,
    heading: 0,
    speed: 5,
    steerAngle: 0,
    wheelRotation: 0,
  };
  const highSpeedCar = { ...lowSpeedCar, speed: 55 };

  vehPhys.stepVehicle({
    car: lowSpeedCar,
    spec: supercarSpec,
    forwardInput: 0,
    steerInput: 1,
    isBraking: false,
    weatherTraction: 1,
    seasonTraction: 1,
    inventorySpeedMult: 1,
    inventoryWetBonus: 0,
    surface: asphalt,
    buildings: [],
    dt: 0.1,
  });
  vehPhys.stepVehicle({
    car: highSpeedCar,
    spec: supercarSpec,
    forwardInput: 0,
    steerInput: 1,
    isBraking: false,
    weatherTraction: 1,
    seasonTraction: 1,
    inventorySpeedMult: 1,
    inventoryWetBonus: 0,
    surface: asphalt,
    buildings: [],
    dt: 0.1,
  });
  assert.ok(
    Math.abs(lowSpeedCar.steerAngle) > Math.abs(highSpeedCar.steerAngle),
    'High-speed steering angle must be damped compared to low-speed steering for stability'
  );
  assert.ok(
    (VEHICLE_CATEGORY_PROFILES['Off-Road Vehicle'].offRoadTractionBonus ?? 0) >
      (VEHICLE_CATEGORY_PROFILES['Supercar'].offRoadTractionBonus ?? 0),
    'Off-Road Vehicle must have superior off-road traction bonus over Supercar'
  );
  assert.ok(offroadSpec.handling >= 8.0);
});

test('Phase 5 Vehicle Persistence Across Fast Travel, Chunk Unloading, Building Entry & Distance Tiers', () => {
  // 1. Verify distance-based simulation tiers
  assert.equal(getVehicleSimulationTier(30), 'nearby_full');
  assert.equal(getVehicleSimulationTier(180), 'medium_sim');
  assert.equal(getVehicleSimulationTier(520), 'distant_lod');
  assert.equal(getVehicleSimulationTier(4500), 'unloaded_persistent');

  // 2. Initialize persistent fleet across all 17 parked bays (covering all 16 categories)
  const initialFleet = createInitialPersistentVehicleFleet(0, 14);
  assert.equal(initialFleet.length, 17);

  // Move player inside a building or change camera, then park a custom-painted vehicle at a custom coordinate
  const customDamage = applyVehicleImpactDamage(createPristineDamageState(), 18);
  const customLook = {
    paintHex: '#eab308',
    accentHex: '#38bdf8',
    wheelStyle: 'Off-Road Beadlock' as const,
    engineStage: 2 as const,
    brakeStage: 1 as const,
    suspensionStage: 2 as const,
    tireStage: 1 as const,
  };

  const afterParking = syncVehicleStateInPersistentFleet(initialFleet, 'kamacho_trail_4x4', {
    x: -142.5,
    y: 0,
    z: 88.25,
    heading: 1.23,
    fuelPercent: 74,
    damage: customDamage,
    customization: customLook,
    occupiedByPlayer: false,
    ownedByPlayer: true,
  });

  // 3. Player fast-travels 15 km away to Frostpeak Mountains (-11400, -8900) where Vice Bay chunks unload
  const atFrostpeak = updatePersistentFleetTiers(afterParking, -11400, -8900);
  assert.equal(atFrostpeak.length, 17, 'No vehicle may ever be deleted when chunks unload');
  const remoteKamacho = atFrostpeak.find((r) => r.specId === 'kamacho_trail_4x4')!;
  assert.equal(remoteKamacho.simulationTier, 'unloaded_persistent');
  assert.equal(remoteKamacho.x, -142.5);
  assert.equal(remoteKamacho.z, 88.25);
  assert.equal(remoteKamacho.heading, 1.23);
  assert.equal(remoteKamacho.fuelPercent, 74);
  assert.equal(remoteKamacho.damage.bodyCondition, customDamage.bodyCondition);
  assert.equal(remoteKamacho.customization.paintHex, '#eab308');

  // 4. Player returns to Vice Bay near (-140, 88) — vehicle smoothly promotes back to nearby_full at exact coordinates
  const backInViceBay = updatePersistentFleetTiers(atFrostpeak, -140, 88);
  const restoredKamacho = backInViceBay.find((r) => r.specId === 'kamacho_trail_4x4')!;
  assert.equal(restoredKamacho.simulationTier, 'nearby_full');
  assert.equal(restoredKamacho.x, -142.5);
  assert.equal(restoredKamacho.z, 88.25);
  assert.equal(restoredKamacho.customization.wheelStyle, 'Off-Road Beadlock');
});

test('Phase 5 Non-Graphic Damage, Customization Upgrades & 25-Settlement Island Transportation Network', () => {
  // 1. Non-graphic 4-part damage & dynamic repair cost calculation
  const pristine = createPristineDamageState();
  assert.equal(getOverallVehicleCondition(pristine), 100);
  assert.equal(calculateVehicleRepairCost(pristine, 100), 0);

  const damaged = applyVehicleImpactDamage(pristine, 24);
  assert.ok(damaged.bodyCondition < 100);
  assert.ok(damaged.paintCondition < 100);
  assert.ok(damaged.engineCondition < 100);
  assert.ok(damaged.tireCondition < 100);
  assert.ok(getOverallVehicleCondition(damaged) < 90);

  const dmgMult = getDamagePerformanceMultipliers(damaged);
  assert.ok(dmgMult.topSpeedMultiplier < 1.0 && dmgMult.powerMultiplier < 1.0 && dmgMult.gripMultiplier < 1.0);

  const repairCost = calculateVehicleRepairCost(damaged, 62000);
  assert.ok(repairCost >= 60, `Expected positive repair & refuel cost, got ${repairCost}`);

  // 2. Customization swatches, wheels & Stage 3 performance upgrades
  assert.equal(VEHICLE_PAINT_SWATCHES.length, 12);
  assert.equal(VEHICLE_WHEEL_OPTIONS.length, 5);
  assert.equal(PERFORMANCE_UPGRADE_STAGES.length, 4);

  const sedanSpec = GARAGE_VEHICLES.find((v) => v.category === 'Sedan')!;
  const stockStats = getCustomizedVehicleEffectiveStats(
    sedanSpec,
    {
      paintHex: sedanSpec.colorHex,
      accentHex: sedanSpec.accentHex,
      wheelStyle: 'Stock Alloy',
      engineStage: 0,
      brakeStage: 0,
      suspensionStage: 0,
      tireStage: 0,
    },
    pristine
  );
  const stage3Stats = getCustomizedVehicleEffectiveStats(
    sedanSpec,
    {
      paintHex: '#10b981',
      accentHex: '#38bdf8',
      wheelStyle: 'Forged Carbon',
      engineStage: 3,
      brakeStage: 3,
      suspensionStage: 3,
      tireStage: 3,
    },
    pristine
  );
  assert.ok(stage3Stats.topSpeedKmh > stockStats.topSpeedKmh);
  assert.ok(stage3Stats.acceleration > stockStats.acceleration);
  assert.ok(stage3Stats.handling > stockStats.handling);
  assert.ok(stage3Stats.gripMultiplier > stockStats.gripMultiplier);

  // 3. Island-wide 25-settlement transportation network (Bus, Taxi, Airport, Harbor Boat)
  const busRoutes = getIslandTransportOptions(0, 14, 'bus');
  const taxiRoutes = getIslandTransportOptions(0, 14, 'taxi');
  const airportRoutes = getIslandTransportOptions(0, 14, 'airport');
  const boatRoutes = getIslandTransportOptions(0, 14, 'harbor_boat');

  assert.equal(busRoutes.length, 25, 'Intercity Bus network must connect all 25 island settlements');
  assert.equal(taxiRoutes.length, 25, 'Vice Bay Yellow Cab network must serve all 25 island settlements');
  assert.ok(airportRoutes.length >= 6, 'Airport Shuttle / Flight network must connect major regional hubs');
  assert.ok(boatRoutes.length >= 7, 'Harbor & Coastal Water Taxi must connect all coastal/lake settlements');
});

import {
  INTERIOR_FURNITURE_CATALOG,
  PHASE6_PROPERTY_DATABASE,
  REAL_ESTATE_TENANT_NPCS,
  REQUIRED_11_PROPERTY_CATEGORIES,
  RESIDENCE_STORAGE_ITEMS,
  RESIDENCE_WARDROBE_OUTFITS,
  calculateCommercialProfitAndLoss,
  calculatePropertyResaleValue,
  createDefaultCommercialOperation,
  filterWorldProperties,
  runScheduledEconomicSettlement,
} from '../economy/PropertySystem';
import { REAL_ESTATE_ECONOMY_NPCS } from '../npcs/NPCSystem';
import { REAL_ESTATE_AND_RESIDENCE_INTERACTABLES } from '../world/viceBayInteractions';
import { useGameStore } from '../../stores/useGameStore';

test('Phase 6 Property Database covers all 11 categories, 3D references, filters, and Real Estate NPCs', () => {
  // 1. All 11 required property categories exist in PHASE6_PROPERTY_DATABASE
  assert.equal(REQUIRED_11_PROPERTY_CATEGORIES.length, 11);
  assert.ok(PHASE6_PROPERTY_DATABASE.length >= 12);
  for (const cat of REQUIRED_11_PROPERTY_CATEGORIES) {
    const match = PHASE6_PROPERTY_DATABASE.find((p) => p.category === cat);
    assert.ok(match, `Expected PHASE6_PROPERTY_DATABASE to contain category '${cat}'`);
    assert.ok(match!.id.length > 0 && match!.buildingId.length > 0);
    assert.ok(match!.purchasePrice > 0 && match!.dailyMaintenanceCost > 0);
    assert.ok(match!.facilities.length >= 2);
  }

  // 2. Property search & filters (category, zone, maxPrice, ownership, query)
  const hotels = filterWorldProperties(PHASE6_PROPERTY_DATABASE, [], {}, { category: 'Hotel' });
  assert.equal(hotels.length, 1);
  assert.equal(hotels[0].category, 'Hotel');

  const budgetUnder30k = filterWorldProperties(PHASE6_PROPERTY_DATABASE, [], {}, { maxPrice: 30000 });
  assert.ok(budgetUnder30k.length >= 2);
  assert.ok(budgetUnder30k.every((p) => p.purchasePrice <= 30000));

  const ownedOnly = filterWorldProperties(
    PHASE6_PROPERTY_DATABASE,
    ['prop_veridian_lofts_suite'],
    {},
    { ownershipFilter: 'owned' }
  );
  assert.equal(ownedOnly.length, 1);
  assert.equal(ownedOnly[0].id, 'prop_veridian_lofts_suite');

  // 3. Real Estate NPCs cover all 5 required economic roles & 3D interactables include office + 12 signs + interior living
  assert.equal(REAL_ESTATE_ECONOMY_NPCS.length, 5);
  const roleNames = REAL_ESTATE_ECONOMY_NPCS.map((n) => n.occupation.toLowerCase()).join(' | ');
  assert.ok(roleNames.includes('real-estate agent'));
  assert.ok(roleNames.includes('property manager'));
  assert.ok(roleNames.includes('tenant'));
  assert.ok(roleNames.includes('maintenance'));
  assert.ok(roleNames.includes('business owner'));

  assert.ok(REAL_ESTATE_AND_RESIDENCE_INTERACTABLES.some((i) => i.type === 'real_estate_office'));
  assert.equal(
    REAL_ESTATE_AND_RESIDENCE_INTERACTABLES.filter((i) => i.type === 'for_sale_sign').length,
    PHASE6_PROPERTY_DATABASE.length
  );
  assert.ok(REAL_ESTATE_AND_RESIDENCE_INTERACTABLES.some((i) => i.type === 'residence_bed'));
  assert.ok(REAL_ESTATE_AND_RESIDENCE_INTERACTABLES.some((i) => i.type === 'residence_wardrobe'));
  assert.ok(REAL_ESTATE_AND_RESIDENCE_INTERACTABLES.some((i) => i.type === 'residence_safe'));
});

test('Phase 6 Purchase/Sale, Residence Living, Rental Economy, Commercial P&L, Banking & Save Persistence', async () => {
  const store = useGameStore.getState();

  // Seed ample bank balance for deterministic full-lifecycle testing
  useGameStore.setState({
    credits: 25000,
    bankBalance: 600000,
    ownedPropertyIds: ['prop_veridian_lofts_suite'],
    ownedBusinessIds: ['biz_vice_espresso'],
    viewedPropertyIds: [],
    rentalAgreements: {},
    propertyInteriorCustomizations: {},
    commercialOperations: {},
    propertyPurchaseHistory: [],
    economicDayNumber: 1,
    lastEconomicSettlementDay: 0,
    preferredResidenceId: 'prop_veridian_lofts_suite',
  });

  // 1. Visit property for viewing before purchasing
  useGameStore.getState().visitPropertyForViewing('prop_sunridge_rented_room');
  assert.ok(useGameStore.getState().viewedPropertyIds.includes('prop_sunridge_rented_room'));
  assert.ok(useGameStore.getState().pendingTeleportTarget !== null);

  // 2. Purchase property & prevent duplicate purchase
  const beforeNet = useGameStore.getState().credits + useGameStore.getState().bankBalance;
  const buyRes = useGameStore.getState().purchasePropertyPhase6('prop_sunridge_rented_room');
  assert.equal(buyRes.success, true);
  assert.ok(useGameStore.getState().ownedPropertyIds.includes('prop_sunridge_rented_room'));
  const afterBuyNet = useGameStore.getState().credits + useGameStore.getState().bankBalance;
  assert.equal(beforeNet - afterBuyNet, 16500);

  const dupRes = useGameStore.getState().purchasePropertyPhase6('prop_sunridge_rented_room');
  assert.equal(dupRes.success, false, 'Duplicate purchase of already-owned property must be blocked');

  // 3. Invalid / unaffordable purchase check
  useGameStore.setState({ credits: 100, bankBalance: 200 });
  const poorBuy = useGameStore.getState().purchasePropertyPhase6('prop_aethelgard_sky_penthouse');
  assert.equal(poorBuy.success, false, 'Unaffordable property purchase must be rejected');
  useGameStore.setState({ credits: 25000, bankBalance: 600000 });

  // 4. Personal residence interior access (owned allowed, unowned denied), outfit, safe, furniture, sleep
  const blockedEnter = useGameStore.getState().enterOwnedResidence('prop_aethelgard_sky_penthouse');
  assert.equal(blockedEnter.success, false, 'Entering unowned residence must be restricted');

  const okEnter = useGameStore.getState().enterOwnedResidence('prop_veridian_lofts_suite');
  assert.equal(okEnter.success, true);
  assert.ok(useGameStore.getState().insideBuildingName !== null);

  useGameStore.getState().equipResidenceOutfit(RESIDENCE_WARDROBE_OUTFITS[1].id);
  assert.equal(useGameStore.getState().activeOutfitId, RESIDENCE_WARDROBE_OUTFITS[1].id);

  const safeItemId = RESIDENCE_STORAGE_ITEMS[2].id;
  useGameStore.getState().toggleStorePersonalItem(safeItemId);
  assert.ok(useGameStore.getState().storedPersonalItemIds.includes(safeItemId));

  const sofaUpgrade = INTERIOR_FURNITURE_CATALOG.find((f) => f.id === 'furn_sofa_italian_cognac')!;
  const furnRes = useGameStore
    .getState()
    .customizePropertyInterior('prop_veridian_lofts_suite', sofaUpgrade.id);
  assert.equal(furnRes.success, true);
  assert.equal(
    useGameStore.getState().propertyInteriorCustomizations['prop_veridian_lofts_suite'].sofaId,
    sofaUpgrade.id
  );

  useGameStore.getState().setPreferredResidence('prop_sunridge_rented_room');
  assert.equal(useGameStore.getState().preferredResidenceId, 'prop_sunridge_rented_room');

  // 5. Purchase a commercial property, assign staff/hours/restock, and inspect live P&L
  const hotelProp = PHASE6_PROPERTY_DATABASE.find((p) => p.category === 'Hotel')!;
  const buyHotel = useGameStore.getState().purchasePropertyPhase6(hotelProp.id);
  assert.equal(buyHotel.success, true);
  useGameStore.getState().updateCommercialOperation(hotelProp.id, {
    assignedEmployees: 64,
    openingHoursMode: '24_7_operations',
  });
  const op =
    useGameStore.getState().commercialOperations[hotelProp.id] ??
    createDefaultCommercialOperation(hotelProp.id)!;
  const pnl = calculateCommercialProfitAndLoss(op, hotelProp.dailyMaintenanceCost);
  assert.ok(pnl.dailyGrossSales > pnl.dailyPayrollAndOperatingCost);
  assert.ok(pnl.dailyNetProfit > 0);

  // 6. Rental economy: assign tenant NPC & run scheduled daily settlement (with idempotency check)
  const leaseRes = useGameStore
    .getState()
    .assignTenantToProperty('prop_veridian_lofts_suite', REAL_ESTATE_TENANT_NPCS[0].id);
  assert.equal(leaseRes.success, true);
  assert.equal(
    useGameStore.getState().rentalAgreements['prop_veridian_lofts_suite'].tenantNpcId,
    REAL_ESTATE_TENANT_NPCS[0].id
  );

  const settle1 = runScheduledEconomicSettlement({
    dayNumber: 2,
    lastSettledDayNumber: 1,
    ownedPropertyIds: useGameStore.getState().ownedPropertyIds,
    ownedBusinessIds: useGameStore.getState().ownedBusinessIds,
    rentalAgreements: useGameStore.getState().rentalAgreements,
    commercialOperations: useGameStore.getState().commercialOperations,
    currentCredits: useGameStore.getState().credits,
    currentBankBalance: useGameStore.getState().bankBalance,
    timeOfDay: 9,
  });
  assert.ok(settle1 !== null);
  assert.ok(settle1!.rentalIncomeCollected > 0);
  assert.ok(settle1!.propertyMaintenancePaid > 0);
  assert.ok(settle1!.commercialGrossRevenue > 0);

  // Same-day settlement must return null (idempotent guard against double-paying)
  const settleDup = runScheduledEconomicSettlement({
    dayNumber: 2,
    lastSettledDayNumber: 2,
    ownedPropertyIds: useGameStore.getState().ownedPropertyIds,
    ownedBusinessIds: useGameStore.getState().ownedBusinessIds,
    rentalAgreements: useGameStore.getState().rentalAgreements,
    commercialOperations: useGameStore.getState().commercialOperations,
    currentCredits: useGameStore.getState().credits,
    currentBankBalance: useGameStore.getState().bankBalance,
    timeOfDay: 9,
  });
  assert.equal(settleDup, null, 'Scheduled economic settlement must not double-settle on the same day');

  // Sleep advances time and runs scheduled settlement
  const dayBeforeSleep = useGameStore.getState().economicDayNumber;
  useGameStore.getState().sleepAtResidence(8);
  assert.equal(useGameStore.getState().economicDayNumber, dayBeforeSleep + 1);
  assert.equal(useGameStore.getState().playerHealth, 100);

  // Restock commercial property back to 100%
  const restockRes = useGameStore.getState().restockCommercialBusiness(hotelProp.id);
  assert.equal(restockRes.success, true);
  assert.equal(useGameStore.getState().commercialOperations[hotelProp.id].stockLevelPercent, 100);

  // 7. Selling property refunds resale + furniture equity and removes ownership
  const bankBeforeSale = useGameStore.getState().bankBalance;
  const sunridgeProp = PHASE6_PROPERTY_DATABASE.find((p) => p.id === 'prop_sunridge_rented_room')!;
  const expectedResale = calculatePropertyResaleValue(sunridgeProp);
  const sellRes = useGameStore.getState().sellPropertyPhase6('prop_sunridge_rented_room');
  assert.equal(sellRes.success, true);
  assert.equal(useGameStore.getState().ownedPropertyIds.includes('prop_sunridge_rented_room'), false);
  assert.equal(useGameStore.getState().bankBalance, bankBeforeSale + expectedResale);

  // 8. Banking withdraw & deposit update wallet, bank, and ledger accurately
  const cashBeforeBankOps = useGameStore.getState().credits;
  const bankBeforeBankOps = useGameStore.getState().bankBalance;
  useGameStore.getState().withdrawFromBank(10000);
  assert.equal(useGameStore.getState().credits, cashBeforeBankOps + 10000);
  assert.equal(useGameStore.getState().bankBalance, bankBeforeBankOps - 10000);
  useGameStore.getState().depositToBank(4000);
  assert.equal(useGameStore.getState().credits, cashBeforeBankOps + 6000);
  assert.equal(useGameStore.getState().bankBalance, bankBeforeBankOps - 6000);

  // 9. Save & Load Persistence roundtrip restores Phase 6 state intact
  const savedBank = useGameStore.getState().bankBalance;
  const savedOwnedProps = [...useGameStore.getState().ownedPropertyIds];
  const savedOutfit = useGameStore.getState().activeOutfitId;
  await store.saveGameToStorage();

  // Mutate state to simulate fresh reload, then restore
  useGameStore.setState({
    bankBalance: 0,
    ownedPropertyIds: [],
    activeOutfitId: RESIDENCE_WARDROBE_OUTFITS[0].id,
    propertyInteriorCustomizations: {},
    rentalAgreements: {},
  });
  const loaded = await useGameStore.getState().loadGameFromStorage();
  assert.equal(loaded, true);
  assert.equal(useGameStore.getState().bankBalance, savedBank);
  assert.deepEqual(useGameStore.getState().ownedPropertyIds, savedOwnedProps);
  assert.equal(useGameStore.getState().activeOutfitId, savedOutfit);
  assert.equal(
    useGameStore.getState().propertyInteriorCustomizations['prop_veridian_lofts_suite']?.sofaId,
    sofaUpgrade.id
  );
  assert.equal(
    useGameStore.getState().rentalAgreements['prop_veridian_lofts_suite']?.tenantNpcId,
    REAL_ESTATE_TENANT_NPCS[0].id
  );
});

// =============================================================================
// PHASE 7 — COMPLETE STORY CAMPAIGN, 10 CHAPTERS, BRANCHING DIALOGUE & 16 ENDINGS
// =============================================================================
import {
  CELESTE_CAREER_MILESTONES,
  PLAYABLE_STORY_MISSIONS,
  STORY_CHARACTER_PROFILES,
  buildPlayableMissionFromWorldRecord,
  calculateChapterProgressSummary,
  calculateMissionProgressPercent,
  createInitialCampaignState,
  evaluateAll16CampaignEndings,
  evaluateMissionPrerequisites,
  getMissionStateForPlayer,
  getPlayableCampaignMission,
  resolveContextualDialogueLine,
} from '../missions/StoryCampaignEngine';

test('Phase 7 Story Campaign Structure: 10 exact chapters, 8 core cast, Celeste 5-stage career, 33 handcrafted missions across 9 categories & 11 regions, plus 1,200-mission hydration', () => {
  assert.equal(TEN_STORY_CHAPTERS.length, 10);
  const expectedTitles = [
    'A Stranger in Vice Bay',
    'Working for the Wrong People',
    'Meeting Celeste',
    'Money, Power and Consequences',
    'The Relationship',
    'Building an Empire',
    'The Underworld Collapses',
    'The Turning Point',
    'A New Life',
    'The Island of Possibilities',
  ];
  for (let i = 0; i < expectedTitles.length; i++) {
    assert.ok(
      TEN_STORY_CHAPTERS[i].title.includes(expectedTitles[i]),
      `Chapter ${i + 1} title "${TEN_STORY_CHAPTERS[i].title}" must include "${expectedTitles[i]}"`
    );
  }

  // All 8 core story characters present with non-empty ambitions and valid scores
  assert.equal(STORY_CHARACTER_PROFILES.length, 8);
  const requiredNames = [
    'Celeste Morgan',
    'Victor Moretti',
    'Daniel',
    'Arjun',
    'Maya',
    'Richard',
    'Inspector Adrian',
    'Elena',
  ];
  for (const name of requiredNames) {
    assert.ok(
      STORY_CHARACTER_PROFILES.some((c) => c.name === name),
      `Missing story character: ${name}`
    );
  }

  // Celeste Morgan independent 5-stage career arc
  assert.equal(CELESTE_CAREER_MILESTONES.length, 5);
  assert.ok(CELESTE_CAREER_MILESTONES.every((m) => m.project.length > 5 && m.friendshipNote.length > 5));

  // 33 deeply handcrafted multi-step playable missions (5 in Ch1 + 18 in Ch2..10 + 10 category missions)
  assert.equal(PLAYABLE_STORY_MISSIONS.length, 33);
  const ch1Missions = PLAYABLE_STORY_MISSIONS.filter(
    (m) => m.category === 'main_story' && m.chapterNumber === 1
  );
  assert.equal(ch1Missions.length, 5, 'Chapter 1 must have 5 full playable story missions');

  // Every required Phase 7 category represented
  const requiredCategories = [
    'main_story',
    'side',
    'character',
    'business',
    'property',
    'exploration',
    'transportation',
    'random_event',
    'special',
  ];
  for (const cat of requiredCategories) {
    assert.ok(
      PLAYABLE_STORY_MISSIONS.some((m) => m.category === cat),
      `Missing handcrafted playable mission for category: ${cat}`
    );
  }

  // Dynamic 3-step hydration works across all 1,200 catalog records
  assert.equal(ALL_1200_MISSIONS.length, 1200);
  const sampleHydrated = buildPlayableMissionFromWorldRecord(ALL_1200_MISSIONS[750]);
  assert.equal(sampleHydrated.objectives.length, 3);
  assert.ok(sampleHydrated.dialogueNodes.length >= 1);
  assert.ok(getPlayableCampaignMission(ALL_1200_MISSIONS[1199].id) !== null);
});

test('Phase 7 Full Chapter 1 Playthrough: prerequisites, cinematics, objective progress %, context-aware dialogue, duplicate-reward prevention, Chapter 2 unlock & persistence', async () => {
  useGameStore.setState({
    credits: 20000,
    bankBalance: 10000,
    reputation: 100,
    celesteRelationshipScore: 55,
    underworldLoyaltyScore: 20,
    communityStandingScore: 50,
    cooperatedWithInspectorAdrian: false,
    campaign: createInitialCampaignState(),
  });

  // 1. Prerequisites lock Ch 1.2 and Chapter 2 initially
  const ch1m2 = getPlayableCampaignMission('ch01_m02_first_shift_ocean_drive')!;
  assert.equal(getMissionStateForPlayer(ch1m2, useGameStore.getState().campaign), 'locked');
  const blockedAttempt = useGameStore.getState().startCampaignMission('ch01_m02_first_shift_ocean_drive');
  assert.equal(blockedAttempt.success, false);

  const ch2m1 = getPlayableCampaignMission('ch02_m01_moretti_ledger')!;
  assert.equal(evaluateMissionPrerequisites(ch2m1, useGameStore.getState().campaign).unlocked, false);

  // 2. Play through all 5 missions of Chapter 1 ("A Stranger in Vice Bay")
  const ch1PlayPlan: Array<{ missionId: string; choiceId: string }> = [
    { missionId: 'ch01_m01_stranger_in_vice_bay', choiceId: 'ch01_m01_honest_shift' },
    { missionId: 'ch01_m02_first_shift_ocean_drive', choiceId: 'ch01_m02_partner_elena' },
    { missionId: 'ch01_m03_harbour_favor', choiceId: 'ch01_m03_refuse_victor' },
    { missionId: 'ch01_m04_marina_crossroads', choiceId: 'ch01_m04_cooperate_adrian' },
    { missionId: 'ch01_m05_vice_bay_footing', choiceId: 'ch01_m05_promise_clean' },
  ];

  for (const stepPlan of ch1PlayPlan) {
    const startRes = useGameStore.getState().startCampaignMission(stepPlan.missionId);
    assert.equal(startRes.success, true, `Should start ${stepPlan.missionId}`);
    assert.equal(useGameStore.getState().campaign.activeSession?.status, 'intro_cinematic');

    // Skip cinematic -> in_progress
    useGameStore.getState().skipCampaignIntroCinematic();
    assert.equal(useGameStore.getState().campaign.activeSession?.status, 'in_progress');

    const missionDef = getPlayableCampaignMission(stepPlan.missionId)!;
    // Verify progress starts at 0%
    assert.equal(
      calculateMissionProgressPercent(
        useGameStore.getState().campaign.activeSession!.completedObjectiveIds.length,
        missionDef.objectives.length
      ),
      0
    );

    // Advance all objectives until dialogue triggers
    let safety = 0;
    while (
      useGameStore.getState().campaign.activeSession?.status === 'in_progress' &&
      safety < 10
    ) {
      useGameStore.getState().advanceCampaignObjective();
      safety++;
    }
    assert.equal(
      useGameStore.getState().campaign.activeSession?.status,
      'dialogue_choice',
      `Expected dialogue choice in ${stepPlan.missionId}`
    );

    // Verify context-aware dialogue adaptation on Ch 1.4 (Inspector Adrian reacts to ch01_victor_offer flag!)
    if (stepPlan.missionId === 'ch01_m04_marina_crossroads') {
      const node = missionDef.dialogueNodes[0];
      const lineDeclined = resolveContextualDialogueLine(node, useGameStore.getState().campaign);
      const lineAccepted = resolveContextualDialogueLine(node, {
        ...useGameStore.getState().campaign,
        decisionFlags: { ch01_victor_offer: 'accepted' },
      });
      assert.notEqual(
        lineDeclined,
        lineAccepted,
        'Context-aware dialogue must adapt to prior player story flags'
      );
    }

    useGameStore.getState().selectCampaignDialogueChoice(stepPlan.choiceId);
    assert.equal(
      useGameStore.getState().campaign.activeSession?.status,
      'completed',
      `Expected ${stepPlan.missionId} to complete after dialogue choice`
    );
    assert.equal(
      useGameStore.getState().campaign.activeSession?.completionSummary?.duplicateRewardPrevented,
      false
    );
    useGameStore.getState().dismissCampaignCompletionOverlay();
  }

  // 3. Verify Chapter 1 is 100% complete and Chapter 2 is now unlocked with transition banner
  const chSummary = calculateChapterProgressSummary(useGameStore.getState().campaign);
  assert.equal(chSummary[0].progressPercent, 100);
  assert.equal(useGameStore.getState().campaign.unlockedChapter, 2);
  assert.equal(useGameStore.getState().campaign.pendingChapterTransition, 2);
  assert.equal(evaluateMissionPrerequisites(ch2m1, useGameStore.getState().campaign).unlocked, true);
  useGameStore.getState().dismissChapterTransition();
  assert.equal(useGameStore.getState().campaign.pendingChapterTransition, null);

  // 4. Duplicate-reward prevention: replaying Ch 1.1 grants $0 cash and +0 reputation
  const creditsBeforeReplay = useGameStore.getState().credits;
  const repBeforeReplay = useGameStore.getState().reputation;
  useGameStore.getState().startCampaignMission('ch01_m01_stranger_in_vice_bay');
  useGameStore.getState().skipCampaignIntroCinematic();
  while (useGameStore.getState().campaign.activeSession?.status === 'in_progress') {
    useGameStore.getState().advanceCampaignObjective();
  }
  useGameStore.getState().selectCampaignDialogueChoice('ch01_m01_honest_shift');
  assert.equal(
    useGameStore.getState().campaign.activeSession?.completionSummary?.duplicateRewardPrevented,
    true
  );
  assert.equal(useGameStore.getState().credits, creditsBeforeReplay);
  assert.equal(useGameStore.getState().reputation, repBeforeReplay);
  useGameStore.getState().dismissCampaignCompletionOverlay();

  // Duplicate-reward prevention also protects completeWorldMissionWithChoice
  const wmId = ALL_1200_MISSIONS[12].id;
  const creditsBeforeWm = useGameStore.getState().credits;
  useGameStore.getState().completeWorldMissionWithChoice(wmId);
  const creditsAfterFirstWm = useGameStore.getState().credits;
  assert.ok(creditsAfterFirstWm > creditsBeforeWm);
  useGameStore.getState().completeWorldMissionWithChoice(wmId);
  assert.equal(
    useGameStore.getState().credits,
    creditsAfterFirstWm,
    'World mission must not pay duplicate cash on repeat completion'
  );

  // 5. Save & Load roundtrip preserves Phase 7 campaign state intact
  const savedChapter = useGameStore.getState().campaign.unlockedChapter;
  const savedFlags = { ...useGameStore.getState().campaign.decisionFlags };
  const savedRels = { ...useGameStore.getState().campaign.characterRelationships };
  const savedRewarded = [...useGameStore.getState().campaign.rewardedMissionIds];
  await useGameStore.getState().saveGameToStorage();

  useGameStore.setState({ campaign: createInitialCampaignState() });
  assert.equal(useGameStore.getState().campaign.unlockedChapter, 1);
  const loaded = await useGameStore.getState().loadGameFromStorage();
  assert.equal(loaded, true);
  assert.equal(useGameStore.getState().campaign.unlockedChapter, savedChapter);
  assert.deepEqual(useGameStore.getState().campaign.decisionFlags, savedFlags);
  assert.deepEqual(useGameStore.getState().campaign.characterRelationships, savedRels);
  assert.deepEqual(useGameStore.getState().campaign.rewardedMissionIds, savedRewarded);
});

test('Phase 7 Failure/Retry Mechanics (Timed Random Event) & 16 Consequence-Driven Endings Evaluation', () => {
  useGameStore.setState({
    credits: 30000,
    campaign: createInitialCampaignState(),
  });

  // 1. Timed random event fails cleanly when timer hits 0 without paying rewards
  const creditsBefore = useGameStore.getState().credits;
  const startTimed = useGameStore.getState().startCampaignMission('event_greenfield_storm_relief');
  assert.equal(startTimed.success, true);
  useGameStore.getState().skipCampaignIntroCinematic();
  const initialTimer = useGameStore.getState().campaign.activeSession?.timeRemainingSec ?? 0;
  assert.ok(initialTimer > 0);
  useGameStore.getState().tickCampaignMissionTimer(initialTimer + 5);
  assert.equal(useGameStore.getState().campaign.activeSession?.status, 'failed');
  assert.equal(useGameStore.getState().credits, creditsBefore, 'Failed mission must not grant rewards');

  // 2. Retry resets timer and objective state cleanly and allows completion
  useGameStore.getState().retryActiveCampaignMission();
  assert.equal(useGameStore.getState().campaign.activeSession?.status, 'in_progress');
  assert.equal(useGameStore.getState().campaign.activeSession?.attemptCount, 2);
  assert.equal(useGameStore.getState().campaign.activeSession?.timeRemainingSec, initialTimer);
  while (useGameStore.getState().campaign.activeSession?.status === 'in_progress') {
    useGameStore.getState().advanceCampaignObjective();
  }
  useGameStore.getState().selectCampaignDialogueChoice('event_storm_decline_fee');
  assert.equal(useGameStore.getState().campaign.activeSession?.status, 'completed');
  assert.ok(useGameStore.getState().credits > creditsBefore);

  // 3. Consequence-driven 16 endings produce genuinely different endings across branches
  const baseState = createInitialCampaignState();

  const goldenEval = evaluateAll16CampaignEndings({
    campaignState: { ...baseState, celesteCareerStage: 5, decisionFlags: { turning_point_choice: 'lawful_accord' } },
    netWorthDollars: 240000,
    legitimateBusinessesOwned: 4,
    ownedPropertiesCount: 3,
    celesteRelationshipScore: 88,
    underworldLoyaltyScore: 15,
    communityStandingScore: 85,
    cooperatedWithInspectorAdrian: true,
    discoveredDistrictsCount: 10,
  });
  assert.equal(goldenEval.allEndings.length, 16);
  assert.equal(goldenEval.projectedEnding.endingNumber, 1);

  const underworldEval = evaluateAll16CampaignEndings({
    campaignState: {
      ...baseState,
      decisionFlags: { turning_point_choice: 'syndicate_crown' },
      characterRelationships: { ...baseState.characterRelationships, victor: 92, celeste: 28 },
    },
    netWorthDollars: 180000,
    legitimateBusinessesOwned: 1,
    ownedPropertiesCount: 1,
    celesteRelationshipScore: 28,
    underworldLoyaltyScore: 86,
    communityStandingScore: 25,
    cooperatedWithInspectorAdrian: false,
    discoveredDistrictsCount: 6,
  });
  assert.equal(underworldEval.projectedEnding.endingNumber, 5);

  const cleanHarborEval = evaluateAll16CampaignEndings({
    campaignState: {
      ...baseState,
      decisionFlags: { turning_point_choice: 'lawful_accord' },
      characterRelationships: { ...baseState.characterRelationships, adrian: 82 },
    },
    netWorthDollars: 90000,
    legitimateBusinessesOwned: 1,
    ownedPropertiesCount: 1,
    celesteRelationshipScore: 60,
    underworldLoyaltyScore: 15,
    communityStandingScore: 60,
    cooperatedWithInspectorAdrian: true,
    discoveredDistrictsCount: 5,
  });
  assert.equal(cleanHarborEval.projectedEnding.endingNumber, 7);

  const sterlingMergerEval = evaluateAll16CampaignEndings({
    campaignState: {
      ...baseState,
      decisionFlags: { ch06_richard_outcome: 'merged_with_richard' },
      characterRelationships: { ...baseState.characterRelationships, richard: 75, adrian: 40 },
    },
    netWorthDollars: 160000,
    legitimateBusinessesOwned: 2,
    ownedPropertiesCount: 1,
    celesteRelationshipScore: 55,
    underworldLoyaltyScore: 40,
    communityStandingScore: 50,
    cooperatedWithInspectorAdrian: false,
    discoveredDistrictsCount: 5,
  });
  assert.equal(sterlingMergerEval.projectedEnding.endingNumber, 12);

  const frontierAgriEval = evaluateAll16CampaignEndings({
    campaignState: {
      ...baseState,
      decisionFlags: { ch09_legacy_focus: 'frontier_agribusiness' },
      characterRelationships: { ...baseState.characterRelationships, daniel: 78, adrian: 40 },
    },
    netWorthDollars: 85000,
    legitimateBusinessesOwned: 1,
    ownedPropertiesCount: 1,
    celesteRelationshipScore: 58,
    underworldLoyaltyScore: 30,
    communityStandingScore: 55,
    cooperatedWithInspectorAdrian: false,
    discoveredDistrictsCount: 5,
  });
  assert.equal(frontierAgriEval.projectedEnding.endingNumber, 14);
});

// =============================================================================
// PHASE 8 — ADVANCED POLICE, LAW, COURTS & EMERGENCY SERVICES SYSTEM
// =============================================================================
test('Phase 8 Police Organisation: all 6 law-enforcement departments & regional substations exist with stations, fleet & facilities', () => {
  assert.equal(POLICE_DEPARTMENTS.length, 6);
  const deptIds = POLICE_DEPARTMENTS.map((d) => d.id);
  assert.ok(deptIds.includes('dept_vice_bay_pd'));
  assert.ok(deptIds.includes('dept_metrovale_pd'));
  assert.ok(deptIds.includes('dept_highway_patrol'));
  assert.ok(deptIds.includes('dept_port_security'));
  assert.ok(deptIds.includes('dept_airport_security'));
  assert.ok(deptIds.includes('dept_regional_stations'));

  for (const dept of POLICE_DEPARTMENTS) {
    assert.ok(dept.headquartersName.length > 0);
    assert.ok(dept.patrolVehicles.length >= 2);
    assert.ok(dept.administrativeFacilities.length >= 3);
    assert.ok(dept.assignedOfficerIds.length >= 1);
  }
  const regional = POLICE_DEPARTMENTS.find((d) => d.id === 'dept_regional_stations');
  assert.ok((regional?.regionalSubStations?.length ?? 0) >= 7);
});

test('Phase 8 Police NPC Simulation: 12 officers with 24h schedules, distance-based LOD tiers & context-sensitive dialogue', () => {
  assert.ok(POLICE_OFFICER_NPCS.length >= 12);
  const adrian = POLICE_OFFICER_NPCS.find((o) => o.id === 'off_adrian_vance');
  assert.ok(adrian);
  assert.equal(getOfficerSimulationTier(80), 'nearby_full');
  assert.equal(getOfficerSimulationTier(450), 'medium_nav');
  assert.equal(getOfficerSimulationTier(2200), 'distant_schedule');
  assert.equal(getOfficerSimulationTier(6500), 'unloaded_state');

  const daySlot = getActiveOfficerScheduleSlot(adrian, 14);
  const nightSlot = getActiveOfficerScheduleSlot(adrian, 2);
  assert.notEqual(daySlot.activity, nightSlot.activity);

  const baseLaw = useGameStore.getState().law;
  const rainLine = getOfficerContextDialogue(adrian, baseLaw, 14, 'rain');
  assert.ok(rainLine.toLowerCase().includes('rain') || rainLine.toLowerCase().includes('visibility'));
});

test('Phase 8 Incidents, Fines Ledger, Courts, Community Service & Save/Load Persistence', async () => {
  const store = useGameStore.getState();
  const initialWealth = store.credits + store.bankBalance;
  const initialIncidentCount = store.law.incidents.length;

  // Log a Major trespassing incident -> increases attention, fines, legal restriction & story flag
  store.reportOrLogIncident({
    incidentType: 'trespassing',
    title: 'Port Berth 7 Gate Notice',
    departmentId: 'dept_port_security',
    locationName: 'Port Royale Berth 7',
    involvedCharacters: ['Phoenix Carter', 'Cmdr. Rafael Santos'],
    severity: 'Major',
    witnessName: 'Cmdr. Rafael Santos',
    witnessRole: 'Port Security Commander',
    witnessStatement: 'Gate badge scan recorded unscheduled entry.',
    evidenceLabel: 'Port Gate Electronic Log',
    evidenceCategory: 'Port Manifest',
    evidenceSummary: 'Automated dockyard gate sensor timestamp.',
    fineAmount: 550,
    storyConsequenceSummary: 'Port clearance restricted until resolved.',
  });

  const afterIncident = useGameStore.getState();
  assert.equal(afterIncident.law.incidents.length, initialIncidentCount + 1);
  assert.ok(afterIncident.law.outstandingFines >= 550);
  assert.equal(afterIncident.law.incidents[0].witnessStatements.length, 1);
  assert.equal(afterIncident.law.incidents[0].evidenceRecords.length, 1);
  assert.ok(afterIncident.law.legalRestrictions.some((r) => r.active));
  assert.equal(afterIncident.law.legalStatus, 'Court Summons');

  // Pay fine -> updates credits/bank, logs 'Legal Fine' in financialLedger, lifts restriction
  const payRes = afterIncident.payOutstandingFine(afterIncident.law.incidents[0].id);
  assert.equal(payRes.success, true);
  const afterPay = useGameStore.getState();
  assert.equal(afterPay.credits + afterPay.bankBalance, initialWealth - 550);
  assert.equal(afterPay.financialLedger[0].category, 'Legal Fine');
  assert.ok(!afterPay.law.legalRestrictions.some((r) => r.active));

  // Book court appointment & attend hearing + complete community service shift
  assert.equal(ISLAND_COURTHOUSES.length, 3);
  afterPay.scheduleLegalAppointment(ISLAND_COURTHOUSES[0].id, 'Civil Docket Review');
  const hearingRes = useGameStore.getState().attendCourtHearing('civic_defense');
  assert.equal(hearingRes.success, true);
  assert.equal(useGameStore.getState().law.legalStatus, 'Clear Citizen');

  const wealthBeforeService = useGameStore.getState().credits + useGameStore.getState().bankBalance;
  useGameStore.getState().completeCommunityServiceShift();
  const afterService = useGameStore.getState();
  assert.equal(afterService.credits + afterService.bankBalance, wealthBeforeService + 150);
  assert.equal(afterService.financialLedger[0].category, 'Civic Service');
  assert.ok(afterService.law.completedCommunityServiceShifts >= 1);

  // Officer dialogue & persistence roundtrip
  afterService.speakWithPoliceOfficer('off_adrian_vance');
  await useGameStore.getState().saveGameToStorage();
  const snap = loadPhase8LawSnapshot();
  assert.ok(snap);
  assert.ok(snap.completedCommunityServiceShifts >= 1);
  assert.ok(snap.officerInteractionsCount >= 1);
});

test('Phase 8 Emergency Services, Signal Preemption & Vice Bay Courthouse/Precinct Interactables', () => {
  assert.ok(EMERGENCY_SERVICE_STATIONS.length >= 6);
  const scene = new THREE.Scene();
  const city = new LivingCityManager(scene);
  const police = new PoliceManager(scene);

  const summary = city.getTrafficFleetSummary(14);
  assert.equal(summary.emergencySubtypes.police, 1);
  assert.equal(summary.emergencySubtypes.ambulance, 1);
  assert.equal(summary.emergencySubtypes.fire_engine, 1);

  const dispatchedAmb = city.dispatchEmergencyService('ambulance');
  assert.ok(dispatchedAmb);
  assert.equal(city.emergencyPreemptionActive, true);
  police.triggerDispatchResponse('fire_engine');
  assert.equal(police.getPatrolTelemetry().activeDispatchedService, 'fire_engine');

  // Step simulation while ambulance is near Z=0 -> verifies NS green signal preemption
  city.update(0.05, 100, 100, 14);
  assert.equal(city.nsSignalState, 'green');
  assert.equal(city.ewSignalState, 'red');

  // Verify Municipal Court kiosk & Police CAD desk interactables preserve hospital/bank lookup
  assert.equal(findNearestViceBayInteractable(34, 0, -48)?.type, 'court_kiosk');
  assert.equal(findNearestViceBayInteractable(26, 0, -62)?.id, 'comp_police_cad');
  assert.equal(findNearestViceBayInteractable(-48, 0, -62)?.type, 'hospital_care');
});

// =============================================================================
// PHASE 9 — MULTIPLAYER ARCHITECTURE, PROTOTYPE TRANSPORT & CONFLICT VALIDATION
// =============================================================================
test('Phase 9 Protocol Sanitization, Backend Approval Catalog & Transport Separation', () => {
  const sanitized = sanitizePublicIdentity(
    {
      playerId: 'plr_safe_01',
      displayName: 'user@private-email.com <script>',
      characterId: 'celeste',
      outfitColorHex: '#10b981',
      badgeLabel: 'HOST',
      uid: 'secret-firebase-uid',
      bankBalance: 999999,
    },
    'fallback_id'
  );

  assert.equal(sanitized.playerId, 'plr_safe_01');
  assert.ok(!sanitized.displayName.includes('@'));
  assert.ok(!sanitized.displayName.includes('<script>'));
  assert.equal((sanitized as unknown as Record<string, unknown>).uid, undefined);
  assert.equal((sanitized as unknown as Record<string, unknown>).bankBalance, undefined);

  assert.equal(BACKEND_ARCHITECTURE_OPTIONS.length, 3);
  assert.ok(BACKEND_ARCHITECTURE_OPTIONS.some((o) => o.recommended));
  assert.ok(BACKEND_ARCHITECTURE_OPTIONS.every((o) => o.estimatedMonthlyCost.length > 0));

  const transport = createMultiplayerTransport('local_loopback', 0, 0);
  assert.equal(transport.isSimulated, true);
  assert.equal(transport.transportMode, 'local_loopback');
});

test('Phase 9 Two Independent Clients: Join/Leave, Throttled Network Cadence & Smooth Interpolation', async () => {
  const sessionCode = `VB-TEST-${Date.now()}`;
  const clientA = new MultiplayerClientCoordinator('plr_alpha');
  const clientB = new MultiplayerClientCoordinator('plr_beta');
  clientA.updateLocalIdentity({ displayName: 'Phoenix Host', characterId: 'phoenix' });
  clientB.updateLocalIdentity({ displayName: 'Celeste Peer', characterId: 'celeste' });

  const tA = createMultiplayerTransport('local_loopback', 0, 0);
  const tB = createMultiplayerTransport('local_loopback', 0, 0);

  await clientA.createSession(sessionCode, 'Phase 9 Test Room', tA);
  await clientB.joinSession(sessionCode, tB);

  assert.equal(clientA.getCurrentSnapshot().remotePlayers.length, 1);
  assert.equal(clientB.getCurrentSnapshot().remotePlayers.length, 1);
  assert.equal(clientB.getCurrentSnapshot().remotePlayers[0].identity.displayName, 'Phoenix Host');

  // Step 60 frames over 1000ms on Client A moving east -> must throttle sends to ~15 Hz (not 60 packets!)
  const sentBefore = clientA.getCurrentSnapshot().diagnostics.packetsSent;
  let now = 1_700_000_000_000;
  for (let i = 1; i <= 60; i++) {
    now += 16.67;
    clientA.stepFrame(
      0.0167,
      {
        x: i * 0.4,
        y: 0,
        z: 14,
        vx: 24,
        vz: 0,
        heading: Math.PI / 2,
        speedMs: 5.4,
        grounded: true,
        isSeated: false,
        animState: 'walk',
        inVehicleId: null,
        vehicleSpecId: null,
      },
      now
    );
  }
  const sentDelta = clientA.getCurrentSnapshot().diagnostics.packetsSent - sentBefore;
  assert.ok(sentDelta >= 12 && sentDelta <= 18, `Expected ~15 Hz throttled sends, got ${sentDelta}`);

  // Step interpolation on Client B -> smoothly approaches Client A's position (~24m east)
  let interpPeers = clientB.stepFrame(
    0.016,
    {
      x: 0,
      y: 0,
      z: 14,
      vx: 0,
      vz: 0,
      heading: 0,
      speedMs: 0,
      grounded: true,
      isSeated: false,
      animState: 'idle',
      inVehicleId: null,
      vehicleSpecId: null,
    },
    now
  );
  const firstX = interpPeers[0].interpolatedPos.x;
  for (let i = 0; i < 15; i++) {
    interpPeers = clientB.stepFrame(
      0.03,
      {
        x: 0,
        y: 0,
        z: 14,
        vx: 0,
        vz: 0,
        heading: 0,
        speedMs: 0,
        grounded: true,
        isSeated: false,
        animState: 'idle',
        inVehicleId: null,
        vehicleSpecId: null,
      },
      now + i * 30
    );
  }
  const afterX = interpPeers[0].interpolatedPos.x;
  assert.ok(afterX > firstX && afterX <= 29, `Expected smooth interpolation from ${firstX} -> ${afterX}`);

  // Leave session cleans up remote roster
  clientB.leaveSession('Test leave');
  assert.equal(clientB.getStatus(), 'singleplayer');
  assert.equal(clientA.getCurrentSnapshot().remotePlayers.length, 0);
  clientA.leaveSession('Cleanup');
});

test('Phase 9 Reconnect Reconciliation, Authoritative Vehicle Conflict Resolution & Anti-Duplicate Reward Guard', async () => {
  const sessionCode = `VB-CONFLICT-${Date.now()}`;
  const host = new MultiplayerClientCoordinator('plr_host_1');
  const peer = new MultiplayerClientCoordinator('plr_peer_2');

  const tHost = createMultiplayerTransport('local_loopback', 0, 0);
  const tPeer = createMultiplayerTransport('local_loopback', 0, 0);

  await host.createSession(sessionCode, 'Authoritative Arbitration', tHost);
  await peer.joinSession(sessionCode, tPeer);

  const peerFeedbacks: Array<{ accepted: boolean; reason: string; actionType: string; rewardCreditsAwarded?: number }> = [];
  peer.onActionResult((fb) => peerFeedbacks.push(fb));

  // 1. Host claims mp_veh_valkyrie_1
  host.requestVehicleClaim('mp_veh_valkyrie_1', 1);
  const afterHostClaim = host.getCurrentSnapshot().sharedVehicles.find(
    (v) => v.vehicleInstanceId === 'mp_veh_valkyrie_1'
  )!;
  assert.equal(afterHostClaim.driverPlayerId, 'plr_host_1');
  assert.equal(afterHostClaim.revision, 2);

  // 2. Peer submits conflicting claim -> rejected authoritatively
  peer.requestVehicleClaim('mp_veh_valkyrie_1', 2);
  const rejectedClaim = peerFeedbacks.find(
    (f) => f.actionType === 'vehicle:claim' && f.accepted === false
  );
  assert.ok(rejectedClaim);
  assert.equal(rejectedClaim!.reason, 'VEHICLE_OCCUPIED_BY_OTHER_PLAYER');
  assert.ok(host.getCurrentSnapshot().diagnostics.rejectedConflicts >= 1);

  // 3. Host moves vehicle & releases lock -> Peer can now claim cleanly with synced coords
  host.stepFrame(
    0.02,
    {
      x: 42.5,
      y: 0,
      z: -18.5,
      vx: 0,
      vz: 0,
      heading: 0.75,
      speedMs: 0,
      grounded: true,
      isSeated: false,
      animState: 'driving',
      inVehicleId: 'mp_veh_valkyrie_1',
      vehicleSpecId: 'valkyrie_gt',
      carWheelRotation: 4.2,
    },
    Date.now() + 200
  );
  host.releaseVehicleClaim('mp_veh_valkyrie_1');
  const releasedVeh = peer.getCurrentSnapshot().sharedVehicles.find(
    (v) => v.vehicleInstanceId === 'mp_veh_valkyrie_1'
  )!;
  assert.equal(releasedVeh.driverPlayerId, null);
  assert.equal(releasedVeh.x, 42.5);

  peer.requestVehicleClaim('mp_veh_valkyrie_1', releasedVeh.revision);
  assert.equal(
    peer.getCurrentSnapshot().sharedVehicles.find((v) => v.vehicleInstanceId === 'mp_veh_valkyrie_1')
      ?.driverPlayerId,
    'plr_peer_2'
  );

  // 4. Anti-duplicate reward guard
  peer.requestCoopReward('coop_beacon_apex_plaza', 250, 'Apex Plaza');
  peer.requestCoopReward('coop_beacon_apex_plaza', 250, 'Apex Plaza');
  const rewardGrants = peerFeedbacks.filter(
    (f) => f.actionType === 'reward:claim' && f.accepted === true
  );
  const rewardBlocks = peerFeedbacks.filter(
    (f) => f.actionType === 'reward:claim' && f.accepted === false
  );
  assert.equal(rewardGrants.length, 1);
  assert.equal(rewardGrants[0].rewardCreditsAwarded, 250);
  assert.equal(rewardBlocks.length, 1);
  assert.equal(rewardBlocks[0].reason, 'DUPLICATE_REWARD_BLOCKED');

  // 5. Disconnect & Reconnect -> idempotent peer reconciliation (no duplicate avatar entries)
  peer.simulateDisconnect();
  assert.equal(peer.getStatus(), 'disconnected');
  const tPeerReconnect = createMultiplayerTransport('local_loopback', 0, 0);
  const reconnected = await peer.reconnectSession(tPeerReconnect);
  assert.equal(reconnected, true);
  assert.equal(peer.getStatus(), 'connected_simulated');
  assert.equal(host.getCurrentSnapshot().remotePlayers.length, 1);

  peer.leaveSession('Done');
  host.leaveSession('Done');
});

test('Phase 9 Interest Management Distance Culling & Single-Player Regression Preservation', async () => {
  const interestResult = filterPeersByInterestRadius(
    { x: 0, y: 0, z: 14 },
    [
      {
        identity: {
          playerId: 'near_peer',
          displayName: 'Near Peer',
          characterId: 'celeste',
          outfitColorHex: '#38bdf8',
          badgeLabel: 'PEER',
        },
        transform: {
          playerId: 'near_peer',
          x: 60,
          y: 0,
          z: 14,
          vx: 0,
          vz: 0,
          heading: 0,
          speedMs: 0,
          grounded: true,
          isSeated: false,
          animState: 'idle',
          inVehicleId: null,
          vehicleSpecId: null,
          seq: 1,
          timestampMs: Date.now(),
        },
        interpolatedPos: { x: 60, y: 0, z: 14 },
        interpolatedHeading: 0,
        distanceToLocalMeters: 60,
        withinInterestRadius: true,
        connected: true,
        lastSeenMs: Date.now(),
      },
      {
        identity: {
          playerId: 'far_peer',
          displayName: 'Metrovale Peer',
          characterId: 'phoenix',
          outfitColorHex: '#f43f5e',
          badgeLabel: 'PEER',
        },
        transform: {
          playerId: 'far_peer',
          x: 2400,
          y: 0,
          z: -1800,
          vx: 0,
          vz: 0,
          heading: 0,
          speedMs: 0,
          grounded: true,
          isSeated: false,
          animState: 'idle',
          inVehicleId: null,
          vehicleSpecId: null,
          seq: 1,
          timestampMs: Date.now(),
        },
        interpolatedPos: { x: 2400, y: 0, z: -1800 },
        interpolatedHeading: 0,
        distanceToLocalMeters: 3000,
        withinInterestRadius: false,
        connected: true,
        lastSeenMs: Date.now(),
      },
    ],
    350
  );

  assert.equal(interestResult.activeInterestCount, 1);
  assert.equal(interestResult.culledCount, 1);
  assert.equal(interestResult.visiblePeers[0].identity.playerId, 'near_peer');
  assert.equal(interestResult.culledPeers[0].identity.playerId, 'far_peer');

  // Verify Zustand store preserves Single-Player mode cleanly
  const store = useGameStore.getState();
  await store.createMultiplayerSession('VB-STORE-1', 'Store Test');
  assert.equal(useGameStore.getState().multiplayer.status, 'connected_simulated');
  useGameStore.getState().leaveMultiplayerSession();
  assert.equal(useGameStore.getState().multiplayer.status, 'singleplayer');
  assert.ok(useGameStore.getState().law.legalStatus.length > 0);
  assert.ok(useGameStore.getState().campaign.unlockedChapter >= 1);
});

// =============================================================================
// PHASE 10 — PERFORMANCE PROFILES, DISPOSAL, SETTINGS & SAVE HARDENING
// =============================================================================
test('Phase 10 PerformanceManager scales quality profiles cleanly across Software GL, Mobile, and Desktop', () => {
  const ultraDesktop = resolveQualityProfile('Ultra', false, false);
  const lowMobile = resolveQualityProfile('Low', false, true);
  const swWebgl = resolveQualityProfile('High', true, false);

  assert.equal(ultraDesktop.shadowsEnabled, true);
  assert.equal(ultraDesktop.postProcessingEnabled, true);
  assert.equal(ultraDesktop.chunkStreamRadius, 4);
  assert.equal(ultraDesktop.pixelRatioCap, 2.0);

  assert.equal(lowMobile.shadowsEnabled, false);
  assert.equal(lowMobile.postProcessingEnabled, false);
  assert.equal(lowMobile.chunkStreamRadius, 2);
  assert.ok(lowMobile.maxRainParticles < ultraDesktop.maxRainParticles);

  assert.equal(swWebgl.shadowsEnabled, false);
  assert.equal(swWebgl.postProcessingEnabled, false);
  assert.equal(swWebgl.pixelRatioCap, 1.0);

  assert.equal(recommendGraphicsPresetFromFps(18, 'Ultra'), 'High');
  assert.equal(recommendGraphicsPresetFromFps(18, 'High'), 'Medium');
  assert.equal(recommendGraphicsPresetFromFps(58, 'High'), 'High');

  assert.equal(clampSensitivity(9.5, 1.0, 0.5, 1.8), 1.8);
  assert.equal(clampSensitivity(0.1, 1.0, 0.5, 1.8), 0.5);
  assert.equal(clampSensitivity(NaN, 1.2, 0.5, 1.8), 1.2);
  assert.equal(isValidGraphicsPreset('Ultra'), true);
  assert.equal(isValidGraphicsPreset('Extreme'), false);

  // Resource tree disposal runs cleanly on Three.js groups
  const grp = new THREE.Group();
  let geoDisposed = false;
  let matDisposed = false;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.dispose = () => {
    geoDisposed = true;
  };
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff' });
  mat.dispose = () => {
    matDisposed = true;
  };
  grp.add(new THREE.Mesh(geo, mat));
  disposeObject3DTree(grp);
  assert.equal(geoDisposed, true);
  assert.equal(matDisposed, true);
});

test('Phase 10 Settings Parser & Save Snapshot Schema Guards reject corrupted JSON without crashing', () => {
  assert.equal(parseSettingsSnapshot(null), null);
  assert.equal(parseSettingsSnapshot('{bad json'), null);
  assert.equal(parseSettingsSnapshot('[1,2,3]'), null);

  const parsedSettings = parseSettingsSnapshot(
    JSON.stringify({
      graphicsPreset: 'Ultra',
      cameraSensitivity: 99,
      vehicleSteeringSensitivity: -3,
      invertCameraY: true,
      audioMuted: true,
      minimapMode: 'player_heading',
      unknownExtraField: 'ignored',
    })
  );
  assert.ok(parsedSettings);
  assert.equal(parsedSettings.graphicsPreset, 'Ultra');
  assert.equal(parsedSettings.cameraSensitivity, 2.0);
  assert.equal(parsedSettings.vehicleSteeringSensitivity, 0.5);
  assert.equal(parsedSettings.invertCameraY, true);
  assert.equal(parsedSettings.audioMuted, true);
  assert.equal(parsedSettings.minimapMode, 'player_heading');

  // Zustand store settings actions update and clamp cleanly
  const store = useGameStore.getState();
  store.setVehicleSteeringSensitivity(3.5);
  assert.equal(useGameStore.getState().vehicleSteeringSensitivity, 1.8);
  store.setInvertCameraY(true);
  assert.equal(useGameStore.getState().invertCameraY, true);
  store.setInvertCameraY(false);

  // Corrupted or wrong-type save snapshots return null safely
  assert.equal(parsePhase6EconomySnapshot('{not-valid'), null);
  assert.equal(parsePhase6EconomySnapshot(JSON.stringify({ bankBalance: 'NaN' })), null);
  assert.equal(parsePhase7CampaignSnapshot('[]'), null);
  assert.equal(parsePhase7CampaignSnapshot(JSON.stringify({ unlockedChapter: 'three' })), null);
  assert.equal(parsePhase8LawSnapshot('null'), null);
  assert.equal(parsePhase8LawSnapshot(JSON.stringify({ publicReputation: 'invalid' })), null);
});

test('Phase 10 TerrainChunkManager honors streamRadiusOverride and disposes cleanly', () => {
  const scene = new THREE.Scene();
  const mgr = new TerrainChunkManager(scene);
  const lowStats = mgr.update(0, 14, true, 0, 2);
  assert.ok(
    lowStats.loadedChunksCount <= 25,
    `Expected <=25 chunks at radius=2, got ${lowStats.loadedChunksCount}`
  );
  mgr.dispose();
  assert.equal((mgr as unknown as { chunks: Map<string, unknown> }).chunks.size, 0);
});

// =============================================================================
// IMMERSIVE GAMEPLAY REDESIGN & PERFORMANCE FIX TESTS
// =============================================================================
test('Immersive Redesign: Clean default HUD gating, Pause time freeze, and extended Settings', () => {
  const s = useGameStore.getState();
  // Clean default idle state: no forced Celeste dialogue or unaccepted mission clutter
  useGameStore.setState({
    screen: 'playing',
    activeModal: 'none',
    activeDialogue: null,
    activeConversationNpcId: null,
    activeMissionAccepted: false,
  });
  const idle = useGameStore.getState();
  assert.equal(idle.activeDialogue, null);
  assert.equal(idle.activeConversationNpcId, null);
  assert.equal(idle.activeMissionAccepted, false);

  // Settings snapshot parser preserves new Time, Device Mode & Accessibility controls
  const parsed = parseSettingsSnapshot(
    JSON.stringify({
      autoTimeCycle: false,
      timeProgressionPaused: true,
      deviceDetectionMode: 'mobile',
      hudScale: 'large',
      reducedMotion: true,
      highContrastHud: true,
      showFpsCounter: true,
    })
  );
  assert.ok(parsed);
  assert.equal(parsed.autoTimeCycle, false);
  assert.equal(parsed.timeProgressionPaused, true);
  assert.equal(parsed.deviceDetectionMode, 'mobile');
  assert.equal(parsed.hudScale, 'large');
  assert.equal(parsed.reducedMotion, true);
  assert.equal(parsed.highContrastHud, true);
  assert.equal(parsed.showFpsCounter, true);

  // Fast travel without vehicle preserves parked car coordinates
  useGameStore.setState({
    vehiclePos: { x: 42, y: 0, z: -18 },
    inVehicle: true,
  });
  s.fastTravelTo(-2375, -5400, false);
  const afterFootTravel = useGameStore.getState();
  assert.equal(afterFootTravel.vehiclePos.x, 42);
  assert.equal(afterFootTravel.vehiclePos.z, -18);
  assert.equal(afterFootTravel.inVehicle, false);
  assert.equal(afterFootTravel.pendingTeleportTarget?.withVehicle, false);
  s.clearPendingTeleport();
});

test('Immersive Redesign: 3D Vehicle Showrooms (Apex & Regional) support inspection, purchase delivery & test drives', () => {
  assert.equal(VEHICLE_SHOWROOMS.length, 4);
  assert.equal(SHOWROOM_DISPLAY_BAYS.length, 10);
  for (const sr of VEHICLE_SHOWROOMS) {
    const sample = sampleBiomeAndHeight(sr.entranceX, sr.entranceZ);
    assert.equal(sample.isLand, true, `Expected showroom ${sr.id} entrance on dry land`);
  }
  for (const b of SHOWROOM_DISPLAY_BAYS) {
    const sample = sampleBiomeAndHeight(b.x, b.z);
    assert.equal(sample.isLand, true, `Expected showroom bay ${b.bayId} on dry land`);
  }
  const indoorApexBays = SHOWROOM_DISPLAY_BAYS.filter(
    (b) => b.showroomId === 'showroom_apex_vice_bay' && b.isIndoor
  );
  assert.equal(indoorApexBays.length, 4);

  const bay = indoorApexBays[0];
  const foundBay = findNearestShowroomDisplayBay(bay.x + 1.2, bay.z - 0.8, 4.6);
  assert.ok(foundBay);
  assert.equal(foundBay.bayId, bay.bayId);

  // Prepare rich funds to test purchasing obsidian_v12 from the physical showroom floor
  useGameStore.setState({
    credits: 3500000,
    bankBalance: 500000,
    ownedVehicleIds: ['valkyrie_gt', 'apex_streetfighter', 'titan_suv'],
    activeModal: 'showroom_inspect',
    inspectingShowroomBayId: bay.bayId,
    pendingShowroomSpawn: null,
  });

  // Test drive delivers vehicle outside without deducting funds or granting ownership
  useGameStore.getState().testDriveShowroomVehicle(bay.bayId);
  let st = useGameStore.getState();
  assert.equal(st.credits, 3500000);
  assert.equal(st.ownedVehicleIds.includes(bay.specId), false);
  assert.equal(st.pendingShowroomSpawn?.specId, bay.specId);
  assert.equal(st.activeModal, 'none');

  // Purchase deducts exact vehicle price, grants ownership, and delivers outside
  const purchaseRes = useGameStore.getState().purchaseShowroomVehicle(bay.bayId);
  assert.equal(purchaseRes.success, true);
  st = useGameStore.getState();
  assert.equal(st.ownedVehicleIds.includes(bay.specId), true);
  assert.ok(st.credits < 3500000);
  assert.equal(st.pendingShowroomSpawn?.owned, true);
  assert.equal(st.pendingShowroomSpawn?.x, bay.exitSpawn.x);
  assert.equal(st.pendingShowroomSpawn?.z, bay.exitSpawn.z);
  st.clearPendingShowroomSpawn();
});

test('Immersive Redesign: Dynamic obstacle collisions, NPC Dialogue Camera Controller, and AI colliders behave cleanly', () => {
  const dyn = resolveDynamicObstacleCollisions(22.5, -24.2, 0.5, [
    { id: 'sr_apex_obsidian_v12', x: 22.5, z: -25.4, radius: 2.1 },
  ]);
  assert.equal(dyn.collided, true);
  assert.equal(dyn.hitId, 'sr_apex_obsidian_v12');
  assert.ok(Math.hypot(dyn.x - 22.5, dyn.z - -25.4) >= 2.55);

  const npcCam = new NPCDialogueCameraController();
  const pose = npcCam.computePose({
    actorPos: { x: 0, y: 0, z: 10 },
    npcPos: { x: 0, y: 0, z: 12.5 },
    insideBuildingName: null,
  });
  assert.ok(pose.position.y > 1.2);
  assert.equal(pose.fov, 54);
  assert.ok(Math.abs(pose.lookAt.z - 11.25) < 0.01);

  const policeScene = new THREE.Scene();
  const policeMgr = new PoliceManager(policeScene);
  const pCol = policeMgr.getCollider();
  assert.equal(pCol.id, 'police_patrol_cruiser');
  assert.ok(pCol.radius > 1.4);
  const alertLevel = policeMgr.update(0.1, 1.0, 138, 4, 12);
  assert.ok(alertLevel > 0);
  policeMgr.dispose(policeScene);

  const cityScene = new THREE.Scene();
  const cityMgr = new LivingCityManager(cityScene);
  cityMgr.update(0.1, 0, 14, 12);
  const trafficColliders = cityMgr.getDynamicColliders();
  assert.ok(trafficColliders.length >= 1);
  assert.ok(trafficColliders[0].radius >= 1.5);
  cityMgr.dispose(cityScene);
});

