import { NPCScheduleSlot, NPCSimulationLevel, WeatherState } from '../../types/game';
import { formatGameHourLabel } from '../economy/EconomyManager';

export type PoliceDepartmentId =
  | 'dept_vice_bay_pd'
  | 'dept_metrovale_pd'
  | 'dept_highway_patrol'
  | 'dept_port_security'
  | 'dept_airport_security'
  | 'dept_regional_stations';

export type LegalStatus =
  | 'Clear Citizen'
  | 'Caution Advisory'
  | 'Active Citation'
  | 'Under Inquiry'
  | 'Court Summons'
  | 'Probation / Restricted';

export type IncidentCategory =
  | 'public_disturbance'
  | 'property_damage'
  | 'vehicle_incident'
  | 'business_dispute'
  | 'trespassing'
  | 'story_investigation';

export type IncidentSeverity = 'Minor' | 'Moderate' | 'Major';

export type InvestigationStatus =
  | 'Logged'
  | 'Under Review'
  | 'Hearing Scheduled'
  | 'Resolved';

export interface PoliceDepartmentDefinition {
  id: PoliceDepartmentId;
  name: string;
  shortName: string;
  jurisdictionSummary: string;
  headquartersName: string;
  stationCoords: { x: number; z: number };
  patrolVehicles: string[];
  patrolScheduleSummary: string;
  administrativeFacilities: string[];
  assignedOfficerIds: string[];
  regionalSubStations?: Array<{
    name: string;
    zoneLabel: string;
    coords: { x: number; z: number };
  }>;
}

export interface PoliceOfficerNPC {
  id: string;
  badgeNumber: string;
  name: string;
  rank: string;
  occupation: string;
  departmentId: PoliceDepartmentId;
  stationName: string;
  stationCoords: { x: number; z: number };
  homeLocation: string;
  patrolZone: string;
  patrolVehicleName: string;
  personality: string;
  schedule: NPCScheduleSlot[];
  baseDialogues: {
    greeting: string;
    patrol: string;
    advisory: string;
    rain: string;
    evening: string;
  };
}

export interface WitnessStatementRecord {
  id: string;
  witnessName: string;
  role: string;
  statement: string;
  reliability: 'Verified' | 'Corroborated' | 'Pending Review';
}

export interface EvidenceItemRecord {
  id: string;
  code: string;
  label: string;
  category: 'Traffic Telemetry' | 'Civic Document' | 'Port Manifest' | 'Witness Photo' | 'Site Inspection';
  summary: string;
}

export interface LawIncidentRecord {
  id: string;
  incidentType: IncidentCategory;
  title: string;
  departmentId: PoliceDepartmentId;
  departmentName: string;
  locationName: string;
  coordinates: { x: number; z: number };
  timestampLabel: string;
  involvedCharacters: string[];
  severity: IncidentSeverity;
  investigationStatus: InvestigationStatus;
  witnessStatements: WitnessStatementRecord[];
  evidenceRecords: EvidenceItemRecord[];
  fineAmount: number;
  finePaid: boolean;
  attentionDelta: number;
  storyConsequenceSummary: string;
}

export interface LegalRestriction {
  id: string;
  title: string;
  departmentId: PoliceDepartmentId;
  reason: string;
  active: boolean;
}

export interface IslandCourthouseDefinition {
  id: string;
  name: string;
  district: string;
  coordinates: { x: number; z: number };
  services: string[];
  presidingOfficial: string;
}

export interface CourtAppointmentRecord {
  id: string;
  courtId: string;
  courtName: string;
  purpose: string;
  scheduledSlotLabel: string;
  status: 'Scheduled' | 'Completed';
}

export interface EmergencyServiceStation {
  id: string;
  name: string;
  serviceCategory: 'Police Dispatch' | 'Ambulance & EMS' | 'Fire & Rescue' | 'Joint Dispatch Center';
  zoneLabel: string;
  coordinates: { x: number; z: number };
  assignedUnits: string[];
  signalPreemptionCapable: boolean;
}

export interface EmergencyDispatchUnitState {
  id: string;
  callsign: string;
  serviceType: 'police' | 'ambulance' | 'fire_engine';
  departmentOrStation: string;
  status: 'Patrolling' | 'Standby' | 'Dispatched' | 'On Scene';
  assignedLocation: string;
  lastDispatchTimestamp: string;
}

export interface LawAndReputationState {
  publicReputation: number; // 0 .. 100
  legalStatus: LegalStatus;
  legalAttentionLevel: number; // 0 .. 5 abstract gameplay attention level
  communityTrust: number; // 0 .. 100
  outstandingFines: number;
  activeInvestigationsCount: number;
  completedCommunityServiceShifts: number;
  legalRestrictions: LegalRestriction[];
  incidents: LawIncidentRecord[];
  courtAppointments: CourtAppointmentRecord[];
  dispatchUnits: EmergencyDispatchUnitState[];
  storyConsequenceNotes: string[];
  officerInteractionsCount: number;
}

