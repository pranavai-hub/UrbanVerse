import { SeasonState, WeatherState } from '../../types/game';
import {
  PopulationPersistentDelta,
  WORLD_POPULATION_CAPACITY,
  WorldPopulation600kDatabase,
  getWorldPopulation600k,
} from './worldPopulation600k';
import {
  CompactDailyLifeSaveRecord,
  NpcDailyLifeSimulator,
} from './npcDailyLifeSimulator';
import {
  CompactSocialSaveSnapshot,
  NpcSocialInteractionSystem,
  SocialConversationResult,
} from './npcSocialInteractionSystem';
import {
  LocalObstacleCircle,
  NpcIntelligenceDiagnostics,
  NpcIntelligenceNavigationEngine,
} from './npcIntelligenceNavigation';
import {
  EmotionalExpressionSync,
  EmotionalSocialIntelligenceManager,
  EmotionalStateVector,
  ExpandedRelationshipRecord,
  mapEmotionalVectorToExpressionAndBody,
} from './emotionalSocialPhase91';
import {
  CompactMemorySaveSnapshot,
  NpcMemoryManager,
  NpcRecognitionResult,
  resolveNpcRecognition,
} from './npcMemoryPhase92';
import {
  NpcPersonalityRegistry,
  PersonalityAxisId,
  computeEmotionSensitivityFromPersonality,
} from './npcPersonalityPhase93';
import {
  NpcAutonomousLifeController,
  resolveAutonomousLodTier,
} from './npcAutonomousLifePhase94';
import {
  BrowserVoiceAdapterBridge,
  ConversationMessageTurn,
  HybridServerNpcDialogueProvider,
  NpcDialogueReplyResult,
  classifyPlayerIntentAndEntities,
} from './npcConversationEnginePhase95';
import {
  NpcIntelligencePhase91To95Audit,
  buildNpcIntelligenceAuditPhase95,
} from './npcIntelligenceAuditPhase95';
import {
  DialoguePerformanceController,
  computeEmotionalVoiceDelivery,
  deriveMoodFromEmotionVector,
  resolveNpcVoiceProfile,
} from './voiceActingLipSyncPhase96';
import { DynamicConversationSessionManager } from './dynamicConversationsPhase97';
import {
  CompactKnowledgeSaveSnapshot,
  NpcKnowledgeNetwork,
} from './npcKnowledgeLearningPhase98';
import {
  CompactLifeStoriesSaveSnapshot,
  NpcLifeStoriesManager,
} from './npcLifeStoriesPhase99';
import {
  CompactSocietySaveSnapshot,
  GlobalSocietyCivilizationSimulator,
} from './globalSocietySimulationPhase100';
import {
  CivilizationPhase96To100Audit,
  buildCivilizationAuditPhase100,
} from './civilizationAuditPhase100';

// ============================================================================
// UNIFIED URBANVERSE NPC ECOSYSTEM COORDINATOR (PHASES 36–40 & PHASES 91–100)
// Connects 600,000 materialized persistent identities, daily-life routines,
// sparse social relationships & personalities, LOD-budgeted navigation,
// continuous 8-dim emotions, short/long-term memory, 10-axis individuality,
// utility-based autonomous decisions, hybrid NLP/voice conversation,
// voice acting & viseme lip-sync, multi-character turn-taking conversations,
// knowledge/learning networks, life stories, and 3-tier society simulation.
// ============================================================================

export const NPC_ECOSYSTEM_STORAGE_KEY = 'urbanverse_npc_ecosystem_p37_40_v1';
export const NPC_INTELLIGENCE_P91_95_STORAGE_KEY = 'urbanverse_npc_intelligence_p91_95_v1';
export const NPC_CIVILIZATION_P96_100_STORAGE_KEY = 'urbanverse_npc_civilization_p96_100_v1';

