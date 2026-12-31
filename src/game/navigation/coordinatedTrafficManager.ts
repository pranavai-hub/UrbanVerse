import { Vector3Tuple } from '../../types/game';
import { ISLAND_SETTLEMENTS } from '../world/islandGeography';
import { isInvalidNavigationPoint } from './GPSManager';
import {
  getUnifiedTransportGraphSummary,
  globalUnifiedNavRouter,
} from './unifiedTransportGraph';

// ============================================================================
// PHASE 35 — COORDINATED TRAFFIC SIGNALS, REGIONAL DENSITY & PEDESTRIAN FLOW
// ============================================================================

export type SignalAspect = 'green' | 'amber' | 'red';
export type PedestrianSignalAspect = 'walk' | 'flashing_dont_walk' | 'dont_walk';
export type JunctionControlType = 'traffic_signal' | 'stop_sign' | 'give_way' | 'pedestrian_crossing';

export interface RegionalTrafficProfile {
  settlementId: string;
  settlementName: string;
  zoneCategory: 'metropolitan' | 'commercial' | 'suburban' | 'industrial' | 'resort' | 'rural';
  baseDensity: number; // 0..1
  peakMultiplier: number;
  nightMultiplier: number;
  currentDensity: number;
  congestionIndex: number; // 0..1
  averageSpeedKmh: number;
}

export interface CoordinatedIntersectionState {
  id: string;
  name: string;
  settlementId: string;
  controlType: JunctionControlType;
  x: number;
  z: number;
  cycleSeconds: number;
  phaseOffsetSeconds: number;
  nsSignal: SignalAspect;
  ewSignal: SignalAspect;
  pedestrianNs: PedestrianSignalAspect;
  pedestrianEw: PedestrianSignalAspect;
  emergencyPreemption: boolean;
  closed: boolean;
}

export type TrafficVehicleBehavior =
  | 'cruising'
  | 'approaching_signal'
  | 'queued_red_light'
  | 'yielding_vehicle'
  | 'turning'
  | 'merging'
  | 'parked';

export interface CoordinatedTrafficVehicle {
  id: string;
  settlementId: string;
  vehicleClass: 'car' | 'bus' | 'taxi' | 'truck' | 'motorcycle';
  corridorX: number;
  laneOffsetX: number;
  z: number;
  dirZ: 1 | -1;
  minZ: number;
  maxZ: number;
  desiredSpeedMps: number;
  currentSpeedMps: number;
  behavior: TrafficVehicleBehavior;
  minHeadwayM: number;
  queuedAtIntersectionId: string | null;
}

export interface PedestrianNavigationResult {
  nextPos: Vector3Tuple;
  waitingAtCrosswalk: boolean;
  avoidedObstacle: boolean;
}

const SETTLEMENT_ZONE_CATEGORY: Record<string, RegionalTrafficProfile['zoneCategory']> = {
  vice_bay_city: 'metropolitan',
  metrovale_city: 'metropolitan',
  dreamland_entertainment: 'commercial',
  urbanverse_airport: 'commercial',
  ironridge_industrial: 'industrial',
  port_royale_harbor: 'industrial',
  sunridge_hills: 'suburban',
  riverview_town: 'suburban',
  paradise_beach: 'resort',
  oceanview_bay: 'resort',
  silver_sands_beach: 'resort',
  zenith_lake: 'resort',
  frostpeak_mountains: 'rural',
  evergreen_forest: 'rural',
  westridge_cliffs: 'rural',
  greenfield_farms: 'rural',
  eastern_frontier: 'rural',
};

const BASE_DENSITY_BY_CATEGORY: Record<RegionalTrafficProfile['zoneCategory'], number> = {
  metropolitan: 0.78,
  commercial: 0.68,
  industrial: 0.62,
  suburban: 0.48,
  resort: 0.52,
  rural: 0.22,
};

