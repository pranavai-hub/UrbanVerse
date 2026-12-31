import test from 'node:test';
import assert from 'node:assert/strict';
import {
  animateCharacterRig,
  createCharacterRig,
  createHumanRigFromSpec,
  createPhoenixAppearanceSpec,
} from './characterModels';
import {
  EXTENDED_FACIAL_MORPH_NAMES,
  FACIAL_EXPRESSION_PRESETS,
  PHASE86_CORE_EXPRESSIONS,
  computeFacialExpressionTargets,
  createEyeSaccadeState,
  deriveProceduralFacialStructure,
  resolveFacialLodTier,
  stepEyeSaccadeState,
} from './facialRealismPhase86';
import {
  HAND_POSE_PRESETS,
  HandPosePresetId,
  applyControlledAdultBodyVariation,
  applyHandPoseToSkeleton,
  computeClothingSecondaryMotion,
  computeNaturalSkinMaterialCalibration,
} from './bodyAnatomyPhase87';
import {
  EXTENDED_HAIR_STYLE_LIBRARY,
  HairPhysicsOutput,
  HairPhysicsSolver,
  NATURAL_HAIR_PALETTE_OPTIONS,
  resolveHairLodTier,
} from './hairPhysicsPhase88';
import {
  ACCESSORY_CATALOG,
  BUILTIN_CUSTOM_OUTFIT_PRESETS,
  FOOTWEAR_CATALOG,
  LOWER_GARMENT_CATALOG,
  UPPER_GARMENT_CATALOG,
  createDefaultCustomisationProfile,
  resolveContextualNpcClothingOverride,
} from './clothingLibraryPhase89';
import {
  ALL_BODY_LANGUAGE_STATES,
  ALL_CHARACTER_GESTURES,
  BODY_LANGUAGE_SPECS,
  resolveNpcContextualBehavior,
} from './gesturesAndBodyLanguagePhase90';
import { computeJointAnatomicalHealth } from './humanoidAnimations';
import { buildCharacterRealismAuditPhase90 } from './characterRealismAuditPhase90';
import { FACIAL_MORPH_NAMES } from './humanoidGeometry';
import { useGameStore } from '../../stores/useGameStore';
import { RESIDENCE_WARDROBE_OUTFITS } from '../economy/PropertySystem';

test('Phase 86: all 12 core expressions, smooth blending, saccades, LOD, and NPC facial differentiation', () => {
  assert.equal(PHASE86_CORE_EXPRESSIONS.length, 12);
  assert.equal(FACIAL_MORPH_NAMES.length, EXTENDED_FACIAL_MORPH_NAMES.length);

  for (const exp of PHASE86_CORE_EXPRESSIONS) {
    assert.ok(FACIAL_EXPRESSION_PRESETS[exp], `Missing preset for ${exp}`);
  }
  assert.equal(resolveFacialLodTier(4), 'near');
  assert.equal(resolveFacialLodTier(24), 'medium');
  assert.equal(resolveFacialLodTier(60), 'far');
  assert.equal(resolveFacialLodTier(120), 'very_far');

  const saccade = createEyeSaccadeState(3);
  for (let i = 0; i < 40; i++) {
    stepEyeSaccadeState(saccade, 0.05, i * 0.05, 'near', true);
  }
  assert.ok(Math.abs(saccade.saccadeYaw) <= 0.12);
  assert.ok(Math.abs(saccade.saccadePitch) <= 0.08);

  const nearHappy = computeFacialExpressionTargets({
    expression: 'happy',
    elapsed: 1.0,
    blinkWave: 0.7,
    lod: 'near',
    isTalking: false,
    isListening: false,
  });
  const farHappy = computeFacialExpressionTargets({
    expression: 'happy',
    elapsed: 1.0,
    blinkWave: 0.7,
    lod: 'far',
    isTalking: false,
    isListening: false,
  });
  assert.ok(nearHappy.morphs.smile > 0.7);
  assert.ok(nearHappy.morphs.blink > 0.5);
  assert.equal(farHappy.morphs.blink, FACIAL_EXPRESSION_PRESETS.happy.blinkBias);

  const phoenix = deriveProceduralFacialStructure({ id: 'phoenix_carter', isFemale: false });
  const celeste = deriveProceduralFacialStructure({ id: 'celeste_morgan', isFemale: true });
  const npcA = deriveProceduralFacialStructure({ id: 'cit_000101', isFemale: false });
  const npcB = deriveProceduralFacialStructure({ id: 'cit_000202', isFemale: false });
  assert.ok(phoenix.jawWidth > celeste.jawWidth);
  assert.notEqual(npcA.noseLength, npcB.noseLength);
  assert.notEqual(npcA.foreheadHeight, npcB.foreheadHeight);
});

