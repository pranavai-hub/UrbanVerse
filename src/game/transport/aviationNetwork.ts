/**
 * PROJECT URBANVERSE — PHASE 32: COMPLETE AIRPORT AND AVIATION NETWORK
 *
 * Pure deterministic TypeScript (zero DOM/WebGL dependencies) integrating directly with
 * Phase 20 UrbanVerse International Airport (-17400, 12, -2400) and West Horizon Airfield
 * (-44500, 18, -3800), plus island-wide helipads, 6 aircraft categories, ATC runway/gate
 * management, terrain-cleared flight corridors, ground support vehicles, and air transit.
 */

import { AIRPORT_CENTER } from '../world/urbanverseAirport';
import { sampleBiomeAndHeight } from '../world/islandGeography';
import type { ViceBayInteractable } from '../world/viceBayInteractions';

export type AircraftCategory =
  | 'commercial_passenger'
  | 'regional_passenger'
  | 'private_jet'
  | 'cargo_freighter'
  | 'helicopter'
  | 'airport_utility';

export interface AircraftCategorySpec {
  category: AircraftCategory;
  displayName: string;
  wingspanM: number;
  lengthM: number;
  cruiseSpeedKmh: number;
  takeoffSpeedKmh: number;
  taxiSpeedKmh: number;
  passengerCapacity: number;
  cargoCapacityTons: number;
  isVTOL: boolean;
  engineCount: 1 | 2 | 4;
  liveryPrimaryHex: string;
  liveryAccentHex: string;
}

export const AIRCRAFT_CATEGORIES: Record<AircraftCategory, AircraftCategorySpec> = {
  commercial_passenger: {
    category: 'commercial_passenger',
    displayName: 'UrbanVerse Airliner A350-UV',
    wingspanM: 42,
    lengthM: 44,
    cruiseSpeedKmh: 840,
    takeoffSpeedKmh: 265,
    taxiSpeedKmh: 28,
    passengerCapacity: 280,
    cargoCapacityTons: 18,
    isVTOL: false,
    engineCount: 2,
    liveryPrimaryHex: '#f8fafc',
    liveryAccentHex: '#0284c7',
  },
  regional_passenger: {
    category: 'regional_passenger',
    displayName: 'Island Hopper RJ-90',
    wingspanM: 26,
    lengthM: 29,
    cruiseSpeedKmh: 620,
    takeoffSpeedKmh: 215,
    taxiSpeedKmh: 25,
    passengerCapacity: 88,
    cargoCapacityTons: 4,
    isVTOL: false,
    engineCount: 2,
    liveryPrimaryHex: '#f1f5f9',
    liveryAccentHex: '#0ea5e9',
  },
  private_jet: {
    category: 'private_jet',
    displayName: 'Horizon Executive G600',
    wingspanM: 19,
    lengthM: 21,
    cruiseSpeedKmh: 760,
    takeoffSpeedKmh: 225,
    taxiSpeedKmh: 26,
    passengerCapacity: 12,
    cargoCapacityTons: 1,
    isVTOL: false,
    engineCount: 2,
    liveryPrimaryHex: '#e2e8f0',
    liveryAccentHex: '#6366f1',
  },
  cargo_freighter: {
    category: 'cargo_freighter',
    displayName: 'UrbanFreight Heavy 777F',
    wingspanM: 46,
    lengthM: 48,
    cruiseSpeedKmh: 790,
    takeoffSpeedKmh: 275,
    taxiSpeedKmh: 24,
    passengerCapacity: 4,
    cargoCapacityTons: 85,
    isVTOL: false,
    engineCount: 4,
    liveryPrimaryHex: '#cbd5e1',
    liveryAccentHex: '#f59e0b',
  },
  helicopter: {
    category: 'helicopter',
    displayName: 'SkyLink Twin-Turbine H145',
    wingspanM: 12,
    lengthM: 13.5,
    cruiseSpeedKmh: 240,
    takeoffSpeedKmh: 0,
    taxiSpeedKmh: 14,
    passengerCapacity: 8,
    cargoCapacityTons: 1.2,
    isVTOL: true,
    engineCount: 2,
    liveryPrimaryHex: '#fef2f2',
    liveryAccentHex: '#ef4444',
  },
  airport_utility: {
    category: 'airport_utility',
    displayName: 'Civil Aviation Patrol Twin',
    wingspanM: 16,
    lengthM: 15,
    cruiseSpeedKmh: 340,
    takeoffSpeedKmh: 150,
    taxiSpeedKmh: 24,
    passengerCapacity: 6,
    cargoCapacityTons: 2,
    isVTOL: false,
    engineCount: 2,
    liveryPrimaryHex: '#fef08a',
    liveryAccentHex: '#1e293b',
  },
};

export const AIRCRAFT_CATEGORY_LIST: AircraftCategorySpec[] = Object.values(AIRCRAFT_CATEGORIES);

export interface RunwayDefinition {
  id: string;
  airportId: string;
  designation: string;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  elevationY: number;
  widthM: number;
  lengthM: number;
  headingRad: number;
  hasILS: boolean;
}

export interface AirportGateDefinition {
  id: string;
  airportId: string;
  code: string;
  terminalName: string;
  kind: 'international' | 'domestic' | 'cargo' | 'private_fbo' | 'regional';
  x: number;
  y: number;
  z: number;
  facingYawRad: number;
  taxiHoldX: number;
  taxiHoldZ: number;
}

export interface AirportHubDefinition {
  id: string;
  icao: string;
  name: string;
  kind: 'international_hub' | 'regional_airfield';
  x: number;
  y: number;
  z: number;
  runways: RunwayDefinition[];
  gates: AirportGateDefinition[];
  connectedRailStationId: string;
  connectedRoadLabel: string;
}

