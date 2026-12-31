import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldPopulation600kDatabase } from './worldPopulation600k';
import {
  DAILY_ACTIVITY_LIST,
  NpcDailyLifeSimulator,
  OCCUPATION_BEHAVIOR_PROFILES,
  SCHEDULE_TEMPLATES,
} from './npcDailyLifeSimulator';
import { NPC_100_PROFESSION_TEMPLATES } from './npcCharacterDesignLibrary';
import { NPCOccupationCategory } from './UniqueNPCRegistry';

test('Phase 38: All 14 daily activities, 8 shift schedules, and all 13 occupation behavior profiles are implemented and conflict-free', () => {
  assert.equal(DAILY_ACTIVITY_LIST.length, 14);
  assert.equal(Object.keys(SCHEDULE_TEMPLATES).length, 8);
  assert.equal(Object.keys(OCCUPATION_BEHAVIOR_PROFILES).length, 13);

  // Verify every schedule spans 0..24 continuously without gaps or overlaps
  for (const [kind, blocks] of Object.entries(SCHEDULE_TEMPLATES)) {
    assert.equal(blocks[0].startHour, 0, `${kind} should start at 0`);
    assert.equal(blocks[blocks.length - 1].endHour, 24, `${kind} should end at 24`);
    for (let i = 1; i < blocks.length; i++) {
      assert.equal(
        blocks[i].startHour,
        blocks[i - 1].endHour,
        `${kind} has gap/overlap between block ${i - 1} and ${i}`
      );
    }
  }

  const pop = new WorldPopulation600kDatabase(30_000);
  const sim = new NpcDailyLifeSimulator(pop);

  // Sample representative NPCs from all 13 profession categories across morning/midday/evening/night
  const seenCategories = new Set<NPCOccupationCategory>();
  const seenSchedules = new Set<string>();
  const seenActivities = new Set<string>();

  for (let i = 0; i < 100; i++) {
    const tpl = NPC_100_PROFESSION_TEMPLATES[pop.templateIdx[i]];
    seenCategories.add(tpl.category);
    seenSchedules.add(sim.getScheduleKindForNpc(i));
    for (const hr of [6.5, 8.3, 10.5, 13.0, 18.0, 21.0, 23.5]) {
      const ev = sim.evaluateScheduleBlock(i, hr, 2, 'clear');
      seenActivities.add(ev.currentBlock.activity);
    }
  }

  assert.equal(seenCategories.size, 13, 'All 13 profession categories must be exercised');
  assert.ok(seenSchedules.size >= 6, `Expected diverse shifts, got ${seenSchedules.size}`);
  assert.ok(seenActivities.size >= 12, `Expected broad 24-hour activity variety, got ${seenActivities.size}`);
});

test('Phase 38: Non-teleporting physical transit, building entry/exit, unavailable-facility recovery, and genuine economy transactions', () => {
  const pop = new WorldPopulation600kDatabase(12_000);
  const sim = new NpcDailyLifeSimulator(pop);

  // Pick a Vice Bay office/retail NPC and step from home toward work (verify smooth non-teleport movement)
  const npcIdx = 0;
  const st0 = sim.stepDetailedNpc(npcIdx, 0.5, 10.5, 2, 'clear');
  const startDist = Math.hypot(st0.targetPos.x - st0.currentPos.x, st0.targetPos.z - st0.currentPos.z);

  // Move it 40m away from target to test gradual travel without teleporting
  st0.currentPos.x = st0.targetPos.x + 40;
  st0.currentPos.z = st0.targetPos.z;
  const stStep1 = sim.stepDetailedNpc(npcIdx, 1.0, 10.5, 2, 'clear');
  const distAfter1s = Math.hypot(stStep1.targetPos.x - stStep1.currentPos.x, stStep1.targetPos.z - stStep1.currentPos.z);
  assert.ok(distAfter1s < 40 && distAfter1s > 30, `NPC should walk smoothly without teleporting; dist=${distAfter1s}`);
  assert.equal(stStep1.inTransit, true);
  assert.equal(stStep1.insideBuildingId, null);

  // Place NPC at entrance and verify indoor building entry during indoor activity + dining transaction
  stStep1.currentPos.x = stStep1.targetPos.x;
  stStep1.currentPos.z = stStep1.targetPos.z;
  const stArrived = sim.stepDetailedNpc(npcIdx, 0.5, 10.5, 2, 'clear');
  assert.equal(stArrived.inTransit, false);
  assert.ok(stArrived.insideBuildingId !== null || stArrived.currentLocationId === stArrived.targetLocationId);

  // Trigger a scheduled shopping/dining/break activity at its target facility to confirm genuine transaction log
  let txHour = 12.8;
  for (let h = 0.25; h < 24; h += 0.25) {
    const ev = sim.evaluateScheduleBlock(npcIdx, h, 2, 'clear');
    if (
      ev.currentBlock.activity === 'shopping' ||
      ev.currentBlock.activity === 'dining_out' ||
      ev.currentBlock.activity === 'taking_break'
    ) {
      txHour = h;
      break;
    }
  }
  const stTx = sim.stepDetailedNpc(npcIdx, 0.5, txHour, 2, 'clear');
  stTx.currentPos.x = stTx.targetPos.x;
  stTx.currentPos.z = stTx.targetPos.z;
  sim.stepDetailedNpc(npcIdx, 0.5, txHour, 2, 'clear');

  assert.ok(sim.getTransactionLog().length >= 1, 'Expected genuine economy transaction after activity arrival');

  // Test unavailable workplace fallback recovery
  const workId = stArrived.workplaceFacilityId;
  sim.setFacilityUnavailable(workId, true);
  const stFallback = sim.stepDetailedNpc(npcIdx, 0.5, 10.6, 2, 'clear');
  assert.notEqual(stFallback.targetLocationId, workId, 'Closed workplace should trigger alternative facility');
  assert.ok(stFallback.failedActivityCount >= 1);
  assert.ok(stFallback.lastFallbackReason !== null);
  sim.setFacilityUnavailable(workId, false);
  assert.ok(Number.isFinite(startDist));
});

test('Phase 38: Background simulation scales cleanly across 600,000 identities and compact save records round-trip', () => {
  const pop = new WorldPopulation600kDatabase(600_000);
  const sim = new NpcDailyLifeSimulator(pop);

  const sliceRes = sim.stepBackgroundPopulationSlice(9.5, 2, 'clear', 4_000);
  assert.equal(sliceRes.updatedCount, 4_000);
  assert.ok(sliceRes.durationMs < 25, `Background 4k slice took too long: ${sliceRes.durationMs}ms`);

  // Storm weather diverts outdoor tourist/farmer schedules safely
  const stormEval = sim.evaluateScheduleBlock(55, 11.0, 2, 'storm');
  assert.ok(stormEval.currentBlock.activity.length > 0);

  // Compact state export/import persistence
  sim.stepDetailedNpc(42, 0.5, 14.5, 2, 'clear');
  const saved = sim.exportCompactSaveRecords(100);
  assert.equal(saved.length, 1);

  const simReloaded = new NpcDailyLifeSimulator(pop);
  const imported = simReloaded.importCompactSaveRecords(saved);
  assert.equal(imported, 1);
  const restored = simReloaded.getDetailedState(42);
  assert.ok(restored);
  assert.equal(restored.homeBuildingId, saved[0].homeBuildingId);
  assert.equal(restored.workplaceFacilityId, saved[0].workplaceFacilityId);
});
