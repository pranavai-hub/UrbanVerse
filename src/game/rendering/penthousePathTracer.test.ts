import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  PENTHOUSE_CAMERA_PRESETS,
  PENTHOUSE_ROOM_DIMS,
  buildPenthouseScene,
  createProceduralGoldenHdrEquirect,
} from './penthouseScene';
import {
  PENTHOUSE_PT_BOUNCES,
  PENTHOUSE_PT_FADE_MS,
  PENTHOUSE_PT_FILTER_GLOSSY,
  PENTHOUSE_PT_MAX_SAMPLES,
  PENTHOUSE_PT_MIN_SAMPLES,
  PENTHOUSE_PT_RENDER_DELAY_MS,
  PENTHOUSE_PT_TILES_X,
  PENTHOUSE_PT_TILES_Y,
  stepPathTracerControllerState,
} from './penthousePathTracer';
import {
  PENTHOUSE_SLOW_MS_PER_SAMPLE_THRESHOLD,
  detectSlowGpuForPathTracing,
  generateBlenderCyclesScript,
} from './penthouseCyclesFallback';

test('path tracer uses exact requested parameters', () => {
  assert.equal(PENTHOUSE_PT_BOUNCES, 6);
  assert.equal(PENTHOUSE_PT_TILES_X, 2);
  assert.equal(PENTHOUSE_PT_TILES_Y, 2);
  assert.equal(PENTHOUSE_PT_FILTER_GLOSSY, 0.5);
  assert.equal(PENTHOUSE_PT_MAX_SAMPLES, 500);
  assert.equal(PENTHOUSE_PT_FADE_MS, 400);
});

test('state machine keeps raster while moving and transitions cleanly on stop', () => {
  const moving = stepPathTracerControllerState({
    enabled: true,
    cameraMoved: true,
    msSinceStop: 1000,
    samples: 120,
  });
  assert.equal(moving.phase, 'raster');
  assert.equal(moving.shouldReset, true);
  assert.equal(moving.shouldAccumulate, false);
  assert.equal(moving.fadeProgress, 0);

  const waiting = stepPathTracerControllerState({
    enabled: true,
    cameraMoved: false,
    msSinceStop: PENTHOUSE_PT_RENDER_DELAY_MS - 10,
    samples: 0,
  });
  assert.equal(waiting.phase, 'waiting');
  assert.equal(waiting.shouldAccumulate, false);

  const tracingEarly = stepPathTracerControllerState({
    enabled: true,
    cameraMoved: false,
    msSinceStop: PENTHOUSE_PT_RENDER_DELAY_MS + 50,
    samples: PENTHOUSE_PT_MIN_SAMPLES - 1,
  });
  assert.equal(tracingEarly.phase, 'tracing');
  assert.equal(tracingEarly.shouldAccumulate, true);
  assert.equal(tracingEarly.fadeProgress, 0);

  const fadingMid = stepPathTracerControllerState({
    enabled: true,
    cameraMoved: false,
    msSinceStop: PENTHOUSE_PT_RENDER_DELAY_MS + PENTHOUSE_PT_FADE_MS * 0.5,
    samples: 12,
  });
  assert.equal(fadingMid.phase, 'fading');
  assert.equal(fadingMid.shouldAccumulate, true);
  assert.ok(fadingMid.fadeProgress > 0.49 && fadingMid.fadeProgress < 0.51);

  const settled = stepPathTracerControllerState({
    enabled: true,
    cameraMoved: false,
    msSinceStop: 5000,
    samples: PENTHOUSE_PT_MAX_SAMPLES,
  });
  assert.equal(settled.phase, 'settled');
  assert.equal(settled.shouldAccumulate, false);
  assert.equal(settled.fadeProgress, 1);
  assert.equal(settled.isSettled, true);
});

