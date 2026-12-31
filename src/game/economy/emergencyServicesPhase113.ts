import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 113 — ADVANCED POLICE STATIONS, FIRE STATIONS & EMERGENCY INFRASTRUCTURE
// Unified fictional emergency coordination linking police HQ, fire/rescue
// stations, and ambulance stations (reusing Phase 110 healthcare facilities).
// Non-graphic, safety-focused incident simulation.
// ============================================================================

export type EmergencyStationType113 =
  | 'police_hq'
  | 'police_station'
  | 'fire_hq'
  | 'fire_station'
  | 'rescue_centre'
  | 'ambulance_station';

export type IncidentType113 =
  | 'road_accident'
  | 'fire_alert'
  | 'medical_assist'
  | 'missing_person'
  | 'public_safety'
  | 'infra_emergency'
  | 'weather_alert';

export type IncidentStatus113 = 'notified' | 'assigned' | 'en_route' | 'on_scene' | 'resolved';

export interface EmergencyStation113 {
  id: string;
  name: string;
  type: EmergencyStationType113;
  department: 'police' | 'fire_rescue' | 'ems';
  settlementId: PopulationSettlementId;
  buildingId: string;
  enterable: boolean;
  personnelOnDuty: number;
  vehiclesTotal: number;
  vehiclesAvailable: number;
  linkedHealthcareFacilityId?: string;
  shiftLabel: string;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface EmergencyIncident113 {
  incidentId: string;
  type: IncidentType113;
  department: 'police' | 'fire_rescue' | 'ems';
  assignedStationId: string;
  assignedStationName: string;
  districtLabel: string;
  summary: string;
  priority: 'routine' | 'priority' | 'urgent';
  status: IncidentStatus113;
  responseEtaMin: number;
  day: number;
}

export interface EmergencySnapshotP113 {
  version: 1;
  lastSettledDay: number;
  incSeq: number;
  safetyIndexPct: number;
  avgResponseMin: number;
  stations: Array<{ id: string; vehiclesAvailable: number }>;
  incidents: EmergencyIncident113[];
}

const INCIDENT_DEPT: Record<IncidentType113, 'police' | 'fire_rescue' | 'ems'> = {
  road_accident: 'police',
  fire_alert: 'fire_rescue',
  medical_assist: 'ems',
  missing_person: 'police',
  public_safety: 'police',
  infra_emergency: 'fire_rescue',
  weather_alert: 'fire_rescue',
};

const INCIDENT_ORDER: IncidentStatus113[] = ['notified', 'assigned', 'en_route', 'on_scene', 'resolved'];

export class EmergencyServicesPhase113 {
  private stations: EmergencyStation113[] = [];
  private incidents: EmergencyIncident113[] = [];
  private safetyIndexPct = 90;
  private avgResponseMin = 5.4;
  private lastSettledDay = 0;
  private incSeq = 1;

  constructor() {
    this.seedStations();
  }

  private seedStations(): void {
    this.stations = [
      {
        id: 'em_vb_police_hq',
        name: 'Vice Bay District Police Headquarters',
        type: 'police_hq',
        department: 'police',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_police_hq',
        enterable: true,
        personnelOnDuty: 48,
        vehiclesTotal: 14,
        vehiclesAvailable: 11,
        shiftLabel: '24/7 Alpha/Bravo/Charlie',
        lodTier: 'nearby_detailed',
      },
      {
        id: 'em_mv_police_station',
        name: 'Metrovale Community Police Station',
        type: 'police_station',
        department: 'police',
        settlementId: 'metrovale_city',
        buildingId: 'bldg_mv_police',
        enterable: true,
        personnelOnDuty: 26,
        vehiclesTotal: 8,
        vehiclesAvailable: 7,
        shiftLabel: '24/7 Patrol Rotation',
        lodTier: 'regional_aggregated',
      },
      {
        id: 'em_vb_fire_hq',
        name: 'Vice Bay Central Fire & Rescue HQ',
        type: 'fire_hq',
        department: 'fire_rescue',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_fire_hq',
        enterable: true,
        personnelOnDuty: 36,
        vehiclesTotal: 9,
        vehiclesAvailable: 8,
        shiftLabel: '24h On/Off Watch',
        lodTier: 'nearby_detailed',
      },
      {
        id: 'em_ir_fire_station',
        name: 'Ironridge Industrial Fire Station',
        type: 'fire_station',
        department: 'fire_rescue',
        settlementId: 'ironridge_industrial',
        buildingId: 'bldg_ir_fire',
        enterable: true,
        personnelOnDuty: 22,
        vehiclesTotal: 6,
        vehiclesAvailable: 5,
        shiftLabel: '24h Industrial Readiness',
        lodTier: 'regional_aggregated',
      },
      {
        id: 'em_fp_rescue',
        name: 'Frostpeak Alpine Rescue Centre',
        type: 'rescue_centre',
        department: 'fire_rescue',
        settlementId: 'frostpeak_mountains',
        buildingId: 'bldg_fp_rescue',
        enterable: true,
        personnelOnDuty: 16,
        vehiclesTotal: 5,
        vehiclesAvailable: 5,
        shiftLabel: 'Weather-Ready Shift',
        lodTier: 'distant_statistical',
      },
      {
        id: 'em_vb_ems_station',
        name: 'Vice Bay Central Ambulance Station',
        type: 'ambulance_station',
        department: 'ems',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_hospital',
        enterable: true,
        personnelOnDuty: 28,
        vehiclesTotal: 10,
        vehiclesAvailable: 9,
        linkedHealthcareFacilityId: 'hlth_vb_central_hospital',
        shiftLabel: '24/7 Paramedic Dispatch',
        lodTier: 'nearby_detailed',
      },
    ];
  }

