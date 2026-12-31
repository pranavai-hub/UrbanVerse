import { SeasonState, WeatherState } from '../../types/game';

export interface WeatherPostProcessParams {
  exposure: number;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  saturation: number;
  contrast: number;
  vignetteStrength: number;
  colorTint: [number, number, number];
  rainMistIntensity: number;
}

export interface WeatherAtmosphereParams {
  condition: WeatherState;
  label: string;
  skyHex: number;
  fogDensity: number;
  sunIntensityMultiplier: number;
  sunColorHex: number;
  hemisphereSkyHex: number;
  hemisphereGroundHex: number;
  hemisphereIntensity: number;
  cloudOpacity: number;
  cloudColorHex: number;
  roadRoughness: number;
  roadMetalness: number;
  rainStreakCount: number;
  isSnowPrecipitation: boolean;
  windStrength: number;
  tractionMultiplier: number;
  lightningChancePerSec: number;
  postProcess: WeatherPostProcessParams;
}

export interface SeasonEnvironmentParams {
  season: SeasonState;
  label: string;
  foliageHex: number;
  pineFoliageHex: number;
  parkGrassHex: number;
  highlandGroundHex: number;
  waterHex: number;
  skyTintHex: number;
  seasonTractionModifier: number;
}

export const SEASON_CYCLE_ORDER: SeasonState[] = ['spring', 'summer', 'autumn', 'winter'];

/** Primary 3-state environmental cycle (Clear -> Overcast -> Rain) */
export const CORE_WEATHER_CYCLE: WeatherState[] = ['clear', 'overcast', 'rain'];

/** Coastal Vice Bay dynamic weather cycle featuring clear skies, fog, rain, and storms */
export const VICE_BAY_DYNAMIC_CYCLE: WeatherState[] = [
  'clear',
  'cloudy',
  'overcast',
  'fog',
  'rain',
  'heavy_rain',
  'storm',
  'fog',
  'cloudy',
];

/** Default day-night clock advance rate (exactly 300 s = 5 minutes per full 24h cycle) */
export const DEFAULT_DAY_NIGHT_HOURS_PER_SEC = 24 / 300;

/** Safely advances a 24-hour world clock with wrap-around */
export function advanceTimeOfDay(
  currentHour: number,
  dtSec: number,
  hoursPerSec = DEFAULT_DAY_NIGHT_HOURS_PER_SEC
): number {
  const safeCurrent = Number.isFinite(currentHour) ? currentHour : 12;
  const safeDt = Math.max(0, Number.isFinite(dtSec) ? dtSec : 0);
  const safeRate = Math.max(0, Number.isFinite(hoursPerSec) ? hoursPerSec : 0);
  return (((safeCurrent + safeDt * safeRate) % 24) + 24) % 24;
}

/** Full extended weather cycle starting with Clear -> Overcast -> Rain */
export const WEATHER_CYCLE_ORDER: WeatherState[] = [
  'clear',
  'overcast',
  'rain',
  'heavy_rain',
  'fog',
  'storm',
  'cloudy',
  'snow',
];

const SEASON_PRESETS: Record<SeasonState, SeasonEnvironmentParams> = {
  spring: {
    season: 'spring',
    label: 'Spring Bloom',
    foliageHex: 0x22c55e,
    pineFoliageHex: 0x15803d,
    parkGrassHex: 0x16a34a,
    highlandGroundHex: 0x3f6212,
    waterHex: 0x0284c7,
    skyTintHex: 0x38bdf8,
    seasonTractionModifier: 1.0,
  },
  summer: {
    season: 'summer',
    label: 'Tropical Summer',
    foliageHex: 0x15803d,
    pineFoliageHex: 0x14532d,
    parkGrassHex: 0x15803d,
    highlandGroundHex: 0x365314,
    waterHex: 0x0369a1,
    skyTintHex: 0x0ea5e9,
    seasonTractionModifier: 1.02,
  },
  autumn: {
    season: 'autumn',
    label: 'Golden Autumn',
    foliageHex: 0xd97706,
    pineFoliageHex: 0xb45309,
    parkGrassHex: 0x65a30d,
    highlandGroundHex: 0x78350f,
    waterHex: 0x075985,
    skyTintHex: 0xf59e0b,
    seasonTractionModifier: 0.96,
  },
  winter: {
    season: 'winter',
    label: 'Coastal Winter Frost',
    foliageHex: 0x94a3b8,
    pineFoliageHex: 0xcbd5e1,
    parkGrassHex: 0xcbd5e1,
    highlandGroundHex: 0xe2e8f0,
    waterHex: 0x1e3a8a,
    skyTintHex: 0x7dd3fc,
    seasonTractionModifier: 0.86,
  },
};

