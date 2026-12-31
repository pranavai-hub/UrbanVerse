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

export interface UnifiedOceanShaderHandles {
  material: THREE.ShaderMaterial;
  qualityTier: WaterQualityTier;
  update: (params: {
    elapsedSec: number;
    sunDir: THREE.Vector3;
    sunColor: THREE.Color;
    skyColor: THREE.Color;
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
 * Creates the upgraded Phase 73–75 GPU ShaderMaterial for ocean water:
 * multi-wave Gerstner displacement, shallow/deep depth tint, Schlick Fresnel sky/sun reflection,
 * animated shoreline + whitecap foam, shallow caustics, and device quality scaling.
 */
export function createUnifiedOceanShaderMaterial(
  qualityTier: WaterQualityTier
): UnifiedOceanShaderHandles {
  const octaveCount = qualityTier === 'high' ? 5 : qualityTier === 'medium' ? 3 : 2;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uWaveScale: { value: 0.7 },
      uChop: { value: 0.35 },
      uWhitecapThresh: { value: 0.72 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.38).normalize() },
      uSunColor: { value: new THREE.Color(0xfffbeb) },
      uSkyColor: { value: new THREE.Color(0x7dd3fc) },
      uMoonDir: { value: new THREE.Vector3(-0.45, 0.55, -0.35).normalize() },
      uMoonIntensity: { value: 0.0 },
      uCloudCover: { value: 0.14 },
      uShallowColor: { value: new THREE.Color(0x0f7278) },
      uDeepColor: { value: new THREE.Color(0x062d3c) },
      uCameraPos: { value: new THREE.Vector3(0, 12, 30) },
      uShorelineX: { value: 64.2 },
      uOctaves: { value: octaveCount },
      uFoamDetail: { value: qualityTier === 'low' ? 0.55 : 1.0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uWaveScale;
      uniform float uChop;
      uniform int uOctaves;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      void main() {
        vec4 worldBase = modelMatrix * vec4(position, 1.0);
        float wx = worldBase.x;
        float wz = worldBase.z;
        float h = 0.0;
        float dhx = 0.0;
        float dhz = 0.0;

        // Octave 1
        float k1 = 6.28318 / 42.0;
        float p1 = k1 * (0.86 * wx + 0.51 * wz) - 1.15 * uTime;
        float a1 = 0.24 * uWaveScale;
        h += a1 * sin(p1);
        dhx += k1 * a1 * cos(p1) * 0.86;
        dhz += k1 * a1 * cos(p1) * 0.51;

        // Octave 2
        if (uOctaves >= 2) {
          float k2 = 6.28318 / 26.0;
          float p2 = k2 * (-0.42 * wx + 0.91 * wz) - 1.38 * uTime;
          float a2 = 0.14 * uWaveScale;
          h += a2 * sin(p2);
          dhx += k2 * a2 * cos(p2) * -0.42;
          dhz += k2 * a2 * cos(p2) * 0.91;
        }

        // Octave 3
        if (uOctaves >= 3) {
          float k3 = 6.28318 / 16.5;
          float p3 = k3 * (0.97 * wx - 0.24 * wz) - 1.72 * uTime;
          float a3 = 0.085 * uWaveScale * (0.6 + 0.4 * uChop);
          h += a3 * sin(p3);
          dhx += k3 * a3 * cos(p3) * 0.97;
          dhz += k3 * a3 * cos(p3) * -0.24;
        }

        // Octave 4 & 5 (High quality)
        if (uOctaves >= 4) {
          float k4 = 6.28318 / 10.2;
          float p4 = k4 * (-0.78 * wx - 0.62 * wz) - 2.15 * uTime;
          float a4 = 0.048 * uWaveScale;
          h += a4 * sin(p4);
          dhx += k4 * a4 * cos(p4) * -0.78;
          dhz += k4 * a4 * cos(p4) * -0.62;
        }
        if (uOctaves >= 5) {
          float k5 = 6.28318 / 6.4;
          float p5 = k5 * (0.21 * wx + 0.98 * wz) - 2.65 * uTime;
          float a5 = 0.025 * uWaveScale;
          h += a5 * sin(p5);
          dhx += k5 * a5 * cos(p5) * 0.21;
          dhz += k5 * a5 * cos(p5) * 0.98;
        }

        worldBase.y += h;
        vWorldPos = worldBase.xyz;
        vNormal = normalize(vec3(-dhx * 1.45, 1.0, -dhz * 1.45));
        vCrest = clamp((h / max(0.08, uWaveScale * 0.45) + 0.3), 0.0, 1.0);
        gl_Position = projectionMatrix * viewMatrix * worldBase;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWhitecapThresh;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uMoonDir;
      uniform float uMoonIntensity;
      uniform float uCloudCover;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uCameraPos;
      uniform float uShorelineX;
      uniform float uFoamDetail;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      void main() {
        float distShore = max(0.0, vWorldPos.x - uShorelineX);
        float depthT = clamp(distShore / 75.0, 0.0, 1.0);

        // Dual-frequency moving wave normal perturbation for crisp sunlight glints
        float r1 = sin(vWorldPos.x * 0.85 + uTime * 2.1) * cos(vWorldPos.z * 0.72 - uTime * 1.6);
        float r2 = sin(vWorldPos.x * 1.95 - uTime * 2.8 + vWorldPos.z * 1.35) * cos(vWorldPos.z * 2.15 + uTime * 2.2);
        vec3 N = normalize(vNormal + vec3(r1 * 0.11 + r2 * 0.06, 0.0, -r1 * 0.11 + r2 * 0.05));
        vec3 V = normalize(uCameraPos - vWorldPos);

        // Schlick Fresnel reflection
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 4.0);

        vec3 baseWater = mix(uShallowColor, uDeepColor, depthT);

        // Subtle shallow caustic shimmer
        float caust = pow(max(0.0, sin(vWorldPos.x * 0.45 + uTime * 1.4) * cos(vWorldPos.z * 0.41 - uTime * 1.2) + 0.45), 2.5);
        baseWater += vec3(0.18, 0.34, 0.42) * caust * (1.0 - depthT) * 0.45 * (1.0 - uCloudCover * 0.55);

        // Sky & cloud overcast reflection + Sun specular glint
        vec3 col = mix(baseWater, uSkyColor * mix(0.92, 0.68, uCloudCover), fresnel * 0.68);
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 110.0) * (1.0 - uCloudCover * 0.65);
        col += uSunColor * spec * 1.35;

        // Phase 76–77 night-time moon shimmer & subtle star sparkle reflection
        if (uMoonIntensity > 0.01) {
          vec3 Hm = normalize(normalize(uMoonDir) + V);
          float moonSpec = pow(max(dot(N, Hm), 0.0), 72.0) * (1.0 - uCloudCover * 0.7);
          float starSparkle = pow(max(0.0, sin(vWorldPos.x * 2.1 + uTime * 3.0) * cos(vWorldPos.z * 1.9 - uTime * 2.4)), 14.0);
          col += vec3(0.82, 0.9, 1.0) * (moonSpec * 1.2 + starSparkle * 0.14 * fresnel) * uMoonIntensity;
        }

        // Shoreline breaking foam + whitecaps
        float shoreBand = (1.0 - smoothstep(0.0, 9.5, distShore)) * (0.58 + 0.42 * sin(distShore * 1.6 - uTime * 2.4));
        float whitecap = smoothstep(uWhitecapThresh, 1.0, vCrest) * 0.65 * uFoamDetail;
        float foam = clamp(shoreBand + whitecap, 0.0, 1.0);
        col = mix(col, vec3(0.88, 0.96, 1.0), foam * 0.8);

        float alpha = mix(0.68, 0.96, smoothstep(0.0, 16.0, distShore));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  return {
    material,
    qualityTier,
    update(params) {
      material.uniforms.uTime.value = params.elapsedSec;
      material.uniforms.uWaveScale.value = params.seaState.waveScale;
      material.uniforms.uChop.value = params.seaState.chopIntensity;
      material.uniforms.uWhitecapThresh.value = params.seaState.whitecapThreshold;
      material.uniforms.uSunDir.value.copy(params.sunDir).normalize();
      material.uniforms.uSunColor.value.copy(params.sunColor);
      material.uniforms.uSkyColor.value.copy(params.skyColor);
      if (params.shallowColor) material.uniforms.uShallowColor.value.copy(params.shallowColor);
      if (params.deepColor) material.uniforms.uDeepColor.value.copy(params.deepColor);
      if (params.moonDir) material.uniforms.uMoonDir.value.copy(params.moonDir).normalize();
      if (typeof params.moonIntensity === 'number') material.uniforms.uMoonIntensity.value = params.moonIntensity;
      if (typeof params.cloudCoverage === 'number') material.uniforms.uCloudCover.value = params.cloudCoverage;
      material.uniforms.uCameraPos.value.copy(params.cameraPos);
    },
    dispose() {
      material.dispose();
    },
  };
}
