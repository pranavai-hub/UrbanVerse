import * as THREE from 'three';

export const POLY_HAVEN_PBR_ANISOTROPY = 8;
export const POLY_HAVEN_DEFAULT_NORMAL_SCALE = 1.0;
export const POLY_HAVEN_FALLBACK_ROUGHNESS_MIN = 0.6;
export const POLY_HAVEN_FALLBACK_ROUGHNESS_MAX = 0.9;
export const POLY_HAVEN_NORMAL_MAP_ROLES = ['pale_stone', 'bark', 'soil'] as const;

export type PolyHavenPbrRole =
  | 'pale_stone'
  | 'bark'
  | 'leaves'
  | 'soil'
  | 'asphalt'
  | 'plaster'
  | 'wood'
  | 'sand';

export interface PolyHavenPbrAssetEntry {
  role: PolyHavenPbrRole;
  assetId: string;
  label: string;
  source: 'Poly Haven';
  license: 'CC0';
  resolution: '2k';
  tileMeters: number;
  diffUrl: string;
  roughUrl: string;
  normalGlUrl?: string;
  credit: string;
}

/**
 * Verified 2K CC0 PBR texture pairs from Poly Haven (diffuse + roughness JPGs).
 * Stone tile covers exactly 2 m x 2 m (real-world dimensions on Poly Haven).
 */
export const POLY_HAVEN_PBR_CATALOG: Record<PolyHavenPbrRole, PolyHavenPbrAssetEntry> = {
  pale_stone: {
    role: 'pale_stone',
    assetId: 'coral_stone_wall',
    label: 'Pale Stone (Bridge / Masonry)',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 2.0,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/coral_stone_wall/coral_stone_wall_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/coral_stone_wall/coral_stone_wall_rough_2k.jpg',
    normalGlUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/coral_stone_wall/coral_stone_wall_nor_gl_2k.jpg',
    credit: 'Coral Stone Wall by Poly Haven (CC0)',
  },
  bark: {
    role: 'bark',
    assetId: 'bark_brown_02',
    label: 'Tree Bark',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 1.5,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/bark_brown_02/bark_brown_02_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/bark_brown_02/bark_brown_02_rough_2k.jpg',
    normalGlUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/bark_brown_02/bark_brown_02_nor_gl_2k.jpg',
    credit: 'Bark Brown 02 by Poly Haven (CC0)',
  },
  leaves: {
    role: 'leaves',
    assetId: 'leafy_grass',
    label: 'Leaves & Foliage',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 2.0,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/leafy_grass/leafy_grass_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/leafy_grass/leafy_grass_rough_2k.jpg',
    credit: 'Leafy Grass by Poly Haven (CC0)',
  },
  soil: {
    role: 'soil',
    assetId: 'brown_mud_02',
    label: 'Soil (Banks / Earth)',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 2.0,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/brown_mud_02/brown_mud_02_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/brown_mud_02/brown_mud_02_rough_2k.jpg',
    normalGlUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/brown_mud_02/brown_mud_02_nor_gl_2k.jpg',
    credit: 'Brown Mud 02 by Poly Haven (CC0)',
  },
  asphalt: {
    role: 'asphalt',
    assetId: 'asphalt_02',
    label: 'Asphalt',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 3.0,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/asphalt_02/asphalt_02_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/asphalt_02/asphalt_02_rough_2k.jpg',
    credit: 'Asphalt 02 by Poly Haven (CC0)',
  },
  plaster: {
    role: 'plaster',
    assetId: 'painted_plaster_wall',
    label: 'Painted Plaster Wall',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 2.0,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/painted_plaster_wall/painted_plaster_wall_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/painted_plaster_wall/painted_plaster_wall_rough_2k.jpg',
    credit: 'Painted Plaster Wall by Poly Haven (CC0)',
  },
  wood: {
    role: 'wood',
    assetId: 'weathered_brown_planks',
    label: 'Weathered Wood Planks',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 2.0,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/weathered_brown_planks/weathered_brown_planks_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/weathered_brown_planks/weathered_brown_planks_rough_2k.jpg',
    credit: 'Weathered Brown Planks by Poly Haven (CC0)',
  },
  sand: {
    role: 'sand',
    assetId: 'coast_sand_01',
    label: 'Coastal Sand',
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    tileMeters: 4.0,
    diffUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/coast_sand_01/coast_sand_01_diff_2k.jpg',
    roughUrl:
      'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/coast_sand_01/coast_sand_01_rough_2k.jpg',
    credit: 'Coast Sand 01 by Poly Haven (CC0)',
  },
};

export interface SurfaceClassifyInput {
  meshName?: string;
  parentName?: string;
  materialName?: string;
  colorHex?: number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  alphaTest?: number;
  isBasicMaterial?: boolean;
  isShaderMaterial?: boolean;
  isPhysicalClearcoatOrGlass?: boolean;
  isHighlyReflectiveMetal?: boolean;
  isTallCylinderLike?: boolean;
  isFlatHorizontalLike?: boolean;
}

