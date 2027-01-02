import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  ArticulatedCharacterRig,
  animateCharacterRig,
  createHumanRigFromSpec,
} from './characterModels';
import {
  FacialHairId,
  HairStyleId,
  HumanAppearanceSpec,
  LowerGarmentStyle,
  UpperGarmentStyle,
} from './humanoidGeometry';
import { STAGE3_CROSSFADE_SEC, STAGE3_LOCOMOTION_SPEEDS } from './humanoidAnimations';
import {
  HERO_FEMALE_MODEL,
  HERO_MALE_MODEL,
  ROCKETBOX_CLIP_SUFFIX,
  ROCKETBOX_CROWD_HAIR_PALETTE,
  ROCKETBOX_SHOE_SOLE_OFFSET_M,
  RocketboxExtendedAction,
  RocketboxMaterialOptions,
  computeRocketboxForwardYawFix,
  computeRocketboxHeightScale,
  createRocketboxMaterial,
  findRocketboxBone,
  loadRocketboxManifestAndClips,
  loadRocketboxTextureOnce,
  pickCrowdRocketboxModel,
  resolveExtendedGlbAction,
} from './rocketboxRealAssets';

/**
 * STAGE 3 — PEOPLE, ROCKETBOX AVATAR LOADER & LIVING STREET CROWD
 *
 * External Asset Credit & Licence:
 *   Microsoft Rocketbox Avatar Library
 *   Copyright (c) 2020 Microsoft Corporation. MIT License.
 *   Full license text: public/assets/models/people/LICENSE-Microsoft-Rocketbox.txt
 *   Source: https://github.com/microsoft/Microsoft-Rocketbox
 *
 * Real licensed GLB models, photographic textures, and 22 motion-captured clips live under:
 *   public/assets/models/people/
 * When a file is absent, this module seamlessly falls back to the articulated
 * procedural human rig so the game never crashes.
 */

export const STAGE3_TARGET_HEIGHT_FEMALE_M = 1.5;
export const STAGE3_TARGET_HEIGHT_MALE_M = 1.6;
/** Toe (y = 0) to Head bone height in humanoidSkeleton.ts at heightScale = 1.0 */
export const STAGE3_BASE_TOE_TO_HEAD_M = 1.575;
export const ROCKETBOX_MODELS_BASE_URL = '/assets/models/people/';
/** Default shared humanoid GLB filename (compatible with existing callers & tests). */
export const DEFAULT_PERSON_GLB_FILENAME = 'person_01.glb';

export type GlbPersonAction = 'stand' | 'walk' | 'run' | 'sit' | 'wave';
export type { RocketboxExtendedAction, RocketboxMaterialOptions };
export {
  HERO_MALE_MODEL,
  HERO_FEMALE_MODEL,
  pickCrowdRocketboxModel,
  resolveExtendedGlbAction,
};

export { STAGE3_CROSSFADE_SEC, STAGE3_LOCOMOTION_SPEEDS };

export type Stage3CrowdRole = 'walker' | 'stroller' | 'jogger' | 'bench_sitter' | 'shopkeeper';

export interface Stage3PersonSpec {
  id: string;
  name: string;
  job: string;
  role: Stage3CrowdRole;
  isFemale: boolean;
  targetHeadHeightM: number;
  skinToneHex: number;
  hairColorHex: number;
  eyeColorHex: number;
  hairStyle: HairStyleId;
  facialHair: FacialHairId;
  upperStyle: UpperGarmentStyle;
  lowerStyle: LowerGarmentStyle;
  upperColorHex: number;
  upperAccentHex: number;
  lowerColorHex: number;
  shoeColorHex: number;
  shoulderWidth: number;
  hipWidth: number;
  waistRatio: number;
  muscleTone: number;
  /** Route anchor X / Z coordinates (single point for bench sitters / shopkeepers, loop for walkers/joggers) */
  pathPoints: Array<[number, number]>;
  /** Facing yaw rad when stationary */
  idleHeadingRad: number;
  /** Initial progress [0..1) along path */
  initialPathT: number;
  /** Nominal ground Y (sidewalk top = 0.14, park lawn = 0.18) */
  baseY: number;
  /** Speed in m/s (0 stationary, 0.8 stroll, 1.3 walk, 3.0 run) */
  speedMps: number;
  wavePhaseOffsetSec: number;
}

/**
 * Computes exact heightScale so toe (y = 0) to Head bone matches ~1.50 m (women) or ~1.60 m (men).
 */
export function computeStage3HeightScale(isFemale: boolean, varianceSeed = 0): number {
  const baseTarget = isFemale ? STAGE3_TARGET_HEIGHT_FEMALE_M : STAGE3_TARGET_HEIGHT_MALE_M;
  const clampedVariance = Math.max(-0.035, Math.min(0.035, Math.sin(varianceSeed * 2.13) * 0.03));
  return (baseTarget + clampedVariance) / STAGE3_BASE_TOE_TO_HEAD_M;
}

/**
 * Ensures hair colors never crush into pure flat black cards under daylight or night exposure.
 */
export function clampHairLuminance(hex: number): number {
  const c = new THREE.Color(hex);
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  if (lum < 0.035) {
    // Warm dark espresso floor (#2c2520) keeps strands legible without harsh black cards
    c.r = Math.max(c.r, 0.038);
    c.g = Math.max(c.g, 0.032);
    c.b = Math.max(c.b, 0.026);
  }
  return c.getHex();
}

const PROTECTED_SKIN_OR_FACE_REGEX =
  /(skin|face|head|eye|iris|pupil|sclera|cornea|brow|lash|lip|mouth|teeth|tongue|gum|neck|ear|hand|finger|body|flesh|hair|scalp|beard|mustache)/i;
const CLOTHING_MATERIAL_REGEX =
  /(shirt|top|blouse|jacket|coat|sweater|hoodie|vest|apron|dress|suit|blazer|uniform|tunic|pants|trouser|jeans|skirt|short|cloth|outfit|garment|fabric|sleeve|collar)/i;

/**
 * Returns true if a material name belongs to skin, face, eyes, lips, or hair (MUST NEVER be recoloured).
 */
export function isSkinOrFaceMaterialName(name: string): boolean {
  return PROTECTED_SKIN_OR_FACE_REGEX.test(name);
}

/**
 * Recolours clothing materials ONLY — explicitly skips all skin, face, eye, lip, and hair materials.
 */
export function recolorClothingOnly(
  root: THREE.Object3D,
  upperHex: number,
  lowerHex: number
): { recoloredCount: number; skippedProtectedCount: number } {
  let recoloredCount = 0;
  let skippedProtectedCount = 0;
  const upperCol = new THREE.Color(upperHex);
  const lowerCol = new THREE.Color(lowerHex);

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial) && !(mat instanceof THREE.MeshPhysicalMaterial)) {
        continue;
      }
      const mName = mat.name || obj.name || '';
      if (isSkinOrFaceMaterialName(mName)) {
        skippedProtectedCount++;
        continue;
      }
      if (CLOTHING_MATERIAL_REGEX.test(mName)) {
        const isLower = /(pants|trouser|jeans|skirt|short)/i.test(mName);
        mat.color.copy(isLower ? lowerCol : upperCol);
        mat.needsUpdate = true;
        recoloredCount++;
      }
    }
  });

  return { recoloredCount, skippedProtectedCount };
}

/**
 * Configures alpha-cutout hair card materials so Rocketbox hair never renders as solid black cards.
 */