test('penthouse scene includes sun, equirect HDRI, 3 real RectAreaLight lamps, warm floor, and pale matte ceiling', () => {
  const rig = buildPenthouseScene();
  try {
    assert.ok(rig.sunLight instanceof THREE.DirectionalLight);
    assert.equal(rig.sunLight.castShadow, true);

    assert.equal(rig.scene.environment, rig.hdriTexture);
    assert.equal(rig.hdriTexture.mapping, THREE.EquirectangularReflectionMapping);
    assert.equal(rig.usingProceduralHdri, true);

    assert.equal(rig.areaLights.length, 3);
    for (const light of rig.areaLights) {
      assert.ok(light instanceof THREE.RectAreaLight);
      assert.ok(light.intensity > 0);
    }

    const ceilMat = rig.ceilingMesh.material as THREE.MeshStandardMaterial;
    const rugMat = rig.rugMesh.material as THREE.MeshStandardMaterial;
    assert.ok(ceilMat.roughness >= 0.85, 'ceiling should be matte plaster');
    assert.ok(ceilMat.color.r > 0.85 && ceilMat.color.b > 0.8, 'ceiling starts neutral pale');
    assert.ok(rugMat.color.r > rugMat.color.b * 2.0, 'terracotta rug should be warm saturated for floor bounce');

    // Verify procedural HDRI has bounded sun peak to prevent fireflies
    const hdr = createProceduralGoldenHdrEquirect(64, 32);
    const data = hdr.image.data as Float32Array;
    let maxVal = 0;
    for (let i = 0; i < data.length; i += 4) {
      maxVal = Math.max(maxVal, data[i], data[i + 1], data[i + 2]);
    }
    assert.ok(maxVal > 3.0 && maxVal <= 20.0, `unexpected HDR peak luminance: ${maxVal}`);
    hdr.dispose();

    // Ensure all 4 camera presets sit cleanly inside the penthouse room
    assert.equal(PENTHOUSE_CAMERA_PRESETS.length, 4);
    for (const preset of PENTHOUSE_CAMERA_PRESETS) {
      const [px, py, pz] = preset.position;
      assert.ok(Math.abs(px) < PENTHOUSE_ROOM_DIMS.width * 0.5);
      assert.ok(py > 0.2 && py < PENTHOUSE_ROOM_DIMS.height);
      assert.ok(Math.abs(pz) < PENTHOUSE_ROOM_DIMS.depth * 0.5);
    }
  } finally {
    rig.dispose();
  }
});

test('slow GPU detector flags software WebGL and high ms/sample honestly', () => {
  const sw = detectSlowGpuForPathTracing({
    rendererString: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))',
    msPerSample: 25,
  });
  assert.equal(sw.isTooSlow, true);
  assert.equal(sw.isSoftwareRenderer, true);

  const slowHw = detectSlowGpuForPathTracing({
    rendererString: 'ANGLE (Intel, Intel UHD Graphics)',
    msPerSample: PENTHOUSE_SLOW_MS_PER_SAMPLE_THRESHOLD + 50,
  });
  assert.equal(slowHw.isTooSlow, true);
  assert.equal(slowHw.isSoftwareRenderer, false);

  const fastGpu = detectSlowGpuForPathTracing({
    rendererString: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070)',
    msPerSample: 18,
  });
  assert.equal(fastGpu.isTooSlow, false);
});

test('Blender Cycles fallback script mirrors bounces, samples, denoiser, sun, HDRI, and area lamps', () => {
  const rig = buildPenthouseScene();
  try {
    const preset = PENTHOUSE_CAMERA_PRESETS[0];
    const py = generateBlenderCyclesScript({
      preset,
      cameraPosition: preset.position,
      cameraTarget: preset.target,
      cameraFovDeg: preset.fov,
      sunMeta: rig.sunMeta,
      areaLightMeta: rig.areaLightMeta,
      bounces: PENTHOUSE_PT_BOUNCES,
      samples: PENTHOUSE_PT_MAX_SAMPLES,
    });
    assert.ok(py.includes('scene.render.engine = "CYCLES"'));
    assert.ok(py.includes('scene.cycles.max_bounces = 6'));
    assert.ok(py.includes('scene.cycles.samples = 500'));
    assert.ok(py.includes('scene.cycles.sample_clamp_indirect = 8.0'));
    assert.ok(py.includes('scene.cycles.blur_glossy = 0.5'));
    assert.ok(py.includes('OPENIMAGEDENOISE'));
    assert.ok(py.includes('ShaderNodeTexEnvironment'));
    assert.ok(py.includes('type="SUN"'));
    assert.ok(py.includes('dining_pendant'));
    assert.ok(py.includes('ceiling_cove'));
    assert.ok(py.includes('floor_lamp'));
  } finally {
    rig.dispose();
  }
});
