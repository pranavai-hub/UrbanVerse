import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_EMOTIONAL_VOICE_MOODS,
  DialoguePerformanceController,
  NAMED_NPC_VOICE_PROFILES,
  VoiceAssetCache,
  buildVisemeTimelineFromText,
  computeEmotionalVoiceDelivery,
  deriveMoodFromEmotionVector,
  resolveNpcVoiceProfile,
  resolveStoryCameraCue,
  resolveVoiceLipSyncLod,
  sampleLipSyncAtTime,
} from './voiceActingLipSyncPhase96';
import {
  ALL_CONVERSATION_STATES,
  ALL_CONVERSATION_TOPICS,
  DynamicConversationSessionManager,
} from './dynamicConversationsPhase97';
import {
  ALL_KNOWLEDGE_DOMAINS,
  NpcKnowledgeNetwork,
} from './npcKnowledgeLearningPhase98';
import { NpcLifeStoriesManager } from './npcLifeStoriesPhase99';
import { GlobalSocietyCivilizationSimulator } from './globalSocietySimulationPhase100';
import { UrbanverseNpcEcosystem, normalizeSettlementId } from './urbanverseNpcEcosystem';
import { deriveSeededPersonalityProfile } from './npcPersonalityPhase93';
import { createBaselineEmotionalVector } from './emotionalSocialPhase91';

test('Phase 96: Unique voice profiles, 8 emotional deliveries, viseme lip-sync, cache & story-only camera', () => {
  assert.equal(ALL_EMOTIONAL_VOICE_MOODS.length, 8);
  assert.ok(Object.keys(NAMED_NPC_VOICE_PROFILES).length >= 16);

  const phoenixVoice = resolveNpcVoiceProfile('phoenix_carter');
  const celesteVoice = resolveNpcVoiceProfile('celeste_morgan');
  const marcusVoice = resolveNpcVoiceProfile('npc_marcus_cole');
  assert.notEqual(phoenixVoice.voiceIdentity, celesteVoice.voiceIdentity);
  assert.notEqual(celesteVoice.pitch, marcusVoice.pitch);

  const calmDel = computeEmotionalVoiceDelivery(celesteVoice, 'calmness');
  const excitedDel = computeEmotionalVoiceDelivery(celesteVoice, 'excitement');
  assert.ok(excitedDel.rate > calmDel.rate);
  assert.ok(excitedDel.pitch > calmDel.pitch);

  const { frames, totalDurationSec } = buildVisemeTimelineFromText('Hello Phoenix! Ready for Vice Bay?', 1.0, 0.7);
  assert.ok(frames.length > 5 && totalDurationSec > 1.0);
  const midSample = sampleLipSyncAtTime(frames, totalDurationSec * 0.25, totalDurationSec);
  assert.ok(midSample.progress01 > 0 && midSample.progress01 < 1);
  const endSample = sampleLipSyncAtTime(frames, totalDurationSec + 0.5, totalDurationSec);
  assert.equal(endSample.isSpeaking, false);
  assert.equal(endSample.jawOpen, 0);

  // Story-only cinematic camera gating
  assert.equal(resolveStoryCameraCue({ isStoryScene: false, mood: 'concern', participantCount: 2 }).shouldUseCinematicCamera, false);
  assert.equal(resolveStoryCameraCue({ isStoryScene: true, mood: 'concern', participantCount: 2 }).shouldUseCinematicCamera, true);

  // LOD thresholds (desktop vs mobile)
  assert.equal(resolveVoiceLipSyncLod(10, false), 'full_viseme');
  assert.equal(resolveVoiceLipSyncLod(18, true), 'simplified_jaw');
  assert.equal(resolveVoiceLipSyncLod(60, false), 'none');

  // LRU voice asset cache enforces entry cap & release
  const cache = new VoiceAssetCache(3, 1024);
  cache.acquire('k1', 'npc_1', 200);
  cache.acquire('k2', 'npc_2', 200);
  cache.acquire('k3', 'npc_3', 200);
  cache.acquire('k4', 'npc_4', 200);
  assert.ok(cache.getStats().entryCount <= 3);
  cache.clearAll();
  assert.equal(cache.getStats().totalBytes, 0);

  // DialoguePerformanceController lifecycle & interruption
  const perf = new DialoguePerformanceController();
  perf.startPerformance({
    npcId: 'celeste_morgan',
    speakerName: 'Celeste Morgan',
    text: 'Signal looks steady across Ocean Drive.',
    mood: 'calmness',
    isStoryScene: true,
  });
  const stepped = perf.step(0.4, 4, false);
  assert.equal(stepped.state, 'speaking');
  assert.ok(stepped.activeSubtitle.length > 0);
  perf.interrupt();
  assert.equal(perf.getSnapshot().state, 'interrupted');
  assert.equal(perf.getSnapshot().currentLipSync.jawOpen, 0);
});