export function fixHairCardMaterial(mat: THREE.Material): void {
  if (!(mat instanceof THREE.MeshStandardMaterial) && !(mat instanceof THREE.MeshPhysicalMaterial)) {
    return;
  }
  const hasAlphaMap = Boolean(mat.map || mat.alphaMap);
  if (hasAlphaMap) {
    mat.alphaTest = Math.max(mat.alphaTest, 0.42);
    mat.transparent = false;
    mat.depthWrite = true;
    mat.side = THREE.DoubleSide;
    if ('alphaToCoverage' in mat) {
      (mat as THREE.Material & { alphaToCoverage?: boolean }).alphaToCoverage = true;
    }
  }
  mat.color.setHex(clampHairLuminance(mat.color.getHex()));
  mat.roughness = Math.max(0.55, Math.min(0.88, mat.roughness));
  mat.needsUpdate = true;
}

interface PersonGlbTemplate {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  rocketboxClips: Record<string, THREE.AnimationClip> | null;
  texturesByMatName: Record<string, THREE.Texture>;
  isFemaleAsset: boolean;
  isRocketboxSkeleton: boolean;
  baseHeightM: number;
  baseMinY: number;
}

export interface GlbPersonAnimator {
  mixer: THREE.AnimationMixer;
  currentAction: string;
  hasClipFor: (action: GlbPersonAction | RocketboxExtendedAction) => boolean;
  update: (action: GlbPersonAction | RocketboxExtendedAction, dt: number, elapsed: number) => void;
  dispose: () => void;
}

const _personTemplateCache = new Map<string, Promise<PersonGlbTemplate | null>>();
const _missingPersonWarned = new Set<string>();

const ACTION_CLIP_PATTERNS: Record<GlbPersonAction, RegExp> = {
  stand: /(idle|stand|breath)/i,
  walk: /(walk|stroll|stride)/i,
  run: /(run|jog|sprint)/i,
  sit: /(sit|seat|chair|bench)/i,
  wave: /(wave|greet|hello|hi)/i,
};

const BONE_PATTERNS = {
  hips: /^(hips|pelvis|bip01[_\s]?pelvis|mixamorig:?hips)$/i,
  spine: /^(spine|spine1|bip01[_\s]?spine|mixamorig:?spine)$/i,
  head: /^(head|bip01[_\s]?head|mixamorig:?head)$/i,
  leftArm: /^(leftarm|l_?upperarm|upperarm_?l|bip01[_\s]?l[_\s]?upperarm|mixamorig:?leftarm)$/i,
  rightArm: /^(rightarm|r_?upperarm|upperarm_?r|bip01[_\s]?r[_\s]?upperarm|mixamorig:?rightarm)$/i,
  leftForeArm: /^(leftforearm|l_?forearm|forearm_?l|bip01[_\s]?l[_\s]?forearm|mixamorig:?leftforearm)$/i,
  rightForeArm: /^(rightforearm|r_?forearm|forearm_?r|bip01[_\s]?r[_\s]?forearm|mixamorig:?rightforearm)$/i,
  leftUpLeg: /^(leftupleg|l_?thigh|thigh_?l|bip01[_\s]?l[_\s]?thigh|mixamorig:?leftupleg)$/i,
  rightUpLeg: /^(rightupleg|r_?thigh|thigh_?r|bip01[_\s]?r[_\s]?thigh|mixamorig:?rightupleg)$/i,
  leftLeg: /^(leftleg|l_?calf|calf_?l|shin_?l|bip01[_\s]?l[_\s]?calf|mixamorig:?leftleg)$/i,
  rightLeg: /^(rightleg|r_?calf|calf_?r|shin_?r|bip01[_\s]?r[_\s]?calf|mixamorig:?rightleg)$/i,
} as const;

type BoneRole = keyof typeof BONE_PATTERNS;

function warnMissingPersonFile(filename: string, url: string, reason: string): void {
  if (_missingPersonWarned.has(filename)) return;
  _missingPersonWarned.add(filename);
  console.warn(
    `[UrbanVerse] Missing character GLB "${url}" (${reason}). ` +
      `Add this file at public/assets/models/people/${filename}. Using procedural human fallback.`
  );
}

/** Maps any CharacterAnimState name onto the 5 required GLB actions. */
export function resolveGlbPersonActionFromState(state: string): GlbPersonAction {
  if (state === 'run' || state === 'sprint') return 'run';
  if (state === 'sit' || state === 'driving' || state === 'sit_car') return 'sit';
  if (state === 'greet' || state === 'wave') return 'wave';
  if (
    state === 'walk' ||
    state === 'walk_slow' ||
    state === 'walk_fast' ||
    state === 'crouch_walk' ||
    state === 'carry_walk' ||
    state === 'strafe_left' ||
    state === 'strafe_right' ||
    state === 'walk_back'
  ) {
    return 'walk';
  }
  return 'stand';
}

function findMatchedClip(
  animations: THREE.AnimationClip[],
  action: GlbPersonAction
): THREE.AnimationClip | null {
  const rx = ACTION_CLIP_PATTERNS[action];
  return animations.find((clip) => rx.test(clip.name || '')) ?? null;
}

interface GlbAnimatorOptions {
  isFemale?: boolean;
  rocketboxClips?: Record<string, THREE.AnimationClip> | null;
  isRocketboxSkeleton?: boolean;
  groundingGroup?: THREE.Group;
  rootRef?: THREE.Object3D;
}

/**
 * Animates a cloned GLB person across stand, look_around, stroll, walk, fast_walk, cool_walk,
 * run, sprint, wave, cheer, clap, sit, and jump.
 */
