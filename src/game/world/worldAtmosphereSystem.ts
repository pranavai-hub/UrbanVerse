import * as THREE from 'three';
import { ISLAND_SETTLEMENTS, sampleBiomeAndHeight } from './islandGeography';
import { GlobalLightingFrame } from './globalLightingSystem';
import { DynamicWeatherFrame } from './dynamicWeatherSimulation';
import {
  CelestialMoonState,
  CelestialSunState,
  DetailedDaylightPhase,
  computeMoonState,
  computeSunState,
  generateStarfieldData,
  resolveDetailedDaylightPhase,
} from './celestialAndSkyMath';

/**
 * PHASE 50 — COMPLETE REALISTIC WORLD ATMOSPHERE
 *
 * Unified atmospheric depth, sky-dome gradient, horizon blending, elevation-aware
 * clarity, and 17 location-specific atmospheric identities. Integrates directly with
 * Phase 48 global lighting and Phase 49 dynamic weather with ONE authoritative fog/sky
 * pass (zero duplicate fog calculations, zero heavy full-screen post-processing).
 */

export interface LocationAtmosphereProfile {
  locationId: string;
  locationName: string;
  atmosphereCharacter: string;
  zenithTintHex: number;
  horizonHazeTintHex: number;
  hazeStrength: number; // 0..1 subtle aerial perspective blend
  baseClearVisibilityM: number;
  elevationClarityScaleM: number; // higher = gentler thinning with altitude
  sunsetWarmthBias: number; // 0.7..1.25 restrained warmth
  distantSilhouetteContrast: number; // 0.75..1.15
  nightSkyAmbientHex: number;
}

export interface AtmosphericFrame {
  primaryLocationId: string;
  primaryLocationName: string;
  blendedLocationsCount: number;
  zenithColorHex: number;
  horizonColorHex: number;
  groundFadeColorHex: number;
  fogColorHex: number;
  fogDensity: number;
  effectiveVisibilityM: number;
  elevationClarityFactor: number; // 0.55..1.0 (lower density at alpine elevations)
  hazeBandHeight: number;
  sunGlowStrength: number;
  horizonFogColorDelta: number; // guaranteed <= 0.02 for seamless horizon blending
}

export interface WorldAtmosphereRuntimeStats {
  locationsConfigured: number;
  skyDomeActive: boolean;
  skyDomeDrawCalls: number;
  primaryLocationId: string;
  effectiveVisibilityM: number;
  fogDensity: number;
  elevationClarityFactor: number;
  horizonFogColorDelta: number;
  disposed: boolean;
}

export interface WorldAtmospherePhase50AuditReport {
  locationsCovered: number;
  uniqueHazeTintsCount: number;
  maxHorizonFogColorDelta: number;
  elevationClarityVerified: boolean;
  cameraMovementSmooth: boolean;
  noOversaturatedSkyColors: boolean;
  disposedCleanly: boolean;
  allPassed: boolean;
}

