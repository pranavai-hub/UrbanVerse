import { EmotionalDimensionId } from './emotionalSocialPhase91';

// ============================================================================
// PHASE 93 — ADVANCED NPC PERSONALITY, INDIVIDUALITY & UNIQUE BEHAVIOUR SYSTEM
// 10 bounded personality axes, individual preferences, 6 communication styles,
// flexible daily routine offsets, personal goals, deterministic seeded profiles
// for 600,000 identities (unique cast profiles preserved), emotion sensitivity
// modulation without overwriting core traits, and bounded long-term drift.
// ============================================================================

export type PersonalityAxisId =
  | 'confidence'
  | 'sociability'
  | 'patience'
  | 'curiosity'
  | 'friendliness'
  | 'cautiousness'
  | 'ambition'
  | 'humour'
  | 'creativity'
  | 'cooperation';

export const ALL_PERSONALITY_AXES: readonly PersonalityAxisId[] = [
  'confidence',
  'sociability',
  'patience',
  'curiosity',
  'friendliness',
  'cautiousness',
  'ambition',
  'humour',
  'creativity',
  'cooperation',
] as const;

export type CommunicationStyleId =
  | 'formal'
  | 'casual'
  | 'reserved'
  | 'humorous'
  | 'confident'
  | 'thoughtful';

export const ALL_COMMUNICATION_STYLES: readonly CommunicationStyleId[] = [
  'formal',
  'casual',
  'reserved',
  'humorous',
  'confident',
  'thoughtful',
] as const;

export interface PersonalityAxisVector {
  confidence: number;
  sociability: number;
  patience: number;
  curiosity: number;
  friendliness: number;
  cautiousness: number;
  ambition: number;
  humour: number;
  creativity: number;
  cooperation: number;
}

export interface NpcIndividualPreferences {
  favoriteActivities: string[];
  favoriteBusinesses: string[];
  favoriteMusic: string;
  favoriteLocations: string[];
  hobbies: string[];
  workStyle: 'focused' | 'collaborative' | 'independent' | 'steady';
  leisureStyle: 'social' | 'outdoor' | 'quiet' | 'cultural';
  socialStyle: 'group_oriented' | 'one_on_one' | 'observant';
}

export interface NpcFlexibleRoutineOffsets {
  wakeOffsetMin: number;
  commuteOffsetMin: number;
  breakOffsetMin: number;
  leisureDurationMin: number;
  preferredEveningZone: 'plaza' | 'cafe' | 'beach' | 'home' | 'gym' | 'market';
}

export interface NpcFullPersonalityProfile {
  npcId: string;
  isNamedHeroOrCast: boolean;
  axes: PersonalityAxisVector;
  baseAxes: PersonalityAxisVector;
  communicationStyle: CommunicationStyleId;
  preferences: NpcIndividualPreferences;
  personalGoal: string;
  routineOffsets: NpcFlexibleRoutineOffsets;
  driftApplied: Partial<Record<PersonalityAxisId, number>>;
}

const ACTIVITIES_POOL = [
  'coastal walk',
  'coffee meetup',
  'evening jog',
  'photography',
  'local market browsing',
  'waterfront reading',
  'live music night',
  'community workshop',
];
const BUSINESSES_POOL = [
  'Neon Bites Café',
  'Marina Pier Market',
  'Ocean Drive Diner',
  'Sunridge Roasters',
  'Metrovale Arcade',
  'Harbor Fresh Bakery',
  'Zenith Lake Books',
  'Vice Bay Fitness',
];
const MUSIC_POOL = [
  'synthwave',
  'coastal jazz',
  'indie acoustic',
  'lo-fi beats',
  'classic soul',
  'ambient electronic',
  'latin groove',
];
const LOCATIONS_POOL = [
  'Ocean Drive Promenade',
  'Marina Pier',
  'Zenith Lake Boardwalk',
  'Sunridge Overlook',
  'Silver Sands Beach',
  'Metrovale Central Plaza',
  'Evergreen Forest Trail',
  'Port Royale Harbor',
];
const HOBBIES_POOL = [
  'sketching',
  'cycling',
  'cooking',
  'gardening',
  'sailing',
  'woodworking',
  'astronomy',
  'chess',
];
const GOALS_POOL = [
  'build a reliable local reputation',
  'save for a coastal apartment upgrade',
  'finish a creative side project',
  'spend more evenings with family and friends',
  'advance into a senior role at work',
  'explore every district on Urbanverse Island',
  'start a small neighborhood venture',
  'keep a balanced, low-stress daily routine',
];

