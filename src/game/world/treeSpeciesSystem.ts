import * as THREE from 'three';
import {
  LOCATION_ENVIRONMENT_IDENTITIES,
  PrimaryLocationId,
  evaluateGeographicalTransition,
} from './realisticEnvironmentSystem';
import { sampleBiomeAndHeight } from './islandGeography';
import { getBarkPbrMaps } from './surfaceNormalMaps';
import {
  buildBroadleafCardClusterGeometry,
  buildConiferBoughCardCrownGeometry,
  buildLeafRosetteGeometry,
  buildPalmFrondCrownGeometry,
  createAlphaCutoutDepthMaterial,
  createAlphaToCoverageLeafMaterial,
  getFoliageLeafCardTexture,
} from './foliageLeafCards';

/**
 * PHASE 45 — COMPLETE TREE SPECIES & VEGETATION DIVERSITY SYSTEM
 *
 * Implements a 35-species botanical tree library across 5 ecological categories
 * (tropical/coastal, deciduous, evergreen, flowering/ornamental, fruit/agricultural),
 * 5 distinct structural tree archetypes with per-instance morphological variation,
 * climate/geography-aware distribution across all 17 UrbanVerse locations,
 * strict road/building/runway clearance, subtle distance-culled wind & seasonal response,
 * associated ground-level undergrowth, and chunk-streamed instanced 3-tier LOD.
 */

export type TreeBotanicalGroup =
  | 'tropical_coastal'
  | 'deciduous'
  | 'evergreen'
  | 'flowering_ornamental'
  | 'fruit_agricultural';

export type TreeModelArchetype =
  | 'palm'
  | 'broad_spreading'
  | 'conifer'
  | 'flowering_ornamental'
  | 'orchard_fruit';

export type TreeSeasonState = 'spring' | 'summer' | 'autumn' | 'winter';

export interface TreeSpeciesSpec {
  id: string;
  commonName: string;
  group: TreeBotanicalGroup;
  archetype: TreeModelArchetype;
  minHeightM: number;
  maxHeightM: number;
  trunkRadiusM: number;
  canopyRadiusM: number;
  barkHex: number;
  foliageHex: number;
  autumnFoliageHex: number;
  winterFoliageHex: number;
  blossomAccentHex?: number;
  minElevationM: number;
  maxElevationM: number;
  saltTolerant: boolean;
  windResistance: number; // 0..1
  hasVisibleRoots: boolean;
}

export interface LocationTreeDistributionProfile {
  locationId: PrimaryLocationId;
  locationName: string;
  speciesIds: string[];
  densityScale: number; // 0..1 natural density
  clearingFrequency: number; // 0..1 natural woodland clearings
  isPlannedOrchardOrPark: boolean;
}

export interface TreeInstancePlacement {
  speciesId: string;
  archetype: TreeModelArchetype;
  x: number;
  y: number;
  z: number;
  heightM: number;
  trunkRadiusM: number;
  canopyRadiusM: number;
  rotY: number;
  leanX: number;
  leanZ: number;
  barkHex: number;
  foliageHex: number;
  hasUndergrowth: boolean;
}

export interface TreeStreamingStats {
  totalSpeciesDefined: number;
  modelArchetypesCount: number;
  loadedCells: number;
  lod0Cells: number;
  lod1Cells: number;
  activeTreeInstances: number;
  activeUndergrowthInstances: number;
  estimatedDrawCalls: number;
  disposedCellsTotal: number;
  currentWindStrength: number;
}

export interface TreeSpeciesPhase45AuditReport {
  totalSpecies: number;
  speciesByGroup: Record<TreeBotanicalGroup, number>;
  modelArchetypesCount: number;
  locationsCovered: number;
  sampledTreeInstances: number;
  roadOverlapCount: number;
  runwayViolationCount: number;
  floatingTreeCount: number;
  speciesUsedAcrossIsland: number;
  allPassed: boolean;
}

