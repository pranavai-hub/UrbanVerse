import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Exact raymarch step count per half-res pixel. */
export const VOLUMETRIC_LIGHT_STEPS = 24;
/** Henyey-Greenstein anisotropy factor (strong forward glow toward the sun). */
export const VOLUMETRIC_HG_G = 0.7;
/** Altitude interval in metres over which atmospheric density halves. */
export const VOLUMETRIC_HALF_HEIGHT_M = 60.0;
/** Sea-level reference altitude in metres. */
export const VOLUMETRIC_BASE_HEIGHT_M = 0.0;
/** Maximum raymarch distance in metres (covers 210 m wide shadow cascade + skyline silhouettes). */
export const VOLUMETRIC_MAX_MARCH_DIST_M = 260.0;
/** Tileable blue noise texture dimension. */
export const VOLUMETRIC_BLUE_NOISE_SIZE = 32;
/** Default half-resolution scale factor. */
export const VOLUMETRIC_RES_SCALE = 0.5;

/** Very subtle calibrated defaults — noticeable mainly when toggled off (L key). */
export const VOLUMETRIC_DEFAULT_ENABLED = true;
export const VOLUMETRIC_BASE_DENSITY = 0.00125;
export const VOLUMETRIC_SUN_SCATTER_SCALE = 1.25;
export const VOLUMETRIC_AMBIENT_SCATTER = 0.28;
export const VOLUMETRIC_DEFAULT_INTENSITY = 0.42;

/** Keyboard shortcut to toggle volumetric light on/off for quick comparison. */
export const VOLUMETRIC_TOGGLE_KEY_CODE = 'KeyL';
export const VOLUMETRIC_TOGGLE_KEY_LABEL = 'L';

export interface VolumetricLightInput {
  sunDirection: { x: number; y: number; z: number };
  sunColorHex: number;
  skyColorHex?: number;
  sunLight: THREE.DirectionalLight;
  sunLightWide?: THREE.DirectionalLight | null;
  cloudCoverage: number;
  rainIntensity: number;
  nightFactor: number;
  sunsetFactor: number;
  isIndoors: boolean;
  enabled?: boolean;
  intensity?: number;
}

