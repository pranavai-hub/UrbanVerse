import { BoundingBox2D } from '../../types/game';
import {
  DynamicObstacleCollider,
  getTerrainSlopeDeg,
  groundHeightAt,
  resolveBuildingCollision,
  resolveDynamicObstacleCollisions,
} from '../physics/collision';
import { MAX_WALKABLE_SLOPE_DEG, WATER_SURFACE_Y } from '../physics/PhysicsEngine';

export type VehicleSeatRole = 'driver' | 'passenger';
export type VehicleDoorSide = 'left' | 'right';

export type VehicleTransitionPhase =
  | 'on_foot'
  | 'approaching_door'
  | 'opening_door'
  | 'entering_seat'
  | 'seated_in_vehicle'
  | 'exiting_open_door'
  | 'exiting_to_ground';

export interface VehicleInteractablePose {
  vehicleId: string;
  specId?: string;
  name?: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  physicsDomain?: string;
  seatCount?: number;
  speed?: number;
}

export interface VehicleDoorAnchor {
  role: VehicleSeatRole;
  side: VehicleDoorSide;
  standX: number;
  standY: number;
  standZ: number;
  seatX: number;
  seatY: number;
  seatZ: number;
  faceVehicleYaw: number;
}

export interface VehicleSeatOccupancy {
  vehicleId: string;
  driverId: string | null;
  passengerId: string | null;
}

export interface SafeExitResolution {
  x: number;
  y: number;
  z: number;
  side: VehicleDoorSide;
  fallbackUsed: boolean;
  blockedPrimarySide: boolean;
}

export interface VehicleTransitionStepResult {
  phase: VehicleTransitionPhase;
  isTransitioning: boolean;
  inVehicle: boolean;
  activeVehicleId: string | null;
  seatRole: VehicleSeatRole | null;
  doorSide: VehicleDoorSide;
  doorOpenRatio: number;
  allowOnFootControls: boolean;
  allowDrivingControls: boolean;
  justCompletedEntry: boolean;
  justCompletedExit: boolean;
  entryAnimTimer: number;
  exitAnimTimer: number;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = normalizeAngle(b - a);
  return normalizeAngle(a + diff * t);
}

function localToWorld(
  car: { x: number; y: number; z: number; heading: number },
  localX: number,
  localY: number,
  localZ: number
): { x: number; y: number; z: number } {
  const s = Math.sin(car.heading);
  const c = Math.cos(car.heading);
  return {
    x: car.x + c * localX + s * localZ,
    y: car.y + localY,
    z: car.z - s * localX + c * localZ,
  };
}

/**
 * Computes exact world-space door stand positions and cockpit seat coordinates
 * for driver (+X left-hand drive) and passenger (-X right side) doors.
 */
export function computeVehicleDoorAnchors(
  car: { x: number; y: number; z: number; heading: number; physicsDomain?: string }
): { driver: VehicleDoorAnchor; passenger: VehicleDoorAnchor } {
  const isMoto = car.physicsDomain === 'motorcycle';
  const standLat = isMoto ? 0.96 : 1.56;
  const seatLat = isMoto ? 0 : 0.42;
  const seatYOffset = isMoto ? 0.16 : -0.25;
  const seatForward = isMoto ? -0.14 : -0.18;

  const leftStand = localToWorld(car, standLat, 0, -0.06);
  const driverSeat = localToWorld(car, seatLat, seatYOffset, seatForward);
  const rightStand = localToWorld(car, -standLat, 0, -0.06);
  const passengerSeat = localToWorld(car, -seatLat, seatYOffset, seatForward);

  return {
    driver: {
      role: 'driver',
      side: 'left',
      standX: leftStand.x,
      standY: groundHeightAt(leftStand.x, leftStand.z),
      standZ: leftStand.z,
      seatX: driverSeat.x,
      seatY: driverSeat.y,
      seatZ: driverSeat.z,
      faceVehicleYaw: Math.atan2(driverSeat.x - leftStand.x, driverSeat.z - leftStand.z),
    },
    passenger: {
      role: 'passenger',
      side: 'right',
      standX: rightStand.x,
      standY: groundHeightAt(rightStand.x, rightStand.z),
      standZ: rightStand.z,
      seatX: passengerSeat.x,
      seatY: passengerSeat.y,
      seatZ: passengerSeat.z,
      faceVehicleYaw: Math.atan2(passengerSeat.x - rightStand.x, passengerSeat.z - rightStand.z),
    },
  };
}

