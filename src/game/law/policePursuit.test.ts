import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  PoliceManager,
  computeEvadeDurationSec,
  computePursuitSpeedMs,
  computeSightRangeM,
  computeSteeringAngle,
  computeTargetCruiserCount,
  computeWantedFine,
  normalizeAngleDelta,
} from '../npcs/PoliceManager';

test('wanted scaling helpers return expected cruisers, fines, speeds, and evade durations', () => {
  assert.equal(computeTargetCruiserCount(0), 1);
  assert.equal(computeTargetCruiserCount(1), 1);
  assert.equal(computeTargetCruiserCount(2), 2);
  assert.equal(computeTargetCruiserCount(3), 3);
  assert.equal(computeTargetCruiserCount(5), 5);
  assert.equal(computeTargetCruiserCount(99), 5);

  assert.equal(computeWantedFine(0), 0);
  assert.equal(computeWantedFine(1), 150);
  assert.equal(computeWantedFine(3), 700);
  assert.equal(computeWantedFine(5), 2000);

  assert.ok(computeEvadeDurationSec(1) < computeEvadeDurationSec(3));
  assert.ok(computeEvadeDurationSec(3) < computeEvadeDurationSec(5));

  assert.ok(computePursuitSpeedMs(1) > computePursuitSpeedMs(0));
  assert.ok(computePursuitSpeedMs(5) > computePursuitSpeedMs(2));

  assert.ok(computeSightRangeM(5) > computeSightRangeM(1));

  assert.ok(Math.abs(normalizeAngleDelta(Math.PI * 2.25) - Math.PI * 0.25) < 1e-6);
  assert.ok(Math.abs(normalizeAngleDelta(-Math.PI * 2.25) + Math.PI * 0.25) < 1e-6);
  assert.ok(Math.abs(computeSteeringAngle(0, 0, 10, 0) - Math.PI / 2) < 1e-6);
});

test('PoliceManager escalates crimes 0 -> 5 stars and scales active cruiser fleet', () => {
  const scene = new THREE.Scene();
  const police = new PoliceManager(scene);

  assert.equal(police.wantedLevel, 0);
  assert.equal(police.getColliders().length, 1);

  assert.equal(police.reportCrime('speeding', 0, 0, true), 1);
  assert.equal(police.wantedStatus, 'pursuing');
  assert.equal(police.getColliders().length, 1);
  assert.equal(police.isSirenActive(), true);

  assert.equal(police.reportCrime('traffic_collision', 10, 10, true), 2);
  assert.equal(police.getColliders().length, 2);

  assert.equal(police.reportCrime('hit_and_run', 20, 20, true), 4);
  assert.equal(police.getColliders().length, 4);

  assert.equal(police.reportCrime('ramming_police', 25, 25, true), 5);
  assert.equal(police.getColliders().length, 5);
  assert.equal(police.safetyAlertLevel, 2);

  // Cooldown prevents duplicate spam from bumping while already maxed or cooling down
  assert.equal(police.wantedLevel, 5);
  police.dispose(scene);
  assert.equal(scene.children.length, 0);
});

test('pursuit cruisers close distance toward the player while avoiding exact overlap', () => {
  const scene = new THREE.Scene();
  const police = new PoliceManager(scene);

  police.reportCrime('hit_and_run', 0, 40, true);
  assert.equal(police.wantedLevel, 1);
  police.reportCrime('ramming_police', 0, 40, true);
  assert.equal(police.wantedLevel, 3);

  const initialDist = police.getClosestActiveCruiserDistance(0, 40);
  for (let i = 0; i < 60; i++) {
    police.update(0.1, i * 0.1, 20, 0, 40);
  }
  const afterDist = police.getClosestActiveCruiserDistance(0, 40);
  assert.ok(
    afterDist < initialDist,
    `Expected cruisers to close in (${afterDist.toFixed(1)}m < ${initialDist.toFixed(1)}m)`
  );

  // Ensure cruisers do not stack on top of one another
  const colliders = police.getColliders();
  assert.equal(colliders.length, 3);
  for (let i = 0; i < colliders.length; i++) {
    for (let j = i + 1; j < colliders.length; j++) {
      const pairDist = Math.hypot(colliders[i].x - colliders[j].x, colliders[i].z - colliders[j].z);
      assert.ok(pairDist > 1.0, `Expected cruisers separated, got ${pairDist.toFixed(2)}m`);
    }
  }

  police.dispose(scene);
});

