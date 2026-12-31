import { WeatherState } from '../../types/game';
import { FacialExpressionState } from '../characters/humanoidAnimations';
import { NPCOccupationCategory } from './UniqueNPCRegistry';
import {
  FullWorldNpcIdentity,
  WorldPopulation600kDatabase,
  SETTLEMENT_POPULATION_PROFILES,
} from './worldPopulation600k';
import { DailyActivityType } from './npcDailyLifeSimulator';
import { NAMED_STORY_CAST } from './PopulationSimulator';

// ============================================================================
// PHASE 39 — COMPLETE NPC SOCIAL INTERACTION AND BEHAVIOUR SYSTEM
// Multi-trait individual personalities, sparse persistent relationship graph,
// lightweight restrained emotional states, local deterministic dialogue engine
// with anti-repetition memory, NPC-to-NPC & NPC-to-player interactions, small
// social groups, crowd personal-space steering, and full preservation of
// Phoenix Carter, Celeste Morgan, and established story cast continuity.
// ============================================================================

export type PersonalityTraitId =
  | 'friendly'
  | 'quiet'
  | 'social'
  | 'reserved'
  | 'curious'
  | 'confident'
  | 'helpful'
  | 'serious'
  | 'patient'
  | 'impatient'
  | 'professional'
  | 'humorous';

export const ALL_PERSONALITY_TRAITS: PersonalityTraitId[] = [
  'friendly',
  'quiet',
  'social',
  'reserved',
  'curious',
  'confident',
  'helpful',
  'serious',
  'patient',
  'impatient',
  'professional',
  'humorous',
];

export type SocialRelationshipCategory =
  | 'family'
  | 'friend'
  | 'colleague'
  | 'neighbour'
  | 'business_partner'
  | 'acquaintance'
  | 'professional_contact';

export type NpcEmotionState =
  | 'happy'
  | 'calm'
  | 'worried'
  | 'tired'
  | 'surprised'
  | 'frustrated'
  | 'curious'
  | 'excited';

export const ALL_EMOTION_STATES: NpcEmotionState[] = [
  'happy',
  'calm',
  'worried',
  'tired',
  'surprised',
  'frustrated',
  'curious',
  'excited',
];

export type SocialInteractionKind =
  | 'greeting'
  | 'talking'
  | 'casual_conversation'
  | 'asking_question'
  | 'giving_directions'
  | 'helping'
  | 'discussing_work'
  | 'meeting_friends'
  | 'eating_together'
  | 'waiting_together'
  | 'group_conversation'
  | 'saying_goodbye';

export type SocialGroupKind =
  | 'park_friends'
  | 'family_outing'
  | 'work_break'
  | 'shop_queue'
  | 'cafe_chat'
  | 'tourist_group'
  | 'campus_group'
  | 'plaza_gathering';

export interface NpcPersonalityProfile {
  primary: PersonalityTraitId;
  secondary: PersonalityTraitId;
  tertiary: PersonalityTraitId;
  sociability01: number;
  patience01: number;
  warmth01: number;
  personalSpaceMeters: number;
}

export interface SocialRelationshipRecord {
  relationshipId: string;
  actorA: string; // npcId or 'phoenix_carter' / 'celeste_morgan'
  actorB: string;
  category: SocialRelationshipCategory;
  familiarity: number; // 0..100
  trust: number; // 0..100
  interactionCount: number;
  lastInteractionHour: number;
  recentNotes: string[]; // bounded to 6 compact entries
}

export interface NpcEmotionRecord {
  npcId: string;
  state: NpcEmotionState;
  intensity01: number;
  lastTransitionHour: number;
  facialExpression: FacialExpressionState;
  gestureHint: 'none' | 'wave' | 'nod' | 'shrug' | 'point' | 'step_aside';
}

