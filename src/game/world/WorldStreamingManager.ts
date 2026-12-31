import * as THREE from 'three';
import { IslandZoneId, TEN_ISLAND_ZONES } from './cities/worldData';

export type ZoneStreamingLod = 'ACTIVE_NEAR' | 'LOD_MEDIUM' | 'CULLED_DISTANT';

export interface ZoneStreamStatus {
  zoneId: IslandZoneId;
  zoneName: string;
  distanceMeters: number;
  lod: ZoneStreamingLod;
}

export interface WorldStreamingSummary {
  activeNearCount: number;
  lodMediumCount: number;
  culledDistantCount: number;
  activeZoneId: IslandZoneId;
  activeZoneName: string;
  zones: ZoneStreamStatus[];
}

/**
 * Pure deterministic spatial streaming & LOD evaluator across all 10 interconnected regions.
 * Used both in the 3D WebGL engine (toggling region detail groups for Android & PC performance)
 * and in unit tests to verify seamless progressive world streaming.
 */
export function evaluateWorldStreaming(
  playerX: number,
  playerZ: number,
  nearRadius = 3800,
  mediumRadius = 9500
): WorldStreamingSummary {
  const zones: ZoneStreamStatus[] = [];
  let activeNearCount = 0;
  let lodMediumCount = 0;
  let culledDistantCount = 0;
  let closestZone = TEN_ISLAND_ZONES[0];
  let closestDist = Infinity;

  for (const z of TEN_ISLAND_ZONES) {
    const dist = Math.hypot(playerX - z.centerX, playerZ - z.centerZ);
    if (dist < closestDist) {
      closestDist = dist;
      closestZone = z;
    }
    let lod: ZoneStreamingLod;
    if (dist <= nearRadius) {
      lod = 'ACTIVE_NEAR';
      activeNearCount++;
    } else if (dist <= mediumRadius) {
      lod = 'LOD_MEDIUM';
      lodMediumCount++;
    } else {
      lod = 'CULLED_DISTANT';
      culledDistantCount++;
    }
    zones.push({
      zoneId: z.id,
      zoneName: z.name,
      distanceMeters: Math.round(dist),
      lod,
    });
  }

  return {
    activeNearCount,
    lodMediumCount,
    culledDistantCount,
    activeZoneId: closestZone.id,
    activeZoneName: closestZone.name,
    zones,
  };
}

/**
 * Physical 3D World Streaming Manager:
 * - Constructs composite 3D regional landmarks for Lakewood Region (Lake, Barn, Grain Silos, Stone Bridge),
 *   Eastern Frontier (Deep-Water Container Port, Gantry Crane, Cape Horizon Lighthouse),
 *   Vice Bay Ocean Drive Fuel & EV Charging Station, and the elevated/coastal Urbanverse Express Railway
 *   with a live multi-carriage animated train!
 * - Dynamically switches region chunk visibility/detail based on distance from player.
 */
export class WorldStreamingManager {
  private regionGroups = new Map<IslandZoneId, THREE.Group>();
  private auxiliaryGroups: THREE.Group[] = [];
  private lighthouseBeam: THREE.Mesh | null = null;
  private lighthouseLanternMat: THREE.MeshStandardMaterial | null = null;
  private fuelCanopyTrimMat: THREE.MeshStandardMaterial | null = null;
  private expressTrainGroup: THREE.Group | null = null;
  private trainTrackZ = 0;
  private trainDirection = 1;
  private lastStreamX = Number.NaN;
  private lastStreamZ = Number.NaN;
  private lastSummary: WorldStreamingSummary;

  public readonly fuelStationPosition = { x: -11.5, y: 0, z: 24, radius: 6.5 };

  constructor(scene: THREE.Scene) {
    this.buildFuelAndEvStation(scene);
    this.buildLakewoodRegionChunk(scene);
    this.buildEasternFrontierChunk(scene);
    this.buildUrbanverseRailway(scene);
    this.lastSummary = evaluateWorldStreaming(0, 14);
  }

