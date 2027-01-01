import * as THREE from 'three';
import { WeatherState } from '../../types/game';
import {
  ISLAND_RIVERS,
  ISLAND_WORLD_BOUNDS,
  LAKEWOOD_BASIN_SPEC,
  MISTWOOD_SANCTUARY_LAKE_SPEC,
  SILVERHORN_ALPINE_LAKE_SPEC,
  ZENITH_LAKE_SPEC,
  sampleWaterBodyAt,
} from './islandGeography';

export type WaterQualityTier = 'high' | 'medium' | 'low';

export type WaterZoneType =
  | 'dry_land'
  | 'shallow_beach'
  | 'coastal_shelf'
  | 'deep_ocean'
  | 'lake'
  | 'river'
  | 'estuary';

export type SeafloorSubstrate = 'sand' | 'rock' | 'silt' | 'reef_habitat' | 'glacial_gravel';

export interface GerstnerWaveComponent {
  dirX: number;
  dirZ: number;
  wavelength: number;
  amplitude: number;
  steepness: number;
  speed: number;
}

export interface SeaStateParams {
  label: 'calm' | 'moderate' | 'choppy' | 'storm';
  waveScale: number;
  windSpeedKmh: number;
  chopIntensity: number;
  whitecapThreshold: number;
  rainRippleStrength: number;
}

export interface UnifiedLakeSpec {
  id: string;
  name: string;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  waterSurfaceY: number;
  bedDepth: number;
  kind: 'mountain_glacial' | 'highland_reservoir' | 'freshwater_basin' | 'delta_sanctuary' | 'woodland_lake';
  waterTintHex: number;
  calmRippleScale: number;
}

export interface WaterfallSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  topY: number;
  bottomY: number;
  widthM: number;
  tierCount: number;
  plungePoolRadiusM: number;
  mistRadiusM: number;
  foamIntensity: number;
}

export interface RiverFlowAuditEntry {
  id: string;
  name: string;
  pointCount: number;
  totalLengthM: number;
  startElevationY: number;
  endElevationY: number;
  connectsToOcean: boolean;
  flowsMonotonicallyDownhill: boolean;
  uphillSegmentCount: number;
  mouthCoords: { x: number; z: number };
}

export interface WaterDisturbance {
  sourceId: string;
  kind: 'character' | 'boat' | 'object' | 'rain' | 'waterfall' | 'current';
  x: number;
  z: number;
  radiusM: number;
  strength: number;
  forceX: number;
  forceZ: number;
  createdAtSec: number;
  ttlSec: number;
}

export interface UnderwaterAtmosphereState {
  isSubmerged: boolean;
  submergedBlend: number; // 0 surface/above, 1 deep underwater
  depthBelowSurfaceM: number;
  fogColorHex: number;
  fogDensity: number;
  absorptionColor: [number, number, number];
  lightRayIntensity: number;
  suspendedParticleDensity: number;
  visibilityRangeM: number;
}

/**
 * Six deterministic Gerstner wave components shared between CPU physics/buoyancy
 * and GPU shader so heights remain continuous across chunk boundaries.
 */
export const OCEAN_WAVE_COMPONENTS: GerstnerWaveComponent[] = [
  { dirX: 0.86, dirZ: 0.51, wavelength: 42.0, amplitude: 0.24, steepness: 0.28, speed: 1.15 },
  { dirX: -0.42, dirZ: 0.91, wavelength: 26.0, amplitude: 0.14, steepness: 0.24, speed: 1.38 },
  { dirX: 0.97, dirZ: -0.24, wavelength: 16.5, amplitude: 0.085, steepness: 0.22, speed: 1.72 },
  { dirX: -0.78, dirZ: -0.62, wavelength: 10.2, amplitude: 0.048, steepness: 0.18, speed: 2.15 },
  { dirX: 0.21, dirZ: 0.98, wavelength: 6.4, amplitude: 0.025, steepness: 0.15, speed: 2.65 },
  { dirX: 0.65, dirZ: -0.76, wavelength: 4.1, amplitude: 0.015, steepness: 0.12, speed: 3.1 },
];

export const UNIFIED_LAKES_CATALOG: UnifiedLakeSpec[] = [
  {
    id: 'lake_zenith',
    name: 'Zenith Lake',
    ...ZENITH_LAKE_SPEC,
    kind: 'highland_reservoir',
    waterTintHex: 0x0e7490,
    calmRippleScale: 0.35,
  },
  {
    id: 'lake_lakewood',
    name: 'Lakewood Basin',
    ...LAKEWOOD_BASIN_SPEC,
    kind: 'freshwater_basin',
    waterTintHex: 0x0284c7,
    calmRippleScale: 0.4,
  },
  {
    id: 'lake_silverhorn_alpine',
    name: 'Silverhorn Alpine Lake',
    ...SILVERHORN_ALPINE_LAKE_SPEC,
    kind: 'mountain_glacial',
    waterTintHex: 0x0891b2,
    calmRippleScale: 0.28,
  },
  {
    id: 'lake_mistwood_sanctuary',
    name: 'Mistwood Sanctuary Lake',
    ...MISTWOOD_SANCTUARY_LAKE_SPEC,
    kind: 'delta_sanctuary',
    waterTintHex: 0x0f766e,
    calmRippleScale: 0.32,
  },
  {
    id: 'lake_evergreen_woodland',
    name: 'Evergreen Woodland Lake',
    cx: -6228,
    cz: -7205,
    rx: 46,
    rz: 62,
    waterSurfaceY: 0.05,
    bedDepth: 4.8,
    kind: 'woodland_lake',
    waterTintHex: 0x0d9488,
    calmRippleScale: 0.25,
  },
];

