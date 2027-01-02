import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AlertTriangle,
  Camera,
  Download,
  Sparkles,
  X,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import {
  PENTHOUSE_CAMERA_PRESETS,
  buildPenthouseScene,
  type PenthouseCameraPreset,
  type PenthousePresetId,
  type PenthouseSceneRig,
} from '../../game/rendering/penthouseScene';
import {
  PENTHOUSE_PT_BOUNCES,
  PENTHOUSE_PT_FADE_MS,
  PENTHOUSE_PT_FILTER_GLOSSY,
  PENTHOUSE_PT_MAX_SAMPLES,
  PENTHOUSE_PT_TILES_X,
  PENTHOUSE_PT_TILES_Y,
  createPenthousePathTracerController,
  type PenthousePathTracerController,
  type PenthousePathTracerStats,
} from '../../game/rendering/penthousePathTracer';
import { generateBlenderCyclesScript } from '../../game/rendering/penthouseCyclesFallback';
import { getSharedPenthouseHdri } from '../../game/rendering/penthouseHdrBridge';

declare global {
  interface Window {
    __URBANVERSE_PENTHOUSE__?: {
      jumpToPreset: (presetId: PenthousePresetId) => void;
      setPathTracingEnabled: (enabled: boolean) => void;
      getStats: () => PenthousePathTracerStats | null;
      getCameraPose: () => {
        position: [number, number, number];
        target: [number, number, number];
        fov: number;
      } | null;
    };
  }
}

