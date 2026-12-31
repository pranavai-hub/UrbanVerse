import {
  ISLAND_SETTLEMENTS,
  ISLAND_WORLD_BOUNDS,
  isPointOnIslandLand,
  sampleWaterBodyAt,
} from '../world/islandGeography';
import {
  BODY_ARCHETYPES,
  CLOTHING_CATALOG,
  ClothingGarmentKind,
  CompactNpcIdentityRecord,
  FACE_SHAPE_PRESETS,
  FaceShapeId,
  HAIR_STYLE_LIBRARY,
  NPC_100_PROFESSION_TEMPLATES,
  NpcCharacterLodTier,
  NpcProfessionDesignTemplate,
  PRESERVED_HERO_CHARACTER_SPECS,
  buildAppearanceFromIdentity,
  resolveNpcCharacterLodTier,
} from './npcCharacterDesignLibrary';
import { NPCOccupationCategory, UNIQUE_100_NPC_REGISTRY } from './UniqueNPCRegistry';
import { NAMED_STORY_CAST } from './PopulationSimulator';
import { HumanAppearanceSpec, FacialHairId, HairStyleId } from '../characters/humanoidGeometry';

// ============================================================================
// PHASE 37 — COMPLETE 600,000 NPC POPULATION SYSTEM
// Supports 600,000 actual materialized persistent NPC identities across all
// 17 primary UrbanVerse locations using compact TypedArray Struct-of-Arrays
// (~26 MB RAM), CSR spatial indexing, real residential/workplace/visitor
// assignments, deterministic Phase 36 appearance hydration, 4-tier streaming,
// and sparse save-compatible delta persistence.
// ============================================================================

export const WORLD_POPULATION_CAPACITY = 600_000;
export const POPULATION_SPATIAL_CELL_M = 256;

export type PopulationSettlementId =
  | 'vice_bay_city'
  | 'metrovale_city'
  | 'sunridge_hills'
  | 'ironridge_industrial'
  | 'paradise_beach'
  | 'evergreen_forest'
  | 'frostpeak_mountains'
  | 'zenith_lake'
  | 'riverview_town'
  | 'urbanverse_airport'
  | 'westridge_cliffs'
  | 'oceanview_bay'
  | 'silver_sands_beach'
  | 'dreamland_entertainment'
  | 'greenfield_farms'
  | 'port_royale_harbor'
  | 'eastern_frontier';

export type PopulationRoleKind = 'permanent_resident' | 'commuter_worker' | 'temporary_visitor';

export type ResidenceBuildingKind =
  | 'apartment_tower'
  | 'midrise_apartments'
  | 'independent_house'
  | 'coastal_villa'
  | 'rural_farmhouse'
  | 'mountain_lodge'
  | 'hotel_accommodation';

export type WorkplaceFacilityKind =
  | 'office_tower'
  | 'retail_shop'
  | 'restaurant_cafe'
  | 'police_security_hq'
  | 'hospital_clinic'
  | 'school_college'
  | 'construction_industrial'
  | 'transit_depot'
  | 'engineering_studio'
  | 'agricultural_farm'
  | 'airport_terminal'
  | 'harbor_port'
  | 'entertainment_venue'
  | 'hotel_resort'
  | 'beach_park_attraction';

export interface ResidentialBuildingRecord {
  id: string;
  name: string;
  settlementId: PopulationSettlementId;
  kind: ResidenceBuildingKind;
  x: number;
  z: number;
  entranceX: number;
  entranceZ: number;
  unitCapacity: number;
  maxResidents: number;
  assignedResidents: number;
  householdCount: number;
}

export interface WorkplaceFacilityRecord {
  id: string;
  name: string;
  settlementId: PopulationSettlementId;
  kind: WorkplaceFacilityKind;
  allowedCategories: NPCOccupationCategory[];
  x: number;
  z: number;
  entranceX: number;
  entranceZ: number;
  workforceCapacity: number;
  assignedWorkers: number;
  visitorCapacity: number;
  assignedVisitors: number;
}

export interface SettlementPopulationProfile {
  settlementId: PopulationSettlementId;
  name: string;
  centerX: number;
  centerZ: number;
  radiusM: number;
  totalAllocation: number;
  permanentResidentTarget: number;
  temporaryVisitorTarget: number;
  densityClass: 'metropolis' | 'suburban' | 'industrial' | 'resort_beach' | 'town' | 'transport_hub' | 'rural' | 'wilderness';
  dominantCategories: NPCOccupationCategory[];
}

export interface FullWorldNpcIdentity extends CompactNpcIdentityRecord {
  roleKind: PopulationRoleKind;
  isTemporaryVisitor: boolean;
  householdId: string | null;
  residenceBuildingId: string | null;
  residenceBuildingName: string | null;
  workplaceFacilityId: string | null;
  workplaceFacilityName: string | null;
  originSettlementId: PopulationSettlementId;
  destinationFacilityId: string | null;
  homePos: { x: number; z: number };
  workPos: { x: number; z: number };
  currentPos: { x: number; z: number };
  appearance: HumanAppearanceSpec;
}

export interface PopulationSpatialQueryHit {
  npcIndex: number;
  npcId: string;
  settlementId: PopulationSettlementId;
  roleKind: PopulationRoleKind;
  templateIndex: number;
  x: number;
  z: number;
  distSq: number;
  lodTier: NpcCharacterLodTier;
}

export interface PopulationPersistentDelta {
  npcIndex: number;
  lastActivityCode?: number;
  lastX?: number;
  lastZ?: number;
  familiarityDelta?: number;
  interactionCount?: number;
  lastUpdatedHour?: number;
}

export interface PopulationValidationReport {
  valid: boolean;
  totalIdentities: number;
  uniqueIdSampleVerified: number;
  permanentResidents: number;
  temporaryVisitors: number;
  settlementCounts: Record<PopulationSettlementId, number>;
  professionCategoryCounts: Record<NPCOccupationCategory, number>;
  residentialBuildingCount: number;
  workplaceFacilityCount: number;
  residentialCoverageRatio: number;
  workplaceCoverageRatio: number;
  soaMemoryBytes: number;
  soaMemoryMB: number;
  spatialCellCount: number;
  initDurationMs: number;
  issues: string[];
}

// ============================================================================
// 1. GEOGRAPHICALLY ACCURATE 17-LOCATION POPULATION DISTRIBUTION (SUM = 600,000)
// ============================================================================

