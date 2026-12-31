import {
  BoundingBox2D,
  PhysicsDebugTelemetry,
  SeasonState,
  SurfaceType,
  Vector3Tuple,
  VehicleCategory,
  VehicleSpec,
  WeatherState,
} from '../../types/game';
import {
  DynamicObstacleCollider,
  MARINA_PIER_BOUNDS,
  SpatialHashGrid2D,
  getTerrainSlopeAndGradient,
  getTerrainSlopeDeg,
  groundHeightAt,
  resolveBuildingCollision,
  resolveDynamicObstacleCollisions,
  resolveSpatialGridCollisions,
} from './collision';
import { sampleBiomeAndHeight, sampleHighwayCorridorAt } from '../world/islandGeography';
import { getRoadCategorySpec } from '../navigation/roadNetworkAudit';

export const WATER_SURFACE_Y = -0.38;
export const WATER_DENSITY_KG_M3 = 1000;
export const GRAVITY_ACCEL = 9.81;

export interface SurfaceProperties {
  type: SurfaceType;
  grip: number;
  rollingResistance: number;
  brakingEfficiency: number;
  restitution: number;
  footstepPitch: number;
}

export const SURFACE_TABLE: Record<SurfaceType, SurfaceProperties> = {
  asphalt: {
    type: 'asphalt',
    grip: 1.0,
    rollingResistance: 0.015,
    brakingEfficiency: 1.0,
    restitution: 0.15,
    footstepPitch: 1.0,
  },
  concrete: {
    type: 'concrete',
    grip: 0.96,
    rollingResistance: 0.018,
    brakingEfficiency: 0.95,
    restitution: 0.18,
    footstepPitch: 1.08,
  },
  gravel: {
    type: 'gravel',
    grip: 0.76,
    rollingResistance: 0.045,
    brakingEfficiency: 0.78,
    restitution: 0.08,
    footstepPitch: 0.86,
  },
  sand: {
    type: 'sand',
    grip: 0.65,
    rollingResistance: 0.075,
    brakingEfficiency: 0.72,
    restitution: 0.04,
    footstepPitch: 0.74,
  },
  grass: {
    type: 'grass',
    grip: 0.78,
    rollingResistance: 0.04,
    brakingEfficiency: 0.8,
    restitution: 0.06,
    footstepPitch: 0.82,
  },
  mud: {
    type: 'mud',
    grip: 0.52,
    rollingResistance: 0.095,
    brakingEfficiency: 0.58,
    restitution: 0.02,
    footstepPitch: 0.65,
  },
  wet_road: {
    type: 'wet_road',
    grip: 0.74,
    rollingResistance: 0.02,
    brakingEfficiency: 0.72,
    restitution: 0.12,
    footstepPitch: 1.14,
  },
  slippery: {
    type: 'slippery',
    grip: 0.48,
    rollingResistance: 0.012,
    brakingEfficiency: 0.45,
    restitution: 0.2,
    footstepPitch: 1.2,
  },
  snow_road: {
    type: 'snow_road',
    grip: 0.58,
    rollingResistance: 0.055,
    brakingEfficiency: 0.56,
    restitution: 0.05,
    footstepPitch: 0.78,
  },
  water: {
    type: 'water',
    grip: 0.35,
    rollingResistance: 0.22,
    brakingEfficiency: 0.4,
    restitution: 0.01,
    footstepPitch: 0.55,
  },
};

/**
 * SurfacePhysicsManager — Resolves physical surface properties at any world coordinate (x, z)
 * across the entire 2,050+ km² island (highways, beaches, alpine snow, rock cliffs, forests, rivers, and Vice Bay).
 */
export class SurfacePhysicsManager {
  public getSurfaceAt(
    x: number,
    z: number,
    weather: WeatherState = 'clear',
    season: SeasonState = 'summer'
  ): SurfaceProperties {
    // Full 2,050+ km² outer island terrain surface resolution beyond local Vice Bay core (r > 145 m)
    if (Math.hypot(x, z) > 145) {
      const sample = sampleBiomeAndHeight(x, z);
      if ((!sample.isLand || sample.biome === 'river_lake') && !sample.onBridge) {
        return SURFACE_TABLE.water;
      }
      if (sample.onRoad) {
        if (weather === 'snow' || (season === 'winter' && sample.height > 40)) {
          return SURFACE_TABLE.snow_road;
        }
        const roadHit = sampleHighwayCorridorAt(x, z);
        const spec = roadHit.roadType ? getRoadCategorySpec(roadHit.roadType) : null;
        if (spec && (spec.surfaceCategory === 'gravel' || spec.surfaceCategory === 'earth')) {
          return weather === 'heavy_rain' || weather === 'storm'
            ? SURFACE_TABLE.mud
            : SURFACE_TABLE.gravel;
        }
        if (weather === 'rain' || weather === 'heavy_rain' || weather === 'storm') {
          return SURFACE_TABLE.wet_road;
        }
        if (spec && spec.surfaceCategory === 'concrete') {
          return SURFACE_TABLE.concrete;
        }
        return SURFACE_TABLE.asphalt;
      }
      if (sample.biome === 'beach') {
        return weather === 'rain' || weather === 'heavy_rain' || weather === 'storm'
          ? SURFACE_TABLE.mud
          : SURFACE_TABLE.sand;
      }
      if (sample.biome === 'alpine_snow') {
        return SURFACE_TABLE.snow_road;
      }
      if (sample.biome === 'alpine_rock' || sample.biome === 'highland') {
        return SURFACE_TABLE.gravel;
      }
      if (sample.biome === 'urban') {
        return SURFACE_TABLE.concrete;
      }
      return weather === 'heavy_rain' || weather === 'storm' ? SURFACE_TABLE.mud : SURFACE_TABLE.grass;
    }

    const onPier =
      x >= MARINA_PIER_BOUNDS.minX - 2 &&
      x <= MARINA_PIER_BOUNDS.maxX &&
      z >= MARINA_PIER_BOUNDS.minZ &&
      z <= MARINA_PIER_BOUNDS.maxZ;

    if (onPier) {
      return SURFACE_TABLE.concrete;
    }

    if (x > 64.5) {
      return SURFACE_TABLE.water;
    }

    if (x > 46) {
      return weather === 'rain' || weather === 'heavy_rain' || weather === 'storm'
        ? SURFACE_TABLE.mud
        : SURFACE_TABLE.sand;
    }

    const onMainRoad =
      Math.abs(x) <= 8.5 ||
      Math.abs(z + 80) <= 6.5 ||
      Math.abs(z + 40) <= 7.2 ||
      Math.abs(z) <= 7.2 ||
      Math.abs(z - 40) <= 7.2 ||
      Math.abs(z - 80) <= 6.5 ||
      Math.abs(z + 105) <= 8.0 ||
      Math.abs(x + 60) <= 6.5 ||
      (Math.abs(x - 44) <= 5.5 && z >= -82 && z <= 92);

    if (onMainRoad) {
      if (weather === 'snow' || (season === 'winter' && (z < -45 || x < -50))) {
        return SURFACE_TABLE.snow_road;
      }
      if (weather === 'rain' || weather === 'heavy_rain' || weather === 'storm') {
        return SURFACE_TABLE.wet_road;
      }
      return SURFACE_TABLE.asphalt;
    }

    if (x >= 12 && x <= 44 && z >= 8 && z <= 34) {
      return weather === 'heavy_rain' || weather === 'storm'
        ? SURFACE_TABLE.mud
        : SURFACE_TABLE.grass;
    }

    if (x < -60) {
      if (season === 'winter' || weather === 'snow') {
        return SURFACE_TABLE.snow_road;
      }
      return z < 0 ? SURFACE_TABLE.gravel : SURFACE_TABLE.grass;
    }

    if (weather === 'rain' || weather === 'heavy_rain' || weather === 'storm') {
      return SURFACE_TABLE.wet_road;
    }
    return SURFACE_TABLE.concrete;
  }
}

