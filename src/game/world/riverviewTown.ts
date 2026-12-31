import { BoundingBox2D } from '../../types/game';
import { ViceBayBusStop, ViceBayInteractable } from './viceBayInteractions';

export type RiverviewDistrictId =
  | 'rv_dist_riverside_residential'
  | 'rv_dist_riverside_tourism'
  | 'rv_dist_parks_recreation'
  | 'rv_dist_north_cottages'
  | 'rv_dist_traditional_centre'
  | 'rv_dist_commercial_shopping'
  | 'rv_dist_restaurant_cafe'
  | 'rv_dist_education'
  | 'rv_dist_public_services'
  | 'rv_dist_healthcare'
  | 'rv_dist_modern_apartments'
  | 'rv_dist_industrial_storage';

export interface RiverviewDistrictDefinition {
  id: RiverviewDistrictId;
  number: number;
  name: string;
  shortLabel: string;
  accentHex: string;
  category:
    | 'Riverside Residential'
    | 'Riverside Tourism'
    | 'Parks & Recreation'
    | 'North Cottages'
    | 'Traditional Centre'
    | 'Commercial Shopping'
    | 'Restaurant & Café'
    | 'Educational'
    | 'Public Services'
    | 'Healthcare'
    | 'Modern Residential'
    | 'Industrial & Storage';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  speedLimitKmh: number;
  primaryLandmarks: string[];
  description: string;
}

export const RIVERVIEW_CENTER = {
  x: -17200,
  y: 12.0,
  z: -7050,
  radius: 380,
};

/**
 * PHASE 19 — Complete 12-District Masterplan for Riverview Town (-17200, -7050, Base Plateau Y = 12.0 m).
 * Spans x: [-17430..-16970], z: [-7280..-6820] bisected naturally by the curved Riverview Channel
 * (z ~ -7158..-7114) crossed by 3 road bridges and 1 pedestrian footbridge.
 */
export const RIVERVIEW_12_DISTRICTS: RiverviewDistrictDefinition[] = [
  {
    id: 'rv_dist_riverside_residential',
    number: 1,
    name: 'Riverside Residential District',
    shortLabel: 'RIVER HOMES',
    accentHex: '#22c55e',
    category: 'Riverside Residential',
    minX: -17430,
    maxX: -17310,
    minZ: -7280,
    maxZ: -7130,
    centerX: -17370,
    centerZ: -7205,
    speedLimitKmh: 30,
    primaryLandmarks: ['Cedar Bank Residential Apartments', 'North Bank Traditional Houses'],
    description: 'Tree-lined northern riverbank neighborhood featuring traditional gabled homes, balconies, and riverside garden paths.',
  },
  {
    id: 'rv_dist_riverside_tourism',
    number: 2,
    name: 'Riverside Tourism District',
    shortLabel: 'TOURISM',
    accentHex: '#0ea5e9',
    category: 'Riverside Tourism',
    minX: -17310,
    maxX: -17200,
    minZ: -7280,
    maxZ: -7130,
    centerX: -17255,
    centerZ: -7205,
    speedLimitKmh: 30,
    primaryLandmarks: ['Riverview Riverside Hotel & Guesthouse', 'Riverview Tourism & Boat Tour Pavilion'],
    description: 'Scenic tourist promenade overlooking the arch bridges, offering boutique riverfront stays and guided boat tours.',
  },
  {
    id: 'rv_dist_parks_recreation',
    number: 3,
    name: 'Parks and Recreation District',
    shortLabel: 'RIVER PARK',
    accentHex: '#10b981',
    category: 'Parks & Recreation',
    minX: -17200,
    maxX: -17090,
    minZ: -7280,
    maxZ: -7130,
    centerX: -17145,
    centerZ: -7205,
    speedLimitKmh: 25,
    primaryLandmarks: ['Riverbend Botanical Park Pavilion', 'Willow Sandbar Island Viewpoint'],
    description: 'Lush riverside botanical park with weeping willows, flower gardens, cycling loops, and scenic river viewpoints.',
  },
  {
    id: 'rv_dist_north_cottages',
    number: 4,
    name: 'North Bank Cottages & Wetlands',
    shortLabel: 'COTTAGES',
    accentHex: '#84cc16',
    category: 'North Cottages',
    minX: -17090,
    maxX: -16970,
    minZ: -7280,
    maxZ: -7130,
    centerX: -17030,
    centerZ: -7205,
    speedLimitKmh: 30,
    primaryLandmarks: ['North Bank Timber Cottages', 'Wetland Marsh Boardwalk'],
    description: 'Peaceful timber river cottages bordering natural reed wetlands and freshwater wildlife habitats.',
  },
  {
    id: 'rv_dist_traditional_centre',
    number: 5,
    name: 'Traditional Town Centre',
    shortLabel: 'TOWN CENTRE',
    accentHex: '#f59e0b',
    category: 'Traditional Centre',
    minX: -17430,
    maxX: -17310,
    minZ: -7130,
    maxZ: -6980,
    centerX: -17370,
    centerZ: -7055,
    speedLimitKmh: 35,
    primaryLandmarks: ['Riverview Town Hall & Clock Spire', 'Old Town General Store & Bookshop'],
    description: 'Historic brick-and-stone town square anchored by Riverview’s iconic Clock Spire Town Hall and heritage shops.',
  },
  {
    id: 'rv_dist_commercial_shopping',
    number: 6,
    name: 'Commercial Shopping District',
    shortLabel: 'SHOPPING',
    accentHex: '#6366f1',
    category: 'Commercial Shopping',
    minX: -17310,
    maxX: -17200,
    minZ: -7130,
    maxZ: -6980,
    centerX: -17255,
    centerZ: -7055,
    speedLimitKmh: 35,
    primaryLandmarks: ['Bridgeside Commercial Arcade & Market', 'Riverview Central Bridge Plaza'],
    description: 'Lively bridgeside shopping avenues with independent boutiques, fresh riverside market stalls, and public parking.',
  },
  {
    id: 'rv_dist_restaurant_cafe',
    number: 7,
    name: 'Restaurant and Café District',
    shortLabel: 'DINING',
    accentHex: '#f97316',
    category: 'Restaurant & Café',
    minX: -17200,
    maxX: -17090,
    minZ: -7130,
    maxZ: -6980,
    centerX: -17145,
    centerZ: -7055,
    speedLimitKmh: 30,
    primaryLandmarks: ['Willow Bend Riverside Restaurant & Terrace', 'Old Mill Coffee Roastery & Bakery'],
    description: 'Culinary riverfront district celebrated for open-air deck dining, artisan bakeries, and specialty coffee roasters.',
  },
  {
    id: 'rv_dist_education',
    number: 8,
    name: 'Educational District',
    shortLabel: 'EDUCATION',
    accentHex: '#3b82f6',
    category: 'Educational',
    minX: -17090,
    maxX: -16970,
    minZ: -7130,
    maxZ: -6980,
    centerX: -17030,
    centerZ: -7055,
    speedLimitKmh: 30,
    primaryLandmarks: ['Riverview Liberal Arts College & Library', 'Riverview Primary & High School'],
    description: 'Academic campus quadrant housing Riverview College, the regional library, and the town school.',
  },
  {
    id: 'rv_dist_public_services',
    number: 9,
    name: 'Public Services District',
    shortLabel: 'CIVIC',
    accentHex: '#64748b',
    category: 'Public Services',
    minX: -17430,
    maxX: -17310,
    minZ: -6980,
    maxZ: -6820,
    centerX: -17370,
    centerZ: -6900,
    speedLimitKmh: 40,
    primaryLandmarks: ['Riverview Public Safety & Civic Depot', 'South Municipal Transit Hub'],
    description: 'Essential civic infrastructure including fire & emergency services, municipal utilities, and transit hub.',
  },
  {
    id: 'rv_dist_healthcare',
    number: 10,
    name: 'Healthcare District',
    shortLabel: 'HEALTHCARE',
    accentHex: '#ef4444',
    category: 'Healthcare',
    minX: -17310,
    maxX: -17200,
    minZ: -6980,
    maxZ: -6820,
    centerX: -17255,
    centerZ: -6900,
    speedLimitKmh: 35,
    primaryLandmarks: ['Riverview Regional General Hospital & Clinic', 'Riverview Rehabilitation Gardens'],
    description: 'Comprehensive regional healthcare campus with 24/7 emergency hospital, outpatient clinic, and healing gardens.',
  },
  {
    id: 'rv_dist_modern_apartments',
    number: 11,
    name: 'South Terrace Modern Residential',
    shortLabel: 'APARTMENTS',
    accentHex: '#8b5cf6',
    category: 'Modern Residential',
    minX: -17200,
    maxX: -17090,
    minZ: -6980,
    maxZ: -6820,
    centerX: -17145,
    centerZ: -6900,
    speedLimitKmh: 30,
    primaryLandmarks: ['South Terrace Modern Flats', 'Community Courtyard Park'],
    description: 'Contemporary mid-rise apartments and landscaped residential streets serving town commuters and college students.',
  },
  {
    id: 'rv_dist_industrial_storage',
    number: 12,
    name: 'Industrial and Storage Area',
    shortLabel: 'WORKSHOPS',
    accentHex: '#78716c',
    category: 'Industrial & Storage',
    minX: -17090,
    maxX: -16970,
    minZ: -6980,
    maxZ: -6820,
    centerX: -17030,
    centerZ: -6900,
    speedLimitKmh: 40,
    primaryLandmarks: ['Riverview Timber & Storage Warehouse', 'Riverview Boatworks & Auto Workshop'],
    description: 'Light industrial workshops, timber storage warehouses, and craft boatworks along the southeastern town edge.',
  },
];

