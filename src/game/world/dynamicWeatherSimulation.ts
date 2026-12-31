import { SeasonState, WeatherState } from '../../types/game';
import { ISLAND_SETTLEMENTS, sampleBiomeAndHeight } from './islandGeography';

/**
 * PHASE 49 — COMPLETE WEATHER AND ENVIRONMENTAL SIMULATION
 *
 * Extends UrbanVerse's existing WeatherManager with:
 *  - All 11 weather states (clear, partly_cloudy, overcast, light_rain, moderate_rain,
 *    heavy_rain, fog, mist, thunderstorm, windy + snow/regional variations)
 *  - Smooth gradual transitions with zero abrupt snaps or contradictory states
 *  - Deterministic seeded regional weather variations across all 17 locations
 *  - Global 2D wind simulation (direction vector, gradual gusts, storm amplification)
 *  - Location & time-aware fog/mist (morning mist, mountain fog, forest fog, lakeside mist, coastal fog, dense fog)
 *  - Indoor/outdoor rain shelter boundaries so precipitation never appears inside enclosed buildings
 */

export type ExtendedWeatherCondition =
  | 'clear'
  | 'partly_cloudy'
  | 'overcast'
  | 'light_rain'
  | 'moderate_rain'
  | 'heavy_rain'
  | 'fog'
  | 'mist'
  | 'thunderstorm'
  | 'windy'
  | 'snow';

export type RegionalMistType =
  | 'morning_mist'
  | 'mountain_fog'
  | 'forest_fog'
  | 'lakeside_mist'
  | 'coastal_fog'
  | 'urban_haze';

export interface ExtendedWeatherPreset {
  condition: ExtendedWeatherCondition;
  label: string;
  legacyState: WeatherState;
  cloudCoverage: number; // 0..1
  rainIntensity: number; // 0..1
  isSnow: boolean;
  rainParticleTargetDesktop: number;
  rainParticleTargetMobile: number;
  baseFogDensity: number;
  visibilityMeters: number;
  baseWindSpeedMs: number;
  gustAmplitudeMs: number;
  surfaceWetnessTarget: number; // 0..1
  waterChopFactor: number; // 0..1
  lightningChancePerSec: number;
  npcUmbrellaOrShelter: boolean;
}

export interface LocationWeatherProfile {
  locationId: string;
  locationName: string;
  climateTag: string;
  mistType: RegionalMistType;
  prevailingWindBearingRad: number;
  humidityBias: number; // 0..1
  fogMultiplier: number; // multiplier on natural mist/fog
  coldAlpineCapable: boolean;
  aviationVisibilitySensitive: boolean;
  weightedConditions: ReadonlyArray<{ condition: ExtendedWeatherCondition; weight: number }>;
}

export interface GlobalWindState {
  directionRad: number;
  dirX: number;
  dirZ: number;
  speedMs: number;
  normalizedStrength: number; // 0..1.8 for tree/grass/rain systems
  gustFactor: number; // 0..1
}

export interface DynamicWeatherFrame {
  locationId: string;
  locationName: string;
  activeCondition: ExtendedWeatherCondition;
  regionalCondition: ExtendedWeatherCondition;
  mistType: RegionalMistType;
  cloudCoverage: number;
  rainIntensity: number;
  isSnow: boolean;
  activeRainParticles: number;
  fogDensity: number;
  visibilityMeters: number;
  surfaceWetness: number;
  waterChopFactor: number;
  lightningFlash: number;
  wind: GlobalWindState;
  isIndoorsSheltered: boolean;
  npcWeatherResponse: 'normal' | 'brisk_walk' | 'seek_shelter';
  vehicleTractionFactor: number;
}

export interface WeatherSimulationRuntimeStats {
  supportedWeatherConditions: number;
  locationsConfigured: number;
  currentLocationId: string;
  activeCondition: ExtendedWeatherCondition;
  regionalCondition: ExtendedWeatherCondition;
  cloudCoverage: number;
  rainIntensity: number;
  activeRainParticles: number;
  fogDensity: number;
  visibilityMeters: number;
  surfaceWetness: number;
  windSpeedMs: number;
  windDirectionDeg: number;
  isIndoorsSheltered: boolean;
}

export interface WeatherPhase49AuditReport {
  supportedConditionsCount: number;
  locationsCovered: number;
  distinctRegionalConditionsObserved: number;
  contradictoryStatesCount: number;
  transitionSmoothnessPassed: boolean;
  indoorRainSuppressed: boolean;
  permanentFogAvoided: boolean;
  windVectorNormalized: boolean;
  mobileRainCapEnforced: boolean;
  allPassed: boolean;
}