/**
 * Shared occupancy registry preventing multiple characters (player or NPCs) from
 * occupying the same driver or passenger seat simultaneously.
 */
export class VehicleSeatOccupancyManager {
  private readonly seats = new Map<string, VehicleSeatOccupancy>();

  public getOccupancy(vehicleId: string): VehicleSeatOccupancy {
    let rec = this.seats.get(vehicleId);
    if (!rec) {
      rec = { vehicleId, driverId: null, passengerId: null };
      this.seats.set(vehicleId, rec);
    }
    return rec;
  }

  public isSeatFree(vehicleId: string, role: VehicleSeatRole, requesterId?: string): boolean {
    const rec = this.getOccupancy(vehicleId);
    const holder = role === 'driver' ? rec.driverId : rec.passengerId;
    return holder === null || (requesterId !== undefined && holder === requesterId);
  }

  public claimSeat(vehicleId: string, occupantId: string, role: VehicleSeatRole): boolean {
    const rec = this.getOccupancy(vehicleId);
    if (role === 'driver') {
      if (rec.driverId !== null && rec.driverId !== occupantId) return false;
      this.releaseOccupant(occupantId);
      rec.driverId = occupantId;
      return true;
    }
    if (rec.passengerId !== null && rec.passengerId !== occupantId) return false;
    this.releaseOccupant(occupantId);
    rec.passengerId = occupantId;
    return true;
  }

  public releaseOccupant(occupantId: string): void {
    for (const rec of this.seats.values()) {
      if (rec.driverId === occupantId) rec.driverId = null;
      if (rec.passengerId === occupantId) rec.passengerId = null;
    }
  }

  public releaseVehicleSeat(vehicleId: string, role: VehicleSeatRole): void {
    const rec = this.seats.get(vehicleId);
    if (!rec) return;
    if (role === 'driver') rec.driverId = null;
    else rec.passengerId = null;
  }

  public snapshotOccupiedCount(): number {
    let count = 0;
    for (const rec of this.seats.values()) {
      if (rec.driverId !== null) count++;
      if (rec.passengerId !== null) count++;
    }
    return count;
  }
}

export function findNearestEnterableVehicle(
  actorX: number,
  actorZ: number,
  vehicles: VehicleInteractablePose[],
  occupancyMgr: VehicleSeatOccupancyManager,
  maxRange = 5.5,
  requesterId = 'player',
  preferredRole: VehicleSeatRole = 'driver'
): {
  vehicle: VehicleInteractablePose;
  distance: number;
  seatRole: VehicleSeatRole;
  doorAnchor: VehicleDoorAnchor;
} | null {
  let best: {
    vehicle: VehicleInteractablePose;
    distance: number;
    seatRole: VehicleSeatRole;
    doorAnchor: VehicleDoorAnchor;
  } | null = null;

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const dist = Math.hypot(actorX - v.x, actorZ - v.z);
    if (dist > maxRange) continue;
    if (Math.abs(v.speed ?? 0) > 8.5) continue;

    const anchors = computeVehicleDoorAnchors(v);
    const hasPassengerSeat = (v.seatCount ?? 2) >= 2 && v.physicsDomain !== 'motorcycle';

    let chosenRole: VehicleSeatRole | null = null;
    if (preferredRole === 'driver') {
      if (occupancyMgr.isSeatFree(v.vehicleId, 'driver', requesterId)) {
        chosenRole = 'driver';
      } else if (
        hasPassengerSeat &&
        occupancyMgr.isSeatFree(v.vehicleId, 'passenger', requesterId)
      ) {
        chosenRole = 'passenger';
      }
    } else {
      if (hasPassengerSeat && occupancyMgr.isSeatFree(v.vehicleId, 'passenger', requesterId)) {
        chosenRole = 'passenger';
      } else if (occupancyMgr.isSeatFree(v.vehicleId, 'driver', requesterId)) {
        chosenRole = 'driver';
      }
    }

    if (!chosenRole) continue;
    if (!best || dist < best.distance) {
      best = {
        vehicle: v,
        distance: dist,
        seatRole: chosenRole,
        doorAnchor: chosenRole === 'driver' ? anchors.driver : anchors.passenger,
      };
    }
  }

  return best;
}