const MAX_LONG_TERM_DRIFT = 0.08;

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  return Math.imul(h, 0xc2b2ae35) >>> 0;
}

function rand01(seed: number, salt: number): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 0xffffffff;
}

function chooseCommunicationStyle(axes: PersonalityAxisVector, seed: number): CommunicationStyleId {
  if (axes.humour > 0.72) return 'humorous';
  if (axes.confidence > 0.76 && axes.sociability > 0.55) return 'confident';
  if (axes.sociability < 0.36 && axes.cautiousness > 0.58) return 'reserved';
  if (axes.curiosity > 0.68 && axes.patience > 0.62) return 'thoughtful';
  if (axes.ambition > 0.68 && axes.cautiousness > 0.55) return 'formal';
  return ALL_COMMUNICATION_STYLES[seed % ALL_COMMUNICATION_STYLES.length];
}

function makeNamedProfile(
  npcId: string,
  axes: PersonalityAxisVector,
  communicationStyle: CommunicationStyleId,
  preferences: NpcIndividualPreferences,
  personalGoal: string,
  routineOffsets: NpcFlexibleRoutineOffsets
): NpcFullPersonalityProfile {
  return {
    npcId,
    isNamedHeroOrCast: true,
    axes: { ...axes },
    baseAxes: { ...axes },
    communicationStyle,
    preferences,
    personalGoal,
    routineOffsets,
    driftApplied: {},
  };
}

