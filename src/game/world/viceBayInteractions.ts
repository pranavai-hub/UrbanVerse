import { Vector3Tuple } from '../../types/game';
import { VICE_BAY_BUILDINGS, VICE_BAY_CORE_BUILDINGS } from './cities/worldData';
import { PHASE6_PROPERTY_DATABASE } from '../economy/PropertySystem';
import { RAIL_INTERACTABLES } from '../transport/railwayMetroNetwork';
import { AVIATION_INTERACTABLES } from '../transport/aviationNetwork';
import { MARINE_INTERACTABLES } from '../transport/marineNetwork';
import { PUBLIC_TRANSPORT_INTERACTABLES } from '../transport/publicTransportNetwork';

export type ViceBayInteractableType =
  | 'door'
  | 'elevator'
  | 'elevator_portal'
  | 'seat'
  | 'computer'
  | 'bank_atm'
  | 'restaurant'
  | 'hospital_care'
  | 'garage_service'
  | 'bus_stop'
  | 'for_sale_sign'
  | 'real_estate_office'
  | 'residence_bed'
  | 'residence_wardrobe'
  | 'residence_safe'
  | 'court_kiosk'
  | 'service_desk'
  | 'shop_counter';

export interface ViceBayInteractable {
  id: string;
  buildingId: string;
  buildingName: string;
  type: ViceBayInteractableType;
  kind?: string;
  label: string;
  promptAction: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Optional property ID for for-sale signs and residence interior amenities */
  propertyId?: string;
  /** Optional facing yaw in radians (used for sitting orientation or door hinge) */
  facingYaw?: number;
  /** Optional target destination (for bus stops or elevators) */
  targetFloor?: 0 | 1;
  targetY?: number;
  targetPos?: Vector3Tuple;
  /** Optional service cost or reward */
  creditDelta?: number;
  healthRestore?: number;
  detailText?: string;
  serviceMessage?: string;
  shopId?: string;
}

export interface ViceBayBusStop {
  id: string;
  name: string;
  district?: string;
  districtName?: string;
  pos: Vector3Tuple;
  nextStopId: string;
  nextStopLabel: string;
  destinationLabel?: string;
  fareCredits: number;
  fare?: number;
}

export const ELEVATOR_UPPER_FLOOR_Y = 4.2;

export const VICE_BAY_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_ocean_central',
    name: 'Ocean Drive Downtown Transit Hub',
    district: 'Ocean Drive Promenade',
    pos: { x: 10.5, y: 0, z: 12 },
    nextStopId: 'bus_stop_hospital_north',
    nextStopLabel: 'Vice Bay General Hospital & Police Plaza',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_hospital_north',
    name: 'Vice Bay General Hospital & Civic North',
    district: 'North Civic Quarter',
    pos: { x: -10.5, y: 0, z: -55 },
    nextStopId: 'bus_stop_marina_waterfront',
    nextStopLabel: 'Vice Bay Marina & Bayview Park',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_marina_waterfront',
    name: 'Bayview Park & Marina Waterfront Stop',
    district: 'Vice Bay Beach & Marina Pier',
    pos: { x: 42, y: 0, z: 8 },
    nextStopId: 'bus_stop_harbour_south',
    nextStopLabel: 'Central Bank, Solstice Club & Parking Garage',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_harbour_south',
    name: 'South Harbour, Bank & Fire Station Stop',
    district: 'Financial District',
    pos: { x: -10.5, y: 0, z: 58 },
    nextStopId: 'bus_stop_civic_city_hall',
    nextStopLabel: 'City Hall & Harbour Customs Terminal',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_civic_city_hall',
    name: 'City Hall & Harbour Customs Stop',
    district: 'Government & Civic District',
    pos: { x: 10.5, y: 0, z: 104 },
    nextStopId: 'bus_stop_entertainment_south',
    nextStopLabel: 'Starlight Theater & Oceanfront Bistro',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_entertainment_south',
    name: 'Starlight Theater & Bistro Plaza Stop',
    district: 'Entertainment District',
    pos: { x: -10.5, y: 0, z: 136 },
    nextStopId: 'bus_stop_retail_west',
    nextStopLabel: 'Coral Galleria & Retail Boulevard',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_retail_west',
    name: 'Coral Galleria & Shopping District Stop',
    district: 'Shopping & Retail District',
    pos: { x: -50.5, y: 0, z: 20 },
    nextStopId: 'bus_stop_tech_west',
    nextStopLabel: 'Emerald Ridge & Tech Hub Corridor',
    fareCredits: 5,
  },
  {
    id: 'bus_stop_tech_west',
    name: 'West Route 1 & Tech Corridor Stop',
    district: 'Technology & Office District',
    pos: { x: -50.5, y: 0, z: -42 },
    nextStopId: 'bus_stop_ocean_central',
    nextStopLabel: 'Ocean Drive Downtown Transit Hub',
    fareCredits: 5,
  },
];

const ALL_ENTERABLE_VICE_BAY_BUILDINGS = VICE_BAY_BUILDINGS.filter(
  (b) => b.enterable && (b.region === 'vice_bay' || b.region === 'vice_bay_metro')
);

/**
 * Generates interactive hinged doors for all enterable Vice Bay buildings (12 core + 6 metro landmarks).
 */
const BUILDING_DOOR_INTERACTABLES: ViceBayInteractable[] = ALL_ENTERABLE_VICE_BAY_BUILDINGS.map((b) => {
  const door = b.walkInDoor ?? {
    x: b.interiorDoor?.x ?? (b.minX + b.maxX) / 2,
    z: b.interiorDoor?.z ?? (b.minZ + b.maxZ) / 2,
    radius: b.interiorDoor?.radius ?? 3.4,
    side: b.interiorDoorSide ?? 'west',
  };
  return {
    id: `door_${b.id}`,
    buildingId: b.id,
    buildingName: b.name,
    type: 'door' as const,
    label: `${b.name} Entrance Door`,
    promptAction: 'Open / Close Entrance Door',
    x: door.x,
    y: 0,
    z: door.z,
    radius: 3.6,
    detailText: `Interactive hinged entrance connecting ${b.name} to the Vice Bay street sidewalk.`,
  };
});

/**
 * Elevators & staircases inside multi-floor Vice Bay buildings (Ground Lobby Y=0 <-> Floor 2 Mezzanine Y=4.2).
 */