export function createGlbPersonAnimator(
  root: THREE.Object3D,
  animations: THREE.AnimationClip[],
  opts: GlbAnimatorOptions = {}
): GlbPersonAnimator {
  const mixer = new THREE.AnimationMixer(root);
  const clipActions = new Map<string, THREE.AnimationAction>();
  const prefix = opts.isFemale ? 'f' : 'm';

  if (opts.rocketboxClips) {
    for (const [actKey, suffix] of Object.entries(ROCKETBOX_CLIP_SUFFIX)) {
      const clip = opts.rocketboxClips[`${prefix}${suffix}`];
      if (clip) {
        const a = mixer.clipAction(clip);
        a.loop = THREE.LoopRepeat;
        clipActions.set(actKey, a);
      }
    }
    const standClip = clipActions.get('stand');
    if (standClip) {
      if (!clipActions.has('sit')) clipActions.set('sit', standClip);
      if (!clipActions.has('jump')) clipActions.set('jump', standClip);
    }
  } else {
    const actionList: GlbPersonAction[] = ['stand', 'walk', 'run', 'sit', 'wave'];
    for (const act of actionList) {
      const clip = findMatchedClip(animations, act);
      if (clip) {
        const a = mixer.clipAction(clip);
        a.loop = THREE.LoopRepeat;
        clipActions.set(act, a);
      }
    }
  }

  const bones = new Map<BoneRole, { bone: THREE.Object3D; restQuat: THREE.Quaternion; restPosY: number }>();
  root.traverse((obj) => {
    const cleanName = (obj.name || '').trim();
    if (!cleanName) return;
    for (const role of Object.keys(BONE_PATTERNS) as BoneRole[]) {
      if (bones.has(role)) continue;
      if (BONE_PATTERNS[role].test(cleanName)) {
        bones.set(role, {
          bone: obj,
          restQuat: obj.quaternion.clone(),
          restPosY: obj.position.y,
        });
      }
    }
  });

  const rbLThigh = findRocketboxBone(root, 'L_Thigh');
  const rbRThigh = findRocketboxBone(root, 'R_Thigh');
  const rbLCalf = findRocketboxBone(root, 'L_Calf');
  const rbRCalf = findRocketboxBone(root, 'R_Calf');
  const rbLFoot = findRocketboxBone(root, 'L_Foot');
  const rbRFoot = findRocketboxBone(root, 'R_Foot');
  const rbLArm = findRocketboxBone(root, 'L_UpperArm');
  const rbRArm = findRocketboxBone(root, 'R_UpperArm');
  const rbLForeArm = findRocketboxBone(root, 'L_Forearm');
  const rbRForeArm = findRocketboxBone(root, 'R_Forearm');
  const rbPelvis = findRocketboxBone(root, 'Pelvis');
  const rbFeetBones: THREE.Object3D[] = [
    findRocketboxBone(root, 'L_Toe0'),
    findRocketboxBone(root, 'R_Toe0'),
    rbLFoot,
    rbRFoot,
  ].filter((b): b is THREE.Object3D => b !== null);
  const rbPelvisRestY = rbPelvis ? rbPelvis.position.y : 0;
  const hasRbLimbs = Boolean(opts.isRocketboxSkeleton && rbLThigh && rbRThigh && rbLCalf && rbRCalf);

  // Zero-allocation scratch math objects
  const tmpEuler = new THREE.Euler();
  const tmpQuat = new THREE.Quaternion();
  const targetQuat = new THREE.Quaternion();
  const worldParentQuat = new THREE.Quaternion();
  const worldParentInv = new THREE.Quaternion();
  const localDeltaQuat = new THREE.Quaternion();
  const worldAxisX = new THREE.Vector3(1, 0, 0);
  const footWorldPos = new THREE.Vector3();

  const bendLocalX = (bone: THREE.Object3D | null, angleRad: number) => {
    if (!bone || !bone.parent) return;
    bone.parent.getWorldQuaternion(worldParentQuat);
    worldParentInv.copy(worldParentQuat).invert();
    tmpQuat.setFromAxisAngle(worldAxisX, angleRad);
    localDeltaQuat.copy(worldParentInv).multiply(tmpQuat).multiply(worldParentQuat);
    bone.quaternion.premultiply(localDeltaQuat);
  };

  const applyBoneOffset = (
    role: BoneRole,
    rx: number,
    ry: number,
    rz: number,
    blend: number
  ) => {
    const entry = bones.get(role);
    if (!entry) return;
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    targetQuat.copy(entry.restQuat).multiply(tmpQuat);
    entry.bone.quaternion.slerp(targetQuat, blend);
  };

  const resolveEffectiveClip = (action: string): THREE.AnimationAction | null => {
    const exact = clipActions.get(action);
    if (exact) return exact;
    if (action === 'fast_walk' || action === 'stroll' || action === 'cool_walk') {
      return clipActions.get('walk') ?? null;
    }
    if (action === 'sprint') return clipActions.get('run') ?? null;
    if (action === 'look_around' || action === 'cheer' || action === 'clap') {
      return clipActions.get('stand') ?? null;
    }
    return null;
  };

  let currentAction = 'stand';
  let activeClipAction: THREE.AnimationAction | null = null;
  let jumpPhaseSec = 0;

  const initialClip = clipActions.get('stand');
  if (initialClip) {
    initialClip.play();
    activeClipAction = initialClip;
  }

  return {
    mixer,
    get currentAction() {
      return currentAction;
    },
    hasClipFor(action: GlbPersonAction | RocketboxExtendedAction) {
      return clipActions.has(action);
    },
    update(action: GlbPersonAction | RocketboxExtendedAction, dt: number, elapsed: number) {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
      if (action !== currentAction) {
        const nextClip = resolveEffectiveClip(action);
        if (activeClipAction && activeClipAction !== nextClip) {
          activeClipAction.fadeOut(STAGE3_CROSSFADE_SEC);
        }
        if (nextClip && nextClip !== activeClipAction) {
          nextClip.reset().fadeIn(STAGE3_CROSSFADE_SEC).play();
        }
        if (action === 'jump') jumpPhaseSec = 0;
        activeClipAction = nextClip;
        currentAction = action;
      }

      if (activeClipAction) {
        mixer.update(safeDt);

        let jumpAir = 0;
        if (hasRbLimbs && action === 'sit') {
          root.updateMatrixWorld(true);
          bendLocalX(rbLThigh, -1.42);
          bendLocalX(rbRThigh, -1.42);
          bendLocalX(rbLCalf, 1.42);
          bendLocalX(rbRCalf, 1.42);
          bendLocalX(rbLArm, -0.35);
          bendLocalX(rbRArm, -0.35);
          bendLocalX(rbLForeArm, -0.55);
          bendLocalX(rbRForeArm, -0.55);
        } else if (hasRbLimbs && action === 'jump') {
          jumpPhaseSec = (jumpPhaseSec + safeDt) % 1.4;
          const j = jumpPhaseSec / 1.4;
          const air = j > 0.25 && j < 0.78 ? Math.sin(((j - 0.25) / 0.53) * Math.PI) : 0;
          const tuck = air > 0 ? air * 0.5 : Math.sin(j < 0.25 ? (j / 0.25) * Math.PI : ((j - 0.78) / 0.22) * Math.PI);
          jumpAir = air;
          root.updateMatrixWorld(true);
          bendLocalX(rbLThigh, -tuck * 0.85);
          bendLocalX(rbRThigh, -tuck * 0.85);
          bendLocalX(rbLCalf, tuck * 1.45);
          bendLocalX(rbRCalf, tuck * 1.45);
          bendLocalX(rbLFoot, -tuck * 0.55);
          bendLocalX(rbRFoot, -tuck * 0.55);
          bendLocalX(rbLArm, tuck * 0.5 - air * 2.1);
          bendLocalX(rbRArm, tuck * 0.5 - air * 2.1);
        } else if (rbPelvis && opts.isRocketboxSkeleton) {
          if (
            Math.abs(rbPelvis.position.y - rbPelvisRestY) > 0.001 &&
            !activeClipAction.getClip().tracks.some((t) => t.name.includes('Pelvis.position'))
          ) {
            rbPelvis.position.y = rbPelvisRestY;
          }
        }

        if (opts.groundingGroup && opts.rootRef && rbFeetBones.length > 0) {
          opts.rootRef.updateMatrixWorld(true);
          let minWorldY = Infinity;
          for (let i = 0; i < rbFeetBones.length; i++) {
            rbFeetBones[i].getWorldPosition(footWorldPos);
            if (footWorldPos.y < minWorldY) minWorldY = footWorldPos.y;
          }
          if (Number.isFinite(minWorldY)) {
            const localMinFootY = minWorldY - opts.rootRef.position.y;
            const desiredOffset = ROCKETBOX_SHOE_SOLE_OFFSET_M + jumpAir * 0.4;
            opts.groundingGroup.position.y += desiredOffset - localMinFootY;
          }
        }
        return;
      }

      const blend = 1 - Math.exp(-10 * safeDt);
      const hips = bones.get('hips');
      if (hips) {
        const targetHipsY =
          action === 'sit'
            ? hips.restPosY * 0.62
            : action === 'run' || action === 'sprint'
              ? hips.restPosY + Math.abs(Math.sin(elapsed * 9.5)) * 0.045
              : action === 'walk' || action === 'stroll' || action === 'fast_walk' || action === 'cool_walk'
                ? hips.restPosY + Math.abs(Math.sin(elapsed * 5.6)) * 0.02
                : hips.restPosY;
        hips.bone.position.y = THREE.MathUtils.lerp(hips.bone.position.y, targetHipsY, blend);
      }

      if (action === 'stand' || action === 'look_around' || action === 'cheer' || action === 'clap') {
        const breath = Math.sin(elapsed * 1.8) * 0.025;
        applyBoneOffset('spine', breath, 0, 0, blend);
        applyBoneOffset('head', -breath * 0.5, Math.sin(elapsed * 0.7) * 0.06, 0, blend);
        applyBoneOffset('leftArm', 0, 0, 0.06, blend);
        applyBoneOffset('rightArm', 0, 0, -0.06, blend);
        applyBoneOffset('leftForeArm', -0.08, 0, 0, blend);
        applyBoneOffset('rightForeArm', -0.08, 0, 0, blend);
        applyBoneOffset('leftUpLeg', 0, 0, 0, blend);
        applyBoneOffset('rightUpLeg', 0, 0, 0, blend);
        applyBoneOffset('leftLeg', 0, 0, 0, blend);
        applyBoneOffset('rightLeg', 0, 0, 0, blend);
      } else if (action === 'walk' || action === 'stroll' || action === 'fast_walk' || action === 'cool_walk') {
        const swing = Math.sin(elapsed * (action === 'fast_walk' ? 6.8 : action === 'stroll' ? 4.2 : 5.6));
        applyBoneOffset('spine', 0.05, swing * 0.06, 0, blend);
        applyBoneOffset('head', -0.03, 0, 0, blend);
        applyBoneOffset('leftUpLeg', swing * 0.45, 0, 0, blend);
        applyBoneOffset('rightUpLeg', -swing * 0.45, 0, 0, blend);
        applyBoneOffset('leftLeg', Math.max(0, -swing) * 0.52, 0, 0, blend);
        applyBoneOffset('rightLeg', Math.max(0, swing) * 0.52, 0, 0, blend);
        applyBoneOffset('leftArm', -swing * 0.36, 0, 0.06, blend);
        applyBoneOffset('rightArm', swing * 0.36, 0, -0.06, blend);
        applyBoneOffset('leftForeArm', -0.22, 0, 0, blend);
        applyBoneOffset('rightForeArm', -0.22, 0, 0, blend);
      } else if (action === 'run' || action === 'sprint') {
        const swing = Math.sin(elapsed * (action === 'sprint' ? 12.0 : 9.5));
        applyBoneOffset('spine', 0.18, swing * 0.12, 0, blend);
        applyBoneOffset('head', -0.1, 0, 0, blend);
        applyBoneOffset('leftUpLeg', swing * 0.85, 0, 0, blend);
        applyBoneOffset('rightUpLeg', -swing * 0.85, 0, 0, blend);
        applyBoneOffset('leftLeg', Math.max(0.15, -swing * 1.15), 0, 0, blend);
        applyBoneOffset('rightLeg', Math.max(0.15, swing * 1.15), 0, 0, blend);
        applyBoneOffset('leftArm', -swing * 0.72, 0, 0.1, blend);
        applyBoneOffset('rightArm', swing * 0.72, 0, -0.1, blend);
        applyBoneOffset('leftForeArm', -1.15, 0, 0, blend);
        applyBoneOffset('rightForeArm', -1.15, 0, 0, blend);
      } else if (action === 'sit') {
        applyBoneOffset('spine', -0.04, 0, 0, blend);
        applyBoneOffset('head', 0.02, Math.sin(elapsed * 0.8) * 0.05, 0, blend);
        applyBoneOffset('leftUpLeg', -1.45, 0, 0, blend);
        applyBoneOffset('rightUpLeg', -1.45, 0, 0, blend);
        applyBoneOffset('leftLeg', 1.45, 0, 0, blend);
        applyBoneOffset('rightLeg', 1.45, 0, 0, blend);
        applyBoneOffset('leftArm', -0.35, 0, 0.1, blend);
        applyBoneOffset('rightArm', -0.35, 0, -0.1, blend);
        applyBoneOffset('leftForeArm', -0.65, 0, 0, blend);
        applyBoneOffset('rightForeArm', -0.65, 0, 0, blend);
      } else if (action === 'wave') {
        const wave = Math.sin(elapsed * 7.5);
        applyBoneOffset('spine', 0, -0.06, 0, blend);
        applyBoneOffset('head', -0.04, 0.08, 0, blend);
        applyBoneOffset('leftArm', 0, 0, 0.08, blend);
        applyBoneOffset('leftForeArm', -0.12, 0, 0, blend);
        applyBoneOffset('rightArm', -0.25, 0, -2.35, blend);
        applyBoneOffset('rightForeArm', 0, 0, wave * 0.48 - 0.35, blend);
        applyBoneOffset('leftUpLeg', 0, 0, 0, blend);
        applyBoneOffset('rightUpLeg', 0, 0, 0, blend);
        applyBoneOffset('leftLeg', 0, 0, 0, blend);
        applyBoneOffset('rightLeg', 0, 0, 0, blend);
      } else if (action === 'jump') {
        applyBoneOffset('leftUpLeg', -0.5, 0, 0, blend);
        applyBoneOffset('rightUpLeg', -0.5, 0, 0, blend);
        applyBoneOffset('leftLeg', 0.9, 0, 0, blend);
        applyBoneOffset('rightLeg', 0.9, 0, 0, blend);
        applyBoneOffset('leftArm', -0.4, 0, 0.85, blend);
        applyBoneOffset('rightArm', -0.4, 0, -0.85, blend);
      }
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}

function instantiatePersonTemplate(
  template: PersonGlbTemplate,
  isFemale: boolean,
  upperHex: number,
  lowerHex: number,
  matOpts: RocketboxMaterialOptions = {}
): {
  wrapper: THREE.Group;
  modelRoot: THREE.Group;
  animations: THREE.AnimationClip[];
  targetHeightM: number;
  clonedMaterials: THREE.Material[];
} {
  const clone = SkeletonUtils.clone(template.scene) as THREE.Group;
  const wrapper = new THREE.Group();
  const turn = new THREE.Group();
  turn.add(clone);
  wrapper.add(turn);

  const effectiveFemale = template.isRocketboxSkeleton ? template.isFemaleAsset : isFemale;
  const targetHeightM = effectiveFemale ? STAGE3_TARGET_HEIGHT_FEMALE_M : STAGE3_TARGET_HEIGHT_MALE_M;
  const clonedMaterials: THREE.Material[] = [];

  if (template.isRocketboxSkeleton) {
    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.frustumCulled = false;
      const mapMat = (m: THREE.Material): THREE.Material => {
        const mName = m.name || obj.name || '';
        const tex =
          template.texturesByMatName[mName] ??
          template.texturesByMatName[`${mName}_opacity`] ??
          null;
        const mat = createRocketboxMaterial(tex, mName, matOpts);
        clonedMaterials.push(mat);
        return mat;
      };
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(mapMat);
        const allOpacity = obj.material.every((m: THREE.Material) => /opacity|hair/i.test(m.name));
        obj.castShadow = !allOpacity;
        obj.receiveShadow = !allOpacity;
      } else if (obj.material) {
        const isOpacity = /opacity|hair/i.test(obj.material.name || obj.name || '');
        obj.material = mapMat(obj.material);
        obj.castShadow = true;
        obj.receiveShadow = !isOpacity;
      }
    });

    const scale = computeRocketboxHeightScale(clone, effectiveFemale);
    clone.scale.setScalar(scale);

    turn.rotation.y = computeRocketboxForwardYawFix(clone);
    wrapper.updateMatrixWorld(true);
    const feet = ['L_Toe0', 'R_Toe0', 'L_Foot', 'R_Foot']
      .map((s) => findRocketboxBone(clone, s))
      .filter((b): b is THREE.Object3D => b !== null);
    if (feet.length > 0) {
      let minY = Infinity;
      const tmp = new THREE.Vector3();
      for (const f of feet) {
        f.getWorldPosition(tmp);
        if (tmp.y < minY) minY = tmp.y;
      }
      if (Number.isFinite(minY)) {
        wrapper.position.y = ROCKETBOX_SHOE_SOLE_OFFSET_M - minY;
      }
    }
  } else {
    const fullTarget = targetHeightM + 0.11;
    if (template.baseHeightM > 0.2) {
      const s = fullTarget / template.baseHeightM;
      clone.scale.multiplyScalar(s);
      clone.position.y -= template.baseMinY * s;
    }
    const clothingMats = cloneClothingMaterialsForInstance(clone);
    clonedMaterials.push(...clothingMats);
    recolorClothingOnly(clone, upperHex, lowerHex);
    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
    });
  }

  return {
    wrapper,
    modelRoot: clone,
    animations: template.animations,
    targetHeightM,
    clonedMaterials,
  };
}

