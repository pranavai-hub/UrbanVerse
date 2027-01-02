import { BoundingBox2D, CityDistrictInfo, VehicleSpec } from '../../../types/game';
import {
  VICE_BAY_18_DISTRICTS,
  VICE_BAY_METRO_LANDMARKS,
  getViceBayDistrict18At,
} from '../viceBayDistricts';

export const FOUR_CITIES: CityDistrictInfo[] = [
  {
    id: 'vice_bay',
    name: 'VICE BAY',
    tagline: 'Coastal Metropolitan Core, Highlands & Oceanfront Marina',
    status: 'Active Playable Region',
    biome: 'Tropical Coastline, Financial Bay, Botanical Park & Emerald Ridge Highlands',
    landmarks: [
      'Aethelgard Bay Tower',
      'Ocean Drive Promenade',
      'Vice Bay Marina & Pier',
      'Apex Luxury Motors Showroom (Accessible Interior)',
      'Coral Galleria Boutique & Espresso Bar (Accessible Interior)',
      'Veridian Lofts Residence (Accessible Interior)',
      'Emerald Ridge Highlands & Nature Reserve',
    ],
    coordinates: { x: 52, y: 56 },
    worldCenter: { x: 0, z: 0 },
    connections: ['I-95 North Causeway Bridge to Metrovale', 'Coastal Route 1 to Sunridge'],
    description:
      'A multi-biome coastal island metropolis featuring glass skyscrapers, accessible luxury showrooms, boutique shops, residential lofts, palm-lined oceanfront boulevards, a deep-water marina, and elevated pine highlands.',
  },
  {
    id: 'metrovale',
    name: 'METROVALE',
    tagline: 'Northern Financial Centre & Industrial Transit Hub',
    status: 'Active Playable Region',
    biome: 'High-Density Urban Canyon & Northern Causeway Plaza',
    landmarks: [
      'Central Reserve Spire (Z = -118)',
      'Metrovale Grand Station (Z = -118)',
      'I-95 Suspension Causeway Bridge',
      'Subterranean Transit Ring',
    ],
    coordinates: { x: 56, y: 18 },
    worldCenter: { x: 0, z: -115 },
    connections: ['I-95 South Causeway to Vice Bay', 'Timberline Mountain Pass to Northpoint'],
    description:
      'The northern financial powerhouse of the island. Connected directly across the I-95 Suspension Bridge from Ocean Drive, featuring steel corporate towers and transit plazas.',
  },
  {
    id: 'sunridge',
    name: 'SUNRIDGE',
    tagline: 'Southwest Hillside Estates & Entertainment District',
    status: 'Active Playable Region',
    biome: 'Rolling Hills, Amphitheatre Plaza & Suburban Estates',
    landmarks: [
      'Sunridge Amphitheatre (X = -82, Z = 48)',
      'Starlight Studio Pavilion',
      'Canyon Crest Viewpoint',
      'Coastal Route 1 West Boulevard',
    ],
    coordinates: { x: 22, y: 74 },
    worldCenter: { x: -82, z: 45 },
    connections: ['Coastal Route 1 East to Vice Bay', 'Ridge Mountain Road to Northpoint'],
    description:
      'Perched above the southwestern hills, Sunridge blends hillside estates, countryside roads, and the open-air Sunridge Amphitheatre.',
  },
  {
    id: 'northpoint',
    name: 'NORTHPOINT',
    tagline: 'Northwest Alpine Peaks, Mirror Lake & Timberline Tunnel',
    status: 'Active Playable Region',
    biome: 'Alpine Mountains, Pine Forests & Mirror Lake',
    landmarks: [
      'Mirror Lake Alpine Basin (X = -96, Z = -90)',
      'Northpoint Summit Observatory',
      'Timberline Rock Tunnel (X = -62, Z = -40)',
      'Pinecrest Mountain Lodge',
    ],
    coordinates: { x: 22, y: 22 },
    worldCenter: { x: -84, z: -85 },
    connections: ['Timberline Tunnel to Vice Bay', 'Eastern Viaduct to Metrovale'],
    description:
      'A rugged northwest mountain frontier of pine forests, elevated ridges, the Timberline Rock Tunnel, and Mirror Lake.',
  },
];

