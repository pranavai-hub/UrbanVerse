import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFootstepDropRingVectors,
  computeWheelSprayEmissionRate,
  stepBallisticDrop,
} from './wetSplashAndSpraySystem';

test('footstep drop ring throws an even 360-degree radial ring of rising droplets', () => {
  const drops = computeFootstepDropRingVectors(2, 0.14, 14, 12, 7, 1.0, 0);
  assert.equal(drops.length, 12);

  let sumVx = 0;
  let sumVz = 0;
  for (const d of drops) {
    assert.ok(d.vy > 0.7, `expected upward droplet launch, got vy=${d.vy}`);
    assert.ok(Math.hypot(d.vx, d.vz) > 0.8, 'expected outward horizontal velocity');
    assert.ok(d.life > 0.25, 'expected positive drop lifetime');
    sumVx += d.vx;
    sumVz += d.vz;
  }
  // Ring should be balanced around the foot (not shooting off to only one side)
  assert.ok(Math.hypot(sumVx, sumVz) < 4.0, `ring unbalanced: (${sumVx}, ${sumVz})`);

  // Sprint increases splash energy
  const walkDrop = computeFootstepDropRingVectors(0, 0, 0, 10, 3, 1.0, 0)[0];
  const sprintDrop = computeFootstepDropRingVectors(0, 0, 0, 10, 3, 1.0, 1.0)[0];
  assert.ok(sprintDrop.vy > walkDrop.vy);
  assert.ok(Math.hypot(sprintDrop.vx, sprintDrop.vz) > Math.hypot(walkDrop.vx, walkDrop.vz));
});

test('ballistic drop arcs under gravity and never penetrates below ground', () => {
  let drop = computeFootstepDropRingVectors(0, 0, 0, 8, 1, 0.9, 0)[0];
  const startY = drop.y;
  drop = stepBallisticDrop(drop, 0, 0.05);
  assert.ok(drop.y > startY, 'drop should rise initially');

  for (let i = 0; i < 20; i++) {
    drop = stepBallisticDrop(drop, 0, 0.05);
    assert.ok(drop.y >= 0.01, `drop penetrated ground: y=${drop.y}`);
  }
  assert.equal(drop.vy, 0);
});

test('tire spray emission scales with speed, wetness, rear axle, and vehicle width', () => {
  assert.equal(computeWheelSprayEmissionRate(0.2, 1.0), 0, 'stationary car emits no spray');
  assert.equal(computeWheelSprayEmissionRate(12, 0.02), 0, 'completely dry road emits no spray');

  const slowRate = computeWheelSprayEmissionRate(3.0, 0.8, 1.0, true);
  const fastRate = computeWheelSprayEmissionRate(12.0, 0.8, 1.0, true);
  const frontRate = computeWheelSprayEmissionRate(12.0, 0.8, 1.0, false);
  const busRate = computeWheelSprayEmissionRate(12.0, 0.8, 1.35, true);

  assert.ok(fastRate > slowRate, 'faster wheels emit denser spray');
  assert.ok(fastRate > frontRate, 'rear tires emit heavier rooster-tail spray than front tires');
  assert.ok(busRate > fastRate, 'wide bus/truck tires emit wider heavier spray');
});
