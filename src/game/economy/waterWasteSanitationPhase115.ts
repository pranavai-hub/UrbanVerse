import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 115 — ADVANCED WATER SUPPLY, DRAINAGE & WASTE MANAGEMENT ECOSYSTEM
// Connects treatment plants, reservoirs, pumping stations, stormwater drains
// (weather-aware), sewage recycling, waste collection routes, and composting.
// Strictly stops at Phase 115 — NO Phase 116 code.
// ============================================================================

export type WaterWasteFacilityType115 =
  | 'water_treatment'
  | 'reservoir'
  | 'pumping_station'
  | 'sewage_treatment'
  | 'waste_transfer'
  | 'recycling_centre'
  | 'composting_facility';

export interface WaterWasteFacility115 {
  id: string;
  name: string;
  type: WaterWasteFacilityType115;
  settlementId: PopulationSettlementId;
  capacityUnits: number;
  currentLoadPct: number;
  waterQualityPct: number;
  conditionPct: number;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface MunicipalWasteRoute115 {
  routeId: string;
  label: string;
  vehicleLabel: string;
  status: 'scheduled' | 'collecting' | 'processing' | 'completed';
  tonsCollected: number;
  day: number;
}

export interface SanitationAlert115 {
  alertId: string;
  type: 'water_maintenance' | 'drainage_alert' | 'waste_delay' | 'recycling_drive';
  districtLabel: string;
  status: 'active' | 'resolved';
  day: number;
}

export interface WaterWasteSnapshotP115 {
  version: 1;
  lastSettledDay: number;
  routeSeq: number;
  alertSeq: number;
  recycledTonsTotal: number;
  compostTonsTotal: number;
  cleanlinessIndexPct: number;
  facilities: Array<{ id: string; currentLoadPct: number; conditionPct: number }>;
  routes: MunicipalWasteRoute115[];
  alerts: SanitationAlert115[];
}

export class WaterWasteSanitationPhase115 {
  private facilities: WaterWasteFacility115[] = [];
  private routes: MunicipalWasteRoute115[] = [];
  private alerts: SanitationAlert115[] = [];
  private recycledTonsTotal = 148;
  private compostTonsTotal = 64;
  private cleanlinessIndexPct = 89;
  private lastSettledDay = 0;
  private routeSeq = 1;
  private alertSeq = 1;

  constructor() {
    this.seedFacilities();
    this.seedRoutes();
  }

  private seedFacilities(): void {
    this.facilities = [
      { id: 'wtr_zl_treatment', name: 'Zenith Lake Water Treatment Plant', type: 'water_treatment', settlementId: 'zenith_lake', capacityUnits: 12000, currentLoadPct: 68, waterQualityPct: 97, conditionPct: 94, lodTier: 'regional_aggregated' },
      { id: 'wtr_vb_reservoir', name: 'Vice Bay Coastal Storage Reservoir', type: 'reservoir', settlementId: 'vice_bay_city', capacityUnits: 18000, currentLoadPct: 76, waterQualityPct: 96, conditionPct: 93, lodTier: 'nearby_detailed' },
      { id: 'wtr_mv_pumping', name: 'Metrovale Elevated Tank & Pump Station', type: 'pumping_station', settlementId: 'metrovale_city', capacityUnits: 8500, currentLoadPct: 72, waterQualityPct: 95, conditionPct: 91, lodTier: 'regional_aggregated' },
      { id: 'wtr_rv_sewage', name: 'Riverview Wastewater & Water Reclamation', type: 'sewage_treatment', settlementId: 'riverview_town', capacityUnits: 9200, currentLoadPct: 64, waterQualityPct: 92, conditionPct: 90, lodTier: 'regional_aggregated' },
      { id: 'wst_vb_transfer', name: 'Vice Bay Municipal Waste Transfer Station', type: 'waste_transfer', settlementId: 'vice_bay_city', capacityUnits: 420, currentLoadPct: 61, waterQualityPct: 90, conditionPct: 88, lodTier: 'nearby_detailed' },
      { id: 'wst_ir_recycling', name: 'Ironridge Material Recovery & Recycling Centre', type: 'recycling_centre', settlementId: 'ironridge_industrial', capacityUnits: 380, currentLoadPct: 58, waterQualityPct: 94, conditionPct: 92, lodTier: 'regional_aggregated' },
      { id: 'wst_gf_compost', name: 'Greenfield Organic Composting Facility', type: 'composting_facility', settlementId: 'greenfield_farms', capacityUnits: 260, currentLoadPct: 54, waterQualityPct: 95, conditionPct: 95, lodTier: 'distant_statistical' },
    ];
  }