/**
 * Validates candidate vehicle exit positions against buildings, walls, deep water,
 * dynamic vehicles, and steep cliffs, falling back across opposite doors or clearings.
 */
export function resolveSafeVehicleExitPosition(params: {
  car: VehicleInteractablePose;
  seatRole: VehicleSeatRole;
  buildings: BoundingBox2D[];
  dynamicObstacles: DynamicObstacleCollider[];
  allowWaterExit?: boolean;
}): SafeExitResolution {
  const { car, seatRole, buildings, dynamicObstacles, allowWaterExit = false } = params;
  const primarySide: VehicleDoorSide = seatRole === 'driver' ? 'left' : 'right';
  const secondarySide: VehicleDoorSide = primarySide === 'left' ? 'right' : 'left';
  const primarySign = primarySide === 'left' ? 1 : -1;
  const secondarySign = -primarySign;

  const isSpotSafe = (wx: number, wz: number): { safe: boolean; y: number } => {
    const bHit = resolveBuildingCollision(wx, wz, 0.56, buildings, false);
    if (bHit.collided) return { safe: false, y: 0 };

    const dynHit = resolveDynamicObstacleCollisions(wx, wz, 0.52, dynamicObstacles);
    if (dynHit.collided) return { safe: false, y: 0 };

    const gy = groundHeightAt(wx, wz);
    if (!allowWaterExit && gy <= WATER_SURFACE_Y + 0.06) {
      return { safe: false, y: gy };
    }
    const slope = getTerrainSlopeDeg(wx, wz);
    if (slope > MAX_WALKABLE_SLOPE_DEG) {
      return { safe: false, y: gy };
    }
    return { safe: true, y: gy };
  };

  const candidates: Array<{ lx: number; lz: number; side: VehicleDoorSide; fallback: boolean }> = [
    { lx: primarySign * 1.72, lz: -0.06, side: primarySide, fallback: false },
    { lx: primarySign * 2.35, lz: -0.1, side: primarySide, fallback: true },
    { lx: secondarySign * 1.72, lz: -0.06, side: secondarySide, fallback: true },
    { lx: secondarySign * 2.35, lz: -0.1, side: secondarySide, fallback: true },
    { lx: 0, lz: -2.95, side: primarySide, fallback: true },
    { lx: 0, lz: 3.1, side: primarySide, fallback: true },
    { lx: primarySign * 2.8, lz: -1.8, side: primarySide, fallback: true },
    { lx: secondarySign * 2.8, lz: -1.8, side: secondarySide, fallback: true },
  ];

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const w = localToWorld(car, cand.lx, 0, cand.lz);
    const check = isSpotSafe(w.x, w.z);
    if (check.safe) {
      return {
        x: w.x,
        y: check.y,
        z: w.z,
        side: cand.side,
        fallbackUsed: cand.fallback,
        blockedPrimarySide: i > 0,
      };
    }
  }

  // Radial 8-direction sweep at 3.4m
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const wx = car.x + Math.cos(ang) * 3.4;
    const wz = car.z + Math.sin(ang) * 3.4;
    const check = isSpotSafe(wx, wz);
    if (check.safe) {
      return {
        x: wx,
        y: check.y,
        z: wz,
        side: primarySide,
        fallbackUsed: true,
        blockedPrimarySide: true,
      };
    }
  }

  // Absolute fallback: primary stand position nudged clear of walls
  const fallbackWorld = localToWorld(car, primarySign * 2.0, 0, -0.06);
  const pushed = resolveBuildingCollision(fallbackWorld.x, fallbackWorld.z, 0.56, buildings, false);
  return {
    x: pushed.x,
    y: Math.max(WATER_SURFACE_Y + 0.1, groundHeightAt(pushed.x, pushed.z)),
    z: pushed.z,
    side: primarySide,
    fallbackUsed: true,
    blockedPrimarySide: true,
  };
}