test('Phase 97: 9-state FSM, 10 topics, single-speaker group turns, join/leave & anti-stuck timeout', () => {
  assert.equal(ALL_CONVERSATION_STATES.length, 9);
  assert.equal(ALL_CONVERSATION_TOPICS.length, 10);

  const mgr = new DynamicConversationSessionManager();
  const s = mgr.startSession({
    initiatedBy: 'npc',
    settlementId: 'vice_bay_city',
    topic: 'local_events',
    participants: [
      { actorId: 'celeste_morgan', displayName: 'Celeste Morgan', occupation: 'Comms', personality: deriveSeededPersonalityProfile('celeste_morgan') },
      { actorId: 'npc_maya_lin', displayName: 'Maya Lin', occupation: 'Telemetry Architect', personality: deriveSeededPersonalityProfile('npc_maya_lin') },
    ],
    gameHour: 15,
    maxTurns: 4,
  });

  assert.equal(mgr.joinParticipant(s.sessionId, { actorId: 'npc_arjun_mehta', displayName: 'Arjun Mehta', occupation: 'Curator' }), true);
  const t1 = mgr.advanceNextTurn(s.sessionId, { settlementName: 'Vice Bay', weather: 'clear', gameHour: 15 });
  assert.ok(t1);
  // Strictly one active speaker at a time
  const speakers1 = s.participants.filter((p) => p.state === 'speaking');
  assert.equal(speakers1.length, 1);

  const t2 = mgr.advanceNextTurn(s.sessionId, { settlementName: 'Vice Bay', weather: 'clear', gameHour: 15 });
  assert.ok(t2 && t2.speakerId !== t1.speakerId);

  // Leave while active ends session cleanly once < 2 remain
  mgr.leaveParticipant(s.sessionId, 'npc_arjun_mehta');
  mgr.leaveParticipant(s.sessionId, 'celeste_morgan');
  assert.equal(mgr.getSession(s.sessionId)?.ended, true);

  // Anti-stuck timeout recovery
  const s2 = mgr.startSession({
    initiatedBy: 'player',
    settlementId: 'vice_bay_city',
    topic: 'weather',
    participants: [
      { actorId: 'a', displayName: 'A', occupation: 'Worker' },
      { actorId: 'b', displayName: 'B', occupation: 'Worker' },
    ],
    gameHour: 16,
  });
  for (let i = 0; i < 25; i++) mgr.stepTimers(1.0);
  assert.equal(mgr.getSession(s2.sessionId)?.ended, true);
});

test('Phase 98: Knowledge domains, accuracy/verification, social sharing, occupational learning & honesty', () => {
  assert.equal(ALL_KNOWLEDGE_DOMAINS.length, 8);
  const net = new NpcKnowledgeNetwork();
  net.learnFact('celeste_morgan', {
    domain: 'local_area',
    topicKey: 'pier_bridge_status',
    statement: 'Marina Pier east gate is open until 22:00.',
    accuracy: 'verified',
    confidence01: 0.95,
    sourceActorId: 'self',
    gameHour: 10,
    settlementId: 'vice_bay_city',
    isImportant: true,
  });

  // Honest unknown answer when NPC has never learned topic
  const unknown = net.answerFromKnowledge('npc_maya_lin', 'pier_bridge_status');
  assert.equal(unknown.knows, false);
  assert.ok(unknown.reply.toLowerCase().includes("haven't heard"));

  // Share across social edge (confidence degrades slightly on secondhand relay)
  const share = net.shareKnowledge({
    fromNpcId: 'celeste_morgan',
    toNpcId: 'npc_maya_lin',
    topicKey: 'pier_bridge_status',
    trustBetween01: 0.85,
    listenerCautiousness01: 0.3,
    gameHour: 11,
  });
  assert.equal(share.shared, true);
  assert.ok(share.fact && share.fact.confidence01 < 0.95);
  assert.equal(net.answerFromKnowledge('npc_maya_lin', 'pier_bridge_status').knows, true);

  // World event supersedes outdated info cleanly
  net.applyWorldEventUpdate({
    affectedNpcIds: ['celeste_morgan'],
    topicKey: 'pier_bridge_status',
    statement: 'Marina Pier east gate is temporarily closed for maintenance.',
    settlementId: 'vice_bay_city',
    gameHour: 14,
    supersedesPrevious: true,
  });
  assert.ok(net.answerFromKnowledge('celeste_morgan', 'pier_bridge_status').reply.includes('closed'));

  // Gradual occupational learning
  const s1 = net.advanceOccupationalLearning('npc_maya_lin', 'Telemetry Architect', 4, 15);
  const s2 = net.advanceOccupationalLearning('npc_maya_lin', 'Telemetry Architect', 4, 19);
  assert.ok(s2.proficiency01 > s1.proficiency01 && s2.proficiency01 < 1.0);

  // Save/reload roundtrip
  const snap = net.exportCompactSnapshot();
  const net2 = new NpcKnowledgeNetwork();
  assert.equal(net2.importCompactSnapshot(snap), true);
  assert.equal(net2.answerFromKnowledge('npc_maya_lin', 'pier_bridge_status').knows, true);
});

