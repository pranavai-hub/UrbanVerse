import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  OCEANVIEW_CENTER,
  OCEANVIEW_12_DISTRICTS,
  OCEANVIEW_LANDMARK_BUILDINGS,
  OCEANVIEW_SUPPORT_BUILDINGS,
  ALL_OCEANVIEW_BUILDINGS,
  OCEANVIEW_BUS_STOPS,
  OCEANVIEW_INTERACTABLES,
  OceanviewBayOperationsEngine,
  getOceanviewDistrictAt,
  isInsideOceanviewRegion,
} from './oceanviewBay';
import { buildOceanviewBay } from './oceanviewBuilder';
import { getDistrictNameAt } from './cities/worldData';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import { NPCSystemManager, OCEANVIEW_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Phase 22 Oceanview Bay: 12 bayfront districts, 38 structures, 15 enterable landmarks & GPS routing', () => {
  assert.equal(OCEANVIEW_CENTER.x, -19200);
  assert.equal(OCEANVIEW_CENTER.z, 5200);
  assert.equal(OCEANVIEW_CENTER.y, 4.0);
  assert.equal(OCEANVIEW_12_DISTRICTS.length, 12);
  assert.equal(OCEANVIEW_LANDMARK_BUILDINGS.length, 15);
  assert.equal(OCEANVIEW_SUPPORT_BUILDINGS.length, 23);
  assert.equal(ALL_OCEANVIEW_BUILDINGS.length, 38);
  assert.equal(isInsideOceanviewRegion(-19200, 5200), true);
  assert.equal(isInsideOceanviewRegion(0, 0), false);

  for (const dist of OCEANVIEW_12_DISTRICTS) {
    const resolved = getOceanviewDistrictAt(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected Oceanview district at (${dist.centerX}, ${dist.centerZ})`);
    const worldLabel = getDistrictNameAt(dist.centerX, dist.centerZ);
    assert.ok(worldLabel.includes(dist.name) || worldLabel.includes('Oceanview'), `Unexpected label: ${worldLabel}`);
  }

  for (const b of OCEANVIEW_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    const door = b.walkInDoor;
    assert.ok(door, `${b.name} must have a walkInDoor`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, ALL_OCEANVIEW_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_OCEANVIEW_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 4.0, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route from Vice Bay must reach ${b.name}`);
  }
});

test('Phase 22 Oceanview Bay: 52 interactables, Bay Water Taxi portal, 5 shops, Route 1201 shuttle & 3D builder', () => {
  assert.equal(OCEANVIEW_INTERACTABLES.length, 52);
  assert.equal(OCEANVIEW_BUS_STOPS.length, 4);

  let stop = OCEANVIEW_BUS_STOPS[0];
  const visited = new Set<string>();
  for (let i = 0; i < 4; i++) {
    visited.add(stop.id);
    stop = getBusStopDestination(stop.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(stop.id, OCEANVIEW_BUS_STOPS[0].id);

  const ops = new OceanviewBayOperationsEngine();
  const taxiNorthRes = ops.executeInteraction('int_ob_water_taxi_south');
  assert.ok(taxiNorthRes !== null && taxiNorthRes.teleportTarget, 'North Marina Water Taxi must teleport to South Dining Pier');
  assert.equal(taxiNorthRes!.teleportTarget!.z, 5350);

  const obShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_ob_'));
  const obItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_ob_'));
  assert.equal(obShops.length, 5);
  assert.equal(obItems.length, 6);
  for (const s of obShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.0).isOpen, true);
  }

  const nearInt = findNearestViceBayInteractable(
    OCEANVIEW_INTERACTABLES[0].x,
    OCEANVIEW_INTERACTABLES[0].y,
    OCEANVIEW_INTERACTABLES[0].z
  );
  assert.ok(nearInt !== null);

  const b0 = OCEANVIEW_LANDMARK_BUILDINGS.find((b) => b.floors >= 2)!;
  const stairMidY = getInteriorFloorElevationAt(
    b0.minX + 7.5,
    b0.minZ + 8.3,
    4.0
  );
  assert.ok(stairMidY !== null && stairMidY > 4.5 && stairMidY <= 8.3);

  const handle = buildOceanviewBay();
  assert.equal(handle.hingeDoorMeshes.size, 15);
  assert.ok(handle.group.children.length > 50);
  handle.update(2.5, 0.016);
  handle.dispose();
});

test('Phase 22 Oceanview Bay: 16 named bayfront citizens & 10 regional traffic vehicles (Route 1201)', () => {
  assert.equal(OCEANVIEW_CITIZENS.length, 16);
  for (const c of OCEANVIEW_CITIZENS) {
    for (let h = 0; h < 24; h += 4) {
      const slot = getActiveScheduleSlot(c, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.allSimulated.filter((n) => n.profile.id.startsWith('npc_ob_')).length, 16);

  const livingCity = new LivingCityManager(scene);
  const obVehicles = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_ob_'));
  assert.equal(obVehicles.length, 10);
  assert.equal(obVehicles.filter((v) => v.isTransitBus).length, 2);
  livingCity.update(0.05, -19200, 5200, 14.0);
  npcMgr.dispose(scene);
  livingCity.dispose(scene);
});
