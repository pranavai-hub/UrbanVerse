import { BoundingBox2D, Vector3Tuple } from '../../types/game';
import {
  ISLAND_WORLD_BOUNDS,
  getCoastlineSignedDistance,
  sampleBiomeAndHeight,
} from '../world/islandGeography';

export const WORLD_BOUNDS = {
  minX: ISLAND_WORLD_BOUNDS.minX,
  maxX: ISLAND_WORLD_BOUNDS.maxX,
  minZ: ISLAND_WORLD_BOUNDS.minZ,
  maxZ: ISLAND_WORLD_BOUNDS.maxZ,
  waterLevelX: 66, // Vice Bay eastern shoreline starts at X = 66, except on Marina Pier
  swimMaxX: 98, // Characters can swim offshore up to X = 98 at Vice Bay cove
};

export const MARINA_PIER_BOUNDS = {
  minX: 60,
  maxX: 92,
  minZ: -8,
  maxZ: 8,
};

/**
 * Checks if a 2D point with a given radius collides with a building box.
 * If enterable is true, allows the player/actor to enter through the doorway and move inside interior walls.
 */
export function resolveBuildingCollision(
  x: number,
  z: number,
  radius: number,
  buildings: BoundingBox2D[],
  isVehicle = false
): { x: number; z: number; collided: boolean; insideBuildingId: string | null } {
  let outX = x;
  let outZ = z;
  let collided = false;
  let insideBuildingId: string | null = null;

  for (const b of buildings) {
    const activeDoor =
      b.walkInDoor ??
      (b.interiorDoor ? { ...b.interiorDoor, side: b.interiorDoorSide ?? 'west' } : null);
    const allowVehicleInside = isVehicle && b.id === 'bldg_vice_parking_garage';
    if (b.enterable && (!isVehicle || allowVehicleInside) && activeDoor) {
      const wallThickness = 0.65;
      const inInteriorX = outX > b.minX + wallThickness && outX < b.maxX - wallThickness;
      const inInteriorZ = outZ > b.minZ + wallThickness && outZ < b.maxZ - wallThickness;

      if (inInteriorX && inInteriorZ) {
        insideBuildingId = b.id;
      }

      const nearDoorZ = Math.abs(outZ - activeDoor.z) < activeDoor.radius;
      const nearDoorX = Math.abs(outX - activeDoor.x) < activeDoor.radius;
      const side = activeDoor.side;

      type WallBox = Pick<BoundingBox2D, 'minX' | 'maxX' | 'minZ' | 'maxZ'>;
      const subWalls: WallBox[] = [];

      if (!(side === 'north' && nearDoorX)) {
        subWalls.push({
          minX: b.minX,
          maxX: b.maxX,
          minZ: b.minZ,
          maxZ: b.minZ + wallThickness,
        });
      }
      if (!(side === 'south' && nearDoorX)) {
        subWalls.push({
          minX: b.minX,
          maxX: b.maxX,
          minZ: b.maxZ - wallThickness,
          maxZ: b.maxZ,
        });
      }
      if (!(side === 'west' && nearDoorZ)) {
        subWalls.push({
          minX: b.minX,
          maxX: b.minX + wallThickness,
          minZ: b.minZ,
          maxZ: b.maxZ,
        });
      }
      if (!(side === 'east' && nearDoorZ)) {
        subWalls.push({
          minX: b.maxX - wallThickness,
          maxX: b.maxX,
          minZ: b.minZ,
          maxZ: b.maxZ,
        });
      }

      for (const sw of subWalls) {
        const res = pushOutOfAABB(outX, outZ, radius, sw);
        outX = res.x;
        outZ = res.z;
        if (res.collided) collided = true;
      }
      continue;
    }

    const res = pushOutOfAABB(outX, outZ, radius, b);
    outX = res.x;
    outZ = res.z;
    if (res.collided) collided = true;
  }

  // Shoreline & 500 km² Island Boundary Clamp
  const onPier =
    outZ >= MARINA_PIER_BOUNDS.minZ &&
    outZ <= MARINA_PIER_BOUNDS.maxZ &&
    outX <= MARINA_PIER_BOUNDS.maxX;

  const inViceBayCoveZone = Math.abs(outZ) <= 180 && outX >= -180 && outX <= 260;

  if (inViceBayCoveZone) {
    const maxAllowedX = isVehicle
      ? WORLD_BOUNDS.waterLevelX
      : onPier
      ? MARINA_PIER_BOUNDS.maxX
      : WORLD_BOUNDS.swimMaxX;

    if (outX > maxAllowedX) {
      outX = maxAllowedX;
      collided = true;
    }
  } else {
    // Coastline SDF clamp everywhere across the 500 km² irregular island
    const terrainSample = sampleBiomeAndHeight(outX, outZ);
    const coastDist = getCoastlineSignedDistance(outX, outZ);
    const waterMargin = isVehicle ? -2 : -36; // Characters can swim 36m offshore; cars stop at surf edge unless on a bridge
    if (coastDist < waterMargin && !terrainSample.onBridge) {
      // Gently pull back toward previous valid position if moving deeper into ocean
      const prevDist = getCoastlineSignedDistance(x, z);
      if (prevDist > coastDist) {
        outX = x;
        outZ = z;
      }
      collided = true;
    }
  }

  if (outX < WORLD_BOUNDS.minX) {
    outX = WORLD_BOUNDS.minX;
    collided = true;
  }
  if (outX > WORLD_BOUNDS.maxX) {
    outX = WORLD_BOUNDS.maxX;
    collided = true;
  }
  if (outZ < WORLD_BOUNDS.minZ) {
    outZ = WORLD_BOUNDS.minZ;
    collided = true;
  }
  if (outZ > WORLD_BOUNDS.maxZ) {
    outZ = WORLD_BOUNDS.maxZ;
    collided = true;
  }

  return { x: outX, z: outZ, collided, insideBuildingId };
}

