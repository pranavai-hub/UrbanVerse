import * as THREE from 'three';
import {
  VEHICLE_CATALOG,
  VehicleCatalogEntry,
  VehicleCategoryCode,
  VehiclePhysicsDomain,
  DrivetrainType,
} from './vehicleCatalog';
import { IslandZoneId } from '../world/cities/worldData';

export type VehicleCategoryGroup =
  | 'road_car'
  | 'two_wheeler'
  | 'transit_commercial'
  | 'emergency'
  | 'industrial_offroad'
  | 'marine'
  | 'aviation'
  | 'rail'
  | 'recreational';

export type VehicleSilhouetteArchetype =
  // Road Cars (Phase 62)
  | 'supercar'
  | 'hypercar'
  | 'sports_car'
  | 'muscle_car'
  | 'sedan'
  | 'luxury_sedan'
  | 'hatchback'
  | 'convertible'
  | 'electric_gt'
  | 'classic_coupe'
  | 'suv'
  | 'crossover'
  | 'pickup'
  | 'offroad_4x4'
  | 'rally_car'
  | 'formula_racer'
  | 'limousine'
  // Two-Wheelers (Phase 63)
  | 'sport_motorcycle'
  | 'cruiser_motorcycle'
  | 'touring_motorcycle'
  | 'dirt_bike'
  | 'scooter'
  | 'bicycle_road'
  | 'bicycle_mountain'
  | 'bicycle_city'
  | 'bicycle_bmx'
  // Transit & Commercial (Phase 64)
  | 'city_bus'
  | 'double_decker_bus'
  | 'school_bus'
  | 'luxury_coach'
  | 'minibus'
  | 'taxi'
  | 'van_cargo'
  | 'van_passenger'
  | 'box_truck'
  | 'flatbed_truck'
  | 'tanker_truck'
  | 'semi_tractor'
  | 'garbage_truck'
  // Emergency & Industrial & Off-Road (Phase 65)
  | 'police_car'
  | 'police_suv'
  | 'police_moto'
  | 'ambulance'
  | 'fire_engine'
  | 'excavator'
  | 'bulldozer'
  | 'wheel_loader'
  | 'road_roller'
  | 'motor_grader'
  | 'mobile_crane'
  | 'forklift'
  | 'telehandler'
  | 'dump_truck'
  | 'mixer_truck'
  | 'concrete_pump'
  | 'tractor'
  | 'combine_harvester'
  | 'atv_utv'
  | 'snowmobile'
  | 'dune_buggy'
  // Marine (Phase 66)
  | 'jet_ski'
  | 'speedboat'
  | 'fishing_boat'
  | 'sailboat'
  | 'luxury_yacht'
  | 'catamaran'
  | 'houseboat'
  | 'ferry'
  | 'cruise_ship'
  | 'container_ship'
  | 'tanker_ship'
  | 'tugboat'
  | 'patrol_boat'
  | 'research_ship'
  | 'submersible'
  // Aviation (Phase 67)
  | 'airliner_narrow'
  | 'airliner_wide'
  | 'business_jet'
  | 'prop_plane'
  | 'seaplane'
  | 'cargo_plane'
  | 'helicopter'
  | 'helicopter_rescue'
  | 'glider'
  | 'ground_support'
  // Rail / Micro / Camper
  | 'rail_train'
  | 'camper_rv'
  | 'rc_micro'
  | 'golf_kart';

export type VehiclePropulsionType =
  | 'petrol'
  | 'diesel'
  | 'electric'
  | 'hybrid'
  | 'jet'
  | 'turboprop'
  | 'piston_prop'
  | 'rotor'
  | 'marine_diesel'
  | 'marine_electric'
  | 'pedal'
  | 'rail_electric'
  | 'glider_unpowered';

export type VehicleLodTier = 'LOD0_FULL' | 'LOD1_MID' | 'LOD2_LOW' | 'CULLED';

export type VehicleSpawnFacility =
  | 'road'
  | 'garage'
  | 'showroom'
  | 'airport'
  | 'helipad'
  | 'harbor'
  | 'marina'
  | 'industrial_yard'
  | 'farm'
  | 'emergency_station'
  | 'transit_hub'
  | 'mountain_trail'
  | 'beach_coast';

export interface VehicleDimensionsM {
  lengthM: number;
  widthM: number;
  heightM: number;
  wheelbaseM: number;
  trackWidthM: number;
  groundClearanceM: number;
  wheelRadiusM: number;
}

export interface VehicleMaterialProfile {
  paintHex: string;
  accentHex: string;
  secondaryHex: string;
  interiorHex: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  glassTintHex: string;
}

export interface VehicleGltfSchema {
  rootNode: string;
  lodSuffixes: { high: string; medium: string; low: string };
  pivotBoneNames: string[];
}

export interface UnifiedVehicleAssetRecord {
  registryId: string; // e.g., UV_VEH_001
  catalogId: string;
  source: 'catalog_212' | 'phase61_supplement';
  name: string;
  fictionalBrand: string;
  categoryCode: VehicleCategoryCode;
  categoryGroup: VehicleCategoryGroup;
  subCategory: string;
  archetype: VehicleSilhouetteArchetype;
  physicsDomain: VehiclePhysicsDomain;
  drivetrain: DrivetrainType;
  propulsion: VehiclePropulsionType;
  price: number;
  topSpeedKmh: number;
  massKg: number;
  centerOfGravityLocal: { x: number; y: number; z: number };
  enginePowerKw: number;
  seatCount: number;
  cargoCapacityKg: number;
  hasInterior: boolean;
  isElectric: boolean;
  canLandOnWater: boolean;
  maxSubmergeDepthMeters: number;
  attachmentType: NonNullable<VehicleCatalogEntry['attachmentType']>;
  dimensions: VehicleDimensionsM;
  materialProfile: VehicleMaterialProfile;
  animationPivots: string[];
  physicsProfileId: string;
  lodRefs: { high: string; medium: string; low: string };
  gltfSchema: VehicleGltfSchema;
  spawnZoneId: IslandZoneId;
  spawnFacilities: VehicleSpawnFacility[];
}

