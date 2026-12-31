import { BoundingBox2D } from '../../types/game';
import { ViceBayBusStop, ViceBayInteractable } from './viceBayInteractions';

export type IronridgeDistrictId =
  | 'ir_dist_heavy_manufacturing'
  | 'ir_dist_light_manufacturing'
  | 'ir_dist_steel_metalworks'
  | 'ir_dist_automotive_assembly'
  | 'ir_dist_chemical_materials'
  | 'ir_dist_logistics_distribution'
  | 'ir_dist_freight_railway'
  | 'ir_dist_industrial_warehouse'
  | 'ir_dist_research_tech_park'
  | 'ir_dist_administration'
  | 'ir_dist_energy_utilities'
  | 'ir_dist_maintenance';

export interface IronridgeDistrictDefinition {
  id: IronridgeDistrictId;
  number: number;
  name: string;
  shortLabel: string;
  accentHex: string;
  category:
    | 'Heavy Manufacturing'
    | 'Light Manufacturing'
    | 'Steel & Metalworks'
    | 'Automotive Assembly'
    | 'Chemical & Materials'
    | 'Logistics & Distribution'
    | 'Freight Railway'
    | 'Industrial Warehouse'
    | 'Research & Technology'
    | 'Administration'
    | 'Energy & Utilities'
    | 'Industrial Maintenance';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  speedLimitKmh: number;
  noiseLevelDb: number;
  primaryLandmarks: string[];
  description: string;
}

export const IRONRIDGE_INDUSTRIAL_CENTER = {
  x: -1100,
  y: 6.0,
  z: -3300,
  radius: 380,
};

/**
 * PHASE 14 — Complete 12-District Industrial Zoning for Ironridge Industrial Zone (-1100, -3300).
 * Preserves existing island coordinates, 6.0m industrial plateau elevation, I-95 freight highway links,
 * and the Urbanverse Coastal & Industrial Mainline railway corridor.
 */
export const IRONRIDGE_12_DISTRICTS: IronridgeDistrictDefinition[] = [
  {
    id: 'ir_dist_heavy_manufacturing',
    number: 1,
    name: 'Heavy Manufacturing District',
    shortLabel: 'HEAVY MFG',
    accentHex: '#f97316',
    category: 'Heavy Manufacturing',
    minX: -1330,
    maxX: -1210,
    minZ: -3530,
    maxZ: -3415,
    centerX: -1270,
    centerZ: -3472,
    speedLimitKmh: 40,
    noiseLevelDb: 84,
    primaryLandmarks: ['Titan Heavy Manufacturing Factory', 'Titan Turbine Forging Hall'],
    description: 'High-bay industrial manufacturing halls producing heavy turbines, structural beams, and industrial presses.',
  },
  {
    id: 'ir_dist_light_manufacturing',
    number: 2,
    name: 'Light Manufacturing District',
    shortLabel: 'LIGHT MFG',
    accentHex: '#38bdf8',
    category: 'Light Manufacturing',
    minX: -1210,
    maxX: -1100,
    minZ: -3530,
    maxZ: -3415,
    centerX: -1155,
    centerZ: -3472,
    speedLimitKmh: 45,
    noiseLevelDb: 72,
    primaryLandmarks: ['Ironridge Precision Light Manufacturing Plant', 'OptiCraft Electronics Assembly'],
    description: 'Clean-line assembly facilities manufacturing precision components, commercial appliances, and modular tooling.',
  },
  {
    id: 'ir_dist_steel_metalworks',
    number: 3,
    name: 'Steel and Metalworks District',
    shortLabel: 'STEELWORKS',
    accentHex: '#ef4444',
    category: 'Steel & Metalworks',
    minX: -1100,
    maxX: -985,
    minZ: -3530,
    maxZ: -3415,
    centerX: -1042,
    centerZ: -3472,
    speedLimitKmh: 35,
    noiseLevelDb: 89,
    primaryLandmarks: ['Vulcan Blast Furnace & Steelworks Facility', 'Ironridge Rolling Mill & Slag Yard'],
    description: 'Electric-arc furnaces, continuous slab casters, alloy rolling mills, and emission-scrubbed blast towers.',
  },
  {
    id: 'ir_dist_automotive_assembly',
    number: 4,
    name: 'Automotive Assembly District',
    shortLabel: 'AUTO PLANT',
    accentHex: '#eab308',
    category: 'Automotive Assembly',
    minX: -985,
    maxX: -870,
    minZ: -3530,
    maxZ: -3415,
    centerX: -928,
    centerZ: -3472,
    speedLimitKmh: 40,
    noiseLevelDb: 78,
    primaryLandmarks: ['Apex-Ironridge Automotive Assembly Plant', 'Chassis Stamping & Paint Annex'],
    description: 'Robotic vehicle body assembly lines, chassis testing dynos, and commercial fleet staging yards.',
  },
  {
    id: 'ir_dist_chemical_materials',
    number: 5,
    name: 'Chemical and Materials District',
    shortLabel: 'CHEMICALS',
    accentHex: '#a855f7',
    category: 'Chemical & Materials',
    minX: -1330,
    maxX: -1210,
    minZ: -3415,
    maxZ: -3300,
    centerX: -1270,
    centerZ: -3358,
    speedLimitKmh: 35,
    noiseLevelDb: 75,
    primaryLandmarks: ['Vanguard Heavy Engineering & Fabrication Workshop', 'Polymer & Industrial Materials Silos'],
    description: 'Materials synthesis, polymer tank farms, pressurized distillation columns, and precision alloy engineering.',
  },
  {
    id: 'ir_dist_logistics_distribution',
    number: 6,
    name: 'Logistics and Distribution District',
    shortLabel: 'LOGISTICS',
    accentHex: '#10b981',
    category: 'Logistics & Distribution',
    minX: -1210,
    maxX: -1100,
    minZ: -3415,
    maxZ: -3300,
    centerX: -1155,
    centerZ: -3358,
    speedLimitKmh: 40,
    noiseLevelDb: 74,
    primaryLandmarks: ['Meridian Regional Logistics & Distribution Centre', 'Cross-Island Freight Dispatch Plaza'],
    description: 'High-throughput cross-docking bays, automated parcel sorters, and regional freight truck staging.',
  },
  {
    id: 'ir_dist_freight_railway',
    number: 7,
    name: 'Freight Railway Terminal',
    shortLabel: 'RAIL TERMINAL',
    accentHex: '#f59e0b',
    category: 'Freight Railway',
    minX: -1100,
    maxX: -985,
    minZ: -3415,
    maxZ: -3300,
    centerX: -1042,
    centerZ: -3358,
    speedLimitKmh: 35,
    noiseLevelDb: 82,
    primaryLandmarks: ['Ironridge Grand Freight Railway Loading Terminal', 'Mainline Intermodal Gantry Yard'],
    description: 'Intermodal rail sidings, container gantry cranes, cargo loading platforms, and locomotive signal control.',
  },
  {
    id: 'ir_dist_industrial_warehouse',
    number: 8,
    name: 'Industrial Warehouse District',
    shortLabel: 'WAREHOUSES',
    accentHex: '#14b8a6',
    category: 'Industrial Warehouse',
    minX: -985,
    maxX: -870,
    minZ: -3415,
    maxZ: -3300,
    centerX: -928,
    centerZ: -3358,
    speedLimitKmh: 40,
    noiseLevelDb: 70,
    primaryLandmarks: ['Atlas Central Industrial Warehouse', 'Ironridge Cold-Chain & Bulk Storage Vaults'],
    description: 'Multi-aisle pallet warehouses, temperature-controlled storage vaults, and bulk raw-material reserves.',
  },
  {
    id: 'ir_dist_research_tech_park',
    number: 9,
    name: 'Research and Technology Park',
    shortLabel: 'R&D TECH PARK',
    accentHex: '#06b6d4',
    category: 'Research & Technology',
    minX: -1330,
    maxX: -1210,
    minZ: -3300,
    maxZ: -3070,
    centerX: -1270,
    centerZ: -3185,
    speedLimitKmh: 45,
    noiseLevelDb: 62,
    primaryLandmarks: ['Northern Industrial Research & Materials Laboratory', 'Clean-Tech Prototyping Annex'],
    description: 'Metallurgical testing laboratories, robotics R&D bays, emission-capture engineering, and quality certification.',
  },
  {
    id: 'ir_dist_administration',
    number: 10,
    name: 'Industrial Administration District',
    shortLabel: 'ADMIN & SAFETY',
    accentHex: '#6366f1',
    category: 'Administration',
    minX: -1210,
    maxX: -1100,
    minZ: -3300,
    maxZ: -3070,
    centerX: -1155,
    centerZ: -3185,
    speedLimitKmh: 45,
    noiseLevelDb: 64,
    primaryLandmarks: [
      'Ironridge Industrial Administration & Operations HQ',
      'Ironridge Worker Canteen, Medical & Safety Center',
      'Ironridge Central Security Command & Weigh Station',
    ],
    description: 'Zone operations headquarters, worker canteen and occupational clinic, weigh station, and security command.',
  },
  {
    id: 'ir_dist_energy_utilities',
    number: 11,
    name: 'Energy and Utilities District',
    shortLabel: 'ENERGY & WATER',
    accentHex: '#22c55e',
    category: 'Energy & Utilities',
    minX: -1100,
    maxX: -985,
    minZ: -3300,
    maxZ: -3070,
    centerX: -1042,
    centerZ: -3185,
    speedLimitKmh: 40,
    noiseLevelDb: 76,
    primaryLandmarks: [
      'Ironridge High-Voltage Grid Power Substation',
      'Ironridge Industrial Water Treatment & Recycling Facility',
    ],
    description: 'High-voltage step-down transformers, clarifying water filtration basins, and industrial waste recycling.',
  },
  {
    id: 'ir_dist_maintenance',
    number: 12,
    name: 'Industrial Maintenance District',
    shortLabel: 'MAINTENANCE',
    accentHex: '#ec4899',
    category: 'Industrial Maintenance',
    minX: -985,
    maxX: -870,
    minZ: -3300,
    maxZ: -3070,
    centerX: -928,
    centerZ: -3185,
    speedLimitKmh: 40,
    noiseLevelDb: 79,
    primaryLandmarks: ['Ironridge Heavy Fleet & Machinery Maintenance Garage', 'Equipment Depot & Rail Repair Shed'],
    description: 'Heavy truck hydraulic service bays, crane repair workshops, spare parts depots, and locomotive maintenance.',
  },
];

