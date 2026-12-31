import { SportsCarRig } from './vehicleModel';
import {
  VehicleCategoryGroup,
  VehiclePropulsionType,
  VehicleSilhouetteArchetype,
} from './vehicleAssetRegistry';

export interface VehicleLightingControlState {
  headlightsOn: boolean;
  highBeamsOn: boolean;
  leftIndicatorOn: boolean;
  rightIndicatorOn: boolean;
  hazardOn: boolean;
  isBraking: boolean;
  isReversing: boolean;
  sirenOn: boolean;
  wipersOn: boolean;
  convertibleRoofOpen: boolean;
  hornPressed: boolean;
}

export interface VehiclePassengerCargoState {
  vehicleId: string;
  seatCapacity: number;
  passengerIds: string[];
  cargoWeightKg: number;
  cargoCapacityKg: number;
  doorsOpen: boolean;
}

export interface VehicleAudioSampleParams {
  propulsion: VehiclePropulsionType;
  categoryGroup: VehicleCategoryGroup;
  speedKmh: number;
  throttle: number;
  distanceM: number;
  isInsideCabin: boolean;
  isSirenActive: boolean;
  isHornActive: boolean;
  relativeApproachSpeedMps?: number;
}

export interface VehicleAudioComputedFrame {
  volume: number;
  frequencyHz: number;
  dopplerFactor: number;
  filterCutoffHz: number;
  mutedByDistance: boolean;
  profileTag: string;
}

export function createDefaultLightingControlState(): VehicleLightingControlState {
  return {
    headlightsOn: true,
    highBeamsOn: false,
    leftIndicatorOn: false,
    rightIndicatorOn: false,
    hazardOn: false,
    isBraking: false,
    isReversing: false,
    sirenOn: false,
    wipersOn: false,
    convertibleRoofOpen: false,
    hornPressed: false,
  };
}

/**
 * Computes distance-attenuated, Doppler-shifted, interior-filtered Web Audio parameters
 * for any vehicle propulsion type (Phase 70).
 */
export function computeVehicleAudioFrame(
  params: VehicleAudioSampleParams
): VehicleAudioComputedFrame {
  const maxHearDist =
    params.categoryGroup === 'aviation'
      ? 180
      : params.categoryGroup === 'marine'
        ? 110
        : params.isSirenActive
          ? 120
          : 65;

  const atten = Math.max(0, 1 - params.distanceM / maxHearDist);
  if (atten <= 0.02) {
    return {
      volume: 0,
      frequencyHz: 0,
      dopplerFactor: 1,
      filterCutoffHz: 400,
      mutedByDistance: true,
      profileTag: params.propulsion,
    };
  }

  // Doppler pitch shift (capped safely to prevent extreme squeal)
  const relSpeed = Math.max(-60, Math.min(60, params.relativeApproachSpeedMps ?? 0));
  const dopplerFactor = Math.max(0.82, Math.min(1.22, 343 / Math.max(200, 343 - relSpeed)));

  const absSpeed = Math.abs(params.speedKmh);
  let baseFreq = 58 + Math.min(260, absSpeed * 1.15) + Math.abs(params.throttle) * 32;
  let baseGain = 0.032;
  let profileTag = 'petrol_engine';

  switch (params.propulsion) {
    case 'electric':
    case 'marine_electric':
    case 'rail_electric':
      baseFreq = 180 + absSpeed * 2.4;
      baseGain = 0.018;
      profileTag = 'ev_whine';
      break;
    case 'diesel':
    case 'marine_diesel':
      baseFreq = 42 + absSpeed * 0.85;
      baseGain = 0.04;
      profileTag = 'diesel_rumble';
      break;
    case 'jet':
      baseFreq = 140 + absSpeed * 0.65;
      baseGain = 0.055;
      profileTag = 'jet_turbine';
      break;
    case 'rotor':
      baseFreq = 32 + Math.abs(params.throttle) * 18;
      baseGain = 0.052;
      profileTag = 'rotor_thump';
      break;
    case 'turboprop':
    case 'piston_prop':
      baseFreq = 92 + absSpeed * 0.55;
      baseGain = 0.044;
      profileTag = 'prop_buzz';
      break;
    case 'pedal':
      baseFreq = 320 + absSpeed * 4.0;
      baseGain = absSpeed > 1 ? 0.012 : 0;
      profileTag = 'bicycle_freewheel';
      break;
    case 'glider_unpowered':
      baseFreq = 260 + absSpeed * 1.4;
      baseGain = 0.01;
      profileTag = 'wind_rush';
      break;
    default:
      if (params.categoryGroup === 'two_wheeler') {
        baseFreq = 78 + absSpeed * 1.85;
        baseGain = 0.036;
        profileTag = 'moto_exhaust';
      }
      break;
  }

  // Interior cabin muffling attenuates high frequencies and slightly lowers harsh engine gain
  const cabinMuffle = params.isInsideCabin ? 0.68 : 1.0;
  const filterCutoffHz = params.isInsideCabin ? 820 : 4200;
  const volume = Number((baseGain * atten * atten * cabinMuffle).toFixed(4));

  return {
    volume,
    frequencyHz: Math.round(baseFreq * dopplerFactor),
    dopplerFactor: Number(dopplerFactor.toFixed(3)),
    filterCutoffHz,
    mutedByDistance: false,
    profileTag,
  };
}

