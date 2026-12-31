import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AIRPORT_12_DISTRICTS,
  AIRPORT_BUS_STOPS,
  AIRPORT_CENTER,
  AIRPORT_INTERACTABLES,
  AIRPORT_LANDMARK_BUILDINGS,
  AIRPORT_LANDSIDE_ROADS,
  AIRPORT_RUNWAYS,
  AIRPORT_TAXIWAYS,
  ALL_AIRPORT_BUILDINGS,
  AirportOperationsEngine,
  getAirportDistrictAt,
  isInsideAirportRegion,
} from './urbanverseAirport';
import { globalGPSManager, ROAD_GRAPH_EDGES, ROAD_GRAPH_NODES } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES } from '../shops/shopCatalog';
import { AIRPORT_CITIZENS } from '../npcs/NPCSystem';
import { sampleBiomeAndHeight } from './islandGeography';
import { getDistrictNameAt } from './cities/worldData';
import { getBusStopDestination, VICE_BAY_INTERACTABLES } from './viceBayInteractions';

describe('Phase 20 — Complete UrbanVerse International Airport Redevelopment', () => {
  it('defines 12 non-overlapping aviation zones covering the 880m x 600m airport precinct', () => {
    assert.equal(AIRPORT_12_DISTRICTS.length, 12);
    const ids = new Set(AIRPORT_12_DISTRICTS.map((d) => d.id));
    assert.equal(ids.size, 12);

    for (let i = 0; i < AIRPORT_12_DISTRICTS.length; i++) {
      const a = AIRPORT_12_DISTRICTS[i];
      assert.ok(isInsideAirportRegion(a.centerX, a.centerZ), `zone ${a.id} center inside airport`);
      assert.equal(getAirportDistrictAt(a.centerX, a.centerZ)?.id, a.id);
      assert.equal(getDistrictNameAt(a.centerX, a.centerZ), a.name);
      for (let j = i + 1; j < AIRPORT_12_DISTRICTS.length; j++) {
        const b = AIRPORT_12_DISTRICTS[j];
        const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        assert.ok(overlapX <= 0 || overlapZ <= 0, `zones ${a.id} and ${b.id} must not overlap`);
      }
    }
  });

  it('places 38 airport structures (15 enterable facilities) clear of dual runways, Taxiway Alpha, landside roads & each other', () => {
    assert.equal(ALL_AIRPORT_BUILDINGS.length, 38);
    assert.equal(AIRPORT_LANDMARK_BUILDINGS.length, 15);
    assert.equal(AIRPORT_RUNWAYS.length, 2);
    assert.ok(AIRPORT_TAXIWAYS.length >= 1);

    for (const b of AIRPORT_LANDMARK_BUILDINGS) {
      assert.equal(b.enterable, true, `${b.id} must be enterable`);
      assert.ok(b.walkInDoor && b.walkInDoor.side && b.walkInDoor.radius > 0, `${b.id} valid walkInDoor`);
    }

    for (let i = 0; i < ALL_AIRPORT_BUILDINGS.length; i++) {
      const a = ALL_AIRPORT_BUILDINGS[i];
      // Clear of both runways
      for (const rwy of AIRPORT_RUNWAYS) {
        const ox = Math.min(a.maxX, rwy.maxX) - Math.max(a.minX, rwy.minX);
        const oz = Math.min(a.maxZ, rwy.maxZ) - Math.max(a.minZ, rwy.minZ);
        assert.ok(ox <= 0 || oz <= 0, `${a.id} encroaches on ${rwy.id}`);
      }
      // Clear of Taxiway Alpha
      const twyA = AIRPORT_TAXIWAYS[0];
      const tox = Math.min(a.maxX, twyA.maxX) - Math.max(a.minX, twyA.minX);
      const toz = Math.min(a.maxZ, twyA.maxZ) - Math.max(a.minZ, twyA.minZ);
      assert.ok(tox <= 0 || toz <= 0, `${a.id} encroaches on Taxiway Alpha`);

      // Clear of main landside dropoff boulevard
      const loopMin = AIRPORT_LANDSIDE_ROADS.mainLoopZ - AIRPORT_LANDSIDE_ROADS.halfWidth;
      const loopMax = AIRPORT_LANDSIDE_ROADS.mainLoopZ + AIRPORT_LANDSIDE_ROADS.halfWidth;
      assert.ok(a.maxZ <= loopMin || a.minZ >= loopMax, `${a.id} overlaps main terminal drop-off loop`);

      // Zero AABB overlap with other structures
      for (let j = i + 1; j < ALL_AIRPORT_BUILDINGS.length; j++) {
        const b = ALL_AIRPORT_BUILDINGS[j];
        const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        assert.ok(ox <= 0 || oz <= 0, `structures ${a.id} and ${b.id} overlap (${ox}x${oz})`);
      }
    }
  });

  it('maintains a flat airfield plateau at Y=12.0m and integrates 52 interactables, Route 1001, shops, NPCs & GPS', () => {
    const centerSample = sampleBiomeAndHeight(AIRPORT_CENTER.x, AIRPORT_CENTER.z);
    assert.ok(Math.abs(centerSample.height - 12.0) < 0.75, `plateau height near 12m, got ${centerSample.height}`);
    const rwyWest = sampleBiomeAndHeight(-17800, -2636);
    const rwyEast = sampleBiomeAndHeight(-17000, -2636);
    assert.ok(Math.abs(rwyWest.height - 12.0) < 0.75 && Math.abs(rwyEast.height - 12.0) < 0.75, 'main runway flat at 12.0m');

    assert.equal(AIRPORT_INTERACTABLES.length, 52);
    assert.equal(AIRPORT_BUS_STOPS.length, 4);
    for (const stop of AIRPORT_BUS_STOPS) {
      assert.ok(getBusStopDestination(stop.id), `bus stop ${stop.id} connected in transit loop`);
      assert.ok(VICE_BAY_INTERACTABLES.some((i) => i.id === stop.id), `bus stop ${stop.id} interactable`);
    }
    assert.ok(VICE_BAY_INTERACTABLES.some((i) => i.id === 'int_ap_atc_runway_dispatch'));

    const engine = new AirportOperationsEngine();
    const checkin = engine.executeInteraction('int_ap_intl_checkin');
    assert.ok(checkin && (checkin.creditDelta ?? 0) > 0);
    const atc = engine.executeInteraction('int_ap_atc_runway_dispatch');
    assert.ok(atc && (atc.creditDelta ?? 0) > 0);
    const lounge = engine.executeInteraction('int_ap_vip_lounge_access');
    assert.ok(lounge && (lounge.healthRestore ?? 0) > 0);

    const apShops = VICE_BAY_SHOP_ZONES.filter((s) => s.id.startsWith('shop_ap_'));
    const apItems = SHOP_CATALOG.filter((i) => i.id.startsWith('item_ap_'));
    assert.equal(apShops.length, 5);
    assert.equal(apItems.length, 6);
    assert.equal(AIRPORT_CITIZENS.length, 16);

    const apNodes = ROAD_GRAPH_NODES.filter((n) => n.id.startsWith('ap_'));
    const apEdges = ROAD_GRAPH_EDGES.filter((e) => e.from.startsWith('ap_') || e.to.startsWith('ap_'));
    assert.equal(apNodes.length, 28);
    assert.ok(apEdges.length >= 36);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 0 },
      { x: AIRPORT_CENTER.x, y: AIRPORT_CENTER.y, z: AIRPORT_CENTER.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 4, 'GPS routes from Vice Bay to UrbanVerse International Airport');
  });
});
