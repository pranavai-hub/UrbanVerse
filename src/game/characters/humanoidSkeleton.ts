import * as THREE from 'three';

export const HUMANOID_BONE_NAMES = [
  'Hips',
  'Spine',
  'Chest',
  'UpperChest',
  'Neck',
  'Head',
  'Jaw',
  'LeftEye',
  'RightEye',
  'LeftClavicle',
  'LeftUpperArm',
  'LeftForearm',
  'LeftHand',
  'LeftThumb1',
  'LeftThumb2',
  'LeftIndex1',
  'LeftIndex2',
  'LeftMiddle1',
  'LeftMiddle2',
  'LeftRing1',
  'LeftRing2',
  'LeftPinky1',
  'LeftPinky2',
  'RightClavicle',
  'RightUpperArm',
  'RightForearm',
  'RightHand',
  'RightThumb1',
  'RightThumb2',
  'RightIndex1',
  'RightIndex2',
  'RightMiddle1',
  'RightMiddle2',
  'RightRing1',
  'RightRing2',
  'RightPinky1',
  'RightPinky2',
  'LeftThigh',
  'LeftShin',
  'LeftFoot',
  'LeftToeBase',
  'RightThigh',
  'RightShin',
  'RightFoot',
  'RightToeBase',
] as const;

export type HumanoidBoneName = (typeof HUMANOID_BONE_NAMES)[number];

export interface HumanBodyProportions {
  heightScale: number; // ~0.92 - 1.08
  shoulderWidth: number; // ~0.88 - 1.12
  hipWidth: number; // ~0.90 - 1.12
  torsoDepth: number; // ~0.90 - 1.12
  waistRatio: number; // ~0.80 - 1.12
  muscleTone: number; // 0..1
  isFemale?: boolean;
}

export interface HumanoidSkeletonInstance {
  rootBone: THREE.Bone;
  bones: Record<HumanoidBoneName, THREE.Bone>;
  boneList: THREE.Bone[];
  boneIndexMap: Record<HumanoidBoneName, number>;
  skeleton: THREE.Skeleton;
  restPositions: Record<HumanoidBoneName, THREE.Vector3>;
  hipBaseHeight: number;
  thighLength: number;
  shinLength: number;
  upperArmLength: number;
  forearmLength: number;
}

const _ikA = new THREE.Vector3();
const _ikB = new THREE.Vector3();
const _ikC = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikCross = new THREE.Vector3();
const _ikQuat = new THREE.Quaternion();
const _ikAxisY = new THREE.Vector3(0, -1, 0);

/**
 * Builds a complete hierarchical humanoid THREE.Skeleton (~45 anatomical bones)
 * with pelvis, spine, chest, neck, head, eyes, jaw, clavicles, arms, wrists,
 * 5 articulated fingers per hand, thighs, shins, feet, and toes.
 * Forward = +Z, Up = +Y, Anatomical Left = +X, Anatomical Right = -X.
 */
