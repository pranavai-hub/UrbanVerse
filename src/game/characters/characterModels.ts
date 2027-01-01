import * as THREE from 'three';
import { PlayableCharacterId } from '../../types/game';
import {
  createHumanoidSkeleton,
  HumanoidSkeletonInstance,
} from './humanoidSkeleton';
import {
  buildCharacterMeshAssembly,
  CharacterMeshAssembly,
  CharacterOutfitConfig,
  HumanAppearanceSpec,
} from './humanoidGeometry';
import {
  CharacterAnimationController,
  CharacterAnimationUpdateParams,
  FacialExpressionState,
  NPCWalkStyle,
} from './humanoidAnimations';
import {
  CharacterCustomisationProfile,
  profileToOutfitConfig,
} from './clothingLibraryPhase89';
import {
  BodyLanguageStateId,
  CharacterGestureId,
} from './gesturesAndBodyLanguagePhase90';

export type CelesteWardrobeId =
  | 'casual'
  | 'office'
  | 'architecture_site'
  | 'outdoor'
  | 'story_event';

export const CELESTE_WARDROBE_PRESETS: Record<CelesteWardrobeId, CharacterOutfitConfig> = {
  casual: {
    upperStyle: 'bomber_jacket',
    lowerStyle: 'slim_jeans',
    footwearStyle: 'sneakers',
    upperColorHex: 0xbe123c,
    upperAccentHex: 0xfbbf24,
    innerShirtHex: 0xf8fafc,
    lowerColorHex: 0x1e293b,
    shoeColorHex: 0xf1f5f9,
    showUVBackEmblem: false,
    accessory: 'sunglasses',
  },
  office: {
    upperStyle: 'tailored_blazer',
    lowerStyle: 'tailored_trousers',
    footwearStyle: 'dress_shoes',
    upperColorHex: 0x1e293b,
    upperAccentHex: 0xfbbf24,
    innerShirtHex: 0xf8fafc,
    lowerColorHex: 0x0f172a,
    shoeColorHex: 0x18181b,
    showUVBackEmblem: false,
    accessory: 'id_badge',
  },
  architecture_site: {
    upperStyle: 'work_vest',
    lowerStyle: 'cargo_work_pants',
    footwearStyle: 'work_boots',
    upperColorHex: 0xea580c,
    upperAccentHex: 0xfacc15,
    innerShirtHex: 0x334155,
    lowerColorHex: 0x334155,
    shoeColorHex: 0x451a03,
    showUVBackEmblem: false,
    accessory: 'safety_hardhat',
  },
  outdoor: {
    upperStyle: 'hoodie_parka',
    lowerStyle: 'chinos',
    footwearStyle: 'sneakers',
    upperColorHex: 0x0d9488,
    upperAccentHex: 0x2dd4bf,
    innerShirtHex: 0xf8fafc,
    lowerColorHex: 0x334155,
    shoeColorHex: 0xf8fafc,
    showUVBackEmblem: false,
    accessory: 'blueprint_tube',
  },
  story_event: {
    upperStyle: 'tailored_blazer',
    lowerStyle: 'tailored_trousers',
    footwearStyle: 'dress_shoes',
    upperColorHex: 0x881337,
    upperAccentHex: 0xfde047,
    innerShirtHex: 0xf8fafc,
    lowerColorHex: 0x0f172a,
    shoeColorHex: 0x090d16,
    showUVBackEmblem: false,
    accessory: 'watch',
  },
};

export function createPhoenixAppearanceSpec(): HumanAppearanceSpec {
  return {
    id: 'phoenix_carter',
    isFemale: false,
    proportions: {
      heightScale: 1.02,
      shoulderWidth: 1.05,
      hipWidth: 0.96,
      torsoDepth: 1.02,
      waistRatio: 0.96,
      muscleTone: 0.72,
      isFemale: false,
    },
    skinToneHex: 0xd49a6a,
    hairColorHex: 0x1e1916,
    eyeColorHex: 0x0284c7,
    hairStyle: 'short_textured',
    facialHair: 'light_stubble',
    jawWidth: 0.08,
    cheekFullness: 0.02,
    noseLength: 0.04,
    lipFullness: 0.02,
    browStrength: 0.08,
    outfit: {
      upperStyle: 'bomber_jacket',
      lowerStyle: 'slim_jeans',
      footwearStyle: 'sneakers',
      upperColorHex: 0x1e293b,
      upperAccentHex: 0x38bdf8,
      innerShirtHex: 0x0ea5e9,
      lowerColorHex: 0x0f172a,
      shoeColorHex: 0xf8fafc,
      showUVBackEmblem: true,
      accessory: 'watch',
    },
    detailLevel: 'hero',
  };
}