export interface SocialConversationResult {
  conversationId: string;
  speakerId: string;
  speakerName: string; // Displayed ONLY during active interaction, never permanent HUD
  listenerId: string;
  interactionKind: SocialInteractionKind;
  topic: string;
  greetingLine: string;
  bodyLine: string;
  closingLine: string;
  emotion: NpcEmotionState;
  facialExpression: FacialExpressionState;
  dialogueSource: 'local_deterministic_dialogue';
  relationshipUpdated: SocialRelationshipRecord;
}

export interface SocialGroupInstance {
  groupId: string;
  kind: SocialGroupKind;
  centerX: number;
  centerZ: number;
  memberIds: string[];
  formedAtHour: number;
  maxMembers: number;
  activeTopic: string;
}

export interface SocialMemoryEntry {
  memoryId: string;
  actorId: string;
  otherActorId: string;
  kind: 'conversation' | 'friendship' | 'assistance' | 'service' | 'story_milestone';
  summary: string;
  gameHour: number;
}

export interface CompactSocialSaveSnapshot {
  relationships: SocialRelationshipRecord[];
  memories: SocialMemoryEntry[];
}

// ============================================================================
// 1. MULTI-TRAIT PERSONALITY GENERATOR (NO SINGLE-LABEL STEREOTYPING)
// ============================================================================

const TRAIT_CONFLICTS: Array<[PersonalityTraitId, PersonalityTraitId]> = [
  ['quiet', 'social'],
  ['reserved', 'social'],
  ['patient', 'impatient'],
  ['serious', 'humorous'],
];

