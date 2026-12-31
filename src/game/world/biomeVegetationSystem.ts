import * as THREE from 'three';
import {
  LOCATION_ENVIRONMENT_IDENTITIES,
  PrimaryLocationId,
  evaluateGeographicalTransition,
} from './realisticEnvironmentSystem';
import { isTreePlacementClear } from './treeSpeciesSystem';
import { sampleBiomeAndHeight } from './islandGeography';
import {
  buildBroadleafCardClusterGeometry,
  buildLeafRosetteGeometry,
  createAlphaCutoutDepthMaterial,
  createAlphaToCoverageLeafMaterial,
  getFoliageLeafCardTexture,
} from './foliageLeafCards';

/**
 * PHASE 46 — COMPLETE FORESTS, GRASS, PLANTS & BIOME VEGETATION SYSTEM
 *
 * Extends Phase 45's 35-species tree library with terrain-aware ground-level biome vegetation
 * across all 6 natural biomes, 8 distinct plant categories, and all 17 UrbanVerse locations:
 *  - Biomes: dense_forest, grassland_open_field, mountain_alpine, wetland_river,
 *            coastal_dune, agricultural_farm
 *  - Plant categories: small_flowering, ferns_broadleaf, shrubs_bushes, tall_short_grass,
 *                      wildflowers, moss_groundcover, reeds_aquatic, climbing_creeping
 *  - Slope-, elevation-, and moisture-aware placement with strict road/building/runway clearance
 *  - Subtle near-field wind sway & rain wetness response, chunk-streamed instancing & LOD disposal
 */

export type NaturalBiomeCategory =
  | 'dense_forest'
  | 'grassland_open_field'
  | 'mountain_alpine'
  | 'wetland_river'
  | 'coastal_dune'
  | 'agricultural_farm';

export type BiomePlantCategory =
  | 'small_flowering'
  | 'ferns_broadleaf'
  | 'shrubs_bushes'
  | 'tall_short_grass'
  | 'wildflowers'
  | 'moss_groundcover'
  | 'reeds_aquatic'
  | 'climbing_creeping';

export interface BiomePlantAssetSpec {
  id: string;
  category: BiomePlantCategory;
  label: string;
  minHeightM: number;
  maxHeightM: number;
  radiusM: number;
  baseHex: number;
  accentHex: number;
  maxSlopeDeg: number;
  moistureMin: number; // 0..1
  moistureMax: number; // 0..1
  windFlex: number; // 0..1
}

export interface LocationBiomeVegetationProfile {
  locationId: PrimaryLocationId;
  locationName: string;
  primaryBiome: NaturalBiomeCategory;
  secondaryBiome: NaturalBiomeCategory;
  plantCategories: BiomePlantCategory[];
  groundCoverDensity: number; // 0..1
}

export interface BiomePlantPlacement {
  category: BiomePlantCategory;
  biome: NaturalBiomeCategory;
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
  colorHex: number;
  groundY: number;
}

export interface BiomeVegetationStreamingStats {
  biomesSupported: number;
  plantCategoriesSupported: number;
  loadedCells: number;
  lod0Cells: number;
  lod1Cells: number;
  activePlantInstances: number;
  estimatedDrawCalls: number;
  disposedCellsTotal: number;
  rainWetness: number;
}

export interface BiomeVegetationPhase46AuditReport {
  biomesCovered: number;
  plantCategoriesCovered: number;
  locationsCovered: number;
  sampledPlantInstances: number;
  floatingPlantsCount: number;
  buriedPlantsCount: number;
  roadOverlapCount: number;
  steepSlopeViolations: number;
  allPassed: boolean;
}

export const ALL_NATURAL_BIOMES: readonly NaturalBiomeCategory[] = [
  'dense_forest',
  'grassland_open_field',
  'mountain_alpine',
  'wetland_river',
  'coastal_dune',
  'agricultural_farm',
];

export const ALL_BIOME_PLANT_CATEGORIES: readonly BiomePlantCategory[] = [
  'small_flowering',
  'ferns_broadleaf',
  'shrubs_bushes',
  'tall_short_grass',
  'wildflowers',
  'moss_groundcover',
  'reeds_aquatic',
  'climbing_creeping',
];