export const EXTENDED_WEATHER_PRESETS: Record<ExtendedWeatherCondition, ExtendedWeatherPreset> = {
  clear: {
    condition: 'clear',
    label: 'Clear',
    legacyState: 'clear',
    cloudCoverage: 0.14,
    rainIntensity: 0,
    isSnow: false,
    rainParticleTargetDesktop: 0,
    rainParticleTargetMobile: 0,
    baseFogDensity: 0.00055,
    visibilityMeters: 2600,
    baseWindSpeedMs: 3.2,
    gustAmplitudeMs: 1.1,
    surfaceWetnessTarget: 0,
    waterChopFactor: 0.12,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: false,
  },
  partly_cloudy: {
    condition: 'partly_cloudy',
    label: 'Partly Cloudy',
    legacyState: 'cloudy',
    cloudCoverage: 0.46,
    rainIntensity: 0,
    isSnow: false,
    rainParticleTargetDesktop: 0,
    rainParticleTargetMobile: 0,
    baseFogDensity: 0.00085,
    visibilityMeters: 2100,
    baseWindSpeedMs: 4.8,
    gustAmplitudeMs: 1.6,
    surfaceWetnessTarget: 0.04,
    waterChopFactor: 0.22,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: false,
  },
  overcast: {
    condition: 'overcast',
    label: 'Overcast',
    legacyState: 'overcast',
    cloudCoverage: 0.82,
    rainIntensity: 0,
    isSnow: false,
    rainParticleTargetDesktop: 0,
    rainParticleTargetMobile: 0,
    baseFogDensity: 0.00145,
    visibilityMeters: 1550,
    baseWindSpeedMs: 5.8,
    gustAmplitudeMs: 2.1,
    surfaceWetnessTarget: 0.14,
    waterChopFactor: 0.32,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: false,
  },
  light_rain: {
    condition: 'light_rain',
    label: 'Light Rain',
    legacyState: 'rain',
    cloudCoverage: 0.84,
    rainIntensity: 0.35,
    isSnow: false,
    rainParticleTargetDesktop: 110,
    rainParticleTargetMobile: 65,
    baseFogDensity: 0.0021,
    visibilityMeters: 1150,
    baseWindSpeedMs: 6.4,
    gustAmplitudeMs: 2.2,
    surfaceWetnessTarget: 0.52,
    waterChopFactor: 0.45,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: true,
  },
  moderate_rain: {
    condition: 'moderate_rain',
    label: 'Moderate Rain',
    legacyState: 'rain',
    cloudCoverage: 0.91,
    rainIntensity: 0.65,
    isSnow: false,
    rainParticleTargetDesktop: 185,
    rainParticleTargetMobile: 105,
    baseFogDensity: 0.003,
    visibilityMeters: 820,
    baseWindSpeedMs: 8.6,
    gustAmplitudeMs: 3.2,
    surfaceWetnessTarget: 0.78,
    waterChopFactor: 0.64,
    lightningChancePerSec: 0.04,
    npcUmbrellaOrShelter: true,
  },
  heavy_rain: {
    condition: 'heavy_rain',
    label: 'Heavy Rain',
    legacyState: 'heavy_rain',
    cloudCoverage: 0.96,
    rainIntensity: 0.92,
    isSnow: false,
    rainParticleTargetDesktop: 255,
    rainParticleTargetMobile: 135,
    baseFogDensity: 0.0044,
    visibilityMeters: 540,
    baseWindSpeedMs: 11.4,
    gustAmplitudeMs: 4.5,
    surfaceWetnessTarget: 0.95,
    waterChopFactor: 0.84,
    lightningChancePerSec: 0.1,
    npcUmbrellaOrShelter: true,
  },
  fog: {
    condition: 'fog',
    label: 'Fog',
    legacyState: 'fog',
    cloudCoverage: 0.72,
    rainIntensity: 0,
    isSnow: false,
    rainParticleTargetDesktop: 0,
    rainParticleTargetMobile: 0,
    baseFogDensity: 0.0078,
    visibilityMeters: 280,
    baseWindSpeedMs: 2.2,
    gustAmplitudeMs: 0.7,
    surfaceWetnessTarget: 0.28,
    waterChopFactor: 0.16,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: false,
  },
  mist: {
    condition: 'mist',
    label: 'Mist',
    legacyState: 'fog',
    cloudCoverage: 0.56,
    rainIntensity: 0,
    isSnow: false,
    rainParticleTargetDesktop: 0,
    rainParticleTargetMobile: 0,
    baseFogDensity: 0.0042,
    visibilityMeters: 620,
    baseWindSpeedMs: 2.6,
    gustAmplitudeMs: 0.9,
    surfaceWetnessTarget: 0.22,
    waterChopFactor: 0.18,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: false,
  },
  thunderstorm: {
    condition: 'thunderstorm',
    label: 'Thunderstorm',
    legacyState: 'storm',
    cloudCoverage: 0.99,
    rainIntensity: 1.0,
    isSnow: false,
    rainParticleTargetDesktop: 280,
    rainParticleTargetMobile: 145,
    baseFogDensity: 0.0052,
    visibilityMeters: 440,
    baseWindSpeedMs: 15.8,
    gustAmplitudeMs: 6.4,
    surfaceWetnessTarget: 1.0,
    waterChopFactor: 0.96,
    lightningChancePerSec: 0.24,
    npcUmbrellaOrShelter: true,
  },
  windy: {
    condition: 'windy',
    label: 'Windy',
    legacyState: 'cloudy',
    cloudCoverage: 0.42,
    rainIntensity: 0,
    isSnow: false,
    rainParticleTargetDesktop: 0,
    rainParticleTargetMobile: 0,
    baseFogDensity: 0.00095,
    visibilityMeters: 1950,
    baseWindSpeedMs: 13.2,
    gustAmplitudeMs: 5.1,
    surfaceWetnessTarget: 0.05,
    waterChopFactor: 0.72,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: false,
  },
  snow: {
    condition: 'snow',
    label: 'Alpine Snowfall',
    legacyState: 'snow',
    cloudCoverage: 0.8,
    rainIntensity: 0.55,
    isSnow: true,
    rainParticleTargetDesktop: 210,
    rainParticleTargetMobile: 115,
    baseFogDensity: 0.0038,
    visibilityMeters: 680,
    baseWindSpeedMs: 7.4,
    gustAmplitudeMs: 2.8,
    surfaceWetnessTarget: 0.35,
    waterChopFactor: 0.38,
    lightningChancePerSec: 0,
    npcUmbrellaOrShelter: true,
  },
};

