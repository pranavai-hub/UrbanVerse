import { SeasonState, SurfaceType, WeatherState } from '../../types/game';
import { NPCWalkStyle } from './humanoidAnimations';

export type LocomotionGait =
  | 'idle'
  | 'crouch'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'swim';

export interface LocomotionInput {
  forward: number; // -1..1
  right: number; // -1..1
  sprintHeld: boolean;
  walkToggleActive?: boolean;
  crouchActive?: boolean;
  targetFacingAngleRad?: number | null; // Optional lock-on / conversation / strafe heading
}

export interface NormalizedMoveInput {
  moveForward: number;
  moveRight: number;
  magnitude: number;
  hasInput: boolean;
}

export interface LocomotionStepParams {
  input: LocomotionInput;
  cameraYaw: number;
  currentHeading: number;
  grounded: boolean;
  isSwimming: boolean;
  slopeAngleDeg: number;
  surfaceType: SurfaceType;
  surfaceGrip: number;
  sprintItemMultiplier: number;
  dt: number;
}

export interface LocomotionStepResult {
  gait: LocomotionGait;
  desiredVx: number;
  desiredVz: number;
  targetSpeedMs: number;
  smoothedSpeedMs: number;
  nextHeading: number;
  turnRateRadPerSec: number;
  localForwardSpeed: number;
  localRightSpeed: number;
  isSprinting: boolean;
  isStrafing: boolean;
  isMovingBackward: boolean;
  footstepJustTriggered: boolean;
  stridePhase: number;
}

export const LOCOMOTION_GAIT_SPEEDS = {
  crouch: 2.85,
  walkSlow: 2.05,
  walk: 3.45,
  run: 6.1,
  sprint: 9.4,
  swim: 3.15,
} as const;

export function normalizeAngleSigned(angleRad: number): number {
  let a = angleRad;
  while (a < -Math.PI) a += Math.PI * 2;
  while (a > Math.PI) a -= Math.PI * 2;
  return a;
}

/**
 * Normalizes desktop + mobile directional input so diagonals (e.g. W+D) and analog
 * joystick corners never exceed unit magnitude 1.0 (no sqrt(2) diagonal speed boost).
 */
export function resolveNormalizedMoveInput(
  forwardRaw: number,
  rightRaw: number,
  deadzone = 0.06
): NormalizedMoveInput {
  const f = Math.abs(forwardRaw) < deadzone ? 0 : forwardRaw;
  const r = Math.abs(rightRaw) < deadzone ? 0 : rightRaw;
  const rawMag = Math.hypot(f, r);
  if (rawMag <= deadzone) {
    return { moveForward: 0, moveRight: 0, magnitude: 0, hasInput: false };
  }
  if (rawMag > 1) {
    return {
      moveForward: f / rawMag,
      moveRight: r / rawMag,
      magnitude: 1,
      hasInput: true,
    };
  }
  return {
    moveForward: f,
    moveRight: r,
    magnitude: rawMag,
    hasInput: true,
  };
}

/**
 * Computes terrain & surface speed multiplier for walking, running, and sprinting.
 */
export function computeLocomotionTerrainFactor(
  slopeAngleDeg: number,
  surfaceType: SurfaceType,
  surfaceGrip: number,
  isSwimming: boolean
): number {
  if (isSwimming) return 1.0;
  // Steep slopes slow uphill/downhill sprint cleanly without stalling mild inclines
  const slopeMult = Math.max(0.58, 1.0 - Math.max(0, slopeAngleDeg - 10) * 0.015);
  let surfaceMult = 1.0;
  if (surfaceType === 'sand') surfaceMult = 0.88;
  else if (surfaceType === 'mud') surfaceMult = 0.78;
  else if (surfaceType === 'snow_road') surfaceMult = 0.84;
  else if (surfaceType === 'grass' || surfaceType === 'gravel') surfaceMult = 0.94;
  const gripFactor = Math.max(0.78, Math.min(1.04, 0.72 + surfaceGrip * 0.3));
  return slopeMult * surfaceMult * gripFactor;
}

