import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  METROVALE_12_DISTRICTS,
  METROVALE_LANDMARK_BUILDINGS,
  GENERATED_METROVALE_BUILDINGS,
  ALL_METROVALE_BUILDINGS,
  METROVALE_BUS_STOPS,
  METROVALE_INTERACTABLES,
  getMetrovaleDistrict12At,
  isInsideMetrovaleCityBounds,
} from './metrovaleCity';
import {
  VICE_BAY_BUILDINGS,
  getDistrictNameAt,
} from './cities/worldData';
import { globalGPSManager } from '../navigation/GPSManager';
import {
  ELEVATOR_UPPER_FLOOR_Y,
  VICE_BAY_INTERACTABLES,
  getInteriorFloorElevationAt,
  getBusScheduleInfo,
  getBusStopDestination,
} from './viceBayInteractions';
import { VICE_BAY_SHOP_ZONES, SHOP_CATALOG } from '../shops/shopCatalog';
import { METROVALE_CITIZENS, NPCSystemManager } from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';
import { buildMetrovaleCity } from './metrovaleBuilder';
import { resolveBuildingCollision } from '../physics/collision';

describe('Phase 12 — Complete Metrovale City Redevelopment', () => {
  it('defines all 12 required Metrovale districts with distinct names and valid bounds', () => {
    assert.equal(METROVALE_12_DISTRICTS.length, 12);
    const names = METROVALE_12_DISTRICTS.map((d) => d.name);
    assert.ok(names.some((n) => n.includes('Central Financial')));
    assert.ok(names.some((n) => n.includes('Corporate Business')));
    assert.ok(names.some((n) => n.includes('Commercial Shopping')));
    assert.ok(names.some((n) => n.includes('Luxury Residential')));
    assert.ok(names.some((n) => n.includes('Standard Residential')));
    assert.ok(names.some((n) => n.includes('Government')));
    assert.ok(names.some((n) => n.includes('Technology')));
    assert.ok(names.some((n) => n.includes('Entertainment')));
    assert.ok(names.some((n) => n.includes('Industrial')));
    assert.ok(names.some((n) => n.includes('Transport')));
    assert.ok(names.some((n) => n.includes('Parks')));
    assert.ok(names.some((n) => n.includes('Waterfront')));

    for (const d of METROVALE_12_DISTRICTS) {
      assert.ok(d.shortLabel.length >= 4);
      assert.ok(d.accentHex.startsWith('#'));
      assert.ok(isInsideMetrovaleCityBounds(d.centerX, d.centerZ));
      const lookedUp = getMetrovaleDistrict12At(d.centerX, d.centerZ);
      assert.ok(lookedUp, `Expected district lookup at (${d.centerX}, ${d.centerZ})`);
      const globalName = getDistrictNameAt(d.centerX, d.centerZ);
      assert.equal(
        globalName,
        d.name,
        `Expected global district name at (${d.centerX}, ${d.centerZ}) to equal "${d.name}", got "${globalName}"`
      );
    }
  });

  it('provides 14 enterable Metrovale City landmark buildings plus 2 enterable North Causeway gateway buildings and 18 skyline buildings', () => {
    assert.equal(METROVALE_LANDMARK_BUILDINGS.length, 14);
    assert.equal(GENERATED_METROVALE_BUILDINGS.length, 18);
    assert.equal(ALL_METROVALE_BUILDINGS.length, 32);

    for (const b of METROVALE_LANDMARK_BUILDINGS) {
      assert.equal(b.enterable, true, `${b.id} must be enterable`);
      assert.equal(b.initiallyUnlocked, true, `${b.id} must be initiallyUnlocked`);
      const door = b.walkInDoor ?? b.interiorDoor;
      assert.ok(door, `${b.id} must have a walkInDoor`);

      const doorCheck = resolveBuildingCollision(door.x, door.z, 0.45, ALL_METROVALE_BUILDINGS, false);
      assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

      const cx = (b.minX + b.maxX) * 0.5;
      const cz = (b.minZ + b.maxZ) * 0.5;
      const inside = resolveBuildingCollision(cx, cz, 0.45, ALL_METROVALE_BUILDINGS, false);
      assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve interior containment`);

      if ((b.floors ?? 1) >= 2) {
        const mezElev = getInteriorFloorElevationAt(cx, cz, 8.0 + ELEVATOR_UPPER_FLOOR_Y);
        assert.equal(
          mezElev,
          8.0 + ELEVATOR_UPPER_FLOOR_Y,
          `Expected upper mezzanine elevation ${8.0 + ELEVATOR_UPPER_FLOOR_Y} inside ${b.id}, got ${mezElev}`
        );
      }
    }

    const gatewayReserve = VICE_BAY_BUILDINGS.find((b) => b.id === 'bldg_metrovale_reserve');
    const gatewayStation = VICE_BAY_BUILDINGS.find((b) => b.id === 'bldg_metrovale_station');
    assert.ok(gatewayReserve?.enterable && gatewayReserve.walkInDoor);
    assert.ok(gatewayStation?.enterable && gatewayStation.walkInDoor);
  });

  it('connects all 14 Metrovale City landmark entrances and Vice Bay to the GPS road network', () => {
    for (const b of METROVALE_LANDMARK_BUILDINGS) {
      const door = b.walkInDoor!;
      const route = globalGPSManager.calculateRoute(
        { x: 0, y: 0, z: 14 },
        { x: door.x, y: 8, z: door.z },
        'driving'
      );
      assert.ok(route.waypoints.length >= 3, `Expected road route from Vice Bay to ${b.id}`);
      assert.ok(route.totalDistanceMeters > 4000, `Expected highway distance > 4 km to ${b.id}`);
    }
  });

  it('integrates Metrovale shops, Route 201 bus stops, and interactive interior objects', () => {
    assert.equal(METROVALE_BUS_STOPS.length, 4);
    for (const stop of METROVALE_BUS_STOPS) {
      const sched = getBusScheduleInfo(stop.id, 9 * 60);
      assert.ok(sched, `Expected schedule for ${stop.id}`);
      assert.equal(sched.routeCode, 'Route 201', `Expected Route 201 for ${stop.id}`);
      const dest = getBusStopDestination(stop.id);
      assert.ok(dest, `Expected valid destination for ${stop.id}`);
    }

    const mvShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_mv_'));
    assert.equal(mvShops.length, 5);
    const mvItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_mv_'));
    assert.equal(mvItems.length, 6);

    assert.ok(METROVALE_INTERACTABLES.length >= 35);
    const mergedCount = VICE_BAY_INTERACTABLES.filter((i) => i.id.startsWith('int_mv_')).length;
    assert.ok(mergedCount >= 30);
  });

  it('defines 15 persistent Metrovale citizens covering all 15 required roles and spawns Metrovale multi-class traffic', () => {
    assert.equal(METROVALE_CITIZENS.length, 15);
    const scene = new THREE.Scene();
    const npcMgr = new NPCSystemManager(scene, 8, false);
    assert.equal(npcMgr.metrovaleNpcs.length, 15);

    const cityBuild = buildMetrovaleCity(scene, 4);
    assert.ok(cityBuild.rootGroup.children.length > 20);
    assert.equal(cityBuild.hingeDoorMeshes.size, 14);
    assert.equal(cityBuild.trafficSignals.length, 8);

    const living = new LivingCityManager(scene);
    const mvVehicles = living.getTrafficFleet().filter((v) => v.id.startsWith('veh_mv_'));
    assert.equal(mvVehicles.length, 8);
    living.update(0.1, -2400, -5400, 14);
  });
});