test('Phase 87: anatomical hand poses, skin material calibration, body variation & clothing secondary motion', () => {
  const rig = createCharacterRig('phoenix');
  const handPoses = Object.keys(HAND_POSE_PRESETS) as HandPosePresetId[];
  assert.equal(handPoses.length, 8);

  for (const pose of handPoses) {
    applyHandPoseToSkeleton(rig.skeletonInst, 'Left', pose, 1.0);
    applyHandPoseToSkeleton(rig.skeletonInst, 'Right', pose, 1.0);
    assert.ok(Number.isFinite(rig.skeletonInst.bones.RightIndex1.rotation.x));
    assert.ok(Number.isFinite(rig.skeletonInst.bones.RightThumb1.rotation.z));
  }

  const lightSkin = computeNaturalSkinMaterialCalibration(0xf6d5be);
  const darkSkin = computeNaturalSkinMaterialCalibration(0x67391c);
  assert.ok(lightSkin.roughness >= 0.55 && lightSkin.roughness <= 0.75);
  assert.ok(darkSkin.roughness >= 0.55 && darkSkin.roughness <= 0.75);
  assert.ok(lightSkin.sheen > 0 && lightSkin.sheen <= 0.4);

  const varied = applyControlledAdultBodyVariation(
    {
      heightScale: 1,
      shoulderWidth: 1,
      hipWidth: 1,
      torsoDepth: 1,
      waistRatio: 0.9,
      muscleTone: 0.4,
      isFemale: false,
    },
    'cit_004242'
  );
  assert.ok(varied.heightScale >= 0.88 && varied.heightScale <= 1.09);
  assert.ok(varied.shoulderWidth >= 0.87 && varied.shoulderWidth <= 1.13);

  const nearSway = computeClothingSecondaryMotion({
    speedMs: 3.5,
    stridePhase: 1.1,
    elapsed: 1.2,
    windStrength01: 0.65,
    distanceMeters: 4,
    isLooseGarment: true,
  });
  const farSway = computeClothingSecondaryMotion({
    speedMs: 3.5,
    stridePhase: 1.1,
    elapsed: 1.2,
    windStrength01: 0.65,
    distanceMeters: 40,
    isLooseGarment: true,
  });
  assert.ok(Math.abs(nearSway.sleeveLagRad) > 0 || Math.abs(nearSway.coatHemPitchRad) > 0);
  assert.equal(farSway.coatHemPitchRad, 0);
  assert.equal(farSway.sleeveLagRad, 0);
  rig.dispose();
});