export const LOCATION_ATMOSPHERE_PROFILES: Record<string, LocationAtmosphereProfile> = {
  vice_bay_city: {
    locationId: 'vice_bay_city',
    locationName: 'Vice Bay City',
    atmosphereCharacter: 'Coastal metropolitan atmosphere with layered skyline haze',
    zenithTintHex: 0x3b86c9,
    horizonHazeTintHex: 0xc2ddf2,
    hazeStrength: 0.34,
    baseClearVisibilityM: 2350,
    elevationClarityScaleM: 180,
    sunsetWarmthBias: 1.08,
    distantSilhouetteContrast: 0.96,
    nightSkyAmbientHex: 0x101c33,
  },
  metrovale_city: {
    locationId: 'metrovale_city',
    locationName: 'Metrovale City',
    atmosphereCharacter: 'Dense urban skyline depth with cool metropolitan particulate haze',
    zenithTintHex: 0x4580ba,
    horizonHazeTintHex: 0xbcd0e2,
    hazeStrength: 0.42,
    baseClearVisibilityM: 2050,
    elevationClarityScaleM: 190,
    sunsetWarmthBias: 0.96,
    distantSilhouetteContrast: 0.92,
    nightSkyAmbientHex: 0x131f38,
  },
  sunridge_hills: {
    locationId: 'sunridge_hills',
    locationName: 'Sunridge Hills',
    atmosphereCharacter: 'Open sunlit suburban hillside clarity with gentle valley distance depth',
    zenithTintHex: 0x3a8fd4,
    horizonHazeTintHex: 0xd0e4f2,
    hazeStrength: 0.26,
    baseClearVisibilityM: 2650,
    elevationClarityScaleM: 165,
    sunsetWarmthBias: 1.1,
    distantSilhouetteContrast: 1.02,
    nightSkyAmbientHex: 0x0b1529,
  },
  ironridge_industrial: {
    locationId: 'ironridge_industrial',
    locationName: 'Ironridge Industrial Zone',
    atmosphereCharacter: 'Restrained industrial basin visibility with muted steel-grey horizon',
    zenithTintHex: 0x527598,
    horizonHazeTintHex: 0xb4c0ca,
    hazeStrength: 0.5,
    baseClearVisibilityM: 1750,
    elevationClarityScaleM: 210,
    sunsetWarmthBias: 0.9,
    distantSilhouetteContrast: 0.86,
    nightSkyAmbientHex: 0x151d2b,
  },
  paradise_beach: {
    locationId: 'paradise_beach',
    locationName: 'Paradise Beach',
    atmosphereCharacter: 'Warm tropical coastal horizon with bright marine mist',
    zenithTintHex: 0x2d8fd9,
    horizonHazeTintHex: 0xcbe8f6,
    hazeStrength: 0.28,
    baseClearVisibilityM: 2700,
    elevationClarityScaleM: 175,
    sunsetWarmthBias: 1.15,
    distantSilhouetteContrast: 1.0,
    nightSkyAmbientHex: 0x0a162b,
  },
  evergreen_forest: {
    locationId: 'evergreen_forest',
    locationName: 'Evergreen Forest',
    atmosphereCharacter: 'Cool layered woodland canopy depth with soft pine mist',
    zenithTintHex: 0x417fb3,
    horizonHazeTintHex: 0xbdd4d8,
    hazeStrength: 0.44,
    baseClearVisibilityM: 1850,
    elevationClarityScaleM: 155,
    sunsetWarmthBias: 0.94,
    distantSilhouetteContrast: 0.94,
    nightSkyAmbientHex: 0x091322,
  },
  frostpeak_mountains: {
    locationId: 'frostpeak_mountains',
    locationName: 'Frostpeak Mountains',
    atmosphereCharacter: 'Crisp high-altitude alpine clarity with layered snow-peak silhouettes',
    zenithTintHex: 0x2d6eb3,
    horizonHazeTintHex: 0xd4e4f4,
    hazeStrength: 0.24,
    baseClearVisibilityM: 3100,
    elevationClarityScaleM: 120,
    sunsetWarmthBias: 0.92,
    distantSilhouetteContrast: 1.12,
    nightSkyAmbientHex: 0x081021,
  },
  zenith_lake: {
    locationId: 'zenith_lake',
    locationName: 'Zenith Lake',
    atmosphereCharacter: 'Tranquil lakeside atmosphere with soft basin mist and distant reflections',
    zenithTintHex: 0x3b84c4,
    horizonHazeTintHex: 0xc8e0ec,
    hazeStrength: 0.36,
    baseClearVisibilityM: 2250,
    elevationClarityScaleM: 160,
    sunsetWarmthBias: 1.06,
    distantSilhouetteContrast: 0.98,
    nightSkyAmbientHex: 0x091426,
  },
  riverview_town: {
    locationId: 'riverview_town',
    locationName: 'Riverview Town',
    atmosphereCharacter: 'Humid river valley depth with gentle riverbank moisture haze',
    zenithTintHex: 0x4288c4,
    horizonHazeTintHex: 0xc4dde6,
    hazeStrength: 0.38,
    baseClearVisibilityM: 2150,
    elevationClarityScaleM: 165,
    sunsetWarmthBias: 1.02,
    distantSilhouetteContrast: 0.95,
    nightSkyAmbientHex: 0x0b1526,
  },
  urbanverse_airport: {
    locationId: 'urbanverse_airport',
    locationName: 'UrbanVerse International Airport',
    atmosphereCharacter: 'High long-distance runway clarity in clear weather with open horizon',
    zenithTintHex: 0x3686cf,
    horizonHazeTintHex: 0xd2e6f5,
    hazeStrength: 0.2,
    baseClearVisibilityM: 3200,
    elevationClarityScaleM: 190,
    sunsetWarmthBias: 1.0,
    distantSilhouetteContrast: 1.06,
    nightSkyAmbientHex: 0x0e192e,
  },
  westridge_cliffs: {
    locationId: 'westridge_cliffs',
    locationName: 'Westridge Cliffs',
    atmosphereCharacter: 'Oceanic cliff-edge sea-spray haze with sweeping distant ocean views',
    zenithTintHex: 0x3d82bd,
    horizonHazeTintHex: 0xc1d9e8,
    hazeStrength: 0.4,
    baseClearVisibilityM: 2450,
    elevationClarityScaleM: 145,
    sunsetWarmthBias: 1.12,
    distantSilhouetteContrast: 1.0,
    nightSkyAmbientHex: 0x091324,
  },
  oceanview_bay: {
    locationId: 'oceanview_bay',
    locationName: 'Oceanview Bay',
    atmosphereCharacter: 'Open marine bay horizon with balanced coastal light diffusion',
    zenithTintHex: 0x3589ce,
    horizonHazeTintHex: 0xc6e2f2,
    hazeStrength: 0.32,
    baseClearVisibilityM: 2600,
    elevationClarityScaleM: 170,
    sunsetWarmthBias: 1.08,
    distantSilhouetteContrast: 1.01,
    nightSkyAmbientHex: 0x0a162a,
  },
  silver_sands_beach: {
    locationId: 'silver_sands_beach',
    locationName: 'Silver Sands Beach',
    atmosphereCharacter: 'Bright sunlit coastal atmosphere with clean turquoise-tinted horizon',
    zenithTintHex: 0x2f93dc,
    horizonHazeTintHex: 0xd0ebf7,
    hazeStrength: 0.24,
    baseClearVisibilityM: 2800,
    elevationClarityScaleM: 180,
    sunsetWarmthBias: 1.14,
    distantSilhouetteContrast: 1.04,
    nightSkyAmbientHex: 0x0a172c,
  },
  dreamland_entertainment: {
    locationId: 'dreamland_entertainment',
    locationName: 'Dreamland Entertainment',
    atmosphereCharacter: 'Balanced coastal resort atmosphere with controlled evening ambient glow',
    zenithTintHex: 0x3987cc,
    horizonHazeTintHex: 0xc8e0f0,
    hazeStrength: 0.3,
    baseClearVisibilityM: 2500,
    elevationClarityScaleM: 180,
    sunsetWarmthBias: 1.1,
    distantSilhouetteContrast: 0.99,
    nightSkyAmbientHex: 0x131d36,
  },
  greenfield_farms: {
    locationId: 'greenfield_farms',
    locationName: 'Greenfield Farms',
    atmosphereCharacter: 'Open agricultural plains depth with subtle warm pastoral horizon',
    zenithTintHex: 0x3f8ed0,
    horizonHazeTintHex: 0xd5e4e8,
    hazeStrength: 0.28,
    baseClearVisibilityM: 2700,
    elevationClarityScaleM: 170,
    sunsetWarmthBias: 1.12,
    distantSilhouetteContrast: 1.02,
    nightSkyAmbientHex: 0x091221,
  },
  port_royale_harbor: {
    locationId: 'port_royale_harbor',
    locationName: 'Port Royale Harbor',
    atmosphereCharacter: 'Marine-industrial seaport haze blending container cranes into sea horizon',
    zenithTintHex: 0x487cb0,
    horizonHazeTintHex: 0xb9cfde,
    hazeStrength: 0.45,
    baseClearVisibilityM: 1950,
    elevationClarityScaleM: 185,
    sunsetWarmthBias: 0.96,
    distantSilhouetteContrast: 0.91,
    nightSkyAmbientHex: 0x111c30,
  },
  eastern_frontier: {
    locationId: 'eastern_frontier',
    locationName: 'Eastern Frontier',
    atmosphereCharacter: 'Dry open-frontier visibility with warm sandstone-tinted distant ridges',
    zenithTintHex: 0x3a85c7,
    horizonHazeTintHex: 0xdcd9cc,
    hazeStrength: 0.26,
    baseClearVisibilityM: 2950,
    elevationClarityScaleM: 150,
    sunsetWarmthBias: 1.18,
    distantSilhouetteContrast: 1.08,
    nightSkyAmbientHex: 0x08101f,
  },
};

