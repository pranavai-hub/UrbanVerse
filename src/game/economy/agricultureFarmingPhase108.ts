import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 108 — ADVANCED AGRICULTURE, FARMING, LIVESTOCK & FOOD PRODUCTION
// Connected to Phase 101 macro demand, Phase 103 farm properties, Phase 105
// food processing, Phase 107 warehouses/wholesale, and Phase 106/109 retail/dining.
// Strictly stops at Phase 108 scope inside this module.
// ============================================================================

export type CropCategory108 =
  | 'wheat'
  | 'rice'
  | 'maize'
  | 'vegetables'
  | 'fruits'
  | 'pulses';

export type CropGrowthStage108 =
  | 'planting'
  | 'growing'
  | 'flowering'
  | 'ripening'
  | 'harvesting';

export const CROP_STAGES_108: CropGrowthStage108[] = [
  'planting',
  'growing',
  'flowering',
  'ripening',
  'harvesting',
];

export type LivestockSpecies108 = 'cows' | 'buffaloes' | 'goats' | 'sheep' | 'chickens';

export type FarmEquipmentType108 =
  | 'tractor'
  | 'harvester'
  | 'seeder'
  | 'irrigation_rig'
  | 'farm_truck';

export interface CropField108 {
  id: string;
  name: string;
  settlementId: PopulationSettlementId;
  linkedPropertyId: string | null;
  crop: CropCategory108;
  stageIndex: number; // 0..4
  stage: CropGrowthStage108;
  growthProgress01: number;
  soilQuality01: number;
  irrigationOn: boolean;
  yieldUnitsReady: number;
  qualityPct: number;
  lastHarvestedDay: number;
}

export interface LivestockHerd108 {
  id: string;
  farmName: string;
  settlementId: PopulationSettlementId;
  species: LivestockSpecies108;
  headCount: number;
  health01: number;
  activity: 'grazing' | 'feeding' | 'resting';
  dailyProduceUnits: number;
  produceLabel: string;
}

export interface FarmEquipment108 {
  id: string;
  name: string;
  type: FarmEquipmentType108;
  settlementId: PopulationSettlementId;
  conditionPct: number;
  inService: boolean;
}

export interface FoodProcessingPlant108 {
  id: string;
  name: string;
  kind: 'grain_mill' | 'dairy_facility' | 'packaging_center' | 'cold_storage';
  settlementId: PopulationSettlementId;
  rawStock: number;
  finishedFoodStock: number;
  dailyCapacity: number;
}

export interface AgricultureSnapshotP108 {
  version: 1;
  lastSettledDay: number;
  harvestedTotalUnits: number;
  farmRevenueTotal: number;
  fields: Array<{
    id: string;
    stageIndex: number;
    growthProgress01: number;
    irrigationOn: boolean;
    yieldUnitsReady: number;
    lastHarvestedDay: number;
  }>;
  herds: Array<{ id: string; headCount: number; health01: number; activity: LivestockHerd108['activity'] }>;
  plants: Array<{ id: string; rawStock: number; finishedFoodStock: number }>;
  equipment: Array<{ id: string; conditionPct: number }>;
}

export class AgricultureFarmingPhase108 {
  private fields: CropField108[] = [];
  private herds: LivestockHerd108[] = [];
  private equipment: FarmEquipment108[] = [];
  private plants: FoodProcessingPlant108[] = [];
  private lastSettledDay = 0;
  private harvestedTotalUnits = 0;
  private farmRevenueTotal = 0;
  private operatingCostTotal = 0;

  constructor() {
    this.seedFields();
    this.seedHerds();
    this.seedEquipment();
    this.seedPlants();
  }

