import * as THREE from 'three';
import {
  HumanoidBoneName,
  HumanoidSkeletonInstance,
} from './humanoidSkeleton';
import { applyHandPoseToSkeleton, HandPosePresetId } from './bodyAnatomyPhase87';
import { UnifiedFacialExpressionState } from './facialRealismPhase86';
import { NpcEmotionState } from '../npcs/npcSocialInteractionSystem';

// ============================================================================
// PHASE 90 — ADVANCED HUMAN MOVEMENT, GESTURES & BODY LANGUAGE
// Reusable 11-gesture upper-body & finger library, 8 coordinated body-language
// posture states, contextual NPC social behavior mapping, and safe bone overlay
// evaluation compatible with anatomical joint clamps.
// ============================================================================

export type CharacterGestureId =
  | 'none'
  | 'wave'
  | 'point'
  | 'greet'
  | 'handshake'
  | 'thumbs_up'
  | 'explain'
  | 'call_over'
  | 'show_directions'
  | 'confused_shrug'
  | 'agree_nod'
  | 'disagree_shake';

export const ALL_CHARACTER_GESTURES: readonly CharacterGestureId[] = [
  'none',
  'wave',
  'point',
  'greet',
  'handshake',
  'thumbs_up',
  'explain',
  'call_over',
  'show_directions',
  'confused_shrug',
  'agree_nod',
  'disagree_shake',
] as const;

export type BodyLanguageStateId =
  | 'relaxed'
  | 'alert'
  | 'confident'
  | 'tired'
  | 'curious'
  | 'nervous'
  | 'conversational'
  | 'professional';

export const ALL_BODY_LANGUAGE_STATES: readonly BodyLanguageStateId[] = [
  'relaxed',
  'alert',
  'confident',
  'tired',
  'curious',
  'nervous',
  'conversational',
  'professional',
] as const;

export interface BodyLanguagePostureSpec {
  id: BodyLanguageStateId;
  spinePitchRad: number;
  chestPitchRad: number;
  headPitchOffsetRad: number;
  headTiltZRad: number;
  shoulderDropRad: number;
  armRelaxSpreadRad: number;
  breathingRateHz: number;
  breathingAmpRad: number;
  defaultHandPose: HandPosePresetId;
  defaultExpression: UnifiedFacialExpressionState;
}

export const BODY_LANGUAGE_SPECS: Record<BodyLanguageStateId, BodyLanguagePostureSpec> = {
  relaxed: {
    id: 'relaxed',
    spinePitchRad: 0.01,
    chestPitchRad: 0.0,
    headPitchOffsetRad: 0.0,
    headTiltZRad: 0.015,
    shoulderDropRad: 0.03,
    armRelaxSpreadRad: 0.045,
    breathingRateHz: 0.28,
    breathingAmpRad: 0.018,
    defaultHandPose: 'relaxed',
    defaultExpression: 'neutral',
  },
  alert: {
    id: 'alert',
    spinePitchRad: -0.025,
    chestPitchRad: -0.02,
    headPitchOffsetRad: -0.03,
    headTiltZRad: 0.0,
    shoulderDropRad: -0.02,
    armRelaxSpreadRad: 0.06,
    breathingRateHz: 0.42,
    breathingAmpRad: 0.025,
    defaultHandPose: 'walk_swing',
    defaultExpression: 'concentrating',
  },
  confident: {
    id: 'confident',
    spinePitchRad: -0.04,
    chestPitchRad: -0.035,
    headPitchOffsetRad: -0.025,
    headTiltZRad: 0.0,
    shoulderDropRad: -0.025,
    armRelaxSpreadRad: 0.075,
    breathingRateHz: 0.26,
    breathingAmpRad: 0.02,
    defaultHandPose: 'relaxed',
    defaultExpression: 'happy',
  },
  tired: {
    id: 'tired',
    spinePitchRad: 0.085,
    chestPitchRad: 0.06,
    headPitchOffsetRad: 0.09,
    headTiltZRad: -0.025,
    shoulderDropRad: 0.07,
    armRelaxSpreadRad: 0.025,
    breathingRateHz: 0.22,
    breathingAmpRad: 0.032,
    defaultHandPose: 'relaxed',
    defaultExpression: 'tired',
  },
  curious: {
    id: 'curious',
    spinePitchRad: 0.035,
    chestPitchRad: 0.02,
    headPitchOffsetRad: -0.02,
    headTiltZRad: 0.075,
    shoulderDropRad: 0.01,
    armRelaxSpreadRad: 0.05,
    breathingRateHz: 0.32,
    breathingAmpRad: 0.02,
    defaultHandPose: 'conversational',
    defaultExpression: 'curious',
  },
  nervous: {
    id: 'nervous',
    spinePitchRad: 0.045,
    chestPitchRad: 0.03,
    headPitchOffsetRad: 0.03,
    headTiltZRad: -0.03,
    shoulderDropRad: -0.03,
    armRelaxSpreadRad: 0.018,
    breathingRateHz: 0.52,
    breathingAmpRad: 0.028,
    defaultHandPose: 'grip_object',
    defaultExpression: 'worried',
  },
  conversational: {
    id: 'conversational',
    spinePitchRad: 0.015,
    chestPitchRad: -0.01,
    headPitchOffsetRad: -0.01,
    headTiltZRad: 0.035,
    shoulderDropRad: 0.01,
    armRelaxSpreadRad: 0.055,
    breathingRateHz: 0.34,
    breathingAmpRad: 0.02,
    defaultHandPose: 'conversational',
    defaultExpression: 'happy',
  },
  professional: {
    id: 'professional',
    spinePitchRad: -0.02,
    chestPitchRad: -0.02,
    headPitchOffsetRad: 0,
    headTiltZRad: 0,
    shoulderDropRad: -0.01,
    armRelaxSpreadRad: 0.04,
    breathingRateHz: 0.27,
    breathingAmpRad: 0.014,
    defaultHandPose: 'relaxed',
    defaultExpression: 'concentrating',
  },
};