export function createHumanoidSkeleton(
  proportions: HumanBodyProportions = {
    heightScale: 1,
    shoulderWidth: 1,
    hipWidth: 1,
    torsoDepth: 1,
    waistRatio: 1,
    muscleTone: 0.55,
    isFemale: false,
  }
): HumanoidSkeletonInstance {
  const isF = Boolean(proportions.isFemale);
  const hScale = proportions.heightScale;
  const shW = (isF ? 0.91 : 1.02) * proportions.shoulderWidth;
  const hipW = (isF ? 1.04 : 0.96) * proportions.hipWidth;

  const thighLength = 0.425 * hScale;
  const shinLength = 0.415 * hScale;
  const footAnkleH = 0.075 * hScale;
  const hipBaseHeight = thighLength + shinLength + footAnkleH; // ~0.915m
  const upperArmLength = 0.275 * hScale;
  const forearmLength = 0.245 * hScale;

  const bones = {} as Record<HumanoidBoneName, THREE.Bone>;
  const makeBone = (name: HumanoidBoneName, x: number, y: number, z: number, parent?: THREE.Bone) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    bones[name] = b;
    return b;
  };

  // Spine & Head chain
  const hips = makeBone('Hips', 0, hipBaseHeight, 0);
  const spine = makeBone('Spine', 0, 0.125 * hScale, 0, hips);
  const chest = makeBone('Chest', 0, 0.155 * hScale, 0, spine);
  const upperChest = makeBone('UpperChest', 0, 0.15 * hScale, 0, chest);
  const neck = makeBone('Neck', 0, 0.135 * hScale, 0.006, upperChest);
  const head = makeBone('Head', 0, 0.095 * hScale, 0.01, neck);
  makeBone('Jaw', 0, 0.048 * hScale, 0.022, head);
  makeBone('LeftEye', 0.028, 0.114 * hScale, 0.068, head);
  makeBone('RightEye', -0.028, 0.114 * hScale, 0.068, head);

  // Arms + 5 articulated fingers per hand
  const buildArmAndHand = (side: 1 | -1) => {
    const p = side === 1 ? 'Left' : 'Right';
    const clav = makeBone(
      `${p}Clavicle` as HumanoidBoneName,
      side * 0.042 * shW,
      0.105 * hScale,
      0.012,
      upperChest
    );
    const uArm = makeBone(
      `${p}UpperArm` as HumanoidBoneName,
      side * 0.152 * shW,
      -0.02 * hScale,
      -0.01,
      clav
    );
    const fArm = makeBone(
      `${p}Forearm` as HumanoidBoneName,
      0,
      -upperArmLength,
      0,
      uArm
    );
    const hand = makeBone(
      `${p}Hand` as HumanoidBoneName,
      0,
      -forearmLength,
      0,
      fArm
    );

    // 5 fingers anatomically arranged along palm
    const thumb1 = makeBone(
      `${p}Thumb1` as HumanoidBoneName,
      side * 0.008,
      -0.028,
      0.032,
      hand
    );
    makeBone(`${p}Thumb2` as HumanoidBoneName, side * 0.005, -0.026, 0.018, thumb1);

    const fingerSpecs: Array<{
      name: 'Index' | 'Middle' | 'Ring' | 'Pinky';
      zOff: number;
      yOff: number;
      len1: number;
      len2: number;
    }> = [
      { name: 'Index', zOff: 0.024, yOff: -0.082, len1: 0.032, len2: 0.026 },
      { name: 'Middle', zOff: 0.008, yOff: -0.085, len1: 0.036, len2: 0.028 },
      { name: 'Ring', zOff: -0.009, yOff: -0.083, len1: 0.033, len2: 0.026 },
      { name: 'Pinky', zOff: -0.024, yOff: -0.078, len1: 0.026, len2: 0.021 },
    ];

    for (const f of fingerSpecs) {
      const f1 = makeBone(
        `${p}${f.name}1` as HumanoidBoneName,
        side * -0.003,
        f.yOff,
        f.zOff,
        hand
      );
      makeBone(`${p}${f.name}2` as HumanoidBoneName, 0, -f.len1, 0, f1);
    }
  };

  buildArmAndHand(1);
  buildArmAndHand(-1);

  // Legs + Feet + Toes
  const buildLeg = (side: 1 | -1) => {
    const p = side === 1 ? 'Left' : 'Right';
    const thigh = makeBone(
      `${p}Thigh` as HumanoidBoneName,
      side * 0.095 * hipW,
      -0.02 * hScale,
      0,
      hips
    );
    const shin = makeBone(`${p}Shin` as HumanoidBoneName, 0, -thighLength, 0, thigh);
    const foot = makeBone(`${p}Foot` as HumanoidBoneName, 0, -shinLength, 0, shin);
    makeBone(`${p}ToeBase` as HumanoidBoneName, 0, -footAnkleH * 0.72, 0.125 * hScale, foot);
  };

  buildLeg(1);
  buildLeg(-1);

  const boneList = HUMANOID_BONE_NAMES.map((name) => bones[name]);
  const boneIndexMap = {} as Record<HumanoidBoneName, number>;
  const restPositions = {} as Record<HumanoidBoneName, THREE.Vector3>;

  for (let i = 0; i < HUMANOID_BONE_NAMES.length; i++) {
    const name = HUMANOID_BONE_NAMES[i];
    boneIndexMap[name] = i;
    restPositions[name] = bones[name].position.clone();
  }

  hips.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);
  skeleton.calculateInverses();

  return {
    rootBone: hips,
    bones,
    boneList,
    boneIndexMap,
    skeleton,
    restPositions,
    hipBaseHeight,
    thighLength,
    shinLength,
    upperArmLength,
    forearmLength,
  };
}

/**
 * Analytical 2-bone Inverse Kinematics solver (thigh->shin or upperArm->forearm).
 * Computes hip/shoulder swing and knee/elbow hinge angle to reach target distance cleanly.
 */
