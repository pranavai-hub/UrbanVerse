import * as THREE from 'three';
import { DynamicObstacleCollider, groundHeightAt } from '../physics/collision';

export type CrimeType =
  | 'speeding'
  | 'traffic_collision'
  | 'hit_and_run'
  | 'ramming_police'
  | 'reckless_driving'
  | 'trespassing'
  | 'property_damage';

export type WantedStatus = 'clear' | 'pursuing' | 'searching' | 'evading' | 'busted';

export interface PoliceBlip {
  id: string;
  x: number;
  z: number;
  heading: number;
  pursuing: boolean;
}

export interface WantedTelemetry {
  wantedLevel: number; // 0..5 stars
  wantedStatus: WantedStatus;
  wantedEvadeProgress: number; // 0..1 when searching/evading
  wantedReason: string;
  activePursuitCruisers: number;
  closestCruiserDistance: number;
  sirenActive: boolean;
  bustProgress: number; // 0..1 when police closing in for arrest
  lastKnownX: number;
  lastKnownZ: number;
  blips: PoliceBlip[];
}

export interface BustEvent {
  fine: number;
  reason: string;
  stars: number;
}

export const CRIME_LABELS: Record<CrimeType, string> = {
  speeding: 'SPEEDING',
  traffic_collision: 'TRAFFIC COLLISION',
  hit_and_run: 'HIT & RUN',
  ramming_police: 'POLICE RAM',
  reckless_driving: 'RECKLESS DRIVING',
  trespassing: 'TRESPASSING',
  property_damage: 'PROPERTY DAMAGE',
};

export const CRIME_STAR_BUMP: Record<CrimeType, number> = {
  speeding: 1,
  traffic_collision: 1,
  reckless_driving: 1,
  trespassing: 1,
  property_damage: 1,
  hit_and_run: 2,
  ramming_police: 2,
};

export function computeTargetCruiserCount(wantedLevel: number): number {
  if (wantedLevel <= 0) return 1; // 1 calm patrol unit on Ocean Drive
  return Math.max(1, Math.min(5, Math.round(wantedLevel)));
}

export function computeWantedFine(wantedLevel: number): number {
  const table = [0, 150, 350, 700, 1200, 2000];
  const idx = Math.max(0, Math.min(5, Math.round(wantedLevel)));
  return table[idx];
}

export function computeEvadeDurationSec(wantedLevel: number): number {
  const table = [0, 10, 14, 18, 24, 30];
  const idx = Math.max(0, Math.min(5, Math.round(wantedLevel)));
  return table[idx];
}

export function computePursuitSpeedMs(wantedLevel: number): number {
  const table = [10.5, 16.5, 19.5, 22.5, 25.0, 27.5];
  const idx = Math.max(0, Math.min(5, Math.round(wantedLevel)));
  return table[idx];
}

export function computeSightRangeM(wantedLevel: number): number {
  if (wantedLevel <= 0) return 75;
  return 95 + (Math.min(5, wantedLevel) - 1) * 12;
}