export const SETTLEMENT_POPULATION_PROFILES: SettlementPopulationProfile[] = [
  {
    settlementId: 'vice_bay_city',
    name: 'Vice Bay City',
    centerX: 0,
    centerZ: 14,
    radiusM: 920,
    totalAllocation: 148_000,
    permanentResidentTarget: 132_000,
    temporaryVisitorTarget: 16_000,
    densityClass: 'metropolis',
    dominantCategories: [
      'office_worker',
      'shopkeeper_owner',
      'restaurant_cafe',
      'police_security',
      'medical_emergency',
      'teacher_student',
      'driver_transit',
      'architect_engineer',
      'entertainment_hospitality',
      'tourist_visitor',
    ],
  },
  {
    settlementId: 'metrovale_city',
    name: 'Metrovale City',
    centerX: -2400,
    centerZ: -5400,
    radiusM: 860,
    totalAllocation: 132_000,
    permanentResidentTarget: 120_000,
    temporaryVisitorTarget: 12_000,
    densityClass: 'metropolis',
    dominantCategories: [
      'office_worker',
      'architect_engineer',
      'shopkeeper_owner',
      'restaurant_cafe',
      'medical_emergency',
      'police_security',
      'teacher_student',
      'driver_transit',
      'entertainment_hospitality',
    ],
  },
  {
    settlementId: 'sunridge_hills',
    name: 'Sunridge Hills',
    centerX: -13600,
    centerZ: 5400,
    radiusM: 720,
    totalAllocation: 72_000,
    permanentResidentTarget: 69_000,
    temporaryVisitorTarget: 3_000,
    densityClass: 'suburban',
    dominantCategories: [
      'office_worker',
      'teacher_student',
      'shopkeeper_owner',
      'medical_emergency',
      'restaurant_cafe',
      'driver_transit',
      'police_security',
    ],
  },
  {
    settlementId: 'ironridge_industrial',
    name: 'Ironridge Industrial Zone',
    centerX: -1100,
    centerZ: -3300,
    radiusM: 640,
    totalAllocation: 34_000,
    permanentResidentTarget: 32_500,
    temporaryVisitorTarget: 1_500,
    densityClass: 'industrial',
    dominantCategories: [
      'construction_industrial',
      'architect_engineer',
      'driver_transit',
      'police_security',
      'office_worker',
      'restaurant_cafe',
    ],
  },
  {
    settlementId: 'dreamland_entertainment',
    name: 'Dreamland Entertainment',
    centerX: -6600,
    centerZ: 4600,
    radiusM: 620,
    totalAllocation: 32_000,
    permanentResidentTarget: 18_000,
    temporaryVisitorTarget: 14_000,
    densityClass: 'resort_beach',
    dominantCategories: [
      'entertainment_hospitality',
      'tourist_visitor',
      'restaurant_cafe',
      'shopkeeper_owner',
      'police_security',
      'driver_transit',
    ],
  },
  {
    settlementId: 'port_royale_harbor',
    name: 'Port Royale Harbor',
    centerX: -100,
    centerZ: 7400,
    radiusM: 580,
    totalAllocation: 28_000,
    permanentResidentTarget: 22_000,
    temporaryVisitorTarget: 6_000,
    densityClass: 'transport_hub',
    dominantCategories: [
      'port_airport',
      'construction_industrial',
      'driver_transit',
      'police_security',
      'restaurant_cafe',
      'tourist_visitor',
    ],
  },
  {
    settlementId: 'riverview_town',
    name: 'Riverview Town',
    centerX: -17200,
    centerZ: -7050,
    radiusM: 560,
    totalAllocation: 26_000,
    permanentResidentTarget: 23_500,
    temporaryVisitorTarget: 2_500,
    densityClass: 'town',
    dominantCategories: [
      'teacher_student',
      'shopkeeper_owner',
      'medical_emergency',
      'restaurant_cafe',
      'office_worker',
      'police_security',
      'driver_transit',
    ],
  },
  {
    settlementId: 'urbanverse_airport',
    name: 'UrbanVerse International Airport',
    centerX: -17400,
    centerZ: -2400,
    radiusM: 680,
    totalAllocation: 22_000,
    permanentResidentTarget: 12_000,
    temporaryVisitorTarget: 10_000,
    densityClass: 'transport_hub',
    dominantCategories: [
      'port_airport',
      'driver_transit',
      'police_security',
      'tourist_visitor',
      'restaurant_cafe',
      'shopkeeper_owner',
    ],
  },
  {
    settlementId: 'oceanview_bay',
    name: 'Oceanview Bay',
    centerX: -19200,
    centerZ: 5200,
    radiusM: 520,
    totalAllocation: 20_000,
    permanentResidentTarget: 14_500,
    temporaryVisitorTarget: 5_500,
    densityClass: 'resort_beach',
    dominantCategories: [
      'entertainment_hospitality',
      'tourist_visitor',
      'restaurant_cafe',
      'shopkeeper_owner',
      'port_airport',
      'office_worker',
    ],
  },
  {
    settlementId: 'paradise_beach',
    name: 'Paradise Beach',
    centerX: -1550,
    centerZ: -7500,
    radiusM: 540,
    totalAllocation: 18_000,
    permanentResidentTarget: 10_500,
    temporaryVisitorTarget: 7_500,
    densityClass: 'resort_beach',
    dominantCategories: [
      'tourist_visitor',
      'entertainment_hospitality',
      'restaurant_cafe',
      'shopkeeper_owner',
      'medical_emergency',
    ],
  },
  {
    settlementId: 'silver_sands_beach',
    name: 'Silver Sands Beach',
    centerX: -10200,
    centerZ: 9600,
    radiusM: 480,
    totalAllocation: 15_000,
    permanentResidentTarget: 8_500,
    temporaryVisitorTarget: 6_500,
    densityClass: 'resort_beach',
    dominantCategories: [
      'tourist_visitor',
      'entertainment_hospitality',
      'restaurant_cafe',
      'shopkeeper_owner',
      'police_security',
    ],
  },
  {
    settlementId: 'greenfield_farms',
    name: 'Greenfield Farms',
    centerX: -3600,
    centerZ: 6600,
    radiusM: 640,
    totalAllocation: 14_000,
    permanentResidentTarget: 13_200,
    temporaryVisitorTarget: 800,
    densityClass: 'rural',
    dominantCategories: [
      'farmer_rural',
      'driver_transit',
      'shopkeeper_owner',
      'restaurant_cafe',
      'teacher_student',
    ],
  },
  {
    settlementId: 'zenith_lake',
    name: 'Zenith Lake',
    centerX: -10400,
    centerZ: -5350,
    radiusM: 480,
    totalAllocation: 12_000,
    permanentResidentTarget: 8_200,
    temporaryVisitorTarget: 3_800,
    densityClass: 'town',
    dominantCategories: [
      'architect_engineer',
      'tourist_visitor',
      'entertainment_hospitality',
      'restaurant_cafe',
      'farmer_rural',
    ],
  },
  {
    settlementId: 'eastern_frontier',
    name: 'Eastern Frontier',
    centerX: 420,
    centerZ: 3600,
    radiusM: 420,
    totalAllocation: 9_000,
    permanentResidentTarget: 7_800,
    temporaryVisitorTarget: 1_200,
    densityClass: 'rural',
    dominantCategories: [
      'police_security',
      'farmer_rural',
      'driver_transit',
      'construction_industrial',
      'shopkeeper_owner',
    ],
  },
  {
    settlementId: 'westridge_cliffs',
    name: 'Westridge Cliffs',
    centerX: -21400,
    centerZ: -800,
    radiusM: 420,
    totalAllocation: 7_000,
    permanentResidentTarget: 4_500,
    temporaryVisitorTarget: 2_500,
    densityClass: 'wilderness',
    dominantCategories: [
      'tourist_visitor',
      'entertainment_hospitality',
      'farmer_rural',
      'restaurant_cafe',
      'police_security',
    ],
  },
  {
    settlementId: 'evergreen_forest',
    name: 'Evergreen Forest',
    centerX: -6400,
    centerZ: -7200,
    radiusM: 520,
    totalAllocation: 6_000,
    permanentResidentTarget: 3_800,
    temporaryVisitorTarget: 2_200,
    densityClass: 'wilderness',
    dominantCategories: [
      'farmer_rural',
      'tourist_visitor',
      'police_security',
      'restaurant_cafe',
      'architect_engineer',
    ],
  },
  {
    settlementId: 'frostpeak_mountains',
    name: 'Frostpeak Mountains',
    centerX: -11400,
    centerZ: -8900,
    radiusM: 420,
    totalAllocation: 5_000,
    permanentResidentTarget: 2_800,
    temporaryVisitorTarget: 2_200,
    densityClass: 'wilderness',
    dominantCategories: [
      'tourist_visitor',
      'entertainment_hospitality',
      'medical_emergency',
      'architect_engineer',
      'restaurant_cafe',
    ],
  },
];

export const SETTLEMENT_PROFILE_BY_ID: Record<PopulationSettlementId, SettlementPopulationProfile> =
  SETTLEMENT_POPULATION_PROFILES.reduce((acc, p) => {
    acc[p.settlementId] = p;
    return acc;
  }, {} as Record<PopulationSettlementId, SettlementPopulationProfile>);

const SETTLEMENT_INDEX_BY_ID: Record<PopulationSettlementId, number> =
  SETTLEMENT_POPULATION_PROFILES.reduce((acc, p, idx) => {
    acc[p.settlementId] = idx;
    return acc;
  }, {} as Record<PopulationSettlementId, number>);

