import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ZENITH_BUILDINGS,
  ZENITH_12_DISTRICTS,
  ZENITH_BUS_STOPS,
  ZENITH_CENTER,
  ZENITH_INTERACTABLES,
  ZENITH_LANDMARK_BUILDINGS,
  ZENITH_ROAD_CORRIDORS,
  ZENITH_WATER_ZONES,
  ZenithLakeOperationsEngine,
  getZenithDistrictAt,
  isInsideZenithLakeRegion,
} from './zenithLake';
import { globalGPSManager, ROAD_GRAPH_EDGES, ROAD_GRAPH_NODES } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES } from '../shops/shopCatalog';
import { ZENITH_CITIZENS } from '../npcs/NPCSystem';
import { sampleBiomeAndHeight } from './islandGeography';
import { getDistrictNameAt } from './cities/worldData';
import { getBusStopDestination, VICE_BAY_INTERACTABLES } from './viceBayInteractions';

describe('Phase 18 — Complete Zenith Lake Redevelopment', () => {
  it('defines 12 non-overlapping districts covering the 460m x 460m Zenith Lake region', () => {
    assert.equal(ZENITH_12_DISTRICTS.length, 12);
    const ids = new Set(ZENITH_12_DISTRICTS.map((d) => d.id));
    assert.equal(ids.size, 12);

    for (let i = 0; i < ZENITH_12_DISTRICTS.length; i++) {
      const a = ZENITH_12_DISTRICTS[i];
      assert.ok(isInsideZenithLakeRegion(a.centerX, a.centerZ), `district ${a.id} center inside region`);
      assert.equal(getZenithDistrictAt(a.centerX, a.centerZ)?.id, a.id);
      assert.equal(getDistrictNameAt(a.centerX, a.centerZ), a.name);
      for (let j = i + 1; j < ZENITH_12_DISTRICTS.length; j++) {
        const b = ZENITH_12_DISTRICTS[j];
        const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        assert.ok(
          overlapX <= 0 || overlapZ <= 0,
          `districts ${a.id} and ${b.id} must not overlap`
        );
      }
    }
  });

  it('places 38 structures (15 enterable landmarks) with zero building-to-building, road, or water overlap', () => {
    assert.equal(ALL_ZENITH_BUILDINGS.length, 38);
    assert.equal(ZENITH_LANDMARK_BUILDINGS.length, 15);

    for (const b of ZENITH_LANDMARK_BUILDINGS) {
      assert.equal(b.enterable, true, `${b.id} must be enterable`);
      assert.ok(b.walkInDoor && b.walkInDoor.side && b.walkInDoor.radius > 0, `${b.id} valid walkInDoor`);
    }

    for (let i = 0; i < ALL_ZENITH_BUILDINGS.length; i++) {
      const a = ALL_ZENITH_BUILDINGS[i];
      // Clear of north-south & east-west roads
      for (const rx of ZENITH_ROAD_CORRIDORS.nsXs) {
        const roadMin = rx - ZENITH_ROAD_CORRIDORS.halfWidth;
        const roadMax = rx + ZENITH_ROAD_CORRIDORS.halfWidth;
        assert.ok(
          a.maxX <= roadMin || a.minX >= roadMax,
          `${a.id} overlaps NS road at x=${rx}`
        );
      }
      for (const rz of ZENITH_ROAD_CORRIDORS.ewZs) {
        const roadMin = rz - ZENITH_ROAD_CORRIDORS.halfWidth;
        const roadMax = rz + ZENITH_ROAD_CORRIDORS.halfWidth;
        assert.ok(
          a.maxZ <= roadMin || a.minZ >= roadMax,
          `${a.id} overlaps EW road at z=${rz}`
        );
      }
      // Clear of water basins
      const nc = ZENITH_WATER_ZONES.northMarinaCove;
      assert.ok(a.minZ >= nc.maxZ, `${a.id} overlaps north marina cove`);
      const ec = ZENITH_WATER_ZONES.eastRegattaCove;
      const inEastCove = a.maxX > ec.minX && a.minX < ec.maxX && a.maxZ > ec.minZ && a.minZ < ec.maxZ;
      assert.equal(inEastCove, false, `${a.id} overlaps east regatta cove`);

      // Zero AABB overlap with other Zenith structures
      for (let j = i + 1; j < ALL_ZENITH_BUILDINGS.length; j++) {
        const b = ALL_ZENITH_BUILDINGS[j];
        const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        assert.ok(ox <= 0 || oz <= 0, `buildings ${a.id} and ${b.id} overlap (${ox}x${oz})`);
      }
    }
  });

  it('maintains a flat lakeside plateau at Y=25.0m and integrates 52 interactables, Route 801, shops, NPCs & GPS', () => {
    const centerSample = sampleBiomeAndHeight(ZENITH_CENTER.x, ZENITH_CENTER.z);
    assert.ok(Math.abs(centerSample.height - 25.0) < 0.75, `plateau height near 25m, got ${centerSample.height}`);

    assert.equal(ZENITH_INTERACTABLES.length, 52);
    assert.equal(ZENITH_BUS_STOPS.length, 4);
    for (const stop of ZENITH_BUS_STOPS) {
      assert.ok(getBusStopDestination(stop.id), `bus stop ${stop.id} connected in transit loop`);
      assert.ok(VICE_BAY_INTERACTABLES.some((i) => i.id === stop.id), `bus stop ${stop.id} interactable`);
    }
    assert.ok(VICE_BAY_INTERACTABLES.some((i) => i.id === 'int_zl_ferry_board_east'));

    const engine = new ZenithLakeOperationsEngine();
    const ferryEast = engine.executeInteraction('int_zl_ferry_board_east');
    assert.ok(ferryEast && ferryEast.teleportTarget, 'scenic ferry eastbound provides teleportTarget');
    assert.equal(ferryEast.teleportTarget.y, 25.0);
    const hydro = engine.executeInteraction('int_zl_hydro_turbine_console');
    assert.ok(hydro && (hydro.creditDelta ?? 0) > 0);
    const sample = engine.executeInteraction('int_zl_hydrology_water_sample');
    assert.ok(sample && (sample.creditDelta ?? 0) > 0);

    const zlShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_zl_'));
    const zlItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_zl_'));
    assert.equal(zlShops.length, 5);
    assert.equal(zlItems.length, 6);
    assert.equal(ZENITH_CITIZENS.length, 16);

    const zlNodes = ROAD_GRAPH_NODES.filter((n) => n.id.startsWith('zl_'));
    const zlEdges = ROAD_GRAPH_EDGES.filter((e) => e.from.startsWith('zl_') || e.to.startsWith('zl_'));
    assert.equal(zlNodes.length, 28);
    assert.ok(zlEdges.length >= 36);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 0 },
      { x: ZENITH_CENTER.x, y: ZENITH_CENTER.y, z: ZENITH_CENTER.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 4, 'GPS routes from Vice Bay to Zenith Lake');
  });
});
