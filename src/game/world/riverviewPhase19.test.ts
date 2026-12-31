import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_RIVERVIEW_BUILDINGS,
  RIVERVIEW_12_DISTRICTS,
  RIVERVIEW_BUS_STOPS,
  RIVERVIEW_CENTER,
  RIVERVIEW_INTERACTABLES,
  RIVERVIEW_LANDMARK_BUILDINGS,
  RIVERVIEW_RIVER_CHANNEL,
  RIVERVIEW_ROAD_CORRIDORS,
  RiverviewOperationsEngine,
  getRiverviewDistrictAt,
  isInsideRiverviewTown,
} from './riverviewTown';
import { globalGPSManager, ROAD_GRAPH_EDGES, ROAD_GRAPH_NODES } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES } from '../shops/shopCatalog';
import { RIVERVIEW_CITIZENS } from '../npcs/NPCSystem';
import { sampleBiomeAndHeight } from './islandGeography';
import { getDistrictNameAt } from './cities/worldData';
import { getBusStopDestination, VICE_BAY_INTERACTABLES } from './viceBayInteractions';

describe('Phase 19 — Complete Riverview Town Redevelopment', () => {
  it('defines 12 non-overlapping districts covering the 460m x 460m Riverview Town region', () => {
    assert.equal(RIVERVIEW_12_DISTRICTS.length, 12);
    const ids = new Set(RIVERVIEW_12_DISTRICTS.map((d) => d.id));
    assert.equal(ids.size, 12);

    for (let i = 0; i < RIVERVIEW_12_DISTRICTS.length; i++) {
      const a = RIVERVIEW_12_DISTRICTS[i];
      assert.ok(isInsideRiverviewTown(a.centerX, a.centerZ), `district ${a.id} center inside town`);
      assert.equal(getRiverviewDistrictAt(a.centerX, a.centerZ)?.id, a.id);
      assert.equal(getDistrictNameAt(a.centerX, a.centerZ), a.name);
      for (let j = i + 1; j < RIVERVIEW_12_DISTRICTS.length; j++) {
        const b = RIVERVIEW_12_DISTRICTS[j];
        const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        assert.ok(
          overlapX <= 0 || overlapZ <= 0,
          `districts ${a.id} and ${b.id} must not overlap`
        );
      }
    }
  });

  it('places 38 structures (15 enterable landmarks) clear of roads, river channel, and each other', () => {
    assert.equal(ALL_RIVERVIEW_BUILDINGS.length, 38);
    assert.equal(RIVERVIEW_LANDMARK_BUILDINGS.length, 15);
    assert.equal(RIVERVIEW_RIVER_CHANNEL.bridges.length, 4);

    for (const b of RIVERVIEW_LANDMARK_BUILDINGS) {
      assert.equal(b.enterable, true, `${b.id} must be enterable`);
      assert.ok(b.walkInDoor && b.walkInDoor.side && b.walkInDoor.radius > 0, `${b.id} valid walkInDoor`);
    }

    for (let i = 0; i < ALL_RIVERVIEW_BUILDINGS.length; i++) {
      const a = ALL_RIVERVIEW_BUILDINGS[i];
      for (const rx of RIVERVIEW_ROAD_CORRIDORS.nsXs) {
        const roadMin = rx - RIVERVIEW_ROAD_CORRIDORS.halfWidth;
        const roadMax = rx + RIVERVIEW_ROAD_CORRIDORS.halfWidth;
        assert.ok(a.maxX <= roadMin || a.minX >= roadMax, `${a.id} overlaps NS road at x=${rx}`);
      }
      for (const rz of RIVERVIEW_ROAD_CORRIDORS.ewZs) {
        const roadMin = rz - RIVERVIEW_ROAD_CORRIDORS.halfWidth;
        const roadMax = rz + RIVERVIEW_ROAD_CORRIDORS.halfWidth;
        assert.ok(a.maxZ <= roadMin || a.minZ >= roadMax, `${a.id} overlaps EW road at z=${rz}`);
      }
      assert.ok(
        a.maxZ <= RIVERVIEW_RIVER_CHANNEL.minZ || a.minZ >= RIVERVIEW_RIVER_CHANNEL.maxZ,
        `${a.id} overlaps Riverview river channel`
      );

      for (let j = i + 1; j < ALL_RIVERVIEW_BUILDINGS.length; j++) {
        const b = ALL_RIVERVIEW_BUILDINGS[j];
        const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        assert.ok(ox <= 0 || oz <= 0, `buildings ${a.id} and ${b.id} overlap (${ox}x${oz})`);
      }
    }
  });

  it('maintains a flat valley plateau at Y=12.0m and integrates 52 interactables, Route 901, shops, NPCs & GPS', () => {
    const centerSample = sampleBiomeAndHeight(RIVERVIEW_CENTER.x, RIVERVIEW_CENTER.z);
    assert.ok(Math.abs(centerSample.height - 12.0) < 0.75, `plateau height near 12m, got ${centerSample.height}`);

    assert.equal(RIVERVIEW_INTERACTABLES.length, 52);
    assert.equal(RIVERVIEW_BUS_STOPS.length, 4);
    for (const stop of RIVERVIEW_BUS_STOPS) {
      assert.ok(getBusStopDestination(stop.id), `bus stop ${stop.id} connected in transit loop`);
      assert.ok(VICE_BAY_INTERACTABLES.some((i) => i.id === stop.id), `bus stop ${stop.id} interactable`);
    }
    assert.ok(VICE_BAY_INTERACTABLES.some((i) => i.id === 'int_rv_riverboat_tour'));

    const engine = new RiverviewOperationsEngine();
    const tour = engine.executeInteraction('int_rv_riverboat_tour');
    assert.ok(tour && (tour.creditDelta ?? 0) < 0 && (tour.healthRestore ?? 0) > 0);
    const triage = engine.executeInteraction('int_rv_hospital_triage');
    assert.ok(triage && (triage.healthRestore ?? 0) > 0);
    const archive = engine.executeInteraction('int_rv_town_hall_archive');
    assert.ok(archive && (archive.creditDelta ?? 0) > 0);

    const rvShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_rv_'));
    const rvItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_rv_'));
    assert.equal(rvShops.length, 5);
    assert.equal(rvItems.length, 6);
    assert.equal(RIVERVIEW_CITIZENS.length, 16);

    const rvNodes = ROAD_GRAPH_NODES.filter((n) => n.id.startsWith('rv_'));
    const rvEdges = ROAD_GRAPH_EDGES.filter((e) => e.from.startsWith('rv_') || e.to.startsWith('rv_'));
    assert.equal(rvNodes.length, 28);
    assert.ok(rvEdges.length >= 36);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 0 },
      { x: RIVERVIEW_CENTER.x, y: RIVERVIEW_CENTER.y, z: RIVERVIEW_CENTER.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 4, 'GPS routes from Vice Bay to Riverview Town');
  });
});