export function getRiverviewDistrictAt(x: number, z: number): RiverviewDistrictDefinition | null {
  for (let i = 0; i < RIVERVIEW_12_DISTRICTS.length; i++) {
    const d = RIVERVIEW_12_DISTRICTS[i];
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return null;
}

export function isInsideRiverviewTown(x: number, z: number): boolean {
  return x >= -17430 && x <= -16970 && z >= -7280 && z <= -6820;
}

export interface RiverviewBuildingSpec {
  id: string;
  name: string;
  districtId: RiverviewDistrictId;
  category:
    | 'civic'
    | 'healthcare'
    | 'education'
    | 'tourism'
    | 'commercial'
    | 'dining'
    | 'residential'
    | 'park'
    | 'industrial'
    | 'accent';
  x: number;
  z: number;
  width: number;
  depth: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  floors: number;
  baseY: number;
  region: 'northpoint';
  facadeColor: string;
  accentColor: string;
  roofColor: string;
  roofStyle: 'gable' | 'hip_brick' | 'clock_spire' | 'flat_modern' | 'shed_industrial' | 'pavilion';
  enterable: boolean;
  interiorDoorSide?: 'north' | 'south' | 'east' | 'west';
  interiorDoor?: BoundingBox2D['interiorDoor'];
  walkInDoor?: {
    x: number;
    z: number;
    facing: 'north' | 'south' | 'east' | 'west';
    side: 'north' | 'south' | 'east' | 'west';
    radius: number;
  };
  interiorSpawn?: {
    x: number;
    y: number;
    z: number;
  };
  collider: BoundingBox2D;
  description: string;
}

type RiverviewBuildingInput = Omit<
  RiverviewBuildingSpec,
  'baseY' | 'collider' | 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'region' | 'interiorDoorSide' | 'walkInDoor'
> & {
  walkInDoor?: {
    x: number;
    z: number;
    facing: 'north' | 'south' | 'east' | 'west';
  };
};

function makeRiverviewBuilding(spec: RiverviewBuildingInput): RiverviewBuildingSpec {
  const hw = spec.width / 2;
  const hd = spec.depth / 2;
  const minX = spec.x - hw;
  const maxX = spec.x + hw;
  const minZ = spec.z - hd;
  const maxZ = spec.z + hd;
  const walkInDoor = spec.walkInDoor
    ? {
        x: spec.walkInDoor.x,
        z: spec.walkInDoor.z,
        facing: spec.walkInDoor.facing,
        side: spec.walkInDoor.facing,
        radius: 2.6,
      }
    : undefined;
  return {
    ...spec,
    minX,
    maxX,
    minZ,
    maxZ,
    baseY: RIVERVIEW_CENTER.y,
    region: 'northpoint',
    interiorDoorSide: walkInDoor?.side,
    walkInDoor,
    collider: {
      id: spec.id,
      name: spec.name,
      minX,
      maxX,
      minZ,
      maxZ,
      height: spec.height,
      region: 'northpoint',
      enterable: spec.enterable,
      interiorDoorSide: walkInDoor?.side,
      walkInDoor,
    },
  };
}

/**
 * ROAD GRID & RIVER CHANNEL CORRIDORS (strictly excluded from all building footprints):
 * - North-South Avenues (with 3 road bridges crossing the river channel!):
 *   x = -17310 (West Bridge Ave), x = -17200 (Riverview Main St), x = -17090 (College Bridge Blvd), halfWidth = 9.0m
 * - East-West Streets:
 *   z = -7205 (North Bank Rd), z = -7055 (Old Town High St), z = -6980 (Civic & Hospital Blvd), halfWidth = 9.0m
 * - Natural Curved River Channel: z in [-7158..-7114] across the full town width (bridged at x = -17310, -17255, -17200, -17090)
 */
export const RIVERVIEW_ROAD_CORRIDORS = {
  nsXs: [-17310, -17200, -17090],
  ewZs: [-7205, -7055, -6980],
  halfWidth: 9.0,
};

export const RIVERVIEW_RIVER_CHANNEL = {
  minX: -17430,
  maxX: -16970,
  minZ: -7158,
  maxZ: -7114,
  centerZ: -7136,
  bridges: [
    { id: 'bridge_rv_west', name: 'West Riverview Arch Road Bridge', x: -17310, width: 16, kind: 'road' as const },
    { id: 'bridge_rv_pedestrian', name: 'Willow Walk Pedestrian Footbridge', x: -17255, width: 6, kind: 'pedestrian' as const },
    { id: 'bridge_rv_central', name: 'Riverview Grand Steel Arch Bridge', x: -17200, width: 16, kind: 'road' as const },
    { id: 'bridge_rv_east', name: 'College Timber-Truss Road Bridge', x: -17090, width: 16, kind: 'road' as const },
  ],
};

/**
 * 15 Enterable Riverview Town Landmarks (all safely clear of roads, bridges & river channel).
 */
export const RIVERVIEW_LANDMARK_BUILDINGS: RiverviewBuildingSpec[] = [
  // North Bank Row (north of river z < -7158 & north of z = -7205 road -> z ~ -7244)
  makeRiverviewBuilding({
    id: 'bldg_rv_riverside_apartments',
    name: 'Cedar Bank Residential Apartments',
    districtId: 'rv_dist_riverside_residential',
    category: 'residential',
    x: -17370,
    z: -7244,
    width: 28,
    depth: 20,
    height: 11.2,
    floors: 2,
    facadeColor: '#fef3c7',
    accentColor: '#16a34a',
    roofColor: '#14532d',
    roofStyle: 'hip_brick',
    enterable: true,
    walkInDoor: { x: -17370, z: -7234, facing: 'south' },
    interiorSpawn: { x: -17370, y: 12.0, z: -7241 },
    description: 'Sunlit brick-and-cedar riverside apartment residence with river-facing balconies.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_grand_hotel',
    name: 'Riverview Riverside Hotel & Guesthouse',
    districtId: 'rv_dist_riverside_tourism',
    category: 'tourism',
    x: -17255,
    z: -7244,
    width: 30,
    depth: 22,
    height: 11.8,
    floors: 2,
    facadeColor: '#fffbeb',
    accentColor: '#0284c7',
    roofColor: '#1e3a8a',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -17255, z: -7233, facing: 'south' },
    interiorSpawn: { x: -17255, y: 12.0, z: -7241 },
    description: 'Charming boutique riverside hotel welcoming travelers with panoramic river arch views.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_tourism_center',
    name: 'Riverview Tourism & Boat Tour Pavilion',
    districtId: 'rv_dist_riverside_tourism',
    category: 'tourism',
    x: -17255,
    z: -7178,
    width: 22,
    depth: 16,
    height: 7.4,
    floors: 1,
    facadeColor: '#e0f2fe',
    accentColor: '#0ea5e9',
    roofColor: '#0369a1',
    roofStyle: 'pavilion',
    enterable: true,
    walkInDoor: { x: -17255, z: -7186, facing: 'north' },
    interiorSpawn: { x: -17255, y: 12.0, z: -7180 },
    description: 'Riverside visitor information center and guided wooden riverboat excursion kiosk.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_park_pavilion',
    name: 'Riverbend Botanical Park Pavilion',
    districtId: 'rv_dist_parks_recreation',
    category: 'park',
    x: -17145,
    z: -7244,
    width: 24,
    depth: 18,
    height: 7.8,
    floors: 1,
    facadeColor: '#ecfdf5',
    accentColor: '#10b981',
    roofColor: '#065f46',
    roofStyle: 'pavilion',
    enterable: true,
    walkInDoor: { x: -17145, z: -7235, facing: 'south' },
    interiorSpawn: { x: -17145, y: 12.0, z: -7242 },
    description: 'Glass-and-timber botanical conservatory nestled inside Riverbend Riverside Park.',
  }),

  // Central Town Bank Row (south of river z > -7114, straddling High St z = -7055)
  makeRiverviewBuilding({
    id: 'bldg_rv_town_hall',
    name: 'Riverview Town Hall & Clock Spire',
    districtId: 'rv_dist_traditional_centre',
    category: 'civic',
    x: -17370,
    z: -7088,
    width: 30,
    depth: 22,
    height: 12.6,
    floors: 2,
    facadeColor: '#f5f5f4',
    accentColor: '#b45309',
    roofColor: '#451a03',
    roofStyle: 'clock_spire',
    enterable: true,
    walkInDoor: { x: -17370, z: -7077, facing: 'south' },
    interiorSpawn: { x: -17370, y: 12.0, z: -7085 },
    description: 'Historic Riverview Town Hall crowned with a landmark stone clock spire overlooking Old Town.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_artisan_bakery_shop',
    name: 'Old Town General Store & Bookshop',
    districtId: 'rv_dist_traditional_centre',
    category: 'commercial',
    x: -17370,
    z: -7020,
    width: 24,
    depth: 18,
    height: 7.8,
    floors: 1,
    facadeColor: '#fef3c7',
    accentColor: '#d97706',
    roofColor: '#78350f',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -17370, z: -7029, facing: 'north' },
    interiorSpawn: { x: -17370, y: 12.0, z: -7022 },
    description: 'Beloved heritage corner general store, local bookshop, and community market.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_bridgeside_arcade',
    name: 'Bridgeside Commercial Arcade & Market',
    districtId: 'rv_dist_commercial_shopping',
    category: 'commercial',
    x: -17255,
    z: -7088,
    width: 28,
    depth: 20,
    height: 9.2,
    floors: 1,
    facadeColor: '#eef2ff',
    accentColor: '#4f46e5',
    roofColor: '#312e81',
    roofStyle: 'hip_brick',
    enterable: true,
    walkInDoor: { x: -17255, z: -7078, facing: 'south' },
    interiorSpawn: { x: -17255, y: 12.0, z: -7085 },
    description: 'Bridgeside indoor shopping gallery featuring local fashion, crafts, and freshwater produce.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_riverside_bistro',
    name: 'Willow Bend Riverside Restaurant & Terrace',
    districtId: 'rv_dist_restaurant_cafe',
    category: 'dining',
    x: -17145,
    z: -7088,
    width: 26,
    depth: 20,
    height: 8.2,
    floors: 1,
    facadeColor: '#fff7ed',
    accentColor: '#ea580c',
    roofColor: '#9a3412',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -17145, z: -7078, facing: 'south' },
    interiorSpawn: { x: -17145, y: 12.0, z: -7085 },
    description: 'Warm timber-deck riverside restaurant serving freshly caught river trout and seasonal cuisine.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_roastery_cafe',
    name: 'Old Mill Coffee Roastery & Bakery',
    districtId: 'rv_dist_restaurant_cafe',
    category: 'dining',
    x: -17145,
    z: -7020,
    width: 22,
    depth: 18,
    height: 7.4,
    floors: 1,
    facadeColor: '#fefce8',
    accentColor: '#b45309',
    roofColor: '#713f12',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -17145, z: -7029, facing: 'north' },
    interiorSpawn: { x: -17145, y: 12.0, z: -7022 },
    description: 'Artisanal sourdough bakery and riverside coffee roastery housed in a restored brick mill.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_college',
    name: 'Riverview Liberal Arts College & Library',
    districtId: 'rv_dist_education',
    category: 'education',
    x: -17030,
    z: -7088,
    width: 32,
    depth: 22,
    height: 11.4,
    floors: 2,
    facadeColor: '#dbeafe',
    accentColor: '#2563eb',
    roofColor: '#1e3a8a',
    roofStyle: 'hip_brick',
    enterable: true,
    walkInDoor: { x: -17030, z: -7077, facing: 'south' },
    interiorSpawn: { x: -17030, y: 12.0, z: -7085 },
    description: 'Higher education hall and regional public library specializing in river ecology and humanities.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_public_school',
    name: 'Riverview Primary & High School',
    districtId: 'rv_dist_education',
    category: 'education',
    x: -17030,
    z: -7020,
    width: 28,
    depth: 18,
    height: 8.6,
    floors: 1,
    facadeColor: '#eff6ff',
    accentColor: '#3b82f6',
    roofColor: '#1d4ed8',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17030, z: -7029, facing: 'north' },
    interiorSpawn: { x: -17030, y: 12.0, z: -7022 },
    description: 'Community K-12 school with bright classrooms, science lab, and riverside athletics lawn.',
  }),

  // South Civic, Healthcare, Residential & Industrial Row (south of z = -6980 road -> z ~ -6920)
  makeRiverviewBuilding({
    id: 'bldg_rv_police_fire',
    name: 'Riverview Public Safety & Civic Depot',
    districtId: 'rv_dist_public_services',
    category: 'civic',
    x: -17370,
    z: -6926,
    width: 28,
    depth: 22,
    height: 9.0,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#334155',
    roofColor: '#0f172a',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17370, z: -6937, facing: 'north' },
    interiorSpawn: { x: -17370, y: 12.0, z: -6929 },
    description: 'Combined municipal emergency response hall, flood-watch office, and public works center.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_general_hospital',
    name: 'Riverview Regional General Hospital & Clinic',
    districtId: 'rv_dist_healthcare',
    category: 'healthcare',
    x: -17255,
    z: -6926,
    width: 32,
    depth: 24,
    height: 12.4,
    floors: 2,
    facadeColor: '#f8fafc',
    accentColor: '#ef4444',
    roofColor: '#475569',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17255, z: -6938, facing: 'north' },
    interiorSpawn: { x: -17255, y: 12.0, z: -6930 },
    description: 'Modern two-story regional medical center with emergency room, ambulance bay, and clinic.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_logistics_warehouse',
    name: 'Riverview Timber & Storage Warehouse',
    districtId: 'rv_dist_industrial_storage',
    category: 'industrial',
    x: -17030,
    z: -6930,
    width: 30,
    depth: 20,
    height: 9.2,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#78716c',
    roofColor: '#44403c',
    roofStyle: 'shed_industrial',
    enterable: true,
    walkInDoor: { x: -17030, z: -6940, facing: 'north' },
    interiorSpawn: { x: -17030, y: 12.0, z: -6933 },
    description: 'Regional supply warehouse storing milled northern timber and riverside cargo.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_craft_workshop',
    name: 'Riverview Boatworks & Auto Workshop',
    districtId: 'rv_dist_industrial_storage',
    category: 'industrial',
    x: -17030,
    z: -6872,
    width: 26,
    depth: 18,
    height: 8.0,
    floors: 1,
    facadeColor: '#d6d3d1',
    accentColor: '#ea580c',
    roofColor: '#292524',
    roofStyle: 'shed_industrial',
    enterable: true,
    walkInDoor: { x: -17030, z: -6881, facing: 'north' },
    interiorSpawn: { x: -17030, y: 12.0, z: -6875 },
    description: 'Local repair garage and wooden riverboat restoration workshop.',
  }),
];

