import { BoundingBox2D } from '../../types/game';
import { ViceBayBusStop, ViceBayInteractable } from './viceBayInteractions';

export type ZenithDistrictId =
  | 'zl_dist_hydro_dam'
  | 'zl_dist_north_marina'
  | 'zl_dist_mirror_pavilion'
  | 'zl_dist_wetland_sanctuary'
  | 'zl_dist_hydrology_campus'
  | 'zl_dist_lakeside_village'
  | 'zl_dist_grand_lodge'
  | 'zl_dist_rowing_bay'
  | 'zl_dist_south_causeway'
  | 'zl_dist_artisan_market'
  | 'zl_dist_mirror_villas'
  | 'zl_dist_pine_bluffs';

export interface ZenithDistrictDefinition {
  id: ZenithDistrictId;
  number: number;
  name: string;
  shortLabel: string;
  accentHex: string;
  category:
    | 'Hydroelectric Dam'
    | 'Grand Marina'
    | 'Eco-Pavilion'
    | 'Wetland Sanctuary'
    | 'Water Research'
    | 'Lakeside Village'
    | 'Grand Resort'
    | 'Rowing Bay'
    | 'Rail & Causeway'
    | 'Artisan Market'
    | 'Mirror Villas'
    | 'Pine Bluffs';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  speedLimitKmh: number;
  elevationBandLabel: string;
  primaryLandmarks: string[];
  description: string;
}

export const ZENITH_CENTER = {
  x: -10400,
  y: 25.0,
  z: -5350,
  radius: 380,
  waterSurfaceY: 22.0,
};

/**
 * PHASE 18 — Complete 12-District Lakeside & Highland Reservoir Masterplan for Zenith Lake
 * (-10400, -5350, Base Plateau Y = 25.0 m, immediately south of the 1.9 km Zenith Lake reservoir basin).
 * Preserves existing island coordinates, Story Campaign Ch 3.2 (Celeste Morgan's Mirror Lake Eco-Pavilion),
 * Dr. David Chen's hydrology lore, Metrovale-Airport Express Rail corridor, and regional highway links.
 */
export const ZENITH_12_DISTRICTS: ZenithDistrictDefinition[] = [
  {
    id: 'zl_dist_hydro_dam',
    number: 1,
    name: 'Zenith Hydroelectric Dam & Spillway',
    shortLabel: 'HYDRO DAM',
    accentHex: '#0284c7',
    category: 'Hydroelectric Dam',
    minX: -10630,
    maxX: -10510,
    minZ: -5580,
    maxZ: -5430,
    centerX: -10570,
    centerZ: -5505,
    speedLimitKmh: 30,
    elevationBandLabel: '22m–25m',
    primaryLandmarks: ['Zenith Hydroelectric Powerhouse & Turbine Hall', 'Reservoir Spillway Arch Overlook'],
    description: 'Clean-energy hydroelectric powerhouse harnessing highland meltwater from Frostpeak Mountains to power northern Urbanverse.',
  },
  {
    id: 'zl_dist_north_marina',
    number: 2,
    name: 'Zenith Grand Marina & Yacht Harbor',
    shortLabel: 'GRAND MARINA',
    accentHex: '#0ea5e9',
    category: 'Grand Marina',
    minX: -10510,
    maxX: -10400,
    minZ: -5580,
    maxZ: -5430,
    centerX: -10455,
    centerZ: -5505,
    speedLimitKmh: 30,
    elevationBandLabel: '22m–25m',
    primaryLandmarks: ['Zenith Grand Marina & Boat Charter Club', 'Zenith Lake Scenic Ferry Pier'],
    description: 'Deep-water timber marina slips, electric lake ferry terminal, lighthouse beacon, and lakeside sailing club.',
  },
  {
    id: 'zl_dist_mirror_pavilion',
    number: 3,
    name: 'Mirror Lake Eco-Pavilion Promenade',
    shortLabel: 'ECO-PAVILION',
    accentHex: '#14b8a6',
    category: 'Eco-Pavilion',
    minX: -10400,
    maxX: -10290,
    minZ: -5580,
    maxZ: -5430,
    centerX: -10345,
    centerZ: -5505,
    speedLimitKmh: 25,
    elevationBandLabel: '22m–25m',
    primaryLandmarks: ['Mirror Lake Eco-Pavilion & Design Gallery', 'Passive-Cooling Reflection Deck'],
    description: 'Celeste Morgan’s celebrated glass-and-cedar lakeside architectural promenade overlooking the calm mirror waters of Zenith Lake.',
  },
  {
    id: 'zl_dist_wetland_sanctuary',
    number: 4,
    name: 'Lakefront Sanctuary & Waterfowl Cove',
    shortLabel: 'SANCTUARY',
    accentHex: '#10b981',
    category: 'Wetland Sanctuary',
    minX: -10290,
    maxX: -10170,
    minZ: -5580,
    maxZ: -5430,
    centerX: -10230,
    centerZ: -5505,
    speedLimitKmh: 25,
    elevationBandLabel: '22m–25m',
    primaryLandmarks: ['Zenith Freshwater Hydrology & Limnology Lab', 'Reed Marsh Birdwatching Boardwalk'],
    description: 'Protected lakeside wetland sanctuary and freshwater limnology research station led by hydrologist Dr. David Chen.',
  },
  {
    id: 'zl_dist_hydrology_campus',
    number: 5,
    name: 'Highland Water Research Campus',
    shortLabel: 'WATER LAB',
    accentHex: '#38bdf8',
    category: 'Water Research',
    minX: -10630,
    maxX: -10510,
    minZ: -5430,
    maxZ: -5280,
    centerX: -10570,
    centerZ: -5355,
    speedLimitKmh: 35,
    elevationBandLabel: '25m',
    primaryLandmarks: ['Highland Water Quality & Watershed Center', 'Zenith Lake Waterfront Medical & Rescue Clinic'],
    description: 'Watershed conservation campus monitoring snowmelt inflow from Frostpeak and operating the lakeside water-rescue clinic.',
  },
  {
    id: 'zl_dist_lakeside_village',
    number: 6,
    name: 'Zenith Lakeside Village & Town Square',
    shortLabel: 'LAKE VILLAGE',
    accentHex: '#6366f1',
    category: 'Lakeside Village',
    minX: -10510,
    maxX: -10400,
    minZ: -5430,
    maxZ: -5280,
    centerX: -10455,
    centerZ: -5355,
    speedLimitKmh: 35,
    elevationBandLabel: '25m',
    primaryLandmarks: ['Zenith Lake Civic Post & Town Hall', 'Harborview Lakefront Bistro & Roastery'],
    description: 'Walkable timber-and-stone civic square anchored by the Zenith Lake Civic Post, clock gazebo, and bustling waterfront cafe.',
  },
  {
    id: 'zl_dist_grand_lodge',
    number: 7,
    name: 'Zenith Lake Grand Hotel & Spa',
    shortLabel: 'GRAND HOTEL',
    accentHex: '#f59e0b',
    category: 'Grand Resort',
    minX: -10400,
    maxX: -10290,
    minZ: -5430,
    maxZ: -5280,
    centerX: -10345,
    centerZ: -5355,
    speedLimitKmh: 30,
    elevationBandLabel: '25m',
    primaryLandmarks: ['Zenith Lake Grand Waterfront Resort & Spa', 'Thermal Lakeside Terrace'],
    description: 'Premier lakeside resort destination with panoramic suites, stone terrace gardens, and direct access to the Eco-Pavilion.',
  },
  {
    id: 'zl_dist_rowing_bay',
    number: 8,
    name: 'Zenith Rowing Club & Regatta Bay',
    shortLabel: 'ROWING BAY',
    accentHex: '#06b6d4',
    category: 'Rowing Bay',
    minX: -10290,
    maxX: -10170,
    minZ: -5430,
    maxZ: -5280,
    centerX: -10230,
    centerZ: -5355,
    speedLimitKmh: 30,
    elevationBandLabel: '22m–25m',
    primaryLandmarks: ['Zenith Lakeside Rowing & Kayak Boathouse', 'Regatta Floating Pier & Kayak Launch'],
    description: 'Community rowing club, wooden scull boathouse, kayak rental docks, and calm freshwater regatta training basin.',
  },
  {
    id: 'zl_dist_south_causeway',
    number: 9,
    name: 'South Causeway & Rail Station',
    shortLabel: 'RAIL DEPOT',
    accentHex: '#64748b',
    category: 'Rail & Causeway',
    minX: -10630,
    maxX: -10510,
    minZ: -5280,
    maxZ: -5120,
    centerX: -10570,
    centerZ: -5200,
    speedLimitKmh: 45,
    elevationBandLabel: '25m',
    primaryLandmarks: ['Zenith South Express Rail & Transit Depot', 'Frostpeak–Riverview Highway Gateway'],
    description: 'Regional transportation gateway connecting the Metrovale–Airport Express Rail line with the Frostpeak Switchback Pass.',
  },
  {
    id: 'zl_dist_artisan_market',
    number: 10,
    name: 'Lakefront Artisan Market & Dining',
    shortLabel: 'MARKET HALL',
    accentHex: '#f97316',
    category: 'Artisan Market',
    minX: -10510,
    maxX: -10400,
    minZ: -5280,
    maxZ: -5120,
    centerX: -10455,
    centerZ: -5200,
    speedLimitKmh: 35,
    elevationBandLabel: '25m',
    primaryLandmarks: ['Zenith Lake Artisan Market & Outfitter Hall', 'Lakeside Stone Amphitheater'],
    description: 'Vibrant highland crafts market, local freshwater produce stalls, and open-air stone amphitheater for evening concerts.',
  },
  {
    id: 'zl_dist_mirror_villas',
    number: 11,
    name: 'Mirror Lake Terraced Villas',
    shortLabel: 'MIRROR VILLAS',
    accentHex: '#8b5cf6',
    category: 'Mirror Villas',
    minX: -10400,
    maxX: -10290,
    minZ: -5280,
    maxZ: -5120,
    centerX: -10345,
    centerZ: -5200,
    speedLimitKmh: 30,
    elevationBandLabel: '25m',
    primaryLandmarks: ['Mirror Lake Architectural Glass Pavilion Villa', 'Cedar Ridge Overlook Terrace'],
    description: 'Contemporary glass-and-timber residential villas perched on landscaped highland terraces facing the lake.',
  },
  {
    id: 'zl_dist_pine_bluffs',
    number: 12,
    name: 'Zenith Pine Bluffs & Campground',
    shortLabel: 'PINE BLUFFS',
    accentHex: '#22c55e',
    category: 'Pine Bluffs',
    minX: -10290,
    maxX: -10170,
    minZ: -5280,
    maxZ: -5120,
    centerX: -10230,
    centerZ: -5200,
    speedLimitKmh: 30,
    elevationBandLabel: '25m',
    primaryLandmarks: ['Pine Bluffs Lakeside Campground & Ranger Lodge', 'Sunset Bluff Campfire Overlook'],
    description: 'Fragrant pine-shaded highland bluffs with timber campground cabins, lakeside trailheads, and sunset firepits.',
  },
];