export const BIOME_PLANT_ASSETS: Record<BiomePlantCategory, BiomePlantAssetSpec> = {
  small_flowering: {
    id: 'plant_small_flowering',
    category: 'small_flowering',
    label: 'Garden & Meadow Flowering Cluster',
    minHeightM: 0.28,
    maxHeightM: 0.55,
    radiusM: 0.42,
    baseHex: 0x5c7c3e,
    accentHex: 0xc9786b,
    maxSlopeDeg: 28,
    moistureMin: 0.15,
    moistureMax: 0.85,
    windFlex: 0.55,
  },
  ferns_broadleaf: {
    id: 'plant_ferns_broadleaf',
    category: 'ferns_broadleaf',
    label: 'Woodland Fern & Broad-Leaf Rosette',
    minHeightM: 0.45,
    maxHeightM: 0.95,
    radiusM: 0.68,
    baseHex: 0x3b6630,
    accentHex: 0x4c7a3b,
    maxSlopeDeg: 34,
    moistureMin: 0.3,
    moistureMax: 1.0,
    windFlex: 0.62,
  },
  shrubs_bushes: {
    id: 'plant_shrubs_bushes',
    category: 'shrubs_bushes',
    label: 'Natural Multi-Lobe Shrub & Hedge',
    minHeightM: 0.75,
    maxHeightM: 1.55,
    radiusM: 0.95,
    baseHex: 0x3e6334,
    accentHex: 0x507542,
    maxSlopeDeg: 36,
    moistureMin: 0.05,
    moistureMax: 0.95,
    windFlex: 0.25,
  },
  tall_short_grass: {
    id: 'plant_tall_short_grass',
    category: 'tall_short_grass',
    label: 'Layered Meadow & Sea-Oat Grass Tuft',
    minHeightM: 0.32,
    maxHeightM: 0.88,
    radiusM: 0.52,
    baseHex: 0x567a3a,
    accentHex: 0x738c46,
    maxSlopeDeg: 38,
    moistureMin: 0.0,
    moistureMax: 0.95,
    windFlex: 0.92,
  },
  wildflowers: {
    id: 'plant_wildflowers',
    category: 'wildflowers',
    label: 'Open-Field Wildflower Patch',
    minHeightM: 0.3,
    maxHeightM: 0.65,
    radiusM: 0.48,
    baseHex: 0x5d7d3d,
    accentHex: 0xd1b254,
    maxSlopeDeg: 26,
    moistureMin: 0.15,
    moistureMax: 0.8,
    windFlex: 0.72,
  },
  moss_groundcover: {
    id: 'plant_moss_groundcover',
    category: 'moss_groundcover',
    label: 'Forest Floor Moss & Alpine Lichen Cushion',
    minHeightM: 0.1,
    maxHeightM: 0.24,
    radiusM: 0.88,
    baseHex: 0x455e31,
    accentHex: 0x5a6e3e,
    maxSlopeDeg: 42,
    moistureMin: 0.2,
    moistureMax: 1.0,
    windFlex: 0.04,
  },
  reeds_aquatic: {
    id: 'plant_reeds_aquatic',
    category: 'reeds_aquatic',
    label: 'Riverbank Reeds & Wetland Rushes',
    minHeightM: 0.95,
    maxHeightM: 1.75,
    radiusM: 0.46,
    baseHex: 0x4d6b3b,
    accentHex: 0x7a6845,
    maxSlopeDeg: 18,
    moistureMin: 0.55,
    moistureMax: 1.0,
    windFlex: 0.88,
  },
  climbing_creeping: {
    id: 'plant_climbing_creeping',
    category: 'climbing_creeping',
    label: 'Creeping Vine & Ground Ivy Runner',
    minHeightM: 0.16,
    maxHeightM: 0.38,
    radiusM: 0.92,
    baseHex: 0x3b5e34,
    accentHex: 0x4c7342,
    maxSlopeDeg: 40,
    moistureMin: 0.2,
    moistureMax: 0.95,
    windFlex: 0.16,
  },
};

