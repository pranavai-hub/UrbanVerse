import { GraphicsPreset } from '../../types/game';
import { QualityProfile, resolveQualityProfile } from './PerformanceManager';

export type ExtendedGraphicsPreset = GraphicsPreset | 'Custom';
export type DeviceFormFactor = 'phone' | 'tablet' | 'laptop' | 'desktop';

export interface DeviceCapabilitySnapshot {
  formFactor: DeviceFormFactor;
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  hasTouchInput: boolean;
  hasFinePointer: boolean;
  hasKeyboardMouseHint: boolean;
  supportsGamepadApi: boolean;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  webglVersion: 0 | 1 | 2;
  maxTextureSize: number;
  isSoftwareRenderer: boolean;
  recommendedPreset: GraphicsPreset;
  testedBrowserEnvironment: string;
}

export interface ExtendedQualityProfile extends QualityProfile {
  extendedPreset: ExtendedGraphicsPreset;
  reflectionTier: 'off' | 'bucket_static' | 'bucket_dynamic';
  waterQuality: 'low' | 'medium' | 'high';
  cloudStrataEnabled: 1 | 2 | 3;
  vegetationLodScale: number;
  antialiasEnabled: boolean;
  aoEnabled: boolean;
  textureQualityScale: number;
}

/**
 * PHASE 82 — Feature-based hardware & browser capability detector.
 * Uses screen size, pointer granularity, touch points, WebGL caps, hardwareConcurrency,
 * deviceMemory, and gamepad support — never relying solely on user-agent strings.
 */