export const LOCATION_WEATHER_PROFILES: Record<string, LocationWeatherProfile> = {
  vice_bay_city: {
    locationId: 'vice_bay_city',
    locationName: 'Vice Bay City',
    climateTag: 'Coastal Metropolitan',
    mistType: 'coastal_fog',
    prevailingWindBearingRad: 0.45,
    humidityBias: 0.64,
    fogMultiplier: 0.95,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'clear', weight: 32 },
      { condition: 'partly_cloudy', weight: 24 },
      { condition: 'overcast', weight: 14 },
      { condition: 'light_rain', weight: 12 },
      { condition: 'moderate_rain', weight: 8 },
      { condition: 'fog', weight: 5 },
      { condition: 'thunderstorm', weight: 5 },
    ],
  },
  metrovale_city: {
    locationId: 'metrovale_city',
    locationName: 'Metrovale City',
    climateTag: 'Dense Inland Metropolitan',
    mistType: 'urban_haze',
    prevailingWindBearingRad: 0.9,
    humidityBias: 0.58,
    fogMultiplier: 1.12,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'partly_cloudy', weight: 26 },
      { condition: 'overcast', weight: 22 },
      { condition: 'clear', weight: 20 },
      { condition: 'fog', weight: 12 },
      { condition: 'light_rain', weight: 10 },
      { condition: 'moderate_rain', weight: 6 },
      { condition: 'thunderstorm', weight: 4 },
    ],
  },
  sunridge_hills: {
    locationId: 'sunridge_hills',
    locationName: 'Sunridge Hills',
    climateTag: 'Mild Residential Hills',
    mistType: 'morning_mist',
    prevailingWindBearingRad: 1.15,
    humidityBias: 0.48,
    fogMultiplier: 0.85,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'clear', weight: 38 },
      { condition: 'partly_cloudy', weight: 26 },
      { condition: 'mist', weight: 12 },
      { condition: 'light_rain', weight: 12 },
      { condition: 'overcast', weight: 8 },
      { condition: 'windy', weight: 4 },
    ],
  },
  ironridge_industrial: {
    locationId: 'ironridge_industrial',
    locationName: 'Ironridge Industrial Zone',
    climateTag: 'Industrial Basin',
    mistType: 'urban_haze',
    prevailingWindBearingRad: 1.6,
    humidityBias: 0.62,
    fogMultiplier: 1.18,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'overcast', weight: 28 },
      { condition: 'partly_cloudy', weight: 20 },
      { condition: 'moderate_rain', weight: 16 },
      { condition: 'fog', weight: 12 },
      { condition: 'clear', weight: 12 },
      { condition: 'heavy_rain', weight: 7 },
      { condition: 'windy', weight: 5 },
    ],
  },
  paradise_beach: {
    locationId: 'paradise_beach',
    locationName: 'Paradise Beach',
    climateTag: 'Tropical Coastline',
    mistType: 'coastal_fog',
    prevailingWindBearingRad: 0.2,
    humidityBias: 0.72,
    fogMultiplier: 0.72,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'clear', weight: 44 },
      { condition: 'partly_cloudy', weight: 24 },
      { condition: 'windy', weight: 10 },
      { condition: 'light_rain', weight: 10 },
      { condition: 'thunderstorm', weight: 7 },
      { condition: 'mist', weight: 5 },
    ],
  },
  evergreen_forest: {
    locationId: 'evergreen_forest',
    locationName: 'Evergreen Forest',
    climateTag: 'Temperate Woodland',
    mistType: 'forest_fog',
    prevailingWindBearingRad: 2.0,
    humidityBias: 0.78,
    fogMultiplier: 1.28,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'mist', weight: 24 },
      { condition: 'light_rain', weight: 20 },
      { condition: 'partly_cloudy', weight: 18 },
      { condition: 'overcast', weight: 14 },
      { condition: 'moderate_rain', weight: 10 },
      { condition: 'fog', weight: 8 },
      { condition: 'clear', weight: 6 },
    ],
  },
  frostpeak_mountains: {
    locationId: 'frostpeak_mountains',
    locationName: 'Frostpeak Mountains',
    climateTag: 'Highland Alpine',
    mistType: 'mountain_fog',
    prevailingWindBearingRad: 2.55,
    humidityBias: 0.68,
    fogMultiplier: 1.32,
    coldAlpineCapable: true,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'snow', weight: 24 },
      { condition: 'fog', weight: 20 },
      { condition: 'windy', weight: 18 },
      { condition: 'overcast', weight: 16 },
      { condition: 'mist', weight: 12 },
      { condition: 'clear', weight: 10 },
    ],
  },
  zenith_lake: {
    locationId: 'zenith_lake',
    locationName: 'Zenith Lake',
    climateTag: 'Highland Lake Basin',
    mistType: 'lakeside_mist',
    prevailingWindBearingRad: 1.85,
    humidityBias: 0.74,
    fogMultiplier: 1.22,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'mist', weight: 26 },
      { condition: 'partly_cloudy', weight: 24 },
      { condition: 'clear', weight: 22 },
      { condition: 'light_rain', weight: 14 },
      { condition: 'overcast', weight: 8 },
      { condition: 'fog', weight: 6 },
    ],
  },
  riverview_town: {
    locationId: 'riverview_town',
    locationName: 'Riverview Town',
    climateTag: 'Humid River Valley',
    mistType: 'lakeside_mist',
    prevailingWindBearingRad: 1.35,
    humidityBias: 0.72,
    fogMultiplier: 1.2,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'mist', weight: 22 },
      { condition: 'light_rain', weight: 20 },
      { condition: 'partly_cloudy', weight: 20 },
      { condition: 'clear', weight: 16 },
      { condition: 'moderate_rain', weight: 12 },
      { condition: 'fog', weight: 10 },
    ],
  },
  urbanverse_airport: {
    locationId: 'urbanverse_airport',
    locationName: 'UrbanVerse International Airport',
    climateTag: 'Open Aviation Corridor',
    mistType: 'coastal_fog',
    prevailingWindBearingRad: 0.7,
    humidityBias: 0.52,
    fogMultiplier: 0.82,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: true,
    weightedConditions: [
      { condition: 'clear', weight: 38 },
      { condition: 'partly_cloudy', weight: 24 },
      { condition: 'windy', weight: 14 },
      { condition: 'overcast', weight: 10 },
      { condition: 'light_rain', weight: 8 },
      { condition: 'fog', weight: 6 },
    ],
  },
  westridge_cliffs: {
    locationId: 'westridge_cliffs',
    locationName: 'Westridge Cliffs',
    climateTag: 'Exposed Oceanic Headland',
    mistType: 'coastal_fog',
    prevailingWindBearingRad: 2.9,
    humidityBias: 0.74,
    fogMultiplier: 1.15,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'windy', weight: 28 },
      { condition: 'fog', weight: 20 },
      { condition: 'partly_cloudy', weight: 18 },
      { condition: 'overcast', weight: 14 },
      { condition: 'light_rain', weight: 10 },
      { condition: 'clear', weight: 10 },
    ],
  },
  oceanview_bay: {
    locationId: 'oceanview_bay',
    locationName: 'Oceanview Bay',
    climateTag: 'Marine Bay',
    mistType: 'coastal_fog',
    prevailingWindBearingRad: 0.55,
    humidityBias: 0.68,
    fogMultiplier: 0.96,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'partly_cloudy', weight: 30 },
      { condition: 'clear', weight: 28 },
      { condition: 'windy', weight: 14 },
      { condition: 'mist', weight: 12 },
      { condition: 'light_rain', weight: 10 },
      { condition: 'overcast', weight: 6 },
    ],
  },
  silver_sands_beach: {
    locationId: 'silver_sands_beach',
    locationName: 'Silver Sands Beach',
    climateTag: 'Sunlit Tropical Beach',
    mistType: 'coastal_fog',
    prevailingWindBearingRad: 0.35,
    humidityBias: 0.7,
    fogMultiplier: 0.74,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'clear', weight: 42 },
      { condition: 'partly_cloudy', weight: 24 },
      { condition: 'light_rain', weight: 12 },
      { condition: 'moderate_rain', weight: 8 },
      { condition: 'thunderstorm', weight: 8 },
      { condition: 'windy', weight: 6 },
    ],
  },
  dreamland_entertainment: {
    locationId: 'dreamland_entertainment',
    locationName: 'Dreamland Entertainment',
    climateTag: 'Coastal Resort District',
    mistType: 'morning_mist',
    prevailingWindBearingRad: 0.65,
    humidityBias: 0.56,
    fogMultiplier: 0.82,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'clear', weight: 40 },
      { condition: 'partly_cloudy', weight: 28 },
      { condition: 'overcast', weight: 12 },
      { condition: 'light_rain', weight: 10 },
      { condition: 'windy', weight: 6 },
      { condition: 'mist', weight: 4 },
    ],
  },
  greenfield_farms: {
    locationId: 'greenfield_farms',
    locationName: 'Greenfield Farms',
    climateTag: 'Agricultural Plains',
    mistType: 'morning_mist',
    prevailingWindBearingRad: 1.45,
    humidityBias: 0.6,
    fogMultiplier: 0.92,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'clear', weight: 28 },
      { condition: 'partly_cloudy', weight: 24 },
      { condition: 'windy', weight: 16 },
      { condition: 'light_rain', weight: 14 },
      { condition: 'moderate_rain', weight: 10 },
      { condition: 'mist', weight: 8 },
    ],
  },
  port_royale_harbor: {
    locationId: 'port_royale_harbor',
    locationName: 'Port Royale Harbor',
    climateTag: 'Deep-Water Maritime Port',
    mistType: 'coastal_fog',
    prevailingWindBearingRad: 0.15,
    humidityBias: 0.78,
    fogMultiplier: 1.24,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'windy', weight: 22 },
      { condition: 'fog', weight: 18 },
      { condition: 'overcast', weight: 18 },
      { condition: 'moderate_rain', weight: 16 },
      { condition: 'partly_cloudy', weight: 14 },
      { condition: 'heavy_rain', weight: 6 },
      { condition: 'clear', weight: 6 },
    ],
  },
  eastern_frontier: {
    locationId: 'eastern_frontier',
    locationName: 'Eastern Frontier',
    climateTag: 'Open Frontier Foothills',
    mistType: 'morning_mist',
    prevailingWindBearingRad: 2.25,
    humidityBias: 0.36,
    fogMultiplier: 0.68,
    coldAlpineCapable: false,
    aviationVisibilitySensitive: false,
    weightedConditions: [
      { condition: 'clear', weight: 44 },
      { condition: 'windy', weight: 22 },
      { condition: 'partly_cloudy', weight: 20 },
      { condition: 'overcast', weight: 8 },
      { condition: 'thunderstorm', weight: 4 },
      { condition: 'mist', weight: 2 },
    ],
  },
};

