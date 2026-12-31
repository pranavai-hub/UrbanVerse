import {
  ANIMAL_SPECIES_CATALOG,
  AnimalSpeciesDefinition,
  AnimalSpeciesId,
} from './AnimalSpeciesCatalog';
import {
  TerrainBiome,
  isPointOnIslandLand,
  sampleBiomeAndHeight,
  sampleWaterBodyAt,
} from '../world/islandGeography';
import { SeasonState, WeatherState } from '../../types/game';

export type HabitatCategory =
  | 'temperate_forest'
  | 'alpine_mountain'
  | 'freshwater_lake'
  | 'river_valley'
  | 'farmland_pasture'
  | 'grassland_plains'
  | 'coastal_beach'
  | 'coastal_cliffs'
  | 'marine_bay'
  | 'marine_offshore'
  | 'urban_park';

export interface WildlifeHabitatDefinition {
  id: string;
  name: string;
  locationId: string;
  category: HabitatCategory;
  center: { x: number; z: number };
  radiusM: number;
  biomes: TerrainBiome[];
  climateZone: 'temperate' | 'alpine' | 'subtropical_coast' | 'marine' | 'agricultural';
  baseTemperatureC: number;
  initialWaterAvailability: number; // 0..1
  initialVegetation: number; // 0..1
  shelterRating: number; // 0..1
  carryingCapacity: number;
  suitableSpecies: AnimalSpeciesId[];
}

export interface HabitatDynamicState {
  id: string;
  temperatureC: number;
  waterAvailability: number;
  vegetationResource: number;
  marineProductivity: number;
  habitatCondition: number; // 0..1
  disturbanceLevel: number; // 0..1
  currentPopulation: number;
  densityUtilization: number; // current / capacity
}

export interface SpeciesHabitatCompatibilityResult {
  compatible: boolean;
  suitabilityScore: number; // 0..1
  limitingFactor: string | null;
}

export interface MigrationRouteDefinition {
  id: string;
  name: string;
  speciesIds: AnimalSpeciesId[];
  medium: 'land' | 'air' | 'water';
  fromHabitatId: string;
  toHabitatId: string;
  peakSeasons: SeasonState[];
  waypoints: Array<{ x: number; z: number }>;
}

export interface EcosystemSummaryMetrics {
  habitatsCount: number;
  migrationRoutesCount: number;
  activeMigrationsCount: number;
  averageHabitatCondition: number;
  averageVegetationResource: number;
  averageWaterAvailability: number;
  totalTrackedCapacity: number;
}

