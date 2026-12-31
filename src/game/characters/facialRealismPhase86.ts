import * as THREE from 'three';

// ============================================================================
// PHASE 86 — ADVANCED HUMAN FACIAL REALISM & EXPRESSION SYSTEM
// Reusable 12-expression blend system (+ legacy dialogue aliases), subtle
// ocular micro-saccades & eyelid follow, procedural NPC facial structure
// variation, distance-based Facial LOD, and hero cast identity locks.
// ============================================================================

export const EXTENDED_FACIAL_MORPH_NAMES = [
  'blink',
  'jawOpen',
  'smile',
  'concern',
  'surprised',
  'angry',
  'browTalk',
  'frown',
  'cheekRaise',
] as const;

export type ExtendedFacialMorphName = (typeof EXTENDED_FACIAL_MORPH_NAMES)[number];

export const PHASE86_CORE_EXPRESSIONS = [
  'neutral',
  'happy',
  'sad',
  'angry',
  'surprised',
  'confused',
  'worried',
  'curious',
  'tired',
  'excited',
  'disappointed',
  'concentrating',
] as const;

export type Phase86CoreExpression = (typeof PHASE86_CORE_EXPRESSIONS)[number];

export type LegacyFacialExpressionAlias =
  | 'serious'
  | 'concerned'
  | 'talking'
  | 'listening';

export type UnifiedFacialExpressionState =
  | Phase86CoreExpression
  | LegacyFacialExpressionAlias;

export type FacialLodTier = 'near' | 'medium' | 'far' | 'very_far';

export interface FacialExpressionTargetWeights {
  blinkBias: number;
  jawOpen: number;
  smile: number;
  concern: number;
  surprised: number;
  angry: number;
  browTalk: number;
  frown: number;
  cheekRaise: number;
  browAsymmetry: number; // -1..1 subtle one-brow lift for confused/curious
  headTiltZ: number; // subtle roll in radians
  headPitchBias: number;
}

export const FACIAL_EXPRESSION_PRESETS: Record<
  UnifiedFacialExpressionState,
  FacialExpressionTargetWeights