function inferArchetypeAndGroup(entry: {
  category: VehicleCategoryCode;
  subCategory: string;
  name: string;
  physicsDomain: VehiclePhysicsDomain;
  isElectric?: boolean;
}): { group: VehicleCategoryGroup; archetype: VehicleSilhouetteArchetype } {
  const sc = entry.subCategory.toLowerCase();
  const nm = entry.name.toLowerCase();

  // Aviation priority (including police/rescue helicopters)
  if (entry.category === 'A_AIRCRAFT' || entry.physicsDomain === 'aircraft') {
    if (sc.includes('glider') && !nm.includes('rc')) return { group: 'aviation', archetype: 'glider' };
    if (sc.includes('rc aircraft') || nm.includes('quad-drone')) {
      return { group: 'recreational', archetype: 'rc_micro' };
    }
    if (sc.includes('rescue heli') || sc.includes('medical heli') || sc.includes('police heli')) {
      return { group: 'aviation', archetype: 'helicopter_rescue' };
    }
    if (sc.includes('heli')) return { group: 'aviation', archetype: 'helicopter' };
    if (sc.includes('seaplane')) return { group: 'aviation', archetype: 'seaplane' };
    if (sc.includes('wide-body')) return { group: 'aviation', archetype: 'airliner_wide' };
    if (sc.includes('airliner')) return { group: 'aviation', archetype: 'airliner_narrow' };
    if (sc.includes('private jet') || sc.includes('business jet')) {
      return { group: 'aviation', archetype: 'business_jet' };
    }
    if (sc.includes('cargo plane')) return { group: 'aviation', archetype: 'cargo_plane' };
    return { group: 'aviation', archetype: 'prop_plane' };
  }

  // Emergency road & marine priority check
  if (sc.includes('police') || nm.includes('vbmp')) {
    if (entry.physicsDomain === 'motorcycle') return { group: 'emergency', archetype: 'police_moto' };
    if (entry.physicsDomain === 'water_surface') return { group: 'marine', archetype: 'patrol_boat' };
    if (nm.includes('suv')) return { group: 'emergency', archetype: 'police_suv' };
    return { group: 'emergency', archetype: 'police_car' };
  }
  if (sc.includes('ambulance') || nm.includes('medevac')) {
    return { group: 'emergency', archetype: 'ambulance' };
  }
  if (sc.includes('fire') || nm.includes('fire engine') || nm.includes('crash tender')) {
    return { group: 'emergency', archetype: 'fire_engine' };
  }
  if (sc.includes('rescue boat') || nm.includes('lifeboat') || nm.includes('surf-rescue')) {
    return { group: 'marine', archetype: 'patrol_boat' };
  }

  // Marine
  if (entry.category === 'B_WATER' || entry.physicsDomain === 'water_surface' || entry.physicsDomain === 'submarine') {
    if (entry.physicsDomain === 'submarine' || sc.includes('submarine')) {
      return { group: 'marine', archetype: 'submersible' };
    }
    if (sc.includes('rc boat')) return { group: 'recreational', archetype: 'rc_micro' };
    if (sc.includes('jet ski')) return { group: 'marine', archetype: 'jet_ski' };
    if (sc.includes('yacht')) return { group: 'marine', archetype: 'luxury_yacht' };
    if (sc.includes('sailboat')) return { group: 'marine', archetype: 'sailboat' };
    if (sc.includes('catamaran')) return { group: 'marine', archetype: 'catamaran' };
    if (sc.includes('houseboat')) return { group: 'marine', archetype: 'houseboat' };
    if (sc.includes('cruise')) return { group: 'marine', archetype: 'cruise_ship' };
    if (sc.includes('ferr') || sc.includes('water taxi')) return { group: 'marine', archetype: 'ferry' };
    if (sc.includes('cargo') || sc.includes('barge') || sc.includes('bulk') || sc.includes('car-carrier') || sc.includes('reefer')) {
      return { group: 'marine', archetype: 'container_ship' };
    }
    if (sc.includes('tanker')) return { group: 'marine', archetype: 'tanker_ship' };
    if (sc.includes('tug')) return { group: 'marine', archetype: 'tugboat' };
    if (sc.includes('fishing')) return { group: 'marine', archetype: 'fishing_boat' };
    if (sc.includes('research') || sc.includes('survey') || sc.includes('dredger')) {
      return { group: 'marine', archetype: 'research_ship' };
    }
    if (sc.includes('patrol')) return { group: 'marine', archetype: 'patrol_boat' };
    return { group: 'marine', archetype: 'speedboat' };
  }

  // Rail
  if (entry.category === 'C_RAIL' || entry.physicsDomain === 'rail') {
    return { group: 'rail', archetype: 'rail_train' };
  }

  // Two-wheelers (motorcycles, scooters, bicycles)
  if (sc.includes('bicycle')) {
    if (sc.includes('mountain')) return { group: 'two_wheeler', archetype: 'bicycle_mountain' };
    if (sc.includes('bmx')) return { group: 'two_wheeler', archetype: 'bicycle_bmx' };
    if (sc.includes('city') || sc.includes('electric bicycle') || sc.includes('hybrid')) {
      return { group: 'two_wheeler', archetype: 'bicycle_city' };
    }
    return { group: 'two_wheeler', archetype: 'bicycle_road' };
  }
  if (entry.category === 'G_MOTORCYCLES' || entry.physicsDomain === 'motorcycle') {
    if (sc.includes('scooter')) return { group: 'two_wheeler', archetype: 'scooter' };
    if (sc.includes('dirt') || sc.includes('adventure')) return { group: 'two_wheeler', archetype: 'dirt_bike' };
    if (sc.includes('cruiser') || sc.includes('classic moto')) {
      return { group: 'two_wheeler', archetype: 'cruiser_motorcycle' };
    }
    if (sc.includes('touring')) return { group: 'two_wheeler', archetype: 'touring_motorcycle' };
    return { group: 'two_wheeler', archetype: 'sport_motorcycle' };
  }

  // Transit & Commercial
  if (sc.includes('double-decker')) return { group: 'transit_commercial', archetype: 'double_decker_bus' };
  if (sc.includes('school bus')) return { group: 'transit_commercial', archetype: 'school_bus' };
  if (sc.includes('luxury coach') || sc.includes('intercity')) return { group: 'transit_commercial', archetype: 'luxury_coach' };
  if (sc.includes('minibus')) return { group: 'transit_commercial', archetype: 'minibus' };
  if (sc.includes('bus')) return { group: 'transit_commercial', archetype: 'city_bus' };
  if (sc.includes('taxi')) return { group: 'transit_commercial', archetype: 'taxi' };
  if (sc.includes('passenger van')) return { group: 'transit_commercial', archetype: 'van_passenger' };
  if (sc.includes('van') || sc.includes('camper')) return { group: 'transit_commercial', archetype: sc.includes('camper') ? 'camper_rv' : 'van_cargo' };
  if (sc.includes('motorhome')) return { group: 'recreational', archetype: 'camper_rv' };
  if (sc.includes('garbage')) return { group: 'transit_commercial', archetype: 'garbage_truck' };
  if (sc.includes('tanker')) return { group: 'transit_commercial', archetype: 'tanker_truck' };
  if (sc.includes('semi') || sc.includes('prime mover')) return { group: 'transit_commercial', archetype: 'semi_tractor' };
  if (sc.includes('flatbed')) return { group: 'transit_commercial', archetype: 'flatbed_truck' };
  if (sc.includes('box') || sc.includes('delivery') || sc.includes('heavy hauler')) {
    return { group: 'transit_commercial', archetype: 'box_truck' };
  }

  // Industrial & Construction & Agricultural & Off-Road
  if (sc.includes('excavator') || sc.includes('backhoe')) return { group: 'industrial_offroad', archetype: 'excavator' };
  if (sc.includes('earthmover') || nm.includes('bulldozer')) return { group: 'industrial_offroad', archetype: 'bulldozer' };
  if (sc.includes('wheel loader') || sc.includes('snowplough')) return { group: 'industrial_offroad', archetype: 'wheel_loader' };
  if (sc.includes('road roller')) return { group: 'industrial_offroad', archetype: 'road_roller' };
  if (sc.includes('grader')) return { group: 'industrial_offroad', archetype: 'motor_grader' };
  if (sc.includes('crane') || sc.includes('cherry picker')) return { group: 'industrial_offroad', archetype: 'mobile_crane' };
  if (sc.includes('telehandler')) return { group: 'industrial_offroad', archetype: 'telehandler' };
  if (sc.includes('forklift')) return { group: 'industrial_offroad', archetype: 'forklift' };
  if (sc.includes('concrete pump')) return { group: 'industrial_offroad', archetype: 'concrete_pump' };
  if (sc.includes('mixer')) return { group: 'industrial_offroad', archetype: 'mixer_truck' };
  if (sc.includes('dump') || sc.includes('tipper') || sc.includes('mining')) {
    return { group: 'industrial_offroad', archetype: 'dump_truck' };
  }
  if (sc.includes('harvester')) return { group: 'industrial_offroad', archetype: 'combine_harvester' };
  if (sc.includes('tractor')) return { group: 'industrial_offroad', archetype: 'tractor' };
  if (sc.includes('ground support') || nm.includes('airtug')) {
    return { group: 'aviation', archetype: 'ground_support' };
  }
  if (sc.includes('atv') || sc.includes('quad') || sc.includes('utv')) {
    return { group: 'industrial_offroad', archetype: 'atv_utv' };
  }
  if (sc.includes('snowmobile')) return { group: 'recreational', archetype: 'snowmobile' };
  if (sc.includes('dune buggy')) return { group: 'industrial_offroad', archetype: 'dune_buggy' };
  if (sc.includes('golf') || sc.includes('go-kart') || sc.includes('utility cart')) {
    return { group: 'recreational', archetype: 'golf_kart' };
  }
  if (entry.physicsDomain === 'rc_micro' || sc.includes('rc ')) {
    return { group: 'recreational', archetype: 'rc_micro' };
  }

  // Road Cars
  if (sc.includes('hypercar')) return { group: 'road_car', archetype: 'hypercar' };
  if (sc.includes('supercar')) return { group: 'road_car', archetype: 'supercar' };
  if (sc.includes('racing car')) return { group: 'road_car', archetype: 'formula_racer' };
  if (sc.includes('rally')) return { group: 'road_car', archetype: 'rally_car' };
  if (sc.includes('muscle')) return { group: 'road_car', archetype: 'muscle_car' };
  if (sc.includes('classic')) return { group: 'road_car', archetype: 'classic_coupe' };
  if (sc.includes('convertible')) return { group: 'road_car', archetype: 'convertible' };
  if (sc.includes('electric car') || entry.isElectric) return { group: 'road_car', archetype: 'electric_gt' };
  if (sc.includes('limousine')) return { group: 'road_car', archetype: 'limousine' };
  if (sc.includes('luxury') || sc.includes('executive')) return { group: 'road_car', archetype: 'luxury_sedan' };
  if (sc.includes('hatchback')) return { group: 'road_car', archetype: 'hatchback' };
  if (sc.includes('crossover')) return { group: 'road_car', archetype: 'crossover' };
  if (sc.includes('off-road')) return { group: 'industrial_offroad', archetype: 'offroad_4x4' };
  if (sc.includes('pickup') || sc.includes('work pickup')) return { group: 'road_car', archetype: 'pickup' };
  if (sc.includes('suv')) return { group: 'road_car', archetype: 'suv' };
  if (sc.includes('sport')) return { group: 'road_car', archetype: 'sports_car' };
  return { group: 'road_car', archetype: 'sedan' };
}

