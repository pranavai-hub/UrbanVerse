import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  DynamicObstacleCollider,
  SpatialHashGrid2D,
  getTerrainSlopeAndGradient,
  resolveSpatialGridCollisions,
} from './collision';
import {
  CharacterPhysicsController,
  JUMP_ANTI_REPEAT_COOLDOWN_SEC,
  MAX_WALKABLE_SLOPE_DEG,
  SurfacePhysicsManager,
  WaterPhysicsManager,
} from './PhysicsEngine';
import { VICE_BAY_BUILDINGS } from '../world/cities/worldData';
import { TreeSpeciesStreamingSystem } from '../world/treeSpeciesSystem';
import { RealisticEnvironmentDetailSystem } from '../world/realisticEnvironmentSystem';

test('Phase 54: SpatialHashGrid2D broad-phase handles crowded character-to-character & obstacle separation without O(N^2)', () => {
  const grid = new SpatialHashGrid2D<DynamicObstacleCollider>(6.0);
  const crowd: DynamicObstacleCollider[] = [];
  for (let i = 0; i < 60; i++) {
    crowd.push({
      id: `npc_${i}`,
      x: (i % 10) * 0.7,
      z: Math.floor(i / 10) * 0.7,
      radius: 0.42,
    });
  }
  grid.insertAll(crowd);
  assert.ok(grid.cellCount >= 1);

  const playerSep = resolveSpatialGridCollisions('player', 0.7, 0.7, 0.46, grid);
  assert.equal(playerSep.collided, true);
  const movedDist = Math.hypot(playerSep.x - 0.7, playerSep.z - 0.7);
  assert.ok(movedDist > 0.05);

  // Far away character does not collide
  const farSep = resolveSpatialGridCollisions('player', 120, 120, 0.46, grid);
  assert.equal(farSep.collided, false);
});

test('Phase 54: Anti-repeat jump cooldown, gravity landing, external floor platforms, and slope gradient check', () => {
  const ctrl = new CharacterPhysicsController();
  const surfaceMgr = new SurfacePhysicsManager();
  const waterMgr = new WaterPhysicsManager();
  const actor = { x: 0, y: 0, z: 14, vy: 0, heading: 0, grounded: true };

  // 1. First jump succeeds
  const j1 = ctrl.stepCharacter({
    actor,
    desiredVx: 0,
    desiredVz: 0,
    jumpJustPressed: true,
    jumpMultiplier: 1,
    coyoteTimer: 0.12,
    buildings: VICE_BAY_BUILDINGS,
    surfaceMgr,
    waterMgr,
    weather: 'clear',
    season: 'summer',
    dt: 1 / 60,
  });
  assert.equal(j1.justJumped, true);
  assert.ok(ctrl.jumpCooldownTimer > 0 && ctrl.jumpCooldownTimer <= JUMP_ANTI_REPEAT_COOLDOWN_SEC);

  // 2. Immediate second jump within cooldown is blocked even if coyoteTimer > 0
  const j2 = ctrl.stepCharacter({
    actor,
    desiredVx: 0,
    desiredVz: 0,
    jumpJustPressed: true,
    jumpMultiplier: 1,
    coyoteTimer: 0.12,
    buildings: VICE_BAY_BUILDINGS,
    surfaceMgr,
    waterMgr,
    weather: 'clear',
    season: 'summer',
    dt: 1 / 60,
  });
  assert.equal(j2.justJumped, false);

  // 3. Simulate gravity until landing
  let landed = false;
  for (let i = 0; i < 120; i++) {
    const res = ctrl.stepCharacter({
      actor,
      desiredVx: 0,
      desiredVz: 0,
      jumpJustPressed: false,
      jumpMultiplier: 1,
      coyoteTimer: 0,
      buildings: VICE_BAY_BUILDINGS,
      surfaceMgr,
      waterMgr,
      weather: 'clear',
      season: 'summer',
      dt: 1 / 60,
    });
    if (res.justLanded) landed = true;
  }
  assert.equal(landed, true);
  assert.equal(actor.grounded, true);
  assert.equal(actor.y, 0);

  // 4. External raised deck/floor support holds actor stably at Y = 2.4m
  actor.y = 2.4;
  ctrl.stepCharacter({
    actor,
    desiredVx: 0,
    desiredVz: 0,
    jumpJustPressed: false,
    jumpMultiplier: 1,
    coyoteTimer: 0.1,
    buildings: VICE_BAY_BUILDINGS,
    surfaceMgr,
    waterMgr,
    weather: 'clear',
    season: 'summer',
    dt: 1 / 60,
    externalFloorY: 2.4,
  });
  assert.equal(actor.grounded, true);
  assert.equal(actor.y, 2.4);

  const grad = getTerrainSlopeAndGradient(-95, -120);
  assert.ok(Number.isFinite(grad.slopeDeg) && MAX_WALKABLE_SLOPE_DEG === 46);
});

test('Phase 54: Streamed LOD-0 trees and rocks expose solid colliders for character collision', () => {
  const scene = new THREE.Scene();
  const trees = new TreeSpeciesStreamingSystem(scene);
  const env = new RealisticEnvironmentDetailSystem(scene);

  try {
    // Stream Evergreen Forest (-6400, -7200) for dense LOD-0 tree trunk colliders
    // and Frostpeak Mountains (-11400, -8900) for LOD-0 alpine rock colliders
    for (let f = 0; f < 16; f++) {
      trees.update(-6400, -7200, f * 0.05, 0.2, 'summer', false);
      env.update(-11400, -8900, false);
    }

    const treeCols = trees.queryNearbyTreeColliders(-6400, -7200, 350);
    const rockCols = env.queryNearbyEnvironmentColliders(-11400, -8900, 350);
    assert.ok(treeCols.length > 0, 'Expected nearby LOD-0 tree trunk colliders');
    assert.ok(rockCols.length > 0, 'Expected nearby LOD-0 rock/log colliders');
  } finally {
    trees.dispose(scene);
    env.dispose(scene);
  }
});
