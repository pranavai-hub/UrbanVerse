import * as THREE from 'three';
import {
  ISLAND_RIVERS,
  ISLAND_WORLD_BOUNDS,
  TerrainBiome,
  ZENITH_LAKE_SPEC,
  LAKEWOOD_BASIN_SPEC,
  SILVERHORN_ALPINE_LAKE_SPEC,
  MISTWOOD_SANCTUARY_LAKE_SPEC,
  isPointOnIslandLand,
  sampleBiomeAndHeight,
  sampleWaterBodyAt,
} from '../world/islandGeography';
import { SeasonState, WeatherState } from '../../types/game';
import {
  ANIMAL_SPECIES_CATALOG,
  ANIMAL_SPECIES_BY_ID,
  AnimalBehaviorCode,
  AnimalSocialStructure,
  AnimalSpeciesDefinition,
  AnimalSpeciesId,
  TOTAL_WILDLIFE_ANIMALS,
} from './AnimalSpeciesCatalog';
import {
  AnimalRigHandles,
  buildSpeciesAnimalRig,
  buildTier2AnimalLodGroup,
  sharedWildlifeAssetCache,
} from './AnimalModels';
import { animateAnimalRig } from './AnimalAnimations';
import {
  EcosystemSummaryMetrics,
  HabitatEcosystemEngine,
  URBANVERSE_HABITATS,
} from './AnimalHabitatsAndMigration';
import {
  GroupMemberSample,
  SimpleObstacle2D,
  computeGroupSteeringDelta,
  evaluateAnimalPerception,
  stepFlyingBirdPosition,
  stepLandAnimalPosition,
  stepMarineAndAmphibiousPosition,
  triggerWildlifeSpatialAudio,
} from './AnimalLocomotionAndBoundaries';

export const WILDLIFE_CELL_SIZE_M = 256;
export const WILDLIFE_DELTAS_STORAGE_KEY = 'urbanverse_wildlife_deltas_v1';

export type WildlifeLodTier = 1 | 2 | 3 | 4;

export interface WildlifePersistentDelta {
  animalIndex: number;
  persistentId: string;
  speciesId: AnimalSpeciesId;
  posX: number;
  posZ: number;
  anchorX: number;
  anchorZ: number;
  behavior: AnimalBehaviorCode;
  interactionCount: number;
  tamedTrust: number;
}

export interface WildlifeStepOptions {
  season?: SeasonState;
  isDrivingRoadVehicle?: boolean;
  isDrivingWatercraft?: boolean;
  obstacles?: readonly SimpleObstacle2D[];
  elapsedSec?: number;
}

export interface NearbyWildlifeSnapshot {
  animalIndex: number;
  persistentId: string;
  speciesId: AnimalSpeciesId;
  commonName: string;
  socialStructure: AnimalSocialStructure;
  x: number;
  y: number;
  z: number;
  heading: number;
  bankAngleRad: number;
  behavior: AnimalBehaviorCode;
  distSq: number;
  tier: WildlifeLodTier;
  isDomesticFriendly: boolean;
  crossedShoreline?: boolean;
}

export interface WildlifeSimulationMetrics {
  totalIdentities: number;
  speciesCount: number;
  tier1Full3DCount: number;
  tier2Simplified3DCount: number;
  tier3HerdSimulatedCount: number;
  tier4StatisticalCount: number;
  activeTier1RigCount: number;
  activeTier2MeshCount: number;
  activeTier3InstancedCount: number;
  soaMemoryBytes: number;
  spatialCellCount: number;
  lastStepDurationMs: number;
  persistentDeltasCount: number;
  ecosystem: EcosystemSummaryMetrics;
}

interface HabitatAnchor {
  x: number;
  z: number;
  y: number;
  biome: TerrainBiome;
}

