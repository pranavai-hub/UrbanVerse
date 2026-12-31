/**
 * PROJECT URBANVERSE — PHASE 31: COMPLETE RAILWAY AND METRO TRANSPORTATION NETWORK
 *
 * Pure deterministic TypeScript (zero DOM/WebGL dependencies) powering:
 * - Island-wide intercity, regional, commuter, alpine, and freight railway corridors
 *   (preserving & extending the 3 baseline ISLAND_RAILWAY_LINES).
 * - Urban rapid-transit Metro lines in Vice Bay City (Line M1) and Metrovale City (Line M2)
 *   supporting underground, elevated viaduct, and surface track profiles.
 * - All 8 station categories (central, regional, suburban, metro, airport_rail,
 *   port_freight, industrial_freight, rural_stop) with architectural & amenity metadata.
 * - All 6 train categories (intercity, regional, metro, commuter, freight, maintenance).
 * - Track-following kinematics: arc-length LUT, acceleration/braking, curve speed limits,
 *   station dwell + door cycles, passenger/freight exchange, block-signal separation,
 *   dynamic level-crossing gate control, and Dijkstra station-to-station journey planner.
 */

import {
  ISLAND_RAILWAY_LINES,
  sampleBiomeAndHeight,
} from '../world/islandGeography';
import type { ViceBayInteractable } from '../world/viceBayInteractions';

export type RailTrackProfile =
  | 'surface'
  | 'elevated'
  | 'underground'
  | 'bridge'
  | 'tunnel'
  | 'siding';

export type RailElectrification = 'catenary' | 'third_rail' | 'diesel';

export type RailCorridorKind =
  | 'mainline'
  | 'express'
  | 'regional'
  | 'metro'
  | 'freight'
  | 'alpine';

export interface RailWaypoint {
  x: number;
  z: number;
  profile?: RailTrackProfile;
  /** Optional vertical offset relative to terrain (e.g. +8.5m elevated viaduct, -9m underground metro) */
  verticalOffsetM?: number;
}

export interface RailCorridorDefinition {
  id: string;
  code: string;
  name: string;
  kind: RailCorridorKind;
  colorHex: string;
  trackGaugeM: number;
  trackCount: 1 | 2;
  electrification: RailElectrification;
  maxSpeedKmh: number;
  isLoop: boolean;
  /** True for urban metro lines rendered distinctly on city & island overlays */
  isMetro: boolean;
  points: RailWaypoint[];
}

export type RailStationCategory =
  | 'central'
  | 'regional'
  | 'suburban'
  | 'metro'
  | 'airport_rail'
  | 'port_freight'
  | 'industrial_freight'
  | 'rural_stop';

export interface RailStationDefinition {
  id: string;
  code: string;
  name: string;
  regionName: string;
  category: RailStationCategory;
  corridorIds: string[];
  x: number;
  y: number;
  z: number;
  platformLengthM: number;
  platformCount: number;
  trackProfile: RailTrackProfile;
  architecturalStyle:
    | 'grand_canopy'
    | 'modern_glass'
    | 'metro_portal'
    | 'coastal_pavilion'
    | 'alpine_chalet'
    | 'freight_gantry'
    | 'rural_shelter';
  hasTicketOffice: boolean;
  hasWaitingHall: boolean;
  hasDigitalInfoBoard: boolean;
  hasSafetyTactileLine: boolean;
  connectedRoadHub: string;
  baseFareCredits: number;
}

export interface RailDepotOrYard {
  id: string;
  name: string;
  kind: 'passenger_depot' | 'metro_depot' | 'freight_yard' | 'intermodal_terminal' | 'maintenance_siding';
  corridorId: string;
  x: number;
  z: number;
  trackBays: number;
  description: string;
}

export interface RailLevelCrossing {
  id: string;
  name: string;
  corridorId: string;
  roadName: string;
  x: number;
  z: number;
  yawRad: number;
  warningRadiusM: number;
}

export type TrainCategory =
  | 'intercity'
  | 'regional'
  | 'metro'
  | 'commuter'
  | 'freight'
  | 'maintenance';

export interface TrainCategorySpec {
  category: TrainCategory;
  displayName: string;
  defaultCarCount: number;
  carLengthM: number;
  carWidthM: number;
  carHeightM: number;
  maxSpeedKmh: number;
  accelMs2: number;
  brakeMs2: number;
  passengerCapacity: number;
  cargoCapacityTons: number;
  primaryColorHex: string;
  accentColorHex: string;
  electrification: RailElectrification;
}

export const TRAIN_CATEGORIES: Record<TrainCategory, TrainCategorySpec> = {
  intercity: {
    category: 'intercity',
    displayName: 'UrbanVerse Intercity Express',
    defaultCarCount: 6,
    carLengthM: 22,
    carWidthM: 3.1,
    carHeightM: 4.0,
    maxSpeedKmh: 180,
    accelMs2: 0.95,
    brakeMs2: 1.25,
    passengerCapacity: 420,
    cargoCapacityTons: 0,
    primaryColorHex: '#e2e8f0',
    accentColorHex: '#0284c7',
    electrification: 'catenary',
  },
  regional: {
    category: 'regional',
    displayName: 'Island Regional Rail',
    defaultCarCount: 4,
    carLengthM: 20,
    carWidthM: 3.0,
    carHeightM: 3.9,
    maxSpeedKmh: 130,
    accelMs2: 0.85,
    brakeMs2: 1.15,
    passengerCapacity: 260,
    cargoCapacityTons: 0,
    primaryColorHex: '#f1f5f9',
    accentColorHex: '#10b981',
    electrification: 'catenary',
  },
  metro: {
    category: 'metro',
    displayName: 'Rapid Metro EMU',
    defaultCarCount: 4,
    carLengthM: 17.5,
    carWidthM: 2.9,
    carHeightM: 3.6,
    maxSpeedKmh: 85,
    accelMs2: 1.25,
    brakeMs2: 1.4,
    passengerCapacity: 380,
    cargoCapacityTons: 0,
    primaryColorHex: '#cbd5e1',
    accentColorHex: '#ec4899',
    electrification: 'third_rail',
  },
  commuter: {
    category: 'commuter',
    displayName: 'Suburban Commuter Rail',
    defaultCarCount: 3,
    carLengthM: 19,
    carWidthM: 3.0,
    carHeightM: 3.85,
    maxSpeedKmh: 110,
    accelMs2: 1.0,
    brakeMs2: 1.2,
    passengerCapacity: 240,
    cargoCapacityTons: 0,
    primaryColorHex: '#e2e8f0',
    accentColorHex: '#6366f1',
    electrification: 'catenary',
  },
  freight: {
    category: 'freight',
    displayName: 'Heavy Intermodal Freight',
    defaultCarCount: 7,
    carLengthM: 18.5,
    carWidthM: 3.15,
    carHeightM: 4.35,
    maxSpeedKmh: 80,
    accelMs2: 0.45,
    brakeMs2: 0.72,
    passengerCapacity: 0,
    cargoCapacityTons: 1200,
    primaryColorHex: '#334155',
    accentColorHex: '#f59e0b',
    electrification: 'diesel',
  },
  maintenance: {
    category: 'maintenance',
    displayName: 'Rail Maintenance & Track Inspection',
    defaultCarCount: 2,
    carLengthM: 15,
    carWidthM: 2.95,
    carHeightM: 3.7,
    maxSpeedKmh: 65,
    accelMs2: 0.7,
    brakeMs2: 1.0,
    passengerCapacity: 8,
    cargoCapacityTons: 45,
    primaryColorHex: '#eab308',
    accentColorHex: '#1e293b',
    electrification: 'diesel',
  },
};

export const TRAIN_CATEGORY_LIST: TrainCategorySpec[] = Object.values(TRAIN_CATEGORIES);

const BASE_NS_LINE = ISLAND_RAILWAY_LINES.find((l) => l.id === 'rail_north_south_mainline')!;
const BASE_AP_LINE = ISLAND_RAILWAY_LINES.find((l) => l.id === 'rail_trans_island_airport')!;
const BASE_WF_LINE = ISLAND_RAILWAY_LINES.find((l) => l.id === 'rail_western_frontier_express')!;

