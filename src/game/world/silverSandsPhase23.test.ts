import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  SILVER_SANDS_CENTER,
  SILVER_SANDS_12_DISTRICTS,
  SILVER_SANDS_LANDMARK_BUILDINGS,
  SILVER_SANDS_SUPPORT_BUILDINGS,
  ALL_SILVER_SANDS_BUILDINGS,
  SILVER_SANDS_BUS_STOPS,
  SILVER_SANDS_INTERACTABLES,
  SilverSandsBeachOperationsEngine,
  getSilverSandsDistrictAt,
  isInsideSilverSandsRegion,
} from './silverSandsBeach';
import { buildSilverSandsBeach } from './silverSandsBuilder';
import { getDistrictNameAt } from './cities/worldData';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import { NPCSystemManager, SILVER_SANDS_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Phase 23 Silver Sands Beach: 12 beachfront districts, 38 structures, 15 enterable landmarks & GPS routing', () => {
  assert.equal(SILVER_SANDS_CENTER.x, -10200);
  assert.equal(SILVER_SANDS_CENTER.z, 9600);
  assert.equal(SILVER_SANDS_CENTER.y, 2.5);
  assert.equal(SILVER_SANDS_12_DISTRICTS.length, 12);
  assert.equal(SILVER_SANDS_LANDMARK_BUILDINGS.length, 15);
  assert.equal(SILVER_SANDS_SUPPORT_BUILDINGS.length, 23);
  assert.equal(ALL_SILVER_SANDS_BUILDINGS.length, 38);
  assert.equal(isInsideSilverSandsRegion(-10200, 9600), true);
  assert.equal(isInsideSilverSandsRegion(0, 0), false);

  for (const dist of SILVER_SANDS_12_DISTRICTS) {
    const resolved = getSilverSandsDistrictAt(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected Silver Sands district at (${dist.centerX}, ${dist.centerZ})`);
    const worldLabel = getDistrictNameAt(dist.centerX, dist.centerZ);
    assert.ok(worldLabel.includes(dist.name) || worldLabel.includes('Silver Sands'), `Unexpected label: ${worldLabel}`);
  }

  for (const b of SILVER_SANDS_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    const door = b.walkInDoor;
    assert.ok(door, `${b.name} must have a walkInDoor`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, ALL_SILVER_SANDS_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_SILVER_SANDS_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 2.5, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route from Vice Bay must reach ${b.name}`);
  }
});

test('Phase 23 Silver Sands Beach: 50+ interactables, 140m Ocean Pier portal, 5 shops, Route 1301 shuttle & 3D builder', () => {
  assert.ok(SILVER_SANDS_INTERACTABLES.length >= 50);
  assert.equal(SILVER_SANDS_BUS_STOPS.length, 4);

  let stop = SILVER_SANDS_BUS_STOPS[0];
  const visited = new Set<string>();
  for (let i = 0; i < 4; i++) {
    visited.add(stop.id);
    stop = getBusStopDestination(stop.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(stop.id, SILVER_SANDS_BUS_STOPS[0].id);

  const ops = new SilverSandsBeachOperationsEngine();
  const pierEntryRes = ops.executeInteraction('int_ss_pier_walk_to_end');
  assert.ok(pierEntryRes !== null && pierEntryRes.teleportTarget, 'Ocean Pier entry must teleport to 140m overwater pier tip');
  assert.equal(pierEntryRes!.teleportTarget!.z, 9818);

  const ssShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_ss_'));
  const ssItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_ss_'));
  assert.equal(ssShops.length, 5);
  assert.equal(ssItems.length, 6);
  for (const s of ssShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.0).isOpen, true);
  }

  const nearInt = findNearestViceBayInteractable(
    SILVER_SANDS_INTERACTABLES[0].x,
    SILVER_SANDS_INTERACTABLES[0].y,
    SILVER_SANDS_INTERACTABLES[0].z
  );
  assert.ok(nearInt !== null);

  const b0 = SILVER_SANDS_LANDMARK_BUILDINGS.find((b) => b.floors >= 2)!;
  const stairMidY = getInteriorFloorElevationAt(
    b0.minX + 7.5,
    b0.minZ + 8.3,
    2.5
  );
  assert.ok(stairMidY !== null && stairMidY > 3.0 && stairMidY <= 6.8);

  const handle = buildSilverSandsBeach();
  assert.equal(handle.hingeDoorMeshes.size, 15);
  assert.ok(handle.group.children.length > 50);
  handle.update(2.5, 0.016);
  handle.dispose();
});

test('Phase 23 Silver Sands Beach: 16 named beachfront citizens & 10 regional traffic vehicles (Route 1301)', () => {
  assert.equal(SILVER_SANDS_CITIZENS.length, 16);
  for (const c of SILVER_SANDS_CITIZENS) {
    for (let h = 0; h < 24; h += 4) {
      const slot = getActiveScheduleSlot(c, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.allSimulated.filter((n) => n.profile.id.startsWith('npc_ss_')).length, 16);

  const livingCity = new LivingCityManager(scene);
  const ssVehicles = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_ss_'));
  assert.equal(ssVehicles.length, 10);
  assert.equal(ssVehicles.filter((v) => v.isTransitBus).length, 2);
  livingCity.update(0.05, -10200, 9600, 14.0);
  npcMgr.dispose(scene);
  livingCity.dispose(scene);
});
