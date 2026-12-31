import {
  IslandTransportServiceType,
  PersistentVehicleRecord,
  VehicleCategory,
  VehicleCustomizationState,
  VehicleDamageState,
  VehicleSimulationTier,
  VehicleSpec,
  VehicleWheelStyle,
} from '../../types/game';
import { GARAGE_VEHICLES } from '../world/cities/worldData';
import { ISLAND_SETTLEMENTS, sampleBiomeAndHeight } from '../world/islandGeography';

export const REQUIRED_16_VEHICLE_CATEGORIES: VehicleCategory[] = [
  'Sedan',
  'SUV',
  'Sports Car',
  'Supercar',
  'Luxury Car',
  'Muscle Car',
  'Pickup Truck',
  'Van',
  'Delivery Truck',
  'Heavy Truck',
  'Bus',
  'Taxi',
  'Motorcycle',
  'Emergency Vehicle',
  'Off-Road Vehicle',
  'Boat',
];

export interface PaintSwatchOption {
  id: string;
  name: string;
  paintHex: string;
  accentHex: string;
  price: number;
}

export const VEHICLE_PAINT_SWATCHES: PaintSwatchOption[] = [
  { id: 'crimson_gt', name: 'Ruby Crimson Metallic', paintHex: '#e11d48', accentHex: '#38bdf8', price: 850 },
  { id: 'ocean_cyan', name: 'Aethelgard Ocean Cyan', paintHex: '#0284c7', accentHex: '#22d3ee', price: 850 },
  { id: 'solar_amber', name: 'Solaris Gold Amber', paintHex: '#f59e0b', accentHex: '#f8fafc', price: 950 },
  { id: 'emerald_viper', name: 'Veridian Emerald Pearl', paintHex: '#10b981', accentHex: '#facc15', price: 950 },
  { id: 'midnight_royale', name: 'Midnight Royale Indigo', paintHex: '#1e1b4b', accentHex: '#fde047', price: 1200 },
  { id: 'matte_obsidian', name: 'Stealth Matte Obsidian', paintHex: '#0f172a', accentHex: '#ef4444', price: 1400 },
  { id: 'arctic_white', name: 'Glacier Arctic Pearl', paintHex: '#f8fafc', accentHex: '#0284c7', price: 900 },
  { id: 'racing_orange', name: 'Apex Sunset Orange', paintHex: '#f97316', accentHex: '#fef08a', price: 1100 },
  { id: 'taxi_yellow', name: 'Metro Cab Canary', paintHex: '#facc15', accentHex: '#0f172a', price: 700 },
  { id: 'tactical_olive', name: 'Timberline Trail Olive', paintHex: '#65a30d', accentHex: '#f97316', price: 950 },
  { id: 'marina_teal', name: 'Marina Wave Turquoise', paintHex: '#06b6d4', accentHex: '#f8fafc', price: 1050 },
  { id: 'copper_freight', name: 'Ironridge Bronze Copper', paintHex: '#b45309', accentHex: '#fbbf24', price: 850 },
];

export interface WheelStyleOption {
  style: VehicleWheelStyle;
  price: number;
  gripBonus: number;
  handlingBonus: number;
  spokeColorHex: number;
  rimAccentHex: number;
}

export const VEHICLE_WHEEL_OPTIONS: WheelStyleOption[] = [
  {
    style: 'Stock Alloy',
    price: 0,
    gripBonus: 0,
    handlingBonus: 0,
    spokeColorHex: 0xcbd5e1,
    rimAccentHex: 0x64748b,
  },
  {
    style: 'Forged Carbon',
    price: 2400,
    gripBonus: 0.04,
    handlingBonus: 0.35,
    spokeColorHex: 0x1e293b,
    rimAccentHex: 0x38bdf8,
  },
  {
    style: 'Chrome Dish',
    price: 1950,
    gripBonus: 0.02,
    handlingBonus: 0.2,
    spokeColorHex: 0xf8fafc,
    rimAccentHex: 0xe2e8f0,
  },
  {
    style: 'Off-Road Beadlock',
    price: 2200,
    gripBonus: 0.06,
    handlingBonus: 0.25,
    spokeColorHex: 0x475569,
    rimAccentHex: 0xf97316,
  },
  {
    style: 'Motorsport Gold',
    price: 2850,
    gripBonus: 0.05,
    handlingBonus: 0.45,
    spokeColorHex: 0xfacc15,
    rimAccentHex: 0xfef08a,
  },
];