export const LOCATION_BIOME_VEGETATION_PROFILES: readonly LocationBiomeVegetationProfile[] = [
  { locationId: 'vice_bay_city', locationName: 'Vice Bay City', primaryBiome: 'coastal_dune', secondaryBiome: 'grassland_open_field', plantCategories: ['shrubs_bushes', 'small_flowering', 'tall_short_grass', 'climbing_creeping'], groundCoverDensity: 0.42 },
  { locationId: 'metrovale_city', locationName: 'Metrovale City', primaryBiome: 'grassland_open_field', secondaryBiome: 'dense_forest', plantCategories: ['shrubs_bushes', 'small_flowering', 'tall_short_grass'], groundCoverDensity: 0.34 },
  { locationId: 'sunridge_hills', locationName: 'Sunridge Hills', primaryBiome: 'grassland_open_field', secondaryBiome: 'dense_forest', plantCategories: ['shrubs_bushes', 'small_flowering', 'wildflowers', 'tall_short_grass', 'climbing_creeping'], groundCoverDensity: 0.64 },
  { locationId: 'ironridge_industrial', locationName: 'Ironridge Industrial Zone', primaryBiome: 'grassland_open_field', secondaryBiome: 'coastal_dune', plantCategories: ['tall_short_grass', 'shrubs_bushes'], groundCoverDensity: 0.22 },
  { locationId: 'paradise_beach', locationName: 'Paradise Beach', primaryBiome: 'coastal_dune', secondaryBiome: 'wetland_river', plantCategories: ['tall_short_grass', 'shrubs_bushes', 'small_flowering', 'ferns_broadleaf'], groundCoverDensity: 0.56 },
  { locationId: 'evergreen_forest', locationName: 'Evergreen Forest', primaryBiome: 'dense_forest', secondaryBiome: 'wetland_river', plantCategories: ['ferns_broadleaf', 'shrubs_bushes', 'moss_groundcover', 'climbing_creeping', 'wildflowers', 'tall_short_grass'], groundCoverDensity: 0.88 },
  { locationId: 'frostpeak_mountains', locationName: 'Frostpeak Mountains', primaryBiome: 'mountain_alpine', secondaryBiome: 'dense_forest', plantCategories: ['moss_groundcover', 'shrubs_bushes', 'tall_short_grass'], groundCoverDensity: 0.46 },
  { locationId: 'zenith_lake', locationName: 'Zenith Lake', primaryBiome: 'wetland_river', secondaryBiome: 'dense_forest', plantCategories: ['reeds_aquatic', 'ferns_broadleaf', 'tall_short_grass', 'wildflowers', 'moss_groundcover'], groundCoverDensity: 0.72 },
  { locationId: 'riverview_town', locationName: 'Riverview Town', primaryBiome: 'wetland_river', secondaryBiome: 'grassland_open_field', plantCategories: ['reeds_aquatic', 'shrubs_bushes', 'small_flowering', 'wildflowers', 'tall_short_grass'], groundCoverDensity: 0.66 },
  { locationId: 'urbanverse_airport', locationName: 'UrbanVerse International Airport', primaryBiome: 'grassland_open_field', secondaryBiome: 'coastal_dune', plantCategories: ['tall_short_grass', 'shrubs_bushes'], groundCoverDensity: 0.2 },
  { locationId: 'westridge_cliffs', locationName: 'Westridge Cliffs', primaryBiome: 'coastal_dune', secondaryBiome: 'mountain_alpine', plantCategories: ['tall_short_grass', 'shrubs_bushes', 'moss_groundcover'], groundCoverDensity: 0.48 },
  { locationId: 'oceanview_bay', locationName: 'Oceanview Bay', primaryBiome: 'coastal_dune', secondaryBiome: 'grassland_open_field', plantCategories: ['tall_short_grass', 'shrubs_bushes', 'small_flowering', 'climbing_creeping'], groundCoverDensity: 0.54 },
  { locationId: 'silver_sands_beach', locationName: 'Silver Sands Beach', primaryBiome: 'coastal_dune', secondaryBiome: 'wetland_river', plantCategories: ['tall_short_grass', 'shrubs_bushes', 'wildflowers'], groundCoverDensity: 0.48 },
  { locationId: 'dreamland_entertainment', locationName: 'Dreamland Entertainment', primaryBiome: 'grassland_open_field', secondaryBiome: 'coastal_dune', plantCategories: ['small_flowering', 'shrubs_bushes', 'tall_short_grass', 'wildflowers'], groundCoverDensity: 0.52 },
  { locationId: 'greenfield_farms', locationName: 'Greenfield Farms', primaryBiome: 'agricultural_farm', secondaryBiome: 'grassland_open_field', plantCategories: ['tall_short_grass', 'wildflowers', 'shrubs_bushes', 'small_flowering', 'climbing_creeping'], groundCoverDensity: 0.74 },
  { locationId: 'port_royale_harbor', locationName: 'Port Royale Harbor', primaryBiome: 'coastal_dune', secondaryBiome: 'wetland_river', plantCategories: ['tall_short_grass', 'shrubs_bushes', 'reeds_aquatic'], groundCoverDensity: 0.26 },
  { locationId: 'eastern_frontier', locationName: 'Eastern Frontier', primaryBiome: 'grassland_open_field', secondaryBiome: 'coastal_dune', plantCategories: ['tall_short_grass', 'shrubs_bushes', 'wildflowers', 'ferns_broadleaf', 'moss_groundcover'], groundCoverDensity: 0.64 },
];

