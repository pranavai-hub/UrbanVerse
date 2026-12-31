import { RetailConsumerPhase106, RetailSnapshotP106 } from './retailConsumerPhase106';
import { WholesaleLogisticsPhase107, LogisticsSnapshotP107 } from './wholesaleLogisticsPhase107';
import { AgricultureFarmingPhase108, AgricultureSnapshotP108 } from './agricultureFarmingPhase108';
import { HospitalityTourismPhase109, HospitalitySnapshotP109 } from './hospitalityTourismPhase109';
import { HealthcarePublicPhase110, HealthcareSnapshotP110 } from './healthcarePublicPhase110';
import { getWorldEconomyEcosystem } from './worldEconomyEcosystemPhase105';

// ============================================================================
// UNIFIED PHASES 106–110 ECOSYSTEM COORDINATOR
// Keeps Phases 101–105 (WorldEconomyEcosystemPhase105) 100% intact and
// wires the full cross-phase supply chain:
//   Agriculture (108) & Factories (105) -> Warehouses & Wholesale (107) ->
//   Retail (106) / Hospitality (109) / Healthcare (110) -> Consumers
// Driven by Phase 101 macro inflation/demand & Phase 102 banking/ledger.
// Strictly stops at Phase 110 — NO Phase 111 code.
// ============================================================================

export const ECOSYSTEM_P106_110_STORAGE_KEY = 'urbanverse_ecosystem_p106_110_v1';

export interface EcosystemSnapshotP106To110 {
  version: 1;
  savedAtIso: string;
  currentDay: number;
  phase106: RetailSnapshotP106;
  phase107: LogisticsSnapshotP107;
  phase108: AgricultureSnapshotP108;
  phase109: HospitalitySnapshotP109;
  phase110: HealthcareSnapshotP110;
}

export class WorldEcosystemPhase106To110 {
  public readonly retail = new RetailConsumerPhase106();
  public readonly logistics = new WholesaleLogisticsPhase107();
  public readonly agriculture = new AgricultureFarmingPhase108();
  public readonly hospitality = new HospitalityTourismPhase109();
  public readonly healthcare = new HealthcarePublicPhase110();

  private currentDay = 0;
  private loadedOnce = false;
  private lastTickHour = -1;

  public getCurrentDay(): number {
    return this.currentDay;
  }

  public observeGameClock(
    gameHour: number,
    options: { season?: 'spring' | 'summer' | 'autumn' | 'winter'; weather?: string }
  ): boolean {
    if (this.lastTickHour >= 0 && gameHour < this.lastTickHour && this.lastTickHour - gameHour > 12) {
      this.stepEcosystemDay(this.currentDay + 1, options);
      this.lastTickHour = gameHour;
      return true;
    }
    this.lastTickHour = gameHour;
    return false;
  }