export const UNIFIED_WATERFALLS_CATALOG: WaterfallSpec[] = [
  {
    id: 'wf_evergreen_cascade',
    name: 'Evergreen Forest Cascade',
    x: -6180,
    z: -7205,
    topY: 15.5,
    bottomY: 0.05,
    widthM: 9.5,
    tierCount: 3,
    plungePoolRadiusM: 9.5,
    mistRadiusM: 15,
    foamIntensity: 0.9,
  },
  {
    id: 'wf_frostpeak_snowmelt',
    name: 'Frostpeak Snowmelt Curtain',
    x: -11184.6,
    z: -8944,
    topY: 30.0,
    bottomY: 0.22,
    widthM: 11.0,
    tierCount: 1,
    plungePoolRadiusM: 9.5,
    mistRadiusM: 18,
    foamIntensity: 0.95,
  },
  {
    id: 'wf_silverhorn_upper',
    name: 'Silverhorn Upper Glacial Falls',
    x: -29200,
    z: -17050,
    topY: 41.5,
    bottomY: 24.0,
    widthM: 18.0,
    tierCount: 2,
    plungePoolRadiusM: 16,
    mistRadiusM: 28,
    foamIntensity: 0.92,
  },
  {
    id: 'wf_redwood_terrace',
    name: 'Redwood Valley Multi-Level Falls',
    x: -27900,
    z: -6800,
    topY: 34.0,
    bottomY: 20.0,
    widthM: 14.5,
    tierCount: 3,
    plungePoolRadiusM: 14,
    mistRadiusM: 24,
    foamIntensity: 0.86,
  },
];

export function computeWaterQualityTier(isSoftwareGl: boolean, isMobile = false): WaterQualityTier {
  if (isSoftwareGl) return 'low';
  if (isMobile) return 'medium';
  return 'high';
}

export function getSeaStateFromWeather(
  weather: WeatherState | string,
  windSpeedKmh = 12
): SeaStateParams {
  if (weather === 'storm' || weather === 'heavy_rain') {
    return {
      label: 'storm',
      waveScale: Math.min(2.2, 1.55 + windSpeedKmh * 0.012),
      windSpeedKmh: Math.max(windSpeedKmh, 44),
      chopIntensity: 1.0,
      whitecapThreshold: 0.42,
      rainRippleStrength: 0.95,
    };
  }
  if (weather === 'rain' || weather === 'windy') {
    return {
      label: 'choppy',
      waveScale: Math.min(1.5, 1.05 + windSpeedKmh * 0.01),
      windSpeedKmh: Math.max(windSpeedKmh, 24),
      chopIntensity: 0.72,
      whitecapThreshold: 0.56,
      rainRippleStrength: weather === 'rain' ? 0.65 : 0.0,
    };
  }
  if (weather === 'cloudy' || weather === 'fog' || weather === 'overcast') {
    return {
      label: 'moderate',
      waveScale: 0.82,
      windSpeedKmh: Math.max(8, windSpeedKmh),
      chopIntensity: 0.44,
      whitecapThreshold: 0.7,
      rainRippleStrength: 0.0,
    };
  }
  return {
    label: 'calm',
    waveScale: 0.62,
    windSpeedKmh: Math.max(4, windSpeedKmh),
    chopIntensity: 0.28,
    whitecapThreshold: 0.82,
    rainRippleStrength: 0.0,
  };
}

/**
 * Evaluates combined Gerstner-style ocean surface height & normal at world (x, z, elapsed).
 * Guaranteed continuous across chunk borders because it depends purely on world coordinates.
 */
export function sampleOceanWaveHeightAndNormal(
  x: number,
  z: number,
  elapsedSec: number,
  seaState: SeaStateParams,
  octaveLimit = OCEAN_WAVE_COMPONENTS.length
): { heightOffset: number; normalX: number; normalY: number; normalZ: number; crestFactor: number } {
  const count = Math.max(1, Math.min(OCEAN_WAVE_COMPONENTS.length, octaveLimit));
  let y = 0;
  let dHx = 0;
  let dHz = 0;
  let maxAmpSum = 0;

  for (let i = 0; i < count; i++) {
    const w = OCEAN_WAVE_COMPONENTS[i];
    const k = (Math.PI * 2) / w.wavelength;
    const amp = w.amplitude * seaState.waveScale;
    const phase = k * (w.dirX * x + w.dirZ * z) - w.speed * elapsedSec;
    const sinP = Math.sin(phase);
    const cosP = Math.cos(phase);

    // Subtle steepened crest shaping
    const crestBoost = 1 + w.steepness * seaState.chopIntensity * 0.45 * cosP;
    y += amp * sinP * crestBoost;
    const dPhase = k * amp * (cosP + w.steepness * seaState.chopIntensity * 0.45 * (cosP * cosP - sinP * sinP));
    dHx += dPhase * w.dirX;
    dHz += dPhase * w.dirZ;
    maxAmpSum += amp;
  }

  const nx = -dHx;
  const ny = 1.0;
  const nz = -dHz;
  const invLen = 1 / Math.hypot(nx, ny, nz);
  const crestFactor = maxAmpSum > 0.001 ? Math.max(0, Math.min(1, (y / maxAmpSum + 0.25) / 1.15)) : 0;

  return {
    heightOffset: Number(y.toFixed(4)),
    normalX: Number((nx * invLen).toFixed(4)),
    normalY: Number((ny * invLen).toFixed(4)),
    normalZ: Number((nz * invLen).toFixed(4)),
    crestFactor: Number(crestFactor.toFixed(4)),
  };
}

export function sampleWaterDepthAndSeafloor(
  x: number,
  z: number
): {
  zone: WaterZoneType;
  surfaceY: number;
  seafloorY: number;
  depthM: number;
  substrate: SeafloorSubstrate;
  bodyName: string | null;
} {
  const inland = sampleWaterBodyAt(x, z);
  if (inland.inWater && inland.bodyName) {
    const isRiver = inland.bodyName.toLowerCase().includes('river');
    const depthM = Math.max(0.25, Math.abs(inland.bedElevationOffset));
    const isEstuary = isRiver && inland.waterSurfaceY <= ISLAND_WORLD_BOUNDS.waterSurfaceY + 0.6;
    return {
      zone: isEstuary ? 'estuary' : isRiver ? 'river' : 'lake',
      surfaceY: inland.waterSurfaceY,
      seafloorY: inland.waterSurfaceY - depthM,
      depthM,
      substrate: inland.bodyName.includes('Alpine') || inland.bodyName.includes('Glacial')
        ? 'glacial_gravel'
        : isRiver
          ? 'rock'
          : 'silt',
      bodyName: inland.bodyName,
    };
  }

  // Vice Bay coastal east shoreline sits at ~x = 64.2
  const oceanSurfaceY = ISLAND_WORLD_BOUNDS.waterSurfaceY;
  if (x > 64.2 && Math.abs(z) < 6000) {
    const distFromShore = x - 64.2;
    const shelfDepth = Math.min(28, 0.35 + distFromShore * 0.14 + Math.max(0, distFromShore - 120) * 0.22);
    const zone: WaterZoneType =
      distFromShore < 18
        ? 'shallow_beach'
        : distFromShore < 140
          ? 'coastal_shelf'
          : 'deep_ocean';
    const substrate: SeafloorSubstrate =
      distFromShore < 25 ? 'sand' : distFromShore < 95 ? 'reef_habitat' : 'rock';
    return {
      zone,
      surfaceY: oceanSurfaceY,
      seafloorY: oceanSurfaceY - shelfDepth,
      depthM: Number(shelfDepth.toFixed(2)),
      substrate,
      bodyName: 'Aethelgard Ocean',
    };
  }

  // Outer island oceanic shelf ring
  const distFromOrigin = Math.hypot(x + 12000, z);
  if (distFromOrigin > 34000) {
    const oceanDepth = Math.min(65, 2.5 + (distFromOrigin - 34000) * 0.008);
    return {
      zone: oceanDepth < 12 ? 'coastal_shelf' : 'deep_ocean',
      surfaceY: oceanSurfaceY,
      seafloorY: oceanSurfaceY - oceanDepth,
      depthM: Number(oceanDepth.toFixed(2)),
      substrate: oceanDepth < 18 ? 'sand' : 'rock',
      bodyName: 'Aethelgard Ocean',
    };
  }

  return {
    zone: 'dry_land',
    surfaceY: oceanSurfaceY,
    seafloorY: 0,
    depthM: 0,
    substrate: 'sand',
    bodyName: null,
  };
}

