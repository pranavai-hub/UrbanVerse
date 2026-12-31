import * as THREE from 'three';
import {
  BrakeLightGlowAssembly,
  computeBrakeLightState,
} from '../world/emissiveGlowSystem';
import { createCivilianTrafficCar } from '../vehicles/vehicleModel';
import { DynamicObstacleCollider, groundHeightAt } from '../physics/collision';
import { VEHICLE_PBR_ROUGHNESS } from '../world/pbrMaterialSystem';
import {
  STAGE4_CAR_PAINT_COLORS,
  STAGE4_SIGNAL_CYCLE_SEC,
  computeStage4SignalPhase,
  createStage4AmbulanceMesh,
  createStage4AutoRickshawMesh,
  createStage4BicycleWithRider,
  createStage4BusMesh,
  createStage4DeliveryVanMesh,
  createStage4FireEngineMesh,
  createStage4ScooterWithRider,
  createStage4TruckMesh,
  updateVehicleWheelsAndSteer,
} from '../vehicles/stage4Vehicles';

export type TrafficVehicleClass =
  | 'car'
  | 'bus'
  | 'taxi'
  | 'delivery_van'
  | 'motorcycle'
  | 'auto_rickshaw'
  | 'bicycle'
  | 'scooter'
  | 'municipal_service'
  | 'emergency_response';

export type EmergencyUnitSubtype = 'police' | 'ambulance' | 'fire_engine';

export interface TrafficCarActor {
  id: string;
  vehicleClass: TrafficVehicleClass;
  emergencySubtype?: EmergencyUnitSubtype;
  label: string;
  mesh: THREE.Group;
  laneX: number;
  baseLaneX?: number;
  dirZ: number; // +1 south, -1 north
  baseSpeed: number;
  currentSpeed: number;
  z: number;
  minZ?: number;
  maxZ?: number;
  isTransitBus?: boolean;
  isEmergencyPriority?: boolean;
  isActivelyDispatched?: boolean;
  isOvertaking?: boolean;
  yieldedToEmergency?: boolean;
  stopTimer?: number;
  stoppedAtRedLight?: boolean;
  queuedBehindVehicle?: boolean;
}

interface PedestrianActor {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  sidewalkX: number;
  dirZ: number;
  speed: number;
  z: number;
  phase: number;
}

export type SignalPhase = 'green' | 'amber' | 'red';

/**
 * Returns traffic density/flow multiplier by hour of day (peak rush hours vs. calm nighttime).
 */
export function getTrafficDensityMultiplier(hourOfDay: number): {
  densityFactor: number;
  speedFactor: number;
  periodLabel: string;
} {
  const h = ((hourOfDay % 24) + 24) % 24;
  if ((h >= 7 && h < 10) || (h >= 16.5 && h < 19.5)) {
    return { densityFactor: 1.0, speedFactor: 0.92, periodLabel: 'Peak Commute Flow' };
  }
  if (h >= 10 && h < 16.5) {
    return { densityFactor: 0.88, speedFactor: 1.0, periodLabel: 'Daytime Commercial Flow' };
  }
  if (h >= 19.5 && h < 23) {
    return { densityFactor: 0.72, speedFactor: 1.05, periodLabel: 'Evening Promenade Flow' };
  }
  return { densityFactor: 0.45, speedFactor: 1.12, periodLabel: 'Late-Night Low Density' };
}

/**
 * Creates a composite multi-part PBR Vice Bay Coastal Transit Bus (Route 101).
 */
function createCoastalTransitBus(): THREE.Group {
  return createStage4BusMesh();
}

/**
 * Creates a Vice Bay Yellow Cab Taxi with roof beacon.
 */
function createViceBayYellowTaxi(): THREE.Group {
  const taxi = createCivilianTrafficCar(0xfacc15);
  const signMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.75,
  });
  const checkerMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
  const roofSign = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.32), signMat);
  roofSign.position.set(0, 1.56, -0.1);
  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 3.6), checkerMat);
  sideStripe.position.set(0, 0.72, 0);
  taxi.add(roofSign, sideStripe);
  return taxi;
}

/**
 * Creates a Pony Express Commercial Delivery Van.
 */
function createPonyDeliveryVan(): THREE.Group {
  return createStage4DeliveryVanMesh();
}

/**
 * Creates a Streetfighter Motorcycle and Rider.
 */
function createStreetfighterMotorcycle(): THREE.Group {
  const bike = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const riderMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: VEHICLE_PBR_ROUGHNESS.leather });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.7 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 1.75), frameMat);
  chassis.position.set(0, 0.62, 0);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.18, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const frontWheel = new THREE.Mesh(wheelGeo, tireMat);
  frontWheel.position.set(0, 0.34, 0.75);
  const rearWheel = new THREE.Mesh(wheelGeo, tireMat);
  rearWheel.position.set(0, 0.34, -0.75);

  const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.28), riderMat);
  riderTorso.position.set(0, 1.15, -0.08);
  riderTorso.rotation.x = 0.28;

  const riderHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), helmetMat);
  riderHelmet.position.set(0, 1.54, 0.08);

  bike.add(chassis, frontWheel, rearWheel, riderTorso, riderHelmet);
  return bike;
}

/**
 * Creates a Vice Bay Municipal Sanitation & Road Maintenance Service Truck.
 */
function createMunicipalSanitationTruck(): THREE.Group {
  return createStage4TruckMesh();
}

/**
 * Creates a Vice Bay General Hospital EMS Ambulance with roof emergency beacons.
 */
function createEmergencyAmbulance(): THREE.Group {
  return createStage4AmbulanceMesh();
}

/**
 * Creates a Vice Bay Fire Station #1 Heavy Pumper & Ladder Fire Engine.
 */
function createEmergencyFireEngine(): THREE.Group {
  return createStage4FireEngineMesh();
}

export class LivingCityManager {
  private trafficCars: TrafficCarActor[] = [];
  private pedestrians: PedestrianActor[] = [];
  public nsGreenLight = true;
  public nsSignalState: SignalPhase = 'green';
  public ewSignalState: SignalPhase = 'red';
  public emergencyPreemptionActive = false;
  private signalTimer = 0;