> = {
  neutral: {
    blinkBias: 0,
    jawOpen: 0,
    smile: 0.08,
    concern: 0,
    surprised: 0,
    angry: 0,
    browTalk: 0,
    frown: 0,
    cheekRaise: 0.04,
    browAsymmetry: 0,
    headTiltZ: 0,
    headPitchBias: 0,
  },
  happy: {
    blinkBias: 0,
    jawOpen: 0.06,
    smile: 0.82,
    concern: 0,
    surprised: 0,
    angry: 0,
    browTalk: 0.14,
    frown: 0,
    cheekRaise: 0.68,
    browAsymmetry: 0,
    headTiltZ: 0.025,
    headPitchBias: -0.02,
  },
  sad: {
    blinkBias: 0.16,
    jawOpen: 0,
    smile: 0,
    concern: 0.62,
    surprised: 0,
    angry: 0,
    browTalk: 0,
    frown: 0.78,
    cheekRaise: 0,
    browAsymmetry: 0,
    headTiltZ: -0.03,
    headPitchBias: 0.07,
  },
  angry: {
    blinkBias: 0.08,
    jawOpen: 0.08,
    smile: 0,
    concern: 0.1,
    surprised: 0,
    angry: 0.85,
    browTalk: 0,
    frown: 0.56,
    cheekRaise: 0.18,
    browAsymmetry: 0,
    headTiltZ: 0,
    headPitchBias: 0.04,
  },
  surprised: {
    blinkBias: 0,
    jawOpen: 0.42,
    smile: 0.05,
    concern: 0,
    surprised: 0.9,
    angry: 0,
    browTalk: 0.35,
    frown: 0,
    cheekRaise: 0.1,
    browAsymmetry: 0,
    headTiltZ: 0,
    headPitchBias: -0.05,
  },
  confused: {
    blinkBias: 0.05,
    jawOpen: 0.04,
    smile: 0,
    concern: 0.38,
    surprised: 0.18,
    angry: 0.12,
    browTalk: 0.25,
    frown: 0.22,
    cheekRaise: 0,
    browAsymmetry: 0.75,
    headTiltZ: 0.09,
    headPitchBias: -0.02,
  },
  worried: {
    blinkBias: 0.12,
    jawOpen: 0.02,
    smile: 0,
    concern: 0.78,
    surprised: 0.06,
    angry: 0,
    browTalk: 0.12,
    frown: 0.52,
    cheekRaise: 0,
    browAsymmetry: -0.15,
    headTiltZ: -0.04,
    headPitchBias: 0.04,
  },
  curious: {
    blinkBias: 0,
    jawOpen: 0.05,
    smile: 0.24,
    concern: 0.08,
    surprised: 0.22,
    angry: 0,
    browTalk: 0.46,
    frown: 0,
    cheekRaise: 0.18,
    browAsymmetry: 0.42,
    headTiltZ: 0.075,
    headPitchBias: -0.03,
  },
  tired: {
    blinkBias: 0.42,
    jawOpen: 0.05,
    smile: 0,
    concern: 0.28,
    surprised: 0,
    angry: 0,
    browTalk: 0,
    frown: 0.32,
    cheekRaise: 0,
    browAsymmetry: 0,
    headTiltZ: -0.03,
    headPitchBias: 0.08,
  },
  excited: {
    blinkBias: 0,
    jawOpen: 0.22,
    smile: 0.92,
    concern: 0,
    surprised: 0.45,
    angry: 0,
    browTalk: 0.42,
    frown: 0,
    cheekRaise: 0.82,
    browAsymmetry: 0,
    headTiltZ: 0.03,
    headPitchBias: -0.04,
  },
  disappointed: {
    blinkBias: 0.22,
    jawOpen: 0,
    smile: 0,
    concern: 0.48,
    surprised: 0,
    angry: 0.14,
    browTalk: 0,
    frown: 0.68,
    cheekRaise: 0,
    browAsymmetry: 0,
    headTiltZ: -0.05,
    headPitchBias: 0.06,
  },
  concentrating: {
    blinkBias: 0.14,
    jawOpen: 0,
    smile: 0.02,
    concern: 0.24,
    surprised: 0,
    angry: 0.26,
    browTalk: 0,
    frown: 0.14,
    cheekRaise: 0.22,
    browAsymmetry: 0.12,
    headTiltZ: 0.02,
    headPitchBias: 0.03,
  },
  // Backwards-compatible aliases used by Phases 36–85
  serious: {
    blinkBias: 0.08,
    jawOpen: 0,
    smile: 0.02,
    concern: 0.42,
    surprised: 0,
    angry: 0.22,
    browTalk: 0,
    frown: 0.2,
    cheekRaise: 0.1,
    browAsymmetry: 0,
    headTiltZ: 0,
    headPitchBias: 0.02,
  },
  concerned: {
    blinkBias: 0.1,
    jawOpen: 0.02,
    smile: 0,
    concern: 0.72,
    surprised: 0,
    angry: 0,
    browTalk: 0.08,
    frown: 0.46,
    cheekRaise: 0,
    browAsymmetry: 0,
    headTiltZ: -0.03,
    headPitchBias: 0.04,
  },
  talking: {
    blinkBias: 0,
    jawOpen: 0.25,
    smile: 0.22,
    concern: 0,
    surprised: 0,
    angry: 0,
    browTalk: 0.3,
    frown: 0,
    cheekRaise: 0.2,
    browAsymmetry: 0.1,
    headTiltZ: 0.015,
    headPitchBias: 0,
  },
  listening: {
    blinkBias: 0,
    jawOpen: 0,
    smile: 0.26,
    concern: 0.05,
    surprised: 0,
    angry: 0,
    browTalk: 0.16,
    frown: 0,
    cheekRaise: 0.22,
    browAsymmetry: 0.12,
    headTiltZ: 0.04,
    headPitchBias: 0.02,
  },
};

export interface ProceduralFacialStructureVariation {
  foreheadHeight: number; // -0.08 .. +0.10
  templeWidth: number; // -0.06 .. +0.08
  cheekboneProminence: number; // -0.10 .. +0.16
  eyeSpacingOffset: number; // -0.004 .. +0.005 m
  eyebrowThickness: number; // 0.75 .. 1.35
  eyebrowArch: number; // -0.004 .. +0.006 m
  noseLength: number; // -0.14 .. +0.16
  noseBridgeWidth: number; // 0.80 .. 1.25
  lipFullness: number; // -0.10 .. +0.18
  jawWidth: number; // -0.14 .. +0.16
  chinProminence: number; // -0.06 .. +0.12
  earScale: number; // 0.88 .. 1.14
  hairlineRecession: number; // 0 .. 0.028 m
}

