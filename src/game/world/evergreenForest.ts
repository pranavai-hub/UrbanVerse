import { BoundingBox2D } from '../../types/game';
import { ViceBayBusStop, ViceBayInteractable } from './viceBayInteractions';

export type EvergreenDistrictId =
  | 'ef_dist_dense_evergreen'
  | 'ef_dist_ancient_forest'
  | 'ef_dist_pine_forest'
  | 'ef_dist_mixed_woodland'
  | 'ef_dist_river_valley'
  | 'ef_dist_woodland_lake'
  | 'ef_dist_forest_meadow'
  | 'ef_dist_wetland_marsh'
  | 'ef_dist_ranger_protection'
  | 'ef_dist_camping_recreation'
  | 'ef_dist_wildlife_conservation'
  | 'ef_dist_research_education';

export interface EvergreenDistrictDefinition {
  id: EvergreenDistrictId;
  number: number;
  name: string;
  shortLabel: string;
  accentHex: string;
  category:
    | 'Dense Woodland'
    | 'Ancient Forest'
    | 'Pine Forest'
    | 'Mixed Woodland'
    | 'River Valley'
    | 'Woodland Lake'
    | 'Forest Meadow'
    | 'Wetland & Marsh'
    | 'Ranger Protection'
    | 'Camping & Recreation'
    | 'Wildlife Conservation'
    | 'Research & Education';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  speedLimitKmh: number;
  canopyDensityPct: number;
  dominantSpecies: string[];
  primaryLandmarks: string[];
  description: string;
}

export const EVERGREEN_FOREST_CENTER = {
  x: -6400,
  y: 48.0,
  z: -7200,
  radius: 380,
};

/**
 * PHASE 16 — Complete 12-District Forest Ecosystem Masterplan for Evergreen Forest (-6400, -7200, Y = 48.0 m).
 * Preserves existing island coordinates, 48 m northern timber reserve basin, river/lake continuity,
 * and highway connections to Metrovale, Paradise Beach, Zenith Lake, and Frostpeak Mountains.
 */