export interface UpgradeStageDefinition {
  stage: number;
  label: string;
  price: number;
  statMultiplier: number;
}

export const PERFORMANCE_UPGRADE_STAGES: UpgradeStageDefinition[] = [
  { stage: 0, label: 'Factory Stock', price: 0, statMultiplier: 1.0 },
  { stage: 1, label: 'Stage 1 Street Spec', price: 1800, statMultiplier: 1.08 },
  { stage: 2, label: 'Stage 2 Sport Spec', price: 3900, statMultiplier: 1.16 },
  { stage: 3, label: 'Stage 3 Apex Race Spec', price: 6800, statMultiplier: 1.25 },
];

export function createDefaultCustomization(spec: VehicleSpec): VehicleCustomizationState {
  return {
    paintHex: spec.colorHex,
    accentHex: spec.accentHex,
    wheelStyle: 'Stock Alloy',
    engineStage: 0,
    brakeStage: 0,
    suspensionStage: 0,
    tireStage: 0,
  };
}

export function createPristineDamageState(): VehicleDamageState {
  return {
    bodyCondition: 100,
    paintCondition: 100,
    engineCondition: 100,
    tireCondition: 100,
  };
}

export function getOverallVehicleCondition(damage: VehicleDamageState): number {
  return Math.round(
    (damage.bodyCondition * 0.3 +
      damage.paintCondition * 0.15 +
      damage.engineCondition * 0.35 +
      damage.tireCondition * 0.2)
  );
}

export function applyVehicleImpactDamage(
  current: VehicleDamageState,
  impactSpeedMs: number,
  surfaceWearDelta = 0
): VehicleDamageState {
  const speedImpact = Math.max(0, impactSpeedMs - 2.2);
  const bodyLoss = speedImpact * 1.65;
  const paintLoss = speedImpact * 2.1 + surfaceWearDelta * 0.4;
  const engineLoss = speedImpact > 5 ? (speedImpact - 5) * 1.15 : speedImpact * 0.35;
  const tireLoss = speedImpact * 0.6 + surfaceWearDelta;

  return {
    bodyCondition: Number(Math.max(10, Math.min(100, current.bodyCondition - bodyLoss)).toFixed(1)),
    paintCondition: Number(Math.max(5, Math.min(100, current.paintCondition - paintLoss)).toFixed(1)),
    engineCondition: Number(Math.max(15, Math.min(100, current.engineCondition - engineLoss)).toFixed(1)),
    tireCondition: Number(Math.max(12, Math.min(100, current.tireCondition - tireLoss)).toFixed(1)),
  };
}

export function calculateVehicleRepairCost(
  damage: VehicleDamageState,
  vehiclePrice = 85000
): number {
  const bodyMissing = Math.max(0, 100 - damage.bodyCondition);
  const paintMissing = Math.max(0, 100 - damage.paintCondition);
  const engineMissing = Math.max(0, 100 - damage.engineCondition);
  const tireMissing = Math.max(0, 100 - damage.tireCondition);

  const totalMissing = bodyMissing + paintMissing + engineMissing + tireMissing;
  if (totalMissing <= 0.1) return 0;

  const valueScale = Math.max(0.6, Math.min(2.6, vehiclePrice / 90000));
  const rawCost =
    (bodyMissing * 14 + paintMissing * 8 + engineMissing * 22 + tireMissing * 12) * valueScale;

  return Math.max(25, Math.round(rawCost));
}

