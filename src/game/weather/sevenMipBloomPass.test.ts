import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BLOOM_THRESHOLD,
  SEVEN_MIP_BLOOM_LEVELS,
  computeBloomLevelWeights,
  computeBloomMipSizes,
} from './sevenMipBloomPass';

test('computeBloomMipSizes creates exactly 7 progressively halved blur sizes', () => {
  const sizes = computeBloomMipSizes(1280, 720, SEVEN_MIP_BLOOM_LEVELS);
  assert.equal(sizes.length, 7);
  assert.deepEqual(
    sizes.map((s) => [s.width, s.height]),
    [
      [640, 360],
      [320, 180],
      [160, 90],
      [80, 45],
      [40, 22],
      [20, 11],
      [10, 5],
    ]
  );
});

test('computeBloomMipSizes clamps tiny viewports to at least 1x1 across all 7 levels', () => {
  const sizes = computeBloomMipSizes(32, 16);
  assert.equal(sizes.length, 7);
  for (const s of sizes) {
    assert.ok(s.width >= 1 && s.height >= 1);
  }
});

test('computeBloomLevelWeights normalizes across 7 levels and shifts energy wider with radius', () => {
  const tight = computeBloomLevelWeights(0.2);
  const wide = computeBloomLevelWeights(0.95);

  assert.equal(tight.length, 7);
  assert.equal(wide.length, 7);

  const sumTight = tight.reduce((a, b) => a + b, 0);
  const sumWide = wide.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sumTight - 1) < 1e-6);
  assert.ok(Math.abs(sumWide - 1) < 1e-6);

  assert.ok(tight[0] > wide[0], 'Tight radius should concentrate more bloom energy in mip 0');
  assert.ok(wide[6] > tight[6], 'Wide radius should lift energy into coarsest mip 6');
});

test('default bloom threshold stays above ordinary white so only HDR super-white parts bloom', () => {
  assert.ok(DEFAULT_BLOOM_THRESHOLD > 1.0, 'Threshold must exceed 1.0 linear white');
});
