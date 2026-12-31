import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SurfaceNormalKind,
  generateRoadCrackPlacements,
  generateSurfaceHeightField,
  heightFieldToNormalRgba,
} from './surfaceNormalMaps';

const ALL_SURFACES: SurfaceNormalKind[] = ['asphalt', 'pavers', 'plaster', 'bark', 'clothes'];

test('all 5 procedural surface heightfields are bounded [0,1] and non-flat', () => {
  const size = 64;
  for (const kind of ALL_SURFACES) {
    const h = generateSurfaceHeightField(kind, size);
    assert.equal(h.length, size * size);
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    for (let i = 0; i < h.length; i++) {
      const v = h[i];
      assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, `${kind} value out of bounds: ${v}`);
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
    }
    const mean = sum / h.length;
    let varSum = 0;
    for (let i = 0; i < h.length; i++) varSum += (h[i] - mean) * (h[i] - mean);
    const std = Math.sqrt(varSum / h.length);
    assert.ok(max - min > 0.25, `${kind} height range too flat: ${(max - min).toFixed(3)}`);
    assert.ok(std > 0.04, `${kind} variance too flat: ${std.toFixed(4)}`);
  }
});

test('asphalt heightfield contains real carved crack depressions and pavers contain recessed joints', () => {
  const asphalt = generateSurfaceHeightField('asphalt', 128);
  let deepCrackPixels = 0;
  for (let i = 0; i < asphalt.length; i++) {
    if (asphalt[i] < 0.32) deepCrackPixels++;
  }
  assert.ok(deepCrackPixels >= 20, `Expected carved asphalt crack pixels, found ${deepCrackPixels}`);

  const pavers = generateSurfaceHeightField('pavers', 64);
  let mortarPixels = 0;
  for (let i = 0; i < pavers.length; i++) {
    if (pavers[i] < 0.35) mortarPixels++;
  }
  assert.ok(mortarPixels >= 200, `Expected recessed paver mortar joints, found ${mortarPixels}`);
});

test('tangent-space normal maps encode valid unit-length outward normals with XY relief', () => {
  const size = 64;
  for (const kind of ALL_SURFACES) {
    const h = generateSurfaceHeightField(kind, size);
    const rgba = heightFieldToNormalRgba(h, size, 3.0);
    assert.equal(rgba.length, size * size * 4);
    let tiltedPixels = 0;
    for (let i = 0; i < size * size; i++) {
      const nx = (rgba[i * 4] / 255) * 2 - 1;
      const ny = (rgba[i * 4 + 1] / 255) * 2 - 1;
      const nz = (rgba[i * 4 + 2] / 255) * 2 - 1;
      const len = Math.hypot(nx, ny, nz);
      assert.ok(len > 0.9 && len < 1.1, `${kind} normal not unit length: ${len}`);
      assert.ok(nz > 0, `${kind} normal Z must point outward`);
      if (Math.hypot(nx, ny) > 0.12) tiltedPixels++;
    }
    assert.ok(
      tiltedPixels > size * size * 0.2,
      `${kind} normal map lacks sufficient XY relief (${tiltedPixels} tilted pixels)`
    );
  }
});

test('road crack placements are deterministic, stay within road bounds, and cover foreground Ocean Drive', () => {
  const p1 = generateRoadCrackPlacements(2026);
  const p2 = generateRoadCrackPlacements(2026);
  assert.deepEqual(p1, p2);
  assert.ok(p1.length >= 30);

  const foregroundCracks = p1.filter((p) => Math.abs(p.x) <= 6.2 && p.z >= -20 && p.z <= 22);
  assert.ok(foregroundCracks.length >= 4, 'Expected foreground Ocean Drive road cracks near spawn');

  for (const p of p1) {
    assert.ok(p.width >= 2.0 && p.width <= 6.0);
    assert.ok(p.length >= 2.5 && p.length <= 7.0);
    assert.ok(p.opacity >= 0.5 && p.opacity <= 1.0);
  }
});