test('Phase 99: Life stories, chronological timeline deduplication, day progression & discovery gating', () => {
  const mgr = new NpcLifeStoriesManager();
  const early = mgr.getDiscoverableSnippet('celeste_morgan', 10);
  const deep = mgr.getDiscoverableSnippet('celeste_morgan', 90);
  assert.notEqual(early, deep);
  assert.ok(deep.includes('Clear Signal'));

  const added1 = mgr.recordLifeEvent({
    dedupeKey: 'unique_event_1',
    npcId: 'celeste_morgan',
    kind: 'attended_event',
    dayNumber: 2,
    summary: 'Visited the coastal harbour market.',
    relatedActorId: 'phoenix_carter',
    settlementId: 'vice_bay_city',
  });
  const added2 = mgr.recordLifeEvent({
    dedupeKey: 'unique_event_1',
    npcId: 'celeste_morgan',
    kind: 'attended_event',
    dayNumber: 2,
    summary: 'Visited the coastal harbour market.',
    relatedActorId: 'phoenix_carter',
    settlementId: 'vice_bay_city',
  });
  assert.equal(added1, true);
  assert.equal(added2, false);

  const prog = mgr.advanceBackgroundDay(10);
  assert.ok(prog.storylinesAdvanced >= 1);
  // Idempotent same-day check
  const progDup = mgr.advanceBackgroundDay(10);
  assert.equal(progDup.storylinesAdvanced, 0);

  const snap = mgr.exportCompactSnapshot();
  const mgr2 = new NpcLifeStoriesManager();
  assert.equal(mgr2.importCompactSnapshot(snap), true);
  assert.equal(mgr2.getStats().lastProgressedDay, 10);
});

test('Phase 100: 600,000-identity civilization across 17 settlements, households, economy & 3-tier audit', () => {
  const sim = new GlobalSocietyCivilizationSimulator();
  const allSettlements = sim.getAllSettlements();
  assert.equal(allSettlements.length, 17);

  const summaryBefore = sim.getSummary({ level1ActiveRenderedCount: 12, level2RegionalSimulatedCount: 240 });
  assert.equal(summaryBefore.registeredIdentitiesTotal, 600_000);
  assert.equal(
    summaryBefore.level1ActiveRenderedCount +
      summaryBefore.level2RegionalSimulatedCount +
      summaryBefore.level3GlobalBackgroundCount,
    600_000
  );
  assert.ok(summaryBefore.totalHouseholds > 100_000);
  assert.ok(summaryBefore.totalEmployedEstimate > 200_000);

  // Day progression schedules weekend/business events deterministically without duplication
  const step5 = sim.stepCalendarDay(5, 'summer', 10);
  assert.equal(step5.updatedSettlements, 17);
  assert.ok(step5.newEventsCount >= 2);
  const step5Dup = sim.stepCalendarDay(5, 'summer', 10);
  assert.equal(step5Dup.updatedSettlements, 0);

  // Business demand pulse
  const vbBefore = sim.getSettlementState('vice_bay_city')!.businessDemandIndex01;
  sim.recordBusinessActivityPulse('vice_bay_city', 10);
  assert.ok(sim.getSettlementState('vice_bay_city')!.businessDemandIndex01 > vbBefore);

  // Ecosystem integration + save blob roundtrip + audit check
  const eco = new UrbanverseNpcEcosystem();
  const saveBlob = eco.exportCivilizationP96To100Save();
  assert.equal(saveBlob.version, 1);
  assert.equal(eco.importCivilizationP96To100Save(saveBlob), true);

  const audit = eco.getPhase96To100Audit();
  assert.equal(audit.phase96VoiceActingLipSync.storyOnlyCinematicCamera, true);
  assert.equal(audit.phase100GlobalSociety.registeredIdentitiesTotal, 600_000);
  assert.ok(audit.honestLimitations.length >= 3);
});