export const POLICE_DEPARTMENTS: PoliceDepartmentDefinition[] = [
  {
    id: 'dept_vice_bay_pd',
    name: 'Vice Bay Police Department',
    shortName: 'VBPD',
    jurisdictionSummary:
      'Downtown Ocean Drive, Sunridge Civic Edge, Marina Boardwalk & Urban Public Safety',
    headquartersName: 'Vice Bay Police Station & Safety Precinct',
    stationCoords: { x: 26, z: -61 },
    patrolVehicles: [
      'VBPD Unit-101 Interceptor',
      'VBPD Unit-104 Promenade Cruiser',
      'VBPD Motor-7 Coastal Escort',
    ],
    patrolScheduleSummary: '24/7 3-Shift Beat & Ocean Drive Corridor Traffic Enforcement',
    administrativeFacilities: [
      'Front Public Services Desk',
      'Citation & Fine Settlement Window',
      'Fictional Case Archive & Inspector Liaison',
      'CAD Traffic Control Room',
    ],
    assignedOfficerIds: ['off_adrian_vance', 'off_nadia_chen', 'off_marcus_reed'],
  },
  {
    id: 'dept_metrovale_pd',
    name: 'Metrovale Police Department',
    shortName: 'MPD',
    jurisdictionSummary:
      'Metrovale Financial Core, Industrial Zone, Commercial Towers & Municipal High Court District',
    headquartersName: 'Metrovale Central Precinct & Civic Plaza',
    stationCoords: { x: -2400, z: -5250 },
    patrolVehicles: [
      'MPD Financial Sector Cruiser M-202',
      'MPD Industrial Compliance SUV M-215',
    ],
    patrolScheduleSummary: '06:00–22:00 High-Density Commercial Watch + Overnight Perimeter Patrol',
    administrativeFacilities: [
      'Commercial Dispute Intake Desk',
      'Corporate Compliance & Records Registry',
      'Traffic Signal Coordination Center',
    ],
    assignedOfficerIds: ['off_priya_sharma', 'off_thomas_blake'],
  },
  {
    id: 'dept_highway_patrol',
    name: 'Island Highway Patrol',
    shortName: 'IHP',
    jurisdictionSummary:
      '2,050+ km² Ring Expressway, Lakewood & Clearwater Bridges, Coastal Causeway & Mountain Tunnels',
    headquartersName: 'Interstate Interchange Highway Patrol Post',
    stationCoords: { x: -4800, z: -2800 },
    patrolVehicles: [
      'IHP Pursuit Coupe H-01',
      'IHP Bridge & Tunnel Response Unit H-09',
    ],
    patrolScheduleSummary: 'Continuous Corridor Radar, Breakdown Assist & Convoy Safety',
    administrativeFacilities: [
      'Speed Telemetry Calibration Bay',
      'Road Incident Recovery Dispatch',
      'Commercial Freight Weighbridge Office',
    ],
    assignedOfficerIds: ['off_derek_hollis', 'off_claire_bennett'],
  },
  {
    id: 'dept_port_security',
    name: 'Port Security',
    shortName: 'PORT-SEC',
    jurisdictionSummary:
      'Port Royale Container Terminals, Vice Bay Marina Pier & Coastal Customs Checkpoints',
    headquartersName: 'Port Royale Harbor Security Command',
    stationCoords: { x: 4900, z: 3200 },
    patrolVehicles: [
      'Harbor Security SUV P-301',
      'Coastal Responder Cutter P-Sea-4',
    ],
    patrolScheduleSummary: '24h Cargo Manifest Screening & Waterfront Berth Patrols',
    administrativeFacilities: [
      'Harbor Gate Clearance Booth',
      'Cargo Manifest Audit Archive',
      'Marine Safety & Beacon Station',
    ],
    assignedOfficerIds: ['off_rafael_santos', 'off_helen_park'],
  },
  {
    id: 'dept_airport_security',
    name: 'Airport Security',
    shortName: 'AIR-SEC',
    jurisdictionSummary:
      'Urbanverse International Airport Terminals, Cargo Hangars, Taxiways & Airside Perimeter',
    headquartersName: 'Urbanverse International Airport Security Hub',
    stationCoords: { x: -7500, z: -1800 },
    patrolVehicles: [
      'Airfield Perimeter Cruiser A-401',
      'Terminal Operations Response Cart A-408',
    ],
    patrolScheduleSummary: '24/7 Flight Arrivals Watch, Runway Perimeter & Hangar Gate Verification',
    administrativeFacilities: [
      'Airside Badge Verification Desk',
      'Customs & Flight Telemetry Office',
      'Emergency Runway Coordination Post',
    ],
    assignedOfficerIds: ['off_kenji_watanabe'],
  },
  {
    id: 'dept_regional_stations',
    name: 'Regional Police Stations',
    shortName: 'REG-PD',
    jurisdictionSummary:
      'Sunridge Suburbs, Riverview Town, Evergreen Forest, Zenith Lake, Greenfield Farms, Eastern Frontier & Frostpeak',
    headquartersName: 'Riverview & Regional Sheriff Coordination Office',
    stationCoords: { x: 3200, z: 1200 },
    patrolVehicles: [
      'Regional All-Terrain 4x4 R-501',
      'Frostpeak Alpine Rescue Cruiser R-512',
      'Rural Road Patrol Unit R-506',
    ],
    patrolScheduleSummary: 'Daylight Community Policing & All-Weather Rural Road Response',
    administrativeFacilities: [
      'Regional Civic Desk',
      'Community Service Verification Counter',
      'Wildlife & Mountain Pass Advisory Post',
    ],
    assignedOfficerIds: ['off_grace_holloway', 'off_samir_patel'],
    regionalSubStations: [
      { name: 'Sunridge Community Substation', zoneLabel: 'Sunridge Residential', coords: { x: 1400, z: -1900 } },
      { name: 'Riverview Town Hall Precinct', zoneLabel: 'Riverview Town', coords: { x: 3200, z: 1200 } },
      { name: 'Evergreen Forest Ranger Post', zoneLabel: 'Evergreen Forest', coords: { x: -1500, z: 4200 } },
      { name: 'Zenith Lake Civic Post', zoneLabel: 'Zenith Lake', coords: { x: 4600, z: -1200 } },
      { name: 'Greenfield Farms Safety Station', zoneLabel: 'Greenfield Farms', coords: { x: -3900, z: 1400 } },
      { name: 'Eastern Frontier Outpost', zoneLabel: 'Eastern Frontier', coords: { x: 7200, z: 400 } },
      { name: 'Frostpeak Alpine Safety Station', zoneLabel: 'Frostpeak Mountains', coords: { x: -6800, z: -5600 } },
    ],
  },
];