/**
 * Steps all event-driven Phase 70 vehicle exterior/interior animations and functional lighting
 * on the active `SportsCarRig` without allocating temporary objects.
 */
export function updateVehicleAnimationsAndLights(params: {
  rig: SportsCarRig;
  elapsedSec: number;
  dt: number;
  speedMps: number;
  steerRad: number;
  wheelRotationRad: number;
  attachmentRatio: number;
  lights: VehicleLightingControlState;
  nightFactor: number;
  isRaining: boolean;
  archetype: VehicleSilhouetteArchetype;
  categoryGroup: VehicleCategoryGroup;
  altitudeMeters: number;
}): { indicatorBlinkOn: boolean; sirenPhase: number; wipersActive: boolean } {
  const {
    rig,
    elapsedSec,
    dt,
    speedMps,
    steerRad,
    wheelRotationRad,
    attachmentRatio,
    lights,
    nightFactor,
    isRaining,
    archetype,
    categoryGroup,
    altitudeMeters,
  } = params;

  const att = rig.attachments;

  // 1. Wheel rotation (spinning inner wheel_spin group) & front steering yaw
  rig.wheels.forEach((w, idx) => {
    const spinChild = w.children[0];
    if (spinChild) spinChild.rotation.x = wheelRotationRad;
    if (idx < 2) w.rotation.y = steerRad * 0.72;
  });

  // 2. Steering wheel / yoke / helm / rudder angle
  rig.setSteeringAngle(steerRad);

  // 3. Indicator & hazard blink (1.6 Hz realistic relay rhythm)
  const indicatorBlinkOn = Math.floor(elapsedSec * 3.2) % 2 === 0;
  const leftActive = (lights.leftIndicatorOn || lights.hazardOn) && indicatorBlinkOn;
  const rightActive = (lights.rightIndicatorOn || lights.hazardOn) && indicatorBlinkOn;
  att.leftIndicatorMat.emissiveIntensity = leftActive ? 1.85 : 0.06;
  att.rightIndicatorMat.emissiveIntensity = rightActive ? 1.85 : 0.06;

  // 4. Headlights / high beams / brake lights / reverse lights
  const beamBoost = lights.highBeamsOn ? 2.15 : 1.45;
  rig.headlightMat.emissiveIntensity = lights.headlightsOn ? beamBoost : 0.08;
  rig.brakeLightMat.emissiveIntensity = lights.isBraking
    ? 3.8 + nightFactor * 1.1
    : lights.isReversing
      ? 2.8 + nightFactor * 0.6
      : 1.95 + nightFactor * 0.65;
  rig.brakeGlow?.setIntensity(lights.isBraking ? 1.0 : lights.isReversing ? 0.84 : 0.64);
  att.reverseLightMat.emissiveIntensity = lights.isReversing ? 1.55 : 0.05;

  // 5. Emergency alternating lightbar strobe & industrial amber beacon
  const sirenPhase = Math.floor(elapsedSec * 6.5) % 2;
  const strobeOn = lights.sirenOn || categoryGroup === 'emergency';
  att.lightbarRedMat.emissiveIntensity = strobeOn ? (sirenPhase === 0 ? 2.2 : 0.15) : 0.15;
  att.lightbarBlueMat.emissiveIntensity = strobeOn ? (sirenPhase === 1 ? 2.2 : 0.15) : 0.15;
  att.lightbarAmberMat.emissiveIntensity =
    categoryGroup === 'industrial_offroad' || archetype === 'taxi'
      ? 0.55 + Math.sin(elapsedSec * 5.2) * 0.45
      : 0.25;

  // 6. Windshield wipers (auto-active in rain when player toggles or rain active)
  const wipersActive = lights.wipersOn || isRaining;
  if (wipersActive) {
    const sweep = (Math.sin(elapsedSec * 5.0) * 0.5 + 0.5) * 1.1;
    att.wiperLeftPivot.rotation.z = sweep;
    att.wiperRightPivot.rotation.z = sweep;
  } else {
    att.wiperLeftPivot.rotation.z = 0;
    att.wiperRightPivot.rotation.z = 0;
  }

  // 7. Convertible folding roof
  rig.setConvertibleRoofOpen(lights.convertibleRoofOpen ? 1 : 0);

  // 8. Two-wheeler bicycle cranks & kickstand retract when moving
  if (categoryGroup === 'two_wheeler') {
    att.bicycleCrankPivot.rotation.x = wheelRotationRad * 0.45;
    const moving = Math.abs(speedMps) > 0.3;
    att.kickstandPivot.rotation.x = moving ? 1.35 : 0.15;
  }

  // 9. Aircraft propeller, helicopter rotors, flaps & retractable landing gear
  if (categoryGroup === 'aviation') {
    const rpmSpeed = 14 + Math.abs(speedMps) * 1.35;
    att.aircraftPropeller.rotation.z += dt * rpmSpeed;
    att.aircraftMainRotor.rotation.y += dt * (rpmSpeed * 0.85);
    att.aircraftTailRotor.rotation.x += dt * (rpmSpeed * 2.1);
    const gearRetract = altitudeMeters > 4.0 ? 1.35 : 0;
    att.aircraftLandingGearPivot.rotation.x +=
      (gearRetract - att.aircraftLandingGearPivot.rotation.x) * Math.min(1, dt * 4.5);
    att.aircraftFlapsPivot.rotation.x = altitudeMeters < 6 ? 0.32 : 0;
  }

  // 10. Marine propeller, radar mast rotation & rudder
  if (categoryGroup === 'marine') {
    att.marinePropellerPivot.rotation.z += dt * (3 + Math.abs(speedMps) * 3.2);
    att.marineRadarPivot.rotation.y += dt * 1.9;
  }

  // 11. Industrial boom, mixer drum & stabilizers
  if (
    categoryGroup === 'industrial_offroad' ||
    archetype === 'excavator' ||
    archetype === 'mixer_truck' ||
    archetype === 'dump_truck' ||
    archetype === 'mobile_crane'
  ) {
    att.industrialBoomPivot.rotation.x = -attachmentRatio * 0.78;
    att.industrialMixerDrum.rotation.z += dt * (archetype === 'mixer_truck' ? 2.4 : 0);
    att.industrialStabilizers.position.y = attachmentRatio > 0.15 ? -0.25 : 0;
  }

  return { indicatorBlinkOn, sirenPhase, wipersActive };
}

/**
 * Integrates passenger boarding/alighting & cargo loading cleanly with vehicle mass state.
 */
export function boardPassenger(
  state: VehiclePassengerCargoState,
  passengerId: string
): { boarded: boolean; state: VehiclePassengerCargoState } {
  if (state.passengerIds.includes(passengerId)) return { boarded: true, state };
  if (state.passengerIds.length >= state.seatCapacity) return { boarded: false, state };
  return {
    boarded: true,
    state: {
      ...state,
      passengerIds: [...state.passengerIds, passengerId],
    },
  };
}

export function alightPassenger(
  state: VehiclePassengerCargoState,
  passengerId: string
): VehiclePassengerCargoState {
  return {
    ...state,
    passengerIds: state.passengerIds.filter((id) => id !== passengerId),
  };
}

export function adjustVehicleCargo(
  state: VehiclePassengerCargoState,
  deltaKg: number
): VehiclePassengerCargoState {
  return {
    ...state,
    cargoWeightKg: Math.max(0, Math.min(state.cargoCapacityKg, state.cargoWeightKg + deltaKg)),
  };
}
