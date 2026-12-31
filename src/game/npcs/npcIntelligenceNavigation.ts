import { WeatherState } from '../../types/game';
import {
  PopulationSettlementId,
  SETTLEMENT_POPULATION_PROFILES,
  WorldPopulation600kDatabase,
} from './worldPopulation600k';
import {
  DailyActivityType,
  NpcDailyLifeSimulator,
} from './npcDailyLifeSimulator';
import {
  NpcSocialInteractionSystem,
  deriveNpcPersonalityProfile,
} from './npcSocialInteractionSystem';
import {
  globalUnifiedNavRouter,
  NavigationTravelMode,
} from '../navigation/unifiedTransportGraph';
import {
  PUBLIC_BUS_STOPS,
  findNearestBusStop,
  planMultiModalTransitJourney,
} from '../transport/publicTransportNetwork';

// ============================================================================
// PHASE 40 — COMPLETE NPC INTELLIGENCE, NAVIGATION AND LOD SYSTEM
// Unified context-aware NPC decision state machine, hierarchical sidewalk &
// cross-location pathfinding (using real Phase 28-35 roads & transit only),
// smooth damped obstacle avoidance, 5-stage stuck NPC recovery (never silent
// teleporting through solid obstacles), 4-tier navigation LOD, time-sliced
// update budgets, and developer-only diagnostics (never player HUD clutter).
// ============================================================================

export type NpcDecisionAction =
  | 'continue_activity'
  | 'travel_to_work'
  | 'visit_shop'
  | 'meet_friend'
  | 'take_break'
  | 'return_home'
  | 'reroute_alternative'
  | 'wait_for_clearance'
  | 'seek_shelter';

export type NavigationLodTier = 'near' | 'medium' | 'far' | 'outside';

export type ObstacleKind =
  | 'pedestrian'
  | 'stationary_npc'
  | 'building_wall'
  | 'vehicle'
  | 'road_barrier'
  | 'furniture'
  | 'temporary_blockage';

export interface LocalObstacleCircle {
  id: string;
  kind: ObstacleKind;
  x: number;
  z: number;
  radiusM: number;
  vx?: number;
  vz?: number;
  temporary?: boolean;
}

export interface PedestrianWaypoint {
  x: number;
  z: number;
  kind: 'sidewalk' | 'crosswalk' | 'footpath' | 'plaza' | 'entrance' | 'transit_stop' | 'bridge_stair';
}

export interface CachedNpcRoute {
  routeKey: string;
  npcIndex: number;
  waypoints: PedestrianWaypoint[];
  waypointIndex: number;
  usesPublicTransit: boolean;
  transitStopId: string | null;
  destinationSettlementId: PopulationSettlementId;
  totalDistanceM: number;
  calculatedAtHour: number;
  recalcCount: number;
}

export interface StuckRecoveryEvent {
  npcIndex: number;
  npcId: string;
  stage: 'recalculate_route' | 'alternative_path' | 'temporary_wait' | 'fallback_activity' | 'logged_persistent_failure';
  reason: string;
  gameHour: number;
}

export interface NpcAgentNavRuntime {
  npcIndex: number;
  npcId: string;
  lodTier: NavigationLodTier;
  decision: NpcDecisionAction;
  x: number;
  z: number;
  headingRad: number;
  speedMps: number;
  route: CachedNpcRoute | null;
  waitTimerSec: number;
  stallSeconds: number;
  lastProgressX: number;
  lastProgressZ: number;
  repeatedCollisionCount: number;
  recoveryStageIndex: number;
  waitingAtBusStopId: string | null;
  lastDecisionHour: number;
}

export interface NpcIntelligenceDiagnostics {
  totalPopulationRecords: number;
  activeNavAgents: number;
  lodDistribution: Record<NavigationLodTier, number>;
  navigationRequests: number;
  cacheHits: number;
  failedRoutes: number;
  stuckNpcCount: number;
  recoveriesAttempted: number;
  avgPathfindingMs: number;
  lastTickDurationMs: number;
  estimatedMemoryMB: number;
  recentErrors: string[];
}

function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function lerpAngleDamped(current: number, target: number, maxTurnRad: number): number {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxTurnRad) return normalizeAngle(target);
  return normalizeAngle(current + Math.sign(diff) * maxTurnRad);
}

// ============================================================================
// UNIFIED NPC INTELLIGENCE, NAVIGATION, OBSTACLE AVOIDANCE & RECOVERY ENGINE
// ============================================================================

