import * as THREE from 'three';

export const MOTION_BLUR_DEFAULT_SAMPLES = 10;
export const MOTION_BLUR_MAX_VELOCITY_UV = 0.028;
export const MOTION_BLUR_MIN_VELOCITY_UV = 0.00075;
export const MOTION_BLUR_TELEPORT_DIST_M = 12.0;
export const MOTION_BLUR_SHUTTER_SECONDS = 1 / 96;

export interface RunnerSharpnessCapsule {
  feetX: number;
  feetY: number;
  feetZ: number;
  heightM: number;
  innerRadiusM: number;
  outerRadiusM: number;
}

export interface CameraMotionBlurInput {
  dt: number;
  enabled: boolean;
  runner: RunnerSharpnessCapsule;
  resetHistory?: boolean;
}

export interface CameraMotionBlurStats {
  activeOnGpu: boolean;
  enabled: boolean;
  shutterScale: number;
  cameraDeltaM: number;
  viewProjDelta: number;
  runnerInnerRadiusM: number;
  runnerOuterRadiusM: number;
  samples: number;
}

/**
 * Computes frame-rate-independent shutter scale from frame delta time `dt`.
 * Because inter-frame camera displacement grows proportionally with `dt`,
 * scaling `(uv - prevUv)` by `shutterSeconds / dt` keeps blur length consistent
 * across 30 fps, 60 fps, and 120 fps displays.
 */
export function computeMotionBlurShutterScale(
  dt: number,
  shutterSeconds: number = MOTION_BLUR_SHUTTER_SECONDS
): number {
  if (!Number.isFinite(dt) || dt <= 1e-5) return 0;
  const clampedDt = Math.max(1 / 240, Math.min(1 / 12, dt));
  const raw = shutterSeconds / clampedDt;
  return Math.max(0.18, Math.min(1.0, raw));
}

/**
 * Returns true if previous-camera matrix history must be reset to avoid
 * teleport/cut/respawn smear frames.
 */
export function shouldResetCameraHistory(
  prevCamPos: { x: number; y: number; z: number },
  curCamPos: { x: number; y: number; z: number },
  prevValid: boolean,
  teleportThresholdM: number = MOTION_BLUR_TELEPORT_DIST_M
): boolean {
  if (!prevValid) return true;
  const dist = Math.hypot(
    curCamPos.x - prevCamPos.x,
    curCamPos.y - prevCamPos.y,
    curCamPos.z - prevCamPos.z
  );
  return !Number.isFinite(dist) || dist > teleportThresholdM;
}

/**
 * Computes max absolute element difference between two 4x4 view-projection matrices
 * for diagnostics and stationary-camera detection.
 */
export function computeViewProjDelta(cur: THREE.Matrix4, prev: THREE.Matrix4): number {
  const a = cur.elements;
  const b = prev.elements;
  let maxDiff = 0;
  for (let i = 0; i < 16; i++) {
    const d = Math.abs(a[i] - b[i]);
    if (d > maxDiff) maxDiff = d;
  }
  return maxDiff;
}

/**
 * Pure reference distance-to-vertical-capsule helper (mirrors GLSL `distToCapsule`)
 * used in unit tests to verify the runner sharpness guard geometry.
 */
export function distanceToRunnerCapsule(
  point: { x: number; y: number; z: number },
  runner: RunnerSharpnessCapsule
): number {
  const ay = runner.feetY;
  const by = runner.feetY + Math.max(0.1, runner.heightM);
  const py = point.y - ay;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, py / Math.max(bay, 1e-5)));
  const dy = py - bay * h;
  return Math.hypot(point.x - runner.feetX, dy, point.z - runner.feetZ);
}

/**
 * Depth-reprojection camera motion blur ShaderPass.
 * Reconstructs world-space position from `tDepth` and current inverse view-projection,
 * reprojects through `uPrevViewProj` to get exact per-pixel screen velocity, and blurs
 * passing scenery while keeping the runner capsule 100% razor-sharp with silhouette
 * anti-bleed rejection.
 */
