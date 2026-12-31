import {
  SurfaceType,
  VehicleCategory,
} from '../../types/game';
import {
  VehicleCategoryGroup,
  VehicleSilhouetteArchetype,
  UnifiedVehicleAssetRecord,
} from './vehicleAssetRegistry';
import { WATER_SURFACE_Y } from '../physics/PhysicsEngine';

export type SuspensionArchitecture =
  | 'double_wishbone'
  | 'macpherson_strut'
  | 'multi_link'
  | 'solid_axle'
  | 'leaf_spring_heavy'
  | 'long_travel_offroad'
  | 'telescopic_fork_moto'
  | 'rigid_bicycle'
  | 'hydrostatic_tracks'
  | 'marine_hull'
  | 'oleo_landing_gear'
  | 'skid_landing_gear';

export interface UnifiedSurfaceProfile {
  surface: SurfaceType | 'rock' | 'dirt';
  gripMultiplier: number;
  rollingResistance: number;
  brakeEfficiency: number;
  bumpAmplitudeM: number;
}

export const UNIFIED_SURFACE_PROFILES: Record<SurfaceType | 'rock' | 'dirt', UnifiedSurfaceProfile> = {
  asphalt: { surface: 'asphalt', gripMultiplier: 1.0, rollingResistance: 0.015, brakeEfficiency: 1.0, bumpAmplitudeM: 0.008 },
  concrete: { surface: 'concrete', gripMultiplier: 0.96, rollingResistance: 0.018, brakeEfficiency: 0.95, bumpAmplitudeM: 0.01 },
  wet_road: { surface: 'wet_road', gripMultiplier: 0.74, rollingResistance: 0.02, brakeEfficiency: 0.74, bumpAmplitudeM: 0.008 },
  gravel: { surface: 'gravel', gripMultiplier: 0.72, rollingResistance: 0.045, brakeEfficiency: 0.76, bumpAmplitudeM: 0.045 },
  dirt: { surface: 'dirt', gripMultiplier: 0.7, rollingResistance: 0.052, brakeEfficiency: 0.74, bumpAmplitudeM: 0.055 },
  grass: { surface: 'grass', gripMultiplier: 0.74, rollingResistance: 0.042, brakeEfficiency: 0.78, bumpAmplitudeM: 0.04 },
  sand: { surface: 'sand', gripMultiplier: 0.6, rollingResistance: 0.078, brakeEfficiency: 0.7, bumpAmplitudeM: 0.05 },
  mud: { surface: 'mud', gripMultiplier: 0.48, rollingResistance: 0.098, brakeEfficiency: 0.56, bumpAmplitudeM: 0.07 },
  rock: { surface: 'rock', gripMultiplier: 0.82, rollingResistance: 0.036, brakeEfficiency: 0.84, bumpAmplitudeM: 0.085 },
  snow_road: { surface: 'snow_road', gripMultiplier: 0.54, rollingResistance: 0.058, brakeEfficiency: 0.54, bumpAmplitudeM: 0.032 },
  slippery: { surface: 'slippery', gripMultiplier: 0.44, rollingResistance: 0.012, brakeEfficiency: 0.45, bumpAmplitudeM: 0.005 },
  water: { surface: 'water', gripMultiplier: 0.35, rollingResistance: 0.22, brakeEfficiency: 0.35, bumpAmplitudeM: 0.14 },
};

export interface UnifiedVehiclePhysicsProfile {
  profileId: string;
  archetype: VehicleSilhouetteArchetype;
  categoryGroup: VehicleCategoryGroup;
  suspensionType: SuspensionArchitecture;
  baseMassKg: number;
  maxLoadKg: number;
  wheelbaseM: number;
  trackWidthM: number;
  cgHeightM: number;
  springRate: number;
  damperRate: number;
  maxTravelM: number;
  maxSteerRad: number;
  understeerFactor: number;
  rollGradient: number;
  pitchGradient: number;
  offRoadBonus: number;
  hasAbs: boolean;
  hasRegenBraking: boolean;
  trailerCapable: boolean;
  isTwoWheeler: boolean;
  isBicycle: boolean;
  isWatercraft: boolean;
  isSubmersible: boolean;
  isAircraft: boolean;
  isRotorcraft: boolean;
  isGlider: boolean;
}

