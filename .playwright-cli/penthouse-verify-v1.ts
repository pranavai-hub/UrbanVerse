import * as THREE from 'three';
import {
  PENTHOUSE_CAMERA_PRESETS,
  buildPenthouseScene,
} from '../src/game/rendering/penthouseScene';
import {
  createPenthousePathTracerController,
} from '../src/game/rendering/penthousePathTracer';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const width = 640;
const height = 360;
canvas.width = width;
canvas.height = height;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setPixelRatio(1);
renderer.setSize(width, height, false);

const rig = buildPenthouseScene();
const preset = PENTHOUSE_CAMERA_PRESETS[0]; // Living Lounge
const camera = new THREE.PerspectiveCamera(preset.fov, width / height, 0.1, 80);
camera.position.set(...preset.position);
camera.lookAt(...preset.target);

const gl = renderer.getContext();
const controller = createPenthousePathTracerController(renderer, rig.scene, camera);

const sampleCeilingAvg = () => {
  const px = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px);
  // Top-center strip corresponds to the matte plaster ceiling tray (in WebGL bottom-up coords)
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = Math.floor(height * 0.78); y < Math.floor(height * 0.94); y++) {
    for (let x = Math.floor(width * 0.30); x < Math.floor(width * 0.70); x++) {
      const i = (y * width + x) * 4;
      r += px[i]; g += px[i + 1]; b += px[i + 2]; n++;
    }
  }
  return {
    r: Number((r / n).toFixed(1)),
    g: Number((g / n).toFixed(1)),
    b: Number((b / n).toFixed(1)),
    warmthRMinusB: Number(((r - b) / n).toFixed(1)),
  };
};

// Render normal raster baseline first
renderer.render(rig.scene, camera);
const rasterGlErr = gl.getError();
const rasterCeiling = sampleCeilingAvg();

(window as any).__PT_VERIFY__ = {
  ready: true,
  rasterGlErr,
  rasterCeiling,
  stats: () => controller.getStats(),
  setPreset: (id: string) => {
    const p = PENTHOUSE_CAMERA_PRESETS.find((x) => x.id === id) ?? PENTHOUSE_CAMERA_PRESETS[0];
    camera.fov = p.fov;
    camera.position.set(...p.position);
    camera.lookAt(...p.target);
    camera.updateProjectionMatrix();
    controller.notifyCameraMoved();
    renderer.render(rig.scene, camera);
    return sampleCeilingAvg();
  },
  renderRaster: () => {
    controller.setEnabled(false);
    renderer.render(rig.scene, camera);
    return { ceiling: sampleCeilingAvg(), glErr: gl.getError() };
  },
  traceSamples: (targetSamples: number, maxTicks = 240) => {
    controller.setEnabled(true);
    // Start well past renderDelay so accumulation begins immediately
    let fakeNow = performance.now() + 2500;
    const pt = controller.pathTracer;
    pt.renderDelay = 0;
    pt.minSamples = 1;
    pt.fadeDuration = 0;
    pt.pausePathTracing = false;
    let ticks = 0;
    while (pt.samples < targetSamples && ticks < maxTicks) {
      fakeNow += 16;
      controller.renderFrame(fakeNow);
      ticks++;
    }
    const glErr = gl.getError();
    return {
      ticks,
      samples: pt.samples,
      glErr,
      ceiling: sampleCeilingAvg(),
      stats: controller.getStats(),
    };
  },
};
