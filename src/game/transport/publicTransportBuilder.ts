import * as THREE from 'three';
import {
  ActiveBusVehicleState,
  ActiveTaxiVehicleState,
  BusVehicleCategory,
  PUBLIC_BUS_STOPS,
  PublicBusStop,
  PublicTransportSimulationEngine,
  TAXI_STANDS,
  TaxiStandDefinition,
  globalPublicTransportEngine,
} from './publicTransportNetwork';

// ============================================================================
// PHASE 34 — 3D VISUAL SYSTEM FOR PUBLIC BUSES, TAXIS, SHELTERS & TERMINALS
// Composite multi-part Three.js models with distance LOD & clean dispose().
// ============================================================================

interface BusVisualRig {
  id: string;
  group: THREE.Group;
  doorMesh: THREE.Mesh;
  wheelMeshes: THREE.Mesh[];
}

interface TaxiVisualRig {
  id: string;
  group: THREE.Group;
  roofSignMat: THREE.MeshStandardMaterial;
}

export class PublicTransportVisualSystem {
  public readonly root = new THREE.Group();
  private readonly engine: PublicTransportSimulationEngine;
  private readonly busRigs = new Map<string, BusVisualRig>();
  private readonly taxiRigs = new Map<string, TaxiVisualRig>();
  private readonly facilityGroups: Array<{ group: THREE.Group; x: number; z: number; isMajor: boolean }> = [];
  private readonly sharedGeometries: THREE.BufferGeometry[] = [];
  private readonly sharedMaterials: THREE.Material[] = [];

  constructor(
    parentScene: THREE.Scene,
    engine: PublicTransportSimulationEngine = globalPublicTransportEngine
  ) {
    this.engine = engine;
    this.root.name = 'phase34_public_transport_system';
    this.buildBusStopStructures();
    this.buildTaxiStands();
    this.buildActiveBusMeshes();
    this.buildActiveTaxiMeshes();
    parentScene.add(this.root);
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.sharedGeometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.sharedMaterials.push(m);
    return m;
  }

