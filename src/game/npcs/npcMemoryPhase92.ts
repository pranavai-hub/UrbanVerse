import { ExpandedRelationshipRecord } from './emotionalSocialPhase91';

// ============================================================================
// PHASE 92 — ADVANCED NPC MEMORY & LONG-TERM RELATIONSHIP DEVELOPMENT
// Separates short-term working memory from bounded long-term episodic memory
// across 7 categories, protects story memories from eviction/decay, performs
// deduplication and relevance decay, recognizes returning actors, and exposes
// memory-driven dialogue cues with compact save/load persistence.
// ============================================================================

export type MemoryCategory =
  | 'personal'
  | 'social'
  | 'family'
  | 'workplace'
  | 'location'
  | 'player_interaction'
  | 'important_event';

export const ALL_MEMORY_CATEGORIES: readonly MemoryCategory[] = [
  'personal',
  'social',
  'family',
  'workplace',
  'location',
  'player_interaction',
  'important_event',
] as const;

export interface ShortTermMemoryItem {
  id: string;
  summary: string;
  associatedActorId: string | null;
  topic: string;
  timestampHour: number;
  salience01: number;
}

export interface LongTermMemoryRecord {
  id: string;
  dedupeKey: string;
  category: MemoryCategory;
  summary: string;
  timestampHour: number;
  relevance01: number; // decays over time unless protected
  importance01: number; // 0..1 base importance
  protectedStoryMemory: boolean;
  associatedActorId: string | null;
  locationId: string | null;
  recallCount: number;
}

export type RecognitionTier =
  | 'stranger'
  | 'new_acquaintance'
  | 'regular_customer'
  | 'colleague'
  | 'friend'
  | 'close_friend'
  | 'family'
  | 'rival'
  | 'canonical_partner';

export interface NpcRecognitionResult {
  tier: RecognitionTier;
  label: string;
  greetingTone: 'guarded' | 'polite' | 'warm' | 'familiar' | 'tense' | 'trusted';
  willingnessToHelp01: number;
  caution01: number;
  trustRecoveryRate: number;
  rememberedSummary: string | null;
}

interface NpcMemoryBucket {
  npcId: string;
  isNamedOrImportant: boolean;
  shortTerm: ShortTermMemoryItem[];
  longTerm: LongTermMemoryRecord[];
  lastAccessedHour: number;
}

export interface CompactMemorySaveSnapshot {
  version: 1;
  buckets: NpcMemoryBucket[];
}