export function computeRegionalTrafficDensity(
  settlementId: string,
  gameHour: number
): RegionalTrafficProfile {
  const settlement =
    ISLAND_SETTLEMENTS.find((s) => s.id === settlementId) ?? ISLAND_SETTLEMENTS[0];
  const zoneCategory = SETTLEMENT_ZONE_CATEGORY[settlement.id] ?? 'rural';
  const baseDensity = BASE_DENSITY_BY_CATEGORY[zoneCategory];
  const h = ((gameHour % 24) + 24) % 24;

  let timeFactor = 0.85;
  if ((h >= 7.0 && h < 9.5) || (h >= 16.5 && h < 19.5)) {
    timeFactor = zoneCategory === 'metropolitan' || zoneCategory === 'commercial' ? 1.28 : 1.15;
  } else if (zoneCategory === 'industrial' && ((h >= 5.5 && h < 8.0) || (h >= 15.0 && h < 17.5))) {
    timeFactor = 1.24;
  } else if (zoneCategory === 'resort' && h >= 11.0 && h < 21.0) {
    timeFactor = 1.18;
  } else if (h >= 23.0 || h < 5.0) {
    timeFactor = 0.34;
  }

  const currentDensity = Math.max(0.08, Math.min(0.98, baseDensity * timeFactor));
  const congestionIndex = Math.max(0, Math.min(1, (currentDensity - 0.35) / 0.65));
  const freeFlowKmh = zoneCategory === 'rural' ? 74 : zoneCategory === 'industrial' ? 58 : 52;
  const averageSpeedKmh = Math.max(16, Math.round(freeFlowKmh * (1 - congestionIndex * 0.52)));

  return {
    settlementId: settlement.id,
    settlementName: settlement.name,
    zoneCategory,
    baseDensity,
    peakMultiplier: 1.28,
    nightMultiplier: 0.34,
    currentDensity: Number(currentDensity.toFixed(2)),
    congestionIndex: Number(congestionIndex.toFixed(2)),
    averageSpeedKmh,
  };
}

export const INITIAL_COORDINATED_INTERSECTIONS: Array<
  Omit<
    CoordinatedIntersectionState,
    'nsSignal' | 'ewSignal' | 'pedestrianNs' | 'pedestrianEw' | 'emergencyPreemption' | 'closed'
  >
> = [
  { id: 'sig_vb_north', name: 'Ocean Drive & Hospital Blvd', settlementId: 'vice_bay_city', controlType: 'traffic_signal', x: 0, z: -40, cycleSeconds: 44, phaseOffsetSeconds: 0 },
  { id: 'sig_vb_central', name: 'Ocean Drive & Central Plaza', settlementId: 'vice_bay_city', controlType: 'traffic_signal', x: 0, z: 0, cycleSeconds: 44, phaseOffsetSeconds: 6 },
  { id: 'sig_vb_south', name: 'Ocean Drive & Financial Way', settlementId: 'vice_bay_city', controlType: 'traffic_signal', x: 0, z: 40, cycleSeconds: 44, phaseOffsetSeconds: 12 },
  { id: 'sig_vb_west_mall', name: 'Coral Galleria Pedestrian Crossing', settlementId: 'vice_bay_city', controlType: 'pedestrian_crossing', x: -42, z: 18, cycleSeconds: 34, phaseOffsetSeconds: 4 },
  { id: 'sig_mv_central', name: 'Sovereign Financial Central', settlementId: 'metrovale_city', controlType: 'traffic_signal', x: -2400, z: -5400, cycleSeconds: 48, phaseOffsetSeconds: 0 },
  { id: 'sig_mv_civic', name: 'Metrovale Civic & Hospital Junction', settlementId: 'metrovale_city', controlType: 'traffic_signal', x: -2400, z: -5300, cycleSeconds: 48, phaseOffsetSeconds: 8 },
  { id: 'sig_sr_main', name: 'Sunridge Main Blvd & Maple Ave', settlementId: 'sunridge_hills', controlType: 'stop_sign', x: -13665, z: 5400, cycleSeconds: 32, phaseOffsetSeconds: 0 },
  { id: 'sig_ir_spine', name: 'Ironridge Central Logistics Crossing', settlementId: 'ironridge_industrial', controlType: 'traffic_signal', x: -1100, z: -3300, cycleSeconds: 42, phaseOffsetSeconds: 5 },
  { id: 'sig_ap_departures', name: 'Airport Departures Loop Control', settlementId: 'urbanverse_airport', controlType: 'traffic_signal', x: -17400, z: -2332, cycleSeconds: 36, phaseOffsetSeconds: 3 },
  { id: 'sig_dl_welcome', name: 'Dreamland Welcome Plaza Crossing', settlementId: 'dreamland_entertainment', controlType: 'pedestrian_crossing', x: 2450, z: -4800, cycleSeconds: 36, phaseOffsetSeconds: 2 },
  { id: 'sig_pr_quay', name: 'Port Royale Quay Intermodal Junction', settlementId: 'port_royale_harbor', controlType: 'traffic_signal', x: 3400, z: 7420, cycleSeconds: 46, phaseOffsetSeconds: 7 },
  { id: 'sig_rv_bridge', name: 'Riverview High St Give-Way Junction', settlementId: 'riverview_town', controlType: 'give_way', x: -17200, z: -7055, cycleSeconds: 30, phaseOffsetSeconds: 0 },
];