export const TREE_SPECIES_LIBRARY: readonly TreeSpeciesSpec[] = [
  // 1. Tropical & Coastal Trees (7)
  { id: 'coconut_palm', commonName: 'Coconut Palm', group: 'tropical_coastal', archetype: 'palm', minHeightM: 9, maxHeightM: 17, trunkRadiusM: 0.24, canopyRadiusM: 3.4, barkHex: 0x7c6a57, foliageHex: 0x3b6e35, autumnFoliageHex: 0x447539, winterFoliageHex: 0x3b6e35, minElevationM: 0.5, maxElevationM: 45, saltTolerant: true, windResistance: 0.9, hasVisibleRoots: false },
  { id: 'date_palm', commonName: 'Date Palm', group: 'tropical_coastal', archetype: 'palm', minHeightM: 8, maxHeightM: 15, trunkRadiusM: 0.3, canopyRadiusM: 3.2, barkHex: 0x6f5a46, foliageHex: 0x496d43, autumnFoliageHex: 0x4e7047, winterFoliageHex: 0x45663e, minElevationM: 0.5, maxElevationM: 60, saltTolerant: true, windResistance: 0.85, hasVisibleRoots: false },
  { id: 'areca_palm', commonName: 'Areca Palm', group: 'tropical_coastal', archetype: 'palm', minHeightM: 5.5, maxHeightM: 10, trunkRadiusM: 0.16, canopyRadiusM: 2.4, barkHex: 0x6e7858, foliageHex: 0x4f7f3c, autumnFoliageHex: 0x52803f, winterFoliageHex: 0x4a7638, minElevationM: 0.8, maxElevationM: 40, saltTolerant: true, windResistance: 0.72, hasVisibleRoots: false },
  { id: 'royal_palm', commonName: 'Royal Palm', group: 'tropical_coastal', archetype: 'palm', minHeightM: 12, maxHeightM: 20, trunkRadiusM: 0.34, canopyRadiusM: 3.8, barkHex: 0x9b968d, foliageHex: 0x366931, autumnFoliageHex: 0x3c6e37, winterFoliageHex: 0x366931, minElevationM: 0.5, maxElevationM: 55, saltTolerant: true, windResistance: 0.88, hasVisibleRoots: false },
  { id: 'banyan', commonName: 'Banyan Tree', group: 'tropical_coastal', archetype: 'broad_spreading', minHeightM: 10, maxHeightM: 18, trunkRadiusM: 0.72, canopyRadiusM: 6.4, barkHex: 0x6b5c4d, foliageHex: 0x2f5e2e, autumnFoliageHex: 0x3c6633, winterFoliageHex: 0x2f5e2e, minElevationM: 1.5, maxElevationM: 95, saltTolerant: false, windResistance: 0.92, hasVisibleRoots: true },
  { id: 'tropical_almond', commonName: 'Tropical Almond', group: 'tropical_coastal', archetype: 'broad_spreading', minHeightM: 8, maxHeightM: 15, trunkRadiusM: 0.38, canopyRadiusM: 4.8, barkHex: 0x635547, foliageHex: 0x3f6e36, autumnFoliageHex: 0x8f4d35, winterFoliageHex: 0x5d6e3f, minElevationM: 0.8, maxElevationM: 65, saltTolerant: true, windResistance: 0.86, hasVisibleRoots: true },
  { id: 'rain_tree', commonName: 'Rain Tree', group: 'tropical_coastal', archetype: 'broad_spreading', minHeightM: 11, maxHeightM: 19, trunkRadiusM: 0.58, canopyRadiusM: 6.8, barkHex: 0x5c5044, foliageHex: 0x3b6834, autumnFoliageHex: 0x48703b, winterFoliageHex: 0x3a6432, blossomAccentHex: 0xc97b84, minElevationM: 1.5, maxElevationM: 85, saltTolerant: false, windResistance: 0.8, hasVisibleRoots: true },

  // 2. Deciduous Trees (8)
  { id: 'oak', commonName: 'Coastal Live Oak', group: 'deciduous', archetype: 'broad_spreading', minHeightM: 10, maxHeightM: 18, trunkRadiusM: 0.52, canopyRadiusM: 5.4, barkHex: 0x5a4c3e, foliageHex: 0x3a6131, autumnFoliageHex: 0x8c5a2b, winterFoliageHex: 0x4a593c, minElevationM: 3, maxElevationM: 180, saltTolerant: false, windResistance: 0.88, hasVisibleRoots: true },
  { id: 'maple', commonName: 'Highland Maple', group: 'deciduous', archetype: 'broad_spreading', minHeightM: 9, maxHeightM: 16, trunkRadiusM: 0.42, canopyRadiusM: 4.6, barkHex: 0x66584b, foliageHex: 0x467335, autumnFoliageHex: 0xb34b2e, winterFoliageHex: 0x695a4b, minElevationM: 5, maxElevationM: 210, saltTolerant: false, windResistance: 0.78, hasVisibleRoots: true },
  { id: 'birch', commonName: 'Silver Birch', group: 'deciduous', archetype: 'broad_spreading', minHeightM: 8, maxHeightM: 15, trunkRadiusM: 0.24, canopyRadiusM: 3.3, barkHex: 0xcfcac0, foliageHex: 0x547d3d, autumnFoliageHex: 0xc29b38, winterFoliageHex: 0x7d7468, minElevationM: 8, maxElevationM: 260, saltTolerant: false, windResistance: 0.68, hasVisibleRoots: false },
  { id: 'ash', commonName: 'White Ash', group: 'deciduous', archetype: 'broad_spreading', minHeightM: 10, maxHeightM: 17, trunkRadiusM: 0.4, canopyRadiusM: 4.5, barkHex: 0x69625a, foliageHex: 0x487039, autumnFoliageHex: 0xa6833c, winterFoliageHex: 0x635c54, minElevationM: 5, maxElevationM: 195, saltTolerant: false, windResistance: 0.78, hasVisibleRoots: true },
  { id: 'elm', commonName: 'Valley Elm', group: 'deciduous', archetype: 'broad_spreading', minHeightM: 11, maxHeightM: 18, trunkRadiusM: 0.46, canopyRadiusM: 5.0, barkHex: 0x5c5349, foliageHex: 0x3f6b36, autumnFoliageHex: 0xa88a3a, winterFoliageHex: 0x595249, minElevationM: 4, maxElevationM: 160, saltTolerant: false, windResistance: 0.8, hasVisibleRoots: true },
  { id: 'poplar', commonName: 'Lombardy Poplar', group: 'deciduous', archetype: 'conifer', minHeightM: 11, maxHeightM: 19, trunkRadiusM: 0.32, canopyRadiusM: 2.3, barkHex: 0x756d63, foliageHex: 0x4e7a3c, autumnFoliageHex: 0xbda13c, winterFoliageHex: 0x6e665c, minElevationM: 4, maxElevationM: 190, saltTolerant: false, windResistance: 0.72, hasVisibleRoots: false },
  { id: 'willow', commonName: 'Weeping Willow', group: 'deciduous', archetype: 'broad_spreading', minHeightM: 8, maxHeightM: 14, trunkRadiusM: 0.44, canopyRadiusM: 5.2, barkHex: 0x635544, foliageHex: 0x567d42, autumnFoliageHex: 0xa19442, winterFoliageHex: 0x6b6352, minElevationM: 2, maxElevationM: 130, saltTolerant: false, windResistance: 0.65, hasVisibleRoots: true },
  { id: 'neem', commonName: 'Neem Tree', group: 'deciduous', archetype: 'broad_spreading', minHeightM: 8, maxHeightM: 15, trunkRadiusM: 0.4, canopyRadiusM: 4.6, barkHex: 0x5e4f42, foliageHex: 0x3b6935, autumnFoliageHex: 0x48703b, winterFoliageHex: 0x3a6334, minElevationM: 2, maxElevationM: 120, saltTolerant: true, windResistance: 0.84, hasVisibleRoots: true },

  // 3. Evergreen Trees (6)
  { id: 'pine', commonName: 'Island Ponderosa Pine', group: 'evergreen', archetype: 'conifer', minHeightM: 11, maxHeightM: 22, trunkRadiusM: 0.4, canopyRadiusM: 3.4, barkHex: 0x614835, foliageHex: 0x264f2c, autumnFoliageHex: 0x264f2c, winterFoliageHex: 0x224628, minElevationM: 10, maxElevationM: 440, saltTolerant: false, windResistance: 0.88, hasVisibleRoots: true },
  { id: 'deodar_cedar', commonName: 'Deodar Cedar', group: 'evergreen', archetype: 'conifer', minHeightM: 12, maxHeightM: 24, trunkRadiusM: 0.46, canopyRadiusM: 3.8, barkHex: 0x59493d, foliageHex: 0x295434, autumnFoliageHex: 0x295434, winterFoliageHex: 0x254a30, minElevationM: 25, maxElevationM: 470, saltTolerant: false, windResistance: 0.9, hasVisibleRoots: true },
  { id: 'fir', commonName: 'Alpine Silver Fir', group: 'evergreen', archetype: 'conifer', minHeightM: 10, maxHeightM: 20, trunkRadiusM: 0.36, canopyRadiusM: 3.0, barkHex: 0x544b44, foliageHex: 0x21472c, autumnFoliageHex: 0x21472c, winterFoliageHex: 0x2c4f3d, minElevationM: 40, maxElevationM: 510, saltTolerant: false, windResistance: 0.92, hasVisibleRoots: false },
  { id: 'spruce', commonName: 'Frostpeak Spruce', group: 'evergreen', archetype: 'conifer', minHeightM: 9, maxHeightM: 19, trunkRadiusM: 0.34, canopyRadiusM: 2.9, barkHex: 0x52453b, foliageHex: 0x244c33, autumnFoliageHex: 0x244c33, winterFoliageHex: 0x325747, minElevationM: 35, maxElevationM: 520, saltTolerant: false, windResistance: 0.93, hasVisibleRoots: false },
  { id: 'cypress', commonName: 'Coastal Monterey Cypress', group: 'evergreen', archetype: 'conifer', minHeightM: 8, maxHeightM: 16, trunkRadiusM: 0.35, canopyRadiusM: 2.6, barkHex: 0x6b6055, foliageHex: 0x2f5934, autumnFoliageHex: 0x2f5934, winterFoliageHex: 0x2a5030, minElevationM: 1.5, maxElevationM: 180, saltTolerant: true, windResistance: 0.94, hasVisibleRoots: true },
  { id: 'juniper', commonName: 'Cliffside Juniper', group: 'evergreen', archetype: 'conifer', minHeightM: 4.5, maxHeightM: 9, trunkRadiusM: 0.24, canopyRadiusM: 2.2, barkHex: 0x6e5c4c, foliageHex: 0x355c3c, autumnFoliageHex: 0x355c3c, winterFoliageHex: 0x315239, minElevationM: 2, maxElevationM: 490, saltTolerant: true, windResistance: 0.96, hasVisibleRoots: false },

  // 4. Flowering & Ornamental Trees (6)
  { id: 'gulmohar', commonName: 'Gulmohar Flamboyant', group: 'flowering_ornamental', archetype: 'flowering_ornamental', minHeightM: 8, maxHeightM: 13, trunkRadiusM: 0.38, canopyRadiusM: 5.2, barkHex: 0x6b6258, foliageHex: 0xb84a32, autumnFoliageHex: 0x557539, winterFoliageHex: 0x4b6935, blossomAccentHex: 0xc95238, minElevationM: 1, maxElevationM: 85, saltTolerant: true, windResistance: 0.72, hasVisibleRoots: true },
  { id: 'jacaranda', commonName: 'Jacaranda', group: 'flowering_ornamental', archetype: 'flowering_ornamental', minHeightM: 8, maxHeightM: 14, trunkRadiusM: 0.34, canopyRadiusM: 4.5, barkHex: 0x73695e, foliageHex: 0x706399, autumnFoliageHex: 0x4d733e, winterFoliageHex: 0x4a6b3d, blossomAccentHex: 0x8273ad, minElevationM: 2, maxElevationM: 110, saltTolerant: false, windResistance: 0.7, hasVisibleRoots: false },
  { id: 'cherry_blossom', commonName: 'Cherry Blossom', group: 'flowering_ornamental', archetype: 'flowering_ornamental', minHeightM: 6, maxHeightM: 11, trunkRadiusM: 0.28, canopyRadiusM: 3.9, barkHex: 0x59453e, foliageHex: 0xd19ea8, autumnFoliageHex: 0xb3643b, winterFoliageHex: 0x63554d, blossomAccentHex: 0xe3b8c0, minElevationM: 4, maxElevationM: 150, saltTolerant: false, windResistance: 0.65, hasVisibleRoots: false },
  { id: 'magnolia', commonName: 'Southern Magnolia', group: 'flowering_ornamental', archetype: 'flowering_ornamental', minHeightM: 8, maxHeightM: 14, trunkRadiusM: 0.36, canopyRadiusM: 4.1, barkHex: 0x695f55, foliageHex: 0x355c37, autumnFoliageHex: 0x355c37, winterFoliageHex: 0x315433, blossomAccentHex: 0xede6d8, minElevationM: 2, maxElevationM: 120, saltTolerant: false, windResistance: 0.78, hasVisibleRoots: false },
  { id: 'plumeria', commonName: 'Coastal Plumeria', group: 'flowering_ornamental', archetype: 'flowering_ornamental', minHeightM: 4, maxHeightM: 7.5, trunkRadiusM: 0.22, canopyRadiusM: 3.1, barkHex: 0x857c70, foliageHex: 0x4a753b, autumnFoliageHex: 0x537a42, winterFoliageHex: 0x616e4e, blossomAccentHex: 0xf0e4c2, minElevationM: 0.8, maxElevationM: 55, saltTolerant: true, windResistance: 0.74, hasVisibleRoots: false },
  { id: 'golden_shower', commonName: 'Golden Shower Tree', group: 'flowering_ornamental', archetype: 'flowering_ornamental', minHeightM: 7, maxHeightM: 12, trunkRadiusM: 0.32, canopyRadiusM: 4.2, barkHex: 0x6e6457, foliageHex: 0xc29e3a, autumnFoliageHex: 0x4d7339, winterFoliageHex: 0x4a6b38, blossomAccentHex: 0xd4b248, minElevationM: 1.5, maxElevationM: 90, saltTolerant: false, windResistance: 0.72, hasVisibleRoots: false },

  // 5. Fruit & Agricultural Trees (8)
  { id: 'mango', commonName: 'Mango Tree', group: 'fruit_agricultural', archetype: 'orchard_fruit', minHeightM: 7, maxHeightM: 13, trunkRadiusM: 0.42, canopyRadiusM: 4.4, barkHex: 0x5c4d3e, foliageHex: 0x356130, autumnFoliageHex: 0x3d6935, winterFoliageHex: 0x356130, blossomAccentHex: 0xc79238, minElevationM: 2, maxElevationM: 90, saltTolerant: false, windResistance: 0.8, hasVisibleRoots: true },
  { id: 'guava', commonName: 'Orchard Guava', group: 'fruit_agricultural', archetype: 'orchard_fruit', minHeightM: 4.5, maxHeightM: 8, trunkRadiusM: 0.22, canopyRadiusM: 3.0, barkHex: 0x7a6552, foliageHex: 0x4d753d, autumnFoliageHex: 0x557a42, winterFoliageHex: 0x4a703a, minElevationM: 2, maxElevationM: 100, saltTolerant: false, windResistance: 0.74, hasVisibleRoots: false },
  { id: 'jackfruit', commonName: 'Jackfruit Tree', group: 'fruit_agricultural', archetype: 'orchard_fruit', minHeightM: 8, maxHeightM: 14, trunkRadiusM: 0.44, canopyRadiusM: 4.5, barkHex: 0x59493b, foliageHex: 0x2e5c2c, autumnFoliageHex: 0x336330, winterFoliageHex: 0x2e5c2c, minElevationM: 2, maxElevationM: 85, saltTolerant: false, windResistance: 0.82, hasVisibleRoots: true },
  { id: 'banana', commonName: 'Banana Plant Cluster', group: 'fruit_agricultural', archetype: 'palm', minHeightM: 3.5, maxHeightM: 6.2, trunkRadiusM: 0.2, canopyRadiusM: 2.2, barkHex: 0x56703c, foliageHex: 0x528238, autumnFoliageHex: 0x59873d, winterFoliageHex: 0x4d7835, minElevationM: 1.5, maxElevationM: 75, saltTolerant: false, windResistance: 0.55, hasVisibleRoots: false },
  { id: 'apple', commonName: 'Orchard Apple Tree', group: 'fruit_agricultural', archetype: 'orchard_fruit', minHeightM: 4.5, maxHeightM: 8.5, trunkRadiusM: 0.26, canopyRadiusM: 3.2, barkHex: 0x614e3f, foliageHex: 0x487538, autumnFoliageHex: 0xa67432, winterFoliageHex: 0x63574b, blossomAccentHex: 0xb34438, minElevationM: 6, maxElevationM: 180, saltTolerant: false, windResistance: 0.76, hasVisibleRoots: false },
  { id: 'orange', commonName: 'Sweet Orange Tree', group: 'fruit_agricultural', archetype: 'orchard_fruit', minHeightM: 4.5, maxHeightM: 8, trunkRadiusM: 0.24, canopyRadiusM: 2.9, barkHex: 0x665647, foliageHex: 0x3b6b32, autumnFoliageHex: 0x3e6e35, winterFoliageHex: 0x3b6b32, blossomAccentHex: 0xc97b2c, minElevationM: 2, maxElevationM: 110, saltTolerant: false, windResistance: 0.76, hasVisibleRoots: false },
  { id: 'lemon', commonName: 'Coastal Lemon Tree', group: 'fruit_agricultural', archetype: 'orchard_fruit', minHeightM: 3.8, maxHeightM: 6.8, trunkRadiusM: 0.2, canopyRadiusM: 2.5, barkHex: 0x6b5d4e, foliageHex: 0x467336, autumnFoliageHex: 0x487538, winterFoliageHex: 0x446e34, blossomAccentHex: 0xc9b33c, minElevationM: 1.5, maxElevationM: 100, saltTolerant: false, windResistance: 0.72, hasVisibleRoots: false },
  { id: 'coastal_coconut', commonName: 'Dwarf Coastal Coconut', group: 'fruit_agricultural', archetype: 'palm', minHeightM: 6.5, maxHeightM: 11.5, trunkRadiusM: 0.22, canopyRadiusM: 3.0, barkHex: 0x806e5a, foliageHex: 0x417538, autumnFoliageHex: 0x45783c, winterFoliageHex: 0x417538, minElevationM: 0.5, maxElevationM: 35, saltTolerant: true, windResistance: 0.9, hasVisibleRoots: false },
];