export const POLICE_OFFICER_NPCS: PoliceOfficerNPC[] = [
  {
    id: 'off_adrian_vance',
    badgeNumber: 'VBPD-104',
    name: 'Inspector Adrian Vance',
    rank: 'Senior Investigative Inspector',
    occupation: 'Major Civic Inquiries & Port Compliance Liaison',
    departmentId: 'dept_vice_bay_pd',
    stationName: 'Vice Bay Police Station & Safety Precinct',
    stationCoords: { x: 26, z: -61 },
    homeLocation: 'Sunridge Civic Row',
    patrolZone: 'Ocean Drive & Vice Bay Harbor',
    patrolVehicleName: 'VBPD Unmarked Civic Sedan',
    personality: 'Fair, meticulous, values accountability over shortcuts',
    schedule: [
      { startHour: 6, endHour: 8, activity: 'Morning briefing & coffee at Precinct', locationName: 'Vice Bay Police Station', buildingId: 'bldg_marina_condos', targetPos: { x: 26, y: 0.14, z: -61 } },
      { startHour: 8, endHour: 13, activity: 'Reviewing harbour & municipal files', locationName: 'Vice Bay Precinct Command', buildingId: 'bldg_marina_condos', targetPos: { x: 24, y: 0.14, z: -55 } },
      { startHour: 13, endHour: 18, activity: 'Field inspection along Ocean Drive & Marina', locationName: 'Ocean Drive Civic Loop', targetPos: { x: 10.2, y: 0.14, z: -18 } },
      { startHour: 18, endHour: 22, activity: 'Filing evening case notes', locationName: 'Vice Bay Police Station', buildingId: 'bldg_marina_condos', targetPos: { x: 26, y: 0.14, z: -61 } },
      { startHour: 22, endHour: 6, activity: 'Off-duty at Sunridge home', locationName: 'Sunridge Civic Row', targetPos: { x: 1400, y: 0.14, z: -1900 } },
    ],
    baseDialogues: {
      greeting: 'Phoenix. Keep your ledger clean and your driving steady, and we will always have common ground.',
      patrol: 'We are monitoring Ocean Drive intersections and harbor freight manifests across Vice Bay.',
      advisory: 'You have an open civic record on file—settle it at the precinct desk or schedule a Municipal Court hearing.',
      rain: 'Heavy rain lowers visibility near the waterfront. Slow down through the crosswalks.',
      evening: 'Night patrol shifts cover the Marina Pier through 02:00 AM.',
    },
  },
  {
    id: 'off_nadia_chen',
    badgeNumber: 'VBPD-218',
    name: 'Sgt. Nadia Chen',
    rank: 'Traffic Sergeant',
    occupation: 'Ocean Drive Intersection & Pedestrian Safety Supervisor',
    departmentId: 'dept_vice_bay_pd',
    stationName: 'Vice Bay Police Station & Safety Precinct',
    stationCoords: { x: 26, z: -61 },
    homeLocation: 'Veridian Lofts (Apt 2A)',
    patrolZone: 'Ocean Drive Promenade & Central Plaza',
    patrolVehicleName: 'VBPD Unit-104 Promenade Cruiser',
    personality: 'Calm, observant, committed to pedestrian safety',
    schedule: [
      { startHour: 6, endHour: 14, activity: 'Traffic safety patrol on Ocean Drive', locationName: 'Ocean Drive Crosswalk North', targetPos: { x: 8, y: 0.14, z: -16 } },
      { startHour: 14, endHour: 18, activity: 'Front desk citation & license clearance', locationName: 'Vice Bay Police Station', buildingId: 'bldg_marina_condos', targetPos: { x: 26, y: 0.14, z: -61 } },
      { startHour: 18, endHour: 6, activity: 'Off-duty in Veridian Lofts', locationName: 'Veridian Lofts', buildingId: 'bldg_veridian_residences', targetPos: { x: -46, y: 0.14, z: -18 } },
    ],
    baseDialogues: {
      greeting: 'Morning, citizen. Remember signal priority yields whenever an ambulance or fire engine runs lights.',
      patrol: 'Traffic lights on Ocean Drive sync directly with our emergency dispatch corridor.',
      advisory: 'An unpaid traffic citation is flagged on your plate. You can resolve it right at our desk.',
      rain: 'Wet asphalt adds stopping distance—take corners smoothly.',
      evening: 'Promenade lights are active; crosswalk sensors are clear.',
    },
  },
  {
    id: 'off_marcus_reed',
    badgeNumber: 'VBPD-309',
    name: 'Officer Marcus Reed',
    rank: 'Patrol Officer',
    occupation: 'Bayview Park & Marina Boardwalk Foot Patrol',
    departmentId: 'dept_vice_bay_pd',
    stationName: 'Vice Bay Police Station & Safety Precinct',
    stationCoords: { x: 26, z: -61 },
    homeLocation: 'Vice Bay North',
    patrolZone: 'Bayview Botanical Park & Marina Pier',
    patrolVehicleName: 'VBPD Motor-7 Coastal Escort',
    personality: 'Friendly, community-minded, knows every shopkeeper',
    schedule: [
      { startHour: 8, endHour: 16, activity: 'Foot patrol in Bayview Botanical Park', locationName: 'Bayview Botanical Park', targetPos: { x: 22, y: 0.14, z: 16 } },
      { startHour: 16, endHour: 22, activity: 'Marina Promenade evening safety walk', locationName: 'Marina Pier', targetPos: { x: 42, y: 0.14, z: 4 } },
      { startHour: 22, endHour: 8, activity: 'Off-duty rest', locationName: 'Vice Bay North', targetPos: { x: 26, y: 0.14, z: -61 } },
    ],
    baseDialogues: {
      greeting: 'Good to see you out in Bayview Park! Local merchants appreciate courteous drivers around the mall.',
      patrol: 'Helping tourists find Coral Galleria and ensuring park benches stay welcoming.',
      advisory: 'Community service volunteers in Bayview Park always earn strong goodwill with city hall.',
      rain: 'Keep an umbrella handy—bay gusts pick up fast near the pier.',
      evening: 'Harbour patrols stay active until midnight.',
    },
  },
  {
    id: 'off_priya_sharma',
    badgeNumber: 'MPD-412',
    name: 'Lt. Priya Sharma',
    rank: 'Commercial Compliance Lieutenant',
    occupation: 'Metrovale Business Dispute & Corporate Fraud Officer',
    departmentId: 'dept_metrovale_pd',
    stationName: 'Metrovale Central Precinct',
    stationCoords: { x: -2400, z: -5250 },
    homeLocation: 'Metrovale Uptown',
    patrolZone: 'Metrovale Financial Core & High Court',
    patrolVehicleName: 'MPD Financial Sector Cruiser M-202',
    personality: 'Sharp, diplomatic, enforces fair commercial contracts',
    schedule: [
      { startHour: 7, endHour: 17, activity: 'Reviewing Metrovale business & lease audits', locationName: 'Metrovale Central Precinct', targetPos: { x: -2400, y: 0.14, z: -5250 } },
      { startHour: 17, endHour: 7, activity: 'Off-duty in Metrovale Uptown', locationName: 'Metrovale Uptown', targetPos: { x: -2250, y: 0.14, z: -5100 } },
    ],
    baseDialogues: {
      greeting: 'Welcome to Metrovale. Every commercial enterprise here operates on transparent ledgers.',
      patrol: 'Coordinating with Metrovale High Court on contract mediation and cargo disputes.',
      advisory: 'If you have a pending business dispute, attend a scheduled hearing with documentation ready.',
      rain: 'Metrovale transit lanes remain open despite the downpour.',
      evening: 'Financial District evening watch is active.',
    },
  },
  {
    id: 'off_thomas_blake',
    badgeNumber: 'MPD-455',
    name: 'Officer Thomas Blake',
    rank: 'Industrial Sector Officer',
    occupation: 'Metrovale Freight & Construction Zone Safety',
    departmentId: 'dept_metrovale_pd',
    stationName: 'Metrovale Central Precinct',
    stationCoords: { x: -2400, z: -5250 },
    homeLocation: 'Lakewood Causeway',
    patrolZone: 'Metrovale Industrial Belt',
    patrolVehicleName: 'MPD Industrial Compliance SUV M-215',
    personality: 'Practical, steady, safety-first around heavy machinery',
    schedule: [
      { startHour: 6, endHour: 15, activity: 'Inspecting construction haul routes', locationName: 'Metrovale Industrial', targetPos: { x: -2600, y: 0.14, z: -4800 } },
      { startHour: 15, endHour: 6, activity: 'Off-duty at Lakewood', locationName: 'Lakewood', targetPos: { x: -1200, y: 0.14, z: -2200 } },
    ],
    baseDialogues: {
      greeting: 'Keep haul trucks well-maintained in the industrial corridor and you will breeze past inspections.',
      patrol: 'Checking load tie-downs and warehouse perimeter access.',
      advisory: 'Trespassing inside restricted depots triggers automatic security logs.',
      rain: 'Muddy service roads near construction yards require low gear.',
      evening: 'Warehouse floodlights are active for night freight.',
    },
  },
  {
    id: 'off_derek_hollis',
    badgeNumber: 'IHP-019',
    name: 'Capt. Derek Hollis',
    rank: 'Highway Patrol Captain',
    occupation: 'Island Expressway & Suspension Bridge Commander',
    departmentId: 'dept_highway_patrol',
    stationName: 'Interstate Interchange Highway Patrol Post',
    stationCoords: { x: -4800, z: -2800 },
    homeLocation: 'Riverview Heights',
    patrolZone: '500 km² Ring Expressway & Lakewood Bridge',
    patrolVehicleName: 'IHP Pursuit Coupe H-01',
    personality: 'Crisp, decisive, respects skilled safe drivers',
    schedule: [
      { startHour: 7, endHour: 19, activity: 'Patrolling Ring Expressway & Bridges', locationName: 'Interstate Interchange', targetPos: { x: -4800, y: 0.14, z: -2800 } },
      { startHour: 19, endHour: 7, activity: 'Off-duty in Riverview', locationName: 'Riverview Town', targetPos: { x: 3200, y: 0.14, z: 1200 } },
    ],
    baseDialogues: {
      greeting: 'The Island Highway spans all 17 settlements—drive smoothly and yield to responders.',
      patrol: 'Radar telemetry and bridge wind sensors are online across the causeway.',
      advisory: 'Excessive overspeed on public roads draws Highway Patrol citations.',
      rain: 'Hydroplaning risk rises above 120 km/h on the suspension bridge.',
      evening: 'Highway reflector beacons are active through the mountain tunnels.',
    },
  },
  {
    id: 'off_claire_bennett',
    badgeNumber: 'IHP-042',
    name: 'Trooper Claire Bennett',
    rank: 'Highway Response Trooper',
    occupation: 'Tunnel Safety & Roadside Incident Coordinator',
    departmentId: 'dept_highway_patrol',
    stationName: 'Interstate Interchange Highway Patrol Post',
    stationCoords: { x: -4800, z: -2800 },
    homeLocation: 'Sunridge North',
    patrolZone: 'Mountain Passes & Coastal Highway',
    patrolVehicleName: 'IHP Bridge & Tunnel Response Unit H-09',
    personality: 'Helpful, energetic, first on scene for roadside breakdowns',
    schedule: [
      { startHour: 12, endHour: 23, activity: 'Monitoring mountain tunnels & roadside assistance', locationName: 'Coastal Highway', targetPos: { x: -3200, y: 0.14, z: -1500 } },
      { startHour: 23, endHour: 12, activity: 'Off-duty rest', locationName: 'Sunridge', targetPos: { x: 1400, y: 0.14, z: -1900 } },
    ],
    baseDialogues: {
      greeting: 'If a vehicle breaks down on the Ring Expressway, dispatch can send recovery and medical aid fast.',
      patrol: 'All tunnel ventilation and emergency callboxes checked clear.',
      advisory: 'Settle road incident reports promptly to keep your highway clearance active.',
      rain: 'Mountain passes get foggy in rain—use low beams!',
      evening: 'Night road visibility is crisp along the illuminated bays.',
    },
  },
  {
    id: 'off_rafael_santos',
    badgeNumber: 'PORT-701',
    name: 'Cmdr. Rafael Santos',
    rank: 'Port Security Commander',
    occupation: 'Harbor Berth Access & Maritime Customs Chief',
    departmentId: 'dept_port_security',
    stationName: 'Port Royale Harbor Security Command',
    stationCoords: { x: 4900, z: 3200 },
    homeLocation: 'Port Royale Terrace',
    patrolZone: 'Port Royale Docks & Vice Bay Marina',
    patrolVehicleName: 'Harbor Security SUV P-301',
    personality: 'By-the-book, protective of honest dockworkers',
    schedule: [
      { startHour: 6, endHour: 18, activity: 'Supervising Port Royale container gates', locationName: 'Port Royale Command', targetPos: { x: 4900, y: 0.14, z: 3200 } },
      { startHour: 18, endHour: 6, activity: 'Off-duty near harbor', locationName: 'Port Royale Terrace', targetPos: { x: 4750, y: 0.14, z: 3050 } },
    ],
    baseDialogues: {
      greeting: 'Port Royale handles cargo for every shop on the island. Keep your shipping manifests verified.',
      patrol: 'Inspection cranes and dock gates are running at full capacity.',
      advisory: 'Unauthorized entry onto active container berths triggers a Port Security restriction.',
      rain: 'Storm surges slow crane operations—watch for slick timber docks.',
      evening: 'Night customs shifts monitor incoming ferries.',
    },
  },
  {
    id: 'off_helen_park',
    badgeNumber: 'PORT-714',
    name: 'Officer Helen Park',
    rank: 'Marine Patrol Officer',
    occupation: 'Coastal Cutter & Marina Safety Specialist',
    departmentId: 'dept_port_security',
    stationName: 'Port Royale Harbor Security Command',
    stationCoords: { x: 4900, z: 3200 },
    homeLocation: 'Vice Bay Marina',
    patrolZone: 'Coastal Waters & Marina Slips',
    patrolVehicleName: 'Coastal Responder Cutter P-Sea-4',
    personality: 'Adventurous, reliable, coordinates with Coast Guard & Fire',
    schedule: [
      { startHour: 9, endHour: 20, activity: 'Waterfront slip safety & marine beacon patrol', locationName: 'Vice Bay Marina', targetPos: { x: 58, y: 0.14, z: 4 } },
      { startHour: 20, endHour: 9, activity: 'Off-duty at Marina', locationName: 'Marina Suites', targetPos: { x: 30, y: 0.14, z: -50 } },
    ],
    baseDialogues: {
      greeting: 'Keep wake speeds low inside the marina basin—sailboats and kayaks share these slips!',
      patrol: 'Buoys and lighthouse lamps are calibrated across Vice Bay.',
      advisory: 'Harbor fines clear automatically once settled at Port Security or Municipal Court.',
      rain: 'Whitecaps picking up offshore—stay close to the breakwater.',
      evening: 'Beacon sweep is active across Silver Sands Bay.',
    },
  },
  {
    id: 'off_kenji_watanabe',
    badgeNumber: 'AIR-803',
    name: 'Chief Kenji Watanabe',
    rank: 'Airport Security Chief',
    occupation: 'Airside Perimeter & Aviation Charter Clearance Officer',
    departmentId: 'dept_airport_security',
    stationName: 'Urbanverse International Airport Security Hub',
    stationCoords: { x: -7500, z: -1800 },
    homeLocation: 'Greenfield West',
    patrolZone: 'Runways, Hangars & Passenger Terminal',
    patrolVehicleName: 'Airfield Perimeter Cruiser A-401',
    personality: 'Focused, courteous, runs precision aviation schedules',
    schedule: [
      { startHour: 5, endHour: 17, activity: 'Airside hangar clearance & perimeter patrol', locationName: 'International Airport Terminal', targetPos: { x: -7500, y: 0.14, z: -1800 } },
      { startHour: 17, endHour: 5, activity: 'Off-duty in Greenfield West', locationName: 'Greenfield Farms', targetPos: { x: -3900, y: 0.14, z: 1400 } },
    ],
    baseDialogues: {
      greeting: 'Charter flights need verified tarmac clearance—Elena’s Horizon flights are cleared on Gate 2.',
      patrol: 'Runway lighting and airside crash-rescue teams are standing by.',
      advisory: 'Active airport restrictions pause private hangar access until cleared by court or station.',
      rain: 'Crosswind advisory active for light seaplanes and private jets.',
      evening: 'Approach beacons are lit for late-evening arrivals.',
    },
  },
  {
    id: 'off_grace_holloway',
    badgeNumber: 'REG-905',
    name: 'Sheriff Grace Holloway',
    rank: 'Regional Precinct Commander',
    occupation: 'Riverview, Evergreen Forest & Rural Communities Sheriff',
    departmentId: 'dept_regional_stations',
    stationName: 'Riverview Town Hall Precinct',
    stationCoords: { x: 3200, z: 1200 },
    homeLocation: 'Riverview Homestead',
    patrolZone: 'Riverview, Zenith Lake & Evergreen Forest',
    patrolVehicleName: 'Regional All-Terrain 4x4 R-501',
    personality: 'Warm, grounded, prioritizes restorative community service',
    schedule: [
      { startHour: 7, endHour: 18, activity: 'Community outreach & rural road check-ins', locationName: 'Riverview Town Hall Precinct', targetPos: { x: 3200, y: 0.14, z: 1200 } },
      { startHour: 18, endHour: 7, activity: 'Off-duty at Riverview Homestead', locationName: 'Riverview', targetPos: { x: 3100, y: 0.14, z: 1120 } },
    ],
    baseDialogues: {
      greeting: 'Out here in Riverview and Evergreen, neighbors look out for one another.',
      patrol: 'Checking timber bridges and overseeing Civic Community Service volunteers.',
      advisory: 'Completing a community service shift restores trust quickly across all regional stations.',
      rain: 'Watch for fallen pine branches on the Evergreen logging roads.',
      evening: 'Porch lights are on across Riverview—drive safely!',
    },
  },
  {
    id: 'off_samir_patel',
    badgeNumber: 'REG-922',
    name: 'Deputy Samir Patel',
    rank: 'Alpine & Frontier Deputy',
    occupation: 'Frostpeak Alpine Pass & Eastern Frontier Patrol',
    departmentId: 'dept_regional_stations',
    stationName: 'Frostpeak Alpine Safety Station',
    stationCoords: { x: -6800, z: -5600 },
    homeLocation: 'Frostpeak Village',
    patrolZone: 'Frostpeak Mountains & Eastern Frontier',
    patrolVehicleName: 'Frostpeak Alpine Rescue Cruiser R-512',
    personality: 'Steady, resourceful in extreme weather',
    schedule: [
      { startHour: 8, endHour: 20, activity: 'Alpine pass weather & snow-chain check', locationName: 'Frostpeak Safety Station', targetPos: { x: -6800, y: 0.14, z: -5600 } },
      { startHour: 20, endHour: 8, activity: 'Off-duty in Frostpeak Village', locationName: 'Frostpeak Village', targetPos: { x: -6700, y: 0.14, z: -5520 } },
    ],
    baseDialogues: {
      greeting: 'Mountain elevation changes quickly past Zenith Ridge—check tire grip before ascending!',
      patrol: 'Escorting supply vans and coordinating alpine medical airlifts.',
      advisory: 'Keep vehicles well-serviced on steep passes to avoid hazardous roadside citations.',
      rain: 'Rain down in Vice Bay often means snow squalls up here at Frostpeak!',
      evening: 'Reflective snow poles mark the pass after dusk.',
    },
  },
];