export const URBANVERSE_HABITATS: WildlifeHabitatDefinition[] = [
  {
    id: 'hab_evergreen_forest',
    name: 'Evergreen Forest Reserve',
    locationId: 'evergreen_forest',
    category: 'temperate_forest',
    center: { x: -6400, z: -7200 },
    radiusM: 2800,
    biomes: ['forest', 'highland', 'wetland'],
    climateZone: 'temperate',
    baseTemperatureC: 15,
    initialWaterAvailability: 0.78,
    initialVegetation: 0.92,
    shelterRating: 0.94,
    carryingCapacity: 24000,
    suitableSpecies: ['deer', 'wild_boar', 'fox', 'rabbit', 'squirrel', 'monkey', 'wolf', 'bear', 'wild_cat', 'songbird', 'owl', 'crow', 'sparrow', 'hawk', 'snake', 'frog', 'turtle'],
  },
  {
    id: 'hab_redwood_sanctuary',
    name: 'Redwood Wildlife Sanctuary',
    locationId: 'redwood_sanctuary',
    category: 'temperate_forest',
    center: { x: -28500, z: -13500 },
    radiusM: 6500,
    biomes: ['forest', 'grassland', 'highland', 'wetland'],
    climateZone: 'temperate',
    baseTemperatureC: 19,
    initialWaterAvailability: 0.84,
    initialVegetation: 0.95,
    shelterRating: 0.96,
    carryingCapacity: 32000,
    suitableSpecies: ['elephant', 'giraffe', 'deer', 'monkey', 'wolf', 'bear', 'fox', 'rabbit', 'squirrel', 'wild_boar', 'peacock', 'songbird', 'sparrow', 'owl', 'hawk', 'snake'],
  },
  {
    id: 'hab_frostpeak_alpine',
    name: 'Frostpeak Alpine Mountains',
    locationId: 'frostpeak_mountains',
    category: 'alpine_mountain',
    center: { x: -11400, z: -8900 },
    radiusM: 3200,
    biomes: ['alpine_rock', 'highland', 'forest'],
    climateZone: 'alpine',
    baseTemperatureC: 4,
    initialWaterAvailability: 0.62,
    initialVegetation: 0.48,
    shelterRating: 0.66,
    carryingCapacity: 11500,
    suitableSpecies: ['goat', 'wolf', 'bear', 'wild_cat', 'eagle', 'hawk', 'crow', 'lizard', 'deer'],
  },
  {
    id: 'hab_zenith_lake',
    name: 'Zenith Lake & Wetlands',
    locationId: 'zenith_lake',
    category: 'freshwater_lake',
    center: { x: -10400, z: -5350 },
    radiusM: 2500,
    biomes: ['river_lake', 'wetland', 'forest', 'grassland'],
    climateZone: 'temperate',
    baseTemperatureC: 16,
    initialWaterAvailability: 1.0,
    initialVegetation: 0.86,
    shelterRating: 0.82,
    carryingCapacity: 15500,
    suitableSpecies: ['fish', 'duck', 'goose', 'heron', 'frog', 'turtle', 'snake', 'deer', 'bear', 'rabbit', 'songbird', 'sparrow'],
  },
  {
    id: 'hab_riverview_valley',
    name: 'Riverview Valley & Banks',
    locationId: 'riverview_town',
    category: 'river_valley',
    center: { x: -17200, z: -7050 },
    radiusM: 2400,
    biomes: ['river_lake', 'wetland', 'grassland', 'farmland'],
    climateZone: 'temperate',
    baseTemperatureC: 18,
    initialWaterAvailability: 0.96,
    initialVegetation: 0.82,
    shelterRating: 0.72,
    carryingCapacity: 13000,
    suitableSpecies: ['fish', 'duck', 'goose', 'heron', 'frog', 'turtle', 'fox', 'rabbit', 'pigeon', 'sparrow', 'songbird', 'dog', 'cat'],
  },
  {
    id: 'hab_greenfield_farms',
    name: 'Greenfield Agricultural Heartland',
    locationId: 'greenfield_farms',
    category: 'farmland_pasture',
    center: { x: -3600, z: 6600 },
    radiusM: 2400,
    biomes: ['farmland', 'grassland'],
    climateZone: 'agricultural',
    baseTemperatureC: 21,
    initialWaterAvailability: 0.76,
    initialVegetation: 0.88,
    shelterRating: 0.74,
    carryingCapacity: 17000,
    suitableSpecies: ['cattle', 'horse', 'sheep', 'goat', 'pig', 'chicken', 'dog', 'cat', 'rabbit', 'fox', 'sparrow', 'crow', 'pigeon', 'hawk', 'owl'],
  },
  {
    id: 'hab_golden_plains',
    name: 'Golden Plains & Open Grasslands',
    locationId: 'sunridge_hills',
    category: 'grassland_plains',
    center: { x: -23500, z: 13500 },
    radiusM: 5400,
    biomes: ['grassland', 'farmland'],
    climateZone: 'agricultural',
    baseTemperatureC: 23,
    initialWaterAvailability: 0.68,
    initialVegetation: 0.84,
    shelterRating: 0.62,
    carryingCapacity: 21500,
    suitableSpecies: ['cattle', 'horse', 'sheep', 'pig', 'chicken', 'rabbit', 'fox', 'tortoise', 'lizard', 'hawk', 'sparrow', 'songbird'],
  },
  {
    id: 'hab_paradise_beach',
    name: 'Paradise Tropical Beach & Lagoon',
    locationId: 'paradise_beach',
    category: 'coastal_beach',
    center: { x: -1550, z: -7500 },
    radiusM: 2200,
    biomes: ['beach', 'ocean', 'forest'],
    climateZone: 'subtropical_coast',
    baseTemperatureC: 26,
    initialWaterAvailability: 0.85,
    initialVegetation: 0.72,
    shelterRating: 0.65,
    carryingCapacity: 11000,
    suitableSpecies: ['seagull', 'parrot', 'heron', 'crab', 'sea_turtle', 'dolphin', 'fish', 'tuna', 'starfish', 'lizard', 'tortoise'],
  },
  {
    id: 'hab_silver_sands',
    name: 'Silver Sands White-Sand Coast',
    locationId: 'silver_sands_beach',
    category: 'coastal_beach',
    center: { x: -10200, z: 9600 },
    radiusM: 2200,
    biomes: ['beach', 'ocean', 'grassland'],
    climateZone: 'subtropical_coast',
    baseTemperatureC: 25,
    initialWaterAvailability: 0.82,
    initialVegetation: 0.66,
    shelterRating: 0.58,
    carryingCapacity: 10500,
    suitableSpecies: ['seagull', 'parrot', 'crab', 'sea_turtle', 'whale', 'dolphin', 'fish', 'starfish', 'tortoise', 'lizard'],
  },
  {
    id: 'hab_oceanview_bay',
    name: 'Oceanview Crescent Bay',
    locationId: 'oceanview_bay',
    category: 'marine_bay',
    center: { x: -19200, z: 5200 },
    radiusM: 2600,
    biomes: ['ocean', 'beach', 'grassland'],
    climateZone: 'subtropical_coast',
    baseTemperatureC: 24,
    initialWaterAvailability: 0.94,
    initialVegetation: 0.7,
    shelterRating: 0.68,
    carryingCapacity: 12000,
    suitableSpecies: ['dolphin', 'whale', 'seal', 'fish', 'tuna', 'octopus', 'crab', 'starfish', 'seagull', 'heron', 'sea_turtle'],
  },
  {
    id: 'hab_westridge_cliffs',
    name: 'Westridge Basalt Sea Cliffs',
    locationId: 'westridge_cliffs',
    category: 'coastal_cliffs',
    center: { x: -21400, z: -800 },
    radiusM: 2400,
    biomes: ['alpine_rock', 'ocean', 'beach', 'highland'],
    climateZone: 'subtropical_coast',
    baseTemperatureC: 19,
    initialWaterAvailability: 0.88,
    initialVegetation: 0.54,
    shelterRating: 0.76,
    carryingCapacity: 10000,
    suitableSpecies: ['seagull', 'eagle', 'seal', 'dolphin', 'whale', 'octopus', 'crab', 'starfish', 'fish', 'lizard', 'goat'],
  },
  {
    id: 'hab_port_royale',
    name: 'Port Royale Harbor & Marine Basin',
    locationId: 'port_royale_harbor',
    category: 'marine_bay',
    center: { x: -100, z: 7400 },
    radiusM: 2200,
    biomes: ['ocean', 'beach', 'grassland'],
    climateZone: 'marine',
    baseTemperatureC: 23,
    initialWaterAvailability: 0.95,
    initialVegetation: 0.52,
    shelterRating: 0.6,
    carryingCapacity: 9000,
    suitableSpecies: ['seagull', 'pigeon', 'seal', 'dolphin', 'fish', 'tuna', 'crab', 'octopus', 'starfish'],
  },
  {
    id: 'hab_eastern_frontier',
    name: 'Eastern Frontier Meadow & Pond',
    locationId: 'eastern_frontier',
    category: 'grassland_plains',
    center: { x: 420, z: 3600 },
    radiusM: 1800,
    biomes: ['grassland', 'farmland', 'forest', 'river_lake', 'wetland'],
    climateZone: 'temperate',
    baseTemperatureC: 22,
    initialWaterAvailability: 0.84,
    initialVegetation: 0.88,
    shelterRating: 0.8,
    carryingCapacity: 9500,
    suitableSpecies: ['deer', 'fox', 'rabbit', 'peacock', 'pig', 'chicken', 'duck', 'goose', 'frog', 'turtle', 'fish', 'songbird', 'sparrow'],
  },
  {
    id: 'hab_urban_green_parks',
    name: 'Urban Green Parks & Promenades',
    locationId: 'vice_bay_city',
    category: 'urban_park',
    center: { x: 0, z: 14 },
    radiusM: 1600,
    biomes: ['urban', 'beach', 'ocean'],
    climateZone: 'subtropical_coast',
    baseTemperatureC: 24,
    initialWaterAvailability: 0.8,
    initialVegetation: 0.68,
    shelterRating: 0.72,
    carryingCapacity: 7500,
    suitableSpecies: ['dog', 'cat', 'squirrel', 'songbird', 'seagull', 'fish'],
  },
  {
    id: 'hab_offshore_marine',
    name: 'UrbanVerse Offshore Shelf & Reefs',
    locationId: 'azure_lagoon_cove',
    category: 'marine_offshore',
    center: { x: -12000, z: 0 },
    radiusM: 32000,
    biomes: ['ocean'],
    climateZone: 'marine',
    baseTemperatureC: 20,
    initialWaterAvailability: 1.0,
    initialVegetation: 0.75,
    shelterRating: 0.7,
    carryingCapacity: 18000,
    suitableSpecies: ['fish', 'tuna', 'dolphin', 'whale', 'seal', 'sea_turtle', 'octopus', 'crab', 'starfish', 'seagull'],
  },
];

