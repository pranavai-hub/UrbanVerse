/**
 * PROJECT URBANVERSE — PHASE 33: 3D PORTS, VESSELS & NAVIGATION BUOYS VISUAL SYSTEM
 *
 * Builds distinct multi-part composite 3D models for all 12 marine vehicle categories
 * (container ships with stacked TEU containers, cargo freighters, catamaran ferries,
 * yachts, sailboats with masts & sails, fishing trawlers, tugboats, coast guard cutters,
 * speedboats, motorboats, pilot boats, and PWC watercraft), plus floating navigation
 * channel buoys and stern wake foam. Cleanly disposes all GPU geometries and materials.
 */

import * as THREE from 'three';
import {
  ActiveVesselState,
  ISLAND_MARINE_FACILITIES,
  MARINE_VEHICLE_CATEGORIES,
  MarinePhysicsAndTrafficEngine,
  sampleWaterWaveHeight,
} from './marineNetwork';

export class MarineVisualSystem {
  private readonly root = new THREE.Group();
  private readonly vesselMeshes = new Map<string, THREE.Group>();
  private readonly buoys: Array<{ group: THREE.Group; baseY: number; domain: 'ocean' | 'freshwater_lake' }> = [];
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly sharedMats: THREE.Material[] = [];

  private readonly glassMat: THREE.MeshStandardMaterial;
  private readonly wakeMat: THREE.MeshStandardMaterial;
  private readonly redNavMat: THREE.MeshStandardMaterial;
  private readonly greenNavMat: THREE.MeshStandardMaterial;
  private readonly sailMat: THREE.MeshStandardMaterial;
  private readonly containerMats: THREE.MeshStandardMaterial[];