/**
 * WaterPhysicsManager — Implements Archimedes buoyancy, hydrodynamic drag, floating vs. sinking bodies,
 * character swimming state, and splash/ripple triggers across oceans, lakes, and rivers.
 */
export class WaterPhysicsManager {
  public isWaterAt(x: number, z: number): boolean {
    if (Math.hypot(x, z) > 145) {
      const sample = sampleBiomeAndHeight(x, z);
      if (sample.onBridge) return false;
      return !sample.isLand || sample.biome === 'river_lake';
    }
    const onPier =
      x >= MARINA_PIER_BOUNDS.minX - 2 &&
      x <= MARINA_PIER_BOUNDS.maxX &&
      z >= MARINA_PIER_BOUNDS.minZ &&
      z <= MARINA_PIER_BOUNDS.maxZ;
    if (onPier) return false;
    if (x > 64.5) return true;
    if (x >= -112 && x <= -84 && z >= -105 && z <= -78) return true;
    return false;
  }

  /**
   * Computes upward buoyancy force (Newtons) and vertical drag for a rigid body of given mass, volume, and Y position.
   */
  public computeBuoyancy(
    y: number,
    height: number,
    volumeM3: number,
    massKg: number,
    vy: number,
    waterLevelY = WATER_SURFACE_Y
  ): { submergedRatio: number; netVerticalAccel: number; buoyancyForceN: number; floats: boolean } {
    const bottomY = y - height * 0.5;
    const topY = y + height * 0.5;
    const density = massKg / Math.max(0.001, volumeM3);
    const floats = density < WATER_DENSITY_KG_M3;

    if (bottomY >= waterLevelY) {
      return {
        submergedRatio: 0,
        netVerticalAccel: -GRAVITY_ACCEL,
        buoyancyForceN: 0,
        floats,
      };
    }

    const submergedHeight = Math.min(height, Math.max(0, waterLevelY - bottomY));
    const submergedRatio = submergedHeight / Math.max(0.01, height);
    const displacedVolume = volumeM3 * submergedRatio;
    const buoyancyForceN = WATER_DENSITY_KG_M3 * displacedVolume * GRAVITY_ACCEL;
    const gravityForceN = massKg * GRAVITY_ACCEL;
    const dragForceN = -vy * 4.8 * massKg * submergedRatio;

    const netForceN = buoyancyForceN - gravityForceN + dragForceN;
    const netVerticalAccel = netForceN / Math.max(0.1, massKg);

    void topY;
    return {
      submergedRatio,
      netVerticalAccel,
      buoyancyForceN,
      floats,
    };
  }
}

export type RigidBodyType = 'static' | 'dynamic' | 'kinematic';

export interface RigidBody3D {
  id: string;
  type: RigidBodyType;
  massKg: number;
  volumeM3: number;
  radius: number;
  height: number;
  friction: number;
  restitution: number;
  position: Vector3Tuple;
  prevPosition: Vector3Tuple;
  velocity: Vector3Tuple;
  angularVelocityY: number;
  rotationY: number;
  forceAccum: Vector3Tuple;
  grounded: boolean;
  inWater: boolean;
}

export interface HingeDoorConstraint {
  id: string;
  pivotX: number;
  pivotZ: number;
  width: number;
  restAngleRad: number;
  minAngleRad: number;
  maxAngleRad: number;
  angleRad: number;
  angularVelocity: number;
  stiffness: number;
  damping: number;
}

export const MAX_WALKABLE_SLOPE_DEG = 46;
export const JUMP_ANTI_REPEAT_COOLDOWN_SEC = 0.22;

/**
 * CharacterPhysicsController — Natural walking, running, sprinting, momentum/inertia,
 * max walkable slope enforcement, stair/step climbing, anti-repeat jumping, wall/obstacle/character collision, and swimming.
 */
export class CharacterPhysicsController {
  public velocity: Vector3Tuple = { x: 0, y: 0, z: 0 };
  public isSwimming = false;
  public slopeAngleDeg = 0;
  public isSteepSliding = false;
  public jumpCooldownTimer = 0;
  private readonly spatialScratch: DynamicObstacleCollider[] = [];