const MAX_SHORT_TERM_PER_NPC = 12;
const MAX_LONG_TERM_NAMED = 18;
const MAX_LONG_TERM_ORDINARY = 5;
const MAX_ACTIVE_NPC_BUCKETS = 300;

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function resolveNpcRecognition(params: {
  speakerId: string;
  targetActorId: string;
  relationship: ExpandedRelationshipRecord | null;
  memories: readonly LongTermMemoryRecord[];
  isRegularCustomer?: boolean;
}): NpcRecognitionResult {
  const { speakerId, targetActorId, relationship, memories, isRegularCustomer } = params;

  const isCanonicalPair =
    (speakerId === 'phoenix_carter' && targetActorId === 'celeste_morgan') ||
    (speakerId === 'celeste_morgan' && targetActorId === 'phoenix_carter') ||
    (speakerId.toLowerCase().includes('celeste') && targetActorId === 'phoenix_carter');

  const topMem = memories
    .filter((m) => m.associatedActorId === targetActorId)
    .sort((a, b) => b.importance01 * b.relevance01 - a.importance01 * a.relevance01)[0];

  if (isCanonicalPair) {
    return {
      tier: 'canonical_partner',
      label: 'Trusted Partner',
      greetingTone: 'trusted',
      willingnessToHelp01: 0.98,
      caution01: 0.04,
      trustRecoveryRate: 1.8,
      rememberedSummary: topMem?.summary ?? 'Shared Urbanverse campaign journey.',
    };
  }

  if (!relationship || relationship.interactionCount === 0) {
    return {
      tier: 'stranger',
      label: 'New Face',
      greetingTone: 'polite',
      willingnessToHelp01: 0.52,
      caution01: 0.22,
      trustRecoveryRate: 1.0,
      rememberedSummary: topMem?.summary ?? null,
    };
  }

  if (relationship.kind === 'family') {
    return {
      tier: 'family',
      label: 'Family',
      greetingTone: 'trusted',
      willingnessToHelp01: 0.96,
      caution01: 0.05,
      trustRecoveryRate: 1.6,
      rememberedSummary: topMem?.summary ?? relationship.historySummary,
    };
  }

  if (relationship.rivalryScore >= 50 || relationship.kind === 'rivalry') {
    return {
      tier: 'rival',
      label: 'Strained History',
      greetingTone: 'tense',
      willingnessToHelp01: 0.22,
      caution01: 0.72,
      trustRecoveryRate: 0.45,
      rememberedSummary: topMem?.summary ?? relationship.historySummary,
    };
  }

  if (relationship.kind === 'workplace') {
    return {
      tier: 'colleague',
      label: 'Colleague',
      greetingTone: 'familiar',
      willingnessToHelp01: 0.8,
      caution01: 0.12,
      trustRecoveryRate: 1.2,
      rememberedSummary: topMem?.summary ?? relationship.historySummary,
    };
  }

  if (isRegularCustomer || relationship.kind === 'customer') {
    return {
      tier: 'regular_customer',
      label: 'Regular Customer',
      greetingTone: 'warm',
      willingnessToHelp01: 0.78,
      caution01: 0.12,
      trustRecoveryRate: 1.15,
      rememberedSummary: topMem?.summary ?? relationship.historySummary,
    };
  }

  if (relationship.familiarity >= 72 && relationship.trust >= 70) {
    return {
      tier: 'close_friend',
      label: 'Close Friend',
      greetingTone: 'trusted',
      willingnessToHelp01: 0.92,
      caution01: 0.06,
      trustRecoveryRate: 1.45,
      rememberedSummary: topMem?.summary ?? relationship.historySummary,
    };
  }

  if (relationship.familiarity >= 40) {
    return {
      tier: 'friend',
      label: 'Friend',
      greetingTone: 'warm',
      willingnessToHelp01: 0.78,
      caution01: 0.12,
      trustRecoveryRate: 1.2,
      rememberedSummary: topMem?.summary ?? relationship.historySummary,
    };
  }

  return {
    tier: 'new_acquaintance',
    label: 'Acquaintance',
    greetingTone: 'polite',
    willingnessToHelp01: 0.6,
    caution01: 0.18,
    trustRecoveryRate: 1.0,
    rememberedSummary: topMem?.summary ?? relationship.historySummary,
  };
}

export class NpcMemoryManager {
  private readonly buckets = new Map<string, NpcMemoryBucket>();
  private seq = 1;

  private getOrCreateBucket(
    npcId: string,
    isNamedOrImportant = false,
    gameHour = 12
  ): NpcMemoryBucket {
    let bucket = this.buckets.get(npcId);
    if (!bucket) {
      if (this.buckets.size >= MAX_ACTIVE_NPC_BUCKETS) {
        // Evict oldest ordinary bucket that has no protected story memory
        let evictKey: string | null = null;
        let oldest = Infinity;
        for (const [k, b] of this.buckets.entries()) {
          if (b.isNamedOrImportant) continue;
          if (b.longTerm.some((m) => m.protectedStoryMemory)) continue;
          if (b.lastAccessedHour < oldest) {
            oldest = b.lastAccessedHour;
            evictKey = k;
          }
        }
        if (evictKey) {
          this.buckets.delete(evictKey);
        } else {
          const fallbackKey = this.buckets.keys().next().value;
          if (fallbackKey) this.buckets.delete(fallbackKey);
        }
      }
      bucket = {
        npcId,
        isNamedOrImportant,
        shortTerm: [],
        longTerm: [],
        lastAccessedHour: gameHour,
      };
      this.buckets.set(npcId, bucket);
    } else if (isNamedOrImportant) {
      bucket.isNamedOrImportant = true;
    }
    bucket.lastAccessedHour = gameHour;
    return bucket;
  }