export const ISLAND_COURTHOUSES: IslandCourthouseDefinition[] = [
  {
    id: 'court_vice_bay_municipal',
    name: 'Vice Bay Municipal Court & Civic Justice Annex',
    district: 'Ocean Drive North Civic Quarter',
    coordinates: { x: 34, z: -48 },
    services: [
      'Fine Payment & Citation Settlement',
      'Dispute & Hearing Docket',
      'Community Service Assignment',
      'Legal Appointment Scheduling',
    ],
    presidingOfficial: 'Magistrate Evelyn Brooks',
  },
  {
    id: 'court_metrovale_high',
    name: 'Metrovale Commercial & High Court',
    district: 'Metrovale Financial Core',
    coordinates: { x: -2340, z: -5180 },
    services: [
      'Commercial Contract Arbitration',
      'Permit & Business License Review',
      'Formal Story Hearings',
    ],
    presidingOfficial: 'Justice Howard Sterling-Cole',
  },
  {
    id: 'court_riverview_circuit',
    name: 'Riverview Regional Circuit Court',
    district: 'Riverview Town',
    coordinates: { x: 3250, z: 1260 },
    services: [
      'Regional Traffic Appeals',
      'Restorative Community Service Credits',
      'Agricultural & Park Mediation',
    ],
    presidingOfficial: 'Judge Clara Morales',
  },
];