/**
 * Applies smooth coordinated body-language posture & natural hand pose onto the rig,
 * scaled appropriately so it complements locomotion rather than stiffly locking limbs.
 */
export function applyBodyLanguagePosture(params: {
  sk: HumanoidSkeletonInstance;
  state: BodyLanguageStateId;
  elapsed: number;
  speedMs: number;
  isDriving?: boolean;
  isSeated?: boolean;
  isClimbing?: boolean;
}): void {
  const { sk, state, elapsed, speedMs } = params;
  const spec = BODY_LANGUAGE_SPECS[state] ?? BODY_LANGUAGE_SPECS.relaxed;

  if (params.isDriving || params.isClimbing) return;

  const breath = Math.sin(elapsed * spec.breathingRateHz * Math.PI * 2) * spec.breathingAmpRad;
  sk.bones.Spine.rotation.x += spec.spinePitchRad;
  sk.bones.Chest.rotation.x += spec.chestPitchRad + breath;
  sk.bones.UpperChest.rotation.x += breath * 0.6;

  // Shoulders lift/drop subtly with posture & breathing
  sk.bones.LeftClavicle.rotation.z += spec.shoulderDropRad + breath * 0.4;
  sk.bones.RightClavicle.rotation.z -= spec.shoulderDropRad + breath * 0.4;

  // Natural hand finger curl when not driving
  if (speedMs < 0.35 && !params.isSeated) {
    sk.bones.LeftUpperArm.rotation.z += spec.armRelaxSpreadRad;
    sk.bones.RightUpperArm.rotation.z -= spec.armRelaxSpreadRad;
    if (state === 'nervous') {
      // Subtle fidgeting hand tension
      const fidget = Math.sin(elapsed * 4.2) * 0.05;
      sk.bones.RightForearm.rotation.x = Math.min(-0.32 + fidget, sk.bones.RightForearm.rotation.x);
    }
    applyHandPoseToSkeleton(sk, 'Left', spec.defaultHandPose, 0.72);
    applyHandPoseToSkeleton(sk, 'Right', spec.defaultHandPose, 0.72);
  } else if (speedMs >= 0.35) {
    applyHandPoseToSkeleton(sk, 'Left', 'walk_swing', 0.65);
    applyHandPoseToSkeleton(sk, 'Right', 'walk_swing', 0.65);
  }
}