export const RAILWAY_CORRIDORS: RailCorridorDefinition[] = [
  {
    id: BASE_NS_LINE.id,
    code: 'R1',
    name: BASE_NS_LINE.name,
    kind: 'mainline',
    colorHex: '#0284c7',
    trackGaugeM: 1.435,
    trackCount: 2,
    electrification: 'catenary',
    maxSpeedKmh: 165,
    isLoop: false,
    isMetro: false,
    points: BASE_NS_LINE.points.map((p, idx) => ({
      x: p.x,
      z: p.z,
      profile: idx === 2 || idx === 3 ? 'elevated' : 'surface',
      verticalOffsetM: idx === 2 || idx === 3 ? 0.25 : 0.22,
    })),
  },
  {
    id: BASE_AP_LINE.id,
    code: 'AX',
    name: BASE_AP_LINE.name,
    kind: 'express',
    colorHex: '#38bdf8',
    trackGaugeM: 1.435,
    trackCount: 2,
    electrification: 'catenary',
    maxSpeedKmh: 180,
    isLoop: false,
    isMetro: false,
    points: BASE_AP_LINE.points.map((p) => ({ x: p.x, z: p.z, profile: 'surface', verticalOffsetM: 0.22 })),
  },
  {
    id: BASE_WF_LINE.id,
    code: 'W1',
    name: BASE_WF_LINE.name,
    kind: 'regional',
    colorHex: '#10b981',
    trackGaugeM: 1.435,
    trackCount: 1,
    electrification: 'diesel',
    maxSpeedKmh: 130,
    isLoop: false,
    isMetro: false,
    points: BASE_WF_LINE.points.map((p) => ({ x: p.x, z: p.z, profile: 'surface', verticalOffsetM: 0.22 })),
  },
  {
    id: 'rail_southern_coastal_express',
    code: 'S2',
    name: 'Southern Coastal & Resort Rail',
    kind: 'regional',
    colorHex: '#14b8a6',
    trackGaugeM: 1.435,
    trackCount: 2,
    electrification: 'catenary',
    maxSpeedKmh: 145,
    isLoop: false,
    isMetro: false,
    points: [
      { x: -100, z: 7400, profile: 'surface', verticalOffsetM: 0.22 }, // Port Royale Harbor
      { x: -3600, z: 6600, profile: 'surface', verticalOffsetM: 0.22 }, // Greenfield Farms
      { x: -6600, z: 4600, profile: 'surface', verticalOffsetM: 0.22 }, // Dreamland Entertainment
      { x: -10200, z: 9600, profile: 'surface', verticalOffsetM: 0.22 }, // Silver Sands Beach
      { x: -13600, z: 5400, profile: 'surface', verticalOffsetM: 0.22 }, // Sunridge Hills
      { x: -19200, z: 5200, profile: 'bridge', verticalOffsetM: 0.3 }, // Oceanview Bay
      { x: -21400, z: -800, profile: 'tunnel', verticalOffsetM: 0.22 }, // Westridge Cliffs
      { x: -17400, z: -2400, profile: 'surface', verticalOffsetM: 0.22 }, // UrbanVerse Airport
    ],
  },
  {
    id: 'rail_frostpeak_alpine_line',
    code: 'A3',
    name: 'Frostpeak Alpine & Riverview Line',
    kind: 'alpine',
    colorHex: '#8b5cf6',
    trackGaugeM: 1.435,
    trackCount: 1,
    electrification: 'catenary',
    maxSpeedKmh: 105,
    isLoop: false,
    isMetro: false,
    points: [
      { x: -2400, z: -5400, profile: 'surface', verticalOffsetM: 0.22 }, // Metrovale Grand
      { x: -1550, z: -7500, profile: 'surface', verticalOffsetM: 0.22 }, // Paradise Beach
      { x: -6400, z: -7200, profile: 'surface', verticalOffsetM: 0.22 }, // Evergreen Forest
      { x: -10400, z: -5350, profile: 'bridge', verticalOffsetM: 0.25 }, // Zenith Lake
      { x: -11400, z: -8900, profile: 'tunnel', verticalOffsetM: 0.22 }, // Frostpeak Mountains
      { x: -17200, z: -7050, profile: 'bridge', verticalOffsetM: 0.25 }, // Riverview Town
      { x: -17400, z: -2400, profile: 'surface', verticalOffsetM: 0.22 }, // UrbanVerse Airport
    ],
  },
  {
    id: 'rail_eastern_freight_spur',
    code: 'F4',
    name: 'Ironridge–Eastern Frontier–Port Freight Line',
    kind: 'freight',
    colorHex: '#f59e0b',
    trackGaugeM: 1.435,
    trackCount: 1,
    electrification: 'diesel',
    maxSpeedKmh: 85,
    isLoop: false,
    isMetro: false,
    points: [
      { x: -1100, z: -3300, profile: 'siding', verticalOffsetM: 0.22 }, // Ironridge Freight Yard
      { x: -320, z: -1450, profile: 'surface', verticalOffsetM: 0.22 },
      { x: 420, z: 3600, profile: 'surface', verticalOffsetM: 0.22 }, // Eastern Frontier Cape
      { x: -100, z: 7400, profile: 'siding', verticalOffsetM: 0.22 }, // Port Royale Intermodal
    ],
  },
  {
    id: 'metro_vice_bay_m1',
    code: 'M1',
    name: 'Vice Bay Metro Line M1 (Coastal-Downtown Loop)',
    kind: 'metro',
    colorHex: '#ec4899',
    trackGaugeM: 1.435,
    trackCount: 2,
    electrification: 'third_rail',
    maxSpeedKmh: 85,
    isLoop: true,
    isMetro: true,
    points: [
      { x: 20, z: -105, profile: 'surface', verticalOffsetM: 0.22 }, // Vice Bay Central Interchange
      { x: -26, z: -22, profile: 'underground', verticalOffsetM: -7.5 }, // Downtown Civic Underground
      { x: -24, z: 68, profile: 'underground', verticalOffsetM: -7.5 }, // Financial Plaza Underground
      { x: 34, z: 120, profile: 'elevated', verticalOffsetM: 6.5 }, // South Harbour Viaduct
      { x: 48, z: 18, profile: 'elevated', verticalOffsetM: 6.5 }, // Vice Bay Marina Elevated
      { x: 20, z: -105, profile: 'surface', verticalOffsetM: 0.22 }, // Return to Central
    ],
  },
  {
    id: 'metro_metrovale_m2',
    code: 'M2',
    name: 'Metrovale Metro Line M2 (Corporate-Ironridge Ring)',
    kind: 'metro',
    colorHex: '#f43f5e',
    trackGaugeM: 1.435,
    trackCount: 2,
    electrification: 'third_rail',
    maxSpeedKmh: 85,
    isLoop: true,
    isMetro: true,
    points: [
      { x: -2400, z: -5400, profile: 'surface', verticalOffsetM: 0.22 }, // Metrovale Grand
      { x: -2140, z: -5080, profile: 'underground', verticalOffsetM: -7.5 }, // Corporate Core
      { x: -1850, z: -4350, profile: 'elevated', verticalOffsetM: 6.5 }, // Tech Corridor Viaduct
      { x: -1280, z: -3420, profile: 'surface', verticalOffsetM: 0.22 }, // Ironridge Transit Gate
      { x: -2220, z: -4200, profile: 'elevated', verticalOffsetM: 6.5 }, // West Metrovale Viaduct
      { x: -2680, z: -5220, profile: 'underground', verticalOffsetM: -7.5 }, // Civic Mall Underground
      { x: -2400, z: -5400, profile: 'surface', verticalOffsetM: 0.22 }, // Loop Close
    ],
  },
];

function terrainY(x: number, z: number, offset = 0): number {
  return Math.max(1.2, sampleBiomeAndHeight(x, z).height) + offset;
}