export const ISLAND_AIRPORTS: AirportHubDefinition[] = [
  {
    id: 'ap_urbanverse_intl',
    icao: 'KUVI',
    name: 'UrbanVerse International Airport',
    kind: 'international_hub',
    x: AIRPORT_CENTER.x,
    y: AIRPORT_CENTER.y,
    z: AIRPORT_CENTER.z,
    connectedRailStationId: 'st_airport_express',
    connectedRoadLabel: 'Airport Departures Transit Plaza & West Freeway Interchange',
    runways: [
      {
        id: 'rwy_kuvi_09l',
        airportId: 'ap_urbanverse_intl',
        designation: '09L/27R',
        startX: -17820,
        startZ: -2610,
        endX: -17190,
        endZ: -2610,
        elevationY: 12.15,
        widthM: 48,
        lengthM: 630,
        headingRad: Math.PI * 0.5, // Eastbound (+X)
        hasILS: true,
      },
      {
        id: 'rwy_kuvi_09r',
        airportId: 'ap_urbanverse_intl',
        designation: '09R/27L',
        startX: -17820,
        startZ: -2135,
        endX: -17190,
        endZ: -2135,
        elevationY: 12.15,
        widthM: 42,
        lengthM: 630,
        headingRad: Math.PI * 0.5,
        hasILS: true,
      },
    ],
    gates: [
      { id: 'gate_a1', airportId: 'ap_urbanverse_intl', code: 'A1', terminalName: 'International Terminal', kind: 'international', x: -17580, y: 12.15, z: -2475, facingYawRad: 0, taxiHoldX: -17790, taxiHoldZ: -2555 },
      { id: 'gate_a2', airportId: 'ap_urbanverse_intl', code: 'A2', terminalName: 'International Terminal', kind: 'international', x: -17490, y: 12.15, z: -2475, facingYawRad: 0, taxiHoldX: -17790, taxiHoldZ: -2555 },
      { id: 'gate_b1', airportId: 'ap_urbanverse_intl', code: 'B1', terminalName: 'Domestic Terminal', kind: 'domestic', x: -17340, y: 12.15, z: -2475, facingYawRad: 0, taxiHoldX: -17790, taxiHoldZ: -2555 },
      { id: 'gate_b2', airportId: 'ap_urbanverse_intl', code: 'B2', terminalName: 'Domestic Terminal', kind: 'domestic', x: -17250, y: 12.15, z: -2475, facingYawRad: 0, taxiHoldX: -17790, taxiHoldZ: -2555 },
      { id: 'gate_c1', airportId: 'ap_urbanverse_intl', code: 'C1', terminalName: 'Air Cargo Apron', kind: 'cargo', x: -17080, y: 12.15, z: -2565, facingYawRad: -Math.PI * 0.5, taxiHoldX: -17790, taxiHoldZ: -2555 },
      { id: 'gate_p1', airportId: 'ap_urbanverse_intl', code: 'P1', terminalName: 'Horizon Executive FBO', kind: 'private_fbo', x: -17110, y: 12.15, z: -2340, facingYawRad: Math.PI, taxiHoldX: -17790, taxiHoldZ: -2190 },
    ],
  },
  {
    id: 'ap_west_horizon',
    icao: 'KWHZ',
    name: 'West Horizon Airfield',
    kind: 'regional_airfield',
    x: -44500,
    y: 18.0,
    z: -3800,
    connectedRailStationId: 'st_west_horizon_airfield',
    connectedRoadLabel: 'West Frontier Regional Highway',
    runways: [
      {
        id: 'rwy_kwhz_09',
        airportId: 'ap_west_horizon',
        designation: '09/27',
        startX: -44820,
        startZ: -3800,
        endX: -44180,
        endZ: -3800,
        elevationY: 18.15,
        widthM: 38,
        lengthM: 640,
        headingRad: Math.PI * 0.5,
        hasILS: true,
      },
    ],
    gates: [
      { id: 'gate_w1', airportId: 'ap_west_horizon', code: 'W1', terminalName: 'West Horizon Regional Hall', kind: 'regional', x: -44560, y: 18.15, z: -3695, facingYawRad: Math.PI, taxiHoldX: -44780, taxiHoldZ: -3740 },
      { id: 'gate_w2', airportId: 'ap_west_horizon', code: 'W2', terminalName: 'Conservation Cargo Hangar', kind: 'cargo', x: -44430, y: 18.15, z: -3695, facingYawRad: Math.PI, taxiHoldX: -44780, taxiHoldZ: -3740 },
    ],
  },
];

export type HelipadCategory = 'airport' | 'hospital' | 'emergency' | 'private';

export interface HelipadDefinition {
  id: string;
  code: string;
  name: string;
  regionName: string;
  category: HelipadCategory;
  x: number;
  y: number;
  z: number;
  radiusM: number;
  charterFareCredits: number;
}

function padY(x: number, z: number, offset = 0.25): number {
  return Math.max(2.0, sampleBiomeAndHeight(x, z).height) + offset;
}

export const ISLAND_HELIPADS: HelipadDefinition[] = [
  { id: 'heli_airport_h1', code: 'H-UVI', name: 'UrbanVerse Airport Helipad H1', regionName: 'Urbanverse International Airport', category: 'airport', x: -17030, y: 12.25, z: -2365, radiusM: 12, charterFareCredits: 45 },
  { id: 'heli_vb_hospital', code: 'H-VBH', name: 'Vice Bay General Hospital Helipad', regionName: 'Vice Bay City', category: 'hospital', x: -48, y: padY(-48, -58, 0.25), z: -58, radiusM: 11, charterFareCredits: 40 },
  { id: 'heli_metrovale_med', code: 'H-MVM', name: 'Metrovale Medical Center Skyport', regionName: 'Metrovale City', category: 'hospital', x: -2240, y: padY(-2240, -5250, 0.25), z: -5250, radiusM: 11, charterFareCredits: 45 },
  { id: 'heli_frostpeak_rescue', code: 'H-FPK', name: 'Frostpeak Alpine Rescue Helipad', regionName: 'Frostpeak Mountains', category: 'emergency', x: -11340, y: padY(-11340, -8840, 0.25), z: -8840, radiusM: 11, charterFareCredits: 65 },
  { id: 'heli_port_coastguard', code: 'H-PCG', name: 'Port Royale Coast Guard Helipad', regionName: 'Port Royale Harbor', category: 'emergency', x: 75, y: 2.8, z: 7420, radiusM: 11, charterFareCredits: 50 },
  { id: 'heli_paradise_private', code: 'H-PBR', name: 'Paradise Beach Resort Private Helipad', regionName: 'Paradise Beach', category: 'private', x: -1480, y: padY(-1480, -7430, 0.25), z: -7430, radiusM: 10, charterFareCredits: 70 },
  { id: 'heli_dreamland_vip', code: 'H-DLM', name: 'Dreamland VIP Skydeck Helipad', regionName: 'Dreamland Entertainment', category: 'private', x: -6515, y: padY(-6515, 4545, 0.25), z: 4545, radiusM: 10, charterFareCredits: 55 },
];

export type FlightRouteKind = 'domestic' | 'regional' | 'international' | 'cargo' | 'helicopter';

export interface FlightRouteDefinition {
  id: string;
  flightNumber: string;
  name: string;
  kind: FlightRouteKind;
  aircraftCategory: AircraftCategory;
  originLabel: string;
  destinationLabel: string;
  originAirportId?: string;
  destinationAirportId?: string;
  originHelipadId?: string;
  destinationHelipadId?: string;
  runwayId?: string;
  gateId?: string;
  cruiseAltitudeM: number;
  waypoints: Array<{ x: number; z: number }>;
}

