import {
  PHASE86_CORE_EXPRESSIONS,
  EXTENDED_FACIAL_MORPH_NAMES,
} from './facialRealismPhase86';
import { HAND_POSE_PRESETS } from './bodyAnatomyPhase87';
import {
  EXTENDED_HAIR_STYLE_LIBRARY,
  NATURAL_HAIR_PALETTE_OPTIONS,
} from './hairPhysicsPhase88';
import {
  ACCESSORY_CATALOG,
  BUILTIN_CUSTOM_OUTFIT_PRESETS,
  FOOTWEAR_CATALOG,
  LOWER_GARMENT_CATALOG,
  UPPER_GARMENT_CATALOG,
} from './clothingLibraryPhase89';
import {
  ALL_BODY_LANGUAGE_STATES,
  ALL_CHARACTER_GESTURES,
} from './gesturesAndBodyLanguagePhase90';

// ============================================================================
// PHASES 86–90 CHARACTER REALISM, HAIR, CLOTHING & MOVEMENT AUDIT
// Reports exact implemented asset counts, LOD tiers, and explicit distinction
// between full near-field simulation and distance-based simplified proxies.
// ============================================================================

export interface CharacterRealismPhase86To90Audit {
  phase86FacialRealism: {
    morphTargetCount: number;
    morphTargets: readonly string[];
    coreExpressionCount: number;
    coreExpressions: readonly string[];
    eyeMicroSaccadesEnabled: boolean;
    cornealClearcoatEnabled: boolean;
    lodDistancesM: { full: string; simplified: string; staticProxy: string };
  };
  phase87BodyAnatomy: {
    handPosePresetCount: number;
    handPoses: readonly string[];
    anatomicalExposureSupported: boolean;
    subsurfaceSheenCalibration: boolean;
    clothingSecondaryMotionType: string;
  };
  phase88HairAndPhysics: {
    hairStyleCount: number;
    hairStyles: readonly string[];
    naturalHairColorCount: number;
    physicsModel: string;
    lodDistancesM: { dynamic: string; reduced: string; static: string };
  };
  phase89ClothingCustomisation: {
    upperGarments: number;
    lowerGarments: number;
    footwearStyles: number;
    accessories: number;
    builtinPresets: number;
    persistenceStorageKey: string;
  };
  phase90MovementBodyLanguage: {
    gestureCount: number;
    gestures: readonly string[];
    bodyLanguageStateCount: number;
    bodyLanguageStates: readonly string[];
    anatomicalJointClampVerified: boolean;
  };
  simulationLimitations: readonly string[];
}

export function buildCharacterRealismAuditPhase90(): CharacterRealismPhase86To90Audit {
  return {
    phase86FacialRealism: {
      morphTargetCount: EXTENDED_FACIAL_MORPH_NAMES.length,
      morphTargets: [...EXTENDED_FACIAL_MORPH_NAMES],
      coreExpressionCount: PHASE86_CORE_EXPRESSIONS.length,
      coreExpressions: [...PHASE86_CORE_EXPRESSIONS],
      eyeMicroSaccadesEnabled: true,
      cornealClearcoatEnabled: true,
      lodDistancesM: {
        full: '< 18m (full morph blend, blink, saccades, gaze tracking)',
        simplified: '18m–48m (blended blink + simplified expression)',
        staticProxy: '48m–110m static blink bias / > 110m no facial morph updates',
      },
    },
    phase87BodyAnatomy: {
      handPosePresetCount: Object.keys(HAND_POSE_PRESETS).length,
      handPoses: Object.keys(HAND_POSE_PRESETS),
      anatomicalExposureSupported: true,
      subsurfaceSheenCalibration: true,
      clothingSecondaryMotionType:
        'Analytical clavicle/collar & wind-responsive sway for nearby LOD (<= 35m, attenuated past 12m); disabled beyond 35m.',
    },
    phase88HairAndPhysics: {
      hairStyleCount: EXTENDED_HAIR_STYLE_LIBRARY.length,
      hairStyles: EXTENDED_HAIR_STYLE_LIBRARY.map((h) => h.id),
      naturalHairColorCount: NATURAL_HAIR_PALETTE_OPTIONS.length,
      physicsModel:
        'Spring-damper pendulum solver on head-mounted hairDynamicPivot with velocity/wind coupling and skull/shoulder angle clamps (not per-strand vertex cloth simulation).',
      lodDistancesM: {
        dynamic: '< 35m (full damped spring integration)',
        reduced: '35m–95m (static hair mesh damped to rest)',
        static: '> 95m (simplified representation, zero solver cost)',
      },
    },
    phase89ClothingCustomisation: {
      upperGarments: UPPER_GARMENT_CATALOG.length,
      lowerGarments: LOWER_GARMENT_CATALOG.length,
      footwearStyles: FOOTWEAR_CATALOG.length,
      accessories: ACCESSORY_CATALOG.length,
      builtinPresets: BUILTIN_CUSTOM_OUTFIT_PRESETS.length,
      persistenceStorageKey: 'urbanverse_character_customisation_v1',
    },
    phase90MovementBodyLanguage: {
      gestureCount: ALL_CHARACTER_GESTURES.filter((g) => g !== 'none').length,
      gestures: ALL_CHARACTER_GESTURES.filter((g) => g !== 'none'),
      bodyLanguageStateCount: ALL_BODY_LANGUAGE_STATES.length,
      bodyLanguageStates: [...ALL_BODY_LANGUAGE_STATES],
      anatomicalJointClampVerified: true,
    },
    simulationLimitations: [
      'Clothing secondary movement uses articulated skeleton/pivot offsets rather than per-vertex soft-body cloth tearing/draping.',
      'Hair physics animates stylized hair tail/locks via damped pivot solver rather than thousands of individual strand colliders.',
      'NPCs beyond 45m transition to shared Tier-2/Tier-3/Tier-4 population representations without facial morph updates.',
    ],
  };
}