  constructor(scene: THREE.Scene) {
    // 1. Spawn Multi-Class Urban Traffic Fleet along Ocean Drive (Cars, Route 101 Bus, Yellow Cab Taxi, Delivery Van, Motorcycle, Municipal Service Truck, Police, Ambulance, Fire Engine)
    const fleetConfigs: {
      id: string;
      vehicleClass: TrafficVehicleClass;
      emergencySubtype?: EmergencyUnitSubtype;
      label: string;
      laneX: number;
      dirZ: number;
      startZ: number;
      minZ?: number;
      maxZ?: number;
      color: number;
      speed: number;
      isTransitBus?: boolean;
    }[] = [
      {
        id: 'veh_civilian_sedan_1',
        vehicleClass: 'car',
        label: 'Ocean Drive Executive Sedan',
        laneX: -3.6,
        dirZ: 1,
        startZ: -74,
        minZ: -116,
        maxZ: 164,
        color: 0x38bdf8,
        speed: 11.5,
      },
      {
        id: 'veh_vice_bay_taxi_1',
        vehicleClass: 'taxi',
        label: 'Vice Bay Yellow Cab #402',
        laneX: -3.6,
        dirZ: 1,
        startZ: -26,
        minZ: -116,
        maxZ: 164,
        color: 0xfacc15,
        speed: 10.8,
      },
      {
        id: 'veh_pony_delivery_van_1',
        vehicleClass: 'delivery_van',
        label: 'Coral Galleria Express Delivery Van',
        laneX: -3.6,
        dirZ: 1,
        startZ: 34,
        minZ: -116,
        maxZ: 164,
        color: 0xe2e8f0,
        speed: 9.8,
      },
      {
        id: 'veh_route_101_bus',
        vehicleClass: 'bus',
        label: 'Vice Bay Coastal Transit Route 101 Bus',
        laneX: 4.1,
        dirZ: -1,
        startZ: 42,
        minZ: -116,
        maxZ: 164,
        color: 0x0284c7,
        speed: 8.8,
        isTransitBus: true,
      },
      {
        id: 'veh_route_102_bus',
        vehicleClass: 'bus',
        label: 'Vice Bay Civic & Harbour Route 102 Bus',
        laneX: -4.1,
        dirZ: 1,
        startZ: 82,
        minZ: -116,
        maxZ: 164,
        color: 0x0284c7,
        speed: 8.6,
        isTransitBus: true,
      },
      {
        id: 'veh_streetfighter_moto_1',
        vehicleClass: 'motorcycle',
        label: 'Pegassi Streetfighter 800 Motorcycle',
        laneX: 3.4,
        dirZ: -1,
        startZ: 78,
        minZ: -116,
        maxZ: 164,
        color: 0xef4444,
        speed: 13.0,
      },
      {
        id: 'veh_municipal_service_1',
        vehicleClass: 'municipal_service',
        label: 'Vice Bay Municipal Road & Waste Service Unit #07',
        laneX: 3.8,
        dirZ: -1,
        startZ: -32,
        minZ: -116,
        maxZ: 164,
        color: 0x16a34a,
        speed: 8.4,
      },
      {
        id: 'veh_civilian_coupe_2',
        vehicleClass: 'car',
        label: 'Solstice Coastal Coupe',
        laneX: 3.6,
        dirZ: -1,
        startZ: -72,
        minZ: -116,
        maxZ: 164,
        color: 0xa855f7,
        speed: 11.4,
      },
      {
        id: 'veh_emergency_patrol_1',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Vice Bay Metro Police Priority Unit #11',
        laneX: -2.2,
        dirZ: 1,
        startZ: -54,
        minZ: -116,
        maxZ: 164,
        color: 0x0f172a,
        speed: 14.2,
      },
      {
        id: 'veh_emergency_ambulance_1',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Vice Bay General Hospital Medic-12 Ambulance',
        laneX: 2.3,
        dirZ: -1,
        startZ: -12,
        minZ: -116,
        maxZ: 164,
        color: 0xf8fafc,
        speed: 13.6,
      },
      {
        id: 'veh_emergency_fire_1',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'fire_engine',
        label: 'Vice Bay Fire Station #1 Heavy Pumper Engine-1',
        laneX: -2.4,
        dirZ: 1,
        startZ: 64,
        minZ: -116,
        maxZ: 164,
        color: 0xb91c1c,
        speed: 12.6,
      },
      // Multi-arterial traffic along West Coastal Route 1 (X = -63 / -57) & Coastal Promenade Ave (X = 39.2 / 41.8)
      {
        id: 'veh_route1_sedan_south',
        vehicleClass: 'car',
        label: 'West Route 1 Tech District Cruiser',
        laneX: -62.8,
        dirZ: 1,
        startZ: -18,
        minZ: -108,
        maxZ: 162,
        color: 0x64748b,
        speed: 12.2,
      },
      {
        id: 'veh_route1_van_north',
        vehicleClass: 'delivery_van',
        label: 'Tech Hub & Coral Galleria Freight Van',
        laneX: -57.2,
        dirZ: -1,
        startZ: 112,
        minZ: -108,
        maxZ: 162,
        color: 0xe2e8f0,
        speed: 9.6,
      },
      {
        id: 'veh_route1_taxi_north',
        vehicleClass: 'taxi',
        label: 'Vice Bay Yellow Cab #518',
        laneX: -57.2,
        dirZ: -1,
        startZ: 28,
        minZ: -108,
        maxZ: 162,
        color: 0xfacc15,
        speed: 11.2,
      },
      {
        id: 'veh_coastal_ave_coupe_south',
        vehicleClass: 'car',
        label: 'Harbour Quay Promenade Roadster',
        laneX: 39.2,
        dirZ: 1,
        startZ: 16,
        minZ: -78,
        maxZ: 152,
        color: 0x0ea5e9,
        speed: 10.6,
      },
      {
        id: 'veh_coastal_ave_moto_north',
        vehicleClass: 'motorcycle',
        label: 'Waterfront Courier Motorcycle',
        laneX: 41.8,
        dirZ: -1,
        startZ: 118,
        minZ: -78,
        maxZ: 152,
        color: 0xef4444,
        speed: 12.4,
      },
      // === PHASE 12: METROVALE CITY METROPOLITAN TRAFFIC FLEET (Around X = -2400, Z = -5400) ===
      {
        id: 'veh_mv_sedan_1',
        vehicleClass: 'car',
        label: 'Sovereign Financial Executive Sedan',
        laneX: -2404.2,
        dirZ: 1,
        startZ: -5470,
        minZ: -5595,
        maxZ: -5195,
        color: 0x1e3a8a,
        speed: 11.8,
      },
      {
        id: 'veh_mv_taxi_1',
        vehicleClass: 'taxi',
        label: 'Metrovale Yellow Cab #804',
        laneX: -2404.2,
        dirZ: 1,
        startZ: -5350,
        minZ: -5595,
        maxZ: -5195,
        color: 0xfacc15,
        speed: 11.0,
      },
      {
        id: 'veh_mv_route_201_bus',
        vehicleClass: 'bus',
        label: 'Metrovale Metropolitan Transit Route 201 Bus',
        laneX: -2395.6,
        dirZ: -1,
        startZ: -5240,
        minZ: -5595,
        maxZ: -5195,
        color: 0x0284c7,
        speed: 8.8,
        isTransitBus: true,
      },
      {
        id: 'veh_mv_delivery_van_1',
        vehicleClass: 'delivery_van',
        label: 'Metrovale Grand Galleria Logistics Van',
        laneX: -2513.6,
        dirZ: 1,
        startZ: -5450,
        minZ: -5585,
        maxZ: -5205,
        color: 0xe2e8f0,
        speed: 9.8,
      },
      {
        id: 'veh_mv_moto_1',
        vehicleClass: 'motorcycle',
        label: 'Quantum Innovation Courier Motorcycle',
        laneX: -2506.4,
        dirZ: -1,
        startZ: -5280,
        minZ: -5585,
        maxZ: -5205,
        color: 0xef4444,
        speed: 13.2,
      },
      {
        id: 'veh_mv_police_1',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Metrovale Police Department Cruiser #24',
        laneX: -2395.8,
        dirZ: -1,
        startZ: -5275,
        minZ: -5595,
        maxZ: -5195,
        color: 0x0f172a,
        speed: 14.0,
      },
      {
        id: 'veh_mv_ambulance_1',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Metrovale Regional Medical Trauma Medic-4',
        laneX: -2404.0,
        dirZ: 1,
        startZ: -5275,
        minZ: -5595,
        maxZ: -5195,
        color: 0xf8fafc,
        speed: 13.5,
      },
      {
        id: 'veh_mv_east_coupe_1',
        vehicleClass: 'car',
        label: 'Sovereign Marina Executive Coupe',
        laneX: -2293.6,
        dirZ: 1,
        startZ: -5380,
        minZ: -5585,
        maxZ: -5205,
        color: 0x0ea5e9,
        speed: 11.4,
      },
      // === PHASE 13: SUNRIDGE HILLS SUBURBAN & RESIDENTIAL TRAFFIC FLEET (Around X = -13600, Z = 5400) ===
      {
        id: 'veh_sr_family_suv',
        vehicleClass: 'car',
        label: 'Sunridge Maple Terrace Family SUV',
        laneX: -13603.4,
        dirZ: 1,
        startZ: 5295,
        minZ: 5185,
        maxZ: 5615,
        color: 0x0284c7,
        speed: 9.8,
      },
      {
        id: 'veh_sr_sedan',
        vehicleClass: 'car',
        label: 'Solaris Villa Commuter Sedan',
        laneX: -13596.6,
        dirZ: -1,
        startZ: 5475,
        minZ: 5185,
        maxZ: 5615,
        color: 0x475569,
        speed: 10.4,
      },
      {
        id: 'veh_sr_school_bus',
        vehicleClass: 'bus',
        label: 'Sunridge Valley High School & Academy Yellow Bus',
        laneX: -13668.2,
        dirZ: 1,
        startZ: 5340,
        minZ: 5195,
        maxZ: 5605,
        color: 0xfacc15,
        speed: 8.2,
      },
      {
        id: 'veh_sr_route_301_bus',
        vehicleClass: 'bus',
        label: 'Sunridge Hills Suburban Loop Route 301 Bus',
        laneX: -13596.2,
        dirZ: -1,
        startZ: 5510,
        minZ: 5185,
        maxZ: 5615,
        color: 0x16a34a,
        speed: 8.5,
        isTransitBus: true,
      },
      {
        id: 'veh_sr_taxi',
        vehicleClass: 'taxi',
        label: 'Sunridge Hillside Cab #309',
        laneX: -13603.4,
        dirZ: 1,
        startZ: 5430,
        minZ: 5185,
        maxZ: 5615,
        color: 0xfacc15,
        speed: 10.2,
      },
      {
        id: 'veh_sr_delivery_van',
        vehicleClass: 'delivery_van',
        label: 'Sunridge Village Market Home Delivery Van',
        laneX: -13513.2,
        dirZ: 1,
        startZ: 5310,
        minZ: 5195,
        maxZ: 5605,
        color: 0xe2e8f0,
        speed: 9.2,
      },
      {
        id: 'veh_sr_garbage_truck',
        vehicleClass: 'municipal_service',
        label: 'Sunridge Municipal Sanitation & Recycling Truck #03',
        laneX: -13661.8,
        dirZ: -1,
        startZ: 5490,
        minZ: 5195,
        maxZ: 5605,
        color: 0x15803d,
        speed: 7.6,
      },
      {
        id: 'veh_sr_motorcycle',
        vehicleClass: 'motorcycle',
        label: 'Crestview Ridge Touring Motorcycle',
        laneX: -13506.8,
        dirZ: -1,
        startZ: 5460,
        minZ: 5195,
        maxZ: 5605,
        color: 0xef4444,
        speed: 11.8,
      },
      {
        id: 'veh_sr_bicycle_courier',
        vehicleClass: 'motorcycle',
        label: 'Sunridge Park & Green-Lane E-Bike Rider',
        laneX: -13594.2,
        dirZ: -1,
        startZ: 5365,
        minZ: 5185,
        maxZ: 5615,
        color: 0x22c55e,
        speed: 6.8,
      },
      {
        id: 'veh_sr_clinic_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Sunridge Community Clinic Medic-3 Ambulance',
        laneX: -13668.0,
        dirZ: 1,
        startZ: 5255,
        minZ: 5195,
        maxZ: 5605,
        color: 0xf8fafc,
        speed: 13.0,
      },
      // === PHASE 14: IRONRIDGE INDUSTRIAL ZONE FREIGHT & LOGISTICS TRAFFIC FLEET (Around X = -1100, Z = -3300) ===
      {
        id: 'veh_ir_heavy_freight_truck',
        vehicleClass: 'municipal_service',
        label: 'Meridian Heavy Freight Container Hauler #402',
        laneX: -1104.2,
        dirZ: 1,
        startZ: -3395,
        minZ: -3525,
        maxZ: -3075,
        color: 0xd97706,
        speed: 9.4,
      },
      {
        id: 'veh_ir_cargo_box_truck',
        vehicleClass: 'delivery_van',
        label: 'Atlas Bulk Distribution Cargo Box Truck #18',
        laneX: -1095.8,
        dirZ: -1,
        startZ: -3220,
        minZ: -3525,
        maxZ: -3075,
        color: 0xe2e8f0,
        speed: 10.2,
      },
      {
        id: 'veh_ir_warehouse_forklift',
        vehicleClass: 'car',
        label: 'Atlas Warehouse Yard Heavy Forklift Carrier #07',
        laneX: -981.2,
        dirZ: 1,
        startZ: -3280,
        minZ: -3515,
        maxZ: -3085,
        color: 0xf59e0b,
        speed: 6.4,
      },
      {
        id: 'veh_ir_delivery_van',
        vehicleClass: 'delivery_van',
        label: 'Precision Light Electronics Express Van #11',
        laneX: -988.8,
        dirZ: -1,
        startZ: -3170,
        minZ: -3515,
        maxZ: -3085,
        color: 0x0284c7,
        speed: 11.0,
      },
      {
        id: 'veh_ir_industrial_tractor',
        vehicleClass: 'municipal_service',
        label: 'Ironridge Steelworks Heavy Yard Tractor #04',
        laneX: -1214.2,
        dirZ: 1,
        startZ: -3430,
        minZ: -3515,
        maxZ: -3085,
        color: 0xea580c,
        speed: 7.8,
      },
      {
        id: 'veh_ir_construction_dump',
        vehicleClass: 'municipal_service',
        label: 'Titan Slag & Aggregate Heavy Dump Truck #22',
        laneX: -1205.8,
        dirZ: -1,
        startZ: -3160,
        minZ: -3515,
        maxZ: -3085,
        color: 0xb45309,
        speed: 8.6,
      },
      {
        id: 'veh_ir_maintenance_rig',
        vehicleClass: 'delivery_van',
        label: 'Ironridge High-Voltage & Machinery Service Rig #05',
        laneX: -1214.2,
        dirZ: 1,
        startZ: -3265,
        minZ: -3515,
        maxZ: -3085,
        color: 0x0ea5e9,
        speed: 9.8,
      },
      {
        id: 'veh_ir_hazmat_fire_engine',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'fire_engine',
        label: 'Ironridge Industrial Fire & Hazmat Response Unit #09',
        laneX: -1104.2,
        dirZ: 1,
        startZ: -3150,
        minZ: -3525,
        maxZ: -3075,
        color: 0xdc2626,
        speed: 13.4,
      },
      {
        id: 'veh_ir_route_401_bus',
        vehicleClass: 'bus',
        label: 'Ironridge Industrial Shift Shuttle Route 401 Bus',
        laneX: -1095.8,
        dirZ: -1,
        startZ: -3325,
        minZ: -3525,
        maxZ: -3075,
        color: 0xf59e0b,
        speed: 8.8,
        isTransitBus: true,
      },
      {
        id: 'veh_ir_security_patrol',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Ironridge Industrial Perimeter Security Patrol #02',
        laneX: -1095.8,
        dirZ: -1,
        startZ: -3445,
        minZ: -3525,
        maxZ: -3075,
        color: 0x1e293b,
        speed: 12.6,
      },
      // === PHASE 15: PARADISE BEACH COASTAL RESORT & MARINA TRAFFIC FLEET (Around X = -1550, Z = -7500) ===
      {
        id: 'veh_pb_route_501_bus',
        vehicleClass: 'bus',
        label: 'Paradise Beach Route 501 Coastal Resort Shuttle',
        laneX: -1546.2,
        dirZ: 1,
        startZ: -7610,
        minZ: -7720,
        maxZ: -7280,
        color: 0x0ea5e9,
        speed: 8.6,
        isTransitBus: true,
      },
      {
        id: 'veh_pb_coastal_taxi_1',
        vehicleClass: 'taxi',
        label: 'Paradise Resort Yellow Coastal Taxi #01',
        laneX: -1553.8,
        dirZ: -1,
        startZ: -7430,
        minZ: -7720,
        maxZ: -7280,
        color: 0xfacc15,
        speed: 11.4,
      },
      {
        id: 'veh_pb_coastal_taxi_2',
        vehicleClass: 'taxi',
        label: 'Marina & Hotel Express Taxi #02',
        laneX: -1546.2,
        dirZ: 1,
        startZ: -7355,
        minZ: -7720,
        maxZ: -7280,
        color: 0xfacc15,
        speed: 10.9,
      },
      {
        id: 'veh_pb_tourist_convertible',
        vehicleClass: 'car',
        label: 'Turquoise Coastal Touring Convertible',
        laneX: -1553.8,
        dirZ: -1,
        startZ: -7560,
        minZ: -7720,
        maxZ: -7280,
        color: 0x06b6d4,
        speed: 12.2,
      },
      {
        id: 'veh_pb_resort_sedan',
        vehicleClass: 'car',
        label: 'Aurelia Grand VIP Guest Chauffeur Sedan',
        laneX: -1656.4,
        dirZ: 1,
        startZ: -7640,
        minZ: -7720,
        maxZ: -7280,
        color: 0xf8fafc,
        speed: 11.8,
      },
      {
        id: 'veh_pb_coastal_scooter',
        vehicleClass: 'motorcycle',
        label: 'Oceanfront Boardwalk Coastal Scooter',
        laneX: -1663.6,
        dirZ: -1,
        startZ: -7470,
        minZ: -7720,
        maxZ: -7280,
        color: 0xf97316,
        speed: 13.0,
      },
      {
        id: 'veh_pb_seafood_delivery_van',
        vehicleClass: 'delivery_van',
        label: 'Blue Marlin Fresh Seafood Supply Van',
        laneX: -1546.2,
        dirZ: 1,
        startZ: -7520,
        minZ: -7720,
        maxZ: -7280,
        color: 0x38bdf8,
        speed: 9.8,
      },
      {
        id: 'veh_pb_resort_linen_van',
        vehicleClass: 'delivery_van',
        label: 'Coral Crest Resort Housekeeping Service Van',
        laneX: -1656.4,
        dirZ: 1,
        startZ: -7410,
        minZ: -7720,
        maxZ: -7280,
        color: 0xe2e8f0,
        speed: 9.4,
      },
      {
        id: 'veh_pb_coastal_sanitation',
        vehicleClass: 'municipal_service',
        label: 'Paradise Beach Eco-Clean & Recycling Service Truck',
        laneX: -1663.6,
        dirZ: -1,
        startZ: -7330,
        minZ: -7720,
        maxZ: -7280,
        color: 0x22c55e,
        speed: 8.2,
      },
      {
        id: 'veh_pb_lifeguard_patrol_suv',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Paradise Coastal Lifeguard & Beach Rescue Patrol #01',
        laneX: -1553.8,
        dirZ: -1,
        startZ: -7665,
        minZ: -7720,
        maxZ: -7280,
        color: 0xef4444,
        speed: 13.2,
      },
      // === PHASE 16: EVERGREEN FOREST ECO-SHUTTLE, RANGER & CAMPER TRAFFIC FLEET (Around X = -6400, Z = -7200) ===
      {
        id: 'veh_ef_route_601_bus',
        vehicleClass: 'bus',
        label: 'Evergreen Forest Route 601 Eco-Shuttle Bus',
        laneX: -6396.2,
        dirZ: 1,
        startZ: -7315,
        minZ: -7420,
        maxZ: -6980,
        color: 0x16a34a,
        speed: 8.4,
        isTransitBus: true,
      },
      {
        id: 'veh_ef_ranger_patrol_1',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Evergreen Forest Ranger Patrol 4x4 #01',
        laneX: -6403.8,
        dirZ: -1,
        startZ: -7140,
        minZ: -7420,
        maxZ: -6980,
        color: 0x166534,
        speed: 12.2,
      },
      {
        id: 'veh_ef_fire_watch_truck',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'fire_engine',
        label: 'Evergreen Wildland Fire Response Unit #01',
        laneX: -6506.2,
        dirZ: 1,
        startZ: -7355,
        minZ: -7420,
        maxZ: -6980,
        color: 0xdc2626,
        speed: 11.4,
      },
      {
        id: 'veh_ef_forestry_pickup_1',
        vehicleClass: 'municipal_service',
        label: 'Northern Forestry Trail Maintenance Truck',
        laneX: -6513.8,
        dirZ: -1,
        startZ: -7075,
        minZ: -7420,
        maxZ: -6980,
        color: 0xd97706,
        speed: 9.2,
      },
      {
        id: 'veh_ef_camper_van_1',
        vehicleClass: 'delivery_van',
        label: 'Timberline Overland Camper Van #01',
        laneX: -6396.2,
        dirZ: 1,
        startZ: -7210,
        minZ: -7420,
        maxZ: -6980,
        color: 0xfef3c7,
        speed: 9.8,
      },
      {
        id: 'veh_ef_camper_van_2',
        vehicleClass: 'delivery_van',
        label: 'Evergreen Cedar Glamping Camper Van #02',
        laneX: -6506.2,
        dirZ: 1,
        startZ: -7180,
        minZ: -7420,
        maxZ: -6980,
        color: 0x6ee7b7,
        speed: 9.5,
      },
      {
        id: 'veh_ef_visitor_suv_1',
        vehicleClass: 'car',
        label: 'Evergreen Trailhead Touring SUV',
        laneX: -6403.8,
        dirZ: -1,
        startZ: -7270,
        minZ: -7420,
        maxZ: -6980,
        color: 0x0f766e,
        speed: 11.2,
      },
      {
        id: 'veh_ef_research_van',
        vehicleClass: 'delivery_van',
        label: 'Forest Ecology Field Telemetry Van',
        laneX: -6513.8,
        dirZ: -1,
        startZ: -7255,
        minZ: -7420,
        maxZ: -6980,
        color: 0xe0f2fe,
        speed: 9.6,
      },
      {
        id: 'veh_ef_trail_motorbike',
        vehicleClass: 'motorcycle',
        label: 'Evergreen Forestry Dual-Sport Motorcycle',
        laneX: -6396.2,
        dirZ: 1,
        startZ: -7065,
        minZ: -7420,
        maxZ: -6980,
        color: 0x84cc16,
        speed: 12.6,
      },
      {
        id: 'veh_ef_park_shuttle_taxi',
        vehicleClass: 'taxi',
        label: 'Evergreen Lodge & Meadow Nature Taxi',
        laneX: -6403.8,
        dirZ: -1,
        startZ: -7035,
        minZ: -7420,
        maxZ: -6980,
        color: 0xfacc15,
        speed: 10.8,
      },
      // === PHASE 17: FROSTPEAK MOUNTAINS ALPINE SHUTTLE, SNOWPLOW, RESCUE & OVERLAND TRAFFIC FLEET (-11400, -8900) ===
      {
        id: 'veh_fp_route_701_bus',
        vehicleClass: 'bus',
        label: 'Frostpeak Mountains Route 701 Alpine Mountain Shuttle',
        laneX: -11396.2,
        dirZ: 1,
        startZ: -9015,
        minZ: -9120,
        maxZ: -8680,
        color: 0x0284c7,
        speed: 8.2,
        isTransitBus: true,
      },
      {
        id: 'veh_fp_alpine_rescue_4x4',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Frostpeak Alpine Mountain Rescue 4x4 #01',
        laneX: -11403.8,
        dirZ: -1,
        startZ: -8840,
        minZ: -9120,
        maxZ: -8680,
        color: 0xea580c,
        speed: 12.0,
      },
      {
        id: 'veh_fp_mountain_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Frostpeak High-Altitude Medical Rescue Ambulance',
        laneX: -11506.2,
        dirZ: 1,
        startZ: -9045,
        minZ: -9120,
        maxZ: -8680,
        color: 0xf8fafc,
        speed: 11.8,
      },
      {
        id: 'veh_fp_snowplow_truck',
        vehicleClass: 'municipal_service',
        label: 'Mountain Pass Heavy Snowplow & Salt Spreader',
        laneX: -11513.8,
        dirZ: -1,
        startZ: -8760,
        minZ: -9120,
        maxZ: -8680,
        color: 0xf59e0b,
        speed: 8.6,
      },
      {
        id: 'veh_fp_ski_resort_shuttle_1',
        vehicleClass: 'delivery_van',
        label: 'Snowfield Alpine Grand Resort Guest Shuttle #01',
        laneX: -11396.2,
        dirZ: 1,
        startZ: -8910,
        minZ: -9120,
        maxZ: -8680,
        color: 0xe2e8f0,
        speed: 9.6,
      },
      {
        id: 'veh_fp_glaciology_van',
        vehicleClass: 'delivery_van',
        label: 'Glaciology Institute Ice-Core Logistics Van',
        laneX: -11506.2,
        dirZ: 1,
        startZ: -8875,
        minZ: -9120,
        maxZ: -8680,
        color: 0x38bdf8,
        speed: 9.4,
      },
      {
        id: 'veh_fp_overland_suv_1',
        vehicleClass: 'car',
        label: 'Frostpeak Summit Touring 4x4 SUV',
        laneX: -11403.8,
        dirZ: -1,
        startZ: -8970,
        minZ: -9120,
        maxZ: -8680,
        color: 0x1e3a8a,
        speed: 10.8,
      },
      {
        id: 'veh_fp_overland_suv_2',
        vehicleClass: 'car',
        label: 'Alpine Mountain Climber Expedition Wagon',
        laneX: -11513.8,
        dirZ: -1,
        startZ: -8950,
        minZ: -9120,
        maxZ: -8680,
        color: 0x991b1b,
        speed: 10.4,
      },
      {
        id: 'veh_fp_alpine_fire_unit',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'fire_engine',
        label: 'Frostpeak Tunnel & Mountain Rescue Engine',
        laneX: -11396.2,
        dirZ: 1,
        startZ: -8760,
        minZ: -9120,
        maxZ: -8680,
        color: 0xdc2626,
        speed: 11.2,
      },
      {
        id: 'veh_fp_village_mountain_taxi',
        vehicleClass: 'taxi',
        label: 'Frostpeak Village & Cable-Car Alpine Taxi',
        laneX: -11403.8,
        dirZ: -1,
        startZ: -8735,
        minZ: -9120,
        maxZ: -8680,
        color: 0xfacc15,
        speed: 10.2,
      },
      // === PHASE 18: ZENITH LAKE LAKESIDE & MARINA TRAFFIC FLEET (Around X = -10400, Z = -5350) ===
      {
        id: 'veh_zl_route_801_bus',
        vehicleClass: 'bus',
        label: 'Zenith Lake Route 801 Electric Shuttle Bus',
        laneX: -10403.8,
        dirZ: 1,
        startZ: -5442,
        minZ: -5526,
        maxZ: -5140,
        color: 0x0284c7,
        speed: 8.6,
        isTransitBus: true,
      },
      {
        id: 'veh_zl_marina_taxi_1',
        vehicleClass: 'taxi',
        label: 'Zenith Grand Marina Electric Cab #81',
        laneX: -10396.2,
        dirZ: -1,
        startZ: -5310,
        minZ: -5526,
        maxZ: -5140,
        color: 0xfacc15,
        speed: 10.2,
      },
      {
        id: 'veh_zl_hydro_service_truck',
        vehicleClass: 'municipal_service',
        label: 'Zenith Hydroelectric Dam Maintenance Truck',
        laneX: -10513.8,
        dirZ: 1,
        startZ: -5450,
        minZ: -5526,
        maxZ: -5140,
        color: 0xf59e0b,
        speed: 8.8,
      },
      {
        id: 'veh_zl_water_rescue_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Zenith Waterfront Rescue Medic-8 Ambulance',
        laneX: -10506.2,
        dirZ: -1,
        startZ: -5320,
        minZ: -5526,
        maxZ: -5140,
        color: 0xf8fafc,
        speed: 12.0,
      },
      {
        id: 'veh_zl_grand_hotel_shuttle',
        vehicleClass: 'delivery_van',
        label: 'Zenith Grand Waterfront Resort Guest Shuttle',
        laneX: -10293.8,
        dirZ: 1,
        startZ: -5420,
        minZ: -5526,
        maxZ: -5140,
        color: 0xe2e8f0,
        speed: 9.6,
      },
      {
        id: 'veh_zl_limnology_van',
        vehicleClass: 'delivery_van',
        label: 'Freshwater Hydrology & Watershed Telemetry Van',
        laneX: -10286.2,
        dirZ: -1,
        startZ: -5240,
        minZ: -5526,
        maxZ: -5140,
        color: 0x10b981,
        speed: 9.4,
      },
      {
        id: 'veh_zl_touring_suv_1',
        vehicleClass: 'car',
        label: 'Mirror Lake Villas Electric Touring SUV',
        laneX: -10396.2,
        dirZ: -1,
        startZ: -5195,
        minZ: -5526,
        maxZ: -5140,
        color: 0x0ea5e9,
        speed: 10.6,
      },
      {
        id: 'veh_zl_touring_sedan_2',
        vehicleClass: 'car',
        label: 'Highland Lakefront Visitor Sedan',
        laneX: -10513.8,
        dirZ: 1,
        startZ: -5230,
        minZ: -5526,
        maxZ: -5140,
        color: 0x6366f1,
        speed: 10.4,
      },
      {
        id: 'veh_zl_ranger_patrol',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Zenith Lake Highland Patrol & Watershed Unit',
        laneX: -10293.8,
        dirZ: 1,
        startZ: -5295,
        minZ: -5526,
        maxZ: -5140,
        color: 0x0f172a,
        speed: 11.8,
      },
      {
        id: 'veh_zl_courier_moto',
        vehicleClass: 'motorcycle',
        label: 'Lakeside Artisan Market Express Courier',
        laneX: -10403.8,
        dirZ: 1,
        startZ: -5265,
        minZ: -5526,
        maxZ: -5140,
        color: 0xf97316,
        speed: 11.6,
      },
      // === PHASE 19: RIVERVIEW TOWN BRIDGES & HIGH STREET TRAFFIC FLEET (Around X = -17200, Z = -7050) ===
      {
        id: 'veh_rv_route_901_bus',
        vehicleClass: 'bus',
        label: 'Riverview Town Route 901 Bridges & Campus Bus',
        laneX: -17203.8,
        dirZ: 1,
        startZ: -7193,
        minZ: -7265,
        maxZ: -6840,
        color: 0x059669,
        speed: 8.6,
        isTransitBus: true,
      },
      {
        id: 'veh_rv_town_taxi_1',
        vehicleClass: 'taxi',
        label: 'Riverview Bridgeside Cab #92',
        laneX: -17196.2,
        dirZ: -1,
        startZ: -7020,
        minZ: -7265,
        maxZ: -6840,
        color: 0xfacc15,
        speed: 10.2,
      },
      {
        id: 'veh_rv_hospital_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Riverview General Hospital Medic-9 Ambulance',
        laneX: -17203.8,
        dirZ: 1,
        startZ: -6960,
        minZ: -7265,
        maxZ: -6840,
        color: 0xf8fafc,
        speed: 12.2,
      },
      {
        id: 'veh_rv_public_safety_patrol',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Riverview Town Police Bridge Patrol #04',
        laneX: -17313.8,
        dirZ: 1,
        startZ: -7170,
        minZ: -7265,
        maxZ: -6840,
        color: 0x0f172a,
        speed: 11.8,
      },
      {
        id: 'veh_rv_fire_engine',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'fire_engine',
        label: 'Riverview Fire & Swift-Water Rescue Engine #1',
        laneX: -17306.2,
        dirZ: -1,
        startZ: -6920,
        minZ: -7265,
        maxZ: -6840,
        color: 0xb91c1c,
        speed: 11.2,
      },
      {
        id: 'veh_rv_bakery_delivery_van',
        vehicleClass: 'delivery_van',
        label: 'Old Mill Roastery & Bridgeside Market Van',
        laneX: -17093.8,
        dirZ: 1,
        startZ: -7180,
        minZ: -7265,
        maxZ: -6840,
        color: 0xe2e8f0,
        speed: 9.6,
      },
      {
        id: 'veh_rv_timber_freight_truck',
        vehicleClass: 'municipal_service',
        label: 'Riverview Timber & Boatworks Utility Truck',
        laneX: -17086.2,
        dirZ: -1,
        startZ: -6910,
        minZ: -7265,
        maxZ: -6840,
        color: 0xd97706,
        speed: 8.8,
      },
      {
        id: 'veh_rv_commuter_sedan_1',
        vehicleClass: 'car',
        label: 'Cedar Bank Commuter Hatchback',
        laneX: -17313.8,
        dirZ: 1,
        startZ: -7035,
        minZ: -7265,
        maxZ: -6840,
        color: 0x3b82f6,
        speed: 10.6,
      },
      {
        id: 'veh_rv_college_sedan_2',
        vehicleClass: 'car',
        label: 'Riverview College Faculty Touring Sedan',
        laneX: -17093.8,
        dirZ: 1,
        startZ: -7025,
        minZ: -7265,
        maxZ: -6840,
        color: 0x8b5cf6,
        speed: 10.4,
      },
      {
        id: 'veh_rv_student_scooter',
        vehicleClass: 'motorcycle',
        label: 'Riverview College Campus Courier Scooter',
        laneX: -17196.2,
        dirZ: -1,
        startZ: -7220,
        minZ: -7265,
        maxZ: -6840,
        color: 0x10b981,
        speed: 11.4,
      },
      // === PHASE 20: URBANVERSE INTERNATIONAL AIRPORT LANDSIDE & SERVICE FLEET (Around X = -17400, Z = -2400) ===
      {
        id: 'veh_ap_route_1001_bus',
        vehicleClass: 'bus',
        label: 'UrbanVerse International Route 1001 Terminal Express Bus',
        laneX: -17404.0,
        dirZ: 1,
        startZ: -2338,
        minZ: -2344,
        maxZ: -2212,
        color: 0x0284c7,
        speed: 8.6,
        isTransitBus: true,
      },
      {
        id: 'veh_ap_airport_taxi_1',
        vehicleClass: 'taxi',
        label: 'UrbanVerse Airport Express Cab #101',
        laneX: -17396.0,
        dirZ: -1,
        startZ: -2245,
        minZ: -2344,
        maxZ: -2212,
        color: 0xfacc15,
        speed: 10.4,
      },
      {
        id: 'veh_ap_airport_taxi_2',
        vehicleClass: 'taxi',
        label: 'UrbanVerse Airport Express Cab #104',
        laneX: -17624.0,
        dirZ: 1,
        startZ: -2320,
        minZ: -2344,
        maxZ: -2212,
        color: 0xfacc15,
        speed: 10.2,
      },
      {
        id: 'veh_ap_arff_crash_tender',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'fire_engine',
        label: 'Airport ARFF Rapid-Response Foam Tender #1',
        laneX: -17616.0,
        dirZ: -1,
        startZ: -2255,
        minZ: -2344,
        maxZ: -2212,
        color: 0xdc2626,
        speed: 12.2,
      },
      {
        id: 'veh_ap_airport_security_suv',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Aviation Authority Perimeter Security Unit #07',
        laneX: -17404.0,
        dirZ: 1,
        startZ: -2278,
        minZ: -2344,
        maxZ: -2212,
        color: 0x0f172a,
        speed: 12.0,
      },
      {
        id: 'veh_ap_clinic_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Airport Medical & Quarantine Medic-10',
        laneX: -17616.0,
        dirZ: -1,
        startZ: -2315,
        minZ: -2344,
        maxZ: -2212,
        color: 0xf8fafc,
        speed: 12.4,
      },
      {
        id: 'veh_ap_fuel_bowser_truck',
        vehicleClass: 'municipal_service',
        label: 'Jet-A Aviation Fuel & GSE Service Truck',
        laneX: -17184.0,
        dirZ: 1,
        startZ: -2325,
        minZ: -2344,
        maxZ: -2212,
        color: 0xeab308,
        speed: 8.8,
      },
      {
        id: 'veh_ap_cargo_catering_van',
        vehicleClass: 'delivery_van',
        label: 'Air Cargo & In-Flight Catering Logistics Van',
        laneX: -17176.0,
        dirZ: -1,
        startZ: -2240,
        minZ: -2344,
        maxZ: -2212,
        color: 0xe2e8f0,
        speed: 9.6,
      },
      {
        id: 'veh_ap_skyway_crew_shuttle',
        vehicleClass: 'delivery_van',
        label: 'Skyway Crew Hotel & Flight Deck Shuttle',
        laneX: -17396.0,
        dirZ: -1,
        startZ: -2300,
        minZ: -2344,
        maxZ: -2212,
        color: 0x6366f1,
        speed: 9.8,
      },
      {
        id: 'veh_ap_rental_sedan',
        vehicleClass: 'car',
        label: 'Airport Rental Executive Electric Sedan',
        laneX: -17624.0,
        dirZ: 1,
        startZ: -2260,
        minZ: -2344,
        maxZ: -2212,
        color: 0x38bdf8,
        speed: 10.8,
      },
      // === PHASE 21: WESTRIDGE CLIFFS COASTAL PROMENADE & ESCARPMENT FLEET (-21400, 46.0, -800) ===
      {
        id: 'veh_wc_bus_route1101_north',
        vehicleClass: 'bus',
        label: 'Westridge Route 1101 Cliffside Hopper Bus (Northbound)',
        laneX: -21396.2,
        dirZ: -1,
        startZ: -740,
        minZ: -955,
        maxZ: -645,
        color: 0x0284c7,
        speed: 9.2,
        isTransitBus: true,
      },
      {
        id: 'veh_wc_bus_route1101_south',
        vehicleClass: 'bus',
        label: 'Westridge Route 1101 Cliffside Hopper Bus (Southbound)',
        laneX: -21403.8,
        dirZ: 1,
        startZ: -890,
        minZ: -955,
        maxZ: -645,
        color: 0x0284c7,
        speed: 9.2,
        isTransitBus: true,
      },
      {
        id: 'veh_wc_coast_guard_rescue',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Westridge Coast Guard Cliff-Rescue Patrol Unit',
        laneX: -21506.2,
        dirZ: -1,
        startZ: -720,
        minZ: -955,
        maxZ: -645,
        color: 0x1e3a8a,
        speed: 12.6,
      },
      {
        id: 'veh_wc_cliff_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Westridge Coastal Medical Rescue Ambulance',
        laneX: -21513.8,
        dirZ: 1,
        startZ: -860,
        minZ: -955,
        maxZ: -645,
        color: 0xf8fafc,
        speed: 12.2,
      },
      {
        id: 'veh_wc_ranger_patrol_suv',
        vehicleClass: 'car',
        label: 'Westridge Coastal Park Ranger 4x4 SUV',
        laneX: -21286.2,
        dirZ: -1,
        startZ: -750,
        minZ: -955,
        maxZ: -645,
        color: 0x15803d,
        speed: 10.2,
      },
      {
        id: 'veh_wc_scenic_tour_cab',
        vehicleClass: 'taxi',
        label: 'Westridge Lighthouse & Skywalk Scenic Taxi',
        laneX: -21396.2,
        dirZ: -1,
        startZ: -840,
        minZ: -955,
        maxZ: -645,
        color: 0xfacc15,
        speed: 10.6,
      },
      {
        id: 'veh_wc_bistro_seafood_van',
        vehicleClass: 'delivery_van',
        label: 'Cliffhanger Bistro Fresh Seafood Delivery Van',
        laneX: -21403.8,
        dirZ: 1,
        startZ: -780,
        minZ: -955,
        maxZ: -645,
        color: 0x38bdf8,
        speed: 9.6,
      },
      {
        id: 'veh_wc_escarpment_maint_truck',
        vehicleClass: 'municipal_service',
        label: 'Westridge Cliff Guardrail & Road Maintenance Truck',
        laneX: -21293.8,
        dirZ: 1,
        startZ: -870,
        minZ: -955,
        maxZ: -645,
        color: 0xeab308,
        speed: 8.8,
      },
      {
        id: 'veh_wc_coastal_tourer_gt',
        vehicleClass: 'car',
        label: 'Pacific Escarpment Grand Tourer Coupé',
        laneX: -21506.2,
        dirZ: -1,
        startZ: -880,
        minZ: -955,
        maxZ: -645,
        color: 0xe11d48,
        speed: 11.8,
      },
      {
        id: 'veh_wc_cliff_motorcycle',
        vehicleClass: 'motorcycle',
        label: 'Westridge Headland Touring Motorcycle',
        laneX: -21513.8,
        dirZ: 1,
        startZ: -760,
        minZ: -955,
        maxZ: -645,
        color: 0xf97316,
        speed: 12.8,
      },
      // === PHASE 22: OCEANVIEW BAY PROMENADE, MARINA & BAYFRONT FLEET (-19200, 4.0, 5200) ===
      {
        id: 'veh_ob_bus_route1201_north',
        vehicleClass: 'bus',
        label: 'Oceanview Route 1201 Bayfront Cruiser Bus (Northbound)',
        laneX: -19196.2,
        dirZ: -1,
        startZ: 5280,
        minZ: 5045,
        maxZ: 5355,
        color: 0x0284c7,
        speed: 9.4,
        isTransitBus: true,
      },
      {
        id: 'veh_ob_bus_route1201_south',
        vehicleClass: 'bus',
        label: 'Oceanview Route 1201 Bayfront Cruiser Bus (Southbound)',
        laneX: -19203.8,
        dirZ: 1,
        startZ: 5110,
        minZ: 5045,
        maxZ: 5355,
        color: 0x0284c7,
        speed: 9.4,
        isTransitBus: true,
      },
      {
        id: 'veh_ob_harbour_patrol_unit',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Oceanview Coast Guard & Harbour Patrol Unit',
        laneX: -19306.2,
        dirZ: -1,
        startZ: 5260,
        minZ: 5045,
        maxZ: 5355,
        color: 0x1e3a8a,
        speed: 12.5,
      },
      {
        id: 'veh_ob_bay_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Oceanview Bay Marine Rescue Ambulance',
        laneX: -19313.8,
        dirZ: 1,
        startZ: 5130,
        minZ: 5045,
        maxZ: 5355,
        color: 0xf8fafc,
        speed: 12.2,
      },
      {
        id: 'veh_ob_marina_taxi',
        vehicleClass: 'taxi',
        label: 'Oceanview Yacht Marina & Resort Taxi',
        laneX: -19196.2,
        dirZ: -1,
        startZ: 5170,
        minZ: 5045,
        maxZ: 5355,
        color: 0xfacc15,
        speed: 10.6,
      },
      {
        id: 'veh_ob_oyster_house_van',
        vehicleClass: 'delivery_van',
        label: 'Pelican Pier Oyster House Seafood Logistics Van',
        laneX: -19203.8,
        dirZ: 1,
        startZ: 5220,
        minZ: 5045,
        maxZ: 5355,
        color: 0x06b6d4,
        speed: 9.6,
      },
      {
        id: 'veh_ob_promenade_sweeper',
        vehicleClass: 'municipal_service',
        label: 'Oceanview Bayfront Promenade Sanitation Truck',
        laneX: -19086.2,
        dirZ: -1,
        startZ: 5240,
        minZ: 5045,
        maxZ: 5355,
        color: 0x10b981,
        speed: 8.8,
      },
      {
        id: 'veh_ob_yacht_club_tourer',
        vehicleClass: 'car',
        label: 'Oceanview Yacht Club Luxury Convertible',
        laneX: -19306.2,
        dirZ: -1,
        startZ: 5140,
        minZ: 5045,
        maxZ: 5355,
        color: 0x0d9488,
        speed: 11.4,
      },
      {
        id: 'veh_ob_villa_suv',
        vehicleClass: 'car',
        label: 'Palm Crest Bayview Luxury SUV',
        laneX: -19093.8,
        dirZ: 1,
        startZ: 5150,
        minZ: 5045,
        maxZ: 5355,
        color: 0x6366f1,
        speed: 10.8,
      },
      {
        id: 'veh_ob_coastal_superbike',
        vehicleClass: 'motorcycle',
        label: 'Oceanview Promenade Sport Motorcycle',
        laneX: -19313.8,
        dirZ: 1,
        startZ: 5210,
        minZ: 5045,
        maxZ: 5355,
        color: 0xf43f5e,
        speed: 12.6,
      },
      // === PHASE 23: SILVER SANDS BEACH RESORT, BOARDWALK & PIER FLEET (-10200, 2.5, 9600) ===
      {
        id: 'veh_ss_bus_route1301_north',
        vehicleClass: 'bus',
        label: 'Silver Sands Route 1301 Beach Tram Bus (Northbound)',
        laneX: -10196.2,
        dirZ: -1,
        startZ: 9680,
        minZ: 9440,
        maxZ: 9740,
        color: 0x0284c7,
        speed: 9.2,
        isTransitBus: true,
      },
      {
        id: 'veh_ss_bus_route1301_south',
        vehicleClass: 'bus',
        label: 'Silver Sands Route 1301 Beach Tram Bus (Southbound)',
        laneX: -10203.8,
        dirZ: 1,
        startZ: 9510,
        minZ: 9440,
        maxZ: 9740,
        color: 0x0284c7,
        speed: 9.2,
        isTransitBus: true,
      },
      {
        id: 'veh_ss_lifeguard_rescue_unit',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Silver Sands Lifeguard Surf-Rescue Patrol Unit',
        laneX: -10306.2,
        dirZ: -1,
        startZ: 9660,
        minZ: 9440,
        maxZ: 9740,
        color: 0xdc2626,
        speed: 12.6,
      },
      {
        id: 'veh_ss_beach_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Silver Sands Beach First-Aid Rescue Ambulance',
        laneX: -10313.8,
        dirZ: 1,
        startZ: 9530,
        minZ: 9440,
        maxZ: 9740,
        color: 0xf8fafc,
        speed: 12.2,
      },
      {
        id: 'veh_ss_resort_taxi',
        vehicleClass: 'taxi',
        label: 'Silver Sands Grand Resort & Pier Taxi',
        laneX: -10196.2,
        dirZ: -1,
        startZ: 9560,
        minZ: 9440,
        maxZ: 9740,
        color: 0xfacc15,
        speed: 10.6,
      },
      {
        id: 'veh_ss_surf_delivery_van',
        vehicleClass: 'delivery_van',
        label: 'Silver Sands Surf & Juice Bar Provision Van',
        laneX: -10203.8,
        dirZ: 1,
        startZ: 9620,
        minZ: 9440,
        maxZ: 9740,
        color: 0xf97316,
        speed: 9.6,
      },
      {
        id: 'veh_ss_beach_sanitation_truck',
        vehicleClass: 'municipal_service',
        label: 'Silver Sands Boardwalk & Dune Maintenance Truck',
        laneX: -10086.2,
        dirZ: -1,
        startZ: 9640,
        minZ: 9440,
        maxZ: 9740,
        color: 0x10b981,
        speed: 8.8,
      },
      {
        id: 'veh_ss_solis_beach_coupe',
        vehicleClass: 'car',
        label: 'Solis Beach Club Coral Sports Coupé',
        laneX: -10093.8,
        dirZ: 1,
        startZ: 9540,
        minZ: 9440,
        maxZ: 9740,
        color: 0xf43f5e,
        speed: 11.6,
      },
      {
        id: 'veh_ss_dune_ranger_4x4',
        vehicleClass: 'car',
        label: 'Silver Sands Eco-Dune Ranger 4x4',
        laneX: -10306.2,
        dirZ: -1,
        startZ: 9520,
        minZ: 9440,
        maxZ: 9740,
        color: 0x15803d,
        speed: 10.4,
      },
      {
        id: 'veh_ss_boardwalk_cruiser_bike',
        vehicleClass: 'motorcycle',
        label: 'Silver Sands Coastal Cruiser Motorcycle',
        laneX: -10313.8,
        dirZ: 1,
        startZ: 9610,
        minZ: 9440,
        maxZ: 9740,
        color: 0x06b6d4,
        speed: 12.5,
      },
      // === PHASE 24: DREAMLAND ENTERTAINMENT PARK & RESORT FLEET (-6600, 12.0, 4600) ===
      {
        id: 'veh_dl_bus_route1401_north',
        vehicleClass: 'bus',
        label: 'Dreamland Route 1401 Park Tram Bus (Northbound)',
        laneX: -6596.2,
        dirZ: -1,
        startZ: 4720,
        minZ: 4410,
        maxZ: 4790,
        color: 0xa855f7,
        speed: 9.0,
        isTransitBus: true,
      },
      {
        id: 'veh_dl_bus_route1401_south',
        vehicleClass: 'bus',
        label: 'Dreamland Route 1401 Park Tram Bus (Southbound)',
        laneX: -6603.8,
        dirZ: 1,
        startZ: 4490,
        minZ: 4410,
        maxZ: 4790,
        color: 0xa855f7,
        speed: 9.0,
        isTransitBus: true,
      },
      {
        id: 'veh_dl_park_security_suv',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Dreamland Park Security & Crowd Patrol Unit',
        laneX: -6711.2,
        dirZ: -1,
        startZ: 4680,
        minZ: 4410,
        maxZ: 4790,
        color: 0x1e3a8a,
        speed: 12.2,
      },
      {
        id: 'veh_dl_firstaid_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Dreamland Aquaria & Coaster Medical Medic-14',
        laneX: -6481.2,
        dirZ: -1,
        startZ: 4650,
        minZ: 4410,
        maxZ: 4790,
        color: 0xf8fafc,
        speed: 12.4,
      },
      {
        id: 'veh_dl_palace_taxi',
        vehicleClass: 'taxi',
        label: 'Grand Dreamland Palace Hotel Express Cab',
        laneX: -6718.8,
        dirZ: 1,
        startZ: 4520,
        minZ: 4410,
        maxZ: 4790,
        color: 0xfacc15,
        speed: 10.6,
      },
      {
        id: 'veh_dl_concessions_van',
        vehicleClass: 'delivery_van',
        label: 'Carnival Food Hall & Arcade Prize Supply Van',
        laneX: -6596.2,
        dirZ: -1,
        startZ: 4570,
        minZ: 4410,
        maxZ: 4790,
        color: 0xf97316,
        speed: 9.4,
      },
      {
        id: 'veh_dl_ride_ops_utility',
        vehicleClass: 'municipal_service',
        label: 'Dreamland Ride Maintenance & Lighting Truck',
        laneX: -6488.8,
        dirZ: 1,
        startZ: 4510,
        minZ: 4410,
        maxZ: 4790,
        color: 0x10b981,
        speed: 8.8,
      },
      {
        id: 'veh_dl_visitor_coupe',
        vehicleClass: 'car',
        label: 'Dreamland Starlight Neon Sports Coupé',
        laneX: -6603.8,
        dirZ: 1,
        startZ: 4640,
        minZ: 4410,
        maxZ: 4790,
        color: 0xec4899,
        speed: 11.4,
      },
      {
        id: 'veh_dl_family_sedan',
        vehicleClass: 'car',
        label: 'Palace Resort Guest Electric Touring Sedan',
        laneX: -6711.2,
        dirZ: -1,
        startZ: 4540,
        minZ: 4410,
        maxZ: 4790,
        color: 0x38bdf8,
        speed: 10.5,
      },
      {
        id: 'veh_dl_midway_cruiser_bike',
        vehicleClass: 'motorcycle',
        label: 'Dreamland Boulevard Neon Cruiser Bike',
        laneX: -6481.2,
        dirZ: -1,
        startZ: 4560,
        minZ: 4410,
        maxZ: 4790,
        color: 0xa855f7,
        speed: 12.6,
      },
      // === PHASE 25: GREENFIELD FARMS RURAL & AGRI-LOGISTICS FLEET (-3600, 7.0, 6600) ===
      {
        id: 'veh_gf_bus_route1501_north',
        vehicleClass: 'bus',
        label: 'Greenfield Route 1501 Rural Co-op Bus (Northbound)',
        laneX: -3596.2,
        dirZ: -1,
        startZ: 6760,
        minZ: 6390,
        maxZ: 6810,
        color: 0x16a34a,
        speed: 8.8,
        isTransitBus: true,
      },
      {
        id: 'veh_gf_bus_route1501_south',
        vehicleClass: 'bus',
        label: 'Greenfield Route 1501 Rural Co-op Bus (Southbound)',
        laneX: -3603.8,
        dirZ: 1,
        startZ: 6440,
        minZ: 6390,
        maxZ: 6810,
        color: 0x16a34a,
        speed: 8.8,
        isTransitBus: true,
      },
      {
        id: 'veh_gf_milk_tanker_truck',
        vehicleClass: 'municipal_service',
        label: 'Greenfield Dairy Creamery Cold Milk Truck',
        laneX: -3471.2,
        dirZ: -1,
        startZ: 6690,
        minZ: 6390,
        maxZ: 6810,
        color: 0xf8fafc,
        speed: 8.6,
      },
      {
        id: 'veh_gf_produce_delivery_van',
        vehicleClass: 'delivery_van',
        label: 'Greenfield Country Market Fresh Produce Van',
        laneX: -3721.2,
        dirZ: -1,
        startZ: 6660,
        minZ: 6390,
        maxZ: 6810,
        color: 0xf97316,
        speed: 9.4,
      },
      {
        id: 'veh_gf_orchard_pickup',
        vehicleClass: 'car',
        label: 'Greenfield Mango & Citrus Orchard 4x4 Utility',
        laneX: -3478.8,
        dirZ: 1,
        startZ: 6480,
        minZ: 6390,
        maxZ: 6810,
        color: 0x15803d,
        speed: 10.2,
      },
      {
        id: 'veh_gf_grain_hauler',
        vehicleClass: 'municipal_service',
        label: 'Greenfield Twin Silos Grain Hopper Truck',
        laneX: -3728.8,
        dirZ: 1,
        startZ: 6460,
        minZ: 6390,
        maxZ: 6810,
        color: 0xdc2626,
        speed: 8.4,
      },
      {
        id: 'veh_gf_rural_ranger_unit',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Greenfield Valley Agricultural Patrol SUV',
        laneX: -3596.2,
        dirZ: -1,
        startZ: 6560,
        minZ: 6390,
        maxZ: 6810,
        color: 0x0f172a,
        speed: 11.8,
      },
      {
        id: 'veh_gf_country_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Greenfield Rural Medical Response Unit',
        laneX: -3603.8,
        dirZ: 1,
        startZ: 6620,
        minZ: 6390,
        maxZ: 6810,
        color: 0xf8fafc,
        speed: 12.0,
      },
      {
        id: 'veh_gf_farm_taxi',
        vehicleClass: 'taxi',
        label: 'Greenfield Market & Station Country Cab',
        laneX: -3471.2,
        dirZ: -1,
        startZ: 6540,
        minZ: 6390,
        maxZ: 6810,
        color: 0xfacc15,
        speed: 10.4,
      },
      {
        id: 'veh_gf_agronomy_ev',
        vehicleClass: 'car',
        label: 'Botanical Greenhouse Agronomy Electric Wagon',
        laneX: -3721.2,
        dirZ: -1,
        startZ: 6520,
        minZ: 6390,
        maxZ: 6810,
        color: 0x22c55e,
        speed: 10.6,
      },
      // === PHASE 26: PORT ROYALE HARBOR SEAPORT & FREIGHT FLEET (-100, 2.5, 7400) ===
      {
        id: 'veh_pr_bus_route1601_north',
        vehicleClass: 'bus',
        label: 'Port Royale Route 1601 Harbour Express Bus (Northbound)',
        laneX: -96.2,
        dirZ: -1,
        startZ: 7490,
        minZ: 7210,
        maxZ: 7516,
        color: 0x0ea5e9,
        speed: 9.0,
        isTransitBus: true,
      },
      {
        id: 'veh_pr_bus_route1601_south',
        vehicleClass: 'bus',
        label: 'Port Royale Route 1601 Harbour Express Bus (Southbound)',
        laneX: -103.8,
        dirZ: 1,
        startZ: 7270,
        minZ: 7210,
        maxZ: 7516,
        color: 0x0ea5e9,
        speed: 9.0,
        isTransitBus: true,
      },
      {
        id: 'veh_pr_container_hauler_west',
        vehicleClass: 'municipal_service',
        label: 'Port Royale TEU Container Yard Tractor-Hauler #1',
        laneX: -221.2,
        dirZ: -1,
        startZ: 7450,
        minZ: 7210,
        maxZ: 7516,
        color: 0xea580c,
        speed: 8.2,
      },
      {
        id: 'veh_pr_container_hauler_east',
        vehicleClass: 'municipal_service',
        label: 'Port Royale Cold-Chain Bonded Freight Hauler #2',
        laneX: -228.8,
        dirZ: 1,
        startZ: 7290,
        minZ: 7210,
        maxZ: 7516,
        color: 0x3b82f6,
        speed: 8.4,
      },
      {
        id: 'veh_pr_customs_patrol_suv',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Port Royale Maritime Customs Security Unit',
        laneX: -96.2,
        dirZ: -1,
        startZ: 7360,
        minZ: 7210,
        maxZ: 7516,
        color: 0x0f172a,
        speed: 12.2,
      },
      {
        id: 'veh_pr_harbor_fire_tender',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'fire_engine',
        label: 'Port Royale Hazmat & Marine Fire Engine #6',
        laneX: 28.8,
        dirZ: -1,
        startZ: 7480,
        minZ: 7210,
        maxZ: 7516,
        color: 0xdc2626,
        speed: 11.8,
      },
      {
        id: 'veh_pr_ferry_taxi',
        vehicleClass: 'taxi',
        label: 'Port Royale Passenger Ferry Terminal Express Taxi',
        laneX: 21.2,
        dirZ: 1,
        startZ: 7310,
        minZ: 7210,
        maxZ: 7516,
        color: 0xfacc15,
        speed: 10.6,
      },
      {
        id: 'veh_pr_chandlery_van',
        vehicleClass: 'delivery_van',
        label: 'Harbour Chandlery & Ship Provisioning Van',
        laneX: -103.8,
        dirZ: 1,
        startZ: 7400,
        minZ: 7210,
        maxZ: 7516,
        color: 0xe2e8f0,
        speed: 9.5,
      },
      {
        id: 'veh_pr_showroom_coupe',
        vehicleClass: 'car',
        label: 'Port Royale Showroom Coastal GT Coupé',
        laneX: 21.2,
        dirZ: 1,
        startZ: 7430,
        minZ: 7210,
        maxZ: 7516,
        color: 0x06b6d4,
        speed: 11.5,
      },
      {
        id: 'veh_pr_pilot_sedan',
        vehicleClass: 'car',
        label: 'Harbour Authority Pilot Launch Support Sedan',
        laneX: -221.2,
        dirZ: -1,
        startZ: 7330,
        minZ: 7210,
        maxZ: 7516,
        color: 0x1e3a8a,
        speed: 10.8,
      },
      // === PHASE 27: EASTERN FRONTIER REGIONAL FLEET & ROUTE 1701 SHUTTLE (420, 4.5, 3600) ===
      {
        id: 'veh_efr_bus_route1701_north',
        vehicleClass: 'bus',
        label: 'Eastern Frontier Route 1701 Cape Shuttle (Northbound)',
        laneX: 423.8,
        dirZ: -1,
        startZ: 3690,
        minZ: 3380,
        maxZ: 3815,
        color: 0x0284c7,
        speed: 9.0,
        isTransitBus: true,
      },
      {
        id: 'veh_efr_bus_route1701_south',
        vehicleClass: 'bus',
        label: 'Eastern Frontier Route 1701 Cape Shuttle (Southbound)',
        laneX: 416.2,
        dirZ: 1,
        startZ: 3500,
        minZ: 3380,
        maxZ: 3815,
        color: 0x0284c7,
        speed: 9.0,
        isTransitBus: true,
      },
      {
        id: 'veh_efr_lumber_truck',
        vehicleClass: 'municipal_service',
        label: 'Eastern Frontier Sawmill Timber Hauler #4',
        laneX: 548.8,
        dirZ: -1,
        startZ: 3670,
        minZ: 3380,
        maxZ: 3815,
        color: 0xb45309,
        speed: 8.6,
      },
      {
        id: 'veh_efr_grain_pickup',
        vehicleClass: 'car',
        label: 'Heritage Farmstead Pasture & Grain 4x4 Pickup',
        laneX: 298.8,
        dirZ: -1,
        startZ: 3480,
        minZ: 3380,
        maxZ: 3815,
        color: 0x9a3412,
        speed: 10.2,
      },
      {
        id: 'veh_efr_delivery_van',
        vehicleClass: 'delivery_van',
        label: 'Frontier General Store Mercantile Courier Van',
        laneX: 291.2,
        dirZ: 1,
        startZ: 3620,
        minZ: 3380,
        maxZ: 3815,
        color: 0xf97316,
        speed: 9.6,
      },
      {
        id: 'veh_efr_cape_ambulance',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'ambulance',
        label: 'Eastern Frontier Rural Clinic Ambulance #3',
        laneX: 423.8,
        dirZ: -1,
        startZ: 3590,
        minZ: 3380,
        maxZ: 3815,
        color: 0xf8fafc,
        speed: 11.8,
      },
      {
        id: 'veh_efr_ranger_suv',
        vehicleClass: 'emergency_response',
        emergencySubtype: 'police',
        label: 'Eastern Cape Ranger Constable Patrol 4x4',
        laneX: 298.8,
        dirZ: -1,
        startZ: 3740,
        minZ: 3380,
        maxZ: 3815,
        color: 0x15803d,
        speed: 11.6,
      },
      {
        id: 'veh_efr_frontier_taxi',
        vehicleClass: 'taxi',
        label: 'Crossroads Timber Inn & Trailhead Frontier Cab',
        laneX: 416.2,
        dirZ: 1,
        startZ: 3650,
        minZ: 3380,
        maxZ: 3815,
        color: 0xfacc15,
        speed: 10.4,
      },
      {
        id: 'veh_efr_sedan',
        vehicleClass: 'car',
        label: 'Frontier Village Homesteader Wagon',
        laneX: 541.2,
        dirZ: 1,
        startZ: 3540,
        minZ: 3380,
        maxZ: 3815,
        color: 0x1e40af,
        speed: 10.6,
      },
      {
        id: 'veh_efr_pickup',
        vehicleClass: 'car',
        label: 'Frontier Cape Service Station Recovery Utility',
        laneX: 548.8,
        dirZ: -1,
        startZ: 3770,
        minZ: 3380,
        maxZ: 3815,
        color: 0xdc2626,
        speed: 10.4,
      },
      // Stage 4 Vehicle Variety on Ocean Drive (auto-rickshaw, bicycle & scooter riders, all 7 metallic car colours)
      {
        id: 'veh_stage4_auto_1',
        vehicleClass: 'auto_rickshaw',
        label: 'Vice Bay City Auto-Rickshaw #219',
        laneX: -3.2,
        dirZ: 1,
        startZ: -8.0,
        minZ: -116,
        maxZ: 164,
        color: STAGE4_CAR_PAINT_COLORS.green,
        speed: 8.2,
      },
      {
        id: 'veh_stage4_scooter_1',
        vehicleClass: 'scooter',
        label: 'Coastal Commuter Scooter',
        laneX: 3.1,
        dirZ: -1,
        startZ: 21.0,
        minZ: -116,
        maxZ: 164,
        color: STAGE4_CAR_PAINT_COLORS.blue,
        speed: 9.2,
      },
      {
        id: 'veh_stage4_bicycle_1',
        vehicleClass: 'bicycle',
        label: 'Ocean Drive Cycle Lane Commuter',
        laneX: 8.8,
        dirZ: -1,
        startZ: 12.0,
        minZ: -108,
        maxZ: 150,
        color: STAGE4_CAR_PAINT_COLORS.red,
        speed: 4.5,
      },
      {
        id: 'veh_stage4_sedan_silver',
        vehicleClass: 'car',
        label: 'Ocean Drive Silver Metallic Sedan',
        laneX: -3.6,
        dirZ: 1,
        startZ: -44,
        minZ: -116,
        maxZ: 164,
        color: STAGE4_CAR_PAINT_COLORS.silver,
        speed: 10.6,
      },
      {
        id: 'veh_stage4_sedan_black',
        vehicleClass: 'car',
        label: 'Ocean Drive Obsidian Sedan',
        laneX: 3.6,
        dirZ: -1,
        startZ: -48,
        minZ: -116,
        maxZ: 164,
        color: STAGE4_CAR_PAINT_COLORS.black,
        speed: 10.9,
      },
      {
        id: 'veh_stage4_sedan_white',
        vehicleClass: 'car',
        label: 'Ocean Drive Pearl White Sedan',
        laneX: -3.6,
        dirZ: 1,
        startZ: 16,
        minZ: -116,
        maxZ: 164,
        color: STAGE4_CAR_PAINT_COLORS.white,
        speed: 10.4,
      },
      {
        id: 'veh_stage4_sedan_green',
        vehicleClass: 'car',
        label: 'Ocean Drive Emerald Sedan',
        laneX: 3.6,
        dirZ: -1,
        startZ: -16,
        minZ: -116,
        maxZ: 164,
        color: STAGE4_CAR_PAINT_COLORS.green,
        speed: 10.5,
      },
    ];

    for (const cfg of fleetConfigs) {
      let mesh: THREE.Group;
      switch (cfg.vehicleClass) {
        case 'bus':
          mesh = createCoastalTransitBus();
          break;
        case 'taxi':
          mesh = createViceBayYellowTaxi();
          break;
        case 'delivery_van':
          mesh = createPonyDeliveryVan();
          break;
        case 'motorcycle':
          mesh = createStreetfighterMotorcycle();
          break;
        case 'auto_rickshaw':
          mesh = createStage4AutoRickshawMesh('VB 03 AU 219');
          break;
        case 'bicycle':
          mesh = createStage4BicycleWithRider(cfg.color, 0xf59e0b);
          break;
        case 'scooter':
          mesh = createStage4ScooterWithRider(cfg.color, 0xe11d48);
          break;
        case 'municipal_service':
          mesh = createMunicipalSanitationTruck();
          break;
        case 'emergency_response':
          if (cfg.emergencySubtype === 'ambulance') {
            mesh = createEmergencyAmbulance();
          } else if (cfg.emergencySubtype === 'fire_engine') {
            mesh = createEmergencyFireEngine();
          } else {
            mesh = createCivilianTrafficCar(cfg.color, 'emergency');
          }
          break;
        default:
          mesh = createCivilianTrafficCar(cfg.color);
          break;
      }
      mesh.position.set(cfg.laneX, groundHeightAt(cfg.laneX, cfg.startZ), cfg.startZ);
      mesh.rotation.y = cfg.dirZ > 0 ? 0 : Math.PI;
      scene.add(mesh);
      this.trafficCars.push({
        id: cfg.id,
        vehicleClass: cfg.vehicleClass,
        emergencySubtype: cfg.emergencySubtype,
        label: cfg.label,
        mesh,
        laneX: cfg.laneX,
        baseLaneX: cfg.laneX,
        dirZ: cfg.dirZ,
        baseSpeed: cfg.speed,
        currentSpeed: cfg.speed,
        z: cfg.startZ,
        minZ: cfg.minZ ?? -116,
        maxZ: cfg.maxZ ?? 164,
        isTransitBus: cfg.isTransitBus,
        isEmergencyPriority: cfg.vehicleClass === 'emergency_response',
        isOvertaking: false,
        yieldedToEmergency: false,
        stopTimer: 0,
        stoppedAtRedLight: false,
        queuedBehindVehicle: false,
      });
    }

    // Note: Ocean Drive sidewalk & crosswalk pedestrians are rendered as realistic SkinnedMesh
    // human characters via NPCSystemManager (16 Vice Bay citizens + 15 Metrovale citizens + 100 Unique Island NPCs),
    // keeping this array empty prevents duplicate boxy mannequins alongside sculpted humans.
  }

