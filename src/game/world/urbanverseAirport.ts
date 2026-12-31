import { BoundingBox2D } from '../../types/game';
import { ViceBayBusStop, ViceBayInteractable } from './viceBayInteractions';

export type AirportDistrictId =
  | 'ap_dist_runway_north_west'
  | 'ap_dist_runway_north_mid'
  | 'ap_dist_runway_north_east'
  | 'ap_dist_cargo_hangars'
  | 'ap_dist_atc_emergency'
  | 'ap_dist_intl_terminal'
  | 'ap_dist_domestic_terminal'
  | 'ap_dist_fuel_gse'
  | 'ap_dist_west_parking'
  | 'ap_dist_departures_plaza'
  | 'ap_dist_airport_admin'
  | 'ap_dist_runway_south';

export interface AirportDistrictDefinition {
  id: AirportDistrictId;
  number: number;
  name: string;
  shortLabel: string;
  accentHex: string;
  category:
    | 'Runway & Holding'
    | 'Main Runway'
    | 'Cargo & Hangars'
    | 'ATC & Emergency'
    | 'International Terminal'
    | 'Domestic Terminal'
    | 'Fuel & GSE'
    | 'Parking & Rental'
    | 'Departures Plaza'
    | 'Administration & Hotel'
    | 'South Runway';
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

export const AIRPORT_CENTER = {
  x: -17400,
  y: 12.0,
  z: -2400,
  radius: 560,
};

/**
 * PHASE 20 — Complete 12-District Masterplan for UrbanVerse International Airport
 * (-17400, -2400, Flat Coastal Aviation Plateau Y = 12.0 m, plateauRadius = 680 m).
 * Spans x: [-17840..-16960] (880 m) × z: [-2700..-2100] (600 m).
 */
export const AIRPORT_12_DISTRICTS: AirportDistrictDefinition[] = [
  {
    id: 'ap_dist_runway_north_west',
    number: 1,
    name: 'Runway 09L Threshold & Holding Bay',
    shortLabel: 'RWY 09L',
    accentHex: '#64748b',
    category: 'Runway & Holding',
    minX: -17840,
    maxX: -17620,
    minZ: -2700,
    maxZ: -2520,
    centerX: -17730,
    centerZ: -2610,
    speedLimitKmh: 30,
    primaryLandmarks: ['Runway 09L Piano-Key Threshold', 'West Aircraft Holding Bay & Perimeter Road'],
    description: 'Western departure threshold of Runway 09L/27R with holding bars, approach lighting, and perimeter safety fencing.',
  },
  {
    id: 'ap_dist_runway_north_mid',
    number: 2,
    name: 'Runway 09L/27R & Parallel Taxiway A',
    shortLabel: 'TAXIWAY A',
    accentHex: '#475569',
    category: 'Main Runway',
    minX: -17620,
    maxX: -17400,
    minZ: -2700,
    maxZ: -2520,
    centerX: -17510,
    centerZ: -2610,
    speedLimitKmh: 30,
    primaryLandmarks: ['Runway 09L/27R Centerline Strip', 'Parallel Taxiway Alpha & Rapid Exits'],
    description: 'Primary international runway strip with aiming-point markings, taxiway signage, and rapid-exit connectors.',
  },
  {
    id: 'ap_dist_runway_north_east',
    number: 3,
    name: 'Runway 27R Touchdown & Approach Zone',
    shortLabel: 'RWY 27R',
    accentHex: '#64748b',
    category: 'Main Runway',
    minX: -17400,
    maxX: -17180,
    minZ: -2700,
    maxZ: -2520,
    centerX: -17290,
    centerZ: -2610,
    speedLimitKmh: 30,
    primaryLandmarks: ['Runway 27R Touchdown Zone', 'East Rapid-Exit Taxiway A4'],
    description: 'Eastern runway touchdown zone and high-speed taxiway connections feeding the Domestic & Cargo aprons.',
  },
  {
    id: 'ap_dist_cargo_hangars',
    number: 4,
    name: 'Air Cargo Terminal & Maintenance Hangars',
    shortLabel: 'CARGO/HANGARS',
    accentHex: '#f59e0b',
    category: 'Cargo & Hangars',
    minX: -17180,
    maxX: -16960,
    minZ: -2700,
    maxZ: -2520,
    centerX: -17070,
    centerZ: -2610,
    speedLimitKmh: 35,
    primaryLandmarks: ['UrbanVerse Air Cargo Terminal', 'Wide-Body Maintenance Hangars 1 & 2'],
    description: 'Heavy freighter apron, air cargo logistics hub, and full-span wide-body aircraft maintenance hangars.',
  },
  {
    id: 'ap_dist_atc_emergency',
    number: 5,
    name: 'ATC Control Tower & Fire Rescue (ARFF)',
    shortLabel: 'ATC & ARFF',
    accentHex: '#ef4444',
    category: 'ATC & Emergency',
    minX: -17840,
    maxX: -17620,
    minZ: -2520,
    maxZ: -2320,
    centerX: -17730,
    centerZ: -2420,
    speedLimitKmh: 40,
    primaryLandmarks: ['Air Traffic Control (ATC) Tower', 'Airport Fire & Emergency Rescue Station (ARFF)'],
    description: '360-degree glass Air Traffic Control tower, airport radar dome, and rapid-response crash fire rescue base.',
  },
  {
    id: 'ap_dist_intl_terminal',
    number: 6,
    name: 'International Passenger Terminal (Gates A1–A4)',
    shortLabel: 'INTL TERMINAL',
    accentHex: '#0284c7',
    category: 'International Terminal',
    minX: -17620,
    maxX: -17400,
    minZ: -2520,
    maxZ: -2320,
    centerX: -17510,
    centerZ: -2420,
    speedLimitKmh: 30,
    primaryLandmarks: ['Main International Passenger Terminal', 'Concourse Duty-Free & Jetway Gates A1–A4'],
    description: 'Flagship multi-floor glass international terminal with check-in halls, immigration, customs, duty-free, and wide-body gates.',
  },
  {
    id: 'ap_dist_domestic_terminal',
    number: 7,
    name: 'Domestic Passenger Terminal (Gates B1–B4)',
    shortLabel: 'DOMESTIC',
    accentHex: '#0ea5e9',
    category: 'Domestic Terminal',
    minX: -17400,
    maxX: -17180,
    minZ: -2520,
    maxZ: -2320,
    centerX: -17290,
    centerZ: -2420,
    speedLimitKmh: 30,
    primaryLandmarks: ['Domestic Passenger Terminal', 'Horizon Executive FBO & Gates B1–B4'],
    description: 'Streamlined island-hopper & domestic jet terminal with fast baggage claim, lounges, and private aviation FBO.',
  },
  {
    id: 'ap_dist_fuel_gse',
    number: 8,
    name: 'Aviation Fuel Farm & Ground Support Depot',
    shortLabel: 'FUEL & GSE',
    accentHex: '#eab308',
    category: 'Fuel & GSE',
    minX: -17180,
    maxX: -16960,
    minZ: -2520,
    maxZ: -2320,
    centerX: -17070,
    centerZ: -2420,
    speedLimitKmh: 35,
    primaryLandmarks: ['Aviation Fuel & Ground Support Depot', 'Automated Baggage Sorting Center'],
    description: 'Jet-A fuel tank farm, ground support vehicle staging yard, and automated baggage handling center.',
  },
  {
    id: 'ap_dist_west_parking',
    number: 9,
    name: 'Multi-Level Parking & Car Rental Plaza',
    shortLabel: 'PARKING',
    accentHex: '#6366f1',
    category: 'Parking & Rental',
    minX: -17840,
    maxX: -17620,
    minZ: -2320,
    maxZ: -2100,
    centerX: -17730,
    centerZ: -2210,
    speedLimitKmh: 35,
    primaryLandmarks: ['Multi-Level Airport Parking Garage', 'Airport Medical & Quarantine Clinic'],
    description: 'Structured multi-level passenger parking, rental car counters, and landside airport clinic.',
  },
  {
    id: 'ap_dist_departures_plaza',
    number: 10,
    name: 'Departures Drop-Off, Taxi & Transit Plaza',
    shortLabel: 'TRANSIT PLAZA',
    accentHex: '#10b981',
    category: 'Departures Plaza',
    minX: -17620,
    maxX: -17400,
    minZ: -2320,
    maxZ: -2100,
    centerX: -17510,
    centerZ: -2210,
    speedLimitKmh: 40,
    primaryLandmarks: ['Airport Express Rail, Bus & Taxi Hall', 'Terminal Departures Drop-Off Lanes'],
    description: 'Direct highway access loop with drop-off/pickup bays, taxi rank, Route 1001 Express Bus, and Metrovale Rail link.',
  },
  {
    id: 'ap_dist_airport_admin',
    number: 11,
    name: 'Airport Administration & Crew Hotel',
    shortLabel: 'ADMIN/HOTEL',
    accentHex: '#8b5cf6',
    category: 'Administration & Hotel',
    minX: -17400,
    maxX: -17180,
    minZ: -2320,
    maxZ: -2100,
    centerX: -17290,
    centerZ: -2210,
    speedLimitKmh: 35,
    primaryLandmarks: ['Skyway Airport Executive Hotel & Crew Lounge', 'UrbanVerse Aviation Authority HQ'],
    description: 'Airport corporate headquarters, airline crew rest hotel, and landscaped landside aviation park.',
  },
  {
    id: 'ap_dist_runway_south',
    number: 12,
    name: 'Runway 09R/27L & South Perimeter Zone',
    shortLabel: 'RWY 09R/27L',
    accentHex: '#475569',
    category: 'South Runway',
    minX: -17180,
    maxX: -16960,
    minZ: -2320,
    maxZ: -2100,
    centerX: -17070,
    centerZ: -2210,
    speedLimitKmh: 35,
    primaryLandmarks: ['Runway 09R/27L Commuter Strip', 'South Perimeter Service Road'],
    description: 'Secondary parallel runway dedicated to domestic commuter jets, cargo departures, and private aviation.',
  },
];

export function getAirportDistrictAt(x: number, z: number): AirportDistrictDefinition | null {
  for (let i = 0; i < AIRPORT_12_DISTRICTS.length; i++) {
    const d = AIRPORT_12_DISTRICTS[i];
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return null;
}

export function isInsideAirportRegion(x: number, z: number): boolean {
  return x >= -17840 && x <= -16960 && z >= -2700 && z <= -2100;
}

export interface AirportBuildingSpec {
  id: string;
  name: string;
  districtId: AirportDistrictId;
  category:
    | 'terminal'
    | 'atc'
    | 'emergency'
    | 'cargo'
    | 'hangar'
    | 'fuel'
    | 'parking'
    | 'transit'
    | 'admin'
    | 'hotel'
    | 'retail'
    | 'clinic'
    | 'accent';
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  floors: number;
  baseY: number;
  facadeColor: string;
  accentColor: string;
  roofColor: string;
  roofStyle: 'curved_terminal' | 'atc_tower' | 'arch_hangar' | 'flat_modern' | 'fuel_tank' | 'jetway';
  enterable: boolean;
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
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  region: 'northpoint';
  interiorDoorSide?: 'north' | 'south' | 'east' | 'west';
  interiorDoor?: BoundingBox2D['interiorDoor'];
  collider: BoundingBox2D;
  description: string;
}

type AirportBuildingInput = Omit<
  AirportBuildingSpec,
  'baseY' | 'collider' | 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'region' | 'interiorDoorSide' | 'walkInDoor'
> & {
  walkInDoor?: {
    x: number;
    z: number;
    facing: 'north' | 'south' | 'east' | 'west';
  };
};

function makeAirportBuilding(spec: AirportBuildingInput): AirportBuildingSpec {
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
    baseY: AIRPORT_CENTER.y,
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
 * AIRFIELD RUNWAYS, TAXIWAYS & LANDSIDE ACCESS ROADS (strictly clear of all buildings):
 * - North Main Runway 09L/27R: z in [-2658..-2614], x in [-17820..-16980] (840m × 44m)
 * - Parallel Taxiway Alpha: z in [-2576..-2556], x in [-17800..-17000]
 * - South Commuter Runway 09R/27L: z in [-2160..-2124], x in [-17710..-17090] (620m × 36m)
 * - Main Landside Access Blvd (Terminal Drop-off & Pickup Loop): z = -2332, x in [-17820..-16980], halfWidth = 10m
 * - North-South Airport Connector Roads: x = -17620 (West Service/Parking Ave), x = -17400 (Terminal Central Entry), x = -17180 (Cargo/East Service Ave), halfWidth = 10m (landside z in [-2420..-2180])
 */
export const AIRPORT_RUNWAYS = [
  {
    id: 'rwy_09L_27R',
    codeWest: '09L',
    codeEast: '27R',
    name: 'Runway 09L / 27R (International Main)',
    centerX: -17400,
    centerZ: -2636,
    length: 840,
    width: 44,
    minX: -17820,
    maxX: -16980,
    minZ: -2658,
    maxZ: -2614,
  },
  {
    id: 'rwy_09R_27L',
    codeWest: '09R',
    codeEast: '27L',
    name: 'Runway 09R / 27L (Domestic & Cargo)',
    centerX: -17400,
    centerZ: -2142,
    length: 620,
    width: 36,
    minX: -17710,
    maxX: -17090,
    minZ: -2160,
    maxZ: -2124,
  },
];

export const AIRPORT_TAXIWAYS = [
  { id: 'twy_alpha', name: 'Parallel Taxiway Alpha', minX: -17800, maxX: -17000, minZ: -2576, maxZ: -2556 },
  { id: 'twy_a1', name: 'Connector Taxiway A1', minX: -17748, maxX: -17726, minZ: -2614, maxZ: -2520 },
  { id: 'twy_a2', name: 'Connector Taxiway A2', minX: -17548, maxX: -17526, minZ: -2614, maxZ: -2520 },
  { id: 'twy_a3', name: 'Connector Taxiway A3', minX: -17318, maxX: -17296, minZ: -2614, maxZ: -2520 },
  { id: 'twy_a4', name: 'Connector Taxiway A4', minX: -17088, maxX: -17066, minZ: -2614, maxZ: -2520 },
];

export const AIRPORT_LANDSIDE_ROADS = {
  mainLoopZ: -2332,
  southAccessZ: -2220,
  nsXs: [-17620, -17400, -17180],
  halfWidth: 10.0,
};

/**
 * 15 Enterable International Airport Facilities (all positioned cleanly off runways, taxiways & roadways).
 */
export const AIRPORT_LANDMARK_BUILDINGS: AirportBuildingSpec[] = [
  // Central Terminal Concourse & Airside Operations (z ~ -2455..-2385, north of drop-off road z = -2332)
  makeAirportBuilding({
    id: 'bldg_ap_intl_terminal',
    name: 'UrbanVerse International Passenger Terminal',
    districtId: 'ap_dist_intl_terminal',
    category: 'terminal',
    x: -17510,
    z: -2414,
    width: 96,
    depth: 42,
    height: 15.5,
    floors: 2,
    facadeColor: '#e0f2fe',
    accentColor: '#0284c7',
    roofColor: '#0f172a',
    roofStyle: 'curved_terminal',
    enterable: true,
    walkInDoor: { x: -17510, z: -2393, facing: 'south' },
    interiorSpawn: { x: -17510, y: 12.0, z: -2404 },
    description: 'Flagship two-level international terminal housing check-in halls, security, immigration, customs, duty-free, and Gates A1–A4.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_duty_free_pavilion',
    name: 'International Concourse Duty-Free & Bistro Gallery',
    districtId: 'ap_dist_intl_terminal',
    category: 'retail',
    x: -17510,
    z: -2364,
    width: 48,
    depth: 22,
    height: 8.6,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#0ea5e9',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17510, z: -2353, facing: 'south' },
    interiorSpawn: { x: -17510, y: 12.0, z: -2360 },
    description: 'Glass-walled duty-free retail promenade, travel bookstore, and airport bistro facing the departures curb.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_domestic_terminal',
    name: 'UrbanVerse Domestic Passenger Terminal',
    districtId: 'ap_dist_domestic_terminal',
    category: 'terminal',
    x: -17290,
    z: -2414,
    width: 84,
    depth: 38,
    height: 13.8,
    floors: 2,
    facadeColor: '#f1f5f9',
    accentColor: '#0369a1',
    roofColor: '#1e293b',
    roofStyle: 'curved_terminal',
    enterable: true,
    walkInDoor: { x: -17290, z: -2395, facing: 'south' },
    interiorSpawn: { x: -17290, y: 12.0, z: -2406 },
    description: 'Modern island-hopper and domestic terminal serving regional jets at Gates B1–B4 with express baggage claim.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_vip_lounge',
    name: 'Horizon Executive Aviation & Private Jet FBO',
    districtId: 'ap_dist_domestic_terminal',
    category: 'terminal',
    x: -17290,
    z: -2364,
    width: 40,
    depth: 20,
    height: 8.4,
    floors: 1,
    facadeColor: '#fefce8',
    accentColor: '#d97706',
    roofColor: '#334155',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17290, z: -2354, facing: 'south' },
    interiorSpawn: { x: -17290, y: 12.0, z: -2361 },
    description: 'Private executive lounge, charter dispatch desk, and regional aviation terminal.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_atc_tower',
    name: 'Air Traffic Control (ATC) Tower & Operations Hub',
    districtId: 'ap_dist_atc_emergency',
    category: 'atc',
    x: -17700,
    z: -2434,
    width: 28,
    depth: 26,
    height: 12.0,
    floors: 2,
    facadeColor: '#f8fafc',
    accentColor: '#0284c7',
    roofColor: '#0f172a',
    roofStyle: 'atc_tower',
    enterable: true,
    walkInDoor: { x: -17700, z: -2421, facing: 'south' },
    interiorSpawn: { x: -17700, y: 12.0, z: -2430 },
    description: '54-meter Air Traffic Control spire and operations center coordinating both parallel runways.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_arff_fire',
    name: 'Airport Fire & Emergency Rescue Station (ARFF)',
    districtId: 'ap_dist_atc_emergency',
    category: 'emergency',
    x: -17764,
    z: -2434,
    width: 34,
    depth: 24,
    height: 9.6,
    floors: 1,
    facadeColor: '#fee2e2',
    accentColor: '#dc2626',
    roofColor: '#7f1d1d',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17764, z: -2422, facing: 'south' },
    interiorSpawn: { x: -17764, y: 12.0, z: -2430 },
    description: 'Rapid-response airport crash fire rescue bay with foam tenders positioned minutes from Runway 09L.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_cargo_terminal',
    name: 'UrbanVerse Air Cargo & Freight Logistics Terminal',
    districtId: 'ap_dist_cargo_hangars',
    category: 'cargo',
    x: -17092,
    z: -2476,
    width: 52,
    depth: 30,
    height: 11.4,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#f59e0b',
    roofColor: '#334155',
    roofStyle: 'arch_hangar',
    enterable: true,
    walkInDoor: { x: -17092, z: -2461, facing: 'south' },
    interiorSpawn: { x: -17092, y: 12.0, z: -2470 },
    description: 'International air-freight handling warehouse with customs bays and cargo loader aprons.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_hangar_maint',
    name: 'Wide-Body Aircraft Maintenance Hangar 1',
    districtId: 'ap_dist_cargo_hangars',
    category: 'hangar',
    x: -17014,
    z: -2476,
    width: 48,
    depth: 36,
    height: 15.0,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#0284c7',
    roofColor: '#1e293b',
    roofStyle: 'arch_hangar',
    enterable: true,
    walkInDoor: { x: -17014, z: -2458, facing: 'south' },
    interiorSpawn: { x: -17014, y: 12.0, z: -2470 },
    description: 'Full-span arched steel maintenance hangar servicing twin-aisle airliners and jet engines.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_fuel_gse_depot',
    name: 'Aviation Fuel & Ground Support Operations Depot',
    districtId: 'ap_dist_fuel_gse',
    category: 'fuel',
    x: -17092,
    z: -2396,
    width: 36,
    depth: 22,
    height: 8.6,
    floors: 1,
    facadeColor: '#fef9c3',
    accentColor: '#eab308',
    roofColor: '#422006',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17092, z: -2385, facing: 'south' },
    interiorSpawn: { x: -17092, y: 12.0, z: -2392 },
    description: 'Dispatch center for refueling tankers, pushback tugs, catering trucks, and airside ground crews.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_baggage_center',
    name: 'Automated Baggage Sorting & Lost-Luggage Center',
    districtId: 'ap_dist_fuel_gse',
    category: 'cargo',
    x: -17014,
    z: -2396,
    width: 36,
    depth: 22,
    height: 8.4,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#475569',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17014, z: -2385, facing: 'south' },
    interiorSpawn: { x: -17014, y: 12.0, z: -2392 },
    description: 'High-speed RFID luggage transfer facility linking International and Domestic terminals.',
  }),