  public stepEcosystemDay(
    targetDay: number,
    options: {
      season?: 'spring' | 'summer' | 'autumn' | 'winter';
      weather?: string;
      inflationRateAnnual?: number;
      consumerDemandIndex?: number;
    } = {}
  ): {
    settled: boolean;
    day: number;
    deliveredShipments: number;
    agriUnitsRouted: number;
    retailNpcRevenue: number;
    hospitalityRevenue: number;
    healthcareRevenue: number;
  } {
    const cleanDay = Math.max(0, Math.floor(targetDay));
    if (cleanDay <= this.currentDay) {
      return {
        settled: false,
        day: this.currentDay,
        deliveredShipments: 0,
        agriUnitsRouted: 0,
        retailNpcRevenue: 0,
        hospitalityRevenue: 0,
        healthcareRevenue: 0,
      };
    }
    this.currentDay = cleanDay;

    // Pull live macro parameters from Phase 101 (no duplicate economy!)
    const macro = getWorldEconomyEcosystem().globalEconomy.getMacroSummary();
    const inflation = options.inflationRateAnnual ?? macro.globalInflationAnnual ?? 0.03;
    const demand = options.consumerDemandIndex ?? macro.avgPriceIndex ?? 1.0;
    const weather = options.weather ?? 'clear';

    // 1. Phase 108 Agriculture & Food Processing -> feeds Phase 107 Cold Warehouse & Phase 109 Restaurants
    const p108 = this.agriculture.stepAgricultureDay(cleanDay, { season: options.season, weather });
    if (p108.agriUnitsToWarehouse > 0) {
      this.logistics.receiveFactoryOrFarmSupply('wh_pr_cold_a', 'agriculture', p108.agriUnitsToWarehouse);
      this.hospitality.deliverIngredients('rest_seaside_bistro', Math.round(p108.agriUnitsToWarehouse * 0.25));
      this.hospitality.deliverIngredients('rest_neon_bites', Math.round(p108.agriUnitsToWarehouse * 0.2));
    }

    // 2. Phase 105 Industrial baseline feed into Phase 107 Bonded Warehouse
    this.logistics.receiveFactoryOrFarmSupply('wh_pr_bonded_b', 'clothing', 12);
    this.logistics.receiveFactoryOrFarmSupply('wh_pr_bonded_b', 'electronics', 8);
    this.logistics.receiveFactoryOrFarmSupply('wh_pr_cold_a', 'medical_supplies', 14);

    // 3. Phase 107 Logistics & Shipments -> automatically restocks Retail (106), Hospitality (109), Healthcare (110)
    const p107 = this.logistics.stepLogisticsDay(cleanDay, weather, inflation);
    for (const s of p107.deliveredShipments) {
      if (s.destinationType === 'retail') {
        this.retail.receiveWholesaleRestock(s.toNodeId, s.quantity);
      } else if (s.destinationType === 'hospitality') {
        this.hospitality.deliverIngredients(s.toNodeId, s.quantity);
      } else if (s.destinationType === 'healthcare') {
        this.healthcare.deliverMedicalSupplies(s.toNodeId, s.quantity);
      }
    }

    // 4. Phase 106 Retail & Consumer Markets
    const p106 = this.retail.stepRetailDay(cleanDay, {
      inflationRateAnnual: inflation,
      consumerDemandIndex: demand,
      season: options.season,
    });

    // 5. Phase 109 Restaurants, Hotels & Tourism
    const p109 = this.hospitality.stepHospitalityDay(cleanDay, {
      season: options.season,
      demandIndex: demand,
    });

    // 6. Phase 110 Healthcare & Public Health
    const p110 = this.healthcare.stepHealthcareDay(cleanDay);

    return {
      settled: true,
      day: cleanDay,
      deliveredShipments: p107.deliveredShipments.length,
      agriUnitsRouted: p108.agriUnitsToWarehouse,
      retailNpcRevenue: p106.totalNpcRevenue,
      hospitalityRevenue: p109.hospitalityRevenue,
      healthcareRevenue: p110.patientRevenue,
    };
  }

  public getPhase106To110Audit() {
    return {
      phasesImplemented: [106, 107, 108, 109, 110],
      phase111Started: false,
      currentDay: this.currentDay,
      phase106: this.retail.getAuditSummary(),
      phase107: this.logistics.getAuditSummary(),
      phase108: this.agriculture.getAuditSummary(),
      phase109: this.hospitality.getAuditSummary(),
      phase110: this.healthcare.getAuditSummary(),
    };
  }

  public exportSnapshot(): EcosystemSnapshotP106To110 {
    return {
      version: 1,
      savedAtIso: new Date().toISOString(),
      currentDay: this.currentDay,
      phase106: this.retail.exportSnapshot(),
      phase107: this.logistics.exportSnapshot(),
      phase108: this.agriculture.exportSnapshot(),
      phase109: this.hospitality.exportSnapshot(),
      phase110: this.healthcare.exportSnapshot(),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<EcosystemSnapshotP106To110>;
    if (snap.version !== 1) return false;
    if (typeof snap.currentDay === 'number' && Number.isFinite(snap.currentDay)) {
      this.currentDay = Math.max(0, Math.floor(snap.currentDay));
    }
    const ok106 = this.retail.importSnapshot(snap.phase106);
    const ok107 = this.logistics.importSnapshot(snap.phase107);
    const ok108 = this.agriculture.importSnapshot(snap.phase108);
    const ok109 = this.hospitality.importSnapshot(snap.phase109);
    const ok110 = this.healthcare.importSnapshot(snap.phase110);
    return ok106 || ok107 || ok108 || ok109 || ok110;
  }

  public saveToLocalStorage(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(ECOSYSTEM_P106_110_STORAGE_KEY, JSON.stringify(this.exportSnapshot()));
      return true;
    } catch {
      return false;
    }
  }

  public loadFromLocalStorageOnce(): boolean {
    if (this.loadedOnce) return false;
    this.loadedOnce = true;
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(ECOSYSTEM_P106_110_STORAGE_KEY);
      if (!raw) return false;
      return this.importSnapshot(JSON.parse(raw));
    } catch {
      return false;
    }
  }
}

let singletonP106To110: WorldEcosystemPhase106To110 | null = null;

export function getWorldEcosystemPhase106To110(): WorldEcosystemPhase106To110 {
  if (!singletonP106To110) {
    singletonP106To110 = new WorldEcosystemPhase106To110();
  }
  return singletonP106To110;
}