export const EMERGENCY_SERVICE_STATIONS: EmergencyServiceStation[] = [
  {
    id: 'ems_vice_bay_dispatch',
    name: 'Vice Bay Joint Emergency Dispatch Center',
    serviceCategory: 'Joint Dispatch Center',
    zoneLabel: 'Vice Bay Core',
    coordinates: { x: 26, z: -61 },
    assignedUnits: ['VBPD Unit-101', 'Medic-12 Ambulance', 'Engine-1 Pumper'],
    signalPreemptionCapable: true,
  },
  {
    id: 'ems_vice_bay_hospital',
    name: 'Vice Bay General Hospital EMS Bay',
    serviceCategory: 'Ambulance & EMS',
    zoneLabel: 'Vice Bay North',
    coordinates: { x: -48, z: -61 },
    assignedUnits: ['Medic-12 Intensive Care Ambulance', 'Medic-19 Rapid Response SUV'],
    signalPreemptionCapable: true,
  },
  {
    id: 'ems_vice_bay_fire_1',
    name: 'Vice Bay Fire Station #1',
    serviceCategory: 'Fire & Rescue',
    zoneLabel: 'Vice Bay South Harbour',
    coordinates: { x: -48, z: 61 },
    assignedUnits: ['Engine-1 Heavy Pumper', 'Ladder-4 Aerial Rescue'],
    signalPreemptionCapable: true,
  },
  {
    id: 'ems_metrovale_hub',
    name: 'Metrovale Emergency & Trauma Hub',
    serviceCategory: 'Joint Dispatch Center',
    zoneLabel: 'Metrovale',
    coordinates: { x: -2420, z: -5210 },
    assignedUnits: ['MPD Unit-202', 'Metro-Medic-4', 'Metro-Ladder-7'],
    signalPreemptionCapable: true,
  },
  {
    id: 'ems_port_royale_rescue',
    name: 'Port Royale Marine Fire & Harbor Safety',
    serviceCategory: 'Fire & Rescue',
    zoneLabel: 'Port Royale',
    coordinates: { x: 4920, z: 3180 },
    assignedUnits: ['Harbor Fireboat-2', 'Port Security SUV P-301'],
    signalPreemptionCapable: true,
  },
  {
    id: 'ems_frostpeak_alpine',
    name: 'Frostpeak Alpine Rescue & Paramedic Post',
    serviceCategory: 'Ambulance & EMS',
    zoneLabel: 'Frostpeak Mountains',
    coordinates: { x: -6820, z: -5580 },
    assignedUnits: ['Alpine Rescue 4x4 Medic', 'Frostpeak Cruiser R-512'],
    signalPreemptionCapable: false,
  },
];