export function getUnifiedPhysicsProfile(
  record: Pick<UnifiedVehicleAssetRecord, 'archetype' | 'categoryGroup' | 'massKg' | 'cargoCapacityKg' | 'dimensions' | 'isElectric' | 'drivetrain'>
): UnifiedVehiclePhysicsProfile {
  const a = record.archetype;
  const g = record.categoryGroup;

  const isBicycle = a.startsWith('bicycle_');
  const isTwoWheeler = g === 'two_wheeler';
  const isWatercraft = g === 'marine';
  const isSubmersible = a === 'submersible';
  const isAircraft = g === 'aviation' && a !== 'ground_support';
  const isRotorcraft = a === 'helicopter' || a === 'helicopter_rescue';
  const isGlider = a === 'glider';

  let suspensionType: SuspensionArchitecture = 'macpherson_strut';
  let springRate = 32;
  let damperRate = 9.5;
  let maxTravelM = 0.18;
  let understeerFactor = 0.18;
  let offRoadBonus = 0.04;

  if (isBicycle) {
    suspensionType = a === 'bicycle_mountain' ? 'telescopic_fork_moto' : 'rigid_bicycle';
    springRate = a === 'bicycle_mountain' ? 28 : 95;
    damperRate = a === 'bicycle_mountain' ? 8 : 22;
    maxTravelM = a === 'bicycle_mountain' ? 0.14 : 0.02;
    offRoadBonus = a === 'bicycle_mountain' ? 0.25 : -0.12;
  } else if (isTwoWheeler) {
    suspensionType = 'telescopic_fork_moto';
    springRate = a === 'dirt_bike' ? 26 : 38;
    damperRate = 10.2;
    maxTravelM = a === 'dirt_bike' ? 0.28 : 0.14;
    offRoadBonus = a === 'dirt_bike' ? 0.34 : 0.0;
  } else if (isWatercraft) {
    suspensionType = 'marine_hull';
    springRate = 16;
    damperRate = 6.2;
    maxTravelM = 0.55;
  } else if (isAircraft) {
    suspensionType = isRotorcraft ? 'skid_landing_gear' : 'oleo_landing_gear';
    springRate = 40;
    damperRate = 12;
    maxTravelM = 0.25;
  } else if (a === 'supercar' || a === 'hypercar' || a === 'formula_racer') {
    suspensionType = 'double_wishbone';
    springRate = 48;
    damperRate = 12.8;
    maxTravelM = 0.1;
    understeerFactor = 0.06;
    offRoadBonus = -0.14;
  } else if (a === 'sports_car' || a === 'electric_gt' || a === 'luxury_sedan') {
    suspensionType = 'multi_link';
    springRate = 38;
    damperRate = 10.6;
    maxTravelM = 0.14;
    understeerFactor = 0.12;
    offRoadBonus = -0.04;
  } else if (a === 'offroad_4x4' || a === 'pickup' || a === 'atv_utv' || a === 'dune_buggy' || a === 'rally_car') {
    suspensionType = 'long_travel_offroad';
    springRate = 24;
    damperRate = 8.4;
    maxTravelM = 0.34;
    understeerFactor = 0.2;
    offRoadBonus = 0.36;
  } else if (a === 'excavator' || a === 'bulldozer') {
    suspensionType = 'hydrostatic_tracks';
    springRate = 55;
    damperRate = 15;
    maxTravelM = 0.12;
    offRoadBonus = 0.42;
  } else if (
    g === 'transit_commercial' ||
    a === 'dump_truck' ||
    a === 'mixer_truck' ||
    a === 'concrete_pump' ||
    a === 'fire_engine'
  ) {
    suspensionType = 'leaf_spring_heavy';
    springRate = 23;
    damperRate = 7.4;
    maxTravelM = 0.22;
    understeerFactor = 0.32;
    offRoadBonus = 0.08;
  } else if (a === 'suv' || a === 'police_suv') {
    suspensionType = 'solid_axle';
    springRate = 28;
    damperRate = 8.8;
    maxTravelM = 0.24;
    offRoadBonus = 0.24;
  }

  return {
    profileId: `phys_${a}`,
    archetype: a,
    categoryGroup: g,
    suspensionType,
    baseMassKg: Math.max(5, record.massKg),
    maxLoadKg: record.cargoCapacityKg,
    wheelbaseM: record.dimensions.wheelbaseM,
    trackWidthM: record.dimensions.trackWidthM,
    cgHeightM: record.dimensions.heightM * (a === 'double_decker_bus' ? 0.36 : 0.34),
    springRate,
    damperRate,
    maxTravelM,
    maxSteerRad: isTwoWheeler ? 0.72 : a === 'city_bus' || a === 'double_decker_bus' ? 0.44 : 0.56,
    understeerFactor,
    rollGradient: isTwoWheeler ? -0.22 : a === 'supercar' || a === 'hypercar' ? 0.042 : a === 'double_decker_bus' ? 0.115 : 0.072,
    pitchGradient: isAircraft ? 0.22 : a === 'supercar' ? 0.028 : 0.048,
    offRoadBonus,
    hasAbs: !isBicycle && !isWatercraft && a !== 'classic_coupe',
    hasRegenBraking: record.isElectric,
    trailerCapable: a === 'semi_tractor' || a === 'pickup' || a === 'tractor' || a === 'flatbed_truck',
    isTwoWheeler,
    isBicycle,
    isWatercraft,
    isSubmersible,
    isAircraft,
    isRotorcraft,
    isGlider,
  };
}

