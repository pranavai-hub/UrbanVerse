import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ALL_SUNRIDGE_BUILDINGS,
  GENERATED_SUNRIDGE_BUILDINGS,
  SUNRIDGE_10_DISTRICTS,
  SUNRIDGE_BUS_STOPS,
  SUNRIDGE_HILLS_CENTER,
  SUNRIDGE_INTERACTABLES,
  SUNRIDGE_LANDMARK_BUILDINGS,
  getSunridgeDistrict10At,
  isInsideSunridgeHillsBounds,
} from './sunridgeHills';
import {
  VICE_BAY_BUILDINGS,
  getDistrictNameAt,
} from './cities/worldData';
import { globalGPSManager } from '../navigation/GPSManager';
import {
  ELEVATOR_UPPER_FLOOR_Y,
  VICE_BAY_INTERACTABLES,
  findNearestViceBayInteractable,
  getBusScheduleInfo,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import {
  SHOP_CATALOG,
  VICE_BAY_SHOP_ZONES,
  isShopOpenAtHour,
} from '../shops/shopCatalog';
import {
  NPCSystemManager,
  SUNRIDGE_CITIZENS,
} from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';
import { buildSunridgeHills } from './sunridgeBuilder';
import {
  groundHeightAt,
  resolveBuildingCollision,
} from '../physics/collision';

describe('PHASE 13 — Complete Sunridge Hills Redevelopment Verification', () => {
  it('1. Defines all 10 Residential & Suburban Sunridge Hills Districts with non-empty coverage around (-13600, 5400)', () => {
    assert.equal(SUNRIDGE_10_DISTRICTS.length, 10, 'Sunridge Hills must define exactly 10 districts');
    const numbers = SUNRIDGE_10_DISTRICTS.map((d) => d.number).sort((a, b) => a - b);
    assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    for (const d of SUNRIDGE_10_DISTRICTS) {
      const resolved = getSunridgeDistrict10At(d.centerX, d.centerZ);
      assert.ok(resolved, `District ${d.name} must resolve at its center`);
      assert.equal(resolved.id, d.id);
      assert.equal(isInsideSunridgeHillsBounds(d.centerX, d.centerZ), true);
      const hudLabel = getDistrictNameAt(d.centerX, d.centerZ);
      assert.equal(
        hudLabel,
        d.name,
        `HUD district label at (${d.centerX}, ${d.centerZ}) should equal "${d.name}", got "${hudLabel}"`
      );
    }

    // Plateau height at Sunridge Hills center (-13600, 5400) should be 28.0m
    const hCenter = groundHeightAt(SUNRIDGE_HILLS_CENTER.x, SUNRIDGE_HILLS_CENTER.z);
    assert.ok(
      Math.abs(hCenter - 28.0) < 0.25,
      `Expected Sunridge Hills plateau elevation ~28.0m, got ${hCenter}`
    );
  });

  it('2. Provides 15 enterable Sunridge Hills buildings + 1 upgraded Sunridge Amphitheatre + 20 suburban housing structures with zero footprint overlap', () => {
    assert.equal(SUNRIDGE_LANDMARK_BUILDINGS.length, 15);
    assert.equal(GENERATED_SUNRIDGE_BUILDINGS.length, 20);
    assert.equal(ALL_SUNRIDGE_BUILDINGS.length, 35);

    for (const b of SUNRIDGE_LANDMARK_BUILDINGS) {
      assert.equal(b.enterable, true, `${b.name} must be enterable`);
      assert.equal(b.initiallyUnlocked, true, `${b.name} must be initiallyUnlocked`);
      const door = b.walkInDoor ?? b.interiorDoor;
      assert.ok(door, `${b.name} must have a physical walkInDoor`);
      assert.ok((b.floors ?? 1) >= 1, `${b.name} must define floor count`);

      const doorCheck = resolveBuildingCollision(door.x, door.z, 0.45, ALL_SUNRIDGE_BUILDINGS, false);
      assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

      const cx = (b.minX + b.maxX) * 0.5;
      const cz = (b.minZ + b.maxZ) * 0.5;
      const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_SUNRIDGE_BUILDINGS, false);
      assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve interior containment`);

      if ((b.floors ?? 1) >= 2) {
        const mezElev = getInteriorFloorElevationAt(cx, cz, 28.0 + ELEVATOR_UPPER_FLOOR_Y);
        assert.equal(
          mezElev,
          28.0 + ELEVATOR_UPPER_FLOOR_Y,
          `Expected upper mezzanine elevation ${28.0 + ELEVATOR_UPPER_FLOOR_Y} inside ${b.id}, got ${mezElev}`
        );
      }
    }

    // Verify upgraded Sunridge Amphitheatre on West Route 1 (-92, 59)
    const amphitheatre = VICE_BAY_BUILDINGS.find((b) => b.id === 'bldg_sunridge_amphitheatre');
    assert.ok(amphitheatre, 'bldg_sunridge_amphitheatre must exist in VICE_BAY_BUILDINGS');
    assert.equal(amphitheatre.enterable, true, 'Sunridge Amphitheatre must now be enterable');
    assert.ok(amphitheatre.walkInDoor, 'Sunridge Amphitheatre must have an east walk-in door');

    // Verify zero AABB overlap across all 35 Sunridge Hills buildings
    for (let i = 0; i < ALL_SUNRIDGE_BUILDINGS.length; i++) {
      for (let j = i + 1; j < ALL_SUNRIDGE_BUILDINGS.length; j++) {
        const a = ALL_SUNRIDGE_BUILDINGS[i];
        const b = ALL_SUNRIDGE_BUILDINGS[j];
        const overlapX = a.minX < b.maxX && a.maxX > b.minX;
        const overlapZ = a.minZ < b.maxZ && a.maxZ > b.minZ;
        assert.equal(
          overlapX && overlapZ,
          false,
          `Sunridge buildings ${a.id} and ${b.id} overlap!`
        );
      }
    }
  });

  it('3. Connects Sunridge Hills and all 15 enterable Sunridge landmarks to the island GPS road network', () => {
    for (const b of SUNRIDGE_LANDMARK_BUILDINGS) {
      const door = b.walkInDoor!;
      const route = globalGPSManager.calculateRoute(
        { x: 0, y: 0, z: 14 },
        { x: door.x, y: 28, z: door.z },
        'driving'
      );
      assert.ok(route.waypoints.length >= 4, `Expected road route from Vice Bay to ${b.id}`);
      assert.ok(route.totalDistanceMeters > 12000, `Expected highway distance > 12 km to ${b.id}`);
    }
  });

  it('4. Registers 5 Sunridge Hills shops, 6 purchasable suburban items, 4 Route 301 bus stops, and 44 interactive objects', () => {
    const srShops = VICE_BAY_SHOP_ZONES.filter((z) => z.id.startsWith('shop_sr_'));
    assert.equal(srShops.length, 5, 'Expected 5 Sunridge Hills shop zones');
    for (const z of srShops) {
      assert.equal(isShopOpenAtHour(z.id, 12).isOpen, true, `${z.id} should be open at 12:00 noon`);
    }

    const srItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_sr_'));
    assert.equal(srItems.length, 6, 'Expected 6 Sunridge Hills catalog items');

    assert.equal(SUNRIDGE_BUS_STOPS.length, 4, 'Expected 4 Route 301 bus stops');
    for (const stop of SUNRIDGE_BUS_STOPS) {
      const sched = getBusScheduleInfo(stop.id, 10 * 60);
      assert.ok(sched, `Expected schedule for ${stop.id}`);
      assert.equal(sched.routeCode, 'Route 301', `Expected Route 301 for ${stop.id}`);
      const dest = getBusStopDestination(stop.id);
      assert.ok(dest, `Expected valid destination for ${stop.id}`);
    }

    assert.equal(SUNRIDGE_INTERACTABLES.length, 44, 'Expected 44 Sunridge Hills interactables');
    const mergedCount = VICE_BAY_INTERACTABLES.filter(
      (i) => i.id.startsWith('int_sr_') || i.id.startsWith('int_bus_stop_sr_')
    ).length;
    assert.equal(mergedCount, 44);
    const clinicDesk = findNearestViceBayInteractable(-13746, 28.0, 5452);
    assert.equal(clinicDesk?.id, 'int_sr_clinic_triage');
  });

  it('5. Simulates 16 persistent Sunridge Hills NPCs covering all 16 required suburban community roles and 10 suburban traffic vehicles', () => {
    assert.equal(SUNRIDGE_CITIZENS.length, 16, 'Expected 16 persistent Sunridge Hills citizens');
    const scene = new THREE.Scene();
    const npcMgr = new NPCSystemManager(scene, 8, false);
    assert.equal(npcMgr.sunridgeNpcs.length, 16);

    const built = buildSunridgeHills(scene, 4);
    assert.ok(built.rootGroup.children.length > 20);
    assert.equal(built.hingeDoorMeshes.size, 15, 'Should register all 15 Sunridge Hills building hinged doors');
    assert.equal(built.trafficSignals.length, 5, 'Should create 5 traffic signal heads at the major intersections');

    const trafficMgr = new LivingCityManager(scene);
    const srVehicles = trafficMgr.getTrafficFleet().filter((v) => v.id.startsWith('veh_sr_'));
    assert.equal(srVehicles.length, 10, 'Expected 10 Sunridge Hills suburban traffic vehicles');
    assert.ok(srVehicles.some((v) => v.id === 'veh_sr_route_301_bus' && v.isTransitBus));
    assert.ok(srVehicles.some((v) => v.id === 'veh_sr_school_bus'));
    assert.ok(srVehicles.some((v) => v.id === 'veh_sr_garbage_truck'));
    assert.ok(srVehicles.some((v) => v.id === 'veh_sr_clinic_ambulance'));
    trafficMgr.update(0.1, -13600, 5400, 14);
    trafficMgr.dispose(scene);
  });
});
