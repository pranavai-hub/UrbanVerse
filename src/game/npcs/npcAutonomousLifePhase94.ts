import { WeatherState } from '../../types/game';
import { EmotionalStateVector } from './emotionalSocialPhase91';
import { NpcFullPersonalityProfile } from './npcPersonalityPhase93';

// ============================================================================
// PHASE 94 — ADVANCED NPC INTELLIGENCE, DECISION-MAKING & AUTONOMOUS LIFE
// Utility-based autonomous decision engine balancing 7 simulated needs, goals,
// personality, emotions, memories, weather, location, and world events with
// dynamic replanning/fallbacks, NPC-to-NPC autonomous coordination, lightweight
// economy transaction anti-duplication, and 3-tier LOD stepping budgets.
// ============================================================================

export type NpcNeedId =
  | 'rest'
  | 'food'
  | 'social'
  | 'work'
  | 'recreation'
  | 'safety'
  | 'travel';

export const ALL_NPC_NEEDS: readonly NpcNeedId[] = [
  'rest',
  'food',
  'social',
  'work',
  'recreation',
  'safety',
  'travel',
] as const;

export interface NpcNeedState {
  rest: number; // 0 = exhausted, 1 = rested
  food: number; // 0 = hungry, 1 = fed
  social: number; // 0 = lonely, 1 = socially fulfilled
  work: number; // 0 = duty urgent, 1 = shift satisfied
  recreation: number; // 0 = bored, 1 = entertained
  safety: number; // 0 = exposed/unsafe, 1 = safe
  travel: number; // 0 = needs commute/errand, 1 = arrived
}

export type AutonomousActionKind =
  | 'sleep_or_rest'
  | 'eat_meal'
  | 'socialize'
  | 'perform_work'
  | 'recreate_leisure'
  | 'seek_shelter'
  | 'commute_travel'
  | 'shop_errand';

export interface WorldEventNotice {
  eventId: string;
  title: string;
  settlementId: string;
  x: number;
  z: number;
  radiusM: number;
  severity: 'info' | 'advisory' | 'urgent';
  kind: 'weather' | 'festival' | 'traffic' | 'safety' | 'business';
  expiresAtHour: number;
}

export interface AutonomousDecisionContext {
  npcId: string;
  settlementId: string;
  x: number;
  z: number;
  gameHour: number;
  weather: WeatherState;
  availableFunds: number;
  needs: NpcNeedState;
  personality: NpcFullPersonalityProfile;
  emotion: EmotionalStateVector;
  nearbyFamiliarCount: number;
  blockedActions?: readonly AutonomousActionKind[];
  hasWorkplaceShiftNow?: boolean;
  worldEvents?: readonly WorldEventNotice[];
}

export interface AutonomousDecisionResult {
  chosenAction: AutonomousActionKind;
  utilityScore: number;
  reason: string;
  fallbackUsed: boolean;
  relevantEventId: string | null;
  scoredCandidates: Array<{ action: AutonomousActionKind; score: number }>;
}

export type AutonomousLodTier = 'near_full' | 'medium_simplified' | 'distant_statistical';

export interface EconomyVisitEvent {
  txKey: string;
  npcId: string;
  businessName: string;
  amount: number;
  gameHour: number;
}

