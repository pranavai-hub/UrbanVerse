import {
  SETTLEMENT_POPULATION_PROFILES,
  WORLD_POPULATION_CAPACITY,
} from './worldPopulation600k';
import { SeasonState } from '../../types/game';

// ============================================================================
// PHASE 100 — GLOBAL NPC POPULATION, SOCIETY & CIVILIZATION SIMULATION
// Connects all 17 UrbanVerse settlements (600,000 registered identities) with
// household structures, communities, workforce/employment, business demand &
// stock, public services/education, city development metrics, global calendar
// events, and an explicit 3-tier simulation architecture separating:
//   Level 1: Active nearby 3D NPCs
//   Level 2: Regional simplified schedules & economy
//   Level 3: Global background statistical civilization state
// ============================================================================

export type HouseholdStructureKind =
  | 'individual'
  | 'family'
  | 'shared_accommodation'
  | 'multi_generational';

export type PublicInstitutionKind =
  | 'school'
  | 'college'
  | 'university'
  | 'hospital'
  | 'emergency_services'
  | 'public_transport'
  | 'community_centre'
  | 'government_services';

export type GlobalSocietyEventKind =
  | 'festival'
  | 'public_celebration'
  | 'community_programme'
  | 'business_exhibition'
  | 'sporting_event'
  | 'cultural_gathering'
  | 'transport_disruption'
  | 'city_development_announcement';

export interface SettlementSocietyState {
  settlementId: string;
  name: string;
  registeredPopulation: number;
  permanentResidents: number;
  temporaryVisitors: number;
  households: Record<HouseholdStructureKind, number>;
  communityIdentity: string;
  employedCount: number;
  openVacancies: number;
  businessCount: number;
  businessDemandIndex01: number; // 0..1
  supplyHealth01: number; // 0..1
  institutionsPresent: PublicInstitutionKind[];
  cityDevelopmentIndex01: number; // 0..1
  activeCommutersEstimate: number;
  lastUpdatedDay: number;
}

export interface GlobalSocietyEvent {
  eventId: string;
  dedupeKey: string;
  kind: GlobalSocietyEventKind;
  title: string;
  settlementId: string;
  dayNumber: number;
  season: SeasonState;
  expectedParticipationEstimate: number;
}

export interface CivilizationSimulationSummary {
  registeredIdentitiesTotal: number;
  level1ActiveRenderedCount: number;
  level2RegionalSimulatedCount: number;
  level3GlobalBackgroundCount: number;
  settlementCount: number;
  totalHouseholds: number;
  totalEmployedEstimate: number;
  totalOpenVacancies: number;
  totalBusinessesTracked: number;
  activeGlobalEvents: GlobalSocietyEvent[];
  lastSimulatedDay: number;
}

export interface CompactSocietySaveSnapshot {
  version: 1;
  lastSimulatedDay: number;
  settlements: SettlementSocietyState[];
  events: GlobalSocietyEvent[];
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function getCommunityIdentity(density: string): string {
  switch (density) {
    case 'metropolis':
      return 'Cosmopolitan coastal & commercial hub';
    case 'suburban':
      return 'Residential neighbourhood & commuter district';
    case 'town':
      return 'Close-knit regional town community';
    case 'industrial':
      return 'Trade, engineering & logistics workforce';
    case 'resort_beach':
      return 'Hospitality, leisure & visitor economy';
    case 'transport_hub':
      return 'Transit, aviation & freight corridor';
    case 'wilderness':
      return 'Outpost, forestry & conservation community';
    default:
      return 'Rural & outdoor local community';
  }
}

export class GlobalSocietyCivilizationSimulator {
  private readonly settlements = new Map<string, SettlementSocietyState>();
  private readonly events: GlobalSocietyEvent[] = [];
  private readonly processedEventKeys = new Set<string>();
  private lastSimulatedDay = 0;

  constructor() {
    this.initializeFromWorldProfiles();
  }