export function getZenithDistrictAt(x: number, z: number): ZenithDistrictDefinition | null {
  for (let i = 0; i < ZENITH_12_DISTRICTS.length; i++) {
    const d = ZENITH_12_DISTRICTS[i];
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return null;
}

export function isInsideZenithLakeRegion(x: number, z: number): boolean {
  return x >= -10630 && x <= -10170 && z >= -5580 && z <= -5120;
}

export interface ZenithBuildingSpec {
  id: string;
  name: string;
  districtId: ZenithDistrictId;
  category:
    | 'hydro'
    | 'marina'
    | 'pavilion'
    | 'research'
    | 'civic'
    | 'resort'
    | 'rowing'
    | 'transit'
    | 'market'
    | 'villa'
    | 'clinic'
    | 'camp'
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
  roofStyle: 'gable' | 'pavilion_glass' | 'flat_modern' | 'shed_timber' | 'dome_lab' | 'boathouse';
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

type ZenithBuildingInput = Omit<
  ZenithBuildingSpec,
  'baseY' | 'collider' | 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'region' | 'interiorDoorSide' | 'walkInDoor'
> & {
  walkInDoor?: {
    x: number;
    z: number;
    facing: 'north' | 'south' | 'east' | 'west';
  };
};

function makeZenithBuilding(spec: ZenithBuildingInput): ZenithBuildingSpec {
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
    baseY: ZENITH_CENTER.y,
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
 * ROAD GRID & WATERWAY CORRIDORS (strictly excluded from all building footprints):
 * - North-South Avenues: x = -10510 (West Hydro Blvd), x = -10400 (Zenith Central Ave), x = -10290 (East Lakefront Rd), halfWidth = 9m
 * - East-West Boulevards: z = -5430 (Lakefront Promenade Dr), z = -5280 (Highland Causeway Ave), halfWidth = 9m
 * - Northern Marina Canal & Cove Basin: z in [-5580..-5544] (water strip along northern edge)
 * - Eastern Regatta Cove Inlet: x in [-10202..-10170], z in [-5415..-5305]
 */
export const ZENITH_ROAD_CORRIDORS = {
  nsXs: [-10510, -10400, -10290],
  ewZs: [-5430, -5280],
  halfWidth: 9.0,
};

export const ZENITH_WATER_ZONES = {
  northMarinaCove: { minX: -10630, maxX: -10170, minZ: -5580, maxZ: -5544 },
  eastRegattaCove: { minX: -10202, maxX: -10170, minZ: -5415, maxZ: -5305 },
};

/**
 * 15 Enterable Zenith Lake Landmarks (all safely clear of road corridors & water basins).
 * 4 major landmarks include 2-floor lifts (25.0 m <-> 29.2 m).
 */
export const ZENITH_LANDMARK_BUILDINGS: ZenithBuildingSpec[] = [
  // Row 1 (North Waterfront, z ~ -5505..-5472, south of marina water strip z=-5544 & north of z=-5430 road)
  makeZenithBuilding({
    id: 'bldg_zl_hydro_control',
    name: 'Zenith Hydroelectric Powerhouse & Turbine Hall',
    districtId: 'zl_dist_hydro_dam',
    category: 'hydro',
    x: -10574,
    z: -5498,
    width: 30,
    depth: 22,
    height: 11.5,
    floors: 2,
    facadeColor: '#cbd5e1',
    accentColor: '#0284c7',
    roofColor: '#334155',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -10574, z: -5487, facing: 'south' },
    interiorSpawn: { x: -10574, y: 25.0, z: -5495 },
    description: 'Hydroelectric turbine control facility generating renewable electricity from Frostpeak snowmelt.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_grand_marina',
    name: 'Zenith Grand Marina & Boat Charter Club',
    districtId: 'zl_dist_north_marina',
    category: 'marina',
    x: -10466,
    z: -5498,
    width: 26,
    depth: 20,
    height: 8.6,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#0ea5e9',
    roofColor: '#1e3a8a',
    roofStyle: 'boathouse',
    enterable: true,
    walkInDoor: { x: -10466, z: -5488, facing: 'south' },
    interiorSpawn: { x: -10466, y: 25.0, z: -5495 },
    description: 'Lakeside yacht club, electric boat charter desk, and harbor master office overlooking the northern piers.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_ferry_terminal',
    name: 'Zenith Lake Scenic Ferry Terminal',
    districtId: 'zl_dist_north_marina',
    category: 'marina',
    x: -10430,
    z: -5498,
    width: 22,
    depth: 18,
    height: 7.4,
    floors: 1,
    facadeColor: '#f1f5f9',
    accentColor: '#0369a1',
    roofColor: '#0f172a',
    roofStyle: 'pavilion_glass',
    enterable: true,
    walkInDoor: { x: -10430, z: -5489, facing: 'south' },
    interiorSpawn: { x: -10430, y: 25.0, z: -5496 },
    description: 'Glass-walled electric lake ferry terminal offering scenic crossings between Grand Marina and Rowing Bay.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_mirror_eco_pavilion',
    name: 'Mirror Lake Eco-Pavilion & Design Gallery',
    districtId: 'zl_dist_mirror_pavilion',
    category: 'pavilion',
    x: -10346,
    z: -5498,
    width: 32,
    depth: 22,
    height: 10.6,
    floors: 2,
    facadeColor: '#ecfeff',
    accentColor: '#14b8a6',
    roofColor: '#0f766e',
    roofStyle: 'pavilion_glass',
    enterable: true,
    walkInDoor: { x: -10346, z: -5487, facing: 'south' },
    interiorSpawn: { x: -10346, y: 25.0, z: -5495 },
    description: 'Celeste Morgan’s signature cantilevered glass-and-cedar architectural pavilion with passive lake-breeze cooling.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_hydrology_lab',
    name: 'Zenith Freshwater Hydrology & Limnology Lab',
    districtId: 'zl_dist_wetland_sanctuary',
    category: 'research',
    x: -10234,
    z: -5498,
    width: 26,
    depth: 20,
    height: 8.8,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#10b981',
    roofColor: '#065f46',
    roofStyle: 'dome_lab',
    enterable: true,
    walkInDoor: { x: -10234, z: -5488, facing: 'south' },
    interiorSpawn: { x: -10234, y: 25.0, z: -5495 },
    description: 'Dr. David Chen’s freshwater research laboratory tracking alpine runoff, lake clarity, and waterfowl ecology.',
  }),

  // Row 2 (Central Lakeside Town, z ~ -5364..-5352)
  makeZenithBuilding({
    id: 'bldg_zl_water_institute',
    name: 'Highland Water Quality & Watershed Center',
    districtId: 'zl_dist_hydrology_campus',
    category: 'research',
    x: -10574,
    z: -5376,
    width: 26,
    depth: 20,
    height: 8.6,
    floors: 1,
    facadeColor: '#dbeafe',
    accentColor: '#0284c7',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -10574, z: -5366, facing: 'south' },
    interiorSpawn: { x: -10574, y: 25.0, z: -5374 },
    description: 'Municipal watershed engineering center ensuring crystal-clear drinking water across Urbanverse Island.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_lakeside_clinic',
    name: 'Zenith Lake Waterfront Medical & Rescue Clinic',
    districtId: 'zl_dist_hydrology_campus',
    category: 'clinic',
    x: -10574,
    z: -5326,
    width: 24,
    depth: 18,
    height: 7.8,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#ef4444',
    roofColor: '#334155',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -10574, z: -5317, facing: 'south' },
    interiorSpawn: { x: -10574, y: 25.0, z: -5324 },
    description: '24/7 lakeside emergency first-aid clinic and aquatic water-rescue medical station.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_civic_hall',
    name: 'Zenith Lake Civic Post & Town Hall',
    districtId: 'zl_dist_lakeside_village',
    category: 'civic',
    x: -10455,
    z: -5374,
    width: 28,
    depth: 22,
    height: 11.4,
    floors: 2,
    facadeColor: '#f5f5f4',
    accentColor: '#4f46e5',
    roofColor: '#312e81',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -10455, z: -5363, facing: 'south' },
    interiorSpawn: { x: -10455, y: 25.0, z: -5371 },
    description: 'Timber-and-granite civic post housing municipal administration, harbor ranger dispatch, and town gallery.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_bistro_bakery',
    name: 'Harborview Lakefront Bistro & Roastery',
    districtId: 'zl_dist_lakeside_village',
    category: 'market',
    x: -10455,
    z: -5322,
    width: 24,
    depth: 18,
    height: 7.4,
    floors: 1,
    facadeColor: '#fef3c7',
    accentColor: '#d97706',
    roofColor: '#78350f',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -10455, z: -5313, facing: 'south' },
    interiorSpawn: { x: -10455, y: 25.0, z: -5320 },
    description: 'Artisanal waterfront cafe serving smoked lake trout, fresh pastries, and small-batch highland espresso.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_grand_hotel',
    name: 'Zenith Lake Grand Waterfront Resort & Spa',
    districtId: 'zl_dist_grand_lodge',
    category: 'resort',
    x: -10346,
    z: -5356,
    width: 32,
    depth: 26,
    height: 12.2,
    floors: 2,
    facadeColor: '#fefce8',
    accentColor: '#d97706',
    roofColor: '#451a03',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -10346, z: -5343, facing: 'south' },
    interiorSpawn: { x: -10346, y: 25.0, z: -5352 },
    description: 'Five-star stone-and-cedar lakeside grand hotel featuring panoramic lake suites and heated hydro-spa.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_rowing_club',
    name: 'Zenith Lakeside Rowing & Kayak Boathouse',
    districtId: 'zl_dist_rowing_bay',
    category: 'rowing',
    x: -10238,
    z: -5356,
    width: 26,
    depth: 22,
    height: 8.4,
    floors: 1,
    facadeColor: '#ecfeff',
    accentColor: '#06b6d4',
    roofColor: '#155e75',
    roofStyle: 'boathouse',
    enterable: true,
    walkInDoor: { x: -10238, z: -5345, facing: 'south' },
    interiorSpawn: { x: -10238, y: 25.0, z: -5353 },
    description: 'Community wooden scull and kayak boathouse opening directly onto the calm eastern Regatta Cove.',
  }),

  // Row 3 (South Causeway, Market, Villas, Pine Bluffs, z ~ -5205)
  makeZenithBuilding({
    id: 'bldg_zl_rail_station',
    name: 'Zenith South Express Rail & Transit Depot',
    districtId: 'zl_dist_south_causeway',
    category: 'transit',
    x: -10574,
    z: -5204,
    width: 30,
    depth: 22,
    height: 9.6,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#475569',
    roofColor: '#1e293b',
    roofStyle: 'shed_timber',
    enterable: true,
    walkInDoor: { x: -10574, z: -5193, facing: 'south' },
    interiorSpawn: { x: -10574, y: 25.0, z: -5201 },
    description: 'Modern glass-and-timber mountain rail station serving the Metrovale–Airport Express Rail corridor.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_artisan_market',
    name: 'Zenith Lake Artisan Market & Outfitter Hall',
    districtId: 'zl_dist_artisan_market',
    category: 'market',
    x: -10455,
    z: -5204,
    width: 28,
    depth: 22,
    height: 8.6,
    floors: 1,
    facadeColor: '#fff7ed',
    accentColor: '#ea580c',
    roofColor: '#9a3412',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -10455, z: -5193, facing: 'south' },
    interiorSpawn: { x: -10455, y: 25.0, z: -5201 },
    description: 'Highland indoor market hall showcasing lakeside ceramics, woodworking, local honey, and boating gear.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_mirror_villa_gallery',
    name: 'Mirror Lake Architectural Glass Pavilion Villa',
    districtId: 'zl_dist_mirror_villas',
    category: 'villa',
    x: -10346,
    z: -5204,
    width: 28,
    depth: 20,
    height: 8.8,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#7c3aed',
    roofColor: '#3b0764',
    roofStyle: 'pavilion_glass',
    enterable: true,
    walkInDoor: { x: -10346, z: -5194, facing: 'south' },
    interiorSpawn: { x: -10346, y: 25.0, z: -5201 },
    description: 'Flagship modern glass villa showcase with floor-to-ceiling views across Zenith Lake toward Frostpeak.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_campground_lodge',
    name: 'Pine Bluffs Lakeside Campground & Ranger Lodge',
    districtId: 'zl_dist_pine_bluffs',
    category: 'camp',
    x: -10234,
    z: -5204,
    width: 26,
    depth: 20,
    height: 8.2,
    floors: 1,
    facadeColor: '#f0fdf4',
    accentColor: '#16a34a',
    roofColor: '#14532d',
    roofStyle: 'gable',
    enterable: true,
    walkInDoor: { x: -10234, z: -5194, facing: 'south' },
    interiorSpawn: { x: -10234, y: 25.0, z: -5201 },
    description: 'Warm cedar ranger lodge and campground check-in cabin nestled among the lakeside pine bluffs.',
  }),
];

