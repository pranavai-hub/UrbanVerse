import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_EMOTIONAL_DIMENSIONS,
  EmotionalSocialIntelligenceManager,
  PHASE91_SOCIAL_LOD_DISTANCES,
  createBaselineEmotionalVector,
  mapEmotionalVectorToExpressionAndBody,
  resolveSocialLodTier,
  stepEmotionalStateVector,
} from './emotionalSocialPhase91';
import {
  ALL_MEMORY_CATEGORIES,
  NpcMemoryManager,
  resolveNpcRecognition,
} from './npcMemoryPhase92';
import {
  ALL_COMMUNICATION_STYLES,
  ALL_PERSONALITY_AXES,
  NpcPersonalityRegistry,
  computeEmotionSensitivityFromPersonality,
  deriveSeededPersonalityProfile,
} from './npcPersonalityPhase93';
import {
  ALL_NPC_NEEDS,
  NpcAutonomousLifeController,
  createInitialNpcNeeds,
  evaluateAutonomousDecision,
  filterRelevantWorldEvents,
  stepNpcNeeds,
} from './npcAutonomousLifePhase94';
import {
  BrowserVoiceAdapterBridge,
  classifyPlayerIntentAndEntities,
  deriveVoiceProfileFromEmotionAndPersonality,
  generateLocalContextualReply,
} from './npcConversationEnginePhase95';
import { buildNpcIntelligenceAuditPhase95 } from './npcIntelligenceAuditPhase95';
import { UrbanverseNpcEcosystem } from './urbanverseNpcEcosystem';

test('Phase 91: 8 continuous emotional dimensions transition gradually without abrupt jumps', () => {
  assert.equal(ALL_EMOTIONAL_DIMENSIONS.length, 8);
  const base = createBaselineEmotionalVector(0.5, 10);
  const afterSmallStormStep = stepEmotionalStateVector(
    base,
    base,
    0.05,
    ['weather_storm', 'danger_nearby'],
    {},
    10.05
  );
  for (const dim of ALL_EMOTIONAL_DIMENSIONS) {
    const delta = Math.abs(afterSmallStormStep[dim] - base[dim]);
    assert.ok(delta <= 0.08, `Expected gradual step for ${dim}, got delta=${delta}`);
    assert.ok(afterSmallStormStep[dim] >= 0 && afterSmallStormStep[dim] <= 1);
  }
  assert.ok(afterSmallStormStep.fear > base.fear);
  assert.ok(afterSmallStormStep.stress > base.stress);
});

test('Phase 91: Expanded relationships, groups, LOD gating, and Phases 86-90 expression sync', () => {
  const mgr = new EmotionalSocialIntelligenceManager();
  const canonical = mgr.getRelationship('phoenix_carter', 'celeste_morgan');
  assert.ok(canonical);
  assert.ok(canonical.familiarity >= 90 && canonical.trust >= 90 && canonical.respect >= 90);

  mgr.recordSocialOutcome('npc_alpha', 'npc_beta', 'helpful', 12);
  const helpfulRel = mgr.getRelationship('npc_alpha', 'npc_beta');
  assert.ok(helpfulRel && helpfulRel.respect > 50 && helpfulRel.trust > 50);

  mgr.recordSocialOutcome('npc_alpha', 'npc_gamma', 'conflict', 13);
  const rivalRel = mgr.getRelationship('npc_alpha', 'npc_gamma');
  assert.ok(rivalRel && rivalRel.kind === 'rivalry' && rivalRel.rivalryScore >= 18);

  const grp = mgr.formOrJoinGroup(
    'friends_meeting',
    'vice_bay_city',
    10,
    20,
    ['npc_a', 'npc_b'],
    'weekend plans',
    14
  );
  assert.equal(grp.memberIds.length, 2);
  mgr.leaveGroup(grp.groupId, 'npc_a');
  assert.equal(mgr.getActiveGroups().length, 0);

  assert.equal(resolveSocialLodTier(PHASE91_SOCIAL_LOD_DISTANCES.fullMaxM - 1).tier, 'full');
  assert.equal(resolveSocialLodTier(40).tier, 'simplified');
  assert.equal(resolveSocialLodTier(90).tier, 'statistical');

  const highHappy = {
    ...createBaselineEmotionalVector(0.8, 12),
    happiness: 0.85,
    confidence: 0.78,
    trust: 0.78,
  };
  const sync = mapEmotionalVectorToExpressionAndBody(highHappy, { isGreeting: true });
  assert.equal(sync.facialExpression, 'excited');
  assert.equal(sync.gesture, 'wave');
});