export function getDamagePerformanceMultipliers(damage: VehicleDamageState): {
  powerMultiplier: number;
  topSpeedMultiplier: number;
  gripMultiplier: number;
  brakeMultiplier: number;
  overallConditionPercent: number;
} {
  const engineRatio = Math.max(0.15, Math.min(1, damage.engineCondition / 100));
  const tireRatio = Math.max(0.12, Math.min(1, damage.tireCondition / 100));
  const bodyRatio = Math.max(0.1, Math.min(1, damage.bodyCondition / 100));

  return {
    powerMultiplier: Number((0.55 + 0.45 * engineRatio).toFixed(3)),
    topSpeedMultiplier: Number((0.62 + 0.28 * engineRatio + 0.1 * bodyRatio).toFixed(3)),
    gripMultiplier: Number((0.58 + 0.42 * tireRatio).toFixed(3)),
    brakeMultiplier: Number((0.6 + 0.4 * tireRatio).toFixed(3)),
    overallConditionPercent: getOverallVehicleCondition(damage),
  };
}

export function getCustomizedVehicleEffectiveStats(
  spec: VehicleSpec,
  customization?: VehicleCustomizationState,
  damage?: VehicleDamageState
): {
  topSpeedKmh: number;
  acceleration: number;
  handling: number;
  braking: number;
  engineMultiplier: number;
  brakeMultiplier: number;
  gripMultiplier: number;
  suspensionMultiplier: number;
} {
  const cust = customization ?? createDefaultCustomization(spec);
  const dmg = damage ?? createPristineDamageState();
  const dmgMult = getDamagePerformanceMultipliers(dmg);

  const engineStageMult = PERFORMANCE_UPGRADE_STAGES[cust.engineStage]?.statMultiplier ?? 1;
  const brakeStageMult = PERFORMANCE_UPGRADE_STAGES[cust.brakeStage]?.statMultiplier ?? 1;
  const suspensionStageMult = PERFORMANCE_UPGRADE_STAGES[cust.suspensionStage]?.statMultiplier ?? 1;
  const tireStageMult = PERFORMANCE_UPGRADE_STAGES[cust.tireStage]?.statMultiplier ?? 1;
  const wheelOpt =
    VEHICLE_WHEEL_OPTIONS.find((w) => w.style === cust.wheelStyle) ?? VEHICLE_WHEEL_OPTIONS[0];

  const engineMultiplier = Number((engineStageMult * dmgMult.powerMultiplier).toFixed(3));
  const brakeMultiplier = Number((brakeStageMult * dmgMult.brakeMultiplier).toFixed(3));
  const gripMultiplier = Number(
    ((tireStageMult + wheelOpt.gripBonus) * dmgMult.gripMultiplier).toFixed(3)
  );
  const suspensionMultiplier = Number(suspensionStageMult.toFixed(3));

  return {
    topSpeedKmh: Math.round(spec.topSpeedKmh * (1 + (engineStageMult - 1) * 0.65) * dmgMult.topSpeedMultiplier),
    acceleration: Number(
      Math.min(10, spec.acceleration * engineStageMult * dmgMult.powerMultiplier).toFixed(1)
    ),
    handling: Number(
      Math.min(
        10,
        (spec.handling * (0.5 * suspensionStageMult + 0.5 * tireStageMult) + wheelOpt.handlingBonus) *
          dmgMult.gripMultiplier
      ).toFixed(1)
    ),
    braking: Number(
      Math.min(10, spec.braking * brakeStageMult * dmgMult.brakeMultiplier).toFixed(1)
    ),
    engineMultiplier,
    brakeMultiplier,
    gripMultiplier,
    suspensionMultiplier,
  };
}

export function getVehicleSimulationTier(distanceMeters: number): VehicleSimulationTier {
  if (distanceMeters < 85) return 'nearby_full';
  if (distanceMeters < 260) return 'medium_sim';
  if (distanceMeters < 750) return 'distant_lod';
  return 'unloaded_persistent';
}

export interface WorldParkingBay {
  bayId: string;
  label: string;
  specId: string;
  x: number;
  y: number;
  z: number;
  heading: number;
}