export function solveTwoBoneIKAngles(
  lenA: number,
  lenB: number,
  targetOffset: THREE.Vector3,
  bendSign: 1 | -1
): { hipAngleX: number; kneeAngleX: number; hipRollZ: number } {
  const maxReach = (lenA + lenB) * 0.992;
  const minReach = Math.abs(lenA - lenB) + 0.04;
  const dist = THREE.MathUtils.clamp(targetOffset.length(), minReach, maxReach);

  // Law of cosines for knee bend angle
  const cosKnee = THREE.MathUtils.clamp(
    (lenA * lenA + lenB * lenB - dist * dist) / (2 * lenA * lenB),
    -1,
    1
  );
  const interiorKnee = Math.acos(cosKnee);
  const kneeAngleX = bendSign * (Math.PI - interiorKnee);

  // Angle offset at hip due to knee flexion
  const cosHipTri = THREE.MathUtils.clamp(
    (lenA * lenA + dist * dist - lenB * lenB) / (2 * lenA * dist),
    -1,
    1
  );
  const hipTriAngle = Math.acos(cosHipTri);

  // Aim direction angle in sagittal (YZ) plane (forward = +Z, down = -Y)
  const downLen = Math.max(0.05, -targetOffset.y);
  const aimPitch = Math.atan2(targetOffset.z, downLen);
  const hipAngleX = -(aimPitch + bendSign * hipTriAngle);

  const hipRollZ = Math.atan2(targetOffset.x, Math.hypot(downLen, targetOffset.z));

  return { hipAngleX, kneeAngleX, hipRollZ };
}

/**
 * Evaluates terrain/stair slope beneath character's left & right feet so feet plant cleanly
 * without floating or sinking on slopes or uneven sidewalks.
 */
export function computeFootGroundAdaptation(
  worldX: number,
  worldZ: number,
  heading: number,
  baseGroundY: number,
  sampleHeightFn: (x: number, z: number) => number,
  stridePhase: number,
  isMoving: boolean,
  isGrounded: boolean
): {
  pelvisDropY: number;
  leftFootLiftY: number;
  rightFootLiftY: number;
  leftAnklePitch: number;
  rightAnklePitch: number;
  slopeForwardRad: number;
} {
  if (!isGrounded) {
    return {
      pelvisDropY: 0,
      leftFootLiftY: 0,
      rightFootLiftY: 0,
      leftAnklePitch: 0,
      rightAnklePitch: 0,
      slopeForwardRad: 0,
    };
  }

  const sinH = Math.sin(heading);
  const cosH = Math.cos(heading);
  const footSpanX = 0.11;

  // Sample terrain under left (+X local) & right (-X local) feet and ahead/behind for slope
  const lx = worldX + cosH * footSpanX;
  const lz = worldZ - sinH * footSpanX;
  const rx = worldX - cosH * footSpanX;
  const rz = worldZ + sinH * footSpanX;

  const hLeft = sampleHeightFn(lx, lz) - baseGroundY;
  const hRight = sampleHeightFn(rx, rz) - baseGroundY;
  const hAhead = sampleHeightFn(worldX + sinH * 0.35, worldZ + cosH * 0.35);
  const hBehind = sampleHeightFn(worldX - sinH * 0.35, worldZ - cosH * 0.35);
  const slopeForwardRad = THREE.MathUtils.clamp(
    Math.atan2(hAhead - hBehind, 0.7),
    -0.48,
    0.48
  );

  // When standing on slope/curb, lower pelvis to lower foot and bend upper leg slightly via IK
  const minFootDelta = Math.min(hLeft, hRight, 0);
  const pelvisDropY = THREE.MathUtils.clamp(minFootDelta, -0.18, 0.04);

  const clampedLeft = THREE.MathUtils.clamp(hLeft - pelvisDropY, 0, 0.22);
  const clampedRight = THREE.MathUtils.clamp(hRight - pelvisDropY, 0, 0.22);

  // Additional swing-foot clearance during walk stride so foot never scrapes terrain
  const swingLiftL = isMoving ? Math.max(0, Math.sin(stridePhase)) * 0.09 : 0;
  const swingLiftR = isMoving ? Math.max(0, -Math.sin(stridePhase)) * 0.09 : 0;

  return {
    pelvisDropY,
    leftFootLiftY: clampedLeft + swingLiftL,
    rightFootLiftY: clampedRight + swingLiftR,
    leftAnklePitch: -slopeForwardRad * 0.75,
    rightAnklePitch: -slopeForwardRad * 0.75,
    slopeForwardRad,
  };
}

/**
 * Helper to apply an axis-angle offset cleanly around a bone's rest vector.
 */
export function aimBoneFromRest(
  bone: THREE.Bone,
  targetWorldDir: THREE.Vector3,
  blend = 1
) {
  _ikA.copy(_ikAxisY).normalize();
  _ikB.copy(targetWorldDir).normalize();
  _ikC.crossVectors(_ikA, _ikB);
  const dot = THREE.MathUtils.clamp(_ikA.dot(_ikB), -1, 1);
  if (_ikC.lengthSq() < 1e-6) {
    _ikQuat.identity();
  } else {
    _ikCross.copy(_ikC).normalize();
    _ikDir.copy(_ikCross);
    _ikQuat.setFromAxisAngle(_ikDir, Math.acos(dot));
  }
  bone.quaternion.slerp(_ikQuat, blend);
}
