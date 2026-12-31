import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  WESTRIDGE_CENTER,
  WESTRIDGE_12_DISTRICTS,
  WESTRIDGE_LANDMARK_BUILDINGS,
  WESTRIDGE_SUPPORT_BUILDINGS,
  ALL_WESTRIDGE_BUILDINGS,
  WESTRIDGE_BUS_STOPS,
  WESTRIDGE_INTERACTABLES,
  WestridgeCliffsOperationsEngine,
  getWestridgeDistrictAt,
  isInsideWestridgeRegion,
} from './westridgeCliffs';
import { buildWestridgeCliffs } from './westridgeBuilder';
import { getDistrictNameAt } from './cities/worldData';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import { NPCSystemManager, WESTRIDGE_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Phase 21 Westridge Cliffs: 12 coastal cliff districts, 38 structures, 15 enterable landmarks & GPS routing', () => {
  assert.equal(WESTRIDGE_CENTER.x, -21400);
  assert.equal(WESTRIDGE_CENTER.z, -800);
  assert.equal(WESTRIDGE_CENTER.y, 46.0);
  assert.equal(WESTRIDGE_12_DISTRICTS.length, 12);
  assert.equal(WESTRIDGE_LANDMARK_BUILDINGS.length, 15);
  assert.equal(WESTRIDGE_SUPPORT_BUILDINGS.length, 23);
  assert.equal(ALL_WESTRIDGE_BUILDINGS.length, 38);
  assert.equal(isInsideWestridgeRegion(-21400, -800), true);
  assert.equal(isInsideWestridgeRegion(0, 0), false);

  for (const dist of WESTRIDGE_12_DISTRICTS) {
    const resolved = getWestridgeDistrictAt(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected Westridge district at (${dist.centerX}, ${dist.centerZ})`);
    const worldLabel = getDistrictNameAt(dist.centerX, dist.centerZ);
    assert.ok(worldLabel.includes(dist.name) || worldLabel.includes('Westridge'), `Unexpected label: ${worldLabel}`);
  }

  for (const b of WESTRIDGE_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    const door = b.walkInDoor;
    assert.ok(door, `${b.name} must have a walkInDoor`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, ALL_WESTRIDGE_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_WESTRIDGE_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 46, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route from Vice Bay must reach ${b.name}`);
  }
});

test('Phase 21 Westridge Cliffs: 52 interactables, Sea Cave portal, 5 shops, Route 1101 shuttle & 3D builder', () => {
  assert.equal(WESTRIDGE_INTERACTABLES.length, 52);
  assert.equal(WESTRIDGE_BUS_STOPS.length, 4);

  let stop = WESTRIDGE_BUS_STOPS[0];
  const visited = new Set<string>();
  for (let i = 0; i < 4; i++) {
    visited.add(stop.id);
    stop = getBusStopDestination(stop.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(stop.id, WESTRIDGE_BUS_STOPS[0].id);

  const ops = new WestridgeCliffsOperationsEngine();
  const caveTopRes = ops.executeInteraction('int_wc_cove_stair_descend');
  assert.ok(caveTopRes !== null && caveTopRes.teleportTarget, 'Sea Cave top stairway must teleport to tidal cove beach');
  assert.equal(caveTopRes!.teleportTarget!.y, 42.4);

  const wcShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_wc_'));
  const wcItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_wc_'));
  assert.equal(wcShops.length, 5);
  assert.equal(wcItems.length, 6);
  for (const s of wcShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.0).isOpen, true);
  }

  const nearInt = findNearestViceBayInteractable(
    WESTRIDGE_INTERACTABLES[0].x,
    WESTRIDGE_INTERACTABLES[0].y,
    WESTRIDGE_INTERACTABLES[0].z
  );
  assert.ok(nearInt !== null);

  const b0 = WESTRIDGE_LANDMARK_BUILDINGS.find((b) => b.floors >= 2)!;
  const stairMidY = getInteriorFloorElevationAt(
    b0.minX + 7.5,
    b0.minZ + 8.3,
    46.0
  );
  assert.ok(stairMidY !== null && stairMidY > 46.5 && stairMidY <= 50.3);

  const handle = buildWestridgeCliffs();
  assert.equal(handle.hingeDoorMeshes.size, 15);
  assert.ok(handle.group.children.length > 50);
  handle.update(2.5, 0.016);
  handle.dispose();
});

test('Phase 21 Westridge Cliffs: 16 named coastal citizens & 10 regional traffic vehicles (Route 1101)', () => {
  assert.equal(WESTRIDGE_CITIZENS.length, 16);
  for (const c of WESTRIDGE_CITIZENS) {
    for (let h = 0; h < 24; h += 4) {
      const slot = getActiveScheduleSlot(c, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.allSimulated.filter((n) => n.profile.id.startsWith('npc_wc_')).length, 16);

  const livingCity = new LivingCityManager(scene);
  const wcVehicles = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_wc_'));
  assert.equal(wcVehicles.length, 10);
  assert.equal(wcVehicles.filter((v) => v.isTransitBus).length, 2);
  livingCity.update(0.05, -21400, -800, 14.0);
  npcMgr.dispose(scene);
  livingCity.dispose(scene);
});
