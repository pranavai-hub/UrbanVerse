import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LUTPass } from 'three/addons/postprocessing/LUTPass.js';
import { LUTCubeLoader } from 'three/addons/loaders/LUTCubeLoader.js';
import { BlendedWeatherFrame, WeatherAtmosphereParams } from './WeatherManager';
import {
  GTAO_DEBUG_KEY_LABEL,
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
  GtaoStats,
  GtaoViewMode,
  resolveGtaoRadiusMeters,
  resolveGtaoThicknessMeters,
  resolveGtaoViewMode,
  shouldExcludeThreeObjectFromGtao,
} from './gtaoConfig';
import {
  BloomMipDimension,
  DEFAULT_BLOOM_RADIUS,
  DEFAULT_BLOOM_STRENGTH,
  DEFAULT_BLOOM_THRESHOLD,
  SEVEN_MIP_BLOOM_LEVELS,
  SevenMipBloomPass,
} from './sevenMipBloomPass';
import {
  SUN_RAYMARCH_DAY_COLOR_HEX,
  SUN_RAYMARCH_DEFAULT_SAMPLES,
  SunRaymarchShader,
  SunRaymarchStats,
  computeSunRaymarchColorHex,
  computeSunRaymarchStrength,
  projectSunToScreenUv,
} from './sunRaymarchEffect';
import {
  CameraMotionBlurInput,
  CameraMotionBlurShader,
  CameraMotionBlurStats,
  MOTION_BLUR_DEFAULT_SAMPLES,
  computeMotionBlurShutterScale,
  computeViewProjDelta,
  shouldResetCameraHistory,
} from './cameraMotionBlur';
import {
  HalfResVolumetricLightPass,
  VOLUMETRIC_BASE_DENSITY,
  VOLUMETRIC_BLUE_NOISE_SIZE,
  VOLUMETRIC_DEFAULT_ENABLED,
  VOLUMETRIC_DEFAULT_INTENSITY,
  VOLUMETRIC_HALF_HEIGHT_M,
  VOLUMETRIC_HG_G,
  VOLUMETRIC_LIGHT_STEPS,
  VOLUMETRIC_RES_SCALE,
  VOLUMETRIC_TOGGLE_KEY_LABEL,
  VolumetricLightInput,
  VolumetricLightStats,
  computeVolumetricHalfSize,
} from './volumetricLightPass';
import {
  COLOR_GRADE_DEFAULT_SPLIT,
  COLOR_GRADE_GRAIN_STRENGTH,
  COLOR_GRADE_LUT_INTENSITY,
  COLOR_GRADE_LUT_SIZE,
  COLOR_GRADE_LUT_URL,
  COLOR_GRADE_TOGGLE_KEY_LABEL,
  COLOR_GRADE_VIGNETTE_STRENGTH,
  ColorGradeCopyBeforePass,
  ColorGradeFinishShader,
  ColorGradeStats,
  createBalancedGradeLutTexture,
} from './colorGradeLutPass';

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

export interface SunLightRaymarchInput {
  sunDirection: { x: number; y: number; z: number };
  sunColorHex: number;
  cloudCoverage: number;
  rainIntensity: number;
  nightFactor: number;
  sunsetFactor: number;
  isIndoors: boolean;
}

export interface BloomPipelineStats {
  activeOnGpu: boolean;
  mipCount: number;
  strength: number;
  radius: number;
  threshold: number;
  mipSizes: BloomMipDimension[];
}

export interface AmbientOcclusionInput {
  isIndoors: boolean;
  enabled?: boolean;
  debugOnlyAo?: boolean;
}