  private seedRoutes(): void {
    this.routes = [
      { routeId: 'SAN-0001', label: 'Ocean Drive Morning Collection', vehicleLabel: 'Garbage Truck GT-04', status: 'scheduled', tonsCollected: 0, day: 0 },
      { routeId: 'SAN-0002', label: 'Metrovale Recycling Loop', vehicleLabel: 'Recycling Van RC-02', status: 'scheduled', tonsCollected: 0, day: 0 },
    ];
    this.routeSeq = 3;
  }

  public getFacilities(): WaterWasteFacility115[] {
    return this.facilities.map((f) => ({ ...f }));
  }

  public getRoutes(): MunicipalWasteRoute115[] {
    return this.routes.map((r) => ({ ...r }));
  }

  public getAlerts(): SanitationAlert115[] {
    return this.alerts.map((a) => ({ ...a }));
  }

  public computeLiveDrainageAndWater(weather = 'clear') {
    const stormLoad =
      weather === 'storm' ? 92 :
      weather === 'heavy_rain' ? 84 :
      weather === 'rain' ? 66 :
      32;
    const supplyCapacity = this.facilities
      .filter((f) => f.type === 'water_treatment' || f.type === 'reservoir')
      .reduce((a, f) => a + f.capacityUnits, 0);
    const waterDemand = Math.round(supplyCapacity * (weather === 'clear' ? 0.68 : 0.61));
    return {
      waterSupplyUnits: supplyCapacity,
      waterDemandUnits: waterDemand,
      drainageLoadPct: stormLoad,
      drainageStatus: stormLoad >= 80 ? 'Stormwater Active Pumping' : stormLoad >= 60 ? 'Elevated Flow' : 'Normal',
      waterQualityAvgPct: Math.round(this.facilities.reduce((a, f) => a + f.waterQualityPct, 0) / Math.max(1, this.facilities.length)),
    };
  }

  public dispatchWasteRoute(label: string, vehicleLabel: string, day: number): MunicipalWasteRoute115 {
    const route: MunicipalWasteRoute115 = {
      routeId: `SAN-${String(this.routeSeq++).padStart(4, '0')}`,
      label: label.trim() || 'Coastal Sanitation Sweep',
      vehicleLabel: vehicleLabel.trim() || 'Sanitation Truck GT-07',
      status: 'collecting',
      tonsCollected: 6,
      day,
    };
    this.routes.unshift(route);
    if (this.routes.length > 20) this.routes.length = 20;
    return route;
  }

  public runRecyclingCycle(rawTons = 12): { recycled: number; compost: number; message: string } {
    const clean = Math.max(1, Math.round(rawTons));
    const recycled = Math.round(clean * 0.6);
    const compost = Math.round(clean * 0.25);
    this.recycledTonsTotal += recycled;
    this.compostTonsTotal += compost;
    this.cleanlinessIndexPct = Math.min(99, this.cleanlinessIndexPct + 1);
    return {
      recycled,
      compost,
      message: `Sorted ${clean}t waste: ${recycled}t recycled materials + ${compost}t organic compost.`,
    };
  }

  public raiseSanitationAlert(type: SanitationAlert115['type'], districtLabel: string, day: number): SanitationAlert115 {
    const alert: SanitationAlert115 = {
      alertId: `WST-${String(this.alertSeq++).padStart(4, '0')}`,
      type,
      districtLabel: districtLabel.trim() || 'Vice Bay Harbor',
      status: 'active',
      day,
    };
    this.alerts.unshift(alert);
    if (this.alerts.length > 20) this.alerts.length = 20;
    return alert;
  }