export const WORLD_PERSISTENT_VEHICLE_BAYS: WorldParkingBay[] = [
  {
    bayId: 'bay_player_primary',
    label: 'Ocean Drive Promenade Bay #1',
    specId: 'valkyrie_gt',
    x: 2,
    y: 0,
    z: 12,
    heading: 0,
  },
  {
    bayId: 'bay_showroom_supercar',
    label: 'Apex Luxury Showroom Forecourt',
    specId: 'obsidian_v12',
    x: 22,
    y: 0,
    z: -7,
    heading: Math.PI,
  },
  {
    bayId: 'bay_showroom_sports',
    label: 'Apex Luxury Showroom East Bay',
    specId: 'solaris_rs',
    x: 29,
    y: 0,
    z: -7,
    heading: Math.PI,
  },
  {
    bayId: 'bay_corporate_sedan',
    label: 'Aethelgard Bay Tower Executive Drop-Off',
    specId: 'metrovale_sedan',
    x: -24,
    y: 0,
    z: -7,
    heading: 0,
  },
  {
    bayId: 'bay_veridian_suv',
    label: 'Veridian Lofts Resident Parking',
    specId: 'titan_suv',
    x: -38,
    y: 0,
    z: -7,
    heading: 0,
  },
  {
    bayId: 'bay_hotel_luxury',
    label: 'Azure Palms Grand Hotel VIP Valet',
    specId: 'enus_deity_lux',
    x: -24,
    y: 0,
    z: 7,
    heading: Math.PI,
  },
  {
    bayId: 'bay_galleria_muscle',
    label: 'Coral Galleria Boulevard Curb',
    specId: 'dominator_gtx',
    x: 22,
    y: 0,
    z: 7,
    heading: 0,
  },
  {
    bayId: 'bay_fuel_pickup',
    label: 'Vice Bay Fuel & Service Plaza Bay',
    specId: 'caracara_pickup',
    x: -16,
    y: 0,
    z: 24,
    heading: Math.PI * 0.5,
  },
  {
    bayId: 'bay_service_van',
    label: 'Harbor Trade Center Logistics Dock',
    specId: 'pony_cargo_van',
    x: 34,
    y: 0,
    z: 24,
    heading: -Math.PI * 0.5,
  },
  {
    bayId: 'bay_delivery_truck',
    label: 'Central Market Freight Loading Zone',
    specId: 'maibatsu_delivery',
    x: 42,
    y: 0,
    z: 14,
    heading: Math.PI,
  },
  {
    bayId: 'bay_heavy_hauler',
    label: 'Northern Causeway Freight Staging Bay',
    specId: 'ironworks_hauler',
    x: -12,
    y: 0,
    z: -48,
    heading: 0,
  },
  {
    bayId: 'bay_transit_bus',
    label: 'Ocean Drive Central Bus Terminal',
    specId: 'vice_city_bus',
    x: 12,
    y: 0,
    z: -4,
    heading: Math.PI * 0.5,
  },
  {
    bayId: 'bay_yellow_taxi',
    label: 'Ocean Drive Taxi Dispatch Stand',
    specId: 'vice_yellow_taxi',
    x: -12,
    y: 0,
    z: 4,
    heading: -Math.PI * 0.5,
  },
  {
    bayId: 'bay_streetfighter_moto',
    label: 'Boardwalk Café Two-Wheel Rack',
    specId: 'apex_streetfighter',
    x: 16,
    y: 0,
    z: 12,
    heading: Math.PI * 0.25,
  },
  {
    bayId: 'bay_police_interceptor',
    label: 'Vice Bay Precinct Emergency Standby',
    specId: 'vice_interceptor',
    x: -44,
    y: 0,
    z: 12,
    heading: 0,
  },
  {
    bayId: 'bay_offroad_4x4',
    label: 'Emerald Ridge Trailhead Outpost',
    specId: 'kamacho_trail_4x4',
    x: -54,
    y: 0,
    z: -36,
    heading: Math.PI * 0.2,
  },
  {
    bayId: 'bay_marina_boat',
    label: 'Vice Bay Marina Pier Slip #1 (Water)',
    specId: 'corsair_marina_boat',
    x: 0,
    y: -0.35,
    z: 86,
    heading: Math.PI,
  },
];

