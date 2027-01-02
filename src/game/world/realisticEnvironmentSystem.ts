import * as THREE from 'three';
import {
  ISLAND_SETTLEMENTS,
  ISLAND_WORLD_BOUNDS,
  TerrainBiome,
  getCoastlineSignedDistance,
  sampleBiomeAndHeight,
} from './islandGeography';

/**
 * PHASE 41 — COMPLETE REALISTIC ENVIRONMENT & LANDSCAPE SYSTEM
 *
 * Upgrades all 17 primary UrbanVerse locations with:
 * - Distinct location-specific environmental identities & natural elevation/surface profiles
 * - Smooth geographical transitions between urban, suburban, rural, forest, mountain, lake, river & coastal biomes
 * - Physically calibrated PBR environmental material library (12 natural/urban surfaces with procedural albedo,
 *   roughness & normal maps + dry/wet weather surface compatibility hooks)
 * - Distance-LOD, frustum-culled, chunk-streamed instanced environmental details (rocks, boulders, grass patches,
 *   bushes, fallen logs/leaves, coastal shoreline rocks, urban planters, curbs, benches & drainage grates)
 * - Clean memory management, shared materials, and deterministic verification across all 17 locations
 */

export type PrimaryLocationId =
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

export type EnvironmentalMaterialId =
  | 'soil'
  | 'sand'
  | 'wet_sand'
  | 'grass'
  | 'rock'
  | 'concrete'
  | 'asphalt'
  | 'stone'
  | 'wood'
  | 'mud'
  | 'gravel'
  | 'coastal_rock';

export type EnvironmentalZoneCategory =
  | 'urban_coastal'
  | 'urban_financial'
  | 'suburban_hills'
  | 'industrial'
  | 'tropical_beach'
  | 'woodland'
  | 'alpine_mountain'
  | 'freshwater_lake'
  | 'riverside_town'
  | 'aviation'
  | 'coastal_cliffs'
  | 'coastal_bay'
  | 'white_sand_beach'
  | 'entertainment'
  | 'agricultural'
  | 'maritime_harbor'
  | 'natural_frontier';

export interface EnvironmentalMaterialSpec {
  id: EnvironmentalMaterialId;
  label: string;
  baseHex: number;
  accentHex: number;
  dryRoughness: number;
  wetRoughness: number;
  metalness: number;
  normalScale: number;
  grainScale: number;
  weatherWetDarken: number;
}

export interface LocationEnvironmentIdentity {
  locationId: PrimaryLocationId;
  name: string;
  zoneCategory: EnvironmentalZoneCategory;
  center: { x: number; z: number };
  baseElevationM: number;
  influenceRadiusM: number;
  primarySurface: EnvironmentalMaterialId;
  secondarySurface: EnvironmentalMaterialId;
  accentSurface: EnvironmentalMaterialId;
  transitionNeighbors: string[];
  hasCoastalZone: boolean;
  hasUrbanStreetDetails: boolean;
  hasMountainRelief: boolean;
  hasForestFloorDetails: boolean;
  vegetationDensity: number; // 0..1 calibrated to avoid clutter
  rockDensity: number; // 0..1
  groundDetailDensity: number; // 0..1
  environmentalSummary: string;
}

export interface GeographicalTransitionSample {
  x: number;
  z: number;
  elevationM: number;
  biome: TerrainBiome;
  nearestLocationId: PrimaryLocationId;
  nearestLocationDistanceM: number;
  dominantSurface: EnvironmentalMaterialId;
  secondarySurface: EnvironmentalMaterialId;
  blendWeight: number; // 0..1 smooth Hermite blend
  transitionDescription: string;
  shorelineWetness: number; // 0..1 near ocean/lake/river edge
  slopeRoughness: number; // 0..1 natural terrain unevenness
}

export interface EnvironmentMaterialMetrics {
  materialCount: number;
  proceduralTexturesCreated: number;
  allRoughnessPhysicallyValid: boolean;
  weatherWetnessApplied: number;
}

export interface EnvironmentDetailStreamingStats {
  loadedCells: number;
  lod0Cells: number;
  lod1Cells: number;
  activeInstances: number;
  estimatedDrawCalls: number;
  sharedMaterialsCount: number;
  disposedCellsTotal: number;
  lastCellBuildMs: number;
  weatherWetness: number;
}

export interface LocationEnvironmentAuditEntry {
  locationId: PrimaryLocationId;
  name: string;
  zoneCategory: EnvironmentalZoneCategory;
  centerElevationM: number;
  edgeElevationM: number;
  transitionSmoothnessScore: number; // 0..1
  dominantSurface: EnvironmentalMaterialId;
  secondarySurface: EnvironmentalMaterialId;
  sampledPropsCount: number;
  floatingPropsCount: number;
  roadOverlapPropsCount: number;
  passed: boolean;
}

export interface EnvironmentPhase41AuditReport {
  totalLocationsAudited: number;
  passedLocations: number;
  materialLibraryCount: number;
  allMaterialsCalibrated: boolean;
  entries: LocationEnvironmentAuditEntry[];
}

export const ENVIRONMENTAL_MATERIAL_SPECS: Record<
  EnvironmentalMaterialId,
  EnvironmentalMaterialSpec
