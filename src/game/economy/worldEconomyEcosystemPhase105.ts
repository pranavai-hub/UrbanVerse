import {
  GlobalEconomyEnginePhase101,
  GlobalEconomySnapshotP101,
} from './globalEconomyEnginePhase101';
import {
  BankingCreditPhase102,
  BankingSnapshotP102,
} from './bankingCreditPhase102';
import {
  RealEstateMarketPhase103,
  RealEstateSnapshotP103,
} from './realEstateMarketPhase103';
import {
  ConstructionDevelopmentPhase104,
  ConstructionSnapshotP104,
  SharedMaterialId,
} from './constructionDevelopmentPhase104';
import {
  IndustrialManufacturingPhase105,
  IndustrialSnapshotP105,
} from './industrialManufacturingPhase105';
import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// UNIFIED PHASES 101–105 ECONOMY, BANKING, REAL ESTATE, CONSTRUCTION &
// INDUSTRIAL COORDINATOR
// Wires all 5 engines together with idempotent daily simulation, compact
// localStorage persistence, and honest implemented-vs-simulated audit output.
// Strictly stops at Phase 105 (no Phase 106 code).
// ============================================================================

export const ECONOMY_P101_105_STORAGE_KEY = 'urbanverse_economy_ecosystem_p101_105_v1';

export interface EconomyEcosystemSnapshotP101To105 {
  version: 1;
  savedAtIso: string;
  currentDay: number;
  phase101: GlobalEconomySnapshotP101;
  phase102: BankingSnapshotP102;
  phase103: RealEstateSnapshotP103;
  phase104: ConstructionSnapshotP104;
  phase105: IndustrialSnapshotP105;
}

export class WorldEconomyEcosystemPhase105 {
  public readonly globalEconomy = new GlobalEconomyEnginePhase101();
  public readonly banking = new BankingCreditPhase102();
  public readonly realEstate = new RealEstateMarketPhase103();
  public readonly construction = new ConstructionDevelopmentPhase104();
  public readonly industry = new IndustrialManufacturingPhase105();

  private currentDay = 0;
  private loadedOnce = false;
  private lastTickHour = -1;

  public getCurrentDay(): number {
    return this.currentDay;
  }

  public syncOwnershipFromStore(ownedBusinessIds: string[], ownedPropertyIds: string[]): void {
    this.globalEconomy.syncPlayerBusinessOwnership(ownedBusinessIds);
    this.realEstate.syncPlayerOwnedProperties(ownedPropertyIds);
  }

  public setActiveSettlement(settlementId: PopulationSettlementId): void {
    this.globalEconomy.setActiveSettlement(settlementId);
    this.construction.setActiveSettlement(settlementId);
  }

  /**
   * Low-frequency simulation hook invoked from the world tick loop.
   * Advances one simulated economic day whenever gameHour wraps past midnight.
   */
  public observeGameClock(
    gameHour: number,
    options: {
      season?: 'spring' | 'summer' | 'autumn' | 'winter';
      weather?: string;
      primaryBankBalance: number;
    }
  ): boolean {
    if (this.lastTickHour >= 0 && gameHour < this.lastTickHour && this.lastTickHour - gameHour > 12) {
      this.stepEconomicDay(this.currentDay + 1, options);
      this.lastTickHour = gameHour;
      return true;
    }
    this.lastTickHour = gameHour;
    return false;
  }

  public stepEconomicDay(
    targetDay: number,
    options: {
      season?: 'spring' | 'summer' | 'autumn' | 'winter';
      weather?: string;
      primaryBankBalance: number;
    }
  ): {
    settled: boolean;
    day: number;
    interestEarned: number;
    autoLoanDue: number;
    rentCollected: number;
    producedUnits: number;
    completedProjects: number;
  } {
    const cleanDay = Math.max(0, Math.floor(targetDay));
    if (cleanDay <= this.currentDay) {
      return {
        settled: false,
        day: this.currentDay,
        interestEarned: 0,
        autoLoanDue: 0,
        rentCollected: 0,
        producedUnits: 0,
        completedProjects: 0,
      };
    }
    this.currentDay = cleanDay;
    const weather = options.weather ?? 'clear';

    // 1. Industrial production (Phase 105) -> supplies Phase 104 construction & Phase 101 businesses
    const p105 = this.industry.stepProductionDay(cleanDay, weather);
    for (const [mat, qty] of Object.entries(p105.deliveriesToConstruction) as Array<[SharedMaterialId, number]>) {
      if (qty > 0) this.construction.deliverMaterialFromFactory(mat, qty);
    }
    for (const d of p105.deliveriesToBusinesses) {
      this.globalEconomy.injectSupplyDelivery(d.businessId, d.units, cleanDay);
    }

    // 2. Global Economy (Phase 101)
    this.globalEconomy.stepEconomicDay(cleanDay, { season: options.season, weather });

    // 3. Banking & Loans (Phase 102)
    const p102 = this.banking.stepBankingDay(cleanDay, options.primaryBankBalance);

    // 4. Construction & Architecture (Phase 104) -> completed builds boost Phase 103 properties
    const p104 = this.construction.stepConstructionDay(cleanDay, weather);
    for (const propId of p104.completedProjectPropertyIds) {
      this.realEstate.boostPropertyConditionFromConstruction(propId, 0.25, 0.14);
    }

    // 5. Real Estate & Housing (Phase 103) informed by Phase 101 settlement macro state
    const growthMap: Record<string, { growthAnnual: number; inflationAnnual: number; demandIndex: number }> = {};
    for (const s of this.globalEconomy.getSettlements()) {
      growthMap[s.settlementId] = {
        growthAnnual: s.gdpGrowthAnnual,
        inflationAnnual: s.inflationRateAnnual,
        demandIndex: s.consumerDemandIndex,
      };
    }
    this.realEstate.stepMarketDay(cleanDay, growthMap);
    const rent = this.realEstate.collectPlayerLeaseRentForDay(cleanDay);

    return {
      settled: true,
      day: cleanDay,
      interestEarned: p102.interestEarned,
      autoLoanDue: p102.totalAutoDue,
      rentCollected: rent.collected,
      producedUnits: p105.totalProduced,
      completedProjects: p104.completedProjectPropertyIds.length,
    };
  }