export interface WeatherPostProcessingController {
  applyWeather: (blended: BlendedWeatherFrame, elapsed: number) => void;
  applySunLight: (input: SunLightRaymarchInput) => void;
  applyMotionBlur: (input: CameraMotionBlurInput) => void;
  applyAmbientOcclusion: (input: AmbientOcclusionInput) => void;
  applyVolumetricLight: (input: VolumetricLightInput) => void;
  toggleVolumetricLight: () => boolean;
  setVolumetricLight: (opts: { enabled?: boolean; intensity?: number }) => VolumetricLightStats;
  toggleColorGradeCompare: () => boolean;
  setColorGradeCompare: (opts: { active?: boolean; split?: number; enabled?: boolean; lutIntensity?: number }) => ColorGradeStats;
  getColorGradeStats: () => ColorGradeStats;
  toggleAoDebugView: () => boolean;
  setAoViewMode: (mode: GtaoViewMode) => GtaoStats;
  getGtaoStats: () => GtaoStats;
  getVolumetricLightStats: () => VolumetricLightStats;
  getSunRaymarchStats: () => SunRaymarchStats;
  getBloomStats: () => BloomPipelineStats;
  getMotionBlurStats: () => CameraMotionBlurStats;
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
  const defaultHexStr = `#${SUN_RAYMARCH_DAY_COLOR_HEX.toString(16).padStart(6, '0')}`;
  const lastSunStats: SunRaymarchStats = {
    activeOnGpu: !isSoftwareGl,
    strength: 0,
    sunScreenU: 0.5,
    sunScreenV: 0.75,
    inFront: false,
    visibility: 0,
    sunColorHex: defaultHexStr,
    samples: SUN_RAYMARCH_DEFAULT_SAMPLES,
  };

  const updateSunState = (input: SunLightRaymarchInput) => {
    const proj = projectSunToScreenUv(input.sunDirection, camera);
    const strength = computeSunRaymarchStrength({
      sunElevation: input.sunDirection.y,
      cloudCoverage: input.cloudCoverage,
      rainIntensity: input.rainIntensity,
      nightFactor: input.nightFactor,
      sunsetFactor: input.sunsetFactor,
      isIndoors: input.isIndoors,
      visibility: proj.visibility,
    });
    const warmHex = computeSunRaymarchColorHex(input.sunColorHex, input.sunsetFactor);

    lastSunStats.strength = Number(strength.toFixed(3));
    lastSunStats.sunScreenU = Number(proj.u.toFixed(3));
    lastSunStats.sunScreenV = Number(proj.v.toFixed(3));
    lastSunStats.inFront = proj.inFront;
    lastSunStats.visibility = Number(proj.visibility.toFixed(3));
    lastSunStats.sunColorHex = `#${warmHex.toString(16).padStart(6, '0')}`;

    return { proj, strength, warmHex };
  };

  const curViewProj = new THREE.Matrix4();
  const invViewProj = new THREE.Matrix4();
  const prevViewProj = new THREE.Matrix4();
  const prevCamPos = new THREE.Vector3();
  let hasPrevCamera = false;
  let lastViewProjDelta = 0;

  const lastMotionStats: CameraMotionBlurStats = {
    activeOnGpu: !isSoftwareGl,
    enabled: false,
    shutterScale: 0,
    cameraDeltaM: 0,
    viewProjDelta: 0,
    runnerInnerRadiusM: 0.72,
    runnerOuterRadiusM: 1.32,
    samples: MOTION_BLUR_DEFAULT_SAMPLES,
  };

  const updateMotionCameraState = (input: CameraMotionBlurInput) => {
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    curViewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    invViewProj.copy(curViewProj).invert();

    const reset = Boolean(input.resetHistory) || shouldResetCameraHistory(prevCamPos, camera.position, hasPrevCamera);
    const camDelta = hasPrevCamera ? prevCamPos.distanceTo(camera.position) : 0;
    if (reset) {
      prevViewProj.copy(curViewProj);
    }

    lastViewProjDelta = computeViewProjDelta(curViewProj, prevViewProj);
    const shutterScale =
      input.enabled && !reset && lastViewProjDelta > 1e-4
        ? computeMotionBlurShutterScale(input.dt)
        : 0;

    lastMotionStats.enabled = input.enabled;
    lastMotionStats.shutterScale = Number(shutterScale.toFixed(3));
    lastMotionStats.cameraDeltaM = Number(camDelta.toFixed(3));
    lastMotionStats.viewProjDelta = Number(lastViewProjDelta.toFixed(5));
    lastMotionStats.runnerInnerRadiusM = input.runner.innerRadiusM;
    lastMotionStats.runnerOuterRadiusM = input.runner.outerRadiusM;

    return { shutterScale, reset };
  };

  const commitPrevCameraState = () => {
    prevViewProj.copy(curViewProj);
    prevCamPos.copy(camera.position);
    hasPrevCamera = true;
  };

