import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildBrakeBarFlareRgba,
  buildRadialGlowRgba,
  buildRoadReddenPoolRgba,
  buildShopSpillPoolRgba,
  computeBrakeLightState,
  computeShopEmissiveIntensity,
  computeTrafficSignalGlowState,
  createBrakeLightGlowAssembly,
  createShopGlowStripAndPool,
  createSignalGlowHaloMesh,
  disposeEmissiveGlowCache,
} from './emissiveGlowSystem';

test('buildRadialGlowRgba peaks at center and falls cleanly to zero at outer rim', () => {
  const size = 32;
  const rgba = buildRadialGlowRgba(size, 0xffd0d0, 0xff1122, 2.2);
  assert.equal(rgba.length, size * size * 4);

  const centerIdx = (Math.floor(size / 2) * size + Math.floor(size / 2)) * 4;
  const cornerIdx = 0;

  assert.ok(rgba[centerIdx + 3] > 210, 'center alpha should be high');
  assert.equal(rgba[cornerIdx + 3], 0, 'corner alpha should be zero');
  assert.ok(rgba[centerIdx] > rgba[centerIdx + 2], 'red core should dominate blue');
});

test('buildBrakeBarFlareRgba forms a bright horizontal crimson bar fading to transparent edges', () => {
  const w = 64;
  const h = 32;
  const rgba = buildBrakeBarFlareRgba(w, h);
  assert.equal(rgba.length, w * h * 4);

  const midY = Math.floor(h / 2);
  const centerIdx = (midY * w + Math.floor(w / 2)) * 4;
  const leftHotIdx = (midY * w + Math.floor(w * 0.24)) * 4;
  const edgeIdx = (midY * w + 0) * 4;

  assert.ok(rgba[centerIdx + 3] > 150);
  assert.ok(rgba[leftHotIdx + 3] > 180);
  assert.equal(rgba[edgeIdx + 3], 0);
  assert.ok(rgba[leftHotIdx] > rgba[leftHotIdx + 1] * 1.8);
});

test('buildRoadReddenPoolRgba is strongly red-dominant and brightest near bumper row v=0', () => {
  const size = 64;
  const rgba = buildRoadReddenPoolRgba(size);
  assert.equal(rgba.length, size * size * 4);

  const midX = Math.floor(size / 2);
  const nearBumperIdx = (Math.floor(size * 0.14) * size + midX) * 4;
  const farTailIdx = (Math.floor(size * 0.92) * size + midX) * 4;
  const outerSideIdx = (Math.floor(size * 0.2) * size + 0) * 4;

  assert.ok(
    rgba[nearBumperIdx + 3] > rgba[farTailIdx + 3] * 3,
    'alpha must fade steeply from bumper toward rear'
  );
  assert.equal(rgba[outerSideIdx + 3], 0, 'outer corner alpha should be zero');
  assert.ok(
    rgba[nearBumperIdx] > rgba[nearBumperIdx + 1] * 3 &&
      rgba[nearBumperIdx] > rgba[nearBumperIdx + 2] * 3,
    'road bounce pool must stay strongly red-dominant'
  );
});

test('buildShopSpillPoolRgba produces warm fading sidewalk glow fan', () => {
  const size = 32;
  const rgba = buildShopSpillPoolRgba(size, 0xffd280);
  assert.equal(rgba.length, size * size * 4);

  const midX = Math.floor(size / 2);
  const nearDoor = (Math.floor(size * 0.12) * size + midX) * 4;
  const farCurb = (Math.floor(size * 0.96) * size + midX) * 4;
  assert.ok(rgba[nearDoor + 3] > rgba[farCurb + 3]);
  assert.ok(rgba[nearDoor] >= rgba[nearDoor + 2]);
});