export const RAILWAY_STATIONS: RailStationDefinition[] = [
  {
    id: 'st_vice_bay_central',
    code: 'VBC',
    name: 'Vice Bay Central Station',
    regionName: 'Vice Bay City',
    category: 'central',
    corridorIds: ['rail_north_south_mainline', 'metro_vice_bay_m1'],
    x: 20,
    y: terrainY(20, -105, 0),
    z: -105,
    platformLengthM: 140,
    platformCount: 4,
    trackProfile: 'surface',
    architecturalStyle: 'grand_canopy',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Ocean Drive & North Civic Avenue',
    baseFareCredits: 12,
  },
  {
    id: 'st_vb_metro_financial',
    code: 'VBM1',
    name: 'Vice Bay Financial Plaza Metro',
    regionName: 'Vice Bay City',
    category: 'metro',
    corridorIds: ['metro_vice_bay_m1'],
    x: -24,
    y: terrainY(-24, 68, 0),
    z: 68,
    platformLengthM: 92,
    platformCount: 2,
    trackProfile: 'underground',
    architecturalStyle: 'metro_portal',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Central Bank & Financial District',
    baseFareCredits: 6,
  },
  {
    id: 'st_vb_metro_marina',
    code: 'VBM2',
    name: 'Vice Bay Marina Viaduct Metro',
    regionName: 'Vice Bay City',
    category: 'metro',
    corridorIds: ['metro_vice_bay_m1'],
    x: 48,
    y: terrainY(48, 18, 0),
    z: 18,
    platformLengthM: 88,
    platformCount: 2,
    trackProfile: 'elevated',
    architecturalStyle: 'coastal_pavilion',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Bayview Park & Marina Promenade',
    baseFareCredits: 6,
  },
  {
    id: 'st_metrovale_grand',
    code: 'MVG',
    name: 'Metrovale Grand Central',
    regionName: 'Metrovale City',
    category: 'central',
    corridorIds: [
      'rail_north_south_mainline',
      'rail_trans_island_airport',
      'rail_frostpeak_alpine_line',
      'metro_metrovale_m2',
    ],
    x: -2400,
    y: terrainY(-2400, -5400, 0),
    z: -5400,
    platformLengthM: 165,
    platformCount: 6,
    trackProfile: 'surface',
    architecturalStyle: 'grand_canopy',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Metrovale Financial Concourse',
    baseFareCredits: 15,
  },
  {
    id: 'st_mv_metro_corporate',
    code: 'MVM1',
    name: 'Metrovale Corporate Core Metro',
    regionName: 'Metrovale City',
    category: 'metro',
    corridorIds: ['metro_metrovale_m2'],
    x: -2140,
    y: terrainY(-2140, -5080, 0),
    z: -5080,
    platformLengthM: 96,
    platformCount: 2,
    trackProfile: 'underground',
    architecturalStyle: 'metro_portal',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Metrovale Exchange Plaza',
    baseFareCredits: 6,
  },
  {
    id: 'st_ironridge_freight',
    code: 'IRF',
    name: 'Ironridge Industrial Freight Terminal',
    regionName: 'Ironridge Industrial Zone',
    category: 'industrial_freight',
    corridorIds: ['rail_north_south_mainline', 'rail_eastern_freight_spur', 'metro_metrovale_m2'],
    x: -1100,
    y: terrainY(-1100, -3300, 0),
    z: -3300,
    platformLengthM: 210,
    platformCount: 4,
    trackProfile: 'siding',
    architecturalStyle: 'freight_gantry',
    hasTicketOffice: true,
    hasWaitingHall: false,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Ironridge Heavy Logistics Parkway',
    baseFareCredits: 10,
  },
  {
    id: 'st_port_royale_intermodal',
    code: 'PRI',
    name: 'Port Royale Intermodal Freight & Ferry Rail',
    regionName: 'Port Royale Harbor',
    category: 'port_freight',
    corridorIds: ['rail_north_south_mainline', 'rail_southern_coastal_express', 'rail_eastern_freight_spur'],
    x: -162,
    y: terrainY(-162, 7260, 0),
    z: 7260,
    platformLengthM: 195,
    platformCount: 4,
    trackProfile: 'siding',
    architecturalStyle: 'freight_gantry',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Port Royale Logistics Gate & Ferry Plaza',
    baseFareCredits: 14,
  },
  {
    id: 'st_airport_express',
    code: 'UVX',
    name: 'UrbanVerse Airport Express Rail Terminal',
    regionName: 'Urbanverse International Airport',
    category: 'airport_rail',
    corridorIds: [
      'rail_trans_island_airport',
      'rail_western_frontier_express',
      'rail_southern_coastal_express',
      'rail_frostpeak_alpine_line',
    ],
    x: -17480,
    y: 12.0,
    z: -2215,
    platformLengthM: 150,
    platformCount: 4,
    trackProfile: 'surface',
    architecturalStyle: 'modern_glass',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Airport Departures Transit Plaza',
    baseFareCredits: 22,
  },
  {
    id: 'st_west_horizon_airfield',
    code: 'WHA',
    name: 'West Horizon Airfield Rail Depot',
    regionName: 'West Horizon Airfield',
    category: 'airport_rail',
    corridorIds: ['rail_western_frontier_express'],
    x: -44500,
    y: terrainY(-44500, -3800, 0),
    z: -3800,
    platformLengthM: 120,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'modern_glass',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'West Horizon Runway Access Road',
    baseFareCredits: 20,
  },
  {
    id: 'st_dreamland_regional',
    code: 'DLM',
    name: 'Dreamland Entertainment Rail Hub',
    regionName: 'Dreamland Entertainment',
    category: 'regional',
    corridorIds: ['rail_southern_coastal_express', 'rail_western_frontier_express'],
    x: -6600,
    y: terrainY(-6600, 4600, 0),
    z: 4600,
    platformLengthM: 135,
    platformCount: 3,
    trackProfile: 'surface',
    architecturalStyle: 'modern_glass',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Dreamland Main Entrance & Resort Plaza',
    baseFareCredits: 16,
  },
  {
    id: 'st_sunridge_suburban',
    code: 'SRH',
    name: 'Sunridge Hills Suburban Station',
    regionName: 'Sunridge Hills',
    category: 'suburban',
    corridorIds: ['rail_southern_coastal_express'],
    x: -13600,
    y: terrainY(-13600, 5400, 0),
    z: 5400,
    platformLengthM: 105,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'coastal_pavilion',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Sunridge Terrace Boulevard',
    baseFareCredits: 12,
  },
  {
    id: 'st_silver_sands_suburban',
    code: 'SSB',
    name: 'Silver Sands Beachfront Station',
    regionName: 'Silver Sands Beach',
    category: 'suburban',
    corridorIds: ['rail_southern_coastal_express'],
    x: -10200,
    y: terrainY(-10200, 9600, 0),
    z: 9600,
    platformLengthM: 100,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'coastal_pavilion',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Silver Sands Boardwalk & Ocean Pier',
    baseFareCredits: 14,
  },
  {
    id: 'st_oceanview_suburban',
    code: 'OVB',
    name: 'Oceanview Bayfront Station',
    regionName: 'Oceanview Bay',
    category: 'suburban',
    corridorIds: ['rail_southern_coastal_express'],
    x: -19200,
    y: terrainY(-19200, 5200, 0),
    z: 5200,
    platformLengthM: 105,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'coastal_pavilion',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Oceanview Bay Marina Drive',
    baseFareCredits: 14,
  },
  {
    id: 'st_eastern_frontier_suburban',
    code: 'EFR',
    name: 'Eastern Frontier Cape Station',
    regionName: 'Eastern Frontier',
    category: 'suburban',
    corridorIds: ['rail_eastern_freight_spur'],
    x: 420,
    y: terrainY(420, 3600, 0),
    z: 3600,
    platformLengthM: 95,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'rural_shelter',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Eastern Frontier Village Square',
    baseFareCredits: 10,
  },
  {
    id: 'st_paradise_beach_suburban',
    code: 'PBC',
    name: 'Paradise Beach Resort Station',
    regionName: 'Paradise Beach',
    category: 'suburban',
    corridorIds: ['rail_frostpeak_alpine_line'],
    x: -1550,
    y: terrainY(-1550, -7500, 0),
    z: -7500,
    platformLengthM: 105,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'coastal_pavilion',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Paradise Lagoon Promenade',
    baseFareCredits: 14,
  },
  {
    id: 'st_riverview_regional',
    code: 'RVT',
    name: 'Riverview Town Regional Station',
    regionName: 'Riverview Town',
    category: 'regional',
    corridorIds: ['rail_frostpeak_alpine_line'],
    x: -17200,
    y: terrainY(-17200, -7050, 0),
    z: -7050,
    platformLengthM: 120,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'modern_glass',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Riverview Bridge Square',
    baseFareCredits: 15,
  },
  {
    id: 'st_frostpeak_alpine',
    code: 'FPK',
    name: 'Frostpeak Alpine Rail Terminus',
    regionName: 'Frostpeak Mountains',
    category: 'rural_stop',
    corridorIds: ['rail_frostpeak_alpine_line'],
    x: -11400,
    y: terrainY(-11400, -8900, 0),
    z: -8900,
    platformLengthM: 90,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'alpine_chalet',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Frostpeak Village Cable Car Base',
    baseFareCredits: 18,
  },
  {
    id: 'st_zenith_lake_stop',
    code: 'ZNL',
    name: 'Zenith Lake Reservoir Stop',
    regionName: 'Zenith Lake',
    category: 'rural_stop',
    corridorIds: ['rail_frostpeak_alpine_line', 'rail_trans_island_airport'],
    x: -10400,
    y: terrainY(-10400, -5350, 0),
    z: -5350,
    platformLengthM: 88,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'alpine_chalet',
    hasTicketOffice: false,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Zenith Grand Marina & Dam Causeway',
    baseFareCredits: 14,
  },
  {
    id: 'st_greenfield_rural',
    code: 'GFF',
    name: 'Greenfield Farms Rural Halt',
    regionName: 'Greenfield Farms',
    category: 'rural_stop',
    corridorIds: ['rail_southern_coastal_express'],
    x: -3600,
    y: terrainY(-3600, 6600, 0),
    z: 6600,
    platformLengthM: 80,
    platformCount: 1,
    trackProfile: 'surface',
    architecturalStyle: 'rural_shelter',
    hasTicketOffice: false,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Greenfield Cooperative Market Lane',
    baseFareCredits: 9,
  },
  {
    id: 'st_clearwater_port_freight',
    code: 'CFP',
    name: 'Clearwater Fjord Port Freight Yard',
    regionName: 'Clearwater Fjord Port',
    category: 'port_freight',
    corridorIds: ['rail_western_frontier_express'],
    x: -36500,
    y: terrainY(-36500, -15500, 0),
    z: -15500,
    platformLengthM: 170,
    platformCount: 3,
    trackProfile: 'siding',
    architecturalStyle: 'freight_gantry',
    hasTicketOffice: true,
    hasWaitingHall: false,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Clearwater Timber Wharf Road',
    baseFareCredits: 18,
  },
  {
    id: 'st_canyon_ridge_regional',
    code: 'CNR',
    name: 'Canyon Ridge Regional Station',
    regionName: 'Canyon Ridge Town',
    category: 'regional',
    corridorIds: ['rail_western_frontier_express'],
    x: -39500,
    y: terrainY(-39500, 6500, 0),
    z: 6500,
    platformLengthM: 110,
    platformCount: 2,
    trackProfile: 'surface',
    architecturalStyle: 'rural_shelter',
    hasTicketOffice: true,
    hasWaitingHall: true,
    hasDigitalInfoBoard: true,
    hasSafetyTactileLine: true,
    connectedRoadHub: 'Canyon Mesa Overlook Highway',
    baseFareCredits: 16,
  },
];