export const URBANVERSE_MIGRATION_ROUTES: MigrationRouteDefinition[] = [
  {
    id: 'mig_alpine_to_evergreen',
    name: 'Frostpeak–Evergreen Seasonal Land Corridor',
    speciesIds: ['deer', 'wolf', 'bear', 'goat'],
    medium: 'land',
    fromHabitatId: 'hab_frostpeak_alpine',
    toHabitatId: 'hab_evergreen_forest',
    peakSeasons: ['autumn', 'winter'],
    waypoints: [
      { x: -11400, z: -8900 },
      { x: -9100, z: -8100 },
      { x: -6400, z: -7200 },
    ],
  },
  {
    id: 'mig_waterfowl_coast',
    name: 'Zenith Lake–Oceanview Waterfowl Flyway',
    speciesIds: ['duck', 'goose', 'heron', 'songbird', 'sparrow'],
    medium: 'air',
    fromHabitatId: 'hab_zenith_lake',
    toHabitatId: 'hab_oceanview_bay',
    peakSeasons: ['autumn', 'winter'],
    waypoints: [
      { x: -10400, z: -5350 },
      { x: -14800, z: -400 },
      { x: -19200, z: 5200 },
    ],
  },
  {
    id: 'mig_raptor_ridge',
    name: 'Westridge–Frostpeak Raptor Thermal Ridge',
    speciesIds: ['eagle', 'hawk', 'seagull'],
    medium: 'air',
    fromHabitatId: 'hab_westridge_cliffs',
    toHabitatId: 'hab_frostpeak_alpine',
    peakSeasons: ['spring', 'summer'],
    waypoints: [
      { x: -21400, z: -800 },
      { x: -16500, z: -4800 },
      { x: -11400, z: -8900 },
    ],
  },
  {
    id: 'mig_cetacean_coast',
    name: 'Southern Current Marine Pod Route',
    speciesIds: ['whale', 'dolphin', 'tuna', 'sea_turtle'],
    medium: 'water',
    fromHabitatId: 'hab_westridge_cliffs',
    toHabitatId: 'hab_silver_sands',
    peakSeasons: ['winter', 'spring', 'summer', 'autumn'],
    waypoints: [
      { x: -22200, z: 1200 },
      { x: -20600, z: 6800 },
      { x: -10200, z: 10900 },
    ],
  },
  {
    id: 'mig_herbivore_reserve',
    name: 'Redwood–Golden Plains Grazing Shift',
    speciesIds: ['elephant', 'giraffe', 'deer'],
    medium: 'land',
    fromHabitatId: 'hab_redwood_sanctuary',
    toHabitatId: 'hab_golden_plains',
    peakSeasons: ['spring', 'summer'],
    waypoints: [
      { x: -28500, z: -13500 },
      { x: -26000, z: 500 },
      { x: -23500, z: 13500 },
    ],
  },
];