export function deriveSeededPersonalityProfile(
  npcId: string,
  occupation = 'Resident',
  settlementId = 'vice_bay_city'
): NpcFullPersonalityProfile {
  const lower = npcId.toLowerCase();
  if (lower === 'phoenix_carter') {
    return makeNamedProfile(
      'phoenix_carter',
      {
        confidence: 0.82,
        sociability: 0.68,
        patience: 0.66,
        curiosity: 0.84,
        friendliness: 0.74,
        cautiousness: 0.52,
        ambition: 0.85,
        humour: 0.6,
        creativity: 0.7,
        cooperation: 0.76,
      },
      'confident',
      {
        favoriteActivities: ['coastal walk', 'evening jog'],
        favoriteBusinesses: ['Neon Bites Café', 'Marina Pier Market'],
        favoriteMusic: 'synthwave',
        favoriteLocations: ['Ocean Drive Promenade', 'Marina Pier'],
        hobbies: ['cycling', 'photography'],
        workStyle: 'focused',
        leisureStyle: 'outdoor',
        socialStyle: 'one_on_one',
      },
      'chart a trustworthy future across Urbanverse Island alongside Celeste',
      {
        wakeOffsetMin: -15,
        commuteOffsetMin: -10,
        breakOffsetMin: 0,
        leisureDurationMin: 75,
        preferredEveningZone: 'beach',
      }
    );
  }

  if (lower === 'celeste_morgan') {
    return makeNamedProfile(
      'celeste_morgan',
      {
        confidence: 0.78,
        sociability: 0.72,
        patience: 0.82,
        curiosity: 0.88,
        friendliness: 0.8,
        cautiousness: 0.64,
        ambition: 0.76,
        humour: 0.64,
        creativity: 0.82,
        cooperation: 0.88,
      },
      'thoughtful',
      {
        favoriteActivities: ['waterfront reading', 'coffee meetup'],
        favoriteBusinesses: ['Neon Bites Café', 'Zenith Lake Books'],
        favoriteMusic: 'coastal jazz',
        favoriteLocations: ['Marina Pier', 'Zenith Lake Boardwalk'],
        hobbies: ['sketching', 'astronomy'],
        workStyle: 'collaborative',
        leisureStyle: 'cultural',
        socialStyle: 'one_on_one',
      },
      'keep communications sharp and uncover the full story behind Vice Bay',
      {
        wakeOffsetMin: -25,
        commuteOffsetMin: -5,
        breakOffsetMin: 15,
        leisureDurationMin: 90,
        preferredEveningZone: 'cafe',
      }
    );
  }

  const seed = hashSeed(`${npcId}:${occupation}:${settlementId}`);
  const axes: PersonalityAxisVector = {
    confidence: clamp01(0.2 + rand01(seed, 1) * 0.7),
    sociability: clamp01(0.18 + rand01(seed, 2) * 0.74),
    patience: clamp01(0.22 + rand01(seed, 3) * 0.68),
    curiosity: clamp01(0.2 + rand01(seed, 4) * 0.72),
    friendliness: clamp01(0.25 + rand01(seed, 5) * 0.68),
    cautiousness: clamp01(0.2 + rand01(seed, 6) * 0.7),
    ambition: clamp01(0.2 + rand01(seed, 7) * 0.72),
    humour: clamp01(0.15 + rand01(seed, 8) * 0.75),
    creativity: clamp01(0.18 + rand01(seed, 9) * 0.72),
    cooperation: clamp01(0.24 + rand01(seed, 10) * 0.68),
  };

  // Gentle occupation modulation without stereotyping into clones
  const occLower = occupation.toLowerCase();
  if (occLower.includes('police') || occLower.includes('security')) {
    axes.cautiousness = clamp01(axes.cautiousness + 0.14);
    axes.confidence = clamp01(axes.confidence + 0.08);
  } else if (occLower.includes('doctor') || occLower.includes('nurse') || occLower.includes('medical')) {
    axes.patience = clamp01(axes.patience + 0.12);
    axes.cooperation = clamp01(axes.cooperation + 0.1);
  } else if (occLower.includes('artist') || occLower.includes('design')) {
    axes.creativity = clamp01(axes.creativity + 0.15);
  }

  const pick = (pool: string[], salt: number) =>
    pool[Math.floor(rand01(seed, salt) * pool.length) % pool.length];

  const eveningZones: NpcFlexibleRoutineOffsets['preferredEveningZone'][] = [
    'plaza',
    'cafe',
    'beach',
    'home',
    'gym',
    'market',
  ];

  return {
    npcId,
    isNamedHeroOrCast: false,
    axes,
    baseAxes: { ...axes },
    communicationStyle: chooseCommunicationStyle(axes, seed),
    preferences: {
      favoriteActivities: [pick(ACTIVITIES_POOL, 20), pick(ACTIVITIES_POOL, 21)],
      favoriteBusinesses: [pick(BUSINESSES_POOL, 22), pick(BUSINESSES_POOL, 23)],
      favoriteMusic: pick(MUSIC_POOL, 24),
      favoriteLocations: [pick(LOCATIONS_POOL, 25), pick(LOCATIONS_POOL, 26)],
      hobbies: [pick(HOBBIES_POOL, 27), pick(HOBBIES_POOL, 28)],
      workStyle: axes.cooperation > 0.62 ? 'collaborative' : axes.ambition > 0.65 ? 'focused' : axes.cautiousness > 0.6 ? 'steady' : 'independent',
      leisureStyle: axes.sociability > 0.64 ? 'social' : axes.creativity > 0.64 ? 'cultural' : axes.confidence > 0.58 ? 'outdoor' : 'quiet',
      socialStyle: axes.sociability > 0.68 ? 'group_oriented' : axes.sociability < 0.38 ? 'observant' : 'one_on_one',
    },
    personalGoal: pick(GOALS_POOL, 31),
    routineOffsets: {
      wakeOffsetMin: Math.round((rand01(seed, 40) - 0.5) * 90),
      commuteOffsetMin: Math.round((rand01(seed, 41) - 0.5) * 50),
      breakOffsetMin: Math.round((rand01(seed, 42) - 0.5) * 40),
      leisureDurationMin: 35 + Math.round(rand01(seed, 43) * 85),
      preferredEveningZone: eveningZones[seed % eveningZones.length],
    },
    driftApplied: {},
  };
}

/**
 * Computes emotional sensitivity multipliers from core personality axes.
 * Emotions fluctuate normally while core personality remains stable.
 */
export function computeEmotionSensitivityFromPersonality(
  profile: NpcFullPersonalityProfile
): Partial<Record<EmotionalDimensionId, number>> {
  const a = profile.axes;
  return {
    happiness: 0.75 + a.friendliness * 0.45,
    stress: 1.25 - a.patience * 0.45,
    trust: 0.7 + a.cooperation * 0.45 - a.cautiousness * 0.15,
    fear: 0.65 + a.cautiousness * 0.55 - a.confidence * 0.25,
    curiosity: 0.7 + a.curiosity * 0.6,
    frustration: 1.25 - a.patience * 0.5,
    confidence: 0.8 + a.confidence * 0.35,
    fatigue: 1.0,
  };
}

