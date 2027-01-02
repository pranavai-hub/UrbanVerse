import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  GTAO_DIRECT_SUN_ATTENUATION,
  GTAO_DISTANCE_EXPONENT,
  GTAO_DISTANCE_FALLOFF,
  GTAO_OUTSIDE_RADIUS_M,
  GTAO_OUTSIDE_THICKNESS_M,
  GTAO_PD_DEPTH_PHI,
  GTAO_PD_LUMA_PHI,
  GTAO_PD_NORMAL_PHI,
  GTAO_PD_RADIUS,
  GTAO_PD_RINGS,
  GTAO_PD_SAMPLES,
  GTAO_SAMPLES,
  GTAO_SCALE,
  GTAO_STRENGTH,
  GtaoCompositeShader,
  shouldExcludeThreeObjectFromGtao,
} from '../src/game/weather/gtaoConfig';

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
scene.background = new THREE.Color(0x9bc4e8); // open blue sky behind towers

const camera = new THREE.PerspectiveCamera(45, W / H, 0.3, 400);
camera.position.set(14, 7.2, 22);
camera.lookAt(0, 6.2, 0);

// Warm golden-hour side sun + sky hemisphere fill
const sun = new THREE.DirectionalLight(0xffd2a1, 3.0);
sun.position.set(30, 14, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -25;
sun.shadow.camera.right = 25;
sun.shadow.camera.top = 25;
sun.shadow.camera.bottom = -25;
sun.shadow.camera.far = 100;
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.04;
scene.add(sun);

const hemi = new THREE.HemisphereLight(0x8fb8f0, 0x6b6052, 0.85);
scene.add(hemi);

// Ground plaza
const plazaMat = new THREE.MeshStandardMaterial({ color: 0xb9b0a1, roughness: 0.88 });
const plaza = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), plazaMat);
plaza.rotation.x = -Math.PI / 2;
plaza.receiveShadow = true;
plaza.name = 'lagoon_plaza_deck';
scene.add(plaza);

// Sunlit foreground tower with protruding balconies (tests dark lines under balconies + subtle sunlit wall)
const towerMat = new THREE.MeshStandardMaterial({ color: 0xded8cc, roughness: 0.82 });
const tower = new THREE.Mesh(new THREE.BoxGeometry(10, 16, 8), towerMat);
tower.position.set(-2, 8, 0);
tower.castShadow = true;
tower.receiveShadow = true;
tower.name = 'residential_tower_A';
scene.add(tower);

for (let i = 0; i < 3; i++) {
  const y = 3.2 + i * 3.6;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 2.2), towerMat);
  slab.position.set(-2, y, 5.1);
  slab.castShadow = true;
  slab.receiveShadow = true;
  slab.name = `balcony_slab_${i}`;
  scene.add(slab);

  // Subtle side wall recess column
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.9, 0.12),
    new THREE.MeshPhysicalMaterial({
      color: 0xaad8ff,
      roughness: 0.08,
      transparent: true,
      opacity: 0.32,
      transmission: 0.7,
    })
  );
  rail.position.set(-2, y + 0.62, 6.12);
  rail.name = `balcony_glass_rail_${i}`;
  scene.add(rail);
}

// Distant second tower directly behind silhouette gap (tests zero grey halo around foreground tower!)
const farTowerMat = new THREE.MeshStandardMaterial({ color: 0xc9c6bf, roughness: 0.85 });
const farTower = new THREE.Mesh(new THREE.BoxGeometry(11, 24, 9), farTowerMat);
farTower.position.set(10.5, 12, -16);
farTower.castShadow = true;
farTower.receiveShadow = true;
farTower.name = 'distant_tower_B';
scene.add(farTower);

// Glass facade pane right in front of tower corner (MUST be excluded from GTAO!)
const glassPane = new THREE.Mesh(
  new THREE.BoxGeometry(4.0, 6.0, 0.12),
  new THREE.MeshPhysicalMaterial({
    color: 0x99d1ff,
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: 0.35,
    transmission: 0.85,
  })
);
glassPane.position.set(5.2, 3.2, 5.0);
glassPane.name = 'lobby_window_glass';
scene.add(glassPane);

// Calm transparent lagoon water strip in foreground (MUST be excluded from GTAO!)
const waterMat = new THREE.MeshPhysicalMaterial({
  color: 0x2f7f80,
  roughness: 0.12,
  transparent: true,
  opacity: 0.72,
});
waterMat.userData.isUnifiedLagoonWaterShader = true;
const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), waterMat);
waterPlane.rotation.x = -Math.PI / 2;
waterPlane.position.set(0, 0.08, 12.5);
waterPlane.name = 'lagoon_water';
scene.add(waterPlane);

