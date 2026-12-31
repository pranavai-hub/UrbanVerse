import {
  LEGITIMATE_BUSINESS_CATALOG,
  LegitimateBusinessAsset,
} from './EconomyManager';
import {
  PopulationSettlementId,
  SETTLEMENT_POPULATION_PROFILES,
} from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 101 — GLOBAL ECONOMY, FINANCIAL MARKETS & DYNAMIC BUSINESS ECOSYSTEM
// Connects all 17 settlements, 11 business categories, supply/demand pricing,
// NPC economic participation, employment, fictional in-game stock markets,
// dynamic economic events, 3-tier simulation scaling, and deduped ledgers.
// ============================================================================

export type BusinessCategory101 =
  | 'Retail'
  | 'Restaurant & Cafe'
  | 'Supermarket'
  | 'Hotel'
  | 'Fuel Station'
  | 'Vehicle Dealership'
  | 'Service Business'
  | 'Factory'
  | 'Office'
  | 'Entertainment'
  | 'Real Estate';

export const ALL_11_BUSINESS_CATEGORIES: BusinessCategory101[] = [
  'Retail',
  'Restaurant & Cafe',
  'Supermarket',
  'Hotel',
  'Fuel Station',
  'Vehicle Dealership',
  'Service Business',
  'Factory',
  'Office',
  'Entertainment',
  'Real Estate',
];

export type EconomicSimulationTier =
  | 'nearby_detailed'
  | 'regional_aggregated'
  | 'distant_statistical';

export type EconomicEventType =
  | 'new_business_opening'
  | 'business_closure'
  | 'supply_shortage'
  | 'tourism_surge'
  | 'logistics_disruption'
  | 'interest_rate_shift';

export interface EconomicBusinessNode {
  id: string;
  name: string;
  category: BusinessCategory101;
  settlementId: PopulationSettlementId;
  ownerType: 'player' | 'npc' | 'corporation' | 'municipal';
  ownerLabel: string;
  isCatalogBusiness: boolean;
  isOpen: boolean;
  basePriceIndex: number; // 1.0 = baseline
  dynamicPriceIndex: number; // bounded [0.72, 1.42]
  inventoryUnits: number;
  maxInventoryUnits: number;
  restockPerDay: number;
  dailyDemandUnits: number;
  dailyRevenue: number;
  dailyExpenses: number;
  dailyProfit: number;
  cashReserve: number;
  employees: number;
  maxEmployees: number;
  avgSalaryPerDay: number;
  shortageActive: boolean;
  surplusActive: boolean;
  simulationTier: EconomicSimulationTier;
  cumulativeSalesCount: number;
  lastUpdatedDay: number;
}

export interface SettlementEconomyState {
  settlementId: PopulationSettlementId;
  name: string;
  population: number;
  economicTier: 'financial_core' | 'industrial_hub' | 'resort_tourism' | 'suburban_retail' | 'agricultural' | 'frontier_town';
  inflationRateAnnual: number; // e.g., 0.028 = 2.8%
  gdpGrowthAnnual: number; // e.g., 0.032 = 3.2%
  unemploymentRate: number; // e.g., 0.048 = 4.8%
  avgHouseholdIncomeDaily: number;
  tourismMultiplier: number;
  consumerDemandIndex: number; // ~0.7 to 1.45
  totalDailyCirculation: number;
  priceLevelIndex: number; // 1.0 = baseline
  businessCount: number;
  activeEventCount: number;
}

export interface JobVacancy101 {
  id: string;
  businessId: string;
  businessName: string;
  settlementId: PopulationSettlementId;
  title: string;
  salaryPerDay: number;
  requiredSkillLevel: number; // 1-5
  openSlots: number;
  promotionPathTitle: string;
}

export interface FictionalMarketStock {
  ticker: string;
  companyName: string;
  sector: BusinessCategory101 | 'Industrial' | 'Finance';
  settlementId: PopulationSettlementId;
  businessId: string | null;
  price: number;
  previousClose: number;
  dayChangePct: number;
  volatility: number; // daily sigma
  dividendYieldAnnual: number;
  marketCapM: number;
  valuationMultiple: number;
  history: number[]; // last 14 closes
}

export interface FictionalMarketIndex {
  id: string;
  name: string;
  symbol: string;
  value: number;
  previousClose: number;
  changePct: number;
}

export interface PortfolioHolding {
  ticker: string;
  shares: number;
  avgCostBasis: number;
}

export interface EconomicNewsItem {
  id: string;
  day: number;
  settlementId: PopulationSettlementId | 'global';
  eventType: EconomicEventType;
  headline: string;
  impactSummary: string;
  severity: 'low' | 'medium' | 'high';
  durationDays: number;
  daysRemaining: number;
}

export interface UnifiedEconomicEntry {
  txId: string;
  day: number;
  settlementId: PopulationSettlementId;
  category:
    | 'npc_purchase'
    | 'business_restock'
    | 'payroll'
    | 'stock_buy'
    | 'stock_sell'
    | 'dividend'
    | 'event_adjustment'
    | 'construction'
    | 'manufacturing'
    | 'banking'
    | 'real_estate';
  amount: number;
  description: string;
  counterpartyId: string;
}

export interface GlobalEconomySnapshotP101 {
  version: 1;
  lastSettledDay: number;
  totalMoneySupply: number;
  globalInflationAnnual: number;
  globalGrowthAnnual: number;
  centralPolicyRate: number;
  portfolio: PortfolioHolding[];
  businesses: Array<{
    id: string;
    ownerType: EconomicBusinessNode['ownerType'];
    isOpen: boolean;
    dynamicPriceIndex: number;
    inventoryUnits: number;
    cashReserve: number;
    employees: number;
    dailyRevenue: number;
    dailyExpenses: number;
    shortageActive: boolean;
    surplusActive: boolean;
    cumulativeSalesCount: number;
    lastUpdatedDay: number;
  }>;
  stocks: Array<{
    ticker: string;
    price: number;
    previousClose: number;
    history: number[];
  }>;
  news: EconomicNewsItem[];
  processedTxIds: string[];
  recentEntries: UnifiedEconomicEntry[];
}

export interface EconomyAccountingAudit {
  isValid: boolean;
  duplicateTxCount: number;
  negativeReserveBusinesses: number;
  outOfBoundPrices: number;
  totalTrackedBusinessCash: number;
  totalDailyRevenue: number;
  totalDailyExpenses: number;
  totalBusinesses: number;
  categoryCoverageCount: number;
  settlementCoverageCount: number;
  tierCounts: Record<EconomicSimulationTier, number>;
}

