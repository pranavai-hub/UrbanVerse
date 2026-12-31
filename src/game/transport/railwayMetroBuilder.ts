/**
 * PROJECT URBANVERSE — PHASE 31: 3D RAILWAY & METRO VISUAL SYSTEM
 *
 * Builds multi-part composite Three.js train consists for all 6 train categories
 * (intercity, regional, metro, commuter, freight, maintenance), coupled bogie-aligned
 * cars that bend smoothly along 3D curves/slopes, animated sliding doors, and
 * level crossing barrier arms. Cleanly disposes all GPU geometries and materials.
 */

import * as THREE from 'three';
import {
  ActiveTrainState,
  RAIL_LEVEL_CROSSINGS,
  RailwaySimulationEngine,
  TRAIN_CATEGORIES,
  TrainCategory,
  sampleCorridorAtDistance,
} from './railwayMetroNetwork';
import { sampleBiomeAndHeight } from '../world/islandGeography';

interface TrainCarVisual {
  group: THREE.Group;
  leftDoor?: THREE.Mesh;
  rightDoor?: THREE.Mesh;
}

interface TrainConsistVisual {
  trainId: string;
  category: TrainCategory;
  carLengthM: number;
  cars: TrainCarVisual[];
}

interface CrossingVisual {
  crossingId: string;
  group: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  warningLightMat: THREE.MeshStandardMaterial;
}

export class RailwayVisualSystem {
  private readonly root = new THREE.Group();
  private readonly consists = new Map<string, TrainConsistVisual>();
  private readonly crossings = new Map<string, CrossingVisual>();
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly sharedMats: THREE.Material[] = [];

  private readonly bogieGeo: THREE.BoxGeometry;
  private readonly wheelGeo: THREE.CylinderGeometry;
  private readonly pantographGeo: THREE.BoxGeometry;
  private readonly containerGeo: THREE.BoxGeometry;
  private readonly headlightGeo: THREE.BoxGeometry;

  private readonly darkSteelMat: THREE.MeshStandardMaterial;
  private readonly glassMat: THREE.MeshStandardMaterial;
  private readonly headlightMat: THREE.MeshStandardMaterial;
  private readonly tailLightMat: THREE.MeshStandardMaterial;
  private readonly containerColors: THREE.MeshStandardMaterial[];
  private readonly crossingPostMat: THREE.MeshStandardMaterial;
  private readonly crossingArmMat: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    this.root.name = 'UrbanverseRailwayVisuals';
    scene.add(this.root);

