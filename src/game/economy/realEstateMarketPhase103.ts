import { PHASE6_PROPERTY_DATABASE, PropertyCategory } from './PropertySystem';
import { PopulationSettlementId, SETTLEMENT_POPULATION_PROFILES } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 103 — REAL ESTATE, PROPERTY MARKET & DYNAMIC HOUSING SYSTEM
// Extends PHASE6_PROPERTY_DATABASE without replacing any existing IDs.
// Supports 12 unified property categories, dynamic market valuation, buying /
// selling / inspection (honest enterable flags), rentals with duplicate-rent
// guards, NPC housing simulation, agencies/developers, renovations, and
// spatial indexing.
// ============================================================================

export type ExtendedPropertyCategory103 =
  | PropertyCategory
  | 'Farm'
  | 'Commercial Complex'
  | 'Factory';

export const UNIFIED_PROPERTY_CATEGORIES_103: ExtendedPropertyCategory103[] = [
  'Apartment',
  'Residential House',
  'Luxury Villa',
  'Penthouse',
  'Commercial Shop',
  'Office',
  'Restaurant',
  'Warehouse',
  'Garage',
  'Industrial Property',
  'Hotel',
  'Farm',
  'Commercial Complex',
  'Factory',
];

export type PropertyOwnerKind103 =
  | 'player'
  | 'npc'
  | 'business'
  | 'government'
  | 'unoccupied'
  | 'for_sale';

export type RenovationTier103 = 'basic' | 'modern' | 'luxury' | 'eco_smart' | 'structural';

export interface PropertyListing103 {
  id: string;
  name: string;
  category: ExtendedPropertyCategory103;
  settlementId: PopulationSettlementId;
  locationLabel: string;
  coordinates: { x: number; z: number };
  enterableInterior: boolean;
  interiorAccessNote: string;
  isFromPhase6: boolean;
  ownerKind: PropertyOwnerKind103;
  ownerLabel: string;
  agencyName: string;
  baseValue: number;
  currentMarketValue: number;
  dailyRentValue: number;
  dailyMaintenanceCost: number;
  condition01: number; // 0..1
  renovationLevel: number; // 0..4
  garageSlots: number;
  occupantsCount: number;
  valuationHistory: number[];
  lastValuationDay: number;
}

export interface RentalAgreement103 {
  id: string;
  propertyId: string;
  tenantName: string;
  tenantType: 'npc_individual' | 'npc_family' | 'business';
  dailyRent: number;
  leaseStartDay: number;
  leaseEndDay: number;
  lastCollectedDay: number;
  satisfaction01: number;
  isActive: boolean;
}

export interface RealEstateAgency103 {
  id: string;
  name: string;
  kind: 'brokerage' | 'developer' | 'property_management';
  settlementId: PopulationSettlementId;
  commissionRate: number;
  activeListings: number;
}

export interface NpcHousingSummary103 {
  settlementId: PopulationSettlementId;
  totalHouseholdsEstimated: number;
  homeownershipPct: number;
  rentalOccupancyPct: number;
  vacancyRatePct: number;
  avgMonthlyRentEquivalent: number;
  recentRelocations: number;
}

export interface RealEstateSnapshotP103 {
  version: 1;
  lastSettledDay: number;
  listings: Array<{
    id: string;
    ownerKind: PropertyOwnerKind103;
    ownerLabel: string;
    currentMarketValue: number;
    condition01: number;
    renovationLevel: number;
    valuationHistory: number[];
    lastValuationDay: number;
  }>;
  agreements: RentalAgreement103[];
  collectedRentKeys: string[];
}

const RENOVATION_COSTS: Record<RenovationTier103, { costFactor: number; valueLift: number; conditionLift: number; label: string }> = {
  basic: { costFactor: 0.04, valueLift: 0.05, conditionLift: 0.14, label: 'Basic Refresh' },
  modern: { costFactor: 0.09, valueLift: 0.11, conditionLift: 0.24, label: 'Modern Upgrade' },
  luxury: { costFactor: 0.16, valueLift: 0.20, conditionLift: 0.32, label: 'Luxury Fit-Out' },
  eco_smart: { costFactor: 0.11, valueLift: 0.13, conditionLift: 0.20, label: 'Eco Smart Retrofit' },
  structural: { costFactor: 0.14, valueLift: 0.16, conditionLift: 0.38, label: 'Structural Restoration' },
};