export function getOfficerSimulationTier(distanceMeters: number): NPCSimulationLevel {
  if (distanceMeters <= 180) return 'nearby_full';
  if (distanceMeters <= 950) return 'medium_nav';
  if (distanceMeters <= 4500) return 'distant_schedule';
  return 'unloaded_state';
}

export function getActiveOfficerScheduleSlot(
  officer: PoliceOfficerNPC,
  hourOfDay: number
): NPCScheduleSlot {
  const h = ((hourOfDay % 24) + 24) % 24;
  for (const slot of officer.schedule) {
    if (slot.startHour <= slot.endHour) {
      if (h >= slot.startHour && h < slot.endHour) return slot;
    } else {
      if (h >= slot.startHour || h < slot.endHour) return slot;
    }
  }
  return officer.schedule[0];
}

export function getOfficerContextDialogue(
  officer: PoliceOfficerNPC,
  lawState: LawAndReputationState,
  hourOfDay: number,
  weather: WeatherState
): string {
  if (lawState.outstandingFines > 0 || lawState.legalAttentionLevel >= 2) {
    return `${officer.baseDialogues.advisory} (Current status: ${lawState.legalStatus}, Fines: $${lawState.outstandingFines.toLocaleString()})`;
  }
  if (weather === 'rain' || weather === 'heavy_rain' || weather === 'storm') {
    return officer.baseDialogues.rain;
  }
  const h = ((hourOfDay % 24) + 24) % 24;
  if (h >= 19 || h < 5) {
    return officer.baseDialogues.evening;
  }
  const slot = getActiveOfficerScheduleSlot(officer, hourOfDay);
  if (slot.locationName.toLowerCase().includes('precinct') || slot.locationName.toLowerCase().includes('patrol')) {
    return officer.baseDialogues.patrol;
  }
  return officer.baseDialogues.greeting;
}

