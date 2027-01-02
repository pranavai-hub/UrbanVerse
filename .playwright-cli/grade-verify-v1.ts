import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LUTPass } from 'three/addons/postprocessing/LUTPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { LUTCubeLoader } from 'three/addons/loaders/LUTCubeLoader.js';
import {
  COLOR_GRADE_GRAIN_STRENGTH,
  COLOR_GRADE_LUT_INTENSITY,
  COLOR_GRADE_LUT_URL,
  COLOR_GRADE_VIGNETTE_STRENGTH,
  ColorGradeCopyBeforePass,
  ColorGradeFinishShader,
  computeImageGradeMetrics,
} from '../src/game/weather/colorGradeLutPass';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const w = window.innerWidth;
const h = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(w, h, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();

// Bright blue sky dome with subtle warm sunlit cloud band to test sky detail retention
const skyCanvas = document.createElement('canvas');
skyCanvas.width = 512;
skyCanvas.height = 256;
const sctx = skyCanvas.getContext('2d')!;
const grad = sctx.createLinearGradient(0, 0, 0, 256);
grad.addColorStop(0.0, '#1d5da8');
grad.addColorStop(0.45, '#5ca2df');
grad.addColorStop(0.68, '#b8d7f0');
grad.addColorStop(0.82, '#f5d2a8');
grad.addColorStop(1.0, '#d8c5b4');
sctx.fillStyle = grad;
sctx.fillRect(0, 0, 512, 256);
// Soft layered bright clouds
sctx.fillStyle = 'rgba(255,252,246,0.68)';
for (let i = 0; i < 16; i++) {
  const cx = (i * 47 + 20) % 512;
  const cy = 62 + Math.sin(i * 1.7) * 26;
  sctx.beginPath();
  sctx.ellipse(cx, cy, 42 + (i % 3) * 18, 12 + (i % 2) * 6, 0, 0, Math.PI * 2);
  sctx.fill();
}
const skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.colorSpace = THREE.SRGBColorSpace;
skyTex.mapping = THREE.EquirectangularReflectionMapping;
scene.background = skyTex;

// Sun + cool sky fill + very slight hazy grey ambient (simulates pre-grade grey veil!)
const sun = new THREE.DirectionalLight('#fff0d6', 3.1);
sun.position.set(16, 12, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -20;
sun.shadow.camera.right = 20;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -12;
scene.add(sun);

const hemi = new THREE.HemisphereLight('#a8c8ef', '#4c5258', 0.92);
scene.add(hemi);

// Dark asphalt plaza (tests grey-veil removal & black point)
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ color: '#1a1c20', roughness: 0.92 })
);
road.rotation.x = -Math.PI / 2;
road.receiveShadow = true;
scene.add(road);

// Pure neutral white plaster tower & sunlit wall (tests white walls stay white, NOT orange!)
const whiteMat = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.85 });
const whiteBuilding = new THREE.Mesh(new THREE.BoxGeometry(7.5, 9.5, 5.5), whiteMat);
whiteBuilding.position.set(-4.2, 4.75, -8.5);
whiteBuilding.castShadow = true;
whiteBuilding.receiveShadow = true;
scene.add(whiteBuilding);

// Second white villa wall with deep recessed balcony overhang (darkest 1% shadow cavity!)
const overhang = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.45, 3.0), whiteMat);
overhang.position.set(-4.2, 5.4, -5.2);
overhang.castShadow = true;
scene.add(overhang);

const darkInterior = new THREE.Mesh(
  new THREE.BoxGeometry(5.5, 4.2, 0.5),
  new THREE.MeshStandardMaterial({ color: '#0b0d10', roughness: 0.95 })
);
darkInterior.position.set(-4.2, 2.2, -5.68);
scene.add(darkInterior);

// Warm cream architectural accent column (tests gentle warm highlight)
const creamMat = new THREE.MeshStandardMaterial({ color: '#e6c8a0', roughness: 0.65 });
const accent = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.2, 4.0), creamMat);
accent.position.set(1.2, 3.6, -9.2);
accent.castShadow = true;
accent.receiveShadow = true;
scene.add(accent);