test('computeBrakeLightState orders braking > stopped > reversing > parked > cruise', () => {
  const braking = computeBrakeLightState({
    isBraking: true,
    isReversing: false,
    isStoppedOrSlow: false,
    isParkedRunning: false,
  });
  const stopped = computeBrakeLightState({
    isBraking: false,
    isReversing: false,
    isStoppedOrSlow: true,
    isParkedRunning: false,
  });
  const reversing = computeBrakeLightState({
    isBraking: false,
    isReversing: true,
    isStoppedOrSlow: false,
    isParkedRunning: false,
  });
  const parked = computeBrakeLightState({
    isBraking: false,
    isReversing: false,
    isStoppedOrSlow: false,
    isParkedRunning: true,
  });
  const cruise = computeBrakeLightState({
    isBraking: false,
    isReversing: false,
    isStoppedOrSlow: false,
    isParkedRunning: false,
  });

  assert.ok(braking.emissiveIntensity > stopped.emissiveIntensity);
  assert.ok(stopped.emissiveIntensity > reversing.emissiveIntensity);
  assert.ok(reversing.emissiveIntensity > parked.emissiveIntensity);
  assert.ok(parked.emissiveIntensity > cruise.emissiveIntensity);
  assert.ok(braking.roadPoolOpacity > cruise.roadPoolOpacity);
  assert.ok(braking.roadTintOpacity > cruise.roadTintOpacity);
  assert.ok(braking.pointLightIntensity > parked.pointLightIntensity);
});

test('computeTrafficSignalGlowState and computeShopEmissiveIntensity calibrate visible daylight glow', () => {
  const redOn = computeTrafficSignalGlowState('red', 'red');
  const redOff = computeTrafficSignalGlowState('red', 'green');
  assert.equal(redOn.haloVisible, true);
  assert.ok(redOn.lensEmissive >= 3.0);
  assert.ok(redOn.haloOpacity > 0.8);
  assert.equal(redOff.haloVisible, false);
  assert.equal(redOff.haloOpacity, 0);

  assert.ok(computeShopEmissiveIntensity(0.05) >= 1.35);
  assert.ok(computeShopEmissiveIntensity(0.85) > computeShopEmissiveIntensity(0.05));
});

test('createBrakeLightGlowAssembly mounts additive flare + dual-layer road pool and modulates opacity', () => {
  const asm = createBrakeLightGlowAssembly({ barWidth: 2.4, poolLength: 5.0, poolStartZ: -2.0 });
  assert.equal(asm.flareMat.blending, THREE.AdditiveBlending);
  assert.equal(asm.roadPoolMat.blending, THREE.AdditiveBlending);
  assert.equal(asm.roadTintMat.blending, THREE.NormalBlending);
  assert.equal(asm.roadPoolMat.depthWrite, false);
  assert.ok(asm.roadPoolMesh.position.z < -2.0, 'road pool must sit rearward (-Z) behind bumper');

  asm.setIntensity(1.0);
  const hiPool = asm.roadPoolMat.opacity;
  const hiFlare = asm.flareMat.opacity;
  asm.setIntensity(0.25);
  assert.ok(asm.roadPoolMat.opacity < hiPool);
  assert.ok(asm.flareMat.opacity < hiFlare);

  const halo = createSignalGlowHaloMesh('red', 0.85);
  assert.equal(halo.mat.blending, THREE.AdditiveBlending);
  assert.equal(halo.mat.depthWrite, false);

  const shop = createShopGlowStripAndPool({
    width: 6.4,
    colorHex: 0xf59e0b,
    outwardNormalX: 0,
    outwardNormalZ: 1,
    doorX: 0,
    doorZ: 10,
  });
  assert.equal(shop.haloMat.blending, THREE.AdditiveBlending);
  assert.equal(shop.spillMat.blending, THREE.AdditiveBlending);
  assert.ok(shop.spillMesh.position.z > 10, 'spill pool must extend outward in front of doorway');

  shop.dispose();
  halo.mesh.geometry.dispose();
  halo.mat.dispose();
  asm.dispose();
  disposeEmissiveGlowCache();
});
