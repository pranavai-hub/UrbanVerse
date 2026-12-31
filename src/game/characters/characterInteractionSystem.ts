import { ViceBayInteractableType } from '../world/viceBayInteractions';
import { BoundingBox2D } from '../../types/game';
import { resolveBuildingCollision } from '../physics/collision';

export interface ClimbableLadderZone {
  id: string;
  label: string;
  x: number;
  z: number;
  bottomY: number;
  topY: number;
  facingYaw: number;
  dismountX: number;
  dismountZ: number;
}

export interface SteppableObstacleSpec {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  topY: number;
}

export interface OutdoorSeatSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  surfaceY: number;
  facingYaw: number;
}

export interface CarryCargoZone {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  dropoffX: number;
  dropoffZ: number;
  dropoffLabel: string;
}

export const ACCESSIBLE_LADDER_ZONES: readonly ClimbableLadderZone[] = [
  {
    id: 'ladder_marina_pier_watch',
    label: 'Marina Pier Harbour Deck Ladder',
    x: 68.5,
    z: -4.2,
    bottomY: 0.35,
    topY: 3.15,
    facingYaw: Math.PI / 2,
    dismountX: 69.8,
    dismountZ: -4.2,
  },
  {
    id: 'ladder_fire_station_tower',
    label: 'Fire Station #1 Drill Tower Ladder',
    x: -41.5,
    z: 66.2,
    bottomY: 0.0,
    topY: 4.2,
    facingYaw: 0,
    dismountX: -41.5,
    dismountZ: 67.4,
  },
  {
    id: 'ladder_port_royale_quay',
    label: 'Port Royale Cargo Crane Access Ladder',
    x: -10214,
    z: 9590,
    bottomY: 0.0,
    topY: 3.6,
    facingYaw: Math.PI,
    dismountX: -10214,
    dismountZ: 9588.6,
  },
];

export const OUTDOOR_SEAT_ZONES: readonly OutdoorSeatSpec[] = [
  {
    id: 'bench_ocean_drive_north',
    label: 'Ocean Drive Promenade Bench',
    x: 11.2,
    z: 10.2,
    surfaceY: 0.0,
    facingYaw: -Math.PI / 2,
  },
  {
    id: 'bench_ocean_drive_west',
    label: 'Ocean Drive Cafe Bench',
    x: -11.2,
    z: 14.0,
    surfaceY: 0.0,
    facingYaw: Math.PI / 2,
  },
  {
    id: 'bench_bayview_park',
    label: 'Bayview Botanical Park Bench',
    x: 20.0,
    z: 16.5,
    surfaceY: 0.0,
    facingYaw: Math.PI,
  },
  {
    id: 'bench_marina_pier',
    label: 'Marina Pier Sunset Bench',
    x: 56.0,
    z: 2.8,
    surfaceY: 0.35,
    facingYaw: Math.PI,
  },
];

export const CARRY_PICKUP_ZONES: readonly CarryCargoZone[] = [
  {
    id: 'cargo_marina_supply',
    label: 'Harbour Telemetry Crate',
    x: 49.0,
    y: 0.14,
    z: -5.5,
    dropoffX: 64.0,
    dropoffZ: 0.5,
    dropoffLabel: 'Marina Pier Telemetry Dropoff',
  },
  {
    id: 'cargo_apex_parts',
    label: 'Apex Motorsport Parts Box',
    x: 11.8,
    y: 0.14,
    z: -15.4,
    dropoffX: 25.5,
    dropoffZ: 84.0,
    dropoffLabel: 'Underground Service Garage Bay',
  },
];

export const MAX_STEP_OVER_HEIGHT_M = 0.62;
export const DEFAULT_INTERACTION_RANGE_M = 2.6;

export function findNearbyLadderZone(
  x: number,
  y: number,
  z: number,
  maxDistM = 1.6
): ClimbableLadderZone | null {
  for (const ladder of ACCESSIBLE_LADDER_ZONES) {
    const d = Math.hypot(x - ladder.x, z - ladder.z);
    if (d <= maxDistM && y >= ladder.bottomY - 0.6 && y <= ladder.topY + 0.8) {
      return ladder;
    }
  }
  return null;
}

