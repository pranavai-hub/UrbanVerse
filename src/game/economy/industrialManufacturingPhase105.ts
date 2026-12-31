import { PopulationSettlementId } from '../npcs/worldPopulation600k';
import { ALL_9_SHARED_MATERIALS, SharedMaterialId } from './constructionDevelopmentPhase104';

// ============================================================================
// PHASE 105 — INDUSTRIAL MANUFACTURING, FACTORIES & PRODUCTION CHAIN SIMULATION
// 11 industrial facility types, 9-step manufacturing lifecycle, shared
// 9-material inventory, machinery state metadata, workforce roles, supply
// chain links referencing existing transport modes, environmental metrics, and
// 3-tier LOD/background aggregation.
// ============================================================================

export type IndustrialFacilityType105 =
  | 'automotive'
  | 'electronics'
  | 'textile'
  | 'food_processing'
  | 'steel_metal'
  | 'furniture'
  | 'chemical'
  | 'construction_materials'
  | 'packaging'
  | 'renewable_energy'
  | 'warehouse_distribution';

export const ALL_11_INDUSTRIAL_TYPES: IndustrialFacilityType105[] = [
  'automotive',
  'electronics',
  'textile',
  'food_processing',
  'steel_metal',
  'furniture',
  'chemical',
  'construction_materials',
  'packaging',
  'renewable_energy',
  'warehouse_distribution',
];

export type ManufacturingStage105 =
  | 'raw_acquisition'
  | 'storage'
  | 'production_planning'
  | 'manufacturing'
  | 'assembly'
  | 'quality_control'
  | 'packaging'
  | 'finished_storage'
  | 'distribution';

export const MANUFACTURING_9_STAGES: ManufacturingStage105[] = [
  'raw_acquisition',
  'storage',
  'production_planning',
  'manufacturing',
  'assembly',
  'quality_control',
  'packaging',
  'finished_storage',
  'distribution',
];

export type MachineryState105 = 'idle' | 'running' | 'throttled' | 'maintenance' | 'fault_paused';

export type TransportRefMode = 'highway' | 'rail_freight' | 'port_sea' | 'air_cargo';