function getDimensionsForArchetype(archetype: VehicleSilhouetteArchetype): VehicleDimensionsM {
  switch (archetype) {
    case 'supercar':
    case 'hypercar':
      return { lengthM: 4.55, widthM: 2.08, heightM: 1.16, wheelbaseM: 2.7, trackWidthM: 1.72, groundClearanceM: 0.12, wheelRadiusM: 0.35 };
    case 'formula_racer':
      return { lengthM: 5.1, widthM: 2.0, heightM: 0.98, wheelbaseM: 3.4, trackWidthM: 1.66, groundClearanceM: 0.06, wheelRadiusM: 0.34 };
    case 'sports_car':
    case 'muscle_car':
    case 'classic_coupe':
    case 'convertible':
    case 'rally_car':
      return { lengthM: 4.48, widthM: 1.96, heightM: 1.32, wheelbaseM: 2.68, trackWidthM: 1.64, groundClearanceM: 0.15, wheelRadiusM: 0.35 };
    case 'sedan':
    case 'electric_gt':
    case 'taxi':
    case 'police_car':
      return { lengthM: 4.72, widthM: 1.92, heightM: 1.44, wheelbaseM: 2.86, trackWidthM: 1.62, groundClearanceM: 0.16, wheelRadiusM: 0.34 };
    case 'luxury_sedan':
      return { lengthM: 5.15, widthM: 1.98, heightM: 1.48, wheelbaseM: 3.16, trackWidthM: 1.66, groundClearanceM: 0.16, wheelRadiusM: 0.36 };
    case 'limousine':
      return { lengthM: 7.4, widthM: 2.0, heightM: 1.5, wheelbaseM: 5.2, trackWidthM: 1.66, groundClearanceM: 0.16, wheelRadiusM: 0.36 };
    case 'hatchback':
      return { lengthM: 4.05, widthM: 1.82, heightM: 1.46, wheelbaseM: 2.58, trackWidthM: 1.56, groundClearanceM: 0.15, wheelRadiusM: 0.31 };
    case 'suv':
    case 'crossover':
    case 'police_suv':
      return { lengthM: 4.86, widthM: 2.04, heightM: 1.82, wheelbaseM: 2.94, trackWidthM: 1.72, groundClearanceM: 0.24, wheelRadiusM: 0.41 };
    case 'pickup':
    case 'offroad_4x4':
      return { lengthM: 5.35, widthM: 2.08, heightM: 1.92, wheelbaseM: 3.38, trackWidthM: 1.76, groundClearanceM: 0.29, wheelRadiusM: 0.44 };
    case 'sport_motorcycle':
    case 'police_moto':
    case 'dirt_bike':
    case 'cruiser_motorcycle':
    case 'touring_motorcycle':
      return { lengthM: 2.15, widthM: 0.78, heightM: 1.18, wheelbaseM: 1.44, trackWidthM: 0.18, groundClearanceM: 0.18, wheelRadiusM: 0.31 };
    case 'scooter':
      return { lengthM: 1.86, widthM: 0.72, heightM: 1.14, wheelbaseM: 1.28, trackWidthM: 0.16, groundClearanceM: 0.15, wheelRadiusM: 0.22 };
    case 'bicycle_road':
    case 'bicycle_mountain':
    case 'bicycle_city':
    case 'bicycle_bmx':
      return { lengthM: 1.72, widthM: 0.56, heightM: 1.04, wheelbaseM: 1.08, trackWidthM: 0.06, groundClearanceM: 0.24, wheelRadiusM: 0.34 };
    case 'city_bus':
    case 'school_bus':
    case 'luxury_coach':
      return { lengthM: 11.8, widthM: 2.55, heightM: 3.18, wheelbaseM: 6.1, trackWidthM: 2.18, groundClearanceM: 0.34, wheelRadiusM: 0.52 };
    case 'double_decker_bus':
      return { lengthM: 11.4, widthM: 2.55, heightM: 4.35, wheelbaseM: 5.9, trackWidthM: 2.18, groundClearanceM: 0.32, wheelRadiusM: 0.52 };
    case 'minibus':
      return { lengthM: 6.8, widthM: 2.24, heightM: 2.65, wheelbaseM: 4.1, trackWidthM: 1.92, groundClearanceM: 0.26, wheelRadiusM: 0.42 };
    case 'van_cargo':
    case 'van_passenger':
    case 'ambulance':
      return { lengthM: 5.6, widthM: 2.12, heightM: 2.52, wheelbaseM: 3.55, trackWidthM: 1.8, groundClearanceM: 0.22, wheelRadiusM: 0.39 };
    case 'box_truck':
    case 'garbage_truck':
    case 'fire_engine':
      return { lengthM: 8.6, widthM: 2.48, heightM: 3.35, wheelbaseM: 4.85, trackWidthM: 2.1, groundClearanceM: 0.36, wheelRadiusM: 0.52 };
    case 'flatbed_truck':
    case 'tanker_truck':
    case 'semi_tractor':
    case 'dump_truck':
    case 'mixer_truck':
    case 'concrete_pump':
      return { lengthM: 9.2, widthM: 2.55, heightM: 3.45, wheelbaseM: 5.2, trackWidthM: 2.16, groundClearanceM: 0.38, wheelRadiusM: 0.54 };
    case 'excavator':
    case 'bulldozer':
    case 'wheel_loader':
    case 'road_roller':
    case 'motor_grader':
    case 'mobile_crane':
    case 'telehandler':
    case 'combine_harvester':
      return { lengthM: 7.4, widthM: 2.85, heightM: 3.25, wheelbaseM: 3.9, trackWidthM: 2.38, groundClearanceM: 0.42, wheelRadiusM: 0.62 };
    case 'forklift':
    case 'ground_support':
      return { lengthM: 3.1, widthM: 1.45, heightM: 2.2, wheelbaseM: 1.9, trackWidthM: 1.24, groundClearanceM: 0.16, wheelRadiusM: 0.3 };
    case 'tractor':
      return { lengthM: 4.6, widthM: 2.25, heightM: 2.75, wheelbaseM: 2.8, trackWidthM: 1.92, groundClearanceM: 0.46, wheelRadiusM: 0.72 };
    case 'atv_utv':
    case 'snowmobile':
    case 'dune_buggy':
    case 'golf_kart':
      return { lengthM: 2.95, widthM: 1.56, heightM: 1.42, wheelbaseM: 2.05, trackWidthM: 1.38, groundClearanceM: 0.28, wheelRadiusM: 0.33 };
    case 'rc_micro':
      return { lengthM: 0.62, widthM: 0.36, heightM: 0.22, wheelbaseM: 0.38, trackWidthM: 0.3, groundClearanceM: 0.05, wheelRadiusM: 0.08 };
    case 'camper_rv':
      return { lengthM: 7.8, widthM: 2.42, heightM: 3.15, wheelbaseM: 4.65, trackWidthM: 2.04, groundClearanceM: 0.28, wheelRadiusM: 0.44 };
    case 'jet_ski':
      return { lengthM: 3.3, widthM: 1.22, heightM: 1.15, wheelbaseM: 2.2, trackWidthM: 0.85, groundClearanceM: 0.0, wheelRadiusM: 0 };
    case 'speedboat':
    case 'fishing_boat':
    case 'patrol_boat':
      return { lengthM: 8.6, widthM: 2.85, heightM: 2.1, wheelbaseM: 5.8, trackWidthM: 2.2, groundClearanceM: 0.0, wheelRadiusM: 0 };
    case 'sailboat':
    case 'catamaran':
    case 'houseboat':
      return { lengthM: 11.4, widthM: 4.2, heightM: 9.8, wheelbaseM: 7.8, trackWidthM: 3.6, groundClearanceM: 0.0, wheelRadiusM: 0 };
    case 'luxury_yacht':
    case 'ferry':
    case 'tugboat':
    case 'research_ship':
      return { lengthM: 18.0, widthM: 5.6, heightM: 6.4, wheelbaseM: 12.5, trackWidthM: 4.8, groundClearanceM: 0.0, wheelRadiusM: 0 };
    case 'cruise_ship':
    case 'container_ship':
    case 'tanker_ship':
      return { lengthM: 34.0, widthM: 8.4, heightM: 11.5, wheelbaseM: 24.0, trackWidthM: 7.2, groundClearanceM: 0.0, wheelRadiusM: 0 };
    case 'submersible':
      return { lengthM: 6.8, widthM: 2.4, heightM: 2.6, wheelbaseM: 4.2, trackWidthM: 1.8, groundClearanceM: 0.0, wheelRadiusM: 0 };
    case 'airliner_wide':
      return { lengthM: 26.0, widthM: 28.0, heightM: 7.8, wheelbaseM: 12.0, trackWidthM: 5.4, groundClearanceM: 1.4, wheelRadiusM: 0.52 };
    case 'airliner_narrow':
    case 'cargo_plane':
      return { lengthM: 18.5, widthM: 21.0, heightM: 5.6, wheelbaseM: 8.8, trackWidthM: 4.2, groundClearanceM: 1.0, wheelRadiusM: 0.44 };
    case 'business_jet':
      return { lengthM: 12.8, widthM: 14.2, heightM: 3.6, wheelbaseM: 5.8, trackWidthM: 2.8, groundClearanceM: 0.72, wheelRadiusM: 0.32 };
    case 'prop_plane':
    case 'seaplane':
    case 'glider':
      return { lengthM: 8.8, widthM: 12.4, heightM: 2.6, wheelbaseM: 3.4, trackWidthM: 2.2, groundClearanceM: 0.55, wheelRadiusM: 0.28 };
    case 'helicopter':
    case 'helicopter_rescue':
      return { lengthM: 10.6, widthM: 3.2, heightM: 3.4, wheelbaseM: 3.6, trackWidthM: 2.3, groundClearanceM: 0.55, wheelRadiusM: 0 };
    case 'rail_train':
      return { lengthM: 16.5, widthM: 2.95, heightM: 3.85, wheelbaseM: 11.2, trackWidthM: 1.435, groundClearanceM: 0.25, wheelRadiusM: 0.46 };
  }
}