function cloneClothingMaterialsForInstance(root: THREE.Object3D): THREE.Material[] {
  const cloned: THREE.Material[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => {
        const mName = m.name || obj.name || '';
        if (!isSkinOrFaceMaterialName(mName) && CLOTHING_MATERIAL_REGEX.test(mName)) {
          const copy = m.clone();
          cloned.push(copy);
          return copy;
        }
        return m;
      });
    } else if (obj.material) {
      const mName = obj.material.name || obj.name || '';
      if (!isSkinOrFaceMaterialName(mName) && CLOTHING_MATERIAL_REGEX.test(mName)) {
        const copy = obj.material.clone();
        cloned.push(copy);
        obj.material = copy;
      }
    }
  });
  return cloned;
}

function loadPersonTemplateOnce(filename: string): Promise<PersonGlbTemplate | null> {
  const existing = _personTemplateCache.get(filename);
  if (existing) return existing;

  const url = `${ROCKETBOX_MODELS_BASE_URL}${filename}`;
  const promise = (async (): Promise<PersonGlbTemplate | null> => {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
    try {
      const headResp = await fetch(url, { method: 'HEAD' });
      const contentType = headResp.headers.get('content-type') || '';
      if (!headResp.ok || /text\/html/i.test(contentType)) {
        warnMissingPersonFile(
          filename,
          url,
          !headResp.ok ? `HTTP ${headResp.status}` : 'received HTML fallback instead of GLB binary'
        );
        return null;
      }

      const gltfLoader = new GLTFLoader();
      const [gltf, bundle] = await Promise.all([
        gltfLoader.loadAsync(url),
        loadRocketboxManifestAndClips(),
      ]);
      const root = gltf.scene;
      root.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(root);
      const baseHeightM = box.max.y - box.min.y;
      const baseMinY = box.min.y;

      const modelEntry = bundle?.modelsByFilename.get(filename) ?? null;
      const texturesByMatName: Record<string, THREE.Texture> = {};
      if (modelEntry) {
        const texLoader = new THREE.TextureLoader();
        const entries = Object.entries(modelEntry.textures);
        await Promise.all(
          entries.map(async ([matName, relPath]) => {
            const tex = await loadRocketboxTextureOnce(relPath, texLoader);
            if (tex) texturesByMatName[matName] = tex;
          })
        );
      }

      const isRocketboxSkeleton = Boolean(findRocketboxBone(root, 'Pelvis'));

      if (!isRocketboxSkeleton) {
        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          obj.castShadow = true;
          obj.receiveShadow = true;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (/hair|scalp|lash/i.test(m.name || obj.name)) {
              fixHairCardMaterial(m);
            }
          }
        });
      }

      return {
        scene: root,
        animations: gltf.animations ?? [],
        rocketboxClips: bundle?.clips ?? null,
        texturesByMatName,
        isFemaleAsset: modelEntry?.isFemale ?? /^female|chef|medical/i.test(filename),
        isRocketboxSkeleton,
        baseHeightM,
        baseMinY,
      };
    } catch (err) {
      warnMissingPersonFile(filename, url, err instanceof Error ? err.message : String(err));
      return null;
    }
  })();

  _personTemplateCache.set(filename, promise);
  return promise;
}