  public getStations(): EmergencyStation113[] {
    return this.stations.map((s) => ({ ...s }));
  }

  public getIncidents(): EmergencyIncident113[] {
    return this.incidents.map((i) => ({ ...i }));
  }

  public createIncident(
    type: IncidentType113,
    districtLabel: string,
    summary: string,
    day: number,
    priority: EmergencyIncident113['priority'] = 'priority'
  ): { ok: boolean; incident: EmergencyIncident113 | null; message: string } {
    const dept = INCIDENT_DEPT[type];
    const station =
      this.stations.find((s) => s.department === dept && s.vehiclesAvailable > 0) ??
      this.stations.find((s) => s.department === dept);
    if (!station) return { ok: false, incident: null, message: 'No matching emergency station found.' };

    if (station.vehiclesAvailable > 0) {
      station.vehiclesAvailable -= 1;
    }
    const incident: EmergencyIncident113 = {
      incidentId: `CAD-${String(this.incSeq++).padStart(4, '0')}`,
      type,
      department: dept,
      assignedStationId: station.id,
      assignedStationName: station.name,
      districtLabel: districtLabel.trim() || 'Ocean Drive',
      summary: summary.trim() || `Fictional ${type.replace(/_/g, ' ')} response`,
      priority,
      status: 'assigned',
      responseEtaMin: priority === 'urgent' ? 3 : priority === 'priority' ? 5 : 8,
      day,
    };
    this.incidents.unshift(incident);
    if (this.incidents.length > 25) this.incidents.length = 25;
    return {
      ok: true,
      incident,
      message: `Dispatched ${station.name} for ${incident.incidentId} (ETA ${incident.responseEtaMin}m).`,
    };
  }

  public advanceIncident(incidentId: string): { ok: boolean; status?: IncidentStatus113; message: string } {
    const inc = this.incidents.find((i) => i.incidentId === incidentId);
    if (!inc) return { ok: false, message: 'Incident not found.' };
    const idx = INCIDENT_ORDER.indexOf(inc.status);
    if (idx === -1 || idx >= INCIDENT_ORDER.length - 1) {
      return { ok: false, status: inc.status, message: `${inc.incidentId} is already resolved.` };
    }
    inc.status = INCIDENT_ORDER[idx + 1];
    if (inc.status === 'resolved') {
      const st = this.stations.find((s) => s.id === inc.assignedStationId);
      if (st) st.vehiclesAvailable = Math.min(st.vehiclesTotal, st.vehiclesAvailable + 1);
      this.safetyIndexPct = Math.min(99, this.safetyIndexPct + 1);
      this.avgResponseMin = Math.max(3.2, Number((this.avgResponseMin - 0.1).toFixed(1)));
    }
    return { ok: true, status: inc.status, message: `${inc.incidentId} status updated to ${inc.status.replace('_', ' ')}.` };
  }

  public stepEmergencyDay(day: number): { settled: boolean; resolvedCount: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, resolvedCount: 0 };
    this.lastSettledDay = cleanDay;

    let resolvedCount = 0;
    for (const inc of this.incidents) {
      if (inc.status !== 'resolved') {
        const res = this.advanceIncident(inc.incidentId);
        if (res.status === 'resolved') resolvedCount += 1;
      }
    }
    return { settled: true, resolvedCount };
  }

  public getAuditSummary() {
    return {
      stationCount: this.stations.length,
      enterableCount: this.stations.filter((s) => s.enterable).length,
      totalPersonnel: this.stations.reduce((a, s) => a + s.personnelOnDuty, 0),
      vehiclesAvailable: this.stations.reduce((a, s) => a + s.vehiclesAvailable, 0),
      vehiclesTotal: this.stations.reduce((a, s) => a + s.vehiclesTotal, 0),
      activeIncidents: this.incidents.filter((i) => i.status !== 'resolved').length,
      safetyIndexPct: this.safetyIndexPct,
      avgResponseMin: this.avgResponseMin,
    };
  }

  public exportSnapshot(): EmergencySnapshotP113 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      incSeq: this.incSeq,
      safetyIndexPct: this.safetyIndexPct,
      avgResponseMin: this.avgResponseMin,
      stations: this.stations.map((s) => ({ id: s.id, vehiclesAvailable: s.vehiclesAvailable })),
      incidents: this.incidents.slice(0, 25).map((i) => ({ ...i })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<EmergencySnapshotP113>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.incSeq === 'number') this.incSeq = Math.max(1, Math.floor(snap.incSeq));
    if (typeof snap.safetyIndexPct === 'number') this.safetyIndexPct = Math.max(0, Math.min(100, snap.safetyIndexPct));
    if (typeof snap.avgResponseMin === 'number') this.avgResponseMin = Math.max(1, snap.avgResponseMin);
    if (Array.isArray(snap.stations)) {
      for (const item of snap.stations) {
        const target = this.stations.find((s) => s.id === item.id);
        if (target) {
          target.vehiclesAvailable = Math.max(0, Math.min(target.vehiclesTotal, Math.floor(item.vehiclesAvailable ?? target.vehiclesAvailable)));
        }
      }
    }
    if (Array.isArray(snap.incidents)) this.incidents = snap.incidents.slice(0, 25);
    return true;
  }
}