const VALID_SETTLEMENTS = new Set<string>(SETTLEMENT_POPULATION_PROFILES.map((s) => s.settlementId));

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round0(v: number): number {
  return Math.round(v);
}

function resolveSettlementId(raw: string): PopulationSettlementId {
  if (VALID_SETTLEMENTS.has(raw)) return raw as PopulationSettlementId;
  return 'vice_bay_city';
}

export class RealEstateMarketPhase103 {
  private listings: Map<string, PropertyListing103> = new Map();
  private agreements: RentalAgreement103[] = [];
  private collectedRentKeys: Set<string> = new Set();
  private agencies: RealEstateAgency103[] = [];
  private housingBySettlement: Map<PopulationSettlementId, NpcHousingSummary103> = new Map();
  private lastSettledDay = 0;

  constructor() {
    this.agencies = [
      { id: 'ag_solstice', name: 'Solstice Property Brokerage', kind: 'brokerage', settlementId: 'vice_bay_city', commissionRate: 0.03, activeListings: 0 },
      { id: 'ag_keystone', name: 'Keystone Urban Developers', kind: 'developer', settlementId: 'metrovale_city', commissionRate: 0.025, activeListings: 0 },
      { id: 'ag_sunridge_mgmt', name: 'Sunridge Residential Management', kind: 'property_management', settlementId: 'sunridge_hills', commissionRate: 0.04, activeListings: 0 },
      { id: 'ag_ironridge_ind', name: 'Ironridge Industrial Realty', kind: 'brokerage', settlementId: 'ironridge_industrial', commissionRate: 0.028, activeListings: 0 },
    ];
    this.initializeListings();
    this.initializeHousingStats();
    this.seedInitialAgreements();
    this.recountAgencyListings();
  }