  private seedFields(): void {
    this.fields = [
      { id: 'fld_gf_wheat', name: 'Greenfield North Wheat Tract', settlementId: 'greenfield_farms', linkedPropertyId: 'prop_p103_greenfield_farm', crop: 'wheat', stageIndex: 3, stage: 'ripening', growthProgress01: 0.82, soilQuality01: 0.88, irrigationOn: true, yieldUnitsReady: 48, qualityPct: 92, lastHarvestedDay: 0 },
      { id: 'fld_rv_rice', name: 'Riverview Delta Paddy Field', settlementId: 'riverview_town', linkedPropertyId: null, crop: 'rice', stageIndex: 2, stage: 'flowering', growthProgress01: 0.56, soilQuality01: 0.91, irrigationOn: true, yieldUnitsReady: 36, qualityPct: 90, lastHarvestedDay: 0 },
      { id: 'fld_gf_maize', name: 'Golden Valley Maize Plots', settlementId: 'greenfield_farms', linkedPropertyId: 'prop_p103_greenfield_farm', crop: 'maize', stageIndex: 4, stage: 'harvesting', growthProgress01: 1.0, soilQuality01: 0.84, irrigationOn: true, yieldUnitsReady: 62, qualityPct: 89, lastHarvestedDay: 0 },
      { id: 'fld_eg_veg', name: 'Evergreen Glasshouse Vegetables', settlementId: 'evergreen_forest', linkedPropertyId: null, crop: 'vegetables', stageIndex: 1, stage: 'growing', growthProgress01: 0.34, soilQuality01: 0.94, irrigationOn: true, yieldUnitsReady: 24, qualityPct: 95, lastHarvestedDay: 0 },
      { id: 'fld_sr_fruit', name: 'Sunridge Hillside Orchards', settlementId: 'sunridge_hills', linkedPropertyId: null, crop: 'fruits', stageIndex: 3, stage: 'ripening', growthProgress01: 0.76, soilQuality01: 0.86, irrigationOn: false, yieldUnitsReady: 40, qualityPct: 91, lastHarvestedDay: 0 },
      { id: 'fld_gf_pulses', name: 'Greenfield West Pulse Terrace', settlementId: 'greenfield_farms', linkedPropertyId: null, crop: 'pulses', stageIndex: 0, stage: 'planting', growthProgress01: 0.14, soilQuality01: 0.8, irrigationOn: true, yieldUnitsReady: 18, qualityPct: 87, lastHarvestedDay: 0 },
    ];
  }

  private seedHerds(): void {
    this.herds = [
      { id: 'hrd_cows', farmName: 'Greenfield Dairy Barn', settlementId: 'greenfield_farms', species: 'cows', headCount: 48, health01: 0.95, activity: 'grazing', dailyProduceUnits: 36, produceLabel: 'Fresh Milk' },
      { id: 'hrd_buffaloes', farmName: 'Riverview Meadow Barn', settlementId: 'riverview_town', species: 'buffaloes', headCount: 22, health01: 0.93, activity: 'feeding', dailyProduceUnits: 18, produceLabel: 'Rich Dairy' },
      { id: 'hrd_goats', farmName: 'Sunridge Ridge Pen', settlementId: 'sunridge_hills', species: 'goats', headCount: 35, health01: 0.91, activity: 'grazing', dailyProduceUnits: 14, produceLabel: 'Goat Cheese' },
      { id: 'hrd_sheep', farmName: 'Evergreen Pasture Flock', settlementId: 'evergreen_forest', species: 'sheep', headCount: 54, health01: 0.94, activity: 'resting', dailyProduceUnits: 16, produceLabel: 'Raw Wool' },
      { id: 'hrd_chickens', farmName: 'Greenfield Poultry House', settlementId: 'greenfield_farms', species: 'chickens', headCount: 160, health01: 0.96, activity: 'feeding', dailyProduceUnits: 52, produceLabel: 'Farm Eggs' },
    ];
  }

  private seedEquipment(): void {
    this.equipment = [
      { id: 'eq_tractor_1', name: 'FieldKing Utility Tractor', type: 'tractor', settlementId: 'greenfield_farms', conditionPct: 92, inService: true },
      { id: 'eq_harvester_1', name: 'GoldenGrain Combine Harvester', type: 'harvester', settlementId: 'greenfield_farms', conditionPct: 88, inService: true },
      { id: 'eq_seeder_1', name: 'Precision Multi-Row Seeder', type: 'seeder', settlementId: 'riverview_town', conditionPct: 95, inService: true },
      { id: 'eq_irrig_1', name: 'Solar Pivot Irrigation Rig', type: 'irrigation_rig', settlementId: 'sunridge_hills', conditionPct: 86, inService: true },
      { id: 'eq_truck_1', name: 'Rural Haulage Farm Truck', type: 'farm_truck', settlementId: 'greenfield_farms', conditionPct: 90, inService: true },
    ];
  }

  private seedPlants(): void {
    this.plants = [
      { id: 'fp_grain_mill', name: 'Greenfield Cooperative Grain Mill', kind: 'grain_mill', settlementId: 'greenfield_farms', rawStock: 120, finishedFoodStock: 85, dailyCapacity: 90 },
      { id: 'fp_dairy', name: 'Sunridge Valley Dairy Facility', kind: 'dairy_facility', settlementId: 'sunridge_hills', rawStock: 95, finishedFoodStock: 72, dailyCapacity: 75 },
      { id: 'fp_packaging', name: 'Riverview Fresh Packaging Centre', kind: 'packaging_center', settlementId: 'riverview_town', rawStock: 140, finishedFoodStock: 110, dailyCapacity: 110 },
      { id: 'fp_cold_store', name: 'Evergreen Harvest Cold Storage', kind: 'cold_storage', settlementId: 'evergreen_forest', rawStock: 80, finishedFoodStock: 95, dailyCapacity: 100 },
    ];
  }

  public getFields(): CropField108[] {
    return this.fields.map((f) => ({ ...f }));
  }

