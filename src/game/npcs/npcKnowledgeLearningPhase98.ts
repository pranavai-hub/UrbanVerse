// ============================================================================
// PHASE 98 — ADVANCED NPC KNOWLEDGE, LEARNING & INFORMATION-SHARING SYSTEM
// 8 knowledge domains, 5 accuracy/verification states with source tracking &
// confidence scores, gradual occupational/local learning, social-edge rumour
// propagation (trust + cautiousness filtering), outdated-info correction,
// honest "I don't know" dialogue gating, and bounded compact persistence.
// ============================================================================

export type KnowledgeDomainId =
  | 'personal'
  | 'occupational'
  | 'local_area'
  | 'social'
  | 'experience'
  | 'interests'
  | 'skills'
  | 'world_info';

export const ALL_KNOWLEDGE_DOMAINS: readonly KnowledgeDomainId[] = [
  'personal',
  'occupational',
  'local_area',
  'social',
  'experience',
  'interests',
  'skills',
  'world_info',
] as const;

export type KnowledgeAccuracyKind =
  | 'verified'
  | 'personal_observation'
  | 'unconfirmed'
  | 'outdated'
  | 'incorrect';

export interface KnowledgeFactRecord {
  factId: string;
  domain: KnowledgeDomainId;
  topicKey: string;
  statement: string;
  accuracy: KnowledgeAccuracyKind;
  confidence01: number; // 0..1
  sourceActorId: string; // 'self' | npcId | 'world_broadcast'
  learnedAtHour: number;
  lastVerifiedHour: number;
  settlementId: string;
}

export interface OccupationalSkillState {
  occupation: string;
  proficiency01: number; // 0..1 gradual growth
  experienceHours: number;
}

interface NpcKnowledgeBucket {
  npcId: string;
  isImportant: boolean;
  facts: KnowledgeFactRecord[];
  skills: OccupationalSkillState[];
  lastUpdatedHour: number;
}

export interface CompactKnowledgeSaveSnapshot {
  version: 1;
  buckets: NpcKnowledgeBucket[];
}

