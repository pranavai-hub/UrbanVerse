import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CHARACTER_ANIM_STATES,
  computeJointAnatomicalHealth,
  getHumanoidAnimationClip,
  resolveCharacterAnimLodInterval,
} from './humanoidAnimations';
import {
  animateCharacterRig,
  createCharacterRig,
  createHumanRigFromSpec,
} from './characterModels';
import { NPCIdentityRegistry, buildAppearanceFromIdentity } from '../npcs/npcCharacterDesignLibrary';

test('Phase 51: All 32 full-body humanoid clips compile cleanly and stay within anatomical joint limits', () => {
  assert.ok(ALL_CHARACTER_ANIM_STATES.length >= 30);

  for (const state of ALL_CHARACTER_ANIM_STATES) {
    const clip = getHumanoidAnimationClip(state);
    assert.ok(clip.duration > 0, `Clip ${state} must have positive duration`);
    assert.ok(clip.tracks.length > 0, `Clip ${state} must contain tracks`);
    for (const track of clip.tracks) {
      for (let i = 0; i < track.values.length; i++) {
        assert.ok(Number.isFinite(track.values[i]), `Non-finite keyframe in ${state}:${track.name}`);
      }
    }
  }

  const phoenix = createCharacterRig('phoenix');
  const celeste = createCharacterRig('celeste');
  const npcIdentity = new NPCIdentityRegistry().getIdentity(42);
  const npcRig = createHumanRigFromSpec(buildAppearanceFromIdentity(npcIdentity), 0x38bdf8, false);

  try {
    for (const rig of [phoenix, celeste, npcRig]) {
      const checks: Array<[number, boolean, Record<string, unknown>]> = [
        [0, true, { isLookingAround: true }],
        [0, true, { isListening: true }],
        [0, true, { isTalking: true }],
        [0, true, { isCarrying: true }],
        [2.2, true, { isCarrying: true }],
        [0, true, { standingUpTimer: 0.35 }],
        [0, true, { reachingTimer: 0.45 }],
        [0, true, { isClimbing: true, climbVerticalSpeed: 1.4 }],
        [9.0, true, {}],
        [0, true, { isCrouching: true }],
        [0, false, {}],
      ];

      let t = 0.5;
      for (const [speed, grounded, ext] of checks) {
        for (let step = 0; step < 5; step++) {
          t += 0.032;
          animateCharacterRig(rig, speed, grounded, t, 0.032, false, false, ext);
        }
        const health = computeJointAnatomicalHealth(rig.skeletonInst);
        assert.equal(
          health.valid,
          true,
          `Anatomical joint violation on ${rig.appearance.id} during ${rig.animController.currentState}: ${health.violations.join(',')}`
        );
      }

      // Let landTimer (0.26s) finish cleanly after the airborne check at line 48
      for (let settle = 0; settle < 10; settle++) {
        t += 0.035;
        animateCharacterRig(rig, 0, true, t, 0.035, false, false, { isLookingAround: true });
      }
      assert.equal(rig.animController.currentState, 'look_around');

      animateCharacterRig(rig, 0, true, 1.1, 0.03, false, false, { isListening: true });
      assert.equal(rig.animController.currentState, 'listen');

      animateCharacterRig(rig, 0, true, 1.2, 0.03, false, false, { isCarrying: true });
      assert.equal(rig.animController.currentState, 'carry_idle');

      animateCharacterRig(rig, 2.1, true, 1.3, 0.03, false, false, { isCarrying: true });
      assert.equal(rig.animController.currentState, 'carry_walk');

      animateCharacterRig(rig, 0, true, 1.4, 0.03, false, false, { standingUpTimer: 0.3 });
      assert.equal(rig.animController.currentState, 'stand_up');

      animateCharacterRig(rig, 0, true, 1.5, 0.03, false, false, { reachingTimer: 0.3 });
      assert.equal(rig.animController.currentState, 'reach_interact');

      animateCharacterRig(rig, 0, true, 1.6, 0.03, false, false, {
        isClimbing: true,
        climbVerticalSpeed: 1.3,
      });
      assert.equal(rig.animController.currentState, 'climb_ladder');
    }
  } finally {
    phoenix.dispose();
    celeste.dispose();
    npcRig.dispose();
  }
});

test('Phase 51: Facial morph expressions damp smoothly without instantaneous snapping and LOD intervals scale by distance', () => {
  const phoenix = createCharacterRig('phoenix');
  try {
    // Initialize near neutral
    animateCharacterRig(phoenix, 0, true, 1.0, 0.016, true, false, { expression: 'neutral' });
    const startSmile = phoenix.animController.getSmoothedFacialWeights().smile;

    // Switch to happy over one small frame -> moves smoothly toward 0.78 without jumping all the way
    animateCharacterRig(phoenix, 0, true, 1.02, 0.02, true, false, { expression: 'happy' });
    const midSmile = phoenix.animController.getSmoothedFacialWeights().smile;
    assert.ok(midSmile > startSmile && midSmile < 0.75, `Expected smooth ramp, got ${midSmile}`);

    // Continue for ~0.6s -> converges near 0.78
    for (let i = 0; i < 30; i++) {
      animateCharacterRig(phoenix, 0, true, 1.04 + i * 0.02, 0.02, true, false, {
        expression: 'happy',
      });
    }
    const endSmile = phoenix.animController.getSmoothedFacialWeights().smile;
    assert.ok(endSmile > 0.7, `Expected smile to converge near 0.78, got ${endSmile}`);

    // Switch to listening -> soft attentive brow & slight smile
    for (let i = 0; i < 20; i++) {
      animateCharacterRig(phoenix, 0, true, 2.0 + i * 0.02, 0.02, true, false, {
        isListening: true,
      });
    }
    const listenWeights = phoenix.animController.getSmoothedFacialWeights();
    assert.ok(listenWeights.browTalk > 0.05 && listenWeights.smile < 0.5);
  } finally {
    phoenix.dispose();
  }

  assert.equal(resolveCharacterAnimLodInterval(10), 1);
  assert.equal(resolveCharacterAnimLodInterval(55), 2);
  assert.equal(resolveCharacterAnimLodInterval(130), 4);
  assert.equal(resolveCharacterAnimLodInterval(220), 0);
});