  public getHerds(): LivestockHerd108[] {
    return this.herds.map((h) => ({ ...h }));
  }

  public getEquipment(): FarmEquipment108[] {
    return this.equipment.map((e) => ({ ...e }));
  }

  public getFoodPlants(): FoodProcessingPlant108[] {
    return this.plants.map((p) => ({ ...p }));
  }

  public toggleIrrigation(fieldId: string): { ok: boolean; irrigationOn: boolean; message: string } {
    const f = this.fields.find((x) => x.id === fieldId);
    if (!f) return { ok: false, irrigationOn: false, message: 'Field not found.' };
    f.irrigationOn = !f.irrigationOn;
    return {
      ok: true,
      irrigationOn: f.irrigationOn,
      message: `${f.name} irrigation turned ${f.irrigationOn ? 'ON' : 'OFF'}.`,
    };
  }

  public serviceEquipment(equipmentId: string): { ok: boolean; conditionPct: number; message: string } {
    const eq = this.equipment.find((e) => e.id === equipmentId);
    if (!eq) return { ok: false, conditionPct: 0, message: 'Equipment not found.' };
    eq.conditionPct = 100;
    eq.inService = true;
    return { ok: true, conditionPct: 100, message: `${eq.name} serviced to 100%.` };
  }

  public harvestField(
    fieldId: string,
    day: number
  ): { ok: boolean; harvestedUnits: number; revenue: number; message: string } {
    const f = this.fields.find((x) => x.id === fieldId);
    if (!f) return { ok: false, harvestedUnits: 0, revenue: 0, message: 'Crop field not found.' };
    if (f.stage !== 'harvesting') {
      return { ok: false, harvestedUnits: 0, revenue: 0, message: `${f.name} is currently ${f.stage} (not ready).` };
    }
    if (f.lastHarvestedDay === day && day > 0) {
      return { ok: false, harvestedUnits: 0, revenue: 0, message: `${f.name} was already harvested today.` };
    }
    const harvestedUnits = f.yieldUnitsReady;
    const unitValue = 4.2 * (f.qualityPct / 100);
    const revenue = Math.round(harvestedUnits * unitValue * 100) / 100;

    // Reset crop back to planting stage after harvest
    f.stageIndex = 0;
    f.stage = CROP_STAGES_108[0];
    f.growthProgress01 = 0.05;
    f.lastHarvestedDay = Math.max(1, day);
    this.harvestedTotalUnits += harvestedUnits;
    this.farmRevenueTotal += revenue;

    // Route harvest into food-processing grain/packaging plant
    const targetPlant = this.plants[0];
    if (targetPlant) targetPlant.rawStock += harvestedUnits;

    return {
      ok: true,
      harvestedUnits,
      revenue,
      message: `Harvested ${harvestedUnits} ${f.crop} units from ${f.name} (est. $${revenue.toFixed(2)}).`,
    };
  }