export function sampleRiverFlowAt(
  x: number,
  z: number
): { inRiver: boolean; flowX: number; flowZ: number; speedMs: number; riverName: string | null } {
  for (const river of ISLAND_RIVERS) {
    for (let i = 0; i < river.points.length - 1; i++) {
      const p0 = river.points[i];
      const p1 = river.points[i + 1];
      const dx = p1.x - p0.x;
      const dz = p1.z - p0.z;
      const lenSq = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - p0.x) * dx + (z - p0.z) * dz) / lenSq));
      const cx = p0.x + dx * t;
      const cz = p0.z + dz * t;
      const halfW = p0.halfWidth + (p1.halfWidth - p0.halfWidth) * t;
      if (Math.hypot(x - cx, z - cz) <= halfW) {
        const len = Math.sqrt(lenSq);
        const slope = Math.max(0, (p0.waterSurfaceY - p1.waterSurfaceY) / len);
        const speedMs = Math.max(0.45, Math.min(3.8, 0.75 + slope * 180));
        return {
          inRiver: true,
          flowX: Number(((dx / len) * speedMs).toFixed(3)),
          flowZ: Number(((dz / len) * speedMs).toFixed(3)),
          speedMs: Number(speedMs.toFixed(3)),
          riverName: river.name,
        };
      }
    }
  }
  return { inRiver: false, flowX: 0, flowZ: 0, speedMs: 0, riverName: null };
}

export function auditIslandRivers(): RiverFlowAuditEntry[] {
  return ISLAND_RIVERS.map((river) => {
    let totalLen = 0;
    let uphillCount = 0;
    for (let i = 0; i < river.points.length - 1; i++) {
      const p0 = river.points[i];
      const p1 = river.points[i + 1];
      totalLen += Math.hypot(p1.x - p0.x, p1.z - p0.z);
      if (p1.waterSurfaceY > p0.waterSurfaceY + 0.01) {
        uphillCount++;
      }
    }
    const first = river.points[0];
    const last = river.points[river.points.length - 1];
    return {
      id: river.id,
      name: river.name,
      pointCount: river.points.length,
      totalLengthM: Math.round(totalLen),
      startElevationY: first.waterSurfaceY,
      endElevationY: last.waterSurfaceY,
      connectsToOcean: last.waterSurfaceY <= ISLAND_WORLD_BOUNDS.waterSurfaceY + 0.1,
      flowsMonotonicallyDownhill: uphillCount === 0,
      uphillSegmentCount: uphillCount,
      mouthCoords: { x: last.x, z: last.z },
    };
  });
}

export function computeMarineVesselWaterSync(
  x: number,
  z: number,
  headingRad: number,
  lengthM: number,
  widthM: number,
  elapsedSec: number,
  seaState: SeaStateParams
): { heaveY: number; pitchRad: number; rollRad: number; wakeFoamIntensity: number } {
  const fwdX = Math.sin(headingRad);
  const fwdZ = Math.cos(headingRad);
  const rightX = Math.cos(headingRad);
  const rightZ = -Math.sin(headingRad);
  const hl = Math.max(1.5, lengthM * 0.42);
  const hw = Math.max(0.8, widthM * 0.42);

  const center = sampleOceanWaveHeightAndNormal(x, z, elapsedSec, seaState, 4);
  const bow = sampleOceanWaveHeightAndNormal(x + fwdX * hl, z + fwdZ * hl, elapsedSec, seaState, 4);
  const stern = sampleOceanWaveHeightAndNormal(x - fwdX * hl, z - fwdZ * hl, elapsedSec, seaState, 4);
  const port = sampleOceanWaveHeightAndNormal(x - rightX * hw, z - rightZ * hw, elapsedSec, seaState, 4);
  const stbd = sampleOceanWaveHeightAndNormal(x + rightX * hw, z + rightZ * hw, elapsedSec, seaState, 4);

  const pitchRad = Math.atan2(bow.heightOffset - stern.heightOffset, hl * 2) * 0.82;
  const rollRad = Math.atan2(port.heightOffset - stbd.heightOffset, hw * 2) * 0.82;
  const heaveY = ISLAND_WORLD_BOUNDS.waterSurfaceY + center.heightOffset;
  const wakeFoamIntensity = Math.min(1, 0.25 + center.crestFactor * 0.45 + seaState.chopIntensity * 0.25);

  return {
    heaveY: Number(heaveY.toFixed(4)),
    pitchRad: Number(pitchRad.toFixed(4)),
    rollRad: Number(rollRad.toFixed(4)),
    wakeFoamIntensity: Number(wakeFoamIntensity.toFixed(3)),
  };
}

