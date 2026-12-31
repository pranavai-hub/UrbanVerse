/**
 * PROJECT URBANVERSE — PHASE 32: 3D AVIATION, AIRCRAFT, HELIPAD & GSE VISUAL SYSTEM
 *
 * Builds multi-part composite 3D models for all 6 aircraft categories (fuselage, swept wings,
 * tail stabilizers, twin/quad engines, retractable landing gear, navigation strobes; helicopter
 * main/tail spinning rotors + landing skids), airport ground support vehicles, and illuminated
 * island helipads. Cleanly disposes all shared GPU resources.
 */

import * as THREE from 'three';
import {
  AIRCRAFT_CATEGORIES,
  ActiveAircraftState,
  AviationATCManager,
  GroundSupportVehicleState,
  ISLAND_HELIPADS,
} from './aviationNetwork';

interface AircraftVisual {
  group: THREE.Group;
  gearGroup: THREE.Group;
  mainRotor?: THREE.Group;
  tailRotor?: THREE.Group;
}

export class AviationVisualSystem {
  private readonly root = new THREE.Group();
  private readonly aircraftMeshes = new Map<string, AircraftVisual>();
  private readonly gseMeshes = new Map<string, THREE.Group>();
  private readonly helipadGroups: THREE.Group[] = [];
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly sharedMats: THREE.Material[] = [];

  private readonly darkMetalMat: THREE.MeshStandardMaterial;
  private readonly cockpitMat: THREE.MeshStandardMaterial;
  private readonly redNavMat: THREE.MeshStandardMaterial;
  private readonly greenNavMat: THREE.MeshStandardMaterial;
  private readonly helipadConcreteMat: THREE.MeshStandardMaterial;
  private readonly helipadMarkingMat: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    this.root.name = 'UrbanverseAviationVisuals';
    scene.add(this.root);

