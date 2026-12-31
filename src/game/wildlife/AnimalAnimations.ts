import * as THREE from 'three';
import { AnimalBehaviorCode } from './AnimalSpeciesCatalog';
import { AnimalRigHandles } from './AnimalModels';

export type AnimalAnimationClipId =
  | 'idle'
  | 'walk_trot'
  | 'flee_run'
  | 'graze_eat'
  | 'drink'
  | 'rest_sleep'
  | 'peck_groom'
  | 'hop_jump'
  | 'fly_flap'
  | 'fly_glide'
  | 'land_perch'
  | 'swim_cruise'
  | 'dive_submerge'
  | 'surface_breach';

export const ANIMAL_ANIMATION_CLIPS: readonly AnimalAnimationClipId[] = [
  'idle',
  'walk_trot',
  'flee_run',
  'graze_eat',
  'drink',
  'rest_sleep',
  'peck_groom',
  'hop_jump',
  'fly_flap',
  'fly_glide',
  'land_perch',
  'swim_cruise',
  'dive_submerge',
  'surface_breach',
];

const cachedThreeClips = new Map<AnimalAnimationClipId, THREE.AnimationClip>();

function makeQuatTrack(
  boneName: string,
  times: number[],
  eulers: Array<[number, number, number]>
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const [rx, ry, rz] of eulers) {
    e.set(rx, ry, rz, 'XYZ');
    q.setFromEuler(e);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

/**
 * Generates and caches standard Three.js AnimationClip assets compatible with AnimationMixer & GLTF rigs.
 */
export function getSharedAnimalAnimationClip(clipId: AnimalAnimationClipId): THREE.AnimationClip {
  const existing = cachedThreeClips.get(clipId);
  if (existing) return existing;

  let clip: THREE.AnimationClip;
  switch (clipId) {
    case 'walk_trot':
      clip = new THREE.AnimationClip('walk_trot', 0.9, [
        makeQuatTrack('Neck', [0, 0.45, 0.9], [[0.04, 0.04, 0], [-0.04, -0.04, 0], [0.04, 0.04, 0]]),
        makeQuatTrack('TailBase', [0, 0.45, 0.9], [[0.2, 0.14, 0], [0.2, -0.14, 0], [0.2, 0.14, 0]]),
      ]);
      break;
    case 'flee_run':
      clip = new THREE.AnimationClip('flee_run', 0.55, [
        makeQuatTrack('Spine', [0, 0.275, 0.55], [[0.14, 0, 0], [-0.14, 0, 0], [0.14, 0, 0]]),
        makeQuatTrack('Neck', [0, 0.275, 0.55], [[-0.12, 0, 0], [0.1, 0, 0], [-0.12, 0, 0]]),
      ]);
      break;
    case 'fly_flap':
      clip = new THREE.AnimationClip('fly_flap', 0.5, [
        makeQuatTrack('LeftWing', [0, 0.25, 0.5], [[0, 0, 0.58], [0, 0, -0.48], [0, 0, 0.58]]),
        makeQuatTrack('RightWing', [0, 0.25, 0.5], [[0, 0, -0.58], [0, 0, 0.48], [0, 0, -0.58]]),
      ]);
      break;
    case 'fly_glide':
      clip = new THREE.AnimationClip('fly_glide', 1.6, [
        makeQuatTrack('LeftWing', [0, 0.8, 1.6], [[0, 0, 0.14], [0, 0, 0.08], [0, 0, 0.14]]),
        makeQuatTrack('RightWing', [0, 0.8, 1.6], [[0, 0, -0.14], [0, 0, -0.08], [0, 0, -0.14]]),
      ]);
      break;
    case 'swim_cruise':
      clip = new THREE.AnimationClip('swim_cruise', 0.8, [
        makeQuatTrack('TailBase', [0, 0.4, 0.8], [[0, 0.42, 0], [0, -0.42, 0], [0, 0.42, 0]]),
      ]);
      break;
    case 'dive_submerge':
      clip = new THREE.AnimationClip('dive_submerge', 1.0, [
        makeQuatTrack('Spine', [0, 0.5, 1.0], [[0.42, 0, 0], [0.55, 0, 0], [0.28, 0, 0]]),
      ]);
      break;
    case 'surface_breach':
      clip = new THREE.AnimationClip('surface_breach', 1.0, [
        makeQuatTrack('Spine', [0, 0.5, 1.0], [[-0.48, 0, 0], [-0.15, 0, 0], [0.24, 0, 0]]),
      ]);
      break;
    case 'graze_eat':
    case 'drink':
      clip = new THREE.AnimationClip(clipId, 1.5, [
        makeQuatTrack('Neck', [0, 0.75, 1.5], [[0.78, 0, 0], [0.88, 0.05, 0], [0.78, 0, 0]]),
        makeQuatTrack('Head', [0, 0.75, 1.5], [[0.25, 0, 0], [0.38, -0.05, 0], [0.25, 0, 0]]),
      ]);
      break;
    case 'rest_sleep':
      clip = new THREE.AnimationClip('rest_sleep', 2.4, [
        makeQuatTrack('Neck', [0, 1.2, 2.4], [[0.35, 0.1, 0], [0.38, 0.12, 0], [0.35, 0.1, 0]]),
      ]);
      break;
    case 'peck_groom':
      clip = new THREE.AnimationClip('peck_groom', 1.2, [
        makeQuatTrack('Head', [0, 0.3, 0.6, 1.2], [[0, 0, 0], [0.62, 0.25, 0], [0.18, -0.15, 0], [0, 0, 0]]),
      ]);
      break;
    case 'hop_jump':
      clip = new THREE.AnimationClip('hop_jump', 0.48, [
        makeQuatTrack('Spine', [0, 0.24, 0.48], [[-0.22, 0, 0], [0.22, 0, 0], [-0.22, 0, 0]]),
      ]);
      break;
    case 'land_perch':
    case 'idle':
    default:
      clip = new THREE.AnimationClip(clipId, 2.6, [
        makeQuatTrack('Head', [0, 1.3, 2.6], [[0, 0.18, 0], [0, -0.18, 0], [0, 0.18, 0]]),
      ]);
      break;
  }

  cachedThreeClips.set(clipId, clip);
  return clip;
}

export function behaviorCodeToClipId(behavior: AnimalBehaviorCode, t: number): AnimalAnimationClipId {
  switch (behavior) {
    case 1:
      return 'graze_eat';
    case 2:
      return 'walk_trot';
    case 3:
      return 'flee_run';
    case 4:
      return 'drink';
    case 5:
      return 'rest_sleep';
    case 6:
      return Math.sin(t * 0.45) > 0.35 ? 'fly_glide' : 'fly_flap';
    case 7:
      return 'land_perch';
    case 8:
      return 'swim_cruise';
    case 9:
      return 'peck_groom';
    case 10:
      return 'hop_jump';
    case 11:
      return 'dive_submerge';
    case 12:
      return 'surface_breach';
    case 0:
    default:
      return 'idle';
  }
}

/**
 * Animates an articulated species-specific AnimalRigHandles with smooth exponential pose damping
 * across all 13 behaviors (idle, graze/forage, walk/trot, run/flee, drink, rest/sleep,
 * fly/glide, perch, swim, peck/groom, hop/jump, dive, surface).
 */
export function animateAnimalRig(
  rig: AnimalRigHandles,
  behavior: AnimalBehaviorCode,
  elapsedSec: number,
  phaseSeed: number,
  dtSec = 1 / 60
): void {
  const t = elapsedSec + phaseSeed * 0.13;
  const dt = Math.min(0.1, Math.max(0.004, dtSec));
  const blend = rig.animBlend;

  if (blend.activeBehavior !== behavior) {
    blend.previousBehavior = blend.activeBehavior;
    blend.activeBehavior = behavior;
    blend.transitionAlpha = 0;
  }
  blend.transitionAlpha = Math.min(1, blend.transitionAlpha + dt * 4.5);

  const dampRate = 9.0;
  const smooth = (curr: number, target: number) =>
    THREE.MathUtils.damp(curr, target, dampRate, dt);

  let targetBodyY = 0;
  let targetPitch = 0;
  let targetRoll = 0;
  let targetNeckX = Math.sin(t * 1.4) * 0.04;
  let targetHeadX = 0;
  let targetHeadY = Math.sin(t * 1.15) * 0.2;
  let targetWingFlap = -0.22;
  let targetTailYaw = Math.sin(t * 2.8) * 0.14;

  // === CETACEAN & PELAGIC MARINE ===
  if (rig.rigArchetype === 'cetacean' || rig.rigArchetype === 'fish_pelagic') {
    const isCetacean = rig.rigArchetype === 'cetacean';
    const swimFreq = behavior === 3 ? 11.5 : 6.8;
    const swimAmp = behavior === 3 ? 0.54 : 0.36;

    if (behavior === 11) {
      targetPitch = 0.48;
      targetBodyY = -0.28;
    } else if (behavior === 12) {
      targetPitch = -0.44;
      targetBodyY = 0.32;
    } else {
      targetPitch = Math.sin(t * 2.2) * (isCetacean ? 0.09 : 0.03);
      targetBodyY = Math.sin(t * 2.0) * 0.04;
    }

    blend.smoothedPitch = smooth(blend.smoothedPitch, targetPitch);
    blend.smoothedBodyY = smooth(blend.smoothedBodyY, targetBodyY);
    rig.bodyGroup.position.y = blend.smoothedBodyY;
    rig.bodyGroup.rotation.x = blend.smoothedPitch;

    if (rig.tailPivot) {
      if (isCetacean) {
        // Vertical fluke propulsion for whales & dolphins
        rig.tailPivot.rotation.x = Math.sin(t * swimFreq) * swimAmp;
      } else {
        // Lateral caudal wave for pelagic fish
        rig.tailPivot.rotation.y = Math.sin(t * swimFreq) * swimAmp;
      }
    }
    rig.bodyGroup.rotation.y = isCetacean ? 0 : Math.sin(t * swimFreq - 0.55) * 0.08;
    for (let i = 0; i < rig.flippers.length; i++) {
      rig.flippers[i].rotation.z = Math.sin(t * 3.8 + i * Math.PI) * 0.16;
    }
    return;
  }

  // === OCTOPUS & CRAB & STARFISH ===
  if (rig.rigArchetype === 'octopus') {
    const prop = behavior === 3 ? 2.4 : 1.0;
    targetBodyY = Math.sin(t * 3.0 * prop) * 0.12;
    blend.smoothedBodyY = smooth(blend.smoothedBodyY, targetBodyY);
    rig.bodyGroup.position.y = blend.smoothedBodyY;
    for (let i = 0; i < rig.tentacles.length; i++) {
      rig.tentacles[i].rotation.x = Math.sin(t * 4.2 * prop + i * 0.9) * 0.36;
    }
    return;
  }

  if (rig.rigArchetype === 'crab') {
    const moving = behavior === 2 || behavior === 3;
    const freq = behavior === 3 ? 16 : 9;
    for (let i = 0; i < rig.legs.length; i++) {
      rig.legs[i].rotation.y = moving ? Math.sin(t * freq + i * 1.4) * 0.32 : 0;
    }
    for (let i = 0; i < rig.tentacles.length; i++) {
      rig.tentacles[i].rotation.x = Math.sin(t * 3.2 + i) * 0.25;
    }
    return;
  }

  if (rig.rigArchetype === 'starfish') {
    rig.bodyGroup.rotation.y = Math.sin(t * 0.25) * 0.15;
    return;
  }

  // === PINNIPED (SEAL) & CHELONIAN (TURTLE / SEA TURTLE / TORTOISE) ===
  if (rig.rigArchetype === 'pinniped' || rig.rigArchetype === 'chelonian') {
    const inWater = behavior === 8 || behavior === 11 || behavior === 12;
    const moving = behavior === 2 || behavior === 3 || inWater;
    const rate = behavior === 3 ? 7.5 : 4.0;
    if (behavior === 11) {
      targetPitch = 0.35;
      targetBodyY = -0.18;
    } else if (behavior === 5) {
      targetBodyY = -0.04;
    }
    blend.smoothedPitch = smooth(blend.smoothedPitch, targetPitch);
    blend.smoothedBodyY = smooth(blend.smoothedBodyY, targetBodyY);
    rig.bodyGroup.rotation.x = blend.smoothedPitch;
    rig.bodyGroup.position.y = blend.smoothedBodyY;

    for (let i = 0; i < rig.flippers.length; i++) {
      rig.flippers[i].rotation.z = moving
        ? Math.sin(t * rate + (i % 2) * 0.4) * (inWater ? 0.55 : 0.22)
        : 0;
    }
    for (let i = 0; i < rig.legs.length; i++) {
      rig.legs[i].rotation.x = moving ? Math.sin(t * 4.5 + i * Math.PI) * 0.28 : 0;
    }
    if (rig.headPivot) {
      rig.headPivot.rotation.y = Math.sin(t * 1.3) * 0.22;
      rig.headPivot.rotation.x = behavior === 1 ? 0.32 : 0;
    }
    return;
  }

  // === SNAKE (SINUOUS SPINE UNDULATION) ===
  if (rig.rigArchetype === 'snake') {
    const moving = behavior === 2 || behavior === 3 || behavior === 8;
    const speed = behavior === 3 ? 11.5 : 6.2;
    const amp = moving ? 0.42 : 0.08;
    for (let i = 0; i < rig.spineSegments.length; i++) {
      rig.spineSegments[i].rotation.y = Math.sin(t * speed - i * 0.85) * amp;
    }
    if (rig.headPivot) {
      rig.headPivot.rotation.y = Math.sin(t * 2.1) * 0.26;
      rig.headPivot.rotation.x = behavior === 0 ? -0.22 : 0;
    }
    return;
  }

  // === LIZARD & FROG ===
  if (rig.rigArchetype === 'lizard_frog') {
    const isHopping = behavior === 10 || (rig.speciesId === 'frog' && (behavior === 2 || behavior === 3));
    if (isHopping) {
      const hopPhase = Math.max(0, Math.sin(t * 6.5));
      targetBodyY = hopPhase * 0.22;
      targetPitch = -hopPhase * 0.26;
    } else if (behavior === 5) {
      targetBodyY = -0.05;
    }
    blend.smoothedBodyY = smooth(blend.smoothedBodyY, targetBodyY);
    blend.smoothedPitch = smooth(blend.smoothedPitch, targetPitch);
    rig.bodyGroup.position.y = blend.smoothedBodyY;
    rig.bodyGroup.rotation.x = blend.smoothedPitch;

    const legAmp = behavior === 2 || behavior === 3 ? 0.52 : 0;
    for (let i = 0; i < rig.legs.length; i++) {
      rig.legs[i].rotation.x = isHopping
        ? (i >= 2 ? 0.85 : -0.35)
        : Math.sin(t * 9.0 + i * Math.PI) * legAmp;
    }
    return;
  }

  // === AVIAN & WATERFOWL & GROUND BIRDS ===
  if (rig.leftWing && rig.rightWing) {
    if (behavior === 6 || behavior === 12) {
      const glidingCycle = Math.sin(t * 0.65) > 0.35 && rig.speciesId !== 'songbird';
      const flapFreq = rig.speciesId === 'songbird' || rig.speciesId === 'sparrow' ? 14.5 : 8.2;
      targetWingFlap = glidingCycle ? 0.12 + Math.sin(t * 1.4) * 0.06 : Math.sin(t * flapFreq) * 0.56;
      targetBodyY = Math.sin(t * 2.2) * 0.12;
      targetRoll = Math.sin(t * 1.1) * 0.12;
      for (const leg of rig.legs) leg.rotation.x = 0.68;
    } else if (behavior === 8 || behavior === 11) {
      targetWingFlap = -0.18;
      targetBodyY = behavior === 11 ? -0.14 : -0.06 + Math.sin(t * 2.8) * 0.025;
      targetPitch = behavior === 11 ? 0.45 : 0;
      for (let i = 0; i < rig.legs.length; i++) {
        rig.legs[i].rotation.x = Math.sin(t * 5.2 + i * Math.PI) * 0.32;
      }
    } else if (behavior === 5) {
      targetWingFlap = -0.22;
      targetBodyY = -0.08;
      targetHeadX = 0.28;
    } else {
      targetWingFlap = behavior === 9 ? -0.1 + Math.sin(t * 8) * 0.12 : -0.22;
      const stepAmp = behavior === 2 || behavior === 3 ? 0.38 : 0;
      const stepFreq = behavior === 3 ? 11 : 6.5;
      for (let i = 0; i < rig.legs.length; i++) {
        rig.legs[i].rotation.x = Math.sin(t * stepFreq + i * Math.PI) * stepAmp;
      }
      targetHeadX =
        behavior === 1 || behavior === 4 || behavior === 9
          ? 0.54 + Math.sin(t * 6.0) * 0.18
          : 0;
      targetHeadY = Math.sin(t * 2.0) * 0.28;
    }

    blend.smoothedWingFlap = smooth(blend.smoothedWingFlap, targetWingFlap);
    blend.smoothedBodyY = smooth(blend.smoothedBodyY, targetBodyY);
    blend.smoothedRoll = smooth(blend.smoothedRoll, targetRoll);
    blend.smoothedPitch = smooth(blend.smoothedPitch, targetPitch);
    blend.smoothedHeadX = smooth(blend.smoothedHeadX, targetHeadX);
    blend.smoothedHeadY = smooth(blend.smoothedHeadY, targetHeadY);

    rig.leftWing.rotation.z = blend.smoothedWingFlap;
    rig.rightWing.rotation.z = -blend.smoothedWingFlap;
    if (rig.leftWingTip && rig.rightWingTip) {
      const tipLag = Math.sin(t * 8.2 - 0.55) * (behavior === 6 ? 0.28 : 0.02);
      rig.leftWingTip.rotation.z = tipLag;
      rig.rightWingTip.rotation.z = -tipLag;
    }
    rig.bodyGroup.position.y = blend.smoothedBodyY;
    rig.bodyGroup.rotation.z = blend.smoothedRoll;
    rig.bodyGroup.rotation.x = blend.smoothedPitch;
    if (rig.headPivot) {
      rig.headPivot.rotation.x = blend.smoothedHeadX;
      rig.headPivot.rotation.y = blend.smoothedHeadY;
    }
    return;
  }

  // === QUADRUPEDS, GIRAFFE, ELEPHANT & SMALL HOPPERS ===
  if (behavior === 5) {
    targetBodyY = rig.rigArchetype === 'small_hopper' ? -0.08 : -0.24;
    for (const leg of rig.legs) leg.rotation.x = 1.05;
    for (const k of rig.lowerLegs) k.rotation.x = -1.6;
    targetNeckX = 0.34;
    targetHeadX = 0.26;
  } else {
    const isHopper = rig.rigArchetype === 'small_hopper';
    let strideFreq = 0;
    let strideAmp = 0;

    if (behavior === 2) {
      strideFreq = isHopper ? 8.5 : rig.speciesId === 'elephant' || rig.speciesId === 'giraffe' ? 3.4 : 5.8;
      strideAmp = isHopper ? 0.48 : rig.speciesId === 'elephant' ? 0.26 : 0.42;
    } else if (behavior === 3 || behavior === 10) {
      strideFreq = isHopper ? 13.0 : 10.2;
      strideAmp = isHopper ? 0.72 : 0.66;
    }

    if (strideAmp > 0) {
      if (isHopper || behavior === 10) {
        const hopPhase = Math.max(0, Math.sin(t * strideFreq));
        targetBodyY = hopPhase * 0.16;
        const swing = Math.sin(t * strideFreq) * strideAmp;
        for (let i = 0; i < rig.legs.length; i++) {
          rig.legs[i].rotation.x = i < 2 ? swing : -swing;
        }
      } else {
        const swing = Math.sin(t * strideFreq) * strideAmp;
        if (rig.legs.length >= 4) {
          rig.legs[0].rotation.x = swing;
          rig.legs[1].rotation.x = -swing;
          rig.legs[2].rotation.x = -swing;
          rig.legs[3].rotation.x = swing;
        }
        for (let i = 0; i < rig.lowerLegs.length; i++) {
          const flex = Math.max(0, Math.sin(t * strideFreq + i * Math.PI * 0.5)) * 0.42;
          rig.lowerLegs[i].rotation.x = flex;
        }
      }
    } else {
      for (const leg of rig.legs) leg.rotation.x = 0;
      for (const k of rig.lowerLegs) k.rotation.x = 0;
    }

    if (behavior === 1 || behavior === 4) {
      targetNeckX = behavior === 4 ? 0.88 : 0.7;
      targetHeadX = 0.26 + Math.sin(t * 4.2) * 0.12;
      targetHeadY = Math.sin(t * 1.4) * 0.12;
    } else if (behavior === 9) {
      targetNeckX = 0.25;
      targetHeadY = 0.55 + Math.sin(t * 4.5) * 0.14;
      targetHeadX = 0.32 + Math.sin(t * 5.0) * 0.12;
    } else {
      targetHeadX = Math.sin(t * 1.5) * 0.03;
      targetHeadY = Math.sin(t * 1.2) * 0.22;
    }
  }

  blend.smoothedBodyY = smooth(blend.smoothedBodyY, targetBodyY);
  blend.smoothedNeckX = smooth(blend.smoothedNeckX, targetNeckX);
  blend.smoothedHeadX = smooth(blend.smoothedHeadX, targetHeadX);
  blend.smoothedHeadY = smooth(blend.smoothedHeadY, targetHeadY);

  rig.bodyGroup.position.y = blend.smoothedBodyY;
  if (rig.neckPivot) {
    rig.neckPivot.rotation.x = blend.smoothedNeckX;
  }
  if (rig.headPivot) {
    rig.headPivot.rotation.x = rig.neckPivot
      ? blend.smoothedHeadX
      : blend.smoothedHeadX + blend.smoothedNeckX * 0.65;
    rig.headPivot.rotation.y = blend.smoothedHeadY;
  }

  for (let i = 0; i < rig.earPivots.length; i++) {
    rig.earPivots[i].rotation.x = Math.sin(t * 3.8 + i * 2.1) * 0.09;
  }

  if (rig.trunkPivot) {
    rig.trunkPivot.rotation.x = behavior === 4 ? 0.48 : Math.sin(t * 2.1) * 0.2;
    rig.trunkPivot.rotation.z = Math.cos(t * 1.3) * 0.12;
    if (rig.trunkTipPivot) {
      rig.trunkTipPivot.rotation.x = Math.sin(t * 3.0) * 0.28;
    }
  }

  if (rig.tailPivot) {
    const wagRate = rig.speciesId === 'dog' ? 9.5 : 3.2;
    const wagAmp = rig.speciesId === 'dog' ? 0.44 : 0.15;
    targetTailYaw = Math.sin(t * wagRate) * wagAmp;
    blend.smoothedTailYaw = smooth(blend.smoothedTailYaw, targetTailYaw);
    rig.tailPivot.rotation.z = blend.smoothedTailYaw;
  }
}