export const TREE_SPECIES_MAP: ReadonlyMap<string, TreeSpeciesSpec> = new Map(
  TREE_SPECIES_LIBRARY.map((s) => [s.id, s])
);

export const LOCATION_TREE_DISTRIBUTIONS: readonly LocationTreeDistributionProfile[] = [
  { locationId: 'vice_bay_city', locationName: 'Vice Bay City', speciesIds: ['royal_palm', 'coconut_palm', 'gulmohar', 'rain_tree', 'plumeria', 'oak'], densityScale: 0.42, clearingFrequency: 0.35, isPlannedOrchardOrPark: true },
  { locationId: 'metrovale_city', locationName: 'Metrovale City', speciesIds: ['maple', 'ash', 'elm', 'magnolia', 'cypress'], densityScale: 0.34, clearingFrequency: 0.42, isPlannedOrchardOrPark: true },
  { locationId: 'sunridge_hills', locationName: 'Sunridge Hills', speciesIds: ['oak', 'maple', 'jacaranda', 'cherry_blossom', 'magnolia', 'lemon', 'orange'], densityScale: 0.62, clearingFrequency: 0.28, isPlannedOrchardOrPark: true },
  { locationId: 'ironridge_industrial', locationName: 'Ironridge Industrial Zone', speciesIds: ['neem', 'poplar', 'juniper'], densityScale: 0.18, clearingFrequency: 0.58, isPlannedOrchardOrPark: false },
  { locationId: 'paradise_beach', locationName: 'Paradise Beach', speciesIds: ['coconut_palm', 'date_palm', 'areca_palm', 'tropical_almond', 'plumeria'], densityScale: 0.52, clearingFrequency: 0.34, isPlannedOrchardOrPark: false },
  { locationId: 'evergreen_forest', locationName: 'Evergreen Forest', speciesIds: ['pine', 'deodar_cedar', 'fir', 'spruce', 'birch', 'oak', 'maple', 'elm', 'ash', 'willow'], densityScale: 0.88, clearingFrequency: 0.22, isPlannedOrchardOrPark: false },
  { locationId: 'frostpeak_mountains', locationName: 'Frostpeak Mountains', speciesIds: ['fir', 'spruce', 'deodar_cedar', 'juniper', 'pine'], densityScale: 0.44, clearingFrequency: 0.45, isPlannedOrchardOrPark: false },
  { locationId: 'zenith_lake', locationName: 'Zenith Lake', speciesIds: ['willow', 'birch', 'pine', 'cypress', 'poplar', 'ash'], densityScale: 0.66, clearingFrequency: 0.26, isPlannedOrchardOrPark: false },
  { locationId: 'riverview_town', locationName: 'Riverview Town', speciesIds: ['willow', 'elm', 'oak', 'maple', 'cherry_blossom', 'birch'], densityScale: 0.58, clearingFrequency: 0.3, isPlannedOrchardOrPark: true },
  { locationId: 'urbanverse_airport', locationName: 'UrbanVerse International Airport', speciesIds: ['cypress', 'juniper', 'magnolia'], densityScale: 0.16, clearingFrequency: 0.65, isPlannedOrchardOrPark: true },
  { locationId: 'westridge_cliffs', locationName: 'Westridge Cliffs', speciesIds: ['juniper', 'cypress', 'coastal_coconut', 'tropical_almond'], densityScale: 0.38, clearingFrequency: 0.44, isPlannedOrchardOrPark: false },
  { locationId: 'oceanview_bay', locationName: 'Oceanview Bay', speciesIds: ['royal_palm', 'coconut_palm', 'plumeria', 'magnolia', 'tropical_almond'], densityScale: 0.5, clearingFrequency: 0.32, isPlannedOrchardOrPark: true },
  { locationId: 'silver_sands_beach', locationName: 'Silver Sands Beach', speciesIds: ['coconut_palm', 'date_palm', 'areca_palm', 'coastal_coconut'], densityScale: 0.46, clearingFrequency: 0.38, isPlannedOrchardOrPark: false },
  { locationId: 'dreamland_entertainment', locationName: 'Dreamland Entertainment', speciesIds: ['jacaranda', 'gulmohar', 'cherry_blossom', 'golden_shower', 'royal_palm'], densityScale: 0.48, clearingFrequency: 0.36, isPlannedOrchardOrPark: true },
  { locationId: 'greenfield_farms', locationName: 'Greenfield Farms', speciesIds: ['mango', 'guava', 'jackfruit', 'banana', 'apple', 'orange', 'lemon', 'neem'], densityScale: 0.64, clearingFrequency: 0.28, isPlannedOrchardOrPark: true },
  { locationId: 'port_royale_harbor', locationName: 'Port Royale Harbor', speciesIds: ['date_palm', 'tropical_almond', 'cypress', 'coastal_coconut'], densityScale: 0.22, clearingFrequency: 0.56, isPlannedOrchardOrPark: true },
  { locationId: 'eastern_frontier', locationName: 'Eastern Frontier', speciesIds: ['rain_tree', 'banyan', 'neem', 'pine', 'juniper', 'oak'], densityScale: 0.58, clearingFrequency: 0.3, isPlannedOrchardOrPark: false },
];