export async function tryLoadRocketboxAvatar(
  filename: string,
  isFemale: boolean,
  upperHex: number,
  lowerHex: number,
  matOpts?: RocketboxMaterialOptions
): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[]; targetHeightM: number } | null> {
  const template = await loadPersonTemplateOnce(filename);
  if (!template) return null;
  const inst = instantiatePersonTemplate(template, isFemale, upperHex, lowerHex, matOpts);
  return {
    scene: inst.wrapper,
    animations: inst.animations,
    targetHeightM: inst.targetHeightM,
  };
}

export async function attachRocketboxAvatarToRig(
  rig: ArticulatedCharacterRig,
  isFemale: boolean,
  upperHex: number,
  lowerHex: number,
  filename = DEFAULT_PERSON_GLB_FILENAME,
  isDisposed?: () => boolean,
  matOpts?: RocketboxMaterialOptions
): Promise<boolean> {
  const template = await loadPersonTemplateOnce(filename);
  if (!template || isDisposed?.()) return false;
  if (rig.root.userData.glbAvatarRoot) return true;

  const inst = instantiatePersonTemplate(template, isFemale, upperHex, lowerHex, matOpts);
  inst.wrapper.name = `glb_person_${rig.appearance.id}`;
  const animator = createGlbPersonAnimator(inst.modelRoot, inst.animations, {
    isFemale: template.isRocketboxSkeleton ? template.isFemaleAsset : isFemale,
    rocketboxClips: template.rocketboxClips,
    isRocketboxSkeleton: template.isRocketboxSkeleton,
    groundingGroup: inst.wrapper,
    rootRef: rig.root,
  });

  if (template.isRocketboxSkeleton) {
    animator.update('stand', 0.016, 0);
  }

  rig.meshAssembly.rootGroup.visible = false;
  rig.root.add(inst.wrapper);
  rig.root.userData.glbAvatarRoot = inst.wrapper;
  rig.root.userData.glbAvatarAnimator = animator;
  rig.root.userData.glbClonedMaterials = inst.clonedMaterials;
  return true;
}

export function disposeGlbAvatarFromRig(rig: ArticulatedCharacterRig): void {
  const animator = rig.root.userData.glbAvatarAnimator as GlbPersonAnimator | undefined;
  if (animator) {
    animator.dispose();
    delete rig.root.userData.glbAvatarAnimator;
  }
  const clonedMats = rig.root.userData.glbClonedMaterials as THREE.Material[] | undefined;
  if (clonedMats) {
    for (const m of clonedMats) m.dispose();
    delete rig.root.userData.glbClonedMaterials;
  }
  const glbRoot = rig.root.userData.glbAvatarRoot as THREE.Object3D | undefined;
  if (glbRoot) {
    rig.root.remove(glbRoot);
    delete rig.root.userData.glbAvatarRoot;
  }
  rig.meshAssembly.rootGroup.visible = true;
}

export function resetRocketboxCacheForTest(): void {
  _personTemplateCache.clear();
  _missingPersonWarned.clear();
}

/**
 * Deterministic Stage 3 street population around Ocean Drive sidewalks, shopfronts & Bayview Park.
 * Diverse skin tones, natural hair colors, builds, jobs, and roles:
 *   - 4 walkers (1.3 m/s)
 *   - 2 strollers (0.8 m/s)
 *   - 2 joggers (3.0 m/s)
 *   - 2 bench sitters (seated cleanly on park benches)
 *   - 2 shopkeepers (standing at open storefronts, periodically waving)
 */