/**
 * Resolves role-appropriate NPC locomotion speed by walk style, urgency/weather, and destination distance.
 */
export function resolveNpcLocomotionSpeed(params: {
  walkStyle: NPCWalkStyle;
  isRaining: boolean;
  isInsideBuilding: boolean;
  distToTargetM: number;
  isHurrying?: boolean;
}): { speedMs: number; gait: 'walk' | 'run' } {
  const baseWalk =
    params.walkStyle === 'athletic'
      ? 3.0
      : params.walkStyle === 'brisk'
      ? 1.65
      : params.walkStyle === 'elderly_cautious' || params.walkStyle === 'tourist'
      ? 0.8
      : params.walkStyle === 'heavy_work'
      ? 1.25
      : params.walkStyle === 'confident'
      ? 1.35
      : 1.3;

  const urgentRun =
    Boolean(params.isHurrying) &&
    params.walkStyle !== 'elderly_cautious' &&
    params.distToTargetM > 14 &&
    !params.isInsideBuilding;
  if (urgentRun) {
    return { speedMs: 3.0, gait: 'run' };
  }
  const weatherBoost = params.isRaining && !params.isInsideBuilding ? 1.28 : 1.0;
  return {
    speedMs: Math.min(3.4, baseWalk * weatherBoost),
    gait: params.walkStyle === 'athletic' ? 'run' : 'walk',
  };
}

/**
 * Stateful Phase 52 locomotion controller providing smooth acceleration/deceleration,
 * normalized 8-way/analog movement, distinct walk/run/sprint gaits, strafe/backpedal projection,
 * turning rate computation, and displacement-locked footstep cadence.
 */
export class CharacterLocomotionController {
  public smoothedSpeedMs = 0;
  public currentVx = 0;
  public currentVz = 0;
  public currentGait: LocomotionGait = 'idle';
  public stridePhase = 0;
  private stepDistAccum = 0;

  public reset(): void {
    this.smoothedSpeedMs = 0;
    this.currentVx = 0;
    this.currentVz = 0;
    this.currentGait = 'idle';
    this.stridePhase = 0;
    this.stepDistAccum = 0;
  }