  public addShortTermMemory(
    npcId: string,
    item: {
      summary: string;
      associatedActorId?: string | null;
      topic: string;
      timestampHour: number;
      salience01?: number;
      isNamedOrImportant?: boolean;
    }
  ): ShortTermMemoryItem {
    const bucket = this.getOrCreateBucket(npcId, item.isNamedOrImportant, item.timestampHour);
    const entry: ShortTermMemoryItem = {
      id: `stm_${this.seq++}`,
      summary: item.summary.trim().slice(0, 140),
      associatedActorId: item.associatedActorId ?? null,
      topic: item.topic.slice(0, 48),
      timestampHour: item.timestampHour,
      salience01: clamp01(item.salience01 ?? 0.6),
    };
    bucket.shortTerm.push(entry);
    if (bucket.shortTerm.length > MAX_SHORT_TERM_PER_NPC) {
      bucket.shortTerm.splice(0, bucket.shortTerm.length - MAX_SHORT_TERM_PER_NPC);
    }
    return entry;
  }

  public recordLongTermMemory(
    npcId: string,
    input: {
      category: MemoryCategory;
      summary: string;
      timestampHour: number;
      importance01?: number;
      relevance01?: number;
      protectedStoryMemory?: boolean;
      associatedActorId?: string | null;
      locationId?: string | null;
      dedupeKey?: string;
      isNamedOrImportant?: boolean;
    }
  ): LongTermMemoryRecord {
    const bucket = this.getOrCreateBucket(npcId, input.isNamedOrImportant, input.timestampHour);
    const dedupeKey = (
      input.dedupeKey ??
      `${input.category}:${input.associatedActorId ?? 'world'}:${input.summary.toLowerCase().slice(0, 48)}`
    ).trim();

    const existing = bucket.longTerm.find((m) => m.dedupeKey === dedupeKey);
    if (existing) {
      existing.timestampHour = input.timestampHour;
      existing.summary = input.summary.trim().slice(0, 160);
      existing.relevance01 = clamp01(Math.max(existing.relevance01, input.relevance01 ?? 0.9));
      existing.importance01 = clamp01(Math.max(existing.importance01, input.importance01 ?? 0.6));
      existing.protectedStoryMemory =
        existing.protectedStoryMemory || Boolean(input.protectedStoryMemory);
      existing.recallCount += 1;
      return existing;
    }

    const record: LongTermMemoryRecord = {
      id: `ltm_${this.seq++}`,
      dedupeKey,
      category: input.category,
      summary: input.summary.trim().slice(0, 160),
      timestampHour: input.timestampHour,
      relevance01: clamp01(input.relevance01 ?? 0.85),
      importance01: clamp01(input.importance01 ?? 0.55),
      protectedStoryMemory: Boolean(input.protectedStoryMemory),
      associatedActorId: input.associatedActorId ?? null,
      locationId: input.locationId ?? null,
      recallCount: 0,
    };

    bucket.longTerm.push(record);
    this.enforceLongTermCap(bucket);
    return record;
  }

  private enforceLongTermCap(bucket: NpcMemoryBucket): void {
    const maxCap = bucket.isNamedOrImportant ? MAX_LONG_TERM_NAMED : MAX_LONG_TERM_ORDINARY;
    while (bucket.longTerm.length > maxCap) {
      // Never evict protected story memories if any non-protected entry exists
      let evictIndex = -1;
      let lowestScore = Infinity;
      for (let i = 0; i < bucket.longTerm.length; i++) {
        const m = bucket.longTerm[i];
        if (m.protectedStoryMemory) continue;
        const score = m.importance01 * 0.6 + m.relevance01 * 0.4;
        if (score < lowestScore) {
          lowestScore = score;
          evictIndex = i;
        }
      }
      if (evictIndex >= 0) {
        bucket.longTerm.splice(evictIndex, 1);
      } else {
        break;
      }
    }
  }

