import { SeasonState } from '../../types/game';
import { GlobalWindState } from './dynamicWeatherSimulation';

export type DetailedDaylightPhase =
  | 'pre_dawn'
  | 'dawn'
  | 'sunrise'
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'golden_hour'
  | 'sunset'
  | 'twilight'
  | 'evening'
  | 'midnight';

export type LunarPhaseName =
  | 'new_moon'
  | 'waxing_crescent'
  | 'first_quarter'
  | 'waxing_gibbous'
  | 'full_moon'
  | 'waning_gibbous'
  | 'last_quarter'
  | 'waning_crescent';

export interface CelestialSunState {
  worldHour: number;
  azimuthRad: number;
  elevationRad: number;
  direction: { x: number; y: number; z: number };
  discIntensity: number;
  scatteringStrength: number;
  isAboveHorizon: boolean;
}

export interface CelestialMoonState {
  worldHour: number;
  dayOfYear: number;
  lunarPhase01: number; // 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter
  phaseName: LunarPhaseName;
  illuminationFraction: number; // 0..1
  elevationRad: number;
  direction: { x: number; y: number; z: number };
  moonlightIntensity: number;
  isAboveHorizon: boolean;
}

export interface CloudStratumState {
  id: 'low_cumulus' | 'mid_stratus' | 'high_cirrus';
  altitudeM: number;
  opacity: number;
  driftSpeedX: number;
  driftSpeedZ: number;
  coverage: number;
  tintHex: number;
}

export interface MultiLayerCloudState {
  strata: CloudStratumState[];
  cloudShadowAttenuation: number; // 0..1 shadow dimming applied to sun
  formationFactor: number; // Smooth drifting formation/dissipation envelope
  stormDarkness: number; // 0..1 storm darkening
}