function hashStringDeterministic(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h / 4294967295;
}

export function resolveNearestLocationId(worldX: number, worldZ: number): string {
  let bestId = 'vice_bay_city';
  let bestDistSq = Infinity;
  for (const s of ISLAND_SETTLEMENTS) {
    const dx = worldX - s.x;
    const dz = worldZ - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestId = s.id;
    }
  }
  return bestId;
}

export function mapLegacyWeatherToExtended(
  legacy: WeatherState,
  locationId: string,
  worldHour: number
): ExtendedWeatherCondition {
  const profile = LOCATION_WEATHER_PROFILES[locationId] || LOCATION_WEATHER_PROFILES.vice_bay_city;
  switch (legacy) {
    case 'clear':
    case 'sunset':
      return 'clear';
    case 'cloudy':
      return profile.locationId === 'westridge_cliffs' || profile.locationId === 'eastern_frontier'
        ? 'windy'
        : 'partly_cloudy';
    case 'overcast':
      return 'overcast';
    case 'rain':
      return profile.humidityBias > 0.7 ? 'moderate_rain' : 'light_rain';
    case 'heavy_rain':
      return 'heavy_rain';
    case 'fog':
      return worldHour >= 5.5 && worldHour <= 9.5 && profile.mistType !== 'coastal_fog'
        ? 'mist'
        : 'fog';
    case 'storm':
      return 'thunderstorm';
    case 'snow':
      return 'snow';
    default:
      return 'clear';
  }
}

