import * as THREE from 'three';
import {
  computeFootGroundAdaptation,
  HumanoidBoneName,
  HumanoidSkeletonInstance,
  solveTwoBoneIKAngles,
} from './humanoidSkeleton';
import { CharacterMeshAssembly, FacialMorphName, HairStyleId } from './humanoidGeometry';
import {
  computeFacialExpressionTargets,
  createEyeSaccadeState,
  EyeSaccadeState,
  resolveFacialLodTier,
  stepEyeSaccadeState,
  UnifiedFacialExpressionState,
} from './facialRealismPhase86';
import { computeClothingSecondaryMotion } from './bodyAnatomyPhase87';
import {
  HairPhysicsOutput,
  HairPhysicsSolver,
} from './hairPhysicsPhase88';
import {
  applyBodyLanguagePosture,
  applyGestureOverlay,
  BODY_LANGUAGE_SPECS,
  BodyLanguageStateId,
  CharacterGestureId,
} from './gesturesAndBodyLanguagePhase90';

export type CharacterAnimState =
  | 'idle'
  | 'walk_slow'
  | 'walk'
  | 'walk_fast'
  | 'run'
  | 'sprint'
  | 'strafe_left'
  | 'strafe_right'
  | 'walk_back'
  | 'turn_left'
  | 'turn_right'
  | 'crouch_idle'
  | 'crouch_walk'
  | 'jump'
  | 'fall'
  | 'land'
  | 'sit'
  | 'stand_up'
  | 'vehicle_entry'
  | 'driving'
  | 'vehicle_exit'
  | 'interact'
  | 'reach_interact'
  | 'talk'
  | 'listen'
  | 'look_around'
  | 'carry_idle'
  | 'carry_walk'
  | 'climb_ladder'
  | 'phone_use'
  | 'greet'
  | 'architect_work';

export type FacialExpressionState = UnifiedFacialExpressionState;

export type NPCWalkStyle =
  | 'relaxed'
  | 'professional'
  | 'brisk'
  | 'heavy_work'
  | 'elderly_cautious'
  | 'athletic'
  | 'tourist'
  | 'confident';

export const NPC_WALK_STYLES: readonly NPCWalkStyle[] = [
  'relaxed',
  'professional',
  'brisk',
  'heavy_work',
  'elderly_cautious',
  'athletic',
  'tourist',
  'confident',
] as const;

export interface WalkStyleTuning {
  cadenceMultiplier: number;
  armSwingScale: number;
  hipSwayScale: number;
  spineLeanRad: number;
  strideLiftScale: number;
}

export const WALK_STYLE_TUNINGS: Record<NPCWalkStyle, WalkStyleTuning> = {
  relaxed: { cadenceMultiplier: 0.88, armSwingScale: 0.78, hipSwayScale: 1.0, spineLeanRad: 0.01, strideLiftScale: 0.85 },
  professional: { cadenceMultiplier: 1.02, armSwingScale: 0.85, hipSwayScale: 0.72, spineLeanRad: -0.02, strideLiftScale: 0.95 },
  brisk: { cadenceMultiplier: 1.24, armSwingScale: 1.15, hipSwayScale: 0.85, spineLeanRad: 0.08, strideLiftScale: 1.1 },
  heavy_work: { cadenceMultiplier: 0.82, armSwingScale: 0.95, hipSwayScale: 1.25, spineLeanRad: 0.06, strideLiftScale: 0.78 },
  elderly_cautious: { cadenceMultiplier: 0.72, armSwingScale: 0.55, hipSwayScale: 0.65, spineLeanRad: 0.11, strideLiftScale: 0.65 },
  athletic: { cadenceMultiplier: 1.16, armSwingScale: 1.12, hipSwayScale: 0.92, spineLeanRad: 0.05, strideLiftScale: 1.18 },
  tourist: { cadenceMultiplier: 0.84, armSwingScale: 0.7, hipSwayScale: 1.05, spineLeanRad: -0.01, strideLiftScale: 0.82 },
  confident: { cadenceMultiplier: 0.98, armSwingScale: 1.05, hipSwayScale: 1.15, spineLeanRad: -0.03, strideLiftScale: 1.04 },
};

const _euler = new THREE.Euler(0, 0, 0, 'XYZ');
const _quat = new THREE.Quaternion();
const _ikTarget = new THREE.Vector3();

function eulerQuat(x: number, y: number, z: number): [number, number, number, number] {
  _euler.set(x, y, z, 'XYZ');
  _quat.setFromEuler(_euler);
  return [_quat.x, _quat.y, _quat.z, _quat.w];
}