test('Deep verification regressions: topicKey dedupe, factId continuity, surprise mood, hash cache keys & snapshot guards', () => {
  // 1. Canonical settlement normalization
  assert.equal(normalizeSettlementId('Vice Bay'), 'vice_bay_city');
  assert.equal(normalizeSettlementId('Metrovale'), 'metrovale_city');

  // 2. Surprise mood is reachable in deriveMoodFromEmotionVector
  const baseEmotion = createBaselineEmotionalVector(0.5, 12);
  assert.equal(deriveMoodFromEmotionVector(baseEmotion, 0.95), 'surprise');

  // 3. Long identical-prefix dialogue cues do not collide in VoiceAssetCache
  const perf = new DialoguePerformanceController();
  const prefix = 'From what I have noticed around the pier today, ';
  perf.startPerformance({ npcId: 'celeste_morgan', speakerName: 'Celeste Morgan', text: `${prefix}alpha route.` });
  perf.startPerformance({ npcId: 'celeste_morgan', speakerName: 'Celeste Morgan', text: `${prefix}beta route.` });
  assert.equal(perf.assetCache.getStats().entryCount, 2);

  // 4. Knowledge topicKey deduplication is case-insensitive & factId continues after import
  const net = new NpcKnowledgeNetwork();
  net.learnFact('npc_maya_lin', {
    domain: 'local_area',
    topicKey: 'Marina_Pier_Status',
    statement: 'Gate open.',
    accuracy: 'unconfirmed',
    confidence01: 0.5,
    sourceActorId: 'npc_a',
    gameHour: 10,
    settlementId: 'vice_bay_city',
  });
  net.learnFact('npc_maya_lin', {
    domain: 'local_area',
    topicKey: 'marina_pier_status',
    statement: 'Gate verified open.',
    accuracy: 'verified',
    confidence01: 0.95,
    sourceActorId: 'self',
    gameHour: 11,
    settlementId: 'vice_bay_city',
  });
  assert.equal(net.getFacts('npc_maya_lin').length, 1);
  assert.equal(net.getFacts('npc_maya_lin')[0].accuracy, 'verified');

  const net2 = new NpcKnowledgeNetwork();
  net2.importCompactSnapshot({
    version: 1,
    buckets: [
      {
        npcId: 'npc_maya_lin',
        isImportant: true,
        lastUpdatedHour: 12,
        skills: [],
        facts: [
          {
            factId: 'kf_42',
            domain: 'local_area',
            topicKey: 'existing_fact',
            statement: 'Known fact.',
            accuracy: 'verified',
            confidence01: 0.9,
            sourceActorId: 'self',
            learnedAtHour: 10,
            lastVerifiedHour: 10,
            settlementId: 'vice_bay_city',
          },
          // Malformed entry must be safely skipped
          { factId: 'bad' } as never,
        ],
      },
    ],
  });
  const nextFact = net2.learnFact('npc_maya_lin', {
    domain: 'social',
    topicKey: 'new_fact',
    statement: 'Fresh observation.',
    accuracy: 'personal_observation',
    confidence01: 0.8,
    sourceActorId: 'self',
    gameHour: 13,
    settlementId: 'vice_bay_city',
  });
  assert.equal(nextFact.factId, 'kf_43');
  assert.equal(net2.getFacts('npc_maya_lin').length, 2);

  // 5. Life story snippet title-cases hometown & skips malformed imported records
  const stories = new NpcLifeStoriesManager();
  const midSnippet = stories.getDiscoverableSnippet('npc_maya_lin', 40);
  assert.ok(midSnippet.includes('Zenith Lake'), `Expected title-cased hometown, got: ${midSnippet}`);
  assert.equal(
    stories.importCompactSnapshot({
      version: 1,
      lastProgressedDay: 3,
      records: [{ npcId: 'broken_npc' } as never],
    }),
    true
  );
  assert.equal(stories.getStats().trackedHistories, 5);

  // 6. Global society import safely rejects malformed settlement/event records
  const society = new GlobalSocietyCivilizationSimulator();
  assert.equal(
    society.importCompactSnapshot({
      version: 1,
      lastSimulatedDay: 2,
      settlements: [{ settlementId: 'corrupt_city' } as never],
      events: [{ title: 'No dedupe key' } as never],
    }),
    true
  );
  assert.equal(society.getAllSettlements().length, 17);
});