  const lastAoStats: GtaoStats = {
    activeOnGpu: !isSoftwareGl,
    enabled: true,
    debugOnlyAo: false,
    viewMode: 'on',
    isIndoors: false,
    radiusM: GTAO_OUTSIDE_RADIUS_M,
    thicknessM: GTAO_OUTSIDE_THICKNESS_M,
    samples: GTAO_SAMPLES,
    denoiseEnabled: true,
    denoiseSamples: GTAO_PD_SAMPLES,
    screenSpaceRadius: false,
    strength: GTAO_STRENGTH,
    directSunAttenuation: GTAO_DIRECT_SUN_ATTENUATION,
    excludedObjectCount: 0,
    toggleKey: GTAO_DEBUG_KEY_LABEL,
  };

  let aoEnabled = true;
  let aoDebugOnly = false;
  let lastAppliedIsIndoors: boolean | null = null;
  let lastExcludedCount = 0;

  const updateAoState = (input: AmbientOcclusionInput) => {
    const nextEnabled = input.enabled ?? aoEnabled;
    const nextDebug = input.debugOnlyAo ?? aoDebugOnly;
    aoEnabled = nextEnabled;
    aoDebugOnly = nextDebug;

    const radiusM = resolveGtaoRadiusMeters(input.isIndoors);
    const thicknessM = resolveGtaoThicknessMeters(input.isIndoors);

    lastAoStats.enabled = aoEnabled;
    lastAoStats.debugOnlyAo = aoDebugOnly;
    lastAoStats.viewMode = resolveGtaoViewMode(aoEnabled, aoDebugOnly);
    lastAoStats.isIndoors = input.isIndoors;
    lastAoStats.radiusM = radiusM;
    lastAoStats.thicknessM = thicknessM;
    lastAoStats.excludedObjectCount = lastExcludedCount;

    return { radiusM, thicknessM };
  };

  const applyAoModeInternal = (mode: GtaoViewMode) => {
    if (mode === 'ao_only') {
      aoEnabled = true;
      aoDebugOnly = true;
    } else if (mode === 'off') {
      aoEnabled = false;
      aoDebugOnly = false;
    } else {
      aoEnabled = true;
      aoDebugOnly = false;
    }
    lastAoStats.enabled = aoEnabled;
    lastAoStats.debugOnlyAo = aoDebugOnly;
    lastAoStats.viewMode = mode;
  };

  let softVolEnabled = VOLUMETRIC_DEFAULT_ENABLED;
  let softVolIntensity = VOLUMETRIC_DEFAULT_INTENSITY;
  const makeDisabledVolStats = (): VolumetricLightStats => {
    const half = computeVolumetricHalfSize(width, height, VOLUMETRIC_RES_SCALE);
    return {
      activeOnGpu: false,
      enabled: softVolEnabled,
      steps: VOLUMETRIC_LIGHT_STEPS,
      hgG: VOLUMETRIC_HG_G,
      halfHeightM: VOLUMETRIC_HALF_HEIGHT_M,
      baseDensity: VOLUMETRIC_BASE_DENSITY,
      intensity: Number(softVolIntensity.toFixed(3)),
      effectiveStrength: 0,
      resolutionScale: VOLUMETRIC_RES_SCALE,
      halfWidth: half.width,
      halfHeight: half.height,
      blueNoiseSize: VOLUMETRIC_BLUE_NOISE_SIZE,
      hasNearShadowMap: false,
      hasWideShadowMap: false,
      toggleKey: VOLUMETRIC_TOGGLE_KEY_LABEL,
    };
  };

  let gradeEnabled = true;
  let gradeCompareActive = false;
  let gradeCompareSplit = COLOR_GRADE_DEFAULT_SPLIT;
  let gradeLutIntensity = COLOR_GRADE_LUT_INTENSITY;
  let gradeLutLoadedFromFile = false;
  const GRADE_PASS_ORDER = [
    'RenderPass',
    'GTAOPass',
    'GtaoCompositePass',
    'HalfResVolumetricLightPass',
    'SevenMipBloomPass',
    'CameraMotionBlurPass',
    'WeatherGradePass',
    'OutputPass',
    'LUTPass',
    'ColorGradeFinishPass',
  ];
  const makeColorGradeStats = (activeOnGpu: boolean): ColorGradeStats => ({
    activeOnGpu,
    lutUrl: COLOR_GRADE_LUT_URL,
    lutLoadedFromFile: gradeLutLoadedFromFile,
    lutSize: COLOR_GRADE_LUT_SIZE,
    lutIntensity: Number(gradeLutIntensity.toFixed(3)),
    vignetteStrength: COLOR_GRADE_VIGNETTE_STRENGTH,
    grainStrength: COLOR_GRADE_GRAIN_STRENGTH,
    enabled: gradeEnabled,
    compareActive: gradeCompareActive,
    compareSplit: Number(gradeCompareSplit.toFixed(3)),
    toggleKey: COLOR_GRADE_TOGGLE_KEY_LABEL,
    passOrder: [...GRADE_PASS_ORDER],
  });

