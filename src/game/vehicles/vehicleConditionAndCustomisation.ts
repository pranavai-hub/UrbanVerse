import {
  VehicleCustomizationState,
  VehicleDamageState,
} from '../../types/game';
import {
  VehicleCategoryGroup,
  getUnifiedVehicleRecord,
} from './vehicleAssetRegistry';
import {
  getDamagePerformanceMultipliers,
  getOverallVehicleCondition,
} from './vehicleEcosystem';

export type VehicleConditionCategoryKey =
  | 'engine'
  | 'tyres'
  | 'suspension'
  | 'brakes'
  | 'battery'
  | 'body'
  | 'lighting'
  | 'mechanical';

export type MaintenanceServiceId =
  | 'routine_service'
  | 'engine_repair'
  | 'tyre_replacement'
  | 'brake_service'
  | 'suspension_alignment'
  | 'battery_service'
  | 'lighting_repair'
  | 'body_paint_restore'
  | 'exterior_cleaning'
  | 'full_overhaul';

export interface MaintenanceHistoryEntry {
  id: string;
  serviceId: MaintenanceServiceId;
  serviceLabel: string;
  workshopId: string;
  workshopName: string;
  costCredits: number;
  mileageKm: number;
  timestampIso: string;
}

export interface ExtendedVehicleCondition {
  overall: number;
  engine: number; // Engine or electric motor
  tyres: number; // Tyres / hull runners / landing gear wheels
  suspension: number; // Suspension / shock dampers / hull shock mounts
  brakes: number; // Brakes / air brakes / reverse thrusters
  battery: number; // 12V / EV traction battery / avionics pack
  body: number; // Chassis / panels / hull / airframe
  lighting: number; // Headlights / nav lights / beacons
  mechanical: number; // Drivetrain / hydraulics / prop / transmission
  paint: number; // Paint / clearcoat / finish integrity
  dirtLevel: number; // 0 (clean) .. 100 (heavy road grime/mud)
  wetnessLevel: number; // 0 (dry) .. 100 (rain/splash soaked)
  mileageKm: number;
  serviceDueKm: number;
  hasBatterySystem: boolean;
  lastWorkshopId: string | null;
  maintenanceHistory: MaintenanceHistoryEntry[];
}

export interface VisualDamageDescriptors {
  scratchIntensity: number; // 0..1
  paintWear: number; // 0..1
  dentSeverity: number; // 0..1
  windowCrackOpacity: number; // 0..1
  bumperSkewRad: number; // Subtle non-graphic bumper/hood shift
  headlightDimFactor: number; // 0.3..1
  taillightDimFactor: number; // 0.35..1
  mirrorDamageRatio: number; // 0..1
  tyreWearRatio: number; // 0..1
  dirtAccumulation: number; // 0..1
  wetGlossBoost: number; // 0..1
}

export interface ExtendedPerformanceMultipliers {
  enginePower: number;
  topSpeed: number;
  braking: number;
  tyreGrip: number;
  suspensionStability: number;
  batteryCapacity: number;
  lightingIntensity: number;
  steeringDriftBias: number;
  overall: number;
}

export interface MaintenanceServiceDefinition {
  id: MaintenanceServiceId;
  label: string;
  description: string;
  baseCost: number;
  durationSeconds: number;
  audioMode: 'repair' | 'clean' | 'inspect';
  restores: Partial<Record<VehicleConditionCategoryKey | 'paint' | 'dirtLevel', number>>;
  categoryGroups: VehicleCategoryGroup[];
}

export interface RepairWorkshopFacility {
  id: string;
  name: string;
  locationName: string;
  x: number;
  z: number;
  supportedGroups: VehicleCategoryGroup[];
  services: MaintenanceServiceId[];
  hourlyRateMultiplier: number;
  revenueShare: number;
}

export type PaintFinishId =
  | 'gloss'
  | 'metallic'
  | 'matte'
  | 'pearl'
  | 'satin'
  | 'anodized';

export interface PaintFinishOption {
  id: PaintFinishId;
  label: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  price: number;
}

export interface CategoryCustomisationOption {
  id: string;
  slot:
    | 'exterior_accessory'
    | 'mirrors'
    | 'lighting_kit'
    | 'interior_seat'
    | 'interior_dash'
    | 'steering_wheel'
    | 'moto_fairing'
    | 'bike_frame'
    | 'bike_handlebar'
    | 'truck_cargo'
    | 'bus_livery'
    | 'boat_hull'
    | 'aircraft_livery'
    | 'industrial_gear'
    | 'emergency_livery';
  label: string;
  price: number;
  supportedGroups: VehicleCategoryGroup[];
  accentHex?: string;
  handlingDelta?: number;
  roughnessOverride?: number;
}