  public getPhase101To105Audit() {
    const p101Audit = this.globalEconomy.verifyAccountingIntegrity();
    const env = this.industry.getEnvironmentalSummary();
    return {
      phasesImplemented: [101, 102, 103, 104, 105],
      phase106Started: false,
      currentDay: this.currentDay,
      phase101: {
        ...p101Audit,
        macro: this.globalEconomy.getMacroSummary(),
        stockCount: this.globalEconomy.getStocks().length,
        newsCount: this.globalEconomy.getNews().length,
      },
      phase102: {
        bankCount: this.banking.getBanks().length,
        atmCount: this.banking.getAtms().length,
        creditScore: this.banking.getCreditScore(),
        creditRating: this.banking.getCreditRatingLabel(),
        activeLoans: this.banking.getLoans().filter((l) => l.status !== 'paid_off').length,
        activeDebtTotal: this.banking.getActiveDebtTotal(),
      },
      phase103: {
        propertyCount: this.realEstate.getListings().length,
        categoryCoverage: this.realEstate.getCategoryCoverageCount(),
        agencyCount: this.realEstate.getAgencies().length,
        activeLeases: this.realEstate.getAgreements().filter((a) => a.isActive).length,
      },
      phase104: {
        companyCount: this.construction.getCompanies().length,
        projectCount: this.construction.getProjects().length,
        stagesCount: 10,
      },
      phase105: {
        facilityCount: this.industry.getFacilities().length,
        typeCoverage: this.industry.getTypeCoverageCount(),
        routeCount: this.industry.getRoutes().length,
        environmental: env,
      },
      honestScopeNote: {
        functional: [
          'Single-store-synced checking/wallet balance transfers & ATM logging',
          'Simulated stock portfolio buy/sell with duplicate-tx guard',
          '5 loan types with exact amortization, early payoff & credit score updates',
          'Property inspection, renovation & Phase 6 catalog integration',
          '10-stage weather/material-gated construction funding & 11-type factory maintenance',
          'LocalStorage persistence with strict snapshot validation',
        ],
        simulated: [
          'Background NPC spending, payroll, deposits, and housing relocations',
          'Distant settlement business revenue, stock market drift & macro news',
          'Background factory production output, freight route status & environmental metrics',
          'No real-world banking, crypto, brokerage, or external financial APIs',
        ],
      },
    };
  }

  public exportSnapshot(): EconomyEcosystemSnapshotP101To105 {
    return {
      version: 1,
      savedAtIso: new Date().toISOString(),
      currentDay: this.currentDay,
      phase101: this.globalEconomy.exportSnapshot(),
      phase102: this.banking.exportSnapshot(),
      phase103: this.realEstate.exportSnapshot(),
      phase104: this.construction.exportSnapshot(),
      phase105: this.industry.exportSnapshot(),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<EconomyEcosystemSnapshotP101To105>;
    if (snap.version !== 1) return false;
    if (typeof snap.currentDay === 'number' && Number.isFinite(snap.currentDay)) {
      this.currentDay = Math.max(0, Math.floor(snap.currentDay));
    }
    const ok101 = this.globalEconomy.importSnapshot(snap.phase101);
    const ok102 = this.banking.importSnapshot(snap.phase102);
    const ok103 = this.realEstate.importSnapshot(snap.phase103);
    const ok104 = this.construction.importSnapshot(snap.phase104);
    const ok105 = this.industry.importSnapshot(snap.phase105);
    return ok101 || ok102 || ok103 || ok104 || ok105;
  }

  public saveToLocalStorage(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(ECONOMY_P101_105_STORAGE_KEY, JSON.stringify(this.exportSnapshot()));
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
      const raw = localStorage.getItem(ECONOMY_P101_105_STORAGE_KEY);
      if (!raw) return false;
      return this.importSnapshot(JSON.parse(raw));
    } catch {
      return false;
    }
  }
}

let singletonInstance: WorldEconomyEcosystemPhase105 | null = null;

export function getWorldEconomyEcosystem(): WorldEconomyEcosystemPhase105 {
  if (!singletonInstance) {
    singletonInstance = new WorldEconomyEcosystemPhase105();
  }
  return singletonInstance;
}
