import { Vector3Tuple } from '../../types/game';
import { groundHeightAt } from '../physics/collision';
import {
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  RoadGraphEdge,
  RoadGraphNode,
  isInvalidNavigationPoint,
} from './GPSManager';
import {
  RAILWAY_CORRIDORS,
  RAILWAY_STATIONS,
} from '../transport/railwayMetroNetwork';
import {
  ISLAND_AIRPORTS,
  ISLAND_HELIPADS,
  FLIGHT_ROUTES,
} from '../transport/aviationNetwork';
import {
  ISLAND_MARINE_FACILITIES,
  MARINE_ROUTES,
  computeMarineRoute,
} from '../transport/marineNetwork';
import {
  PUBLIC_BUS_ROUTES,
  PUBLIC_BUS_STOPS,
  TRANSPORT_INTERCHANGES,
  planMultiModalTransitJourney,
} from '../transport/publicTransportNetwork';

// ============================================================================
// PHASE 35 — UNIFIED TRANSPORTATION GRAPH & VEHICLE-AWARE LIVE GPS ROUTER
// Coordinates roads, highways, bridges, tunnels, passes, rail/metro, aviation,
// marine waterways, pedestrian paths, and public transport without duplication.
// ============================================================================

export type NavigationTravelMode =
  | 'pedestrian'
  | 'car'
  | 'motorcycle'
  | 'bus'
  | 'heavy_truck'
  | 'taxi'
  | 'boat'
  | 'aircraft'
  | 'public_transit';

export type RouteOptimizationCriterion = 'fastest' | 'shortest';

export interface UnifiedGraphLayerSummary {
  roadNodes: number;
  roadEdges: number;
  bridges: number;
  tunnels: number;
  railStations: number;
  railLines: number;
  airports: number;
  helipads: number;
  flightRoutes: number;
  marineFacilities: number;
  marineRoutes: number;
  busStops: number;
  busRoutes: number;
  interchangeHubs: number;
}

export interface TurnInstruction {
  index: number;
  roadName: string;
  maneuver: 'depart' | 'straight' | 'turn_left' | 'turn_right' | 'bridge' | 'tunnel' | 'transfer' | 'arrive';
  instruction: string;
  distanceFromStartM: number;
  x: number;
  z: number;
}

export interface UnifiedRouteResult {
  valid: boolean;
  mode: NavigationTravelMode;
  criterion: RouteOptimizationCriterion;
  waypoints: Vector3Tuple[];
  nodeIds: string[];
  totalDistanceMeters: number;
  remainingDistanceMeters: number;
  estimatedTravelSeconds: number;
  progressPercent: number;
  bearingDegrees: number;
  nextTurnInstruction: string;
  turns: TurnInstruction[];
  crossesBridge: boolean;
  passesTunnel: boolean;
  usesRestrictedBypass: boolean;
  arrived: boolean;
  recalculatedReason?: string;
  transitSummary?: string;
}

export interface ActiveNavigationSession {
  active: boolean;
  destination: Vector3Tuple | null;
  destinationLabel: string;
  mode: NavigationTravelMode;
  criterion: RouteOptimizationCriterion;
  route: UnifiedRouteResult | null;
  alternatives: UnifiedRouteResult[];
  lastCalculatedOrigin: Vector3Tuple | null;
  closureVersionAtCalc: number;
  recalculationCount: number;
}

// Lazy adjacency index over existing ROAD_GRAPH_NODES / ROAD_GRAPH_EDGES
interface IndexedAdjacency {
  edge: RoadGraphEdge;
  edgeKey: string;
  neighborId: string;
  lengthM: number;
  speedMps: number;
}

const NODE_BY_ID = new Map<string, RoadGraphNode>(ROAD_GRAPH_NODES.map((n) => [n.id, n]));

export function makeEdgeKey(a: string, b: string): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