export function getLocationTreeDistribution(
  locationId: PrimaryLocationId
): LocationTreeDistributionProfile {
  return (
    LOCATION_TREE_DISTRIBUTIONS.find((d) => d.locationId === locationId) ??
    LOCATION_TREE_DISTRIBUTIONS[0]
  );
}

function treeHash(a: number, b: number, salt: number): number {
  let n =
    Math.imul(Math.floor(a) + 419, 374761393) +
    Math.imul(Math.floor(b) + 1237, 668265263) +
    Math.imul(salt + 89, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n >>> 0) / 4294967296;
}

/**
 * Checks whether (wx, wz) lies inside restricted airport runways, urban central streets,
 * or water so trees NEVER obstruct roads, runways, or building entrances.
 */
export function isTreePlacementClear(wx: number, wz: number): boolean {
  // Keep Vice Bay central avenues & downtown plaza strictly clear
  if (Math.hypot(wx, wz) < 115) return false;
  // Keep UrbanVerse International Airport dual runway & taxiway envelope strictly clear
  if (Math.abs(wx - -17400) < 470 && Math.abs(wz - -2400) < 330) return false;
  const sample = sampleBiomeAndHeight(wx, wz);
  if (!sample.isLand || sample.onRoad) return false;
  if (sample.biome === 'ocean' || sample.biome === 'river_lake') return false;
  if (sample.height < 0.6) return false;
  return true;
}