  private initializeFromWorldProfiles(): void {
    for (const profile of SETTLEMENT_POPULATION_PROFILES) {
      const pop = profile.totalAllocation;
      const householdAvg = profile.densityClass === 'metropolis' ? 2.4 : 2.9;
      const totalHh = Math.max(10, Math.round(profile.permanentResidentTarget / householdAvg));

      const institutions: PublicInstitutionKind[] = ['public_transport', 'community_centre'];
      if (profile.densityClass === 'metropolis' || profile.densityClass === 'suburban') {
        institutions.push(
          'school',
          'college',
          'university',
          'hospital',
          'emergency_services',
          'government_services'
        );
      } else if (profile.densityClass === 'town' || profile.densityClass === 'resort_beach' || profile.densityClass === 'transport_hub') {
        institutions.push('school', 'hospital', 'emergency_services');
      } else {
        institutions.push('school', 'emergency_services');
      }

      const employmentRatio = 0.56;
      const employedCount = Math.round(profile.permanentResidentTarget * employmentRatio);
      const businessCount = Math.max(4, Math.round(pop / 1800));

      this.settlements.set(profile.settlementId, {
        settlementId: profile.settlementId,
        name: profile.name,
        registeredPopulation: pop,
        permanentResidents: profile.permanentResidentTarget,
        temporaryVisitors: profile.temporaryVisitorTarget,
        households: {
          individual: Math.round(totalHh * 0.28),
          family: Math.round(totalHh * 0.44),
          shared_accommodation: Math.round(totalHh * 0.16),
          multi_generational: Math.max(0, totalHh - Math.round(totalHh * 0.28) - Math.round(totalHh * 0.44) - Math.round(totalHh * 0.16)),
        },
        communityIdentity: getCommunityIdentity(profile.densityClass),
        employedCount,
        openVacancies: Math.max(2, Math.round(businessCount * 0.45)),
        businessCount,
        businessDemandIndex01: 0.62,
        supplyHealth01: 0.84,
        institutionsPresent: institutions,
        cityDevelopmentIndex01: profile.densityClass === 'metropolis' ? 0.86 : 0.64,
        activeCommutersEstimate: Math.round(employedCount * 0.22),
        lastUpdatedDay: 0,
      });
    }
  }

  /**
   * Advances civilization statistics deterministically for a new calendar day
   * and schedules seasonal/weekend events without duplicating transactions.
   */
  public stepCalendarDay(dayNumber: number, season: SeasonState, gameHour = 12): {
    updatedSettlements: number;
    newEventsCount: number;
  } {
    const dayInt = Math.floor(dayNumber);
    if (dayInt <= this.lastSimulatedDay) {
      return { updatedSettlements: 0, newEventsCount: 0 };
    }

    const isWeekend = dayInt % 7 === 5 || dayInt % 7 === 6;
    const hourMod = ((gameHour % 24) + 24) % 24;
    const commuteMultiplier = hourMod >= 7 && hourMod <= 10 ? 1.35 : hourMod >= 17 && hourMod <= 20 ? 1.25 : 0.72;
    let newEventsCount = 0;

    for (const s of this.settlements.values()) {
      const demandShift = (isWeekend ? 0.06 : 0.02) * (season === 'summer' ? 1.15 : 1.0);
      s.businessDemandIndex01 = Number(clamp01(s.businessDemandIndex01 + (0.66 - s.businessDemandIndex01) * 0.25 + demandShift * 0.2).toFixed(3));
      s.supplyHealth01 = Number(clamp01(s.supplyHealth01 + (s.businessDemandIndex01 > 0.78 ? -0.02 : 0.03)).toFixed(3));

      // Gentle recruitment & job churn (no instant collapses)
      const filled = Math.min(s.openVacancies, Math.max(1, Math.round(s.openVacancies * 0.15)));
      s.employedCount += filled;
      s.openVacancies = Math.max(1, s.openVacancies - filled + (s.businessDemandIndex01 > 0.65 ? 1 : 0));
      s.cityDevelopmentIndex01 = Number(
        clamp01(s.cityDevelopmentIndex01 + (s.businessDemandIndex01 > 0.68 && s.supplyHealth01 > 0.7 ? 0.002 : 0)).toFixed(3)
      );
      s.activeCommutersEstimate = Math.round(s.employedCount * (isWeekend ? 0.14 : 0.24) * commuteMultiplier);
      s.lastUpdatedDay = dayInt;
    }

    // Schedule deterministic weekend / seasonal civilization events
    if (isWeekend) {
      const key = `ev_wknd_${dayInt}_${season}`;
      if (this.scheduleEvent({
        dedupeKey: key,
        kind: season === 'summer' ? 'festival' : 'cultural_gathering',
        title: `${season.charAt(0).toUpperCase()}${season.slice(1)} Harbour Gathering`,
        settlementId: 'vice_bay_city',
        dayNumber: dayInt,
        season,
        expectedParticipationEstimate: 1450,
      })) {
        newEventsCount++;
      }
    }

    if (dayInt % 5 === 0) {
      const key = `ev_biz_${dayInt}`;
      if (this.scheduleEvent({
        dedupeKey: key,
        kind: 'business_exhibition',
        title: 'Metrovale Commerce & Transit Forum',
        settlementId: 'metrovale_city',
        dayNumber: dayInt,
        season,
        expectedParticipationEstimate: 820,
      })) {
        newEventsCount++;
      }
    }

    this.lastSimulatedDay = dayInt;
    return { updatedSettlements: this.settlements.size, newEventsCount };
  }

