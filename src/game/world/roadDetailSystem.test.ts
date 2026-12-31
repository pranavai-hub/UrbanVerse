import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  STAGE2_GRID_COORDS,
  STAGE2_ROAD_WIDTH_M,
  buildManholeRgba,
  buildRepairPatchRgba,
  buildStage2RoadDetails,
  buildStormDrainRgba,
  buildTurnArrowRgba,
  generateStage2RoadDetails,
} from './roadDetailSystem';

test('Stage 2 road grid covers -80, -40, 0, 40, 80 m with 10 m canonical width', () => {
  assert.equal(STAGE2_ROAD_WIDTH_M, 10);
  assert.deepEqual([...STAGE2_GRID_COORDS], [-80, -40, 0, 40, 80]);

  const layout = generateStage2RoadDetails();
  assert.ok(layout.dashedLines.length >= 60, `dashedLines=${layout.dashedLines.length}`);
  assert.equal(layout.stopLines.length, STAGE2_GRID_COORDS.length * 4);
  assert.ok(layout.turnArrows.length >= STAGE2_GRID_COORDS.length * 4);
  assert.ok(layout.manholes.length >= 20);
  assert.ok(layout.stormDrains.length >= 24);
  assert.ok(layout.repairPatches.length >= 25);
});

test('Stage 2 procedural road hardware RGBA textures have valid alpha and geometry detail', () => {
  const manhole = buildManholeRgba(64);
  assert.equal(manhole.albedo.length, 64 * 64 * 4);
  assert.equal(manhole.normal.length, 64 * 64 * 4);
  assert.equal(manhole.albedo[3], 0, 'outer corner of circular manhole must be transparent');
  assert.equal(manhole.albedo[(32 * 64 + 32) * 4 + 3], 255, 'center of manhole must be opaque');

  const drain = buildStormDrainRgba(32, 48);
  assert.equal(drain.length, 32 * 48 * 4);
  assert.ok(drain[3] === 255);

  const arrow = buildTurnArrowRgba(32, 64);
  assert.equal(arrow.length, 32 * 64 * 4);
  assert.ok(arrow[(32 * 32 + 16) * 4 + 3] > 150, 'arrow shaft center should be painted');
  assert.equal(arrow[(4 * 32 + 2) * 4 + 3], 0, 'arrow corner should be transparent');

  const patch = buildRepairPatchRgba(48);
  assert.equal(patch.length, 48 * 48 * 4);
  assert.equal(patch[3], 0, 'repair patch outer corner must feather to zero');
  assert.ok(patch[(24 * 48 + 24) * 4] < 60, 'repair patch must be darker than asphalt');
});

test('buildStage2RoadDetails mounts instanced meshes in 6 draw calls', () => {
  const group = new THREE.Group();
  const built = buildStage2RoadDetails(group, 4);
  assert.equal(built.drawCallsAdded, 6);
  assert.equal(built.group.children.length, 6);
  assert.equal(group.children.length, 1);

  built.group.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });
});