export const CameraMotionBlurShader = {
  name: 'CameraMotionBlurShader',
  defines: {
    MOTION_BLUR_SAMPLES: MOTION_BLUR_DEFAULT_SAMPLES,
  },
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.DepthTexture | null },
    uInvViewProj: { value: new THREE.Matrix4() },
    uPrevViewProj: { value: new THREE.Matrix4() },
    uShutterScale: { value: 0.0 },
    uMaxVelocity: { value: MOTION_BLUR_MAX_VELOCITY_UV },
    uMinVelocity: { value: MOTION_BLUR_MIN_VELOCITY_UV },
    uRunnerStart: { value: new THREE.Vector3(0, 0, 0) },
    uRunnerEnd: { value: new THREE.Vector3(0, 1.75, 0) },
    uRunnerInnerRadius: { value: 0.72 },
    uRunnerOuterRadius: { value: 1.32 },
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
    uniform mat4 uInvViewProj;
    uniform mat4 uPrevViewProj;
    uniform float uShutterScale;
    uniform float uMaxVelocity;
    uniform float uMinVelocity;
    uniform vec3 uRunnerStart;
    uniform vec3 uRunnerEnd;
    uniform float uRunnerInnerRadius;
    uniform float uRunnerOuterRadius;
    varying vec2 vUv;

    float interleavedGradientNoise(vec2 p) {
      return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
    }

    vec3 reconstructWorldPos(vec2 uv, float rawDepth) {
      vec4 clip = vec4(uv * 2.0 - 1.0, rawDepth * 2.0 - 1.0, 1.0);
      vec4 worldH = uInvViewProj * clip;
      float wSafe = abs(worldH.w) < 1e-5 ? 1e-5 : worldH.w;
      return worldH.xyz / wSafe;
    }

    float distToCapsule(vec3 p, vec3 a, vec3 b) {
      vec3 pa = p - a;
      vec3 ba = b - a;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
      return length(pa - ba * h);
    }

    void main() {
      vec4 baseTex = texture2D(tDiffuse, vUv);
      if (uShutterScale <= 0.001) {
        gl_FragColor = baseTex;
        return;
      }

      float rawDepth = texture2D(tDepth, vUv).r;
      vec3 worldPos = reconstructWorldPos(vUv, rawDepth);

      // Keep the runner 100% razor sharp inside inner capsule radius; feather blur smoothly outward
      float runnerDist = distToCapsule(worldPos, uRunnerStart, uRunnerEnd);
      float runnerAllow = smoothstep(uRunnerInnerRadius, uRunnerOuterRadius, runnerDist);
      if (runnerAllow <= 0.002) {
        gl_FragColor = baseTex;
        return;
      }

      vec4 prevClip = uPrevViewProj * vec4(worldPos, 1.0);
      if (prevClip.w <= 1e-5) {
        gl_FragColor = baseTex;
        return;
      }
      vec2 prevUv = (prevClip.xy / prevClip.w) * 0.5 + 0.5;

      // Soften sky dome motion blur while letting streets, buildings, poles, and trees streak naturally
      float skyFactor = rawDepth >= 0.9985 ? 0.32 : 1.0;
      vec2 vel = (vUv - prevUv) * uShutterScale * runnerAllow * skyFactor;
      float velLen = length(vel);
      if (velLen < uMinVelocity) {
        gl_FragColor = baseTex;
        return;
      }
      if (velLen > uMaxVelocity) {
        vel *= uMaxVelocity / velLen;
      }

      float jitter = interleavedGradientNoise(gl_FragCoord.xy) - 0.5;
      vec3 accum = baseTex.rgb;
      float totalWeight = 1.0;

      for (int i = 0; i < MOTION_BLUR_SAMPLES; i++) {
        float t = ((float(i) + 0.5 + jitter) / float(MOTION_BLUR_SAMPLES)) - 0.5;
        vec2 sampleUv = clamp(vUv + vel * t * 2.0, 0.001, 0.999);
        float sampleDepth = texture2D(tDepth, sampleUv).r;

        // Anti-bleed guard: reject taps that land on the sharp runner capsule so
        // the runner never smears into passing scenery or picks up blurred edge halos
        vec3 sampleWorld = reconstructWorldPos(sampleUv, sampleDepth);
        float sampleCapDist = distToCapsule(sampleWorld, uRunnerStart, uRunnerEnd);
        float sampleAllow = smoothstep(uRunnerInnerRadius, uRunnerOuterRadius, sampleCapDist);

        // Softly reduce bleeding across big foreground-to-background depth jumps
        float w = sampleAllow * (1.0 - abs(t) * 0.65);
        if (w > 0.005) {
          accum += texture2D(tDiffuse, sampleUv).rgb * w;
          totalWeight += w;
        }
      }

      gl_FragColor = vec4(accum / totalWeight, baseTex.a);
    }
  `,
};