export function normalizeSettlementId(nameOrId: string): string {
  const key = nameOrId.trim().toLowerCase().replace(/\s+/g, '_');
  if (key === 'vice_bay' || key === 'vice_bay_city') return 'vice_bay_city';
  if (key === 'metrovale' || key === 'metrovale_city') return 'metrovale_city';
  return key;
}

export interface CompactNpcEcosystemSaveBlob {
  version: 1;
  populationDeltas: PopulationPersistentDelta[];
  dailyLifeRecords: CompactDailyLifeSaveRecord[];
  socialSnapshot: CompactSocialSaveSnapshot;
}

export interface CompactNpcIntelligenceP91To95SaveBlob {
  version: 1;
  emotions91: ReturnType<EmotionalSocialIntelligenceManager['exportCompactSnapshot']>;
  memory92: CompactMemorySaveSnapshot;
  personalityDrifts93: Array<{
    npcId: string;
    driftApplied: Partial<Record<PersonalityAxisId, number>>;
  }>;
}

export interface CompactNpcCivilizationP96To100SaveBlob {
  version: 1;
  knowledge98: CompactKnowledgeSaveSnapshot;
  lifeStories99: CompactLifeStoriesSaveSnapshot;
  society100: CompactSocietySaveSnapshot;
}

export class UrbanverseNpcEcosystem {
  public readonly population: WorldPopulation600kDatabase;
  public readonly dailyLife: NpcDailyLifeSimulator;
  public readonly social: NpcSocialInteractionSystem;
  public readonly navigation: NpcIntelligenceNavigationEngine;

  // Phases 91–95 modular subsystems
  public readonly emotions91: EmotionalSocialIntelligenceManager;
  public readonly memory92: NpcMemoryManager;
  public readonly personality93: NpcPersonalityRegistry;
  public readonly autonomous94: NpcAutonomousLifeController;
  public readonly dialogueProvider95: HybridServerNpcDialogueProvider;
  public readonly voiceBridge95: BrowserVoiceAdapterBridge;

  // Phases 96–100 modular subsystems
  public readonly performance96: DialoguePerformanceController;
  public readonly dynamicConversations97: DynamicConversationSessionManager;
  public readonly knowledge98: NpcKnowledgeNetwork;
  public readonly lifeStories99: NpcLifeStoriesManager;
  public readonly society100: GlobalSocietyCivilizationSimulator;

  private initializedFromStorage = false;
  private stepTick = 0;

  constructor(population?: WorldPopulation600kDatabase) {
    this.population = population ?? getWorldPopulation600k();
    this.dailyLife = new NpcDailyLifeSimulator(this.population);
    this.social = new NpcSocialInteractionSystem();
    this.navigation = new NpcIntelligenceNavigationEngine(
      this.population,
      this.dailyLife,
      this.social
    );

    this.emotions91 = new EmotionalSocialIntelligenceManager();
    this.memory92 = new NpcMemoryManager();
    this.personality93 = new NpcPersonalityRegistry();
    this.autonomous94 = new NpcAutonomousLifeController();
    this.dialogueProvider95 = new HybridServerNpcDialogueProvider();
    this.voiceBridge95 = new BrowserVoiceAdapterBridge();

    this.performance96 = new DialoguePerformanceController();
    this.dynamicConversations97 = new DynamicConversationSessionManager();
    this.knowledge98 = new NpcKnowledgeNetwork();
    this.lifeStories99 = new NpcLifeStoriesManager();
    this.society100 = new GlobalSocietyCivilizationSimulator();
    this.seedProtectedCastMemories();
    this.seedCoreCastKnowledge();
  }

