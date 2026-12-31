import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  ISLAND_BRIDGE_STRUCTURES,
  ISLAND_MOUNTAIN_PASSES,
  ISLAND_TUNNEL_STRUCTURES,
  auditInfrastructureGeometry,
  getBridgeStructureForSegment,
  getTunnelStructureForSegment,
  isSegmentInMountainPass,
} from './bridgesTunnelsPasses';
import { globalGPSManager, ISLAND_HIGHWAY_SEGMENTS } from '../navigation/GPSManager';
import { CHUNK_SIZE_METERS, sampleBiomeAndHeight } from './islandGeography';
import { TerrainChunkManager } from './TerrainChunkManager';

test('Phase 30 Infrastructure Audit: zero unbridged water crossings and all road grades <= 15.5%', () => {
  const audit = auditInfrastructureGeometry();
  assert.ok(audit.totalSegmentsChecked >= 35, 'Expected full outer highway/bridge/tunnel graph');
  assert.deepEqual(
    audit.unbridgedWaterSegmentIds,
    [],
    `Expected zero unbridged river/lake crossings, got: ${audit.unbridgedWaterSegmentIds.join(', ')}`
  );
  assert.deepEqual(
    audit.steepGradeSegmentIds,
    [],
    `Expected zero roads steeper than 15.5%, got: ${audit.steepGradeSegmentIds.join(', ')}`
  );
  assert.ok(
    audit.maxRoadGradePct <= 15.5,
    `Expected max road grade <= 15.5%, got ${audit.maxRoadGradePct}%`
  );
  assert.ok(
    audit.minBridgeWaterClearanceMeters >= 2.0,
    `Expected every bridge >= 2.0m above water surface, got ${audit.minBridgeWaterClearanceMeters}m`
  );
  assert.ok(
    audit.minTunnelClearanceMeters >= 6.5,
    `Expected every tunnel open bore >= 6.5m vertical clearance, got ${audit.minTunnelClearanceMeters}m`
  );
});

test('Phase 30 Bridges: all 5 architectural bridge styles represented with positive deck clearance and span metadata', () => {
  assert.ok(ISLAND_BRIDGE_STRUCTURES.length >= 11, 'Expected at least 11 major highway bridges');
  const styles = new Set(ISLAND_BRIDGE_STRUCTURES.map((b) => b.archStyle));
  for (const requiredStyle of [
    'suspension',
    'cable_stayed',
    'steel_arch',
    'concrete_viaduct',
    'timber_rural',
  ] as const) {
    assert.ok(styles.has(requiredStyle), `Expected bridge style '${requiredStyle}' to be constructed`);
  }

  for (const bridge of ISLAND_BRIDGE_STRUCTURES) {
    assert.ok(bridge.spanMeters >= 220, `Expected valid span for ${bridge.name}`);
    assert.ok(bridge.deckClearanceMeters >= 8, `Expected deck clearance >= 8m for ${bridge.name}`);
    assert.equal(getBridgeStructureForSegment(bridge.segmentId)?.name, bridge.name);
  }
});

test('Phase 30 Tunnels: illuminated open-bore drive-through clearance with smooth longitudinal grade', () => {
  assert.ok(ISLAND_TUNNEL_STRUCTURES.length >= 2, 'Expected alpine mountain tunnels');
  for (const tunnel of ISLAND_TUNNEL_STRUCTURES) {
    assert.ok(tunnel.boreHeightMeters >= 6.5);
    assert.ok(tunnel.boreWidthMeters >= 20);
    assert.ok(tunnel.lightingSpacingMeters > 0 && tunnel.lightingSpacingMeters <= 60);
    assert.equal(getTunnelStructureForSegment(tunnel.segmentId)?.name, tunnel.name);

    const seg = ISLAND_HIGHWAY_SEGMENTS.find((s) => s.id === tunnel.segmentId);
    assert.ok(seg, `Missing highway segment for tunnel ${tunnel.segmentId}`);
    const elevA = sampleBiomeAndHeight(seg.ax, seg.az).height;
    const elevB = sampleBiomeAndHeight(seg.bx, seg.bz).height;
    const elevMid = sampleBiomeAndHeight((seg.ax + seg.bx) * 0.5, (seg.az + seg.bz) * 0.5).height;
    const expectedMid = (elevA + elevB) * 0.5;
    assert.ok(
      Math.abs(elevMid - expectedMid) < 3.0,
      `Expected tunnel roadbed (${tunnel.name}) to bore smoothly at ${expectedMid.toFixed(1)}m, got ${elevMid.toFixed(1)}m`
    );
  }
});