test('breaking sight triggers searching -> evading -> escaped clear state', () => {
  const scene = new THREE.Scene();
  const police = new PoliceManager(scene);

  police.reportCrime('speeding', 0, 0, true);
  assert.equal(police.wantedLevel, 1);
  const evadeDur = computeEvadeDurationSec(1);

  // Move player far outside sight range (~95m)
  const farX = 280;
  const farZ = 280;
  police.update(0.1, 1.0, 60, farX, farZ);
  assert.equal(police.wantedStatus, 'searching');

  // Advance halfway through evade timer -> should transition to 'evading'
  for (let i = 0; i < Math.ceil((evadeDur * 0.55) / 0.1); i++) {
    police.update(0.1, 1.0 + i * 0.1, 60, farX, farZ);
  }
  assert.equal(police.wantedStatus, 'evading');

  // Advance past evade duration -> escaped event fires and wanted level clears
  for (let i = 0; i < Math.ceil((evadeDur * 0.7) / 0.1); i++) {
    police.update(0.1, 10 + i * 0.1, 60, farX, farZ);
  }
  assert.equal(police.wantedLevel, 0);
  assert.equal(police.wantedStatus, 'clear');
  assert.equal(police.consumePendingEscapeEvent(), true);
  assert.equal(police.consumePendingEscapeEvent(), false);
  assert.equal(police.getColliders().length, 1);

  police.dispose(scene);
});

test('stopped player next to pursuing cruiser gets busted with fine and resets cleanly', () => {
  const scene = new THREE.Scene();
  const police = new PoliceManager(scene);

  police.reportCrime('speeding', 0, 0, true);
  const patrolPos = police.getCollider();

  // Keep player parked right next to cruiser at 0 km/h
  for (let i = 0; i < 32; i++) {
    police.update(0.1, i * 0.1, 0, patrolPos.x + 1.5, patrolPos.z);
  }
  assert.equal(police.wantedStatus, 'busted');
  const bustEvt = police.consumePendingBustEvent();
  assert.ok(bustEvt !== null);
  assert.equal(bustEvt!.fine, computeWantedFine(1));
  assert.equal(bustEvt!.stars, 1);

  // Advance past post-busted banner timer -> resets cleanly to calm patrol
  for (let i = 0; i < 40; i++) {
    police.update(0.1, 5 + i * 0.1, 0, patrolPos.x + 1.5, patrolPos.z);
  }
  assert.equal(police.wantedLevel, 0);
  assert.equal(police.wantedStatus, 'clear');

  police.dispose(scene);
});

test('backward-compatible legacy PoliceManager API remains intact', () => {
  const scene = new THREE.Scene();
  const police = new PoliceManager(scene);

  police.triggerDispatchResponse('fire_engine');
  assert.equal(police.getPatrolTelemetry().activeDispatchedService, 'fire_engine');

  const collider = police.getCollider();
  assert.equal(collider.id, 'police_patrol_cruiser');
  assert.ok(collider.radius > 1.4);

  const alertLevel = police.update(0.1, 1.0, 138, 4, 12);
  assert.ok(alertLevel > 0);
  assert.equal(police.wantedLevel, 1);

  police.clearPatrolAlert();
  assert.equal(police.safetyAlertLevel, 0);
  assert.equal(police.wantedLevel, 0);
  police.dispose(scene);
});