  private initializeListings(): void {
    // 1. Import all Phase 6 properties intact by ID
    for (const p of PHASE6_PROPERTY_DATABASE) {
      const settlementId = resolveSettlementId(p.settlementId);
      const agency =
        settlementId === 'ironridge_industrial'
          ? 'Ironridge Industrial Realty'
          : settlementId === 'metrovale_city'
            ? 'Keystone Urban Developers'
            : settlementId === 'sunridge_hills'
              ? 'Sunridge Residential Management'
              : 'Solstice Property Brokerage';

      this.listings.set(p.id, {
        id: p.id,
        name: p.name,
        category: p.category,
        settlementId,
        locationLabel: p.locationLabel,
        coordinates: { x: p.coordinates.x, z: p.coordinates.z },
        enterableInterior: p.interiorAccess.enterable,
        interiorAccessNote: p.interiorAccess.accessNotes,
        isFromPhase6: true,
        ownerKind: p.id === 'prop_sunridge_rented_room' ? 'player' : 'for_sale',
        ownerLabel: p.id === 'prop_sunridge_rented_room' ? 'Phoenix Carter' : agency,
        agencyName: agency,
        baseValue: p.purchasePrice,
        currentMarketValue: p.purchasePrice,
        dailyRentValue: p.dailyBaseRent,
        dailyMaintenanceCost: p.dailyMaintenanceCost,
        condition01: 0.86,
        renovationLevel: 0,
        garageSlots: p.garageSlots,
        occupantsCount: p.id === 'prop_sunridge_rented_room' ? 1 : 0,
        valuationHistory: [p.purchasePrice],
        lastValuationDay: 0,
      });
    }

    // 2. Add supplemental Phase 103 listings covering Farm, Commercial Complex, Factory & government/NPC/business states
    const extras: Array<{
      id: string;
      name: string;
      category: ExtendedPropertyCategory103;
      settlementId: PopulationSettlementId;
      locationLabel: string;
      x: number;
      z: number;
      ownerKind: PropertyOwnerKind103;
      ownerLabel: string;
      baseValue: number;
      dailyRent: number;
      maint: number;
      garage: number;
      occupants: number;
    }> = [
      {
        id: 'prop_p103_greenfield_farm',
        name: 'Greenfield Sunlit Crop & Dairy Farm',
        category: 'Farm',
        settlementId: 'greenfield_farms',
        locationLabel: 'Greenfield Valley Road',
        x: 6800,
        z: 4200,
        ownerKind: 'for_sale',
        ownerLabel: 'Solstice Property Brokerage',
        baseValue: 74000,
        dailyRent: 1120,
        maint: 260,
        garage: 4,
        occupants: 0,
      },
      {
        id: 'prop_p103_metro_complex',
        name: 'Metrovale Meridian Commercial Complex',
        category: 'Commercial Complex',
        settlementId: 'metrovale_city',
        locationLabel: 'Meridian Avenue, Metrovale Core',
        x: -2340,
        z: -5350,
        ownerKind: 'business',
        ownerLabel: 'Keystone Urban Developers',
        baseValue: 320000,
        dailyRent: 4600,
        maint: 1150,
        garage: 14,
        occupants: 120,
      },
      {
        id: 'prop_p103_ironridge_factory',
        name: 'Ironridge Precision Steel & Assembly Plant',
        category: 'Factory',
        settlementId: 'ironridge_industrial',
        locationLabel: 'Foundry Row, Ironridge Industrial',
        x: 3420,
        z: -2140,
        ownerKind: 'for_sale',
        ownerLabel: 'Ironridge Industrial Realty',
        baseValue: 185000,
        dailyRent: 2850,
        maint: 790,
        garage: 8,
        occupants: 44,
      },
      {
        id: 'prop_p103_riverview_cottage',
        name: 'Riverview Bend Family Residence',
        category: 'Residential House',
        settlementId: 'riverview_town',
        locationLabel: 'Willow Lane, Riverview Town',
        x: 1140,
        z: 2860,
        ownerKind: 'npc',
        ownerLabel: 'The Alvarez Family',
        baseValue: 42000,
        dailyRent: 680,
        maint: 125,
        garage: 2,
        occupants: 4,
      },
      {
        id: 'prop_p103_civic_hall_annex',
        name: 'Vice Bay Municipal Services Annex',
        category: 'Office',
        settlementId: 'vice_bay_city',
        locationLabel: 'Civic Plaza, Vice Bay',
        x: 145,
        z: -62,
        ownerKind: 'government',
        ownerLabel: 'Urbanverse Civic Authority',
        baseValue: 260000,
        dailyRent: 0,
        maint: 620,
        garage: 6,
        occupants: 58,
      },
      {
        id: 'prop_p103_silver_sands_villa',
        name: 'Silver Sands Bluffside Retreat',
        category: 'Luxury Villa',
        settlementId: 'silver_sands_beach',
        locationLabel: 'Dune Terrace, Silver Sands',
        x: 4100,
        z: 6250,
        ownerKind: 'unoccupied',
        ownerLabel: 'Available Listing Pending',
        baseValue: 158000,
        dailyRent: 2450,
        maint: 420,
        garage: 5,
        occupants: 0,
      },
    ];

    for (const e of extras) {
      this.listings.set(e.id, {
        id: e.id,
        name: e.name,
        category: e.category,
        settlementId: e.settlementId,
        locationLabel: e.locationLabel,
        coordinates: { x: e.x, z: e.z },
        enterableInterior: false,
        interiorAccessNote: 'Exterior landmark listing; interior not yet modeled (inspection shows verified structural data).',
        isFromPhase6: false,
        ownerKind: e.ownerKind,
        ownerLabel: e.ownerLabel,
        agencyName: e.settlementId === 'ironridge_industrial' ? 'Ironridge Industrial Realty' : 'Solstice Property Brokerage',
        baseValue: e.baseValue,
        currentMarketValue: e.baseValue,
        dailyRentValue: e.dailyRent,
        dailyMaintenanceCost: e.maint,
        condition01: 0.82,
        renovationLevel: 0,
        garageSlots: e.garage,
        occupantsCount: e.occupants,
        valuationHistory: [e.baseValue],
        lastValuationDay: 0,
      });
    }
  }