test('Phase 30 Mountain Passes & GPS Routing: Frostpeak switchbacks, gorge bridge, overlooks, and Port Royale estuary route', () => {
  assert.ok(ISLAND_MOUNTAIN_PASSES.length >= 4);
  for (const pass of ISLAND_MOUNTAIN_PASSES) {
    assert.ok(pass.overlooks.length >= 1, `Expected scenic overlook turnout on ${pass.name}`);
    for (const segId of pass.segmentIds) {
      assert.equal(isSegmentInMountainPass(segId), true);
    }
  }

  const fpToZenith = globalGPSManager.calculateRoute(
    { x: -11400, y: 0, z: -8900 },
    { x: -10400, y: 0, z: -5350 },
    'driving'
  );
  assert.ok(fpToZenith.waypoints.length >= 5, 'Expected Frostpeak-Zenith route to traverse multi-leg switchbacks and gorge bridge');
  assert.equal(fpToZenith.crossesBridge, true);

  const gfToPort = globalGPSManager.calculateRoute(
    { x: -3600, y: 0, z: 6600 },
    { x: -100, y: 0, z: 7400 },
    'driving'
  );
  assert.ok(gfToPort.waypoints.length >= 2, 'Expected GPS route across Port Royale Estuary Bridge');
  assert.equal(gfToPort.crossesBridge, true);
});

test('Phase 30 3D Streaming: TerrainChunkManager builds bridges, open-bore tunnels & mountain passes without throwing and disposes cleanly', () => {
  const scene = new THREE.Scene();
  const manager = new TerrainChunkManager(scene);

  // Sample Frostpeak Gorge Arch Bridge (-12200, -6800), Frostpeak Alpine Tunnel (-10250, -8600), and Port Royale Bridge (-1800, 7115)
  const testCenters: Array<[number, number]> = [
    [-12200, -6800],
    [-10250, -8600],
    [-1800, 7115],
    [-31500, 16500],
  ];

  for (const [x, z] of testCenters) {
    const stats = manager.update(x, z, false);
    assert.ok(stats.loadedChunksCount >= 1);
    const cx = Math.floor(x / CHUNK_SIZE_METERS);
    const cz = Math.floor(z / CHUNK_SIZE_METERS);
    assert.ok(Number.isFinite(cx) && Number.isFinite(cz));
  }

  // Verify no box mesh center blocks the Frostpeak Alpine Tunnel interior roadway
  const fpTunnelSeg = ISLAND_HIGHWAY_SEGMENTS.find(
    (s) => s.id === 'hwy_frostpeak_tunnel__hwy_frostpeak'
  )!;
  const tunMidX = (fpTunnelSeg.ax + fpTunnelSeg.bx) * 0.5;
  const tunMidZ = (fpTunnelSeg.az + fpTunnelSeg.bz) * 0.5;
  const tunRoadY = sampleBiomeAndHeight(tunMidX, tunMidZ).height;
  manager.update(tunMidX, tunMidZ, false);

  const worldBoxes: THREE.Box3[] = [];
  const driverPt = new THREE.Vector3(tunMidX, tunRoadY + 2.2, tunMidZ);
  const instMat = new THREE.Matrix4();
  scene.updateMatrixWorld(true);
  scene.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh && obj.geometry instanceof THREE.BoxGeometry) {
      obj.geometry.computeBoundingBox();
      const baseBox = obj.geometry.boundingBox!;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, instMat);
        const worldMat = new THREE.Matrix4().multiplyMatrices(obj.matrixWorld, instMat);
        const box = baseBox.clone().applyMatrix4(worldMat);
        if (box.containsPoint(driverPt)) worldBoxes.push(box);
      }
    } else if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BoxGeometry) {
      const box = new THREE.Box3().setFromObject(obj);
      if (box.containsPoint(driverPt)) {
        worldBoxes.push(box);
      }
    }
  });
  assert.equal(
    worldBoxes.length,
    0,
    'Expected open-bore tunnel interior at driver height (+2.2m) to have 0 blocking box meshes'
  );

  manager.dispose();
});