function hashU32(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

// ============================================================================
// 2. REALISTIC RESIDENTIAL & WORKPLACE FACILITY CATALOG (ESTABLISHED LOCATIONS)
// ============================================================================

function findDryOffset(cx: number, cz: number, ang: number, dist: number): { x: number; z: number } {
  // Keep Vice Bay offsets strictly inland (west of Ocean Drive shoreline)
  const effectiveAng =
    cx === 0 && cz === 14 ? Math.PI * 0.58 + (((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) * 0.42 : ang;
  let x = cx + Math.cos(effectiveAng) * dist;
  let z = cz + Math.sin(effectiveAng) * dist;
  if (!isPointOnIslandLand(x, z) || sampleWaterBodyAt(x, z).inWater) {
    x = cx + Math.cos(effectiveAng) * (dist * 0.35);
    z = cz + Math.sin(effectiveAng) * (dist * 0.35);
  }
  return { x: Number(x.toFixed(1)), z: Number(z.toFixed(1)) };
}

function buildResidentialAndWorkplaceRegistries(): {
  residences: ResidentialBuildingRecord[];
  workplaces: WorkplaceFacilityRecord[];
  residencesBySettlement: Map<PopulationSettlementId, number[]>;
  workplacesBySettlement: Map<PopulationSettlementId, number[]>;
} {
  const residences: ResidentialBuildingRecord[] = [];
  const workplaces: WorkplaceFacilityRecord[] = [];
  const residencesBySettlement = new Map<PopulationSettlementId, number[]>();
  const workplacesBySettlement = new Map<PopulationSettlementId, number[]>();

  const resBlueprintByDensity: Record<
    SettlementPopulationProfile['densityClass'],
    Array<{ suffix: string; kind: ResidenceBuildingKind; units: number }>
  > = {
    metropolis: [
      { suffix: 'Grand Residence Tower A', kind: 'apartment_tower', units: 420 },
      { suffix: 'Skyline Suites Tower B', kind: 'apartment_tower', units: 380 },
      { suffix: 'Harbourview Lofts', kind: 'midrise_apartments', units: 210 },
      { suffix: 'Central Gardens Apartments', kind: 'midrise_apartments', units: 240 },
      { suffix: 'Terrace Townhomes', kind: 'independent_house', units: 90 },
      { suffix: 'Grand Metropolitan Hotel', kind: 'hotel_accommodation', units: 260 },
    ],
    suburban: [
      { suffix: 'Maple Terrace Homes', kind: 'independent_house', units: 160 },
      { suffix: 'Oakwood Family Villas', kind: 'independent_house', units: 150 },
      { suffix: 'Hillside Garden Apartments', kind: 'midrise_apartments', units: 220 },
      { suffix: 'Crestview Residences', kind: 'independent_house', units: 140 },
      { suffix: 'Sunridge Inn', kind: 'hotel_accommodation', units: 80 },
    ],
    industrial: [
      { suffix: 'Workforce Quarter Block A', kind: 'midrise_apartments', units: 200 },
      { suffix: 'Foundry Row Flats', kind: 'midrise_apartments', units: 180 },
      { suffix: 'Railside Crew Lodgings', kind: 'hotel_accommodation', units: 90 },
    ],
    resort_beach: [
      { suffix: 'Grand Oceanfront Resort Hotel', kind: 'hotel_accommodation', units: 320 },
      { suffix: 'Coastal Breeze Villas', kind: 'coastal_villa', units: 120 },
      { suffix: 'Lagoon Terrace Apartments', kind: 'midrise_apartments', units: 160 },
      { suffix: 'Boardwalk Boutique Suites', kind: 'hotel_accommodation', units: 180 },
    ],
    town: [
      { suffix: 'High Street Flats', kind: 'midrise_apartments', units: 150 },
      { suffix: 'Riverside Cottages', kind: 'independent_house', units: 120 },
      { suffix: 'Town Square Residences', kind: 'independent_house', units: 110 },
      { suffix: 'Heritage Town Inn', kind: 'hotel_accommodation', units: 95 },
    ],
    transport_hub: [
      { suffix: 'Crew & Staff Apartments', kind: 'midrise_apartments', units: 180 },
      { suffix: 'Transit Gateway Hotel', kind: 'hotel_accommodation', units: 280 },
      { suffix: 'Quayside Residences', kind: 'midrise_apartments', units: 140 },
    ],
    rural: [
      { suffix: 'Valley Homesteads North', kind: 'rural_farmhouse', units: 95 },
      { suffix: 'Orchard Lane Farmhouses', kind: 'rural_farmhouse', units: 85 },
      { suffix: 'Village Green Cottages', kind: 'independent_house', units: 75 },
      { suffix: 'Countryside Guesthouse', kind: 'hotel_accommodation', units: 45 },
    ],
    wilderness: [
      { suffix: 'Ranger & Village Cabins', kind: 'mountain_lodge', units: 65 },
      { suffix: 'Scenic Ridge Lodge', kind: 'hotel_accommodation', units: 110 },
      { suffix: 'Outpost Cottages', kind: 'independent_house', units: 55 },
    ],
  };

  const workTemplates: Array<{
    suffix: string;
    kind: WorkplaceFacilityKind;
    allowedCategories: NPCOccupationCategory[];
    densities: SettlementPopulationProfile['densityClass'][];
    visitorShare: number;
  }> = [
    {
      suffix: 'Corporate & Civic Offices',
      kind: 'office_tower',
      allowedCategories: ['office_worker', 'architect_engineer'],
      densities: ['metropolis', 'suburban', 'town', 'industrial', 'transport_hub'],
      visitorShare: 0.08,
    },
    {
      suffix: 'Shopping Galleria & Market',
      kind: 'retail_shop',
      allowedCategories: ['shopkeeper_owner', 'office_worker'],
      densities: ['metropolis', 'suburban', 'resort_beach', 'town', 'transport_hub', 'rural', 'wilderness'],
      visitorShare: 0.25,
    },
    {
      suffix: 'Bistro, Dining & Café Quarter',
      kind: 'restaurant_cafe',
      allowedCategories: ['restaurant_cafe', 'entertainment_hospitality'],
      densities: ['metropolis', 'suburban', 'industrial', 'resort_beach', 'town', 'transport_hub', 'rural', 'wilderness'],
      visitorShare: 0.3,
    },
    {
      suffix: 'Police & Civic Security Precinct',
      kind: 'police_security_hq',
      allowedCategories: ['police_security'],
      densities: ['metropolis', 'suburban', 'industrial', 'resort_beach', 'town', 'transport_hub', 'rural', 'wilderness'],
      visitorShare: 0.02,
    },
    {
      suffix: 'General Hospital & Medical Clinic',
      kind: 'hospital_clinic',
      allowedCategories: ['medical_emergency'],
      densities: ['metropolis', 'suburban', 'town', 'resort_beach', 'wilderness'],
      visitorShare: 0.05,
    },
    {
      suffix: 'Academy, School & Campus',
      kind: 'school_college',
      allowedCategories: ['teacher_student'],
      densities: ['metropolis', 'suburban', 'town', 'rural'],
      visitorShare: 0.04,
    },
    {
      suffix: 'Industrial Works & Construction Yard',
      kind: 'construction_industrial',
      allowedCategories: ['construction_industrial', 'architect_engineer'],
      densities: ['metropolis', 'industrial', 'transport_hub', 'rural'],
      visitorShare: 0.01,
    },
    {
      suffix: 'Public Transit & Mobility Terminal',
      kind: 'transit_depot',
      allowedCategories: ['driver_transit', 'port_airport'],
      densities: ['metropolis', 'suburban', 'industrial', 'resort_beach', 'town', 'transport_hub', 'rural', 'wilderness'],
      visitorShare: 0.16,
    },
    {
      suffix: 'Agricultural Co-Op & Timber Preserve',
      kind: 'agricultural_farm',
      allowedCategories: ['farmer_rural'],
      densities: ['rural', 'wilderness', 'town'],
      visitorShare: 0.08,
    },
    {
      suffix: 'Aviation / Maritime Operations Terminal',
      kind: 'airport_terminal',
      allowedCategories: ['port_airport', 'driver_transit', 'police_security'],
      densities: ['transport_hub', 'resort_beach'],
      visitorShare: 0.28,
    },
    {
      suffix: 'Entertainment Promenade & Resort Plaza',
      kind: 'entertainment_venue',
      allowedCategories: ['entertainment_hospitality', 'tourist_visitor', 'restaurant_cafe'],
      densities: ['metropolis', 'resort_beach', 'town', 'wilderness'],
      visitorShare: 0.42,
    },
  ];

  for (const profile of SETTLEMENT_POPULATION_PROFILES) {
    const resList: number[] = [];
    const workList: number[] = [];

    const blueprint = resBlueprintByDensity[profile.densityClass];
    const totalResUnits = blueprint.reduce((acc, b) => acc + b.units, 0);

    blueprint.forEach((b, idx) => {
      const ang = (idx / blueprint.length) * Math.PI * 2 + 0.3;
      const dist = Math.min(profile.radiusM * 0.72, 95 + idx * 62);
      const pos = findDryOffset(profile.centerX, profile.centerZ, ang, dist);
      const maxResidents = Math.max(
        100,
        Math.ceil((profile.totalAllocation * (b.units / totalResUnits)) * 1.15)
      );
      const id = `res_${profile.settlementId}_${idx + 1}`;
      resList.push(residences.length);
      residences.push({
        id,
        name: `${profile.name} ${b.suffix}`,
        settlementId: profile.settlementId,
        kind: b.kind,
        x: pos.x,
        z: pos.z,
        entranceX: Number((pos.x + 6).toFixed(1)),
        entranceZ: Number((pos.z + 4).toFixed(1)),
        unitCapacity: b.units,
        maxResidents,
        assignedResidents: 0,
        householdCount: 0,
      });
    });

    const matchedWork = workTemplates.filter((w) => w.densities.includes(profile.densityClass));
    matchedWork.forEach((w, idx) => {
      const ang = (idx / matchedWork.length) * Math.PI * 2 + 0.85;
      const dist = Math.min(profile.radiusM * 0.65, 70 + idx * 48);
      const pos = findDryOffset(profile.centerX, profile.centerZ, ang, dist);
      const kind: WorkplaceFacilityKind =
        w.kind === 'airport_terminal' && profile.settlementId === 'port_royale_harbor'
          ? 'harbor_port'
          : w.kind;
      const id = `work_${profile.settlementId}_${kind}_${idx + 1}`;
      workList.push(workplaces.length);
      workplaces.push({
        id,
        name: `${profile.name} ${w.suffix}`,
        settlementId: profile.settlementId,
        kind,
        allowedCategories: w.allowedCategories,
        x: pos.x,
        z: pos.z,
        entranceX: Number((pos.x - 5).toFixed(1)),
        entranceZ: Number((pos.z + 5).toFixed(1)),
        workforceCapacity: Math.max(250, Math.ceil((profile.permanentResidentTarget / matchedWork.length) * 1.35)),
        assignedWorkers: 0,
        visitorCapacity: Math.max(120, Math.ceil(profile.temporaryVisitorTarget * Math.max(0.15, w.visitorShare) * 2.2)),
        assignedVisitors: 0,
      });
    });

    residencesBySettlement.set(profile.settlementId, resList);
    workplacesBySettlement.set(profile.settlementId, workList);
  }

  return { residences, workplaces, residencesBySettlement, workplacesBySettlement };
}

// ============================================================================
// 3. 600,000-IDENTITY MATERIALIZED POPULATION DATABASE & SPATIAL STREAMER
// ============================================================================

const FIRST_NAMES_F = [
  'Nadia', 'Claire', 'Sienna', 'Yuki', 'Camila', 'Zara', 'Mina', 'Bianca',
  'Noor', 'Iris', 'Freya', 'Simone', 'Talia', 'Amina', 'Maren', 'Anya',
  'Elena', 'Lucia', 'Maya', 'Sofia', 'Priya', 'Leila', 'Hana', 'Naomi',
];
const FIRST_NAMES_M = [
  'Liam', 'Noah', 'Mateo', 'Kenji', 'Tariq', 'Rohan', 'Soren', 'Devon',
  'Caleb', 'Omar', 'Julian', 'Henrik', 'Gabriel', 'Isaac', 'Elias', 'Hugo',
  'Adrian', 'Marcus', 'Daniel', 'Victor', 'Samir', 'Lucas', 'Owen', 'Kieran',
];
const LAST_NAMES_POOL = [
  'Alvarez', 'Sato', 'Kowalska', 'Benson', 'Okafor', 'Mercer', 'Lindqvist', 'Hassan',
  'Ferreira', 'Choi', 'Keller', 'Montoya', 'Diallo', 'Nakamura', 'Vargas', 'Bhatia',
  'Moreau', 'Novak', 'Delgado', 'Gallagher', 'Reeves', 'Yamamoto', 'Bennett', 'Singh',
  'Weber', 'Santos', 'Mendoza', 'Kimura', 'Reyes', 'Costa', 'Tanaka', 'Hayes',
];

const NATURAL_SKIN_TONES = [
  0xf6d5be, 0xefc2a2, 0xe2ae84, 0xd49664, 0xc6824e, 0xa8693b, 0x8a5128, 0x67391c,
];
const NATURAL_HAIR_COLORS = [
  0x0f172a, 0x1e1b4b, 0x3b2314, 0x5c3a21, 0x854d0e, 0xa16207, 0xb45309, 0x94a3b8,
];
const FACE_SHAPES_ALL = Object.keys(FACE_SHAPE_PRESETS) as FaceShapeId[];
const HAIR_STYLES_ALL = HAIR_STYLE_LIBRARY.map((h) => h.id);
const FACIAL_HAIR_ALL: FacialHairId[] = ['none', 'light_stubble', 'trimmed_beard', 'mustache'];

const ROLE_TO_CODE: Record<PopulationRoleKind, number> = {
  permanent_resident: 0,
  commuter_worker: 1,
  temporary_visitor: 2,
};
const CODE_TO_ROLE: PopulationRoleKind[] = [
  'permanent_resident',
  'commuter_worker',
  'temporary_visitor',
];

const COMM_STYLES: CompactNpcIdentityRecord['communicationStyle'][] = [
  'friendly',
  'formal',
  'concise',
  'warm',
  'analytical',
];
const SOCIAL_PREFS: CompactNpcIdentityRecord['socialPreference'][] = [
  'extroverted',
  'balanced',
  'reserved',
];
const PERSONALITY_LABELS = [
  'Friendly & patient',
  'Quiet & observant',
  'Social & confident',
  'Reserved & professional',
  'Curious & helpful',
  'Serious & analytical',
  'Warm & humorous',
  'Focused & impatient',
];

export class WorldPopulation600kDatabase {
  public readonly capacity: number;
  public readonly residences: ResidentialBuildingRecord[];
  public readonly workplaces: WorkplaceFacilityRecord[];
  public readonly residencesBySettlement: Map<PopulationSettlementId, number[]>;
  public readonly workplacesBySettlement: Map<PopulationSettlementId, number[]>;

  // Separated Struct-of-Arrays (SOA) layers (~44 bytes/NPC -> ~26.4 MB for 600,000 identities)
  // 1) Location & Assignment Data
  public readonly settlementIdx: Uint8Array;
  public readonly originSettlementIdx: Uint8Array;
  public readonly roleCode: Uint8Array; // 0=permanent_resident, 1=commuter_worker, 2=temporary_visitor
  public readonly residenceIdx: Uint16Array; // index into residences (0xFFFF = none)
  public readonly workplaceIdx: Uint16Array; // index into workplaces (0xFFFF = none)
  public readonly householdNum: Uint32Array; // 0 = temporary visitor / solo

  // 2) Appearance & Profession Identity Data (Phase 36 references)
  public readonly templateIdx: Uint8Array; // 0..99 into NPC_100_PROFESSION_TEMPLATES
  public readonly appearanceSeed: Uint16Array;
  public readonly personalitySeed: Uint8Array;

  // 3) Spatial Position & Simulation State
  public readonly posX: Float32Array;
  public readonly posZ: Float32Array;
  public readonly activityCode: Uint8Array; // Phase 38 activity enum
  public readonly scheduleProfileIdx: Uint8Array; // Phase 38 shift/schedule index
  public readonly lodTierCode: Uint8Array; // 0=near, 1=medium, 2=far, 3=very_far

  // 4) CSR Spatial Hash Index (O(1) nearby queries across 66km × 68km island)
  public readonly cellSizeM = POPULATION_SPATIAL_CELL_M;
  public readonly gridCols: number;
  public readonly gridRows: number;
  public readonly cellOffsets: Int32Array;
  public readonly cellIndices: Int32Array;
  private readonly cellCounts: Int32Array;
  private readonly npcCellKey: Int32Array;

  // 5) Sparse Persistent Overrides (ONLY modified/interacted records are persisted)
  private readonly persistentDeltas = new Map<number, PopulationPersistentDelta>();

  // 6) Active Streamed Set Tracking
  private readonly streamedNear = new Set<number>();
  private readonly streamedMedium = new Set<number>();
  private readonly streamedFar = new Set<number>();
  public readonly initDurationMs: number;

  constructor(capacity = WORLD_POPULATION_CAPACITY) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.capacity = Math.max(17, Math.floor(capacity));

    const registries = buildResidentialAndWorkplaceRegistries();
    this.residences = registries.residences;
    this.workplaces = registries.workplaces;
    this.residencesBySettlement = registries.residencesBySettlement;
    this.workplacesBySettlement = registries.workplacesBySettlement;

    // Allocate separated SOA arrays
    this.settlementIdx = new Uint8Array(this.capacity);
    this.originSettlementIdx = new Uint8Array(this.capacity);
    this.roleCode = new Uint8Array(this.capacity);
    this.residenceIdx = new Uint16Array(this.capacity);
    this.workplaceIdx = new Uint16Array(this.capacity);
    this.householdNum = new Uint32Array(this.capacity);

    this.templateIdx = new Uint8Array(this.capacity);
    this.appearanceSeed = new Uint16Array(this.capacity);
    this.personalitySeed = new Uint8Array(this.capacity);

    this.posX = new Float32Array(this.capacity);
    this.posZ = new Float32Array(this.capacity);
    this.activityCode = new Uint8Array(this.capacity);
    this.scheduleProfileIdx = new Uint8Array(this.capacity);
    this.lodTierCode = new Uint8Array(this.capacity);
    this.lodTierCode.fill(3);

    this.gridCols = Math.ceil(ISLAND_WORLD_BOUNDS.widthMeters / this.cellSizeM);
    this.gridRows = Math.ceil(ISLAND_WORLD_BOUNDS.depthMeters / this.cellSizeM);
    const numCells = this.gridCols * this.gridRows;

    this.cellCounts = new Int32Array(numCells);
    this.cellOffsets = new Int32Array(numCells + 1);
    this.cellIndices = new Int32Array(this.capacity);
    this.npcCellKey = new Int32Array(this.capacity);

    this.materializePopulationRecords();
    this.rebuildSpatialIndex();

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.initDurationMs = Number((t1 - t0).toFixed(2));
  }

  private worldToCell(x: number, z: number): number {
    const col = Math.max(
      0,
      Math.min(this.gridCols - 1, Math.floor((x - ISLAND_WORLD_BOUNDS.minX) / this.cellSizeM))
    );
    const row = Math.max(
      0,
      Math.min(this.gridRows - 1, Math.floor((z - ISLAND_WORLD_BOUNDS.minZ) / this.cellSizeM))
    );
    return row * this.gridCols + col;
  }

  private materializePopulationRecords(): void {
    // Pre-index Phase 36 templates by category for fast O(1) profession lookup
    const templatesByCat = new Map<NPCOccupationCategory, number[]>();
    for (let i = 0; i < NPC_100_PROFESSION_TEMPLATES.length; i++) {
      const cat = NPC_100_PROFESSION_TEMPLATES[i].category;
      const arr = templatesByCat.get(cat) ?? [];
      arr.push(i);
      templatesByCat.set(cat, arr);
    }

    // Scale settlement allocations cleanly if a smaller test capacity is requested
    const totalTarget = SETTLEMENT_POPULATION_PROFILES.reduce((acc, p) => acc + p.totalAllocation, 0);
    const settlementCounts = SETTLEMENT_POPULATION_PROFILES.map((p) =>
      Math.max(1, Math.floor((p.totalAllocation / totalTarget) * this.capacity))
    );
    const assignedSum = settlementCounts.reduce((a, b) => a + b, 0);
    settlementCounts[0] += this.capacity - assignedSum;

    let cursor = 0;
    let nextHouseholdId = 1;

    for (let sIdx = 0; sIdx < SETTLEMENT_POPULATION_PROFILES.length; sIdx++) {
      const profile = SETTLEMENT_POPULATION_PROFILES[sIdx];
      const countForSettlement = settlementCounts[sIdx];
      const visitorRatio = profile.temporaryVisitorTarget / profile.totalAllocation;
      const visitorCount = Math.floor(countForSettlement * visitorRatio);
      const permanentCount = countForSettlement - visitorCount;

      const resIndices = this.residencesBySettlement.get(profile.settlementId) ?? [0];
      const workIndices = this.workplacesBySettlement.get(profile.settlementId) ?? [0];
      const hotelResIndices = resIndices.filter((ri) => this.residences[ri].kind === 'hotel_accommodation');
      const permanentResIndices = resIndices.filter((ri) => this.residences[ri].kind !== 'hotel_accommodation');
      const activePermRes = permanentResIndices.length > 0 ? permanentResIndices : resIndices;
      const activeHotelRes = hotelResIndices.length > 0 ? hotelResIndices : resIndices;

      // Group permanent residents into households (1..4 members per household)
      let membersLeftInHousehold = 0;
      let currentHousehold = 0;
      let currentHouseholdResIdx = activePermRes[0];

      for (let local = 0; local < countForSettlement; local++) {
        const i = cursor++;
        const hA = hashU32(i * 73 + 19);
        const hB = hashU32(i * 197 + 41);

        const isVisitor = local >= permanentCount;
        this.settlementIdx[i] = sIdx;

        // First 100 indices preserve canonical 1:1 mapping to UNIQUE_100_NPC_REGISTRY templates
        if (i < NPC_100_PROFESSION_TEMPLATES.length) {
          const rec = UNIQUE_100_NPC_REGISTRY[i];
          const canonicalSIdx =
            SETTLEMENT_INDEX_BY_ID[rec.settlementId as PopulationSettlementId] ?? sIdx;
          const canonProfile = SETTLEMENT_POPULATION_PROFILES[canonicalSIdx];
          const canonResList = this.residencesBySettlement.get(canonProfile.settlementId) ?? activePermRes;
          const canonWorkList = this.workplacesBySettlement.get(canonProfile.settlementId) ?? workIndices;
          const rIdx = canonResList[i % canonResList.length];
          const wIdx = canonWorkList[i % canonWorkList.length];

          this.settlementIdx[i] = canonicalSIdx;
          this.originSettlementIdx[i] = canonicalSIdx;
          this.roleCode[i] = ROLE_TO_CODE.permanent_resident;
          this.residenceIdx[i] = rIdx;
          this.workplaceIdx[i] = wIdx;
          this.householdNum[i] = nextHouseholdId++;
          this.templateIdx[i] = i;
          this.appearanceSeed[i] = hA & 0xffff;
          this.personalitySeed[i] = hB & 0xff;
          this.scheduleProfileIdx[i] = i % 8;

          const res = this.residences[rIdx];
          res.assignedResidents++;
          res.householdCount++;
          const work = this.workplaces[wIdx];
          work.assignedWorkers++;

          this.posX[i] = work.entranceX + ((hA & 15) - 7.5) * 0.8;
          this.posZ[i] = work.entranceZ + (((hA >>> 4) & 15) - 7.5) * 0.8;
          continue;
        }

        if (isVisitor) {
          // Temporary Visitor: explicitly NOT counted as permanent resident; has distinct origin & destination venue
          const originIdx = (sIdx + 1 + (hA % (SETTLEMENT_POPULATION_PROFILES.length - 1))) % SETTLEMENT_POPULATION_PROFILES.length;
          const hotelIdx = activeHotelRes[(hA >>> 4) % activeHotelRes.length];
          const destWorkIdx = workIndices[(hB >>> 3) % workIndices.length];
          const touristTpls = templatesByCat.get('tourist_visitor') ?? [0];
          const tplIndex = touristTpls[(hA >>> 8) % touristTpls.length];

          this.originSettlementIdx[i] = originIdx;
          this.roleCode[i] = ROLE_TO_CODE.temporary_visitor;
          this.residenceIdx[i] = hotelIdx; // hotel/accommodation stay
          this.workplaceIdx[i] = destWorkIdx; // tourist destination venue
          this.householdNum[i] = 0; // not permanent household
          this.templateIdx[i] = tplIndex;
          this.appearanceSeed[i] = hA & 0xffff;
          this.personalitySeed[i] = hB & 0xff;
          this.scheduleProfileIdx[i] = 6; // tourist schedule profile

          const destFacility = this.workplaces[destWorkIdx];
          destFacility.assignedVisitors++;

          const spreadAng = ((hB >>> 8) & 0xff) * 0.024543;
          const spreadDist = 4 + (((hB >>> 16) & 0xff) / 255) * 34;
          this.posX[i] = destFacility.entranceX + Math.cos(spreadAng) * spreadDist;
          this.posZ[i] = destFacility.entranceZ + Math.sin(spreadAng) * spreadDist;
        } else {
          // Permanent Resident (or Cross-Settlement Commuter Resident)
          if (membersLeftInHousehold <= 0) {
            currentHousehold = nextHouseholdId++;
            membersLeftInHousehold = 1 + ((hA >>> 2) % 4); // 1..4 household size
            currentHouseholdResIdx = activePermRes[(hA >>> 6) % activePermRes.length];
            this.residences[currentHouseholdResIdx].householdCount++;
          }
          membersLeftInHousehold--;

          const isCommuter = (hB & 7) === 0; // ~12.5% commute to an adjacent major job center
          const workSettlementIdx = isCommuter
            ? (hB >>> 3) % 4 // Vice Bay, Metrovale, Sunridge, or Ironridge
            : sIdx;
          const workSettlementId = SETTLEMENT_POPULATION_PROFILES[workSettlementIdx].settlementId;
          const targetWorkList = this.workplacesBySettlement.get(workSettlementId) ?? workIndices;
          const chosenWorkIdx = targetWorkList[(hB >>> 6) % targetWorkList.length];
          const workFacility = this.workplaces[chosenWorkIdx];

          // Pick profession template that genuinely matches the assigned workplace facility!
          const allowedCats = workFacility.allowedCategories;
          const chosenCat = allowedCats[(hA >>> 10) % allowedCats.length];
          const catTpls = templatesByCat.get(chosenCat) ?? [0];
          const tplIndex = catTpls[(hA >>> 14) % catTpls.length];

          this.originSettlementIdx[i] = sIdx;
          this.roleCode[i] = isCommuter ? ROLE_TO_CODE.commuter_worker : ROLE_TO_CODE.permanent_resident;
          this.residenceIdx[i] = currentHouseholdResIdx;
          this.workplaceIdx[i] = chosenWorkIdx;
          this.householdNum[i] = currentHousehold;
          this.templateIdx[i] = tplIndex;
          this.appearanceSeed[i] = hA & 0xffff;
          this.personalitySeed[i] = hB & 0xff;
          this.scheduleProfileIdx[i] = (hB >>> 14) % 6;

          const res = this.residences[currentHouseholdResIdx];
          res.assignedResidents++;
          workFacility.assignedWorkers++;

          const spreadAng = ((hA >>> 18) & 0xff) * 0.024543;
          const spreadDist = 4 + (((hB >>> 18) & 0xff) / 255) * 42;
          // Initial placement near residence/workplace neighborhood
          const useWork = (hB & 1) === 0;
          const ax = useWork ? workFacility.entranceX : res.entranceX;
          const az = useWork ? workFacility.entranceZ : res.entranceZ;
          this.posX[i] = ax + Math.cos(spreadAng) * spreadDist;
          this.posZ[i] = az + Math.sin(spreadAng) * spreadDist;
        }
      }
    }
  }

  public rebuildSpatialIndex(): void {
    this.cellCounts.fill(0);
    for (let i = 0; i < this.capacity; i++) {
      const ck = this.worldToCell(this.posX[i], this.posZ[i]);
      this.npcCellKey[i] = ck;
      this.cellCounts[ck]++;
    }
    let offset = 0;
    const numCells = this.cellCounts.length;
    for (let c = 0; c < numCells; c++) {
      this.cellOffsets[c] = offset;
      offset += this.cellCounts[c];
    }
    this.cellOffsets[numCells] = offset;

    this.cellCounts.fill(0);
    for (let i = 0; i < this.capacity; i++) {
      const ck = this.npcCellKey[i];
      const w = this.cellOffsets[ck] + this.cellCounts[ck];
      this.cellIndices[w] = i;
      this.cellCounts[ck]++;
    }
  }

  public getNpcId(npcIndex: number): string {
    const safe = Math.max(0, Math.min(this.capacity - 1, Math.floor(npcIndex)));
    if (safe < UNIQUE_100_NPC_REGISTRY.length) {
      return UNIQUE_100_NPC_REGISTRY[safe].id;
    }
    return `uv_npc_${String(safe).padStart(6, '0')}`;
  }

  /**
   * Deterministically hydrates full Phase 36 identity, appearance, home, workplace,
   * and visitor metadata for any of the 600,000 NPC indices.
   */
  public hydrateFullIdentity(npcIndex: number): FullWorldNpcIdentity {
    const idx = Math.max(0, Math.min(this.capacity - 1, Math.floor(npcIndex)));
    const tpl: NpcProfessionDesignTemplate =
      NPC_100_PROFESSION_TEMPLATES[this.templateIdx[idx] % NPC_100_PROFESSION_TEMPLATES.length];
    const settlement = SETTLEMENT_POPULATION_PROFILES[this.settlementIdx[idx]];
    const originSettlement = SETTLEMENT_POPULATION_PROFILES[this.originSettlementIdx[idx]];
    const roleKind = CODE_TO_ROLE[this.roleCode[idx]] ?? 'permanent_resident';
    const isTemporaryVisitor = roleKind === 'temporary_visitor';

    const res = this.residences[this.residenceIdx[idx]] ?? null;
    const work = this.workplaces[this.workplaceIdx[idx]] ?? null;

    const h1 = hashU32(idx * 73 + 19);
    const h2 = hashU32(idx * 197 + 41);
    const gender: 'male' | 'female' =
      idx < UNIQUE_100_NPC_REGISTRY.length
        ? UNIQUE_100_NPC_REGISTRY[idx].gender
        : (h2 & 1) === 0
        ? 'female'
        : 'male';

    const displayName =
      idx < UNIQUE_100_NPC_REGISTRY.length
        ? UNIQUE_100_NPC_REGISTRY[idx].name
        : `${
            gender === 'female'
              ? FIRST_NAMES_F[(h1 >>> 4) % FIRST_NAMES_F.length]
              : FIRST_NAMES_M[(h1 >>> 4) % FIRST_NAMES_M.length]
          } ${LAST_NAMES_POOL[(h2 >>> 5) % LAST_NAMES_POOL.length]}`;

    const age =
      idx < UNIQUE_100_NPC_REGISTRY.length
        ? UNIQUE_100_NPC_REGISTRY[idx].age
        : 18 + ((h1 >>> 12) % 52);

    // Regional weather/climate clothing adaptation
    let clothingKind: ClothingGarmentKind = tpl.clothingKind;
    if (settlement.settlementId === 'frostpeak_mountains' && tpl.clothingCategory === 'everyday') {
      clothingKind = 'winter_coat';
    } else if (
      (settlement.settlementId === 'paradise_beach' || settlement.settlementId === 'silver_sands_beach') &&
      tpl.clothingCategory === 'everyday'
    ) {
      clothingKind = 'beachwear';
    } else if (settlement.settlementId === 'evergreen_forest' && tpl.clothingCategory === 'everyday') {
      clothingKind = 'hiking_gear';
    }

    const cloth = CLOTHING_CATALOG[clothingKind];
    const skinToneHex = NATURAL_SKIN_TONES[(h1 >>> 16) % NATURAL_SKIN_TONES.length];
    const hairColorHex =
      age >= 58 ? 0x94a3b8 : NATURAL_HAIR_COLORS[(h2 >>> 12) % (NATURAL_HAIR_COLORS.length - 1)];
    const hairStyle: HairStyleId = HAIR_STYLES_ALL[(h1 >>> 20) % HAIR_STYLES_ALL.length];
    const facialHair: FacialHairId =
      gender === 'female' ? 'none' : FACIAL_HAIR_ALL[(h2 >>> 18) % FACIAL_HAIR_ALL.length];
    const faceShape: FaceShapeId = FACE_SHAPES_ALL[(h2 >>> 22) % FACE_SHAPES_ALL.length];

    const lodCode = this.lodTierCode[idx];
    const simulationState: CompactNpcIdentityRecord['simulationState'] =
      lodCode === 0
        ? 'active_near'
        : lodCode === 1
        ? 'active_medium'
        : lodCode === 2
        ? 'background_far'
        : 'statistical_only';

    const compact: CompactNpcIdentityRecord = {
      numericId: idx,
      id: this.getNpcId(idx),
      displayName,
      templateIndex: tpl.templateIndex,
      templateId: tpl.templateId,
      category: tpl.category,
      profession: tpl.professionTitle,
      age,
      gender,
      homeSettlementId: isTemporaryVisitor ? originSettlement.settlementId : settlement.settlementId,
      workSettlementId: work ? work.settlementId : settlement.settlementId,
      faceShape,
      skinToneHex,
      hairStyle,
      hairColorHex,
      facialHair,
      clothingKind,
      upperColorHex: cloth.defaultUpperHex,
      lowerColorHex: cloth.defaultLowerHex,
      personalityTrait: PERSONALITY_LABELS[this.personalitySeed[idx] % PERSONALITY_LABELS.length],
      communicationStyle: COMM_STYLES[(h2 >>> 2) % COMM_STYLES.length],
      socialPreference: SOCIAL_PREFS[(h2 >>> 10) % SOCIAL_PREFS.length],
      simulationState,
      isPreservedStoryCharacter: false,
    };

    const appearance = buildAppearanceFromIdentity(compact);
    return {
      ...compact,
      roleKind,
      isTemporaryVisitor,
      householdId: this.householdNum[idx] > 0 ? `hh_${String(this.householdNum[idx]).padStart(6, '0')}` : null,
      residenceBuildingId: res ? res.id : null,
      residenceBuildingName: res ? res.name : null,
      workplaceFacilityId: work ? work.id : null,
      workplaceFacilityName: work ? work.name : null,
      originSettlementId: originSettlement.settlementId,
      destinationFacilityId: isTemporaryVisitor && work ? work.id : null,
      homePos: res ? { x: res.entranceX, z: res.entranceZ } : { x: settlement.centerX, z: settlement.centerZ },
      workPos: work ? { x: work.entranceX, z: work.entranceZ } : { x: settlement.centerX, z: settlement.centerZ },
      currentPos: { x: this.posX[idx], z: this.posZ[idx] },
      appearance,
    };
  }

  /**
   * O(1)-cell spatial radius query using the CSR grid (never scans all 600,000 records).
   */
  public queryRadius(
    centerX: number,
    centerZ: number,
    radiusMeters: number,
    maxResults = 96
  ): PopulationSpatialQueryHit[] {
    const rSq = radiusMeters * radiusMeters;
    const minCol = Math.max(
      0,
      Math.floor((centerX - radiusMeters - ISLAND_WORLD_BOUNDS.minX) / this.cellSizeM)
    );
    const maxCol = Math.min(
      this.gridCols - 1,
      Math.floor((centerX + radiusMeters - ISLAND_WORLD_BOUNDS.minX) / this.cellSizeM)
    );
    const minRow = Math.max(
      0,
      Math.floor((centerZ - radiusMeters - ISLAND_WORLD_BOUNDS.minZ) / this.cellSizeM)
    );
    const maxRow = Math.min(
      this.gridRows - 1,
      Math.floor((centerZ + radiusMeters - ISLAND_WORLD_BOUNDS.minZ) / this.cellSizeM)
    );

    const hits: PopulationSpatialQueryHit[] = [];

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const ck = row * this.gridCols + col;
        const start = this.cellOffsets[ck];
        const end = this.cellOffsets[ck + 1];
        const cellLen = end - start;
        if (cellLen === 0) continue;

        // Deterministic stride on ultra-dense downtown blocks so query stays sub-millisecond
        const stride = cellLen > maxResults * 4 ? Math.ceil(cellLen / (maxResults * 2)) : 1;
        for (let off = 0; off < cellLen; off += stride) {
          const idx = this.cellIndices[start + off];
          const dx = this.posX[idx] - centerX;
          const dz = this.posZ[idx] - centerZ;
          const dSq = dx * dx + dz * dz;
          if (dSq <= rSq) {
            const dist = Math.sqrt(dSq);
            hits.push({
              npcIndex: idx,
              npcId: this.getNpcId(idx),
              settlementId: SETTLEMENT_POPULATION_PROFILES[this.settlementIdx[idx]].settlementId,
              roleKind: CODE_TO_ROLE[this.roleCode[idx]] ?? 'permanent_resident',
              templateIndex: this.templateIdx[idx],
              x: this.posX[idx],
              z: this.posZ[idx],
              distSq: dSq,
              lodTier: resolveNpcCharacterLodTier(dist),
            });
          }
        }
      }
    }

    hits.sort((a, b) => a.distSq - b.distSq);
    if (hits.length > maxResults) hits.length = maxResults;
    return hits;
  }

  /**
   * Spatial population streamer: loads near/medium/far active NPCs around the camera/player
   * and cleanly unloads NPCs that move beyond 240m.
   */
  public updateStreamingWindow(
    playerX: number,
    playerZ: number,
    maxNear = 12,
    maxMedium = 24,
    maxFar = 48
  ): {
    loadedNear: number[];
    loadedMedium: number[];
    loadedFar: number[];
    unloadedCount: number;
    queryDurationMs: number;
  } {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const hits = this.queryRadius(playerX, playerZ, 240, maxNear + maxMedium + maxFar);

    const nextNear = new Set<number>();
    const nextMedium = new Set<number>();
    const nextFar = new Set<number>();

    for (const h of hits) {
      if (h.lodTier === 'near' && nextNear.size < maxNear) {
        nextNear.add(h.npcIndex);
        this.lodTierCode[h.npcIndex] = 0;
      } else if ((h.lodTier === 'near' || h.lodTier === 'medium') && nextMedium.size < maxMedium) {
        nextMedium.add(h.npcIndex);
        this.lodTierCode[h.npcIndex] = 1;
      } else if (nextFar.size < maxFar) {
        nextFar.add(h.npcIndex);
        this.lodTierCode[h.npcIndex] = 2;
      }
    }

    let unloadedCount = 0;
    const resetIfGone = (prev: Set<number>) => {
      for (const id of prev) {
        if (!nextNear.has(id) && !nextMedium.has(id) && !nextFar.has(id)) {
          this.lodTierCode[id] = 3;
          unloadedCount++;
        }
      }
    };
    resetIfGone(this.streamedNear);
    resetIfGone(this.streamedMedium);
    resetIfGone(this.streamedFar);

    this.streamedNear.clear();
    nextNear.forEach((v) => this.streamedNear.add(v));
    this.streamedMedium.clear();
    nextMedium.forEach((v) => this.streamedMedium.add(v));
    this.streamedFar.clear();
    nextFar.forEach((v) => this.streamedFar.add(v));

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      loadedNear: Array.from(this.streamedNear),
      loadedMedium: Array.from(this.streamedMedium),
      loadedFar: Array.from(this.streamedFar),
      unloadedCount,
      queryDurationMs: Number((t1 - t0).toFixed(3)),
    };
  }

  public recordPersistentDelta(delta: PopulationPersistentDelta): void {
    const idx = Math.floor(delta.npcIndex);
    if (idx < 0 || idx >= this.capacity) return;
    const prev = this.persistentDeltas.get(idx) ?? { npcIndex: idx };
    const merged: PopulationPersistentDelta = { ...prev, ...delta, npcIndex: idx };
    this.persistentDeltas.set(idx, merged);
    if (typeof delta.lastX === 'number' && Number.isFinite(delta.lastX)) {
      this.posX[idx] = delta.lastX;
    }
    if (typeof delta.lastZ === 'number' && Number.isFinite(delta.lastZ)) {
      this.posZ[idx] = delta.lastZ;
    }
    if (typeof delta.lastActivityCode === 'number') {
      this.activityCode[idx] = delta.lastActivityCode;
    }
  }

  public getPersistentDelta(npcIndex: number): PopulationPersistentDelta | undefined {
    return this.persistentDeltas.get(npcIndex);
  }

  public exportPersistentDeltas(): PopulationPersistentDelta[] {
    return Array.from(this.persistentDeltas.values());
  }

  public importPersistentDeltas(deltas: PopulationPersistentDelta[]): void {
    this.persistentDeltas.clear();
    for (const d of deltas) {
      if (d && Number.isFinite(d.npcIndex) && d.npcIndex >= 0 && d.npcIndex < this.capacity) {
        this.recordPersistentDelta(d);
      }
    }
  }

  public getSOAMemoryBytes(): number {
    return (
      this.settlementIdx.byteLength +
      this.originSettlementIdx.byteLength +
      this.roleCode.byteLength +
      this.residenceIdx.byteLength +
      this.workplaceIdx.byteLength +
      this.householdNum.byteLength +
      this.templateIdx.byteLength +
      this.appearanceSeed.byteLength +
      this.personalitySeed.byteLength +
      this.posX.byteLength +
      this.posZ.byteLength +
      this.activityCode.byteLength +
      this.scheduleProfileIdx.byteLength +
      this.lodTierCode.byteLength +
      this.cellOffsets.byteLength +
      this.cellIndices.byteLength +
      this.cellCounts.byteLength +
      this.npcCellKey.byteLength
    );
  }

  public getActiveStreamedCounts(): { near: number; medium: number; far: number; outside: number } {
    const near = this.streamedNear.size;
    const medium = this.streamedMedium.size;
    const far = this.streamedFar.size;
    return {
      near,
      medium,
      far,
      outside: Math.max(0, this.capacity - near - medium - far),
    };
  }

  /**
   * Full mathematical & integrity audit across all 600,000 materialized records.
   */
  public validatePopulation(): PopulationValidationReport {
    const issues: string[] = [];
    const settlementCounts = {} as Record<PopulationSettlementId, number>;
    for (const p of SETTLEMENT_POPULATION_PROFILES) {
      settlementCounts[p.settlementId] = 0;
    }

    const professionCategoryCounts = {} as Record<NPCOccupationCategory, number>;
    for (const tpl of NPC_100_PROFESSION_TEMPLATES) {
      professionCategoryCounts[tpl.category] = 0;
    }

    let permanentResidents = 0;
    let temporaryVisitors = 0;
    let validResCount = 0;
    let validWorkCount = 0;

    for (let i = 0; i < this.capacity; i++) {
      const sIdx = this.settlementIdx[i];
      if (sIdx >= SETTLEMENT_POPULATION_PROFILES.length) {
        issues.push(`Invalid settlementIdx at ${i}: ${sIdx}`);
        continue;
      }
      const sId = SETTLEMENT_POPULATION_PROFILES[sIdx].settlementId;
      settlementCounts[sId]++;

      const role = this.roleCode[i];
      if (role === ROLE_TO_CODE.temporary_visitor) {
        temporaryVisitors++;
      } else {
        permanentResidents++;
      }

      if (this.residenceIdx[i] < this.residences.length) validResCount++;
      if (this.workplaceIdx[i] < this.workplaces.length) validWorkCount++;

      const tIdx = this.templateIdx[i];
      if (tIdx >= NPC_100_PROFESSION_TEMPLATES.length) {
        issues.push(`Invalid templateIdx at ${i}: ${tIdx}`);
      } else {
        const cat = NPC_100_PROFESSION_TEMPLATES[tIdx].category;
        professionCategoryCounts[cat]++;
      }
    }

    // Verify uniqueness across sampled IDs (100% deterministic collision-free formula)
    const sampleIds = new Set<string>();
    const stride = Math.max(1, Math.floor(this.capacity / 6000));
    let sampled = 0;
    for (let i = 0; i < this.capacity; i += stride) {
      const id = this.getNpcId(i);
      if (sampleIds.has(id)) {
        issues.push(`Duplicate NPC ID detected: ${id}`);
      }
      sampleIds.add(id);
      sampled++;
    }

    // Verify all 17 locations are populated and non-uniform
    for (const p of SETTLEMENT_POPULATION_PROFILES) {
      if (settlementCounts[p.settlementId] <= 0) {
        issues.push(`Location ${p.settlementId} has 0 NPCs`);
      }
    }
    if (settlementCounts.vice_bay_city <= settlementCounts.frostpeak_mountains * 5) {
      issues.push('Population density is not geographically realistic (cities should vastly exceed mountain areas)');
    }

    // Verify Phoenix Carter, Celeste Morgan & named story cast remain untouched
    if (PRESERVED_HERO_CHARACTER_SPECS.phoenix_carter.id !== 'phoenix_carter') {
      issues.push('Phoenix Carter hero identity altered');
    }
    if (PRESERVED_HERO_CHARACTER_SPECS.celeste_morgan.id !== 'celeste_morgan') {
      issues.push('Celeste Morgan hero identity altered');
    }
    if (NAMED_STORY_CAST.length < 2) {
      issues.push('Named story cast missing entries');
    }
    if (Object.keys(BODY_ARCHETYPES).length < 10) {
      issues.push('Phase 36 body archetypes incomplete');
    }
    if (ISLAND_SETTLEMENTS.length < 17) {
      issues.push('Island settlements missing');
    }

    const soaMemoryBytes = this.getSOAMemoryBytes();
    return {
      valid: issues.length === 0,
      totalIdentities: this.capacity,
      uniqueIdSampleVerified: sampled,
      permanentResidents,
      temporaryVisitors,
      settlementCounts,
      professionCategoryCounts,
      residentialBuildingCount: this.residences.length,
      workplaceFacilityCount: this.workplaces.length,
      residentialCoverageRatio: Number((validResCount / this.capacity).toFixed(4)),
      workplaceCoverageRatio: Number((validWorkCount / this.capacity).toFixed(4)),
      soaMemoryBytes,
      soaMemoryMB: Number((soaMemoryBytes / (1024 * 1024)).toFixed(2)),
      spatialCellCount: this.gridCols * this.gridRows,
      initDurationMs: this.initDurationMs,
      issues,
    };
  }
}

let cachedWorldPopulation600k: WorldPopulation600kDatabase | null = null;

export function getWorldPopulation600k(): WorldPopulation600kDatabase {
  if (!cachedWorldPopulation600k) {
    cachedWorldPopulation600k = new WorldPopulation600kDatabase(WORLD_POPULATION_CAPACITY);
  }
  return cachedWorldPopulation600k;
}