/**
 * Deterministic seeded regional weather selector across all 17 locations.
 * Produces authentic regional differences across the island without contradictory states.
 */
export function evaluateRegionalWeather(
  locationId: string,
  worldHour: number,
  daySeed: number,
  season: SeasonState
): ExtendedWeatherCondition {
  const profile = LOCATION_WEATHER_PROFILES[locationId] || LOCATION_WEATHER_PROFILES.vice_bay_city;
  const blockIndex = Math.floor((((worldHour % 24) + 24) % 24) / 3); // 3-hour synoptic weather blocks
  const roll = hashStringDeterministic(`${profile.locationId}|d${daySeed}|b${blockIndex}|${season}`);

  let totalWeight = 0;
  for (const item of profile.weightedConditions) {
    // Disallow snow in non-alpine summer/spring
    if (item.condition === 'snow' && !profile.coldAlpineCapable && season !== 'winter') {
      continue;
    }
    totalWeight += item.weight;
  }

  let cursor = roll * totalWeight;
  for (const item of profile.weightedConditions) {
    if (item.condition === 'snow' && !profile.coldAlpineCapable && season !== 'winter') {
      continue;
    }
    cursor -= item.weight;
    if (cursor <= 0) {
      return item.condition;
    }
  }
  return profile.weightedConditions[0].condition;
}

/**
 * Computes location- and time-aware fog/mist density.
 * Ensures clear midday stays crisp while morning mist, mountain fog, forest fog,
 * lakeside mist, and coastal fog appear naturally when conditions match.
 */
export function computeLocationFogDensity(params: {
  locationId: string;
  condition: ExtendedWeatherCondition;
  worldHour: number;
  elevationM: number;
}): { fogDensity: number; visibilityMeters: number; mistType: RegionalMistType } {
  const profile = LOCATION_WEATHER_PROFILES[params.locationId] || LOCATION_WEATHER_PROFILES.vice_bay_city;
  const preset = EXTENDED_WEATHER_PRESETS[params.condition];
  const h = ((params.worldHour % 24) + 24) % 24;

  // Morning mist boost only between 05:00 and 08:30 (never permanently foggy!)
  const morningMistWindow = h >= 5.0 && h <= 8.5 ? Math.sin(((h - 5.0) / 3.5) * Math.PI) : 0;
  const isClearOrPartly = params.condition === 'clear' || params.condition === 'partly_cloudy';

  let density = preset.baseFogDensity * (isClearOrPartly ? 0.85 + 0.15 * profile.fogMultiplier : profile.fogMultiplier);

  if (morningMistWindow > 0.01) {
    const mistBoost =
      profile.mistType === 'lakeside_mist' || profile.mistType === 'forest_fog'
        ? 0.0014
        : profile.mistType === 'coastal_fog' || profile.mistType === 'morning_mist'
          ? 0.0009
          : 0.00045;
    density += morningMistWindow * mistBoost;
  }

  // Mountain cloud deck mist when above 45m during overcast/fog/snow
  if (
    params.elevationM > 45 &&
    (params.condition === 'fog' || params.condition === 'mist' || params.condition === 'overcast' || params.condition === 'snow')
  ) {
    density *= 1.15;
  }

  // Aviation visibility safeguard at UrbanVerse Airport in non-fog clear conditions
  if (profile.aviationVisibilitySensitive && isClearOrPartly) {
    density = Math.min(density, 0.00072);
  }

  const clampedDensity = Math.max(0.00038, Math.min(0.011, density));
  const visibilityMeters = Math.round(Math.max(180, Math.min(3200, 1.45 / clampedDensity)));

  return {
    fogDensity: Number(clampedDensity.toFixed(6)),
    visibilityMeters,
    mistType: profile.mistType,
  };
}

/**
 * Checks whether a world position is sheltered from rain (either player is indoors
 * or the raindrop falls within a building footprint).
 */
export function isPointShelteredIndoors(
  x: number,
  z: number,
  insideBuildingName: string | null,
  activeBuildings?: ReadonlyArray<{ minX: number; maxX: number; minZ: number; maxZ: number }>
): boolean {
  if (insideBuildingName !== null) return true;
  if (!activeBuildings || activeBuildings.length === 0) return false;
  for (let i = 0; i < activeBuildings.length; i++) {
    const b = activeBuildings[i];
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return true;
    }
  }
  return false;
}