// Lush tropical palms / greenery (tests deep natural greens)
const greenMat1 = new THREE.MeshStandardMaterial({ color: '#3b822d', roughness: 0.62 });
const greenMat2 = new THREE.MeshStandardMaterial({ color: '#4d9839', roughness: 0.58 });
const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.9 });
for (const [tx, tz, s] of [[4.2, -4.5, 1.0], [6.4, -6.2, 1.25], [2.4, -5.8, 0.85], [-8.8, -5.2, 1.05]]) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 4.2 * s, 10), trunkMat);
  trunk.position.set(tx, 2.1 * s, tz);
  trunk.castShadow = true;
  scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * s, 1), tx % 2 === 0 ? greenMat1 : greenMat2);
  crown.position.set(tx, 4.6 * s, tz);
  crown.scale.set(1.25, 0.85, 1.2);
  crown.castShadow = true;
  crown.receiveShadow = true;
  scene.add(crown);
}

const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 150);
camera.position.set(1.4, 3.2, 9.8);
camera.lookAt(-0.4, 4.2, -7.2);

// Exact requested pass order: RenderPass -> OutputPass -> LUTPass (real .cube @ 60%) -> Vignette + Grain + Slider
const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new OutputPass());

const copyBeforePass = new ColorGradeCopyBeforePass(w, h);
copyBeforePass.active = true;
composer.addPass(copyBeforePass);

const lutPass = new LUTPass({ intensity: COLOR_GRADE_LUT_INTENSITY });
composer.addPass(lutPass);

const finishPass = new ShaderPass(ColorGradeFinishShader);
finishPass.uniforms.tBefore.value = copyBeforePass.target.texture;
finishPass.uniforms.uResolution.value.set(w, h);
finishPass.uniforms.uVignette.value = COLOR_GRADE_VIGNETTE_STRENGTH;
finishPass.uniforms.uGrain.value = COLOR_GRADE_GRAIN_STRENGTH;
finishPass.uniforms.uGradeEnabled.value = 1.0;
finishPass.uniforms.uCompareActive.value = 1.0;
finishPass.uniforms.uSplitX.value = 0.5;
composer.addPass(finishPass);

const gl = renderer.getContext();
const sl = document.getElementById('sl') as HTMLInputElement;
const pct = document.getElementById('pct')!;
const renderNow = (split = finishPass.uniforms.uSplitX.value) => {
  finishPass.uniforms.uSplitX.value = split;
  finishPass.uniforms.uTime.value = 1.25;
  composer.render();
};

sl.addEventListener('input', () => {
  const v = Number(sl.value) / 100;
  pct.textContent = `${sl.value}%`;
  renderNow(v);
});

const readRegionAvg = (x0: number, y0: number, x1: number, y1: number) => {
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = Math.floor(y0 * h); y < Math.floor(y1 * h); y++) {
    for (let x = Math.floor(x0 * w); x < Math.floor(x1 * w); x++) {
      const i = (y * w + x) * 4;
      r += px[i]; g += px[i + 1]; b += px[i + 2]; n++;
    }
  }
  return { r: +(r / n).toFixed(1), g: +(g / n).toFixed(1), b: +(b / n).toFixed(1), rMinusB: +((r - b) / n).toFixed(1) };
};

const readFullMetrics = () => {
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return computeImageGradeMetrics(px);
};

new LUTCubeLoader().load(COLOR_GRADE_LUT_URL, (loaded) => {
  lutPass.lut = loaded.texture3D;
  renderNow(1.0); // full Before
  const beforeMetrics = readFullMetrics();
  const beforeWhite = readRegionAvg(0.28, 0.56, 0.36, 0.68);
  const beforeGreen = readRegionAvg(0.70, 0.44, 0.78, 0.52);

  renderNow(0.0); // full After
  const afterMetrics = readFullMetrics();
  const afterWhite = readRegionAvg(0.28, 0.56, 0.36, 0.68);
  const afterGreen = readRegionAvg(0.70, 0.44, 0.78, 0.52);

  renderNow(0.5); // 50/50 slider view!
  (window as any).__GRADE_VERIFY__ = {
    ready: true,
    lutLoadedSize: loaded.size,
    lutIntensity: lutPass.intensity,
    glErr: gl.getError(),
    beforeMetrics,
    afterMetrics,
    beforeWhite,
    afterWhite,
    beforeGreen,
    afterGreen,
    setSplit: (v: number) => {
      sl.value = String(Math.round(v * 100));
      pct.textContent = `${sl.value}%`;
      renderNow(v);
    },
  };
});