export const GARAGE_VEHICLES: VehicleSpec[] = [
  {
    id: 'valkyrie_gt',
    name: 'Aethelgard Valkyrie GT',
    category: 'Sports Car',
    className: 'Grand Tourer Sports Coupé',
    colorHex: '#e11d48',
    accentHex: '#38bdf8',
    topSpeedKmh: 248,
    acceleration: 9.4,
    handling: 9.1,
    braking: 9.2,
    massKg: 1420,
    lengthM: 4.58,
    widthM: 1.96,
    heightM: 1.24,
    wheelbaseM: 2.68,
    drivetrain: 'RWD',
    seats: 2,
    price: 165000,
    unlocked: true,
  },
  {
    id: 'solaris_rs',
    name: 'Solaris RS Coupé',
    category: 'Sports Car',
    className: 'Precision Sports Coupé',
    colorHex: '#f59e0b',
    accentHex: '#f8fafc',
    topSpeedKmh: 232,
    acceleration: 8.8,
    handling: 9.5,
    braking: 9.0,
    massKg: 1380,
    lengthM: 4.46,
    widthM: 1.91,
    heightM: 1.26,
    wheelbaseM: 2.62,
    drivetrain: 'RWD',
    seats: 2,
    price: 128000,
    unlocked: true,
  },
  {
    id: 'obsidian_v12',
    name: 'Obsidian Apex V12',
    category: 'Supercar',
    className: 'Mid-Engine Carbon Supercar',
    colorHex: '#0284c7',
    accentHex: '#22d3ee',
    topSpeedKmh: 312,
    acceleration: 9.8,
    handling: 9.6,
    braking: 9.7,
    massKg: 1390,
    lengthM: 4.66,
    widthM: 2.04,
    heightM: 1.16,
    wheelbaseM: 2.7,
    drivetrain: 'AWD',
    seats: 2,
    price: 380000,
    unlocked: true,
  },
  {
    id: 'metrovale_sedan',
    name: 'Metrovale Sovereign S8',
    category: 'Sedan',
    className: 'Four-Door Executive Sedan',
    colorHex: '#475569',
    accentHex: '#38bdf8',
    topSpeedKmh: 218,
    acceleration: 8.1,
    handling: 8.5,
    braking: 8.8,
    massKg: 1710,
    lengthM: 4.92,
    widthM: 1.88,
    heightM: 1.44,
    wheelbaseM: 2.92,
    drivetrain: 'AWD',
    seats: 4,
    price: 68000,
    unlocked: true,
  },
  {
    id: 'titan_suv',
    name: 'Veridian Titan AWD',
    category: 'SUV',
    className: 'Full-Size All-Wheel SUV',
    colorHex: '#10b981',
    accentHex: '#facc15',
    topSpeedKmh: 205,
    acceleration: 7.9,
    handling: 8.3,
    braking: 8.7,
    massKg: 2350,
    lengthM: 5.08,
    widthM: 2.02,
    heightM: 1.82,
    wheelbaseM: 2.98,
    drivetrain: 'AWD',
    seats: 5,
    price: 92000,
    unlocked: true,
  },
  {
    id: 'enus_deity_lux',
    name: 'Enus Deity V12 Royale',
    category: 'Luxury Car',
    className: 'Chauffeur Flagship Luxury Limousine',
    colorHex: '#1e1b4b',
    accentHex: '#fde047',
    topSpeedKmh: 236,
    acceleration: 8.6,
    handling: 8.4,
    braking: 9.0,
    massKg: 2240,
    lengthM: 5.38,
    widthM: 1.96,
    heightM: 1.48,
    wheelbaseM: 3.22,
    drivetrain: 'AWD',
    seats: 4,
    price: 245000,
    unlocked: true,
  },
  {
    id: 'dominator_gtx',
    name: 'Vapid Dominator GTX 5.0',
    category: 'Muscle Car',
    className: 'Supercharged V8 Muscle Fastback',
    colorHex: '#dc2626',
    accentHex: '#f8fafc',
    topSpeedKmh: 244,
    acceleration: 9.1,
    handling: 7.8,
    braking: 8.2,
    massKg: 1760,
    lengthM: 4.82,
    widthM: 1.94,
    heightM: 1.38,
    wheelbaseM: 2.74,
    drivetrain: 'RWD',
    seats: 4,
    price: 84000,
    unlocked: true,
  },
  {
    id: 'caracara_pickup',
    name: 'Vapid Caracara 4x4 Crew Cab',
    category: 'Pickup Truck',
    className: 'Heavy-Duty Open-Bed Pickup Truck',
    colorHex: '#0369a1',
    accentHex: '#e2e8f0',
    topSpeedKmh: 188,
    acceleration: 7.6,
    handling: 7.9,
    braking: 8.1,
    massKg: 2580,
    lengthM: 5.65,
    widthM: 2.08,
    heightM: 1.92,
    wheelbaseM: 3.45,
    drivetrain: 'AWD',
    seats: 4,
    price: 64000,
    unlocked: true,
  },
  {
    id: 'pony_cargo_van',
    name: 'Brute Pony Express Van',
    category: 'Van',
    className: 'Commercial Utility & Passenger Van',
    colorHex: '#f8fafc',
    accentHex: '#0284c7',
    topSpeedKmh: 162,
    acceleration: 6.6,
    handling: 7.3,
    braking: 7.8,
    massKg: 2420,
    lengthM: 5.35,
    widthM: 1.98,
    heightM: 2.15,
    wheelbaseM: 3.25,
    drivetrain: 'RWD',
    seats: 6,
    price: 46000,
    unlocked: true,
  },
  {
    id: 'maibatsu_delivery',
    name: 'Maibatsu Mule Box Delivery',
    category: 'Delivery Truck',
    className: 'Medium Logistics Box Truck',
    colorHex: '#eab308',
    accentHex: '#1e293b',
    topSpeedKmh: 146,
    acceleration: 5.9,
    handling: 6.9,
    braking: 7.5,
    massKg: 4650,
    lengthM: 6.8,
    widthM: 2.35,
    heightM: 2.95,
    wheelbaseM: 4.1,
    drivetrain: 'RWD',
    seats: 2,
    price: 72000,
    unlocked: true,
  },
  {
    id: 'ironworks_hauler',
    name: 'Ironworks Heavy Hauler',
    category: 'Heavy Truck',
    className: 'Industrial Heavy Semi & Freight Rig',
    colorHex: '#b45309',
    accentHex: '#fbbf24',
    topSpeedKmh: 138,
    acceleration: 5.4,
    handling: 6.4,
    braking: 7.4,
    massKg: 8900,
    lengthM: 8.4,
    widthM: 2.55,
    heightM: 3.45,
    wheelbaseM: 5.2,
    drivetrain: 'RWD',
    seats: 2,
    price: 135000,
    unlocked: true,
  },
  {
    id: 'vice_city_bus',
    name: 'Brute CityTransit 40ft Bus',
    category: 'Bus',
    className: 'Metropolitan Public Transit Coach',
    colorHex: '#0284c7',
    accentHex: '#38bdf8',
    topSpeedKmh: 128,
    acceleration: 5.2,
    handling: 6.5,
    braking: 7.6,
    massKg: 11800,
    lengthM: 11.4,
    widthM: 2.55,
    heightM: 3.2,
    wheelbaseM: 6.1,
    drivetrain: 'RWD',
    seats: 36,
    price: 148000,
    unlocked: true,
  },
  {
    id: 'vice_yellow_taxi',
    name: 'Vapid Stanier Yellow Cab',
    category: 'Taxi',
    className: 'Metropolitan Dispatch Taxi Sedan',
    colorHex: '#facc15',
    accentHex: '#0f172a',
    topSpeedKmh: 196,
    acceleration: 7.7,
    handling: 8.3,
    braking: 8.5,
    massKg: 1690,
    lengthM: 4.86,
    widthM: 1.86,
    heightM: 1.48,
    wheelbaseM: 2.86,
    drivetrain: 'RWD',
    seats: 4,
    price: 42000,
    unlocked: true,
  },
  {
    id: 'apex_streetfighter',
    name: 'Apex V4 Streetfighter',
    category: 'Motorcycle',
    className: '1100cc Superbike Motorcycle',
    colorHex: '#f97316',
    accentHex: '#fef08a',
    topSpeedKmh: 268,
    acceleration: 9.9,
    handling: 9.7,
    braking: 9.0,
    massKg: 215,
    lengthM: 2.08,
    widthM: 0.78,
    heightM: 1.14,
    wheelbaseM: 1.44,
    drivetrain: 'RWD',
    seats: 2,
    price: 34000,
    unlocked: true,
  },
  {
    id: 'vice_interceptor',
    name: 'Vice Bay Safety Interceptor',
    category: 'Emergency Vehicle',
    className: 'High-Response Police & Rescue Unit',
    colorHex: '#0f172a',
    accentHex: '#ef4444',
    topSpeedKmh: 245,
    acceleration: 9.2,
    handling: 9.0,
    braking: 9.4,
    massKg: 1890,
    lengthM: 4.98,
    widthM: 1.94,
    heightM: 1.54,
    wheelbaseM: 2.9,
    drivetrain: 'AWD',
    seats: 4,
    price: 112000,
    unlocked: true,
  },
  {
    id: 'kamacho_trail_4x4',
    name: 'Canis Kamacho Trail 4x4',
    category: 'Off-Road Vehicle',
    className: 'Expedition Rock-Crawler 4x4',
    colorHex: '#65a30d',
    accentHex: '#f97316',
    topSpeedKmh: 182,
    acceleration: 8.3,
    handling: 9.2,
    braking: 8.6,
    massKg: 2290,
    lengthM: 4.78,
    widthM: 2.06,
    heightM: 1.96,
    wheelbaseM: 2.95,
    drivetrain: 'AWD',
    seats: 4,
    price: 96000,
    unlocked: true,
  },
  {
    id: 'corsair_marina_boat',
    name: 'Corsair Stinger 380 Speedboat',
    category: 'Boat',
    className: 'Twin-Outboard Offshore Powerboat',
    colorHex: '#06b6d4',
    accentHex: '#f8fafc',
    topSpeedKmh: 158,
    acceleration: 8.5,
    handling: 8.7,
    braking: 7.9,
    massKg: 1950,
    lengthM: 8.8,
    widthM: 2.6,
    heightM: 1.85,
    wheelbaseM: 5.4,
    drivetrain: 'MARINE',
    seats: 6,
    price: 185000,
    isWatercraft: true,
    unlocked: true,
  },
];

