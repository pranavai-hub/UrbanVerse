import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  SUN_RAYMARCH_DAY_COLOR_HEX,
  SUN_RAYMARCH_DEFAULT_SAMPLES,
  SUN_RAYMARCH_SUNSET_COLOR_HEX,
  SunRaymarchShader,
  computeSunRaymarchColorHex,
  computeSunRaymarchStrength,
  projectSunToScreenUv,
} from './sunRaymarchEffect';

function makeCamera(lookAt: [number, number, number]): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.2, 600);
  cam.position.set(0, 2, 0);
  cam.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

test('projectSunToScreenUv projects sun directly ahead near center', () => {
  const cam = makeCamera([0, 2, -100]);
  const res = projectSunToScreenUv({ x: 0, y: 0.2, z: -1 }, cam);

  assert.equal(res.inFront, true);
  assert.ok(res.facingDot > 0.9, `Expected high facingDot, got ${res.facingDot}`);
  assert.ok(Math.abs(res.u - 0.5) < 0.02, `Expected u near 0.5, got ${res.u}`);
  assert.ok(res.v > 0.55 && res.v < 0.95, `Expected v above horizon, got ${res.v}`);
  assert.ok(res.visibility > 0.9, `Expected strong visibility, got ${res.visibility}`);
});

test('projectSunToScreenUv fades to zero when sun is behind camera', () => {
  const cam = makeCamera([0, 2, -100]);
  const res = projectSunToScreenUv({ x: 0, y: 0.3, z: 1 }, cam);

  assert.equal(res.inFront, false);
  assert.ok(res.facingDot < 0);
  assert.equal(res.visibility, 0);
});

test('computeSunRaymarchStrength responds to daylight, sunset, clouds, rain, night, and indoors', () => {
  const clearDay = computeSunRaymarchStrength({
    sunElevation: 0.65,
    cloudCoverage: 0.1,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0,
    isIndoors: false,
    visibility: 1,
  });
  const goldenSunset = computeSunRaymarchStrength({
    sunElevation: 0.28,
    cloudCoverage: 0.1,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0.9,
    isIndoors: false,
    visibility: 1,
  });
  const heavyOvercast = computeSunRaymarchStrength({
    sunElevation: 0.65,
    cloudCoverage: 0.95,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0,
    isIndoors: false,
    visibility: 1,
  });
  const heavyRain = computeSunRaymarchStrength({
    sunElevation: 0.65,
    cloudCoverage: 0.85,
    rainIntensity: 0.9,
    nightFactor: 0,
    sunsetFactor: 0,
    isIndoors: false,
    visibility: 1,
  });
  const night = computeSunRaymarchStrength({
    sunElevation: -0.1,
    cloudCoverage: 0,
    rainIntensity: 0,
    nightFactor: 1,
    sunsetFactor: 0,
    isIndoors: false,
    visibility: 1,
  });
  const indoors = computeSunRaymarchStrength({
    sunElevation: 0.65,
    cloudCoverage: 0,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0,
    isIndoors: true,
    visibility: 1,
  });

  assert.ok(clearDay > 0.45 && clearDay <= 1, `Unexpected clearDay=${clearDay}`);
  assert.ok(goldenSunset > clearDay, 'Sunset should boost warm atmospheric scatter');
  assert.ok(heavyOvercast < clearDay * 0.25, 'Heavy clouds should strongly dim sun shafts');
  assert.ok(heavyRain < 0.05, 'Heavy rain should nearly suppress sun shafts');
  assert.equal(night, 0);
  assert.equal(indoors, 0);
});

test('computeSunRaymarchColorHex stays warm in day and shifts orange at sunset', () => {
  const dayCol = new THREE.Color(computeSunRaymarchColorHex(SUN_RAYMARCH_DAY_COLOR_HEX, 0));
  const sunsetCol = new THREE.Color(computeSunRaymarchColorHex(SUN_RAYMARCH_SUNSET_COLOR_HEX, 1));

  assert.ok(dayCol.r >= dayCol.g && dayCol.g >= dayCol.b, 'Day raymarch tint must be warm');
  assert.ok(sunsetCol.r > sunsetCol.g + 0.15 && sunsetCol.g > sunsetCol.b + 0.1, 'Sunset tint must shift orange');
});

test('SunRaymarchShader exposes required depth/raymarch uniforms and GLSL structure', () => {
  assert.equal(SUN_RAYMARCH_DEFAULT_SAMPLES, 28);
  assert.equal(SunRaymarchShader.defines.SUN_RAYMARCH_SAMPLES, 28);
  for (const key of [
    'tDiffuse',
    'tDepth',
    'uSunScreenPos',
    'uSunColor',
    'uStrength',
    'uDensity',
    'uDecay',
    'uWeight',
    'uExposure',
    'uCameraNear',
    'uCameraFar',
    'uAspect',
  ] as const) {
    assert.ok(key in SunRaymarchShader.uniforms, `Missing uniform ${key}`);
  }
  assert.match(SunRaymarchShader.fragmentShader, /sampleOpenSky/);
  assert.match(SunRaymarchShader.fragmentShader, /uSunScreenPos\s*-\s*vUv/);
  assert.match(SunRaymarchShader.fragmentShader, /illuminationDecay\s*\*=\s*uDecay/);
});

test('projectSunToScreenUv retains warm shaft visibility for slightly off-screen overhead sun', () => {
  const cam = makeCamera([0, 2, -100]);
  const res = projectSunToScreenUv({ x: 0.65, y: 0.62, z: -0.44 }, cam);

  assert.equal(res.inFront, true);
  assert.ok(res.visibility > 0.25, `Expected positive off-screen visibility, got ${res.visibility}`);
});