export function normalizeAngleDelta(angleRad: number): number {
  let d = angleRad;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function computeSteeringAngle(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number
): number {
  return Math.atan2(targetX - fromX, targetZ - fromZ);
}

interface PooledCruiser {
  id: string;
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  blueMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  tailLightMat: THREE.MeshStandardMaterial;
  beaconLight: THREE.PointLight | null;
  x: number;
  z: number;
  heading: number;
  speed: number;
  active: boolean;
  flankAngle: number;
  flankRadius: number;
}

const MAX_CRUISERS = 5;
const BUST_DURATION_SEC = 2.4;
const BUST_BANNER_DURATION_SEC = 3.5;

/**
 * PoliceManager — Fictional, non-graphic Vice Bay City Police Department & Pursuit System.
 * - Maintains a calm Ocean Drive patrol cruiser when wantedLevel === 0.
 * - Escalates 1..5 Wanted Stars when the player speeds, collides, rams cruisers, or commits crimes.
 * - Dispatches up to 5 pooled pursuit cruisers with flanking AI, separation steering,
 *   flashing red/blue lightbars, headlights, and siren telemetry.
 * - Full state machine: clear -> pursuing -> searching -> evading -> clear (or busted).
 */
export class PoliceManager {
  public patrolCar: THREE.Group;
  private redBeaconMat: THREE.MeshStandardMaterial;
  private blueBeaconMat: THREE.MeshStandardMaterial;
  private zPos = -45;
  private dirZ = 1;
  private laneX = -3.6;
  public safetyAlertLevel = 0; // Mirrored 0..2 for backward compatibility
  public activeDispatchedService: 'police' | 'ambulance' | 'fire_engine' | null = null;
  private cooldownTimer = 0;
  private dispatchTimer = 0;

  // Wanted & Pursuit AI state
  public wantedLevel = 0; // 0..5 stars
  public wantedStatus: WantedStatus = 'clear';
  private wantedReason = '';
  private lastCrimeType: CrimeType | null = null;
  private crimeCooldowns: Partial<Record<CrimeType, number>> = {};
  private lastKnownX = 0;
  private lastKnownZ = 0;
  private evadeTimer = 0;
  private bustTimer = 0;
  private bustedBannerTimer = 0;
  private sirenHighTone = false;
  private pendingBustEvent: BustEvent | null = null;
  private pendingEscapeEvent = false;
  private cruisers: PooledCruiser[] = [];
  private sharedResources: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  } = { geometries: [], materials: [] };

  constructor(scene: THREE.Scene) {
    // Shared chassis materials/geometries across the pooled interceptor fleet
    const whiteBodyMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.6,
    });
    const navyDoorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.5,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.15,
      metalness: 0.8,
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const bumperMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.4,
      metalness: 0.75,
    });

    const chassisGeo = new THREE.BoxGeometry(1.94, 0.48, 4.3);
    const stripeGeo = new THREE.BoxGeometry(1.98, 0.24, 2.1);
    const cabinGeo = new THREE.BoxGeometry(1.6, 0.44, 2.0);
    const bumperGeo = new THREE.BoxGeometry(1.55, 0.28, 0.22);
    const lightBarGeo = new THREE.BoxGeometry(0.55, 0.12, 0.22);
    const lampGeo = new THREE.BoxGeometry(0.38, 0.14, 0.08);
    const wGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.25, 12);
    wGeo.rotateZ(Math.PI / 2);

    this.sharedResources.geometries.push(
      chassisGeo,
      stripeGeo,
      cabinGeo,
      bumperGeo,
      lightBarGeo,
      lampGeo,
      wGeo
    );
    this.sharedResources.materials.push(whiteBodyMat, navyDoorMat, glassMat, tireMat, bumperMat);

    // Flank offsets so pursuing cruisers fan out & box in instead of stacking
    const flankOffsets: Array<[number, number]> = [
      [0, 3.2], // Unit 0: direct rear pursuit
      [Math.PI * 0.42, 7.5], // Unit 1: right flank
      [-Math.PI * 0.42, 7.5], // Unit 2: left flank
      [Math.PI * 0.85, 9.5], // Unit 3: front-right cut-off
      [-Math.PI * 0.85, 9.5], // Unit 4: front-left cut-off
    ];

    for (let i = 0; i < MAX_CRUISERS; i++) {
      const group = new THREE.Group();
      group.name = i === 0 ? 'vice_bay_safety_patrol' : `police_pursuit_cruiser_${i}`;

      const chassis = new THREE.Mesh(chassisGeo, whiteBodyMat);
      chassis.position.y = 0.46;
      chassis.castShadow = i === 0;

      const sideStripe = new THREE.Mesh(stripeGeo, navyDoorMat);
      sideStripe.position.y = 0.46;

      const cabin = new THREE.Mesh(cabinGeo, glassMat);
      cabin.position.set(0, 0.88, -0.1);

      const pushBumper = new THREE.Mesh(bumperGeo, bumperMat);
      pushBumper.position.set(0, 0.42, 2.2);

      // Per-cruiser beacon & lamp materials so flash patterns can vary cleanly
      const redMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.5,
      });
      const blueMat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x3b82f6,
        emissiveIntensity: 1.5,
      });
      const headlightMat = new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfef08a,
        emissiveIntensity: 1.2,
      });
      const tailLightMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0xef4444,
        emissiveIntensity: 0.6,
      });

      const redLight = new THREE.Mesh(lightBarGeo, redMat);
      redLight.position.set(0.32, 1.16, -0.1);
      const blueLight = new THREE.Mesh(lightBarGeo, blueMat);
      blueLight.position.set(-0.32, 1.16, -0.1);

      const hlLeft = new THREE.Mesh(lampGeo, headlightMat);
      hlLeft.position.set(-0.62, 0.48, 2.15);
      const hlRight = new THREE.Mesh(lampGeo, headlightMat);
      hlRight.position.set(0.62, 0.48, 2.15);

      const tlLeft = new THREE.Mesh(lampGeo, tailLightMat);
      tlLeft.position.set(-0.62, 0.5, -2.15);
      const tlRight = new THREE.Mesh(lampGeo, tailLightMat);
      tlRight.position.set(0.62, 0.5, -2.15);

      for (const [wx, wy, wz] of [
        [0.94, 0.33, 1.3],
        [-0.94, 0.33, 1.3],
        [0.94, 0.33, -1.3],
        [-0.94, 0.33, -1.3],
      ]) {
        const wheel = new THREE.Mesh(wGeo, tireMat);
        wheel.position.set(wx, wy, wz);
        group.add(wheel);
      }

      // Dynamic lightbar glow on first 2 cruisers (fast even on WebGL software rendering)
      let beaconLight: THREE.PointLight | null = null;
      if (i < 2) {
        beaconLight = new THREE.PointLight(0xef4444, 0, 18, 2);
        beaconLight.position.set(0, 1.75, 0);
        group.add(beaconLight);
      }

      group.add(chassis, sideStripe, cabin, pushBumper, redLight, blueLight, hlLeft, hlRight, tlLeft, tlRight);

      const isPrimary = i === 0;
      const startX = isPrimary ? this.laneX : this.laneX + 12 * i;
      const startZ = isPrimary ? this.zPos : -80;
      group.position.set(startX, groundHeightAt(startX, startZ), startZ);
      group.visible = isPrimary;
      scene.add(group);

      this.cruisers.push({
        id: isPrimary ? 'police_patrol_cruiser' : `police_pursuit_cruiser_${i}`,
        group,
        redMat,
        blueMat,
        headlightMat,
        tailLightMat,
        beaconLight,
        x: startX,
        z: startZ,
        heading: 0,
        speed: 0,
        active: isPrimary,
        flankAngle: flankOffsets[i][0],
        flankRadius: flankOffsets[i][1],
      });
    }

    // Legacy public aliases pointing to primary Ocean Drive patrol cruiser (#0)
    this.patrolCar = this.cruisers[0].group;
    this.redBeaconMat = this.cruisers[0].redMat;
    this.blueBeaconMat = this.cruisers[0].blueMat;
  }

  public reportTrafficViolation() {
    this.safetyAlertLevel = Math.min(2, this.safetyAlertLevel + 1);
    this.cooldownTimer = 14;
    // Also escalate wanted level cleanly without bypassing crime cooldown too aggressively
    if (this.wantedLevel === 0) {
      this.reportCrime('traffic_collision', this.lastKnownX, this.lastKnownZ, true);
    } else if (this.wantedLevel < 5 && (this.crimeCooldowns.traffic_collision ?? 0) <= 0) {
      this.reportCrime('traffic_collision', this.lastKnownX, this.lastKnownZ, false);
    }
  }

  public reportCrime(
    crimeType: CrimeType,
    playerX = 0,
    playerZ = 0,
    bypassCooldown = false
  ): number {
    if (this.wantedStatus === 'busted') return this.wantedLevel;

    const cd = this.crimeCooldowns[crimeType] ?? 0;
    if (!bypassCooldown && cd > 0) {
      // Refresh pursuit lock even if star bump is on cooldown
      if (this.wantedLevel > 0) {
        this.lastKnownX = playerX;
        this.lastKnownZ = playerZ;
        this.evadeTimer = 0;
        this.wantedStatus = 'pursuing';
      }
      return this.wantedLevel;
    }

    // Cooldown prevents instant 0→5 jump from a single multi-frame wall scrape
    this.crimeCooldowns[crimeType] =
      crimeType === 'speeding' ? 9 : crimeType === 'ramming_police' ? 4.5 : 5.5;

    const bump = CRIME_STAR_BUMP[crimeType] ?? 1;
    const nextStars = Math.min(5, Math.max(1, this.wantedLevel + (this.wantedLevel === 0 ? 1 : bump)));
    const prevStars = this.wantedLevel;
    this.wantedLevel = nextStars;
    this.lastCrimeType = crimeType;
    this.wantedReason = CRIME_LABELS[crimeType];
    this.lastKnownX = playerX;
    this.lastKnownZ = playerZ;
    this.evadeTimer = 0;
    this.wantedStatus = 'pursuing';
    this.safetyAlertLevel = Math.min(2, this.wantedLevel);
    this.cooldownTimer = computeEvadeDurationSec(this.wantedLevel);

    this.syncPursuitFleet(playerX, playerZ, prevStars < nextStars);
    return this.wantedLevel;
  }

  private syncPursuitFleet(playerX: number, playerZ: number, spawnNew: boolean) {
    const targetCount = computeTargetCruiserCount(this.wantedLevel);
    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (i < targetCount) {
        const wasInactive = !c.active;
        c.active = true;
        c.group.visible = true;
        if (wasInactive && spawnNew && i > 0) {
          // Spawn newly dispatched cruiser on an approach ring ~46..72m from player
          const spawnAngle = (i * 1.45) + (playerX * 0.03) + Math.PI;
          const spawnDist = 46 + i * 7;
          c.x = playerX + Math.sin(spawnAngle) * spawnDist;
          c.z = playerZ + Math.cos(spawnAngle) * spawnDist;
          c.heading = computeSteeringAngle(c.x, c.z, playerX, playerZ);
          c.speed = computePursuitSpeedMs(this.wantedLevel) * 0.8;
          c.group.position.set(c.x, groundHeightAt(c.x, c.z), c.z);
          c.group.rotation.y = c.heading;
        }
      } else {
        c.active = false;
        c.group.visible = false;
        c.speed = 0;
        if (c.beaconLight) c.beaconLight.intensity = 0;
      }
    }
  }

  public triggerDispatchResponse(service: 'police' | 'ambulance' | 'fire_engine') {
    this.activeDispatchedService = service;
    this.dispatchTimer = 18;
  }

  public clearPatrolAlert() {
    this.safetyAlertLevel = 0;
    this.cooldownTimer = 0;
    this.wantedLevel = 0;
    this.wantedStatus = 'clear';
    this.wantedReason = '';
    this.lastCrimeType = null;
    this.evadeTimer = 0;
    this.bustTimer = 0;
    this.bustedBannerTimer = 0;
    this.pendingBustEvent = null;
    this.pendingEscapeEvent = false;
    this.syncPursuitFleet(0, 0, false);
    this.laneX = this.cruisers[0].x;
    this.zPos = this.cruisers[0].z;
  }

  public consumePendingBustEvent(): BustEvent | null {
    const evt = this.pendingBustEvent;
    this.pendingBustEvent = null;
    return evt;
  }

  public consumePendingEscapeEvent(): boolean {
    const evt = this.pendingEscapeEvent;
    this.pendingEscapeEvent = false;
    return evt;
  }

  public isSirenActive(): boolean {
    return this.wantedLevel > 0 && this.wantedStatus !== 'clear' && this.wantedStatus !== 'busted';
  }

  public getSirenHighTone(): boolean {
    return this.sirenHighTone;
  }

  public getClosestActiveCruiserDistance(playerX: number, playerZ: number): number {
    let minD = Infinity;
    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (!c.active) continue;
      const d = Math.hypot(c.x - playerX, c.z - playerZ);
      if (d < minD) minD = d;
    }
    return minD;
  }

  public getPatrolTelemetry() {
    return {
      x: this.laneX,
      z: this.zPos,
      safetyAlertLevel: this.safetyAlertLevel,
      activeDispatchedService: this.activeDispatchedService,
      wantedLevel: this.wantedLevel,
      wantedStatus: this.wantedStatus,
      activePursuitCruisers: this.wantedLevel > 0 ? computeTargetCruiserCount(this.wantedLevel) : 0,
    };
  }

  public getWantedTelemetry(playerX = this.lastKnownX, playerZ = this.lastKnownZ): WantedTelemetry {
    const evadeDur = computeEvadeDurationSec(this.wantedLevel);
    const evadeProgress =
      evadeDur > 0 && (this.wantedStatus === 'searching' || this.wantedStatus === 'evading')
        ? Math.max(0, Math.min(1, this.evadeTimer / evadeDur))
        : 0;

    const blips: PoliceBlip[] = [];
    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (!c.active) continue;
      blips.push({
        id: c.id,
        x: c.x,
        z: c.z,
        heading: c.heading,
        pursuing: this.wantedLevel > 0,
      });
    }

    return {
      wantedLevel: this.wantedLevel,
      wantedStatus: this.wantedStatus,
      wantedEvadeProgress: evadeProgress,
      wantedReason: this.wantedReason,
      activePursuitCruisers: this.wantedLevel > 0 ? computeTargetCruiserCount(this.wantedLevel) : 0,
      closestCruiserDistance: this.getClosestActiveCruiserDistance(playerX, playerZ),
      sirenActive: this.isSirenActive(),
      bustProgress: Math.max(0, Math.min(1, this.bustTimer / BUST_DURATION_SEC)),
      lastKnownX: this.lastKnownX,
      lastKnownZ: this.lastKnownZ,
      blips,
    };
  }

  public getCollider(): DynamicObstacleCollider {
    return {
      id: 'police_patrol_cruiser',
      x: this.laneX,
      z: this.zPos,
      radius: 1.55,
    };
  }

  public getColliders(): DynamicObstacleCollider[] {
    const result: DynamicObstacleCollider[] = [];
    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (!c.active) continue;
      result.push({
        id: c.id,
        x: c.x,
        z: c.z,
        radius: 1.55,
      });
    }
    return result;
  }

  public update(
    dt: number,
    elapsed: number,
    playerSpeedKmh: number,
    playerX = 0,
    playerZ = 0
  ): number {
    const safeDt = Math.max(0, Math.min(0.15, dt));

    // Tick crime cooldowns
    for (const key of Object.keys(this.crimeCooldowns) as CrimeType[]) {
      const val = (this.crimeCooldowns[key] ?? 0) - safeDt;
      if (val <= 0) delete this.crimeCooldowns[key];
      else this.crimeCooldowns[key] = val;
    }

    if (this.dispatchTimer > 0) {
      this.dispatchTimer -= safeDt;
      if (this.dispatchTimer <= 0) {
        this.activeDispatchedService = null;
      }
    }

    // Handle post-busted cooldown banner before returning to calm patrol
    if (this.wantedStatus === 'busted') {
      this.bustedBannerTimer -= safeDt;
      if (this.bustedBannerTimer <= 0) {
        this.clearPatrolAlert();
      }
      this.updateLightbars(elapsed, false, true);
      return this.safetyAlertLevel;
    }

    // Trigger speeding crime inside downtown corridor (>128 km/h) or open highway (>175 km/h)
    const inUrbanCorridor = Math.abs(playerX) < 35 && Math.abs(playerZ) < 105;
    if (playerSpeedKmh > (inUrbanCorridor ? 128 : 175)) {
      if (this.wantedLevel === 0) {
        this.reportCrime('speeding', playerX, playerZ, false);
      } else if (playerSpeedKmh > 195 && (this.crimeCooldowns.reckless_driving ?? 0) <= 0) {
        this.reportCrime('reckless_driving', playerX, playerZ, false);
      }
    }

    this.sirenHighTone = Math.sin(elapsed * 8.5) > 0;

    if (this.wantedLevel === 0) {
      this.updateCalmPatrol(safeDt, elapsed);
      return this.safetyAlertLevel;
    }

    // Active pursuit state machine
    this.updatePursuitFleet(safeDt, elapsed, playerSpeedKmh, playerX, playerZ);
    return this.safetyAlertLevel;
  }

  private updateLightbars(elapsed: number, activePursuit: boolean, bustedFlash = false) {
    const flashSpeed = bustedFlash ? 10 : activePursuit || this.activeDispatchedService ? 16 : 3.5;
    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (!c.active) continue;
      const phaseOffset = i * 1.1;
      const toggle = Math.sin(elapsed * flashSpeed + phaseOffset) > 0;
      c.redMat.emissiveIntensity = toggle ? (activePursuit ? 3.8 : 2.6) : 0.15;
      c.blueMat.emissiveIntensity = toggle ? 0.15 : (activePursuit ? 3.8 : 2.6);
      c.headlightMat.emissiveIntensity = activePursuit ? 2.4 : 1.1;
      c.tailLightMat.emissiveIntensity = activePursuit ? 1.4 : 0.6;
      if (c.beaconLight) {
        if (activePursuit || bustedFlash || this.activeDispatchedService) {
          c.beaconLight.color.setHex(toggle ? 0xef4444 : 0x3b82f6);
          c.beaconLight.intensity = activePursuit ? 14 : 6;
        } else {
          c.beaconLight.intensity = 0;
        }
      }
    }
  }

  private updateCalmPatrol(dt: number, elapsed: number) {
    const patrol = this.cruisers[0];
    patrol.active = true;
    patrol.group.visible = true;

    const patrolSpeed = this.activeDispatchedService ? 15.5 : 10.5;
    this.zPos += this.dirZ * patrolSpeed * dt;
    if (this.zPos > 105) {
      this.dirZ = -1;
      this.laneX = 3.6;
      patrol.heading = Math.PI;
    } else if (this.zPos < -105) {
      this.dirZ = 1;
      this.laneX = -3.6;
      patrol.heading = 0;
    }

    patrol.x = this.laneX;
    patrol.z = this.zPos;
    patrol.speed = patrolSpeed;
    patrol.group.position.set(patrol.x, groundHeightAt(patrol.x, patrol.z), patrol.z);
    patrol.group.rotation.y = patrol.heading;

    this.updateLightbars(elapsed, false, false);
  }

  private updatePursuitFleet(
    dt: number,
    elapsed: number,
    playerSpeedKmh: number,
    playerX: number,
    playerZ: number
  ) {
    const sightRange = computeSightRangeM(this.wantedLevel);
    const maxPursuitSpeed = computePursuitSpeedMs(this.wantedLevel);
    const evadeDuration = computeEvadeDurationSec(this.wantedLevel);

    // Check if any active cruiser sees the player
    let closestDist = Infinity;
    let hasLineOfSight = false;
    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (!c.active) continue;
      const dist = Math.hypot(playerX - c.x, playerZ - c.z);
      if (dist < closestDist) closestDist = dist;
      if (dist <= sightRange) {
        hasLineOfSight = true;
      }
    }

    if (hasLineOfSight) {
      this.lastKnownX = playerX;
      this.lastKnownZ = playerZ;
      this.evadeTimer = 0;
      this.wantedStatus = 'pursuing';
    } else {
      this.evadeTimer += dt;
      const ratio = evadeDuration > 0 ? this.evadeTimer / evadeDuration : 1;
      this.wantedStatus = ratio < 0.4 ? 'searching' : 'evading';
      if (this.evadeTimer >= evadeDuration) {
        this.clearPatrolAlert();
        this.pendingEscapeEvent = true;
        return;
      }
    }

    // Arrest / Busted check when player is slow/stopped right next to a pursuing cruiser
    const arrestRadius = playerSpeedKmh < 1 ? 4.8 : 5.5;
    if (hasLineOfSight && closestDist <= arrestRadius && playerSpeedKmh < 12) {
      this.bustTimer += dt;
      if (this.bustTimer >= BUST_DURATION_SEC) {
        this.pendingBustEvent = {
          fine: computeWantedFine(this.wantedLevel),
          reason: this.wantedReason || (this.lastCrimeType ? CRIME_LABELS[this.lastCrimeType] : 'WANTED'),
          stars: this.wantedLevel,
        };
        this.wantedStatus = 'busted';
        this.bustedBannerTimer = BUST_BANNER_DURATION_SEC;
        this.bustTimer = BUST_DURATION_SEC;
        this.updateLightbars(elapsed, false, true);
        return;
      }
    } else {
      this.bustTimer = Math.max(0, this.bustTimer - dt * 1.6);
    }

    // Steer every active cruiser toward player (or last known position) with flanking + separation
    const activeCount = computeTargetCruiserCount(this.wantedLevel);
    for (let i = 0; i < activeCount; i++) {
      const c = this.cruisers[i];
      if (!c.active) continue;

      const anchorX = hasLineOfSight ? playerX : this.lastKnownX;
      const anchorZ = hasLineOfSight ? playerZ : this.lastKnownZ;
      const distToAnchor = Math.hypot(anchorX - c.x, anchorZ - c.z);

      // Flanking target shrinks smoothly when very close so cruiser pulls right beside player
      const flankScale = hasLineOfSight && distToAnchor > 10 ? 1 : 0.15;
      let targetX = anchorX + Math.sin(c.flankAngle + elapsed * 0.15) * c.flankRadius * flankScale;
      let targetZ = anchorZ + Math.cos(c.flankAngle + elapsed * 0.15) * c.flankRadius * flankScale;

      // Separation force so cruisers never overlap or stack on the same coordinates
      let sepX = 0;
      let sepZ = 0;
      for (let j = 0; j < activeCount; j++) {
        if (i === j) continue;
        const other = this.cruisers[j];
        if (!other.active) continue;
        const dx = c.x - other.x;
        const dz = c.z - other.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 6.5) {
          const push = (6.5 - d) / 6.5;
          sepX += (dx / d) * push * 8;
          sepZ += (dz / d) * push * 8;
        }
      }

      targetX += sepX;
      targetZ += sepZ;

      const desiredHeading = computeSteeringAngle(c.x, c.z, targetX, targetZ);
      const angleDiff = normalizeAngleDelta(desiredHeading - c.heading);
      const maxTurnRate = 2.6; // rad/s
      c.heading += Math.max(-maxTurnRate * dt, Math.min(maxTurnRate * dt, angleDiff));

      // Keep cruisers from ramming straight through the player when already boxed in
      const distToPlayer = Math.hypot(playerX - c.x, playerZ - c.z);
      let desiredSpeed = maxPursuitSpeed;
      if (hasLineOfSight && distToPlayer < 6.2) {
        desiredSpeed = Math.max(0, Math.min(playerSpeedKmh / 3.6 + 1.5, 6.5));
      } else if (!hasLineOfSight && distToAnchor < 6) {
        // Patrol slowly around last known position while searching
        desiredSpeed = 7.5;
        c.heading += 1.2 * dt;
      } else {
        // Slight rubber-band throttle down on sharp turns so cruisers carve realistic arcs
        const turnFactor = 1 - Math.min(0.45, Math.abs(angleDiff) / Math.PI);
        desiredSpeed = maxPursuitSpeed * turnFactor;
      }

      c.speed += (desiredSpeed - c.speed) * Math.min(1, dt * 4.2);
      c.x += Math.sin(c.heading) * c.speed * dt;
      c.z += Math.cos(c.heading) * c.speed * dt;

      // Keep cruisers softly clear of the player's exact center hull
      const afterDx = c.x - playerX;
      const afterDz = c.z - playerZ;
      const afterDist = Math.hypot(afterDx, afterDz);
      if (afterDist > 0.01 && afterDist < 3.6) {
        const push = 3.6 - afterDist;
        c.x += (afterDx / afterDist) * push * 0.5;
        c.z += (afterDz / afterDist) * push * 0.5;
      }

      c.group.position.set(c.x, groundHeightAt(c.x, c.z), c.z);
      c.group.rotation.y = c.heading;
    }

    // Keep legacy telemetry fields synced with primary cruiser (#0)
    this.laneX = this.cruisers[0].x;
    this.zPos = this.cruisers[0].z;
    this.safetyAlertLevel = Math.min(2, this.wantedLevel);
    this.cooldownTimer = Math.max(0, evadeDuration - this.evadeTimer);

    this.updateLightbars(elapsed, true, false);
  }

  public dispose(scene: THREE.Scene) {
    for (const c of this.cruisers) {
      scene.remove(c.group);
      c.redMat.dispose();
      c.blueMat.dispose();
      c.headlightMat.dispose();
      c.tailLightMat.dispose();
      if (c.beaconLight) c.beaconLight.dispose();
    }
    for (const geo of this.sharedResources.geometries) geo.dispose();
    for (const mat of this.sharedResources.materials) mat.dispose();
  }
}
