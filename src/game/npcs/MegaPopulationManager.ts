import * as THREE from 'three';
import {
  ISLAND_SETTLEMENTS,
  ISLAND_WORLD_BOUNDS,
  SettlementLocation,
  isPointOnIslandLand,
  sampleBiomeAndHeight,
  sampleWaterBodyAt,
} from '../world/islandGeography';
import { TEN_ISLAND_ZONES, TOTAL_ISLAND_POPULATION } from '../world/cities/worldData';
import { groundHeightAt } from '../physics/collision';
import { HumanAppearanceSpec } from '../characters/humanoidGeometry';
import { getClothesNormalMap } from '../world/surfaceNormalMaps';
import {
  ArticulatedCharacterRig,
  animateCharacterRig,
  createHumanRigFromSpec,
} from '../characters/characterModels';
import { UNIQUE_100_NPC_REGISTRY, UniqueNPCRecord } from './UniqueNPCRegistry';
import { CitizenRecord, getCitizenById } from './PopulationSimulator';
import { getUrbanverseNpcEcosystem } from './urbanverseNpcEcosystem';
import { WeatherState } from '../../types/game';
import { resolveContextualNpcClothingOverride } from '../characters/clothingLibraryPhase89';
import { resolveNpcContextualBehavior } from '../characters/gesturesAndBodyLanguagePhase90';
import { NpcEmotionState } from './npcSocialInteractionSystem';

export const MEGA_NPC_COUNT = TOTAL_ISLAND_POPULATION; // 600,000 persistent identities
export const NPC_CELL_SIZE_M = 256;

export type NPCLodTier = 1 | 2 | 3 | 4;

export interface MegaNPCPersistentDelta {
  npcIndex: number;
  relationshipDelta: number;
  interactionCount: number;
  lastSpokenHour: number;
}

export interface MegaPopulationMetrics {
  totalIdentities: number;
  tier1Full3DCount: number; // < 45m (SkinnedMesh full rig)
  tier2Simplified3DCount: number; // 45m - 160m (lightweight pooled LOD rig)
  tier3CellSimulatedCount: number; // 160m - 900m (active schedule/commute math, no mesh)
  tier4StatisticalCount: number; // > 900m (batched persistent SOA state)
  activeTier1RigCount: number;
  activeTier2MeshCount: number;
  soaMemoryBytes: number;
  spatialCellCount: number;
  lastStepDurationMs: number;
  persistentDeltaCount: number;
}

export interface NearbyCrowdCitizenSnapshot {
  npcIndex: number;
  citizenId?: string;
  name?: string;
  occupation?: string;
  settlementName?: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  distSq: number;
  activityCode: number;
  tier: NPCLodTier;
}

const VARIANT_SKIN_TONES = [
  0xf6d5be, 0xefc2a2, 0xe2ae84, 0xd49664, 0xc6824e, 0xa8693b, 0x8a5128, 0x67391c,
];

const VARIANT_HAIR_COLORS = [
  0x0f172a, 0x1e1b4b, 0x3b2314, 0x5c3a21, 0x854d0e, 0xa16207, 0xb45309, 0x94a3b8,
];

const VARIANT_SHIRT_TINTS = [
  0x1e293b, 0x1d4ed8, 0x0f766e, 0x0369a1, 0x4338ca, 0x374151,
  0xb45309, 0x9f1239, 0x15803d, 0x6d28d9, 0x475569, 0x0e7490,
];

const VARIANT_PANT_TINTS = [
  0x0f172a, 0x1e293b, 0x334155, 0x27272a, 0x3f3f46,
];

