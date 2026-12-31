import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeFootGroundAdaptation,
  createHumanoidSkeleton,
  HUMANOID_BONE_NAMES,
  solveTwoBoneIKAngles,
} from './humanoidSkeleton';
import { FACIAL_MORPH_NAMES } from './humanoidGeometry';
import {
  getHumanoidAnimationClip,
  NPC_WALK_STYLES,
} from './humanoidAnimations';
import {
  animateCharacterRig,
  CELESTE_WARDROBE_PRESETS,
  CelesteWardrobeId,
  createCharacterRig,
} from './characterModels';
import {
  NPCOccupationCategory,
  UNIQUE_100_NPC_REGISTRY,
  UNIQUE_NPC_CATEGORY_QUOTAS,
} from '../npcs/UniqueNPCRegistry';
import { NPCSystemManager } from '../npcs/NPCSystem';
import { ISLAND_SETTLEMENTS } from '../world/islandGeography';
import { RESIDENCE_WARDROBE_OUTFITS } from '../economy/PropertySystem';

function assertNormalizedSkinWeights(mesh: THREE.SkinnedMesh, boneCount: number) {
  const skinIndex = mesh.geometry.getAttribute('skinIndex') as THREE.BufferAttribute;
  const skinWeight = mesh.geometry.getAttribute('skinWeight') as THREE.BufferAttribute;
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;

  assert.ok(skinIndex, `${mesh.name} missing skinIndex`);
  assert.ok(skinWeight, `${mesh.name} missing skinWeight`);
  assert.ok(pos.count > 0, `${mesh.name} has zero vertices`);

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    assert.ok(Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz), `${mesh.name} NaN vertex`);

    let sum = 0;
    for (let j = 0; j < 4; j++) {
      const idx = skinIndex.array[i * 4 + j];
      const w = skinWeight.array[i * 4 + j];
      assert.ok(idx >= 0 && idx < boneCount, `${mesh.name} skinIndex ${idx} out of range`);
      assert.ok(w >= 0 && w <= 1.0001 && Number.isFinite(w), `${mesh.name} invalid skinWeight ${w}`);
      sum += w;
    }
    assert.ok(Math.abs(sum - 1.0) < 0.01, `${mesh.name} vertex ${i} skinWeight sum=${sum}`);
  }
}

test('Humanoid skeleton has full hierarchical bones from Hips through 5 fingers and toes', () => {
  const skel = createHumanoidSkeleton();
  assert.equal(skel.boneList.length, HUMANOID_BONE_NAMES.length);
  assert.ok(skel.bones.Hips);
  assert.ok(skel.bones.LeftThumb2);
  assert.ok(skel.bones.LeftPinky2);
  assert.ok(skel.bones.RightIndex2);
  assert.ok(skel.bones.LeftToeBase);
  assert.ok(skel.bones.RightToeBase);
  assert.equal(skel.bones.LeftThumb2.parent, skel.bones.LeftThumb1);
  assert.equal(skel.bones.LeftEye.parent, skel.bones.Head);

  const ik = solveTwoBoneIKAngles(0.42, 0.41, new THREE.Vector3(0, -0.75, 0.08), 1);
  assert.ok(Number.isFinite(ik.hipAngleX) && Number.isFinite(ik.kneeAngleX));
  assert.ok(ik.kneeAngleX > 0, 'Knee should flex forward cleanly');

  const slopeAdapt = computeFootGroundAdaptation(
    10,
    20,
    0,
    0,
    (x, z) => (x > 10 ? 0.12 : 0) + z * 0.01,
    0.5,
    true,
    true
  );
  assert.ok(Number.isFinite(slopeAdapt.pelvisDropY));
  assert.ok(slopeAdapt.leftFootLiftY >= 0);
});