function hashU32(seed: number): number {
  let x = (seed ^ 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function formatPersistentAnimalId(animalIndex: number): string {
  return `UV_WLD_${String(Math.max(0, animalIndex | 0)).padStart(6, '0')}`;
}

export function behaviorLabelFromCode(code: AnimalBehaviorCode): string {
  switch (code) {
    case 1:
      return 'Grazing & Foraging';
    case 2:
      return 'Walking & Trotting';
    case 3:
      return 'Alert Fleeing';
    case 4:
      return 'Drinking at Water';
    case 5:
      return 'Resting & Sleeping';
    case 6:
      return 'Soaring in Flight';
    case 7:
      return 'Perched';
    case 8:
      return 'Swimming';
    case 9:
      return 'Pecking & Grooming';
    case 10:
      return 'Hopping';
    case 11:
      return 'Diving Underwater';
    case 12:
      return 'Surfacing & Breaching';
    case 0:
    default:
      return 'Idle & Observing';
  }
}

export const isInsideViceBayUrbanZone = (x: number, z: number): boolean =>
  x >= -135 && x <= 75 && z >= -185 && z <= 195;

export const isUrbanSafeSpecies = (id: AnimalSpeciesId): boolean =>
  id === 'dog' ||
  id === 'cat' ||
  id === 'squirrel' ||
  id === 'songbird' ||
  id === 'seagull' ||
  id === 'fish';

/**
 * Evaluates natural ecological behavior for a given animal species by hour, weather, and seed.
 */
export function computeEcologicalBehavior(
  spec: AnimalSpeciesDefinition,
  hourOfDay: number,
  seed: number,
  isSevereWeather: boolean
): AnimalBehaviorCode {
  const h = ((hourOfDay % 24) + 24) % 24;

  // Pelagic & deep aquatic life
  if (spec.locomotion === 'aquatic') {
    if ((spec.id === 'dolphin' || spec.id === 'whale') && (seed % 19) === 0) {
      return 12; // periodic surface breach
    }
    if ((seed % 17) === 0) return 11; // deep dive
    return 8;
  }

  // Amphibious animals alternate shoreline foraging, swimming & resting
  if (spec.locomotion === 'semi_aquatic' || spec.locomotion === 'benthic') {
    if (spec.id === 'frog' && isSevereWeather) return 10; // frogs hop actively in rain
    if (isSevereWeather && spec.scientificGroup === 'bird') return 5;
    if (h >= 22 || h < 5) {
      return spec.id === 'crab' || spec.id === 'octopus' ? 2 : 5;
    }
    const slot = (Math.floor(h * 2) + seed) % 10;
    if (spec.locomotion === 'benthic') {
      return slot < 5 ? 2 : slot < 8 ? 1 : 0;
    }
    if (slot < 4) return 8; // swim
    if (slot < 6) return 1; // forage / graze
    if (slot === 6 && spec.scientificGroup === 'bird') return 9; // preen/groom
    if (slot === 7 && spec.scientificGroup === 'bird') return 6; // short coastal flight
    return 2;
  }

  // Flying birds
  if (spec.locomotion === 'avian') {
    if (isSevereWeather || (spec.activePeriod !== 'nocturnal' && (h >= 21 || h < 5.5))) {
      return 5; // nocturnal roosting / storm shelter
    }
    if (spec.activePeriod === 'nocturnal' && h >= 8 && h < 18) {
      return 7; // owl perched during daytime
    }
    const slot = (Math.floor(h * 2) + seed) % 12;
    if (slot < 6) return 6; // flying / soaring
    if (slot < 9) return 7; // perched
    if (slot < 11) return 9; // pecking / grooming
    return 2; // short ground hop/walk
  }

  // Nocturnal vs crepuscular vs diurnal mammals & reptiles
  const isRestingWindow =
    spec.activePeriod === 'nocturnal'
      ? h >= 8.5 && h < 17.5
      : spec.activePeriod === 'crepuscular'
      ? (h >= 12 && h < 15.2) || h >= 23.5 || h < 4.5
      : h >= 22.5 || h < 5.5;

  if (isRestingWindow || (isSevereWeather && !spec.isDomesticFriendly && (seed & 1) === 0)) {
    return 5;
  }

  const slotPhase = (Math.floor(h * 2) + seed) % 12;
  if (slotPhase < 4) return 1; // graze/forage
  if (slotPhase < 7) return spec.locomotion === 'small_hopper' ? 10 : 2; // hop or walk/trot
  if (slotPhase === 7) return 4; // drink
  if (slotPhase === 8) return 9; // groom / peck
  return 0; // alert idle
}

/**
 * Pure TypedArray Struct-of-Arrays + flat CSR Spatial Hash Simulation
 * managing 200,000 persistent animals across all 46 species & 15 UrbanVerse habitats.
 */
export class WildlifeSimulation {
  public readonly count: number;
  public readonly ecosystem = new HabitatEcosystemEngine();

  // Compact SOA arrays (~40 bytes per animal = ~8.0 MB for 200,000 animals)
  public readonly posX: Float32Array;
  public readonly posZ: Float32Array;
  public readonly posY: Float32Array;
  public readonly anchorX: Float32Array;
  public readonly anchorZ: Float32Array;
  public readonly heading: Float32Array;
  public readonly altOrDepthOffset: Float32Array;
  public readonly bankAngleRad: Float32Array;
  public readonly herdId: Uint16Array;
  public readonly seed: Uint16Array;
  public readonly speciesIdx: Uint8Array;
  public readonly behaviorState: Uint8Array;
  public readonly lodTier: Uint8Array;
  public readonly ageMaturity: Uint8Array;

  // Spatial CSR cell grid covering 66km × 68km at 256m cell resolution
  public readonly cellSize = WILDLIFE_CELL_SIZE_M;
  public readonly gridCols: number;
  public readonly gridRows: number;
  public readonly cellOffsets: Int32Array;
  public readonly cellIndices: Int32Array;
  private readonly cellCounts: Int32Array;
  private readonly animalCellKey: Int32Array;

  private readonly persistentDeltas = new Map<number, WildlifePersistentDelta>();
  private readonly activeIndices = new Int32Array(2048);
  private activeIndicesCount = 0;
  private batchCursor = 0;
  private frameTick = 0;
  private lastStepMs = 0;

  private tier1Count = 0;
  private tier2Count = 0;
  private tier3Count = 0;
  private tier4Count = 0;

  private readonly groupSampleScratch: GroupMemberSample[] = [];

  constructor(count = TOTAL_WILDLIFE_ANIMALS, initialHour = 15.5) {
    this.count = Math.max(ANIMAL_SPECIES_CATALOG.length, count);

    this.posX = new Float32Array(this.count);
    this.posZ = new Float32Array(this.count);
    this.posY = new Float32Array(this.count);
    this.anchorX = new Float32Array(this.count);
    this.anchorZ = new Float32Array(this.count);
    this.heading = new Float32Array(this.count);
    this.altOrDepthOffset = new Float32Array(this.count);
    this.bankAngleRad = new Float32Array(this.count);
    this.herdId = new Uint16Array(this.count);
    this.seed = new Uint16Array(this.count);
    this.speciesIdx = new Uint8Array(this.count);
    this.behaviorState = new Uint8Array(this.count);
    this.lodTier = new Uint8Array(this.count);
    this.ageMaturity = new Uint8Array(this.count);
    this.lodTier.fill(4);

    this.gridCols = Math.ceil(ISLAND_WORLD_BOUNDS.widthMeters / this.cellSize);
    this.gridRows = Math.ceil(ISLAND_WORLD_BOUNDS.depthMeters / this.cellSize);
    const numCells = this.gridCols * this.gridRows;
    this.cellCounts = new Int32Array(numCells);
    this.cellOffsets = new Int32Array(numCells + 1);
    this.cellIndices = new Int32Array(this.count);
    this.animalCellKey = new Int32Array(this.count);

    this.populateHabitats(initialHour);
    this.rebuildSpatialIndex();
  }

  private worldToCell(x: number, z: number): number {
    const col = Math.max(
      0,
      Math.min(this.gridCols - 1, Math.floor((x - ISLAND_WORLD_BOUNDS.minX) / this.cellSize))
    );
    const row = Math.max(
      0,
      Math.min(this.gridRows - 1, Math.floor((z - ISLAND_WORLD_BOUNDS.minZ) / this.cellSize))
    );
    return row * this.gridCols + col;
  }

  private populateHabitats(initialHour: number): void {
    const biomeBuckets = new Map<TerrainBiome, HabitatAnchor[]>();
    const addAnchor = (x: number, z: number, forceBiome?: TerrainBiome) => {
      const sample = sampleBiomeAndHeight(x, z);
      let biome = forceBiome ?? sample.biome;
      if (biome === 'river_lake' && !sampleWaterBodyAt(x, z).inWater) {
        biome = 'wetland';
      }
      if (biome !== 'river_lake' && biome !== 'ocean' && sampleWaterBodyAt(x, z).inWater) {
        return;
      }
      let list = biomeBuckets.get(biome);
      if (!list) {
        list = [];
        biomeBuckets.set(biome, list);
      }
      list.push({ x, z, y: sample.height, biome });
    };

    // Sample evenly distributed island, cliff, wetland & near-shore points across the entire island
    for (let x = -50000; x <= 4500; x += 1250) {
      for (let z = -26000; z <= 26000; z += 1250) {
        const sample = sampleBiomeAndHeight(x, z);
        if (sample.biome === 'road' || sample.biome === 'alpine_snow') continue;
        if (sample.biome === 'ocean') {
          const nearShore =
            isPointOnIslandLand(x + 950, z) ||
            isPointOnIslandLand(x - 950, z) ||
            isPointOnIslandLand(x, z + 950) ||
            isPointOnIslandLand(x, z - 950);
          if (!nearShore) continue;
        }
        if (sample.biome === 'river_lake' && !sampleWaterBodyAt(x, z).inWater) continue;
        addAnchor(x, z, sample.biome);
      }
    }

    // Freshwater lakes & riverbanks
    for (const lake of [
      ZENITH_LAKE_SPEC,
      LAKEWOOD_BASIN_SPEC,
      SILVERHORN_ALPINE_LAKE_SPEC,
      MISTWOOD_SANCTUARY_LAKE_SPEC,
    ]) {
      if (sampleWaterBodyAt(lake.cx, lake.cz).inWater) {
        addAnchor(lake.cx, lake.cz, 'river_lake');
      }
      for (let k = 0; k < 16; k++) {
        const ang = (k / 16) * Math.PI * 2;
        const lx = lake.cx + Math.cos(ang) * lake.rx * 0.42;
        const lz = lake.cz + Math.sin(ang) * lake.rz * 0.42;
        if (sampleWaterBodyAt(lx, lz).inWater) {
          addAnchor(lx, lz, 'river_lake');
        }
        const wx = lake.cx + Math.cos(ang) * lake.rx * 1.05;
        const wz = lake.cz + Math.sin(ang) * lake.rz * 1.05;
        if (isPointOnIslandLand(wx, wz)) {
          addAnchor(wx, wz, 'wetland');
        }
      }
    }
    for (const river of ISLAND_RIVERS) {
      for (const pt of river.points) {
        if (sampleWaterBodyAt(pt.x, pt.z).inWater) {
          addAnchor(pt.x, pt.z, 'river_lake');
        }
        if (isPointOnIslandLand(pt.x + pt.halfWidth * 1.2, pt.z)) {
          addAnchor(pt.x + pt.halfWidth * 1.2, pt.z, 'wetland');
        }
      }
    }

    // Seed explicit coastal beach/bay, cliff, sanctuary, town & Vice Bay park pockets
    for (const hab of URBANVERSE_HABITATS) {
      if (hab.category === 'marine_offshore') continue;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const r = hab.id === 'hab_urban_green_parks' ? 0 : Math.min(hab.radiusM * 0.45, 1600);
        const hx = hab.center.x + Math.cos(ang) * r;
        const hz = hab.center.z + Math.sin(ang) * r;
        if (isInsideViceBayUrbanZone(hx, hz)) continue;
        const s = sampleBiomeAndHeight(hx, hz);
        if (s.biome !== 'road' && s.biome !== 'alpine_snow') {
          addAnchor(hx, hz, s.biome);
        }
      }
    }

    // Vice Bay urban park & coastal pockets (strictly safe urban fauna only!)
    addAnchor(22, 16, 'urban'); // Bayview Botanical Park
    addAnchor(14, -4, 'urban');
    addAnchor(-22, 118, 'urban'); // Civic Plaza lawn
    addAnchor(52, 0, 'beach'); // Vice Bay Marina Beach
    addAnchor(48, 92, 'beach'); // South Harbour Beachfront
    addAnchor(130, 12, 'ocean'); // Vice Bay Harbor fish/marine offshore
    addAnchor(160, -28, 'ocean');
    addAnchor(-420, -340, 'forest'); // Outer Emerald Forest Preserve
    addAnchor(-480, -280, 'forest');

    // Eastern Frontier meadow, woodland, stream & mirror pond habitats
    addAnchor(225, 3440, 'grassland');
    addAnchor(245, 3490, 'farmland');
    addAnchor(215, 3585, 'forest');
    addAnchor(220, 3655, 'forest');
    addAnchor(232, 3760, 'river_lake');
    addAnchor(268, 3760, 'wetland');
    addAnchor(480, 3453, 'river_lake');
    addAnchor(515, 3478, 'wetland');
    addAnchor(615, 3785, 'forest');

    // Per-species verified anchor pools respecting allowedBiomes, preferredRegions & urban safety rules
    const speciesAnchors: HabitatAnchor[][] = ANIMAL_SPECIES_CATALOG.map((spec) => {
      const urbanAllowed = isUrbanSafeSpecies(spec.id);
      const candidates: HabitatAnchor[] = [];
      for (const biome of spec.allowedBiomes) {
        const bucket = biomeBuckets.get(biome);
        if (!bucket) continue;
        for (const pt of bucket) {
          if (!urbanAllowed && isInsideViceBayUrbanZone(pt.x, pt.z)) continue;
          if (spec.preferredRegions && spec.preferredRegions.length > 0) {
            const inRegion = spec.preferredRegions.some(
              (reg) => Math.hypot(pt.x - reg.x, pt.z - reg.z) <= reg.radius
            );
            if (!inRegion) continue;
          }
          candidates.push(pt);
        }
      }
      if (candidates.length === 0) {
        for (const biome of spec.allowedBiomes) {
          const bucket = biomeBuckets.get(biome);
          if (bucket) {
            for (const pt of bucket) {
              if (!urbanAllowed && isInsideViceBayUrbanZone(pt.x, pt.z)) continue;
              candidates.push(pt);
            }
          }
        }
      }
      if (candidates.length === 0) {
        if (spec.waterPreference === 'marine') {
          candidates.push({ x: -20600, z: 6200, y: -3, biome: 'ocean' });
        } else {
          candidates.push({ x: -6400, z: -7200, y: 48, biome: 'forest' });
        }
      }
      return candidates;
    });

    const speciesCutoffs: number[] = [];
    let running = 0;
    for (let si = 0; si < ANIMAL_SPECIES_CATALOG.length; si++) {
      running += ANIMAL_SPECIES_CATALOG[si].populationCount;
      speciesCutoffs.push(
        si === ANIMAL_SPECIES_CATALOG.length - 1
          ? this.count
          : Math.round((running / TOTAL_WILDLIFE_ANIMALS) * this.count)
      );
    }

    let curSpecIdx = 0;
    let currentHerdId = 1;
    let herdRemaining = 0;
    let herdCenterX = 0;
    let herdCenterZ = 0;
    let herdCenterY = 0;

    for (let i = 0; i < this.count; i++) {
      while (curSpecIdx < ANIMAL_SPECIES_CATALOG.length - 1 && i >= speciesCutoffs[curSpecIdx]) {
        curSpecIdx++;
        herdRemaining = 0;
      }

      const spec = ANIMAL_SPECIES_CATALOG[curSpecIdx];
      const hA = hashU32(i + 41);
      const hB = hashU32(i * 5 + 109);

      if (herdRemaining <= 0) {
        const pool = speciesAnchors[curSpecIdx];
        const anchor = pool[hA % pool.length];
        herdCenterX = anchor.x;
        herdCenterZ = anchor.z;
        herdCenterY = anchor.y;
        const span = Math.max(1, spec.herdMax - spec.herdMin + 1);
        herdRemaining = spec.herdMin + (hB % span);
        currentHerdId = (currentHerdId + 1) & 0xffff;
      }
      herdRemaining--;

      const spread =
        (spec.id === 'dog' || spec.id === 'cat' || spec.id === 'squirrel') &&
        Math.hypot(herdCenterX, herdCenterZ) < 160
          ? 7
          : spec.waterPreference === 'marine'
          ? 8
          : spec.locomotion === 'semi_aquatic' || spec.locomotion === 'benthic'
          ? 12
          : 50;
      const ang = ((hB & 0xff) / 255) * Math.PI * 2;
      const dist = Math.max(1.2, (((hB >>> 8) & 0xff) / 255) * spread);
      const ax = herdCenterX + Math.cos(ang) * dist;
      const az = herdCenterZ + Math.sin(ang) * dist;

      let finalX = ax;
      let finalZ = az;
      let finalY = herdCenterY;
      let altOrDepth = 0;

      if (spec.waterPreference === 'marine') {
        const isAquaticOk =
          sampleWaterBodyAt(ax, az).inWater || sampleBiomeAndHeight(ax, az).biome === 'ocean';
        if (!isAquaticOk) {
          finalX = herdCenterX;
          finalZ = herdCenterZ;
        }
        altOrDepth = spec.id === 'whale' ? -1.4 : spec.id === 'dolphin' ? -0.55 : -0.45;
        finalY = ISLAND_WORLD_BOUNDS.waterSurfaceY + altOrDepth;
      } else if (spec.locomotion === 'avian') {
        if (!isUrbanSafeSpecies(spec.id) && isInsideViceBayUrbanZone(ax, az)) {
          finalX = herdCenterX;
          finalZ = herdCenterZ;
        }
        altOrDepth = 6 + (hA % 10);
        finalY = Math.max(0, herdCenterY) + altOrDepth;
      } else if (spec.locomotion === 'semi_aquatic' || spec.locomotion === 'benthic') {
        const bio = sampleBiomeAndHeight(ax, az);
        const wb = sampleWaterBodyAt(ax, az);
        const okSemi =
          wb.inWater ||
          bio.biome === 'ocean' ||
          bio.biome === 'beach' ||
          bio.biome === 'wetland' ||
          (isPointOnIslandLand(ax, az) && bio.height <= 12);
        if (!okSemi || (!isUrbanSafeSpecies(spec.id) && isInsideViceBayUrbanZone(ax, az))) {
          finalX = herdCenterX;
          finalZ = herdCenterZ;
        }
        finalY = wb.inWater ? wb.waterSurfaceY - 0.04 : Math.max(0, herdCenterY);
      } else if (
        !isPointOnIslandLand(ax, az) ||
        sampleWaterBodyAt(ax, az).inWater ||
        (!isUrbanSafeSpecies(spec.id) && isInsideViceBayUrbanZone(ax, az))
      ) {
        finalX = herdCenterX;
        finalZ = herdCenterZ;
      }

      const seedVal = hA & 0xffff;
      const beh = computeEcologicalBehavior(spec, initialHour, seedVal, false);

      this.anchorX[i] = finalX;
      this.anchorZ[i] = finalZ;
      this.posX[i] = finalX;
      this.posZ[i] = finalZ;
      this.posY[i] = finalY;
      this.altOrDepthOffset[i] = altOrDepth;
      this.bankAngleRad[i] = 0;
      this.heading[i] = ((hB >>> 16) & 0xff) * 0.024543;
      this.herdId[i] = currentHerdId;
      this.seed[i] = seedVal;
      this.speciesIdx[i] = curSpecIdx;
      this.behaviorState[i] = beh;
      this.ageMaturity[i] = 160 + (hA % 95);
    }
  }

  public rebuildSpatialIndex(): void {
    this.cellCounts.fill(0);
    for (let i = 0; i < this.count; i++) {
      const ck = this.worldToCell(this.posX[i], this.posZ[i]);
      this.animalCellKey[i] = ck;
      this.cellCounts[ck]++;
    }
    let offset = 0;
    const numCells = this.cellCounts.length;
    for (let c = 0; c < numCells; c++) {
      this.cellOffsets[c] = offset;
      offset += this.cellCounts[c];
    }
    this.cellOffsets[numCells] = offset;

    this.cellCounts.fill(0);
    for (let i = 0; i < this.count; i++) {
      const ck = this.animalCellKey[i];
      this.cellIndices[this.cellOffsets[ck] + this.cellCounts[ck]] = i;
      this.cellCounts[ck]++;
    }
  }

  /**
   * Records a persistent player interaction / friendly bonding event on a specific animal identity.
   */
  public recordPlayerAnimalInteraction(animalIndex: number): WildlifePersistentDelta | null {
    if (animalIndex < 0 || animalIndex >= this.count) return null;
    const spec = ANIMAL_SPECIES_CATALOG[this.speciesIdx[animalIndex]];
    const existing = this.persistentDeltas.get(animalIndex);
    const next: WildlifePersistentDelta = {
      animalIndex,
      persistentId: formatPersistentAnimalId(animalIndex),
      speciesId: spec.id,
      posX: this.posX[animalIndex],
      posZ: this.posZ[animalIndex],
      anchorX: this.anchorX[animalIndex],
      anchorZ: this.anchorZ[animalIndex],
      behavior: this.behaviorState[animalIndex] as AnimalBehaviorCode,
      interactionCount: (existing?.interactionCount ?? 0) + 1,
      tamedTrust: Math.min(100, (existing?.tamedTrust ?? 15) + 15),
    };
    this.persistentDeltas.set(animalIndex, next);
    return next;
  }

  public getPersistentDelta(animalIndex: number): WildlifePersistentDelta | undefined {
    return this.persistentDeltas.get(animalIndex);
  }

  public exportPersistentDeltas(): WildlifePersistentDelta[] {
    return Array.from(this.persistentDeltas.values()).slice(0, 400);
  }

  public importPersistentDeltas(deltas: WildlifePersistentDelta[]): void {
    if (!Array.isArray(deltas)) return;
    for (const d of deltas) {
      if (!d || typeof d.animalIndex !== 'number') continue;
      if (d.animalIndex < 0 || d.animalIndex >= this.count) continue;
      this.persistentDeltas.set(d.animalIndex, { ...d });
      if (Number.isFinite(d.posX) && Number.isFinite(d.posZ)) {
        this.posX[d.animalIndex] = d.posX;
        this.posZ[d.animalIndex] = d.posZ;
      }
      if (Number.isFinite(d.anchorX) && Number.isFinite(d.anchorZ)) {
        this.anchorX[d.animalIndex] = d.anchorX;
        this.anchorZ[d.animalIndex] = d.anchorZ;
      }
      this.behaviorState[d.animalIndex] = d.behavior;
    }
    this.rebuildSpatialIndex();
  }

  public saveToLocalStorage(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          WILDLIFE_DELTAS_STORAGE_KEY,
          JSON.stringify(this.exportPersistentDeltas())
        );
      }
    } catch {
      // ignore storage errors
    }
  }

  public loadFromLocalStorage(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(WILDLIFE_DELTAS_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return false;
      this.importPersistentDeltas(parsed as WildlifePersistentDelta[]);
      return true;
    } catch {
      return false;
    }
  }

  public validateRegistryIntegrity(): {
    totalCount: number;
    speciesRepresented: number;
    duplicatePersistentIds: number;
    urbanSafeViceBay: boolean;
  } {
    const seenSpecies = new Set<number>();
    const seenIds = new Set<string>();
    let dupIds = 0;
    let illegalUrban = 0;

    for (let i = 0; i < this.count; i++) {
      const pid = formatPersistentAnimalId(i);
      if (seenIds.has(pid)) dupIds++;
      else seenIds.add(pid);

      const sIdx = this.speciesIdx[i];
      seenSpecies.add(sIdx);
      const spec = ANIMAL_SPECIES_CATALOG[sIdx];
      if (!isUrbanSafeSpecies(spec.id) && isInsideViceBayUrbanZone(this.posX[i], this.posZ[i])) {
        illegalUrban++;
      }
    }

    return {
      totalCount: this.count,
      speciesRepresented: seenSpecies.size,
      duplicatePersistentIds: dupIds,
      urbanSafeViceBay: illegalUrban === 0,
    };
  }

  /**
   * Advances ecological 4-tier simulation across all 200,000 persistent wildlife entities.
   */
  public step(
    dt: number,
    hourOfDay: number,
    weather: WeatherState,
    playerX: number,
    playerZ: number,
    playerSpeedMps = 0,
    outNearbySnapshots?: NearbyWildlifeSnapshot[],
    options?: WildlifeStepOptions
  ): WildlifeSimulationMetrics {
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.frameTick++;
    if (outNearbySnapshots) outNearbySnapshots.length = 0;

    for (let i = 0; i < this.activeIndicesCount; i++) {
      this.lodTier[this.activeIndices[i]] = 4;
    }
    this.activeIndicesCount = 0;

    const season: SeasonState = options?.season ?? 'summer';
    const isDrivingRoadVehicle = options?.isDrivingRoadVehicle ?? false;
    const isDrivingWatercraft = options?.isDrivingWatercraft ?? false;
    const obstacles = options?.obstacles;
    const elapsedSec = options?.elapsedSec ?? this.frameTick * Math.min(0.1, Math.max(0.004, dt));

    const isSevereWeather = weather === 'rain' || weather === 'heavy_rain' || weather === 'storm';
    const clampedDt = Math.min(0.1, Math.max(0.001, dt));
    const windAngleRad = elapsedSec * 0.08 + (weather === 'storm' ? 1.1 : 0.35);

    this.ecosystem.stepResources(clampedDt, season, weather, hourOfDay);

    const pCol = Math.max(
      0,
      Math.min(this.gridCols - 1, Math.floor((playerX - ISLAND_WORLD_BOUNDS.minX) / this.cellSize))
    );
    const pRow = Math.max(
      0,
      Math.min(this.gridRows - 1, Math.floor((playerZ - ISLAND_WORLD_BOUNDS.minZ) / this.cellSize))
    );
    const cellRadius = 3;

    let t1 = 0;
    let t2 = 0;
    let t3 = 0;

    for (let dr = -cellRadius; dr <= cellRadius; dr++) {
      const r = pRow + dr;
      if (r < 0 || r >= this.gridRows) continue;
      for (let dc = -cellRadius; dc <= cellRadius; dc++) {
        const c = pCol + dc;
        if (c < 0 || c >= this.gridCols) continue;
        const ck = r * this.gridCols + c;

        const start = this.cellOffsets[ck];
        const end = this.cellOffsets[ck + 1];
        const cellLen = end - start;
        if (cellLen === 0) continue;

        const isOuterRing = Math.abs(dr) > 1 || Math.abs(dc) > 1;
        const stride = isOuterRing
          ? Math.max(1, Math.ceil(cellLen / 24))
          : Math.max(1, Math.ceil(cellLen / 64));
        const phase = stride > 1 ? this.frameTick % stride : 0;

        // Gather cell sample buffer for boid separation on inner ring
        this.groupSampleScratch.length = 0;
        if (!isOuterRing) {
          const cap = Math.min(cellLen, 48);
          for (let g = 0; g < cap; g++) {
            const gIdx = this.cellIndices[start + g];
            this.groupSampleScratch.push({
              x: this.posX[gIdx],
              z: this.posZ[gIdx],
              herdId: this.herdId[gIdx],
            });
          }
        }

        for (let rel = phase; rel < cellLen; rel += stride) {
          const idx = this.cellIndices[start + rel];
          const spec = ANIMAL_SPECIES_CATALOG[this.speciesIdx[idx]];
          const seedVal = this.seed[idx];

          const ax = this.anchorX[idx];
          const az = this.anchorZ[idx];
          const px = this.posX[idx];
          const pz = this.posZ[idx];
          const stepDt = clampedDt * stride;

          const pdx = px - playerX;
          const pdz = pz - playerZ;
          const distSq = pdx * pdx + pdz * pdz;

          let beh = computeEcologicalBehavior(spec, hourOfDay, seedVal, isSevereWeather);

          // Sensory perception (player on foot, vehicle, watercraft, storm)
          const perception = evaluateAnimalPerception({
            species: spec,
            animalX: px,
            animalZ: pz,
            heading: this.heading[idx],
            playerX,
            playerZ,
            playerSpeedMps,
            isDrivingRoadVehicle,
            isDrivingWatercraft,
            weather,
            seed: seedVal,
          });

          if (perception.desiredBehavior !== null) {
            beh = perception.desiredBehavior;
          }

          let moveDirX = 0;
          let moveDirZ = 0;
          let moveSpeed = 0;
          let crossedShoreline = false;

          if (perception.reaction === 'flee' || perception.reaction === 'takeoff' || perception.reaction === 'dive') {
            moveDirX = perception.steerDirX;
            moveDirZ = perception.steerDirZ;
            moveSpeed = spec.fleeSpeedMps;
          } else if (perception.reaction === 'curious' || perception.reaction === 'friendly') {
            moveDirX = perception.steerDirX;
            moveDirZ = perception.steerDirZ;
            moveSpeed = spec.walkSpeedMps * 0.85;
          } else if (beh === 2 || beh === 6 || beh === 8 || beh === 10 || beh === 11 || beh === 12) {
            const roamRadius =
              spec.locomotion === 'avian' ? 28 : spec.waterPreference === 'marine' ? 14 : 20;
            const orbitSpeed = beh === 6 ? spec.walkSpeedMps : spec.walkSpeedMps * 0.78;
            const orbitAngle =
              (elapsedSec * 0.45 * Math.max(0.5, orbitSpeed)) / Math.max(4, roamRadius) +
              (seedVal & 0xff) * 0.0245;
            const tx = ax + Math.cos(orbitAngle) * roamRadius;
            const tz = az + Math.sin(orbitAngle) * roamRadius;
            let dx = tx - px;
            let dz = tz - pz;

            if (!isOuterRing && this.groupSampleScratch.length > 1) {
              const boid = computeGroupSteeringDelta(
                px,
                pz,
                this.herdId[idx],
                this.groupSampleScratch,
                Math.max(1.8, spec.baseScale * 2.2)
              );
              dx += boid.steerX * 6;
              dz += boid.steerZ * 6;
            }

            const d = Math.hypot(dx, dz);
            if (d > 0.15) {
              moveDirX = dx / d;
              moveDirZ = dz / d;
              moveSpeed = orbitSpeed;
            }
          }

          const viceBayRestricted = !isUrbanSafeSpecies(spec.id);

          if (spec.locomotion === 'aquatic' || spec.locomotion === 'semi_aquatic' || spec.locomotion === 'benthic') {
            const res = stepMarineAndAmphibiousPosition({
              species: spec,
              posX: px,
              posZ: pz,
              currentDepthOffset: this.altOrDepthOffset[idx],
              behavior: beh,
              dirX: moveDirX,
              dirZ: moveDirZ,
              speedMps: moveSpeed,
              dt: stepDt,
              elapsedSec,
              seed: seedVal,
            });
            this.posX[idx] = res.x;
            this.posZ[idx] = res.z;
            this.posY[idx] = res.y;
            this.altOrDepthOffset[idx] = res.depthOffset;
            this.bankAngleRad[idx] = 0;
            beh = res.effectiveBehavior;
            crossedShoreline = res.crossedShoreline;
            if (res.headingOverride !== null) {
              this.heading[idx] = res.headingOverride;
            } else if (moveSpeed > 0.05) {
              this.heading[idx] = Math.atan2(moveDirX, moveDirZ);
            }
          } else if (spec.locomotion === 'avian') {
            const res = stepFlyingBirdPosition({
              species: spec,
              posX: px,
              posZ: pz,
              currentAltOffset: this.altOrDepthOffset[idx],
              behavior: beh,
              dirX: moveDirX,
              dirZ: moveDirZ,
              speedMps: moveSpeed,
              dt: stepDt,
              weather,
              windAngleRad,
              seed: seedVal,
              isViceBayRestricted: viceBayRestricted,
            });
            this.posX[idx] = res.x;
            this.posZ[idx] = res.z;
            this.posY[idx] = res.y;
            this.altOrDepthOffset[idx] = res.altOffset;
            this.bankAngleRad[idx] = res.bankAngleRad;
            if (moveSpeed > 0.05) {
              this.heading[idx] = Math.atan2(moveDirX, moveDirZ);
            }
          } else {
            const res = stepLandAnimalPosition({
              species: spec,
              posX: px,
              posZ: pz,
              anchorX: ax,
              anchorZ: az,
              dirX: moveDirX,
              dirZ: moveDirZ,
              speedMps: moveSpeed,
              dt: stepDt,
              obstacles,
              isViceBayRestricted: viceBayRestricted,
            });
            this.posX[idx] = res.x;
            this.posZ[idx] = res.z;
            this.posY[idx] = res.groundY;
            this.altOrDepthOffset[idx] = 0;
            this.bankAngleRad[idx] = 0;
            if (res.blockedByBoundary) {
              this.heading[idx] = Math.atan2(-moveDirX, -moveDirZ);
            } else if (moveSpeed > 0.05) {
              this.heading[idx] = Math.atan2(moveDirX, moveDirZ);
            }
          }

          this.behaviorState[idx] = beh;

          if (distSq <= 45 * 45) {
            this.lodTier[idx] = 1;
            t1++;
            if (this.activeIndicesCount < this.activeIndices.length) {
              this.activeIndices[this.activeIndicesCount++] = idx;
            }
            if (outNearbySnapshots && outNearbySnapshots.length < 48) {
              outNearbySnapshots.push({
                animalIndex: idx,
                persistentId: formatPersistentAnimalId(idx),
                speciesId: spec.id,
                commonName: spec.commonName,
                socialStructure: spec.socialStructure,
                x: this.posX[idx],
                y: this.posY[idx],
                z: this.posZ[idx],
                heading: this.heading[idx],
                bankAngleRad: this.bankAngleRad[idx],
                behavior: beh,
                distSq,
                tier: 1,
                isDomesticFriendly: spec.isDomesticFriendly,
                crossedShoreline,
              });
            }
          } else if (distSq <= 160 * 160) {
            this.lodTier[idx] = 2;
            t2++;
            if (this.activeIndicesCount < this.activeIndices.length) {
              this.activeIndices[this.activeIndicesCount++] = idx;
            }
            if (outNearbySnapshots && outNearbySnapshots.length < 96) {
              outNearbySnapshots.push({
                animalIndex: idx,
                persistentId: formatPersistentAnimalId(idx),
                speciesId: spec.id,
                commonName: spec.commonName,
                socialStructure: spec.socialStructure,
                x: this.posX[idx],
                y: this.posY[idx],
                z: this.posZ[idx],
                heading: this.heading[idx],
                bankAngleRad: this.bankAngleRad[idx],
                behavior: beh,
                distSq,
                tier: 2,
                isDomesticFriendly: spec.isDomesticFriendly,
              });
            }
          } else if (distSq <= 900 * 900) {
            this.lodTier[idx] = 3;
            t3++;
            if (this.activeIndicesCount < this.activeIndices.length) {
              this.activeIndices[this.activeIndicesCount++] = idx;
            }
            if (outNearbySnapshots && distSq <= 420 * 420 && outNearbySnapshots.length < 160) {
              outNearbySnapshots.push({
                animalIndex: idx,
                persistentId: formatPersistentAnimalId(idx),
                speciesId: spec.id,
                commonName: spec.commonName,
                socialStructure: spec.socialStructure,
                x: this.posX[idx],
                y: this.posY[idx],
                z: this.posZ[idx],
                heading: this.heading[idx],
                bankAngleRad: this.bankAngleRad[idx],
                behavior: beh,
                distSq,
                tier: 3,
                isDomesticFriendly: spec.isDomesticFriendly,
              });
            }
          }
        }
      }
    }

    // Tier 4 Amortized Island-Wide Ecological Progression + Seasonal Migration Drift
    const batchSize = Math.min(this.count, Math.max(200, Math.floor(this.count / 180)));
    for (let b = 0; b < batchSize; b++) {
      const idx = this.batchCursor;
      this.batchCursor = (this.batchCursor + 1) % this.count;
      if (this.lodTier[idx] !== 4) continue;
      const spec = ANIMAL_SPECIES_CATALOG[this.speciesIdx[idx]];
      this.behaviorState[idx] = computeEcologicalBehavior(
        spec,
        hourOfDay,
        this.seed[idx],
        isSevereWeather
      );

      if (spec.migratory && (b & 15) === 0) {
        const mig = this.ecosystem.computeMigrationVectorForPoint(
          spec.id,
          this.posX[idx],
          this.posZ[idx],
          season
        );
        if (mig) {
          const drift = spec.walkSpeedMps * 0.4;
          const nx = this.posX[idx] + mig.dx * drift;
          const nz = this.posZ[idx] + mig.dz * drift;
          if (!(!isUrbanSafeSpecies(spec.id) && isInsideViceBayUrbanZone(nx, nz))) {
            this.posX[idx] = nx;
            this.posZ[idx] = nz;
            this.anchorX[idx] = nx;
            this.anchorZ[idx] = nz;
            this.heading[idx] = Math.atan2(mig.dx, mig.dz);
          }
        }
      }
    }

    this.tier1Count = t1;
    this.tier2Count = t2;
    this.tier3Count = t3;
    this.tier4Count = Math.max(0, this.count - t1 - t2 - t3);

    const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.lastStepMs = Number((endMs - startMs).toFixed(3));
    return this.getMetrics(0, 0, 0);
  }

  public getSOAMemoryBytes(): number {
    return (
      this.posX.byteLength +
      this.posZ.byteLength +
      this.posY.byteLength +
      this.anchorX.byteLength +
      this.anchorZ.byteLength +
      this.heading.byteLength +
      this.altOrDepthOffset.byteLength +
      this.bankAngleRad.byteLength +
      this.herdId.byteLength +
      this.seed.byteLength +
      this.speciesIdx.byteLength +
      this.behaviorState.byteLength +
      this.lodTier.byteLength +
      this.ageMaturity.byteLength +
      this.cellOffsets.byteLength +
      this.cellIndices.byteLength +
      this.cellCounts.byteLength +
      this.animalCellKey.byteLength
    );
  }

  public getMetrics(
    activeTier1RigCount = 0,
    activeTier2MeshCount = 0,
    activeTier3InstancedCount = 0
  ): WildlifeSimulationMetrics {
    return {
      totalIdentities: this.count,
      speciesCount: ANIMAL_SPECIES_CATALOG.length,
      tier1Full3DCount: this.tier1Count,
      tier2Simplified3DCount: this.tier2Count,
      tier3HerdSimulatedCount: this.tier3Count,
      tier4StatisticalCount: this.tier4Count,
      activeTier1RigCount,
      activeTier2MeshCount,
      activeTier3InstancedCount,
      soaMemoryBytes: this.getSOAMemoryBytes(),
      spatialCellCount: this.gridCols * this.gridRows,
      lastStepDurationMs: this.lastStepMs,
      persistentDeltasCount: this.persistentDeltas.size,
      ecosystem: this.ecosystem.getMetrics(),
    };
  }
}