test('Phase 92: Memory categories, deduplication, story protection, caps, recognition & persistence', () => {
  assert.equal(ALL_MEMORY_CATEGORIES.length, 7);
  const mem = new NpcMemoryManager();
  mem.addShortTermMemory('npc_01', {
    summary: 'Asked about weather',
    topic: 'weather_event',
    timestampHour: 10,
  });
  mem.recordLongTermMemory('npc_01', {
    category: 'important_event',
    summary: 'Core campaign relay verified',
    timestampHour: 10,
    importance01: 0.95,
    protectedStoryMemory: true,
    associatedActorId: 'phoenix_carter',
    dedupeKey: 'story_relay_1',
    isNamedOrImportant: true,
  });
  const m1 = mem.recordLongTermMemory('npc_01', {
    category: 'player_interaction',
    summary: 'Chatted near Marina Pier',
    timestampHour: 10.5,
    dedupeKey: 'marina_chat',
  });
  const m2 = mem.recordLongTermMemory('npc_01', {
    category: 'player_interaction',
    summary: 'Chatted near Marina Pier again',
    timestampHour: 11,
    dedupeKey: 'marina_chat',
  });
  assert.equal(m1.id, m2.id, 'Deduplication must merge matching dedupeKey');
  assert.equal(m2.recallCount, 1);

  // Fill ordinary NPC with low-importance memories to verify cap
  for (let i = 0; i < 12; i++) {
    mem.recordLongTermMemory('npc_ordinary', {
      category: 'location',
      summary: `Visited spot ${i}`,
      timestampHour: 12,
      importance01: 0.3,
      dedupeKey: `spot_${i}`,
    });
  }
  assert.ok(mem.getLongTermMemories('npc_ordinary').length <= 5);

  // Advance clock far into the future: protected story memory must survive
  mem.decayAndForget(240);
  const survivors = mem.getLongTermMemories('npc_01');
  assert.ok(survivors.some((m) => m.protectedStoryMemory));
  assert.equal(mem.getShortTermMemories('npc_01').length, 0);

  // Recognition tiers
  const relMgr = new EmotionalSocialIntelligenceManager();
  relMgr.recordSocialOutcome('npc_01', 'phoenix_carter', 'conflict', 12);
  relMgr.recordSocialOutcome('npc_01', 'phoenix_carter', 'conflict', 13);
  relMgr.recordSocialOutcome('npc_01', 'phoenix_carter', 'conflict', 14);
  const recRival = resolveNpcRecognition({
    speakerId: 'npc_01',
    targetActorId: 'phoenix_carter',
    relationship: relMgr.getRelationship('npc_01', 'phoenix_carter'),
    memories: survivors,
  });
  assert.equal(recRival.tier, 'rival');

  const recCeleste = resolveNpcRecognition({
    speakerId: 'celeste_morgan',
    targetActorId: 'phoenix_carter',
    relationship: relMgr.getRelationship('celeste_morgan', 'phoenix_carter'),
    memories: [],
  });
  assert.equal(recCeleste.tier, 'canonical_partner');

  // Export/import roundtrip
  const snap = mem.exportCompactSnapshot();
  const mem2 = new NpcMemoryManager();
  assert.equal(mem2.importCompactSnapshot(snap), true);
  assert.ok(mem2.getLongTermMemories('npc_01').some((m) => m.protectedStoryMemory));
});

