import {
  ISLAND_WORLD_BOUNDS,
  isPointOnIslandLand,
  sampleBiomeAndHeight,
  sampleWaterBodyAt,
} from '../world/islandGeography';
import { WeatherState } from '../../types/game';
import { soundEngine } from '../audio/soundEngine';
import {
  AnimalBehaviorCode,
  AnimalSpeciesDefinition,
} from './AnimalSpeciesCatalog';

export interface SimpleObstacle2D {
  x: number;
  z: number;
  radius: number;
}

export interface PerceptionInput {
  species: AnimalSpeciesDefinition;
  animalX: number;
  animalZ: number;
  heading: number;
  playerX: number;
  playerZ: number;
  playerSpeedMps: number;
  isDrivingRoadVehicle: boolean;
  isDrivingWatercraft: boolean;
  weather: WeatherState;
  seed: number;
}

export type AnimalPerceptionReaction =
  | 'flee'
  | 'curious'
  | 'friendly'
  | 'dive'
  | 'takeoff'
  | 'shelter'
  | 'none';

export interface PerceptionOutcome {
  reaction: AnimalPerceptionReaction;
  desiredBehavior: AnimalBehaviorCode | null;
  steerDirX: number;
  steerDirZ: number;
  urgency: number; // 0..1
}

export interface GroupMemberSample {
  x: number;
  z: number;
  herdId: number;
}

export interface LandStepParams {
  species: AnimalSpeciesDefinition;
  posX: number;
  posZ: number;
  anchorX: number;
  anchorZ: number;
  dirX: number;
  dirZ: number;
  speedMps: number;
  dt: number;
  maxTerritoryRadiusM?: number;
  obstacles?: readonly SimpleObstacle2D[];
  isViceBayRestricted?: boolean;
}

export interface LandStepResult {
  x: number;
  z: number;
  groundY: number;
  slopeDeg: number;
  blockedByBoundary: boolean;
}

export interface FlightStepParams {
  species: AnimalSpeciesDefinition;
  posX: number;
  posZ: number;
  currentAltOffset: number;
  behavior: AnimalBehaviorCode;
  dirX: number;
  dirZ: number;
  speedMps: number;
  dt: number;
  weather: WeatherState;
  windAngleRad: number;
  seed: number;
  isViceBayRestricted?: boolean;
}

export interface FlightStepResult {
  x: number;
  z: number;
  y: number;
  altOffset: number;
  bankAngleRad: number;
}

export interface MarineStepParams {
  species: AnimalSpeciesDefinition;
  posX: number;
  posZ: number;
  currentDepthOffset: number;
  behavior: AnimalBehaviorCode;
  dirX: number;
  dirZ: number;
  speedMps: number;
  dt: number;
  elapsedSec: number;
  seed: number;
}

export interface MarineStepResult {
  x: number;
  z: number;
  y: number;
  depthOffset: number;
  headingOverride: number | null;
  effectiveBehavior: AnimalBehaviorCode;
  crossedShoreline: boolean;
}

export const MAX_LAND_SLOPE_DEG = 38;
export const MAX_GOAT_SLOPE_DEG = 56;

const isInsideViceBayCore = (x: number, z: number): boolean =>
  x >= -135 && x <= 75 && z >= -185 && z <= 195;

export function computeTerrainSlopeDeg(x: number, z: number): number {
  const step = 1.5;
  const hL = sampleBiomeAndHeight(x - step, z).height;
  const hR = sampleBiomeAndHeight(x + step, z).height;
  const hD = sampleBiomeAndHeight(x, z - step).height;
  const hU = sampleBiomeAndHeight(x, z + step).height;
  const dx = (hR - hL) / (step * 2);
  const dz = (hU - hD) / (step * 2);
  return (Math.atan(Math.hypot(dx, dz)) * 180) / Math.PI;
}

/**
 * Evaluates boid cohesion and minimum separation steering for same-group neighbors
 * so herds, flocks, and schools stay cohesive without stacking on identical coordinates.
 */
