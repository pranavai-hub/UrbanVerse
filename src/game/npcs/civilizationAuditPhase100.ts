import { NAMED_NPC_VOICE_PROFILES, PHASE96_LIPSYNC_LOD_M } from './voiceActingLipSyncPhase96';
import { ALL_CONVERSATION_STATES, ALL_CONVERSATION_TOPICS } from './dynamicConversationsPhase97';
import { ALL_KNOWLEDGE_DOMAINS } from './npcKnowledgeLearningPhase98';
import { CivilizationSimulationSummary } from './globalSocietySimulationPhase100';

// ============================================================================
// PHASES 96–100 — UNIFIED HONEST CIVILIZATION & VOICE AUDIT
// Clearly distinguishes registered identities, simulated population records,
// actively rendered 3D NPCs, and real vs. fallback audio/dialogue providers.
// ============================================================================

export interface CivilizationPhase96To100Audit {
  phase96VoiceActingLipSync: {
    status: 'functional_with_browser_tts_fallback';
    namedVoiceProfilesCount: number;
    lipSyncLodM: typeof PHASE96_LIPSYNC_LOD_M;
    externalTtsProviderStatus: string;
    cachedCueAssets: number;
    storyOnlyCinematicCamera: true;
  };
  phase97DynamicConversations: {
    status: 'functional';
    conversationStates: number;
    topicCategories: number;
    activeSessions: number;
  };
  phase98KnowledgeLearning: {
    status: 'functional';
    knowledgeDomains: number;
    activeNpcProfiles: number;
    totalFacts: number;
    verifiedFacts: number;
  };
  phase99LifeStories: {
    status: 'functional';
    trackedHistories: number;
    namedDetailedCount: number;
    totalTimelineEvents: number;
    lastProgressedDay: number;
  };
  phase100GlobalSociety: CivilizationSimulationSummary;
  honestLimitations: string[];
}

export function buildCivilizationAuditPhase100(params: {
  voiceProviderStatus: string;
  cachedCueAssets: number;
  activeConversationSessions: number;
  knowledgeStats: { activeNpcProfiles: number; totalFacts: number; verifiedFacts: number };
  lifeStoryStats: { trackedHistories: number; namedDetailedCount: number; totalTimelineEvents: number; lastProgressedDay: number };
  societySummary: CivilizationSimulationSummary;
}): CivilizationPhase96To100Audit {
  return {
    phase96VoiceActingLipSync: {
      status: 'functional_with_browser_tts_fallback',
      namedVoiceProfilesCount: Object.keys(NAMED_NPC_VOICE_PROFILES).length,
      lipSyncLodM: PHASE96_LIPSYNC_LOD_M,
      externalTtsProviderStatus: params.voiceProviderStatus,
      cachedCueAssets: params.cachedCueAssets,
      storyOnlyCinematicCamera: true,
    },
    phase97DynamicConversations: {
      status: 'functional',
      conversationStates: ALL_CONVERSATION_STATES.length,
      topicCategories: ALL_CONVERSATION_TOPICS.length,
      activeSessions: params.activeConversationSessions,
    },
    phase98KnowledgeLearning: {
      status: 'functional',
      knowledgeDomains: ALL_KNOWLEDGE_DOMAINS.length,
      activeNpcProfiles: params.knowledgeStats.activeNpcProfiles,
      totalFacts: params.knowledgeStats.totalFacts,
      verifiedFacts: params.knowledgeStats.verifiedFacts,
    },
    phase99LifeStories: {
      status: 'functional',
      trackedHistories: params.lifeStoryStats.trackedHistories,
      namedDetailedCount: params.lifeStoryStats.namedDetailedCount,
      totalTimelineEvents: params.lifeStoryStats.totalTimelineEvents,
      lastProgressedDay: params.lifeStoryStats.lastProgressedDay,
    },
    phase100GlobalSociety: params.societySummary,
    honestLimitations: [
      'Live multi-actor external neural TTS audio files require a configured server-side TTS provider; browser speechSynthesis and text-viseme lip-sync act as the working fallback.',
      'Viseme lip-synchronisation maps dialogue text cadence and punctuation pauses cleanly when external phoneme timestamps are absent.',
      'Out of 600,000 registered NPC identities, only nearby Level-1 characters render full 3D rigs and lip/face animation; Level-2 uses regional schedules and Level-3 uses statistical civilization state.',
      'City development updates economic/service indices rather than procedurally mutating building geometry or terrain without validated placement rules.',
    ],
  };
}