export class NpcIntelligenceNavigationEngine {
  private readonly population: WorldPopulation600kDatabase;
  private readonly dailyLife: NpcDailyLifeSimulator;
  private readonly social: NpcSocialInteractionSystem;

  private readonly agents = new Map<number, NpcAgentNavRuntime>();
  private readonly routeCache = new Map<string, PedestrianWaypoint[]>();
  private readonly blockedCorridors = new Set<string>();
  private readonly recoveryLog: StuckRecoveryEvent[] = [];
  private readonly recentErrors: string[] = [];

  // Developer-only diagnostic telemetry counters
  private navigationRequests = 0;
  private cacheHits = 0;
  private failedRoutes = 0;
  private recoveriesAttempted = 0;
  private totalPathfindingMs = 0;
  private lastTickDurationMs = 0;
  private frameCounter = 0;

  constructor(
    population: WorldPopulation600kDatabase,
    dailyLife: NpcDailyLifeSimulator,
    social: NpcSocialInteractionSystem
  ) {
    this.population = population;
    this.dailyLife = dailyLife;
    this.social = social;
  }

  public setCorridorBlocked(corridorKey: string, blocked: boolean): void {
    if (blocked) this.blockedCorridors.add(corridorKey);
    else this.blockedCorridors.delete(corridorKey);
  }

  public resolveNavLodTier(distanceMeters: number): NavigationLodTier {
    if (distanceMeters < 45) return 'near';
    if (distanceMeters < 120) return 'medium';
    if (distanceMeters < 260) return 'far';
    return 'outside';
  }

  /**
   * Context-aware lightweight decision tree combining Phase 38 daily schedules,
   * Phase 39 social familiarity & personality, weather, crowd density, and path blockages.
   */
  public evaluateDecision(
    npcIndex: number,
    context: {
      gameHour: number;
      dayOfWeek: number;
      weather: WeatherState;
      pathBlocked?: boolean;
      temporaryObstacleAhead?: boolean;
      crowdDensity?: number;
      nearbyFamiliarNpcId?: string | null;
    }
  ): NpcDecisionAction {
    const evalSched = this.dailyLife.evaluateScheduleBlock(
      npcIndex,
      context.gameHour,
      context.dayOfWeek,
      context.weather
    );
    const activity: DailyActivityType = evalSched.currentBlock.activity;
    const npcId = this.population.getNpcId(npcIndex);
    const personality = deriveNpcPersonalityProfile(npcId, npcIndex);

    // 1. Storm / heavy rain outdoor shelter adaptation
    if (
      (context.weather === 'storm' || context.weather === 'heavy_rain') &&
      evalSched.currentBlock.outdoorActivity
    ) {
      return 'seek_shelter';
    }

    // 2. Temporary walkway obstacle vs full corridor block
    if (context.temporaryObstacleAhead && personality.patience01 >= 0.45) {
      return 'wait_for_clearance';
    }
    if (context.pathBlocked || (context.crowdDensity ?? 0) >= 10) {
      return 'reroute_alternative';
    }

    // 3. Social opportunity — only if not sleeping, working critical shift, or rushing
    const interruptible =
      activity === 'socializing' ||
      activity === 'recreation' ||
      activity === 'taking_break' ||
      activity === 'shopping' ||
      activity === 'dining_out';

    if (
      context.nearbyFamiliarNpcId &&
      interruptible &&
      personality.sociability01 >= 0.45 &&
      this.social.canConverseNow(npcId, context.nearbyFamiliarNpcId, context.gameHour)
    ) {
      const rel = this.social.getRelationship(npcId, context.nearbyFamiliarNpcId);
      if (rel && rel.familiarity >= 40) {
        return 'meet_friend';
      }
    }

    // 4. Schedule-driven primary intent
    switch (activity) {
      case 'commuting_to_work':
      case 'leaving_home':
        return 'travel_to_work';
      case 'shopping':
        return 'visit_shop';
      case 'taking_break':
      case 'dining_out':
        return 'take_break';
      case 'returning_home':
        return 'return_home';
      default:
        return 'continue_activity';
    }
  }