test('Phase 93: 10-axis seeded individuality across scale, communication styles, and bounded drift', () => {
  assert.equal(ALL_PERSONALITY_AXES.length, 10);
  assert.equal(ALL_COMMUNICATION_STYLES.length, 6);

  const phoenix = deriveSeededPersonalityProfile('phoenix_carter');
  const celeste = deriveSeededPersonalityProfile('celeste_morgan');
  assert.equal(phoenix.isNamedHeroOrCast, true);
  assert.equal(celeste.isNamedHeroOrCast, true);
  assert.notEqual(phoenix.communicationStyle, celeste.communicationStyle);

  const seenStyles = new Set<string>();
  const seenGoals = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const p = deriveSeededPersonalityProfile(`citizen_${i}`, 'Office Worker', 'vice_bay_city');
    seenStyles.add(p.communicationStyle);
    seenGoals.add(p.personalGoal);
    for (const axis of ALL_PERSONALITY_AXES) {
      assert.ok(p.axes[axis] >= 0 && p.axes[axis] <= 1);
    }
  }
  assert.ok(seenStyles.size >= 4, 'Expected diverse communication styles across population');
  assert.ok(seenGoals.size >= 4, 'Expected diverse personal goals across population');

  const sens = computeEmotionSensitivityFromPersonality(celeste);
  assert.ok((sens.curiosity ?? 0) > 1.0);

  const reg = new NpcPersonalityRegistry();
  const baseCourage = reg.getProfile('citizen_drift_test').baseAxes.confidence;
  const shifted = reg.applyLongTermPersonalityShift('citizen_drift_test', 'confidence', 0.9);
  assert.ok(
    Math.abs(shifted.axes.confidence - baseCourage) <= 0.081,
    'Long-term personality shift must stay strictly bounded'
  );
});

test('Phase 94: Utility autonomous life, storm/block fallbacks, economy deduplication & event radius', () => {
  assert.equal(ALL_NPC_NEEDS.length, 7);
  const p = deriveSeededPersonalityProfile('npc_auto_1');
  const emo = createBaselineEmotionalVector(0.5, 14);
  const needs = createInitialNpcNeeds(14);
  const afterStormNeed = stepNpcNeeds(needs, 'recreate_leisure', 2, 'storm');
  assert.ok(afterStormNeed.safety < needs.safety);

  const decisionStorm = evaluateAutonomousDecision({
    npcId: 'npc_auto_1',
    settlementId: 'vice_bay_city',
    x: 0,
    z: 0,
    gameHour: 14,
    weather: 'storm',
    availableFunds: 50,
    needs: afterStormNeed,
    personality: p,
    emotion: { ...emo, fear: 0.7 },
    nearbyFamiliarCount: 0,
  });
  assert.equal(decisionStorm.chosenAction, 'seek_shelter');

  // Dynamic fallback when top action is blocked
  const decisionFallback = evaluateAutonomousDecision({
    npcId: 'npc_auto_1',
    settlementId: 'vice_bay_city',
    x: 0,
    z: 0,
    gameHour: 14,
    weather: 'storm',
    availableFunds: 50,
    needs: afterStormNeed,
    personality: p,
    emotion: { ...emo, fear: 0.7 },
    nearbyFamiliarCount: 0,
    blockedActions: ['seek_shelter'],
  });
  assert.equal(decisionFallback.fallbackUsed, true);
  assert.notEqual(decisionFallback.chosenAction, 'seek_shelter');

  // Event relevance radius filter
  const events = filterRelevantWorldEvents(10, 10, 'vice_bay_city', 15, [
    {
      eventId: 'ev_near',
      title: 'Pier Festival',
      settlementId: 'vice_bay_city',
      x: 20,
      z: 10,
      radiusM: 120,
      severity: 'info',
      kind: 'festival',
      expiresAtHour: 20,
    },
    {
      eventId: 'ev_far',
      title: 'Distant Notice',
      settlementId: 'frostpeak_mountains',
      x: 9000,
      z: 9000,
      radiusM: 100,
      severity: 'info',
      kind: 'festival',
      expiresAtHour: 20,
    },
  ]);
  assert.equal(events.length, 1);
  assert.equal(events[0].eventId, 'ev_near');

  // Economy duplicate transaction guard
  const ctrl = new NpcAutonomousLifeController();
  assert.equal(
    ctrl.recordEconomyVisitEvent({
      txKey: 'tx_dup_1',
      npcId: 'npc_auto_1',
      businessName: 'Neon Bites Café',
      amount: 12,
      gameHour: 14,
    }),
    true
  );
  assert.equal(
    ctrl.recordEconomyVisitEvent({
      txKey: 'tx_dup_1',
      npcId: 'npc_auto_1',
      businessName: 'Neon Bites Café',
      amount: 12,
      gameHour: 14,
    }),
    false
  );
});

