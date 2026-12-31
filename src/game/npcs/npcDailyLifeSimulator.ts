import { WeatherState } from '../../types/game';
import { NPCOccupationCategory } from './UniqueNPCRegistry';
import { NPC_100_PROFESSION_TEMPLATES } from './npcCharacterDesignLibrary';
import {
  PopulationSettlementId,
  SETTLEMENT_POPULATION_PROFILES,
  WorldPopulation600kDatabase,
} from './worldPopulation600k';
import { PUBLIC_BUS_STOPS } from '../transport/publicTransportNetwork';

// ============================================================================
// PHASE 38 — COMPLETE NPC DAILY LIFE AND OCCUPATION SIMULATION
// Configurable 24-hour routines, profession-specific activities across all
// 11 occupation groups, building station interactions, non-teleporting daily
// transport mode selection, genuine economy transaction hooks, multi-tier
// 600k background progression, conflict prevention, and compact persistence.
// ============================================================================

export type DailyActivityType =
  | 'waking_up'
  | 'getting_ready'
  | 'eating_meal'
  | 'leaving_home'
  | 'commuting_to_work'
  | 'working'
  | 'taking_break'
  | 'shopping'
  | 'dining_out'
  | 'socializing'
  | 'recreation'
  | 'returning_home'
  | 'relaxing'
  | 'sleeping';

export const DAILY_ACTIVITY_LIST: DailyActivityType[] = [
  'waking_up',
  'getting_ready',
  'eating_meal',
  'leaving_home',
  'commuting_to_work',
  'working',
  'taking_break',
  'shopping',
  'dining_out',
  'socializing',
  'recreation',
  'returning_home',
  'relaxing',
  'sleeping',
];

export const ACTIVITY_TO_CODE: Record<DailyActivityType, number> = DAILY_ACTIVITY_LIST.reduce(
  (acc, act, i) => {
    acc[act] = i;
    return acc;
  },
  {} as Record<DailyActivityType, number>
);

export type DailyTransportMode = 'walk' | 'bus' | 'taxi' | 'metro' | 'rail' | 'personal_vehicle';

export type ShiftScheduleKind =
  | 'standard_day'
  | 'early_shift'
  | 'swing_shift'
  | 'night_shift'
  | 'split_hospitality'
  | 'academic_day'
  | 'visitor_itinerary'
  | 'rural_dawn';

export type BuildingStationKind =
  | 'residence_bed'
  | 'residence_kitchen'
  | 'office_desk'
  | 'shop_counter'
  | 'restaurant_table'
  | 'patrol_route'
  | 'medical_ward'
  | 'classroom_desk'
  | 'industrial_worksite'
  | 'transit_vehicle'
  | 'farm_field'
  | 'terminal_gate'
  | 'attraction_plaza'
  | 'public_bench';

export interface DailyScheduleBlock {
  startHour: number;
  endHour: number;
  activity: DailyActivityType;
  targetZone: 'home' | 'work' | 'shop' | 'restaurant' | 'public_recreation' | 'transit_route';
  stationKind: BuildingStationKind;
  outdoorActivity: boolean;
}

export interface OccupationBehaviorProfile {
  category: NPCOccupationCategory;
  groupLabel: string;
  primaryShift: ShiftScheduleKind;
  alternateShift: ShiftScheduleKind;
  workstation: BuildingStationKind;
  workTasks: string[];
  breakTasks: string[];
  indoorWorkplace: boolean;
  weatherSensitiveWork: boolean;
  averageShiftHours: number;
}

export interface NpcDailyLifeState {
  npcIndex: number;
  npcId: string;
  scheduleKind: ShiftScheduleKind;
  shiftOffsetHours: number;
  dayOfWeek: number; // 0..6
  isWorkingDay: boolean;
  homeBuildingId: string;
  workplaceFacilityId: string;
  currentActivity: DailyActivityType;
  nextPlannedActivity: DailyActivityType;
  currentLocationId: string;
  targetLocationId: string;
  currentPos: { x: number; z: number };
  targetPos: { x: number; z: number };
  travelMode: DailyTransportMode;
  inTransit: boolean;
  insideBuildingId: string | null;
  activeStation: BuildingStationKind;
  activeTaskLabel: string;
  activityProgress01: number;
  failedActivityCount: number;
  lastFallbackReason: string | null;
  lastTransactedKey?: string;
  lastSimHour: number;
}

export interface GenuineNpcEconomyTransaction {
  id: string;
  npcIndex: number;
  npcId: string;
  facilityId: string;
  settlementId: PopulationSettlementId;
  kind: 'food_purchase' | 'retail_shopping' | 'restaurant_dining' | 'transit_fare' | 'service_fee';
  amountCredits: number;
  gameHour: number;
}

export interface CompactDailyLifeSaveRecord {
  npcIndex: number;
  currentActivity: DailyActivityType;
  currentLocationId: string;
  homeBuildingId: string;
  workplaceFacilityId: string;
  scheduleKind: ShiftScheduleKind;
  activityProgress01: number;
  lastSimHour: number;
}

// ============================================================================
// 1. PROFESSION-SPECIFIC OCCUPATION PROFILES (ALL 13 CATEGORIES / 11 GROUPS)
// ============================================================================

