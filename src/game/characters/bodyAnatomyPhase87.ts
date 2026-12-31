import * as THREE from 'three';
import {
  HumanoidBoneName,
  HumanoidSkeletonInstance,
  HumanBodyProportions,
} from './humanoidSkeleton';

// ============================================================================
// PHASE 87 — ADVANCED BODY ANATOMY, SKIN & HUMAN APPEARANCE SYSTEM
// Natural hand/finger pose library, adult silhouette proportion variation,
// consistent non-plastic skin shading parameters, and near-LOD secondary
// fabric sleeve/hem movement helpers.
// ============================================================================

export type HandPosePresetId =
  | 'relaxed'
  | 'walk_swing'
  | 'conversational'
  | 'grip_object'
  | 'wave'
  | 'point'
  | 'thumbs_up'
  | 'open_greet';

export interface FingerArticulationSpec {
  thumbCurl: number;
  thumbSpread: number;
  indexCurl: number;
  middleCurl: number;
  ringCurl: number;
  pinkyCurl: number;
  wristPitch: number;
  wristRoll: number;
}

export const HAND_POSE_PRESETS: Record<HandPosePresetId, FingerArticulationSpec> = {
  relaxed: {
    thumbCurl: 0.14,
    thumbSpread: 0.12,
    indexCurl: 0.22,
    middleCurl: 0.28,
    ringCurl: 0.34,
    pinkyCurl: 0.4,
    wristPitch: 0.04,
    wristRoll: 0,
  },
  walk_swing: {
    thumbCurl: 0.18,
    thumbSpread: 0.08,
    indexCurl: 0.32,
    middleCurl: 0.38,
    ringCurl: 0.44,
    pinkyCurl: 0.5,
    wristPitch: 0.06,
    wristRoll: 0.02,
  },
  conversational: {
    thumbCurl: 0.1,
    thumbSpread: 0.22,
    indexCurl: 0.15,
    middleCurl: 0.2,
    ringCurl: 0.26,
    pinkyCurl: 0.3,
    wristPitch: -0.08,
    wristRoll: 0.12,
  },
  grip_object: {
    thumbCurl: 0.62,
    thumbSpread: 0.24,
    indexCurl: 0.85,
    middleCurl: 0.92,
    ringCurl: 0.95,
    pinkyCurl: 0.96,
    wristPitch: 0.02,
    wristRoll: 0,
  },
  wave: {
    thumbCurl: 0.05,
    thumbSpread: 0.28,
    indexCurl: 0.06,
    middleCurl: 0.06,
    ringCurl: 0.08,
    pinkyCurl: 0.1,
    wristPitch: -0.1,
    wristRoll: 0.18,
  },
  point: {
    thumbCurl: 0.42,
    thumbSpread: 0.16,
    indexCurl: 0.04,
    middleCurl: 0.88,
    ringCurl: 0.92,
    pinkyCurl: 0.94,
    wristPitch: 0.02,
    wristRoll: 0,
  },
  thumbs_up: {
    thumbCurl: -0.12,
    thumbSpread: 0.35,
    indexCurl: 0.92,
    middleCurl: 0.95,
    ringCurl: 0.96,
    pinkyCurl: 0.96,
    wristPitch: 0,
    wristRoll: -0.25,
  },
  open_greet: {
    thumbCurl: 0.08,
    thumbSpread: 0.24,
    indexCurl: 0.12,
    middleCurl: 0.14,
    ringCurl: 0.16,
    pinkyCurl: 0.2,
    wristPitch: -0.12,
    wristRoll: 0.1,
  },
};

/**
 * Applies articulated thumb & 4-finger curl directly onto the 10 phalanx bones
 * of a hand without exceeding natural human joint bounds.
 */
export function applyHandPoseToSkeleton(
  sk: HumanoidSkeletonInstance,
  side: 'Left' | 'Right',
  poseId: HandPosePresetId,
  blendWeight = 1.0
): void {
  const pose = HAND_POSE_PRESETS[poseId];
  const w = THREE.MathUtils.clamp(blendWeight, 0, 1);
  if (w <= 0.001) return;

  const sign = side === 'Left' ? 1 : -1;
  const handBone = sk.bones[`${side}Hand` as HumanoidBoneName];
  handBone.rotation.x = THREE.MathUtils.lerp(handBone.rotation.x, pose.wristPitch, w);
  handBone.rotation.z = THREE.MathUtils.lerp(handBone.rotation.z, sign * pose.wristRoll, w);

  const thumb1 = sk.bones[`${side}Thumb1` as HumanoidBoneName];
  const thumb2 = sk.bones[`${side}Thumb2` as HumanoidBoneName];
  thumb1.rotation.x = THREE.MathUtils.lerp(thumb1.rotation.x, -pose.thumbCurl * 0.65, w);
  thumb1.rotation.z = THREE.MathUtils.lerp(thumb1.rotation.z, -sign * pose.thumbSpread, w);
  thumb2.rotation.x = THREE.MathUtils.lerp(thumb2.rotation.x, -pose.thumbCurl * 0.75, w);

  const fingerCurls: Array<[string, number]> = [
    ['Index', pose.indexCurl],
    ['Middle', pose.middleCurl],
    ['Ring', pose.ringCurl],
    ['Pinky', pose.pinkyCurl],
  ];
  for (const [fname, curl] of fingerCurls) {
    const b1 = sk.bones[`${side}${fname}1` as HumanoidBoneName];
    const b2 = sk.bones[`${side}${fname}2` as HumanoidBoneName];
    b1.rotation.x = THREE.MathUtils.lerp(b1.rotation.x, -curl * 0.85, w);
    b2.rotation.x = THREE.MathUtils.lerp(b2.rotation.x, -curl * 0.95, w);
  }
}

