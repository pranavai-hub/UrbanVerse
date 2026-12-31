// ============================================================================
// PHASE 130 — ADVANCED TRAFFIC INTELLIGENCE & ROAD INFRASTRUCTURE SYSTEM
// 13 road classes, 7 road surfaces, adaptive signal controller (emergency
// priority + night amber mode), parking lots, Traffic Management Centre feed,
// maintenance zones, and weather/rush-hour speed & spacing modifiers.
// ============================================================================

export type RoadClass130 =
  | 'urban_street'
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'multi_lane'
  | 'highway'
  | 'expressway'
  | 'service_road'
  | 'elevated'
  | 'underpass'
  | 'tunnel'
  | 'bridge'
  | 'roundabout';

export type RoadSurface130 = 'asphalt' | 'concrete' | 'cobblestone' | 'brick' | 'gravel' | 'dirt' | 'worn';

export type SignalAspect130 = 'green' | 'yellow' | 'red' | 'amber_flash';

export interface TrafficJunction130 {
  id: string;
  name: string;
  district: string;
  aspect: SignalAspect130;
  pedestrianWalk: boolean;
  queueVehicles: number;
  emergencyPriority: boolean;
}

export interface ParkingFacility130 {
  id: string;
  name: string;
  type: 'street' | 'public_lot' | 'multi_storey' | 'underground' | 'mall' | 'airport' | 'residential' | 'commercial';
  totalSpaces: number;
  occupiedSpaces: number;
}

export interface RoadMaintenanceWork130 {
  id: string;
  roadName: string;
  type: 'pothole_repair' | 'resurfacing' | 'lane_closure' | 'inspection';
  severity: 'low' | 'moderate' | 'high';
  active: boolean;
}

export interface TrafficSnapshotP130 {
  version: 1;
  junctions: TrafficJunction130[];
  parking: ParkingFacility130[];
  maintenance: RoadMaintenanceWork130[];
  seq: number;
}

export const ROAD_CLASSES_130: readonly RoadClass130[] = [
  'urban_street',
  'residential',
  'commercial',
  'industrial',
  'multi_lane',
  'highway',
  'expressway',
  'service_road',
  'elevated',
  'underpass',
  'tunnel',
  'bridge',
  'roundabout',
] as const;

export const ROAD_SURFACES_130: readonly RoadSurface130[] = [
  'asphalt',
  'concrete',
  'cobblestone',
  'brick',
  'gravel',
  'dirt',
  'worn',
] as const;

export function computeTrafficSafetyFactors130(params: { gameHour: number; weather: string; activeClosures: number }) {
  const isRush = (params.gameHour >= 7.5 && params.gameHour <= 9.5) || (params.gameHour >= 16.5 && params.gameHour <= 19.0);
  const badWeather = params.weather === 'rain' || params.weather === 'heavy_rain' || params.weather === 'storm' || params.weather === 'fog' || params.weather === 'snow';
  const speedScale = Number((1 - (isRush ? 0.18 : 0) - (badWeather ? 0.16 : 0) - Math.min(0.2, params.activeClosures * 0.05)).toFixed(2));
  const safeFollowingGapM = Math.round(7 + (badWeather ? 5 : 0) + (isRush ? 2 : 0));
  return { isRushHour: isRush, weatherSlowdown: badWeather, speedScale: Math.max(0.45, speedScale), safeFollowingGapM };
}

export class TrafficIntelligencePhase130 {
  private junctions: TrafficJunction130[] = [
    { id: 'jnc_ocean_1', name: 'Ocean Drive & Coral Blvd', district: 'Vice Bay Central', aspect: 'green', pedestrianWalk: false, queueVehicles: 5, emergencyPriority: false },
    { id: 'jnc_city_hall', name: 'City Hall Plaza Crossing', district: 'Civic Quarter', aspect: 'red', pedestrianWalk: true, queueVehicles: 7, emergencyPriority: false },
    { id: 'jnc_metro_core', name: 'Metrovale Ring Interchange', district: 'Metrovale Core', aspect: 'green', pedestrianWalk: false, queueVehicles: 9, emergencyPriority: false },
    { id: 'jnc_harbour_ramp', name: 'Port Royale Freight Gate', district: 'Port Royale', aspect: 'yellow', pedestrianWalk: false, queueVehicles: 4, emergencyPriority: false },
  ];
  private parking: ParkingFacility130[] = [
    { id: 'pk_ocean', name: 'Ocean Drive Street Bays', type: 'street', totalSpaces: 42, occupiedSpaces: 28 },
    { id: 'pk_coral_mall', name: 'Coral Galleria Multi-Storey', type: 'multi_storey', totalSpaces: 240, occupiedSpaces: 164 },
    { id: 'pk_civic_ug', name: 'City Hall Underground Deck', type: 'underground', totalSpaces: 120, occupiedSpaces: 72 },
    { id: 'pk_airport', name: 'UrbanVerse Intl Terminal Lot', type: 'airport', totalSpaces: 380, occupiedSpaces: 215 },
    { id: 'pk_sunridge', name: 'Sunridge Residential Court', type: 'residential', totalSpaces: 64, occupiedSpaces: 39 },
    { id: 'pk_ironridge', name: 'Ironridge Commercial Depot', type: 'commercial', totalSpaces: 110, occupiedSpaces: 74 },
  ];
  private maintenance: RoadMaintenanceWork130[] = [
    { id: 'rm_1', roadName: 'South Causeway Bridge Lane 2', type: 'resurfacing', severity: 'moderate', active: true },
    { id: 'rm_2', roadName: 'Ironridge Feeder Rd', type: 'pothole_repair', severity: 'low', active: true },
  ];
  private seq = 3;