function dampScalar(current: number, target: number, lambda: number, dt: number): number {
  const alpha = 1 - Math.exp(-lambda * Math.max(0, dt));
  return current + (target - current) * alpha;
}

/**
 * Stateful Phase 49 Dynamic Weather Simulation Engine with smooth exponential transitions,
 * global 2D wind simulation, regional location weather evaluation, and indoor shelter clamping.
 */
export class DynamicWeatherSimulationEngine {
  private cloudCoverage = 0.14;
  private rainIntensity = 0;
  private fogDensity = 0.00055;
  private surfaceWetness = 0;
  private waterChopFactor = 0.12;
  private windSpeedMs = 3.2;
  private windDirectionRad = 0.45;
  private lightningFlash = 0;
  private lastStats: WeatherSimulationRuntimeStats;

  constructor() {
    this.lastStats = {
      supportedWeatherConditions: Object.keys(EXTENDED_WEATHER_PRESETS).length,
      locationsConfigured: Object.keys(LOCATION_WEATHER_PROFILES).length,
      currentLocationId: 'vice_bay_city',
      activeCondition: 'clear',
      regionalCondition: 'clear',
      cloudCoverage: 0.14,
      rainIntensity: 0,
      activeRainParticles: 0,
      fogDensity: 0.00055,
      visibilityMeters: 2600,
      surfaceWetness: 0,
      windSpeedMs: 3.2,
      windDirectionDeg: 26,
      isIndoorsSheltered: false,
    };
  }

  public step(params: {
    dt: number;
    elapsedSec: number;
    worldX: number;
    worldZ: number;
    elevationM: number;
    worldHour: number;
    daySeed: number;
    season: SeasonState;
    userWeatherState: WeatherState;
    insideBuildingName: string | null;
    isMobileOrSoftwareGl: boolean;
    maxRainParticlesCap: number;
    lightningSample?: number;
  }): DynamicWeatherFrame {
    const locationId = resolveNearestLocationId(params.worldX, params.worldZ);
    const profile = LOCATION_WEATHER_PROFILES[locationId] || LOCATION_WEATHER_PROFILES.vice_bay_city;

    const regionalCondition = evaluateRegionalWeather(
      locationId,
      params.worldHour,
      params.daySeed,
      params.season
    );

    // Respect user-selected WeatherState directly (100% Settings/Save compatible)
    const activeCondition = mapLegacyWeatherToExtended(
      params.userWeatherState,
      locationId,
      params.worldHour
    );
    const preset = EXTENDED_WEATHER_PRESETS[activeCondition];
    const fogCalc = computeLocationFogDensity({
      locationId,
      condition: activeCondition,
      worldHour: params.worldHour,
      elevationM: params.elevationM,
    });

    const dt = Math.min(0.25, Math.max(0, params.dt));
    // Smooth gradual damping (~1.4–2.2s time constant so transitions never pop)
    this.cloudCoverage = dampScalar(this.cloudCoverage, preset.cloudCoverage, 1.4, dt);
    this.rainIntensity = dampScalar(this.rainIntensity, preset.rainIntensity, 1.8, dt);
    this.fogDensity = dampScalar(this.fogDensity, fogCalc.fogDensity, 1.25, dt);
    this.surfaceWetness = dampScalar(
      this.surfaceWetness,
      preset.surfaceWetnessTarget,
      preset.surfaceWetnessTarget > this.surfaceWetness ? 0.65 : 0.35,
      dt
    );
    this.waterChopFactor = dampScalar(this.waterChopFactor, preset.waterChopFactor, 1.2, dt);

    // Global 2D wind with gentle directional meander and sinusoidal storm gusts
    const targetDir =
      profile.prevailingWindBearingRad + Math.sin(params.elapsedSec * 0.035) * 0.28;
    this.windDirectionRad = dampScalar(this.windDirectionRad, targetDir, 0.5, dt);

    const gustWave =
      0.5 + 0.5 * Math.sin(params.elapsedSec * 0.65 + Math.cos(params.elapsedSec * 0.27) * 1.4);
    const targetWindMs = preset.baseWindSpeedMs + preset.gustAmplitudeMs * gustWave;
    this.windSpeedMs = dampScalar(this.windSpeedMs, targetWindMs, 1.6, dt);

    const wind: GlobalWindState = {
      directionRad: this.windDirectionRad,
      dirX: Math.cos(this.windDirectionRad),
      dirZ: Math.sin(this.windDirectionRad),
      speedMs: Number(this.windSpeedMs.toFixed(2)),
      normalizedStrength: Number(Math.min(1.8, this.windSpeedMs / 10.5).toFixed(3)),
      gustFactor: Number(gustWave.toFixed(3)),
    };

    // Lightning envelope (thunderstorms & heavy rain only)
    const rand = params.lightningSample ?? Math.random();
    if (
      preset.lightningChancePerSec > 0 &&
      this.lightningFlash <= 0.02 &&
      rand < preset.lightningChancePerSec * dt
    ) {
      this.lightningFlash = 1.0;
    } else {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
    }

    const isIndoorsSheltered = params.insideBuildingName !== null;
    const platformTarget = params.isMobileOrSoftwareGl
      ? preset.rainParticleTargetMobile
      : preset.rainParticleTargetDesktop;
    const scaledParticles = Math.round(
      Math.min(params.maxRainParticlesCap, platformTarget) *
        (preset.rainIntensity > 0 ? Math.max(0.2, this.rainIntensity / preset.rainIntensity) : 0)
    );
    const activeRainParticles = isIndoorsSheltered ? 0 : scaledParticles;

    const npcWeatherResponse: 'normal' | 'brisk_walk' | 'seek_shelter' =
      this.rainIntensity > 0.55 || activeCondition === 'thunderstorm'
        ? 'seek_shelter'
        : this.rainIntensity > 0.15 || this.windSpeedMs > 12
          ? 'brisk_walk'
          : 'normal';

    // Stable, realistic vehicle traction factor (never breaks vehicle handling)
    const vehicleTractionFactor = Number(
      Math.max(0.76, 1.0 - this.surfaceWetness * 0.18 - (preset.isSnow ? 0.08 : 0)).toFixed(3)
    );

    const visibilityMeters = Math.round(
      Math.max(180, Math.min(3200, 1.45 / Math.max(0.00038, this.fogDensity)))
    );

    this.lastStats = {
      supportedWeatherConditions: Object.keys(EXTENDED_WEATHER_PRESETS).length,
      locationsConfigured: Object.keys(LOCATION_WEATHER_PROFILES).length,
      currentLocationId: locationId,
      activeCondition,
      regionalCondition,
      cloudCoverage: Number(this.cloudCoverage.toFixed(3)),
      rainIntensity: Number(this.rainIntensity.toFixed(3)),
      activeRainParticles,
      fogDensity: Number(this.fogDensity.toFixed(6)),
      visibilityMeters,
      surfaceWetness: Number(this.surfaceWetness.toFixed(3)),
      windSpeedMs: wind.speedMs,
      windDirectionDeg: Math.round((((this.windDirectionRad * 180) / Math.PI) % 360 + 360) % 360),
      isIndoorsSheltered,
    };

    return {
      locationId,
      locationName: profile.locationName,
      activeCondition,
      regionalCondition,
      mistType: fogCalc.mistType,
      cloudCoverage: this.lastStats.cloudCoverage,
      rainIntensity: this.lastStats.rainIntensity,
      isSnow: preset.isSnow || (params.season === 'winter' && this.rainIntensity > 0.05),
      activeRainParticles,
      fogDensity: this.lastStats.fogDensity,
      visibilityMeters,
      surfaceWetness: this.lastStats.surfaceWetness,
      waterChopFactor: Number(this.waterChopFactor.toFixed(3)),
      lightningFlash: Number(this.lightningFlash.toFixed(3)),
      wind,
      isIndoorsSheltered,
      npcWeatherResponse,
      vehicleTractionFactor,
    };
  }