export function computeAnimatedFoamFactor(params: {
  crestFactor: number;
  depthM: number;
  elapsedSec: number;
  seaState: SeaStateParams;
  wakeIntensity?: number;
  waterfallProximity?: number;
  rockProximity?: number;
}): number {
  const whitecap = Math.max(
    0,
    (params.crestFactor - params.seaState.whitecapThreshold) /
      Math.max(0.08, 1 - params.seaState.whitecapThreshold)
  );
  const shoreFoam =
    params.depthM > 0 && params.depthM < 2.2
      ? (1 - params.depthM / 2.2) * (0.55 + 0.35 * Math.sin(params.elapsedSec * 2.2 + params.depthM * 3.1))
      : 0;
  const rockFoam = (params.rockProximity ?? 0) * (0.5 + 0.3 * Math.sin(params.elapsedSec * 2.9));
  const wake = (params.wakeIntensity ?? 0) * 0.85;
  const waterfall = (params.waterfallProximity ?? 0) * 0.95;

  return Number(Math.max(0, Math.min(1, whitecap * 0.8 + shoreFoam + rockFoam + wake + waterfall)).toFixed(3));
}

export function sampleAnimatedCaustics(
  x: number,
  z: number,
  elapsedSec: number,
  depthM: number,
  sunElevation = 0.65
): number {
  if (depthM <= 0 || depthM > 22 || sunElevation <= 0.02) return 0;
  const p1 = Math.sin(x * 0.42 + elapsedSec * 1.45) * Math.cos(z * 0.38 - elapsedSec * 1.15);
  const p2 = Math.sin((x - z) * 0.29 - elapsedSec * 1.78) * Math.cos((x + z) * 0.31 + elapsedSec * 1.2);
  const raw = Math.pow(Math.max(0, (p1 + p2 + 0.6) * 0.45), 2.4);
  const depthAtten = Math.exp(-depthM * 0.14);
  return Number(Math.max(0, Math.min(1, raw * depthAtten * Math.min(1, sunElevation * 1.35))).toFixed(3));
}

export function computeUnderwaterAtmosphere(
  cameraY: number,
  surfaceY: number,
  depthBelowSurfaceM: number,
  timeOfDayHours: number
): UnderwaterAtmosphereState {
  const belowM = Math.max(0, surfaceY - cameraY);
  const isSubmerged = belowM > 0.04;
  const submergedBlend = Math.max(0, Math.min(1, belowM / 1.4));
  const daylight = Math.max(
    0.15,
    Math.min(1, Math.sin(((timeOfDayHours - 6) / 12) * Math.PI))
  );
  const depthRatio = Math.max(0, Math.min(1, Math.max(belowM, depthBelowSurfaceM * 0.15) / 28));

  const r = Number((0.04 + (0.01 - 0.04) * depthRatio) * daylight);
  const g = Number((0.36 + (0.14 - 0.36) * depthRatio) * daylight);
  const b = Number((0.52 + (0.28 - 0.52) * depthRatio) * daylight);
  const fogHex =
    (Math.round(Math.min(255, r * 255)) << 16) |
    (Math.round(Math.min(255, g * 255)) << 8) |
    Math.round(Math.min(255, b * 255));

  return {
    isSubmerged,
    submergedBlend: Number(submergedBlend.toFixed(3)),
    depthBelowSurfaceM: Number(belowM.toFixed(3)),
    fogColorHex: isSubmerged ? fogHex : 0x93c5fd,
    fogDensity: Number((isSubmerged ? 0.022 + depthRatio * 0.048 : 0.0004).toFixed(4)),
    absorptionColor: [Number(r.toFixed(3)), Number(g.toFixed(3)), Number(b.toFixed(3))],
    lightRayIntensity: Number((isSubmerged ? daylight * (1 - depthRatio * 0.72) : 0).toFixed(3)),
    suspendedParticleDensity: Number((isSubmerged ? 0.38 + depthRatio * 0.45 : 0).toFixed(3)),
    visibilityRangeM: Number((isSubmerged ? Math.max(12, 46 - depthRatio * 30) : 1800).toFixed(1)),
  };
}

/**
 * Single deduplicated water disturbance registry preventing double forces across
 * swimming characters, boats, floating props, rain impacts, waterfalls, and currents.
 */
export class UnifiedWaterDisturbanceRegistry {
  private readonly entries = new Map<string, WaterDisturbance>();
  private readonly maxEntries = 64;

  public upsert(disturbance: WaterDisturbance): void {
    if (this.entries.size >= this.maxEntries && !this.entries.has(disturbance.sourceId)) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey) this.entries.delete(oldestKey);
    }
    this.entries.set(disturbance.sourceId, disturbance);
  }

  public prune(nowSec: number): void {
    for (const [k, d] of this.entries) {
      if (nowSec - d.createdAtSec > d.ttlSec) {
        this.entries.delete(k);
      }
    }
  }

  public sampleNetDisturbanceAt(
    x: number,
    z: number,
    nowSec: number
  ): { rippleHeight: number; foamBoost: number; forceX: number; forceZ: number; activeCount: number } {
    let rippleHeight = 0;
    let foamBoost = 0;
    let forceX = 0;
    let forceZ = 0;
    let activeCount = 0;

    for (const d of this.entries.values()) {
      const age = nowSec - d.createdAtSec;
      if (age < 0 || age > d.ttlSec) continue;
      activeCount++;
      const dist = Math.hypot(x - d.x, z - d.z);
      if (dist > d.radiusM) continue;
      const radialFade = 1 - dist / d.radiusM;
      const timeFade = 1 - age / d.ttlSec;
      const weight = radialFade * timeFade;
      rippleHeight += Math.sin(dist * 2.4 - age * 5.2) * d.strength * 0.08 * weight;
      foamBoost += d.strength * 0.35 * weight;
      forceX += d.forceX * weight;
      forceZ += d.forceZ * weight;
    }

    return {
      rippleHeight: Number(Math.max(-0.35, Math.min(0.35, rippleHeight)).toFixed(4)),
      foamBoost: Number(Math.min(1, foamBoost).toFixed(3)),
      forceX: Number(forceX.toFixed(3)),
      forceZ: Number(forceZ.toFixed(3)),
      activeCount,
    };
  }

  public getActiveCount(): number {
    return this.entries.size;
  }

  public clear(): void {
    this.entries.clear();
  }
}

export const LAGOON_REFLECTION_EXCLUDED_LAYER = 1;