  public getTrafficFleet(): readonly TrafficCarActor[] {
    return this.trafficCars;
  }

  public getDynamicColliders(): DynamicObstacleCollider[] {
    return this.trafficCars.map((c) => ({
      id: `traffic_${c.id}`,
      x: c.laneX,
      z: c.z,
      radius:
        c.vehicleClass === 'bus'
          ? 2.45
          : c.vehicleClass === 'motorcycle'
            ? 0.9
            : c.vehicleClass === 'delivery_van' || c.vehicleClass === 'municipal_service'
              ? 1.9
              : 1.55,
    }));
  }

  public dispatchEmergencyService(subtype: EmergencyUnitSubtype): TrafficCarActor | null {
    const unit =
      this.trafficCars.find(
        (c) => c.vehicleClass === 'emergency_response' && c.emergencySubtype === subtype
      ) ?? null;
    if (unit) {
      unit.baseSpeed = Math.max(unit.baseSpeed, 16.5);
      unit.isActivelyDispatched = true;
      unit.z = unit.dirZ > 0 ? -12 : 12;
      this.emergencyPreemptionActive = true;
    }
    return unit;
  }

  public getTrafficFleetSummary(hourOfDay = 14) {
    const flow = getTrafficDensityMultiplier(hourOfDay);
    const classCounts: Record<TrafficVehicleClass, number> = {
      car: 0,
      bus: 0,
      taxi: 0,
      delivery_van: 0,
      motorcycle: 0,
      auto_rickshaw: 0,
      bicycle: 0,
      scooter: 0,
      municipal_service: 0,
      emergency_response: 0,
    };
    const emergencySubtypes: Record<EmergencyUnitSubtype, number> = {
      police: 0,
      ambulance: 0,
      fire_engine: 0,
    };
    for (const v of this.trafficCars) {
      if (
        v.id.startsWith('veh_mv_') ||
        v.id.startsWith('veh_sr_') ||
        v.id.startsWith('veh_ir_') ||
        v.id.startsWith('veh_pb_') ||
        v.id.startsWith('veh_ef_') ||
        v.id.startsWith('veh_efr_') ||
        v.id.startsWith('veh_fp_') ||
        v.id.startsWith('veh_zl_') ||
        v.id.startsWith('veh_rv_') ||
        v.id.startsWith('veh_ap_') ||
        v.id.startsWith('veh_wc_') ||
        v.id.startsWith('veh_ob_') ||
        v.id.startsWith('veh_ss_') ||
        v.id.startsWith('veh_dl_') ||
        v.id.startsWith('veh_gf_') ||
        v.id.startsWith('veh_pr_')
      )
        continue;
      classCounts[v.vehicleClass] = (classCounts[v.vehicleClass] ?? 0) + 1;
      if (v.emergencySubtype) {
        emergencySubtypes[v.emergencySubtype] =
          (emergencySubtypes[v.emergencySubtype] ?? 0) + 1;
      }
    }
    return {
      totalVehicles: this.trafficCars.length,
      classCounts,
      emergencySubtypes,
      emergencyPreemptionActive: this.emergencyPreemptionActive,
      nsSignalState: this.nsSignalState,
      ewSignalState: this.ewSignalState,
      periodLabel: flow.periodLabel,
      densityFactor: flow.densityFactor,
    };
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    hourOfDay = 14,
    pedestrianPositions: ReadonlyArray<{ x: number; z: number }> = []
  ) {
    // Check if an actively dispatched emergency vehicle is approaching the central Z=0 intersection for signal preemption
    const emergencyNearIntersection = this.trafficCars.some(
      (c) => c.isEmergencyPriority && c.isActivelyDispatched && Math.abs(c.z) < 28
    );
    this.emergencyPreemptionActive = emergencyNearIntersection;

    // Stage 4: 10-second 3-phase traffic cycle with 2-second amber phases (plus emergency preemption):
    // 0..3s: NS Green / EW Red | 3..5s: NS Amber / EW Red | 5..8s: NS Red / EW Green | 8..10s: NS Red / EW Amber
    const phase = computeStage4SignalPhase(this.signalTimer + dt);
    this.signalTimer = phase.wrappedTimer % STAGE4_SIGNAL_CYCLE_SEC;
    if (emergencyNearIntersection) {
      this.nsSignalState = 'green';
      this.ewSignalState = 'red';
    } else {
      this.nsSignalState = phase.ns;
      this.ewSignalState = phase.ew;
    }
    this.nsGreenLight = this.nsSignalState === 'green';

    const flow = getTrafficDensityMultiplier(hourOfDay);

    // Update Traffic Vehicles, Route 101 & Route 201 Transit Buses, Emergency Priority Units & Municipal Service Fleet
    for (const car of this.trafficCars) {
      const baseLaneX = car.baseLaneX ?? car.laneX;
      const isVisibleNearPlayer = Math.hypot(baseLaneX - playerX, car.z - playerZ) < 620;
      if (car.mesh.visible !== isVisibleNearPlayer) {
        car.mesh.visible = isVisibleNearPlayer;
      }
      if (!isVisibleNearPlayer) {
        car.z += car.dirZ * car.baseSpeed * flow.speedFactor * dt;
        const minWrapZ = car.minZ ?? -116;
        const maxWrapZ = car.maxZ ?? 164;
        if (car.z > maxWrapZ) car.z = minWrapZ;
        if (car.z < minWrapZ) car.z = maxWrapZ;
        continue;
      }

      if (car.isTransitBus) {
        if ((car.stopTimer ?? 0) > 0) {
          car.stopTimer = Math.max(0, (car.stopTimer ?? 0) - dt);
          car.currentSpeed = 0;
          car.mesh.position.set(car.laneX, groundHeightAt(car.laneX, car.z), car.z);
          continue;
        }
        // Pause at Ocean Drive Route 101/102 stops, Metrovale Route 201 stops, Sunridge Route 301 stops, OR Ironridge Route 401 stops
        if (
          (Math.abs(car.z - 12) < 0.35 ||
            Math.abs(car.z + 55) < 0.35 ||
            Math.abs(car.z - 96) < 0.35 ||
            Math.abs(car.z - 134) < 0.35 ||
            Math.abs(car.z - -5512) < 0.45 ||
            Math.abs(car.z - -5412) < 0.45 ||
            Math.abs(car.z - -5312) < 0.45 ||
            Math.abs(car.z - -5222) < 0.45 ||
            Math.abs(car.z - 5268) < 0.45 ||
            Math.abs(car.z - 5390) < 0.45 ||
            Math.abs(car.z - 5526) < 0.45 ||
            Math.abs(car.z - -3195) < 0.45 ||
            Math.abs(car.z - -3308) < 0.45 ||
            Math.abs(car.z - -3408) < 0.45 ||
            Math.abs(car.z - -7628) < 0.45 ||
            Math.abs(car.z - -7508) < 0.45 ||
            Math.abs(car.z - -7396) < 0.45 ||
            Math.abs(car.z - -7312) < 0.45 ||
            Math.abs(car.z - -7208) < 0.45 ||
            Math.abs(car.z - -7096) < 0.45 ||
            Math.abs(car.z - -9012) < 0.45 ||
            Math.abs(car.z - -8908) < 0.45 ||
            Math.abs(car.z - -8796) < 0.45 ||
            Math.abs(car.z - -5442) < 0.45 ||
            Math.abs(car.z - -5355) < 0.45 ||
            Math.abs(car.z - -5268) < 0.45 ||
            Math.abs(car.z - -7193) < 0.45 ||
            Math.abs(car.z - -7043) < 0.45 ||
            Math.abs(car.z - -6968) < 0.45 ||
            Math.abs(car.z - -2338) < 0.45 ||
            Math.abs(car.z - -2320) < 0.45 ||
            Math.abs(car.z - -2232) < 0.45 ||
            Math.abs(car.z - -930) < 0.45 ||
            Math.abs(car.z - -805) < 0.45 ||
            Math.abs(car.z - -700) < 0.45 ||
            Math.abs(car.z - 5090) < 0.45 ||
            Math.abs(car.z - 5195) < 0.45 ||
            Math.abs(car.z - 5300) < 0.45 ||
            Math.abs(car.z - 9490) < 0.45 ||
            Math.abs(car.z - 9595) < 0.45 ||
            Math.abs(car.z - 9700) < 0.45 ||
            Math.abs(car.z - 4512) < 0.45 ||
            Math.abs(car.z - 4592) < 0.45 ||
            Math.abs(car.z - 4688) < 0.45 ||
            Math.abs(car.z - 6506) < 0.45 ||
            Math.abs(car.z - 6592) < 0.45 ||
            Math.abs(car.z - 6692) < 0.45 ||
            Math.abs(car.z - 7340) < 0.45 ||
            Math.abs(car.z - 7392) < 0.45 ||
            Math.abs(car.z - 7516) < 0.45) &&
          car.stopTimer === 0
        ) {
          car.stopTimer = 3.2;
          car.currentSpeed = 0;
          car.z += car.dirZ * 0.5;
          continue;
        }
      }

      // Obey red/amber signals before central spines across all districts
      const onOceanDrive = Math.abs(baseLaneX) < 10;
      const onMetrovaleCentralAve = Math.abs(baseLaneX - -2400) < 10;
      const onSunridgeCentralParkway = Math.abs(baseLaneX - -13600) < 10;
      const onIronridgeCentralSpine = Math.abs(baseLaneX - -1100) < 12;
      const onParadiseBoulevard = Math.abs(baseLaneX - -1550) < 12;
      const onEvergreenCentralSpine = Math.abs(baseLaneX - -6400) < 12;
      const onFrostpeakAlpineSpine = Math.abs(baseLaneX - -11400) < 12;
      const onZenithMarinaSpine = Math.abs(baseLaneX - -10400) < 12;
      const onRiverviewCentralSpine = Math.abs(baseLaneX - -17200) < 12;
      const onAirportTerminalSpine = Math.abs(baseLaneX - -17400) < 12;
      const onWestridgeHeadlandSpine = Math.abs(baseLaneX - -21400) < 12;
      const onOceanviewBayfrontSpine = Math.abs(baseLaneX - -19200) < 12;
      const onSilverSandsPierSpine = Math.abs(baseLaneX - -10200) < 12;
      const onDreamlandMidwaySpine = Math.abs(baseLaneX - -6600) < 12;
      const onGreenfieldCoopSpine = Math.abs(baseLaneX - -3600) < 12;
      const onPortRoyaleAdminSpine = Math.abs(baseLaneX - -100) < 12;
      let distToStopLine = Infinity;
      if (onOceanDrive) {
        for (const sigZ of [-40, 0, 40]) {
          const d = car.dirZ > 0 ? sigZ - 9 - car.z : car.z - (sigZ + 9);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onMetrovaleCentralAve) {
        for (const sigZ of [-5500, -5400, -5300]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onSunridgeCentralParkway) {
        for (const sigZ of [5280, 5400, 5515]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onIronridgeCentralSpine) {
        for (const sigZ of [-3415, -3300, -3195]) {
          const d = car.dirZ > 0 ? sigZ - 12 - car.z : car.z - (sigZ + 12);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onParadiseBoulevard) {
        for (const sigZ of [-7620, -7500, -7390]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onEvergreenCentralSpine) {
        for (const sigZ of [-7320, -7200, -7090]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onFrostpeakAlpineSpine) {
        for (const sigZ of [-9020, -8900, -8790]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onZenithMarinaSpine) {
        for (const sigZ of [-5430, -5280]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onRiverviewCentralSpine) {
        for (const sigZ of [-7205, -7055, -6980]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onAirportTerminalSpine) {
        for (const sigZ of [-2332, -2220]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onWestridgeHeadlandSpine) {
        for (const sigZ of [-880, -730]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onOceanviewBayfrontSpine) {
        for (const sigZ of [5120, 5270]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onSilverSandsPierSpine) {
        for (const sigZ of [9520, 9670]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onDreamlandMidwaySpine) {
        for (const sigZ of [4520, 4600, 4680]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onGreenfieldCoopSpine) {
        for (const sigZ of [6515, 6600, 6685]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      } else if (onPortRoyaleAdminSpine) {
        for (const sigZ of [7350, 7400]) {
          const d = car.dirZ > 0 ? sigZ - 11 - car.z : car.z - (sigZ + 11);
          if (d > 0 && d < distToStopLine) distToStopLine = d;
        }
      }
      const shouldStopForSignal =
        !car.isEmergencyPriority &&
        (onOceanDrive ||
          onMetrovaleCentralAve ||
          onSunridgeCentralParkway ||
          onIronridgeCentralSpine ||
          onParadiseBoulevard ||
          onEvergreenCentralSpine ||
          onFrostpeakAlpineSpine ||
          onZenithMarinaSpine ||
          onRiverviewCentralSpine ||
          onAirportTerminalSpine ||
          onWestridgeHeadlandSpine ||
          onOceanviewBayfrontSpine ||
          onSilverSandsPierSpine ||
          onDreamlandMidwaySpine ||
          onGreenfieldCoopSpine ||
          onPortRoyaleAdminSpine) &&
        this.nsSignalState !== 'green' &&
        distToStopLine > 0 &&
        distToStopLine < 8.5;
      car.stoppedAtRedLight = shouldStopForSignal;

      // Check if an Emergency Priority vehicle is approaching from behind in the same direction
      let yieldedToEmergency = false;
      if (!car.isEmergencyPriority) {
        for (const em of this.trafficCars) {
          if (!em.isEmergencyPriority || em.dirZ !== car.dirZ) continue;
          if (Math.abs((em.baseLaneX ?? em.laneX) - baseLaneX) > 12) continue;
          const behindDist = (car.z - em.z) * car.dirZ;
          if (behindDist > 0 && behindDist < 16) {
            yieldedToEmergency = true;
            break;
          }
        }
      }
      car.yieldedToEmergency = yieldedToEmergency;

      // Vehicle-to-vehicle front spacing avoidance & lane overtaking
      let shouldQueueBehindVehicle = false;
      let wantsToOvertake = false;
      const minSpacing = car.isTransitBus || car.vehicleClass === 'municipal_service' ? 11.5 : 8.2;
      for (const other of this.trafficCars) {
        if (other.id === car.id || other.dirZ !== car.dirZ) continue;
        const distAhead = (other.z - car.z) * car.dirZ;
        const sameLane = Math.abs(other.laneX - car.laneX) < 1.35;
        if (distAhead > 0 && distAhead < minSpacing && sameLane) {
          if (
            (car.isEmergencyPriority || car.baseSpeed > other.currentSpeed + 2.2) &&
            !shouldStopForSignal
          ) {
            wantsToOvertake = true;
          } else {
            shouldQueueBehindVehicle = true;
          }
          break;
        }
      }
      car.queuedBehindVehicle = shouldQueueBehindVehicle;
      car.isOvertaking = wantsToOvertake;

      // Lateral lane offset strictly within the vehicle's own half of the road (never cross double-yellow center line)
      const prevLaneX = car.laneX;
      let targetLaneX = yieldedToEmergency
        ? baseLaneX + (car.dirZ > 0 ? -1.1 : 1.1)
        : wantsToOvertake
          ? baseLaneX + (car.dirZ > 0 ? 1.15 : -1.15)
          : baseLaneX;
      if (onOceanDrive && car.vehicleClass !== 'bicycle') {
        targetLaneX = car.dirZ > 0
          ? Math.max(-4.35, Math.min(-1.95, targetLaneX))
          : Math.min(4.35, Math.max(1.95, targetLaneX));
      }
      car.laneX += (targetLaneX - car.laneX) * Math.min(1, dt * 4.2);

      // Yield to player OR nearby pedestrians ahead of bumper
      const frontX = car.laneX;
      const frontZ = car.z + car.dirZ * 4.4;
      const distToPlayer = Math.hypot(frontX - playerX, frontZ - playerZ);
      let shouldYieldToPedestrian = false;
      for (let pi = 0; pi < pedestrianPositions.length; pi++) {
        const ped = pedestrianPositions[pi];
        if (Math.hypot(frontX - ped.x, frontZ - ped.z) < 4.0) {
          shouldYieldToPedestrian = true;
          break;
        }
      }
      const shouldYieldToPlayer = distToPlayer < 4.8 || shouldYieldToPedestrian;

      const yieldSpeedScale = yieldedToEmergency ? 0.55 : 1.0;
      const desiredSpeed =
        !shouldStopForSignal && !shouldQueueBehindVehicle && !shouldYieldToPlayer
          ? car.baseSpeed * flow.speedFactor * yieldSpeedScale
          : 0;
      const damp = 1 - Math.exp(-(desiredSpeed === 0 ? 7.5 : 4.5) * dt);
      car.currentSpeed += (desiredSpeed - car.currentSpeed) * damp;
      if (car.currentSpeed < 0.05 && desiredSpeed === 0) car.currentSpeed = 0;
      car.z += car.dirZ * car.currentSpeed * dt;

      const minWrapZ = car.minZ ?? -116;
      const maxWrapZ = car.maxZ ?? 164;
      if (car.z > maxWrapZ) car.z = minWrapZ;
      if (car.z < minWrapZ) car.z = maxWrapZ;

      const carGroundY = onOceanDrive && Math.abs(car.z) < 170 ? 0 : groundHeightAt(car.laneX, car.z);
      car.mesh.position.set(car.laneX, carGroundY, car.z);

      // Steer vehicle mesh heading smoothly during lane changes instead of sideways crabbing
      const baseHeading = car.dirZ > 0 ? 0 : Math.PI;
      const lateralVel = dt > 0.0001 ? (car.laneX - prevLaneX) / dt : 0;
      const steerYaw = car.currentSpeed > 0.5
        ? Math.max(-0.22, Math.min(0.22, Math.atan2(lateralVel * car.dirZ, Math.max(2, car.currentSpeed))))
        : 0;
      car.mesh.rotation.y = baseHeading + steerYaw;
      updateVehicleWheelsAndSteer(car.mesh, car.currentSpeed, steerYaw * 2.2, dt);

      const civBrakeGlow = car.mesh.userData.brakeGlow as BrakeLightGlowAssembly | undefined;
      const civTailMat = car.mesh.userData.tailMat as THREE.MeshStandardMaterial | undefined;
      if (civBrakeGlow || civTailMat) {
        const isHardBrake =
          shouldStopForSignal || shouldQueueBehindVehicle || shouldYieldToPlayer;
        const isSlowing = car.currentSpeed < car.baseSpeed * 0.65;
        const brakeState = computeBrakeLightState({
          isBraking: isHardBrake,
          isReversing: false,
          isStoppedOrSlow: isSlowing,
          isParkedRunning: false,
        });
        if (civTailMat) civTailMat.emissiveIntensity = brakeState.emissiveIntensity;
        if (civBrakeGlow) civBrakeGlow.applyState(brakeState);
      }
    }

    // Update Crosswalk-Aware Pedestrians
    for (const ped of this.pedestrians) {
      // Wait at crosswalk edge (|Z| ≈ 9.2) if EW green would cross their path
      const approachingCrosswalk =
        (ped.dirZ > 0 && ped.z > -10.5 && ped.z < -8.8) ||
        (ped.dirZ < 0 && ped.z < 10.5 && ped.z > 8.8);
      const waitForCrosswalk = approachingCrosswalk && this.nsSignalState === 'red';

      if (!waitForCrosswalk) {
        ped.z += ped.dirZ * ped.speed * dt;
        if (ped.z > 82) {
          ped.dirZ = -1;
          ped.group.rotation.y = Math.PI;
        } else if (ped.z < -82) {
          ped.dirZ = 1;
          ped.group.rotation.y = 0;
        }
        ped.phase += ped.speed * 4.2 * dt;
        const swing = Math.sin(ped.phase) * 0.45;
        ped.leftLeg.rotation.x = swing;
        ped.rightLeg.rotation.x = -swing;
      } else {
        ped.leftLeg.rotation.x *= 0.85;
        ped.rightLeg.rotation.x *= 0.85;
      }

      ped.group.position.set(ped.sidewalkX, groundHeightAt(ped.sidewalkX, ped.z) + 0.14, ped.z);
    }
  }

  public dispose(scene: THREE.Scene) {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const roots: THREE.Object3D[] = [
      ...this.trafficCars.map((c) => c.mesh),
      ...this.pedestrians.map((p) => p.group),
    ];
    for (const root of roots) {
      scene.remove(root);
      root.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) geos.add(m.geometry);
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mats.add(mat));
          else mats.add(m.material);
        }
      });
    }
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    this.trafficCars.length = 0;
    this.pedestrians.length = 0;
  }
}