export function computeGroupSteeringDelta(
  selfX: number,
  selfZ: number,
  selfHerdId: number,
  neighbors: readonly GroupMemberSample[],
  minSpacingM = 2.2
): { steerX: number; steerZ: number; neighborCount: number } {
  let sepX = 0;
  let sepZ = 0;
  let cohX = 0;
  let cohZ = 0;
  let count = 0;

  for (let i = 0; i < neighbors.length; i++) {
    const n = neighbors[i];
    if (n.herdId !== selfHerdId) continue;
    const dx = selfX - n.x;
    const dz = selfZ - n.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < 1e-4 || distSq > 900) continue;

    const dist = Math.sqrt(distSq);
    count++;
    cohX += n.x;
    cohZ += n.z;

    if (dist < minSpacingM) {
      const push = (minSpacingM - dist) / minSpacingM;
      sepX += (dx / dist) * push * 1.8;
      sepZ += (dz / dist) * push * 1.8;
    }
  }

  if (count === 0) {
    return { steerX: 0, steerZ: 0, neighborCount: 0 };
  }

  const centerDx = cohX / count - selfX;
  const centerDz = cohZ / count - selfZ;
  const centerLen = Math.hypot(centerDx, centerDz);
  const pullX = centerLen > minSpacingM * 3 ? (centerDx / centerLen) * 0.35 : 0;
  const pullZ = centerLen > minSpacingM * 3 ? (centerDz / centerLen) * 0.35 : 0;

  return {
    steerX: sepX + pullX,
    steerZ: sepZ + pullZ,
    neighborCount: count,
  };
}

/**
 * Computes sensory perception (sight/sound distance, vehicle noise, boat wakes, severe rain)
 * and maps it to non-violent natural animal responses.
 */
export function evaluateAnimalPerception(input: PerceptionInput): PerceptionOutcome {
  const {
    species,
    animalX,
    animalZ,
    playerX,
    playerZ,
    playerSpeedMps,
    isDrivingRoadVehicle,
    isDrivingWatercraft,
    weather,
    seed,
  } = input;

  const dx = animalX - playerX;
  const dz = animalZ - playerZ;
  const distSq = dx * dx + dz * dz;
  const dist = Math.sqrt(distSq);

  const isStormy = weather === 'heavy_rain' || weather === 'storm';
  const vehicleFactor = isDrivingRoadVehicle ? 1.55 : playerSpeedMps > 5.0 ? 1.25 : 1.0;
  const effectiveRange = species.awarenessRangeM * vehicleFactor;

  // Domestic companions greet calmly unless struck by fast traffic
  if (species.isDomesticFriendly) {
    if (isDrivingRoadVehicle && playerSpeedMps > 6.5 && dist < 11 && dist > 0.1) {
      return {
        reaction: 'flee',
        desiredBehavior: 3,
        steerDirX: dx / dist,
        steerDirZ: dz / dist,
        urgency: 0.85,
      };
    }
    if (dist <= 7.5 && dist > 2.2 && !isDrivingRoadVehicle) {
      return {
        reaction: 'friendly',
        desiredBehavior: 0,
        steerDirX: -dx / dist,
        steerDirZ: -dz / dist,
        urgency: 0.25,
      };
    }
    return { reaction: 'none', desiredBehavior: null, steerDirX: 0, steerDirZ: 0, urgency: 0 };
  }

  // Marine curious bow-riding dolphins when player operates a boat nearby
  if (species.id === 'dolphin' && isDrivingWatercraft && dist <= 34 && dist > 3.5) {
    return {
      reaction: 'curious',
      desiredBehavior: (seed & 1) === 0 ? 12 : 8,
      steerDirX: -dx / dist,
      steerDirZ: -dz / dist,
      urgency: 0.45,
    };
  }

  // Wildlife reacting within sensory range
  if (dist < effectiveRange && dist > 0.08) {
    const awayX = dx / dist;
    const awayZ = dz / dist;
    const urgency = Math.max(0.2, Math.min(1, 1 - dist / Math.max(1, effectiveRange)));

    if (species.locomotion === 'avian' && species.id !== 'chicken' && species.id !== 'peacock') {
      return {
        reaction: 'takeoff',
        desiredBehavior: 6,
        steerDirX: awayX,
        steerDirZ: awayZ,
        urgency,
      };
    }

    if (species.reactionStyle === 'dive' || species.locomotion === 'aquatic') {
      return {
        reaction: 'dive',
        desiredBehavior: 11,
        steerDirX: awayX,
        steerDirZ: awayZ,
        urgency,
      };
    }

    return {
      reaction: 'flee',
      desiredBehavior: 3,
      steerDirX: awayX,
      steerDirZ: awayZ,
      urgency,
    };
  }

  // Rain/Storm behavior adjustments: amphibians emerge, most wild birds/mammals shelter
  if (isStormy) {
    if (species.scientificGroup === 'amphibian') {
      return {
        reaction: 'none',
        desiredBehavior: 10,
        steerDirX: 0,
        steerDirZ: 0,
        urgency: 0.15,
      };
    }
    if (species.locomotion === 'avian' || (seed & 1) === 0) {
      return {
        reaction: 'shelter',
        desiredBehavior: 5,
        steerDirX: 0,
        steerDirZ: 0,
        urgency: 0.3,
      };
    }
  }

  return { reaction: 'none', desiredBehavior: null, steerDirX: 0, steerDirZ: 0, urgency: 0 };
}