export function createInitialPersistentVehicleFleet(
  observerX = 0,
  observerZ = 14
): PersistentVehicleRecord[] {
  return WORLD_PERSISTENT_VEHICLE_BAYS.map((bay, idx) => {
    const spec =
      GARAGE_VEHICLES.find((v) => v.id === bay.specId) ?? GARAGE_VEHICLES[0];
    const dist = Math.hypot(bay.x - observerX, bay.z - observerZ);
    return {
      instanceId: `persist_veh_${idx + 1}_${spec.id}`,
      specId: spec.id,
      name: spec.name,
      category: spec.category,
      x: bay.x,
      y: bay.y,
      z: bay.z,
      heading: bay.heading,
      speed: 0,
      fuelPercent: 100,
      ownedByPlayer: spec.unlocked,
      occupiedByPlayer: bay.bayId === 'bay_player_primary',
      parkedLocationLabel: bay.label,
      simulationTier: getVehicleSimulationTier(dist),
      damage: createPristineDamageState(),
      customization: createDefaultCustomization(spec),
    };
  });
}

export function updatePersistentFleetTiers(
  fleet: PersistentVehicleRecord[],
  observerX: number,
  observerZ: number
): PersistentVehicleRecord[] {
  return fleet.map((veh) => {
    const dist = Math.hypot(veh.x - observerX, veh.z - observerZ);
    const nextTier = getVehicleSimulationTier(dist);
    if (veh.simulationTier === nextTier) return veh;
    return {
      ...veh,
      simulationTier: nextTier,
    };
  });
}

export function syncVehicleStateInPersistentFleet(
  fleet: PersistentVehicleRecord[],
  specId: string,
  patch: Partial<
    Pick<
      PersistentVehicleRecord,
      | 'x'
      | 'y'
      | 'z'
      | 'heading'
      | 'speed'
      | 'fuelPercent'
      | 'ownedByPlayer'
      | 'occupiedByPlayer'
      | 'parkedLocationLabel'
      | 'damage'
      | 'customization'
    >
  >,
  observerX?: number,
  observerZ?: number
): PersistentVehicleRecord[] {
  let matched = false;
  const updated = fleet.map((record) => {
    if (record.specId !== specId) {
      if (patch.occupiedByPlayer && record.occupiedByPlayer) {
        return { ...record, occupiedByPlayer: false, speed: 0 };
      }
      return record;
    }
    matched = true;
    const nextX = patch.x ?? record.x;
    const nextZ = patch.z ?? record.z;
    const obsX = observerX ?? nextX;
    const obsZ = observerZ ?? nextZ;
    const tier = getVehicleSimulationTier(Math.hypot(nextX - obsX, nextZ - obsZ));
    return {
      ...record,
      ...patch,
      x: nextX,
      z: nextZ,
      simulationTier: tier,
    };
  });

  if (!matched) {
    const spec = GARAGE_VEHICLES.find((v) => v.id === specId) ?? GARAGE_VEHICLES[0];
    const x = patch.x ?? 2;
    const z = patch.z ?? 12;
    const obsX = observerX ?? x;
    const obsZ = observerZ ?? z;
    updated.push({
      instanceId: `persist_veh_dyn_${spec.id}`,
      specId: spec.id,
      name: spec.name,
      category: spec.category,
      x,
      y: patch.y ?? 0,
      z,
      heading: patch.heading ?? 0,
      speed: patch.speed ?? 0,
      fuelPercent: patch.fuelPercent ?? 100,
      ownedByPlayer: patch.ownedByPlayer ?? true,
      occupiedByPlayer: patch.occupiedByPlayer ?? false,
      parkedLocationLabel: patch.parkedLocationLabel ?? 'Player Custom Drop-Off',
      simulationTier: getVehicleSimulationTier(Math.hypot(x - obsX, z - obsZ)),
      damage: patch.damage ?? createPristineDamageState(),
      customization: patch.customization ?? createDefaultCustomization(spec),
    });
  }

  return updated;
}

