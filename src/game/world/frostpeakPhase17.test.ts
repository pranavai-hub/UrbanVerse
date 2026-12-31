import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  ALL_FROSTPEAK_BUILDINGS,
  FROSTPEAK_12_DISTRICTS,
  FROSTPEAK_BUS_STOPS,
  FROSTPEAK_CENTER,
  FROSTPEAK_INTERACTABLES,
  FROSTPEAK_LANDMARK_BUILDINGS,
  GENERATED_FROSTPEAK_BUILDINGS,
  FrostpeakOperationsEngine,
  getFrostpeakDistrict12At,
  isInsideFrostpeakBounds,
} from './frostpeakMountains';
import { getDistrictNameAt } from './cities/worldData';
import {
  VICE_BAY_INTERACTABLES,
  findNearestViceBayInteractable,
  getBusScheduleInfo,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import {
  SHOP_CATALOG,
  VICE_BAY_SHOP_ZONES,
  findNearbyShopZone,
  isShopOpenAtHour,
} from '../shops/shopCatalog';
import { GPSManager, ROAD_GRAPH_EDGES, ROAD_GRAPH_NODES } from '../navigation/GPSManager';
import { FROSTPEAK_CITIZENS, NPCSystemManager } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';
import { resolveBuildingCollision, groundHeightAt } from '../physics/collision';
import { sampleBiomeAndHeight } from './islandGeography';

test('Phase 17 Frostpeak Mountains: 12 Disjoint Alpine Districts, 395m Base Plateau & 567m Summit Metadata', () => {
  assert.equal(FROSTPEAK_CENTER.x, -11400);
  assert.equal(FROSTPEAK_CENTER.y, 395.0);
  assert.equal(FROSTPEAK_CENTER.z, -8900);
  assert.equal(FROSTPEAK_CENTER.summitPeakY, 567.0);
  assert.equal(FROSTPEAK_12_DISTRICTS.length, 12);
  assert.equal(isInsideFrostpeakBounds(-11400, -8900), true);
  assert.equal(isInsideFrostpeakBounds(0, 0), false);

  // Pairwise disjointness across all 12 mountain districts
  for (let i = 0; i < FROSTPEAK_12_DISTRICTS.length; i++) {
    const a = FROSTPEAK_12_DISTRICTS[i];
    assert.equal(a.number, i + 1);
    const resolved = getFrostpeakDistrict12At(a.centerX, a.centerZ);
    assert.equal(resolved?.id, a.id);
    assert.equal(getDistrictNameAt(a.centerX, a.centerZ), a.name);

    for (let j = i + 1; j < FROSTPEAK_12_DISTRICTS.length; j++) {
      const b = FROSTPEAK_12_DISTRICTS[j];
      const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      assert.ok(
        overlapX <= 0 || overlapZ <= 0,
        `Frostpeak districts ${a.name} and ${b.name} overlap (${overlapX} x ${overlapZ})`
      );
    }
  }

  // Plateau elevation stays stable around 395.0m across Frostpeak Mountains
  const centerHeight = sampleBiomeAndHeight(-11400, -8900).height;
  assert.ok(Math.abs(centerHeight - 395.0) < 0.5, `Expected ~395.0m at Frostpeak center, got ${centerHeight}`);
  assert.ok(Math.abs(groundHeightAt(-11400, -8900) - 395.0) < 0.5);
  assert.ok(Math.abs(sampleBiomeAndHeight(-11588, -9078).height - 395.0) < 0.8);
});

test('Phase 17 Frostpeak Mountains: 38 Structures, Zero AABB/Road/River/Lake Collisions & Walk-In Doorways', () => {
  assert.equal(FROSTPEAK_LANDMARK_BUILDINGS.length, 15);
  assert.equal(GENERATED_FROSTPEAK_BUILDINGS.length, 23);
  assert.equal(ALL_FROSTPEAK_BUILDINGS.length, 38);

  const verticalRoadXs = [-11510, -11400, -11290];
  const horizontalRoadZs = [-9020, -8900, -8790, -8705];

  for (let i = 0; i < ALL_FROSTPEAK_BUILDINGS.length; i++) {
    const a = ALL_FROSTPEAK_BUILDINGS[i];
    assert.ok(a.maxX > a.minX && a.maxZ > a.minZ, `Invalid bounds on ${a.id}`);

    // Must not overlap any mountain pass road
    for (const rx of verticalRoadXs) {
      const clearX = a.maxX <= rx - 7.5 || a.minX >= rx + 7.5;
      assert.ok(clearX, `Structure ${a.id} overlaps vertical road X=${rx}`);
    }
    for (const rz of horizontalRoadZs) {
      const clearZ = a.maxZ <= rz - 7.0 || a.minZ >= rz + 7.0;
      assert.ok(clearZ, `Structure ${a.id} overlaps horizontal road Z=${rz}`);
    }

    // Must not overlap Snowmelt River (X in [-11354, -11336])
    const clearRiver = a.maxX <= -11354 || a.minX >= -11336;
    assert.ok(clearRiver, `Structure ${a.id} overlaps Snowmelt River`);

    // Must not overlap Glacial Alpine Lake (X in [-11272, -11182], Z in [-8968, -8844])
    const overlapLakeX = Math.min(a.maxX, -11182) - Math.max(a.minX, -11272);
    const overlapLakeZ = Math.min(a.maxZ, -8844) - Math.max(a.minZ, -8968);
    assert.ok(
      overlapLakeX <= 0 || overlapLakeZ <= 0,
      `Structure ${a.id} overlaps Glacial Alpine Lake`
    );

    // Pairwise non-overlap across all 38 alpine structures
    for (let j = i + 1; j < ALL_FROSTPEAK_BUILDINGS.length; j++) {
      const b = ALL_FROSTPEAK_BUILDINGS[j];
      const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      assert.ok(ox <= 0 || oz <= 0, `Structures ${a.id} and ${b.id} overlap`);
    }
  }

  // Every enterable alpine building allows walking through its doorway and has upper loft floor at 399.2m
  for (const b of FROSTPEAK_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true);
    assert.ok(b.walkInDoor, `Missing walkInDoor on ${b.id}`);
    const doorCol = resolveBuildingCollision(
      b.walkInDoor!.x,
      b.walkInDoor!.z,
      0.42,
      ALL_FROSTPEAK_BUILDINGS,
      false
    );
    assert.equal(doorCol.collided, false, `Doorway blocked on ${b.id}`);
  }

  // Verify interior floor elevations: ground returns null, upper floor (2F) resolves to 399.2m
  const groundRes = getInteriorFloorElevationAt(-11458, -8964, 395.0);
  assert.equal(groundRes, null);
  const loftRes = getInteriorFloorElevationAt(-11458, -8964, 399.2);
  assert.equal(loftRes, 399.2);
});