export function createCelesteAppearanceSpec(
  wardrobe: CelesteWardrobeId = 'casual'
): HumanAppearanceSpec {
  return {
    id: 'celeste_morgan',
    isFemale: true,
    proportions: {
      heightScale: 0.96,
      shoulderWidth: 0.93,
      hipWidth: 1.03,
      torsoDepth: 0.96,
      waistRatio: 0.86,
      muscleTone: 0.42,
      isFemale: true,
    },
    skinToneHex: 0xdba378,
    hairColorHex: 0x1e1b4b,
    eyeColorHex: 0x92400e,
    hairStyle: 'sleek_ponytail',
    facialHair: 'none',
    jawWidth: -0.06,
    cheekFullness: 0.06,
    noseLength: -0.02,
    lipFullness: 0.1,
    browStrength: 0.01,
    outfit: { ...CELESTE_WARDROBE_PRESETS[wardrobe] },
    detailLevel: 'hero',
  };
}

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  hips: THREE.Bone;
  torso: THREE.SkinnedMesh;
  headGroup: THREE.Bone;
  leftArm: THREE.Bone;
  rightArm: THREE.Bone;
  leftLeg: THREE.Bone;
  rightLeg: THREE.Bone;
  markerRing: THREE.Mesh;
  walkCycle: number;
  squashY: number;
  skeletonInst: HumanoidSkeletonInstance;
  meshAssembly: CharacterMeshAssembly;
  animController: CharacterAnimationController;
  appearance: HumanAppearanceSpec;
  applyWardrobeOutfit: (
    outfitId: string | null,
    jacketColorHex: number,
    trouserColorHex?: number,
    accentColorHex?: number
  ) => void;
  applyCelesteWardrobe: (wardrobe: CelesteWardrobeId) => void;
  applyCustomAppearance: (profile: CharacterCustomisationProfile) => void;
  dispose: () => void;
}

/**
 * Instantiates a realistic hierarchical SkinnedMesh human rig (with 45 bones,
 * 5 articulated fingers/hand, 5 toes/foot, 7 facial morph targets, blinking/eye tracking,
 * AnimationMixer & 2-bone IK) from any HumanAppearanceSpec.
 */
export function createHumanRigFromSpec(
  appearance: HumanAppearanceSpec,
  ringColorHex = 0x38bdf8,
  showGroundRing = false
): ArticulatedCharacterRig {
  const root = new THREE.Group();
  root.name = `character_${appearance.id}`;

  const shadowGeo = new THREE.CircleGeometry(0.46, 18);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x020617,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.014;
  root.add(shadowDisc);

  const ringGeo = new THREE.RingGeometry(0.5, 0.62, 22);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColorHex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const markerRing = new THREE.Mesh(ringGeo, ringMat);
  markerRing.position.y = 0.022;
  markerRing.visible = showGroundRing;
  root.add(markerRing);

  const skeletonInst = createHumanoidSkeleton(appearance.proportions);
  const meshAssembly = buildCharacterMeshAssembly(appearance, skeletonInst);
  root.add(meshAssembly.rootGroup);

  const animController = new CharacterAnimationController(
    skeletonInst,
    meshAssembly,
    appearance.hairStyle
  );

  let lastAppliedWardrobeKey = '';
  let lastCustomAppearanceKey = '';

  const applyWardrobeOutfit = (
    outfitId: string | null,
    jacketColorHex: number,
    trouserColorHex = 0x0f172a,
    accentColorHex = 0x38bdf8
  ) => {
    const key = `${outfitId ?? 'custom'}|${jacketColorHex}|${trouserColorHex}|${accentColorHex}`;
    if (key === lastAppliedWardrobeKey) return;
    lastAppliedWardrobeKey = key;
    lastCustomAppearanceKey = '';

    let upperStyle = appearance.outfit.upperStyle;
    let lowerStyle = appearance.outfit.lowerStyle;
    let footwearStyle = appearance.outfit.footwearStyle;
    let showUV = appearance.id === 'phoenix_carter';
    let accessory = appearance.outfit.accessory;

    if (outfitId === 'outfit_metrovale_executive_suit') {
      upperStyle = 'tailored_blazer';
      lowerStyle = 'tailored_trousers';
      footwearStyle = 'dress_shoes';
      showUV = false;
      accessory = 'watch';
    } else if (outfitId === 'outfit_solstice_evening_gala') {
      upperStyle = 'tailored_blazer';
      lowerStyle = 'tailored_trousers';
      footwearStyle = 'dress_shoes';
      showUV = false;
      accessory = 'watch';
    } else if (outfitId === 'outfit_frostpeak_alpine_parka') {
      upperStyle = 'hoodie_parka';
      lowerStyle = 'cargo_work_pants';
      footwearStyle = 'work_boots';
      showUV = false;
      accessory = 'sunglasses';
    } else if (outfitId === 'outfit_coastal_marina_linen') {
      upperStyle = 'shirt_collar';
      lowerStyle = 'chinos';
      footwearStyle = 'coastal_loafers';
      showUV = false;
      accessory = 'sunglasses';
    } else if (outfitId === 'outfit_apex_motorsport_leather') {
      upperStyle = 'bomber_jacket';
      lowerStyle = 'slim_jeans';
      footwearStyle = 'sneakers';
      showUV = true;
      accessory = 'watch';
    } else {
      upperStyle = 'bomber_jacket';
      lowerStyle = 'slim_jeans';
      footwearStyle = 'sneakers';
      showUV = appearance.id === 'phoenix_carter';
      accessory = 'watch';
    }

    meshAssembly.applyOutfit(
      {
        upperStyle,
        lowerStyle,
        footwearStyle,
        upperColorHex: jacketColorHex,
        upperAccentHex: accentColorHex,
        innerShirtHex: appearance.outfit.innerShirtHex,
        lowerColorHex: trouserColorHex,
        shoeColorHex: footwearStyle === 'dress_shoes' ? 0x111827 : 0xf8fafc,
        showUVBackEmblem: showUV,
        accessory,
      },
      skeletonInst
    );
  };

  const applyCelesteWardrobe = (wardrobe: CelesteWardrobeId) => {
    lastCustomAppearanceKey = '';
    const preset = CELESTE_WARDROBE_PRESETS[wardrobe];
    meshAssembly.applyOutfit(preset, skeletonInst);
  };

  const applyCustomAppearance = (profile: CharacterCustomisationProfile) => {
    const key = [
      profile.hairStyle,
      profile.hairColorHex,
      profile.upperStyle,
      profile.lowerStyle,
      profile.footwearStyle,
      profile.accessory,
      profile.upperColorHex,
      profile.upperAccentHex,
      profile.lowerColorHex,
      profile.shoeColorHex,
    ].join('|');
    if (key === lastCustomAppearanceKey) return;
    lastCustomAppearanceKey = key;
    lastAppliedWardrobeKey = '';

    meshAssembly.applyHairAndAppearance(
      { hairStyle: profile.hairStyle, hairColorHex: profile.hairColorHex },
      skeletonInst
    );
    animController.setHairStyleForPhysics(profile.hairStyle);
    meshAssembly.applyOutfit(profileToOutfitConfig(profile), skeletonInst);
  };

  const dispose = () => {
    animController.dispose();
    meshAssembly.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
  };

  return {
    root,
    hips: skeletonInst.bones.Hips,
    torso: meshAssembly.upperGarmentMesh,
    headGroup: skeletonInst.bones.Head,
    leftArm: skeletonInst.bones.LeftUpperArm,
    rightArm: skeletonInst.bones.RightUpperArm,
    leftLeg: skeletonInst.bones.LeftThigh,
    rightLeg: skeletonInst.bones.RightThigh,
    markerRing,
    walkCycle: 0,
    squashY: 1,
    skeletonInst,
    meshAssembly,
    animController,
    appearance,
    applyWardrobeOutfit,
    applyCelesteWardrobe,
    applyCustomAppearance,
    dispose,
  };
}