  // Per Three.js software-WebGL guidelines, skip multi-pass EffectComposer on software renderers
  if (isSoftwareGl) {
    return {
      applyWeather: () => {},
      applySunLight: (input: SunLightRaymarchInput) => {
        updateSunState(input);
      },
      applyMotionBlur: (input: CameraMotionBlurInput) => {
        updateMotionCameraState(input);
        commitPrevCameraState();
      },
      applyAmbientOcclusion: (input: AmbientOcclusionInput) => {
        updateAoState(input);
      },
      applyVolumetricLight: (input: VolumetricLightInput) => {
        if (typeof input.enabled === 'boolean') softVolEnabled = input.enabled;
        if (typeof input.intensity === 'number') softVolIntensity = input.intensity;
      },
      toggleVolumetricLight: () => {
        softVolEnabled = !softVolEnabled;
        return softVolEnabled;
      },
      setVolumetricLight: (opts) => {
        if (typeof opts.enabled === 'boolean') softVolEnabled = opts.enabled;
        if (typeof opts.intensity === 'number') softVolIntensity = opts.intensity;
        return makeDisabledVolStats();
      },
      toggleColorGradeCompare: () => {
        gradeCompareActive = !gradeCompareActive;
        return gradeCompareActive;
      },
      setColorGradeCompare: (opts) => {
        if (typeof opts.active === 'boolean') gradeCompareActive = opts.active;
        if (typeof opts.split === 'number') gradeCompareSplit = Math.max(0, Math.min(1, opts.split));
        if (typeof opts.enabled === 'boolean') gradeEnabled = opts.enabled;
        if (typeof opts.lutIntensity === 'number') gradeLutIntensity = Math.max(0, Math.min(1, opts.lutIntensity));
        return makeColorGradeStats(false);
      },
      getColorGradeStats: () => makeColorGradeStats(false),
      toggleAoDebugView: () => {
        applyAoModeInternal(aoDebugOnly ? 'on' : 'ao_only');
        return aoDebugOnly;
      },
      setAoViewMode: (mode: GtaoViewMode) => {
        applyAoModeInternal(mode);
        return { ...lastAoStats };
      },
      getGtaoStats: () => ({ ...lastAoStats }),
      getVolumetricLightStats: makeDisabledVolStats,
      getSunRaymarchStats: () => ({ ...lastSunStats }),
      getBloomStats: () => ({
        activeOnGpu: false,
        mipCount: SEVEN_MIP_BLOOM_LEVELS,
        strength: 0,
        radius: DEFAULT_BLOOM_RADIUS,
        threshold: DEFAULT_BLOOM_THRESHOLD,
        mipSizes: [],
      }),
      getMotionBlurStats: () => ({ ...lastMotionStats }),
      render: () => {
        renderer.render(scene, camera);
      },
      resize: () => {},
      dispose: () => {},
    };
  }

  const pixelRatio = renderer.getPixelRatio();
  const rtW = Math.max(1, Math.floor(width * pixelRatio));
  const rtH = Math.max(1, Math.floor(height * pixelRatio));
  const isWebGL2 = renderer.capabilities.isWebGL2;
  const hasHalfFloatRender =
    isWebGL2 ||
    renderer.extensions.has('EXT_color_buffer_half_float') ||
    renderer.extensions.has('EXT_color_buffer_float');
  const rtColorType = hasHalfFloatRender ? THREE.HalfFloatType : THREE.UnsignedByteType;