test('Phase 17 Frostpeak Mountains: 52 Interactables, Stateful Operations, Aerial Cable-Car Teleport & Route 701', () => {
  assert.equal(FROSTPEAK_INTERACTABLES.length, 52);

  // Verify global registration in VICE_BAY_INTERACTABLES & spatial lookup at Y=395.0 and Y=399.2
  const cableUpObj = findNearestViceBayInteractable(-11459, 395.0, -8748);
  assert.equal(cableUpObj?.id, 'int_fp_cablecar_ride_up');
  const obsLiftF2 = findNearestViceBayInteractable(-11580, 399.2, -9078);
  assert.equal(obsLiftF2?.id, 'int_fp_obs_elev_f2');
  assert.ok(VICE_BAY_INTERACTABLES.some((i) => i.id === 'int_fp_observatory_telescope'));

  // Stateful FrostpeakOperationsEngine checks (including Aerial Cable-Car teleport targets)
  const ops = new FrostpeakOperationsEngine();
  const obsRes = ops.executeInteraction('int_fp_observatory_telescope');
  assert.ok(obsRes?.success && obsRes.cashDelta === 165);
  assert.equal(ops.getState().observatoryScansLogged, 1);

  const upRide = ops.executeInteraction('int_fp_cablecar_ride_up');
  assert.ok(upRide?.success && upRide.cashDelta === -15);
  assert.ok(upRide?.teleportTarget && upRide.teleportTarget.z < -9000 && upRide.teleportTarget.y === 395.0);

  const downRide = ops.executeInteraction('int_fp_cablecar_ride_down');
  assert.ok(downRide?.success && downRide.cashDelta === -15);
  assert.ok(downRide?.teleportTarget && downRide.teleportTarget.z > -8800 && downRide.teleportTarget.y === 395.0);
  assert.equal(ops.getState().cableCarRidesCompleted, 2);

  assert.equal(ops.executeInteraction('int_fp_rescue_dispatch')?.cashDelta, 170);
  assert.equal(ops.executeInteraction('int_fp_glaciology_ice_core')?.cashDelta, 160);
  assert.equal(ops.executeInteraction('int_fp_glacier_sensor_log')?.cashDelta, 140);
  assert.equal(ops.executeInteraction('int_fp_pass_snowplow_check')?.cashDelta, 150);
  assert.equal(ops.executeInteraction('int_fp_glacial_lake_fishing')?.cashDelta, 105);
  assert.equal(ops.executeInteraction('int_fp_summit_photography')?.cashDelta, 135);
  assert.equal(ops.executeInteraction('int_fp_alpine_hiking_register')?.cashDelta, 85);
  assert.equal(ops.executeInteraction('int_fp_resort_checkin')?.cashDelta, -75);
  assert.equal(ops.executeInteraction('int_fp_alpine_camp_checkin')?.cashDelta, -45);
  assert.equal(ops.executeInteraction('int_fp_clinic_triage')?.healthRestore, 100);
  assert.equal(ops.executeInteraction('int_fp_tavern_hearth')?.cashDelta, -25);
  assert.equal(ops.executeInteraction('int_fp_goat_overlook_scope')?.cashDelta, 95);

  // Route 701 closed 4-stop mountain shuttle loop
  assert.equal(FROSTPEAK_BUS_STOPS.length, 4);
  const visited = new Set<string>();
  let cur = FROSTPEAK_BUS_STOPS[0];
  for (let i = 0; i < FROSTPEAK_BUS_STOPS.length; i++) {
    visited.add(cur.id);
    const next = getBusStopDestination(cur.id);
    assert.ok(next, `Missing next stop for ${cur.id}`);
    cur = next!;
  }
  assert.equal(visited.size, 4);
  assert.equal(cur.id, FROSTPEAK_BUS_STOPS[0].id);

  const sched = getBusScheduleInfo(FROSTPEAK_BUS_STOPS[0].id, 9.25);
  assert.equal(sched?.routeCode, 'Route 701');
  assert.ok(sched?.routeName.includes('Frostpeak'));
});

