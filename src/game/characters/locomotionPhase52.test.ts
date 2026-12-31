import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CharacterLocomotionController,
  LOCOMOTION_GAIT_SPEEDS,
  computeLocomotionTerrainFactor,
  resolveNormalizedMoveInput,
  resolveNpcLocomotionSpeed,
  runLocomotionSanityCheck,
} from './locomotionController';
import { createCharacterRig, animateCharacterRig } from './characterModels';

test('Phase 52: Diagonal and joystick directional inputs normalize cleanly without sqrt(2) boost', () => {
  const straight = resolveNormalizedMoveInput(1, 0);
  const diagonal = resolveNormalizedMoveInput(1, 1);
  const diagNeg = resolveNormalizedMoveInput(-1, 1);
  const cornerStick = resolveNormalizedMoveInput(0.95, -0.95);
  const gentleStick = resolveNormalizedMoveInput(0.25, 0.1);
  const dead = resolveNormalizedMoveInput(0.02, -0.03);

  assert.equal(straight.magnitude, 1);
  assert.ok(Math.abs(diagonal.magnitude - 1.0) < 1e-6);
  assert.ok(Math.abs(Math.hypot(diagonal.moveForward, diagonal.moveRight) - 1.0) < 1e-6);
  assert.ok(Math.abs(Math.hypot(diagNeg.moveForward, diagNeg.moveRight) - 1.0) < 1e-6);
  assert.ok(Math.abs(Math.hypot(cornerStick.moveForward, cornerStick.moveRight) - 1.0) < 1e-6);
  assert.ok(gentleStick.hasInput && gentleStick.magnitude < 0.35);
  assert.equal(dead.hasInput, false);
  assert.equal(dead.magnitude, 0);
});

