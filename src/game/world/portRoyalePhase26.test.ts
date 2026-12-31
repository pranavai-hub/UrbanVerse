import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  PORT_ROYALE_CENTER,
  PORT_ROYALE_12_DISTRICTS,
  PORT_ROYALE_WATER_ZONES,
  PORT_ROYALE_LANDMARK_BUILDINGS,
  PORT_ROYALE_SUPPORT_BUILDINGS,
  ALL_PORT_ROYALE_BUILDINGS,
  PORT_ROYALE_BUS_STOPS,
  PORT_ROYALE_INTERACTABLES,
  PortRoyaleHarborOperationsEngine,
  getPortRoyaleDistrictAt,
  isInsidePortRoyaleRegion,
} from './portRoyaleHarbor';
import { buildPortRoyaleHarbor } from './portRoyaleBuilder';
import { getDistrictNameAt } from './cities/worldData';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import { NPCSystemManager, PORT_ROYALE_CITIZENS, getActiveScheduleSlot } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';

test('Phase 26 Port Royale Harbor: 12 seaport districts, 38 structures, showroom non-blocking & GPS routing', () => {
  assert.equal(PORT_ROYALE_CENTER.x, -100);
  assert.equal(PORT_ROYALE_CENTER.z, 7400);
  assert.equal(PORT_ROYALE_CENTER.y, 2.5);
  assert.equal(PORT_ROYALE_12_DISTRICTS.length, 12);
  assert.ok(PORT_ROYALE_WATER_ZONES.length >= 1);
  assert.equal(PORT_ROYALE_LANDMARK_BUILDINGS.length, 15);
  assert.equal(PORT_ROYALE_SUPPORT_BUILDINGS.length, 23);
  assert.equal(ALL_PORT_ROYALE_BUILDINGS.length, 38);
  assert.equal(isInsidePortRoyaleRegion(-100, 7400), true);
  assert.equal(isInsidePortRoyaleRegion(0, 0), false);

  // Verify existing showroom_port_royale entrance and bays are never blocked by harbor buildings
  assert.equal(resolveBuildingCollision(-80, 7400, 0.45, ALL_PORT_ROYALE_BUILDINGS, false).collided, false);
  assert.equal(resolveBuildingCollision(-68, 7394, 0.45, ALL_PORT_ROYALE_BUILDINGS, false).collided, false);
  assert.equal(resolveBuildingCollision(-68, 7406, 0.45, ALL_PORT_ROYALE_BUILDINGS, false).collided, false);

  for (const dist of PORT_ROYALE_12_DISTRICTS) {
    const resolved = getPortRoyaleDistrictAt(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected Port Royale district at (${dist.centerX}, ${dist.centerZ})`);
    const worldLabel = getDistrictNameAt(dist.centerX, dist.centerZ);
    assert.ok(worldLabel.includes(dist.name) || worldLabel.includes('Port Royale'), `Unexpected label: ${worldLabel}`);
  }

  for (const b of PORT_ROYALE_LANDMARK_BUILDINGS) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    const door = b.walkInDoor;
    assert.ok(door, `${b.name} must have a walkInDoor`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, ALL_PORT_ROYALE_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_PORT_ROYALE_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 2.5, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route from Vice Bay must reach ${b.name}`);
  }
});

test('Phase 26 Port Royale Harbor: 50+ interactables, STS/RTG cranes & ferry boarding, 5 shops, Route 1601 bus & 3D builder', () => {
  assert.ok(PORT_ROYALE_INTERACTABLES.length >= 50);
  assert.equal(PORT_ROYALE_BUS_STOPS.length, 4);

  let stop = PORT_ROYALE_BUS_STOPS[0];
  const visited = new Set<string>();
  for (let i = 0; i < 4; i++) {
    visited.add(stop.id);
    stop = getBusStopDestination(stop.id)!;
  }
  assert.equal(visited.size, 4);
  assert.equal(stop.id, PORT_ROYALE_BUS_STOPS[0].id);

  const ops = new PortRoyaleHarborOperationsEngine();
  const initialSts = ops.isStsCranesActive();
  const stsRes = ops.executeInteraction('int_pr_sts_crane_toggle');
  assert.ok(stsRes !== null);
  assert.equal(ops.isStsCranesActive(), !initialSts);

  const initialRtg = ops.isRtgCranesActive();
  const rtgRes = ops.executeInteraction('int_pr_rtg_crane_toggle');
  assert.ok(rtgRes !== null);
  assert.equal(ops.isRtgCranesActive(), !initialRtg);

  const ferryBoardRes = ops.executeInteraction('int_pr_ferry_boarding');
  assert.ok(ferryBoardRes !== null && ferryBoardRes.teleportTarget, 'Ferry boarding must teleport to passenger ferry deck');
  const ferryReturnRes = ops.executeInteraction('int_pr_ferry_return_quay');
  assert.ok(ferryReturnRes !== null && ferryReturnRes.teleportTarget, 'Ferry return must disembark back to terminal quay');

  const prShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_pr_'));
  const prItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_pr_'));
  assert.equal(prShops.length, 5);
  assert.equal(prItems.length, 6);
  for (const s of prShops) {
    assert.equal(isShopOpenAtHour(s.id, 13.0).isOpen, true);
  }

  const nearInt = findNearestViceBayInteractable(
    PORT_ROYALE_INTERACTABLES[0].x,
    PORT_ROYALE_INTERACTABLES[0].y,
    PORT_ROYALE_INTERACTABLES[0].z
  );
  assert.ok(nearInt !== null);

  const b2f = PORT_ROYALE_LANDMARK_BUILDINGS.find((b) => (b.floors ?? 1) >= 2)!;
  const stairMidY = getInteriorFloorElevationAt(
    b2f.minX + 7.5,
    b2f.minZ + 8.3,
    2.5
  );
  assert.ok(stairMidY !== null && stairMidY > 3.0 && stairMidY <= 6.8);

  const handle = buildPortRoyaleHarbor();
  assert.equal(handle.hingeDoorMeshes.size, 15);
  assert.ok(handle.group.children.length > 50);
  handle.update(2.5, 0.016, ops);
  handle.dispose();
});

test('Phase 26 Port Royale Harbor: 16 named maritime NPCs & 10 regional traffic vehicles (Route 1601)', () => {
  assert.equal(PORT_ROYALE_CITIZENS.length, 16);
  for (const c of PORT_ROYALE_CITIZENS) {
    for (let h = 0; h < 24; h += 4) {
      const slot = getActiveScheduleSlot(c, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 6, false);
  assert.equal(npcMgr.allSimulated.filter((n) => n.profile.id.startsWith('npc_pr_')).length, 16);

  const livingCity = new LivingCityManager(scene);
  const prVehicles = livingCity.getTrafficFleet().filter((v) => v.id.startsWith('veh_pr_'));
  assert.equal(prVehicles.length, 10);
  assert.equal(prVehicles.filter((v) => v.isTransitBus).length, 2);
  livingCity.update(0.05, -100, 7400, 14.0);
  npcMgr.dispose(scene);
  livingCity.dispose(scene);
});