function mixDeterministic(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function activityLabelFromCode(code: number): string {
  switch (code) {
    case 1:
      return 'Morning Commute';
    case 2:
      return 'Working Shift';
    case 3:
      return 'Evening Leisure & Errands';
    case 4:
      return 'Returning Home';
    case 0:
    default:
      return 'Resting at Residence';
  }
}

/**
 * Computes exact activity code and normalized progression blend [0..1] for an individual NPC
 * from hour-of-day (0..24) and its personal shift offset (0..255).
 */
export function computeScheduleTargetState(
  hourOfDay: number,
  shiftOffsetByte: number
): { activityCode: number; homeToWorkBlend: number } {
  const shiftHours = ((shiftOffsetByte / 255) - 0.5) * 1.4; // +/- 42 min staggered shifts
  const h = (((hourOfDay + shiftHours) % 24) + 24) % 24;

  if (h >= 6.5 && h < 8.5) {
    const t = (h - 6.5) / 2.0;
    return { activityCode: 1, homeToWorkBlend: t };
  }
  if (h >= 8.5 && h < 17.0) {
    return { activityCode: 2, homeToWorkBlend: 1.0 };
  }
  if (h >= 17.0 && h < 20.5) {
    const t = (h - 17.0) / 3.5;
    return { activityCode: 3, homeToWorkBlend: 1.0 - t * 0.55 };
  }
  if (h >= 20.5 && h < 22.5) {
    const t = (h - 20.5) / 2.0;
    return { activityCode: 4, homeToWorkBlend: 0.45 * (1.0 - t) };
  }
  return { activityCode: 0, homeToWorkBlend: 0.0 };
}

/**
 * Pure TypedArray Struct-of-Arrays (SOA) + flat CSR Spatial Hash Simulation
 * managing up to 600,000 persistent NPC identities across the 2,050+ km² Urbanverse Island.
 * Zero DOM/WebGL dependencies — safely benchmarks and runs in Node tests and Three.js main loop.
 */
export class MegaPopulationSimulation {
  public readonly count: number;

  // Compact Struct-of-Arrays (34 bytes per persistent identity ≈ 20.4 MB for 600,000 NPCs)
  public readonly posX: Float32Array;
  public readonly posZ: Float32Array;
  public readonly homeX: Float32Array;
  public readonly homeZ: Float32Array;
  public readonly workX: Float32Array;
  public readonly workZ: Float32Array;
  public readonly heading: Float32Array;
  public readonly zoneIdx: Uint8Array;
  public readonly settlementIdx: Uint8Array;
  public readonly templateIdx: Uint8Array;
  public readonly variantSeed: Uint16Array;
  public readonly activityState: Uint8Array;
  public readonly shiftOffset: Uint8Array;
  public readonly lodTier: Uint8Array;

  // Spatial CSR cell grid across the entire 66 km × 68 km island
  public readonly cellSize = NPC_CELL_SIZE_M;
  public readonly gridCols: number;
  public readonly gridRows: number;
  public readonly cellOffsets: Int32Array;
  public readonly cellIndices: Int32Array;
  private readonly cellCounts: Int32Array;
  private readonly npcCellKey: Int32Array;

  // Persistent sparse delta overrides (ONLY interacted citizens are stored!)
  private readonly persistentDeltas = new Map<number, MegaNPCPersistentDelta>();

  // Ring-buffer cursor for amortized island-wide Tier-4 statistical schedule progression
  private batchCursor = 0;
  private frameTick = 0;
  private lastStepMs = 0;
  private readonly activeIndices = new Int32Array(2048);
  private activeIndicesCount = 0;

  // Precomputed live counters
  private tier1Count = 0;
  private tier2Count = 0;
  private tier3Count = 0;
  private tier4Count = 0;

  constructor(count = MEGA_NPC_COUNT, initialHour = 15.5) {
    this.count = Math.max(1, count);

    this.posX = new Float32Array(this.count);
    this.posZ = new Float32Array(this.count);
    this.homeX = new Float32Array(this.count);
    this.homeZ = new Float32Array(this.count);
    this.workX = new Float32Array(this.count);
    this.workZ = new Float32Array(this.count);
    this.heading = new Float32Array(this.count);
    this.zoneIdx = new Uint8Array(this.count);
    this.settlementIdx = new Uint8Array(this.count);
    this.templateIdx = new Uint8Array(this.count);
    this.variantSeed = new Uint16Array(this.count);
    this.activityState = new Uint8Array(this.count);
    this.shiftOffset = new Uint8Array(this.count);
    this.lodTier = new Uint8Array(this.count);
    this.lodTier.fill(4);

    this.gridCols = Math.ceil(ISLAND_WORLD_BOUNDS.widthMeters / this.cellSize);
    this.gridRows = Math.ceil(ISLAND_WORLD_BOUNDS.depthMeters / this.cellSize);
    const numCells = this.gridCols * this.gridRows;

    this.cellCounts = new Int32Array(numCells);
    this.cellOffsets = new Int32Array(numCells + 1);
    this.cellIndices = new Int32Array(this.count);
    this.npcCellKey = new Int32Array(this.count);

    this.populateInitialIdentities(initialHour);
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

  private populateInitialIdentities(initialHour: number): void {
    // 1. Pre-verify dry-land neighborhood sub-anchors for every settlement (fast: ~25 * 10 = 250 samples < 1ms)
    const zoneIndexMap = new Map(TEN_ISLAND_ZONES.map((z, idx) => [z.id, idx]));
    const settlementIndexMap = new Map(ISLAND_SETTLEMENTS.map((s, idx) => [s.id, idx]));
    const settlementAnchors: Array<Array<{ x: number; z: number }>> = ISLAND_SETTLEMENTS.map((s) => {
      const pts: Array<{ x: number; z: number }> = [];
      const baseSpan =
        s.kind === 'city'
          ? 750
          : s.kind === 'town' || s.kind === 'industrial'
          ? 520
          : s.kind === 'village'
          ? 640
          : 260;

      // Spread Vice Bay's 78,000 citizens realistically across Vice Bay downtown streets AND the outer 1.4 km metro skyline
      if (s.id === 'vice_bay_city') {
        pts.push(
          { x: -24, z: 14 },
          { x: 24, z: 10 },
          { x: -16, z: -26 },
          { x: 18, z: -26 },
          { x: -16, z: 34 },
          { x: 20, z: 34 }
        );
        // Add broader western/northern/southern Vice Bay Metro urban blocks (300m..1400m)
        for (let m = 0; m < 24; m++) {
          const ang = Math.PI * 0.55 + (m / 24) * Math.PI * 0.9; // strictly inland West/North-West/South-West of Ocean Drive
          const rad = 280 + ((m * 173) % 1150);
          const mx = s.x + Math.cos(ang) * rad;
          const mz = s.z + Math.sin(ang) * rad;
          if (isPointOnIslandLand(mx, mz) && !sampleWaterBodyAt(mx, mz).inWater) {
            pts.push({ x: mx, z: mz });
          }
        }
        return pts;
      }

      pts.push({ x: s.x, z: s.z });
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const rad = baseSpan * (0.45 + ((k * 37) % 10) * 0.09);
        const ax = s.x + Math.cos(ang) * rad;
        const az = s.z + Math.sin(ang) * rad;
        if (isPointOnIslandLand(ax, az) && !sampleWaterBodyAt(ax, az).inWater) {
          pts.push({ x: ax, z: az });
        }
      }
      return pts;
    });

    // Map each of the 10 zones to its settlements for proportional population distribution
    const zoneSettlementLists: number[][] = TEN_ISLAND_ZONES.map((z) => {
      const list: number[] = [];
      for (let si = 0; si < ISLAND_SETTLEMENTS.length; si++) {
        if (ISLAND_SETTLEMENTS[si].zoneId === z.id) {
          list.push(si);
        }
      }
      if (list.length === 0) {
        // Fallback nearest settlement to zone center
        let bestSi = 0;
        let bestD = Infinity;
        for (let si = 0; si < ISLAND_SETTLEMENTS.length; si++) {
          const d = Math.hypot(
            ISLAND_SETTLEMENTS[si].x - z.centerX,
            ISLAND_SETTLEMENTS[si].z - z.centerZ
          );
          if (d < bestD) {
            bestD = d;
            bestSi = si;
          }
        }
        list.push(bestSi);
      }
      return list;
    });

    // Proportional cumulative quotas matching TEN_ISLAND_ZONES populations (sums cleanly to count)
    const totalBasePop = TEN_ISLAND_ZONES.reduce((acc, z) => acc + z.population, 0);
    const zoneCutoffs: number[] = [];
    let running = 0;
    for (let zi = 0; zi < TEN_ISLAND_ZONES.length; zi++) {
      running += TEN_ISLAND_ZONES[zi].population;
      zoneCutoffs.push(
        zi === TEN_ISLAND_ZONES.length - 1
          ? this.count
          : Math.round((running / totalBasePop) * this.count)
      );
    }

    // Group 100 NPC registry indices by settlement for thematic occupational alignment
    const templatesBySettlement: number[][] = ISLAND_SETTLEMENTS.map(() => []);
    for (let ti = 0; ti < UNIQUE_100_NPC_REGISTRY.length; ti++) {
      const si = settlementIndexMap.get(UNIQUE_100_NPC_REGISTRY[ti].settlementId) ?? 0;
      templatesBySettlement[si].push(ti);
    }

    let curZone = 0;
    for (let i = 0; i < this.count; i++) {
      while (curZone < TEN_ISLAND_ZONES.length - 1 && i >= zoneCutoffs[curZone]) {
        curZone++;
      }

      const hA = mixDeterministic(i + 17);
      const hB = mixDeterministic(i * 3 + 91);
      const hC = mixDeterministic(i * 7 + 211);

      const sList = zoneSettlementLists[curZone];
      const sIdx = sList[hA % sList.length];
      const settlement: SettlementLocation = ISLAND_SETTLEMENTS[sIdx];
      const anchors = settlementAnchors[sIdx];

      const homeAnchor = anchors[(hA >>> 4) % anchors.length];
      // Commuters occasionally work in an adjacent settlement or another neighborhood cluster
      const workSameZone = (hB & 3) !== 0;
      const workSettlementIdx = workSameZone
        ? sIdx
        : (sIdx + 1 + (hB % 3)) % ISLAND_SETTLEMENTS.length;
      const workAnchors = settlementAnchors[workSettlementIdx];
      const workAnchor = workAnchors[(hB >>> 5) % workAnchors.length];

      const localSpread = settlement.id === 'vice_bay_city' ? 32 : 85;
      const jAngH = ((hA >>> 10) & 0xff) * 0.024543;
      const jRadH = (((hA >>> 18) & 0xff) / 255) * localSpread;
      const hx = homeAnchor.x + Math.cos(jAngH) * jRadH;
      const hz = homeAnchor.z + Math.sin(jAngH) * jRadH;

      const jAngW = ((hB >>> 10) & 0xff) * 0.024543;
      const jRadW = (((hB >>> 18) & 0xff) / 255) * localSpread;
      const wx = workAnchor.x + Math.cos(jAngW) * jRadW;
      const wz = workAnchor.z + Math.sin(jAngW) * jRadW;

      const tCandidates = templatesBySettlement[sIdx];
      const tIdx =
        tCandidates.length > 0 && (hC & 1) === 0
          ? tCandidates[(hC >>> 1) % tCandidates.length]
          : hC % UNIQUE_100_NPC_REGISTRY.length;

      const shiftByte = (hC >>> 8) & 0xff;
      const sched = computeScheduleTargetState(initialHour, shiftByte);

      const px = hx + (wx - hx) * sched.homeToWorkBlend;
      const pz = hz + (wz - hz) * sched.homeToWorkBlend;

      this.homeX[i] = hx;
      this.homeZ[i] = hz;
      this.workX[i] = wx;
      this.workZ[i] = wz;
      this.posX[i] = px;
      this.posZ[i] = pz;
      this.heading[i] = Math.atan2(wx - hx, wz - hz);
      this.zoneIdx[i] = zoneIndexMap.get(settlement.zoneId) ?? curZone;
      this.settlementIdx[i] = sIdx;
      this.templateIdx[i] = tIdx;
      this.variantSeed[i] = hC & 0xffff;
      this.shiftOffset[i] = shiftByte;
      this.activityState[i] = sched.activityCode;
    }
  }

  /**
   * Builds a flat CSR (Compressed Sparse Row) spatial index in ~20ms for 600,000 identities.
   * Enables O(1) spatial queries around any world chunk or player position.
   */
  public rebuildSpatialIndex(): void {
    this.cellCounts.fill(0);
    for (let i = 0; i < this.count; i++) {
      const ck = this.worldToCell(this.posX[i], this.posZ[i]);
      this.npcCellKey[i] = ck;
      this.cellCounts[ck]++;
    }
    let offset = 0;
    const numCells = this.cellCounts.length;
    for (let c = 0; c < numCells; c++) {
      this.cellOffsets[c] = offset;
      offset += this.cellCounts[c];
    }
    this.cellOffsets[numCells] = offset;

    // Reset counts temporarily as write cursors
    this.cellCounts.fill(0);
    for (let i = 0; i < this.count; i++) {
      const ck = this.npcCellKey[i];
      const writeIdx = this.cellOffsets[ck] + this.cellCounts[ck];
      this.cellIndices[writeIdx] = i;
      this.cellCounts[ck]++;
    }
  }

  /**
   * Hydrates full deterministic appearance & identity from the 100 handcrafted templates
   * plus combinatorial variation, reusing UniqueNPCRegistry garments and walkStyles cleanly.
   */
  public hydrateNPCSpec(npcIndex: number): {
    citizen: CitizenRecord;
    template: UniqueNPCRecord;
    appearance: HumanAppearanceSpec;
    settlement: SettlementLocation;
  } {
    const idx = Math.max(0, Math.min(this.count - 1, npcIndex));
    const tIdx = this.templateIdx[idx] % UNIQUE_100_NPC_REGISTRY.length;
    const template = UNIQUE_100_NPC_REGISTRY[tIdx];
    const seed = this.variantSeed[idx];
    const settlement = ISLAND_SETTLEMENTS[this.settlementIdx[idx]] ?? ISLAND_SETTLEMENTS[0];
    const citizen = getCitizenById(idx);

    const h1 = mixDeterministic(seed + idx * 13);
    const heightScale = Number((0.91 + ((h1 & 0xff) / 255) * 0.16).toFixed(3));
    const upperColorHex = VARIANT_SHIRT_TINTS[(seed >>> 3) % VARIANT_SHIRT_TINTS.length];
    const lowerColorHex = VARIANT_PANT_TINTS[(seed >>> 7) % VARIANT_PANT_TINTS.length];
    const skinToneHex = VARIANT_SKIN_TONES[(seed >>> 1) % VARIANT_SKIN_TONES.length];
    const hairColorHex = VARIANT_HAIR_COLORS[(seed >>> 5) % VARIANT_HAIR_COLORS.length];

    const baseApp = template.appearance;
    const appearance: HumanAppearanceSpec = {
      ...baseApp,
      id: citizen.citizenId,
      skinToneHex,
      hairColorHex,
      proportions: {
        ...baseApp.proportions,
        heightScale,
        shoulderWidth: Number((0.9 + (((h1 >>> 8) & 0xff) / 255) * 0.18).toFixed(3)),
        muscleTone: Number((0.25 + (((h1 >>> 16) & 0xff) / 255) * 0.52).toFixed(2)),
      },
      outfit: {
        ...baseApp.outfit,
        upperColorHex,
        lowerColorHex,
      },
    };

    return { citizen, template, appearance, settlement };
  }

  public recordInteraction(npcIndex: number, relationshipDelta: number, hourOfDay: number): MegaNPCPersistentDelta {
    const existing = this.persistentDeltas.get(npcIndex) ?? {
      npcIndex,
      relationshipDelta: 0,
      interactionCount: 0,
      lastSpokenHour: hourOfDay,
    };
    existing.relationshipDelta = Math.max(-50, Math.min(50, existing.relationshipDelta + relationshipDelta));
    existing.interactionCount += 1;
    existing.lastSpokenHour = hourOfDay;
    this.persistentDeltas.set(npcIndex, existing);
    return existing;
  }

  public getPersistentDelta(npcIndex: number): MegaNPCPersistentDelta | undefined {
    return this.persistentDeltas.get(npcIndex);
  }

  public exportPersistentDeltas(): MegaNPCPersistentDelta[] {
    return Array.from(this.persistentDeltas.values());
  }

  public importPersistentDeltas(deltas: MegaNPCPersistentDelta[]): void {
    this.persistentDeltas.clear();
    for (const d of deltas) {
      if (d && Number.isFinite(d.npcIndex) && d.npcIndex >= 0 && d.npcIndex < this.count) {
        this.persistentDeltas.set(d.npcIndex, d);
      }
    }
  }

  /**
   * Advances 4-tier simulation across all 600,000 identities in < 1.5ms per frame:
   * - Tier 1 (< 45m), Tier 2 (45..160m), Tier 3 (160..900m) queried O(1) from nearby CSR cells.
   * - Tier 4 (> 900m) advances deterministically in amortized ring slices (every NPC refreshed smoothly).
   */
  public step(
    dt: number,
    hourOfDay: number,
    playerX: number,
    playerZ: number,
    outNearbySnapshots?: NearbyCrowdCitizenSnapshot[]
  ): MegaPopulationMetrics {
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.frameTick++;
    if (outNearbySnapshots) outNearbySnapshots.length = 0;

    // Reset ONLY exact indices promoted on the previous tick (0.01ms)
    for (let i = 0; i < this.activeIndicesCount; i++) {
      this.lodTier[this.activeIndices[i]] = 4;
    }
    this.activeIndicesCount = 0;

    // Query cells covering up to 900m radius around player (at 256m cell size -> cellRadius=3 covers ~900m cleanly)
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
    const clampedDt = Math.min(0.1, Math.max(0.001, dt));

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
        // Keep the active visual cohort deterministic (phase = 0) so SkinnedMesh rigs never thrash every frame
        const stride = isOuterRing
          ? Math.max(1, Math.ceil(cellLen / 32))
          : Math.max(1, Math.ceil(cellLen / 96));

        for (let rel = 0; rel < cellLen; rel += stride) {
          const idx = this.cellIndices[start + rel];
          const sched = computeScheduleTargetState(hourOfDay, this.shiftOffset[idx]);
          this.activityState[idx] = sched.activityCode;

          const hx = this.homeX[idx];
          const hz = this.homeZ[idx];
          const wx = this.workX[idx];
          const wz = this.workZ[idx];

          const seed = this.variantSeed[idx];
          const wanderAngle = ((seed & 0x3f) * 0.1) + hourOfDay * 0.65;
          const wanderRadius = sched.activityCode === 2 ? 10 : sched.activityCode === 3 ? 16 : 4;
          let targetX = hx + (wx - hx) * sched.homeToWorkBlend + Math.cos(wanderAngle) * wanderRadius;
          const targetZ = hz + (wz - hz) * sched.homeToWorkBlend + Math.sin(wanderAngle) * wanderRadius;

          // Keep Vice Bay crowd NPCs on sidewalks instead of drifting onto Ocean Drive asphalt lanes
          if (Math.abs(targetZ) < 168 && Math.abs(targetX) < 10.4) {
            targetX = targetX >= 0 ? 10.8 : -10.8;
          }

          const dxT = targetX - this.posX[idx];
          const dzT = targetZ - this.posZ[idx];
          const distT = Math.hypot(dxT, dzT);
          if (distT > 0.35) {
            if (distT > 180) {
              this.posX[idx] = targetX;
              this.posZ[idx] = targetZ;
            } else {
              // Natural human walking pace (no stride speed multiplier — previously caused 25x-100x teleporting)
              const walkStep = Math.min(distT, 1.45 * clampedDt);
              this.posX[idx] += (dxT / distT) * walkStep;
              this.posZ[idx] += (dzT / distT) * walkStep;
            }
            this.heading[idx] = Math.atan2(dxT, dzT);
          }

          if (Math.abs(this.posZ[idx]) < 168 && Math.abs(this.posX[idx]) < 10.0) {
            this.posX[idx] = this.posX[idx] >= 0 ? 10.6 : -10.6;
          }

          const pdx = this.posX[idx] - playerX;
          const pdz = this.posZ[idx] - playerZ;
          const distSq = pdx * pdx + pdz * pdz;

          if (distSq <= 45 * 45) {
            this.lodTier[idx] = 1;
            t1++;
            if (this.activeIndicesCount < this.activeIndices.length) {
              this.activeIndices[this.activeIndicesCount++] = idx;
            }
            if (outNearbySnapshots && outNearbySnapshots.length < 48) {
              this.pushSnapshot(idx, distSq, 1, outNearbySnapshots);
            }
          } else if (distSq <= 160 * 160) {
            this.lodTier[idx] = 2;
            t2++;
            if (this.activeIndicesCount < this.activeIndices.length) {
              this.activeIndices[this.activeIndicesCount++] = idx;
            }
            if (outNearbySnapshots && outNearbySnapshots.length < 96) {
              this.pushSnapshot(idx, distSq, 2, outNearbySnapshots);
            }
          } else if (distSq <= 900 * 900) {
            this.lodTier[idx] = 3;
            t3++;
            if (this.activeIndicesCount < this.activeIndices.length) {
              this.activeIndices[this.activeIndicesCount++] = idx;
            }
          } else {
            this.lodTier[idx] = 4;
          }
        }
      }
    }

    // Tier 4 Amortized Island-Wide Schedule Update (rotates all 600,000 records continuously in < 0.2ms/frame)
    const batchSize = Math.min(this.count, Math.max(250, Math.floor(this.count / 240)));
    for (let b = 0; b < batchSize; b++) {
      const idx = this.batchCursor;
      this.batchCursor = (this.batchCursor + 1) % this.count;
      if (this.lodTier[idx] !== 4) continue;
      const sched = computeScheduleTargetState(hourOfDay, this.shiftOffset[idx]);
      this.activityState[idx] = sched.activityCode;
      const hx = this.homeX[idx];
      const hz = this.homeZ[idx];
      this.posX[idx] = hx + (this.workX[idx] - hx) * sched.homeToWorkBlend;
      this.posZ[idx] = hz + (this.workZ[idx] - hz) * sched.homeToWorkBlend;
    }

    this.tier1Count = t1;
    this.tier2Count = t2;
    this.tier3Count = t3;
    this.tier4Count = Math.max(0, this.count - t1 - t2 - t3);

    const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.lastStepMs = Number((endMs - startMs).toFixed(3));
    return this.getMetrics(0, 0);
  }

  private pushSnapshot(
    idx: number,
    distSq: number,
    tier: NPCLodTier,
    out: NearbyCrowdCitizenSnapshot[]
  ): void {
    const px = this.posX[idx];
    const pz = this.posZ[idx];
    out.push({
      npcIndex: idx,
      x: px,
      y: 0,
      z: pz,
      heading: this.heading[idx],
      distSq,
      activityCode: this.activityState[idx],
      tier,
    });
  }

  public enrichSnapshot(snap: NearbyCrowdCitizenSnapshot): NearbyCrowdCitizenSnapshot {
    if (!snap.citizenId) {
      const tIdx = this.templateIdx[snap.npcIndex] % UNIQUE_100_NPC_REGISTRY.length;
      const template = UNIQUE_100_NPC_REGISTRY[tIdx];
      const settlement = ISLAND_SETTLEMENTS[this.settlementIdx[snap.npcIndex]] ?? ISLAND_SETTLEMENTS[0];
      const citizen = getCitizenById(snap.npcIndex);
      snap.citizenId = citizen.citizenId;
      snap.name = citizen.fullName;
      snap.occupation = template.occupation;
      snap.settlementName = settlement.name;
    }
    const gSample = sampleBiomeAndHeight(snap.x, snap.z);
    snap.y = gSample.onRoad ? gSample.height + 0.16 : groundHeightAt(snap.x, snap.z);
    return snap;
  }

  public getSOAMemoryBytes(): number {
    return (
      this.posX.byteLength +
      this.posZ.byteLength +
      this.homeX.byteLength +
      this.homeZ.byteLength +
      this.workX.byteLength +
      this.workZ.byteLength +
      this.heading.byteLength +
      this.zoneIdx.byteLength +
      this.settlementIdx.byteLength +
      this.templateIdx.byteLength +
      this.variantSeed.byteLength +
      this.activityState.byteLength +
      this.shiftOffset.byteLength +
      this.lodTier.byteLength +
      this.cellOffsets.byteLength +
      this.cellIndices.byteLength +
      this.cellCounts.byteLength +
      this.npcCellKey.byteLength
    );
  }

  public getMetrics(activeTier1RigCount = 0, activeTier2MeshCount = 0): MegaPopulationMetrics {
    return {
      totalIdentities: this.count,
      tier1Full3DCount: this.tier1Count,
      tier2Simplified3DCount: this.tier2Count,
      tier3CellSimulatedCount: this.tier3Count,
      tier4StatisticalCount: this.tier4Count,
      activeTier1RigCount,
      activeTier2MeshCount,
      soaMemoryBytes: this.getSOAMemoryBytes(),
      spatialCellCount: this.gridCols * this.gridRows,
      lastStepDurationMs: this.lastStepMs,
      persistentDeltaCount: this.persistentDeltas.size,
    };
  }
}

