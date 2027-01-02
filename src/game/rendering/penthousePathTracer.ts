import * as THREE from 'three';
import { WebGLPathTracer } from 'three-gpu-pathtracer';
import {
  detectSlowGpuForPathTracing,
  readUnmaskedRendererString,
  type GpuDetectionResult,
} from './penthouseCyclesFallback';

export const PENTHOUSE_PT_BOUNCES = 6;
export const PENTHOUSE_PT_TILES_X = 2;
export const PENTHOUSE_PT_TILES_Y = 2;
export const PENTHOUSE_PT_FILTER_GLOSSY = 0.5;
export const PENTHOUSE_PT_MAX_SAMPLES = 500;
export const PENTHOUSE_PT_FADE_MS = 400;
export const PENTHOUSE_PT_RENDER_DELAY_MS = 120;
export const PENTHOUSE_PT_MIN_SAMPLES = 4;

export type PenthouseRenderPhase = 'raster' | 'waiting' | 'tracing' | 'fading' | 'settled';

export interface PathTracerStateInput {
  enabled: boolean;
  cameraMoved: boolean;
  msSinceStop: number;
  samples: number;
  renderDelayMs?: number;
  minSamples?: number;
  fadeMs?: number;
  maxSamples?: number;
}

export interface PathTracerStateOutput {
  phase: PenthouseRenderPhase;
  shouldReset: boolean;
  shouldAccumulate: boolean;
  fadeProgress: number; // 0 = normal raster, 1 = full path-traced
  isSettled: boolean;
}

/**
 * Pure state-machine step describing how normal raster rendering transitions to
 * WebGLPathTracer when the camera stops moving.
 */
export function stepPathTracerControllerState(
  input: PathTracerStateInput
): PathTracerStateOutput {
  const renderDelayMs = input.renderDelayMs ?? PENTHOUSE_PT_RENDER_DELAY_MS;
  const minSamples = input.minSamples ?? PENTHOUSE_PT_MIN_SAMPLES;
  const fadeMs = input.fadeMs ?? PENTHOUSE_PT_FADE_MS;
  const maxSamples = input.maxSamples ?? PENTHOUSE_PT_MAX_SAMPLES;

  if (!input.enabled) {
    return {
      phase: 'raster',
      shouldReset: false,
      shouldAccumulate: false,
      fadeProgress: 0,
      isSettled: false,
    };
  }

  if (input.cameraMoved) {
    return {
      phase: 'raster',
      shouldReset: true,
      shouldAccumulate: false,
      fadeProgress: 0,
      isSettled: false,
    };
  }

  if (input.msSinceStop < renderDelayMs) {
    return {
      phase: 'waiting',
      shouldReset: false,
      shouldAccumulate: false,
      fadeProgress: 0,
      isSettled: false,
    };
  }

  const isSettled = input.samples >= maxSamples;
  const shouldAccumulate = !isSettled;

  if (input.samples < minSamples) {
    return {
      phase: 'tracing',
      shouldReset: false,
      shouldAccumulate,
      fadeProgress: 0,
      isSettled: false,
    };
  }

  const timePastDelay = Math.max(0, input.msSinceStop - renderDelayMs);
  const fadeProgress = fadeMs > 0 ? Math.min(1, timePastDelay / fadeMs) : 1;

  if (isSettled) {
    return {
      phase: 'settled',
      shouldReset: false,
      shouldAccumulate: false,
      fadeProgress: 1,
      isSettled: true,
    };
  }

  return {
    phase: fadeProgress < 1 ? 'fading' : 'tracing',
    shouldReset: false,
    shouldAccumulate: true,
    fadeProgress,
    isSettled: false,
  };
}

export interface PenthousePathTracerStats {
  enabled: boolean;
  phase: PenthouseRenderPhase;
  samples: number;
  maxSamples: number;
  bounces: number;
  tiles: [number, number];
  filterGlossyFactor: number;
  fadeDurationMs: number;
  msPerSample: number | null;
  gpuDetection: GpuDetectionResult;
  rendererString: string;
}

export interface PenthousePathTracerController {
  pathTracer: WebGLPathTracer;
  setEnabled: (enabled: boolean) => void;
  isEnabled: () => boolean;
  notifyCameraMoved: () => void;
  renderFrame: (nowMs?: number) => PenthousePathTracerStats;
  getStats: () => PenthousePathTracerStats;
  resize: (width: number, height: number, pixelRatio: number) => void;
  dispose: () => void;
}

const CAM_POS_EPSILON_SQ = 1e-6;
const CAM_QUAT_EPSILON = 1e-5;