const BUILDING_ELEVATORS: ViceBayInteractable[] = [
  // Aethelgard Bay Tower
  {
    id: 'elev_aethelgard_g',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Bay Tower',
    type: 'elevator',
    label: 'Aethelgard Executive Elevator (Lobby -> Floor 2)',
    promptAction: 'Take Elevator to Executive Floor 2',
    x: -31.5,
    y: 0,
    z: -26.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -29.5, y: ELEVATOR_UPPER_FLOOR_Y, z: -26.5 },
  },
  {
    id: 'elev_aethelgard_f2',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Bay Tower',
    type: 'elevator',
    label: 'Aethelgard Executive Elevator (Floor 2 -> Lobby)',
    promptAction: 'Take Elevator to Ground Lobby',
    x: -31.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -26.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -29.5, y: 0, z: -26.5 },
  },
  // Veridian Lofts Residence
  {
    id: 'elev_veridian_g',
    buildingId: 'bldg_veridian_residences',
    buildingName: 'Veridian Lofts Residence',
    type: 'elevator',
    label: 'Veridian Residential Lift (Lobby -> Loft Suite)',
    promptAction: 'Take Lift to Upper Apartment Suite',
    x: -52.5,
    y: 0,
    z: -27.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -50.2, y: ELEVATOR_UPPER_FLOOR_Y, z: -27.5 },
  },
  {
    id: 'elev_veridian_f2',
    buildingId: 'bldg_veridian_residences',
    buildingName: 'Veridian Lofts Residence',
    type: 'elevator',
    label: 'Veridian Residential Lift (Loft Suite -> Lobby)',
    promptAction: 'Take Lift to Ground Lounge',
    x: -52.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -27.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -50.2, y: 0, z: -27.5 },
  },
  // Grand Vice Bay Hotel
  {
    id: 'elev_hotel_g',
    buildingId: 'bldg_palm_hotel',
    buildingName: 'Grand Vice Bay Hotel',
    type: 'elevator',
    label: 'Grand Hotel Panoramic Lift (Lobby -> Suites Floor)',
    promptAction: 'Take Lift to Oceanview Suites Floor',
    x: -31.5,
    y: 0,
    z: 14.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -29.2, y: ELEVATOR_UPPER_FLOOR_Y, z: 14.5 },
  },
  {
    id: 'elev_hotel_f2',
    buildingId: 'bldg_palm_hotel',
    buildingName: 'Grand Vice Bay Hotel',
    type: 'elevator',
    label: 'Grand Hotel Panoramic Lift (Suites -> Lobby)',
    promptAction: 'Take Lift to Grand Lobby',
    x: -31.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 14.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -29.2, y: 0, z: 14.5 },
  },
  // Horizon Coastal College & Media HQ
  {
    id: 'elev_college_g',
    buildingId: 'bldg_horizon_media',
    buildingName: 'Horizon Coastal College & Media HQ',
    type: 'elevator',
    label: 'Campus Lift (Atrium -> Lecture & Broadcast Deck)',
    promptAction: 'Take Lift to Lecture Hall & Media Lab',
    x: -31.5,
    y: 0,
    z: -67.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -29.2, y: ELEVATOR_UPPER_FLOOR_Y, z: -67.5 },
  },
  {
    id: 'elev_college_f2',
    buildingId: 'bldg_horizon_media',
    buildingName: 'Horizon Coastal College & Media HQ',
    type: 'elevator',
    label: 'Campus Lift (Lecture Deck -> Ground Atrium)',
    promptAction: 'Take Lift to Ground Atrium',
    x: -31.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -67.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -29.2, y: 0, z: -67.5 },
  },
  // Vice Bay Police Station
  {
    id: 'elev_police_g',
    buildingId: 'bldg_marina_condos',
    buildingName: 'Vice Bay Police Station & Safety Precinct',
    type: 'elevator',
    label: 'Precinct Lift (Front Desk -> Command Briefing)',
    promptAction: 'Take Lift to Tactical Briefing Floor',
    x: 33.5,
    y: 0,
    z: -67.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: 31.2, y: ELEVATOR_UPPER_FLOOR_Y, z: -67.5 },
  },
  {
    id: 'elev_police_f2',
    buildingId: 'bldg_marina_condos',
    buildingName: 'Vice Bay Police Station & Safety Precinct',
    type: 'elevator',
    label: 'Precinct Lift (Command -> Front Desk)',
    promptAction: 'Take Lift to Ground Precinct Lobby',
    x: 33.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -67.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: 31.2, y: 0, z: -67.5 },
  },
  // Vice Bay Central Bank
  {
    id: 'elev_bank_g',
    buildingId: 'bldg_harbour_exchange',
    buildingName: 'Vice Bay Central Bank & Trade Center',
    type: 'elevator',
    label: 'Central Bank Lift (Teller Hall -> Trading Floor)',
    promptAction: 'Take Lift to Trading Floor & Vault Mezzanine',
    x: -31.5,
    y: 0,
    z: 54.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -29.2, y: ELEVATOR_UPPER_FLOOR_Y, z: 54.5 },
  },
  {
    id: 'elev_bank_f2',
    buildingId: 'bldg_harbour_exchange',
    buildingName: 'Vice Bay Central Bank & Trade Center',
    type: 'elevator',
    label: 'Central Bank Lift (Trading Floor -> Teller Hall)',
    promptAction: 'Take Lift to Ground Teller Hall',
    x: -31.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 54.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -29.2, y: 0, z: 54.5 },
  },
  // Vice Bay General Hospital
  {
    id: 'elev_hospital_g',
    buildingId: 'bldg_vice_hospital',
    buildingName: 'Vice Bay General Hospital',
    type: 'elevator',
    label: 'Hospital Lift (ER Reception -> Recovery Ward)',
    promptAction: 'Take Lift to Upper Recovery Ward',
    x: -52.5,
    y: 0,
    z: -67.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -50.2, y: ELEVATOR_UPPER_FLOOR_Y, z: -67.5 },
  },
  {
    id: 'elev_hospital_f2',
    buildingId: 'bldg_vice_hospital',
    buildingName: 'Vice Bay General Hospital',
    type: 'elevator',
    label: 'Hospital Lift (Recovery Ward -> ER Reception)',
    promptAction: 'Take Lift to Ground Emergency Lobby',
    x: -52.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -67.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -50.2, y: 0, z: -67.5 },
  },
  // Vice Bay City Hall & Civic Center
  {
    id: 'elev_city_hall_g',
    buildingId: 'bldg_vb_city_hall',
    buildingName: 'Vice Bay City Hall & Civic Center',
    type: 'elevator',
    label: 'City Hall Civic Lift (Rotunda -> Council Chamber)',
    promptAction: 'Take Lift to Council Chamber Floor 2',
    x: -31.5,
    y: 0,
    z: 98.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -29.2, y: ELEVATOR_UPPER_FLOOR_Y, z: 98.5 },
  },
  {
    id: 'elev_city_hall_f2',
    buildingId: 'bldg_vb_city_hall',
    buildingName: 'Vice Bay City Hall & Civic Center',
    type: 'elevator',
    label: 'City Hall Civic Lift (Council Chamber -> Rotunda)',
    promptAction: 'Take Lift to Ground Civic Rotunda',
    x: -31.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 98.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -29.2, y: 0, z: 98.5 },
  },
  // Aether Tech & Innovation Center
  {
    id: 'elev_tech_hub_g',
    buildingId: 'bldg_vb_tech_hub',
    buildingName: 'Aether Tech & Innovation Center',
    type: 'elevator',
    label: 'Aether Tech Glass Lift (Atrium -> R&D Lab Floor 2)',
    promptAction: 'Take Lift to R&D Lab Deck',
    x: -48.5,
    y: 0,
    z: 98.5,
    radius: 2.8,
    targetFloor: 1,
    targetPos: { x: -46.2, y: ELEVATOR_UPPER_FLOOR_Y, z: 98.5 },
  },
  {
    id: 'elev_tech_hub_f2',
    buildingId: 'bldg_vb_tech_hub',
    buildingName: 'Aether Tech & Innovation Center',
    type: 'elevator',
    label: 'Aether Tech Glass Lift (R&D Lab -> Atrium)',
    promptAction: 'Take Lift to Ground Atrium',
    x: -48.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 98.5,
    radius: 2.8,
    targetFloor: 0,
    targetPos: { x: -46.2, y: 0, z: 98.5 },
  },
];

/**
 * Interactive seating across residential apartments, hotels, cafés, restaurants, public services, and Bayview Park.
 */