test('Phase 52: Distinct walk, run, sprint, crouch, strafe, and backpedal states align with CharacterAnimationController', () => {
  const ctrl = new CharacterLocomotionController();
  const rig = createCharacterRig('phoenix');

  try {
    const stepFor = (
      frames: number,
      input: {
        forward: number;
        right: number;
        sprintHeld: boolean;
        walkToggleActive?: boolean;
        crouchActive?: boolean;
        targetFacingAngleRad?: number | null;
      }
    ) => {
      let last = ctrl.step({
        input,
        cameraYaw: 0,
        currentHeading: Math.PI,
        grounded: true,
        isSwimming: false,
        slopeAngleDeg: 0,
        surfaceType: 'asphalt',
        surfaceGrip: 1.0,
        sprintItemMultiplier: 1.0,
        dt: 1 / 60,
      });
      for (let i = 1; i < frames; i++) {
        last = ctrl.step({
          input,
          cameraYaw: 0,
          currentHeading: last.nextHeading,
          grounded: true,
          isSwimming: false,
          slopeAngleDeg: 0,
          surfaceType: 'asphalt',
          surfaceGrip: 1.0,
          sprintItemMultiplier: 1.0,
          dt: 1 / 60,
        });
      }
      return last;
    };

    // Walk mode
    const walkRes = stepFor(30, { forward: 1, right: 0, sprintHeld: false, walkToggleActive: true });
    assert.equal(walkRes.gait, 'walk');
    assert.ok(walkRes.smoothedSpeedMs < LOCOMOTION_GAIT_SPEEDS.run - 1.5);
    animateCharacterRig(rig, walkRes.smoothedSpeedMs, true, 1.0, 0.016, true, false, {
      localForwardSpeed: walkRes.localForwardSpeed,
      localRightSpeed: walkRes.localRightSpeed,
    });
    assert.ok(
      rig.animController.currentState === 'walk' || rig.animController.currentState === 'walk_fast',
      `Expected walk clip state, got ${rig.animController.currentState}`
    );

    // Run mode (default full keyboard/stick without Shift)
    const runRes = stepFor(35, { forward: 1, right: 0, sprintHeld: false, walkToggleActive: false });
    assert.equal(runRes.gait, 'run');
    assert.ok(runRes.smoothedSpeedMs > 5.5 && runRes.smoothedSpeedMs < 7.5);
    animateCharacterRig(rig, runRes.smoothedSpeedMs, true, 1.5, 0.016, true, false, {
      localForwardSpeed: runRes.localForwardSpeed,
      localRightSpeed: runRes.localRightSpeed,
    });
    assert.equal(rig.animController.currentState, 'run');

    // Sprint mode (Shift / Touch Sprint)
    const sprintRes = stepFor(40, { forward: 1, right: 0, sprintHeld: true });
    assert.equal(sprintRes.gait, 'sprint');
    assert.equal(sprintRes.isSprinting, true);
    assert.ok(sprintRes.smoothedSpeedMs >= 8.2);
    animateCharacterRig(rig, sprintRes.smoothedSpeedMs, true, 2.0, 0.016, true, false, {
      localForwardSpeed: sprintRes.localForwardSpeed,
      localRightSpeed: sprintRes.localRightSpeed,
    });
    assert.equal(rig.animController.currentState, 'sprint');

    // Crouch mode
    ctrl.reset();
    const crouchRes = stepFor(25, { forward: 1, right: 0, sprintHeld: true, crouchActive: true });
    assert.equal(crouchRes.gait, 'crouch');
    assert.equal(crouchRes.isSprinting, false);
    assert.ok(crouchRes.smoothedSpeedMs < 3.2);

    // Locked-facing strafe & backpedal
    ctrl.reset();
    const strafeRes = stepFor(20, {
      forward: 0,
      right: 1,
      sprintHeld: false,
      walkToggleActive: true,
      targetFacingAngleRad: Math.PI,
    });
    assert.equal(strafeRes.isStrafing, true);

    ctrl.reset();
    const backRes = stepFor(20, {
      forward: -1,
      right: 0,
      sprintHeld: false,
      walkToggleActive: true,
      targetFacingAngleRad: Math.PI,
    });
    assert.equal(backRes.isMovingBackward, true);

    // Smooth deceleration back to idle
    const stopRes = stepFor(45, { forward: 0, right: 0, sprintHeld: false });
    assert.equal(stopRes.gait, 'idle');
    assert.equal(stopRes.smoothedSpeedMs, 0);
  } finally {
    rig.dispose();
  }
});

test('Phase 52: Terrain/slope modifiers, displacement-locked footsteps, NPC cadence, and diagnostics pass', () => {
  const dryFlat = computeLocomotionTerrainFactor(0, 'asphalt', 1.0, false);
  const steepMud = computeLocomotionTerrainFactor(28, 'mud', 0.6, false);
  const beachSand = computeLocomotionTerrainFactor(5, 'sand', 0.72, false);
  assert.ok(beachSand < dryFlat);
  assert.ok(steepMud < beachSand);

  const npcBrisk = resolveNpcLocomotionSpeed({
    walkStyle: 'brisk',
    isRaining: false,
    isInsideBuilding: false,
    distToTargetM: 12,
  });
  const npcElder = resolveNpcLocomotionSpeed({
    walkStyle: 'elderly_cautious',
    isRaining: false,
    isInsideBuilding: false,
    distToTargetM: 12,
  });
  const npcUrgent = resolveNpcLocomotionSpeed({
    walkStyle: 'athletic',
    isRaining: false,
    isInsideBuilding: false,
    distToTargetM: 30,
    isHurrying: true,
  });
  assert.ok(npcBrisk.speedMs > npcElder.speedMs);
  assert.equal(npcUrgent.gait, 'run');

  const diag = runLocomotionSanityCheck('clear', 'summer');
  assert.ok(diag.walkSpeedMs < diag.runSpeedMs);
  assert.ok(diag.runSpeedMs < diag.sprintSpeedMs);
  assert.equal(diag.diagonalNormalized, true);
  assert.equal(diag.slopeResponsive, true);
  assert.equal(diag.surfaceGripResponsive, true);
});