  private buildBusStopStructures(): void {
    const steelMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.65 })
    );
    const glassMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.48,
      })
    );
    const roofMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.55 })
    );
    const benchMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72, metalness: 0.08 })
    );
    const totemSignMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0369a1,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    const rampMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.75, metalness: 0.05 })
    );
    const boothMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.2 })
    );

    const poleGeo = this.trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 2.75, 8));
    const signGeo = this.trackGeo(new THREE.BoxGeometry(0.7, 0.48, 0.1));
    const benchGeo = this.trackGeo(new THREE.BoxGeometry(2.1, 0.1, 0.52));
    const shelterRoofGeo = this.trackGeo(new THREE.BoxGeometry(4.4, 0.14, 1.85));
    const backGlassGeo = this.trackGeo(new THREE.BoxGeometry(4.1, 2.15, 0.08));
    const pillarGeo = this.trackGeo(new THREE.BoxGeometry(0.11, 2.45, 0.11));
    const terminalCanopyGeo = this.trackGeo(new THREE.BoxGeometry(11.5, 0.24, 4.4));
    const ticketBoothGeo = this.trackGeo(new THREE.BoxGeometry(3.4, 2.65, 2.1));
    const rampGeo = this.trackGeo(new THREE.BoxGeometry(1.5, 0.06, 1.1));

    for (const stop of PUBLIC_BUS_STOPS) {
      const grp = this.createStopGroup(stop, {
        steelMat,
        glassMat,
        roofMat,
        benchMat,
        totemSignMat,
        rampMat,
        boothMat,
        poleGeo,
        signGeo,
        benchGeo,
        shelterRoofGeo,
        backGlassGeo,
        pillarGeo,
        terminalCanopyGeo,
        ticketBoothGeo,
        rampGeo,
      });
      this.root.add(grp);
      this.facilityGroups.push({
        group: grp,
        x: stop.x,
        z: stop.z,
        isMajor: stop.facilityType === 'major_terminal' || stop.facilityType === 'intercity_station',
      });
    }
  }

  private createStopGroup(
    stop: PublicBusStop,
    assets: {
      steelMat: THREE.Material;
      glassMat: THREE.Material;
      roofMat: THREE.Material;
      benchMat: THREE.Material;
      totemSignMat: THREE.Material;
      rampMat: THREE.Material;
      boothMat: THREE.Material;
      poleGeo: THREE.BufferGeometry;
      signGeo: THREE.BufferGeometry;
      benchGeo: THREE.BufferGeometry;
      shelterRoofGeo: THREE.BufferGeometry;
      backGlassGeo: THREE.BufferGeometry;
      pillarGeo: THREE.BufferGeometry;
      terminalCanopyGeo: THREE.BufferGeometry;
      ticketBoothGeo: THREE.BufferGeometry;
      rampGeo: THREE.BufferGeometry;
    }
  ): THREE.Group {
    const g = new THREE.Group();
    g.name = `bus_facility_${stop.id}`;
    g.position.set(stop.x, stop.y, stop.z);
    g.rotation.y = stop.headingRad;

    // Route totem pole + illuminated route board
    const pole = new THREE.Mesh(assets.poleGeo, assets.steelMat);
    pole.position.set(2.5, 1.38, 0.35);
    g.add(pole);

    const sign = new THREE.Mesh(assets.signGeo, assets.totemSignMat);
    sign.position.set(2.5, 2.55, 0.35);
    g.add(sign);

    if (stop.wheelchairAccessible) {
      const ramp = new THREE.Mesh(assets.rampGeo, assets.rampMat);
      ramp.position.set(-2.3, 0.03, 0.65);
      g.add(ramp);
    }

    if (
      (stop.facilityType === 'major_terminal' || stop.facilityType === 'intercity_station') &&
      stop.id !== 'bus_stop_ocean_central'
    ) {
      const canopy = new THREE.Mesh(assets.terminalCanopyGeo, assets.roofMat);
      canopy.position.set(0, 3.65, -0.8);
      canopy.castShadow = true;
      g.add(canopy);

      for (const px of [-5.1, -1.6, 1.6, 5.1]) {
        const col = new THREE.Mesh(assets.pillarGeo, assets.steelMat);
        col.scale.y = 1.48;
        col.position.set(px, 1.82, -2.5);
        g.add(col);
      }

      if (stop.hasTicketCounter) {
        const booth = new THREE.Mesh(assets.ticketBoothGeo, assets.boothMat);
        booth.position.set(-3.2, 1.33, -1.5);
        booth.castShadow = true;
        g.add(booth);
      }

      const bench1 = new THREE.Mesh(assets.benchGeo, assets.benchMat);
      bench1.position.set(1.2, 0.52, -1.4);
      const bench2 = new THREE.Mesh(assets.benchGeo, assets.benchMat);
      bench2.position.set(3.7, 0.52, -1.4);
      g.add(bench1, bench2);
    } else if (stop.hasShelter) {
      const roof = new THREE.Mesh(assets.shelterRoofGeo, assets.roofMat);
      roof.position.set(0, 2.48, -0.6);
      roof.castShadow = true;
      g.add(roof);

      const glass = new THREE.Mesh(assets.backGlassGeo, assets.glassMat);
      glass.position.set(0, 1.28, -1.35);
      g.add(glass);

      for (const px of [-2.0, 2.0]) {
        const p = new THREE.Mesh(assets.pillarGeo, assets.steelMat);
        p.position.set(px, 1.24, -1.35);
        g.add(p);
      }

      if (stop.hasBenches) {
        const bench = new THREE.Mesh(assets.benchGeo, assets.benchMat);
        bench.position.set(0, 0.48, -0.95);
        g.add(bench);
      }
    } else if (stop.hasBenches) {
      const bench = new THREE.Mesh(assets.benchGeo, assets.benchMat);
      bench.position.set(0, 0.48, -0.5);
      g.add(bench);
    }

    return g;
  }

  private buildTaxiStands(): void {
    const poleMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 })
    );
    const signMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.5,
        roughness: 0.3,
      })
    );
    const curbMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.72 })
    );

    const poleGeo = this.trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 2.6, 8));
    const boardGeo = this.trackGeo(new THREE.BoxGeometry(0.82, 0.36, 0.1));
    const stripGeo = this.trackGeo(new THREE.BoxGeometry(0.28, 0.05, 5.4));

    for (const stand of TAXI_STANDS) {
      const g = this.createTaxiStandMesh(stand, poleGeo, boardGeo, stripGeo, poleMat, signMat, curbMat);
      this.root.add(g);
      this.facilityGroups.push({ group: g, x: stand.x, z: stand.z, isMajor: false });
    }
  }

  private createTaxiStandMesh(
    stand: TaxiStandDefinition,
    poleGeo: THREE.BufferGeometry,
    boardGeo: THREE.BufferGeometry,
    stripGeo: THREE.BufferGeometry,
    poleMat: THREE.Material,
    signMat: THREE.Material,
    curbMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    g.name = `taxi_stand_${stand.id}`;
    g.position.set(stand.x, stand.y, stand.z);
    g.rotation.y = stand.headingRad;

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(0, 1.3, 0);
    const board = new THREE.Mesh(boardGeo, signMat);
    board.position.set(0, 2.48, 0);
    const curb = new THREE.Mesh(stripGeo, curbMat);
    curb.position.set(0.75, 0.03, 0);
    g.add(pole, board, curb);
    return g;
  }

  private buildBusModel(bus: ActiveBusVehicleState): BusVisualRig {
    const g = new THREE.Group();
    g.name = `public_${bus.id}`;

    const isMini = bus.busCategory === 'mini_bus';
    const isCoach =
      bus.busCategory === 'intercity_coach' ||
      bus.busCategory === 'express_bus' ||
      bus.busCategory === 'tourist_coach';
    const length = isMini ? 6.4 : isCoach ? 11.4 : 9.4;
    const height = isMini ? 2.25 : isCoach ? 2.95 : 2.55;
    const width = isMini ? 2.15 : 2.55;

    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.25 })
    );
    const liveryMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: bus.colorNum, roughness: 0.34, metalness: 0.35 })
    );
    const accentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: bus.accentHex,
        emissive: bus.accentHex,
        emissiveIntensity: 0.28,
        roughness: 0.3,
      })
    );
    const glassMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.85 })
    );
    const tireMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 })
    );
    const headMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfef08a,
        emissiveIntensity: 0.75,
      })
    );
    const tailMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.65,
      })
    );

    const chassis = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(width, height, length)), bodyMat);
    chassis.position.y = 0.52 + height * 0.5;
    chassis.castShadow = true;
    g.add(chassis);

    const liveryBand = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(width + 0.05, height * 0.34, length + 0.04)),
      liveryMat
    );
    liveryBand.position.y = 0.52 + height * 0.26;
    g.add(liveryBand);

    const windows = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(width + 0.06, height * 0.36, length * 0.84)),
      glassMat
    );
    windows.position.y = 0.52 + height * 0.68;
    g.add(windows);

    const windshield = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(width * 0.88, height * 0.44, 0.12)),
      glassMat
    );
    windshield.position.set(0, 0.52 + height * 0.62, length * 0.5 + 0.02);
    g.add(windshield);

    const destBoard = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(width * 0.65, 0.28, 0.14)),
      accentMat
    );
    destBoard.position.set(0, 0.52 + height * 0.9, length * 0.5 + 0.03);
    g.add(destBoard);

    // Electric battery / HVAC roof pod
    const roofPod = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(width * 0.58, 0.26, length * 0.45)),
      liveryMat
    );
    roofPod.position.set(0, 0.52 + height + 0.12, -length * 0.05);
    g.add(roofPod);

    // Animated passenger entry door on curb side (+X)
    const doorMesh = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.1, height * 0.72, 1.15)),
      accentMat
    );
    doorMesh.position.set(width * 0.5 + 0.03, 0.52 + height * 0.38, length * 0.3);
    g.add(doorMesh);

    // Headlights & Taillights
    const lightGeo = this.trackGeo(new THREE.BoxGeometry(0.36, 0.2, 0.1));
    for (const lx of [-width * 0.34, width * 0.34]) {
      const head = new THREE.Mesh(lightGeo, headMat);
      head.position.set(lx, 0.9, length * 0.5 + 0.04);
      const tail = new THREE.Mesh(lightGeo, tailMat);
      tail.position.set(lx, 0.95, -length * 0.5 - 0.04);
      g.add(head, tail);
    }

    const wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 12));
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMeshes: THREE.Mesh[] = [];
    const axles = isCoach ? [-length * 0.34, -length * 0.12, length * 0.32] : [-length * 0.32, length * 0.32];
    for (const wx of [-width * 0.49, width * 0.49]) {
      for (const wz of axles) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.46, wz);
        g.add(w);
        wheelMeshes.push(w);
      }
    }

    g.position.set(bus.x, bus.y, bus.z);
    g.rotation.y = bus.heading;
    this.root.add(g);
    return { id: bus.id, group: g, doorMesh, wheelMeshes };
  }

  private buildActiveBusMeshes(): void {
    for (const bus of this.engine.getActiveBuses()) {
      this.busRigs.set(bus.id, this.buildBusModel(bus));
    }
  }

  private buildTaxiModel(taxi: ActiveTaxiVehicleState): TaxiVisualRig {
    const g = new THREE.Group();
    g.name = `public_${taxi.id}`;

    const primaryColor =
      taxi.serviceCategory === 'airport_taxi'
        ? 0xf59e0b
        : taxi.serviceCategory === 'regional_taxi'
          ? 0xfbbf24
          : 0xfacc15;
    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.28, metalness: 0.35 })
    );
    const checkerMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 })
    );
    const glassMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.14, metalness: 0.82 })
    );
    const tireMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 })
    );
    const roofSignMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    );

    const lowerBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.92, 0.72, 4.45)), bodyMat);
    lowerBody.position.y = 0.68;
    lowerBody.castShadow = true;

    const cabin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.74, 0.62, 2.25)), glassMat);
    cabin.position.set(0, 1.24, -0.15);

    const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.66, 0.08, 1.95)), bodyMat);
    roof.position.set(0, 1.56, -0.15);

    const roofSign = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.68, 0.22, 0.32)), roofSignMat);
    roofSign.position.set(0, 1.7, -0.12);

    const checkerStripe = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(1.96, 0.12, 3.6)),
      checkerMat
    );
    checkerStripe.position.set(0, 0.72, 0);

    g.add(lowerBody, cabin, roof, roofSign, checkerStripe);

    const wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10));
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.94, 0.94]) {
      for (const wz of [-1.35, 1.35]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.34, wz);
        g.add(w);
      }
    }

    g.position.set(taxi.x, taxi.y, taxi.z);
    g.rotation.y = taxi.heading;
    this.root.add(g);
    return { id: taxi.id, group: g, roofSignMat };
  }

  private buildActiveTaxiMeshes(): void {
    for (const taxi of this.engine.getActiveTaxis()) {
      this.taxiRigs.set(taxi.id, this.buildTaxiModel(taxi));
    }
  }

  public update(
    dtSec: number,
    gameHour: number,
    playerPos: { x: number; z: number },
    nsSignalState?: 'green' | 'amber' | 'yellow' | 'red'
  ): void {
    this.engine.step(dtSec, gameHour, playerPos, nsSignalState);

    // Distance-based visibility LOD for facilities
    for (const fac of this.facilityGroups) {
      const dist = Math.hypot(fac.x - playerPos.x, fac.z - playerPos.z);
      fac.group.visible = dist < (fac.isMajor ? 1400 : 750);
    }

    // Sync active buses
    for (const bus of this.engine.getActiveBuses()) {
      const rig = this.busRigs.get(bus.id);
      if (!rig) continue;
      const dist = Math.hypot(bus.x - playerPos.x, bus.z - playerPos.z);
      rig.group.visible = dist < 1100;
      if (!rig.group.visible) continue;
      rig.group.position.set(bus.x, bus.y, bus.z);
      rig.group.rotation.y = bus.heading;
      // Slide door open smoothly during boarding dwell
      const targetDoorZ = bus.doorsOpen ? 1.85 : 2.8;
      rig.doorMesh.position.z += (targetDoorZ - rig.doorMesh.position.z) * Math.min(1, dtSec * 8);
      if (bus.speedMps > 0.2) {
        const rot = (bus.speedMps * dtSec) / 0.46;
        for (const w of rig.wheelMeshes) {
          w.rotation.x += rot;
        }
      }
    }

    // Sync active taxis
    for (const taxi of this.engine.getActiveTaxis()) {
      const rig = this.taxiRigs.get(taxi.id);
      if (!rig) continue;
      const dist = Math.hypot(taxi.x - playerPos.x, taxi.z - playerPos.z);
      rig.group.visible = dist < 850;
      if (!rig.group.visible) continue;
      rig.group.position.set(taxi.x, taxi.y, taxi.z);
      rig.group.rotation.y = taxi.heading;
      rig.roofSignMat.emissiveIntensity = taxi.occupied ? 0.25 : 0.9;
    }
  }

  public dispose(): void {
    this.root.parent?.remove(this.root);
    for (const g of this.sharedGeometries) g.dispose();
    for (const m of this.sharedMaterials) m.dispose();
    this.sharedGeometries.length = 0;
    this.sharedMaterials.length = 0;
    this.busRigs.clear();
    this.taxiRigs.clear();
    this.facilityGroups.length = 0;
  }
}
