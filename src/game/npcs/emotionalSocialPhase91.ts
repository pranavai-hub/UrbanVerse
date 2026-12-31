import { WeatherState } from '../../types/game';
import { UnifiedFacialExpressionState } from '../characters/facialRealismPhase86';
import {
  BodyLanguageStateId,
  CharacterGestureId,
} from '../characters/gesturesAndBodyLanguagePhase90';
import { NpcEmotionState } from './npcSocialInteractionSystem';

// ============================================================================
// PHASE 91 — ADVANCED HUMAN SOCIAL BEHAVIOUR & EMOTIONAL INTELLIGENCE
// Continuous 8-variable emotional state vectors with damped gradual transitions
// (preventing abrupt unrealistic mood swings), expanded NPC-to-NPC relationship
// taxonomy, social awareness & group interaction lifecycle, and direct sync to
// Phases 86–90 facial expressions, eye gaze, gestures, and body language.
// ============================================================================

export type EmotionalDimensionId =
  | 'happiness'
  | 'stress'
  | 'trust'
  | 'fear'
  | 'curiosity'
  | 'frustration'
  | 'confidence'
  | 'fatigue';

export const ALL_EMOTIONAL_DIMENSIONS: readonly EmotionalDimensionId[] = [
  'happiness',
  'stress',
  'trust',
  'fear',
  'curiosity',
  'frustration',
  'confidence',
  'fatigue',
] as const;

export interface EmotionalStateVector {
  happiness: number; // 0..1
  stress: number; // 0..1
  trust: number; // 0..1
  fear: number; // 0..1
  curiosity: number; // 0..1
  frustration: number; // 0..1
  confidence: number; // 0..1
  fatigue: number; // 0..1
  lastUpdatedHour: number;
}

export type SocialEventStimulusKind =
  | 'friendly_greeting'
  | 'helpful_action'
  | 'familiar_sighting'
  | 'family_gathering'
  | 'workplace_progress'
  | 'long_work_shift'
  | 'rest_completed'
  | 'weather_storm'
  | 'weather_rain'
  | 'weather_sunny'
  | 'conflict_argument'
  | 'danger_nearby'
  | 'novel_event'
  | 'public_socializing'
  | 'player_courteous'
  | 'player_rude'
  | 'blocked_routine';

export type ExpandedRelationshipKind =
  | 'friendship'
  | 'family'
  | 'workplace'
  | 'rivalry'
  | 'acquaintance'
  | 'customer'
  | 'community';

export interface ExpandedRelationshipRecord {
  relationshipId: string;
  actorA: string;
  actorB: string;
  kind: ExpandedRelationshipKind;
  familiarity: number; // 0..100
  trust: number; // 0..100
  respect: number; // 0..100
  rivalryScore: number; // 0..100
  interactionCount: number;
  lastInteractionHour: number;
  historySummary: string;
}

export type SocialGroupActivityKind =
  | 'friends_meeting'
  | 'family_gathering'
  | 'workplace_discussion'
  | 'public_socializing';

export interface SocialAwarenessContext {
  npcId: string;
  x: number;
  z: number;
  settlementId: string;
  weather: WeatherState;
  gameHour: number;
  nearbyNpcIds: string[];
  familiarNearbyIds: string[];
  playerDistanceM: number;
  playerBehavior: 'calm' | 'approaching' | 'interacting' | 'sprinting' | 'reckless';
  nearbyActivity: string;
  recentEventSummary?: string | null;
}

export interface SocialLodTierInfo {
  tier: 'full' | 'simplified' | 'statistical';
  updateIntervalSec: number;
  allowFullExpressionSync: boolean;
  allowGroupEvaluation: boolean;
}

export interface EmotionalExpressionSync {
  dominantEmotion: NpcEmotionState;
  facialExpression: UnifiedFacialExpressionState;
  bodyLanguage: BodyLanguageStateId;
  gesture: CharacterGestureId;
  eyeGazeStrength01: number;
  headTiltDeg: number;
  intensity01: number;
}