export const HABITAT_BY_ID = new Map<string, WildlifeHabitatDefinition>(
  URBANVERSE_HABITATS.map((h) => [h.id, h])
);

export function evaluateSpeciesHabitatCompatibility(
  species: AnimalSpeciesDefinition,
  habitat: WildlifeHabitatDefinition,
  season: SeasonState = 'summer',
  weather: WeatherState = 'clear'
): SpeciesHabitatCompatibilityResult {
  const biomeOverlap = species.allowedBiomes.some((b) => habitat.biomes.includes(b));
  const explicitlySuitable = habitat.suitableSpecies.includes(species.id);

  if (!biomeOverlap && !explicitlySuitable) {
    return { compatible: false, suitabilityScore: 0, limitingFactor: 'biome_mismatch' };
  }

  // Marine-only animals require marine or coastal bay water habitats
  if (species.waterPreference === 'marine' && !habitat.biomes.includes('ocean') && !habitat.biomes.includes('river_lake')) {
    return { compatible: false, suitabilityScore: 0, limitingFactor: 'requires_aquatic_habitat' };
  }

  // Reptiles & cold-sensitive amphibians decrease suitability in snowy alpine winter
  if (
    (species.scientificGroup === 'reptile' || species.scientificGroup === 'amphibian') &&
    habitat.climateZone === 'alpine' &&
    season === 'winter'
  ) {
    return { compatible: false, suitabilityScore: 0.12, limitingFactor: 'alpine_winter_cold' };
  }

  let score = explicitlySuitable ? 0.85 : 0.6;
  if (habitat.initialWaterAvailability > 0.7 && species.waterPreference !== 'none') score += 0.08;
  if (weather === 'rain' && species.scientificGroup === 'amphibian') score += 0.1;
  if (season === 'spring' || season === 'summer') score += 0.05;

  return {
    compatible: true,
    suitabilityScore: Math.min(1, Number(score.toFixed(3))),
    limitingFactor: null,
  };
}