export const EVERGREEN_12_DISTRICTS: EvergreenDistrictDefinition[] = [
  {
    id: 'ef_dist_dense_evergreen',
    number: 1,
    name: 'Dense Evergreen Woodland',
    shortLabel: 'EVERGREEN CORE',
    accentHex: '#15803d',
    category: 'Dense Woodland',
    minX: -6630,
    maxX: -6510,
    minZ: -7430,
    maxZ: -7280,
    centerX: -6570,
    centerZ: -7355,
    speedLimitKmh: 30,
    canopyDensityPct: 92,
    dominantSpecies: ['Fir', 'Spruce', 'Cedar'],
    primaryLandmarks: ['Evergreen Fire Monitoring Station & 34m Lookout Tower', 'Deep Timber Canopy Trail'],
    description: 'Deep multi-tiered spruce, fir, and cedar woodland with mossy floor trails, fallen timber logs, and the 34-meter Fire Lookout Station.',
  },
  {
    id: 'ef_dist_ancient_forest',
    number: 2,
    name: 'Ancient Forest District',
    shortLabel: 'ANCIENT GROVE',
    accentHex: '#166534',
    category: 'Ancient Forest',
    minX: -6510,
    maxX: -6400,
    minZ: -7430,
    maxZ: -7280,
    centerX: -6455,
    centerZ: -7355,
    speedLimitKmh: 25,
    canopyDensityPct: 96,
    dominantSpecies: ['Giant Cedar', 'Old-Growth Oak', 'Ancient Fir'],
    primaryLandmarks: ['Ancient Grove Eco-Sanctuary & Root Boardwalk', 'Millennium Cedar Heritage Clearing'],
    description: 'Old-growth giant cedars and centuries-old oaks with moss-draped trunks, root boardwalks, and quiet shaded sanctuary clearings.',
  },
  {
    id: 'ef_dist_pine_forest',
    number: 3,
    name: 'Pine Forest District',
    shortLabel: 'PINE WOODS',
    accentHex: '#22c55e',
    category: 'Pine Forest',
    minX: -6400,
    maxX: -6290,
    minZ: -7430,
    maxZ: -7280,
    centerX: -6345,
    centerZ: -7355,
    speedLimitKmh: 35,
    canopyDensityPct: 84,
    dominantSpecies: ['Northern Pine', 'Scots Pine', 'Spruce'],
    primaryLandmarks: ['Pine Ridge Forest Lodge & Cycling Hub', 'Northern Forestry Maintenance Shed'],
    description: 'Fragrant high-canopy pine woods crossed by cycling singletrack, gravel forestry service roads, and timber ridge lodges.',
  },
  {
    id: 'ef_dist_mixed_woodland',
    number: 4,
    name: 'Mixed Woodland',
    shortLabel: 'MIXED WOODS',
    accentHex: '#84cc16',
    category: 'Mixed Woodland',
    minX: -6290,
    maxX: -6170,
    minZ: -7430,
    maxZ: -7280,
    centerX: -6230,
    centerZ: -7355,
    speedLimitKmh: 35,
    canopyDensityPct: 78,
    dominantSpecies: ['Silver Birch', 'Autumn Maple', 'White Oak'],
    primaryLandmarks: ['Birch & Maple Botanical Conservatory', 'North Trailhead Emergency Shelter'],
    description: 'Sun-dappled broadleaf and conifer mosaic of white birch, golden-crimson maple, oak, and lush fern glades.',
  },
  {
    id: 'ef_dist_river_valley',
    number: 5,
    name: 'Forest River Valley',
    shortLabel: 'RIVER VALLEY',
    accentHex: '#0ea5e9',
    category: 'River Valley',
    minX: -6400,
    maxX: -6290,
    minZ: -7280,
    maxZ: -7130,
    centerX: -6345,
    centerZ: -7205,
    speedLimitKmh: 30,
    canopyDensityPct: 70,
    dominantSpecies: ['River Birch', 'Cedar', 'Alder'],
    primaryLandmarks: ['Evergreen Timber & Stone Arch Bridges', 'Cascading River Rapids & Overlook'],
    description: 'Clear flowing mountain-fed forest river winding through rocky banks, arched stone and timber footbridges, and streamside trails.',
  },
  {
    id: 'ef_dist_woodland_lake',
    number: 6,
    name: 'Woodland Lake District',
    shortLabel: 'WOODLAND LAKE',
    accentHex: '#06b6d4',
    category: 'Woodland Lake',
    minX: -6290,
    maxX: -6170,
    minZ: -7280,
    maxZ: -7130,
    centerX: -6230,
    centerZ: -7205,
    speedLimitKmh: 25,
    canopyDensityPct: 58,
    dominantSpecies: ['Lakeside Pine', 'Willow', 'Birch'],
    primaryLandmarks: ['Emerald Mirror Woodland Lake & Waterfall', 'Lakeside Boathouse & Fishing Pier'],
    description: 'Tranquil reflective woodland lake fed by a rocky cliff waterfall, lined with wooden fishing docks, ducks, and canoe launches.',
  },
  {
    id: 'ef_dist_forest_meadow',
    number: 7,
    name: 'Forest Meadow',
    shortLabel: 'MEADOW GLADE',
    accentHex: '#a3e635',
    category: 'Forest Meadow',
    minX: -6510,
    maxX: -6400,
    minZ: -7280,
    maxZ: -7130,
    centerX: -6455,
    centerZ: -7205,
    speedLimitKmh: 35,
    canopyDensityPct: 35,
    dominantSpecies: ['Wildflowers', 'Meadow Oak', 'Birch'],
    primaryLandmarks: ['Evergreen Forest Visitor Center & Plaza', 'Wildflower Butterfly Glade & Trail Info Station'],
    description: 'Sunlit wildflower forest clearing hosting the Evergreen Visitor Center, trail information kiosks, deer grazing fields, and butterflies.',
  },
  {
    id: 'ef_dist_wetland_marsh',
    number: 8,
    name: 'Wetland and Marsh District',
    shortLabel: 'WETLAND MARSH',
    accentHex: '#14b8a6',
    category: 'Wetland & Marsh',
    minX: -6290,
    maxX: -6170,
    minZ: -7130,
    maxZ: -6970,
    centerX: -6230,
    centerZ: -7050,
    speedLimitKmh: 25,
    canopyDensityPct: 52,
    dominantSpecies: ['Marsh Reed', 'Cedar', 'Moss'],
    primaryLandmarks: ['Wetland Timber Boardwalk & Birdwatching Hide', 'Natural Marsh Ponds & Frog Habitat'],
    description: 'Protected mossy wetland pools and reed marshes crossed by raised timber boardwalks, frog ponds, and quiet birdwatching blinds.',
  },
  {
    id: 'ef_dist_ranger_protection',
    number: 9,
    name: 'Forest Ranger Protection Zone',
    shortLabel: 'RANGER HQ',
    accentHex: '#f59e0b',
    category: 'Ranger Protection',
    minX: -6630,
    maxX: -6510,
    minZ: -7280,
    maxZ: -7130,
    centerX: -6570,
    centerZ: -7205,
    speedLimitKmh: 35,
    canopyDensityPct: 74,
    dominantSpecies: ['Spruce', 'Pine', 'Oak'],
    primaryLandmarks: ['Evergreen Forest Ranger Headquarters', 'Forest Administration & Fire Prevention Office'],
    description: 'Operational forestry protection hub housing the Ranger HQ, forest administration offices, fire-risk telemetry, and emergency patrol vehicles.',
  },
  {
    id: 'ef_dist_camping_recreation',
    number: 10,
    name: 'Camping and Recreation District',
    shortLabel: 'CAMPGROUND',
    accentHex: '#eab308',
    category: 'Camping & Recreation',
    minX: -6510,
    maxX: -6400,
    minZ: -7130,
    maxZ: -6970,
    centerX: -6455,
    centerZ: -7050,
    speedLimitKmh: 25,
    canopyDensityPct: 68,
    dominantSpecies: ['Pine', 'Maple', 'Oak'],
    primaryLandmarks: ['Timberline Forest Campground Lodge', 'Campfire Circles, Tent Clearings & Glamping Cabins'],
    description: 'Designated forested campground with timber cabins, tent clearings, campfire rings, picnic shelters, and family hiking loops.',
  },
  {
    id: 'ef_dist_wildlife_conservation',
    number: 11,
    name: 'Wildlife Conservation Area',
    shortLabel: 'WILDLIFE RESERVE',
    accentHex: '#10b981',
    category: 'Wildlife Conservation',
    minX: -6400,
    maxX: -6290,
    minZ: -7130,
    maxZ: -6970,
    centerX: -6345,
    centerZ: -7050,
    speedLimitKmh: 20,
    canopyDensityPct: 86,
    dominantSpecies: ['Oak', 'Cedar', 'Fir'],
    primaryLandmarks: ['Wildlife Observation Cabin & Sanctuary Hide', 'Protected Deer, Fox & Boar Habitat Corridor'],
    description: 'Low-disturbance ecological sanctuary featuring elevated wildlife observation cabins, habitat restoration plots, and quiet observation paths.',
  },
  {
    id: 'ef_dist_research_education',
    number: 12,
    name: 'Forest Research and Education Zone',
    shortLabel: 'RESEARCH ZONE',
    accentHex: '#38bdf8',
    category: 'Research & Education',
    minX: -6630,
    maxX: -6510,
    minZ: -7130,
    maxZ: -6970,
    centerX: -6570,
    centerZ: -7050,
    speedLimitKmh: 30,
    canopyDensityPct: 72,
    dominantSpecies: ['Birch', 'Spruce', 'Maple'],
    primaryLandmarks: ['Northern Forest Ecology Research Laboratory', 'Environmental Education & Tree Nursery Center'],
    description: 'Scientific forestry campus containing the Ecology Research Lab, Environmental Education Center, sapling tree nursery, and soil telemetry plots.',
  },
];

export function isInsideEvergreenForestBounds(x: number, z: number): boolean {
  return x >= -6635 && x <= -6165 && z >= -7435 && z <= -6965;
}