  public scheduleEvent(input: Omit<GlobalSocietyEvent, 'eventId'>): boolean {
    if (this.processedEventKeys.has(input.dedupeKey)) {
      return false;
    }
    this.processedEventKeys.add(input.dedupeKey);
    this.events.push({
      ...input,
      eventId: `gse_${this.events.length + 1}_${input.dayNumber}`,
    });
    if (this.events.length > 32) {
      this.events.shift();
    }
    return true;
  }

  public recordBusinessActivityPulse(settlementId: string, customerVisits = 1): boolean {
    const s = this.settlements.get(settlementId);
    if (!s) return false;
    s.businessDemandIndex01 = Number(clamp01(s.businessDemandIndex01 + customerVisits * 0.004).toFixed(3));
    return true;
  }

  public getSettlementState(settlementId: string): SettlementSocietyState | null {
    return this.settlements.get(settlementId) ?? null;
  }

  public getAllSettlements(): SettlementSocietyState[] {
    return Array.from(this.settlements.values());
  }

  public getSummary(params: {
    level1ActiveRenderedCount: number;
    level2RegionalSimulatedCount: number;
  }): CivilizationSimulationSummary {
    let totalHouseholds = 0;
    let totalEmployedEstimate = 0;
    let totalOpenVacancies = 0;
    let totalBusinessesTracked = 0;
    for (const s of this.settlements.values()) {
      totalHouseholds +=
        s.households.individual +
        s.households.family +
        s.households.shared_accommodation +
        s.households.multi_generational;
      totalEmployedEstimate += s.employedCount;
      totalOpenVacancies += s.openVacancies;
      totalBusinessesTracked += s.businessCount;
    }
    const level3GlobalBackgroundCount = Math.max(
      0,
      WORLD_POPULATION_CAPACITY -
        params.level1ActiveRenderedCount -
        params.level2RegionalSimulatedCount
    );

    return {
      registeredIdentitiesTotal: WORLD_POPULATION_CAPACITY,
      level1ActiveRenderedCount: params.level1ActiveRenderedCount,
      level2RegionalSimulatedCount: params.level2RegionalSimulatedCount,
      level3GlobalBackgroundCount,
      settlementCount: this.settlements.size,
      totalHouseholds,
      totalEmployedEstimate,
      totalOpenVacancies,
      totalBusinessesTracked,
      activeGlobalEvents: this.events.slice(-6),
      lastSimulatedDay: this.lastSimulatedDay,
    };
  }

  public exportCompactSnapshot(): CompactSocietySaveSnapshot {
    return {
      version: 1,
      lastSimulatedDay: this.lastSimulatedDay,
      settlements: Array.from(this.settlements.values()),
      events: this.events.slice(-24),
    };
  }

  public importCompactSnapshot(snap: CompactSocietySaveSnapshot | null | undefined): boolean {
    if (!snap || snap.version !== 1 || !Array.isArray(snap.settlements)) return false;
    this.lastSimulatedDay = Number.isFinite(snap.lastSimulatedDay) ? snap.lastSimulatedDay : 0;
    for (const s of snap.settlements) {
      if (
        s &&
        typeof s.settlementId === 'string' &&
        s.settlementId &&
        s.households &&
        typeof s.households === 'object'
      ) {
        this.settlements.set(s.settlementId, s);
      }
    }
    if (Array.isArray(snap.events)) {
      this.events.length = 0;
      this.processedEventKeys.clear();
      for (const e of snap.events.slice(-24)) {
        if (!e || typeof e !== 'object' || typeof e.dedupeKey !== 'string' || !e.dedupeKey) {
          continue;
        }
        this.events.push(e);
        this.processedEventKeys.add(e.dedupeKey);
      }
    }
    return true;
  }
}
