import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  DREAMLAND_CENTER,
  DREAMLAND_12_DISTRICTS,
  DREAMLAND_WATER_ZONES,
  DREAMLAND_LANDMARK_BUILDINGS,
  DREAMLAND_SUPPORT_BUILDINGS,
  ALL_DREAMLAND_BUILDINGS,
  DREAMLAND_BUS_STOPS,
  DREAMLAND_INTERACTABLES,
  DreamlandOperationsEngine,
  getDreamlandDistrictAt,
  isInsideDreamlandRegion,
} from './dreamlandEntertainment';
import { buildDreamlandEntertainment } from './dreamlandBuilder';
import { getDistrictNameAt } from './cities/worldData';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import { NPCSystemManager, DREAMLAND_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Phase 24 Dreamland Entertainment: 12 districts, 38 structures, 15 enterable landmarks & GPS routing', () => {
  assert.equal(DREAMLAND_CENTER.x, -6600);
  assert.equal(DREAMLAND_CENTER.z, 4600);
  assert.equal(DREAMLAND_CENTER.y, 12.0);
  assert.equal(DREAMLAND_12_DISTRICTS.length, 12);
  assert.equal(DREAMLAND_WATER_ZONES.length, 2);
  assert.equal(DREAMLAND_LANDMARK_BUILDINGS.length, 15);
  assert.equal(DREAMLAND_SUPPORT_BUILDINGS.length, 23);
  assert.equal(ALL_DREAMLAND_BUILDINGS.length, 38);
  assert.equal(isInsideDreamlandRegion(-6600, 4600), true);
  assert.equal(isInsideDreamlandRegion(0, 0), false);

  for (const dist of DREAMLAND_12_DISTRICTS) {
    const resolved = getDreamlandDistrictAt(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected Dreamland district at (${dist.centerX}, ${dist.centerZ})`);
    const worldLabel = getDistrictNameAt(dist.centerX, dist.centerZ);
    assert.ok(worldLabel.includes(dist.name) || worldLabel.includes('Dreamland'), `Unexpected label: ${worldLabel}`);
  }

  for (const b of DREAMLAND_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    const door = b.walkInDoor;
    assert.ok(door, `${b.name} must have a walkInDoor`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, ALL_DREAMLAND_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_DREAMLAND_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 12.0, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route from Vice Bay must reach ${b.name}`);
  }
});

test('Phase 24 Dreamland Entertainment: 50+ interactables, ride boarding/ops, 5 shops, Route 1401 tram & 3D builder', () => {
  assert.ok(DREAMLAND_INTERACTABLES.length >= 50);
  assert.equal(DREAMLAND_BUS_STOPS.length, 4);

  let stop = DREAMLAND_BUS_STOPS[0];
  const visited = new Set<string>();
  for (let i = 0; i < 4; i++) {
    visited.add(stop.id);
    stop = getBusStopDestination(stop.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(stop.id, DREAMLAND_BUS_STOPS[0].id);

  const ops = new DreamlandOperationsEngine();
  const boardWheel = ops.executeInteraction('int_dl_ride_wheel_board');
  assert.ok(boardWheel !== null && boardWheel.creditDelta === 25);
  assert.equal(ops.getActiveBoardedRide(), 'observation_wheel');
  const exitWheel = ops.executeInteraction('int_dl_ride_wheel_board');
  assert.ok(exitWheel !== null && exitWheel.teleportTarget, 'Exiting observation wheel must return player to platform');
  assert.equal(ops.getActiveBoardedRide(), null);

  const pauseRes = ops.executeInteraction('int_dl_ops_pause_coaster');
  assert.ok(pauseRes !== null);
  assert.equal(ops.isRideRunning('roller_coaster'), false);
  ops.executeInteraction('int_dl_ops_reset_all_rides');
  assert.equal(ops.isRideRunning('roller_coaster'), true);

  const dlShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_dl_'));
  const dlItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_dl_'));
  assert.equal(dlShops.length, 5);
  assert.equal(dlItems.length, 6);
  for (const s of dlShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.0).isOpen, true);
  }

  const nearInt = findNearestViceBayInteractable(
    DREAMLAND_INTERACTABLES[0].x,
    DREAMLAND_INTERACTABLES[0].y,
    DREAMLAND_INTERACTABLES[0].z
  );
  assert.ok(nearInt !== null);

  const b2f = DREAMLAND_LANDMARK_BUILDINGS.find((b) => (b.floors ?? 1) >= 2)!;
  const stairMidY = getInteriorFloorElevationAt(
    b2f.minX + 7.5,
    b2f.minZ + 8.3,
    12.0
  );
  assert.ok(stairMidY !== null && stairMidY > 12.5 && stairMidY <= 16.5);

  const handle = buildDreamlandEntertainment();
  assert.equal(handle.hingeDoorMeshes.size, 15);
  assert.ok(handle.group.children.length > 50);
  handle.update(3.0, 0.016, ops);
  handle.dispose();
});

test('Phase 24 Dreamland Entertainment: 16 named park NPCs & 10 regional traffic vehicles (Route 1401)', () => {
  assert.equal(DREAMLAND_CITIZENS.length, 16);
  for (const c of DREAMLAND_CITIZENS) {
    for (let h = 0; h < 24; h += 4) {
      const slot = getActiveScheduleSlot(c, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.allSimulated.filter((n) => n.profile.id.startsWith('npc_dl_')).length, 16);

  const livingCity = new LivingCityManager(scene);
  const dlVehicles = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_dl_'));
  assert.equal(dlVehicles.length, 10);
  assert.equal(dlVehicles.filter((v) => v.isTransitBus).length, 2);
  livingCity.update(0.05, -6600, 4600, 14.0);
  npcMgr.dispose(scene);
  livingCity.dispose(scene);
});