  public stepCharacter(params: {
    actor: { x: number; y: number; z: number; vy: number; heading: number; grounded: boolean };
    desiredVx: number;
    desiredVz: number;
    jumpJustPressed: boolean;
    jumpMultiplier: number;
    coyoteTimer: number;
    buildings: BoundingBox2D[];
    surfaceMgr: SurfacePhysicsManager;
    waterMgr: WaterPhysicsManager;
    weather: WeatherState;
    season: SeasonState;
    dt: number;
    dynamicObstacles?: DynamicObstacleCollider[];
    spatialGrid?: SpatialHashGrid2D<DynamicObstacleCollider>;
    actorId?: string;
    externalFloorY?: number | null;
  }): {
    insideBuildingId: string | null;
    collided: boolean;
    justJumped: boolean;
    justLanded: boolean;
    surface: SurfaceProperties;
    isSwimming: boolean;
    slopeAngleDeg: number;
    isSteepSliding: boolean;
  } {
    const {
      actor,
      desiredVx,
      desiredVz,
      jumpJustPressed,
      jumpMultiplier,
      coyoteTimer,
      buildings,
      surfaceMgr,
      waterMgr,
      weather,
      season,
      dt: rawDt,
      dynamicObstacles,
      spatialGrid,
      actorId,
      externalFloorY,
    } = params;

    const dt = Math.max(0.0001, Math.min(rawDt, 0.14));
    if (this.jumpCooldownTimer > 0) {
      this.jumpCooldownTimer = Math.max(0, this.jumpCooldownTimer - dt);
    }

    const surface = surfaceMgr.getSurfaceAt(actor.x, actor.z, weather, season);
    const inWater = waterMgr.isWaterAt(actor.x, actor.z);
    this.isSwimming = inWater;

    const accelLambda = (inWater ? 5.2 : 14.8) * Math.max(0.45, surface.grip);
    const swimSpeedMult = inWater ? 0.58 : 1.0;

    // Slope angle & uphill gradient check
    const slopeInfo = getTerrainSlopeAndGradient(actor.x, actor.z);
    const slopeDeg = slopeInfo.slopeDeg;
    this.slopeAngleDeg = slopeDeg;
    const tooSteepSlope = !inWater && actor.grounded && slopeDeg > MAX_WALKABLE_SLOPE_DEG;
    this.isSteepSliding = tooSteepSlope;

    const slopeFactor = Math.max(0.55, 1.0 - Math.max(0, slopeDeg - 8) * 0.012);

    let targetVx = desiredVx * swimSpeedMult * slopeFactor;
    let targetVz = desiredVz * swimSpeedMult * slopeFactor;

    if (tooSteepSlope) {
      // Remove uphill push component and apply downhill gravity slide
      const uphillVel = targetVx * slopeInfo.uphillX + targetVz * slopeInfo.uphillZ;
      if (uphillVel > 0) {
        targetVx -= slopeInfo.uphillX * uphillVel;
        targetVz -= slopeInfo.uphillZ * uphillVel;
      }
      const slideSpeed = Math.min(5.2, (slopeDeg - MAX_WALKABLE_SLOPE_DEG) * 0.22 + 1.4);
      targetVx -= slopeInfo.uphillX * slideSpeed;
      targetVz -= slopeInfo.uphillZ * slideSpeed;
    }

    const alpha = 1 - Math.exp(-accelLambda * dt);
    this.velocity.x += (targetVx - this.velocity.x) * alpha;
    this.velocity.z += (targetVz - this.velocity.z) * alpha;

    let justJumped = false;
    let justLanded = false;

    if (inWater) {
      const targetSwimY = WATER_SURFACE_Y - 0.15;
      actor.vy = (targetSwimY - actor.y) * 6.0;
      actor.y += actor.vy * dt;
      actor.grounded = true;
    } else {
      if (
        jumpJustPressed &&
        coyoteTimer > 0 &&
        this.jumpCooldownTimer <= 0 &&
        !tooSteepSlope
      ) {
        actor.vy = 7.6 * jumpMultiplier;
        actor.grounded = false;
        this.jumpCooldownTimer = JUMP_ANTI_REPEAT_COOLDOWN_SEC;
        justJumped = true;
      }

      actor.vy -= GRAVITY_ACCEL * dt;
      actor.y += actor.vy * dt;
    }

    const stepDx = this.velocity.x * dt;
    const stepDz = this.velocity.z * dt;
    const stepDist = Math.hypot(stepDx, stepDz);
    const subSteps = Math.max(1, Math.ceil(stepDist / 0.28));
    let col = { x: actor.x, z: actor.z, collided: false, insideBuildingId: null as string | null };
    let anyCollided = false;

    for (let s = 0; s < subSteps; s++) {
      col = resolveBuildingCollision(
        col.x + stepDx / subSteps,
        col.z + stepDz / subSteps,
        0.48,
        buildings,
        false
      );
      if (col.collided) anyCollided = true;
    }

    if (dynamicObstacles && dynamicObstacles.length > 0) {
      const dyn = resolveDynamicObstacleCollisions(col.x, col.z, 0.48, dynamicObstacles);
      if (dyn.collided) {
        col.x = dyn.x;
        col.z = dyn.z;
        anyCollided = true;
        const vn = this.velocity.x * dyn.normalX + this.velocity.z * dyn.normalZ;
        if (vn < 0) {
          this.velocity.x -= dyn.normalX * vn;
          this.velocity.z -= dyn.normalZ * vn;
        }
      }
    }

    if (spatialGrid) {
      const sp = resolveSpatialGridCollisions(
        actorId ?? null,
        col.x,
        col.z,
        0.46,
        spatialGrid,
        this.spatialScratch
      );
      if (sp.collided) {
        col.x = sp.x;
        col.z = sp.z;
        anyCollided = true;
        const vn = this.velocity.x * sp.normalX + this.velocity.z * sp.normalZ;
        if (vn < 0) {
          this.velocity.x -= sp.normalX * vn;
          this.velocity.z -= sp.normalZ * vn;
        }
      }
    }

    actor.x = col.x;
    actor.z = col.z;
    col.collided = anyCollided;

    if (col.collided && (!dynamicObstacles || !anyCollided)) {
      this.velocity.x *= 0.25;
      this.velocity.z *= 0.25;
    }

    if (!inWater) {
      const terrainY = groundHeightAt(actor.x, actor.z);
      const floorY =
        typeof externalFloorY === 'number' && Number.isFinite(externalFloorY)
          ? Math.max(terrainY, externalFloorY)
          : terrainY;

      // Ground contact, step-up onto curbs/low stairs (<= 0.48m), and smooth slope descent (< 0.28m)
      if (
        actor.y <= floorY ||
        (actor.grounded && actor.vy <= 0 && actor.y - floorY < 0.28)
      ) {
        if (!actor.grounded && actor.vy < -2.2) {
          justLanded = true;
        }
        actor.y = floorY;
        actor.vy = 0;
        actor.grounded = true;
      } else {
        actor.grounded = false;
      }
    }

    this.velocity.y = actor.vy;

    return {
      insideBuildingId: col.insideBuildingId,
      collided: col.collided,
      justJumped,
      justLanded,
      surface,
      isSwimming: inWater,
      slopeAngleDeg: slopeDeg,
      isSteepSliding: this.isSteepSliding,
    };
  }
}

export interface VehicleCategoryPhysicsProfile {
  massKg: number;
  wheelbaseM: number;
  maxSteerRad: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  pitchSensitivity: number;
  rollSensitivity: number;
  collisionRadius: number;
  offRoadTractionBonus?: number;
  hillClimbTorqueFactor?: number;
  highSpeedSteerDamping?: number;
  isWatercraft?: boolean;
}