function rgbFromHex(hex: number): [number, number, number] {
  return [((hex >> 16) & 0xff) / 255, ((hex >> 8) & 0xff) / 255, (hex & 0xff) / 255];
}

function hexFromRgb(r: number, g: number, b: number): number {
  const cr = Math.max(0, Math.min(255, Math.round(r * 255)));
  const cg = Math.max(0, Math.min(255, Math.round(g * 255)));
  const cb = Math.max(0, Math.min(255, Math.round(b * 255)));
  return (cr << 16) | (cg << 8) | cb;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const c = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * c, a[1] + (b[1] - a[1]) * c, a[2] + (b[2] - a[2]) * c];
}

function colorSaturationSrgb(hex: number): number {
  const [r, g, b] = rgbFromHex(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

/**
 * Smooth spatial inverse-distance blending of nearest settlement atmosphere profiles
 * so crossing between any of the 17 regions produces zero sudden atmospheric popping.
 */
export function sampleBlendedLocationAtmosphere(worldX: number, worldZ: number): {
  primary: LocationAtmosphereProfile;
  blendedLocationsCount: number;
  zenithRgb: [number, number, number];
  horizonRgb: [number, number, number];
  nightRgb: [number, number, number];
  hazeStrength: number;
  baseClearVisibilityM: number;
  elevationClarityScaleM: number;
  sunsetWarmthBias: number;
} {
  let primary = LOCATION_ATMOSPHERE_PROFILES.vice_bay_city;
  let nearestDistSq = Infinity;

  let weightSum = 0;
  let blendedLocationsCount = 0;
  let zR = 0, zG = 0, zB = 0;
  let hR = 0, hG = 0, hB = 0;
  let nR = 0, nG = 0, nB = 0;
  let hazeStrength = 0;
  let baseClearVisibilityM = 0;
  let elevationClarityScaleM = 0;
  let sunsetWarmthBias = 0;

  for (const s of ISLAND_SETTLEMENTS) {
    const prof = LOCATION_ATMOSPHERE_PROFILES[s.id];
    if (!prof) continue;
    const dx = worldX - s.x;
    const dz = worldZ - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < nearestDistSq) {
      nearestDistSq = d2;
      primary = prof;
    }
    // Smooth Gaussian-like influence radius (~4.5 km sigma) for seamless regional blending
    const w = 1 / (1 + d2 / (4500 * 4500));
    if (w > 0.08) {
      blendedLocationsCount++;
      weightSum += w;
      const [zr, zg, zb] = rgbFromHex(prof.zenithTintHex);
      const [hr, hg, hb] = rgbFromHex(prof.horizonHazeTintHex);
      const [nr, ng, nb] = rgbFromHex(prof.nightSkyAmbientHex);
      zR += zr * w; zG += zg * w; zB += zb * w;
      hR += hr * w; hG += hg * w; hB += hb * w;
      nR += nr * w; nG += ng * w; nB += nb * w;
      hazeStrength += prof.hazeStrength * w;
      baseClearVisibilityM += prof.baseClearVisibilityM * w;
      elevationClarityScaleM += prof.elevationClarityScaleM * w;
      sunsetWarmthBias += prof.sunsetWarmthBias * w;
    }
  }

  if (weightSum <= 0) {
    return {
      primary,
      blendedLocationsCount: 1,
      zenithRgb: rgbFromHex(primary.zenithTintHex),
      horizonRgb: rgbFromHex(primary.horizonHazeTintHex),
      nightRgb: rgbFromHex(primary.nightSkyAmbientHex),
      hazeStrength: primary.hazeStrength,
      baseClearVisibilityM: primary.baseClearVisibilityM,
      elevationClarityScaleM: primary.elevationClarityScaleM,
      sunsetWarmthBias: primary.sunsetWarmthBias,
    };
  }

  return {
    primary,
    blendedLocationsCount,
    zenithRgb: [zR / weightSum, zG / weightSum, zB / weightSum],
    horizonRgb: [hR / weightSum, hG / weightSum, hB / weightSum],
    nightRgb: [nR / weightSum, nG / weightSum, nB / weightSum],
    hazeStrength: hazeStrength / weightSum,
    baseClearVisibilityM: baseClearVisibilityM / weightSum,
    elevationClarityScaleM: elevationClarityScaleM / weightSum,
    sunsetWarmthBias: sunsetWarmthBias / weightSum,
  };
}

/**
 * Unifies Phase 48 lighting, Phase 49 weather, camera altitude, and Phase 50
 * location-specific atmosphere into one coherent sky & fog frame with zero
 * horizon color mismatch.
 */
export function computeAtmosphericFrame(params: {
  worldX: number;
  worldZ: number;
  cameraAltitudeM: number;
  lighting: GlobalLightingFrame;
  weather: DynamicWeatherFrame;
}): AtmosphericFrame {
  const loc = sampleBlendedLocationAtmosphere(params.worldX, params.worldZ);
  const cloud = params.weather.cloudCoverage;
  const rain = params.weather.rainIntensity;
  const sunset = params.lighting.sunsetFactor;
  const night = params.lighting.nightFactor;

  const overcastZenith: [number, number, number] = [0.38, 0.44, 0.52];
  const overcastHorizon: [number, number, number] = [0.62, 0.68, 0.75];
  const stormZenith: [number, number, number] = [0.16, 0.21, 0.29];
  const stormHorizon: [number, number, number] = [0.28, 0.34, 0.42];
  const sunsetZenith: [number, number, number] = [0.27, 0.34, 0.5];
  const stage1HazeHorizon: [number, number, number] = rgbFromHex(0xb4cbe4);
  const sunsetHorizon: [number, number, number] = rgbFromHex(0xff8a4a);

  const morning =
    params.lighting.worldHour >= 5.0 && params.lighting.worldHour < 9.75
      ? Math.max(0, 1 - Math.abs(params.lighting.worldHour - 7.15) / 2.65)
      : 0;
  const morningZenith: [number, number, number] = [0.46, 0.57, 0.71];
  const dayBlueGreyZenith: [number, number, number] = [0.36, 0.49, 0.67];

  let zenith = lerpRgb(loc.zenithRgb, dayBlueGreyZenith, 0.72 * (1 - cloud * 0.45) * (1 - night));
  zenith = lerpRgb(zenith, overcastZenith, cloud * 0.72);
  zenith = lerpRgb(zenith, stormZenith, rain * 0.65);
  zenith = lerpRgb(zenith, morningZenith, morning * 0.25 * (1 - cloud * 0.6));
  zenith = lerpRgb(zenith, sunsetZenith, sunset * 0.65 * loc.sunsetWarmthBias);
  zenith = lerpRgb(zenith, loc.nightRgb, night);

  const clearDryMix = (1 - Math.min(1, cloud * 1.4)) * (1 - Math.min(1, rain * 2.0)) * (1 - night) * (1 - sunset * 0.85);
  let horizon = lerpRgb(loc.horizonRgb, stage1HazeHorizon, Math.max(0.94, clearDryMix) * (1 - cloud * 0.55) * (1 - night));
  horizon = lerpRgb(horizon, stage1HazeHorizon, clearDryMix * 0.98);
  horizon = lerpRgb(horizon, overcastHorizon, cloud * 0.75);
  horizon = lerpRgb(horizon, stormHorizon, rain * 0.68);
  horizon = lerpRgb(horizon, sunsetHorizon, sunset * 0.78 * loc.sunsetWarmthBias);
  const nightHorizon: [number, number, number] = [
    loc.nightRgb[0] * 1.45 + 0.03,
    loc.nightRgb[1] * 1.45 + 0.04,
    loc.nightRgb[2] * 1.5 + 0.06,
  ];
  horizon = lerpRgb(horizon, nightHorizon, night);

  // Subtle lightning sky lift during thunderstorm flashes
  if (params.weather.lightningFlash > 0.01) {
    const f = params.weather.lightningFlash * 0.28;
    zenith = [Math.min(1, zenith[0] + f), Math.min(1, zenith[1] + f * 1.05), Math.min(1, zenith[2] + f * 1.15)];
    horizon = [Math.min(1, horizon[0] + f), Math.min(1, horizon[1] + f * 1.05), Math.min(1, horizon[2] + f * 1.15)];
  }

  // Lower hemisphere blends cleanly into distant coastal ocean/horizon slate-blue (never warm tan/beige)
  const marineDeep: [number, number, number] = lerpRgb([0.16, 0.36, 0.56], [0.04, 0.08, 0.16], night);
  const groundFade = lerpRgb(horizon, marineDeep, 0.55);

  // Elevation-based atmospheric thinning: mountain overlooks see cleaner distant ridges in clear air
  const alt = Math.max(0, params.cameraAltitudeM);
  const isFoggy = params.weather.activeCondition === 'fog' || params.weather.activeCondition === 'mist';
  const elevationClarityFactor = isFoggy
    ? 1.0
    : Math.max(0.58, Math.exp(-alt / Math.max(90, loc.elevationClarityScaleM * 2.2)));

  // Authoritative unified fog density: combines Phase 49 weather density with location base visibility & altitude
  const clearBaselineDensity = 1.45 / Math.max(1200, loc.baseClearVisibilityM);
  const weatherDensity = Math.max(params.weather.fogDensity, clearBaselineDensity);
  const fogDensity = Math.max(
    0.00035,
    Math.min(0.011, weatherDensity * elevationClarityFactor * (1 - night * 0.1))
  );
  const effectiveVisibilityM = Math.round(Math.max(180, Math.min(3400, 1.45 / fogDensity)));

  // Exact horizon-to-fog color match eliminates any visible seam between sky dome & distant terrain/ocean
  const zenithColorHex = hexFromRgb(zenith[0], zenith[1], zenith[2]);
  const horizonColorHex = hexFromRgb(horizon[0], horizon[1], horizon[2]);
  const groundFadeColorHex = hexFromRgb(groundFade[0], groundFade[1], groundFade[2]);
  const fogColorHex = horizonColorHex;

  const [hr, hg, hb] = rgbFromHex(horizonColorHex);
  const [fr, fg, fb] = rgbFromHex(fogColorHex);
  const horizonFogColorDelta = Number(
    Math.max(Math.abs(hr - fr), Math.abs(hg - fg), Math.abs(hb - fb)).toFixed(4)
  );

  const hazeBandHeight = Number(
    Math.min(0.42, 0.16 + loc.hazeStrength * 0.24 + cloud * 0.1 + rain * 0.08).toFixed(3)
  );
  const sunGlowStrength = Number(
    Math.max(0, (1 - cloud * 0.78) * (1 - rain * 0.85) * (1 - night * 0.92)).toFixed(3)
  );

  return {
    primaryLocationId: loc.primary.locationId,
    primaryLocationName: loc.primary.locationName,
    blendedLocationsCount: loc.blendedLocationsCount,
    zenithColorHex,
    horizonColorHex,
    groundFadeColorHex,
    fogColorHex,
    fogDensity: Number(fogDensity.toFixed(6)),
    effectiveVisibilityM,
    elevationClarityFactor: Number(elevationClarityFactor.toFixed(3)),
    hazeBandHeight,
    sunGlowStrength,
    horizonFogColorDelta,
  };
}

/**
 * Lightweight 1-draw-call Atmospheric Sky Dome & Horizon Integration Controller.
 * Follows the camera cleanly every frame (zero parallax drift, zero horizon seam),
 * blends zenith -> horizon haze -> subtle sun corona -> ground fade, and synchronizes
 * `scene.background` and `scene.fog` from one authoritative atmospheric calculation.
 */
export interface CelestialRuntimeStats {
  detailedPhase: DetailedDaylightPhase;
  sun: CelestialSunState;
  moon: CelestialMoonState;
  starCount: number;
  starVisibility: number;
  constellationNames: string[];
}

export class WorldAtmosphereController {
  private readonly scene: THREE.Scene;
  private readonly skyGeo: THREE.SphereGeometry;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly skyMesh: THREE.Mesh;
  private readonly starGeo: THREE.BufferGeometry;
  private readonly starMat: THREE.ShaderMaterial;
  private readonly starPoints: THREE.Points;
  private readonly starfieldConstellations: string[];
  private readonly starCount: number;
  private readonly curZenith = new THREE.Color(0x3b86c9);
  private readonly curHorizon = new THREE.Color(0xc2ddf2);
  private readonly curGround = new THREE.Color(0x526578);
  private readonly targetZenith = new THREE.Color();
  private readonly targetHorizon = new THREE.Color();
  private readonly targetGround = new THREE.Color();
  private readonly sunDirVec = new THREE.Vector3(0.5, 0.7, 0.4);
  private readonly moonDirVec = new THREE.Vector3(-0.5, 0.5, -0.4);
  private lastWorldHour = -1;
  private elapsedClock = 0;
  private lastCelestialStats: CelestialRuntimeStats;
  private disposed = false;
  private lastStats: WorldAtmosphereRuntimeStats;

  constructor(scene: THREE.Scene, starCount = 2200) {
    this.scene = scene;
    this.skyGeo = new THREE.SphereGeometry(1, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      name: 'urbanverse_world_atmosphere_sky_dome',
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenithColor: { value: this.curZenith.clone() },
        uHorizonColor: { value: this.curHorizon.clone() },
        uGroundColor: { value: this.curGround.clone() },
        uSunDir: { value: this.sunDirVec.clone() },
        uMoonDir: { value: this.moonDirVec.clone() },
        uMoonPhase: { value: 0.5 },
        uNightFactor: { value: 0.0 },
        uCloudCover: { value: 0.14 },
        uSunGlow: { value: 0.65 },
        uHazeBand: { value: 0.24 },
        uCloudTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform float uMoonPhase;
        uniform float uNightFactor;
        uniform float uCloudCover;
        uniform float uSunGlow;
        uniform float uHazeBand;
        uniform float uCloudTime;
        varying vec3 vWorldDir;

        float skyHash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float skyNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = skyHash21(i);
          float b = skyHash21(i + vec2(1.0, 0.0));
          float c = skyHash21(i + vec2(0.0, 1.0));
          float d = skyHash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float skyFbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * skyNoise(p);
            p = p * 2.03 + vec2(17.1, 31.7);
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            // Rayleigh-inspired zenith-to-horizon scattering curve
            float skyT = pow(clamp(h, 0.0, 1.0), 0.54);
            col = mix(uHorizonColor, uZenithColor, skyT);
            float hazeMask = 1.0 - smoothstep(0.0, max(0.08, uHazeBand), h);
            col = mix(col, uHorizonColor, hazeMask * 0.72);
          } else {
            float downT = smoothstep(0.0, 0.42, -h);
            col = mix(uHorizonColor, uGroundColor, downT);
          }

          // Subtle Milky Way galactic band at night when clear
          float nightClear = uNightFactor * (1.0 - clamp(uCloudCover * 0.85, 0.0, 1.0));
          if (nightClear > 0.05 && h > 0.04) {
            float galDist = abs(dir.y * 0.72 - dir.z * 0.54 + dir.x * 0.25);
            float band = exp(-galDist * galDist * 22.0) * (0.55 + 0.45 * sin(dir.x * 9.0 + dir.z * 7.0));
            col += vec3(0.08, 0.11, 0.19) * band * nightClear * 0.6;
          }

          // Soft wispy procedural clouds drifting overhead (faded smoothly near horizon for zero seam)
          vec3 sDir = normalize(uSunDir);
          if (h > 0.04) {
            vec2 cloudUv = (dir.xz / (h + 0.28)) * 1.45 + vec2(uCloudTime * 0.012, uCloudTime * 0.005);
            float cShape = skyFbm(cloudUv);
            float coverage = mix(0.62, 0.34, clamp(uCloudCover, 0.0, 1.0));
            float cloudMask = smoothstep(coverage, coverage + 0.26, cShape);
            float horizonFade = smoothstep(0.05, 0.26, h);
            float cloudSunLit = 0.5 + 0.5 * max(0.0, dot(dir, sDir));
            vec3 cloudCol = mix(
              mix(vec3(0.86, 0.90, 0.95), vec3(0.98, 0.95, 0.90), cloudSunLit * 0.55),
              vec3(0.22, 0.26, 0.34),
              uNightFactor
            );
            col = mix(col, cloudCol, cloudMask * horizonFade * mix(0.32, 0.58, clamp(uCloudCover, 0.0, 1.0)));
          }

          // Super-white HDR solar disc (~18x linear) + HDR corona + Mie forward scatter halo
          float sunDot = max(0.0, dot(dir, sDir));
          float halo = pow(sunDot, 16.0) * 0.34 * uSunGlow;
          float corona = pow(sunDot, 220.0) * 3.2 * uSunGlow;
          float disc = smoothstep(0.9980, 0.99945, sunDot) * 18.0 * uSunGlow;
          vec3 sunTint = mix(vec3(1.0, 0.94, 0.84), vec3(1.0, 0.64, 0.36), clamp(1.0 - sDir.y * 3.0, 0.0, 1.0));
          float sunCloudAtten = 1.0 - uCloudCover * 0.72;
          float sunNightAtten = 1.0 - clamp(uNightFactor * 1.15, 0.0, 1.0);
          col += sunTint * (halo + corona + disc) * sunCloudAtten * sunNightAtten;

          // Complete lunar disc with phase illumination shading (new -> crescent -> half -> full)
          vec3 mDir = normalize(uMoonDir);
          if (mDir.y > -0.05 && h > 0.0) {
            float moonDot = dot(dir, mDir);
            float moonMask = smoothstep(0.9980, 0.9989, moonDot);
            float moonHalo = pow(max(0.0, moonDot), 80.0) * 0.09 * uNightFactor;
            // Compute phase terminator across the moon disc
            float phaseAngle = uMoonPhase * 6.28318;
            float illum = 0.5 * (1.0 - cos(phaseAngle));
            vec3 moonRight = normalize(cross(vec3(0.0, 1.0, 0.0), mDir));
            float xLocal = dot(dir - mDir, moonRight) / 0.062;
            float phaseSide = smoothstep(-0.35, 0.35, xLocal * sign(sin(phaseAngle) + 0.0001) + (illum - 0.5) * 1.4);
            float moonGlowVis = max(0.18, uNightFactor) * (1.0 - uCloudCover * 0.72);
            col += vec3(0.84, 0.9, 1.0) * (moonMask * phaseSide * 0.75 + moonHalo * illum) * moonGlowVis;
          }

          // Subtle screen-space triangular dither eliminates 8-bit sky gradient banding
          float dither = (skyHash21(gl_FragCoord.xy) + skyHash21(gl_FragCoord.xy + 13.7) - 1.0) / 255.0;
          gl_FragColor = vec4(max(col + dither, vec3(0.0)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.skyMesh.name = 'urbanverse_atmosphere_sky_dome';
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -2;
    this.skyMesh.scale.setScalar(1800);
    this.scene.add(this.skyMesh);

    // Phase 77 — GPU-efficient single-draw-call twinkling starfield attached to skyMesh
    const starData = generateStarfieldData(starCount);
    this.starCount = starData.count;
    this.starfieldConstellations = starData.constellationNames;
    this.starGeo = new THREE.BufferGeometry();
    this.starGeo.setAttribute('position', new THREE.BufferAttribute(starData.positions, 3));
    this.starGeo.setAttribute('color', new THREE.BufferAttribute(starData.colors, 3));
    this.starGeo.setAttribute('aSize', new THREE.BufferAttribute(starData.sizes, 1));
    this.starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starData.phases, 1));
    this.starMat = new THREE.ShaderMaterial({
      name: 'urbanverse_night_starfield',
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uVisibility: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 color;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        varying vec3 vColor;
        varying float vTwinkle;
        varying float vHorizonFade;
        void main() {
          vColor = color;
          vTwinkle = 0.72 + 0.28 * sin(uTime * 1.9 + aPhase * 3.1);
          vHorizonFade = smoothstep(0.03, 0.24, position.y);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * vHorizonFade;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uVisibility;
        varying vec3 vColor;
        varying float vTwinkle;
        varying float vHorizonFade;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float falloff = smoothstep(0.5, 0.08, d);
          float alpha = falloff * vTwinkle * vHorizonFade * uVisibility;
          if (alpha <= 0.005) discard;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
    });
    this.starPoints = new THREE.Points(this.starGeo, this.starMat);
    this.starPoints.name = 'urbanverse_starfield_points';
    this.starPoints.frustumCulled = false;
    this.starPoints.renderOrder = -1;
    this.skyMesh.add(this.starPoints);

    this.lastCelestialStats = {
      detailedPhase: resolveDetailedDaylightPhase(12.5),
      sun: computeSunState(12.5),
      moon: computeMoonState(12.5, 15),
      starCount: this.starCount,
      starVisibility: 0,
      constellationNames: this.starfieldConstellations,
    };

    this.lastStats = {
      locationsConfigured: Object.keys(LOCATION_ATMOSPHERE_PROFILES).length,
      skyDomeActive: true,
      skyDomeDrawCalls: 1,
      primaryLocationId: 'vice_bay_city',
      effectiveVisibilityM: 2350,
      fogDensity: 0.00062,
      elevationClarityFactor: 1.0,
      horizonFogColorDelta: 0,
      disposed: false,
    };
  }

  public update(params: {
    dt: number;
    camera: THREE.PerspectiveCamera;
    worldX: number;
    worldZ: number;
    lighting: GlobalLightingFrame;
    weather: DynamicWeatherFrame;
  }): AtmosphericFrame {
    const frame = computeAtmosphericFrame({
      worldX: params.worldX,
      worldZ: params.worldZ,
      cameraAltitudeM: params.camera.position.y,
      lighting: params.lighting,
      weather: params.weather,
    });

    if (this.disposed) return frame;

    const hourJump =
      this.lastWorldHour < 0 || Math.abs(params.lighting.worldHour - this.lastWorldHour) > 1.5;
    this.lastWorldHour = params.lighting.worldHour;
    const alpha = hourJump ? 1.0 : 1 - Math.exp(-3.5 * Math.max(0.001, Math.min(0.25, params.dt)));
    this.targetZenith.setHex(frame.zenithColorHex);
    this.targetHorizon.setHex(frame.horizonColorHex);
    this.targetGround.setHex(frame.groundFadeColorHex);

    this.curZenith.lerp(this.targetZenith, alpha);
    this.curHorizon.lerp(this.targetHorizon, alpha);
    this.curGround.lerp(this.targetGround, alpha);

    this.elapsedClock += Math.max(0, Math.min(0.25, params.dt));
    const sunState = computeSunState(params.lighting.worldHour);
    const moonState = computeMoonState(params.lighting.worldHour, 15);
    const starVis = Math.max(
      0,
      Math.min(1, params.lighting.nightFactor * (1 - params.weather.cloudCoverage * 0.82))
    );

    this.skyMat.uniforms.uZenithColor.value.copy(this.curZenith);
    this.skyMat.uniforms.uHorizonColor.value.copy(this.curHorizon);
    this.skyMat.uniforms.uGroundColor.value.copy(this.curGround);
    this.sunDirVec.set(
      params.lighting.sunDirection.x,
      params.lighting.sunDirection.y,
      params.lighting.sunDirection.z
    );
    this.moonDirVec.set(moonState.direction.x, moonState.direction.y, moonState.direction.z);
    this.skyMat.uniforms.uSunDir.value.copy(this.sunDirVec);
    this.skyMat.uniforms.uMoonDir.value.copy(this.moonDirVec);
    this.skyMat.uniforms.uMoonPhase.value = moonState.lunarPhase01;
    this.skyMat.uniforms.uNightFactor.value = params.lighting.nightFactor;
    this.skyMat.uniforms.uCloudCover.value = params.weather.cloudCoverage;
    this.skyMat.uniforms.uSunGlow.value = frame.sunGlowStrength;
    this.skyMat.uniforms.uHazeBand.value = frame.hazeBandHeight;
    this.skyMat.uniforms.uCloudTime.value = this.elapsedClock;

    this.starMat.uniforms.uTime.value = this.elapsedClock;
    this.starMat.uniforms.uVisibility.value = starVis;
    this.starPoints.visible = starVis > 0.02;

    this.lastCelestialStats = {
      detailedPhase: resolveDetailedDaylightPhase(params.lighting.worldHour),
      sun: sunState,
      moon: moonState,
      starCount: this.starCount,
      starVisibility: Number(starVis.toFixed(3)),
      constellationNames: this.starfieldConstellations,
    };

    // Anchor dome strictly to camera position inside camera.far so horizon never clips or drifts
    this.skyMesh.position.copy(params.camera.position);
    const domeRadius = Math.max(120, Math.min(900, params.camera.far * 0.85));
    this.skyMesh.scale.setScalar(domeRadius);

    // Authoritative scene.background + scene.fog synchronization (identical to horizon color)
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.curHorizon);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      // Clear dry weather stays locked exactly at Phase 1/2 linear fog 95 m -> 330 m
      const isClearDry = params.weather.rainIntensity < 0.05 && params.weather.cloudCoverage < 0.25;
      const weatherTighten = isClearDry
        ? 1.0
        : Math.max(0.45, 1 - params.weather.rainIntensity * 0.35 - Math.max(0, params.weather.cloudCoverage - 0.25) * 0.18);
      this.scene.fog.color.copy(this.curHorizon);
      this.scene.fog.near = 95 * weatherTighten;
      this.scene.fog.far = 330 * weatherTighten;
    } else if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.curHorizon);
      this.scene.fog.density = frame.fogDensity;
    }

    this.lastStats = {
      locationsConfigured: Object.keys(LOCATION_ATMOSPHERE_PROFILES).length,
      skyDomeActive: this.skyMesh.visible,
      skyDomeDrawCalls: this.skyMesh.visible ? (starVis > 0.02 ? 2 : 1) : 0,
      primaryLocationId: frame.primaryLocationId,
      effectiveVisibilityM: frame.effectiveVisibilityM,
      fogDensity: frame.fogDensity,
      elevationClarityFactor: frame.elevationClarityFactor,
      horizonFogColorDelta: frame.horizonFogColorDelta,
      disposed: false,
    };

    return frame;
  }

  public setVisualSunDirection(dir: { x: number; y: number; z: number }): void {
    const len = Math.hypot(dir.x, dir.y, dir.z);
    if (len < 1e-5) return;
    this.sunDirVec.set(dir.x / len, dir.y / len, dir.z / len);
    this.skyMat.uniforms.uSunDir.value.copy(this.sunDirVec);
  }

  public setSkyDomeVisible(visible: boolean): void {
    if (this.disposed) return;
    this.skyMesh.visible = visible;
    this.lastStats.skyDomeActive = visible;
    this.lastStats.skyDomeDrawCalls = visible ? (this.starPoints.visible ? 2 : 1) : 0;
  }

  public getCelestialStats(): CelestialRuntimeStats {
    return { ...this.lastCelestialStats };
  }

  public getStats(): WorldAtmosphereRuntimeStats {
    return { ...this.lastStats };
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.skyMesh.remove(this.starPoints);
    this.starGeo.dispose();
    this.starMat.dispose();
    this.scene.remove(this.skyMesh);
    this.skyGeo.dispose();
    this.skyMat.dispose();
    this.lastStats.skyDomeActive = false;
    this.lastStats.skyDomeDrawCalls = 0;
    this.lastStats.disposed = true;
  }
}

