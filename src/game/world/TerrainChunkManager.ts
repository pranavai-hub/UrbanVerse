import * as THREE from 'three';
import {
  CHUNK_SIZE_METERS,
  ISLAND_RIVERS,
  ISLAND_SETTLEMENTS,
  ISLAND_WORLD_BOUNDS,
  LAKEWOOD_BASIN_SPEC,
  MISTWOOD_SANCTUARY_LAKE_SPEC,
  SILVERHORN_ALPINE_LAKE_SPEC,
  TerrainBiome,
  ZENITH_LAKE_SPEC,
  getCoastlineSignedDistance,
  sampleBiomeAndHeight,
} from './islandGeography';
import { ISLAND_HIGHWAY_SEGMENTS } from '../navigation/GPSManager';
import { RoadSurfaceCategory, getRoadCategorySpec } from '../navigation/roadNetworkAudit';
import {
  HIGHWAY_INTERCHANGES,
  HIGHWAY_SERVICE_PLAZAS,
  HIGHWAY_TOLL_PLAZAS,
} from '../navigation/highwayNetwork';
import {
  ISLAND_MOUNTAIN_PASSES,
  getBridgeStructureForSegment,
  getTunnelStructureForSegment,
} from './bridgesTunnelsPasses';
import {
  RAILWAY_CORRIDORS,
  RAILWAY_STATIONS,
} from '../transport/railwayMetroNetwork';
import { ISLAND_MARINE_FACILITIES } from '../transport/marineNetwork';
import {
  PolyHavenPbrSceneUpgrader,
  configurePbrTexture,
} from './polyHavenPbrLibrary';

export type ChunkLodLevel = 0 | 1 | 2;

interface LoadedTerrainChunk {
  key: string;
  cx: number;
  cz: number;
  lod: ChunkLodLevel;
  group: THREE.Group;
  disposables: THREE.BufferGeometry[];
}

export interface TerrainStreamingStats {
  loadedChunksCount: number;
  lod0Count: number;
  lod1Count: number;
  lod2Count: number;
  playerChunkX: number;
  playerChunkZ: number;
  playerElevationM: number;
  playerBiome: TerrainBiome;
}

const STREAM_RADIUS_CHUNKS = 4; // 9x9 chunks (~4.6 km x 4.6 km live terrain around player)
const UNLOAD_RADIUS_CHUNKS = 5;

// Shared scratch objects for zero-GC vegetation population
const _vegDummy = new THREE.Object3D();
const _vegColor = new THREE.Color();
const _vegUpperColor = new THREE.Color();

const BIOME_COLORS: Record<TerrainBiome, THREE.Color> = {
  ocean: new THREE.Color(0x0c4a6e),
  beach: new THREE.Color(0xe7c88a),
  wetland: new THREE.Color(0x3a6f62),
  grassland: new THREE.Color(0x558b3e),
  urban: new THREE.Color(0x475569),
  road: new THREE.Color(0x27303f),
  farmland: new THREE.Color(0x65a30d),
  forest: new THREE.Color(0x166534),
  highland: new THREE.Color(0x3f6212),
  alpine_rock: new THREE.Color(0x64748b),
  alpine_snow: new THREE.Color(0xf1f5f9),
  river_lake: new THREE.Color(0x1e3a5f),
};

function createTerrainDetailTextures(): {
  albedoMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  normalMap: THREE.CanvasTexture | null;
  oceanWaveMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') {
    return { albedoMap: null, roughnessMap: null, normalMap: null, oceanWaveMap: null };
  }

  // 1. Seamless procedural terrain PBR grain (subtle neutral albedo variation + linear roughness + tangent-space normal)
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');

  const heightBuf = new Float32Array(size * size);

  if (aCtx && rCtx && nCtx) {
    const aImg = aCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const h1 = chunkHash(x >> 2, y >> 2, 19);
        const h2 = chunkHash(x, y, 73);
        const macro = Math.sin((x / size) * Math.PI * 4) * Math.cos((y / size) * Math.PI * 4) * 0.5 + 0.5;
        const h = h1 * 0.55 + h2 * 0.3 + macro * 0.15;
        heightBuf[y * size + x] = h;
        // Neutral light-gray grain around 224..255 so vertex colors stay accurate while gaining crisp micro-contrast
        const grain = Math.round(224 + h * 31);
        aImg.data[idx] = grain;
        aImg.data[idx + 1] = grain;
        aImg.data[idx + 2] = grain;
        aImg.data[idx + 3] = 255;

        const roughVal = Math.round(198 + (h1 * 0.6 + h2 * 0.4) * 54);
        rImg.data[idx] = roughVal;
        rImg.data[idx + 1] = roughVal;
        rImg.data[idx + 2] = roughVal;
        rImg.data[idx + 3] = 255;
      }
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const hL = heightBuf[y * size + ((x - 1 + size) % size)];
        const hR = heightBuf[y * size + ((x + 1) % size)];
        const hU = heightBuf[((y - 1 + size) % size) * size + x];
        const hD = heightBuf[((y + 1) % size) * size + x];
        const dx = (hL - hR) * 1.9;
        const dy = (hU - hD) * 1.9;
        const invLen = 1 / Math.hypot(dx, dy, 1);
        nImg.data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;
      }
    }
    aCtx.putImageData(aImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(16, 16);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(16, 16);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(16, 16);

  // 2. Seamless animated ocean wave height/albedo sheen pattern
  const waveCanvas = document.createElement('canvas');
  waveCanvas.width = 256;
  waveCanvas.height = 256;
  const wCtx = waveCanvas.getContext('2d');
  if (wCtx) {
    const wImg = wCtx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const idx = (y * 256 + x) * 4;
        const u = (x / 256) * Math.PI * 2;
        const v = (y / 256) * Math.PI * 2;
        const swell =
          Math.sin(u * 4 + Math.cos(v * 2) * 0.8) * 0.45 +
          Math.sin(v * 6 - u * 2) * 0.35 +
          Math.cos((u + v) * 8) * 0.2;
        const t = Math.max(0, Math.min(1, swell * 0.5 + 0.5));
        wImg.data[idx] = Math.round(12 + t * 28);
        wImg.data[idx + 1] = Math.round(88 + t * 52);
        wImg.data[idx + 2] = Math.round(138 + t * 58);
        wImg.data[idx + 3] = 255;
      }
    }
    wCtx.putImageData(wImg, 0, 0);
  }
  const oceanWaveMap = new THREE.CanvasTexture(waveCanvas);
  oceanWaveMap.colorSpace = THREE.SRGBColorSpace;
  oceanWaveMap.wrapS = THREE.RepeatWrapping;
  oceanWaveMap.wrapT = THREE.RepeatWrapping;
  oceanWaveMap.repeat.set(42, 42);

  return { albedoMap, roughnessMap, normalMap, oceanWaveMap };
}

function chunkHash(cx: number, cz: number, idx: number): number {
  let n =
    Math.imul(cx + 911, 374761393) +
    Math.imul(cz + 1777, 668265263) +
    Math.imul(idx + 313, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n >>> 0) / 4294967296;
}

function getDesiredLod(distChunks: number): ChunkLodLevel {
  if (distChunks <= 1) return 0;
  if (distChunks <= 2) return 1;
  return 2;
}

function getSegmentsForLod(lod: ChunkLodLevel, isSoftwareGl: boolean): number {
  if (lod === 0) return isSoftwareGl ? 24 : 32;
  if (lod === 1) return isSoftwareGl ? 10 : 14;
  return 6;
}

function sampleChunkTerrainVertex(wx: number, wz: number): { height: number; biome: TerrainBiome } {
  const sample = sampleBiomeAndHeight(wx, wz);
  const r = Math.hypot(wx, wz);
  // Keep Vice Bay downtown paved block interior cleanly below Vice Bay's Y = 0 slab
  if (r < 128) {
    return { height: -0.26, biome: sample.biome };
  }
  if (r < 240) {
    const t = (r - 128) / (240 - 128);
    const smoothT = t * t * (3 - 2 * t);
    return {
      height: -0.26 + (sample.height - -0.26) * smoothT,
      biome: sample.biome,
    };
  }
  // Keep Metrovale (8.0m), Sunridge Hills (28.0m), and Ironridge Industrial Zone (6.0m) chunk vertices
  // slightly below their custom 3D urban/suburban/industrial aprons so coplanar meshes never Z-fight
  if (Math.abs(wx - -2400) < 232 && Math.abs(wz - -5400) < 228) {
    return { height: 8.0 - 0.18, biome: sample.biome };
  }
  if (Math.abs(wx - -13600) < 232 && Math.abs(wz - 5400) < 228) {
    return { height: 28.0 - 0.18, biome: sample.biome };
  }
  if (Math.abs(wx - -1100) < 242 && Math.abs(wz - -3300) < 236) {
    return { height: 6.0 - 0.18, biome: sample.biome };
  }
  if (Math.abs(wx - -1550) < 242 && Math.abs(wz - -7500) < 238) {
    // Recess Paradise Beach terrain below bespoke 2.2m coastal terrace & 1.55m turquoise resort lagoon
    return { height: wx > -1398 ? 0.55 : 2.2 - 0.18, biome: 'beach' };
  }
  if (Math.abs(wx - -6400) < 240 && Math.abs(wz - -7200) < 238) {
    // Recess Evergreen Forest terrain slightly below bespoke 48.0m forest floor, river valley & woodland lake
    return { height: 48.0 - 0.18, biome: 'forest' };
  }
  if (Math.abs(wx - -11400) < 240 && Math.abs(wz - -8900) < 238) {
    // Recess Frostpeak Mountains terrain slightly below bespoke 395.0m alpine plateau, glacier valley & glacial lake
    return { height: 395.0 - 0.18, biome: 'alpine_snow' };
  }
  if (Math.abs(wx - -10400) < 268 && wz > -5685 && wz < -5095) {
    // Recess Zenith Lake terrain cleanly below bespoke 25.0m waterfront plateau, North Marina Cove & Mirror Island (Phase 18)
    return { height: 25.0 - 0.32, biome: 'grassland' };
  }
  if (Math.abs(wx - -17200) < 242 && Math.abs(wz - -7050) < 242) {
    // Recess Riverview Town terrain slightly below bespoke 12.0m riverside plateau & channel (Phase 19)
    return { height: 12.0 - 0.18, biome: 'grassland' };
  }
  if (Math.abs(wx - -17400) < 452 && Math.abs(wz - -2400) < 312) {
    // Recess UrbanVerse International Airport terrain slightly below flat 12.0m dual-runway airfield (Phase 20)
    return { height: 12.0 - 0.18, biome: 'urban' };
  }
  if (wx > -21655 && wx < -21158 && Math.abs(wz - -800) < 242) {
    // Recess Westridge Cliffs terrain cleanly below bespoke 46.0m coastal cliff plateau & 42.4m sea cave cove (Phase 21)
    return { height: wx < -21588 ? 38.0 : 46.0 - 0.24, biome: 'highland' };
  }
  if (wx > -19515 && wx < -18958 && Math.abs(wz - 5200) < 242) {
    // Recess Oceanview Bay terrain cleanly below bespoke 4.0m waterfront plateau & 3.18m bay marina basin (Phase 22)
    return { height: wx < -19388 ? 2.4 : 4.0 - 0.24, biome: 'beach' };
  }
  if (Math.abs(wx - -10200) < 242 && wz > 9358 && wz < 9915) {
    // Recess Silver Sands Beach terrain cleanly below bespoke 2.5m white-sand beach terrace & 1.88m ocean surf (Phase 23)
    return { height: wz > 9782 ? 1.1 : 2.5 - 0.24, biome: 'beach' };
  }
  if (Math.abs(wx - -6600) < 252 && Math.abs(wz - 4600) < 252) {
    // Recess Dreamland Entertainment terrain cleanly below bespoke 12.0m amusement midway & water park (Phase 24)
    return { height: 12.0 - 0.24, biome: 'urban' };
  }
  if (Math.abs(wx - -3600) < 272 && Math.abs(wz - 6600) < 272) {
    // Recess Greenfield Farms terrain cleanly below bespoke 7.0m rural fields, silos & market crossroads (Phase 25)
    return { height: 7.0 - 0.24, biome: 'farmland' };
  }
  if (Math.abs(wx - -100) < 282 && wz > 7148 && wz < 7785) {
    // Recess Port Royale Harbor terrain cleanly below bespoke 2.5m concrete terminal apron & 1.55m deep-water basin (Phase 26)
    return { height: wz > 7532 ? 0.55 : 2.5 - 0.24, biome: 'urban' };
  }
  if (Math.abs(wx - 420) < 262 && Math.abs(wz - 3600) < 252) {
    // Recess Eastern Frontier terrain cleanly below bespoke 4.5m frontier plateau, stream, pond & settlements (Phase 27)
    return { height: 4.5 - 0.24, biome: 'grassland' };
  }
  return { height: sample.height, biome: sample.biome };
}

/**
 * TerrainChunkManager — True 512 m × 512 m procedural terrain chunk streaming & LOD engine
 * covering the 500 km² (29,200 m × 29,000 m) Urbanverse Island.
 *
 * Features:
 * - Dynamic loading/unloading of chunks around the player with incremental frame budget (no hitches)
 * - 3 LOD tiers (LOD 0 / LOD 1 / LOD 2) with downward border skirts for zero seam cracks
 * - Vertex-colored biomes (beaches, forests, farmlands, alpine rocks, Frostpeak snowcaps, graded road beds)
 * - Moving 6.4 km surrounding Ocean Water surface + elevated Lake/River water meshes
 * - Instanced Pine & Palm trees in LOD 0 chunks
 * - Physical 3D Highway Bridge spans, Tunnel Portals, and Airport Runways
 */
export class TerrainChunkManager {
  private readonly rootGroup = new THREE.Group();
  private readonly chunks = new Map<string, LoadedTerrainChunk>();
  private readonly oceanMesh: THREE.Mesh;