export function computeDerivedLegalStatus(params: {
  legalAttentionLevel: number;
  outstandingFines: number;
  activeInvestigationsCount: number;
  hasScheduledSummons: boolean;
  hasActiveRestrictions: boolean;
}): LegalStatus {
  if (params.hasScheduledSummons || params.legalAttentionLevel >= 4) {
    return 'Court Summons';
  }
  if (params.hasActiveRestrictions) {
    return 'Probation / Restricted';
  }
  if (params.activeInvestigationsCount > 0 || params.legalAttentionLevel === 3) {
    return 'Under Inquiry';
  }
  if (params.outstandingFines > 0 || params.legalAttentionLevel === 2) {
    return 'Active Citation';
  }
  if (params.legalAttentionLevel === 1) {
    return 'Caution Advisory';
  }
  return 'Clear Citizen';
}

export function recalculateLawStateSummary(state: LawAndReputationState): LawAndReputationState {
  const unpaidFines = state.incidents
    .filter((inc) => !inc.finePaid && inc.investigationStatus !== 'Resolved')
    .reduce((sum, inc) => sum + inc.fineAmount, 0);
  const activeInvestigations = state.incidents.filter(
    (inc) => inc.investigationStatus === 'Under Review' || inc.investigationStatus === 'Logged'
  ).length;
  const hasScheduledSummons = state.incidents.some(
    (inc) => inc.investigationStatus === 'Hearing Scheduled'
  );
  const hasActiveRestrictions = state.legalRestrictions.some((r) => r.active);

  const legalStatus = computeDerivedLegalStatus({
    legalAttentionLevel: state.legalAttentionLevel,
    outstandingFines: unpaidFines,
    activeInvestigationsCount: activeInvestigations,
    hasScheduledSummons,
    hasActiveRestrictions,
  });

  return {
    ...state,
    outstandingFines: unpaidFines,
    activeInvestigationsCount: activeInvestigations,
    legalStatus,
  };
}

export function createInitialLawAndReputationState(): LawAndReputationState {
  const initialIncidents: LawIncidentRecord[] = [
    {
      id: 'inc_ch01_port_manifest_audit',
      incidentType: 'story_investigation',
      title: 'Port Royale Container Manifest Inquiry (Inspector Adrian)',
      departmentId: 'dept_port_security',
      departmentName: 'Port Security',
      locationName: 'Port Royale Berth 4 & Vice Bay Marina',
      coordinates: { x: 4900, z: 3200 },
      timestampLabel: 'Day 1 · 09:15 AM',
      involvedCharacters: ['Phoenix Carter', 'Inspector Adrian Vance', 'Victor Moretti'],
      severity: 'Moderate',
      investigationStatus: 'Under Review',
      witnessStatements: [
        {
          id: 'wit_port_1',
          witnessName: 'Maya Lin',
          role: 'Marine Telemetry Architect',
          statement: 'Confirmed berth telemetry timestamps match normal ferry schedules except for Crate #408.',
          reliability: 'Corroborated',
        },
      ],
      evidenceRecords: [
        {
          id: 'ev_port_manifest',
          code: 'EV-104A',
          label: 'Stamped Harbor Customs Manifest (Fictional Case File)',
          category: 'Port Manifest',
          summary: 'Shows Victor Moretti’s logistics shell firm listed as consignee on Marina slip 4.',
        },
      ],
      fineAmount: 0,
      finePaid: true,
      attentionDelta: 0,
      storyConsequenceSummary:
        'Provides peaceful civic evidence for Inspector Adrian’s Clean Harbor Accord route.',
    },
    {
      id: 'inc_vice_bay_civic_baseline',
      incidentType: 'public_disturbance',
      title: 'Ocean Drive Parade Crowd Permit Verification',
      departmentId: 'dept_vice_bay_pd',
      departmentName: 'Vice Bay Police Department',
      locationName: 'Ocean Drive Promenade',
      coordinates: { x: 0, z: 14 },
      timestampLabel: 'Day 1 · 08:30 AM',
      involvedCharacters: ['Phoenix Carter', 'Sgt. Nadia Chen'],
      severity: 'Minor',
      investigationStatus: 'Resolved',
      witnessStatements: [
        {
          id: 'wit_civic_1',
          witnessName: 'Officer Marcus Reed',
          role: 'Foot Patrol Officer',
          statement: 'Vendor stands along Ocean Drive were properly spaced for morning pedestrian traffic.',
          reliability: 'Verified',
        },
      ],
      evidenceRecords: [
        {
          id: 'ev_civic_permit',
          code: 'EV-002C',
          label: 'Promenade Civic Clearance Slip',
          category: 'Civic Document',
          summary: 'Routine administrative clearance filed with Vice Bay Police Department.',
        },
      ],
      fineAmount: 0,
      finePaid: true,
      attentionDelta: 0,
      storyConsequenceSummary: 'Establishes positive community trust baseline in Vice Bay.',
    },
  ];

  const dispatchUnits: EmergencyDispatchUnitState[] = [
    {
      id: 'unit_vbpd_101',
      callsign: 'VBPD Unit-101',
      serviceType: 'police',
      departmentOrStation: 'Vice Bay Police Department',
      status: 'Patrolling',
      assignedLocation: 'Ocean Drive Promenade',
      lastDispatchTimestamp: '03:30 PM',
    },
    {
      id: 'unit_medic_12',
      callsign: 'Medic-12 EMS',
      serviceType: 'ambulance',
      departmentOrStation: 'Vice Bay General Hospital EMS',
      status: 'Patrolling',
      assignedLocation: 'North Civic Quarter / Ocean Drive',
      lastDispatchTimestamp: '03:20 PM',
    },
    {
      id: 'unit_engine_1',
      callsign: 'Engine-1 Rescue',
      serviceType: 'fire_engine',
      departmentOrStation: 'Vice Bay Fire Station #1',
      status: 'Standby',
      assignedLocation: 'Harbour South Fire Station #1',
      lastDispatchTimestamp: '02:45 PM',
    },
    {
      id: 'unit_ihp_01',
      callsign: 'IHP-01 Cruiser',
      serviceType: 'police',
      departmentOrStation: 'Island Highway Patrol',
      status: 'Patrolling',
      assignedLocation: 'Lakewood Suspension Bridge & Ring Expressway',
      lastDispatchTimestamp: '03:15 PM',
    },
  ];

  return {
    publicReputation: 72,
    legalStatus: 'Clear Citizen',
    legalAttentionLevel: 0,
    communityTrust: 64,
    outstandingFines: 0,
    activeInvestigationsCount: 1,
    completedCommunityServiceShifts: 0,
    legalRestrictions: [
      {
        id: 'rest_harbor_permit',
        title: 'Port Royale Express Berth Clearance',
        departmentId: 'dept_port_security',
        reason: 'Clear of restrictions — unrestricted maritime dock access active.',
        active: false,
      },
      {
        id: 'rest_highway_license',
        title: 'Commercial Expressway License Standing',
        departmentId: 'dept_highway_patrol',
        reason: 'Valid for all passenger, cargo, and passenger-transit routes.',
        active: false,
      },
    ],
    incidents: initialIncidents,
    courtAppointments: [
      {
        id: 'appt_initial_adrian',
        courtId: 'court_vice_bay_municipal',
        courtName: 'Vice Bay Municipal Court & Civic Justice Annex',
        purpose: 'Voluntary Witness Deposition — Port Royale Manifest Inquiry',
        scheduledSlotLabel: 'Next Civic Session · Chamber B',
        status: 'Scheduled',
      },
    ],
    dispatchUnits,
    storyConsequenceNotes: [
      'Clean civic baseline in Vice Bay keeps Celeste Morgan & Inspector Adrian Vance cooperative.',
    ],
    officerInteractionsCount: 0,
  };
}