export class CoordinatedTrafficController {
  private readonly intersections: CoordinatedIntersectionState[] = [];
  private readonly vehicles: CoordinatedTrafficVehicle[] = [];
  private elapsedSec = 0;

  constructor() {
    for (const def of INITIAL_COORDINATED_INTERSECTIONS) {
      this.intersections.push({
        ...def,
        nsSignal: 'green',
        ewSignal: 'red',
        pedestrianNs: 'walk',
        pedestrianEw: 'dont_walk',
        emergencyPreemption: false,
        closed: false,
      });
    }
    this.seedTrafficFleet();
  }

  private seedTrafficFleet(): void {
    const classes: CoordinatedTrafficVehicle['vehicleClass'][] = [
      'car',
      'taxi',
      'bus',
      'car',
      'truck',
      'motorcycle',
    ];
    // Vice Bay Ocean Drive coordinated multi-lane traffic
    for (let i = 0; i < 12; i++) {
      const dirZ: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneOffsetX = dirZ === 1 ? -3.1 : 3.1;
      const cls = classes[i % classes.length];
      this.vehicles.push({
        id: `ctraf_vb_${i + 1}`,
        settlementId: 'vice_bay_city',
        vehicleClass: cls,
        corridorX: 0,
        laneOffsetX,
        z: -85 + i * 16,
        dirZ,
        minZ: -95,
        maxZ: 120,
        desiredSpeedMps: cls === 'truck' ? 10.5 : cls === 'bus' ? 11.2 : 13.5,
        currentSpeedMps: 10.0,
        behavior: i === 11 ? 'parked' : 'cruising',
        minHeadwayM: cls === 'bus' || cls === 'truck' ? 13.5 : 9.5,
        queuedAtIntersectionId: null,
      });
    }

    // Metrovale Financial Blvd coordinated traffic
    for (let i = 0; i < 6; i++) {
      const dirZ: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const cls = classes[(i + 1) % classes.length];
      this.vehicles.push({
        id: `ctraf_mv_${i + 1}`,
        settlementId: 'metrovale_city',
        vehicleClass: cls,
        corridorX: -2400,
        laneOffsetX: dirZ === 1 ? -3.2 : 3.2,
        z: -5490 + i * 32,
        dirZ,
        minZ: -5505,
        maxZ: -5280,
        desiredSpeedMps: 13.0,
        currentSpeedMps: 9.5,
        behavior: 'cruising',
        minHeadwayM: 10.0,
        queuedAtIntersectionId: null,
      });
    }
  }

  public setEmergencyPreemption(intersectionId: string, active: boolean): void {
    const inter = this.intersections.find((i) => i.id === intersectionId);
    if (inter) inter.emergencyPreemption = active;
  }

  public setIntersectionClosed(intersectionId: string, closed: boolean): void {
    const inter = this.intersections.find((i) => i.id === intersectionId);
    if (inter) inter.closed = closed;
  }