export interface IslandTransportOption {
  id: string;
  serviceType: IslandTransportServiceType;
  serviceLabel: string;
  routeLineName: string;
  destinationSettlementId: string;
  destinationName: string;
  destinationZone: string;
  fareCredits: number;
  travelTimeMinutes: number;
  distanceMeters: number;
  dropOffPos: { x: number; y: number; z: number };
  bringsActiveVehicle: boolean;
}

const HARBOR_CAPABLE_SETTLEMENT_IDS = new Set<string>([
  'vice_bay_city',
  'port_royale_harbor',
  'oceanview_bay',
  'paradise_beach',
  'silver_sands_beach',
  'eastern_frontier',
  'zenith_lake',
  'riverview_town',
]);

const AIRPORT_HUB_SETTLEMENT_IDS = new Set<string>([
  'urbanverse_airport',
  'vice_bay_city',
  'metrovale_city',
  'frostpeak_mountains',
  'dreamland_entertainment',
  'port_royale_harbor',
]);

export function getIslandTransportOptions(
  originX: number,
  originZ: number,
  filterServiceType?: IslandTransportServiceType
): IslandTransportOption[] {
  const options: IslandTransportOption[] = [];

  for (const settlement of ISLAND_SETTLEMENTS) {
    const distMeters = Math.round(Math.hypot(settlement.x - originX, settlement.z - originZ));
    const groundY = Number(
      Math.max(0, sampleBiomeAndHeight(settlement.x, settlement.z).height).toFixed(2)
    );
    const dropOffPos = { x: settlement.x, y: groundY, z: settlement.z };

    // 1. Island Intercity Bus Network (serves all 25 settlements)
    const busFare = Math.max(15, Math.min(95, Math.round(15 + distMeters * 0.003)));
    const busMinutes = Math.max(2, Math.round(distMeters / 650));
    options.push({
      id: `bus_${settlement.id}`,
      serviceType: 'bus',
      serviceLabel: 'Island Transit Coach',
      routeLineName:
        settlement.zoneId.includes('northpoint')
          ? 'Route 202 Alpine–Metro Express'
          : settlement.zoneId.includes('sunridge')
            ? 'Route 303 West Coast Line'
            : 'Route 101 Metropolitan Loop',
      destinationSettlementId: settlement.id,
      destinationName: settlement.name,
      destinationZone: settlement.subtitle,
      fareCredits: busFare,
      travelTimeMinutes: busMinutes,
      distanceMeters: distMeters,
      dropOffPos,
      bringsActiveVehicle: false,
    });

    // 2. Island Yellow Cab Taxi Dispatch (serves all 25 settlements door-to-door)
    const taxiFare = Math.max(35, Math.min(340, Math.round(35 + distMeters * 0.012)));
    const taxiMinutes = Math.max(1, Math.round(distMeters / 950));
    options.push({
      id: `taxi_${settlement.id}`,
      serviceType: 'taxi',
      serviceLabel: 'Vice Bay Yellow Cab Dispatch',
      routeLineName: 'Direct Express Taxi Service',
      destinationSettlementId: settlement.id,
      destinationName: settlement.name,
      destinationZone: settlement.subtitle,
      fareCredits: taxiFare,
      travelTimeMinutes: taxiMinutes,
      distanceMeters: distMeters,
      dropOffPos,
      bringsActiveVehicle: false,
    });

    // 3. Airport Shuttle & Regional Commuter Flight
    if (AIRPORT_HUB_SETTLEMENT_IDS.has(settlement.id)) {
      const airFare = settlement.id === 'urbanverse_airport' ? 120 : 220;
      const airMinutes = Math.max(1, Math.round(distMeters / 2400));
      options.push({
        id: `airport_${settlement.id}`,
        serviceType: 'airport',
        serviceLabel: 'Urbanverse Air & Executive Shuttle',
        routeLineName:
          settlement.id === 'urbanverse_airport'
            ? 'Runway Terminal 1 Express'
            : 'Island Regional Helipad & Air Charter',
        destinationSettlementId: settlement.id,
        destinationName: settlement.name,
        destinationZone: settlement.subtitle,
        fareCredits: airFare,
        travelTimeMinutes: airMinutes,
        distanceMeters: distMeters,
        dropOffPos,
        bringsActiveVehicle: false,
      });
    }

    // 4. Harbour Ferry & Fast Water-Taxi Network
    if (HARBOR_CAPABLE_SETTLEMENT_IDS.has(settlement.id)) {
      const boatFare = Math.max(60, Math.min(210, Math.round(60 + distMeters * 0.007)));
      const boatMinutes = Math.max(2, Math.round(distMeters / 1100));
      options.push({
        id: `harbor_boat_${settlement.id}`,
        serviceType: 'harbor_boat',
        serviceLabel: 'Maritime Harbor Water-Taxi & Ferry',
        routeLineName: 'Coastal & Waterway Clipper',
        destinationSettlementId: settlement.id,
        destinationName: settlement.name,
        destinationZone: settlement.subtitle,
        fareCredits: boatFare,
        travelTimeMinutes: boatMinutes,
        distanceMeters: distMeters,
        dropOffPos,
        bringsActiveVehicle: false,
      });
    }
  }

  return filterServiceType
    ? options.filter((opt) => opt.serviceType === filterServiceType)
    : options;
}