export interface UnifiedVehicleDynamicsState {
  speedMps: number;
  headingRad: number;
  altitudeM: number;
  submergeDepthM: number;
  verticalSpeedMps: number;
  pitchRad: number;
  rollRad: number;
  leanAngleRad: number;
  suspensionCompressionM: number;
  suspensionVelocityMps: number;
  trailerHitchAngleRad: number;
  gear: number;
  rpmRatio: number;
  energyPercent: number;
  brakeTempNormalized: number;
  absActive: boolean;
  regenActive: boolean;
  pedalPhaseRad: number;
  loadedCargoKg: number;
  passengerCount: number;
}

export function createInitialDynamicsState(): UnifiedVehicleDynamicsState {
  return {
    speedMps: 0,
    headingRad: 0,
    altitudeM: 0,
    submergeDepthM: 0,
    verticalSpeedMps: 0,
    pitchRad: 0,
    rollRad: 0,
    leanAngleRad: 0,
    suspensionCompressionM: 0,
    suspensionVelocityMps: 0,
    trailerHitchAngleRad: 0,
    gear: 1,
    rpmRatio: 0.1,
    energyPercent: 100,
    brakeTempNormalized: 0,
    absActive: false,
    regenActive: false,
    pedalPhaseRad: 0,
    loadedCargoKg: 0,
    passengerCount: 1,
  };
}

/**
 * Pure fixed-timestep unified physics step for all vehicle categories (Phases 62–67 & 69).
 */