interface PooledTier1RigSlot {
  assignedNpcIndex: number;
  templateAndSeedKey: string;
  appliedWeatherKey: string;
  group: THREE.Group;
  rig: ArticulatedCharacterRig;
  cachedY: number;
  lastEcoTick: number;
  cachedBehavior?: ReturnType<typeof resolveNpcContextualBehavior>;
}

interface PooledTier2MeshSlot {
  assignedNpcIndex: number;
  group: THREE.Group;
  torsoMat: THREE.MeshStandardMaterial;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  cachedY: number;
}

/**
 * Three.js Visual LOD Pool connecting the 600,000-citizen MegaPopulationSimulation cleanly to WebGL:
 * - Level 1 (< 45m): Full articulated SkinnedMesh character rigs (pooled max 6 Software / 10 Hardware)
 * - Level 2 (45..160m): Lightweight 5-part humanoid commuters using shared geometries & reduced cadence
 */
export class MegaPopulationVisualManager {
  public readonly simulation: MegaPopulationSimulation;
  private readonly scene: THREE.Scene;
  private readonly rootGroup = new THREE.Group();
  private readonly tier1Pool: Map<number, PooledTier1RigSlot> = new Map();
  private readonly tier2Pool: PooledTier2MeshSlot[] = [];
  private readonly tier2MaxSlots: number;
  private readonly tier1MaxSlots: number;