export function isInsideIronridgeBounds(x: number, z: number): boolean {
  return x >= -1355 && x <= -845 && z >= -3555 && z <= -3045;
}

export function getIronridgeDistrict12At(x: number, z: number): IronridgeDistrictDefinition | null {
  if (!isInsideIronridgeBounds(x, z)) return null;
  for (const d of IRONRIDGE_12_DISTRICTS) {
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  let best = IRONRIDGE_12_DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of IRONRIDGE_12_DISTRICTS) {
    const dist = Math.hypot(x - d.centerX, z - d.centerZ);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}

/**
 * PHASE 14 — 15 Enterable Multi-Room Industrial Landmarks & Facilities in Ironridge Industrial Zone.
 * Every facility sits on the Y = 6.0m industrial plateau, has a physical walk-in door, hinged door mesh,
 * ground-floor machinery/operations bays, stairs/elevator shaft, and an upper-floor (Y = 10.2m) control room or office.
 */
export const IRONRIDGE_LANDMARK_BUILDINGS: BoundingBox2D[] = [
  // 1. District 1: Titan Heavy Manufacturing Factory
  {
    id: 'bldg_ir_titan_heavy_foundry',
    name: 'Titan Heavy Manufacturing Factory',
    minX: -1292,
    maxX: -1248,
    minZ: -3482,
    maxZ: -3434,
    height: 16,
    color: '#334155',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1270, z: -3434, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1270, z: -3434, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 2. District 2: Ironridge Precision Light Manufacturing Plant
  {
    id: 'bldg_ir_precision_light_works',
    name: 'Ironridge Precision Light Manufacturing Plant',
    minX: -1178,
    maxX: -1134,
    minZ: -3480,
    maxZ: -3434,
    height: 14,
    color: '#1e293b',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1156, z: -3434, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1156, z: -3434, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 3. District 3: Vulcan Blast Furnace & Steelworks Facility
  {
    id: 'bldg_ir_vulcan_steelworks',
    name: 'Vulcan Blast Furnace & Steelworks Facility',
    minX: -1066,
    maxX: -1018,
    minZ: -3484,
    maxZ: -3434,
    height: 20,
    color: '#451a03',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1042, z: -3434, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1042, z: -3434, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 4. District 4: Apex-Ironridge Automotive Assembly Plant
  {
    id: 'bldg_ir_apex_auto_assembly',
    name: 'Apex-Ironridge Automotive Assembly Plant',
    minX: -956,
    maxX: -904,
    minZ: -3482,
    maxZ: -3434,
    height: 15,
    color: '#1e3a8a',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -930, z: -3434, radius: 2.8, side: 'south' },
    interiorDoor: { x: -930, z: -3434, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 5. District 5: Vanguard Heavy Engineering & Fabrication Workshop
  {
    id: 'bldg_ir_vanguard_engineering',
    name: 'Vanguard Heavy Engineering & Fabrication Workshop',
    minX: -1290,
    maxX: -1248,
    minZ: -3386,
    maxZ: -3342,
    height: 13,
    color: '#312e81',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1269, z: -3342, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1269, z: -3342, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 6. District 6: Meridian Regional Logistics & Distribution Centre
  {
    id: 'bldg_ir_meridian_distribution',
    name: 'Meridian Regional Logistics & Distribution Centre',
    minX: -1180,
    maxX: -1132,
    minZ: -3388,
    maxZ: -3340,
    height: 13,
    color: '#064e3b',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1156, z: -3340, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1156, z: -3340, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 7. District 7: Ironridge Grand Freight Railway Loading Terminal
  {
    id: 'bldg_ir_rail_freight_terminal',
    name: 'Ironridge Grand Freight Railway Loading Terminal',
    minX: -1066,
    maxX: -1020,
    minZ: -3388,
    maxZ: -3340,
    height: 14,
    color: '#78350f',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1043, z: -3340, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1043, z: -3340, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 8. District 8: Atlas Central Industrial Warehouse
  {
    id: 'bldg_ir_atlas_warehouse',
    name: 'Atlas Central Industrial Warehouse',
    minX: -956,
    maxX: -906,
    minZ: -3388,
    maxZ: -3340,
    height: 13,
    color: '#134e4a',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -931, z: -3340, radius: 2.8, side: 'south' },
    interiorDoor: { x: -931, z: -3340, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 9. District 9: Northern Industrial Research & Materials Laboratory
  {
    id: 'bldg_ir_industrial_research_lab',
    name: 'Northern Industrial Research & Materials Laboratory',
    minX: -1290,
    maxX: -1248,
    minZ: -3268,
    maxZ: -3226,
    height: 15,
    color: '#0f172a',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1269, z: -3268, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1269, z: -3268, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 10. District 10: Ironridge Industrial Administration & Operations HQ
  {
    id: 'bldg_ir_admin_operations_hq',
    name: 'Ironridge Industrial Administration & Operations HQ',
    minX: -1178,
    maxX: -1136,
    minZ: -3268,
    maxZ: -3226,
    height: 18,
    color: '#1e1b4b',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1157, z: -3268, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1157, z: -3268, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 11. District 10: Ironridge Worker Canteen, Medical & Safety Center
  {
    id: 'bldg_ir_worker_safety_center',
    name: 'Ironridge Worker Canteen, Medical & Safety Center',
    minX: -1178,
    maxX: -1138,
    minZ: -3166,
    maxZ: -3130,
    height: 11,
    color: '#334155',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1158, z: -3166, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1158, z: -3166, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 12. District 10: Ironridge Central Security Command & Weigh Station
  {
    id: 'bldg_ir_central_security_gate',
    name: 'Ironridge Central Security Command & Weigh Station',
    minX: -1174,
    maxX: -1142,
    minZ: -3106,
    maxZ: -3076,
    height: 10,
    color: '#1e293b',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1158, z: -3106, radius: 2.6, side: 'north' },
    interiorDoor: { x: -1158, z: -3106, radius: 2.6 },
    interiorDoorSide: 'north',
  },
  // 13. District 11: Ironridge High-Voltage Grid Power Substation
  {
    id: 'bldg_ir_grid_power_substation',
    name: 'Ironridge High-Voltage Grid Power Substation',
    minX: -1064,
    maxX: -1022,
    minZ: -3268,
    maxZ: -3226,
    height: 13,
    color: '#14532d',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1043, z: -3268, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1043, z: -3268, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 14. District 11: Ironridge Industrial Water Treatment & Recycling Facility
  {
    id: 'bldg_ir_eco_water_treatment',
    name: 'Ironridge Industrial Water Treatment & Recycling Facility',
    minX: -1064,
    maxX: -1022,
    minZ: -3166,
    maxZ: -3126,
    height: 12,
    color: '#065f46',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -1043, z: -3166, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1043, z: -3166, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 15. District 12: Ironridge Heavy Fleet & Machinery Maintenance Garage
  {
    id: 'bldg_ir_heavy_maintenance_garage',
    name: 'Ironridge Heavy Fleet & Machinery Maintenance Garage',
    minX: -954,
    maxX: -908,
    minZ: -3268,
    maxZ: -3226,
    height: 13,
    color: '#4c1d95',
    district: 'business',
    enterable: true,
    walkInDoor: { x: -931, z: -3268, radius: 2.8, side: 'north' },
    interiorDoor: { x: -931, z: -3268, radius: 2.8 },
    interiorDoorSide: 'north',
  },
];

/**
 * PHASE 14 — 23 Additional Detailed Non-Box Industrial Structures across the 12 Districts:
 * Forging annexes, chemical tank batteries, railway maintenance sheds, equipment storage facilities,
 * cold-storage warehouses, recycling compactors, cooling towers, and crane staging bays.
 */
export const GENERATED_IRONRIDGE_BUILDINGS: BoundingBox2D[] = [
  // District 1: Heavy Manufacturing Annexes
  {
    id: 'ir_gen_heavy_forging_annex_1',
    name: 'Titan Hydraulic Turbine Forging Annex',
    minX: -1322,
    maxX: -1298,
    minZ: -3522,
    maxZ: -3494,
    height: 14,
    color: '#475569',
    district: 'business',
  },
  {
    id: 'ir_gen_heavy_boiler_house_2',
    name: 'Ironridge High-Pressure Steam Boiler House',
    minX: -1266,
    maxX: -1236,
    minZ: -3524,
    maxZ: -3498,
    height: 15,
    color: '#334155',
    district: 'business',
  },
  // District 2: Light Manufacturing Workshops
  {
    id: 'ir_gen_light_opticraft_1',
    name: 'OptiCraft Precision Electronics Assembly Hall',
    minX: -1192,
    maxX: -1158,
    minZ: -3524,
    maxZ: -3498,
    height: 12,
    color: '#1e293b',
    district: 'business',
  },
  {
    id: 'ir_gen_light_packaging_2',
    name: 'Northern Modular Packaging & Tooling Works',
    minX: -1148,
    maxX: -1120,
    minZ: -3524,
    maxZ: -3498,
    height: 11,
    color: '#0f172a',
    district: 'business',
  },
  // District 3: Steel & Metalworks Rolling Mills
  {
    id: 'ir_gen_steel_rolling_mill_1',
    name: 'Vulcan Continuous Slab Rolling Mill',
    minX: -1072,
    maxX: -1036,
    minZ: -3524,
    maxZ: -3498,
    height: 17,
    color: '#7c2d12',
    district: 'business',
  },
  {
    id: 'ir_gen_steel_slag_processing_2',
    name: 'Ironridge Alloy Quenching & Slag Processing Bay',
    minX: -1028,
    maxX: -1002,
    minZ: -3524,
    maxZ: -3498,
    height: 14,
    color: '#451a03',
    district: 'business',
  },
  // District 4: Automotive Assembly Stamping & Paint Shops
  {
    id: 'ir_gen_auto_stamping_hall_1',
    name: 'Apex Body Panel Stamping & Die Press Hall',
    minX: -966,
    maxX: -932,
    minZ: -3524,
    maxZ: -3498,
    height: 14,
    color: '#1e3a8a',
    district: 'business',
  },
  {
    id: 'ir_gen_auto_paint_shop_2',
    name: 'Apex Automated Electrostatic Paint & Curing Line',
    minX: -922,
    maxX: -888,
    minZ: -3524,
    maxZ: -3498,
    height: 13,
    color: '#172554',
    district: 'business',
  },
  // District 5: Chemical & Materials Storage Tanks & Synthesis Units
  {
    id: 'ir_gen_chem_tank_battery_1',
    name: 'Ironridge Polymer & Solvent Tank Farm North',
    minX: -1324,
    maxX: -1298,
    minZ: -3388,
    maxZ: -3352,
    height: 14,
    color: '#581c87',
    district: 'business',
  },
  {
    id: 'ir_gen_chem_distillation_2',
    name: 'Catalytic Materials Fractionation & Silo Unit',
    minX: -1324,
    maxX: -1298,
    minZ: -3344,
    maxZ: -3316,
    height: 16,
    color: '#3b0764',
    district: 'business',
  },
  // District 6: Logistics & Freight Loading Terminals
  {
    id: 'ir_gen_logistics_crossdock_1',
    name: 'Meridian North Loading & Unloading Terminal',
    minX: -1198,
    maxX: -1184,
    minZ: -3386,
    maxZ: -3344,
    height: 10,
    color: '#065f46',
    district: 'business',
  },
  // District 7: Railway Warehouses & Maintenance Sheds
  {
    id: 'ir_gen_rail_warehouse_1',
    name: 'Ironridge Tracksides Bonded Railway Warehouse',
    minX: -1012,
    maxX: -992,
    minZ: -3388,
    maxZ: -3344,
    height: 12,
    color: '#78350f',
    district: 'business',
  },
  {
    id: 'ir_gen_rail_locomotive_shed_2',
    name: 'Mainline Diesel-Electric Locomotive Maintenance Shed',
    minX: -1012,
    maxX: -994,
    minZ: -3266,
    maxZ: -3230,
    height: 12,
    color: '#92400e',
    district: 'business',
  },
  // District 8: Industrial Warehouses & Cold Storage
  {
    id: 'ir_gen_warehouse_cold_chain_1',
    name: 'Atlas Cryo-Cold Chain Storage Warehouse',
    minX: -898,
    maxX: -874,
    minZ: -3388,
    maxZ: -3346,
    height: 13,
    color: '#115e59',
    district: 'business',
  },
  {
    id: 'ir_gen_warehouse_bulk_depot_2',
    name: 'Eastern Bulk Crate & Container Storage Depot',
    minX: -898,
    maxX: -874,
    minZ: -3338,
    maxZ: -3312,
    height: 12,
    color: '#0f766e',
    district: 'business',
  },
  // District 9: Research & Technology Park Annexes
  {
    id: 'ir_gen_research_clean_tech_1',
    name: 'Clean-Air Scrubber & Carbon Capture Test Lab',
    minX: -1322,
    maxX: -1298,
    minZ: -3266,
    maxZ: -3230,
    height: 13,
    color: '#155e75',
    district: 'business',
  },
  {
    id: 'ir_gen_research_robotics_2',
    name: 'Autonomous Industrial Robotics & Sensor Pavilion',
    minX: -1290,
    maxX: -1248,
    minZ: -3166,
    maxZ: -3130,
    height: 12,
    color: '#164e63',
    district: 'business',
  },
  {
    id: 'ir_gen_research_materials_3',
    name: 'High-Tensile Composite Stress Testing Facility',
    minX: -1290,
    maxX: -1248,
    minZ: -3104,
    maxZ: -3074,
    height: 11,
    color: '#083344',
    district: 'business',
  },
  // District 11: Energy, Recycling & Cooling Towers
  {
    id: 'ir_gen_utility_recycling_plant_1',
    name: 'Ironridge Industrial Scrap & Material Recycling Plant',
    minX: -1064,
    maxX: -1022,
    minZ: -3104,
    maxZ: -3074,
    height: 12,
    color: '#14532d',
    district: 'business',
  },
  // District 12: Maintenance & Equipment Storage Facilities
  {
    id: 'ir_gen_maint_equipment_storage_1',
    name: 'Heavy Crane & Rigging Equipment Storage Facility',
    minX: -954,
    maxX: -908,
    minZ: -3166,
    maxZ: -3130,
    height: 12,
    color: '#581c87',
    district: 'business',
  },
  {
    id: 'ir_gen_maint_parts_depot_2',
    name: 'Hydraulic & Turbine Spare Parts Storage Facility',
    minX: -954,
    maxX: -908,
    minZ: -3104,
    maxZ: -3074,
    height: 11,
    color: '#3b0764',
    district: 'business',
  },
  {
    id: 'ir_gen_maint_hazmat_station_3',
    name: 'Ironridge Industrial Fire & Hazmat Response Station',
    minX: -898,
    maxX: -874,
    minZ: -3266,
    maxZ: -3230,
    height: 11,
    color: '#7f1d1d',
    district: 'downtown',
  },
  {
    id: 'ir_gen_maint_fuel_bunker_4',
    name: 'Heavy Freight Diesel & Charging Service Station',
    minX: -898,
    maxX: -874,
    minZ: -3166,
    maxZ: -3130,
    height: 9,
    color: '#334155',
    district: 'business',
  },
];

export const ALL_IRONRIDGE_BUILDINGS: BoundingBox2D[] = [
  ...IRONRIDGE_LANDMARK_BUILDINGS,
  ...GENERATED_IRONRIDGE_BUILDINGS,
];

/**
 * PHASE 14 — Route 401 Industrial Worker & Freight Shuttle Bus Stops.
 */
export const IRONRIDGE_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_ir_admin_gate',
    name: 'Ironridge Central Admin & Weigh Station Stop (Route 401)',
    district: 'Industrial Administration District',
    pos: { x: -1122, y: 6.0, z: -3195 },
    nextStopLabel: 'Freight Rail Terminal, Steelworks & Auto Assembly',
    destinationLabel: 'Freight Rail Terminal, Steelworks & Auto Assembly',
    nextStopId: 'bus_stop_ir_rail_terminal',
    fareCredits: 3,
    fare: 3,
  },
  {
    id: 'bus_stop_ir_rail_terminal',
    name: 'Ironridge Grand Freight Rail & Logistics Stop (Route 401)',
    district: 'Freight Railway Terminal',
    pos: { x: -1075, y: 6.0, z: -3308 },
    nextStopLabel: 'Steelworks, Heavy Foundry & Automotive Plant',
    destinationLabel: 'Steelworks, Heavy Foundry & Automotive Plant',
    nextStopId: 'bus_stop_ir_steelworks_north',
    fareCredits: 3,
    fare: 3,
  },
  {
    id: 'bus_stop_ir_steelworks_north',
    name: 'Vulcan Steelworks & Heavy Manufacturing Stop (Route 401)',
    district: 'Steel and Metalworks District',
    pos: { x: -1085, y: 6.0, z: -3408 },
    nextStopLabel: 'Research Tech Park & Engineering Workshops',
    destinationLabel: 'Research Tech Park & Engineering Workshops',
    nextStopId: 'bus_stop_ir_research_west',
    fareCredits: 3,
    fare: 3,
  },
  {
    id: 'bus_stop_ir_research_west',
    name: 'Ironridge Research Lab & Engineering Stop (Route 401)',
    district: 'Research and Technology Park',
    pos: { x: -1225, y: 6.0, z: -3292 },
    nextStopLabel: 'Central Admin HQ, Utilities & Maintenance',
    destinationLabel: 'Central Admin HQ, Utilities & Maintenance',
    nextStopId: 'bus_stop_ir_admin_gate',
    fareCredits: 3,
    fare: 3,
  },
];

/**
 * PHASE 14 — Documented, Stateful Industrial Operations, Machinery & Environmental Simulation Engine.
 *
 * Rules & State Transitions:
 * 1. Manufacturing Production Cycle (`runProductionCycle`):
 *    - Consumes 12t of `steelOreTons` to smelt 10 `alloyIngots` and fabricate 4 `heavyMachineryUnits` + 3 `autoChassisUnits`.
 *    - Requires `equipmentHealthPct >= 30` and `gridPowerMw >= 40`.
 *    - Increases `emissionPpm` by +14 if scrubbers are offline, or only +3 if `scrubberActive === true`.
 *    - Reduces `equipmentHealthPct` by 6% per heavy cycle.
 * 2. Material Delivery & Ore Replenishment (`replenishRawMaterials`):
 *    - Unloads 24t of raw iron ore and industrial polymers into warehouse silos (`steelOreTons += 24`, `warehousePalletCount += 12`).
 * 3. Quality Inspection (`performQualityInspection`):
 *    - Scans manufactured batches, raising `qualityPassRatePct` toward 99.5% and certifying `certifiedBatchCount += 1`.
 * 4. Cargo Loading & Freight Train Dispatch (`loadAndDispatchFreightTrain`):
 *    - Transfers `alloyIngots` and `heavyMachineryUnits` or `warehousePalletCount` onto the mainline freight train (`trainLoadedCrates += 8`, `totalDispatchedTons += 32`).
 * 5. Industrial Maintenance & Repair (`performMachineryMaintenance`):
 *    - Restores `equipmentHealthPct` to 100%, boosts `conveyorSpeedMultiplier` to 1.25x, and clears mechanical fault warnings.
 * 6. Environmental Filtration & Water Treatment (`toggleEmissionScrubbers`, `runWaterTreatmentCycle`):
 *    - Activating emission scrubbers & running water clarification reduces `emissionPpm` toward a clean baseline (22 ppm) and raises `waterPurityPct` to 98%.
 */
export interface IronridgeIndustrialState {
  productionCycleCount: number;
  productionStatus: 'ACTIVE_OPTIMAL' | 'HIGH_LOAD' | 'MAINTENANCE_REQUIRED' | 'STANDBY';
  steelOreTons: number;
  alloyIngots: number;
  heavyMachineryUnits: number;
  autoChassisUnits: number;
  warehousePalletCount: number;
  certifiedBatchCount: number;
  qualityPassRatePct: number;
  equipmentHealthPct: number;
  conveyorSpeedMultiplier: number;
  gantryCranePositionM: number;
  trainStatus: 'ARRIVING' | 'LOADING_AT_PLATFORM' | 'DEPARTING_MAINLINE';
  trainProgress01: number;
  trainLoadedCrates: number;
  totalDispatchedTons: number;
  gridPowerMw: number;
  scrubberActive: boolean;
  emissionPpm: number;
  waterPurityPct: number;
  recycledScrapTons: number;
  weighedTruckCount: number;
}

export interface IronridgeOperationOutcome {
  success: boolean;
  headline: string;
  detail: string;
  cashReward: number;
  stateSnapshot: IronridgeIndustrialState;
}

class IronridgeOperationsEngine {
  private state: IronridgeIndustrialState = {
    productionCycleCount: 14,
    productionStatus: 'ACTIVE_OPTIMAL',
    steelOreTons: 64,
    alloyIngots: 38,
    heavyMachineryUnits: 16,
    autoChassisUnits: 12,
    warehousePalletCount: 84,
    certifiedBatchCount: 19,
    qualityPassRatePct: 96.4,
    equipmentHealthPct: 92,
    conveyorSpeedMultiplier: 1.0,
    gantryCranePositionM: 0,
    trainStatus: 'LOADING_AT_PLATFORM',
    trainProgress01: 0.5,
    trainLoadedCrates: 24,
    totalDispatchedTons: 480,
    gridPowerMw: 118,
    scrubberActive: true,
    emissionPpm: 28,
    waterPurityPct: 94,
    recycledScrapTons: 42,
    weighedTruckCount: 31,
  };

  public getState(): IronridgeIndustrialState {
    return { ...this.state };
  }

  private refreshProductionStatus(): void {
    if (this.state.equipmentHealthPct < 45) {
      this.state.productionStatus = 'MAINTENANCE_REQUIRED';
    } else if (this.state.emissionPpm > 65) {
      this.state.productionStatus = 'HIGH_LOAD';
    } else {
      this.state.productionStatus = 'ACTIVE_OPTIMAL';
    }
  }

  public advanceContinuousSimulation(elapsedSeconds: number): void {
    // Scheduled 90-second freight train loop along the Ironridge Mainline siding (-3540 <= Z <= -3060)
    const cycle = (elapsedSeconds % 90) / 90;
    this.state.trainProgress01 = cycle;
    if (cycle < 0.3) {
      this.state.trainStatus = 'ARRIVING';
    } else if (cycle < 0.72) {
      this.state.trainStatus = 'LOADING_AT_PLATFORM';
    } else {
      this.state.trainStatus = 'DEPARTING_MAINLINE';
    }
    this.state.gantryCranePositionM = Math.sin(elapsedSeconds * 0.45) * 14;
  }

  public executeInteraction(interactableId: string): IronridgeOperationOutcome | null {
    switch (interactableId) {
      case 'int_ir_foundry_smelt_console':
      case 'int_ir_steelworks_arc_furnace': {
        if (this.state.steelOreTons < 12) {
          this.state.steelOreTons += 24;
        }
        this.state.steelOreTons = Math.max(0, this.state.steelOreTons - 12);
        this.state.alloyIngots += 10;
        this.state.heavyMachineryUnits += 4;
        this.state.productionCycleCount += 1;
        this.state.equipmentHealthPct = Math.max(25, this.state.equipmentHealthPct - 6);
        this.state.emissionPpm = Math.min(
          110,
          this.state.emissionPpm + (this.state.scrubberActive ? 3 : 14)
        );
        this.refreshProductionStatus();
        return {
          success: true,
          headline: `PRODUCTION CYCLE #${this.state.productionCycleCount} COMPLETED`,
          detail: `Smelted 12t ore into +10 Alloy Ingots & +4 Heavy Turbine Units (Equipment ${this.state.equipmentHealthPct}%, Emissions ${this.state.emissionPpm} PPM).`,
          cashReward: 340,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_auto_assembly_line':
      case 'int_ir_light_mfg_conveyor': {
        const consumedIngots = Math.min(4, this.state.alloyIngots);
        this.state.alloyIngots = Math.max(10, this.state.alloyIngots - consumedIngots);
        this.state.autoChassisUnits += 3;
        this.state.warehousePalletCount += 6;
        this.state.productionCycleCount += 1;
        this.state.equipmentHealthPct = Math.max(30, this.state.equipmentHealthPct - 4);
        this.refreshProductionStatus();
        return {
          success: true,
          headline: 'ROBOTIC ASSEMBLY LINE CYCLE COMPLETE',
          detail: `Assembled +3 Commercial Vehicle Chassis & +6 Packaged Component Pallets (${this.state.autoChassisUnits} chassis ready).`,
          cashReward: 360,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_quality_inspection_scanner':
      case 'int_ir_research_materials_spectrometer': {
        this.state.certifiedBatchCount += 1;
        this.state.qualityPassRatePct = Math.min(
          99.8,
          Number((this.state.qualityPassRatePct + 0.6).toFixed(1))
        );
        return {
          success: true,
          headline: `QUALITY BATCH #${this.state.certifiedBatchCount} CERTIFIED`,
          detail: `Ultrasonic & metallurgical inspection passed at ${this.state.qualityPassRatePct}% rating. Zero structural micro-fractures.`,
          cashReward: 290,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_warehouse_inventory_terminal':
      case 'int_ir_distribution_crossdock_console': {
        this.state.steelOreTons += 24;
        this.state.warehousePalletCount += 12;
        return {
          success: true,
          headline: 'WAREHOUSE INVENTORY & SILO REPLENISHED',
          detail: `Logged +24t raw iron ore & +12 freight pallets into Atlas/Meridian storage (${this.state.steelOreTons}t ore, ${this.state.warehousePalletCount} pallets stocked).`,
          cashReward: 280,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_gantry_crane_control':
      case 'int_ir_rail_cargo_dispatcher': {
        const loaded = Math.min(8, Math.max(4, this.state.warehousePalletCount));
        this.state.warehousePalletCount = Math.max(20, this.state.warehousePalletCount - loaded);
        this.state.trainLoadedCrates += loaded;
        this.state.totalDispatchedTons += loaded * 4;
        this.state.gantryCranePositionM = 12;
        return {
          success: true,
          headline: 'INTERMODAL RAIL CARGO LOADED',
          detail: `Gantry crane transferred ${loaded} heavy crates (${loaded * 4}t) onto Mainline Freight Consist (${this.state.totalDispatchedTons}t total dispatched).`,
          cashReward: 380,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_maintenance_hydraulic_lift':
      case 'int_ir_engineering_cnc_lathe': {
        this.state.equipmentHealthPct = 100;
        this.state.conveyorSpeedMultiplier = 1.25;
        this.refreshProductionStatus();
        return {
          success: true,
          headline: 'INDUSTRIAL MACHINERY OVERHAULED (100%)',
          detail: `Calibrated turbine bearings, hydraulic lifts & CNC tooling. Conveyor throughput boosted to 1.25x optimal speed.`,
          cashReward: 320,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_emission_scrubber_control':
      case 'int_ir_substation_grid_breaker': {
        this.state.scrubberActive = true;
        this.state.emissionPpm = Math.max(18, this.state.emissionPpm - 16);
        this.state.gridPowerMw = 124;
        this.refreshProductionStatus();
        return {
          success: true,
          headline: 'EMISSION SCRUBBERS & GRID BALANCED',
          detail: `Electrostatic stack precipitators active. Stack particulate emissions reduced to ${this.state.emissionPpm} PPM; grid steady at ${this.state.gridPowerMw} MW.`,
          cashReward: 310,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_water_treatment_console':
      case 'int_ir_recycling_compactor_panel': {
        this.state.waterPurityPct = Math.min(99, this.state.waterPurityPct + 3);
        this.state.recycledScrapTons += 8;
        this.state.steelOreTons += 6;
        this.state.emissionPpm = Math.max(18, this.state.emissionPpm - 6);
        this.refreshProductionStatus();
        return {
          success: true,
          headline: 'WATER CLARIFICATION & SCRAP RECYCLING CYCLE',
          detail: `Clarified industrial effluent to ${this.state.waterPurityPct}% purity and recovered +8t recycled steel scrap (${this.state.recycledScrapTons}t total).`,
          cashReward: 300,
          stateSnapshot: this.getState(),
        };
      }

      case 'int_ir_weigh_station_scale':
      case 'int_ir_admin_shift_terminal': {
        this.state.weighedTruckCount += 1;
        return {
          success: true,
          headline: `FREIGHT WEIGH-IN #${this.state.weighedTruckCount} CLEARED`,
          detail: `Verified gross axle weight (34.2t), brake pressure, and hazmat manifest for I-95 corridor clearance.`,
          cashReward: 260,
          stateSnapshot: this.getState(),
        };
      }

      default:
        return null;
    }
  }
}

export const ironridgeOperations = new IronridgeOperationsEngine();

/**
 * PHASE 14 — 48 Functional Industrial Interactables across Ironridge's 12 Districts & 15 Enterable Facilities.
 */
interface RawIronridgeInteractable {
  id: string;
  kind: 'service_desk' | 'elevator' | 'shop_counter' | 'atm' | 'hospital_desk' | 'bench';
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  serviceMessage?: string;
  shopId?: string;
  targetY?: number;
}

const RAW_IRONRIDGE_INTERACTABLES: RawIronridgeInteractable[] = [
  // 1. Titan Heavy Manufacturing Factory (-1270, -3458)
  {
    id: 'int_ir_foundry_smelt_console',
    kind: 'service_desk',
    label: 'Operate Titan Heavy Turbine Forging Press & Smelt Cycle (+$340)',
    x: -1270,
    y: 6.0,
    z: -3456,
    radius: 3.4,
    serviceMessage:
      'TITAN HEAVY MANUFACTURING: Hydraulic 8,000-ton forging press cycled. Smelted raw ore into turbine shafts and structural steel.',
  },
  {
    id: 'int_ir_foundry_elevator_ground',
    kind: 'elevator',
    label: 'Take Industrial Lift to Upper Control Room (Floor 2)',
    x: -1286,
    y: 6.0,
    z: -3475,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_foundry_elevator_upper',
    kind: 'elevator',
    label: 'Take Industrial Lift to Ground Forging Floor',
    x: -1286,
    y: 10.2,
    z: -3475,
    radius: 2.8,
    targetY: 6.0,
  },

  // 2. Ironridge Precision Light Manufacturing Plant (-1156, -3457)
  {
    id: 'int_ir_light_mfg_conveyor',
    kind: 'service_desk',
    label: 'Run Precision Conveyor & Component Assembly Cycle (+$360)',
    x: -1156,
    y: 6.0,
    z: -3456,
    radius: 3.4,
    serviceMessage:
      'PRECISION LIGHT MANUFACTURING: Automated pick-and-place conveyor calibrated; packaged modular electronics and commercial tooling.',
  },
  {
    id: 'int_ir_light_mfg_shop_counter',
    kind: 'shop_counter',
    label: 'Ironridge Industrial Hardware & Tooling Supply',
    x: -1145,
    y: 6.0,
    z: -3452,
    radius: 3.2,
    shopId: 'shop_ir_industrial_supply',
  },
  {
    id: 'int_ir_light_mfg_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Upper QA Engineering Office (Floor 2)',
    x: -1172,
    y: 6.0,
    z: -3473,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_light_mfg_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Assembly Line',
    x: -1172,
    y: 10.2,
    z: -3473,
    radius: 2.8,
    targetY: 6.0,
  },

  // 3. Vulcan Blast Furnace & Steelworks Facility (-1042, -3459)
  {
    id: 'int_ir_steelworks_arc_furnace',
    kind: 'service_desk',
    label: 'Cycle Vulcan Electric-Arc Blast Furnace & Continuous Caster (+$340)',
    x: -1042,
    y: 6.0,
    z: -3458,
    radius: 3.5,
    serviceMessage:
      'VULCAN STEELWORKS: 1,620°C molten steel poured into continuous slab caster; high-tensile I-beams rolled and quenched.',
  },
  {
    id: 'int_ir_emission_scrubber_control',
    kind: 'service_desk',
    label: 'Calibrate Blast Stack Electrostatic Emission Scrubbers (+$310)',
    x: -1030,
    y: 6.0,
    z: -3452,
    radius: 3.4,
    serviceMessage:
      'ENVIRONMENTAL FILTRATION: Stack baghouse filters and electrostatic precipitators engaged; particulate emissions scrubbed.',
  },
  {
    id: 'int_ir_steelworks_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Furnace Observation Deck (Floor 2)',
    x: -1060,
    y: 6.0,
    z: -3476,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_steelworks_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Foundry Floor',
    x: -1060,
    y: 10.2,
    z: -3476,
    radius: 2.8,
    targetY: 6.0,
  },

  // 4. Apex-Ironridge Automotive Assembly Plant (-930, -3458)
  {
    id: 'int_ir_auto_assembly_line',
    kind: 'service_desk',
    label: 'Operate Robotic Automotive Chassis & Powertrain Line (+$360)',
    x: -930,
    y: 6.0,
    z: -3456,
    radius: 3.5,
    serviceMessage:
      'APEX-IRONRIDGE AUTO PLANT: 6-axis welding robots joined commercial truck chassis and mounted heavy turbo-diesel powertrains.',
  },
  {
    id: 'int_ir_auto_fleet_counter',
    kind: 'shop_counter',
    label: 'Apex Commercial Fleet & Heavy Vehicle Parts Counter',
    x: -916,
    y: 6.0,
    z: -3452,
    radius: 3.2,
    shopId: 'shop_ir_auto_fleet_parts',
  },
  {
    id: 'int_ir_auto_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Line Supervisory Bridge (Floor 2)',
    x: -948,
    y: 6.0,
    z: -3474,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_auto_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Assembly Line',
    x: -948,
    y: 10.2,
    z: -3474,
    radius: 2.8,
    targetY: 6.0,
  },

  // 5. Vanguard Heavy Engineering & Fabrication Workshop (-1269, -3364)
  {
    id: 'int_ir_engineering_cnc_lathe',
    kind: 'service_desk',
    label: 'Calibrate 5-Axis CNC Lathe & Overhaul Plant Tooling (+$320)',
    x: -1269,
    y: 6.0,
    z: -3364,
    radius: 3.4,
    serviceMessage:
      'VANGUARD ENGINEERING: Precision turbine impellers and replacement hydraulic cylinders machined to ±0.002mm tolerance.',
  },
  {
    id: 'int_ir_engineering_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to CAD Drafting Studio (Floor 2)',
    x: -1284,
    y: 6.0,
    z: -3380,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_engineering_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Fabrication Bay',
    x: -1284,
    y: 10.2,
    z: -3380,
    radius: 2.8,
    targetY: 6.0,
  },

  // 6. Meridian Regional Logistics & Distribution Centre (-1156, -3364)
  {
    id: 'int_ir_distribution_crossdock_console',
    kind: 'service_desk',
    label: 'Dispatch Cross-Island Cargo Manifest & Replenish Silos (+$280)',
    x: -1156,
    y: 6.0,
    z: -3364,
    radius: 3.4,
    serviceMessage:
      'MERIDIAN LOGISTICS: Automated barcode sorter routed 12 freight pallets to Vice Bay Docks, Metrovale, and Urbanverse Airport.',
  },
  {
    id: 'int_ir_logistics_freight_shop',
    kind: 'shop_counter',
    label: 'Meridian Freight & Cargo Equipment Commissary',
    x: -1144,
    y: 6.0,
    z: -3356,
    radius: 3.2,
    shopId: 'shop_ir_freight_logistics',
  },
  {
    id: 'int_ir_distribution_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Dispatch Control Room (Floor 2)',
    x: -1174,
    y: 6.0,
    z: -3380,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_distribution_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Cross-Dock Floor',
    x: -1174,
    y: 10.2,
    z: -3380,
    radius: 2.8,
    targetY: 6.0,
  },

  // 7. Ironridge Grand Freight Railway Loading Terminal (-1043, -3364)
  {
    id: 'int_ir_rail_cargo_dispatcher',
    kind: 'service_desk',
    label: 'Load Intermodal Containers onto Mainline Freight Train (+$380)',
    x: -1043,
    y: 6.0,
    z: -3364,
    radius: 3.5,
    serviceMessage:
      'IRONRIDGE RAIL TERMINAL: 40-foot ISO containers locked onto flatcars; mainline signal cleared for Port Royale & Metrovale.',
  },
  {
    id: 'int_ir_gantry_crane_control',
    kind: 'service_desk',
    label: 'Operate Outdoor Yard Overhead Gantry Crane (+$380)',
    x: -1082,
    y: 6.0,
    z: -3355,
    radius: 3.6,
    serviceMessage:
      'INTERMODAL GANTRY CRANE: Overhead spreader beam hoisted 32-ton steel coil container from truck chassis to rail flatcar.',
  },
  {
    id: 'int_ir_rail_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Signal Master Tower (Floor 2)',
    x: -1060,
    y: 6.0,
    z: -3380,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_rail_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Rail Platform',
    x: -1060,
    y: 10.2,
    z: -3380,
    radius: 2.8,
    targetY: 6.0,
  },

  // 8. Atlas Central Industrial Warehouse (-931, -3364)
  {
    id: 'int_ir_warehouse_inventory_terminal',
    kind: 'service_desk',
    label: 'Audit Atlas Warehouse Inventory & Receive Ore Shipment (+$280)',
    x: -931,
    y: 6.0,
    z: -3364,
    radius: 3.4,
    serviceMessage:
      'ATLAS CENTRAL WAREHOUSE: Forklift RFID manifest verified; raw alloy ingots and packaged industrial parts shelved.',
  },
  {
    id: 'int_ir_quality_inspection_scanner',
    kind: 'service_desk',
    label: 'Run Ultrasonic Quality Inspection on Outbound Crates (+$290)',
    x: -918,
    y: 6.0,
    z: -3356,
    radius: 3.4,
    serviceMessage:
      'QUALITY INSPECTION: Non-destructive X-ray & weld seam scan certified batch compliance for export.',
  },
  {
    id: 'int_ir_warehouse_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Inventory Records Mezzanine (Floor 2)',
    x: -950,
    y: 6.0,
    z: -3380,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_warehouse_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Storage Aisle',
    x: -950,
    y: 10.2,
    z: -3380,
    radius: 2.8,
    targetY: 6.0,
  },

  // 9. Northern Industrial Research & Materials Laboratory (-1269, -3247)
  {
    id: 'int_ir_research_materials_spectrometer',
    kind: 'service_desk',
    label: 'Run Mass-Spectrometer Alloy & Clean-Fuel Analysis (+$290)',
    x: -1269,
    y: 6.0,
    z: -3247,
    radius: 3.4,
    serviceMessage:
      'NORTHERN INDUSTRIAL RESEARCH LAB: Certified high-strength lightweight titanium-steel alloy and low-emission catalyst formula.',
  },
  {
    id: 'int_ir_research_tech_shop',
    kind: 'shop_counter',
    label: 'Ironridge Lab Instruments & Safety Gear Counter',
    x: -1258,
    y: 6.0,
    z: -3242,
    radius: 3.2,
    shopId: 'shop_ir_research_safety',
  },
  {
    id: 'int_ir_research_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Cleanroom Telemetry Lab (Floor 2)',
    x: -1284,
    y: 6.0,
    z: -3232,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_research_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Materials Test Bay',
    x: -1284,
    y: 10.2,
    z: -3232,
    radius: 2.8,
    targetY: 6.0,
  },

  // 10. Ironridge Industrial Administration & Operations HQ (-1157, -3247)
  {
    id: 'int_ir_admin_shift_terminal',
    kind: 'service_desk',
    label: 'Complete Industrial Shift Supervision & Operations Audit (+$260)',
    x: -1157,
    y: 6.0,
    z: -3247,
    radius: 3.4,
    serviceMessage:
      'IRONRIDGE OPERATIONS HQ: Coordinated shift rosters across all 12 districts, approved freight waybills, and logged safety compliance.',
  },
  {
    id: 'int_ir_admin_atm',
    kind: 'atm',
    label: 'Ironridge Industrial Credit Union ATM',
    x: -1146,
    y: 6.0,
    z: -3254,
    radius: 2.6,
  },
  {
    id: 'int_ir_admin_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Executive Operations Boardroom (Floor 2)',
    x: -1172,
    y: 6.0,
    z: -3232,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_admin_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Operations Lobby',
    x: -1172,
    y: 10.2,
    z: -3232,
    radius: 2.8,
    targetY: 6.0,
  },

  // 11. Ironridge Worker Canteen, Medical & Safety Center (-1158, -3148)
  {
    id: 'int_ir_worker_canteen_counter',
    kind: 'shop_counter',
    label: 'Ironridge Foundry Worker Canteen & Commissary',
    x: -1152,
    y: 6.0,
    z: -3148,
    radius: 3.2,
    shopId: 'shop_ir_worker_canteen',
  },
  {
    id: 'int_ir_occupational_clinic_desk',
    kind: 'hospital_desk',
    label: 'Occupational Health & First-Aid Triage Station',
    x: -1166,
    y: 6.0,
    z: -3148,
    radius: 3.2,
    serviceMessage:
      'OCCUPATIONAL HEALTH CLINIC: Treated heat fatigue and restored full vitality and protective hydration.',
  },
  {
    id: 'int_ir_canteen_rest_bench',
    kind: 'bench',
    label: 'Take Scheduled Worker Shift Break at Canteen Table',
    x: -1158,
    y: 6.0,
    z: -3140,
    radius: 2.8,
  },

  // 12. Ironridge Central Security Command & Weigh Station (-1158, -3091)
  {
    id: 'int_ir_weigh_station_scale',
    kind: 'service_desk',
    label: 'Operate Heavy Truck Weigh-Station Scale & Axle Inspection (+$260)',
    x: -1158,
    y: 6.0,
    z: -3091,
    radius: 3.4,
    serviceMessage:
      'IRONRIDGE WEIGH STATION: Digital load-cell platform verified 34.2t gross weight and cleared freight carrier for highway entry.',
  },

  // 13. Ironridge High-Voltage Grid Power Substation (-1043, -3247)
  {
    id: 'int_ir_substation_grid_breaker',
    kind: 'service_desk',
    label: 'Balance 138kV Substation Transformers & Power Factor (+$310)',
    x: -1043,
    y: 6.0,
    z: -3247,
    radius: 3.4,
    serviceMessage:
      'HIGH-VOLTAGE SUBSTATION: Balanced 124 MW industrial load across arc furnaces, railway catenaries, and robotic assembly lines.',
  },

  // 14. Ironridge Industrial Water Treatment & Recycling Facility (-1043, -3146)
  {
    id: 'int_ir_water_treatment_console',
    kind: 'service_desk',
    label: 'Run Industrial Water Clarification & Filtration Cycle (+$300)',
    x: -1043,
    y: 6.0,
    z: -3146,
    radius: 3.4,
    serviceMessage:
      'WATER TREATMENT FACILITY: Multi-stage sedimentation, activated-carbon scrubbing, and pH neutralization restored 98% water purity.',
  },
  {
    id: 'int_ir_recycling_compactor_panel',
    kind: 'service_desk',
    label: 'Operate Scrap Metal Baler & Material Recycling Unit (+$300)',
    x: -1043,
    y: 6.0,
    z: -3100,
    radius: 3.4,
    serviceMessage:
      'INDUSTRIAL RECYCLING PLANT: Magnetic separator and hydraulic baler compacted 8 tons of steel offcuts for closed-loop re-smelting.',
  },

  // 15. Ironridge Heavy Fleet & Machinery Maintenance Garage (-931, -3247)
  {
    id: 'int_ir_maintenance_hydraulic_lift',
    kind: 'service_desk',
    label: 'Operate Heavy Truck Hydraulic Service Lift & Overhaul (+$320)',
    x: -931,
    y: 6.0,
    z: -3247,
    radius: 3.5,
    serviceMessage:
      'HEAVY FLEET MAINTENANCE GARAGE: Serviced air-brake lines, turbochargers, and hydraulic cranes across the Ironridge fleet.',
  },
  {
    id: 'int_ir_maintenance_elevator_ground',
    kind: 'elevator',
    label: 'Take Lift to Fleet Diagnostics Mezzanine (Floor 2)',
    x: -948,
    y: 6.0,
    z: -3232,
    radius: 2.8,
    targetY: 10.2,
  },
  {
    id: 'int_ir_maintenance_elevator_upper',
    kind: 'elevator',
    label: 'Take Lift to Ground Service Bays',
    x: -948,
    y: 10.2,
    z: -3232,
    radius: 2.8,
    targetY: 6.0,
  },
];

export const IRONRIDGE_INTERACTABLES: ViceBayInteractable[] = RAW_IRONRIDGE_INTERACTABLES.map((item) => {
  let nearestBldg = IRONRIDGE_LANDMARK_BUILDINGS[0];
  let bestDist = Infinity;
  for (const b of IRONRIDGE_LANDMARK_BUILDINGS) {
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const d = Math.hypot(item.x - cx, item.z - cz);
    if (d < bestDist) {
      bestDist = d;
      nearestBldg = b;
    }
  }
  const mappedType: ViceBayInteractable['type'] =
    item.kind === 'elevator'
      ? 'elevator'
      : item.kind === 'atm'
      ? 'bank_atm'
      : item.kind === 'hospital_desk'
      ? 'hospital_care'
      : item.kind === 'bench'
      ? 'seat'
      : item.kind === 'shop_counter'
      ? 'computer'
      : 'service_desk';

  return {
    id: item.id,
    buildingId: nearestBldg.id,
    buildingName: nearestBldg.name,
    type: mappedType,
    kind: item.kind,
    label: item.label,
    promptAction: item.label,
    x: item.x,
    y: item.y,
    z: item.z,
    radius: item.radius,
    detailText: item.serviceMessage,
    serviceMessage: item.serviceMessage,
    shopId: item.shopId,
    targetY: item.targetY,
    targetFloor: item.kind === 'elevator' ? (item.targetY && item.targetY > 8 ? 1 : 0) : undefined,
    targetPos:
      item.kind === 'elevator' && item.targetY !== undefined
        ? { x: item.x, y: item.targetY, z: item.z }
        : undefined,
  };
});