/**
 * Ensures cruise altitude clears the tallest terrain along any flight corridor by at least 180m.
 */
function ensureTerrainClearedAltitude(
  waypoints: Array<{ x: number; z: number }>,
  requestedAltitudeM: number
): number {
  let maxTerrain = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const h = sampleBiomeAndHeight(x, z).height;
      if (h > maxTerrain) maxTerrain = h;
    }
  }
  return Math.max(requestedAltitudeM, Math.ceil(maxTerrain + 185));
}

const RAW_FLIGHT_ROUTES: Array<Omit<FlightRouteDefinition, 'cruiseAltitudeM'> & { baseAltitudeM: number }> = [
  {
    id: 'flt_uv_intl_east',
    flightNumber: 'UV-101',
    name: 'UrbanVerse Intl → Solaria International Corridor',
    kind: 'international',
    aircraftCategory: 'commercial_passenger',
    originLabel: 'UrbanVerse Intl (KUVI)',
    destinationLabel: 'Solaria Overseas Intl',
    originAirportId: 'ap_urbanverse_intl',
    runwayId: 'rwy_kuvi_09l',
    gateId: 'gate_a1',
    baseAltitudeM: 760,
    waypoints: [
      { x: -17190, z: -2610 },
      { x: -12000, z: -2610 },
      { x: -4500, z: -1800 },
      { x: 4500, z: -1200 },
      { x: 1200, z: 3800 },
      { x: -9500, z: 1200 },
      { x: -20600, z: -2610 },
      { x: -17820, z: -2610 },
    ],
  },
  {
    id: 'flt_uv_intl_north',
    flightNumber: 'UV-204',
    name: 'UrbanVerse Intl → Aurelia Meridian Express',
    kind: 'international',
    aircraftCategory: 'commercial_passenger',
    originLabel: 'UrbanVerse Intl (KUVI)',
    destinationLabel: 'Aurelia Meridian Hub',
    originAirportId: 'ap_urbanverse_intl',
    runwayId: 'rwy_kuvi_09l',
    gateId: 'gate_a2',
    baseAltitudeM: 820,
    waypoints: [
      { x: -17190, z: -2610 },
      { x: -13500, z: -4200 },
      { x: -6500, z: -12000 },
      { x: -18000, z: -21000 },
      { x: -24500, z: -10500 },
      { x: -21000, z: -2610 },
      { x: -17820, z: -2610 },
    ],
  },
  {
    id: 'flt_dom_west_horizon',
    flightNumber: 'IH-310',
    name: 'UrbanVerse Intl ↔ West Horizon Domestic Shuttle',
    kind: 'domestic',
    aircraftCategory: 'regional_passenger',
    originLabel: 'UrbanVerse Intl (KUVI)',
    destinationLabel: 'West Horizon Airfield (KWHZ)',
    originAirportId: 'ap_urbanverse_intl',
    destinationAirportId: 'ap_west_horizon',
    runwayId: 'rwy_kuvi_09r',
    gateId: 'gate_b1',
    baseAltitudeM: 640,
    waypoints: [
      { x: -17190, z: -2135 },
      { x: -14500, z: -800 },
      { x: -24000, z: 2400 },
      { x: -36500, z: 1200 },
      { x: -44500, z: -3800 },
      { x: -34000, z: -7200 },
      { x: -21000, z: -2135 },
      { x: -17820, z: -2135 },
    ],
  },
  {
    id: 'flt_reg_coastal_tour',
    flightNumber: 'IH-412',
    name: 'Southern Beaches & Port Royale Regional Loop',
    kind: 'regional',
    aircraftCategory: 'regional_passenger',
    originLabel: 'UrbanVerse Intl (KUVI)',
    destinationLabel: 'Vice Bay & Silver Sands Aerial Circuit',
    originAirportId: 'ap_urbanverse_intl',
    runwayId: 'rwy_kuvi_09r',
    gateId: 'gate_b2',
    baseAltitudeM: 520,
    waypoints: [
      { x: -17190, z: -2135 },
      { x: -11500, z: 2200 },
      { x: -6600, z: 5400 },
      { x: -100, z: 7400 },
      { x: 400, z: 200 },
      { x: -8500, z: -2800 },
      { x: -20600, z: -2135 },
      { x: -17820, z: -2135 },
    ],
  },
  {
    id: 'flt_private_exec',
    flightNumber: 'N-808UV',
    name: 'Executive FBO Island Charter',
    kind: 'regional',
    aircraftCategory: 'private_jet',
    originLabel: 'Horizon Executive FBO',
    destinationLabel: 'Paradise Beach & Metrovale Executive Corridor',
    originAirportId: 'ap_urbanverse_intl',
    runwayId: 'rwy_kuvi_09r',
    gateId: 'gate_p1',
    baseAltitudeM: 680,
    waypoints: [
      { x: -17190, z: -2135 },
      { x: -9500, z: -5000 },
      { x: -1550, z: -7500 },
      { x: -2400, z: -3000 },
      { x: -12500, z: 1800 },
      { x: -20600, z: -2135 },
      { x: -17820, z: -2135 },
    ],
  },
  {
    id: 'flt_cargo_heavy',
    flightNumber: 'UF-905',
    name: 'Air Cargo Heavy Freight Corridor (KUVI ↔ KWHZ)',
    kind: 'cargo',
    aircraftCategory: 'cargo_freighter',
    originLabel: 'UrbanVerse Air Cargo Apron',
    destinationLabel: 'West Horizon Logistics & Overseas Cargo',
    originAirportId: 'ap_urbanverse_intl',
    destinationAirportId: 'ap_west_horizon',
    runwayId: 'rwy_kuvi_09l',
    gateId: 'gate_c1',
    baseAltitudeM: 740,
    waypoints: [
      { x: -17190, z: -2610 },
      { x: -11000, z: -1200 },
      { x: -2200, z: 7200 },
      { x: -22000, z: 10500 },
      { x: -44500, z: -3800 },
      { x: -28000, z: -6500 },
      { x: -21000, z: -2610 },
      { x: -17820, z: -2610 },
    ],
  },
  {
    id: 'flt_util_patrol',
    flightNumber: 'CA-07',
    name: 'West Horizon Aviation Calibration & Patrol',
    kind: 'domestic',
    aircraftCategory: 'airport_utility',
    originLabel: 'West Horizon Airfield (KWHZ)',
    destinationLabel: 'Clearwater Fjord & Westridge Patrol',
    originAirportId: 'ap_west_horizon',
    runwayId: 'rwy_kwhz_09',
    gateId: 'gate_w1',
    baseAltitudeM: 460,
    waypoints: [
      { x: -44180, z: -3800 },
      { x: -36500, z: -15500 },
      { x: -21400, z: -800 },
      { x: -39500, z: 6500 },
      { x: -46800, z: -3800 },
      { x: -44820, z: -3800 },
    ],
  },
  {
    id: 'flt_heli_city_shuttle',
    flightNumber: 'HL-11',
    name: 'Airport ↔ Vice Bay Hospital ↔ Port Royale Heli Shuttle',
    kind: 'helicopter',
    aircraftCategory: 'helicopter',
    originLabel: 'Airport Helipad H1',
    destinationLabel: 'Vice Bay Hospital & Port Royale Coast Guard',
    originHelipadId: 'heli_airport_h1',
    destinationHelipadId: 'heli_vb_hospital',
    baseAltitudeM: 280,
    waypoints: [
      { x: -17030, z: -2365 },
      { x: -8500, z: -1200 },
      { x: -48, z: -58 },
      { x: 75, z: 7420 },
      { x: -6515, z: 4545 },
      { x: -17030, z: -2365 },
    ],
  },
  {
    id: 'flt_heli_alpine_rescue',
    flightNumber: 'HL-22',
    name: 'Metrovale Medical ↔ Frostpeak Rescue ↔ Paradise Helipad',
    kind: 'helicopter',
    aircraftCategory: 'helicopter',
    originLabel: 'Metrovale Medical Skyport',
    destinationLabel: 'Frostpeak Alpine Rescue',
    originHelipadId: 'heli_metrovale_med',
    destinationHelipadId: 'heli_frostpeak_rescue',
    baseAltitudeM: 640,
    waypoints: [
      { x: -2240, z: -5250 },
      { x: -6400, z: -7200 },
      { x: -11340, z: -8840 },
      { x: -6500, z: -8500 },
      { x: -1480, z: -7430 },
      { x: -2240, z: -5250 },
    ],
  },
];