  public getStats(): WeatherSimulationRuntimeStats {
    return { ...this.lastStats };
  }
}

/**
 * Automated Phase 49 Verification Audit across all 17 locations and all 11 weather types.
 */
export function auditWeatherSimulationPhase49(): WeatherPhase49AuditReport {
  const presets = Object.values(EXTENDED_WEATHER_PRESETS);
  let contradictoryStatesCount = 0;
  let mobileRainCapEnforced = true;

  for (const p of presets) {
    // Contradiction check: rain/snow must have significant cloud cover; clear must not rain or flash lightning
    if (p.rainIntensity > 0 && p.cloudCoverage < 0.65) contradictoryStatesCount++;
    if (p.condition === 'clear' && (p.rainIntensity > 0 || p.lightningChancePerSec > 0)) {
      contradictoryStatesCount++;
    }
    if (p.rainParticleTargetMobile > p.rainParticleTargetDesktop) {
      mobileRainCapEnforced = false;
    }
  }

  // Regional weather variation across all 17 locations simultaneously
  const observedRegional = new Set<ExtendedWeatherCondition>();
  let permanentFogAvoided = true;
  for (const s of ISLAND_SETTLEMENTS) {
    const cond = evaluateRegionalWeather(s.id, 13.0, 42, 'summer');
    observedRegional.add(cond);
    const { height } = sampleBiomeAndHeight(s.x, s.z);
    const clearMiddayFog = computeLocationFogDensity({
      locationId: s.id,
      condition: 'clear',
      worldHour: 13.0,
      elevationM: height,
    });
    if (clearMiddayFog.fogDensity > 0.0012 || clearMiddayFog.visibilityMeters < 1400) {
      permanentFogAvoided = false;
    }
  }

  // Verify gradual transition smoothness & indoor rain suppression
  const engine = new DynamicWeatherSimulationEngine();
  const clearFrame = engine.step({
    dt: 0.05,
    elapsedSec: 1,
    worldX: 0,
    worldZ: 14,
    elevationM: 0,
    worldHour: 13.0,
    daySeed: 1,
    season: 'summer',
    userWeatherState: 'clear',
    insideBuildingName: null,
    isMobileOrSoftwareGl: false,
    maxRainParticlesCap: 280,
    lightningSample: 0.99,
  });
  const stepToStorm = engine.step({
    dt: 0.05,
    elapsedSec: 1.05,
    worldX: 0,
    worldZ: 14,
    elevationM: 0,
    worldHour: 13.0,
    daySeed: 1,
    season: 'summer',
    userWeatherState: 'storm',
    insideBuildingName: null,
    isMobileOrSoftwareGl: false,
    maxRainParticlesCap: 280,
    lightningSample: 0.99,
  });
  // Cloud & wetness must ramp gradually rather than jumping instantaneously to 1.0 on a single 50ms frame
  const transitionSmoothnessPassed =
    stepToStorm.cloudCoverage > clearFrame.cloudCoverage &&
    stepToStorm.cloudCoverage < 0.5 &&
    stepToStorm.surfaceWetness > clearFrame.surfaceWetness &&
    stepToStorm.surfaceWetness < 0.2;

  const indoorStorm = engine.step({
    dt: 0.2,
    elapsedSec: 2,
    worldX: 0,
    worldZ: 14,
    elevationM: 0,
    worldHour: 13.0,
    daySeed: 1,
    season: 'summer',
    userWeatherState: 'storm',
    insideBuildingName: 'Vice Bay Grand Hotel',
    isMobileOrSoftwareGl: false,
    maxRainParticlesCap: 280,
    lightningSample: 0.99,
  });
  const indoorRainSuppressed = indoorStorm.isIndoorsSheltered && indoorStorm.activeRainParticles === 0;

  const windMag = Math.hypot(stepToStorm.wind.dirX, stepToStorm.wind.dirZ);
  const windVectorNormalized = Math.abs(windMag - 1.0) < 0.01;

  const allPassed =
    presets.length === 11 &&
    Object.keys(LOCATION_WEATHER_PROFILES).length === 17 &&
    observedRegional.size >= 3 &&
    contradictoryStatesCount === 0 &&
    transitionSmoothnessPassed &&
    indoorRainSuppressed &&
    permanentFogAvoided &&
    windVectorNormalized &&
    mobileRainCapEnforced;

  return {
    supportedConditionsCount: presets.length,
    locationsCovered: Object.keys(LOCATION_WEATHER_PROFILES).length,
    distinctRegionalConditionsObserved: observedRegional.size,
    contradictoryStatesCount,
    transitionSmoothnessPassed,
    indoorRainSuppressed,
    permanentFogAvoided,
    windVectorNormalized,
    mobileRainCapEnforced,
    allPassed,
  };
}

