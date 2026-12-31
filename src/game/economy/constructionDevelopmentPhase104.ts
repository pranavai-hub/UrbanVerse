import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 104 — CONSTRUCTION, ARCHITECTURE & CITY DEVELOPMENT SIMULATION
// 10-stage non-instant construction lifecycle, 7 building planning categories,
// 7 architectural styles, 9 shared materials, existing vehicle equipment refs
// (no duplicated vehicles), weather/material/workforce/budget gating, and
// controlled city development + renovation hooks into Phase 103.
// ============================================================================

export type BuildingPlanningCategory104 =
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'public_civic'
  | 'hospitality'
  | 'mixed_use'
  | 'infrastructure';

export type ConstructionStage104 =
  | 'planning'
  | 'design'
  | 'site_preparation'
  | 'foundation'
  | 'structural_work'
  | 'exterior'
  | 'interior'
  | 'inspection'
  | 'completion'
  | 'maintenance';

export const CONSTRUCTION_10_STAGES: ConstructionStage104[] = [
  'planning',
  'design',
  'site_preparation',
  'foundation',
  'structural_work',
  'exterior',
  'interior',
  'inspection',
  'completion',
  'maintenance',
];

export type ArchitecturalStyle104 =
  | 'coastal_modern'
  | 'metro_glass_tower'
  | 'suburban_timber'
  | 'industrial_steel'
  | 'alpine_lodge'
  | 'mediterranean_resort'
  | 'civic_neoclassical';

export type SharedMaterialId =
  | 'steel'
  | 'concrete'
  | 'timber'
  | 'glass'
  | 'brick'
  | 'electrical_wiring'
  | 'plumbing_fixtures'
  | 'insulation'
  | 'asphalt_aggregate';

export const ALL_9_SHARED_MATERIALS: SharedMaterialId[] = [
  'steel',
  'concrete',
  'timber',
  'glass',
  'brick',
  'electrical_wiring',
  'plumbing_fixtures',
  'insulation',
  'asphalt_aggregate',
];

export interface ConstructionCompany104 {
  id: string;
  name: string;
  specialty: BuildingPlanningCategory104;
  settlementId: PopulationSettlementId;
  activeCrews: number;
  maxCrews: number;
  rating01: number;
  roles: {
    architects: number;
    engineers: number;
    contractors: number;
    workers: number;
    inspectors: number;
  };
}

export interface ConstructionProject104 {
  id: string;
  name: string;
  settlementId: PopulationSettlementId;
  companyId: string;
  linkedPropertyId: string | null;
  planningCategory: BuildingPlanningCategory104;
  architecturalStyle: ArchitecturalStyle104;
  stageIndex: number; // 0..9 mapped to CONSTRUCTION_10_STAGES
  stage: ConstructionStage104;
  stageProgress01: number; // 0..1 within current stage
  totalBudget: number;
  spentBudget: number;
  assignedWorkers: number;
  requiredWorkers: number;
  equipmentVehicles: string[]; // references existing UrbanVerse vehicles only
  materialsNeeded: Partial<Record<SharedMaterialId, number>>;
  materialsDelivered: Partial<Record<SharedMaterialId, number>>;
  lastWeatherFactor: number;
  blockedReason: string | null;
  lodTier: 'nearby_active' | 'regional_scheduled' | 'distant_aggregated';
  zoneSafeVerified: boolean;
  startDay: number;
  lastUpdatedDay: number;
}

