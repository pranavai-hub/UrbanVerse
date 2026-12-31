import { ISLAND_HIGHWAY_SEGMENTS } from '../navigation/GPSManager';
import { type HighwaySegmentSpec, sampleBiomeAndHeight, sampleWaterBodyAt } from './islandGeography';

export type BridgeArchStyle =
  | 'suspension'
  | 'cable_stayed'
  | 'steel_arch'
  | 'concrete_viaduct'
  | 'timber_rural';

export interface IslandBridgeStructure {
  segmentId: string;
  name: string;
  archStyle: BridgeArchStyle;
  spanMeters: number;
  deckClearanceMeters: number;
  pylonCount: number;
  towerHeightMeters: number;
  hasPedestrianWalkway: boolean;
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

export interface IslandTunnelStructure {
  segmentId: string;
  name: string;
  lengthMeters: number;
  boreHeightMeters: number;
  boreWidthMeters: number;
  lightingSpacingMeters: number;
  rockPortalStyle: 'alpine_granite' | 'glacier_basalt' | 'reinforced_concrete';
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

export interface ScenicOverlookPad {
  id: string;
  name: string;
  x: number;
  z: number;
  viewYawRad: number;
  elevationMeters: number;
}

export interface IslandMountainPass {
  id: string;
  name: string;
  region: string;
  segmentIds: string[];
  maxElevationMeters: number;
  maxGradePct: number;
  switchbackCount: number;
  hasRockfallWall: boolean;
  overlooks: ScenicOverlookPad[];
}

export interface InfrastructureGeometryAuditResult {
  totalSegmentsChecked: number;
  bridgeCount: number;
  tunnelCount: number;
  mountainPassCount: number;
  bridgeStylesPresent: BridgeArchStyle[];
  unbridgedWaterSegmentIds: string[];
  steepGradeSegmentIds: string[];
  maxRoadGradePct: number;
  minBridgeWaterClearanceMeters: number;
  minTunnelClearanceMeters: number;
}

const BRIDGE_STYLE_BY_SEGMENT_ID: Record<string, BridgeArchStyle> = {
  hwy_dreamland_lake_n__hwy_dreamland_lake_s: 'suspension',
  hwy_redwood_bridge__hwy_sr_hub: 'suspension',
  hwy_port_bridge__hwy_port_bridge_e: 'cable_stayed',
  hwy_clearwater_bridge__hwy_clearwater_fjord: 'cable_stayed',
  hwy_riverview_bridge__hwy_riverview: 'steel_arch',
  hwy_fp_pass_mid__hwy_fp_gorge_bridge: 'steel_arch',
  hwy_zenith_bridge__hwy_zenith_lake: 'concrete_viaduct',
  hwy_airport_river_e__hwy_airport_river_w: 'concrete_viaduct',
  hwy_westridge_river_e__hwy_westridge_river_w: 'concrete_viaduct',
  hwy_lakewood_bridge__hwy_greenfield: 'concrete_viaduct',
  hwy_mistwood_bridge_w__hwy_mistwood_bridge: 'timber_rural',
};

function inferBridgeStyle(seg: HighwaySegmentSpec): BridgeArchStyle {
  const mapped = BRIDGE_STYLE_BY_SEGMENT_ID[seg.id];
  if (mapped) return mapped;
  const span = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
  if (span >= 2400) return 'suspension';
  if (span >= 1400) return 'steel_arch';
  if (seg.roadType === 'rural' || seg.roadType === 'forest') return 'timber_rural';
  return 'concrete_viaduct';
}

export const ISLAND_BRIDGE_STRUCTURES: IslandBridgeStructure[] = ISLAND_HIGHWAY_SEGMENTS
  .filter((seg) => Boolean(seg.isBridge))
  .map((seg) => {
    const span = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
    const archStyle = inferBridgeStyle(seg);
    const pylonCount =
      archStyle === 'suspension' || archStyle === 'cable_stayed'
        ? 2
        : archStyle === 'steel_arch'
          ? 2
          : Math.max(2, Math.min(10, Math.floor(span / 260)));
    const towerHeightMeters =
      archStyle === 'suspension'
        ? 38
        : archStyle === 'cable_stayed'
          ? 32
          : archStyle === 'steel_arch'
            ? 24
            : archStyle === 'timber_rural'
              ? 4.2
              : 14;
    return {
      segmentId: seg.id,
      name: seg.name,
      archStyle,
      spanMeters: Math.round(span),
      deckClearanceMeters: seg.bridgeDeckY ?? 10,
      pylonCount,
      towerHeightMeters,
      hasPedestrianWalkway: archStyle !== 'timber_rural',
      ax: seg.ax,
      az: seg.az,
      bx: seg.bx,
      bz: seg.bz,
    };
  });

const BRIDGE_BY_SEGMENT_ID = new Map(ISLAND_BRIDGE_STRUCTURES.map((b) => [b.segmentId, b]));

export function getBridgeStructureForSegment(segmentId: string): IslandBridgeStructure | null {
  return BRIDGE_BY_SEGMENT_ID.get(segmentId) ?? null;
}

export const ISLAND_TUNNEL_STRUCTURES: IslandTunnelStructure[] = ISLAND_HIGHWAY_SEGMENTS
  .filter((seg) => Boolean(seg.isTunnel))
  .map((seg) => {
    const len = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
    const isGlacier = seg.id.includes('silverhorn');
    return {
      segmentId: seg.id,
      name: seg.name,
      lengthMeters: Math.round(len),
      boreHeightMeters: 7.4,
      boreWidthMeters: Math.max(20, seg.halfWidth * 1.9),
      lightingSpacingMeters: 48,
      rockPortalStyle: isGlacier ? 'glacier_basalt' : 'alpine_granite',
      ax: seg.ax,
      az: seg.az,
      bx: seg.bx,
      bz: seg.bz,
    };
  });

const TUNNEL_BY_SEGMENT_ID = new Map(ISLAND_TUNNEL_STRUCTURES.map((t) => [t.segmentId, t]));

export function getTunnelStructureForSegment(segmentId: string): IslandTunnelStructure | null {
  return TUNNEL_BY_SEGMENT_ID.get(segmentId) ?? null;
}

export const ISLAND_MOUNTAIN_PASSES: IslandMountainPass[] = [
  {
    id: 'pass_frostpeak_zenith',
    name: 'Frostpeak Switchback Mountain Pass',
    region: 'Northpoint Alpine Range',
    segmentIds: [
      'hwy_frostpeak__hwy_fp_pass_hairpin_w',
      'hwy_fp_pass_hairpin_w__hwy_fp_pass_upper',
      'hwy_fp_pass_upper__hwy_fp_pass_lower_w',
      'hwy_fp_pass_lower_w__hwy_fp_pass_mid',
      'hwy_fp_pass_mid__hwy_fp_gorge_bridge',
      'hwy_fp_gorge_bridge__hwy_zenith_west_shore',
      'hwy_zenith_west_shore__hwy_zenith_lake',
    ],
    maxElevationMeters: 395,
    maxGradePct: 12.5,
    switchbackCount: 4,
    hasRockfallWall: true,
    overlooks: [
      {
        id: 'overlook_fp_hairpin_west',
        name: 'Frostpeak West Panorama Turnout',
        x: -13200,
        z: -8600,
        viewYawRad: -0.9,
        elevationMeters: 303,
      },
      {
        id: 'overlook_fp_lower_gorge',
        name: 'Frostpeak Gorge Vista Overlook',
        x: -13000,
        z: -7550,
        viewYawRad: 0.45,
        elevationMeters: 160,
      },
    ],
  },
  {
    id: 'pass_high_alpine_ridgeway',
    name: 'High Alpine Switchback Ridgeway',
    region: 'Frostpeak–Silverhorn Divide',
    segmentIds: [
      'hwy_frostpeak__hwy_fp_west_ridge',
      'hwy_fp_west_ridge__hwy_fp_alpine_saddle',
      'hwy_fp_alpine_saddle__hwy_np_mountain_hub',
      'hwy_np_mountain_hub__hwy_silverhorn_tunnel',
    ],
    maxElevationMeters: 395,
    maxGradePct: 11.5,
    switchbackCount: 3,
    hasRockfallWall: true,
    overlooks: [
      {
        id: 'overlook_alpine_saddle',
        name: 'Northpoint High Alpine Saddle Turnout',
        x: -17400,
        z: -13600,
        viewYawRad: -0.65,
        elevationMeters: 92,
      },
    ],
  },
  {
    id: 'pass_westridge_cliff',
    name: 'Westridge Coastal Cliff Road',
    region: 'Westridge Pacific Escarpment',
    segmentIds: ['hwy_airport__hwy_westridge'],
    maxElevationMeters: 62,
    maxGradePct: 9.0,
    switchbackCount: 1,
    hasRockfallWall: false,
    overlooks: [
      {
        id: 'overlook_westridge_cliff',
        name: 'Westridge Pacific Ocean Overlook',
        x: -21400,
        z: -800,
        viewYawRad: Math.PI * 0.5,
        elevationMeters: 44,
      },
    ],
  },
  {
    id: 'pass_evergreen_approach',
    name: 'Evergreen–Frostpeak Alpine Approach',
    region: 'Evergreen Timber Uplands',
    segmentIds: ['hwy_evergreen__hwy_frostpeak_tunnel', 'hwy_evergreen__hwy_zenith_bridge'],
    maxElevationMeters: 190,
    maxGradePct: 14.5,
    switchbackCount: 2,
    hasRockfallWall: true,
    overlooks: [
      {
        id: 'overlook_evergreen_portal',
        name: 'Frostpeak South Tunnel Portal Rest Area',
        x: -9100,
        z: -8300,
        viewYawRad: 0.35,
        elevationMeters: 189,
      },
    ],
  },
];

const MOUNTAIN_PASS_SEGMENTS = new Set(ISLAND_MOUNTAIN_PASSES.flatMap((p) => p.segmentIds));

export function isSegmentInMountainPass(segmentId: string): boolean {
  return MOUNTAIN_PASS_SEGMENTS.has(segmentId);
}

/**
 * Full-island engineering validation verifying zero unbridged water crossings,
 * <= 15.5% maximum grades across every roadway, positive bridge water clearance,
 * and open-bore tunnel heights across all 2,050+ km² infrastructure corridors.
 */
export function auditInfrastructureGeometry(): InfrastructureGeometryAuditResult {
  const unbridgedWaterSegmentIds: string[] = [];
  const steepGradeSegmentIds: string[] = [];
  let maxRoadGradePct = 0;
  let minBridgeWaterClearanceMeters = Infinity;

  for (const seg of ISLAND_HIGHWAY_SEGMENTS) {
    const dx = seg.bx - seg.ax;
    const dz = seg.bz - seg.az;
    const len = Math.hypot(dx, dz);
    const steps = Math.max(12, Math.ceil(len / 40));

    let segMaxGrade = 0;
    let unbridgedHits = 0;
    let prevH = sampleBiomeAndHeight(seg.ax, seg.az).height;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = seg.ax + dx * t;
      const z = seg.az + dz * t;
      const sample = sampleBiomeAndHeight(x, z);
      const stepDist = len / steps;
      const grade = (Math.abs(sample.height - prevH) / stepDist) * 100;
      if (grade > segMaxGrade) segMaxGrade = grade;
      prevH = sample.height;

      const wb = sampleWaterBodyAt(x, z);
      if (seg.isBridge) {
        if (wb.inWater) {
          const clearance = sample.height - wb.waterSurfaceY;
          if (clearance < minBridgeWaterClearanceMeters) {
            minBridgeWaterClearanceMeters = clearance;
          }
        }
      } else if (!seg.isTunnel) {
        if (wb.inWater || wb.bedElevationOffset < -0.25) {
          unbridgedHits++;
        }
      }
    }

    if (segMaxGrade > maxRoadGradePct) maxRoadGradePct = segMaxGrade;
    if (segMaxGrade > 15.5) steepGradeSegmentIds.push(seg.id);
    if (unbridgedHits > 0) unbridgedWaterSegmentIds.push(seg.id);
  }

  const minTunnelClearanceMeters = ISLAND_TUNNEL_STRUCTURES.reduce(
    (minH, t) => Math.min(minH, t.boreHeightMeters),
    Infinity
  );

  const bridgeStylesPresent = Array.from(
    new Set(ISLAND_BRIDGE_STRUCTURES.map((b) => b.archStyle))
  );

  return {
    totalSegmentsChecked: ISLAND_HIGHWAY_SEGMENTS.length,
    bridgeCount: ISLAND_BRIDGE_STRUCTURES.length,
    tunnelCount: ISLAND_TUNNEL_STRUCTURES.length,
    mountainPassCount: ISLAND_MOUNTAIN_PASSES.length,
    bridgeStylesPresent,
    unbridgedWaterSegmentIds,
    steepGradeSegmentIds,
    maxRoadGradePct: Number(maxRoadGradePct.toFixed(2)),
    minBridgeWaterClearanceMeters:
      minBridgeWaterClearanceMeters === Infinity
        ? 0
        : Number(minBridgeWaterClearanceMeters.toFixed(2)),
    minTunnelClearanceMeters:
      minTunnelClearanceMeters === Infinity ? 0 : minTunnelClearanceMeters,
  };
}