> = {
  soil: {
    id: 'soil',
    label: 'Natural Loam Soil',
    baseHex: 0x6b533b,
    accentHex: 0x523d2a,
    dryRoughness: 0.93,
    wetRoughness: 0.52,
    metalness: 0.02,
    normalScale: 0.65,
    grainScale: 6,
    weatherWetDarken: 0.28,
  },
  sand: {
    id: 'sand',
    label: 'Warm Coastal Beach Sand',
    baseHex: 0xd9c7a3,
    accentHex: 0xc4af85,
    dryRoughness: 0.91,
    wetRoughness: 0.44,
    metalness: 0.02,
    normalScale: 0.45,
    grainScale: 8,
    weatherWetDarken: 0.24,
  },
  wet_sand: {
    id: 'wet_sand',
    label: 'Tidal Wet Shoreline Sand',
    baseHex: 0x9b8662,
    accentHex: 0x826f4e,
    dryRoughness: 0.46,
    wetRoughness: 0.26,
    metalness: 0.06,
    normalScale: 0.35,
    grainScale: 7,
    weatherWetDarken: 0.16,
  },
  grass: {
    id: 'grass',
    label: 'Natural Meadow & Hillside Grass',
    baseHex: 0x4f7438,
    accentHex: 0x3b5c29,
    dryRoughness: 0.89,
    wetRoughness: 0.62,
    metalness: 0.01,
    normalScale: 0.58,
    grainScale: 5,
    weatherWetDarken: 0.18,
  },
  rock: {
    id: 'rock',
    label: 'Weathered Mountain Granite Rock',
    baseHex: 0x6b7075,
    accentHex: 0x52575c,
    dryRoughness: 0.86,
    wetRoughness: 0.48,
    metalness: 0.05,
    normalScale: 0.82,
    grainScale: 4,
    weatherWetDarken: 0.22,
  },
  concrete: {
    id: 'concrete',
    label: 'Architectural Poured Concrete',
    baseHex: 0x9aa1a8,
    accentHex: 0x828990,
    dryRoughness: 0.82,
    wetRoughness: 0.42,
    metalness: 0.04,
    normalScale: 0.42,
    grainScale: 6,
    weatherWetDarken: 0.2,
  },
  asphalt: {
    id: 'asphalt',
    label: 'Aggregate Road Asphalt',
    baseHex: 0x343a42,
    accentHex: 0x282d34,
    dryRoughness: 0.78,
    wetRoughness: 0.3,
    metalness: 0.08,
    normalScale: 0.52,
    grainScale: 9,
    weatherWetDarken: 0.25,
  },
  stone: {
    id: 'stone',
    label: 'Cut Limestone & Cobble Stone',
    baseHex: 0xa69d8e,
    accentHex: 0x8d8374,
    dryRoughness: 0.84,
    wetRoughness: 0.46,
    metalness: 0.03,
    normalScale: 0.68,
    grainScale: 5,
    weatherWetDarken: 0.2,
  },
  wood: {
    id: 'wood',
    label: 'Seasoned Timber & Fallen Bark',
    baseHex: 0x6f5139,
    accentHex: 0x543c29,
    dryRoughness: 0.87,
    wetRoughness: 0.54,
    metalness: 0.02,
    normalScale: 0.72,
    grainScale: 4,
    weatherWetDarken: 0.22,
  },
  mud: {
    id: 'mud',
    label: 'Riverbank & Trail Damp Mud',
    baseHex: 0x564332,
    accentHex: 0x413224,
    dryRoughness: 0.74,
    wetRoughness: 0.34,
    metalness: 0.04,
    normalScale: 0.6,
    grainScale: 6,
    weatherWetDarken: 0.2,
  },
  gravel: {
    id: 'gravel',
    label: 'Crushed Shoulder & Path Gravel',
    baseHex: 0x89847c,
    accentHex: 0x6e6961,
    dryRoughness: 0.92,
    wetRoughness: 0.58,
    metalness: 0.03,
    normalScale: 0.75,
    grainScale: 10,
    weatherWetDarken: 0.2,
  },
  coastal_rock: {
    id: 'coastal_rock',
    label: 'Eroded Basalt Coastal Rock',
    baseHex: 0x50555c,
    accentHex: 0x3b4046,
    dryRoughness: 0.8,
    wetRoughness: 0.36,
    metalness: 0.07,
    normalScale: 0.85,
    grainScale: 4,
    weatherWetDarken: 0.24,
  },
};