  // Landside Parking, Transit, Admin, Clinic & Crew Hotel Row (between z = -2332 drop-off & z = -2220 south road)
  makeAirportBuilding({
    id: 'bldg_ap_parking_garage',
    name: 'Multi-Level Airport Parking & Car Rental Plaza',
    districtId: 'ap_dist_west_parking',
    category: 'parking',
    x: -17716,
    z: -2276,
    width: 58,
    depth: 36,
    height: 13.6,
    floors: 3,
    facadeColor: '#cbd5e1',
    accentColor: '#4f46e5',
    roofColor: '#312e81',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17716, z: -2294, facing: 'north' },
    interiorSpawn: { x: -17716, y: 12.0, z: -2282 },
    description: 'Three-level structured airport parking garage with car rental desks and EV charging bays.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_medical_customs',
    name: 'Airport Medical Clinic & Quarantine Center',
    districtId: 'ap_dist_west_parking',
    category: 'clinic',
    x: -17786,
    z: -2276,
    width: 32,
    depth: 24,
    height: 8.4,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#ef4444',
    roofColor: '#334155',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17786, z: -2288, facing: 'north' },
    interiorSpawn: { x: -17786, y: 12.0, z: -2280 },
    description: '24-hour aviation medical center providing traveler first-aid and emergency care.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_transit_center',
    name: 'Airport Express Rail, Bus & Taxi Transit Hall',
    districtId: 'ap_dist_departures_plaza',
    category: 'transit',
    x: -17510,
    z: -2276,
    width: 68,
    depth: 32,
    height: 10.6,
    floors: 1,
    facadeColor: '#ecfdf5',
    accentColor: '#10b981',
    roofColor: '#065f46',
    roofStyle: 'curved_terminal',
    enterable: true,
    walkInDoor: { x: -17510, z: -2292, facing: 'north' },
    interiorSpawn: { x: -17510, y: 12.0, z: -2282 },
    description: 'Intermodal airport transit station connecting Metrovale Express Rail, Route 1001 Buses, and Taxi Stand.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_crew_hotel',
    name: 'Skyway Airport Executive Hotel & Crew Lounge',
    districtId: 'ap_dist_airport_admin',
    category: 'hotel',
    x: -17324,
    z: -2276,
    width: 48,
    depth: 32,
    height: 15.2,
    floors: 2,
    facadeColor: '#f5f3ff',
    accentColor: '#7c3aed',
    roofColor: '#3b0764',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17324, z: -2292, facing: 'north' },
    interiorSpawn: { x: -17324, y: 12.0, z: -2282 },
    description: 'Soundproofed airport hotel serving international passengers, pilots, and cabin crews.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_admin_hq',
    name: 'UrbanVerse Aviation Authority Administration HQ',
    districtId: 'ap_dist_airport_admin',
    category: 'admin',
    x: -17240,
    z: -2276,
    width: 44,
    depth: 28,
    height: 12.4,
    floors: 2,
    facadeColor: '#e2e8f0',
    accentColor: '#0284c7',
    roofColor: '#0f172a',
    roofStyle: 'flat_modern',
    enterable: true,
    walkInDoor: { x: -17240, z: -2290, facing: 'north' },
    interiorSpawn: { x: -17240, y: 12.0, z: -2281 },
    description: 'Airport Authority executive headquarters overseeing terminal operations, safety, and regional schedules.',
  }),
];