  // Shared materials (created once, reused across all chunks)
  private readonly terrainMaterial: THREE.MeshStandardMaterial;
  private readonly bridgeDeckMaterial: THREE.MeshStandardMaterial;
  private readonly asphaltRoadMaterial: THREE.MeshStandardMaterial;
  private readonly concreteRoadMaterial: THREE.MeshStandardMaterial;
  private readonly ruralRoadMaterial: THREE.MeshStandardMaterial;
  private readonly dirtRoadMaterial: THREE.MeshStandardMaterial;
  private readonly highwayStripeMaterial: THREE.MeshBasicMaterial;
  private readonly roadEdgeLineMaterial: THREE.MeshBasicMaterial;
  private readonly sidewalkCurbMaterial: THREE.MeshStandardMaterial;
  private readonly railwayMaterial: THREE.MeshStandardMaterial;
  private readonly bridgePylonMaterial: THREE.MeshStandardMaterial;
  private readonly tunnelPortalMaterial: THREE.MeshStandardMaterial;
  private readonly freshwaterMaterial: THREE.MeshStandardMaterial;
  private readonly runwayMaterial: THREE.MeshStandardMaterial;
  private readonly pineCanopyMat: THREE.MeshStandardMaterial;
  private readonly pineUpperMat: THREE.MeshStandardMaterial;
  private readonly trunkMat: THREE.MeshStandardMaterial;
  private readonly rockMat: THREE.MeshStandardMaterial;
  private readonly landmarkFacadeMaterial: THREE.MeshStandardMaterial;
  private readonly landmarkGlassMaterial: THREE.MeshStandardMaterial;
  private readonly landmarkAccentMaterial: THREE.MeshStandardMaterial;
  private readonly landmarkWhiteMaterial: THREE.MeshStandardMaterial;
  private readonly jerseyMedianMaterial: THREE.MeshStandardMaterial;
  private readonly guardrailMaterial: THREE.MeshStandardMaterial;
  private readonly highwaySignGreenMaterial: THREE.MeshStandardMaterial;
  private readonly plazaCanopyMaterial: THREE.MeshStandardMaterial;
  private readonly bridgeSteelMaterial: THREE.MeshStandardMaterial;
  private readonly bridgeTimberMaterial: THREE.MeshStandardMaterial;
  private readonly tunnelAmberLightMaterial: THREE.MeshBasicMaterial;
  private readonly mountainChevronMaterial: THREE.MeshBasicMaterial;
  private readonly railSteelMaterial: THREE.MeshStandardMaterial;
  private readonly railSleeperMaterial: THREE.MeshStandardMaterial;
  private readonly railSignalGreenMaterial: THREE.MeshBasicMaterial;
  private readonly terrainAlbedoMap: THREE.CanvasTexture | null;
  private readonly terrainRoughnessMap: THREE.CanvasTexture | null;
  private readonly terrainNormalMap: THREE.CanvasTexture | null;
  private readonly oceanWaveMap: THREE.CanvasTexture | null;
  private hasExternalOceanMaterial = false;
  private usesPolyHavenRoughness = false;
  private lastWeatherWetness = 0;

  // Shared unit geometries for composite 3-part instanced trees, boulders, highway barriers & rail sleepers
  private readonly pineCanopyGeo: THREE.ConeGeometry;
  private readonly pineUpperGeo: THREE.ConeGeometry;
  private readonly trunkGeo: THREE.CylinderGeometry;
  private readonly rockGeo: THREE.DodecahedronGeometry;
  private readonly jerseyBarrierGeo: THREE.BoxGeometry;
  private readonly guardrailSegmentGeo: THREE.BoxGeometry;
  private readonly railSleeperGeo: THREE.BoxGeometry;

  private lastPlayerChunkX = Number.NaN;
  private lastPlayerChunkZ = Number.NaN;
  private firstTick = true;
  private lastStats: TerrainStreamingStats = {
    loadedChunksCount: 0,
    lod0Count: 0,
    lod1Count: 0,
    lod2Count: 0,
    playerChunkX: 0,
    playerChunkZ: 0,
    playerElevationM: 0,
    playerBiome: 'urban',
  };