/**
 * Applies a blended 1-shot or rhythmic hand/arm/head gesture cleanly over the base pose.
 * Progress `phase01` runs from 0 -> 1 over the gesture duration.
 */
export function applyGestureOverlay(params: {
  sk: HumanoidSkeletonInstance;
  gesture: CharacterGestureId;
  phase01: number;
  elapsed: number;
  blendWeight?: number;
}): void {
  const { sk, gesture, phase01, elapsed } = params;
  if (gesture === 'none') return;

  const w =
    (params.blendWeight ?? 1.0) *
    Math.sin(THREE.MathUtils.clamp(phase01, 0, 1) * Math.PI);
  if (w <= 0.01) return;

  const b = sk.bones;
  const lerpBoneX = (name: HumanoidBoneName, target: number) => {
    b[name].rotation.x = THREE.MathUtils.lerp(b[name].rotation.x, target, w);
  };
  const lerpBoneY = (name: HumanoidBoneName, target: number) => {
    b[name].rotation.y = THREE.MathUtils.lerp(b[name].rotation.y, target, w);
  };
  const lerpBoneZ = (name: HumanoidBoneName, target: number) => {
    b[name].rotation.z = THREE.MathUtils.lerp(b[name].rotation.z, target, w);
  };

  switch (gesture) {
    case 'wave': {
      lerpBoneX('RightUpperArm', -1.85);
      lerpBoneZ('RightUpperArm', -0.45);
      lerpBoneX('RightForearm', -0.65 + Math.sin(elapsed * 12) * 0.28);
      lerpBoneZ('RightForearm', Math.sin(elapsed * 12) * 0.16);
      applyHandPoseToSkeleton(sk, 'Right', 'wave', w);
      break;
    }
    case 'greet': {
      lerpBoneX('RightUpperArm', -1.15);
      lerpBoneZ('RightUpperArm', -0.32);
      lerpBoneX('RightForearm', -1.25 + Math.sin(elapsed * 7) * 0.18);
      lerpBoneX('Head', b.Head.rotation.x + 0.14);
      applyHandPoseToSkeleton(sk, 'Right', 'open_greet', w);
      break;
    }
    case 'point': {
      lerpBoneX('RightUpperArm', -1.42);
      lerpBoneZ('RightUpperArm', -0.06);
      lerpBoneX('RightForearm', -0.14);
      lerpBoneY('Chest', -0.12);
      applyHandPoseToSkeleton(sk, 'Right', 'point', w);
      break;
    }
    case 'handshake': {
      lerpBoneX('RightUpperArm', -0.82);
      lerpBoneZ('RightUpperArm', -0.08);
      lerpBoneX('RightForearm', -0.68 + Math.sin(elapsed * 11) * 0.1);
      lerpBoneX('Spine', b.Spine.rotation.x + 0.08);
      applyHandPoseToSkeleton(sk, 'Right', 'open_greet', w);
      break;
    }
    case 'thumbs_up': {
      lerpBoneX('RightUpperArm', -0.78);
      lerpBoneZ('RightUpperArm', -0.18);
      lerpBoneX('RightForearm', -1.28);
      applyHandPoseToSkeleton(sk, 'Right', 'thumbs_up', w);
      break;
    }
    case 'explain': {
      const beat = Math.sin(elapsed * 6.5);
      lerpBoneX('LeftUpperArm', -0.45 + beat * 0.12);
      lerpBoneZ('LeftUpperArm', 0.24);
      lerpBoneX('LeftForearm', -1.05 - beat * 0.18);
      lerpBoneX('RightUpperArm', -0.48 - beat * 0.12);
      lerpBoneZ('RightUpperArm', -0.24);
      lerpBoneX('RightForearm', -1.08 + beat * 0.18);
      applyHandPoseToSkeleton(sk, 'Left', 'conversational', w);
      applyHandPoseToSkeleton(sk, 'Right', 'conversational', w);
      break;
    }
    case 'call_over': {
      const beckon = Math.sin(elapsed * 9.5);
      lerpBoneX('RightUpperArm', -1.35);
      lerpBoneZ('RightUpperArm', -0.26);
      lerpBoneX('RightForearm', -0.95 - beckon * 0.42);
      applyHandPoseToSkeleton(sk, 'Right', 'open_greet', w);
      break;
    }
    case 'show_directions': {
      const sweep = Math.sin(phase01 * Math.PI * 1.5);
      lerpBoneX('RightUpperArm', -1.05);
      lerpBoneZ('RightUpperArm', -0.25 - sweep * 0.3);
      lerpBoneX('RightForearm', -0.32);
      lerpBoneY('Chest', -sweep * 0.18);
      applyHandPoseToSkeleton(sk, 'Right', 'open_greet', w);
      break;
    }
    case 'confused_shrug': {
      lerpBoneZ('LeftClavicle', 0.18);
      lerpBoneZ('RightClavicle', -0.18);
      lerpBoneX('LeftUpperArm', -0.32);
      lerpBoneZ('LeftUpperArm', 0.32);
      lerpBoneX('LeftForearm', -1.18);
      lerpBoneX('RightUpperArm', -0.32);
      lerpBoneZ('RightUpperArm', -0.32);
      lerpBoneX('RightForearm', -1.18);
      lerpBoneZ('Head', 0.12);
      applyHandPoseToSkeleton(sk, 'Left', 'open_greet', w);
      applyHandPoseToSkeleton(sk, 'Right', 'open_greet', w);
      break;
    }
    case 'agree_nod': {
      const nod = Math.sin(elapsed * 8.2) * 0.16;
      lerpBoneX('Head', b.Head.rotation.x + 0.12 + nod);
      lerpBoneX('Neck', b.Neck.rotation.x + nod * 0.5);
      break;
    }
    case 'disagree_shake': {
      const shake = Math.sin(elapsed * 10.5) * 0.24;
      lerpBoneY('Head', b.Head.rotation.y + shake);
      lerpBoneY('Neck', b.Neck.rotation.y + shake * 0.4);
      break;
    }
  }
}