test('Phoenix Carter and Celeste Morgan use SkinnedMesh anatomy, 7 facial morph targets, and wardrobe switching', () => {
  const phoenix = createCharacterRig('phoenix');
  const celeste = createCharacterRig('celeste');

  assert.ok(phoenix.torso instanceof THREE.SkinnedMesh);
  assert.ok(celeste.torso instanceof THREE.SkinnedMesh);
  assert.ok(phoenix.meshAssembly.bodyMesh instanceof THREE.SkinnedMesh);
  assert.ok(phoenix.meshAssembly.headMesh instanceof THREE.SkinnedMesh);
  assert.ok(phoenix.meshAssembly.eyesMesh instanceof THREE.SkinnedMesh);
  assert.ok(phoenix.meshAssembly.headMesh.geometry.getAttribute('color'), 'headMesh must include vertex color attribute');
  assert.equal(
    phoenix.meshAssembly.headMesh.geometry.getAttribute('color').count,
    phoenix.meshAssembly.headMesh.geometry.getAttribute('position').count
  );

  assertNormalizedSkinWeights(phoenix.meshAssembly.bodyMesh, HUMANOID_BONE_NAMES.length);
  assertNormalizedSkinWeights(phoenix.meshAssembly.headMesh, HUMANOID_BONE_NAMES.length);
  assertNormalizedSkinWeights(phoenix.torso, HUMANOID_BONE_NAMES.length);
  assertNormalizedSkinWeights(celeste.meshAssembly.bodyMesh, HUMANOID_BONE_NAMES.length);
  assertNormalizedSkinWeights(celeste.meshAssembly.headMesh, HUMANOID_BONE_NAMES.length);

  assert.equal(phoenix.meshAssembly.headMesh.geometry.morphTargetsRelative, true);
  assert.equal(celeste.meshAssembly.headMesh.geometry.morphTargetsRelative, true);
  assert.equal(phoenix.meshAssembly.headMesh.geometry.morphAttributes.position?.length, FACIAL_MORPH_NAMES.length);
  assert.equal(celeste.meshAssembly.headMesh.geometry.morphAttributes.position?.length, FACIAL_MORPH_NAMES.length);

  // Exercise wardrobe switching across all outfits without error
  for (const outfit of RESIDENCE_WARDROBE_OUTFITS) {
    phoenix.applyWardrobeOutfit(outfit.id, outfit.jacketColorHex, outfit.trouserColorHex, outfit.accentColorHex);
    assertNormalizedSkinWeights(phoenix.torso, HUMANOID_BONE_NAMES.length);
  }
  for (const preset of Object.keys(CELESTE_WARDROBE_PRESETS) as CelesteWardrobeId[]) {
    celeste.applyCelesteWardrobe(preset);
    assertNormalizedSkinWeights(celeste.torso, HUMANOID_BONE_NAMES.length);
  }

  // Exercise Animation State Machine across key locomotion, vehicle, talk & architect states
  animateCharacterRig(phoenix, 0, true, 1.0, 0.016, true, false);
  assert.equal(phoenix.animController.currentState, 'idle');
  for (let f = 0; f < 200; f++) {
    animateCharacterRig(phoenix, 0, true, 1.0 + f * 0.016, 0.016, true, false);
  }
  assert.ok(
    Math.abs(phoenix.skeletonInst.bones.Head.rotation.y) < 0.55,
    `Head yaw accumulated unexpectedly: ${phoenix.skeletonInst.bones.Head.rotation.y}`
  );
  assert.ok(
    Math.abs(phoenix.skeletonInst.bones.Head.rotation.x) < 0.45,
    `Head pitch accumulated unexpectedly: ${phoenix.skeletonInst.bones.Head.rotation.x}`
  );

  animateCharacterRig(phoenix, 2.2, true, 1.2, 0.016, true, false);
  assert.equal(phoenix.animController.currentState, 'walk');

  animateCharacterRig(phoenix, 9.0, true, 1.4, 0.016, true, false);
  assert.equal(phoenix.animController.currentState, 'sprint');

  animateCharacterRig(phoenix, 2.0, true, 1.5, 0.016, true, false, { isCrouching: true });
  assert.equal(phoenix.animController.currentState, 'crouch_walk');

  animateCharacterRig(phoenix, 0, false, 1.6, 0.016, true, false);
  assert.equal(phoenix.animController.currentState, 'jump');

  animateCharacterRig(phoenix, 0, true, 1.8, 0.016, false, true, { isDriving: true, steeringAngle: 0.35 });
  assert.equal(phoenix.animController.currentState, 'driving');

  animateCharacterRig(celeste, 0, true, 2.0, 0.016, false, false, { isArchitectWorking: true });
  assert.equal(celeste.animController.currentState, 'architect_work');

  assert.ok(getHumanoidAnimationClip('strafe_left').tracks.length > 0);
  assert.ok(getHumanoidAnimationClip('vehicle_entry').tracks.length > 0);
  assert.ok(getHumanoidAnimationClip('vehicle_exit').tracks.length > 0);

  phoenix.dispose();
  celeste.dispose();
});

test('Exact 100 Unique Realistic Human NPCs cover exact category quotas, 17 settlements, and LOD pooling', () => {
  assert.equal(UNIQUE_100_NPC_REGISTRY.length, 100);

  const expectedCounts = UNIQUE_NPC_CATEGORY_QUOTAS;
  const actualCounts: Record<string, number> = {};
  const uniqueIds = new Set<string>();
  const uniqueNames = new Set<string>();
  const representedSettlements = new Set<string>();
  const representedWalkStyles = new Set<string>();

  for (const npc of UNIQUE_100_NPC_REGISTRY) {
    actualCounts[npc.category] = (actualCounts[npc.category] ?? 0) + 1;
    uniqueIds.add(npc.id);
    uniqueNames.add(npc.name);
    representedSettlements.add(npc.settlementId);
    representedWalkStyles.add(npc.walkStyle);
    assert.notEqual(npc.name, 'Phoenix Carter');
    assert.notEqual(npc.name, 'Celeste Morgan');
    assert.ok(npc.profile.schedule.length >= 4, `${npc.name} missing full daily schedule`);
  }

  assert.equal(uniqueIds.size, 100);
  assert.equal(uniqueNames.size, 100);

  for (const [cat, expected] of Object.entries(expectedCounts) as Array<[NPCOccupationCategory, number]>) {
    assert.equal(actualCounts[cat], expected, `Category ${cat} count mismatch`);
  }

  assert.equal(representedSettlements.size, ISLAND_SETTLEMENTS.length);
  for (const ws of NPC_WALK_STYLES) {
    assert.ok(representedWalkStyles.has(ws), `Missing walk style ${ws}`);
  }

  // Test NPCSystemManager LOD pool cap & lazy SkinnedMesh attachment
  const scene = new THREE.Scene();
  const mgr = new NPCSystemManager(scene, 6);
  assert.equal(mgr.uniqueNpcs.length, 100);
  assert.ok(mgr.allSimulated.length >= 112);

  mgr.update(0.016, 12.0, 'clear', 0, 14, false, 1.0);
  const visibleRigs = mgr.allSimulated.filter((n) => n.meshGroup.visible && n.rig !== null);
  assert.ok(visibleRigs.length <= 6 && visibleRigs.length > 0, `Expected <=6 pooled visible NPC rigs, got ${visibleRigs.length}`);
  assertNormalizedSkinWeights(visibleRigs[0].rig!.meshAssembly.bodyMesh, HUMANOID_BONE_NAMES.length);

  mgr.dispose(scene);
  assert.equal(mgr.allSimulated.length, 0);
});