  public step(dtSec: number, gameHour: number): void {
    const dt = Math.min(0.4, Math.max(0.001, dtSec));
    this.elapsedSec += dt;

    // 1. Advance coordinated signal green-wave phases
    for (const inter of this.intersections) {
      if (inter.closed) {
        inter.nsSignal = 'red';
        inter.ewSignal = 'red';
        inter.pedestrianNs = 'dont_walk';
        inter.pedestrianEw = 'dont_walk';
        continue;
      }
      if (inter.emergencyPreemption) {
        inter.nsSignal = 'green';
        inter.ewSignal = 'red';
        inter.pedestrianNs = 'dont_walk';
        inter.pedestrianEw = 'dont_walk';
        continue;
      }

      const t = (this.elapsedSec + inter.phaseOffsetSeconds) % inter.cycleSeconds;
      const half = inter.cycleSeconds * 0.5;
      const amberWindow = 3.5;

      if (t < half - amberWindow) {
        inter.nsSignal = 'green';
        inter.ewSignal = 'red';
        inter.pedestrianNs = t < half - amberWindow - 4 ? 'walk' : 'flashing_dont_walk';
        inter.pedestrianEw = 'dont_walk';
      } else if (t < half) {
        inter.nsSignal = 'amber';
        inter.ewSignal = 'red';
        inter.pedestrianNs = 'dont_walk';
        inter.pedestrianEw = 'dont_walk';
      } else if (t < inter.cycleSeconds - amberWindow) {
        inter.nsSignal = 'red';
        inter.ewSignal = 'green';
        inter.pedestrianNs = 'dont_walk';
        inter.pedestrianEw = t < inter.cycleSeconds - amberWindow - 4 ? 'walk' : 'flashing_dont_walk';
      } else {
        inter.nsSignal = 'red';
        inter.ewSignal = 'amber';
        inter.pedestrianNs = 'dont_walk';
        inter.pedestrianEw = 'dont_walk';
      }
    }

    // 2. Step lane-following vehicles with spacing, red-light queuing, and density speed scaling
    const densityCache = new Map<string, RegionalTrafficProfile>();
    for (const veh of this.vehicles) {
      if (veh.behavior === 'parked') {
        veh.currentSpeedMps = 0;
        continue;
      }
      let prof = densityCache.get(veh.settlementId);
      if (!prof) {
        prof = computeRegionalTrafficDensity(veh.settlementId, gameHour);
        densityCache.set(veh.settlementId, prof);
      }

      let targetSpeed = veh.desiredSpeedMps * (1 - prof.congestionIndex * 0.35);
      veh.behavior = 'cruising';
      veh.queuedAtIntersectionId = null;

      // Check upcoming coordinated signals in same corridor
      for (const inter of this.intersections) {
        if (Math.abs(inter.x - veh.corridorX) > 12) continue;
        const aheadDist = (inter.z - veh.z) * veh.dirZ;
        if (aheadDist > 2.5 && aheadDist < 16 && (inter.nsSignal !== 'green' || inter.closed)) {
          if (aheadDist < 8.5) {
            targetSpeed = 0;
            veh.behavior = 'queued_red_light';
            veh.queuedAtIntersectionId = inter.id;
          } else {
            targetSpeed = Math.min(targetSpeed, 4.0);
            veh.behavior = 'approaching_signal';
          }
          break;
        }
      }

      // Maintain safe lane spacing behind leading vehicle in same lane/direction
      for (const other of this.vehicles) {
        if (other.id === veh.id || other.behavior === 'parked') continue;
        if (other.corridorX !== veh.corridorX || other.dirZ !== veh.dirZ) continue;
        const gap = (other.z - veh.z) * veh.dirZ;
        if (gap > 0 && gap < veh.minHeadwayM) {
          targetSpeed = 0;
          veh.behavior = 'yielding_vehicle';
          break;
        } else if (gap > 0 && gap < veh.minHeadwayM * 1.6) {
          targetSpeed = Math.min(targetSpeed, other.currentSpeedMps);
        }
      }

      const accel = targetSpeed > veh.currentSpeedMps ? 4.5 : 8.5;
      if (veh.currentSpeedMps < targetSpeed) {
        veh.currentSpeedMps = Math.min(targetSpeed, veh.currentSpeedMps + accel * dt);
      } else {
        veh.currentSpeedMps = Math.max(targetSpeed, veh.currentSpeedMps - accel * dt);
      }

      veh.z += veh.dirZ * veh.currentSpeedMps * dt;
      if (veh.z > veh.maxZ) veh.z = veh.minZ;
      if (veh.z < veh.minZ) veh.z = veh.maxZ;
    }
  }

  /**
   * Computes a safe NPC pedestrian step along sidewalks/crosswalks while respecting
   * pedestrian walk signals and avoiding buildings, water, and oncoming vehicles.
   */
  public computeSafePedestrianStep(
    pos: Vector3Tuple,
    target: Vector3Tuple,
    dtSec: number,
    walkSpeedMps = 1.45
  ): PedestrianNavigationResult {
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.2) {
      return { nextPos: { ...pos }, waitingAtCrosswalk: false, avoidedObstacle: false };
    }