  private initializeHousingStats(): void {
    for (const p of SETTLEMENT_POPULATION_PROFILES) {
      const estHouseholds = Math.max(120, Math.round(p.permanentResidentTarget / 2.6));
      const ownership =
        p.densityClass === 'metropolis'
          ? 44
          : p.densityClass === 'suburban'
            ? 66
            : p.densityClass === 'rural'
              ? 74
              : 54;
      this.housingBySettlement.set(p.settlementId, {
        settlementId: p.settlementId,
        totalHouseholdsEstimated: estHouseholds,
        homeownershipPct: ownership,
        rentalOccupancyPct: p.densityClass === 'resort_beach' ? 91 : 94,
        vacancyRatePct: p.densityClass === 'resort_beach' ? 9 : 6,
        avgMonthlyRentEquivalent:
          p.densityClass === 'metropolis'
            ? 2450
            : p.densityClass === 'resort_beach'
              ? 2180
              : p.densityClass === 'suburban'
                ? 1720
                : 1280,
        recentRelocations: Math.max(4, Math.round(estHouseholds * 0.002)),
      });
    }
  }

  private seedInitialAgreements(): void {
    this.agreements = [
      {
        id: 'lease_init_alvarez',
        propertyId: 'prop_p103_riverview_cottage',
        tenantName: 'The Alvarez Family',
        tenantType: 'npc_family',
        dailyRent: 680,
        leaseStartDay: 0,
        leaseEndDay: 30,
        lastCollectedDay: -1,
        satisfaction01: 0.88,
        isActive: true,
      },
    ];
  }

  private recountAgencyListings(): void {
    for (const a of this.agencies) {
      a.activeListings = 0;
    }
    for (const l of this.listings.values()) {
      if (l.ownerKind !== 'for_sale') continue;
      const ag = this.agencies.find((a) => a.name === l.agencyName);
      if (ag) ag.activeListings += 1;
    }
  }

  public syncPlayerOwnedProperties(ownedPropertyIds: string[]): void {
    const ownedSet = new Set(ownedPropertyIds);
    for (const l of this.listings.values()) {
      if (ownedSet.has(l.id)) {
        l.ownerKind = 'player';
        l.ownerLabel = 'Phoenix Carter';
      } else if (l.ownerKind === 'player' && l.isFromPhase6) {
        l.ownerKind = 'for_sale';
        l.ownerLabel = l.agencyName;
      }
    }
    this.recountAgencyListings();
  }

  public inspectProperty(propertyId: string) {
    const p = this.listings.get(propertyId);
    if (!p) return null;
    return {
      ...p,
      estimatedYieldAnnualPct:
        p.currentMarketValue > 0
          ? Math.round(((p.dailyRentValue * 365 * 0.55) / p.currentMarketValue) * 1000) / 10
          : 0,
      conditionLabel:
        p.condition01 >= 0.85
          ? 'Excellent'
          : p.condition01 >= 0.65
            ? 'Good'
            : p.condition01 >= 0.45
              ? 'Needs Upkeep'
              : 'Renovation Advised',
      renovationOptions: (Object.keys(RENOVATION_COSTS) as RenovationTier103[]).map((tier) => ({
        tier,
        label: RENOVATION_COSTS[tier].label,
        estimatedCost: round0(p.currentMarketValue * RENOVATION_COSTS[tier].costFactor),
        valueBoostPct: Math.round(RENOVATION_COSTS[tier].valueLift * 100),
      })),
    };
  }

