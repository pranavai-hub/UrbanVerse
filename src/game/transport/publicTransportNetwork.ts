import { Vector3Tuple } from '../../types/game';
import { groundHeightAt } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { ISLAND_SETTLEMENTS } from '../world/islandGeography';
import { RAILWAY_STATIONS, computeRailJourney } from './railwayMetroNetwork';
import { ISLAND_AIRPORTS } from './aviationNetwork';
import { ISLAND_MARINE_FACILITIES, computeMarineRoute } from './marineNetwork';

// ============================================================================
// PHASE 34 — COMPLETE PUBLIC TRANSPORTATION NETWORK
// Unifies city buses, intercity coaches, airport shuttles, taxis, terminals,
// schedules, NPC passenger lifecycles, and multi-modal rail/ferry/air hubs.
// ============================================================================

export type BusVehicleCategory =
  | 'city_bus'
  | 'local_bus'
  | 'electric_bus'
  | 'mini_bus'
  | 'suburban_bus'
  | 'accessible_bus'
  | 'intercity_coach'
  | 'regional_bus'
  | 'express_bus'
  | 'airport_shuttle'
  | 'tourist_coach';

export type BusStopFacilityType =
  | 'roadside_stop'
  | 'covered_shelter'
  | 'urban_stop'
  | 'intercity_station'
  | 'major_terminal';

export type TaxiServiceCategory = 'city_taxi' | 'airport_taxi' | 'regional_taxi';

export interface PublicBusStop {
  id: string;
  name: string;
  settlementId: string;
  district: string;
  facilityType: BusStopFacilityType;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  hasShelter: boolean;
  hasBenches: boolean;
  hasLighting: boolean;
  hasRouteDisplay: boolean;
  hasTicketCounter: boolean;
  hasParkingArea: boolean;
  wheelchairAccessible: boolean;
  servedRouteIds: string[];
  linkedRailStationId?: string;
  linkedMarineFacilityId?: string;
  linkedAirportId?: string;
  linkedTaxiStandId?: string;
}

export interface PublicBusRoute {
  id: string;
  code: string;
  name: string;
  scope: 'city' | 'intercity';
  busCategory: BusVehicleCategory;
  colorHex: string;
  colorNum: number;
  accentHex: number;
  originStopId: string;
  destinationStopId: string;
  stopIds: string[];
  circular: boolean;
  fareCredits: number;
  cruiseSpeedMps: number;
  stopDwellSeconds: number;
  peakHeadwayMin: number;
  dayHeadwayMin: number;
  nightHeadwayMin: number;
  operatingHoursLabel: string;
  isNightServiceAvailable: boolean;
  wheelchairAccessible: boolean;
  vehicleCount: number;
}

export interface PublicBusScheduleSnapshot {
  routeId: string;
  routeCode: string;
  stopId: string;
  headwayMinutes: number;
  nextDepartureMinutes: number;
  estimatedArrivalMinutes: number;
  periodLabel: 'Peak Commute' | 'Daytime Regular' | 'Evening Service' | 'Night Owl';
  operating: boolean;
  dwellSeconds: number;
  fareCredits: number;
}

export interface TaxiStandDefinition {
  id: string;
  name: string;
  settlementId: string;
  district: string;
  serviceCategory: TaxiServiceCategory;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  bayCount: number;
  baseFareCredits: number;
  perKmCredits: number;
  airportSurchargeCredits: number;
  linkedBusStopId?: string;
  linkedRailStationId?: string;
  linkedMarineFacilityId?: string;
  linkedAirportId?: string;
}

export interface TaxiFareQuote {
  fromStandId?: string;
  serviceCategory: TaxiServiceCategory;
  distanceKm: number;
  baseFare: number;
  distanceCharge: number;
  surcharge: number;
  nightMultiplier: number;
  totalCredits: number;
  estimatedMinutes: number;
}

export interface TransportInterchangeHub {
  id: string;
  name: string;
  settlementId: string;
  x: number;
  z: number;
  modes: Array<'bus' | 'taxi' | 'metro' | 'rail' | 'ferry' | 'airport'>;
  busStopIds: string[];
  taxiStandId?: string;
  railStationId?: string;
  marineFacilityId?: string;
  airportId?: string;
}

export type MultiModalLegMode =
  | 'walk'
  | 'city_bus'
  | 'intercity_bus'
  | 'taxi'
  | 'metro'
  | 'rail'
  | 'ferry';

export interface MultiModalJourneyLeg {
  mode: MultiModalLegMode;
  routeCode?: string;
  routeName: string;
  fromLabel: string;
  toLabel: string;
  fromPos: Vector3Tuple;
  toPos: Vector3Tuple;
  distanceMeters: number;
  durationMinutes: number;
  fareCredits: number;
  waitMinutes: number;
}

export interface MultiModalJourneyPlan {
  valid: boolean;
  summary: string;
  totalDistanceMeters: number;
  totalDurationMinutes: number;
  totalFareCredits: number;
  transferCount: number;
  interchangeNames: string[];
  legs: MultiModalJourneyLeg[];
}

export interface ActiveBusVehicleState {
  id: string;
  routeId: string;
  routeCode: string;
  busCategory: BusVehicleCategory;
  colorNum: number;
  accentHex: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  speedMps: number;
  phase: 'en_route' | 'approaching_stop' | 'boarding' | 'departing';
  doorsOpen: boolean;
  dwellTimerSec: number;
  currentStopIndex: number;
  nextStopId: string;
  distanceAlongRouteM: number;
  direction: 1 | -1;
  passengerCount: number;
  capacity: number;
  stopsCompleted: number;
  lodTier: 'near' | 'medium' | 'far';
}

export interface ActiveTaxiVehicleState {
  id: string;
  driverName: string;
  serviceCategory: TaxiServiceCategory;
  homeStandId: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  speedMps: number;
  status: 'waiting_at_stand' | 'cruising' | 'en_route_pickup' | 'carrying_passenger';
  destinationLabel: string;
  targetX: number;
  targetZ: number;
  occupied: boolean;
  fareMeterCredits: number;
  waypointIndex: number;
  waypoints: Vector3Tuple[];
  lodTier: 'near' | 'medium' | 'far';
}

export type NpcPassengerLifecycleState =
  | 'walking_to_stop'
  | 'waiting'
  | 'boarding'
  | 'riding'
  | 'transferring'
  | 'alighting';

export interface NpcTransitPassengerState {
  id: string;
  name: string;
  state: NpcPassengerLifecycleState;
  originStopId: string;
  destinationStopId: string;
  assignedRouteId: string;
  assignedBusId: string | null;
  x: number;
  y: number;
  z: number;
  heading: number;
  waitSeconds: number;
  lodTier: 'near' | 'medium' | 'far';
}

export interface PublicTransportInteractable {
  id: string;
  buildingId: string;
  buildingName: string;
  type: 'bus_stop' | 'service_desk';
  kind: 'bus_stop' | 'bus_terminal' | 'taxi_stand';
  label: string;
  promptAction: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  stopId?: string;
  taxiStandId?: string;
  targetPos?: Vector3Tuple;
  creditDelta?: number;
  detailText: string;
  serviceMessage: string;
}

function makeStop(
  spec: Omit<PublicBusStop, 'y' | 'servedRouteIds'> & { servedRouteIds?: string[] }
): PublicBusStop {
  return {
    ...spec,
    y: Number(groundHeightAt(spec.x, spec.z).toFixed(2)),
    servedRouteIds: spec.servedRouteIds ?? [],
  };
}

// ============================================================================
// 1. ISLAND-WIDE BUS STOPS & MAJOR TERMINALS (ALL 17 LOCATIONS + HUB LINKS)
// ============================================================================