  public getJunctions(): TrafficJunction130[] {
    return this.junctions.map((j) => ({ ...j }));
  }

  public getParking(): ParkingFacility130[] {
    return this.parking.map((p) => ({ ...p }));
  }

  public getMaintenance(): RoadMaintenanceWork130[] {
    return this.maintenance.map((m) => ({ ...m }));
  }

  public cycleSignals(gameHour = 12): void {
    const nightMode = gameHour >= 23 || gameHour < 5;
    for (const j of this.junctions) {
      if (j.emergencyPriority) {
        j.aspect = 'green';
        j.pedestrianWalk = false;
        continue;
      }
      if (nightMode) {
        j.aspect = 'amber_flash';
        j.pedestrianWalk = false;
        continue;
      }
      if (j.aspect === 'green') {
        j.aspect = 'yellow';
        j.pedestrianWalk = false;
      } else if (j.aspect === 'yellow') {
        j.aspect = 'red';
        j.pedestrianWalk = true;
      } else {
        j.aspect = 'green';
        j.pedestrianWalk = false;
      }
    }
  }

  public setEmergencyPriority(junctionId: string, enabled: boolean): boolean {
    const j = this.junctions.find((x) => x.id === junctionId);
    if (!j) return false;
    j.emergencyPriority = enabled;
    if (enabled) {
      j.aspect = 'green';
      j.pedestrianWalk = false;
    }
    return true;
  }

  public toggleMaintenanceComplete(id: string): boolean {
    const m = this.maintenance.find((x) => x.id === id);
    if (!m) return false;
    m.active = !m.active;
    return true;
  }

  public addRoadClosure(roadName: string): RoadMaintenanceWork130 {
    const item: RoadMaintenanceWork130 = {
      id: `rm_${this.seq++}`,
      roadName: roadName.trim() || 'West Harbour Link',
      type: 'lane_closure',
      severity: 'high',
      active: true,
    };
    this.maintenance.unshift(item);
    return item;
  }

  public getManagementCentreFeed(gameHour = 12, weather = 'clear') {
    const activeClosures = this.maintenance.filter((m) => m.active).length;
    const safety = computeTrafficSafetyFactors130({ gameHour, weather, activeClosures });
    const avgQueue = Math.round(this.junctions.reduce((s, j) => s + j.queueVehicles, 0) / Math.max(1, this.junctions.length));
    const openSpaces = this.parking.reduce((s, p) => s + (p.totalSpaces - p.occupiedSpaces), 0);
    return {
      ...safety,
      avgQueue,
      activeClosures,
      openParkingSpaces: openSpaces,
      congestionLabel: avgQueue >= 9 ? 'Heavy' : avgQueue >= 6 ? 'Moderate' : 'Flowing',
    };
  }

  public getAuditSummary() {
    return {
      roadClassesCount: ROAD_CLASSES_130.length,
      roadSurfacesCount: ROAD_SURFACES_130.length,
      junctionsCount: this.junctions.length,
      parkingLotsCount: this.parking.length,
      activeMaintenance: this.maintenance.filter((m) => m.active).length,
    };
  }

  public exportSnapshot(): TrafficSnapshotP130 {
    return { version: 1, junctions: this.getJunctions(), parking: this.getParking(), maintenance: this.getMaintenance(), seq: this.seq };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<TrafficSnapshotP130>;
    if (snap.version !== 1) return false;
    if (Array.isArray(snap.junctions) && snap.junctions.length > 0) this.junctions = snap.junctions.map((j) => ({ ...j }));
    if (Array.isArray(snap.parking) && snap.parking.length > 0) this.parking = snap.parking.map((p) => ({ ...p }));
    if (Array.isArray(snap.maintenance)) this.maintenance = snap.maintenance.map((m) => ({ ...m }));
    if (typeof snap.seq === 'number' && Number.isFinite(snap.seq)) this.seq = Math.max(1, Math.floor(snap.seq));
    return true;
  }
}