export function findNearbyOutdoorSeat(
  x: number,
  y: number,
  z: number,
  maxDistM = 2.1
): OutdoorSeatSpec | null {
  let best: OutdoorSeatSpec | null = null;
  let bestDist = maxDistM;
  for (const s of OUTDOOR_SEAT_ZONES) {
    if (Math.abs(y - s.surfaceY) > 1.2) continue;
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function findNearbyCarryZone(
  x: number,
  y: number,
  z: number,
  isCarrying: boolean,
  activeCargoId: string | null,
  maxDistM = 2.6
): { kind: 'pickup' | 'dropoff'; zone: CarryCargoZone } | null {
  if (isCarrying && activeCargoId) {
    const active = CARRY_PICKUP_ZONES.find((c) => c.id === activeCargoId);
    if (active && Math.hypot(x - active.dropoffX, z - active.dropoffZ) <= maxDistM + 0.6) {
      return { kind: 'dropoff', zone: active };
    }
    return null;
  }
  for (const zone of CARRY_PICKUP_ZONES) {
    if (Math.abs(y - zone.y) <= 1.2 && Math.hypot(x - zone.x, z - zone.z) <= maxDistM) {
      return { kind: 'pickup', zone };
    }
  }
  return null;
}

/**
 * Resolves low-obstacle step-over elevation without allowing characters to climb solid walls or buildings.
 */
export function resolveSmallObstacleStepOver(params: {
  x: number;
  y: number;
  z: number;
  baseGroundY: number;
  obstacles: readonly SteppableObstacleSpec[];
  buildings: BoundingBox2D[];
}): { groundY: number; steppedObstacleId: string | null } {
  // Never step over obstacles inside solid building walls
  const bHit = resolveBuildingCollision(params.x, params.z, 0.35, params.buildings, false);
  if (bHit.collided) {
    return { groundY: params.baseGroundY, steppedObstacleId: null };
  }
  for (const obs of params.obstacles) {
    if (
      Math.abs(params.x - obs.x) <= obs.halfW &&
      Math.abs(params.z - obs.z) <= obs.halfD
    ) {
      const rise = obs.topY - params.baseGroundY;
      if (rise > 0 && rise <= MAX_STEP_OVER_HEIGHT_M && params.y >= params.baseGroundY - 0.1) {
        return { groundY: obs.topY, steppedObstacleId: obs.id };
      }
    }
  }
  return { groundY: params.baseGroundY, steppedObstacleId: null };
}

/**
 * Steps active ladder climb vertically along a valid ClimbableLadderZone.
 */
export function stepLadderClimb(params: {
  ladder: ClimbableLadderZone;
  actor: { x: number; y: number; z: number; vy: number; heading: number; grounded: boolean };
  verticalInput: number; // +1 up, -1 down
  dt: number;
}): { stillClimbing: boolean; climbSpeed: number; dismountReason: 'top' | 'bottom' | null } {
  const { ladder, actor, verticalInput, dt } = params;
  const climbSpeed = verticalInput * 2.1;
  actor.x = ladder.x;
  actor.z = ladder.z;
  actor.heading = ladder.facingYaw;
  actor.vy = 0;
  actor.grounded = false;
  actor.y += climbSpeed * dt;

  if (actor.y >= ladder.topY && verticalInput > 0.1) {
    actor.y = ladder.topY;
    actor.x = ladder.dismountX;
    actor.z = ladder.dismountZ;
    actor.grounded = true;
    return { stillClimbing: false, climbSpeed: 0, dismountReason: 'top' };
  }
  if (actor.y <= ladder.bottomY && verticalInput < -0.1) {
    actor.y = ladder.bottomY;
    actor.grounded = true;
    return { stillClimbing: false, climbSpeed: 0, dismountReason: 'bottom' };
  }
  actor.y = Math.max(ladder.bottomY, Math.min(ladder.topY, actor.y));
  return { stillClimbing: true, climbSpeed, dismountReason: null };
}

/**
 * Computes safe stand-up exit coordinates for a seated character so standing up
 * never places them inside adjacent building walls.
 */
export function computeSafeStandUpPosition(
  seatX: number,
  seatY: number,
  seatZ: number,
  facingYaw: number,
  buildings: BoundingBox2D[]
): { x: number; y: number; z: number; heading: number } {
  const stepForward = 0.62;
  const candX = seatX + Math.sin(facingYaw) * stepForward;
  const candZ = seatZ + Math.cos(facingYaw) * stepForward;
  const col = resolveBuildingCollision(candX, candZ, 0.38, buildings, false);
  return {
    x: col.x,
    y: seatY,
    z: col.z,
    heading: facingYaw,
  };
}

/**
 * Maps any interactive world object type to the matching human animation response.
 */
export function resolveObjectInteractionAnimKind(
  objType: ViceBayInteractableType | 'pickup_crate' | 'switch' | 'public_facility'
): 'interact' | 'reach_interact' | 'sit' | 'none' {
  switch (objType) {
    case 'seat':
      return 'sit';
    case 'shop_counter':
    case 'restaurant':
    case 'pickup_crate':
    case 'residence_wardrobe':
      return 'reach_interact';
    case 'door':
    case 'computer':
    case 'bank_atm':
    case 'service_desk':
    case 'court_kiosk':
    case 'hospital_care':
    case 'residence_safe':
    case 'switch':
    case 'public_facility':
      return 'interact';
    default:
      return 'interact';
  }
}

/**
 * Checks whether an interaction target is within valid physical range & elevation.
 */
export function isInteractionTargetInRange(
  actorX: number,
  actorY: number,
  actorZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  maxRangeM = DEFAULT_INTERACTION_RANGE_M
): boolean {
  if (Math.abs(actorY - targetY) > 1.8) return false;
  return Math.hypot(actorX - targetX, actorZ - targetZ) <= maxRangeM;
}

/**
 * Synchronizes mutual facing and talk/listen roles during character-to-character interaction.
 */
export function computeConversationFacingSync(
  speakerPos: { x: number; z: number },
  listenerPos: { x: number; z: number }
): {
  speakerHeading: number;
  listenerHeading: number;
  distanceM: number;
  inConversationRange: boolean;
} {
  const dx = listenerPos.x - speakerPos.x;
  const dz = listenerPos.z - speakerPos.z;
  const distanceM = Math.hypot(dx, dz);
  return {
    speakerHeading: Math.atan2(dx, dz),
    listenerHeading: Math.atan2(-dx, -dz),
    distanceM,
    inConversationRange: distanceM <= 5.5,
  };
}

/**
 * Derives realistic NPC role-appropriate idle/routine actions when an NPC arrives at their schedule spot.
 */
export function resolveNpcRoutineAnimFlags(params: {
  activityLabel: string;
  speedMs: number;
  isTalkingToPlayer: boolean;
  isPlayerSpeakingNearby: boolean;
  isArchitect: boolean;
  hourOfDay: number;
}): {
  isSeated: boolean;
  isTalking: boolean;
  isListening: boolean;
  isLookingAround: boolean;
  usingPhone: boolean;
  isArchitectWorking: boolean;
} {
  const act = params.activityLabel.toLowerCase();
  const stationary = params.speedMs < 0.12;

  if (params.isTalkingToPlayer) {
    return {
      isSeated: false,
      isTalking: true,
      isListening: false,
      isLookingAround: false,
      usingPhone: false,
      isArchitectWorking: false,
    };
  }
  if (params.isPlayerSpeakingNearby && stationary) {
    return {
      isSeated: false,
      isTalking: false,
      isListening: true,
      isLookingAround: false,
      usingPhone: false,
      isArchitectWorking: false,
    };
  }
  if (!stationary) {
    return {
      isSeated: false,
      isTalking: false,
      isListening: false,
      isLookingAround: false,
      usingPhone: false,
      isArchitectWorking: false,
    };
  }

  const isSeated =
    act.includes('breakfast') ||
    act.includes('coffee') ||
    act.includes('dining') ||
    act.includes('dinner') ||
    act.includes('desk') ||
    act.includes('relaxing') ||
    act.includes('editing') ||
    act.includes('trading') ||
    act.includes('reading');

  const isArchitectWorking =
    params.isArchitect && params.hourOfDay >= 9 && params.hourOfDay < 17;

  const usingPhone =
    !isSeated &&
    (act.includes('market') ||
      act.includes('dispatch') ||
      act.includes('transit') ||
      act.includes('checking'));

  const isLookingAround =
    !isSeated &&
    !usingPhone &&
    !isArchitectWorking &&
    (act.includes('patrol') ||
      act.includes('inspecting') ||
      act.includes('lookout') ||
      act.includes('shoot') ||
      act.includes('waiting'));

  return {
    isSeated,
    isTalking: false,
    isListening: false,
    isLookingAround,
    usingPhone,
    isArchitectWorking,
  };
}