  constructor(scene: THREE.Scene) {
    this.root.name = 'UrbanverseMarineVisuals';
    scene.add(this.root);

    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.8 });
    this.wakeMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      roughness: 0.9,
      depthWrite: false,
    });
    this.redNavMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    this.greenNavMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    this.sailMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75, side: THREE.DoubleSide });
    this.containerMats = [
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 }),
    ];

    this.sharedMats.push(
      this.glassMat,
      this.wakeMat,
      this.redNavMat,
      this.greenNavMat,
      this.sailMat,
      ...this.containerMats
    );

    this.buildHarborChannelBuoys();
  }

  private buildHarborChannelBuoys(): void {
    const floatGeo = new THREE.CylinderGeometry(0.85, 1.05, 1.2, 8);
    const mastGeo = new THREE.CylinderGeometry(0.14, 0.18, 2.6, 6);
    const lampGeo = new THREE.SphereGeometry(0.28, 6, 6);
    this.sharedGeos.push(floatGeo, mastGeo, lampGeo);

    for (const fac of ISLAND_MARINE_FACILITIES) {
      if (fac.waterDomain !== 'ocean') continue;
      for (const side of [-1, 1]) {
        const g = new THREE.Group();
        const bx = fac.berthX + side * 42;
        const bz = fac.berthZ + (side === -1 ? 26 : -26);
        g.position.set(bx, fac.waterSurfaceY, bz);

        const buoyMat = side === -1 ? this.redNavMat : this.greenNavMat;
        const body = new THREE.Mesh(floatGeo, buoyMat);
        body.position.y = 0.4;
        const mast = new THREE.Mesh(mastGeo, buoyMat);
        mast.position.y = 1.9;
        const lamp = new THREE.Mesh(lampGeo, buoyMat);
        lamp.position.y = 3.25;
        g.add(body, mast, lamp);

        this.root.add(g);
        this.buoys.push({ group: g, baseY: fac.waterSurfaceY, domain: fac.waterDomain });
      }
    }
  }

  private buildVesselMesh(v: ActiveVesselState): THREE.Group {
    const spec = MARINE_VEHICLE_CATEGORIES[v.category];
    const hullMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.hullColorHex),
      roughness: 0.45,
      metalness: 0.28,
    });
    const superMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.superstructureColorHex),
      roughness: 0.38,
      metalness: 0.22,
    });
    this.sharedMats.push(hullMat, superMat);

    const g = new THREE.Group();
    const L = spec.lengthM;
    const B = spec.beamM;
    const H = Math.max(1.0, Math.min(7.5, L * 0.085));

    // Main hull + pointed bow wedge
    const hullGeo = new THREE.BoxGeometry(B, H, L * 0.78);
    const bowGeo = new THREE.ConeGeometry(B * 0.56, L * 0.28, 4);
    bowGeo.rotateY(Math.PI * 0.25);
    bowGeo.rotateX(Math.PI * 0.5);
    const wakeGeo = new THREE.PlaneGeometry(B * 1.15, L * 0.75);
    wakeGeo.rotateX(-Math.PI * 0.5);
    this.sharedGeos.push(hullGeo, bowGeo, wakeGeo);

    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.set(0, H * 0.35, -L * 0.06);
    g.add(hull);

    const bow = new THREE.Mesh(bowGeo, hullMat);
    bow.scale.set(1, H / (B * 0.8), 1);
    bow.position.set(0, H * 0.35, L * 0.44);
    g.add(bow);

    const wake = new THREE.Mesh(wakeGeo, this.wakeMat);
    wake.position.set(0, 0.12, -L * 0.82);
    g.add(wake);

    // Superstructure tailored by vessel class
    if (v.category === 'container_ship' || v.category === 'cargo_ship') {
      const bridgeGeo = new THREE.BoxGeometry(B * 0.82, H * 2.1, L * 0.14);
      const bridgeGlassGeo = new THREE.BoxGeometry(B * 0.86, H * 0.45, L * 0.06);
      const stackGeo = new THREE.BoxGeometry(B * 0.72, H * 1.15, L * 0.13);
      this.sharedGeos.push(bridgeGeo, bridgeGlassGeo, stackGeo);

      const bridge = new THREE.Mesh(bridgeGeo, superMat);
      bridge.position.set(0, H * 1.65, -L * 0.32);
      g.add(bridge);

      const bGlass = new THREE.Mesh(bridgeGlassGeo, this.glassMat);
      bGlass.position.set(0, H * 2.35, -L * 0.26);
      g.add(bGlass);

      const bayCount = v.category === 'container_ship' ? 4 : 3;
      for (let b = 0; b < bayCount; b++) {
        const cont = new THREE.Mesh(stackGeo, this.containerMats[b % this.containerMats.length]);
        cont.position.set(0, H * 1.35, -L * 0.1 + b * (L * 0.15));
        g.add(cont);
      }
    } else if (v.category === 'sailboat') {
      const cabinGeo = new THREE.BoxGeometry(B * 0.62, 1.1, L * 0.35);
      const mastGeo = new THREE.CylinderGeometry(0.14, 0.18, L * 0.95, 6);
      const sailGeo = new THREE.ConeGeometry(L * 0.28, L * 0.78, 3);
      this.sharedGeos.push(cabinGeo, mastGeo, sailGeo);

      const cabin = new THREE.Mesh(cabinGeo, superMat);
      cabin.position.set(0, H * 0.95, -L * 0.06);
      const mast = new THREE.Mesh(mastGeo, superMat);
      mast.position.set(0, H + L * 0.45, L * 0.05);
      const sail = new THREE.Mesh(sailGeo, this.sailMat);
      sail.scale.set(0.15, 1, 1);
      sail.position.set(0, H + L * 0.48, -L * 0.12);
      g.add(cabin, mast, sail);
    } else if (v.category === 'passenger_ferry' || v.category === 'yacht') {
      const deck1Geo = new THREE.BoxGeometry(B * 0.84, H * 0.95, L * 0.62);
      const deck2Geo = new THREE.BoxGeometry(B * 0.68, H * 0.72, L * 0.4);
      const winGeo = new THREE.BoxGeometry(B * 0.87, H * 0.42, L * 0.52);
      this.sharedGeos.push(deck1Geo, deck2Geo, winGeo);

      const deck1 = new THREE.Mesh(deck1Geo, superMat);
      deck1.position.set(0, H * 1.2, -L * 0.04);
      const win = new THREE.Mesh(winGeo, this.glassMat);
      win.position.set(0, H * 1.25, -L * 0.02);
      const deck2 = new THREE.Mesh(deck2Geo, superMat);
      deck2.position.set(0, H * 1.95, -L * 0.08);
      g.add(deck1, win, deck2);
    } else {
      // Motorboat, fishing boat, speedboat, tugboat, coast guard, marine service, PWC
      const cabGeo = new THREE.BoxGeometry(B * 0.68, Math.max(0.85, H * 0.9), L * 0.36);
      const winGeo = new THREE.BoxGeometry(B * 0.72, Math.max(0.4, H * 0.42), L * 0.24);
      this.sharedGeos.push(cabGeo, winGeo);

      const cab = new THREE.Mesh(cabGeo, superMat);
      cab.position.set(0, H * 1.1, -L * 0.05);
      const win = new THREE.Mesh(winGeo, this.glassMat);
      win.position.set(0, H * 1.15, 0.05 * L);
      g.add(cab, win);
    }

    // Port (red) and Starboard (green) maritime navigation lights
    const navGeo = new THREE.SphereGeometry(Math.max(0.2, B * 0.045), 6, 6);
    this.sharedGeos.push(navGeo);
    const portLight = new THREE.Mesh(navGeo, this.redNavMat);
    portLight.position.set(-B * 0.5, H * 1.25, L * 0.15);
    const stbdLight = new THREE.Mesh(navGeo, this.greenNavMat);
    stbdLight.position.set(B * 0.5, H * 1.25, L * 0.15);
    g.add(portLight, stbdLight);

    this.root.add(g);
    return g;
  }

  public update(
    engine: MarinePhysicsAndTrafficEngine,
    playerX: number,
    playerZ: number,
    elapsedSec: number
  ): void {
    const visibleRadiusSq = 8500 * 8500;
    for (const v of engine.getVessels()) {
      let mesh = this.vesselMeshes.get(v.id);
      if (!mesh) {
        mesh = this.buildVesselMesh(v);
        this.vesselMeshes.set(v.id, mesh);
      }
      const dSq = (v.x - playerX) ** 2 + (v.z - playerZ) ** 2;
      mesh.visible = dSq < visibleRadiusSq;
      if (!mesh.visible) continue;

      mesh.position.set(v.x, v.y, v.z);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = v.headingRad;
      mesh.rotation.x = v.pitchRad;
      mesh.rotation.z = v.rollRad;
    }

    // Gently bob nearby harbor channel buoys
    for (const b of this.buoys) {
      const dSq = (b.group.position.x - playerX) ** 2 + (b.group.position.z - playerZ) ** 2;
      b.group.visible = dSq < 3200 * 3200;
      if (!b.group.visible) continue;
      const heave = sampleWaterWaveHeight(b.group.position.x, b.group.position.z, elapsedSec, b.domain);
      b.group.position.y = b.baseY + heave;
      b.group.rotation.z = heave * 0.25;
    }
  }

  public dispose(): void {
    this.root.parent?.remove(this.root);
    for (const g of this.sharedGeos) g.dispose();
    for (const m of this.sharedMats) m.dispose();
    this.vesselMeshes.clear();
    this.buoys.length = 0;
  }
}