  public resolveSanitationAlert(alertId: string): { ok: boolean; message: string } {
    const a = this.alerts.find((x) => x.alertId === alertId);
    if (!a || a.status === 'resolved') return { ok: false, message: 'Alert already resolved or not found.' };
    a.status = 'resolved';
    this.cleanlinessIndexPct = Math.min(99, this.cleanlinessIndexPct + 1);
    return { ok: true, message: `Resolved ${a.alertId} (${a.districtLabel}).` };
  }

  public stepWaterWasteDay(day: number, options: { weather?: string } = {}): { settled: boolean; recycledToday: number; compostToday: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, recycledToday: 0, compostToday: 0 };
    this.lastSettledDay = cleanDay;

    const drainage = this.computeLiveDrainageAndWater(options.weather ?? 'clear');
    for (const f of this.facilities) {
      f.currentLoadPct = Math.max(30, Math.min(95, Math.round(f.currentLoadPct * 0.7 + drainage.drainageLoadPct * 0.3)));
    }
    for (const r of this.routes) {
      if (r.status === 'scheduled') {
        r.status = 'collecting';
        r.tonsCollected = 8;
      } else if (r.status === 'collecting') {
        r.status = 'processing';
        r.tonsCollected = 12;
      } else if (r.status === 'processing') {
        r.status = 'completed';
      }
    }
    const cyc = this.runRecyclingCycle(10);
    return { settled: true, recycledToday: cyc.recycled, compostToday: cyc.compost };
  }

  public getAuditSummary() {
    const live = this.computeLiveDrainageAndWater();
    return {
      facilityCount: this.facilities.length,
      activeRoutes: this.routes.filter((r) => r.status !== 'completed').length,
      activeAlerts: this.alerts.filter((a) => a.status === 'active').length,
      recycledTonsTotal: this.recycledTonsTotal,
      compostTonsTotal: this.compostTonsTotal,
      cleanlinessIndexPct: this.cleanlinessIndexPct,
      ...live,
    };
  }

  public exportSnapshot(): WaterWasteSnapshotP115 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      routeSeq: this.routeSeq,
      alertSeq: this.alertSeq,
      recycledTonsTotal: this.recycledTonsTotal,
      compostTonsTotal: this.compostTonsTotal,
      cleanlinessIndexPct: this.cleanlinessIndexPct,
      facilities: this.facilities.map((f) => ({ id: f.id, currentLoadPct: f.currentLoadPct, conditionPct: f.conditionPct })),
      routes: this.routes.slice(0, 20).map((r) => ({ ...r })),
      alerts: this.alerts.slice(0, 20).map((a) => ({ ...a })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<WaterWasteSnapshotP115>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.routeSeq === 'number') this.routeSeq = Math.max(1, Math.floor(snap.routeSeq));
    if (typeof snap.alertSeq === 'number') this.alertSeq = Math.max(1, Math.floor(snap.alertSeq));
    if (typeof snap.recycledTonsTotal === 'number') this.recycledTonsTotal = Math.max(0, snap.recycledTonsTotal);
    if (typeof snap.compostTonsTotal === 'number') this.compostTonsTotal = Math.max(0, snap.compostTonsTotal);
    if (typeof snap.cleanlinessIndexPct === 'number') this.cleanlinessIndexPct = Math.max(0, Math.min(100, snap.cleanlinessIndexPct));
    if (Array.isArray(snap.facilities)) {
      for (const item of snap.facilities) {
        const target = this.facilities.find((f) => f.id === item.id);
        if (target) {
          target.currentLoadPct = Math.max(0, Math.min(100, item.currentLoadPct ?? target.currentLoadPct));
          target.conditionPct = Math.max(0, Math.min(100, item.conditionPct ?? target.conditionPct));
        }
      }
    }
    if (Array.isArray(snap.routes)) this.routes = snap.routes.slice(0, 20);
    if (Array.isArray(snap.alerts)) this.alerts = snap.alerts.slice(0, 20);
    return true;
  }
}