export const DEFAULT_FACIAL_STRUCTURE: ProceduralFacialStructureVariation = {
  foreheadHeight: 0,
  templeWidth: 0,
  cheekboneProminence: 0.02,
  eyeSpacingOffset: 0,
  eyebrowThickness: 1.0,
  eyebrowArch: 0.001,
  noseLength: 0,
  noseBridgeWidth: 1.0,
  lipFullness: 0.02,
  jawWidth: 0,
  chinProminence: 0.02,
  earScale: 1.0,
  hairlineRecession: 0,
};

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function hashSigned01(seed: number, shift: number): number {
  const mixed = Math.imul((seed ^ (shift * 0x9e3779b9)) >>> 0, 0x85ebca6b) >>> 0;
  return ((mixed >>> 8) & 0xffff) / 0xffff;
}

/**
 * Generates deterministic, restrained human facial proportions across NPCs while
 * strictly preserving Phoenix Carter, Celeste Morgan, and main story cast specs.
 */
export function deriveProceduralFacialStructure(params: {
  id: string;
  isFemale: boolean;
  jawWidth?: number;
  cheekFullness?: number;
  noseLength?: number;
  lipFullness?: number;
  browStrength?: number;
  hairStyle?: string;
}): ProceduralFacialStructureVariation {
  if (params.id === 'phoenix_carter') {
    return {
      foreheadHeight: 0.02,
      templeWidth: 0.03,
      cheekboneProminence: 0.06,
      eyeSpacingOffset: 0.0005,
      eyebrowThickness: 1.12,
      eyebrowArch: 0.0015,
      noseLength: params.noseLength ?? 0.04,
      noseBridgeWidth: 1.04,
      lipFullness: params.lipFullness ?? 0.02,
      jawWidth: params.jawWidth ?? 0.08,
      chinProminence: 0.08,
      earScale: 1.0,
      hairlineRecession: 0.001,
    };
  }
  if (params.id === 'celeste_morgan') {
    return {
      foreheadHeight: 0.03,
      templeWidth: -0.02,
      cheekboneProminence: 0.09,
      eyeSpacingOffset: 0.0,
      eyebrowThickness: 0.88,
      eyebrowArch: 0.003,
      noseLength: params.noseLength ?? -0.02,
      noseBridgeWidth: 0.9,
      lipFullness: params.lipFullness ?? 0.1,
      jawWidth: params.jawWidth ?? -0.06,
      chinProminence: 0.01,
      earScale: 0.94,
      hairlineRecession: 0,
    };
  }

  const s = hashSeed(params.id);
  const f = (shift: number, min: number, max: number) =>
    min + hashSigned01(s, shift) * (max - min);

  return {
    foreheadHeight: f(1, -0.05, 0.07),
    templeWidth: f(2, -0.04, 0.05),
    cheekboneProminence: params.cheekFullness ?? f(3, -0.06, 0.13),
    eyeSpacingOffset: f(4, -0.0028, 0.0032),
    eyebrowThickness: params.isFemale ? f(5, 0.78, 1.06) : f(5, 0.95, 1.32),
    eyebrowArch: params.isFemale ? f(6, 0.0015, 0.0048) : f(6, -0.0015, 0.0025),
    noseLength: params.noseLength ?? f(7, -0.1, 0.13),
    noseBridgeWidth: params.isFemale ? f(8, 0.84, 1.08) : f(8, 0.94, 1.2),
    lipFullness: params.lipFullness ?? f(9, -0.05, 0.15),
    jawWidth: params.jawWidth ?? f(10, -0.1, 0.13),
    chinProminence: f(11, -0.04, 0.1),
    earScale: f(12, 0.91, 1.11),
    hairlineRecession:
      params.hairStyle === 'receding_senior' ? 0.022 : f(13, 0, 0.012),
  };
}

/**
 * Resolves facial realism LOD tier based on camera/player distance so distant
 * NPCs do not evaluate 9-morph + saccade updates every frame.
 */
export function resolveFacialLodTier(distanceMeters: number): FacialLodTier {
  if (distanceMeters < 18) return 'near';
  if (distanceMeters < 48) return 'medium';
  if (distanceMeters < 110) return 'far';
  return 'very_far';
}

export interface EyeSaccadeState {
  saccadeYaw: number;
  saccadePitch: number;
  targetYaw: number;
  targetPitch: number;
  nextShiftTimer: number;
}