  private seedCoreCastKnowledge(): void {
    this.knowledge98.learnFact('celeste_morgan', {
      domain: 'local_area',
      topicKey: 'marina_pier_relay',
      statement: 'The Vice Bay coastal telemetry relay on Marina Pier is active and monitoring harbour traffic.',
      accuracy: 'verified',
      confidence01: 0.96,
      sourceActorId: 'self',
      gameHour: 12,
      settlementId: 'vice_bay_city',
      isImportant: true,
    });
    this.knowledge98.learnFact('npc_maya_lin', {
      domain: 'occupational',
      topicKey: 'harbour_tidal_sensors',
      statement: 'Harbour tidal sensors along Vice Bay Pier are calibrated for coastal rain swells.',
      accuracy: 'verified',
      confidence01: 0.92,
      sourceActorId: 'self',
      gameHour: 12,
      settlementId: 'vice_bay_city',
      isImportant: true,
    });
  }

  private seedProtectedCastMemories(): void {
    this.memory92.recordLongTermMemory('celeste_morgan', {
      category: 'important_event',
      summary: 'Coordinating Vice Bay communications with Phoenix Carter',
      timestampHour: 12,
      importance01: 0.98,
      relevance01: 1.0,
      protectedStoryMemory: true,
      associatedActorId: 'phoenix_carter',
      locationId: 'vice_bay_city',
      dedupeKey: 'story:phoenix_celeste_comms',
      isNamedOrImportant: true,
    });
  }

  public stepFrame(params: {
    dtSec: number;
    gameHour: number;
    weather: WeatherState;
    season?: SeasonState;
    playerX: number;
    playerZ: number;
    isMobileOrSoftwareGl?: boolean;
    localObstacles?: LocalObstacleCircle[];
  }): NpcIntelligenceDiagnostics {
    this.stepTick++;
    // Adaptive desktop vs mobile update budget (throttled every 2nd/3rd tick to stay < 1ms average)
    const stride = params.isMobileOrSoftwareGl ? 3 : 2;
    if (this.stepTick % stride !== 0) {
      return this.navigation.getDiagnostics();
    }

    const stepStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const res = this.navigation.step({
      dtSec: params.dtSec * stride,
      gameHour: params.gameHour,
      dayOfWeek: Math.floor(params.gameHour / 24) % 7,
      weather: params.weather,
      playerX: params.playerX,
      playerZ: params.playerZ,
      localObstacles: params.localObstacles,
      maxNearAgents: params.isMobileOrSoftwareGl ? 6 : 12,
      maxMediumAgents: params.isMobileOrSoftwareGl ? 10 : 20,
      backgroundSlice: params.isMobileOrSoftwareGl ? 800 : 1_800,
    });

    // Step Phase 96 lip-sync/subtitle timing & Phase 97 turn timers cleanly
    this.performance96.step(params.dtSec * stride, 4, Boolean(params.isMobileOrSoftwareGl));
    this.dynamicConversations97.stepTimers(params.dtSec * stride);

    // Periodic memory decay, social group cleanup & background day progression
    if (this.stepTick % 120 === 0) {
      this.memory92.decayAndForget(params.gameHour);
      this.emotions91.pruneStaleGroups(params.gameHour);
      const dayNumber = Math.floor(params.gameHour / 24);
      this.lifeStories99.advanceBackgroundDay(dayNumber);
      this.society100.stepCalendarDay(dayNumber, params.season ?? 'summer', params.gameHour);
    }

    const lodDist = res.diagnostics.lodDistribution;
    const stepMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - stepStart;
    this.autonomous94.recordLodTickSummary(
      lodDist.near,
      lodDist.medium,
      lodDist.far + lodDist.outside,
      stepMs
    );

    // Attach developer-only diagnostic getter to window (NEVER displayed in player HUD)
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__URBANVERSE_NPC_DIAG__ = () =>
        this.getDeveloperDiagnostics();
    }