  /**
   * Hierarchical pathfinding across sidewalks, crossings, building entrances,
   * and verified Phase 34/35 inter-settlement transport links (zero fake connections).
   */
  public calculatePedestrianOrTransitRoute(
    npcIndex: number,
    fromPos: { x: number; z: number },
    toPos: { x: number; z: number },
    fromSettlementId: PopulationSettlementId,
    toSettlementId: PopulationSettlementId,
    gameHour: number,
    preferAlternative = false
  ): CachedNpcRoute | null {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.navigationRequests++;

    if (
      !Number.isFinite(fromPos.x) ||
      !Number.isFinite(fromPos.z) ||
      !Number.isFinite(toPos.x) ||
      !Number.isFinite(toPos.z)
    ) {
      this.failedRoutes++;
      this.recordError(`Invalid coordinates requested for NPC ${npcIndex}`);
      return null;
    }

    const q = (v: number) => Math.round(v / 12) * 12;
    const routeKey = `${q(fromPos.x)},${q(fromPos.z)}->${q(toPos.x)},${q(toPos.z)}:${fromSettlementId}:${toSettlementId}:${preferAlternative ? 'alt' : 'std'}`;

    const cached = this.routeCache.get(routeKey);
    if (cached && !this.blockedCorridors.has(routeKey)) {
      this.cacheHits++;
      const dtMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
      this.totalPathfindingMs += dtMs;
      return {
        routeKey,
        npcIndex,
        waypoints: cached,
        waypointIndex: 0,
        usesPublicTransit: cached.some((w) => w.kind === 'transit_stop'),
        transitStopId: null,
        destinationSettlementId: toSettlementId,
        totalDistanceM: this.measurePolylineDistance(cached),
        calculatedAtHour: gameHour,
        recalcCount: 0,
      };
    }

    const straightDist = Math.hypot(toPos.x - fromPos.x, toPos.z - fromPos.z);
    const waypoints: PedestrianWaypoint[] = [];
    let usesPublicTransit = false;
    let transitStopId: string | null = null;

    // Cross-location travel MUST validate real Phase 34/35 road or transit connectivity
    if (fromSettlementId !== toSettlementId || straightDist > 650) {
      const mode: NavigationTravelMode = straightDist > 900 ? 'public_transit' : 'pedestrian';
      const fromVec = { x: fromPos.x, y: 0, z: fromPos.z };
      const toVec = { x: toPos.x, y: 0, z: toPos.z };
      const graphRoute = globalUnifiedNavRouter.calculateRoute(
        fromVec,
        toVec,
        mode,
        'fastest',
        gameHour
      );

      if (!graphRoute || !graphRoute.valid || graphRoute.waypoints.length < 2) {
        // Fallback: verify Phase 34 multi-modal journey before declaring unreachable
        const transitPlan = planMultiModalTransitJourney(fromVec, toVec, gameHour, 'fastest_with_rail_ferry');
        if (!transitPlan || transitPlan.legs.length === 0) {
          this.failedRoutes++;
          this.recordError(`No valid transport connection between ${fromSettlementId} and ${toSettlementId}`);
          return null;
        }
        usesPublicTransit = true;
        const nearStop = findNearestBusStop({ x: fromPos.x, z: fromPos.z });
        transitStopId = nearStop?.stop.id ?? null;
        waypoints.push({ x: fromPos.x, z: fromPos.z, kind: 'sidewalk' });
        for (const leg of transitPlan.legs) {
          waypoints.push({
            x: leg.fromPos.x,
            z: leg.fromPos.z,
            kind: leg.mode === 'walk' ? 'sidewalk' : 'transit_stop',
          });
          waypoints.push({
            x: leg.toPos.x,
            z: leg.toPos.z,
            kind: leg.mode === 'walk' ? 'entrance' : 'transit_stop',
          });
        }
      } else {
        // Convert verified graph points to sidewalk/crosswalk/transit waypoints
        const nearStop = straightDist > 650 ? findNearestBusStop({ x: fromPos.x, z: fromPos.z }) : null;
        if (nearStop && nearStop.distanceM < 450) {
          usesPublicTransit = true;
          transitStopId = nearStop.stop.id;
          waypoints.push({ x: nearStop.stop.x, z: nearStop.stop.z, kind: 'transit_stop' });
        }
        const pts = graphRoute.waypoints;
        const step = Math.max(1, Math.floor(pts.length / 10));
        for (let i = 0; i < pts.length; i += step) {
          const p = pts[i];
          const lateralShift = preferAlternative ? 6.5 : 3.2; // keep pedestrians on sidewalk curb, never road centerline
          waypoints.push({
            x: p.x + lateralShift,
            z: p.z,
            kind: i === 0 ? 'sidewalk' : i % 2 === 0 ? 'crosswalk' : 'footpath',
          });
        }
        waypoints.push({ x: toPos.x, z: toPos.z, kind: 'entrance' });
      }
    } else {
      // Local urban/town pedestrian route using sidewalk L-path + crosswalk offset (avoids walking diagonally through buildings)
      const dx = toPos.x - fromPos.x;
      const dz = toPos.z - fromPos.z;
      const elbowOffset = preferAlternative ? -10 : 0;

      waypoints.push({ x: fromPos.x, z: fromPos.z, kind: 'sidewalk' });
      if (Math.abs(dx) > 10 && Math.abs(dz) > 10) {
        if (!preferAlternative) {
          waypoints.push({ x: toPos.x, z: fromPos.z, kind: 'crosswalk' });
        } else {
          waypoints.push({ x: fromPos.x + elbowOffset, z: toPos.z, kind: 'footpath' });
        }
      } else if (preferAlternative) {
        const perpX = -dz / Math.max(1, straightDist);
        const perpZ = dx / Math.max(1, straightDist);
        waypoints.push({
          x: (fromPos.x + toPos.x) * 0.5 + perpX * 8,
          z: (fromPos.z + toPos.z) * 0.5 + perpZ * 8,
          kind: 'plaza',
        });
      }
      waypoints.push({ x: toPos.x, z: toPos.z, kind: 'entrance' });
    }

    // Bound route cache to prevent unbounded memory growth
    if (this.routeCache.size > 600) {
      const firstKey = this.routeCache.keys().next().value;
      if (firstKey) this.routeCache.delete(firstKey);
    }
    this.routeCache.set(routeKey, waypoints);

    const dtMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    this.totalPathfindingMs += dtMs;

    return {
      routeKey,
      npcIndex,
      waypoints,
      waypointIndex: 0,
      usesPublicTransit,
      transitStopId,
      destinationSettlementId: toSettlementId,
      totalDistanceM: this.measurePolylineDistance(waypoints),
      calculatedAtHour: gameHour,
      recalcCount: 0,
    };
  }