const INTERACTIVE_SEATS: ViceBayInteractable[] = [
  {
    id: 'seat_veridian_sofa',
    buildingId: 'bldg_veridian_residences',
    buildingName: 'Veridian Lofts Residence',
    type: 'seat',
    label: 'Veridian Designer Lounge Sofa',
    promptAction: 'Sit on Living Room Sofa',
    x: -49.5,
    y: 0,
    z: -20,
    radius: 2.4,
    facingYaw: Math.PI / 2,
  },
  {
    id: 'seat_aethelgard_lounge',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Bay Tower',
    type: 'seat',
    label: 'Aethelgard Atrium Leather Sofa',
    promptAction: 'Sit in Corporate Lobby Lounge',
    x: -21,
    y: 0,
    z: -25.5,
    radius: 2.4,
    facingYaw: 0,
  },
  {
    id: 'seat_hotel_sofa',
    buildingId: 'bldg_palm_hotel',
    buildingName: 'Grand Vice Bay Hotel',
    type: 'seat',
    label: 'Grand Hotel Velvet Lounge Chair',
    promptAction: 'Relax in Hotel Lobby Lounge',
    x: -25,
    y: 0,
    z: 25,
    radius: 2.4,
    facingYaw: -Math.PI / 2,
  },
  {
    id: 'seat_coral_cafe',
    buildingId: 'bldg_coral_mall',
    buildingName: 'Coral Galleria Mall, Market & Espresso Bar',
    type: 'seat',
    label: 'Coral Espresso Bar Bistro Chair',
    promptAction: 'Sit at Espresso Café Table',
    x: -48,
    y: 0,
    z: 25,
    radius: 2.4,
    facingYaw: Math.PI,
  },
  {
    id: 'seat_solstice_dining',
    buildingId: 'bldg_solstice_club',
    buildingName: 'Solstice Bay Restaurant & Marina Club',
    type: 'seat',
    label: 'Solstice Waterfront Dining Table',
    promptAction: 'Sit at Waterfront Dining Table',
    x: 25,
    y: 0,
    z: 59,
    radius: 2.5,
    facingYaw: Math.PI / 2,
  },
  {
    id: 'seat_hospital_waiting',
    buildingId: 'bldg_vice_hospital',
    buildingName: 'Vice Bay General Hospital',
    type: 'seat',
    label: 'Hospital Reception Waiting Bench',
    promptAction: 'Sit in Hospital Waiting Area',
    x: -48,
    y: 0,
    z: -55,
    radius: 2.4,
    facingYaw: Math.PI,
  },
  {
    id: 'seat_police_bench',
    buildingId: 'bldg_marina_condos',
    buildingName: 'Vice Bay Police Station & Safety Precinct',
    type: 'seat',
    label: 'Precinct Lobby Bench',
    promptAction: 'Sit on Precinct Waiting Bench',
    x: 24,
    y: 0,
    z: -55,
    radius: 2.4,
    facingYaw: Math.PI,
  },
  {
    id: 'seat_college_desk',
    buildingId: 'bldg_horizon_media',
    buildingName: 'Horizon Coastal College & Media HQ',
    type: 'seat',
    label: 'Coastal College Lecture Seat',
    promptAction: 'Sit at College Study Desk',
    x: -24,
    y: 0,
    z: -55,
    radius: 2.4,
    facingYaw: Math.PI,
  },
  {
    id: 'seat_bank_lounge',
    buildingId: 'bldg_harbour_exchange',
    buildingName: 'Vice Bay Central Bank & Trade Center',
    type: 'seat',
    label: 'Central Bank Advisory Lounge',
    promptAction: 'Sit in Bank Client Lounge',
    x: -22,
    y: 0,
    z: 66,
    radius: 2.4,
    facingYaw: Math.PI,
  },
  {
    id: 'seat_park_bench_north',
    buildingId: 'park_bayview_botanical',
    buildingName: 'Bayview Botanical Park',
    type: 'seat',
    label: 'Bayview Park Fountain Bench',
    promptAction: 'Sit on Park Bench',
    x: 27,
    y: 0,
    z: 14.5,
    radius: 2.5,
    facingYaw: 0,
  },
  {
    id: 'seat_park_bench_south',
    buildingId: 'park_bayview_botanical',
    buildingName: 'Bayview Botanical Park',
    type: 'seat',
    label: 'Bayview Playground Overlook Bench',
    promptAction: 'Sit by Park Playground',
    x: 27,
    y: 0,
    z: 27.5,
    radius: 2.5,
    facingYaw: Math.PI,
  },
  {
    id: 'seat_city_hall_gallery',
    buildingId: 'bldg_vb_city_hall',
    buildingName: 'Vice Bay City Hall & Civic Center',
    type: 'seat',
    label: 'City Hall Council Gallery Seat',
    promptAction: 'Sit in City Council Rotunda',
    x: -22,
    y: 0,
    z: 109,
    radius: 2.4,
    facingYaw: Math.PI,
  },
  {
    id: 'seat_starlight_velvet',
    buildingId: 'bldg_vb_starlight_theater',
    buildingName: 'Starlight Entertainment Theater & Arcade',
    type: 'seat',
    label: 'Starlight Theater Velvet Cinema Row',
    promptAction: 'Take a Seat in Starlight Theater',
    x: -25,
    y: 0,
    z: 136,
    radius: 2.5,
    facingYaw: -Math.PI / 2,
  },
  {
    id: 'seat_bistro_booth',
    buildingId: 'bldg_vb_seaside_bistro',
    buildingName: 'Oceanfront Bistro & Artisanal Bakery',
    type: 'seat',
    label: 'Oceanfront Bistro Window Booth',
    promptAction: 'Sit at Bakery Café Booth',
    x: 24,
    y: 0,
    z: 139,
    radius: 2.4,
    facingYaw: 0,
  },
];

/**
 * Computers, ATMs, restaurants, hospital checkup, garage repair/customisation, and public bus stops.
 */