export interface PolyHavenPbrStats {
  source: string;
  license: string;
  resolution: string;
  anisotropy: number;
  stoneTileMeters: number;
  totalTexturePairs: number;
  loadedTextureCount: number;
  expectedTextureCount: number;
  normalMappedRoles: PolyHavenPbrRole[];
  normalMapFormat: 'OpenGL (nor_gl)';
  normalMapColorSpace: string;
  normalMapScale: number;
  normalMapsEnabled: boolean;
  normalMapLoadedCount: number;
  normalMapExpectedCount: number;
  normalMappedMaterialCount: number;
  fallbackRoughnessClampedCount: number;
  failedUrls: string[];
  upgradedMeshCount: number;
  upgradedMaterialCount: number;
  preservedAlphaTestCount: number;
  enforcedExistingTextureCount: number;
  roleCounts: Record<PolyHavenPbrRole, number>;
  credits: string[];
}

export function clampFallbackRoughness(value: number): number {
  if (!Number.isFinite(value)) return 0.78;
  return Math.max(
    POLY_HAVEN_FALLBACK_ROUGHNESS_MIN,
    Math.min(POLY_HAVEN_FALLBACK_ROUGHNESS_MAX, value)
  );
}

export function clampPbrAnisotropy(maxAnisotropy: number): number {
  const safeMax = Number.isFinite(maxAnisotropy) && maxAnisotropy >= 1 ? maxAnisotropy : 1;
  return Math.max(1, Math.min(POLY_HAVEN_PBR_ANISOTROPY, Math.floor(safeMax)));
}

/**
 * Applies color-space, wrapping, anisotropy and real-metre repeat rules:
 * - SRGBColorSpace on colour maps ONLY (NoColorSpace on roughness/normal/data maps)
 * - RepeatWrapping on both axes
 * - Anisotropy = 8 (clamped to renderer maxAnisotropy)
 */
