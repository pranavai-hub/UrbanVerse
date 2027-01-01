import * as THREE from 'three';

export const SUN_RAYMARCH_DEFAULT_SAMPLES = 28;
export const SUN_RAYMARCH_DAY_COLOR_HEX = 0xffdcae;
export const SUN_RAYMARCH_SUNSET_COLOR_HEX = 0xff8a4a;

export interface SunScreenProjection {
  u: number;
  v: number;
  facingDot: number;
  inFront: boolean;
  visibility: number;
}

export interface SunRaymarchStrengthInput {
  sunElevation: number;
  cloudCoverage: number;
  rainIntensity: number;
  nightFactor: number;
  sunsetFactor: number;
  isIndoors: boolean;
  visibility: number;
}

export interface SunRaymarchStats {
  activeOnGpu: boolean;
  strength: number;
  sunScreenU: number;
  sunScreenV: number;
  inFront: boolean;
  visibility: number;
  sunColorHex: string;
  samples: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const _sunWorldPos = new THREE.Vector3();
const _sunProjected = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _sunDirNorm = new THREE.Vector3();
const _dayColor = new THREE.Color(SUN_RAYMARCH_DAY_COLOR_HEX);
const _sunsetColor = new THREE.Color(SUN_RAYMARCH_SUNSET_COLOR_HEX);
const _inputSunColor = new THREE.Color();
const _outSunColor = new THREE.Color();

/**
 * Projects a world-space sun direction vector to normalized screen UVs [0..1]
 * without mutating camera matrices. Smoothly fades visibility when the sun
 * turns behind the camera or moves far outside the viewport.
 */
export function projectSunToScreenUv(
  sunWorldDir: { x: number; y: number; z: number },
  camera: THREE.PerspectiveCamera
): SunScreenProjection {
  _sunDirNorm.set(sunWorldDir.x, sunWorldDir.y, sunWorldDir.z);
  const len = _sunDirNorm.length();
  if (len < 1e-6) {
    return { u: 0.5, v: 0.5, facingDot: -1, inFront: false, visibility: 0 };
  }
  _sunDirNorm.divideScalar(len);

  camera.getWorldDirection(_camForward);
  const facingDot = _camForward.dot(_sunDirNorm);
  const inFront = facingDot > 0.0;

  if (facingDot <= -0.08) {
    return { u: 0.5, v: 0.5, facingDot, inFront: false, visibility: 0 };
  }

  const probeDist = Math.max(60, Math.min(camera.far * 0.8, 450));
  _sunWorldPos.copy(camera.position).addScaledVector(_sunDirNorm, probeDist);
  _sunProjected.copy(_sunWorldPos).project(camera);

  const u = _sunProjected.x * 0.5 + 0.5;
  const v = _sunProjected.y * 0.5 + 0.5;

  // Fade cleanly when the sun approaches the camera plane (behind-camera transition)
  const frontFade = smoothstep(-0.06, 0.24, facingDot);

  // Allow off-screen shafts while gently fading only when sun is far beyond viewport edges
  const distOutX = Math.max(0, -u, u - 1);
  const distOutY = Math.max(0, -v, v - 1);
  const offscreenDist = Math.hypot(distOutX, distOutY);
  const edgeFade = 1.0 - smoothstep(0.55, 1.95, offscreenDist);

  return {
    u,
    v,
    facingDot,
    inFront,
    visibility: clamp01(frontFade * edgeFade),
  };
}

/**
 * Computes scalar sun raymarch intensity [0..1].
 * Strongest on clear daylight and golden sunset; fades smoothly to 0 indoors,
 * at night, below the horizon, under heavy clouds/rain, or when behind camera.
 */
export function computeSunRaymarchStrength(input: SunRaymarchStrengthInput): number {
  if (input.isIndoors) return 0;

  const vis = clamp01(input.visibility);
  if (vis <= 0.001) return 0;

  const elevFade = smoothstep(0.02, 0.22, input.sunElevation);
  const nightFade = 1.0 - smoothstep(0.42, 0.92, clamp01(input.nightFactor));
  if (elevFade <= 0.001 || nightFade <= 0.001) return 0;

  const cloudFade = 1.0 - smoothstep(0.28, 0.92, clamp01(input.cloudCoverage)) * 0.85;
  const rainFade = 1.0 - smoothstep(0.05, 0.55, clamp01(input.rainIntensity)) * 0.95;

  // Golden hour atmospheric air-mass boost makes warm low-angle shafts richer
  const sunsetBoost = 1.0 + clamp01(input.sunsetFactor) * 0.35;
  const baseStrength = 0.62 * sunsetBoost;

  return clamp01(baseStrength * vis * elevFade * nightFade * cloudFade * rainFade);
}

/**
 * Computes warm shaft scattering colour blending the active light colour with
 * warm sunlit #ffdcae (day) shifting toward #ff8a4a (sunset).
 */
export function computeSunRaymarchColorHex(sunColorHex: number, sunsetFactor: number): number {
  _inputSunColor.setHex(sunColorHex);
  const goldenMix = clamp01(sunsetFactor);
  _outSunColor.copy(_dayColor).lerp(_sunsetColor, goldenMix);
  _outSunColor.lerp(_inputSunColor, 0.25);
  return _outSunColor.getHex();
}

/**
 * Depth-aware screen-space radial sun raymarch shader pass.
 * Each pixel marches toward the projected sun UV, samples scene depth to detect
 * open sky, and adds warm scattered light only where rays reach open sky.
 */
export const SunRaymarchShader = {
  name: 'SunRaymarchShader',
  defines: {
    SUN_RAYMARCH_SAMPLES: SUN_RAYMARCH_DEFAULT_SAMPLES,
  },
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.DepthTexture | null },
    uSunScreenPos: { value: new THREE.Vector2(0.5, 0.75) },
    uSunColor: { value: new THREE.Color(SUN_RAYMARCH_DAY_COLOR_HEX) },
    uStrength: { value: 0.0 },
    uDensity: { value: 0.72 },
    uDecay: { value: 0.945 },
    uWeight: { value: 0.052 },
    uExposure: { value: 0.72 },
    uCameraNear: { value: 0.2 },
    uCameraFar: { value: 600.0 },
    uAspect: { value: 16 / 9 },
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
    uniform sampler2D tDepth;
    uniform vec2 uSunScreenPos;
    uniform vec3 uSunColor;
    uniform float uStrength;
    uniform float uDensity;
    uniform float uDecay;
    uniform float uWeight;
    uniform float uExposure;
    uniform float uCameraNear;
    uniform float uCameraFar;
    uniform float uAspect;
    varying vec2 vUv;