/**
 * 23 Detailed Non-Box Accent & Waterfront Structures (cabins, villas, lighthouse, amphitheater, kiosks, boathouses).
 * Total structures = 15 + 23 = 38. All cleanly spaced away from roads, marina water, and landmarks.
 */
export const ZENITH_ACCENT_STRUCTURES: ZenithBuildingSpec[] = [
  makeZenithBuilding({
    id: 'bldg_zl_dam_turbine_east',
    name: 'Hydro Spillway Intake Tower',
    districtId: 'zl_dist_hydro_dam',
    category: 'accent',
    x: -10536,
    z: -5506,
    width: 14,
    depth: 16,
    height: 12.5,
    floors: 2,
    facadeColor: '#94a3b8',
    accentColor: '#0284c7',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Reinforced concrete intake control tower flanking the Zenith spillway.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_dam_substation',
    name: 'Zenith Clean-Grid Transformer Yard',
    districtId: 'zl_dist_hydro_dam',
    category: 'accent',
    x: -10574,
    z: -5458,
    width: 22,
    depth: 12,
    height: 5.5,
    floors: 1,
    facadeColor: '#64748b',
    accentColor: '#38bdf8',
    roofColor: '#334155',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'High-voltage hydro substation distributing renewable power to Northpoint.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_marina_lighthouse',
    name: 'Zenith Harbor Stone Lighthouse',
    districtId: 'zl_dist_north_marina',
    category: 'accent',
    x: -10492,
    z: -5526,
    width: 10,
    depth: 10,
    height: 17.5,
    floors: 3,
    facadeColor: '#f8fafc',
    accentColor: '#ef4444',
    roofColor: '#0f172a',
    roofStyle: 'dome_lab',
    enterable: false,
    description: 'Rotating freshwater navigation beacon guiding evening lake traffic into Grand Marina.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_marina_chandlery',
    name: 'Marina Boatworks & Repair Shed',
    districtId: 'zl_dist_north_marina',
    category: 'accent',
    x: -10466,
    z: -5458,
    width: 18,
    depth: 12,
    height: 6.0,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#0284c7',
    roofColor: '#1e3a8a',
    roofStyle: 'boathouse',
    enterable: false,
    description: 'Electric boat charging workshop and sail rigging shed.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_pavilion_west_wing',
    name: 'Eco-Pavilion Timber Sculpture Deck',
    districtId: 'zl_dist_mirror_pavilion',
    category: 'accent',
    x: -10378,
    z: -5460,
    width: 14,
    depth: 12,
    height: 5.6,
    floors: 1,
    facadeColor: '#ccfbf1',
    accentColor: '#14b8a6',
    roofColor: '#115e59',
    roofStyle: 'pavilion_glass',
    enterable: false,
    description: 'Open-air architectural exhibition pergola displaying Celeste Morgan’s lakeside blueprints.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_pavilion_east_wing',
    name: 'Mirror Reflection Solar Canopy',
    districtId: 'zl_dist_mirror_pavilion',
    category: 'accent',
    x: -10314,
    z: -5460,
    width: 14,
    depth: 12,
    height: 5.6,
    floors: 1,
    facadeColor: '#ccfbf1',
    accentColor: '#0d9488',
    roofColor: '#134e4a',
    roofStyle: 'pavilion_glass',
    enterable: false,
    description: 'Solar-integrated cedar shade canopy framing views of Frostpeak across the lake.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_wetland_hide_north',
    name: 'Waterfowl Sanctuary Observation Blind',
    districtId: 'zl_dist_wetland_sanctuary',
    category: 'accent',
    x: -10196,
    z: -5512,
    width: 14,
    depth: 12,
    height: 6.2,
    floors: 1,
    facadeColor: '#d9f99d',
    accentColor: '#15803d',
    roofColor: '#14532d',
    roofStyle: 'shed_timber',
    enterable: false,
    description: 'Quiet timber birdwatching hide overlooking the nesting reeds of Waterfowl Cove.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_wetland_sensor_hut',
    name: 'Limnology Telemetry Station',
    districtId: 'zl_dist_wetland_sanctuary',
    category: 'accent',
    x: -10234,
    z: -5458,
    width: 16,
    depth: 12,
    height: 5.8,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#10b981',
    roofColor: '#065f46',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Automated solar-powered lake temperature and oxygen telemetry hut.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_campus_greenhouse',
    name: 'Aquatic Flora Conservation Conservatory',
    districtId: 'zl_dist_hydrology_campus',
    category: 'accent',
    x: -10536,
    z: -5376,
    width: 16,
    depth: 14,
    height: 6.4,
    floors: 1,
    facadeColor: '#ecfeff',
    accentColor: '#10b981',
    roofColor: '#0f766e',
    roofStyle: 'pavilion_glass',
    enterable: false,
    description: 'Glass greenhouse cultivating native shoreline reeds and alpine bog flora.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_rescue_boathouse',
    name: 'Aquatic Rescue Patrol Garage',
    districtId: 'zl_dist_hydrology_campus',
    category: 'accent',
    x: -10536,
    z: -5326,
    width: 16,
    depth: 14,
    height: 6.2,
    floors: 1,
    facadeColor: '#f1f5f9',
    accentColor: '#ef4444',
    roofColor: '#991b1b',
    roofStyle: 'shed_timber',
    enterable: false,
    description: 'Rapid-response amphibious rescue craft bay adjacent to the clinic.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_village_clock_gazebo',
    name: 'Zenith Village Clock Gazebo',
    districtId: 'zl_dist_lakeside_village',
    category: 'accent',
    x: -10424,
    z: -5356,
    width: 12,
    depth: 12,
    height: 11.2,
    floors: 2,
    facadeColor: '#fef3c7',
    accentColor: '#4f46e5',
    roofColor: '#312e81',
    roofStyle: 'dome_lab',
    enterable: false,
    description: 'Historic timber-and-copper town square clock pavilion.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_village_post_office',
    name: 'Zenith Lake Postal & Tourist Kiosk',
    districtId: 'zl_dist_lakeside_village',
    category: 'accent',
    x: -10486,
    z: -5356,
    width: 14,
    depth: 14,
    height: 6.6,
    floors: 1,
    facadeColor: '#f5f5f4',
    accentColor: '#0284c7',
    roofColor: '#1e3a8a',
    roofStyle: 'gable',
    enterable: false,
    description: 'Neighborhood post office and lakeside visitor map kiosk.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_resort_spa_west',
    name: 'Zenith Thermal Cedar Spa Pavilion',
    districtId: 'zl_dist_grand_lodge',
    category: 'accent',
    x: -10346,
    z: -5398,
    width: 24,
    depth: 14,
    height: 6.2,
    floors: 1,
    facadeColor: '#fef9c3',
    accentColor: '#b45309',
    roofColor: '#78350f',
    roofStyle: 'pavilion_glass',
    enterable: false,
    description: 'Heated mineral pools and cedar sauna decks overlooking the lake.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_resort_garden_lodge',
    name: 'Grand Hotel Garden Tea House',
    districtId: 'zl_dist_grand_lodge',
    category: 'accent',
    x: -10346,
    z: -5312,
    width: 20,
    depth: 12,
    height: 5.8,
    floors: 1,
    facadeColor: '#fffbeb',
    accentColor: '#d97706',
    roofColor: '#78350f',
    roofStyle: 'gable',
    enterable: false,
    description: 'Sunlit glass conservatory serving afternoon highland tea.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_rowing_scull_rack',
    name: 'Regatta Shell & Kayak Storage Pavilion',
    districtId: 'zl_dist_rowing_bay',
    category: 'accent',
    x: -10256,
    z: -5398,
    width: 18,
    depth: 12,
    height: 5.4,
    floors: 1,
    facadeColor: '#e0f2fe',
    accentColor: '#0891b2',
    roofColor: '#155e75',
    roofStyle: 'boathouse',
    enterable: false,
    description: 'Open-sided cedar rack house storing racing shells and tandem kayaks.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_rowing_judges_tower',
    name: 'Zenith Regatta Finish Line Tower',
    districtId: 'zl_dist_rowing_bay',
    category: 'accent',
    x: -10220,
    z: -5312,
    width: 10,
    depth: 10,
    height: 11.0,
    floors: 2,
    facadeColor: '#f8fafc',
    accentColor: '#06b6d4',
    roofColor: '#0e7490',
    roofStyle: 'shed_timber',
    enterable: false,
    description: 'Elevated timing and commentary tower for seasonal lake regattas.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_rail_freight_shed',
    name: 'Causeway Express Baggage & Bike Hub',
    districtId: 'zl_dist_south_causeway',
    category: 'accent',
    x: -10536,
    z: -5204,
    width: 16,
    depth: 16,
    height: 6.4,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#475569',
    roofColor: '#1e293b',
    roofStyle: 'shed_timber',
    enterable: false,
    description: 'Electric bike rental and regional rail baggage transfer pavilion.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_causeway_overlook_chalet',
    name: 'South Causeway Highway Rest Chalet',
    districtId: 'zl_dist_south_causeway',
    category: 'accent',
    x: -10574,
    z: -5154,
    width: 24,
    depth: 14,
    height: 6.8,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#0284c7',
    roofColor: '#334155',
    roofStyle: 'gable',
    enterable: false,
    description: 'Scenic travelers’ rest stop at the southern highway entrance to Zenith Lake.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_amphitheater_shell',
    name: 'Zenith Lakeside Stone Amphitheater Shell',
    districtId: 'zl_dist_artisan_market',
    category: 'accent',
    x: -10455,
    z: -5154,
    width: 26,
    depth: 16,
    height: 7.2,
    floors: 1,
    facadeColor: '#fed7aa',
    accentColor: '#ea580c',
    roofColor: '#7c2d12',
    roofStyle: 'pavilion_glass',
    enterable: false,
    description: 'Acoustic timber-and-stone performance stage hosting summer lakefront concerts.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_mirror_villa_north',
    name: 'Terrace Glass Residence A',
    districtId: 'zl_dist_mirror_villas',
    category: 'accent',
    x: -10346,
    z: -5246,
    width: 22,
    depth: 14,
    height: 7.4,
    floors: 2,
    facadeColor: '#f5f3ff',
    accentColor: '#8b5cf6',
    roofColor: '#4c1d95',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Cantilevered modernist lakefront villa with cedar louver terrace.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_mirror_villa_south',
    name: 'Terrace Glass Residence B',
    districtId: 'zl_dist_mirror_villas',
    category: 'accent',
    x: -10346,
    z: -5154,
    width: 22,
    depth: 14,
    height: 7.6,
    floors: 2,
    facadeColor: '#f5f3ff',
    accentColor: '#7c3aed',
    roofColor: '#3b0764',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Solar-roofed hillside glass residence overlooking Mirror Lake Promenade.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_pine_cabin_north',
    name: 'Pine Bluffs Timber Cabin #1',
    districtId: 'zl_dist_pine_bluffs',
    category: 'accent',
    x: -10234,
    z: -5248,
    width: 16,
    depth: 12,
    height: 6.2,
    floors: 1,
    facadeColor: '#dcfce7',
    accentColor: '#16a34a',
    roofColor: '#14532d',
    roofStyle: 'gable',
    enterable: false,
    description: 'Cozy lakeview cedar rental cabin surrounded by highland pines.',
  }),
  makeZenithBuilding({
    id: 'bldg_zl_pine_cabin_south',
    name: 'Pine Bluffs Timber Cabin #2',
    districtId: 'zl_dist_pine_bluffs',
    category: 'accent',
    x: -10234,
    z: -5154,
    width: 16,
    depth: 12,
    height: 6.2,
    floors: 1,
    facadeColor: '#dcfce7',
    accentColor: '#15803d',
    roofColor: '#14532d',
    roofStyle: 'gable',
    enterable: false,
    description: 'Scenic bluff-edge timber cabin steps from the Sunset Firepit Overlook.',
  }),
];