test('Phase 88: 12 hairstyles, 8 natural hair colors, HairPhysicsSolver wind response & LOD freeze', () => {
  assert.equal(EXTENDED_HAIR_STYLE_LIBRARY.length, 12);
  assert.equal(NATURAL_HAIR_PALETTE_OPTIONS.length, 8);

  const baseSpec = createPhoenixAppearanceSpec();
  for (const style of EXTENDED_HAIR_STYLE_LIBRARY) {
    const npcRig = createHumanRigFromSpec({
      ...baseSpec,
      id: `test_${style.id}`,
      hairStyle: style.id,
      hairColorHex: NATURAL_HAIR_PALETTE_OPTIONS[2].hex,
    });
    assert.ok(npcRig.meshAssembly.hairMesh.geometry.getAttribute('position').count > 30);
    npcRig.dispose();
  }

  const solver = new HairPhysicsSolver('sleek_ponytail');
  assert.equal(resolveHairLodTier(5), 'full_physics');
  assert.equal(resolveHairLodTier(50), 'static_mesh');
  assert.equal(resolveHairLodTier(120), 'simplified');

  let movingRes: HairPhysicsOutput | null = null;
  for (let i = 0; i < 30; i++) {
    movingRes = solver.step({
      dt: 0.02,
      elapsed: i * 0.02,
      forwardSpeedMs: 5.5,
      verticalSpeedMs: -2.0,
      turnRateRadPerSec: 1.2,
      windSpeedMs: 12.0,
      windDirX: 0,
      windDirZ: 1,
      characterHeadingRad: 0,
      distanceMeters: 2,
      isIndoors: false,
    });
  }
  assert.ok(movingRes);
  assert.equal(movingRes.isSimulationActive, true);
  assert.ok(Math.abs(movingRes.tailPitchRad) > 0.05);
  assert.ok(movingRes.tailPitchRad >= -0.08 && movingRes.tailPitchRad <= 0.7);

  let farRes: HairPhysicsOutput | null = null;
  for (let i = 0; i < 20; i++) {
    farRes = solver.step({
      dt: 0.05,
      elapsed: 10 + i * 0.05,
      forwardSpeedMs: 5.5,
      verticalSpeedMs: 0,
      turnRateRadPerSec: 0,
      windSpeedMs: 12.0,
      windDirX: 1,
      windDirZ: 0,
      characterHeadingRad: 0,
      distanceMeters: 60,
      isIndoors: false,
    });
  }
  assert.ok(farRes);
  assert.equal(farRes.isSimulationActive, false);
});

test('Phase 89: clothing library, bone-attached accessories, contextual NPC rules & store customisation persistence', () => {
  assert.equal(UPPER_GARMENT_CATALOG.length, 11);
  assert.equal(LOWER_GARMENT_CATALOG.length, 6);
  assert.equal(FOOTWEAR_CATALOG.length, 6);
  assert.equal(ACCESSORY_CATALOG.length, 16);
  assert.ok(BUILTIN_CUSTOM_OUTFIT_PRESETS.length >= 7);

  const rig = createCharacterRig('celeste');
  const baseProfile = createDefaultCustomisationProfile('celeste');

  for (const upper of UPPER_GARMENT_CATALOG) {
    rig.applyCustomAppearance({
      ...baseProfile,
      upperStyle: upper.id,
      lowerStyle: LOWER_GARMENT_CATALOG[0].id,
      footwearStyle: FOOTWEAR_CATALOG[0].id,
    });
    assert.ok(rig.meshAssembly.upperGarmentMesh.geometry.getAttribute('position').count > 20);
  }
  for (const lower of LOWER_GARMENT_CATALOG) {
    rig.applyCustomAppearance({
      ...baseProfile,
      lowerStyle: lower.id,
    });
    assert.ok(rig.meshAssembly.lowerGarmentMesh.geometry.getAttribute('position').count > 20);
  }
  for (const foot of FOOTWEAR_CATALOG) {
    rig.applyCustomAppearance({
      ...baseProfile,
      footwearStyle: foot.id,
    });
    assert.ok(rig.meshAssembly.footwearMesh.geometry.getAttribute('position').count > 10);
  }
  for (const acc of ACCESSORY_CATALOG) {
    rig.applyCustomAppearance({
      ...baseProfile,
      accessory: acc.id,
    });
  }
  rig.dispose();

  const rainyCivilian = resolveContextualNpcClothingOverride({
    occupation: 'office_worker',
    weather: 'storm',
    settlementId: 'vice_bay_city',
    baseOutfit: {
      upperStyle: 'shirt_collar',
      lowerStyle: 'chinos',
      footwearStyle: 'dress_shoes',
      upperColorHex: 0x334155,
      upperAccentHex: 0x94a3b8,
      innerShirtHex: 0xf8fafc,
      lowerColorHex: 0x0f172a,
      shoeColorHex: 0x111827,
      accessory: 'none',
    },
  });
  assert.equal(rainyCivilian.upperStyle, 'raincoat');

  const store = useGameStore.getState();
  const customProfile = {
    ...createDefaultCustomisationProfile('phoenix'),
    activePresetId: 'coastal_casual',
    upperStyle: 'sweater_knit' as const,
    hairStyle: 'side_part' as const,
  };
  store.applyCharacterCustomisation('phoenix', customProfile);
  assert.equal(useGameStore.getState().activeOutfitId, 'custom_wardrobe');
  assert.equal(useGameStore.getState().characterCustomisation.phoenix.upperStyle, 'sweater_knit');

  store.saveCustomOutfitPreset('Evening Harbor', customProfile);
  assert.ok(
    useGameStore
      .getState()
      .characterCustomisation.savedPresets.some((p) => p.name === 'Evening Harbor')
  );

  store.resetCharacterCustomisation('phoenix');
  assert.equal(useGameStore.getState().activeOutfitId, RESIDENCE_WARDROBE_OUTFITS[0].id);
  assert.equal(useGameStore.getState().characterCustomisation.phoenix.upperStyle, 'bomber_jacket');
});