export interface VolumetricLightStats {
  activeOnGpu: boolean;
  enabled: boolean;
  steps: number;
  hgG: number;
  halfHeightM: number;
  baseDensity: number;
  intensity: number;
  effectiveStrength: number;
  resolutionScale: number;
  halfWidth: number;
  halfHeight: number;
  blueNoiseSize: number;
  hasNearShadowMap: boolean;
  hasWideShadowMap: boolean;
  toggleKey: string;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Exact Henyey-Greenstein scattering phase function.
 * cosTheta = dot(rayDir, sunDir), where sunDir points toward the sun.
 */
export function evaluateHenyeyGreensteinPhase(
  cosTheta: number,
  g = VOLUMETRIC_HG_G
): number {
  const gClamped = Math.max(-0.99, Math.min(0.99, g));
  const g2 = gClamped * gClamped;
  const denom = Math.max(1e-5, 1 + g2 - 2 * gClamped * cosTheta);
  return (1 - g2) / (4 * Math.PI * denom * Math.sqrt(denom));
}

/**
 * Exponential height-based air density that halves every `halfHeightM` metres (60 m default).
 */
export function evaluateHeightDensity(
  worldY: number,
  baseY = VOLUMETRIC_BASE_HEIGHT_M,
  halfHeightM = VOLUMETRIC_HALF_HEIGHT_M
): number {
  const h = Math.max(0, worldY - baseY);
  return Math.pow(2, -h / Math.max(1, halfHeightM));
}

/**
 * Computes half-resolution render target dimensions (at least 1x1).
 */
export function computeVolumetricHalfSize(
  fullWidth: number,
  fullHeight: number,
  scale = VOLUMETRIC_RES_SCALE
): { width: number; height: number } {
  return {
    width: Math.max(1, Math.floor(fullWidth * scale)),
    height: Math.max(1, Math.floor(fullHeight * scale)),
  };
}

/**
 * Computes the effective volumetric light strength multiplier [0..1+].
 * Fades out smoothly indoors, at night, below horizon, or under heavy storm overcast.
 */
export function computeVolumetricEffectiveStrength(params: {
  enabled: boolean;
  intensity: number;
  sunElevation: number;
  cloudCoverage: number;
  rainIntensity: number;
  nightFactor: number;
  sunsetFactor: number;
  isIndoors: boolean;
}): number {
  if (!params.enabled || params.isIndoors || params.intensity <= 0.0001) return 0;
  const elevFade = smoothstep(0.01, 0.16, params.sunElevation);
  const nightFade = 1 - smoothstep(0.45, 0.95, clamp01(params.nightFactor));
  if (elevFade <= 0.001 || nightFade <= 0.001) return 0;
  const cloudFade = 1 - smoothstep(0.35, 0.95, clamp01(params.cloudCoverage)) * 0.7;
  const rainFade = 1 - smoothstep(0.1, 0.75, clamp01(params.rainIntensity)) * 0.45;
  const goldenBoost = 1 + clamp01(params.sunsetFactor) * 0.25;
  return params.intensity * elevFade * nightFade * cloudFade * rainFade * goldenBoost;
}

/** Deterministic seeded PRNG for reproducible blue-noise tile generation. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a tileable 32x32 blue-noise field in [0..1] using a toroidal void-and-cluster
 * Gaussian energy ranker so neighboring pixels have maximally separated raymarch jitter.
 */
export function generateTileableBlueNoise(
  size = VOLUMETRIC_BLUE_NOISE_SIZE,
  seed = 1337
): Uint8Array {
  const count = size * size;
  const rng = mulberry32(seed);
  const sigma = 1.5;
  const invTwoSigma2 = 1 / (2 * sigma * sigma);
  const radius = Math.min(4, Math.floor(size / 2));
  const kernelDim = radius * 2 + 1;
  const kernel = new Float32Array(kernelDim * kernelDim);
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      kernel[(dy + radius) * kernelDim + (dx + radius)] = Math.exp(
        -(dx * dx + dy * dy) * invTwoSigma2
      );
    }
  }

  const energy = new Float32Array(count);
  const placed = new Uint8Array(count);
  const rank = new Uint16Array(count);

  const splat = (idx: number, sign: number) => {
    const cx = idx % size;
    const cy = Math.floor(idx / size);
    for (let dy = -radius; dy <= radius; dy++) {
      const y = (cy + dy + size) % size;
      const row = y * size;
      const kRow = (dy + radius) * kernelDim;
      for (let dx = -radius; dx <= radius; dx++) {
        const x = (cx + dx + size) % size;
        energy[row + x] += sign * kernel[kRow + (dx + radius)];
      }
    }
  };

  // Seed ~10% initial points uniformly, then place remaining points in lowest-energy voids
  const seedCount = Math.max(1, Math.floor(count * 0.1));
  const indices = new Uint16Array(count);
  for (let i = 0; i < count; i++) indices[i] = i;
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }

  for (let i = 0; i < seedCount; i++) {
    const idx = indices[i];
    placed[idx] = 1;
    splat(idx, 1);
  }

  // Relax initial seed pattern slightly by swapping tightest cluster with largest void
  for (let iter = 0; iter < seedCount; iter++) {
    let maxE = -Infinity;
    let maxIdx = 0;
    for (let i = 0; i < count; i++) {
      if (placed[i] && energy[i] > maxE) {
        maxE = energy[i];
        maxIdx = i;
      }
    }
    placed[maxIdx] = 0;
    splat(maxIdx, -1);

    let minE = Infinity;
    let minIdx = 0;
    for (let i = 0; i < count; i++) {
      if (!placed[i] && energy[i] < minE) {
        minE = energy[i];
        minIdx = i;
      }
    }
    if (minIdx === maxIdx) {
      placed[maxIdx] = 1;
      splat(maxIdx, 1);
      break;
    }
    placed[minIdx] = 1;
    splat(minIdx, 1);
  }

  // Rank initial seeds (0..seedCount-1) by removing tightest cluster each time
  const workEnergy = new Float32Array(energy);
  const workPlaced = new Uint8Array(placed);
  const removeSplat = (idx: number) => {
    const cx = idx % size;
    const cy = Math.floor(idx / size);
    for (let dy = -radius; dy <= radius; dy++) {
      const y = (cy + dy + size) % size;
      const row = y * size;
      const kRow = (dy + radius) * kernelDim;
      for (let dx = -radius; dx <= radius; dx++) {
        const x = (cx + dx + size) % size;
        workEnergy[row + x] -= kernel[kRow + (dx + radius)];
      }
    }
  };
  for (let r = seedCount - 1; r >= 0; r--) {
    let maxE = -Infinity;
    let maxIdx = 0;
    for (let i = 0; i < count; i++) {
      if (workPlaced[i] && workEnergy[i] > maxE) {
        maxE = workEnergy[i];
        maxIdx = i;
      }
    }
    workPlaced[maxIdx] = 0;
    rank[maxIdx] = r;
    removeSplat(maxIdx);
  }

  // Rank remaining empty pixels (seedCount..count-1) by inserting into lowest-energy voids
  for (let r = seedCount; r < count; r++) {
    let minE = Infinity;
    let minIdx = 0;
    for (let i = 0; i < count; i++) {
      if (!placed[i] && energy[i] < minE) {
        minE = energy[i];
        minIdx = i;
      }
    }
    placed[minIdx] = 1;
    rank[minIdx] = r;
    splat(minIdx, 1);
  }

  const out = new Uint8Array(count * 4);
  const invNorm = 255 / Math.max(1, count - 1);
  for (let i = 0; i < count; i++) {
    const v = Math.max(0, Math.min(255, Math.round(rank[i] * invNorm)));
    const o = i * 4;
    out[o] = v;
    out[o + 1] = v;
    out[o + 2] = v;
    out[o + 3] = 255;
  }
  return out;
}