function getPropulsionType(entry: {
  drivetrain: DrivetrainType;
  physicsDomain: VehiclePhysicsDomain;
  isElectric?: boolean;
  subCategory: string;
}): VehiclePropulsionType {
  const sc = entry.subCategory.toLowerCase();
  if (sc.includes('bicycle')) return entry.isElectric ? 'electric' : 'pedal';
  if (sc.includes('glider')) return 'glider_unpowered';
  if (sc.includes('hybrid')) return 'hybrid';
  if (entry.physicsDomain === 'rail') return entry.isElectric ? 'rail_electric' : 'diesel';
  if (entry.drivetrain === 'ROTOR') return 'rotor';
  if (entry.drivetrain === 'JET_TURBINE') {
    if (sc.includes('biplane') || sc.includes('crop') || sc.includes('turboprop')) return 'turboprop';
    if (sc.includes('seaplane') || sc.includes('prop')) return 'piston_prop';
    return 'jet';
  }
  if (entry.drivetrain === 'MARINE_PROP') return entry.isElectric ? 'marine_electric' : 'marine_diesel';
  if (entry.isElectric) return 'electric';
  if (
    entry.physicsDomain === 'industrial_heavy' ||
    sc.includes('bus') ||
    sc.includes('semi') ||
    sc.includes('truck') ||
    sc.includes('coach')
  ) {
    return 'diesel';
  }
  return 'petrol';
}

function getAnimationPivotsForArchetype(archetype: VehicleSilhouetteArchetype, attachment: string): string[] {
  const base = ['chassis_root', 'lighting_rig'];
  if (archetype.startsWith('bicycle_')) {
    return [...base, 'wheel_front', 'wheel_rear', 'fork_steer', 'handlebar_pivot', 'crank_pedals', 'chain_drive', 'kickstand'];
  }
  if (
    archetype === 'sport_motorcycle' ||
    archetype === 'cruiser_motorcycle' ||
    archetype === 'touring_motorcycle' ||
    archetype === 'dirt_bike' ||
    archetype === 'scooter' ||
    archetype === 'police_moto'
  ) {
    return [...base, 'wheel_front', 'wheel_rear', 'fork_steer', 'handlebar_pivot', 'suspension_front', 'suspension_rear', 'kickstand', 'dashboard_cluster'];
  }
  if (
    archetype === 'airliner_wide' ||
    archetype === 'airliner_narrow' ||
    archetype === 'business_jet' ||
    archetype === 'prop_plane' ||
    archetype === 'seaplane' ||
    archetype === 'cargo_plane' ||
    archetype === 'glider'
  ) {
    return [...base, 'propeller_spin', 'wing_flaps', 'aileron_left', 'aileron_right', 'elevator', 'rudder', 'landing_gear', 'cockpit_yoke', 'cockpit_instruments'];
  }
  if (archetype === 'helicopter' || archetype === 'helicopter_rescue') {
    return [...base, 'main_rotor', 'tail_rotor', 'cyclic_stick', 'searchlight_gimbal', 'cockpit_instruments'];
  }
  if (archetype === 'submersible') {
    return [...base, 'marine_propeller', 'rudder_marine', 'dive_planes', 'periscope_mast', 'floodlights', 'interior_console'];
  }
  if (
    archetype === 'jet_ski' ||
    archetype === 'speedboat' ||
    archetype === 'fishing_boat' ||
    archetype === 'sailboat' ||
    archetype === 'luxury_yacht' ||
    archetype === 'catamaran' ||
    archetype === 'houseboat' ||
    archetype === 'ferry' ||
    archetype === 'cruise_ship' ||
    archetype === 'container_ship' ||
    archetype === 'tanker_ship' ||
    archetype === 'tugboat' ||
    archetype === 'patrol_boat' ||
    archetype === 'research_ship'
  ) {
    return [...base, 'marine_propeller', 'rudder_marine', 'radar_dish', 'anchor_winch', 'steering_helm', 'interior_console', 'wake_emitter'];
  }
  const roadPivots = [
    ...base,
    'wheel_fl',
    'wheel_fr',
    'wheel_rl',
    'wheel_rr',
    'door_left',
    'door_right',
    'hood_pivot',
    'trunk_pivot',
    'steering_wheel',
    'wiper_left',
    'wiper_right',
    'mirror_left',
    'mirror_right',
    'dashboard_cluster',
  ];
  if (archetype === 'convertible') roadPivots.push('convertible_roof');
  if (archetype === 'police_car' || archetype === 'police_suv' || archetype === 'ambulance' || archetype === 'fire_engine') {
    roadPivots.push('emergency_lightbar');
  }
  if (attachment !== 'none') roadPivots.push(`attachment_${attachment}`);
  return roadPivots;
}

function getSpawnFacilitiesForGroup(group: VehicleCategoryGroup, archetype: VehicleSilhouetteArchetype): VehicleSpawnFacility[] {
  switch (group) {
    case 'aviation':
      return archetype === 'helicopter' || archetype === 'helicopter_rescue'
        ? ['airport', 'helipad', 'emergency_station']
        : ['airport'];
    case 'marine':
      return archetype === 'cruise_ship' || archetype === 'container_ship' || archetype === 'tanker_ship' || archetype === 'tugboat'
        ? ['harbor']
        : ['harbor', 'marina', 'beach_coast'];
    case 'emergency':
      return ['emergency_station', 'road'];
    case 'industrial_offroad':
      if (archetype === 'tractor' || archetype === 'combine_harvester') return ['farm', 'industrial_yard'];
      if (archetype === 'offroad_4x4' || archetype === 'atv_utv' || archetype === 'dune_buggy') return ['mountain_trail', 'garage', 'beach_coast'];
      return ['industrial_yard', 'road'];
    case 'transit_commercial':
      return archetype === 'city_bus' || archetype === 'double_decker_bus' || archetype === 'luxury_coach' || archetype === 'school_bus' || archetype === 'minibus'
        ? ['transit_hub', 'road']
        : ['road', 'industrial_yard', 'transit_hub'];
    case 'two_wheeler':
      return ['road', 'garage', 'showroom', 'beach_coast'];
    case 'rail':
      return ['transit_hub'];
    case 'recreational':
      return ['beach_coast', 'mountain_trail', 'showroom'];
    default:
      return ['road', 'garage', 'showroom'];
  }
}