test('Phase 90: all 11 gestures & 8 body-language states preserve anatomical joint safety + audit check', () => {
  assert.equal(ALL_BODY_LANGUAGE_STATES.length, 8);
  assert.equal(ALL_CHARACTER_GESTURES.filter((g) => g !== 'none').length, 11);

  const rig = createCharacterRig('phoenix');
  let t = 1.0;

  for (const bl of ALL_BODY_LANGUAGE_STATES) {
    assert.ok(BODY_LANGUAGE_SPECS[bl]);
    for (const gesture of ALL_CHARACTER_GESTURES) {
      t += 0.03;
      animateCharacterRig(rig, gesture === 'none' ? 0 : 1.4, true, t, 0.02, true, false, {
        bodyLanguage: bl,
        gesture,
        gesturePhase01: 0.5,
        expression: BODY_LANGUAGE_SPECS[bl].defaultExpression,
        windSpeedMs: 4.5,
        windDirX: 1,
        windDirZ: 0,
        distanceMeters: 2,
      });
      const health = computeJointAnatomicalHealth(rig.skeletonInst);
      assert.equal(
        health.valid,
        true,
        `Anatomical safety failed for bodyLanguage=${bl} gesture=${gesture}: ${JSON.stringify(
          health.violations
        )}`
      );
    }
  }
  rig.dispose();

  const ctx = resolveNpcContextualBehavior({
    emotion: 'happy',
    isTalking: true,
    isGreeting: true,
    distanceMeters: 4,
    elapsed: 2.5,
    seedOffset: 0.25,
  });
  assert.equal(ctx.gesture, 'wave');
  assert.equal(ctx.expression, 'happy');

  const audit = buildCharacterRealismAuditPhase90();
  assert.equal(audit.phase86FacialRealism.morphTargetCount, 9);
  assert.equal(audit.phase86FacialRealism.coreExpressionCount, 12);
  assert.equal(audit.phase87BodyAnatomy.handPosePresetCount, 8);
  assert.equal(audit.phase88HairAndPhysics.hairStyleCount, 12);
  assert.equal(audit.phase89ClothingCustomisation.upperGarments, 11);
  assert.equal(audit.phase90MovementBodyLanguage.gestureCount, 11);
  assert.ok(audit.simulationLimitations.length >= 3);
});