export function createBlueNoiseTexture(size = VOLUMETRIC_BLUE_NOISE_SIZE): THREE.DataTexture {
  const data = generateTileableBlueNoise(size);
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = 'VolumetricLight.blueNoise';
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const FULLSCREEN_VERTEX_GLSL3 = /* glsl */ `
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3 = /* glsl */ `
precision highp float;
precision highp sampler2DShadow;

in vec2 vUv;
layout(location = 0) out vec4 fragColor;

uniform sampler2D tDepth;
uniform sampler2D tBlueNoise;
uniform sampler2DShadow tSunShadowNear;
uniform sampler2DShadow tSunShadowWide;

uniform float uHasNearShadow;
uniform float uHasWideShadow;
uniform mat4 uSunShadowNearMatrix;
uniform mat4 uSunShadowWideMatrix;
uniform float uNearShadowBias;
uniform float uWideShadowBias;

uniform mat4 uInvViewProj;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;

uniform float uNoiseSize;
uniform float uMaxMarchDist;
uniform float uBaseHeightM;
uniform float uHalfHeightM;
uniform float uBaseDensity;
uniform float uHgG;
uniform float uSunScatterScale;
uniform float uAmbientScatter;

float henyeyGreenstein(float cosTheta, float g) {
  float g2 = g * g;
  float denom = max(1e-4, 1.0 + g2 - 2.0 * g * cosTheta);
  return (1.0 - g2) / (4.0 * 3.14159265 * denom * sqrt(denom));
}

float heightDensity(float worldY, float baseY, float halfHeightM) {
  float h = max(0.0, worldY - baseY);
  return exp2(-h / max(1.0, halfHeightM));
}

float sampleCascadeVisibility(vec3 worldPos) {
  float nearValid = 0.0;
  float nearVis = 1.0;
  float edgeBlend = 1.0;

  if (uHasNearShadow > 0.5) {
    vec4 scN = uSunShadowNearMatrix * vec4(worldPos, 1.0);
    vec3 pN = scN.xyz / max(1e-5, scN.w);
    if (pN.x >= 0.0 && pN.x <= 1.0 && pN.y >= 0.0 && pN.y <= 1.0 && pN.z >= 0.0 && pN.z <= 1.0) {
      nearValid = 1.0;
      nearVis = texture(tSunShadowNear, vec3(pN.xy, pN.z + uNearShadowBias));
      float edge = max(abs(pN.x * 2.0 - 1.0), abs(pN.y * 2.0 - 1.0));
      edgeBlend = smoothstep(0.80, 0.96, edge);
    }
  }

  float wideValid = 0.0;
  float wideVis = 0.65;
  if (uHasWideShadow > 0.5) {
    vec4 scW = uSunShadowWideMatrix * vec4(worldPos, 1.0);
    vec3 pW = scW.xyz / max(1e-5, scW.w);
    if (pW.x >= 0.0 && pW.x <= 1.0 && pW.y >= 0.0 && pW.y <= 1.0 && pW.z >= 0.0 && pW.z <= 1.0) {
      wideValid = 1.0;
      wideVis = texture(tSunShadowWide, vec3(pW.xy, pW.z + uWideShadowBias));
    }
  }

  if (nearValid > 0.5) {
    return wideValid > 0.5 ? mix(nearVis, wideVis, edgeBlend) : nearVis;
  }
  if (wideValid > 0.5) {
    return wideVis;
  }
  return 0.65;
}

void main() {
  float rawDepth = texture(tDepth, vUv).r;
  vec3 rayDir;
  float marchDist;

  if (rawDepth >= 0.99985) {
    vec4 ndcFar = vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
    vec4 worldFarH = uInvViewProj * ndcFar;
    vec3 farPos = worldFarH.xyz / max(1e-6, worldFarH.w);
    rayDir = normalize(farPos - uCameraPos);
    marchDist = uMaxMarchDist;
  } else {
    vec4 ndc = vec4(vUv * 2.0 - 1.0, rawDepth * 2.0 - 1.0, 1.0);
    vec4 worldH = uInvViewProj * ndc;
    vec3 hitPos = worldH.xyz / max(1e-6, worldH.w);
    vec3 delta = hitPos - uCameraPos;
    float hitDist = length(delta);
    rayDir = delta / max(1e-5, hitDist);
    marchDist = min(hitDist, uMaxMarchDist);
  }

  if (marchDist <= 0.1) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // Tileable blue-noise jitter hides banding across the 24 raymarch steps without flickering
  float jitter = texture(tBlueNoise, gl_FragCoord.xy / max(1.0, uNoiseSize)).r;
  float stepLen = marchDist / float(VOLUMETRIC_STEPS);

  float cosTheta = dot(rayDir, normalize(uSunDir));
  float phase = henyeyGreenstein(cosTheta, uHgG);

  vec3 inScatter = vec3(0.0);
  float transmittance = 1.0;

  for (int i = 0; i < VOLUMETRIC_STEPS; i++) {
    float t = (float(i) + jitter) * stepLen;
    vec3 samplePos = uCameraPos + rayDir * t;

    float lit = sampleCascadeVisibility(samplePos);
    float rho = heightDensity(samplePos.y, uBaseHeightM, uHalfHeightM) * uBaseDensity;
    float stepExt = rho * stepLen;
    float stepTrans = exp(-stepExt);
    float weight = transmittance * (1.0 - stepTrans);

    vec3 sunLight = uSunColor * (lit * phase * uSunScatterScale);
    // Subtle sky air-light so distant buildings grow slightly paler than near ones at any sun angle
    vec3 skyAir = uSkyColor * (uAmbientScatter * (0.45 + 0.55 * lit));
    inScatter += (sunLight + skyAir) * weight;

    transmittance *= stepTrans;
  }

  fragColor = vec4(min(inScatter, vec3(0.65)), clamp(transmittance, 0.0, 1.0));
}
`;

export const VOLUMETRIC_BILATERAL_BLUR_FRAGMENT_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
layout(location = 0) out vec4 fragColor;

uniform sampler2D tInput;
uniform sampler2D tDepth;
uniform vec2 uDirection;
uniform vec2 uTexelSize;
uniform float uCameraNear;
uniform float uCameraFar;

float linearizeDepth(float rawDepth, float nearP, float farP) {
  float denom = (farP - nearP) * rawDepth - farP;
  return -(nearP * farP) / min(-1e-5, denom);
}

void main() {
  float centerRaw = texture(tDepth, vUv).r;
  float centerDepth = linearizeDepth(centerRaw, uCameraNear, uCameraFar);
  vec4 centerVal = texture(tInput, vUv);

  float weights[5];
  weights[0] = 0.227027;
  weights[1] = 0.1945946;
  weights[2] = 0.1216216;
  weights[3] = 0.054054;
  weights[4] = 0.016216;

  float sigmaDepth = max(0.45, centerDepth * 0.04);
  vec4 sum = centerVal * weights[0];
  float wSum = weights[0];

  vec2 stepUv = uDirection * uTexelSize;

  for (int i = 1; i <= 4; i++) {
    float fi = float(i);
    float sw = weights[i];

    vec2 uvPos = clamp(vUv + stepUv * fi, vec2(0.001), vec2(0.999));
    float dPos = linearizeDepth(texture(tDepth, uvPos).r, uCameraNear, uCameraFar);
    float dwPos = exp(-abs(dPos - centerDepth) / sigmaDepth);
    float wPos = sw * dwPos;
    sum += texture(tInput, uvPos) * wPos;
    wSum += wPos;

    vec2 uvNeg = clamp(vUv - stepUv * fi, vec2(0.001), vec2(0.999));
    float dNeg = linearizeDepth(texture(tDepth, uvNeg).r, uCameraNear, uCameraFar);
    float dwNeg = exp(-abs(dNeg - centerDepth) / sigmaDepth);
    float wNeg = sw * dwNeg;
    sum += texture(tInput, uvNeg) * wNeg;
    wSum += wNeg;
  }

  fragColor = sum / max(1e-5, wSum);
}
`;

export const VOLUMETRIC_COMPOSITE_FRAGMENT_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
layout(location = 0) out vec4 fragColor;

uniform sampler2D tDiffuse;
uniform sampler2D tVolumetric;
uniform sampler2D tDepth;
uniform vec2 uHalfTexelSize;
uniform float uCameraNear;
uniform float uCameraFar;
uniform float uStrength;

float linearizeDepth(float rawDepth, float nearP, float farP) {
  float denom = (farP - nearP) * rawDepth - farP;
  return -(nearP * farP) / min(-1e-5, denom);
}

// Joint-bilateral depth-aware upsample from half resolution to full resolution
vec4 upsampleVolumetric(vec2 uv, float centerDepth) {
  vec2 baseCoord = uv / uHalfTexelSize - 0.5;
  vec2 baseIdx = floor(baseCoord);
  vec2 f = clamp(baseCoord - baseIdx, 0.0, 1.0);

  vec2 uv00 = clamp((baseIdx + vec2(0.5, 0.5)) * uHalfTexelSize, vec2(0.001), vec2(0.999));
  vec2 uv10 = clamp((baseIdx + vec2(1.5, 0.5)) * uHalfTexelSize, vec2(0.001), vec2(0.999));
  vec2 uv01 = clamp((baseIdx + vec2(0.5, 1.5)) * uHalfTexelSize, vec2(0.001), vec2(0.999));
  vec2 uv11 = clamp((baseIdx + vec2(1.5, 1.5)) * uHalfTexelSize, vec2(0.001), vec2(0.999));

  float sigma = max(0.45, centerDepth * 0.04);
  float d00 = linearizeDepth(texture(tDepth, uv00).r, uCameraNear, uCameraFar);
  float d10 = linearizeDepth(texture(tDepth, uv10).r, uCameraNear, uCameraFar);
  float d01 = linearizeDepth(texture(tDepth, uv01).r, uCameraNear, uCameraFar);
  float d11 = linearizeDepth(texture(tDepth, uv11).r, uCameraNear, uCameraFar);

  float w00 = (1.0 - f.x) * (1.0 - f.y) * exp(-abs(d00 - centerDepth) / sigma);
  float w10 = f.x * (1.0 - f.y) * exp(-abs(d10 - centerDepth) / sigma);
  float w01 = (1.0 - f.x) * f.y * exp(-abs(d01 - centerDepth) / sigma);
  float w11 = f.x * f.y * exp(-abs(d11 - centerDepth) / sigma);

  float wSum = w00 + w10 + w01 + w11;
  if (wSum < 1e-4) {
    return texture(tVolumetric, uv);
  }

  return (
    texture(tVolumetric, uv00) * w00 +
    texture(tVolumetric, uv10) * w10 +
    texture(tVolumetric, uv01) * w01 +
    texture(tVolumetric, uv11) * w11
  ) / wSum;
}

void main() {
  vec4 base = texture(tDiffuse, vUv);
  if (uStrength <= 0.0005) {
    fragColor = base;
    return;
  }

  float rawDepth = texture(tDepth, vUv).r;
  float centerDepth = linearizeDepth(rawDepth, uCameraNear, uCameraFar);
  vec4 vol = upsampleVolumetric(vUv, centerDepth);

  // Subtle aerial-perspective attenuation so far buildings read gently paler than near ones
  float trans = mix(1.0, clamp(vol.a, 0.0, 1.0), clamp(uStrength * 0.55, 0.0, 0.65));
  vec3 outRgb = max(vec3(0.0), base.rgb * trans + vol.rgb * uStrength);
  fragColor = vec4(outRgb, base.a);
}
`;

export class HalfResVolumetricLightPass extends Pass {
  private readonly rawTarget: THREE.WebGLRenderTarget;
  private readonly blurTempTarget: THREE.WebGLRenderTarget;
  private readonly blurFinalTarget: THREE.WebGLRenderTarget;
  private readonly blueNoiseTex: THREE.DataTexture;

  private readonly raymarchMaterial: THREE.ShaderMaterial;
  private readonly blurMaterial: THREE.ShaderMaterial;
  private readonly compositeMaterial: THREE.ShaderMaterial;
  private readonly fsQuad: FullScreenQuad;

  private halfWidth: number;
  private halfHeight: number;
  private readonly invViewProj = new THREE.Matrix4();
  private readonly curViewProj = new THREE.Matrix4();
  private readonly sunDirNorm = new THREE.Vector3(0.5, 0.3, 0.5).normalize();
  private readonly sunColor = new THREE.Color(0xffdcae);
  private readonly skyColor = new THREE.Color(0xb8d4f0);

  private userEnabled = VOLUMETRIC_DEFAULT_ENABLED;
  private userIntensity = VOLUMETRIC_DEFAULT_INTENSITY;
  private effectiveStrength = 0;
  private hasNearShadow = false;
  private hasWideShadow = false;
  private depthTexture: THREE.DepthTexture | null = null;
  private camera: THREE.PerspectiveCamera;

  constructor(
    fullWidth: number,
    fullHeight: number,
    camera: THREE.PerspectiveCamera,
    renderTargetType: THREE.TextureDataType = THREE.HalfFloatType
  ) {
    super();
    this.camera = camera;
    this.needsSwap = true;

    const half = computeVolumetricHalfSize(fullWidth, fullHeight, VOLUMETRIC_RES_SCALE);
    this.halfWidth = half.width;
    this.halfHeight = half.height;

    const rtOpts: THREE.RenderTargetOptions = {
      type: renderTargetType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };
    this.rawTarget = new THREE.WebGLRenderTarget(this.halfWidth, this.halfHeight, rtOpts);
    this.rawTarget.texture.name = 'VolumetricLight.rawHalf';
    this.blurTempTarget = new THREE.WebGLRenderTarget(this.halfWidth, this.halfHeight, rtOpts);
    this.blurTempTarget.texture.name = 'VolumetricLight.blurTempHalf';
    this.blurFinalTarget = new THREE.WebGLRenderTarget(this.halfWidth, this.halfHeight, rtOpts);
    this.blurFinalTarget.texture.name = 'VolumetricLight.blurFinalHalf';

    this.blueNoiseTex = createBlueNoiseTexture(VOLUMETRIC_BLUE_NOISE_SIZE);

    this.raymarchMaterial = new THREE.ShaderMaterial({
      name: 'VolumetricLightRaymarch',
      glslVersion: THREE.GLSL3,
      depthTest: false,
      depthWrite: false,
      defines: {
        VOLUMETRIC_STEPS: VOLUMETRIC_LIGHT_STEPS,
      },
      uniforms: {
        tDepth: { value: null },
        tBlueNoise: { value: this.blueNoiseTex },
        tSunShadowNear: { value: null },
        tSunShadowWide: { value: null },
        uHasNearShadow: { value: 0 },
        uHasWideShadow: { value: 0 },
        uSunShadowNearMatrix: { value: new THREE.Matrix4() },
        uSunShadowWideMatrix: { value: new THREE.Matrix4() },
        uNearShadowBias: { value: -0.0005 },
        uWideShadowBias: { value: -0.0008 },
        uInvViewProj: { value: new THREE.Matrix4() },
        uCameraPos: { value: new THREE.Vector3() },
        uSunDir: { value: this.sunDirNorm.clone() },
        uSunColor: { value: this.sunColor.clone() },
        uSkyColor: { value: this.skyColor.clone() },
        uNoiseSize: { value: VOLUMETRIC_BLUE_NOISE_SIZE },
        uMaxMarchDist: { value: VOLUMETRIC_MAX_MARCH_DIST_M },
        uBaseHeightM: { value: VOLUMETRIC_BASE_HEIGHT_M },
        uHalfHeightM: { value: VOLUMETRIC_HALF_HEIGHT_M },
        uBaseDensity: { value: VOLUMETRIC_BASE_DENSITY },
        uHgG: { value: VOLUMETRIC_HG_G },
        uSunScatterScale: { value: VOLUMETRIC_SUN_SCATTER_SCALE },
        uAmbientScatter: { value: VOLUMETRIC_AMBIENT_SCATTER },
      },
      vertexShader: FULLSCREEN_VERTEX_GLSL3,
      fragmentShader: VOLUMETRIC_RAYMARCH_FRAGMENT_GLSL3,
    });

    this.blurMaterial = new THREE.ShaderMaterial({
      name: 'VolumetricLightBilateralBlur',
      glslVersion: THREE.GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: null },
        tDepth: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
        uTexelSize: { value: new THREE.Vector2(1 / this.halfWidth, 1 / this.halfHeight) },
        uCameraNear: { value: camera.near },
        uCameraFar: { value: camera.far },
      },
      vertexShader: FULLSCREEN_VERTEX_GLSL3,
      fragmentShader: VOLUMETRIC_BILATERAL_BLUR_FRAGMENT_GLSL3,
    });

    this.compositeMaterial = new THREE.ShaderMaterial({
      name: 'VolumetricLightComposite',
      glslVersion: THREE.GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        tVolumetric: { value: this.blurFinalTarget.texture },
        tDepth: { value: null },
        uHalfTexelSize: { value: new THREE.Vector2(1 / this.halfWidth, 1 / this.halfHeight) },
        uCameraNear: { value: camera.near },
        uCameraFar: { value: camera.far },
        uStrength: { value: 0 },
      },
      vertexShader: FULLSCREEN_VERTEX_GLSL3,
      fragmentShader: VOLUMETRIC_COMPOSITE_FRAGMENT_GLSL3,
    });

    this.fsQuad = new FullScreenQuad(this.compositeMaterial);
  }

  public setDepthTexture(depthTex: THREE.DepthTexture | null): void {
    this.depthTexture = depthTex;
    this.raymarchMaterial.uniforms.tDepth.value = depthTex;
    this.blurMaterial.uniforms.tDepth.value = depthTex;
    this.compositeMaterial.uniforms.tDepth.value = depthTex;
  }

  public setUserEnabled(enabled: boolean): void {
    this.userEnabled = enabled;
  }

  public isUserEnabled(): boolean {
    return this.userEnabled;
  }

  public setIntensity(intensity: number): void {
    if (!Number.isFinite(intensity)) return;
    this.userIntensity = Math.max(0, Math.min(4.0, intensity));
  }

  public getIntensity(): number {
    return this.userIntensity;
  }

  public update(input: VolumetricLightInput): void {
    if (typeof input.enabled === 'boolean') this.userEnabled = input.enabled;
    if (typeof input.intensity === 'number') this.setIntensity(input.intensity);

    this.sunDirNorm.set(input.sunDirection.x, input.sunDirection.y, input.sunDirection.z);
    if (this.sunDirNorm.lengthSq() > 1e-6) {
      this.sunDirNorm.normalize();
    } else {
      this.sunDirNorm.set(0.5, 0.3, 0.5).normalize();
    }

    this.effectiveStrength = computeVolumetricEffectiveStrength({
      enabled: this.userEnabled,
      intensity: this.userIntensity,
      sunElevation: this.sunDirNorm.y,
      cloudCoverage: input.cloudCoverage,
      rainIntensity: input.rainIntensity,
      nightFactor: input.nightFactor,
      sunsetFactor: input.sunsetFactor,
      isIndoors: input.isIndoors,
    });

    this.sunColor.setHex(input.sunColorHex);
    this.skyColor.setHex(input.skyColorHex ?? 0xb8d4f0);

    this.camera.updateMatrixWorld();
    this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
    this.curViewProj.multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse
    );
    this.invViewProj.copy(this.curViewProj).invert();

    const rUniforms = this.raymarchMaterial.uniforms;
    rUniforms.uInvViewProj.value.copy(this.invViewProj);
    rUniforms.uCameraPos.value.copy(this.camera.position);
    rUniforms.uSunDir.value.copy(this.sunDirNorm);
    rUniforms.uSunColor.value.copy(this.sunColor);
    rUniforms.uSkyColor.value.copy(this.skyColor);

    const nearDepth = input.sunLight.shadow.map?.depthTexture ?? null;
    this.hasNearShadow = Boolean(input.sunLight.castShadow && nearDepth);
    rUniforms.uHasNearShadow.value = this.hasNearShadow ? 1 : 0;

    const wideLight = input.sunLightWide ?? null;
    const wideDepth = wideLight?.shadow.map?.depthTexture ?? null;
    this.hasWideShadow = Boolean(wideLight?.visible && wideLight.castShadow && wideDepth);
    rUniforms.uHasWideShadow.value = this.hasWideShadow ? 1 : 0;

    const fallbackShadowTex = (this.hasNearShadow ? nearDepth : this.hasWideShadow ? wideDepth : null);
    if (this.hasNearShadow && nearDepth) {
      rUniforms.tSunShadowNear.value = nearDepth;
      rUniforms.uSunShadowNearMatrix.value.copy(input.sunLight.shadow.matrix);
    } else if (fallbackShadowTex) {
      rUniforms.tSunShadowNear.value = fallbackShadowTex;
    }

    if (this.hasWideShadow && wideLight && wideDepth) {
      rUniforms.tSunShadowWide.value = wideDepth;
      rUniforms.uSunShadowWideMatrix.value.copy(wideLight.shadow.matrix);
    } else if (fallbackShadowTex) {
      rUniforms.tSunShadowWide.value = fallbackShadowTex;
    }

    this.blurMaterial.uniforms.uCameraNear.value = this.camera.near;
    this.blurMaterial.uniforms.uCameraFar.value = this.camera.far;
    this.compositeMaterial.uniforms.uCameraNear.value = this.camera.near;
    this.compositeMaterial.uniforms.uCameraFar.value = this.camera.far;
    this.compositeMaterial.uniforms.uStrength.value = this.effectiveStrength;
  }

  public getStats(activeOnGpu = true): VolumetricLightStats {
    return {
      activeOnGpu: activeOnGpu && this.enabled && this.effectiveStrength > 0.0005,
      enabled: this.userEnabled,
      steps: VOLUMETRIC_LIGHT_STEPS,
      hgG: VOLUMETRIC_HG_G,
      halfHeightM: VOLUMETRIC_HALF_HEIGHT_M,
      baseDensity: VOLUMETRIC_BASE_DENSITY,
      intensity: Number(this.userIntensity.toFixed(3)),
      effectiveStrength: Number(this.effectiveStrength.toFixed(3)),
      resolutionScale: VOLUMETRIC_RES_SCALE,
      halfWidth: this.halfWidth,
      halfHeight: this.halfHeight,
      blueNoiseSize: VOLUMETRIC_BLUE_NOISE_SIZE,
      hasNearShadowMap: this.hasNearShadow,
      hasWideShadowMap: this.hasWideShadow,
      toggleKey: VOLUMETRIC_TOGGLE_KEY_LABEL,
    };
  }

  public override setSize(width: number, height: number): void {
    const half = computeVolumetricHalfSize(width, height, VOLUMETRIC_RES_SCALE);
    if (half.width === this.halfWidth && half.height === this.halfHeight) return;
    this.halfWidth = half.width;
    this.halfHeight = half.height;
    this.rawTarget.setSize(this.halfWidth, this.halfHeight);
    this.blurTempTarget.setSize(this.halfWidth, this.halfHeight);
    this.blurFinalTarget.setSize(this.halfWidth, this.halfHeight);
    this.blurMaterial.uniforms.uTexelSize.value.set(1 / this.halfWidth, 1 / this.halfHeight);
    this.compositeMaterial.uniforms.uHalfTexelSize.value.set(
      1 / this.halfWidth,
      1 / this.halfHeight
    );
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ): void {
    const canMarch =
      this.effectiveStrength > 0.0005 &&
      this.depthTexture !== null &&
      (this.hasNearShadow || this.hasWideShadow);

    const prevTarget = renderer.getRenderTarget();

    if (canMarch) {
      // 1. Half-resolution 24-step shadow-mapped volumetric raymarch with blue-noise jitter
      this.fsQuad.material = this.raymarchMaterial;
      renderer.setRenderTarget(this.rawTarget);
      this.fsQuad.render(renderer);

      // 2. Half-resolution depth-aware separable bilateral blur (horizontal)
      this.blurMaterial.uniforms.tInput.value = this.rawTarget.texture;
      this.blurMaterial.uniforms.uDirection.value.set(1, 0);
      this.fsQuad.material = this.blurMaterial;
      renderer.setRenderTarget(this.blurTempTarget);
      this.fsQuad.render(renderer);

      // 3. Half-resolution depth-aware separable bilateral blur (vertical)
      this.blurMaterial.uniforms.tInput.value = this.blurTempTarget.texture;
      this.blurMaterial.uniforms.uDirection.value.set(0, 1);
      renderer.setRenderTarget(this.blurFinalTarget);
      this.fsQuad.render(renderer);
    }

    // 4. Full-resolution joint-bilateral depth-aware composite onto scene buffer
    this.compositeMaterial.uniforms.tDiffuse.value = readBuffer.texture;
    this.compositeMaterial.uniforms.uStrength.value = canMarch ? this.effectiveStrength : 0;
    this.fsQuad.material = this.compositeMaterial;

    if (this.renderToScreen) {
      renderer.setRenderTarget(null);
    } else {
      renderer.setRenderTarget(writeBuffer);
    }
    this.fsQuad.render(renderer);

    renderer.setRenderTarget(prevTarget);
  }

  public override dispose(): void {
    this.rawTarget.dispose();
    this.blurTempTarget.dispose();
    this.blurFinalTarget.dispose();
    this.blueNoiseTex.dispose();
    this.raymarchMaterial.dispose();
    this.blurMaterial.dispose();
    this.compositeMaterial.dispose();
    this.fsQuad.dispose();
  }
}