export interface ExtendedCustomisationState {
  base: VehicleCustomizationState;
  paintFinish: PaintFinishId;
  interiorColorHex: string;
  dashTrim: 'carbon' | 'brushed_aluminum' | 'walnut' | 'sport_alcantara';
  seatStyle: 'standard' | 'sport_bucket' | 'luxury_quilted' | 'weatherproof';
  selectedOptions: Partial<Record<CategoryCustomisationOption['slot'], string>>;
}

const ALL_GROUPS: VehicleCategoryGroup[] = [
  'road_car',
  'two_wheeler',
  'transit_commercial',
  'industrial_offroad',
  'emergency',
  'marine',
  'aviation',
  'rail',
  'recreational',
];

export const PAINT_FINISH_OPTIONS: PaintFinishOption[] = [
  { id: 'gloss', label: 'Factory Gloss', roughness: 0.36, metalness: 0.35, clearcoat: 0.95, clearcoatRoughness: 0.08, price: 0 },
  { id: 'metallic', label: 'Metallic Flake', roughness: 0.2, metalness: 0.78, clearcoat: 1.0, clearcoatRoughness: 0.07, price: 650 },
  { id: 'pearl', label: 'Iridescent Pearl', roughness: 0.18, metalness: 0.58, clearcoat: 1.0, clearcoatRoughness: 0.05, price: 950 },
  { id: 'matte', label: 'Stealth Matte', roughness: 0.72, metalness: 0.18, clearcoat: 0.08, clearcoatRoughness: 0.65, price: 850 },
  { id: 'satin', label: 'Touring Satin', roughness: 0.44, metalness: 0.48, clearcoat: 0.45, clearcoatRoughness: 0.3, price: 750 },
  { id: 'anodized', label: 'Anodized Alloy', roughness: 0.26, metalness: 0.88, clearcoat: 0.72, clearcoatRoughness: 0.15, price: 1100 },
];