export interface AutonomousTickMetrics {
  nearUpdated: number;
  mediumUpdated: number;
  distantStatisticalCount: number;
  replansTriggered: number;
  economyEventsRecorded: number;
  lastStepMs: number;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function createInitialNpcNeeds(gameHour = 12): NpcNeedState {
  const h = ((gameHour % 24) + 24) % 24;
  return {
    rest: h >= 22 || h < 6 ? 0.35 : 0.78,
    food: Math.abs(h - 12.5) < 1.5 || Math.abs(h - 18.5) < 1.5 ? 0.42 : 0.72,
    social: 0.62,
    work: h >= 8.5 && h < 17 ? 0.34 : 0.85,
    recreation: 0.64,
    safety: 0.9,
    travel: 0.78,
  };
}

export function stepNpcNeeds(
  needs: NpcNeedState,
  currentAction: AutonomousActionKind,
  dtHours: number,
  weather: WeatherState
): NpcNeedState {
  const dt = Math.max(0, Math.min(12, dtHours));
  const next: NpcNeedState = {
    rest: clamp01(needs.rest - dt * 0.045),
    food: clamp01(needs.food - dt * 0.065),
    social: clamp01(needs.social - dt * 0.04),
    work: clamp01(needs.work - dt * 0.05),
    recreation: clamp01(needs.recreation - dt * 0.045),
    safety: clamp01(
      needs.safety + (weather === 'storm' ? -dt * 0.18 : dt * 0.08)
    ),
    travel: clamp01(needs.travel - dt * 0.02),
  };

  switch (currentAction) {
    case 'sleep_or_rest':
      next.rest = clamp01(next.rest + dt * 0.32);
      next.safety = clamp01(next.safety + dt * 0.15);
      break;
    case 'eat_meal':
      next.food = clamp01(next.food + dt * 0.45);
      next.rest = clamp01(next.rest + dt * 0.04);
      break;
    case 'socialize':
      next.social = clamp01(next.social + dt * 0.38);
      next.recreation = clamp01(next.recreation + dt * 0.16);
      break;
    case 'perform_work':
      next.work = clamp01(next.work + dt * 0.34);
      next.recreation = clamp01(next.recreation - dt * 0.04);
      break;
    case 'recreate_leisure':
      next.recreation = clamp01(next.recreation + dt * 0.38);
      next.rest = clamp01(next.rest + dt * 0.06);
      break;
    case 'seek_shelter':
      next.safety = clamp01(next.safety + dt * 0.42);
      break;
    case 'commute_travel':
      next.travel = clamp01(next.travel + dt * 0.48);
      break;
    case 'shop_errand':
      next.food = clamp01(next.food + dt * 0.2);
      next.recreation = clamp01(next.recreation + dt * 0.14);
      break;
  }

  return next;
}

export function resolveAutonomousLodTier(distanceMeters: number): AutonomousLodTier {
  if (distanceMeters < 35) return 'near_full';
  if (distanceMeters < 110) return 'medium_simplified';
  return 'distant_statistical';
}

export function filterRelevantWorldEvents(
  npcX: number,
  npcZ: number,
  settlementId: string,
  gameHour: number,
  events: readonly WorldEventNotice[] = []
): WorldEventNotice[] {
  return events.filter((ev) => {
    if (ev.expiresAtHour < gameHour) return false;
    const dist = Math.hypot(ev.x - npcX, ev.z - npcZ);
    return dist <= ev.radiusM || (ev.severity === 'urgent' && ev.settlementId === settlementId);
  });
}

export function evaluateAutonomousDecision(
  ctx: AutonomousDecisionContext
): AutonomousDecisionResult {
  const blocked = new Set<AutonomousActionKind>(ctx.blockedActions ?? []);
  const relevantEvents = filterRelevantWorldEvents(
    ctx.x,
    ctx.z,
    ctx.settlementId,
    ctx.gameHour,
    ctx.worldEvents
  );
  const urgentEvent = relevantEvents.find((e) => e.severity === 'urgent') ?? null;
  const festivalEvent = relevantEvents.find((e) => e.kind === 'festival') ?? null;
  const stormLike = ctx.weather === 'storm' || ctx.weather === 'heavy_rain';
  const axes = ctx.personality.axes;
  const h = ((ctx.gameHour % 24) + 24) % 24;
  const nightTime = h >= 22.5 || h < 5.5;

  const scores: Array<{ action: AutonomousActionKind; score: number; reason: string }> = [
    {
      action: 'seek_shelter',
      score:
        (1 - ctx.needs.safety) * 1.15 +
        (stormLike ? 0.65 + axes.cautiousness * 0.35 : 0) +
        (urgentEvent ? 0.55 : 0) +
        ctx.emotion.fear * 0.45,
      reason: urgentEvent ? `Responding to urgent event: ${urgentEvent.title}` : 'Seeking shelter from unsafe conditions',
    },
    {
      action: 'sleep_or_rest',
      score:
        (1 - ctx.needs.rest) * 0.98 +
        ctx.emotion.fatigue * 0.55 +
        (nightTime ? 0.45 : -0.1),
      reason: nightTime ? 'Nighttime rest cycle' : 'Recovering from fatigue',
    },
    {
      action: 'eat_meal',
      score:
        (1 - ctx.needs.food) * 0.92 +
        (ctx.availableFunds >= 8 ? 0.12 : -0.25),
      reason: 'Satisfying hunger need',
    },
    {
      action: 'perform_work',
      score:
        (1 - ctx.needs.work) * 0.85 +
        (ctx.hasWorkplaceShiftNow ? 0.5 + axes.ambition * 0.25 : -0.25),
      reason: 'Fulfilling scheduled work shift',
    },
    {
      action: 'socialize',
      score:
        (1 - ctx.needs.social) * 0.72 +
        axes.sociability * 0.28 +
        (ctx.nearbyFamiliarCount > 0 ? 0.26 : 0) +
        (festivalEvent ? 0.25 : 0) -
        (stormLike ? 0.32 : 0),
      reason: festivalEvent ? `Joining ${festivalEvent.title}` : 'Catching up with nearby contacts',
    },
    {
      action: 'recreate_leisure',
      score:
        (1 - ctx.needs.recreation) * 0.66 +
        axes.creativity * 0.15 +
        (festivalEvent ? 0.3 : 0) -
        (stormLike ? 0.35 : 0),
      reason: 'Taking personal leisure time',
    },
    {
      action: 'shop_errand',
      score:
        (1 - ctx.needs.food) * 0.4 +
        (1 - ctx.needs.recreation) * 0.28 +
        (ctx.availableFunds >= 15 ? 0.28 : -0.45),
      reason: 'Running local shop errand',
    },
    {
      action: 'commute_travel',
      score:
        (1 - ctx.needs.travel) * 0.78 +
        (ctx.hasWorkplaceShiftNow ? 0.22 : 0),
      reason: 'Traveling to next planned location',
    },
  ];

  scores.sort((a, b) => b.score - a.score);

  const chosen = scores.find((s) => !blocked.has(s.action));
  if (chosen) {
    return {
      chosenAction: chosen.action,
      utilityScore: Number(chosen.score.toFixed(3)),
      reason: chosen.reason,
      fallbackUsed: chosen.action !== scores[0].action,
      relevantEventId: (urgentEvent ?? festivalEvent)?.eventId ?? null,
      scoredCandidates: scores.map((s) => ({
        action: s.action,
        score: Number(s.score.toFixed(3)),
      })),
    };
  }

  // Absolute safe fallback preventing stuck loops
  return {
    chosenAction: 'sleep_or_rest',
    utilityScore: 0.1,
    reason: 'Fallback safe rest state (all preferred actions blocked)',
    fallbackUsed: true,
    relevantEventId: null,
    scoredCandidates: scores.map((s) => ({
      action: s.action,
      score: Number(s.score.toFixed(3)),
    })),
  };
}

export class NpcAutonomousLifeController {
  private readonly needsMap = new Map<string, NpcNeedState>();
  private readonly lastActionMap = new Map<string, AutonomousActionKind>();
  private readonly recordedTxKeys = new Set<string>();
  private readonly recentEconomyEvents: EconomyVisitEvent[] = [];
  private readonly activeWorldEvents: WorldEventNotice[] = [];
  private metrics: AutonomousTickMetrics = {
    nearUpdated: 0,
    mediumUpdated: 0,
    distantStatisticalCount: 0,
    replansTriggered: 0,
    economyEventsRecorded: 0,
    lastStepMs: 0,
  };