function edgeSpeedMpsForRoadType(
  roadType: RoadGraphEdge['roadType'],
  mode: NavigationTravelMode
): number {
  if (mode === 'pedestrian') return 1.55;
  const baseCarSpeed: Record<string, number> = {
    highway: 31.0,
    bridge: 25.0,
    tunnel: 23.0,
    main: 18.5,
    commercial: 14.5,
    airport: 19.5,
    port: 16.5,
    industrial: 16.0,
    mountain_pass: 15.0,
    rural: 16.0,
    residential: 11.5,
    coastal: 15.0,
    farm: 10.5,
    forest: 10.5,
    dirt_gravel: 9.0,
    pedestrian: 1.5,
  };
  const carSpd = baseCarSpeed[roadType ?? 'main'] ?? 16.0;
  if (mode === 'motorcycle') return carSpd * 1.06;
  if (mode === 'taxi') return carSpd * 0.98;
  if (mode === 'bus') return Math.min(24.0, carSpd * 0.85);
  if (mode === 'heavy_truck') return Math.min(22.0, carSpd * 0.78);
  return carSpd;
}

function isEdgeAllowedForMode(edge: RoadGraphEdge, mode: NavigationTravelMode): boolean {
  if (mode === 'pedestrian') {
    // Pedestrians avoid expressways unless no alternative, allowed on everything else
    return true;
  }
  if (edge.walkingOnly || edge.roadType === 'pedestrian') {
    return false;
  }
  return true;
}

function modeRestrictionPenalty(edge: RoadGraphEdge, mode: NavigationTravelMode): number {
  if (mode === 'pedestrian' && edge.roadType === 'highway') return 4.5;
  if (mode === 'heavy_truck') {
    if (edge.roadType === 'residential') return 2.4;
    if (edge.roadType === 'dirt_gravel' || edge.roadType === 'forest') return 3.2;
    if (edge.roadType === 'commercial') return 1.35;
    if (edge.roadType === 'industrial' || edge.roadType === 'port' || edge.roadType === 'highway') {
      return 0.88;
    }
  }
  if (mode === 'bus' && (edge.roadType === 'dirt_gravel' || edge.roadType === 'farm')) {
    return 2.6;
  }
  return 1.0;
}

const ADJACENCY: Map<string, IndexedAdjacency[]> = (() => {
  const map = new Map<string, IndexedAdjacency[]>();
  for (const n of ROAD_GRAPH_NODES) {
    map.set(n.id, []);
  }
  for (const edge of ROAD_GRAPH_EDGES) {
    const a = NODE_BY_ID.get(edge.from);
    const b = NODE_BY_ID.get(edge.to);
    if (!a || !b) continue;
    const lengthM = Math.max(1, Math.hypot(b.x - a.x, b.z - a.z));
    const key = makeEdgeKey(edge.from, edge.to);
    const speedMps = edgeSpeedMpsForRoadType(edge.roadType, 'car');
    map.get(edge.from)!.push({ edge, edgeKey: key, neighborId: edge.to, lengthM, speedMps });
    map.get(edge.to)!.push({ edge, edgeKey: key, neighborId: edge.from, lengthM, speedMps });
  }
  return map;
})();

export function getUnifiedTransportGraphSummary(): UnifiedGraphLayerSummary {
  return {
    roadNodes: ROAD_GRAPH_NODES.length,
    roadEdges: ROAD_GRAPH_EDGES.length,
    bridges: ROAD_GRAPH_EDGES.filter((e) => e.isBridge).length,
    tunnels: ROAD_GRAPH_EDGES.filter((e) => e.isTunnel).length,
    railStations: RAILWAY_STATIONS.length,
    railLines: RAILWAY_CORRIDORS.length,
    airports: ISLAND_AIRPORTS.length,
    helipads: ISLAND_HELIPADS.length,
    flightRoutes: FLIGHT_ROUTES.length,
    marineFacilities: ISLAND_MARINE_FACILITIES.length,
    marineRoutes: MARINE_ROUTES.length,
    busStops: PUBLIC_BUS_STOPS.length,
    busRoutes: PUBLIC_BUS_ROUTES.length,
    interchangeHubs: TRANSPORT_INTERCHANGES.length,
  };
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = vx * wx + vz * wz;
  if (c1 <= 0) return (px - ax) ** 2 + (pz - az) ** 2;
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return (px - bx) ** 2 + (pz - bz) ** 2;
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projZ = az + t * vz;
  return (px - projX) ** 2 + (pz - projZ) ** 2;
}