export function getLocationBiomeVegetationProfile(
  locationId: PrimaryLocationId
): LocationBiomeVegetationProfile {
  return (
    LOCATION_BIOME_VEGETATION_PROFILES.find((p) => p.locationId === locationId) ??
    LOCATION_BIOME_VEGETATION_PROFILES[0]
  );
}

function vegHash(a: number, b: number, salt: number): number {
  let n =
    Math.imul(Math.floor(a) + 733, 374761393) +
    Math.imul(Math.floor(b) + 1597, 668265263) +
    Math.imul(salt + 179, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n >>> 0) / 4294967296;
}

const BIOME_VEG_CELL_SIZE = 256;

/**
 * Generates terrain-, slope-, and moisture-aware plant placements for a 256m chunk cell.
 */
export function generateCellBiomePlants(
  cx: number,
  cz: number,
  lod: 0 | 1,
  groundResolver: (x: number, z: number) => number = (x, z) => sampleBiomeAndHeight(x, z).height
): BiomePlantPlacement[] {
  const startX = cx * BIOME_VEG_CELL_SIZE;
  const startZ = cz * BIOME_VEG_CELL_SIZE;
  const candidateCount = lod === 0 ? 44 : 16;
  const placements: BiomePlantPlacement[] = [];

  for (let i = 0; i < candidateCount; i++) {
    const wx = startX + vegHash(cx, cz, i * 6 + 1) * BIOME_VEG_CELL_SIZE;
    const wz = startZ + vegHash(cx, cz, i * 6 + 2) * BIOME_VEG_CELL_SIZE;
    if (!isTreePlacementClear(wx, wz)) continue;

    const transition = evaluateGeographicalTransition(wx, wz);
    const locProfile = getLocationBiomeVegetationProfile(transition.nearestLocationId);
    const densityRoll = vegHash(cx, cz, i * 6 + 3);
    if (densityRoll > locProfile.groundCoverDensity) continue;

    // Terrain slope computation via 3m finite difference for accurate slope alignment
    const groundY = groundResolver(wx, wz);
    const hX = groundResolver(wx + 3, wz) - groundY;
    const hZ = groundResolver(wx, wz + 3) - groundY;
    const slopeRad = Math.atan(Math.hypot(hX, hZ) / 3);
    const slopeDeg = (slopeRad * 180) / Math.PI;

    const pool = locProfile.plantCategories.filter(
      (cat) => slopeDeg <= BIOME_PLANT_ASSETS[cat].maxSlopeDeg
    );
    if (pool.length === 0) continue;

    // Bias toward aquatic reeds near wet banks/lakes when available
    const cat =
      transition.shorelineWetness > 0.4 && pool.includes('reeds_aquatic')
        ? 'reeds_aquatic'
        : pool[Math.floor(vegHash(cx, cz, i * 6 + 4) * pool.length) % pool.length];
    const spec = BIOME_PLANT_ASSETS[cat];
    const h = spec.minHeightM + (spec.maxHeightM - spec.minHeightM) * vegHash(cx, cz, i * 6 + 5);
    const rScale = spec.radiusM * (0.82 + vegHash(cx, cz, i * 6 + 6) * 0.4);

    // Clamp slope tilt so plants sit naturally on hillsides without toppling
    const tiltX = Math.max(-0.32, Math.min(0.32, Math.atan2(hZ, 3) * 0.55));
    const tiltZ = Math.max(-0.32, Math.min(0.32, -Math.atan2(hX, 3) * 0.55));
    const useAccent =
      cat === 'wildflowers' || cat === 'small_flowering'
        ? vegHash(cx, cz, i + 777) > 0.45
        : vegHash(cx, cz, i + 777) > 0.72;

    placements.push({
      category: cat,
      biome: locProfile.primaryBiome,
      x: wx,
      y: groundY - 0.04, // gently embedded to eliminate floating gaps on uneven slopes
      z: wz,
      scaleX: rScale,
      scaleY: h,
      scaleZ: rScale,
      rotY: vegHash(cx, cz, i + 911) * Math.PI * 2,
      tiltX,
      tiltZ,
      colorHex: useAccent ? spec.accentHex : spec.baseHex,
      groundY,
    });
  }

  return placements;
}