export interface SkinMaterialCalibration {
  roughness: number;
  metalness: number;
  sheen: number;
  sheenRoughness: number;
  sheenTintHex: number;
  envMapIntensity: number;
}

/**
 * Computes consistent non-plastic PBR skin parameters with soft warm grazing
 * sheen (lightweight subsurface scattering approximation) matched across head and body.
 */
export function computeNaturalSkinMaterialCalibration(
  baseSkinToneHex: number
): SkinMaterialCalibration {
  const c = new THREE.Color(baseSkinToneHex);
  // Subtle warm subsurface scatter tint toward soft rose/terracotta
  const warmSubsurface = c.clone().lerp(new THREE.Color(0xd96b52), 0.36);
  return {
    roughness: 0.63,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.76,
    sheenTintHex: warmSubsurface.getHex(),
    envMapIntensity: 0.68,
  };
}

/**
 * Controlled adult body proportion variation keeping hero characters locked
 * and ensuring all NPCs stay within ergonomic animation bounds.
 */
export function applyControlledAdultBodyVariation(
  base: HumanBodyProportions,
  seedId: string
): HumanBodyProportions {
  if (seedId === 'phoenix_carter' || seedId === 'celeste_morgan') {
    return { ...base };
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedId.length; i++) {
    h ^= seedId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const u = (s: number) => (((Math.imul(h ^ (s * 2654435761), 0x85ebca6b) >>> 12) & 0xfff) / 0xfff) * 2 - 1;

  return {
    heightScale: THREE.MathUtils.clamp(base.heightScale + u(1) * 0.045, 0.88, 1.09),
    shoulderWidth: THREE.MathUtils.clamp(base.shoulderWidth + u(2) * 0.06, 0.87, 1.13),
    hipWidth: THREE.MathUtils.clamp(base.hipWidth + u(3) * 0.05, 0.89, 1.09),
    torsoDepth: THREE.MathUtils.clamp(base.torsoDepth + u(4) * 0.05, 0.9, 1.1),
    waistRatio: THREE.MathUtils.clamp(base.waistRatio + u(5) * 0.06, 0.85, 1.08),
    muscleTone: THREE.MathUtils.clamp(base.muscleTone + u(6) * 0.14, 0.28, 0.85),
    isFemale: base.isFemale,
  };
}

export interface ClothingSecondaryMotionResult {
  coatHemPitchRad: number;
  coatHemRollRad: number;
  sleeveLagRad: number;
  collarFlutterRad: number;
}

/**
 * Lightweight analytical secondary cloth motion for sleeves, jacket hems, and
 * loose garments during walking/running/wind, strictly gated to near-LOD (<35m).
 */
export function computeClothingSecondaryMotion(params: {
  speedMs: number;
  stridePhase: number;
  elapsed: number;
  windStrength01: number;
  distanceMeters: number;
  isLooseGarment: boolean;
}): ClothingSecondaryMotionResult {
  if (params.distanceMeters > 35) {
    return { coatHemPitchRad: 0, coatHemRollRad: 0, sleeveLagRad: 0, collarFlutterRad: 0 };
  }
  const damp = 1 - THREE.MathUtils.clamp((params.distanceMeters - 12) / 23, 0, 1);
  const clothFactor = params.isLooseGarment ? 1.0 : 0.42;
  const speedNorm = THREE.MathUtils.clamp(params.speedMs / 6.5, 0, 1);
  const wind = THREE.MathUtils.clamp(params.windStrength01, 0, 1);

  const hemLag =
    (speedNorm * 0.08 +
      Math.sin(params.stridePhase * 2) * speedNorm * 0.03 +
      wind * (0.045 + Math.sin(params.elapsed * 5.2) * 0.025)) *
    clothFactor *
    damp;

  const hemRoll =
    (Math.cos(params.stridePhase) * speedNorm * 0.035 +
      Math.cos(params.elapsed * 4.1) * wind * 0.03) *
    clothFactor *
    damp;

  const sleeveLag =
    (Math.sin(params.stridePhase) * speedNorm * 0.045 +
      wind * Math.sin(params.elapsed * 6.1) * 0.02) *
    clothFactor *
    damp;

  const collarFlutter = wind * Math.sin(params.elapsed * 7.4) * 0.025 * clothFactor * damp;

  return {
    coatHemPitchRad: THREE.MathUtils.clamp(hemLag, -0.14, 0.14),
    coatHemRollRad: THREE.MathUtils.clamp(hemRoll, -0.1, 0.1),
    sleeveLagRad: THREE.MathUtils.clamp(sleeveLag, -0.12, 0.12),
    collarFlutterRad: THREE.MathUtils.clamp(collarFlutter, -0.06, 0.06),
  };
}