export function configurePbrTexture<T extends THREE.Texture>(
  tex: T,
  isColorMap: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): T {
  tex.colorSpace = isColorMap ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = clampPbrAnisotropy(maxAnisotropy);
  tex.repeat.set(Math.max(0.25, repeatX), Math.max(0.25, repeatY));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Computes UV repeat counts from a mesh's world-axis bounding size so each texture tile
 * spans `tileMeters` real metres (e.g. pale_stone tileMeters = 2.0 m).
 */
export function computeRealMeterRepeat(
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  tileMeters: number,
  isVertical: boolean
): { x: number; y: number } {
  const safeTile = Math.max(0.25, tileMeters);
  const sx = Math.max(0.1, Math.abs(sizeX));
  const sy = Math.max(0.1, Math.abs(sizeY));
  const sz = Math.max(0.1, Math.abs(sizeZ));
  const spanU = isVertical ? Math.max(sx, sz) : sx;
  const spanV = isVertical ? sy : sz;
  return {
    x: Math.max(0.25, spanU / safeTile),
    y: Math.max(0.25, spanV / safeTile),
  };
}

function roundRepeatBucket(v: number): number {
  if (!Number.isFinite(v) || v <= 0.25) return 0.25;
  if (v <= 1.0) return Math.round(v * 4) / 4;
  if (v <= 12.0) return Math.round(v * 2) / 2;
  return Math.max(12, Math.round(v / 2) * 2);
}

function colorToRgb01(hex: number): { r: number; g: number; b: number } {
  const safe = Number.isFinite(hex) ? hex : 0xffffff;
  return {
    r: ((safe >> 16) & 0xff) / 255,
    g: ((safe >> 8) & 0xff) / 255,
    b: (safe & 0xff) / 255,
  };
}

function matchesAny(haystack: string, needles: string[]): boolean {
  for (let i = 0; i < needles.length; i++) {
    if (haystack.includes(needles[i])) return true;
  }
  return false;
}

const SKIP_KEYWORDS = [
  'sky',
  'star',
  'cloud',
  'rain',
  'halo',
  'glow',
  'beam',
  'pool_glow',
  'lamp_pool',
  'reflection',
  'planar_road_reflection',
  'spray',
  'droplet',
  'splash',
  'particle',
  'flare',
  'corona',
  'sun_disc',
  'moon_disc',
  'headlight',
  'taillight',
  'brakelight',
  'blinker',
  'signal_bulb',
  'lamp_bulb',
  'emissive_sign',
  'neon_sign',
];

const WATER_KEYWORDS = ['water', 'ocean', 'lagoon', 'unified_lagoon_water'];

const SOLID_WATERFRONT_KEYWORDS = [
  'bridge',
  'deck',
  'pier',
  'dock',
  'bank',
  'soil',
  'dirt',
  'wall',
  'road',
  'sidewalk',
  'tower',
  'rail',
  'plaza',
  'promenade',
  'boardwalk',
  'stone',
  'rock',
  'cliff',
  'shore',
  'beach',
  'sand',
  'curb',
  'median',
  'parapet',
  'pylon',
  'quay',
];

const STONE_KEYWORDS = [
  'bridge',
  'viaduct',
  'overpass',
  'causeway',
  'quay',
  'stone',
  'marble',
  'granite',
  'concrete',
  'curb',
  'median',
  'parapet',
  'pylon',
  'monument',
  'cliff',
  'rock',
  'boulder',
  'sidewalk',
  'pavement',
  'plaza',
  'foundation',
  'stair',
  'step',
  'arch',
  'pavilion',
  'pillar',
  'column',
];

const BARK_KEYWORDS = ['trunk', 'bark', 'stump', 'branch', 'tree_log'];

const LEAVES_KEYWORDS = [
  'leaf',
  'leaves',
  'canopy',
  'foliage',
  'palm',
  'pine',
  'hedge',
  'bush',
  'shrub',
  'grass',
  'lawn',
  'turf',
  'fern',
  'vine',
  'flower',
  'park_lawn',
  'meadow',
];

const SOIL_KEYWORDS = [
  'bank',
  'soil',
  'dirt',
  'mud',
  'earth',
  'embankment',
  'slope',
  'terrain',
  'highland',
  'trail',
  'rural',
  'farm',
  'field',
  'mulch',
  'gravel',
];

const SAND_KEYWORDS = ['sand', 'beach', 'dune', 'cove', 'shore'];

const ASPHALT_KEYWORDS = [
  'asphalt',
  'road',
  'highway',
  'street',
  'runway',
  'tarmac',
  'driveway',
  'parking',
  'tire',
  'tyre',
];

const WOOD_KEYWORDS = [
  'wood',
  'timber',
  'plank',
  'boardwalk',
  'dock',
  'pier',
  'fence',
  'bench',
  'crate',
  'pallet',
  'sleeper',
  'pergola',
  'deck_wood',
];

/**
 * Classifies a scene mesh/material into a Poly Haven 2K PBR role, or `'skip'` for
 * sky/FX/water/emissive/clearcoat-car-paint/transmissive-glass/shader materials.
 */
export function classifyMaterialSurfaceRole(
  input: SurfaceClassifyInput
): PolyHavenPbrRole | 'skip' {
  if (input.isShaderMaterial || input.isPhysicalClearcoatOrGlass) return 'skip';
  if (input.isHighlyReflectiveMetal) return 'skip';

  const haystack = `${input.meshName ?? ''} ${input.parentName ?? ''} ${input.materialName ?? ''}`.toLowerCase();
  if (matchesAny(haystack, SKIP_KEYWORDS)) return 'skip';
  if (matchesAny(haystack, WATER_KEYWORDS) && !matchesAny(haystack, SOLID_WATERFRONT_KEYWORDS)) {
    return 'skip';
  }

  const hasAlphaCutout = (input.alphaTest ?? 0) > 0;
  if (input.transparent && (input.opacity ?? 1) < 0.72 && !hasAlphaCutout) {
    return 'skip';
  }
  if ((input.emissiveIntensity ?? 0) > 0.32) {
    return 'skip';
  }

  // Keep strongly glowing/signal basic materials (e.g. traffic signal lights, road reflectors) untouched
  if (input.isBasicMaterial) {
    const rgb = colorToRgb01(input.colorHex ?? 0xffffff);
    const maxC = Math.max(rgb.r, rgb.g, rgb.b);
    const minC = Math.min(rgb.r, rgb.g, rgb.b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    if (maxC > 0.85 && sat > 0.55) {
      return 'skip';
    }
  }

  // Explicit semantic matches (user brief: pale stone on bridge, bark & leaves on trees, soil on banks)
  if (matchesAny(haystack, BARK_KEYWORDS)) return 'bark';
  if (matchesAny(haystack, LEAVES_KEYWORDS)) return 'leaves';
  if (matchesAny(haystack, SOIL_KEYWORDS)) return 'soil';
  if (matchesAny(haystack, STONE_KEYWORDS)) return 'pale_stone';
  if (matchesAny(haystack, SAND_KEYWORDS)) return 'sand';
  if (matchesAny(haystack, ASPHALT_KEYWORDS)) return 'asphalt';
  if (matchesAny(haystack, WOOD_KEYWORDS)) return 'wood';

  // Color + shape heuristics for unnamed meshes in Vice Bay / world builders
  if (input.colorHex !== undefined) {
    const { r, g, b } = colorToRgb01(input.colorHex);
    const isGreenish = g > r * 1.15 && g > b * 1.15 && g > 0.14 && g < 0.82;
    if (isGreenish) return 'leaves';

    const isWarmBrown = r > g * 1.12 && g >= b * 1.05 && r >= 0.18 && r <= 0.65 && g <= 0.48;
    if (isWarmBrown) {
      if (input.isTallCylinderLike) return 'bark';
      if (input.isFlatHorizontalLike) return 'soil';
      return 'wood';
    }

    const isSandy = r > 0.68 && g > 0.58 && b > 0.35 && r >= g && g > b * 1.12;
    if (isSandy && input.isFlatHorizontalLike) return 'sand';
  }

  return 'plaster';
}

function isVerticalRole(role: PolyHavenPbrRole): boolean {
  return role === 'bark' || role === 'plaster';
}

function shouldUseTrueTextureColor(role: PolyHavenPbrRole, origHex?: number): boolean {
  if (role === 'bark' || role === 'soil' || role === 'leaves') return true;
  if (role === 'pale_stone') {
    if (origHex === undefined) return true;
    // Let Poly Haven pale coral stone shine naturally on bridges/masonry instead of crushing to slate grey
    const { r, g, b } = colorToRgb01(origHex);
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const isNeutralGrey = maxC - minC < 0.22;
    return isNeutralGrey;
  }
  return false;
}

export interface UpgradeSharedMaterialOptions {
  repeatX?: number;
  repeatY?: number;
  useTextureColor?: boolean;
  dynamicWeatherRoughness?: boolean;
  preserveMetalness?: boolean;
}

export interface PolyHavenPbrSceneUpgrader {
  readonly anisotropy: number;
  upgradeSharedMaterial(
    mat: THREE.MeshStandardMaterial,
    role: PolyHavenPbrRole,
    options?: UpgradeSharedMaterialOptions
  ): THREE.MeshStandardMaterial;
  upgradeSceneFlatColors(scene: THREE.Scene): PolyHavenPbrStats;
  setNormalMapsEnabled(enabled: boolean): void;
  getNormalMapsEnabled(): boolean;
  setNormalMapScale(scale: number): void;
  getStats(): PolyHavenPbrStats;
  dispose(): void;
}

interface LoadedPair {
  diff: THREE.Texture | null;
  rough: THREE.Texture | null;
  normalGl: THREE.Texture | null;
}

const ALL_ROLES: PolyHavenPbrRole[] = [
  'pale_stone',
  'bark',
  'leaves',
  'soil',
  'asphalt',
  'plaster',
  'wood',
  'sand',
];

function createEmptyRoleCounts(): Record<PolyHavenPbrRole, number> {
  return {
    pale_stone: 0,
    bark: 0,
    leaves: 0,
    soil: 0,
    asphalt: 0,
    plaster: 0,
    wood: 0,
    sand: 0,
  };
}

/**
 * Loads each of the 8 CC0 Poly Haven 2K PBR texture pairs once (diffuse + roughness),
 * caches real-metre-tiled cloned textures & MeshStandardMaterials, and upgrades every
 * flat-color mesh in the scene without altering geometry or camera.
 */
export function createPolyHavenPbrSceneUpgrader(
  maxAnisotropy: number
): PolyHavenPbrSceneUpgrader {
  const anisotropy = clampPbrAnisotropy(maxAnisotropy);
  const hasDom = typeof document !== 'undefined';
  const loader = hasDom ? new THREE.TextureLoader() : null;
  if (loader) {
    loader.setCrossOrigin('anonymous');
  }

  const basePairs = new Map<PolyHavenPbrRole, LoadedPair>();
  const clonedTexCache = new Map<
    string,
    { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture | null }
  >();
  const upgradedMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const normalMappedMaterials = new Set<THREE.MeshStandardMaterial>();
  const ownedTextures: THREE.Texture[] = [];
  const ownedMaterials: THREE.MeshStandardMaterial[] = [];
  const failedUrls: string[] = [];
  const roleCounts = createEmptyRoleCounts();

  let loadedTextureCount = 0;
  let normalMapLoadedCount = 0;
  let upgradedMeshCount = 0;
  let upgradedMaterialCount = 0;
  let preservedAlphaTestCount = 0;
  let enforcedExistingTextureCount = 0;
  let fallbackRoughnessClampedCount = 0;
  let normalMapsEnabled = true;
  let normalMapScale = POLY_HAVEN_DEFAULT_NORMAL_SCALE;
  let disposed = false;

  const normalMappedRoles: PolyHavenPbrRole[] = ALL_ROLES.filter((r) =>
    Boolean(POLY_HAVEN_PBR_CATALOG[r].normalGlUrl)
  );
  const normalMapExpectedCount = normalMappedRoles.length;
  const expectedTextureCount = ALL_ROLES.length * 2 + normalMapExpectedCount;

  const createPlaceholderBaseTexture = (isColorMap: boolean): THREE.Texture => {
    const tex = new THREE.Texture();
    tex.colorSpace = isColorMap ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    ownedTextures.push(tex);
    return tex;
  };

  // Kick off one-time 2K CC0 loads from Poly Haven
  for (const role of ALL_ROLES) {
    const entry = POLY_HAVEN_PBR_CATALOG[role];
    const pair: LoadedPair = { diff: null, rough: null, normalGl: null };
    basePairs.set(role, pair);

    if (!loader) {
      pair.diff = createPlaceholderBaseTexture(true);
      pair.rough = createPlaceholderBaseTexture(false);
      if (entry.normalGlUrl) {
        pair.normalGl = createPlaceholderBaseTexture(false);
      }
      continue;
    }

    const diffTex = loader.load(
      entry.diffUrl,
      (loaded) => {
        if (disposed) {
          loaded.dispose();
          return;
        }
        configurePbrTexture(loaded, true, anisotropy, loaded.repeat.x, loaded.repeat.y);
        loadedTextureCount++;
        // Ensure all cached clones referencing this base image pick up the decoded bitmap
        for (const [key, cached] of clonedTexCache.entries()) {
          if (key.startsWith(`${role}:`)) {
            cached.map.source = loaded.source;
            cached.map.image = loaded.image;
            configurePbrTexture(cached.map, true, anisotropy, cached.map.repeat.x, cached.map.repeat.y);
          }
        }
      },
      undefined,
      () => {
        if (!failedUrls.includes(entry.diffUrl)) failedUrls.push(entry.diffUrl);
        console.warn(`[PolyHavenPBR] Failed to load 2K colour map: ${entry.diffUrl}`);
      }
    );
    configurePbrTexture(diffTex, true, anisotropy, 1, 1);
    pair.diff = diffTex;
    ownedTextures.push(diffTex);

    const roughTex = loader.load(
      entry.roughUrl,
      (loaded) => {
        if (disposed) {
          loaded.dispose();
          return;
        }
        configurePbrTexture(loaded, false, anisotropy, loaded.repeat.x, loaded.repeat.y);
        loadedTextureCount++;
        for (const [key, cached] of clonedTexCache.entries()) {
          if (key.startsWith(`${role}:`)) {
            cached.roughnessMap.source = loaded.source;
            cached.roughnessMap.image = loaded.image;
            configurePbrTexture(
              cached.roughnessMap,
              false,
              anisotropy,
              cached.roughnessMap.repeat.x,
              cached.roughnessMap.repeat.y
            );
          }
        }
      },
      undefined,
      () => {
        if (!failedUrls.includes(entry.roughUrl)) failedUrls.push(entry.roughUrl);
        console.warn(`[PolyHavenPBR] Failed to load 2K roughness map: ${entry.roughUrl}`);
      }
    );
    configurePbrTexture(roughTex, false, anisotropy, 1, 1);
    pair.rough = roughTex;
    ownedTextures.push(roughTex);

    if (entry.normalGlUrl) {
      const normalUrl = entry.normalGlUrl;
      const normalTex = loader.load(
        normalUrl,
        (loaded) => {
          if (disposed) {
            loaded.dispose();
            return;
          }
          // OpenGL normal maps are linear data — leave colorSpace as NoColorSpace
          configurePbrTexture(loaded, false, anisotropy, loaded.repeat.x, loaded.repeat.y);
          loadedTextureCount++;
          normalMapLoadedCount++;
          for (const [key, cached] of clonedTexCache.entries()) {
            if (key.startsWith(`${role}:`) && cached.normalMap) {
              cached.normalMap.source = loaded.source;
              cached.normalMap.image = loaded.image;
              configurePbrTexture(
                cached.normalMap,
                false,
                anisotropy,
                cached.normalMap.repeat.x,
                cached.normalMap.repeat.y
              );
            }
          }
        },
        undefined,
        () => {
          if (!failedUrls.includes(normalUrl)) failedUrls.push(normalUrl);
          console.warn(`[PolyHavenPBR] Failed to load 2K OpenGL normal map: ${normalUrl}`);
        }
      );
      configurePbrTexture(normalTex, false, anisotropy, 1, 1);
      pair.normalGl = normalTex;
      ownedTextures.push(normalTex);
    }
  }

  const registerNormalMappedMaterial = (
    mat: THREE.MeshStandardMaterial,
    normalMap: THREE.Texture | null
  ) => {
    if (!normalMap) return;
    mat.normalMap = normalMap;
    mat.normalMapType = THREE.TangentSpaceNormalMap;
    const s = normalMapsEnabled ? normalMapScale : 0;
    mat.normalScale.set(s, s);
    normalMappedMaterials.add(mat);
  };

  const getClonedTexturePair = (
    role: PolyHavenPbrRole,
    rawRepeatX: number,
    rawRepeatY: number
  ): { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture | null } => {
    const rx = roundRepeatBucket(rawRepeatX);
    const ry = roundRepeatBucket(rawRepeatY);
    const cacheKey = `${role}:${rx}:${ry}`;
    const existing = clonedTexCache.get(cacheKey);
    if (existing) return existing;

    const base = basePairs.get(role)!;
    const map = base.diff!.clone();
    configurePbrTexture(map, true, anisotropy, rx, ry);
    const roughnessMap = base.rough!.clone();
    configurePbrTexture(roughnessMap, false, anisotropy, rx, ry);

    let normalMap: THREE.Texture | null = null;
    if (base.normalGl) {
      normalMap = base.normalGl.clone();
      configurePbrTexture(normalMap, false, anisotropy, rx, ry);
      ownedTextures.push(normalMap);
    }

    ownedTextures.push(map, roughnessMap);
    const result = { map, roughnessMap, normalMap };
    clonedTexCache.set(cacheKey, result);
    return result;
  };

  const enforceExistingMaterialTextureSettings = (
    mat: THREE.MeshStandardMaterial,
    isAlphaCutout: boolean
  ): boolean => {
    let touched = false;
    if (mat.map) {
      mat.map.colorSpace = THREE.SRGBColorSpace;
      if (!isAlphaCutout) {
        mat.map.wrapS = THREE.RepeatWrapping;
        mat.map.wrapT = THREE.RepeatWrapping;
      }
      mat.map.anisotropy = Math.max(mat.map.anisotropy || 1, anisotropy);
      mat.map.needsUpdate = true;
      touched = true;
    }
    const dataMaps: (THREE.Texture | null)[] = [
      mat.roughnessMap,
      mat.normalMap,
      mat.metalnessMap,
      mat.aoMap,
      mat.bumpMap,
    ];
    for (const dataTex of dataMaps) {
      if (!dataTex) continue;
      dataTex.colorSpace = THREE.NoColorSpace;
      if (!isAlphaCutout) {
        dataTex.wrapS = THREE.RepeatWrapping;
        dataTex.wrapT = THREE.RepeatWrapping;
      }
      dataTex.anisotropy = Math.max(dataTex.anisotropy || 1, anisotropy);
      dataTex.needsUpdate = true;
      touched = true;
    }
    if (touched) {
      enforcedExistingTextureCount++;
    }
    return touched;
  };

  const getMeshBoundsSize = (mesh: THREE.Mesh): { x: number; y: number; z: number } => {
    const geo = mesh.geometry;
    if (!geo) return { x: 2, y: 2, z: 2 };
    if (!geo.boundingBox) {
      geo.computeBoundingBox();
    }
    const bb = geo.boundingBox;
    if (!bb) return { x: 2, y: 2, z: 2 };
    const sx = Math.max(0.1, (bb.max.x - bb.min.x) * Math.abs(mesh.scale.x));
    const sy = Math.max(0.1, (bb.max.y - bb.min.y) * Math.abs(mesh.scale.y));
    const sz = Math.max(0.1, (bb.max.z - bb.min.z) * Math.abs(mesh.scale.z));
    return { x: sx, y: sy, z: sz };
  };

  const upgradeSharedMaterial = (
    mat: THREE.MeshStandardMaterial,
    role: PolyHavenPbrRole,
    options?: UpgradeSharedMaterialOptions
  ): THREE.MeshStandardMaterial => {
    const rx = options?.repeatX ?? 1;
    const ry = options?.repeatY ?? 1;
    const pair = getClonedTexturePair(role, rx, ry);

    mat.map = pair.map;
    mat.roughnessMap = pair.roughnessMap;
    mat.roughness = 1.0;
    if (pair.normalMap) {
      registerNormalMappedMaterial(mat, pair.normalMap);
    }
    if (options?.useTextureColor) {
      mat.color.setHex(0xffffff);
    }
    if (!options?.preserveMetalness) {
      mat.metalness = Math.min(mat.metalness, role === 'asphalt' ? 0.08 : 0.06);
    }
    mat.userData.polyHavenPbrUpgraded = true;
    mat.userData.polyHavenPbrRole = role;
    mat.userData.polyHavenPbrAssetId = POLY_HAVEN_PBR_CATALOG[role].assetId;
    if (options?.dynamicWeatherRoughness) {
      mat.userData.polyHavenPbrDynamic = true;
    }
    mat.needsUpdate = true;
    upgradedMaterialCount++;
    roleCounts[role]++;
    return mat;
  };

  const buildUpgradedMaterial = (
    orig: THREE.Material,
    role: PolyHavenPbrRole,
    repeatX: number,
    repeatY: number
  ): THREE.MeshStandardMaterial => {
    const rx = roundRepeatBucket(repeatX);
    const ry = roundRepeatBucket(repeatY);

    let origColorHex = 0xffffff;
    let origMetalness = 0.04;
    let origEnvMapIntensity = 0.35;
    let origEmissiveHex = 0x000000;
    let origEmissiveIntensity = 0;

    if (orig instanceof THREE.MeshStandardMaterial) {
      origColorHex = orig.color.getHex();
      origMetalness = Math.min(orig.metalness, 0.25);
      origEnvMapIntensity = orig.envMapIntensity;
      origEmissiveHex = orig.emissive.getHex();
      origEmissiveIntensity = orig.emissiveIntensity;
    } else if (
      orig instanceof THREE.MeshLambertMaterial ||
      orig instanceof THREE.MeshPhongMaterial
    ) {
      origColorHex = orig.color.getHex();
      origEmissiveHex = orig.emissive.getHex();
      origEmissiveIntensity = orig.emissiveIntensity;
    } else if (orig instanceof THREE.MeshBasicMaterial) {
      origColorHex = orig.color.getHex();
    }

    const useTexColor = shouldUseTrueTextureColor(role, origColorHex);
    const tintHex = useTexColor ? 0xffffff : origColorHex;

    const matKey = [
      role,
      rx,
      ry,
      tintHex.toString(16),
      origMetalness.toFixed(2),
      orig.side,
      orig.transparent ? 1 : 0,
      orig.opacity.toFixed(2),
      orig.vertexColors ? 1 : 0,
      orig.polygonOffset ? 1 : 0,
      orig.polygonOffsetFactor,
      orig.polygonOffsetUnits,
      origEmissiveHex.toString(16),
      origEmissiveIntensity.toFixed(2),
    ].join('|');

    const cached = upgradedMatCache.get(matKey);
    if (cached) return cached;

    const pair = getClonedTexturePair(role, rx, ry);
    const nextMat = new THREE.MeshStandardMaterial({
      name: `ph_2k_${role}_${orig.name || 'flat'}`,
      color: tintHex,
      map: pair.map,
      roughnessMap: pair.roughnessMap,
      roughness: 1.0,
      metalness: origMetalness,
      envMapIntensity: origEnvMapIntensity,
      side: orig.side,
      transparent: orig.transparent,
      opacity: orig.opacity,
      depthWrite: orig.depthWrite,
      depthTest: orig.depthTest,
      vertexColors: orig.vertexColors,
      polygonOffset: orig.polygonOffset,
      polygonOffsetFactor: orig.polygonOffsetFactor,
      polygonOffsetUnits: orig.polygonOffsetUnits,
      emissive: origEmissiveHex,
      emissiveIntensity: origEmissiveIntensity,
      fog: 'fog' in orig && typeof orig.fog === 'boolean' ? orig.fog : true,
    });
    nextMat.userData.polyHavenPbrUpgraded = true;
    nextMat.userData.polyHavenPbrRole = role;
    nextMat.userData.polyHavenPbrAssetId = POLY_HAVEN_PBR_CATALOG[role].assetId;
    if (pair.normalMap) {
      registerNormalMappedMaterial(nextMat, pair.normalMap);
    }

    upgradedMatCache.set(matKey, nextMat);
    ownedMaterials.push(nextMat);
    upgradedMaterialCount++;
    return nextMat;
  };

  const upgradeSingleMaterial = (
    mesh: THREE.Mesh,
    mat: THREE.Material
  ): THREE.Material => {
    if (!mat) return mat;

    // Leave already-upgraded dynamic shared materials (terrain/weather wetness) untouched
    if (mat.userData?.polyHavenPbrDynamic) {
      return mat;
    }

    // If material was pre-upgraded as shared static material, clone with per-mesh real-metre repeat
    const presetRole = mat.userData?.polyHavenPbrRole as PolyHavenPbrRole | undefined;
    if (mat.userData?.polyHavenPbrUpgraded && presetRole) {
      const size = getMeshBoundsSize(mesh);
      const tileMeters = POLY_HAVEN_PBR_CATALOG[presetRole].tileMeters;
      const rep = computeRealMeterRepeat(size.x, size.y, size.z, tileMeters, isVerticalRole(presetRole));
      const upgraded = buildUpgradedMaterial(mat, presetRole, rep.x, rep.y);
      upgradedMeshCount++;
      roleCounts[presetRole]++;
      return upgraded;
    }

    // Keep custom shaders (including unified lagoon water shader) and clearcoat car paint / glass
    if (mat instanceof THREE.ShaderMaterial) return mat;
    if (mat.userData?.isUnifiedLagoonWaterShader) return mat;

    const isPhys = mat instanceof THREE.MeshPhysicalMaterial;
    const isPhysicalClearcoatOrGlass =
      isPhys && (mat.clearcoat > 0.2 || mat.transmission > 0.1 || mat.ior > 1.6);

    if (mat instanceof THREE.MeshStandardMaterial) {
      const hasAlphaCutout = mat.alphaTest > 0;
      const hasMap = Boolean(mat.map);
      const hasRoughMap = Boolean(mat.roughnessMap);

      // Preserve alphaTest cutout leaf cards & fences so Phase 2 shaped shadows remain intact
      if (hasAlphaCutout && hasMap) {
        enforceExistingMaterialTextureSettings(mat, true);
        if (!hasRoughMap) {
          const leafPair = getClonedTexturePair('leaves', 1, 1);
          mat.roughnessMap = leafPair.roughnessMap;
          mat.roughness = 1.0;
          mat.needsUpdate = true;
        }
        preservedAlphaTestCount++;
        return mat;
      }

      // Preserve existing textured PBR materials — enforce SRGBColorSpace on colour map only,
      // RepeatWrapping, and anisotropy 8.
      if (hasMap && hasRoughMap) {
        enforceExistingMaterialTextureSettings(mat, false);
        return mat;
      }

      // Preserve bark/procedural materials that already carry a real albedo + normal map;
      // just attach matching 2K roughnessMap & enforce color spaces/anisotropy.
      if (hasMap && !hasRoughMap) {
        enforceExistingMaterialTextureSettings(mat, false);
        const size = getMeshBoundsSize(mesh);
        const role = classifyMaterialSurfaceRole({
          meshName: mesh.name,
          parentName: mesh.parent?.name,
          materialName: mat.name,
          colorHex: mat.color.getHex(),
          emissiveIntensity: mat.emissive.getHex() === 0 ? 0 : mat.emissiveIntensity,
          transparent: mat.transparent,
          opacity: mat.opacity,
          alphaTest: mat.alphaTest,
          isPhysicalClearcoatOrGlass,
          isHighlyReflectiveMetal: mat.metalness >= 0.78 && mat.roughness <= 0.28,
        });
        if (role !== 'skip') {
          const tileMeters = POLY_HAVEN_PBR_CATALOG[role].tileMeters;
          const rep = computeRealMeterRepeat(size.x, size.y, size.z, tileMeters, isVerticalRole(role));
          const pair = getClonedTexturePair(role, rep.x, rep.y);
          mat.roughnessMap = pair.roughnessMap;
          mat.roughness = 1.0;
          if (pair.normalMap) {
            registerNormalMappedMaterial(mat, pair.normalMap);
          }
          mat.needsUpdate = true;
          roleCounts[role]++;
          upgradedMeshCount++;
        } else if (
          !isPhysicalClearcoatOrGlass &&
          !(mat.metalness >= 0.78 && mat.roughness <= 0.28) &&
          !mat.roughnessMap
        ) {
          const clamped = clampFallbackRoughness(mat.roughness);
          if (clamped !== mat.roughness) {
            mat.roughness = clamped;
            fallbackRoughnessClampedCount++;
          }
        }
        return mat;
      }
    }

    // Check if flat-color material should be upgraded
    const isStandard = mat instanceof THREE.MeshStandardMaterial;
    const isLambertOrPhong =
      mat instanceof THREE.MeshLambertMaterial || mat instanceof THREE.MeshPhongMaterial;
    const isBasic = mat instanceof THREE.MeshBasicMaterial;
    if (!isStandard && !isLambertOrPhong && !isBasic) return mat;

    // Skip already-mapped non-standard materials
    if ((isLambertOrPhong || isBasic) && mat.map) {
      mat.map.colorSpace = THREE.SRGBColorSpace;
      mat.map.anisotropy = Math.max(mat.map.anisotropy || 1, anisotropy);
      mat.map.needsUpdate = true;
      enforcedExistingTextureCount++;
      return mat;
    }

    const size = getMeshBoundsSize(mesh);
    const isTallCylinderLike =
      size.y > Math.max(size.x, size.z) * 2.1 && Math.max(size.x, size.z) <= 1.8;
    const isFlatHorizontalLike =
      size.y < Math.min(size.x, size.z) * 0.35 && Math.max(size.x, size.z) >= 2.0;

    const colorHex = isStandard || isLambertOrPhong || isBasic ? mat.color.getHex() : 0xffffff;
    const emissiveIntensity =
      (isStandard || isLambertOrPhong) && mat.emissive.getHex() !== 0
        ? mat.emissiveIntensity
        : 0;
    const isHighlyReflectiveMetal =
      isStandard && mat.metalness >= 0.78 && mat.roughness <= 0.28;

    const role = classifyMaterialSurfaceRole({
      meshName: mesh.name,
      parentName: mesh.parent?.name,
      materialName: mat.name,
      colorHex,
      emissiveIntensity,
      transparent: mat.transparent,
      opacity: mat.opacity,
      alphaTest: mat.alphaTest,
      isBasicMaterial: isBasic,
      isShaderMaterial: false,
      isPhysicalClearcoatOrGlass,
      isHighlyReflectiveMetal,
      isTallCylinderLike,
      isFlatHorizontalLike,
    });

    if (role === 'skip') return mat;

    const tileMeters = POLY_HAVEN_PBR_CATALOG[role].tileMeters;
    const rep = computeRealMeterRepeat(size.x, size.y, size.z, tileMeters, isVerticalRole(role));
    const upgraded = buildUpgradedMaterial(mat, role, rep.x, rep.y);
    upgradedMeshCount++;
    roleCounts[role]++;
    return upgraded;
  };

  const applyNormalScaleToAll = () => {
    const s = normalMapsEnabled ? normalMapScale : 0;
    for (const mat of normalMappedMaterials) {
      mat.normalScale.set(s, s);
      mat.needsUpdate = false;
    }
  };

  const setNormalMapsEnabled = (enabled: boolean) => {
    normalMapsEnabled = Boolean(enabled);
    applyNormalScaleToAll();
  };

  const getNormalMapsEnabled = () => normalMapsEnabled;

  const setNormalMapScale = (scale: number) => {
    normalMapScale = Number.isFinite(scale) ? Math.max(0, Math.min(3, scale)) : POLY_HAVEN_DEFAULT_NORMAL_SCALE;
    applyNormalScaleToAll();
  };

  const getStats = (): PolyHavenPbrStats => ({
    source: 'Poly Haven',
    license: 'CC0',
    resolution: '2k',
    anisotropy,
    stoneTileMeters: POLY_HAVEN_PBR_CATALOG.pale_stone.tileMeters,
    totalTexturePairs: ALL_ROLES.length,
    loadedTextureCount,
    expectedTextureCount,
    normalMappedRoles: [...normalMappedRoles],
    normalMapFormat: 'OpenGL (nor_gl)',
    normalMapColorSpace: THREE.NoColorSpace,
    normalMapScale: normalMapsEnabled ? normalMapScale : 0,
    normalMapsEnabled,
    normalMapLoadedCount,
    normalMapExpectedCount,
    normalMappedMaterialCount: normalMappedMaterials.size,
    fallbackRoughnessClampedCount,
    failedUrls: [...failedUrls],
    upgradedMeshCount,
    upgradedMaterialCount,
    preservedAlphaTestCount,
    enforcedExistingTextureCount,
    roleCounts: { ...roleCounts },
    credits: ALL_ROLES.map((r) => POLY_HAVEN_PBR_CATALOG[r].credit),
  });

  const upgradeSceneFlatColors = (scene: THREE.Scene): PolyHavenPbrStats => {
    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (Array.isArray(obj.material)) {
        let changed = false;
        const nextArr = obj.material.map((m) => {
          const next = upgradeSingleMaterial(obj, m);
          if (next !== m) changed = true;
          return next;
        });
        if (changed) obj.material = nextArr;
      } else if (obj.material) {
        const next = upgradeSingleMaterial(obj, obj.material);
        if (next !== obj.material) {
          obj.material = next;
        }
      }
    });
    return getStats();
  };

  const dispose = () => {
    disposed = true;
    normalMappedMaterials.clear();
    for (const mat of ownedMaterials) {
      mat.dispose();
    }
    ownedMaterials.length = 0;
    for (const tex of ownedTextures) {
      tex.dispose();
    }
    ownedTextures.length = 0;
    clonedTexCache.clear();
    upgradedMatCache.clear();
    basePairs.clear();
  };

  return {
    anisotropy,
    upgradeSharedMaterial,
    upgradeSceneFlatColors,
    setNormalMapsEnabled,
    getNormalMapsEnabled,
    setNormalMapScale,
    getStats,
    dispose,
  };
}