export const ALL_ZENITH_BUILDINGS: ZenithBuildingSpec[] = [
  ...ZENITH_LANDMARK_BUILDINGS,
  ...ZENITH_ACCENT_STRUCTURES,
];

/**
 * 4 Route 801 Zenith Lakefront Shuttle Stops (clockwise scenic loop around Zenith Lake).
 */
export const ZENITH_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_zl_marina_ferry',
    name: 'Zenith Grand Marina & Ferry Plaza',
    district: 'Zenith Grand Marina & Yacht Harbor',
    pos: { x: -10424, y: 25.0, z: -5442 },
    nextStopId: 'bus_stop_zl_rowing_bay',
    nextStopLabel: 'Regatta Rowing Bay',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_zl_rowing_bay',
    name: 'Regatta Rowing Bay & Grand Hotel',
    district: 'Zenith Rowing Club & Regatta Bay',
    pos: { x: -10278, y: 25.0, z: -5355 },
    nextStopId: 'bus_stop_zl_rail_depot',
    nextStopLabel: 'Zenith South Rail Depot',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_zl_rail_depot',
    name: 'Zenith South Rail & Artisan Market',
    district: 'South Causeway & Rail Station',
    pos: { x: -10498, y: 25.0, z: -5268 },
    nextStopId: 'bus_stop_zl_village_square',
    nextStopLabel: 'Lakeside Village Civic Square',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_zl_village_square',
    name: 'Lakeside Village Civic Square',
    district: 'Zenith Lakeside Village & Town Square',
    pos: { x: -10412, y: 25.0, z: -5355 },
    nextStopId: 'bus_stop_zl_marina_ferry',
    nextStopLabel: 'Zenith Grand Marina & Ferry Plaza',
    fareCredits: 5,
  },
];