/**
 * Builds the upgraded realistic SkinnedMesh 3D human character rig for Phoenix Carter
 * or Celeste Morgan.
 */
export function createCharacterRig(characterId: PlayableCharacterId): ArticulatedCharacterRig {
  const isPhoenix = characterId === 'phoenix';
  const spec = isPhoenix ? createPhoenixAppearanceSpec() : createCelesteAppearanceSpec('casual');
  return createHumanRigFromSpec(spec, isPhoenix ? 0x38bdf8 : 0xf43f5e, true);
}

export interface ExtendedCharacterAnimOptions {
  isCrouching?: boolean;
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

/**
 * Updates skeletal character animation, AnimationMixer state transitions,
 * ground-contact IK, facial expressions, blinking, eye tracking, and jump/land squash.
 */
export function animateCharacterRig(
  rig: ArticulatedCharacterRig,
  speedMetersPerSec: number,
  isGrounded: boolean,
  elapsedTime: number,
  dt: number,
  isActivePlayable: boolean,
  isSeated = false,
  extended?: ExtendedCharacterAnimOptions
) {
  rig.markerRing.visible = isActivePlayable;

  if (rig.squashY > 1.05) {
    rig.animController.triggerJumpSquash(rig.squashY);
    rig.squashY = 1.0;
  }

  const updateParams: CharacterAnimationUpdateParams = {
    dt,
    elapsed: elapsedTime,
    speedMs: speedMetersPerSec,
    isGrounded,
    isSeated,
    ...extended,
  };
  rig.animController.update(updateParams);
  if (speedMetersPerSec > 0.25) {
    rig.walkCycle += speedMetersPerSec * 1.95 * dt;
  }

  const glbAnimator = rig.root.userData.glbAvatarAnimator as
    | { update: (action: 'stand' | 'walk' | 'run' | 'sit' | 'wave', dt: number, elapsed: number) => void }
    | undefined;
  if (glbAnimator) {
    const s = rig.animController.currentState;
    const action: 'stand' | 'walk' | 'run' | 'sit' | 'wave' =
      s === 'run' || s === 'sprint'
        ? 'run'
        : s === 'sit' || s === 'driving'
          ? 'sit'
          : s === 'greet'
            ? 'wave'
            : s === 'walk' ||
                s === 'walk_slow' ||
                s === 'walk_fast' ||
                s === 'crouch_walk' ||
                s === 'carry_walk' ||
                s === 'strafe_left' ||
                s === 'strafe_right' ||
                s === 'walk_back'
              ? 'walk'
              : 'stand';
    glbAnimator.update(action, dt, elapsedTime);
  }
}