/**
 * Steps a ground-dwelling animal (mammal, flightless ground bird, reptile) across island terrain
 * while enforcing dry-land bounds, water keep-out, slope thresholds, and obstacle avoidance.
 */
export function stepLandAnimalPosition(params: LandStepParams): LandStepResult {
  const {
    species,
    posX,
    posZ,
    anchorX,
    anchorZ,
    dirX,
    dirZ,
    speedMps,
    dt,
    maxTerritoryRadiusM = 95,
    obstacles,
    isViceBayRestricted = false,
  } = params;

  const stepDist = Math.max(0, speedMps * dt);
  let nextX = posX + dirX * stepDist;
  let nextZ = posZ + dirZ * stepDist;
  let blocked = false;

  if (obstacles && obstacles.length > 0) {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const ox = nextX - obs.x;
      const oz = nextZ - obs.z;
      const minDist = obs.radius + species.baseScale * 0.65;
      const dSq = ox * ox + oz * oz;
      if (dSq < minDist * minDist && dSq > 1e-5) {
        const d = Math.sqrt(dSq);
        nextX = obs.x + (ox / d) * minDist;
        nextZ = obs.z + (oz / d) * minDist;
      }
    }
  }

  const distFromAnchor = Math.hypot(nextX - anchorX, nextZ - anchorZ);
  const sample = sampleBiomeAndHeight(nextX, nextZ);
  const water = sampleWaterBodyAt(nextX, nextZ);
  const slopeDeg = computeTerrainSlopeDeg(nextX, nextZ);
  const maxSlope = species.id === 'goat' ? MAX_GOAT_SLOPE_DEG : MAX_LAND_SLOPE_DEG;

  const invalidLand =
    !isPointOnIslandLand(nextX, nextZ) ||
    water.inWater ||
    sample.biome === 'ocean' ||
    slopeDeg > maxSlope ||
    distFromAnchor > maxTerritoryRadiusM ||
    (isViceBayRestricted && isInsideViceBayCore(nextX, nextZ));

  if (invalidLand) {
    blocked = true;
    const origSample = sampleBiomeAndHeight(posX, posZ);
    return {
      x: posX,
      z: posZ,
      groundY: origSample.onRoad ? origSample.height + 0.16 : origSample.height,
      slopeDeg: computeTerrainSlopeDeg(posX, posZ),
      blockedByBoundary: true,
    };
  }

  return {
    x: nextX,
    z: nextZ,
    groundY: sample.onRoad ? sample.height + 0.16 : sample.height,
    slopeDeg,
    blockedByBoundary: blocked,
  };
}

/**
 * Steps flying birds with smooth takeoff climbing, wind-adjusted cruise flight, bank angle,
 * minimum terrain clearance, and gentle landing/perching transitions.
 */