    return res.diagnostics;
  }

  /**
   * Evaluates live Phase 91–94 emotional state, personality sensitivity, and LOD tier
   * to drive Phases 86–90 facial expression, body language, and gesture overlays.
   */
  public evaluateNpcBehaviorSync(params: {
    npcId: string;
    occupation: string;
    settlementId: string;
    weather: WeatherState;
    gameHour: number;
    distanceMeters: number;
    isTalking?: boolean;
    isGreeting?: boolean;
    isWorking?: boolean;
    seedBias?: number;
  }): EmotionalExpressionSync {
    const lod = resolveAutonomousLodTier(params.distanceMeters);
    const profile = this.personality93.getProfile(
      params.npcId,
      params.occupation,
      params.settlementId
    );
    const sensitivity = computeEmotionSensitivityFromPersonality(profile);
    const stimuli: Array<'weather_storm' | 'weather_rain' | 'weather_sunny' | 'friendly_greeting'> = [];
    if (params.weather === 'storm') stimuli.push('weather_storm');
    else if (params.weather === 'rain' || params.weather === 'heavy_rain') stimuli.push('weather_rain');
    else if (params.weather === 'clear' || params.weather === 'sunset') stimuli.push('weather_sunny');
    if (params.isGreeting) stimuli.push('friendly_greeting');

    let emotion: EmotionalStateVector;
    if (lod === 'near_full' || (lod === 'medium_simplified' && this.stepTick % 12 === 0)) {
      emotion = this.emotions91.applyStimuli(params.npcId, stimuli, params.gameHour, {
        seedBias: params.seedBias ?? 0.5,
        sensitivity,
        dtHours: 0.03,
      });
    } else {
      emotion = this.emotions91.getOrCreateEmotion(params.npcId, params.seedBias ?? 0.5, params.gameHour);
    }

    return mapEmotionalVectorToExpressionAndBody(emotion, {
      isTalking: params.isTalking,
      isGreeting: params.isGreeting,
      isWorking: params.isWorking,
    });
  }

  public interactWithCitizen(
    npcIndex: number,
    gameHour: number,
    weather: WeatherState,
    listenerId = 'phoenix_carter'
  ): SocialConversationResult {
    const safeIdx = Math.max(0, Math.min(this.population.capacity - 1, Math.floor(npcIndex)));
    const identity = this.population.hydrateFullIdentity(safeIdx);
    const daily = this.dailyLife.stepDetailedNpc(safeIdx, 0.1, gameHour, 1, weather);
    const conv = this.social.conductConversation(identity, listenerId, {
      gameHour,
      weather,
      activity: daily.currentActivity,
    });

    // Update Phase 91 expanded relationship + emotion and Phase 92 memory
    this.emotions91.recordSocialOutcome(
      identity.id,
      listenerId,
      'positive_chat',
      gameHour,
      `Talked in ${identity.homeSettlementId.replace(/_/g, ' ')} while ${daily.currentActivity.replace(/_/g, ' ')}.`
    );
    this.emotions91.applyStimuli(identity.id, ['friendly_greeting'], gameHour);
    this.memory92.recordLongTermMemory(identity.id, {
      category: 'player_interaction',
      summary: `Spoke with Phoenix while ${daily.currentActivity.replace(/_/g, ' ')}`,
      timestampHour: gameHour,
      importance01: 0.62,
      associatedActorId: listenerId,
      locationId: identity.homeSettlementId,
      dedupeKey: `chat:${identity.id}:${listenerId}:${Math.floor(gameHour)}`,
    });

    this.population.recordPersistentDelta({
      npcIndex: safeIdx,
      familiarityDelta: conv.relationshipUpdated.familiarity,
      interactionCount: conv.relationshipUpdated.interactionCount,
      lastUpdatedHour: gameHour,
    });
    return conv;
  }

  public getNpcRecognition(
    speakerId: string,
    targetActorId = 'phoenix_carter'
  ): NpcRecognitionResult {
    const rel = this.emotions91.getRelationship(speakerId, targetActorId);
    const memories = this.memory92.getLongTermMemories(speakerId, {
      associatedActorId: targetActorId,
    });
    return resolveNpcRecognition({
      speakerId,
      targetActorId,
      relationship: rel,
      memories,
    });
  }

  public async conductPhase95Conversation(params: {
    npcId: string;
    speakerName: string;
    occupation: string;
    settlementName: string;
    currentActivity: string;
    weather: WeatherState;
    gameHour: number;
    playerMessage: string;
    history: readonly ConversationMessageTurn[];
    inputMode?: 'text' | 'voice';
    signal?: AbortSignal;
  }): Promise<NpcDialogueReplyResult> {
    const parsed = classifyPlayerIntentAndEntities(params.playerMessage, params.history);
    const personality = this.personality93.getProfile(
      params.npcId,
      params.occupation,
      params.settlementName
    );
    const emotion = this.emotions91.applyStimuli(
      params.npcId,
      parsed.intent === 'greeting' || parsed.intent === 'help_assistance'
        ? ['friendly_greeting']
        : ['public_socializing'],
      params.gameHour,
      {
        sensitivity: computeEmotionSensitivityFromPersonality(personality),
        dtHours: 0.05,
      }
    );
    const expressionSync = mapEmotionalVectorToExpressionAndBody(emotion, {
      isTalking: true,
      isGreeting: parsed.intent === 'greeting',
      isGivingDirections: parsed.intent === 'directions',
      isConfused: parsed.needsClarification,
    });
    const recognition = this.getNpcRecognition(params.npcId, 'phoenix_carter');
    const memories = this.memory92.getLongTermMemories(params.npcId, {
      associatedActorId: 'phoenix_carter',
    });

    const result = await this.dialogueProvider95.generateReply(
      {
        ...params,
        personality,
        emotion,
        expressionSync,
        recognition,
        memories,
      },
      parsed,
      params.signal
    );

    if (params.signal?.aborted) {
      return result;
    }

    // Record short-term & long-term memory + relationship progress
    this.memory92.addShortTermMemory(params.npcId, {
      summary: `Discussed ${parsed.intent.replace(/_/g, ' ')}: "${params.playerMessage.slice(0, 60)}"`,
      associatedActorId: 'phoenix_carter',
      topic: parsed.intent,
      timestampHour: params.gameHour,
      salience01: 0.72,
      isNamedOrImportant: personality.isNamedHeroOrCast,
    });
    this.memory92.recordLongTermMemory(params.npcId, {
      category: 'player_interaction',
      summary: `Chatted about ${parsed.intent.replace(/_/g, ' ')} near ${params.settlementName}`,
      timestampHour: params.gameHour,
      importance01: parsed.intent === 'mission_story' ? 0.8 : 0.58,
      associatedActorId: 'phoenix_carter',
      locationId: params.settlementName,
      dedupeKey: `p95:${params.npcId}:${parsed.intent}`,
      isNamedOrImportant: personality.isNamedHeroOrCast,
    });
    this.emotions91.recordSocialOutcome(
      params.npcId,
      'phoenix_carter',
      parsed.intent === 'help_assistance' ? 'helpful' : 'positive_chat',
      params.gameHour,
      `Talked about ${parsed.intent.replace(/_/g, ' ')} in ${params.settlementName}.`
    );

    // Update Phase 96 voice/lip-sync performance metadata & Phase 98 knowledge
    const voiceProfile = resolveNpcVoiceProfile(params.npcId, personality);
    const voiceMood = deriveMoodFromEmotionVector(emotion);
    const delivery = computeEmotionalVoiceDelivery(voiceProfile, voiceMood);
    this.performance96.startPerformance({
      npcId: params.npcId,
      speakerName: params.speakerName,
      text: result.reply,
      personality,
      mood: voiceMood,
      isStoryScene: parsed.intent === 'mission_story',
      participantCount: 2,
    });
    this.knowledge98.learnFact(params.npcId, {
      domain: 'social',
      topicKey: `chat_${parsed.intent}`,
      statement: `Spoke with Phoenix about ${parsed.intent.replace(/_/g, ' ')} in ${params.settlementName}.`,
      accuracy: 'personal_observation',
      confidence01: 0.9,
      sourceActorId: 'self',
      gameHour: params.gameHour,
      settlementId: normalizeSettlementId(params.settlementName),
    });

    return {
      ...result,
      voicePitch: delivery.pitch,
      voiceRate: delivery.rate,
    };
  }

  public getExpandedRelationship(
    actorA: string,
    actorB: string
  ): ExpandedRelationshipRecord | null {
    return this.emotions91.getRelationship(actorA, actorB);
  }

  public exportCompactSave(): CompactNpcEcosystemSaveBlob {
    return {
      version: 1,
      populationDeltas: this.population.exportPersistentDeltas().slice(0, 300),
      dailyLifeRecords: this.dailyLife.exportCompactSaveRecords(200),
      socialSnapshot: this.social.exportCompactSnapshot(250),
    };
  }

  public importCompactSave(blob: CompactNpcEcosystemSaveBlob | null | undefined): boolean {
    if (!blob || blob.version !== 1) return false;
    if (Array.isArray(blob.populationDeltas)) {
      this.population.importPersistentDeltas(blob.populationDeltas);
    }
    if (Array.isArray(blob.dailyLifeRecords)) {
      this.dailyLife.importCompactSaveRecords(blob.dailyLifeRecords);
    }
    if (blob.socialSnapshot) {
      this.social.importCompactSnapshot(blob.socialSnapshot);
    }
    return true;
  }

  public exportIntelligenceP91To95Save(): CompactNpcIntelligenceP91To95SaveBlob {
    return {
      version: 1,
      emotions91: this.emotions91.exportCompactSnapshot(220, 180),
      memory92: this.memory92.exportCompactSnapshot(220),
      personalityDrifts93: this.personality93.exportCompactDrifts(),
    };
  }

  public importIntelligenceP91To95Save(
    blob: CompactNpcIntelligenceP91To95SaveBlob | null | undefined
  ): boolean {
    if (!blob || blob.version !== 1) return false;
    this.emotions91.importCompactSnapshot(blob.emotions91);
    this.memory92.importCompactSnapshot(blob.memory92);
    this.personality93.importCompactDrifts(blob.personalityDrifts93);
    return true;
  }

  public exportCivilizationP96To100Save(): CompactNpcCivilizationP96To100SaveBlob {
    return {
      version: 1,
      knowledge98: this.knowledge98.exportCompactSnapshot(220),
      lifeStories99: this.lifeStories99.exportCompactSnapshot(),
      society100: this.society100.exportCompactSnapshot(),
    };
  }

  public importCivilizationP96To100Save(
    blob: CompactNpcCivilizationP96To100SaveBlob | null | undefined
  ): boolean {
    if (!blob || blob.version !== 1) return false;
    this.knowledge98.importCompactSnapshot(blob.knowledge98);
    this.lifeStories99.importCompactSnapshot(blob.lifeStories99);
    this.society100.importCompactSnapshot(blob.society100);
    return true;
  }

  public saveToLocalStorage(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(NPC_ECOSYSTEM_STORAGE_KEY, JSON.stringify(this.exportCompactSave()));
        localStorage.setItem(
          NPC_INTELLIGENCE_P91_95_STORAGE_KEY,
          JSON.stringify(this.exportIntelligenceP91To95Save())
        );
        localStorage.setItem(
          NPC_CIVILIZATION_P96_100_STORAGE_KEY,
          JSON.stringify(this.exportCivilizationP96To100Save())
        );
      }
    } catch {
      // Ignore browser storage quota or private-mode errors
    }
  }

  public loadFromLocalStorageOnce(): boolean {
    if (this.initializedFromStorage) return false;
    this.initializedFromStorage = true;
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(NPC_ECOSYSTEM_STORAGE_KEY);
      const ok1 = raw ? this.importCompactSave(JSON.parse(raw) as CompactNpcEcosystemSaveBlob) : false;
      const rawV2 = localStorage.getItem(NPC_INTELLIGENCE_P91_95_STORAGE_KEY);
      const ok2 = rawV2
        ? this.importIntelligenceP91To95Save(
            JSON.parse(rawV2) as CompactNpcIntelligenceP91To95SaveBlob
          )
        : false;
      const rawV3 = localStorage.getItem(NPC_CIVILIZATION_P96_100_STORAGE_KEY);
      const ok3 = rawV3
        ? this.importCivilizationP96To100Save(
            JSON.parse(rawV3) as CompactNpcCivilizationP96To100SaveBlob
          )
        : false;
      return ok1 || ok2 || ok3;
    } catch {
      return false;
    }
  }

  public getPhase91To95Audit(): NpcIntelligencePhase91To95Audit {
    const voiceStatus = this.voiceBridge95.probeStatus();
    return buildNpcIntelligenceAuditPhase95({
      emotionCount: this.emotions91.getEmotionCount(),
      relationshipCount: this.emotions91.getRelationshipCount(),
      activeSocialGroups: this.emotions91.getActiveGroups().length,
      memoryStats: this.memory92.getStats(),
      persistedDriftProfiles: this.personality93.getPersistedOverrideCount(),
      autonomousMetrics: this.autonomous94.getMetrics(),
      serverDialogueStatus: this.dialogueProvider95.getLastProviderStatus(),
      voiceSttStatus: voiceStatus.hasSpeechRecognitionApi
        ? voiceStatus.permissionState === 'denied'
          ? 'unavailable'
          : 'functional'
        : 'unavailable',
      voiceTtsStatus: voiceStatus.hasSpeechSynthesisApi ? 'functional' : 'unavailable',
    });
  }

  public getPhase96To100Audit(): CivilizationPhase96To100Audit {
    const perfSnap = this.performance96.getSnapshot();
    const lodDist = this.navigation.getDiagnostics().lodDistribution;
    return buildCivilizationAuditPhase100({
      voiceProviderStatus: perfSnap.voiceProviderStatus,
      cachedCueAssets: this.performance96.assetCache.getStats().entryCount,
      activeConversationSessions: this.dynamicConversations97.getActiveSessions().length,
      knowledgeStats: this.knowledge98.getStats(),
      lifeStoryStats: this.lifeStories99.getStats(),
      societySummary: this.society100.getSummary({
        level1ActiveRenderedCount: lodDist.near,
        level2RegionalSimulatedCount: lodDist.medium + lodDist.far,
      }),
    });
  }

  public getDeveloperDiagnostics(): {
    populationCapacity: number;
    navigation: NpcIntelligenceDiagnostics;
    dailyLife: ReturnType<NpcDailyLifeSimulator['getPerformanceStats']>;
    activeSocialGroups: number;
    sparseRelationshipCount: number;
    phase91To95: NpcIntelligencePhase91To95Audit;
    phase96To100: CivilizationPhase96To100Audit;
  } {
    return {
      populationCapacity: WORLD_POPULATION_CAPACITY,
      navigation: this.navigation.getDiagnostics(),
      dailyLife: this.dailyLife.getPerformanceStats(),
      activeSocialGroups: this.social.getActiveGroups().length,
      sparseRelationshipCount: this.social.getRelationshipCount(),
      phase91To95: this.getPhase91To95Audit(),
      phase96To100: this.getPhase96To100Audit(),
    };
  }
}

let singletonEcosystem: UrbanverseNpcEcosystem | null = null;

export function getUrbanverseNpcEcosystem(): UrbanverseNpcEcosystem {
  if (!singletonEcosystem) {
    singletonEcosystem = new UrbanverseNpcEcosystem();
  }
  return singletonEcosystem;
}
