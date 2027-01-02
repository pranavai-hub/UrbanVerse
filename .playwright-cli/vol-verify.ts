import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HalfResVolumetricLightPass, VOLUMETRIC_DEFAULT_INTENSITY } from '/src/game/weather/volumetricLightPass';

const width = 1280;
const height = 720;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(width, height);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88b4dc);

const camera = new THREE.PerspectiveCamera(50, width / height, 0.5, 450);
camera.position.set(0, 6, 48);
camera.lookAt(0, 14, -40);
camera.updateMatrixWorld();

// Low sun (~16 deg above horizon) angled through real gaps between tall city towers
const sunDir = new THREE.Vector3(0.32, 0.27, -0.91).normalize();
const sunLight = new THREE.DirectionalLight(0xffd6a0, 3.0);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -80;
sunLight.shadow.camera.right = 80;
sunLight.shadow.camera.top = 80;
sunLight.shadow.camera.bottom = -80;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 280;
sunLight.shadow.bias = -0.00025;
sunLight.shadow.normalBias = 0.04;
sunLight.position.copy(sunDir.clone().multiplyScalar(120));
sunLight.target.position.set(0, 0, -10);
scene.add(sunLight, sunLight.target);

const sunLightWide = new THREE.DirectionalLight(0xffd6a0, 0.0);
sunLightWide.castShadow = true;
sunLightWide.shadow.mapSize.set(2048, 2048);
sunLightWide.shadow.camera.left = -180;
sunLightWide.shadow.camera.right = 180;
sunLightWide.shadow.camera.top = 180;
sunLightWide.shadow.camera.bottom = -180;
sunLightWide.shadow.camera.near = 1;
sunLightWide.shadow.camera.far = 360;
sunLightWide.shadow.bias = -0.0004;
sunLightWide.shadow.normalBias = 0.08;
sunLightWide.position.copy(sunDir.clone().multiplyScalar(180));
sunLightWide.target.position.set(0, 0, -40);
scene.add(sunLightWide, sunLightWide.target);

const hemiLight = new THREE.HemisphereLight(0xb8d4f0, 0x485060, 0.75);
scene.add(hemiLight);

// Ground plaza
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0x4a5568, roughness: 0.85 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Row of towers creating real narrow vertical sunlit gaps (off-center!) + near & far buildings
const buildingMat = new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.78 });
const makeTower = (x: number, z: number, w: number, h: number, d: number, col = 0x3b4859) => {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    col === 0x3b4859 ? buildingMat : new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
  );
  m.position.set(x, h * 0.5, z);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
  return m;
};

// Occluder wall with 2 real narrow gaps on left & right of center
makeTower(-28, -22, 22, 58, 12);
makeTower(-4, -22, 13, 62, 12);
makeTower(21, -22, 16, 56, 12);
makeTower(45, -22, 18, 52, 12);

// Near building (left foreground) and far buildings (background) for pale-distance comparison
const nearBldg = makeTower(-22, 18, 8, 22, 8, 0x303c4d);
const farBldg = makeTower(-26, -120, 22, 42, 16, 0x303c4d);
const farBldg2 = makeTower(22, -135, 22, 40, 16, 0x303c4d);

// Separate depth target (matches how WeatherPostProcessing passes gtaoPass.depthTexture)
const depthTarget = new THREE.WebGLRenderTarget(width, height, {
  minFilter: THREE.NearestFilter,
  magFilter: THREE.NearestFilter,
  depthBuffer: true,
});
depthTarget.depthTexture = new THREE.DepthTexture(width, height, THREE.UnsignedIntType);

const composerTarget = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: true,
});

const composer = new EffectComposer(renderer, composerTarget);
composer.addPass(new RenderPass(scene, camera));

const volPass = new HalfResVolumetricLightPass(width, height, camera, THREE.HalfFloatType);
volPass.setDepthTexture(depthTarget.depthTexture);
composer.addPass(volPass);
composer.addPass(new OutputPass());

const renderFrame = (enabled: boolean, intensity: number) => {
  const gl = renderer.getContext();
  const clearErrs = () => { while (gl.getError() !== gl.NO_ERROR) {} };
  const log: Record<string, number> = {};

  clearErrs();
  // Populate shadow maps + standalone depth buffer
  renderer.setRenderTarget(depthTarget);
  renderer.render(scene, camera);
  log.afterDepthRender = gl.getError();

  renderer.setRenderTarget(null);
  sunLight.shadow.updateMatrices(sunLight);
  sunLightWide.shadow.updateMatrices(sunLightWide);

  volPass.update({
    sunDirection: { x: sunDir.x, y: sunDir.y, z: sunDir.z },
    sunColorHex: 0xffd6a0,
    skyColorHex: 0xb8d4f0,
    sunLight,
    sunLightWide,
    cloudCoverage: 0.05,
    rainIntensity: 0,
    nightFactor: 0,
    sunsetFactor: 0.65,
    isIndoors: false,
    enabled,
    intensity,
  });

  // Check individual pass errors by testing raw shadow render, renderPass, volPass, outputPass
  const prevLog: Record<string, number> = { ...log };
  composer.render();
  log.afterComposer = gl.getError();
  log.hasNearTex = sunLight.shadow.map?.depthTexture ? 1 : 0;
  log.hasWideTex = sunLightWide.shadow.map?.depthTexture ? 1 : 0;
  return { stats: volPass.getStats(true), log, prevLog };
};

// Warm up shadow maps
const statsDefault = renderFrame(true, VOLUMETRIC_DEFAULT_INTENSITY);

const sampleLumaAt = (ndcX: number, ndcY: number) => {
  const gl = renderer.getContext();
  const px = Math.floor((ndcX * 0.5 + 0.5) * width);
  const py = Math.floor((ndcY * 0.5 + 0.5) * height);
  const buf = new Uint8Array(4);
  gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  return { r: buf[0], g: buf[1], b: buf[2], luma: +(0.2126 * buf[0] + 0.7152 * buf[1] + 0.0722 * buf[2]).toFixed(2) };
};

const getProjectLuma = (obj: THREE.Object3D, yFrac = 0.5) => {
  const box = new THREE.Box3().setFromObject(obj);
  const p = new THREE.Vector3(
    (box.min.x + box.max.x) * 0.5,
    box.min.y + (box.max.y - box.min.y) * yFrac,
    box.max.z
  );
  p.project(camera);
  return sampleLumaAt(p.x, p.y);
};

(window as unknown as Record<string, unknown>).__VOL_TEST__ = {
  statsDefault,
  setMode: (enabled: boolean, intensity = VOLUMETRIC_DEFAULT_INTENSITY) => {
    const stats = renderFrame(enabled, intensity);
    const gl = renderer.getContext();
    return {
      stats,
      glError: gl.getError(),
      nearWall: getProjectLuma(nearBldg, 0.45),
      farWallLeft: getProjectLuma(farBldg, 0.45),
      farWallRight: getProjectLuma(farBldg2, 0.45),
      gapLeft: sampleLumaAt(-0.36, 0.05),
      shadowCenter: sampleLumaAt(-0.08, 0.05),
      gapRight: sampleLumaAt(0.20, 0.05),
    };
  },
};
