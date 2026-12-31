import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ISLAND_SETTLEMENTS,
  IslandRoadType,
  sampleBiomeAndHeight,
  sampleHighwayCorridorAt,
} from '../world/islandGeography';
import {
  ISLAND_HIGHWAY_SEGMENTS,
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  globalGPSManager,
} from './GPSManager';
import {
  ROAD_CATEGORY_SPECS,
  auditRoadNetworkIntegrity,
  getRoadCategorySpec,
  getSpeedLimitForRoadType,
} from './roadNetworkAudit';
import { SurfacePhysicsManager } from '../physics/PhysicsEngine';

const ALL_16_ROAD_TYPES: IslandRoadType[] = [
  'highway',
  'main',
  'commercial',
  'residential',
  'industrial',
  'coastal',
  'airport',
  'port',
  'rural',
  'farm',
  'forest',
  'mountain',
  'dirt_gravel',
  'pedestrian',
  'bridge',
  'tunnel',
];

test('Phase 28 Road Network: all 16 road types present, connected single component, zero orphans/duplicates', () => {
  assert.equal(ISLAND_SETTLEMENTS.length, 25);
  const audit = auditRoadNetworkIntegrity(ROAD_GRAPH_NODES, ROAD_GRAPH_EDGES, ISLAND_SETTLEMENTS);

  assert.deepEqual(audit.invalidEdgeEndpoints, [], 'No edge may point to missing node');
  assert.deepEqual(audit.duplicateEdgePairs, [], 'No duplicate edge pairs allowed');
  assert.equal(audit.connectedComponents, 1, 'Entire road network must be a single connected graph');
  assert.deepEqual(audit.orphanedNodeIds, [], 'No orphaned road nodes allowed');
  assert.deepEqual(audit.unservedSettlementIds, [], 'All 25 settlements must have road access');
  assert.deepEqual(
    audit.settlementsWithoutLocalSpurs,
    [],
    'All 25 settlements including Dreamland, Greenfield, Port Royale and 8 outer hubs must have local street spurs'
  );
  assert.equal(audit.isFullyConnected, true);

  for (const rt of ALL_16_ROAD_TYPES) {
    assert.ok(ROAD_CATEGORY_SPECS[rt], `Missing visual/physics spec for roadType=${rt}`);
    assert.ok(
      audit.roadTypeCounts[rt] > 0,
      `Expected ROAD_GRAPH_EDGES to contain at least one edge of type ${rt}`
    );
    assert.ok(getSpeedLimitForRoadType(rt) >= 20);
  }
});

test('Phase 28 Road Network: Dreamland, Greenfield, Port Royale & all 8 outer settlements have valid GPS routing', () => {
  const origin = { x: 0, y: 0, z: 14 }; // Vice Bay Central Crossroads

  const targets = [
    'dreamland_entertainment',
    'greenfield_farms',
    'port_royale_harbor',
    'azure_lagoon_cove',
    'silverhorn_peaks',
    'redwood_sanctuary',
    'clearwater_fjord',
    'west_horizon_airfield',
    'canyon_mesa_outpost',
    'golden_plains_ranch',
    'mistwood_wetlands',
  ];

  for (const id of targets) {
    const s = ISLAND_SETTLEMENTS.find((item) => item.id === id);
    assert.ok(s, `Settlement ${id} missing`);
    const route = globalGPSManager.calculateRoute(
      origin,
      { x: s!.x, y: s!.targetElevation, z: s!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `Expected GPS driving route to reach ${s!.name}`);
    assert.ok(route.totalDistanceMeters > 500, `Expected non-trivial route distance to ${s!.name}`);
  }

  // Test spur landmark node routing inside Dreamland, Greenfield, Port Royale
  const dlNode = ROAD_GRAPH_NODES.find((n) => n.id === 'dl_entry_emporium_mall');
  const gfNode = ROAD_GRAPH_NODES.find((n) => n.id === 'gf_entry_country_market');
  const prNode = ROAD_GRAPH_NODES.find((n) => n.id === 'pr_entry_authority_hq');
  assert.ok(dlNode && gfNode && prNode);

  const localRoute = globalGPSManager.calculateRoute(
    { x: dlNode!.x, y: 12, z: dlNode!.z },
    { x: prNode!.x, y: 2.5, z: prNode!.z },
    'driving'
  );
  assert.ok(localRoute.waypoints.length >= 4);
  assert.ok(localRoute.nextTurnInstruction.length > 0);
});

test('Phase 28 Physics & Surface Mapping: unpaved rural/farm/forest/dirt segments report gravel/mud traction', () => {
  const surfaceMgr = new SurfacePhysicsManager();

  // Pick a long unpaved rural/farm/forest/dirt segment away from Vice Bay
  const gravelSeg = ISLAND_HIGHWAY_SEGMENTS.find(
    (seg) =>
      (seg.roadType === 'rural' ||
        seg.roadType === 'farm' ||
        seg.roadType === 'forest' ||
        seg.roadType === 'dirt_gravel') &&
      Math.hypot(seg.ax, seg.az) > 400
  );
  assert.ok(gravelSeg, 'Expected unpaved ISLAND_HIGHWAY_SEGMENTS entry outside Vice Bay');

  const mx = (gravelSeg!.ax + gravelSeg!.bx) * 0.5;
  const mz = (gravelSeg!.az + gravelSeg!.bz) * 0.5;
  const corridor = sampleHighwayCorridorAt(mx, mz);
  assert.equal(corridor.onRoad, true);
  assert.ok(corridor.roadType);

  const spec = getRoadCategorySpec(corridor.roadType!);
  assert.ok(spec.surfaceCategory === 'gravel' || spec.surfaceCategory === 'earth');

  const drySurf = surfaceMgr.getSurfaceAt(mx, mz, 'clear', 'summer');
  assert.equal(drySurf.type, 'gravel');

  const stormSurf = surfaceMgr.getSurfaceAt(mx, mz, 'storm', 'autumn');
  assert.equal(stormSurf.type, 'mud');

  // Verify highway asphalt surface resolves as asphalt/wet_road
  const hwySeg = ISLAND_HIGHWAY_SEGMENTS.find(
    (seg) => seg.roadType === 'highway' && Math.hypot((seg.ax + seg.bx) * 0.5, (seg.az + seg.bz) * 0.5) > 500
  );
  assert.ok(hwySeg);
  const hx = (hwySeg!.ax + hwySeg!.bx) * 0.5;
  const hz = (hwySeg!.az + hwySeg!.bz) * 0.5;
  const biomeSample = sampleBiomeAndHeight(hx, hz);
  assert.equal(biomeSample.onRoad, true);
  assert.equal(surfaceMgr.getSurfaceAt(hx, hz, 'clear', 'summer').type, 'asphalt');
  assert.equal(surfaceMgr.getSurfaceAt(hx, hz, 'rain', 'summer').type, 'wet_road');
});