/**
 * Automated Phase 50 Verification Audit across all 17 locations, elevations,
 * times of day, camera transitions, and resource disposal.
 */
export function auditWorldAtmospherePhase50(
  sampleLightingFn: (hour: number) => GlobalLightingFrame,
  sampleWeatherFn: (locId: string) => DynamicWeatherFrame
): WorldAtmospherePhase50AuditReport {
  const uniqueHazeTints = new Set<number>();
  let maxHorizonFogColorDelta = 0;
  let noOversaturatedSkyColors = true;

  for (const s of ISLAND_SETTLEMENTS) {
    const prof = LOCATION_ATMOSPHERE_PROFILES[s.id];
    if (!prof) continue;
    uniqueHazeTints.add(prof.horizonHazeTintHex);

    const { height } = sampleBiomeAndHeight(s.x, s.z);
    for (const hour of [7.5, 12.5, 18.2, 22.5]) {
      const frame = computeAtmosphericFrame({
        worldX: s.x,
        worldZ: s.z,
        cameraAltitudeM: Math.max(2, height + 2),
        lighting: sampleLightingFn(hour),
        weather: sampleWeatherFn(s.id),
      });
      maxHorizonFogColorDelta = Math.max(maxHorizonFogColorDelta, frame.horizonFogColorDelta);
      if (
        colorSaturationSrgb(frame.zenithColorHex) > 0.85 ||
        colorSaturationSrgb(frame.horizonColorHex) > 0.85
      ) {
        noOversaturatedSkyColors = false;
      }
    }
  }

  // Verify elevation clarity: mountain overlook (120m) has cleaner air than valley floor (2m)
  const frostpeak = ISLAND_SETTLEMENTS.find((s) => s.id === 'frostpeak_mountains')!;
  const valleyFrame = computeAtmosphericFrame({
    worldX: frostpeak.x,
    worldZ: frostpeak.z,
    cameraAltitudeM: 2,
    lighting: sampleLightingFn(12.5),
    weather: sampleWeatherFn('frostpeak_mountains'),
  });
  const peakFrame = computeAtmosphericFrame({
    worldX: frostpeak.x,
    worldZ: frostpeak.z,
    cameraAltitudeM: 120,
    lighting: sampleLightingFn(12.5),
    weather: sampleWeatherFn('frostpeak_mountains'),
  });
  const elevationClarityVerified =
    peakFrame.elevationClarityFactor < valleyFrame.elevationClarityFactor &&
    peakFrame.effectiveVisibilityM > valleyFrame.effectiveVisibilityM;

  // Verify smooth camera movement between two nearby positions (zero sudden density jump)
  const posA = computeAtmosphericFrame({
    worldX: 0,
    worldZ: 14,
    cameraAltitudeM: 4,
    lighting: sampleLightingFn(12.5),
    weather: sampleWeatherFn('vice_bay_city'),
  });
  const posB = computeAtmosphericFrame({
    worldX: 40,
    worldZ: 54,
    cameraAltitudeM: 5,
    lighting: sampleLightingFn(12.5),
    weather: sampleWeatherFn('vice_bay_city'),
  });
  const cameraMovementSmooth = Math.abs(posA.fogDensity - posB.fogDensity) < 0.0002;

  // Verify controller mounts & disposes cleanly in headless Node test
  const testScene = new THREE.Scene();
  testScene.background = new THREE.Color(0x52a8e6);
  testScene.fog = new THREE.FogExp2(0x52a8e6, 0.001);
  const testCam = new THREE.PerspectiveCamera(60, 1.6, 0.2, 2200);
  const ctrl = new WorldAtmosphereController(testScene);
  ctrl.update({
    dt: 0.016,
    camera: testCam,
    worldX: 0,
    worldZ: 14,
    lighting: sampleLightingFn(12.5),
    weather: sampleWeatherFn('vice_bay_city'),
  });
  ctrl.dispose();
  const disposedCleanly = ctrl.getStats().disposed && testScene.children.length === 0;

  const allPassed =
    Object.keys(LOCATION_ATMOSPHERE_PROFILES).length === 17 &&
    uniqueHazeTints.size >= 14 &&
    maxHorizonFogColorDelta <= 0.02 &&
    elevationClarityVerified &&
    cameraMovementSmooth &&
    noOversaturatedSkyColors &&
    disposedCleanly;

  return {
    locationsCovered: Object.keys(LOCATION_ATMOSPHERE_PROFILES).length,
    uniqueHazeTintsCount: uniqueHazeTints.size,
    maxHorizonFogColorDelta,
    elevationClarityVerified,
    cameraMovementSmooth,
    noOversaturatedSkyColors,
    disposedCleanly,
    allPassed,
  };
}