test('Phase 17 Frostpeak Mountains: 5 Alpine Shops, 6 Items, 28 GPS Nodes, 16 NPCs & 10 Alpine Vehicles', () => {
  // 5 Shops & 6 Alpine Expedition Items
  const fpShops = VICE_BAY_SHOP_ZONES.filter((z) => z.id.startsWith('shop_fp_'));
  const fpItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_fp_'));
  assert.equal(fpShops.length, 5);
  assert.equal(fpItems.length, 6);
  for (const s of fpShops) {
    assert.equal(s.y, 395.15);
    assert.equal(findNearbyShopZone(s.x, s.z)?.id, s.id);
    assert.equal(isShopOpenAtHour(s.id, 14.0).isOpen, true);
  }

  // 28 GPS nodes & >=36 edges connected to Evergreen Forest & Vice Bay
  const fpNodes = ROAD_GRAPH_NODES.filter(
    (n) => n.id.startsWith('fp_') && n.zoneId === 'northpoint_mountains'
  );
  const fpEdges = ROAD_GRAPH_EDGES.filter(
    (e) => e.from.startsWith('fp_') || e.to.startsWith('fp_')
  );
  assert.equal(fpNodes.length, 28);
  assert.ok(fpEdges.length >= 36, `Expected >=36 Frostpeak edges, got ${fpEdges.length}`);

  const gps = new GPSManager();
  const routeFromEvergreen = gps.calculateRoute(
    { x: -6400, y: 48, z: -7200 },
    { x: -11588, y: 395, z: -9020 },
    'driving'
  );
  assert.ok(routeFromEvergreen.waypoints.length >= 4);
  const routeFromViceBay = gps.calculateRoute(
    { x: 0, y: 0, z: 0 },
    { x: -11458, y: 395, z: -8900 },
    'driving'
  );
  assert.ok(routeFromViceBay.waypoints.length >= 5);

  // 16 Persistent Named Alpine NPCs at Y = 395.14
  assert.equal(FROSTPEAK_CITIZENS.length, 16);
  for (const citizen of FROSTPEAK_CITIZENS) {
    assert.ok(citizen.schedule.length >= 4);
    for (const slot of citizen.schedule) {
      assert.equal(slot.targetPos.y, 395.14);
    }
  }
  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.frostpeakNpcs.length, 16);

  // 10 Alpine Traffic Vehicles including Route 701 Bus
  const trafficMgr = new LivingCityManager(scene);
  const fpVehicles = trafficMgr.getTrafficFleet().filter((v) => v.id.startsWith('veh_fp_'));
  assert.equal(fpVehicles.length, 10);
  const route701Bus = fpVehicles.find((v) => v.id === 'veh_fp_route_701_bus');
  assert.equal(route701Bus?.isTransitBus, true);
});
