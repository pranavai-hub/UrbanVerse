import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WINDOW_GLASS_CONSTANTS,
  computeTiltedPanelNormal,
  createSharedWindowGlassMaterial,
  isWindowLitWithCurtainsAndLamp,
} from './reflectiveWindowGlass';

test('shared window glass material matches exact optical spec', () => {
  const mat = createSharedWindowGlassMaterial(null);
  assert.equal(mat.roughness, 0.05);
  assert.equal(mat.metalness, 0.25);
  assert.equal(mat.color.getHex(), 0xa9c9d2);
  assert.equal(mat.envMapIntensity, 1.1);
  assert.equal(WINDOW_GLASS_CONSTANTS.maxNormalTiltDeg, 0.3);
  assert.equal(WINDOW_GLASS_CONSTANTS.litInteriorRatio, 0.2);
  mat.dispose();
});

test('per-panel normal tilt stays within 0.3 degrees and differs between neighbouring panels', () => {
  const a = computeTiltedPanelNormal({ x: 0, y: 0, z: 1 }, 0.8, 0.2, 0.3);
  const b = computeTiltedPanelNormal({ x: 0, y: 0, z: 1 }, 0.65, 0.72, 0.3);

  const angleA = (Math.acos(Math.min(1, Math.max(-1, a.nz))) * 180) / Math.PI;
  const angleB = (Math.acos(Math.min(1, Math.max(-1, b.nz))) * 180) / Math.PI;
  assert.ok(angleA > 0 && angleA <= 0.3001);
  assert.ok(angleB > 0 && angleB <= 0.3001);
  assert.ok(Math.hypot(a.nx - b.nx, a.ny - b.ny, a.nz - b.nz) > 1e-4);

  const lenA = Math.hypot(a.nx, a.ny, a.nz);
  assert.ok(Math.abs(lenA - 1) < 1e-6);
});

test('curtains and warm lamps appear behind roughly one window in five', () => {
  let lit = 0;
  const total = 1000;
  for (let i = 0; i < total; i++) {
    if (isWindowLitWithCurtainsAndLamp(i, 0.2)) lit++;
  }
  const ratio = lit / total;
  assert.ok(ratio >= 0.16 && ratio <= 0.24, `expected ~0.20, got ${ratio}`);
});