  private measurePolylineDistance(pts: PedestrianWaypoint[]): number {
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    }
    return Number(total.toFixed(1));
  }

  /**
   * Computes smooth local obstacle-avoidance steering against pedestrians, stationary NPCs,
   * vehicles, building walls, barriers, furniture, and temporary blockages.
   */
  public computeObstacleAvoidanceSteering(
    selfX: number,
    selfZ: number,
    desiredDirX: number,
    desiredDirZ: number,
    obstacles: LocalObstacleCircle[],
    selfId?: string
  ): {
    steerX: number;
    steerZ: number;
    blockedAhead: boolean;
    vehicleHazard: boolean;
    collisionDetected: boolean;
  } {
    let steerX = desiredDirX;
    let steerZ = desiredDirZ;
    let blockedAhead = false;
    let vehicleHazard = false;
    let collisionDetected = false;

    for (const obs of obstacles) {
      if (selfId && obs.id === selfId) continue;
      const dx = selfX - obs.x;
      const dz = selfZ - obs.z;
      const dist = Math.hypot(dx, dz);
      const personalClearance = obs.kind === 'vehicle' ? obs.radiusM + 3.0 : obs.radiusM + 1.15;

      if (dist < obs.radiusM + 0.35) {
        collisionDetected = true;
      }

      if (dist < personalClearance) {
        const safeDist = Math.max(0.08, dist);
        const nx = dx / safeDist;
        const nz = dz / safeDist;
        const weight = ((personalClearance - dist) / personalClearance) * (obs.kind === 'vehicle' ? 2.4 : 1.45);

        // Tangential slide component prevents deadlocks head-on against walls or pedestrians
        const dotForward = -(nx * desiredDirX + nz * desiredDirZ);
        if (dotForward > 0.55) {
          blockedAhead = true;
          if (obs.kind === 'vehicle') vehicleHazard = true;
        }
        const tangentX = -nz;
        const tangentZ = nx;
        steerX += nx * weight + tangentX * (weight * 0.45);
        steerZ += nz * weight + tangentZ * (weight * 0.45);
      }
    }

    const mag = Math.hypot(steerX, steerZ);
    if (mag > 0.001) {
      steerX /= mag;
      steerZ /= mag;
    }

    return {
      steerX: Number(steerX.toFixed(4)),
      steerZ: Number(steerZ.toFixed(4)),
      blockedAhead,
      vehicleHazard,
      collisionDetected,
    };
  }

  /**
   * 5-stage stuck NPC recovery pipeline (NEVER silently teleports through solid obstacles):
   * 1. Recalculate route
   * 2. Select alternative path
   * 3. Wait briefly for temporary obstacle to clear
   * 4. Switch to fallback nearby activity
   * 5. Log persistent failure for developer inspection
   */
  public handleStuckRecovery(
    agent: NpcAgentNavRuntime,
    gameHour: number,
    reason: string
  ): StuckRecoveryEvent {
    this.recoveriesAttempted++;
    const stageIdx = Math.min(4, agent.recoveryStageIndex);
    agent.recoveryStageIndex = Math.min(4, agent.recoveryStageIndex + 1);

    const homeSett = SETTLEMENT_POPULATION_PROFILES[this.population.settlementIdx[agent.npcIndex]].settlementId;
    const work = this.population.workplaces[this.population.workplaceIdx[agent.npcIndex]];

    let stage: StuckRecoveryEvent['stage'];
    if (stageIdx === 0) {
      stage = 'recalculate_route';
      const target = agent.route?.waypoints[agent.route.waypoints.length - 1] ?? {
        x: work.entranceX,
        z: work.entranceZ,
      };
      agent.route = this.calculatePedestrianOrTransitRoute(
        agent.npcIndex,
        { x: agent.x, z: agent.z },
        target,
        homeSett,
        work.settlementId,
        gameHour,
        false
      );
      if (agent.route) agent.route.recalcCount++;
    } else if (stageIdx === 1) {
      stage = 'alternative_path';
      const target = agent.route?.waypoints[agent.route.waypoints.length - 1] ?? {
        x: work.entranceX,
        z: work.entranceZ,
      };
      agent.route = this.calculatePedestrianOrTransitRoute(
        agent.npcIndex,
        { x: agent.x, z: agent.z },
        target,
        homeSett,
        work.settlementId,
        gameHour,
        true
      );
      agent.decision = 'reroute_alternative';
    } else if (stageIdx === 2) {
      stage = 'temporary_wait';
      agent.waitTimerSec = 2.5;
      agent.decision = 'wait_for_clearance';
    } else if (stageIdx === 3) {
      stage = 'fallback_activity';
      agent.decision = 'take_break';
      const nearestStop = PUBLIC_BUS_STOPS.find((s) => s.settlementId === homeSett) ?? PUBLIC_BUS_STOPS[0];
      agent.route = this.calculatePedestrianOrTransitRoute(
        agent.npcIndex,
        { x: agent.x, z: agent.z },
        { x: nearestStop.x, z: nearestStop.z },
        homeSett,
        homeSett,
        gameHour,
        true
      );
    } else {
      stage = 'logged_persistent_failure';
      this.recordError(`Persistent stuck NPC ${agent.npcId} at (${agent.x.toFixed(1)}, ${agent.z.toFixed(1)}): ${reason}`);
      agent.waitTimerSec = 4.0;
    }

    agent.stallSeconds = 0;
    agent.repeatedCollisionCount = 0;

    const ev: StuckRecoveryEvent = {
      npcIndex: agent.npcIndex,
      npcId: agent.npcId,
      stage,
      reason,
      gameHour: Number(gameHour.toFixed(2)),
    };
    this.recoveryLog.push(ev);
    if (this.recoveryLog.length > 100) this.recoveryLog.shift();
    return ev;
  }

  /**
   * Unified LOD-aware simulation tick for streamed NPCs plus background slice.
   */
  public step(params: {
    dtSec: number;
    gameHour: number;
    dayOfWeek?: number;
    weather: WeatherState;
    playerX: number;
    playerZ: number;
    localObstacles?: LocalObstacleCircle[];
    maxNearAgents?: number;
    maxMediumAgents?: number;
    backgroundSlice?: number;
  }): {
    updatedNear: number;
    updatedMedium: number;
    backgroundUpdated: number;
    diagnostics: NpcIntelligenceDiagnostics;
  } {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.frameCounter++;

    const dt = Math.min(0.25, Math.max(0.016, params.dtSec));
    const dayOfWeek = params.dayOfWeek ?? 1;
    const obstacles = params.localObstacles ?? [];

    const stream = this.population.updateStreamingWindow(
      params.playerX,
      params.playerZ,
      params.maxNearAgents ?? 12,
      params.maxMediumAgents ?? 20,
      36
    );

    const activeSet = new Set<number>([...stream.loadedNear, ...stream.loadedMedium]);
    // Cleanly release agents that exited the streamed radius
    for (const key of Array.from(this.agents.keys())) {
      if (!activeSet.has(key)) {
        this.agents.delete(key);
      }
    }

    // Build pedestrian obstacle circles for active near agents so they avoid each other smoothly
    const combinedObstacles: LocalObstacleCircle[] = [...obstacles];
    for (const idx of stream.loadedNear) {
      combinedObstacles.push({
        id: this.population.getNpcId(idx),
        kind: 'pedestrian',
        x: this.population.posX[idx],
        z: this.population.posZ[idx],
        radiusM: 0.45,
      });
    }

    let updatedNear = 0;
    let updatedMedium = 0;

    for (const idx of activeSet) {
      const distPlayer = Math.hypot(
        this.population.posX[idx] - params.playerX,
        this.population.posZ[idx] - params.playerZ
      );
      const tier = this.resolveNavLodTier(distPlayer);

      // Medium-distance NPCs update on alternating frames to conserve CPU budget
      if (tier === 'medium' && (this.frameCounter + idx) % 2 !== 0) {
        continue;
      }

      const daily = this.dailyLife.stepDetailedNpc(idx, dt, params.gameHour, dayOfWeek, params.weather);
      let agent = this.agents.get(idx);
      if (!agent) {
        agent = {
          npcIndex: idx,
          npcId: this.population.getNpcId(idx),
          lodTier: tier,
          decision: 'continue_activity',
          x: this.population.posX[idx],
          z: this.population.posZ[idx],
          headingRad: 0,
          speedMps: 0,
          route: null,
          waitTimerSec: 0,
          stallSeconds: 0,
          lastProgressX: this.population.posX[idx],
          lastProgressZ: this.population.posZ[idx],
          repeatedCollisionCount: 0,
          recoveryStageIndex: 0,
          waitingAtBusStopId: null,
          lastDecisionHour: -1,
        };
        this.agents.set(idx, agent);
      }
      agent.lodTier = tier;

      // Event-driven decision refresh (not spamming every frame)
      if (Math.abs(params.gameHour - agent.lastDecisionHour) >= 0.05 || !agent.route) {
        agent.decision = this.evaluateDecision(idx, {
          gameHour: params.gameHour,
          dayOfWeek,
          weather: params.weather,
          crowdDensity: combinedObstacles.length,
        });
        agent.lastDecisionHour = params.gameHour;

        const homeSett = SETTLEMENT_POPULATION_PROFILES[this.population.settlementIdx[idx]].settlementId;
        const work = this.population.workplaces[this.population.workplaceIdx[idx]];
        agent.route = this.calculatePedestrianOrTransitRoute(
          idx,
          { x: agent.x, z: agent.z },
          daily.targetPos,
          homeSett,
          work.settlementId,
          params.gameHour,
          agent.decision === 'reroute_alternative'
        );
      }

      if (agent.waitTimerSec > 0) {
        agent.waitTimerSec = Math.max(0, agent.waitTimerSec - dt);
        agent.speedMps = 0;
      } else if (agent.route && agent.route.waypointIndex < agent.route.waypoints.length) {
        const wp = agent.route.waypoints[agent.route.waypointIndex];
        const dx = wp.x - agent.x;
        const dz = wp.z - agent.z;
        const distWp = Math.hypot(dx, dz);

        if (distWp < 1.8) {
          if (wp.kind === 'transit_stop') {
            agent.waitingAtBusStopId = agent.route.transitStopId;
          }
          agent.route.waypointIndex++;
          agent.recoveryStageIndex = 0;
        } else {
          const dirX = dx / distWp;
          const dirZ = dz / distWp;
          const steer =
            tier === 'near'
              ? this.computeObstacleAvoidanceSteering(
                  agent.x,
                  agent.z,
                  dirX,
                  dirZ,
                  combinedObstacles,
                  agent.npcId
                )
              : {
                  steerX: dirX,
                  steerZ: dirZ,
                  blockedAhead: false,
                  vehicleHazard: false,
                  collisionDetected: false,
                };

          if (steer.vehicleHazard) {
            // Stop safely at curb/crosswalk to let moving vehicle pass
            agent.speedMps = 0;
            agent.waitTimerSec = 0.6;
          } else {
            const desiredHeading = Math.atan2(steer.steerX, steer.steerZ);
            // Smooth angular damping prevents jittery rapid turns
            agent.headingRad = lerpAngleDamped(agent.headingRad, desiredHeading, 3.6 * dt);
            const targetSpeed = steer.blockedAhead ? 0.65 : 1.45;
            agent.speedMps = targetSpeed;
            agent.x += Math.sin(agent.headingRad) * targetSpeed * dt;
            agent.z += Math.cos(agent.headingRad) * targetSpeed * dt;
          }

          if (steer.collisionDetected) {
            agent.repeatedCollisionCount++;
          }
        }

        // Stuck detection (monitors lack of real progress without teleporting)
        const movedSinceCheck = Math.hypot(agent.x - agent.lastProgressX, agent.z - agent.lastProgressZ);
        if (movedSinceCheck < 0.25) {
          agent.stallSeconds += dt;
        } else {
          agent.stallSeconds = 0;
          agent.lastProgressX = agent.x;
          agent.lastProgressZ = agent.z;
          agent.repeatedCollisionCount = 0;
        }

        if (agent.stallSeconds > 4.5 || agent.repeatedCollisionCount >= 5) {
          this.handleStuckRecovery(
            agent,
            params.gameHour,
            agent.repeatedCollisionCount >= 5 ? 'repeated_collision' : 'navigation_stall'
          );
        }
      }

      this.population.posX[idx] = agent.x;
      this.population.posZ[idx] = agent.z;

      if (tier === 'near') updatedNear++;
      else updatedMedium++;
    }

    // Event-driven local social interactions among nearby streamed NPCs
    if (this.frameCounter % 15 === 0 && stream.loadedNear.length >= 2) {
      this.social.stepLocalSocialInteractions(
        this.population,
        stream.loadedNear,
        params.gameHour,
        params.weather
      );
    }

    // Background slice for distant & outside-area NPCs (keeps all 600,000 progressing smoothly)
    const bg = this.dailyLife.stepBackgroundPopulationSlice(
      params.gameHour,
      dayOfWeek,
      params.weather,
      params.backgroundSlice ?? 2_000
    );

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.lastTickDurationMs = Number((t1 - t0).toFixed(3));

    return {
      updatedNear,
      updatedMedium,
      backgroundUpdated: bg.updatedCount,
      diagnostics: this.getDiagnostics(),
    };
  }

  public getAgentRuntime(npcIndex: number): NpcAgentNavRuntime | undefined {
    return this.agents.get(npcIndex);
  }

  public getRecoveryLog(): StuckRecoveryEvent[] {
    return [...this.recoveryLog];
  }

  private recordError(msg: string): void {
    this.recentErrors.push(msg);
    if (this.recentErrors.length > 40) this.recentErrors.shift();
  }

  /**
   * Developer-only diagnostic metrics (NEVER rendered as a permanent player HUD panel).
   */
  public getDiagnostics(): NpcIntelligenceDiagnostics {
    const counts = this.population.getActiveStreamedCounts();
    let stuckCount = 0;
    for (const a of this.agents.values()) {
      if (a.stallSeconds > 2.5 || a.recoveryStageIndex > 0) stuckCount++;
    }
    const avgPathMs =
      this.navigationRequests > 0
        ? Number((this.totalPathfindingMs / this.navigationRequests).toFixed(4))
        : 0;

    return {
      totalPopulationRecords: this.population.capacity,
      activeNavAgents: this.agents.size,
      lodDistribution: {
        near: counts.near,
        medium: counts.medium,
        far: counts.far,
        outside: counts.outside,
      },
      navigationRequests: this.navigationRequests,
      cacheHits: this.cacheHits,
      failedRoutes: this.failedRoutes,
      stuckNpcCount: stuckCount,
      recoveriesAttempted: this.recoveriesAttempted,
      avgPathfindingMs: avgPathMs,
      lastTickDurationMs: this.lastTickDurationMs,
      estimatedMemoryMB: Number((this.population.getSOAMemoryBytes() / (1024 * 1024)).toFixed(2)),
      recentErrors: [...this.recentErrors],
    };
  }
}