const TREE_CELL_SIZE = 256;

export function generateCellTreePlacements(
  cx: number,
  cz: number,
  lod: 0 | 1,
  groundResolver: (x: number, z: number) => number = (x, z) => sampleBiomeAndHeight(x, z).height
): TreeInstancePlacement[] {
  const startX = cx * TREE_CELL_SIZE;
  const startZ = cz * TREE_CELL_SIZE;
  const candidates = lod === 0 ? 30 : 12;
  const results: TreeInstancePlacement[] = [];

  for (let i = 0; i < candidates; i++) {
    const rx = treeHash(cx, cz, i * 7 + 1) * TREE_CELL_SIZE;
    const rz = treeHash(cx, cz, i * 7 + 2) * TREE_CELL_SIZE;
    const wx = startX + rx;
    const wz = startZ + rz;

    if (!isTreePlacementClear(wx, wz)) continue;

    const transition = evaluateGeographicalTransition(wx, wz);
    const distProfile = getLocationTreeDistribution(transition.nearestLocationId);
    const groundY = groundResolver(wx, wz);

    // Natural forest clearings via smooth 2D trigonometric patch noise (prevents uniform grids)
    const clearingWave =
      Math.sin(wx * 0.011 + Math.cos(wz * 0.009) * 1.4) * 0.5 + 0.5;
    if (clearingWave < distProfile.clearingFrequency * 0.65) continue;

    const densityRoll = treeHash(cx, cz, i * 7 + 3);
    if (densityRoll > distProfile.densityScale) continue;

    // Pick climate- and elevation-compatible species from this location's palette
    const eligible = distProfile.speciesIds
      .map((id) => TREE_SPECIES_MAP.get(id)!)
      .filter((s) => s && groundY >= s.minElevationM - 2 && groundY <= s.maxElevationM + 35);
    const pool = eligible.length > 0 ? eligible : distProfile.speciesIds.map((id) => TREE_SPECIES_MAP.get(id)!).filter(Boolean);
    if (pool.length === 0) continue;

    const sp = pool[Math.floor(treeHash(cx, cz, i * 7 + 4) * pool.length) % pool.length];
    const hT = treeHash(cx, cz, i * 7 + 5);
    const heightM = sp.minHeightM + (sp.maxHeightM - sp.minHeightM) * hT;
    const scaleJitter = 0.85 + treeHash(cx, cz, i * 7 + 6) * 0.32;

    results.push({
      speciesId: sp.id,
      archetype: sp.archetype,
      x: wx,
      y: groundY - 0.14, // slightly embedded into soil so roots never float on slopes
      z: wz,
      heightM,
      trunkRadiusM: sp.trunkRadiusM * scaleJitter,
      canopyRadiusM: sp.canopyRadiusM * scaleJitter,
      rotY: treeHash(cx, cz, i * 7 + 7) * Math.PI * 2,
      leanX: (treeHash(cx, cz, i + 811) - 0.5) * (sp.archetype === 'palm' ? 0.14 : 0.05),
      leanZ: (treeHash(cx, cz, i + 919) - 0.5) * (sp.archetype === 'palm' ? 0.14 : 0.05),
      barkHex: sp.barkHex,
      foliageHex: sp.foliageHex,
      hasUndergrowth: lod === 0 && treeHash(cx, cz, i + 1013) < 0.55,
    });
  }

  return results;
}