  public getOrCreateNeeds(npcId: string, gameHour = 12): NpcNeedState {
    let n = this.needsMap.get(npcId);
    if (!n) {
      if (this.needsMap.size >= 400) {
        const oldest = this.needsMap.keys().next().value;
        if (oldest) this.needsMap.delete(oldest);
      }
      n = createInitialNpcNeeds(gameHour);
      this.needsMap.set(npcId, n);
    }
    return n;
  }

  public addWorldEvent(event: WorldEventNotice): void {
    const idx = this.activeWorldEvents.findIndex((e) => e.eventId === event.eventId);
    if (idx >= 0) this.activeWorldEvents[idx] = event;
    else this.activeWorldEvents.push(event);
    if (this.activeWorldEvents.length > 24) {
      this.activeWorldEvents.shift();
    }
  }

  public decideForNpc(
    ctx: Omit<AutonomousDecisionContext, 'needs' | 'worldEvents'> & {
      needs?: NpcNeedState;
      worldEvents?: readonly WorldEventNotice[];
    },
    dtHours = 0.08
  ): AutonomousDecisionResult {
    const prevAction = this.lastActionMap.get(ctx.npcId) ?? 'recreate_leisure';
    const currentNeeds = stepNpcNeeds(
      ctx.needs ?? this.getOrCreateNeeds(ctx.npcId, ctx.gameHour),
      prevAction,
      dtHours,
      ctx.weather
    );
    const result = evaluateAutonomousDecision({
      ...ctx,
      needs: currentNeeds,
      worldEvents: ctx.worldEvents ?? this.activeWorldEvents,
    });
    if (result.fallbackUsed) {
      this.metrics.replansTriggered += 1;
    }
    this.needsMap.set(ctx.npcId, currentNeeds);
    this.lastActionMap.set(ctx.npcId, result.chosenAction);
    return result;
  }

  /**
   * Anti-duplicate lightweight economy visit event hook compatible with
   * Urbanverse's existing business/economy systems (no duplicate banking system).
   */
  public recordEconomyVisitEvent(event: EconomyVisitEvent): boolean {
    if (this.recordedTxKeys.has(event.txKey)) {
      return false;
    }
    this.recordedTxKeys.add(event.txKey);
    if (this.recordedTxKeys.size > 1200) {
      const first = this.recordedTxKeys.values().next().value;
      if (first) this.recordedTxKeys.delete(first);
    }
    this.recentEconomyEvents.push(event);
    if (this.recentEconomyEvents.length > 100) {
      this.recentEconomyEvents.shift();
    }
    this.metrics.economyEventsRecorded += 1;
    return true;
  }

  public recordLodTickSummary(
    nearUpdated: number,
    mediumUpdated: number,
    distantStatisticalCount: number,
    lastStepMs: number
  ): void {
    this.metrics = {
      ...this.metrics,
      nearUpdated,
      mediumUpdated,
      distantStatisticalCount,
      lastStepMs: Number(lastStepMs.toFixed(3)),
    };
  }

  public getMetrics(): AutonomousTickMetrics {
    return { ...this.metrics };
  }

  public getRecentEconomyEvents(): EconomyVisitEvent[] {
    return this.recentEconomyEvents.slice();
  }

  public getActiveWorldEvents(gameHour: number): WorldEventNotice[] {
    return this.activeWorldEvents.filter((e) => e.expiresAtHour >= gameHour);
  }
}