export const LAGOON_WATER_CONSTANTS = {
  shallowColorHex: 0x2f7f80,
  deepColorHex: 0x0b3440,
  waterSurfaceY: -0.38,
  normalTileMetersA: 6.0,
  normalTileMetersB: 25.0,
  scrollSpeedMpsA: 0.03,
  scrollSpeedMpsB: 0.05,
  scrollDirA: [0.84, 0.54] as readonly [number, number],
  scrollDirB: [-0.58, 0.81] as readonly [number, number],
  fresnelF0: 0.02,
  maxCalmWaveAmplitudeM: 0.024,
  planarReflectionWidth: 1280,
  planarReflectionHeight: 720,
  planarReflectionDistortion: 0.02,
  planarReflectionClipBias: 0.004,
} as const;

export interface LagoonReflectionConfig {
  width: number;
  height: number;
  updateIntervalFrames: 1 | 2;
  waterHeight: number;
  distortionStrength: number;
  clipBias: number;
  excludedLayer: number;
}

/**
 * Resolves lagoon planar reflection target resolution and cadence.
 * Desktop/tablet: 1280x720 every frame. Phones: halved (640x360) every second frame.
 */
export function resolveLagoonReflectionConfig(isPhone: boolean): LagoonReflectionConfig {
  const scale = isPhone ? 0.5 : 1;
  return {
    width: Math.round(LAGOON_WATER_CONSTANTS.planarReflectionWidth * scale),
    height: Math.round(LAGOON_WATER_CONSTANTS.planarReflectionHeight * scale),
    updateIntervalFrames: isPhone ? 2 : 1,
    waterHeight: LAGOON_WATER_CONSTANTS.waterSurfaceY,
    distortionStrength: LAGOON_WATER_CONSTANTS.planarReflectionDistortion,
    clipBias: LAGOON_WATER_CONSTANTS.planarReflectionClipBias,
    excludedLayer: LAGOON_REFLECTION_EXCLUDED_LAYER,
  };
}

/**
 * Mirrors a camera position, forward vector, and up vector across y = waterHeight.
 */
export function computeLagoonReflectedCameraState(
  camPos: readonly [number, number, number],
  camForward: readonly [number, number, number],
  camUp: readonly [number, number, number],
  waterHeight: number = LAGOON_WATER_CONSTANTS.waterSurfaceY
): {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
} {
  const reflectedY = 2 * waterHeight - camPos[1];
  return {
    position: [camPos[0], reflectedY, camPos[2]],
    target: [camPos[0] + camForward[0], reflectedY - camForward[1], camPos[2] + camForward[2]],
    up: [camUp[0], -camUp[1], camUp[2]],
  };
}

interface PeriodicWaveMode {
  kx: number;
  kz: number;
  amp: number;
  phase: number;
}

const NORMAL_MAP_A_MODES: PeriodicWaveMode[] = [
  { kx: 1, kz: 2, amp: 0.026, phase: 0.4 },
  { kx: -2, kz: 1, amp: 0.022, phase: 1.7 },
  { kx: 3, kz: -2, amp: 0.015, phase: 2.9 },
  { kx: -1, kz: -3, amp: 0.014, phase: 0.8 },
  { kx: 4, kz: 3, amp: 0.010, phase: 4.1 },
  { kx: -4, kz: 2, amp: 0.009, phase: 5.2 },
  { kx: 2, kz: -5, amp: 0.006, phase: 2.1 },
  { kx: 5, kz: 1, amp: 0.005, phase: 3.6 },
];

const NORMAL_MAP_B_MODES: PeriodicWaveMode[] = [
  { kx: 1, kz: 1, amp: 0.032, phase: 1.1 },
  { kx: -1, kz: 2, amp: 0.024, phase: 2.4 },
  { kx: 2, kz: -1, amp: 0.019, phase: 4.3 },
  { kx: -2, kz: -2, amp: 0.014, phase: 0.5 },
  { kx: 3, kz: 1, amp: 0.010, phase: 3.2 },
  { kx: -3, kz: 2, amp: 0.008, phase: 5.0 },
  { kx: 1, kz: -3, amp: 0.008, phase: 1.9 },
];

/**
 * Builds a seamless tileable tangent-space normal DataTexture from integer-periodic
 * multi-directional wave harmonics. Works in both browser WebGL and Node tests.
 */