const ZONE_TO_SETTLEMENT: Record<string, PopulationSettlementId> = {
  vice_bay_central: 'vice_bay_city',
  vice_bay_coast: 'paradise_beach',
  sunridge_residential: 'sunridge_hills',
  metrovale_business: 'metrovale_city',
  metrovale_industrial: 'ironridge_industrial',
  lakewood_region: 'zenith_lake',
  northpoint_mountains: 'frostpeak_mountains',
  eastern_frontier: 'eastern_frontier',
  harbour_trade: 'port_royale_harbor',
  airport_zone: 'urbanverse_airport',
};

function mapCatalogSectorToCategory(sector: LegitimateBusinessAsset['sector']): BusinessCategory101 {
  switch (sector) {
    case 'Restaurants':
      return 'Restaurant & Cafe';
    case 'Hotels':
      return 'Hotel';
    case 'Vehicle Dealerships':
      return 'Vehicle Dealership';
    case 'Construction':
      return 'Factory';
    case 'Logistics':
      return 'Service Business';
    case 'Aviation Services':
      return 'Entertainment';
    case 'Maritime Services':
      return 'Service Business';
    case 'Farms':
      return 'Supermarket';
    case 'Technology':
      return 'Office';
    case 'Property Development':
      return 'Real Estate';
    default:
      return 'Retail';
  }
}

function deterministicHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolveSettlementTier(
  densityClass: string,
  id: PopulationSettlementId
): SettlementEconomyState['economicTier'] {
  if (id === 'ironridge_industrial' || id === 'port_royale_harbor') return 'industrial_hub';
  if (densityClass === 'metropolis') return 'financial_core';
  if (densityClass === 'resort_beach' || id === 'dreamland_entertainment') return 'resort_tourism';
  if (densityClass === 'rural' || id === 'greenfield_farms') return 'agricultural';
  if (densityClass === 'suburban' || densityClass === 'town') return 'suburban_retail';
  return 'frontier_town';
}

const MAX_PROCESSED_TX_IDS = 1200;
const MAX_RECENT_ENTRIES = 120;
const MAX_NEWS_ITEMS = 24;
const PRICE_MIN = 0.72;
const PRICE_MAX = 1.42;

export class GlobalEconomyEnginePhase101 {
  private businesses: Map<string, EconomicBusinessNode> = new Map();
  private settlements: Map<PopulationSettlementId, SettlementEconomyState> = new Map();
  private stocks: Map<string, FictionalMarketStock> = new Map();
  private portfolio: Map<string, PortfolioHolding> = new Map();
  private vacancies: JobVacancy101[] = [];
  private news: EconomicNewsItem[] = [];
  private processedTxIds: Set<string> = new Set();
  private processedTxOrder: string[] = [];
  private recentEntries: UnifiedEconomicEntry[] = [];
  private duplicateTxCount = 0;

  private lastSettledDay = 0;
  private totalMoneySupply = 485_000_000;
  private globalInflationAnnual = 0.028;
  private globalGrowthAnnual = 0.031;
  private centralPolicyRate = 0.045;
  private activeSettlementId: PopulationSettlementId = 'vice_bay_city';

  constructor() {
    this.initializeSettlements();
    this.initializeBusinesses();
    this.initializeStocks();
    this.rebuildVacancies();
    this.seedInitialNews();
  }

  private initializeSettlements(): void {
    for (const profile of SETTLEMENT_POPULATION_PROFILES) {
      const econTier = resolveSettlementTier(profile.densityClass, profile.settlementId);
      const baseIncome =
        econTier === 'financial_core'
          ? 245
          : econTier === 'resort_tourism'
            ? 205
            : econTier === 'industrial_hub'
              ? 188
              : econTier === 'suburban_retail'
                ? 172
                : econTier === 'agricultural'
                  ? 138
                  : 152;
      const baseInflation =
        econTier === 'financial_core'
          ? 0.032
          : econTier === 'resort_tourism'
            ? 0.034
            : econTier === 'industrial_hub'
              ? 0.027
              : 0.024;
      const baseGrowth =
        econTier === 'financial_core'
          ? 0.038
          : econTier === 'resort_tourism'
            ? 0.041
            : econTier === 'industrial_hub'
              ? 0.029
              : 0.022;
      const baseUnemp =
        econTier === 'financial_core'
          ? 0.041
          : econTier === 'agricultural'
            ? 0.056
            : econTier === 'industrial_hub'
              ? 0.052
              : 0.046;
      const tourism =
        econTier === 'resort_tourism'
          ? 1.38
          : profile.settlementId === 'vice_bay_city'
            ? 1.24
            : profile.settlementId === 'metrovale_city'
              ? 1.12
              : 0.92;

      this.settlements.set(profile.settlementId, {
        settlementId: profile.settlementId,
        name: profile.name,
        population: profile.totalAllocation,
        economicTier: econTier,
        inflationRateAnnual: baseInflation,
        gdpGrowthAnnual: baseGrowth,
        unemploymentRate: baseUnemp,
        avgHouseholdIncomeDaily: baseIncome,
        tourismMultiplier: tourism,
        consumerDemandIndex: round2(0.96 + (tourism - 1) * 0.35),
        totalDailyCirculation: Math.round(profile.totalAllocation * baseIncome * 0.42),
        priceLevelIndex: econTier === 'financial_core' ? 1.08 : econTier === 'resort_tourism' ? 1.05 : 0.96,
        businessCount: 0,
        activeEventCount: 0,
      });
    }
  }