  public applyRenovation(
    propertyId: string,
    tier: RenovationTier103,
    availableFunds: number
  ): { ok: boolean; cost: number; newValue: number; message: string } {
    const p = this.listings.get(propertyId);
    const spec = RENOVATION_COSTS[tier];
    if (!p || !spec) return { ok: false, cost: 0, newValue: 0, message: 'Property not found.' };
    if (p.renovationLevel >= 4) {
      return { ok: false, cost: 0, newValue: p.currentMarketValue, message: 'Property already at maximum upgrade level (4/4).' };
    }
    const cost = round0(Math.max(1200, p.currentMarketValue * spec.costFactor));
    if (cost > availableFunds) {
      return { ok: false, cost: 0, newValue: p.currentMarketValue, message: `Insufficient funds ($${cost.toLocaleString()} required).` };
    }
    p.condition01 = clamp(p.condition01 + spec.conditionLift, 0.1, 1.0);
    p.renovationLevel += 1;
    p.currentMarketValue = round0(p.currentMarketValue * (1 + spec.valueLift));
    p.dailyRentValue = round0(p.dailyRentValue * (1 + spec.valueLift * 0.72));
    p.valuationHistory = [...p.valuationHistory.slice(-13), p.currentMarketValue];
    return {
      ok: true,
      cost,
      newValue: p.currentMarketValue,
      message: `${spec.label} completed on ${p.name}! Market value updated to $${p.currentMarketValue.toLocaleString()}.`,
    };
  }

  public boostPropertyConditionFromConstruction(propertyId: string, conditionLift: number, valueLiftPct: number): void {
    const p = this.listings.get(propertyId);
    if (!p) return;
    p.condition01 = clamp(p.condition01 + conditionLift, 0.1, 1.0);
    p.currentMarketValue = round0(p.currentMarketValue * (1 + valueLiftPct));
    p.valuationHistory = [...p.valuationHistory.slice(-13), p.currentMarketValue];
  }

  public collectPlayerLeaseRentForDay(day: number): { collected: number; leaseCount: number } {
    let collected = 0;
    let leaseCount = 0;
    for (const a of this.agreements) {
      if (!a.isActive || a.leaseEndDay < day) {
        if (a.leaseEndDay < day) a.isActive = false;
        continue;
      }
      const p = this.listings.get(a.propertyId);
      if (!p || p.ownerKind !== 'player') continue;
      const dedupeKey = `rent_${a.id}_d${day}`;
      if (this.collectedRentKeys.has(dedupeKey)) continue;
      this.collectedRentKeys.add(dedupeKey);
      a.lastCollectedDay = day;
      collected += a.dailyRent;
      leaseCount += 1;
    }
    return { collected, leaseCount };
  }

  public stepMarketDay(
    dayNumber: number,
    settlementGrowthById: Record<string, { growthAnnual: number; inflationAnnual: number; demandIndex: number }>
  ): { settled: boolean; avgValueChangePct: number } {
    if (dayNumber <= this.lastSettledDay) {
      return { settled: false, avgValueChangePct: 0 };
    }
    this.lastSettledDay = dayNumber;

    let pctSum = 0;
    let count = 0;
    for (const p of this.listings.values()) {
      const macro = settlementGrowthById[p.settlementId];
      const growth = macro ? macro.growthAnnual : 0.028;
      const infl = macro ? macro.inflationAnnual : 0.026;
      const demand = macro ? macro.demandIndex : 1.0;

      // Very gentle gradual appreciation + mild upkeep wear
      p.condition01 = clamp(p.condition01 - 0.002, 0.25, 1.0);
      const conditionFactor = p.condition01 < 0.6 ? -0.0012 : 0.0002;
      const dailyDrift = clamp((growth + infl) / 365 + (demand - 1) * 0.002 + conditionFactor, -0.015, 0.015);
      const prev = p.currentMarketValue;
      p.currentMarketValue = Math.max(round0(p.baseValue * 0.72), round0(p.currentMarketValue * (1 + dailyDrift)));
      p.valuationHistory = [...p.valuationHistory.slice(-13), p.currentMarketValue];
      p.lastValuationDay = dayNumber;
      pctSum += ((p.currentMarketValue - prev) / Math.max(1, prev)) * 100;
      count += 1;
    }

    // Update NPC housing summaries modestly
    for (const h of this.housingBySettlement.values()) {
      const macro = settlementGrowthById[h.settlementId];
      if (macro) {
        h.rentalOccupancyPct = clamp(Math.round(92 + (macro.demandIndex - 1) * 14), 78, 99);
        h.vacancyRatePct = 100 - h.rentalOccupancyPct;
      }
      h.recentRelocations = Math.max(2, Math.round(h.totalHouseholdsEstimated * (0.0015 + ((dayNumber % 5) * 0.0002))));
    }

    // Expire finished leases
    for (const a of this.agreements) {
      if (a.isActive && a.leaseEndDay < dayNumber) {
        a.isActive = false;
      }
    }

    return {
      settled: true,
      avgValueChangePct: count > 0 ? Math.round((pctSum / count) * 1000) / 1000 : 0,
    };
  }