function estimateCargoKg(archetype: VehicleSilhouetteArchetype, massKg: number): number {
  switch (archetype) {
    case 'container_ship':
    case 'tanker_ship':
      return Math.round(massKg * 2.2);
    case 'cargo_plane':
      return 32000;
    case 'semi_tractor':
    case 'dump_truck':
    case 'tanker_truck':
      return 18000;
    case 'box_truck':
    case 'flatbed_truck':
    case 'garbage_truck':
      return 6500;
    case 'van_cargo':
      return 1800;
    case 'pickup':
    case 'offroad_4x4':
      return 950;
    case 'suv':
    case 'van_passenger':
      return 480;
    case 'ferry':
    case 'cruise_ship':
      return 12000;
    default:
      return 180;
  }
}

function buildRegistryEntry(
  idx: number,
  source: 'catalog_212' | 'phase61_supplement',
  raw: {
    catalogId: string;
    name: string;
    manufacturer: string;
    category: VehicleCategoryCode;
    subCategory: string;
    physicsDomain: VehiclePhysicsDomain;
    drivetrain: DrivetrainType;
    price: number;
    topSpeedKmh: number;
    massKg: number;
    enginePowerKw: number;
    seatCount: number;
    isElectric?: boolean;
    canLandOnWater?: boolean;
    maxSubmergeDepthMeters?: number;
    attachmentType?: VehicleCatalogEntry['attachmentType'];
    primaryColorHex: string;
    secondaryColorHex: string;
    spawnZoneId: IslandZoneId;
  }
): UnifiedVehicleAssetRecord {
  const { group, archetype } = inferArchetypeAndGroup({
    category: raw.category,
    subCategory: raw.subCategory,
    name: raw.name,
    physicsDomain: raw.physicsDomain,
    isElectric: raw.isElectric,
  });
  const dimensions = getDimensionsForArchetype(archetype);
  const propulsion = getPropulsionType({
    drivetrain: raw.drivetrain,
    physicsDomain: raw.physicsDomain,
    isElectric: raw.isElectric,
    subCategory: raw.subCategory,
  });
  const attachment = raw.attachmentType ?? 'none';
  const pivots = getAnimationPivotsForArchetype(archetype, attachment);
  const registryId = `UV_VEH_${String(idx).padStart(3, '0')}`;
  const isMatte = raw.subCategory.toLowerCase().includes('industrial') || archetype === 'excavator' || archetype === 'bulldozer';
  const isGloss = group === 'road_car' || group === 'two_wheeler' || archetype === 'luxury_yacht';

  return {
    registryId,
    catalogId: raw.catalogId,
    source,
    name: raw.name,
    fictionalBrand: raw.manufacturer,
    categoryCode: raw.category,
    categoryGroup: group,
    subCategory: raw.subCategory,
    archetype,
    physicsDomain: raw.physicsDomain,
    drivetrain: raw.drivetrain,
    propulsion,
    price: raw.price,
    topSpeedKmh: raw.topSpeedKmh,
    massKg: raw.massKg,
    centerOfGravityLocal: {
      x: 0,
      y: Number((dimensions.heightM * (archetype === 'double_decker_bus' ? 0.34 : archetype === 'supercar' ? 0.28 : 0.38)).toFixed(2)),
      z: archetype === 'supercar' || archetype === 'hypercar' ? -0.18 : 0.08,
    },
    enginePowerKw: raw.enginePowerKw,
    seatCount: raw.seatCount,
    cargoCapacityKg: estimateCargoKg(archetype, raw.massKg),
    hasInterior: !archetype.startsWith('bicycle_') && archetype !== 'rc_micro' && archetype !== 'jet_ski',
    isElectric: Boolean(raw.isElectric || propulsion === 'electric' || propulsion === 'marine_electric'),
    canLandOnWater: Boolean(raw.canLandOnWater),
    maxSubmergeDepthMeters: raw.maxSubmergeDepthMeters ?? 0,
    attachmentType: attachment,
    dimensions,
    materialProfile: {
      paintHex: raw.primaryColorHex,
      accentHex: raw.secondaryColorHex === '#0f172a' ? '#38bdf8' : raw.secondaryColorHex,
      secondaryHex: '#0f172a',
      interiorHex: group === 'road_car' ? '#1e293b' : group === 'marine' ? '#334155' : '#1f2937',
      metalness: isMatte ? 0.35 : isGloss ? 0.72 : 0.5,
      roughness: isMatte ? 0.62 : isGloss ? 0.36 : 0.4,
      clearcoat: isGloss ? 0.95 : 0.25,
      glassTintHex: group === 'aviation' ? '#0c4a6e' : '#0f172a',
    },
    animationPivots: pivots,
    physicsProfileId: `phys_${archetype}`,
    lodRefs: {
      high: `assets://vehicles/${registryId}/lod0.gltf`,
      medium: `assets://vehicles/${registryId}/lod1.gltf`,
      low: `assets://vehicles/${registryId}/lod2.gltf`,
    },
    gltfSchema: {
      rootNode: registryId,
      lodSuffixes: { high: '_LOD0', medium: '_LOD1', low: '_LOD2' },
      pivotBoneNames: pivots,
    },
    spawnZoneId: raw.spawnZoneId,
    spawnFacilities: getSpawnFacilitiesForGroup(group, archetype),
  };
}

interface SupplementSpec {
  catalogId: string;
  name: string;
  manufacturer: string;
  category: VehicleCategoryCode;
  subCategory: string;
  physicsDomain: VehiclePhysicsDomain;
  drivetrain: DrivetrainType;
  price: number;
  topSpeedKmh: number;
  massKg: number;
  enginePowerKw: number;
  seatCount: number;
  isElectric?: boolean;
  canLandOnWater?: boolean;
  maxSubmergeDepthMeters?: number;
  attachmentType?: VehicleCatalogEntry['attachmentType'];
  primaryColorHex: string;
  secondaryColorHex: string;
  spawnZoneId: IslandZoneId;
}