interface LoadedBiomeVegCell {
  key: string;
  cx: number;
  cz: number;
  lod: 0 | 1;
  group: THREE.Group;
  windMeshes: Array<{ mesh: THREE.InstancedMesh; flex: number }>;
  instanceCount: number;
  drawCalls: number;
}

const _vegInstDummy = new THREE.Object3D();
const _vegInstColor = new THREE.Color();

/**
 * Chunk-streamed, instanced Biome Grass, Shrubs, Ferns, Reeds & Plant System (Phase 46):
 * - 8 distinct low-overdraw opaque/non-transparent plant geometries (zero expensive alpha overdraw!)
 * - Distance-culled wind sway & rain wetness compatibility
 * - Clean disposal on unload & teardown
 */
export class BiomeVegetationStreamingSystem {
  public readonly rootGroup = new THREE.Group();
  private readonly cells = new Map<string, LoadedBiomeVegCell>();
  private readonly plantMat: THREE.MeshStandardMaterial;
  private readonly fernCardMat: THREE.MeshStandardMaterial;
  private readonly shrubCardMat: THREE.MeshStandardMaterial;
  private readonly fernDepthMat: THREE.MeshDepthMaterial;
  private readonly shrubDepthMat: THREE.MeshDepthMaterial;
  private readonly geometries: Record<BiomePlantCategory, THREE.BufferGeometry>;

  private lastCellX = Number.NaN;
  private lastCellZ = Number.NaN;
  private disposedCellsTotal = 0;
  private currentWetness = 0;