export const RAIL_YARDS_AND_DEPOTS: RailDepotOrYard[] = [
  {
    id: 'depot_ironridge_freight',
    name: 'Ironridge Classification & Locomotive Yard',
    kind: 'freight_yard',
    corridorId: 'rail_north_south_mainline',
    x: -1180,
    z: -3380,
    trackBays: 8,
    description: 'Primary heavy freight marshalling yard, diesel refueling rack, and rolling-stock workshop.',
  },
  {
    id: 'depot_port_royale_intermodal',
    name: 'Port Royale Container Rail Siding Yard',
    kind: 'intermodal_terminal',
    corridorId: 'rail_north_south_mainline',
    x: -190,
    z: 7210,
    trackBays: 6,
    description: 'Direct ship-to-rail intermodal transfer sidings feeding Port Royale container berths.',
  },
  {
    id: 'depot_vice_bay_metro',
    name: 'Vice Bay Metro M1 Underground Carhouse',
    kind: 'metro_depot',
    corridorId: 'metro_vice_bay_m1',
    x: 55,
    z: -140,
    trackBays: 4,
    description: 'Automated third-rail metro inspection, wash bay, and overnight stabling sidings.',
  },
  {
    id: 'depot_metrovale_express',
    name: 'Metrovale High-Speed Maintenance Depot',
    kind: 'passenger_depot',
    corridorId: 'rail_trans_island_airport',
    x: -2580,
    z: -5560,
    trackBays: 6,
    description: 'Intercity EMU turnaround and Airport Express catenary service shed.',
  },
  {
    id: 'depot_airport_siding',
    name: 'UrbanVerse Airport Rail Maintenance Siding',
    kind: 'maintenance_siding',
    corridorId: 'rail_trans_island_airport',
    x: -17280,
    z: -2260,
    trackBays: 3,
    description: 'Track-inspection crane siding and Airport Express reserve trainset bay.',
  },
];

export const RAIL_LEVEL_CROSSINGS: RailLevelCrossing[] = [
  {
    id: 'lxc_vice_bay_north',
    name: 'Vice Bay North Causeway Crossing',
    corridorId: 'rail_north_south_mainline',
    roadName: 'I-95 Vice Bay North Connector',
    x: -410,
    z: -860,
    yawRad: 0.48,
    warningRadiusM: 260,
  },
  {
    id: 'lxc_ironridge_gate',
    name: 'Ironridge Industrial Parkway Crossing',
    corridorId: 'rail_north_south_mainline',
    roadName: 'Ironridge Heavy Freight Blvd',
    x: -1060,
    z: -3120,
    yawRad: 0.25,
    warningRadiusM: 250,
  },
  {
    id: 'lxc_greenfield_lane',
    name: 'Greenfield Heartland Crossing',
    corridorId: 'rail_southern_coastal_express',
    roadName: 'Greenfield Cooperative Road',
    x: -3480,
    z: 6560,
    yawRad: 1.32,
    warningRadiusM: 240,
  },
  {
    id: 'lxc_dreamland_boulevard',
    name: 'Dreamland Resort Boulevard Crossing',
    corridorId: 'rail_southern_coastal_express',
    roadName: 'Dreamland Grand Parkway',
    x: -6440,
    z: 4720,
    yawRad: 0.96,
    warningRadiusM: 250,
  },
  {
    id: 'lxc_eastern_cape',
    name: 'Eastern Frontier Coastal Crossing',
    corridorId: 'rail_eastern_freight_spur',
    roadName: 'Eastern Cape Coastal Route',
    x: 380,
    z: 3480,
    yawRad: 0.14,
    warningRadiusM: 240,
  },
  {
    id: 'lxc_riverview_east',
    name: 'Riverview East Approach Crossing',
    corridorId: 'rail_frostpeak_alpine_line',
    roadName: 'Riverview Valley Highway',
    x: -16900,
    z: -7120,
    yawRad: 1.44,
    warningRadiusM: 240,
  },
];

// ============================================================================
// ARC-LENGTH CORRIDOR GEOMETRY & TRACK SAMPLER
// ============================================================================

export interface TrackSample {
  x: number;
  y: number;
  z: number;
  headingRad: number;
  pitchRad: number;
  curvatureRadPerM: number;
  profile: RailTrackProfile;
  distanceM: number;
}

interface CorridorLUT {
  corridor: RailCorridorDefinition;
  cumDist: number[];
  totalLengthM: number;
  stationStops: Array<{ stationId: string; stationName: string; distanceM: number }>;
}

const CORRIDOR_LUTS = new Map<string, CorridorLUT>();

function projectPointToPolyline(
  points: RailWaypoint[],
  cumDist: number[],
  px: number,
  pz: number
): number {
  let bestDistSq = Infinity;
  let bestArc = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / lenSq)) : 0;
    const cx = a.x + dx * t;
    const cz = a.z + dz * t;
    const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestArc = cumDist[i] + Math.sqrt(lenSq) * t;
    }
  }
  return bestArc;
}

