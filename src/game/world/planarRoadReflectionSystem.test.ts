import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ROAD_REFLECTION_DEFAULTS,
  computePuddleMaskAtWorldXZ,
  computeReflectedCameraState,
  computeReflectionBlurAndGain,
  createPlanarRoadReflectionSystem,
} from './planarRoadReflectionSystem';

test('computeReflectedCameraState mirrors position, target, and up cleanly across y = planeY', () => {
  const planeY = 0.028;
  const mirrored = computeReflectedCameraState([2, 4.5, 18], [0, 1.2, -20], [0, 0.98, -0.2], planeY);

  assert.equal(mirrored.position[0], 2);
  assert.ok(Math.abs(mirrored.position[1] - (2 * planeY - 4.5)) < 1e-6);
  assert.equal(mirrored.position[2], 18);

  assert.equal(mirrored.target[0], 0);
  assert.ok(Math.abs(mirrored.target[1] - (2 * planeY - 1.2)) < 1e-6);
  assert.equal(mirrored.target[2], -20);

  assert.ok(Math.abs(mirrored.up[1] + 0.98) < 1e-6);
});

test('computePuddleMaskAtWorldXZ forms sharp puddles on Ocean Drive lanes and damp gaps between them', () => {
  const leftLanePuddle = computePuddleMaskAtWorldXZ(-3.2, 6.4, 0.62);
  const intersectionPuddle = computePuddleMaskAtWorldXZ(-0.6, -5.5, 0.62);
  const sportsCarPuddle = computePuddleMaskAtWorldXZ(3.2, 3.6, 0.62);

  assert.ok(leftLanePuddle > 0.72, `expected sharp puddle on left lane, got ${leftLanePuddle}`);
  assert.ok(intersectionPuddle > 0.72, `expected sharp puddle in intersection, got ${intersectionPuddle}`);
  assert.ok(sportsCarPuddle > 0.72, `expected sharp puddle near sports car, got ${sportsCarPuddle}`);

  // Sample across the road at a dry-ish damp area far from showcase puddles
  const lowCov = computePuddleMaskAtWorldXZ(5.8, -14.2, 0.2);
  const highCov = computePuddleMaskAtWorldXZ(5.8, -14.2, 0.9);
  assert.ok(highCov >= lowCov, 'higher puddle coverage must not reduce puddle mask');
});

test('computeReflectionBlurAndGain keeps puddles mirror-sharp and damp asphalt blurry', () => {
  const puddle = computeReflectionBlurAndGain(1.0, 0.66);
  const damp = computeReflectionBlurAndGain(0.0, 0.66);

  assert.ok(puddle.blurRadiusUv < damp.blurRadiusUv * 0.1, 'puddles must be far sharper than damp asphalt');
  assert.ok(puddle.reflectionGain > damp.reflectionGain, 'puddles must reflect more strongly than damp asphalt');
  assert.ok(puddle.roughness < damp.roughness, 'puddles must have lower optical roughness');
  assert.ok(puddle.rippleStrength < damp.rippleStrength, 'puddles must scatter less than rough damp asphalt');
});

test('createPlanarRoadReflectionSystem mounts road overlay meshes and cleans up cleanly', () => {
  const scene = new THREE.Scene();
  const sys = createPlanarRoadReflectionSystem(scene, false);

  assert.equal(sys.group.parent, scene);
  assert.ok(sys.group.children.length >= 6, 'should cover Ocean Drive and cross avenues');
  assert.equal(sys.renderTarget.width, ROAD_REFLECTION_DEFAULTS.desktopWidth);
  assert.equal(sys.renderTarget.height, ROAD_REFLECTION_DEFAULTS.desktopHeight);
  assert.equal(sys.material.transparent, true);
  assert.equal(sys.material.depthWrite, false);

  const stats = sys.getStats();
  assert.equal(stats.width, ROAD_REFLECTION_DEFAULTS.desktopWidth);
  assert.ok(stats.surfaceCount >= 6);

  sys.dispose();
  assert.equal(sys.group.parent, null);
});