    this.darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
    this.cockpitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
    this.redNavMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    this.greenNavMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    this.helipadConcreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.1 });
    this.helipadMarkingMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });

    this.sharedMats.push(
      this.darkMetalMat,
      this.cockpitMat,
      this.redNavMat,
      this.greenNavMat,
      this.helipadConcreteMat,
      this.helipadMarkingMat
    );

    this.buildHelipads();
  }

  private buildHelipads(): void {
    const padGeo = new THREE.CylinderGeometry(11, 11.6, 0.5, 20);
    const ringGeo = new THREE.TorusGeometry(9.2, 0.22, 6, 24);
    ringGeo.rotateX(Math.PI * 0.5);
    const barGeo = new THREE.BoxGeometry(1.1, 0.08, 6.2);
    const crossGeo = new THREE.BoxGeometry(4.4, 0.08, 1.1);
    const beaconGeo = new THREE.SphereGeometry(0.28, 8, 6);
    this.sharedGeos.push(padGeo, ringGeo, barGeo, crossGeo, beaconGeo);

    for (const hp of ISLAND_HELIPADS) {
      const g = new THREE.Group();
      g.position.set(hp.x, hp.y, hp.z);

      const pad = new THREE.Mesh(padGeo, this.helipadConcreteMat);
      pad.position.y = 0.25;
      g.add(pad);

      const ring = new THREE.Mesh(ringGeo, this.helipadMarkingMat);
      ring.position.y = 0.53;
      g.add(ring);

      // Painted "H" center markings
      for (const hx of [-2.0, 2.0]) {
        const b = new THREE.Mesh(barGeo, this.helipadMarkingMat);
        b.position.set(hx, 0.54, 0);
        g.add(b);
      }
      const cross = new THREE.Mesh(crossGeo, this.helipadMarkingMat);
      cross.position.set(0, 0.54, 0);
      g.add(cross);

      // 8 green perimeter approach beacons
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const beacon = new THREE.Mesh(beaconGeo, this.greenNavMat);
        beacon.position.set(Math.cos(a) * 10.4, 0.65, Math.sin(a) * 10.4);
        g.add(beacon);
      }

      this.root.add(g);
      this.helipadGroups.push(g);
    }
  }

  private buildAircraft(ac: ActiveAircraftState): AircraftVisual {
    const spec = AIRCRAFT_CATEGORIES[ac.category];
    const primaryMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.liveryPrimaryHex),
      roughness: 0.32,
      metalness: 0.4,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.liveryAccentHex),
      roughness: 0.35,
      metalness: 0.3,
    });
    this.sharedMats.push(primaryMat, accentMat);

    const group = new THREE.Group();
    const gearGroup = new THREE.Group();
    group.add(gearGroup);

    if (spec.isVTOL) {
      // Helicopter fuselage, canopy, tail boom, skids, main & tail rotors
      const cabinGeo = new THREE.BoxGeometry(2.4, 2.1, 5.4);
      const noseGeo = new THREE.SphereGeometry(1.15, 10, 8);
      const tailGeo = new THREE.BoxGeometry(0.65, 0.72, 6.2);
      const finGeo = new THREE.BoxGeometry(0.22, 1.85, 1.2);
      const skidGeo = new THREE.BoxGeometry(0.18, 0.16, 4.8);
      const bladeGeo = new THREE.BoxGeometry(10.8, 0.08, 0.34);
      const tailBladeGeo = new THREE.BoxGeometry(0.08, 1.8, 0.22);
      this.sharedGeos.push(cabinGeo, noseGeo, tailGeo, finGeo, skidGeo, bladeGeo, tailBladeGeo);

      const cabin = new THREE.Mesh(cabinGeo, primaryMat);
      cabin.position.set(0, 1.8, 0);
      group.add(cabin);

      const nose = new THREE.Mesh(noseGeo, this.cockpitMat);
      nose.position.set(0, 1.7, 2.5);
      group.add(nose);

      const tail = new THREE.Mesh(tailGeo, accentMat);
      tail.position.set(0, 2.05, -4.6);
      group.add(tail);

      const fin = new THREE.Mesh(finGeo, accentMat);
      fin.position.set(0, 2.75, -7.2);
      group.add(fin);

      for (const sx of [-1.25, 1.25]) {
        const skid = new THREE.Mesh(skidGeo, this.darkMetalMat);
        skid.position.set(sx, 0.25, 0.2);
        gearGroup.add(skid);
      }

      const mainRotor = new THREE.Group();
      mainRotor.position.set(0, 3.25, 0);
      const b1 = new THREE.Mesh(bladeGeo, this.darkMetalMat);
      const b2 = new THREE.Mesh(bladeGeo, this.darkMetalMat);
      b2.rotation.y = Math.PI * 0.5;
      mainRotor.add(b1, b2);
      group.add(mainRotor);

      const tailRotor = new THREE.Group();
      tailRotor.position.set(0.45, 2.75, -7.2);
      const tb = new THREE.Mesh(tailBladeGeo, this.darkMetalMat);
      tailRotor.add(tb);
      group.add(tailRotor);

      this.root.add(group);
      return { group, gearGroup, mainRotor, tailRotor };
    }

    // Fixed-wing aircraft composite model
    const radius = Math.max(0.95, spec.lengthM * 0.048);
    const bodyLen = spec.lengthM * 0.82;
    const fuseGeo = new THREE.CylinderGeometry(radius, radius * 0.86, bodyLen, 12);
    fuseGeo.rotateX(Math.PI * 0.5);
    const noseGeo = new THREE.ConeGeometry(radius, spec.lengthM * 0.16, 12);
    noseGeo.rotateX(Math.PI * 0.5);
    const wingGeo = new THREE.BoxGeometry(spec.wingspanM, 0.42, spec.lengthM * 0.15);
    const hStabGeo = new THREE.BoxGeometry(spec.wingspanM * 0.34, 0.28, spec.lengthM * 0.09);
    const vStabGeo = new THREE.BoxGeometry(0.45, spec.lengthM * 0.18, spec.lengthM * 0.13);
    const engGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.38, spec.lengthM * 0.1, 10);
    engGeo.rotateX(Math.PI * 0.5);
    const gearStrutGeo = new THREE.CylinderGeometry(0.18, 0.18, 2.1, 6);
    const navGeo = new THREE.SphereGeometry(0.32, 6, 6);
    this.sharedGeos.push(fuseGeo, noseGeo, wingGeo, hStabGeo, vStabGeo, engGeo, gearStrutGeo, navGeo);

    const fuse = new THREE.Mesh(fuseGeo, primaryMat);
    fuse.position.set(0, 2.8, 0);
    group.add(fuse);

    const nose = new THREE.Mesh(noseGeo, accentMat);
    nose.position.set(0, 2.8, bodyLen * 0.5 + spec.lengthM * 0.08);
    group.add(nose);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.35, radius * 0.55, radius * 1.4), this.cockpitMat);
    this.sharedGeos.push(cockpit.geometry);
    cockpit.position.set(0, 2.8 + radius * 0.55, bodyLen * 0.44);
    group.add(cockpit);

    const wing = new THREE.Mesh(wingGeo, primaryMat);
    wing.position.set(0, 2.45, spec.lengthM * 0.04);
    group.add(wing);

    const hStab = new THREE.Mesh(hStabGeo, primaryMat);
    hStab.position.set(0, 3.05, -bodyLen * 0.44);
    group.add(hStab);

    const vStab = new THREE.Mesh(vStabGeo, accentMat);
    vStab.position.set(0, 2.8 + spec.lengthM * 0.11, -bodyLen * 0.44);
    group.add(vStab);

    const engineOffsets =
      spec.engineCount === 4
        ? [-spec.wingspanM * 0.22, -spec.wingspanM * 0.36, spec.wingspanM * 0.22, spec.wingspanM * 0.36]
        : [-spec.wingspanM * 0.22, spec.wingspanM * 0.22];
    for (const ex of engineOffsets) {
      const eng = new THREE.Mesh(engGeo, this.darkMetalMat);
      eng.position.set(ex, 1.85, spec.lengthM * 0.09);
      group.add(eng);
    }

    const leftNav = new THREE.Mesh(navGeo, this.redNavMat);
    leftNav.position.set(-spec.wingspanM * 0.5, 2.55, spec.lengthM * 0.04);
    const rightNav = new THREE.Mesh(navGeo, this.greenNavMat);
    rightNav.position.set(spec.wingspanM * 0.5, 2.55, spec.lengthM * 0.04);
    group.add(leftNav, rightNav);

    // Retractable tricycle landing gear
    for (const [gx, gz] of [[0, bodyLen * 0.36], [-radius * 1.5, -0.8], [radius * 1.5, -0.8]]) {
      const strut = new THREE.Mesh(gearStrutGeo, this.darkMetalMat);
      strut.position.set(gx, 1.05, gz);
      gearGroup.add(strut);
    }

    this.root.add(group);
    return { group, gearGroup };
  }

  private buildGSE(v: GroundSupportVehicleState): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.colorHex),
      roughness: 0.45,
      metalness: 0.3,
    });
    this.sharedMats.push(mat);

    const len = v.kind === 'passenger_bus' || v.kind === 'fuel_tanker' || v.kind === 'fire_rescue_arff' ? 8.6 : 4.8;
    const h = v.kind === 'passenger_bus' || v.kind === 'catering_truck' ? 2.9 : 2.1;
    const bodyGeo = new THREE.BoxGeometry(2.45, h, len);
    const cabGeo = new THREE.BoxGeometry(2.2, 0.85, 1.2);
    this.sharedGeos.push(bodyGeo, cabGeo);

    const body = new THREE.Mesh(bodyGeo, mat);
    body.position.y = h * 0.5 + 0.45;
    g.add(body);

    const cab = new THREE.Mesh(cabGeo, this.cockpitMat);
    cab.position.set(0, h * 0.65 + 0.45, len * 0.38);
    g.add(cab);

    this.root.add(g);
    return g;
  }

  public update(atc: AviationATCManager, playerX: number, playerZ: number): void {
    const visibleAcRadiusSq = 9500 * 9500;
    for (const ac of atc.getAircraft()) {
      let vis = this.aircraftMeshes.get(ac.id);
      if (!vis) {
        vis = this.buildAircraft(ac);
        this.aircraftMeshes.set(ac.id, vis);
      }

      const dSq = (ac.x - playerX) ** 2 + (ac.z - playerZ) ** 2;
      vis.group.visible = dSq < visibleAcRadiusSq;
      if (!vis.group.visible) continue;

      vis.group.position.set(ac.x, ac.y, ac.z);
      vis.group.rotation.order = 'YXZ';
      vis.group.rotation.y = ac.headingRad;
      vis.group.rotation.x = -ac.pitchRad;
      vis.group.rotation.z = ac.rollRad;
      vis.gearGroup.visible = ac.gearDeployed;

      if (vis.mainRotor) vis.mainRotor.rotation.y = ac.rotorAngleRad;
      if (vis.tailRotor) vis.tailRotor.rotation.x = ac.rotorAngleRad * 2.2;
    }

    // Ground support vehicles visible when near UrbanVerse Airport
    const nearAirport = (playerX - -17400) ** 2 + (playerZ - -2400) ** 2 < 2400 * 2400;
    for (const v of atc.getGroundSupportVehicles()) {
      let mesh = this.gseMeshes.get(v.id);
      if (!mesh) {
        mesh = this.buildGSE(v);
        this.gseMeshes.set(v.id, mesh);
      }
      mesh.visible = nearAirport;
      if (!nearAirport) continue;
      mesh.position.set(v.x, v.y, v.z);
      mesh.rotation.y = v.headingRad;
    }

    // Distance-cull island helipads
    for (const hp of this.helipadGroups) {
      const dSq = (hp.position.x - playerX) ** 2 + (hp.position.z - playerZ) ** 2;
      hp.visible = dSq < 2600 * 2600;
    }
  }

  public dispose(): void {
    this.root.parent?.remove(this.root);
    for (const g of this.sharedGeos) g.dispose();
    for (const m of this.sharedMats) m.dispose();
    this.aircraftMeshes.clear();
    this.gseMeshes.clear();
    this.helipadGroups.length = 0;
  }
}