const EQUIPMENT_AND_SERVICES: ViceBayInteractable[] = [
  // Computers & Civic Equipment
  {
    id: 'comp_aethelgard_exec',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Bay Tower',
    type: 'computer',
    label: 'Aethelgard Corporate Market Terminal',
    promptAction: 'Inspect Vice Bay Financial Terminal',
    x: -25,
    y: 0,
    z: -21,
    radius: 2.6,
    detailText: 'Vice Bay Stock Index +2.4% · Downtown occupancy 96% · Marina Cargo active.',
  },
  {
    id: 'comp_police_cad',
    buildingId: 'bldg_marina_condos',
    buildingName: 'Vice Bay Police Station & Safety Precinct',
    type: 'computer',
    label: 'Vice Bay Police CAD Dispatch & Fine Desk',
    promptAction: 'Open Precinct Services, Incident Log & Fine Clearance',
    x: 26,
    y: 0,
    z: -62,
    radius: 2.8,
    detailText: 'Connected to Vice Bay Police CAD Dispatch & Law Enforcement Hub.',
  },
  {
    id: 'court_vice_bay_kiosk',
    buildingId: 'bldg_marina_condos',
    buildingName: 'Vice Bay Municipal Court & Civic Justice Annex',
    type: 'court_kiosk',
    label: 'Vice Bay Municipal Court Clerk & Hearings Kiosk',
    promptAction: 'Open Municipal Court Docket, Fines & Community Service',
    x: 34,
    y: 0,
    z: -48,
    radius: 3.0,
    detailText: 'Welcome to Vice Bay Municipal Court — pay fines, schedule hearings, or sign up for Civic Community Service.',
  },
  {
    id: 'comp_fire_alarm',
    buildingId: 'bldg_vice_fire_station',
    buildingName: 'Vice Bay Fire Station #1',
    type: 'computer',
    label: 'Fire Station #1 Emergency Dispatch Board',
    promptAction: 'Inspect Fire & Rescue Readiness & Dispatch Console',
    x: -48,
    y: 0,
    z: 61,
    radius: 2.8,
    detailText: 'Engine 1 & Ladder 4 fully fueled · Connected to Island Emergency Dispatch.',
  },
  {
    id: 'comp_college_terminal',
    buildingId: 'bldg_horizon_media',
    buildingName: 'Horizon Coastal College & Media HQ',
    type: 'computer',
    label: 'Coastal College Broadcast & Research Desk',
    promptAction: 'Use College Research Computer',
    x: -25,
    y: 0,
    z: -61,
    radius: 2.6,
    detailText: 'Vice Bay Urban Planning Archive loaded · Marine Biology & Journalism lectures in session.',
  },
  {
    id: 'comp_hotel_concierge',
    buildingId: 'bldg_palm_hotel',
    buildingName: 'Grand Vice Bay Hotel',
    type: 'computer',
    label: 'Grand Vice Bay Hotel Concierge & Suite Booking',
    promptAction: 'Book Oceanview Penthouse Suite ($180 · Full Restore)',
    x: -24,
    y: 0,
    z: 18,
    radius: 2.8,
    creditDelta: -180,
    healthRestore: 100,
    detailText: 'Checked into Grand Vice Bay Hotel Oceanview Suite with Concierge Matteo Bellini — Energy & Stamina restored.',
  },
  {
    id: 'comp_city_admin_desk',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Bay Tower',
    type: 'computer',
    label: 'Vice Bay City Administration & Public Works Console',
    promptAction: 'Log Municipal Road & Waste Maintenance Audit (+$120)',
    x: -20,
    y: 0,
    z: -16,
    radius: 2.8,
    creditDelta: 120,
    detailText: 'Supervisor Carlos Mendez verified Ocean Drive road maintenance & municipal sanitation schedule (+$120 Civic Stipend).',
  },
  {
    id: 'bank_atm_central',
    buildingId: 'bldg_harbour_exchange',
    buildingName: 'Vice Bay Central Bank & Trade Center',
    type: 'bank_atm',
    label: 'Vice Bay Central Bank ATM & Teller',
    promptAction: 'Claim Daily Banking Dividend (+$150)',
    x: -25,
    y: 0,
    z: 60,
    radius: 2.8,
    creditDelta: 150,
    detailText: 'Vice Bay Central Bank account verified — $150 municipal interest credited.',
  },
  // Restaurants, Cafés, Supermarkets & Entertainment Venues
  {
    id: 'rest_solstice_dining',
    buildingId: 'bldg_solstice_club',
    buildingName: 'Solstice Bay Restaurant & Marina Club',
    type: 'restaurant',
    label: 'Solstice Bay Waterfront Chef Counter',
    promptAction: 'Order Coastal Bistro Meal ($25 · Full Restore)',
    x: 29,
    y: 0,
    z: 58,
    radius: 3.0,
    creditDelta: -25,
    healthRestore: 100,
    detailText: 'Served freshly grilled Vice Bay Snapper & citrus tonic at Solstice Marina Club.',
  },
  {
    id: 'comp_solstice_stage',
    buildingId: 'bldg_solstice_club',
    buildingName: 'Solstice Bay Restaurant & Marina Club',
    type: 'computer',
    label: 'Solstice Starlight Entertainment Stage & VIP Host',
    promptAction: 'Enjoy Waterfront Live Acoustic Set ($40 · Full Restore)',
    x: 21,
    y: 0,
    z: 63,
    radius: 2.8,
    creditDelta: -40,
    healthRestore: 100,
    detailText: 'Attended live waterfront acoustic evening at Solstice Marina Club — morale & stamina restored.',
  },
  {
    id: 'rest_coral_espresso',
    buildingId: 'bldg_coral_mall',
    buildingName: 'Coral Galleria Mall, Market & Espresso Bar',
    type: 'restaurant',
    label: 'Coral Galleria Espresso & Bakery Counter',
    promptAction: 'Order Artisan Espresso & Pastry ($12)',
    x: -51,
    y: 0,
    z: 16,
    radius: 2.8,
    creditDelta: -12,
    healthRestore: 100,
    detailText: 'Fresh double espresso & butter croissant served by Lucas Silva at Coral Galleria.',
  },
  {
    id: 'market_coral_groceries',
    buildingId: 'bldg_coral_mall',
    buildingName: 'Coral Galleria Mall, Market & Espresso Bar',
    type: 'restaurant',
    label: 'Coral Galleria Fresh Supermarket Checkout',
    promptAction: 'Purchase Organic Grocery Basket ($35 · Full Restore)',
    x: -45,
    y: 0,
    z: 14,
    radius: 2.8,
    creditDelta: -35,
    healthRestore: 100,
    detailText: 'Store Manager Meera Patel bagged fresh Greenfield Farms organic produce & provisions.',
  },
  // Hospital Medical Checkup
  {
    id: 'hosp_triage_desk',
    buildingId: 'bldg_vice_hospital',
    buildingName: 'Vice Bay General Hospital',
    type: 'hospital_care',
    label: 'Vice Bay General Hospital Medical Triage',
    promptAction: 'Receive Free Civic Medical Checkup (100% Health)',
    x: -48,
    y: 0,
    z: -62,
    radius: 3.0,
    creditDelta: 0,
    healthRestore: 100,
    detailText: 'Dr. Priya Nair completed a full health checkup — vitals optimal (100%).',
  },
  // Underground Parking & Service Garage + Showroom Tuning
  {
    id: 'garage_service_underground',
    buildingId: 'bldg_vice_parking_garage',
    buildingName: 'Vice Bay Underground Parking & Service Garage',
    type: 'garage_service',
    label: 'Underground Parking Hydraulic Service Lift',
    promptAction: 'Service, Refuel & Customise Vehicle',
    x: 26,
    y: 0,
    z: 85,
    radius: 3.6,
    detailText: 'Vehicle inspected, refueled to 100%, and connected to Vice Bay Garage Customiser.',
  },
  {
    id: 'garage_service_apex',
    buildingId: 'bldg_apex_showroom',
    buildingName: 'Apex Luxury Showroom & Tuning Shop',
    type: 'garage_service',
    label: 'Apex Performance Diagnostic Console',
    promptAction: 'Open Vehicle Showroom & Tuning Bay',
    x: 26,
    y: 0,
    z: -20,
    radius: 3.2,
    detailText: 'Connected to Apex Luxury Showroom vehicle tuning & colour customisation.',
  },
  // Upper Floor (Floor 2, Y = 4.2) Interactive Terminals, Recovery Wards & Penthouse Lounges
  {
    id: 'comp_aethelgard_f2',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Bay Tower',
    type: 'computer',
    label: 'Floor 2 Executive Boardroom Strategy Terminal',
    promptAction: 'Access Executive Strategy Terminal (Floor 2)',
    x: -25,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -25,
    radius: 2.8,
    detailText: 'Aethelgard Tower 2F Boardroom: Vice Bay Downtown infrastructure telemetry nominal.',
  },
  {
    id: 'seat_veridian_f2_sofa',
    buildingId: 'bldg_veridian_residences',
    buildingName: 'Veridian Lofts Residence',
    type: 'seat',
    label: 'Loft Suite Floor 2 Study Sofa',
    promptAction: 'Relax in Apartment Suite (Floor 2)',
    x: -51.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -16,
    radius: 2.6,
    facingYaw: 0,
  },
  {
    id: 'seat_hotel_f2_suite',
    buildingId: 'bldg_palm_hotel',
    buildingName: 'Grand Vice Bay Hotel',
    type: 'seat',
    label: 'Grand Hotel Floor 2 Oceanview Penthouse Lounge',
    promptAction: 'Relax in Oceanview Penthouse Suite (Floor 2)',
    x: -28,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 22,
    radius: 2.8,
    facingYaw: Math.PI / 2,
  },
  {
    id: 'hosp_f2_recovery',
    buildingId: 'bldg_vice_hospital',
    buildingName: 'Vice Bay General Hospital',
    type: 'hospital_care',
    label: 'Recovery Ward Floor 2 Vitals Station',
    promptAction: 'Rest & Restore Full Health in Recovery Ward (100%)',
    x: -51.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -58,
    radius: 2.8,
    healthRestore: 100,
    detailText: 'Floor 2 Recovery Ward monitors cleared — stamina & health 100%.',
  },
  {
    id: 'comp_bank_f2_trade',
    buildingId: 'bldg_harbour_exchange',
    buildingName: 'Vice Bay Central Bank & Trade Center',
    type: 'bank_atm',
    label: 'Floor 2 Trading Desk Dividend Terminal',
    promptAction: 'Claim Trading Floor Municipal Return (+$200)',
    x: -29.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 62,
    radius: 2.8,
    creditDelta: 200,
    detailText: 'Central Bank Floor 2 Trading Desk: +$200 Vice Bay municipal bond yield credited.',
  },
  // Phase 11 New Landmark Services (City Hall, Tech Hub, Harbour Customs, Starlight Theater, Bistro, Boutique)
  {
    id: 'comp_city_hall_clerk',
    buildingId: 'bldg_vb_city_hall',
    buildingName: 'Vice Bay City Hall & Civic Center',
    type: 'computer',
    label: 'City Hall Municipal Records & Permits Desk',
    promptAction: 'Review Civic Infrastructure & Claim Civic Grant (+$160)',
    x: -24,
    y: 0,
    z: 104,
    radius: 2.8,
    creditDelta: 160,
    detailText: 'Vice Bay City Clerk logged municipal district upgrades across all 18 Vice Bay sectors (+$160 Civic Grant).',
  },
  {
    id: 'comp_city_hall_f2',
    buildingId: 'bldg_vb_city_hall',
    buildingName: 'Vice Bay City Hall & Civic Center',
    type: 'computer',
    label: 'City Council Planning Chamber Terminal (Floor 2)',
    promptAction: 'Inspect 18-District Urban Master Plan (Floor 2)',
    x: -29,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 106,
    radius: 2.8,
    detailText: 'Urban Planning Map synced: All 18 Vice Bay districts connected via Ocean Drive, Route 1, Harbour Blvd & Rail.',
  },
  {
    id: 'comp_tech_hub_console',
    buildingId: 'bldg_vb_tech_hub',
    buildingName: 'Aether Tech & Innovation Center',
    type: 'computer',
    label: 'Aether Tech AI & Telemetry Workstation',
    promptAction: 'Run Island Grid Diagnostics (+$140 Consulting Fee)',
    x: -46,
    y: 0,
    z: 104,
    radius: 2.8,
    creditDelta: 140,
    detailText: 'Aether Tech Labs: Smart traffic grids, EV chargers, and transit telemetry online (+$140 R&D stipend).',
  },
  {
    id: 'comp_tech_hub_f2',
    buildingId: 'bldg_vb_tech_hub',
    buildingName: 'Aether Tech & Innovation Center',
    type: 'computer',
    label: 'R&D Server Lab Mainframe (Floor 2)',
    promptAction: 'Inspect Smart City Network Node (Floor 2)',
    x: -49,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: 106,
    radius: 2.8,
    detailText: 'Floor 2 Server Rack telemetry nominal across Vice Bay Fiber Ring.',
  },
  {
    id: 'comp_harbour_customs',
    buildingId: 'bldg_vb_harbour_customs',
    buildingName: 'Harbour Logistics & Maritime Terminal',
    type: 'computer',
    label: 'Harbour Freight Manifest & Berth Dispatch',
    promptAction: 'Verify Container Vessel Manifest (+$135)',
    x: 25,
    y: 0,
    z: 106,
    radius: 2.8,
    creditDelta: 135,
    detailText: 'Vice Bay Harbour Master cleared container berths and ferry schedule (+$135 Logistics Stipend).',
  },
  {
    id: 'rest_starlight_concession',
    buildingId: 'bldg_vb_starlight_theater',
    buildingName: 'Starlight Entertainment Theater & Arcade',
    type: 'restaurant',
    label: 'Starlight Theater Box Office & Arcade Lounge',
    promptAction: 'Buy Cinema Matinee & Arcade Token Pack ($30 · Full Restore)',
    x: -22,
    y: 0,
    z: 131,
    radius: 2.8,
    creditDelta: -30,
    healthRestore: 100,
    detailText: 'Enjoyed a feature screening and retro coastal arcade cabinets at Starlight Theater.',
  },
  {
    id: 'rest_seaside_bistro',
    buildingId: 'bldg_vb_seaside_bistro',
    buildingName: 'Oceanfront Bistro & Artisanal Bakery',
    type: 'restaurant',
    label: 'Oceanfront Bistro Espresso & Brioche Counter',
    promptAction: 'Order Artisanal Brioche & Coastal Roast ($18 · Full Restore)',
    x: 25,
    y: 0,
    z: 134,
    radius: 2.8,
    creditDelta: -18,
    healthRestore: 100,
    detailText: 'Fresh warm brioche and single-origin espresso served at Oceanfront Bistro.',
  },
  {
    id: 'comp_luxury_boutique_desk',
    buildingId: 'bldg_vb_luxury_boutique',
    buildingName: 'Ocean Drive Apparel & Tailor House',
    type: 'computer',
    label: 'Tailor House Bespoke Fitting Counter',
    promptAction: 'Request Coastal Tailoring Inspection (+20 Rep)',
    x: -46,
    y: 0,
    z: 136,
    radius: 2.8,
    detailText: 'Tailor House stylists inspected Phoenix & Celeste coastal wardrobe stock.',
  },
  // Vice Bay Coastal Transit Bus Stops
  ...VICE_BAY_BUS_STOPS.map((stop) => ({
    id: stop.id,
    buildingId: 'vice_bay_transit',
    buildingName: stop.name,
    type: 'bus_stop' as const,
    label: stop.name,
    promptAction: `Board Coastal Transit Bus -> ${stop.nextStopLabel} ($${stop.fareCredits})`,
    x: stop.pos.x,
    y: stop.pos.y,
    z: stop.pos.z,
    radius: 3.6,
    creditDelta: -stop.fareCredits,
    detailText: `Vice Bay Coastal Transit Route 101 · Next stop: ${stop.nextStopLabel}`,
  })),
];

