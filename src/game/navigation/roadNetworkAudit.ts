import { IslandRoadType, SettlementLocation } from '../world/islandGeography';
import type { RoadGraphEdge, RoadGraphNode } from './GPSManager';

export type RoadSurfaceCategory = 'asphalt' | 'concrete' | 'gravel' | 'earth';

export interface RoadCategoryVisualSpec {
  roadType: IslandRoadType;
  label: string;
  lanes: number;
  defaultHalfWidthM: number;
  shoulderWidthM: number;
  speedLimitKmh: number;
  surfaceCategory: RoadSurfaceCategory;
  surfaceHex: number;
  mapHex: string;
  minimapHex: string;
  centerLineHex: number;
  hasCenterLine: boolean;
  hasEdgeLines: boolean;
  hasSidewalk: boolean;
  hasCurbs: boolean;
  hasGuardrails: boolean;
  walkingOnlyDefault?: boolean;
}

export const ROAD_CATEGORY_SPECS: Record<IslandRoadType, RoadCategoryVisualSpec> = {
  highway: {
    roadType: 'highway',
    label: 'Express Highway',
    lanes: 4,
    defaultHalfWidthM: 15,
    shoulderWidthM: 2.6,
    speedLimitKmh: 120,
    surfaceCategory: 'asphalt',
    surfaceHex: 0x263140,
    mapHex: '#f8fafc',
    minimapHex: '#94a3b8',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: false,
    hasCurbs: false,
    hasGuardrails: true,
  },
  main: {
    roadType: 'main',
    label: 'Main Arterial Road',
    lanes: 2,
    defaultHalfWidthM: 11,
    shoulderWidthM: 1.4,
    speedLimitKmh: 80,
    surfaceCategory: 'asphalt',
    surfaceHex: 0x2e3948,
    mapHex: '#e2e8f0',
    minimapHex: '#64748b',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: false,
  },
  commercial: {
    roadType: 'commercial',
    label: 'Commercial Boulevard',
    lanes: 2,
    defaultHalfWidthM: 9.5,
    shoulderWidthM: 1.2,
    speedLimitKmh: 50,
    surfaceCategory: 'asphalt',
    surfaceHex: 0x334155,
    mapHex: '#f472b6',
    minimapHex: '#cbd5e1',
    centerLineHex: 0xfef08a,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: false,
  },
  residential: {
    roadType: 'residential',
    label: 'Residential Street',
    lanes: 2,
    defaultHalfWidthM: 8,
    shoulderWidthM: 0.9,
    speedLimitKmh: 50,
    surfaceCategory: 'asphalt',
    surfaceHex: 0x3b4758,
    mapHex: '#cbd5e1',
    minimapHex: '#64748b',
    centerLineHex: 0xe2e8f0,
    hasCenterLine: false,
    hasEdgeLines: true,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: false,
  },
  industrial: {
    roadType: 'industrial',
    label: 'Industrial Haul Road',
    lanes: 2,
    defaultHalfWidthM: 10.5,
    shoulderWidthM: 1.8,
    speedLimitKmh: 65,
    surfaceCategory: 'concrete',
    surfaceHex: 0x475569,
    mapHex: '#fbbf24',
    minimapHex: '#a16207',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: false,
    hasCurbs: true,
    hasGuardrails: true,
  },
  coastal: {
    roadType: 'coastal',
    label: 'Coastal Scenic Road',
    lanes: 2,
    defaultHalfWidthM: 10.5,
    shoulderWidthM: 1.8,
    speedLimitKmh: 65,
    surfaceCategory: 'asphalt',
    surfaceHex: 0x334155,
    mapHex: '#22d3ee',
    minimapHex: '#38bdf8',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: true,
  },
  airport: {
    roadType: 'airport',
    label: 'Airport Service & Terminal Road',
    lanes: 2,
    defaultHalfWidthM: 11,
    shoulderWidthM: 2.0,
    speedLimitKmh: 70,
    surfaceCategory: 'concrete',
    surfaceHex: 0x3f4c5e,
    mapHex: '#60a5fa',
    minimapHex: '#60a5fa',
    centerLineHex: 0xfef08a,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: false,
  },
  port: {
    roadType: 'port',
    label: 'Harbor & Freight Quay Road',
    lanes: 2,
    defaultHalfWidthM: 10.5,
    shoulderWidthM: 1.6,
    speedLimitKmh: 60,
    surfaceCategory: 'concrete',
    surfaceHex: 0x445264,
    mapHex: '#2dd4bf',
    minimapHex: '#14b8a6',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: false,
    hasCurbs: true,
    hasGuardrails: true,
  },
  rural: {
    roadType: 'rural',
    label: 'Rural Country Road',
    lanes: 2,
    defaultHalfWidthM: 8,
    shoulderWidthM: 1.1,
    speedLimitKmh: 65,
    surfaceCategory: 'gravel',
    surfaceHex: 0x7c6a52,
    mapHex: '#d6d3d1',
    minimapHex: '#a8a29e',
    centerLineHex: 0xfef3c7,
    hasCenterLine: false,
    hasEdgeLines: false,
    hasSidewalk: false,
    hasCurbs: false,
    hasGuardrails: false,
  },
  farm: {
    roadType: 'farm',
    label: 'Agricultural & Ranch Lane',
    lanes: 2,
    defaultHalfWidthM: 7.5,
    shoulderWidthM: 1.2,
    speedLimitKmh: 50,
    surfaceCategory: 'gravel',
    surfaceHex: 0x857056,
    mapHex: '#a3e635',
    minimapHex: '#84cc16',
    centerLineHex: 0xfef3c7,
    hasCenterLine: false,
    hasEdgeLines: false,
    hasSidewalk: false,
    hasCurbs: false,
    hasGuardrails: false,
  },
  forest: {
    roadType: 'forest',
    label: 'Forestry & Timber Access Road',
    lanes: 2,
    defaultHalfWidthM: 7.5,
    shoulderWidthM: 1.0,
    speedLimitKmh: 55,
    surfaceCategory: 'gravel',
    surfaceHex: 0x6b5c48,
    mapHex: '#4ade80',
    minimapHex: '#22c55e',
    centerLineHex: 0xfef3c7,
    hasCenterLine: false,
    hasEdgeLines: false,
    hasSidewalk: false,
    hasCurbs: false,
    hasGuardrails: false,
  },
  mountain: {
    roadType: 'mountain',
    label: 'Mountain Pass & Cliff Highway',
    lanes: 2,
    defaultHalfWidthM: 10.5,
    shoulderWidthM: 1.6,
    speedLimitKmh: 60,
    surfaceCategory: 'asphalt',
    surfaceHex: 0x333c48,
    mapHex: '#cbd5e1',
    minimapHex: '#78716c',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: false,
    hasCurbs: false,
    hasGuardrails: true,
  },
  dirt_gravel: {
    roadType: 'dirt_gravel',
    label: 'Unpaved Dirt & Gravel Track',
    lanes: 1,
    defaultHalfWidthM: 6,
    shoulderWidthM: 0.8,
    speedLimitKmh: 50,
    surfaceCategory: 'earth',
    surfaceHex: 0x8a6d4b,
    mapHex: '#d97706',
    minimapHex: '#b45309',
    centerLineHex: 0x000000,
    hasCenterLine: false,
    hasEdgeLines: false,
    hasSidewalk: false,
    hasCurbs: false,
    hasGuardrails: false,
  },
  pedestrian: {
    roadType: 'pedestrian',
    label: 'Pedestrian Walkway & Pier',
    lanes: 1,
    defaultHalfWidthM: 4,
    shoulderWidthM: 0.4,
    speedLimitKmh: 20,
    surfaceCategory: 'concrete',
    surfaceHex: 0x94a3b8,
    mapHex: '#fde047',
    minimapHex: '#facc15',
    centerLineHex: 0xffffff,
    hasCenterLine: false,
    hasEdgeLines: false,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: false,
    walkingOnlyDefault: true,
  },
  bridge: {
    roadType: 'bridge',
    label: 'Highway & River Bridge',
    lanes: 2,
    defaultHalfWidthM: 13,
    shoulderWidthM: 1.8,
    speedLimitKmh: 90,
    surfaceCategory: 'concrete',
    surfaceHex: 0x334155,
    mapHex: '#38bdf8',
    minimapHex: '#38bdf8',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: true,
  },
  tunnel: {
    roadType: 'tunnel',
    label: 'Mountain & Civic Tunnel',
    lanes: 2,
    defaultHalfWidthM: 11,
    shoulderWidthM: 1.5,
    speedLimitKmh: 70,
    surfaceCategory: 'concrete',
    surfaceHex: 0x1e293b,
    mapHex: '#fb923c',
    minimapHex: '#fb923c',
    centerLineHex: 0xfacc15,
    hasCenterLine: true,
    hasEdgeLines: true,
    hasSidewalk: true,
    hasCurbs: true,
    hasGuardrails: true,
  },
};