    this.bogieGeo = new THREE.BoxGeometry(2.4, 0.55, 3.2);
    this.wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 2.75, 10);
    this.wheelGeo.rotateZ(Math.PI * 0.5);
    this.pantographGeo = new THREE.BoxGeometry(1.4, 0.75, 1.8);
    this.containerGeo = new THREE.BoxGeometry(2.6, 2.55, 12.2);
    this.headlightGeo = new THREE.BoxGeometry(0.42, 0.28, 0.14);
    this.sharedGeos.push(
      this.bogieGeo,
      this.wheelGeo,
      this.pantographGeo,
      this.containerGeo,
      this.headlightGeo
    );

    this.darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.55 });
    this.glassMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.15,
      metalness: 0.75,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.35,
    });
    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff7cc,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    this.tailLightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    });
    this.containerColors = [
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.65, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65, metalness: 0.25 }),
    ];
    this.crossingPostMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
    this.crossingArmMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, metalness: 0.2 });

    this.sharedMats.push(
      this.darkSteelMat,
      this.glassMat,
      this.headlightMat,
      this.tailLightMat,
      ...this.containerColors,
      this.crossingPostMat,
      this.crossingArmMat
    );

    this.buildLevelCrossings();
  }

  private buildLevelCrossings(): void {
    const postGeo = new THREE.CylinderGeometry(0.16, 0.2, 3.8, 8);
    const armGeo = new THREE.BoxGeometry(0.14, 0.16, 6.2);
    const lampGeo = new THREE.SphereGeometry(0.24, 8, 6);
    this.sharedGeos.push(postGeo, armGeo, lampGeo);

    for (const lxc of RAIL_LEVEL_CROSSINGS) {
      const group = new THREE.Group();
      const groundY = Math.max(1.2, sampleBiomeAndHeight(lxc.x, lxc.z).height);
      group.position.set(lxc.x, groundY, lxc.z);
      group.rotation.y = lxc.yawRad;

      const warnMat = new THREE.MeshStandardMaterial({
        color: 0x7f1d1d,
        emissive: 0xef4444,
        emissiveIntensity: 0.15,
        roughness: 0.3,
      });
      this.sharedMats.push(warnMat);

      const createGateSide = (side: -1 | 1): THREE.Group => {
        const post = new THREE.Mesh(postGeo, this.crossingPostMat);
        post.position.set(side * 5.2, 1.9, 0);
        group.add(post);

        const lamp = new THREE.Mesh(lampGeo, warnMat);
        lamp.position.set(side * 5.2, 3.55, 0);
        group.add(lamp);

        const pivot = new THREE.Group();
        pivot.position.set(side * 5.2, 1.35, 0);
        const arm = new THREE.Mesh(armGeo, this.crossingArmMat);
        arm.position.set(0, 0, -side * 3.1);
        pivot.add(arm);
        group.add(pivot);
        return pivot;
      };

      const leftArmPivot = createGateSide(-1);
      const rightArmPivot = createGateSide(1);
      this.root.add(group);
      this.crossings.set(lxc.id, {
        crossingId: lxc.id,
        group,
        leftArmPivot,
        rightArmPivot,
        warningLightMat: warnMat,
      });
    }
  }

  private buildConsist(train: ActiveTrainState): TrainConsistVisual {
    const spec = TRAIN_CATEGORIES[train.category];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.primaryColorHex),
      roughness: 0.38,
      metalness: 0.35,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.accentColorHex),
      roughness: 0.35,
      metalness: 0.3,
    });
    this.sharedMats.push(bodyMat, accentMat);

    const carGeo = new THREE.BoxGeometry(spec.carWidthM, spec.carHeightM * 0.74, spec.carLengthM - 1.1);
    const roofGeo = new THREE.BoxGeometry(spec.carWidthM * 0.88, 0.45, spec.carLengthM - 1.6);
    const stripeGeo = new THREE.BoxGeometry(spec.carWidthM + 0.06, 0.52, spec.carLengthM - 1.05);
    const windowStripGeo = new THREE.BoxGeometry(spec.carWidthM + 0.05, 0.92, spec.carLengthM - 3.2);
    const doorGeo = new THREE.BoxGeometry(0.12, 1.95, 1.35);
    const flatbedGeo = new THREE.BoxGeometry(spec.carWidthM, 0.55, spec.carLengthM - 0.9);
    this.sharedGeos.push(carGeo, roofGeo, stripeGeo, windowStripGeo, doorGeo, flatbedGeo);

    const cars: TrainCarVisual[] = [];
    for (let i = 0; i < train.carCount; i++) {
      const carGroup = new THREE.Group();
      const isLead = i === 0;
      const isTail = i === train.carCount - 1;
      const isFreightWagon = train.category === 'freight' && i > 0;

      // Twin bogies & wheelsets
      for (const bz of [-spec.carLengthM * 0.32, spec.carLengthM * 0.32]) {
        const bogie = new THREE.Mesh(this.bogieGeo, this.darkSteelMat);
        bogie.position.set(0, 0.52, bz);
        carGroup.add(bogie);
        const wheel = new THREE.Mesh(this.wheelGeo, this.darkSteelMat);
        wheel.position.set(0, 0.48, bz);
        carGroup.add(wheel);
      }

      let leftDoor: THREE.Mesh | undefined;
      let rightDoor: THREE.Mesh | undefined;

      if (isFreightWagon) {
        const deck = new THREE.Mesh(flatbedGeo, this.darkSteelMat);
        deck.position.set(0, 1.05, 0);
        carGroup.add(deck);

        const contMat = this.containerColors[(i + train.id.length) % this.containerColors.length];
        const container = new THREE.Mesh(this.containerGeo, contMat);
        container.position.set(0, 2.55, 0);
        carGroup.add(container);
      } else {
        const body = new THREE.Mesh(carGeo, bodyMat);
        body.position.set(0, 0.85 + spec.carHeightM * 0.37, 0);
        carGroup.add(body);

        const roof = new THREE.Mesh(roofGeo, this.darkSteelMat);
        roof.position.set(0, 0.85 + spec.carHeightM * 0.74 + 0.18, 0);
        carGroup.add(roof);

        const stripe = new THREE.Mesh(stripeGeo, accentMat);
        stripe.position.set(0, 1.55, 0);
        carGroup.add(stripe);

        const windows = new THREE.Mesh(windowStripGeo, this.glassMat);
        windows.position.set(0, 2.48, 0);
        carGroup.add(windows);

        if (spec.electrification === 'catenary' && (isLead || i % 2 === 0)) {
          const panto = new THREE.Mesh(this.pantographGeo, this.darkSteelMat);
          panto.position.set(0, 0.85 + spec.carHeightM * 0.74 + 0.65, 0);
          carGroup.add(panto);
        }

        if (spec.passengerCapacity > 0) {
          leftDoor = new THREE.Mesh(doorGeo, accentMat);
          leftDoor.position.set(-spec.carWidthM * 0.5 - 0.04, 1.9, 0);
          carGroup.add(leftDoor);

          rightDoor = new THREE.Mesh(doorGeo, accentMat);
          rightDoor.position.set(spec.carWidthM * 0.5 + 0.04, 1.9, 0);
          carGroup.add(rightDoor);
        }

        if (isLead || isTail) {
          const endZ = isLead ? (spec.carLengthM - 1.0) * 0.5 : -(spec.carLengthM - 1.0) * 0.5;
          const lampMat = isLead ? this.headlightMat : this.tailLightMat;
          for (const lx of [-0.95, 0.95]) {
            const lamp = new THREE.Mesh(this.headlightGeo, lampMat);
            lamp.position.set(lx, 1.45, endZ);
            carGroup.add(lamp);
          }
        }
      }

      this.root.add(carGroup);
      cars.push({ group: carGroup, leftDoor, rightDoor });
    }

    return {
      trainId: train.id,
      category: train.category,
      carLengthM: spec.carLengthM,
      cars,
    };
  }

  public update(
    engine: RailwaySimulationEngine,
    playerX: number,
    playerZ: number,
    elapsedSec: number
  ): void {
    const trains = engine.getTrains();
    const visibleRadiusSq = 2800 * 2800;

    for (const train of trains) {
      let visual = this.consists.get(train.id);
      if (!visual) {
        visual = this.buildConsist(train);
        this.consists.set(train.id, visual);
      }

      const dx = train.x - playerX;
      const dz = train.z - playerZ;
      const isVisible = dx * dx + dz * dz < visibleRadiusSq && train.profile !== 'underground';

      for (let i = 0; i < visual.cars.length; i++) {
        const car = visual.cars[i];
        car.group.visible = isVisible;
        if (!isVisible) continue;

        // Place each coupled carriage along exact track arc-length behind lead car
        const carDist = train.distanceM - train.direction * i * (visual.carLengthM + 0.65);
        const sample = sampleCorridorAtDistance(train.corridorId, carDist);
        car.group.position.set(sample.x, sample.y + 0.15, sample.z);
        car.group.rotation.order = 'YXZ';
        car.group.rotation.y = train.direction === 1 ? sample.headingRad : sample.headingRad + Math.PI;
        car.group.rotation.x = -(train.direction === 1 ? sample.pitchRad : -sample.pitchRad);

        if (car.leftDoor && car.rightDoor) {
          const slide = train.doorOpenFraction * 1.05;
          car.leftDoor.position.z = slide;
          car.rightDoor.position.z = slide;
        }
      }
    }

    // Update dynamic level crossing barriers & flashing warning lamps
    for (const cState of engine.getCrossingStates()) {
      const cv = this.crossings.get(cState.crossingId);
      if (!cv) continue;
      const dSq = (cv.group.position.x - playerX) ** 2 + (cv.group.position.z - playerZ) ** 2;
      cv.group.visible = dSq < 1800 * 1800;
      if (!cv.group.visible) continue;

      const armRot = Math.PI * 0.5 - cState.gateAngleRad; // 0 = horizontal closed, PI/2 = raised open
      cv.leftArmPivot.rotation.x = armRot;
      cv.rightArmPivot.rotation.x = -armRot;
      const flash = cState.state === 'open' ? 0.12 : Math.sin(elapsedSec * 9.0) > 0 ? 2.2 : 0.25;
      cv.warningLightMat.emissiveIntensity = flash;
    }
  }

  public dispose(): void {
    this.root.parent?.remove(this.root);
    for (const g of this.sharedGeos) g.dispose();
    for (const m of this.sharedMats) m.dispose();
    this.consists.clear();
    this.crossings.clear();
  }
}