export const VICE_BAY_BUILDINGS: BoundingBox2D[] = [
  // 1. NW Block — Downtown Skyscraper & Corporate Tower
  {
    id: 'bldg_aethelgard_tower',
    name: 'Aethelgard Bay Tower',
    purpose: 'Corporate Office',
    region: 'vice_bay',
    floors: 2,
    minX: -36,
    maxX: -14,
    minZ: -31,
    maxZ: -11,
    height: 44,
    enterable: true,
    interiorDoorSide: 'south',
    walkInDoor: {
      x: -25,
      z: -11,
      radius: 3.2,
      side: 'south',
    },
    initiallyUnlocked: true,
    unlockMissionId: 'mission_01_arrival',
    lockReason:
      'Security Clearance Required: Complete Mission 01 (Vice Bay Horizon) to unlock Executive Lobby.',
    interiorDoor: {
      x: -14,
      z: -20,
      radius: 4.5,
    },
  },
  // 2. NW Block West — Residential Apartment Complex
  {
    id: 'bldg_veridian_residences',
    name: 'Veridian Lofts Residence (Accessible Interior)',
    purpose: 'Residential Lofts',
    region: 'vice_bay',
    floors: 2,
    minX: -56,
    maxX: -40,
    minZ: -31,
    maxZ: -11,
    height: 14,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -40,
      z: -20,
      radius: 3.6,
    },
  },
  // 3. NE Block — Luxury Vehicle Showroom & Tuning Garage
  {
    id: 'bldg_apex_showroom',
    name: 'Apex Luxury Showroom & Tuning Shop (Accessible Interior)',
    purpose: 'Showroom & Garage',
    region: 'vice_bay',
    floors: 1,
    minX: 14,
    maxX: 38,
    minZ: -30,
    maxZ: -10,
    height: 11,
    enterable: true,
    interiorDoorSide: 'west',
    initiallyUnlocked: true,
    interiorDoor: {
      x: 14,
      z: -20,
      radius: 3.4,
    },
  },
  // 4. SW Block — Grand Vice Bay Hotel
  {
    id: 'bldg_palm_hotel',
    name: 'Grand Vice Bay Hotel',
    purpose: 'Luxury Hotel',
    region: 'vice_bay',
    floors: 2,
    minX: -36,
    maxX: -14,
    minZ: 10,
    maxZ: 31,
    height: 34,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    unlockMissionId: 'mission_02_grand_tour',
    lockReason:
      'VIP Keycard Required: Complete Mission 02 (Coastal Velocity Trial) to access the Grand Hotel Penthouse.',
    interiorDoor: {
      x: -14,
      z: 20,
      radius: 4.0,
    },
  },
  // 5. SW Block West — Shopping Mall, Supermarket & Espresso Café
  {
    id: 'bldg_coral_mall',
    name: 'Coral Galleria Mall, Market & Espresso Bar',
    purpose: 'Shopping Mall',
    region: 'vice_bay',
    floors: 1,
    minX: -58,
    maxX: -40,
    minZ: 10,
    maxZ: 31,
    height: 12,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -40,
      z: 20,
      radius: 3.6,
    },
  },
  // 6. Far North Block West — Coastal College & Media HQ
  {
    id: 'bldg_horizon_media',
    name: 'Horizon Coastal College & Media HQ',
    purpose: 'College & Media HQ',
    region: 'vice_bay',
    floors: 2,
    minX: -36,
    maxX: -14,
    minZ: -72,
    maxZ: -50,
    height: 38,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    unlockMissionId: 'mission_03_joint_recon',
    lockReason:
      'Press Credential Locked: Start or Complete Mission 03 (Twin Shadows Over Vice Bay) to unlock.',
    interiorDoor: {
      x: -14,
      z: -60,
      radius: 4.0,
    },
  },
  // 7. Far North Block East — Police Station & Safety Precinct
  {
    id: 'bldg_marina_condos',
    name: 'Vice Bay Police Station & Safety Precinct',
    purpose: 'Police Station',
    region: 'vice_bay',
    floors: 2,
    minX: 14,
    maxX: 38,
    minZ: -72,
    maxZ: -50,
    height: 29,
    enterable: true,
    interiorDoorSide: 'west',
    initiallyUnlocked: true,
    interiorDoor: {
      x: 14,
      z: -61,
      radius: 3.8,
    },
  },
  // 8. Far South Block West — Central Bank & Trade Center
  {
    id: 'bldg_harbour_exchange',
    name: 'Vice Bay Central Bank & Trade Center',
    purpose: 'Bank & Trade Center',
    region: 'vice_bay',
    floors: 2,
    minX: -36,
    maxX: -14,
    minZ: 50,
    maxZ: 72,
    height: 31,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -14,
      z: 61,
      radius: 3.8,
    },
  },
  // 9. Far South Block East — Restaurant, Café & Marina Club
  {
    id: 'bldg_solstice_club',
    name: 'Solstice Bay Restaurant & Marina Club',
    purpose: 'Restaurant & Marina Club',
    region: 'vice_bay',
    floors: 1,
    minX: 14,
    maxX: 36,
    minZ: 50,
    maxZ: 68,
    height: 14,
    enterable: true,
    interiorDoorSide: 'west',
    initiallyUnlocked: true,
    interiorDoor: {
      x: 14,
      z: 59,
      radius: 3.6,
    },
  },
  // 10. Far North-West Block — Vice Bay General Hospital
  {
    id: 'bldg_vice_hospital',
    name: 'Vice Bay General Hospital',
    purpose: 'Hospital',
    region: 'vice_bay',
    floors: 2,
    minX: -56,
    maxX: -40,
    minZ: -72,
    maxZ: -50,
    height: 22,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -40,
      z: -61,
      radius: 3.6,
    },
  },
  // 11. Far South-West Block — Vice Bay Fire Station #1
  {
    id: 'bldg_vice_fire_station',
    name: 'Vice Bay Fire Station #1',
    purpose: 'Fire Station',
    region: 'vice_bay',
    floors: 1,
    minX: -56,
    maxX: -40,
    minZ: 50,
    maxZ: 72,
    height: 15,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -40,
      z: 61,
      radius: 4.0,
    },
  },
  // 12. South Waterfront Service Block — Underground Parking & Service Garage
  {
    id: 'bldg_vice_parking_garage',
    name: 'Vice Bay Underground Parking & Service Garage',
    purpose: 'Underground Parking & Service',
    region: 'vice_bay',
    floors: 1,
    minX: 14,
    maxX: 38,
    minZ: 76,
    maxZ: 94,
    height: 10,
    enterable: true,
    interiorDoorSide: 'west',
    initiallyUnlocked: true,
    interiorDoor: {
      x: 14,
      z: 85,
      radius: 4.2,
    },
  },
  // METROVALE GATEWAY REGION (North across I-95 Bridge: Z = -140 to -110 — Upgraded in Phase 12)
  {
    id: 'bldg_metrovale_reserve',
    name: 'Metrovale Central Reserve Spire',
    purpose: 'Corporate Office',
    region: 'metrovale',
    floors: 1,
    minX: -34,
    maxX: -14,
    minZ: -136,
    maxZ: -116,
    height: 52,
    enterable: true,
    interiorDoorSide: 'south',
    initiallyUnlocked: true,
    walkInDoor: { x: -24, z: -116, radius: 4.0, side: 'south' },
    interiorDoor: { x: -24, z: -116, radius: 4.0 },
  },
  {
    id: 'bldg_metrovale_station',
    name: 'Metrovale Grand Transit Station',
    purpose: 'Trade Center',
    region: 'metrovale',
    floors: 1,
    minX: 14,
    maxX: 36,
    minZ: -134,
    maxZ: -116,
    height: 26,
    enterable: true,
    interiorDoorSide: 'south',
    initiallyUnlocked: true,
    walkInDoor: { x: 25, z: -116, radius: 4.0, side: 'south' },
    interiorDoor: { x: 25, z: -116, radius: 4.0 },
  },
  // SUNRIDGE REGION (Southwest Hillside Gateway — Upgraded in Phase 13)
  {
    id: 'bldg_sunridge_amphitheatre',
    name: 'Sunridge Hillside Amphitheatre & Studios',
    purpose: 'Entertainment Pavilion',
    region: 'sunridge',
    floors: 1,
    minX: -102,
    maxX: -82,
    minZ: 50,
    maxZ: 68,
    height: 16,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    walkInDoor: { x: -82, z: 59, radius: 3.8, side: 'east' },
    interiorDoor: { x: -82, z: 59, radius: 3.8 },
  },
  // NORTHPOINT REGION (Northwest Alpine Summit — Reserved for Phase 4)
  {
    id: 'bldg_northpoint_observatory',
    name: 'Northpoint Alpine Summit Observatory',
    purpose: 'Media Headquarters',
    region: 'northpoint',
    minX: -102,
    maxX: -86,
    minZ: -70,
    maxZ: -54,
    height: 22,
    initiallyUnlocked: true,
  },
  // PHASE 11: 6 NEW ENTERABLE VICE BAY DISTRICT LANDMARKS
  ...VICE_BAY_METRO_LANDMARKS,
];