/**
 * Manages live habitat conditions, vegetation/water food availability, carrying capacities,
 * disturbance impacts, and regional seasonal migration vectors for UrbanVerse wildlife.
 */
export class HabitatEcosystemEngine {
  private readonly states = new Map<string, HabitatDynamicState>();
  private activeMigrationRoutes = 0;

  constructor() {
    for (const h of URBANVERSE_HABITATS) {
      this.states.set(h.id, {
        id: h.id,
        temperatureC: h.baseTemperatureC,
        waterAvailability: h.initialWaterAvailability,
        vegetationResource: h.initialVegetation,
        marineProductivity: h.biomes.includes('ocean') || h.biomes.includes('river_lake') ? 0.85 : 0.15,
        habitatCondition: (h.initialVegetation + h.initialWaterAvailability) * 0.5,
        disturbanceLevel: 0,
        currentPopulation: Math.round(h.carryingCapacity * 0.75),
        densityUtilization: 0.75,
      });
    }
  }

  public getHabitatState(id: string): HabitatDynamicState | undefined {
    return this.states.get(id);
  }

  public getAllHabitatStates(): HabitatDynamicState[] {
    return Array.from(this.states.values());
  }

  public setHabitatPopulationCount(id: string, count: number): void {
    const st = this.states.get(id);
    const def = HABITAT_BY_ID.get(id);
    if (!st || !def) return;
    st.currentPopulation = Math.max(0, count);
    st.densityUtilization = Number((st.currentPopulation / Math.max(1, def.carryingCapacity)).toFixed(3));
  }