export function getRoadCategorySpec(roadType: IslandRoadType): RoadCategoryVisualSpec {
  return ROAD_CATEGORY_SPECS[roadType] ?? ROAD_CATEGORY_SPECS.main;
}

export function getSpeedLimitForRoadType(roadType: IslandRoadType): number {
  return getRoadCategorySpec(roadType).speedLimitKmh;
}

export interface RoadNetworkIntegrityAudit {
  totalNodes: number;
  totalEdges: number;
  drivableEdges: number;
  walkingOnlyEdges: number;
  invalidEdgeEndpoints: Array<{ from: string; to: string; roadName: string }>;
  duplicateEdgePairs: Array<{ a: string; b: string }>;
  connectedComponents: number;
  orphanedNodeIds: string[];
  unservedSettlementIds: string[];
  settlementsWithoutLocalSpurs: string[];
  roadTypeCounts: Record<IslandRoadType, number>;
  isFullyConnected: boolean;
}

export function auditRoadNetworkIntegrity(
  nodes: RoadGraphNode[],
  edges: RoadGraphEdge[],
  settlements: SettlementLocation[]
): RoadNetworkIntegrityAudit {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) {
    adj.set(n.id, new Set());
  }

  const invalidEdgeEndpoints: Array<{ from: string; to: string; roadName: string }> = [];
  const seenPairs = new Set<string>();
  const duplicateEdgePairs: Array<{ a: string; b: string }> = [];
  const roadTypeCounts = {} as Record<IslandRoadType, number>;
  for (const rt of Object.keys(ROAD_CATEGORY_SPECS) as IslandRoadType[]) {
    roadTypeCounts[rt] = 0;
  }

  let drivableEdges = 0;
  let walkingOnlyEdges = 0;

  for (const edge of edges) {
    const rt = edge.roadType ?? (edge.isBridge ? 'bridge' : edge.isTunnel ? 'tunnel' : 'main');
    roadTypeCounts[rt] = (roadTypeCounts[rt] ?? 0) + 1;
    if (edge.walkingOnly) walkingOnlyEdges++;
    else drivableEdges++;

    if (!nodeMap.has(edge.from) || !nodeMap.has(edge.to)) {
      invalidEdgeEndpoints.push({ from: edge.from, to: edge.to, roadName: edge.roadName });
      continue;
    }

    const pairKey = edge.from < edge.to ? `${edge.from}::${edge.to}` : `${edge.to}::${edge.from}`;
    if (seenPairs.has(pairKey)) {
      duplicateEdgePairs.push({ a: edge.from, b: edge.to });
    } else {
      seenPairs.add(pairKey);
    }

    adj.get(edge.from)!.add(edge.to);
    adj.get(edge.to)!.add(edge.from);
  }

  const visited = new Set<string>();
  let connectedComponents = 0;
  const orphanedNodeIds: string[] = [];

  for (const n of nodes) {
    if ((adj.get(n.id)?.size ?? 0) === 0) {
      orphanedNodeIds.push(n.id);
    }
    if (visited.has(n.id)) continue;
    connectedComponents++;
    const stack = [n.id];
    visited.add(n.id);
    while (stack.length > 0) {
      const cur = stack.pop()!;
      for (const next of adj.get(cur) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }
  }

  const unservedSettlementIds: string[] = [];
  const settlementsWithoutLocalSpurs: string[] = [];
  for (const s of settlements) {
    let nearbyCount = 0;
    let closest = Infinity;
    for (const n of nodes) {
      if (n.walkingOnly) continue;
      const d = Math.hypot(n.x - s.x, n.z - s.z);
      if (d < closest) closest = d;
      if (d <= 450) nearbyCount++;
    }
    if (closest > 250) {
      unservedSettlementIds.push(s.id);
    }
    if (nearbyCount < 2) {
      settlementsWithoutLocalSpurs.push(s.id);
    }
  }

  return {
    totalNodes: nodes.length,
    totalEdges: edges.length,
    drivableEdges,
    walkingOnlyEdges,
    invalidEdgeEndpoints,
    duplicateEdgePairs,
    connectedComponents,
    orphanedNodeIds,
    unservedSettlementIds,
    settlementsWithoutLocalSpurs,
    roadTypeCounts,
    isFullyConnected:
      connectedComponents === 1 &&
      invalidEdgeEndpoints.length === 0 &&
      orphanedNodeIds.length === 0 &&
      unservedSettlementIds.length === 0,
  };
}