export interface DynamicSocialGroup {
  groupId: string;
  kind: SocialGroupActivityKind;
  settlementId: string;
  centerX: number;
  centerZ: number;
  memberIds: string[];
  maxMembers: number;
  formedAtHour: number;
  lastActiveHour: number;
  topic: string;
}

export const PHASE91_SOCIAL_LOD_DISTANCES = {
  fullMaxM: 22,
  simplifiedMaxM: 65,
} as const;

export function resolveSocialLodTier(distanceMeters: number): SocialLodTierInfo {
  if (distanceMeters < PHASE91_SOCIAL_LOD_DISTANCES.fullMaxM) {
    return {
      tier: 'full',
      updateIntervalSec: 0.12,
      allowFullExpressionSync: true,
      allowGroupEvaluation: true,
    };
  }
  if (distanceMeters < PHASE91_SOCIAL_LOD_DISTANCES.simplifiedMaxM) {
    return {
      tier: 'simplified',
      updateIntervalSec: 0.75,
      allowFullExpressionSync: false,
      allowGroupEvaluation: true,
    };
  }
  return {
    tier: 'statistical',
    updateIntervalSec: 4.0,
    allowFullExpressionSync: false,
    allowGroupEvaluation: false,
  };
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp100(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 100 ? 100 : v;
}

function canonicalPairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export function createBaselineEmotionalVector(
  seedBias = 0.5,
  gameHour = 12
): EmotionalStateVector {
  const b = clamp01(seedBias);
  return {
    happiness: clamp01(0.54 + (b - 0.5) * 0.16),
    stress: clamp01(0.22 + (0.5 - b) * 0.14),
    trust: clamp01(0.5 + (b - 0.5) * 0.12),
    fear: 0.06,
    curiosity: clamp01(0.45 + Math.sin(b * Math.PI * 2) * 0.12),
    frustration: 0.1,
    confidence: clamp01(0.55 + (b - 0.5) * 0.18),
    fatigue: 0.18,
    lastUpdatedHour: gameHour,
  };
}

const STIMULUS_DELTAS: Record<SocialEventStimulusKind, Partial<Record<EmotionalDimensionId, number>>> = {
  friendly_greeting: { happiness: 0.11, trust: 0.09, stress: -0.06, frustration: -0.05 },
  helpful_action: { happiness: 0.14, trust: 0.14, confidence: 0.06, stress: -0.08, frustration: -0.08 },
  familiar_sighting: { happiness: 0.08, trust: 0.07, fear: -0.05, curiosity: 0.05 },
  family_gathering: { happiness: 0.18, trust: 0.12, stress: -0.14, fear: -0.06 },
  workplace_progress: { confidence: 0.1, happiness: 0.07, frustration: -0.07, stress: -0.04 },
  long_work_shift: { fatigue: 0.22, stress: 0.12, happiness: -0.06, frustration: 0.06 },
  rest_completed: { fatigue: -0.32, stress: -0.14, frustration: -0.09, happiness: 0.08 },
  weather_storm: { stress: 0.16, fear: 0.14, happiness: -0.08, curiosity: -0.04 },
  weather_rain: { stress: 0.06, happiness: -0.04, fatigue: 0.04 },
  weather_sunny: { happiness: 0.08, stress: -0.06, confidence: 0.04 },
  conflict_argument: { frustration: 0.2, stress: 0.16, trust: -0.14, happiness: -0.14 },
  danger_nearby: { fear: 0.28, stress: 0.22, confidence: -0.1, curiosity: -0.08 },
  novel_event: { curiosity: 0.22, confidence: 0.03 },
  public_socializing: { happiness: 0.1, stress: -0.07, trust: 0.05, curiosity: 0.06 },
  player_courteous: { trust: 0.1, happiness: 0.08, stress: -0.04 },
  player_rude: { frustration: 0.16, trust: -0.12, stress: 0.1, fear: 0.04 },
  blocked_routine: { frustration: 0.11, stress: 0.07 },
};

/**
 * Steps an NPC's 8-variable emotional vector gradually toward baseline + stimulus targets.
 * Enforces a maximum per-step delta so moods never thrash or jump instantaneously.
 */
export function stepEmotionalStateVector(
  current: EmotionalStateVector,
  baseline: EmotionalStateVector,
  dtHours: number,
  stimuli: readonly SocialEventStimulusKind[] = [],
  sensitivity: Partial<Record<EmotionalDimensionId, number>> = {},
  gameHour = current.lastUpdatedHour + Math.max(0, dtHours)
): EmotionalStateVector {
  const safeDtHours = Math.max(0, Math.min(24, dtHours));
  const decayRate = 1 - Math.exp(-safeDtHours * 0.45);
  const maxStep = Math.max(0.015, Math.min(0.28, 0.06 + safeDtHours * 0.18));

  const target: EmotionalStateVector = { ...baseline, lastUpdatedHour: gameHour };
  for (const dim of ALL_EMOTIONAL_DIMENSIONS) {
    let accumulated = 0;
    for (const s of stimuli) {
      const d = STIMULUS_DELTAS[s]?.[dim] ?? 0;
      accumulated += d * (sensitivity[dim] ?? 1.0);
    }
    target[dim] = clamp01(current[dim] + (baseline[dim] - current[dim]) * decayRate + accumulated);
  }

  // Soft fatigue accumulation overnight/late day
  const hourMod = ((gameHour % 24) + 24) % 24;
  if (hourMod >= 21 || hourMod < 5.5) {
    target.fatigue = clamp01(target.fatigue + safeDtHours * 0.05);
  }

  const next: EmotionalStateVector = {
    happiness: current.happiness,
    stress: current.stress,
    trust: current.trust,
    fear: current.fear,
    curiosity: current.curiosity,
    frustration: current.frustration,
    confidence: current.confidence,
    fatigue: current.fatigue,
    lastUpdatedHour: gameHour,
  };

  for (const dim of ALL_EMOTIONAL_DIMENSIONS) {
    const rawDelta = target[dim] - current[dim];
    const clampedDelta = Math.max(-maxStep, Math.min(maxStep, rawDelta));
    next[dim] = clamp01(current[dim] + clampedDelta);
  }

  return next;
}

/**
 * Translates continuous emotional state + social context directly into Phases 86–90
 * facial expressions, body language posture, gesture, and eye gaze strength.
 */
export function mapEmotionalVectorToExpressionAndBody(
  vec: EmotionalStateVector,
  options?: {
    isTalking?: boolean;
    isGreeting?: boolean;
    isGivingDirections?: boolean;
    isConfused?: boolean;
    isWorking?: boolean;
  }
): EmotionalExpressionSync {
  const isTalking = Boolean(options?.isTalking);
  const isGreeting = Boolean(options?.isGreeting);
  const isGivingDirections = Boolean(options?.isGivingDirections);
  const isConfused = Boolean(options?.isConfused);
  const isWorking = Boolean(options?.isWorking);

  let dominantEmotion: NpcEmotionState = 'calm';
  let facialExpression: UnifiedFacialExpressionState = 'neutral';
  let bodyLanguage: BodyLanguageStateId = 'relaxed';
  let intensity01 = 0.35;

  if (vec.fear > 0.62) {
    dominantEmotion = 'worried';
    facialExpression = 'worried';
    bodyLanguage = 'nervous';
    intensity01 = vec.fear;
  } else if (vec.frustration > 0.58) {
    dominantEmotion = 'frustrated';
    facialExpression = vec.frustration > 0.78 ? 'angry' : 'disappointed';
    bodyLanguage = 'alert';
    intensity01 = vec.frustration;
  } else if (vec.fatigue > 0.68) {
    dominantEmotion = 'tired';
    facialExpression = 'tired';
    bodyLanguage = 'tired';
    intensity01 = vec.fatigue;
  } else if (vec.stress > 0.62) {
    dominantEmotion = 'worried';
    facialExpression = 'worried';
    bodyLanguage = 'nervous';
    intensity01 = vec.stress;
  } else if (isConfused) {
    dominantEmotion = 'curious';
    facialExpression = 'confused';
    bodyLanguage = 'curious';
    intensity01 = 0.65;
  } else if (vec.happiness > 0.74 && vec.confidence > 0.62) {
    dominantEmotion = 'excited';
    facialExpression = 'excited';
    bodyLanguage = 'confident';
    intensity01 = (vec.happiness + vec.confidence) * 0.5;
  } else if (vec.happiness > 0.6) {
    dominantEmotion = 'happy';
    facialExpression = 'happy';
    bodyLanguage = isTalking ? 'conversational' : 'relaxed';
    intensity01 = vec.happiness;
  } else if (vec.curiosity > 0.62) {
    dominantEmotion = 'curious';
    facialExpression = 'curious';
    bodyLanguage = 'curious';
    intensity01 = vec.curiosity;
  } else if (isWorking) {
    dominantEmotion = 'calm';
    facialExpression = 'concentrating';
    bodyLanguage = 'professional';
    intensity01 = 0.52;
  } else if (vec.confidence > 0.72) {
    dominantEmotion = 'calm';
    facialExpression = 'neutral';
    bodyLanguage = 'confident';
    intensity01 = vec.confidence;
  }

  if (isTalking && (facialExpression === 'neutral' || facialExpression === 'concentrating')) {
    facialExpression = 'talking';
    bodyLanguage = 'conversational';
  }

  let gesture: CharacterGestureId = 'none';
  if (isGivingDirections) {
    gesture = 'show_directions';
  } else if (isGreeting) {
    gesture = vec.trust > 0.55 ? 'wave' : 'greet';
  } else if (isConfused) {
    gesture = 'confused_shrug';
  } else if (isTalking) {
    gesture = vec.happiness > 0.68 ? 'explain' : 'agree_nod';
  }

  const eyeGazeStrength01 = clamp01(
    0.25 + vec.trust * 0.4 + vec.curiosity * 0.25 - vec.fear * 0.25 - vec.fatigue * 0.15
  );
  const headTiltDeg =
    facialExpression === 'curious' || facialExpression === 'confused'
      ? 5.5
      : facialExpression === 'happy' || facialExpression === 'excited'
        ? 2.0
        : facialExpression === 'tired'
          ? -3.5
          : 0;

  return {
    dominantEmotion,
    facialExpression,
    bodyLanguage,
    gesture,
    eyeGazeStrength01,
    headTiltDeg,
    intensity01: clamp01(intensity01),
  };
}

export class EmotionalSocialIntelligenceManager {
  private readonly emotions = new Map<string, EmotionalStateVector>();
  private readonly relationships = new Map<string, ExpandedRelationshipRecord>();
  private readonly groups = new Map<string, DynamicSocialGroup>();
  private readonly maxEmotionEntries = 400;
  private readonly maxRelationshipEntries = 600;
  private readonly maxGroups = 40;

  constructor() {
    this.seedCanonicalRelationships();
  }

  private seedCanonicalRelationships(): void {
    this.upsertRelationship('phoenix_carter', 'celeste_morgan', 'friendship', {
      familiarity: 94,
      trust: 95,
      respect: 96,
      rivalryScore: 0,
      lastInteractionHour: 12,
      historySummary: 'Trusted story partners across Vice Bay and Urbanverse Island.',
    });
  }

  public getOrCreateEmotion(npcId: string, seedBias = 0.5, gameHour = 12): EmotionalStateVector {
    let existing = this.emotions.get(npcId);
    if (!existing) {
      if (this.emotions.size >= this.maxEmotionEntries) {
        const oldestKey = this.emotions.keys().next().value;
        if (oldestKey) this.emotions.delete(oldestKey);
      }
      existing = createBaselineEmotionalVector(seedBias, gameHour);
      this.emotions.set(npcId, existing);
    }
    return existing;
  }

  public applyStimuli(
    npcId: string,
    stimuli: readonly SocialEventStimulusKind[],
    gameHour: number,
    options?: {
      seedBias?: number;
      baselineOverride?: EmotionalStateVector;
      sensitivity?: Partial<Record<EmotionalDimensionId, number>>;
      dtHours?: number;
    }
  ): EmotionalStateVector {
    const current = this.getOrCreateEmotion(npcId, options?.seedBias ?? 0.5, gameHour);
    const baseline =
      options?.baselineOverride ?? createBaselineEmotionalVector(options?.seedBias ?? 0.5, gameHour);
    const dtHours =
      options?.dtHours ?? Math.max(0.05, Math.min(8, Math.abs(gameHour - current.lastUpdatedHour)));
    const next = stepEmotionalStateVector(
      current,
      baseline,
      dtHours,
      stimuli,
      options?.sensitivity,
      gameHour
    );
    this.emotions.set(npcId, next);
    return next;
  }

  public evaluateSocialAwareness(
    ctx: SocialAwarenessContext,
    seedBias = 0.5,
    sensitivity?: Partial<Record<EmotionalDimensionId, number>>
  ): {
    stimuli: SocialEventStimulusKind[];
    emotion: EmotionalStateVector;
    expressionSync: EmotionalExpressionSync;
    lod: SocialLodTierInfo;
  } {
    const lod = resolveSocialLodTier(ctx.playerDistanceM);
    const stimuli: SocialEventStimulusKind[] = [];

    if (ctx.weather === 'storm') stimuli.push('weather_storm');
    else if (ctx.weather === 'rain' || ctx.weather === 'heavy_rain') stimuli.push('weather_rain');
    else if (ctx.weather === 'clear' || ctx.weather === 'sunset') stimuli.push('weather_sunny');

    if (ctx.familiarNearbyIds.length > 0) stimuli.push('familiar_sighting');
    if (ctx.nearbyNpcIds.length >= 2) stimuli.push('public_socializing');
    if (ctx.playerDistanceM < 12) {
      if (ctx.playerBehavior === 'reckless') stimuli.push('danger_nearby');
      else if (ctx.playerBehavior === 'interacting') stimuli.push('friendly_greeting');
    }
    if (ctx.recentEventSummary) stimuli.push('novel_event');

    const emotion = this.applyStimuli(ctx.npcId, stimuli, ctx.gameHour, {
      seedBias,
      sensitivity,
      dtHours: Math.max(0.04, lod.updateIntervalSec / 3600),
    });

    const expressionSync = mapEmotionalVectorToExpressionAndBody(emotion, {
      isTalking: ctx.playerBehavior === 'interacting',
      isGreeting: ctx.playerDistanceM < 6 && ctx.familiarNearbyIds.length > 0,
      isWorking: ctx.nearbyActivity === 'working',
    });

    return { stimuli, emotion, expressionSync, lod };
  }

  public upsertRelationship(
    actorA: string,
    actorB: string,
    kind: ExpandedRelationshipKind,
    patch: {
      familiarity?: number;
      trust?: number;
      respect?: number;
      rivalryScore?: number;
      interactionDelta?: number;
      lastInteractionHour: number;
      historySummary?: string;
    }
  ): ExpandedRelationshipRecord {
    const key = canonicalPairKey(actorA, actorB);
    const existing = this.relationships.get(key);
    if (!existing && this.relationships.size >= this.maxRelationshipEntries) {
      const oldestKey = this.relationships.keys().next().value;
      if (oldestKey && oldestKey !== canonicalPairKey('phoenix_carter', 'celeste_morgan')) {
        this.relationships.delete(oldestKey);
      }
    }
    const next: ExpandedRelationshipRecord = {
      relationshipId: key,
      actorA: existing?.actorA ?? actorA,
      actorB: existing?.actorB ?? actorB,
      kind: existing ? (patch.rivalryScore && patch.rivalryScore > 55 ? 'rivalry' : kind) : kind,
      familiarity: clamp100(patch.familiarity ?? existing?.familiarity ?? 10),
      trust: clamp100(patch.trust ?? existing?.trust ?? 50),
      respect: clamp100(patch.respect ?? existing?.respect ?? 50),
      rivalryScore: clamp100(patch.rivalryScore ?? existing?.rivalryScore ?? 0),
      interactionCount: (existing?.interactionCount ?? 0) + (patch.interactionDelta ?? 0),
      lastInteractionHour: patch.lastInteractionHour,
      historySummary: patch.historySummary ?? existing?.historySummary ?? 'Brief local encounter.',
    };
    this.relationships.set(key, next);
    return next;
  }

  public recordSocialOutcome(
    actorA: string,
    actorB: string,
    outcome: 'positive_chat' | 'helpful' | 'conflict' | 'work_collab' | 'family_time',
    gameHour: number,
    summary?: string
  ): ExpandedRelationshipRecord {
    const existing = this.getRelationship(actorA, actorB);
    const baseFam = existing?.familiarity ?? 8;
    const baseTrust = existing?.trust ?? 48;
    const baseRespect = existing?.respect ?? 50;
    const baseRivalry = existing?.rivalryScore ?? 0;

    switch (outcome) {
      case 'positive_chat':
        return this.upsertRelationship(actorA, actorB, existing?.kind ?? 'acquaintance', {
          familiarity: baseFam + 6,
          trust: baseTrust + 4,
          respect: baseRespect + 2,
          rivalryScore: Math.max(0, baseRivalry - 3),
          interactionDelta: 1,
          lastInteractionHour: gameHour,
          historySummary: summary ?? 'Friendly exchange in the neighborhood.',
        });
      case 'helpful':
        return this.upsertRelationship(actorA, actorB, existing?.kind ?? 'friendship', {
          familiarity: baseFam + 9,
          trust: baseTrust + 10,
          respect: baseRespect + 8,
          rivalryScore: Math.max(0, baseRivalry - 8),
          interactionDelta: 1,
          lastInteractionHour: gameHour,
          historySummary: summary ?? 'Offered practical assistance.',
        });
      case 'work_collab':
        return this.upsertRelationship(actorA, actorB, existing?.kind ?? 'workplace', {
          familiarity: baseFam + 5,
          trust: baseTrust + 4,
          respect: baseRespect + 7,
          rivalryScore: baseRivalry,
          interactionDelta: 1,
          lastInteractionHour: gameHour,
          historySummary: summary ?? 'Collaborated on shift tasks.',
        });
      case 'family_time':
        return this.upsertRelationship(actorA, actorB, 'family', {
          familiarity: Math.max(baseFam, 80) + 2,
          trust: Math.max(baseTrust, 75) + 3,
          respect: Math.max(baseRespect, 75) + 2,
          rivalryScore: Math.max(0, baseRivalry - 4),
          interactionDelta: 1,
          lastInteractionHour: gameHour,
          historySummary: summary ?? 'Spent time together as family.',
        });
      case 'conflict':
        return this.upsertRelationship(actorA, actorB, 'rivalry', {
          familiarity: baseFam + 4,
          trust: baseTrust - 12,
          respect: baseRespect - 9,
          rivalryScore: baseRivalry + 18,
          interactionDelta: 1,
          lastInteractionHour: gameHour,
          historySummary: summary ?? 'Tense disagreement.',
        });
    }
  }

  public getRelationship(actorA: string, actorB: string): ExpandedRelationshipRecord | null {
    return this.relationships.get(canonicalPairKey(actorA, actorB)) ?? null;
  }

  public formOrJoinGroup(
    kind: SocialGroupActivityKind,
    settlementId: string,
    centerX: number,
    centerZ: number,
    memberIds: string[],
    topic: string,
    gameHour: number,
    maxMembers = 5
  ): DynamicSocialGroup {
    for (const grp of this.groups.values()) {
      if (
        grp.settlementId === settlementId &&
        grp.kind === kind &&
        Math.hypot(grp.centerX - centerX, grp.centerZ - centerZ) < 10 &&
        grp.memberIds.length < grp.maxMembers
      ) {
        for (const id of memberIds) {
          if (!grp.memberIds.includes(id) && grp.memberIds.length < grp.maxMembers) {
            grp.memberIds.push(id);
          }
        }
        grp.lastActiveHour = gameHour;
        return grp;
      }
    }

    if (this.groups.size >= this.maxGroups) {
      const oldestId = this.groups.keys().next().value;
      if (oldestId) this.groups.delete(oldestId);
    }

    const groupId = `grp_${kind}_${settlementId}_${Math.round(gameHour * 100)}_${this.groups.size}`;
    const group: DynamicSocialGroup = {
      groupId,
      kind,
      settlementId,
      centerX,
      centerZ,
      memberIds: Array.from(new Set(memberIds)).slice(0, maxMembers),
      maxMembers,
      formedAtHour: gameHour,
      lastActiveHour: gameHour,
      topic,
    };
    this.groups.set(groupId, group);
    return group;
  }

  public leaveGroup(groupId: string, npcId: string): boolean {
    const grp = this.groups.get(groupId);
    if (!grp) return false;
    const before = grp.memberIds.length;
    grp.memberIds = grp.memberIds.filter((id) => id !== npcId);
    if (grp.memberIds.length < 2) {
      this.groups.delete(groupId);
    }
    return grp.memberIds.length !== before;
  }

  public pruneStaleGroups(currentGameHour: number, maxIdleHours = 1.5): number {
    let removed = 0;
    for (const [id, grp] of this.groups.entries()) {
      if (currentGameHour - grp.lastActiveHour > maxIdleHours || grp.memberIds.length < 2) {
        this.groups.delete(id);
        removed++;
      }
    }
    return removed;
  }

  public getActiveGroups(): DynamicSocialGroup[] {
    return Array.from(this.groups.values());
  }

  public getEmotionCount(): number {
    return this.emotions.size;
  }

  public getRelationshipCount(): number {
    return this.relationships.size;
  }

  public exportCompactSnapshot(maxRel = 250, maxEmo = 200): {
    emotions: Array<{ id: string; v: EmotionalStateVector }>;
    relationships: ExpandedRelationshipRecord[];
  } {
    const emotions: Array<{ id: string; v: EmotionalStateVector }> = [];
    for (const [id, v] of this.emotions.entries()) {
      emotions.push({ id, v });
      if (emotions.length >= maxEmo) break;
    }
    const relationships = Array.from(this.relationships.values()).slice(0, maxRel);
    return { emotions, relationships };
  }

  public importCompactSnapshot(snap?: {
    emotions?: Array<{ id: string; v: EmotionalStateVector }>;
    relationships?: ExpandedRelationshipRecord[];
  }): void {
    if (!snap) return;
    if (Array.isArray(snap.emotions)) {
      for (const item of snap.emotions.slice(0, this.maxEmotionEntries)) {
        if (item?.id && item.v) {
          this.emotions.set(item.id, item.v);
        }
      }
    }
    if (Array.isArray(snap.relationships)) {
      for (const rel of snap.relationships.slice(0, this.maxRelationshipEntries)) {
        if (rel?.relationshipId && rel.actorA && rel.actorB) {
          this.relationships.set(rel.relationshipId, rel);
        }
      }
    }
    this.seedCanonicalRelationships();
  }
}