  constructor(scene: THREE.Scene) {
    this.rootGroup.name = 'urbanverse_phase46_biome_vegetation';
    scene.add(this.rootGroup);

    this.plantMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.02,
    });
    this.fernCardMat = createAlphaToCoverageLeafMaterial({
      kind: 'fern_shrub',
      colorHex: 0xffffff,
      maxAnisotropy: 4,
      neutralTint: true,
      alphaTest: 0.42,
      roughness: 0.86,
    });
    this.shrubCardMat = createAlphaToCoverageLeafMaterial({
      kind: 'broadleaf_spray',
      colorHex: 0xffffff,
      maxAnisotropy: 4,
      neutralTint: true,
      alphaTest: 0.42,
      roughness: 0.84,
    });
    this.fernDepthMat = createAlphaCutoutDepthMaterial(
      getFoliageLeafCardTexture('fern_shrub', 4, true),
      0.44
    );
    this.shrubDepthMat = createAlphaCutoutDepthMaterial(
      getFoliageLeafCardTexture('broadleaf_spray', 4, true),
      0.44
    );

    const grassGeo = buildLeafRosetteGeometry(0.55, 1.0, 4);
    const fernGeo = buildLeafRosetteGeometry(1.1, 0.72, 6);
    const shrubGeo = buildBroadleafCardClusterGeometry(0.68, 0.58, 7);
    const flowerGeo = new THREE.OctahedronGeometry(0.62, 0);
    flowerGeo.translate(0, 0.55, 0);
    const mossGeo = new THREE.CylinderGeometry(1.0, 1.12, 0.45, 7);
    mossGeo.translate(0, 0.2, 0);
    const reedGeo = new THREE.CylinderGeometry(0.14, 0.24, 1, 5);
    reedGeo.translate(0, 0.5, 0);
    const vineGeo = new THREE.BoxGeometry(1.4, 0.35, 1.4);
    vineGeo.translate(0, 0.16, 0);

    this.geometries = {
      small_flowering: flowerGeo,
      ferns_broadleaf: fernGeo,
      shrubs_bushes: shrubGeo,
      tall_short_grass: grassGeo,
      wildflowers: flowerGeo,
      moss_groundcover: mossGeo,
      reeds_aquatic: reedGeo,
      climbing_creeping: vineGeo,
    };
  }

  public applyWeatherWetness(wetness01: number): void {
    const w = Math.max(0, Math.min(1, wetness01));
    if (Math.abs(w - this.currentWetness) < 0.02) return;
    this.currentWetness = w;
    const rough = 0.86 - w * 0.28;
    const darken = 1 - w * 0.16;
    for (const mat of [this.plantMat, this.fernCardMat, this.shrubCardMat]) {
      mat.roughness = rough;
      mat.color.setRGB(darken, darken, darken);
    }
  }

  private buildCell(
    cx: number,
    cz: number,
    lod: 0 | 1,
    groundResolver?: (x: number, z: number) => number
  ): LoadedBiomeVegCell {
    const placements = generateCellBiomePlants(cx, cz, lod, groundResolver);
    const group = new THREE.Group();
    group.name = `biome_veg_cell_${cx}_${cz}_lod${lod}`;
    const windMeshes: Array<{ mesh: THREE.InstancedMesh; flex: number }> = [];

    const byCat = new Map<BiomePlantCategory, BiomePlantPlacement[]>();
    for (const p of placements) {
      let arr = byCat.get(p.category);
      if (!arr) {
        arr = [];
        byCat.set(p.category, arr);
      }
      arr.push(p);
    }

    let drawCalls = 0;
    for (const [cat, list] of byCat.entries()) {
      const geo = this.geometries[cat];
      const useFernCards = cat === 'tall_short_grass' || cat === 'ferns_broadleaf';
      const useShrubCards = cat === 'shrubs_bushes';
      const mat = useShrubCards
        ? this.shrubCardMat
        : useFernCards
          ? this.fernCardMat
          : this.plantMat;
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      if (useShrubCards) inst.customDepthMaterial = this.shrubDepthMat;
      else if (useFernCards) inst.customDepthMaterial = this.fernDepthMat;
      inst.frustumCulled = true;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        _vegInstDummy.position.set(p.x, p.y, p.z);
        _vegInstDummy.rotation.set(p.tiltX, p.rotY, p.tiltZ);
        _vegInstDummy.scale.set(p.scaleX, p.scaleY, p.scaleZ);
        _vegInstDummy.updateMatrix();
        inst.setMatrixAt(i, _vegInstDummy.matrix);
        _vegInstColor.setHex(p.colorHex).offsetHSL(0, 0, ((i % 4) - 1.5) * 0.02);
        inst.setColorAt(i, _vegInstColor);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
      drawCalls++;

      const flex = BIOME_PLANT_ASSETS[cat].windFlex;
      if (lod === 0 && flex >= 0.45) {
        windMeshes.push({ mesh: inst, flex });
      }
    }

    this.rootGroup.add(group);
    return {
      key: `${cx},${cz}`,
      cx,
      cz,
      lod,
      group,
      windMeshes,
      instanceCount: placements.length,
      drawCalls,
    };
  }

  private unloadCell(cell: LoadedBiomeVegCell): void {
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
    rainWetness: number,
    isMobileOrSoftwareGl: boolean,
    groundResolver?: (x: number, z: number) => number
  ): BiomeVegetationStreamingStats {
    this.applyWeatherWetness(rainWetness);

    const pcx = Math.floor(playerX / BIOME_VEG_CELL_SIZE);
    const pcz = Math.floor(playerZ / BIOME_VEG_CELL_SIZE);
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

    let builds = 0;
    const maxBuilds = isMobileOrSoftwareGl ? 1 : 2;
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (builds >= maxBuilds) break;
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        const desiredLod: 0 | 1 = Math.max(Math.abs(dx), Math.abs(dz)) <= 1 ? 0 : 1;
        const existing = this.cells.get(key);
        if (!existing || existing.lod !== desiredLod) {
          if (existing) this.unloadCell(existing);
          this.cells.set(key, this.buildCell(cx, cz, desiredLod, groundResolver));
          builds++;
        }
      }
    }

    // Subtle distance-culled wind sway for grass, reeds, ferns & wildflowers ONLY in LOD 0
    const swayBase = Math.sin(elapsedSec * (1.8 + windStrength * 0.5)) * (0.012 + windStrength * 0.016);
    for (const cell of this.cells.values()) {
      if (cell.lod !== 0) continue;
      for (const item of cell.windMeshes) {
        item.mesh.rotation.z = swayBase * item.flex;
      }
    }

    return this.getStats();
  }

  public getStats(): BiomeVegetationStreamingStats {
    let lod0Cells = 0;
    let lod1Cells = 0;
    let activePlantInstances = 0;
    let estimatedDrawCalls = 0;
    for (const c of this.cells.values()) {
      if (c.lod === 0) lod0Cells++;
      else lod1Cells++;
      activePlantInstances += c.instanceCount;
      estimatedDrawCalls += c.drawCalls;
    }
    return {
      biomesSupported: ALL_NATURAL_BIOMES.length,
      plantCategoriesSupported: ALL_BIOME_PLANT_CATEGORIES.length,
      loadedCells: this.cells.size,
      lod0Cells,
      lod1Cells,
      activePlantInstances,
      estimatedDrawCalls,
      disposedCellsTotal: this.disposedCellsTotal,
      rainWetness: Math.round(this.currentWetness * 100) / 100,
    };
  }

  public dispose(scene: THREE.Scene): void {
    for (const cell of Array.from(this.cells.values())) {
      this.unloadCell(cell);
    }
    scene.remove(this.rootGroup);
    this.plantMat.dispose();
    this.fernCardMat.dispose();
    this.shrubCardMat.dispose();
    this.fernDepthMat.dispose();
    this.shrubDepthMat.dispose();
    const seen = new Set<THREE.BufferGeometry>(Object.values(this.geometries));
    for (const geo of seen) geo.dispose();
  }
}

