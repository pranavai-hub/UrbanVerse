import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ALL_IRONRIDGE_BUILDINGS,
  GENERATED_IRONRIDGE_BUILDINGS,
  IRONRIDGE_12_DISTRICTS,
  IRONRIDGE_BUS_STOPS,
  IRONRIDGE_INDUSTRIAL_CENTER,
  IRONRIDGE_INTERACTABLES,
  IRONRIDGE_LANDMARK_BUILDINGS,
  getIronridgeDistrict12At,
  ironridgeOperations,
  isInsideIronridgeBounds,
} from './ironridgeIndustrial';
import { getDistrictNameAt } from './cities/worldData';
import {
  VICE_BAY_INTERACTABLES,
  findNearestViceBayInteractable,
  getBusScheduleInfo,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import {
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  globalGPSManager,
} from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, findNearbyShopZone } from '../shops/shopCatalog';
import { IRONRIDGE_CITIZENS } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';
import { sampleBiomeAndHeight, sampleHighwayCorridorAt } from './islandGeography';

test('Phase 14.1: All 12 Ironridge Industrial Zone districts cover every required industrial sector and resolve cleanly', () => {
  assert.equal(IRONRIDGE_12_DISTRICTS.length, 12, 'Expected 12 Ironridge industrial districts');
  assert.equal(IRONRIDGE_INDUSTRIAL_CENTER.x, -1100);
  assert.equal(IRONRIDGE_INDUSTRIAL_CENTER.z, -3300);
  assert.equal(IRONRIDGE_INDUSTRIAL_CENTER.y, 6.0);

  const requiredNames = [
    'Heavy Manufacturing District',
    'Light Manufacturing District',
    'Steel and Metalworks District',
    'Automotive Assembly District',
    'Chemical and Materials District',
    'Logistics and Distribution District',
    'Freight Railway Terminal',
    'Industrial Warehouse District',
    'Research and Technology Park',
    'Industrial Administration District',
    'Energy and Utilities District',
    'Industrial Maintenance District',
  ];

  for (const reqName of requiredNames) {
    const found = IRONRIDGE_12_DISTRICTS.find((d) => d.name === reqName);
    assert.ok(found, `Missing required Ironridge district: ${reqName}`);
    assert.ok(found.noiseLevelDb >= 60 && found.noiseLevelDb <= 105);
    assert.ok(found.speedLimitKmh >= 30 && found.speedLimitKmh <= 60);
    assert.ok(isInsideIronridgeBounds(found.centerX, found.centerZ));

    const resolved = getIronridgeDistrict12At(found.centerX, found.centerZ);
    assert.ok(resolved, `Expected district lookup at (${found.centerX}, ${found.centerZ})`);
    assert.equal(resolved.id, found.id);

    const worldLabel = getDistrictNameAt(found.centerX, found.centerZ);
    assert.equal(
      worldLabel,
      found.name,
      `Expected getDistrictNameAt to return "${found.name}", got "${worldLabel}"`
    );
  }
});