const WEATHER_PRESETS: Record<WeatherState, WeatherAtmosphereParams> = {
  clear: {
    condition: 'clear',
    label: 'Clear Sky',
    skyHex: 0x38bdf8,
    fogDensity: 0.00058,
    sunIntensityMultiplier: 1.0,
    sunColorHex: 0xfff7ed,
    hemisphereSkyHex: 0xbae6fd,
    hemisphereGroundHex: 0x334155,
    hemisphereIntensity: 0.62,
    cloudOpacity: 0.14,
    cloudColorHex: 0xf8fafc,
    roadRoughness: 0.65,
    roadMetalness: 0.14,
    rainStreakCount: 0,
    isSnowPrecipitation: false,
    windStrength: 0.25,
    tractionMultiplier: 1.0,
    lightningChancePerSec: 0,
    postProcess: {
      exposure: 1.04,
      bloomStrength: 0.12,
      bloomRadius: 0.28,
      bloomThreshold: 0.94,
      saturation: 1.04,
      contrast: 1.04,
      vignetteStrength: 0.12,
      colorTint: [1.01, 1.0, 0.98],
      rainMistIntensity: 0.0,
    },
  },
  sunset: {
    condition: 'sunset',
    label: 'Golden Sunset',
    skyHex: 0xf97316,
    fogDensity: 0.0056,
    sunIntensityMultiplier: 0.84,
    sunColorHex: 0xfdba74,
    hemisphereSkyHex: 0xfed7aa,
    hemisphereGroundHex: 0x451a03,
    hemisphereIntensity: 0.56,
    cloudOpacity: 0.32,
    cloudColorHex: 0xfdba74,
    roadRoughness: 0.56,
    roadMetalness: 0.2,
    rainStreakCount: 0,
    isSnowPrecipitation: false,
    windStrength: 0.3,
    tractionMultiplier: 1.0,
    lightningChancePerSec: 0,
    postProcess: {
      exposure: 0.98,
      bloomStrength: 0.18,
      bloomRadius: 0.34,
      bloomThreshold: 0.9,
      saturation: 1.08,
      contrast: 1.06,
      vignetteStrength: 0.18,
      colorTint: [1.06, 0.98, 0.9],
      rainMistIntensity: 0.04,
    },
  },
  cloudy: {
    condition: 'cloudy',
    label: 'Partly Cloudy',
    skyHex: 0x64748b,
    fogDensity: 0.0074,
    sunIntensityMultiplier: 0.68,
    sunColorHex: 0xe2e8f0,
    hemisphereSkyHex: 0x94a3b8,
    hemisphereGroundHex: 0x334155,
    hemisphereIntensity: 0.54,
    cloudOpacity: 0.52,
    cloudColorHex: 0xcbd5e1,
    roadRoughness: 0.58,
    roadMetalness: 0.18,
    rainStreakCount: 0,
    isSnowPrecipitation: false,
    windStrength: 0.48,
    tractionMultiplier: 0.96,
    lightningChancePerSec: 0,
    postProcess: {
      exposure: 0.96,
      bloomStrength: 0.1,
      bloomRadius: 0.24,
      bloomThreshold: 0.95,
      saturation: 0.92,
      contrast: 1.02,
      vignetteStrength: 0.18,
      colorTint: [0.97, 0.99, 1.03],
      rainMistIntensity: 0.06,
    },
  },
  overcast: {
    condition: 'overcast',
    label: 'Overcast',
    skyHex: 0x526074,
    fogDensity: 0.0092,
    sunIntensityMultiplier: 0.52,
    sunColorHex: 0xcbd5e1,
    hemisphereSkyHex: 0x94a3b8,
    hemisphereGroundHex: 0x1e293b,
    hemisphereIntensity: 0.5,
    cloudOpacity: 0.78,
    cloudColorHex: 0x94a3b8,
    roadRoughness: 0.5,
    roadMetalness: 0.24,
    rainStreakCount: 0,
    isSnowPrecipitation: false,
    windStrength: 0.58,
    tractionMultiplier: 0.94,
    lightningChancePerSec: 0,
    postProcess: {
      exposure: 0.92,
      bloomStrength: 0.09,
      bloomRadius: 0.24,
      bloomThreshold: 0.95,
      saturation: 0.84,
      contrast: 1.04,
      vignetteStrength: 0.22,
      colorTint: [0.94, 0.98, 1.05],
      rainMistIntensity: 0.14,
    },
  },
  rain: {
    condition: 'rain',
    label: 'Coastal Rain',
    skyHex: 0x2c3b4f,
    fogDensity: 0.0124,
    sunIntensityMultiplier: 0.4,
    sunColorHex: 0x93c5fd,
    hemisphereSkyHex: 0x64748b,
    hemisphereGroundHex: 0x0f172a,
    hemisphereIntensity: 0.44,
    cloudOpacity: 0.9,
    cloudColorHex: 0x475569,
    roadRoughness: 0.22,
    roadMetalness: 0.25,
    rainStreakCount: 190,
    isSnowPrecipitation: false,
    windStrength: 0.85,
    tractionMultiplier: 0.84,
    lightningChancePerSec: 0.05,
    postProcess: {
      exposure: 0.86,
      bloomStrength: 0.18,
      bloomRadius: 0.34,
      bloomThreshold: 0.88,
      saturation: 0.86,
      contrast: 1.08,
      vignetteStrength: 0.28,
      colorTint: [0.89, 0.96, 1.07],
      rainMistIntensity: 0.3,
    },
  },
  heavy_rain: {
    condition: 'heavy_rain',
    label: 'Heavy Downpour',
    skyHex: 0x1e293b,
    fogDensity: 0.0155,
    sunIntensityMultiplier: 0.3,
    sunColorHex: 0x7dd3fc,
    hemisphereSkyHex: 0x475569,
    hemisphereGroundHex: 0x020617,
    hemisphereIntensity: 0.46,
    cloudOpacity: 0.95,
    cloudColorHex: 0x334155,
    roadRoughness: 0.17,
    roadMetalness: 0.12,
    rainStreakCount: 265,
    isSnowPrecipitation: false,
    windStrength: 1.15,
    tractionMultiplier: 0.78,
    lightningChancePerSec: 0.12,
    postProcess: {
      exposure: 0.82,
      bloomStrength: 0.22,
      bloomRadius: 0.36,
      bloomThreshold: 0.86,
      saturation: 0.82,
      contrast: 1.12,
      vignetteStrength: 0.34,
      colorTint: [0.84, 0.93, 1.1],
      rainMistIntensity: 0.4,
    },
  },
  fog: {
    condition: 'fog',
    label: 'Dense Marine Fog',
    skyHex: 0x94a3b8,
    fogDensity: 0.0195,
    sunIntensityMultiplier: 0.48,
    sunColorHex: 0xe2e8f0,
    hemisphereSkyHex: 0xcbd5e1,
    hemisphereGroundHex: 0x334155,
    hemisphereIntensity: 0.52,
    cloudOpacity: 0.72,
    cloudColorHex: 0xcbd5e1,
    roadRoughness: 0.42,
    roadMetalness: 0.28,
    rainStreakCount: 0,
    isSnowPrecipitation: false,
    windStrength: 0.2,
    tractionMultiplier: 0.92,
    lightningChancePerSec: 0,
    postProcess: {
      exposure: 0.94,
      bloomStrength: 0.12,
      bloomRadius: 0.3,
      bloomThreshold: 0.92,
      saturation: 0.8,
      contrast: 0.98,
      vignetteStrength: 0.22,
      colorTint: [0.96, 0.99, 1.03],
      rainMistIntensity: 0.34,
    },
  },
  storm: {
    condition: 'storm',
    label: 'Tropical Squall',
    skyHex: 0x0f172a,
    fogDensity: 0.0168,
    sunIntensityMultiplier: 0.24,
    sunColorHex: 0x60a5fa,
    hemisphereSkyHex: 0x334155,
    hemisphereGroundHex: 0x020617,
    hemisphereIntensity: 0.34,
    cloudOpacity: 0.98,
    cloudColorHex: 0x1e293b,
    roadRoughness: 0.15,
    roadMetalness: 0.14,
    rainStreakCount: 280,
    isSnowPrecipitation: false,
    windStrength: 1.4,
    tractionMultiplier: 0.74,
    lightningChancePerSec: 0.24,
    postProcess: {
      exposure: 0.78,
      bloomStrength: 0.24,
      bloomRadius: 0.38,
      bloomThreshold: 0.84,
      saturation: 0.78,
      contrast: 1.14,
      vignetteStrength: 0.38,
      colorTint: [0.8, 0.91, 1.14],
      rainMistIntensity: 0.45,
    },
  },
  snow: {
    condition: 'snow',
    label: 'Winter Snowfall',
    skyHex: 0x94a3b8,
    fogDensity: 0.0135,
    sunIntensityMultiplier: 0.58,
    sunColorHex: 0xf1f5f9,
    hemisphereSkyHex: 0xe2e8f0,
    hemisphereGroundHex: 0x64748b,
    hemisphereIntensity: 0.58,
    cloudOpacity: 0.75,
    cloudColorHex: 0xe2e8f0,
    roadRoughness: 0.26,
    roadMetalness: 0.38,
    rainStreakCount: 220,
    isSnowPrecipitation: true,
    windStrength: 0.65,
    tractionMultiplier: 0.72,
    lightningChancePerSec: 0,
    postProcess: {
      exposure: 0.98,
      bloomStrength: 0.14,
      bloomRadius: 0.3,
      bloomThreshold: 0.93,
      saturation: 0.88,
      contrast: 1.03,
      vignetteStrength: 0.2,
      colorTint: [0.95, 0.99, 1.06],
      rainMistIntensity: 0.2,
    },
  },
};