    const stepDist = Math.min(dist, walkSpeedMps * Math.max(0.01, dtSec));
    const nx = dx / dist;
    const nz = dz / dist;

    // Check if about to cross a signalized carriageway when pedestrian signal is dont_walk
    for (const inter of this.intersections) {
      if (Math.hypot(pos.x - inter.x, pos.z - inter.z) < 12) {
        const crossingEW = Math.abs(nx) > Math.abs(nz);
        const aspect = crossingEW ? inter.pedestrianEw : inter.pedestrianNs;
        if (aspect === 'dont_walk' && Math.abs(pos.x - inter.x) > 5.5 && Math.abs(pos.x + nx * stepDist - inter.x) < 5.5) {
          return { nextPos: { ...pos }, waitingAtCrosswalk: true, avoidedObstacle: false };
        }
      }
    }

    // Try straight step, then lateral sidewalk offsets if blocked by building/water/vehicle
    const candidateAngles = [0, 0.45, -0.45, 0.9, -0.9];
    for (let i = 0; i < candidateAngles.length; i++) {
      const a = candidateAngles[i];
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const cx = pos.x + (nx * cos - nz * sin) * stepDist;
      const cz = pos.z + (nx * sin + nz * cos) * stepDist;

      if (isInvalidNavigationPoint(cx, cz, 'walking')) continue;

      const nearMovingVehicle = this.vehicles.some(
        (v) =>
          v.currentSpeedMps > 1.0 &&
          Math.hypot(cx - (v.corridorX + v.laneOffsetX), cz - v.z) < 3.2
      );
      if (nearMovingVehicle) continue;

      return {
        nextPos: { x: cx, y: pos.y, z: cz },
        waitingAtCrosswalk: false,
        avoidedObstacle: i > 0,
      };
    }

    return { nextPos: { ...pos }, waitingAtCrosswalk: false, avoidedObstacle: true };
  }

  public getIntersections(): readonly CoordinatedIntersectionState[] {
    return this.intersections;
  }

  public getVehicles(): readonly CoordinatedTrafficVehicle[] {
    return this.vehicles;
  }

  public getRegionalTrafficSummary(gameHour: number): RegionalTrafficProfile[] {
    return ISLAND_SETTLEMENTS.slice(0, 17).map((s) =>
      computeRegionalTrafficDensity(s.id, gameHour)
    );
  }
}

export const globalCoordinatedTraffic = new CoordinatedTrafficController();

export function auditUnifiedNavigationAndTraffic(): {
  valid: boolean;
  graphSummary: ReturnType<typeof getUnifiedTransportGraphSummary>;
  intersectionCount: number;
  coordinatedVehicleCount: number;
  regionalProfilesCount: number;
  issues: string[];
} {
  const issues: string[] = [];
  const graphSummary = getUnifiedTransportGraphSummary();

  if (graphSummary.roadNodes < 300 || graphSummary.roadEdges < 350) {
    issues.push('Road graph unexpectedly small');
  }
  if (graphSummary.railStations < 15 || graphSummary.marineFacilities < 10 || graphSummary.airports < 2) {
    issues.push('Unified graph missing rail, marine, or aviation layers');
  }
  if (graphSummary.busStops < 25 || graphSummary.interchangeHubs < 8) {
    issues.push('Unified graph missing public transit layer');
  }

  // Quick routing sanity check across car, boat, aircraft, public_transit
  const carRoute = globalUnifiedNavRouter.calculateRoute(
    { x: 0, y: 0, z: 0 },
    { x: -2400, y: 8, z: -5400 },
    'car',
    'fastest'
  );
  if (!carRoute.valid || carRoute.waypoints.length < 3) {
    issues.push('Unified car route Vice Bay -> Metrovale invalid');
  }

  const profiles = globalCoordinatedTraffic.getRegionalTrafficSummary(8.5);
  if (profiles.length < 17) {
    issues.push('Regional traffic profiles missing locations');
  }

  return {
    valid: issues.length === 0,
    graphSummary,
    intersectionCount: globalCoordinatedTraffic.getIntersections().length,
    coordinatedVehicleCount: globalCoordinatedTraffic.getVehicles().length,
    regionalProfilesCount: profiles.length,
    issues,
  };
}
