import * as THREE from 'three';
import { createTwinTowerWaterfall } from '../src/game/world/twinTowerWaterfall';
import { LAGOON_REFLECTION_EXCLUDED_LAYER } from '../src/game/world/unifiedWaterEngine';

const W = 960;
const H = 540;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// Generate a high-contrast golden-hour + clouds equirectangular sky texture filtered with PMREMGenerator
// so the moving sky reflections and 0.3° panel-to-panel breaks are unmistakably visible.
function createTestEquirectangularSky(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1d4d88');
  grad.addColorStop(0.32, '#4f8ec7');
  grad.addColorStop(0.46, '#b8d7eb');
  grad.addColorStop(0.51, '#ffd9a8');
  grad.addColorStop(0.56, '#c49b76');
  grad.addColorStop(1.0, '#2a3944');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft golden cloud bands & crisp sun disc so reflections visibly sweep across glass when camera moves
  ctx.fillStyle = 'rgba(255, 248, 232, 0.72)';
  for (let i = 0; i < 18; i++) {
    const cx = (i * 89) % 1024;
    const cy = 120 + (i % 5) * 28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42 + (i % 3) * 24, 12 + (i % 2) * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const sunGrad = ctx.createRadialGradient(340, 225, 6, 340, 225, 68);
  sunGrad.addColorStop(0.0, 'rgba(255, 248, 220, 1.0)');
  sunGrad.addColorStop(0.3, 'rgba(255, 210, 148, 0.85)');
  sunGrad.addColorStop(1.0, 'rgba(255, 190, 110, 0.0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(260, 145, 160, 160);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

const skyEquirect = createTestEquirectangularSky();
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const envRT = pmrem.fromEquirectangular(skyEquirect);
pmrem.dispose();

scene.background = skyEquirect;
scene.environment = envRT.texture;
scene.environmentIntensity = 0.9;

const camera = new THREE.PerspectiveCamera(44, W / H, 0.4, 500);
camera.layers.enable(LAGOON_REFLECTION_EXCLUDED_LAYER);

const sun = new THREE.DirectionalLight(0xffd2a1, 2.2);
sun.position.set(80, 38, 120);
scene.add(sun);
const hemi = new THREE.HemisphereLight(0x8fb8f0, 0x3b4d54, 0.75);
scene.add(hemi);

const waterfall = createTwinTowerWaterfall({
  isPhone: false,
  position: { x: 0, y: 0, z: 0 },
  rotationY: 0,
  envMap: envRT.texture,
  maxAnisotropy: 8,
});
scene.add(waterfall.group);
waterfall.update(6.0);

function sampleWindowPixel(x: number, y: number, w = 24, h = 24): number {
  const gl = renderer.getContext();
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  }
  return Number((sum / (w * h)).toFixed(2));
}

function renderAngle(mode: 'closeup_a' | 'closeup_b' | 'wide') {
  if (mode === 'closeup_a') {
    camera.position.set(16, 46, 34);
    camera.lookAt(22, 48, 0);
  } else if (mode === 'closeup_b') {
    camera.position.set(36, 42, 34);
    camera.lookAt(22, 48, 0);
  } else {
    camera.position.set(32, 48, 152);
    camera.lookAt(0, 56, 0);
  }
  camera.updateMatrixWorld();
  renderer.render(scene, camera);
  return {
    mode,
    stats: waterfall.getStats(),
    centerMean: sampleWindowPixel(460, 260, 48, 48),
    leftPaneMean: sampleWindowPixel(340, 250, 28, 34),
    rightPaneMean: sampleWindowPixel(560, 250, 28, 34),
  };
}

(window as unknown as Record<string, unknown>).__WINDOW_CHECK__ = { renderAngle };
renderAngle('closeup_a');