  public decayAndForget(currentGameHour: number, minRelevanceToKeep = 0.14): number {
    let forgotten = 0;
    for (const bucket of this.buckets.values()) {
      // Short-term working memory expires after ~6 in-game hours
      bucket.shortTerm = bucket.shortTerm.filter((s) => currentGameHour - s.timestampHour <= 6.0);

      // Long-term memory decays gently; protected story memories are immune
      const kept: LongTermMemoryRecord[] = [];
      for (const m of bucket.longTerm) {
        if (m.protectedStoryMemory) {
          m.relevance01 = Math.max(0.75, m.relevance01);
          kept.push(m);
          continue;
        }
        const ageHours = Math.max(0, currentGameHour - m.timestampHour);
        const decayFactor = Math.exp(-ageHours * (0.015 * (1.2 - m.importance01 * 0.6)));
        m.relevance01 = clamp01(m.relevance01 * decayFactor);
        if (m.relevance01 >= minRelevanceToKeep || m.importance01 >= 0.85) {
          kept.push(m);
        } else {
          forgotten++;
        }
      }
      bucket.longTerm = kept;
    }
    return forgotten;
  }

  public getShortTermMemories(npcId: string): ShortTermMemoryItem[] {
    return this.buckets.get(npcId)?.shortTerm.slice() ?? [];
  }

  public getLongTermMemories(
    npcId: string,
    filter?: { category?: MemoryCategory; associatedActorId?: string }
  ): LongTermMemoryRecord[] {
    const list = this.buckets.get(npcId)?.longTerm ?? [];
    return list
      .filter((m) => {
        if (filter?.category && m.category !== filter.category) return false;
        if (filter?.associatedActorId && m.associatedActorId !== filter.associatedActorId) {
          return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => b.importance01 * b.relevance01 - a.importance01 * a.relevance01);
  }

  public selectDialogueMemoryCue(
    npcId: string,
    targetActorId: string,
    excludedIds: ReadonlySet<string> = new Set()
  ): LongTermMemoryRecord | null {
    const candidates = this.getLongTermMemories(npcId, { associatedActorId: targetActorId }).filter(
      (m) => !excludedIds.has(m.id) && m.relevance01 >= 0.25
    );
    const chosen = candidates[0] ?? null;
    if (chosen) {
      chosen.recallCount += 1;
    }
    return chosen;
  }

  public getStats(): {
    activeNpcBuckets: number;
    totalShortTerm: number;
    totalLongTerm: number;
    protectedStoryCount: number;
  } {
    let totalShortTerm = 0;
    let totalLongTerm = 0;
    let protectedStoryCount = 0;
    for (const b of this.buckets.values()) {
      totalShortTerm += b.shortTerm.length;
      totalLongTerm += b.longTerm.length;
      for (const m of b.longTerm) {
        if (m.protectedStoryMemory) protectedStoryCount++;
      }
    }
    return {
      activeNpcBuckets: this.buckets.size,
      totalShortTerm,
      totalLongTerm,
      protectedStoryCount,
    };
  }

  public exportCompactSnapshot(maxBuckets = 220): CompactMemorySaveSnapshot {
    const sorted = Array.from(this.buckets.values())
      .sort((a, b) => Number(b.isNamedOrImportant) - Number(a.isNamedOrImportant) || b.lastAccessedHour - a.lastAccessedHour)
      .slice(0, maxBuckets);
    return {
      version: 1,
      buckets: sorted.map((b) => ({
        npcId: b.npcId,
        isNamedOrImportant: b.isNamedOrImportant,
        lastAccessedHour: b.lastAccessedHour,
        shortTerm: b.shortTerm.slice(-6),
        longTerm: b.longTerm.slice(0, b.isNamedOrImportant ? MAX_LONG_TERM_NAMED : MAX_LONG_TERM_ORDINARY),
      })),
    };
  }

  public importCompactSnapshot(snap: CompactMemorySaveSnapshot | null | undefined): boolean {
    if (!snap || snap.version !== 1 || !Array.isArray(snap.buckets)) return false;
    for (const b of snap.buckets.slice(0, MAX_ACTIVE_NPC_BUCKETS)) {
      if (!b?.npcId) continue;
      this.buckets.set(b.npcId, {
        npcId: b.npcId,
        isNamedOrImportant: Boolean(b.isNamedOrImportant),
        lastAccessedHour: Number.isFinite(b.lastAccessedHour) ? b.lastAccessedHour : 12,
        shortTerm: Array.isArray(b.shortTerm) ? b.shortTerm.slice(-MAX_SHORT_TERM_PER_NPC) : [],
        longTerm: Array.isArray(b.longTerm) ? b.longTerm.slice(0, MAX_LONG_TERM_NAMED) : [],
      });
    }
    return true;
  }
}