function minDistanceToPolylineMeters(x: number, z: number, pts: Vector3Tuple[]): number {
  if (pts.length === 0) return Infinity;
  if (pts.length === 1) return Math.hypot(x - pts[0].x, z - pts[0].z);
  let bestSq = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const dSq = pointToSegmentDistSq(x, z, pts[i - 1].x, pts[i - 1].z, pts[i].x, pts[i].z);
    if (dSq < bestSq) bestSq = dSq;
  }
  return Math.sqrt(bestSq);
}

function bearingDegBetween(from: { x: number; z: number }, to: { x: number; z: number }): number {
  const rad = Math.atan2(to.x - from.x, -(to.z - from.z));
  return ((rad * 180) / Math.PI + 360) % 360;
}

function cardinalFromBearing(deg: number): string {
  const dirs = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
  return dirs[Math.round(deg / 45) % 8];
}

export class UnifiedNavigationRouter {
  private readonly blockedEdgeKeys = new Map<string, string>();
  private readonly congestionByEdgeKey = new Map<string, number>();
  private closureVersion = 0;

  private session: ActiveNavigationSession = {
    active: false,
    destination: null,
    destinationLabel: '',
    mode: 'car',
    criterion: 'fastest',
    route: null,
    alternatives: [],
    lastCalculatedOrigin: null,
    closureVersionAtCalc: 0,
    recalculationCount: 0,
  };

  public setSegmentBlocked(fromNodeId: string, toNodeId: string, blocked: boolean, reason = 'Road closure'): void {
    const key = makeEdgeKey(fromNodeId, toNodeId);
    if (blocked) {
      this.blockedEdgeKeys.set(key, reason);
    } else {
      this.blockedEdgeKeys.delete(key);
    }
    this.closureVersion += 1;
  }

  public clearAllRoadClosures(): void {
    if (this.blockedEdgeKeys.size > 0) {
      this.blockedEdgeKeys.clear();
      this.closureVersion += 1;
    }
  }

  public getBlockedSegments(): Array<{ edgeKey: string; reason: string }> {
    return Array.from(this.blockedEdgeKeys.entries()).map(([edgeKey, reason]) => ({
      edgeKey,
      reason,
    }));
  }

  public setEdgeCongestionFactor(fromNodeId: string, toNodeId: string, congestion01: number): void {
    const key = makeEdgeKey(fromNodeId, toNodeId);
    const clamped = Math.max(0, Math.min(1, congestion01));
    if (clamped <= 0.05) this.congestionByEdgeKey.delete(key);
    else this.congestionByEdgeKey.set(key, clamped);
  }

