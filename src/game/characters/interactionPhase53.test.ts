import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESSIBLE_LADDER_ZONES,
  CARRY_PICKUP_ZONES,
  OUTDOOR_SEAT_ZONES,
  computeConversationFacingSync,
  computeSafeStandUpPosition,
  findNearbyCarryZone,
  findNearbyLadderZone,
  findNearbyOutdoorSeat,
  isInteractionTargetInRange,
  resolveNpcRoutineAnimFlags,
  resolveObjectInteractionAnimKind,
  resolveSmallObstacleStepOver,
  stepLadderClimb,
} from './characterInteractionSystem';
import { VICE_BAY_BUILDINGS } from '../world/cities/worldData';

test('Phase 53: Ladders mount only within valid accessible zones and clamp climb top/bottom without wall clipping', () => {
  const ladder = ACCESSIBLE_LADDER_ZONES[0];
  assert.equal(findNearbyLadderZone(ladder.x, ladder.bottomY, ladder.z)?.id, ladder.id);
  assert.equal(findNearbyLadderZone(0, 0, 0), null); // No arbitrary climbing anywhere in city

  const actor = {
    x: ladder.x,
    y: ladder.bottomY,
    z: ladder.z,
    vy: 0,
    heading: 0,
    grounded: true,
  };
  let climbed = true;
  for (let i = 0; i < 60 && climbed; i++) {
    const res = stepLadderClimb({ ladder, actor, verticalInput: 1, dt: 0.05 });
    climbed = res.stillClimbing;
  }
  assert.equal(climbed, false);
  assert.equal(actor.grounded, true);
  assert.equal(actor.y, ladder.topY);
  assert.equal(actor.x, ladder.dismountX);
});

test('Phase 53: Low obstacle step-over works on curb/crate height <= 0.62m and blocks walls/tall obstacles', () => {
  const steppable = resolveSmallObstacleStepOver({
    x: 5,
    y: 0.1,
    z: 5,
    baseGroundY: 0,
    obstacles: [{ id: 'curb_1', x: 5, z: 5, halfW: 1, halfD: 1, topY: 0.35 }],
    buildings: VICE_BAY_BUILDINGS,
  });
  assert.equal(steppable.groundY, 0.35);
  assert.equal(steppable.steppedObstacleId, 'curb_1');

  const tooTall = resolveSmallObstacleStepOver({
    x: 5,
    y: 0.1,
    z: 5,
    baseGroundY: 0,
    obstacles: [{ id: 'wall_block', x: 5, z: 5, halfW: 1, halfD: 1, topY: 1.4 }],
    buildings: VICE_BAY_BUILDINGS,
  });
  assert.equal(tooTall.groundY, 0);
  assert.equal(tooTall.steppedObstacleId, null);
});

test('Phase 53: Seating alignment, carry pickup/dropoff, range gating, conversation sync, and NPC routines', () => {
  const bench = OUTDOOR_SEAT_ZONES[0];
  assert.equal(findNearbyOutdoorSeat(bench.x + 0.4, bench.surfaceY, bench.z)?.id, bench.id);
  const standPos = computeSafeStandUpPosition(
    bench.x,
    bench.surfaceY,
    bench.z,
    bench.facingYaw,
    VICE_BAY_BUILDINGS
  );
  assert.ok(Number.isFinite(standPos.x) && Number.isFinite(standPos.z));

  const cargo = CARRY_PICKUP_ZONES[0];
  const pick = findNearbyCarryZone(cargo.x, cargo.y, cargo.z, false, null);
  assert.equal(pick?.kind, 'pickup');
  const drop = findNearbyCarryZone(cargo.dropoffX, cargo.y, cargo.dropoffZ, true, cargo.id);
  assert.equal(drop?.kind, 'dropoff');

  assert.equal(resolveObjectInteractionAnimKind('shop_counter'), 'reach_interact');
  assert.equal(resolveObjectInteractionAnimKind('door'), 'interact');
  assert.equal(resolveObjectInteractionAnimKind('seat'), 'sit');

  assert.equal(isInteractionTargetInRange(0, 0, 0, 1.5, 0, 1.0), true);
  assert.equal(isInteractionTargetInRange(0, 0, 0, 8.0, 0, 0), false);
  assert.equal(isInteractionTargetInRange(0, 0, 0, 1.0, 4.2, 0), false);

  const conv = computeConversationFacingSync({ x: 0, z: 0 }, { x: 0, z: 2 });
  assert.equal(conv.inConversationRange, true);
  assert.ok(Math.abs(conv.speakerHeading - 0) < 1e-4);
  assert.ok(Math.abs(Math.abs(conv.listenerHeading) - Math.PI) < 1e-4);

  const diningNpc = resolveNpcRoutineAnimFlags({
    activityLabel: 'Morning coffee & breakfast',
    speedMs: 0,
    isTalkingToPlayer: false,
    isPlayerSpeakingNearby: false,
    isArchitect: false,
    hourOfDay: 7.5,
  });
  assert.equal(diningNpc.isSeated, true);

  const patrolNpc = resolveNpcRoutineAnimFlags({
    activityLabel: 'Community foot patrol on Ocean Drive',
    speedMs: 0,
    isTalkingToPlayer: false,
    isPlayerSpeakingNearby: false,
    isArchitect: false,
    hourOfDay: 18,
  });
  assert.equal(patrolNpc.isLookingAround, true);
});