/**
 * Phase 6: Real-Estate Office Kiosk, For-Sale Signs & Property Information Boards,
 * and Personal Residence Interior Amenities (Bed, Wardrobe, Personal Safe).
 */
export const REAL_ESTATE_AND_RESIDENCE_INTERACTABLES: ViceBayInteractable[] = [
  // Central Real-Estate Office & Property Registry Board outside Aethelgard Bay Tower
  {
    id: 'real_estate_office_vice_bay',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Solstice & Aethelgard Real-Estate Office',
    type: 'real_estate_office',
    label: 'Solstice & Aethelgard Real-Estate Agency & Property Information Board',
    promptAction: 'Browse Island Properties, Rentals & Commercial Deeds',
    x: -14,
    y: 0,
    z: -16,
    radius: 3.2,
    detailText:
      'Senior Broker Victoria Sterling welcomes you to the Island Real Estate Registry — inspect all 11 property categories, rental agreements, and business P&L.',
  },
  // For-Sale Signs & Property Information Boards outside each property in PHASE6_PROPERTY_DATABASE
  ...PHASE6_PROPERTY_DATABASE.map((prop) => ({
    id: `for_sale_sign_${prop.id}`,
    buildingId: prop.buildingId,
    buildingName: prop.name,
    propertyId: prop.id,
    type: 'for_sale_sign' as const,
    label: `${prop.name} (${prop.category}) — For Sale / Information Board`,
    promptAction: `Inspect Property Board: ${prop.name} ($${prop.purchasePrice.toLocaleString()})`,
    x: prop.forSaleSignPos.x,
    y: prop.forSaleSignPos.y,
    z: prop.forSaleSignPos.z,
    radius: 3.2,
    detailText: `${prop.name} (${prop.category}) · Price: $${prop.purchasePrice.toLocaleString()} · Daily Rent: $${prop.dailyBaseRent}/day · Maintenance: $${prop.dailyMaintenanceCost}/day.`,
  })),
  // Personal Residence Interior Amenities — Veridian Lofts Residence (Ground & Floor 2)
  {
    id: 'res_bed_veridian',
    buildingId: 'bldg_veridian_residences',
    buildingName: 'Veridian Lofts Residence 4B',
    propertyId: 'prop_veridian_lofts_suite',
    type: 'residence_bed',
    label: 'Veridian Residence Master Bed',
    promptAction: 'Sleep & Advance Game Time (+8 Hours · 100% Restore & Settle Economy)',
    x: -51.5,
    y: 0,
    z: -15.5,
    radius: 2.8,
    healthRestore: 100,
    detailText: 'Rested in Veridian Lofts master bedroom — game clock advanced +8 hours and scheduled daily economic settlement processed.',
  },
  {
    id: 'res_wardrobe_veridian',
    buildingId: 'bldg_veridian_residences',
    buildingName: 'Veridian Lofts Residence 4B',
    propertyId: 'prop_veridian_lofts_suite',
    type: 'residence_wardrobe',
    label: 'Veridian Walk-In Wardrobe & Outfit Closet',
    promptAction: 'Change Outfit & Customize Residence Style',
    x: -43.5,
    y: 0,
    z: -15.5,
    radius: 2.8,
    detailText: 'Opened personal residence wardrobe — switch between 6 tailored outfits.',
  },
  {
    id: 'res_safe_veridian',
    buildingId: 'bldg_veridian_residences',
    buildingName: 'Veridian Lofts Residence 4B',
    propertyId: 'prop_veridian_lofts_suite',
    type: 'residence_safe',
    label: 'Veridian Biometric Personal Safe & Storage Vault',
    promptAction: 'Open Personal Safe, Storage & Interior Decor Hub',
    x: -43.5,
    y: 0,
    z: -24.5,
    radius: 2.8,
    detailText: 'Accessed personal residence biometric vault and interior furniture customisation terminal.',
  },
  // Personal Residence Interior Amenities — Aethelgard Sky Penthouse (Floor 2, Y = 4.2)
  {
    id: 'res_bed_aethelgard_f2',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Luxury Suites Executive Penthouse',
    propertyId: 'prop_aethelgard_sky_penthouse',
    type: 'residence_bed',
    label: 'Aethelgard Penthouse Panoramic King Bed (Floor 2)',
    promptAction: 'Sleep in Penthouse Suite (+8 Hours · 100% Restore & Settle Economy)',
    x: -22.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -16.5,
    radius: 2.8,
    healthRestore: 100,
    detailText: 'Slept in Aethelgard Sky Penthouse — time advanced +8 hours and daily property/business dividends settled.',
  },
  {
    id: 'res_wardrobe_aethelgard_f2',
    buildingId: 'bldg_aethelgard_tower',
    buildingName: 'Aethelgard Luxury Suites Executive Penthouse',
    propertyId: 'prop_aethelgard_sky_penthouse',
    type: 'residence_wardrobe',
    label: 'Aethelgard Executive Walk-In Wardrobe (Floor 2)',
    promptAction: 'Change Executive Outfit & Wardrobe (Floor 2)',
    x: -28.5,
    y: ELEVATOR_UPPER_FLOOR_Y,
    z: -16.5,
    radius: 2.8,
    detailText: 'Aethelgard Penthouse Wardrobe ready.',
  },
];