export const VEHICLE_CATEGORY_PROFILES: Record<VehicleCategory, VehicleCategoryPhysicsProfile> = {
  Sedan: {
    massKg: 1710,
    wheelbaseM: 2.92,
    maxSteerRad: 0.56,
    suspensionStiffness: 31,
    suspensionDamping: 9.2,
    pitchSensitivity: 0.042,
    rollSensitivity: 0.07,
    collisionRadius: 1.38,
    offRoadTractionBonus: 0.04,
    hillClimbTorqueFactor: 1.0,
    highSpeedSteerDamping: 0.65,
  },
  SUV: {
    massKg: 2350,
    wheelbaseM: 2.98,
    maxSteerRad: 0.54,
    suspensionStiffness: 28,
    suspensionDamping: 8.6,
    pitchSensitivity: 0.05,
    rollSensitivity: 0.085,
    collisionRadius: 1.5,
    offRoadTractionBonus: 0.22,
    hillClimbTorqueFactor: 1.24,
    highSpeedSteerDamping: 0.72,
  },
  'Sports Car': {
    massKg: 1420,
    wheelbaseM: 2.65,
    maxSteerRad: 0.6,
    suspensionStiffness: 42,
    suspensionDamping: 11,
    pitchSensitivity: 0.032,
    rollSensitivity: 0.055,
    collisionRadius: 1.35,
    offRoadTractionBonus: -0.05,
    hillClimbTorqueFactor: 1.08,
    highSpeedSteerDamping: 0.58,
  },
  Supercar: {
    massKg: 1390,
    wheelbaseM: 2.7,
    maxSteerRad: 0.58,
    suspensionStiffness: 48,
    suspensionDamping: 12.5,
    pitchSensitivity: 0.025,
    rollSensitivity: 0.044,
    collisionRadius: 1.38,
    offRoadTractionBonus: -0.1,
    hillClimbTorqueFactor: 1.12,
    highSpeedSteerDamping: 0.55,
  },
  'Luxury Car': {
    massKg: 2240,
    wheelbaseM: 3.22,
    maxSteerRad: 0.52,
    suspensionStiffness: 27,
    suspensionDamping: 10.5,
    pitchSensitivity: 0.036,
    rollSensitivity: 0.062,
    collisionRadius: 1.48,
    offRoadTractionBonus: 0.02,
    hillClimbTorqueFactor: 1.06,
    highSpeedSteerDamping: 0.7,
  },
  'Muscle Car': {
    massKg: 1760,
    wheelbaseM: 2.74,
    maxSteerRad: 0.57,
    suspensionStiffness: 35,
    suspensionDamping: 9.4,
    pitchSensitivity: 0.048,
    rollSensitivity: 0.076,
    collisionRadius: 1.4,
    offRoadTractionBonus: 0.02,
    hillClimbTorqueFactor: 1.14,
    highSpeedSteerDamping: 0.62,
  },
  'Pickup Truck': {
    massKg: 2580,
    wheelbaseM: 3.45,
    maxSteerRad: 0.52,
    suspensionStiffness: 29,
    suspensionDamping: 8.8,
    pitchSensitivity: 0.052,
    rollSensitivity: 0.086,
    collisionRadius: 1.56,
    offRoadTractionBonus: 0.25,
    hillClimbTorqueFactor: 1.28,
    highSpeedSteerDamping: 0.74,
  },
  Van: {
    massKg: 2420,
    wheelbaseM: 3.25,
    maxSteerRad: 0.51,
    suspensionStiffness: 26,
    suspensionDamping: 8.2,
    pitchSensitivity: 0.054,
    rollSensitivity: 0.095,
    collisionRadius: 1.52,
    offRoadTractionBonus: 0.04,
    hillClimbTorqueFactor: 0.96,
    highSpeedSteerDamping: 0.78,
  },
  'Delivery Truck': {
    massKg: 4650,
    wheelbaseM: 4.1,
    maxSteerRad: 0.48,
    suspensionStiffness: 25,
    suspensionDamping: 7.8,
    pitchSensitivity: 0.048,
    rollSensitivity: 0.092,
    collisionRadius: 1.76,
    offRoadTractionBonus: 0.03,
    hillClimbTorqueFactor: 0.94,
    highSpeedSteerDamping: 0.82,
  },
  'Heavy Truck': {
    massKg: 8900,
    wheelbaseM: 5.2,
    maxSteerRad: 0.45,
    suspensionStiffness: 24,
    suspensionDamping: 7.4,
    pitchSensitivity: 0.044,
    rollSensitivity: 0.088,
    collisionRadius: 1.95,
    offRoadTractionBonus: 0.08,
    hillClimbTorqueFactor: 1.1,
    highSpeedSteerDamping: 0.85,
  },
  Bus: {
    massKg: 11800,
    wheelbaseM: 6.1,
    maxSteerRad: 0.44,
    suspensionStiffness: 22,
    suspensionDamping: 7.0,
    pitchSensitivity: 0.048,
    rollSensitivity: 0.095,
    collisionRadius: 2.1,
    offRoadTractionBonus: -0.04,
    hillClimbTorqueFactor: 0.92,
    highSpeedSteerDamping: 0.88,
  },
  Taxi: {
    massKg: 1690,
    wheelbaseM: 2.86,
    maxSteerRad: 0.58,
    suspensionStiffness: 31,
    suspensionDamping: 9.2,
    pitchSensitivity: 0.042,
    rollSensitivity: 0.072,
    collisionRadius: 1.38,
    offRoadTractionBonus: 0.05,
    hillClimbTorqueFactor: 1.02,
    highSpeedSteerDamping: 0.64,
  },
  Motorcycle: {
    massKg: 215,
    wheelbaseM: 1.44,
    maxSteerRad: 0.72,
    suspensionStiffness: 36,
    suspensionDamping: 10,
    pitchSensitivity: 0.065,
    rollSensitivity: -0.18, // Motorcycles lean INTO turns
    collisionRadius: 0.75,
    offRoadTractionBonus: 0.1,
    hillClimbTorqueFactor: 1.18,
    highSpeedSteerDamping: 0.6,
  },
  'Emergency Vehicle': {
    massKg: 1890,
    wheelbaseM: 2.9,
    maxSteerRad: 0.58,
    suspensionStiffness: 38,
    suspensionDamping: 10.5,
    pitchSensitivity: 0.036,
    rollSensitivity: 0.062,
    collisionRadius: 1.42,
    offRoadTractionBonus: 0.14,
    hillClimbTorqueFactor: 1.16,
    highSpeedSteerDamping: 0.6,
  },
  'Off-Road Vehicle': {
    massKg: 2290,
    wheelbaseM: 2.95,
    maxSteerRad: 0.58,
    suspensionStiffness: 26,
    suspensionDamping: 9.2,
    pitchSensitivity: 0.058,
    rollSensitivity: 0.088,
    collisionRadius: 1.5,
    offRoadTractionBonus: 0.34,
    hillClimbTorqueFactor: 1.38,
    highSpeedSteerDamping: 0.68,
  },
  Boat: {
    massKg: 1950,
    wheelbaseM: 5.4,
    maxSteerRad: 0.62,
    suspensionStiffness: 18,
    suspensionDamping: 6.5,
    pitchSensitivity: 0.075,
    rollSensitivity: -0.09,
    collisionRadius: 1.65,
    offRoadTractionBonus: 0,
    hillClimbTorqueFactor: 1.0,
    highSpeedSteerDamping: 0.52,
    isWatercraft: true,
  },
  'Executive Hyper-GT': {
    massKg: 1580,
    wheelbaseM: 2.78,
    maxSteerRad: 0.56,
    suspensionStiffness: 46,
    suspensionDamping: 12,
    pitchSensitivity: 0.028,
    rollSensitivity: 0.048,
    collisionRadius: 1.4,
    offRoadTractionBonus: -0.08,
    hillClimbTorqueFactor: 1.1,
    highSpeedSteerDamping: 0.56,
  },
  'Tactical SUV': {
    massKg: 2350,
    wheelbaseM: 2.95,
    maxSteerRad: 0.54,
    suspensionStiffness: 28,
    suspensionDamping: 8.5,
    pitchSensitivity: 0.052,
    rollSensitivity: 0.088,
    collisionRadius: 1.5,
    offRoadTractionBonus: 0.24,
    hillClimbTorqueFactor: 1.25,
    highSpeedSteerDamping: 0.7,
  },
  'City Cruiser': {
    massKg: 1650,
    wheelbaseM: 2.7,
    maxSteerRad: 0.58,
    suspensionStiffness: 32,
    suspensionDamping: 9.5,
    pitchSensitivity: 0.04,
    rollSensitivity: 0.068,
    collisionRadius: 1.35,
    offRoadTractionBonus: 0.04,
    hillClimbTorqueFactor: 1.0,
    highSpeedSteerDamping: 0.65,
  },
  Truck: {
    massKg: 6400,
    wheelbaseM: 4.2,
    maxSteerRad: 0.46,
    suspensionStiffness: 24,
    suspensionDamping: 7.5,
    pitchSensitivity: 0.045,
    rollSensitivity: 0.085,
    collisionRadius: 1.85,
    offRoadTractionBonus: 0.06,
    hillClimbTorqueFactor: 1.05,
    highSpeedSteerDamping: 0.84,
  },
};