export const OCCUPATION_BEHAVIOR_PROFILES: Record<NPCOccupationCategory, OccupationBehaviorProfile> = {
  office_worker: {
    category: 'office_worker',
    groupLabel: 'Office Workers',
    primaryShift: 'standard_day',
    alternateShift: 'early_shift',
    workstation: 'office_desk',
    workTasks: ['Working at assigned office desk', 'Attending department briefing', 'Reviewing project documents'],
    breakTasks: ['Coffee break in lobby café', 'Stretching on office terrace'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 8,
  },
  shopkeeper_owner: {
    category: 'shopkeeper_owner',
    groupLabel: 'Shopkeepers & Retail Workers',
    primaryShift: 'standard_day',
    alternateShift: 'swing_shift',
    workstation: 'shop_counter',
    workTasks: ['Opening shopfront & displays', 'Assisting retail customers at counter', 'Restocking shelves & inventory'],
    breakTasks: ['Quick lunch behind counter', 'Checking supplier deliveries'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 9,
  },
  restaurant_cafe: {
    category: 'restaurant_cafe',
    groupLabel: 'Restaurant & Café Workers',
    primaryShift: 'split_hospitality',
    alternateShift: 'swing_shift',
    workstation: 'restaurant_table',
    workTasks: ['Preparing dining room & espresso bar', 'Serving meals to tables', 'Clearing & sanitizing dining stations'],
    breakTasks: ['Staff meal in kitchen lounge', 'Shift handover briefing'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 8.5,
  },
  police_security: {
    category: 'police_security',
    groupLabel: 'Police & Security Staff',
    primaryShift: 'early_shift',
    alternateShift: 'night_shift',
    workstation: 'patrol_route',
    workTasks: ['Patrolling designated public avenue', 'Monitoring precinct dispatch', 'Assisting pedestrians at crossing'],
    breakTasks: ['Station coffee break', 'Filing patrol logbook'],
    indoorWorkplace: false,
    weatherSensitiveWork: false,
    averageShiftHours: 8,
  },
  medical_emergency: {
    category: 'medical_emergency',
    groupLabel: 'Medical Workers',
    primaryShift: 'early_shift',
    alternateShift: 'night_shift',
    workstation: 'medical_ward',
    workTasks: ['Conducting patient check-ins in clinic', 'Updating care charts at nurses station', 'Coordinating shift handover'],
    breakTasks: ['Hospital cafeteria break', 'Rest break in staff lounge'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 10,
  },
  teacher_student: {
    category: 'teacher_student',
    groupLabel: 'Teachers & Students',
    primaryShift: 'academic_day',
    alternateShift: 'standard_day',
    workstation: 'classroom_desk',
    workTasks: ['Attending scheduled classroom session', 'Participating in campus study group', 'Reviewing coursework in library'],
    breakTasks: ['Campus courtyard lunch break', 'Chatting with classmates between periods'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 7,
  },
  construction_industrial: {
    category: 'construction_industrial',
    groupLabel: 'Construction & Industrial Workers',
    primaryShift: 'early_shift',
    alternateShift: 'swing_shift',
    workstation: 'industrial_worksite',
    workTasks: ['Operating fabrication line', 'Inspecting structural framing & tools', 'Managing yard logistics'],
    breakTasks: ['Break room hydration & lunch', 'Safety equipment check'],
    indoorWorkplace: false,
    weatherSensitiveWork: true,
    averageShiftHours: 8.5,
  },
  driver_transit: {
    category: 'driver_transit',
    groupLabel: 'Drivers & Transport Workers',
    primaryShift: 'early_shift',
    alternateShift: 'swing_shift',
    workstation: 'transit_vehicle',
    workTasks: ['Operating scheduled bus/taxi route', 'Boarding & dropping off passengers at stops', 'Completing depot turnaround check'],
    breakTasks: ['Terminal driver lounge break', 'Vehicle safety walk-around'],
    indoorWorkplace: false,
    weatherSensitiveWork: false,
    averageShiftHours: 8.5,
  },
  architect_engineer: {
    category: 'architect_engineer',
    groupLabel: 'Architects & Engineers',
    primaryShift: 'standard_day',
    alternateShift: 'early_shift',
    workstation: 'office_desk',
    workTasks: ['Drafting civic infrastructure blueprints', 'Conducting site structural review', 'Coordinating engineering team'],
    breakTasks: ['Studio coffee break', 'Walking inspection near studio'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 8,
  },
  farmer_rural: {
    category: 'farmer_rural',
    groupLabel: 'Farmers & Rural Workers',
    primaryShift: 'rural_dawn',
    alternateShift: 'early_shift',
    workstation: 'farm_field',
    workTasks: ['Tending irrigated crop rows', 'Operating & maintaining farm machinery', 'Sorting harvest crates at barn'],
    breakTasks: ['Shaded porch midday meal', 'Checking weather & irrigation channels'],
    indoorWorkplace: false,
    weatherSensitiveWork: true,
    averageShiftHours: 9,
  },
  port_airport: {
    category: 'port_airport',
    groupLabel: 'Airport & Port Workers',
    primaryShift: 'early_shift',
    alternateShift: 'night_shift',
    workstation: 'terminal_gate',
    workTasks: ['Coordinating terminal gate departures', 'Managing ramp & quay freight handling', 'Checking passenger boarding manifests'],
    breakTasks: ['Terminal concourse staff break', 'Shift roster check-in'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 8.5,
  },
  entertainment_hospitality: {
    category: 'entertainment_hospitality',
    groupLabel: 'Entertainment & Hospitality Workers',
    primaryShift: 'split_hospitality',
    alternateShift: 'swing_shift',
    workstation: 'attraction_plaza',
    workTasks: ['Welcoming guests at resort & venue', 'Operating attraction & show schedule', 'Coordinating guest services'],
    breakTasks: ['Backstage hospitality lounge break', 'Refreshing event signage'],
    indoorWorkplace: true,
    weatherSensitiveWork: false,
    averageShiftHours: 8.5,
  },
  tourist_visitor: {
    category: 'tourist_visitor',
    groupLabel: 'Tourists & Visitors',
    primaryShift: 'visitor_itinerary',
    alternateShift: 'visitor_itinerary',
    workstation: 'attraction_plaza',
    workTasks: ['Exploring scenic attractions & promenades', 'Browsing waterfront shops & markets', 'Taking photos at local landmarks'],
    breakTasks: ['Relaxing at seaside café', 'Resting on plaza bench'],
    indoorWorkplace: false,
    weatherSensitiveWork: true,
    averageShiftHours: 7,
  },
};

// ============================================================================
// 2. CONFIGURABLE 24-HOUR SCHEDULE TEMPLATES (8 DISTINCT SHIFT PATTERNS)
// ============================================================================

export const SCHEDULE_TEMPLATES: Record<ShiftScheduleKind, DailyScheduleBlock[]> = {
  standard_day: [
    { startHour: 0, endHour: 6.5, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 6.5, endHour: 7.0, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 7.0, endHour: 7.5, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 7.5, endHour: 8.0, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 8.0, endHour: 8.2, activity: 'leaving_home', targetZone: 'home', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 8.2, endHour: 9.0, activity: 'commuting_to_work', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 9.0, endHour: 12.5, activity: 'working', targetZone: 'work', stationKind: 'office_desk', outdoorActivity: false },
    { startHour: 12.5, endHour: 13.5, activity: 'taking_break', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 13.5, endHour: 17.5, activity: 'working', targetZone: 'work', stationKind: 'office_desk', outdoorActivity: false },
    { startHour: 17.5, endHour: 18.5, activity: 'shopping', targetZone: 'shop', stationKind: 'shop_counter', outdoorActivity: false },
    { startHour: 18.5, endHour: 19.75, activity: 'dining_out', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 19.75, endHour: 20.75, activity: 'socializing', targetZone: 'public_recreation', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 20.75, endHour: 21.5, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 21.5, endHour: 23.0, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 23.0, endHour: 24.0, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
  ],
  early_shift: [
    { startHour: 0, endHour: 5.0, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 5.0, endHour: 5.4, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 5.4, endHour: 5.8, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 5.8, endHour: 6.2, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 6.2, endHour: 6.4, activity: 'leaving_home', targetZone: 'home', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 6.4, endHour: 7.0, activity: 'commuting_to_work', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 7.0, endHour: 11.0, activity: 'working', targetZone: 'work', stationKind: 'industrial_worksite', outdoorActivity: true },
    { startHour: 11.0, endHour: 11.75, activity: 'taking_break', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 11.75, endHour: 15.5, activity: 'working', targetZone: 'work', stationKind: 'industrial_worksite', outdoorActivity: true },
    { startHour: 15.5, endHour: 16.5, activity: 'shopping', targetZone: 'shop', stationKind: 'shop_counter', outdoorActivity: false },
    { startHour: 16.5, endHour: 18.0, activity: 'recreation', targetZone: 'public_recreation', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 18.0, endHour: 19.0, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 19.0, endHour: 20.0, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 20.0, endHour: 21.75, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 21.75, endHour: 24.0, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
  ],
  swing_shift: [
    { startHour: 0, endHour: 8.5, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 8.5, endHour: 9.0, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 9.0, endHour: 9.75, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 9.75, endHour: 10.5, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 10.5, endHour: 12.0, activity: 'recreation', targetZone: 'public_recreation', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 12.0, endHour: 12.75, activity: 'shopping', targetZone: 'shop', stationKind: 'shop_counter', outdoorActivity: false },
    { startHour: 12.75, endHour: 13.0, activity: 'leaving_home', targetZone: 'home', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 13.0, endHour: 13.75, activity: 'commuting_to_work', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 13.75, endHour: 18.0, activity: 'working', targetZone: 'work', stationKind: 'shop_counter', outdoorActivity: false },
    { startHour: 18.0, endHour: 18.75, activity: 'taking_break', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 18.75, endHour: 22.0, activity: 'working', targetZone: 'work', stationKind: 'shop_counter', outdoorActivity: false },
    { startHour: 22.0, endHour: 22.75, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 22.75, endHour: 24.0, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
  ],
  night_shift: [
    { startHour: 0, endHour: 3.0, activity: 'working', targetZone: 'work', stationKind: 'patrol_route', outdoorActivity: false },
    { startHour: 3.0, endHour: 3.75, activity: 'taking_break', targetZone: 'work', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 3.75, endHour: 6.5, activity: 'working', targetZone: 'work', stationKind: 'patrol_route', outdoorActivity: false },
    { startHour: 6.5, endHour: 7.25, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 7.25, endHour: 8.0, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 8.0, endHour: 15.5, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 15.5, endHour: 16.25, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 16.25, endHour: 17.0, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 17.0, endHour: 18.5, activity: 'socializing', targetZone: 'public_recreation', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 18.5, endHour: 19.75, activity: 'dining_out', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 19.75, endHour: 21.0, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 21.0, endHour: 21.25, activity: 'leaving_home', targetZone: 'home', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 21.25, endHour: 22.0, activity: 'commuting_to_work', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 22.0, endHour: 24.0, activity: 'working', targetZone: 'work', stationKind: 'patrol_route', outdoorActivity: false },
  ],
  split_hospitality: [
    { startHour: 0, endHour: 7.5, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 7.5, endHour: 8.0, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 8.0, endHour: 8.75, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 8.75, endHour: 9.25, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 9.25, endHour: 9.5, activity: 'leaving_home', targetZone: 'home', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 9.5, endHour: 10.25, activity: 'commuting_to_work', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 10.25, endHour: 14.5, activity: 'working', targetZone: 'work', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 14.5, endHour: 16.0, activity: 'taking_break', targetZone: 'public_recreation', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 16.0, endHour: 21.0, activity: 'working', targetZone: 'work', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 21.0, endHour: 21.75, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 21.75, endHour: 23.25, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 23.25, endHour: 24.0, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
  ],
  academic_day: [
    { startHour: 0, endHour: 6.5, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 6.5, endHour: 7.0, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 7.0, endHour: 7.5, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 7.5, endHour: 7.9, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 7.9, endHour: 8.0, activity: 'leaving_home', targetZone: 'home', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 8.0, endHour: 8.5, activity: 'commuting_to_work', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 8.5, endHour: 12.0, activity: 'working', targetZone: 'work', stationKind: 'classroom_desk', outdoorActivity: false },
    { startHour: 12.0, endHour: 13.0, activity: 'taking_break', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 13.0, endHour: 15.5, activity: 'working', targetZone: 'work', stationKind: 'classroom_desk', outdoorActivity: false },
    { startHour: 15.5, endHour: 17.5, activity: 'recreation', targetZone: 'public_recreation', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 17.5, endHour: 19.0, activity: 'socializing', targetZone: 'public_recreation', stationKind: 'public_bench', outdoorActivity: true },
    { startHour: 19.0, endHour: 19.6, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 19.6, endHour: 20.5, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 20.5, endHour: 22.5, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 22.5, endHour: 24.0, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
  ],
  visitor_itinerary: [
    { startHour: 0, endHour: 7.5, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 7.5, endHour: 8.25, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 8.25, endHour: 9.0, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 9.0, endHour: 10.0, activity: 'dining_out', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 10.0, endHour: 13.0, activity: 'recreation', targetZone: 'work', stationKind: 'attraction_plaza', outdoorActivity: true },
    { startHour: 13.0, endHour: 14.25, activity: 'dining_out', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 14.25, endHour: 16.5, activity: 'shopping', targetZone: 'shop', stationKind: 'shop_counter', outdoorActivity: false },
    { startHour: 16.5, endHour: 18.5, activity: 'socializing', targetZone: 'public_recreation', stationKind: 'attraction_plaza', outdoorActivity: true },
    { startHour: 18.5, endHour: 20.5, activity: 'dining_out', targetZone: 'restaurant', stationKind: 'restaurant_table', outdoorActivity: false },
    { startHour: 20.5, endHour: 21.5, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 21.5, endHour: 23.0, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 23.0, endHour: 24.0, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
  ],
  rural_dawn: [
    { startHour: 0, endHour: 4.75, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 4.75, endHour: 5.2, activity: 'waking_up', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
    { startHour: 5.2, endHour: 5.6, activity: 'getting_ready', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 5.6, endHour: 6.0, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 6.0, endHour: 6.25, activity: 'leaving_home', targetZone: 'home', stationKind: 'farm_field', outdoorActivity: true },
    { startHour: 6.25, endHour: 11.5, activity: 'working', targetZone: 'work', stationKind: 'farm_field', outdoorActivity: true },
    { startHour: 11.5, endHour: 12.75, activity: 'taking_break', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 12.75, endHour: 16.5, activity: 'working', targetZone: 'work', stationKind: 'farm_field', outdoorActivity: true },
    { startHour: 16.5, endHour: 17.75, activity: 'shopping', targetZone: 'shop', stationKind: 'shop_counter', outdoorActivity: false },
    { startHour: 17.75, endHour: 18.5, activity: 'returning_home', targetZone: 'transit_route', stationKind: 'transit_vehicle', outdoorActivity: true },
    { startHour: 18.5, endHour: 19.75, activity: 'eating_meal', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 19.75, endHour: 21.25, activity: 'relaxing', targetZone: 'home', stationKind: 'residence_kitchen', outdoorActivity: false },
    { startHour: 21.25, endHour: 24.0, activity: 'sleeping', targetZone: 'home', stationKind: 'residence_bed', outdoorActivity: false },
  ],
};

function wrapHour(h: number): number {
  return ((h % 24) + 24) % 24;
}

export function selectDailyTransportMode(
  distanceMeters: number,
  fromSettlementId: PopulationSettlementId,
  toSettlementId: PopulationSettlementId,
  npcIndex: number
): DailyTransportMode {
  if (distanceMeters <= 480) return 'walk';
  if (fromSettlementId !== toSettlementId) {
    if (
      (fromSettlementId === 'vice_bay_city' || fromSettlementId === 'metrovale_city') &&
      (toSettlementId === 'vice_bay_city' || toSettlementId === 'metrovale_city' || toSettlementId === 'urbanverse_airport')
    ) {
      return npcIndex % 3 === 0 ? 'rail' : 'bus';
    }
    return npcIndex % 5 === 0 ? 'personal_vehicle' : 'bus';
  }
  if (fromSettlementId === 'vice_bay_city' || fromSettlementId === 'metrovale_city') {
    if (distanceMeters > 950 && npcIndex % 3 === 0) return 'metro';
  }
  if (distanceMeters > 1100 && npcIndex % 4 === 0) return 'taxi';
  return npcIndex % 4 === 1 ? 'personal_vehicle' : 'bus';
}

// ============================================================================
// 3. DAILY LIFE & OCCUPATION SIMULATION ENGINE (SCALE-READY FOR 600,000 NPCS)
// ============================================================================

export class NpcDailyLifeSimulator {
  private readonly population: WorldPopulation600kDatabase;
  private readonly detailedStates = new Map<number, NpcDailyLifeState>();
  private readonly unavailableFacilities = new Set<string>();
  private readonly transactionLog: GenuineNpcEconomyTransaction[] = [];
  private readonly maxTransactionLog = 200;
  private backgroundCursor = 0;
  private lastBackgroundStepMs = 0;
  private totalBackgroundUpdates = 0;

  constructor(population: WorldPopulation600kDatabase) {
    this.population = population;
  }

  public setFacilityUnavailable(facilityId: string, unavailable: boolean): void {
    if (unavailable) {
      this.unavailableFacilities.add(facilityId);
    } else {
      this.unavailableFacilities.delete(facilityId);
    }
  }

  public getScheduleKindForNpc(npcIndex: number): ShiftScheduleKind {
    const idx = Math.max(0, Math.min(this.population.capacity - 1, Math.floor(npcIndex)));
    if (this.population.roleCode[idx] === 2) return 'visitor_itinerary';
    const tpl = NPC_100_PROFESSION_TEMPLATES[this.population.templateIdx[idx] % NPC_100_PROFESSION_TEMPLATES.length];
    const prof = OCCUPATION_BEHAVIOR_PROFILES[tpl.category];
    return this.population.scheduleProfileIdx[idx] % 3 === 0 ? prof.alternateShift : prof.primaryShift;
  }

  public getShiftOffsetHours(npcIndex: number): number {
    // Deterministic +/- 45 min stagger so thousands of citizens never move in lockstep
    const seed = this.population.appearanceSeed[npcIndex] ?? 0;
    return Number((((seed % 91) - 45) / 60).toFixed(2));
  }

  public isWorkingDayForNpc(npcIndex: number, dayOfWeek: number): boolean {
    const offDay1 = npcIndex % 7;
    const offDay2 = (offDay1 + 1) % 7;
    return dayOfWeek !== offDay1 && dayOfWeek !== offDay2;
  }

  public evaluateScheduleBlock(
    npcIndex: number,
    worldHour: number,
    dayOfWeek = 1,
    weather: WeatherState = 'clear'
  ): {
    scheduleKind: ShiftScheduleKind;
    currentBlock: DailyScheduleBlock;
    nextBlock: DailyScheduleBlock;
    progress01: number;
    isWorkingDay: boolean;
    weatherDiverted: boolean;
  } {
    const scheduleKind = this.getScheduleKindForNpc(npcIndex);
    const offset = this.getShiftOffsetHours(npcIndex);
    const localHour = wrapHour(worldHour + offset);
    const blocks = SCHEDULE_TEMPLATES[scheduleKind];
    const isWorkingDay = this.isWorkingDayForNpc(npcIndex, dayOfWeek);

    let blockIdx = blocks.length - 1;
    for (let i = 0; i < blocks.length; i++) {
      if (localHour >= blocks[i].startHour && localHour < blocks[i].endHour) {
        blockIdx = i;
        break;
      }
    }

    let currentBlock = blocks[blockIdx];
    const nextBlock = blocks[(blockIdx + 1) % blocks.length];
    const span = Math.max(0.1, currentBlock.endHour - currentBlock.startHour);
    const progress01 = Math.max(0, Math.min(1, (localHour - currentBlock.startHour) / span));

    // Days off convert work shifts into recreation/shopping/relaxing
    if (!isWorkingDay && (currentBlock.activity === 'working' || currentBlock.activity === 'commuting_to_work')) {
      currentBlock = {
        ...currentBlock,
        activity: localHour < 13 ? 'shopping' : 'recreation',
        targetZone: localHour < 13 ? 'shop' : 'public_recreation',
        stationKind: localHour < 13 ? 'shop_counter' : 'public_bench',
      };
    }

    // Weather adaptation: heavy rain/storm diverts outdoor recreation/work to indoor shelter/café
    const isStormy = weather === 'heavy_rain' || weather === 'storm';
    const tpl = NPC_100_PROFESSION_TEMPLATES[this.population.templateIdx[npcIndex] % NPC_100_PROFESSION_TEMPLATES.length];
    const occProfile = OCCUPATION_BEHAVIOR_PROFILES[tpl.category];
    let weatherDiverted = false;

    if (
      isStormy &&
      currentBlock.outdoorActivity &&
      (currentBlock.activity === 'recreation' ||
        currentBlock.activity === 'socializing' ||
        (currentBlock.activity === 'working' && occProfile.weatherSensitiveWork))
    ) {
      weatherDiverted = true;
      currentBlock = {
        ...currentBlock,
        activity: currentBlock.activity === 'working' ? 'taking_break' : 'dining_out',
        targetZone: 'restaurant',
        stationKind: 'restaurant_table',
        outdoorActivity: false,
      };
    }

    return {
      scheduleKind,
      currentBlock,
      nextBlock,
      progress01: Number(progress01.toFixed(3)),
      isWorkingDay,
      weatherDiverted,
    };
  }

  private resolveTargetFacility(
    npcIndex: number,
    targetZone: DailyScheduleBlock['targetZone']
  ): {
    locationId: string;
    x: number;
    z: number;
    unavailableFallback: string | null;
  } {
    const res = this.population.residences[this.population.residenceIdx[npcIndex]];
    const work = this.population.workplaces[this.population.workplaceIdx[npcIndex]];
    const settlementId = SETTLEMENT_POPULATION_PROFILES[this.population.settlementIdx[npcIndex]].settlementId;
    const settlementWorkIndices = this.population.workplacesBySettlement.get(settlementId) ?? [];

    const pickByKind = (kinds: string[]) => {
      for (const wi of settlementWorkIndices) {
        const fac = this.population.workplaces[wi];
        if (kinds.includes(fac.kind) && !this.unavailableFacilities.has(fac.id)) {
          return fac;
        }
      }
      return null;
    };

    if (targetZone === 'home') {
      return { locationId: res.id, x: res.entranceX, z: res.entranceZ, unavailableFallback: null };
    }
    if (targetZone === 'work') {
      if (!this.unavailableFacilities.has(work.id)) {
        return { locationId: work.id, x: work.entranceX, z: work.entranceZ, unavailableFallback: null };
      }
      // Graceful fallback if primary workplace is temporarily closed/unavailable
      const alt = pickByKind(['restaurant_cafe', 'retail_shop', 'office_tower']);
      if (alt) {
        return {
          locationId: alt.id,
          x: alt.entranceX,
          z: alt.entranceZ,
          unavailableFallback: `Primary workplace ${work.id} unavailable; redirected to ${alt.id}`,
        };
      }
      return {
        locationId: res.id,
        x: res.entranceX,
        z: res.entranceZ,
        unavailableFallback: `Primary workplace ${work.id} unavailable; returned to ${res.id}`,
      };
    }
    if (targetZone === 'shop') {
      const shop = pickByKind(['retail_shop', 'entertainment_venue']) ?? work;
      return { locationId: shop.id, x: shop.entranceX, z: shop.entranceZ, unavailableFallback: null };
    }
    if (targetZone === 'restaurant') {
      const cafe = pickByKind(['restaurant_cafe', 'hotel_resort', 'entertainment_venue']) ?? work;
      return { locationId: cafe.id, x: cafe.entranceX, z: cafe.entranceZ, unavailableFallback: null };
    }
    if (targetZone === 'transit_route') {
      // Snap commuter transit leg to nearest real Phase 34 bus stop in settlement
      const stop =
        PUBLIC_BUS_STOPS.find((s) => s.settlementId === settlementId) ?? PUBLIC_BUS_STOPS[0];
      return { locationId: stop.id, x: stop.x, z: stop.z, unavailableFallback: null };
    }

    const plaza = pickByKind(['entertainment_venue', 'beach_park_attraction', 'restaurant_cafe']) ?? work;
    return { locationId: plaza.id, x: plaza.entranceX, z: plaza.entranceZ, unavailableFallback: null };
  }

  /**
   * Advances a nearby/active NPC smoothly along its daily schedule without teleporting
   * between ordinary daily activities, enforcing building entrance transitions and genuine transactions.
   */
  public stepDetailedNpc(
    npcIndex: number,
    dtSec: number,
    worldHour: number,
    dayOfWeek = 1,
    weather: WeatherState = 'clear'
  ): NpcDailyLifeState {
    const idx = Math.max(0, Math.min(this.population.capacity - 1, Math.floor(npcIndex)));
    const tpl = NPC_100_PROFESSION_TEMPLATES[this.population.templateIdx[idx] % NPC_100_PROFESSION_TEMPLATES.length];
    const occProfile = OCCUPATION_BEHAVIOR_PROFILES[tpl.category];
    const res = this.population.residences[this.population.residenceIdx[idx]];
    const work = this.population.workplaces[this.population.workplaceIdx[idx]];
    const evalRes = this.evaluateScheduleBlock(idx, worldHour, dayOfWeek, weather);
    const targetInfo = this.resolveTargetFacility(idx, evalRes.currentBlock.targetZone);

    let state = this.detailedStates.get(idx);
    if (!state) {
      state = {
        npcIndex: idx,
        npcId: this.population.getNpcId(idx),
        scheduleKind: evalRes.scheduleKind,
        shiftOffsetHours: this.getShiftOffsetHours(idx),
        dayOfWeek,
        isWorkingDay: evalRes.isWorkingDay,
        homeBuildingId: res.id,
        workplaceFacilityId: work.id,
        currentActivity: evalRes.currentBlock.activity,
        nextPlannedActivity: evalRes.nextBlock.activity,
        currentLocationId: res.id,
        targetLocationId: targetInfo.locationId,
        currentPos: { x: this.population.posX[idx], z: this.population.posZ[idx] },
        targetPos: { x: targetInfo.x, z: targetInfo.z },
        travelMode: 'walk',
        inTransit: false,
        insideBuildingId: null,
        activeStation: evalRes.currentBlock.stationKind,
        activeTaskLabel: occProfile.workTasks[idx % occProfile.workTasks.length],
        activityProgress01: evalRes.progress01,
        failedActivityCount: 0,
        lastFallbackReason: null,
        lastSimHour: worldHour,
      };
      this.detailedStates.set(idx, state);
    }

    const prevActivity = state.currentActivity;
    state.scheduleKind = evalRes.scheduleKind;
    state.dayOfWeek = dayOfWeek;
    state.isWorkingDay = evalRes.isWorkingDay;
    state.currentActivity = targetInfo.unavailableFallback ? 'taking_break' : evalRes.currentBlock.activity;
    state.nextPlannedActivity = evalRes.nextBlock.activity;
    state.targetLocationId = targetInfo.locationId;
    state.targetPos = { x: targetInfo.x, z: targetInfo.z };
    state.activityProgress01 = evalRes.progress01;
    state.lastSimHour = worldHour;

    if (targetInfo.unavailableFallback) {
      state.failedActivityCount += 1;
      state.lastFallbackReason = targetInfo.unavailableFallback;
    }

    // Smooth non-teleporting physical movement toward target entrance/station
    const dx = state.targetPos.x - state.currentPos.x;
    const dz = state.targetPos.z - state.currentPos.z;
    const distM = Math.hypot(dx, dz);

    const homeSett = SETTLEMENT_POPULATION_PROFILES[this.population.settlementIdx[idx]].settlementId;
    const workSett = work.settlementId;
    state.travelMode = selectDailyTransportMode(distM, homeSett, workSett, idx);

    const speedMps =
      state.travelMode === 'walk'
        ? 1.5
        : state.travelMode === 'bus'
        ? 12.5
        : state.travelMode === 'taxi' || state.travelMode === 'personal_vehicle'
        ? 15.0
        : 22.0; // metro / rail

    const clampedDt = Math.min(2.0, Math.max(0.016, dtSec));
    if (distM > 2.2) {
      const stepDist = Math.min(distM, speedMps * clampedDt);
      state.currentPos.x += (dx / distM) * stepDist;
      state.currentPos.z += (dz / distM) * stepDist;
      state.inTransit = true;
      state.insideBuildingId = null;
    } else {
      state.inTransit = false;
      state.currentLocationId = state.targetLocationId;
      // Enter building when activity is indoor and NPC is at its valid entrance
      const isIndoorAct = !evalRes.currentBlock.outdoorActivity;
      state.insideBuildingId = isIndoorAct ? state.targetLocationId : null;

      // Record genuine economy transaction upon arriving at a shop/restaurant/transit facility for a new activity
      const txKey = `${state.currentActivity}@${state.targetLocationId}`;
      if (state.lastTransactedKey !== txKey) {
        state.lastTransactedKey = txKey;
        this.maybeRecordGenuineTransaction(idx, state, homeSett, worldHour);
      }
    }

    // Choose realistic task label & workstation
    if (state.currentActivity === 'working') {
      state.activeStation = occProfile.workstation;
      state.activeTaskLabel = occProfile.workTasks[idx % occProfile.workTasks.length];
    } else if (state.currentActivity === 'taking_break') {
      state.activeStation = 'restaurant_table';
      state.activeTaskLabel = occProfile.breakTasks[idx % occProfile.breakTasks.length];
    } else {
      state.activeStation = evalRes.currentBlock.stationKind;
      state.activeTaskLabel = `${state.currentActivity.replace(/_/g, ' ')} (${occProfile.groupLabel})`;
    }

    // Write compact activity & position back to Phase 37 SOA
    this.population.posX[idx] = state.currentPos.x;
    this.population.posZ[idx] = state.currentPos.z;
    this.population.activityCode[idx] = ACTIVITY_TO_CODE[state.currentActivity] ?? 0;

    return state;
  }

  private maybeRecordGenuineTransaction(
    npcIndex: number,
    state: NpcDailyLifeState,
    settlementId: PopulationSettlementId,
    worldHour: number
  ): void {
    let kind: GenuineNpcEconomyTransaction['kind'] | null = null;
    let amount = 0;

    if (state.currentActivity === 'shopping') {
      kind = 'retail_shopping';
      amount = 18 + (npcIndex % 35);
    } else if (state.currentActivity === 'dining_out') {
      kind = 'restaurant_dining';
      amount = 14 + (npcIndex % 24);
    } else if (state.currentActivity === 'taking_break') {
      kind = 'food_purchase';
      amount = 6 + (npcIndex % 9);
    } else if (
      (state.currentActivity === 'commuting_to_work' || state.currentActivity === 'returning_home') &&
      (state.travelMode === 'bus' || state.travelMode === 'metro' || state.travelMode === 'rail' || state.travelMode === 'taxi')
    ) {
      kind = 'transit_fare';
      amount = state.travelMode === 'taxi' ? 14 : 3;
    }

    if (!kind) return;
    this.transactionLog.push({
      id: `tx_${npcIndex}_${Math.round(worldHour * 100)}_${this.transactionLog.length}`,
      npcIndex,
      npcId: state.npcId,
      facilityId: state.targetLocationId,
      settlementId,
      kind,
      amountCredits: amount,
      gameHour: Number(worldHour.toFixed(2)),
    });
    if (this.transactionLog.length > this.maxTransactionLog) {
      this.transactionLog.shift();
    }
  }

  /**
   * Time-sliced background simulation for distant & outside-area NPCs across all 600,000 records.
   * Updates compact SOA activityCode & statistical home/work position without 3D meshes.
   */
  public stepBackgroundPopulationSlice(
    worldHour: number,
    dayOfWeek = 1,
    weather: WeatherState = 'clear',
    sliceCount = 2_500
  ): { updatedCount: number; durationMs: number } {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const count = Math.min(this.population.capacity, Math.max(1, sliceCount));
    let updated = 0;

    for (let k = 0; k < count; k++) {
      const idx = this.backgroundCursor;
      this.backgroundCursor = (this.backgroundCursor + 1) % this.population.capacity;
      // Skip actively simulated near NPCs so detailed pathing owns them
      if (this.population.lodTierCode[idx] === 0) continue;

      const evalRes = this.evaluateScheduleBlock(idx, worldHour, dayOfWeek, weather);
      const act = evalRes.currentBlock.activity;
      this.population.activityCode[idx] = ACTIVITY_TO_CODE[act] ?? 0;

      const res = this.population.residences[this.population.residenceIdx[idx]];
      const work = this.population.workplaces[this.population.workplaceIdx[idx]];

      // Statistical travel progression along home<->work corridor (no instant teleport jumps)
      let blend = 0;
      if (act === 'working' || act === 'taking_break' || act === 'shopping' || act === 'dining_out') {
        blend = 1;
      } else if (act === 'commuting_to_work') {
        blend = evalRes.progress01;
      } else if (act === 'returning_home') {
        blend = 1 - evalRes.progress01;
      } else if (act === 'socializing' || act === 'recreation') {
        blend = 0.65;
      }

      this.population.posX[idx] = res.entranceX + (work.entranceX - res.entranceX) * blend;
      this.population.posZ[idx] = res.entranceZ + (work.entranceZ - res.entranceZ) * blend;
      updated++;
    }

    this.totalBackgroundUpdates += updated;
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.lastBackgroundStepMs = Number((t1 - t0).toFixed(3));
    return { updatedCount: updated, durationMs: this.lastBackgroundStepMs };
  }

  public getDetailedState(npcIndex: number): NpcDailyLifeState | undefined {
    return this.detailedStates.get(npcIndex);
  }

  public getTransactionLog(): GenuineNpcEconomyTransaction[] {
    return [...this.transactionLog];
  }

  public getPerformanceStats(): {
    detailedActiveCount: number;
    lastBackgroundStepMs: number;
    totalBackgroundUpdates: number;
    transactionCount: number;
  } {
    return {
      detailedActiveCount: this.detailedStates.size,
      lastBackgroundStepMs: this.lastBackgroundStepMs,
      totalBackgroundUpdates: this.totalBackgroundUpdates,
      transactionCount: this.transactionLog.length,
    };
  }

  public exportCompactSaveRecords(maxRecords = 250): CompactDailyLifeSaveRecord[] {
    const out: CompactDailyLifeSaveRecord[] = [];
    for (const st of this.detailedStates.values()) {
      out.push({
        npcIndex: st.npcIndex,
        currentActivity: st.currentActivity,
        currentLocationId: st.currentLocationId,
        homeBuildingId: st.homeBuildingId,
        workplaceFacilityId: st.workplaceFacilityId,
        scheduleKind: st.scheduleKind,
        activityProgress01: st.activityProgress01,
        lastSimHour: st.lastSimHour,
      });
      if (out.length >= maxRecords) break;
    }
    return out;
  }

  public importCompactSaveRecords(records: CompactDailyLifeSaveRecord[]): number {
    let loaded = 0;
    for (const rec of records) {
      if (!rec || rec.npcIndex < 0 || rec.npcIndex >= this.population.capacity) continue;
      const st = this.stepDetailedNpc(rec.npcIndex, 0.016, rec.lastSimHour);
      st.currentActivity = rec.currentActivity;
      st.currentLocationId = rec.currentLocationId;
      st.activityProgress01 = rec.activityProgress01;
      this.population.activityCode[rec.npcIndex] = ACTIVITY_TO_CODE[rec.currentActivity] ?? 0;
      loaded++;
    }
    return loaded;
  }
}
