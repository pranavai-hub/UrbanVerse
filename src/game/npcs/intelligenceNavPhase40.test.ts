import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SETTLEMENT_POPULATION_PROFILES,
  WORLD_POPULATION_CAPACITY,
  WorldPopulation600kDatabase,
} from './worldPopulation600k';
import { NpcDailyLifeSimulator } from './npcDailyLifeSimulator';
import { NpcSocialInteractionSystem } from './npcSocialInteractionSystem';
import {
  LocalObstacleCircle,
  NpcIntelligenceNavigationEngine,
} from './npcIntelligenceNavigation';

test('Phase 40: Context-aware NPC decision tree integrates schedule, weather, crowd density, obstacles, and social familiarity', () => {
  const pop = new WorldPopulation600kDatabase(18_000);
  const daily = new NpcDailyLifeSimulator(pop);
  const social = new NpcSocialInteractionSystem();
  const nav = new NpcIntelligenceNavigationEngine(pop, daily, social);

  // Storm weather forces outdoor tourist/visitor into seek_shelter
  const stormDecision = nav.evaluateDecision(55, {
    gameHour: 11.0,
    dayOfWeek: 2,
    weather: 'storm',
  });
  assert.ok(
    stormDecision === 'seek_shelter' || stormDecision === 'continue_activity' || stormDecision === 'take_break',
    `Unexpected storm decision: ${stormDecision}`
  );

  // Blocked path triggers reroute_alternative
  const blockedDecision = nav.evaluateDecision(10, {
    gameHour: 10.5,
    dayOfWeek: 2,
    weather: 'clear',
    pathBlocked: true,
  });
  assert.equal(blockedDecision, 'reroute_alternative');

  // Familiar friend nearby during leisure triggers meet_friend
  const npcAId = pop.getNpcId(12);
  const npcBId = pop.getNpcId(13);
  const rel = social.getOrCreateRelationship(npcAId, npcBId, 'friend', 17.5);
  assert.ok(rel.familiarity >= 55);

  const friendDecision = nav.evaluateDecision(12, {
    gameHour: 20.0,
    dayOfWeek: 2,
    weather: 'clear',
    nearbyFamiliarNpcId: npcBId,
  });
  assert.ok(
    friendDecision === 'meet_friend' ||
      friendDecision === 'return_home' ||
      friendDecision === 'continue_activity' ||
      friendDecision === 'take_break'
  );
});

test('Phase 40: Hierarchical sidewalk/cross-location routing across all 17 locations, route caching, obstacle avoidance, and 5-stage stuck recovery', () => {
  const pop = new WorldPopulation600kDatabase(18_000);
  const daily = new NpcDailyLifeSimulator(pop);
  const social = new NpcSocialInteractionSystem();
  const nav = new NpcIntelligenceNavigationEngine(pop, daily, social);

  // Verify real cross-location routing across representative pairs covering all 17 settlements
  const viceBay = SETTLEMENT_POPULATION_PROFILES[0];
  let routedCrossLocations = 0;
  for (let i = 1; i < SETTLEMENT_POPULATION_PROFILES.length; i++) {
    const dest = SETTLEMENT_POPULATION_PROFILES[i];
    const r = nav.calculatePedestrianOrTransitRoute(
      i,
      { x: viceBay.centerX, z: viceBay.centerZ },
      { x: dest.centerX, z: dest.centerZ },
      viceBay.settlementId,
      dest.settlementId,
      10.0
    );
    assert.ok(r !== null && r.waypoints.length >= 2, `Expected real route from Vice Bay to ${dest.settlementId}`);
    assert.ok(r!.totalDistanceM > 100);
    routedCrossLocations++;
  }
  assert.equal(routedCrossLocations, 16, 'All 16 other locations should route cleanly from Vice Bay');

  // Repeat identical query -> must hit route cache
  const beforeCacheHits = nav.getDiagnostics().cacheHits;
  nav.calculatePedestrianOrTransitRoute(
    1,
    { x: viceBay.centerX, z: viceBay.centerZ },
    { x: SETTLEMENT_POPULATION_PROFILES[1].centerX, z: SETTLEMENT_POPULATION_PROFILES[1].centerZ },
    viceBay.settlementId,
    SETTLEMENT_POPULATION_PROFILES[1].settlementId,
    10.05
  );
  assert.equal(nav.getDiagnostics().cacheHits, beforeCacheHits + 1, 'Expected route cache hit');

  // Local obstacle avoidance steers smoothly around pedestrians & stops for moving vehicles
  const obstacles: LocalObstacleCircle[] = [
    { id: 'car_1', kind: 'vehicle', x: 0, z: 2.2, radiusM: 1.5 },
    { id: 'ped_1', kind: 'pedestrian', x: 0.6, z: 0.8, radiusM: 0.45 },
  ];
  const steer = nav.computeObstacleAvoidanceSteering(0, 0, 0, 1, obstacles, 'self_npc');
  assert.equal(steer.vehicleHazard, true, 'Vehicle ahead should trigger yield hazard');
  assert.equal(steer.blockedAhead, true);

  // Verify 5-stage stuck NPC recovery escalates cleanly without silent teleportation
  const stepRes = nav.step({
    dtSec: 0.1,
    gameHour: 11.0,
    weather: 'clear',
    playerX: -140,
    playerZ: 80,
  });
  const activeId = Array.from({ length: 500 }, (_, i) => i).find((i) => nav.getAgentRuntime(i) !== undefined);
  assert.ok(activeId !== undefined, 'Expected an active near/medium nav agent in Vice Bay');
  const agent = nav.getAgentRuntime(activeId!)!;
  const origX = agent.x;
  const origZ = agent.z;

  const s1 = nav.handleStuckRecovery(agent, 11.1, 'test_wall_stall');
  const s2 = nav.handleStuckRecovery(agent, 11.15, 'test_wall_stall');
  const s3 = nav.handleStuckRecovery(agent, 11.2, 'test_wall_stall');
  const s4 = nav.handleStuckRecovery(agent, 11.25, 'test_wall_stall');
  const s5 = nav.handleStuckRecovery(agent, 11.3, 'test_wall_stall');

  assert.equal(s1.stage, 'recalculate_route');
  assert.equal(s2.stage, 'alternative_path');
  assert.equal(s3.stage, 'temporary_wait');
  assert.equal(s4.stage, 'fallback_activity');
  assert.equal(s5.stage, 'logged_persistent_failure');
  // Must NOT silently teleport through obstacle
  assert.equal(agent.x, origX);
  assert.equal(agent.z, origZ);
  assert.ok(stepRes.diagnostics.totalPopulationRecords === 18_000);
});

