import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 114 — ADVANCED ELECTRICITY, POWER GRIDS & ENERGY DISTRIBUTION ECOSYSTEM
// Fictional grid simulation linking generation (thermal, solar, wind, hydro,
// biomass, battery storage, research), substations, dynamic demand, and
// controlled outage/maintenance restoration workflows.
// ============================================================================

export type EnergyFacilityType114 =
  | 'thermal_plant'
  | 'solar_plant'
  | 'wind_farm'
  | 'hydro_plant'
  | 'biomass_plant'
  | 'battery_storage'
  | 'renewable_research';

export interface EnergyFacility114 {
  id: string;
  name: string;
  type: EnergyFacilityType114;
  renewable: boolean;
  settlementId: PopulationSettlementId;
  capacityMw: number;
  currentOutputMw: number;
  conditionPct: number;
  online: boolean;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface GridOutageEvent114 {
  outageId: string;
  zoneLabel: string;
  cause: 'maintenance' | 'weather_disruption' | 'substation_check' | 'demand_spike';
  stage: 'detected' | 'inspecting' | 'restoring' | 'restored';
  day: number;
}

export interface EnergySnapshotP114 {
  version: 1;
  lastSettledDay: number;
  outageSeq: number;
  rooftopSolarMw: number;
  reliabilityPct: number;
  facilities: Array<{ id: string; conditionPct: number; online: boolean }>;
  outages: GridOutageEvent114[];
}

export class EnergyPowerGridPhase114 {
  private facilities: EnergyFacility114[] = [];
  private outages: GridOutageEvent114[] = [];
  private demandMw = 415;
  private rooftopSolarMw = 28;
  private reliabilityPct = 97.4;
  private lastSettledDay = 0;
  private outageSeq = 1;

  constructor() {
    this.seedFacilities();
  }

  private seedFacilities(): void {
    this.facilities = [
      { id: 'pwr_ir_thermal', name: 'Ironridge Combined-Cycle Station', type: 'thermal_plant', renewable: false, settlementId: 'ironridge_industrial', capacityMw: 260, currentOutputMw: 210, conditionPct: 92, online: true, lodTier: 'regional_aggregated' },
      { id: 'pwr_sr_solar', name: 'Sunridge Solar Array Park', type: 'solar_plant', renewable: true, settlementId: 'sunridge_hills', capacityMw: 140, currentOutputMw: 112, conditionPct: 96, online: true, lodTier: 'nearby_detailed' },
      { id: 'pwr_wr_wind', name: 'Westridge Coastal Wind Farm', type: 'wind_farm', renewable: true, settlementId: 'westridge_cliffs', capacityMw: 120, currentOutputMw: 84, conditionPct: 94, online: true, lodTier: 'regional_aggregated' },
      { id: 'pwr_zl_hydro', name: 'Zenith Lake Hydroelectric Dam', type: 'hydro_plant', renewable: true, settlementId: 'zenith_lake', capacityMw: 150, currentOutputMw: 118, conditionPct: 95, online: true, lodTier: 'distant_statistical' },
      { id: 'pwr_gf_biomass', name: 'Greenfield Agricultural Biomass Plant', type: 'biomass_plant', renewable: true, settlementId: 'greenfield_farms', capacityMw: 55, currentOutputMw: 38, conditionPct: 89, online: true, lodTier: 'distant_statistical' },
      { id: 'pwr_vb_battery', name: 'Vice Bay Grid Battery Reserve', type: 'battery_storage', renewable: true, settlementId: 'vice_bay_city', capacityMw: 90, currentOutputMw: 42, conditionPct: 98, online: true, lodTier: 'nearby_detailed' },
      { id: 'pwr_mv_research', name: 'Metrovale Clean Energy Research Centre', type: 'renewable_research', renewable: true, settlementId: 'metrovale_city', capacityMw: 15, currentOutputMw: 12, conditionPct: 99, online: true, lodTier: 'regional_aggregated' },
    ];
  }

  public getFacilities(): EnergyFacility114[] {
    return this.facilities.map((f) => ({ ...f }));
  }

  public getOutages(): GridOutageEvent114[] {
    return this.outages.map((o) => ({ ...o }));
  }

  public computeLiveGridMetrics(options: { hour?: number; weather?: string; season?: string } = {}) {
    const hour = options.hour ?? 14;
    const weather = options.weather ?? 'clear';
    const season = options.season ?? 'summer';
    const isDay = hour >= 6 && hour <= 18.5;
    const solarFactor = isDay ? (weather === 'clear' ? 1 : weather === 'cloudy' ? 0.65 : 0.35) : 0.08;
    const windFactor = weather === 'storm' || weather === 'heavy_rain' ? 0.95 : weather === 'rain' ? 0.8 : 0.68;

    let totalCap = 0;
    let totalOutput = 0;
    let renewableOutput = 0;
    for (const f of this.facilities) {
      if (!f.online) continue;
      totalCap += f.capacityMw;
      const factor =
        f.type === 'solar_plant' ? solarFactor :
        f.type === 'wind_farm' ? windFactor :
        f.type === 'battery_storage' ? (isDay ? 0.3 : 0.85) :
        0.82;
      const out = Math.round(f.capacityMw * factor * (f.conditionPct / 100));
      totalOutput += out;
      if (f.renewable) renewableOutput += out;
    }
    const rooftop = Math.round(this.rooftopSolarMw * solarFactor);
    totalOutput += rooftop;
    renewableOutput += rooftop;

    const peakFactor = hour >= 18 && hour <= 22 ? 1.18 : hour >= 9 && hour <= 17 ? 1.05 : 0.78;
    const seasonFactor = season === 'summer' || season === 'winter' ? 1.1 : 0.96;
    const activeOutages = this.outages.filter((o) => o.stage !== 'restored').length;
    const demand = Math.round(this.demandMw * peakFactor * seasonFactor);
    const reserveMw = totalOutput - demand;
    const renewableSharePct = totalOutput > 0 ? Math.round((renewableOutput / totalOutput) * 100) : 0;

    return {
      totalCapacityMw: totalCap + this.rooftopSolarMw,
      totalOutputMw: totalOutput,
      demandMw: demand,
      reserveMw,
      renewableOutputMw: renewableOutput,
      renewableSharePct,
      rooftopSolarMw: this.rooftopSolarMw,
      activeOutages,
      reliabilityPct: Math.max(75, Number((this.reliabilityPct - activeOutages * 1.6).toFixed(1))),
      gridStatus: activeOutages > 0 ? 'Partial Disruption' : reserveMw >= 40 ? 'Balanced' : 'High Load',
    };
  }