test('Phase 95: NLP intents, follow-ups, clarification, anti-repetition, voice honesty & ecosystem audit', async () => {
  const dir = classifyPlayerIntentAndEntities('How do I get to Marina Pier?');
  assert.equal(dir.intent, 'directions');
  assert.ok(dir.mentionedLocations.includes('marina pier'));

  const followUp = classifyPlayerIntentAndEntities('And what about there?', [
    {
      role: 'npc',
      speaker: 'Celeste Morgan',
      text: 'Head down the coastal avenue toward Marina Pier.',
      intent: 'directions',
      source: 'local_nlp_fallback',
      timestampMs: 1,
    },
  ]);
  assert.equal(followUp.isFollowUp, true);
  assert.equal(followUp.intent, 'directions');

  const unclear = classifyPlayerIntentAndEntities('???');
  assert.equal(unclear.needsClarification, true);
  assert.equal(unclear.intent, 'unclear');

  const personality = deriveSeededPersonalityProfile('celeste_morgan');
  const emotion = createBaselineEmotionalVector(0.7, 15);
  const voiceProf = deriveVoiceProfileFromEmotionAndPersonality(emotion, personality);
  assert.ok(voiceProf.pitch >= 0.75 && voiceProf.pitch <= 1.25);
  assert.ok(voiceProf.rate >= 0.78 && voiceProf.rate <= 1.22);

  const sync = mapEmotionalVectorToExpressionAndBody(emotion, { isTalking: true });
  const recognition = resolveNpcRecognition({
    speakerId: 'celeste_morgan',
    targetActorId: 'phoenix_carter',
    relationship: null,
    memories: [],
  });
  const reply1 = generateLocalContextualReply(
    {
      npcId: 'celeste_morgan',
      speakerName: 'Celeste Morgan',
      occupation: 'Communications Specialist',
      settlementName: 'Vice Bay',
      currentActivity: 'working',
      weather: 'clear',
      gameHour: 15,
      personality,
      emotion,
      expressionSync: sync,
      recognition,
      memories: [],
      history: [],
      playerMessage: 'Hello Celeste',
    },
    classifyPlayerIntentAndEntities('Hello Celeste')
  );
  const reply2 = generateLocalContextualReply(
    {
      npcId: 'celeste_morgan',
      speakerName: 'Celeste Morgan',
      occupation: 'Communications Specialist',
      settlementName: 'Vice Bay',
      currentActivity: 'working',
      weather: 'clear',
      gameHour: 15,
      personality,
      emotion,
      expressionSync: sync,
      recognition,
      memories: [],
      history: [],
      playerMessage: 'Hello Celeste',
    },
    classifyPlayerIntentAndEntities('Hello Celeste')
  );
  assert.notEqual(reply1.reply, reply2.reply, 'Consecutive replies should vary');

  // Voice adapter honestly reports unavailable in Node headless runtime
  const voiceBridge = new BrowserVoiceAdapterBridge();
  assert.equal(voiceBridge.getStatus(), 'unavailable');

  // End-to-end ecosystem conversation + persistence + audit check
  const eco = new UrbanverseNpcEcosystem();
  const ecoReply = await eco.conductPhase95Conversation({
    npcId: 'celeste_morgan',
    speakerName: 'Celeste Morgan',
    occupation: 'Communications Specialist',
    settlementName: 'Vice Bay',
    currentActivity: 'socializing',
    weather: 'rain',
    gameHour: 16,
    playerMessage: 'How is the weather today?',
    history: [],
  });
  assert.ok(ecoReply.reply.toLowerCase().includes('rain'));
  assert.equal(eco.memory92.getShortTermMemories('celeste_morgan').length >= 1, true);

  const blob = eco.exportIntelligenceP91To95Save();
  assert.equal(blob.version, 1);

  const audit = buildNpcIntelligenceAuditPhase95({
    emotionCount: eco.emotions91.getEmotionCount(),
    relationshipCount: eco.emotions91.getRelationshipCount(),
    activeSocialGroups: 0,
    memoryStats: eco.memory92.getStats(),
    persistedDriftProfiles: 0,
    autonomousMetrics: eco.autonomous94.getMetrics(),
    serverDialogueStatus: 'awaiting_configuration',
    voiceSttStatus: 'unavailable',
    voiceTtsStatus: 'unavailable',
  });
  assert.equal(audit.phase91EmotionalSocial.emotionalDimensions, 8);
  assert.equal(audit.phase92MemoryRelationships.memoryCategories, 7);
  assert.equal(audit.phase93PersonalityIndividuality.personalityAxes, 10);
  assert.equal(audit.phase94AutonomousLife.simulatedNeeds, 7);
  assert.ok(audit.honestLimitations.length >= 3);
});