export function stepFlyingBirdPosition(params: FlightStepParams): FlightStepResult {
  const {
    species,
    posX,
    posZ,
    currentAltOffset,
    behavior,
    dirX,
    dirZ,
    speedMps,
    dt,
    weather,
    windAngleRad,
    seed,
    isViceBayRestricted = false,
  } = params;

  const isAirborne = behavior === 6 || behavior === 12;
  const cruiseAlt =
    species.id === 'eagle' || species.id === 'hawk'
      ? 18 + (seed % 14)
      : species.id === 'seagull'
      ? 9 + (seed % 9)
      : 6 + (seed % 6);

  const windPush = weather === 'storm' ? 1.8 : weather === 'heavy_rain' ? 1.1 : 0.35;
  const vx = dirX * speedMps + (isAirborne ? Math.cos(windAngleRad) * windPush : 0);
  const vz = dirZ * speedMps + (isAirborne ? Math.sin(windAngleRad) * windPush : 0);

  let nextX = posX + (isAirborne || behavior === 2 || behavior === 3 ? vx * dt : 0);
  let nextZ = posZ + (isAirborne || behavior === 2 || behavior === 3 ? vz * dt : 0);

  if (isViceBayRestricted && isInsideViceBayCore(nextX, nextZ)) {
    nextX = posX;
    nextZ = posZ;
  }

  const targetAlt = isAirborne ? cruiseAlt : behavior === 7 ? 3.2 + (seed % 4) : 0.04;
  const climbRate = behavior === 3 || behavior === 6 ? 4.2 : 2.6;
  const altDiff = targetAlt - currentAltOffset;
  const nextAltOffset =
    Math.abs(altDiff) < 0.05 ? targetAlt : currentAltOffset + Math.sign(altDiff) * Math.min(Math.abs(altDiff), climbRate * dt);

  const groundSample = sampleBiomeAndHeight(nextX, nextZ);
  const minClearance = Math.max(ISLAND_WORLD_BOUNDS.waterSurfaceY, groundSample.height);
  const finalY = minClearance + Math.max(0.02, nextAltOffset);
  const bankAngleRad = isAirborne ? Math.sin(windAngleRad + seed * 0.1) * 0.22 : 0;

  return {
    x: nextX,
    z: nextZ,
    y: finalY,
    altOffset: nextAltOffset,
    bankAngleRad,
  };
}

/**
 * Steps strict marine species (keeping within ocean/lake depth bounds and reflecting off dry coasts)
 * AND amphibious shoreline species (ducks, geese, herons, seals, sea turtles, crabs, frogs, turtles).
 */