import {
  METROVALE_BUS_STOPS,
  METROVALE_INTERACTABLES,
  METROVALE_LANDMARK_BUILDINGS,
} from './metrovaleCity';

import {
  SUNRIDGE_BUS_STOPS,
  SUNRIDGE_INTERACTABLES,
  SUNRIDGE_LANDMARK_BUILDINGS,
} from './sunridgeHills';

import {
  IRONRIDGE_BUS_STOPS,
  IRONRIDGE_INTERACTABLES,
  IRONRIDGE_LANDMARK_BUILDINGS,
} from './ironridgeIndustrial';

import {
  PARADISE_BUS_STOPS,
  PARADISE_INTERACTABLES,
  PARADISE_LANDMARK_BUILDINGS,
} from './paradiseBeach';

import {
  EVERGREEN_BUS_STOPS,
  EVERGREEN_INTERACTABLES,
  EVERGREEN_LANDMARK_BUILDINGS,
} from './evergreenForest';

import {
  FROSTPEAK_BUS_STOPS,
  FROSTPEAK_INTERACTABLES,
  FROSTPEAK_LANDMARK_BUILDINGS,
} from './frostpeakMountains';

import {
  ZENITH_BUS_STOPS,
  ZENITH_INTERACTABLES,
  ZENITH_LANDMARK_BUILDINGS,
} from './zenithLake';

import {
  RIVERVIEW_BUS_STOPS,
  RIVERVIEW_INTERACTABLES,
  RIVERVIEW_LANDMARK_BUILDINGS,
} from './riverviewTown';

import {
  AIRPORT_BUS_STOPS,
  AIRPORT_INTERACTABLES,
  AIRPORT_LANDMARK_BUILDINGS,
} from './urbanverseAirport';

import {
  WESTRIDGE_BUS_STOPS,
  WESTRIDGE_INTERACTABLES,
  WESTRIDGE_LANDMARK_BUILDINGS,
} from './westridgeCliffs';

import {
  OCEANVIEW_BUS_STOPS,
  OCEANVIEW_INTERACTABLES,
  OCEANVIEW_LANDMARK_BUILDINGS,
} from './oceanviewBay';

import {
  SILVER_SANDS_BUS_STOPS,
  SILVER_SANDS_INTERACTABLES,
  SILVER_SANDS_LANDMARK_BUILDINGS,
} from './silverSandsBeach';

import {
  DREAMLAND_BUS_STOPS,
  DREAMLAND_INTERACTABLES,
  DREAMLAND_LANDMARK_BUILDINGS,
} from './dreamlandEntertainment';

import {
  GREENFIELD_BUS_STOPS,
  GREENFIELD_INTERACTABLES,
  GREENFIELD_LANDMARK_BUILDINGS,
} from './greenfieldFarms';

import {
  PORT_ROYALE_BUS_STOPS,
  PORT_ROYALE_INTERACTABLES,
  PORT_ROYALE_LANDMARK_BUILDINGS,
} from './portRoyaleHarbor';

import {
  EASTERN_FRONTIER_BUS_STOPS,
  EASTERN_FRONTIER_INTERACTABLES,
  EASTERN_FRONTIER_LANDMARK_BUILDINGS,
} from './easternFrontier';
import { HIGHWAY_PLAZA_INTERACTABLES } from '../navigation/highwayNetwork';

export interface MultiFloorStairZone {
  buildingId: string;
  baseGroundY: number;
  stairMinX: number;
  stairMaxX: number;
  stairStartZ: number;
  stairEndZ: number;
  mezMinX: number;
  mezMaxX: number;
  mezMinZ: number;
  mezMaxZ: number;
}