export function createIncidentRecord(params: {
  incidentType: IncidentCategory;
  title: string;
  departmentId: PoliceDepartmentId;
  locationName: string;
  coordinates: { x: number; z: number };
  gameHour: number;
  involvedCharacters: string[];
  severity: IncidentSeverity;
  witnessName: string;
  witnessRole: string;
  witnessStatement: string;
  evidenceLabel: string;
  evidenceCategory: EvidenceItemRecord['category'];
  evidenceSummary: string;
  fineAmount: number;
  storyConsequenceSummary: string;
}): LawIncidentRecord {
  const dept =
    POLICE_DEPARTMENTS.find((d) => d.id === params.departmentId) ?? POLICE_DEPARTMENTS[0];
  const uid = `${Date.now().toString(36)}_${Math.floor(Math.random() * 9000 + 1000)}`;
  const attentionDelta =
    params.severity === 'Major' ? 2 : params.severity === 'Moderate' ? 1 : 1;

  return {
    id: `inc_${uid}`,
    incidentType: params.incidentType,
    title: params.title,
    departmentId: dept.id,
    departmentName: dept.name,
    locationName: params.locationName,
    coordinates: params.coordinates,
    timestampLabel: formatGameHourLabel(params.gameHour),
    involvedCharacters: params.involvedCharacters,
    severity: params.severity,
    investigationStatus:
      params.severity === 'Major' ? 'Hearing Scheduled' : 'Under Review',
    witnessStatements: [
      {
        id: `wit_${uid}`,
        witnessName: params.witnessName,
        role: params.witnessRole,
        statement: params.witnessStatement,
        reliability: params.severity === 'Minor' ? 'Verified' : 'Corroborated',
      },
    ],
    evidenceRecords: [
      {
        id: `ev_${uid}`,
        code: `EV-${uid.slice(-4).toUpperCase()}`,
        label: params.evidenceLabel,
        category: params.evidenceCategory,
        summary: params.evidenceSummary,
      },
    ],
    fineAmount: Math.max(0, Math.round(params.fineAmount)),
    finePaid: params.fineAmount <= 0,
    attentionDelta,
    storyConsequenceSummary: params.storyConsequenceSummary,
  };
}

// =============================================================================
// PHASE 8 PERSISTENCE SNAPSHOT (LOCAL STORAGE + CLOUD BRIDGE SAFE FALLBACK)
// =============================================================================
export type Phase8LawSaveSnapshot = LawAndReputationState;

const PHASE8_STORAGE_KEY = 'urbanverse_phase8_law_v1';
let memoryPhase8Snapshot: Phase8LawSaveSnapshot | null = null;

export function savePhase8LawSnapshot(snapshot: Phase8LawSaveSnapshot): void {
  const bounded: Phase8LawSaveSnapshot = {
    ...snapshot,
    incidents: snapshot.incidents.slice(0, 60),
    courtAppointments: snapshot.courtAppointments.slice(0, 20),
    storyConsequenceNotes: snapshot.storyConsequenceNotes.slice(0, 25),
  };
  memoryPhase8Snapshot = JSON.parse(JSON.stringify(bounded)) as Phase8LawSaveSnapshot;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PHASE8_STORAGE_KEY, JSON.stringify(bounded));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function parsePhase8LawSnapshot(rawJson: string | null): Phase8LawSaveSnapshot | null {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (
      typeof parsed.publicReputation !== 'number' ||
      !Number.isFinite(parsed.publicReputation) ||
      typeof parsed.legalStatus !== 'string' ||
      typeof parsed.legalAttentionLevel !== 'number' ||
      !Number.isFinite(parsed.legalAttentionLevel) ||
      typeof parsed.communityTrust !== 'number' ||
      !Number.isFinite(parsed.communityTrust) ||
      typeof parsed.outstandingFines !== 'number' ||
      !Number.isFinite(parsed.outstandingFines) ||
      !Array.isArray(parsed.legalRestrictions) ||
      !Array.isArray(parsed.incidents) ||
      !Array.isArray(parsed.courtAppointments) ||
      !Array.isArray(parsed.dispatchUnits) ||
      !Array.isArray(parsed.storyConsequenceNotes)
    ) {
      return null;
    }

    return parsed as unknown as Phase8LawSaveSnapshot;
  } catch {
    return null;
  }
}

export function loadPhase8LawSnapshot(): Phase8LawSaveSnapshot | null {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PHASE8_STORAGE_KEY);
      const validated = parsePhase8LawSnapshot(raw);
      if (validated) {
        return validated;
      }
    }
  } catch {
    // ignore parse errors
  }
  return memoryPhase8Snapshot
    ? (JSON.parse(JSON.stringify(memoryPhase8Snapshot)) as Phase8LawSaveSnapshot)
    : null;
}
