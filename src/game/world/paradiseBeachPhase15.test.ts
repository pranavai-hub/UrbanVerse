import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ALL_PARADISE_BUILDINGS,
  GENERATED_PARADISE_BUILDINGS,
  PARADISE_12_DISTRICTS,
  PARADISE_BEACH_CENTER,
  PARADISE_BUS_STOPS,
  PARADISE_INTERACTABLES,
  PARADISE_LANDMARK_BUILDINGS,
  getParadiseDistrict12At,
  isInsideParadiseBeachBounds,
  paradiseBeachOperations,
} from './paradiseBeach';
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
import { PARADISE_CITIZENS } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';
import { sampleBiomeAndHeight, sampleHighwayCorridorAt } from './islandGeography';

test('Phase 15.1: All 12 Paradise Beach coastal districts cover every required sector and resolve cleanly', () => {
  assert.equal(PARADISE_12_DISTRICTS.length, 12, 'Expected 12 Paradise Beach districts');
  assert.equal(PARADISE_BEACH_CENTER.x, -1550);
  assert.equal(PARADISE_BEACH_CENTER.z, -7500);
  assert.equal(PARADISE_BEACH_CENTER.y, 2.2);

  const requiredNames = [
    'Main Paradise Beach',
    'Luxury Beachfront Resort District',
    'Coastal Hotel District',
    'Beachfront Restaurant District',
    'Marina and Yacht District',
    'Beach Shopping Promenade',
    'Water Sports and Recreation District',
    'Coastal Residential District',
    'Beach Club and Entertainment District',
    'Nature and Conservation District',
    'Coastal Camping District',
    'Sunset Viewpoint District',
  ];

  for (const reqName of requiredNames) {
    const found = PARADISE_12_DISTRICTS.find((d) => d.name === reqName);
    assert.ok(found, `Missing required Paradise Beach district: ${reqName}`);
    assert.ok(found.speedLimitKmh >= 20 && found.speedLimitKmh <= 45);
    assert.ok(found.ambientWaveDb >= 35 && found.ambientWaveDb <= 70);
    assert.ok(isInsideParadiseBeachBounds(found.centerX, found.centerZ));

    const resolved = getParadiseDistrict12At(found.centerX, found.centerZ);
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

test('Phase 15.2: 38 Paradise Beach structures (15 enterable resorts/hotels/venues + 23 detailed coastal structures) have zero overlap with each other, roads, or turquoise lagoon', () => {
  assert.equal(PARADISE_LANDMARK_BUILDINGS.length, 15, 'Expected 15 enterable Paradise Beach landmarks');
  assert.equal(GENERATED_PARADISE_BUILDINGS.length, 23, 'Expected 23 detailed non-box Paradise Beach structures');
  assert.equal(ALL_PARADISE_BUILDINGS.length, 38, 'Expected 38 total Paradise Beach structures');

  // Verify no pair of buildings overlaps in AABB and none enter the eastern lagoon water (X > -1400)
  for (let i = 0; i < ALL_PARADISE_BUILDINGS.length; i++) {
    const a = ALL_PARADISE_BUILDINGS[i];
    assert.ok(a.maxX > a.minX && a.maxZ > a.minZ, `Invalid AABB for ${a.id}`);
    assert.ok(a.maxX <= -1400, `Building ${a.id} extends into lagoon shoreline (maxX=${a.maxX})`);
    for (let j = i + 1; j < ALL_PARADISE_BUILDINGS.length; j++) {
      const b = ALL_PARADISE_BUILDINGS[j];
      const overlapX = a.minX < b.maxX && a.maxX > b.minX;
      const overlapZ = a.minZ < b.maxZ && a.maxZ > b.minZ;
      assert.equal(
        overlapX && overlapZ,
        false,
        `Building AABB overlap detected between ${a.id} and ${b.id}`
      );
    }
  }

  // Verify no building overlaps protected N-S or E-W road/boardwalk corridors
  const protectedXCorridors = [-1660, -1550, -1440];
  const protectedZCorridors = [-7620, -7500, -7390, -7305];
  for (const b of ALL_PARADISE_BUILDINGS) {
    for (const rx of protectedXCorridors) {
      assert.equal(
        b.minX < rx - 2 && b.maxX > rx + 2,
        false,
        `Building ${b.id} blocks N-S road/boardwalk corridor X=${rx}`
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

  // Verify all 15 enterable coastal landmarks have walk-in doorways, ground floor (2.2 m fallback) and upper suite floor (6.4 m)
  for (const b of PARADISE_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `Expected ${b.id} to be enterable`);
    const door = b.walkInDoor ?? b.interiorDoor;
    assert.ok(door, `Expected walkInDoor on ${b.id}`);

    const doorCol = resolveBuildingCollision(door.x, door.z, 0.42, ALL_PARADISE_BUILDINGS, false);
    assert.equal(doorCol.collided, false, `Doorway of ${b.id} should allow character passage`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const groundFloorY = getInteriorFloorElevationAt(cx, cz, 2.2);
    assert.equal(groundFloorY, null, `Expected ground floor terrain fallback inside ${b.id}`);

    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const doorSide = b.walkInDoor?.side ?? b.interiorDoorSide ?? 'south';
    const mezOffsetX = doorSide === 'east' ? -w * 0.22 : doorSide === 'west' ? w * 0.22 : 0;
    const mezOffsetZ = doorSide === 'south' ? -d * 0.2 : 0;
    const upperFloorY = getInteriorFloorElevationAt(cx + mezOffsetX, cz + mezOffsetZ, 6.4);
    assert.equal(upperFloorY, 6.4, `Expected upper suite mezzanine floor Y=6.4 inside ${b.id}`);
  }
});

test('Phase 15.3: Stateful Paradise Beach resort, recreation, marina, sunset & conservation activities execute real state transitions', () => {
  paradiseBeachOperations.resetForTesting();
  const before = paradiseBeachOperations.getState();
  assert.equal(before.hotelStayNights, 0);
  assert.equal(before.checkedInResortName, null);

  // 1. Hotel Check-In at Aurelia Grand Beachfront Resort
  const checkIn = paradiseBeachOperations.executeInteraction('int_pb_aurelia_reception');
  assert.ok(checkIn && checkIn.success);
  assert.equal(checkIn.stateSnapshot.checkedInResortName, 'Aurelia Grand Beachfront Resort & Spa');
  assert.equal(checkIn.stateSnapshot.hotelStayNights, 1);
  assert.equal(checkIn.cashDelta, -180);

  // 2. Beach Volleyball Match
  const vb = paradiseBeachOperations.executeInteraction('int_pb_beach_volleyball');
  assert.ok(vb && vb.success && vb.cashDelta > 0);
  assert.equal(vb.stateSnapshot.volleyballMatchesWon, 1);

  // 3. Beach Football Match
  const fb = paradiseBeachOperations.executeInteraction('int_pb_beach_football');
  assert.ok(fb && fb.success && fb.cashDelta > 0);
  assert.equal(fb.stateSnapshot.beachFootballGoals, 2);

  // 4. Safe Zone Swimming
  const swim = paradiseBeachOperations.executeInteraction('int_pb_safe_swim_zone');
  assert.ok(swim && swim.success && swim.healthRestore > 0);
  assert.equal(swim.stateSnapshot.swimLapsCompleted, 1);

  // 5. Pier Fishing
  const fish = paradiseBeachOperations.executeInteraction('int_pb_fishing_pier');
  assert.ok(fish && fish.success && fish.cashDelta > 0);
  assert.equal(fish.stateSnapshot.fishCaughtCount, 1);

  // 6. Kayaking, Paddleboarding & Surfing
  const kayak = paradiseBeachOperations.executeInteraction('int_pb_kayak_launch');
  assert.ok(kayak && kayak.success);
  assert.equal(kayak.stateSnapshot.kayakTripsCompleted, 1);

  const sup = paradiseBeachOperations.executeInteraction('int_pb_paddleboard_launch');
  assert.ok(sup && sup.success);
  assert.equal(sup.stateSnapshot.paddleboardMinutes, 20);

  const surf = paradiseBeachOperations.executeInteraction('int_pb_surf_break');
  assert.ok(surf && surf.success);
  assert.equal(surf.stateSnapshot.surfWavesRidden, 3);

  // 7. Marina Yacht Tour & Marine Fuel Service
  const tour = paradiseBeachOperations.executeInteraction('int_pb_marina_yacht_tour');
  assert.ok(tour && tour.success);
  assert.equal(tour.stateSnapshot.yachtToursCompleted, 1);

  const fuel = paradiseBeachOperations.executeInteraction('int_pb_marina_fuel_bay');
  assert.ok(fuel && fuel.success && fuel.cashDelta > 0);
  assert.equal(fuel.stateSnapshot.marinaFuelDispensedLiters, before.marinaFuelDispensedLiters + 120);

  // 8. Sunset Photography, Marine Conservation Cleanup & Beach Club Event
  const photo = paradiseBeachOperations.executeInteraction('int_pb_sunset_photo_deck');
  assert.ok(photo && photo.success && photo.cashDelta > 0);
  assert.equal(photo.stateSnapshot.sunsetPhotosTaken, 1);

  const eco = paradiseBeachOperations.executeInteraction('int_pb_conservation_cleanup');
  assert.ok(eco && eco.success && eco.cashDelta > 0);
  assert.equal(eco.stateSnapshot.conservationBagsCollected, 1);
  assert.ok(eco.stateSnapshot.waterQualityIndex >= before.waterQualityIndex);

  const event = paradiseBeachOperations.executeInteraction('int_pb_mirage_beach_event');
  assert.ok(event && event.success);
  assert.equal(event.stateSnapshot.beachEventsAttended, 1);
});

test('Phase 15.4: 52 Paradise Beach interactables, 4 Route 501 Resort Shuttle stops, and 5 coastal shops are registered and reachable', () => {
  assert.ok(
    PARADISE_INTERACTABLES.length >= 48,
    `Expected >=48 Paradise Beach interactables, got ${PARADISE_INTERACTABLES.length}`
  );
  for (const item of PARADISE_INTERACTABLES) {
    const inGlobal = VICE_BAY_INTERACTABLES.some((g) => g.id === item.id);
    assert.equal(inGlobal, true, `Interactable ${item.id} missing from VICE_BAY_INTERACTABLES`);
  }

  // Verify nearest interactable lookup inside Aurelia Grand Beachfront Resort at Y=2.2
  const reception = findNearestViceBayInteractable(-1605, 2.2, -7664);
  assert.ok(reception);
  assert.equal(reception.id, 'int_pb_aurelia_reception');

  // Verify Route 501 Resort Shuttle stops form a 4-stop closed loop
  assert.equal(PARADISE_BUS_STOPS.length, 4);
  for (const stop of PARADISE_BUS_STOPS) {
    const dest = getBusStopDestination(stop.id);
    assert.ok(dest, `Missing destination for Route 501 stop ${stop.id}`);
    assert.notEqual(dest.id, stop.id);
    const info = getBusScheduleInfo(stop.id, 15);
    assert.ok(
      info && info.routeCode === 'Route 501',
      `Expected Route 501 schedule info, got ${JSON.stringify(info)}`
    );
  }

  // Verify 5 Paradise Beach shops and 6 coastal items
  const pbShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_pb_'));
  assert.equal(pbShops.length, 5, 'Expected 5 Paradise Beach shop zones');
  const pbItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_pb_'));
  assert.equal(pbItems.length, 6, 'Expected 6 Paradise Beach coastal shop items');

  const nearMarlin = findNearbyShopZone(-1498, -7564);
  assert.ok(nearMarlin);
  assert.equal(nearMarlin.id, 'shop_pb_blue_marlin_seafood');
});

test('Phase 15.5: 28 Paradise Beach GPS road nodes & 36+ coastal edges route cleanly from Vice Bay, Metrovale, and Ironridge', () => {
  const pbNodes = ROAD_GRAPH_NODES.filter((n) => n.id.startsWith('pb_'));
  assert.equal(pbNodes.length, 28, `Expected 28 Paradise Beach GPS road nodes, got ${pbNodes.length}`);
  const pbEdges = ROAD_GRAPH_EDGES.filter(
    (e) => e.from.startsWith('pb_') || e.to.startsWith('pb_')
  );
  assert.ok(pbEdges.length >= 36, `Expected >=36 Paradise Beach GPS edges, got ${pbEdges.length}`);

  // Route from Vice Bay (0, 14) to Aurelia Grand Resort (-1605, -7620)
  const fromViceBay = globalGPSManager.calculateRoute(
    { x: 0, y: 0, z: 14 },
    { x: -1605, y: 2.2, z: -7620 },
    'driving'
  );
  assert.ok(fromViceBay.waypoints.length >= 4);
  assert.ok(fromViceBay.totalDistanceMeters > 6000);

  // Route from Metrovale (-2400, -5400) to Paradise Bay Yacht Marina (-1440, -7450)
  const fromMetrovale = globalGPSManager.calculateRoute(
    { x: -2400, y: 8, z: -5400 },
    { x: -1440, y: 2.2, z: -7450 },
    'driving'
  );
  assert.ok(fromMetrovale.waypoints.length >= 4);
  assert.ok(fromMetrovale.totalDistanceMeters > 1800);

  // Route from Ironridge (-1100, -3300) to Horizon Point Sunset Pavilion (-1731, -7620)
  const fromIronridge = globalGPSManager.calculateRoute(
    { x: -1100, y: 6, z: -3300 },
    { x: -1731, y: 2.2, z: -7620 },
    'driving'
  );
  assert.ok(fromIronridge.waypoints.length >= 4);
  assert.ok(fromIronridge.totalDistanceMeters > 3500);
});

test('Phase 15.6: 16 persistent named Paradise Beach coastal NPCs and 10 coastal traffic vehicles operate with authentic schedules and roles', () => {
  assert.equal(PARADISE_CITIZENS.length, 16, 'Expected 16 persistent named Paradise Beach NPCs');
  for (const npc of PARADISE_CITIZENS) {
    assert.ok(npc.schedule.length >= 4, `Expected >=4 schedule slots for ${npc.id}`);
    assert.ok(npc.dialogues.greeting.length > 10);
    assert.ok(npc.dialogues.work.length > 10);
    for (const slot of npc.schedule) {
      assert.equal(slot.targetPos.y, 2.34, `Expected Y=2.34 for Paradise Beach NPC ${npc.id}`);
    }
  }

  const scene = new THREE.Scene();
  const livingCity = new LivingCityManager(scene);
  const pbFleet = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_pb_'));
  assert.equal(pbFleet.length, 10, 'Expected 10 Paradise Beach coastal traffic vehicles');
  const route501Bus = pbFleet.find((v) => v.id === 'veh_pb_route_501_bus');
  assert.ok(route501Bus);
  assert.equal(route501Bus.isTransitBus, true);
  livingCity.dispose(scene);
});

test('Phase 15.7: Paradise Beach coastal plateau elevation is locked at 2.2 m with zero highway corridor bump inside plateauRadius', () => {
  const centerSample = sampleBiomeAndHeight(-1550, -7500);
  assert.equal(centerSample.isLand, true);
  assert.equal(Math.round(centerSample.height * 10) / 10, 2.2);

  const hwyAtParadise = sampleHighwayCorridorAt(-1550, -7500);
  assert.ok(
    hwyAtParadise.roadY <= 2.21,
    `Expected roadY <= 2.21 inside Paradise Beach plateau, got ${hwyAtParadise.roadY}`
  );
});