export interface BlendedWeatherFrame {
  condition: WeatherState;
  fogDensity: number;
  sunIntensityMultiplier: number;
  hemisphereIntensity: number;
  cloudOpacity: number;
  roadRoughness: number;
  roadMetalness: number;
  exposure: number;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  saturation: number;
  contrast: number;
  vignetteStrength: number;
  colorTint: [number, number, number];
  rainMistIntensity: number;
  lightningFlash: number;
}

function lerpScalar(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class WeatherManager {
  private cycleTimer = 0;
  private cycleIntervalSeconds = 42;
  public autoCycle = true;
  public useCoreThreeStateCycle = false;

  private blended: BlendedWeatherFrame;
  private lightningFlash = 0;

  constructor() {
    const init = WEATHER_PRESETS.clear;
    this.blended = {
      condition: 'clear',
      fogDensity: init.fogDensity,
      sunIntensityMultiplier: init.sunIntensityMultiplier,
      hemisphereIntensity: init.hemisphereIntensity,
      cloudOpacity: init.cloudOpacity,
      roadRoughness: init.roadRoughness,
      roadMetalness: init.roadMetalness,
      exposure: init.postProcess.exposure,
      bloomStrength: init.postProcess.bloomStrength,
      bloomRadius: init.postProcess.bloomRadius,
      bloomThreshold: init.postProcess.bloomThreshold,
      saturation: init.postProcess.saturation,
      contrast: init.postProcess.contrast,
      vignetteStrength: init.postProcess.vignetteStrength,
      colorTint: [...init.postProcess.colorTint] as [number, number, number],
      rainMistIntensity: init.postProcess.rainMistIntensity,
      lightningFlash: 0,
    };
  }

  public getParams(weather: WeatherState): WeatherAtmosphereParams {
    return WEATHER_PRESETS[weather] || WEATHER_PRESETS.clear;
  }

  public getSeasonParams(season: SeasonState): SeasonEnvironmentParams {
    return SEASON_PRESETS[season] || SEASON_PRESETS.summer;
  }

  /** Cycles through Clear -> Cloudy -> Overcast -> Fog -> Rain -> Heavy Rain -> Storm (or core 3-state if configured) */
  public getNextWeather(current: WeatherState, coreOnly = this.useCoreThreeStateCycle): WeatherState {
    const order = coreOnly ? CORE_WEATHER_CYCLE : VICE_BAY_DYNAMIC_CYCLE;
    const idx = order.indexOf(current);
    if (idx === -1) return order[0];
    return order[(idx + 1) % order.length];
  }

  public getNextSeason(current: SeasonState): SeasonState {
    const idx = SEASON_CYCLE_ORDER.indexOf(current);
    if (idx === -1) return 'spring';
    return SEASON_CYCLE_ORDER[(idx + 1) % SEASON_CYCLE_ORDER.length];
  }

  public resetCycleTimer(): void {
    this.cycleTimer = 0;
  }

  public getCycleProgress(): number {
    return Math.min(1, Math.max(0, this.cycleTimer / this.cycleIntervalSeconds));
  }

  /**
   * Smoothly damps lighting, fog, cloud opacity, wet road PBR, and post-processing uniforms
   * toward the active weather state so transitions between clear, overcast, and rain feel natural.
   */
  public stepAtmosphere(
    dt: number,
    targetWeather: WeatherState,
    lightningRandomSample = Math.random()
  ): BlendedWeatherFrame {
    const target = this.getParams(targetWeather);
    const alpha = 1 - Math.exp(-3.2 * Math.max(0.001, dt));

    this.blended.condition = targetWeather;
    this.blended.fogDensity = lerpScalar(this.blended.fogDensity, target.fogDensity, alpha);
    this.blended.sunIntensityMultiplier = lerpScalar(
      this.blended.sunIntensityMultiplier,
      target.sunIntensityMultiplier,
      alpha
    );
    this.blended.hemisphereIntensity = lerpScalar(
      this.blended.hemisphereIntensity,
      target.hemisphereIntensity,
      alpha
    );
    this.blended.cloudOpacity = lerpScalar(this.blended.cloudOpacity, target.cloudOpacity, alpha);
    this.blended.roadRoughness = lerpScalar(this.blended.roadRoughness, target.roadRoughness, alpha);
    this.blended.roadMetalness = lerpScalar(this.blended.roadMetalness, target.roadMetalness, alpha);

    const pp = target.postProcess;
    this.blended.exposure = lerpScalar(this.blended.exposure, pp.exposure, alpha);
    this.blended.bloomStrength = lerpScalar(this.blended.bloomStrength, pp.bloomStrength, alpha);
    this.blended.bloomRadius = lerpScalar(this.blended.bloomRadius, pp.bloomRadius, alpha);
    this.blended.bloomThreshold = lerpScalar(this.blended.bloomThreshold, pp.bloomThreshold, alpha);
    this.blended.saturation = lerpScalar(this.blended.saturation, pp.saturation, alpha);
    this.blended.contrast = lerpScalar(this.blended.contrast, pp.contrast, alpha);
    this.blended.vignetteStrength = lerpScalar(
      this.blended.vignetteStrength,
      pp.vignetteStrength,
      alpha
    );
    this.blended.colorTint[0] = lerpScalar(this.blended.colorTint[0], pp.colorTint[0], alpha);
    this.blended.colorTint[1] = lerpScalar(this.blended.colorTint[1], pp.colorTint[1], alpha);
    this.blended.colorTint[2] = lerpScalar(this.blended.colorTint[2], pp.colorTint[2], alpha);
    this.blended.rainMistIntensity = lerpScalar(
      this.blended.rainMistIntensity,
      pp.rainMistIntensity,
      alpha
    );

    // Subtle lightning flash envelope during rain / storm states
    if (
      target.lightningChancePerSec > 0 &&
      this.lightningFlash <= 0.02 &&
      lightningRandomSample < target.lightningChancePerSec * dt
    ) {
      this.lightningFlash = 1.0;
    } else {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.8);
    }
    this.blended.lightningFlash = this.lightningFlash;

    return this.blended;
  }

  public tick(
    dt: number,
    currentWeather: WeatherState,
    onWeatherAdvance: (next: WeatherState) => void
  ) {
    if (!this.autoCycle) return;
    this.cycleTimer += dt;
    if (this.cycleTimer >= this.cycleIntervalSeconds) {
      this.cycleTimer = 0;
      onWeatherAdvance(this.getNextWeather(currentWeather, this.useCoreThreeStateCycle));
    }
  }
}

export const globalWeatherManager = new WeatherManager();