const ALL_MULTI_FLOOR_BUILDINGS = [
  ...ALL_ENTERABLE_VICE_BAY_BUILDINGS.filter((b) => (b.floors ?? 1) >= 2).map((b) => ({
    b,
    baseGroundY: 0,
  })),
  ...METROVALE_LANDMARK_BUILDINGS.filter((b) => (b.floors ?? 1) >= 2).map((b) => ({
    b,
    baseGroundY: 8.0,
  })),
  ...SUNRIDGE_LANDMARK_BUILDINGS.filter((b) => (b.floors ?? 1) >= 2).map((b) => ({
    b,
    baseGroundY: 28.0,
  })),
  ...IRONRIDGE_LANDMARK_BUILDINGS.map((b) => ({
    b,
    baseGroundY: 6.0,
  })),
  ...PARADISE_LANDMARK_BUILDINGS.map((b) => ({
    b,
    baseGroundY: 2.2,
  })),
  ...EVERGREEN_LANDMARK_BUILDINGS.map((b) => ({
    b,
    baseGroundY: 48.0,
  })),
  ...FROSTPEAK_LANDMARK_BUILDINGS.map((b) => ({
    b,
    baseGroundY: 395.0,
  })),
  ...ZENITH_LANDMARK_BUILDINGS.filter((b) => b.floors >= 2).map((b) => ({
    b: {
      id: b.id,
      minX: b.collider.minX,
      maxX: b.collider.maxX,
      minZ: b.collider.minZ,
      maxZ: b.collider.maxZ,
      walkInDoor: undefined as { side?: 'north' | 'south' | 'east' | 'west' } | undefined,
      interiorDoorSide: 'south' as const,
      region: 'northpoint',
    },
    baseGroundY: 25.0,
  })),
  ...RIVERVIEW_LANDMARK_BUILDINGS.filter((b) => b.floors >= 2).map((b) => ({
    b: {
      id: b.id,
      minX: b.collider.minX,
      maxX: b.collider.maxX,
      minZ: b.collider.minZ,
      maxZ: b.collider.maxZ,
      walkInDoor: undefined as { side?: 'north' | 'south' | 'east' | 'west' } | undefined,
      interiorDoorSide: 'south' as const,
      region: 'northpoint',
    },
    baseGroundY: 12.0,
  })),
  ...AIRPORT_LANDMARK_BUILDINGS.filter((b) => b.floors >= 2).map((b) => ({
    b: {
      id: b.id,
      minX: b.collider.minX,
      maxX: b.collider.maxX,
      minZ: b.collider.minZ,
      maxZ: b.collider.maxZ,
      walkInDoor: undefined as { side?: 'north' | 'south' | 'east' | 'west' } | undefined,
      interiorDoorSide: 'south' as const,
      region: 'northpoint',
    },
    baseGroundY: 12.0,
  })),
  ...WESTRIDGE_LANDMARK_BUILDINGS.filter((b) => b.floors >= 2).map((b) => ({
    b: {
      id: b.id,
      minX: b.collider.minX,
      maxX: b.collider.maxX,
      minZ: b.collider.minZ,
      maxZ: b.collider.maxZ,
      walkInDoor: undefined as { side?: 'north' | 'south' | 'east' | 'west' } | undefined,
      interiorDoorSide: 'south' as const,
      region: 'sunridge',
    },
    baseGroundY: 46.0,
  })),
  ...OCEANVIEW_LANDMARK_BUILDINGS.filter((b) => b.floors >= 2).map((b) => ({
    b: {
      id: b.id,
      minX: b.collider.minX,
      maxX: b.collider.maxX,
      minZ: b.collider.minZ,
      maxZ: b.collider.maxZ,
      walkInDoor: undefined as { side?: 'north' | 'south' | 'east' | 'west' } | undefined,
      interiorDoorSide: 'south' as const,
      region: 'sunridge',
    },
    baseGroundY: 4.0,
  })),
  ...SILVER_SANDS_LANDMARK_BUILDINGS.filter((b) => b.floors >= 2).map((b) => ({
    b: {
      id: b.id,
      minX: b.collider.minX,
      maxX: b.collider.maxX,
      minZ: b.collider.minZ,
      maxZ: b.collider.maxZ,
      walkInDoor: undefined as { side?: 'north' | 'south' | 'east' | 'west' } | undefined,
      interiorDoorSide: 'south' as const,
      region: 'sunridge',
    },
    baseGroundY: 2.5,
  })),
  ...DREAMLAND_LANDMARK_BUILDINGS.filter((b) => (b.floors ?? 1) >= 2).map((b) => ({
    b,
    baseGroundY: 12.0,
  })),
  ...GREENFIELD_LANDMARK_BUILDINGS.filter((b) => (b.floors ?? 1) >= 2).map((b) => ({
    b,
    baseGroundY: 7.0,
  })),
  ...PORT_ROYALE_LANDMARK_BUILDINGS.filter((b) => (b.floors ?? 1) >= 2).map((b) => ({
    b,
    baseGroundY: 2.5,
  })),
  ...EASTERN_FRONTIER_LANDMARK_BUILDINGS.filter((b) => (b.floors ?? 1) >= 2).map((b) => ({
    b,
    baseGroundY: 4.5,
  })),
];

export const MULTI_FLOOR_STAIR_ZONES: MultiFloorStairZone[] = ALL_MULTI_FLOOR_BUILDINGS.map(
  ({ b, baseGroundY }) => {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const doorSide = b.walkInDoor?.side ?? b.interiorDoorSide ?? 'west';
    const elevX = doorSide === 'west' ? b.maxX - 4.5 : b.minX + 4.5;
    const elevZ = b.region === 'vice_bay_metro' ? b.minZ + 10.0 : b.minZ + 4.5;
    const stairX = elevX + (doorSide === 'west' ? -3.0 : 3.0);
    const mezOffsetX = doorSide === 'east' ? -w * 0.22 : doorSide === 'west' ? w * 0.22 : 0;
    const mezOffsetZ = doorSide === 'south' ? -d * 0.2 : 0;
    const mezHalfW = (w * 0.52) / 2 + 0.6;
    const mezHalfD = (d - 1.4) / 2;

    return {
      buildingId: b.id,
      baseGroundY,
      stairMinX: stairX - 1.35,
      stairMaxX: stairX + 1.35,
      stairStartZ: elevZ + 1.4,
      stairEndZ: elevZ + 6.2,
      mezMinX: cx + mezOffsetX - mezHalfW,
      mezMaxX: cx + mezOffsetX + mezHalfW,
      mezMinZ: cz + mezOffsetZ - mezHalfD,
      mezMaxZ: cz + mezOffsetZ + mezHalfD,
    };
  }
);

/**
 * Resolves walkable floor height inside multi-floor Vice Bay, Metrovale, Sunridge Hills & regional buildings
 * (Staircases ramp baseGroundY -> baseGroundY + 4.2m; Mezzanine floor stays at baseGroundY + 4.2m).
 */
export function getInteriorFloorElevationAt(x: number, z: number, currentY: number): number | null {
  for (const zone of MULTI_FLOOR_STAIR_ZONES) {
    if (
      x >= zone.stairMinX &&
      x <= zone.stairMaxX &&
      z >= zone.stairStartZ &&
      z <= zone.stairEndZ
    ) {
      const t = Math.max(
        0,
        Math.min(1, (z - zone.stairStartZ) / Math.max(0.1, zone.stairEndZ - zone.stairStartZ))
      );
      return zone.baseGroundY + t * ELEVATOR_UPPER_FLOOR_Y;
    }
    if (
      currentY >= zone.baseGroundY + 2.0 &&
      x >= zone.mezMinX &&
      x <= zone.mezMaxX &&
      z >= zone.mezMinZ &&
      z <= zone.mezMaxZ
    ) {
      return zone.baseGroundY + ELEVATOR_UPPER_FLOOR_Y;
    }
  }
  return null;
}

export const VICE_BAY_INTERACTABLES: ViceBayInteractable[] = [
  ...BUILDING_DOOR_INTERACTABLES,
  ...BUILDING_ELEVATORS,
  ...INTERACTIVE_SEATS,
  ...EQUIPMENT_AND_SERVICES,
  ...REAL_ESTATE_AND_RESIDENCE_INTERACTABLES,
  ...METROVALE_INTERACTABLES,
  ...SUNRIDGE_INTERACTABLES,
  ...IRONRIDGE_INTERACTABLES,
  ...PARADISE_INTERACTABLES,
  ...EVERGREEN_INTERACTABLES,
  ...FROSTPEAK_INTERACTABLES,
  ...ZENITH_INTERACTABLES,
  ...RIVERVIEW_INTERACTABLES,
  ...AIRPORT_INTERACTABLES,
  ...WESTRIDGE_INTERACTABLES,
  ...OCEANVIEW_INTERACTABLES,
  ...SILVER_SANDS_INTERACTABLES,
  ...DREAMLAND_INTERACTABLES,
  ...GREENFIELD_INTERACTABLES,
  ...PORT_ROYALE_INTERACTABLES,
  ...EASTERN_FRONTIER_INTERACTABLES,
  ...HIGHWAY_PLAZA_INTERACTABLES,
  ...RAIL_INTERACTABLES,
  ...AVIATION_INTERACTABLES,
  ...MARINE_INTERACTABLES,
  ...PUBLIC_TRANSPORT_INTERACTABLES,
];

