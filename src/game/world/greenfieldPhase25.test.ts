import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  GREENFIELD_CENTER,
  GREENFIELD_12_DISTRICTS,
  GREENFIELD_FARM_FIELDS,
  GREENFIELD_WATER_ZONES,
  GREENFIELD_LANDMARK_BUILDINGS,
  GREENFIELD_SUPPORT_BUILDINGS,
  ALL_GREENFIELD_BUILDINGS,
  GREENFIELD_BUS_STOPS,
  GREENFIELD_INTERACTABLES,
  GreenfieldFarmsOperationsEngine,
  getGreenfieldDistrictAt,
  isInsideGreenfieldRegion,
} from './greenfieldFarms';
import { buildGreenfieldFarms } from './greenfieldBuilder';
import { getDistrictNameAt } from './cities/worldData';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import { NPCSystemManager, GREENFIELD_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Phase 25 Greenfield Farms: 12 rural districts, 12 crop fields, 4 water zones, 38 structures & GPS routing', () => {
  assert.equal(GREENFIELD_CENTER.x, -3600);
  assert.equal(GREENFIELD_CENTER.z, 6600);
  assert.equal(GREENFIELD_CENTER.y, 7.0);
  assert.equal(GREENFIELD_12_DISTRICTS.length, 12);
  assert.equal(GREENFIELD_FARM_FIELDS.length, 12);
  assert.equal(GREENFIELD_WATER_ZONES.length, 4);
  assert.equal(GREENFIELD_LANDMARK_BUILDINGS.length, 15);
  assert.equal(GREENFIELD_SUPPORT_BUILDINGS.length, 23);
  assert.equal(ALL_GREENFIELD_BUILDINGS.length, 38);
  assert.equal(isInsideGreenfieldRegion(-3600, 6600), true);
  assert.equal(isInsideGreenfieldRegion(0, 0), false);

  for (const dist of GREENFIELD_12_DISTRICTS) {
    const resolved = getGreenfieldDistrictAt(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected Greenfield district at (${dist.centerX}, ${dist.centerZ})`);
    const worldLabel = getDistrictNameAt(dist.centerX, dist.centerZ);
    assert.ok(worldLabel.includes(dist.name) || worldLabel.includes('Greenfield'), `Unexpected label: ${worldLabel}`);
  }

  for (const b of GREENFIELD_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    const door = b.walkInDoor;
    assert.ok(door, `${b.name} must have a walkInDoor`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, ALL_GREENFIELD_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_GREENFIELD_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 7.0, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route from Vice Bay must reach ${b.name}`);
  }
});

test('Phase 25 Greenfield Farms: 50+ interactables, farm machinery/irrigation/harvest ops, 5 shops, Route 1501 bus & 3D builder', () => {
  assert.ok(GREENFIELD_INTERACTABLES.length >= 50);
  assert.equal(GREENFIELD_BUS_STOPS.length, 4);

  let stop = GREENFIELD_BUS_STOPS[0];
  const visited = new Set<string>();
  for (let i = 0; i < 4; i++) {
    visited.add(stop.id);
    stop = getBusStopDestination(stop.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(stop.id, GREENFIELD_BUS_STOPS[0].id);

  const ops = new GreenfieldFarmsOperationsEngine();
  const initialTractor = ops.isTractorActive();
  const tractorRes = ops.executeInteraction('int_gf_tractor_toggle');
  assert.ok(tractorRes !== null);
  assert.equal(ops.isTractorActive(), !initialTractor);

  const initialIrrigation = ops.isIrrigationActive();
  const irrigRes = ops.executeInteraction('int_gf_irrigation_toggle');
  assert.ok(irrigRes !== null);
  assert.equal(ops.isIrrigationActive(), !initialIrrigation);

  const wheatRes = ops.executeInteraction('int_gf_harvest_wheat');
  const feedRes = ops.executeInteraction('int_gf_feed_dairy_cattle');
  assert.ok(wheatRes !== null && (wheatRes.creditDelta ?? 0) > 0);
  assert.ok(feedRes !== null && (feedRes.creditDelta ?? 0) > 0);
  assert.ok(ops.getHarvestedCrates() >= 1);
  assert.ok(ops.getAnimalsFed() >= 1);

  const gfShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_gf_'));
  const gfItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_gf_'));
  assert.equal(gfShops.length, 5);
  assert.equal(gfItems.length, 6);
  for (const s of gfShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.0).isOpen, true);
  }

  const nearInt = findNearestViceBayInteractable(
    GREENFIELD_INTERACTABLES[0].x,
    GREENFIELD_INTERACTABLES[0].y,
    GREENFIELD_INTERACTABLES[0].z
  );
  assert.ok(nearInt !== null);

  const b2f = GREENFIELD_LANDMARK_BUILDINGS.find((b) => (b.floors ?? 1) >= 2)!;
  const stairMidY = getInteriorFloorElevationAt(
    b2f.minX + 7.5,
    b2f.minZ + 8.3,
    7.0
  );
  assert.ok(stairMidY !== null && stairMidY > 7.5 && stairMidY <= 11.5);

  const handle = buildGreenfieldFarms();
  assert.equal(handle.hingeDoorMeshes.size, 15);
  assert.ok(handle.group.children.length > 50);
  handle.update(2.5, 0.016, ops);
  handle.dispose();
});

test('Phase 25 Greenfield Farms: 16 named rural citizens & 10 regional traffic vehicles (Route 1501)', () => {
  assert.equal(GREENFIELD_CITIZENS.length, 16);
  for (const c of GREENFIELD_CITIZENS) {
    for (let h = 0; h < 24; h += 4) {
      const slot = getActiveScheduleSlot(c, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.allSimulated.filter((n) => n.profile.id.startsWith('npc_gf_')).length, 16);

  const livingCity = new LivingCityManager(scene);
  const gfVehicles = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_gf_'));
  assert.equal(gfVehicles.length, 10);
  assert.equal(gfVehicles.filter((v) => v.isTransitBus).length, 2);
  livingCity.update(0.05, -3600, 6600, 14.0);
  npcMgr.dispose(scene);
  livingCity.dispose(scene);
});
