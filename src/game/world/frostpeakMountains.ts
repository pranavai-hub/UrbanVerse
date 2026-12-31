import { BoundingBox2D } from '../../types/game';
import { ViceBayBusStop, ViceBayInteractable } from './viceBayInteractions';

export type FrostpeakDistrictId =
  | 'fp_dist_frostpeak_summit'
  | 'fp_dist_high_alpine_range'
  | 'fp_dist_snowfield'
  | 'fp_dist_glacier_ice'
  | 'fp_dist_rocky_cliff'
  | 'fp_dist_mountain_village'
  | 'fp_dist_mountain_valley'
  | 'fp_dist_alpine_lake'
  | 'fp_dist_mountain_pass'
  | 'fp_dist_mountain_recreation'
  | 'fp_dist_pine_mountain_forest'
  | 'fp_dist_highland_meadow';

export interface FrostpeakDistrictDefinition {
  id: FrostpeakDistrictId;
  number: number;
  name: string;
  shortLabel: string;
  accentHex: string;
  category:
    | 'Summit Peak'
    | 'High Alpine'
    | 'Snowfield'
    | 'Glacier & Ice'
    | 'Rocky Cliff'
    | 'Mountain Village'
    | 'Mountain Valley'
    | 'Alpine Lake'
    | 'Mountain Pass'
    | 'Mountain Recreation'
    | 'Pine Mountain Forest'
    | 'Highland Meadow';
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

export const FROSTPEAK_CENTER = {
  x: -11400,
  y: 395.0,
  z: -8900,
  radius: 380,
  summitPeakY: 567.0,
};

/**
 * PHASE 17 — Complete 12-District Alpine Masterplan for Frostpeak Mountains (-11400, -8900, Base Plateau Y = 395.0 m,
 * sculpted surrounding summit peaks rising to 567.0 m).
 * Preserves existing island coordinates, alpine geography, Frostpeak Tunnel approach, and regional connections.
 */
export const FROSTPEAK_12_DISTRICTS: FrostpeakDistrictDefinition[] = [
  {
    id: 'fp_dist_frostpeak_summit',
    number: 1,
    name: 'Frostpeak Summit',
    shortLabel: 'SUMMIT 567m',
    accentHex: '#e0f2fe',
    category: 'Summit Peak',
    minX: -11630,
    maxX: -11510,
    minZ: -9130,
    maxZ: -8980,
    centerX: -11570,
    centerZ: -9055,
    speedLimitKmh: 25,
    elevationBandLabel: '395m–567m',
    primaryLandmarks: ['Frostpeak Summit Observatory & Weather Station', '567m Snow-Capped Summit Peak Ridge'],
    description: 'Highest alpine crest on Urbanverse Island featuring the Summit Observatory dome, meteorological radar mast, and panoramic snow peaks.',
  },
  {
    id: 'fp_dist_high_alpine_range',
    number: 2,
    name: 'High Alpine Mountain Range',
    shortLabel: 'HIGH ALPINE',
    accentHex: '#bae6fd',
    category: 'High Alpine',
    minX: -11510,
    maxX: -11400,
    minZ: -9130,
    maxZ: -8980,
    centerX: -11455,
    centerZ: -9055,
    speedLimitKmh: 30,
    elevationBandLabel: '395m–520m',
    primaryLandmarks: ['Upper Summit Cable-Car Chalet', 'High-Altitude Panoramic Ridge Trail'],
    description: 'Dramatic jagged granite ridges, upper aerial cable-car terminal chalet, and windswept alpine viewpoints.',
  },
  {
    id: 'fp_dist_snowfield',
    number: 3,
    name: 'Snowfield District',
    shortLabel: 'SNOWFIELD',
    accentHex: '#f1f5f9',
    category: 'Snowfield',
    minX: -11400,
    maxX: -11290,
    minZ: -9130,
    maxZ: -8980,
    centerX: -11345,
    centerZ: -9055,
    speedLimitKmh: 30,
    elevationBandLabel: '395m–470m',
    primaryLandmarks: ['Frostpeak Alpine Grand Resort & Spa', 'High-Alpine Glaciology Research Institute'],
    description: 'Deep snowdrifts, alpine ski slopes, luxury stone-and-timber mountain resort lodge, and glaciology research campus.',
  },
  {
    id: 'fp_dist_glacier_ice',
    number: 4,
    name: 'Glacier and Ice Landscape',
    shortLabel: 'GLACIER ICE',
    accentHex: '#38bdf8',
    category: 'Glacier & Ice',
    minX: -11290,
    maxX: -11170,
    minZ: -9130,
    maxZ: -8980,
    centerX: -11230,
    centerZ: -9055,
    speedLimitKmh: 20,
    elevationBandLabel: '395m–495m',
    primaryLandmarks: ['Frostpeak Glacier & Ice-Core Monitoring Station', 'Blue Ice Crevasse Field'],
    description: 'Crystalline blue-white glacier tongues, ice-core sampling laboratory, and frozen meltwater cascades feeding the Alpine Lake.',
  },
  {
    id: 'fp_dist_rocky_cliff',
    number: 5,
    name: 'Rocky Cliff District',
    shortLabel: 'ROCKY CLIFFS',
    accentHex: '#94a3b8',
    category: 'Rocky Cliff',
    minX: -11630,
    maxX: -11510,
    minZ: -8980,
    maxZ: -8830,
    centerX: -11570,
    centerZ: -8905,
    speedLimitKmh: 30,
    elevationBandLabel: '395m–455m',
    primaryLandmarks: ['Frostpeak Alpine Ranger & Mountain Rescue HQ', 'Mountain Medical & Rescue Clinic'],
    description: 'Sheer granite cliff faces patrolled by Alpine Rescue crews, mountain goat rock ledges, and emergency helipad clinic.',
  },
  {
    id: 'fp_dist_mountain_village',
    number: 6,
    name: 'Mountain Village',
    shortLabel: 'ALPINE VILLAGE',
    accentHex: '#f59e0b',
    category: 'Mountain Village',
    minX: -11510,
    maxX: -11400,
    minZ: -8980,
    maxZ: -8830,
    centerX: -11455,
    centerZ: -8905,
    speedLimitKmh: 30,
    elevationBandLabel: '395m',
    primaryLandmarks: ['Frostpeak Mountain Village Hall & Alpine Inn', 'Hearthstone Alpine Stone Tavern & Bakery'],
    description: 'Warm timber-and-stone mountain settlement with chalet inns, hearthside tavern, lantern-lit square, and overhead cable-car line.',
  },
  {
    id: 'fp_dist_mountain_valley',
    number: 7,
    name: 'Mountain Valley',
    shortLabel: 'VALLEY STREAM',
    accentHex: '#0ea5e9',
    category: 'Mountain Valley',
    minX: -11400,
    maxX: -11290,
    minZ: -8980,
    maxZ: -8830,
    centerX: -11345,
    centerZ: -8905,
    speedLimitKmh: 35,
    elevationBandLabel: '394m–410m',
    primaryLandmarks: ['Mountain Valley Emergency Alpine Refuge Shelter', 'Snowmelt Alpine River Stone Arch Bridges'],
    description: 'Carved glacial river valley spanned by stone-arch mountain bridges with a 24/7 emergency hiker refuge shelter.',
  },
  {
    id: 'fp_dist_alpine_lake',
    number: 8,
    name: 'Alpine Lake District',
    shortLabel: 'ALPINE LAKE',
    accentHex: '#06b6d4',
    category: 'Alpine Lake',
    minX: -11290,
    maxX: -11170,
    minZ: -8980,
    maxZ: -8830,
    centerX: -11230,
    centerZ: -8905,
    speedLimitKmh: 25,
    elevationBandLabel: '394.4m',
    primaryLandmarks: ['Glacial Alpine Lake Boathouse & Ice Pier Cabin', 'Cascading Snowmelt Waterfall Cove'],
    description: 'Mirror-clear glacial alpine lake ringed by snow-dusted pines, floating ice shelves, timber fishing pier, and a roaring waterfall.',
  },
  {
    id: 'fp_dist_mountain_pass',
    number: 9,
    name: 'Mountain Pass District',
    shortLabel: 'MOUNTAIN PASS',
    accentHex: '#cbd5e1',
    category: 'Mountain Pass',
    minX: -11630,
    maxX: -11510,
    minZ: -8830,
    maxZ: -8670,
    centerX: -11570,
    centerZ: -8750,
    speedLimitKmh: 45,
    elevationBandLabel: '395m–430m',
    primaryLandmarks: ['Mountain Pass Snowplow & Tunnel Maintenance Depot', 'Frostpeak Stone Tunnel Portal & Visitor Center'],
    description: 'High-elevation mountain highway gateway with stone tunnel portal, avalanche galleries, guardrails, and snowplow depot.',
  },
  {
    id: 'fp_dist_mountain_recreation',
    number: 10,
    name: 'Mountain Recreation District',
    shortLabel: 'CABLE-CAR BASE',
    accentHex: '#fb923c',
    category: 'Mountain Recreation',
    minX: -11510,
    maxX: -11400,
    minZ: -8830,
    maxZ: -8670,
    centerX: -11455,
    centerZ: -8750,
    speedLimitKmh: 30,
    elevationBandLabel: '395m',
    primaryLandmarks: ['Lower Mountain Recreation Cable-Car & Ski Base Station', 'Alpine Campfire & Glamping Terraces'],
    description: 'Base departure hub for the Frostpeak Aerial Cable-Car Gondola, alpine camping shelters, and winter recreation trails.',
  },
  {
    id: 'fp_dist_pine_mountain_forest',
    number: 11,
    name: 'Pine Mountain Forest',
    shortLabel: 'ALPINE PINES',
    accentHex: '#15803d',
    category: 'Pine Mountain Forest',
    minX: -11400,
    maxX: -11290,
    minZ: -8830,
    maxZ: -8670,
    centerX: -11345,
    centerZ: -8750,
    speedLimitKmh: 30,
    elevationBandLabel: '395m–425m',
    primaryLandmarks: ['Pine Ridge Mountain Outfitters & Climbing Guild', 'Snow-Dusted Spruce & Fir Wildlife Slope'],
    description: 'Subalpine evergreen forest of snow-laden pines and firs sheltering mountain foxes, deer, and expert climbing outfitters.',
  },
  {
    id: 'fp_dist_highland_meadow',
    number: 12,
    name: 'Highland Meadow',
    shortLabel: 'HIGHLAND MEADOW',
    accentHex: '#65a30d',
    category: 'Highland Meadow',
    minX: -11290,
    maxX: -11170,
    minZ: -8830,
    maxZ: -8670,
    centerX: -11230,
    centerZ: -8750,
    speedLimitKmh: 30,
    elevationBandLabel: '395m–415m',
    primaryLandmarks: ['Highland Alpine Pasture & Shepherd Cabins', 'Wildflower Summit Scenic Overlook'],
    description: 'Sunlit high-altitude alpine meadow dotted with hardy wildflowers, stone shepherd huts, and unobstructed southern island panoramas.',
  },
];

export function isInsideFrostpeakBounds(x: number, z: number): boolean {
  return x >= -11635 && x <= -11165 && z >= -9135 && z <= -8665;
}

export function getFrostpeakDistrict12At(x: number, z: number): FrostpeakDistrictDefinition | null {
  if (!isInsideFrostpeakBounds(x, z)) return null;
  for (const d of FROSTPEAK_12_DISTRICTS) {
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return null;
}

/**
 * 15 Enterable Multi-Room Alpine Facilities, Chalets, Observatory & Stations on Y = 395.0 m.
 * Protected corridors (all buildings strictly clear by >= 6 m):
 *   N-S roads: X = -11510, -11400, -11290
 *   E-W roads: Z = -9020, -8900, -8790, -8705
 *   Snowmelt River: X ∈ [-11354, -11336], Z ∈ [-9125, -8675]
 *   Glacial Alpine Lake: X ∈ [-11272, -11182], Z ∈ [-8968, -8844]
 */
export const FROSTPEAK_LANDMARK_BUILDINGS: BoundingBox2D[] = [
  // 1. District 1: Frostpeak Summit Observatory & Weather Station
  {
    id: 'bldg_fp_summit_observatory',
    name: 'Frostpeak Summit Observatory & Weather Station',
    minX: -11612,
    maxX: -11564,
    minZ: -9106,
    maxZ: -9052,
    height: 15,
    color: '#e0f2fe',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -11588, z: -9052, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11588, z: -9052, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 2. District 2: Upper Summit Cable-Car Chalet
  {
    id: 'bldg_fp_upper_cablecar_chalet',
    name: 'Upper Summit Cable-Car Terminal & Chalet',
    minX: -11492,
    maxX: -11426,
    minZ: -9104,
    maxZ: -9048,
    height: 13,
    color: '#dc2626',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -11459, z: -9048, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11459, z: -9048, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 3. District 3: Frostpeak Alpine Grand Resort & Spa
  {
    id: 'bldg_fp_alpine_grand_resort',
    name: 'Frostpeak Alpine Grand Resort & Lodge',
    minX: -11386,
    maxX: -11358,
    minZ: -9104,
    maxZ: -9048,
    height: 16,
    color: '#92400e',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -11372, z: -9048, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11372, z: -9048, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 4. District 3: High-Alpine Glaciology Research Institute
  {
    id: 'bldg_fp_glaciology_institute',
    name: 'High-Alpine Glaciology Research Institute',
    minX: -11330,
    maxX: -11304,
    minZ: -9102,
    maxZ: -9052,
    height: 12,
    color: '#bae6fd',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -11317, z: -9052, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11317, z: -9052, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 5. District 4: Glacier & Ice-Core Monitoring Station
  {
    id: 'bldg_fp_ice_core_station',
    name: 'Frostpeak Glacier & Ice-Core Station',
    minX: -11272,
    maxX: -11218,
    minZ: -9102,
    maxZ: -9048,
    height: 12,
    color: '#7dd3fc',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -11245, z: -9048, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11245, z: -9048, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 6. District 5: Alpine Ranger & Mountain Rescue HQ
  {
    id: 'bldg_fp_ranger_rescue_hq',
    name: 'Frostpeak Alpine Ranger & Rescue HQ',
    minX: -11612,
    maxX: -11542,
    minZ: -8996,
    maxZ: -8932,
    height: 14,
    color: '#b91c1c',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -11577, z: -8932, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11577, z: -8932, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 7. District 5: Mountain Medical & Rescue Clinic
  {
    id: 'bldg_fp_mountain_clinic',
    name: 'Frostpeak Mountain Medical & Rescue Clinic',
    minX: -11608,
    maxX: -11544,
    minZ: -8878,
    maxZ: -8822,
    height: 12,
    color: '#f8fafc',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -11576, z: -8878, radius: 2.8, side: 'north' },
    interiorDoor: { x: -11576, z: -8878, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 8. District 6: Mountain Village Hall & Alpine Inn
  {
    id: 'bldg_fp_village_hall_inn',
    name: 'Frostpeak Mountain Village Hall & Inn',
    minX: -11492,
    maxX: -11424,
    minZ: -8996,
    maxZ: -8932,
    height: 14,
    color: '#fef3c7',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -11458, z: -8932, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11458, z: -8932, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 9. District 6: Hearthstone Alpine Stone Tavern & Bakery
  {
    id: 'bldg_fp_alpine_tavern',
    name: 'Hearthstone Alpine Stone Tavern & Bakery',
    minX: -11488,
    maxX: -11426,
    minZ: -8878,
    maxZ: -8824,
    height: 12,
    color: '#fde68a',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -11457, z: -8878, radius: 2.8, side: 'north' },
    interiorDoor: { x: -11457, z: -8878, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 10. District 7: Mountain Valley Emergency Alpine Refuge Shelter
  {
    id: 'bldg_fp_refuge_shelter',
    name: 'Mountain Valley Emergency Alpine Refuge',
    minX: -11386,
    maxX: -11358,
    minZ: -8988,
    maxZ: -8936,
    height: 10,
    color: '#cbd5e1',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -11372, z: -8936, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11372, z: -8936, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 11. District 8: Glacial Alpine Lake Boathouse & Ice Pier Cabin
  {
    id: 'bldg_fp_glacial_boathouse',
    name: 'Glacial Alpine Lake Boathouse & Pier Cabin',
    minX: -11330,
    maxX: -11304,
    minZ: -8984,
    maxZ: -8934,
    height: 11,
    color: '#cffafe',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -11317, z: -8934, radius: 2.8, side: 'south' },
    interiorDoor: { x: -11317, z: -8934, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 12. District 9: Mountain Pass Snowplow & Tunnel Maintenance Depot
  {
    id: 'bldg_fp_pass_maintenance_depot',
    name: 'Mountain Pass Snowplow & Tunnel Depot',
    minX: -11610,
    maxX: -11546,
    minZ: -8772,
    maxZ: -8722,
    height: 12,
    color: '#64748b',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -11578, z: -8772, radius: 2.8, side: 'north' },
    interiorDoor: { x: -11578, z: -8772, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 13. District 9: Frostpeak Visitor & Alpine Heritage Center
  {
    id: 'bldg_fp_visitor_heritage_center',
    name: 'Frostpeak Visitor & Alpine Heritage Center',
    minX: -11604,
    maxX: -11550,
    minZ: -8694,
    maxZ: -8672,
    height: 12,
    color: '#e2e8f0',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -11577, z: -8694, radius: 2.8, side: 'north' },
    interiorDoor: { x: -11577, z: -8694, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 14. District 10: Lower Mountain Recreation Cable-Car & Ski Base Station
  {
    id: 'bldg_fp_lower_cablecar_station',
    name: 'Lower Frostpeak Cable-Car & Ski Base Station',
    minX: -11492,
    maxX: -11426,
    minZ: -8772,
    maxZ: -8722,
    height: 13,
    color: '#ea580c',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -11459, z: -8772, radius: 2.8, side: 'north' },
    interiorDoor: { x: -11459, z: -8772, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 15. District 11: Pine Ridge Mountain Outfitters & Climbing Guild
  {
    id: 'bldg_fp_mountain_outfitters',
    name: 'Pine Ridge Mountain Outfitters & Climbing Guild',
    minX: -11386,
    maxX: -11358,
    minZ: -8772,
    maxZ: -8722,
    height: 11,
    color: '#78350f',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -11372, z: -8772, radius: 2.8, side: 'north' },
    interiorDoor: { x: -11372, z: -8772, radius: 2.8 },
    interiorDoorSide: 'north',
  },
];

/**
 * 23 Detailed Non-Box Alpine Structures (Observatory Dome Tower, Weather Radar House,
 * Alpine Chalets, Snowmelt Hydro Station, Avalanche Bunkers, Shepherd Huts, Goat Overlooks).
 */
export const GENERATED_FROSTPEAK_BUILDINGS: BoundingBox2D[] = [
  // 1. Landmark Astronomical Observatory Dome & Telemetry Spire (District 1)
  {
    id: 'fp_gen_observatory_dome_tower',
    name: 'Frostpeak Astronomical Telescope Dome Tower',
    minX: -11552,
    maxX: -11528,
    minZ: -9104,
    maxZ: -9080,
    height: 26,
    color: '#f8fafc',
    district: 'business',
  },
  {
    id: 'fp_gen_weather_radar_bunker',
    name: 'High-Altitude Doppler Weather Radar House',
    minX: -11552,
    maxX: -11526,
    minZ: -9070,
    maxZ: -9046,
    height: 10,
    color: '#38bdf8',
    district: 'business',
  },
  // High Alpine Ridge viewpoints
  {
    id: 'fp_gen_summit_photo_deck',
    name: 'High Alpine Panoramic Stone Viewing Deck',
    minX: -11492,
    maxX: -11464,
    minZ: -9040,
    maxZ: -9032,
    height: 6,
    color: '#bae6fd',
    district: 'downtown',
  },
  {
    id: 'fp_gen_alpine_flag_shelter',
    name: 'Summit Trail Compass & Wind Shelter',
    minX: -11454,
    maxX: -11426,
    minZ: -9040,
    maxZ: -9032,
    height: 6,
    color: '#e0f2fe',
    district: 'downtown',
  },
  // Snowfield & Glacier District structures
  {
    id: 'fp_gen_resort_ski_chalet_1',
    name: 'Alpine Grand Private Snow Chalet East',
    minX: -11330,
    maxX: -11304,
    minZ: -9044,
    maxZ: -9032,
    height: 9,
    color: '#fef3c7',
    district: 'residential',
  },
  {
    id: 'fp_gen_glacier_ice_vault',
    name: 'Cryogenic Glacier Ice-Core Storage Vault',
    minX: -11208,
    maxX: -11184,
    minZ: -9102,
    maxZ: -9050,
    height: 9,
    color: '#7dd3fc',
    district: 'business',
  },
  // Rocky Cliff rescue pads & garages
  {
    id: 'fp_gen_rescue_helipad_hangar',
    name: 'Mountain Rescue Snowcat & Airlift Hangar',
    minX: -11536,
    maxX: -11522,
    minZ: -8994,
    maxZ: -8942,
    height: 9,
    color: '#ef4444',
    district: 'business',
  },
  {
    id: 'fp_gen_avalanche_control_post',
    name: 'Rocky Cliff Avalanche Telemetry Post',
    minX: -11536,
    maxX: -11522,
    minZ: -8874,
    maxZ: -8826,
    height: 8,
    color: '#94a3b8',
    district: 'business',
  },
  // Mountain Village chalets & square pavilion
  {
    id: 'fp_gen_village_clock_pavilion',
    name: 'Frostpeak Village Timber Clock & Bell Pavilion',
    minX: -11420,
    maxX: -11412,
    minZ: -8992,
    maxZ: -8942,
    height: 11,
    color: '#f59e0b',
    district: 'downtown',
  },
  {
    id: 'fp_gen_village_bakery_chalet',
    name: 'Alpine Wood-Fired Chalet Residence North',
    minX: -11420,
    maxX: -11412,
    minZ: -8874,
    maxZ: -8826,
    height: 9,
    color: '#fde68a',
    district: 'residential',
  },
  // Mountain Valley & Alpine Lake structures
  {
    id: 'fp_gen_snowmelt_hydro_house',
    name: 'Snowmelt Alpine Micro-Hydro Turbine House',
    minX: -11386,
    maxX: -11358,
    minZ: -8878,
    maxZ: -8832,
    height: 8,
    color: '#64748b',
    district: 'business',
  },
  {
    id: 'fp_gen_lake_warming_hut',
    name: 'Glacial Lake Angler Warming Timber Hut',
    minX: -11330,
    maxX: -11304,
    minZ: -8878,
    maxZ: -8842,
    height: 7,
    color: '#a5f3fc',
    district: 'downtown',
  },
  // Mountain Recreation District cabins & ski gear sheds
  {
    id: 'fp_gen_alpine_cabin_1',
    name: 'Frostpeak Timber A-Frame Alpine Cabin 1',
    minX: -11492,
    maxX: -11466,
    minZ: -8694,
    maxZ: -8674,
    height: 8,
    color: '#fef08a',
    district: 'residential',
  },
  {
    id: 'fp_gen_alpine_cabin_2',
    name: 'Frostpeak Timber A-Frame Alpine Cabin 2',
    minX: -11458,
    maxX: -11432,
    minZ: -8694,
    maxZ: -8674,
    height: 8,
    color: '#fed7aa',
    district: 'residential',
  },
  {
    id: 'fp_gen_ski_wax_hut',
    name: 'Cable-Car Base Ski Wax & Snowshoe Shed',
    minX: -11424,
    maxX: -11412,
    minZ: -8772,
    maxZ: -8732,
    height: 7,
    color: '#fb923c',
    district: 'downtown',
  },
  // Pine Mountain Forest climbing & wildlife cabins
  {
    id: 'fp_gen_pine_climbing_barn',
    name: 'Pine Slope Ice-Climbing & Rope Gear Barn',
    minX: -11330,
    maxX: -11304,
    minZ: -8772,
    maxZ: -8732,
    height: 8,
    color: '#86efac',
    district: 'residential',
  },
  {
    id: 'fp_gen_mountain_goat_blind',
    name: 'Alpine Goat & Eagle Observation Blind',
    minX: -11386,
    maxX: -11360,
    minZ: -8694,
    maxZ: -8674,
    height: 7,
    color: '#6ee7b7',
    district: 'residential',
  },
  {
    id: 'fp_gen_pine_fire_tower',
    name: 'Subalpine Timber Ridge Watchtower',
    minX: -11330,
    maxX: -11304,
    minZ: -8694,
    maxZ: -8674,
    height: 12,
    color: '#34d399',
    district: 'residential',
  },
  // Highland Meadow shepherd stone huts & overlooks
  {
    id: 'fp_gen_highland_shepherd_hut',
    name: 'Highland Meadow Stone Shepherd Cottage',
    minX: -11272,
    maxX: -11240,
    minZ: -8774,
    maxZ: -8740,
    height: 8,
    color: '#d9f99d',
    district: 'residential',
  },
  {
    id: 'fp_gen_highland_weather_hut',
    name: 'Highland Meadow Wind & Snowpack Station',
    minX: -11230,
    maxX: -11196,
    minZ: -8774,
    maxZ: -8740,
    height: 7,
    color: '#bef264',
    district: 'business',
  },
  {
    id: 'fp_gen_highland_overlook_gazebo',
    name: 'Southern Island Panorama Stone Gazebo',
    minX: -11268,
    maxX: -11236,
    minZ: -8694,
    maxZ: -8674,
    height: 7,
    color: '#ecfccb',
    district: 'residential',
  },
  // Mountain Pass avalanche & salt storage sheds
  {
    id: 'fp_gen_pass_salt_dome',
    name: 'Mountain Pass De-Icing Salt & Grit Dome',
    minX: -11538,
    maxX: -11522,
    minZ: -8772,
    maxZ: -8724,
    height: 8,
    color: '#cbd5e1',
    district: 'business',
  },
  {
    id: 'fp_gen_pass_tunnel_gatehouse',
    name: 'Frostpeak Tunnel Control Gatehouse',
    minX: -11540,
    maxX: -11522,
    minZ: -8694,
    maxZ: -8674,
    height: 8,
    color: '#94a3b8',
    district: 'business',
  },
];

export const ALL_FROSTPEAK_BUILDINGS: BoundingBox2D[] = [
  ...FROSTPEAK_LANDMARK_BUILDINGS,
  ...GENERATED_FROSTPEAK_BUILDINGS,
];

/**
 * 4 Route 701 Frostpeak Alpine Mountain Shuttle Stops forming a closed 4-stop alpine transit loop.
 */
export const FROSTPEAK_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_fp_village_square',
    name: 'Frostpeak Mountain Village Square & Tavern Stop',
    district: 'Mountain Village',
    pos: { x: -11406, y: 395.0, z: -8908 },
    nextStopId: 'bus_stop_fp_summit_observatory',
    nextStopLabel: 'Frostpeak Summit Observatory & Upper Cable-Car',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_fp_summit_observatory',
    name: 'Frostpeak Summit Observatory & Rescue HQ Stop',
    district: 'Frostpeak Summit',
    pos: { x: -11516, y: 395.0, z: -9012 },
    nextStopId: 'bus_stop_fp_cablecar_pass',
    nextStopLabel: 'Lower Cable-Car Base & Mountain Pass Gateway',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_fp_cablecar_pass',
    name: 'Lower Cable-Car Station & Mountain Pass Stop',
    district: 'Mountain Recreation District',
    pos: { x: -11504, y: 395.0, z: -8796 },
    nextStopId: 'bus_stop_fp_alpine_lake',
    nextStopLabel: 'Glacial Alpine Lake & Highland Meadow Trailhead',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_fp_alpine_lake',
    name: 'Glacial Alpine Lake Boathouse & Valley Stop',
    district: 'Alpine Lake District',
    pos: { x: -11296, y: 395.0, z: -8908 },
    nextStopId: 'bus_stop_fp_village_square',
    nextStopLabel: 'Frostpeak Mountain Village Square',
    fareCredits: 5,
  },
];

// ============================================================================
// STATEFUL FROSTPEAK MOUNTAINS ALPINE OPERATIONS, CABLE-CAR & OBSERVATORY ENGINE
// ============================================================================

export interface FrostpeakOperationsState {
  observatoryScansLogged: number;
  cableCarRidesCompleted: number;
  alpineHikesCompleted: number;
  summitPhotosTaken: number;
  glacialFishCaught: number;
  rescueDrillsCompleted: number;
  iceSamplesCollected: number;
  passInspectionsLogged: number;
  campNightsStayed: number;
  lodgeStaysCount: number;
  avalancheAlertLevel: 'Low — Stable Snowpack' | 'Guarded — Ridge Wind';
  weatherConditionLabel: string;
}

export interface FrostpeakOperationResult {
  success: boolean;
  message: string;
  cashDelta: number;
  healthRestore: number;
  teleportTarget?: { x: number; y: number; z: number };
  stateSnapshot: FrostpeakOperationsState;
}

export class FrostpeakOperationsEngine {
  private state: FrostpeakOperationsState = {
    observatoryScansLogged: 0,
    cableCarRidesCompleted: 0,
    alpineHikesCompleted: 0,
    summitPhotosTaken: 0,
    glacialFishCaught: 0,
    rescueDrillsCompleted: 0,
    iceSamplesCollected: 0,
    passInspectionsLogged: 0,
    campNightsStayed: 0,
    lodgeStaysCount: 0,
    avalancheAlertLevel: 'Low — Stable Snowpack',
    weatherConditionLabel: 'Crisp Alpine Clear (-4°C, 12 km/h NW)',
  };

  getState(): FrostpeakOperationsState {
    return { ...this.state };
  }

  resetForTesting() {
    this.state = {
      observatoryScansLogged: 0,
      cableCarRidesCompleted: 0,
      alpineHikesCompleted: 0,
      summitPhotosTaken: 0,
      glacialFishCaught: 0,
      rescueDrillsCompleted: 0,
      iceSamplesCollected: 0,
      passInspectionsLogged: 0,
      campNightsStayed: 0,
      lodgeStaysCount: 0,
      avalancheAlertLevel: 'Low — Stable Snowpack',
      weatherConditionLabel: 'Crisp Alpine Clear (-4°C, 12 km/h NW)',
    };
  }

  executeInteraction(interactableId: string): FrostpeakOperationResult | null {
    switch (interactableId) {
      case 'int_fp_observatory_telescope': {
        this.state.observatoryScansLogged += 1;
        this.state.weatherConditionLabel = 'Crystal Summit Visibility (-3°C, Barometer 1018 hPa)';
        return {
          success: true,
          message: `Frostpeak Summit Observatory atmospheric scan #${this.state.observatoryScansLogged} logged! Clear visibility across all 2,050 km² (+$165).`,
          cashDelta: 165,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_cablecar_ride_up': {
        this.state.cableCarRidesCompleted += 1;
        return {
          success: true,
          message: `Boarded Frostpeak Aerial Cable-Car Gondola up to High Alpine Summit Terminal (Ride #${this.state.cableCarRidesCompleted})! Panoramic ridge view unlocked.`,
          cashDelta: -15,
          healthRestore: 15,
          teleportTarget: { x: -11459, y: 395.0, z: -9045 },
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_cablecar_ride_down': {
        this.state.cableCarRidesCompleted += 1;
        return {
          success: true,
          message: `Glided down on the Frostpeak Aerial Cable-Car Gondola to Lower Mountain Recreation Station (Ride #${this.state.cableCarRidesCompleted})!`,
          cashDelta: -15,
          healthRestore: 15,
          teleportTarget: { x: -11459, y: 395.0, z: -8775 },
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_rescue_dispatch': {
        this.state.rescueDrillsCompleted += 1;
        this.state.avalancheAlertLevel = 'Low — Stable Snowpack';
        return {
          success: true,
          message: `Alpine Ranger & Rescue snowpack beacon check #${this.state.rescueDrillsCompleted} verified! All 12 mountain districts clear (+$170).`,
          cashDelta: 170,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_glaciology_ice_core': {
        this.state.iceSamplesCollected += 1;
        return {
          success: true,
          message: `Logged Glacier Ice-Core Stratigraphy Sample #${this.state.iceSamplesCollected} at Glaciology Institute. Science grant +$160!`,
          cashDelta: 160,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_pass_snowplow_check': {
        this.state.passInspectionsLogged += 1;
        return {
          success: true,
          message: `Completed Mountain Pass & Frostpeak Tunnel de-icing safety log (#${this.state.passInspectionsLogged}). Highway service pay +$150!`,
          cashDelta: 150,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_glacial_lake_fishing': {
        this.state.glacialFishCaught += 1;
        const catches = ['Alpine Arctic Char', 'Glacial Cutthroat Trout', 'Frostpeak Golden Trout'];
        const fish = catches[(this.state.glacialFishCaught - 1) % catches.length];
        return {
          success: true,
          message: `Landed a fresh ${fish} off Glacial Alpine Lake Pier (Total: ${this.state.glacialFishCaught}). Sold to Hearthstone Tavern for +$105!`,
          cashDelta: 105,
          healthRestore: 15,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_summit_photography': {
        this.state.summitPhotosTaken += 1;
        return {
          success: true,
          message: `Captured dramatic 567m Frostpeak Summit & Glacier sunrise panorama (#${this.state.summitPhotosTaken}) for Alpine Explorer Magazine (+$135)!`,
          cashDelta: 135,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_alpine_hiking_register': {
        this.state.alpineHikesCompleted += 1;
        return {
          success: true,
          message: `Completed Frostpeak Ridge & Highland Meadow Alpine Trek (#${this.state.alpineHikesCompleted}). High-altitude stamina +25 Health!`,
          cashDelta: 85,
          healthRestore: 25,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_resort_checkin':
      case 'int_fp_village_inn_checkin': {
        this.state.lodgeStaysCount += 1;
        return {
          success: true,
          message: `Checked into Frostpeak Alpine Lodge Suite (Stay #${this.state.lodgeStaysCount}). Stone fireplace, sauna & mountain view balcony ready!`,
          cashDelta: -75,
          healthRestore: 55,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_alpine_camp_checkin': {
        this.state.campNightsStayed += 1;
        return {
          success: true,
          message: `Set up thermal A-frame camp in Frostpeak Mountain Recreation District (Night #${this.state.campNightsStayed}).`,
          cashDelta: -45,
          healthRestore: 45,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_refuge_cot':
      case 'int_fp_clinic_triage':
      case 'int_fp_resort_bed': {
        return {
          success: true,
          message: 'Warmed up beside the alpine hearth with hot spiced cider and rested completely. Full 100% health restored!',
          cashDelta: 0,
          healthRestore: 100,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_tavern_hearth': {
        return {
          success: true,
          message: 'Enjoyed steaming Alpine Fondue, sourdough bread, and spiced hot chocolate at Hearthstone Stone Tavern (+40 Health).',
          cashDelta: -25,
          healthRestore: 40,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_heritage_exhibit': {
        return {
          success: true,
          message: 'Explored Frostpeak Alpine Heritage Center: geological models of the 567m massif, historic mountaineer ice axes, and tunnel engineering maps.',
          cashDelta: 0,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_glacier_sensor_log': {
        this.state.iceSamplesCollected += 1;
        return {
          success: true,
          message: `Synced Glacier meltwater flow sensors feeding Snowmelt River (#${this.state.iceSamplesCollected}). Hydrology bonus +$140!`,
          cashDelta: 140,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_fp_goat_overlook_scope': {
        return {
          success: true,
          message: 'Spotted mountain goats scaling Rocky Cliff granite ledges and golden eagles riding summit thermals (+$95 wildlife report).',
          cashDelta: 95,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      default:
        return null;
    }
  }
}

export const frostpeakOperations = new FrostpeakOperationsEngine();

/**
 * 52 Functional Frostpeak Mountains Interactables (15 doors, 8 lifts, 25 stateful alpine services/activities, 4 Route 701 stops).
 */
export const FROSTPEAK_INTERACTABLES: ViceBayInteractable[] = [
  // 15 Walk-In Building Doors
  ...FROSTPEAK_LANDMARK_BUILDINGS.map((b) => ({
    id: `door_${b.id}`,
    buildingId: b.id,
    buildingName: b.name,
    type: 'door' as const,
    label: `Enter ${b.name}`,
    promptAction: `Open ${b.name} Door`,
    x: b.walkInDoor!.x,
    y: 395.0,
    z: b.walkInDoor!.z,
    radius: 3.1,
  })),

  // 8 Two-Floor Alpine Lifts (395.0m <-> 399.2m)
  {
    id: 'int_fp_obs_elev_g',
    buildingId: 'bldg_fp_summit_observatory',
    buildingName: 'Frostpeak Summit Observatory & Weather Station',
    type: 'elevator',
    label: 'Observatory Upper Dome Deck Lift',
    promptAction: 'Ride Lift to Dome Control Deck (2F)',
    x: -11580,
    y: 395.0,
    z: -9078,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -11580, y: 399.2, z: -9078 },
  },
  {
    id: 'int_fp_obs_elev_f2',
    buildingId: 'bldg_fp_summit_observatory',
    buildingName: 'Frostpeak Summit Observatory & Weather Station',
    type: 'elevator',
    label: 'Observatory Ground Lobby Lift',
    promptAction: 'Ride Lift to Ground Floor (1F)',
    x: -11580,
    y: 399.2,
    z: -9078,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -11580, y: 395.0, z: -9078 },
  },
  {
    id: 'int_fp_resort_elev_g',
    buildingId: 'bldg_fp_alpine_grand_resort',
    buildingName: 'Frostpeak Alpine Grand Resort & Lodge',
    type: 'elevator',
    label: 'Alpine Grand Penthouse Suites Lift',
    promptAction: 'Ride Lift to Upper Mountain Suites (2F)',
    x: -11370,
    y: 395.0,
    z: -9076,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -11370, y: 399.2, z: -9076 },
  },
  {
    id: 'int_fp_resort_elev_f2',
    buildingId: 'bldg_fp_alpine_grand_resort',
    buildingName: 'Frostpeak Alpine Grand Resort & Lodge',
    type: 'elevator',
    label: 'Alpine Grand Lobby Lift',
    promptAction: 'Ride Lift to Lobby & Hearth (1F)',
    x: -11370,
    y: 399.2,
    z: -9076,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -11370, y: 395.0, z: -9076 },
  },
  {
    id: 'int_fp_village_elev_g',
    buildingId: 'bldg_fp_village_hall_inn',
    buildingName: 'Frostpeak Mountain Village Hall & Inn',
    type: 'elevator',
    label: 'Village Inn Upper Guest Loft Lift',
    promptAction: 'Ride Lift to Guest Chalet Rooms (2F)',
    x: -11450,
    y: 395.0,
    z: -8964,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -11450, y: 399.2, z: -8964 },
  },
  {
    id: 'int_fp_village_elev_f2',
    buildingId: 'bldg_fp_village_hall_inn',
    buildingName: 'Frostpeak Mountain Village Hall & Inn',
    type: 'elevator',
    label: 'Village Hall Main Lobby Lift',
    promptAction: 'Ride Lift to Village Hall (1F)',
    x: -11450,
    y: 399.2,
    z: -8964,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -11450, y: 395.0, z: -8964 },
  },
  {
    id: 'int_fp_rescue_elev_g',
    buildingId: 'bldg_fp_ranger_rescue_hq',
    buildingName: 'Frostpeak Alpine Ranger & Rescue HQ',
    type: 'elevator',
    label: 'Rescue HQ Communications Loft Lift',
    promptAction: 'Ride Lift to Alpine Dispatch Deck (2F)',
    x: -11570,
    y: 395.0,
    z: -8964,
    radius: 2.5,
    targetFloor: 1,
    targetPos: { x: -11570, y: 399.2, z: -8964 },
  },
  {
    id: 'int_fp_rescue_elev_f2',
    buildingId: 'bldg_fp_ranger_rescue_hq',
    buildingName: 'Frostpeak Alpine Ranger & Rescue HQ',
    type: 'elevator',
    label: 'Rescue HQ Ground Garage Lift',
    promptAction: 'Ride Lift to Rescue Base (1F)',
    x: -11570,
    y: 399.2,
    z: -8964,
    radius: 2.5,
    targetFloor: 0,
    targetPos: { x: -11570, y: 395.0, z: -8964 },
  },

  // 25 Stateful Alpine Operations, Cable-Car, Observatory, Fishing, Rescue & Hospitality Interactables
  {
    id: 'int_fp_observatory_telescope',
    buildingId: 'bldg_fp_summit_observatory',
    buildingName: 'Frostpeak Summit Observatory & Weather Station',
    type: 'computer',
    label: 'Summit Observatory Atmospheric & Star Console',
    promptAction: 'Run Summit Atmospheric & Weather Scan (+$165)',
    x: -11590,
    y: 395.0,
    z: -9078,
    radius: 3.4,
  },
  {
    id: 'int_fp_cablecar_ride_up',
    buildingId: 'bldg_fp_lower_cablecar_station',
    buildingName: 'Lower Frostpeak Cable-Car & Ski Base Station',
    type: 'service_desk',
    label: 'Frostpeak Aerial Cable-Car Ascent Boarding Gate',
    promptAction: 'Ride Aerial Cable-Car to Summit Terminal ($15)',
    x: -11459,
    y: 395.0,
    z: -8748,
    radius: 3.6,
  },
  {
    id: 'int_fp_cablecar_ride_down',
    buildingId: 'bldg_fp_upper_cablecar_chalet',
    buildingName: 'Upper Summit Cable-Car Terminal & Chalet',
    type: 'service_desk',
    label: 'Frostpeak Aerial Cable-Car Descent Boarding Gate',
    promptAction: 'Ride Aerial Cable-Car to Recreation Base ($15)',
    x: -11459,
    y: 395.0,
    z: -9076,
    radius: 3.6,
  },
  {
    id: 'int_fp_rescue_dispatch',
    buildingId: 'bldg_fp_ranger_rescue_hq',
    buildingName: 'Frostpeak Alpine Ranger & Rescue HQ',
    type: 'computer',
    label: 'Mountain Rescue & Avalanche Dispatch Desk',
    promptAction: 'Complete Alpine Rescue & Snowpack Check (+$170)',
    x: -11578,
    y: 395.0,
    z: -8964,
    radius: 3.5,
  },
  {
    id: 'int_fp_glaciology_ice_core',
    buildingId: 'bldg_fp_glaciology_institute',
    buildingName: 'High-Alpine Glaciology Research Institute',
    type: 'computer',
    label: 'Glaciology Ice-Core Stratigraphy Lab',
    promptAction: 'Analyze Alpine Ice-Core Sample (+$160)',
    x: -11317,
    y: 395.0,
    z: -9076,
    radius: 3.4,
  },
  {
    id: 'int_fp_glacier_sensor_log',
    buildingId: 'bldg_fp_ice_core_station',
    buildingName: 'Frostpeak Glacier & Ice-Core Station',
    type: 'computer',
    label: 'Glacier Meltwater & Crevasse Telemetry Station',
    promptAction: 'Sync Glacier Hydrology Sensors (+$140)',
    x: -11245,
    y: 395.0,
    z: -9076,
    radius: 3.5,
  },
  {
    id: 'int_fp_pass_snowplow_check',
    buildingId: 'bldg_fp_pass_maintenance_depot',
    buildingName: 'Mountain Pass Snowplow & Tunnel Depot',
    type: 'service_desk',
    label: 'Mountain Pass & Tunnel De-Icing Dispatch',
    promptAction: 'Inspect Mountain Pass & Tunnel Safety (+$150)',
    x: -11578,
    y: 395.0,
    z: -8748,
    radius: 3.5,
  },
  {
    id: 'int_fp_glacial_lake_fishing',
    buildingId: 'bldg_fp_glacial_boathouse',
    buildingName: 'Glacial Alpine Lake Boathouse & Pier Cabin',
    type: 'service_desk',
    label: 'Glacial Alpine Lake Timber Fishing Pier',
    promptAction: 'Fish for Alpine Arctic Char & Trout (+$105)',
    x: -11276,
    y: 395.0,
    z: -8900,
    radius: 4.0,
  },
  {
    id: 'int_fp_summit_photography',
    buildingId: 'bldg_fp_upper_cablecar_chalet',
    buildingName: 'Upper Summit Cable-Car Terminal & Chalet',
    type: 'service_desk',
    label: 'High Alpine 567m Summit Photography Overlook',
    promptAction: 'Capture Panoramic Summit Photograph (+$135)',
    x: -11478,
    y: 395.0,
    z: -9036,
    radius: 3.8,
  },
  {
    id: 'int_fp_alpine_hiking_register',
    buildingId: 'bldg_fp_mountain_outfitters',
    buildingName: 'Pine Ridge Mountain Outfitters & Climbing Guild',
    type: 'service_desk',
    label: 'Frostpeak Alpine Ridge Hiking & Climbing Register',
    promptAction: 'Log Alpine Mountain Trek (+$85, +25 Health)',
    x: -11372,
    y: 395.0,
    z: -8748,
    radius: 3.4,
  },
  {
    id: 'int_fp_resort_checkin',
    buildingId: 'bldg_fp_alpine_grand_resort',
    buildingName: 'Frostpeak Alpine Grand Resort & Lodge',
    type: 'service_desk',
    label: 'Alpine Grand Resort Reception & Ski Concierge',
    promptAction: 'Check into Alpine Grand Mountain Suite ($75)',
    x: -11372,
    y: 395.0,
    z: -9070,
    radius: 3.4,
  },
  {
    id: 'int_fp_resort_bed',
    buildingId: 'bldg_fp_alpine_grand_resort',
    buildingName: 'Frostpeak Alpine Grand Resort & Lodge',
    type: 'residence_bed',
    label: 'Alpine Grand Panorama Suite Bed',
    promptAction: 'Rest in Mountain Suite (100% Health)',
    x: -11374,
    y: 399.2,
    z: -9082,
    radius: 3.0,
  },
  {
    id: 'int_fp_village_inn_checkin',
    buildingId: 'bldg_fp_village_hall_inn',
    buildingName: 'Frostpeak Mountain Village Hall & Inn',
    type: 'service_desk',
    label: 'Mountain Village Inn Front Desk',
    promptAction: 'Book Village Chalet Room ($75)',
    x: -11458,
    y: 395.0,
    z: -8964,
    radius: 3.4,
  },
  {
    id: 'int_fp_alpine_camp_checkin',
    buildingId: 'bldg_fp_lower_cablecar_station',
    buildingName: 'Lower Frostpeak Cable-Car & Ski Base Station',
    type: 'service_desk',
    label: 'Frostpeak Thermal A-Frame Alpine Camp Desk',
    promptAction: 'Reserve Heated Alpine A-Frame Cabin ($45)',
    x: -11458,
    y: 395.0,
    z: -8698,
    radius: 3.6,
  },
  {
    id: 'int_fp_refuge_cot',
    buildingId: 'bldg_fp_refuge_shelter',
    buildingName: 'Mountain Valley Emergency Alpine Refuge',
    type: 'residence_bed',
    label: 'Alpine Emergency Refuge Warm Cot & Stove',
    promptAction: 'Warm Up & Rest at Emergency Refuge (100% Health)',
    x: -11372,
    y: 395.0,
    z: -8962,
    radius: 3.2,
  },
  {
    id: 'int_fp_clinic_triage',
    buildingId: 'bldg_fp_mountain_clinic',
    buildingName: 'Frostpeak Mountain Medical & Rescue Clinic',
    type: 'hospital_care',
    label: 'Altitude Acclimatization & Mountain Clinic Station',
    promptAction: 'Receive Free Altitude Recovery Care (100% Health)',
    x: -11576,
    y: 395.0,
    z: -8850,
    radius: 3.4,
  },
  {
    id: 'int_fp_tavern_hearth',
    buildingId: 'bldg_fp_alpine_tavern',
    buildingName: 'Hearthstone Alpine Stone Tavern & Bakery',
    type: 'restaurant',
    label: 'Hearthstone Alpine Fondue & Hot Cocoa Counter',
    promptAction: 'Order Alpine Fondue & Hot Chocolate ($25)',
    x: -11457,
    y: 395.0,
    z: -8852,
    radius: 3.4,
  },
  {
    id: 'int_fp_heritage_exhibit',
    buildingId: 'bldg_fp_visitor_heritage_center',
    buildingName: 'Frostpeak Visitor & Alpine Heritage Center',
    type: 'service_desk',
    label: 'Frostpeak Geological & Mountaineering Exhibit',
    promptAction: 'Inspect 567m Massif Relief Map & Exhibits',
    x: -11577,
    y: 395.0,
    z: -8683,
    radius: 3.4,
  },
  {
    id: 'int_fp_goat_overlook_scope',
    buildingId: 'bldg_fp_mountain_outfitters',
    buildingName: 'Pine Ridge Mountain Outfitters & Climbing Guild',
    type: 'service_desk',
    label: 'Alpine Wildlife Spotting Scope (Goats & Eagles)',
    promptAction: 'Observe Mountain Goats & Alpine Eagles (+$95)',
    x: -11373,
    y: 395.0,
    z: -8698,
    radius: 3.8,
  },
  {
    id: 'int_fp_tavern_seat',
    buildingId: 'bldg_fp_alpine_tavern',
    buildingName: 'Hearthstone Alpine Stone Tavern & Bakery',
    type: 'seat',
    label: 'Stone Fireplace Timber Bench',
    promptAction: 'Sit by Hearthstone Fireplace',
    x: -11444,
    y: 395.0,
    z: -8852,
    radius: 2.6,
  },
  {
    id: 'int_fp_village_square_bench',
    buildingId: 'bldg_fp_village_hall_inn',
    buildingName: 'Frostpeak Mountain Village Hall & Inn',
    type: 'seat',
    label: 'Village Clock Square Timber Bench',
    promptAction: 'Sit on Mountain Village Square Bench',
    x: -11432,
    y: 395.0,
    z: -8922,
    radius: 2.8,
  },
  {
    id: 'int_fp_boathouse_bench',
    buildingId: 'bldg_fp_glacial_boathouse',
    buildingName: 'Glacial Alpine Lake Boathouse & Pier Cabin',
    type: 'seat',
    label: 'Glacial Lake Waterfall Viewing Bench',
    promptAction: 'Sit Overlooking Glacial Alpine Lake',
    x: -11317,
    y: 395.0,
    z: -8958,
    radius: 2.8,
  },
  {
    id: 'int_fp_highland_gazebo_seat',
    buildingId: 'bldg_fp_visitor_heritage_center',
    buildingName: 'Frostpeak Visitor & Alpine Heritage Center',
    type: 'seat',
    label: 'Highland Meadow Panorama Gazebo Bench',
    promptAction: 'Rest at Highland Panorama Gazebo',
    x: -11252,
    y: 395.0,
    z: -8684,
    radius: 3.2,
  },
  {
    id: 'int_fp_observatory_roof_deck',
    buildingId: 'bldg_fp_summit_observatory',
    buildingName: 'Frostpeak Summit Observatory & Weather Station',
    type: 'computer',
    label: 'Observatory Upper Dome Sky Chart Terminal',
    promptAction: 'Read Upper Dome Telemetry & Star Chart',
    x: -11590,
    y: 399.2,
    z: -9078,
    radius: 3.0,
  },
  {
    id: 'int_fp_village_atm',
    buildingId: 'bldg_fp_village_hall_inn',
    buildingName: 'Frostpeak Mountain Village Hall & Inn',
    type: 'bank_atm',
    label: 'Mountain Village Alpine Credit ATM',
    promptAction: 'Use Mountain Village ATM',
    x: -11442,
    y: 395.0,
    z: -8950,
    radius: 2.6,
  },

  // 4 Route 701 Frostpeak Alpine Mountain Shuttle Stops
  ...FROSTPEAK_BUS_STOPS.map((stop) => ({
    id: stop.id,
    buildingId: stop.id,
    buildingName: stop.name,
    type: 'bus_stop' as const,
    label: `Route 701 Alpine Shuttle — ${stop.name}`,
    promptAction: `Board Route 701 Shuttle to ${stop.nextStopLabel} ($${stop.fareCredits})`,
    x: stop.pos.x,
    y: 395.0,
    z: stop.pos.z,
    radius: 3.8,
  })),
];