/**
 * 23 Varied Architectural Accent Structures (houses, cottages, apartments, boutiques, park gazebos, workshops).
 * Total structures = 15 + 23 = 38.
 */
export const RIVERVIEW_ACCENT_STRUCTURES: RiverviewBuildingSpec[] = [
  makeRiverviewBuilding({
    id: 'bldg_rv_house_nw1',
    name: 'Riverside Heritage House #1',
    districtId: 'rv_dist_riverside_residential',
    category: 'accent',
    x: -17404,
    z: -7178,
    width: 14,
    depth: 14,
    height: 7.2,
    floors: 2,
    facadeColor: '#fef9c3',
    accentColor: '#15803d',
    roofColor: '#713f12',
    roofStyle: 'gable',
    enterable: false,
    description: 'Traditional two-story timber riverside home.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_house_nw2',
    name: 'Riverside Heritage House #2',
    districtId: 'rv_dist_riverside_residential',
    category: 'accent',
    x: -17368,
    z: -7178,
    width: 14,
    depth: 14,
    height: 6.8,
    floors: 2,
    facadeColor: '#e0f2fe',
    accentColor: '#0369a1',
    roofColor: '#334155',
    roofStyle: 'gable',
    enterable: false,
    description: 'Blue-shuttered family home overlooking West Bridge.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_house_nw3',
    name: 'Riverside Heritage House #3',
    districtId: 'rv_dist_riverside_residential',
    category: 'accent',
    x: -17336,
    z: -7178,
    width: 14,
    depth: 14,
    height: 7.4,
    floors: 2,
    facadeColor: '#fee2e2',
    accentColor: '#b91c1c',
    roofColor: '#451a03',
    roofStyle: 'hip_brick',
    enterable: false,
    description: 'Red-brick townhome with front garden veranda.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_guesthouse_annex',
    name: 'Bridgeview Boutique Guesthouse',
    districtId: 'rv_dist_riverside_tourism',
    category: 'accent',
    x: -17226,
    z: -7178,
    width: 16,
    depth: 14,
    height: 8.0,
    floors: 2,
    facadeColor: '#fef3c7',
    accentColor: '#0284c7',
    roofColor: '#1e3a8a',
    roofStyle: 'gable',
    enterable: false,
    description: 'Intimate riverside bed-and-breakfast beside the central bridge.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_park_bandstand',
    name: 'Riverbend Park Music Bandstand',
    districtId: 'rv_dist_parks_recreation',
    category: 'accent',
    x: -17145,
    z: -7178,
    width: 14,
    depth: 14,
    height: 6.4,
    floors: 1,
    facadeColor: '#dcfce7',
    accentColor: '#059669',
    roofColor: '#064e3b',
    roofStyle: 'pavilion',
    enterable: false,
    description: 'Open-air park gazebo for weekend acoustic concerts.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_cottage_ne1',
    name: 'North Bank Timber Cottage #1',
    districtId: 'rv_dist_north_cottages',
    category: 'accent',
    x: -17052,
    z: -7244,
    width: 16,
    depth: 14,
    height: 6.4,
    floors: 1,
    facadeColor: '#ecfccb',
    accentColor: '#65a30d',
    roofColor: '#365314',
    roofStyle: 'gable',
    enterable: false,
    description: 'Stone-chimney cottage shaded by river willows.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_cottage_ne2',
    name: 'North Bank Timber Cottage #2',
    districtId: 'rv_dist_north_cottages',
    category: 'accent',
    x: -17008,
    z: -7244,
    width: 16,
    depth: 14,
    height: 6.4,
    floors: 1,
    facadeColor: '#fef9c3',
    accentColor: '#ca8a04',
    roofColor: '#713f12',
    roofStyle: 'gable',
    enterable: false,
    description: 'Garden cottage overlooking the eastern reed marshes.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_cottage_ne3',
    name: 'Wetland Ecology Bird Hide',
    districtId: 'rv_dist_north_cottages',
    category: 'accent',
    x: -17030,
    z: -7178,
    width: 16,
    depth: 12,
    height: 5.8,
    floors: 1,
    facadeColor: '#d9f99d',
    accentColor: '#15803d',
    roofColor: '#14532d',
    roofStyle: 'pavilion',
    enterable: false,
    description: 'Riverside wildlife viewing cabin overlooking the shallow marshes.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_oldtown_bank',
    name: 'Riverview Heritage Credit Union',
    districtId: 'rv_dist_traditional_centre',
    category: 'accent',
    x: -17408,
    z: -7020,
    width: 16,
    depth: 16,
    height: 8.6,
    floors: 2,
    facadeColor: '#e7e5e4',
    accentColor: '#b45309',
    roofColor: '#44403c',
    roofStyle: 'hip_brick',
    enterable: false,
    description: 'Classic limestone-front community bank on High Street.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_oldtown_post',
    name: 'Riverview Post & Heritage Museum',
    districtId: 'rv_dist_traditional_centre',
    category: 'accent',
    x: -17334,
    z: -7020,
    width: 16,
    depth: 16,
    height: 8.2,
    floors: 2,
    facadeColor: '#fed7aa',
    accentColor: '#9a3412',
    roofColor: '#431407',
    roofStyle: 'gable',
    enterable: false,
    description: 'Historic town post office and bridge-building museum.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_bridgeside_shop_w',
    name: 'Bridgeside Clothing & Outfitter Shop',
    districtId: 'rv_dist_commercial_shopping',
    category: 'accent',
    x: -17282,
    z: -7020,
    width: 16,
    depth: 16,
    height: 8.4,
    floors: 2,
    facadeColor: '#e0e7ff',
    accentColor: '#4f46e5',
    roofColor: '#312e81',
    roofStyle: 'hip_brick',
    enterable: false,
    description: 'Two-story commercial shopfront with residential flats above.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_bridgeside_shop_e',
    name: 'Riverview Pharmacy & Florist',
    districtId: 'rv_dist_commercial_shopping',
    category: 'accent',
    x: -17228,
    z: -7020,
    width: 16,
    depth: 16,
    height: 8.2,
    floors: 2,
    facadeColor: '#fce7f3',
    accentColor: '#db2777',
    roofColor: '#831843',
    roofStyle: 'gable',
    enterable: false,
    description: 'Colorful corner florist and town pharmacy.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_cafe_gelato',
    name: 'Bridge Terrace Gelato & Tea House',
    districtId: 'rv_dist_restaurant_cafe',
    category: 'accent',
    x: -17176,
    z: -7020,
    width: 14,
    depth: 16,
    height: 7.0,
    floors: 1,
    facadeColor: '#ffedd5',
    accentColor: '#f97316',
    roofColor: '#9a3412',
    roofStyle: 'gable',
    enterable: false,
    description: 'Sunny riverside dessert café with outdoor bistro tables.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_cafe_tavern',
    name: 'Anchor & Oar Riverside Pub',
    districtId: 'rv_dist_restaurant_cafe',
    category: 'accent',
    x: -17114,
    z: -7020,
    width: 14,
    depth: 16,
    height: 7.6,
    floors: 2,
    facadeColor: '#fef3c7',
    accentColor: '#b45309',
    roofColor: '#451a03',
    roofStyle: 'hip_brick',
    enterable: false,
    description: 'Traditional timber-beamed riverside pub and grill.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_college_dorm',
    name: 'Riverview College Student Residence',
    districtId: 'rv_dist_education',
    category: 'accent',
    x: -16992,
    z: -7020,
    width: 16,
    depth: 18,
    height: 10.2,
    floors: 3,
    facadeColor: '#dbeafe',
    accentColor: '#1d4ed8',
    roofColor: '#1e3a8a',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Brick-and-glass student dormitory overlooking the campus green.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_civic_utilities',
    name: 'Riverview Flood Control & Water Works',
    districtId: 'rv_dist_public_services',
    category: 'accent',
    x: -17370,
    z: -6868,
    width: 24,
    depth: 16,
    height: 7.4,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#475569',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Municipal floodgate monitoring and clean-water filtration facility.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_medical_pharmacy',
    name: 'Riverview Medical Diagnostics Annex',
    districtId: 'rv_dist_healthcare',
    category: 'accent',
    x: -17255,
    z: -6868,
    width: 24,
    depth: 16,
    height: 8.6,
    floors: 2,
    facadeColor: '#f1f5f9',
    accentColor: '#dc2626',
    roofColor: '#334155',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Outpatient imaging, dental, and specialist care building.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_apt_modern_1',
    name: 'South Terrace Modern Apartments A',
    districtId: 'rv_dist_modern_apartments',
    category: 'accent',
    x: -17168,
    z: -6932,
    width: 20,
    depth: 18,
    height: 12.0,
    floors: 3,
    facadeColor: '#f5f3ff',
    accentColor: '#7c3aed',
    roofColor: '#4c1d95',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Contemporary mid-rise residential flats with glass balconies.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_apt_modern_2',
    name: 'South Terrace Modern Apartments B',
    districtId: 'rv_dist_modern_apartments',
    category: 'accent',
    x: -17122,
    z: -6932,
    width: 20,
    depth: 18,
    height: 11.4,
    floors: 3,
    facadeColor: '#ede9fe',
    accentColor: '#6d28d9',
    roofColor: '#3b0764',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Energy-efficient timber-accented town apartments.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_apt_modern_3',
    name: 'Willow Court Townhouses A',
    districtId: 'rv_dist_modern_apartments',
    category: 'accent',
    x: -17168,
    z: -6870,
    width: 18,
    depth: 16,
    height: 8.4,
    floors: 2,
    facadeColor: '#f8fafc',
    accentColor: '#8b5cf6',
    roofColor: '#334155',
    roofStyle: 'gable',
    enterable: false,
    description: 'Modern family townhouses framing the community courtyard.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_apt_modern_4',
    name: 'Willow Court Townhouses B',
    districtId: 'rv_dist_modern_apartments',
    category: 'accent',
    x: -17122,
    z: -6870,
    width: 18,
    depth: 16,
    height: 8.4,
    floors: 2,
    facadeColor: '#f0fdf4',
    accentColor: '#16a34a',
    roofColor: '#14532d',
    roofStyle: 'gable',
    enterable: false,
    description: 'Solar-equipped riverside commuter townhomes.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_storage_yard_n',
    name: 'Riverview Cold Storage & Logistics Bay',
    districtId: 'rv_dist_industrial_storage',
    category: 'accent',
    x: -16992,
    z: -6930,
    width: 16,
    depth: 18,
    height: 7.4,
    floors: 1,
    facadeColor: '#e7e5e4',
    accentColor: '#57534e',
    roofColor: '#292524',
    roofStyle: 'shed_industrial',
    enterable: false,
    description: 'Agricultural and freshwater supply storage unit.',
  }),
  makeRiverviewBuilding({
    id: 'bldg_rv_storage_yard_s',
    name: 'Municipal Maintenance & Plow Shed',
    districtId: 'rv_dist_industrial_storage',
    category: 'accent',
    x: -16992,
    z: -6872,
    width: 16,
    depth: 16,
    height: 6.8,
    floors: 1,
    facadeColor: '#d6d3d1',
    accentColor: '#b45309',
    roofColor: '#292524',
    roofStyle: 'shed_industrial',
    enterable: false,
    description: 'Town street maintenance and landscaping depot.',
  }),
];