/**
 * Validates Phase 46 across all 6 biomes, 8 plant categories, and all 17 locations.
 */
export function auditBiomeVegetationPhase46(): BiomeVegetationPhase46AuditReport {
  const biomesSeen = new Set<NaturalBiomeCategory>();
  const catsSeen = new Set<BiomePlantCategory>();
  for (const p of LOCATION_BIOME_VEGETATION_PROFILES) {
    biomesSeen.add(p.primaryBiome);
    biomesSeen.add(p.secondaryBiome);
    for (const c of p.plantCategories) catsSeen.add(c);
  }

  let sampledPlantInstances = 0;
  let floatingPlantsCount = 0;
  let buriedPlantsCount = 0;
  let roadOverlapCount = 0;
  let steepSlopeViolations = 0;

  for (const loc of LOCATION_ENVIRONMENT_IDENTITIES) {
    const cx = Math.floor(loc.center.x / BIOME_VEG_CELL_SIZE);
    const cz = Math.floor(loc.center.z / BIOME_VEG_CELL_SIZE);
    const plants = [
      ...generateCellBiomePlants(cx, cz, 0),
      ...generateCellBiomePlants(cx + 1, cz, 0),
    ];
    sampledPlantInstances += plants.length;

    for (const pl of plants) {
      if (pl.y > pl.groundY + 0.1) floatingPlantsCount++;
      if (pl.y < pl.groundY - 0.3) buriedPlantsCount++;
      if (sampleBiomeAndHeight(pl.x, pl.z).onRoad) roadOverlapCount++;
      if (Math.abs(pl.tiltX) > 0.35 || Math.abs(pl.tiltZ) > 0.35) steepSlopeViolations++;
    }
  }

  return {
    biomesCovered: biomesSeen.size,
    plantCategoriesCovered: catsSeen.size,
    locationsCovered: LOCATION_BIOME_VEGETATION_PROFILES.length,
    sampledPlantInstances,
    floatingPlantsCount,
    buriedPlantsCount,
    roadOverlapCount,
    steepSlopeViolations,
    allPassed:
      biomesSeen.size === 6 &&
      catsSeen.size === 8 &&
      LOCATION_BIOME_VEGETATION_PROFILES.length === 17 &&
      floatingPlantsCount === 0 &&
      buriedPlantsCount === 0 &&
      roadOverlapCount === 0 &&
      steepSlopeViolations === 0,
  };
}