export const FLIGHT_ROUTES: FlightRouteDefinition[] = RAW_FLIGHT_ROUTES.map((r) => ({
  ...r,
  cruiseAltitudeM: ensureTerrainClearedAltitude(r.waypoints, r.baseAltitudeM),
}));

// ============================================================================
// GROUND SUPPORT VEHICLES (GSE)
// ============================================================================

export type GroundSupportVehicleKind =
  | 'passenger_bus'
  | 'baggage_tractor'
  | 'service_van'
  | 'fuel_tanker'
  | 'catering_truck'
  | 'maintenance_truck'
  | 'fire_rescue_arff'
  | 'pushback_tug';

export interface GroundSupportVehicleState {
  id: string;
  label: string;
  kind: GroundSupportVehicleKind;
  airportId: string;
  colorHex: string;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  speedMs: number;
  loopWaypoints: Array<{ x: number; z: number }>;
  progressDistM: number;
  totalDistanceTraveledM: number;
}

function createInitialGSEFleet(): GroundSupportVehicleState[] {
  const mk = (
    id: string,
    label: string,
    kind: GroundSupportVehicleKind,
    colorHex: string,
    speedMs: number,
    loopWaypoints: Array<{ x: number; z: number }>,
    initialDist: number
  ): GroundSupportVehicleState => ({
    id,
    label,
    kind,
    airportId: 'ap_urbanverse_intl',
    colorHex,
    x: loopWaypoints[0].x,
    y: 12.15,
    z: loopWaypoints[0].z,
    headingRad: 0,
    speedMs,
    loopWaypoints,
    progressDistM: initialDist,
    totalDistanceTraveledM: 0,
  });

  return [
    mk('gse_bus_1', 'Apron Passenger Shuttle Bus', 'passenger_bus', '#0284c7', 7.5, [
      { x: -17600, z: -2450 }, { x: -17220, z: -2450 }, { x: -17220, z: -2340 }, { x: -17600, z: -2340 },
    ], 10),
    mk('gse_bag_1', 'Baggage Tractor & Luggage Train', 'baggage_tractor', '#f59e0b', 6.5, [
      { x: -17560, z: -2490 }, { x: -17120, z: -2490 }, { x: -17120, z: -2410 }, { x: -17560, z: -2410 },
    ], 140),
    mk('gse_fuel_1', 'Jet-A Aviation Fuel Tanker', 'fuel_tanker', '#eab308', 6.0, [
      { x: -17060, z: -2440 }, { x: -17540, z: -2510 }, { x: -17540, z: -2465 }, { x: -17060, z: -2390 },
    ], 80),
    mk('gse_cater_1', 'In-Flight Catering High-Loader', 'catering_truck', '#f8fafc', 5.8, [
      { x: -17480, z: -2460 }, { x: -17240, z: -2460 }, { x: -17240, z: -2395 }, { x: -17480, z: -2395 },
    ], 55),
    mk('gse_maint_1', 'Airframe Maintenance Truck', 'maintenance_truck', '#64748b', 6.8, [
      { x: -17060, z: -2575 }, { x: -17320, z: -2575 }, { x: -17320, z: -2520 }, { x: -17060, z: -2520 },
    ], 45),
    mk('gse_arff_1', 'ARFF Airport Crash Fire Rescue', 'fire_rescue_arff', '#dc2626', 9.2, [
      { x: -17740, z: -2440 }, { x: -17740, z: -2555 }, { x: -17240, z: -2555 }, { x: -17240, z: -2525 }, { x: -17710, z: -2525 },
    ], 120),
    mk('gse_tug_1', 'Wide-Body Pushback Tug', 'pushback_tug', '#fb923c', 4.8, [
      { x: -17580, z: -2495 }, { x: -17485, z: -2495 }, { x: -17485, z: -2515 }, { x: -17580, z: -2515 },
    ], 25),
    mk('gse_van_1', 'ATC & Ramp Service Van', 'service_van', '#38bdf8', 7.2, [
      { x: -17720, z: -2380 }, { x: -17120, z: -2380 }, { x: -17120, z: -2315 }, { x: -17720, z: -2315 },
    ], 210),
  ];
}

// ============================================================================
// AIRCRAFT FLIGHT STATE MACHINE & ATC MANAGER
// ============================================================================

export type AircraftFlightState =
  | 'parked_at_gate'
  | 'pushback'
  | 'taxi_to_runway'
  | 'holding_short'
  | 'takeoff_roll'
  | 'initial_climb'
  | 'cruise'
  | 'approach'
  | 'landing_roll'
  | 'taxi_to_gate'
  | 'helipad_idle'
  | 'vtol_takeoff'
  | 'vtol_landing';