export interface ZenithOperationsState {
  hydroCalibrationsCompleted: number;
  ecoPavilionStudiesLogged: number;
  hydrologySamplesAnalyzed: number;
  ferryCrossingsCompleted: number;
  rowingLapsCompleted: number;
  fishCaught: number;
  waterfowlSightings: number;
  resortStaysBooked: number;
  campReservations: number;
  totalLakeRevenueEarned: number;
  lastEventSummary: string;
}

export interface ZenithInteractionResult {
  message: string;
  creditDelta?: number;
  healthRestore?: number;
  teleportTarget?: { x: number; y: number; z: number };
}

export class ZenithLakeOperationsEngine {
  private state: ZenithOperationsState = {
    hydroCalibrationsCompleted: 0,
    ecoPavilionStudiesLogged: 0,
    hydrologySamplesAnalyzed: 0,
    ferryCrossingsCompleted: 0,
    rowingLapsCompleted: 0,
    fishCaught: 0,
    waterfowlSightings: 0,
    resortStaysBooked: 0,
    campReservations: 0,
    totalLakeRevenueEarned: 0,
    lastEventSummary: 'Zenith Lake reservoir calm at 22.0m; hydroelectric turbines & electric ferry active.',
  };

  public getState(): ZenithOperationsState {
    return { ...this.state };
  }