  public step(params: LocomotionStepParams): LocomotionStepResult {
    const dt = Math.max(0.0001, Math.min(params.dt, 0.14));
    const norm = resolveNormalizedMoveInput(params.input.forward, params.input.right);

    const crouch = Boolean(params.input.crouchActive) && !params.isSwimming;
    const isSprinting =
      norm.hasInput &&
      !crouch &&
      !params.isSwimming &&
      params.input.sprintHeld &&
      norm.magnitude > 0.35;

    let gait: LocomotionGait = 'idle';
    let baseSpeed = 0;

    if (!norm.hasInput) {
      gait = crouch ? 'crouch' : params.isSwimming ? 'swim' : 'idle';
      baseSpeed = 0;
    } else if (params.isSwimming) {
      gait = 'swim';
      baseSpeed = LOCOMOTION_GAIT_SPEEDS.swim * (isSprinting ? 1.25 : 1.0) * norm.magnitude;
    } else if (crouch) {
      gait = 'crouch';
      baseSpeed = LOCOMOTION_GAIT_SPEEDS.crouch * norm.magnitude;
    } else if (isSprinting) {
      gait = 'sprint';
      baseSpeed = LOCOMOTION_GAIT_SPEEDS.sprint * Math.max(1.0, params.sprintItemMultiplier) * norm.magnitude;
    } else if (params.input.walkToggleActive || norm.magnitude < 0.56) {
      gait = 'walk';
      baseSpeed =
        norm.magnitude < 0.38
          ? LOCOMOTION_GAIT_SPEEDS.walkSlow
          : LOCOMOTION_GAIT_SPEEDS.walk * Math.min(1, norm.magnitude / 0.75);
    } else {
      gait = 'run';
      baseSpeed = LOCOMOTION_GAIT_SPEEDS.run * norm.magnitude;
    }

    const terrainFactor = computeLocomotionTerrainFactor(
      params.slopeAngleDeg,
      params.surfaceType,
      params.surfaceGrip,
      params.isSwimming
    );

    // Compute world-space desired direction from cameraYaw
    const fwdX = -Math.sin(params.cameraYaw);
    const fwdZ = -Math.cos(params.cameraYaw);
    const rightX = Math.cos(params.cameraYaw);
    const rightZ = -Math.sin(params.cameraYaw);

    const worldDirX = fwdX * norm.moveForward + rightX * norm.moveRight;
    const worldDirZ = fwdZ * norm.moveForward + rightZ * norm.moveRight;
    const dirLen = Math.hypot(worldDirX, worldDirZ) || 1;
    const unitX = norm.hasInput ? worldDirX / dirLen : 0;
    const unitZ = norm.hasInput ? worldDirZ / dirLen : 0;

    let nextHeading = params.currentHeading;
    let turnRateRadPerSec = 0;
    const hasLockedFacing = typeof params.input.targetFacingAngleRad === 'number';

    if (hasLockedFacing) {
      const diff = normalizeAngleSigned(params.input.targetFacingAngleRad! - params.currentHeading);
      const deltaYaw = diff * Math.min(1, 14 * dt);
      nextHeading = normalizeAngleSigned(params.currentHeading + deltaYaw);
      turnRateRadPerSec = deltaYaw / dt;
    } else if (norm.hasInput) {
      const targetHeading = Math.atan2(unitX, unitZ);
      const diff = normalizeAngleSigned(targetHeading - params.currentHeading);
      const turnTightness = isSprinting ? 10.5 : 14.5;
      const deltaYaw = diff * Math.min(1, turnTightness * dt);
      nextHeading = normalizeAngleSigned(params.currentHeading + deltaYaw);
      turnRateRadPerSec = deltaYaw / dt;
    }

    // Directional speed modifier when locked facing (backpedal / strafe)
    const charFwdX = Math.sin(nextHeading);
    const charFwdZ = Math.cos(nextHeading);
    const charRightX = Math.cos(nextHeading);
    const charRightZ = -Math.sin(nextHeading);

    const rawLocalFwd = unitX * charFwdX + unitZ * charFwdZ;
    const rawLocalRight = unitX * charRightX + unitZ * charRightZ;
    const isMovingBackward = hasLockedFacing && norm.hasInput && rawLocalFwd < -0.35;
    const isStrafing =
      hasLockedFacing && norm.hasInput && Math.abs(rawLocalRight) > Math.abs(rawLocalFwd) * 1.15;

    const directionalScale = isMovingBackward ? 0.72 : isStrafing ? 0.84 : 1.0;
    const targetSpeedMs = baseSpeed * terrainFactor * directionalScale;

    const targetVx = unitX * targetSpeedMs;
    const targetVz = unitZ * targetSpeedMs;

    // Smooth acceleration & crisp deceleration curves
    const isStopping = targetSpeedMs < this.smoothedSpeedMs - 0.15;
    const accelRate = (isStopping ? 15.5 : isSprinting ? 9.5 : 12.8) * Math.max(0.6, Math.min(1.1, params.surfaceGrip));
    const alpha = 1 - Math.exp(-accelRate * dt);
    this.currentVx += (targetVx - this.currentVx) * alpha;
    this.currentVz += (targetVz - this.currentVz) * alpha;

    if (!norm.hasInput && Math.hypot(this.currentVx, this.currentVz) < 0.04) {
      this.currentVx = 0;
      this.currentVz = 0;
    }

    this.smoothedSpeedMs = Math.hypot(this.currentVx, this.currentVz);
    this.currentGait = this.smoothedSpeedMs < 0.12 && !norm.hasInput ? (crouch ? 'crouch' : 'idle') : gait;

    const localForwardSpeed = this.currentVx * charFwdX + this.currentVz * charFwdZ;
    const localRightSpeed = this.currentVx * charRightX + this.currentVz * charRightZ;

    // Displacement-coupled stride phase & footstep events (prevents sliding)
    let footstepJustTriggered = false;
    if (params.grounded && !params.isSwimming && this.smoothedSpeedMs > 0.25) {
      const disp = this.smoothedSpeedMs * dt;
      const stepStrideMeters = isSprinting ? 1.55 : gait === 'run' ? 1.25 : crouch ? 0.78 : 0.92;
      this.stepDistAccum += disp;
      this.stridePhase += (disp / stepStrideMeters) * Math.PI;
      if (this.stepDistAccum >= stepStrideMeters) {
        this.stepDistAccum -= stepStrideMeters;
        footstepJustTriggered = true;
      }
    } else {
      this.stepDistAccum = 0;
    }

    return {
      gait: this.currentGait,
      desiredVx: this.currentVx,
      desiredVz: this.currentVz,
      targetSpeedMs,
      smoothedSpeedMs: this.smoothedSpeedMs,
      nextHeading,
      turnRateRadPerSec,
      localForwardSpeed,
      localRightSpeed,
      isSprinting,
      isStrafing,
      isMovingBackward,
      footstepJustTriggered,
      stridePhase: this.stridePhase,
    };
  }
}