/**
 * Non-teleporting state machine managing vehicle approach -> door open -> seat entry ->
 * driving control handover -> safe door-open exit -> ground step-out.
 */
export class VehicleEntryExitController {
  public phase: VehicleTransitionPhase = 'on_foot';
  public activeVehicleId: string | null = null;
  public seatRole: VehicleSeatRole | null = null;
  public doorSide: VehicleDoorSide = 'left';
  public doorOpenRatio = 0;
  public phaseElapsed = 0;

  private startX = 0;
  private startY = 0;
  private startZ = 0;
  private startYaw = 0;
  private exitTarget: SafeExitResolution | null = null;
  private doorCloseTimer = 0;

  public readonly occupancy = new VehicleSeatOccupancyManager();

  public isBusy(): boolean {
    return (
      this.phase === 'approaching_door' ||
      this.phase === 'opening_door' ||
      this.phase === 'entering_seat' ||
      this.phase === 'exiting_open_door' ||
      this.phase === 'exiting_to_ground'
    );
  }

  public beginEntry(params: {
    actor: { x: number; y: number; z: number; heading: number };
    vehicle: VehicleInteractablePose;
    seatRole: VehicleSeatRole;
    occupantId?: string;
  }): boolean {
    if (this.phase !== 'on_foot') return false;
    const occupantId = params.occupantId ?? 'player';
    if (!this.occupancy.claimSeat(params.vehicle.vehicleId, occupantId, params.seatRole)) {
      return false;
    }

    this.phase = 'approaching_door';
    this.activeVehicleId = params.vehicle.vehicleId;
    this.seatRole = params.seatRole;
    this.doorSide = params.seatRole === 'driver' ? 'left' : 'right';
    this.doorOpenRatio = 0;
    this.phaseElapsed = 0;
    this.startX = params.actor.x;
    this.startY = params.actor.y;
    this.startZ = params.actor.z;
    this.startYaw = params.actor.heading;
    this.exitTarget = null;
    this.doorCloseTimer = 0;
    return true;
  }

  public beginExit(params: {
    car: VehicleInteractablePose;
    buildings: BoundingBox2D[];
    dynamicObstacles: DynamicObstacleCollider[];
    allowWaterExit?: boolean;
  }): boolean {
    if (this.phase !== 'seated_in_vehicle' || !this.activeVehicleId) return false;
    const role = this.seatRole ?? 'driver';
    this.exitTarget = resolveSafeVehicleExitPosition({
      car: params.car,
      seatRole: role,
      buildings: params.buildings,
      dynamicObstacles: params.dynamicObstacles,
      allowWaterExit: params.allowWaterExit,
    });
    this.doorSide = this.exitTarget.side;
    this.phase = 'exiting_open_door';
    this.phaseElapsed = 0;
    return true;
  }

  public forceResetOnFoot(occupantId = 'player'): void {
    this.occupancy.releaseOccupant(occupantId);
    this.phase = 'on_foot';
    this.activeVehicleId = null;
    this.seatRole = null;
    this.doorOpenRatio = 0;
    this.phaseElapsed = 0;
    this.exitTarget = null;
    this.doorCloseTimer = 0;
  }

  public forceSnapSeated(
    vehicleId: string,
    role: VehicleSeatRole = 'driver',
    occupantId = 'player'
  ): void {
    this.occupancy.claimSeat(vehicleId, occupantId, role);
    this.phase = 'seated_in_vehicle';
    this.activeVehicleId = vehicleId;
    this.seatRole = role;
    this.doorSide = role === 'driver' ? 'left' : 'right';
    this.doorOpenRatio = 0;
    this.phaseElapsed = 0;
    this.exitTarget = null;
    this.doorCloseTimer = 0;
  }