  // HDR render target so linear lighting, indirect GTAO, raymarch, and bloom stay unclipped until OutputPass
  const composerTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
    type: rtColorType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });
  composerTarget.texture.name = 'WeatherPostFX.composerHDR';

  const composer = new EffectComposer(renderer, composerTarget);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);

  // 1. Base scene render pass (runs once per frame)
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // 2. Ground-Truth Ambient Occlusion (world metres: 2 m outside, 0.5 m inside, 16 samples, Poisson denoise ON)
  const gtaoPass = new GTAOPass(scene, camera, rtW, rtH);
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
  // Output Off so we composite AO strictly against indirect/shadowed light in the next pass.
  // CRITICAL: Three.js GTAOPass inherits needsSwap=true from Pass, which would swap an empty black writeBuffer into readBuffer!
  gtaoPass.output = GTAOPass.OUTPUT.Off;
  gtaoPass.needsSwap = false;
  gtaoPass.blendIntensity = 1.0;

  // Exclude glass, water, ocean, lagoon water shader, particles, rain, sky, clouds, glow & non-cutout transparents
  const internalVisibilityCache = (gtaoPass as unknown as { _visibilityCache: THREE.Object3D[] })._visibilityCache;
  (gtaoPass as unknown as { _overrideVisibility: () => void })._overrideVisibility = () => {
    let excluded = 0;
    scene.traverse((object) => {
      if (object.visible && shouldExcludeThreeObjectFromGtao(object)) {
        object.visible = false;
        internalVisibilityCache.push(object);
        excluded++;
      }
    });
    lastExcludedCount = excluded;
    lastAoStats.excludedObjectCount = excluded;
  };
  composer.addPass(gtaoPass);

  // 3. Indirect-light-weighted AO composite pass (plus B&W AO-only debug toggle on key O)
  const gtaoCompositePass = new ShaderPass(GtaoCompositeShader);
  gtaoCompositePass.uniforms.tGtao.value = gtaoPass.gtaoMap;
  gtaoCompositePass.uniforms.tDepth.value = gtaoPass.depthTexture;
  gtaoCompositePass.uniforms.uAoEnabled.value = 1.0;
  gtaoCompositePass.uniforms.uDebugOnlyAo.value = 0.0;
  gtaoCompositePass.uniforms.uAoStrength.value = GTAO_STRENGTH;
  gtaoCompositePass.uniforms.uDirectSunAttenuation.value = GTAO_DIRECT_SUN_ATTENUATION;
  composer.addPass(gtaoCompositePass);

  // 4. Half-resolution shadow-mapped volumetric light pass (WebGL2 sampler2DShadow).
  // Replaces the old screen-space radial sunRaymarchPass so rays emerge only from real 3D gaps.
  const volumetricPass = isWebGL2
    ? new HalfResVolumetricLightPass(rtW, rtH, camera, rtColorType)
    : null;
  if (volumetricPass) {
    volumetricPass.setDepthTexture(gtaoPass.depthTexture);
    composer.addPass(volumetricPass);
  }

  // Legacy screen-space radial raymarch pass kept instantiated for stats/API compatibility but disabled
  // so no fake center-of-screen rays overlay the real shadow-mapped volumetric shafts.
  const sunRaymarchPass = new ShaderPass(SunRaymarchShader);
  sunRaymarchPass.uniforms.tDepth.value = gtaoPass.depthTexture;
  sunRaymarchPass.uniforms.uCameraNear.value = camera.near;
  sunRaymarchPass.uniforms.uCameraFar.value = camera.far;
  sunRaymarchPass.uniforms.uAspect.value = width / Math.max(1, height);
  sunRaymarchPass.enabled = false;
  composer.addPass(sunRaymarchPass);

  // 5. 7-mip HDR bloom
  const bloomPass = new SevenMipBloomPass(rtW, rtH, {
    strength: DEFAULT_BLOOM_STRENGTH,
    radius: DEFAULT_BLOOM_RADIUS,
    threshold: DEFAULT_BLOOM_THRESHOLD,
    renderTargetType: rtColorType,
  });
  composer.addPass(bloomPass);

  // 6. Camera motion blur (runner-sharp exclusion)
  const motionBlurPass = new ShaderPass(CameraMotionBlurShader);
  motionBlurPass.uniforms.tDepth.value = gtaoPass.depthTexture;
  composer.addPass(motionBlurPass);

  // 7. Weather color grade
  const weatherGradePass = new ShaderPass(WeatherGradeShader);
  composer.addPass(weatherGradePass);

  // 8. Final tone mapping & sRGB output
  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // 9. Offscreen raw OutputPass snapshot (active ONLY when before/after compare slider is open)
  const copyBeforePass = new ColorGradeCopyBeforePass(rtW, rtH);
  composer.addPass(copyBeforePass);

  // 10. Post-tone-mapping 3D .cube LUT colour grade at 60% (instant procedural fallback -> async LUTCubeLoader)
  let currentLutTex: THREE.Data3DTexture = createBalancedGradeLutTexture(COLOR_GRADE_LUT_SIZE);
  const lutPass = new LUTPass({
    lut: currentLutTex,
    intensity: COLOR_GRADE_LUT_INTENSITY,
  });
  composer.addPass(lutPass);

  let disposed = false;
  const lutLoader = new LUTCubeLoader();
  lutLoader.load(
    COLOR_GRADE_LUT_URL,
    (loaded) => {
      if (disposed) {
        loaded.texture3D.dispose();
        return;
      }
      const prev = currentLutTex;
      currentLutTex = loaded.texture3D;
      lutPass.lut = currentLutTex;
      gradeLutLoadedFromFile = true;
      prev.dispose();
    },
    undefined,
    () => {
      // Keep synchronous matching fallback texture if offline or unavailable
    }
  );

  // 11. Post-LUT finishing pass: light vignette, very fine monochrome grain & Before/After split slider
  const colorGradeFinishPass = new ShaderPass(ColorGradeFinishShader);
  colorGradeFinishPass.uniforms.tBefore.value = copyBeforePass.target.texture;
  colorGradeFinishPass.uniforms.uResolution.value.set(rtW, rtH);
  colorGradeFinishPass.uniforms.uVignette.value = COLOR_GRADE_VIGNETTE_STRENGTH;
  colorGradeFinishPass.uniforms.uGrain.value = COLOR_GRADE_GRAIN_STRENGTH;
  colorGradeFinishPass.uniforms.uGradeEnabled.value = 1.0;
  colorGradeFinishPass.uniforms.uCompareActive.value = 0.0;
  colorGradeFinishPass.uniforms.uSplitX.value = COLOR_GRADE_DEFAULT_SPLIT;
  composer.addPass(colorGradeFinishPass);

  const syncGtaoMaterialParams = (isIndoors: boolean, radiusM: number, thicknessM: number) => {
    if (lastAppliedIsIndoors === isIndoors) return;
    lastAppliedIsIndoors = isIndoors;
    gtaoPass.updateGtaoMaterial({
      radius: radiusM,
      thickness: thicknessM,
    });
  };

  return {
    applyWeather: (blended: BlendedWeatherFrame, elapsed: number) => {
      // Keep bloom threshold strictly above linear white (1.02+) so only HDR bright parts bloom
      bloomPass.strength = Math.max(0.18, blended.bloomStrength * 1.65);
      bloomPass.radius = Math.max(0.55, Math.min(0.95, 0.35 + blended.bloomRadius));
      bloomPass.threshold = Math.max(1.02, blended.bloomThreshold);

      weatherGradePass.uniforms.uSaturation.value = blended.saturation;
      weatherGradePass.uniforms.uContrast.value = blended.contrast;
      // Vignette is applied strictly once after OutputPass + LUTPass in ColorGradeFinishPass
      weatherGradePass.uniforms.uVignette.value = 0.0;
      weatherGradePass.uniforms.uTint.value.set(
        blended.colorTint[0],
        blended.colorTint[1],
        blended.colorTint[2]
      );
      weatherGradePass.uniforms.uRainMist.value = blended.rainMistIntensity;
      weatherGradePass.uniforms.uLightning.value = blended.lightningFlash;
      weatherGradePass.uniforms.uTime.value = elapsed;
      colorGradeFinishPass.uniforms.uTime.value = elapsed;
    },
    applySunLight: (input: SunLightRaymarchInput) => {
      const { proj, strength, warmHex } = updateSunState(input);
      sunRaymarchPass.uniforms.uSunScreenPos.value.set(proj.u, proj.v);
      sunRaymarchPass.uniforms.uSunColor.value.setHex(warmHex);
      sunRaymarchPass.uniforms.uStrength.value = strength;
      sunRaymarchPass.uniforms.uCameraNear.value = camera.near;
      sunRaymarchPass.uniforms.uCameraFar.value = camera.far;
    },
    applyMotionBlur: (input: CameraMotionBlurInput) => {
      const { shutterScale } = updateMotionCameraState(input);
      motionBlurPass.uniforms.uInvViewProj.value.copy(invViewProj);
      motionBlurPass.uniforms.uPrevViewProj.value.copy(prevViewProj);
      motionBlurPass.uniforms.uShutterScale.value = shutterScale;
      motionBlurPass.uniforms.uRunnerStart.value.set(
        input.runner.feetX,
        input.runner.feetY,
        input.runner.feetZ
      );
      motionBlurPass.uniforms.uRunnerEnd.value.set(
        input.runner.feetX,
        input.runner.feetY + input.runner.heightM,
        input.runner.feetZ
      );
      motionBlurPass.uniforms.uRunnerInnerRadius.value = input.runner.innerRadiusM;
      motionBlurPass.uniforms.uRunnerOuterRadius.value = input.runner.outerRadiusM;
      commitPrevCameraState();
    },
    applyAmbientOcclusion: (input: AmbientOcclusionInput) => {
      const { radiusM, thicknessM } = updateAoState(input);
      syncGtaoMaterialParams(input.isIndoors, radiusM, thicknessM);
      gtaoCompositePass.uniforms.uAoEnabled.value = aoEnabled ? 1.0 : 0.0;
      gtaoCompositePass.uniforms.uDebugOnlyAo.value = aoDebugOnly ? 1.0 : 0.0;
    },
    applyVolumetricLight: (input: VolumetricLightInput) => {
      if (typeof input.enabled === 'boolean') softVolEnabled = input.enabled;
      if (typeof input.intensity === 'number') softVolIntensity = input.intensity;
      volumetricPass?.update(input);
    },
    toggleVolumetricLight: () => {
      softVolEnabled = !softVolEnabled;
      volumetricPass?.setUserEnabled(softVolEnabled);
      return softVolEnabled;
    },
    setVolumetricLight: (opts) => {
      if (typeof opts.enabled === 'boolean') {
        softVolEnabled = opts.enabled;
        volumetricPass?.setUserEnabled(opts.enabled);
      }
      if (typeof opts.intensity === 'number') {
        softVolIntensity = opts.intensity;
        volumetricPass?.setIntensity(opts.intensity);
      }
      return volumetricPass ? volumetricPass.getStats(true) : makeDisabledVolStats();
    },
    toggleColorGradeCompare: () => {
      gradeCompareActive = !gradeCompareActive;
      copyBeforePass.active = gradeCompareActive;
      colorGradeFinishPass.uniforms.uCompareActive.value = gradeCompareActive ? 1.0 : 0.0;
      return gradeCompareActive;
    },
    setColorGradeCompare: (opts) => {
      if (typeof opts.active === 'boolean') {
        gradeCompareActive = opts.active;
        copyBeforePass.active = gradeCompareActive;
        colorGradeFinishPass.uniforms.uCompareActive.value = gradeCompareActive ? 1.0 : 0.0;
      }
      if (typeof opts.split === 'number' && Number.isFinite(opts.split)) {
        gradeCompareSplit = Math.max(0, Math.min(1, opts.split));
        colorGradeFinishPass.uniforms.uSplitX.value = gradeCompareSplit;
      }
      if (typeof opts.enabled === 'boolean') {
        gradeEnabled = opts.enabled;
        lutPass.intensity = gradeEnabled ? gradeLutIntensity : 0.0;
        colorGradeFinishPass.uniforms.uGradeEnabled.value = gradeEnabled ? 1.0 : 0.0;
      }
      if (typeof opts.lutIntensity === 'number' && Number.isFinite(opts.lutIntensity)) {
        gradeLutIntensity = Math.max(0, Math.min(1, opts.lutIntensity));
        lutPass.intensity = gradeEnabled ? gradeLutIntensity : 0.0;
      }
      return makeColorGradeStats(true);
    },
    getColorGradeStats: () => makeColorGradeStats(true),
    toggleAoDebugView: () => {
      applyAoModeInternal(aoDebugOnly ? 'on' : 'ao_only');
      gtaoCompositePass.uniforms.uAoEnabled.value = aoEnabled ? 1.0 : 0.0;
      gtaoCompositePass.uniforms.uDebugOnlyAo.value = aoDebugOnly ? 1.0 : 0.0;
      return aoDebugOnly;
    },
    setAoViewMode: (mode: GtaoViewMode) => {
      applyAoModeInternal(mode);
      gtaoCompositePass.uniforms.uAoEnabled.value = aoEnabled ? 1.0 : 0.0;
      gtaoCompositePass.uniforms.uDebugOnlyAo.value = aoDebugOnly ? 1.0 : 0.0;
      return { ...lastAoStats };
    },
    getGtaoStats: () => ({ ...lastAoStats }),
    getVolumetricLightStats: () =>
      volumetricPass ? volumetricPass.getStats(true) : makeDisabledVolStats(),
    getSunRaymarchStats: () => ({ ...lastSunStats, activeOnGpu: false }),
    getBloomStats: () => ({
      activeOnGpu: bloomPass.enabled,
      mipCount: bloomPass.mipCount,
      strength: Number(bloomPass.strength.toFixed(3)),
      radius: Number(bloomPass.radius.toFixed(3)),
      threshold: Number(bloomPass.threshold.toFixed(3)),
      mipSizes: bloomPass.getMipDimensions(),
    }),
    getMotionBlurStats: () => ({ ...lastMotionStats }),
    render: (enablePostProcessing: boolean) => {
      const motionBlurActive = motionBlurPass.uniforms.uShutterScale.value > 0.001;
      const wantAo = aoEnabled || aoDebugOnly;
      const volActive = Boolean(volumetricPass && volumetricPass.isUserEnabled());

      if (aoDebugOnly) {
        // Pure black-and-white AO pass alone through OutputPass
        gtaoPass.enabled = true;
        gtaoCompositePass.enabled = true;
        gtaoCompositePass.uniforms.uDebugOnlyAo.value = 1.0;
        if (volumetricPass) volumetricPass.enabled = false;
        sunRaymarchPass.enabled = false;
        bloomPass.enabled = false;
        motionBlurPass.enabled = false;
        weatherGradePass.enabled = false;
        copyBeforePass.active = false;
        lutPass.enabled = false;
        colorGradeFinishPass.enabled = false;
        composer.render();
        return;
      }

      if (enablePostProcessing || motionBlurActive || wantAo || volActive || gradeCompareActive) {
        gtaoPass.enabled = wantAo;
        gtaoCompositePass.enabled = wantAo;
        gtaoCompositePass.uniforms.uAoEnabled.value = aoEnabled ? 1.0 : 0.0;
        gtaoCompositePass.uniforms.uDebugOnlyAo.value = 0.0;
        if (volumetricPass) volumetricPass.enabled = volActive;
        sunRaymarchPass.enabled = false;
        bloomPass.enabled = enablePostProcessing;
        motionBlurPass.enabled = motionBlurActive;
        weatherGradePass.enabled = enablePostProcessing;
        copyBeforePass.active = gradeCompareActive;
        lutPass.enabled = enablePostProcessing || gradeCompareActive;
        lutPass.intensity = gradeEnabled ? gradeLutIntensity : 0.0;
        colorGradeFinishPass.enabled = enablePostProcessing || gradeCompareActive;
        colorGradeFinishPass.uniforms.uGradeEnabled.value = gradeEnabled ? 1.0 : 0.0;
        colorGradeFinishPass.uniforms.uCompareActive.value = gradeCompareActive ? 1.0 : 0.0;
        colorGradeFinishPass.uniforms.uSplitX.value = gradeCompareSplit;
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    },
    resize: (w: number, h: number) => {
      const pr = renderer.getPixelRatio();
      const targetW = Math.max(1, Math.floor(w * pr));
      const targetH = Math.max(1, Math.floor(h * pr));
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      bloomPass.setSize(targetW, targetH);
      volumetricPass?.setSize(targetW, targetH);
      volumetricPass?.setDepthTexture(gtaoPass.depthTexture);
      copyBeforePass.setSize(targetW, targetH);
      colorGradeFinishPass.uniforms.tBefore.value = copyBeforePass.target.texture;
      colorGradeFinishPass.uniforms.uResolution.value.set(targetW, targetH);
      gtaoCompositePass.uniforms.tGtao.value = gtaoPass.gtaoMap;
      gtaoCompositePass.uniforms.tDepth.value = gtaoPass.depthTexture;
      sunRaymarchPass.uniforms.tDepth.value = gtaoPass.depthTexture;
      motionBlurPass.uniforms.tDepth.value = gtaoPass.depthTexture;
      sunRaymarchPass.uniforms.uAspect.value = w / Math.max(1, h);
    },
    dispose: () => {
      disposed = true;
      renderPass.dispose?.();
      gtaoPass.gtaoMaterial.dispose();
      gtaoPass.blendMaterial.dispose();
      gtaoPass.dispose();
      gtaoCompositePass.dispose();
      volumetricPass?.dispose();
      sunRaymarchPass.dispose();
      bloomPass.dispose();
      motionBlurPass.dispose();
      weatherGradePass.dispose();
      outputPass.dispose();
      copyBeforePass.dispose();
      lutPass.dispose();
      currentLutTex.dispose();
      colorGradeFinishPass.dispose();
      composerTarget.dispose();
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