export interface IndustrialFacility105 {
  id: string;
  name: string;
  type: IndustrialFacilityType105;
  settlementId: PopulationSettlementId;
  activeStageIndex: number; // 0..8
  activeStage: ManufacturingStage105;
  productionLines: number;
  dailyCapacityUnits: number;
  dailyOutputUnits: number;
  finishedInventory: number;
  maxFinishedStorage: number;
  inputMaterial: SharedMaterialId;
  inputPerBatch: number;
  outputMaterialProduced: SharedMaterialId | null;
  workforceCount: number;
  avgSalaryPerDay: number;
  machineryState: MachineryState105;
  equipmentHealth01: number; // 0..1
  energyMwhPerDay: number;
  waterLitersPerDay: number;
  wasteTonsPerDay: number;
  recycledPct: number;
  emissionsCo2TonsPerDay: number;
  linkedRetailBusinessId: string | null;
  transportMode: TransportRefMode;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface SupplyChainRoute105 {
  id: string;
  fromNodeId: string;
  fromLabel: string;
  toNodeId: string;
  toLabel: string;
  cargoMaterial: SharedMaterialId | 'finished_goods';
  transportMode: TransportRefMode;
  dailyVolumeUnits: number;
  status: 'active' | 'delayed_weather' | 'throttled_shortage';
}

export interface IndustrialSnapshotP105 {
  version: 1;
  lastSettledDay: number;
  sharedRawInventory: Record<SharedMaterialId, number>;
  facilities: Array<{
    id: string;
    activeStageIndex: number;
    finishedInventory: number;
    dailyOutputUnits: number;
    machineryState: MachineryState105;
    equipmentHealth01: number;
  }>;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export class IndustrialManufacturingPhase105 {
  private facilities: Map<string, IndustrialFacility105> = new Map();
  private sharedRawInventory: Record<SharedMaterialId, number>;
  private routes: SupplyChainRoute105[] = [];
  private lastSettledDay = 0;

  constructor() {
    this.sharedRawInventory = {
      steel: 520,
      concrete: 640,
      timber: 480,
      glass: 360,
      brick: 420,
      electrical_wiring: 310,
      plumbing_fixtures: 260,
      insulation: 340,
      asphalt_aggregate: 720,
    };
    this.seedFacilities();
    this.seedRoutes();
  }

  private seedFacilities(): void {
    const defs: Array<Omit<IndustrialFacility105, 'activeStage' | 'dailyOutputUnits' | 'machineryState'>> = [
      {
        id: 'fac_auto_ironridge',
        name: 'Ironridge Motors Assembly Works',
        type: 'automotive',
        settlementId: 'ironridge_industrial',
        activeStageIndex: 4,
        productionLines: 4,
        dailyCapacityUnits: 28,
        finishedInventory: 42,
        maxFinishedStorage: 140,
        inputMaterial: 'steel',
        inputPerBatch: 18,
        outputMaterialProduced: null,
        workforceCount: 86,
        avgSalaryPerDay: 148,
        equipmentHealth01: 0.91,
        energyMwhPerDay: 38.5,
        waterLitersPerDay: 12400,
        wasteTonsPerDay: 1.8,
        recycledPct: 68,
        emissionsCo2TonsPerDay: 14.2,
        linkedRetailBusinessId: 'biz_apex_auto_dealership',
        transportMode: 'highway',
        lodTier: 'nearby_detailed',
      },
      {
        id: 'fac_elec_metrovale',
        name: 'Vanguard Semiconductor & Mobility Plant',
        type: 'electronics',
        settlementId: 'metrovale_city',
        activeStageIndex: 5,
        productionLines: 3,
        dailyCapacityUnits: 60,
        finishedInventory: 88,
        maxFinishedStorage: 220,
        inputMaterial: 'electrical_wiring',
        inputPerBatch: 12,
        outputMaterialProduced: 'electrical_wiring',
        workforceCount: 64,
        avgSalaryPerDay: 162,
        equipmentHealth01: 0.94,
        energyMwhPerDay: 29.2,
        waterLitersPerDay: 9800,
        wasteTonsPerDay: 0.6,
        recycledPct: 81,
        emissionsCo2TonsPerDay: 7.4,
        linkedRetailBusinessId: 'biz_vanguard_cloud_tech',
        transportMode: 'air_cargo',
        lodTier: 'regional_aggregated',
      },
      {
        id: 'fac_textile_riverview',
        name: 'Riverview Coastal Looms & Apparel',
        type: 'textile',
        settlementId: 'riverview_town',
        activeStageIndex: 3,
        productionLines: 3,
        dailyCapacityUnits: 95,
        finishedInventory: 120,
        maxFinishedStorage: 320,
        inputMaterial: 'insulation',
        inputPerBatch: 10,
        outputMaterialProduced: null,
        workforceCount: 52,
        avgSalaryPerDay: 112,
        equipmentHealth01: 0.87,
        energyMwhPerDay: 18.4,
        waterLitersPerDay: 16200,
        wasteTonsPerDay: 1.1,
        recycledPct: 58,
        emissionsCo2TonsPerDay: 6.1,
        linkedRetailBusinessId: null,
        transportMode: 'highway',
        lodTier: 'distant_statistical',
      },
      {
        id: 'fac_food_greenfield',
        name: 'Golden Valley Food Processing Co-op',
        type: 'food_processing',
        settlementId: 'greenfield_farms',
        activeStageIndex: 6,
        productionLines: 3,
        dailyCapacityUnits: 140,
        finishedInventory: 165,
        maxFinishedStorage: 400,
        inputMaterial: 'timber',
        inputPerBatch: 6,
        outputMaterialProduced: null,
        workforceCount: 44,
        avgSalaryPerDay: 108,
        equipmentHealth01: 0.92,
        energyMwhPerDay: 21.0,
        waterLitersPerDay: 22000,
        wasteTonsPerDay: 2.3,
        recycledPct: 74,
        emissionsCo2TonsPerDay: 5.5,
        linkedRetailBusinessId: 'biz_neon_bites_franchise',
        transportMode: 'highway',
        lodTier: 'regional_aggregated',
      },
      {
        id: 'fac_steel_ironridge',
        name: 'Ironridge Blast & Structural Steel Mill',
        type: 'steel_metal',
        settlementId: 'ironridge_industrial',
        activeStageIndex: 3,
        productionLines: 5,
        dailyCapacityUnits: 85,
        finishedInventory: 130,
        maxFinishedStorage: 360,
        inputMaterial: 'asphalt_aggregate',
        inputPerBatch: 14,
        outputMaterialProduced: 'steel',
        workforceCount: 92,
        avgSalaryPerDay: 142,
        equipmentHealth01: 0.86,
        energyMwhPerDay: 62.0,
        waterLitersPerDay: 19500,
        wasteTonsPerDay: 3.4,
        recycledPct: 62,
        emissionsCo2TonsPerDay: 24.8,
        linkedRetailBusinessId: 'biz_hvy_civic_construction',
        transportMode: 'rail_freight',
        lodTier: 'nearby_detailed',
      },
      {
        id: 'fac_furn_evergreen',
        name: 'Evergreen Millwork & Furniture Studio',
        type: 'furniture',
        settlementId: 'evergreen_forest',
        activeStageIndex: 4,
        productionLines: 2,
        dailyCapacityUnits: 48,
        finishedInventory: 64,
        maxFinishedStorage: 190,
        inputMaterial: 'timber',
        inputPerBatch: 16,
        outputMaterialProduced: 'timber',
        workforceCount: 38,
        avgSalaryPerDay: 118,
        equipmentHealth01: 0.90,
        energyMwhPerDay: 14.5,
        waterLitersPerDay: 4200,
        wasteTonsPerDay: 1.5,
        recycledPct: 79,
        emissionsCo2TonsPerDay: 4.1,
        linkedRetailBusinessId: 'biz_solstice_property_dev',
        transportMode: 'highway',
        lodTier: 'distant_statistical',
      },
      {
        id: 'fac_chem_port',
        name: 'Port Royale Polymer & Industrial Fluids',
        type: 'chemical',
        settlementId: 'port_royale_harbor',
        activeStageIndex: 2,
        productionLines: 2,
        dailyCapacityUnits: 54,
        finishedInventory: 72,
        maxFinishedStorage: 210,
        inputMaterial: 'plumbing_fixtures',
        inputPerBatch: 8,
        outputMaterialProduced: 'insulation',
        workforceCount: 41,
        avgSalaryPerDay: 152,
        equipmentHealth01: 0.89,
        energyMwhPerDay: 33.8,
        waterLitersPerDay: 18400,
        wasteTonsPerDay: 1.2,
        recycledPct: 65,
        emissionsCo2TonsPerDay: 11.7,
        linkedRetailBusinessId: null,
        transportMode: 'port_sea',
        lodTier: 'distant_statistical',
      },
      {
        id: 'fac_cmat_ironridge',
        name: 'HVY Concrete, Brick & Aggregate Kiln',
        type: 'construction_materials',
        settlementId: 'ironridge_industrial',
        activeStageIndex: 7,
        productionLines: 4,
        dailyCapacityUnits: 120,
        finishedInventory: 190,
        maxFinishedStorage: 500,
        inputMaterial: 'asphalt_aggregate',
        inputPerBatch: 16,
        outputMaterialProduced: 'concrete',
        workforceCount: 58,
        avgSalaryPerDay: 128,
        equipmentHealth01: 0.88,
        energyMwhPerDay: 41.2,
        waterLitersPerDay: 14100,
        wasteTonsPerDay: 2.1,
        recycledPct: 71,
        emissionsCo2TonsPerDay: 16.3,
        linkedRetailBusinessId: 'biz_hvy_civic_construction',
        transportMode: 'rail_freight',
        lodTier: 'regional_aggregated',
      },
      {
        id: 'fac_pack_airport',
        name: 'AeroPack Logistics & Corrugated Plant',
        type: 'packaging',
        settlementId: 'urbanverse_airport',
        activeStageIndex: 6,
        productionLines: 2,
        dailyCapacityUnits: 160,
        finishedInventory: 210,
        maxFinishedStorage: 460,
        inputMaterial: 'timber',
        inputPerBatch: 9,
        outputMaterialProduced: 'glass',
        workforceCount: 34,
        avgSalaryPerDay: 114,
        equipmentHealth01: 0.93,
        energyMwhPerDay: 16.0,
        waterLitersPerDay: 6500,
        wasteTonsPerDay: 0.9,
        recycledPct: 88,
        emissionsCo2TonsPerDay: 4.3,
        linkedRetailBusinessId: 'biz_titan_island_logistics',
        transportMode: 'air_cargo',
        lodTier: 'distant_statistical',
      },
      {
        id: 'fac_solar_westridge',
        name: 'Westridge Wind & Solar Clean Grid Array',
        type: 'renewable_energy',
        settlementId: 'westridge_cliffs',
        activeStageIndex: 3,
        productionLines: 3,
        dailyCapacityUnits: 90,
        finishedInventory: 100,
        maxFinishedStorage: 240,
        inputMaterial: 'glass',
        inputPerBatch: 6,
        outputMaterialProduced: 'plumbing_fixtures',
        workforceCount: 24,
        avgSalaryPerDay: 146,
        equipmentHealth01: 0.96,
        energyMwhPerDay: -48.0, // net clean generator
        waterLitersPerDay: 1100,
        wasteTonsPerDay: 0.1,
        recycledPct: 95,
        emissionsCo2TonsPerDay: 0.2,
        linkedRetailBusinessId: null,
        transportMode: 'highway',
        lodTier: 'distant_statistical',
      },
      {
        id: 'fac_wh_port_royale',
        name: 'Port Royale Central Distribution Hub',
        type: 'warehouse_distribution',
        settlementId: 'port_royale_harbor',
        activeStageIndex: 8,
        productionLines: 5,
        dailyCapacityUnits: 220,
        finishedInventory: 310,
        maxFinishedStorage: 750,
        inputMaterial: 'concrete',
        inputPerBatch: 4,
        outputMaterialProduced: 'brick',
        workforceCount: 68,
        avgSalaryPerDay: 122,
        equipmentHealth01: 0.92,
        energyMwhPerDay: 19.6,
        waterLitersPerDay: 3400,
        wasteTonsPerDay: 0.7,
        recycledPct: 84,
        emissionsCo2TonsPerDay: 5.0,
        linkedRetailBusinessId: 'biz_titan_island_logistics',
        transportMode: 'port_sea',
        lodTier: 'regional_aggregated',
      },
    ];

    for (const d of defs) {
      this.facilities.set(d.id, {
        ...d,
        activeStage: MANUFACTURING_9_STAGES[d.activeStageIndex],
        dailyOutputUnits: Math.round(d.dailyCapacityUnits * 0.85),
        machineryState: 'running',
      });
    }
  }

  private seedRoutes(): void {
    this.routes = [
      { id: 'rt_steel_to_auto', fromNodeId: 'fac_steel_ironridge', fromLabel: 'Ironridge Steel Mill', toNodeId: 'fac_auto_ironridge', toLabel: 'Ironridge Motors', cargoMaterial: 'steel', transportMode: 'rail_freight', dailyVolumeUnits: 32, status: 'active' },
      { id: 'rt_cmat_to_wh', fromNodeId: 'fac_cmat_ironridge', fromLabel: 'HVY Concrete Kiln', toNodeId: 'fac_wh_port_royale', toLabel: 'Port Royale Hub', cargoMaterial: 'concrete', transportMode: 'rail_freight', dailyVolumeUnits: 58, status: 'active' },
      { id: 'rt_food_to_retail', fromNodeId: 'fac_food_greenfield', fromLabel: 'Golden Valley Co-op', toNodeId: 'biz_neon_bites_franchise', toLabel: 'Neon Bites Café', cargoMaterial: 'finished_goods', transportMode: 'highway', dailyVolumeUnits: 44, status: 'active' },
      { id: 'rt_wh_to_const', fromNodeId: 'fac_wh_port_royale', fromLabel: 'Port Royale Hub', toNodeId: 'proj_vb_boardwalk_pavilion', toLabel: 'Vice Bay Construction Sites', cargoMaterial: 'brick', transportMode: 'port_sea', dailyVolumeUnits: 26, status: 'active' },
      { id: 'rt_elec_to_metro', fromNodeId: 'fac_elec_metrovale', fromLabel: 'Vanguard Semiconductor', toNodeId: 'biz_vanguard_cloud_tech', toLabel: 'Metrovale Tech Core', cargoMaterial: 'finished_goods', transportMode: 'air_cargo', dailyVolumeUnits: 28, status: 'active' },
    ];
  }

  public performMaintenance(facilityId: string): { ok: boolean; message: string } {
    const f = this.facilities.get(facilityId);
    if (!f) return { ok: false, message: 'Facility not found.' };
    f.equipmentHealth01 = 0.98;
    f.machineryState = 'running';
    return { ok: true, message: `Preventive maintenance completed at ${f.name} (health 98%).` };
  }

  public setRawInventory(material: SharedMaterialId, units: number): void {
    this.sharedRawInventory[material] = Math.max(0, Math.floor(units));
  }

  public stepProductionDay(
    dayNumber: number,
    weather = 'clear'
  ): {
    settled: boolean;
    totalProduced: number;
    throttledCount: number;
    deliveriesToConstruction: Partial<Record<SharedMaterialId, number>>;
    deliveriesToBusinesses: Array<{ businessId: string; units: number }>;
  } {
    if (dayNumber <= this.lastSettledDay) {
      return {
        settled: false,
        totalProduced: 0,
        throttledCount: 0,
        deliveriesToConstruction: {},
        deliveriesToBusinesses: [],
      };
    }
    this.lastSettledDay = dayNumber;

    const weatherRouteMod = weather === 'storm' ? 0.72 : weather === 'rain' ? 0.88 : 1.0;
    let totalProduced = 0;
    let throttledCount = 0;
    const deliveriesToConstruction: Partial<Record<SharedMaterialId, number>> = {};
    const deliveriesToBusinesses: Array<{ businessId: string; units: number }> = [];

    // Passive quarry/forestry inflow keeps healthy baseline unless deliberately stressed
    this.sharedRawInventory.asphalt_aggregate = Math.min(2000, this.sharedRawInventory.asphalt_aggregate + 36);
    this.sharedRawInventory.timber = Math.min(2000, this.sharedRawInventory.timber + 28);
    this.sharedRawInventory.glass = Math.min(2000, this.sharedRawInventory.glass + 14);
    this.sharedRawInventory.electrical_wiring = Math.min(2000, this.sharedRawInventory.electrical_wiring + 12);
    this.sharedRawInventory.plumbing_fixtures = Math.min(2000, this.sharedRawInventory.plumbing_fixtures + 10);
    this.sharedRawInventory.insulation = Math.min(2000, this.sharedRawInventory.insulation + 14);

    for (const f of this.facilities.values()) {
      f.equipmentHealth01 = clamp(f.equipmentHealth01 - 0.004, 0.35, 1.0);
      if (f.equipmentHealth01 < 0.48) {
        f.machineryState = 'maintenance';
        f.dailyOutputUnits = Math.round(f.dailyCapacityUnits * 0.25);
        throttledCount += 1;
        continue;
      }

      const rawAvailable = this.sharedRawInventory[f.inputMaterial];
      if (rawAvailable < f.inputPerBatch) {
        f.machineryState = 'throttled';
        f.dailyOutputUnits = 0;
        throttledCount += 1;
        continue;
      }

      this.sharedRawInventory[f.inputMaterial] = rawAvailable - f.inputPerBatch;
      f.machineryState = 'running';
      const healthMod = clamp(f.equipmentHealth01, 0.55, 1.0);
      const output = Math.max(1, Math.round(f.dailyCapacityUnits * healthMod * weatherRouteMod));
      f.dailyOutputUnits = output;
      f.finishedInventory = Math.min(f.maxFinishedStorage, f.finishedInventory + output);
      f.activeStageIndex = (f.activeStageIndex + 1) % MANUFACTURING_9_STAGES.length;
      f.activeStage = MANUFACTURING_9_STAGES[f.activeStageIndex];
      totalProduced += output;

      if (f.outputMaterialProduced) {
        const fed = Math.max(4, Math.round(output * 0.3));
        this.sharedRawInventory[f.outputMaterialProduced] = Math.min(
          2000,
          this.sharedRawInventory[f.outputMaterialProduced] + fed
        );
        deliveriesToConstruction[f.outputMaterialProduced] =
          (deliveriesToConstruction[f.outputMaterialProduced] ?? 0) + Math.round(fed * 0.5);
      }

      if (f.linkedRetailBusinessId) {
        const dispatch = Math.min(f.finishedInventory, Math.max(4, Math.round(output * 0.45)));
        f.finishedInventory -= dispatch;
        deliveriesToBusinesses.push({ businessId: f.linkedRetailBusinessId, units: dispatch });
      }
    }

    // Update route statuses honestly
    for (const r of this.routes) {
      const src = this.facilities.get(r.fromNodeId);
      if (src && src.machineryState === 'throttled') {
        r.status = 'throttled_shortage';
      } else if (weather === 'storm' && (r.transportMode === 'port_sea' || r.transportMode === 'air_cargo')) {
        r.status = 'delayed_weather';
      } else {
        r.status = 'active';
      }
    }

    return {
      settled: true,
      totalProduced,
      throttledCount,
      deliveriesToConstruction,
      deliveriesToBusinesses,
    };
  }

  public getFacilities(): IndustrialFacility105[] {
    return Array.from(this.facilities.values()).map((f) => ({ ...f }));
  }

  public getRoutes(): SupplyChainRoute105[] {
    return this.routes.map((r) => ({ ...r }));
  }

  public getRawInventory(): Record<SharedMaterialId, number> {
    return { ...this.sharedRawInventory };
  }

  public getEnvironmentalSummary() {
    const list = Array.from(this.facilities.values());
    const netEnergyMwh = round2(list.reduce((a, f) => a + f.energyMwhPerDay, 0));
    const totalWaterL = Math.round(list.reduce((a, f) => a + f.waterLitersPerDay, 0));
    const totalWasteTons = round2(list.reduce((a, f) => a + f.wasteTonsPerDay, 0));
    const avgRecycledPct = round2(list.reduce((a, f) => a + f.recycledPct, 0) / Math.max(1, list.length));
    const totalCo2Tons = round2(list.reduce((a, f) => a + f.emissionsCo2TonsPerDay, 0));
    return {
      facilityCount: list.length,
      netEnergyMwh,
      totalWaterL,
      totalWasteTons,
      avgRecycledPct,
      totalCo2Tons,
      activeLines: list.reduce((a, f) => a + f.productionLines, 0),
    };
  }

  public getTypeCoverageCount(): number {
    return new Set(Array.from(this.facilities.values()).map((f) => f.type)).size;
  }

  public exportSnapshot(): IndustrialSnapshotP105 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      sharedRawInventory: { ...this.sharedRawInventory },
      facilities: Array.from(this.facilities.values()).map((f) => ({
        id: f.id,
        activeStageIndex: f.activeStageIndex,
        finishedInventory: f.finishedInventory,
        dailyOutputUnits: f.dailyOutputUnits,
        machineryState: f.machineryState,
        equipmentHealth01: f.equipmentHealth01,
      })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<IndustrialSnapshotP105>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number' && Number.isFinite(snap.lastSettledDay)) {
      this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    }
    if (snap.sharedRawInventory && typeof snap.sharedRawInventory === 'object') {
      for (const mat of ALL_9_SHARED_MATERIALS) {
        const v = snap.sharedRawInventory[mat];
        if (typeof v === 'number' && Number.isFinite(v)) {
          this.sharedRawInventory[mat] = Math.max(0, Math.min(2000, Math.floor(v)));
        }
      }
    }
    if (Array.isArray(snap.facilities)) {
      for (const rec of snap.facilities) {
        const target = rec && typeof rec.id === 'string' ? this.facilities.get(rec.id) : undefined;
        if (!target) continue;
        if (typeof rec.activeStageIndex === 'number' && Number.isFinite(rec.activeStageIndex)) {
          target.activeStageIndex = Math.max(0, Math.min(MANUFACTURING_9_STAGES.length - 1, Math.floor(rec.activeStageIndex)));
          target.activeStage = MANUFACTURING_9_STAGES[target.activeStageIndex];
        }
        if (typeof rec.finishedInventory === 'number' && Number.isFinite(rec.finishedInventory)) {
          target.finishedInventory = Math.max(0, Math.min(target.maxFinishedStorage, Math.floor(rec.finishedInventory)));
        }
        if (typeof rec.dailyOutputUnits === 'number' && Number.isFinite(rec.dailyOutputUnits)) {
          target.dailyOutputUnits = Math.max(0, Math.floor(rec.dailyOutputUnits));
        }
        if (
          rec.machineryState === 'idle' ||
          rec.machineryState === 'running' ||
          rec.machineryState === 'throttled' ||
          rec.machineryState === 'maintenance' ||
          rec.machineryState === 'fault_paused'
        ) {
          target.machineryState = rec.machineryState;
        }
        if (typeof rec.equipmentHealth01 === 'number' && Number.isFinite(rec.equipmentHealth01)) {
          target.equipmentHealth01 = clamp(rec.equipmentHealth01, 0.1, 1);
        }
      }
    }
    return true;
  }
}