  public step(params: {
    dt: number;
    actor: { x: number; y: number; z: number; vy: number; heading: number; grounded: boolean };
    car: VehicleInteractablePose;
    occupantId?: string;
  }): VehicleTransitionStepResult {
    const { dt: rawDt, actor, car, occupantId = 'player' } = params;
    const dt = Math.max(0.0001, Math.min(rawDt, 0.14));
    const anchors = computeVehicleDoorAnchors(car);
    const activeAnchor = this.seatRole === 'passenger' ? anchors.passenger : anchors.driver;

    let justCompletedEntry = false;
    let justCompletedExit = false;
    let entryAnimTimer = 0;
    let exitAnimTimer = 0;

    if (this.phase === 'approaching_door') {
      const dist = Math.hypot(activeAnchor.standX - this.startX, activeAnchor.standZ - this.startZ);
      const approachDuration = Math.max(0.18, Math.min(0.48, dist / 6.2));
      this.phaseElapsed += dt;
      const t = Math.min(1, this.phaseElapsed / approachDuration);
      const smooth = t * t * (3 - 2 * t);

      actor.x = this.startX + (activeAnchor.standX - this.startX) * smooth;
      actor.z = this.startZ + (activeAnchor.standZ - this.startZ) * smooth;
      actor.y = groundHeightAt(actor.x, actor.z);
      actor.vy = 0;
      actor.grounded = true;
      actor.heading = lerpAngle(this.startYaw, activeAnchor.faceVehicleYaw, smooth);
      this.doorOpenRatio = 0;

      if (t >= 1) {
        this.phase = 'opening_door';
        this.phaseElapsed = 0;
        this.startX = activeAnchor.standX;
        this.startY = actor.y;
        this.startZ = activeAnchor.standZ;
        this.startYaw = activeAnchor.faceVehicleYaw;
      }
    } else if (this.phase === 'opening_door') {
      const openDuration = 0.2;
      this.phaseElapsed += dt;
      const t = Math.min(1, this.phaseElapsed / openDuration);
      this.doorOpenRatio = t;
      actor.x = activeAnchor.standX;
      actor.z = activeAnchor.standZ;
      actor.y = groundHeightAt(actor.x, actor.z);
      actor.heading = activeAnchor.faceVehicleYaw;
      entryAnimTimer = 0.45 * (1 - t * 0.25);

      if (t >= 1) {
        this.phase = 'entering_seat';
        this.phaseElapsed = 0;
        this.startX = actor.x;
        this.startY = actor.y;
        this.startZ = actor.z;
        this.startYaw = actor.heading;
      }
    } else if (this.phase === 'entering_seat') {
      const enterDuration = 0.34;
      this.phaseElapsed += dt;
      const t = Math.min(1, this.phaseElapsed / enterDuration);
      const smooth = t * t * (3 - 2 * t);

      actor.x = this.startX + (activeAnchor.seatX - this.startX) * smooth;
      actor.y = this.startY + (activeAnchor.seatY - this.startY) * smooth;
      actor.z = this.startZ + (activeAnchor.seatZ - this.startZ) * smooth;
      actor.vy = 0;
      actor.heading = lerpAngle(this.startYaw, car.heading, smooth);
      this.doorOpenRatio = 1.0 - t * 0.25;
      entryAnimTimer = Math.max(0.05, enterDuration - this.phaseElapsed);

      if (t >= 1) {
        this.phase = 'seated_in_vehicle';
        this.phaseElapsed = 0;
        this.doorCloseTimer = 0.24;
        justCompletedEntry = true;
      }
    } else if (this.phase === 'seated_in_vehicle') {
      if (this.doorCloseTimer > 0) {
        this.doorCloseTimer = Math.max(0, this.doorCloseTimer - dt);
        this.doorOpenRatio = (this.doorCloseTimer / 0.24) * 0.75;
      } else {
        this.doorOpenRatio = 0;
      }
      actor.x = activeAnchor.seatX;
      actor.y = activeAnchor.seatY;
      actor.z = activeAnchor.seatZ;
      actor.vy = 0;
      actor.heading = car.heading;
    } else if (this.phase === 'exiting_open_door') {
      const openDuration = 0.2;
      this.phaseElapsed += dt;
      const t = Math.min(1, this.phaseElapsed / openDuration);
      this.doorOpenRatio = t;
      actor.x = activeAnchor.seatX;
      actor.y = activeAnchor.seatY;
      actor.z = activeAnchor.seatZ;
      actor.heading = car.heading;
      exitAnimTimer = 0.5;

      if (t >= 1) {
        this.phase = 'exiting_to_ground';
        this.phaseElapsed = 0;
        this.startX = activeAnchor.seatX;
        this.startY = activeAnchor.seatY;
        this.startZ = activeAnchor.seatZ;
        this.startYaw = car.heading;
      }
    } else if (this.phase === 'exiting_to_ground') {
      const stepOutDuration = 0.34;
      this.phaseElapsed += dt;
      const t = Math.min(1, this.phaseElapsed / stepOutDuration);
      const smooth = t * t * (3 - 2 * t);
      const dest = this.exitTarget ?? {
        x: activeAnchor.standX,
        y: activeAnchor.standY,
        z: activeAnchor.standZ,
        side: this.doorSide,
        fallbackUsed: false,
        blockedPrimarySide: false,
      };
      const outHeading = Math.atan2(dest.x - car.x, dest.z - car.z);

      actor.x = this.startX + (dest.x - this.startX) * smooth;
      actor.y = this.startY + (dest.y - this.startY) * smooth;
      actor.z = this.startZ + (dest.z - this.startZ) * smooth;
      actor.vy = 0;
      actor.grounded = true;
      actor.heading = lerpAngle(this.startYaw, outHeading, smooth);
      this.doorOpenRatio = Math.max(0, 1 - t * 0.4);
      exitAnimTimer = Math.max(0.05, stepOutDuration - this.phaseElapsed);

      if (t >= 1) {
        this.occupancy.releaseOccupant(occupantId);
        this.phase = 'on_foot';
        this.activeVehicleId = null;
        this.seatRole = null;
        this.phaseElapsed = 0;
        this.doorCloseTimer = 0.22;
        this.exitTarget = null;
        justCompletedExit = true;
      }
    } else {
      // on_foot: finish closing door smoothly if we just stepped out
      if (this.doorCloseTimer > 0) {
        this.doorCloseTimer = Math.max(0, this.doorCloseTimer - dt);
        this.doorOpenRatio = (this.doorCloseTimer / 0.22) * 0.6;
      } else {
        this.doorOpenRatio = 0;
      }
    }

    const inVehicle =
      this.phase === 'seated_in_vehicle' ||
      this.phase === 'exiting_open_door';

    return {
      phase: this.phase,
      isTransitioning: this.isBusy(),
      inVehicle,
      activeVehicleId: this.activeVehicleId,
      seatRole: this.seatRole,
      doorSide: this.doorSide,
      doorOpenRatio: this.doorOpenRatio,
      allowOnFootControls: this.phase === 'on_foot',
      allowDrivingControls: this.phase === 'seated_in_vehicle' && this.seatRole === 'driver',
      justCompletedEntry,
      justCompletedExit,
      entryAnimTimer,
      exitAnimTimer,
    };
  }
}

export function resolveNpcVehicleSeatPose(
  car: VehicleInteractablePose,
  role: VehicleSeatRole
): { x: number; y: number; z: number; heading: number } {
  const anchors = computeVehicleDoorAnchors(car);
  const a = role === 'driver' ? anchors.driver : anchors.passenger;
  return { x: a.seatX, y: a.seatY, z: a.seatZ, heading: car.heading };
}