export const PenthouseViewModal: React.FC = () => {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<PenthousePathTracerController | null>(null);
  const rigRef = useRef<PenthouseSceneRig | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const [activePresetId, setActivePresetId] = useState<PenthousePresetId>('lounge');
  const [pathTracingEnabled, setPathTracingEnabled] = useState(true);
  const [stats, setStats] = useState<PenthousePathTracerStats | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const activePreset: PenthouseCameraPreset =
    PENTHOUSE_CAMERA_PRESETS.find((p) => p.id === activePresetId) ??
    PENTHOUSE_CAMERA_PRESETS[0];

  const applyPreset = useCallback((presetId: PenthousePresetId) => {
    const preset = PENTHOUSE_CAMERA_PRESETS.find((p) => p.id === presetId);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!preset || !camera || !controls) return;
    setActivePresetId(preset.id);
    camera.fov = preset.fov;
    camera.position.set(...preset.position);
    controls.target.set(...preset.target);
    camera.updateProjectionMatrix();
    controls.update();
    controllerRef.current?.notifyCameraMoved();
  }, []);

  const togglePathTracing = useCallback((next?: boolean) => {
    setPathTracingEnabled((prev) => {
      const target = typeof next === 'boolean' ? next : !prev;
      controllerRef.current?.setEnabled(target);
      return target;
    });
  }, []);

  const handleExportCycles = useCallback(() => {
    const rig = rigRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!rig || !camera || !controls) return;

    const script = generateBlenderCyclesScript({
      preset: activePreset,
      cameraPosition: [camera.position.x, camera.position.y, camera.position.z],
      cameraTarget: [controls.target.x, controls.target.y, controls.target.z],
      cameraFovDeg: camera.fov,
      sunMeta: rig.sunMeta,
      areaLightMeta: rig.areaLightMeta,
      bounces: PENTHOUSE_PT_BOUNCES,
      samples: PENTHOUSE_PT_MAX_SAMPLES,
    });

    const blob = new Blob([script], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `penthouse_${activePreset.id}_cycles.py`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, [activePreset]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveModal('none');
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        togglePathTracing();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveModal, togglePathTracing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Unable to initialize WebGL2 context.'
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.90;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const initialW = Math.max(1, canvas.clientWidth || window.innerWidth);
    const initialH = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(initialW, initialH, false);

    const rig = buildPenthouseScene({
      existingHdri: getSharedPenthouseHdri(),
    });
    rigRef.current = rig;

    const initialPreset = PENTHOUSE_CAMERA_PRESETS[0];
    const camera = new THREE.PerspectiveCamera(
      initialPreset.fov,
      initialW / initialH,
      0.1,
      80
    );
    camera.position.set(...initialPreset.position);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = false; // sharp camera stop so WebGLPathTracer starts immediately
    controls.target.set(...initialPreset.target);
    controls.minDistance = 0.8;
    controls.maxDistance = 8.2;
    controls.maxPolarAngle = Math.PI * 0.92;
    controls.minPolarAngle = Math.PI * 0.08;
    controls.update();
    controlsRef.current = controls;

    const controller = createPenthousePathTracerController(renderer, rig.scene, camera);
    controllerRef.current = controller;

    const onControlChange = () => {
      // Keep camera gently inside penthouse room shell
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -4.65, 4.65);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.35, 3.35);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -3.65, 3.65);
      controller.notifyCameraMoved();
    };
    controls.addEventListener('change', onControlChange);

    window.__URBANVERSE_PENTHOUSE__ = {
      jumpToPreset: (presetId) => applyPreset(presetId),
      setPathTracingEnabled: (enabled) => togglePathTracing(enabled),
      getStats: () => controller.getStats(),
      getCameraPose: () => ({
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z],
        fov: camera.fov,
      }),
    };

    const handleResize = () => {
      const w = Math.max(1, canvas.clientWidth || window.innerWidth);
      const h = Math.max(1, canvas.clientHeight || window.innerHeight);
      controller.resize(w, h, Math.min(1.5, window.devicePixelRatio || 1));
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastUiUpdateMs = 0;
    let disposed = false;

    const loop = (nowMs: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(loop);
      const nextStats = controller.renderFrame(nowMs);
      if (nowMs - lastUiUpdateMs > 120) {
        lastUiUpdateMs = nowMs;
        setStats(nextStats);
      }
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      controller.dispose();
      rig.dispose();
      renderer?.dispose();
      controllerRef.current = null;
      rigRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      delete window.__URBANVERSE_PENTHOUSE__;
    };
  }, [applyPreset, togglePathTracing]);

  const progressPct = stats
    ? Math.min(100, (stats.samples / stats.maxSamples) * 100)
    : 0;

  const phaseLabel = !pathTracingEnabled
    ? 'Real-time raster'
    : !stats || stats.phase === 'waiting'
      ? 'Real-time preview'
      : stats.phase === 'raster'
        ? 'Moving · Real-time'
        : stats.phase === 'settled'
          ? `Settled · ${stats.samples} / ${stats.maxSamples} spp`
          : stats.phase === 'fading'
            ? `Crossfading (${PENTHOUSE_PT_FADE_MS} ms) · ${stats.samples} spp`
            : `Path tracing · ${stats.samples} / ${stats.maxSamples} spp`;

  return (
    <div
      data-testid="penthouse-modal"
      className="fixed inset-0 z-[95] bg-slate-950 select-none overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="penthouse-canvas"
        className="w-full h-full block cursor-grab active:cursor-grabbing"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-6">
          <div className="max-w-md rounded-xl border border-amber-500/40 bg-slate-900 p-6 text-slate-100">
            <h2 className="font-display font-bold text-lg text-amber-300">
              WebGL2 Unavailable
            </h2>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              className="mt-4 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top Bar */}
      <div className="pointer-events-none absolute top-0 inset-x-0 flex items-start justify-between gap-4 p-4 sm:p-5">
        <div className="pointer-events-auto rounded-xl border border-white/15 bg-slate-950/75 backdrop-blur-md px-4 py-2.5 shadow-xl">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-amber-300" />
            <h1 className="font-display font-bold text-sm sm:text-base text-white tracking-wide">
              Vice Bay Penthouse
            </h1>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-300 font-mono-tabular">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                !pathTracingEnabled
                  ? 'bg-slate-400'
                  : stats?.phase === 'settled'
                    ? 'bg-emerald-400'
                    : stats?.phase === 'tracing' || stats?.phase === 'fading'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-sky-400'
              }`}
            />
            <span data-testid="penthouse-status-label">{phaseLabel}</span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="penthouse-toggle-pt-btn"
            onClick={() => togglePathTracing()}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm font-semibold backdrop-blur-md transition-colors cursor-pointer ${
              pathTracingEnabled
                ? 'bg-amber-500/25 border-amber-400/55 text-amber-100 hover:bg-amber-500/35'
                : 'bg-slate-950/75 border-white/15 text-slate-200 hover:bg-slate-800/85'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{pathTracingEnabled ? 'Path Trace On' : 'Path Trace Off'}</span>
          </button>

          <button
            type="button"
            data-testid="penthouse-export-cycles-btn"
            onClick={handleExportCycles}
            title="Download runnable Blender Cycles Python script"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-slate-950/75 hover:bg-slate-800/85 text-slate-100 text-xs sm:text-sm font-semibold backdrop-blur-md transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-300" />
            <span className="hidden sm:inline">Cycles .py</span>
          </button>

          <button
            type="button"
            data-testid="penthouse-close-btn"
            aria-label="Close Penthouse View"
            onClick={() => setActiveModal('none')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/15 bg-slate-950/75 hover:bg-rose-950/80 text-white backdrop-blur-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Honest Slow-GPU / Blender Cycles Fallback Banner */}
      {stats?.gpuDetection.isTooSlow && (
        <div
          data-testid="penthouse-cycles-fallback-banner"
          className="absolute top-20 left-1/2 -translate-x-1/2 max-w-xl w-[calc(100%-2rem)] rounded-xl border border-amber-400/45 bg-slate-950/88 backdrop-blur-md px-4 py-3 text-amber-100 shadow-2xl flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs leading-relaxed">
            <p className="font-semibold text-amber-200">
              Slow GPU detected — Blender Cycles recommended for full-quality stills
            </p>
            <p className="text-slate-300 mt-0.5">{stats.gpuDetection.reason}</p>
          </div>
          <button
            type="button"
            onClick={handleExportCycles}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Export .py
          </button>
        </div>
      )}

      {/* Bottom Camera Presets + Sample Progress Bar */}
      <div className="pointer-events-none absolute bottom-0 inset-x-0 flex flex-col items-center gap-2 p-4 sm:p-5">
        <div className="pointer-events-auto rounded-xl border border-white/15 bg-slate-950/75 backdrop-blur-md p-1.5 shadow-xl flex flex-wrap items-center justify-center gap-1">
          {PENTHOUSE_CAMERA_PRESETS.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`penthouse-preset-${preset.id}`}
                onClick={() => applyPreset(preset.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto w-full max-w-md rounded-full bg-slate-950/70 border border-white/10 h-1.5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-orange-300 to-emerald-400 transition-all duration-150"
            style={{ width: `${pathTracingEnabled ? progressPct : 0}%` }}
          />
        </div>

        <p className="text-[11px] text-slate-300/85 font-mono-tabular drop-shadow">
          {PENTHOUSE_PT_BOUNCES} bounces · {PENTHOUSE_PT_TILES_X}x{PENTHOUSE_PT_TILES_Y} tiles · glossy filter {PENTHOUSE_PT_FILTER_GLOSSY} · drag to orbit, stop to refine
        </p>
      </div>
    </div>
  );
};