export function createProceduralLagoonNormalMap(
  variant: 'fine_6m' | 'swell_25m',
  size = 256
): THREE.DataTexture {
  const modes = variant === 'fine_6m' ? NORMAL_MAP_A_MODES : NORMAL_MAP_B_MODES;
  const slopeScale = variant === 'fine_6m' ? 0.24 : 0.20;
  const data = new Uint8Array(size * size * 4);
  const twoPi = Math.PI * 2;

  for (let iy = 0; iy < size; iy++) {
    const v = iy / size;
    for (let ix = 0; ix < size; ix++) {
      const u = ix / size;
      let dhdu = 0;
      let dhdv = 0;
      for (let m = 0; m < modes.length; m++) {
        const mode = modes[m];
        const arg = twoPi * (mode.kx * u + mode.kz * v) + mode.phase;
        const c = Math.cos(arg);
        dhdu += mode.amp * twoPi * mode.kx * c;
        dhdv += mode.amp * twoPi * mode.kz * c;
      }
      const nx = -dhdu * slopeScale;
      const ny = -dhdv * slopeScale;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const offset = (iy * size + ix) * 4;
      data[offset] = Math.max(0, Math.min(255, Math.round((nx * invLen * 0.5 + 0.5) * 255)));
      data[offset + 1] = Math.max(0, Math.min(255, Math.round((ny * invLen * 0.5 + 0.5) * 255)));
      data[offset + 2] = Math.max(0, Math.min(255, Math.round((nz * invLen * 0.5 + 0.5) * 255)));
      data[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export interface LagoonWaterUniforms {
  uTime: { value: number };
  uWaveScale: { value: number };
  uNormalMapA: { value: THREE.DataTexture };
  uNormalMapB: { value: THREE.DataTexture };
  uShallowColor: { value: THREE.Color };
  uDeepColor: { value: THREE.Color };
  uSkyHorizonColor: { value: THREE.Color };
  uCameraPos: { value: THREE.Vector3 };
  uShorelineX: { value: number };
  uTileSizeA: { value: number };
  uTileSizeB: { value: number };
  uScrollSpeedA: { value: number };
  uScrollSpeedB: { value: number };
  uFresnelF0: { value: number };
  uCloudCover: { value: number };
  uPlanarReflection: { value: THREE.Texture | null };
  uReflectionMatrix: { value: THREE.Matrix4 };
  uReflectionNormalStrength: { value: number };
  uHasPlanarReflection: { value: number };
}

export interface LagoonPlanarReflectionPass {
  renderTarget: THREE.WebGLRenderTarget;
  virtualCamera: THREE.PerspectiveCamera;
  textureMatrix: THREE.Matrix4;
  config: LagoonReflectionConfig;
  render: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    hiddenObjects?: readonly (THREE.Object3D | null | undefined)[]
  ) => boolean;
  setPhoneMode: (isPhone: boolean) => void;
  getStats: () => {
    width: number;
    height: number;
    halfFloat: boolean;
    updateIntervalFrames: 1 | 2;
    waterHeight: number;
    distortionStrength: number;
    excludedLayer: number;
    renderedFrames: number;
    skippedFrames: number;
    lastRenderMs: number;
  };
  dispose: () => void;
}

/**
 * Dedicated planar mirror pass for the lagoon only.
 * Mirrors the camera across waterHeight, clips geometry below the water with Lengyel's
 * oblique near plane, hides small props via layer exclusion, and halves target size +
 * updates every second frame on phones.
 */
export function createLagoonPlanarReflectionPass(
  isPhone: boolean,
  oceanShader: UnifiedOceanShaderHandles
): LagoonPlanarReflectionPass {
  let config = resolveLagoonReflectionConfig(isPhone);
  let renderTarget = new THREE.WebGLRenderTarget(config.width, config.height, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    depthBuffer: true,
    stencilBuffer: false,
  });
  renderTarget.texture.name = 'LagoonPlanarReflection.color';
  renderTarget.texture.colorSpace = THREE.NoColorSpace;
  renderTarget.texture.generateMipmaps = false;

  const virtualCamera = new THREE.PerspectiveCamera();
  virtualCamera.layers.set(0); // Exclude LAGOON_REFLECTION_EXCLUDED_LAYER (small props)

  const textureMatrix = new THREE.Matrix4();
  oceanShader.uniforms.uPlanarReflection.value = renderTarget.texture;
  oceanShader.uniforms.uReflectionMatrix.value = textureMatrix;
  oceanShader.uniforms.uReflectionNormalStrength.value = config.distortionStrength;
  oceanShader.uniforms.uHasPlanarReflection.value = 0.0;

  // Reusable scratch objects (zero per-frame allocations)
  const cameraWorldPos = new THREE.Vector3();
  const cameraFwd = new THREE.Vector3();
  const cameraUp = new THREE.Vector3();
  const reflectorPos = new THREE.Vector3();
  const worldNormal = new THREE.Vector3(0, 1, 0);
  const clipPlane = new THREE.Plane();
  const clipVec = new THREE.Vector4();
  const qVec = new THREE.Vector4();
  const savedVisibility: boolean[] = [];

  let frameCounter = 0;
  let renderedFrames = 0;
  let skippedFrames = 0;
  let lastRenderMs = 0;
  let hasValidFrame = false;

  const setPhoneMode = (nextIsPhone: boolean) => {
    const nextConfig = resolveLagoonReflectionConfig(nextIsPhone);
    if (
      nextConfig.width === config.width &&
      nextConfig.height === config.height &&
      nextConfig.updateIntervalFrames === config.updateIntervalFrames
    ) {
      return;
    }
    config = nextConfig;
    renderTarget.setSize(config.width, config.height);
    hasValidFrame = false;
    oceanShader.uniforms.uHasPlanarReflection.value = 0.0;
  };

  const render: LagoonPlanarReflectionPass['render'] = (
    renderer,
    targetScene,
    camera,
    hiddenObjects = []
  ) => {
    camera.updateMatrixWorld();
    cameraWorldPos.setFromMatrixPosition(camera.matrixWorld);

    if (cameraWorldPos.y <= config.waterHeight + 0.08) {
      oceanShader.uniforms.uHasPlanarReflection.value = 0.0;
      skippedFrames++;
      return false;
    }

    const currentFrame = frameCounter++;
    if (hasValidFrame && config.updateIntervalFrames > 1 && currentFrame % config.updateIntervalFrames !== 0) {
      skippedFrames++;
      return false;
    }

    const startMs = typeof performance !== 'undefined' ? performance.now() : 0;

    camera.getWorldDirection(cameraFwd);
    cameraUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const mirrored = computeLagoonReflectedCameraState(
      [cameraWorldPos.x, cameraWorldPos.y, cameraWorldPos.z],
      [cameraFwd.x, cameraFwd.y, cameraFwd.z],
      [cameraUp.x, cameraUp.y, cameraUp.z],
      config.waterHeight
    );

    virtualCamera.fov = camera.fov;
    virtualCamera.aspect = camera.aspect;
    virtualCamera.near = camera.near;
    virtualCamera.far = camera.far;
    virtualCamera.layers.set(0);
    virtualCamera.position.set(mirrored.position[0], mirrored.position[1], mirrored.position[2]);
    virtualCamera.up.set(mirrored.up[0], mirrored.up[1], mirrored.up[2]);
    virtualCamera.lookAt(mirrored.target[0], mirrored.target[1], mirrored.target[2]);
    virtualCamera.updateMatrixWorld(true);
    virtualCamera.updateProjectionMatrix();

    // Projective texture matrix maps lagoon world coordinates into virtualCamera UV [0..1]
    textureMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    textureMatrix.multiply(virtualCamera.projectionMatrix);
    textureMatrix.multiply(virtualCamera.matrixWorldInverse);

    // Lengyel oblique near-plane clip discards geometry below y = config.waterHeight
    reflectorPos.set(cameraWorldPos.x, config.waterHeight, cameraWorldPos.z);
    clipPlane.setFromNormalAndCoplanarPoint(worldNormal, reflectorPos);
    clipPlane.applyMatrix4(virtualCamera.matrixWorldInverse);
    clipVec.set(clipPlane.normal.x, clipPlane.normal.y, clipPlane.normal.z, clipPlane.constant);
    const proj = virtualCamera.projectionMatrix;
    qVec.x = (Math.sign(clipVec.x) + proj.elements[8]) / proj.elements[0];
    qVec.y = (Math.sign(clipVec.y) + proj.elements[9]) / proj.elements[5];
    qVec.z = -1.0;
    qVec.w = (1.0 + proj.elements[10]) / proj.elements[14];
    const dotVal = clipVec.dot(qVec);
    if (Math.abs(dotVal) > 1e-6) {
      clipVec.multiplyScalar(2.0 / dotVal);
      proj.elements[2] = clipVec.x;
      proj.elements[6] = clipVec.y;
      proj.elements[10] = clipVec.z + 1.0 - config.clipBias;
      proj.elements[14] = clipVec.w;
    }

    const prevTarget = renderer.getRenderTarget();
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevXrEnabled = renderer.xr.enabled;
    const prevToneMapping = renderer.toneMapping;

    savedVisibility.length = hiddenObjects.length;
    for (let i = 0; i < hiddenObjects.length; i++) {
      const obj = hiddenObjects[i];
      savedVisibility[i] = obj ? obj.visible : false;
      if (obj) obj.visible = false;
    }

    renderer.shadowMap.autoUpdate = false;
    renderer.xr.enabled = false;
    renderer.toneMapping = THREE.NoToneMapping;

    try {
      renderer.setRenderTarget(renderTarget);
      renderer.state.buffers.depth.setMask(true);
      renderer.clear(true, true, false);
      renderer.render(targetScene, virtualCamera);
      hasValidFrame = true;
      renderedFrames++;
      oceanShader.uniforms.uHasPlanarReflection.value = 1.0;
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.xr.enabled = prevXrEnabled;
      renderer.toneMapping = prevToneMapping;
      for (let i = 0; i < hiddenObjects.length; i++) {
        const obj = hiddenObjects[i];
        if (obj) obj.visible = savedVisibility[i];
      }
    }

    if (typeof performance !== 'undefined') {
      lastRenderMs = performance.now() - startMs;
    }
    return true;
  };

  const getStats = () => ({
    width: config.width,
    height: config.height,
    halfFloat: renderTarget.texture.type === THREE.HalfFloatType,
    updateIntervalFrames: config.updateIntervalFrames,
    waterHeight: config.waterHeight,
    distortionStrength: oceanShader.uniforms.uReflectionNormalStrength.value,
    excludedLayer: config.excludedLayer,
    renderedFrames,
    skippedFrames,
    lastRenderMs: Number(lastRenderMs.toFixed(2)),
  });

  const dispose = () => {
    oceanShader.uniforms.uHasPlanarReflection.value = 0.0;
    oceanShader.uniforms.uPlanarReflection.value = null;
    renderTarget.dispose();
  };

  return {
    renderTarget,
    virtualCamera,
    textureMatrix,
    config,
    render,
    setPhoneMode,
    getStats,
    dispose,
  };
}

export interface UnifiedOceanShaderHandles {
  material: THREE.MeshPhysicalMaterial;
  uniforms: LagoonWaterUniforms;
  normalMapA: THREE.DataTexture;
  normalMapB: THREE.DataTexture;
  qualityTier: WaterQualityTier;
  update: (params: {
    elapsedSec: number;
    sunDir: THREE.Vector3;
    sunColor: THREE.Color;
    skyColor: THREE.Color;
    horizonColor?: THREE.Color;
    shallowColor?: THREE.Color;
    deepColor?: THREE.Color;
    moonDir?: THREE.Vector3;
    moonIntensity?: number;
    cloudCoverage?: number;
    seaState: SeaStateParams;
    cameraPos: THREE.Vector3;
  }) => void;
  dispose: () => void;
}

/**
 * Calm lagoon water shader built on Three.js MeshPhysicalMaterial so scene fog,
 * ACES Filmic tone mapping, PCF shadows (receiveShadow), and PMREM sky reflections
 * all operate natively alongside two scrolling world-space normal maps (6m @ 0.03 m/s
 * and 25m @ 0.05 m/s), #2f7f80->#0b3440 depth gradient, F0 = 0.02 Fresnel, and
 * normal-distorted planar lagoon reflection.
 */
export function createUnifiedOceanShaderMaterial(
  qualityTier: WaterQualityTier
): UnifiedOceanShaderHandles {
  const texSize = qualityTier === 'low' ? 128 : 256;
  const normalMapA = createProceduralLagoonNormalMap('fine_6m', texSize);
  const normalMapB = createProceduralLagoonNormalMap('swell_25m', texSize);

  const uniforms: LagoonWaterUniforms = {
    uTime: { value: 0 },
    uWaveScale: { value: 0.65 },
    uNormalMapA: { value: normalMapA },
    uNormalMapB: { value: normalMapB },
    uShallowColor: { value: new THREE.Color(LAGOON_WATER_CONSTANTS.shallowColorHex) },
    uDeepColor: { value: new THREE.Color(LAGOON_WATER_CONSTANTS.deepColorHex) },
    uSkyHorizonColor: { value: new THREE.Color(0xb4cbe4) },
    uCameraPos: { value: new THREE.Vector3(0, 12, 30) },
    uShorelineX: { value: 64.2 },
    uTileSizeA: { value: LAGOON_WATER_CONSTANTS.normalTileMetersA },
    uTileSizeB: { value: LAGOON_WATER_CONSTANTS.normalTileMetersB },
    uScrollSpeedA: { value: LAGOON_WATER_CONSTANTS.scrollSpeedMpsA },
    uScrollSpeedB: { value: LAGOON_WATER_CONSTANTS.scrollSpeedMpsB },
    uFresnelF0: { value: LAGOON_WATER_CONSTANTS.fresnelF0 },
    uCloudCover: { value: 0.14 },
    uPlanarReflection: { value: null },
    uReflectionMatrix: { value: new THREE.Matrix4() },
    uReflectionNormalStrength: { value: LAGOON_WATER_CONSTANTS.planarReflectionDistortion },
    uHasPlanarReflection: { value: 0.0 },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.075,
    metalness: 0.0,
    ior: 1.3292,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    envMapIntensity: 1.35,
    fog: true,
    toneMapped: true,
    transparent: false,
    depthWrite: true,
  });

  material.userData.isUnifiedLagoonWaterShader = true;
  material.userData.uniforms = uniforms;
  material.customProgramCacheKey = () => 'urbanverse_calm_lagoon_water_v2_planar';

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWaveScale;
        uniform float uShorelineX;
        uniform mat4 uReflectionMatrix;
        varying vec3 vLagoonWorldPos;
        varying vec4 vLagoonMirrorCoord;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 lagoonBaseW = modelMatrix * vec4(transformed, 1.0);
        float lagoonShoreD = max(0.0, lagoonBaseW.x - uShorelineX);
        float lagoonShoreDamp = smoothstep(0.0, 18.0, lagoonShoreD);
        float lagoonAmp = clamp(uWaveScale, 0.35, 1.25) * ${LAGOON_WATER_CONSTANTS.maxCalmWaveAmplitudeM.toFixed(4)} * lagoonShoreDamp;
        float lagoonW1 = sin(lagoonBaseW.x * 0.28 + lagoonBaseW.z * 0.19 - uTime * 0.92);
        float lagoonW2 = cos(lagoonBaseW.x * -0.17 + lagoonBaseW.z * 0.26 - uTime * 0.68);
        transformed.y += lagoonAmp * (0.62 * lagoonW1 + 0.38 * lagoonW2);`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 lagoonFinalW = modelMatrix * vec4(transformed, 1.0);
        vLagoonWorldPos = lagoonFinalW.xyz;
        vLagoonMirrorCoord = uReflectionMatrix * lagoonFinalW;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform sampler2D uNormalMapA;
        uniform sampler2D uNormalMapB;
        uniform vec3 uShallowColor;
        uniform vec3 uDeepColor;
        uniform vec3 uSkyHorizonColor;
        uniform vec3 uCameraPos;
        uniform float uShorelineX;
        uniform float uTileSizeA;
        uniform float uTileSizeB;
        uniform float uScrollSpeedA;
        uniform float uScrollSpeedB;
        uniform float uFresnelF0;
        uniform float uCloudCover;
        uniform sampler2D uPlanarReflection;
        uniform float uReflectionNormalStrength;
        uniform float uHasPlanarReflection;
        varying vec3 vLagoonWorldPos;
        varying vec4 vLagoonMirrorCoord;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          // Blend from #2f7f80 near the shore to #0b3440 in deep water
          float inViceBayShore = (1.0 - smoothstep(850.0, 1500.0, abs(vLagoonWorldPos.z))) * smoothstep(24.0, 54.0, vLagoonWorldPos.x);
          float distShore = max(0.0, vLagoonWorldPos.x - uShorelineX);
          float eastDepthT = smoothstep(0.0, 92.0, distShore);
          float depthT = mix(1.0, eastDepthT, inViceBayShore);
          diffuseColor.rgb = mix(uShallowColor, uDeepColor, depthT);
        }`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec2 lagoonRippleXY = vec2(0.0);
        {
          vec2 dirA = normalize(vec2(${LAGOON_WATER_CONSTANTS.scrollDirA[0]}, ${LAGOON_WATER_CONSTANTS.scrollDirA[1]}));
          vec2 dirB = normalize(vec2(${LAGOON_WATER_CONSTANTS.scrollDirB[0]}, ${LAGOON_WATER_CONSTANTS.scrollDirB[1]}));
          vec2 uvA = vLagoonWorldPos.xz / uTileSizeA + dirA * (uTime * uScrollSpeedA / uTileSizeA);
          vec2 uvB = vLagoonWorldPos.xz / uTileSizeB + dirB * (uTime * uScrollSpeedB / uTileSizeB);
          vec3 nA = texture2D(uNormalMapA, uvA).xyz * 2.0 - 1.0;
          vec3 nB = texture2D(uNormalMapB, uvB).xyz * 2.0 - 1.0;
          lagoonRippleXY = nA.xy * 0.62 + nB.xy * 0.52;
          float camDistW = length(uCameraPos - vLagoonWorldPos);
          float detailAtten = 1.0 - smoothstep(95.0, 280.0, camDistW) * 0.52;
          vec3 worldLagoonN = normalize(vec3(lagoonRippleXY.x * detailAtten, 1.0, lagoonRippleXY.y * detailAtten));
          normal = normalize((viewMatrix * vec4(worldLagoonN, 0.0)).xyz);
        }`
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        material.specularColor = vec3(uFresnelF0);
        material.specularColorBlended = vec3(uFresnelF0);
        material.specularF90 = 1.0;`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          float ndotvLagoon = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
          float fresnelLagoon = uFresnelF0 + (1.0 - uFresnelF0) * pow(1.0 - ndotvLagoon, 5.0);
          vec3 fallbackSpec = reflectedLight.indirectSpecular;
          #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
            fallbackSpec += radiance * fresnelLagoon * 0.72;
          #else
            fallbackSpec += uSkyHorizonColor * (1.0 - uCloudCover * 0.3) * fresnelLagoon * 0.85;
          #endif
          float planarMask = 0.0;
          vec3 planarCol = fallbackSpec;
          if (uHasPlanarReflection > 0.5 && vLagoonMirrorCoord.w > 0.001) {
            vec2 reflUv = vLagoonMirrorCoord.xy / vLagoonMirrorCoord.w;
            vec2 distortedUv = reflUv + lagoonRippleXY * uReflectionNormalStrength;
            vec2 edgeFade = smoothstep(vec2(0.0), vec2(0.035), distortedUv) * (1.0 - smoothstep(vec2(0.965), vec2(1.0), distortedUv));
            planarMask = edgeFade.x * edgeFade.y;
            vec2 clampedUv = clamp(distortedUv, vec2(0.002), vec2(0.998));
            planarCol = texture2D(uPlanarReflection, clampedUv).rgb;
          }
          reflectedLight.indirectDiffuse *= (1.0 - fresnelLagoon * 0.82);
          reflectedLight.directDiffuse *= (1.0 - fresnelLagoon * 0.55);
          reflectedLight.indirectSpecular = mix(fallbackSpec, planarCol * fresnelLagoon, planarMask);
        }`
      );
  };

  return {
    material,
    uniforms,
    normalMapA,
    normalMapB,
    qualityTier,
    update(params) {
      uniforms.uTime.value = params.elapsedSec;
      uniforms.uWaveScale.value = Math.min(0.95, Math.max(0.45, params.seaState.waveScale * 0.7));
      uniforms.uSkyHorizonColor.value.copy(params.horizonColor ?? params.skyColor);
      if (params.shallowColor) uniforms.uShallowColor.value.copy(params.shallowColor);
      if (params.deepColor) uniforms.uDeepColor.value.copy(params.deepColor);
      if (typeof params.cloudCoverage === 'number') {
        uniforms.uCloudCover.value = params.cloudCoverage;
      }
      uniforms.uCameraPos.value.copy(params.cameraPos);
    },
    dispose() {
      normalMapA.dispose();
      normalMapB.dispose();
      material.dispose();
    },
  };
}