function getCorridorLUT(corridorId: string): CorridorLUT {
  const existing = CORRIDOR_LUTS.get(corridorId);
  if (existing) return existing;

  const corridor = RAILWAY_CORRIDORS.find((c) => c.id === corridorId) ?? RAILWAY_CORRIDORS[0];
  const cumDist: number[] = [0];
  let acc = 0;
  for (let i = 1; i < corridor.points.length; i++) {
    const prev = corridor.points[i - 1];
    const curr = corridor.points[i];
    acc += Math.hypot(curr.x - prev.x, curr.z - prev.z);
    cumDist.push(acc);
  }

  const stationStops = RAILWAY_STATIONS.filter((st) => st.corridorIds.includes(corridor.id))
    .map((st) => ({
      stationId: st.id,
      stationName: st.name,
      distanceM: projectPointToPolyline(corridor.points, cumDist, st.x, st.z),
    }))
    .sort((a, b) => a.distanceM - b.distanceM);

  const lut: CorridorLUT = {
    corridor,
    cumDist,
    totalLengthM: Math.max(1, acc),
    stationStops,
  };
  CORRIDOR_LUTS.set(corridor.id, lut);
  return lut;
}

export function getCorridorLengthM(corridorId: string): number {
  return getCorridorLUT(corridorId).totalLengthM;
}

export function sampleCorridorAtDistance(corridorId: string, rawDistM: number): TrackSample {
  const lut = getCorridorLUT(corridorId);
  const { corridor, cumDist, totalLengthM } = lut;
  let distM = rawDistM;
  if (corridor.isLoop) {
    distM = ((rawDistM % totalLengthM) + totalLengthM) % totalLengthM;
  } else {
    distM = Math.max(0, Math.min(totalLengthM, rawDistM));
  }

  let segIdx = 0;
  for (let i = 0; i < cumDist.length - 1; i++) {
    if (distM >= cumDist[i] && distM <= cumDist[i + 1]) {
      segIdx = i;
      break;
    }
    segIdx = i;
  }

  const p0 = corridor.points[segIdx];
  const p1 = corridor.points[Math.min(corridor.points.length - 1, segIdx + 1)];
  const segLen = Math.max(0.01, cumDist[segIdx + 1] - cumDist[segIdx]);
  const t = Math.max(0, Math.min(1, (distM - cumDist[segIdx]) / segLen));

  const x = p0.x + (p1.x - p0.x) * t;
  const z = p0.z + (p1.z - p0.z) * t;
  const headingRad = Math.atan2(p1.x - p0.x, p1.z - p0.z);

  const off0 = p0.verticalOffsetM ?? 0.22;
  const off1 = p1.verticalOffsetM ?? 0.22;
  const vertOffset = off0 + (off1 - off0) * t;
  const profile: RailTrackProfile = p0.profile ?? 'surface';

  const baseTerrainY = Math.max(1.2, sampleBiomeAndHeight(x, z).height);
  const y = profile === 'underground' ? baseTerrainY + vertOffset : baseTerrainY + Math.max(0.22, vertOffset);

  // Sample 12m ahead for pitch and curvature
  const aheadDist = Math.min(totalLengthM, distM + 12);
  const aheadT = Math.min(1, (aheadDist - cumDist[segIdx]) / segLen);
  const ax = p0.x + (p1.x - p0.x) * aheadT;
  const az = p0.z + (p1.z - p0.z) * aheadT;
  const ay = Math.max(1.2, sampleBiomeAndHeight(ax, az).height) + (profile === 'underground' ? vertOffset : Math.max(0.22, vertOffset));
  const pitchRad = Math.atan2(ay - y, Math.max(1, Math.hypot(ax - x, az - z)));

  // Curvature estimate near polyline vertices
  let curvatureRadPerM = 0;
  if (segIdx + 2 < corridor.points.length && cumDist[segIdx + 1] - distM < 90) {
    const p2 = corridor.points[segIdx + 2];
    const nextHeading = Math.atan2(p2.x - p1.x, p2.z - p1.z);
    let delta = Math.abs(nextHeading - headingRad);
    if (delta > Math.PI) delta = 2 * Math.PI - delta;
    curvatureRadPerM = delta / 90;
  }

  return {
    x,
    y,
    z,
    headingRad,
    pitchRad,
    curvatureRadPerM,
    profile,
    distanceM: distM,
  };
}

// ============================================================================
// SCHEDULED TRAINS & TRACK-FOLLOWING SIMULATION ENGINE
// ============================================================================

export type TrainOperationalState =
  | 'running'
  | 'braking_for_station'
  | 'station_doors_opening'
  | 'station_boarding'
  | 'station_doors_closing'
  | 'holding_signal'
  | 'depot_turnaround';

export interface ActiveTrainState {
  id: string;
  callsign: string;
  category: TrainCategory;
  corridorId: string;
  corridorCode: string;
  carCount: number;
  direction: 1 | -1;
  distanceM: number;
  speedMs: number;
  targetSpeedMs: number;
  state: TrainOperationalState;
  stateTimerSec: number;
  doorOpenFraction: number;
  currentStationId: string | null;
  nextStationId: string | null;
  passengersOnBoard: number;
  cargoTonsOnBoard: number;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  pitchRad: number;
  profile: RailTrackProfile;
}

export interface CrossingDynamicState {
  crossingId: string;
  state: 'open' | 'warning' | 'closed';
  gateAngleRad: number; // 0 = vertical open, Math.PI/2 = horizontal closed
  approachingTrainId: string | null;
  minTrainDistanceM: number;
}

export interface RailScheduleEntry {
  trainId: string;
  callsign: string;
  category: TrainCategory;
  corridorId: string;
  headwayMinPeak: number;
  headwayMinOffPeak: number;
  initialFraction: number;
  direction: 1 | -1;
}

export const RAIL_TIMETABLE_SCHEDULES: RailScheduleEntry[] = [
  { trainId: 'tr_ic_101', callsign: 'IC-101 Coastal Express', category: 'intercity', corridorId: 'rail_north_south_mainline', headwayMinPeak: 12, headwayMinOffPeak: 20, initialFraction: 0.14, direction: 1 },
  { trainId: 'tr_ic_102', callsign: 'IC-102 Harbour Express', category: 'intercity', corridorId: 'rail_north_south_mainline', headwayMinPeak: 12, headwayMinOffPeak: 20, initialFraction: 0.72, direction: -1 },
  { trainId: 'tr_ax_201', callsign: 'AX-201 Airport Flyer', category: 'intercity', corridorId: 'rail_trans_island_airport', headwayMinPeak: 10, headwayMinOffPeak: 15, initialFraction: 0.2, direction: 1 },
  { trainId: 'tr_ax_202', callsign: 'AX-202 Metrovale Flyer', category: 'intercity', corridorId: 'rail_trans_island_airport', headwayMinPeak: 10, headwayMinOffPeak: 15, initialFraction: 0.78, direction: -1 },
  { trainId: 'tr_reg_301', callsign: 'RG-301 Southern Resort', category: 'regional', corridorId: 'rail_southern_coastal_express', headwayMinPeak: 18, headwayMinOffPeak: 30, initialFraction: 0.26, direction: 1 },
  { trainId: 'tr_reg_302', callsign: 'RG-302 Westridge Coastal', category: 'regional', corridorId: 'rail_southern_coastal_express', headwayMinPeak: 18, headwayMinOffPeak: 30, initialFraction: 0.68, direction: -1 },
  { trainId: 'tr_reg_401', callsign: 'RG-401 Western Frontier', category: 'regional', corridorId: 'rail_western_frontier_express', headwayMinPeak: 25, headwayMinOffPeak: 40, initialFraction: 0.35, direction: 1 },
  { trainId: 'tr_com_501', callsign: 'CM-501 Alpine Commuter', category: 'commuter', corridorId: 'rail_frostpeak_alpine_line', headwayMinPeak: 15, headwayMinOffPeak: 25, initialFraction: 0.3, direction: 1 },
  { trainId: 'tr_com_502', callsign: 'CM-502 Riverview Commuter', category: 'commuter', corridorId: 'rail_frostpeak_alpine_line', headwayMinPeak: 15, headwayMinOffPeak: 25, initialFraction: 0.75, direction: -1 },
  { trainId: 'tr_met_m1a', callsign: 'M1-A Vice Bay Metro', category: 'metro', corridorId: 'metro_vice_bay_m1', headwayMinPeak: 4, headwayMinOffPeak: 8, initialFraction: 0.08, direction: 1 },
  { trainId: 'tr_met_m1b', callsign: 'M1-B Vice Bay Metro', category: 'metro', corridorId: 'metro_vice_bay_m1', headwayMinPeak: 4, headwayMinOffPeak: 8, initialFraction: 0.56, direction: 1 },
  { trainId: 'tr_met_m2a', callsign: 'M2-A Metrovale Ring', category: 'metro', corridorId: 'metro_metrovale_m2', headwayMinPeak: 5, headwayMinOffPeak: 10, initialFraction: 0.15, direction: 1 },
  { trainId: 'tr_frt_701', callsign: 'FR-701 Port Intermodal', category: 'freight', corridorId: 'rail_eastern_freight_spur', headwayMinPeak: 35, headwayMinOffPeak: 30, initialFraction: 0.42, direction: 1 },
  { trainId: 'tr_mnt_901', callsign: 'MN-901 Track Inspector', category: 'maintenance', corridorId: 'rail_north_south_mainline', headwayMinPeak: 60, headwayMinOffPeak: 45, initialFraction: 0.48, direction: 1 },
];