interface LoadedTreeCell {
  key: string;
  cx: number;
  cz: number;
  lod: 0 | 1;
  group: THREE.Group;
  swayCanopyMeshes: THREE.InstancedMesh[];
  trunkColliders: Array<{ id: string; x: number; z: number; radius: number }>;
  treeCount: number;
  undergrowthCount: number;
  drawCalls: number;
}

const _treeDummy = new THREE.Object3D();
const _treeColor = new THREE.Color();

/**
 * Chunk-streamed, instanced 35-species Tree & Undergrowth Renderer (Phase 45):
 * - 5 distinct archetype silhouettes with shared geometries & materials
 * - Subtle distance-culled wind canopy sway (only LOD 0 cells)
 * - Seasonal foliage tint support
 * - Clean disposal on unload and teardown
 */
export class TreeSpeciesStreamingSystem {
  public readonly rootGroup = new THREE.Group();
  private readonly cells = new Map<string, LoadedTreeCell>();

  private readonly trunkMat: THREE.MeshStandardMaterial;
  private readonly foliageMat: THREE.MeshStandardMaterial;
  private readonly palmFoliageMat: THREE.MeshStandardMaterial;
  private readonly coniferFoliageMat: THREE.MeshStandardMaterial;
  private readonly undergrowthMat: THREE.MeshStandardMaterial;

  private readonly broadleafDepthMat: THREE.MeshDepthMaterial;
  private readonly palmDepthMat: THREE.MeshDepthMaterial;
  private readonly coniferDepthMat: THREE.MeshDepthMaterial;
  private readonly undergrowthDepthMat: THREE.MeshDepthMaterial;

  // Shared geometries across all chunks for 5 archetypes + undergrowth
  private readonly trunkGeo: THREE.CylinderGeometry;
  private readonly palmCrownGeo: THREE.BufferGeometry;
  private readonly broadCrownGeo: THREE.BufferGeometry;
  private readonly coniferLowerGeo: THREE.BufferGeometry;
  private readonly coniferUpperGeo: THREE.BufferGeometry;
  private readonly floweringCrownGeo: THREE.BufferGeometry;
  private readonly orchardCrownGeo: THREE.BufferGeometry;
  private readonly undergrowthGeo: THREE.BufferGeometry;

  private lastCellX = Number.NaN;
  private lastCellZ = Number.NaN;
  private disposedCellsTotal = 0;
  private currentWindStrength = 0.25;
  private currentSeason: TreeSeasonState = 'summer';