function makeQuatTrack(
  boneName: HumanoidBoneName,
  times: number[],
  poses: Array<[number, number, number]>
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  for (const [rx, ry, rz] of poses) {
    const q = eulerQuat(rx, ry, rz);
    values.push(q[0], q[1], q[2], q[3]);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

// Shared AnimationClip cache across all characters & NPCs for minimal RAM/CPU overhead
const sharedClipCache = new Map<CharacterAnimState, THREE.AnimationClip>();

function buildLocomotionClip(
  name: CharacterAnimState,
  duration: number,
  strideRad: number,
  kneeBendBase: number,
  armSwing: number,
  forwardLean: number,
  sideTwist: number,
  strafeAngle = 0
): THREE.AnimationClip {
  const times = [0, duration * 0.25, duration * 0.5, duration * 0.75, duration];
  const tracks: THREE.KeyframeTrack[] = [];

  // Hips subtle lateral sway + twist
  tracks.push(
    makeQuatTrack('Hips', times, [
      [forwardLean * 0.4, -sideTwist, 0],
      [forwardLean * 0.4, 0, 0.03],
      [forwardLean * 0.4, sideTwist, 0],
      [forwardLean * 0.4, 0, -0.03],
      [forwardLean * 0.4, -sideTwist, 0],
    ])
  );
  tracks.push(
    makeQuatTrack('Spine', times, [
      [forwardLean * 0.5, sideTwist * 0.6, 0],
      [forwardLean * 0.55, 0, -0.015],
      [forwardLean * 0.5, -sideTwist * 0.6, 0],
      [forwardLean * 0.55, 0, 0.015],
      [forwardLean * 0.5, sideTwist * 0.6, 0],
    ])
  );
  tracks.push(
    makeQuatTrack('Chest', times, [
      [forwardLean * 0.45, sideTwist * 0.9, 0],
      [forwardLean * 0.45, 0, 0],
      [forwardLean * 0.45, -sideTwist * 0.9, 0],
      [forwardLean * 0.45, 0, 0],
      [forwardLean * 0.45, sideTwist * 0.9, 0],
    ])
  );
  tracks.push(
    makeQuatTrack('Neck', times, [
      [-forwardLean * 0.45, -sideTwist * 0.5, 0],
      [-forwardLean * 0.45, 0, 0],
      [-forwardLean * 0.45, sideTwist * 0.5, 0],
      [-forwardLean * 0.45, 0, 0],
      [-forwardLean * 0.45, -sideTwist * 0.5, 0],
    ])
  );

  // Left Leg (swing forward at t=0.25, push back at t=0.75)
  tracks.push(
    makeQuatTrack('LeftThigh', times, [
      [0.05, 0, strafeAngle * 0.3],
      [-strideRad, 0, strafeAngle],
      [0.08, 0, -strafeAngle * 0.3],
      [strideRad * 0.85, 0, 0],
      [0.05, 0, strafeAngle * 0.3],
    ])
  );
  tracks.push(
    makeQuatTrack('LeftShin', times, [
      [kneeBendBase * 1.4, 0, 0],
      [0.12, 0, 0],
      [kneeBendBase * 0.7, 0, 0],
      [kneeBendBase * 1.9, 0, 0],
      [kneeBendBase * 1.4, 0, 0],
    ])
  );
  tracks.push(
    makeQuatTrack('LeftFoot', times, [
      [0.14, 0, 0],
      [-0.22, 0, 0],
      [0.05, 0, 0],
      [0.24, 0, 0],
      [0.14, 0, 0],
    ])
  );

  // Right Leg (180 deg phase offset)
  tracks.push(
    makeQuatTrack('RightThigh', times, [
      [0.08, 0, -strafeAngle * 0.3],
      [strideRad * 0.85, 0, 0],
      [0.05, 0, -strafeAngle * 0.3],
      [-strideRad, 0, -strafeAngle],
      [0.08, 0, -strafeAngle * 0.3],
    ])
  );
  tracks.push(
    makeQuatTrack('RightShin', times, [
      [kneeBendBase * 0.7, 0, 0],
      [kneeBendBase * 1.9, 0, 0],
      [kneeBendBase * 1.4, 0, 0],
      [0.12, 0, 0],
      [kneeBendBase * 0.7, 0, 0],
    ])
  );
  tracks.push(
    makeQuatTrack('RightFoot', times, [
      [0.05, 0, 0],
      [0.24, 0, 0],
      [0.14, 0, 0],
      [-0.22, 0, 0],
      [0.05, 0, 0],
    ])
  );

  // Counter-swinging Arms & Elbows (elbows only bend forward: negative X)
  tracks.push(
    makeQuatTrack('LeftUpperArm', times, [
      [0, 0, 0.06],
      [armSwing * 0.85, 0, 0.05],
      [0, 0, 0.06],
      [-armSwing, 0, 0.05],
      [0, 0, 0.06],
    ])
  );
  tracks.push(
    makeQuatTrack('LeftForearm', times, [
      [-0.28 - armSwing * 0.4, 0, 0],
      [-0.18, 0, 0],
      [-0.28 - armSwing * 0.4, 0, 0],
      [-0.45 - armSwing * 0.5, 0, 0],
      [-0.28 - armSwing * 0.4, 0, 0],
    ])
  );
  tracks.push(
    makeQuatTrack('RightUpperArm', times, [
      [0, 0, -0.06],
      [-armSwing, 0, -0.05],
      [0, 0, -0.06],
      [armSwing * 0.85, 0, -0.05],
      [0, 0, -0.06],
    ])
  );
  tracks.push(
    makeQuatTrack('RightForearm', times, [
      [-0.28 - armSwing * 0.4, 0, 0],
      [-0.45 - armSwing * 0.5, 0, 0],
      [-0.28 - armSwing * 0.4, 0, 0],
      [-0.18, 0, 0],
      [-0.28 - armSwing * 0.4, 0, 0],
    ])
  );

  // Relaxed natural finger curl
  for (const side of ['Left', 'Right'] as const) {
    for (const f of ['Index', 'Middle', 'Ring', 'Pinky'] as const) {
      tracks.push(
        makeQuatTrack(`${side}${f}1` as HumanoidBoneName, [0, duration], [
          [-0.24, 0, 0],
          [-0.24, 0, 0],
        ])
      );
      tracks.push(
        makeQuatTrack(`${side}${f}2` as HumanoidBoneName, [0, duration], [
          [-0.32, 0, 0],
          [-0.32, 0, 0],
        ])
      );
    }
  }

  return new THREE.AnimationClip(name, duration, tracks);
}

/**
 * Retrieves (or builds and caches) a procedural THREE.AnimationClip for any state.
 */
export function getHumanoidAnimationClip(state: CharacterAnimState): THREE.AnimationClip {
  const cached = sharedClipCache.get(state);
  if (cached) return cached;

  let clip: THREE.AnimationClip;
  switch (state) {
    case 'walk_slow':
      clip = buildLocomotionClip('walk_slow', 1.28, 0.36, 0.24, 0.26, 0.02, 0.04);
      break;
    case 'walk':
      clip = buildLocomotionClip('walk', 0.96, 0.5, 0.3, 0.42, 0.04, 0.06);
      break;
    case 'walk_fast':
      clip = buildLocomotionClip('walk_fast', 0.78, 0.62, 0.35, 0.58, 0.08, 0.08);
      break;
    case 'run':
      clip = buildLocomotionClip('run', 0.62, 0.78, 0.44, 0.78, 0.14, 0.1);
      break;
    case 'sprint':
      clip = buildLocomotionClip('sprint', 0.5, 0.96, 0.52, 0.98, 0.22, 0.13);
      break;
    case 'strafe_left':
      clip = buildLocomotionClip('strafe_left', 0.85, 0.32, 0.26, 0.22, 0.04, 0.05, 0.28);
      break;
    case 'strafe_right':
      clip = buildLocomotionClip('strafe_right', 0.85, 0.32, 0.26, 0.22, 0.04, 0.05, -0.28);
      break;
    case 'walk_back':
      clip = buildLocomotionClip('walk_back', 1.04, -0.4, 0.24, 0.28, -0.04, 0.04);
      break;
    case 'crouch_walk':
      clip = buildLocomotionClip('crouch_walk', 0.95, 0.42, 0.68, 0.28, 0.28, 0.05);
      break;
    case 'turn_left':
    case 'turn_right': {
      const sign = state === 'turn_left' ? 1 : -1;
      clip = new THREE.AnimationClip(state, 0.5, [
        makeQuatTrack('Hips', [0, 0.25, 0.5], [[0, 0, 0], [0, sign * 0.14, 0], [0, 0, 0]]),
        makeQuatTrack('Chest', [0, 0.25, 0.5], [[0, 0, 0], [0, sign * 0.22, 0], [0, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 0.25, 0.5], [[0, 0, 0], [-0.25, 0, 0.08], [0, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 0.25, 0.5], [[0, 0, 0], [0.18, 0, -0.08], [0, 0, 0]]),
      ]);
      break;
    }
    case 'crouch_idle':
      clip = new THREE.AnimationClip('crouch_idle', 2.0, [
        makeQuatTrack('Spine', [0, 1, 2], [[0.24, 0, 0], [0.27, 0, 0], [0.24, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 2], [[-0.65, 0, 0.08], [-0.65, 0, 0.08]]),
        makeQuatTrack('LeftShin', [0, 2], [[1.15, 0, 0], [1.15, 0, 0]]),
        makeQuatTrack('LeftFoot', [0, 2], [[-0.48, 0, 0], [-0.48, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 2], [[-0.65, 0, -0.08], [-0.65, 0, -0.08]]),
        makeQuatTrack('RightShin', [0, 2], [[1.15, 0, 0], [1.15, 0, 0]]),
        makeQuatTrack('RightFoot', [0, 2], [[-0.48, 0, 0], [-0.48, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 2], [[-0.22, 0, 0.14], [-0.22, 0, 0.14]]),
        makeQuatTrack('LeftForearm', [0, 2], [[-0.65, 0, 0], [-0.65, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 2], [[-0.22, 0, -0.14], [-0.22, 0, -0.14]]),
        makeQuatTrack('RightForearm', [0, 2], [[-0.65, 0, 0], [-0.65, 0, 0]]),
      ]);
      break;
    case 'jump':
    case 'fall':
      clip = new THREE.AnimationClip(state, 0.6, [
        makeQuatTrack('Spine', [0, 0.6], [[0.08, 0, 0], [0.12, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 0.6], [[-0.62, 0, 0.06], [-0.48, 0, 0.06]]),
        makeQuatTrack('LeftShin', [0, 0.6], [[0.92, 0, 0], [0.72, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 0.6], [[-0.18, 0, -0.06], [-0.28, 0, -0.06]]),
        makeQuatTrack('RightShin', [0, 0.6], [[0.45, 0, 0], [0.55, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 0.6], [[-0.85, 0, 0.25], [-1.05, 0, 0.35]]),
        makeQuatTrack('RightUpperArm', [0, 0.6], [[-0.68, 0, -0.25], [-0.95, 0, -0.35]]),
        makeQuatTrack('LeftForearm', [0, 0.6], [[-0.65, 0, 0], [-0.45, 0, 0]]),
        makeQuatTrack('RightForearm', [0, 0.6], [[-0.65, 0, 0], [-0.45, 0, 0]]),
      ]);
      break;
    case 'land':
      clip = new THREE.AnimationClip('land', 0.35, [
        makeQuatTrack('Spine', [0, 0.15, 0.35], [[0.18, 0, 0], [0.24, 0, 0], [0.02, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 0.15, 0.35], [[-0.32, 0, 0.04], [-0.52, 0, 0.05], [-0.04, 0, 0.02]]),
        makeQuatTrack('LeftShin', [0, 0.15, 0.35], [[0.6, 0, 0], [0.95, 0, 0], [0.08, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 0.15, 0.35], [[-0.32, 0, -0.04], [-0.52, 0, -0.05], [-0.04, 0, -0.02]]),
        makeQuatTrack('RightShin', [0, 0.15, 0.35], [[0.6, 0, 0], [0.95, 0, 0], [0.08, 0, 0]]),
      ]);
      break;
    case 'sit':
      clip = new THREE.AnimationClip('sit', 2.4, [
        makeQuatTrack('Spine', [0, 1.2, 2.4], [[-0.04, 0, 0], [-0.01, 0, 0], [-0.04, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 2.4], [[-1.42, 0, 0.06], [-1.42, 0, 0.06]]),
        makeQuatTrack('LeftShin', [0, 2.4], [[1.38, 0, 0], [1.38, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 2.4], [[-1.42, 0, -0.06], [-1.42, 0, -0.06]]),
        makeQuatTrack('RightShin', [0, 2.4], [[1.38, 0, 0], [1.38, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 2.4], [[-0.35, 0, 0.12], [-0.35, 0, 0.12]]),
        makeQuatTrack('LeftForearm', [0, 2.4], [[-0.78, 0, 0], [-0.78, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 2.4], [[-0.35, 0, -0.12], [-0.35, 0, -0.12]]),
        makeQuatTrack('RightForearm', [0, 2.4], [[-0.78, 0, 0], [-0.78, 0, 0]]),
      ]);
      break;
    case 'driving':
      clip = new THREE.AnimationClip('driving', 1.6, [
        makeQuatTrack('Spine', [0, 1.6], [[-0.18, 0, 0], [-0.18, 0, 0]]),
        makeQuatTrack('Neck', [0, 1.6], [[0.14, 0, 0], [0.14, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 1.6], [[-1.38, 0, 0.08], [-1.38, 0, 0.08]]),
        makeQuatTrack('LeftShin', [0, 1.6], [[1.22, 0, 0], [1.22, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 1.6], [[-1.38, 0, -0.08], [-1.38, 0, -0.08]]),
        makeQuatTrack('RightShin', [0, 1.6], [[1.22, 0, 0], [1.22, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 1.6], [[-0.78, -0.1, 0.12], [-0.78, -0.1, 0.12]]),
        makeQuatTrack('LeftForearm', [0, 1.6], [[-0.64, 0, 0], [-0.64, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 1.6], [[-0.78, 0.1, -0.12], [-0.78, 0.1, -0.12]]),
        makeQuatTrack('RightForearm', [0, 1.6], [[-0.64, 0, 0], [-0.64, 0, 0]]),
      ]);
      break;
    case 'vehicle_entry':
    case 'vehicle_exit': {
      const rev = state === 'vehicle_exit';
      clip = new THREE.AnimationClip(state, 0.65, [
        makeQuatTrack('Hips', [0, 0.32, 0.65], rev ? [[0, 0.45, 0], [0, 0.25, 0], [0, 0, 0]] : [[0, 0, 0], [0, -0.35, 0], [0, -0.55, 0]]),
        makeQuatTrack('LeftThigh', [0, 0.32, 0.65], rev ? [[-1.1, 0, 0.1], [-0.45, 0, 0.15], [0, 0, 0]] : [[0, 0, 0], [-0.65, 0, 0.18], [-1.25, 0, 0.08]]),
        makeQuatTrack('LeftShin', [0, 0.32, 0.65], rev ? [[1.05, 0, 0], [0.55, 0, 0], [0.05, 0, 0]] : [[0.05, 0, 0], [0.85, 0, 0], [1.12, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.32, 0.65], rev ? [[-0.5, 0, -0.2], [-0.7, 0.2, -0.2], [0, 0, -0.06]] : [[0, 0, -0.06], [-0.85, 0.25, -0.18], [-0.6, 0.1, -0.12]]),
      ]);
      break;
    }
    case 'interact':
      clip = new THREE.AnimationClip('interact', 0.75, [
        makeQuatTrack('Chest', [0, 0.35, 0.75], [[0, 0, 0], [0.1, -0.18, 0], [0, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.35, 0.75], [[0, 0, -0.06], [-1.05, 0.15, -0.12], [0, 0, -0.06]]),
        makeQuatTrack('RightForearm', [0, 0.35, 0.75], [[-0.25, 0, 0], [-0.32, 0, 0], [-0.25, 0, 0]]),
      ]);
      break;
    case 'talk':
      clip = new THREE.AnimationClip('talk', 2.2, [
        makeQuatTrack('Chest', [0, 1.1, 2.2], [[0, -0.04, 0], [0.03, 0.06, 0], [0, -0.04, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 0.7, 1.4, 2.2], [[-0.25, 0.1, 0.12], [-0.62, 0.15, 0.22], [-0.38, 0.08, 0.16], [-0.25, 0.1, 0.12]]),
        makeQuatTrack('LeftForearm', [0, 0.7, 1.4, 2.2], [[-0.65, 0, 0], [-1.05, 0, 0], [-0.75, 0, 0], [-0.65, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.7, 1.4, 2.2], [[-0.22, -0.08, -0.12], [-0.42, -0.14, -0.18], [-0.75, -0.18, -0.24], [-0.22, -0.08, -0.12]]),
        makeQuatTrack('RightForearm', [0, 0.7, 1.4, 2.2], [[-0.7, 0, 0], [-0.85, 0, 0], [-1.1, 0, 0], [-0.7, 0, 0]]),
      ]);
      break;
    case 'phone_use':
      clip = new THREE.AnimationClip('phone_use', 2.4, [
        makeQuatTrack('Neck', [0, 2.4], [[0.22, 0, 0], [0.22, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 2.4], [[-0.58, 0.22, -0.14], [-0.58, 0.22, -0.14]]),
        makeQuatTrack('RightForearm', [0, 2.4], [[-1.35, 0, 0], [-1.35, 0, 0]]),
      ]);
      break;
    case 'greet':
      clip = new THREE.AnimationClip('greet', 1.2, [
        makeQuatTrack('Head', [0, 0.4, 0.9, 1.2], [[0, 0, 0], [0.12, 0, 0], [0, 0, 0], [0, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.35, 0.65, 0.95, 1.2], [[0, 0, -0.06], [-1.2, 0.2, -0.45], [-1.3, 0.2, -0.62], [-1.2, 0.2, -0.45], [0, 0, -0.06]]),
        makeQuatTrack('RightForearm', [0, 0.35, 0.65, 0.95, 1.2], [[-0.2, 0, 0], [-1.15, 0, 0], [-0.95, 0, 0], [-1.15, 0, 0], [-0.2, 0, 0]]),
      ]);
      break;
    case 'architect_work':
      clip = new THREE.AnimationClip('architect_work', 2.6, [
        makeQuatTrack('Spine', [0, 1.3, 2.6], [[0.14, -0.05, 0], [0.17, 0.05, 0], [0.14, -0.05, 0]]),
        makeQuatTrack('Neck', [0, 1.3, 2.6], [[0.18, 0.08, 0], [0.15, -0.08, 0], [0.18, 0.08, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 1.3, 2.6], [[-0.52, -0.16, 0.14], [-0.56, -0.12, 0.14], [-0.52, -0.16, 0.14]]),
        makeQuatTrack('LeftForearm', [0, 1.3, 2.6], [[-0.95, 0, 0], [-0.88, 0, 0], [-0.95, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.65, 1.3, 1.95, 2.6], [[-0.58, 0.18, -0.14], [-0.65, 0.05, -0.18], [-0.54, 0.22, -0.14], [-0.66, 0.1, -0.18], [-0.58, 0.18, -0.14]]),
        makeQuatTrack('RightForearm', [0, 0.65, 1.3, 1.95, 2.6], [[-0.95, 0, 0], [-0.82, 0, 0], [-1.05, 0, 0], [-0.86, 0, 0], [-0.95, 0, 0]]),
      ]);
      break;
    case 'listen':
      clip = new THREE.AnimationClip('listen', 2.6, [
        makeQuatTrack('Hips', [0, 1.3, 2.6], [[0, 0.03, 0.015], [0, -0.02, -0.01], [0, 0.03, 0.015]]),
        makeQuatTrack('Chest', [0, 1.3, 2.6], [[0.04, 0.04, 0], [0.06, -0.02, 0], [0.04, 0.04, 0]]),
        makeQuatTrack('Neck', [0, 0.65, 1.3, 1.95, 2.6], [
          [0.05, 0, 0],
          [0.14, 0.03, 0.02],
          [0.04, 0, 0],
          [0.12, -0.02, -0.02],
          [0.05, 0, 0],
        ]),
        makeQuatTrack('LeftUpperArm', [0, 1.3, 2.6], [[-0.12, 0.08, 0.08], [-0.16, 0.1, 0.08], [-0.12, 0.08, 0.08]]),
        makeQuatTrack('LeftForearm', [0, 1.3, 2.6], [[-0.55, 0, 0], [-0.62, 0, 0], [-0.55, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 1.3, 2.6], [[-0.12, -0.08, -0.08], [-0.16, -0.1, -0.08], [-0.12, -0.08, -0.08]]),
        makeQuatTrack('RightForearm', [0, 1.3, 2.6], [[-0.55, 0, 0], [-0.62, 0, 0], [-0.55, 0, 0]]),
      ]);
      break;
    case 'look_around':
      clip = new THREE.AnimationClip('look_around', 3.4, [
        makeQuatTrack('Hips', [0, 1.7, 3.4], [[0, 0.02, 0], [0, -0.02, 0], [0, 0.02, 0]]),
        makeQuatTrack('Chest', [0, 0.9, 1.7, 2.55, 3.4], [
          [0, 0, 0],
          [0.02, 0.14, 0],
          [0, 0, 0],
          [0.02, -0.14, 0],
          [0, 0, 0],
        ]),
        makeQuatTrack('Neck', [0, 0.85, 1.7, 2.55, 3.4], [
          [0, 0, 0],
          [-0.04, 0.34, 0.03],
          [0.02, 0, 0],
          [-0.04, -0.34, -0.03],
          [0, 0, 0],
        ]),
        makeQuatTrack('LeftUpperArm', [0, 1.7, 3.4], [[0.03, 0, 0.05], [0.05, 0, 0.06], [0.03, 0, 0.05]]),
        makeQuatTrack('LeftForearm', [0, 1.7, 3.4], [[-0.24, 0, 0], [-0.28, 0, 0], [-0.24, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 1.7, 3.4], [[0.03, 0, -0.05], [0.05, 0, -0.06], [0.03, 0, -0.05]]),
        makeQuatTrack('RightForearm', [0, 1.7, 3.4], [[-0.24, 0, 0], [-0.28, 0, 0], [-0.24, 0, 0]]),
      ]);
      break;
    case 'stand_up':
      clip = new THREE.AnimationClip('stand_up', 0.55, [
        makeQuatTrack('Spine', [0, 0.25, 0.55], [[0.14, 0, 0], [0.22, 0, 0], [0, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 0.28, 0.55], [[-1.32, 0, 0.06], [-0.62, 0, 0.05], [0, 0, 0]]),
        makeQuatTrack('LeftShin', [0, 0.28, 0.55], [[1.28, 0, 0], [0.72, 0, 0], [0.04, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 0.28, 0.55], [[-1.32, 0, -0.06], [-0.62, 0, -0.05], [0, 0, 0]]),
        makeQuatTrack('RightShin', [0, 0.28, 0.55], [[1.28, 0, 0], [0.72, 0, 0], [0.04, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 0.28, 0.55], [[-0.35, 0, 0.14], [-0.45, 0, 0.18], [0.03, 0, 0.05]]),
        makeQuatTrack('RightUpperArm', [0, 0.28, 0.55], [[-0.35, 0, -0.14], [-0.45, 0, -0.18], [0.03, 0, -0.05]]),
      ]);
      break;
    case 'reach_interact':
      clip = new THREE.AnimationClip('reach_interact', 0.8, [
        makeQuatTrack('Spine', [0, 0.4, 0.8], [[0, 0, 0], [0.16, -0.12, 0], [0, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.4, 0.8], [[0, 0, -0.06], [-1.32, 0.18, -0.1], [0, 0, -0.06]]),
        makeQuatTrack('RightForearm', [0, 0.4, 0.8], [[-0.25, 0, 0], [-0.18, 0, 0], [-0.25, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 0.4, 0.8], [[0, 0, 0.06], [-0.36, 0, 0.14], [0, 0, 0.06]]),
        makeQuatTrack('LeftForearm', [0, 0.4, 0.8], [[-0.25, 0, 0], [-0.48, 0, 0], [-0.25, 0, 0]]),
      ]);
      break;
    case 'carry_idle':
      clip = new THREE.AnimationClip('carry_idle', 2.2, [
        makeQuatTrack('Spine', [0, 1.1, 2.2], [[-0.04, 0, 0], [-0.06, 0, 0], [-0.04, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 1.1, 2.2], [[-0.58, 0.22, 0.1], [-0.6, 0.22, 0.1], [-0.58, 0.22, 0.1]]),
        makeQuatTrack('LeftForearm', [0, 1.1, 2.2], [[-1.08, 0, 0], [-1.1, 0, 0], [-1.08, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 1.1, 2.2], [[-0.58, -0.22, -0.1], [-0.6, -0.22, -0.1], [-0.58, -0.22, -0.1]]),
        makeQuatTrack('RightForearm', [0, 1.1, 2.2], [[-1.08, 0, 0], [-1.1, 0, 0], [-1.08, 0, 0]]),
      ]);
      break;
    case 'carry_walk': {
      const baseCarryWalk = buildLocomotionClip('carry_walk', 0.96, 0.44, 0.34, 0.08, 0.06, 0.04);
      const nonArmTracks = baseCarryWalk.tracks.filter(
        (t) =>
          !t.name.startsWith('LeftUpperArm') &&
          !t.name.startsWith('RightUpperArm') &&
          !t.name.startsWith('LeftForearm') &&
          !t.name.startsWith('RightForearm')
      );
      nonArmTracks.push(
        makeQuatTrack('LeftUpperArm', [0, 0.48, 0.96], [[-0.58, 0.22, 0.1], [-0.62, 0.22, 0.1], [-0.58, 0.22, 0.1]]),
        makeQuatTrack('LeftForearm', [0, 0.48, 0.96], [[-1.08, 0, 0], [-1.12, 0, 0], [-1.08, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.48, 0.96], [[-0.58, -0.22, -0.1], [-0.62, -0.22, -0.1], [-0.58, -0.22, -0.1]]),
        makeQuatTrack('RightForearm', [0, 0.48, 0.96], [[-1.08, 0, 0], [-1.12, 0, 0], [-1.08, 0, 0]])
      );
      clip = new THREE.AnimationClip('carry_walk', 0.96, nonArmTracks);
      break;
    }
    case 'climb_ladder':
      clip = new THREE.AnimationClip('climb_ladder', 0.9, [
        makeQuatTrack('Spine', [0, 0.45, 0.9], [[0.14, 0.05, 0], [0.14, -0.05, 0], [0.14, 0.05, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 0.45, 0.9], [[-2.05, 0, 0.12], [-0.95, 0, 0.12], [-2.05, 0, 0.12]]),
        makeQuatTrack('LeftForearm', [0, 0.45, 0.9], [[-0.55, 0, 0], [-1.15, 0, 0], [-0.55, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 0.45, 0.9], [[-0.95, 0, -0.12], [-2.05, 0, -0.12], [-0.95, 0, -0.12]]),
        makeQuatTrack('RightForearm', [0, 0.45, 0.9], [[-1.15, 0, 0], [-0.55, 0, 0], [-1.15, 0, 0]]),
        makeQuatTrack('LeftThigh', [0, 0.45, 0.9], [[-0.35, 0, 0.08], [-1.18, 0, 0.08], [-0.35, 0, 0.08]]),
        makeQuatTrack('LeftShin', [0, 0.45, 0.9], [[0.45, 0, 0], [1.22, 0, 0], [0.45, 0, 0]]),
        makeQuatTrack('RightThigh', [0, 0.45, 0.9], [[-1.18, 0, -0.08], [-0.35, 0, -0.08], [-1.18, 0, -0.08]]),
        makeQuatTrack('RightShin', [0, 0.45, 0.9], [[1.22, 0, 0], [0.45, 0, 0], [1.22, 0, 0]]),
      ]);
      break;
    case 'idle':
    default:
      clip = new THREE.AnimationClip('idle', 3.2, [
        makeQuatTrack('Hips', [0, 1.6, 3.2], [[0, 0.018, 0.012], [0, -0.018, -0.012], [0, 0.018, 0.012]]),
        makeQuatTrack('Chest', [0, 1.6, 3.2], [[0, 0, 0], [-0.025, 0, 0], [0, 0, 0]]),
        makeQuatTrack('LeftUpperArm', [0, 1.6, 3.2], [[0.03, 0, 0.048], [0.06, 0, 0.06], [0.03, 0, 0.048]]),
        makeQuatTrack('LeftForearm', [0, 1.6, 3.2], [[-0.22, 0, 0], [-0.27, 0, 0], [-0.22, 0, 0]]),
        makeQuatTrack('RightUpperArm', [0, 1.6, 3.2], [[0.03, 0, -0.048], [0.06, 0, -0.06], [0.03, 0, -0.048]]),
        makeQuatTrack('RightForearm', [0, 1.6, 3.2], [[-0.22, 0, 0], [-0.27, 0, 0], [-0.22, 0, 0]]),
      ]);
      break;
  }

  sharedClipCache.set(state, clip);
  return clip;
}

export interface CharacterAnimationUpdateParams {
  dt: number;
  elapsed: number;
  speedMs: number;
  isGrounded: boolean;
  isCrouching?: boolean;
  isSeated?: boolean;
  isDriving?: boolean;
  steeringAngle?: number;
  enteringVehicleTimer?: number;
  exitingVehicleTimer?: number;
  isTalking?: boolean;
  isListening?: boolean;
  isLookingAround?: boolean;
  isCarrying?: boolean;
  isClimbing?: boolean;
  climbVerticalSpeed?: number;
  standingUpTimer?: number;
  reachingTimer?: number;
  interactingTimer?: number;
  greetTimer?: number;
  usingPhone?: boolean;
  isArchitectWorking?: boolean;
  localForwardSpeed?: number;
  localRightSpeed?: number;
  turnRateRadPerSec?: number;
  worldX?: number;
  worldZ?: number;
  heading?: number;
  groundY?: number;
  sampleGroundHeightFn?: (x: number, z: number) => number;
  expression?: FacialExpressionState;
  lookTargetWorld?: { x: number; y: number; z: number } | null;
  walkStyle?: NPCWalkStyle;
  gesture?: CharacterGestureId;
  gesturePhase01?: number;
  bodyLanguage?: BodyLanguageStateId;
  windSpeedMs?: number;
  windDirX?: number;
  windDirZ?: number;
  distanceMeters?: number;
  isIndoors?: boolean;
  verticalSpeedMs?: number;
  forceGait?: 'stroll' | 'walk' | 'run' | 'wave';
}

export const STAGE3_CROSSFADE_SEC = 0.25;
export const STAGE3_LOCOMOTION_SPEEDS = {
  stroll: 0.8,
  walk: 1.3,
  run: 3.0,
} as const;

export interface CharacterJointAnatomicalHealth {
  valid: boolean;
  violations: string[];
}

export function clampAnatomicalJointLimits(sk: HumanoidSkeletonInstance): void {
  // Elbows never hyperextend backward (+X); forearms flex forward only (<= 0.06)
  sk.bones.LeftForearm.rotation.x = THREE.MathUtils.clamp(sk.bones.LeftForearm.rotation.x, -2.55, 0.06);
  sk.bones.RightForearm.rotation.x = THREE.MathUtils.clamp(sk.bones.RightForearm.rotation.x, -2.55, 0.06);
  // Knees never hyperextend backward (-X); shins flex backward (+X >= -0.05)
  sk.bones.LeftShin.rotation.x = THREE.MathUtils.clamp(sk.bones.LeftShin.rotation.x, -0.05, 2.35);
  sk.bones.RightShin.rotation.x = THREE.MathUtils.clamp(sk.bones.RightShin.rotation.x, -0.05, 2.35);
  // Neck & Head bounded to comfortable human viewing angles
  sk.bones.Head.rotation.y = THREE.MathUtils.clamp(sk.bones.Head.rotation.y, -0.85, 0.85);
  sk.bones.Head.rotation.x = THREE.MathUtils.clamp(sk.bones.Head.rotation.x, -0.55, 0.55);
  sk.bones.Neck.rotation.y = THREE.MathUtils.clamp(sk.bones.Neck.rotation.y, -0.55, 0.55);
  sk.bones.Neck.rotation.x = THREE.MathUtils.clamp(sk.bones.Neck.rotation.x, -0.45, 0.45);
}

export function computeJointAnatomicalHealth(
  sk: HumanoidSkeletonInstance
): CharacterJointAnatomicalHealth {
  const violations: string[] = [];
  if (sk.bones.LeftForearm.rotation.x > 0.1 || sk.bones.RightForearm.rotation.x > 0.1) {
    violations.push('elbow_hyperextension');
  }
  if (sk.bones.LeftShin.rotation.x < -0.1 || sk.bones.RightShin.rotation.x < -0.1) {
    violations.push('knee_hyperextension');
  }
  if (Math.abs(sk.bones.Head.rotation.y) > 0.9 || Math.abs(sk.bones.Head.rotation.x) > 0.65) {
    violations.push('head_over_rotation');
  }
  for (let i = 0; i < sk.boneList.length; i++) {
    const b = sk.boneList[i];
    if (
      !Number.isFinite(b.rotation.x) ||
      !Number.isFinite(b.rotation.y) ||
      !Number.isFinite(b.rotation.z)
    ) {
      violations.push(`non_finite_bone_${b.name}`);
    }
  }
  return { valid: violations.length === 0, violations };
}

/**
 * Deterministic LOD update interval in frames so nearby NPCs animate at full rate
 * while distant NPCs smoothly throttle skeletal mixer work.
 */
export function resolveCharacterAnimLodInterval(distanceMeters: number): 1 | 2 | 4 | 0 {
  if (distanceMeters < 35) return 1;
  if (distanceMeters < 90) return 2;
  if (distanceMeters < 180) return 4;
  return 0;
}

export const ALL_CHARACTER_ANIM_STATES: readonly CharacterAnimState[] = [
  'idle',
  'walk_slow',
  'walk',
  'walk_fast',
  'run',
  'sprint',
  'strafe_left',
  'strafe_right',
  'walk_back',
  'turn_left',
  'turn_right',
  'crouch_idle',
  'crouch_walk',
  'jump',
  'fall',
  'land',
  'sit',
  'stand_up',
  'vehicle_entry',
  'driving',
  'vehicle_exit',
  'interact',
  'reach_interact',
  'talk',
  'listen',
  'look_around',
  'carry_idle',
  'carry_walk',
  'climb_ladder',
  'phone_use',
  'greet',
  'architect_work',
] as const;

/**
 * Full AnimationMixer + State Machine + 2-Bone Foot/Steering IK + Smooth Facial Expression/Blink/Eye Controller.
 */
export class CharacterAnimationController {
  public readonly mixer: THREE.AnimationMixer;
  public currentState: CharacterAnimState = 'idle';
  private actions = new Map<CharacterAnimState, THREE.AnimationAction>();
  private stridePhase = 0;
  private blinkCooldown = 2.6;
  private blinkProgress = 0;
  private wasGrounded = true;
  private landTimer = 0;
  private lookYaw = 0;
  private lookPitch = 0;
  private squashY = 1;
  private saccadeState: EyeSaccadeState = createEyeSaccadeState(3);
  private hairSolver: HairPhysicsSolver;
  private latestHairOutput: HairPhysicsOutput = {
    tailPitchRad: 0,
    tailRollRad: 0,
    bounceOffsetM: 0,
    isSimulationActive: false,
  };
  private smoothedHeadTiltZ = 0;
  private readonly smoothedMorphs: Record<FacialMorphName, number> = {
    blink: 0,
    jawOpen: 0,
    smile: 0.08,
    concern: 0,
    surprised: 0,
    angry: 0,
    browTalk: 0,
    frown: 0,
    cheekRaise: 0.04,
  };

  constructor(
    public readonly skeletonInst: HumanoidSkeletonInstance,
    public readonly meshAssembly: CharacterMeshAssembly,
    initialHairStyle: HairStyleId = 'short_textured'
  ) {
    this.hairSolver = new HairPhysicsSolver(initialHairStyle);
    this.mixer = new THREE.AnimationMixer(skeletonInst.rootBone);
    const idleAction = this.getOrCreateAction('idle');
    idleAction.play();
  }

  public setHairStyleForPhysics(style: HairStyleId): void {
    if (this.hairSolver.getStyleMetadata().id !== style) {
      this.hairSolver = new HairPhysicsSolver(style);
    }
  }

  public getLatestHairPhysics(): HairPhysicsOutput {
    return this.latestHairOutput;
  }

  private getOrCreateAction(state: CharacterAnimState): THREE.AnimationAction {
    let action = this.actions.get(state);
    if (!action) {
      const clip = getHumanoidAnimationClip(state);
      action = this.mixer.clipAction(clip);
      if (
        state === 'jump' ||
        state === 'land' ||
        state === 'interact' ||
        state === 'reach_interact' ||
        state === 'greet' ||
        state === 'stand_up' ||
        state === 'vehicle_entry' ||
        state === 'vehicle_exit'
      ) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      this.actions.set(state, action);
    }
    return action;
  }

  public triggerJumpSquash(factor = 1.16) {
    this.squashY = factor;
  }

  public getSmoothedFacialWeights(): Readonly<Record<FacialMorphName, number>> {
    return this.smoothedMorphs;
  }

  public resolveTargetState(p: CharacterAnimationUpdateParams): CharacterAnimState {
    if ((p.enteringVehicleTimer ?? 0) > 0.05) return 'vehicle_entry';
    if ((p.exitingVehicleTimer ?? 0) > 0.05) return 'vehicle_exit';
    if (p.isDriving) return 'driving';
    if (p.isClimbing) return 'climb_ladder';
    if ((p.standingUpTimer ?? 0) > 0.05) return 'stand_up';
    if (p.isSeated) return 'sit';
    if (p.isArchitectWorking) return 'architect_work';
    if (p.usingPhone) return 'phone_use';
    if ((p.reachingTimer ?? 0) > 0.05) return 'reach_interact';
    if ((p.interactingTimer ?? 0) > 0.05) return 'interact';
    if ((p.greetTimer ?? 0) > 0.05 || p.forceGait === 'wave') return 'greet';

    if (!p.isGrounded) return 'jump';
    if (this.landTimer > 0) return 'land';

    if (p.isCrouching) {
      return p.speedMs > 0.25 ? 'crouch_walk' : 'crouch_idle';
    }

    if (p.speedMs > 0.28) {
      if (p.forceGait === 'run') return 'run';
      if (p.forceGait === 'walk') return 'walk';
      if (p.forceGait === 'stroll') return 'walk_slow';
      if (p.isCarrying) return 'carry_walk';
      const fwd = p.localForwardSpeed ?? p.speedMs;
      const right = p.localRightSpeed ?? 0;
      if (Math.abs(right) > Math.abs(fwd) * 1.25 && p.speedMs < 6.2) {
        return right > 0 ? 'strafe_right' : 'strafe_left';
      }
      if (fwd < -0.35 && p.speedMs < 5.5) {
        return 'walk_back';
      }
      if (p.speedMs >= 7.8) return 'sprint';
      if (p.speedMs >= 5.6) return 'run';
      if (p.speedMs >= 3.4) return 'walk_fast';
      if (p.speedMs >= 1.25) return 'walk';
      return 'walk_slow';
    }

    if (p.isCarrying) return 'carry_idle';
    if (Math.abs(p.turnRateRadPerSec ?? 0) > 0.85) {
      return (p.turnRateRadPerSec ?? 0) > 0 ? 'turn_left' : 'turn_right';
    }
    if (p.isTalking) return 'talk';
    if (p.isListening) return 'listen';
    if (p.isLookingAround) return 'look_around';
    return 'idle';
  }

  private transitionTo(nextState: CharacterAnimState, fadeSec = 0.16) {
    if (nextState === this.currentState) return;
    const prev = this.getOrCreateAction(this.currentState);
    const next = this.getOrCreateAction(nextState);
    next.reset();
    next.play();
    prev.crossFadeTo(next, fadeSec, true);
    this.currentState = nextState;
  }

  public update(params: CharacterAnimationUpdateParams) {
    const dt = Math.min(params.dt, 0.12);
    const walkStyle = WALK_STYLE_TUNINGS[params.walkStyle ?? 'relaxed'];

    if (!this.wasGrounded && params.isGrounded) {
      this.landTimer = 0.26;
      this.squashY = 0.84;
    }
    this.wasGrounded = params.isGrounded;
    if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - dt);
    }

    const nextState = this.resolveTargetState(params);
    const fadeSec =
      nextState === 'jump' ||
      nextState === 'land' ||
      nextState === 'interact' ||
      nextState === 'reach_interact' ||
      nextState === 'stand_up'
        ? 0.08
        : STAGE3_CROSSFADE_SEC;
    this.transitionTo(nextState, fadeSec);

    // Distance-coupled playback timeScale so feet never skate on acceleration/deceleration
    const activeAction = this.getOrCreateAction(this.currentState);
    if (this.currentState === 'climb_ladder') {
      const climbSpd = Math.abs(params.climbVerticalSpeed ?? 0);
      activeAction.timeScale = climbSpd > 0.08 ? THREE.MathUtils.clamp(climbSpd / 1.4, 0.5, 1.8) : 0;
    } else if (
      this.currentState === 'walk_slow' ||
      this.currentState === 'walk' ||
      this.currentState === 'walk_fast' ||
      this.currentState === 'run' ||
      this.currentState === 'sprint' ||
      this.currentState === 'crouch_walk' ||
      this.currentState === 'carry_walk' ||
      this.currentState === 'strafe_left' ||
      this.currentState === 'strafe_right' ||
      this.currentState === 'walk_back'
    ) {
      const refSpeed =
        this.currentState === 'sprint'
          ? 9.2
          : this.currentState === 'run'
          ? params.forceGait === 'run'
            ? STAGE3_LOCOMOTION_SPEEDS.run
            : 6.6
          : this.currentState === 'walk_fast'
          ? 4.6
          : this.currentState === 'walk_slow'
          ? STAGE3_LOCOMOTION_SPEEDS.stroll
          : params.forceGait === 'walk'
          ? STAGE3_LOCOMOTION_SPEEDS.walk
          : 2.0;
      const rate = THREE.MathUtils.clamp(
        (params.speedMs / refSpeed) * walkStyle.cadenceMultiplier,
        0.55,
        1.65
      );
      activeAction.timeScale = rate;
      this.stridePhase += params.speedMs * 2.15 * walkStyle.cadenceMultiplier * dt;
    } else {
      activeAction.timeScale = 1.0;
    }

    // Reset bones to rest orientation before mixer evaluation so un-tracked bones
    // (such as Head during idle/walk or Feet after driving) never accumulate or freeze offsets.
    for (let i = 0; i < this.skeletonInst.boneList.length; i++) {
      this.skeletonInst.boneList[i].quaternion.set(0, 0, 0, 1);
    }

    // Advance mixer
    this.mixer.update(dt);

    // Subtle walk style modifier on spine & pelvis bob
    const baseHipY = this.skeletonInst.hipBaseHeight;
    let hipOffsetY = 0;

    if (params.isDriving) {
      hipOffsetY = -0.44;
    } else if (params.isSeated) {
      hipOffsetY = -0.36;
    } else if (params.isCrouching) {
      hipOffsetY = -0.24;
    } else if (params.speedMs > 0.25 && params.isGrounded && !params.isClimbing) {
      hipOffsetY = Math.abs(Math.cos(this.stridePhase)) * 0.032 * walkStyle.strideLiftScale - 0.014;
      this.skeletonInst.bones.Spine.rotation.x += walkStyle.spineLeanRad;
      this.skeletonInst.bones.LeftUpperArm.rotation.x *= walkStyle.armSwingScale;
      this.skeletonInst.bones.RightUpperArm.rotation.x *= walkStyle.armSwingScale;
      this.skeletonInst.bones.Hips.rotation.z *= walkStyle.hipSwayScale;
    }

    // Smooth squash/stretch recovery on hips scale
    this.squashY = THREE.MathUtils.damp(this.squashY, 1.0, 12, dt);
    const invXZ = 1 / Math.sqrt(Math.max(0.75, this.squashY));
    this.skeletonInst.bones.Hips.scale.set(invXZ, this.squashY, invXZ);

    // Terrain/Slope Foot-Contact IK adaptation
    if (
      !params.isSeated &&
      !params.isDriving &&
      !params.isClimbing &&
      params.sampleGroundHeightFn &&
      typeof params.worldX === 'number' &&
      typeof params.worldZ === 'number' &&
      typeof params.groundY === 'number'
    ) {
      const ik = computeFootGroundAdaptation(
        params.worldX,
        params.worldZ,
        params.heading ?? 0,
        params.groundY,
        params.sampleGroundHeightFn,
        this.stridePhase,
        params.speedMs > 0.25,
        params.isGrounded
      );
      hipOffsetY += ik.pelvisDropY;
      if (ik.leftFootLiftY > 0.015) {
        _ikTarget.set(
          0,
          -(this.skeletonInst.thighLength + this.skeletonInst.shinLength - ik.leftFootLiftY),
          0.04
        );
        const lAngles = solveTwoBoneIKAngles(
          this.skeletonInst.thighLength,
          this.skeletonInst.shinLength,
          _ikTarget,
          1
        );
        this.skeletonInst.bones.LeftThigh.rotation.x = THREE.MathUtils.lerp(
          this.skeletonInst.bones.LeftThigh.rotation.x,
          lAngles.hipAngleX,
          0.42
        );
        this.skeletonInst.bones.LeftShin.rotation.x = THREE.MathUtils.lerp(
          this.skeletonInst.bones.LeftShin.rotation.x,
          lAngles.kneeAngleX,
          0.42
        );
      }
      if (ik.rightFootLiftY > 0.015) {
        _ikTarget.set(
          0,
          -(this.skeletonInst.thighLength + this.skeletonInst.shinLength - ik.rightFootLiftY),
          0.04
        );
        const rAngles = solveTwoBoneIKAngles(
          this.skeletonInst.thighLength,
          this.skeletonInst.shinLength,
          _ikTarget,
          1
        );
        this.skeletonInst.bones.RightThigh.rotation.x = THREE.MathUtils.lerp(
          this.skeletonInst.bones.RightThigh.rotation.x,
          rAngles.hipAngleX,
          0.42
        );
        this.skeletonInst.bones.RightShin.rotation.x = THREE.MathUtils.lerp(
          this.skeletonInst.bones.RightShin.rotation.x,
          rAngles.kneeAngleX,
          0.42
        );
      }
      this.skeletonInst.bones.LeftFoot.rotation.x += ik.leftAnklePitch;
      this.skeletonInst.bones.RightFoot.rotation.x += ik.rightAnklePitch;
    }

    this.skeletonInst.bones.Hips.position.y = baseHipY + hipOffsetY;

    // Phase 90 Body Language & Hand Articulation Layer
    const bodyLanguageId: BodyLanguageStateId =
      params.bodyLanguage ??
      (this.currentState === 'talk' || this.currentState === 'listen'
        ? 'conversational'
        : this.currentState === 'architect_work'
        ? 'professional'
        : 'relaxed');

    applyBodyLanguagePosture({
      sk: this.skeletonInst,
      state: bodyLanguageId,
      elapsed: params.elapsed,
      speedMs: params.speedMs,
      isDriving: params.isDriving,
      isSeated: params.isSeated,
      isClimbing: params.isClimbing,
    });

    if (params.gesture && params.gesture !== 'none' && !params.isDriving && !params.isClimbing) {
      applyGestureOverlay({
        sk: this.skeletonInst,
        gesture: params.gesture,
        phase01: params.gesturePhase01 ?? 0.5,
        elapsed: params.elapsed,
      });
    }

    // Steering Wheel Arm IK + Grip Overlay when driving
    if (params.isDriving) {
      const steer = params.steeringAngle ?? 0;
      this.skeletonInst.bones.LeftUpperArm.rotation.x = -0.72 + steer * 0.35;
      this.skeletonInst.bones.RightUpperArm.rotation.x = -0.72 - steer * 0.35;
      this.skeletonInst.bones.LeftHand.rotation.z = steer * 0.45;
      this.skeletonInst.bones.RightHand.rotation.z = steer * 0.45;
      for (const side of ['Left', 'Right'] as const) {
        for (const f of ['Index', 'Middle', 'Ring', 'Pinky'] as const) {
          this.skeletonInst.bones[`${side}${f}1` as HumanoidBoneName].rotation.x = -0.85;
          this.skeletonInst.bones[`${side}${f}2` as HumanoidBoneName].rotation.x = -0.95;
        }
      }
    }

    // Phase 86 Eye Tracking, Micro-Saccades & Facial LOD
    const distanceM = params.distanceMeters ?? 0;
    const facialLod = resolveFacialLodTier(distanceM);
    stepEyeSaccadeState(
      this.saccadeState,
      dt,
      params.elapsed,
      facialLod,
      Boolean(params.isTalking || params.isListening)
    );

    const blSpec = BODY_LANGUAGE_SPECS[bodyLanguageId] ?? BODY_LANGUAGE_SPECS.relaxed;
    let targetYaw =
      this.currentState === 'look_around'
        ? Math.sin(params.elapsed * 1.4) * 0.42
        : Math.sin(params.elapsed * 0.55) * 0.07;
    let targetPitch =
      (this.currentState === 'listen' ? Math.sin(params.elapsed * 2.6) * 0.08 + 0.04 : 0) +
      blSpec.headPitchOffsetRad;
    if (
      params.lookTargetWorld &&
      typeof params.worldX === 'number' &&
      typeof params.worldZ === 'number' &&
      typeof params.groundY === 'number'
    ) {
      const dx = params.lookTargetWorld.x - params.worldX;
      const dz = params.lookTargetWorld.z - params.worldZ;
      const dy = params.lookTargetWorld.y - (params.groundY + 1.58);
      const flatDist = Math.hypot(dx, dz);
      if (flatDist > 0.25 && flatDist < 18) {
        let relYaw = Math.atan2(dx, dz) - (params.heading ?? 0);
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        if (Math.abs(relYaw) < 1.25) {
          targetYaw = THREE.MathUtils.clamp(relYaw, -0.72, 0.72);
          targetPitch = THREE.MathUtils.clamp(-Math.atan2(dy, flatDist), -0.35, 0.35);
        }
      }
    }
    this.lookYaw = THREE.MathUtils.damp(this.lookYaw, targetYaw, 6.5, dt);
    this.lookPitch = THREE.MathUtils.damp(this.lookPitch, targetPitch, 6.5, dt);

    // Facial Morph Animation: Automatic Blinking, Dialogue Lip Sync & Smooth 12-Expression Blending
    this.blinkCooldown -= dt;
    if (this.blinkCooldown <= 0) {
      this.blinkProgress += dt / 0.16;
      if (this.blinkProgress >= 1) {
        this.blinkProgress = 0;
        this.blinkCooldown = 2.6 + ((Math.sin(params.elapsed * 3.7) + 1) * 0.5) * 2.4;
      }
    }
    const blinkVal = this.blinkProgress > 0 ? Math.sin(this.blinkProgress * Math.PI) : 0;

    const exprTargets = computeFacialExpressionTargets({
      expression:
        params.expression ??
        (params.isListening ? 'listening' : blSpec.defaultExpression),
      isTalking: params.isTalking,
      isListening: params.isListening,
      elapsed: params.elapsed,
      blinkWave: blinkVal,
      lod: facialLod,
    });

    this.smoothedHeadTiltZ = THREE.MathUtils.damp(
      this.smoothedHeadTiltZ,
      exprTargets.headTiltZ + blSpec.headTiltZRad * 0.5,
      6.0,
      dt
    );

    if (this.currentState === 'greet') {
      this.skeletonInst.bones.Head.rotation.y += this.lookYaw * 0.72;
      this.skeletonInst.bones.Head.rotation.x += this.lookPitch * 0.65;
    } else {
      this.skeletonInst.bones.Head.rotation.set(
        this.lookPitch * 0.65 + exprTargets.headPitchBias,
        this.lookYaw * 0.72,
        this.smoothedHeadTiltZ
      );
    }

    const eyeYaw = THREE.MathUtils.clamp(this.lookYaw * 0.55 + this.saccadeState.saccadeYaw, -0.45, 0.45);
    const eyePitch = THREE.MathUtils.clamp(this.lookPitch * 0.6 + this.saccadeState.saccadePitch, -0.35, 0.35);
    this.skeletonInst.bones.LeftEye.rotation.set(eyePitch, eyeYaw, 0);
    this.skeletonInst.bones.RightEye.rotation.set(eyePitch, eyeYaw, 0);

    // Clamp anatomical joint bounds after procedural layers
    clampAnatomicalJointLimits(this.skeletonInst);

    const exprAlpha = 1 - Math.exp(-9.5 * Math.max(0.001, dt));
    this.smoothedMorphs.blink = exprTargets.morphs.blink;
    this.smoothedMorphs.jawOpen = THREE.MathUtils.lerp(
      this.smoothedMorphs.jawOpen,
      exprTargets.morphs.jawOpen,
      Math.min(1, exprAlpha * 2.4)
    );
    this.smoothedMorphs.smile = THREE.MathUtils.lerp(
      this.smoothedMorphs.smile,
      exprTargets.morphs.smile,
      exprAlpha
    );
    this.smoothedMorphs.concern = THREE.MathUtils.lerp(
      this.smoothedMorphs.concern,
      exprTargets.morphs.concern,
      exprAlpha
    );
    this.smoothedMorphs.surprised = THREE.MathUtils.lerp(
      this.smoothedMorphs.surprised,
      exprTargets.morphs.surprised,
      exprAlpha
    );
    this.smoothedMorphs.angry = THREE.MathUtils.lerp(
      this.smoothedMorphs.angry,
      exprTargets.morphs.angry,
      exprAlpha
    );
    this.smoothedMorphs.browTalk = THREE.MathUtils.lerp(
      this.smoothedMorphs.browTalk,
      exprTargets.morphs.browTalk,
      exprAlpha
    );
    this.smoothedMorphs.frown = THREE.MathUtils.lerp(
      this.smoothedMorphs.frown,
      exprTargets.morphs.frown,
      exprAlpha
    );
    this.smoothedMorphs.cheekRaise = THREE.MathUtils.lerp(
      this.smoothedMorphs.cheekRaise,
      exprTargets.morphs.cheekRaise,
      exprAlpha
    );

    if (facialLod !== 'very_far') {
      this.meshAssembly.setExpressionWeights(this.smoothedMorphs);
      // Subtle Jaw Bone Sync alongside Facial Morph
      this.skeletonInst.bones.Jaw.rotation.x = this.smoothedMorphs.jawOpen * 0.14;
    }

    // Phase 88 Wind- & Motion-Coupled Secondary Hair Physics
    this.latestHairOutput = this.hairSolver.step({
      dt,
      elapsed: params.elapsed,
      forwardSpeedMs: params.localForwardSpeed ?? params.speedMs,
      verticalSpeedMs: params.verticalSpeedMs ?? 0,
      turnRateRadPerSec: params.turnRateRadPerSec ?? 0,
      windSpeedMs: params.windSpeedMs ?? 2.4,
      windDirX: params.windDirX ?? 0.8,
      windDirZ: params.windDirZ ?? 0.6,
      characterHeadingRad: params.heading ?? 0,
      distanceMeters: distanceM,
      isIndoors: params.isIndoors,
    });
    if (this.meshAssembly.hairDynamicPivot) {
      this.meshAssembly.hairDynamicPivot.rotation.set(
        this.latestHairOutput.tailPitchRad,
        0,
        this.latestHairOutput.tailRollRad
      );
      this.meshAssembly.hairDynamicPivot.position.y =
        0.112 * (this.meshAssembly.rootGroup.scale.y || 1) + this.latestHairOutput.bounceOffsetM;
    }

    // Phase 87 Near-LOD Clothing Secondary Subtle Sway
    const clothSway = computeClothingSecondaryMotion({
      speedMs: params.speedMs,
      stridePhase: this.stridePhase,
      elapsed: params.elapsed,
      windStrength01: Math.min(1, (params.windSpeedMs ?? 2.4) / 14),
      distanceMeters: distanceM,
      isLooseGarment: true,
    });
    if (clothSway.sleeveLagRad !== 0) {
      this.skeletonInst.bones.LeftClavicle.rotation.x += clothSway.collarFlutterRad;
      this.skeletonInst.bones.RightClavicle.rotation.x -= clothSway.collarFlutterRad;
    }
  }

  public dispose() {
    this.mixer.stopAllAction();
    this.actions.clear();
  }
}