export class RailwaySimulationEngine {
  private trains: ActiveTrainState[] = [];
  private crossingStates = new Map<string, CrossingDynamicState>();
  private completedStationStops = 0;
  private freightLoadsDelivered = 0;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.completedStationStops = 0;
    this.freightLoadsDelivered = 0;
    this.trains = RAIL_TIMETABLE_SCHEDULES.map((sched) => {
      const lut = getCorridorLUT(sched.corridorId);
      const spec = TRAIN_CATEGORIES[sched.category];
      const distM = lut.totalLengthM * sched.initialFraction;
      const sample = sampleCorridorAtDistance(sched.corridorId, distM);
      const nextSt = this.findNextStation(lut, distM, sched.direction);
      return {
        id: sched.trainId,
        callsign: sched.callsign,
        category: sched.category,
        corridorId: sched.corridorId,
        corridorCode: lut.corridor.code,
        carCount: spec.defaultCarCount,
        direction: sched.direction,
        distanceM: distM,
        speedMs: (Math.min(spec.maxSpeedKmh, lut.corridor.maxSpeedKmh) / 3.6) * 0.65,
        targetSpeedMs: Math.min(spec.maxSpeedKmh, lut.corridor.maxSpeedKmh) / 3.6,
        state: 'running',
        stateTimerSec: 0,
        doorOpenFraction: 0,
        currentStationId: null,
        nextStationId: nextSt?.stationId ?? null,
        passengersOnBoard: spec.passengerCapacity > 0 ? Math.round(spec.passengerCapacity * 0.48) : 0,
        cargoTonsOnBoard: spec.cargoCapacityTons > 0 ? Math.round(spec.cargoCapacityTons * 0.72) : 0,
        x: sample.x,
        y: sample.y,
        z: sample.z,
        headingRad: sched.direction === 1 ? sample.headingRad : sample.headingRad + Math.PI,
        pitchRad: sched.direction === 1 ? sample.pitchRad : -sample.pitchRad,
        profile: sample.profile,
      };
    });