/**
 * Maps NPC emotion, activity, and occupation into coherent facial expression,
 * body language, and occasional natural gestures.
 */
export function resolveNpcContextualBehavior(params: {
  emotion: NpcEmotionState;
  isTalking: boolean;
  isGreeting: boolean;
  distanceMeters: number;
  elapsed: number;
  seedOffset: number;
}): {
  expression: UnifiedFacialExpressionState;
  bodyLanguage: BodyLanguageStateId;
  gesture: CharacterGestureId;
  gesturePhase01: number;
} {
  let expression: UnifiedFacialExpressionState = 'neutral';
  let bodyLanguage: BodyLanguageStateId = 'relaxed';

  switch (params.emotion) {
    case 'happy':
      expression = 'happy';
      bodyLanguage = 'confident';
      break;
    case 'excited':
      expression = 'excited';
      bodyLanguage = 'conversational';
      break;
    case 'worried':
      expression = 'worried';
      bodyLanguage = 'nervous';
      break;
    case 'tired':
      expression = 'tired';
      bodyLanguage = 'tired';
      break;
    case 'surprised':
      expression = 'surprised';
      bodyLanguage = 'alert';
      break;
    case 'frustrated':
      expression = 'angry';
      bodyLanguage = 'alert';
      break;
    case 'curious':
      expression = 'curious';
      bodyLanguage = 'curious';
      break;
    case 'calm':
    default:
      expression = params.isTalking ? 'talking' : 'neutral';
      bodyLanguage = params.isTalking ? 'conversational' : 'relaxed';
      break;
  }

  let gesture: CharacterGestureId = 'none';
  let gesturePhase01 = 0;

  if (params.distanceMeters < 22) {
    if (params.isGreeting) {
      gesture = 'wave';
      gesturePhase01 = ((params.elapsed * 0.8 + params.seedOffset) % 1 + 1) % 1;
    } else if (params.isTalking) {
      const cycle = ((params.elapsed * 0.45 + params.seedOffset) % 3 + 3) % 3;
      if (cycle < 1.2) {
        gesture = params.emotion === 'worried' ? 'confused_shrug' : 'explain';
        gesturePhase01 = cycle / 1.2;
      } else if (cycle > 2.2) {
        gesture = 'agree_nod';
        gesturePhase01 = (cycle - 2.2) / 0.8;
      }
    }
  }

  return { expression, bodyLanguage, gesture, gesturePhase01 };
}