/**
 * Finds the nearest context-sensitive interactable to the player's current 3D position (respecting floor height Y).
 * Prioritises non-door interior objects when standing inside a building so seats/elevators/terminals feel effortless.
 */
export function findNearestViceBayInteractable(
  x: number,
  y: number,
  z: number
): ViceBayInteractable | null {
  let bestNonDoor: ViceBayInteractable | null = null;
  let bestNonDoorDist = Infinity;
  let bestDoor: ViceBayInteractable | null = null;
  let bestDoorDist = Infinity;

  for (const item of VICE_BAY_INTERACTABLES) {
    if (Math.abs(item.y - y) > 2.2) continue;
    const d = Math.hypot(item.x - x, item.z - z);
    if (d <= item.radius) {
      if (item.type === 'door') {
        if (d < bestDoorDist) {
          bestDoorDist = d;
          bestDoor = item;
        }
      } else if (d < bestNonDoorDist) {
        bestNonDoorDist = d;
        bestNonDoor = item;
      }
    }
  }

  return bestNonDoor ?? bestDoor;
}

const ALL_CITY_BUS_STOPS: ViceBayBusStop[] = [
  ...VICE_BAY_BUS_STOPS,
  ...METROVALE_BUS_STOPS,
  ...SUNRIDGE_BUS_STOPS,
  ...IRONRIDGE_BUS_STOPS,
  ...PARADISE_BUS_STOPS,
  ...EVERGREEN_BUS_STOPS,
  ...FROSTPEAK_BUS_STOPS,
  ...ZENITH_BUS_STOPS,
  ...RIVERVIEW_BUS_STOPS,
  ...AIRPORT_BUS_STOPS,
  ...WESTRIDGE_BUS_STOPS,
  ...OCEANVIEW_BUS_STOPS,
  ...SILVER_SANDS_BUS_STOPS,
  ...DREAMLAND_BUS_STOPS,
  ...GREENFIELD_BUS_STOPS,
  ...PORT_ROYALE_BUS_STOPS,
  ...EASTERN_FRONTIER_BUS_STOPS,
];

export function getBusStopDestination(stopId: string): ViceBayBusStop | null {
  const current = ALL_CITY_BUS_STOPS.find((s) => s.id === stopId);
  if (!current) return null;
  return ALL_CITY_BUS_STOPS.find((s) => s.id === current.nextStopId) ?? null;
}

export interface BusScheduleArrivalInfo {
  routeCode: string;
  routeName: string;
  currentStop: ViceBayBusStop;
  nextStop: ViceBayBusStop;
  headwayMinutes: number;
  nextArrivalMinutes: number;
  operatingHoursLabel: string;
  waitingPassengers: number;
}

/**
 * Computes realistic Route 101–1301 city, suburban, industrial, coastal, forest, alpine, lake, river, airport & cliff/bay/beach bus arrival telemetry.
 */
export function getBusScheduleInfo(stopId: string, hourOfDay: number): BusScheduleArrivalInfo | null {
  const stopIdx = ALL_CITY_BUS_STOPS.findIndex((s) => s.id === stopId);
  if (stopIdx === -1) return null;
  const currentStop = ALL_CITY_BUS_STOPS[stopIdx];
  const nextStop = getBusStopDestination(stopId) ?? ALL_CITY_BUS_STOPS[0];
  const normalizedHour = ((hourOfDay % 24) + 24) % 24;
  const isPeak = (normalizedHour >= 7 && normalizedHour <= 10) || (normalizedHour >= 16 && normalizedHour <= 20);
  const headwayMinutes = isPeak ? 6 : 12;
  const minuteOfHour = Math.floor((normalizedHour - Math.floor(normalizedHour)) * 60);
  const offset = (stopIdx * 3) % headwayMinutes;
  const nextArrivalMinutes = Math.max(1, headwayMinutes - ((minuteOfHour + offset) % headwayMinutes));
  const waitingPassengers = isPeak ? 3 + (stopIdx % 3) : 1 + (stopIdx % 2);
  const isMetrovale = stopId.startsWith('bus_stop_mv_');
  const isSunridge = stopId.startsWith('bus_stop_sr_');
  const isIronridge = stopId.startsWith('bus_stop_ir_');
  const isParadise = stopId.startsWith('bus_stop_pb_');
  const isEvergreen = stopId.startsWith('bus_stop_ef_');
  const isFrostpeak = stopId.startsWith('bus_stop_fp_');
  const isZenith = stopId.startsWith('bus_stop_zl_');
  const isRiverview = stopId.startsWith('bus_stop_rv_');
  const isAirport = stopId.startsWith('bus_stop_ap_');
  const isWestridge = stopId.startsWith('bus_stop_wc_');
  const isOceanview = stopId.startsWith('bus_stop_ob_');
  const isSilverSands = stopId.startsWith('bus_stop_ss_');
  const isDreamland = stopId.startsWith('bus_stop_dl_');
  const isGreenfield = stopId.startsWith('bus_stop_gf_');
  const isPortRoyale = stopId.startsWith('bus_stop_pr_');
  const isEasternFrontier = stopId.startsWith('bus_stop_efr_');

  return {
    routeCode: isEasternFrontier
      ? 'Route 1701'
      : isPortRoyale
      ? 'Route 1601'
      : isGreenfield
      ? 'Route 1501'
      : isDreamland
      ? 'Route 1401'
      : isSilverSands
      ? 'Route 1301'
      : isOceanview
      ? 'Route 1201'
      : isWestridge
      ? 'Route 1101'
      : isAirport
      ? 'Route 1001'
      : isRiverview
      ? 'Route 901'
      : isZenith
      ? 'Route 801'
      : isFrostpeak
      ? 'Route 701'
      : isEvergreen
      ? 'Route 601'
      : isParadise
      ? 'Route 501'
      : isIronridge
      ? 'Route 401'
      : isSunridge
      ? 'Route 301'
      : isMetrovale
      ? 'Route 201'
      : 'Route 101',
    routeName: isEasternFrontier
      ? 'Eastern Frontier Village, Farmstead & Cape Shuttle Loop'
      : isPortRoyale
      ? 'Port Royale Harbour Express & Terminal Loop'
      : isGreenfield
      ? 'Greenfield Farms Rural Cooperative Bus Loop'
      : isDreamland
      ? 'Dreamland Entertainment Park & Resort Tram Loop'
      : isSilverSands
      ? 'Silver Sands Beachfront Tram Loop'
      : isOceanview
      ? 'Oceanview Bayfront Cruiser Loop'
      : isWestridge
      ? 'Westridge Cliffside Hopper Loop'
      : isAirport
      ? 'UrbanVerse International Airport Express Loop'
      : isRiverview
      ? 'Riverview Town Riverside Transit Loop'
      : isZenith
      ? 'Zenith Lakefront Scenic Shuttle Loop'
      : isFrostpeak
      ? 'Frostpeak Alpine Mountain Shuttle Loop'
      : isEvergreen
      ? 'Evergreen Forest Eco-Shuttle Loop'
      : isParadise
      ? 'Paradise Beach Coastal Resort Shuttle Loop'
      : isIronridge
      ? 'Ironridge Industrial Shift Shuttle Loop'
      : isSunridge
      ? 'Sunridge Hills Suburban Community Loop'
      : isMetrovale
      ? 'Metrovale Metropolitan Transit Loop'
      : 'Vice Bay Coastal Transit Loop',
    currentStop,
    nextStop,
    headwayMinutes,
    nextArrivalMinutes,
    operatingHoursLabel: '05:00 AM – 01:00 AM (Every 6–12 min)',
    waitingPassengers,
  };
}