export function createEyeSaccadeState(seed = 1): EyeSaccadeState {
  return {
    saccadeYaw: 0,
    saccadePitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    nextShiftTimer: 0.9 + (seed % 7) * 0.25,
  };
}

/**
 * Steps natural subtle human ocular micro-saccades (quick darts every 1.1–3.2s)
 * so eyeballs look alive during conversation and idle rather than painted on.
 */
export function stepEyeSaccadeState(
  state: EyeSaccadeState,
  dt: number,
  elapsed: number,
  lod: FacialLodTier,
  isTalkingOrListening: boolean
): void {
  if (lod !== 'near') {
    state.saccadeYaw = THREE.MathUtils.damp(state.saccadeYaw, 0, 8, dt);
    state.saccadePitch = THREE.MathUtils.damp(state.saccadePitch, 0, 8, dt);
    return;
  }

  state.nextShiftTimer -= dt;
  if (state.nextShiftTimer <= 0) {
    const h1 = Math.sin(elapsed * 19.31 + state.targetYaw * 11.7);
    const h2 = Math.cos(elapsed * 13.73 + state.targetPitch * 9.3);
    const spread = isTalkingOrListening ? 0.065 : 0.095;
    state.targetYaw = h1 * spread;
    state.targetPitch = h2 * (spread * 0.55);
    state.nextShiftTimer = isTalkingOrListening
      ? 0.85 + Math.abs(h1) * 1.35
      : 1.45 + Math.abs(h2) * 2.1;
  }

  // Human eye saccades snap rapidly (~40 rad/s damping)
  state.saccadeYaw = THREE.MathUtils.damp(state.saccadeYaw, state.targetYaw, 28, dt);
  state.saccadePitch = THREE.MathUtils.damp(state.saccadePitch, state.targetPitch, 28, dt);
}

/**
 * Computes full target facial morph + subtle brow/jaw/head curves for any Phase 86
 * expression state blended with speech and natural blinking.
 */
export function computeFacialExpressionTargets(params: {
  expression?: UnifiedFacialExpressionState;
  isTalking?: boolean;
  isListening?: boolean;
  elapsed: number;
  blinkWave: number;
  lod: FacialLodTier;
}): {
  morphs: Record<ExtendedFacialMorphName, number>;
  headTiltZ: number;
  headPitchBias: number;
  browAsymmetry: number;
} {
  const expr: UnifiedFacialExpressionState = params.isTalking
    ? params.expression && params.expression !== 'neutral'
      ? params.expression
      : 'talking'
    : params.isListening && (!params.expression || params.expression === 'neutral')
    ? 'listening'
    : params.expression ?? 'neutral';

  const preset =
    FACIAL_EXPRESSION_PRESETS[expr] ?? FACIAL_EXPRESSION_PRESETS.neutral;

  const talkWave = params.isTalking
    ? Math.max(
        0,
        Math.sin(params.elapsed * 14.5) * 0.45 +
          Math.sin(params.elapsed * 23.0) * 0.25 +
          0.28
      )
    : 0;

  const browTalkWave = params.isTalking
    ? Math.max(preset.browTalk, Math.sin(params.elapsed * 3.1) * 0.42 + 0.12)
    : preset.browTalk;

  const blink =
    params.lod === 'far' || params.lod === 'very_far'
      ? preset.blinkBias
      : Math.max(preset.blinkBias, params.blinkWave);

  const smile =
    params.isTalking && preset.smile < 0.18 ? 0.18 : preset.smile;

  return {
    morphs: {
      blink: THREE.MathUtils.clamp(blink, 0, 1),
      jawOpen: THREE.MathUtils.clamp(Math.max(preset.jawOpen, talkWave), 0, 1),
      smile: THREE.MathUtils.clamp(smile, 0, 1),
      concern: THREE.MathUtils.clamp(preset.concern, 0, 1),
      surprised: THREE.MathUtils.clamp(preset.surprised, 0, 1),
      angry: THREE.MathUtils.clamp(preset.angry, 0, 1),
      browTalk: THREE.MathUtils.clamp(browTalkWave, 0, 1),
      frown: THREE.MathUtils.clamp(preset.frown, 0, 1),
      cheekRaise: THREE.MathUtils.clamp(preset.cheekRaise, 0, 1),
    },
    headTiltZ: preset.headTiltZ,
    headPitchBias: preset.headPitchBias,
    browAsymmetry: preset.browAsymmetry,
  };
}