    this.crossingStates.clear();
    for (const c of RAIL_LEVEL_CROSSINGS) {
      this.crossingStates.set(c.id, {
        crossingId: c.id,
        state: 'open',
        gateAngleRad: 0,
        approachingTrainId: null,
        minTrainDistanceM: Infinity,
      });
    }
  }

  private findNextStation(
    lut: CorridorLUT,
    distM: number,
    direction: 1 | -1
  ): { stationId: string; stationName: string; distanceM: number; deltaM: number } | null {
    if (lut.stationStops.length === 0) return null;
    let best: { stationId: string; stationName: string; distanceM: number; deltaM: number } | null = null;
    for (const st of lut.stationStops) {
      let delta = direction === 1 ? st.distanceM - distM : distM - st.distanceM;
      if (lut.corridor.isLoop && delta <= 4) {
        delta += lut.totalLengthM;
      }
      if (delta > 4 && (!best || delta < best.deltaM)) {
        best = { ...st, deltaM: delta };
      }
    }
    return best;
  }

  /**
   * Advances all trains, door cycles, block signals, and level crossings.
   * @param dtSec Frame delta in seconds (clamped for stability)
   * @param gameHour Current in-game hour (0..24) affecting passenger load & service frequency
   */
  public step(dtSec: number, gameHour = 12): void {
    const dt = Math.max(0.001, Math.min(0.25, dtSec));
    const isPeakHour = (gameHour >= 7 && gameHour <= 9.5) || (gameHour >= 16.5 && gameHour <= 19.5);
    const isNightHour = gameHour >= 22 || gameHour < 5.5;
    const speedScheduleFactor = isNightHour ? 0.85 : 1.0;

    for (const train of this.trains) {
      const lut = getCorridorLUT(train.corridorId);
      const spec = TRAIN_CATEGORIES[train.category];
      const maxLineSpeedMs = (Math.min(spec.maxSpeedKmh, lut.corridor.maxSpeedKmh) / 3.6) * speedScheduleFactor;

      // Block signal separation check against same-corridor, same-direction lead train
      let signalHold = false;
      for (const other of this.trains) {
        if (other.id === train.id || other.corridorId !== train.corridorId || other.direction !== train.direction) {
          continue;
        }
        let gap = train.direction === 1 ? other.distanceM - train.distanceM : train.distanceM - other.distanceM;
        if (lut.corridor.isLoop && gap < 0) gap += lut.totalLengthM;
        if (gap > 0 && gap < 220) {
          signalHold = true;
          break;
        }
      }

      if (train.state === 'station_doors_opening') {
        train.speedMs = 0;
        train.stateTimerSec -= dt;
        train.doorOpenFraction = Math.min(1, 1 - Math.max(0, train.stateTimerSec) / 1.5);
        if (train.stateTimerSec <= 0) {
          train.doorOpenFraction = 1;
          train.state = 'station_boarding';
          train.stateTimerSec = train.category === 'metro' ? 4.5 : train.category === 'freight' ? 8.0 : 6.0;
          // Exchange passengers or freight cargo at station
          if (spec.passengerCapacity > 0) {
            const loadFactor = isPeakHour ? 0.84 : isNightHour ? 0.25 : 0.56;
            train.passengersOnBoard = Math.max(
              4,
              Math.min(
                spec.passengerCapacity,
                Math.round(spec.passengerCapacity * (loadFactor + 0.08 * Math.sin(train.distanceM * 0.01)))
              )
            );
          } else if (spec.cargoCapacityTons > 0) {
            train.cargoTonsOnBoard = Math.round(spec.cargoCapacityTons * (0.55 + 0.35 * Math.abs(Math.sin(gameHour))));
            this.freightLoadsDelivered++;
          }
          this.completedStationStops++;
        }
      } else if (train.state === 'station_boarding') {
        train.speedMs = 0;
        train.doorOpenFraction = 1;
        train.stateTimerSec -= dt;
        if (train.stateTimerSec <= 0) {
          train.state = 'station_doors_closing';
          train.stateTimerSec = 1.5;
        }
      } else if (train.state === 'station_doors_closing') {
        train.speedMs = 0;
        train.stateTimerSec -= dt;
        train.doorOpenFraction = Math.max(0, train.stateTimerSec / 1.5);
        if (train.stateTimerSec <= 0) {
          train.doorOpenFraction = 0;
          train.currentStationId = null;
          train.state = 'running';
          // Nudge forward slightly past station marker so we don't immediately re-trigger same station
          train.distanceM += train.direction * 6;
          if (lut.corridor.isLoop) {
            train.distanceM = ((train.distanceM % lut.totalLengthM) + lut.totalLengthM) % lut.totalLengthM;
          } else {
            train.distanceM = Math.max(0, Math.min(lut.totalLengthM, train.distanceM));
          }
        }
      } else if (train.state === 'depot_turnaround') {
        train.speedMs = 0;
        train.stateTimerSec -= dt;
        if (train.stateTimerSec <= 0) {
          train.direction = train.direction === 1 ? -1 : 1;
          train.state = 'running';
        }
      } else {
        // Running, braking for station, or holding at signal
        const nextStation = this.findNextStation(lut, train.distanceM, train.direction);
        train.nextStationId = nextStation?.stationId ?? null;

        const currentSample = sampleCorridorAtDistance(train.corridorId, train.distanceM);
        const curveLimitMs =
          currentSample.curvatureRadPerM > 0.002
            ? Math.max(12, Math.sqrt(1.25 / currentSample.curvatureRadPerM))
            : maxLineSpeedMs;

        let desiredSpeedMs = Math.min(maxLineSpeedMs, curveLimitMs);

        if (signalHold) {
          train.state = 'holding_signal';
          desiredSpeedMs = 0;
        } else if (nextStation && nextStation.deltaM < 260) {
          const brakingSpeedMs = Math.sqrt(Math.max(0, 2 * spec.brakeMs2 * Math.max(0, nextStation.deltaM - 2)));
          if (brakingSpeedMs < desiredSpeedMs) {
            desiredSpeedMs = brakingSpeedMs;
            train.state = 'braking_for_station';
          }
        } else {
          train.state = 'running';
        }

        train.targetSpeedMs = desiredSpeedMs;
        if (train.speedMs < desiredSpeedMs) {
          train.speedMs = Math.min(desiredSpeedMs, train.speedMs + spec.accelMs2 * dt);
        } else {
          train.speedMs = Math.max(desiredSpeedMs, train.speedMs - spec.brakeMs2 * dt);
        }

        const stepDist = train.speedMs * dt * train.direction;
        let nextDist = train.distanceM + stepDist;

        // Check if we reached next station stop
        if (nextStation && Math.abs(stepDist) + 3.5 >= nextStation.deltaM && !signalHold) {
          train.distanceM = nextStation.distanceM;
          train.speedMs = 0;
          train.currentStationId = nextStation.stationId;
          train.state = 'station_doors_opening';
          train.stateTimerSec = 1.5;
        } else if (lut.corridor.isLoop) {
          train.distanceM = ((nextDist % lut.totalLengthM) + lut.totalLengthM) % lut.totalLengthM;
        } else {
          if (nextDist <= 0) {
            train.distanceM = 0;
            train.speedMs = 0;
            train.state = 'depot_turnaround';
            train.stateTimerSec = 3.5;
          } else if (nextDist >= lut.totalLengthM) {
            train.distanceM = lut.totalLengthM;
            train.speedMs = 0;
            train.state = 'depot_turnaround';
            train.stateTimerSec = 3.5;
          } else {
            train.distanceM = nextDist;
          }
        }
      }

      // Refresh exact 3D track-aligned position & orientation
      const sample = sampleCorridorAtDistance(train.corridorId, train.distanceM);
      train.x = sample.x;
      train.y = sample.y;
      train.z = sample.z;
      train.headingRad = train.direction === 1 ? sample.headingRad : sample.headingRad + Math.PI;
      train.pitchRad = train.direction === 1 ? sample.pitchRad : -sample.pitchRad;
      train.profile = sample.profile;
    }

    // Update level crossing barriers dynamically based on approaching trains
    for (const crossing of RAIL_LEVEL_CROSSINGS) {
      let minDist = Infinity;
      let nearestTrainId: string | null = null;
      for (const train of this.trains) {
        if (train.corridorId !== crossing.corridorId) continue;
        const d = Math.hypot(train.x - crossing.x, train.z - crossing.z);
        if (d < minDist) {
          minDist = d;
          nearestTrainId = train.id;
        }
      }
      const st = this.crossingStates.get(crossing.id)!;
      st.minTrainDistanceM = minDist;
      st.approachingTrainId = minDist < crossing.warningRadiusM ? nearestTrainId : null;
      if (minDist < crossing.warningRadiusM * 0.65) {
        st.state = 'closed';
        st.gateAngleRad = Math.min(Math.PI * 0.5, st.gateAngleRad + dt * 1.4);
      } else if (minDist < crossing.warningRadiusM) {
        st.state = 'warning';
        st.gateAngleRad = Math.min(Math.PI * 0.5, st.gateAngleRad + dt * 0.9);
      } else {
        st.state = 'open';
        st.gateAngleRad = Math.max(0, st.gateAngleRad - dt * 1.2);
      }
    }
  }

  public getTrains(): readonly ActiveTrainState[] {
    return this.trains;
  }

  public getCrossingStates(): CrossingDynamicState[] {
    return Array.from(this.crossingStates.values());
  }

  public getMetrics(): {
    activeTrainCount: number;
    completedStationStops: number;
    freightLoadsDelivered: number;
    totalPassengersOnNetwork: number;
  } {
    let totalPax = 0;
    for (const t of this.trains) totalPax += t.passengersOnBoard;
    return {
      activeTrainCount: this.trains.length,
      completedStationStops: this.completedStationStops,
      freightLoadsDelivered: this.freightLoadsDelivered,
      totalPassengersOnNetwork: totalPax,
    };
  }
}

// ============================================================================
// STATION-TO-STATION DIJKSTRA JOURNEY PLANNER
// ============================================================================

export interface RailJourneyLeg {
  corridorId: string;
  corridorName: string;
  fromStationId: string;
  toStationId: string;
  distanceKm: number;
  estimatedMinutes: number;
}

export interface RailJourneyPlan {
  reachable: boolean;
  fromStation: RailStationDefinition;
  toStation: RailStationDefinition;
  stationStopIds: string[];
  legs: RailJourneyLeg[];
  totalDistanceKm: number;
  estimatedMinutes: number;
  fareCredits: number;
  transfers: number;
}

export function computeRailJourney(fromStationId: string, toStationId: string): RailJourneyPlan | null {
  const start = RAILWAY_STATIONS.find((s) => s.id === fromStationId);
  const goal = RAILWAY_STATIONS.find((s) => s.id === toStationId);
  if (!start || !goal) return null;

  if (start.id === goal.id) {
    return {
      reachable: true,
      fromStation: start,
      toStation: goal,
      stationStopIds: [start.id],
      legs: [],
      totalDistanceKm: 0,
      estimatedMinutes: 0,
      fareCredits: 0,
      transfers: 0,
    };
  }

  // Build station adjacency graph from corridors
  interface Edge {
    to: string;
    corridorId: string;
    corridorName: string;
    distanceM: number;
    timeMin: number;
  }
  const adj = new Map<string, Edge[]>();
  for (const st of RAILWAY_STATIONS) adj.set(st.id, []);

  for (const corridor of RAILWAY_CORRIDORS) {
    const lut = getCorridorLUT(corridor.id);
    const stops = lut.stationStops;
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      const distM = Math.max(80, Math.abs(b.distanceM - a.distanceM));
      const avgSpeedKmh = Math.max(45, corridor.maxSpeedKmh * 0.72);
      const timeMin = (distM / 1000 / avgSpeedKmh) * 60 + 1.0;
      adj.get(a.stationId)?.push({ to: b.stationId, corridorId: corridor.id, corridorName: corridor.name, distanceM: distM, timeMin });
      adj.get(b.stationId)?.push({ to: a.stationId, corridorId: corridor.id, corridorName: corridor.name, distanceM: distM, timeMin });
    }
    if (corridor.isLoop && stops.length > 2) {
      const first = stops[0];
      const last = stops[stops.length - 1];
      const distM = Math.max(80, lut.totalLengthM - last.distanceM + first.distanceM);
      const timeMin = (distM / 1000 / 55) * 60 + 1.0;
      adj.get(last.stationId)?.push({ to: first.stationId, corridorId: corridor.id, corridorName: corridor.name, distanceM: distM, timeMin });
      adj.get(first.stationId)?.push({ to: last.stationId, corridorId: corridor.id, corridorName: corridor.name, distanceM: distM, timeMin });
    }
  }

  // Dijkstra by estimated travel time
  const dist = new Map<string, number>();
  const prev = new Map<string, { node: string; edge: Edge }>();
  const unvisited = new Set<string>(RAILWAY_STATIONS.map((s) => s.id));
  for (const s of RAILWAY_STATIONS) dist.set(s.id, Infinity);
  dist.set(start.id, 0);

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let bestD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < bestD) {
        bestD = d;
        curr = id;
      }
    }
    if (!curr || bestD === Infinity) break;
    unvisited.delete(curr);
    if (curr === goal.id) break;

    for (const edge of adj.get(curr) ?? []) {
      const alt = bestD + edge.timeMin;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, { node: curr, edge });
      }
    }
  }

  if (!prev.has(goal.id)) {
    return {
      reachable: false,
      fromStation: start,
      toStation: goal,
      stationStopIds: [],
      legs: [],
      totalDistanceKm: 0,
      estimatedMinutes: 0,
      fareCredits: 0,
      transfers: 0,
    };
  }

  const edges: Array<{ from: string; edge: Edge }> = [];
  let cursor = goal.id;
  while (cursor !== start.id) {
    const p = prev.get(cursor)!;
    edges.unshift({ from: p.node, edge: p.edge });
    cursor = p.node;
  }

  const stationStopIds = [start.id, ...edges.map((e) => e.edge.to)];
  const legs: RailJourneyLeg[] = edges.map((e) => ({
    corridorId: e.edge.corridorId,
    corridorName: e.edge.corridorName,
    fromStationId: e.from,
    toStationId: e.edge.to,
    distanceKm: Math.round((e.edge.distanceM / 1000) * 100) / 100,
    estimatedMinutes: Math.round(e.edge.timeMin * 10) / 10,
  }));

  let transfers = 0;
  for (let i = 1; i < legs.length; i++) {
    if (legs[i].corridorId !== legs[i - 1].corridorId) transfers++;
  }

  const totalDistanceKm = Math.round(legs.reduce((sum, l) => sum + l.distanceKm, 0) * 100) / 100;
  const estimatedMinutes = Math.round((legs.reduce((sum, l) => sum + l.estimatedMinutes, 0) + transfers * 2.5) * 10) / 10;
  const fareCredits = Math.max(6, Math.round(start.baseFareCredits * 0.5 + totalDistanceKm * 1.1 + transfers * 4));

  return {
    reachable: true,
    fromStation: start,
    toStation: goal,
    stationStopIds,
    legs,
    totalDistanceKm,
    estimatedMinutes,
    fareCredits,
    transfers,
  };
}

