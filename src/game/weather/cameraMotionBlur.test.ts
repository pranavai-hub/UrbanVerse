import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CameraMotionBlurShader,
  MOTION_BLUR_DEFAULT_SAMPLES,
  MOTION_BLUR_SHUTTER_SECONDS,
  computeMotionBlurShutterScale,
  computeViewProjDelta,
  distanceToRunnerCapsule,
  shouldResetCameraHistory,
} from './cameraMotionBlur';

test('computeMotionBlurShutterScale scales inversely with dt to stay frame-rate independent', () => {
  const s30 = computeMotionBlurShutterScale(1 / 30, MOTION_BLUR_SHUTTER_SECONDS);
  const s60 = computeMotionBlurShutterScale(1 / 60, MOTION_BLUR_SHUTTER_SECONDS);
  const s120 = computeMotionBlurShutterScale(1 / 120, MOTION_BLUR_SHUTTER_SECONDS);

  assert.ok(s60 > s30, '30 fps frame delta is 2x larger so shutter scale must be smaller');
  assert.ok(s120 > s60, '120 fps frame delta is smaller so shutter scale must be larger');
  assert.ok(Math.abs(s60 / s30 - 2.0) < 0.05, `Expected ~2x ratio, got ${s60 / s30}`);
});

test('shouldResetCameraHistory detects first frame and sudden teleports', () => {
  assert.equal(shouldResetCameraHistory({ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, false), true);
  assert.equal(shouldResetCameraHistory({ x: 0, y: 2, z: 0 }, { x: 0.4, y: 2, z: 0.2 }, true), false);
  assert.equal(shouldResetCameraHistory({ x: 0, y: 2, z: 0 }, { x: 25, y: 2, z: 0 }, true), true);
});

test('computeViewProjDelta returns 0 for identical matrices and > 0 after camera move', () => {
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.2, 600);
  cam.position.set(0, 2, 6);
  cam.lookAt(0, 1.35, 0);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();

  const prev = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const same = prev.clone();
  assert.equal(computeViewProjDelta(same, prev), 0);

  cam.position.z = 5.4;
  cam.updateMatrixWorld(true);
  const next = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  assert.ok(computeViewProjDelta(next, prev) > 0.001);
});

test('distanceToRunnerCapsule keeps entire runner body inside inner radius and blurs distant street', () => {
  const runner = {
    feetX: 2,
    feetY: 0,
    feetZ: -4,
    heightM: 1.75,
    innerRadiusM: 0.72,
    outerRadiusM: 1.32,
  };

  assert.ok(distanceToRunnerCapsule({ x: 2, y: 0.9, z: -4 }, runner) < 1e-9);
  assert.ok(distanceToRunnerCapsule({ x: 2.35, y: 1.65, z: -4 }, runner) < runner.innerRadiusM);
  assert.ok(distanceToRunnerCapsule({ x: 6, y: 1.0, z: -4 }, runner) > runner.outerRadiusM);
});

test('CameraMotionBlurShader defines depth reprojection and runner capsule anti-bleed uniforms', () => {
  assert.equal(MOTION_BLUR_DEFAULT_SAMPLES, 10);
  for (const key of [
    'tDiffuse',
    'tDepth',
    'uInvViewProj',
    'uPrevViewProj',
    'uShutterScale',
    'uMaxVelocity',
    'uMinVelocity',
    'uRunnerStart',
    'uRunnerEnd',
    'uRunnerInnerRadius',
    'uRunnerOuterRadius',
  ] as const) {
    assert.ok(key in CameraMotionBlurShader.uniforms, `Missing uniform ${key}`);
  }
  assert.match(CameraMotionBlurShader.fragmentShader, /uInvViewProj/);
  assert.match(CameraMotionBlurShader.fragmentShader, /uPrevViewProj/);
  assert.match(CameraMotionBlurShader.fragmentShader, /distToCapsule/);
});