test('Phase 14.2: 38 Ironridge industrial structures (15 enterable multi-room factories + 23 detailed structures) have zero overlap with each other, roads, or railway tracks', () => {
  assert.equal(IRONRIDGE_LANDMARK_BUILDINGS.length, 15, 'Expected 15 enterable Ironridge landmark facilities');
  assert.equal(GENERATED_IRONRIDGE_BUILDINGS.length, 23, 'Expected 23 detailed non-box Ironridge structures');
  assert.equal(ALL_IRONRIDGE_BUILDINGS.length, 38, 'Expected 38 total Ironridge industrial structures');

  // Verify no pair of buildings overlaps in AABB
  for (let i = 0; i < ALL_IRONRIDGE_BUILDINGS.length; i++) {
    const a = ALL_IRONRIDGE_BUILDINGS[i];
    assert.ok(a.maxX > a.minX && a.maxZ > a.minZ, `Invalid AABB for ${a.id}`);
    for (let j = i + 1; j < ALL_IRONRIDGE_BUILDINGS.length; j++) {
      const b = ALL_IRONRIDGE_BUILDINGS[j];
      const overlapX = a.minX < b.maxX && a.maxX > b.minX;
      const overlapZ = a.minZ < b.maxZ && a.maxZ > b.minZ;
      assert.equal(
        overlapX && overlapZ,
        false,
        `Building AABB overlap detected between ${a.id} and ${b.id}`
      );
    }
  }

  // Verify no building overlaps the dual freight railway tracks (X = -1088, X = -1080) or main N-S road centerlines (X = -1210, -1100, -985)
  const protectedXCorridors = [-1210, -1100, -1088, -1080, -985];
  const protectedZCorridors = [-3415, -3300, -3195, -3110];
  for (const b of ALL_IRONRIDGE_BUILDINGS) {
    for (const rx of protectedXCorridors) {
      assert.equal(
        b.minX < rx - 2 && b.maxX > rx + 2,
        false,
        `Building ${b.id} blocks N-S road/rail corridor X=${rx}`
      );
    }
    for (const rz of protectedZCorridors) {
      assert.equal(
        b.minZ < rz - 2 && b.maxZ > rz + 2,
        false,
        `Building ${b.id} blocks E-W road corridor Z=${rz}`
      );
    }
  }

  // Verify all 15 enterable landmark buildings have walk-in doorways, ground floor (6.0 m), staircase, and upper control room/office floor (10.2 m)
  for (const b of IRONRIDGE_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `Expected ${b.id} to be enterable`);
    const door = b.walkInDoor ?? b.interiorDoor;
    assert.ok(door, `Expected walkInDoor on ${b.id}`);

    // Character can walk through doorway without being blocked by exterior walls
    const doorCol = resolveBuildingCollision(door.x, door.z, 0.42, ALL_IRONRIDGE_BUILDINGS, false);
    assert.equal(doorCol.collided, false, `Doorway of ${b.id} should allow character passage`);

    // Ground floor falls back to terrain apron (6.0 m) when not on stairs/mezzanine
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const groundFloorY = getInteriorFloorElevationAt(cx, cz, 6.0);
    assert.equal(groundFloorY, null, `Expected ground floor terrain fallback inside ${b.id}`);

    // Inside upper control room / office mezzanine resolves to 10.2 m when on Floor 2
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const doorSide = b.walkInDoor?.side ?? b.interiorDoorSide ?? 'south';
    const mezOffsetX = doorSide === 'east' ? -w * 0.22 : doorSide === 'west' ? w * 0.22 : 0;
    const mezOffsetZ = doorSide === 'south' ? -d * 0.2 : 0;
    const upperFloorY = getInteriorFloorElevationAt(cx + mezOffsetX, cz + mezOffsetZ, 10.2);
    assert.equal(upperFloorY, 10.2, `Expected upper control room floor Y=10.2 inside ${b.id}`);
  }
});