// ============================================================================
// INTERACTABLES (BOARDING, TICKETING & FREIGHT DISPATCH)
// ============================================================================

export interface RailInteractionExecutionResult {
  message: string;
  creditDelta: number;
  teleportTarget?: { x: number; y: number; z: number };
}

interface RailInteractableMeta {
  stationId: string;
  destinationStationId?: string;
  isFreightDispatch?: boolean;
}

const RAIL_INTERACTABLE_META = new Map<string, RailInteractableMeta>();

function buildRailInteractables(): ViceBayInteractable[] {
  const list: ViceBayInteractable[] = [];
  const stationDestinations: Record<string, string> = {
    st_vice_bay_central: 'st_metrovale_grand',
    st_vb_metro_financial: 'st_vb_metro_marina',
    st_vb_metro_marina: 'st_vice_bay_central',
    st_metrovale_grand: 'st_airport_express',
    st_mv_metro_corporate: 'st_metrovale_grand',
    st_airport_express: 'st_vice_bay_central',
    st_port_royale_intermodal: 'st_vice_bay_central',
    st_dreamland_regional: 'st_silver_sands_suburban',
    st_silver_sands_suburban: 'st_oceanview_suburban',
    st_oceanview_suburban: 'st_airport_express',
    st_riverview_regional: 'st_frostpeak_alpine',
    st_frostpeak_alpine: 'st_metrovale_grand',
    st_eastern_frontier_suburban: 'st_port_royale_intermodal',
    st_ironridge_freight: 'st_port_royale_intermodal',
  };

  for (const st of RAILWAY_STATIONS) {
    const destId = stationDestinations[st.id] ?? 'st_vice_bay_central';
    const dest = RAILWAY_STATIONS.find((s) => s.id === destId) ?? RAILWAY_STATIONS[0];
    const isFreight = st.category === 'industrial_freight' || st.category === 'port_freight';
    const id = `int_rail_${st.id}`;

    RAIL_INTERACTABLE_META.set(id, {
      stationId: st.id,
      destinationStationId: dest.id,
      isFreightDispatch: isFreight,
    });

    list.push({
      id,
      buildingId: st.id,
      buildingName: st.name,
      type: isFreight ? 'service_desk' : 'bus_stop',
      label: isFreight
        ? `${st.name} — Dispatch Intermodal Freight`
        : `${st.name} — Board Train to ${dest.name}`,
      promptAction: isFreight ? 'Dispatch Freight Consist (+$95)' : `Board Rail to ${dest.name} (-$${st.baseFareCredits})`,
      x: st.x + 6,
      y: st.y,
      z: st.z + 6,
      radius: 10,
      creditDelta: isFreight ? 95 : -st.baseFareCredits,
      targetPos: isFreight ? undefined : { x: dest.x + 8, y: dest.y + 0.5, z: dest.z + 8 },
      detailText: isFreight
        ? `Dispatched freight manifest along ${st.corridorIds.join(', ')} from ${st.name}.`
        : `Boarded ${st.code} rail service to ${dest.name} (${dest.regionName}).`,
    });
  }

  return list;
}

export const RAIL_INTERACTABLES: ViceBayInteractable[] = buildRailInteractables();

export function executeRailInteraction(interactableId: string): RailInteractionExecutionResult | null {
  const meta = RAIL_INTERACTABLE_META.get(interactableId);
  if (!meta) return null;
  const station = RAILWAY_STATIONS.find((s) => s.id === meta.stationId);
  if (!station) return null;

  if (meta.isFreightDispatch) {
    return {
      message: `${station.name}: Intermodal freight consist cleared onto mainline signal block (+$95 logistics bonus).`,
      creditDelta: 95,
    };
  }

  const dest = RAILWAY_STATIONS.find((s) => s.id === meta.destinationStationId);
  if (!dest) return null;
  const journey = computeRailJourney(station.id, dest.id);
  const fare = journey?.fareCredits ?? station.baseFareCredits;
  const distText = journey ? `${journey.totalDistanceKm.toFixed(1)} km · ~${journey.estimatedMinutes.toFixed(0)} min` : 'Express';

  return {
    message: `Arrived at ${dest.name} (${dest.regionName}) via ${station.code} Rail (${distText}, -$${fare}).`,
    creditDelta: -fare,
    teleportTarget: { x: dest.x + 9, y: dest.y + 0.5, z: dest.z + 9 },
  };
}

// ============================================================================
// SELF-AUDIT
// ============================================================================

export interface RailwayNetworkAudit {
  corridorCount: number;
  metroLineCount: number;
  stationCount: number;
  stationCategoriesCovered: RailStationCategory[];
  trainCategoriesCovered: TrainCategory[];
  depotCount: number;
  levelCrossingCount: number;
  totalTrackKm: number;
  allStationsReachableFromViceBay: boolean;
}

export function auditRailwayNetwork(): RailwayNetworkAudit {
  let totalM = 0;
  for (const c of RAILWAY_CORRIDORS) totalM += getCorridorLengthM(c.id);

  const categories = Array.from(new Set(RAILWAY_STATIONS.map((s) => s.category)));
  const trainCats = Array.from(new Set(RAIL_TIMETABLE_SCHEDULES.map((s) => s.category)));

  let allReachable = true;
  for (const st of RAILWAY_STATIONS) {
    const plan = computeRailJourney('st_vice_bay_central', st.id);
    if (!plan || !plan.reachable) {
      allReachable = false;
      break;
    }
  }

  return {
    corridorCount: RAILWAY_CORRIDORS.length,
    metroLineCount: RAILWAY_CORRIDORS.filter((c) => c.isMetro).length,
    stationCount: RAILWAY_STATIONS.length,
    stationCategoriesCovered: categories,
    trainCategoriesCovered: trainCats,
    depotCount: RAIL_YARDS_AND_DEPOTS.length,
    levelCrossingCount: RAIL_LEVEL_CROSSINGS.length,
    totalTrackKm: Math.round((totalM / 1000) * 10) / 10,
    allStationsReachableFromViceBay: allReachable,
  };
}