  public installRooftopSolar(addMw = 6): { rooftopSolarMw: number; message: string } {
    this.rooftopSolarMw = Math.min(200, this.rooftopSolarMw + Math.max(1, Math.round(addMw)));
    return {
      rooftopSolarMw: this.rooftopSolarMw,
      message: `Added +${addMw} MW simulated rooftop solar (total ${this.rooftopSolarMw} MW).`,
    };
  }

  public reportOutage(
    zoneLabel: string,
    cause: GridOutageEvent114['cause'],
    day: number
  ): GridOutageEvent114 {
    const outage: GridOutageEvent114 = {
      outageId: `OUT-${String(this.outageSeq++).padStart(4, '0')}`,
      zoneLabel: zoneLabel.trim() || 'Downtown Sector B',
      cause,
      stage: 'detected',
      day,
    };
    this.outages.unshift(outage);
    if (this.outages.length > 20) this.outages.length = 20;
    return outage;
  }

  public advanceOutage(outageId: string): { ok: boolean; stage?: GridOutageEvent114['stage']; message: string } {
    const o = this.outages.find((x) => x.outageId === outageId);
    if (!o) return { ok: false, message: 'Outage ticket not found.' };
    const order: GridOutageEvent114['stage'][] = ['detected', 'inspecting', 'restoring', 'restored'];
    const idx = order.indexOf(o.stage);
    if (idx === -1 || idx >= order.length - 1) return { ok: false, stage: o.stage, message: 'Already restored.' };
    o.stage = order[idx + 1];
    if (o.stage === 'restored') {
      this.reliabilityPct = Math.min(99.5, Number((this.reliabilityPct + 0.3).toFixed(1)));
    }
    return { ok: true, stage: o.stage, message: `${o.outageId} (${o.zoneLabel}) moved to ${o.stage}.` };
  }

  public performMaintenance(facilityId: string): { ok: boolean; conditionPct: number; message: string } {
    const f = this.facilities.find((x) => x.id === facilityId);
    if (!f) return { ok: false, conditionPct: 0, message: 'Facility not found.' };
    f.conditionPct = 100;
    f.online = true;
    return { ok: true, conditionPct: 100, message: `Completed scheduled maintenance at ${f.name} (100%).` };
  }

  public stepEnergyDay(day: number, options: { weather?: string; season?: string } = {}): { settled: boolean; restoredOutages: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, restoredOutages: 0 };
    this.lastSettledDay = cleanDay;

    const live = this.computeLiveGridMetrics({ hour: 13, weather: options.weather, season: options.season });
    for (const f of this.facilities) {
      f.conditionPct = Math.max(68, f.conditionPct - 1);
      f.currentOutputMw = Math.round((live.totalOutputMw / Math.max(1, this.facilities.length)));
    }
    let restoredOutages = 0;
    for (const o of this.outages) {
      if (o.stage !== 'restored') {
        const res = this.advanceOutage(o.outageId);
        if (res.stage === 'restored') restoredOutages += 1;
      }
    }
    return { settled: true, restoredOutages };
  }

  public getAuditSummary() {
    const live = this.computeLiveGridMetrics();
    return {
      facilityCount: this.facilities.length,
      renewableCount: this.facilities.filter((f) => f.renewable).length,
      ...live,
    };
  }

  public exportSnapshot(): EnergySnapshotP114 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      outageSeq: this.outageSeq,
      rooftopSolarMw: this.rooftopSolarMw,
      reliabilityPct: this.reliabilityPct,
      facilities: this.facilities.map((f) => ({ id: f.id, conditionPct: f.conditionPct, online: f.online })),
      outages: this.outages.slice(0, 20).map((o) => ({ ...o })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<EnergySnapshotP114>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.outageSeq === 'number') this.outageSeq = Math.max(1, Math.floor(snap.outageSeq));
    if (typeof snap.rooftopSolarMw === 'number') this.rooftopSolarMw = Math.max(0, Math.min(200, snap.rooftopSolarMw));
    if (typeof snap.reliabilityPct === 'number') this.reliabilityPct = Math.max(50, Math.min(100, snap.reliabilityPct));
    if (Array.isArray(snap.facilities)) {
      for (const item of snap.facilities) {
        const target = this.facilities.find((f) => f.id === item.id);
        if (target) {
          target.conditionPct = Math.max(0, Math.min(100, item.conditionPct ?? target.conditionPct));
          target.online = Boolean(item.online ?? target.online);
        }
      }
    }
    if (Array.isArray(snap.outages)) this.outages = snap.outages.slice(0, 20);
    return true;
  }
}