/**
 * VehiclePhysicsManager — Realistic vehicle dynamics across all 16 vehicle categories
 * with speed-dependent steering, hill-climbing & downhill gravity, off-road terrain handling,
 * marine boat hydrodynamics, non-graphic damage scaling, and 4-wheel suspension response.
 */
export class VehiclePhysicsManager {
  public suspensionCompression = 0;
  public suspensionVelocity = 0;
  public pitchRad = 0;
  public rollRad = 0;
  public wheelContact: [boolean, boolean, boolean, boolean] = [true, true, true, true];

  public stepVehicle(params: {
    car: {
      x: number;
      y: number;
      z: number;
      heading: number;
      speed: number;
      steerAngle: number;
      wheelRotation: number;
    };
    spec: VehicleSpec;
    forwardInput: number;
    steerInput: number;
    isBraking: boolean;
    weatherTraction: number;
    seasonTraction: number;
    inventorySpeedMult: number;
    inventoryWetBonus: number;
    surface: SurfaceProperties;
    buildings: BoundingBox2D[];
    dt: number;
    dynamicObstacles?: DynamicObstacleCollider[];
    damageMultipliers?: {
      powerMultiplier: number;
      topSpeedMultiplier: number;
      gripMultiplier: number;
      brakeMultiplier: number;
    };
    upgradeMultipliers?: {
      engineMultiplier: number;
      brakeMultiplier: number;
      gripMultiplier: number;
      suspensionMultiplier: number;
    };
  }): {
    collided: boolean;
    impactSpeedMs: number;
    effectiveGrip: number;
    pitchRad: number;
    rollRad: number;
    suspensionCompression: number;
    wheelContact: [boolean, boolean, boolean, boolean];
  } {
    const {
      car,
      spec,
      forwardInput,
      steerInput,
      isBraking,
      weatherTraction,
      seasonTraction,
      inventorySpeedMult,
      inventoryWetBonus,
      surface,
      buildings,
      dt,
      dynamicObstacles,
      damageMultipliers,
      upgradeMultipliers,
    } = params;

    const profile =
      VEHICLE_CATEGORY_PROFILES[spec.category] || VEHICLE_CATEGORY_PROFILES['Sports Car'];

    const isBoat = Boolean(spec.isWatercraft || profile.isWatercraft || spec.category === 'Boat');
    const isOffRoadSurface =
      surface.type === 'gravel' ||
      surface.type === 'sand' ||
      surface.type === 'grass' ||
      surface.type === 'mud' ||
      surface.type === 'snow_road';

    const offRoadBonus = isOffRoadSurface ? (profile.offRoadTractionBonus ?? 0) : 0;
    const dmgPower = damageMultipliers?.powerMultiplier ?? 1;
    const dmgTopSpeed = damageMultipliers?.topSpeedMultiplier ?? 1;
    const dmgGrip = damageMultipliers?.gripMultiplier ?? 1;
    const dmgBrake = damageMultipliers?.brakeMultiplier ?? 1;

    const upgEngine = upgradeMultipliers?.engineMultiplier ?? 1;
    const upgBrake = upgradeMultipliers?.brakeMultiplier ?? 1;
    const upgGrip = upgradeMultipliers?.gripMultiplier ?? 1;
    const upgSusp = upgradeMultipliers?.suspensionMultiplier ?? 1;

    const effectiveGrip = isBoat
      ? 0.92 * dmgGrip
      : Math.min(
          1.25,
          Math.max(
            0.28,
            (surface.grip * weatherTraction * seasonTraction +
              inventoryWetBonus +
              offRoadBonus) *
              dmgGrip *
              upgGrip
          )
        );

    const effectiveRollingResistance = isBoat
      ? 0.045
      : Math.max(
          0.008,
          surface.rollingResistance * (isOffRoadSurface && offRoadBonus > 0 ? 1 - offRoadBonus * 1.4 : 1)
        );

    const maxForwardSpeed =
      (spec.topSpeedKmh / 3.6 / 2.2) *
      Math.max(0.52, 1.0 - effectiveRollingResistance * 2.2) *
      inventorySpeedMult *
      dmgTopSpeed *
      (1 + (upgEngine - 1) * 0.65);

    const actualMassKg = spec.massKg ?? profile.massKg;
    const massFactor = 1600 / Math.max(200, actualMassKg);
    const accelRate =
      19.5 *
      (spec.acceleration / 9.0) *
      Math.pow(massFactor, 0.28) *
      effectiveGrip *
      inventorySpeedMult *
      dmgPower *
      upgEngine;

    // Sample longitudinal slope angle ahead of vehicle for hill-climbing & downhill gravity
    const sinH0 = Math.sin(car.heading);
    const cosH0 = Math.cos(car.heading);
    const halfWB0 = (spec.wheelbaseM ?? profile.wheelbaseM) * 0.5;
    const frontGroundY = groundHeightAt(car.x + sinH0 * halfWB0, car.z + cosH0 * halfWB0);
    const rearGroundY = groundHeightAt(car.x - sinH0 * halfWB0, car.z - cosH0 * halfWB0);
    const longitudinalSlopeRad = isBoat
      ? 0
      : Math.atan2(frontGroundY - rearGroundY, halfWB0 * 2);

    // Gravity component along slope (-g * sin(theta)): slows vehicle uphill, accelerates downhill
    const hillTorqueFactor = profile.hillClimbTorqueFactor ?? 1.0;
    const slopeGravityAccel =
      longitudinalSlopeRad > 0
        ? (-GRAVITY_ACCEL * Math.sin(longitudinalSlopeRad) * 0.55) / hillTorqueFactor
        : -GRAVITY_ACCEL * Math.sin(longitudinalSlopeRad) * 0.65;

    if (isBraking) {
      const brakeLambda =
        8.6 *
        (spec.braking / 9.0) *
        (isBoat ? 0.65 : surface.brakingEfficiency) *
        effectiveGrip *
        dmgBrake *
        upgBrake;
      car.speed += (0 - car.speed) * (1 - Math.exp(-brakeLambda * dt));
    } else if (forwardInput > 0) {
      const netAccel = accelRate * forwardInput + slopeGravityAccel;
      car.speed = Math.min(maxForwardSpeed, car.speed + netAccel * dt);
    } else if (forwardInput < 0) {
      const netReverseAccel = accelRate * 0.85 * forwardInput + slopeGravityAccel;
      car.speed = Math.max(-maxForwardSpeed * 0.38, car.speed + netReverseAccel * dt);
    } else {
      const dragLambda = 1.95 + effectiveRollingResistance * 24;
      car.speed += (0 - car.speed) * (1 - Math.exp(-dragLambda * dt));
      if (Math.abs(longitudinalSlopeRad) > 0.04) {
        car.speed += slopeGravityAccel * 0.35 * dt;
      }
    }

    // Speed-dependent steering ratio: tight turning radius at low speed, stable damping at high speed
    const speedNorm = Math.min(1, Math.abs(car.speed) / Math.max(12, maxForwardSpeed));
    const speedSteerScale = 1 / (1 + speedNorm * (profile.highSpeedSteerDamping ?? 0.65));
    const targetSteer =
      steerInput * profile.maxSteerRad * speedSteerScale * (0.7 + 0.3 * Math.min(1, effectiveGrip));
    car.steerAngle += (targetSteer - car.steerAngle) * (1 - Math.exp(-12 * dt));

    if (Math.abs(car.speed) > 0.12) {
      const effectiveWheelbase = spec.wheelbaseM ?? profile.wheelbaseM;
      const turnRate =
        car.steerAngle *
        (car.speed / Math.max(6.8, Math.abs(car.speed))) *
        (2.75 / Math.max(1.4, effectiveWheelbase)) *
        2.5 *
        (spec.handling / 9.0) *
        Math.min(1.15, upgSusp);
      car.heading += turnRate * dt;
    }

    const prevTerrainY = car.y;
    const preCollisionSpeed = Math.abs(car.speed);
    const nextCarX = car.x + Math.sin(car.heading) * car.speed * dt;
    const nextCarZ = car.z + Math.cos(car.heading) * car.speed * dt;

    const col = resolveBuildingCollision(
      nextCarX,
      nextCarZ,
      profile.collisionRadius,
      buildings,
      true
    );

    let outX = col.x;
    let outZ = col.z;
    let anyVehicleCollision = col.collided;

    if (dynamicObstacles && dynamicObstacles.length > 0) {
      const dyn = resolveDynamicObstacleCollisions(
        outX,
        outZ,
        profile.collisionRadius,
        dynamicObstacles
      );
      if (dyn.collided) {
        outX = dyn.x;
        outZ = dyn.z;
        anyVehicleCollision = true;
      }
    }

    car.x = outX;
    car.z = outZ;
    const newTerrainY = isBoat
      ? Math.max(WATER_SURFACE_Y, groundHeightAt(car.x, car.z))
      : groundHeightAt(car.x, car.z);
    car.y = newTerrainY;

    let impactSpeedMs = 0;
    if (anyVehicleCollision) {
      impactSpeedMs = preCollisionSpeed;
      car.speed *= -0.22;
    }

    // 4-Wheel terrain height sampling & spring-damper suspension response
    const sinH = Math.sin(car.heading);
    const cosH = Math.cos(car.heading);
    const halfWB = (spec.wheelbaseM ?? profile.wheelbaseM) * 0.5;
    const halfTrack = (spec.widthM ?? 1.9) * 0.5;

    const flY = isBoat
      ? WATER_SURFACE_Y
      : groundHeightAt(car.x + sinH * halfWB + cosH * halfTrack, car.z + cosH * halfWB - sinH * halfTrack);
    const frY = isBoat
      ? WATER_SURFACE_Y
      : groundHeightAt(car.x + sinH * halfWB - cosH * halfTrack, car.z + cosH * halfWB + sinH * halfTrack);
    const rlY = isBoat
      ? WATER_SURFACE_Y
      : groundHeightAt(car.x - sinH * halfWB + cosH * halfTrack, car.z - cosH * halfWB - sinH * halfTrack);
    const rrY = isBoat
      ? WATER_SURFACE_Y
      : groundHeightAt(car.x - sinH * halfWB - cosH * halfTrack, car.z - cosH * halfWB + sinH * halfTrack);

    this.wheelContact = [
      Math.abs(flY - newTerrainY) < 0.45,
      Math.abs(frY - newTerrainY) < 0.45,
      Math.abs(rlY - newTerrainY) < 0.45,
      Math.abs(rrY - newTerrainY) < 0.45,
    ];

    const terrainBumpRate = (newTerrainY - prevTerrainY) / Math.max(0.001, dt);
    const springForce =
      -profile.suspensionStiffness * upgSusp * this.suspensionCompression -
      profile.suspensionDamping * this.suspensionVelocity +
      terrainBumpRate * 0.45;
    this.suspensionVelocity += springForce * dt;
    this.suspensionCompression = Math.max(
      -0.22,
      Math.min(0.22, this.suspensionCompression + this.suspensionVelocity * dt)
    );

    const terrainPitch = Math.atan2((flY + frY) * 0.5 - (rlY + rrY) * 0.5, halfWB * 2);
    const terrainRoll = Math.atan2((flY + rlY) * 0.5 - (frY + rrY) * 0.5, halfTrack * 2);

    const targetPitch = -forwardInput * profile.pitchSensitivity + terrainPitch;
    const targetRoll =
      steerInput * (car.speed / Math.max(10, maxForwardSpeed)) * profile.rollSensitivity +
      terrainRoll;

    const dampAlpha = 1 - Math.exp(-10 * dt);
    this.pitchRad += (targetPitch - this.pitchRad) * dampAlpha;
    this.rollRad += (targetRoll - this.rollRad) * dampAlpha;

    car.wheelRotation += car.speed * dt * 2.6;

    return {
      collided: anyVehicleCollision,
      impactSpeedMs,
      effectiveGrip,
      pitchRad: this.pitchRad,
      rollRad: this.rollRad,
      suspensionCompression: this.suspensionCompression,
      wheelContact: this.wheelContact,
    };
  }
}