const RAW_BUS_STOPS: PublicBusStop[] = [
  // Vice Bay (Preserves & upgrades all 8 existing Vice Bay stops + Central Intermodal Terminal)
  makeStop({
    id: 'bus_stop_ocean_central',
    name: 'Vice Bay Central Bus & Metro Terminal',
    settlementId: 'vice_bay_city',
    district: 'Ocean Drive Promenade',
    facilityType: 'major_terminal',
    x: 12.2,
    z: -18,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_vice_bay_central',
    linkedTaxiStandId: 'taxi_stand_vb_central',
  }),
  makeStop({
    id: 'bus_stop_hospital_north',
    name: 'Vice Bay General Hospital & Civic North',
    settlementId: 'vice_bay_city',
    district: 'North Civic Quarter',
    facilityType: 'urban_stop',
    x: -10.5,
    z: -55,
    headingRad: Math.PI,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_vb_metro_financial',
  }),
  makeStop({
    id: 'bus_stop_marina_waterfront',
    name: 'Vice Bay Marina & Ferry Waterfront Stop',
    settlementId: 'vice_bay_city',
    district: 'Vice Bay Beach & Marina Pier',
    facilityType: 'urban_stop',
    x: 42,
    z: 8,
    headingRad: Math.PI / 2,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
    linkedMarineFacilityId: 'mar_vice_bay_yacht_ferry',
    linkedTaxiStandId: 'taxi_stand_vb_marina',
  }),
  makeStop({
    id: 'bus_stop_harbour_south',
    name: 'South Harbour, Bank & Fire Station Stop',
    settlementId: 'vice_bay_city',
    district: 'Financial District',
    facilityType: 'covered_shelter',
    x: -10.5,
    z: 58,
    headingRad: Math.PI,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),
  makeStop({
    id: 'bus_stop_civic_city_hall',
    name: 'City Hall & Harbour Customs Stop',
    settlementId: 'vice_bay_city',
    district: 'Government & Civic District',
    facilityType: 'urban_stop',
    x: 10.5,
    z: 104,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_vb_metro_marina',
  }),
  makeStop({
    id: 'bus_stop_entertainment_south',
    name: 'Starlight Theater & Bistro Plaza Stop',
    settlementId: 'vice_bay_city',
    district: 'Entertainment District',
    facilityType: 'covered_shelter',
    x: -10.5,
    z: 136,
    headingRad: Math.PI,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),
  makeStop({
    id: 'bus_stop_retail_west',
    name: 'Coral Galleria & Shopping District Stop',
    settlementId: 'vice_bay_city',
    district: 'Shopping & Retail District',
    facilityType: 'urban_stop',
    x: -50.5,
    z: 20,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: true,
    wheelchairAccessible: true,
  }),
  makeStop({
    id: 'bus_stop_tech_west',
    name: 'West Route 1 & Tech Corridor Stop',
    settlementId: 'vice_bay_city',
    district: 'Technology & Office District',
    facilityType: 'covered_shelter',
    x: -50.5,
    z: -42,
    headingRad: Math.PI,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_vb_metro_financial',
  }),

  // Metrovale City
  makeStop({
    id: 'bus_term_metrovale_grand',
    name: 'Metrovale Grand Intermodal Bus Terminal',
    settlementId: 'metrovale_city',
    district: 'Sovereign Financial District',
    facilityType: 'major_terminal',
    x: -2286,
    z: -5440,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_metrovale_grand',
    linkedTaxiStandId: 'taxi_stand_metrovale_grand',
  }),
  makeStop({
    id: 'bus_stop_metrovale_tech',
    name: 'Metrovale Polytechnic & Tech Campus Stop',
    settlementId: 'metrovale_city',
    district: 'Innovation Quarter',
    facilityType: 'urban_stop',
    x: -2514,
    z: -5446,
    headingRad: Math.PI,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),
  makeStop({
    id: 'bus_stop_metrovale_medical',
    name: 'Metrovale Trauma Hospital & High Court Stop',
    settlementId: 'metrovale_city',
    district: 'Civic & Judiciary Way',
    facilityType: 'urban_stop',
    x: -2354,
    z: -5286,
    headingRad: Math.PI / 2,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),

  // Sunridge Hills
  makeStop({
    id: 'bus_term_sunridge_hub',
    name: 'Sunridge Hills Suburban Bus Station',
    settlementId: 'sunridge_hills',
    district: 'Sunridge Community Square',
    facilityType: 'intercity_station',
    x: -13632,
    z: 5420,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_sunridge_suburban',
    linkedTaxiStandId: 'taxi_stand_sunridge',
  }),
  makeStop({
    id: 'bus_stop_sunridge_school',
    name: 'Sunridge Valley High School & College Stop',
    settlementId: 'sunridge_hills',
    district: 'Maple Family Ave',
    facilityType: 'covered_shelter',
    x: -13712,
    z: 5386,
    headingRad: Math.PI / 2,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),
  makeStop({
    id: 'bus_stop_sunridge_clinic',
    name: 'Sunridge Community Hospital & Oakwood Stop',
    settlementId: 'sunridge_hills',
    district: 'Oakwood Ave',
    facilityType: 'covered_shelter',
    x: -13485,
    z: 5266,
    headingRad: -Math.PI / 2,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),

  // Ironridge Industrial Zone
  makeStop({
    id: 'bus_term_ironridge',
    name: 'Ironridge Intermodal Workforce Bus Station',
    settlementId: 'ironridge_industrial',
    district: 'Central Logistics Blvd',
    facilityType: 'intercity_station',
    x: -1157,
    z: -3195,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_ironridge_freight',
    linkedTaxiStandId: 'taxi_stand_ironridge',
  }),

  // Paradise Beach
  makeStop({
    id: 'bus_term_paradise_beach',
    name: 'Paradise Beach Resort & Marina Bus Station',
    settlementId: 'paradise_beach',
    district: 'Paradise Blvd Promenade',
    facilityType: 'intercity_station',
    x: -1550,
    z: -7500,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedMarineFacilityId: 'mar_paradise_private_marina',
    linkedTaxiStandId: 'taxi_stand_paradise_beach',
  }),

  // Evergreen Forest
  makeStop({
    id: 'bus_stop_evergreen_visitor',
    name: 'Evergreen Forest Visitor Center Bus Stop',
    settlementId: 'evergreen_forest',
    district: 'Central Meadow Rd',
    facilityType: 'covered_shelter',
    x: -6458,
    z: -7200,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedTaxiStandId: 'taxi_stand_evergreen',
  }),

  // Frostpeak Mountains
  makeStop({
    id: 'bus_term_frostpeak',
    name: 'Frostpeak Alpine Village & Cable-Car Bus Station',
    settlementId: 'frostpeak_mountains',
    district: 'Mountain Village Square',
    facilityType: 'intercity_station',
    x: -11459,
    z: -8790,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedTaxiStandId: 'taxi_stand_frostpeak',
  }),

  // Zenith Lake
  makeStop({
    id: 'bus_term_zenith_lake',
    name: 'Zenith Lake Ferry & Rail Transit Plaza',
    settlementId: 'zenith_lake',
    district: 'South Causeway Blvd',
    facilityType: 'intercity_station',
    x: -10455,
    z: -5313,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_zenith_lake_stop',
    linkedMarineFacilityId: 'mar_zenith_lake_dock',
    linkedTaxiStandId: 'taxi_stand_zenith_lake',
  }),

  // Riverview Town
  makeStop({
    id: 'bus_term_riverview',
    name: 'Riverview Bridgeside Central Bus Station',
    settlementId: 'riverview_town',
    district: 'High Street Central Plaza',
    facilityType: 'intercity_station',
    x: -17200,
    z: -7055,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_riverview_regional',
    linkedTaxiStandId: 'taxi_stand_riverview',
  }),
  makeStop({
    id: 'bus_stop_riverview_college',
    name: 'Riverview College & Public School Stop',
    settlementId: 'riverview_town',
    district: 'East College Ave',
    facilityType: 'covered_shelter',
    x: -17030,
    z: -7077,
    headingRad: Math.PI / 2,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),
  makeStop({
    id: 'bus_stop_riverview_hospital',
    name: 'Riverview Regional Hospital Stop',
    settlementId: 'riverview_town',
    district: 'Civic & Hospital Blvd',
    facilityType: 'covered_shelter',
    x: -17255,
    z: -6938,
    headingRad: Math.PI,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),

  // UrbanVerse International Airport
  makeStop({
    id: 'bus_term_airport_plaza',
    name: 'UrbanVerse Airport Ground Transport Terminal',
    settlementId: 'urbanverse_airport',
    district: 'Departures Loop Central',
    facilityType: 'major_terminal',
    x: -17400,
    z: -2332,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedAirportId: 'ap_urbanverse_intl',
    linkedRailStationId: 'st_airport_express',
    linkedTaxiStandId: 'taxi_stand_airport_intl',
  }),

  // Westridge Coast (-21400, -800)
  makeStop({
    id: 'bus_stop_westridge_coast',
    name: 'Westridge Coast Cliffs & Harbour Stop',
    settlementId: 'westridge_cliffs',
    district: 'Westridge Harbour Rd',
    facilityType: 'covered_shelter',
    x: -21400,
    z: -800,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedMarineFacilityId: 'mar_westridge_coastal_dock',
    linkedTaxiStandId: 'taxi_stand_westridge',
  }),

  // Oceanview Bay (-19200, 5200)
  makeStop({
    id: 'bus_term_oceanview_bay',
    name: 'Oceanview Bay Coastal Bus & Ferry Terminal',
    settlementId: 'oceanview_bay',
    district: 'Oceanview Promenade',
    facilityType: 'intercity_station',
    x: -19200,
    z: 5200,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedMarineFacilityId: 'mar_oceanview_ferry_marina',
    linkedTaxiStandId: 'taxi_stand_oceanview',
  }),
  makeStop({
    id: 'bus_stop_oceanview_boardwalk',
    name: 'Oceanview Coastal Lighthouse & Market Stop',
    settlementId: 'oceanview_bay',
    district: 'Boardwalk South',
    facilityType: 'roadside_stop',
    x: -19080,
    z: 5280,
    headingRad: Math.PI / 2,
    hasShelter: false,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),

  // Silver Sands Bay (-10200, 9600)
  makeStop({
    id: 'bus_stop_silver_sands',
    name: 'Silver Sands Bay Resort Bus Stop',
    settlementId: 'silver_sands_beach',
    district: 'Silver Sands Lagoon Blvd',
    facilityType: 'covered_shelter',
    x: -10200,
    z: 9600,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedMarineFacilityId: 'mar_silver_sands_fishing',
    linkedTaxiStandId: 'taxi_stand_silver_sands',
  }),

  // Dreamland Entertainment (-6600, 4600)
  makeStop({
    id: 'bus_term_dreamland',
    name: 'Dreamland Entertainment Grand Coach Terminal',
    settlementId: 'dreamland_entertainment',
    district: 'Dreamland Welcome Plaza',
    facilityType: 'major_terminal',
    x: -6600,
    z: 4600,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_dreamland_regional',
    linkedTaxiStandId: 'taxi_stand_dreamland',
  }),
  makeStop({
    id: 'bus_stop_dreamland_waterpark',
    name: 'Dreamland Water Park & Hotel Shuttle Stop',
    settlementId: 'dreamland_entertainment',
    district: 'Water Park Promenade',
    facilityType: 'covered_shelter',
    x: -6440,
    z: 4680,
    headingRad: Math.PI / 2,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),

  // Greenfield Farms (-3600, 6600)
  makeStop({
    id: 'bus_stop_greenfield_market',
    name: 'Greenfield Farms Market & Co-Op Bus Stop',
    settlementId: 'greenfield_farms',
    district: 'Greenfield Village Crossroads',
    facilityType: 'roadside_stop',
    x: -3600,
    z: 6600,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedTaxiStandId: 'taxi_stand_greenfield',
  }),

  // Port Royale (-100, 7400)
  makeStop({
    id: 'bus_term_port_royale',
    name: 'Port Royale Cruise, Ferry & Bus Intermodal Terminal',
    settlementId: 'port_royale_harbor',
    district: 'Port Royale Passenger Quay',
    facilityType: 'major_terminal',
    x: -100,
    z: 7400,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: true,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedRailStationId: 'st_port_royale_intermodal',
    linkedMarineFacilityId: 'mar_port_royale_ferry',
    linkedTaxiStandId: 'taxi_stand_port_royale',
  }),
  makeStop({
    id: 'bus_stop_port_customs',
    name: 'Port Royale Cargo Gate & Logistics Stop',
    settlementId: 'port_royale_harbor',
    district: 'Container Yard Gate',
    facilityType: 'roadside_stop',
    x: -220,
    z: 7340,
    headingRad: -Math.PI / 2,
    hasShelter: false,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: false,
    wheelchairAccessible: true,
  }),

  // Eastern Frontier (420, 3600)
  makeStop({
    id: 'bus_stop_eastern_frontier',
    name: 'Eastern Frontier Coastal Outpost Bus Stop',
    settlementId: 'eastern_frontier',
    district: 'Frontier Highway Outpost',
    facilityType: 'roadside_stop',
    x: 420,
    z: 3600,
    headingRad: 0,
    hasShelter: true,
    hasBenches: true,
    hasLighting: true,
    hasRouteDisplay: true,
    hasTicketCounter: false,
    hasParkingArea: true,
    wheelchairAccessible: true,
    linkedTaxiStandId: 'taxi_stand_eastern_frontier',
  }),
];

// ============================================================================
// 2. CITY & INTERCITY BUS ROUTES (ALL 11 BUS VEHICLE CATEGORIES COVERED)
// ============================================================================

export const PUBLIC_BUS_ROUTES: PublicBusRoute[] = [
  // --- CITY / LOCAL BUS NETWORK ---
  {
    id: 'route_vb_101',
    code: 'VB-101',
    name: 'Vice Bay Coastal Electric Loop',
    scope: 'city',
    busCategory: 'electric_bus',
    colorHex: '#0284c7',
    colorNum: 0x0284c7,
    accentHex: 0x38bdf8,
    originStopId: 'bus_stop_ocean_central',
    destinationStopId: 'bus_stop_tech_west',
    stopIds: [
      'bus_stop_ocean_central',
      'bus_stop_hospital_north',
      'bus_stop_marina_waterfront',
      'bus_stop_harbour_south',
      'bus_stop_civic_city_hall',
      'bus_stop_entertainment_south',
      'bus_stop_retail_west',
      'bus_stop_tech_west',
    ],
    circular: true,
    fareCredits: 5,
    cruiseSpeedMps: 11.5,
    stopDwellSeconds: 10,
    peakHeadwayMin: 5,
    dayHeadwayMin: 8,
    nightHeadwayMin: 18,
    operatingHoursLabel: '05:00 – 01:00',
    isNightServiceAvailable: true,
    wheelchairAccessible: true,
    vehicleCount: 3,
  },
  {
    id: 'route_vb_102',
    code: 'VB-102',
    name: 'Vice Bay Accessible Civic & Medical Line',
    scope: 'city',
    busCategory: 'accessible_bus',
    colorHex: '#0d9488',
    colorNum: 0x0d9488,
    accentHex: 0x5eead4,
    originStopId: 'bus_stop_hospital_north',
    destinationStopId: 'bus_stop_civic_city_hall',
    stopIds: [
      'bus_stop_hospital_north',
      'bus_stop_ocean_central',
      'bus_stop_retail_west',
      'bus_stop_harbour_south',
      'bus_stop_civic_city_hall',
    ],
    circular: false,
    fareCredits: 4,
    cruiseSpeedMps: 10.5,
    stopDwellSeconds: 12,
    peakHeadwayMin: 6,
    dayHeadwayMin: 10,
    nightHeadwayMin: 20,
    operatingHoursLabel: '05:30 – 00:30',
    isNightServiceAvailable: true,
    wheelchairAccessible: true,
    vehicleCount: 2,
  },
  {
    id: 'route_mv_201',
    code: 'MV-201',
    name: 'Metrovale Downtown & Polytechnic City Bus',
    scope: 'city',
    busCategory: 'city_bus',
    colorHex: '#2563eb',
    colorNum: 0x2563eb,
    accentHex: 0x93c5fd,
    originStopId: 'bus_term_metrovale_grand',
    destinationStopId: 'bus_stop_metrovale_medical',
    stopIds: [
      'bus_term_metrovale_grand',
      'bus_stop_metrovale_tech',
      'bus_stop_metrovale_medical',
    ],
    circular: true,
    fareCredits: 5,
    cruiseSpeedMps: 11.0,
    stopDwellSeconds: 10,
    peakHeadwayMin: 5,
    dayHeadwayMin: 9,
    nightHeadwayMin: 18,
    operatingHoursLabel: '05:00 – 01:00',
    isNightServiceAvailable: true,
    wheelchairAccessible: true,
    vehicleCount: 2,
  },
  {
    id: 'route_sr_301',
    code: 'SR-301',
    name: 'Sunridge Hills Suburban Mini-Bus Feeder',
    scope: 'city',
    busCategory: 'mini_bus',
    colorHex: '#16a34a',
    colorNum: 0x16a34a,
    accentHex: 0x86efac,
    originStopId: 'bus_term_sunridge_hub',
    destinationStopId: 'bus_stop_sunridge_clinic',
    stopIds: [
      'bus_term_sunridge_hub',
      'bus_stop_sunridge_school',
      'bus_stop_sunridge_clinic',
    ],
    circular: true,
    fareCredits: 4,
    cruiseSpeedMps: 10.5,
    stopDwellSeconds: 9,
    peakHeadwayMin: 8,
    dayHeadwayMin: 12,
    nightHeadwayMin: 25,
    operatingHoursLabel: '06:00 – 23:00',
    isNightServiceAvailable: false,
    wheelchairAccessible: true,
    vehicleCount: 2,
  },
  {
    id: 'route_rv_401',
    code: 'RV-401',
    name: 'Riverview Historic & Campus Local Bus',
    scope: 'city',
    busCategory: 'local_bus',
    colorHex: '#b45309',
    colorNum: 0xb45309,
    accentHex: 0xfcd34d,
    originStopId: 'bus_term_riverview',
    destinationStopId: 'bus_stop_riverview_hospital',
    stopIds: [
      'bus_term_riverview',
      'bus_stop_riverview_college',
      'bus_stop_riverview_hospital',
    ],
    circular: true,
    fareCredits: 4,
    cruiseSpeedMps: 10.0,
    stopDwellSeconds: 10,
    peakHeadwayMin: 9,
    dayHeadwayMin: 14,
    nightHeadwayMin: 28,
    operatingHoursLabel: '06:00 – 22:30',
    isNightServiceAvailable: false,
    wheelchairAccessible: true,
    vehicleCount: 1,
  },
  {
    id: 'route_dl_501',
    code: 'DL-501',
    name: 'Dreamland Resort & Water Park Suburban Circulator',
    scope: 'city',
    busCategory: 'suburban_bus',
    colorHex: '#db2777',
    colorNum: 0xdb2777,
    accentHex: 0xf9a8d4,
    originStopId: 'bus_term_dreamland',
    destinationStopId: 'bus_stop_dreamland_waterpark',
    stopIds: ['bus_term_dreamland', 'bus_stop_dreamland_waterpark'],
    circular: true,
    fareCredits: 4,
    cruiseSpeedMps: 10.5,
    stopDwellSeconds: 11,
    peakHeadwayMin: 6,
    dayHeadwayMin: 10,
    nightHeadwayMin: 20,
    operatingHoursLabel: '07:00 – 00:00',
    isNightServiceAvailable: true,
    wheelchairAccessible: true,
    vehicleCount: 1,
  },
  {
    id: 'route_ob_601',
    code: 'OB-601',
    name: 'Oceanview Bay Coastal Local Shuttle',
    scope: 'city',
    busCategory: 'local_bus',
    colorHex: '#0891b2',
    colorNum: 0x0891b2,
    accentHex: 0x67e8f9,
    originStopId: 'bus_term_oceanview_bay',
    destinationStopId: 'bus_stop_oceanview_boardwalk',
    stopIds: ['bus_term_oceanview_bay', 'bus_stop_oceanview_boardwalk'],
    circular: true,
    fareCredits: 4,
    cruiseSpeedMps: 10.0,
    stopDwellSeconds: 9,
    peakHeadwayMin: 10,
    dayHeadwayMin: 15,
    nightHeadwayMin: 30,
    operatingHoursLabel: '06:30 – 22:30',
    isNightServiceAvailable: false,
    wheelchairAccessible: true,
    vehicleCount: 1,
  },
  {
    id: 'route_pr_701',
    code: 'PR-701',
    name: 'Port Royale Quay & Logistics Feeder Bus',
    scope: 'city',
    busCategory: 'suburban_bus',
    colorHex: '#1d4ed8',
    colorNum: 0x1d4ed8,
    accentHex: 0x60a5fa,
    originStopId: 'bus_term_port_royale',
    destinationStopId: 'bus_stop_port_customs',
    stopIds: ['bus_term_port_royale', 'bus_stop_port_customs'],
    circular: true,
    fareCredits: 5,
    cruiseSpeedMps: 11.0,
    stopDwellSeconds: 10,
    peakHeadwayMin: 7,
    dayHeadwayMin: 12,
    nightHeadwayMin: 22,
    operatingHoursLabel: '05:00 – 00:30',
    isNightServiceAvailable: true,
    wheelchairAccessible: true,
    vehicleCount: 1,
  },

  // --- INTERCITY, REGIONAL, EXPRESS, AIRPORT & TOURIST COACHES ---
  {
    id: 'route_ic_1',
    code: 'IC-1',
    name: 'Coastal Corridor Express Coach',
    scope: 'intercity',
    busCategory: 'express_bus',
    colorHex: '#7c3aed',
    colorNum: 0x7c3aed,
    accentHex: 0xc4b5fd,
    originStopId: 'bus_stop_ocean_central',
    destinationStopId: 'bus_term_oceanview_bay',
    stopIds: [
      'bus_stop_ocean_central',
      'bus_term_metrovale_grand',
      'bus_term_paradise_beach',
      'bus_term_dreamland',
      'bus_term_oceanview_bay',
    ],
    circular: false,
    fareCredits: 18,
    cruiseSpeedMps: 23.0,
    stopDwellSeconds: 16,
    peakHeadwayMin: 15,
    dayHeadwayMin: 22,
    nightHeadwayMin: 45,
    operatingHoursLabel: '05:00 – 00:00',
    isNightServiceAvailable: true,
    wheelchairAccessible: true,
    vehicleCount: 2,
  },
  {
    id: 'route_ic_2',
    code: 'IC-2',
    name: 'Northern Highlands Intercity Coach',
    scope: 'intercity',
    busCategory: 'intercity_coach',
    colorHex: '#047857',
    colorNum: 0x047857,
    accentHex: 0x6ee7b7,
    originStopId: 'bus_term_metrovale_grand',
    destinationStopId: 'bus_term_riverview',
    stopIds: [
      'bus_term_metrovale_grand',
      'bus_term_ironridge',
      'bus_stop_evergreen_visitor',
      'bus_term_zenith_lake',
      'bus_term_frostpeak',
      'bus_term_riverview',
    ],
    circular: false,
    fareCredits: 22,
    cruiseSpeedMps: 21.5,
    stopDwellSeconds: 16,
    peakHeadwayMin: 20,
    dayHeadwayMin: 30,
    nightHeadwayMin: 60,
    operatingHoursLabel: '05:30 – 23:00',
    isNightServiceAvailable: false,
    wheelchairAccessible: true,
    vehicleCount: 2,
  },
  {
    id: 'route_ic_3',
    code: 'APX-3',
    name: 'UrbanVerse Airport Express Shuttle',
    scope: 'intercity',
    busCategory: 'airport_shuttle',
    colorHex: '#ea580c',
    colorNum: 0xea580c,
    accentHex: 0xfdba74,
    originStopId: 'bus_term_airport_plaza',
    destinationStopId: 'bus_term_metrovale_grand',
    stopIds: [
      'bus_term_airport_plaza',
      'bus_term_riverview',
      'bus_term_sunridge_hub',
      'bus_stop_ocean_central',
      'bus_term_metrovale_grand',
    ],
    circular: false,
    fareCredits: 16,
    cruiseSpeedMps: 24.0,
    stopDwellSeconds: 15,
    peakHeadwayMin: 10,
    dayHeadwayMin: 15,
    nightHeadwayMin: 30,
    operatingHoursLabel: '24-Hour Service',
    isNightServiceAvailable: true,
    wheelchairAccessible: true,
    vehicleCount: 3,
  },
  {
    id: 'route_ic_4',
    code: 'REG-4',
    name: 'Southern Valley, Farm & Port Regional Bus',
    scope: 'intercity',
    busCategory: 'regional_bus',
    colorHex: '#ca8a04',
    colorNum: 0xca8a04,
    accentHex: 0xfef08a,
    originStopId: 'bus_stop_ocean_central',
    destinationStopId: 'bus_stop_westridge_coast',
    stopIds: [
      'bus_stop_ocean_central',
      'bus_term_port_royale',
      'bus_stop_silver_sands',
      'bus_stop_greenfield_market',
      'bus_term_sunridge_hub',
      'bus_stop_westridge_coast',
    ],
    circular: false,
    fareCredits: 15,
    cruiseSpeedMps: 20.5,
    stopDwellSeconds: 14,
    peakHeadwayMin: 18,
    dayHeadwayMin: 25,
    nightHeadwayMin: 50,
    operatingHoursLabel: '05:30 – 23:30',
    isNightServiceAvailable: false,
    wheelchairAccessible: true,
    vehicleCount: 2,
  },
  {
    id: 'route_ic_5',
    code: 'TOUR-5',
    name: 'UrbanVerse Scenic Island Tourist Coach',
    scope: 'intercity',
    busCategory: 'tourist_coach',
    colorHex: '#e11d48',
    colorNum: 0xe11d48,
    accentHex: 0xfda4af,
    originStopId: 'bus_stop_ocean_central',
    destinationStopId: 'bus_term_dreamland',
    stopIds: [
      'bus_stop_ocean_central',
      'bus_term_paradise_beach',
      'bus_stop_eastern_frontier',
      'bus_stop_evergreen_visitor',
      'bus_term_zenith_lake',
      'bus_term_dreamland',
    ],
    circular: true,
    fareCredits: 24,
    cruiseSpeedMps: 19.5,
    stopDwellSeconds: 18,
    peakHeadwayMin: 25,
    dayHeadwayMin: 35,
    nightHeadwayMin: 60,
    operatingHoursLabel: '07:00 – 22:00',
    isNightServiceAvailable: false,
    wheelchairAccessible: true,
    vehicleCount: 1,
  },
];

// Wire every stop's servedRouteIds strictly from PUBLIC_BUS_ROUTES so stop<->route mapping is 100% consistent
export const PUBLIC_BUS_STOPS: PublicBusStop[] = RAW_BUS_STOPS.map((stop) => {
  const routes = PUBLIC_BUS_ROUTES.filter((r) => r.stopIds.includes(stop.id)).map((r) => r.id);
  return { ...stop, servedRouteIds: routes };
});

export const PUBLIC_BUS_STOP_BY_ID: Record<string, PublicBusStop> = Object.fromEntries(
  PUBLIC_BUS_STOPS.map((s) => [s.id, s])
);

export const PUBLIC_BUS_TERMINALS: PublicBusStop[] = PUBLIC_BUS_STOPS.filter(
  (s) => s.facilityType === 'major_terminal' || s.facilityType === 'intercity_station'
);

// ============================================================================
// 3. TAXI STANDS & FARE CALCULATOR (CITY, AIRPORT, REGIONAL)
// ============================================================================

function makeTaxiStand(
  spec: Omit<TaxiStandDefinition, 'y'>
): TaxiStandDefinition {
  return {
    ...spec,
    y: Number(groundHeightAt(spec.x, spec.z).toFixed(2)),
  };
}

export const TAXI_STANDS: TaxiStandDefinition[] = [
  makeTaxiStand({
    id: 'taxi_stand_vb_central',
    name: 'Vice Bay Ocean Drive Taxi Rank',
    settlementId: 'vice_bay_city',
    district: 'Ocean Drive Promenade',
    serviceCategory: 'city_taxi',
    x: 13.5,
    z: 22,
    headingRad: 0,
    bayCount: 4,
    baseFareCredits: 6,
    perKmCredits: 3.5,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_stop_ocean_central',
    linkedRailStationId: 'st_vice_bay_central',
  }),
  makeTaxiStand({
    id: 'taxi_stand_vb_marina',
    name: 'Vice Bay Marina & Pier Taxi Stand',
    settlementId: 'vice_bay_city',
    district: 'Marina Waterfront',
    serviceCategory: 'city_taxi',
    x: 38,
    z: 14,
    headingRad: Math.PI / 2,
    bayCount: 3,
    baseFareCredits: 6,
    perKmCredits: 3.5,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_stop_marina_waterfront',
    linkedMarineFacilityId: 'mar_vice_bay_yacht_ferry',
  }),
  makeTaxiStand({
    id: 'taxi_stand_metrovale_grand',
    name: 'Metrovale Grand Station Taxi Plaza',
    settlementId: 'metrovale_city',
    district: 'Sovereign Financial Blvd',
    serviceCategory: 'city_taxi',
    x: -2296,
    z: -5432,
    headingRad: 0,
    bayCount: 5,
    baseFareCredits: 7,
    perKmCredits: 3.8,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_metrovale_grand',
    linkedRailStationId: 'st_metrovale_grand',
  }),
  makeTaxiStand({
    id: 'taxi_stand_airport_intl',
    name: 'UrbanVerse International Airport Taxi Queue',
    settlementId: 'urbanverse_airport',
    district: 'Arrivals Curbside',
    serviceCategory: 'airport_taxi',
    x: -17384,
    z: -2332,
    headingRad: 0,
    bayCount: 6,
    baseFareCredits: 10,
    perKmCredits: 4.0,
    airportSurchargeCredits: 12,
    linkedBusStopId: 'bus_term_airport_plaza',
    linkedAirportId: 'ap_urbanverse_intl',
    linkedRailStationId: 'st_airport_express',
  }),
  makeTaxiStand({
    id: 'taxi_stand_sunridge',
    name: 'Sunridge Hills Community Taxi Stand',
    settlementId: 'sunridge_hills',
    district: 'Main Sunridge Blvd',
    serviceCategory: 'regional_taxi',
    x: -13618,
    z: 5420,
    headingRad: 0,
    bayCount: 3,
    baseFareCredits: 6,
    perKmCredits: 3.2,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_sunridge_hub',
    linkedRailStationId: 'st_sunridge_suburban',
  }),
  makeTaxiStand({
    id: 'taxi_stand_ironridge',
    name: 'Ironridge Logistics Gate Taxi Rank',
    settlementId: 'ironridge_industrial',
    district: 'Admin & Operations HQ',
    serviceCategory: 'regional_taxi',
    x: -1145,
    z: -3195,
    headingRad: 0,
    bayCount: 2,
    baseFareCredits: 7,
    perKmCredits: 3.5,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_ironridge',
    linkedRailStationId: 'st_ironridge_freight',
  }),
  makeTaxiStand({
    id: 'taxi_stand_paradise_beach',
    name: 'Paradise Beach Resort Taxi Rank',
    settlementId: 'paradise_beach',
    district: 'Paradise Blvd',
    serviceCategory: 'city_taxi',
    x: -1536,
    z: -7500,
    headingRad: 0,
    bayCount: 3,
    baseFareCredits: 7,
    perKmCredits: 3.5,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_paradise_beach',
    linkedMarineFacilityId: 'mar_paradise_private_marina',
  }),
  makeTaxiStand({
    id: 'taxi_stand_evergreen',
    name: 'Evergreen Visitor Center Regional Taxi',
    settlementId: 'evergreen_forest',
    district: 'Central Meadow Rd',
    serviceCategory: 'regional_taxi',
    x: -6444,
    z: -7200,
    headingRad: 0,
    bayCount: 2,
    baseFareCredits: 8,
    perKmCredits: 3.6,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_stop_evergreen_visitor',
  }),
  makeTaxiStand({
    id: 'taxi_stand_frostpeak',
    name: 'Frostpeak Alpine AWD Taxi Stand',
    settlementId: 'frostpeak_mountains',
    district: 'Cable-Car Base Station',
    serviceCategory: 'regional_taxi',
    x: -11445,
    z: -8790,
    headingRad: 0,
    bayCount: 2,
    baseFareCredits: 9,
    perKmCredits: 4.2,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_frostpeak',
  }),
  makeTaxiStand({
    id: 'taxi_stand_zenith_lake',
    name: 'Zenith Lake Waterfront Taxi Stand',
    settlementId: 'zenith_lake',
    district: 'Harborview Bistro Plaza',
    serviceCategory: 'regional_taxi',
    x: -10440,
    z: -5313,
    headingRad: 0,
    bayCount: 3,
    baseFareCredits: 7,
    perKmCredits: 3.5,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_zenith_lake',
    linkedRailStationId: 'st_zenith_lake_stop',
    linkedMarineFacilityId: 'mar_zenith_lake_dock',
  }),
  makeTaxiStand({
    id: 'taxi_stand_riverview',
    name: 'Riverview Central Plaza Taxi Rank',
    settlementId: 'riverview_town',
    district: 'Bridgeside Plaza',
    serviceCategory: 'regional_taxi',
    x: -17186,
    z: -7055,
    headingRad: 0,
    bayCount: 3,
    baseFareCredits: 6,
    perKmCredits: 3.4,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_riverview',
    linkedRailStationId: 'st_riverview_regional',
  }),
  makeTaxiStand({
    id: 'taxi_stand_westridge',
    name: 'Westridge Harbour Regional Taxi',
    settlementId: 'westridge_cliffs',
    district: 'Coastal Wharf',
    serviceCategory: 'regional_taxi',
    x: -21384,
    z: -800,
    headingRad: 0,
    bayCount: 2,
    baseFareCredits: 8,
    perKmCredits: 3.6,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_stop_westridge_coast',
    linkedMarineFacilityId: 'mar_westridge_coastal_dock',
  }),
  makeTaxiStand({
    id: 'taxi_stand_oceanview',
    name: 'Oceanview Bay Promenade Taxi Rank',
    settlementId: 'oceanview_bay',
    district: 'Marina Square',
    serviceCategory: 'city_taxi',
    x: -19184,
    z: 5200,
    headingRad: 0,
    bayCount: 3,
    baseFareCredits: 6,
    perKmCredits: 3.5,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_oceanview_bay',
    linkedMarineFacilityId: 'mar_oceanview_ferry_marina',
  }),
  makeTaxiStand({
    id: 'taxi_stand_silver_sands',
    name: 'Silver Sands Resort Taxi Stand',
    settlementId: 'silver_sands_beach',
    district: 'Resort Entrance',
    serviceCategory: 'regional_taxi',
    x: -10184,
    z: 9600,
    headingRad: 0,
    bayCount: 2,
    baseFareCredits: 7,
    perKmCredits: 3.5,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_stop_silver_sands',
    linkedMarineFacilityId: 'mar_silver_sands_fishing',
  }),
  makeTaxiStand({
    id: 'taxi_stand_dreamland',
    name: 'Dreamland Main Gate Taxi Plaza',
    settlementId: 'dreamland_entertainment',
    district: 'Welcome Plaza',
    serviceCategory: 'city_taxi',
    x: -6584,
    z: 4600,
    headingRad: 0,
    bayCount: 5,
    baseFareCredits: 7,
    perKmCredits: 3.6,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_dreamland',
    linkedRailStationId: 'st_dreamland_regional',
  }),
  makeTaxiStand({
    id: 'taxi_stand_greenfield',
    name: 'Greenfield Village Taxi Post',
    settlementId: 'greenfield_farms',
    district: 'Village Crossroads',
    serviceCategory: 'regional_taxi',
    x: -3584,
    z: 6600,
    headingRad: 0,
    bayCount: 2,
    baseFareCredits: 7,
    perKmCredits: 3.3,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_stop_greenfield_market',
  }),
  makeTaxiStand({
    id: 'taxi_stand_port_royale',
    name: 'Port Royale Ferry & Cruise Taxi Rank',
    settlementId: 'port_royale_harbor',
    district: 'Passenger Quay',
    serviceCategory: 'city_taxi',
    x: -84,
    z: 7400,
    headingRad: 0,
    bayCount: 5,
    baseFareCredits: 7,
    perKmCredits: 3.6,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_term_port_royale',
    linkedMarineFacilityId: 'mar_port_royale_ferry',
    linkedRailStationId: 'st_port_royale_intermodal',
  }),
  makeTaxiStand({
    id: 'taxi_stand_eastern_frontier',
    name: 'Eastern Frontier Regional Taxi Outpost',
    settlementId: 'eastern_frontier',
    district: 'Coastal Highway Outpost',
    serviceCategory: 'regional_taxi',
    x: 436,
    z: 3600,
    headingRad: 0,
    bayCount: 2,
    baseFareCredits: 9,
    perKmCredits: 3.8,
    airportSurchargeCredits: 0,
    linkedBusStopId: 'bus_stop_eastern_frontier',
  }),
];

export function calculateTaxiFare(
  fromPos: { x: number; z: number },
  toPos: { x: number; z: number },
  gameHour = 12,
  serviceCategory: TaxiServiceCategory = 'city_taxi',
  fromStandId?: string
): TaxiFareQuote {
  const straightMeters = Math.hypot(toPos.x - fromPos.x, toPos.z - fromPos.z);
  const roadDistanceMeters = straightMeters * 1.18;
  const distanceKm = Math.max(0.4, roadDistanceMeters / 1000);
  const stand = fromStandId ? TAXI_STANDS.find((s) => s.id === fromStandId) : undefined;
  const baseFare =
    stand?.baseFareCredits ??
    (serviceCategory === 'airport_taxi' ? 10 : serviceCategory === 'regional_taxi' ? 8 : 6);
  const perKm =
    stand?.perKmCredits ??
    (serviceCategory === 'airport_taxi' ? 4.0 : serviceCategory === 'regional_taxi' ? 3.5 : 3.5);
  const surcharge =
    stand?.airportSurchargeCredits ?? (serviceCategory === 'airport_taxi' ? 12 : 0);
  const h = ((gameHour % 24) + 24) % 24;
  const nightMultiplier = h >= 22 || h < 5.5 ? 1.2 : 1.0;
  const distanceCharge = Math.round(distanceKm * perKm);
  const totalCredits = Math.max(baseFare, Math.round((baseFare + distanceCharge + surcharge) * nightMultiplier));
  const avgSpeedKmh = serviceCategory === 'city_taxi' ? 52 : 76;
  const estimatedMinutes = Math.max(2, Math.round((distanceKm / avgSpeedKmh) * 60));

  return {
    fromStandId,
    serviceCategory,
    distanceKm: Number(distanceKm.toFixed(2)),
    baseFare,
    distanceCharge,
    surcharge,
    nightMultiplier,
    totalCredits,
    estimatedMinutes,
  };
}

// ============================================================================
// 4. MULTI-MODAL TRANSPORT INTERCHANGE HUBS (BUS + TAXI + RAIL + FERRY + AIR)
// ============================================================================

export const TRANSPORT_INTERCHANGES: TransportInterchangeHub[] = [
  {
    id: 'hub_vice_bay_central',
    name: 'Vice Bay Central Intermodal Hub',
    settlementId: 'vice_bay_city',
    x: 12.2,
    z: -18,
    modes: ['bus', 'taxi', 'metro', 'rail', 'ferry'],
    busStopIds: ['bus_stop_ocean_central', 'bus_stop_marina_waterfront'],
    taxiStandId: 'taxi_stand_vb_central',
    railStationId: 'st_vice_bay_central',
    marineFacilityId: 'mar_vice_bay_yacht_ferry',
  },
  {
    id: 'hub_metrovale_grand',
    name: 'Metrovale Grand Transit Plaza',
    settlementId: 'metrovale_city',
    x: -2286,
    z: -5440,
    modes: ['bus', 'taxi', 'metro', 'rail'],
    busStopIds: ['bus_term_metrovale_grand'],
    taxiStandId: 'taxi_stand_metrovale_grand',
    railStationId: 'st_metrovale_grand',
  },
  {
    id: 'hub_airport_transit',
    name: 'UrbanVerse Airport Air-Rail-Bus Plaza',
    settlementId: 'urbanverse_airport',
    x: -17400,
    z: -2332,
    modes: ['bus', 'taxi', 'rail', 'airport'],
    busStopIds: ['bus_term_airport_plaza'],
    taxiStandId: 'taxi_stand_airport_intl',
    railStationId: 'st_airport_express',
    airportId: 'ap_urbanverse_intl',
  },
  {
    id: 'hub_port_royale',
    name: 'Port Royale Ferry-Rail-Bus Intermodal Quay',
    settlementId: 'port_royale_harbor',
    x: -100,
    z: 7400,
    modes: ['bus', 'taxi', 'rail', 'ferry'],
    busStopIds: ['bus_term_port_royale'],
    taxiStandId: 'taxi_stand_port_royale',
    railStationId: 'st_port_royale_intermodal',
    marineFacilityId: 'mar_port_royale_ferry',
  },
  {
    id: 'hub_dreamland',
    name: 'Dreamland Entertainment Rail & Coach Hub',
    settlementId: 'dreamland_entertainment',
    x: -6600,
    z: 4600,
    modes: ['bus', 'taxi', 'rail'],
    busStopIds: ['bus_term_dreamland'],
    taxiStandId: 'taxi_stand_dreamland',
    railStationId: 'st_dreamland_regional',
  },
  {
    id: 'hub_zenith_lake',
    name: 'Zenith Lake Ferry-Rail-Bus Plaza',
    settlementId: 'zenith_lake',
    x: -10455,
    z: -5313,
    modes: ['bus', 'taxi', 'rail', 'ferry'],
    busStopIds: ['bus_term_zenith_lake'],
    taxiStandId: 'taxi_stand_zenith_lake',
    railStationId: 'st_zenith_lake_stop',
    marineFacilityId: 'mar_zenith_lake_dock',
  },
  {
    id: 'hub_oceanview_bay',
    name: 'Oceanview Bay Coastal Bus & Ferry Hub',
    settlementId: 'oceanview_bay',
    x: -19200,
    z: 5200,
    modes: ['bus', 'taxi', 'ferry'],
    busStopIds: ['bus_term_oceanview_bay'],
    taxiStandId: 'taxi_stand_oceanview',
    marineFacilityId: 'mar_oceanview_ferry_marina',
  },
  {
    id: 'hub_riverview',
    name: 'Riverview Bridgeside Rail & Coach Hub',
    settlementId: 'riverview_town',
    x: -17200,
    z: -7055,
    modes: ['bus', 'taxi', 'rail'],
    busStopIds: ['bus_term_riverview'],
    taxiStandId: 'taxi_stand_riverview',
    railStationId: 'st_riverview_regional',
  },
  {
    id: 'hub_sunridge',
    name: 'Sunridge Hills Suburban Rail & Bus Hub',
    settlementId: 'sunridge_hills',
    x: -13632,
    z: 5420,
    modes: ['bus', 'taxi', 'rail'],
    busStopIds: ['bus_term_sunridge_hub'],
    taxiStandId: 'taxi_stand_sunridge',
    railStationId: 'st_sunridge_suburban',
  },
];

// ============================================================================
// 5. ROUTE SCHEDULES & ROAD-FOLLOWING POLYLINE CACHE
// ============================================================================

export function getPublicBusSchedule(
  routeId: string,
  stopId: string,
  gameHour: number
): PublicBusScheduleSnapshot | null {
  const route = PUBLIC_BUS_ROUTES.find((r) => r.id === routeId);
  if (!route) return null;
  const stopIdx = route.stopIds.indexOf(stopId);
  if (stopIdx < 0) return null;

  const h = ((gameHour % 24) + 24) % 24;
  let headway = route.dayHeadwayMin;
  let periodLabel: PublicBusScheduleSnapshot['periodLabel'] = 'Daytime Regular';
  let operating = true;

  if ((h >= 7 && h < 10) || (h >= 16.5 && h < 19.5)) {
    headway = route.peakHeadwayMin;
    periodLabel = 'Peak Commute';
  } else if (h >= 19.5 && h < 23) {
    headway = Math.round((route.dayHeadwayMin + route.nightHeadwayMin) * 0.45);
    periodLabel = 'Evening Service';
  } else if (h >= 23 || h < 5.5) {
    headway = route.nightHeadwayMin;
    periodLabel = 'Night Owl';
    operating = route.isNightServiceAvailable;
  }

  const minutesToday = h * 60;
  const phaseOffset = stopIdx * 2.5;
  const mod = (minutesToday + phaseOffset) % Math.max(1, headway);
  const nextDepartureMinutes = operating
    ? Math.max(1, Math.round(headway - mod))
    : Math.max(5, Math.round(((5.5 - h + 24) % 24) * 60));

  return {
    routeId: route.id,
    routeCode: route.code,
    stopId,
    headwayMinutes: headway,
    nextDepartureMinutes,
    estimatedArrivalMinutes: nextDepartureMinutes,
    periodLabel,
    operating,
    dwellSeconds: route.stopDwellSeconds,
    fareCredits: route.fareCredits,
  };
}

export interface RoutePolylineData {
  routeId: string;
  points: Vector3Tuple[];
  cumDistM: number[];
  totalLengthM: number;
  stopDistancesM: number[];
}

const routePolylineCache = new Map<string, RoutePolylineData>();

export function getBusRoutePolyline(routeId: string): RoutePolylineData {
  const cached = routePolylineCache.get(routeId);
  if (cached) return cached;

  const route = PUBLIC_BUS_ROUTES.find((r) => r.id === routeId);
  if (!route) {
    return { routeId, points: [], cumDistM: [], totalLengthM: 0, stopDistancesM: [] };
  }

  const stops = route.stopIds
    .map((id) => PUBLIC_BUS_STOP_BY_ID[id])
    .filter((s): s is PublicBusStop => Boolean(s));

  const points: Vector3Tuple[] = [];
  const cumDistM: number[] = [];
  const stopDistancesM: number[] = [];
  let runningDist = 0;

  const pushPoint = (pt: Vector3Tuple) => {
    if (points.length === 0) {
      points.push(pt);
      cumDistM.push(0);
      return;
    }
    const prev = points[points.length - 1];
    const seg = Math.hypot(pt.x - prev.x, pt.z - prev.z);
    if (seg < 0.25) return;
    runningDist += seg;
    points.push(pt);
    cumDistM.push(runningDist);
  };

  const legPairs: Array<[PublicBusStop, PublicBusStop]> = [];
  for (let i = 0; i < stops.length - 1; i++) {
    legPairs.push([stops[i], stops[i + 1]]);
  }
  if (route.circular && stops.length >= 2) {
    legPairs.push([stops[stops.length - 1], stops[0]]);
  }

  const ORTHOGONAL_VICE_BAY_BUS_PATHS: Record<string, Array<[number, number, number]>> = {
    // Follows Ocean Drive (X=0), Cross Blvds (Z=-40, 0, 120), Coastal Ave (X=42) & West Route 1 (X=-60)
    route_vb_101: [
      [0, 0, -18],
      [0, 0, -40],
      [0, 0, -55],
      [0, 0, -40],
      [0, 0, 0],
      [42, 0, 0],
      [42, 0, 8],
      [42, 0, 0],
      [0, 0, 0],
      [0, 0, 40],
      [0, 0, 58],
      [0, 0, 104],
      [0, 0, 120],
      [0, 0, 136],
      [-60, 0, 136],
      [-60, 0, 20],
      [-60, 0, -40],
      [0, 0, -40],
      [0, 0, -18],
    ],
    route_vb_102: [
      [0, 0, -55],
      [0, 0, -18],
      [0, 0, 0],
      [-60, 0, 0],
      [-60, 0, 20],
      [-60, 0, 40],
      [0, 0, 40],
      [0, 0, 58],
      [0, 0, 104],
    ],
  };

  const orthoPts = ORTHOGONAL_VICE_BAY_BUS_PATHS[routeId];
  if (orthoPts) {
    for (const [px, py, pz] of orthoPts) {
      pushPoint({ x: px, y: py, z: pz });
    }
    // Map each route stop onto its nearest cumulative polyline distance
    for (let si = 0; si < stops.length; si++) {
      const stop = stops[si];
      let bestDist = 0;
      let bestD2 = Infinity;
      for (let pi = 0; pi < points.length; pi++) {
        const d2 = (points[pi].x - stop.x) ** 2 + (points[pi].z - stop.z) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestDist = cumDistM[pi];
        }
      }
      stopDistancesM.push(bestDist);
    }
  } else {
    if (stops.length > 0) {
      pushPoint({ x: stops[0].x, y: stops[0].y, z: stops[0].z });
      stopDistancesM.push(0);
    }

    for (let i = 0; i < legPairs.length; i++) {
      const [fromStop, toStop] = legPairs[i];
      const gpsLeg = globalGPSManager.calculateRoute(
        { x: fromStop.x, y: fromStop.y, z: fromStop.z },
        { x: toStop.x, y: toStop.y, z: toStop.z },
        'driving'
      );
      for (const wp of gpsLeg.waypoints) {
        pushPoint(wp);
      }
      pushPoint({ x: toStop.x, y: toStop.y, z: toStop.z });
      if (i < stops.length - 1) {
        stopDistancesM.push(runningDist);
      }
    }
  }

  const data: RoutePolylineData = {
    routeId,
    points,
    cumDistM,
    totalLengthM: Math.max(1, runningDist),
    stopDistancesM,
  };
  routePolylineCache.set(routeId, data);
  return data;
}

export function samplePointOnPolyline(
  poly: RoutePolylineData,
  distanceM: number
): { x: number; y: number; z: number; heading: number } {
  if (poly.points.length === 0) {
    return { x: 0, y: 0, z: 0, heading: 0 };
  }
  if (poly.points.length === 1) {
    const p = poly.points[0];
    return { x: p.x, y: p.y, z: p.z, heading: 0 };
  }
  const d = Math.max(0, Math.min(poly.totalLengthM, distanceM));
  // Binary search segment
  let lo = 0;
  let hi = poly.cumDistM.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (poly.cumDistM[mid] <= d) lo = mid;
    else hi = mid;
  }
  const d0 = poly.cumDistM[lo];
  const d1 = poly.cumDistM[hi];
  const t = d1 > d0 ? (d - d0) / (d1 - d0) : 0;
  const p0 = poly.points[lo];
  const p1 = poly.points[hi];
  const x = p0.x + (p1.x - p0.x) * t;
  const z = p0.z + (p1.z - p0.z) * t;
  const y = p0.y + (p1.y - p0.y) * t;
  const heading = Math.atan2(p1.x - p0.x, p1.z - p0.z);
  return { x, y, z, heading };
}

// ============================================================================
// 6. UNIFIED MULTI-MODAL PUBLIC TRANSIT JOURNEY PLANNER
// ============================================================================

export function findNearestBusStop(pos: { x: number; z: number }): {
  stop: PublicBusStop;
  distanceM: number;
} {
  let best = PUBLIC_BUS_STOPS[0];
  let bestDist = Infinity;
  for (const s of PUBLIC_BUS_STOPS) {
    const d = Math.hypot(s.x - pos.x, s.z - pos.z);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return { stop: best, distanceM: bestDist };
}

export function findNearestTaxiStand(pos: { x: number; z: number }): {
  stand: TaxiStandDefinition;
  distanceM: number;
} {
  let best = TAXI_STANDS[0];
  let bestDist = Infinity;
  for (const s of TAXI_STANDS) {
    const d = Math.hypot(s.x - pos.x, s.z - pos.z);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return { stand: best, distanceM: bestDist };
}

/**
 * Computes a coherent multi-modal passenger journey unifying walking, city buses,
 * intercity coaches, Phase 31 railway/metro, Phase 33 passenger ferries, and taxi fallback.
 */
export function planMultiModalTransitJourney(
  fromPos: Vector3Tuple,
  toPos: Vector3Tuple,
  gameHour = 12,
  preference: 'balanced' | 'bus_only' | 'fastest_with_rail_ferry' | 'taxi' = 'balanced'
): MultiModalJourneyPlan {
  const directDist = Math.hypot(toPos.x - fromPos.x, toPos.z - fromPos.z);
  if (directDist < 180) {
    const walkMin = Math.max(1, Math.round(directDist / 84));
    return {
      valid: true,
      summary: `Walk ${Math.round(directDist)}m directly to destination`,
      totalDistanceMeters: Math.round(directDist),
      totalDurationMinutes: walkMin,
      totalFareCredits: 0,
      transferCount: 0,
      interchangeNames: [],
      legs: [
        {
          mode: 'walk',
          routeName: 'Pedestrian Walkway',
          fromLabel: 'Current Location',
          toLabel: 'Destination',
          fromPos,
          toPos,
          distanceMeters: Math.round(directDist),
          durationMinutes: walkMin,
          fareCredits: 0,
          waitMinutes: 0,
        },
      ],
    };
  }

  if (preference === 'taxi') {
    const nearestStand = findNearestTaxiStand(fromPos);
    const quote = calculateTaxiFare(
      fromPos,
      toPos,
      gameHour,
      nearestStand.stand.serviceCategory,
      nearestStand.stand.id
    );
    return {
      valid: true,
      summary: `Direct ${nearestStand.stand.serviceCategory.replace('_', ' ')} (${quote.distanceKm} km, $${quote.totalCredits})`,
      totalDistanceMeters: Math.round(quote.distanceKm * 1000),
      totalDurationMinutes: quote.estimatedMinutes,
      totalFareCredits: quote.totalCredits,
      transferCount: 0,
      interchangeNames: [],
      legs: [
        {
          mode: 'taxi',
          routeCode: 'TAXI',
          routeName: nearestStand.stand.name,
          fromLabel: 'Pickup Point',
          toLabel: 'Destination Drop-Off',
          fromPos,
          toPos,
          distanceMeters: Math.round(quote.distanceKm * 1000),
          durationMinutes: quote.estimatedMinutes,
          fareCredits: quote.totalCredits,
          waitMinutes: 2,
        },
      ],
    };
  }

  const originStopInfo = findNearestBusStop(fromPos);
  const destStopInfo = findNearestBusStop(toPos);

  const legs: MultiModalJourneyLeg[] = [];
  const interchanges: string[] = [];

  if (originStopInfo.distanceM > 20) {
    const walkMin = Math.max(1, Math.round(originStopInfo.distanceM / 84));
    legs.push({
      mode: 'walk',
      routeName: 'Walk to Bus Stop',
      fromLabel: 'Current Location',
      toLabel: originStopInfo.stop.name,
      fromPos,
      toPos: { x: originStopInfo.stop.x, y: originStopInfo.stop.y, z: originStopInfo.stop.z },
      distanceMeters: Math.round(originStopInfo.distanceM),
      durationMinutes: walkMin,
      fareCredits: 0,
      waitMinutes: 0,
    });
  }

  // Try direct bus route first
  const sharedRoute = PUBLIC_BUS_ROUTES.find(
    (r) => r.stopIds.includes(originStopInfo.stop.id) && r.stopIds.includes(destStopInfo.stop.id)
  );

  if (sharedRoute && originStopInfo.stop.id !== destStopInfo.stop.id) {
    const sched = getPublicBusSchedule(sharedRoute.id, originStopInfo.stop.id, gameHour);
    const legDist = Math.round(
      Math.hypot(
        destStopInfo.stop.x - originStopInfo.stop.x,
        destStopInfo.stop.z - originStopInfo.stop.z
      ) * 1.18
    );
    const rideMin = Math.max(2, Math.round(legDist / (sharedRoute.cruiseSpeedMps * 60)));
    legs.push({
      mode: sharedRoute.scope === 'city' ? 'city_bus' : 'intercity_bus',
      routeCode: sharedRoute.code,
      routeName: sharedRoute.name,
      fromLabel: originStopInfo.stop.name,
      toLabel: destStopInfo.stop.name,
      fromPos: { x: originStopInfo.stop.x, y: originStopInfo.stop.y, z: originStopInfo.stop.z },
      toPos: { x: destStopInfo.stop.x, y: destStopInfo.stop.y, z: destStopInfo.stop.z },
      distanceMeters: legDist,
      durationMinutes: rideMin + (sched?.nextDepartureMinutes ?? 5),
      fareCredits: sharedRoute.fareCredits,
      waitMinutes: sched?.nextDepartureMinutes ?? 5,
    });
  } else if (originStopInfo.stop.id !== destStopInfo.stop.id) {
    // Check if Phase 31 Rail or Phase 33 Ferry connects the two settlements faster
    const originRail = originStopInfo.stop.linkedRailStationId
      ? RAILWAY_STATIONS.find((s) => s.id === originStopInfo.stop.linkedRailStationId)
      : RAILWAY_STATIONS.find(
          (s) => Math.hypot(s.x - originStopInfo.stop.x, s.z - originStopInfo.stop.z) < 900
        );
    const destRail = destStopInfo.stop.linkedRailStationId
      ? RAILWAY_STATIONS.find((s) => s.id === destStopInfo.stop.linkedRailStationId)
      : RAILWAY_STATIONS.find(
          (s) => Math.hypot(s.x - destStopInfo.stop.x, s.z - destStopInfo.stop.z) < 900
        );

    const originMarine = originStopInfo.stop.linkedMarineFacilityId
      ? ISLAND_MARINE_FACILITIES.find((f) => f.id === originStopInfo.stop.linkedMarineFacilityId)
      : undefined;
    const destMarine = destStopInfo.stop.linkedMarineFacilityId
      ? ISLAND_MARINE_FACILITIES.find((f) => f.id === destStopInfo.stop.linkedMarineFacilityId)
      : undefined;

    let usedIntermodalTrunk = false;

    if (preference !== 'bus_only' && originRail && destRail && originRail.id !== destRail.id) {
      const railPlan = computeRailJourney(originRail.id, destRail.id);
      if (railPlan && railPlan.reachable && railPlan.totalDistanceKm > 0) {
        usedIntermodalTrunk = true;
        interchanges.push(originRail.name, destRail.name);
        legs.push({
          mode: originRail.category === 'metro' ? 'metro' : 'rail',
          routeCode: railPlan.legs[0]?.corridorId ?? 'RAIL',
          routeName: `UrbanVerse Rail (${originRail.name} → ${destRail.name})`,
          fromLabel: originRail.name,
          toLabel: destRail.name,
          fromPos: { x: originRail.x, y: originRail.y, z: originRail.z },
          toPos: { x: destRail.x, y: destRail.y, z: destRail.z },
          distanceMeters: Math.round(railPlan.totalDistanceKm * 1000),
          durationMinutes: Math.max(3, Math.round(railPlan.estimatedMinutes)),
          fareCredits: railPlan.fareCredits,
          waitMinutes: 4,
        });
      }
    }

    if (!usedIntermodalTrunk && preference !== 'bus_only' && originMarine && destMarine && originMarine.id !== destMarine.id) {
      const seaPlan = computeMarineRoute(originMarine.id, destMarine.id);
      if (seaPlan && seaPlan.reachable && seaPlan.distanceKm > 0) {
        usedIntermodalTrunk = true;
        interchanges.push(originMarine.name, destMarine.name);
        legs.push({
          mode: 'ferry',
          routeCode: 'FERRY',
          routeName: `Coastal Passenger Ferry (${originMarine.name} → ${destMarine.name})`,
          fromLabel: originMarine.name,
          toLabel: destMarine.name,
          fromPos: { x: originMarine.dockX, y: originMarine.dockY, z: originMarine.dockZ },
          toPos: { x: destMarine.dockX, y: destMarine.dockY, z: destMarine.dockZ },
          distanceMeters: Math.round(seaPlan.distanceKm * 1000),
          durationMinutes: Math.max(5, Math.round(seaPlan.estimatedMinutes)),
          fareCredits: seaPlan.fareCredits || 14,
          waitMinutes: 6,
        });
      }
    }

    if (!usedIntermodalTrunk) {
      // Two-leg bus transfer via Vice Bay Central or Metrovale Grand Hub
      const hubStop =
        PUBLIC_BUS_STOP_BY_ID['bus_stop_ocean_central'] ??
        PUBLIC_BUS_STOP_BY_ID['bus_term_metrovale_grand'];
      const leg1Route =
        PUBLIC_BUS_ROUTES.find(
          (r) => r.stopIds.includes(originStopInfo.stop.id) && r.stopIds.includes(hubStop.id)
        ) ??
        PUBLIC_BUS_ROUTES.find((r) => r.stopIds.includes(originStopInfo.stop.id)) ??
        PUBLIC_BUS_ROUTES[0];
      const leg2Route =
        PUBLIC_BUS_ROUTES.find(
          (r) => r.stopIds.includes(hubStop.id) && r.stopIds.includes(destStopInfo.stop.id)
        ) ??
        PUBLIC_BUS_ROUTES.find((r) => r.stopIds.includes(destStopInfo.stop.id)) ??
        PUBLIC_BUS_ROUTES[8];

      if (hubStop.id !== originStopInfo.stop.id) {
        const d1 = Math.round(
          Math.hypot(hubStop.x - originStopInfo.stop.x, hubStop.z - originStopInfo.stop.z) * 1.18
        );
        legs.push({
          mode: leg1Route.scope === 'city' ? 'city_bus' : 'intercity_bus',
          routeCode: leg1Route.code,
          routeName: leg1Route.name,
          fromLabel: originStopInfo.stop.name,
          toLabel: hubStop.name,
          fromPos: { x: originStopInfo.stop.x, y: originStopInfo.stop.y, z: originStopInfo.stop.z },
          toPos: { x: hubStop.x, y: hubStop.y, z: hubStop.z },
          distanceMeters: d1,
          durationMinutes: Math.max(3, Math.round(d1 / (leg1Route.cruiseSpeedMps * 60))) + 5,
          fareCredits: leg1Route.fareCredits,
          waitMinutes: 5,
        });
        interchanges.push(hubStop.name);
      }

      if (hubStop.id !== destStopInfo.stop.id) {
        const d2 = Math.round(
          Math.hypot(destStopInfo.stop.x - hubStop.x, destStopInfo.stop.z - hubStop.z) * 1.18
        );
        legs.push({
          mode: leg2Route.scope === 'city' ? 'city_bus' : 'intercity_bus',
          routeCode: leg2Route.code,
          routeName: leg2Route.name,
          fromLabel: hubStop.name,
          toLabel: destStopInfo.stop.name,
          fromPos: { x: hubStop.x, y: hubStop.y, z: hubStop.z },
          toPos: { x: destStopInfo.stop.x, y: destStopInfo.stop.y, z: destStopInfo.stop.z },
          distanceMeters: d2,
          durationMinutes: Math.max(3, Math.round(d2 / (leg2Route.cruiseSpeedMps * 60))) + 6,
          fareCredits: leg2Route.fareCredits,
          waitMinutes: 6,
        });
      }
    }
  }

  if (destStopInfo.distanceM > 20) {
    const walkMin = Math.max(1, Math.round(destStopInfo.distanceM / 84));
    legs.push({
      mode: 'walk',
      routeName: 'Walk to Final Destination',
      fromLabel: destStopInfo.stop.name,
      toLabel: 'Destination',
      fromPos: { x: destStopInfo.stop.x, y: destStopInfo.stop.y, z: destStopInfo.stop.z },
      toPos,
      distanceMeters: Math.round(destStopInfo.distanceM),
      durationMinutes: walkMin,
      fareCredits: 0,
      waitMinutes: 0,
    });
  }

  const totalDistanceMeters = legs.reduce((acc, l) => acc + l.distanceMeters, 0);
  const totalDurationMinutes = legs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const totalFareCredits = legs.reduce((acc, l) => acc + l.fareCredits, 0);
  const transitLegs = legs.filter((l) => l.mode !== 'walk');
  const transferCount = Math.max(0, transitLegs.length - 1);

  return {
    valid: legs.length > 0,
    summary:
      transitLegs.length > 0
        ? `${transitLegs.map((l) => l.routeCode ?? l.mode.toUpperCase()).join(' → ')} (${totalDurationMinutes} min, $${totalFareCredits})`
        : `Walk ${totalDistanceMeters}m`,
    totalDistanceMeters,
    totalDurationMinutes,
    totalFareCredits,
    transferCount,
    interchangeNames: Array.from(new Set(interchanges)),
    legs,
  };
}

// ============================================================================
// 7. LIVE PUBLIC TRANSPORT SIMULATION ENGINE (BUSES, TAXIS, NPC PASSENGERS)
// ============================================================================

const TAXI_DRIVER_NAMES = [
  'Mateo Alvarez',
  'Rohan Bhatia',
  'Sienna Keller',
  'Kenji Sato',
  'Nadia Hassan',
  'Darius Okafor',
  'Camila Vargas',
  'Tomas Novak',
  'Amara Diallo',
  'Julian Reeves',
  'Hana Takahashi',
  'Omar Haddad',
  'Lydia Petrov',
  'Caleb Santos',
  'Priya Kulkarni',
  'Gavin Mercer',
  'Yuki Morita',
  'Felix Romero',
];

const PASSENGER_NAMES = [
  'Claire Benson',
  'Kieran Walsh',
  'Zara Lindqvist',
  'Haruto Aoki',
  'Bianca Conti',
  'Samir Farooq',
  'Talia Mendoza',
  'Henrik Olsen',
  'Mina Choi',
  'Devon Hayes',
  'Iris Delgado',
  'Leo Carvalho',
  'Naomi Richter',
  'Idris Ndiaye',
  'Freya Bergman',
  'Rhea Solis',
  'Bram Weber',
  'Alma Navarro',
  'Jonas Lindholm',
  'Kira Sato',
  'Elias Cruz',
  'Vera Novak',
  'Milo Costa',
  'Sora Kimura',
];

export class PublicTransportSimulationEngine {
  private readonly buses: ActiveBusVehicleState[] = [];
  private readonly taxis: ActiveTaxiVehicleState[] = [];
  private readonly passengers: NpcTransitPassengerState[] = [];
  private simTimeSec = 0;

  constructor() {
    this.initializeFleet();
    this.initializeTaxis();
    this.initializePassengers();
  }

  private initializeFleet(): void {
    PUBLIC_BUS_ROUTES.forEach((route, routeIdx) => {
      const poly = getBusRoutePolyline(route.id);
      const count = route.vehicleCount;
      for (let i = 0; i < count; i++) {
        // Stagger start positions across route so no buses stack at Vice Bay spawn or inside the main intersection
        let frac = (i / Math.max(1, count) + 0.28 + routeIdx * 0.11) % 1;
        let startDist = frac * poly.totalLengthM;
        let pose = samplePointOnPolyline(poly, startDist);
        if (Math.hypot(pose.x, pose.z) < 24 && poly.totalLengthM > 80) {
          startDist = (startDist + 34) % poly.totalLengthM;
          frac = startDist / poly.totalLengthM;
          pose = samplePointOnPolyline(poly, startDist);
        }
        // Three.js right-hand lane offset for forward vector (sin(h), cos(h)) is (-cos(h), +sin(h))
        const laneOffset = 3.2;
        const laneX = pose.x - Math.cos(pose.heading) * laneOffset;
        const laneZ = pose.z + Math.sin(pose.heading) * laneOffset;
        const nextStopIdx = Math.min(
          route.stopIds.length - 1,
          Math.floor(frac * route.stopIds.length)
        );
        const capacity =
          route.busCategory === 'mini_bus'
            ? 18
            : route.busCategory === 'intercity_coach' || route.busCategory === 'tourist_coach'
              ? 48
              : 38;
        this.buses.push({
          id: `bus_${route.id}_${i + 1}`,
          routeId: route.id,
          routeCode: route.code,
          busCategory: route.busCategory,
          colorNum: route.colorNum,
          accentHex: route.accentHex,
          x: laneX,
          y: groundHeightAt(laneX, laneZ),
          z: laneZ,
          heading: pose.heading,
          speedMps: route.cruiseSpeedMps * 0.85,
          phase: 'en_route',
          doorsOpen: false,
          dwellTimerSec: 0,
          currentStopIndex: nextStopIdx,
          nextStopId: route.stopIds[nextStopIdx] ?? route.originStopId,
          distanceAlongRouteM: startDist,
          direction: i % 2 === 0 ? 1 : route.circular ? 1 : -1,
          passengerCount: Math.min(capacity, 6 + ((i * 7 + route.code.length * 3) % 16)),
          capacity,
          stopsCompleted: 0,
          lodTier: 'far',
        });
      }
    });
  }

  private initializeTaxis(): void {
    TAXI_STANDS.forEach((stand, idx) => {
      const isViceBayCentral = stand.id === 'taxi_stand_vb_central';
      const isViceBayMarina = stand.id === 'taxi_stand_vb_marina';
      const startX = isViceBayCentral ? 3.4 : isViceBayMarina ? 42 + 2.8 : stand.x + 2.2;
      const startZ = isViceBayCentral ? 24 : isViceBayMarina ? 14 : stand.z;
      const heading = isViceBayCentral ? Math.PI : isViceBayMarina ? Math.PI : stand.headingRad;
      const isCruising = idx % 2 === 1;
      const targetX = startX;
      const targetZ = isViceBayCentral ? -92 : isViceBayMarina ? -68 : startZ + Math.cos(heading) * 60;
      this.taxis.push({
        id: `taxi_${stand.id}_1`,
        driverName: TAXI_DRIVER_NAMES[idx % TAXI_DRIVER_NAMES.length],
        serviceCategory: stand.serviceCategory,
        homeStandId: stand.id,
        x: startX,
        y: stand.y,
        z: startZ,
        heading,
        speedMps: 0,
        status: isCruising ? 'cruising' : 'waiting_at_stand',
        destinationLabel: stand.name,
        targetX: isCruising ? targetX : startX,
        targetZ: isCruising ? targetZ : startZ,
        occupied: idx % 3 === 1,
        fareMeterCredits: 0,
        waypointIndex: 0,
        waypoints: [],
        lodTier: 'far',
      });
    });
  }

  private initializePassengers(): void {
    for (let i = 0; i < PASSENGER_NAMES.length; i++) {
      const route = PUBLIC_BUS_ROUTES[i % PUBLIC_BUS_ROUTES.length];
      const originStopId = route.stopIds[i % route.stopIds.length];
      const destStopId = route.stopIds[(i + 1) % route.stopIds.length];
      const stop = PUBLIC_BUS_STOP_BY_ID[originStopId] ?? PUBLIC_BUS_STOPS[0];
      const angle = (i * 1.37) % (Math.PI * 2);
      const radius = 2.4 + (i % 4) * 1.2;
      this.passengers.push({
        id: `pt_pax_${i + 1}`,
        name: PASSENGER_NAMES[i],
        state: i % 3 === 0 ? 'walking_to_stop' : 'waiting',
        originStopId,
        destinationStopId: destStopId,
        assignedRouteId: route.id,
        assignedBusId: null,
        x: stop.x + Math.cos(angle) * radius,
        y: stop.y,
        z: stop.z + Math.sin(angle) * radius,
        heading: angle + Math.PI,
        waitSeconds: (i * 11) % 60,
        lodTier: 'far',
      });
    }
  }

  public step(
    dtSec: number,
    gameHour: number,
    playerPos?: { x: number; z: number },
    nsSignalState?: 'green' | 'amber' | 'yellow' | 'red'
  ): void {
    const dt = Math.min(0.5, Math.max(0.001, dtSec));
    this.simTimeSec += dt;
    const h = ((gameHour % 24) + 24) % 24;
    const isNight = h >= 23 || h < 5.5;

    // 1. Update Buses along real road polylines
    for (const bus of this.buses) {
      const route = PUBLIC_BUS_ROUTES.find((r) => r.id === bus.routeId);
      if (!route) continue;
      const poly = getBusRoutePolyline(route.id);

      const distToPlayer = playerPos
        ? Math.hypot(bus.x - playerPos.x, bus.z - playerPos.z)
        : 2000;
      bus.lodTier = distToPlayer < 260 ? 'near' : distToPlayer < 1200 ? 'medium' : 'far';

      // Night service pause when route has no night owl operation
      if (isNight && !route.isNightServiceAvailable && bus.phase === 'boarding') {
        bus.speedMps = 0;
        continue;
      }

      if (bus.phase === 'boarding') {
        bus.speedMps = 0;
        bus.doorsOpen = true;
        bus.dwellTimerSec -= dt;
        if (bus.dwellTimerSec <= 0) {
          bus.doorsOpen = false;
          bus.phase = 'departing';
          bus.stopsCompleted += 1;
          // Advance target stop
          if (route.circular) {
            bus.currentStopIndex = (bus.currentStopIndex + 1) % route.stopIds.length;
          } else {
            const nextIdx = bus.currentStopIndex + bus.direction;
            if (nextIdx >= route.stopIds.length) {
              bus.direction = -1;
              bus.currentStopIndex = Math.max(0, route.stopIds.length - 2);
            } else if (nextIdx < 0) {
              bus.direction = 1;
              bus.currentStopIndex = Math.min(route.stopIds.length - 1, 1);
            } else {
              bus.currentStopIndex = nextIdx;
            }
          }
          bus.nextStopId = route.stopIds[bus.currentStopIndex] ?? route.originStopId;
          // Exchange NPC passengers realistically
          const alighting = Math.min(bus.passengerCount, Math.floor((bus.stopsCompleted * 3) % 6));
          const boarding = Math.min(
            bus.capacity - (bus.passengerCount - alighting),
            2 + ((bus.stopsCompleted * 5) % 6)
          );
          bus.passengerCount = Math.max(0, Math.min(bus.capacity, bus.passengerCount - alighting + boarding));
        }
        continue;
      }

      const targetStopDist = poly.stopDistancesM[bus.currentStopIndex] ?? 0;
      const signedDelta = targetStopDist - bus.distanceAlongRouteM;

      // Handle wrap-around on circular routes
      let moveDir: 1 | -1 = bus.direction;
      let distRemaining = Math.abs(signedDelta);
      if (route.circular) {
        moveDir = 1;
        distRemaining =
          targetStopDist >= bus.distanceAlongRouteM
            ? targetStopDist - bus.distanceAlongRouteM
            : poly.totalLengthM - bus.distanceAlongRouteM + targetStopDist;
      } else {
        moveDir = signedDelta >= 0 ? 1 : -1;
      }

      if (distRemaining < 28) {
        bus.phase = 'approaching_stop';
        bus.speedMps = Math.max(3.0, route.cruiseSpeedMps * (distRemaining / 28));
      } else {
        bus.phase = 'en_route';
        bus.speedMps = route.cruiseSpeedMps;
      }

      // Safely yield if directly approaching the player on foot so a bus never clips the camera
      if (playerPos && distToPlayer < 13.5) {
        const toPlayerX = playerPos.x - bus.x;
        const toPlayerZ = playerPos.z - bus.z;
        const forwardDot = Math.sin(bus.heading) * toPlayerX + Math.cos(bus.heading) * toPlayerZ;
        if (forwardDot > 0) {
          bus.speedMps = 0;
          continue;
        }
      }

      // Respect Ocean Drive (X=0, Z=0) traffic signals and yield to buses ahead/in the intersection
      const busFwdX = Math.sin(bus.heading);
      const busFwdZ = Math.cos(bus.heading);
      const busRightX = -busFwdZ;
      const busRightZ = busFwdX;
      if (nsSignalState && Math.abs(bus.x) < 20 && Math.abs(bus.z) < 20) {
        const isNS = Math.abs(busFwdZ) > 0.7;
        const isEW = Math.abs(busFwdX) > 0.7;
        const approachingZ0 = isNS && Math.abs(bus.x) < 9 && Math.abs(bus.z) >= 7.5 && Math.abs(bus.z) <= 17 && bus.z * busFwdZ < 0;
        const approachingX0 = isEW && Math.abs(bus.z) < 9 && Math.abs(bus.x) >= 7.5 && Math.abs(bus.x) <= 17 && bus.x * busFwdX < 0;
        if ((approachingZ0 && nsSignalState === 'red') || (approachingX0 && nsSignalState === 'green')) {
          bus.speedMps = 0;
          continue;
        }
      }
      let shouldYieldToBus = false;
      const nextStepX = bus.x + busFwdX * 10;
      const nextStepZ = bus.z + busFwdZ * 10;
      const enteringCenterBox = Math.abs(bus.x) >= 9 || Math.abs(bus.z) >= 9
        ? Math.abs(nextStepX) < 10 && Math.abs(nextStepZ) < 10
        : false;
      for (const other of this.buses) {
        if (other.id === bus.id) continue;
        const odx = other.x - bus.x;
        const odz = other.z - bus.z;
        const fwd = odx * busFwdX + odz * busFwdZ;
        const lat = Math.abs(odx * busRightX + odz * busRightZ);
        if (fwd > 0.5 && fwd < 16.5 && lat < 3.8) {
          shouldYieldToBus = true;
          break;
        }
        if (enteringCenterBox && Math.abs(other.x) < 10 && Math.abs(other.z) < 10) {
          shouldYieldToBus = true;
          break;
        }
        if (
          enteringCenterBox &&
          Math.abs(other.x) < 16 &&
          Math.abs(other.z) < 16 &&
          other.id < bus.id &&
          Math.hypot(odx, odz) < 18
        ) {
          shouldYieldToBus = true;
          break;
        }
      }
      if (shouldYieldToBus) {
        bus.speedMps = 0;
        continue;
      }

      const stepDist = bus.speedMps * dt;
      if (stepDist >= distRemaining) {
        bus.distanceAlongRouteM = targetStopDist;
        const stopPose = samplePointOnPolyline(poly, targetStopDist);
        const finalHeading = moveDir === 1 ? stopPose.heading : stopPose.heading + Math.PI;
        bus.x = stopPose.x - Math.cos(finalHeading) * 3.2;
        bus.z = stopPose.z + Math.sin(finalHeading) * 3.2;
        bus.y = bus.lodTier === 'far' ? stopPose.y : groundHeightAt(bus.x, bus.z);
        bus.heading = finalHeading;
        bus.phase = 'boarding';
        bus.doorsOpen = true;
        bus.speedMps = 0;
        bus.dwellTimerSec = route.stopDwellSeconds;
      } else {
        bus.distanceAlongRouteM += moveDir * stepDist;
        if (route.circular) {
          if (bus.distanceAlongRouteM >= poly.totalLengthM) {
            bus.distanceAlongRouteM -= poly.totalLengthM;
          }
          if (bus.distanceAlongRouteM < 0) {
            bus.distanceAlongRouteM += poly.totalLengthM;
          }
        } else {
          bus.distanceAlongRouteM = Math.max(0, Math.min(poly.totalLengthM, bus.distanceAlongRouteM));
        }
        const pose = samplePointOnPolyline(poly, bus.distanceAlongRouteM);
        const finalHeading = moveDir === 1 ? pose.heading : pose.heading + Math.PI;
        bus.x = pose.x - Math.cos(finalHeading) * 3.2;
        bus.z = pose.z + Math.sin(finalHeading) * 3.2;
        bus.y = bus.lodTier === 'far' ? pose.y : groundHeightAt(bus.x, bus.z);
        bus.heading = finalHeading;
      }
    }

    // 2. Update Taxis strictly along road lanes (no cross-building diagonal circles)
    for (const taxi of this.taxis) {
      const distToPlayer = playerPos
        ? Math.hypot(taxi.x - playerPos.x, taxi.z - playerPos.z)
        : 2000;
      taxi.lodTier = distToPlayer < 240 ? 'near' : distToPlayer < 1000 ? 'medium' : 'far';

      if (taxi.status === 'waiting_at_stand') {
        taxi.speedMps = 0;
        continue;
      }

      const homeStand = TAXI_STANDS.find((s) => s.id === taxi.homeStandId) ?? TAXI_STANDS[0];
      const dx = taxi.targetX - taxi.x;
      const dz = taxi.targetZ - taxi.z;
      const dist = Math.hypot(dx, dz);
      const cruiseSpeed = taxi.serviceCategory === 'city_taxi' ? 10.5 : 14.5;

      // Yield cleanly if directly approaching the player, a red signal, or a bus/taxi ahead
      const taxiFwdX = Math.sin(taxi.heading);
      const taxiFwdZ = Math.cos(taxi.heading);
      const taxiRightX = -taxiFwdZ;
      const taxiRightZ = taxiFwdX;
      if (playerPos && distToPlayer < 7.5) {
        const fwdDot = taxiFwdX * (playerPos.x - taxi.x) + taxiFwdZ * (playerPos.z - taxi.z);
        if (fwdDot > 0) {
          taxi.speedMps = 0;
          continue;
        }
      }
      if (
        nsSignalState === 'red' &&
        Math.abs(taxi.x) < 9 &&
        Math.abs(taxi.z) >= 6.5 &&
        Math.abs(taxi.z) <= 13.5 &&
        Math.abs(taxiFwdZ) > 0.7 &&
        taxi.z * taxiFwdZ < 0
      ) {
        taxi.speedMps = 0;
        continue;
      }
      let yieldTaxi = false;
      for (const bus of this.buses) {
        const bdx = bus.x - taxi.x;
        const bdz = bus.z - taxi.z;
        const fwd = bdx * taxiFwdX + bdz * taxiFwdZ;
        const lat = Math.abs(bdx * taxiRightX + bdz * taxiRightZ);
        if (fwd > 0.5 && fwd < 14 && lat < 3.6) {
          yieldTaxi = true;
          break;
        }
      }
      if (!yieldTaxi) {
        for (const other of this.taxis) {
          if (other.id === taxi.id) continue;
          const odx = other.x - taxi.x;
          const odz = other.z - taxi.z;
          const fwd = odx * taxiFwdX + odz * taxiFwdZ;
          const lat = Math.abs(odx * taxiRightX + odz * taxiRightZ);
          if (fwd > 0.5 && fwd < 10 && lat < 2.8) {
            yieldTaxi = true;
            break;
          }
        }
      }
      if (yieldTaxi) {
        taxi.speedMps = 0;
        continue;
      }

      if (dist < 4) {
        // Flip direction cleanly along the opposite right-hand road lane
        if (homeStand.id === 'taxi_stand_vb_central') {
          const goingNorth = taxi.targetZ < 0;
          taxi.x = goingNorth ? -3.4 : 3.4;
          taxi.targetX = taxi.x;
          taxi.targetZ = goingNorth ? 116 : -92;
        } else if (homeStand.id === 'taxi_stand_vb_marina') {
          const goingNorth = taxi.targetZ < 0;
          taxi.x = goingNorth ? 39.2 : 44.8;
          taxi.targetX = taxi.x;
          taxi.targetZ = goingNorth ? 116 : -68;
        } else {
          const awayFromStart = Math.hypot(taxi.x - homeStand.x, taxi.z - homeStand.z) > 20;
          const axisX = Math.sin(homeStand.headingRad);
          const axisZ = Math.cos(homeStand.headingRad);
          const laneShift = awayFromStart ? -3.2 : 3.2;
          taxi.x = homeStand.x + (awayFromStart ? axisX * 60 : 0) - Math.cos(homeStand.headingRad) * laneShift;
          taxi.z = homeStand.z + (awayFromStart ? axisZ * 60 : 0) + Math.sin(homeStand.headingRad) * laneShift;
          taxi.targetX = homeStand.x + (awayFromStart ? 0 : axisX * 60) - Math.cos(homeStand.headingRad) * laneShift;
          taxi.targetZ = homeStand.z + (awayFromStart ? 0 : axisZ * 60) + Math.sin(homeStand.headingRad) * laneShift;
        }
        taxi.occupied = !taxi.occupied;
      } else {
        const move = Math.min(dist, cruiseSpeed * dt);
        taxi.x += (dx / dist) * move;
        taxi.z += (dz / dist) * move;
        if (taxi.lodTier !== 'far') {
          taxi.y = groundHeightAt(taxi.x, taxi.z);
        }
        taxi.heading = Math.atan2(dx, dz);
        taxi.speedMps = cruiseSpeed;
      }
    }

    // 3. Update NPC Passengers (LOD-aware lifecycle)
    for (const pax of this.passengers) {
      const distToPlayer = playerPos
        ? Math.hypot(pax.x - playerPos.x, pax.z - playerPos.z)
        : 2000;
      pax.lodTier = distToPlayer < 120 ? 'near' : distToPlayer < 450 ? 'medium' : 'far';

      const originStop = PUBLIC_BUS_STOP_BY_ID[pax.originStopId] ?? PUBLIC_BUS_STOPS[0];
      const destStop = PUBLIC_BUS_STOP_BY_ID[pax.destinationStopId] ?? PUBLIC_BUS_STOPS[1];

      if (pax.state === 'walking_to_stop') {
        const dx = originStop.x - pax.x;
        const dz = originStop.z - pax.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.0) {
          pax.state = 'waiting';
          pax.waitSeconds = 0;
        } else {
          const step = Math.min(dist, 1.45 * dt);
          pax.x += (dx / dist) * step;
          pax.z += (dz / dist) * step;
          pax.y = groundHeightAt(pax.x, pax.z);
          pax.heading = Math.atan2(dx, dz);
        }
      } else if (pax.state === 'waiting') {
        pax.waitSeconds += dt;
        const arrivedBus = this.buses.find(
          (b) =>
            b.routeId === pax.assignedRouteId &&
            b.phase === 'boarding' &&
            b.doorsOpen &&
            Math.hypot(b.x - originStop.x, b.z - originStop.z) < 28
        );
        if (arrivedBus && arrivedBus.passengerCount < arrivedBus.capacity) {
          pax.state = 'boarding';
          pax.assignedBusId = arrivedBus.id;
        }
      } else if (pax.state === 'boarding') {
        pax.state = 'riding';
      } else if (pax.state === 'riding') {
        const bus = this.buses.find((b) => b.id === pax.assignedBusId);
        if (bus) {
          pax.x = bus.x;
          pax.y = bus.y;
          pax.z = bus.z;
          pax.heading = bus.heading;
          if (
            bus.phase === 'boarding' &&
            bus.doorsOpen &&
            Math.hypot(bus.x - destStop.x, bus.z - destStop.z) < 28
          ) {
            pax.state = 'alighting';
            pax.assignedBusId = null;
          }
        } else {
          pax.state = 'waiting';
        }
      } else if (pax.state === 'alighting') {
        // Swap origin/destination and start next commuter cycle
        const oldOrigin = pax.originStopId;
        pax.originStopId = pax.destinationStopId;
        pax.destinationStopId = oldOrigin;
        pax.x = destStop.x + 2.5;
        pax.z = destStop.z + 2.5;
        pax.y = destStop.y;
        pax.state = 'walking_to_stop';
      }
    }
  }

  public dispatchTaxiToPlayer(
    playerPos: { x: number; z: number },
    destinationPos: { x: number; z: number },
    destinationLabel: string,
    gameHour = 12
  ): { taxi: ActiveTaxiVehicleState; quote: TaxiFareQuote } {
    let closest = this.taxis[0];
    let bestDist = Infinity;
    for (const t of this.taxis) {
      const d = Math.hypot(t.x - playerPos.x, t.z - playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        closest = t;
      }
    }
    const quote = calculateTaxiFare(
      playerPos,
      destinationPos,
      gameHour,
      closest.serviceCategory,
      closest.homeStandId
    );
    closest.status = 'carrying_passenger';
    closest.occupied = true;
    closest.targetX = destinationPos.x;
    closest.targetZ = destinationPos.z;
    closest.destinationLabel = destinationLabel;
    closest.fareMeterCredits = quote.totalCredits;
    return { taxi: closest, quote };
  }

  public getActiveBuses(): readonly ActiveBusVehicleState[] {
    return this.buses;
  }

  public getActiveTaxis(): readonly ActiveTaxiVehicleState[] {
    return this.taxis;
  }

  public getNpcPassengers(): readonly NpcTransitPassengerState[] {
    return this.passengers;
  }
}

export const globalPublicTransportEngine = new PublicTransportSimulationEngine();

// ============================================================================
// 8. IN-WORLD PUBLIC TRANSPORT INTERACTABLES (NATURAL WORLD INTERACTION)
// ============================================================================

export const PUBLIC_TRANSPORT_INTERACTABLES: PublicTransportInteractable[] = [
  ...PUBLIC_BUS_TERMINALS.map((term): PublicTransportInteractable => {
    const primaryRoute =
      PUBLIC_BUS_ROUTES.find((r) => r.stopIds.includes(term.id)) ?? PUBLIC_BUS_ROUTES[0];
    const nextStopId =
      primaryRoute.stopIds[(primaryRoute.stopIds.indexOf(term.id) + 1) % primaryRoute.stopIds.length];
    const nextStop = PUBLIC_BUS_STOP_BY_ID[nextStopId] ?? PUBLIC_BUS_STOPS[0];
    return {
      id: `int_pt_bus_${term.id}`,
      buildingId: term.id,
      buildingName: term.name,
      type: 'bus_stop',
      kind: 'bus_terminal',
      label: `${term.name} (${primaryRoute.code})`,
      promptAction: `Board ${primaryRoute.code} Bus → ${nextStop.name} ($${primaryRoute.fareCredits})`,
      x: term.x,
      y: term.y,
      z: term.z,
      radius: 6.5,
      stopId: term.id,
      targetPos: { x: nextStop.x, y: nextStop.y, z: nextStop.z },
      creditDelta: -primaryRoute.fareCredits,
      detailText: `Routes: ${term.servedRouteIds.length} · Accessible: ${term.wheelchairAccessible ? 'Yes' : 'No'} · ${primaryRoute.operatingHoursLabel}`,
      serviceMessage: `Boarded ${primaryRoute.code} (${primaryRoute.name}) to ${nextStop.name}. Fare: $${primaryRoute.fareCredits}.`,
    };
  }),
  ...TAXI_STANDS.map((stand): PublicTransportInteractable => {
    const destSettlement =
      stand.settlementId === 'vice_bay'
        ? ISLAND_SETTLEMENTS.find((s) => s.id === 'metrovale') ?? ISLAND_SETTLEMENTS[1]
        : ISLAND_SETTLEMENTS.find((s) => s.id === 'vice_bay') ?? ISLAND_SETTLEMENTS[0];
    const quote = calculateTaxiFare(
      { x: stand.x, z: stand.z },
      { x: destSettlement.x, z: destSettlement.z },
      12,
      stand.serviceCategory,
      stand.id
    );
    return {
      id: `int_pt_taxi_${stand.id}`,
      buildingId: stand.id,
      buildingName: stand.name,
      type: 'service_desk',
      kind: 'taxi_stand',
      label: `${stand.name}`,
      promptAction: `Hail Taxi → ${destSettlement.name} ($${quote.totalCredits})`,
      x: stand.x,
      y: stand.y,
      z: stand.z,
      radius: 5.5,
      taxiStandId: stand.id,
      targetPos: { x: destSettlement.x, y: groundHeightAt(destSettlement.x, destSettlement.z), z: destSettlement.z },
      creditDelta: -quote.totalCredits,
      detailText: `${stand.serviceCategory.replace('_', ' ')} · Base $${stand.baseFareCredits} + $${stand.perKmCredits}/km`,
      serviceMessage: `Taxi trip completed from ${stand.name} to ${destSettlement.name} (${quote.distanceKm} km, $${quote.totalCredits}).`,
    };
  }),
];

// ============================================================================
// 9. SELF-AUDIT FUNCTION FOR PHASE 34 COMPLETENESS
// ============================================================================

export function auditPublicTransportNetwork(): {
  valid: boolean;
  totalStops: number;
  totalTerminals: number;
  totalRoutes: number;
  cityRoutes: number;
  intercityRoutes: number;
  totalTaxiStands: number;
  totalInterchanges: number;
  coveredSettlementIds: string[];
  coveredBusCategories: BusVehicleCategory[];
  issues: string[];
} {
  const issues: string[] = [];
  const stopSet = new Set(PUBLIC_BUS_STOPS.map((s) => s.id));
  const railSet = new Set(RAILWAY_STATIONS.map((s) => s.id));
  const marineSet = new Set(ISLAND_MARINE_FACILITIES.map((f) => f.id));
  const airportSet = new Set(ISLAND_AIRPORTS.map((a) => a.id));

  for (const route of PUBLIC_BUS_ROUTES) {
    if (route.stopIds.length < 2) {
      issues.push(`Route ${route.id} has fewer than 2 stops`);
    }
    for (const sid of route.stopIds) {
      if (!stopSet.has(sid)) {
        issues.push(`Route ${route.id} references unknown stop ${sid}`);
      }
    }
    const poly = getBusRoutePolyline(route.id);
    if (poly.points.length < 2 || poly.totalLengthM <= 0) {
      issues.push(`Route ${route.id} has empty road polyline`);
    }
  }

  for (const stop of PUBLIC_BUS_STOPS) {
    if (stop.servedRouteIds.length === 0) {
      issues.push(`Bus stop ${stop.id} has no assigned route`);
    }
    if (stop.linkedRailStationId && !railSet.has(stop.linkedRailStationId)) {
      issues.push(`Bus stop ${stop.id} links invalid rail station ${stop.linkedRailStationId}`);
    }
    if (stop.linkedMarineFacilityId && !marineSet.has(stop.linkedMarineFacilityId)) {
      issues.push(`Bus stop ${stop.id} links invalid marine facility ${stop.linkedMarineFacilityId}`);
    }
    if (stop.linkedAirportId && !airportSet.has(stop.linkedAirportId)) {
      issues.push(`Bus stop ${stop.id} links invalid airport ${stop.linkedAirportId}`);
    }
  }

  const coveredSettlementIds = Array.from(new Set(PUBLIC_BUS_STOPS.map((s) => s.settlementId)));
  const coveredBusCategories = Array.from(new Set(PUBLIC_BUS_ROUTES.map((r) => r.busCategory)));

  return {
    valid: issues.length === 0,
    totalStops: PUBLIC_BUS_STOPS.length,
    totalTerminals: PUBLIC_BUS_TERMINALS.length,
    totalRoutes: PUBLIC_BUS_ROUTES.length,
    cityRoutes: PUBLIC_BUS_ROUTES.filter((r) => r.scope === 'city').length,
    intercityRoutes: PUBLIC_BUS_ROUTES.filter((r) => r.scope === 'intercity').length,
    totalTaxiStands: TAXI_STANDS.length,
    totalInterchanges: TRANSPORT_INTERCHANGES.length,
    coveredSettlementIds,
    coveredBusCategories,
    issues,
  };
}