  public lookupPropertiesNear(x: number, z: number, radiusM: number): PropertyListing103[] {
    const r2 = radiusM * radiusM;
    return Array.from(this.listings.values()).filter((p) => {
      const dx = p.coordinates.x - x;
      const dz = p.coordinates.z - z;
      return dx * dx + dz * dz <= r2;
    });
  }

  public getListings(): PropertyListing103[] {
    return Array.from(this.listings.values());
  }

  public getAgencies(): RealEstateAgency103[] {
    return [...this.agencies];
  }

  public getAgreements(): RentalAgreement103[] {
    return [...this.agreements];
  }

  public getHousingSummaries(): NpcHousingSummary103[] {
    return Array.from(this.housingBySettlement.values());
  }

  public getCategoryCoverageCount(): number {
    return new Set(Array.from(this.listings.values()).map((l) => l.category)).size;
  }

  public exportSnapshot(): RealEstateSnapshotP103 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      listings: Array.from(this.listings.values()).map((l) => ({
        id: l.id,
        ownerKind: l.ownerKind,
        ownerLabel: l.ownerLabel,
        currentMarketValue: l.currentMarketValue,
        condition01: l.condition01,
        renovationLevel: l.renovationLevel,
        valuationHistory: [...l.valuationHistory],
        lastValuationDay: l.lastValuationDay,
      })),
      agreements: this.agreements.map((a) => ({ ...a })),
      collectedRentKeys: Array.from(this.collectedRentKeys).slice(-400),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<RealEstateSnapshotP103>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number' && Number.isFinite(snap.lastSettledDay)) {
      this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    }
    if (Array.isArray(snap.listings)) {
      for (const rec of snap.listings) {
        const target = rec && typeof rec.id === 'string' ? this.listings.get(rec.id) : undefined;
        if (!target) continue;
        if (typeof rec.currentMarketValue === 'number' && Number.isFinite(rec.currentMarketValue) && rec.currentMarketValue > 0) {
          target.currentMarketValue = round0(rec.currentMarketValue);
        }
        if (typeof rec.condition01 === 'number' && Number.isFinite(rec.condition01)) {
          target.condition01 = clamp(rec.condition01, 0.1, 1);
        }
        if (typeof rec.renovationLevel === 'number' && Number.isFinite(rec.renovationLevel)) {
          target.renovationLevel = Math.max(0, Math.min(4, Math.floor(rec.renovationLevel)));
        }
        if (Array.isArray(rec.valuationHistory)) {
          const clean = rec.valuationHistory.filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0);
          if (clean.length > 0) target.valuationHistory = clean.slice(-14);
        }
        if (typeof rec.lastValuationDay === 'number' && Number.isFinite(rec.lastValuationDay)) {
          target.lastValuationDay = Math.max(0, Math.floor(rec.lastValuationDay));
        }
      }
    }
    if (Array.isArray(snap.agreements)) {
      this.agreements = snap.agreements
        .filter((a): a is RentalAgreement103 => !!a && typeof a.id === 'string' && typeof a.propertyId === 'string')
        .map((a) => ({ ...a }));
    }
    if (Array.isArray(snap.collectedRentKeys)) {
      this.collectedRentKeys = new Set(snap.collectedRentKeys.filter((k): k is string => typeof k === 'string'));
    }
    this.recountAgencyListings();
    return true;
  }
}