/**
 * 23 Aviation Accent Structures (6 Glass Boarding Jetways, Hangars 2 & 3, Fuel Storage Tanks, Radar Dome, Taxi & Rental Pavilions).
 * Total structures = 15 + 23 = 38.
 */
export const AIRPORT_ACCENT_STRUCTURES: AirportBuildingSpec[] = [
  // 4 International Glass Jetway Boarding Bridges (Gates A1–A4)
  makeAirportBuilding({
    id: 'bldg_ap_jetway_a1',
    name: 'Gate A1 International Jetway Bridge',
    districtId: 'ap_dist_intl_terminal',
    category: 'accent',
    x: -17546,
    z: -2448,
    width: 8,
    depth: 22,
    height: 6.4,
    floors: 1,
    facadeColor: '#bae6fd',
    accentColor: '#0284c7',
    roofColor: '#334155',
    roofStyle: 'jetway',
    enterable: false,
    description: 'Glass passenger boarding bridge serving wide-body Gate A1.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_jetway_a2',
    name: 'Gate A2 International Jetway Bridge',
    districtId: 'ap_dist_intl_terminal',
    category: 'accent',
    x: -17522,
    z: -2448,
    width: 8,
    depth: 22,
    height: 6.4,
    floors: 1,
    facadeColor: '#bae6fd',
    accentColor: '#0284c7',
    roofColor: '#334155',
    roofStyle: 'jetway',
    enterable: false,
    description: 'Glass passenger boarding bridge serving wide-body Gate A2.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_jetway_a3',
    name: 'Gate A3 International Jetway Bridge',
    districtId: 'ap_dist_intl_terminal',
    category: 'accent',
    x: -17498,
    z: -2448,
    width: 8,
    depth: 22,
    height: 6.4,
    floors: 1,
    facadeColor: '#bae6fd',
    accentColor: '#0284c7',
    roofColor: '#334155',
    roofStyle: 'jetway',
    enterable: false,
    description: 'Glass passenger boarding bridge serving wide-body Gate A3.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_jetway_a4',
    name: 'Gate A4 International Jetway Bridge',
    districtId: 'ap_dist_intl_terminal',
    category: 'accent',
    x: -17474,
    z: -2448,
    width: 8,
    depth: 22,
    height: 6.4,
    floors: 1,
    facadeColor: '#bae6fd',
    accentColor: '#0284c7',
    roofColor: '#334155',
    roofStyle: 'jetway',
    enterable: false,
    description: 'Glass passenger boarding bridge serving wide-body Gate A4.',
  }),
  // 2 Domestic Jetway Boarding Bridges (Gates B1–B2)
  makeAirportBuilding({
    id: 'bldg_ap_jetway_b1',
    name: 'Gate B1 Domestic Jetway Bridge',
    districtId: 'ap_dist_domestic_terminal',
    category: 'accent',
    x: -17314,
    z: -2446,
    width: 8,
    depth: 20,
    height: 6.0,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#0369a1',
    roofColor: '#334155',
    roofStyle: 'jetway',
    enterable: false,
    description: 'Domestic boarding bridge at Gate B1.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_jetway_b2',
    name: 'Gate B2 Domestic Jetway Bridge',
    districtId: 'ap_dist_domestic_terminal',
    category: 'accent',
    x: -17266,
    z: -2446,
    width: 8,
    depth: 20,
    height: 6.0,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#0369a1',
    roofColor: '#334155',
    roofStyle: 'jetway',
    enterable: false,
    description: 'Domestic boarding bridge at Gate B2.',
  }),
  // Radar Dome, Weather Station & Security Posts
  makeAirportBuilding({
    id: 'bldg_ap_radar_dome',
    name: 'Primary Airport Surveillance Radar Dome',
    districtId: 'ap_dist_atc_emergency',
    category: 'accent',
    x: -17660,
    z: -2462,
    width: 14,
    depth: 14,
    height: 16.0,
    floors: 2,
    facadeColor: '#f8fafc',
    accentColor: '#0284c7',
    roofColor: '#ffffff',
    roofStyle: 'fuel_tank',
    enterable: false,
    description: 'Doppler weather and approach radar sphere.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_weather_station',
    name: 'Automated Aviation Weather Station',
    districtId: 'ap_dist_atc_emergency',
    category: 'accent',
    x: -17764,
    z: -2476,
    width: 16,
    depth: 14,
    height: 7.2,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#38bdf8',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Real-time wind shear, barometric pressure, and runway visibility hub.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_arff_bay2',
    name: 'Emergency Rescue Training Tower',
    districtId: 'ap_dist_atc_emergency',
    category: 'accent',
    x: -17808,
    z: -2434,
    width: 14,
    depth: 16,
    height: 12.0,
    floors: 2,
    facadeColor: '#fecaca',
    accentColor: '#dc2626',
    roofColor: '#7f1d1d',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'ARFF equipment tower and emergency water reservoir.',
  }),
  // Maintenance Hangars 2 & 3 + Cargo Annex
  makeAirportBuilding({
    id: 'bldg_ap_hangar_2',
    name: 'Regional Aircraft Maintenance Hangar 2',
    districtId: 'ap_dist_cargo_hangars',
    category: 'accent',
    x: -17134,
    z: -2276,
    width: 38,
    depth: 30,
    height: 12.6,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#0ea5e9',
    roofColor: '#1e293b',
    roofStyle: 'arch_hangar',
    enterable: false,
    description: 'South-side charter and regional aircraft maintenance hangar.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_hangar_3',
    name: 'Private Charter & Corporate Hangar 3',
    districtId: 'ap_dist_runway_south',
    category: 'accent',
    x: -17068,
    z: -2276,
    width: 38,
    depth: 30,
    height: 12.0,
    floors: 1,
    facadeColor: '#e2e8f0',
    accentColor: '#f59e0b',
    roofColor: '#334155',
    roofStyle: 'arch_hangar',
    enterable: false,
    description: 'Executive business jet storage and avionics workshop.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_cargo_customs_annex',
    name: 'Air Freight Cold-Chain Annex',
    districtId: 'ap_dist_runway_south',
    category: 'accent',
    x: -17004,
    z: -2276,
    width: 32,
    depth: 28,
    height: 9.4,
    floors: 1,
    facadeColor: '#f1f5f9',
    accentColor: '#64748b',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Temperature-controlled air cargo customs warehouse.',
  }),
  // 4 Cylindrical Jet-A Aviation Fuel Storage Tanks
  makeAirportBuilding({
    id: 'bldg_ap_fuel_tank_1',
    name: 'Jet-A Fuel Storage Tank #1',
    districtId: 'ap_dist_fuel_gse',
    category: 'accent',
    x: -17140,
    z: -2396,
    width: 14,
    depth: 14,
    height: 10.2,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#eab308',
    roofColor: '#cbd5e1',
    roofStyle: 'fuel_tank',
    enterable: false,
    description: 'High-capacity aviation turbine fuel reservoir #1.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_fuel_tank_2',
    name: 'Jet-A Fuel Storage Tank #2',
    districtId: 'ap_dist_fuel_gse',
    category: 'accent',
    x: -17140,
    z: -2366,
    width: 14,
    depth: 14,
    height: 10.2,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#eab308',
    roofColor: '#cbd5e1',
    roofStyle: 'fuel_tank',
    enterable: false,
    description: 'High-capacity aviation turbine fuel reservoir #2.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_fuel_tank_3',
    name: 'Jet-A Fuel Storage Tank #3',
    districtId: 'ap_dist_fuel_gse',
    category: 'accent',
    x: -17104,
    z: -2360,
    width: 14,
    depth: 14,
    height: 10.2,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#f59e0b',
    roofColor: '#cbd5e1',
    roofStyle: 'fuel_tank',
    enterable: false,
    description: 'High-capacity aviation turbine fuel reservoir #3.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_fuel_tank_4',
    name: 'Jet-A Fuel Storage Tank #4',
    districtId: 'ap_dist_fuel_gse',
    category: 'accent',
    x: -17068,
    z: -2360,
    width: 14,
    depth: 14,
    height: 10.2,
    floors: 1,
    facadeColor: '#f8fafc',
    accentColor: '#f59e0b',
    roofColor: '#cbd5e1',
    roofStyle: 'fuel_tank',
    enterable: false,
    description: 'High-capacity aviation turbine fuel reservoir #4.',
  }),
  // Ground Support Catering & De-Icing Bays
  makeAirportBuilding({
    id: 'bldg_ap_catering_kitchen',
    name: 'In-Flight Catering & Commissary Hub',
    districtId: 'ap_dist_fuel_gse',
    category: 'accent',
    x: -17014,
    z: -2360,
    width: 28,
    depth: 16,
    height: 7.4,
    floors: 1,
    facadeColor: '#fff7ed',
    accentColor: '#ea580c',
    roofColor: '#431407',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'High-volume airline catering facility supplying international flights.',
  }),
  // Terminal Curbs, Taxi Stand Canopy, Rental Car Center & Perimeter Gatehouses
  makeAirportBuilding({
    id: 'bldg_ap_departures_canopy_w',
    name: 'International Departures Glass Canopy',
    districtId: 'ap_dist_intl_terminal',
    category: 'accent',
    x: -17574,
    z: -2364,
    width: 22,
    depth: 16,
    height: 6.2,
    floors: 1,
    facadeColor: '#e0f2fe',
    accentColor: '#0284c7',
    roofColor: '#0f172a',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Covered curb check-in and luggage drop pavilion.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_departures_canopy_e',
    name: 'International Arrivals Skybridge Pavilion',
    districtId: 'ap_dist_intl_terminal',
    category: 'accent',
    x: -17446,
    z: -2364,
    width: 22,
    depth: 16,
    height: 6.2,
    floors: 1,
    facadeColor: '#e0f2fe',
    accentColor: '#0284c7',
    roofColor: '#0f172a',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Arrivals greeting hall and skybridge connector.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_taxi_dispatch_kiosk',
    name: 'Airport Taxi & Rideshare Dispatch Canopy',
    districtId: 'ap_dist_departures_plaza',
    category: 'accent',
    x: -17574,
    z: -2276,
    width: 24,
    depth: 16,
    height: 5.8,
    floors: 1,
    facadeColor: '#fef9c3',
    accentColor: '#eab308',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: '24/7 taxi queue shelter serving Vice Bay, Metrovale, and Riverview.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_bus_coach_bay',
    name: 'Regional Express Coach Terminal Canopy',
    districtId: 'ap_dist_departures_plaza',
    category: 'accent',
    x: -17446,
    z: -2276,
    width: 24,
    depth: 16,
    height: 5.8,
    floors: 1,
    facadeColor: '#d1fae5',
    accentColor: '#10b981',
    roofColor: '#064e3b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Covered boarding bays for island-wide express coaches.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_rental_car_booth',
    name: 'Express Car Rental Return Kiosk',
    districtId: 'ap_dist_west_parking',
    category: 'accent',
    x: -17658,
    z: -2276,
    width: 18,
    depth: 16,
    height: 6.0,
    floors: 1,
    facadeColor: '#e0e7ff',
    accentColor: '#4f46e5',
    roofColor: '#1e1b4b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Automated vehicle return and rental key booth.',
  }),
  makeAirportBuilding({
    id: 'bldg_ap_security_gatehouse',
    name: 'Airside Perimeter Security Checkpoint',
    districtId: 'ap_dist_atc_emergency',
    category: 'accent',
    x: -17660,
    z: -2364,
    width: 18,
    depth: 14,
    height: 5.6,
    floors: 1,
    facadeColor: '#cbd5e1',
    accentColor: '#ef4444',
    roofColor: '#1e293b',
    roofStyle: 'flat_modern',
    enterable: false,
    description: 'Authorized airside crew & ground-service security gatehouse.',
  }),
];