export const VICE_BAY_CORE_BUILDINGS: BoundingBox2D[] = VICE_BAY_BUILDINGS.filter(
  (b) => b.region === 'vice_bay'
);

import {
  ALL_METROVALE_BUILDINGS,
  METROVALE_12_DISTRICTS,
  METROVALE_LANDMARK_BUILDINGS,
  getMetrovaleDistrict12At,
  isInsideMetrovaleCityBounds,
} from '../metrovaleCity';

import {
  ALL_SUNRIDGE_BUILDINGS,
  SUNRIDGE_10_DISTRICTS,
  SUNRIDGE_LANDMARK_BUILDINGS,
  getSunridgeDistrict10At,
  isInsideSunridgeHillsBounds,
} from '../sunridgeHills';

import {
  ALL_IRONRIDGE_BUILDINGS,
  IRONRIDGE_12_DISTRICTS,
  IRONRIDGE_LANDMARK_BUILDINGS,
  getIronridgeDistrict12At,
  isInsideIronridgeBounds,
} from '../ironridgeIndustrial';

import {
  ALL_PARADISE_BUILDINGS,
  PARADISE_12_DISTRICTS,
  PARADISE_LANDMARK_BUILDINGS,
  getParadiseDistrict12At,
  isInsideParadiseBeachBounds,
} from '../paradiseBeach';

import {
  ALL_EVERGREEN_BUILDINGS,
  EVERGREEN_12_DISTRICTS,
  EVERGREEN_LANDMARK_BUILDINGS,
  getEvergreenDistrict12At,
  isInsideEvergreenForestBounds,
} from '../evergreenForest';

import {
  ALL_FROSTPEAK_BUILDINGS,
  FROSTPEAK_12_DISTRICTS,
  FROSTPEAK_LANDMARK_BUILDINGS,
  getFrostpeakDistrict12At,
  isInsideFrostpeakBounds,
} from '../frostpeakMountains';

import {
  ALL_ZENITH_BUILDINGS,
  ZENITH_12_DISTRICTS,
  ZENITH_LANDMARK_BUILDINGS,
  getZenithDistrictAt,
  isInsideZenithLakeRegion,
} from '../zenithLake';

import {
  ALL_RIVERVIEW_BUILDINGS,
  RIVERVIEW_12_DISTRICTS,
  RIVERVIEW_LANDMARK_BUILDINGS,
  getRiverviewDistrictAt,
  isInsideRiverviewTown,
} from '../riverviewTown';

import {
  ALL_AIRPORT_BUILDINGS,
  AIRPORT_12_DISTRICTS,
  AIRPORT_LANDMARK_BUILDINGS,
  getAirportDistrictAt,
  isInsideAirportRegion,
} from '../urbanverseAirport';

import {
  ALL_WESTRIDGE_BUILDINGS,
  WESTRIDGE_12_DISTRICTS,
  WESTRIDGE_LANDMARK_BUILDINGS,
  getWestridgeDistrictAt,
  isInsideWestridgeRegion,
} from '../westridgeCliffs';