export interface ConstructionSnapshotP104 {
  version: 1;
  lastSettledDay: number;
  siteMaterialStock: Record<SharedMaterialId, number>;
  projects: Array<{
    id: string;
    stageIndex: number;
    stageProgress01: number;
    spentBudget: number;
    assignedWorkers: number;
    materialsDelivered: Partial<Record<SharedMaterialId, number>>;
    blockedReason: string | null;
    lastUpdatedDay: number;
  }>;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class ConstructionDevelopmentPhase104 {
  private companies: ConstructionCompany104[] = [];
  private projects: Map<string, ConstructionProject104> = new Map();
  private siteMaterialStock: Record<SharedMaterialId, number>;
  private lastSettledDay = 0;
  private activeSettlementId: PopulationSettlementId = 'vice_bay_city';

  constructor() {
    this.siteMaterialStock = {
      steel: 420,
      concrete: 680,
      timber: 510,
      glass: 290,
      brick: 440,
      electrical_wiring: 260,
      plumbing_fixtures: 230,
      insulation: 310,
      asphalt_aggregate: 760,
    };

    this.companies = [
      {
        id: 'co_horizon_heavy',
        name: 'Horizon Heavy Construction & Engineering',
        specialty: 'infrastructure',
        settlementId: 'ironridge_industrial',
        activeCrews: 3,
        maxCrews: 6,
        rating01: 0.91,
        roles: { architects: 6, engineers: 14, contractors: 8, workers: 64, inspectors: 4 },
      },
      {
        id: 'co_solstice_arch',
        name: 'Solstice Architectural & Build Group',
        specialty: 'mixed_use',
        settlementId: 'vice_bay_city',
        activeCrews: 2,
        maxCrews: 5,
        rating01: 0.94,
        roles: { architects: 12, engineers: 10, contractors: 6, workers: 48, inspectors: 3 },
      },
      {
        id: 'co_metro_civic',
        name: 'Metrovale Civic & Structural Corp.',
        specialty: 'public_civic',
        settlementId: 'metrovale_city',
        activeCrews: 2,
        maxCrews: 4,
        rating01: 0.88,
        roles: { architects: 5, engineers: 9, contractors: 5, workers: 38, inspectors: 4 },
      },
    ];

    this.seedInitialProjects();
  }

  private seedInitialProjects(): void {
    const initial: ConstructionProject104[] = [
      {
        id: 'proj_vb_boardwalk_pavilion',
        name: 'Ocean Drive Civic Pavilion Upgrade',
        settlementId: 'vice_bay_city',
        companyId: 'co_solstice_arch',
        linkedPropertyId: 'prop_coral_galleria_boutique',
        planningCategory: 'commercial',
        architecturalStyle: 'coastal_modern',
        stageIndex: 5, // exterior
        stage: 'exterior',
        stageProgress01: 0.42,
        totalBudget: 185000,
        spentBudget: 104000,
        assignedWorkers: 22,
        requiredWorkers: 20,
        equipmentVehicles: ['HVY Excavator', 'Brute Tipper', 'JoBuilt Flatbed'],
        materialsNeeded: { steel: 60, concrete: 80, glass: 90, insulation: 40 },
        materialsDelivered: { steel: 58, concrete: 80, glass: 64, insulation: 32 },
        lastWeatherFactor: 1.0,
        blockedReason: null,
        lodTier: 'nearby_active',
        zoneSafeVerified: true,
        startDay: 0,
        lastUpdatedDay: 0,
      },
      {
        id: 'proj_mv_meridian_wing',
        name: 'Meridian Transit Hub Annex',
        settlementId: 'metrovale_city',
        companyId: 'co_metro_civic',
        linkedPropertyId: 'prop_p103_metro_complex',
        planningCategory: 'public_civic',
        architecturalStyle: 'metro_glass_tower',
        stageIndex: 4, // structural_work
        stage: 'structural_work',
        stageProgress01: 0.25,
        totalBudget: 320000,
        spentBudget: 142000,
        assignedWorkers: 30,
        requiredWorkers: 28,
        equipmentVehicles: ['HVY Mixer', 'MTL Packer', 'JoBuilt Flatbed'],
        materialsNeeded: { steel: 140, concrete: 180, glass: 110, electrical_wiring: 50 },
        materialsDelivered: { steel: 115, concrete: 150, glass: 40, electrical_wiring: 20 },
        lastWeatherFactor: 1.0,
        blockedReason: null,
        lodTier: 'regional_scheduled',
        zoneSafeVerified: true,
        startDay: 0,
        lastUpdatedDay: 0,
      },
      {
        id: 'proj_sr_eco_homes',
        name: 'Sunridge Terrace Timber Renovation',
        settlementId: 'sunridge_hills',
        companyId: 'co_solstice_arch',
        linkedPropertyId: 'prop_sunridge_rented_room',
        planningCategory: 'residential',
        architecturalStyle: 'suburban_timber',
        stageIndex: 2, // site_preparation
        stage: 'site_preparation',
        stageProgress01: 0.65,
        totalBudget: 62000,
        spentBudget: 14800,
        assignedWorkers: 12,
        requiredWorkers: 10,
        equipmentVehicles: ['Brute Tipper'],
        materialsNeeded: { timber: 90, brick: 60, plumbing_fixtures: 30, insulation: 35 },
        materialsDelivered: { timber: 65, brick: 30, plumbing_fixtures: 12, insulation: 18 },
        lastWeatherFactor: 1.0,
        blockedReason: null,
        lodTier: 'regional_scheduled',
        zoneSafeVerified: true,
        startDay: 0,
        lastUpdatedDay: 0,
      },
      {
        id: 'proj_ir_aggregate_yard',
        name: 'Ironridge Freight Apron Expansion',
        settlementId: 'ironridge_industrial',
        companyId: 'co_horizon_heavy',
        linkedPropertyId: 'prop_p103_ironridge_factory',
        planningCategory: 'industrial',
        architecturalStyle: 'industrial_steel',
        stageIndex: 3, // foundation
        stage: 'foundation',
        stageProgress01: 0.5,
        totalBudget: 245000,
        spentBudget: 89000,
        assignedWorkers: 26,
        requiredWorkers: 24,
        equipmentVehicles: ['HVY Excavator', 'HVY Mixer', 'Brute Tipper'],
        materialsNeeded: { asphalt_aggregate: 220, concrete: 160, steel: 110 },
        materialsDelivered: { asphalt_aggregate: 190, concrete: 135, steel: 80 },
        lastWeatherFactor: 1.0,
        blockedReason: null,
        lodTier: 'distant_aggregated',
        zoneSafeVerified: true,
        startDay: 0,
        lastUpdatedDay: 0,
      },
    ];

    for (const p of initial) {
      this.projects.set(p.id, p);
    }
  }

  public setActiveSettlement(settlementId: PopulationSettlementId): void {
    this.activeSettlementId = settlementId;
    for (const p of this.projects.values()) {
      p.lodTier =
        p.settlementId === settlementId
          ? 'nearby_active'
          : p.planningCategory === 'infrastructure' || p.planningCategory === 'public_civic'
            ? 'regional_scheduled'
            : 'distant_aggregated';
    }
  }

  public deliverMaterialFromFactory(material: SharedMaterialId, units: number): number {
    if (units <= 0) return 0;
    const added = Math.floor(units);
    this.siteMaterialStock[material] = Math.min(5000, this.siteMaterialStock[material] + added);
    return added;
  }

  public fundAndAdvanceProject(
    projectId: string,
    fundingAmount: number,
    availableFunds: number,
    weather = 'clear'
  ): { ok: boolean; spent: number; completedNow: boolean; stage: ConstructionStage104; message: string } {
    const p = this.projects.get(projectId);
    if (!p) {
      return { ok: false, spent: 0, completedNow: false, stage: 'planning', message: 'Project not found.' };
    }
    const cleanFund = Math.floor(Math.min(Math.max(0, fundingAmount), Math.max(0, p.totalBudget - p.spentBudget)));
    if (cleanFund <= 0 || cleanFund > availableFunds) {
      return { ok: false, spent: 0, completedNow: false, stage: p.stage, message: 'Insufficient funds or project fully funded.' };
    }

    p.spentBudget += cleanFund;
    const weatherMod = weather === 'storm' ? 0.55 : weather === 'rain' ? 0.78 : 1.0;
    p.lastWeatherFactor = weatherMod;
    const progressBoost = clamp((cleanFund / Math.max(5000, p.totalBudget * 0.14)) * weatherMod, 0.12, 0.65);

    const completedNow = this.advanceProjectStageProgress(p, progressBoost, p.lastUpdatedDay);
    return {
      ok: true,
      spent: cleanFund,
      completedNow,
      stage: p.stage,
      message: completedNow
        ? `${p.name} reached completion and entered maintenance!`
        : `Funded $${cleanFund.toLocaleString()} toward ${p.name} — now ${p.stage.replace(/_/g, ' ')} (${Math.round(p.stageProgress01 * 100)}%).`,
    };
  }

  private advanceProjectStageProgress(
    p: ConstructionProject104,
    delta: number,
    day: number
  ): boolean {
    if (p.stageIndex >= 9) {
      p.stageProgress01 = 1;
      p.blockedReason = null;
      return false;
    }

    // Check material availability before structural/exterior/foundation progression
    if (p.stageIndex >= 2 && p.stageIndex <= 6) {
      for (const [mat, needed] of Object.entries(p.materialsNeeded) as Array<[SharedMaterialId, number]>) {
        const delivered = p.materialsDelivered[mat] ?? 0;
        if (delivered < needed) {
          const pull = Math.min(needed - delivered, Math.min(18, this.siteMaterialStock[mat]));
          if (pull > 0) {
            this.siteMaterialStock[mat] -= pull;
            p.materialsDelivered[mat] = delivered + pull;
          }
          if ((p.materialsDelivered[mat] ?? 0) < needed * 0.35) {
            p.blockedReason = `Awaiting ${mat.replace(/_/g, ' ')} supply delivery`;
            p.lastUpdatedDay = day;
            return false;
          }
        }
      }
    }

    if (p.assignedWorkers < p.requiredWorkers * 0.5) {
      p.blockedReason = 'Insufficient assigned workforce';
      return false;
    }

    p.blockedReason = null;
    p.stageProgress01 += delta;
    p.lastUpdatedDay = day;
    let enteredCompletion = false;
    if (p.stageProgress01 >= 1) {
      p.stageProgress01 = 0;
      p.stageIndex = Math.min(9, p.stageIndex + 1);
      p.stage = CONSTRUCTION_10_STAGES[p.stageIndex];
      if (p.stage === 'completion') {
        enteredCompletion = true;
      }
    }
    return enteredCompletion;
  }

  public stepConstructionDay(
    dayNumber: number,
    weather = 'clear'
  ): { settled: boolean; completedProjectPropertyIds: string[]; blockedCount: number } {
    if (dayNumber <= this.lastSettledDay) {
      return { settled: false, completedProjectPropertyIds: [], blockedCount: 0 };
    }
    this.lastSettledDay = dayNumber;

    const weatherMod = weather === 'storm' ? 0.38 : weather === 'rain' ? 0.72 : weather === 'snow' ? 0.52 : 1.0;
    const completedProjectPropertyIds: string[] = [];
    let blockedCount = 0;

    for (const p of this.projects.values()) {
      p.lastWeatherFactor = weatherMod;
      if (p.stageIndex >= 9) continue;
      // Outdoor-sensitive stages slow strongly in bad weather
      const weatherSensitive = p.stage === 'site_preparation' || p.stage === 'foundation' || p.stage === 'structural_work' || p.stage === 'exterior';
      const baseRate = p.lodTier === 'nearby_active' ? 0.16 : 0.12;
      const effectiveRate = baseRate * (weatherSensitive ? weatherMod : 1.0);
      const workerRatio = clamp(p.assignedWorkers / Math.max(1, p.requiredWorkers), 0.25, 1.2);
      const completed = this.advanceProjectStageProgress(p, effectiveRate * workerRatio, dayNumber);
      if (p.blockedReason) blockedCount += 1;
      if (completed && p.linkedPropertyId) {
        completedProjectPropertyIds.push(p.linkedPropertyId);
      }
    }

    return { settled: true, completedProjectPropertyIds, blockedCount };
  }

  public getCompanies(): ConstructionCompany104[] {
    return this.companies.map((c) => ({ ...c, roles: { ...c.roles } }));
  }

  public getProjects(): ConstructionProject104[] {
    return Array.from(this.projects.values()).map((p) => ({
      ...p,
      materialsNeeded: { ...p.materialsNeeded },
      materialsDelivered: { ...p.materialsDelivered },
      equipmentVehicles: [...p.equipmentVehicles],
    }));
  }

  public getSiteMaterialStock(): Record<SharedMaterialId, number> {
    return { ...this.siteMaterialStock };
  }

  public exportSnapshot(): ConstructionSnapshotP104 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      siteMaterialStock: { ...this.siteMaterialStock },
      projects: Array.from(this.projects.values()).map((p) => ({
        id: p.id,
        stageIndex: p.stageIndex,
        stageProgress01: p.stageProgress01,
        spentBudget: p.spentBudget,
        assignedWorkers: p.assignedWorkers,
        materialsDelivered: { ...p.materialsDelivered },
        blockedReason: p.blockedReason,
        lastUpdatedDay: p.lastUpdatedDay,
      })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<ConstructionSnapshotP104>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number' && Number.isFinite(snap.lastSettledDay)) {
      this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    }
    if (snap.siteMaterialStock && typeof snap.siteMaterialStock === 'object') {
      for (const mat of ALL_9_SHARED_MATERIALS) {
        const val = snap.siteMaterialStock[mat];
        if (typeof val === 'number' && Number.isFinite(val)) {
          this.siteMaterialStock[mat] = Math.max(0, Math.min(5000, Math.floor(val)));
        }
      }
    }
    if (Array.isArray(snap.projects)) {
      for (const rec of snap.projects) {
        const target = rec && typeof rec.id === 'string' ? this.projects.get(rec.id) : undefined;
        if (!target) continue;
        if (typeof rec.stageIndex === 'number' && Number.isFinite(rec.stageIndex)) {
          target.stageIndex = Math.max(0, Math.min(9, Math.floor(rec.stageIndex)));
          target.stage = CONSTRUCTION_10_STAGES[target.stageIndex];
        }
        if (typeof rec.stageProgress01 === 'number' && Number.isFinite(rec.stageProgress01)) {
          target.stageProgress01 = clamp(rec.stageProgress01, 0, 1);
        }
        if (typeof rec.spentBudget === 'number' && Number.isFinite(rec.spentBudget)) {
          target.spentBudget = Math.max(0, Math.min(target.totalBudget, Math.floor(rec.spentBudget)));
        }
        if (typeof rec.assignedWorkers === 'number' && Number.isFinite(rec.assignedWorkers)) {
          target.assignedWorkers = Math.max(0, Math.floor(rec.assignedWorkers));
        }
        if (rec.materialsDelivered && typeof rec.materialsDelivered === 'object') {
          target.materialsDelivered = { ...target.materialsDelivered, ...rec.materialsDelivered };
        }
        target.blockedReason = typeof rec.blockedReason === 'string' ? rec.blockedReason : null;
        if (typeof rec.lastUpdatedDay === 'number' && Number.isFinite(rec.lastUpdatedDay)) {
          target.lastUpdatedDay = Math.max(0, Math.floor(rec.lastUpdatedDay));
        }
      }
    }
    return true;
  }
}