  // Shared lightweight Tier-2 geometries (created once, zero per-NPC allocation)
  private readonly t2HeadGeo = new THREE.SphereGeometry(0.11, 8, 6);
  private readonly t2TorsoGeo = new THREE.CylinderGeometry(0.17, 0.14, 0.56, 8);
  private readonly t2LegGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.72, 6);
  private readonly t2SkinMat = new THREE.MeshStandardMaterial({ color: 0xd49664, roughness: 0.75 });
  private readonly t2ClothesNormal = getClothesNormalMap(4);
  private readonly t2PantMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    normalMap: this.t2ClothesNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.85,
  });

  private readonly snapshotScratch: NearbyCrowdCitizenSnapshot[] = [];
  private frameCounter = 0;
  private closestCitizen: NearbyCrowdCitizenSnapshot | null = null;

  constructor(
    scene: THREE.Scene,
    isSoftwareGl = false,
    populationCount = MEGA_NPC_COUNT,
    initialHour = 15.5
  ) {
    this.scene = scene;
    this.rootGroup.name = 'urbanverse_600k_crowd_pool';
    this.scene.add(this.rootGroup);
    this.simulation = new MegaPopulationSimulation(populationCount, initialHour);
    this.tier1MaxSlots = isSoftwareGl ? 5 : 10;
    this.tier2MaxSlots = isSoftwareGl ? 10 : 22;

    // Pre-allocate Level-2 lightweight humanoid pool
    for (let i = 0; i < this.tier2MaxSlots; i++) {
      const grp = new THREE.Group();
      grp.visible = false;
      const torsoMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        normalMap: this.t2ClothesNormal,
        normalScale: new THREE.Vector2(0.72, 0.72),
        roughness: 0.82,
      });
      const head = new THREE.Mesh(this.t2HeadGeo, this.t2SkinMat);
      head.position.y = 1.56;
      const torso = new THREE.Mesh(this.t2TorsoGeo, torsoMat);
      torso.position.y = 1.12;
      const legL = new THREE.Mesh(this.t2LegGeo, this.t2PantMat);
      legL.position.set(-0.09, 0.42, 0);
      const legR = new THREE.Mesh(this.t2LegGeo, this.t2PantMat);
      legR.position.set(0.09, 0.42, 0);
      grp.add(head, torso, legL, legR);
      this.rootGroup.add(grp);
      this.tier2Pool.push({
        assignedNpcIndex: -1,
        group: grp,
        torsoMat,
        legL,
        legR,
        cachedY: 0,
      });
    }
  }

  public update(
    dt: number,
    hourOfDay: number,
    weather: WeatherState,
    playerX: number,
    playerZ: number,
    elapsed = 0,
    windSpeedMs = 2.2,
    windDirX = 1,
    windDirZ = 0
  ): {
    closestCitizen: NearbyCrowdCitizenSnapshot | null;
    metrics: MegaPopulationMetrics;
  } {
    this.frameCounter++;
    this.simulation.step(dt, hourOfDay, playerX, playerZ, this.snapshotScratch);

    // Sort candidates nearest-first (snapshotScratch max ~96 items)
    this.snapshotScratch.sort((a, b) => a.distSq - b.distSq);

    // Hysteresis: keep already-bound Tier-1 rigs alive while they remain within 58m to prevent GPU churn
    const snapByIndex = new Map<number, NearbyCrowdCitizenSnapshot>();
    for (let i = 0; i < this.snapshotScratch.length; i++) {
      snapByIndex.set(this.snapshotScratch[i].npcIndex, this.snapshotScratch[i]);
    }
    const desiredTier1 = new Set<number>();
    const tier2Candidates: NearbyCrowdCitizenSnapshot[] = [];
    let closestInteractable: NearbyCrowdCitizenSnapshot | null = null;

    for (const npcIndex of this.tier1Pool.keys()) {
      const s = snapByIndex.get(npcIndex);
      if (s && s.distSq <= 58 * 58 && desiredTier1.size < this.tier1MaxSlots) {
        desiredTier1.add(npcIndex);
      }
    }

    for (let i = 0; i < this.snapshotScratch.length; i++) {
      const snap = this.snapshotScratch[i];
      if (!closestInteractable && snap.distSq <= 4.2 * 4.2) {
        closestInteractable = snap;
      }
      if (desiredTier1.has(snap.npcIndex)) continue;
      if (snap.tier === 1 && desiredTier1.size < this.tier1MaxSlots) {
        desiredTier1.add(snap.npcIndex);
      } else if (tier2Candidates.length < this.tier2MaxSlots) {
        tier2Candidates.push(snap);
      }
    }
    this.closestCitizen = closestInteractable;

    // Recycle Tier-1 SkinnedMeshes that walked well out of Tier-1 slots
    for (const [npcIndex, slot] of Array.from(this.tier1Pool.entries())) {
      if (!desiredTier1.has(npcIndex)) {
        this.rootGroup.remove(slot.group);
        slot.rig.dispose();
        this.tier1Pool.delete(npcIndex);
      }
    }

    // Bind & animate active Tier-1 full SkinnedMesh NPCs
    const isRaining = weather === 'rain' || weather === 'heavy_rain' || weather === 'storm';
    for (let i = 0; i < this.snapshotScratch.length; i++) {
      const snap = this.snapshotScratch[i];
      if (!desiredTier1.has(snap.npcIndex)) continue;
      this.simulation.enrichSnapshot(snap);

      let slot = this.tier1Pool.get(snap.npcIndex);
      const hydrated = !slot ? this.simulation.hydrateNPCSpec(snap.npcIndex) : null;
      if (!slot && hydrated) {
        const contextualOutfit = resolveContextualNpcClothingOverride({
          occupation: hydrated.template.category,
          weather,
          settlementId: hydrated.settlement.id,
          baseOutfit: hydrated.appearance.outfit,
        });
        const rig = createHumanRigFromSpec(
          { ...hydrated.appearance, outfit: contextualOutfit },
          hydrated.appearance.outfit.upperColorHex,
          false
        );
        const grp = new THREE.Group();
        grp.name = `mega_npc_${hydrated.citizen.citizenId}`;
        grp.add(rig.root);
        this.rootGroup.add(grp);
        slot = {
          assignedNpcIndex: snap.npcIndex,
          templateAndSeedKey: hydrated.citizen.citizenId,
          appliedWeatherKey: weather,
          group: grp,
          rig,
          cachedY: snap.y,
          lastEcoTick: -999,
        };
        this.tier1Pool.set(snap.npcIndex, slot);
      } else if (slot && slot.appliedWeatherKey !== weather) {
        slot.appliedWeatherKey = weather;
        const hRefresh = this.simulation.hydrateNPCSpec(snap.npcIndex);
        slot.rig.meshAssembly.applyOutfit(
          resolveContextualNpcClothingOverride({
            occupation: hRefresh.template.category,
            weather,
            settlementId: hRefresh.settlement.id,
            baseOutfit: hRefresh.appearance.outfit,
          }),
          slot.rig.skeletonInst
        );
      }
      if (!slot) continue;

      if ((this.frameCounter + i) % 4 === 0) {
        slot.cachedY = snap.y;
      } else {
        snap.y = slot.cachedY;
      }

      slot.group.position.set(snap.x, snap.y, snap.z);
      slot.group.rotation.y = snap.heading;

      const template =
        UNIQUE_100_NPC_REGISTRY[
          this.simulation.templateIdx[snap.npcIndex] % UNIQUE_100_NPC_REGISTRY.length
        ];
      const walkSpeed = snap.activityCode === 0 ? 0.0 : isRaining ? 1.85 : 1.45;
      const distMeters = Math.sqrt(snap.distSq);
      const seed = this.simulation.variantSeed[snap.npcIndex];

      // Throttle ecosystem emotion/behavior lookup to every 12 frames per slot
      if (!slot.cachedBehavior || this.frameCounter - slot.lastEcoTick >= 12) {
        slot.lastEcoTick = this.frameCounter;
        const ecoSync = getUrbanverseNpcEcosystem().evaluateNpcBehaviorSync({
          npcId: snap.citizenId ?? `npc_${snap.npcIndex}`,
          occupation: template.category,
          settlementId: snap.settlementName ?? 'vice_bay_city',
          weather,
          gameHour: hourOfDay,
          distanceMeters: distMeters,
          isGreeting: distMeters < 5.2 && (seed & 3) === 0,
          isWorking: snap.activityCode === 2,
          seedBias: (seed & 0xff) / 255,
        });
        const baseBehavior = resolveNpcContextualBehavior({
          emotion: ecoSync.dominantEmotion as NpcEmotionState,
          isTalking: false,
          isGreeting: distMeters < 5.2 && (seed & 3) === 0,
          distanceMeters: distMeters,
          elapsed,
          seedOffset: (seed & 0xff) / 255,
        });
        slot.cachedBehavior = {
          ...baseBehavior,
          expression: ecoSync.facialExpression,
          bodyLanguage: ecoSync.bodyLanguage,
          gesture: ecoSync.gesture !== 'none' ? ecoSync.gesture : baseBehavior.gesture,
        };
      }
      const behavior = slot.cachedBehavior;

      animateCharacterRig(slot.rig, walkSpeed, true, elapsed, dt, false, false, {
        walkStyle: template.walkStyle,
        worldX: snap.x,
        worldZ: snap.z,
        heading: snap.heading,
        groundY: snap.y,
        expression: behavior.expression,
        bodyLanguage: behavior.bodyLanguage,
        gesture: behavior.gesture,
        gesturePhase01: behavior.gesturePhase01,
        distanceMeters: distMeters,
        windSpeedMs,
        windDirX,
        windDirZ,
        lookTargetWorld: snap.distSq < 100 ? { x: playerX, y: snap.y + 1.62, z: playerZ } : null,
      });
    }

    // Update Level-2 lightweight LOD commuters (45m–160m) with throttled ground checks
    for (let i = 0; i < this.tier2Pool.length; i++) {
      const poolSlot = this.tier2Pool[i];
      if (i >= tier2Candidates.length) {
        poolSlot.group.visible = false;
        poolSlot.assignedNpcIndex = -1;
        continue;
      }
      const snap = tier2Candidates[i];
      const reassigned = poolSlot.assignedNpcIndex !== snap.npcIndex;
      if (reassigned || (this.frameCounter + i) % 8 === 0) {
        const gSample2 = sampleBiomeAndHeight(snap.x, snap.z);
        poolSlot.cachedY = gSample2.onRoad ? gSample2.height + 0.16 : groundHeightAt(snap.x, snap.z);
      }
      snap.y = poolSlot.cachedY;
      poolSlot.group.visible = true;
      poolSlot.group.position.set(snap.x, snap.y, snap.z);
      poolSlot.group.rotation.y = snap.heading;

      if (reassigned) {
        poolSlot.assignedNpcIndex = snap.npcIndex;
        const seed = this.simulation.variantSeed[snap.npcIndex];
        poolSlot.torsoMat.color.setHex(VARIANT_SHIRT_TINTS[(seed >>> 3) % VARIANT_SHIRT_TINTS.length]);
      }

      if ((this.frameCounter + i) % 2 === 0) {
        const stride = snap.activityCode === 0 ? 0 : Math.sin(elapsed * 4.6 + i) * 0.38;
        poolSlot.legL.rotation.x = stride;
        poolSlot.legR.rotation.x = -stride;
      }
    }

    return {
      closestCitizen: this.closestCitizen,
      metrics: this.simulation.getMetrics(this.tier1Pool.size, Math.min(tier2Candidates.length, this.tier2MaxSlots)),
    };
  }

  public interactWithCitizen(
    snap: NearbyCrowdCitizenSnapshot,
    hourOfDay: number,
    weather: WeatherState
  ): { speaker: string; line: string; npcIndex: number; citizenId: string } {
    this.simulation.enrichSnapshot(snap);
    this.simulation.recordInteraction(snap.npcIndex, 5, hourOfDay);
    const citizen = getCitizenById(snap.npcIndex);
    const settlementName = snap.settlementName ?? 'Urbanverse Island';
    const occupation = snap.occupation ?? 'Resident';
    const ecoConv = getUrbanverseNpcEcosystem().interactWithCitizen(
      snap.npcIndex,
      hourOfDay,
      weather,
      'phoenix_carter'
    );

    return {
      speaker: `${ecoConv.speakerName} (${occupation} · ${settlementName})`,
      line: `${ecoConv.greetingLine} ${ecoConv.bodyLine}`,
      npcIndex: snap.npcIndex,
      citizenId: citizen.citizenId,
    };
  }

  public dispose(): void {
    this.scene.remove(this.rootGroup);
    for (const slot of this.tier1Pool.values()) {
      slot.rig.dispose();
    }
    this.tier1Pool.clear();
    for (const slot of this.tier2Pool) {
      slot.torsoMat.dispose();
    }
    this.tier2Pool.length = 0;
    this.t2HeadGeo.dispose();
    this.t2TorsoGeo.dispose();
    this.t2LegGeo.dispose();
    this.t2SkinMat.dispose();
    this.t2PantMat.dispose();
  }
}