import {
  ALL_OCEANVIEW_BUILDINGS,
  OCEANVIEW_12_DISTRICTS,
  OCEANVIEW_LANDMARK_BUILDINGS,
  getOceanviewDistrictAt,
  isInsideOceanviewRegion,
} from '../oceanviewBay';

import {
  ALL_SILVER_SANDS_BUILDINGS,
  SILVER_SANDS_12_DISTRICTS,
  SILVER_SANDS_LANDMARK_BUILDINGS,
  getSilverSandsDistrictAt,
  isInsideSilverSandsRegion,
} from '../silverSandsBeach';

import {
  ALL_DREAMLAND_BUILDINGS,
  DREAMLAND_12_DISTRICTS,
  DREAMLAND_LANDMARK_BUILDINGS,
  getDreamlandDistrictAt,
  isInsideDreamlandRegion,
} from '../dreamlandEntertainment';

import {
  ALL_GREENFIELD_BUILDINGS,
  GREENFIELD_12_DISTRICTS,
  GREENFIELD_LANDMARK_BUILDINGS,
  getGreenfieldDistrictAt,
  isInsideGreenfieldRegion,
} from '../greenfieldFarms';

import {
  ALL_PORT_ROYALE_BUILDINGS,
  PORT_ROYALE_12_DISTRICTS,
  PORT_ROYALE_LANDMARK_BUILDINGS,
  getPortRoyaleDistrictAt,
  isInsidePortRoyaleRegion,
} from '../portRoyaleHarbor';

import {
  ALL_EASTERN_FRONTIER_BUILDINGS,
  EASTERN_FRONTIER_12_DISTRICTS,
  EASTERN_FRONTIER_LANDMARK_BUILDINGS,
  getEasternFrontierDistrictAt,
  isInsideEasternFrontierRegion,
} from '../easternFrontier';

export {
  ALL_METROVALE_BUILDINGS,
  METROVALE_12_DISTRICTS,
  METROVALE_LANDMARK_BUILDINGS,
  getMetrovaleDistrict12At,
  isInsideMetrovaleCityBounds,
  ALL_SUNRIDGE_BUILDINGS,
  SUNRIDGE_10_DISTRICTS,
  SUNRIDGE_LANDMARK_BUILDINGS,
  getSunridgeDistrict10At,
  isInsideSunridgeHillsBounds,
  ALL_IRONRIDGE_BUILDINGS,
  IRONRIDGE_12_DISTRICTS,
  IRONRIDGE_LANDMARK_BUILDINGS,
  getIronridgeDistrict12At,
  isInsideIronridgeBounds,
  ALL_PARADISE_BUILDINGS,
  PARADISE_12_DISTRICTS,
  PARADISE_LANDMARK_BUILDINGS,
  getParadiseDistrict12At,
  isInsideParadiseBeachBounds,
  ALL_EVERGREEN_BUILDINGS,
  EVERGREEN_12_DISTRICTS,
  EVERGREEN_LANDMARK_BUILDINGS,
  getEvergreenDistrict12At,
  isInsideEvergreenForestBounds,
  ALL_FROSTPEAK_BUILDINGS,
  FROSTPEAK_12_DISTRICTS,
  FROSTPEAK_LANDMARK_BUILDINGS,
  getFrostpeakDistrict12At,
  isInsideFrostpeakBounds,
  ALL_ZENITH_BUILDINGS,
  ZENITH_12_DISTRICTS,
  ZENITH_LANDMARK_BUILDINGS,
  getZenithDistrictAt,
  isInsideZenithLakeRegion,
  ALL_RIVERVIEW_BUILDINGS,
  RIVERVIEW_12_DISTRICTS,
  RIVERVIEW_LANDMARK_BUILDINGS,
  getRiverviewDistrictAt,
  isInsideRiverviewTown,
  ALL_AIRPORT_BUILDINGS,
  AIRPORT_12_DISTRICTS,
  AIRPORT_LANDMARK_BUILDINGS,
  getAirportDistrictAt,
  isInsideAirportRegion,
  ALL_WESTRIDGE_BUILDINGS,
  WESTRIDGE_12_DISTRICTS,
  WESTRIDGE_LANDMARK_BUILDINGS,
  getWestridgeDistrictAt,
  isInsideWestridgeRegion,
  ALL_OCEANVIEW_BUILDINGS,
  OCEANVIEW_12_DISTRICTS,
  OCEANVIEW_LANDMARK_BUILDINGS,
  getOceanviewDistrictAt,
  isInsideOceanviewRegion,
  ALL_SILVER_SANDS_BUILDINGS,
  SILVER_SANDS_12_DISTRICTS,
  SILVER_SANDS_LANDMARK_BUILDINGS,
  getSilverSandsDistrictAt,
  isInsideSilverSandsRegion,
  ALL_DREAMLAND_BUILDINGS,
  DREAMLAND_12_DISTRICTS,
  DREAMLAND_LANDMARK_BUILDINGS,
  getDreamlandDistrictAt,
  isInsideDreamlandRegion,
  ALL_GREENFIELD_BUILDINGS,
  GREENFIELD_12_DISTRICTS,
  GREENFIELD_LANDMARK_BUILDINGS,
  getGreenfieldDistrictAt,
  isInsideGreenfieldRegion,
  ALL_PORT_ROYALE_BUILDINGS,
  PORT_ROYALE_12_DISTRICTS,
  PORT_ROYALE_LANDMARK_BUILDINGS,
  getPortRoyaleDistrictAt,
  isInsidePortRoyaleRegion,
  ALL_EASTERN_FRONTIER_BUILDINGS,
  EASTERN_FRONTIER_12_DISTRICTS,
  EASTERN_FRONTIER_LANDMARK_BUILDINGS,
  getEasternFrontierDistrictAt,
  isInsideEasternFrontierRegion,
};