const MAX_KNOWLEDGE_BUCKETS = 320;
const MAX_FACTS_IMPORTANT = 24;
const MAX_FACTS_ORDINARY = 6;

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export class NpcKnowledgeNetwork {
  private readonly buckets = new Map<string, NpcKnowledgeBucket>();
  private seq = 1;

  private getOrCreateBucket(
    npcId: string,
    isImportant = false,
    gameHour = 12
  ): NpcKnowledgeBucket {
    let b = this.buckets.get(npcId);
    if (!b) {
      if (this.buckets.size >= MAX_KNOWLEDGE_BUCKETS) {
        let evictKey: string | null = null;
        let oldest = Infinity;
        for (const [k, candidate] of this.buckets.entries()) {
          if (candidate.isImportant) continue;
          if (candidate.lastUpdatedHour < oldest) {
            oldest = candidate.lastUpdatedHour;
            evictKey = k;
          }
        }
        if (evictKey) this.buckets.delete(evictKey);
      }
      b = {
        npcId,
        isImportant,
        facts: [],
        skills: [],
        lastUpdatedHour: gameHour,
      };
      this.buckets.set(npcId, b);
    } else if (isImportant) {
      b.isImportant = true;
    }
    b.lastUpdatedHour = gameHour;
    return b;
  }

  public learnFact(
    npcId: string,
    input: {
      domain: KnowledgeDomainId;
      topicKey: string;
      statement: string;
      accuracy: KnowledgeAccuracyKind;
      confidence01: number;
      sourceActorId: string;
      gameHour: number;
      settlementId: string;
      isImportant?: boolean;
    }
  ): KnowledgeFactRecord {
    const b = this.getOrCreateBucket(npcId, input.isImportant, input.gameHour);
    const normalizedTopic = input.topicKey.trim().toLowerCase().slice(0, 64);
    const existing = b.facts.find((f) => f.topicKey === normalizedTopic);

    if (existing) {
      // Newer verified evidence supersedes outdated or lower-confidence rumour
      const supersedes =
        (input.accuracy === 'verified' && existing.accuracy !== 'verified') ||
        (input.confidence01 >= existing.confidence01 && input.gameHour >= existing.lastVerifiedHour);

      if (supersedes) {
        existing.statement = input.statement.trim().slice(0, 160);
        existing.accuracy = input.accuracy;
        existing.confidence01 = clamp01(input.confidence01);
        existing.sourceActorId = input.sourceActorId;
        existing.lastVerifiedHour = input.gameHour;
        existing.settlementId = input.settlementId;
      } else {
        existing.confidence01 = clamp01(existing.confidence01 * 0.9 + input.confidence01 * 0.1);
      }
      return existing;
    }

    const fact: KnowledgeFactRecord = {
      factId: `kf_${this.seq++}`,
      domain: input.domain,
      topicKey: normalizedTopic,
      statement: input.statement.trim().slice(0, 160),
      accuracy: input.accuracy,
      confidence01: clamp01(input.confidence01),
      sourceActorId: input.sourceActorId,
      learnedAtHour: input.gameHour,
      lastVerifiedHour: input.gameHour,
      settlementId: input.settlementId,
    };
    b.facts.push(fact);

    const cap = b.isImportant ? MAX_FACTS_IMPORTANT : MAX_FACTS_ORDINARY;
    if (b.facts.length > cap) {
      b.facts.sort((a, c) => c.confidence01 - a.confidence01);
      b.facts.length = cap;
    }
    return fact;
  }

  public markTopicOutdated(npcId: string, topicKey: string): boolean {
    const b = this.buckets.get(npcId);
    if (!b) return false;
    const f = b.facts.find((x) => x.topicKey === topicKey.trim().toLowerCase());
    if (!f) return false;
    f.accuracy = 'outdated';
    f.confidence01 = clamp01(f.confidence01 * 0.45);
    return true;
  }

  /**
   * Gradually transfers knowledge between two connected NPCs.
   * Confidence degrades slightly on secondhand transmission and respects listener cautiousness.
   */
  public shareKnowledge(params: {
    fromNpcId: string;
    toNpcId: string;
    topicKey: string;
    trustBetween01: number; // 0..1
    listenerCautiousness01: number; // 0..1
    gameHour: number;
  }): { shared: boolean; fact: KnowledgeFactRecord | null; reason: string } {
    const srcBucket = this.buckets.get(params.fromNpcId);
    const fact = srcBucket?.facts.find(
      (f) => f.topicKey === params.topicKey.trim().toLowerCase()
    );
    if (!fact) {
      return { shared: false, fact: null, reason: 'sender_does_not_know_topic' };
    }
    if (fact.accuracy === 'incorrect' && params.listenerCautiousness01 > 0.72) {
      return { shared: false, fact: null, reason: 'listener_skeptical_of_unreliable_claim' };
    }
    const trustFactor = 0.45 + clamp01(params.trustBetween01) * 0.5;
    const skepticismPenalty = clamp01(params.listenerCautiousness01) * 0.18;
    const receivedConfidence = clamp01(fact.confidence01 * trustFactor - skepticismPenalty);
    const receivedAccuracy: KnowledgeAccuracyKind =
      fact.accuracy === 'verified' && params.trustBetween01 >= 0.7
        ? 'verified'
        : fact.accuracy === 'outdated'
          ? 'outdated'
          : 'unconfirmed';

    const learned = this.learnFact(params.toNpcId, {
      domain: fact.domain,
      topicKey: fact.topicKey,
      statement: fact.statement,
      accuracy: receivedAccuracy,
      confidence01: receivedConfidence,
      sourceActorId: params.fromNpcId,
      gameHour: params.gameHour,
      settlementId: fact.settlementId,
    });
    return { shared: true, fact: learned, reason: 'shared_via_social_edge' };
  }

  public advanceOccupationalLearning(
    npcId: string,
    occupation: string,
    shiftHours: number,
    gameHour: number
  ): OccupationalSkillState {
    const b = this.getOrCreateBucket(npcId, false, gameHour);
    const safeHours = Math.max(0, Math.min(24, shiftHours));
    let skill = b.skills.find((s) => s.occupation === occupation);
    if (!skill) {
      skill = { occupation, proficiency01: 0.25, experienceHours: 0 };
      b.skills.push(skill);
    }
    // Asymptotic gradual skill growth (never jumps to 1.0 instantly)
    skill.experienceHours = Number((skill.experienceHours + safeHours).toFixed(2));
    skill.proficiency01 = Number(
      clamp01(skill.proficiency01 + (1 - skill.proficiency01) * safeHours * 0.012).toFixed(3)
    );
    return { ...skill };
  }

  public applyWorldEventUpdate(params: {
    affectedNpcIds: readonly string[];
    topicKey: string;
    statement: string;
    settlementId: string;
    gameHour: number;
    supersedesPrevious?: boolean;
  }): number {
    let updated = 0;
    for (const id of params.affectedNpcIds) {
      if (params.supersedesPrevious) {
        this.markTopicOutdated(id, params.topicKey);
      }
      this.learnFact(id, {
        domain: 'world_info',
        topicKey: params.topicKey,
        statement: params.statement,
        accuracy: 'verified',
        confidence01: 0.9,
        sourceActorId: 'world_broadcast',
        gameHour: params.gameHour,
        settlementId: params.settlementId,
      });
      updated++;
    }
    return updated;
  }

  /**
   * Answers a topic query strictly from what this NPC plausibly knows.
   * Never hallucinates knowledge the NPC hasn't learned.
   */
  public answerFromKnowledge(
    npcId: string,
    topicKey: string
  ): { knows: boolean; reply: string; accuracy: KnowledgeAccuracyKind | null; confidence01: number } {
    const b = this.buckets.get(npcId);
    const fact = b?.facts.find((f) => f.topicKey === topicKey.trim().toLowerCase());
    if (!fact) {
      return {
        knows: false,
        reply: "I haven't heard anything reliable about that myself, so I'd rather not guess.",
        accuracy: null,
        confidence01: 0,
      };
    }
    if (fact.accuracy === 'outdated') {
      return {
        knows: true,
        reply: `My information might be outdated, though I heard: ${fact.statement}`,
        accuracy: 'outdated',
        confidence01: fact.confidence01,
      };
    }
    if (fact.accuracy === 'unconfirmed') {
      return {
        knows: true,
        reply: `I can't confirm this for certain, but word around town is: ${fact.statement}`,
        accuracy: 'unconfirmed',
        confidence01: fact.confidence01,
      };
    }
    return {
      knows: true,
      reply: fact.statement,
      accuracy: fact.accuracy,
      confidence01: fact.confidence01,
    };
  }

  public getFacts(npcId: string): KnowledgeFactRecord[] {
    return this.buckets.get(npcId)?.facts.slice() ?? [];
  }

  public getStats(): { activeNpcProfiles: number; totalFacts: number; verifiedFacts: number } {
    let totalFacts = 0;
    let verifiedFacts = 0;
    for (const b of this.buckets.values()) {
      totalFacts += b.facts.length;
      for (const f of b.facts) {
        if (f.accuracy === 'verified') verifiedFacts++;
      }
    }
    return { activeNpcProfiles: this.buckets.size, totalFacts, verifiedFacts };
  }

  public exportCompactSnapshot(maxBuckets = 220): CompactKnowledgeSaveSnapshot {
    const sorted = Array.from(this.buckets.values())
      .sort((a, b) => Number(b.isImportant) - Number(a.isImportant) || b.lastUpdatedHour - a.lastUpdatedHour)
      .slice(0, maxBuckets);
    return { version: 1, buckets: sorted };
  }

  public importCompactSnapshot(snap: CompactKnowledgeSaveSnapshot | null | undefined): boolean {
    if (!snap || snap.version !== 1 || !Array.isArray(snap.buckets)) return false;
    for (const b of snap.buckets.slice(0, MAX_KNOWLEDGE_BUCKETS)) {
      if (!b || typeof b.npcId !== 'string' || !b.npcId) continue;
      const cleanFacts = Array.isArray(b.facts)
        ? b.facts
            .filter(
              (f): f is KnowledgeFactRecord =>
                Boolean(f) &&
                typeof f.topicKey === 'string' &&
                f.topicKey.trim().length > 0 &&
                typeof f.statement === 'string' &&
                f.statement.trim().length > 0
            )
            .slice(0, MAX_FACTS_IMPORTANT)
            .map((f) => {
              const match = typeof f.factId === 'string' ? /^kf_(\d+)$/.exec(f.factId) : null;
              if (match) {
                const n = Number(match[1]);
                if (Number.isFinite(n) && n >= this.seq) this.seq = n + 1;
              }
              return {
                ...f,
                topicKey: f.topicKey.trim().toLowerCase().slice(0, 64),
                confidence01: clamp01(f.confidence01),
              };
            })
        : [];
      this.buckets.set(b.npcId, {
        npcId: b.npcId,
        isImportant: Boolean(b.isImportant),
        facts: cleanFacts,
        skills: Array.isArray(b.skills)
          ? b.skills.filter((s) => Boolean(s) && typeof s.occupation === 'string').slice(0, 6)
          : [],
        lastUpdatedHour: Number.isFinite(b.lastUpdatedHour) ? b.lastUpdatedHour : 12,
      });
    }
    return true;
  }
}
