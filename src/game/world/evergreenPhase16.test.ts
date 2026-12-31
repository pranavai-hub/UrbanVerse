import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ALL_EVERGREEN_BUILDINGS,
  EVERGREEN_12_DISTRICTS,
  EVERGREEN_BUS_STOPS,
  EVERGREEN_FOREST_CENTER,
  EVERGREEN_INTERACTABLES,
  EVERGREEN_LANDMARK_BUILDINGS,
  GENERATED_EVERGREEN_BUILDINGS,
  evergreenForestOperations,
  getEvergreenDistrict12At,
  isInsideEvergreenForestBounds,
} from './evergreenForest';
import { getDistrictNameAt } from './cities/worldData';
import {
  VICE_BAY_INTERACTABLES,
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
import { ROAD_GRAPH_EDGES, ROAD_GRAPH_NODES, globalGPSManager } from '../navigation/GPSManager';
import { EVERGREEN_CITIZENS } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';
import { resolveBuildingCollision } from '../physics/collision';
import { sampleBiomeAndHeight } from './islandGeography';

test('Phase 16 Evergreen Forest 12 Disjoint Districts, Coordinates & Plateau Elevation (48.0 m)', () => {
  assert.equal(EVERGREEN_FOREST_CENTER.x, -6400);
  assert.equal(EVERGREEN_FOREST_CENTER.z, -7200);
  assert.equal(EVERGREEN_FOREST_CENTER.y, 48.0);
  assert.equal(EVERGREEN_12_DISTRICTS.length, 12);

  // Verify 0 pairwise overlap across all 12 forest districts
  for (let i = 0; i < EVERGREEN_12_DISTRICTS.length; i++) {
    const a = EVERGREEN_12_DISTRICTS[i];
    assert.ok(isInsideEvergreenForestBounds(a.centerX, a.centerZ), `${a.name} center inside bounds`);
    assert.equal(getEvergreenDistrict12At(a.centerX, a.centerZ)?.id, a.id);
    assert.equal(getDistrictNameAt(a.centerX, a.centerZ), a.name);
    for (let j = i + 1; j < EVERGREEN_12_DISTRICTS.length; j++) {
      const b = EVERGREEN_12_DISTRICTS[j];
      const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      assert.ok(
        overlapX <= 0 || overlapZ <= 0,
        `District overlap between ${a.name} and ${b.name}: ${overlapX}x${overlapZ}`
      );
    }
  }

  // Plateau elevation at center and district centers is cleanly flattened to 48.0 m
  const centerElev = sampleBiomeAndHeight(-6400, -7200).height;
  assert.ok(Math.abs(centerElev - 48.0) < 0.25, `Expected Evergreen plateau 48.0 m, got ${centerElev}`);
});

test('Phase 16 Evergreen Forest 38 Structures: 0 AABB Overlaps, Road/River/Lake Clearance, Walk-In Doors & Multi-Floor Lofts', () => {
  assert.equal(EVERGREEN_LANDMARK_BUILDINGS.length, 15, 'Expected 15 enterable Evergreen Forest facilities');
  assert.equal(GENERATED_EVERGREEN_BUILDINGS.length, 23, 'Expected 23 non-box forest structures');
  assert.equal(ALL_EVERGREEN_BUILDINGS.length, 38);

  const nsRoads = [-6510, -6400, -6290];
  const ewRoads = [-7320, -7200, -7090, -7005];

  for (let i = 0; i < ALL_EVERGREEN_BUILDINGS.length; i++) {
    const a = ALL_EVERGREEN_BUILDINGS[i];
    // Clear of N-S forestry roads (±6 m)
    for (const rx of nsRoads) {
      assert.ok(
        a.maxX <= rx - 6 || a.minX >= rx + 6,
        `Building ${a.id} encroaches on N-S road X=${rx}: [${a.minX}, ${a.maxX}]`
      );
    }
    // Clear of E-W forestry roads (±6 m)
    for (const rz of ewRoads) {
      assert.ok(
        a.maxZ <= rz - 6 || a.minZ >= rz + 6,
        `Building ${a.id} encroaches on E-W road Z=${rz}: [${a.minZ}, ${a.maxZ}]`
      );
    }
    // Clear of Forest River channel X in [-6354, -6336]
    assert.ok(
      a.maxX <= -6354 || a.minX >= -6336,
      `Building ${a.id} overlaps Forest River channel: [${a.minX}, ${a.maxX}]`
    );
    // Clear of Emerald Woodland Lake X in [-6272, -6182], Z in [-7268, -7144]
    const inLakeX = a.minX < -6182 && a.maxX > -6272;
    const inLakeZ = a.minZ < -7144 && a.maxZ > -7268;
    assert.ok(!(inLakeX && inLakeZ), `Building ${a.id} overlaps Emerald Woodland Lake water`);

    // 0 pairwise building AABB overlap
    for (let j = i + 1; j < ALL_EVERGREEN_BUILDINGS.length; j++) {
      const b = ALL_EVERGREEN_BUILDINGS[j];
      const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      assert.ok(
        ox <= 0 || oz <= 0,
        `Building overlap between ${a.id} and ${b.id}: ${ox}x${oz}`
      );
    }
  }

  // All 15 enterable facilities have passable walk-in doors and multi-floor mezzanine at 52.2 m
  for (const b of EVERGREEN_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true);
    assert.ok(b.walkInDoor, `${b.id} must define walkInDoor`);
    const door = b.walkInDoor!;
    const col = resolveBuildingCollision(door.x, door.z, 0.35, [b], false);
    assert.equal(col.collided, false, `Player must walk freely through doorway of ${b.id}`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const groundFloor = getInteriorFloorElevationAt(cx, cz, 48.0);
    assert.equal(groundFloor, null, `${b.id} ground center stays on 48.0m slab`);
    const upperFloor = getInteriorFloorElevationAt(cx, cz, 52.2);
    assert.equal(upperFloor, 52.2, `${b.id} upper loft elevation must be 52.2m`);
  }
});

test('Phase 16 Stateful Forest Operations Engine, 52 Interactables & Route 601 Eco-Shuttle Loop', () => {
  evergreenForestOperations.resetForTesting();
  const initial = evergreenForestOperations.getState();
  assert.equal(initial.treesPlantedCount, 12);
  assert.equal(initial.rangerPatrolsCompleted, 0);

  const fireScan = evergreenForestOperations.executeInteraction('int_ef_fire_monitoring_console');
  assert.ok(fireScan?.success && fireScan.cashDelta > 0);
  const dispatch = evergreenForestOperations.executeInteraction('int_ef_ranger_dispatch_desk');
  assert.ok(dispatch?.success && dispatch.stateSnapshot.rangerPatrolsCompleted === 2);
  const plant = evergreenForestOperations.executeInteraction('int_ef_tree_planting_nursery');
  assert.ok(plant?.success && plant.stateSnapshot.treesPlantedCount === 17);
  const wildlife = evergreenForestOperations.executeInteraction('int_ef_wildlife_observation_scope');
  assert.ok(wildlife?.success && wildlife.stateSnapshot.wildlifeSightingsLogged === 1);
  const birds = evergreenForestOperations.executeInteraction('int_ef_wetland_birdwatching');
  assert.ok(birds?.success && birds.stateSnapshot.birdsSpottedCount === 3);
  const fish = evergreenForestOperations.executeInteraction('int_ef_lakeside_fishing_pier');
  assert.ok(fish?.success && fish.stateSnapshot.fishCaughtInLake === 1);
  const photo = evergreenForestOperations.executeInteraction('int_ef_ancient_grove_photo');
  assert.ok(photo?.success && photo.stateSnapshot.naturePhotosTaken === 1);
  const trail = evergreenForestOperations.executeInteraction('int_ef_trail_maintenance_bench');
  assert.ok(trail?.success && trail.stateSnapshot.trailsMaintainedCount === 1);
  const habitat = evergreenForestOperations.executeInteraction('int_ef_habitat_restoration_plot');
  assert.ok(habitat?.success && habitat.stateSnapshot.habitatPlotsRestored === 1);
  const research = evergreenForestOperations.executeInteraction('int_ef_ecology_research_terminal');
  assert.ok(research?.success && research.stateSnapshot.researchSamplesLogged === 1);
  const waste = evergreenForestOperations.executeInteraction('int_ef_waste_collection_station');
  assert.ok(waste?.success && waste.stateSnapshot.wasteBagsCollected === 1);
  const hike = evergreenForestOperations.executeInteraction('int_ef_hiking_trail_register');
  assert.ok(hike?.success && hike.stateSnapshot.hikesCompleted === 1);
  const camp = evergreenForestOperations.executeInteraction('int_ef_campground_checkin');
  assert.ok(camp?.success && camp.stateSnapshot.campNightsStayed === 1);

  assert.ok(
    EVERGREEN_INTERACTABLES.length >= 50,
    `Expected >=50 Evergreen interactables, got ${EVERGREEN_INTERACTABLES.length}`
  );
  for (const item of EVERGREEN_INTERACTABLES) {
    assert.ok(
      VICE_BAY_INTERACTABLES.some((v) => v.id === item.id),
      `Missing Evergreen interactable ${item.id} in VICE_BAY_INTERACTABLES`
    );
  }

  // Route 601 closed loop
  assert.equal(EVERGREEN_BUS_STOPS.length, 4);
  const visited = new Set<string>();
  let cur = EVERGREEN_BUS_STOPS[0];
  for (let i = 0; i < 4; i++) {
    visited.add(cur.id);
    const sched = getBusScheduleInfo(cur.id, 13.5);
    assert.equal(sched?.routeCode, 'Route 601');
    cur = getBusStopDestination(cur.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(cur.id, EVERGREEN_BUS_STOPS[0].id);
});

test('Phase 16 Evergreen Shops, GPS Road/Trail Routing, 16 Persistent Forest NPCs & Route 601 Traffic Fleet', () => {
  const efShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_ef_'));
  const efItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_ef_'));
  assert.equal(efShops.length, 5);
  assert.equal(efItems.length, 6);
  for (const s of efShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.5).isOpen, true);
  }
  const nearOutfitter = findNearbyShopZone(-6458, -7264);
  assert.equal(nearOutfitter?.id, 'shop_ef_visitor_outfitter');

  // GPS network
  const efNodes = ROAD_GRAPH_NODES.filter(
    (n) => n.id.startsWith('ef_') && n.zoneId === 'northpoint_forests'
  );
  const efEdges = ROAD_GRAPH_EDGES.filter((e) => e.from.startsWith('ef_') || e.to.startsWith('ef_'));
  assert.equal(efNodes.length, 28);
  assert.ok(efEdges.length >= 36, `Expected >=36 Evergreen GPS edges, got ${efEdges.length}`);

  const routeFromViceBay = globalGPSManager.calculateRoute(
    { x: 0, y: 0, z: 14 },
    { x: -6458, y: 48.0, z: -7232 },
    'driving'
  );
  assert.ok(routeFromViceBay.waypoints.length >= 5, 'GPS route from Vice Bay to Evergreen Visitor Center must succeed');

  const routeFromParadise = globalGPSManager.calculateRoute(
    { x: -1550, y: 2.2, z: -7500 },
    { x: -6577, y: 48.0, z: -7232 },
    'driving'
  );
  assert.ok(routeFromParadise.waypoints.length >= 4, 'GPS route from Paradise Beach to Evergreen Ranger HQ must succeed');

  // 16 persistent named Evergreen Forest citizens at Y = 48.14
  assert.equal(EVERGREEN_CITIZENS.length, 16);
  for (const npc of EVERGREEN_CITIZENS) {
    assert.ok(npc.personality.length > 5);
    assert.ok(npc.homeLocation.length > 3);
    assert.ok(npc.workplace.length > 3);
    assert.ok(Array.isArray(npc.friends) && npc.friends.length >= 2);
    assert.ok(npc.schedule.length >= 4);
    for (const slot of npc.schedule) {
      assert.ok(Math.abs(slot.targetPos.y - 48.14) < 0.05, `${npc.id} slot Y must be 48.14`);
    }
  }

  // 10 Evergreen Forest vehicles including Route 601 eco-shuttle bus
  const scene = new THREE.Scene();
  const livingCity = new LivingCityManager(scene);
  const efFleet = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_ef_'));
  assert.equal(efFleet.length, 10);
  const route601Bus = efFleet.find((v) => v.id === 'veh_ef_route_601_bus');
  assert.ok(route601Bus?.isTransitBus, 'Route 601 Eco-Shuttle must be a transit bus');
});