  constructor(scene: THREE.Scene) {
    this.rootGroup.name = 'urbanverse_2000km2_terrain_chunks';
    scene.add(this.rootGroup);

    const { albedoMap, roughnessMap, normalMap, oceanWaveMap } = createTerrainDetailTextures();
    this.terrainAlbedoMap = albedoMap;
    this.terrainRoughnessMap = roughnessMap;
    this.terrainNormalMap = normalMap;
    this.oceanWaveMap = oceanWaveMap;

    this.terrainMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: albedoMap,
      roughnessMap,
      normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.92,
      metalness: 0.03,
      flatShading: false,
    });

    this.bridgeDeckMaterial = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.65,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.asphaltRoadMaterial = new THREE.MeshStandardMaterial({
      color: 0x263140,
      roughness: 0.68,
      metalness: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.concreteRoadMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.74,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.ruralRoadMaterial = new THREE.MeshStandardMaterial({
      color: 0x7c6a52,
      roughness: 0.88,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.dirtRoadMaterial = new THREE.MeshStandardMaterial({
      color: 0x8a6d4b,
      roughness: 0.94,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.highwayStripeMaterial = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    this.roadEdgeLineMaterial = new THREE.MeshBasicMaterial({
      color: 0xf1f5f9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    this.sidewalkCurbMaterial = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.82,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.railwayMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.78,
      metalness: 0.32,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.bridgePylonMaterial = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.5,
      metalness: 0.45,
    });

    this.tunnelPortalMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.15,
    });

    this.freshwaterMaterial = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.16,
      metalness: 0.2,
      transparent: true,
      opacity: 0.88,
    });

    this.runwayMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
      metalness: 0.12,
    });

    this.pineCanopyMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.86,
      metalness: 0.02,
    });

    this.pineUpperMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.82,
      metalness: 0.02,
    });

    this.trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
      metalness: 0.02,
    });

    this.rockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.9,
      metalness: 0.05,
    });

    this.landmarkFacadeMaterial = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.45,
      metalness: 0.35,
    });

    this.landmarkGlassMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.85,
    });

    this.landmarkAccentMaterial = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.65,
      metalness: 0.1,
    });

    this.landmarkWhiteMaterial = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.35,
      metalness: 0.15,
    });

    this.jerseyMedianMaterial = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.78,
      metalness: 0.08,
    });

    this.guardrailMaterial = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.42,
      metalness: 0.58,
    });

    this.highwaySignGreenMaterial = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.48,
      metalness: 0.12,
    });

    this.plazaCanopyMaterial = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.35,
      metalness: 0.25,
    });

    this.bridgeSteelMaterial = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.42,
      metalness: 0.55,
    });

    this.bridgeTimberMaterial = new THREE.MeshStandardMaterial({
      color: 0x78553a,
      roughness: 0.88,
      metalness: 0.04,
    });

    this.tunnelAmberLightMaterial = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
    });

    this.mountainChevronMaterial = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
    });

    this.pineCanopyGeo = new THREE.ConeGeometry(2.9, 6.2, 6);
    this.pineCanopyGeo.translate(0, 5.2, 0);
    this.pineUpperGeo = new THREE.ConeGeometry(2.0, 5.4, 6);
    this.pineUpperGeo.translate(0, 8.6, 0);
    this.trunkGeo = new THREE.CylinderGeometry(0.42, 0.58, 3.0, 5);
    this.trunkGeo.translate(0, 1.5, 0);
    this.rockGeo = new THREE.DodecahedronGeometry(1.6, 0);
    this.rockGeo.scale(1.25, 0.72, 1.0);
    this.rockGeo.translate(0, 0.55, 0);
    this.railSteelMaterial = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.82,
    });
    this.railSleeperMaterial = new THREE.MeshStandardMaterial({
      color: 0x574332,
      roughness: 0.9,
      metalness: 0.05,
    });
    this.railSignalGreenMaterial = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    this.jerseyBarrierGeo = new THREE.BoxGeometry(0.58, 0.88, 9.6);
    this.jerseyBarrierGeo.translate(0, 0.44, 0);
    this.guardrailSegmentGeo = new THREE.BoxGeometry(0.22, 0.72, 9.6);
    this.guardrailSegmentGeo.translate(0, 0.46, 0);
    this.railSleeperGeo = new THREE.BoxGeometry(2.7, 0.16, 0.32);
    this.railSleeperGeo.translate(0, 0.08, 0);

    // Massive surrounding Ocean Water Mesh that follows player across the 500 km² island
    const oceanGeo = new THREE.PlaneGeometry(7600, 7600, 48, 48);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0b5d8a,
      map: this.oceanWaveMap,
      roughness: 0.24,
      metalness: 0.25,
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.set(0, ISLAND_WORLD_BOUNDS.waterSurfaceY - 0.035, 0);
    this.oceanMesh.receiveShadow = true;
    this.rootGroup.add(this.oceanMesh);
  }

  private buildChunkGeometry(cx: number, cz: number, segs: number): THREE.BufferGeometry {
    const startX = cx * CHUNK_SIZE_METERS;
    const startZ = cz * CHUNK_SIZE_METERS;
    const stride = segs + 1;

    // Main grid + 4 edge skirts (so LOD 0 <-> LOD 1/2 borders never show sky cracks)
    const gridVertCount = stride * stride;
    const skirtVertCount = stride * 4 * 2;
    const totalVerts = gridVertCount + skirtVertCount;

    const positions = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const indices: number[] = [];

    const heights = new Float32Array(gridVertCount);
    const step = CHUNK_SIZE_METERS / segs;

    for (let iz = 0; iz <= segs; iz++) {
      for (let ix = 0; ix <= segs; ix++) {
        const idx = iz * stride + ix;
        const wx = startX + ix * step;
        const wz = startZ + iz * step;
        const { height, biome } = sampleChunkTerrainVertex(wx, wz);
        heights[idx] = height;

        positions[idx * 3] = ix * step;
        positions[idx * 3 + 1] = height;
        positions[idx * 3 + 2] = iz * step;
        uvs[idx * 2] = ix / segs;
        uvs[idx * 2 + 1] = iz / segs;

        const baseColor = BIOME_COLORS[biome];
        // Subtle natural macro variation by altitude/coords
        const shade =
          biome === 'road' || biome === 'urban'
            ? 1.0
            : 0.92 + (Math.sin(wx * 0.017) * Math.cos(wz * 0.017) + 1) * 0.08;
        colors[idx * 3] = Math.min(1, baseColor.r * shade);
        colors[idx * 3 + 1] = Math.min(1, baseColor.g * shade);
        colors[idx * 3 + 2] = Math.min(1, baseColor.b * shade);
      }
    }

    for (let iz = 0; iz < segs; iz++) {
      for (let ix = 0; ix < segs; ix++) {
        const a = iz * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    // Build 12m downward seam-hiding skirts along all 4 chunk edges
    let vCursor = gridVertCount;
    const addSkirtEdge = (getGridIndex: (k: number) => number, flipWinding: boolean) => {
      const baseCursor = vCursor;
      for (let k = 0; k <= segs; k++) {
        const gIdx = getGridIndex(k);
        const gx = positions[gIdx * 3];
        const gy = positions[gIdx * 3 + 1];
        const gz = positions[gIdx * 3 + 2];

        // Top copy matching edge
        positions[vCursor * 3] = gx;
        positions[vCursor * 3 + 1] = gy;
        positions[vCursor * 3 + 2] = gz;
        uvs[vCursor * 2] = uvs[gIdx * 2];
        uvs[vCursor * 2 + 1] = uvs[gIdx * 2 + 1];
        colors[vCursor * 3] = colors[gIdx * 3];
        colors[vCursor * 3 + 1] = colors[gIdx * 3 + 1];
        colors[vCursor * 3 + 2] = colors[gIdx * 3 + 2];
        vCursor++;

        // Bottom drop copy (-12m)
        positions[vCursor * 3] = gx;
        positions[vCursor * 3 + 1] = gy - 12;
        positions[vCursor * 3 + 2] = gz;
        uvs[vCursor * 2] = uvs[gIdx * 2];
        uvs[vCursor * 2 + 1] = uvs[gIdx * 2 + 1];
        colors[vCursor * 3] = colors[gIdx * 3] * 0.7;
        colors[vCursor * 3 + 1] = colors[gIdx * 3 + 1] * 0.7;
        colors[vCursor * 3 + 2] = colors[gIdx * 3 + 2] * 0.7;
        vCursor++;
      }
      for (let k = 0; k < segs; k++) {
        const t0 = baseCursor + k * 2;
        const b0 = t0 + 1;
        const t1 = t0 + 2;
        const b1 = t0 + 3;
        if (flipWinding) {
          indices.push(t0, t1, b0, t1, b1, b0);
        } else {
          indices.push(t0, b0, t1, t1, b0, b1);
        }
      }
    };

    addSkirtEdge((k) => k, false); // North edge (iz = 0)
    addSkirtEdge((k) => segs * stride + k, true); // South edge (iz = segs)
    addSkirtEdge((k) => k * stride, true); // West edge (ix = 0)
    addSkirtEdge((k) => k * stride + segs, false); // East edge (ix = segs)

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  private buildChunk(cx: number, cz: number, lod: ChunkLodLevel, isSoftwareGl: boolean): LoadedTerrainChunk {
    const key = `${cx},${cz}`;
    const group = new THREE.Group();
    group.name = `terrain_chunk_${cx}_${cz}_lod${lod}`;
    const worldStartX = cx * CHUNK_SIZE_METERS;
    const worldStartZ = cz * CHUNK_SIZE_METERS;
    group.position.set(worldStartX, 0, worldStartZ);

    const disposables: THREE.BufferGeometry[] = [];
    const segs = getSegmentsForLod(lod, isSoftwareGl);

    const terrainGeo = this.buildChunkGeometry(cx, cz, segs);
    disposables.push(terrainGeo);
    const terrainMesh = new THREE.Mesh(terrainGeo, this.terrainMaterial);
    terrainMesh.receiveShadow = true;
    group.add(terrainMesh);

    const chunkCenterX = worldStartX + CHUNK_SIZE_METERS * 0.5;
    const chunkCenterZ = worldStartZ + CHUNK_SIZE_METERS * 0.5;

    // Exact sloped river water ribbons for all rivers passing through this chunk
    this.populateChunkRivers(group, worldStartX, worldStartZ, disposables);

    // Zenith Lake exact decorative basin sheet if chunk overlaps Zenith Lake
    if (
      Math.abs(chunkCenterX - ZENITH_LAKE_SPEC.cx) < ZENITH_LAKE_SPEC.rx + CHUNK_SIZE_METERS &&
      Math.abs(chunkCenterZ - ZENITH_LAKE_SPEC.cz) < ZENITH_LAKE_SPEC.rz + CHUNK_SIZE_METERS
    ) {
      const zGeo = new THREE.CircleGeometry(ZENITH_LAKE_SPEC.rx * 0.92, 24);
      zGeo.rotateX(-Math.PI / 2);
      disposables.push(zGeo);
      const zMesh = new THREE.Mesh(zGeo, this.freshwaterMaterial);
      zMesh.position.set(
        ZENITH_LAKE_SPEC.cx - worldStartX,
        ZENITH_LAKE_SPEC.waterSurfaceY,
        ZENITH_LAKE_SPEC.cz - worldStartZ
      );
      group.add(zMesh);
    }

    // Lakewood Basin exact sheet
    if (
      Math.abs(chunkCenterX - LAKEWOOD_BASIN_SPEC.cx) < LAKEWOOD_BASIN_SPEC.rx + CHUNK_SIZE_METERS &&
      Math.abs(chunkCenterZ - LAKEWOOD_BASIN_SPEC.cz) < LAKEWOOD_BASIN_SPEC.rz + CHUNK_SIZE_METERS
    ) {
      const lGeo = new THREE.CircleGeometry(LAKEWOOD_BASIN_SPEC.rx * 0.9, 24);
      lGeo.rotateX(-Math.PI / 2);
      disposables.push(lGeo);
      const lMesh = new THREE.Mesh(lGeo, this.freshwaterMaterial);
      lMesh.position.set(
        LAKEWOOD_BASIN_SPEC.cx - worldStartX,
        LAKEWOOD_BASIN_SPEC.waterSurfaceY,
        LAKEWOOD_BASIN_SPEC.cz - worldStartZ
      );
      group.add(lMesh);
    }

    // Silverhorn Alpine Glacial Lake exact sheet
    if (
      Math.abs(chunkCenterX - SILVERHORN_ALPINE_LAKE_SPEC.cx) < SILVERHORN_ALPINE_LAKE_SPEC.rx + CHUNK_SIZE_METERS &&
      Math.abs(chunkCenterZ - SILVERHORN_ALPINE_LAKE_SPEC.cz) < SILVERHORN_ALPINE_LAKE_SPEC.rz + CHUNK_SIZE_METERS
    ) {
      const sGeo = new THREE.CircleGeometry(SILVERHORN_ALPINE_LAKE_SPEC.rx * 0.9, 24);
      sGeo.rotateX(-Math.PI / 2);
      disposables.push(sGeo);
      const sMesh = new THREE.Mesh(sGeo, this.freshwaterMaterial);
      sMesh.position.set(
        SILVERHORN_ALPINE_LAKE_SPEC.cx - worldStartX,
        SILVERHORN_ALPINE_LAKE_SPEC.waterSurfaceY,
        SILVERHORN_ALPINE_LAKE_SPEC.cz - worldStartZ
      );
      group.add(sMesh);
    }

    // Mistwood Sanctuary Delta Lake exact sheet
    if (
      Math.abs(chunkCenterX - MISTWOOD_SANCTUARY_LAKE_SPEC.cx) < MISTWOOD_SANCTUARY_LAKE_SPEC.rx + CHUNK_SIZE_METERS &&
      Math.abs(chunkCenterZ - MISTWOOD_SANCTUARY_LAKE_SPEC.cz) < MISTWOOD_SANCTUARY_LAKE_SPEC.rz + CHUNK_SIZE_METERS
    ) {
      const mGeo = new THREE.CircleGeometry(MISTWOOD_SANCTUARY_LAKE_SPEC.rx * 0.9, 24);
      mGeo.rotateX(-Math.PI / 2);
      disposables.push(mGeo);
      const mMesh = new THREE.Mesh(mGeo, this.freshwaterMaterial);
      mMesh.position.set(
        MISTWOOD_SANCTUARY_LAKE_SPEC.cx - worldStartX,
        MISTWOOD_SANCTUARY_LAKE_SPEC.waterSurfaceY,
        MISTWOOD_SANCTUARY_LAKE_SPEC.cz - worldStartZ
      );
      group.add(mMesh);
    }

    // High-detail LOD 0 props: Instanced Forest Trees
    if (lod === 0) {
      this.populateChunkVegetation(group, cx, cz, worldStartX, worldStartZ, isSoftwareGl);
    }

    // High & Medium LOD (LOD 0 & LOD 1): Road Ribbons, Bridges, Tunnel Portals, Railways & Regional 3D Landmarks
    if (lod <= 1) {
      this.populateChunkBridgesAndLandmarks(group, worldStartX, worldStartZ, disposables, lod);
    }

    this.rootGroup.add(group);
    return { key, cx, cz, lod, group, disposables };
  }

  private populateChunkVegetation(
    group: THREE.Group,
    cx: number,
    cz: number,
    worldStartX: number,
    worldStartZ: number,
    isSoftwareGl: boolean
  ) {
    const candidateCount = isSoftwareGl ? 48 : 84;
    const dummy = _vegDummy;
    const color = _vegColor;
    const transforms: { x: number; y: number; z: number; scale: number; tint: number }[] = [];
    const rocks: { x: number; y: number; z: number; scale: number; tint: number }[] = [];

    for (let i = 0; i < candidateCount; i++) {
      const rx = chunkHash(cx, cz, i * 2) * CHUNK_SIZE_METERS;
      const rz = chunkHash(cx, cz, i * 2 + 1) * CHUNK_SIZE_METERS;
      const wx = worldStartX + rx;
      const wz = worldStartZ + rz;

      // Skip developed regions (Phases 11–23) where bespoke multi-species vegetation & architecture exist
      if (
        Math.hypot(wx, wz) < 165 ||
        Math.hypot(wx - -2400, wz - -5400) < 280 ||
        Math.hypot(wx - -13600, wz - 5400) < 280 ||
        Math.hypot(wx - -1100, wz - -3300) < 280 ||
        Math.hypot(wx - -1550, wz - -7500) < 285 ||
        Math.hypot(wx - -6400, wz - -7200) < 290 ||
        Math.hypot(wx - -11400, wz - -8900) < 290 ||
        Math.hypot(wx - -10400, wz - -5350) < 290 ||
        Math.hypot(wx - -17200, wz - -7050) < 290 ||
        (Math.abs(wx - -17400) < 465 && Math.abs(wz - -2400) < 325) ||
        Math.hypot(wx - -21400, wz - -800) < 290 ||
        Math.hypot(wx - -19200, wz - 5200) < 290 ||
        Math.hypot(wx - -10200, wz - 9600) < 290 ||
        Math.hypot(wx - -6600, wz - 4600) < 280 ||
        Math.hypot(wx - -3600, wz - 6600) < 295 ||
        (Math.abs(wx - -100) < 285 && wz > 7145 && wz < 7785) ||
        (Math.abs(wx - 420) < 268 && Math.abs(wz - 3600) < 258)
      )
        continue;

      const sample = sampleBiomeAndHeight(wx, wz);
      if (
        !sample.isLand ||
        sample.onRoad ||
        sample.biome === 'urban' ||
        sample.biome === 'river_lake' ||
        sample.biome === 'ocean'
      ) {
        continue;
      }

      // Instanced alpine/coastal rocks on mountains, cliffs, and rocky highlands
      if (
        sample.biome === 'alpine_rock' ||
        sample.biome === 'alpine_snow' ||
        (sample.biome === 'highland' && chunkHash(cx, cz, i + 411) < 0.25)
      ) {
        if (chunkHash(cx, cz, i + 613) < 0.42) {
          const rs = 0.75 + chunkHash(cx, cz, i + 701) * 1.65;
          const rTint = sample.biome === 'alpine_snow' ? 0x94a3b8 : 0x64748b;
          rocks.push({ x: rx, y: sample.height - 0.35, z: rz, scale: rs, tint: rTint });
        }
        if (sample.biome === 'alpine_snow' || sample.biome === 'alpine_rock') continue;
      }

      if (sample.biome === 'beach' && chunkHash(cx, cz, i + 999) > 0.38) continue;
      if (sample.biome === 'farmland' && chunkHash(cx, cz, i + 777) > 0.48) continue;
      if (sample.biome === 'grassland' && chunkHash(cx, cz, i + 811) > 0.44) continue;
      if (sample.biome === 'wetland' && chunkHash(cx, cz, i + 853) > 0.55) continue;
      if (sample.height < 0.8) continue;

      const s = 0.8 + chunkHash(cx, cz, i + 500) * 0.65;
      const tint =
        sample.biome === 'highland'
          ? 0x14532d
          : sample.biome === 'wetland'
          ? 0x2d6a4f
          : sample.biome === 'grassland'
          ? 0x3f7d20
          : sample.biome === 'beach'
          ? 0x16a34a
          : 0x166534;
      transforms.push({ x: rx, y: sample.height - 0.15, z: rz, scale: s, tint });
    }

    if (transforms.length > 0) {
      const canopyInst = new THREE.InstancedMesh(this.pineCanopyGeo, this.pineCanopyMat, transforms.length);
      const upperInst = new THREE.InstancedMesh(this.pineUpperGeo, this.pineUpperMat, transforms.length);
      const trunkInst = new THREE.InstancedMesh(this.trunkGeo, this.trunkMat, transforms.length);

      for (let i = 0; i < transforms.length; i++) {
        const t = transforms[i];
        dummy.position.set(t.x, t.y, t.z);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.rotation.y = (i * 1.37) % (Math.PI * 2);
        dummy.updateMatrix();
        canopyInst.setMatrixAt(i, dummy.matrix);
        upperInst.setMatrixAt(i, dummy.matrix);
        trunkInst.setMatrixAt(i, dummy.matrix);

        color.setHex(t.tint).offsetHSL(0, 0, (i % 5) * 0.02 - 0.04);
        canopyInst.setColorAt(i, color);
        _vegUpperColor.copy(color).offsetHSL(0, 0, 0.04);
        upperInst.setColorAt(i, _vegUpperColor);
      }
      canopyInst.instanceMatrix.needsUpdate = true;
      upperInst.instanceMatrix.needsUpdate = true;
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
      if (upperInst.instanceColor) upperInst.instanceColor.needsUpdate = true;
      trunkInst.instanceMatrix.needsUpdate = true;
      canopyInst.computeBoundingSphere();
      upperInst.computeBoundingSphere();
      trunkInst.computeBoundingSphere();

      trunkInst.castShadow = true;
      trunkInst.receiveShadow = true;
      canopyInst.castShadow = true;
      canopyInst.receiveShadow = true;
      upperInst.castShadow = true;
      upperInst.receiveShadow = true;

      group.add(trunkInst, canopyInst, upperInst);
    }

    if (rocks.length > 0) {
      const rockInst = new THREE.InstancedMesh(this.rockGeo, this.rockMat, rocks.length);
      for (let i = 0; i < rocks.length; i++) {
        const r = rocks[i];
        dummy.position.set(r.x, r.y, r.z);
        dummy.scale.set(r.scale, r.scale * 0.85, r.scale);
        dummy.rotation.set((i % 3) * 0.25, (i * 2.13) % (Math.PI * 2), 0);
        dummy.updateMatrix();
        rockInst.setMatrixAt(i, dummy.matrix);
        color.setHex(r.tint).offsetHSL(0, 0, (i % 4) * 0.03 - 0.05);
        rockInst.setColorAt(i, color);
      }
      rockInst.instanceMatrix.needsUpdate = true;
      if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
      rockInst.computeBoundingSphere();
      group.add(rockInst);
    }
  }

  private populateChunkRivers(
    group: THREE.Group,
    worldStartX: number,
    worldStartZ: number,
    disposables: THREE.BufferGeometry[]
  ) {
    const endX = worldStartX + CHUNK_SIZE_METERS;
    const endZ = worldStartZ + CHUNK_SIZE_METERS;

    for (const river of ISLAND_RIVERS) {
      const positions: number[] = [];
      const indices: number[] = [];
      let vCount = 0;

      for (let i = 0; i < river.points.length - 1; i++) {
        const p0 = river.points[i];
        const p1 = river.points[i + 1];
        const maxW = Math.max(p0.halfWidth, p1.halfWidth) * 1.3;
        if (
          Math.max(p0.x, p1.x) + maxW < worldStartX ||
          Math.min(p0.x, p1.x) - maxW > endX ||
          Math.max(p0.z, p1.z) + maxW < worldStartZ ||
          Math.min(p0.z, p1.z) - maxW > endZ
        ) {
          continue;
        }
        const len = Math.hypot(p1.x - p0.x, p1.z - p0.z);
        const steps = Math.max(1, Math.ceil(len / 95));
        const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
        const dirPerpX = Math.cos(yaw);
        const dirPerpZ = -Math.sin(yaw);

        for (let s = 0; s < steps; s++) {
          const t0 = s / steps;
          const t1 = (s + 1) / steps;
          const mx = p0.x + (p1.x - p0.x) * ((t0 + t1) * 0.5);
          const mz = p0.z + (p1.z - p0.z) * ((t0 + t1) * 0.5);
          if (mx < worldStartX - 180 || mx > endX + 180 || mz < worldStartZ - 180 || mz > endZ + 180) {
            continue;
          }
          const x0 = p0.x + (p1.x - p0.x) * t0 - worldStartX;
          const z0 = p0.z + (p1.z - p0.z) * t0 - worldStartZ;
          const y0 = Math.max(
            ISLAND_WORLD_BOUNDS.waterSurfaceY,
            p0.waterSurfaceY + (p1.waterSurfaceY - p0.waterSurfaceY) * t0
          );
          const hw0 = (p0.halfWidth + (p1.halfWidth - p0.halfWidth) * t0) * 1.08;

          const x1 = p0.x + (p1.x - p0.x) * t1 - worldStartX;
          const z1 = p0.z + (p1.z - p0.z) * t1 - worldStartZ;
          const y1 = Math.max(
            ISLAND_WORLD_BOUNDS.waterSurfaceY,
            p0.waterSurfaceY + (p1.waterSurfaceY - p0.waterSurfaceY) * t1
          );
          const hw1 = (p0.halfWidth + (p1.halfWidth - p0.halfWidth) * t1) * 1.08;

          positions.push(
            x0 - dirPerpX * hw0, y0, z0 - dirPerpZ * hw0,
            x0 + dirPerpX * hw0, y0, z0 + dirPerpZ * hw0,
            x1 - dirPerpX * hw1, y1, z1 - dirPerpZ * hw1,
            x1 + dirPerpX * hw1, y1, z1 + dirPerpZ * hw1
          );
          indices.push(
            vCount, vCount + 2, vCount + 1,
            vCount + 1, vCount + 2, vCount + 3
          );
          vCount += 4;
        }
      }

      if (vCount > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        disposables.push(geo);
        const mesh = new THREE.Mesh(geo, this.freshwaterMaterial);
        group.add(mesh);
      }
    }
  }

  private populateChunkBridgesAndLandmarks(
    group: THREE.Group,
    worldStartX: number,
    worldStartZ: number,
    disposables: THREE.BufferGeometry[],
    lod: ChunkLodLevel
  ) {
    const endX = worldStartX + CHUNK_SIZE_METERS;
    const endZ = worldStartZ + CHUNK_SIZE_METERS;

    // 1. Render crisp terrain-conforming Typed Road Ribbons (all 16 categories), shoulder lines, sidewalks, Bridges & Tunnel Portals
    const surfaceBuckets: Record<RoadSurfaceCategory, { pos: number[]; idx: number[]; v: number }> = {
      asphalt: { pos: [], idx: [], v: 0 },
      concrete: { pos: [], idx: [], v: 0 },
      gravel: { pos: [], idx: [], v: 0 },
      earth: { pos: [], idx: [], v: 0 },
    };
    const centerStripePos: number[] = [];
    const centerStripeIdx: number[] = [];
    let centerStripeVerts = 0;
    const edgeStripePos: number[] = [];
    const edgeStripeIdx: number[] = [];
    let edgeStripeVerts = 0;
    const sidewalkPos: number[] = [];
    const sidewalkIdx: number[] = [];
    let sidewalkVerts = 0;
    const jerseyMatrices: THREE.Matrix4[] = [];
    const guardrailMatrices: THREE.Matrix4[] = [];
    const barrierDummy = new THREE.Object3D();
    const isInsideBespokeSettlementApron = (px: number, pz: number): boolean =>
      (Math.abs(px - -2400) < 225 && Math.abs(pz - -5400) < 220) ||
      (Math.abs(px - -13600) < 225 && Math.abs(pz - 5400) < 220) ||
      (Math.abs(px - -1100) < 235 && Math.abs(pz - -3300) < 230) ||
      (Math.abs(px - -1550) < 236 && Math.abs(pz - -7500) < 234) ||
      (Math.abs(px - -6400) < 236 && Math.abs(pz - -7200) < 234) ||
      (Math.abs(px - -11400) < 252 && Math.abs(pz - -8900) < 250) ||
      (Math.abs(px - -10400) < 236 && Math.abs(pz - -5350) < 236) ||
      (Math.abs(px - -17200) < 236 && Math.abs(pz - -7050) < 236) ||
      (Math.abs(px - -17400) < 446 && Math.abs(pz - -2400) < 306) ||
      (Math.abs(px - -21400) < 236 && Math.abs(pz - -800) < 236) ||
      (Math.abs(px - -19200) < 236 && Math.abs(pz - 5200) < 236) ||
      (Math.abs(px - -10200) < 236 && Math.abs(pz - 9600) < 236) ||
      (Math.abs(px - -6600) < 248 && Math.abs(pz - 4600) < 248) ||
      (Math.abs(px - -3600) < 268 && Math.abs(pz - 6600) < 268) ||
      (Math.abs(px - -100) < 275 && pz > 7150 && pz < 7765) ||
      (Math.abs(px - 420) < 258 && Math.abs(pz - 3600) < 248);

    for (const seg of ISLAND_HIGHWAY_SEGMENTS) {
      const segMinX = Math.min(seg.ax, seg.bx) - seg.halfWidth;
      const segMaxX = Math.max(seg.ax, seg.bx) + seg.halfWidth;
      const segMinZ = Math.min(seg.az, seg.bz) - seg.halfWidth;
      const segMaxZ = Math.max(seg.az, seg.bz) + seg.halfWidth;
      if (segMaxX < worldStartX || segMinX > endX || segMaxZ < worldStartZ || segMinZ > endZ) {
        continue;
      }

      const len = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
      const yaw = Math.atan2(seg.bx - seg.ax, seg.bz - seg.az);
      const roadType = seg.roadType ?? (seg.isBridge ? 'bridge' : seg.isTunnel ? 'tunnel' : 'main');
      const spec = getRoadCategorySpec(roadType);

      if (!seg.isBridge) {
        const subLen = lod === 0 ? 22 : 44;
        const steps = Math.max(1, Math.ceil(len / subLen));
        const bucket = surfaceBuckets[spec.surfaceCategory];
        const hw = Math.min(spec.defaultHalfWidthM, Math.max(4.0, seg.halfWidth * 0.72));
        const perpX = Math.cos(yaw) * hw;
        const perpZ = -Math.sin(yaw) * hw;
        const stripePerpX = Math.cos(yaw) * 0.42;
        const stripePerpZ = -Math.sin(yaw) * 0.42;
        const edgeInX = Math.cos(yaw) * Math.max(1.2, hw - 0.85);
        const edgeInZ = -Math.sin(yaw) * Math.max(1.2, hw - 0.85);
        const edgeOutX = Math.cos(yaw) * Math.max(1.5, hw - 0.52);
        const edgeOutZ = -Math.sin(yaw) * Math.max(1.5, hw - 0.52);
        const walkOutX = Math.cos(yaw) * (hw + 2.15);
        const walkOutZ = -Math.sin(yaw) * (hw + 2.15);

        let prevS = -2;
        let prevX1 = 0;
        let prevY1 = 0;
        let prevZ1 = 0;
        for (let s = 0; s < steps; s++) {
          const t0 = s / steps;
          const t1 = (s + 1) / steps;
          const mx = seg.ax + (seg.bx - seg.ax) * ((t0 + t1) * 0.5);
          const mz = seg.az + (seg.bz - seg.az) * ((t0 + t1) * 0.5);
          if (
            mx < worldStartX - 36 ||
            mx > endX + 36 ||
            mz < worldStartZ - 36 ||
            mz > endZ + 36 ||
            isInsideBespokeSettlementApron(mx, mz)
          ) {
            continue;
          }
          let x0: number;
          let z0: number;
          let y0: number;
          if (prevS === s - 1) {
            x0 = prevX1;
            y0 = prevY1;
            z0 = prevZ1;
          } else {
            x0 = seg.ax + (seg.bx - seg.ax) * t0 - worldStartX;
            z0 = seg.az + (seg.bz - seg.az) * t0 - worldStartZ;
            y0 = sampleBiomeAndHeight(x0 + worldStartX, z0 + worldStartZ).height + 0.14;
          }

          const x1 = seg.ax + (seg.bx - seg.ax) * t1 - worldStartX;
          const z1 = seg.az + (seg.bz - seg.az) * t1 - worldStartZ;
          const y1 = sampleBiomeAndHeight(x1 + worldStartX, z1 + worldStartZ).height + 0.14;
          prevS = s;
          prevX1 = x1;
          prevY1 = y1;
          prevZ1 = z1;

          const bv = bucket.v;
          bucket.pos.push(
            x0 - perpX, y0, z0 - perpZ,
            x0 + perpX, y0, z0 + perpZ,
            x1 - perpX, y1, z1 - perpZ,
            x1 + perpX, y1, z1 + perpZ
          );
          bucket.idx.push(bv, bv + 2, bv + 1, bv + 1, bv + 2, bv + 3);
          bucket.v += 4;

          if (spec.hasCenterLine && lod <= 1) {
            centerStripePos.push(
              x0 - stripePerpX, y0 + 0.05, z0 - stripePerpZ,
              x0 + stripePerpX, y0 + 0.05, z0 + stripePerpZ,
              x1 - stripePerpX, y1 + 0.05, z1 - stripePerpZ,
              x1 + stripePerpX, y1 + 0.05, z1 + stripePerpZ
            );
            centerStripeIdx.push(
              centerStripeVerts, centerStripeVerts + 2, centerStripeVerts + 1,
              centerStripeVerts + 1, centerStripeVerts + 2, centerStripeVerts + 3
            );
            centerStripeVerts += 4;
          }

          if (spec.hasEdgeLines && lod <= 1) {
            edgeStripePos.push(
              x0 - edgeOutX, y0 + 0.04, z0 - edgeOutZ,
              x0 - edgeInX, y0 + 0.04, z0 - edgeInZ,
              x1 - edgeOutX, y1 + 0.04, z1 - edgeOutZ,
              x1 - edgeInX, y1 + 0.04, z1 - edgeInZ,
              x0 + edgeInX, y0 + 0.04, z0 + edgeInZ,
              x0 + edgeOutX, y0 + 0.04, z0 + edgeOutZ,
              x1 + edgeInX, y1 + 0.04, z1 + edgeInZ,
              x1 + edgeOutX, y1 + 0.04, z1 + edgeOutZ
            );
            edgeStripeIdx.push(
              edgeStripeVerts, edgeStripeVerts + 2, edgeStripeVerts + 1,
              edgeStripeVerts + 1, edgeStripeVerts + 2, edgeStripeVerts + 3,
              edgeStripeVerts + 4, edgeStripeVerts + 6, edgeStripeVerts + 5,
              edgeStripeVerts + 5, edgeStripeVerts + 6, edgeStripeVerts + 7
            );
            edgeStripeVerts += 8;
          }

          if (spec.hasSidewalk && lod === 0) {
            sidewalkPos.push(
              x0 - walkOutX, y0 + 0.08, z0 - walkOutZ,
              x0 - perpX, y0 + 0.08, z0 - perpZ,
              x1 - walkOutX, y1 + 0.08, z1 - walkOutZ,
              x1 - perpX, y1 + 0.08, z1 - perpZ,
              x0 + perpX, y0 + 0.08, z0 + perpZ,
              x0 + walkOutX, y0 + 0.08, z0 + walkOutZ,
              x1 + perpX, y1 + 0.08, z1 + perpZ,
              x1 + walkOutX, y1 + 0.08, z1 + walkOutZ
            );
            sidewalkIdx.push(
              sidewalkVerts, sidewalkVerts + 2, sidewalkVerts + 1,
              sidewalkVerts + 1, sidewalkVerts + 2, sidewalkVerts + 3,
              sidewalkVerts + 4, sidewalkVerts + 6, sidewalkVerts + 5,
              sidewalkVerts + 5, sidewalkVerts + 6, sidewalkVerts + 7
            );
            sidewalkVerts += 8;
          }

          if (lod === 0 && (roadType === 'highway' || spec.hasGuardrails) && s % 2 === 0) {
            const bx = (x0 + x1) * 0.5;
            const by = (y0 + y1) * 0.5;
            const bz = (z0 + z1) * 0.5;
            const pitch = -Math.atan2(y1 - y0, subLen);
            if (roadType === 'highway' && jerseyMatrices.length < 180) {
              barrierDummy.position.set(bx, by, bz);
              barrierDummy.rotation.set(pitch, yaw, 0, 'YXZ');
              barrierDummy.scale.set(1, 1, 1);
              barrierDummy.updateMatrix();
              jerseyMatrices.push(barrierDummy.matrix.clone());
            }
            if (spec.hasGuardrails && guardrailMatrices.length < 320) {
              const gOff = hw + 0.55;
              const gx = Math.cos(yaw) * gOff;
              const gz = -Math.sin(yaw) * gOff;
              for (const side of [-1, 1]) {
                barrierDummy.position.set(bx + gx * side, by, bz + gz * side);
                barrierDummy.rotation.set(pitch, yaw, 0, 'YXZ');
                barrierDummy.scale.set(1, 1, 1);
                barrierDummy.updateMatrix();
                guardrailMatrices.push(barrierDummy.matrix.clone());
              }
            }
          }
        }
      }

      if (!seg.isBridge && !seg.isTunnel && !(seg.roadType === 'mountain' && lod === 0)) continue;

      if (seg.isBridge) {
        const bridgeSpec = getBridgeStructureForSegment(seg.id);
        const style = bridgeSpec?.archStyle ?? 'concrete_viaduct';
        const deckW = seg.halfWidth * 1.95;
        const stepSize = lod === 0 ? 44 : 76;
        const sliceSteps = Math.max(4, Math.ceil(len / stepSize));
        const sliceLen = len / sliceSteps;

        const deckSliceGeo = new THREE.BoxGeometry(deckW, 1.15, sliceLen + 1.5);
        const parapetGeo = new THREE.BoxGeometry(0.55, style === 'timber_rural' ? 1.15 : 1.35, sliceLen + 1.5);
        const pierGeo = new THREE.BoxGeometry(style === 'timber_rural' ? 0.9 : seg.halfWidth * 1.1, 28, style === 'timber_rural' ? 1.2 : 4.2);
        const towerColGeo = new THREE.BoxGeometry(2.1, bridgeSpec?.towerHeightMeters ?? 34, 2.4);
        const crossBeamGeo = new THREE.BoxGeometry(deckW + 3.5, 1.8, 2.2);
        const archPostGeo = new THREE.BoxGeometry(0.42, 14, 0.42);
        const cableGeo = new THREE.CylinderGeometry(0.16, 0.16, 36, 5);
        disposables.push(deckSliceGeo, parapetGeo, pierGeo, towerColGeo, crossBeamGeo, archPostGeo, cableGeo);

        const girderMat = style === 'timber_rural' ? this.bridgeTimberMaterial : this.bridgeDeckMaterial;
        const accentMat =
          style === 'steel_arch' || style === 'suspension'
            ? this.bridgeSteelMaterial
            : style === 'timber_rural'
              ? this.bridgeTimberMaterial
              : this.bridgePylonMaterial;

        const pierInterval = style === 'timber_rural' ? 2 : style === 'concrete_viaduct' ? 3 : 5;

        for (let s = 0; s < sliceSteps; s++) {
          const t = (s + 0.5) / sliceSteps;
          const sx = seg.ax + (seg.bx - seg.ax) * t;
          const sz = seg.az + (seg.bz - seg.az) * t;
          if (sx < worldStartX || sx >= endX || sz < worldStartZ || sz >= endZ) continue;

          const sy = sampleBiomeAndHeight(sx, sz).height;
          const rx = sx - worldStartX;
          const rz = sz - worldStartZ;

          const deck = new THREE.Mesh(deckSliceGeo, girderMat);
          deck.position.set(rx, sy - 0.55, rz);
          deck.rotation.y = yaw;
          group.add(deck);

          const perpX = Math.cos(yaw) * (deckW * 0.48);
          const perpZ = -Math.sin(yaw) * (deckW * 0.48);
          for (const side of [-1, 1]) {
            const wall = new THREE.Mesh(parapetGeo, style === 'timber_rural' ? this.bridgeTimberMaterial : this.jerseyMedianMaterial);
            wall.position.set(rx + perpX * side, sy + 0.55, rz + perpZ * side);
            wall.rotation.y = yaw;
            group.add(wall);
          }

          if (s % pierInterval === 1) {
            const pier = new THREE.Mesh(pierGeo, style === 'timber_rural' ? this.bridgeTimberMaterial : this.bridgePylonMaterial);
            pier.position.set(rx, sy - 14.5, rz);
            pier.rotation.y = yaw;
            group.add(pier);
          }

          // Suspension / Cable-stayed Twin Portal Towers at quarter spans
          const isTowerA = Math.abs(t - 0.28) <= 0.5 / sliceSteps;
          const isTowerB = Math.abs(t - 0.72) <= 0.5 / sliceSteps;
          if ((style === 'suspension' || style === 'cable_stayed') && (isTowerA || isTowerB)) {
            const towerH = bridgeSpec?.towerHeightMeters ?? 34;
            const towerOutX = Math.cos(yaw) * (deckW * 0.54);
            const towerOutZ = -Math.sin(yaw) * (deckW * 0.54);
            for (const side of [-1, 1]) {
              const towerCol = new THREE.Mesh(towerColGeo, accentMat);
              towerCol.position.set(rx + towerOutX * side, sy + towerH * 0.35, rz + towerOutZ * side);
              towerCol.rotation.y = yaw;
              group.add(towerCol);

              if (lod === 0) {
                const stayFwd = new THREE.Mesh(cableGeo, this.guardrailMaterial);
                stayFwd.position.set(rx + towerOutX * side, sy + towerH * 0.46, rz + towerOutZ * side);
                stayFwd.rotation.y = yaw;
                stayFwd.rotation.x = 0.55;
                group.add(stayFwd);

                const stayBack = new THREE.Mesh(cableGeo, this.guardrailMaterial);
                stayBack.position.set(rx + towerOutX * side, sy + towerH * 0.46, rz + towerOutZ * side);
                stayBack.rotation.y = yaw;
                stayBack.rotation.x = -0.55;
                group.add(stayBack);
              }
            }
            const upperCross = new THREE.Mesh(crossBeamGeo, accentMat);
            upperCross.position.set(rx, sy + towerH * 0.78, rz);
            upperCross.rotation.y = yaw;
            group.add(upperCross);
          }

          // Steel Arch Overhead Ribs & Hanger Struts
          if (style === 'steel_arch' && t >= 0.14 && t <= 0.86) {
            const archPhase = (t - 0.14) / 0.72;
            const archRise = Math.sin(archPhase * Math.PI) * 18;
            const archOutX = Math.cos(yaw) * (deckW * 0.52);
            const archOutZ = -Math.sin(yaw) * (deckW * 0.52);
            for (const side of [-1, 1]) {
              const rib = new THREE.Mesh(parapetGeo, this.bridgeSteelMaterial);
              rib.position.set(rx + archOutX * side, sy + archRise + 3.2, rz + archOutZ * side);
              rib.rotation.y = yaw;
              group.add(rib);

              if (lod === 0 && s % 2 === 0) {
                const hanger = new THREE.Mesh(archPostGeo, this.guardrailMaterial);
                const hScale = Math.max(0.25, (archRise + 3.2) / 14);
                hanger.scale.set(1, hScale, 1);
                hanger.position.set(rx + archOutX * side, sy + (archRise + 3.2) * 0.5, rz + archOutZ * side);
                hanger.rotation.y = yaw;
                group.add(hanger);
              }
            }
          }
        }
      } else if (seg.isTunnel) {
        const tunnelSpec = getTunnelStructureForSegment(seg.id);
        const boreH = tunnelSpec?.boreHeightMeters ?? 7.4;
        const boreHalfW = seg.halfWidth + 1.2;
        const stepSize = 48;
        const sliceSteps = Math.max(6, Math.ceil(len / stepSize));
        const sliceLen = len / sliceSteps;

        const wallGeo = new THREE.BoxGeometry(1.8, boreH + 0.6, sliceLen + 2.0);
        const roofGeo = new THREE.BoxGeometry(boreHalfW * 2 + 3.6, 1.4, sliceLen + 2.0);
        const lightGeo = new THREE.BoxGeometry(2.6, 0.24, 9.5);
        const portalPillarGeo = new THREE.BoxGeometry(3.2, boreH + 2.4, 4.2);
        const portalLintelGeo = new THREE.BoxGeometry(boreHalfW * 2 + 6.4, 2.8, 4.4);
        disposables.push(wallGeo, roofGeo, lightGeo, portalPillarGeo, portalLintelGeo);

        const outX = Math.cos(yaw) * boreHalfW;
        const outZ = -Math.sin(yaw) * boreHalfW;

        const tStart = isInsideBespokeSettlementApron(seg.ax, seg.az) ? Math.min(0.28, 300 / len) : 0.02;
        const tEnd = isInsideBespokeSettlementApron(seg.bx, seg.bz) ? Math.max(0.72, 1 - 300 / len) : 0.98;

        // Hollow illuminated open-bore interior tunnel shell (0 road obstruction, strictly outside town aprons)
        for (let s = 0; s < sliceSteps; s++) {
          const t = (s + 0.5) / sliceSteps;
          if (t < tStart || t > tEnd) continue;
          const sx = seg.ax + (seg.bx - seg.ax) * t;
          const sz = seg.az + (seg.bz - seg.az) * t;
          if (sx < worldStartX || sx >= endX || sz < worldStartZ || sz >= endZ) continue;
          if (isInsideBespokeSettlementApron(sx, sz)) continue;

          const sy = sampleBiomeAndHeight(sx, sz).height;
          const rx = sx - worldStartX;
          const rz = sz - worldStartZ;

          for (const side of [-1, 1]) {
            const wall = new THREE.Mesh(wallGeo, this.tunnelPortalMaterial);
            wall.position.set(rx + outX * side, sy + boreH * 0.5, rz + outZ * side);
            wall.rotation.y = yaw;
            group.add(wall);
          }

          const roof = new THREE.Mesh(roofGeo, this.tunnelPortalMaterial);
          roof.position.set(rx, sy + boreH + 0.6, rz);
          roof.rotation.y = yaw;
          group.add(roof);

          if (lod <= 1) {
            const lamp = new THREE.Mesh(lightGeo, this.tunnelAmberLightMaterial);
            lamp.position.set(rx, sy + boreH - 0.12, rz);
            lamp.rotation.y = yaw;
            group.add(lamp);
          }
        }

        // Open Stone Portal Entry & Exit Collars placed at mountain tunnel mouths outside settlements
        for (const ptT of [tStart, tEnd]) {
          const px = seg.ax + (seg.bx - seg.ax) * ptT;
          const pz = seg.az + (seg.bz - seg.az) * ptT;
          if (px < worldStartX || px >= endX || pz < worldStartZ || pz >= endZ) continue;
          if (isInsideBespokeSettlementApron(px, pz)) continue;
          const py = sampleBiomeAndHeight(px, pz).height;
          const prx = px - worldStartX;
          const prz = pz - worldStartZ;

          for (const side of [-1, 1]) {
            const pillar = new THREE.Mesh(portalPillarGeo, this.rockMat);
            pillar.position.set(prx + outX * side, py + (boreH + 2.4) * 0.5, prz + outZ * side);
            pillar.rotation.y = yaw;
            group.add(pillar);
          }
          const lintel = new THREE.Mesh(portalLintelGeo, this.rockMat);
          lintel.position.set(prx, py + boreH + 1.4, prz);
          lintel.rotation.y = yaw;
          group.add(lintel);
        }
      } else if (seg.roadType === 'mountain' && lod === 0) {
        // Yellow/black curve warning chevron boards along outer shoulders of steep mountain passes
        const postGeo = new THREE.BoxGeometry(0.18, 2.4, 0.18);
        const boardGeo = new THREE.BoxGeometry(1.1, 0.75, 0.12);
        disposables.push(postGeo, boardGeo);
        const off = seg.halfWidth + 2.2;
        const cOffX = Math.cos(yaw) * off;
        const cOffZ = -Math.sin(yaw) * off;
        for (const t of [0.1, 0.5, 0.9]) {
          const sx = seg.ax + (seg.bx - seg.ax) * t;
          const sz = seg.az + (seg.bz - seg.az) * t;
          if (sx < worldStartX || sx >= endX || sz < worldStartZ || sz >= endZ) continue;
          if (isInsideBespokeSettlementApron(sx, sz)) continue;
          const sy = sampleBiomeAndHeight(sx, sz).height;
          const sign = new THREE.Group();
          sign.position.set(sx - worldStartX + cOffX, sy, sz - worldStartZ + cOffZ);
          sign.rotation.y = yaw;
          const post = new THREE.Mesh(postGeo, this.guardrailMaterial);
          post.position.y = 1.2;
          sign.add(post);
          const board = new THREE.Mesh(boardGeo, this.mountainChevronMaterial);
          board.position.y = 2.05;
          sign.add(board);
          group.add(sign);
        }
      }
    }

    const surfaceMats: Record<RoadSurfaceCategory, THREE.MeshStandardMaterial> = {
      asphalt: this.asphaltRoadMaterial,
      concrete: this.concreteRoadMaterial,
      gravel: this.ruralRoadMaterial,
      earth: this.dirtRoadMaterial,
    };
    for (const cat of ['asphalt', 'concrete', 'gravel', 'earth'] as RoadSurfaceCategory[]) {
      const b = surfaceBuckets[cat];
      if (b.v > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
        geo.setIndex(b.idx);
        geo.computeVertexNormals();
        disposables.push(geo);
        const mesh = new THREE.Mesh(geo, surfaceMats[cat]);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    if (centerStripeVerts > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(centerStripePos, 3));
      geo.setIndex(centerStripeIdx);
      disposables.push(geo);
      group.add(new THREE.Mesh(geo, this.highwayStripeMaterial));
    }
    if (edgeStripeVerts > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(edgeStripePos, 3));
      geo.setIndex(edgeStripeIdx);
      disposables.push(geo);
      group.add(new THREE.Mesh(geo, this.roadEdgeLineMaterial));
    }
    if (sidewalkVerts > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(sidewalkPos, 3));
      geo.setIndex(sidewalkIdx);
      geo.computeVertexNormals();
      disposables.push(geo);
      const mesh = new THREE.Mesh(geo, this.sidewalkCurbMaterial);
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    if (jerseyMatrices.length > 0) {
      const inst = new THREE.InstancedMesh(this.jerseyBarrierGeo, this.jerseyMedianMaterial, jerseyMatrices.length);
      for (let i = 0; i < jerseyMatrices.length; i++) {
        inst.setMatrixAt(i, jerseyMatrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    }

    if (guardrailMatrices.length > 0) {
      const inst = new THREE.InstancedMesh(this.guardrailSegmentGeo, this.guardrailMaterial, guardrailMatrices.length);
      for (let i = 0; i < guardrailMatrices.length; i++) {
        inst.setMatrixAt(i, guardrailMatrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    }

    // Phase 29: Highway Interchanges Overhead Gantry Signs, Toll Plazas & Service/Rest Plazas
    if (lod <= 1) {
      for (const ic of HIGHWAY_INTERCHANGES) {
        if (ic.x < worldStartX || ic.x >= endX || ic.z < worldStartZ || ic.z >= endZ) continue;
        const groundY = sampleBiomeAndHeight(ic.x, ic.z).height;
        const signGroup = new THREE.Group();
        signGroup.position.set(ic.x - worldStartX, groundY, ic.z - worldStartZ);
        signGroup.rotation.y = ic.yawRad;

        const pillarGeo = new THREE.BoxGeometry(0.65, 8.2, 0.65);
        const beamGeo = new THREE.BoxGeometry(26, 0.55, 0.65);
        const boardGeo = new THREE.BoxGeometry(11.5, 2.8, 0.35);
        disposables.push(pillarGeo, beamGeo, boardGeo);

        for (const sx of [-12.5, 12.5]) {
          const post = new THREE.Mesh(pillarGeo, this.guardrailMaterial);
          post.position.set(sx, 4.1, 0);
          signGroup.add(post);
        }
        const beam = new THREE.Mesh(beamGeo, this.guardrailMaterial);
        beam.position.set(0, 7.9, 0);
        signGroup.add(beam);

        const boardLeft = new THREE.Mesh(boardGeo, this.highwaySignGreenMaterial);
        boardLeft.position.set(-5.8, 7.6, 0);
        signGroup.add(boardLeft);
        const boardRight = new THREE.Mesh(boardGeo, this.highwaySignGreenMaterial);
        boardRight.position.set(6.4, 7.6, 0);
        signGroup.add(boardRight);

        group.add(signGroup);
      }

      for (const toll of HIGHWAY_TOLL_PLAZAS) {
        if (toll.x < worldStartX || toll.x >= endX || toll.z < worldStartZ || toll.z >= endZ) continue;
        const groundY = sampleBiomeAndHeight(toll.x, toll.z).height;
        const tollGroup = new THREE.Group();
        tollGroup.position.set(toll.x - worldStartX, groundY, toll.z - worldStartZ);
        tollGroup.rotation.y = toll.yawRad;

        const canopyGeo = new THREE.BoxGeometry(34, 1.4, 11);
        const boothGeo = new THREE.BoxGeometry(1.6, 3.2, 5.4);
        const fasciaGeo = new THREE.BoxGeometry(34.4, 0.9, 11.4);
        disposables.push(canopyGeo, boothGeo, fasciaGeo);

        const canopy = new THREE.Mesh(canopyGeo, this.bridgeDeckMaterial);
        canopy.position.set(0, 6.2, 0);
        tollGroup.add(canopy);
        const fascia = new THREE.Mesh(fasciaGeo, this.plazaCanopyMaterial);
        fascia.position.set(0, 6.95, 0);
        tollGroup.add(fascia);

        for (const bx of [-12, -6, 0, 6, 12]) {
          const booth = new THREE.Mesh(boothGeo, this.landmarkWhiteMaterial);
          booth.position.set(bx, 1.6, 0);
          tollGroup.add(booth);
        }
        group.add(tollGroup);
      }

      for (const plaza of HIGHWAY_SERVICE_PLAZAS) {
        if (plaza.x < worldStartX || plaza.x >= endX || plaza.z < worldStartZ || plaza.z >= endZ) continue;
        const pGroup = new THREE.Group();
        pGroup.position.set(plaza.x - worldStartX, plaza.y, plaza.z - worldStartZ);
        pGroup.rotation.y = plaza.yawRad;

        const padGeo = new THREE.BoxGeometry(28, 0.25, 34);
        const canopyGeo = new THREE.BoxGeometry(14, 0.85, 16);
        const colGeo = new THREE.BoxGeometry(0.55, 5.0, 0.55);
        const pumpGeo = new THREE.BoxGeometry(0.9, 1.8, 0.7);
        const loungeGeo = new THREE.BoxGeometry(11, 4.4, 12);
        const glassGeo = new THREE.BoxGeometry(9.2, 2.4, 0.3);
        disposables.push(padGeo, canopyGeo, colGeo, pumpGeo, loungeGeo, glassGeo);

        const pad = new THREE.Mesh(padGeo, this.concreteRoadMaterial);
        pad.position.set(0, 0.08, 0);
        pGroup.add(pad);

        const fuelRoof = new THREE.Mesh(canopyGeo, this.plazaCanopyMaterial);
        fuelRoof.position.set(-5.5, 5.1, -6);
        pGroup.add(fuelRoof);

        for (const cx of [-9.5, -1.5]) {
          for (const cz of [-10, -2]) {
            const col = new THREE.Mesh(colGeo, this.landmarkWhiteMaterial);
            col.position.set(cx, 2.5, cz);
            pGroup.add(col);
          }
          const pump = new THREE.Mesh(pumpGeo, this.landmarkAccentMaterial);
          pump.position.set(cx, 0.95, -6);
          pGroup.add(pump);
        }

        const lounge = new THREE.Mesh(loungeGeo, this.landmarkWhiteMaterial);
        lounge.position.set(6.5, 2.2, 6);
        pGroup.add(lounge);
        const loungeGlass = new THREE.Mesh(glassGeo, this.landmarkGlassMaterial);
        loungeGlass.position.set(6.5, 2.2, -0.05);
        pGroup.add(loungeGlass);

        group.add(pGroup);
      }

      // Phase 30: Mountain Pass Scenic Overlook Turnout Pads
      for (const pass of ISLAND_MOUNTAIN_PASSES) {
        for (const ov of pass.overlooks) {
          if (ov.x < worldStartX || ov.x >= endX || ov.z < worldStartZ || ov.z >= endZ) continue;
          const groundY = sampleBiomeAndHeight(ov.x, ov.z).height;
          const ovGroup = new THREE.Group();
          ovGroup.position.set(ov.x - worldStartX, groundY, ov.z - worldStartZ);
          ovGroup.rotation.y = ov.viewYawRad;

          const turnoutGeo = new THREE.BoxGeometry(16, 0.35, 12);
          const railGeo = new THREE.BoxGeometry(15.2, 1.05, 0.35);
          const markerGeo = new THREE.BoxGeometry(2.6, 1.4, 0.25);
          disposables.push(turnoutGeo, railGeo, markerGeo);

          const pad = new THREE.Mesh(turnoutGeo, this.concreteRoadMaterial);
          pad.position.set(0, 0.12, 0);
          ovGroup.add(pad);

          const timberRail = new THREE.Mesh(railGeo, this.bridgeTimberMaterial);
          timberRail.position.set(0, 0.72, 5.7);
          ovGroup.add(timberRail);

          const plaque = new THREE.Mesh(markerGeo, this.highwaySignGreenMaterial);
          plaque.position.set(-4.5, 1.25, 5.5);
          ovGroup.add(plaque);

          group.add(ovGroup);
        }
      }
    }

    // 2. Render Connected Island Railway & Metro Tracks (Ballast, Twin Steel Rails, Instanced Sleepers, Viaducts & Stations)
    const sleeperMatrices: THREE.Matrix4[] = [];
    const sleeperDummy = new THREE.Object3D();

    for (const line of RAILWAY_CORRIDORS) {
      const positions: number[] = [];
      const indices: number[] = [];
      let vCount = 0;

      const steelPos: number[] = [];
      const steelIdx: number[] = [];
      let steelV = 0;

      for (let i = 0; i < line.points.length - 1; i++) {
        const p0 = line.points[i];
        const p1 = line.points[i + 1];
        if (p0.profile === 'underground' && p1.profile === 'underground') continue;
        if (
          Math.max(p0.x, p1.x) + 14 < worldStartX ||
          Math.min(p0.x, p1.x) - 14 > endX ||
          Math.max(p0.z, p1.z) + 14 < worldStartZ ||
          Math.min(p0.z, p1.z) - 14 > endZ
        ) {
          continue;
        }
        const len = Math.hypot(p1.x - p0.x, p1.z - p0.z);
        const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
        const perpX = Math.cos(yaw) * 3.1;
        const perpZ = -Math.sin(yaw) * 3.1;
        const railGaugeX = Math.cos(yaw) * 0.72;
        const railGaugeZ = -Math.sin(yaw) * 0.72;
        const railHalfW = 0.11;
        const rHalfX = Math.cos(yaw) * railHalfW;
        const rHalfZ = -Math.sin(yaw) * railHalfW;

        const off0 = p0.verticalOffsetM ?? 0.22;
        const off1 = p1.verticalOffsetM ?? 0.22;
        const isElevatedSeg = off0 >= 2.0 || off1 >= 2.0;
        const steps = Math.max(1, Math.ceil(len / (lod === 0 ? 28 : 64)));

        let prevRailS = -2;
        let prevRailX1 = 0;
        let prevRailY1 = 0;
        let prevRailZ1 = 0;
        for (let s = 0; s < steps; s++) {
          const t0 = s / steps;
          const t1 = (s + 1) / steps;
          const vOff0 = Math.max(0.22, off0 + (off1 - off0) * t0);
          const vOff1 = Math.max(0.22, off0 + (off1 - off0) * t1);
          const mx = p0.x + (p1.x - p0.x) * ((t0 + t1) * 0.5);
          const mz = p0.z + (p1.z - p0.z) * ((t0 + t1) * 0.5);
          if (
            mx < worldStartX - 42 ||
            mx > endX + 42 ||
            mz < worldStartZ - 42 ||
            mz > endZ + 42 ||
            (Math.abs(mx - -17400) < 460 && mz > -2715 && mz < -2235) ||
            (Math.abs(mx - -6600) < 248 && Math.abs(mz - 4600) < 248) ||
            (Math.abs(mx - -3600) < 268 && Math.abs(mz - 6600) < 268) ||
            (Math.abs(mx - -100) < 275 && mz > 7150 && mz < 7765)
          ) {
            continue;
          }
          let x0: number;
          let z0: number;
          let y0: number;
          if (prevRailS === s - 1) {
            x0 = prevRailX1;
            y0 = prevRailY1;
            z0 = prevRailZ1;
          } else {
            x0 = p0.x + (p1.x - p0.x) * t0 - worldStartX;
            z0 = p0.z + (p1.z - p0.z) * t0 - worldStartZ;
            y0 = Math.max(1.2, sampleBiomeAndHeight(x0 + worldStartX, z0 + worldStartZ).height) + vOff0;
          }
          const x1 = p0.x + (p1.x - p0.x) * t1 - worldStartX;
          const z1 = p0.z + (p1.z - p0.z) * t1 - worldStartZ;
          const y1 = Math.max(1.2, sampleBiomeAndHeight(x1 + worldStartX, z1 + worldStartZ).height) + vOff1;
          prevRailS = s;
          prevRailX1 = x1;
          prevRailY1 = y1;
          prevRailZ1 = z1;

          // Concrete viaduct girder & support pier for elevated Metro segments
          if (isElevatedSeg && lod <= 1 && (vOff0 > 2.2 || vOff1 > 2.2)) {
            const subLen = Math.hypot(x1 - x0, z1 - z0);
            const midX = (x0 + x1) * 0.5;
            const midZ = (z0 + z1) * 0.5;
            const midY = (y0 + y1) * 0.5;
            const groundH = Math.max(0.0, sampleBiomeAndHeight(midX + worldStartX, midZ + worldStartZ).height);
            const girderGeo = new THREE.BoxGeometry(6.6, 0.95, subLen + 0.6);
            disposables.push(girderGeo);
            const girder = new THREE.Mesh(girderGeo, this.bridgeDeckMaterial);
            girder.position.set(midX, midY - 0.5, midZ);
            girder.rotation.y = yaw;
            group.add(girder);

            const pierH = Math.max(1.5, midY - 0.8 - groundH);
            if (s % 2 === 0 && pierH > 2.2) {
              const pierGeo = new THREE.BoxGeometry(1.4, pierH, 1.4);
              disposables.push(pierGeo);
              const pier = new THREE.Mesh(pierGeo, this.bridgePylonMaterial);
              pier.position.set(midX, groundH + pierH * 0.5, midZ);
              pier.rotation.y = yaw;
              group.add(pier);
            }
          }

          // Ballast bed ribbon
          positions.push(
            x0 - perpX, y0, z0 - perpZ,
            x0 + perpX, y0, z0 + perpZ,
            x1 - perpX, y1, z1 - perpZ,
            x1 + perpX, y1, z1 + perpZ
          );
          indices.push(vCount, vCount + 2, vCount + 1, vCount + 1, vCount + 2, vCount + 3);
          vCount += 4;

          // Twin steel running rails (standard gauge 1.435m) at LOD 0 & LOD 1
          if (lod <= 1) {
            for (const side of [-1, 1]) {
              const ox = railGaugeX * side;
              const oz = railGaugeZ * side;
              const ry0 = y0 + 0.18;
              const ry1 = y1 + 0.18;
              steelPos.push(
                x0 + ox - rHalfX, ry0, z0 + oz - rHalfZ,
                x0 + ox + rHalfX, ry0, z0 + oz + rHalfZ,
                x1 + ox - rHalfX, ry1, z1 + oz - rHalfZ,
                x1 + ox + rHalfX, ry1, z1 + oz + rHalfZ
              );
              steelIdx.push(steelV, steelV + 2, steelV + 1, steelV + 1, steelV + 2, steelV + 3);
              steelV += 4;
            }
          }

          // Instanced wooden/concrete sleepers at LOD 0 (spaced ~3.4m along rail)
          if (lod === 0 && sleeperMatrices.length < 1800) {
            const subLen = Math.hypot(x1 - x0, z1 - z0);
            const sleeperCount = Math.max(1, Math.floor(subLen / 3.4));
            for (let k = 0; k < sleeperCount; k++) {
              const f = (k + 0.5) / sleeperCount;
              sleeperDummy.position.set(
                x0 + (x1 - x0) * f,
                y0 + (y1 - y0) * f + 0.03,
                z0 + (z1 - z0) * f
              );
              sleeperDummy.rotation.set(0, yaw, 0);
              sleeperDummy.updateMatrix();
              sleeperMatrices.push(sleeperDummy.matrix.clone());
            }
          }
        }
      }

      if (vCount > 0) {
        const railGeo = new THREE.BufferGeometry();
        railGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        railGeo.setIndex(indices);
        railGeo.computeVertexNormals();
        disposables.push(railGeo);
        group.add(new THREE.Mesh(railGeo, this.railwayMaterial));
      }

      if (steelV > 0) {
        const steelGeo = new THREE.BufferGeometry();
        steelGeo.setAttribute('position', new THREE.Float32BufferAttribute(steelPos, 3));
        steelGeo.setIndex(steelIdx);
        steelGeo.computeVertexNormals();
        disposables.push(steelGeo);
        group.add(new THREE.Mesh(steelGeo, this.railSteelMaterial));
      }
    }

    if (sleeperMatrices.length > 0) {
      const sleeperInst = new THREE.InstancedMesh(
        this.railSleeperGeo,
        this.railSleeperMaterial,
        sleeperMatrices.length
      );
      for (let i = 0; i < sleeperMatrices.length; i++) {
        sleeperInst.setMatrixAt(i, sleeperMatrices[i]);
      }
      sleeperInst.instanceMatrix.needsUpdate = true;
      sleeperInst.computeBoundingSphere();
      group.add(sleeperInst);
    }

    // Phase 31: Chunk-streamed Railway & Metro Station Platforms, Canopies & Signal Masts
    if (lod <= 1) {
      for (const st of RAILWAY_STATIONS) {
        if (st.x < worldStartX || st.x >= endX || st.z < worldStartZ || st.z >= endZ) continue;
        if (st.trackProfile === 'underground') continue;
        const groundY = Math.max(1.2, sampleBiomeAndHeight(st.x, st.z).height);
        const stGroup = new THREE.Group();
        stGroup.position.set(st.x - worldStartX, groundY, st.z - worldStartZ);

        const platLen = Math.min(48, st.platformLengthM * 0.4);
        const platGeo = new THREE.BoxGeometry(6.5, 1.15, platLen);
        const canopyGeo = new THREE.BoxGeometry(7.2, 0.35, platLen * 0.72);
        const pillarGeo = new THREE.CylinderGeometry(0.24, 0.28, 4.2, 8);
        const safetyGeo = new THREE.BoxGeometry(0.42, 0.08, platLen);
        const signalPostGeo = new THREE.CylinderGeometry(0.14, 0.16, 5.4, 6);
        const signalLampGeo = new THREE.SphereGeometry(0.28, 6, 6);
        disposables.push(platGeo, canopyGeo, pillarGeo, safetyGeo, signalPostGeo, signalLampGeo);

        const platform = new THREE.Mesh(platGeo, this.concreteRoadMaterial);
        platform.position.set(6.4, 0.58, 0);
        stGroup.add(platform);

        const safetyLine = new THREE.Mesh(safetyGeo, this.highwayStripeMaterial);
        safetyLine.position.set(3.45, 1.17, 0);
        stGroup.add(safetyLine);

        const canopy = new THREE.Mesh(canopyGeo, this.plazaCanopyMaterial);
        canopy.position.set(6.4, 5.1, 0);
        stGroup.add(canopy);

        for (const pz of [-platLen * 0.25, platLen * 0.25]) {
          const p = new THREE.Mesh(pillarGeo, this.bridgeSteelMaterial);
          p.position.set(6.4, 3.0, pz);
          stGroup.add(p);
        }

        const sigPost = new THREE.Mesh(signalPostGeo, this.bridgeSteelMaterial);
        sigPost.position.set(2.8, 2.7, platLen * 0.52);
        const sigLamp = new THREE.Mesh(signalLampGeo, this.railSignalGreenMaterial);
        sigLamp.position.set(2.8, 5.15, platLen * 0.52);
        stGroup.add(sigPost, sigLamp);

        group.add(stGroup);
      }

      // Phase 33: Chunk-streamed Coastal & Lake Dock Piers + Mooring Bollards (outside Port Royale bespoke quay)
      for (const fac of ISLAND_MARINE_FACILITIES) {
        if (fac.regionName === 'Port Royale Harbor') continue;
        if (fac.dockX < worldStartX || fac.dockX >= endX || fac.dockZ < worldStartZ || fac.dockZ >= endZ) continue;
        const pierGroup = new THREE.Group();
        pierGroup.position.set(fac.dockX - worldStartX, fac.waterSurfaceY + 1.15, fac.dockZ - worldStartZ);

        const deckGeo = new THREE.BoxGeometry(10, 0.65, 22);
        const pilingGeo = new THREE.CylinderGeometry(0.32, 0.36, 4.4, 8);
        const bollardGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.85, 8);
        disposables.push(deckGeo, pilingGeo, bollardGeo);

        const deck = new THREE.Mesh(deckGeo, this.bridgeTimberMaterial);
        pierGroup.add(deck);

        for (const px of [-4.2, 4.2]) {
          for (const pz of [-8.5, 0, 8.5]) {
            const piling = new THREE.Mesh(pilingGeo, this.bridgePylonMaterial);
            piling.position.set(px, -2.2, pz);
            pierGroup.add(piling);
          }
          const bollard = new THREE.Mesh(bollardGeo, this.bridgeSteelMaterial);
          bollard.position.set(px, 0.72, 7.2);
          pierGroup.add(bollard);
        }
        group.add(pierGroup);
      }
    }

    // 3. UrbanVerse International Airport — Phase 20 Full Redevelopment (built via airportBuilder.ts)

    // 4. Port Royale Harbor — Phase 26 Full Commercial Seaport Redevelopment (built via portRoyaleBuilder.ts)

    // 5. Greenfield Farms — Phase 25 Full Agricultural Heartland & Livestock Redevelopment (built via greenfieldBuilder.ts)

    // 6. Frostpeak Mountains — Phase 17 Full Alpine Region Redevelopment (built via frostpeakBuilder.ts)

    // 7. Zenith Lake — Phase 18 Full Lakeside Region Redevelopment (built via zenithLakeBuilder.ts)

    // 8. Metrovale City is rendered in full 12-district 3D detail by buildMetrovaleCity (metrovaleBuilder.ts)

    // 9. Riverview Town — Phase 19 Full Riverside Town Redevelopment (built via riverviewBuilder.ts)

    // 10. Dreamland Entertainment — Phase 24 Full Theme Park, Water Park & Arena Redevelopment (built via dreamlandBuilder.ts)

    // 11. Westridge Cliffs — Phase 21 Full Coastal Cliff Region Redevelopment (built via westridgeBuilder.ts)

    // 12. Sunridge Hills Residential & Suburban Community is rendered by buildSunridgeHills() in sunridgeBuilder.ts

    // 13. Oceanview Bay — Phase 22 Full Coastal Bayfront & Marina Redevelopment (built via oceanviewBuilder.ts)

    // 14. Silver Sands Beach — Phase 23 Full White-Sand Beach & Ocean Pier Redevelopment (built via silverSandsBuilder.ts)

    // 15. Eastern Frontier — Phase 27 Full Rural, Commercial, Stream, Pond & Lookout Redevelopment (built via easternFrontierBuilder.ts)

    // 16. Evergreen Forest is now constructed in full 12-district forest ecosystem fidelity by buildEvergreenForest (Phase 16)

    // 17. Ironridge Industrial Zone is now constructed in full 12-district 3D fidelity by buildIronridgeIndustrialZone (Phase 14)

    // 18. Paradise Beach is now constructed in full 12-district coastal resort & marina fidelity by buildParadiseBeach (Phase 15)

    // 19. Silverhorn Alpine Massif Summit Research Dome
    const silverhorn = ISLAND_SETTLEMENTS.find((s) => s.id === 'silverhorn_peaks');
    if (
      silverhorn &&
      silverhorn.x >= worldStartX &&
      silverhorn.x < endX &&
      silverhorn.z >= worldStartZ &&
      silverhorn.z < endZ
    ) {
      const shBaseGeo = new THREE.CylinderGeometry(20, 22, 12, 16);
      const shDomeGeo = new THREE.SphereGeometry(20, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
      disposables.push(shBaseGeo, shDomeGeo);
      const shBase = new THREE.Mesh(shBaseGeo, this.landmarkWhiteMaterial);
      shBase.position.set(silverhorn.x - worldStartX + 44, silverhorn.targetElevation + 6, silverhorn.z - worldStartZ - 54);
      const shDome = new THREE.Mesh(shDomeGeo, this.landmarkGlassMaterial);
      shDome.position.set(silverhorn.x - worldStartX + 44, silverhorn.targetElevation + 12, silverhorn.z - worldStartZ - 54);
      group.add(shBase, shDome);
    }

    // 20. Redwood Wildlife Sanctuary Visitor Lodge & Observation Deck
    const redwood = ISLAND_SETTLEMENTS.find((s) => s.id === 'redwood_sanctuary');
    if (
      redwood &&
      redwood.x >= worldStartX &&
      redwood.x < endX &&
      redwood.z >= worldStartZ &&
      redwood.z < endZ
    ) {
      const lodgeGeo = new THREE.BoxGeometry(36, 10, 22);
      const roofGeo = new THREE.ConeGeometry(24, 8, 4);
      roofGeo.rotateY(Math.PI * 0.25);
      const deckGeo = new THREE.BoxGeometry(46, 1.4, 30);
      disposables.push(lodgeGeo, roofGeo, deckGeo);
      const deck = new THREE.Mesh(deckGeo, this.ruralRoadMaterial);
      deck.position.set(redwood.x - worldStartX + 42, redwood.targetElevation + 0.7, redwood.z - worldStartZ - 58);
      const lodge = new THREE.Mesh(lodgeGeo, this.ruralRoadMaterial);
      lodge.position.set(redwood.x - worldStartX + 42, redwood.targetElevation + 6, redwood.z - worldStartZ - 58);
      const roof = new THREE.Mesh(roofGeo, this.landmarkAccentMaterial);
      roof.position.set(redwood.x - worldStartX + 42, redwood.targetElevation + 15, redwood.z - worldStartZ - 58);
      group.add(deck, lodge, roof);
    }

    // 21. Clearwater Fjord Port Quay & Crane
    const clearwater = ISLAND_SETTLEMENTS.find((s) => s.id === 'clearwater_fjord');
    if (
      clearwater &&
      clearwater.x >= worldStartX &&
      clearwater.x < endX &&
      clearwater.z >= worldStartZ &&
      clearwater.z < endZ
    ) {
      const quayGeo = new THREE.BoxGeometry(160, 2.5, 50);
      const gantryGeo = new THREE.BoxGeometry(12, 34, 38);
      disposables.push(quayGeo, gantryGeo);
      const quay = new THREE.Mesh(quayGeo, this.bridgePylonMaterial);
      quay.position.set(clearwater.x - worldStartX + 48, clearwater.targetElevation + 0.5, clearwater.z - worldStartZ - 56);
      const gantry = new THREE.Mesh(gantryGeo, this.landmarkAccentMaterial);
      gantry.position.set(clearwater.x - worldStartX + 18, clearwater.targetElevation + 17, clearwater.z - worldStartZ - 52);
      group.add(quay, gantry);
    }

    // 22. West Horizon Airfield Runway & ATC Tower
    const westHorizon = ISLAND_SETTLEMENTS.find((s) => s.id === 'west_horizon_airfield');
    if (
      westHorizon &&
      westHorizon.x >= worldStartX - 250 &&
      westHorizon.x <= endX + 250 &&
      westHorizon.z >= worldStartZ - 250 &&
      westHorizon.z <= endZ + 250
    ) {
      const rwGeo = new THREE.BoxGeometry(40, 0.35, 1300);
      disposables.push(rwGeo);
      const rw = new THREE.Mesh(rwGeo, this.runwayMaterial);
      rw.position.set(westHorizon.x - worldStartX, westHorizon.targetElevation + 0.12, westHorizon.z - worldStartZ);
      rw.rotation.y = Math.PI * 0.18;
      group.add(rw);
      if (westHorizon.x >= worldStartX && westHorizon.x < endX && westHorizon.z >= worldStartZ && westHorizon.z < endZ) {
        const towerGeo = new THREE.CylinderGeometry(4.2, 6, 38, 12);
        disposables.push(towerGeo);
        const tower = new THREE.Mesh(towerGeo, this.landmarkWhiteMaterial);
        tower.position.set(westHorizon.x - worldStartX - 75, westHorizon.targetElevation + 19, westHorizon.z - worldStartZ - 48);
        group.add(tower);
      }
    }

    // 23. Canyon Ridge Town Civic Tower & Water Tank
    const canyon = ISLAND_SETTLEMENTS.find((s) => s.id === 'canyon_mesa_outpost');
    if (
      canyon &&
      canyon.x >= worldStartX &&
      canyon.x < endX &&
      canyon.z >= worldStartZ &&
      canyon.z < endZ
    ) {
      const hallGeo = new THREE.BoxGeometry(36, 15, 24);
      const tankGeo = new THREE.CylinderGeometry(8, 8, 12, 14);
      disposables.push(hallGeo, tankGeo);
      const hall = new THREE.Mesh(hallGeo, this.landmarkFacadeMaterial);
      hall.position.set(canyon.x - worldStartX + 46, canyon.targetElevation + 7.5, canyon.z - worldStartZ - 54);
      const tank = new THREE.Mesh(tankGeo, this.landmarkWhiteMaterial);
      tank.position.set(canyon.x - worldStartX + 80, canyon.targetElevation + 18, canyon.z - worldStartZ - 54);
      group.add(hall, tank);
    }

    // 24. Golden Plains Ranches Barn (with Gable Roof & Door Trim) & Twin Grain Silos
    const golden = ISLAND_SETTLEMENTS.find((s) => s.id === 'golden_plains_ranch');
    if (
      golden &&
      golden.x >= worldStartX &&
      golden.x < endX &&
      golden.z >= worldStartZ &&
      golden.z < endZ
    ) {
      const barnGeo = new THREE.BoxGeometry(28, 10, 20);
      const barnRoofGeo = new THREE.ConeGeometry(20, 6.5, 4);
      barnRoofGeo.rotateY(Math.PI * 0.25);
      const barnTrimGeo = new THREE.BoxGeometry(7, 6.5, 0.6);
      const siloGeo = new THREE.CylinderGeometry(3.8, 3.8, 18, 12);
      const siloDomeGeo = new THREE.SphereGeometry(3.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
      disposables.push(barnGeo, barnRoofGeo, barnTrimGeo, siloGeo, siloDomeGeo);

      const bx = golden.x - worldStartX + 38;
      const bz = golden.z - worldStartZ - 72;
      const by = golden.targetElevation;

      const barn = new THREE.Mesh(barnGeo, this.landmarkAccentMaterial);
      barn.position.set(bx, by + 5, bz);
      const barnRoof = new THREE.Mesh(barnRoofGeo, this.bridgeDeckMaterial);
      barnRoof.position.set(bx, by + 13.2, bz);
      const barnDoor = new THREE.Mesh(barnTrimGeo, this.landmarkWhiteMaterial);
      barnDoor.position.set(bx, by + 3.25, bz + 10.1);

      const siloA = new THREE.Mesh(siloGeo, this.landmarkWhiteMaterial);
      siloA.position.set(bx - 21, by + 9, bz - 2);
      const siloADome = new THREE.Mesh(siloDomeGeo, this.landmarkFacadeMaterial);
      siloADome.position.set(bx - 21, by + 18, bz - 2);

      const siloB = new THREE.Mesh(siloGeo, this.landmarkWhiteMaterial);
      siloB.position.set(bx - 30, by + 9, bz + 4);
      const siloBDome = new THREE.Mesh(siloDomeGeo, this.landmarkFacadeMaterial);
      siloBDome.position.set(bx - 30, by + 18, bz + 4);

      group.add(barn, barnRoof, barnDoor, siloA, siloADome, siloB, siloBDome);
    }

    // 25. Mistwood Delta Reserve Boardwalk & Azure Lagoon Cove Pavilion
    for (const ecoId of ['mistwood_wetlands', 'azure_lagoon_cove'] as const) {
      const s = ISLAND_SETTLEMENTS.find((item) => item.id === ecoId);
      if (s && s.x >= worldStartX && s.x < endX && s.z >= worldStartZ && s.z < endZ) {
        const deckGeo = new THREE.BoxGeometry(46, 1.8, 28);
        const pavGeo = new THREE.BoxGeometry(24, 8, 18);
        disposables.push(deckGeo, pavGeo);
        const deck = new THREE.Mesh(deckGeo, this.bridgeDeckMaterial);
        deck.position.set(s.x - worldStartX + 42, s.targetElevation + 0.9, s.z - worldStartZ - 52);
        const pav = new THREE.Mesh(pavGeo, this.landmarkWhiteMaterial);
        pav.position.set(s.x - worldStartX + 42, s.targetElevation + 5.8, s.z - worldStartZ - 52);
        group.add(deck, pav);
      }
    }
  }

  private disposeChunk(chunk: LoadedTerrainChunk) {
    this.rootGroup.remove(chunk.group);
    for (const geo of chunk.disposables) {
      geo.dispose();
    }
    chunk.group.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
    });
    this.chunks.delete(chunk.key);
  }

  /**
   * Streams 512m terrain chunks incrementally around the player and updates ocean position.
   */
  public update(
    playerX: number,
    playerZ: number,
    isSoftwareGl: boolean,
    elapsedSec = 0,
    streamRadiusOverride?: number
  ): TerrainStreamingStats {
    const activeStreamRadius =
      typeof streamRadiusOverride === 'number'
        ? Math.max(2, Math.min(STREAM_RADIUS_CHUNKS, Math.round(streamRadiusOverride)))
        : STREAM_RADIUS_CHUNKS;
    const activeUnloadRadius = Math.min(UNLOAD_RADIUS_CHUNKS, activeStreamRadius + 1);

    // Keep surrounding Ocean surface centered on player in 256m discrete steps (zero jitter)
    const snapX = Math.round(playerX / 256) * 256;
    const snapZ = Math.round(playerZ / 256) * 256;
    this.oceanMesh.position.x = snapX;
    this.oceanMesh.position.z = snapZ;
    if (this.hasExternalOceanMaterial) {
      this.oceanMesh.position.y = ISLAND_WORLD_BOUNDS.waterSurfaceY - 0.035;
    } else {
      this.oceanMesh.position.y = ISLAND_WORLD_BOUNDS.waterSurfaceY - 0.02 + Math.sin(elapsedSec * 0.85) * 0.08;
      if (this.oceanWaveMap) {
        this.oceanWaveMap.offset.set((elapsedSec * 0.028) % 1, (elapsedSec * 0.019) % 1);
      }
    }

    const pcx = Math.floor(playerX / CHUNK_SIZE_METERS);
    const pcz = Math.floor(playerZ / CHUNK_SIZE_METERS);
    const jumpedChunks =
      Math.abs(pcx - this.lastPlayerChunkX) >= 2 ||
      Math.abs(pcz - this.lastPlayerChunkZ) >= 2 ||
      !this.chunks.has(`${pcx},${pcz}`);

    // Unload distant chunks safely
    if (pcx !== this.lastPlayerChunkX || pcz !== this.lastPlayerChunkZ || activeStreamRadius < STREAM_RADIUS_CHUNKS) {
      this.lastPlayerChunkX = pcx;
      this.lastPlayerChunkZ = pcz;
      for (const chunk of Array.from(this.chunks.values())) {
        const dist = Math.max(Math.abs(chunk.cx - pcx), Math.abs(chunk.cz - pcz));
        if (dist > activeUnloadRadius) {
          this.disposeChunk(chunk);
        }
      }
    }

    // Prioritize nearest missing/LOD-mismatched chunks within incremental per-frame budget
    const buildQueue: { cx: number; cz: number; dist: number; lod: ChunkLodLevel }[] = [];
    for (let dz = -activeStreamRadius; dz <= activeStreamRadius; dz++) {
      for (let dx = -activeStreamRadius; dx <= activeStreamRadius; dx++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const centerX = (cx + 0.5) * CHUNK_SIZE_METERS;
        const centerZ = (cz + 0.5) * CHUNK_SIZE_METERS;
        if (
          centerX < ISLAND_WORLD_BOUNDS.minX - 1024 ||
          centerX > ISLAND_WORLD_BOUNDS.maxX + 1024 ||
          centerZ < ISLAND_WORLD_BOUNDS.minZ - 1024 ||
          centerZ > ISLAND_WORLD_BOUNDS.maxZ + 1024
        ) {
          continue;
        }
        // Skip generating ocean-floor-only chunks far out in deep sea where ocean plane already covers water
        const coastCenter = getCoastlineSignedDistance(centerX, centerZ);
        if (coastCenter < -950) continue;

        const dist = Math.max(Math.abs(dx), Math.abs(dz));
        const desiredLod = getDesiredLod(dist);
        const key = `${cx},${cz}`;
        const existing = this.chunks.get(key);
        if (!existing || existing.lod !== desiredLod) {
          buildQueue.push({ cx, cz, dist, lod: desiredLod });
        }
      }
    }

    buildQueue.sort((a, b) => a.dist - b.dist);
    const maxBuildsThisFrame = this.firstTick ? 5 : jumpedChunks ? 9 : 1;
    this.firstTick = false;

    const builtLimit = Math.min(buildQueue.length, maxBuildsThisFrame);
    for (let i = 0; i < builtLimit; i++) {
      const item = buildQueue[i];
      const key = `${item.cx},${item.cz}`;
      const existing = this.chunks.get(key);
      if (existing) {
        this.disposeChunk(existing);
      }
      const chunk = this.buildChunk(item.cx, item.cz, item.lod, isSoftwareGl);
      this.chunks.set(key, chunk);
    }

    let lod0Count = 0;
    let lod1Count = 0;
    let lod2Count = 0;
    for (const c of this.chunks.values()) {
      if (c.lod === 0) lod0Count++;
      else if (c.lod === 1) lod1Count++;
      else lod2Count++;
    }

    const pSample = sampleBiomeAndHeight(playerX, playerZ);
    this.lastStats = {
      loadedChunksCount: this.chunks.size,
      lod0Count,
      lod1Count,
      lod2Count,
      playerChunkX: pcx,
      playerChunkZ: pcz,
      playerElevationM: Math.round(pSample.height * 10) / 10,
      playerBiome: pSample.biome,
    };
    return this.lastStats;
  }

  public applyPolyHavenPbrMaterials(upgrader: PolyHavenPbrSceneUpgrader): void {
    this.usesPolyHavenRoughness = true;
    const maxAniso = upgrader.anisotropy;

    // Terrain uses vertexColors for multi-biome shading (grass, sand, snow); enforce
    // SRGBColorSpace on colour map only, NoColorSpace on data maps, RepeatWrapping & anisotropy 8.
    if (this.terrainMaterial.map) {
      configurePbrTexture(
        this.terrainMaterial.map,
        true,
        maxAniso,
        this.terrainMaterial.map.repeat.x,
        this.terrainMaterial.map.repeat.y
      );
    }
    if (this.terrainMaterial.roughnessMap) {
      configurePbrTexture(
        this.terrainMaterial.roughnessMap,
        false,
        maxAniso,
        this.terrainMaterial.roughnessMap.repeat.x,
        this.terrainMaterial.roughnessMap.repeat.y
      );
    }
    if (this.terrainMaterial.normalMap) {
      configurePbrTexture(
        this.terrainMaterial.normalMap,
        false,
        maxAniso,
        this.terrainMaterial.normalMap.repeat.x,
        this.terrainMaterial.normalMap.repeat.y
      );
    }
    this.terrainMaterial.userData.polyHavenPbrDynamic = true;
    this.terrainMaterial.needsUpdate = true;

    // Pale stone (2 m x 2 m tile) on bridges, pylons, curbs, medians, rocks, concrete & tunnel portals
    upgrader.upgradeSharedMaterial(this.bridgeDeckMaterial, 'pale_stone', {
      repeatX: 6,
      repeatY: 10,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.bridgePylonMaterial, 'pale_stone', {
      repeatX: 2,
      repeatY: 4,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.sidewalkCurbMaterial, 'pale_stone', {
      repeatX: 3,
      repeatY: 1,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.jerseyMedianMaterial, 'pale_stone', {
      repeatX: 5,
      repeatY: 1,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.rockMat, 'pale_stone', {
      repeatX: 2,
      repeatY: 2,
      useTextureColor: true,
      dynamicWeatherRoughness: true,
    });
    upgrader.upgradeSharedMaterial(this.concreteRoadMaterial, 'pale_stone', {
      repeatX: 4,
      repeatY: 10,
      dynamicWeatherRoughness: true,
    });
    upgrader.upgradeSharedMaterial(this.landmarkWhiteMaterial, 'pale_stone', {
      repeatX: 4,
      repeatY: 4,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.tunnelPortalMaterial, 'pale_stone', {
      repeatX: 4,
      repeatY: 4,
    });

    // Bark & leaves on trees
    upgrader.upgradeSharedMaterial(this.trunkMat, 'bark', {
      repeatX: 1.5,
      repeatY: 2,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.pineCanopyMat, 'leaves', {
      repeatX: 3,
      repeatY: 3,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.pineUpperMat, 'leaves', {
      repeatX: 2.5,
      repeatY: 2.5,
      useTextureColor: true,
    });

    // Soil on banks, rural roads & dirt tracks
    upgrader.upgradeSharedMaterial(this.dirtRoadMaterial, 'soil', {
      repeatX: 4,
      repeatY: 12,
      useTextureColor: true,
      dynamicWeatherRoughness: true,
    });
    upgrader.upgradeSharedMaterial(this.ruralRoadMaterial, 'soil', {
      repeatX: 4,
      repeatY: 12,
      useTextureColor: true,
      dynamicWeatherRoughness: true,
    });

    // Asphalt roads & runways
    upgrader.upgradeSharedMaterial(this.asphaltRoadMaterial, 'asphalt', {
      repeatX: 4,
      repeatY: 10,
      dynamicWeatherRoughness: true,
    });
    upgrader.upgradeSharedMaterial(this.runwayMaterial, 'asphalt', {
      repeatX: 12,
      repeatY: 60,
    });

    // Timber piers, railings & rail sleepers
    upgrader.upgradeSharedMaterial(this.bridgeTimberMaterial, 'wood', {
      repeatX: 3,
      repeatY: 1.5,
      useTextureColor: true,
    });
    upgrader.upgradeSharedMaterial(this.railSleeperMaterial, 'wood', {
      repeatX: 1.5,
      repeatY: 0.5,
      useTextureColor: true,
    });

    // Plaster walls & landmarks
    upgrader.upgradeSharedMaterial(this.landmarkFacadeMaterial, 'plaster', {
      repeatX: 8,
      repeatY: 12,
    });
    upgrader.upgradeSharedMaterial(this.landmarkAccentMaterial, 'plaster', {
      repeatX: 4,
      repeatY: 4,
    });
    upgrader.upgradeSharedMaterial(this.highwaySignGreenMaterial, 'plaster', {
      repeatX: 2,
      repeatY: 1,
    });
    upgrader.upgradeSharedMaterial(this.plazaCanopyMaterial, 'plaster', {
      repeatX: 4,
      repeatY: 4,
    });
  }

  public setWeatherWetness(wetness01: number): void {
    const w = Math.max(0, Math.min(1, wetness01));
    if (Math.abs(w - this.lastWeatherWetness) < 0.02) return;
    this.lastWeatherWetness = w;
    if (this.usesPolyHavenRoughness) {
      this.terrainMaterial.roughness = 0.92 - w * 0.28;
      this.asphaltRoadMaterial.roughness = 1.0 - w * 0.36;
      this.asphaltRoadMaterial.metalness = 0.08 + w * 0.16;
      this.concreteRoadMaterial.roughness = 1.0 - w * 0.32;
      this.ruralRoadMaterial.roughness = 1.0 - w * 0.3;
      this.dirtRoadMaterial.roughness = 1.0 - w * 0.34;
      this.rockMat.roughness = 1.0 - w * 0.32;
      return;
    }
    this.terrainMaterial.roughness = 0.92 - w * 0.28;
    this.asphaltRoadMaterial.roughness = 0.68 - w * 0.36;
    this.asphaltRoadMaterial.metalness = 0.14 + w * 0.16;
    this.concreteRoadMaterial.roughness = 0.74 - w * 0.32;
    this.ruralRoadMaterial.roughness = 0.88 - w * 0.3;
    this.dirtRoadMaterial.roughness = 0.94 - w * 0.34;
    this.rockMat.roughness = 0.86 - w * 0.32;
  }

  public getOceanMesh(): THREE.Mesh {
    return this.oceanMesh;
  }

  public setOceanMaterial(material: THREE.Material): void {
    if (!this.hasExternalOceanMaterial && this.oceanMesh.material instanceof THREE.Material) {
      this.oceanMesh.material.dispose();
    }
    this.oceanMesh.material = material;
    this.oceanMesh.receiveShadow = true;
    this.oceanMesh.position.y = ISLAND_WORLD_BOUNDS.waterSurfaceY - 0.035;
    this.hasExternalOceanMaterial = true;
  }

  public updateWaterSurface(elapsedSec: number, waveScale = 0.7, chopIntensity = 0.3): void {
    if (this.hasExternalOceanMaterial) {
      this.oceanMesh.position.y = ISLAND_WORLD_BOUNDS.waterSurfaceY - 0.035;
    } else {
      this.oceanMesh.position.y = -0.38 + Math.sin(elapsedSec * 1.15) * 0.06 * waveScale;
      if (this.oceanWaveMap) {
        this.oceanWaveMap.offset.set(
          (elapsedSec * 0.018 * (0.6 + chopIntensity)) % 1,
          (elapsedSec * 0.012) % 1
        );
      }
    }
    this.freshwaterMaterial.roughness = Math.max(0.08, Math.min(0.45, 0.14 + chopIntensity * 0.18));
    this.freshwaterMaterial.opacity = Math.max(0.78, Math.min(0.94, 0.86 + Math.sin(elapsedSec * 1.3) * 0.03));
  }

  public getStats(): TerrainStreamingStats {
    return this.lastStats;
  }

  public dispose() {
    for (const c of Array.from(this.chunks.values())) {
      this.disposeChunk(c);
    }
    this.oceanMesh.geometry.dispose();
    if (!this.hasExternalOceanMaterial && this.oceanMesh.material instanceof THREE.Material) {
      this.oceanMesh.material.dispose();
    }
    this.terrainMaterial.dispose();
    this.bridgeDeckMaterial.dispose();
    this.asphaltRoadMaterial.dispose();
    this.concreteRoadMaterial.dispose();
    this.ruralRoadMaterial.dispose();
    this.dirtRoadMaterial.dispose();
    this.highwayStripeMaterial.dispose();
    this.roadEdgeLineMaterial.dispose();
    this.sidewalkCurbMaterial.dispose();
    this.railwayMaterial.dispose();
    this.bridgePylonMaterial.dispose();
    this.tunnelPortalMaterial.dispose();
    this.freshwaterMaterial.dispose();
    this.runwayMaterial.dispose();
    this.pineCanopyMat.dispose();
    this.pineUpperMat.dispose();
    this.trunkMat.dispose();
    this.rockMat.dispose();
    this.landmarkFacadeMaterial.dispose();
    this.landmarkGlassMaterial.dispose();
    this.landmarkAccentMaterial.dispose();
    this.landmarkWhiteMaterial.dispose();
    this.jerseyMedianMaterial.dispose();
    this.guardrailMaterial.dispose();
    this.highwaySignGreenMaterial.dispose();
    this.plazaCanopyMaterial.dispose();
    this.bridgeSteelMaterial.dispose();
    this.bridgeTimberMaterial.dispose();
    this.tunnelAmberLightMaterial.dispose();
    this.mountainChevronMaterial.dispose();
    this.railSteelMaterial.dispose();
    this.railSleeperMaterial.dispose();
    this.railSignalGreenMaterial.dispose();
    this.terrainAlbedoMap?.dispose();
    this.terrainRoughnessMap?.dispose();
    this.terrainNormalMap?.dispose();
    this.oceanWaveMap?.dispose();
    this.pineCanopyGeo.dispose();
    this.pineUpperGeo.dispose();
    this.trunkGeo.dispose();
    this.rockGeo.dispose();
    this.jerseyBarrierGeo.dispose();
    this.guardrailSegmentGeo.dispose();
    this.railSleeperGeo.dispose();
  }
}