export function getEvergreenDistrict12At(x: number, z: number): EvergreenDistrictDefinition | null {
  if (!isInsideEvergreenForestBounds(x, z)) return null;
  for (const d of EVERGREEN_12_DISTRICTS) {
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return null;
}

/**
 * 15 Enterable Multi-Room Forest Facilities & Cabins on the Y = 48.0 m Evergreen Reserve Plateau.
 * Protected road / trail / water corridors:
 *   N-S roads: X = -6510, -6400, -6290  (±10 m clear)
 *   E-W roads: Z = -7320, -7200, -7090, -7005 (±10 m clear)
 *   Woodland Lake water: X ∈ [-6272, -6182], Z ∈ [-7268, -7144] (all buildings strictly clear of water!)
 *   Forest River channel: X ∈ [-6354, -6336], Z ∈ [-7425, -6975] (all buildings strictly clear of river!)
 */
export const EVERGREEN_LANDMARK_BUILDINGS: BoundingBox2D[] = [
  // 1. District 1: Evergreen Fire Monitoring Station & Tower Base
  {
    id: 'bldg_ef_fire_monitoring_station',
    name: 'Evergreen Fire Monitoring Station',
    minX: -6612,
    maxX: -6564,
    minZ: -7406,
    maxZ: -7352,
    height: 12,
    color: '#d97706',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -6588, z: -7352, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6588, z: -7352, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 2. District 2: Ancient Grove Eco-Sanctuary Pavilion
  {
    id: 'bldg_ef_ancient_grove_sanctuary',
    name: 'Ancient Grove Eco-Sanctuary Center',
    minX: -6492,
    maxX: -6426,
    minZ: -7404,
    maxZ: -7348,
    height: 11,
    color: '#3f6212',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -6459, z: -7348, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6459, z: -7348, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 3. District 3: Pine Ridge Forest Lodge & Cycling Hub
  {
    id: 'bldg_ef_pine_ridge_lodge',
    name: 'Pine Ridge Timber Forest Lodge',
    minX: -6386,
    maxX: -6358,
    minZ: -7404,
    maxZ: -7348,
    height: 13,
    color: '#92400e',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -6372, z: -7348, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6372, z: -7348, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 4. District 3: Forestry Maintenance & Equipment Shed
  {
    id: 'bldg_ef_maintenance_depot',
    name: 'Evergreen Forestry Maintenance Depot',
    minX: -6330,
    maxX: -6304,
    minZ: -7402,
    maxZ: -7352,
    height: 10,
    color: '#475569',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -6317, z: -7352, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6317, z: -7352, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 5. District 4: Birch & Maple Botanical Conservatory
  {
    id: 'bldg_ef_botanical_conservatory',
    name: 'Mixed Woodland Botanical Conservatory',
    minX: -6272,
    maxX: -6218,
    minZ: -7402,
    maxZ: -7348,
    height: 12,
    color: '#dcfce7',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -6245, z: -7348, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6245, z: -7348, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 6. District 9: Evergreen Forest Ranger Headquarters
  {
    id: 'bldg_ef_ranger_hq',
    name: 'Evergreen Forest Ranger Headquarters',
    minX: -6612,
    maxX: -6542,
    minZ: -7296,
    maxZ: -7232,
    height: 14,
    color: '#78350f',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -6577, z: -7232, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6577, z: -7232, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 7. District 9: Forest Administration & Permit Office
  {
    id: 'bldg_ef_forest_admin_office',
    name: 'Forest Administration & Conservation Office',
    minX: -6608,
    maxX: -6544,
    minZ: -7178,
    maxZ: -7122,
    height: 12,
    color: '#b45309',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -6576, z: -7178, radius: 2.8, side: 'north' },
    interiorDoor: { x: -6576, z: -7178, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 8. District 7: Evergreen Forest Visitor Center
  {
    id: 'bldg_ef_visitor_center',
    name: 'Evergreen Forest Visitor Center',
    minX: -6492,
    maxX: -6424,
    minZ: -7296,
    maxZ: -7232,
    height: 13,
    color: '#fef3c7',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -6458, z: -7232, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6458, z: -7232, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 9. District 7: Trail Information & Outfitter Station
  {
    id: 'bldg_ef_trail_info_station',
    name: 'Meadow Trail Information & Outfitter Station',
    minX: -6488,
    maxX: -6426,
    minZ: -7178,
    maxZ: -7124,
    height: 11,
    color: '#ecfccb',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -6457, z: -7178, radius: 2.8, side: 'north' },
    interiorDoor: { x: -6457, z: -7178, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 10. District 5: River Valley Emergency Shelter & First-Aid Cabin
  {
    id: 'bldg_ef_emergency_shelter',
    name: 'River Valley Emergency Forest Shelter',
    minX: -6386,
    maxX: -6358,
    minZ: -7288,
    maxZ: -7236,
    height: 10,
    color: '#e2e8f0',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -6372, z: -7236, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6372, z: -7236, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 11. District 6: Woodland Lake Boathouse & Fishing Cabin
  {
    id: 'bldg_ef_lakeside_boathouse',
    name: 'Woodland Lake Boathouse & Fishing Cabin',
    minX: -6330,
    maxX: -6304,
    minZ: -7284,
    maxZ: -7234,
    height: 11,
    color: '#cffafe',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -6317, z: -7234, radius: 2.8, side: 'south' },
    interiorDoor: { x: -6317, z: -7234, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 12. District 12: Northern Forest Research Laboratory
  {
    id: 'bldg_ef_research_lab',
    name: 'Evergreen Forest Ecology Research Laboratory',
    minX: -6610,
    maxX: -6546,
    minZ: -7072,
    maxZ: -7022,
    height: 13,
    color: '#e0f2fe',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -6578, z: -7072, radius: 2.8, side: 'north' },
    interiorDoor: { x: -6578, z: -7072, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 13. District 12: Environmental Education Center & Tree Nursery
  {
    id: 'bldg_ef_education_center',
    name: 'Environmental Education & Reforestation Center',
    minX: -6604,
    maxX: -6550,
    minZ: -6994,
    maxZ: -6972,
    height: 11,
    color: '#bbf7d0',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -6577, z: -6994, radius: 2.8, side: 'north' },
    interiorDoor: { x: -6577, z: -6994, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 14. District 10: Timberline Forest Campground Lodge
  {
    id: 'bldg_ef_campground_lodge',
    name: 'Timberline Forest Campground Lodge',
    minX: -6492,
    maxX: -6426,
    minZ: -7072,
    maxZ: -7022,
    height: 12,
    color: '#fef9c3',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -6459, z: -7072, radius: 2.8, side: 'north' },
    interiorDoor: { x: -6459, z: -7072, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 15. District 11: Wildlife Observation Cabin & Conservation Hide
  {
    id: 'bldg_ef_wildlife_observation_cabin',
    name: 'Wildlife Conservation Observation Cabin',
    minX: -6386,
    maxX: -6358,
    minZ: -7072,
    maxZ: -7022,
    height: 11,
    color: '#a7f3d0',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -6372, z: -7072, radius: 2.8, side: 'north' },
    interiorDoor: { x: -6372, z: -7072, radius: 2.8 },
    interiorDoorSide: 'north',
  },
];

/**
 * 23 Detailed Non-Box Forest Structures (34m Fire Lookout Tower, Glamping Cabins, Bird Hides,
 * Ranger Sheds, Sapling Greenhouses, Picnic Shelters, Trail Kiosks, Wetland Pavilions).
 */
export const GENERATED_EVERGREEN_BUILDINGS: BoundingBox2D[] = [
  // 1. Landmark 34m Fire Lookout Tower (District 1)
  {
    id: 'ef_gen_fire_lookout_tower',
    name: 'Evergreen 34m Alpine Fire Lookout Tower',
    minX: -6552,
    maxX: -6528,
    minZ: -7404,
    maxZ: -7380,
    height: 34,
    color: '#b45309',
    district: 'business',
  },
  {
    id: 'ef_gen_fire_equipment_barn',
    name: 'Firebreak Water Tank & Forestry Pump Barn',
    minX: -6552,
    maxX: -6526,
    minZ: -7370,
    maxZ: -7346,
    height: 8,
    color: '#dc2626',
    district: 'business',
  },
  // Ancient Forest District shelters
  {
    id: 'ef_gen_ancient_root_gazebo',
    name: 'Millennium Cedar Heritage Viewing Shelter',
    minX: -6492,
    maxX: -6464,
    minZ: -7340,
    maxZ: -7332,
    height: 6,
    color: '#65a30d',
    district: 'residential',
  },
  {
    id: 'ef_gen_ancient_moss_kiosk',
    name: 'Old-Growth Ecology Interpretive Kiosk',
    minX: -6452,
    maxX: -6426,
    minZ: -7340,
    maxZ: -7332,
    height: 6,
    color: '#4d7c0f',
    district: 'residential',
  },
  // Mixed Woodland shelters
  {
    id: 'ef_gen_birch_trail_shelter',
    name: 'Silver Birch Trailhead Rest Cabin',
    minX: -6208,
    maxX: -6184,
    minZ: -7402,
    maxZ: -7376,
    height: 7,
    color: '#d9f99d',
    district: 'residential',
  },
  {
    id: 'ef_gen_maple_picnic_pavilion',
    name: 'Maple Glade Timber Picnic Pavilion',
    minX: -6208,
    maxX: -6184,
    minZ: -7368,
    maxZ: -7344,
    height: 6,
    color: '#fde68a',
    district: 'residential',
  },
  // Ranger Protection Zone outbuildings
  {
    id: 'ef_gen_ranger_garage',
    name: 'Ranger 4x4 Patrol Vehicle Bay',
    minX: -6534,
    maxX: -6522,
    minZ: -7294,
    maxZ: -7244,
    height: 7,
    color: '#92400e',
    district: 'business',
  },
  {
    id: 'ef_gen_ranger_comms_hut',
    name: 'Forestry Radio & Weather Telemetry Cabin',
    minX: -6536,
    maxX: -6522,
    minZ: -7176,
    maxZ: -7134,
    height: 8,
    color: '#cbd5e1',
    district: 'business',
  },
  // River Valley & Lake outbuildings (strictly west/east of river X=-6354..-6336)
  {
    id: 'ef_gen_river_hydrology_hut',
    name: 'River Valley Stream Gauge & Hydrology Hut',
    minX: -6386,
    maxX: -6360,
    minZ: -7178,
    maxZ: -7148,
    height: 7,
    color: '#bae6fd',
    district: 'business',
  },
  {
    id: 'ef_gen_river_angler_shelter',
    name: 'Forest River Trout Angler Shelter',
    minX: -6386,
    maxX: -6360,
    minZ: -7140,
    maxZ: -7116,
    height: 6,
    color: '#e0f2fe',
    district: 'residential',
  },
  {
    id: 'ef_gen_lake_canoe_shed',
    name: 'Woodland Lake Cedar Canoe Rack & Shed',
    minX: -6330,
    maxX: -6304,
    minZ: -7178,
    maxZ: -7142,
    height: 7,
    color: '#a5f3fc',
    district: 'downtown',
  },
  // Camping & Recreation District cabins
  {
    id: 'ef_gen_camp_cabin_pine',
    name: 'Timberline Pine A-Frame Cabin 1',
    minX: -6492,
    maxX: -6466,
    minZ: -6994,
    maxZ: -6974,
    height: 7,
    color: '#fef08a',
    district: 'residential',
  },
  {
    id: 'ef_gen_camp_cabin_cedar',
    name: 'Timberline Cedar A-Frame Cabin 2',
    minX: -6458,
    maxX: -6432,
    minZ: -6994,
    maxZ: -6974,
    height: 7,
    color: '#fed7aa',
    district: 'residential',
  },
  {
    id: 'ef_gen_camp_bathhouse',
    name: 'Campground Eco Shower & Washroom House',
    minX: -6424,
    maxX: -6412,
    minZ: -7072,
    maxZ: -7032,
    height: 6,
    color: '#fef9c3',
    district: 'residential',
  },
  // Wildlife Conservation Area hides & rehab barns
  {
    id: 'ef_gen_wildlife_rehab_barn',
    name: 'Woodland Wildlife Rehabilitation Barn',
    minX: -6330,
    maxX: -6304,
    minZ: -7072,
    maxZ: -7032,
    height: 8,
    color: '#86efac',
    district: 'residential',
  },
  {
    id: 'ef_gen_wildlife_north_blind',
    name: 'Deer Meadow Timber Photo Blind',
    minX: -6386,
    maxX: -6360,
    minZ: -6994,
    maxZ: -6974,
    height: 6,
    color: '#6ee7b7',
    district: 'residential',
  },
  {
    id: 'ef_gen_wildlife_owl_tower',
    name: 'Nocturnal Owl & Hawk Nesting Watchtower',
    minX: -6330,
    maxX: -6304,
    minZ: -6994,
    maxZ: -6974,
    height: 11,
    color: '#34d399',
    district: 'residential',
  },
  // Wetland & Marsh District hides
  {
    id: 'ef_gen_wetland_bird_hide',
    name: 'Wetland Marsh Elevated Birdwatching Hide',
    minX: -6272,
    maxX: -6240,
    minZ: -7074,
    maxZ: -7040,
    height: 8,
    color: '#99f6e4',
    district: 'residential',
  },
  {
    id: 'ef_gen_wetland_amphibian_station',
    name: 'Marsh Water Quality & Amphibian Shelter',
    minX: -6230,
    maxX: -6196,
    minZ: -7074,
    maxZ: -7040,
    height: 7,
    color: '#5eead4',
    district: 'business',
  },
  {
    id: 'ef_gen_wetland_boardwalk_gazebo',
    name: 'Reed Marsh Observation Gazebo',
    minX: -6268,
    maxX: -6236,
    minZ: -6994,
    maxZ: -6974,
    height: 6,
    color: '#ccfbf1',
    district: 'residential',
  },
  // Research & Education Zone nurseries
  {
    id: 'ef_gen_sapling_greenhouse_1',
    name: 'Evergreen Conifer Sapling Greenhouse',
    minX: -6538,
    maxX: -6522,
    minZ: -7072,
    maxZ: -7024,
    height: 7,
    color: '#bae6fd',
    district: 'business',
  },
  {
    id: 'ef_gen_soil_telemetry_shed',
    name: 'Forest Canopy & Soil Lab Annex',
    minX: -6540,
    maxX: -6522,
    minZ: -6994,
    maxZ: -6974,
    height: 7,
    color: '#e0f2fe',
    district: 'business',
  },
  // Visitor Meadow trailhead bike pavilion
  {
    id: 'ef_gen_meadow_cycle_rack',
    name: 'Evergreen Cycling & Trailhead Shelter',
    minX: -6420,
    maxX: -6412,
    minZ: -7292,
    maxZ: -7242,
    height: 6,
    color: '#d9f99d',
    district: 'downtown',
  },
];

export const ALL_EVERGREEN_BUILDINGS: BoundingBox2D[] = [
  ...EVERGREEN_LANDMARK_BUILDINGS,
  ...GENERATED_EVERGREEN_BUILDINGS,
];

/**
 * 4 Route 601 Evergreen Forest Eco-Shuttle Stops.
 */
export const EVERGREEN_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_ef_visitor_meadow',
    name: 'Evergreen Visitor Center & Wildflower Meadow Stop',
    district: 'Forest Meadow',
    pos: { x: -6406, y: 48.0, z: -7208 },
    nextStopId: 'bus_stop_ef_ranger_hq',
    nextStopLabel: 'Forest Ranger HQ & Fire Lookout Station',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_ef_ranger_hq',
    name: 'Forest Ranger Protection Zone & Fire Tower Stop',
    district: 'Forest Ranger Protection Zone',
    pos: { x: -6516, y: 48.0, z: -7312 },
    nextStopId: 'bus_stop_ef_camp_research',
    nextStopLabel: 'Timberline Campground & Ecology Research Zone',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_ef_camp_research',
    name: 'Timberline Campground & Forest Research Lab Stop',
    district: 'Camping and Recreation District',
    pos: { x: -6504, y: 48.0, z: -7096 },
    nextStopId: 'bus_stop_ef_lake_wetland',
    nextStopLabel: 'Woodland Lake Boathouse & Wetland Marsh Trails',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_ef_lake_wetland',
    name: 'Woodland Lake & River Valley Trailhead Stop',
    district: 'Woodland Lake District',
    pos: { x: -6296, y: 48.0, z: -7208 },
    nextStopId: 'bus_stop_ef_visitor_meadow',
    nextStopLabel: 'Evergreen Visitor Center & Wildflower Meadow',
    fareCredits: 4,
  },
];

// ============================================================================
// STATEFUL EVERGREEN FOREST ECOSYSTEM, RANGER & CONSERVATION ENGINE
// ============================================================================

export interface EvergreenForestOperationsState {
  hikesCompleted: number;
  wildlifeSightingsLogged: number;
  naturePhotosTaken: number;
  fishCaughtInLake: number;
  birdsSpottedCount: number;
  treesPlantedCount: number;
  trailsMaintainedCount: number;
  habitatPlotsRestored: number;
  researchSamplesLogged: number;
  wasteBagsCollected: number;
  campNightsStayed: number;
  forestHealthIndex: number;
  fireRiskLevel: 'Low — Green Advisory' | 'Moderate — Yellow Watch';
  rangerPatrolsCompleted: number;
}

export interface EvergreenForestOperationResult {
  success: boolean;
  message: string;
  cashDelta: number;
  healthRestore: number;
  stateSnapshot: EvergreenForestOperationsState;
}

class EvergreenForestOperationsEngine {
  private state: EvergreenForestOperationsState = {
    hikesCompleted: 0,
    wildlifeSightingsLogged: 0,
    naturePhotosTaken: 0,
    fishCaughtInLake: 0,
    birdsSpottedCount: 0,
    treesPlantedCount: 12,
    trailsMaintainedCount: 0,
    habitatPlotsRestored: 0,
    researchSamplesLogged: 0,
    wasteBagsCollected: 0,
    campNightsStayed: 0,
    forestHealthIndex: 94,
    fireRiskLevel: 'Low — Green Advisory',
    rangerPatrolsCompleted: 0,
  };

  getState(): EvergreenForestOperationsState {
    return { ...this.state };
  }

  resetForTesting() {
    this.state = {
      hikesCompleted: 0,
      wildlifeSightingsLogged: 0,
      naturePhotosTaken: 0,
      fishCaughtInLake: 0,
      birdsSpottedCount: 0,
      treesPlantedCount: 12,
      trailsMaintainedCount: 0,
      habitatPlotsRestored: 0,
      researchSamplesLogged: 0,
      wasteBagsCollected: 0,
      campNightsStayed: 0,
      forestHealthIndex: 94,
      fireRiskLevel: 'Low — Green Advisory',
      rangerPatrolsCompleted: 0,
    };
  }

  executeInteraction(interactableId: string): EvergreenForestOperationResult | null {
    switch (interactableId) {
      case 'int_ef_fire_monitoring_console': {
        this.state.rangerPatrolsCompleted += 1;
        this.state.fireRiskLevel = 'Low — Green Advisory';
        this.state.forestHealthIndex = Math.min(100, this.state.forestHealthIndex + 1);
        return {
          success: true,
          message: `Evergreen Fire Monitoring Scan complete (#${this.state.rangerPatrolsCompleted}): Canopy moisture optimal, status "${this.state.fireRiskLevel}". Ranger stipend +$145!`,
          cashDelta: 145,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_ranger_dispatch_desk': {
        this.state.rangerPatrolsCompleted += 1;
        return {
          success: true,
          message: `Completed Evergreen Ranger Protection Zone inspection (#${this.state.rangerPatrolsCompleted}). All 12 forest districts verified clear (+$160)!`,
          cashDelta: 160,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_tree_planting_nursery': {
        this.state.treesPlantedCount += 5;
        this.state.forestHealthIndex = Math.min(100, this.state.forestHealthIndex + 2);
        return {
          success: true,
          message: `Planted 5 native cedar & spruce saplings in the Reforestation Nursery (Total planted: ${this.state.treesPlantedCount}). Conservation grant +$130!`,
          cashDelta: 130,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_wildlife_observation_scope': {
        this.state.wildlifeSightingsLogged += 1;
        const species = ['Woodland Deer Herd', 'Island Red Fox', 'Forest Wild Boar Family', 'Great Horned Owl'];
        const seen = species[(this.state.wildlifeSightingsLogged - 1) % species.length];
        return {
          success: true,
          message: `Observed and cataloged ${seen} from Wildlife Conservation Hide (Sightings: ${this.state.wildlifeSightingsLogged}). Field bonus +$115!`,
          cashDelta: 115,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_wetland_birdwatching': {
        this.state.birdsSpottedCount += 3;
        return {
          success: true,
          message: `Logged 3 wetland bird species (Mallard Duck, Red-Tailed Hawk, Pileated Woodpecker — Total: ${this.state.birdsSpottedCount}). Ornithology grant +$105!`,
          cashDelta: 105,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_lakeside_fishing_pier': {
        this.state.fishCaughtInLake += 1;
        const fish = ['Rainbow Brook Trout', 'Evergreen Lake Char', 'Silver Forest Perch'];
        const caught = fish[(this.state.fishCaughtInLake - 1) % fish.length];
        return {
          success: true,
          message: `Reeled in a fresh ${caught} at Woodland Lake Pier (Total: ${this.state.fishCaughtInLake}). Sold to Pine Ridge Lodge kitchen for +$90!`,
          cashDelta: 90,
          healthRestore: 15,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_ancient_grove_photo': {
        this.state.naturePhotosTaken += 1;
        return {
          success: true,
          message: `Captured sunlit Ancient Grove cedar canopy photo (#${this.state.naturePhotosTaken}) for Urbanverse Nature Journal (+$125)!`,
          cashDelta: 125,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_trail_maintenance_bench': {
        this.state.trailsMaintainedCount += 1;
        return {
          success: true,
          message: `Cleared fallen branches and refreshed timber trail markers along Evergreen Loop (#${this.state.trailsMaintainedCount}). Forestry pay +$140!`,
          cashDelta: 140,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_habitat_restoration_plot': {
        this.state.habitatPlotsRestored += 1;
        this.state.forestHealthIndex = Math.min(100, this.state.forestHealthIndex + 2);
        return {
          success: true,
          message: `Restored native ferns & mossy wildlife shelter plot (#${this.state.habitatPlotsRestored}). Forest Health: ${this.state.forestHealthIndex}/100 (+$150)!`,
          cashDelta: 150,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_ecology_research_terminal': {
        this.state.researchSamplesLogged += 1;
        return {
          success: true,
          message: `Analyzed forest soil moisture, lichen biodiversity, and river purity (#${this.state.researchSamplesLogged}). Research stipend +$155!`,
          cashDelta: 155,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_waste_collection_station': {
        this.state.wasteBagsCollected += 1;
        this.state.forestHealthIndex = Math.min(100, this.state.forestHealthIndex + 1);
        return {
          success: true,
          message: `Sorted trail recycling & forest litter cleanup bag (#${this.state.wasteBagsCollected}). Eco-steward reward +$95!`,
          cashDelta: 95,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_hiking_trail_register': {
        this.state.hikesCompleted += 1;
        return {
          success: true,
          message: `Logged Evergreen Forest Summit & Valley Hike (#${this.state.hikesCompleted}). Trail explorer vitality +25 Health!`,
          cashDelta: 75,
          healthRestore: 25,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_campground_checkin':
      case 'int_ef_pine_lodge_reception': {
        this.state.campNightsStayed += 1;
        return {
          success: true,
          message: `Checked into Evergreen Timberline Forest Stay (Night #${this.state.campNightsStayed}). Warm fireplace & bunk access unlocked!`,
          cashDelta: -55,
          healthRestore: 45,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_campground_bunk':
      case 'int_ef_pine_lodge_bed':
      case 'int_ef_emergency_shelter_cot': {
        return {
          success: true,
          message: 'Rested peacefully to the sound of forest pines and flowing river water. Full 100% health restored!',
          cashDelta: 0,
          healthRestore: 100,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_campground_campfire': {
        return {
          success: true,
          message: 'Warmed by the Timberline forest campfire under the stars (+30 Health).',
          cashDelta: 0,
          healthRestore: 30,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_ef_visitor_map_table':
      case 'int_ef_botanical_guide_desk':
      case 'int_ef_forest_admin_permits': {
        return {
          success: true,
          message: 'Reviewed Evergreen Forest trail conditions, wildlife seasonal migrations, and watershed status.',
          cashDelta: 0,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      default:
        return null;
    }
  }
}

export const evergreenForestOperations = new EvergreenForestOperationsEngine();

const Y0 = EVERGREEN_FOREST_CENTER.y; // 48.0 m
const Y1 = EVERGREEN_FOREST_CENTER.y + 4.2; // 52.2 m upper lofts / observation decks

/**
 * 52 Functional Interactables across all 12 Evergreen Forest districts.
 */
export const EVERGREEN_INTERACTABLES: ViceBayInteractable[] = [
  // === 15 Enterable Forest Facility Walk-In Doors ===
  ...EVERGREEN_LANDMARK_BUILDINGS.map((b) => {
    const door = b.walkInDoor!;
    return {
      id: `door_${b.id}`,
      buildingId: b.id,
      buildingName: b.name,
      type: 'door' as const,
      label: `${b.name} Entrance`,
      promptAction: `Open / Close ${b.name} Door`,
      x: door.x,
      y: Y0,
      z: door.z,
      radius: 2.8,
      facingYaw: door.side === 'west' ? Math.PI / 2 : door.side === 'east' ? -Math.PI / 2 : door.side === 'north' ? 0 : Math.PI,
    };
  }),

  // === 8 Two-Floor Lifts / Observation Stair Landings (48.0 m <-> 52.2 m) ===
  {
    id: 'int_ef_ranger_elev_up',
    buildingId: 'bldg_ef_ranger_hq',
    buildingName: 'Evergreen Forest Ranger Headquarters',
    type: 'elevator',
    label: 'Ranger HQ Command Loft Lift',
    promptAction: 'Ascend to Floor 2 Forestry Command Deck',
    x: -6607.5,
    y: Y0,
    z: -7291.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -6605.5, y: Y1, z: -7289.5 },
  },
  {
    id: 'int_ef_ranger_elev_down',
    buildingId: 'bldg_ef_ranger_hq',
    buildingName: 'Evergreen Forest Ranger Headquarters',
    type: 'elevator',
    label: 'Ranger HQ Ground Lobby Lift',
    promptAction: 'Descend to Ground Dispatch Floor',
    x: -6607.5,
    y: Y1,
    z: -7291.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -6605.5, y: Y0, z: -7289.5 },
  },
  {
    id: 'int_ef_visitor_elev_up',
    buildingId: 'bldg_ef_visitor_center',
    buildingName: 'Evergreen Forest Visitor Center',
    type: 'elevator',
    label: 'Visitor Center Canopy Gallery Lift',
    promptAction: 'Ascend to Floor 2 Forest Ecology Gallery',
    x: -6487.5,
    y: Y0,
    z: -7291.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -6485.5, y: Y1, z: -7289.5 },
  },
  {
    id: 'int_ef_visitor_elev_down',
    buildingId: 'bldg_ef_visitor_center',
    buildingName: 'Evergreen Forest Visitor Center',
    type: 'elevator',
    label: 'Visitor Center Main Hall Lift',
    promptAction: 'Descend to Ground Visitor Hall',
    x: -6487.5,
    y: Y1,
    z: -7291.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -6485.5, y: Y0, z: -7289.5 },
  },
  {
    id: 'int_ef_research_elev_up',
    buildingId: 'bldg_ef_research_lab',
    buildingName: 'Evergreen Forest Ecology Research Laboratory',
    type: 'elevator',
    label: 'Ecology Lab Upper Observatory Lift',
    promptAction: 'Ascend to Floor 2 Canopy Telemetry Lab',
    x: -6605.5,
    y: Y0,
    z: -7067.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -6603.5, y: Y1, z: -7065.5 },
  },
  {
    id: 'int_ef_research_elev_down',
    buildingId: 'bldg_ef_research_lab',
    buildingName: 'Evergreen Forest Ecology Research Laboratory',
    type: 'elevator',
    label: 'Ecology Lab Ground Bench Lift',
    promptAction: 'Descend to Ground Specimen Lab',
    x: -6605.5,
    y: Y1,
    z: -7067.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -6603.5, y: Y0, z: -7065.5 },
  },
  {
    id: 'int_ef_lodge_elev_up',
    buildingId: 'bldg_ef_pine_ridge_lodge',
    buildingName: 'Pine Ridge Timber Forest Lodge',
    type: 'elevator',
    label: 'Pine Ridge Lodge Timber Loft Stairs',
    promptAction: 'Ascend to Floor 2 Pine Loft Suites',
    x: -6381.5,
    y: Y0,
    z: -7399.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -6379.5, y: Y1, z: -7397.5 },
  },
  {
    id: 'int_ef_lodge_elev_down',
    buildingId: 'bldg_ef_pine_ridge_lodge',
    buildingName: 'Pine Ridge Timber Forest Lodge',
    type: 'elevator',
    label: 'Pine Ridge Lodge Hearth Lobby Stairs',
    promptAction: 'Descend to Ground Fireplace Lounge',
    x: -6381.5,
    y: Y1,
    z: -7399.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -6379.5, y: Y0, z: -7397.5 },
  },

  // === 25 Stateful Environmental, Ranger, Wildlife, Research & Recreation Interactables ===
  {
    id: 'int_ef_fire_monitoring_console',
    buildingId: 'bldg_ef_fire_monitoring_station',
    buildingName: 'Evergreen Fire Monitoring Station',
    type: 'computer',
    label: 'Fire Risk & Canopy Moisture Telemetry Desk',
    promptAction: 'Run Forest Fire-Prevention Scan (+$145)',
    x: -6588,
    y: Y0,
    z: -7376,
    radius: 3.4,
    creditDelta: 145,
  },
  {
    id: 'int_ef_ranger_dispatch_desk',
    buildingId: 'bldg_ef_ranger_hq',
    buildingName: 'Evergreen Forest Ranger Headquarters',
    type: 'computer',
    label: 'Forest Ranger Patrol & Radio Dispatch',
    promptAction: 'Log Ranger Protection Patrol (+$160)',
    x: -6577,
    y: Y0,
    z: -7260,
    radius: 3.4,
    creditDelta: 160,
  },
  {
    id: 'int_ef_forest_admin_permits',
    buildingId: 'bldg_ef_forest_admin_office',
    buildingName: 'Forest Administration & Conservation Office',
    type: 'computer',
    label: 'Forestry Permit & Watershed Status Desk',
    promptAction: 'Inspect Forest Management Dashboard',
    x: -6576,
    y: Y0,
    z: -7150,
    radius: 3.2,
  },
  {
    id: 'int_ef_visitor_map_table',
    buildingId: 'bldg_ef_visitor_center',
    buildingName: 'Evergreen Forest Visitor Center',
    type: 'computer',
    label: 'Evergreen Ecosystem Relief Map & Trail Guide',
    promptAction: 'Inspect 12-District Forest Trail Guide',
    x: -6458,
    y: Y0,
    z: -7262,
    radius: 3.4,
  },
  {
    id: 'int_ef_hiking_trail_register',
    buildingId: 'bldg_ef_trail_info_station',
    buildingName: 'Meadow Trail Information & Outfitter Station',
    type: 'computer',
    label: 'Evergreen Trailhead Hiking Logbook',
    promptAction: 'Complete Guided Forest Hike Loop (+$75)',
    x: -6457,
    y: Y0,
    z: -7150,
    radius: 3.4,
    creditDelta: 75,
    healthRestore: 25,
  },
  {
    id: 'int_ef_ancient_grove_photo',
    buildingId: 'bldg_ef_ancient_grove_sanctuary',
    buildingName: 'Ancient Grove Eco-Sanctuary Center',
    type: 'computer',
    label: 'Ancient Cedar Canopy Photography Platform',
    promptAction: 'Capture Old-Growth Nature Photograph (+$125)',
    x: -6459,
    y: Y0,
    z: -7376,
    radius: 3.6,
    creditDelta: 125,
  },
  {
    id: 'int_ef_pine_lodge_reception',
    buildingId: 'bldg_ef_pine_ridge_lodge',
    buildingName: 'Pine Ridge Timber Forest Lodge',
    type: 'computer',
    label: 'Pine Ridge Timber Lodge Reception Desk',
    promptAction: 'Book Timber Lodge Cabin Stay ($55)',
    x: -6372,
    y: Y0,
    z: -7372,
    radius: 3.2,
    creditDelta: -55,
    healthRestore: 45,
  },
  {
    id: 'int_ef_pine_lodge_bed',
    buildingId: 'bldg_ef_pine_ridge_lodge',
    buildingName: 'Pine Ridge Timber Forest Lodge',
    type: 'residence_bed',
    label: 'Pine Ridge Loft Cedar Bunk',
    promptAction: 'Rest in Pine Ridge Timber Suite',
    x: -6372,
    y: Y1,
    z: -7382,
    radius: 3.0,
    healthRestore: 100,
  },
  {
    id: 'int_ef_trail_maintenance_bench',
    buildingId: 'bldg_ef_maintenance_depot',
    buildingName: 'Evergreen Forestry Maintenance Depot',
    type: 'garage_service',
    label: 'Forestry Trail Maintenance & Signage Workbench',
    promptAction: 'Perform Forest Trail Maintenance (+$140)',
    x: -6317,
    y: Y0,
    z: -7376,
    radius: 3.4,
    creditDelta: 140,
  },
  {
    id: 'int_ef_botanical_guide_desk',
    buildingId: 'bldg_ef_botanical_conservatory',
    buildingName: 'Mixed Woodland Botanical Conservatory',
    type: 'computer',
    label: 'Botanical Flora & Lichen Specimen Archive',
    promptAction: 'Study Mixed Woodland Flora Index',
    x: -6245,
    y: Y0,
    z: -7374,
    radius: 3.2,
  },
  {
    id: 'int_ef_emergency_shelter_cot',
    buildingId: 'bldg_ef_emergency_shelter',
    buildingName: 'River Valley Emergency Forest Shelter',
    type: 'hospital_care',
    label: 'Emergency Shelter First-Aid & Warming Cot',
    promptAction: 'Recover & Rest in Emergency Shelter',
    x: -6372,
    y: Y0,
    z: -7262,
    radius: 3.2,
    healthRestore: 100,
  },
  {
    id: 'int_ef_lakeside_fishing_pier',
    buildingId: 'bldg_ef_lakeside_boathouse',
    buildingName: 'Woodland Lake Boathouse & Fishing Cabin',
    type: 'computer',
    label: 'Woodland Lake Timber Fishing Dock',
    promptAction: 'Fish for Woodland Brook Trout (+$90)',
    x: -6278,
    y: Y0,
    z: -7205,
    radius: 4.2,
    creditDelta: 90,
  },
  {
    id: 'int_ef_ecology_research_terminal',
    buildingId: 'bldg_ef_research_lab',
    buildingName: 'Evergreen Forest Ecology Research Laboratory',
    type: 'computer',
    label: 'Forest Soil, Water & Biodiversity Lab Console',
    promptAction: 'Log Environmental Research Samples (+$155)',
    x: -6578,
    y: Y0,
    z: -7046,
    radius: 3.4,
    creditDelta: 155,
  },
  {
    id: 'int_ef_tree_planting_nursery',
    buildingId: 'bldg_ef_education_center',
    buildingName: 'Environmental Education & Reforestation Center',
    type: 'computer',
    label: 'Native Sapling Reforestation Nursery Plot',
    promptAction: 'Plant 5 Native Conifer Saplings (+$130)',
    x: -6577,
    y: Y0,
    z: -6983,
    radius: 3.4,
    creditDelta: 130,
  },
  {
    id: 'int_ef_campground_checkin',
    buildingId: 'bldg_ef_campground_lodge',
    buildingName: 'Timberline Forest Campground Lodge',
    type: 'computer',
    label: 'Timberline Campground Check-In Desk',
    promptAction: 'Register Forest Campsite & Cabin ($55)',
    x: -6459,
    y: Y0,
    z: -7048,
    radius: 3.4,
    creditDelta: -55,
    healthRestore: 45,
  },
  {
    id: 'int_ef_campground_bunk',
    buildingId: 'bldg_ef_campground_lodge',
    buildingName: 'Timberline Forest Campground Lodge',
    type: 'residence_bed',
    label: 'Timberline Campground Timber Bunk',
    promptAction: 'Rest Overnight at Timberline Campground',
    x: -6459,
    y: Y0,
    z: -7034,
    radius: 3.0,
    healthRestore: 100,
  },
  {
    id: 'int_ef_campground_campfire',
    buildingId: 'bldg_ef_campground_lodge',
    buildingName: 'Camping and Recreation District',
    type: 'seat',
    label: 'Timberline Stone Campfire Ring',
    promptAction: 'Relax by the Forest Campfire',
    x: -6459,
    y: Y0,
    z: -7012,
    radius: 3.8,
    healthRestore: 30,
  },
  {
    id: 'int_ef_wildlife_observation_scope',
    buildingId: 'bldg_ef_wildlife_observation_cabin',
    buildingName: 'Wildlife Conservation Observation Cabin',
    type: 'computer',
    label: 'Wildlife Sanctuary Spotting Scope',
    promptAction: 'Observe & Log Woodland Wildlife (+$115)',
    x: -6372,
    y: Y0,
    z: -7046,
    radius: 3.6,
    creditDelta: 115,
  },
  {
    id: 'int_ef_habitat_restoration_plot',
    buildingId: 'bldg_ef_wildlife_observation_cabin',
    buildingName: 'Wildlife Conservation Area',
    type: 'computer',
    label: 'Wildlife Habitat Restoration Clearing',
    promptAction: 'Restore Woodland Wildlife Habitat (+$150)',
    x: -6345,
    y: Y0,
    z: -7046,
    radius: 3.8,
    creditDelta: 150,
  },
  {
    id: 'int_ef_wetland_birdwatching',
    buildingId: 'bldg_ef_lakeside_boathouse',
    buildingName: 'Wetland and Marsh District',
    type: 'computer',
    label: 'Wetland Boardwalk Birdwatching Hide',
    promptAction: 'Spot & Catalog Marsh Birds (+$105)',
    x: -6256,
    y: Y0,
    z: -7056,
    radius: 4.0,
    creditDelta: 105,
  },
  {
    id: 'int_ef_waste_collection_station',
    buildingId: 'bldg_ef_visitor_center',
    buildingName: 'Forest Meadow',
    type: 'computer',
    label: 'Forest Zero-Waste Trail Cleanup Station',
    promptAction: 'Complete Trail Waste Collection (+$95)',
    x: -6430,
    y: Y0,
    z: -7214,
    radius: 3.6,
    creditDelta: 95,
  },
  {
    id: 'int_ef_ranger_hq_bed',
    buildingId: 'bldg_ef_ranger_hq',
    buildingName: 'Evergreen Forest Ranger Headquarters',
    type: 'residence_bed',
    label: 'Ranger HQ Upper Duty Bunk',
    promptAction: 'Rest in Ranger Quarters',
    x: -6577,
    y: Y1,
    z: -7272,
    radius: 3.0,
    healthRestore: 100,
  },
  {
    id: 'int_ef_visitor_cafe_bench',
    buildingId: 'bldg_ef_visitor_center',
    buildingName: 'Evergreen Forest Visitor Center',
    type: 'seat',
    label: 'Forest Meadow Cedar Bench',
    promptAction: 'Rest & Enjoy Wildflower Meadow View',
    x: -6458,
    y: Y0,
    z: -7218,
    radius: 3.2,
    healthRestore: 20,
  },
  {
    id: 'int_ef_river_bridge_viewpoint',
    buildingId: 'bldg_ef_emergency_shelter',
    buildingName: 'Forest River Valley',
    type: 'seat',
    label: 'Stone River Bridge Overlook',
    promptAction: 'Pause & Listen to Forest River Rapids',
    x: -6345,
    y: Y0,
    z: -7200,
    radius: 3.6,
    healthRestore: 15,
  },
  {
    id: 'int_ef_research_upper_scope',
    buildingId: 'bldg_ef_research_lab',
    buildingName: 'Evergreen Forest Ecology Research Laboratory',
    type: 'computer',
    label: 'Canopy Sensor & Weather Station Console',
    promptAction: 'Download Forest Canopy Telemetry',
    x: -6578,
    y: Y1,
    z: -7046,
    radius: 3.2,
  },

  // === 4 Route 601 Forest Eco-Shuttle Stops ===
  ...EVERGREEN_BUS_STOPS.map((stop) => ({
    id: stop.id,
    buildingId: stop.id,
    buildingName: stop.name,
    type: 'bus_stop' as const,
    label: `Route 601 Eco-Shuttle — ${stop.name}`,
    promptAction: `Board Route 601 Forest Eco-Shuttle to ${stop.nextStopLabel} ($${stop.fareCredits})`,
    x: stop.pos.x,
    y: stop.pos.y,
    z: stop.pos.z,
    radius: 3.4,
    creditDelta: -stop.fareCredits,
  })),
];