  public applyDisturbance(x: number, z: number, amount = 0.08): void {
    for (const def of URBANVERSE_HABITATS) {
      if (def.category === 'marine_offshore') continue;
      if (Math.hypot(x - def.center.x, z - def.center.z) <= def.radiusM) {
        const st = this.states.get(def.id);
        if (st) {
          st.disturbanceLevel = Math.min(1, st.disturbanceLevel + amount);
        }
      }
    }
  }

  public findNearestHabitat(x: number, z: number): WildlifeHabitatDefinition {
    let best = URBANVERSE_HABITATS[0];
    let bestDistSq = Infinity;
    for (const h of URBANVERSE_HABITATS) {
      if (h.category === 'marine_offshore') continue;
      const dx = x - h.center.x;
      const dz = z - h.center.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = h;
      }
    }
    return best;
  }

  /**
   * Advances resource regeneration, weather moisture/temp modifiers, disturbance recovery,
   * and counts active seasonal migration corridors.
   */
  public stepResources(
    dt: number,
    season: SeasonState,
    weather: WeatherState,
    hourOfDay: number
  ): EcosystemSummaryMetrics {
    const isRain = weather === 'rain' || weather === 'heavy_rain' || weather === 'storm';
    const seasonVegRegen =
      season === 'spring' ? 0.012 : season === 'summer' ? 0.008 : season === 'autumn' ? 0.003 : -0.002;
    const seasonTempOffset =
      season === 'spring' ? 0 : season === 'summer' ? 6 : season === 'autumn' ? -2 : -11;
    const diurnalTempCurve = Math.sin(((hourOfDay - 9) / 24) * Math.PI * 2) * 3.5;

    for (const def of URBANVERSE_HABITATS) {
      const st = this.states.get(def.id)!;
      st.temperatureC = Number((def.baseTemperatureC + seasonTempOffset + diurnalTempCurve).toFixed(1));

      // Water balance
      const waterDelta = isRain ? 0.02 * dt : -0.0015 * dt;
      st.waterAvailability = Math.max(
        0.2,
        Math.min(1.0, st.waterAvailability + waterDelta + (def.initialWaterAvailability - st.waterAvailability) * 0.02 * dt)
      );

      // Vegetation growth vs grazing load
      const grazeLoad = Math.min(1.5, st.densityUtilization) * 0.006;
      const moistureBoost = st.waterAvailability * 0.008;
      st.vegetationResource = Math.max(
        0.22,
        Math.min(1.0, st.vegetationResource + (seasonVegRegen + moistureBoost - grazeLoad) * dt)
      );

      // Disturbance decays gradually back toward calm restored baseline
      st.disturbanceLevel = Math.max(0, st.disturbanceLevel - 0.015 * dt);

      st.habitatCondition = Number(
        Math.max(
          0.15,
          Math.min(
            1.0,
            st.vegetationResource * 0.45 + st.waterAvailability * 0.4 + (1 - st.disturbanceLevel) * 0.15
          )
        ).toFixed(3)
      );
    }

    this.activeMigrationRoutes = URBANVERSE_MIGRATION_ROUTES.filter((r) =>
      r.peakSeasons.includes(season)
    ).length;

    return this.getMetrics();
  }

  /**
   * Computes a smooth migration drift target for a species & anchor in world coordinates
   * along navigable land/air/water routes without teleportation.
   */
  public computeMigrationVectorForPoint(
    speciesId: AnimalSpeciesId,
    x: number,
    z: number,
    season: SeasonState
  ): { dx: number; dz: number; routeId: string } | null {
    for (const route of URBANVERSE_MIGRATION_ROUTES) {
      if (!route.speciesIds.includes(speciesId)) continue;
      if (!route.peakSeasons.includes(season)) continue;

      const from = HABITAT_BY_ID.get(route.fromHabitatId);
      const to = HABITAT_BY_ID.get(route.toHabitatId);
      if (!from || !to) continue;

      const distFrom = Math.hypot(x - from.center.x, z - from.center.z);
      if (distFrom > from.radiusM * 1.45) continue;

      // Pick next forward waypoint along navigable path
      let target = route.waypoints[route.waypoints.length - 1];
      for (const wp of route.waypoints) {
        if (Math.hypot(wp.x - x, wp.z - z) > 220) {
          target = wp;
          break;
        }
      }
      const vx = target.x - x;
      const vz = target.z - z;
      const len = Math.hypot(vx, vz);
      if (len < 1) return null;

      const nx = vx / len;
      const nz = vz / len;
      const stepTestX = x + nx * 12;
      const stepTestZ = z + nz * 12;

      if (route.medium === 'land' && !isPointOnIslandLand(stepTestX, stepTestZ)) {
        return null;
      }
      if (
        route.medium === 'water' &&
        !sampleWaterBodyAt(stepTestX, stepTestZ).inWater &&
        sampleBiomeAndHeight(stepTestX, stepTestZ).biome !== 'ocean'
      ) {
        return null;
      }

      return { dx: nx, dz: nz, routeId: route.id };
    }
    return null;
  }

  public getMetrics(): EcosystemSummaryMetrics {
    let sumCond = 0;
    let sumVeg = 0;
    let sumWater = 0;
    let sumCap = 0;
    for (const def of URBANVERSE_HABITATS) {
      const st = this.states.get(def.id)!;
      sumCond += st.habitatCondition;
      sumVeg += st.vegetationResource;
      sumWater += st.waterAvailability;
      sumCap += def.carryingCapacity;
    }
    const n = Math.max(1, URBANVERSE_HABITATS.length);
    return {
      habitatsCount: URBANVERSE_HABITATS.length,
      migrationRoutesCount: URBANVERSE_MIGRATION_ROUTES.length,
      activeMigrationsCount: this.activeMigrationRoutes,
      averageHabitatCondition: Number((sumCond / n).toFixed(3)),
      averageVegetationResource: Number((sumVeg / n).toFixed(3)),
      averageWaterAvailability: Number((sumWater / n).toFixed(3)),
      totalTrackedCapacity: sumCap,
    };
  }
}

export function validateSpeciesCompatibilityMatrix(): {
  speciesChecked: number;
  allHaveCompatibleHabitats: boolean;
  urbanZeroPredators: boolean;
} {
  const urbanPark = HABITAT_BY_ID.get('hab_urban_green_parks')!;
  const urbanSafeSet = new Set(['dog', 'cat', 'squirrel', 'songbird', 'seagull', 'fish']);
  const urbanZeroPredators = urbanPark.suitableSpecies.every((id) => urbanSafeSet.has(id));

  let allCompatible = true;
  for (const sp of ANIMAL_SPECIES_CATALOG) {
    const anyCompat = URBANVERSE_HABITATS.some(
      (h) => evaluateSpeciesHabitatCompatibility(sp, h, 'summer', 'clear').compatible
    );
    if (!anyCompat) allCompatible = false;
  }

  return {
    speciesChecked: ANIMAL_SPECIES_CATALOG.length,
    allHaveCompatibleHabitats: allCompatible,
    urbanZeroPredators,
  };
}