/**
 * PhysicsManager — Fixed-timestep (60 Hz) rigid-body & joint-constraint physics coordinator
 * with rendering interpolation, movable crates, floating buoys, and hinged doors.
 */
export class PhysicsManager {
  public readonly fixedTimestep = 1 / 60;
  private accumulator = 0;
  public interpolationAlpha = 0;
  public lastStepExecutionMs = 0.25;
  public collisionCount = 0;

  public surfaceManager = new SurfacePhysicsManager();
  public waterManager = new WaterPhysicsManager();
  public characterController = new CharacterPhysicsController();
  public vehicleController = new VehiclePhysicsManager();

  public bodies: RigidBody3D[] = [];
  public hingeDoors: HingeDoorConstraint[] = [];

  constructor() {
    this.seedWorldPhysicalProps();
  }

  public seedWorldPhysicalProps() {
    this.bodies = [
      // Movable wooden shipping crates near Marina Pier & Apex Showroom
      {
        id: 'crate_marina_01',
        type: 'dynamic',
        massKg: 45,
        volumeM3: 0.75,
        radius: 0.55,
        height: 0.9,
        friction: 0.65,
        restitution: 0.2,
        position: { x: 46, y: 0.45, z: -6 },
        prevPosition: { x: 46, y: 0.45, z: -6 },
        velocity: { x: 0, y: 0, z: 0 },
        angularVelocityY: 0,
        rotationY: 0.2,
        forceAccum: { x: 0, y: 0, z: 0 },
        grounded: true,
        inWater: false,
      },
      {
        id: 'crate_showroom_02',
        type: 'dynamic',
        massKg: 50,
        volumeM3: 0.8,
        radius: 0.55,
        height: 0.9,
        friction: 0.65,
        restitution: 0.2,
        position: { x: 11.5, y: 0.45, z: -14 },
        prevPosition: { x: 11.5, y: 0.45, z: -14 },
        velocity: { x: 0, y: 0, z: 0 },
        angularVelocityY: 0,
        rotationY: -0.35,
        forceAccum: { x: 0, y: 0, z: 0 },
        grounded: true,
        inWater: false,
      },
      // Floating ocean buoys in Vice Bay Marina Water (density = 350 kg/m³ < 1000 kg/m³ -> floats!)
      {
        id: 'buoy_marina_north',
        type: 'dynamic',
        massKg: 140,
        volumeM3: 0.4,
        radius: 0.5,
        height: 1.0,
        friction: 0.2,
        restitution: 0.3,
        position: { x: 74, y: -0.32, z: -14 },
        prevPosition: { x: 74, y: -0.32, z: -14 },
        velocity: { x: 0, y: 0, z: 0 },
        angularVelocityY: 0,
        rotationY: 0,
        forceAccum: { x: 0, y: 0, z: 0 },
        grounded: false,
        inWater: true,
      },
      {
        id: 'buoy_marina_south',
        type: 'dynamic',
        massKg: 140,
        volumeM3: 0.4,
        radius: 0.5,
        height: 1.0,
        friction: 0.2,
        restitution: 0.3,
        position: { x: 76, y: -0.32, z: 14 },
        prevPosition: { x: 76, y: -0.32, z: 14 },
        velocity: { x: 0, y: 0, z: 0 },
        angularVelocityY: 0,
        rotationY: 0,
        forceAccum: { x: 0, y: 0, z: 0 },
        grounded: false,
        inWater: true,
      },
    ];

    // Hinged entrance doors at enterable buildings
    this.hingeDoors = [
      {
        id: 'door_apex_showroom',
        pivotX: 14.0,
        pivotZ: -22.2,
        width: 2.2,
        restAngleRad: 0,
        minAngleRad: -Math.PI * 0.55,
        maxAngleRad: Math.PI * 0.55,
        angleRad: 0,
        angularVelocity: 0,
        stiffness: 18,
        damping: 5.5,
      },
      {
        id: 'door_coral_galleria',
        pivotX: -40.0,
        pivotZ: 17.8,
        width: 2.2,
        restAngleRad: 0,
        minAngleRad: -Math.PI * 0.55,
        maxAngleRad: Math.PI * 0.55,
        angleRad: 0,
        angularVelocity: 0,
        stiffness: 18,
        damping: 5.5,
      },
      {
        id: 'door_veridian_lofts',
        pivotX: -40.0,
        pivotZ: -22.2,
        width: 2.2,
        restAngleRad: 0,
        minAngleRad: -Math.PI * 0.55,
        maxAngleRad: Math.PI * 0.55,
        angleRad: 0,
        angularVelocity: 0,
        stiffness: 18,
        damping: 5.5,
      },
    ];
  }