export interface ActiveStormCellState {
  cellId: string;
  centerX: number;
  centerZ: number;
  radiusM: number;
  distanceToPlayerM: number;
  intensity01: number; // 0 outside cell .. 1 core
  isOverhead: boolean;
  lightningProximity01: number;
}

/**
 * PHASE 78 — Deterministic moving storm cell across the 500+ km² island so weather
 * travels across regions rather than feeling statically uniform everywhere.
 */
export function evaluateActiveStormCell(
  worldX: number,
  worldZ: number,
  elapsedSec: number,
  baseRainIntensity: number
): ActiveStormCellState {
  const driftSpeed = 14.0; // m/s synoptic drift
  const cycleSpan = 16000;
  const centerX = -8000 + (((elapsedSec * driftSpeed) % cycleSpan) - cycleSpan * 0.5);
  const centerZ = Math.sin(elapsedSec * 0.004) * 5200;
  const radiusM = 4800;
  const distanceToPlayerM = Math.hypot(worldX - centerX, worldZ - centerZ);
  const falloff = Math.max(0, 1 - distanceToPlayerM / radiusM);
  const intensity01 = Number(
    Math.min(1, falloff * falloff * 0.75 + baseRainIntensity * 0.55).toFixed(3)
  );
  return {
    cellId: 'storm_cell_atlantic_front',
    centerX: Math.round(centerX),
    centerZ: Math.round(centerZ),
    radiusM,
    distanceToPlayerM: Math.round(distanceToPlayerM),
    intensity01,
    isOverhead: distanceToPlayerM < radiusM * 0.45,
    lightningProximity01: Number(Math.max(0, 1 - distanceToPlayerM / (radiusM * 1.4)).toFixed(3)),
  };
}

export interface SurfacePuddleRunoffState {
  puddleCoverage01: number;
  runoffFlowRate: number; // 0..1 drainage runoff strength
  windowRainStreak01: number;
  wetRoadSpecBoost: number;
}

export function computeSurfacePuddleAndRunoff(
  surfaceWetness: number,
  rainIntensity: number,
  isIndoors: boolean
): SurfacePuddleRunoffState {
  const wet = Math.max(0, Math.min(1, surfaceWetness));
  const rain = Math.max(0, Math.min(1, rainIntensity));
  return {
    puddleCoverage01: Number(Math.max(0, (wet - 0.18) / 0.82).toFixed(3)),
    runoffFlowRate: Number((rain * 0.75 + wet * 0.25).toFixed(3)),
    windowRainStreak01: isIndoors ? 0 : Number(Math.min(1, rain * 1.15).toFixed(3)),
    wetRoadSpecBoost: Number((wet * 0.65).toFixed(3)),
  };
}

export interface WeatherAudioTargets {
  rainVolume: number;
  rainSurfaceMode: 'open' | 'roof' | 'water';
  windVolume: number;
  windBiomeMode: 'urban' | 'forest' | 'coastal';
  thunderVolume: number;
}

export function computeWeatherAudioTargets(params: {
  rainIntensity: number;
  windStrength01: number;
  lightningFlash: number;
  isIndoors: boolean;
  nearWater: boolean;
  inForest: boolean;
}): WeatherAudioTargets {
  const indoorDamp = params.isIndoors ? 0.35 : 1.0;
  return {
    rainVolume: Number(Math.min(1, params.rainIntensity * indoorDamp).toFixed(3)),
    rainSurfaceMode: params.isIndoors ? 'roof' : params.nearWater ? 'water' : 'open',
    windVolume: Number(Math.min(1, params.windStrength01 * 0.65 * indoorDamp).toFixed(3)),
    windBiomeMode: params.nearWater ? 'coastal' : params.inForest ? 'forest' : 'urban',
    thunderVolume: Number(Math.min(1, params.lightningFlash * (params.isIndoors ? 0.55 : 0.9)).toFixed(3)),
  };
}