export const MAINTENANCE_SERVICE_CATALOG: MaintenanceServiceDefinition[] = [
  {
    id: 'routine_service',
    label: 'Routine Inspection & Service',
    description: 'Fluids, filter check, torque inspection, and minor calibration.',
    baseCost: 120,
    durationSeconds: 3.5,
    audioMode: 'inspect',
    restores: { engine: 22, mechanical: 24, brakes: 18, battery: 20, lighting: 15 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'engine_repair',
    label: 'Engine / Motor Rebuild',
    description: 'Restores powerplant, cooling, injectors, or electric drive unit.',
    baseCost: 260,
    durationSeconds: 5.0,
    audioMode: 'repair',
    restores: { engine: 100, mechanical: 40 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'tyre_replacement',
    label: 'Tyre & Wheel Replacement',
    description: 'Replaces worn tread, balances rims, and restores lateral grip.',
    baseCost: 180,
    durationSeconds: 3.8,
    audioMode: 'repair',
    restores: { tyres: 100 },
    categoryGroups: ['road_car', 'two_wheeler', 'transit_commercial', 'industrial_offroad', 'emergency', 'aviation', 'recreational'],
  },
  {
    id: 'brake_service',
    label: 'Brake Pad & Rotor Service',
    description: 'Rebuilds calipers, pads, rotors, or marine/air brake assemblies.',
    baseCost: 165,
    durationSeconds: 3.2,
    audioMode: 'repair',
    restores: { brakes: 100 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'suspension_alignment',
    label: 'Suspension & Alignment',
    description: 'Restores shocks, dampers, bushings, and tracking geometry.',
    baseCost: 195,
    durationSeconds: 3.8,
    audioMode: 'repair',
    restores: { suspension: 100, mechanical: 25 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'battery_service',
    label: 'Battery & Electrical Tune',
    description: 'Tests cell health, recharges packs, and stabilizes voltage rails.',
    baseCost: 150,
    durationSeconds: 3.0,
    audioMode: 'inspect',
    restores: { battery: 100, lighting: 30 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'lighting_repair',
    label: 'Lighting & Lens Replacement',
    description: 'Replaces cracked headlamp/beacon lenses and restores output.',
    baseCost: 110,
    durationSeconds: 2.6,
    audioMode: 'repair',
    restores: { lighting: 100 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'body_paint_restore',
    label: 'Bodywork & Paint Refinish',
    description: 'Smooths minor dents, scratches, clearcoat, and window glazing.',
    baseCost: 240,
    durationSeconds: 4.5,
    audioMode: 'repair',
    restores: { body: 100, paint: 100, lighting: 25 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'exterior_cleaning',
    label: 'Detail Wash & Undercarriage Rinse',
    description: 'Removes mud, salt spray, brake dust, and road grime.',
    baseCost: 65,
    durationSeconds: 2.8,
    audioMode: 'clean',
    restores: { dirtLevel: 0, paint: 10 },
    categoryGroups: ALL_GROUPS,
  },
  {
    id: 'full_overhaul',
    label: 'Full Mechanical & Cosmetic Overhaul',
    description: 'Restores all components, paintwork, and cleanliness to 100%.',
    baseCost: 420,
    durationSeconds: 6.5,
    audioMode: 'repair',
    restores: {
      engine: 100,
      tyres: 100,
      suspension: 100,
      brakes: 100,
      battery: 100,
      body: 100,
      lighting: 100,
      mechanical: 100,
      paint: 100,
      dirtLevel: 0,
    },
    categoryGroups: ALL_GROUPS,
  },
];

export const REPAIR_WORKSHOPS: RepairWorkshopFacility[] = [
  {
    id: 'ws_apex_service_vice_bay',
    name: 'Apex Auto Works & Detail Bay',
    locationName: 'Vice Bay Downtown',
    x: -16,
    z: 24,
    supportedGroups: ['road_car', 'emergency', 'recreational'],
    services: MAINTENANCE_SERVICE_CATALOG.map((s) => s.id),
    hourlyRateMultiplier: 1.0,
    revenueShare: 0.72,
  },
  {
    id: 'ws_moto_cycle_garage',
    name: 'Coastline Two-Wheel & Cycle Lab',
    locationName: 'Vice Bay Boardwalk',
    x: 16,
    z: 14,
    supportedGroups: ['two_wheeler', 'recreational'],
    services: ['routine_service', 'engine_repair', 'tyre_replacement', 'brake_service', 'suspension_alignment', 'battery_service', 'lighting_repair', 'body_paint_restore', 'exterior_cleaning', 'full_overhaul'],
    hourlyRateMultiplier: 0.85,
    revenueShare: 0.7,
  },
  {
    id: 'ws_ironridge_heavy_depot',
    name: 'Ironridge Fleet & Heavy Truck Depot',
    locationName: 'Port Royale Freight Yard',
    x: -12,
    z: -48,
    supportedGroups: ['transit_commercial', 'industrial_offroad', 'rail'],
    services: MAINTENANCE_SERVICE_CATALOG.map((s) => s.id),
    hourlyRateMultiplier: 1.15,
    revenueShare: 0.68,
  },
  {
    id: 'ws_marina_drydock',
    name: 'Clearwater Marine Drydock & Slip',
    locationName: 'Vice Bay Marina Pier',
    x: 84,
    z: 18,
    supportedGroups: ['marine'],
    services: ['routine_service', 'engine_repair', 'brake_service', 'suspension_alignment', 'battery_service', 'lighting_repair', 'body_paint_restore', 'exterior_cleaning', 'full_overhaul'],
    hourlyRateMultiplier: 1.25,
    revenueShare: 0.66,
  },
  {
    id: 'ws_aero_hangar',
    name: 'Aethelgard Aero Maintenance Hangar',
    locationName: 'Metro International Airport',
    x: 168,
    z: -86,
    supportedGroups: ['aviation'],
    services: MAINTENANCE_SERVICE_CATALOG.map((s) => s.id),
    hourlyRateMultiplier: 1.4,
    revenueShare: 0.64,
  },
];

export const CATEGORY_SPECIFIC_CUSTOMISATION_CATALOG: CategoryCustomisationOption[] = [
  // Road Car & General
  { id: 'acc_front_splitter', slot: 'exterior_accessory', label: 'Carbon Front Splitter', price: 950, supportedGroups: ['road_car', 'emergency'], handlingDelta: 0.15 },
  { id: 'acc_roof_rack', slot: 'exterior_accessory', label: 'Expedition Roof Rack', price: 780, supportedGroups: ['road_car', 'industrial_offroad'], handlingDelta: 0 },
  { id: 'mir_aero_carbon', slot: 'mirrors', label: 'Aero Carbon Wing Mirrors', price: 420, supportedGroups: ['road_car', 'transit_commercial'], handlingDelta: 0.05 },
  { id: 'light_led_matrix', slot: 'lighting_kit', label: 'Matrix LED Headlamp Kit', price: 680, supportedGroups: ['road_car', 'two_wheeler', 'transit_commercial', 'industrial_offroad', 'emergency'] },
  { id: 'seat_alcantara_sport', slot: 'interior_seat', label: 'Alcantara Sport Buckets', price: 1150, supportedGroups: ['road_car', 'recreational'] },
  { id: 'dash_brushed_metal', slot: 'interior_dash', label: 'Brushed Alloy Dash Fascia', price: 640, supportedGroups: ['road_car', 'transit_commercial', 'aviation'] },
  { id: 'wheel_suede_gt', slot: 'steering_wheel', label: 'Flat-Bottom GT Wheel', price: 540, supportedGroups: ['road_car', 'recreational'] },
  // Motorcycles & Bicycles
  { id: 'moto_fairing_track', slot: 'moto_fairing', label: 'Apex Track Fairing Pack', price: 890, supportedGroups: ['two_wheeler'], handlingDelta: 0.25 },
  { id: 'moto_fairing_touring', slot: 'moto_fairing', label: 'Windscreen Touring Fairing', price: 720, supportedGroups: ['two_wheeler'], handlingDelta: 0.1 },
  { id: 'bike_frame_carbon', slot: 'bike_frame', label: 'Aero Carbon Frame Finish', price: 520, supportedGroups: ['two_wheeler'], handlingDelta: 0.2 },
  { id: 'bike_bar_drop', slot: 'bike_handlebar', label: 'Compact Drop Handlebars', price: 240, supportedGroups: ['two_wheeler'], handlingDelta: 0.12 },
  // Trucks & Buses (Fictional Liveries)
  { id: 'truck_cargo_insulated', slot: 'truck_cargo', label: 'Insulated Reefer Box Module', price: 2600, supportedGroups: ['transit_commercial'] },
  { id: 'truck_cargo_flatbed', slot: 'truck_cargo', label: 'Heavy Timber Flatbed Rack', price: 1950, supportedGroups: ['transit_commercial', 'industrial_offroad'] },
  { id: 'bus_livery_coastal', slot: 'bus_livery', label: 'Coastal Metro Transit Livery', price: 1400, supportedGroups: ['transit_commercial'], accentHex: '#06b6d4' },
  { id: 'bus_livery_alpine', slot: 'bus_livery', label: 'Silverhorn Express Coach Livery', price: 1450, supportedGroups: ['transit_commercial'], accentHex: '#10b981' },
  // Boats & Ships
  { id: 'boat_hull_teak', slot: 'boat_hull', label: 'Teak Deck & Navy Hull Trim', price: 2100, supportedGroups: ['marine'], accentHex: '#1e3a8a' },
  { id: 'boat_hull_composite', slot: 'boat_hull', label: 'Hydro-Composite Anti-Foul Hull', price: 2400, supportedGroups: ['marine'], roughnessOverride: 0.16 },
  // Aircraft (Fictional Liveries)
  { id: 'air_livery_aethel', slot: 'aircraft_livery', label: 'Aethelgard Air Regional Livery', price: 4200, supportedGroups: ['aviation'], accentHex: '#0284c7' },
  { id: 'air_livery_solaris', slot: 'aircraft_livery', label: 'Solaris Charter Gold Livery', price: 4600, supportedGroups: ['aviation'], accentHex: '#f59e0b' },
  // Industrial
  { id: 'ind_beacon_safety', slot: 'industrial_gear', label: 'High-Vis Amber Beacon & Guard', price: 980, supportedGroups: ['industrial_offroad'], accentHex: '#f59e0b' },
  { id: 'ind_bucket_heavy', slot: 'industrial_gear', label: 'Reinforced Quarry Attachment', price: 1850, supportedGroups: ['industrial_offroad'] },
  // Emergency (Original Fictional Departments)
  { id: 'emg_vbmp', slot: 'emergency_livery', label: 'VBMP Coastal Patrol Livery', price: 1200, supportedGroups: ['emergency'], accentHex: '#38bdf8' },
  { id: 'emg_uvfd', slot: 'emergency_livery', label: 'Urbanverse Fire & Rescue Livery', price: 1250, supportedGroups: ['emergency'], accentHex: '#facc15' },
  { id: 'emg_ems', slot: 'emergency_livery', label: 'Metro Care Paramedic Livery', price: 1200, supportedGroups: ['emergency'], accentHex: '#10b981' },
];

export function isCustomisationCompatible(
  optionId: string,
  group: VehicleCategoryGroup
): boolean {
  const opt = CATEGORY_SPECIFIC_CUSTOMISATION_CATALOG.find((o) => o.id === optionId);
  if (!opt) return false;
  return opt.supportedGroups.includes(group);
}

export function getCompatibleCustomisationOptions(
  group: VehicleCategoryGroup
): CategoryCustomisationOption[] {
  return CATEGORY_SPECIFIC_CUSTOMISATION_CATALOG.filter((o) =>
    o.supportedGroups.includes(group)
  );
}

export function getCompatibleWorkshops(group: VehicleCategoryGroup): RepairWorkshopFacility[] {
  return REPAIR_WORKSHOPS.filter((w) => w.supportedGroups.includes(group));
}

export function computeExtendedOverallCondition(c: Omit<ExtendedVehicleCondition, 'overall'>): number {
  const batteryWeight = c.hasBatterySystem ? 0.08 : 0;
  const remaining = 1 - batteryWeight;
  const weighted =
    c.engine * (0.26 * remaining) +
    c.body * (0.2 * remaining) +
    c.tyres * (0.14 * remaining) +
    c.suspension * (0.11 * remaining) +
    c.brakes * (0.12 * remaining) +
    c.mechanical * (0.09 * remaining) +
    c.lighting * (0.04 * remaining) +
    c.paint * (0.04 * remaining) +
    c.battery * batteryWeight;
  return Math.max(0, Math.min(100, Math.round(weighted)));
}

export function createPristineExtendedCondition(
  hasBatterySystem = true,
  mileageKm = 0
): ExtendedVehicleCondition {
  const base = {
    engine: 100,
    tyres: 100,
    suspension: 100,
    brakes: 100,
    battery: 100,
    body: 100,
    lighting: 100,
    mechanical: 100,
    paint: 100,
    dirtLevel: 0,
    wetnessLevel: 0,
    mileageKm,
    serviceDueKm: mileageKm + 5000,
    hasBatterySystem,
    lastWorkshopId: null,
    maintenanceHistory: [],
  };
  return { ...base, overall: computeExtendedOverallCondition(base) };
}

export function fromLegacyDamageState(
  damage: VehicleDamageState,
  prev?: Partial<ExtendedVehicleCondition>
): ExtendedVehicleCondition {
  const merged = {
    engine: damage.engineCondition,
    tyres: damage.tireCondition,
    suspension: prev?.suspension ?? Math.min(100, damage.bodyCondition * 0.6 + damage.tireCondition * 0.4),
    brakes: prev?.brakes ?? Math.min(100, damage.tireCondition * 0.7 + damage.engineCondition * 0.3),
    battery: prev?.battery ?? Math.min(100, Math.max(25, damage.engineCondition * 0.9 + 10)),
    body: damage.bodyCondition,
    lighting: prev?.lighting ?? Math.min(100, damage.bodyCondition * 0.8 + 20),
    mechanical: prev?.mechanical ?? Math.min(100, damage.engineCondition * 0.75 + damage.bodyCondition * 0.25),
    paint: damage.paintCondition,
    dirtLevel: prev?.dirtLevel ?? 0,
    wetnessLevel: prev?.wetnessLevel ?? 0,
    mileageKm: prev?.mileageKm ?? 0,
    serviceDueKm: prev?.serviceDueKm ?? 5000,
    hasBatterySystem: prev?.hasBatterySystem ?? true,
    lastWorkshopId: prev?.lastWorkshopId ?? null,
    maintenanceHistory: prev?.maintenanceHistory ?? [],
  };
  return { ...merged, overall: computeExtendedOverallCondition(merged) };
}

export function toLegacyDamageState(ext: ExtendedVehicleCondition): VehicleDamageState {
  return {
    bodyCondition: Number(Math.max(10, Math.min(100, ext.body)).toFixed(1)),
    paintCondition: Number(Math.max(5, Math.min(100, ext.paint)).toFixed(1)),
    engineCondition: Number(Math.max(15, Math.min(100, ext.engine)).toFixed(1)),
    tireCondition: Number(Math.max(12, Math.min(100, ext.tyres)).toFixed(1)),
  };
}

export function applyExtendedImpactAndWear(
  current: ExtendedVehicleCondition,
  impactSpeedMs: number,
  distanceKmDelta = 0,
  surfaceGrimeFactor = 0.2,
  rainIntensity = 0
): ExtendedVehicleCondition {
  const impact = Math.max(0, impactSpeedMs - 2.0);
  const next = {
    ...current,
    body: Math.max(10, current.body - impact * 1.65),
    paint: Math.max(5, current.paint - impact * 2.0 - distanceKmDelta * 0.15),
    engine: Math.max(15, current.engine - (impact > 4.5 ? (impact - 4.5) * 1.25 : impact * 0.35) - distanceKmDelta * 0.08),
    tyres: Math.max(12, current.tyres - impact * 0.55 - distanceKmDelta * 0.22 * (1 + surfaceGrimeFactor)),
    suspension: Math.max(14, current.suspension - impact * 1.1 - distanceKmDelta * 0.1 * (1 + surfaceGrimeFactor)),
    brakes: Math.max(15, current.brakes - impact * 0.4 - distanceKmDelta * 0.16),
    battery: current.hasBatterySystem
      ? Math.max(15, current.battery - impact * 0.25 - distanceKmDelta * 0.05)
      : current.battery,
    lighting: Math.max(18, current.lighting - (impact > 3.0 ? (impact - 3.0) * 1.8 : 0)),
    mechanical: Math.max(15, current.mechanical - impact * 0.9 - distanceKmDelta * 0.09),
    dirtLevel: Math.min(100, current.dirtLevel + distanceKmDelta * (1.2 + surfaceGrimeFactor * 4.5) + impact * 0.8),
    wetnessLevel: Math.max(0, Math.min(100, current.wetnessLevel + rainIntensity * 12 - (rainIntensity < 0.05 ? 2 : 0))),
    mileageKm: Number((current.mileageKm + Math.max(0, distanceKmDelta)).toFixed(2)),
  };
  return {
    ...next,
    overall: computeExtendedOverallCondition(next),
  };
}

export function computeVisualDamageDescriptors(
  ext: ExtendedVehicleCondition
): VisualDamageDescriptors {
  const paintWear = Math.max(0, Math.min(1, (100 - ext.paint) / 100));
  const dentSeverity = Math.max(0, Math.min(1, (100 - ext.body) / 100));
  const lightLoss = Math.max(0, Math.min(1, (100 - ext.lighting) / 100));
  const tyreWearRatio = Math.max(0, Math.min(1, (100 - ext.tyres) / 100));
  const dirtAccumulation = Math.max(0, Math.min(1, ext.dirtLevel / 100));
  const wetGlossBoost = Math.max(0, Math.min(1, ext.wetnessLevel / 100));

  return {
    scratchIntensity: Number(Math.min(1, paintWear * 0.85 + dentSeverity * 0.35).toFixed(3)),
    paintWear: Number(paintWear.toFixed(3)),
    dentSeverity: Number(dentSeverity.toFixed(3)),
    windowCrackOpacity: Number(Math.max(0, (dentSeverity - 0.25) / 0.75 * 0.55).toFixed(3)),
    bumperSkewRad: Number((dentSeverity * 0.065).toFixed(4)),
    headlightDimFactor: Number((1 - lightLoss * 0.65).toFixed(3)),
    taillightDimFactor: Number((1 - lightLoss * 0.58).toFixed(3)),
    mirrorDamageRatio: Number(Math.min(1, dentSeverity * 1.1).toFixed(3)),
    tyreWearRatio: Number(tyreWearRatio.toFixed(3)),
    dirtAccumulation: Number(dirtAccumulation.toFixed(3)),
    wetGlossBoost: Number(wetGlossBoost.toFixed(3)),
  };
}

export function computeExtendedPerformanceMultipliers(
  ext: ExtendedVehicleCondition
): ExtendedPerformanceMultipliers {
  const legacy = getDamagePerformanceMultipliers(toLegacyDamageState(ext));
  const suspRatio = Math.max(0.14, Math.min(1, ext.suspension / 100));
  const brakeRatio = Math.max(0.15, Math.min(1, ext.brakes / 100));
  const battRatio = ext.hasBatterySystem ? Math.max(0.15, Math.min(1, ext.battery / 100)) : 1;
  const lightRatio = Math.max(0.18, Math.min(1, ext.lighting / 100));
  const mechRatio = Math.max(0.15, Math.min(1, ext.mechanical / 100));

  return {
    enginePower: Number((legacy.powerMultiplier * (0.82 + 0.18 * mechRatio)).toFixed(3)),
    topSpeed: Number((legacy.topSpeedMultiplier * (0.88 + 0.12 * mechRatio)).toFixed(3)),
    braking: Number((0.55 + 0.45 * brakeRatio * 0.7 + 0.45 * (ext.tyres / 100) * 0.3).toFixed(3)),
    tyreGrip: legacy.gripMultiplier,
    suspensionStability: Number((0.6 + 0.4 * suspRatio).toFixed(3)),
    batteryCapacity: Number((0.45 + 0.55 * battRatio).toFixed(3)),
    lightingIntensity: Number((0.35 + 0.65 * lightRatio).toFixed(3)),
    steeringDriftBias: Number((((1 - suspRatio) * 0.045) + ((1 - ext.tyres / 100) * 0.025)).toFixed(4)),
    overall: ext.overall || getOverallVehicleCondition(toLegacyDamageState(ext)),
  };
}

export function calculateServiceQuote(
  serviceId: MaintenanceServiceId,
  condition: ExtendedVehicleCondition,
  vehiclePrice: number,
  workshop?: RepairWorkshopFacility
): { costCredits: number; needed: boolean; workshopName: string } {
  const def = MAINTENANCE_SERVICE_CATALOG.find((s) => s.id === serviceId);
  if (!def) {
    return { costCredits: 0, needed: false, workshopName: workshop?.name ?? 'Apex Auto Works' };
  }
  const valueScale = Math.max(0.7, Math.min(2.4, vehiclePrice / 85000));
  const rateScale = workshop?.hourlyRateMultiplier ?? 1.0;

  let deficitRatio = 0;
  let keys = 0;
  for (const [k, target] of Object.entries(def.restores)) {
    keys++;
    if (k === 'dirtLevel') {
      deficitRatio += condition.dirtLevel / 100;
    } else {
      const cur = condition[k as keyof ExtendedVehicleCondition];
      if (typeof cur === 'number' && typeof target === 'number') {
        deficitRatio += Math.max(0, Math.min(100, target) - cur) / 100;
      }
    }
  }
  const avgDeficit = keys > 0 ? deficitRatio / keys : 0;
  const needed = avgDeficit > 0.015;
  if (!needed) {
    return { costCredits: 0, needed: false, workshopName: workshop?.name ?? 'Apex Auto Works' };
  }
  const cost = Math.max(
    serviceId === 'exterior_cleaning' ? 25 : 40,
    Math.round(def.baseCost * (0.35 + avgDeficit * 0.95) * valueScale * rateScale)
  );
  return {
    costCredits: cost,
    needed: true,
    workshopName: workshop?.name ?? 'Apex Auto Works',
  };
}

const processedTransactionIds = new Set<string>();

export function clearMaintenanceTransactionCache(): void {
  processedTransactionIds.clear();
}

export function applyMaintenanceService(params: {
  transactionId: string;
  serviceId: MaintenanceServiceId;
  workshopId: string;
  condition: ExtendedVehicleCondition;
  vehiclePrice: number;
  nowIso?: string;
}): {
  duplicateBlocked: boolean;
  nextCondition: ExtendedVehicleCondition;
  costCredits: number;
  businessRevenue: number;
  historyEntry: MaintenanceHistoryEntry | null;
} {
  if (processedTransactionIds.has(params.transactionId)) {
    return {
      duplicateBlocked: true,
      nextCondition: params.condition,
      costCredits: 0,
      businessRevenue: 0,
      historyEntry: null,
    };
  }
  const def = MAINTENANCE_SERVICE_CATALOG.find((s) => s.id === params.serviceId);
  const workshop =
    REPAIR_WORKSHOPS.find((w) => w.id === params.workshopId) ?? REPAIR_WORKSHOPS[0];
  if (!def) {
    return {
      duplicateBlocked: false,
      nextCondition: params.condition,
      costCredits: 0,
      businessRevenue: 0,
      historyEntry: null,
    };
  }

  const quote = calculateServiceQuote(params.serviceId, params.condition, params.vehiclePrice, workshop);
  if (!quote.needed) {
    return {
      duplicateBlocked: false,
      nextCondition: params.condition,
      costCredits: 0,
      businessRevenue: 0,
      historyEntry: null,
    };
  }

  processedTransactionIds.add(params.transactionId);
  if (processedTransactionIds.size > 200) {
    const first = processedTransactionIds.values().next().value;
    if (first) processedTransactionIds.delete(first);
  }

  const next = { ...params.condition };
  for (const [key, val] of Object.entries(def.restores)) {
    if (key === 'dirtLevel' && typeof val === 'number') {
      next.dirtLevel = Math.max(0, Math.min(100, val));
    } else if (typeof val === 'number') {
      const k = key as VehicleConditionCategoryKey | 'paint';
      const cur = next[k];
      if (params.serviceId === 'routine_service') {
        next[k] = Math.min(100, cur + val);
      } else {
        next[k] = Math.max(cur, val);
      }
    }
  }
  if (params.serviceId === 'routine_service' || params.serviceId === 'full_overhaul') {
    next.serviceDueKm = next.mileageKm + 5000;
  }
  next.lastWorkshopId = workshop.id;

  const entry: MaintenanceHistoryEntry = {
    id: params.transactionId,
    serviceId: def.id,
    serviceLabel: def.label,
    workshopId: workshop.id,
    workshopName: workshop.name,
    costCredits: quote.costCredits,
    mileageKm: next.mileageKm,
    timestampIso: params.nowIso ?? new Date().toISOString(),
  };
  next.maintenanceHistory = [entry, ...next.maintenanceHistory].slice(0, 24);
  next.overall = computeExtendedOverallCondition(next);

  return {
    duplicateBlocked: false,
    nextCondition: next,
    costCredits: quote.costCredits,
    businessRevenue: Math.round(quote.costCredits * workshop.revenueShare),
    historyEntry: entry,
  };
}

export function resolveVehicleCategoryGroupForId(vehicleId: string): VehicleCategoryGroup {
  const entry = getUnifiedVehicleRecord(vehicleId);
  return entry.categoryGroup ?? 'road_car';
}

export function serializeExtendedCondition(ext: ExtendedVehicleCondition): string {
  return JSON.stringify(ext);
}

export function deserializeExtendedCondition(
  raw: string | null | undefined,
  fallbackDamage: VehicleDamageState
): ExtendedVehicleCondition {
  if (!raw) return fromLegacyDamageState(fallbackDamage);
  try {
    const parsed = JSON.parse(raw) as Partial<ExtendedVehicleCondition>;
    if (typeof parsed.engine !== 'number' || typeof parsed.body !== 'number') {
      return fromLegacyDamageState(fallbackDamage);
    }
    const base = {
      engine: Math.max(10, Math.min(100, parsed.engine)),
      tyres: Math.max(10, Math.min(100, parsed.tyres ?? 100)),
      suspension: Math.max(10, Math.min(100, parsed.suspension ?? 100)),
      brakes: Math.max(10, Math.min(100, parsed.brakes ?? 100)),
      battery: Math.max(10, Math.min(100, parsed.battery ?? 100)),
      body: Math.max(10, Math.min(100, parsed.body)),
      lighting: Math.max(10, Math.min(100, parsed.lighting ?? 100)),
      mechanical: Math.max(10, Math.min(100, parsed.mechanical ?? 100)),
      paint: Math.max(5, Math.min(100, parsed.paint ?? 100)),
      dirtLevel: Math.max(0, Math.min(100, parsed.dirtLevel ?? 0)),
      wetnessLevel: Math.max(0, Math.min(100, parsed.wetnessLevel ?? 0)),
      mileageKm: Math.max(0, parsed.mileageKm ?? 0),
      serviceDueKm: Math.max(1000, parsed.serviceDueKm ?? 5000),
      hasBatterySystem: Boolean(parsed.hasBatterySystem ?? true),
      lastWorkshopId: parsed.lastWorkshopId ?? null,
      maintenanceHistory: Array.isArray(parsed.maintenanceHistory)
        ? parsed.maintenanceHistory.slice(0, 24)
        : [],
    };
    return { ...base, overall: computeExtendedOverallCondition(base) };
  } catch {
    return fromLegacyDamageState(fallbackDamage);
  }
}