export const ALL_RIVERVIEW_BUILDINGS: RiverviewBuildingSpec[] = [
  ...RIVERVIEW_LANDMARK_BUILDINGS,
  ...RIVERVIEW_ACCENT_STRUCTURES,
];

/**
 * 4 Route 901 Riverview Town Transit Bus Stops.
 */
export const RIVERVIEW_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_rv_town_square',
    name: 'Riverview Town Hall & Old Town Square',
    district: 'Traditional Town Centre',
    pos: { x: -17322, y: 12.0, z: -7043 },
    nextStopId: 'bus_stop_rv_tourism_bridge',
    nextStopLabel: 'North Bank Tourism Promenade',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_rv_tourism_bridge',
    name: 'North Bank Tourism & Bridge Promenade',
    district: 'Riverside Tourism District',
    pos: { x: -17212, y: 12.0, z: -7193 },
    nextStopId: 'bus_stop_rv_college_campus',
    nextStopLabel: 'Riverview College & Dining Quarter',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_rv_college_campus',
    name: 'Riverview College & Restaurant Quarter',
    district: 'Educational District',
    pos: { x: -17078, y: 12.0, z: -7043 },
    nextStopId: 'bus_stop_rv_hospital_civic',
    nextStopLabel: 'Riverview General Hospital',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_rv_hospital_civic',
    name: 'Riverview General Hospital & Civic Blvd',
    district: 'Healthcare District',
    pos: { x: -17212, y: 12.0, z: -6968 },
    nextStopId: 'bus_stop_rv_town_square',
    nextStopLabel: 'Riverview Town Hall Square',
    fareCredits: 4,
  },
];