  public applyImpulse(body: RigidBody3D, impulse: Vector3Tuple) {
    if (body.type !== 'dynamic' || body.massKg <= 0) return;
    body.velocity.x += impulse.x / body.massKg;
    body.velocity.y += impulse.y / body.massKg;
    body.velocity.z += impulse.z / body.massKg;
  }

  public applyForce(body: RigidBody3D, force: Vector3Tuple) {
    if (body.type !== 'dynamic') return;
    body.forceAccum.x += force.x;
    body.forceAccum.y += force.y;
    body.forceAccum.z += force.z;
  }

  public stepHingeDoor(
    door: HingeDoorConstraint,
    actorX: number,
    actorZ: number,
    dt: number
  ): number {
    const dist = Math.hypot(actorX - door.pivotX, actorZ - door.pivotZ);
    if (dist < door.width + 0.85) {
      const pushDir = actorX >= door.pivotX ? 1 : -1;
      door.angularVelocity += pushDir * 8.5 * dt;
    }

    const springTorque =
      -door.stiffness * (door.angleRad - door.restAngleRad) -
      door.damping * door.angularVelocity;
    door.angularVelocity += springTorque * dt;
    door.angleRad += door.angularVelocity * dt;

    if (door.angleRad < door.minAngleRad) {
      door.angleRad = door.minAngleRad;
      door.angularVelocity = 0;
    } else if (door.angleRad > door.maxAngleRad) {
      door.angleRad = door.maxAngleRad;
      door.angularVelocity = 0;
    }
    return door.angleRad;
  }