export const ALL_AIRPORT_BUILDINGS: AirportBuildingSpec[] = [
  ...AIRPORT_LANDMARK_BUILDINGS,
  ...AIRPORT_ACCENT_STRUCTURES,
];

/**
 * 4 Route 1001 UrbanVerse Airport Express Shuttle Stops.
 */
export const AIRPORT_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_ap_intl_curb',
    name: 'International Terminal Departures Curb',
    district: 'International Passenger Terminal (Gates A1–A4)',
    pos: { x: -17510, y: 12.0, z: -2344 },
    nextStopId: 'bus_stop_ap_domestic_curb',
    nextStopLabel: 'Domestic Terminal & FBO Curb',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_ap_domestic_curb',
    name: 'Domestic Terminal & Horizon FBO Curb',
    district: 'Domestic Passenger Terminal (Gates B1–B4)',
    pos: { x: -17290, y: 12.0, z: -2344 },
    nextStopId: 'bus_stop_ap_transit_plaza',
    nextStopLabel: 'Express Rail & Hotel Plaza',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_ap_transit_plaza',
    name: 'Airport Express Rail & Skyway Hotel Plaza',
    district: 'Departures Drop-Off, Taxi & Transit Plaza',
    pos: { x: -17440, y: 12.0, z: -2320 },
    nextStopId: 'bus_stop_ap_parking_west',
    nextStopLabel: 'Multi-Level Parking & Rental Plaza',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_ap_parking_west',
    name: 'Multi-Level Parking & Car Rental Plaza',
    district: 'Multi-Level Parking & Car Rental Plaza',
    pos: { x: -17716, y: 12.0, z: -2320 },
    nextStopId: 'bus_stop_ap_intl_curb',
    nextStopLabel: 'International Terminal Curb',
    fareCredits: 5,
  },
];