test('Phase 14.3: Functional industrial operations & environmental systems execute real state changes and reward player economy payouts', () => {
  const before = ironridgeOperations.getState();
  assert.ok(before.steelOreTons > 0);
  assert.ok(before.gridPowerMw >= 100);

  // 1. Heavy Manufacturing / Blast Furnace production cycle
  const prodRes = ironridgeOperations.executeInteraction('int_ir_foundry_smelt_console');
  assert.ok(prodRes && prodRes.success);
  assert.ok(prodRes.cashReward > 0, 'Production cycle should award contract bonus');
  assert.equal(prodRes.stateSnapshot.productionCycleCount, before.productionCycleCount + 1);
  assert.equal(prodRes.stateSnapshot.alloyIngots, before.alloyIngots + 10);

  // 2. Intermodal Gantry Crane rail container transfer
  const craneRes = ironridgeOperations.executeInteraction('int_ir_gantry_crane_control');
  assert.ok(craneRes && craneRes.success);
  assert.ok(craneRes.cashReward > 0);
  assert.ok(craneRes.stateSnapshot.trainLoadedCrates > prodRes.stateSnapshot.trainLoadedCrates);

  // 3. Warehouse WMS inventory replenishment
  const whRes = ironridgeOperations.executeInteraction('int_ir_warehouse_inventory_terminal');
  assert.ok(whRes && whRes.success);
  assert.ok(whRes.cashReward > 0);
  assert.ok(whRes.stateSnapshot.warehousePalletCount > craneRes.stateSnapshot.warehousePalletCount);

  // 4. Quality inspection metrology scan
  const qaRes = ironridgeOperations.executeInteraction('int_ir_quality_inspection_scanner');
  assert.ok(qaRes && qaRes.success);
  assert.ok(qaRes.cashReward > 0);
  assert.equal(qaRes.stateSnapshot.certifiedBatchCount, whRes.stateSnapshot.certifiedBatchCount + 1);

  // 5. Hydraulic machinery maintenance overhaul restores 100% health
  const maintRes = ironridgeOperations.executeInteraction('int_ir_maintenance_hydraulic_lift');
  assert.ok(maintRes && maintRes.success);
  assert.equal(maintRes.stateSnapshot.equipmentHealthPct, 100);

  // 6. Electrostatic emission scrubber purge activates scrubbers and reduces PPM
  const scrubRes = ironridgeOperations.executeInteraction('int_ir_emission_scrubber_control');
  assert.ok(scrubRes && scrubRes.success);
  assert.equal(scrubRes.stateSnapshot.scrubberActive, true);
  assert.ok(scrubRes.stateSnapshot.emissionPpm <= maintRes.stateSnapshot.emissionPpm);

  // 7. Water clarification & scrap metal recycling cycle
  const waterRes = ironridgeOperations.executeInteraction('int_ir_water_treatment_console');
  assert.ok(waterRes && waterRes.success);
  assert.ok(waterRes.stateSnapshot.waterPurityPct >= 95);
  assert.ok(waterRes.stateSnapshot.recycledScrapTons > scrubRes.stateSnapshot.recycledScrapTons);

  // 8. Heavy Truck Weighbridge gross axle weight clearance
  const weighRes = ironridgeOperations.executeInteraction('int_ir_weigh_station_scale');
  assert.ok(weighRes && weighRes.success);
  assert.ok(weighRes.cashReward > 0);
  assert.equal(weighRes.stateSnapshot.weighedTruckCount, waterRes.stateSnapshot.weighedTruckCount + 1);
});

test('Phase 14.4: 48 Ironridge interactables, 4 Route 401 Shuttle stops, and 5 industrial shop zones are registered and reachable', () => {
  assert.ok(IRONRIDGE_INTERACTABLES.length >= 45, `Expected >=45 Ironridge interactables, got ${IRONRIDGE_INTERACTABLES.length}`);
  for (const item of IRONRIDGE_INTERACTABLES) {
    const inGlobal = VICE_BAY_INTERACTABLES.some((g) => g.id === item.id);
    assert.equal(inGlobal, true, `Interactable ${item.id} missing from VICE_BAY_INTERACTABLES`);
  }

  // Verify nearest interactable lookup works inside Titan Heavy Manufacturing at Y=6.0
  const furnaceConsole = findNearestViceBayInteractable(-1270, 6.0, -3456);
  assert.ok(furnaceConsole);
  assert.equal(furnaceConsole.id, 'int_ir_foundry_smelt_console');

  // Verify Route 401 bus stops chain around all 4 stops
  assert.equal(IRONRIDGE_BUS_STOPS.length, 4);
  for (const stop of IRONRIDGE_BUS_STOPS) {
    const dest = getBusStopDestination(stop.id);
    assert.ok(dest, `Missing destination for Route 401 stop ${stop.id}`);
    assert.notEqual(dest.id, stop.id);
    const info = getBusScheduleInfo(stop.id, 14);
    assert.ok(info && info.routeCode === 'Route 401', `Expected Route 401 schedule info, got ${JSON.stringify(info)}`);
  }

  // Verify 5 Ironridge shops and 6 industrial items
  const irShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_ir_'));
  assert.equal(irShops.length, 5, 'Expected 5 Ironridge shop zones');
  const irItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_ir_'));
  assert.equal(irItems.length, 6, 'Expected 6 Ironridge industrial shop items');
  const nearCanteen = findNearbyShopZone(-1152, -3148);
  assert.ok(nearCanteen);
  assert.equal(nearCanteen.id, 'shop_ir_worker_canteen');
});