interface PooledTier1Animal {
  animalIndex: number;
  rig: AnimalRigHandles;
}

interface PooledTier2Animal {
  animalIndex: number;
  speciesId: AnimalSpeciesId;
  group: THREE.Group;
}

/**
 * Three.js Visual LOD Pool connecting the 200,000-animal WildlifeSimulation to WebGL
 * using species-specific articulated rigs (<45m), simplified LODs (45..160m),
 * and GPU-instanced distant flock/herd silhouettes (160..420m).
 */
export class WildlifeVisualManager {
  public readonly simulation: WildlifeSimulation;
  private readonly scene: THREE.Scene;
  private readonly rootGroup = new THREE.Group();
  private readonly tier1Pool = new Map<number, PooledTier1Animal>();
  private readonly tier2Pool = new Map<number, PooledTier2Animal>();
  private readonly tier1MaxSlots: number;
  private readonly tier2MaxSlots: number;
  private readonly tier3MaxSlots: number;
  private readonly tier3Instanced: THREE.InstancedMesh;
  private readonly tier3Geometry: THREE.BufferGeometry;
  private readonly tier3Material: THREE.MeshStandardMaterial;
  private readonly dummyMatrix = new THREE.Object3D();
  private readonly snapshots: NearbyWildlifeSnapshot[] = [];
  private audioTick = 0;
  public enableAudio: boolean;