export interface Phase52LocomotionDiagnostics {
  walkSpeedMs: number;
  runSpeedMs: number;
  sprintSpeedMs: number;
  diagonalNormalized: boolean;
  slopeResponsive: boolean;
  surfaceGripResponsive: boolean;
}

export function runLocomotionSanityCheck(
  weather: WeatherState = 'clear',
  season: SeasonState = 'summer'
): Phase52LocomotionDiagnostics {
  const diagCtrl = new CharacterLocomotionController();
  const baseParams = {
    cameraYaw: 0,
    currentHeading: 0,
    grounded: true,
    isSwimming: false,
    slopeAngleDeg: 2,
    surfaceType: 'asphalt' as SurfaceType,
    surfaceGrip: weather === 'rain' ? 0.72 : 1.0,
    sprintItemMultiplier: 1.0,
    dt: 0.05,
  };
  let walkRes = diagCtrl.step({ ...baseParams, input: { forward: 1, right: 0, sprintHeld: false, walkToggleActive: true } });
  for (let i = 0; i < 15; i++) {
    walkRes = diagCtrl.step({ ...baseParams, input: { forward: 1, right: 0, sprintHeld: false, walkToggleActive: true } });
  }
  diagCtrl.reset();
  let runRes = diagCtrl.step({ ...baseParams, input: { forward: 1, right: 0, sprintHeld: false } });
  for (let i = 0; i < 15; i++) {
    runRes = diagCtrl.step({ ...baseParams, input: { forward: 1, right: 0, sprintHeld: false } });
  }
  diagCtrl.reset();
  let sprintRes = diagCtrl.step({ ...baseParams, input: { forward: 1, right: 0, sprintHeld: true } });
  for (let i = 0; i < 15; i++) {
    sprintRes = diagCtrl.step({ ...baseParams, input: { forward: 1, right: 0, sprintHeld: true } });
  }
  const diag = resolveNormalizedMoveInput(1, 1);
  const flatTerrain = computeLocomotionTerrainFactor(0, 'asphalt', 1.0, false);
  const steepTerrain = computeLocomotionTerrainFactor(32, 'mud', season === 'winter' ? 0.65 : 0.72, false);

  return {
    walkSpeedMs: Number(walkRes.smoothedSpeedMs.toFixed(2)),
    runSpeedMs: Number(runRes.smoothedSpeedMs.toFixed(2)),
    sprintSpeedMs: Number(sprintRes.smoothedSpeedMs.toFixed(2)),
    diagonalNormalized: Math.abs(diag.magnitude - 1.0) < 0.001,
    slopeResponsive: steepTerrain < flatTerrain,
    surfaceGripResponsive: computeLocomotionTerrainFactor(0, 'snow_road', 0.65, false) < flatTerrain,
  };
}
