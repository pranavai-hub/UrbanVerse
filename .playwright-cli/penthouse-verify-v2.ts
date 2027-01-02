import * as THREE from 'three';
import {
  PENTHOUSE_CAMERA_PRESETS,
  buildPenthouseScene,
} from '../src/game/rendering/penthouseScene';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const width = 960;
const height = 540;
canvas.width = width;
canvas.height = height;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.90;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setPixelRatio(1);
renderer.setSize(width, height, false);

const rig = buildPenthouseScene();
const preset = PENTHOUSE_CAMERA_PRESETS[0]; // Living Lounge
const camera = new THREE.PerspectiveCamera(preset.fov, width / height, 0.1, 80);
camera.position.set(...preset.position);
camera.lookAt(...preset.target);

renderer.render(rig.scene, camera);

(window as any).__PT_V2__ = {
  ready: true,
  glErr: renderer.getContext().getError(),
  setPreset: (id: string) => {
    const p = PENTHOUSE_CAMERA_PRESETS.find((x) => x.id === id) ?? PENTHOUSE_CAMERA_PRESETS[0];
    camera.fov = p.fov;
    camera.position.set(...p.position);
    camera.lookAt(...p.target);
    camera.updateProjectionMatrix();
    renderer.render(rig.scene, camera);
    return { id: p.id, glErr: renderer.getContext().getError() };
  },
};