test('Phase 14.5: 28 Ironridge GPS road nodes & 36 heavy-vehicle road edges route cleanly from Vice Bay, Metrovale, and Sunridge Hills', () => {
  const irNodes = ROAD_GRAPH_NODES.filter((n) => n.id.startsWith('ir_'));
  assert.equal(irNodes.length, 28, `Expected 28 Ironridge GPS road nodes, got ${irNodes.length}`);
  const irEdges = ROAD_GRAPH_EDGES.filter(
    (e) => e.from.startsWith('ir_') || e.to.startsWith('ir_')
  );
  assert.ok(irEdges.length >= 36, `Expected >=36 Ironridge GPS edges, got ${irEdges.length}`);

  // Route from Vice Bay (0, 14) to Ironridge Intermodal Rail Terminal (-1032, -3348)
  const fromViceBay = globalGPSManager.calculateRoute(
    { x: 0, y: 0, z: 14 },
    { x: -1032, y: 6, z: -3348 },
    'driving'
  );
  assert.ok(fromViceBay.waypoints.length >= 4);
  assert.ok(fromViceBay.totalDistanceMeters > 2500);

  // Route from Metrovale Sovereign Roundabout (-2400, -5400) to Ironridge Blast Furnace (-1162, -3448)
  const fromMetrovale = globalGPSManager.calculateRoute(
    { x: -2400, y: 8, z: -5400 },
    { x: -1162, y: 6, z: -3448 },
    'driving'
  );
  assert.ok(fromMetrovale.waypoints.length >= 4);
  assert.ok(fromMetrovale.totalDistanceMeters > 1800);

  // Route from Sunridge Hills (-13600, 5400) to Ironridge Admin Gate (-1122, -3192)
  const fromSunridge = globalGPSManager.calculateRoute(
    { x: -13600, y: 28, z: 5400 },
    { x: -1122, y: 6, z: -3192 },
    'driving'
  );
  assert.ok(fromSunridge.waypoints.length >= 5);
  assert.ok(fromSunridge.totalDistanceMeters > 10000);
});

test('Phase 14.6: 16 persistent named Ironridge industrial NPCs and 10 freight/industrial traffic vehicles operate with authentic schedules and roles', () => {
  assert.equal(IRONRIDGE_CITIZENS.length, 16, 'Expected 16 persistent named Ironridge NPCs');
  for (const npc of IRONRIDGE_CITIZENS) {
    assert.ok(npc.schedule.length >= 4, `Expected >=4 schedule slots for ${npc.id}`);
    assert.ok(npc.dialogues.greeting.length > 10);
    assert.ok(npc.dialogues.work.length > 10);
    for (const slot of npc.schedule) {
      assert.equal(slot.targetPos.y, 6.14, `Expected Y=6.14 for Ironridge NPC ${npc.id}`);
    }
  }

  const scene = new THREE.Scene();
  const livingCity = new LivingCityManager(scene);
  const irFleet = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_ir_'));
  assert.equal(irFleet.length, 10, 'Expected 10 Ironridge industrial traffic vehicles');
  const route401Bus = irFleet.find((v) => v.id === 'veh_ir_route_401_bus');
  assert.ok(route401Bus);
  assert.equal(route401Bus.isTransitBus, true);
  livingCity.dispose(scene);
});

test('Phase 14.7: Ironridge plateau elevation is locked at 6.0 m with zero highway corridor bump inside plateauRadius', () => {
  const centerSample = sampleBiomeAndHeight(-1100, -3300);
  assert.equal(centerSample.isLand, true);
  assert.equal(Math.round(centerSample.height * 10) / 10, 6.0);

  const hwyAtIronridge = sampleHighwayCorridorAt(-1100, -3300);
  assert.ok(
    hwyAtIronridge.roadY <= 6.01,
    `Expected roadY <= 6.01 inside Ironridge plateau, got ${hwyAtIronridge.roadY}`
  );
});
