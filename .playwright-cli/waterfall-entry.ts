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
scene.background = new THREE.Color(0x9ec5e6);
scene.fog = new THREE.FogExp2(0xb8cfe4, 0.0018);

const camera = new THREE.PerspectiveCamera(48, W / H, 0.5, 600);
camera.layers.enable(LAGOON_REFLECTION_EXCLUDED_LAYER);

// Golden-hour sun + cool sky hemisphere fill
const sun = new THREE.DirectionalLight(0xffd2a1, 2.8);
sun.position.set(120, 62, 130);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -100;
sun.shadow.camera.right = 100;
sun.shadow.camera.top = 150;
sun.shadow.camera.bottom = -20;
sun.shadow.camera.far = 380;
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.08;
scene.add(sun);

const hemi = new THREE.HemisphereLight(0x8fb8f0, 0x3b4d54, 0.9);
scene.add(hemi);

// Lagoon water plane at groundY = 0
const lagoonMat = new THREE.MeshStandardMaterial({
  color: 0x165260,
  roughness: 0.14,
  metalness: 0.1,
});
const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), lagoonMat);
lagoon.rotation.x = -Math.PI / 2;
lagoon.receiveShadow = true;
scene.add(lagoon);

// Instantiate the ACTUAL production 120 m twin-tower waterfall at origin for clean framing
const waterfall = createTwinTowerWaterfall({
  isPhone: false,
  position: { x: 0, y: 0, z: 0 },
  rotationY: 0,
  maxAnisotropy: 8,
});
scene.add(waterfall.group);

function renderView(view: 'wide' | 'base_mist' | 'top_lip' | 'phone_wide', timeSec = 12.4) {
  waterfall.setPhoneMode(view === 'phone_wide');
  waterfall.update(timeSec, {
    sunColorHex: 0xffd2a1,
    ambientColorHex: 0x9bc4f0,
    fogColorHex: 0xb8cfe4,
    fogDensity: 0.0018,
  });

  if (view === 'wide' || view === 'phone_wide') {
    camera.position.set(34, 46, 178);
    camera.lookAt(0, 58, 0);
  } else if (view === 'base_mist') {
    camera.position.set(16, 10, 68);
    camera.lookAt(0, 12, 2);
  } else {
    camera.position.set(14, 108, 46);
    camera.lookAt(0, 108, 0);
  }
  camera.updateMatrixWorld();

  renderer.info.reset();
  renderer.render(scene, camera);

  // Also count particle draw calls explicitly by rendering only the drops+mist group
  const stats = waterfall.getStats();
  return {
    view,
    timeSec,
    stats,
    totalDrawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  };
}

(window as unknown as Record<string, unknown>).__WATERFALL_CHECK__ = {
  renderView,
};

renderView('wide', 12.4);
