import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  EASTERN_FRONTIER_CENTER,
  EASTERN_FRONTIER_12_DISTRICTS,
  EASTERN_FRONTIER_WATER_ZONES,
  EASTERN_FRONTIER_LANDMARK_BUILDINGS,
  EASTERN_FRONTIER_SUPPORT_BUILDINGS,
  ALL_EASTERN_FRONTIER_BUILDINGS,
  EASTERN_FRONTIER_BUS_STOPS,
  EASTERN_FRONTIER_INTERACTABLES,
  EasternFrontierOperationsEngine,
  getEasternFrontierDistrictAt,
  isInsideEasternFrontierRegion,
} from './easternFrontier';
import { buildEasternFrontier } from './easternFrontierBuilder';
import { getDistrictNameAt } from './cities/worldData';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import { NPCSystemManager, EASTERN_FRONTIER_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Phase 27 Eastern Frontier: 12 rural/commercial districts, 38 structures, containment & GPS routing', () => {
  assert.equal(EASTERN_FRONTIER_CENTER.x, 420);
  assert.equal(EASTERN_FRONTIER_CENTER.z, 3600);
  assert.equal(EASTERN_FRONTIER_CENTER.y, 4.5);
  assert.equal(EASTERN_FRONTIER_12_DISTRICTS.length, 12);
  assert.ok(EASTERN_FRONTIER_WATER_ZONES.length >= 2);
  assert.equal(EASTERN_FRONTIER_LANDMARK_BUILDINGS.length, 15);
  assert.equal(EASTERN_FRONTIER_SUPPORT_BUILDINGS.length, 23);
  assert.equal(ALL_EASTERN_FRONTIER_BUILDINGS.length, 38);
  assert.equal(isInsideEasternFrontierRegion(420, 3600), true);
  assert.equal(isInsideEasternFrontierRegion(0, 0), false);

  for (const dist of EASTERN_FRONTIER_12_DISTRICTS) {
    const resolved = getEasternFrontierDistrictAt(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected Eastern Frontier district at (${dist.centerX}, ${dist.centerZ})`);
    const worldLabel = getDistrictNameAt(dist.centerX, dist.centerZ);
    assert.ok(
      worldLabel.includes(dist.name) || worldLabel.includes('Eastern Frontier'),
      `Unexpected label: ${worldLabel}`
    );
  }

  for (const b of EASTERN_FRONTIER_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    const door = b.walkInDoor;
    assert.ok(door, `${b.name} must have a walkInDoor`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, ALL_EASTERN_FRONTIER_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_EASTERN_FRONTIER_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 4.5, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route from Vice Bay must reach ${b.name}`);
  }
});

test('Phase 27 Eastern Frontier: 50+ interactables, sawmill/waterwheel/lookout, 5 shops, Route 1701 bus & 3D builder', () => {
  assert.ok(EASTERN_FRONTIER_INTERACTABLES.length >= 50);
  assert.equal(EASTERN_FRONTIER_BUS_STOPS.length, 4);

  let stop = EASTERN_FRONTIER_BUS_STOPS[0];
  const visited = new Set<string>();
  for (let i = 0; i < 4; i++) {
    visited.add(stop.id);
    stop = getBusStopDestination(stop.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(stop.id, EASTERN_FRONTIER_BUS_STOPS[0].id);

  const ops = new EasternFrontierOperationsEngine();
  const initialSaw = ops.isSawmillActive();
  const sawRes = ops.executeInteraction('int_efr_sawmill_toggle');
  assert.ok(sawRes !== null);
  assert.equal(ops.isSawmillActive(), !initialSaw);

  const initialWheel = ops.isWaterwheelActive();
  const wheelRes = ops.executeInteraction('int_efr_waterwheel_toggle');
  assert.ok(wheelRes !== null);
  assert.equal(ops.isWaterwheelActive(), !initialWheel);

  const climbRes = ops.executeInteraction('int_efr_lookout_climb');
  assert.ok(climbRes !== null && climbRes.teleportTarget, 'Lookout tower climb must ascend to top deck');

  const efrShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_efr_'));
  const efrItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_efr_'));
  assert.equal(efrShops.length, 5);
  assert.equal(efrItems.length, 6);
  for (const s of efrShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.0).isOpen, true);
  }

  const nearInt = findNearestViceBayInteractable(
    EASTERN_FRONTIER_INTERACTABLES[0].x,
    EASTERN_FRONTIER_INTERACTABLES[0].y,
    EASTERN_FRONTIER_INTERACTABLES[0].z
  );
  assert.ok(nearInt !== null);

  const b2f = EASTERN_FRONTIER_LANDMARK_BUILDINGS.find((b) => (b.floors ?? 1) >= 2)!;
  const stairMidY = getInteriorFloorElevationAt(
    b2f.minX + 7.5,
    b2f.minZ + 8.3,
    4.5
  );
  assert.ok(stairMidY !== null && stairMidY > 5.0 && stairMidY <= 9.0);

  const handle = buildEasternFrontier();
  assert.equal(handle.hingeDoorMeshes.size, 15);
  assert.ok(handle.group.children.length > 40);
  handle.update(2.5, 0.016, ops);
  handle.dispose();
});

test('Phase 27 Eastern Frontier: 16 named frontier NPCs & 10 regional traffic vehicles (Route 1701)', () => {
  assert.equal(EASTERN_FRONTIER_CITIZENS.length, 16);
  for (const c of EASTERN_FRONTIER_CITIZENS) {
    for (let h = 0; h < 24; h += 4) {
      const slot = getActiveScheduleSlot(c, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.allSimulated.filter((n) => n.profile.id.startsWith('npc_efr_')).length, 16);

  const livingCity = new LivingCityManager(scene);
  const efrVehicles = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_efr_'));
  assert.equal(efrVehicles.length, 10);
  assert.equal(efrVehicles.filter((v) => v.isTransitBus).length, 2);
  livingCity.update(0.05, 420, 3600, 14.0);
  npcMgr.dispose(scene);
  livingCity.dispose(scene);
});