  public stepRigidBody(body: RigidBody3D, dt: number, waterWaveOffset = 0) {
    if (body.type === 'static') return;

    body.prevPosition.x = body.position.x;
    body.prevPosition.y = body.position.y;
    body.prevPosition.z = body.position.z;

    const inWater = this.waterManager.isWaterAt(body.position.x, body.position.z);
    body.inWater = inWater;

    const ax = body.forceAccum.x / Math.max(0.1, body.massKg);
    const az = body.forceAccum.z / Math.max(0.1, body.massKg);
    let ay = body.forceAccum.y / Math.max(0.1, body.massKg) - GRAVITY_ACCEL;

    if (inWater) {
      const bRes = this.waterManager.computeBuoyancy(
        body.position.y,
        body.height,
        body.volumeM3,
        body.massKg,
        body.velocity.y,
        WATER_SURFACE_Y + waterWaveOffset
      );
      ay = bRes.netVerticalAccel;
    }

    body.velocity.x += ax * dt;
    body.velocity.y += ay * dt;
    body.velocity.z += az * dt;

    // Horizontal friction damping
    const damp = Math.exp(-(inWater ? 2.5 : body.friction * 5.0) * dt);
    body.velocity.x *= damp;
    body.velocity.z *= damp;

    body.position.x += body.velocity.x * dt;
    body.position.y += body.velocity.y * dt;
    body.position.z += body.velocity.z * dt;
    body.rotationY += body.angularVelocityY * dt;
    body.angularVelocityY *= damp;

    const floorY = groundHeightAt(body.position.x, body.position.z) + body.height * 0.5;
    if (!inWater && body.position.y <= floorY) {
      body.position.y = floorY;
      if (body.velocity.y < 0) {
        body.velocity.y = -body.velocity.y * body.restitution;
        if (Math.abs(body.velocity.y) < 0.15) body.velocity.y = 0;
      }
      body.grounded = true;
    } else if (inWater && body.position.y <= -1.4) {
      // Seabed floor for heavy sinking objects
      body.position.y = -1.4;
      body.velocity.y = 0;
      body.grounded = true;
    } else {
      body.grounded = false;
    }

    body.forceAccum.x = 0;
    body.forceAccum.y = 0;
    body.forceAccum.z = 0;
  }

  public stepWorldPhysics(
    dt: number,
    actorX: number,
    actorZ: number,
    actorVx: number,
    actorVz: number,
    elapsed: number
  ) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    this.accumulator = Math.min(0.12, this.accumulator + dt);
    let collisions = 0;
    const waveOffset = Math.sin(elapsed * 1.5) * 0.05;

    while (this.accumulator >= this.fixedTimestep) {
      for (const body of this.bodies) {
        // Player/vehicle collision impulse with dynamic crates
        const dx = body.position.x - actorX;
        const dz = body.position.z - actorZ;
        const dist = Math.hypot(dx, dz);
        const minSep = body.radius + 0.65;
        if (dist > 0.001 && dist < minSep) {
          collisions++;
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minSep - dist;
          body.position.x += nx * overlap;
          body.position.z += nz * overlap;
          this.applyImpulse(body, {
            x: (nx * 95 + actorVx * 18),
            y: 12,
            z: (nz * 95 + actorVz * 18),
          });
        }
        this.stepRigidBody(body, this.fixedTimestep, waveOffset);
      }

      for (const door of this.hingeDoors) {
        this.stepHingeDoor(door, actorX, actorZ, this.fixedTimestep);
      }

      this.accumulator -= this.fixedTimestep;
    }

    this.interpolationAlpha = this.accumulator / this.fixedTimestep;
    this.collisionCount = collisions;
    const t1 = typeof performance !== 'undefined' ? performance.now() : 0;
    this.lastStepExecutionMs = Math.max(0.05, Number((t1 - t0).toFixed(2)));
  }

  public getDebugTelemetry(params: {
    actorX: number;
    actorY: number;
    actorZ: number;
    inVehicle: boolean;
    carSpeed: number;
    carHeading: number;
    grounded: boolean;
    weather: WeatherState;
    season: SeasonState;
  }): PhysicsDebugTelemetry {
    const surface = this.surfaceManager.getSurfaceAt(
      params.actorX,
      params.actorZ,
      params.weather,
      params.season
    );
    const inWater = this.waterManager.isWaterAt(params.actorX, params.actorZ);
    const buoyancy = inWater
      ? this.waterManager.computeBuoyancy(params.actorY, 1.75, 0.085, 74, 0)
      : { buoyancyForceN: 0 };

    const vx = params.inVehicle
      ? Math.sin(params.carHeading) * params.carSpeed
      : this.characterController.velocity.x;
    const vz = params.inVehicle
      ? Math.cos(params.carHeading) * params.carSpeed
      : this.characterController.velocity.z;
    const vy = params.inVehicle ? 0 : this.characterController.velocity.y;

    return {
      activeBodyCount: this.bodies.length + this.hingeDoors.length + 3,
      collisionCount: this.collisionCount,
      fixedTimestepMs: Number((this.fixedTimestep * 1000).toFixed(2)),
      stepExecutionMs: this.lastStepExecutionMs,
      interpolationAlpha: Number(this.interpolationAlpha.toFixed(2)),
      surfaceType: surface.type,
      surfaceGrip: Number(surface.grip.toFixed(2)),
      rollingResistance: Number(surface.rollingResistance.toFixed(3)),
      groundContact: params.grounded,
      isSwimming: inWater && !params.inVehicle,
      buoyancyForceN: Math.round(buoyancy.buoyancyForceN),
      slopeAngleDeg: Number(getTerrainSlopeDeg(params.actorX, params.actorZ).toFixed(1)),
      linearVelocity: {
        x: Number(vx.toFixed(2)),
        y: Number(vy.toFixed(2)),
        z: Number(vz.toFixed(2)),
      },
      suspensionCompression: Number(this.vehicleController.suspensionCompression.toFixed(3)),
      suspensionPitchDeg: Number(((this.vehicleController.pitchRad * 180) / Math.PI).toFixed(1)),
      suspensionRollDeg: Number(((this.vehicleController.rollRad * 180) / Math.PI).toFixed(1)),
      wheelContact: this.vehicleController.wheelContact,
    };
  }
}

export const globalPhysicsManager = new PhysicsManager();