// Rain / dust particles floating in front (MUST be excluded from GTAO!)
const ptsGeo = new THREE.BufferGeometry();
const ptArr = new Float32Array(120 * 3);
for (let i = 0; i < 120; i++) {
  ptArr[i * 3 + 0] = -8 + ((i * 37) % 20);
  ptArr[i * 3 + 1] = 1 + ((i * 19) % 12);
  ptArr[i * 3 + 2] = 6 + ((i * 13) % 8);
}
ptsGeo.setAttribute('position', new THREE.BufferAttribute(ptArr, 3));
const particles = new THREE.Points(
  ptsGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 })
);
particles.name = 'rain_particles';
scene.add(particles);

// EffectComposer matching src/game/weather/WeatherPostProcessing.ts order:
// RenderPass -> GTAOPass -> GtaoCompositeShader -> OutputPass
const composerTarget = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: true,
});
const composer = new EffectComposer(renderer, composerTarget);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const gtaoPass = new GTAOPass(scene, camera, W, H);
gtaoPass.updateGtaoMaterial({
  radius: GTAO_OUTSIDE_RADIUS_M,
  distanceExponent: GTAO_DISTANCE_EXPONENT,
  thickness: GTAO_OUTSIDE_THICKNESS_M,
  distanceFallOff: GTAO_DISTANCE_FALLOFF,
  scale: GTAO_SCALE,
  samples: GTAO_SAMPLES,
  screenSpaceRadius: false,
});
gtaoPass.updatePdMaterial({
  lumaPhi: GTAO_PD_LUMA_PHI,
  depthPhi: GTAO_PD_DEPTH_PHI,
  normalPhi: GTAO_PD_NORMAL_PHI,
  radius: GTAO_PD_RADIUS,
  rings: GTAO_PD_RINGS,
  samples: GTAO_PD_SAMPLES,
});
gtaoPass.output = GTAOPass.OUTPUT.Off;
gtaoPass.needsSwap = false;

const cache = (gtaoPass as unknown as { _visibilityCache: THREE.Object3D[] })._visibilityCache;
let excludedCount = 0;
(gtaoPass as unknown as { _overrideVisibility: () => void })._overrideVisibility = () => {
  let c = 0;
  scene.traverse((obj) => {
    if (obj.visible && shouldExcludeThreeObjectFromGtao(obj)) {
      obj.visible = false;
      cache.push(obj);
      c++;
    }
  });
  excludedCount = c;
};
composer.addPass(gtaoPass);

const gtaoCompositePass = new ShaderPass(GtaoCompositeShader);
gtaoCompositePass.uniforms.tGtao.value = gtaoPass.gtaoMap;
gtaoCompositePass.uniforms.tDepth.value = gtaoPass.depthTexture;
gtaoCompositePass.uniforms.uAoEnabled.value = 1.0;
gtaoCompositePass.uniforms.uDebugOnlyAo.value = 0.0;
gtaoCompositePass.uniforms.uAoStrength.value = GTAO_STRENGTH;
gtaoCompositePass.uniforms.uDirectSunAttenuation.value = GTAO_DIRECT_SUN_ATTENUATION;
composer.addPass(gtaoCompositePass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

function sampleRegionMean(x: number, y: number, w: number, h: number): number {
  const gl = renderer.getContext();
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  }
  return Number((sum / (w * h)).toFixed(2));
}

function renderMode(mode: 'on' | 'off' | 'ao_only', camOffsetX = 0) {
  camera.position.set(14 + camOffsetX, 7.2, 22);
  camera.lookAt(0, 6.2, 0);
  camera.updateMatrixWorld();
  gtaoCompositePass.uniforms.uAoEnabled.value = mode === 'off' ? 0.0 : 1.0;
  gtaoCompositePass.uniforms.uDebugOnlyAo.value = mode === 'ao_only' ? 1.0 : 0.0;
  composer.render();
  return {
    mode,
    camOffsetX,
    excludedCount,
    skySample: sampleRegionMean(120, 40, 40, 40),
    underBalconyMean: sampleRegionMean(360, 290, 60, 18),
    sunlitWallMean: sampleRegionMean(470, 220, 40, 40),
    glassAreaMean: sampleRegionMean(565, 345, 35, 35),
    waterAreaMean: sampleRegionMean(430, 470, 60, 25),
    towerSkyEdgeMean: sampleRegionMean(275, 160, 12, 60),
  };
}

(window as unknown as Record<string, unknown>).__GTAO_CHECK__ = {
  renderMode,
  getReady: () => true,
};

renderMode('on');