export const LOCATION_ENVIRONMENT_IDENTITIES: readonly LocationEnvironmentIdentity[] = [
  {
    locationId: 'vice_bay_city',
    name: 'Vice Bay City',
    zoneCategory: 'urban_coastal',
    center: { x: 0, z: 14 },
    baseElevationM: 0,
    influenceRadiusM: 680,
    primarySurface: 'concrete',
    secondarySurface: 'asphalt',
    accentSurface: 'sand',
    transitionNeighbors: ['coastal promenade', 'suburban waterfront', 'eastern coastal dunes'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.28,
    rockDensity: 0.16,
    groundDetailDensity: 0.62,
    environmentalSummary: 'Dense coastal metropolitan avenue, stone curbs, roadside planters, harbour seawalls, sandy bay shoreline, and the flagship 120 m Twin-Tower Waterfall lagoon centerpiece.',
  },
  {
    locationId: 'metrovale_city',
    name: 'Metrovale City',
    zoneCategory: 'urban_financial',
    center: { x: -2400, z: -5400 },
    baseElevationM: 8,
    influenceRadiusM: 760,
    primarySurface: 'concrete',
    secondarySurface: 'stone',
    accentSurface: 'asphalt',
    transitionNeighbors: ['industrial rail corridor', 'northern wooded hills', 'coastal highway'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.24,
    rockDensity: 0.12,
    groundDetailDensity: 0.58,
    environmentalSummary: 'Modern financial plazas, granite curbing, manicured pocket parks, drainage grates, and clean transit promenades.',
  },
  {
    locationId: 'sunridge_hills',
    name: 'Sunridge Hills',
    zoneCategory: 'suburban_hills',
    center: { x: -13600, z: 5400 },
    baseElevationM: 28,
    influenceRadiusM: 840,
    primarySurface: 'grass',
    secondarySurface: 'stone',
    accentSurface: 'soil',
    transitionNeighbors: ['southern valley countryside', 'coastal bay slopes', 'entertainment corridor'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: true,
    hasMountainRelief: true,
    hasForestFloorDetails: false,
    vegetationDensity: 0.64,
    rockDensity: 0.24,
    groundDetailDensity: 0.54,
    environmentalSummary: 'Tiered green suburban hillside terraces with landscaped hedges, garden stone walls, tree-lined sidewalks, and rolling slopes.',
  },
  {
    locationId: 'ironridge_industrial',
    name: 'Ironridge Industrial Zone',
    zoneCategory: 'industrial',
    center: { x: -1100, z: -3300 },
    baseElevationM: 6,
    influenceRadiusM: 720,
    primarySurface: 'asphalt',
    secondarySurface: 'gravel',
    accentSurface: 'concrete',
    transitionNeighbors: ['Metrovale transit ring', 'Vice Bay freight highway', 'scrubland'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.14,
    rockDensity: 0.34,
    groundDetailDensity: 0.46,
    environmentalSummary: 'Compacted gravel yards, weathered concrete aprons, steel drainage channels, industrial curbs, and hardy scrub perimeter.',
  },
  {
    locationId: 'paradise_beach',
    name: 'Paradise Beach',
    zoneCategory: 'tropical_beach',
    center: { x: -1550, z: -7500 },
    baseElevationM: 2.2,
    influenceRadiusM: 760,
    primarySurface: 'sand',
    secondarySurface: 'wet_sand',
    accentSurface: 'coastal_rock',
    transitionNeighbors: ['coastal palms & dunes', 'northeast headland', 'turquoise lagoon'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: false,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.42,
    rockDensity: 0.28,
    groundDetailDensity: 0.56,
    environmentalSummary: 'Golden tropical beach sand transitioning to tidal wet sand, sea-oats, driftwood, and weathered coastal rock outcrops.',
  },
  {
    locationId: 'evergreen_forest',
    name: 'Evergreen Forest',
    zoneCategory: 'woodland',
    center: { x: -6400, z: -7200 },
    baseElevationM: 48,
    influenceRadiusM: 980,
    primarySurface: 'soil',
    secondarySurface: 'grass',
    accentSurface: 'wood',
    transitionNeighbors: ['Frostpeak mountain foothills', 'Zenith highland watershed', 'northern river valley'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: false,
    hasMountainRelief: true,
    hasForestFloorDetails: true,
    vegetationDensity: 0.82,
    rockDensity: 0.36,
    groundDetailDensity: 0.72,
    environmentalSummary: 'Layered temperate woodland with mossy boulders, fallen branches, leaf-litter clearings, exposed roots, and packed soil trails.',
  },
  {
    locationId: 'frostpeak_mountains',
    name: 'Frostpeak Mountains',
    zoneCategory: 'alpine_mountain',
    center: { x: -11400, z: -8900 },
    baseElevationM: 395,
    influenceRadiusM: 1120,
    primarySurface: 'rock',
    secondarySurface: 'gravel',
    accentSurface: 'stone',
    transitionNeighbors: ['Evergreen timberline', 'Zenith alpine watershed', 'glacial valley scree'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: false,
    hasMountainRelief: true,
    hasForestFloorDetails: false,
    vegetationDensity: 0.22,
    rockDensity: 0.86,
    groundDetailDensity: 0.64,
    environmentalSummary: 'Dramatic elevated alpine ridge, granite talus slopes, hardy mountain scrub below timberline, and rocky valleys.',
  },
  {
    locationId: 'zenith_lake',
    name: 'Zenith Lake',
    zoneCategory: 'freshwater_lake',
    center: { x: -10400, z: -5350 },
    baseElevationM: 25,
    influenceRadiusM: 860,
    primarySurface: 'grass',
    secondarySurface: 'mud',
    accentSurface: 'stone',
    transitionNeighbors: ['alpine watershed', 'forested shoreline', 'highland meadow'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: false,
    hasMountainRelief: true,
    hasForestFloorDetails: true,
    vegetationDensity: 0.66,
    rockDensity: 0.42,
    groundDetailDensity: 0.6,
    environmentalSummary: 'Freshwater highland reservoir framed by pebble beaches, damp reed banks, shoreline boulders, and pine-clad bluffs.',
  },
  {
    locationId: 'riverview_town',
    name: 'Riverview Town',
    zoneCategory: 'riverside_town',
    center: { x: -17200, z: -7050 },
    baseElevationM: 12,
    influenceRadiusM: 760,
    primarySurface: 'grass',
    secondarySurface: 'mud',
    accentSurface: 'stone',
    transitionNeighbors: ['alluvial riverbanks', 'northern woodland', 'countryside lanes'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: true,
    vegetationDensity: 0.58,
    rockDensity: 0.26,
    groundDetailDensity: 0.58,
    environmentalSummary: 'Riverside settlement with cobbled embankments, damp mud-and-pebble riverbanks, wooden boardwalks, and green town commons.',
  },
  {
    locationId: 'urbanverse_airport',
    name: 'UrbanVerse International Airport',
    zoneCategory: 'aviation',
    center: { x: -17400, z: -2400 },
    baseElevationM: 12,
    influenceRadiusM: 940,
    primarySurface: 'asphalt',
    secondarySurface: 'concrete',
    accentSurface: 'grass',
    transitionNeighbors: ['graded safety clearways', 'western highland approach', 'river valley'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.16,
    rockDensity: 0.1,
    groundDetailDensity: 0.44,
    environmentalSummary: 'Expansive graded aviation apron with concrete taxiways, drainage swales, trimmed infield turf, and perimeter service roads.',
  },
  {
    locationId: 'westridge_cliffs',
    name: 'Westridge Cliffs',
    zoneCategory: 'coastal_cliffs',
    center: { x: -21400, z: -800 },
    baseElevationM: 46,
    influenceRadiusM: 820,
    primarySurface: 'coastal_rock',
    secondarySurface: 'rock',
    accentSurface: 'grass',
    transitionNeighbors: ['basalt sea stacks', 'windswept cliff-top heath', 'western ocean swell'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: false,
    hasMountainRelief: true,
    hasForestFloorDetails: false,
    vegetationDensity: 0.34,
    rockDensity: 0.88,
    groundDetailDensity: 0.62,
    environmentalSummary: 'Dramatic eroded basalt sea cliffs, coastal scree, windswept cliff-top grass tufts, and dark tidal rock shelves.',
  },
  {
    locationId: 'oceanview_bay',
    name: 'Oceanview Bay',
    zoneCategory: 'coastal_bay',
    center: { x: -19200, z: 5200 },
    baseElevationM: 4,
    influenceRadiusM: 760,
    primarySurface: 'sand',
    secondarySurface: 'coastal_rock',
    accentSurface: 'stone',
    transitionNeighbors: ['Sunridge hillside villas', 'crescent marina shoreline', 'coastal scrub'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.46,
    rockDensity: 0.38,
    groundDetailDensity: 0.56,
    environmentalSummary: 'Sheltered crescent bay blending sandy coves, natural headland boulders, coastal boardwalks, and hillside greenery.',
  },
  {
    locationId: 'silver_sands_beach',
    name: 'Silver Sands Beach',
    zoneCategory: 'white_sand_beach',
    center: { x: -10200, z: 9600 },
    baseElevationM: 2.5,
    influenceRadiusM: 780,
    primarySurface: 'sand',
    secondarySurface: 'wet_sand',
    accentSurface: 'grass',
    transitionNeighbors: ['southern coastal dunes', 'sea-oat grass ridges', 'open ocean surf'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: false,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.32,
    rockDensity: 0.18,
    groundDetailDensity: 0.54,
    environmentalSummary: 'Sweeping pale sand beach with distinct wet tidal zone, vegetated dune ridges, driftwood accents, and gentle coastal bays.',
  },
  {
    locationId: 'dreamland_entertainment',
    name: 'Dreamland Entertainment',
    zoneCategory: 'entertainment',
    center: { x: -6600, z: 4600 },
    baseElevationM: 12,
    influenceRadiusM: 740,
    primarySurface: 'concrete',
    secondarySurface: 'stone',
    accentSurface: 'grass',
    transitionNeighbors: ['Sunridge suburban approach', 'Greenfield countryside', 'southern parklands'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.36,
    rockDensity: 0.12,
    groundDetailDensity: 0.6,
    environmentalSummary: 'Landscaped entertainment concourses, patterned stone plazas, shaded seating bays, manicured hedges, and wide pedestrian approaches.',
  },
  {
    locationId: 'greenfield_farms',
    name: 'Greenfield Farms',
    zoneCategory: 'agricultural',
    center: { x: -3600, z: 6600 },
    baseElevationM: 7,
    influenceRadiusM: 920,
    primarySurface: 'soil',
    secondarySurface: 'grass',
    accentSurface: 'gravel',
    transitionNeighbors: ['rolling countryside pastures', 'southern drainage creeks', 'Port Royale freight road'],
    hasCoastalZone: false,
    hasUrbanStreetDetails: false,
    hasMountainRelief: false,
    hasForestFloorDetails: true,
    vegetationDensity: 0.62,
    rockDensity: 0.22,
    groundDetailDensity: 0.58,
    environmentalSummary: 'Rich tilled soil rows, lush pasture borders, gravel farm lanes, stone field boundaries, and rustic hedgerows.',
  },
  {
    locationId: 'port_royale_harbor',
    name: 'Port Royale Harbor',
    zoneCategory: 'maritime_harbor',
    center: { x: -100, z: 7400 },
    baseElevationM: 2.5,
    influenceRadiusM: 780,
    primarySurface: 'concrete',
    secondarySurface: 'coastal_rock',
    accentSurface: 'asphalt',
    transitionNeighbors: ['breakwater riprap', 'agricultural freight corridor', 'Eastern Frontier cape'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: true,
    hasMountainRelief: false,
    hasForestFloorDetails: false,
    vegetationDensity: 0.14,
    rockDensity: 0.44,
    groundDetailDensity: 0.5,
    environmentalSummary: 'Heavy maritime quay concrete, riprap stone breakwaters, weathered asphalt container lanes, mooring bollards, and harbour sea walls.',
  },
  {
    locationId: 'eastern_frontier',
    name: 'Eastern Frontier',
    zoneCategory: 'natural_frontier',
    center: { x: 420, z: 3600 },
    baseElevationM: 4.5,
    influenceRadiusM: 840,
    primarySurface: 'gravel',
    secondarySurface: 'soil',
    accentSurface: 'coastal_rock',
    transitionNeighbors: ['Vice Bay southern coast', 'Port Royale peninsula', 'wild coastal bluffs'],
    hasCoastalZone: true,
    hasUrbanStreetDetails: false,
    hasMountainRelief: true,
    hasForestFloorDetails: true,
    vegetationDensity: 0.52,
    rockDensity: 0.56,
    groundDetailDensity: 0.62,
    environmentalSummary: 'Rugged eastern coastal frontier with gravel trails, weathered scrubland, limestone boulders, creek banks, and wild shoreline outcrops.',
  },
];

function deterministicHash(a: number, b: number, salt: number): number {
  let n =
    Math.imul(Math.floor(a) + 911, 374761393) +
    Math.imul(Math.floor(b) + 1777, 668265263) +
    Math.imul(salt + 313, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n >>> 0) / 4294967296;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getLocationEnvironmentIdentity(
  locationId: PrimaryLocationId
): LocationEnvironmentIdentity {
  return (
    LOCATION_ENVIRONMENT_IDENTITIES.find((l) => l.locationId === locationId) ??
    LOCATION_ENVIRONMENT_IDENTITIES[0]
  );
}

function mapBiomeToSurface(biome: TerrainBiome, elevationM: number, coastDistM: number): EnvironmentalMaterialId {
  if (biome === 'beach') {
    return elevationM < 1.35 || coastDistM < 18 ? 'wet_sand' : 'sand';
  }
  if (biome === 'alpine_rock' || biome === 'alpine_snow') return 'rock';
  if (biome === 'highland') return elevationM > 90 ? 'rock' : 'grass';
  if (biome === 'forest') return 'soil';
  if (biome === 'farmland') return 'soil';
  if (biome === 'wetland') return 'mud';
  if (biome === 'urban') return 'concrete';
  if (biome === 'river_lake' || biome === 'ocean') return 'wet_sand';
  return 'grass';
}

/**
 * Evaluates smooth natural geographical transitions at any world (x, z) coordinate.
 * Ensures cities transition cleanly into suburbs -> countryside, forests -> mountains,
 * and beaches -> coastal vegetation without abrupt jumps.
 */
export function evaluateGeographicalTransition(x: number, z: number): GeographicalTransitionSample {
  const sample = sampleBiomeAndHeight(x, z);
  const coastDist = getCoastlineSignedDistance(x, z);

  let nearest = LOCATION_ENVIRONMENT_IDENTITIES[0];
  let nearestDist = Number.POSITIVE_INFINITY;
  for (const loc of LOCATION_ENVIRONMENT_IDENTITIES) {
    const d = Math.hypot(x - loc.center.x, z - loc.center.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = loc;
    }
  }

  // Smooth inner-to-outer blend weight (1 inside location core, smoothly fading to 0 outside influenceRadiusM * 1.45)
  const coreWeight = 1 - smoothstep(nearest.influenceRadiusM * 0.45, nearest.influenceRadiusM * 1.45, nearestDist);
  const biomeSurface = mapBiomeToSurface(sample.biome, sample.height, coastDist);

  // Coastal shoreline wetness smoothly rises as terrain approaches sea level or river/lake banks
  const elevAboveWater = sample.height - ISLAND_WORLD_BOUNDS.waterSurfaceY;
  const shorelineWetness =
    sample.biome === 'river_lake' || sample.biome === 'wetland'
      ? 0.85
      : 1 - smoothstep(0.15, 2.4, Math.max(0, elevAboveWater));

  const dominantSurface: EnvironmentalMaterialId =
    shorelineWetness > 0.62 && (sample.biome === 'beach' || nearest.hasCoastalZone)
      ? 'wet_sand'
      : coreWeight >= 0.5
        ? nearest.primarySurface
        : biomeSurface;

  const secondarySurface: EnvironmentalMaterialId =
    coreWeight >= 0.5 ? nearest.secondarySurface : nearest.accentSurface;

  // Estimate natural terrain slope unevenness from local finite difference
  const hDx = sampleBiomeAndHeight(x + 6, z).height - sample.height;
  const hDz = sampleBiomeAndHeight(x, z + 6).height - sample.height;
  const slopeMag = Math.hypot(hDx, hDz) / 6;
  const slopeRoughness = Math.min(1, slopeMag * 1.45 + (sample.biome === 'alpine_rock' ? 0.35 : 0.08));

  let transitionDescription = `${nearest.name} core (${nearest.zoneCategory})`;
  if (coreWeight < 0.85 && coreWeight > 0.15) {
    transitionDescription = `${nearest.name} transitioning into ${nearest.transitionNeighbors[0] ?? sample.biome}`;
  } else if (coreWeight <= 0.15) {
    transitionDescription = `Open island ${sample.biome} landscape`;
  }

  return {
    x,
    z,
    elevationM: sample.height,
    biome: sample.biome,
    nearestLocationId: nearest.locationId,
    nearestLocationDistanceM: Math.round(nearestDist * 10) / 10,
    dominantSurface,
    secondarySurface,
    blendWeight: Math.round(coreWeight * 1000) / 1000,
    transitionDescription,
    shorelineWetness: Math.round(shorelineWetness * 1000) / 1000,
    slopeRoughness: Math.round(slopeRoughness * 1000) / 1000,
  };
}

/**
 * Generates seamless procedural PBR maps (albedo + roughness + tangent-space normal) for
 * any environmental material using HTML5 Canvas (gracefully skipped in headless Node tests).
 */
function createProceduralSurfaceMaps(spec: EnvironmentalMaterialSpec): {
  map: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  normalMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') {
    return { map: null, roughnessMap: null, normalMap: null };
  }

  const size = 128;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');

  const baseColor = new THREE.Color(spec.baseHex);
  const accentColor = new THREE.Color(spec.accentHex);
  const heightField = new Float32Array(size * size);
  const salt = spec.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 11);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const fine = deterministicHash(x, y, salt);
      const med = deterministicHash(x >> 2, y >> 2, salt + 37);
      const wave =
        Math.sin(u * spec.grainScale + Math.cos(v * 2) * 0.6) * 0.25 +
        Math.cos(v * (spec.grainScale * 0.75)) * 0.25 +
        0.5;
      heightField[y * size + x] = Math.max(0, Math.min(1, fine * 0.35 + med * 0.45 + wave * 0.2));
    }
  }

  if (aCtx && rCtx && nCtx) {
    const aImg = aCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const h = heightField[y * size + x];
        const mixR = baseColor.r * (0.72 + h * 0.34) + accentColor.r * (1 - h) * 0.22;
        const mixG = baseColor.g * (0.72 + h * 0.34) + accentColor.g * (1 - h) * 0.22;
        const mixB = baseColor.b * (0.72 + h * 0.34) + accentColor.b * (1 - h) * 0.22;

        aImg.data[idx] = Math.min(255, Math.round(mixR * 255));
        aImg.data[idx + 1] = Math.min(255, Math.round(mixG * 255));
        aImg.data[idx + 2] = Math.min(255, Math.round(mixB * 255));
        aImg.data[idx + 3] = 255;

        const rVal = Math.round(Math.max(95, Math.min(250, (0.75 + (1 - h) * 0.25) * 255)));
        rImg.data[idx] = rVal;
        rImg.data[idx + 1] = rVal;
        rImg.data[idx + 2] = rVal;
        rImg.data[idx + 3] = 255;

        const hL = heightField[y * size + ((x - 1 + size) % size)];
        const hR = heightField[y * size + ((x + 1) % size)];
        const hU = heightField[((y - 1 + size) % size) * size + x];
        const hD = heightField[((y + 1) % size) * size + x];
        const dx = (hL - hR) * 2.2;
        const dy = (hU - hD) * 2.2;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);
        nImg.data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, normalMap };
}

/**
 * Shared PBR Environmental Material Library — created once, shared across all chunks,
 * weather-wetness compatible, and cleanly disposed on unmount.
 */
export class EnvironmentMaterialLibrary {
  private readonly materials = new Map<EnvironmentalMaterialId, THREE.MeshStandardMaterial>();
  private readonly textures: THREE.Texture[] = [];
  private currentWetness = 0;

  constructor() {
    for (const spec of Object.values(ENVIRONMENTAL_MATERIAL_SPECS)) {
      const maps = createProceduralSurfaceMaps(spec);
      if (maps.map) this.textures.push(maps.map);
      if (maps.roughnessMap) this.textures.push(maps.roughnessMap);
      if (maps.normalMap) this.textures.push(maps.normalMap);

      const mat = new THREE.MeshStandardMaterial({
        color: maps.map ? 0xffffff : spec.baseHex,
        map: maps.map,
        roughnessMap: maps.roughnessMap,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(spec.normalScale, spec.normalScale),
        roughness: spec.dryRoughness,
        metalness: spec.metalness,
      });
      mat.name = `env_pbr_${spec.id}`;
      this.materials.set(spec.id, mat);
    }
  }

  public get(id: EnvironmentalMaterialId): THREE.MeshStandardMaterial {
    return this.materials.get(id)!;
  }

  /**
   * Adjusts all environmental surfaces cleanly for dry/wet/rain/fog conditions
   * without implementing full Phase 49/78 volumetric weather.
   */
  public applyWeatherWetness(wetness01: number): void {
    const w = Math.max(0, Math.min(1, wetness01));
    if (Math.abs(w - this.currentWetness) < 0.015) return;
    this.currentWetness = w;

    for (const [id, mat] of this.materials.entries()) {
      const spec = ENVIRONMENTAL_MATERIAL_SPECS[id];
      mat.roughness = spec.dryRoughness + (spec.wetRoughness - spec.dryRoughness) * w;
      const darken = 1 - spec.weatherWetDarken * w;
      if (mat.map) {
        mat.color.setRGB(darken, darken, darken);
      } else {
        const base = new THREE.Color(spec.baseHex);
        mat.color.setRGB(base.r * darken, base.g * darken, base.b * darken);
      }
    }
  }

  public getMetrics(): EnvironmentMaterialMetrics {
    let valid = true;
    for (const [id, mat] of this.materials.entries()) {
      const spec = ENVIRONMENTAL_MATERIAL_SPECS[id];
      if (mat.roughness < 0.2 || mat.roughness > 1.0 || spec.dryRoughness < 0.4) {
        valid = false;
      }
    }
    return {
      materialCount: this.materials.size,
      proceduralTexturesCreated: this.textures.length,
      allRoughnessPhysicallyValid: valid,
      weatherWetnessApplied: Math.round(this.currentWetness * 100) / 100,
    };
  }

  public dispose(): void {
    for (const mat of this.materials.values()) {
      mat.dispose();
    }
    this.materials.clear();
    for (const tex of this.textures) {
      tex.dispose();
    }
    this.textures.length = 0;
  }
}

interface LoadedDetailCell {
  key: string;
  cx: number;
  cz: number;
  lod: 0 | 1;
  group: THREE.Group;
  solidColliders: Array<{ id: string; x: number; z: number; radius: number }>;
  instanceCount: number;
  drawCalls: number;
}

const DETAIL_CELL_SIZE = 256;
const _detailDummy = new THREE.Object3D();
const _detailColor = new THREE.Color();

/**
 * Computes candidate grounded environmental detail transforms for a cell (pure & deterministic,
 * reusable by both the live 3D instanced renderer and automated visual quality control tests).
 */
export interface EnvironmentalPropPlacement {
  kind: 'rock' | 'coastal_rock' | 'bush' | 'grass_patch' | 'fallen_log' | 'urban_planter' | 'drain_grate';
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotY: number;
  tintHex: number;
  groundY: number;
}

export function generateCellEnvironmentalPlacements(
  cx: number,
  cz: number,
  lod: 0 | 1,
  groundResolver: (x: number, z: number) => number = (x, z) => sampleBiomeAndHeight(x, z).height
): EnvironmentalPropPlacement[] {
  const startX = cx * DETAIL_CELL_SIZE;
  const startZ = cz * DETAIL_CELL_SIZE;
  const placements: EnvironmentalPropPlacement[] = [];
  const candidateCount = lod === 0 ? 34 : 14;

  for (let i = 0; i < candidateCount; i++) {
    const rx = deterministicHash(cx, cz, i * 5 + 1) * DETAIL_CELL_SIZE;
    const rz = deterministicHash(cx, cz, i * 5 + 2) * DETAIL_CELL_SIZE;
    const wx = startX + rx;
    const wz = startZ + rz;

    const sample = sampleBiomeAndHeight(wx, wz);
    if (!sample.isLand || sample.onRoad || sample.biome === 'ocean' || sample.biome === 'river_lake') {
      continue;
    }

    // Keep clear of Vice Bay central roadway lanes and primary building footprints
    if (Math.abs(wx) < 11 && Math.abs(wz) < 140) continue;
    if (Math.abs(wz) < 11 && Math.abs(wx) < 95) continue;

    const transition = evaluateGeographicalTransition(wx, wz);
    const identity = getLocationEnvironmentIdentity(transition.nearestLocationId);
    const groundY = groundResolver(wx, wz);
    const roll = deterministicHash(cx, cz, i * 5 + 3);
    const rotY = deterministicHash(cx, cz, i * 5 + 4) * Math.PI * 2;

    if (sample.biome === 'urban' && identity.hasUrbanStreetDetails) {
      // Only place tidy urban planters or flush drainage grates outside tight building cores
      if (Math.hypot(wx, wz) > 68 && Math.hypot(wx, wz) < 210 && roll < 0.24) {
        const isDrain = roll < 0.11;
        placements.push({
          kind: isDrain ? 'drain_grate' : 'urban_planter',
          x: wx,
          y: isDrain ? groundY + 0.015 : groundY + 0.28,
          z: wz,
          scaleX: isDrain ? 0.65 : 1.15,
          scaleY: isDrain ? 0.03 : 0.56,
          scaleZ: isDrain ? 0.45 : 1.15,
          rotY,
          tintHex: isDrain ? 0x4b5563 : 0x8d8374,
          groundY,
        });
      }
      continue;
    }

    if (transition.shorelineWetness > 0.35 && identity.hasCoastalZone) {
      if (roll < 0.38) {
        const s = 0.65 + deterministicHash(cx, cz, i + 901) * 1.35;
        placements.push({
          kind: 'coastal_rock',
          x: wx,
          y: groundY - s * 0.16,
          z: wz,
          scaleX: s * 1.2,
          scaleY: s * 0.68,
          scaleZ: s * 0.95,
          rotY,
          tintHex: 0x525860,
          groundY,
        });
      }
      continue;
    }

    if (
      (sample.biome === 'alpine_rock' || sample.biome === 'alpine_snow' || identity.hasMountainRelief) &&
      roll < identity.rockDensity * 0.6
    ) {
      const s = 0.8 + deterministicHash(cx, cz, i + 701) * 1.9;
      placements.push({
        kind: 'rock',
        x: wx,
        y: groundY - s * 0.2,
        z: wz,
        scaleX: s * 1.15,
        scaleY: s * 0.78,
        scaleZ: s,
        rotY,
        tintHex: sample.biome === 'alpine_snow' ? 0x9ca3af : 0x6b7280,
        groundY,
      });
      continue;
    }

    if (identity.hasForestFloorDetails && sample.biome === 'forest' && roll < 0.24) {
      const len = 1.6 + deterministicHash(cx, cz, i + 503) * 2.2;
      placements.push({
        kind: 'fallen_log',
        x: wx,
        y: groundY + 0.14,
        z: wz,
        scaleX: 0.28,
        scaleY: len,
        scaleZ: 0.28,
        rotY,
        tintHex: 0x6b4f38,
        groundY,
      });
      continue;
    }

    if (roll < identity.vegetationDensity * 0.52) {
      const isBush = roll < identity.vegetationDensity * 0.24;
      const s = 0.55 + deterministicHash(cx, cz, i + 409) * 0.85;
      placements.push({
        kind: isBush ? 'bush' : 'grass_patch',
        x: wx,
        y: isBush ? groundY + s * 0.26 : groundY + s * 0.12,
        z: wz,
        scaleX: isBush ? s * 1.15 : s * 1.4,
        scaleY: isBush ? s * 0.72 : s * 0.34,
        scaleZ: isBush ? s * 1.1 : s * 1.4,
        rotY,
        tintHex:
          sample.biome === 'beach'
            ? 0x6d8c4a
            : sample.biome === 'farmland'
              ? 0x6f8c3d
              : 0x456932,
        groundY,
      });
    }
  }

  return placements;
}

/**
 * Chunk-streamed, distance-LOD, instanced environmental details for all 17 locations
 * and surrounding natural transitions.
 */
export class RealisticEnvironmentDetailSystem {
  public readonly rootGroup = new THREE.Group();
  public readonly materials: EnvironmentMaterialLibrary;
  private readonly cells = new Map<string, LoadedDetailCell>();
  private readonly rockGeo: THREE.DodecahedronGeometry;
  private readonly bushGeo: THREE.DodecahedronGeometry;
  private readonly grassGeo: THREE.ConeGeometry;
  private readonly logGeo: THREE.CylinderGeometry;
  private readonly planterGeo: THREE.BoxGeometry;
  private readonly drainGeo: THREE.BoxGeometry;

  private lastCellX = Number.NaN;
  private lastCellZ = Number.NaN;
  private disposedCellsTotal = 0;
  private lastCellBuildMs = 0;
  private currentWetness = 0;

  constructor(scene: THREE.Scene) {
    this.rootGroup.name = 'urbanverse_phase41_realistic_environment_details';
    this.materials = new EnvironmentMaterialLibrary();
    scene.add(this.rootGroup);

    this.rockGeo = new THREE.DodecahedronGeometry(1, 1);
    this.bushGeo = new THREE.DodecahedronGeometry(0.85, 1);
    this.grassGeo = new THREE.ConeGeometry(0.75, 0.9, 5);
    this.logGeo = new THREE.CylinderGeometry(0.5, 0.58, 1, 7);
    this.logGeo.rotateZ(Math.PI / 2);
    this.planterGeo = new THREE.BoxGeometry(1, 1, 1);
    this.drainGeo = new THREE.BoxGeometry(1, 1, 1);
  }

  public applyWeatherWetness(wetness01: number): void {
    this.currentWetness = Math.max(0, Math.min(1, wetness01));
    this.materials.applyWeatherWetness(this.currentWetness);
  }

  private buildCell(
    cx: number,
    cz: number,
    lod: 0 | 1,
    groundResolver?: (x: number, z: number) => number
  ): LoadedDetailCell {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const placements = generateCellEnvironmentalPlacements(cx, cz, lod, groundResolver);
    const group = new THREE.Group();
    group.name = `env_detail_cell_${cx}_${cz}_lod${lod}`;

    const buckets: Record<EnvironmentalPropPlacement['kind'], EnvironmentalPropPlacement[]> = {
      rock: [],
      coastal_rock: [],
      bush: [],
      grass_patch: [],
      fallen_log: [],
      urban_planter: [],
      drain_grate: [],
    };
    for (const p of placements) {
      buckets[p.kind].push(p);
    }

    let drawCalls = 0;
    const addInstancedBucket = (
      list: EnvironmentalPropPlacement[],
      geo: THREE.BufferGeometry,
      mat: THREE.MeshStandardMaterial,
      label: string
    ) => {
      if (list.length === 0) return;
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.name = label;
      inst.frustumCulled = true;
      inst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        _detailDummy.position.set(p.x, p.y, p.z);
        _detailDummy.rotation.set(0, p.rotY, 0);
        _detailDummy.scale.set(p.scaleX, p.scaleY, p.scaleZ);
        _detailDummy.updateMatrix();
        inst.setMatrixAt(i, _detailDummy.matrix);
        _detailColor.setHex(p.tintHex);
        inst.setColorAt(i, _detailColor);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
      drawCalls++;
    };

    addInstancedBucket(buckets.rock, this.rockGeo, this.materials.get('rock'), 'inst_mountain_rocks');
    addInstancedBucket(
      buckets.coastal_rock,
      this.rockGeo,
      this.materials.get('coastal_rock'),
      'inst_coastal_rocks'
    );
    addInstancedBucket(buckets.bush, this.bushGeo, this.materials.get('grass'), 'inst_natural_bushes');
    addInstancedBucket(
      buckets.grass_patch,
      this.grassGeo,
      this.materials.get('grass'),
      'inst_grass_patches'
    );
    addInstancedBucket(
      buckets.fallen_log,
      this.logGeo,
      this.materials.get('wood'),
      'inst_forest_logs'
    );
    addInstancedBucket(
      buckets.urban_planter,
      this.planterGeo,
      this.materials.get('stone'),
      'inst_urban_planters'
    );
    addInstancedBucket(
      buckets.drain_grate,
      this.drainGeo,
      this.materials.get('asphalt'),
      'inst_drain_grates'
    );

    const solidColliders: Array<{ id: string; x: number; z: number; radius: number }> = [];
    if (lod === 0) {
      let idx = 0;
      for (const p of placements) {
        if (p.kind === 'rock' || p.kind === 'coastal_rock' || p.kind === 'fallen_log') {
          const rad = Math.max(0.45, Math.min(2.2, Math.max(p.scaleX, p.scaleZ) * 0.72));
          if (rad >= 0.45) {
            solidColliders.push({
              id: `env_${p.kind}_${cx}_${cz}_${idx++}`,
              x: p.x,
              z: p.z,
              radius: rad,
            });
          }
        }
      }
    }

    this.rootGroup.add(group);
    this.lastCellBuildMs =
      typeof performance !== 'undefined' ? Math.round((performance.now() - t0) * 100) / 100 : 0;

    return {
      key: `${cx},${cz}`,
      cx,
      cz,
      lod,
      group,
      solidColliders,
      instanceCount: placements.length,
      drawCalls,
    };
  }

  private unloadCell(cell: LoadedDetailCell): void {
    this.rootGroup.remove(cell.group);
    cell.group.traverse((obj) => {
      if ((obj as THREE.InstancedMesh).isInstancedMesh) {
        (obj as THREE.InstancedMesh).dispose();
      }
    });
    this.cells.delete(cell.key);
    this.disposedCellsTotal++;
  }

  public update(
    playerX: number,
    playerZ: number,
    isMobileOrSoftwareGl: boolean,
    groundResolver?: (x: number, z: number) => number
  ): EnvironmentDetailStreamingStats {
    const pcx = Math.floor(playerX / DETAIL_CELL_SIZE);
    const pcz = Math.floor(playerZ / DETAIL_CELL_SIZE);
    const radius = isMobileOrSoftwareGl ? 1 : 2;
    const unloadRadius = radius + 1;

    if (pcx !== this.lastCellX || pcz !== this.lastCellZ) {
      this.lastCellX = pcx;
      this.lastCellZ = pcz;
      for (const cell of Array.from(this.cells.values())) {
        if (Math.max(Math.abs(cell.cx - pcx), Math.abs(cell.cz - pcz)) > unloadRadius) {
          this.unloadCell(cell);
        }
      }
    }

    let buildsThisFrame = 0;
    const maxBuilds = isMobileOrSoftwareGl ? 2 : 3;

    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (buildsThisFrame >= maxBuilds) break;
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        const dist = Math.max(Math.abs(dx), Math.abs(dz));
        const desiredLod: 0 | 1 = dist <= 1 ? 0 : 1;
        const existing = this.cells.get(key);
        if (!existing || existing.lod !== desiredLod) {
          if (existing) this.unloadCell(existing);
          const built = this.buildCell(cx, cz, desiredLod, groundResolver);
          this.cells.set(key, built);
          buildsThisFrame++;
        }
      }
    }

    return this.getStats();
  }

  public queryNearbyEnvironmentColliders(
    x: number,
    z: number,
    radiusM: number,
    out: Array<{ id: string; x: number; z: number; radius: number }> = []
  ): Array<{ id: string; x: number; z: number; radius: number }> {
    const rSq = radiusM * radiusM;
    for (const cell of this.cells.values()) {
      if (cell.lod !== 0 || cell.solidColliders.length === 0) continue;
      for (let i = 0; i < cell.solidColliders.length; i++) {
        const c = cell.solidColliders[i];
        const dx = c.x - x;
        const dz = c.z - z;
        if (dx * dx + dz * dz <= rSq) {
          out.push(c);
        }
      }
    }
    return out;
  }

  public getStats(): EnvironmentDetailStreamingStats {
    let lod0Cells = 0;
    let lod1Cells = 0;
    let activeInstances = 0;
    let estimatedDrawCalls = 0;
    for (const c of this.cells.values()) {
      if (c.lod === 0) lod0Cells++;
      else lod1Cells++;
      activeInstances += c.instanceCount;
      estimatedDrawCalls += c.drawCalls;
    }
    return {
      loadedCells: this.cells.size,
      lod0Cells,
      lod1Cells,
      activeInstances,
      estimatedDrawCalls,
      sharedMaterialsCount: this.materials.getMetrics().materialCount,
      disposedCellsTotal: this.disposedCellsTotal,
      lastCellBuildMs: this.lastCellBuildMs,
      weatherWetness: Math.round(this.currentWetness * 100) / 100,
    };
  }

  public dispose(scene: THREE.Scene): void {
    for (const cell of Array.from(this.cells.values())) {
      this.unloadCell(cell);
    }
    scene.remove(this.rootGroup);
    this.rockGeo.dispose();
    this.bushGeo.dispose();
    this.grassGeo.dispose();
    this.logGeo.dispose();
    this.planterGeo.dispose();
    this.drainGeo.dispose();
    this.materials.dispose();
  }
}

/**
 * Audits all 17 primary UrbanVerse locations for Phase 41 visual & geographical quality:
 * - Natural geographical transitions (no abrupt discontinuity between core and edge)
 * - Distinct environmental identity coverage across all 17 locations
 * - Zero floating props and zero props placed onto road surfaces
 */
export function auditEnvironmentAll17Locations(): EnvironmentPhase41AuditReport {
  const entries: LocationEnvironmentAuditEntry[] = [];

  for (const loc of LOCATION_ENVIRONMENT_IDENTITIES) {
    const centerSample = evaluateGeographicalTransition(loc.center.x, loc.center.z);
    const midSample = evaluateGeographicalTransition(
      loc.center.x + loc.influenceRadiusM * 0.75,
      loc.center.z + loc.influenceRadiusM * 0.35
    );
    const edgeSample = evaluateGeographicalTransition(
      loc.center.x + loc.influenceRadiusM * 1.25,
      loc.center.z + loc.influenceRadiusM * 0.5
    );

    // Smooth blend monotonic drop from core -> mid -> outer edge
    const smoothDrop =
      centerSample.blendWeight >= midSample.blendWeight &&
      midSample.blendWeight >= edgeSample.blendWeight;
    const transitionSmoothnessScore = smoothDrop ? 1 : 0.5;

    const cx = Math.floor(loc.center.x / DETAIL_CELL_SIZE);
    const cz = Math.floor(loc.center.z / DETAIL_CELL_SIZE);
    const sampledProps = [
      ...generateCellEnvironmentalPlacements(cx, cz, 0),
      ...generateCellEnvironmentalPlacements(cx + 1, cz, 0),
    ];

    let floatingPropsCount = 0;
    let roadOverlapPropsCount = 0;
    for (const p of sampledProps) {
      if (p.y - p.groundY > p.scaleY + 0.35) floatingPropsCount++;
      if (sampleBiomeAndHeight(p.x, p.z).onRoad) roadOverlapPropsCount++;
    }

    const settlementExists = ISLAND_SETTLEMENTS.some((s) => s.id === loc.locationId);
    const passed =
      settlementExists &&
      transitionSmoothnessScore >= 0.9 &&
      floatingPropsCount === 0 &&
      roadOverlapPropsCount === 0;

    entries.push({
      locationId: loc.locationId,
      name: loc.name,
      zoneCategory: loc.zoneCategory,
      centerElevationM: Math.round(centerSample.elevationM * 10) / 10,
      edgeElevationM: Math.round(edgeSample.elevationM * 10) / 10,
      transitionSmoothnessScore,
      dominantSurface: centerSample.dominantSurface,
      secondarySurface: centerSample.secondarySurface,
      sampledPropsCount: sampledProps.length,
      floatingPropsCount,
      roadOverlapPropsCount,
      passed,
    });
  }

  const matSpecs = Object.values(ENVIRONMENTAL_MATERIAL_SPECS);
  const allMaterialsCalibrated = matSpecs.every(
    (s) => s.dryRoughness >= 0.45 && s.dryRoughness <= 0.96 && s.wetRoughness < s.dryRoughness
  );

  return {
    totalLocationsAudited: entries.length,
    passedLocations: entries.filter((e) => e.passed).length,
    materialLibraryCount: matSpecs.length,
    allMaterialsCalibrated,
    entries,
  };
}
