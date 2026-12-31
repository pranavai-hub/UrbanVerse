import * as THREE from 'three';

// ============================================================================
// PHASE 88 — ADVANCED HAIR, HAIRSTYLES & DYNAMIC HAIR PHYSICS
// 12 reusable multi-layer hairstyles, 8 saturation-controlled natural hair
// colors, hero identity locks (Phoenix & Celeste), distance-based Hair LOD,
// and wind-coupled spring-damper physics with head/shoulder collision bounds.
// ============================================================================

export type ExtendedHairStyleId =
  | 'short_textured'
  | 'sleek_ponytail'
  | 'side_part'
  | 'curly_crop'
  | 'bob_cut'
  | 'buzz_fade'
  | 'wavy_shoulder'
  | 'bun_updo'
  | 'receding_senior'
  | 'long_layered'
  | 'braided_crown'
  | 'curly_voluminous';

export interface HairStyleMetadata {
  id: ExtendedHairStyleId;
  label: string;
  lengthClass: 'short' | 'medium' | 'long';
  textureClass: 'straight' | 'wavy' | 'curly' | 'braided';
  hasDynamicSecondaryTail: boolean;
  stiffness: number;
  damping: number;
  windSensitivity: number;
  maxBackwardPitchRad: number;
  maxRollRad: number;
}

export const EXTENDED_HAIR_STYLE_LIBRARY: readonly HairStyleMetadata[] = [
  {
    id: 'short_textured',
    label: 'Short Textured Crop',
    lengthClass: 'short',
    textureClass: 'straight',
    hasDynamicSecondaryTail: false,
    stiffness: 42,
    damping: 9.5,
    windSensitivity: 0.14,
    maxBackwardPitchRad: 0.08,
    maxRollRad: 0.06,
  },
  {
    id: 'sleek_ponytail',
    label: 'Long Sleek Ponytail',
    lengthClass: 'long',
    textureClass: 'straight',
    hasDynamicSecondaryTail: true,
    stiffness: 22,
    damping: 6.2,
    windSensitivity: 0.85,
    maxBackwardPitchRad: 0.62,
    maxRollRad: 0.42,
  },
  {
    id: 'side_part',
    label: 'Classic Side Part',
    lengthClass: 'medium',
    textureClass: 'straight',
    hasDynamicSecondaryTail: false,
    stiffness: 36,
    damping: 8.5,
    windSensitivity: 0.22,
    maxBackwardPitchRad: 0.12,
    maxRollRad: 0.1,
  },
  {
    id: 'curly_crop',
    label: 'Short Curly Crop',
    lengthClass: 'short',
    textureClass: 'curly',
    hasDynamicSecondaryTail: false,
    stiffness: 38,
    damping: 9.0,
    windSensitivity: 0.18,
    maxBackwardPitchRad: 0.1,
    maxRollRad: 0.08,
  },
  {
    id: 'bob_cut',
    label: 'Structured Medium Bob',
    lengthClass: 'medium',
    textureClass: 'straight',
    hasDynamicSecondaryTail: true,
    stiffness: 28,
    damping: 7.4,
    windSensitivity: 0.45,
    maxBackwardPitchRad: 0.28,
    maxRollRad: 0.22,
  },
  {
    id: 'buzz_fade',
    label: 'Tapered Short Fade',
    lengthClass: 'short',
    textureClass: 'straight',
    hasDynamicSecondaryTail: false,
    stiffness: 55,
    damping: 11.0,
    windSensitivity: 0.04,
    maxBackwardPitchRad: 0.03,
    maxRollRad: 0.03,
  },
  {
    id: 'wavy_shoulder',
    label: 'Wavy Shoulder-Length',
    lengthClass: 'long',
    textureClass: 'wavy',
    hasDynamicSecondaryTail: true,
    stiffness: 24,
    damping: 6.8,
    windSensitivity: 0.72,
    maxBackwardPitchRad: 0.48,
    maxRollRad: 0.34,
  },
  {
    id: 'bun_updo',
    label: 'Gathered Bun Updo',
    lengthClass: 'long',
    textureClass: 'wavy',
    hasDynamicSecondaryTail: false,
    stiffness: 40,
    damping: 9.2,
    windSensitivity: 0.15,
    maxBackwardPitchRad: 0.08,
    maxRollRad: 0.07,
  },
  {
    id: 'receding_senior',
    label: 'Mature Side Trim',
    lengthClass: 'short',
    textureClass: 'straight',
    hasDynamicSecondaryTail: false,
    stiffness: 50,
    damping: 10.5,
    windSensitivity: 0.06,
    maxBackwardPitchRad: 0.04,
    maxRollRad: 0.03,
  },
  {
    id: 'long_layered',
    label: 'Long Layered Flow',
    lengthClass: 'long',
    textureClass: 'wavy',
    hasDynamicSecondaryTail: true,
    stiffness: 20,
    damping: 5.8,
    windSensitivity: 0.9,
    maxBackwardPitchRad: 0.56,
    maxRollRad: 0.38,
  },
  {
    id: 'braided_crown',
    label: 'Braided Crown & Tail',
    lengthClass: 'long',
    textureClass: 'braided',
    hasDynamicSecondaryTail: true,
    stiffness: 29,
    damping: 7.5,
    windSensitivity: 0.58,
    maxBackwardPitchRad: 0.42,
    maxRollRad: 0.28,
  },
  {
    id: 'curly_voluminous',
    label: 'Voluminous Natural Curls',
    lengthClass: 'medium',
    textureClass: 'curly',
    hasDynamicSecondaryTail: true,
    stiffness: 30,
    damping: 7.8,
    windSensitivity: 0.48,
    maxBackwardPitchRad: 0.3,
    maxRollRad: 0.24,
  },
] as const;

