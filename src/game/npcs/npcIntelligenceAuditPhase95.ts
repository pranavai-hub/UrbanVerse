import { ALL_EMOTIONAL_DIMENSIONS, PHASE91_SOCIAL_LOD_DISTANCES } from './emotionalSocialPhase91';
import { ALL_MEMORY_CATEGORIES } from './npcMemoryPhase92';
import { ALL_COMMUNICATION_STYLES, ALL_PERSONALITY_AXES } from './npcPersonalityPhase93';
import { ALL_NPC_NEEDS } from './npcAutonomousLifePhase94';
import { ProviderAvailabilityStatus } from './npcConversationEnginePhase95';

// ============================================================================
// PHASE 91–95 — HONEST CAPABILITY AUDIT & DIAGNOSTICS SNAPSHOT
// Clearly distinguishes real implemented systems, browser-dependent APIs,
// server-side AI configuration state, and statistical distant-crowd simulation.
// ============================================================================

export interface NpcIntelligencePhase91To95Audit {
  phase91EmotionalSocial: {
    status: 'functional';
    emotionalDimensions: number;
    lodThresholdsM: typeof PHASE91_SOCIAL_LOD_DISTANCES;
    activeEmotionStates: number;
    expandedRelationshipCount: number;
    activeSocialGroups: number;
  };
  phase92MemoryRelationships: {
    status: 'functional';
    memoryCategories: number;
    activeNpcBuckets: number;
    shortTermEntries: number;
    longTermEntries: number;
    protectedStoryMemories: number;
  };
  phase93PersonalityIndividuality: {
    status: 'functional';
    personalityAxes: number;
    communicationStyles: number;
    persistedDriftProfiles: number;
    scaleStrategy: 'seeded_procedural_600k_with_named_cast_profiles';
  };
  phase94AutonomousLife: {
    status: 'functional';
    simulatedNeeds: number;
    nearUpdated: number;
    mediumUpdated: number;
    distantStatisticalCount: number;
    replansTriggered: number;
    economyEventsRecorded: number;
  };
  phase95ConversationVoice: {
    localNlpEngineStatus: 'functional';
    serverDialogueProviderStatus: ProviderAvailabilityStatus;
    voiceSttStatus: ProviderAvailabilityStatus;
    voiceTtsStatus: ProviderAvailabilityStatus;
    notes: string;
  };
  honestLimitations: string[];
}

export function buildNpcIntelligenceAuditPhase95(params: {
  emotionCount: number;
  relationshipCount: number;
  activeSocialGroups: number;
  memoryStats: {
    activeNpcBuckets: number;
    totalShortTerm: number;
    totalLongTerm: number;
    protectedStoryCount: number;
  };
  persistedDriftProfiles: number;
  autonomousMetrics: {
    nearUpdated: number;
    mediumUpdated: number;
    distantStatisticalCount: number;
    replansTriggered: number;
    economyEventsRecorded: number;
  };
  serverDialogueStatus: ProviderAvailabilityStatus;
  voiceSttStatus: ProviderAvailabilityStatus;
  voiceTtsStatus: ProviderAvailabilityStatus;
}): NpcIntelligencePhase91To95Audit {
  return {
    phase91EmotionalSocial: {
      status: 'functional',
      emotionalDimensions: ALL_EMOTIONAL_DIMENSIONS.length,
      lodThresholdsM: PHASE91_SOCIAL_LOD_DISTANCES,
      activeEmotionStates: params.emotionCount,
      expandedRelationshipCount: params.relationshipCount,
      activeSocialGroups: params.activeSocialGroups,
    },
    phase92MemoryRelationships: {
      status: 'functional',
      memoryCategories: ALL_MEMORY_CATEGORIES.length,
      activeNpcBuckets: params.memoryStats.activeNpcBuckets,
      shortTermEntries: params.memoryStats.totalShortTerm,
      longTermEntries: params.memoryStats.totalLongTerm,
      protectedStoryMemories: params.memoryStats.protectedStoryCount,
    },
    phase93PersonalityIndividuality: {
      status: 'functional',
      personalityAxes: ALL_PERSONALITY_AXES.length,
      communicationStyles: ALL_COMMUNICATION_STYLES.length,
      persistedDriftProfiles: params.persistedDriftProfiles,
      scaleStrategy: 'seeded_procedural_600k_with_named_cast_profiles',
    },
    phase94AutonomousLife: {
      status: 'functional',
      simulatedNeeds: ALL_NPC_NEEDS.length,
      nearUpdated: params.autonomousMetrics.nearUpdated,
      mediumUpdated: params.autonomousMetrics.mediumUpdated,
      distantStatisticalCount: params.autonomousMetrics.distantStatisticalCount,
      replansTriggered: params.autonomousMetrics.replansTriggered,
      economyEventsRecorded: params.autonomousMetrics.economyEventsRecorded,
    },
    phase95ConversationVoice: {
      localNlpEngineStatus: 'functional',
      serverDialogueProviderStatus: params.serverDialogueStatus,
      voiceSttStatus: params.voiceSttStatus,
      voiceTtsStatus: params.voiceTtsStatus,
      notes:
        'Uses local deterministic intent/context NLP when server Gemini credentials are not configured; browser Web Speech API handles optional STT/TTS where supported.',
    },
    honestLimitations: [
      'Distant NPCs beyond 110m use statistical/simplified simulation rather than full per-frame cognitive evaluation.',
      'Extended memory/emotional snapshots persist in compact localStorage buckets (no Firestore schema/permission changes).',
      'Optional microphone STT and browser TTS depend on user permission and browser SpeechRecognition/speechSynthesis support.',
      'External Gemini dialogue generation requires a server-side GEMINI_API_KEY in the runtime environment; otherwise local contextual NLP responds.',
    ],
  };
}