export function stepMarineAndAmphibiousPosition(params: MarineStepParams): MarineStepResult {
  const {
    species,
    posX,
    posZ,
    currentDepthOffset,
    behavior,
    dirX,
    dirZ,
    speedMps,
    dt,
    elapsedSec,
    seed,
  } = params;

  const isStrictMarine = species.waterPreference === 'marine';
  const nextX = posX + dirX * speedMps * dt;
  const nextZ = posZ + dirZ * speedMps * dt;

  const wbNext = sampleWaterBodyAt(nextX, nextZ);
  const bioNext = sampleBiomeAndHeight(nextX, nextZ);
  const inOceanOrLakeNext = wbNext.inWater || bioNext.biome === 'ocean';

  const wbCurr = sampleWaterBodyAt(posX, posZ);
  const bioCurr = sampleBiomeAndHeight(posX, posZ);
  const inOceanOrLakeCurr = wbCurr.inWater || bioCurr.biome === 'ocean';

  if (isStrictMarine && !inOceanOrLakeNext) {
    // Reflect strictly marine species away from dry terrain / coastal banks
    const reflectedHeading = Math.atan2(-dirX, -dirZ);
    const surfY = wbCurr.inWater ? wbCurr.waterSurfaceY : ISLAND_WORLD_BOUNDS.waterSurfaceY;
    return {
      x: posX,
      z: posZ,
      y: surfY + currentDepthOffset,
      depthOffset: currentDepthOffset,
      headingOverride: reflectedHeading,
      effectiveBehavior: behavior,
      crossedShoreline: false,
    };
  }

  // Amphibious animals must stay on coastal beaches, wetlands, or inside water (never deep inland mountains)
  if (!isStrictMarine && !inOceanOrLakeNext) {
    const validShoreBiome =
      bioNext.biome === 'beach' ||
      bioNext.biome === 'wetland' ||
      bioNext.biome === 'river_lake' ||
      bioNext.biome === 'grassland';
    if (!validShoreBiome || bioNext.height > 14) {
      const reflectedHeading = Math.atan2(-dirX, -dirZ);
      return {
        x: posX,
        z: posZ,
        y: bioCurr.height,
        depthOffset: 0,
        headingOverride: reflectedHeading,
        effectiveBehavior: behavior,
        crossedShoreline: false,
      };
    }
  }

  const activeSurfaceY = inOceanOrLakeNext
    ? wbNext.inWater
      ? wbNext.waterSurfaceY
      : ISLAND_WORLD_BOUNDS.waterSurfaceY
    : bioNext.height;

  // Periodic dive/surface rhythm for dolphins & whales
  let effectiveBehavior = behavior;
  if (inOceanOrLakeNext && (species.id === 'dolphin' || species.id === 'whale')) {
    const cycle = (elapsedSec * 0.28 + (seed % 37)) % 12;
    if (behavior !== 11 && cycle < 1.3) {
      effectiveBehavior = 12; // surface breach
    } else if (behavior !== 12 && cycle > 7.5 && cycle < 9.5) {
      effectiveBehavior = 11; // submerge dive
    } else if (behavior !== 11 && behavior !== 12) {
      effectiveBehavior = 8;
    }
  } else if (!isStrictMarine && inOceanOrLakeNext) {
    effectiveBehavior = effectiveBehavior === 11 ? 11 : 8;
  }

  let targetDepth = 0;
  if (inOceanOrLakeNext) {
    if (species.id === 'duck' || species.id === 'goose' || species.id === 'heron') {
      targetDepth = effectiveBehavior === 11 ? -0.35 : -0.02;
    } else if (species.id === 'frog' || species.id === 'turtle' || species.id === 'crab') {
      targetDepth = -0.14;
    } else if (effectiveBehavior === 12) {
      targetDepth = 0.22; // surfacing crest
    } else if (effectiveBehavior === 11) {
      targetDepth = species.id === 'whale' ? -4.2 : -2.2;
    } else {
      targetDepth = species.id === 'whale' ? -1.4 : species.id === 'dolphin' ? -0.55 : -0.42;
    }
  }

  const nextDepth =
    currentDepthOffset + (targetDepth - currentDepthOffset) * Math.min(1, dt * 3.5);
  const crossedShoreline = inOceanOrLakeCurr !== inOceanOrLakeNext;

  return {
    x: nextX,
    z: nextZ,
    y: inOceanOrLakeNext ? activeSurfaceY + nextDepth : bioNext.height,
    depthOffset: inOceanOrLakeNext ? nextDepth : 0,
    headingOverride: null,
    effectiveBehavior,
    crossedShoreline,
  };
}

/**
 * Spatial audio trigger for nearby visible Tier-1 wildlife using distance-attenuated soundEngine.
 */
export function triggerWildlifeSpatialAudio(
  species: AnimalSpeciesDefinition,
  behavior: AnimalBehaviorCode,
  distanceM: number,
  seed: number,
  frameTick: number,
  crossedWaterBoundary = false
): void {
  if (distanceM > 40) return;

  if (crossedWaterBoundary || behavior === 11 || behavior === 12) {
    if (((frameTick + seed) % 90) === 0 || crossedWaterBoundary) {
      soundEngine.playWaterSplash(distanceM, species.id === 'whale' || species.id === 'dolphin');
    }
    return;
  }

  if (behavior === 6 && distanceM < 24 && ((frameTick + seed) % 75) === 0) {
    soundEngine.playWingFlap(distanceM);
    return;
  }

  if ((behavior === 2 || behavior === 3) && species.locomotion === 'quadruped' && distanceM < 20) {
    if (((frameTick + seed) % 36) === 0) {
      const isHoof =
        species.id === 'horse' ||
        species.id === 'deer' ||
        species.id === 'cattle' ||
        species.id === 'goat' ||
        species.id === 'sheep';
      soundEngine.playAnimalStep(isHoof, distanceM);
    }
  }

  // Periodic natural animal vocalizations
  if (((frameTick + seed * 3) % 210) === 0) {
    soundEngine.playAnimalCall(species.audioProfile, distanceM);
  }
}