export const HAIR_STYLE_METADATA_MAP: Record<ExtendedHairStyleId, HairStyleMetadata> =
  Object.fromEntries(EXTENDED_HAIR_STYLE_LIBRARY.map((h) => [h.id, h])) as Record<
    ExtendedHairStyleId,
    HairStyleMetadata
  >;

export interface NaturalHairColorOption {
  id: string;
  label: string;
  hex: number;
  highlightHex: number;
}

export const NATURAL_HAIR_PALETTE_OPTIONS: readonly NaturalHairColorOption[] = [
  { id: 'black', label: 'Raven Black', hex: 0x15171c, highlightHex: 0x3b4252 },
  { id: 'dark_brown', label: 'Espresso Dark Brown', hex: 0x2b1d16, highlightHex: 0x5c3e2e },
  { id: 'brown', label: 'Chestnut Brown', hex: 0x4b2f1d, highlightHex: 0x7c5035 },
  { id: 'light_brown', label: 'Warm Light Brown', hex: 0x785233, highlightHex: 0xa67c52 },
  { id: 'blonde', label: 'Honey Blonde', hex: 0xb68b4c, highlightHex: 0xd9b87c },
  { id: 'red', label: 'Auburn Copper', hex: 0x863922, highlightHex: 0xb45c3c },
  { id: 'grey', label: 'Slate Silver Grey', hex: 0x7b838f, highlightHex: 0xaeb6c2 },
  { id: 'white', label: 'Natural Ivory White', hex: 0xcbd2db, highlightHex: 0xe8edf3 },
] as const;

export interface HairPhysicsInput {
  dt: number;
  elapsed: number;
  forwardSpeedMs: number;
  verticalSpeedMs: number;
  turnRateRadPerSec: number;
  windSpeedMs: number;
  windDirX: number;
  windDirZ: number;
  characterHeadingRad: number;
  distanceMeters: number;
  isIndoors?: boolean;
}

export interface HairPhysicsOutput {
  tailPitchRad: number; // positive tilts tail backward (+away from neck/shoulders)
  tailRollRad: number; // lateral swing left/right
  bounceOffsetM: number; // subtle vertical spring bounce
  isSimulationActive: boolean;
}

/**
 * Second-order spring-damper solver for ponytail / long hair locks.
 * Clamped strictly to avoid intersecting the neck, face, or upper shoulders,
 * and disabled at medium/far LOD (>35m) to preserve CPU performance.
 */
export class HairPhysicsSolver {
  private pitch = 0;
  private velPitch = 0;
  private roll = 0;
  private velRoll = 0;
  private bounce = 0;
  private velBounce = 0;
  private readonly meta: HairStyleMetadata;

  constructor(styleId: ExtendedHairStyleId) {
    this.meta = HAIR_STYLE_METADATA_MAP[styleId] ?? HAIR_STYLE_METADATA_MAP.short_textured;
  }

  public getStyleMetadata(): HairStyleMetadata {
    return this.meta;
  }

