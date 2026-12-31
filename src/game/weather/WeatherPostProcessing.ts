import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BlendedWeatherFrame, WeatherAtmosphereParams } from './WeatherManager';

/**
 * Custom Environmental Color Grading, Atmospheric Mist & Vignette ShaderPass.
 * Modulated continuously by WeatherManager between Clear, Overcast, Rain, and Storm states.
 */
const WeatherGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.04 },
    uVignette: { value: 0.14 },
    uTint: { value: new THREE.Vector3(1.03, 1.01, 0.97) },
    uRainMist: { value: 0.0 },
    uLightning: { value: 0.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    uniform vec3 uTint;
    uniform float uRainMist;
    uniform float uLightning;
    uniform float uTime;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;
      vec4 texel = texture2D(tDiffuse, uv);
      vec3 col = texel.rgb;

      // Weather atmospheric color grade (warm sunlit clear -> slate overcast -> deep cool rain)
      col *= uTint;

      // Saturation adjustment
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Contrast pivot around mid-grey
      col = (col - 0.5) * uContrast + 0.5;

      // Subtle drifting atmospheric rain mist veil near top/horizon when rainy or overcast
      if (uRainMist > 0.001) {
        float mistWave = 0.5 + 0.5 * sin(uv.x * 7.0 + uTime * 0.45) * cos(uv.y * 5.0 - uTime * 0.3);
        float verticalBand = smoothstep(0.15, 0.95, uv.y);
        vec3 mistColor = vec3(0.56, 0.66, 0.78);
        col = mix(col, mistColor, uRainMist * 0.18 * verticalBand * (0.65 + 0.35 * mistWave));
      }

      // Brief storm lightning atmospheric flash
      if (uLightning > 0.001) {
        col += vec3(0.32, 0.38, 0.48) * uLightning;
      }

      // Smooth peripheral vignette scaled by weather mood
      vec2 centered = uv - 0.5;
      float dist = length(centered);
      float vig = smoothstep(0.42, 0.92, dist);
      col *= 1.0 - vig * uVignette;

      gl_FragColor = vec4(max(col, 0.0), texel.a);
    }
  `,
};

export interface WeatherPostProcessingController {
  applyWeather: (blended: BlendedWeatherFrame, elapsed: number) => void;
  render: (enablePostProcessing: boolean) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createWeatherPostProcessingPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isSoftwareGl: boolean
): WeatherPostProcessingController {
  // Per Three.js software-WebGL guidelines, skip multi-pass EffectComposer on software renderers
  if (isSoftwareGl) {
    return {
      applyWeather: () => {},
      render: () => {
        renderer.render(scene, camera);
      },
      resize: () => {},
      dispose: () => {},
    };
  }

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
    0.12,
    0.28,
    0.94
  );
  composer.addPass(bloomPass);

  const weatherGradePass = new ShaderPass(WeatherGradeShader);
  composer.addPass(weatherGradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    applyWeather: (blended: BlendedWeatherFrame, elapsed: number) => {
      bloomPass.strength = blended.bloomStrength;
      bloomPass.radius = blended.bloomRadius;
      bloomPass.threshold = blended.bloomThreshold;

      weatherGradePass.uniforms.uSaturation.value = blended.saturation;
      weatherGradePass.uniforms.uContrast.value = blended.contrast;
      weatherGradePass.uniforms.uVignette.value = blended.vignetteStrength;
      weatherGradePass.uniforms.uTint.value.set(
        blended.colorTint[0],
        blended.colorTint[1],
        blended.colorTint[2]
      );
      weatherGradePass.uniforms.uRainMist.value = blended.rainMistIntensity;
      weatherGradePass.uniforms.uLightning.value = blended.lightningFlash;
      weatherGradePass.uniforms.uTime.value = elapsed;
    },
    render: (enablePostProcessing: boolean) => {
      if (enablePostProcessing) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    },
    resize: (w: number, h: number) => {
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    },
    dispose: () => {
      bloomPass.dispose();
      composer.dispose();
    },
  };
}

export interface WeatherCloudCanopy {
  mesh: THREE.Mesh;
  update: (
    blended: BlendedWeatherFrame,
    params: WeatherAtmosphereParams,
    dt: number,
    centerX: number,
    centerZ: number,
    cameraY?: number
  ) => void;
  dispose: () => void;
}

const _targetCloudColor = new THREE.Color();

/**
 * Procedural soft layered cloud canopy overhead that visibly thickens and darkens
 * across Clear -> Overcast -> Rain states (works identically on GPU and Software WebGL).
 */
export function createWeatherCloudCanopy(scene: THREE.Scene): WeatherCloudCanopy {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    // Layer deterministic soft cumulus puffs so texture tiles smoothly
    const puffSeeds = [
      [42, 48, 46, 0.34],
      [112, 64, 58, 0.38],
      [192, 52, 50, 0.32],
      [68, 134, 62, 0.4],
      [158, 146, 56, 0.36],
      [222, 178, 48, 0.3],
      [34, 210, 52, 0.32],
      [126, 214, 60, 0.38],
      [206, 224, 44, 0.28],
    ];
    for (const [cx, cy, r, a] of puffSeeds) {
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const grad = ctx.createRadialGradient(cx + ox, cy + oy, r * 0.1, cx + ox, cy + oy, r);
          grad.addColorStop(0, `rgba(255, 255, 255, ${a})`);
          grad.addColorStop(0.55, `rgba(241, 245, 249, ${a * 0.55})`);
          grad.addColorStop(1, 'rgba(241, 245, 249, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const cloudTex = new THREE.CanvasTexture(canvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  cloudTex.wrapS = THREE.RepeatWrapping;
  cloudTex.wrapT = THREE.RepeatWrapping;
  cloudTex.repeat.set(4, 4);

  const geo = new THREE.PlaneGeometry(460, 460);
  const mat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    fog: true,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, 68, 0);
  mesh.renderOrder = -1;
  scene.add(mesh);

  // Phase 76 — Mid-altitude layered stratus + High-altitude wispy cirrus strata
  const midTex = cloudTex.clone();
  midTex.needsUpdate = true;
  midTex.repeat.set(3, 3);
  const midMat = new THREE.MeshBasicMaterial({
    map: midTex,
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    fog: true,
    side: THREE.DoubleSide,
  });
  const midGeo = new THREE.PlaneGeometry(760, 760);
  const midMesh = new THREE.Mesh(midGeo, midMat);
  midMesh.rotation.x = Math.PI / 2;
  midMesh.position.set(0, 114, 0);
  midMesh.renderOrder = -1;
  scene.add(midMesh);

  const highTex = cloudTex.clone();
  highTex.needsUpdate = true;
  highTex.repeat.set(5.5, 2.2);
  const highMat = new THREE.MeshBasicMaterial({
    map: highTex,
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    fog: true,
    side: THREE.DoubleSide,
  });
  const highGeo = new THREE.PlaneGeometry(1100, 1100);
  const highMesh = new THREE.Mesh(highGeo, highMat);
  highMesh.rotation.x = Math.PI / 2;
  highMesh.position.set(0, 178, 0);
  highMesh.renderOrder = -1;
  scene.add(highMesh);

  return {
    mesh,
    update: (blended, params, dt, centerX, centerZ, cameraY = 0) => {
      const speedScale = 0.4 + params.windStrength;
      cloudTex.offset.x = (cloudTex.offset.x + dt * 0.012 * speedScale) % 1;
      cloudTex.offset.y = (cloudTex.offset.y + dt * 0.005 * speedScale) % 1;
      midTex.offset.x = (midTex.offset.x + dt * 0.0072 * speedScale) % 1;
      midTex.offset.y = (midTex.offset.y - dt * 0.0028 * speedScale) % 1;
      highTex.offset.x = (highTex.offset.x + dt * 0.0038 * speedScale) % 1;
      highTex.offset.y = (highTex.offset.y + dt * 0.0014 * speedScale) % 1;

      mat.opacity = blended.cloudOpacity;
      midMat.opacity = Math.max(0.03, blended.cloudOpacity * 0.62);
      highMat.opacity = Math.max(0.04, Math.min(0.28, 0.08 + blended.cloudOpacity * 0.35));

      _targetCloudColor.setHex(params.cloudColorHex);
      const blendT = Math.min(1, dt * 3);
      mat.color.lerp(_targetCloudColor, blendT);
      midMat.color.lerp(_targetCloudColor, blendT * 0.85);
      highMat.color.lerp(_targetCloudColor, blendT * 0.6);

      mesh.position.set(centerX, Math.max(68, cameraY + 62), centerZ);
      midMesh.position.set(centerX, Math.max(114, cameraY + 108), centerZ);
      highMesh.position.set(centerX, Math.max(178, cameraY + 168), centerZ);
    },
    dispose: () => {
      scene.remove(mesh);
      scene.remove(midMesh);
      scene.remove(highMesh);
      geo.dispose();
      mat.dispose();
      cloudTex.dispose();
      midGeo.dispose();
      midMat.dispose();
      midTex.dispose();
      highGeo.dispose();
      highMat.dispose();
      highTex.dispose();
    },
  };
}