export interface ShowroomDisplayBay {
  bayId: string;
  showroomId: string;
  showroomName: string;
  specId: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  isIndoor: boolean;
  exitSpawn: { x: number; z: number; heading: number };
}

export interface VehicleShowroomDefinition {
  id: string;
  name: string;
  district: string;
  settlementId: string;
  entranceX: number;
  entranceZ: number;
  mapDescription: string;
  buildingId?: string;
}

export const VEHICLE_SHOWROOMS: VehicleShowroomDefinition[] = [
  {
    id: 'showroom_apex_vice_bay',
    name: 'Apex Luxury Motors',
    district: 'Vice Bay · Ocean Drive Promenade',
    settlementId: 'vice_bay_city',
    entranceX: 16.5,
    entranceZ: -20,
    mapDescription: 'Walk-in glass showroom featuring supercars, sports coupés, and luxury flagships.',
    buildingId: 'bldg_apex_showroom',
  },
  {
    id: 'showroom_metrovale',
    name: 'Metrovale Executive Motors',
    district: 'Metrovale City · Business District',
    settlementId: 'metrovale_city',
    entranceX: -2375,
    entranceZ: -5400,
    mapDescription: 'Regional executive sedan and all-wheel SUV showroom pavilion.',
  },
  {
    id: 'showroom_sunridge',
    name: 'Sunridge Trail & Pickup Outpost',
    district: 'Sunridge Hills · Mountain Foothills',
    settlementId: 'sunridge_hills',
    entranceX: -13575,
    entranceZ: 5400,
    mapDescription: 'All-terrain 4x4 trucks and trail crawlers displayed outdoors.',
  },
  {
    id: 'showroom_port_royale',
    name: 'Port Royale Marine & Speed Bay',
    district: 'Port Royale Harbor',
    settlementId: 'port_royale_harbor',
    entranceX: -80,
    entranceZ: 7400,
    mapDescription: 'Coastal harbor marine showroom for performance bikes and offshore boats.',
  },
];