  public reset(): void {
    this.pitch = 0;
    this.velPitch = 0;
    this.roll = 0;
    this.velRoll = 0;
    this.bounce = 0;
    this.velBounce = 0;
  }

  public step(input: HairPhysicsInput): HairPhysicsOutput {
    if (input.distanceMeters > 35) {
      this.pitch = THREE.MathUtils.damp(this.pitch, 0, 8, Math.min(0.1, input.dt));
      this.roll = THREE.MathUtils.damp(this.roll, 0, 8, Math.min(0.1, input.dt));
      this.bounce = THREE.MathUtils.damp(this.bounce, 0, 8, Math.min(0.1, input.dt));
      return {
        tailPitchRad: this.pitch,
        tailRollRad: this.roll,
        bounceOffsetM: this.bounce,
        isSimulationActive: false,
      };
    }

    const dt = Math.min(Math.max(input.dt, 0.001), 0.05);
    const windFactor = input.isIndoors ? 0.08 : this.meta.windSensitivity;

    // Project global wind vector into character's local heading frame
    const fwdX = Math.sin(input.characterHeadingRad);
    const fwdZ = Math.cos(input.characterHeadingRad);
    const rightX = fwdZ;
    const rightZ = -fwdX;

    const windLocalFwd =
      (input.windDirX * fwdX + input.windDirZ * fwdZ) * input.windSpeedMs * 0.045 * windFactor;
    const windLocalRight =
      (input.windDirX * rightX + input.windDirZ * rightZ) * input.windSpeedMs * 0.045 * windFactor;

    const windGust =
      (Math.sin(input.elapsed * 3.8 + input.windSpeedMs * 0.4) * 0.35 + 0.65) * windFactor;

    // Forward running lifts hair backward (+pitch); head-on wind lifts backward; tailwind reduces lift
    const targetPitch = THREE.MathUtils.clamp(
      Math.max(0, input.forwardSpeedMs) * 0.058 * this.meta.windSensitivity +
        Math.max(0, -windLocalFwd) * windGust +
        Math.max(0, -input.verticalSpeedMs) * 0.045,
      -0.05, // strictly prevents hair clipping forward through skull/face
      this.meta.maxBackwardPitchRad
    );

    const targetRoll = THREE.MathUtils.clamp(
      -input.turnRateRadPerSec * 0.095 * this.meta.windSensitivity +
        windLocalRight * windGust +
        Math.sin(input.elapsed * 2.9) * 0.025 * (input.windSpeedMs * 0.1 + 0.2) * windFactor,
      -this.meta.maxRollRad,
      this.meta.maxRollRad
    );

    const strideImpulse =
      Math.abs(input.forwardSpeedMs) > 0.4
        ? Math.sin(input.elapsed * (6.2 + input.forwardSpeedMs * 0.7)) *
          Math.min(0.016, Math.abs(input.forwardSpeedMs) * 0.0022)
        : 0;
    const targetBounce = THREE.MathUtils.clamp(
      strideImpulse - input.verticalSpeedMs * 0.003,
      -0.018,
      0.018
    );

    // Semi-implicit Euler spring integration
    const k = this.meta.stiffness;
    const c = this.meta.damping;

    const accP = (targetPitch - this.pitch) * k - this.velPitch * c;
    this.velPitch += accP * dt;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + this.velPitch * dt,
      -0.05,
      this.meta.maxBackwardPitchRad
    );

    const accR = (targetRoll - this.roll) * k - this.velRoll * c;
    this.velRoll += accR * dt;
    this.roll = THREE.MathUtils.clamp(
      this.roll + this.velRoll * dt,
      -this.meta.maxRollRad,
      this.meta.maxRollRad
    );

    const accB = (targetBounce - this.bounce) * (k * 1.35) - this.velBounce * (c * 1.1);
    this.velBounce += accB * dt;
    this.bounce = THREE.MathUtils.clamp(this.bounce + this.velBounce * dt, -0.022, 0.022);

    return {
      tailPitchRad: this.pitch,
      tailRollRad: this.roll,
      bounceOffsetM: this.bounce,
      isSimulationActive: true,
    };
  }
}

export function resolveHairLodTier(distanceMeters: number): 'full_physics' | 'static_mesh' | 'simplified' {
  if (distanceMeters < 35) return 'full_physics';
  if (distanceMeters < 95) return 'static_mesh';
  return 'simplified';
}