export const DISTRICT_ZONES = [
  { name: 'Ocean Drive Promenade', minX: -12, maxX: 12, minZ: -85, maxZ: 85 },
  { name: 'Metrovale Financial District', minX: -60, maxX: 65, minZ: -150, maxZ: -95 },
  { name: 'Sunridge Hillside & Amphitheatre', minX: -140, maxX: -60, minZ: 12, maxZ: 135 },
  { name: 'Northpoint Alpine & Mirror Lake', minX: -145, maxX: -60, minZ: -145, maxZ: -50 },
  ...VICE_BAY_18_DISTRICTS.map((d) => ({
    name: d.name,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...METROVALE_12_DISTRICTS.map((d) => ({
    name: `Metrovale · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...SUNRIDGE_10_DISTRICTS.map((d) => ({
    name: `Sunridge Hills · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...IRONRIDGE_12_DISTRICTS.map((d) => ({
    name: `Ironridge · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...PARADISE_12_DISTRICTS.map((d) => ({
    name: `Paradise Beach · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...EVERGREEN_12_DISTRICTS.map((d) => ({
    name: `Evergreen Forest · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...FROSTPEAK_12_DISTRICTS.map((d) => ({
    name: `Frostpeak Mountains · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...ZENITH_12_DISTRICTS.map((d) => ({
    name: `Zenith Lake · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...RIVERVIEW_12_DISTRICTS.map((d) => ({
    name: `Riverview Town · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...AIRPORT_12_DISTRICTS.map((d) => ({
    name: `UrbanVerse Intl Airport · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...WESTRIDGE_12_DISTRICTS.map((d) => ({
    name: `Westridge Cliffs · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...OCEANVIEW_12_DISTRICTS.map((d) => ({
    name: `Oceanview Bay · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...SILVER_SANDS_12_DISTRICTS.map((d) => ({
    name: `Silver Sands Beach · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...DREAMLAND_12_DISTRICTS.map((d) => ({
    name: `Dreamland Entertainment · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...GREENFIELD_12_DISTRICTS.map((d) => ({
    name: `Greenfield Farms · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...PORT_ROYALE_12_DISTRICTS.map((d) => ({
    name: `Port Royale Harbor · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  ...EASTERN_FRONTIER_12_DISTRICTS.map((d) => ({
    name: `Eastern Frontier · ${d.name}`,
    minX: d.minX,
    maxX: d.maxX,
    minZ: d.minZ,
    maxZ: d.maxZ,
  })),
  { name: 'I-95 Intercity Bridge Approach', minX: -60, maxX: 60, minZ: -95, maxZ: -85 },
];

import { ISLAND_SETTLEMENTS, computeActualIslandGeographyMetrics } from '../islandGeography';

export function getDistrictNameAt(x: number, z: number): string {
  // Preserve Ocean Drive Promenade, Metrovale approach, Sunridge Hillside, and Northpoint Alpine exact district labels
  if (x >= -12 && x <= 12 && z >= -85 && z <= 85) {
    return 'Ocean Drive Promenade';
  }
  if (x >= -60 && x <= 65 && z >= -150 && z <= -95) {
    return 'Metrovale Financial District';
  }
  if (x >= -140 && x <= -60 && z >= 40 && z <= 135) {
    return 'Sunridge Hillside & Amphitheatre';
  }
  if (x >= -145 && x <= -60 && z >= -145 && z <= -50) {
    return 'Northpoint Alpine & Mirror Lake';
  }
  const mvDistrict = getMetrovaleDistrict12At(x, z);
  if (mvDistrict) {
    return mvDistrict.name;
  }
  const srDistrict = getSunridgeDistrict10At(x, z);
  if (srDistrict) {
    return srDistrict.name;
  }
  const irDistrict = getIronridgeDistrict12At(x, z);
  if (irDistrict) {
    return irDistrict.name;
  }
  const pbDistrict = getParadiseDistrict12At(x, z);
  if (pbDistrict) {
    return pbDistrict.name;
  }
  const efDistrict = getEvergreenDistrict12At(x, z);
  if (efDistrict) {
    return efDistrict.name;
  }
  const fpDistrict = getFrostpeakDistrict12At(x, z);
  if (fpDistrict) {
    return fpDistrict.name;
  }
  const zlDistrict = getZenithDistrictAt(x, z);
  if (zlDistrict) {
    return zlDistrict.name;
  }
  const rvDistrict = getRiverviewDistrictAt(x, z);
  if (rvDistrict) {
    return rvDistrict.name;
  }
  const apDistrict = getAirportDistrictAt(x, z);
  if (apDistrict) {
    return apDistrict.name;
  }
  const wcDistrict = getWestridgeDistrictAt(x, z);
  if (wcDistrict) {
    return wcDistrict.name;
  }
  const obDistrict = getOceanviewDistrictAt(x, z);
  if (obDistrict) {
    return obDistrict.name;
  }
  const ssDistrict = getSilverSandsDistrictAt(x, z);
  if (ssDistrict) {
    return ssDistrict.name;
  }
  const dlDistrict = getDreamlandDistrictAt(x, z);
  if (dlDistrict) {
    return dlDistrict.name;
  }
  const gfDistrict = getGreenfieldDistrictAt(x, z);
  if (gfDistrict) {
    return gfDistrict.name;
  }
  const prDistrict = getPortRoyaleDistrictAt(x, z);
  if (prDistrict) {
    return prDistrict.name;
  }
  const efrDistrict = getEasternFrontierDistrictAt(x, z);
  if (efrDistrict) {
    return efrDistrict.name;
  }
  const vbDistrict = getViceBayDistrict18At(x, z);
  if (vbDistrict) {
    return vbDistrict.name;
  }
  if (Math.abs(x) <= 145 && Math.abs(z) <= 150) {
    for (const zone of DISTRICT_ZONES) {
      if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
        return zone.name;
      }
    }
    return 'Vice Bay Metropolitan Sector';
  }
  let nearestName: string | null = null;
  let nearestDist = 1800;
  for (const s of ISLAND_SETTLEMENTS) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearestName = s.name;
    }
  }
  if (nearestName) return nearestName;
  return getTenZoneAt(x, z).name;
}

export type IslandZoneId =
  | 'vice_bay_central'
  | 'vice_bay_coast'
  | 'metrovale_business'
  | 'metrovale_industrial'
  | 'sunridge_residential'
  | 'sunridge_entertainment'
  | 'northpoint_mountains'
  | 'northpoint_forests'
  | 'lakewood_region'
  | 'eastern_frontier';

export interface IslandZoneInfo {
  id: IslandZoneId;
  partNumber: number;
  zoneNumber: number;
  name: string;
  parentCityId: 'vice_bay' | 'metrovale' | 'sunridge' | 'northpoint';
  areaKm2: number;
  population: number;
  populationCount: number;
  biome: string;
  tagline: string;
  description: string;
  centerX: number;
  centerZ: number;
  worldCenter: { x: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  landmarks: string[];
  connections: string[];
  primaryEconomy: string;
}

export const TOTAL_ISLAND_POPULATION = 600000;

const BASE_TEN_ISLAND_ZONES: IslandZoneInfo[] = [
  {
    id: 'vice_bay_central',
    partNumber: 1,
    zoneNumber: 1,
    name: 'Vice Bay Central',
    parentCityId: 'vice_bay',
    areaKm2: 0,
    population: 78000,
    populationCount: 78000,
    biome: 'Metropolitan Downtown, Glass Skyscrapers & Commercial Avenues',
    tagline: 'Skyscrapers, downtown, residential towers and commercial streets.',
    description:
      'The high-density coastal metropolis of Vice Bay anchored at Ocean Drive, Aethelgard Bay Tower, Veridian Lofts, and Apex Luxury Motors.',
    centerX: 0,
    centerZ: 14,
    worldCenter: { x: 0, z: 14 },
    bounds: { minX: -1400, maxX: 200, minZ: -1400, maxZ: 1400 },
    landmarks: [
      'Aethelgard Bay Tower',
      'Veridian Lofts Residence (3D Interior)',
      'Apex Luxury Motors Showroom (3D Interior)',
      'Coral Galleria Boutique & Espresso Bar (3D Interior)',
      'Grand Vice Bay Hotel',
    ],
    connections: ['Ocean Drive East to Vice Bay Coast', 'I-95 North Express to Metrovale Business'],
    primaryEconomy: 'Corporate Finance, Luxury Retail, Hospitality & Auto Dealerships',
  },
  {
    id: 'vice_bay_coast',
    partNumber: 2,
    zoneNumber: 2,
    name: 'Vice Bay Coast',
    parentCityId: 'vice_bay',
    areaKm2: 0,
    population: 64000,
    populationCount: 64000,
    biome: 'Golden Beaches, Deep-Water Harbour, Marina Pier & Coastal Cape',
    tagline: 'Beaches, harbour, marina, waterfront and coastal highways.',
    description:
      'Anchored by Vice Bay’s main city attraction — the 120 m Twin-Tower Waterfall over the lagoon — alongside eastern coastal beaches, Vice Bay Marina Pier, Coastal Ferris Wheel boardwalk, and the Eastern Frontier coastal cape.',
    centerX: 420,
    centerZ: 3600,
    worldCenter: { x: 420, z: 3600 },
    bounds: { minX: -1200, maxX: 2500, minZ: 1400, maxZ: 5400 },
    landmarks: [
      'Vice Bay Twin-Tower Waterfall (120 m — Main City Attraction)',
      'Vice Bay Marina & Wooden Pier',
      'Coastal Ferris Wheel & Boardwalk',
      'Eastern Frontier Coastal Cape',
      'Solstice Bay Waterfront Pavilion',
    ],
    connections: ['Ocean Drive South to Vice Bay Central', 'Eastern Cape Route to Port Royale Harbor'],
    primaryEconomy: 'Maritime Charter, Beach Tourism & Yacht Harbor',
  },
  {
    id: 'metrovale_business',
    partNumber: 3,
    zoneNumber: 3,
    name: 'Metrovale Business District',
    parentCityId: 'metrovale',
    areaKm2: 0,
    population: 82000,
    populationCount: 82000,
    biome: 'Northern Financial City, Corporate Spires & Express Interchanges',
    tagline: 'Financial towers, offices, hotels and business centres.',
    description:
      'Located 5.4 km north of Vice Bay along the I-95 Express Corridor, Metrovale hosts corporate headquarters and high-speed transit.',
    centerX: -2400,
    centerZ: -5400,
    worldCenter: { x: -2400, z: -5400 },
    bounds: { minX: -4800, maxX: -600, minZ: -6800, maxZ: -4200 },
    landmarks: [
      'Metrovale Central Reserve Spire',
      'Urbanverse Development Commission HQ',
      'Metrovale Executive Hotel & Conference Center',
      'Metrovale Orbital Highway Interchange',
    ],
    connections: ['I-95 South Express to Ironridge & Vice Bay', 'Paradise Coastal Highway North'],
    primaryEconomy: 'Banking & Investment, Technology Ventures & Real Estate Development',
  },
  {
    id: 'metrovale_industrial',
    partNumber: 4,
    zoneNumber: 4,
    name: 'Metrovale Industrial Zone',
    parentCityId: 'metrovale',
    areaKm2: 0,
    population: 58000,
    populationCount: 58000,
    biome: 'Heavy Manufacturing, Rail Freight Yards & Logistics Depots',
    tagline: 'Factories, warehouses, logistics centres and worker housing.',
    description:
      'Centered at Ironridge Industrial Zone between Vice Bay and Metrovale, powering heavy freight rail and construction logistics.',
    centerX: -1100,
    centerZ: -3300,
    worldCenter: { x: -1100, z: -3300 },
    bounds: { minX: -3200, maxX: 800, minZ: -4200, maxZ: -1400 },
    landmarks: [
      'Ironridge Heavy Logistics & Crane Yard',
      'Metrovale Grand Freight & Rail Terminal',
      'Northern Industrial Research Facility',
      'Dockworkers Cooperative Housing',
    ],
    connections: ['I-95 Express South to Vice Bay', 'Orbital Highway North to Metrovale'],
    primaryEconomy: 'Heavy Logistics, Construction & Machinery, Rail Freight & Manufacturing',
  },
  {
    id: 'sunridge_residential',
    partNumber: 5,
    zoneNumber: 5,
    name: 'Sunridge Residential',
    parentCityId: 'sunridge',
    areaKm2: 0,
    population: 62000,
    populationCount: 62000,
    biome: 'Western Sea Cliffs, Oceanview Coves & Sunridge Terraces',
    tagline: 'Western cliffs, oceanfront coves, hillside suburbs and schools.',
    description:
      'Spanning Westridge Cliffs, Oceanview Bay, and the tiered residential hillsides of Sunridge Hills across the western island.',
    centerX: -32000,
    centerZ: 2400,
    worldCenter: { x: -32000, z: 2400 },
    bounds: { minX: -60000, maxX: -14000, minZ: -6000, maxZ: 12000 },
    landmarks: [
      'Westridge Basalt Sea Cliffs',
      'West Horizon Regional Airfield',
      'Canyon Ridge Plateau Town',
      'Oceanview Bay Villas & Cove',
      'Sunridge Hillside Neighborhoods',
    ],
    connections: ['Pacific Escarpment Highway to Airport', 'Sunridge Parkway to Dreamland'],
    primaryEconomy: 'Community Services, Coastal Real Estate, Healthcare & Education',
  },
  {
    id: 'sunridge_entertainment',
    partNumber: 6,
    zoneNumber: 6,
    name: 'Sunridge Entertainment',
    parentCityId: 'sunridge',
    areaKm2: 0,
    population: 56000,
    populationCount: 56000,
    biome: 'Stadium District, Southern Beaches & Festival Boulevards',
    tagline: 'Stadiums, arenas, amusement districts and Silver Sands beaches.',
    description:
      'Encompasses Dreamland Entertainment Arena and the sweeping white shores of Silver Sands Beach along the southern coast.',
    centerX: -8800,
    centerZ: 6400,
    worldCenter: { x: -8800, z: 6400 },
    bounds: { minX: -11800, maxX: -5400, minZ: 2200, maxZ: 14500 },
    landmarks: [
      'Dreamland Entertainment Stadium & Arena',
      'Silver Sands Beachfront Boulevard',
      'Starlight Festival & Concert Pavilion',
      'Southern Coastal Motorsports Strip',
    ],
    connections: ['Southern Cross-Island Parkway to Vice Bay', 'South Coast Highway East to Greenfield'],
    primaryEconomy: 'Sports & Events, Coastal Tourism, Entertainment & Dining',
  },
  {
    id: 'northpoint_mountains',
    partNumber: 7,
    zoneNumber: 7,
    name: 'Northpoint Mountains',
    parentCityId: 'northpoint',
    areaKm2: 0,
    population: 42000,
    populationCount: 42000,
    biome: 'Snow-Capped Frostpeak Alpine Range (567m) & Zenith Lake Basin',
    tagline: 'High alpine peaks, mountain tunnels, passes and glacial reservoirs.',
    description:
      'High-altitude alpine mountain range soaring to 567 m above sea level, including the Frostpeak Alpine Tunnel and Zenith Lake.',
    centerX: -20500,
    centerZ: -16500,
    worldCenter: { x: -20500, z: -16500 },
    bounds: { minX: -35000, maxX: -9000, minZ: -34000, maxZ: -5000 },
    landmarks: [
      'Silverhorn Alpine Summit (640 m)',
      'Frostpeak Alpine Summit (567 m)',
      'Frostpeak Alpine Tunnel',
      'Silverhorn & Zenith Glacial Lakes',
    ],
    connections: ['Frostpeak Switchbacks to Evergreen Forest', 'Silverhorn Pass to Redwood Sanctuary'],
    primaryEconomy: 'Alpine Tourism, Hydroelectric Reservoir & Observatory Research',
  },
  {
    id: 'northpoint_forests',
    partNumber: 8,
    zoneNumber: 8,
    name: 'Northpoint Forests',
    parentCityId: 'northpoint',
    areaKm2: 0,
    population: 38000,
    populationCount: 38000,
    biome: 'Redwood Wildlife Sanctuary, Evergreen Timberlands & Clearwater Fjord',
    tagline: 'Ancient redwood sanctuaries, fjords, river bridges and aviation hubs.',
    description:
      'Stretches from Evergreen Forest and Riverview Town through Urbanverse International Airport out to the Redwood Wildlife Sanctuary and Clearwater Fjord Port.',
    centerX: -29500,
    centerZ: -12500,
    worldCenter: { x: -29500, z: -12500 },
    bounds: { minX: -60000, maxX: -14500, minZ: -24000, maxZ: -3000 },
    landmarks: [
      'Redwood Wildlife Sanctuary & Megafauna Reserve',
      'Clearwater Fjord Deep-Bay Harbor',
      'Urbanverse International Airport (Dual 1.6km Runways)',
      'Riverview Town & Steel Arch Bridge',
    ],
    connections: ['Trans-Island Airport Freeway to Vice Bay', 'Redwood Sanctuary Corridor to Clearwater Fjord'],
    primaryEconomy: 'Wildlife Conservation, International Aviation, Forestry & Fjord Shipping',
  },
  {
    id: 'lakewood_region',
    partNumber: 9,
    zoneNumber: 9,
    name: 'Lakewood Region',
    parentCityId: 'sunridge',
    areaKm2: 0,
    population: 68000,
    populationCount: 68000,
    biome: 'Freshwater River Delta, Agricultural Plains & Deep-Water Southern Port',
    tagline: 'Lakes, winding rivers, agricultural farms, villages and harbors.',
    description:
      'Fertile southern river basin spanning Lakewood Basin, Greenfield Farms, and the deep-water docks of Port Royale Harbor.',
    centerX: -22500,
    centerZ: 14500,
    worldCenter: { x: -22500, z: 14500 },
    bounds: { minX: -52000, maxX: 1600, minZ: 5400, maxZ: 34000 },
    landmarks: [
      'Golden Plains Pastoral Livestock Ranches',
      'Mistwood Delta Waterfowl Sanctuary',
      'Port Royale Deep-Water Harbor & Estuary Bridge',
      'Greenfield Farms Agricultural Cooperative',
    ],
    connections: ['Golden Plains Ranch Highway to Canyon Ridge', 'Mistwood Bridge to Dreamland'],
    primaryEconomy: 'Maritime Container Port, Pastoral Ranching, Agriculture & Wetland Reserve',
  },
  {
    id: 'eastern_frontier',
    partNumber: 10,
    zoneNumber: 10,
    name: 'Eastern Frontier',
    parentCityId: 'vice_bay',
    areaKm2: 0,
    population: 52000,
    populationCount: 52000,
    biome: 'Northeast Sandy Lagoons, Resort Peninsulas & Pine Timber Capes',
    tagline: 'Northeastern beaches, lagoons, resorts and coastal highway.',
    description:
      'The scenic northeastern peninsula framing Paradise Beach lagoons, Azure Lagoon Cove, and forests north of Metrovale.',
    centerX: -11500,
    centerZ: -13500,
    worldCenter: { x: -11500, z: -13500 },
    bounds: { minX: -24000, maxX: 6000, minZ: -34000, maxZ: -6800 },
    landmarks: [
      'Azure Lagoon Cove Peninsula',
      'Paradise Beach Resort Lagoon',
      'Cape Horizon Lighthouse & Overlook',
      'Northeast Seaplane Cove',
    ],
    connections: ['Paradise Coastal Highway to Metrovale', 'Azure Coastal Highway West to Silverhorn'],
    primaryEconomy: 'Coastal Tourism, Resorts, Seaplane Charters & Fishing',
  },
];

export const ISLAND_GEOGRAPHY_AUDIT = computeActualIslandGeographyMetrics(
  BASE_TEN_ISLAND_ZONES.map((z) => ({
    id: z.id,
    centerX: z.centerX,
    centerZ: z.centerZ,
  }))
);

export const TEN_ISLAND_ZONES: IslandZoneInfo[] = BASE_TEN_ISLAND_ZONES.map((z) => ({
  ...z,
  areaKm2: ISLAND_GEOGRAPHY_AUDIT.regionAreasKm2[z.id] ?? 0,
}));

export const TOTAL_ISLAND_AREA_KM2 = Number(
  TEN_ISLAND_ZONES.reduce((sum, z) => sum + z.areaKm2, 0).toFixed(2)
);

export function getTenZoneAt(x: number, z: number): IslandZoneInfo {
  // Nearest Voronoi zone center guarantees crisp contiguous coverage matching area integration
  let best = TEN_ISLAND_ZONES[0];
  let bestDist = Infinity;
  for (const zone of TEN_ISLAND_ZONES) {
    const d = Math.hypot(x - zone.centerX, z - zone.centerZ);
    if (d < bestDist) {
      bestDist = d;
      best = zone;
    }
  }
  return best;
}