  private initializeBusinesses(): void {
    // 1. Wrap all existing catalog businesses preserving IDs and numbers
    for (const biz of LEGITIMATE_BUSINESS_CATALOG) {
      const settlementId = ZONE_TO_SETTLEMENT[biz.zoneId] ?? 'vice_bay_city';
      const maxInv = 120 + biz.employeeCount * 4;
      const node: EconomicBusinessNode = {
        id: biz.id,
        name: biz.name,
        category: mapCatalogSectorToCategory(biz.sector),
        settlementId,
        ownerType: biz.id === 'biz_neon_bites_franchise' ? 'player' : 'corporation',
        ownerLabel: biz.id === 'biz_neon_bites_franchise' ? 'Phoenix Carter' : 'Urbanverse Holdings',
        isCatalogBusiness: true,
        isOpen: true,
        basePriceIndex: 1.0,
        dynamicPriceIndex: 1.0,
        inventoryUnits: Math.round(maxInv * 0.78),
        maxInventoryUnits: maxInv,
        restockPerDay: Math.round(maxInv * 0.28),
        dailyDemandUnits: Math.round(maxInv * 0.25),
        dailyRevenue: biz.dailyGrossRevenue,
        dailyExpenses: biz.dailyOperatingCost,
        dailyProfit: biz.dailyGrossRevenue - biz.dailyOperatingCost,
        cashReserve: Math.max(10_000, Math.round(biz.purchasePrice * 0.35)),
        employees: biz.employeeCount,
        maxEmployees: Math.round(biz.employeeCount * 1.25),
        avgSalaryPerDay: Math.max(90, Math.round((biz.dailyOperatingCost * 0.52) / Math.max(1, biz.employeeCount))),
        shortageActive: false,
        surplusActive: false,
        simulationTier: settlementId === this.activeSettlementId ? 'nearby_detailed' : 'regional_aggregated',
        cumulativeSalesCount: 0,
        lastUpdatedDay: 0,
      };
      this.businesses.set(node.id, node);
    }

    // 2. Ensure regional coverage across all 17 settlements & all 11 business categories
    const categoryTemplates: Array<{
      cat: BusinessCategory101;
      suffix: string;
      rev: number;
      exp: number;
      emp: number;
    }> = [
      { cat: 'Retail', suffix: 'Mercantile Arcade', rev: 3100, exp: 1950, emp: 12 },
      { cat: 'Restaurant & Cafe', suffix: 'Harbour Table Bistro', rev: 2800, exp: 1700, emp: 14 },
      { cat: 'Supermarket', suffix: 'FreshWay Market', rev: 5400, exp: 3900, emp: 22 },
      { cat: 'Hotel', suffix: 'Grand Horizon Inn', rev: 7600, exp: 4200, emp: 28 },
      { cat: 'Fuel Station', suffix: 'PetroFlow Station & EV', rev: 4100, exp: 2950, emp: 8 },
      { cat: 'Vehicle Dealership', suffix: 'MotorHub Showroom', rev: 8200, exp: 5100, emp: 18 },
      { cat: 'Service Business', suffix: 'MetroCare Services', rev: 2600, exp: 1550, emp: 11 },
      { cat: 'Factory', suffix: 'Precision Works Plant', rev: 11800, exp: 7600, emp: 44 },
      { cat: 'Office', suffix: 'Civic Commerce Tower', rev: 6900, exp: 4100, emp: 30 },
      { cat: 'Entertainment', suffix: 'Starlight Cinema & Arena', rev: 5200, exp: 3100, emp: 20 },
      { cat: 'Real Estate', suffix: 'Keystone Property Group', rev: 6400, exp: 3500, emp: 16 },
    ];

    SETTLEMENT_POPULATION_PROFILES.forEach((profile, idx) => {
      // At least 3 distinct category businesses per settlement, covering all 11 categories globally
      const picks = [
        categoryTemplates[idx % categoryTemplates.length],
        categoryTemplates[(idx + 3) % categoryTemplates.length],
        categoryTemplates[(idx + 7) % categoryTemplates.length],
      ];
      for (const pick of picks) {
        const id = `biz_reg_${profile.settlementId}_${pick.cat.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
        if (this.businesses.has(id)) continue;
        const popScale = clamp(profile.totalAllocation / 75_000, 0.45, 1.85);
        const rev = Math.round(pick.rev * popScale);
        const exp = Math.round(pick.exp * popScale);
        const emp = Math.max(4, Math.round(pick.emp * clamp(popScale, 0.5, 1.5)));
        const maxInv = 100 + emp * 5;
        this.businesses.set(id, {
          id,
          name: `${profile.name} ${pick.suffix}`,
          category: pick.cat,
          settlementId: profile.settlementId,
          ownerType: idx % 5 === 0 ? 'npc' : 'corporation',
          ownerLabel: idx % 5 === 0 ? `${profile.name} Independent Co-op` : 'Island Regional Group',
          isCatalogBusiness: false,
          isOpen: true,
          basePriceIndex: 1.0,
          dynamicPriceIndex: round2(0.95 + ((deterministicHash(id) % 12) / 100)),
          inventoryUnits: Math.round(maxInv * 0.72),
          maxInventoryUnits: maxInv,
          restockPerDay: Math.round(maxInv * 0.26),
          dailyDemandUnits: Math.round(maxInv * 0.24),
          dailyRevenue: rev,
          dailyExpenses: exp,
          dailyProfit: rev - exp,
          cashReserve: Math.max(12_000, rev * 10),
          employees: emp,
          maxEmployees: emp + 6,
          avgSalaryPerDay: Math.max(85, Math.round((exp * 0.5) / emp)),
          shortageActive: false,
          surplusActive: false,
          simulationTier:
            profile.settlementId === this.activeSettlementId
              ? 'nearby_detailed'
              : popScale >= 0.9
                ? 'regional_aggregated'
                : 'distant_statistical',
          cumulativeSalesCount: 0,
          lastUpdatedDay: 0,
        });
      }
    });

    this.recountSettlementBusinesses();
  }

  private initializeStocks(): void {
    const defs: Array<{
      ticker: string;
      companyName: string;
      sector: FictionalMarketStock['sector'];
      settlementId: PopulationSettlementId;
      businessId: string | null;
      price: number;
      volatility: number;
      dividendYieldAnnual: number;
      marketCapM: number;
    }> = [
      { ticker: 'UVNB', companyName: 'Urbanverse National Bank', sector: 'Finance', settlementId: 'vice_bay_city', businessId: null, price: 84.5, volatility: 0.018, dividendYieldAnnual: 0.036, marketCapM: 4280 },
      { ticker: 'APEX', companyName: 'Apex Auto & Motorsport', sector: 'Vehicle Dealership', settlementId: 'vice_bay_city', businessId: 'biz_apex_auto_dealership', price: 112.4, volatility: 0.028, dividendYieldAnnual: 0.014, marketCapM: 1840 },
      { ticker: 'VCLD', companyName: 'Vanguard Cloud Mobility', sector: 'Office', settlementId: 'metrovale_city', businessId: 'biz_vanguard_cloud_tech', price: 146.2, volatility: 0.034, dividendYieldAnnual: 0.006, marketCapM: 6150 },
      { ticker: 'AETH', companyName: 'Aethelgard Hospitality', sector: 'Hotel', settlementId: 'paradise_beach', businessId: 'biz_aethelgard_boutique_hotel', price: 67.8, volatility: 0.024, dividendYieldAnnual: 0.028, marketCapM: 2110 },
      { ticker: 'HVYC', companyName: 'Horizon Heavy Construction', sector: 'Factory', settlementId: 'ironridge_industrial', businessId: 'biz_hvy_civic_construction', price: 54.3, volatility: 0.026, dividendYieldAnnual: 0.022, marketCapM: 1590 },
      { ticker: 'TFLX', companyName: 'Titan Inter-Zone Freight', sector: 'Service Business', settlementId: 'ironridge_industrial', businessId: 'biz_titan_island_logistics', price: 48.9, volatility: 0.022, dividendYieldAnnual: 0.031, marketCapM: 1320 },
      { ticker: 'SOLP', companyName: 'Solstice Property Dev', sector: 'Real Estate', settlementId: 'zenith_lake', businessId: 'biz_solstice_property_dev', price: 96.4, volatility: 0.021, dividendYieldAnnual: 0.042, marketCapM: 3440 },
      { ticker: 'GVAG', companyName: 'Golden Valley Organics', sector: 'Supermarket', settlementId: 'eastern_frontier', businessId: 'biz_golden_valley_agribusiness', price: 39.2, volatility: 0.016, dividendYieldAnnual: 0.025, marketCapM: 880 },
      { ticker: 'NBCR', companyName: 'Neon Bites Hospitality', sector: 'Restaurant & Cafe', settlementId: 'vice_bay_city', businessId: 'biz_neon_bites_franchise', price: 28.6, volatility: 0.025, dividendYieldAnnual: 0.019, marketCapM: 620 },
      { ticker: 'MRVA', companyName: 'Metrovale Reserve Corp', sector: 'Finance', settlementId: 'metrovale_city', businessId: null, price: 73.1, volatility: 0.015, dividendYieldAnnual: 0.039, marketCapM: 3720 },
    ];

    for (const d of defs) {
      const history: number[] = [];
      let p = d.price * 0.96;
      const seed = deterministicHash(d.ticker);
      for (let i = 0; i < 13; i++) {
        const drift = (((seed + i * 37) % 11) - 5) * 0.006;
        p = round2(Math.max(5, p * (1 + drift)));
        history.push(p);
      }
      history.push(d.price);
      this.stocks.set(d.ticker, {
        ...d,
        previousClose: history[history.length - 2] ?? d.price,
        dayChangePct: round2(((d.price - (history[history.length - 2] ?? d.price)) / Math.max(0.01, history[history.length - 2] ?? d.price)) * 100),
        valuationMultiple: round2(12 + (seed % 14)),
        history,
      });
    }
  }

  private seedInitialNews(): void {
    this.news = [
      {
        id: 'news_init_tourism',
        day: 0,
        settlementId: 'paradise_beach',
        eventType: 'tourism_surge',
        headline: 'Paradise Beach & Vice Bay see steady seasonal visitor inflow',
        impactSummary: 'Hospitality and café demand up modestly across coastal districts.',
        severity: 'low',
        durationDays: 5,
        daysRemaining: 5,
      },
      {
        id: 'news_init_industry',
        day: 0,
        settlementId: 'ironridge_industrial',
        eventType: 'new_business_opening',
        headline: 'Ironridge suppliers expand construction aggregate capacity',
        impactSummary: 'Steady supply chain replenishment supporting regional builders.',
        severity: 'low',
        durationDays: 7,
        daysRemaining: 7,
      },
    ];
  }

  private recountSettlementBusinesses(): void {
    for (const s of this.settlements.values()) {
      s.businessCount = 0;
    }
    for (const b of this.businesses.values()) {
      const s = this.settlements.get(b.settlementId);
      if (s) s.businessCount += 1;
    }
  }

  private rebuildVacancies(): void {
    const out: JobVacancy101[] = [];
    for (const b of this.businesses.values()) {
      if (!b.isOpen) continue;
      const openSlots = Math.max(0, b.maxEmployees - b.employees);
      if (openSlots <= 0) continue;
      if (b.isCatalogBusiness || out.length < 18) {
        out.push({
          id: `vac_${b.id}`,
          businessId: b.id,
          businessName: b.name,
          settlementId: b.settlementId,
          title: `${b.category} Operations Specialist`,
          salaryPerDay: b.avgSalaryPerDay,
          requiredSkillLevel: b.category === 'Office' || b.category === 'Vehicle Dealership' ? 2 : 1,
          openSlots,
          promotionPathTitle: `Senior ${b.category} Lead`,
        });
      }
    }
    this.vacancies = out.slice(0, 24);
  }

  public setActiveSettlement(settlementId: PopulationSettlementId): void {
    if (!this.settlements.has(settlementId)) return;
    this.activeSettlementId = settlementId;
    for (const b of this.businesses.values()) {
      if (b.settlementId === settlementId) {
        b.simulationTier = 'nearby_detailed';
      } else {
        const s = this.settlements.get(b.settlementId);
        b.simulationTier =
          s && s.population >= 45_000 ? 'regional_aggregated' : 'distant_statistical';
      }
    }
  }

  public recordTransaction(entry: UnifiedEconomicEntry): boolean {
    if (this.processedTxIds.has(entry.txId)) {
      this.duplicateTxCount += 1;
      return false;
    }
    this.processedTxIds.add(entry.txId);
    this.processedTxOrder.push(entry.txId);
    if (this.processedTxOrder.length > MAX_PROCESSED_TX_IDS) {
      const oldest = this.processedTxOrder.shift();
      if (oldest) this.processedTxIds.delete(oldest);
    }
    this.recentEntries.unshift(entry);
    if (this.recentEntries.length > MAX_RECENT_ENTRIES) {
      this.recentEntries.length = MAX_RECENT_ENTRIES;
    }
    return true;
  }

  public recordNpcPurchase(
    businessId: string,
    units: number,
    day: number,
    txId: string
  ): { accepted: boolean; spent: number; unitPrice: number; shortageTriggered: boolean } {
    const biz = this.businesses.get(businessId);
    if (!biz || !biz.isOpen || units <= 0) {
      return { accepted: false, spent: 0, unitPrice: 0, shortageTriggered: false };
    }
    if (this.processedTxIds.has(txId)) {
      this.duplicateTxCount += 1;
      return { accepted: false, spent: 0, unitPrice: 0, shortageTriggered: false };
    }

    const baseUnitPrice = Math.max(12, biz.dailyRevenue / Math.max(1, biz.dailyDemandUnits));
    const unitPrice = round2(baseUnitPrice * biz.dynamicPriceIndex);
    const fulfilledUnits = Math.min(units, biz.inventoryUnits);
    if (fulfilledUnits <= 0) {
      biz.shortageActive = true;
      return { accepted: false, spent: 0, unitPrice, shortageTriggered: true };
    }

    const spent = round2(fulfilledUnits * unitPrice);
    biz.inventoryUnits -= fulfilledUnits;
    biz.cashReserve = round2(biz.cashReserve + spent);
    biz.dailyRevenue = round2(biz.dailyRevenue + spent);
    biz.cumulativeSalesCount += fulfilledUnits;
    biz.lastUpdatedDay = day;

    const fillRatio = biz.inventoryUnits / Math.max(1, biz.maxInventoryUnits);
    biz.shortageActive = fillRatio < 0.18;
    biz.surplusActive = fillRatio > 0.88;
    if (biz.shortageActive) {
      biz.dynamicPriceIndex = round2(clamp(biz.dynamicPriceIndex + 0.03, PRICE_MIN, PRICE_MAX));
    }

    this.recordTransaction({
      txId,
      day,
      settlementId: biz.settlementId,
      category: 'npc_purchase',
      amount: spent,
      description: `NPC purchase of ${fulfilledUnits} unit(s) at ${biz.name}`,
      counterpartyId: biz.id,
    });

    return { accepted: true, spent, unitPrice, shortageTriggered: biz.shortageActive };
  }

  public syncPlayerBusinessOwnership(ownedBusinessIds: string[]): void {
    const ownedSet = new Set(ownedBusinessIds);
    for (const biz of this.businesses.values()) {
      if (!biz.isCatalogBusiness) continue;
      if (ownedSet.has(biz.id)) {
        biz.ownerType = 'player';
        biz.ownerLabel = 'Phoenix Carter';
      } else if (biz.ownerType === 'player') {
        biz.ownerType = 'corporation';
        biz.ownerLabel = 'Urbanverse Holdings';
      }
    }
  }

  public injectSupplyDelivery(businessId: string, units: number, day: number): number {
    const biz = this.businesses.get(businessId);
    if (!biz || units <= 0) return 0;
    const room = Math.max(0, biz.maxInventoryUnits - biz.inventoryUnits);
    const added = Math.min(room, Math.floor(units));
    biz.inventoryUnits += added;
    biz.shortageActive = biz.inventoryUnits / Math.max(1, biz.maxInventoryUnits) < 0.18;
    biz.surplusActive = biz.inventoryUnits / Math.max(1, biz.maxInventoryUnits) > 0.88;
    biz.lastUpdatedDay = day;
    return added;
  }

  public stepEconomicDay(
    dayNumber: number,
    options?: { season?: 'spring' | 'summer' | 'autumn' | 'winter'; weather?: string }
  ): { settled: boolean; eventsTriggered: number; avgPriceIndex: number } {
    if (dayNumber <= this.lastSettledDay) {
      return { settled: false, eventsTriggered: 0, avgPriceIndex: this.getAveragePriceIndex() };
    }
    this.lastSettledDay = dayNumber;
    const season = options?.season ?? 'summer';
    const weather = options?.weather ?? 'clear';

    // Decay active news
    this.news = this.news
      .map((n) => ({ ...n, daysRemaining: n.daysRemaining - 1 }))
      .filter((n) => n.daysRemaining > 0);

    let eventsTriggered = 0;
    const weatherDemandMod = weather === 'storm' ? 0.88 : weather === 'rain' ? 0.94 : 1.02;
    const seasonTourismMod = season === 'summer' ? 1.12 : season === 'winter' ? 0.92 : 1.0;

    // 1. Update settlement macro indicators gently
    let totalCirculation = 0;
    for (const s of this.settlements.values()) {
      const h = (deterministicHash(s.settlementId) + dayNumber * 17) % 100;
      const drift = (h - 50) * 0.0004;
      s.consumerDemandIndex = round2(
        clamp(s.consumerDemandIndex * 0.85 + 0.15 * (0.98 + (s.tourismMultiplier - 1) * 0.35 * seasonTourismMod * weatherDemandMod) + drift, 0.72, 1.42)
      );
      s.inflationRateAnnual = round2(clamp(s.inflationRateAnnual + drift * 0.1, 0.012, 0.068));
      s.gdpGrowthAnnual = round2(clamp(s.gdpGrowthAnnual + (s.consumerDemandIndex - 1.0) * 0.004, -0.025, 0.075));
      s.priceLevelIndex = round2(clamp(s.priceLevelIndex * (1 + s.inflationRateAnnual / 365), 0.82, 1.38));
      s.totalDailyCirculation = Math.round(s.population * s.avgHouseholdIncomeDaily * 0.38 * s.consumerDemandIndex);
      s.activeEventCount = this.news.filter((n) => n.settlementId === s.settlementId).length;
      totalCirculation += s.totalDailyCirculation;
    }

    // 2. Step all businesses (detailed for nearby, lighter math for regional/distant)
    for (const b of this.businesses.values()) {
      if (!b.isOpen) continue;
      const s = this.settlements.get(b.settlementId);
      const demandMod = s ? s.consumerDemandIndex : 1.0;
      const tierJitter =
        b.simulationTier === 'nearby_detailed'
          ? (((deterministicHash(b.id) + dayNumber * 29) % 19) - 9) * 0.01
          : 0;

      const demandUnits = Math.max(2, Math.round(b.dailyDemandUnits * demandMod * (1 + tierJitter)));
      const restockUnits = Math.round(b.restockPerDay * (weather === 'storm' ? 0.82 : 1.0));
      const availableUnits = Math.min(b.maxInventoryUnits, b.inventoryUnits + restockUnits);
      const soldUnits = Math.min(availableUnits, demandUnits);
      b.inventoryUnits = availableUnits - soldUnits;

      const fillRatio = b.inventoryUnits / Math.max(1, b.maxInventoryUnits);
      b.shortageActive = fillRatio < 0.18;
      b.surplusActive = fillRatio > 0.88;

      // Gradual bounded price elasticity
      const priceDelta = b.shortageActive ? 0.025 : b.surplusActive ? -0.02 : (demandMod - 1) * 0.012;
      b.dynamicPriceIndex = round2(clamp(b.dynamicPriceIndex + priceDelta, PRICE_MIN, PRICE_MAX));

      const baseUnitRevenue = b.dailyDemandUnits > 0 ? (b.isCatalogBusiness ? this.getCatalogBaseRevenue(b.id) : b.dailyRevenue) / b.dailyDemandUnits : 40;
      const effectiveRev = Math.round(soldUnits * baseUnitRevenue * b.dynamicPriceIndex * 0.92 + b.dailyRevenue * 0.08);
      const payrollCost = Math.round(b.employees * b.avgSalaryPerDay);
      const restockCost = Math.round(restockUnits * (baseUnitRevenue * 0.42));
      const effectiveExp = Math.max(payrollCost, Math.round(payrollCost + restockCost * 0.65));
      b.dailyRevenue = effectiveRev;
      b.dailyExpenses = effectiveExp;
      b.dailyProfit = effectiveRev - effectiveExp;
      b.cashReserve = Math.max(0, round2(b.cashReserve + b.dailyProfit));
      b.cumulativeSalesCount += soldUnits;
      b.lastUpdatedDay = dayNumber;

      // Trigger controlled event if shortage occurs persistently
      if (b.shortageActive && eventsTriggered < 2 && this.news.length < MAX_NEWS_ITEMS) {
        const newsId = `news_shortage_${b.id}_d${dayNumber}`;
        if (!this.news.some((n) => n.id === newsId)) {
          this.news.unshift({
            id: newsId,
            day: dayNumber,
            settlementId: b.settlementId,
            eventType: 'supply_shortage',
            headline: `Low stock reported at ${b.name}`,
            impactSummary: 'Retail prices nudged upward until freight deliveries replenish stock.',
            severity: 'medium',
            durationDays: 3,
            daysRemaining: 3,
          });
          eventsTriggered += 1;
        }
      }
    }

    // 3. Deterministic periodic macro event (every 5 days)
    if (dayNumber % 5 === 0 && eventsTriggered < 2 && this.news.length < MAX_NEWS_ITEMS) {
      const eventTypes: EconomicEventType[] = [
        'tourism_surge',
        'new_business_opening',
        'logistics_disruption',
        'interest_rate_shift',
      ];
      const evt = eventTypes[dayNumber % eventTypes.length];
      if (evt === 'interest_rate_shift') {
        const shift = dayNumber % 10 === 0 ? 0.0025 : -0.0025;
        this.centralPolicyRate = round2(clamp(this.centralPolicyRate + shift, 0.02, 0.085));
      }
      this.news.unshift({
        id: `news_macro_${evt}_d${dayNumber}`,
        day: dayNumber,
        settlementId: 'global',
        eventType: evt,
        headline:
          evt === 'tourism_surge'
            ? 'Regional ferry and airport arrivals hit seasonal high'
            : evt === 'new_business_opening'
              ? 'Independent merchants expand storefronts across Sunridge & Metrovale'
              : evt === 'logistics_disruption'
                ? 'Port Royale harbour winds temporarily slow cargo turnaround'
                : `Central reserve adjusts benchmark rate to ${(this.centralPolicyRate * 100).toFixed(2)}%`,
        impactSummary: 'Fictional in-game market indicators adjusted gradually.',
        severity: evt === 'logistics_disruption' ? 'medium' : 'low',
        durationDays: 4,
        daysRemaining: 4,
      });
      eventsTriggered += 1;
    }

    // 4. Update fictional stock market prices based on underlying business & macro drift
    for (const stock of this.stocks.values()) {
      stock.previousClose = stock.price;
      const linkedBiz = stock.businessId ? this.businesses.get(stock.businessId) : undefined;
      const settlement = this.settlements.get(stock.settlementId);
      const bizTrend = linkedBiz
        ? clamp(linkedBiz.dailyProfit / Math.max(1000, linkedBiz.dailyRevenue) * 0.015, -0.025, 0.025)
        : 0.003;
      const macroDrift = settlement ? settlement.gdpGrowthAnnual / 365 : 0.0001;
      const noise = (((deterministicHash(stock.ticker) + dayNumber * 43) % 21) - 10) * 0.0022 * (stock.volatility / 0.02);
      const pctMove = clamp(bizTrend + macroDrift + noise, -0.065, 0.065);
      stock.price = round2(Math.max(4.5, stock.price * (1 + pctMove)));
      stock.dayChangePct = round2(((stock.price - stock.previousClose) / Math.max(0.01, stock.previousClose)) * 100);
      stock.history = [...stock.history.slice(-13), stock.price];
    }

    this.totalMoneySupply = Math.round(totalCirculation * 12.5);
    this.globalInflationAnnual = round2(
      Array.from(this.settlements.values()).reduce((a, b) => a + b.inflationRateAnnual, 0) /
        Math.max(1, this.settlements.size)
    );
    this.globalGrowthAnnual = round2(
      Array.from(this.settlements.values()).reduce((a, b) => a + b.gdpGrowthAnnual, 0) /
        Math.max(1, this.settlements.size)
    );

    this.rebuildVacancies();
    return {
      settled: true,
      eventsTriggered,
      avgPriceIndex: this.getAveragePriceIndex(),
    };
  }

  private getCatalogBaseRevenue(businessId: string): number {
    const found = LEGITIMATE_BUSINESS_CATALOG.find((b) => b.id === businessId);
    return found ? found.dailyGrossRevenue : 2500;
  }

  public getAveragePriceIndex(): number {
    const vals = Array.from(this.businesses.values());
    if (vals.length === 0) return 1;
    return round2(vals.reduce((a, b) => a + b.dynamicPriceIndex, 0) / vals.length);
  }

  public buyShares(
    ticker: string,
    shares: number,
    availableFunds: number,
    day: number,
    txId?: string
  ): { ok: boolean; cost: number; message: string } {
    const stock = this.stocks.get(ticker.toUpperCase());
    const qty = Math.floor(shares);
    if (!stock || qty <= 0) {
      return { ok: false, cost: 0, message: 'Invalid ticker or share quantity.' };
    }
    const cost = round2(stock.price * qty);
    if (cost > availableFunds) {
      return { ok: false, cost: 0, message: `Insufficient funds ($${cost.toLocaleString()} required).` };
    }
    const resolvedTxId = txId ?? `stk_buy_${stock.ticker}_${qty}_d${day}_${this.processedTxOrder.length}`;
    if (!this.recordTransaction({
      txId: resolvedTxId,
      day,
      settlementId: stock.settlementId,
      category: 'stock_buy',
      amount: -cost,
      description: `Bought ${qty} share(s) of ${stock.ticker} @ $${stock.price.toFixed(2)}`,
      counterpartyId: stock.ticker,
    })) {
      return { ok: false, cost: 0, message: 'Duplicate transaction rejected.' };
    }

    const existing = this.portfolio.get(stock.ticker);
    if (existing) {
      const totalShares = existing.shares + qty;
      const totalCost = existing.shares * existing.avgCostBasis + cost;
      existing.shares = totalShares;
      existing.avgCostBasis = round2(totalCost / totalShares);
    } else {
      this.portfolio.set(stock.ticker, {
        ticker: stock.ticker,
        shares: qty,
        avgCostBasis: stock.price,
      });
    }
    return {
      ok: true,
      cost,
      message: `Bought ${qty} ${stock.ticker} share(s) for $${cost.toLocaleString()} (in-game fictional market).`,
    };
  }

  public sellShares(
    ticker: string,
    shares: number,
    day: number,
    txId?: string
  ): { ok: boolean; proceeds: number; gainLoss: number; message: string } {
    const stock = this.stocks.get(ticker.toUpperCase());
    const holding = this.portfolio.get(ticker.toUpperCase());
    const qty = Math.floor(shares);
    if (!stock || !holding || qty <= 0 || qty > holding.shares) {
      return { ok: false, proceeds: 0, gainLoss: 0, message: 'Insufficient shares held.' };
    }
    const proceeds = round2(stock.price * qty);
    const gainLoss = round2((stock.price - holding.avgCostBasis) * qty);
    const resolvedTxId = txId ?? `stk_sell_${stock.ticker}_${qty}_d${day}_${this.processedTxOrder.length}`;
    if (!this.recordTransaction({
      txId: resolvedTxId,
      day,
      settlementId: stock.settlementId,
      category: 'stock_sell',
      amount: proceeds,
      description: `Sold ${qty} share(s) of ${stock.ticker} @ $${stock.price.toFixed(2)}`,
      counterpartyId: stock.ticker,
    })) {
      return { ok: false, proceeds: 0, gainLoss: 0, message: 'Duplicate transaction rejected.' };
    }

    holding.shares -= qty;
    if (holding.shares <= 0) {
      this.portfolio.delete(stock.ticker);
    }
    return {
      ok: true,
      proceeds,
      gainLoss,
      message: `Sold ${qty} ${stock.ticker} share(s) for $${proceeds.toLocaleString()} (P/L ${gainLoss >= 0 ? '+' : ''}$${gainLoss.toFixed(2)}).`,
    };
  }

  public getMarketIndices(): FictionalMarketIndex[] {
    const stocks = Array.from(this.stocks.values());
    const avgMove =
      stocks.length > 0 ? stocks.reduce((a, s) => a + s.dayChangePct, 0) / stocks.length : 0;
    const finStocks = stocks.filter((s) => s.sector === 'Finance' || s.sector === 'Real Estate');
    const finMove =
      finStocks.length > 0 ? finStocks.reduce((a, s) => a + s.dayChangePct, 0) / finStocks.length : 0;
    const uviBase = 12450 * (1 + avgMove / 100);
    const ufiBase = 4820 * (1 + finMove / 100);
    return [
      { id: 'idx_uvx100', name: 'Urbanverse Composite Index', symbol: 'UVX', value: round2(uviBase), previousClose: 12450, changePct: round2(avgMove) },
      { id: 'idx_uvfin', name: 'Bay Financial & Property Index', symbol: 'UVF', value: round2(ufiBase), previousClose: 4820, changePct: round2(finMove) },
    ];
  }

  public getBusinesses(): EconomicBusinessNode[] {
    return Array.from(this.businesses.values());
  }

  public getSettlements(): SettlementEconomyState[] {
    return Array.from(this.settlements.values());
  }

  public getStocks(): FictionalMarketStock[] {
    return Array.from(this.stocks.values());
  }

  public getPortfolio(): Array<PortfolioHolding & { marketValue: number; unrealizedPnl: number }> {
    return Array.from(this.portfolio.values()).map((h) => {
      const s = this.stocks.get(h.ticker);
      const price = s ? s.price : h.avgCostBasis;
      const marketValue = round2(price * h.shares);
      return {
        ...h,
        marketValue,
        unrealizedPnl: round2((price - h.avgCostBasis) * h.shares),
      };
    });
  }

  public getVacancies(): JobVacancy101[] {
    return [...this.vacancies];
  }

  public getNews(): EconomicNewsItem[] {
    return [...this.news];
  }

  public getRecentEntries(): UnifiedEconomicEntry[] {
    return [...this.recentEntries];
  }

  public getMacroSummary() {
    return {
      lastSettledDay: this.lastSettledDay,
      totalMoneySupply: this.totalMoneySupply,
      globalInflationAnnual: this.globalInflationAnnual,
      globalGrowthAnnual: this.globalGrowthAnnual,
      centralPolicyRate: this.centralPolicyRate,
      avgPriceIndex: this.getAveragePriceIndex(),
      activeSettlementId: this.activeSettlementId,
      portfolioMarketValue: round2(
        this.getPortfolio().reduce((acc, h) => acc + h.marketValue, 0)
      ),
    };
  }

  public verifyAccountingIntegrity(): EconomyAccountingAudit {
    const businesses = Array.from(this.businesses.values());
    const catSet = new Set(businesses.map((b) => b.category));
    const settlementSet = new Set(businesses.map((b) => b.settlementId));
    const tierCounts: Record<EconomicSimulationTier, number> = {
      nearby_detailed: 0,
      regional_aggregated: 0,
      distant_statistical: 0,
    };
    let negativeReserveBusinesses = 0;
    let outOfBoundPrices = 0;
    let totalTrackedBusinessCash = 0;
    let totalDailyRevenue = 0;
    let totalDailyExpenses = 0;

    for (const b of businesses) {
      tierCounts[b.simulationTier] += 1;
      if (b.cashReserve < 0) negativeReserveBusinesses += 1;
      if (b.dynamicPriceIndex < PRICE_MIN - 0.001 || b.dynamicPriceIndex > PRICE_MAX + 0.001) {
        outOfBoundPrices += 1;
      }
      totalTrackedBusinessCash += b.cashReserve;
      totalDailyRevenue += b.dailyRevenue;
      totalDailyExpenses += b.dailyExpenses;
    }

    const isValid =
      negativeReserveBusinesses === 0 &&
      outOfBoundPrices === 0 &&
      catSet.size === ALL_11_BUSINESS_CATEGORIES.length &&
      settlementSet.size === SETTLEMENT_POPULATION_PROFILES.length;

    return {
      isValid,
      duplicateTxCount: this.duplicateTxCount,
      negativeReserveBusinesses,
      outOfBoundPrices,
      totalTrackedBusinessCash: round2(totalTrackedBusinessCash),
      totalDailyRevenue: round2(totalDailyRevenue),
      totalDailyExpenses: round2(totalDailyExpenses),
      totalBusinesses: businesses.length,
      categoryCoverageCount: catSet.size,
      settlementCoverageCount: settlementSet.size,
      tierCounts,
    };
  }

  public exportSnapshot(): GlobalEconomySnapshotP101 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      totalMoneySupply: this.totalMoneySupply,
      globalInflationAnnual: this.globalInflationAnnual,
      globalGrowthAnnual: this.globalGrowthAnnual,
      centralPolicyRate: this.centralPolicyRate,
      portfolio: Array.from(this.portfolio.values()).map((h) => ({ ...h })),
      businesses: Array.from(this.businesses.values()).map((b) => ({
        id: b.id,
        ownerType: b.ownerType,
        isOpen: b.isOpen,
        dynamicPriceIndex: b.dynamicPriceIndex,
        inventoryUnits: b.inventoryUnits,
        cashReserve: b.cashReserve,
        employees: b.employees,
        dailyRevenue: b.dailyRevenue,
        dailyExpenses: b.dailyExpenses,
        shortageActive: b.shortageActive,
        surplusActive: b.surplusActive,
        cumulativeSalesCount: b.cumulativeSalesCount,
        lastUpdatedDay: b.lastUpdatedDay,
      })),
      stocks: Array.from(this.stocks.values()).map((s) => ({
        ticker: s.ticker,
        price: s.price,
        previousClose: s.previousClose,
        history: [...s.history],
      })),
      news: this.news.slice(0, MAX_NEWS_ITEMS).map((n) => ({ ...n })),
      processedTxIds: this.processedTxOrder.slice(-MAX_PROCESSED_TX_IDS),
      recentEntries: this.recentEntries.slice(0, MAX_RECENT_ENTRIES).map((e) => ({ ...e })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<GlobalEconomySnapshotP101>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number' && Number.isFinite(snap.lastSettledDay)) {
      this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    }
    if (typeof snap.totalMoneySupply === 'number' && Number.isFinite(snap.totalMoneySupply) && snap.totalMoneySupply > 0) {
      this.totalMoneySupply = snap.totalMoneySupply;
    }
    if (typeof snap.globalInflationAnnual === 'number' && Number.isFinite(snap.globalInflationAnnual)) {
      this.globalInflationAnnual = clamp(snap.globalInflationAnnual, 0.005, 0.12);
    }
    if (typeof snap.globalGrowthAnnual === 'number' && Number.isFinite(snap.globalGrowthAnnual)) {
      this.globalGrowthAnnual = clamp(snap.globalGrowthAnnual, -0.05, 0.12);
    }
    if (typeof snap.centralPolicyRate === 'number' && Number.isFinite(snap.centralPolicyRate)) {
      this.centralPolicyRate = clamp(snap.centralPolicyRate, 0.01, 0.12);
    }
    if (Array.isArray(snap.portfolio)) {
      this.portfolio.clear();
      for (const h of snap.portfolio) {
        if (
          h &&
          typeof h.ticker === 'string' &&
          this.stocks.has(h.ticker) &&
          typeof h.shares === 'number' &&
          Number.isFinite(h.shares) &&
          h.shares > 0 &&
          typeof h.avgCostBasis === 'number' &&
          Number.isFinite(h.avgCostBasis) &&
          h.avgCostBasis > 0
        ) {
          this.portfolio.set(h.ticker, {
            ticker: h.ticker,
            shares: Math.floor(h.shares),
            avgCostBasis: round2(h.avgCostBasis),
          });
        }
      }
    }
    if (Array.isArray(snap.businesses)) {
      for (const b of snap.businesses) {
        const target = b && typeof b.id === 'string' ? this.businesses.get(b.id) : undefined;
        if (!target) continue;
        if (typeof b.isOpen === 'boolean') target.isOpen = b.isOpen;
        if (typeof b.dynamicPriceIndex === 'number' && Number.isFinite(b.dynamicPriceIndex)) {
          target.dynamicPriceIndex = round2(clamp(b.dynamicPriceIndex, PRICE_MIN, PRICE_MAX));
        }
        if (typeof b.inventoryUnits === 'number' && Number.isFinite(b.inventoryUnits)) {
          target.inventoryUnits = Math.max(0, Math.min(target.maxInventoryUnits, Math.floor(b.inventoryUnits)));
        }
        if (typeof b.cashReserve === 'number' && Number.isFinite(b.cashReserve)) {
          target.cashReserve = Math.max(0, round2(b.cashReserve));
        }
        if (typeof b.employees === 'number' && Number.isFinite(b.employees)) {
          target.employees = Math.max(0, Math.min(target.maxEmployees, Math.floor(b.employees)));
        }
        if (typeof b.shortageActive === 'boolean') target.shortageActive = b.shortageActive;
        if (typeof b.surplusActive === 'boolean') target.surplusActive = b.surplusActive;
        if (typeof b.cumulativeSalesCount === 'number' && Number.isFinite(b.cumulativeSalesCount)) {
          target.cumulativeSalesCount = Math.max(0, Math.floor(b.cumulativeSalesCount));
        }
        if (typeof b.lastUpdatedDay === 'number' && Number.isFinite(b.lastUpdatedDay)) {
          target.lastUpdatedDay = Math.max(0, Math.floor(b.lastUpdatedDay));
        }
      }
    }
    if (Array.isArray(snap.stocks)) {
      for (const st of snap.stocks) {
        const target = st && typeof st.ticker === 'string' ? this.stocks.get(st.ticker) : undefined;
        if (!target) continue;
        if (typeof st.price === 'number' && Number.isFinite(st.price) && st.price > 0) {
          target.price = round2(st.price);
        }
        if (typeof st.previousClose === 'number' && Number.isFinite(st.previousClose) && st.previousClose > 0) {
          target.previousClose = round2(st.previousClose);
        }
        if (Array.isArray(st.history)) {
          const validHist = st.history.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
          if (validHist.length > 0) target.history = validHist.slice(-14);
        }
        target.dayChangePct = round2(((target.price - target.previousClose) / Math.max(0.01, target.previousClose)) * 100);
      }
    }
    if (Array.isArray(snap.news)) {
      this.news = snap.news
        .filter((n): n is EconomicNewsItem => !!n && typeof n.id === 'string' && typeof n.headline === 'string')
        .slice(0, MAX_NEWS_ITEMS);
    }
    if (Array.isArray(snap.processedTxIds)) {
      this.processedTxIds.clear();
      this.processedTxOrder = [];
      for (const id of snap.processedTxIds.slice(-MAX_PROCESSED_TX_IDS)) {
        if (typeof id === 'string' && id.length > 0 && !this.processedTxIds.has(id)) {
          this.processedTxIds.add(id);
          this.processedTxOrder.push(id);
        }
      }
    }
    if (Array.isArray(snap.recentEntries)) {
      this.recentEntries = snap.recentEntries
        .filter((e): e is UnifiedEconomicEntry => !!e && typeof e.txId === 'string' && typeof e.amount === 'number' && Number.isFinite(e.amount))
        .slice(0, MAX_RECENT_ENTRIES);
    }
    this.rebuildVacancies();
    return true;
  }
}