export interface AirportOperationsState {
  flightsCheckedIn: number;
  securityClearances: number;
  gateTurnaroundsCompleted: number;
  atcDispatchesLogged: number;
  cargoManifestsCleared: number;
  maintenanceChecksPassed: number;
  arffDrillsCompleted: number;
  baggageBatchesRouted: number;
  hotelStaysBooked: number;
  totalAirportEarnings: number;
  lastEventSummary: string;
}

export interface AirportInteractionResult {
  message: string;
  creditDelta?: number;
  healthRestore?: number;
  teleportTarget?: { x: number; y: number; z: number };
}

export class AirportOperationsEngine {
  private state: AirportOperationsState = {
    flightsCheckedIn: 0,
    securityClearances: 0,
    gateTurnaroundsCompleted: 0,
    atcDispatchesLogged: 0,
    cargoManifestsCleared: 0,
    maintenanceChecksPassed: 0,
    arffDrillsCompleted: 0,
    baggageBatchesRouted: 0,
    hotelStaysBooked: 0,
    totalAirportEarnings: 0,
    lastEventSummary: 'Runways 09L/27R & 09R/27L active; Gates A1–A4 and B1–B4 boarding on schedule.',
  };

  public getState(): AirportOperationsState {
    return { ...this.state };
  }