function traitsConflict(a: PersonalityTraitId, b: PersonalityTraitId): boolean {
  if (a === b) return true;
  return TRAIT_CONFLICTS.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function deriveNpcPersonalityProfile(npcId: string, numericSeed = 0): NpcPersonalityProfile {
  const h = hashStr(`${npcId}:${numericSeed}`);
  const primary = ALL_PERSONALITY_TRAITS[h % ALL_PERSONALITY_TRAITS.length];

  let secIdx = (h >>> 5) % ALL_PERSONALITY_TRAITS.length;
  let secondary = ALL_PERSONALITY_TRAITS[secIdx];
  while (traitsConflict(primary, secondary)) {
    secIdx = (secIdx + 1) % ALL_PERSONALITY_TRAITS.length;
    secondary = ALL_PERSONALITY_TRAITS[secIdx];
  }

  let terIdx = (h >>> 11) % ALL_PERSONALITY_TRAITS.length;
  let tertiary = ALL_PERSONALITY_TRAITS[terIdx];
  while (traitsConflict(primary, tertiary) || traitsConflict(secondary, tertiary)) {
    terIdx = (terIdx + 1) % ALL_PERSONALITY_TRAITS.length;
    tertiary = ALL_PERSONALITY_TRAITS[terIdx];
  }

  const traits = [primary, secondary, tertiary];
  const has = (t: PersonalityTraitId) => traits.includes(t);

  const sociability01 = Math.max(
    0.15,
    Math.min(
      0.95,
      0.5 +
        (has('social') ? 0.25 : 0) +
        (has('friendly') ? 0.15 : 0) +
        (has('confident') ? 0.1 : 0) -
        (has('quiet') ? 0.25 : 0) -
        (has('reserved') ? 0.2 : 0)
    )
  );
  const patience01 = Math.max(
    0.15,
    Math.min(0.95, 0.55 + (has('patient') ? 0.3 : 0) + (has('helpful') ? 0.1 : 0) - (has('impatient') ? 0.35 : 0))
  );
  const warmth01 = Math.max(
    0.15,
    Math.min(
      0.95,
      0.5 +
        (has('friendly') ? 0.25 : 0) +
        (has('helpful') ? 0.18 : 0) +
        (has('humorous') ? 0.12 : 0) -
        (has('serious') ? 0.18 : 0)
    )
  );
  const personalSpaceMeters = Number((1.15 - sociability01 * 0.28 + (has('reserved') ? 0.22 : 0)).toFixed(2));

  return {
    primary,
    secondary,
    tertiary,
    sociability01: Number(sociability01.toFixed(2)),
    patience01: Number(patience01.toFixed(2)),
    warmth01: Number(warmth01.toFixed(2)),
    personalSpaceMeters,
  };
}

export function mapEmotionToFacialExpression(emotion: NpcEmotionState): FacialExpressionState {
  switch (emotion) {
    case 'happy':
    case 'excited':
      return 'happy';
    case 'worried':
    case 'tired':
      return 'concerned';
    case 'frustrated':
      return 'serious';
    case 'surprised':
      return 'surprised';
    case 'curious':
      return 'talking';
    case 'calm':
    default:
      return 'neutral';
  }
}

// ============================================================================
// 2. LOCAL DETERMINISTIC DIALOGUE BANK (EXPLICITLY LOCAL — NO FAKE AI)
// ============================================================================

const GREETINGS_BY_TRAIT: Record<PersonalityTraitId, string[]> = {
  friendly: ['Hey there, hope your day is going smoothly!', 'Good to see a friendly face around here.'],
  quiet: ['Oh—hello.', 'Afternoon. Quiet stretch of the street today.'],
  social: ['Hey! Always great bumping into someone new in town.', 'What a lively day out here—how are things?'],
  reserved: ['Hello there.', 'Good day. Just passing through.'],
  curious: ['Hi there—exploring the neighborhood too?', 'Hello! Notice anything interesting down the avenue?'],
  confident: ['Good day. Everything is moving right on schedule.', 'Hey there—great pace around the district today.'],
  helpful: ['Hello! Let me know if you need directions or local tips.', 'Hi there—can I help you find a stop or shop?'],
  serious: ['Good day.', 'Hello. Keeping an eye on the clock today.'],
  patient: ['Hello there, take your time.', 'Good afternoon—no rush at all on this street.'],
  impatient: ['Hi—sorry, bit of a tight schedule right now.', 'Quick hello, I have to catch the next light.'],
  professional: ['Good afternoon. Hope business is treating you well.', 'Hello—pleasure to cross paths today.'],
  humorous: ['Hey! Beat the traffic today, or did the traffic beat you?', 'Hello there—two coffees in and still smiling.'],
};

const PROFESSION_LINES: Record<NPCOccupationCategory, string[]> = {
  office_worker: [
    'Just wrapping up quarterly reports back at the office tower.',
    'The morning commute into downtown was smoother than usual today.',
    'Grabbing a quick breath of fresh air before my afternoon briefing.',
  ],
  shopkeeper_owner: [
    'Fresh stock just came in at the shop—feel free to stop by anytime.',
    'Afternoon foot traffic has been steady along the retail strip.',
    'Always good to keep the window displays tidy before evening.',
  ],
  restaurant_cafe: [
    'We just pulled a fresh batch from the kitchen and espresso bar.',
    'Dinner rush starts picking up around six, so we are prepping tables early.',
    'If you are looking for a warm meal, the bistro patio is open.',
  ],
  police_security: [
    'Everything along this corridor is calm and pedestrian crossings are clear.',
    'Doing a standard foot patrol round near the plaza and transit stops.',
    'Stay safe out there and watch the main intersection during rush hour.',
  ],
  medical_emergency: [
    'Just coming off a shift check-in at the clinic—stay hydrated today.',
    'Our triage desk is running smoothly across the district this afternoon.',
    'Always glad to see folks taking a walk and pacing themselves.',
  ],
  teacher_student: [
    'Heading between lectures and study sessions over at the campus.',
    'We had a great civic architecture discussion in class this morning.',
    'The library courtyard is the best spot to catch up on reading.',
  ],
  construction_industrial: [
    'Safety checks and material deliveries are right on target at the yard.',
    'Heavy freight trucks stick to the industrial corridor so residential lanes stay clear.',
    'Long shift on site today, looking forward to a quiet evening.',
  ],
  driver_transit: [
    'Buses and shuttles are keeping tight headways across the island loops.',
    'If you are heading out of town, check the central bus terminal board.',
    'Traffic signals are flowing cleanly along the main avenue right now.',
  ],
  architect_engineer: [
    'Been reviewing bridge spans and coastal drainage plans all morning.',
    'UrbanVerse mixes historic waterfront blocks with modern transit corridors nicely.',
    'Always fascinating seeing how pedestrians actually use a plaza after it opens.',
  ],
  farmer_rural: [
    'The valley fields are looking strong after the morning irrigation run.',
    'Bringing fresh produce crates toward the village market before dusk.',
    'Country roads are peaceful once you get past the highway interchange.',
  ],
  port_airport: [
    'Passenger ferries and terminal gates are keeping steady turnaround times.',
    'Lots of travelers arriving through the hub with connections to the beaches.',
    'Ground operations run around the clock between the runway and harbor quays.',
  ],
  entertainment_hospitality: [
    'Evening guests are already checking in and the promenade lights up soon.',
    'If you have time, the attractions and amphitheatre are lively tonight.',
    'We love welcoming both locals and island visitors to the resort.',
  ],
  tourist_visitor: [
    'First time visiting this part of the island—the coastline views are unforgettable.',
    'Trying to fit in the waterfront promenade, local cafés, and a ferry ride today.',
    'Everyone around here has been genuinely welcoming with directions.',
  ],
};

const CLOSING_LINES: string[] = [
  'Take care out there!',
  'Good chatting with you—have a great rest of your day.',
  'See you around the neighborhood.',
  'Safe travels around UrbanVerse!',
];

// ============================================================================
// 3. SPARSE SOCIAL INTERACTION, MEMORY, GROUP & CROWD ENGINE
// ============================================================================

export class NpcSocialInteractionSystem {
  private readonly relationships = new Map<string, SocialRelationshipRecord>();
  private readonly emotions = new Map<string, NpcEmotionRecord>();
  private readonly memories = new Map<string, SocialMemoryEntry[]>();
  private readonly activeGroups = new Map<string, SocialGroupInstance>();
  private readonly lastSpokenLineByPair = new Map<string, string>();
  private readonly conversationCooldownUntilHour = new Map<string, number>();
  private conversationSeq = 1;

  constructor() {
    this.seedCanonicalStoryRelationships();
  }

  private canonicalPairKey(a: string, b: string): string {
    return a < b ? `${a}::${b}` : `${b}::${a}`;
  }

  /**
   * Preserves Phoenix Carter, Celeste Morgan, and established named cast ties
   * without rewriting or contradicting campaign history.
   */
  private seedCanonicalStoryRelationships(): void {
    const seedTie = (
      actorA: string,
      actorB: string,
      category: SocialRelationshipCategory,
      familiarity: number,
      trust: number,
      note: string
    ) => {
      const key = this.canonicalPairKey(actorA, actorB);
      this.relationships.set(key, {
        relationshipId: `rel_${key}`,
        actorA,
        actorB,
        category,
        familiarity,
        trust,
        interactionCount: 3,
        lastInteractionHour: 12,
        recentNotes: [note],
      });
    };

    seedTie(
      'phoenix_carter',
      'celeste_morgan',
      'family',
      92,
      95,
      'Established romantic & architectural partner in Vice Bay.'
    );
    if (NAMED_STORY_CAST.length >= 3) {
      for (let i = 2; i < Math.min(NAMED_STORY_CAST.length, 6); i++) {
        const cast = NAMED_STORY_CAST[i];
        seedTie(
          'phoenix_carter',
          cast.id,
          i % 2 === 0 ? 'friend' : 'professional_contact',
          68,
          70,
          `Established story acquaintance (${cast.roleTitle}).`
        );
      }
    }
  }

  public getRelationship(actorA: string, actorB: string): SocialRelationshipRecord | undefined {
    return this.relationships.get(this.canonicalPairKey(actorA, actorB));
  }

  public getOrCreateRelationship(
    actorA: string,
    actorB: string,
    defaultCategory: SocialRelationshipCategory = 'acquaintance',
    gameHour = 12
  ): SocialRelationshipRecord {
    const key = this.canonicalPairKey(actorA, actorB);
    let rec = this.relationships.get(key);
    if (!rec) {
      const initialFam =
        defaultCategory === 'family'
          ? 80
          : defaultCategory === 'friend'
          ? 60
          : defaultCategory === 'colleague' || defaultCategory === 'neighbour'
          ? 42
          : defaultCategory === 'business_partner'
          ? 48
          : 15;
      const initialTrust = Math.max(10, Math.min(95, initialFam - 4));
      rec = {
        relationshipId: `rel_${key}`,
        actorA: actorA < actorB ? actorA : actorB,
        actorB: actorA < actorB ? actorB : actorA,
        category: defaultCategory,
        familiarity: initialFam,
        trust: initialTrust,
        interactionCount: 0,
        lastInteractionHour: gameHour,
        recentNotes: [],
      };
      this.relationships.set(key, rec);
    }
    return rec;
  }

  public getEmotionState(npcId: string): NpcEmotionRecord {
    let rec = this.emotions.get(npcId);
    if (!rec) {
      rec = {
        npcId,
        state: 'calm',
        intensity01: 0.4,
        lastTransitionHour: -999,
        facialExpression: 'neutral',
        gestureHint: 'none',
      };
      this.emotions.set(npcId, rec);
    }
    return rec;
  }

  /**
   * Restrained emotional transitions with cooldown so NPCs do not jitter emotions every second.
   */
  public evaluateContextualEmotion(
    npcId: string,
    context: {
      gameHour: number;
      weather: WeatherState;
      activity?: DailyActivityType;
      nearbyCrowdCount?: number;
      walkwayBlocked?: boolean;
      familiarNearby?: boolean;
    }
  ): NpcEmotionRecord {
    const rec = this.getEmotionState(npcId);
    const hoursSince = Math.abs(context.gameHour - rec.lastTransitionHour);
    // Respect 0.25h cooldown unless walkway blocked or familiar greeting overrides mildly
    if (hoursSince < 0.25 && !context.walkwayBlocked && !context.familiarNearby) {
      return rec;
    }

    const personality = deriveNpcPersonalityProfile(npcId);
    let nextState: NpcEmotionState = 'calm';
    let gesture: NpcEmotionRecord['gestureHint'] = 'none';

    if (context.familiarNearby) {
      nextState = personality.warmth01 > 0.65 ? 'excited' : 'happy';
      gesture = 'wave';
    } else if (context.walkwayBlocked) {
      nextState = personality.patience01 < 0.4 ? 'frustrated' : 'surprised';
      gesture = 'step_aside';
    } else if (context.weather === 'storm' || context.weather === 'heavy_rain') {
      nextState = 'worried';
      gesture = 'none';
    } else if (context.gameHour >= 22.5 || context.gameHour < 5.5 || context.activity === 'sleeping') {
      nextState = 'tired';
      gesture = 'none';
    } else if ((context.nearbyCrowdCount ?? 0) >= 8 && personality.patience01 < 0.45) {
      nextState = 'frustrated';
      gesture = 'shrug';
    } else if (context.activity === 'recreation' || context.activity === 'dining_out' || context.activity === 'socializing') {
      nextState = 'happy';
      gesture = 'nod';
    } else if (personality.primary === 'curious') {
      nextState = 'curious';
      gesture = 'nod';
    }

    rec.state = nextState;
    rec.facialExpression = mapEmotionToFacialExpression(nextState);
    rec.gestureHint = gesture;
    rec.lastTransitionHour = context.gameHour;
    rec.intensity01 = nextState === 'calm' ? 0.35 : 0.65;
    return rec;
  }

  public canConverseNow(actorA: string, actorB: string, gameHour: number): boolean {
    const key = this.canonicalPairKey(actorA, actorB);
    const until = this.conversationCooldownUntilHour.get(key) ?? -999;
    return gameHour >= until || gameHour < until - 12; // handle midnight wrap
  }

  /**
   * Executes a local, personality- & context-aware conversation (NPC-to-Player or NPC-to-NPC),
   * preventing repetitive loops and updating sparse relationships & bounded social memory.
   */
  public conductConversation(
    speaker: FullWorldNpcIdentity,
    listenerId: string,
    context: {
      gameHour: number;
      weather: WeatherState;
      interactionKind?: SocialInteractionKind;
      relationshipCategoryHint?: SocialRelationshipCategory;
      activity?: DailyActivityType;
      askingDirectionsTo?: string;
    }
  ): SocialConversationResult {
    const personality = deriveNpcPersonalityProfile(speaker.id, speaker.numericId);
    const rel = this.getOrCreateRelationship(
      speaker.id,
      listenerId,
      context.relationshipCategoryHint ??
        (speaker.householdId && listenerId !== 'phoenix_carter' ? 'neighbour' : 'acquaintance'),
      context.gameHour
    );

    const emotionRec = this.evaluateContextualEmotion(speaker.id, {
      gameHour: context.gameHour,
      weather: context.weather,
      activity: context.activity,
      familiarNearby: rel.familiarity >= 45,
    });

    const kind: SocialInteractionKind =
      context.interactionKind ??
      (context.askingDirectionsTo
        ? 'giving_directions'
        : rel.familiarity >= 55
        ? 'meeting_friends'
        : rel.category === 'colleague'
        ? 'discussing_work'
        : 'casual_conversation');

    const pairKey = this.canonicalPairKey(speaker.id, listenerId);
    const lastLine = this.lastSpokenLineByPair.get(pairKey);

    const greetPool = GREETINGS_BY_TRAIT[personality.primary];
    const greetingLine =
      rel.interactionCount > 0
        ? `Good to see you again! ${greetPool[(rel.interactionCount + speaker.numericId) % greetPool.length]}`
        : greetPool[speaker.numericId % greetPool.length];

    const profPool = PROFESSION_LINES[speaker.category] ?? PROFESSION_LINES.office_worker;
    let bodyLine: string;
    let topic: string;

    if (context.askingDirectionsTo) {
      topic = 'directions';
      bodyLine = `To reach ${context.askingDirectionsTo}, follow the main boulevard to the nearest transit stop or check your GPS route.`;
    } else if (context.weather === 'storm' || context.weather === 'heavy_rain') {
      topic = 'weather';
      bodyLine = `Heavy rain rolling through ${
        SETTLEMENT_POPULATION_PROFILES.find((s) => s.settlementId === speaker.workSettlementId)?.name ?? 'town'
      }—most folks are ducking into cafés or covered bus stops.`;
    } else {
      topic = `occupation_${speaker.category}`;
      let idx = (speaker.numericId + rel.interactionCount) % profPool.length;
      bodyLine = profPool[idx];
      // Anti-repetition guard: advance line if identical to the last spoken line for this pair
      if (bodyLine === lastLine && profPool.length > 1) {
        bodyLine = profPool[(idx + 1) % profPool.length];
      }
    }

    const closingLine = CLOSING_LINES[(speaker.numericId + rel.interactionCount) % CLOSING_LINES.length];
    this.lastSpokenLineByPair.set(pairKey, bodyLine);

    // Update relationship familiarity, trust, and bounded history
    const deltaFam = personality.warmth01 >= 0.55 ? 6 : 3;
    rel.familiarity = Math.min(100, rel.familiarity + deltaFam);
    rel.trust = Math.min(100, rel.trust + Math.max(1, Math.floor(deltaFam * 0.7)));
    rel.interactionCount += 1;
    rel.lastInteractionHour = Number(context.gameHour.toFixed(2));
    if (rel.category === 'acquaintance' && rel.familiarity >= 55) {
      rel.category = 'friend';
    }
    rel.recentNotes.push(`${kind}:${topic}@${rel.lastInteractionHour}h`);
    if (rel.recentNotes.length > 6) rel.recentNotes.shift();

    // Set mild conversation cooldown (15 game minutes) so NPCs don't spam loops
    this.conversationCooldownUntilHour.set(pairKey, context.gameHour + 0.25);

    this.recordMemory(speaker.id, {
      memoryId: `mem_${this.conversationSeq}`,
      actorId: speaker.id,
      otherActorId: listenerId,
      kind: context.askingDirectionsTo ? 'assistance' : rel.category === 'friend' ? 'friendship' : 'conversation',
      summary: `${kind} (${topic}) with ${listenerId}`,
      gameHour: rel.lastInteractionHour,
    });

    const convId = `conv_${this.conversationSeq++}`;
    return {
      conversationId: convId,
      speakerId: speaker.id,
      speakerName: speaker.displayName,
      listenerId,
      interactionKind: kind,
      topic,
      greetingLine,
      bodyLine,
      closingLine,
      emotion: emotionRec.state,
      facialExpression: emotionRec.facialExpression,
      dialogueSource: 'local_deterministic_dialogue',
      relationshipUpdated: { ...rel, recentNotes: [...rel.recentNotes] },
    };
  }

  public recordMemory(actorId: string, entry: SocialMemoryEntry): void {
    const arr = this.memories.get(actorId) ?? [];
    arr.push(entry);
    // Keep memory compact (max 12 relevant entries per actor)
    if (arr.length > 12) arr.shift();
    this.memories.set(actorId, arr);
  }

  public getMemoriesFor(actorId: string): SocialMemoryEntry[] {
    return [...(this.memories.get(actorId) ?? [])];
  }

  // ============================================================================
  // 4. SMALL SOCIAL GROUPS & CROWD PERSONAL-SPACE STEERING
  // ============================================================================

  public formSocialGroup(
    kind: SocialGroupKind,
    centerX: number,
    centerZ: number,
    memberIds: string[],
    gameHour: number,
    maxMembers = 5
  ): SocialGroupInstance {
    const groupId = `grp_${kind}_${Math.round(centerX)}_${Math.round(centerZ)}_${this.activeGroups.size + 1}`;
    const boundedMembers = Array.from(new Set(memberIds)).slice(0, maxMembers);
    const group: SocialGroupInstance = {
      groupId,
      kind,
      centerX,
      centerZ,
      memberIds: boundedMembers,
      formedAtHour: gameHour,
      maxMembers,
      activeTopic: kind.replace(/_/g, ' '),
    };
    this.activeGroups.set(groupId, group);
    return group;
  }

  public dissolveGroup(groupId: string): boolean {
    return this.activeGroups.delete(groupId);
  }

  public dissolveStaleGroups(currentHour: number, maxDurationHours = 1.5): number {
    let removed = 0;
    for (const [id, grp] of this.activeGroups.entries()) {
      const elapsed = ((currentHour - grp.formedAtHour) + 24) % 24;
      if (elapsed >= maxDurationHours || grp.memberIds.length < 2) {
        this.activeGroups.delete(id);
        removed++;
      }
    }
    return removed;
  }

  public getActiveGroups(): SocialGroupInstance[] {
    return Array.from(this.activeGroups.values());
  }

  /**
   * Computes smooth personal-space separation & queue ordering offset so NPCs never
   * stand inside one another or permanently block sidewalks.
   */
  public computePersonalSpaceSeparation(
    selfId: string,
    selfPos: { x: number; z: number },
    neighbors: Array<{ id: string; x: number; z: number }>
  ): { pushX: number; pushZ: number; crowded: boolean; yieldToWalkway: boolean } {
    const profile = deriveNpcPersonalityProfile(selfId);
    const minDist = profile.personalSpaceMeters;
    let pushX = 0;
    let pushZ = 0;
    let closeCount = 0;

    for (const n of neighbors) {
      if (n.id === selfId) continue;
      const dx = selfPos.x - n.x;
      const dz = selfPos.z - n.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist) {
        closeCount++;
        const safeDist = Math.max(0.05, dist);
        const strength = (minDist - dist) / minDist;
        // Deterministic tie-breaker if two positions overlap identically
        const nx = dist < 0.05 ? (selfId < n.id ? 1 : -1) : dx / safeDist;
        const nz = dist < 0.05 ? 0 : dz / safeDist;
        pushX += nx * strength * 0.85;
        pushZ += nz * strength * 0.85;
      }
    }

    const mag = Math.hypot(pushX, pushZ);
    if (mag > 1.2) {
      pushX = (pushX / mag) * 1.2;
      pushZ = (pushZ / mag) * 1.2;
    }

    return {
      pushX: Number(pushX.toFixed(3)),
      pushZ: Number(pushZ.toFixed(3)),
      crowded: closeCount >= 3,
      yieldToWalkway: closeCount >= 1,
    };
  }

  /**
   * Evaluates context-aware NPC-to-NPC pairing among nearby streamed NPCs
   * without running O(N^2) checks across the 600,000 population.
   */
  public stepLocalSocialInteractions(
    population: WorldPopulation600kDatabase,
    nearbyIndices: number[],
    gameHour: number,
    weather: WeatherState
  ): SocialConversationResult[] {
    const results: SocialConversationResult[] = [];
    const cap = Math.min(nearbyIndices.length, 16);
    const busy = new Set<number>();

    for (let i = 0; i < cap; i++) {
      const idxA = nearbyIndices[i];
      if (busy.has(idxA)) continue;
      for (let j = i + 1; j < cap; j++) {
        const idxB = nearbyIndices[j];
        if (busy.has(idxB)) continue;
        const dist = Math.hypot(
          population.posX[idxA] - population.posX[idxB],
          population.posZ[idxA] - population.posZ[idxB]
        );
        if (dist > 4.5) continue;

        const idA = population.getNpcId(idxA);
        const idB = population.getNpcId(idxB);
        if (!this.canConverseNow(idA, idB, gameHour)) continue;

        const fullA = population.hydrateFullIdentity(idxA);
        const sameWorkplace = population.workplaceIdx[idxA] === population.workplaceIdx[idxB];
        const sameHousehold =
          population.householdNum[idxA] > 0 &&
          population.householdNum[idxA] === population.householdNum[idxB];
        const hint: SocialRelationshipCategory = sameHousehold
          ? 'family'
          : sameWorkplace
          ? 'colleague'
          : 'acquaintance';

        const conv = this.conductConversation(fullA, idB, {
          gameHour,
          weather,
          relationshipCategoryHint: hint,
        });
        results.push(conv);
        busy.add(idxA);
        busy.add(idxB);
        break;
      }
      if (results.length >= 4) break;
    }

    this.dissolveStaleGroups(gameHour);
    return results;
  }

  public getRelationshipCount(): number {
    return this.relationships.size;
  }

  public exportCompactSnapshot(maxRelationships = 250): CompactSocialSaveSnapshot {
    const relationships = Array.from(this.relationships.values()).slice(0, maxRelationships);
    const memories: SocialMemoryEntry[] = [];
    for (const list of this.memories.values()) {
      for (const m of list) {
        memories.push(m);
        if (memories.length >= 300) break;
      }
      if (memories.length >= 300) break;
    }
    return { relationships, memories };
  }

  public importCompactSnapshot(snapshot: CompactSocialSaveSnapshot): void {
    if (!snapshot) return;
    for (const rel of snapshot.relationships ?? []) {
      if (rel && rel.actorA && rel.actorB) {
        this.relationships.set(this.canonicalPairKey(rel.actorA, rel.actorB), {
          ...rel,
          recentNotes: Array.isArray(rel.recentNotes) ? rel.recentNotes.slice(-6) : [],
        });
      }
    }
    for (const mem of snapshot.memories ?? []) {
      if (mem && mem.actorId) {
        this.recordMemory(mem.actorId, mem);
      }
    }
  }
}