export function createPenthousePathTracerController(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
): PenthousePathTracerController {
  const pathTracer = new WebGLPathTracer(renderer);

  // Exact requested WebGLPathTracer configuration
  pathTracer.bounces = PENTHOUSE_PT_BOUNCES;
  pathTracer.tiles.set(PENTHOUSE_PT_TILES_X, PENTHOUSE_PT_TILES_Y);
  pathTracer.filterGlossyFactor = PENTHOUSE_PT_FILTER_GLOSSY;
  pathTracer.multipleImportanceSampling = true;
  pathTracer.renderDelay = PENTHOUSE_PT_RENDER_DELAY_MS;
  pathTracer.minSamples = PENTHOUSE_PT_MIN_SAMPLES;
  pathTracer.fadeDuration = PENTHOUSE_PT_FADE_MS;
  pathTracer.dynamicLowRes = false;
  pathTracer.rasterizeScene = true;
  pathTracer.renderToCanvas = true;
  pathTracer.enablePathTracing = true;
  pathTracer.pausePathTracing = false;
  pathTracer.textureSize.set(512, 512);

  // Keep the normal real-time render active while moving and during the 400 ms crossfade
  pathTracer.rasterizeSceneCallback = (activeScene, activeCamera) => {
    renderer.render(activeScene, activeCamera);
  };

  // Same scene and camera shared between raster and WebGLPathTracer
  pathTracer.setScene(scene, camera);

  const rendererString = readUnmaskedRendererString(renderer.getContext());
  let enabled = true;
  let lastMoveMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const prevPos = camera.position.clone();
  const prevQuat = camera.quaternion.clone();
  let lastPhase: PenthouseRenderPhase = 'waiting';
  let sampleTimeAccumMs = 0;
  let sampleTimeCount = 0;
  let measuredMsPerSample: number | null = null;
  let lastSampleCount = 0;
  let cachedGpuDetection = detectSlowGpuForPathTracing({ rendererString, msPerSample: null });

  const buildStats = (): PenthousePathTracerStats => ({
    enabled,
    phase: lastPhase,
    samples: Math.min(PENTHOUSE_PT_MAX_SAMPLES, Math.floor(pathTracer.samples)),
    maxSamples: PENTHOUSE_PT_MAX_SAMPLES,
    bounces: pathTracer.bounces,
    tiles: [pathTracer.tiles.x, pathTracer.tiles.y],
    filterGlossyFactor: pathTracer.filterGlossyFactor,
    fadeDurationMs: pathTracer.fadeDuration,
    msPerSample: measuredMsPerSample,
    gpuDetection: cachedGpuDetection,
    rendererString,
  });

  const notifyCameraMoved = () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    lastMoveMs = now;
    camera.updateMatrixWorld();
    prevPos.copy(camera.position);
    prevQuat.copy(camera.quaternion);
    pathTracer.pausePathTracing = false;
    pathTracer.updateCamera();
  };

  const setEnabled = (nextEnabled: boolean) => {
    enabled = nextEnabled;
    pathTracer.enablePathTracing = nextEnabled;
    if (!nextEnabled) {
      pathTracer.pausePathTracing = true;
      lastPhase = 'raster';
    } else {
      lastMoveMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      pathTracer.pausePathTracing = false;
      pathTracer.updateCamera();
    }
  };

  const renderFrame = (nowMs?: number): PenthousePathTracerStats => {
    const now = nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    camera.updateMatrixWorld();

    const posDeltaSq = camera.position.distanceToSquared(prevPos);
    const quatDot = Math.abs(camera.quaternion.dot(prevQuat));
    const cameraMoved = posDeltaSq > CAM_POS_EPSILON_SQ || 1 - quatDot > CAM_QUAT_EPSILON;

    if (cameraMoved) {
      prevPos.copy(camera.position);
      prevQuat.copy(camera.quaternion);
      lastMoveMs = now;
      lastSampleCount = 0;
      sampleTimeAccumMs = 0;
      sampleTimeCount = 0;
    }

    const msSinceStop = Math.max(0, now - lastMoveMs);
    const step = stepPathTracerControllerState({
      enabled,
      cameraMoved,
      msSinceStop,
      samples: pathTracer.samples,
    });
    lastPhase = step.phase;

    if (!enabled) {
      renderer.render(scene, camera);
      return buildStats();
    }

    if (step.shouldReset) {
      pathTracer.pausePathTracing = false;
      pathTracer.updateCamera();
      renderer.render(scene, camera);
      return buildStats();
    }

    pathTracer.pausePathTracing = !step.shouldAccumulate;

    const beforeMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    pathTracer.renderSample();
    const afterMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    // Measure early real sample cost for honest slow-GPU detection (skip shader compile frames)
    const curSamples = pathTracer.samples;
    if (step.shouldAccumulate && curSamples > lastSampleCount && sampleTimeCount < 16) {
      const dt = afterMs - beforeMs;
      if (dt > 0 && dt < 10_000) {
        sampleTimeAccumMs += dt;
        sampleTimeCount += 1;
        measuredMsPerSample = sampleTimeAccumMs / sampleTimeCount;
        cachedGpuDetection = detectSlowGpuForPathTracing({
          rendererString,
          msPerSample: measuredMsPerSample,
        });
      }
    }
    lastSampleCount = curSamples;

    return buildStats();
  };

  const resize = (width: number, height: number, pixelRatio: number) => {
    const safeW = Math.max(1, Math.floor(width));
    const safeH = Math.max(1, Math.floor(height));
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(2, Math.max(1, pixelRatio)));
    renderer.setSize(safeW, safeH, false);
    pathTracer.reset();
  };

  return {
    pathTracer,
    setEnabled,
    isEnabled: () => enabled,
    notifyCameraMoved,
    renderFrame,
    getStats: buildStats,
    resize,
    dispose: () => {
      pathTracer.dispose();
    },
  };
}
