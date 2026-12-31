import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BAYVIEW_FOUNTAIN_POS,
  STAGE6_GRASS_BLADE_COUNT,
  STAGE6_TREE_SHAPES,
  buildStage6NatureAndStreetDetail,
} from './stage6NatureAndStreetDetail';

test('Stage 6 builds 3 branching tree shapes, 60,000 swaying grass blades, flowers, street props, fountain, playground & pool', () => {
  assert.equal(STAGE6_GRASS_BLADE_COUNT, 60_000);
  assert.equal(STAGE6_TREE_SHAPES.length, 3);

  const built = buildStage6NatureAndStreetDetail(1);
  assert.equal(built.treeCount, 12);
  assert.deepEqual(built.treeShapes, ['broadleaf_oak', 'conifer_pine', 'coastal_umbrella']);
  assert.equal(built.grassBladeCount, 60_000);
  assert.ok(built.flowerCount >= 120);
  assert.ok(built.streetPropCount >= 20);
  assert.deepEqual(built.fountainPosition, BAYVIEW_FOUNTAIN_POS);
  assert.ok(built.lampGlowMaterials.length >= 6);
  assert.ok(built.colliders.length >= 12);

  // Ensure no individual tree/prop mesh geometry is wildly oversized
  built.group.traverse((obj) => {
    if (
      'geometry' in obj &&
      obj.geometry &&
      obj.name !== 'stage6_swaying_grass_60k' &&
      obj.name !== 'stage6_park_flowers' &&
      obj.name !== 'stage6_fountain_spray'
    ) {
      const g = obj.geometry as { boundingSphere?: { radius: number } | null; computeBoundingSphere?: () => void };
      if (!g.boundingSphere && g.computeBoundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere) {
        assert.ok(g.boundingSphere.radius < 8.0, `Unexpectedly huge geometry radius: ${g.boundingSphere.radius}`);
      }
    }
  });

  // Advance animations safely without error
  built.update(1.5, 0.016, 1.2);
  built.update(4.2, 0.016, 0.8);

  built.dispose();
});