export function stepUnifiedVehicleDynamics(params: {
  profile: UnifiedVehiclePhysicsProfile;
  state: UnifiedVehicleDynamicsState;
  throttle: number; // -1..1
  steer: number; // -1..1
  brake: boolean;
  altitudeInput: number; // -1..1 (climb/surface vs descend/dive)
  surface: SurfaceType | 'rock' | 'dirt';
  windSpeedMps?: number;
  weatherTraction?: number;
  elapsedSec?: number;
  damageMultiplier?: number;
  dt: number;
}): UnifiedVehicleDynamicsState {
  const {
    profile,
    state: prev,
    throttle,
    steer,
    brake,
    altitudeInput,
    surface,
    windSpeedMps = 0,
    weatherTraction = 1.0,
    elapsedSec = 0,
    damageMultiplier = 1.0,
    dt: rawDt,
  } = params;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  const surf = UNIFIED_SURFACE_PROFILES[surface] ?? UNIFIED_SURFACE_PROFILES.asphalt;

  const effectiveMass =
    profile.baseMassKg +
    Math.min(profile.maxLoadKg, prev.loadedCargoKg) +
    prev.passengerCount * 75;
  const loadRatio = effectiveMass / Math.max(1, profile.baseMassKg);

  const isOffRoad =
    surface === 'gravel' ||
    surface === 'dirt' ||
    surface === 'sand' ||
    surface === 'mud' ||
    surface === 'grass' ||
    surface === 'rock' ||
    surface === 'snow_road';

  const grip = Math.max(
    0.22,
    Math.min(1.25, (surf.gripMultiplier * weatherTraction + (isOffRoad ? profile.offRoadBonus : 0)) * damageMultiplier)
  );

  let speedMps = prev.speedMps;
  let headingRad = prev.headingRad;
  let altitudeM = prev.altitudeM;
  let submergeDepthM = prev.submergeDepthM;
  let verticalSpeedMps = prev.verticalSpeedMps;
  let pitchRad = prev.pitchRad;
  let rollRad = prev.rollRad;
  let leanAngleRad = prev.leanAngleRad;
  let trailerHitchAngleRad = prev.trailerHitchAngleRad;
  let absActive = false;
  let regenActive = false;
  let pedalPhaseRad = prev.pedalPhaseRad;
  let energyPercent = prev.energyPercent;
  let brakeTempNormalized = Math.max(0, prev.brakeTempNormalized - dt * 0.14);

  // Longitudinal propulsion & braking
  const baseAccel = profile.isBicycle
    ? 3.2
    : profile.isGlider
      ? 0.4
      : profile.isAircraft
        ? 14.5
        : profile.isWatercraft
          ? 7.5
          : 11.5;
  const accelEff = (baseAccel / Math.pow(loadRatio, 0.45)) * (profile.isWatercraft || profile.isAircraft ? 1.0 : grip);

  if (brake) {
    const decel = (profile.isWatercraft ? 4.5 : 14.0) * surf.brakeEfficiency * grip;
    absActive = profile.hasAbs && Math.abs(speedMps) > 4.5 && grip < 0.85;
    regenActive = profile.hasRegenBraking && Math.abs(speedMps) > 1.2;
    const decelFactor = absActive ? 0.92 : 1.0;
    const sign = Math.sign(speedMps);
    speedMps = Math.abs(speedMps) <= decel * decelFactor * dt ? 0 : speedMps - sign * decel * decelFactor * dt;
    brakeTempNormalized = Math.min(1, brakeTempNormalized + dt * 0.35);
    if (regenActive) {
      energyPercent = Math.min(100, energyPercent + dt * 0.08);
    }
  } else if (Math.abs(throttle) > 0.02) {
    if (profile.isGlider && altitudeM > 0.5) {
      speedMps += 0.2 * dt; // Glider converts glide slope energy cleanly
    } else {
      speedMps += throttle * accelEff * dt;
    }
    if (profile.isBicycle && throttle > 0) {
      pedalPhaseRad += dt * (4.5 + Math.abs(speedMps) * 1.15);
    }
  } else {
    // Natural coasting & rolling / hydrodynamic / aerodynamic drag
    const drag = (profile.isWatercraft ? 0.55 : profile.isAircraft ? 0.14 : 0.42 + surf.rollingResistance * 6.0);
    speedMps *= Math.exp(-drag * dt);
    if (Math.abs(speedMps) < 0.05) speedMps = 0;
    if (profile.hasRegenBraking && Math.abs(speedMps) > 2.0) {
      regenActive = true;
      energyPercent = Math.min(100, energyPercent + dt * 0.03);
    }
  }

  // Clamp velocity per domain
  const maxSpeedMps = profile.isBicycle ? 14 : profile.isAircraft ? 145 : profile.isWatercraft ? 48 : 95;
  speedMps = Math.max(-maxSpeedMps * 0.35, Math.min(maxSpeedMps, speedMps));

  // Speed-dependent steering & understeer gradient
  const speedRatio = Math.min(1, Math.abs(speedMps) / Math.max(12, maxSpeedMps));
  const steerGain = 1 / (1 + speedRatio * (1.2 + profile.understeerFactor * 2.5));
  const effSteer = steer * profile.maxSteerRad * steerGain;

  if (Math.abs(speedMps) > 0.1 || profile.isRotorcraft) {
    const yawRate = profile.isRotorcraft
      ? steer * 1.65
      : effSteer * (speedMps / Math.max(5.5, Math.abs(speedMps))) * (3.2 / Math.max(1.2, profile.wheelbaseM)) * Math.min(1.15, grip + 0.25);
    headingRad += yawRate * dt;
  }

  // Trailer articulation jackknife-bounded hinge response
  if (profile.trailerCapable) {
    const targetHitch = Math.max(-0.95, Math.min(0.95, -effSteer * (speedMps >= 0 ? 1.15 : -1.55)));
    trailerHitchAngleRad += (targetHitch - trailerHitchAngleRad) * Math.min(1, dt * 3.8);
  } else {
    trailerHitchAngleRad = 0;
  }

  // Two-wheeler counter-lean balance
  if (profile.isTwoWheeler) {
    const targetLean = -steer * 0.56 * Math.min(1, Math.abs(speedMps) / 14);
    leanAngleRad += (targetLean - leanAngleRad) * Math.min(1, dt * 9.5);
  } else {
    leanAngleRad = 0;
  }

  // Aviation aerodynamics (fixed-wing lift vs helicopter hover/rotor vs glider sink)
  if (profile.isAircraft) {
    if (profile.isRotorcraft) {
      verticalSpeedMps = altitudeInput * 9.5;
      altitudeM = Math.max(0, Math.min(600, altitudeM + verticalSpeedMps * dt));
      pitchRad = -throttle * 0.16 + altitudeInput * 0.05;
      rollRad = -steer * 0.36;
    } else if (profile.isGlider) {
      const thermalLift = windSpeedMps * 0.18 + (altitudeInput > 0 ? 1.1 : -0.8);
      verticalSpeedMps = altitudeM > 0 ? thermalLift : 0;
      altitudeM = Math.max(0, Math.min(600, altitudeM + verticalSpeedMps * dt));
      pitchRad = -altitudeInput * 0.18;
      rollRad = -steer * 0.38;
    } else {
      const liftRatio = Math.min(1, Math.abs(speedMps) / 16);
      verticalSpeedMps = altitudeInput * 14.0 * liftRatio - (altitudeM > 0 && liftRatio < 0.45 ? 4.5 : 0);
      altitudeM = Math.max(0, Math.min(600, altitudeM + verticalSpeedMps * dt));
      pitchRad = -altitudeInput * 0.24 * liftRatio + throttle * 0.04;
      rollRad = -steer * 0.42 * (0.4 + 0.6 * liftRatio);
    }
  } else {
    altitudeM = Math.max(0, altitudeM - 9.81 * dt);
    verticalSpeedMps = 0;
  }

  // Marine wave heave/roll & submersible depth control
  if (profile.isWatercraft) {
    const waveHeave = Math.sin(elapsedSec * 1.45) * 0.045 + Math.cos(elapsedSec * 0.85) * 0.025;
    pitchRad = -throttle * 0.065 + waveHeave * 0.7;
    rollRad = steer * 0.08 * speedRatio + Math.sin(elapsedSec * 1.15) * 0.035;
    if (profile.isSubmersible) {
      submergeDepthM = Math.max(0, Math.min(250, submergeDepthM - altitudeInput * 6.5 * dt));
    } else {
      submergeDepthM = 0;
    }
  } else if (!profile.isAircraft) {
    const targetPitch = -throttle * profile.pitchGradient + (brake ? 0.045 : 0);
    const targetRoll = steer * speedRatio * profile.rollGradient;
    pitchRad += (targetPitch - pitchRad) * Math.min(1, dt * 8.5);
    rollRad += (targetRoll - rollRad) * Math.min(1, dt * 8.5);
  }

  // Spring-damper suspension compression response
  const bumpImpulse =
    !profile.isAircraft && !profile.isWatercraft
      ? Math.sin(elapsedSec * (5 + Math.abs(speedMps) * 0.8)) * surf.bumpAmplitudeM * Math.min(1, Math.abs(speedMps) / 8)
      : 0;
  const springForce =
    -profile.springRate * prev.suspensionCompressionM -
    profile.damperRate * prev.suspensionVelocityMps +
    bumpImpulse * profile.springRate * 0.55;
  const suspensionVelocityMps = prev.suspensionVelocityMps + springForce * dt;
  const suspensionCompressionM = Math.max(
    -profile.maxTravelM,
    Math.min(profile.maxTravelM, prev.suspensionCompressionM + suspensionVelocityMps * dt)
  );

  // Energy / fuel drain proportional to load & throttle
  if (!profile.isBicycle && !profile.isGlider) {
    const effort = (Math.abs(throttle) * 0.75 + (Math.abs(speedMps) > 1 ? 0.25 : 0)) * loadRatio;
    energyPercent = Math.max(0, energyPercent - effort * 0.015 * dt);
  }

  return {
    speedMps,
    headingRad,
    altitudeM,
    submergeDepthM,
    verticalSpeedMps,
    pitchRad,
    rollRad,
    leanAngleRad,
    suspensionCompressionM,
    suspensionVelocityMps,
    trailerHitchAngleRad,
    gear:
      speedMps < -0.5
        ? -1
        : Math.abs(speedMps) < 0.2
          ? 0
          : Math.min(6, Math.max(1, Math.ceil((Math.abs(speedMps) / Math.max(15, maxSpeedMps)) * 6))),
    rpmRatio: profile.isBicycle
      ? Math.min(1, Math.abs(speedMps) / 14)
      : Math.max(0.08, Math.min(1, (Math.abs(speedMps) % 18) / 18 * 0.65 + Math.abs(throttle) * 0.35)),
    energyPercent,
    brakeTempNormalized,
    absActive,
    regenActive,
    pedalPhaseRad,
    loadedCargoKg: prev.loadedCargoKg,
    passengerCount: prev.passengerCount,
  };
}

export function getWaterlineY(submergeDepthM: number, waveOffset = 0): number {
  return WATER_SURFACE_Y + waveOffset - Math.max(0, submergeDepthM);
}

export function mapPlayableCategoryToSurface(category: VehicleCategory): SurfaceType {
  return category === 'Boat' ? 'water' : 'asphalt';
}