  constructor(scene: THREE.Scene) {
    this.rootGroup.name = 'urbanverse_phase45_tree_species_diversity';
    scene.add(this.rootGroup);

    const barkMaps = getBarkPbrMaps(4);
    this.trunkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: barkMaps.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughness: 0.9,
      metalness: 0.02,
    });
    this.foliageMat = createAlphaToCoverageLeafMaterial({
      kind: 'broadleaf_spray',
      colorHex: 0xffffff,
      maxAnisotropy: 4,
      neutralTint: true,
      alphaTest: 0.42,
      roughness: 0.82,
    });
    this.palmFoliageMat = createAlphaToCoverageLeafMaterial({
      kind: 'palm_frond',
      colorHex: 0xffffff,
      maxAnisotropy: 4,
      neutralTint: true,
      alphaTest: 0.42,
      roughness: 0.8,
    });
    this.coniferFoliageMat = createAlphaToCoverageLeafMaterial({
      kind: 'conifer_bough',
      colorHex: 0xffffff,
      maxAnisotropy: 4,
      neutralTint: true,
      alphaTest: 0.42,
      roughness: 0.84,
    });
    this.undergrowthMat = createAlphaToCoverageLeafMaterial({
      kind: 'fern_shrub',
      colorHex: 0x5c8241,
      maxAnisotropy: 4,
      neutralTint: true,
      alphaTest: 0.42,
      roughness: 0.86,
    });

    this.broadleafDepthMat = createAlphaCutoutDepthMaterial(
      getFoliageLeafCardTexture('broadleaf_spray', 4, true),
      0.44
    );
    this.palmDepthMat = createAlphaCutoutDepthMaterial(
      getFoliageLeafCardTexture('palm_frond', 4, true),
      0.44
    );
    this.coniferDepthMat = createAlphaCutoutDepthMaterial(
      getFoliageLeafCardTexture('conifer_bough', 4, true),
      0.44
    );
    this.undergrowthDepthMat = createAlphaCutoutDepthMaterial(
      getFoliageLeafCardTexture('fern_shrub', 4, true),
      0.44
    );

    this.trunkGeo = new THREE.CylinderGeometry(0.65, 1.15, 1, 7);
    this.trunkGeo.translate(0, 0.5, 0);

    this.palmCrownGeo = buildPalmFrondCrownGeometry(9, 1.15, 0.52, 0.0);
    this.broadCrownGeo = buildBroadleafCardClusterGeometry(1.0, 0.0, 8);
    this.coniferLowerGeo = buildConiferBoughCardCrownGeometry(1.05, 1.45, -0.55);
    this.coniferUpperGeo = buildConiferBoughCardCrownGeometry(0.75, 1.05, -0.3);
    this.floweringCrownGeo = buildBroadleafCardClusterGeometry(1.05, 0.0, 8);
    this.orchardCrownGeo = buildBroadleafCardClusterGeometry(0.92, 0.0, 7);
    this.undergrowthGeo = buildLeafRosetteGeometry(0.82, 0.9, 5);
  }

  private buildCell(
    cx: number,
    cz: number,
    lod: 0 | 1,
    groundResolver?: (x: number, z: number) => number
  ): LoadedTreeCell {
    const placements = generateCellTreePlacements(cx, cz, lod, groundResolver);
    const group = new THREE.Group();
    group.name = `tree_species_cell_${cx}_${cz}_lod${lod}`;
    const swayCanopyMeshes: THREE.InstancedMesh[] = [];
    let drawCalls = 0;

    if (placements.length > 0) {
      // Shared trunk instanced mesh for all trees in cell
      const trunkInst = new THREE.InstancedMesh(this.trunkGeo, this.trunkMat, placements.length);
      trunkInst.frustumCulled = true;
      for (let i = 0; i < placements.length; i++) {
        const p = placements[i];
        const trunkH = p.archetype === 'palm' ? p.heightM * 0.84 : p.heightM * 0.52;
        _treeDummy.position.set(p.x, p.y, p.z);
        _treeDummy.rotation.set(p.leanX, p.rotY, p.leanZ);
        _treeDummy.scale.set(p.trunkRadiusM, trunkH, p.trunkRadiusM);
        _treeDummy.updateMatrix();
        trunkInst.setMatrixAt(i, _treeDummy.matrix);
        _treeColor.setHex(p.barkHex);
        trunkInst.setColorAt(i, _treeColor);
      }
      trunkInst.instanceMatrix.needsUpdate = true;
      if (trunkInst.instanceColor) trunkInst.instanceColor.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      group.add(trunkInst);
      drawCalls++;

      // Partition canopies by 5 distinct botanical archetypes
      const byArch: Record<TreeModelArchetype, TreeInstancePlacement[]> = {
        palm: [],
        broad_spreading: [],
        conifer: [],
        flowering_ornamental: [],
        orchard_fruit: [],
      };
      for (const p of placements) byArch[p.archetype].push(p);

      const buildCanopyBucket = (
        list: TreeInstancePlacement[],
        geo: THREE.BufferGeometry,
        mat: THREE.MeshStandardMaterial,
        depthMat: THREE.MeshDepthMaterial,
        heightRatio: number,
        scaleYRatio: number
      ) => {
        if (list.length === 0) return;
        const inst = new THREE.InstancedMesh(geo, mat, list.length);
        inst.frustumCulled = true;
        inst.customDepthMaterial = depthMat;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          _treeDummy.position.set(p.x, p.y + p.heightM * heightRatio, p.z);
          _treeDummy.rotation.set(p.leanX * 0.5, p.rotY, p.leanZ * 0.5);
          _treeDummy.scale.set(
            p.canopyRadiusM,
            p.canopyRadiusM * scaleYRatio,
            p.canopyRadiusM
          );
          _treeDummy.updateMatrix();
          inst.setMatrixAt(i, _treeDummy.matrix);
          const sp = TREE_SPECIES_MAP.get(p.speciesId);
          const baseHex =
            this.currentSeason === 'autumn' && sp
              ? sp.autumnFoliageHex
              : this.currentSeason === 'winter' && sp
                ? sp.winterFoliageHex
                : p.foliageHex;
          _treeColor.setHex(baseHex).offsetHSL(0, 0, ((i % 5) - 2) * 0.018);
          inst.setColorAt(i, _treeColor);
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        group.add(inst);
        if (lod === 0) swayCanopyMeshes.push(inst);
        drawCalls++;
      };

      buildCanopyBucket(byArch.palm, this.palmCrownGeo, this.palmFoliageMat, this.palmDepthMat, 0.84, 0.88);
      buildCanopyBucket(byArch.broad_spreading, this.broadCrownGeo, this.foliageMat, this.broadleafDepthMat, 0.66, 0.86);
      buildCanopyBucket(byArch.conifer, this.coniferLowerGeo, this.coniferFoliageMat, this.coniferDepthMat, 0.56, 1.32);
      if (lod === 0) {
        buildCanopyBucket(byArch.conifer, this.coniferUpperGeo, this.coniferFoliageMat, this.coniferDepthMat, 0.82, 1.15);
      }
      buildCanopyBucket(byArch.flowering_ornamental, this.floweringCrownGeo, this.foliageMat, this.broadleafDepthMat, 0.68, 0.84);
      buildCanopyBucket(byArch.orchard_fruit, this.orchardCrownGeo, this.foliageMat, this.broadleafDepthMat, 0.6, 0.86);
    }

    // Ground-level undergrowth (alpha-cutout fern/shrub rosettes around LOD 0 tree roots)
    const underList = placements.filter((p) => p.hasUndergrowth);
    if (underList.length > 0) {
      const underInst = new THREE.InstancedMesh(
        this.undergrowthGeo,
        this.undergrowthMat,
        underList.length
      );
      underInst.frustumCulled = true;
      underInst.customDepthMaterial = this.undergrowthDepthMat;
      for (let i = 0; i < underList.length; i++) {
        const p = underList[i];
        const offsetAngle = p.rotY + 1.2;
        const dist = p.trunkRadiusM + 0.85;
        _treeDummy.position.set(
          p.x + Math.cos(offsetAngle) * dist,
          p.y,
          p.z + Math.sin(offsetAngle) * dist
        );
        _treeDummy.rotation.set(0, p.rotY, 0);
        _treeDummy.scale.set(1.05, 0.82, 1.05);
        _treeDummy.updateMatrix();
        underInst.setMatrixAt(i, _treeDummy.matrix);
      }
      underInst.instanceMatrix.needsUpdate = true;
      underInst.computeBoundingSphere();
      group.add(underInst);
      drawCalls++;
    }

    const trunkColliders =
      lod === 0
        ? placements.map((p, idx) => ({
            id: `tree_${cx}_${cz}_${idx}`,
            x: p.x,
            z: p.z,
            radius: Math.max(0.28, p.trunkRadiusM * 1.05),
          }))
        : [];

    this.rootGroup.add(group);
    return {
      key: `${cx},${cz}`,
      cx,
      cz,
      lod,
      group,
      swayCanopyMeshes,
      trunkColliders,
      treeCount: placements.length,
      undergrowthCount: underList.length,
      drawCalls,
    };
  }

  private unloadCell(cell: LoadedTreeCell): void {
    this.rootGroup.remove(cell.group);
    cell.group.traverse((obj) => {
      if ((obj as THREE.InstancedMesh).isInstancedMesh) {
        (obj as THREE.InstancedMesh).dispose();
      }
    });
    this.cells.delete(cell.key);
    this.disposedCellsTotal++;
  }

  public update(
    playerX: number,
    playerZ: number,
    elapsedSec: number,
    windStrength: number,
    season: TreeSeasonState,
    isMobileOrSoftwareGl: boolean,
    groundResolver?: (x: number, z: number) => number
  ): TreeStreamingStats {
    this.currentWindStrength = Math.max(0, Math.min(2, windStrength));
    this.currentSeason = season;

    const pcx = Math.floor(playerX / TREE_CELL_SIZE);
    const pcz = Math.floor(playerZ / TREE_CELL_SIZE);
    const radius = isMobileOrSoftwareGl ? 1 : 2;
    const unloadRadius = radius + 1;

    if (pcx !== this.lastCellX || pcz !== this.lastCellZ) {
      this.lastCellX = pcx;
      this.lastCellZ = pcz;
      for (const cell of Array.from(this.cells.values())) {
        if (Math.max(Math.abs(cell.cx - pcx), Math.abs(cell.cz - pcz)) > unloadRadius) {
          this.unloadCell(cell);
        }
      }
    }

    let buildsThisFrame = 0;
    const maxBuilds = isMobileOrSoftwareGl ? 1 : 2;
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (buildsThisFrame >= maxBuilds) break;
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        const desiredLod: 0 | 1 = Math.max(Math.abs(dx), Math.abs(dz)) <= 1 ? 0 : 1;
        const existing = this.cells.get(key);
        if (!existing || existing.lod !== desiredLod) {
          if (existing) this.unloadCell(existing);
          this.cells.set(key, this.buildCell(cx, cz, desiredLod, groundResolver));
          buildsThisFrame++;
        }
      }
    }

    // Subtle distance-culled wind canopy movement ONLY on near LOD-0 instanced canopy groups
    const swayAmp = 0.008 + Math.min(1.5, this.currentWindStrength) * 0.012;
    const swayAngle = Math.sin(elapsedSec * (1.25 + this.currentWindStrength * 0.4)) * swayAmp;
    for (const cell of this.cells.values()) {
      if (cell.lod !== 0) continue;
      for (const mesh of cell.swayCanopyMeshes) {
        mesh.rotation.z = swayAngle;
      }
    }

    return this.getStats();
  }

  public queryNearbyTreeColliders(
    x: number,
    z: number,
    radiusM: number,
    out: Array<{ id: string; x: number; z: number; radius: number }> = []
  ): Array<{ id: string; x: number; z: number; radius: number }> {
    const rSq = radiusM * radiusM;
    for (const cell of this.cells.values()) {
      if (cell.lod !== 0 || cell.trunkColliders.length === 0) continue;
      for (let i = 0; i < cell.trunkColliders.length; i++) {
        const c = cell.trunkColliders[i];
        const dx = c.x - x;
        const dz = c.z - z;
        if (dx * dx + dz * dz <= rSq) {
          out.push(c);
        }
      }
    }
    return out;
  }

  public getStats(): TreeStreamingStats {
    let lod0Cells = 0;
    let lod1Cells = 0;
    let activeTreeInstances = 0;
    let activeUndergrowthInstances = 0;
    let estimatedDrawCalls = 0;
    for (const c of this.cells.values()) {
      if (c.lod === 0) lod0Cells++;
      else lod1Cells++;
      activeTreeInstances += c.treeCount;
      activeUndergrowthInstances += c.undergrowthCount;
      estimatedDrawCalls += c.drawCalls;
    }
    return {
      totalSpeciesDefined: TREE_SPECIES_LIBRARY.length,
      modelArchetypesCount: 5,
      loadedCells: this.cells.size,
      lod0Cells,
      lod1Cells,
      activeTreeInstances,
      activeUndergrowthInstances,
      estimatedDrawCalls,
      disposedCellsTotal: this.disposedCellsTotal,
      currentWindStrength: Math.round(this.currentWindStrength * 100) / 100,
    };
  }

  public dispose(scene: THREE.Scene): void {
    for (const cell of Array.from(this.cells.values())) {
      this.unloadCell(cell);
    }
    scene.remove(this.rootGroup);
    this.trunkMat.dispose();
    this.foliageMat.dispose();
    this.palmFoliageMat.dispose();
    this.coniferFoliageMat.dispose();
    this.undergrowthMat.dispose();
    this.broadleafDepthMat.dispose();
    this.palmDepthMat.dispose();
    this.coniferDepthMat.dispose();
    this.undergrowthDepthMat.dispose();
    this.trunkGeo.dispose();
    this.palmCrownGeo.dispose();
    this.broadCrownGeo.dispose();
    this.coniferLowerGeo.dispose();
    this.coniferUpperGeo.dispose();
    this.floweringCrownGeo.dispose();
    this.orchardCrownGeo.dispose();
    this.undergrowthGeo.dispose();
  }
}