export interface RiverviewOperationsState {
  riverCruisesTaken: number;
  collegeLecturesAttended: number;
  hospitalVisits: number;
  bistroMealsEnjoyed: number;
  hotelNightsBooked: number;
  bridgeToursCompleted: number;
  workshopJobsCompleted: number;
  parkSightingsLogged: number;
  totalRiverviewEarnings: number;
  lastEventSummary: string;
}

export interface RiverviewInteractionResult {
  message: string;
  creditDelta?: number;
  healthRestore?: number;
  teleportTarget?: { x: number; y: number; z: number };
}

export class RiverviewOperationsEngine {
  private state: RiverviewOperationsState = {
    riverCruisesTaken: 0,
    collegeLecturesAttended: 0,
    hospitalVisits: 0,
    bistroMealsEnjoyed: 0,
    hotelNightsBooked: 0,
    bridgeToursCompleted: 0,
    workshopJobsCompleted: 0,
    parkSightingsLogged: 0,
    totalRiverviewEarnings: 0,
    lastEventSummary: 'Riverview Arch Bridges clear; riverboat tours and market stalls open.',
  };

  public getState(): RiverviewOperationsState {
    return { ...this.state };
  }

  public executeInteraction(interactableId: string): RiverviewInteractionResult | null {
    switch (interactableId) {
      case 'int_rv_town_hall_archive': {
        this.state.bridgeToursCompleted += 1;
        this.state.totalRiverviewEarnings += 130;
        this.state.lastEventSummary = `Logged Riverview Heritage & Flood-Bridge Inspection #${this.state.bridgeToursCompleted}.`;
        return {
          message: `Riverview Town Hall: Reviewed historic steel arch bridge archives & civic registry (+$130).`,
          creditDelta: 130,
        };
      }
      case 'int_rv_hospital_triage': {
        this.state.hospitalVisits += 1;
        this.state.lastEventSummary = `Completed full medical recovery at Riverview Regional General Hospital (#${this.state.hospitalVisits}).`;
        return {
          message: `Riverview Regional General Hospital: Full outpatient care & recovery completed (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_rv_college_library': {
        this.state.collegeLecturesAttended += 1;
        this.state.totalRiverviewEarnings += 140;
        this.state.lastEventSummary = `Completed River Ecology Research Seminar #${this.state.collegeLecturesAttended} at Riverview College.`;
        return {
          message: `Riverview Liberal Arts College: Published freshwater watershed research notes (+$140).`,
          creditDelta: 140,
        };
      }
      case 'int_rv_school_outreach': {
        this.state.totalRiverviewEarnings += 110;
        this.state.lastEventSummary = 'Volunteered at Riverview School community science fair.';
        return {
          message: `Riverview Primary & High School: Led local architecture & river ecology student workshop (+$110).`,
          creditDelta: 110,
        };
      }
      case 'int_rv_riverboat_tour': {
        this.state.riverCruisesTaken += 1;
        this.state.lastEventSummary = `Took scenic Riverview Wooden Boat Tour #${this.state.riverCruisesTaken} under all 4 bridges.`;
        return {
          message: `Riverview Boat Tour: Glided past Willow Sandbar Island & Steel Arch Bridge ($15, +20 Health).`,
          creditDelta: -15,
          healthRestore: 20,
        };
      }
      case 'int_rv_hotel_checkin': {
        this.state.hotelNightsBooked += 1;
        this.state.lastEventSummary = `Checked into Riverview Riverside Hotel suite (#${this.state.hotelNightsBooked}).`;
        return {
          message: `Riverview Riverside Hotel: Checked into Bridgeview Balcony Room ($65, +60 Health).`,
          creditDelta: -65,
          healthRestore: 60,
        };
      }
      case 'int_rv_hotel_bed': {
        this.state.lastEventSummary = 'Slept peacefully to the gentle current at Riverview Riverside Hotel.';
        return {
          message: `Riverview Riverside Hotel Suite: Woke rested overlooking the morning river mist (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_rv_bistro_dinner': {
        this.state.bistroMealsEnjoyed += 1;
        this.state.lastEventSummary = `Dined on riverside plank-grilled trout at Willow Bend Bistro (#${this.state.bistroMealsEnjoyed}).`;
        return {
          message: `Willow Bend Riverside Restaurant: Enjoyed herb-roasted river trout on the terrace ($26, +45 Health).`,
          creditDelta: -26,
          healthRestore: 45,
        };
      }
      case 'int_rv_roastery_coffee': {
        this.state.bistroMealsEnjoyed += 1;
        this.state.lastEventSummary = 'Enjoyed warm sourdough pastry & pour-over coffee at Old Mill Roastery.';
        return {
          message: `Old Mill Coffee Roastery: Freshly roasted espresso & warm bakery croissant ($14, +30 Health).`,
          creditDelta: -14,
          healthRestore: 30,
        };
      }
      case 'int_rv_bridgeside_market': {
        this.state.totalRiverviewEarnings += 95;
        this.state.lastEventSummary = 'Appraised local bridgeside artisan textiles & market produce.';
        return {
          message: `Bridgeside Commercial Arcade: Assisted local merchants with riverside weekend market showcase (+$95).`,
          creditDelta: 95,
        };
      }
      case 'int_rv_general_store_desk': {
        this.state.lastEventSummary = 'Browsed regional maps and history books at Old Town General Store.';
        return {
          message: `Old Town General Store & Bookshop: Picked up Riverview walking trail & bridge heritage guide.`,
        };
      }
      case 'int_rv_park_botanical': {
        this.state.parkSightingsLogged += 1;
        this.state.totalRiverviewEarnings += 105;
        this.state.lastEventSummary = `Catalogued willow-bank river birds & wildflowers at Riverbend Park (#${this.state.parkSightingsLogged}).`;
        return {
          message: `Riverbend Botanical Park: Catalogued river kingfishers, ducks & native blossoms (+$105, +15 Health).`,
          creditDelta: 105,
          healthRestore: 15,
        };
      }
      case 'int_rv_riverbank_fishing': {
        this.state.parkSightingsLogged += 1;
        this.state.totalRiverviewEarnings += 100;
        this.state.lastEventSummary = 'Caught fresh silver river perch off the Willow Walk embankment.';
        return {
          message: `Riverview Stone Embankment: Landed a gleaming silver river perch (+$100).`,
          creditDelta: 100,
        };
      }
      case 'int_rv_safety_dispatch': {
        this.state.totalRiverviewEarnings += 135;
        this.state.lastEventSummary = 'Verified Riverview flood-wall embankment sensors at Public Safety Depot.';
        return {
          message: `Riverview Public Safety Depot: Verified embankment flood sensors & bridge clearance (+$135).`,
          creditDelta: 135,
        };
      }
      case 'int_rv_warehouse_dispatch': {
        this.state.workshopJobsCompleted += 1;
        this.state.totalRiverviewEarnings += 145;
        this.state.lastEventSummary = `Logged timber freight inventory #${this.state.workshopJobsCompleted} at Riverview Warehouse.`;
        return {
          message: `Riverview Storage Warehouse: Coordinated northern timber cargo manifest (+$145).`,
          creditDelta: 145,
        };
      }
      case 'int_rv_boatworks_repair': {
        this.state.workshopJobsCompleted += 1;
        this.state.totalRiverviewEarnings += 150;
        this.state.lastEventSummary = `Completed wooden hull & engine tune-up #${this.state.workshopJobsCompleted} at Riverview Boatworks.`;
        return {
          message: `Riverview Boatworks & Workshop: Tuned riverside craft engine & varnished oak hull (+$150).`,
          creditDelta: 150,
        };
      }
      case 'int_rv_apt_lobby': {
        this.state.lastEventSummary = 'Visited residents in Cedar Bank Riverside Apartments.';
        return {
          message: `Cedar Bank Apartments: Warm riverside residential community overlooking the West Arch Bridge.`,
        };
      }
      case 'int_rv_town_clock_deck': {
        this.state.lastEventSummary = 'Admired 360° town & river views from Riverview Town Hall 2F Clock Gallery.';
        return {
          message: `Riverview Town Hall (2F): Panoramic view across the Riverview Channel, four bridges, and Evergreen Forest.`,
        };
      }
      case 'int_rv_college_upper_study': {
        this.state.lastEventSummary = 'Reviewed archival cartography in Riverview College Upper Reading Room.';
        return {
          message: `Riverview College (2F): Quiet oak-paneled reading room overlooking the botanical park.`,
        };
      }
      case 'int_rv_hospital_recovery_bed': {
        this.state.lastEventSummary = 'Rested in Riverview General Hospital 2F Recovery Suite.';
        return {
          message: `Riverview General Hospital (2F): Complete recovery and full stamina restored (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_rv_bridge_viewpoint_bench':
      case 'int_rv_park_willow_bench':
      case 'int_rv_square_fountain_bench':
      case 'int_rv_college_lawn_bench': {
        this.state.lastEventSummary = 'Relaxed along the scenic riverbanks of Riverview Town.';
        return {
          message: `Paused on a shaded riverside bench listening to the flowing Riverview Channel (+15 Health).`,
          healthRestore: 15,
        };
      }
      case 'int_rv_oldtown_atm': {
        this.state.lastEventSummary = 'Accessed Riverview Old Town ATM.';
        return {
          message: `Riverview Old Town ATM: Balance verified across all Urbanverse accounts.`,
        };
      }
      default:
        return null;
    }
  }
}

export const riverviewOperations = new RiverviewOperationsEngine();

/**
 * 52 Functional Riverview Town Interactables:
 * - 15 walk-in building doors
 * - 8 two-floor lifts (12.0 m <-> 16.2 m)
 * - 25 stateful town, bridge, hospital, college, dining, hotel, workshop & park interactables
 * - 4 Route 901 Riverview Transit stops
 */
export const RIVERVIEW_INTERACTABLES: ViceBayInteractable[] = [
  // 15 Walk-In Building Doors
  ...RIVERVIEW_LANDMARK_BUILDINGS.map((b) => ({
    id: `door_${b.id}`,
    buildingId: b.id,
    buildingName: b.name,
    type: 'door' as const,
    label: `Enter ${b.name}`,
    promptAction: `Open ${b.name} Door`,
    x: b.walkInDoor!.x,
    y: 12.0,
    z: b.walkInDoor!.z,
    radius: 3.1,
  })),

  // 8 Two-Floor Lifts (12.0 m <-> 16.2 m)
  {
    id: 'int_rv_townhall_elev_g',
    buildingId: 'bldg_rv_town_hall',
    buildingName: 'Riverview Town Hall & Clock Spire',
    type: 'elevator',
    label: 'Town Hall Clock Gallery Lift',
    promptAction: 'Ride Lift to Clock Gallery (2F)',
    x: -17360,
    y: 12.0,
    z: -7088,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -17360, y: 16.2, z: -7088 },
  },
  {
    id: 'int_rv_townhall_elev_f2',
    buildingId: 'bldg_rv_town_hall',
    buildingName: 'Riverview Town Hall & Clock Spire',
    type: 'elevator',
    label: 'Town Hall Main Lobby Lift',
    promptAction: 'Ride Lift to Town Hall Lobby (1F)',
    x: -17360,
    y: 16.2,
    z: -7088,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -17360, y: 12.0, z: -7088 },
  },
  {
    id: 'int_rv_hospital_elev_g',
    buildingId: 'bldg_rv_general_hospital',
    buildingName: 'Riverview Regional General Hospital & Clinic',
    type: 'elevator',
    label: 'Hospital Recovery Ward Lift',
    promptAction: 'Ride Lift to Recovery Suites (2F)',
    x: -17245,
    y: 12.0,
    z: -6926,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -17245, y: 16.2, z: -6926 },
  },
  {
    id: 'int_rv_hospital_elev_f2',
    buildingId: 'bldg_rv_general_hospital',
    buildingName: 'Riverview Regional General Hospital & Clinic',
    type: 'elevator',
    label: 'Hospital Emergency Lobby Lift',
    promptAction: 'Ride Lift to Emergency Lobby (1F)',
    x: -17245,
    y: 16.2,
    z: -6926,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -17245, y: 12.0, z: -6926 },
  },
  {
    id: 'int_rv_college_elev_g',
    buildingId: 'bldg_rv_college',
    buildingName: 'Riverview Liberal Arts College & Library',
    type: 'elevator',
    label: 'College Upper Reading Room Lift',
    promptAction: 'Ride Lift to Upper Library (2F)',
    x: -17020,
    y: 12.0,
    z: -7088,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -17020, y: 16.2, z: -7088 },
  },
  {
    id: 'int_rv_college_elev_f2',
    buildingId: 'bldg_rv_college',
    buildingName: 'Riverview Liberal Arts College & Library',
    type: 'elevator',
    label: 'College Ground Hall Lift',
    promptAction: 'Ride Lift to Main Hall (1F)',
    x: -17020,
    y: 16.2,
    z: -7088,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -17020, y: 12.0, z: -7088 },
  },
  {
    id: 'int_rv_hotel_elev_g',
    buildingId: 'bldg_rv_grand_hotel',
    buildingName: 'Riverview Riverside Hotel & Guesthouse',
    type: 'elevator',
    label: 'Riverside Hotel Guest Suites Lift',
    promptAction: 'Ride Lift to Bridgeview Suites (2F)',
    x: -17245,
    y: 12.0,
    z: -7244,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -17245, y: 16.2, z: -7244 },
  },
  {
    id: 'int_rv_hotel_elev_f2',
    buildingId: 'bldg_rv_grand_hotel',
    buildingName: 'Riverview Riverside Hotel & Guesthouse',
    type: 'elevator',
    label: 'Riverside Hotel Lobby Lift',
    promptAction: 'Ride Lift to Hotel Lobby (1F)',
    x: -17245,
    y: 16.2,
    z: -7244,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -17245, y: 12.0, z: -7244 },
  },

  // 25 Stateful Riverview Town Activities & Services
  {
    id: 'int_rv_town_hall_archive',
    buildingId: 'bldg_rv_town_hall',
    buildingName: 'Riverview Town Hall & Clock Spire',
    type: 'computer',
    label: 'Town Hall Bridge Archive & Civic Registry',
    promptAction: 'Inspect Riverview Heritage Archives (+$130)',
    x: -17376,
    y: 12.0,
    z: -7088,
    radius: 3.5,
  },
  {
    id: 'int_rv_hospital_triage',
    buildingId: 'bldg_rv_general_hospital',
    buildingName: 'Riverview Regional General Hospital & Clinic',
    type: 'hospital_care',
    label: 'Riverview General Emergency Triage Desk',
    promptAction: 'Receive Free Regional Hospital Care (100% Health)',
    x: -17260,
    y: 12.0,
    z: -6926,
    radius: 3.6,
  },
  {
    id: 'int_rv_college_library',
    buildingId: 'bldg_rv_college',
    buildingName: 'Riverview Liberal Arts College & Library',
    type: 'computer',
    label: 'River Ecology Academic Research Desk',
    promptAction: 'Attend River Ecology Seminar (+$140)',
    x: -17036,
    y: 12.0,
    z: -7088,
    radius: 3.5,
  },
  {
    id: 'int_rv_school_outreach',
    buildingId: 'bldg_rv_public_school',
    buildingName: 'Riverview Primary & High School',
    type: 'service_desk',
    label: 'Riverview School Community Science Desk',
    promptAction: 'Host Student Science Workshop (+$110)',
    x: -17034,
    y: 12.0,
    z: -7020,
    radius: 3.4,
  },
  {
    id: 'int_rv_riverboat_tour',
    buildingId: 'bldg_rv_tourism_center',
    buildingName: 'Riverview Tourism & Boat Tour Pavilion',
    type: 'service_desk',
    label: 'Guided Riverview Boat Excursion Counter',
    promptAction: 'Take Scenic River Boat Tour ($15)',
    x: -17255,
    y: 12.0,
    z: -7178,
    radius: 3.6,
  },
  {
    id: 'int_rv_hotel_checkin',
    buildingId: 'bldg_rv_grand_hotel',
    buildingName: 'Riverview Riverside Hotel & Guesthouse',
    type: 'service_desk',
    label: 'Riverside Hotel Reception Desk',
    promptAction: 'Book Bridgeview Hotel Room ($65)',
    x: -17260,
    y: 12.0,
    z: -7244,
    radius: 3.5,
  },
  {
    id: 'int_rv_hotel_bed',
    buildingId: 'bldg_rv_grand_hotel',
    buildingName: 'Riverview Riverside Hotel & Guesthouse',
    type: 'residence_bed',
    label: 'Bridgeview Suite Bed (2F)',
    promptAction: 'Rest in Riverside Suite (100% Health)',
    x: -17262,
    y: 16.2,
    z: -7248,
    radius: 3.0,
  },
  {
    id: 'int_rv_bistro_dinner',
    buildingId: 'bldg_rv_riverside_bistro',
    buildingName: 'Willow Bend Riverside Restaurant & Terrace',
    type: 'restaurant',
    label: 'Willow Bend Riverside Dining Counter',
    promptAction: 'Order Plank-Grilled River Trout ($26)',
    x: -17148,
    y: 12.0,
    z: -7088,
    radius: 3.5,
  },
  {
    id: 'int_rv_roastery_coffee',
    buildingId: 'bldg_rv_roastery_cafe',
    buildingName: 'Old Mill Coffee Roastery & Bakery',
    type: 'restaurant',
    label: 'Old Mill Artisan Coffee & Pastry Bar',
    promptAction: 'Order Espresso & Sourdough Pastry ($14)',
    x: -17148,
    y: 12.0,
    z: -7020,
    radius: 3.4,
  },
  {
    id: 'int_rv_bridgeside_market',
    buildingId: 'bldg_rv_bridgeside_arcade',
    buildingName: 'Bridgeside Commercial Arcade & Market',
    type: 'service_desk',
    label: 'Bridgeside Merchant Showcase Booth',
    promptAction: 'Support Bridgeside Artisan Market (+$95)',
    x: -17258,
    y: 12.0,
    z: -7088,
    radius: 3.5,
  },
  {
    id: 'int_rv_general_store_desk',
    buildingId: 'bldg_rv_artisan_bakery_shop',
    buildingName: 'Old Town General Store & Bookshop',
    type: 'service_desk',
    label: 'Old Town Bookshop & Trail Map Counter',
    promptAction: 'Browse Riverview Maps & Local Books',
    x: -17372,
    y: 12.0,
    z: -7020,
    radius: 3.4,
  },
  {
    id: 'int_rv_park_botanical',
    buildingId: 'bldg_rv_park_pavilion',
    buildingName: 'Riverbend Botanical Park Pavilion',
    type: 'service_desk',
    label: 'Botanical Park River Wildlife Guidepost',
    promptAction: 'Catalogue River Birds & Flora (+$105)',
    x: -17145,
    y: 12.0,
    z: -7244,
    radius: 3.5,
  },
  {
    id: 'int_rv_riverbank_fishing',
    buildingId: 'bldg_rv_tourism_center',
    buildingName: 'Riverbend Parks & Recreation',
    type: 'service_desk',
    label: 'Willow Walk Stone Riverbank Fishing Spot',
    promptAction: 'Fish for Silver River Perch (+$100)',
    x: -17238,
    y: 12.0,
    z: -7162,
    radius: 3.8,
  },
  {
    id: 'int_rv_safety_dispatch',
    buildingId: 'bldg_rv_police_fire',
    buildingName: 'Riverview Public Safety & Civic Depot',
    type: 'computer',
    label: 'Flood-Wall & Bridge Safety Telemetry Desk',
    promptAction: 'Verify River Embankment Sensors (+$135)',
    x: -17374,
    y: 12.0,
    z: -6926,
    radius: 3.5,
  },
  {
    id: 'int_rv_warehouse_dispatch',
    buildingId: 'bldg_rv_logistics_warehouse',
    buildingName: 'Riverview Timber & Storage Warehouse',
    type: 'computer',
    label: 'Timber Logistics & Cargo Manifest Terminal',
    promptAction: 'Process Timber Storage Dispatch (+$145)',
    x: -17034,
    y: 12.0,
    z: -6930,
    radius: 3.5,
  },
  {
    id: 'int_rv_boatworks_repair',
    buildingId: 'bldg_rv_craft_workshop',
    buildingName: 'Riverview Boatworks & Auto Workshop',
    type: 'garage_service',
    label: 'Boatworks & Vehicle Repair Bay',
    promptAction: 'Tune Riverboat & Garage Equipment (+$150)',
    x: -17034,
    y: 12.0,
    z: -6872,
    radius: 3.5,
  },
  {
    id: 'int_rv_apt_lobby',
    buildingId: 'bldg_rv_riverside_apartments',
    buildingName: 'Cedar Bank Residential Apartments',
    type: 'service_desk',
    label: 'Cedar Bank Residential Directory',
    promptAction: 'Greet Riverside Neighborhood Residents',
    x: -17372,
    y: 12.0,
    z: -7244,
    radius: 3.2,
  },
  {
    id: 'int_rv_town_clock_deck',
    buildingId: 'bldg_rv_town_hall',
    buildingName: 'Riverview Town Hall & Clock Spire',
    type: 'computer',
    label: 'Town Hall 2F Clock Spire Observatory',
    promptAction: 'View Riverview Panoramic Clock Gallery (2F)',
    x: -17376,
    y: 16.2,
    z: -7088,
    radius: 3.0,
  },
  {
    id: 'int_rv_college_upper_study',
    buildingId: 'bldg_rv_college',
    buildingName: 'Riverview Liberal Arts College & Library',
    type: 'computer',
    label: 'Upper Library Cartography Table (2F)',
    promptAction: 'Examine Regional River Cartography (2F)',
    x: -17036,
    y: 16.2,
    z: -7088,
    radius: 3.0,
  },
  {
    id: 'int_rv_hospital_recovery_bed',
    buildingId: 'bldg_rv_general_hospital',
    buildingName: 'Riverview Regional General Hospital & Clinic',
    type: 'residence_bed',
    label: 'General Hospital 2F Recovery Suite',
    promptAction: 'Rest in Hospital Recovery Ward (100% Health)',
    x: -17260,
    y: 16.2,
    z: -6926,
    radius: 3.0,
  },
  {
    id: 'int_rv_bridge_viewpoint_bench',
    buildingId: 'bldg_rv_bridgeside_arcade',
    buildingName: 'Commercial Shopping District',
    type: 'seat',
    label: 'Grand Arch Bridge South Overlook Bench',
    promptAction: 'Sit Overlooking Riverview Arch Bridge',
    x: -17230,
    y: 12.0,
    z: -7108,
    radius: 3.0,
  },
  {
    id: 'int_rv_park_willow_bench',
    buildingId: 'bldg_rv_park_pavilion',
    buildingName: 'Parks and Recreation District',
    type: 'seat',
    label: 'Weeping Willow Riverside Bench',
    promptAction: 'Rest Beneath the Riverbank Willows',
    x: -17160,
    y: 12.0,
    z: -7164,
    radius: 3.0,
  },
  {
    id: 'int_rv_square_fountain_bench',
    buildingId: 'bldg_rv_town_hall',
    buildingName: 'Traditional Town Centre',
    type: 'seat',
    label: 'Old Town Square Heritage Bench',
    promptAction: 'Sit in Riverview Town Square',
    x: -17344,
    y: 12.0,
    z: -7074,
    radius: 3.0,
  },
  {
    id: 'int_rv_college_lawn_bench',
    buildingId: 'bldg_rv_college',
    buildingName: 'Educational District',
    type: 'seat',
    label: 'Riverview College Quad Oak Bench',
    promptAction: 'Relax on Riverview College Quad',
    x: -17060,
    y: 12.0,
    z: -7072,
    radius: 3.0,
  },
  {
    id: 'int_rv_oldtown_atm',
    buildingId: 'bldg_rv_town_hall',
    buildingName: 'Traditional Town Centre',
    type: 'bank_atm',
    label: 'Old Town Credit Union ATM',
    promptAction: 'Use Riverview Old Town ATM',
    x: -17392,
    y: 12.0,
    z: -7072,
    radius: 2.8,
  },

  // 4 Route 901 Riverview Town Transit Stops
  ...RIVERVIEW_BUS_STOPS.map((stop) => ({
    id: stop.id,
    buildingId: stop.id,
    buildingName: stop.name,
    type: 'bus_stop' as const,
    label: `Route 901 Riverview Transit — ${stop.name}`,
    promptAction: `Board Route 901 Bus to ${stop.nextStopLabel} ($${stop.fareCredits})`,
    x: stop.pos.x,
    y: 12.0,
    z: stop.pos.z,
    radius: 3.8,
  })),
];