export function detectDeviceCapabilities(overrides?: {
  rendererString?: string;
  maxTextureSize?: number;
  webglVersion?: 0 | 1 | 2;
  viewportWidth?: number;
  viewportHeight?: number;
  devicePixelRatio?: number;
  maxTouchPoints?: number;
  hasFinePointer?: boolean;
  hardwareConcurrency?: number | null;
  deviceMemoryGb?: number | null;
}): DeviceCapabilitySnapshot {
  const isBrowser = typeof window !== 'undefined';
  const viewportWidth = overrides?.viewportWidth ?? (isBrowser ? window.innerWidth : 1280);
  const viewportHeight = overrides?.viewportHeight ?? (isBrowser ? window.innerHeight : 720);
  const devicePixelRatio = overrides?.devicePixelRatio ?? (isBrowser ? window.devicePixelRatio || 1 : 1);
  const maxTouchPoints =
    overrides?.maxTouchPoints ??
    (typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0);
  const hasTouchInput = maxTouchPoints > 0 || (isBrowser && 'ontouchstart' in window);

  let hasFinePointer = overrides?.hasFinePointer ?? !hasTouchInput;
  if (overrides?.hasFinePointer === undefined && isBrowser && typeof window.matchMedia === 'function') {
    hasFinePointer = window.matchMedia('(pointer: fine)').matches;
  }

  const hasKeyboardMouseHint = hasFinePointer || viewportWidth >= 1024;
  const supportsGamepadApi =
    typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function';

  const hwRaw =
    overrides?.hardwareConcurrency !== undefined
      ? overrides.hardwareConcurrency
      : typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : null;
  const memRaw =
    overrides?.deviceMemoryGb !== undefined
      ? overrides.deviceMemoryGb
      : typeof navigator !== 'undefined' &&
        typeof (navigator as unknown as { deviceMemory?: number }).deviceMemory === 'number'
      ? (navigator as unknown as { deviceMemory: number }).deviceMemory
      : null;

  const rendererLower = (overrides?.rendererString || '').toLowerCase();
  const isSoftwareRenderer =
    rendererLower.includes('swiftshader') ||
    rendererLower.includes('llvmpipe') ||
    rendererLower.includes('software');

  const webglVersion: 0 | 1 | 2 =
    overrides?.webglVersion !== undefined
      ? overrides.webglVersion
      : isBrowser
      ? 2
      : 0;
  const maxTextureSize = overrides?.maxTextureSize ?? (isSoftwareRenderer ? 4096 : 8192);

  const shortSide = Math.min(viewportWidth, viewportHeight);
  let formFactor: DeviceFormFactor;
  if (hasTouchInput && shortSide < 600) {
    formFactor = 'phone';
  } else if (hasTouchInput && viewportWidth < 1180) {
    formFactor = 'tablet';
  } else if (viewportWidth >= 1440 && (hwRaw === null || hwRaw >= 8) && !hasTouchInput) {
    formFactor = 'desktop';
  } else {
    formFactor = 'laptop';
  }

  let recommendedPreset: GraphicsPreset = 'High';
  if (isSoftwareRenderer || (memRaw !== null && memRaw <= 2) || (hwRaw !== null && hwRaw <= 2)) {
    recommendedPreset = 'Low';
  } else if (formFactor === 'phone' || (memRaw !== null && memRaw <= 4) || maxTextureSize < 4096) {
    recommendedPreset = 'Medium';
  } else if (
    formFactor === 'desktop' &&
    !isSoftwareRenderer &&
    (hwRaw === null || hwRaw >= 8) &&
    (memRaw === null || memRaw >= 8) &&
    webglVersion === 2
  ) {
    recommendedPreset = 'Ultra';
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'node-headless';
  const testedBrowserEnvironment = isSoftwareRenderer
    ? 'Chromium / Software WebGL (SwiftShader)'
    : ua.includes('Firefox')
    ? 'Firefox'
    : ua.includes('Edg/')
    ? 'Microsoft Edge'
    : ua.includes('Chrome')
    ? 'Chromium / Chrome'
    : 'Node/Unknown';

  return {
    formFactor,
    viewportWidth,
    viewportHeight,
    devicePixelRatio: Number(devicePixelRatio.toFixed(2)),
    hasTouchInput,
    hasFinePointer,
    hasKeyboardMouseHint,
    supportsGamepadApi,
    hardwareConcurrency: hwRaw,
    deviceMemoryGb: memRaw,
    webglVersion,
    maxTextureSize,
    isSoftwareRenderer,
    recommendedPreset,
    testedBrowserEnvironment,
  };
}

/**
 * Resolves all 5 quality tiers (Low, Medium, High, Ultra, Custom) while preserving
 * full compatibility with existing PerformanceManager and Cloud Save rules.
 */
export function resolveExtendedQualityProfile(
  preset: ExtendedGraphicsPreset,
  isSoftwareGl: boolean,
  isMobileDevice: boolean,
  customOverrides?: Partial<ExtendedQualityProfile>
): ExtendedQualityProfile {
  const basePreset: GraphicsPreset = preset === 'Custom' ? 'High' : preset;
  const base = resolveQualityProfile(basePreset, isSoftwareGl, isMobileDevice);

  const defaults: ExtendedQualityProfile = {
    ...base,
    extendedPreset: preset,
    reflectionTier:
      basePreset === 'Low' || isSoftwareGl
        ? 'off'
        : basePreset === 'Ultra'
        ? 'bucket_dynamic'
        : 'bucket_static',
    waterQuality:
      isSoftwareGl || basePreset === 'Low'
        ? 'low'
        : basePreset === 'Medium' || isMobileDevice
        ? 'medium'
        : 'high',
    cloudStrataEnabled: basePreset === 'Low' || isSoftwareGl ? 2 : 3,
    vegetationLodScale:
      basePreset === 'Low' ? 0.65 : basePreset === 'Medium' ? 0.85 : basePreset === 'Ultra' ? 1.25 : 1.0,
    antialiasEnabled: !isSoftwareGl && basePreset !== 'Low',
    aoEnabled: !isSoftwareGl && !isMobileDevice && basePreset === 'Ultra',
    textureQualityScale:
      basePreset === 'Low' ? 0.5 : basePreset === 'Medium' ? 0.75 : basePreset === 'Ultra' ? 1.0 : 0.9,
  };

  if (preset === 'Custom' && customOverrides) {
    return {
      ...defaults,
      ...customOverrides,
      extendedPreset: 'Custom',
    };
  }
  return defaults;
}

/**
 * Maps extended presets (including 'Custom') to Firestore-rule-allowed presets
 * so Cloud Save never fails schema validation.
 */
export function mapPresetToCloudPreset(preset: ExtendedGraphicsPreset): GraphicsPreset {
  if (preset === 'Low' || preset === 'Medium' || preset === 'High' || preset === 'Ultra') {
    return preset;
  }
  return 'High';
}

/**
 * Hysteresis-guarded adaptive quality governor that prevents rapid preset oscillation
 * while safely lowering distant rendering load if sustained FPS falls below threshold.
 */
export class AdaptiveQualityGovernor {
  private currentPreset: GraphicsPreset;
  private lowFpsAccumSec = 0;
  private highFpsAccumSec = 0;
  private cooldownSec = 0;
  private adjustmentCount = 0;

  constructor(initialPreset: GraphicsPreset) {
    this.currentPreset = initialPreset;
  }

  public getCurrentPreset(): GraphicsPreset {
    return this.currentPreset;
  }

  public getAdjustmentCount(): number {
    return this.adjustmentCount;
  }

  public sample(avgFps: number, dtSec: number): { changed: boolean; preset: GraphicsPreset } {
    if (!Number.isFinite(avgFps) || avgFps <= 0 || dtSec <= 0) {
      return { changed: false, preset: this.currentPreset };
    }
    this.cooldownSec = Math.max(0, this.cooldownSec - dtSec);
    if (this.cooldownSec > 0) {
      return { changed: false, preset: this.currentPreset };
    }

    if (avgFps < 26) {
      this.lowFpsAccumSec += dtSec;
      this.highFpsAccumSec = 0;
      if (this.lowFpsAccumSec >= 4.0) {
        const order: GraphicsPreset[] = ['Low', 'Medium', 'High', 'Ultra'];
        const idx = order.indexOf(this.currentPreset);
        if (idx > 0) {
          this.currentPreset = order[idx - 1];
          this.lowFpsAccumSec = 0;
          this.cooldownSec = 8.0;
          this.adjustmentCount++;
          return { changed: true, preset: this.currentPreset };
        }
      }
    } else if (avgFps > 54) {
      this.highFpsAccumSec += dtSec;
      this.lowFpsAccumSec = 0;
      if (this.highFpsAccumSec >= 10.0) {
        const order: GraphicsPreset[] = ['Low', 'Medium', 'High', 'Ultra'];
        const idx = order.indexOf(this.currentPreset);
        if (idx >= 0 && idx < order.length - 1) {
          this.currentPreset = order[idx + 1];
          this.highFpsAccumSec = 0;
          this.cooldownSec = 10.0;
          this.adjustmentCount++;
          return { changed: true, preset: this.currentPreset };
        }
      }
    } else {
      this.lowFpsAccumSec = Math.max(0, this.lowFpsAccumSec - dtSec * 0.5);
      this.highFpsAccumSec = Math.max(0, this.highFpsAccumSec - dtSec * 0.5);
    }

    return { changed: false, preset: this.currentPreset };
  }
}