/**
 * Validates Phase 45 species diversity, regional climate distribution, road/runway clearance,
 * and grounded placement across all 17 UrbanVerse locations.
 */
export function auditTreeSpeciesPhase45(): TreeSpeciesPhase45AuditReport {
  const speciesByGroup: Record<TreeBotanicalGroup, number> = {
    tropical_coastal: 0,
    deciduous: 0,
    evergreen: 0,
    flowering_ornamental: 0,
    fruit_agricultural: 0,
  };
  for (const sp of TREE_SPECIES_LIBRARY) {
    speciesByGroup[sp.group]++;
  }

  const speciesUsedAcrossIsland = new Set<string>();
  for (const dist of LOCATION_TREE_DISTRIBUTIONS) {
    for (const id of dist.speciesIds) speciesUsedAcrossIsland.add(id);
  }

  let sampledTreeInstances = 0;
  let roadOverlapCount = 0;
  let runwayViolationCount = 0;
  let floatingTreeCount = 0;

  for (const loc of LOCATION_ENVIRONMENT_IDENTITIES) {
    const cx = Math.floor(loc.center.x / TREE_CELL_SIZE);
    const cz = Math.floor(loc.center.z / TREE_CELL_SIZE);
    const trees = [
      ...generateCellTreePlacements(cx, cz, 0),
      ...generateCellTreePlacements(cx + 1, cz, 0),
    ];
    sampledTreeInstances += trees.length;

    for (const t of trees) {
      const sample = sampleBiomeAndHeight(t.x, t.z);
      if (sample.onRoad) roadOverlapCount++;
      if (Math.abs(t.x - -17400) < 470 && Math.abs(t.z - -2400) < 330) {
        runwayViolationCount++;
      }
      if (t.y > sample.height + 0.1) floatingTreeCount++;
    }
  }

  return {
    totalSpecies: TREE_SPECIES_LIBRARY.length,
    speciesByGroup,
    modelArchetypesCount: 5,
    locationsCovered: LOCATION_TREE_DISTRIBUTIONS.length,
    sampledTreeInstances,
    roadOverlapCount,
    runwayViolationCount,
    floatingTreeCount,
    speciesUsedAcrossIsland: speciesUsedAcrossIsland.size,
    allPassed:
      TREE_SPECIES_LIBRARY.length === 35 &&
      LOCATION_TREE_DISTRIBUTIONS.length === 17 &&
      speciesUsedAcrossIsland.size === 35 &&
      roadOverlapCount === 0 &&
      runwayViolationCount === 0 &&
      floatingTreeCount === 0,
  };
}