export function generateStage3CrowdPlacements(): Stage3PersonSpec[] {
  const entries: Array<Omit<Stage3PersonSpec, 'targetHeadHeightM'>> = [
    // Walkers (1.3 m/s) looping West & East Ocean Drive pavements cleanly outside roads
    {
      id: 'stage3_walker_1',
      name: 'Priya Nair',
      job: 'Accountant',
      role: 'walker',
      isFemale: true,
      skinToneHex: 0xa67352,
      hairColorHex: 0x2f251e,
      eyeColorHex: 0x3b2618,
      hairStyle: 'sleek_ponytail',
      facialHair: 'none',
      upperStyle: 'tailored_blazer',
      lowerStyle: 'tailored_trousers',
      upperColorHex: 0x0f766e,
      upperAccentHex: 0xd1fae5,
      lowerColorHex: 0x1e293b,
      shoeColorHex: 0x292524,
      shoulderWidth: 0.94,
      hipWidth: 1.03,
      waistRatio: 0.87,
      muscleTone: 0.44,
      pathPoints: [
        [-10.6, 28.0],
        [-10.6, 8.8],
      ],
      idleHeadingRad: Math.PI,
      initialPathT: 0.72,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.walk,
      wavePhaseOffsetSec: 0,
    },
    {
      id: 'stage3_walker_2',
      name: 'Marcus Reid',
      job: 'Software Engineer',
      role: 'walker',
      isFemale: false,
      skinToneHex: 0x6f4832,
      hairColorHex: 0x2c241e,
      eyeColorHex: 0x2d1e14,
      hairStyle: 'buzz_fade',
      facialHair: 'light_stubble',
      upperStyle: 'hoodie_parka',
      lowerStyle: 'slim_jeans',
      upperColorHex: 0x334155,
      upperAccentHex: 0x94a3b8,
      lowerColorHex: 0x1e3a5f,
      shoeColorHex: 0xe2e8f0,
      shoulderWidth: 1.06,
      hipWidth: 0.96,
      waistRatio: 0.96,
      muscleTone: 0.65,
      pathPoints: [
        [10.9, -28.0],
        [10.9, -8.8],
      ],
      idleHeadingRad: 0,
      initialPathT: 0.85,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.walk,
      wavePhaseOffsetSec: 0,
    },
    {
      id: 'stage3_walker_3',
      name: 'Hannah Lind',
      job: 'Teacher',
      role: 'walker',
      isFemale: true,
      skinToneHex: 0xe2b89a,
      hairColorHex: 0x9c6e3b,
      eyeColorHex: 0x45708a,
      hairStyle: 'bob_cut',
      facialHair: 'none',
      upperStyle: 'shirt_collar',
      lowerStyle: 'chinos',
      upperColorHex: 0xb45309,
      upperAccentHex: 0xfef3c7,
      lowerColorHex: 0x57534e,
      shoeColorHex: 0x44403c,
      shoulderWidth: 0.92,
      hipWidth: 1.01,
      waistRatio: 0.9,
      muscleTone: 0.42,
      pathPoints: [
        [-12.1, 8.8],
        [-12.1, 29.0],
      ],
      idleHeadingRad: 0,
      initialPathT: 0.25,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.walk,
      wavePhaseOffsetSec: 0,
    },
    {
      id: 'stage3_walker_4',
      name: 'Arjun Patel',
      job: 'Architect',
      role: 'walker',
      isFemale: false,
      skinToneHex: 0x9c6b49,
      hairColorHex: 0x2d241d,
      eyeColorHex: 0x332218,
      hairStyle: 'side_part',
      facialHair: 'mustache',
      upperStyle: 'shirt_collar',
      lowerStyle: 'tailored_trousers',
      upperColorHex: 0x1d4ed8,
      upperAccentHex: 0xbfdbfe,
      lowerColorHex: 0x334155,
      shoeColorHex: 0x1c1917,
      shoulderWidth: 1.02,
      hipWidth: 0.98,
      waistRatio: 0.99,
      muscleTone: 0.5,
      pathPoints: [
        [12.2, 29.0],
        [12.2, 8.8],
      ],
      idleHeadingRad: Math.PI,
      initialPathT: 0.72,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.walk,
      wavePhaseOffsetSec: 0,
    },
    // Strollers (0.8 m/s) along the shaded sidewalk & park edge
    {
      id: 'stage3_stroller_1',
      name: 'Mei-Ling Zhou',
      job: 'Florist',
      role: 'stroller',
      isFemale: true,
      skinToneHex: 0xe6c3a3,
      hairColorHex: 0x362a24,
      eyeColorHex: 0x2f2119,
      hairStyle: 'wavy_shoulder',
      facialHair: 'none',
      upperStyle: 'tshirt_casual',
      lowerStyle: 'chinos',
      upperColorHex: 0xbe185d,
      upperAccentHex: 0xfce7f3,
      lowerColorHex: 0x3f3f46,
      shoeColorHex: 0xf1f5f9,
      shoulderWidth: 0.91,
      hipWidth: 1.0,
      waistRatio: 0.88,
      muscleTone: 0.38,
      pathPoints: [
        [-11.2, 22.5],
        [-11.2, 9.2],
      ],
      idleHeadingRad: Math.PI,
      initialPathT: 0.65,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.stroll,
      wavePhaseOffsetSec: 0,
    },
    {
      id: 'stage3_stroller_2',
      name: 'Arthur Brooks',
      job: 'Retired Postman',
      role: 'stroller',
      isFemale: false,
      skinToneHex: 0xdab092,
      hairColorHex: 0x9ca3af,
      eyeColorHex: 0x5c6e7a,
      hairStyle: 'receding_senior',
      facialHair: 'light_stubble',
      upperStyle: 'tailored_blazer',
      lowerStyle: 'chinos',
      upperColorHex: 0x4b5563,
      upperAccentHex: 0xe5e7eb,
      lowerColorHex: 0x6b5b45,
      shoeColorHex: 0x3b2f26,
      shoulderWidth: 0.98,
      hipWidth: 1.0,
      waistRatio: 1.07,
      muscleTone: 0.35,
      pathPoints: [
        [15.8, 12.0],
        [15.8, 28.0],
      ],
      idleHeadingRad: 0,
      initialPathT: 0.25,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.stroll,
      wavePhaseOffsetSec: 0,
    },
    // Joggers (3.0 m/s) running along Ocean Drive east promenade & Bayview Park loop
    {
      id: 'stage3_jogger_1',
      name: 'Sofia Morales',
      job: 'Physiotherapist',
      role: 'jogger',
      isFemale: true,
      skinToneHex: 0xc58c64,
      hairColorHex: 0x3e2a1e,
      eyeColorHex: 0x3e2718,
      hairStyle: 'sleek_ponytail',
      facialHair: 'none',
      upperStyle: 'tshirt_casual',
      lowerStyle: 'slim_jeans',
      upperColorHex: 0x059669,
      upperAccentHex: 0xd1fae5,
      lowerColorHex: 0x1e293b,
      shoeColorHex: 0xf8fafc,
      shoulderWidth: 0.94,
      hipWidth: 1.02,
      waistRatio: 0.85,
      muscleTone: 0.72,
      pathPoints: [
        [13.4, -29.0],
        [13.4, -8.8],
      ],
      idleHeadingRad: 0,
      initialPathT: 0.78,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.run,
      wavePhaseOffsetSec: 0,
    },
    {
      id: 'stage3_jogger_2',
      name: 'Daniel Okafor',
      job: 'Coach',
      role: 'jogger',
      isFemale: false,
      skinToneHex: 0x5c3a24,
      hairColorHex: 0x26201c,
      eyeColorHex: 0x23160f,
      hairStyle: 'curly_crop',
      facialHair: 'none',
      upperStyle: 'tshirt_casual',
      lowerStyle: 'cargo_work_pants',
      upperColorHex: 0xea580c,
      upperAccentHex: 0xffedd5,
      lowerColorHex: 0x1f2937,
      shoeColorHex: 0xe2e8f0,
      shoulderWidth: 1.08,
      hipWidth: 0.94,
      waistRatio: 0.92,
      muscleTone: 0.82,
      pathPoints: [
        [-13.4, 29.0],
        [-13.4, 8.8],
      ],
      idleHeadingRad: Math.PI,
      initialPathT: 0.68,
      baseY: 0.14,
      speedMps: STAGE3_LOCOMOTION_SPEEDS.run,
      wavePhaseOffsetSec: 0,
    },
    // Bench sitters seated cleanly on Bayview Park benches ([27, 14.5] facing south, [27, 27.5] facing north)
    {
      id: 'stage3_sitter_1',
      name: 'Elena Costa',
      job: 'Librarian',
      role: 'bench_sitter',
      isFemale: true,
      skinToneHex: 0xd9a886,
      hairColorHex: 0x6b3f24,
      eyeColorHex: 0x4b5e42,
      hairStyle: 'braided_crown',
      facialHair: 'none',
      upperStyle: 'shirt_collar',
      lowerStyle: 'chinos',
      upperColorHex: 0x4338ca,
      upperAccentHex: 0xe0e7ff,
      lowerColorHex: 0x3f3f46,
      shoeColorHex: 0x292524,
      shoulderWidth: 0.93,
      hipWidth: 1.03,
      waistRatio: 0.9,
      muscleTone: 0.4,
      pathPoints: [[27.0, 14.55]],
      idleHeadingRad: 0,
      initialPathT: 0,
      baseY: 0.18,
      speedMps: 0,
      wavePhaseOffsetSec: 0,
    },
    {
      id: 'stage3_sitter_2',
      name: 'Samir Haddad',
      job: 'Journalist',
      role: 'bench_sitter',
      isFemale: false,
      skinToneHex: 0xb98562,
      hairColorHex: 0x332720,
      eyeColorHex: 0x362417,
      hairStyle: 'short_textured',
      facialHair: 'light_stubble',
      upperStyle: 'bomber_jacket',
      lowerStyle: 'slim_jeans',
      upperColorHex: 0x3f6212,
      upperAccentHex: 0xecfccb,
      lowerColorHex: 0x1e293b,
      shoeColorHex: 0x44403c,
      shoulderWidth: 1.0,
      hipWidth: 0.97,
      waistRatio: 0.98,
      muscleTone: 0.5,
      pathPoints: [[27.0, 27.45]],
      idleHeadingRad: Math.PI,
      initialPathT: 0,
      baseY: 0.18,
      speedMps: 0,
      wavePhaseOffsetSec: 0,
    },
    // Shopkeepers standing right beside open Ocean Drive storefronts, waving gently to passersby
    {
      id: 'stage3_shopkeeper_1',
      name: 'Kavita Rao',
      job: 'Baker',
      role: 'shopkeeper',
      isFemale: true,
      skinToneHex: 0xa16c4a,
      hairColorHex: 0x2e231c,
      eyeColorHex: 0x2e1f15,
      hairStyle: 'bun_updo',
      facialHair: 'none',
      upperStyle: 'work_vest',
      lowerStyle: 'tailored_trousers',
      upperColorHex: 0x92400e,
      upperAccentHex: 0xfef3c7,
      lowerColorHex: 0x27272a,
      shoeColorHex: 0x1c1917,
      shoulderWidth: 0.94,
      hipWidth: 1.02,
      waistRatio: 0.91,
      muscleTone: 0.48,
      pathPoints: [[-10.2, 11.4]],
      idleHeadingRad: Math.PI * 0.42,
      initialPathT: 0,
      baseY: 0.14,
      speedMps: 0,
      wavePhaseOffsetSec: 0.5,
    },
    {
      id: 'stage3_shopkeeper_2',
      name: 'Marco Rossi',
      job: 'Barista',
      role: 'shopkeeper',
      isFemale: false,
      skinToneHex: 0xdab08c,
      hairColorHex: 0x4a3525,
      eyeColorHex: 0x443522,
      hairStyle: 'short_textured',
      facialHair: 'mustache',
      upperStyle: 'work_vest',
      lowerStyle: 'chinos',
      upperColorHex: 0x166534,
      upperAccentHex: 0xdcfce7,
      lowerColorHex: 0x292524,
      shoeColorHex: 0x18181b,
      shoulderWidth: 1.03,
      hipWidth: 0.98,
      waistRatio: 0.98,
      muscleTone: 0.56,
      pathPoints: [[10.4, 12.6]],
      idleHeadingRad: -Math.PI * 0.42,
      initialPathT: 0,
      baseY: 0.14,
      speedMps: 0,
      wavePhaseOffsetSec: 3.1,
    },
  ];

  return entries.map((e) => ({
    ...e,
    targetHeadHeightM: e.isFemale ? STAGE3_TARGET_HEIGHT_FEMALE_M : STAGE3_TARGET_HEIGHT_MALE_M,
  }));
}