export function pushOutOfAABB(
  x: number,
  z: number,
  radius: number,
  box: Pick<BoundingBox2D, 'minX' | 'maxX' | 'minZ' | 'maxZ'>
): { x: number; z: number; collided: boolean } {
  const expandedMinX = box.minX - radius;
  const expandedMaxX = box.maxX + radius;
  const expandedMinZ = box.minZ - radius;
  const expandedMaxZ = box.maxZ + radius;

  if (x > expandedMinX && x < expandedMaxX && z > expandedMinZ && z < expandedMaxZ) {
    const distLeft = Math.abs(x - expandedMinX);
    const distRight = Math.abs(expandedMaxX - x);
    const distTop = Math.abs(z - expandedMinZ);
    const distBottom = Math.abs(expandedMaxZ - z);

    const minDist = Math.min(distLeft, distRight, distTop, distBottom);

    if (minDist === distLeft) return { x: expandedMinX, z, collided: true };
    if (minDist === distRight) return { x: expandedMaxX, z, collided: true };
    if (minDist === distTop) return { x, z: expandedMinZ, collided: true };
    return { x, z: expandedMaxZ, collided: true };
  }

  return { x, z, collided: false };
}

export function distance2D(a: Vector3Tuple, b: Vector3Tuple): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

function getLocalViceBayGroundHeight(x: number, z: number): number {
  if (
    x >= MARINA_PIER_BOUNDS.minX - 6 &&
    x <= MARINA_PIER_BOUNDS.maxX &&
    z >= MARINA_PIER_BOUNDS.minZ &&
    z <= MARINA_PIER_BOUNDS.maxZ
  ) {
    return 0.35;
  }
  if (x > 48) {
    const t = Math.min(2.2, (x - 48) / 22);
    return -t * 0.45;
  }
  if (x < -62 && x >= -138 && z < 0 && z >= -145) {
    const t = Math.min(2.0, (-62 - x) / 18);
    return t * 1.4;
  }
  if (x < -62 && x >= -138 && z >= 15 && z <= 122) {
    const t = Math.min(1.5, (-62 - x) / 24);
    return t * 0.85;
  }
  return 0;
}

/**
 * Ground height function across the connected 500 km² Island (1 Three.js unit = 1 metre):
 * - Preserves exact local Vice Bay downtown, Marina Pier, Beach, and Emerald Ridge heights inside 145 m radius.
 * - Smoothly blends outward into the 500 km² procedural terrain heightfield (beaches, river valleys, highways, bridges, Frostpeak alpine peaks).
 */
export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r <= 145) {
    return getLocalViceBayGroundHeight(x, z);
  }
  const islandH = sampleBiomeAndHeight(x, z).height;
  if (r >= 260) {
    return islandH;
  }
  const t = (r - 145) / (260 - 145);
  const smoothT = t * t * (3 - 2 * t);
  const localH = getLocalViceBayGroundHeight(x, z);
  return localH + (islandH - localH) * smoothT;
}

/**
 * Computes terrain slope angle in degrees at (x, z) using finite differences.
 */
export function getTerrainSlopeDeg(x: number, z: number): number {
  const step = 0.5;
  const hC = groundHeightAt(x, z);
  const hX = groundHeightAt(x + step, z);
  const hZ = groundHeightAt(x, z + step);
  const dX = (hX - hC) / step;
  const dZ = (hZ - hC) / step;
  const grad = Math.hypot(dX, dZ);
  return (Math.atan(grad) * 180) / Math.PI;
}

/**
 * Returns both terrain slope angle (degrees) and normalized uphill unit gradient vector (gradX, gradZ).
 */