  constructor(
    scene: THREE.Scene,
    isSoftwareGl = false,
    animalCount = TOTAL_WILDLIFE_ANIMALS,
    initialHour = 15.5,
    enableAudio = true
  ) {
    this.scene = scene;
    this.enableAudio = enableAudio;
    this.rootGroup.name = 'urbanverse_200k_wildlife_pool';
    this.scene.add(this.rootGroup);
    this.simulation = new WildlifeSimulation(animalCount, initialHour);
    this.tier1MaxSlots = isSoftwareGl ? 6 : 16;
    this.tier2MaxSlots = isSoftwareGl ? 10 : 24;
    this.tier3MaxSlots = isSoftwareGl ? 24 : 64;

    this.tier3Geometry = new THREE.CapsuleGeometry(0.24, 0.52, 2, 6);
    this.tier3Geometry.rotateX(Math.PI / 2);
    this.tier3Material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.04,
    });
    this.tier3Instanced = new THREE.InstancedMesh(
      this.tier3Geometry,
      this.tier3Material,
      this.tier3MaxSlots
    );
    this.tier3Instanced.name = 'wildlife_tier3_instanced_pool';
    this.tier3Instanced.count = 0;
    this.tier3Instanced.frustumCulled = false;
    this.rootGroup.add(this.tier3Instanced);
  }

  public update(
    dt: number,
    elapsedSec: number,
    hourOfDay: number,
    weather: WeatherState,
    playerX: number,
    playerZ: number,
    playerSpeedMps = 0,
    options?: WildlifeStepOptions
  ): {
    closestInteractableAnimal: NearbyWildlifeSnapshot | null;
    metrics: WildlifeSimulationMetrics;
  } {
    this.audioTick++;
    this.simulation.step(
      dt,
      hourOfDay,
      weather,
      playerX,
      playerZ,
      playerSpeedMps,
      this.snapshots,
      { ...options, elapsedSec }
    );
    this.snapshots.sort((a, b) => a.distSq - b.distSq);

    const desiredTier1 = new Set<number>();
    const desiredTier2 = new Set<number>();
    const tier3Items: NearbyWildlifeSnapshot[] = [];
    let closestFriendly: NearbyWildlifeSnapshot | null = null;

    for (let i = 0; i < this.snapshots.length; i++) {
      const s = this.snapshots[i];
      if (!closestFriendly && s.isDomesticFriendly && s.distSq <= 4.2 * 4.2) {
        closestFriendly = s;
      }
      if (s.tier === 1 && desiredTier1.size < this.tier1MaxSlots) {
        desiredTier1.add(s.animalIndex);
      } else if (s.tier <= 2 && desiredTier2.size < this.tier2MaxSlots) {
        desiredTier2.add(s.animalIndex);
      } else if (tier3Items.length < this.tier3MaxSlots) {
        tier3Items.push(s);
      }
    }

    // Recycle departed Tier-1 rigs
    for (const [idx, slot] of Array.from(this.tier1Pool.entries())) {
      if (!desiredTier1.has(idx)) {
        this.rootGroup.remove(slot.rig.root);
        this.tier1Pool.delete(idx);
      }
    }
    // Recycle departed Tier-2 LODs
    for (const [idx, slot] of Array.from(this.tier2Pool.entries())) {
      if (!desiredTier2.has(idx)) {
        this.rootGroup.remove(slot.group);
        this.tier2Pool.delete(idx);
      }
    }

    // Render & animate Tier-1 species-specific articulated rigs + Tier-2 simplified forms
    for (let i = 0; i < this.snapshots.length; i++) {
      const s = this.snapshots[i];
      const spec = ANIMAL_SPECIES_BY_ID.get(s.speciesId)!;

      if (desiredTier1.has(s.animalIndex)) {
        let slot = this.tier1Pool.get(s.animalIndex);
        if (!slot) {
          const scaleFactor = this.simulation.ageMaturity[s.animalIndex] / 255;
          const rig = buildSpeciesAnimalRig(spec, scaleFactor, this.simulation.seed[s.animalIndex]);
          this.rootGroup.add(rig.root);
          slot = { animalIndex: s.animalIndex, rig };
          this.tier1Pool.set(s.animalIndex, slot);
        }

        slot.rig.root.position.set(s.x, s.y, s.z);
        slot.rig.root.rotation.set(0, s.heading, s.bankAngleRad);
        animateAnimalRig(
          slot.rig,
          s.behavior,
          elapsedSec,
          this.simulation.seed[s.animalIndex],
          dt
        );

        if (this.enableAudio) {
          triggerWildlifeSpatialAudio(
            spec,
            s.behavior,
            Math.sqrt(s.distSq),
            this.simulation.seed[s.animalIndex],
            this.audioTick,
            Boolean(s.crossedShoreline)
          );
        }
      } else if (desiredTier2.has(s.animalIndex)) {
        let slot2 = this.tier2Pool.get(s.animalIndex);
        if (!slot2) {
          const lodObj = buildTier2AnimalLodGroup(spec);
          this.rootGroup.add(lodObj.group);
          slot2 = { animalIndex: s.animalIndex, speciesId: s.speciesId, group: lodObj.group };
          this.tier2Pool.set(s.animalIndex, slot2);
        }
        slot2.group.position.set(s.x, s.y, s.z);
        slot2.group.rotation.set(0, s.heading, s.bankAngleRad);
      }
    }

    // Update GPU InstancedMesh for Tier-3 distant flocks/herds/schools (single draw call)
    const t3Color = new THREE.Color();
    for (let i = 0; i < tier3Items.length; i++) {
      const s = tier3Items[i];
      const spec = ANIMAL_SPECIES_BY_ID.get(s.speciesId)!;
      this.dummyMatrix.position.set(s.x, s.y + 0.35 * spec.baseScale, s.z);
      this.dummyMatrix.rotation.set(0, s.heading, s.bankAngleRad);
      this.dummyMatrix.scale.setScalar(spec.baseScale);
      this.dummyMatrix.updateMatrix();
      this.tier3Instanced.setMatrixAt(i, this.dummyMatrix.matrix);
      t3Color.setHex(spec.primaryHex);
      this.tier3Instanced.setColorAt(i, t3Color);
    }
    this.tier3Instanced.count = tier3Items.length;
    if (tier3Items.length > 0) {
      this.tier3Instanced.instanceMatrix.needsUpdate = true;
      if (this.tier3Instanced.instanceColor) {
        this.tier3Instanced.instanceColor.needsUpdate = true;
      }
    }

    return {
      closestInteractableAnimal: closestFriendly,
      metrics: this.simulation.getMetrics(
        this.tier1Pool.size,
        this.tier2Pool.size,
        tier3Items.length
      ),
    };
  }

  public dispose(): void {
    this.scene.remove(this.rootGroup);
    this.tier1Pool.clear();
    this.tier2Pool.clear();
    this.tier3Geometry.dispose();
    this.tier3Material.dispose();
    sharedWildlifeAssetCache.disposeAll();
  }
}