  public stepAgricultureDay(
    day: number,
    options: { season?: 'spring' | 'summer' | 'autumn' | 'winter'; weather?: string }
  ): {
    settled: boolean;
    agriUnitsToWarehouse: number;
    foodUnitsProcessed: number;
    harvestedReadyCount: number;
  } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) {
      return { settled: false, agriUnitsToWarehouse: 0, foodUnitsProcessed: 0, harvestedReadyCount: 0 };
    }
    this.lastSettledDay = cleanDay;
    const weather = options.weather ?? 'clear';
    const isRain = weather === 'rain' || weather === 'heavy_rain' || weather === 'storm';
    const seasonMult =
      options.season === 'winter' ? 0.65 : options.season === 'spring' || options.season === 'summer' ? 1.15 : 0.95;

    let harvestedReadyCount = 0;
    for (const f of this.fields) {
      const waterBoost = f.irrigationOn || isRain ? 1.25 : 0.55;
      const growthStep = 0.24 * seasonMult * waterBoost * f.soilQuality01;
      f.growthProgress01 = Math.min(1, f.growthProgress01 + growthStep);
      const nextStageIdx = Math.min(4, Math.floor(f.growthProgress01 * 4.99));
      f.stageIndex = nextStageIdx;
      f.stage = CROP_STAGES_108[nextStageIdx];
      f.qualityPct = Math.round(Math.max(60, Math.min(99, f.qualityPct + (f.irrigationOn || isRain ? 1 : -2))));
      if (f.stage === 'harvesting') harvestedReadyCount++;
    }

    // Livestock daily produce
    const activities: Array<LivestockHerd108['activity']> = ['grazing', 'feeding', 'resting'];
    let livestockProduce = 0;
    for (let i = 0; i < this.herds.length; i++) {
      const h = this.herds[i];
      h.activity = activities[(cleanDay + i) % activities.length];
      livestockProduce += Math.round(h.dailyProduceUnits * h.health01);
    }

    // Process raw farm outputs into packaged food products
    const dairyPlant = this.plants.find((p) => p.kind === 'dairy_facility');
    if (dairyPlant) dairyPlant.rawStock += Math.round(livestockProduce * 0.6);

    let foodUnitsProcessed = 0;
    for (const plant of this.plants) {
      const processed = Math.min(plant.rawStock, plant.dailyCapacity);
      plant.rawStock -= processed;
      plant.finishedFoodStock += processed;
      foodUnitsProcessed += processed;
    }

    // Wear farm equipment lightly
    for (const eq of this.equipment) {
      eq.conditionPct = Math.max(30, eq.conditionPct - 1);
    }

    const agriUnitsToWarehouse = Math.round(livestockProduce * 0.4 + foodUnitsProcessed * 0.35);
    this.operatingCostTotal += 420;
    this.farmRevenueTotal += Math.round(agriUnitsToWarehouse * 3.1);

    return {
      settled: true,
      agriUnitsToWarehouse,
      foodUnitsProcessed,
      harvestedReadyCount,
    };
  }

  public getAuditSummary() {
    return {
      fieldCount: this.fields.length,
      readyToHarvest: this.fields.filter((f) => f.stage === 'harvesting').length,
      livestockSpeciesCount: this.herds.length,
      totalLivestockHead: this.herds.reduce((a, h) => a + h.headCount, 0),
      equipmentCount: this.equipment.length,
      processingPlantCount: this.plants.length,
      harvestedTotalUnits: this.harvestedTotalUnits,
      farmRevenueTotal: Math.round(this.farmRevenueTotal * 100) / 100,
      operatingCostTotal: Math.round(this.operatingCostTotal * 100) / 100,
    };
  }

  public exportSnapshot(): AgricultureSnapshotP108 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      harvestedTotalUnits: this.harvestedTotalUnits,
      farmRevenueTotal: this.farmRevenueTotal,
      fields: this.fields.map((f) => ({
        id: f.id,
        stageIndex: f.stageIndex,
        growthProgress01: f.growthProgress01,
        irrigationOn: f.irrigationOn,
        yieldUnitsReady: f.yieldUnitsReady,
        lastHarvestedDay: f.lastHarvestedDay,
      })),
      herds: this.herds.map((h) => ({ id: h.id, headCount: h.headCount, health01: h.health01, activity: h.activity })),
      plants: this.plants.map((p) => ({ id: p.id, rawStock: p.rawStock, finishedFoodStock: p.finishedFoodStock })),
      equipment: this.equipment.map((e) => ({ id: e.id, conditionPct: e.conditionPct })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<AgricultureSnapshotP108>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.harvestedTotalUnits === 'number') this.harvestedTotalUnits = Math.max(0, Math.floor(snap.harvestedTotalUnits));
    if (typeof snap.farmRevenueTotal === 'number') this.farmRevenueTotal = Math.max(0, snap.farmRevenueTotal);
    if (Array.isArray(snap.fields)) {
      for (const f of snap.fields) {
        const target = this.fields.find((x) => x.id === f.id);
        if (target) {
          target.stageIndex = Math.max(0, Math.min(4, Math.floor(f.stageIndex ?? target.stageIndex)));
          target.stage = CROP_STAGES_108[target.stageIndex];
          target.growthProgress01 = Math.max(0, Math.min(1, f.growthProgress01 ?? target.growthProgress01));
          target.irrigationOn = Boolean(f.irrigationOn);
          target.yieldUnitsReady = Math.max(0, Math.floor(f.yieldUnitsReady ?? target.yieldUnitsReady));
          target.lastHarvestedDay = Math.max(0, Math.floor(f.lastHarvestedDay ?? 0));
        }
      }
    }
    if (Array.isArray(snap.herds)) {
      for (const h of snap.herds) {
        const target = this.herds.find((x) => x.id === h.id);
        if (target) {
          target.headCount = Math.max(0, Math.floor(h.headCount ?? target.headCount));
          target.health01 = Math.max(0.2, Math.min(1, h.health01 ?? target.health01));
        }
      }
    }
    if (Array.isArray(snap.plants)) {
      for (const p of snap.plants) {
        const target = this.plants.find((x) => x.id === p.id);
        if (target) {
          target.rawStock = Math.max(0, Math.floor(p.rawStock ?? target.rawStock));
          target.finishedFoodStock = Math.max(0, Math.floor(p.finishedFoodStock ?? target.finishedFoodStock));
        }
      }
    }
    if (Array.isArray(snap.equipment)) {
      for (const e of snap.equipment) {
        const target = this.equipment.find((x) => x.id === e.id);
        if (target) target.conditionPct = Math.max(10, Math.min(100, e.conditionPct ?? target.conditionPct));
      }
    }
    return true;
  }
}