  public findNearestRoadNode(x: number, z: number, mode: NavigationTravelMode): RoadGraphNode {
    let best = ROAD_GRAPH_NODES[0];
    let bestDist = Infinity;
    for (const node of ROAD_GRAPH_NODES) {
      if (mode !== 'pedestrian' && node.walkingOnly) continue;
      const d = Math.hypot(node.x - x, node.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  /**
   * Computes a route using mode-appropriate transport layers:
   * - boat -> Phase 33 marine waterways only
   * - aircraft -> Phase 32 airports / helipads / flight corridors only
   * - public_transit -> Phase 34 unified bus/rail/ferry/walk planner
   * - pedestrian/car/motorcycle/bus/heavy_truck/taxi -> Road/Highway/Bridge/Tunnel graph with A*
   */
  public calculateRoute(
    startPos: Vector3Tuple,
    destPos: Vector3Tuple,
    mode: NavigationTravelMode = 'car',
    criterion: RouteOptimizationCriterion = 'fastest',
    gameHour = 12,
    avoidEdgeKeys?: Set<string>
  ): UnifiedRouteResult {
    // 1. Marine water-only routing
    if (mode === 'boat') {
      return this.calculateMarineNavigation(startPos, destPos);
    }

    // 2. Aviation flight-path routing
    if (mode === 'aircraft') {
      return this.calculateAviationNavigation(startPos, destPos);
    }

    // 3. Multi-modal Public Transit routing
    if (mode === 'public_transit') {
      return this.calculatePublicTransitNavigation(startPos, destPos, gameHour);
    }

    // 4. Road / Pedestrian A* routing
    const startNode = this.findNearestRoadNode(startPos.x, startPos.z, mode);
    const endNode = this.findNearestRoadNode(destPos.x, destPos.z, mode);

    const gScore = new Map<string, number>();
    const fScore = new Map<string, number>();
    const prevMap = new Map<string, { prevId: string; edge: RoadGraphEdge }>();
    const openSet = new Set<string>([startNode.id]);
    const closedSet = new Set<string>();

    const maxSpeedForHeuristic =
      mode === 'pedestrian' ? 1.6 : mode === 'heavy_truck' ? 22.0 : 33.0;
    const heuristic = (n: RoadGraphNode) => {
      const dist = Math.hypot(endNode.x - n.x, endNode.z - n.z);
      return criterion === 'shortest' ? dist : dist / maxSpeedForHeuristic;
    };

    gScore.set(startNode.id, 0);
    fScore.set(startNode.id, heuristic(startNode));

    while (openSet.size > 0) {
      let currentId: string | null = null;
      let bestF = Infinity;
      for (const id of openSet) {
        const f = fScore.get(id) ?? Infinity;
        if (f < bestF) {
          bestF = f;
          currentId = id;
        }
      }
      if (!currentId || currentId === endNode.id) break;
      openSet.delete(currentId);
      closedSet.add(currentId);

      const neighbors = ADJACENCY.get(currentId) ?? [];
      const curG = gScore.get(currentId) ?? Infinity;

      for (const adj of neighbors) {
        if (closedSet.has(adj.neighborId)) continue;
        if (this.blockedEdgeKeys.has(adj.edgeKey)) continue;
        if (!isEdgeAllowedForMode(adj.edge, mode)) continue;

        const neighborNode = NODE_BY_ID.get(adj.neighborId);
        if (!neighborNode) continue;
        if (mode !== 'pedestrian' && neighborNode.walkingOnly) continue;

        const penalty = modeRestrictionPenalty(adj.edge, mode);
        const altPenalty = avoidEdgeKeys?.has(adj.edgeKey) ? 2.8 : 1.0;
        const congestion = this.congestionByEdgeKey.get(adj.edgeKey) ?? 0;
        const speed = Math.max(
          1.2,
          edgeSpeedMpsForRoadType(adj.edge.roadType, mode) * (1 - congestion * 0.45)
        );
        const stepCost =
          criterion === 'shortest'
            ? adj.lengthM * penalty * altPenalty
            : (adj.lengthM / speed) * penalty * altPenalty;

        const tentativeG = curG + stepCost;
        if (tentativeG < (gScore.get(adj.neighborId) ?? Infinity)) {
          prevMap.set(adj.neighborId, { prevId: currentId, edge: adj.edge });
          gScore.set(adj.neighborId, tentativeG);
          fScore.set(adj.neighborId, tentativeG + heuristic(neighborNode));
          openSet.add(adj.neighborId);
        }
      }
    }

    const reached = startNode.id === endNode.id || prevMap.has(endNode.id);
    if (!reached) {
      const directDist = Math.round(Math.hypot(destPos.x - startPos.x, destPos.z - startPos.z));
      const bearing = bearingDegBetween(startPos, destPos);
      return {
        valid: false,
        mode,
        criterion,
        waypoints: [startPos, destPos],
        nodeIds: [startNode.id],
        totalDistanceMeters: directDist,
        remainingDistanceMeters: directDist,
        estimatedTravelSeconds: Math.max(1, Math.round(directDist / 12)),
        progressPercent: 0,
        bearingDegrees: bearing,
        nextTurnInstruction: 'Route blocked by closure — no alternate road found',
        turns: [],
        crossesBridge: false,
        passesTunnel: false,
        usesRestrictedBypass: false,
        arrived: false,
      };
    }

    const nodeIds: string[] = [];
    const edgesUsed: RoadGraphEdge[] = [];
    let crossesBridge = false;
    let passesTunnel = false;
    let usesRestrictedBypass = false;

    let cursor: string | undefined = endNode.id;
    while (cursor) {
      nodeIds.unshift(cursor);
      const step = prevMap.get(cursor);
      if (!step) break;
      edgesUsed.unshift(step.edge);
      if (step.edge.isBridge) crossesBridge = true;
      if (step.edge.isTunnel) passesTunnel = true;
      if (mode === 'heavy_truck' && (step.edge.roadType === 'highway' || step.edge.roadType === 'industrial')) {
        usesRestrictedBypass = true;
      }
      cursor = step.prevId;
    }

    const waypoints: Vector3Tuple[] = [
      { x: startPos.x, y: groundHeightAt(startPos.x, startPos.z), z: startPos.z },
    ];
    for (const id of nodeIds) {
      const n = NODE_BY_ID.get(id);
      if (n) waypoints.push({ x: n.x, y: groundHeightAt(n.x, n.z), z: n.z });
    }
    let safeDestX = destPos.x;
    let safeDestZ = destPos.z;
    if (isInvalidNavigationPoint(safeDestX, safeDestZ, mode === 'pedestrian' ? 'walking' : 'driving')) {
      safeDestX = endNode.x;
      safeDestZ = endNode.z;
    }
    waypoints.push({ x: safeDestX, y: groundHeightAt(safeDestX, safeDestZ), z: safeDestZ });

    let totalDist = 0;
    let totalTimeSec = 0;
    const turns: TurnInstruction[] = [];
    let lastRoad = '';

    for (let i = 1; i < waypoints.length; i++) {
      const segLen = Math.hypot(
        waypoints[i].x - waypoints[i - 1].x,
        waypoints[i].z - waypoints[i - 1].z
      );
      const edge = edgesUsed[Math.min(Math.max(0, i - 2), Math.max(0, edgesUsed.length - 1))];
      const spd = edgeSpeedMpsForRoadType(edge?.roadType, mode);
      totalTimeSec += segLen / Math.max(1.2, spd);

      if (edge && edge.roadName !== lastRoad) {
        const maneuver: TurnInstruction['maneuver'] =
          turns.length === 0
            ? 'depart'
            : edge.isBridge
              ? 'bridge'
              : edge.isTunnel
                ? 'tunnel'
                : 'straight';
        turns.push({
          index: turns.length,
          roadName: edge.roadName,
          maneuver,
          instruction:
            maneuver === 'bridge'
              ? `Cross ${edge.roadName}`
              : maneuver === 'tunnel'
                ? `Enter ${edge.roadName}`
                : `Continue onto ${edge.roadName}`,
          distanceFromStartM: Math.round(totalDist),
          x: waypoints[i - 1].x,
          z: waypoints[i - 1].z,
        });
        lastRoad = edge.roadName;
      }
      totalDist += segLen;
    }

    turns.push({
      index: turns.length,
      roadName: 'Destination',
      maneuver: 'arrive',
      instruction: 'Arrive at destination',
      distanceFromStartM: Math.round(totalDist),
      x: safeDestX,
      z: safeDestZ,
    });

    const nextPt = waypoints[Math.min(1, waypoints.length - 1)];
    const bearing = bearingDegBetween(startPos, nextPt);
    const firstRoad = edgesUsed[0]?.roadName ?? 'Local Road';
    const arrived = totalDist < 24;
    const nextTurnInstruction = arrived
      ? 'Arrived at destination'
      : `Head ${cardinalFromBearing(bearing)} on ${firstRoad} (${totalDist >= 1000 ? `${(totalDist / 1000).toFixed(1)} km` : `${Math.round(totalDist)} m`})`;

    return {
      valid: true,
      mode,
      criterion,
      waypoints,
      nodeIds,
      totalDistanceMeters: Math.round(totalDist),
      remainingDistanceMeters: Math.round(totalDist),
      estimatedTravelSeconds: Math.max(1, Math.round(totalTimeSec)),
      progressPercent: arrived ? 100 : 0,
      bearingDegrees: Math.round(bearing),
      nextTurnInstruction,
      turns,
      crossesBridge,
      passesTunnel,
      usesRestrictedBypass,
      arrived,
    };
  }

  private calculateMarineNavigation(startPos: Vector3Tuple, destPos: Vector3Tuple): UnifiedRouteResult {
    let startFac = ISLAND_MARINE_FACILITIES[0];
    let endFac = ISLAND_MARINE_FACILITIES[0];
    let dStart = Infinity;
    let dEnd = Infinity;
    for (const f of ISLAND_MARINE_FACILITIES) {
      const ds = Math.hypot(f.dockX - startPos.x, f.dockZ - startPos.z);
      if (ds < dStart) {
        dStart = ds;
        startFac = f;
      }
      const de = Math.hypot(f.dockX - destPos.x, f.dockZ - destPos.z);
      if (de < dEnd) {
        dEnd = de;
        endFac = f;
      }
    }
    const seaRoute = computeMarineRoute(startFac.id, endFac.id);
    const waypoints: Vector3Tuple[] =
      seaRoute && seaRoute.waypoints.length >= 2
        ? seaRoute.waypoints.map((w) => ({ x: w.x, y: 0, z: w.z }))
        : [
            { x: startFac.dockX, y: 0, z: startFac.dockZ },
            { x: endFac.dockX, y: 0, z: endFac.dockZ },
          ];
    const dist = Math.round(
      seaRoute && seaRoute.distanceKm > 0
        ? seaRoute.distanceKm * 1000
        : Math.hypot(endFac.dockX - startFac.dockX, endFac.dockZ - startFac.dockZ)
    );
    const bearing = bearingDegBetween(waypoints[0], waypoints[Math.min(1, waypoints.length - 1)]);
    return {
      valid: Boolean(seaRoute?.reachable) || startFac.id === endFac.id,
      mode: 'boat',
      criterion: 'fastest',
      waypoints,
      nodeIds: [startFac.id, endFac.id],
      totalDistanceMeters: dist,
      remainingDistanceMeters: dist,
      estimatedTravelSeconds: Math.max(10, Math.round((seaRoute?.estimatedMinutes ?? 5) * 60)),
      progressPercent: 0,
      bearingDegrees: Math.round(bearing),
      nextTurnInstruction: `Sail ${cardinalFromBearing(bearing)} via Marine Channel toward ${endFac.name}`,
      turns: [
        {
          index: 0,
          roadName: `${startFac.name} Channel`,
          maneuver: 'depart',
          instruction: `Depart ${startFac.name} (Waterway Only)`,
          distanceFromStartM: 0,
          x: startFac.dockX,
          z: startFac.dockZ,
        },
        {
          index: 1,
          roadName: endFac.name,
          maneuver: 'arrive',
          instruction: `Dock at ${endFac.name}`,
          distanceFromStartM: dist,
          x: endFac.dockX,
          z: endFac.dockZ,
        },
      ],
      crossesBridge: false,
      passesTunnel: false,
      usesRestrictedBypass: false,
      arrived: dist < 35,
    };
  }

  private calculateAviationNavigation(startPos: Vector3Tuple, destPos: Vector3Tuple): UnifiedRouteResult {
    const airNodes = [
      ...ISLAND_AIRPORTS.map((a) => ({ id: a.id, name: a.name, x: a.x, y: a.y, z: a.z })),
      ...ISLAND_HELIPADS.map((h) => ({ id: h.id, name: h.name, x: h.x, y: h.y, z: h.z })),
    ];
    let originAir = airNodes[0];
    let destAir = airNodes[0];
    let bestO = Infinity;
    let bestD = Infinity;
    for (const n of airNodes) {
      const doDist = Math.hypot(n.x - startPos.x, n.z - startPos.z);
      if (doDist < bestO) {
        bestO = doDist;
        originAir = n;
      }
      const ddDist = Math.hypot(n.x - destPos.x, n.z - destPos.z);
      if (ddDist < bestD) {
        bestD = ddDist;
        destAir = n;
      }
    }
    const midX = (originAir.x + destAir.x) * 0.5;
    const midZ = (originAir.z + destAir.z) * 0.5;
    const cruiseAlt = 260;
    const waypoints: Vector3Tuple[] = [
      { x: originAir.x, y: originAir.y + 4, z: originAir.z },
      { x: midX, y: cruiseAlt, z: midZ },
      { x: destAir.x, y: destAir.y + 4, z: destAir.z },
    ];
    const dist = Math.round(Math.hypot(destAir.x - originAir.x, destAir.z - originAir.z));
    const bearing = bearingDegBetween(originAir, destAir);
    return {
      valid: true,
      mode: 'aircraft',
      criterion: 'fastest',
      waypoints,
      nodeIds: [originAir.id, destAir.id],
      totalDistanceMeters: dist,
      remainingDistanceMeters: dist,
      estimatedTravelSeconds: Math.max(15, Math.round(dist / 95)),
      progressPercent: 0,
      bearingDegrees: Math.round(bearing),
      nextTurnInstruction: `Fly heading ${Math.round(bearing)}° (${cardinalFromBearing(bearing)}) at ${cruiseAlt}m to ${destAir.name}`,
      turns: [
        {
          index: 0,
          roadName: originAir.name,
          maneuver: 'depart',
          instruction: `Takeoff clearance from ${originAir.name}`,
          distanceFromStartM: 0,
          x: originAir.x,
          z: originAir.z,
        },
        {
          index: 1,
          roadName: destAir.name,
          maneuver: 'arrive',
          instruction: `Approach & land at ${destAir.name}`,
          distanceFromStartM: dist,
          x: destAir.x,
          z: destAir.z,
        },
      ],
      crossesBridge: false,
      passesTunnel: false,
      usesRestrictedBypass: false,
      arrived: dist < 80,
    };
  }

  private calculatePublicTransitNavigation(
    startPos: Vector3Tuple,
    destPos: Vector3Tuple,
    gameHour: number
  ): UnifiedRouteResult {
    const plan = planMultiModalTransitJourney(startPos, destPos, gameHour, 'balanced');
    const waypoints: Vector3Tuple[] = [startPos];
    const turns: TurnInstruction[] = [];
    let runningM = 0;

    for (const leg of plan.legs) {
      waypoints.push(leg.fromPos, leg.toPos);
      turns.push({
        index: turns.length,
        roadName: leg.routeName,
        maneuver: leg.mode === 'walk' ? 'straight' : 'transfer',
        instruction: `${leg.routeCode ? `[${leg.routeCode}] ` : ''}${leg.fromLabel} → ${leg.toLabel}`,
        distanceFromStartM: runningM,
        x: leg.fromPos.x,
        z: leg.fromPos.z,
      });
      runningM += leg.distanceMeters;
    }

    const bearing = bearingDegBetween(startPos, waypoints[Math.min(1, waypoints.length - 1)]);
    return {
      valid: plan.valid,
      mode: 'public_transit',
      criterion: 'fastest',
      waypoints,
      nodeIds: plan.legs.map((l) => l.routeCode ?? l.mode),
      totalDistanceMeters: plan.totalDistanceMeters,
      remainingDistanceMeters: plan.totalDistanceMeters,
      estimatedTravelSeconds: plan.totalDurationMinutes * 60,
      progressPercent: 0,
      bearingDegrees: Math.round(bearing),
      nextTurnInstruction: plan.summary,
      turns,
      crossesBridge: false,
      passesTunnel: false,
      usesRestrictedBypass: false,
      arrived: plan.totalDistanceMeters < 24,
      transitSummary: plan.summary,
    };
  }

  public computeAlternativeRoutes(
    startPos: Vector3Tuple,
    destPos: Vector3Tuple,
    mode: NavigationTravelMode = 'car',
    gameHour = 12
  ): UnifiedRouteResult[] {
    const fastest = this.calculateRoute(startPos, destPos, mode, 'fastest', gameHour);
    const results: UnifiedRouteResult[] = [fastest];

    if (mode === 'boat' || mode === 'aircraft' || mode === 'public_transit') {
      return results;
    }

    const shortest = this.calculateRoute(startPos, destPos, mode, 'shortest', gameHour);
    if (shortest.valid && shortest.nodeIds.join(',') !== fastest.nodeIds.join(',')) {
      results.push(shortest);
    }

    // Alternate corridor penalizing middle edges of fastest route
    if (fastest.nodeIds.length >= 4) {
      const penalize = new Set<string>();
      const startMid = Math.floor(fastest.nodeIds.length * 0.3);
      const endMid = Math.ceil(fastest.nodeIds.length * 0.7);
      for (let i = startMid; i < endMid - 1; i++) {
        penalize.add(makeEdgeKey(fastest.nodeIds[i], fastest.nodeIds[i + 1]));
      }
      const alt = this.calculateRoute(startPos, destPos, mode, 'fastest', gameHour, penalize);
      if (alt.valid && !results.some((r) => r.nodeIds.join(',') === alt.nodeIds.join(','))) {
        results.push(alt);
      }
    }

    return results;
  }

  public setDestination(
    origin: Vector3Tuple,
    dest: Vector3Tuple,
    label: string,
    mode: NavigationTravelMode = 'car',
    criterion: RouteOptimizationCriterion = 'fastest',
    gameHour = 12
  ): ActiveNavigationSession {
    const alts = this.computeAlternativeRoutes(origin, dest, mode, gameHour);
    const chosen =
      criterion === 'shortest' && alts.length > 1 ? alts[1] : alts[0];
    this.session = {
      active: true,
      destination: { ...dest },
      destinationLabel: label,
      mode,
      criterion,
      route: chosen,
      alternatives: alts,
      lastCalculatedOrigin: { ...origin },
      closureVersionAtCalc: this.closureVersion,
      recalculationCount: 1,
    };
    return this.session;
  }

  public cancelNavigation(): void {
    this.session = {
      active: false,
      destination: null,
      destinationLabel: '',
      mode: this.session.mode,
      criterion: this.session.criterion,
      route: null,
      alternatives: [],
      lastCalculatedOrigin: null,
      closureVersionAtCalc: this.closureVersion,
      recalculationCount: 0,
    };
  }

  /**
   * Event-driven live GPS update: updates progress & ETA every tick cheaply,
   * and ONLY recalculates Dijkstra/A* when off-route (>85m), mode changed, or closures changed.
   */
  public updateLiveNavigation(
    playerPos: Vector3Tuple,
    mode?: NavigationTravelMode,
    gameHour = 12
  ): ActiveNavigationSession {
    if (!this.session.active || !this.session.destination || !this.session.route) {
      return this.session;
    }

    const activeMode = mode ?? this.session.mode;
    const distToDest = Math.hypot(
      this.session.destination.x - playerPos.x,
      this.session.destination.z - playerPos.z
    );

    if (distToDest < 24) {
      this.session.route = {
        ...this.session.route,
        remainingDistanceMeters: Math.round(distToDest),
        estimatedTravelSeconds: 0,
        progressPercent: 100,
        arrived: true,
        nextTurnInstruction: `Arrived at ${this.session.destinationLabel || 'destination'}`,
      };
      return this.session;
    }

    const offRouteDist = minDistanceToPolylineMeters(
      playerPos.x,
      playerPos.z,
      this.session.route.waypoints
    );
    const closuresChanged = this.session.closureVersionAtCalc !== this.closureVersion;
    const modeChanged = activeMode !== this.session.mode;

    if (closuresChanged || modeChanged || offRouteDist > 85) {
      const reason = closuresChanged
        ? 'Road closure reroute'
        : modeChanged
          ? `Mode switched to ${activeMode}`
          : 'Off-route recalculation';
      const recalculated = this.calculateRoute(
        playerPos,
        this.session.destination,
        activeMode,
        this.session.criterion,
        gameHour
      );
      recalculated.recalculatedReason = reason;
      this.session.mode = activeMode;
      this.session.route = recalculated;
      this.session.lastCalculatedOrigin = { ...playerPos };
      this.session.closureVersionAtCalc = this.closureVersion;
      this.session.recalculationCount += 1;
      return this.session;
    }

    // Lightweight in-place progress update without recalculating graph
    const total = Math.max(1, this.session.route.totalDistanceMeters);
    const remaining = Math.min(total, Math.round(distToDest * 1.12));
    const progress = Math.max(0, Math.min(99, Math.round(((total - remaining) / total) * 100)));
    const avgSpd = activeMode === 'pedestrian' ? 1.55 : activeMode === 'aircraft' ? 95 : 17.5;
    this.session.route = {
      ...this.session.route,
      remainingDistanceMeters: remaining,
      estimatedTravelSeconds: Math.max(1, Math.round(remaining / avgSpd)),
      progressPercent: progress,
      bearingDegrees: Math.round(bearingDegBetween(playerPos, this.session.destination)),
    };
    return this.session;
  }

  public getSession(): ActiveNavigationSession {
    return this.session;
  }
}

export const globalUnifiedNavRouter = new UnifiedNavigationRouter();