export interface ActiveAircraftState {
  id: string;
  flightNumber: string;
  routeId: string;
  category: AircraftCategory;
  state: AircraftFlightState;
  stateProgress: number; // 0..1 within current discrete phase
  waypointIndex: number;
  segmentProgress: number;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  pitchRad: number;
  rollRad: number;
  speedKmh: number;
  gearDeployed: boolean;
  rotorAngleRad: number;
  assignedRunwayId: string | null;
  assignedGateId: string | null;
  passengersOnBoard: number;
  cargoTonsOnBoard: number;
}

export class AviationATCManager {
  private aircraft: ActiveAircraftState[] = [];
  private gseVehicles: GroundSupportVehicleState[] = [];
  private runwayLocks = new Map<string, string>(); // runwayId -> aircraftId
  private completedFlights = 0;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.runwayLocks.clear();
    this.completedFlights = 0;
    this.gseVehicles = createInitialGSEFleet();

    this.aircraft = FLIGHT_ROUTES.map((route, idx) => {
      const spec = AIRCRAFT_CATEGORIES[route.aircraftCategory];
      const startWp = route.waypoints[0];
      if (spec.isVTOL) {
        const pad = ISLAND_HELIPADS.find((h) => h.id === route.originHelipadId) ?? ISLAND_HELIPADS[0];
        const initialInCruise = idx % 2 === 1;
        return {
          id: `ac_${route.id}`,
          flightNumber: route.flightNumber,
          routeId: route.id,
          category: route.aircraftCategory,
          state: initialInCruise ? 'cruise' : 'vtol_takeoff',
          stateProgress: initialInCruise ? 0.35 : 0.2,
          waypointIndex: initialInCruise ? 1 : 0,
          segmentProgress: initialInCruise ? 0.4 : 0,
          x: initialInCruise ? route.waypoints[1].x : pad.x,
          y: initialInCruise ? route.cruiseAltitudeM : pad.y + 8,
          z: initialInCruise ? route.waypoints[1].z : pad.z,
          headingRad: 0,
          pitchRad: 0,
          rollRad: 0,
          speedKmh: initialInCruise ? spec.cruiseSpeedKmh : 18,
          gearDeployed: !initialInCruise,
          rotorAngleRad: 0,
          assignedRunwayId: null,
          assignedGateId: pad.id,
          passengersOnBoard: Math.max(2, Math.round(spec.passengerCapacity * 0.65)),
          cargoTonsOnBoard: spec.cargoCapacityTons * 0.5,
        };
      }

      const gate = this.findGate(route.gateId);
      const staggerMode = idx % 3;
      const startState: AircraftFlightState =
        staggerMode === 0 ? 'cruise' : staggerMode === 1 ? 'taxi_to_runway' : 'parked_at_gate';
      const wpIdx = startState === 'cruise' ? Math.min(2, route.waypoints.length - 2) : 0;
      const px = startState === 'cruise' ? route.waypoints[wpIdx].x : gate?.x ?? startWp.x;
      const pz = startState === 'cruise' ? route.waypoints[wpIdx].z : gate?.z ?? startWp.z;
      const py = startState === 'cruise' ? route.cruiseAltitudeM : gate?.y ?? 12.15;

      return {
        id: `ac_${route.id}`,
        flightNumber: route.flightNumber,
        routeId: route.id,
        category: route.aircraftCategory,
        state: startState,
        stateProgress: staggerMode === 2 ? 0.55 : 0.25,
        waypointIndex: wpIdx,
        segmentProgress: startState === 'cruise' ? 0.25 : 0,
        x: px,
        y: py,
        z: pz,
        headingRad: gate?.facingYawRad ?? Math.PI * 0.5,
        pitchRad: 0,
        rollRad: 0,
        speedKmh: startState === 'cruise' ? spec.cruiseSpeedKmh : startState === 'taxi_to_runway' ? spec.taxiSpeedKmh : 0,
        gearDeployed: startState !== 'cruise',
        rotorAngleRad: 0,
        assignedRunwayId: route.runwayId ?? null,
        assignedGateId: route.gateId ?? null,
        passengersOnBoard: Math.round(spec.passengerCapacity * 0.78),
        cargoTonsOnBoard: Math.round(spec.cargoCapacityTons * 0.7),
      };
    });
  }

  private findRunway(runwayId?: string | null): RunwayDefinition | undefined {
    if (!runwayId) return undefined;
    for (const ap of ISLAND_AIRPORTS) {
      const r = ap.runways.find((rw) => rw.id === runwayId);
      if (r) return r;
    }
    return undefined;
  }

  private findGate(gateId?: string | null): AirportGateDefinition | undefined {
    if (!gateId) return undefined;
    for (const ap of ISLAND_AIRPORTS) {
      const g = ap.gates.find((gt) => gt.id === gateId);
      if (g) return g;
    }
    return undefined;
  }

  private tryAcquireRunway(runwayId: string, aircraftId: string): boolean {
    const holder = this.runwayLocks.get(runwayId);
    if (!holder || holder === aircraftId) {
      this.runwayLocks.set(runwayId, aircraftId);
      return true;
    }
    return false;
  }

  private releaseRunway(runwayId: string | null, aircraftId: string): void {
    if (!runwayId) return;
    if (this.runwayLocks.get(runwayId) === aircraftId) {
      this.runwayLocks.delete(runwayId);
    }
  }

  public step(dtSec: number, gameHour = 12): void {
    const dt = Math.max(0.001, Math.min(0.25, dtSec));
    const isNight = gameHour >= 23 || gameHour < 5;
    const tempo = isNight ? 0.8 : 1.0;

    for (const ac of this.aircraft) {
      const route = FLIGHT_ROUTES.find((r) => r.id === ac.routeId);
      if (!route) continue;
      const spec = AIRCRAFT_CATEGORIES[ac.category];

      if (spec.isVTOL) {
        this.stepHelicopter(ac, route, spec, dt * tempo);
      } else {
        this.stepFixedWing(ac, route, spec, dt * tempo);
      }
    }

    this.stepGroundSupportVehicles(dt);
  }

  private stepHelicopter(
    ac: ActiveAircraftState,
    route: FlightRouteDefinition,
    spec: AircraftCategorySpec,
    dt: number
  ): void {
    const pad = ISLAND_HELIPADS.find((h) => h.id === route.originHelipadId) ?? ISLAND_HELIPADS[0];
    ac.rotorAngleRad = (ac.rotorAngleRad + dt * (ac.state === 'helipad_idle' ? 6 : 26)) % (Math.PI * 2);

    if (ac.state === 'helipad_idle') {
      ac.x = pad.x;
      ac.y = pad.y;
      ac.z = pad.z;
      ac.speedKmh = 0;
      ac.pitchRad = 0;
      ac.rollRad = 0;
      ac.gearDeployed = true;
      ac.stateProgress += dt / 8.0;
      if (ac.stateProgress >= 1) {
        ac.state = 'vtol_takeoff';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'vtol_takeoff') {
      ac.stateProgress += dt / 7.5;
      const t = Math.min(1, ac.stateProgress);
      ac.x = pad.x;
      ac.z = pad.z;
      ac.y = pad.y + (route.cruiseAltitudeM - pad.y) * t;
      ac.speedKmh = 45 * t;
      ac.pitchRad = -0.06 * t;
      ac.gearDeployed = t < 0.5;
      if (ac.stateProgress >= 1) {
        ac.state = 'cruise';
        ac.waypointIndex = 0;
        ac.segmentProgress = 0;
      }
      return;
    }

    if (ac.state === 'cruise') {
      const a = route.waypoints[ac.waypointIndex];
      const b = route.waypoints[(ac.waypointIndex + 1) % route.waypoints.length];
      const segLen = Math.max(10, Math.hypot(b.x - a.x, b.z - a.z));
      const speedMs = (spec.cruiseSpeedKmh / 3.6) * 0.55;
      ac.segmentProgress += (speedMs * dt) / segLen;
      ac.speedKmh = spec.cruiseSpeedKmh;
      ac.headingRad = Math.atan2(b.x - a.x, b.z - a.z);
      ac.pitchRad = -0.07;
      ac.rollRad = 0;
      ac.gearDeployed = false;

      if (ac.segmentProgress >= 1) {
        ac.segmentProgress = 0;
        ac.waypointIndex++;
        if (ac.waypointIndex >= route.waypoints.length - 1) {
          ac.state = 'vtol_landing';
          ac.stateProgress = 0;
          ac.waypointIndex = 0;
          return;
        }
      }
      const p0 = route.waypoints[ac.waypointIndex];
      const p1 = route.waypoints[ac.waypointIndex + 1];
      ac.x = p0.x + (p1.x - p0.x) * ac.segmentProgress;
      ac.z = p0.z + (p1.z - p0.z) * ac.segmentProgress;
      const groundH = sampleBiomeAndHeight(ac.x, ac.z).height;
      ac.y = Math.max(route.cruiseAltitudeM, groundH + 145);
      return;
    }

    if (ac.state === 'vtol_landing') {
      ac.stateProgress += dt / 7.5;
      const t = Math.min(1, ac.stateProgress);
      ac.x = pad.x;
      ac.z = pad.z;
      ac.y = route.cruiseAltitudeM + (pad.y - route.cruiseAltitudeM) * t;
      ac.speedKmh = 35 * (1 - t);
      ac.pitchRad = 0.04 * (1 - t);
      ac.gearDeployed = true;
      if (ac.stateProgress >= 1) {
        ac.state = 'helipad_idle';
        ac.stateProgress = 0;
        this.completedFlights++;
      }
    }
  }

  private stepFixedWing(
    ac: ActiveAircraftState,
    route: FlightRouteDefinition,
    spec: AircraftCategorySpec,
    dt: number
  ): void {
    const rwy = this.findRunway(route.runwayId) ?? ISLAND_AIRPORTS[0].runways[0];
    const gate = this.findGate(route.gateId) ?? ISLAND_AIRPORTS[0].gates[0];

    if (ac.state === 'parked_at_gate') {
      ac.x = gate.x;
      ac.y = gate.y;
      ac.z = gate.z;
      ac.headingRad = gate.facingYawRad;
      ac.pitchRad = 0;
      ac.rollRad = 0;
      ac.speedKmh = 0;
      ac.gearDeployed = true;
      ac.stateProgress += dt / 10.0;
      if (ac.stateProgress >= 1) {
        ac.state = 'pushback';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'pushback') {
      ac.stateProgress += dt / 5.0;
      const t = Math.min(1, ac.stateProgress);
      ac.x = gate.x;
      ac.z = gate.z - 22 * t;
      ac.y = gate.y;
      ac.speedKmh = 8;
      ac.gearDeployed = true;
      if (ac.stateProgress >= 1) {
        ac.state = 'taxi_to_runway';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'taxi_to_runway') {
      ac.stateProgress += dt / 12.0;
      const t = Math.min(1, ac.stateProgress);
      const sx = gate.x;
      const sz = gate.z - 22;
      ac.x = sx + (gate.taxiHoldX - sx) * t;
      ac.z = sz + (gate.taxiHoldZ - sz) * t;
      ac.y = rwy.elevationY;
      ac.headingRad = Math.atan2(gate.taxiHoldX - sx, gate.taxiHoldZ - sz);
      ac.speedKmh = spec.taxiSpeedKmh;
      ac.gearDeployed = true;
      if (ac.stateProgress >= 1) {
        ac.state = 'holding_short';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'holding_short') {
      ac.x = gate.taxiHoldX;
      ac.z = gate.taxiHoldZ;
      ac.y = rwy.elevationY;
      ac.headingRad = rwy.headingRad;
      ac.speedKmh = 0;
      ac.gearDeployed = true;
      if (this.tryAcquireRunway(rwy.id, ac.id)) {
        ac.state = 'takeoff_roll';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'takeoff_roll') {
      ac.stateProgress += dt / 9.5;
      const t = Math.min(1, ac.stateProgress);
      const accelT = t * t;
      ac.x = rwy.startX + (rwy.endX - rwy.startX) * accelT;
      ac.z = rwy.startZ + (rwy.endZ - rwy.startZ) * accelT;
      ac.y = rwy.elevationY + (t > 0.78 ? ((t - 0.78) / 0.22) * 18 : 0);
      ac.headingRad = rwy.headingRad;
      ac.pitchRad = t > 0.72 ? ((t - 0.72) / 0.28) * 0.22 : 0;
      ac.speedKmh = spec.takeoffSpeedKmh * t;
      ac.gearDeployed = true;
      if (ac.stateProgress >= 1) {
        this.releaseRunway(rwy.id, ac.id);
        ac.state = 'initial_climb';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'initial_climb') {
      ac.stateProgress += dt / 11.0;
      const t = Math.min(1, ac.stateProgress);
      const p0 = route.waypoints[0];
      const p1 = route.waypoints[1];
      ac.x = p0.x + (p1.x - p0.x) * t;
      ac.z = p0.z + (p1.z - p0.z) * t;
      ac.y = rwy.elevationY + 18 + (route.cruiseAltitudeM - (rwy.elevationY + 18)) * t;
      ac.headingRad = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      ac.pitchRad = 0.16 * (1 - t * 0.7);
      ac.speedKmh = spec.takeoffSpeedKmh + (spec.cruiseSpeedKmh - spec.takeoffSpeedKmh) * t;
      ac.gearDeployed = t < 0.25;
      if (ac.stateProgress >= 1) {
        ac.state = 'cruise';
        ac.waypointIndex = 1;
        ac.segmentProgress = 0;
      }
      return;
    }

    if (ac.state === 'cruise') {
      const a = route.waypoints[ac.waypointIndex];
      const b = route.waypoints[ac.waypointIndex + 1];
      const segLen = Math.max(50, Math.hypot(b.x - a.x, b.z - a.z));
      const speedMs = (spec.cruiseSpeedKmh / 3.6) * 0.45;
      ac.segmentProgress += (speedMs * dt) / segLen;
      ac.speedKmh = spec.cruiseSpeedKmh;
      ac.headingRad = Math.atan2(b.x - a.x, b.z - a.z);
      ac.pitchRad = 0;
      ac.rollRad = 0;
      ac.gearDeployed = false;

      if (ac.segmentProgress >= 1) {
        ac.segmentProgress = 0;
        ac.waypointIndex++;
        if (ac.waypointIndex >= route.waypoints.length - 2) {
          ac.state = 'approach';
          ac.stateProgress = 0;
          return;
        }
      }
      const p0 = route.waypoints[ac.waypointIndex];
      const p1 = route.waypoints[ac.waypointIndex + 1];
      ac.x = p0.x + (p1.x - p0.x) * ac.segmentProgress;
      ac.z = p0.z + (p1.z - p0.z) * ac.segmentProgress;
      const terrainH = sampleBiomeAndHeight(ac.x, ac.z).height;
      ac.y = Math.max(route.cruiseAltitudeM, terrainH + 180);
      return;
    }

    if (ac.state === 'approach') {
      // Wait for ATC landing clearance on final segment
      if (ac.stateProgress > 0.75 && !this.tryAcquireRunway(rwy.id, ac.id)) {
        // Holding pattern orbit before touchdown
        ac.headingRad += dt * 0.35;
        return;
      }
      ac.stateProgress += dt / 12.0;
      const t = Math.min(1, ac.stateProgress);
      const apStart = route.waypoints[route.waypoints.length - 2];
      ac.x = apStart.x + (rwy.startX - apStart.x) * t;
      ac.z = apStart.z + (rwy.startZ - apStart.z) * t;
      ac.y = route.cruiseAltitudeM + (rwy.elevationY + 2 - route.cruiseAltitudeM) * t;
      ac.headingRad = Math.atan2(rwy.startX - apStart.x, rwy.startZ - apStart.z);
      ac.pitchRad = -0.09;
      ac.speedKmh = spec.cruiseSpeedKmh * (1 - 0.65 * t);
      ac.gearDeployed = t > 0.4;
      if (ac.stateProgress >= 1) {
        ac.state = 'landing_roll';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'landing_roll') {
      ac.stateProgress += dt / 8.5;
      const t = Math.min(1, ac.stateProgress);
      const decelT = 1 - (1 - t) * (1 - t);
      ac.x = rwy.startX + (rwy.endX - rwy.startX) * decelT;
      ac.z = rwy.startZ + (rwy.endZ - rwy.startZ) * decelT;
      ac.y = rwy.elevationY;
      ac.headingRad = rwy.headingRad;
      ac.pitchRad = 0;
      ac.speedKmh = spec.takeoffSpeedKmh * 0.85 * (1 - t) + spec.taxiSpeedKmh * t;
      ac.gearDeployed = true;
      if (ac.stateProgress >= 1) {
        this.releaseRunway(rwy.id, ac.id);
        ac.state = 'taxi_to_gate';
        ac.stateProgress = 0;
      }
      return;
    }

    if (ac.state === 'taxi_to_gate') {
      ac.stateProgress += dt / 11.0;
      const t = Math.min(1, ac.stateProgress);
      ac.x = rwy.endX + (gate.x - rwy.endX) * t;
      ac.z = rwy.endZ + (gate.z - rwy.endZ) * t;
      ac.y = gate.y;
      ac.headingRad = Math.atan2(gate.x - rwy.endX, gate.z - rwy.endZ);
      ac.speedKmh = spec.taxiSpeedKmh;
      ac.gearDeployed = true;
      if (ac.stateProgress >= 1) {
        ac.state = 'parked_at_gate';
        ac.stateProgress = 0;
        this.completedFlights++;
      }
    }
  }

  private stepGroundSupportVehicles(dt: number): void {
    for (const v of this.gseVehicles) {
      const pts = v.loopWaypoints;
      let totalLen = 0;
      const segLens: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const l = Math.max(1, Math.hypot(b.x - a.x, b.z - a.z));
        segLens.push(l);
        totalLen += l;
      }
      v.totalDistanceTraveledM += v.speedMs * dt;
      v.progressDistM = (v.progressDistM + v.speedMs * dt) % totalLen;

      let acc = 0;
      for (let i = 0; i < pts.length; i++) {
        if (v.progressDistM <= acc + segLens[i]) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          const t = (v.progressDistM - acc) / segLens[i];
          v.x = a.x + (b.x - a.x) * t;
          v.z = a.z + (b.z - a.z) * t;
          v.headingRad = Math.atan2(b.x - a.x, b.z - a.z);
          break;
        }
        acc += segLens[i];
      }
    }
  }

  public getAircraft(): readonly ActiveAircraftState[] {
    return this.aircraft;
  }

  public getGroundSupportVehicles(): readonly GroundSupportVehicleState[] {
    return this.gseVehicles;
  }

  public getRunwayOccupancy(): Record<string, string | null> {
    const out: Record<string, string | null> = {};
    for (const ap of ISLAND_AIRPORTS) {
      for (const rw of ap.runways) {
        out[rw.id] = this.runwayLocks.get(rw.id) ?? null;
      }
    }
    return out;
  }

  public getMetrics(): {
    activeAircraftCount: number;
    airborneCount: number;
    groundSupportCount: number;
    completedFlights: number;
  } {
    const airborneStates = new Set<AircraftFlightState>(['initial_climb', 'cruise', 'approach', 'vtol_takeoff', 'vtol_landing']);
    let airborneCount = 0;
    for (const ac of this.aircraft) {
      if (airborneStates.has(ac.state)) airborneCount++;
    }
    return {
      activeAircraftCount: this.aircraft.length,
      airborneCount,
      groundSupportCount: this.gseVehicles.length,
      completedFlights: this.completedFlights,
    };
  }
}

// ============================================================================
// AVIATION INTERACTABLES (CHECK-IN, DOMESTIC FLIGHTS, HELICOPTER CHARTERS, ATC)
// ============================================================================

export interface AviationInteractionResult {
  message: string;
  creditDelta: number;
  teleportTarget?: { x: number; y: number; z: number };
}

interface AviationInteractableMeta {
  kind: 'flight_transit' | 'heli_charter' | 'cargo_dispatch' | 'atc_briefing';
  targetPos?: { x: number; y: number; z: number };
  destinationName: string;
  creditDelta: number;
}

const AVIATION_META = new Map<string, AviationInteractableMeta>();

function buildAviationInteractables(): ViceBayInteractable[] {
  const list: ViceBayInteractable[] = [];
  const add = (
    id: string,
    buildingId: string,
    buildingName: string,
    type: ViceBayInteractable['type'],
    label: string,
    promptAction: string,
    x: number,
    y: number,
    z: number,
    meta: AviationInteractableMeta
  ) => {
    AVIATION_META.set(id, meta);
    list.push({
      id,
      buildingId,
      buildingName,
      type,
      label,
      promptAction,
      x,
      y,
      z,
      radius: 11,
      creditDelta: meta.creditDelta,
      targetPos: meta.targetPos,
      detailText: label,
    });
  };

  // Domestic Flight Desk: UrbanVerse Intl -> West Horizon Airfield
  add(
    'int_air_flight_uv_to_wh',
    'ap_urbanverse_intl',
    'UrbanVerse Domestic Check-In & Boarding Desk',
    'bus_stop',
    'Board Flight IH-310 to West Horizon Airfield',
    'Board Domestic Flight to West Horizon (-$65)',
    -17315,
    12.0,
    -2395,
    {
      kind: 'flight_transit',
      destinationName: 'West Horizon Airfield (KWHZ)',
      creditDelta: -65,
      targetPos: { x: -44545, y: 18.5, z: -3685 },
    }
  );

  // Return Domestic Flight Desk: West Horizon Airfield -> UrbanVerse Intl
  add(
    'int_air_flight_wh_to_uv',
    'ap_west_horizon',
    'West Horizon Airfield Boarding Gate W1',
    'bus_stop',
    'Board Flight IH-311 to UrbanVerse International Airport',
    'Board Flight to UrbanVerse Airport (-$65)',
    -44555,
    18.0,
    -3685,
    {
      kind: 'flight_transit',
      destinationName: 'UrbanVerse International Airport (KUVI)',
      creditDelta: -65,
      targetPos: { x: -17325, y: 12.5, z: -2385 },
    }
  );

  // Air Cargo Manifest Dispatch
  add(
    'int_air_cargo_dispatch',
    'ap_dist_cargo_hangars',
    'UrbanVerse Air Cargo Logistics Console',
    'service_desk',
    'Clear Heavy Freighter Manifest UF-905',
    'Dispatch Air Cargo Freighter (+$120)',
    -17070,
    12.0,
    -2540,
    {
      kind: 'cargo_dispatch',
      destinationName: 'West Horizon Air Cargo Ramp',
      creditDelta: 120,
    }
  );

  // Helicopter Charter Ring across all 7 helipads
  for (let i = 0; i < ISLAND_HELIPADS.length; i++) {
    const fromPad = ISLAND_HELIPADS[i];
    const toPad = ISLAND_HELIPADS[(i + 1) % ISLAND_HELIPADS.length];
    add(
      `int_air_heli_${fromPad.id}`,
      fromPad.id,
      fromPad.name,
      'bus_stop',
      `SkyLink Helicopter Charter → ${toPad.name}`,
      `Fly Helicopter to ${toPad.regionName} (-$${fromPad.charterFareCredits})`,
      fromPad.x + 8,
      fromPad.y,
      fromPad.z + 8,
      {
        kind: 'heli_charter',
        destinationName: `${toPad.name} (${toPad.regionName})`,
        creditDelta: -fromPad.charterFareCredits,
        targetPos: { x: toPad.x + 11, y: toPad.y + 0.5, z: toPad.z + 11 },
      }
    );
  }

  return list;
}

export const AVIATION_INTERACTABLES: ViceBayInteractable[] = buildAviationInteractables();

export function executeAviationInteraction(interactableId: string): AviationInteractionResult | null {
  const meta = AVIATION_META.get(interactableId);
  if (!meta) return null;
  if (meta.kind === 'cargo_dispatch') {
    return {
      message: `ATC & Cargo Operations: Flight UF-905 cleared for heavy freighter pushback (+$${meta.creditDelta}).`,
      creditDelta: meta.creditDelta,
    };
  }
  return {
    message:
      meta.kind === 'heli_charter'
        ? `SkyLink Helicopter touched down safely at ${meta.destinationName} (-$${Math.abs(meta.creditDelta)}).`
        : `Flight arrived safely at ${meta.destinationName} (-$${Math.abs(meta.creditDelta)}).`,
    creditDelta: meta.creditDelta,
    teleportTarget: meta.targetPos,
  };
}

// ============================================================================
// SELF-AUDIT
// ============================================================================

export interface AviationNetworkAudit {
  airportCount: number;
  runwayCount: number;
  gateCount: number;
  helipadCount: number;
  helipadCategoriesCovered: HelipadCategory[];
  aircraftCategoriesCovered: AircraftCategory[];
  flightRouteCount: number;
  groundSupportCount: number;
  allRoutesTerrainCleared: boolean;
}

export function auditAviationNetwork(): AviationNetworkAudit {
  let runwayCount = 0;
  let gateCount = 0;
  for (const ap of ISLAND_AIRPORTS) {
    runwayCount += ap.runways.length;
    gateCount += ap.gates.length;
  }

  let allCleared = true;
  for (const route of FLIGHT_ROUTES) {
    for (const wp of route.waypoints) {
      const h = sampleBiomeAndHeight(wp.x, wp.z).height;
      if (route.cruiseAltitudeM < h + 120) {
        allCleared = false;
        break;
      }
    }
  }

  return {
    airportCount: ISLAND_AIRPORTS.length,
    runwayCount,
    gateCount,
    helipadCount: ISLAND_HELIPADS.length,
    helipadCategoriesCovered: Array.from(new Set(ISLAND_HELIPADS.map((h) => h.category))),
    aircraftCategoriesCovered: Array.from(new Set(FLIGHT_ROUTES.map((r) => r.aircraftCategory))),
    flightRouteCount: FLIGHT_ROUTES.length,
    groundSupportCount: createInitialGSEFleet().length,
    allRoutesTerrainCleared: allCleared,
  };
}