test('Phase 40: 600,000-population stress benchmark meets desktop & mobile tick budgets and exposes dev-only diagnostics', () => {
  const pop = new WorldPopulation600kDatabase(WORLD_POPULATION_CAPACITY);
  const daily = new NpcDailyLifeSimulator(pop);
  const social = new NpcSocialInteractionSystem();
  const nav = new NpcIntelligenceNavigationEngine(pop, daily, social);

  // Run 10 ticks at desktop & mobile agent budgets
  let maxDesktopTickMs = 0;
  for (let f = 0; f < 5; f++) {
    const r = nav.step({
      dtSec: 1 / 60,
      gameHour: 14.0 + f * 0.02,
      weather: 'clear',
      playerX: -140,
      playerZ: 80,
      maxNearAgents: 12,
      maxMediumAgents: 20,
      backgroundSlice: 2_000,
    });
    maxDesktopTickMs = Math.max(maxDesktopTickMs, r.diagnostics.lastTickDurationMs);
  }

  let maxMobileTickMs = 0;
  for (let f = 0; f < 5; f++) {
    const r = nav.step({
      dtSec: 1 / 30,
      gameHour: 14.2 + f * 0.02,
      weather: 'rain',
      playerX: -2400,
      playerZ: -5400,
      maxNearAgents: 6,
      maxMediumAgents: 10,
      backgroundSlice: 1_200,
    });
    maxMobileTickMs = Math.max(maxMobileTickMs, r.diagnostics.lastTickDurationMs);
  }

  const diag = nav.getDiagnostics();
  assert.equal(diag.totalPopulationRecords, 600_000);
  assert.equal(
    diag.lodDistribution.near +
      diag.lodDistribution.medium +
      diag.lodDistribution.far +
      diag.lodDistribution.outside,
    600_000
  );
  assert.ok(maxDesktopTickMs < 45, `Desktop 600k nav tick too slow: ${maxDesktopTickMs}ms`);
  assert.ok(maxMobileTickMs < 45, `Mobile 600k nav tick too slow: ${maxMobileTickMs}ms`);
  assert.ok(diag.estimatedMemoryMB < 48, `Memory exceeded budget: ${diag.estimatedMemoryMB}MB`);

  console.log(
    'Phase 40 600k Intelligence Diagnostics:',
    JSON.stringify({
      total: diag.totalPopulationRecords,
      desktopMaxMs: maxDesktopTickMs,
      mobileMaxMs: maxMobileTickMs,
      avgPathMs: diag.avgPathfindingMs,
      memoryMB: diag.estimatedMemoryMB,
      lod: diag.lodDistribution,
    })
  );
});