  public executeInteraction(interactableId: string): AirportInteractionResult | null {
    switch (interactableId) {
      case 'int_ap_intl_checkin': {
        this.state.flightsCheckedIn += 1;
        this.state.totalAirportEarnings += 120;
        this.state.lastEventSummary = `Processed International Departure Check-In & Boarding Pass #${this.state.flightsCheckedIn}.`;
        return {
          message: `International Check-In: Issued boarding passes for Flight UV-402 at Gate A2 (+$120).`,
          creditDelta: 120,
        };
      }
      case 'int_ap_security_customs': {
        this.state.securityClearances += 1;
        this.state.totalAirportEarnings += 135;
        this.state.lastEventSummary = `Cleared International Immigration & Security Screening Lane #${this.state.securityClearances}.`;
        return {
          message: `Immigration & Customs: Passport screening & biometric gates verified cleanly (+$135).`,
          creditDelta: 135,
        };
      }
      case 'int_ap_gate_turnaround': {
        this.state.gateTurnaroundsCompleted += 1;
        this.state.totalAirportEarnings += 165;
        this.state.lastEventSummary = `Completed Wide-Body Gate A2 boarding, jetway retraction & pushback turnaround #${this.state.gateTurnaroundsCompleted}.`;
        return {
          message: `Gate A2 Operations (2F): Completed boarding turnaround & cleared pushback to Taxiway Alpha (+$165).`,
          creditDelta: 165,
        };
      }
      case 'int_ap_domestic_boarding': {
        this.state.gateTurnaroundsCompleted += 1;
        this.state.totalAirportEarnings += 140;
        this.state.lastEventSummary = `Dispatched Domestic Island-Hopper Flight UV-108 from Gate B1.`;
        return {
          message: `Domestic Terminal Gate B1: Passenger boarding & baggage loading complete (+$140).`,
          creditDelta: 140,
        };
      }
      case 'int_ap_atc_runway_dispatch': {
        this.state.atcDispatchesLogged += 1;
        this.state.totalAirportEarnings += 180;
        this.state.lastEventSummary = `ATC Tower cleared Runway 09L/27R takeoff & approach sequence #${this.state.atcDispatchesLogged}.`;
        return {
          message: `ATC Control Tower: Coordinated dual-runway approach spacing & wind shear telemetry (+$180).`,
          creditDelta: 180,
        };
      }
      case 'int_ap_arff_fire_drill': {
        this.state.arffDrillsCompleted += 1;
        this.state.totalAirportEarnings += 160;
        this.state.lastEventSummary = `ARFF Crash Fire Station passed 90-second Runway 09L readiness drill #${this.state.arffDrillsCompleted}.`;
        return {
          message: `Airport Fire & Rescue (ARFF): Foam tender pressure & runway response drill certified (+$160).`,
          creditDelta: 160,
        };
      }
      case 'int_ap_cargo_manifest': {
        this.state.cargoManifestsCleared += 1;
        this.state.totalAirportEarnings += 170;
        this.state.lastEventSummary = `Cleared Heavy Freighter ULD Cargo Manifest #${this.state.cargoManifestsCleared}.`;
        return {
          message: `Air Cargo Terminal: Inspected & loaded wide-body freighter containers (+$170).`,
          creditDelta: 170,
        };
      }
      case 'int_ap_hangar_inspection': {
        this.state.maintenanceChecksPassed += 1;
        this.state.totalAirportEarnings += 175;
        this.state.lastEventSummary = `Completed turbofan & landing gear airworthiness check #${this.state.maintenanceChecksPassed} in Hangar 1.`;
        return {
          message: `Maintenance Hangar 1: Signed off turbofan borescope & landing gear hydraulics inspection (+$175).`,
          creditDelta: 175,
        };
      }
      case 'int_ap_fuel_gse_dispatch': {
        this.state.totalAirportEarnings += 145;
        this.state.lastEventSummary = 'Dispatched Jet-A fuel bowser and baggage tugs to International Gates A1–A4.';
        return {
          message: `Fuel & GSE Operations: Dispatched Jet-A refuelers and catering lifts to Gates A1–A4 (+$145).`,
          creditDelta: 145,
        };
      }
      case 'int_ap_baggage_sorting': {
        this.state.baggageBatchesRouted += 1;
        this.state.totalAirportEarnings += 130;
        this.state.lastEventSummary = `Routed automated RFID baggage batch #${this.state.baggageBatchesRouted} to Carousel 2.`;
        return {
          message: `Automated Baggage Center: Routed 140 transfer suitcases seamlessly to Arrivals Carousels (+$130).`,
          creditDelta: 130,
        };
      }
      case 'int_ap_duty_free_bistro': {
        this.state.lastEventSummary = 'Enjoyed pre-flight espresso & gourmet sandwich at International Concourse Bistro.';
        return {
          message: `Concourse Bistro & Duty-Free: Enjoyed artisan espresso & traveler panini ($22, +40 Health).`,
          creditDelta: -22,
          healthRestore: 40,
        };
      }
      case 'int_ap_vip_lounge_access': {
        this.state.lastEventSummary = 'Relaxed in Horizon Executive Aviation Lounge overlooking Gates B1–B4.';
        return {
          message: `Horizon Executive Lounge: Refreshed with runway panorama & complimentary refreshments ($40, +60 Health).`,
          creditDelta: -40,
          healthRestore: 60,
        };
      }
      case 'int_ap_crew_hotel_checkin': {
        this.state.hotelStaysBooked += 1;
        this.state.lastEventSummary = `Checked into Skyway Airport Executive Hotel suite (#${this.state.hotelStaysBooked}).`;
        return {
          message: `Skyway Airport Hotel: Checked into soundproofed Runway-View Suite ($70, +65 Health).`,
          creditDelta: -70,
          healthRestore: 65,
        };
      }
      case 'int_ap_crew_hotel_bed': {
        this.state.lastEventSummary = 'Rested in Skyway Airport Hotel 2F Crew Suite.';
        return {
          message: `Skyway Airport Hotel Suite: Full rest complete before next departure (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_ap_medical_clinic': {
        this.state.lastEventSummary = 'Completed traveler health check at Airport Medical Clinic.';
        return {
          message: `Airport Medical & Quarantine Center: Full aviation wellness check completed (100% Health).`,
          healthRestore: 100,
        };
      }
      case 'int_ap_transit_rail_kiosk': {
        this.state.lastEventSummary = 'Checked Express Rail, Taxi & Route 1001 Shuttle departures at Transit Hall.';
        return {
          message: `Airport Transit Hall: Express Rail to Zenith Lake & Metrovale departs every 10 minutes; taxis ready outside.`,
        };
      }
      case 'int_ap_parking_rental_desk': {
        this.state.lastEventSummary = 'Verified Multi-Level Parking & Car Rental availability.';
        return {
          message: `Multi-Level Parking & Rental Plaza: 1,240 parking spaces open with EV fast-chargers on Levels 1–3.`,
        };
      }
      case 'int_ap_admin_operations': {
        this.state.totalAirportEarnings += 150;
        this.state.lastEventSummary = 'Reviewed UrbanVerse Aviation Authority daily on-time performance (97.8%).';
        return {
          message: `Aviation Authority HQ: Verified airport-wide 97.8% on-time turnaround performance (+$150).`,
          creditDelta: 150,
        };
      }
      case 'int_ap_flight_board_intl': {
        this.state.lastEventSummary = 'Inspected live International Departures & Arrivals Flight Information Board.';
        return {
          message: `Flight Information Display: UV-402 (Gate A2 · Boarding), UV-815 (Gate A4 · On Time), UV-108 (Gate B1 · Final Call).`,
        };
      }
      case 'int_ap_atc_upper_cab': {
        this.state.lastEventSummary = 'Surveyed dual parallel runways from ATC Operations Deck (2F).';
        return {
          message: `ATC Operations Gallery (2F): Clear 360° visual across Runway 09L/27R, Runway 09R/27L & all 10 aircraft stands.`,
        };
      }
      case 'int_ap_intl_lounge_seat':
      case 'int_ap_domestic_lounge_seat':
      case 'int_ap_transit_bench':
      case 'int_ap_hotel_lobby_seat': {
        this.state.lastEventSummary = 'Rested in the sunlit airport passenger waiting lounge.';
        return {
          message: `Relaxed in the panoramic airport passenger lounge watching aircraft taxi (+15 Health).`,
          healthRestore: 15,
        };
      }
      case 'int_ap_terminal_atm': {
        this.state.lastEventSummary = 'Accessed International Terminal currency exchange & ATM.';
        return {
          message: `Airport International ATM & Currency Desk: Instant credit & currency services active.`,
        };
      }
      default:
        return null;
    }
  }
}

export const airportOperations = new AirportOperationsEngine();

/**
 * 52 Functional UrbanVerse International Airport Interactables:
 * - 15 walk-in facility doors
 * - 8 two-floor lifts (12.0 m <-> 16.2 m)
 * - 25 stateful aviation, terminal, ATC, cargo, hangar, hotel & transit interactables
 * - 4 Route 1001 Airport Express Shuttle stops
 */
export const AIRPORT_INTERACTABLES: ViceBayInteractable[] = [
  // 15 Walk-In Facility Doors
  ...AIRPORT_LANDMARK_BUILDINGS.map((b) => ({
    id: `door_${b.id}`,
    buildingId: b.id,
    buildingName: b.name,
    type: 'door' as const,
    label: `Enter ${b.name}`,
    promptAction: `Open ${b.name} Door`,
    x: b.walkInDoor!.x,
    y: 12.0,
    z: b.walkInDoor!.z,
    radius: 3.4,
  })),

  // 8 Two-Floor Lifts (12.0 m <-> 16.2 m)
  {
    id: 'int_ap_intl_elev_g',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'elevator',
    label: 'International Terminal Departures Concourse Lift',
    promptAction: 'Ride Escalator/Lift to Departures & Gates A1–A4 (2F)',
    x: -17492,
    y: 12.0,
    z: -2414,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -17492, y: 16.2, z: -2414 },
  },
  {
    id: 'int_ap_intl_elev_f2',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'elevator',
    label: 'International Terminal Arrivals & Baggage Lift',
    promptAction: 'Ride Lift to Arrivals & Baggage Claim (1F)',
    x: -17492,
    y: 16.2,
    z: -2414,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -17492, y: 12.0, z: -2414 },
  },
  {
    id: 'int_ap_dom_elev_g',
    buildingId: 'bldg_ap_domestic_terminal',
    buildingName: 'UrbanVerse Domestic Passenger Terminal',
    type: 'elevator',
    label: 'Domestic Terminal Boarding Gates Lift',
    promptAction: 'Ride Lift to Gates B1–B4 & Lounge (2F)',
    x: -17274,
    y: 12.0,
    z: -2414,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -17274, y: 16.2, z: -2414 },
  },
  {
    id: 'int_ap_dom_elev_f2',
    buildingId: 'bldg_ap_domestic_terminal',
    buildingName: 'UrbanVerse Domestic Passenger Terminal',
    type: 'elevator',
    label: 'Domestic Terminal Arrivals Lift',
    promptAction: 'Ride Lift to Baggage & Check-In (1F)',
    x: -17274,
    y: 16.2,
    z: -2414,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -17274, y: 12.0, z: -2414 },
  },
  {
    id: 'int_ap_atc_elev_g',
    buildingId: 'bldg_ap_atc_tower',
    buildingName: 'Air Traffic Control (ATC) Tower & Operations Hub',
    type: 'elevator',
    label: 'ATC Tower Control Deck Lift',
    promptAction: 'Ride Lift to ATC Operations Deck (2F)',
    x: -17692,
    y: 12.0,
    z: -2434,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -17692, y: 16.2, z: -2434 },
  },
  {
    id: 'int_ap_atc_elev_f2',
    buildingId: 'bldg_ap_atc_tower',
    buildingName: 'Air Traffic Control (ATC) Tower & Operations Hub',
    type: 'elevator',
    label: 'ATC Ground Dispatch Lift',
    promptAction: 'Ride Lift to Ground Operations (1F)',
    x: -17692,
    y: 16.2,
    z: -2434,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -17692, y: 12.0, z: -2434 },
  },
  {
    id: 'int_ap_hotel_elev_g',
    buildingId: 'bldg_ap_crew_hotel',
    buildingName: 'Skyway Airport Executive Hotel & Crew Lounge',
    type: 'elevator',
    label: 'Skyway Hotel Runway Suites Lift',
    promptAction: 'Ride Lift to Runway-View Suites (2F)',
    x: -17312,
    y: 12.0,
    z: -2276,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -17312, y: 16.2, z: -2276 },
  },
  {
    id: 'int_ap_hotel_elev_f2',
    buildingId: 'bldg_ap_crew_hotel',
    buildingName: 'Skyway Airport Executive Hotel & Crew Lounge',
    type: 'elevator',
    label: 'Skyway Hotel Main Lobby Lift',
    promptAction: 'Ride Lift to Hotel Lobby (1F)',
    x: -17312,
    y: 16.2,
    z: -2276,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -17312, y: 12.0, z: -2276 },
  },

  // 25 Stateful Aviation, Terminal, Security, ATC, Cargo & Passenger Interactables
  {
    id: 'int_ap_intl_checkin',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'service_desk',
    label: 'International Airline Check-In Counters',
    promptAction: 'Process Flight Check-In & Boarding Pass (+$120)',
    x: -17526,
    y: 12.0,
    z: -2414,
    radius: 3.8,
  },
  {
    id: 'int_ap_security_customs',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'computer',
    label: 'Immigration, Customs & Security Screening Desk',
    promptAction: 'Clear Security & Customs Inspection (+$135)',
    x: -17510,
    y: 12.0,
    z: -2422,
    radius: 3.6,
  },
  {
    id: 'int_ap_gate_turnaround',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'computer',
    label: 'Gate A2 Wide-Body Boarding & Pushback Console (2F)',
    promptAction: 'Complete Gate A2 Boarding Turnaround (+$165)',
    x: -17514,
    y: 16.2,
    z: -2422,
    radius: 3.6,
  },
  {
    id: 'int_ap_domestic_boarding',
    buildingId: 'bldg_ap_domestic_terminal',
    buildingName: 'UrbanVerse Domestic Passenger Terminal',
    type: 'service_desk',
    label: 'Domestic Terminal Check-In & Gate B1 Desk',
    promptAction: 'Dispatch Domestic Flight UV-108 (+$140)',
    x: -17296,
    y: 12.0,
    z: -2414,
    radius: 3.6,
  },
  {
    id: 'int_ap_atc_runway_dispatch',
    buildingId: 'bldg_ap_atc_tower',
    buildingName: 'Air Traffic Control (ATC) Tower & Operations Hub',
    type: 'computer',
    label: 'Dual-Runway Air Traffic Control Radar Console',
    promptAction: 'Coordinate Runway 09L/27R Approach (+$180)',
    x: -17704,
    y: 12.0,
    z: -2434,
    radius: 3.5,
  },
  {
    id: 'int_ap_arff_fire_drill',
    buildingId: 'bldg_ap_arff_fire',
    buildingName: 'Airport Fire & Emergency Rescue Station (ARFF)',
    type: 'computer',
    label: 'ARFF Crash Tender Readiness Console',
    promptAction: 'Run Runway Emergency Response Drill (+$160)',
    x: -17766,
    y: 12.0,
    z: -2434,
    radius: 3.5,
  },
  {
    id: 'int_ap_cargo_manifest',
    buildingId: 'bldg_ap_cargo_terminal',
    buildingName: 'UrbanVerse Air Cargo & Freight Logistics Terminal',
    type: 'computer',
    label: 'Air Cargo Freighter ULD Manifest Terminal',
    promptAction: 'Clear International Air Cargo Manifest (+$170)',
    x: -17096,
    y: 12.0,
    z: -2476,
    radius: 3.6,
  },
  {
    id: 'int_ap_hangar_inspection',
    buildingId: 'bldg_ap_hangar_maint',
    buildingName: 'Wide-Body Aircraft Maintenance Hangar 1',
    type: 'garage_service',
    label: 'Turbofan & Landing Gear Inspection Bay',
    promptAction: 'Complete Wide-Body Airworthiness Check (+$175)',
    x: -17014,
    y: 12.0,
    z: -2476,
    radius: 3.8,
  },
  {
    id: 'int_ap_fuel_gse_dispatch',
    buildingId: 'bldg_ap_fuel_gse_depot',
    buildingName: 'Aviation Fuel & Ground Support Operations Depot',
    type: 'computer',
    label: 'Jet-A Fuel & Ground Support Dispatch Desk',
    promptAction: 'Dispatch Refuelers & Ground Tugs (+$145)',
    x: -17094,
    y: 12.0,
    z: -2396,
    radius: 3.5,
  },
  {
    id: 'int_ap_baggage_sorting',
    buildingId: 'bldg_ap_baggage_center',
    buildingName: 'Automated Baggage Sorting & Lost-Luggage Center',
    type: 'computer',
    label: 'RFID Automated Baggage Carousel Router',
    promptAction: 'Route Transfer Luggage to Carousels (+$130)',
    x: -17014,
    y: 12.0,
    z: -2396,
    radius: 3.5,
  },
  {
    id: 'int_ap_duty_free_bistro',
    buildingId: 'bldg_ap_duty_free_pavilion',
    buildingName: 'International Concourse Duty-Free & Bistro Gallery',
    type: 'restaurant',
    label: 'International Concourse Café & Duty-Free Counter',
    promptAction: 'Order Pre-Flight Espresso & Panini ($22)',
    x: -17512,
    y: 12.0,
    z: -2364,
    radius: 3.5,
  },
  {
    id: 'int_ap_vip_lounge_access',
    buildingId: 'bldg_ap_vip_lounge',
    buildingName: 'Horizon Executive Aviation & Private Jet FBO',
    type: 'service_desk',
    label: 'Horizon Executive Aviation Lounge Desk',
    promptAction: 'Enter Executive Runway Lounge ($40)',
    x: -17292,
    y: 12.0,
    z: -2364,
    radius: 3.5,
  },
  {
    id: 'int_ap_crew_hotel_checkin',
    buildingId: 'bldg_ap_crew_hotel',
    buildingName: 'Skyway Airport Executive Hotel & Crew Lounge',
    type: 'service_desk',
    label: 'Skyway Airport Hotel Reception',
    promptAction: 'Book Runway-View Crew Suite ($70)',
    x: -17328,
    y: 12.0,
    z: -2276,
    radius: 3.5,
  },
  {
    id: 'int_ap_crew_hotel_bed',
    buildingId: 'bldg_ap_crew_hotel',
    buildingName: 'Skyway Airport Executive Hotel & Crew Lounge',
    type: 'residence_bed',
    label: 'Skyway Hotel Runway-View Suite Bed (2F)',
    promptAction: 'Rest in Soundproofed Suite (100% Health)',
    x: -17332,
    y: 16.2,
    z: -2278,
    radius: 3.0,
  },
  {
    id: 'int_ap_medical_clinic',
    buildingId: 'bldg_ap_medical_customs',
    buildingName: 'Airport Medical Clinic & Quarantine Center',
    type: 'hospital_care',
    label: 'Airport Medical & Traveler Wellness Station',
    promptAction: 'Receive Free Aviation Medical Care (100% Health)',
    x: -17786,
    y: 12.0,
    z: -2276,
    radius: 3.5,
  },
  {
    id: 'int_ap_transit_rail_kiosk',
    buildingId: 'bldg_ap_transit_center',
    buildingName: 'Airport Express Rail, Bus & Taxi Transit Hall',
    type: 'computer',
    label: 'Airport Express Rail & Taxi Information Kiosk',
    promptAction: 'Check Express Rail & Bus Timetables',
    x: -17512,
    y: 12.0,
    z: -2276,
    radius: 3.6,
  },
  {
    id: 'int_ap_parking_rental_desk',
    buildingId: 'bldg_ap_parking_garage',
    buildingName: 'Multi-Level Airport Parking & Car Rental Plaza',
    type: 'service_desk',
    label: 'Multi-Level Parking & Car Rental Desk',
    promptAction: 'Check Parking Bays & Rental Fleet',
    x: -17716,
    y: 12.0,
    z: -2276,
    radius: 3.5,
  },
  {
    id: 'int_ap_admin_operations',
    buildingId: 'bldg_ap_admin_hq',
    buildingName: 'UrbanVerse Aviation Authority Administration HQ',
    type: 'computer',
    label: 'Aviation Authority On-Time Operations Console',
    promptAction: 'Audit Airport Turnaround Metrics (+$150)',
    x: -17242,
    y: 12.0,
    z: -2276,
    radius: 3.5,
  },
  {
    id: 'int_ap_flight_board_intl',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'service_desk',
    label: 'International Departures & Arrivals Flight Board',
    promptAction: 'Inspect Live Flight Information Board',
    x: -17510,
    y: 12.0,
    z: -2404,
    radius: 3.5,
  },
  {
    id: 'int_ap_atc_upper_cab',
    buildingId: 'bldg_ap_atc_tower',
    buildingName: 'Air Traffic Control (ATC) Tower & Operations Hub',
    type: 'computer',
    label: 'ATC Operations Gallery 360° Console (2F)',
    promptAction: 'Inspect Dual-Runway Tower View (2F)',
    x: -17704,
    y: 16.2,
    z: -2434,
    radius: 3.0,
  },
  {
    id: 'int_ap_intl_lounge_seat',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'seat',
    label: 'International Concourse Window Lounge Seat (2F)',
    promptAction: 'Sit Watching Wide-Body Aircraft',
    x: -17534,
    y: 16.2,
    z: -2418,
    radius: 3.2,
  },
  {
    id: 'int_ap_domestic_lounge_seat',
    buildingId: 'bldg_ap_domestic_terminal',
    buildingName: 'UrbanVerse Domestic Passenger Terminal',
    type: 'seat',
    label: 'Domestic Terminal Waiting Lounge Seat (2F)',
    promptAction: 'Rest in Domestic Boarding Lounge',
    x: -17306,
    y: 16.2,
    z: -2418,
    radius: 3.2,
  },
  {
    id: 'int_ap_transit_bench',
    buildingId: 'bldg_ap_transit_center',
    buildingName: 'Airport Express Rail, Bus & Taxi Transit Hall',
    type: 'seat',
    label: 'Transit Hall Departures Bench',
    promptAction: 'Sit in Airport Transit Hall',
    x: -17492,
    y: 12.0,
    z: -2276,
    radius: 3.0,
  },
  {
    id: 'int_ap_hotel_lobby_seat',
    buildingId: 'bldg_ap_crew_hotel',
    buildingName: 'Skyway Airport Executive Hotel & Crew Lounge',
    type: 'seat',
    label: 'Skyway Hotel Atrium Lounge Sofa',
    promptAction: 'Relax in Skyway Hotel Lobby',
    x: -17340,
    y: 12.0,
    z: -2276,
    radius: 3.0,
  },
  {
    id: 'int_ap_terminal_atm',
    buildingId: 'bldg_ap_intl_terminal',
    buildingName: 'UrbanVerse International Passenger Terminal',
    type: 'bank_atm',
    label: 'International Terminal Currency Exchange & ATM',
    promptAction: 'Use Airport Currency ATM',
    x: -17474,
    y: 12.0,
    z: -2404,
    radius: 3.0,
  },

  // 4 Route 1001 UrbanVerse Airport Express Shuttle Stops
  ...AIRPORT_BUS_STOPS.map((stop) => ({
    id: stop.id,
    buildingId: stop.id,
    buildingName: stop.name,
    type: 'bus_stop' as const,
    label: `Route 1001 Airport Express — ${stop.name}`,
    promptAction: `Board Route 1001 Shuttle to ${stop.nextStopLabel} ($${stop.fareCredits})`,
    x: stop.pos.x,
    y: 12.0,
    z: stop.pos.z,
    radius: 4.0,
  })),
];