function toAppearanceSpec(p: Stage3PersonSpec, idx: number): HumanAppearanceSpec {
  const heightScale = computeStage3HeightScale(p.isFemale, idx + 1);
  return {
    id: p.id,
    isFemale: p.isFemale,
    proportions: {
      heightScale,
      shoulderWidth: p.shoulderWidth,
      hipWidth: p.hipWidth,
      torsoDepth: 0.98 + (idx % 3) * 0.03,
      waistRatio: p.waistRatio,
      muscleTone: p.muscleTone,
      isFemale: p.isFemale,
    },
    skinToneHex: p.skinToneHex,
    hairColorHex: clampHairLuminance(p.hairColorHex),
    eyeColorHex: p.eyeColorHex,
    hairStyle: p.hairStyle,
    facialHair: p.facialHair,
    jawWidth: p.isFemale ? -0.04 : 0.05,
    cheekFullness: 0.02 + (idx % 2) * 0.02,
    noseLength: 0.01 + (idx % 3) * 0.01,
    lipFullness: p.isFemale ? 0.06 : 0.01,
    browStrength: p.isFemale ? 0.01 : 0.06,
    outfit: {
      upperStyle: p.upperStyle,
      lowerStyle: p.lowerStyle,
      footwearStyle: p.role === 'jogger' ? 'sneakers' : p.role === 'shopkeeper' ? 'work_boots' : 'dress_shoes',
      upperColorHex: p.upperColorHex,
      upperAccentHex: p.upperAccentHex,
      innerShirtHex: 0xf8fafc,
      lowerColorHex: p.lowerColorHex,
      shoeColorHex: p.shoeColorHex,
      showUVBackEmblem: false,
      accessory: p.role === 'walker' && idx % 2 === 0 ? 'sunglasses' : 'watch',
    },
    detailLevel: 'npc_full',
  };
}

export interface Stage3LivingCrowdHandle {
  group: THREE.Group;
  actors: Array<{ spec: Stage3PersonSpec; rig: ArticulatedCharacterRig }>;
  update: (dt: number, elapsed: number, playerX: number, playerZ: number) => void;
  getStats: () => {
    totalPeople: number;
    walkers: number;
    strollers: number;
    joggers: number;
    benchSitters: number;
    shopkeepers: number;
    femaleAvgHeightM: number;
    maleAvgHeightM: number;
    crossFadeSec: number;
    rocketboxAssetsPresent: boolean;
  };
  getActorPositions: () => { id: string; name: string; x: number; z: number; radius: number }[];
  triggerGreetWave: (id: string, playerX: number, playerZ: number, durationSec?: number) => boolean;
  dispose: () => void;
}

/**
 * Builds and animates the grounded Stage 3 Ocean Drive crowd (walkers, strollers, joggers,
 * bench sitters, and waving shopkeepers) with exact 1.5 m / 1.6 m toe-to-head proportions
 * and 0.25 s cross-fade stride-locked animation states.
 */