// Phase 61–67 supplemental fictional vehicles filling requested subtypes not in the base 212 catalog
const PHASE_61_SUPPLEMENT_SPECS: SupplementSpec[] = [
  // Bicycles (Phase 63)
  { catalogId: 'sup_bike_road_aero', name: 'Velox Aero R9 Road Bicycle', manufacturer: 'Velox Cycles', category: 'G_MOTORCYCLES', subCategory: 'Road Bicycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 2400, topSpeedKmh: 48, massKg: 7.4, enginePowerKw: 0.45, seatCount: 1, primaryColorHex: '#ef4444', secondaryColorHex: '#f8fafc', spawnZoneId: 'vice_bay_coast' },
  { catalogId: 'sup_bike_mtb_trail', name: 'Timberline Apex 29 Mountain Bicycle', manufacturer: 'Velox Cycles', category: 'G_MOTORCYCLES', subCategory: 'Mountain Bicycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 2900, topSpeedKmh: 42, massKg: 13.2, enginePowerKw: 0.45, seatCount: 1, primaryColorHex: '#15803d', secondaryColorHex: '#facc15', spawnZoneId: 'northpoint_forests' },
  { catalogId: 'sup_bike_hybrid', name: 'Stride Commuter Hybrid Bicycle', manufacturer: 'Stride Mobility', category: 'G_MOTORCYCLES', subCategory: 'Hybrid Bicycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 1150, topSpeedKmh: 36, massKg: 11.4, enginePowerKw: 0.4, seatCount: 1, primaryColorHex: '#0284c7', secondaryColorHex: '#e2e8f0', spawnZoneId: 'sunridge_residential' },
  { catalogId: 'sup_bike_bmx', name: 'GrindLine Street BMX Bicycle', manufacturer: 'GrindLine', category: 'G_MOTORCYCLES', subCategory: 'BMX Bicycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 680, topSpeedKmh: 32, massKg: 10.6, enginePowerKw: 0.35, seatCount: 1, primaryColorHex: '#f97316', secondaryColorHex: '#1e293b', spawnZoneId: 'sunridge_entertainment' },
  { catalogId: 'sup_bike_city', name: 'MetroCycle Classic City Bicycle', manufacturer: 'Stride Mobility', category: 'G_MOTORCYCLES', subCategory: 'City Bicycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 820, topSpeedKmh: 30, massKg: 14.0, enginePowerKw: 0.35, seatCount: 1, primaryColorHex: '#0d9488', secondaryColorHex: '#f8fafc', spawnZoneId: 'vice_bay_central' },
  { catalogId: 'sup_bike_electric', name: 'Coil E-Stride Electric Bicycle', manufacturer: 'Coil Mobility', category: 'G_MOTORCYCLES', subCategory: 'Electric Bicycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 3200, topSpeedKmh: 45, massKg: 18.5, enginePowerKw: 0.75, seatCount: 1, isElectric: true, primaryColorHex: '#06b6d4', secondaryColorHex: '#f8fafc', spawnZoneId: 'metrovale_business' },
  { catalogId: 'sup_bike_touring', name: 'Horizon Randonee Touring Bicycle', manufacturer: 'Velox Cycles', category: 'G_MOTORCYCLES', subCategory: 'Touring Bicycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 1850, topSpeedKmh: 38, massKg: 12.8, enginePowerKw: 0.4, seatCount: 1, primaryColorHex: '#b45309', secondaryColorHex: '#fde047', spawnZoneId: 'lakewood_region' },

  // Extra Cars & Scooters (Phase 62 & 63)
  { catalogId: 'sup_car_crossover', name: 'Gallivanter Nimbus Crossover', manufacturer: 'Gallivanter', category: 'F_ROAD_CARS', subCategory: 'Crossovers', physicsDomain: 'road_4wheel', drivetrain: 'AWD', price: 42000, topSpeedKmh: 215, massKg: 1680, enginePowerKw: 190, seatCount: 5, primaryColorHex: '#0ea5e9', secondaryColorHex: '#e2e8f0', spawnZoneId: 'sunridge_residential' },
  { catalogId: 'sup_moto_naked', name: 'Dinka StreetVortex 900 Naked Bike', manufacturer: 'Dinka Moto', category: 'G_MOTORCYCLES', subCategory: 'Naked Motorcycles', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 16800, topSpeedKmh: 248, massKg: 184, enginePowerKw: 98, seatCount: 2, primaryColorHex: '#475569', secondaryColorHex: '#38bdf8', spawnZoneId: 'metrovale_business' },
  { catalogId: 'sup_scooter_electric', name: 'Coil Breeze-E Electric Scooter', manufacturer: 'Coil Mobility', category: 'G_MOTORCYCLES', subCategory: 'Electric Scooters', physicsDomain: 'motorcycle', drivetrain: 'RWD', price: 5400, topSpeedKmh: 92, massKg: 108, enginePowerKw: 11, seatCount: 2, isElectric: true, primaryColorHex: '#22d3ee', secondaryColorHex: '#0f172a', spawnZoneId: 'vice_bay_central' },

  // Extra Buses, Taxis, Vans & Trucks (Phase 64)
  { catalogId: 'sup_bus_double_decker', name: 'ViceBay Sightseer Double-Decker Bus', manufacturer: 'Brute Transit', category: 'F_ROAD_CARS', subCategory: 'Double-Decker Buses', physicsDomain: 'road_4wheel', drivetrain: 'RWD', price: 295000, topSpeedKmh: 98, massKg: 16200, enginePowerKw: 310, seatCount: 74, primaryColorHex: '#dc2626', secondaryColorHex: '#f8fafc', spawnZoneId: 'vice_bay_central' },
  { catalogId: 'sup_bus_school', name: 'Sunridge Scholar Yellow School Bus', manufacturer: 'Brute Transit', category: 'F_ROAD_CARS', subCategory: 'School Buses', physicsDomain: 'road_4wheel', drivetrain: 'RWD', price: 128000, topSpeedKmh: 102, massKg: 10900, enginePowerKw: 230, seatCount: 48, primaryColorHex: '#eab308', secondaryColorHex: '#0f172a', spawnZoneId: 'sunridge_residential' },
  { catalogId: 'sup_bus_luxury_coach', name: 'Solstice Grand Intercity Luxury Coach', manufacturer: 'Benefactor Commercial', category: 'F_ROAD_CARS', subCategory: 'Luxury Coaches', physicsDomain: 'road_4wheel', drivetrain: 'RWD', price: 340000, topSpeedKmh: 124, massKg: 14800, enginePowerKw: 360, seatCount: 52, primaryColorHex: '#1e3a8a', secondaryColorHex: '#38bdf8', spawnZoneId: 'metrovale_business' },
  { catalogId: 'sup_bus_minibus', name: 'MetroShuttle 20-Seat Electric Minibus', manufacturer: 'Coil Commercial', category: 'F_ROAD_CARS', subCategory: 'Minibuses', physicsDomain: 'road_4wheel', drivetrain: 'RWD', price: 88000, topSpeedKmh: 112, massKg: 4900, enginePowerKw: 180, seatCount: 20, isElectric: true, primaryColorHex: '#10b981', secondaryColorHex: '#f8fafc', spawnZoneId: 'metrovale_business' },
  { catalogId: 'sup_taxi_airport', name: 'Skyport Express Airport Taxi', manufacturer: 'Karin Motors', category: 'F_ROAD_CARS', subCategory: 'Airport Taxis', physicsDomain: 'road_4wheel', drivetrain: 'AWD', price: 44000, topSpeedKmh: 205, massKg: 1890, enginePowerKw: 215, seatCount: 5, primaryColorHex: '#f59e0b', secondaryColorHex: '#0f172a', spawnZoneId: 'eastern_frontier' },
  { catalogId: 'sup_taxi_shared', name: 'UrbanPool Electric Shared Taxi', manufacturer: 'Coil Mobility', category: 'F_ROAD_CARS', subCategory: 'Shared Taxis', physicsDomain: 'road_4wheel', drivetrain: 'AWD', price: 41000, topSpeedKmh: 190, massKg: 1940, enginePowerKw: 200, seatCount: 6, isElectric: true, primaryColorHex: '#38bdf8', secondaryColorHex: '#facc15', spawnZoneId: 'vice_bay_central' },
  { catalogId: 'sup_van_passenger', name: 'Brute Horizon 12-Seat Passenger Van', manufacturer: 'Brute Commercial', category: 'F_ROAD_CARS', subCategory: 'Passenger Vans', physicsDomain: 'road_4wheel', drivetrain: 'RWD', price: 49000, topSpeedKmh: 162, massKg: 2950, enginePowerKw: 175, seatCount: 12, primaryColorHex: '#e2e8f0', secondaryColorHex: '#0284c7', spawnZoneId: 'sunridge_residential' },
  { catalogId: 'sup_van_utility', name: 'MTL GridForce Service Utility Van', manufacturer: 'MTL Heavy', category: 'E_INDUSTRIAL', subCategory: 'Utility Vans', physicsDomain: 'road_4wheel', drivetrain: 'AWD', price: 54000, topSpeedKmh: 158, massKg: 3250, enginePowerKw: 185, seatCount: 3, primaryColorHex: '#f97316', secondaryColorHex: '#1e293b', spawnZoneId: 'metrovale_industrial' },
  { catalogId: 'sup_truck_container', name: 'JoBuilt Meridian Container Tractor-Trailer', manufacturer: 'JoBuilt Heavy', category: 'E_INDUSTRIAL', subCategory: 'Semi-Trucks', physicsDomain: 'industrial_heavy', drivetrain: 'RWD', price: 215000, topSpeedKmh: 118, massKg: 22400, enginePowerKw: 510, seatCount: 2, attachmentType: 'tow_winch', primaryColorHex: '#2563eb', secondaryColorHex: '#cbd5e1', spawnZoneId: 'metrovale_industrial' },

  // Extra Emergency, Industrial & Off-Road (Phase 65)
  { catalogId: 'sup_em_police_van', name: 'VBMP Tactical Response Van', manufacturer: 'Brute Municipal', category: 'F_ROAD_CARS', subCategory: 'Police Vehicles', physicsDomain: 'road_4wheel', drivetrain: 'AWD', price: 86000, topSpeedKmh: 182, massKg: 3800, enginePowerKw: 265, seatCount: 8, primaryColorHex: '#1e293b', secondaryColorHex: '#38bdf8', spawnZoneId: 'vice_bay_central' },
  { catalogId: 'sup_em_command', name: 'Vice Bay Emergency Command Rig', manufacturer: 'MTL Emergency', category: 'E_INDUSTRIAL', subCategory: 'Fire Engines', physicsDomain: 'industrial_heavy', drivetrain: 'AWD', price: 295000, topSpeedKmh: 132, massKg: 14200, enginePowerKw: 390, seatCount: 6, primaryColorHex: '#dc2626', secondaryColorHex: '#facc15', spawnZoneId: 'vice_bay_central' },
  { catalogId: 'sup_ind_grader', name: 'HVY TerraLevel Motor Grader 160', manufacturer: 'HVY Industries', category: 'E_INDUSTRIAL', subCategory: 'Motor Graders', physicsDomain: 'industrial_heavy', drivetrain: 'AWD', price: 245000, topSpeedKmh: 46, massKg: 17500, enginePowerKw: 230, seatCount: 1, attachmentType: 'bucket', primaryColorHex: '#eab308', secondaryColorHex: '#1e293b', spawnZoneId: 'eastern_frontier' },
  { catalogId: 'sup_ind_telehandler', name: 'HVY ReachPro 45T Telehandler', manufacturer: 'HVY Industries', category: 'E_INDUSTRIAL', subCategory: 'Telehandlers', physicsDomain: 'industrial_heavy', drivetrain: 'AWD', price: 118000, topSpeedKmh: 42, massKg: 11200, enginePowerKw: 135, seatCount: 1, attachmentType: 'forklift_tines', primaryColorHex: '#f97316', secondaryColorHex: '#0f172a', spawnZoneId: 'metrovale_industrial' },
  { catalogId: 'sup_ind_concrete_pump', name: 'MTL BoomPump 42M Concrete Truck', manufacturer: 'MTL Heavy', category: 'E_INDUSTRIAL', subCategory: 'Concrete Pumps', physicsDomain: 'industrial_heavy', drivetrain: 'RWD', price: 285000, topSpeedKmh: 96, massKg: 26500, enginePowerKw: 365, seatCount: 2, attachmentType: 'crane_boom', primaryColorHex: '#0284c7', secondaryColorHex: '#f8fafc', spawnZoneId: 'metrovale_industrial' },
  { catalogId: 'sup_offroad_utv', name: 'Canis TrailSide 1000 UTV', manufacturer: 'Canis Off-Road', category: 'D_RECREATIONAL', subCategory: 'UTVs', physicsDomain: 'road_4wheel', drivetrain: 'AWD', price: 24500, topSpeedKmh: 128, massKg: 740, enginePowerKw: 88, seatCount: 4, primaryColorHex: '#65a30d', secondaryColorHex: '#1e293b', spawnZoneId: 'northpoint_forests' },

  // Extra Marine (Phase 66)
  { catalogId: 'sup_mar_fishing', name: 'HarbourLine SeaCatch 44 Fishing Trawler', manufacturer: 'HarbourLine Vessels', category: 'B_WATER', subCategory: 'Fishing Boats', physicsDomain: 'water_surface', drivetrain: 'MARINE_PROP', price: 265000, topSpeedKmh: 36, massKg: 18500, enginePowerKw: 480, seatCount: 6, primaryColorHex: '#f8fafc', secondaryColorHex: '#0284c7', spawnZoneId: 'vice_bay_coast' },
  { catalogId: 'sup_mar_houseboat', name: 'Lakewood Driftwood 52 Houseboat', manufacturer: 'Windward Craft', category: 'B_WATER', subCategory: 'Houseboats', physicsDomain: 'water_surface', drivetrain: 'MARINE_PROP', price: 310000, topSpeedKmh: 24, massKg: 22000, enginePowerKw: 220, seatCount: 10, primaryColorHex: '#d97706', secondaryColorHex: '#f8fafc', spawnZoneId: 'lakewood_region' },
  { catalogId: 'sup_mar_cruise', name: 'Aethelgard Starlight Cruise Liner', manufacturer: 'Azure Yachting', category: 'B_WATER', subCategory: 'Cruise Ships', physicsDomain: 'water_surface', drivetrain: 'MARINE_PROP', price: 18500000, topSpeedKmh: 42, massKg: 620000, enginePowerKw: 24000, seatCount: 320, primaryColorHex: '#f8fafc', secondaryColorHex: '#1e3a8a', spawnZoneId: 'vice_bay_coast' },
  { catalogId: 'sup_mar_tanker', name: 'Metrovale Meridian Energy Tanker', manufacturer: 'HarbourLine Vessels', category: 'B_WATER', subCategory: 'Tanker Ships', physicsDomain: 'water_surface', drivetrain: 'MARINE_PROP', price: 9200000, topSpeedKmh: 29, massKg: 540000, enginePowerKw: 16500, seatCount: 18, primaryColorHex: '#7f1d1d', secondaryColorHex: '#0f172a', spawnZoneId: 'metrovale_industrial' },
  { catalogId: 'sup_mar_car_carrier', name: 'HarbourLine RoRo Car-Carrier', manufacturer: 'HarbourLine Vessels', category: 'B_WATER', subCategory: 'Car-Carrier Ships', physicsDomain: 'water_surface', drivetrain: 'MARINE_PROP', price: 8400000, topSpeedKmh: 35, massKg: 480000, enginePowerKw: 14200, seatCount: 16, primaryColorHex: '#2563eb', secondaryColorHex: '#f8fafc', spawnZoneId: 'metrovale_industrial' },
  { catalogId: 'sup_mar_research', name: 'Nautilus Oceanus Research Vessel', manufacturer: 'Nautilus Subsea', category: 'B_WATER', subCategory: 'Research Vessels', physicsDomain: 'water_surface', drivetrain: 'MARINE_PROP', price: 4200000, topSpeedKmh: 32, massKg: 145000, enginePowerKw: 4800, seatCount: 22, attachmentType: 'crane_boom', primaryColorHex: '#e2e8f0', secondaryColorHex: '#f97316', spawnZoneId: 'vice_bay_coast' },
  { catalogId: 'sup_mar_dredger', name: 'HVY HarbourClear Channel Dredger', manufacturer: 'HVY Marine', category: 'B_WATER', subCategory: 'Dredgers', physicsDomain: 'water_surface', drivetrain: 'MARINE_PROP', price: 3400000, topSpeedKmh: 22, massKg: 210000, enginePowerKw: 5400, seatCount: 8, attachmentType: 'crane_boom', primaryColorHex: '#eab308', secondaryColorHex: '#475569', spawnZoneId: 'metrovale_industrial' },

  // Extra Aviation (Phase 67)
  { catalogId: 'sup_air_widebody', name: 'Stratos 960 Long-Haul Wide-Body', manufacturer: 'Vanguard Aerospace', category: 'A_AIRCRAFT', subCategory: 'Wide-Body Airliners', physicsDomain: 'aircraft', drivetrain: 'JET_TURBINE', price: 11200000, topSpeedKmh: 940, massKg: 142000, enginePowerKw: 26000, seatCount: 280, primaryColorHex: '#f8fafc', secondaryColorHex: '#1d4ed8', spawnZoneId: 'metrovale_business' },
  { catalogId: 'sup_air_mid_bizjet', name: 'Celestia Meridian Midsize Business Jet', manufacturer: 'Celestia Aero', category: 'A_AIRCRAFT', subCategory: 'Business Jets', physicsDomain: 'aircraft', drivetrain: 'JET_TURBINE', price: 2450000, topSpeedKmh: 845, massKg: 11400, enginePowerKw: 3200, seatCount: 9, primaryColorHex: '#cbd5e1', secondaryColorHex: '#0284c7', spawnZoneId: 'metrovale_business' },
  { catalogId: 'sup_air_glider', name: 'Aether Thermal Sailplane Glider', manufacturer: 'Aether Dynamics', category: 'A_AIRCRAFT', subCategory: 'Gliders', physicsDomain: 'aircraft', drivetrain: 'JET_TURBINE', price: 125000, topSpeedKmh: 220, massKg: 340, enginePowerKw: 0, seatCount: 1, primaryColorHex: '#f8fafc', secondaryColorHex: '#38bdf8', spawnZoneId: 'northpoint_mountains' },
  { catalogId: 'sup_air_police_heli', name: 'VBMP AirWatch Patrol Helicopter', manufacturer: 'Kestrel Rotorcraft', category: 'A_AIRCRAFT', subCategory: 'Police Helicopters', physicsDomain: 'aircraft', drivetrain: 'ROTOR', price: 1480000, topSpeedKmh: 286, massKg: 3400, enginePowerKw: 1150, seatCount: 5, primaryColorHex: '#1e3a8a', secondaryColorHex: '#f8fafc', spawnZoneId: 'vice_bay_central' },
  { catalogId: 'sup_air_prop_sport', name: 'Aether Skylark 180 Trainer Prop', manufacturer: 'Aether Dynamics', category: 'A_AIRCRAFT', subCategory: 'Light Prop Aircraft', physicsDomain: 'aircraft', drivetrain: 'JET_TURBINE', price: 195000, topSpeedKmh: 260, massKg: 1120, enginePowerKw: 185, seatCount: 4, primaryColorHex: '#e2e8f0', secondaryColorHex: '#dc2626', spawnZoneId: 'eastern_frontier' },
];

export const UNIFIED_VEHICLE_REGISTRY: UnifiedVehicleAssetRecord[] = [
  ...VEHICLE_CATALOG.map((v, i) =>
    buildRegistryEntry(i + 1, 'catalog_212', {
      catalogId: v.id,
      name: v.name.trim(),
      manufacturer: v.manufacturer,
      category: v.category,
      subCategory: v.subCategory,
      physicsDomain: v.physicsDomain,
      drivetrain: v.drivetrain,
      price: v.price,
      topSpeedKmh: v.topSpeedKmh,
      massKg: v.massKg,
      enginePowerKw: v.enginePowerKw,
      seatCount: v.seatCount,
      isElectric: v.isElectric,
      canLandOnWater: v.canLandOnWater,
      maxSubmergeDepthMeters: v.maxSubmergeDepthMeters,
      attachmentType: v.attachmentType,
      primaryColorHex: v.primaryColorHex,
      secondaryColorHex: v.secondaryColorHex,
      spawnZoneId: v.spawnZoneId,
    })
  ),
  ...PHASE_61_SUPPLEMENT_SPECS.map((v, i) =>
    buildRegistryEntry(VEHICLE_CATALOG.length + i + 1, 'phase61_supplement', v)
  ),
];

const REGISTRY_BY_ID = new Map<string, UnifiedVehicleAssetRecord>();
const REGISTRY_BY_CATALOG_ID = new Map<string, UnifiedVehicleAssetRecord>();
for (const rec of UNIFIED_VEHICLE_REGISTRY) {
  REGISTRY_BY_ID.set(rec.registryId, rec);
  REGISTRY_BY_CATALOG_ID.set(rec.catalogId, rec);
}

export function getUnifiedVehicleRecord(idOrCatalogId: string): UnifiedVehicleAssetRecord {
  return (
    REGISTRY_BY_ID.get(idOrCatalogId) ??
    REGISTRY_BY_CATALOG_ID.get(idOrCatalogId) ??
    UNIFIED_VEHICLE_REGISTRY.find((v) => v.name.toLowerCase() === idOrCatalogId.toLowerCase()) ??
    UNIFIED_VEHICLE_REGISTRY[0]
  );
}

export function getVehiclesByCategoryGroup(group: VehicleCategoryGroup): UnifiedVehicleAssetRecord[] {
  return UNIFIED_VEHICLE_REGISTRY.filter((v) => v.categoryGroup === group);
}

export function getVehicleSpawnsForFacility(
  facility: VehicleSpawnFacility,
  zoneId?: IslandZoneId
): UnifiedVehicleAssetRecord[] {
  return UNIFIED_VEHICLE_REGISTRY.filter(
    (v) =>
      v.spawnFacilities.includes(facility) &&
      (zoneId === undefined || v.spawnZoneId === zoneId)
  );
}

export function selectVehicleLodTier(distanceMeters: number): VehicleLodTier {
  if (distanceMeters <= 48) return 'LOD0_FULL';
  if (distanceMeters <= 150) return 'LOD1_MID';
  if (distanceMeters <= 420) return 'LOD2_LOW';
  return 'CULLED';
}

export function inferArchetypeFromPlayableSpec(
  category: string,
  name?: string
): VehicleSilhouetteArchetype {
  const c = category.toLowerCase();
  const n = (name ?? '').toLowerCase();
  if (n.includes('hyper')) return 'hypercar';
  if (c.includes('supercar') || c.includes('hyper-gt')) return 'supercar';
  if (c.includes('sports')) return 'sports_car';
  if (c.includes('muscle')) return 'muscle_car';
  if (c.includes('luxury')) return 'luxury_sedan';
  if (c.includes('taxi')) return 'taxi';
  if (c.includes('bus')) return 'city_bus';
  if (c.includes('delivery')) return 'box_truck';
  if (c.includes('heavy') || c === 'truck') return 'semi_tractor';
  if (c.includes('van')) return 'van_cargo';
  if (c.includes('pickup')) return 'pickup';
  if (c.includes('off-road')) return 'offroad_4x4';
  if (c.includes('tactical suv') || c.includes('suv')) return 'suv';
  if (c.includes('motorcycle')) return 'sport_motorcycle';
  if (c.includes('emergency')) return 'police_car';
  if (c.includes('boat')) return 'speedboat';
  return 'sedan';
}

/**
 * Shared Geometry, PBR Material, and Canvas Texture cache for Phase 61 vehicle assets.
 * Avoids duplicate GPU buffer allocations across rigs, showrooms, and traffic fleets.
 */
export class SharedVehicleAssetCache {
  private readonly geometries = new Map<string, THREE.BufferGeometry>();
  private readonly materials = new Map<string, THREE.Material>();
  private readonly textures = new Map<string, THREE.Texture>();

  public getOrCreateGeometry(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let g = this.geometries.get(key);
    if (!g) {
      g = factory();
      this.geometries.set(key, g);
    }
    return g;
  }

  public getOrCreateMaterial<T extends THREE.Material>(key: string, factory: () => T): T {
    let m = this.materials.get(key);
    if (!m) {
      m = factory();
      this.materials.set(key, m);
    }
    return m as T;
  }

  public getOrCreateTexture(key: string, factory: () => THREE.Texture): THREE.Texture {
    let t = this.textures.get(key);
    if (!t) {
      t = factory();
      this.textures.set(key, t);
    }
    return t;
  }

  public getStats() {
    return {
      cachedGeometries: this.geometries.size,
      cachedMaterials: this.materials.size,
      cachedTextures: this.textures.size,
    };
  }

  public disposeAll(): void {
    for (const g of this.geometries.values()) g.dispose();
    for (const m of this.materials.values()) m.dispose();
    for (const t of this.textures.values()) t.dispose();
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
  }
}

export const sharedVehicleAssetCache = new SharedVehicleAssetCache();

/**
 * Builds a low-overhead instanced batch for distant traffic or parked vehicle clusters.
 */
export function createInstancedVehicleBatch(
  count: number,
  dimensions: VehicleDimensionsM,
  colorHex: string | number
): THREE.InstancedMesh {
  const key = `inst_box_${dimensions.lengthM.toFixed(1)}_${dimensions.widthM.toFixed(1)}_${dimensions.heightM.toFixed(1)}`;
  const geo = sharedVehicleAssetCache.getOrCreateGeometry(key, () => {
    const g = new THREE.BoxGeometry(dimensions.widthM, dimensions.heightM * 0.85, dimensions.lengthM);
    g.translate(0, dimensions.heightM * 0.5, 0);
    return g;
  });
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.36,
    metalness: 0.55,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
  mesh.name = 'instanced_vehicle_batch';
  mesh.frustumCulled = true;
  return mesh;
}

export interface Phase61RegistryAudit {
  totalVehicles: number;
  baseCatalogCount: number;
  supplementCount: number;
  uniqueIdsCount: number;
  hasDuplicateIds: boolean;
  categoryGroupCounts: Record<VehicleCategoryGroup, number>;
  uniqueArchetypesCount: number;
  allHavePositiveDimensions: boolean;
  allHaveFictionalBranding: boolean;
  allHaveGltfSchema: boolean;
  allHaveAnimationPivots: boolean;
  cacheStats: { cachedGeometries: number; cachedMaterials: number; cachedTextures: number };
}

export function auditPhase61VehicleRegistry(): Phase61RegistryAudit {
  const ids = new Set<string>();
  const archetypes = new Set<string>();
  const counts: Record<VehicleCategoryGroup, number> = {
    road_car: 0,
    two_wheeler: 0,
    transit_commercial: 0,
    emergency: 0,
    industrial_offroad: 0,
    marine: 0,
    aviation: 0,
    rail: 0,
    recreational: 0,
  };
  let allDims = true;
  let allBrand = true;
  let allGltf = true;
  let allPivots = true;

  for (const v of UNIFIED_VEHICLE_REGISTRY) {
    ids.add(v.registryId);
    archetypes.add(v.archetype);
    counts[v.categoryGroup]++;
    if (v.dimensions.lengthM <= 0 || v.dimensions.widthM <= 0 || v.dimensions.heightM <= 0) allDims = false;
    if (!v.fictionalBrand || v.fictionalBrand.trim().length < 2) allBrand = false;
    if (!v.gltfSchema.rootNode || !v.lodRefs.high || !v.lodRefs.low) allGltf = false;
    if (v.animationPivots.length === 0) allPivots = false;
  }

  return {
    totalVehicles: UNIFIED_VEHICLE_REGISTRY.length,
    baseCatalogCount: VEHICLE_CATALOG.length,
    supplementCount: PHASE_61_SUPPLEMENT_SPECS.length,
    uniqueIdsCount: ids.size,
    hasDuplicateIds: ids.size !== UNIFIED_VEHICLE_REGISTRY.length,
    categoryGroupCounts: counts,
    uniqueArchetypesCount: archetypes.size,
    allHavePositiveDimensions: allDims,
    allHaveFictionalBranding: allBrand,
    allHaveGltfSchema: allGltf,
    allHaveAnimationPivots: allPivots,
    cacheStats: sharedVehicleAssetCache.getStats(),
  };
}