export function getTerrainSlopeAndGradient(
  x: number,
  z: number
): { slopeDeg: number; uphillX: number; uphillZ: number } {
  const step = 0.5;
  const hC = groundHeightAt(x, z);
  const hX = groundHeightAt(x + step, z);
  const hZ = groundHeightAt(x, z + step);
  const dX = (hX - hC) / step;
  const dZ = (hZ - hC) / step;
  const grad = Math.hypot(dX, dZ);
  if (grad < 1e-5) {
    return { slopeDeg: 0, uphillX: 0, uphillZ: 0 };
  }
  return {
    slopeDeg: (Math.atan(grad) * 180) / Math.PI,
    uphillX: dX / grad,
    uphillZ: dZ / grad,
  };
}

export interface DynamicObstacleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

/**
 * SpatialHashGrid2D — Broad-phase O(1) cell bucketing for character-to-character,
 * tree trunk, rock, and vehicle proximity queries without O(N^2) loops.
 */
export class SpatialHashGrid2D<T extends { id: string; x: number; z: number; radius: number }> {
  public readonly cellSize: number;
  private readonly buckets = new Map<string, T[]>();
  private totalItems = 0;

  constructor(cellSizeM = 6.0) {
    this.cellSize = Math.max(1.0, cellSizeM);
  }

  public clear(): void {
    this.buckets.clear();
    this.totalItems = 0;
  }

  private keyFor(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  public insert(item: T): void {
    const cx = Math.floor(item.x / this.cellSize);
    const cz = Math.floor(item.z / this.cellSize);
    const k = this.keyFor(cx, cz);
    let arr = this.buckets.get(k);
    if (!arr) {
      arr = [];
      this.buckets.set(k, arr);
    }
    arr.push(item);
    this.totalItems++;
  }

  public insertAll(items: readonly T[]): void {
    for (let i = 0; i < items.length; i++) {
      this.insert(items[i]);
    }
  }

  public queryRadius(x: number, z: number, radiusM: number, out: T[] = []): T[] {
    out.length = 0;
    const minCx = Math.floor((x - radiusM) / this.cellSize);
    const maxCx = Math.floor((x + radiusM) / this.cellSize);
    const minCz = Math.floor((z - radiusM) / this.cellSize);
    const maxCz = Math.floor((z + radiusM) / this.cellSize);

    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.buckets.get(this.keyFor(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          out.push(bucket[i]);
        }
      }
    }
    return out;
  }

  public get cellCount(): number {
    return this.buckets.size;
  }

  public get itemCount(): number {
    return this.totalItems;
  }
}

export function resolveDynamicObstacleCollisions(
  x: number,
  z: number,
  actorRadius: number,
  obstacles: DynamicObstacleCollider[]
): {
  x: number;
  z: number;
  collided: boolean;
  hitId: string | null;
  normalX: number;
  normalZ: number;
} {
  let outX = x;
  let outZ = z;
  let collided = false;
  let hitId: string | null = null;
  let normalX = 0;
  let normalZ = 0;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const minSep = actorRadius + obs.radius;
    const dx = outX - obs.x;
    const dz = outZ - obs.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minSep * minSep) {
      const dist = Math.sqrt(distSq);
      let nx = 1;
      let nz = 0;
      if (dist > 0.0001) {
        nx = dx / dist;
        nz = dz / dist;
      }
      const overlap = minSep - dist;
      outX += nx * overlap;
      outZ += nz * overlap;
      collided = true;
      hitId = obs.id;
      normalX = nx;
      normalZ = nz;
    }
  }

  return { x: outX, z: outZ, collided, hitId, normalX, normalZ };
}

/**
 * Separates an actor against nearby spatial-grid colliders while preserving self-exclusion by ID.
 */
export function resolveSpatialGridCollisions(
  selfId: string | null,
  x: number,
  z: number,
  actorRadius: number,
  grid: SpatialHashGrid2D<DynamicObstacleCollider>,
  scratch: DynamicObstacleCollider[] = []
): {
  x: number;
  z: number;
  collided: boolean;
  hitId: string | null;
  normalX: number;
  normalZ: number;
} {
  const candidates = grid.queryRadius(x, z, actorRadius + 3.5, scratch);
  let outX = x;
  let outZ = z;
  let collided = false;
  let hitId: string | null = null;
  let normalX = 0;
  let normalZ = 0;

  for (let i = 0; i < candidates.length; i++) {
    const obs = candidates[i];
    if (selfId && obs.id === selfId) continue;
    const minSep = actorRadius + obs.radius;
    const dx = outX - obs.x;
    const dz = outZ - obs.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minSep * minSep) {
      const dist = Math.sqrt(distSq);
      let nx = 1;
      let nz = 0;
      if (dist > 0.0001) {
        nx = dx / dist;
        nz = dz / dist;
      }
      const overlap = minSep - dist;
      outX += nx * overlap;
      outZ += nz * overlap;
      collided = true;
      hitId = obs.id;
      normalX = nx;
      normalZ = nz;
    }
  }

  return { x: outX, z: outZ, collided, hitId, normalX, normalZ };
}


