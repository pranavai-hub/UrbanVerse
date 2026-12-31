import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  STAGE3_BASE_TOE_TO_HEAD_M,
  STAGE3_CROSSFADE_SEC,
  STAGE3_LOCOMOTION_SPEEDS,
  STAGE3_TARGET_HEIGHT_FEMALE_M,
  STAGE3_TARGET_HEIGHT_MALE_M,
  buildStage3LivingCrowd,
  clampHairLuminance,
  computeStage3HeightScale,
  fixHairCardMaterial,
  generateStage3CrowdPlacements,
  isSkinOrFaceMaterialName,
  recolorClothingOnly,
} from './rocketboxLoader';
import { createHumanoidSkeleton } from './humanoidSkeleton';
import { animateCharacterRig, createHumanRigFromSpec } from './characterModels';

test('Stage 3 heights normalize toe-to-Head bone to ~1.50 m (women) and ~1.60 m (men)', () => {
  const fScale = computeStage3HeightScale(true, 0);
  const mScale = computeStage3HeightScale(false, 0);
  const fSkel = createHumanoidSkeleton({
    heightScale: fScale,
    shoulderWidth: 1,
    hipWidth: 1,
    torsoDepth: 1,
    waistRatio: 1,
    muscleTone: 0.45,
    isFemale: true,
  });
  const mSkel = createHumanoidSkeleton({
    heightScale: mScale,
    shoulderWidth: 1,
    hipWidth: 1,
    torsoDepth: 1,
    waistRatio: 1,
    muscleTone: 0.55,
    isFemale: false,
  });

  fSkel.rootBone.updateMatrixWorld(true);
  mSkel.rootBone.updateMatrixWorld(true);
  const fHeadY = new THREE.Vector3().setFromMatrixPosition(fSkel.bones.Head.matrixWorld).y;
  const mHeadY = new THREE.Vector3().setFromMatrixPosition(mSkel.bones.Head.matrixWorld).y;

  assert.ok(Math.abs(STAGE3_BASE_TOE_TO_HEAD_M - 1.575) < 0.01);
  assert.ok(
    Math.abs(fHeadY - STAGE3_TARGET_HEIGHT_FEMALE_M) < 0.03,
    `Female Head bone y=${fHeadY.toFixed(3)} expected ~1.50 m`
  );
  assert.ok(
    Math.abs(mHeadY - STAGE3_TARGET_HEIGHT_MALE_M) < 0.03,
    `Male Head bone y=${mHeadY.toFixed(3)} expected ~1.60 m`
  );
});

test('Stage 3 recolorClothingOnly never tints skin, faces, eyes, lips, or hair', () => {
  assert.equal(isSkinOrFaceMaterialName('Mat_Face_Skin'), true);
  assert.equal(isSkinOrFaceMaterialName('Eye_Iris_Left'), true);
  assert.equal(isSkinOrFaceMaterialName('Hair_Card_Top'), true);
  assert.equal(isSkinOrFaceMaterialName('Lip_Tint'), true);
  assert.equal(isSkinOrFaceMaterialName('Shirt_Cotton_Blue'), false);

  const root = new THREE.Group();
  const faceMat = new THREE.MeshStandardMaterial({ name: 'Head_Skin_Mat', color: 0xdba378 });
  const hairMat = new THREE.MeshStandardMaterial({ name: 'Hair_Card_Mat', color: 0x000000 });
  const shirtMat = new THREE.MeshStandardMaterial({ name: 'Shirt_Top_Mat', color: 0xffffff });
  const pantsMat = new THREE.MeshStandardMaterial({ name: 'Pants_Trouser_Mat', color: 0xffffff });

  const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  root.add(
    new THREE.Mesh(geo, faceMat),
    new THREE.Mesh(geo, hairMat),
    new THREE.Mesh(geo, shirtMat),
    new THREE.Mesh(geo, pantsMat)
  );

  const result = recolorClothingOnly(root, 0x0f766e, 0x1e293b);
  assert.equal(result.recoloredCount, 2);
  assert.equal(result.skippedProtectedCount, 2);
  assert.equal(faceMat.color.getHex(), 0xdba378, 'skin/face must remain unchanged');
  assert.equal(hairMat.color.getHex(), 0x000000, 'hair must not be recoloured as clothing');
  assert.equal(shirtMat.color.getHex(), 0x0f766e);
  assert.equal(pantsMat.color.getHex(), 0x1e293b);

  fixHairCardMaterial(hairMat);
  assert.ok(hairMat.color.getHex() > 0x000000, 'hair luminance floor must prevent pure black');
  assert.ok(clampHairLuminance(0x000000) > 0x000000);

  geo.dispose();
  faceMat.dispose();
  hairMat.dispose();
  shirtMat.dispose();
  pantsMat.dispose();
});

test('Stage 3 animations cross-fade in 0.25 s across stand, stroll, walk, run, and wave with matching speeds', () => {
  assert.equal(STAGE3_CROSSFADE_SEC, 0.25);
  assert.equal(STAGE3_LOCOMOTION_SPEEDS.stroll, 0.8);
  assert.equal(STAGE3_LOCOMOTION_SPEEDS.walk, 1.3);
  assert.equal(STAGE3_LOCOMOTION_SPEEDS.run, 3.0);

  const placements = generateStage3CrowdPlacements();
  assert.ok(placements.some((p) => p.role === 'walker' && p.speedMps === 1.3));
  assert.ok(placements.some((p) => p.role === 'stroller' && p.speedMps === 0.8));
  assert.ok(placements.some((p) => p.role === 'jogger' && p.speedMps === 3.0));
  assert.ok(placements.some((p) => p.role === 'bench_sitter' && p.speedMps === 0));
  assert.ok(placements.some((p) => p.role === 'shopkeeper' && p.speedMps === 0));

  const scene = new THREE.Scene();
  const crowd = buildStage3LivingCrowd(scene);
  try {
    const stats = crowd.getStats();
    assert.equal(stats.totalPeople, 12);
    assert.equal(stats.crossFadeSec, 0.25);
    assert.ok(Math.abs(stats.femaleAvgHeightM - 1.5) < 0.01);
    assert.ok(Math.abs(stats.maleAvgHeightM - 1.6) < 0.01);

    // Step animation and verify state selection on representative roles
    crowd.update(0.05, 1.0, 0, 14);
    const walker = crowd.actors.find((a) => a.spec.role === 'walker')!;
    const stroller = crowd.actors.find((a) => a.spec.role === 'stroller')!;
    const jogger = crowd.actors.find((a) => a.spec.role === 'jogger')!;
    const sitter = crowd.actors.find((a) => a.spec.role === 'bench_sitter')!;
    const keeper = crowd.actors.find((a) => a.spec.role === 'shopkeeper')!;

    assert.equal(walker.rig.animController.currentState, 'walk');
    assert.equal(stroller.rig.animController.currentState, 'walk_slow');
    assert.equal(jogger.rig.animController.currentState, 'run');
    assert.equal(sitter.rig.animController.currentState, 'sit');
    assert.equal(keeper.rig.animController.currentState, 'greet');

    // Direct check of wave->idle switch
    const rig = createHumanRigFromSpec(keeper.rig.appearance, 0x38bdf8, false);
    try {
      animateCharacterRig(rig, 0, true, 1.0, 0.05, false, false, { forceGait: 'wave' });
      assert.equal(rig.animController.currentState, 'greet');
      animateCharacterRig(rig, 0, true, 1.1, 0.05, false, false);
      assert.equal(rig.animController.currentState, 'idle');
    } finally {
      rig.dispose();
    }
  } finally {
    crowd.dispose();
  }
});