  public executeInteraction(interactableId: string): ZenithInteractionResult | null {
    switch (interactableId) {
      case 'int_zl_hydro_turbine_console': {
        this.state.hydroCalibrationsCompleted += 1;
        this.state.totalLakeRevenueEarned += 165;
        this.state.lastEventSummary = `Hydroelectric Spillway Turbine #${this.state.hydroCalibrationsCompleted} balanced at 98.4% efficiency.`;
        return {
          message: `Zenith Hydroelectric Powerhouse: Spillway turbine flow calibrated for Frostpeak snowmelt (+$165).`,
          creditDelta: 165,
        };
      }
      case 'int_zl_eco_pavilion_study': {
        this.state.ecoPavilionStudiesLogged += 1;
        this.state.totalLakeRevenueEarned += 155;
        this.state.lastEventSummary = `Mirror Lake Eco-Pavilion golden-hour passive cooling study #${this.state.ecoPavilionStudiesLogged} logged.`;
        return {
          message: `Celeste’s Mirror Lake Eco-Pavilion: Recorded lakeside solar reflection & passive cooling telemetry (+$155).`,
          creditDelta: 155,
        };
      }
      case 'int_zl_hydrology_water_sample': {
        this.state.hydrologySamplesAnalyzed += 1;
        this.state.totalLakeRevenueEarned += 160;
        this.state.lastEventSummary = `Dr. David Chen’s Limnology Lab logged water clarity sample #${this.state.hydrologySamplesAnalyzed} (pH 7.4, pristine).`;
        return {
          message: `Zenith Hydrology Lab: Analyzed glacial reservoir clarity & dissolved oxygen with Dr. Chen (+$160).`,
          creditDelta: 160,
        };
      }
      case 'int_zl_watershed_telemetry': {
        this.state.hydrologySamplesAnalyzed += 1;
        this.state.totalLakeRevenueEarned += 145;
        this.state.lastEventSummary = 'Highland Watershed telemetry synced across Riverview & Lakewood outflow gates.';
        return {
          message: `Highland Water Center: Synchronized reservoir outflow gates to Riverview & Lakewood (+$145).`,
          creditDelta: 145,
        };
      }
      case 'int_zl_ferry_board_east': {
        this.state.ferryCrossingsCompleted += 1;
        this.state.lastEventSummary = `Boarded Electric Lake Ferry from Grand Marina to Rowing Bay Pier (crossing #${this.state.ferryCrossingsCompleted}).`;
        return {
          message: `Zenith Scenic Ferry: Smooth electric crossing across the harbor to Rowing Bay Pier ($12).`,
          creditDelta: -12,
          healthRestore: 10,
          teleportTarget: { x: -10238, y: 25.0, z: -5339 },
        };
      }
      case 'int_zl_ferry_board_west': {
        this.state.ferryCrossingsCompleted += 1;
        this.state.lastEventSummary = `Boarded Electric Lake Ferry from Rowing Bay back to Grand Marina Terminal (crossing #${this.state.ferryCrossingsCompleted}).`;
        return {
          message: `Zenith Scenic Ferry: Returned across Zenith Lake to Grand Marina Terminal ($12).`,
          creditDelta: -12,
          healthRestore: 10,
          teleportTarget: { x: -10430, y: 25.0, z: -5483 },
        };
      }
      case 'int_zl_rowing_regatta_lap': {
        this.state.rowingLapsCompleted += 1;
        this.state.totalLakeRevenueEarned += 110;
        this.state.lastEventSummary = `Completed Regatta Bay sculling & kayak training circuit #${this.state.rowingLapsCompleted}.`;
        return {
          message: `Zenith Rowing Club: Completed scenic freshwater kayak & scull training circuit (+$110, +25 Health).`,
          creditDelta: 110,
          healthRestore: 25,
        };
      }
      case 'int_zl_marina_pier_fishing': {
        this.state.fishCaught += 1;
        this.state.totalLakeRevenueEarned += 105;
        this.state.lastEventSummary = `Landed Highland Rainbow Trout #${this.state.fishCaught} off Grand Marina timber pier.`;
        return {
          message: `Zenith Grand Marina Pier: Caught a glistening Highland Rainbow Trout (+$105).`,
          creditDelta: 105,
        };
      }
      case 'int_zl_wetland_birdwatch': {
        this.state.waterfowlSightings += 1;
        this.state.totalLakeRevenueEarned += 115;
        this.state.lastEventSummary = `Catalogued Great Blue Herons & highland swans at Waterfowl Cove (#${this.state.waterfowlSightings}).`;
        return {
          message: `Waterfowl Sanctuary Boardwalk: Catalogued migrating lake swans and herons (+$115).`,
          creditDelta: 115,
        };
      }
      case 'int_zl_grand_hotel_checkin': {
        this.state.resortStaysBooked += 1;
        this.state.lastEventSummary = `Checked into Zenith Lake Grand Waterfront Suite (#${this.state.resortStaysBooked}).`;
        return {
          message: `Zenith Lake Grand Resort: Checked into Lakeview Panoramic Suite with thermal spa access ($75).`,
          creditDelta: -75,
          healthRestore: 65,
        };
      }
      case 'int_zl_grand_hotel_bed': {
        this.state.lastEventSummary = 'Rested overnight in Zenith Lake Grand Resort Lakeview Suite.';
        return {
          message: `Zenith Lake Grand Resort Suite: Woke refreshed to calm morning lake reflections (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_zl_bistro_order': {
        this.state.lastEventSummary = 'Enjoyed smoked lake trout toast and highland roast espresso at Harborview Bistro.';
        return {
          message: `Harborview Lakefront Bistro: Enjoyed smoked trout & freshly roasted highland espresso ($24, +40 Health).`,
          creditDelta: -24,
          healthRestore: 40,
        };
      }
      case 'int_zl_clinic_care': {
        this.state.lastEventSummary = 'Received complimentary waterfront first-aid & wellness check at Zenith Medical Clinic.';
        return {
          message: `Zenith Lake Waterfront Clinic: Full medical & aquatic rescue wellness check complete (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_zl_campground_checkin': {
        this.state.campReservations += 1;
        this.state.lastEventSummary = `Reserved Pine Bluffs Lakeside Cabin & Sunset Firepit (#${this.state.campReservations}).`;
        return {
          message: `Pine Bluffs Campground Lodge: Reserved pine-shaded lakeview cabin & firepit ($45, +45 Health).`,
          creditDelta: -45,
          healthRestore: 45,
        };
      }
      case 'int_zl_campground_bed': {
        this.state.lastEventSummary = 'Slept under the stars at Pine Bluffs Lakeside Campground.';
        return {
          message: `Pine Bluffs Campground: Rested beneath whispering highland pines (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_zl_rail_ticket_kiosk': {
        this.state.lastEventSummary = 'Checked Metrovale–Airport Express Rail live timetable at Zenith South Depot.';
        return {
          message: `Zenith South Express Rail: Next express trains depart in 8 min to Metrovale and 11 min to Urbanverse Airport.`,
        };
      }
      case 'int_zl_civic_directory': {
        this.state.lastEventSummary = 'Consulted Zenith Lake Civic Post watershed & harbor notices.';
        return {
          message: `Zenith Lake Civic Post: Reservoir level steady at 22.0m, ferry on schedule, all 12 districts open.`,
        };
      }
      case 'int_zl_artisan_showcase': {
        this.state.totalLakeRevenueEarned += 90;
        this.state.lastEventSummary = 'Supported local highland crafts & appraised ceramic works at Zenith Artisan Market.';
        return {
          message: `Zenith Artisan Market: Curated local lakefront ceramics & timber craft exhibit (+$90).`,
          creditDelta: 90,
        };
      }
      case 'int_zl_mirror_villa_tour': {
        this.state.lastEventSummary = 'Toured Mirror Lake Architectural Glass Villa & passive-solar atrium.';
        return {
          message: `Mirror Lake Glass Villa: Floor-to-ceiling panoramic views span Zenith Lake and the 567m Frostpeak peaks.`,
        };
      }
      case 'int_zl_marina_bench':
      case 'int_zl_pavilion_bench':
      case 'int_zl_village_bench':
      case 'int_zl_bluffs_campfire_bench': {
        this.state.lastEventSummary = 'Paused by the tranquil waters of Zenith Lake.';
        return {
          message: `Relaxed beside the shimmering alpine waters of Zenith Lake (+15 Health).`,
          healthRestore: 15,
        };
      }
      case 'int_zl_pavilion_upper_deck': {
        this.state.lastEventSummary = 'Inspected Celeste Morgan’s architectural model gallery on Eco-Pavilion 2F.';
        return {
          message: `Mirror Lake Eco-Pavilion (2F): Panoramic glass deck overlooking the entire 1.9 km Zenith Lake basin.`,
        };
      }
      case 'int_zl_village_atm': {
        this.state.lastEventSummary = 'Accessed Zenith Lakeside Village credit ATM.';
        return {
          message: `Zenith Lakeside Village ATM: Account verified and synchronized with Urbanverse Reserve Bank.`,
        };
      }
      default:
        return null;
    }
  }
}

export const zenithOperations = new ZenithLakeOperationsEngine();

/**
 * 52 Functional Zenith Lake Interactables:
 * - 15 walk-in building doors
 * - 8 two-floor lifts (25.0 m <-> 29.2 m)
 * - 25 stateful lakefront, hydro, eco-pavilion, ferry, rowing, fishing, hospitality & civic interactables
 * - 4 Route 801 Lakefront Shuttle stops
 */
export const ZENITH_INTERACTABLES: ViceBayInteractable[] = [
  // 15 Walk-In Building Doors
  ...ZENITH_LANDMARK_BUILDINGS.map((b) => ({
    id: `door_${b.id}`,
    buildingId: b.id,
    buildingName: b.name,
    type: 'door' as const,
    label: `Enter ${b.name}`,
    promptAction: `Open ${b.name} Door`,
    x: b.walkInDoor!.x,
    y: 25.0,
    z: b.walkInDoor!.z,
    radius: 3.1,
  })),

  // 8 Two-Floor Lifts (25.0 m <-> 29.2 m)
  {
    id: 'int_zl_hydro_elev_g',
    buildingId: 'bldg_zl_hydro_control',
    buildingName: 'Zenith Hydroelectric Powerhouse & Turbine Hall',
    type: 'elevator',
    label: 'Hydro Powerhouse Upper Control Gallery Lift',
    promptAction: 'Ride Lift to Turbine Control Gallery (2F)',
    x: -10564,
    y: 25.0,
    z: -5498,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -10564, y: 29.2, z: -5498 },
  },
  {
    id: 'int_zl_hydro_elev_f2',
    buildingId: 'bldg_zl_hydro_control',
    buildingName: 'Zenith Hydroelectric Powerhouse & Turbine Hall',
    type: 'elevator',
    label: 'Hydro Powerhouse Ground Floor Lift',
    promptAction: 'Ride Lift to Turbine Hall (1F)',
    x: -10564,
    y: 29.2,
    z: -5498,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -10564, y: 25.0, z: -5498 },
  },
  {
    id: 'int_zl_pavilion_elev_g',
    buildingId: 'bldg_zl_mirror_eco_pavilion',
    buildingName: 'Mirror Lake Eco-Pavilion & Design Gallery',
    type: 'elevator',
    label: 'Eco-Pavilion Panorama Gallery Lift',
    promptAction: 'Ride Lift to Architectural Panorama Deck (2F)',
    x: -10336,
    y: 25.0,
    z: -5498,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -10336, y: 29.2, z: -5498 },
  },
  {
    id: 'int_zl_pavilion_elev_f2',
    buildingId: 'bldg_zl_mirror_eco_pavilion',
    buildingName: 'Mirror Lake Eco-Pavilion & Design Gallery',
    type: 'elevator',
    label: 'Eco-Pavilion Ground Atrium Lift',
    promptAction: 'Ride Lift to Reflection Atrium (1F)',
    x: -10336,
    y: 29.2,
    z: -5498,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -10336, y: 25.0, z: -5498 },
  },
  {
    id: 'int_zl_civic_elev_g',
    buildingId: 'bldg_zl_civic_hall',
    buildingName: 'Zenith Lake Civic Post & Town Hall',
    type: 'elevator',
    label: 'Civic Hall Council Chambers Lift',
    promptAction: 'Ride Lift to Council Chambers (2F)',
    x: -10446,
    y: 25.0,
    z: -5374,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -10446, y: 29.2, z: -5374 },
  },
  {
    id: 'int_zl_civic_elev_f2',
    buildingId: 'bldg_zl_civic_hall',
    buildingName: 'Zenith Lake Civic Post & Town Hall',
    type: 'elevator',
    label: 'Civic Hall Main Lobby Lift',
    promptAction: 'Ride Lift to Town Hall Lobby (1F)',
    x: -10446,
    y: 29.2,
    z: -5374,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -10446, y: 25.0, z: -5374 },
  },
  {
    id: 'int_zl_hotel_elev_g',
    buildingId: 'bldg_zl_grand_hotel',
    buildingName: 'Zenith Lake Grand Waterfront Resort & Spa',
    type: 'elevator',
    label: 'Grand Resort Lakeview Suites Lift',
    promptAction: 'Ride Lift to Lakeview Suites (2F)',
    x: -10336,
    y: 25.0,
    z: -5356,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -10336, y: 29.2, z: -5356 },
  },
  {
    id: 'int_zl_hotel_elev_f2',
    buildingId: 'bldg_zl_grand_hotel',
    buildingName: 'Zenith Lake Grand Waterfront Resort & Spa',
    type: 'elevator',
    label: 'Grand Resort Lobby Lift',
    promptAction: 'Ride Lift to Grand Lobby (1F)',
    x: -10336,
    y: 29.2,
    z: -5356,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -10336, y: 25.0, z: -5356 },
  },

  // 25 Stateful Lakefront, Hydro, Eco-Pavilion, Ferry, Rowing, Fishing & Civic Interactables
  {
    id: 'int_zl_hydro_turbine_console',
    buildingId: 'bldg_zl_hydro_control',
    buildingName: 'Zenith Hydroelectric Powerhouse & Turbine Hall',
    type: 'computer',
    label: 'Hydroelectric Spillway Turbine Console',
    promptAction: 'Calibrate Spillway Turbine Flow (+$165)',
    x: -10582,
    y: 25.0,
    z: -5498,
    radius: 3.5,
  },
  {
    id: 'int_zl_eco_pavilion_study',
    buildingId: 'bldg_zl_mirror_eco_pavilion',
    buildingName: 'Mirror Lake Eco-Pavilion & Design Gallery',
    type: 'computer',
    label: 'Celeste Morgan Passive-Cooling & Light Study Desk',
    promptAction: 'Log Eco-Pavilion Architectural Study (+$155)',
    x: -10354,
    y: 25.0,
    z: -5498,
    radius: 3.5,
  },
  {
    id: 'int_zl_hydrology_water_sample',
    buildingId: 'bldg_zl_hydrology_lab',
    buildingName: 'Zenith Freshwater Hydrology & Limnology Lab',
    type: 'computer',
    label: 'Dr. David Chen Limnology Water Analysis Bench',
    promptAction: 'Analyze Zenith Lake Water Sample (+$160)',
    x: -10238,
    y: 25.0,
    z: -5498,
    radius: 3.5,
  },
  {
    id: 'int_zl_watershed_telemetry',
    buildingId: 'bldg_zl_water_institute',
    buildingName: 'Highland Water Quality & Watershed Center',
    type: 'computer',
    label: 'Highland Watershed Outflow Gate Terminal',
    promptAction: 'Sync Regional Watershed Gates (+$145)',
    x: -10578,
    y: 25.0,
    z: -5376,
    radius: 3.4,
  },
  {
    id: 'int_zl_ferry_board_east',
    buildingId: 'bldg_zl_ferry_terminal',
    buildingName: 'Zenith Lake Scenic Ferry Terminal',
    type: 'service_desk',
    label: 'Electric Lake Ferry Eastbound Gate',
    promptAction: 'Board Scenic Ferry to Rowing Bay Pier ($12)',
    x: -10430,
    y: 25.0,
    z: -5498,
    radius: 3.6,
  },
  {
    id: 'int_zl_ferry_board_west',
    buildingId: 'bldg_zl_rowing_club',
    buildingName: 'Zenith Lakeside Rowing & Kayak Boathouse',
    type: 'service_desk',
    label: 'Electric Lake Ferry Westbound Pier Gate',
    promptAction: 'Board Scenic Ferry to Grand Marina ($12)',
    x: -10228,
    y: 25.0,
    z: -5356,
    radius: 3.6,
  },
  {
    id: 'int_zl_rowing_regatta_lap',
    buildingId: 'bldg_zl_rowing_club',
    buildingName: 'Zenith Lakeside Rowing & Kayak Boathouse',
    type: 'service_desk',
    label: 'Regatta Bay Scull & Kayak Launch Dock',
    promptAction: 'Launch Kayak & Rowing Training Circuit (+$110, +25 Health)',
    x: -10244,
    y: 25.0,
    z: -5356,
    radius: 3.8,
  },
  {
    id: 'int_zl_marina_pier_fishing',
    buildingId: 'bldg_zl_grand_marina',
    buildingName: 'Zenith Grand Marina & Boat Charter Club',
    type: 'service_desk',
    label: 'Grand Marina Timber Fishing Pier',
    promptAction: 'Fish for Highland Rainbow Trout (+$105)',
    x: -10466,
    y: 25.0,
    z: -5536,
    radius: 4.0,
  },
  {
    id: 'int_zl_wetland_birdwatch',
    buildingId: 'bldg_zl_hydrology_lab',
    buildingName: 'Lakefront Sanctuary & Waterfowl Cove',
    type: 'service_desk',
    label: 'Waterfowl Cove Birdwatching Scope',
    promptAction: 'Observe & Log Lake Swans & Herons (+$115)',
    x: -10208,
    y: 25.0,
    z: -5532,
    radius: 3.8,
  },
  {
    id: 'int_zl_grand_hotel_checkin',
    buildingId: 'bldg_zl_grand_hotel',
    buildingName: 'Zenith Lake Grand Waterfront Resort & Spa',
    type: 'service_desk',
    label: 'Zenith Grand Resort Front Concierge',
    promptAction: 'Check into Lakeview Grand Suite ($75)',
    x: -10352,
    y: 25.0,
    z: -5354,
    radius: 3.5,
  },
  {
    id: 'int_zl_grand_hotel_bed',
    buildingId: 'bldg_zl_grand_hotel',
    buildingName: 'Zenith Lake Grand Waterfront Resort & Spa',
    type: 'residence_bed',
    label: 'Grand Resort Lakeview Suite Bed',
    promptAction: 'Rest in Lakeview Suite (100% Health)',
    x: -10354,
    y: 29.2,
    z: -5360,
    radius: 3.0,
  },
  {
    id: 'int_zl_bistro_order',
    buildingId: 'bldg_zl_bistro_bakery',
    buildingName: 'Harborview Lakefront Bistro & Roastery',
    type: 'restaurant',
    label: 'Harborview Smoked Trout & Espresso Bar',
    promptAction: 'Order Lakefront Brunch & Espresso ($24)',
    x: -10458,
    y: 25.0,
    z: -5322,
    radius: 3.4,
  },
  {
    id: 'int_zl_clinic_care',
    buildingId: 'bldg_zl_lakeside_clinic',
    buildingName: 'Zenith Lake Waterfront Medical & Rescue Clinic',
    type: 'hospital_care',
    label: 'Waterfront Medical & Rescue Triage Desk',
    promptAction: 'Receive Free Lakeside Wellness Care (100% Health)',
    x: -10576,
    y: 25.0,
    z: -5326,
    radius: 3.4,
  },
  {
    id: 'int_zl_campground_checkin',
    buildingId: 'bldg_zl_campground_lodge',
    buildingName: 'Pine Bluffs Lakeside Campground & Ranger Lodge',
    type: 'service_desk',
    label: 'Pine Bluffs Campground Check-In Counter',
    promptAction: 'Reserve Lakeside Pine Cabin ($45)',
    x: -10238,
    y: 25.0,
    z: -5204,
    radius: 3.4,
  },
  {
    id: 'int_zl_campground_bed',
    buildingId: 'bldg_zl_campground_lodge',
    buildingName: 'Pine Bluffs Lakeside Campground & Ranger Lodge',
    type: 'residence_bed',
    label: 'Pine Bluffs Cedar Cabin Bunk',
    promptAction: 'Rest Overnight at Pine Bluffs (100% Health)',
    x: -10228,
    y: 25.0,
    z: -5208,
    radius: 3.0,
  },
  {
    id: 'int_zl_rail_ticket_kiosk',
    buildingId: 'bldg_zl_rail_station',
    buildingName: 'Zenith South Express Rail & Transit Depot',
    type: 'computer',
    label: 'Express Rail Timetable & Ticket Terminal',
    promptAction: 'Check Metrovale–Airport Express Rail Schedule',
    x: -10576,
    y: 25.0,
    z: -5204,
    radius: 3.5,
  },
  {
    id: 'int_zl_civic_directory',
    buildingId: 'bldg_zl_civic_hall',
    buildingName: 'Zenith Lake Civic Post & Town Hall',
    type: 'service_desk',
    label: 'Zenith Civic Post Watershed & Harbor Desk',
    promptAction: 'Inspect Zenith Lake Civic & Reservoir Report',
    x: -10460,
    y: 25.0,
    z: -5374,
    radius: 3.4,
  },
  {
    id: 'int_zl_artisan_showcase',
    buildingId: 'bldg_zl_artisan_market',
    buildingName: 'Zenith Lake Artisan Market & Outfitter Hall',
    type: 'service_desk',
    label: 'Highland Ceramics & Timber Craft Counter',
    promptAction: 'Curate Lakefront Artisan Exhibit (+$90)',
    x: -10458,
    y: 25.0,
    z: -5204,
    radius: 3.4,
  },
  {
    id: 'int_zl_mirror_villa_tour',
    buildingId: 'bldg_zl_mirror_villa_gallery',
    buildingName: 'Mirror Lake Architectural Glass Pavilion Villa',
    type: 'service_desk',
    label: 'Mirror Lake Villa Architectural Showcase',
    promptAction: 'Tour Glass Pavilion Lakefront Residence',
    x: -10348,
    y: 25.0,
    z: -5204,
    radius: 3.4,
  },
  {
    id: 'int_zl_marina_bench',
    buildingId: 'bldg_zl_grand_marina',
    buildingName: 'Zenith Grand Marina & Boat Charter Club',
    type: 'seat',
    label: 'Grand Marina Cedar Promenade Bench',
    promptAction: 'Sit Overlooking Zenith Marina Harbor',
    x: -10448,
    y: 25.0,
    z: -5530,
    radius: 3.0,
  },
  {
    id: 'int_zl_pavilion_bench',
    buildingId: 'bldg_zl_mirror_eco_pavilion',
    buildingName: 'Mirror Lake Eco-Pavilion & Design Gallery',
    type: 'seat',
    label: 'Mirror Reflection Terrace Bench',
    promptAction: 'Pause on Celeste’s Lakefront Reflection Deck',
    x: -10346,
    y: 25.0,
    z: -5532,
    radius: 3.0,
  },
  {
    id: 'int_zl_village_bench',
    buildingId: 'bldg_zl_civic_hall',
    buildingName: 'Zenith Lake Civic Post & Town Hall',
    type: 'seat',
    label: 'Lakeside Town Square Fountain Bench',
    promptAction: 'Sit on Lakeside Village Square Bench',
    x: -10434,
    y: 25.0,
    z: -5356,
    radius: 3.0,
  },
  {
    id: 'int_zl_bluffs_campfire_bench',
    buildingId: 'bldg_zl_campground_lodge',
    buildingName: 'Pine Bluffs Lakeside Campground & Ranger Lodge',
    type: 'seat',
    label: 'Sunset Bluff Stone Campfire Bench',
    promptAction: 'Relax by the Pine Bluffs Campfire',
    x: -10234,
    y: 25.0,
    z: -5174,
    radius: 3.2,
  },
  {
    id: 'int_zl_pavilion_upper_deck',
    buildingId: 'bldg_zl_mirror_eco_pavilion',
    buildingName: 'Mirror Lake Eco-Pavilion & Design Gallery',
    type: 'computer',
    label: 'Eco-Pavilion 2F Panoramic Blueprint Table',
    promptAction: 'Inspect Celeste’s Mirror Lake Blueprints (2F)',
    x: -10354,
    y: 29.2,
    z: -5498,
    radius: 3.0,
  },
  {
    id: 'int_zl_village_atm',
    buildingId: 'bldg_zl_civic_hall',
    buildingName: 'Zenith Lake Civic Post & Town Hall',
    type: 'bank_atm',
    label: 'Zenith Lakeside Village ATM',
    promptAction: 'Use Zenith Lake ATM',
    x: -10442,
    y: 25.0,
    z: -5362,
    radius: 2.8,
  },

  // 4 Route 801 Zenith Lakefront Shuttle Stops
  ...ZENITH_BUS_STOPS.map((stop) => ({
    id: stop.id,
    buildingId: stop.id,
    buildingName: stop.name,
    type: 'bus_stop' as const,
    label: `Route 801 Lakefront Shuttle — ${stop.name}`,
    promptAction: `Board Route 801 Shuttle to ${stop.nextStopLabel} ($${stop.fareCredits})`,
    x: stop.pos.x,
    y: 25.0,
    z: stop.pos.z,
    radius: 3.8,
  })),
];