export interface StarfieldData {
  count: number;
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
  constellationNames: string[];
  constellationStarCount: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Detailed 11-phase day/night cycle classifier synchronized to the single world clock.
 */
export function resolveDetailedDaylightPhase(worldHour: number): DetailedDaylightPhase {
  const h = ((worldHour % 24) + 24) % 24;
  if (h >= 4.0 && h < 5.5) return 'pre_dawn';
  if (h >= 5.5 && h < 6.4) return 'dawn';
  if (h >= 6.4 && h < 7.5) return 'sunrise';
  if (h >= 7.5 && h < 11.2) return 'morning';
  if (h >= 11.2 && h < 13.5) return 'noon';
  if (h >= 13.5 && h < 16.5) return 'afternoon';
  if (h >= 16.5 && h < 17.8) return 'golden_hour';
  if (h >= 17.8 && h < 19.0) return 'sunset';
  if (h >= 19.0 && h < 20.2) return 'twilight';
  if (h >= 20.2 && h < 22.8) return 'evening';
  return 'midnight';
}

/**
 * Physically inspired sun ephemeris driven by the existing world hour & season.
 */
export function computeSunState(
  worldHour: number,
  season: SeasonState = 'summer'
): CelestialSunState {
  const h = ((worldHour % 24) + 24) % 24;
  const seasonalTilt =
    season === 'summer' ? 0.14 : season === 'winter' ? -0.14 : 0.0;
  const solarAngle = ((h - 6) / 12) * Math.PI;
  const rawY = Math.sin(solarAngle);
  const rawX = Math.cos(solarAngle);
  const rawZ = 0.44 + seasonalTilt + 0.12 * Math.sin(solarAngle * 0.5);
  const len = Math.hypot(rawX, rawY, rawZ) || 1;
  const dir = { x: rawX / len, y: rawY / len, z: rawZ / len };
  const elevationRad = Math.asin(Math.max(-1, Math.min(1, dir.y)));
  const azimuthRad = Math.atan2(dir.z, dir.x);
  const isAboveHorizon = dir.y > -0.04;
  const discIntensity = clamp01((dir.y + 0.06) / 0.25);
  const scatteringStrength = clamp01(1 - Math.abs(dir.y - 0.12) * 1.45);

  return {
    worldHour: h,
    azimuthRad: Number(azimuthRad.toFixed(4)),
    elevationRad: Number(elevationRad.toFixed(4)),
    direction: {
      x: Number(dir.x.toFixed(4)),
      y: Number(dir.y.toFixed(4)),
      z: Number(dir.z.toFixed(4)),
    },
    discIntensity: Number(discIntensity.toFixed(3)),
    scatteringStrength: Number(scatteringStrength.toFixed(3)),
    isAboveHorizon,
  };
}

export function resolveLunarPhaseName(phase01: number): LunarPhaseName {
  const p = ((phase01 % 1) + 1) % 1;
  if (p < 0.0625 || p >= 0.9375) return 'new_moon';
  if (p < 0.1875) return 'waxing_crescent';
  if (p < 0.3125) return 'first_quarter';
  if (p < 0.4375) return 'waxing_gibbous';
  if (p < 0.5625) return 'full_moon';
  if (p < 0.6875) return 'waning_gibbous';
  if (p < 0.8125) return 'last_quarter';
  return 'waning_crescent';
}

/**
 * Complete moon ephemeris with 29.53-day synodic lunar cycle, moonrise/moonset arc,
 * illumination fraction, and natural moonlight intensity.
 */
export function computeMoonState(
  worldHour: number,
  dayOfYear = 15
): CelestialMoonState {
  const h = ((worldHour % 24) + 24) % 24;
  const synodicDays = 29.530588;
  const lunarPhase01 = ((((dayOfYear + h / 24) % synodicDays) + synodicDays) % synodicDays) / synodicDays;
  const phaseName = resolveLunarPhaseName(lunarPhase01);
  // Illumination: 0 at new moon (0), 0.5 at quarters (0.25/0.75), 1.0 at full moon (0.5)
  const illuminationFraction = Number((0.5 * (1 - Math.cos(lunarPhase01 * Math.PI * 2))).toFixed(3));

  // Moon rises shifted by lunar phase relative to the sun
  const moonHourOffset = lunarPhase01 * 24;
  const moonAngle = ((h - moonHourOffset - 6) / 12) * Math.PI;
  const rawY = Math.sin(moonAngle);
  const rawX = Math.cos(moonAngle);
  const rawZ = -0.36 + 0.15 * Math.cos(moonAngle * 0.5);
  const len = Math.hypot(rawX, rawY, rawZ) || 1;
  const dir = { x: rawX / len, y: rawY / len, z: rawZ / len };
  const elevationRad = Math.asin(Math.max(-1, Math.min(1, dir.y)));
  const isAboveHorizon = dir.y > -0.02;
  const moonlightIntensity = isAboveHorizon
    ? Number((0.06 + illuminationFraction * 0.28 * clamp01(dir.y * 2.2)).toFixed(3))
    : 0;

  return {
    worldHour: h,
    dayOfYear,
    lunarPhase01: Number(lunarPhase01.toFixed(4)),
    phaseName,
    illuminationFraction,
    elevationRad: Number(elevationRad.toFixed(4)),
    direction: {
      x: Number(dir.x.toFixed(4)),
      y: Number(dir.y.toFixed(4)),
      z: Number(dir.z.toFixed(4)),
    },
    moonlightIntensity,
    isAboveHorizon,
  };
}

/**
 * Computes wind-coupled multi-layer cloud configuration (low cumulus, mid stratus, high cirrus).
 */
export function computeCloudLayerState(params: {
  cloudCoverage: number;
  rainIntensity: number;
  nightFactor: number;
  sunsetFactor: number;
  wind: GlobalWindState;
  elapsedSec: number;
  cameraAltitudeM: number;
}): MultiLayerCloudState {
  const cov = clamp01(params.cloudCoverage);
  const rain = clamp01(params.rainIntensity);
  const stormDarkness = clamp01(rain * 0.72 + Math.max(0, cov - 0.65) * 0.5);
  const formationFactor = 0.88 + 0.12 * Math.sin(params.elapsedSec * 0.08);
  const speedBase = 0.004 + params.wind.speedMs * 0.0012;

  const baseTint =
    params.nightFactor > 0.6
      ? 0x1e293b
      : stormDarkness > 0.45
        ? 0x64748b
        : params.sunsetFactor > 0.4
          ? 0xfdba74
          : 0xf8fafc;

  const midTint =
    params.nightFactor > 0.6
      ? 0x26354d
      : stormDarkness > 0.45
        ? 0x475569
        : params.sunsetFactor > 0.4
          ? 0xfed7aa
          : 0xe2e8f0;

  const highTint =
    params.nightFactor > 0.6
      ? 0x334155
      : params.sunsetFactor > 0.4
        ? 0xffedd5
        : 0xf1f5f9;

  const altOffset = Math.max(0, params.cameraAltitudeM * 0.4);
  const strata: CloudStratumState[] = [
    {
      id: 'low_cumulus',
      altitudeM: Math.max(66, 68 + altOffset),
      opacity: Number(clamp01(cov * 0.72 * formationFactor + rain * 0.25).toFixed(3)),
      driftSpeedX: params.wind.dirX * speedBase * 1.4,
      driftSpeedZ: params.wind.dirZ * speedBase * 1.4,
      coverage: cov,
      tintHex: baseTint,
    },
    {
      id: 'mid_stratus',
      altitudeM: Math.max(108, 114 + altOffset * 1.1),
      opacity: Number(clamp01(Math.max(0, cov - 0.18) * 0.56 + rain * 0.22).toFixed(3)),
      driftSpeedX: params.wind.dirX * speedBase * 0.85,
      driftSpeedZ: params.wind.dirZ * speedBase * 0.85,
      coverage: clamp01(cov * 0.92),
      tintHex: midTint,
    },
    {
      id: 'high_cirrus',
      altitudeM: Math.max(168, 178 + altOffset * 1.25),
      opacity: Number(clamp01(0.16 + cov * 0.34).toFixed(3)),
      driftSpeedX: params.wind.dirX * speedBase * 0.42 + 0.001,
      driftSpeedZ: params.wind.dirZ * speedBase * 0.42,
      coverage: clamp01(0.28 + cov * 0.45),
      tintHex: highTint,
    },
  ];

  const cloudShadowAttenuation = Number(
    clamp01(cov * 0.42 + rain * 0.28 + 0.06 * Math.sin(params.elapsedSec * 0.35)).toFixed(3)
  );

  return {
    strata,
    cloudShadowAttenuation,
    formationFactor: Number(formationFactor.toFixed(3)),
    stormDarkness: Number(stormDarkness.toFixed(3)),
  };
}

/**
 * Generates deterministic non-repeating night sky stars, natural color temperatures,
 * twinkling phase offsets, and recognizable constellation anchor clusters.
 */
export function generateStarfieldData(totalStars = 2200, seed = 77076): StarfieldData {
  const rand = seededRand(seed);

  // Recognizable anchor constellations on upper celestial hemisphere (unit-sphere RA/Dec-inspired offsets)
  const constellations: Array<{ name: string; anchors: Array<[number, number, number]> }> = [
    {
      name: 'Orion',
      anchors: [
        [0.42, 0.54, -0.73],
        [0.49, 0.53, -0.70],
        [0.44, 0.46, -0.77],
        [0.455, 0.462, -0.764],
        [0.47, 0.465, -0.758],
        [0.41, 0.38, -0.83],
        [0.50, 0.37, -0.78],
      ],
    },
    {
      name: 'Ursa Major',
      anchors: [
        [-0.36, 0.72, 0.59],
        [-0.30, 0.74, 0.60],
        [-0.24, 0.71, 0.66],
        [-0.19, 0.67, 0.72],
        [-0.11, 0.66, 0.74],
        [-0.08, 0.72, 0.69],
        [-0.15, 0.75, 0.64],
      ],
    },
    {
      name: 'Cassiopeia',
      anchors: [
        [0.12, 0.81, 0.57],
        [0.17, 0.78, 0.60],
        [0.21, 0.82, 0.53],
        [0.26, 0.77, 0.58],
        [0.31, 0.80, 0.51],
      ],
    },
    {
      name: 'Crux',
      anchors: [
        [-0.58, 0.44, -0.68],
        [-0.58, 0.34, -0.74],
        [-0.63, 0.39, -0.67],
        [-0.53, 0.39, -0.75],
      ],
    },
  ];

  const constellationStarCount = constellations.reduce((acc, c) => acc + c.anchors.length, 0);
  const count = Math.max(constellationStarCount + 16, totalStars);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  let idx = 0;
  // Place bright constellation anchor stars first
  for (const c of constellations) {
    for (const [ax, ay, az] of c.anchors) {
      const len = Math.hypot(ax, ay, az) || 1;
      positions[idx * 3] = ax / len;
      positions[idx * 3 + 1] = ay / len;
      positions[idx * 3 + 2] = az / len;
      const warm = idx % 5 === 0;
      colors[idx * 3] = warm ? 1.0 : 0.88;
      colors[idx * 3 + 1] = warm ? 0.88 : 0.94;
      colors[idx * 3 + 2] = warm ? 0.74 : 1.0;
      sizes[idx] = 2.8 + rand() * 1.4;
      phases[idx] = rand() * Math.PI * 2;
      idx++;
    }
  }

  // Remaining stars distributed naturally across upper hemisphere + subtle Milky Way band bias
  while (idx < count) {
    const u = rand();
    const v = rand();
    const theta = 2 * Math.PI * u;
    const isMilkyWay = idx % 4 === 0;
    let x: number;
    let y: number;
    let z: number;

    if (isMilkyWay) {
      // Inclined galactic plane ribbon
      const t = (rand() - 0.5) * 0.36;
      const a = theta;
      x = Math.cos(a);
      y = Math.max(0.06, Math.abs(Math.sin(a) * 0.72 + t));
      z = Math.sin(a) * 0.68 - t * 0.5;
    } else {
      const phi = Math.acos(Math.max(0.02, v)); // Upper hemisphere only
      x = Math.sin(phi) * Math.cos(theta);
      y = Math.cos(phi);
      z = Math.sin(phi) * Math.sin(theta);
    }

    const len = Math.hypot(x, y, z) || 1;
    positions[idx * 3] = x / len;
    positions[idx * 3 + 1] = y / len;
    positions[idx * 3 + 2] = z / len;

    // Stellar spectral tint distribution (blue-white, pure white, pale gold)
    const tintRoll = rand();
    const bright = 0.5 + Math.pow(rand(), 2.2) * 0.5;
    if (tintRoll < 0.28) {
      colors[idx * 3] = 0.78 * bright;
      colors[idx * 3 + 1] = 0.88 * bright;
      colors[idx * 3 + 2] = 1.0 * bright;
    } else if (tintRoll < 0.78) {
      colors[idx * 3] = 0.96 * bright;
      colors[idx * 3 + 1] = 0.97 * bright;
      colors[idx * 3 + 2] = 1.0 * bright;
    } else {
      colors[idx * 3] = 1.0 * bright;
      colors[idx * 3 + 1] = 0.88 * bright;
      colors[idx * 3 + 2] = 0.72 * bright;
    }

    sizes[idx] = isMilkyWay ? 0.9 + rand() * 0.9 : 1.0 + Math.pow(rand(), 2.4) * 2.1;
    phases[idx] = rand() * Math.PI * 2;
    idx++;
  }

  return {
    count,
    positions,
    colors,
    sizes,
    phases,
    constellationNames: constellations.map((c) => c.name),
    constellationStarCount,
  };
}