export function buildStage3LivingCrowd(scene: THREE.Scene): Stage3LivingCrowdHandle {
  const specs = generateStage3CrowdPlacements();
  const group = new THREE.Group();
  group.name = 'stage3_living_crowd';

  const actors = specs.map((spec, idx) => {
    const appearance = toAppearanceSpec(spec, idx);
    const rig = createHumanRigFromSpec(appearance, spec.upperAccentHex, false);
    const [sx, sz] = spec.pathPoints[0];
    rig.root.position.set(sx, spec.baseY, sz);
    rig.root.rotation.y = spec.idleHeadingRad;
    group.add(rig.root);

    const len =
      spec.pathPoints.length >= 2
        ? Math.hypot(
            spec.pathPoints[1][0] - spec.pathPoints[0][0],
            spec.pathPoints[1][1] - spec.pathPoints[0][1]
          )
        : 0;
    return {
      spec,
      rig,
      distAlong: len * spec.initialPathT,
      dir: 1 as 1 | -1,
      pathLen: len,
      greetUntilSec: 0,
      greetTargetX: 0,
      greetTargetZ: 0,
    };
  });
  let lastElapsedSec = 0;
  let rocketboxAssetsPresent = false;
  let disposed = false;

  scene.add(group);

  // Attach distinct MIT-licensed Rocketbox GLBs matched to each NPC's job, role & gender
  if (typeof window !== 'undefined') {
    actors.forEach((actor, idx) => {
      const modelFile = pickCrowdRocketboxModel(actor.spec, idx);
      const hueShiftRad = idx % 3 === 0 ? 0 : ((idx * 1.47) % (Math.PI * 2));
      const brightness = 0.85 + ((idx * 0.17) % 0.35);
      const hairColorHex =
        idx % 2 === 0 ? null : ROCKETBOX_CROWD_HAIR_PALETTE[idx % ROCKETBOX_CROWD_HAIR_PALETTE.length];
      void attachRocketboxAvatarToRig(
        actor.rig,
        actor.spec.isFemale,
        actor.spec.upperColorHex,
        actor.spec.lowerColorHex,
        modelFile,
        () => disposed,
        {
          isHero: false,
          hueShiftRad,
          brightness,
          hairColorHex,
        }
      ).then((ok) => {
        if (ok && !disposed) rocketboxAssetsPresent = true;
      });
    });
  }

  const update = (dt: number, elapsed: number, playerX: number, playerZ: number) => {
    lastElapsedSec = elapsed;
    const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
    for (const actor of actors) {
      const { spec, rig } = actor;
      let moveSpeed = 0;
      let heading = spec.idleHeadingRad;
      let isSeated = spec.role === 'bench_sitter';
      let greetTimer = 0;
      let forceGait: 'stroll' | 'walk' | 'run' | 'wave' | undefined;

      if (elapsed < actor.greetUntilSec) {
        heading = Math.atan2(
          actor.greetTargetX - rig.root.position.x,
          actor.greetTargetZ - rig.root.position.z
        );
        rig.root.rotation.y = heading;
        moveSpeed = 0;
        greetTimer = actor.greetUntilSec - elapsed;
        forceGait = 'wave';
      } else if (spec.pathPoints.length >= 2 && actor.pathLen > 0.1 && spec.speedMps > 0) {
        const [ax, az] = spec.pathPoints[0];
        const [bx, bz] = spec.pathPoints[1];
        actor.distAlong += spec.speedMps * safeDt * actor.dir;
        if (actor.distAlong >= actor.pathLen) {
          actor.distAlong = actor.pathLen;
          actor.dir = -1;
        } else if (actor.distAlong <= 0) {
          actor.distAlong = 0;
          actor.dir = 1;
        }
        const t = actor.distAlong / actor.pathLen;
        const px = ax + (bx - ax) * t;
        const pz = az + (bz - az) * t;
        const dx = (bx - ax) * actor.dir;
        const dz = (bz - az) * actor.dir;
        heading = Math.atan2(dx, dz);
        rig.root.position.set(px, spec.baseY, pz);
        rig.root.rotation.y = heading;
        moveSpeed = spec.speedMps;
        forceGait =
          spec.role === 'jogger' ? 'run' : spec.role === 'stroller' ? 'stroll' : 'walk';
      } else if (spec.role === 'shopkeeper') {
        const [sx, sz] = spec.pathPoints[0];
        const distPlayer = Math.hypot(playerX - sx, playerZ - sz);
        // Periodic friendly wave (or wave when player walks near storefront)
        const waveCycle = (elapsed + spec.wavePhaseOffsetSec) % 7.5;
        if (distPlayer < 12 || waveCycle < 2.1) {
          greetTimer = 1.2;
          forceGait = 'wave';
          heading = distPlayer < 14 ? Math.atan2(playerX - sx, playerZ - sz) : spec.idleHeadingRad;
          rig.root.rotation.y = heading;
        }
      }

      const distToPlayer = Math.hypot(
        rig.root.position.x - playerX,
        rig.root.position.z - playerZ
      );
      animateCharacterRig(rig, moveSpeed, true, elapsed, safeDt, false, isSeated, {
        walkStyle:
          spec.role === 'jogger'
            ? 'athletic'
            : spec.role === 'stroller'
            ? 'elderly_cautious'
            : 'relaxed',
        forceGait,
        greetTimer,
        heading,
        worldX: rig.root.position.x,
        worldZ: rig.root.position.z,
        groundY: spec.baseY,
        distanceMeters: distToPlayer,
        expression: spec.role === 'shopkeeper' || spec.role === 'bench_sitter' ? 'happy' : 'neutral',
      });
    }
  };

  const getStats = () => {
    const fHeights = specs.filter((s) => s.isFemale).map((s) => s.targetHeadHeightM);
    const mHeights = specs.filter((s) => !s.isFemale).map((s) => s.targetHeadHeightM);
    return {
      totalPeople: specs.length,
      walkers: specs.filter((s) => s.role === 'walker').length,
      strollers: specs.filter((s) => s.role === 'stroller').length,
      joggers: specs.filter((s) => s.role === 'jogger').length,
      benchSitters: specs.filter((s) => s.role === 'bench_sitter').length,
      shopkeepers: specs.filter((s) => s.role === 'shopkeeper').length,
      femaleAvgHeightM: fHeights.reduce((a, b) => a + b, 0) / Math.max(1, fHeights.length),
      maleAvgHeightM: mHeights.reduce((a, b) => a + b, 0) / Math.max(1, mHeights.length),
      crossFadeSec: STAGE3_CROSSFADE_SEC,
      rocketboxAssetsPresent,
    };
  };

  const dispose = () => {
    disposed = true;
    for (const actor of actors) {
      disposeGlbAvatarFromRig(actor.rig);
      actor.rig.dispose();
    }
    scene.remove(group);
    group.clear();
  };

  const getActorPositions = () =>
    actors.map((a, idx) => ({
      id: a.spec.id,
      name:
        [
          'Aarav Mehta',
          'Priya Nair',
          'Rohan Kulkarni',
          'Meera Iyer',
          'Vikram Rao',
          'Ananya Desai',
          'Kabir Sharma',
          'Sneha Joshi',
        ][idx % 8],
      x: a.rig.root.position.x,
      z: a.rig.root.position.z,
      radius: 0.36,
    }));

  const triggerGreetWave = (id: string, playerX: number, playerZ: number, durationSec = 3.2) => {
    const found = actors.find((a) => a.spec.id === id);
    if (!found) return false;
    found.greetUntilSec = lastElapsedSec + durationSec;
    found.greetTargetX = playerX;
    found.greetTargetZ = playerZ;
    return true;
  };

  return {
    group,
    actors: actors.map((a) => ({ spec: a.spec, rig: a.rig })),
    update,
    getStats,
    getActorPositions,
    triggerGreetWave,
    dispose,
  };
}