  private buildFuelAndEvStation(scene: THREE.Scene) {
    const group = new THREE.Group();
    group.name = 'ocean_drive_fuel_ev_station';
    group.position.set(this.fuelStationPosition.x, 0, this.fuelStationPosition.z);

    // Concrete forecourt pad (offset +0.025 on Y to prevent Z-fighting)
    const padMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.05, 11.5), padMat);
    pad.position.y = 0.025;
    pad.receiveShadow = true;
    group.add(pad);

    // Overhead illuminated canopy with emerald EV/Fuel trim
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.55,
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.45, 9.2), canopyMat);
    canopy.position.set(0, 4.4, 0);
    canopy.castShadow = true;
    group.add(canopy);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.2,
      roughness: 0.28,
    });
    this.fuelCanopyTrimMat = trimMat;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 9.4), trimMat);
    trim.position.set(0, 4.18, 0);
    group.add(trim);

    // Support pillars
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.3,
      metalness: 0.7,
    });
    const pillarGeo = new THREE.CylinderGeometry(0.18, 0.18, 4.2, 10);
    for (const [px, pz] of [
      [-3.2, -3.2],
      [3.2, -3.2],
      [-3.2, 3.2],
      [3.2, 3.2],
    ]) {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, 2.1, pz);
      group.add(p);
    }

    // Two multi-fuel / EV fast-charger dispenser islands
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
    });
    for (const pz of [-1.8, 1.8]) {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 0.55), pumpMat);
      pump.position.set(-0.5, 0.85, pz);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.58), screenMat);
      screen.position.set(-0.5, 1.25, pz);
      group.add(pump, screen);
    }

    // Subtle ground refuel ring
    const ringGeo = new THREE.RingGeometry(1.8, 2.15, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(1.6, 0.06, 0);
    group.add(ring);

    scene.add(group);
    this.auxiliaryGroups.push(group);
  }

  private buildLakewoodRegionChunk(scene: THREE.Scene) {
    const group = new THREE.Group();
    group.name = 'zone_lakewood_region';

    // Freshwater Lakewood Basin
    const lakeGeo = new THREE.CircleGeometry(22, 32);
    lakeGeo.rotateX(-Math.PI / 2);
    const lakeMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.16,
      metalness: 0.25,
    });
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
    lake.position.set(-38, 0.04, 72);
    group.add(lake);

    // Stone Arch Bridge spanning the Lakewood cove
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(28, 0.6, 5.2), stoneMat);
    bridgeDeck.position.set(-38, 1.2, 54);
    group.add(bridgeDeck);
    for (const bx of [-48, -38, -28]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 5.4), stoneMat);
      pier.position.set(bx, 0.5, 54);
      group.add(pier);
    }

    // Agricultural Cooperative Red Barn & Twin Metallic Grain Silos
    const barnMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const barn = new THREE.Mesh(new THREE.BoxGeometry(12, 6.2, 9), barnMat);
    barn.position.set(-18, 3.1, 84);
    const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.2, 4), roofMat);
    barnRoof.rotation.y = Math.PI / 4;
    barnRoof.position.set(-18, 7.8, 84);
    group.add(barn, barnRoof);

    const siloMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.32,
      metalness: 0.72,
    });
    for (const sx of [-9.5, -5.5]) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 10.5, 16), siloMat);
      silo.position.set(sx, 5.25, 84);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.7, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        siloMat
      );
      dome.position.set(sx, 10.5, 84);
      group.add(silo, dome);
    }

    scene.add(group);
    this.regionGroups.set('lakewood_region', group);
  }

  private buildEasternFrontierChunk(scene: THREE.Scene) {
    const group = new THREE.Group();
    group.name = 'zone_eastern_frontier';

    // Concrete Deep-Water Container Wharf
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const wharf = new THREE.Mesh(new THREE.BoxGeometry(36, 1.1, 28), concreteMat);
    wharf.position.set(56, 0.5, -58);
    group.add(wharf);

    // Stacked Shipping Containers (distinct maritime hues)
    const containerColors = [0x0284c7, 0xdc2626, 0xd97706, 0x059669];
    const contGeo = new THREE.BoxGeometry(6.2, 2.5, 2.5);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: containerColors[i % containerColors.length],
        roughness: 0.65,
        metalness: 0.25,
      });
      const cont = new THREE.Mesh(contGeo, mat);
      cont.position.set(46 + (i % 3) * 7.2, 2.3 + Math.floor(i / 3) * 2.55, -62);
      group.add(cont);
    }

    // Port Gantry Crane
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.55 });
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 14, 0.9), craneMat);
    leg1.position.set(62, 7.5, -52);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 14, 0.9), craneMat);
    leg2.position.set(62, 7.5, -60);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(18, 1.1, 1.4), craneMat);
    boom.position.set(64, 14.5, -56);
    group.add(leg1, leg2, boom);

    // Cape Horizon Striped Lighthouse & Rotating Beacon
    const lhWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const lhRed = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 });
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.8, 12, 16), lhWhite);
    lhBase.position.set(68, 6.5, -72);
    const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 3.2, 16), lhRed);
    lhBand.position.set(68, 8.2, -72);
    const lhLanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.25,
    });
    this.lighthouseLanternMat = lhLanternMat;
    const lhLantern = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 2.4, 14),
      lhLanternMat
    );
    lhLantern.position.set(68, 13.7, -72);
    const beamGeo = new THREE.ConeGeometry(3.2, 24, 12, 1, true);
    beamGeo.rotateZ(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(68, 13.7, -72);
    beam.visible = false;
    this.lighthouseBeam = beam;
    group.add(lhBase, lhBand, lhLantern, beam);

    scene.add(group);
    this.regionGroups.set('eastern_frontier', group);
  }

  private buildUrbanverseRailway(scene: THREE.Scene) {
    // Dedicated North-South Railway Corridor at X = 46.5 linking Metrovale Freight Station to Vice Bay Coast
    const railGroup = new THREE.Group();
    railGroup.name = 'urbanverse_railway_corridor';

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.8,
    });
    const ballastMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 280), ballastMat);
    ballast.position.set(46.5, 0.07, 10);
    railGroup.add(ballast);

    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 280), railMat);
    leftRail.position.set(45.7, 0.2, 10);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 280), railMat);
    rightRail.position.set(47.3, 0.2, 10);
    railGroup.add(leftRail, rightRail);

    // Multi-Carriage Urbanverse Express Passenger Train (3 coupled coaches)
    const train = new THREE.Group();
    const locoMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.65,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.32,
      metalness: 0.45,
    });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 });

    for (let i = 0; i < 3; i++) {
      const car = new THREE.Group();
      car.position.z = i * -11.4;
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.7, 10.4), locoMat);
      body.position.y = 1.65;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.28, 10.45), stripeMat);
      stripe.position.y = 1.25;
      const windows = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.9, 8.8), winMat);
      windows.position.y = 2.05;
      car.add(body, stripe, windows);
      train.add(car);
    }

    train.position.set(46.5, 0.15, -60);
    this.expressTrainGroup = train;
    railGroup.add(train);
    scene.add(railGroup);
    this.auxiliaryGroups.push(railGroup);
  }

  public isNearFuelStation(x: number, z: number): boolean {
    return (
      Math.hypot(x - this.fuelStationPosition.x, z - this.fuelStationPosition.z) <=
      this.fuelStationPosition.radius
    );
  }

  public setNightFactor(nightFactor: number) {
    if (this.fuelCanopyTrimMat) {
      this.fuelCanopyTrimMat.emissiveIntensity = 0.15 + nightFactor * 0.65;
    }
    if (this.lighthouseLanternMat) {
      this.lighthouseLanternMat.emissiveIntensity = 0.2 + nightFactor * 1.1;
    }
    if (this.lighthouseBeam) {
      this.lighthouseBeam.visible = nightFactor > 0.25;
      (this.lighthouseBeam.material as THREE.MeshBasicMaterial).opacity = nightFactor * 0.12;
    }
  }

  public update(dt: number, elapsed: number, playerX: number, playerZ: number): WorldStreamingSummary {
    // Rotate Cape Horizon Lighthouse beacon
    if (this.lighthouseBeam) {
      this.lighthouseBeam.rotation.y = elapsed * 0.65;
    }

    // Move Urbanverse Express Train smoothly along Metrovale <-> Vice Bay corridor
    if (this.expressTrainGroup) {
      this.trainTrackZ += this.trainDirection * 14.5 * dt;
      if (this.trainTrackZ > 82) {
        this.trainTrackZ = 82;
        this.trainDirection = -1;
      } else if (this.trainTrackZ < -128) {
        this.trainTrackZ = -128;
        this.trainDirection = 1;
      }
      this.expressTrainGroup.position.z = this.trainTrackZ;
    }

    // Progressive spatial streaming & LOD visibility management (re-evaluate when moved > 8m)
    if (
      Number.isNaN(this.lastStreamX) ||
      Math.hypot(playerX - this.lastStreamX, playerZ - this.lastStreamZ) >= 8
    ) {
      this.lastStreamX = playerX;
      this.lastStreamZ = playerZ;
      const summary = evaluateWorldStreaming(playerX, playerZ);
      this.lastSummary = summary;
      for (const status of summary.zones) {
        const group = this.regionGroups.get(status.zoneId);
        if (group) {
          group.visible = status.lod !== 'CULLED_DISTANT';
        }
      }
    }
    return this.lastSummary;
  }

  public getLastSummary(): WorldStreamingSummary {
    return this.lastSummary;
  }

  public dispose(scene: THREE.Scene) {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const groups: THREE.Group[] = [
      ...this.auxiliaryGroups,
      ...Array.from(this.regionGroups.values()),
    ];
    for (const grp of groups) {
      scene.remove(grp);
      grp.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) geos.add(m.geometry);
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mats.add(mat));
          else mats.add(m.material);
        }
      });
    }
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    this.regionGroups.clear();
    this.auxiliaryGroups.length = 0;
  }
}