export const SHOWROOM_DISPLAY_BAYS: ShowroomDisplayBay[] = [
  {
    bayId: 'sr_apex_obsidian_v12',
    showroomId: 'showroom_apex_vice_bay',
    showroomName: 'Apex Luxury Motors',
    specId: 'obsidian_v12',
    x: 22.5,
    y: 0.16,
    z: -25.4,
    heading: Math.PI * 0.18,
    isIndoor: true,
    exitSpawn: { x: 10.5, z: -20, heading: -Math.PI * 0.5 },
  },
  {
    bayId: 'sr_apex_solaris_rs',
    showroomId: 'showroom_apex_vice_bay',
    showroomName: 'Apex Luxury Motors',
    specId: 'solaris_rs',
    x: 32.0,
    y: 0.16,
    z: -25.4,
    heading: -Math.PI * 0.22,
    isIndoor: true,
    exitSpawn: { x: 10.5, z: -20, heading: -Math.PI * 0.5 },
  },
  {
    bayId: 'sr_apex_enus_deity',
    showroomId: 'showroom_apex_vice_bay',
    showroomName: 'Apex Luxury Motors',
    specId: 'enus_deity_lux',
    x: 32.0,
    y: 0.16,
    z: -14.6,
    heading: -Math.PI * 0.78,
    isIndoor: true,
    exitSpawn: { x: 10.5, z: -20, heading: -Math.PI * 0.5 },
  },
  {
    bayId: 'sr_apex_dominator_gtx',
    showroomId: 'showroom_apex_vice_bay',
    showroomName: 'Apex Luxury Motors',
    specId: 'dominator_gtx',
    x: 22.5,
    y: 0.16,
    z: -14.6,
    heading: Math.PI * 0.82,
    isIndoor: true,
    exitSpawn: { x: 10.5, z: -20, heading: -Math.PI * 0.5 },
  },
  {
    bayId: 'sr_metrovale_sovereign',
    showroomId: 'showroom_metrovale',
    showroomName: 'Metrovale Executive Motors',
    specId: 'metrovale_sedan',
    x: -2364,
    y: 8.16,
    z: -5406,
    heading: -0.45,
    isIndoor: false,
    exitSpawn: { x: -2382, z: -5394, heading: 0 },
  },
  {
    bayId: 'sr_metrovale_titan',
    showroomId: 'showroom_metrovale',
    showroomName: 'Metrovale Executive Motors',
    specId: 'titan_suv',
    x: -2364,
    y: 8.16,
    z: -5394,
    heading: -2.55,
    isIndoor: false,
    exitSpawn: { x: -2382, z: -5394, heading: 0 },
  },
  {
    bayId: 'sr_sunridge_kamacho',
    showroomId: 'showroom_sunridge',
    showroomName: 'Sunridge Trail & Pickup Outpost',
    specId: 'kamacho_trail_4x4',
    x: -13564,
    y: 28.16,
    z: 5394,
    heading: -0.45,
    isIndoor: false,
    exitSpawn: { x: -13582, z: 5406, heading: 0 },
  },
  {
    bayId: 'sr_sunridge_caracara',
    showroomId: 'showroom_sunridge',
    showroomName: 'Sunridge Trail & Pickup Outpost',
    specId: 'caracara_pickup',
    x: -13564,
    y: 28.16,
    z: 5406,
    heading: -2.4,
    isIndoor: false,
    exitSpawn: { x: -13582, z: 5406, heading: 0 },
  },
  {
    bayId: 'sr_port_streetfighter',
    showroomId: 'showroom_port_royale',
    showroomName: 'Port Royale Marine & Speed Bay',
    specId: 'apex_streetfighter',
    x: -68,
    y: 2.66,
    z: 7394,
    heading: -0.4,
    isIndoor: false,
    exitSpawn: { x: -86, z: 7408, heading: 0 },
  },
  {
    bayId: 'sr_port_corsair_boat',
    showroomId: 'showroom_port_royale',
    showroomName: 'Port Royale Marine & Speed Bay',
    specId: 'corsair_marina_boat',
    x: -68,
    y: 2.66,
    z: 7406,
    heading: -2.5,
    isIndoor: false,
    exitSpawn: { x: 0, z: 86, heading: Math.PI },
  },
];

export function findNearestShowroomDisplayBay(
  x: number,
  z: number,
  maxRadius = 4.6
): ShowroomDisplayBay | null {
  let best: ShowroomDisplayBay | null = null;
  let bestDist = maxRadius;
  for (const bay of SHOWROOM_DISPLAY_BAYS) {
    const d = Math.hypot(bay.x - x, bay.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = bay;
    }
  }
  return best;
}