function lowercaseLead(text: string): string {
  if (!text) return text;
  if (/^I(?:\s|['’]|$)/.test(text)) return text;
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

export function applyStyleFraming(
  baseText: string,
  style: CommunicationStyleId,
  variantIndex = 0
): string {
  const clean = baseText.trim();
  const lead = lowercaseLead(clean);
  switch (style) {
    case 'formal':
      return variantIndex % 2 === 0 ? `Certainly — ${clean}` : `I'd be glad to note: ${clean}`;
    case 'casual':
      return variantIndex % 2 === 0 ? `Yeah, ${lead}` : `Hey, ${clean}`;
    case 'reserved':
      return clean.length > 96 ? `${clean.slice(0, 93).trim()}...` : clean;
    case 'humorous':
      return variantIndex % 2 === 0 ? `${clean} Better than my usual coffee luck, anyway.` : `${clean} No extra charge for the local wisdom.`;
    case 'confident':
      return variantIndex % 2 === 0 ? `Count on it: ${clean}` : `Simple as that — ${clean}`;
    case 'thoughtful':
      return variantIndex % 2 === 0 ? `Come to think of it, ${lead}` : `From what I've noticed, ${lead}`;
  }
}

export class NpcPersonalityRegistry {
  private readonly overrides = new Map<string, NpcFullPersonalityProfile>();
  private readonly maxOverrides = 350;

  public getProfile(
    npcId: string,
    occupation = 'Resident',
    settlementId = 'vice_bay_city'
  ): NpcFullPersonalityProfile {
    const existing = this.overrides.get(npcId);
    if (existing) return existing;
    return deriveSeededPersonalityProfile(npcId, occupation, settlementId);
  }

  /**
   * Applies a tiny bounded long-term drift (clamped to ±MAX_LONG_TERM_DRIFT around base)
   * only when life events warrant gradual personal change.
   */
  public applyLongTermPersonalityShift(
    npcId: string,
    axis: PersonalityAxisId,
    delta: number,
    occupation = 'Resident',
    settlementId = 'vice_bay_city'
  ): NpcFullPersonalityProfile {
    const profile = this.getProfile(npcId, occupation, settlementId);
    const currentDrift = profile.driftApplied[axis] ?? 0;
    const nextDrift = Math.max(-MAX_LONG_TERM_DRIFT, Math.min(MAX_LONG_TERM_DRIFT, currentDrift + delta));
    const cloned: NpcFullPersonalityProfile = {
      ...profile,
      axes: { ...profile.axes, [axis]: clamp01(profile.baseAxes[axis] + nextDrift) },
      baseAxes: { ...profile.baseAxes },
      driftApplied: { ...profile.driftApplied, [axis]: nextDrift },
    };

    if (!this.overrides.has(npcId) && this.overrides.size >= this.maxOverrides) {
      const oldest = this.overrides.keys().next().value;
      if (oldest) this.overrides.delete(oldest);
    }
    this.overrides.set(npcId, cloned);
    return cloned;
  }

  public getPersistedOverrideCount(): number {
    return this.overrides.size;
  }

  public exportCompactDrifts(): Array<{
    npcId: string;
    driftApplied: Partial<Record<PersonalityAxisId, number>>;
  }> {
    return Array.from(this.overrides.values())
      .filter((p) => Object.keys(p.driftApplied).length > 0)
      .slice(0, 250)
      .map((p) => ({
        npcId: p.npcId,
        driftApplied: p.driftApplied,
      }));
  }

  public importCompactDrifts(
    entries?: Array<{
      npcId: string;
      driftApplied: Partial<Record<PersonalityAxisId, number>>;
    }>
  ): void {
    if (!Array.isArray(entries)) return;
    for (const item of entries.slice(0, 250)) {
      if (!item?.npcId || !item.driftApplied) continue;
      for (const [axis, delta] of Object.entries(item.driftApplied)) {
        if (ALL_PERSONALITY_AXES.includes(axis as PersonalityAxisId) && typeof delta === 'number') {
          this.applyLongTermPersonalityShift(item.npcId, axis as PersonalityAxisId, delta);
        }
      }
    }
  }
}