    float interleavedGradientNoise(vec2 p) {
      return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
    }

    float linearizeDepthDist(float rawDepth, float nearP, float farP) {
      float denom = (farP - nearP) * rawDepth - farP;
      float viewZ = (nearP * farP) / min(-1e-5, denom);
      return -viewZ;
    }

    float sampleOpenSky(vec2 uv) {
      float rawDepth = texture2D(tDepth, uv).r;
      if (rawDepth >= 0.9985) {
        return 1.0;
      }
      float dist = linearizeDepthDist(rawDepth, uCameraNear, uCameraFar);
      // Treat sky dome & distant horizon smoothly as open sky while solid buildings/cars block rays
      return smoothstep(uCameraFar * 0.58, uCameraFar * 0.80, dist);
    }

    void main() {
      vec4 baseTex = texture2D(tDiffuse, vUv);
      if (uStrength <= 0.001) {
        gl_FragColor = baseTex;
        return;
      }

      vec2 toSun = uSunScreenPos - vUv;
      float toSunLen = length(toSun);
      vec2 stepDir = toSunLen > 1e-4 ? (toSun / toSunLen) : vec2(0.0);
      float marchDist = min(toSunLen, uDensity);
      vec2 deltaUv = stepDir * (marchDist / float(SUN_RAYMARCH_SAMPLES));

      // Jitter starting offset per pixel to break up radial banding
      float jitter = interleavedGradientNoise(gl_FragCoord.xy);
      vec2 sampleUv = vUv + deltaUv * jitter;

      float illuminationDecay = 1.0;
      vec3 accumLight = vec3(0.0);

      for (int i = 0; i < SUN_RAYMARCH_SAMPLES; i++) {
        sampleUv += deltaUv;
        float outHoriz = step(0.0, sampleUv.x) * step(sampleUv.x, 1.0);
        float outBottom = step(0.0, sampleUv.y);
        float inBounds = outHoriz * outBottom;

        vec2 clampedUv = clamp(sampleUv, 0.001, 0.999);
        float openSample = sampleOpenSky(clampedUv);
        // Preserve openness smoothly when marching above the top border toward an overhead sun,
        // while keeping occluded roofline edge samples blocked
        float aboveTopSky = smoothstep(1.0, 1.03, sampleUv.y) * smoothstep(0.4, 0.75, uSunScreenPos.y);
        float openSky = mix(openSample, openSample * 0.75, aboveTopSky) * inBounds;

        if (openSky > 0.001) {
          vec3 rawSkyCol = texture2D(tDiffuse, clampedUv).rgb;
          vec3 skyCol = min(rawSkyCol, vec3(2.2));
          float skyLuma = clamp(dot(skyCol, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.6);
          vec3 tapTint = mix(uSunColor, min(skyCol, vec3(1.35)) * uSunColor, 0.25);
          accumLight += tapTint * (0.48 + 0.52 * skyLuma) * openSky * illuminationDecay * uWeight;
        }

        illuminationDecay *= uDecay;
      }

      // Soft aspect-corrected angular falloff centered on the sun disc
      vec2 aspectDelta = (vUv - uSunScreenPos) * vec2(uAspect, 1.0);
      float radialDist = length(aspectDelta);
      float radialFalloff = 1.0 - smoothstep(0.06, 1.65, radialDist);

      // Gentle highlight guard keeps white lane paint crisp and dark asphalt grounded
      float baseLuma = dot(baseTex.rgb, vec3(0.2126, 0.7152, 0.0722));
      float highlightGuard = 1.0 - smoothstep(0.90, 1.55, baseLuma) * 0.42;
      float pixelSky = sampleOpenSky(vUv);
      float skyWrapBoost = mix(0.68, 1.05, pixelSky);

      vec3 scatter = accumLight * uExposure * uStrength * (0.30 + 0.70 * radialFalloff) * highlightGuard * skyWrapBoost;
      // Add subtle warm halo directly on open sky near the solar direction
      float sunHalo = pow(max(0.0, 1.0 - smoothstep(0.0, 0.62, radialDist)), 2.0) * pixelSky * uStrength * 0.16;
      scatter += uSunColor * sunHalo;
      scatter = min(scatter, vec3(0.55));

      gl_FragColor = vec4(baseTex.rgb + scatter, baseTex.a);
    }
  `,
};
