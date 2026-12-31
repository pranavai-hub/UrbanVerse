import * as THREE from 'three';
import {
  GENERATED_IRONRIDGE_BUILDINGS,
  IRONRIDGE_12_DISTRICTS,
  IRONRIDGE_BUS_STOPS,
  IRONRIDGE_LANDMARK_BUILDINGS,
  ironridgeOperations,
} from './ironridgeIndustrial';
import { TrafficSignalHead } from './viceBayBuilder';

export interface IronridgeSceneHandles {
  rootGroup: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  streetLightBulbMaterial: THREE.MeshStandardMaterial;
  trafficSignals: TrafficSignalHead[];
  hingeDoorMeshes: Map<string, THREE.Object3D>;
  update: (playerX: number, playerZ: number, nightFactor: number, elapsed: number) => void;
}

const BASE_Y = 6.0; // Ironridge Industrial Zone plateau elevation

function createIndustrialFacadeTexture(
  baseHex: string,
  windowLitHex: string,
  stripeHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture(null as unknown as HTMLCanvasElement);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Corrugated steel vertical ribs
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    for (let x = 0; x < 256; x += 8) {
      ctx.fillRect(x, 0, 3, 256);
    }

    // Horizontal structural girder bands & hazard safety stripe
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, 212, 256, 12);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
    for (let y = 0; y < 256; y += 64) {
      ctx.fillRect(0, y, 256, 5);
    }

    // Industrial multi-pane factory windows
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 14 + col * 60;
        const wy = 16 + row * 62;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx - 2, wy - 2, 42, 34);
        const isLit = (row * 5 + col * 3) % 4 !== 0;
        ctx.fillStyle = isLit ? windowLitHex : '#1e293b';
        ctx.fillRect(wx, wy, 38, 30);
        // Window muntin crossbars
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx + 18, wy, 2, 30);
        ctx.fillRect(wx, wy + 14, 38, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * PHASE 14 — Constructs the complete 3D Ironridge Industrial Zone around (-1100, 6.0, -3300):
 * - 12 distinct industrial districts, heavy-vehicle concrete/asphalt roads, truck weigh station & loading bays
 * - Integrated Freight Railway Terminal: dual tracks, level crossings, gantry cranes & animated cargo train consist
 * - Multi-part industrial architecture: sawtooth factory roofs, blast furnace towers, chemical tank farms,
 *   high-voltage substation transformers, water clarification basins & state-linked emission plumes
 * - 15 enterable multi-room factories, warehouses, labs, power/water utilities & operations HQ with animated machinery
 * - 23 additional non-box industrial structures & green buffer perimeter belt
 */
export function buildIronridgeIndustrialZone(
  scene: THREE.Scene,
  maxAnisotropy: number
): IronridgeSceneHandles {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'ironridge_industrial_3d_zone';
  scene.add(rootGroup);

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [];
  const trafficSignals: TrafficSignalHead[] = [];
  const hingeDoorMeshes = new Map<string, THREE.Object3D>();

  // Animated machinery & environmental references updated per frame
  const animatedConveyorCrates: THREE.Mesh[] = [];
  const animatedRoboticArms: THREE.Object3D[] = [];
  const animatedClarifierArms: THREE.Object3D[] = [];
  const stackPlumeMeshes: THREE.Mesh[] = [];
  const stackPlumeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  // 1. Reinforced Industrial Concrete & Asphalt Apron at Y = 6.0m
  const apronGeo = new THREE.PlaneGeometry(500, 490);
  apronGeo.rotateX(-Math.PI / 2);
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.88,
    metalness: 0.08,
  });
  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.position.set(-1100, BASE_Y + 0.01, -3300);
  apronMesh.receiveShadow = true;
  rootGroup.add(apronMesh);

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.72,
    metalness: 0.12,
  });
  const laneLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const safetyWalkMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.8,
    metalness: 0.06,
  });
  const hazardStripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.42,
    metalness: 0.72,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.68,
  });
  const rustSteelMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    roughness: 0.62,
    metalness: 0.45,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.82,
    metalness: 0.08,
  });

  // 2. Heavy-Vehicle Industrial Road Grid (East-West & North-South Arterial Freight Corridors)
  const ewFreightRoads: Array<{ z: number; width: number; len: number }> = [
    { z: -3415, width: 18, len: 475 }, // North Foundry & Steelworks Freight Corridor
    { z: -3300, width: 20, len: 485 }, // Central Ironridge Intermodal & Logistics Boulevard
    { z: -3195, width: 18, len: 475 }, // South Utilities, R&D & Maintenance Avenue
  ];
  for (const rd of ewFreightRoads) {
    const geo = new THREE.PlaneGeometry(rd.len, rd.width);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(-1100, BASE_Y + 0.03, rd.z);
    mesh.receiveShadow = true;

    const lineGeo = new THREE.PlaneGeometry(rd.len - 16, 0.35);
    lineGeo.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeo, laneLineMat);
    line.position.set(-1100, BASE_Y + 0.04, rd.z);

    // Pedestrian-safe yellow-bordered worker walkways along road margins
    const swN = new THREE.Mesh(new THREE.BoxGeometry(rd.len, 0.14, 2.4), safetyWalkMat);
    swN.position.set(-1100, BASE_Y + 0.07, rd.z - rd.width / 2 - 1.2);
    const swS = new THREE.Mesh(new THREE.BoxGeometry(rd.len, 0.14, 2.4), safetyWalkMat);
    swS.position.set(-1100, BASE_Y + 0.07, rd.z + rd.width / 2 + 1.2);
    rootGroup.add(mesh, line, swN, swS);
  }

  const nsFreightRoads: Array<{ x: number; width: number; len: number }> = [
    { x: -1210, width: 18, len: 465 }, // West Engineering & Heavy Manufacturing Haul Road
    { x: -1100, width: 20, len: 480 }, // Central I-95 Industrial Spine & Weigh Station Corridor
    { x: -985, width: 18, len: 465 }, // East Warehouse, Auto Assembly & Maintenance Haul Road
  ];
  for (const rd of nsFreightRoads) {
    const geo = new THREE.PlaneGeometry(rd.width, rd.len);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(rd.x, BASE_Y + 0.034, -3300);
    mesh.receiveShadow = true;

    const lineGeo = new THREE.PlaneGeometry(0.35, rd.len - 16);
    lineGeo.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeo, laneLineMat);
    line.position.set(rd.x, BASE_Y + 0.044, -3300);

    const swW = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, rd.len), safetyWalkMat);
    swW.position.set(rd.x - rd.width / 2 - 1.2, BASE_Y + 0.07, -3300);
    const swE = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, rd.len), safetyWalkMat);
    swE.position.set(rd.x + rd.width / 2 + 1.2, BASE_Y + 0.07, -3300);
    rootGroup.add(mesh, line, swW, swE);
  }

  // 3. Integrated Freight Railway System (Dual Tracks, Level Crossings, Gantry Crane & Animated Cargo Train)
  const railBallastMat = new THREE.MeshStandardMaterial({
    color: 0x44403c,
    roughness: 0.92,
    metalness: 0.05,
  });
  const railTracksX = [-1088, -1080];
  for (const rx of railTracksX) {
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 470), railBallastMat);
    ballast.position.set(rx, BASE_Y + 0.09, -3300);
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 470), steelMat);
    leftRail.position.set(rx - 0.75, BASE_Y + 0.22, -3300);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 470), steelMat);
    rightRail.position.set(rx + 0.75, BASE_Y + 0.22, -3300);
    rootGroup.add(ballast, leftRail, rightRail);
  }

  // Elevated Concrete Cargo Loading Platform alongside Siding (-1073, -3364)
  const cargoPlatform = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.1, 58), concreteMat);
  cargoPlatform.position.set(-1073, BASE_Y + 0.55, -3364);
  cargoPlatform.receiveShadow = true;
  rootGroup.add(cargoPlatform);

  // Railway Level Crossing Warning Gates at Z = -3415, -3300, -3195
  const crossingZs = [-3415, -3300, -3195];
  for (const cz of crossingZs) {
    const postW = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 8), darkSteelMat);
    postW.position.set(-1093, BASE_Y + 1.7, cz - 10);
    const armW = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.16, 0.16), hazardStripeMat);
    armW.position.set(-1090.5, BASE_Y + 3.1, cz - 10);
    rootGroup.add(postW, armW);
  }

  // Overhead Intermodal Gantry Crane straddling the rail siding & truck lane at (-1084, -3355)
  const gantryGroup = new THREE.Group();
  gantryGroup.position.set(-1084, BASE_Y, -3355);
  const legPositions: [number, number][] = [
    [-8, -14],
    [8, -14],
    [-8, 14],
    [8, 14],
  ];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 13.5, 0.9), hazardStripeMat);
    leg.position.set(lx, 6.75, lz);
    leg.castShadow = true;
    gantryGroup.add(leg);
  }
  const bridgeBeamN = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 1.1), hazardStripeMat);
  bridgeBeamN.position.set(0, 13.5, -14);
  const bridgeBeamS = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 1.1), hazardStripeMat);
  bridgeBeamS.position.set(0, 13.5, 14);
  const sideRailW = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 30), steelMat);
  sideRailW.position.set(-8, 13.5, 0);
  const sideRailE = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 30), steelMat);
  sideRailE.position.set(8, 13.5, 0);
  gantryGroup.add(bridgeBeamN, bridgeBeamS, sideRailW, sideRailE);

  const gantryTrolley = new THREE.Group();
  gantryTrolley.position.set(0, 11.2, 0);
  const trolleyCrossBeam = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 1.6), darkSteelMat);
  trolleyCrossBeam.position.set(0, 2.1, 0);
  const hoistCableL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 6), steelMat);
  hoistCableL.position.set(-2.2, -0.2, 0);
  const hoistCableR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 6), steelMat);
  hoistCableR.position.set(2.2, -0.2, 0);
  const hoistedContainer = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.6, 6.4),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55, metalness: 0.35 })
  );
  hoistedContainer.position.set(0, -3.5, 0);
  hoistedContainer.castShadow = true;
  gantryTrolley.add(trolleyCrossBeam, hoistCableL, hoistCableR, hoistedContainer);
  gantryGroup.add(gantryTrolley);
  rootGroup.add(gantryGroup);

  // Scheduled Multi-Car Freight Cargo Train Consist on Track X = -1080
  const freightTrainGroup = new THREE.Group();
  freightTrainGroup.position.set(-1080, BASE_Y + 0.34, -3364);
  const locoBodyMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.42,
    metalness: 0.45,
  });
  const locoChassis = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.1, 13.5), darkSteelMat);
  locoChassis.position.set(0, 0.75, -22);
  const locoHood = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.2, 9.2), locoBodyMat);
  locoHood.position.set(0, 2.35, -20.5);
  const locoCab = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.6, 3.6), locoBodyMat);
  locoCab.position.set(0, 2.55, -26.2);
  const locoHeadlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfef08a,
      emissiveIntensity: 1.4,
    })
  );
  locoHeadlight.position.set(0, 3.1, -28.05);
  freightTrainGroup.add(locoChassis, locoHood, locoCab, locoHeadlight);

  // 3 Intermodal Container Flatcars + 2 Ore Hopper Cars
  const containerColors = [0x0284c7, 0x16a34a, 0xdc2626, 0x7c3aed, 0xea580c];
  for (let c = 0; c < 5; c++) {
    const carZ = -8 + c * 13.2;
    const flatDeck = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.65, 11.8), darkSteelMat);
    flatDeck.position.set(0, 0.55, carZ);
    const container = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.5, 10.6),
      new THREE.MeshStandardMaterial({
        color: containerColors[c % containerColors.length],
        roughness: 0.52,
        metalness: 0.32,
      })
    );
    container.position.set(0, 2.1, carZ);
    container.castShadow = true;
    freightTrainGroup.add(flatDeck, container);
  }
  rootGroup.add(freightTrainGroup);

  // 4. Truck Weigh Station Bridge Pad & Digital Inspection Portal at (-1158, -3091)
  const weighScalePad = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 16), steelMat);
  weighScalePad.position.set(-1132, BASE_Y + 0.09, -3091);
  const weighGantryFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.8, 0.6), hazardStripeMat);
  weighGantryFrame.position.set(-1132, BASE_Y + 2.4, -3084);
  rootGroup.add(weighScalePad, weighGantryFrame);

  // 5. Specialized District Superstructures (Blast Furnace Towers, Chemical Tank Farm, Substation, Water Clarifiers)
  // 5a. Vulcan Steelworks Twin Blast Furnaces & Scrubbed Exhaust Stacks (-1042, -3492)
  for (const offsetX of [-12, 12]) {
    const sx = -1042 + offsetX;
    const sz = -3492;
    const furnaceBase = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.4, 14, 14), rustSteelMat);
    furnaceBase.position.set(sx, BASE_Y + 7, sz);
    const stackTower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.6, 28, 14), steelMat);
    stackTower.position.set(sx, BASE_Y + 24, sz);
    const scrubberRing = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3.2, 14), hazardStripeMat);
    scrubberRing.position.set(sx, BASE_Y + 33, sz);
    const plume = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 10), stackPlumeMat);
    plume.position.set(sx, BASE_Y + 40, sz);
    stackPlumeMeshes.push(plume);
    rootGroup.add(furnaceBase, stackTower, scrubberRing, plume);
  }

  // 5b. Chemical & Polymer Cylindrical Storage Tank Farm (-1311, -3370)
  for (let tx = 0; tx < 2; tx++) {
    for (let tz = 0; tz < 3; tz++) {
      const tankX = -1316 + tx * 10;
      const tankZ = -3382 + tz * 11;
      const tankCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 3.8, 11.5, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.52 })
      );
      tankCyl.position.set(tankX, BASE_Y + 5.75, tankZ);
      const tankDome = new THREE.Mesh(new THREE.SphereGeometry(3.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), steelMat);
      tankDome.position.set(tankX, BASE_Y + 11.5, tankZ);
      rootGroup.add(tankCyl, tankDome);
    }
  }

  // 5c. High-Voltage Substation Transformer Coils & Transmission Gantry (-1043, -3210)
  for (let ti = -1; ti <= 1; ti++) {
    const trX = -1043 + ti * 9;
    const trBox = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 4.4), darkSteelMat);
    trBox.position.set(trX, BASE_Y + 2.1, -3212);
    const bushingL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.6, 8), concreteMat);
    bushingL.position.set(trX - 1.2, BASE_Y + 5.2, -3212);
    const bushingR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.6, 8), concreteMat);
    bushingR.position.set(trX + 1.2, BASE_Y + 5.2, -3212);
    rootGroup.add(trBox, bushingL, bushingR);
  }

  // 5d. Industrial Water Clarification Circular Sedimentation Basins (-1043, -3112)
  const clarifierWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.18,
    metalness: 0.15,
  });
  for (const bx of [-1053, -1033]) {
    const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.0, 1.8, 20), concreteMat);
    basinWall.position.set(bx, BASE_Y + 0.9, -3112);
    const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.2, 20), clarifierWaterMat);
    basinWater.position.set(bx, BASE_Y + 1.68, -3112);
    const scraperArm = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.25, 0.65), hazardStripeMat);
    scraperArm.position.set(bx, BASE_Y + 1.9, -3112);
    animatedClarifierArms.push(scraperArm);
    rootGroup.add(basinWall, basinWater, scraperArm);
  }

  // 6. Route 401 Industrial Shuttle Bus Shelters, Streetlights, Traffic Signals & Green Buffer Belt
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.45,
  });
  for (const stop of IRONRIDGE_BUS_STOPS) {
    const sg = new THREE.Group();
    sg.position.set(stop.pos.x, BASE_Y, stop.pos.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 2.2), darkSteelMat);
    roof.position.set(0, 2.8, 0);
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 0.12), shelterGlassMat);
    backGlass.position.set(0, 1.4, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.6), hazardStripeMat);
    bench.position.set(0, 0.45, -0.5);
    sg.add(roof, backGlass, bench);
    rootGroup.add(sg);
  }

  const streetLightBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  for (let x = -1300; x <= -900; x += 65) {
    for (const z of [-3426, -3289, -3184]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.2, 8), darkSteelMat);
      pole.position.set(x, BASE_Y + 3.6, z);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.45), streetLightBulbMaterial);
      bulb.position.set(x, BASE_Y + 7.2, z + (z < -3300 ? 0.6 : -0.6));
      rootGroup.add(pole, bulb);
    }
  }

  // Traffic Signals at primary freight intersections
  const signalIntersections: [number, number][] = [
    [-1210, -3415],
    [-1100, -3415],
    [-985, -3415],
    [-1210, -3300],
    [-1100, -3300],
    [-985, -3300],
    [-1100, -3195],
  ];
  for (const [ix, iz] of signalIntersections) {
    const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.8, 8), darkSteelMat);
    sigPole.position.set(ix + 10.2, BASE_Y + 2.9, iz + 10.2);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 });
    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), redMat);
    rBulb.position.set(ix + 10.2, BASE_Y + 5.4, iz + 9.9);
    const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), amberMat);
    yBulb.position.set(ix + 10.2, BASE_Y + 5.0, iz + 9.9);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), greenMat);
    gBulb.position.set(ix + 10.2, BASE_Y + 4.6, iz + 9.9);
    rootGroup.add(sigPole, rBulb, yBulb, gBulb);
    trafficSignals.push({ group: rootGroup, axis: 'NS', redMat, amberMat, greenMat });
  }

  // Green Environmental Buffer Belt around perimeter of Ironridge Industrial Zone
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const treeCanopyMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.82 });
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const tx = -1100 + Math.cos(angle) * 238;
    const tz = -3300 + Math.sin(angle) * 232;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 3.2, 7), treeTrunkMat);
    trunk.position.set(tx, BASE_Y + 1.6, tz);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.4, 7), treeCanopyMat);
    crown.position.set(tx, BASE_Y + 4.8, tz);
    rootGroup.add(trunk, crown);
  }

  // 7. Construct All 15 Enterable Multi-Room Industrial Landmark Facilities with Furnished Interiors & Machinery
  const interiorFloorMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.55,
    metalness: 0.18,
  });
  const controlScreenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  emissiveSignMaterials.push(controlScreenMat);

  for (const b of IRONRIDGE_LANDMARK_BUILDINGS) {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const shellH = 4.2;
    const upperH = Math.max(4.5, b.height - shellH);

    const facadeTex = createIndustrialFacadeTexture(b.color ?? '#334155', '#fef08a', '#f59e0b', maxAnisotropy);
    facadeTex.repeat.set(Math.max(2, Math.round(w / 9)), 1);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeTex,
      emissive: new THREE.Color(0xfef08a),
      emissiveMap: facadeTex,
      emissiveIntensity: 0.0,
      roughness: 0.52,
      metalness: 0.24,
    });
    windowMaterials.push(wallMat);

    // Interior Concrete Production Floor Slab & Loading Apron
    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.2, d - 0.4), interiorFloorMat);
    floorSlab.position.set(cx, BASE_Y + 0.1, cz);
    floorSlab.receiveShadow = true;
    rootGroup.add(floorSlab);

    const activeDoor = b.walkInDoor!;
    const wallT = 0.65;
    const doorHalfW = 1.9;

    if (activeDoor.side === 'south' || activeDoor.side === 'north') {
      const doorZ = activeDoor.side === 'south' ? b.maxZ : b.minZ;
      const backZ = activeDoor.side === 'south' ? b.minZ : b.maxZ;

      // Yellow/black loading dock apron outside entrance
      const loadingApron = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 4.2), hazardStripeMat);
      loadingApron.position.set(
        activeDoor.x,
        BASE_Y + 0.04,
        doorZ + (activeDoor.side === 'south' ? 2.2 : -2.2)
      );
      rootGroup.add(loadingApron);

      const wWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, shellH, d), wallMat);
      wWall.position.set(b.minX, BASE_Y + shellH / 2, cz);
      const eWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, shellH, d), wallMat);
      eWall.position.set(b.maxX, BASE_Y + shellH / 2, cz);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, wallT), wallMat);
      backWall.position.set(cx, BASE_Y + shellH / 2, backZ);

      const leftLen = Math.max(1.5, activeDoor.x - doorHalfW - b.minX);
      const rightLen = Math.max(1.5, b.maxX - (activeDoor.x + doorHalfW));
      const fLeft = new THREE.Mesh(new THREE.BoxGeometry(leftLen, shellH, wallT), wallMat);
      fLeft.position.set(b.minX + leftLen / 2, BASE_Y + shellH / 2, doorZ);
      const fRight = new THREE.Mesh(new THREE.BoxGeometry(rightLen, shellH, wallT), wallMat);
      fRight.position.set(b.maxX - rightLen / 2, BASE_Y + shellH / 2, doorZ);
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(doorHalfW * 2, shellH - 3.6, wallT),
        wallMat
      );
      lintel.position.set(activeDoor.x, BASE_Y + 3.6 + (shellH - 3.6) / 2, doorZ);

      // Facility Illuminated Signboard
      const signMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      emissiveSignMaterials.push(signMat);
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(Math.min(14, w * 0.55), 1.1, 0.35), signMat);
      signBoard.position.set(
        activeDoor.x,
        BASE_Y + 4.1,
        doorZ + (activeDoor.side === 'south' ? 0.35 : -0.35)
      );

      // Hinged Walk-In Industrial Door Leaf
      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(activeDoor.x - 1.1, BASE_Y, doorZ);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.4, 0.16), steelMat);
      doorLeaf.position.set(1.05, 1.7, 0);
      pivotGroup.add(doorLeaf);
      hingeDoorMeshes.set(b.id, pivotGroup);

      rootGroup.add(wWall, eWall, backWall, fLeft, fRight, lintel, signBoard, pivotGroup);
    }

    // Upper Clerestory Factory Volume & Sawtooth / Industrial Roof Architecture
    const upperBox = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), wallMat);
    upperBox.position.set(cx, BASE_Y + shellH + upperH / 2, cz);
    upperBox.castShadow = true;
    upperBox.receiveShadow = true;
    rootGroup.add(upperBox);

    // Sawtooth Factory Skylight Ridges & Rooftop HVAC Ventilation Units
    const ridgeCount = 3;
    const ridgeD = (d - 4) / ridgeCount;
    for (let r = 0; r < ridgeCount; r++) {
      const sawTooth = new THREE.Mesh(
        new THREE.BoxGeometry(w - 2, 1.6, ridgeD * 0.75),
        darkSteelMat
      );
      sawTooth.position.set(
        cx,
        BASE_Y + b.height + 0.8,
        b.minZ + 2 + ridgeD * (r + 0.5)
      );
      rootGroup.add(sawTooth);
    }

    // Upper-Floor Control Room / Engineering Mezzanine at Y = BASE_Y + 4.2 (10.2m)
    const mezW = w * 0.84;
    const mezD = d * 0.42;
    const mezZ = activeDoor.side === 'south' ? b.minZ + mezD / 2 + 1.2 : b.maxZ - mezD / 2 - 1.2;
    const mezSlab = new THREE.Mesh(new THREE.BoxGeometry(mezW, 0.24, mezD), concreteMat);
    mezSlab.position.set(cx, BASE_Y + 4.15, mezZ);
    const mezControlDesk = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 1.2), darkSteelMat);
    mezControlDesk.position.set(cx, BASE_Y + 4.8, mezZ);
    const mezMonitor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.14), controlScreenMat);
    mezMonitor.position.set(cx, BASE_Y + 5.65, mezZ);
    rootGroup.add(mezSlab, mezControlDesk, mezMonitor);

    // Interior Staircase leading to Upper Control Room Mezzanine
    for (let step = 0; step < 8; step++) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 0.65), steelMat);
      tread.position.set(
        b.minX + 3.4,
        BASE_Y + 0.45 + step * 0.48,
        cz - 2.2 + step * 0.62
      );
      rootGroup.add(tread);
    }

    // Interior Machinery & Production Equipment tailored by facility role
    const controlConsole = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.25, 1.1), darkSteelMat);
    controlConsole.position.set(cx, BASE_Y + 0.65, cz);
    const consoleDisplay = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 0.14), controlScreenMat);
    consoleDisplay.position.set(cx, BASE_Y + 1.52, cz);
    rootGroup.add(controlConsole, consoleDisplay);

    if (
      b.id === 'bldg_ir_titan_heavy_foundry' ||
      b.id === 'bldg_ir_precision_light_works' ||
      b.id === 'bldg_ir_apex_auto_assembly' ||
      b.id === 'bldg_ir_meridian_distribution'
    ) {
      // Animated Conveyor Line + Moving Cargo Crates + Robotic Assembly Arm
      const convBed = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.75, 2.2), darkSteelMat);
      convBed.position.set(cx, BASE_Y + 0.45, cz - 5.2);
      const crateMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.2, 1.5),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6, metalness: 0.25 })
      );
      crateMesh.position.set(cx, BASE_Y + 1.4, cz - 5.2);
      crateMesh.userData = { baseX: cx, span: w * 0.22, phase: cx * 0.1 };
      animatedConveyorCrates.push(crateMesh);

      const robotBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 1.2, 10), hazardStripeMat);
      robotBase.position.set(cx - 4.2, BASE_Y + 0.6, cz - 2.6);
      const robotArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.6, 0.45), hazardStripeMat);
      robotArm.position.set(cx - 4.2, BASE_Y + 2.1, cz - 2.6);
      animatedRoboticArms.push(robotArm);
      rootGroup.add(convBed, crateMesh, robotBase, robotArm);
    } else if (b.id === 'bldg_ir_vulcan_steelworks') {
      // Electric-Arc Crucible & Molten Glow Core
      const crucible = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 3.4, 14), rustSteelMat);
      crucible.position.set(cx + 5.5, BASE_Y + 1.7, cz - 4.8);
      const moltenTop = new THREE.Mesh(
        new THREE.CircleGeometry(2.8, 14),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 1.5,
        })
      );
      moltenTop.rotation.x = -Math.PI / 2;
      moltenTop.position.set(cx + 5.5, BASE_Y + 3.45, cz - 4.8);
      rootGroup.add(crucible, moltenTop);
    } else if (
      b.id === 'bldg_ir_atlas_warehouse' ||
      b.id === 'bldg_ir_rail_freight_terminal'
    ) {
      // Multi-Tier Heavy Pallet Storage Racks
      for (const rxOff of [-6.5, 6.5]) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 9.5), rustSteelMat);
        rack.position.set(cx + rxOff, BASE_Y + 1.7, cz - 3.5);
        rootGroup.add(rack);
      }
    } else if (
      b.id === 'bldg_ir_heavy_maintenance_garage' ||
      b.id === 'bldg_ir_vanguard_engineering'
    ) {
      // Hydraulic Heavy Vehicle Service Lift Pillars & Crossbeam
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 0.6), hazardStripeMat);
      postL.position.set(cx - 4.5, BASE_Y + 1.8, cz - 3.5);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 0.6), hazardStripeMat);
      postR.position.set(cx + 4.5, BASE_Y + 1.8, cz - 3.5);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, 1.4), steelMat);
      beam.position.set(cx, BASE_Y + 3.5, cz - 3.5);
      rootGroup.add(postL, postR, beam);
    }
  }

  // 8. Construct All 23 Additional Industrial Structures with Architectural Detail (Silos, Chimneys, Pipe Racks, Sawtooth Roofs)
  GENERATED_IRONRIDGE_BUILDINGS.forEach((b, idx) => {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;

    const tex = createIndustrialFacadeTexture(b.color ?? '#334155', '#bae6fd', '#eab308', maxAnisotropy);
    tex.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(b.height / 6)));
    const bMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissive: new THREE.Color(0xfef08a),
      emissiveMap: tex,
      emissiveIntensity: 0.0,
      roughness: 0.52,
      metalness: 0.28,
    });
    windowMaterials.push(bMat);

    const g = new THREE.Group();
    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(w, b.height, d), bMat);
    mainHall.position.set(cx, BASE_Y + b.height / 2, cz);
    mainHall.castShadow = true;
    mainHall.receiveShadow = true;
    g.add(mainHall);

    // Architectural differentiation: Silo cylinders, exhaust flues, or sawtooth monitor roofs
    if (idx % 3 === 0) {
      const silo = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.min(w, d) * 0.24, Math.min(w, d) * 0.26, b.height + 4.2, 12),
        steelMat
      );
      silo.position.set(b.minX + 3.2, BASE_Y + (b.height + 4.2) / 2, b.minZ + 3.2);
      g.add(silo);
    } else if (idx % 3 === 1) {
      const monitorRoof = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 2.2, d * 0.48),
        darkSteelMat
      );
      monitorRoof.position.set(cx, BASE_Y + b.height + 1.1, cz);
      g.add(monitorRoof);
    } else {
      const ventStack = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 6.5, 10), rustSteelMat);
      ventStack.position.set(cx + w * 0.25, BASE_Y + b.height + 3.25, cz);
      g.add(ventStack);
    }

    rootGroup.add(g);
  });

  // Ensure district array is referenced for linting/completeness
  void IRONRIDGE_12_DISTRICTS;

  return {
    rootGroup,
    windowMaterials,
    emissiveSignMaterials,
    streetLightBulbMaterial,
    trafficSignals,
    hingeDoorMeshes,
    update(playerX: number, playerZ: number, nightFactor: number, elapsed: number) {
      const dist = Math.hypot(playerX - -1100, playerZ - -3300);
      rootGroup.visible = dist < 1750;
      if (!rootGroup.visible) return;

      // Advance Ironridge production, gantry crane & scheduled freight train state
      ironridgeOperations.advanceContinuousSimulation(elapsed);
      const opState = ironridgeOperations.getState();

      // 1. Scheduled Mainline Freight Train Movement along Siding X = -1080
      let trainZ = -3364;
      if (opState.trainStatus === 'ARRIVING') {
        const t = opState.trainProgress01 / 0.3;
        trainZ = -3495 + t * (-3364 - -3495);
      } else if (opState.trainStatus === 'LOADING_AT_PLATFORM') {
        trainZ = -3364;
      } else {
        const t = (opState.trainProgress01 - 0.72) / 0.28;
        trainZ = -3364 + t * (-3140 - -3364);
      }
      freightTrainGroup.position.z = trainZ;

      // 2. Gantry Crane Trolley & Container Hoist Motion
      gantryTrolley.position.z = opState.gantryCranePositionM * 0.85;

      // 3. Animated Conveyor Crates, Robotic Welding Arms & Water Clarifier Bridges (within 420m)
      if (dist < 420) {
        const convSpeed = 1.4 * opState.conveyorSpeedMultiplier;
        for (const crate of animatedConveyorCrates) {
          const baseX = (crate.userData.baseX as number) ?? -1100;
          const span = (crate.userData.span as number) ?? 8;
          const phase = (crate.userData.phase as number) ?? 0;
          crate.position.x = baseX + Math.sin(elapsed * convSpeed + phase) * span;
        }
        for (let i = 0; i < animatedRoboticArms.length; i++) {
          animatedRoboticArms[i].rotation.z = Math.sin(elapsed * 2.2 + i) * 0.42;
        }
        for (let i = 0; i < animatedClarifierArms.length; i++) {
          animatedClarifierArms[i].rotation.y = elapsed * 0.35 + i * 1.5;
        }
      }

      // 4. Controlled Stack Steam/Emission Plumes tied to Scrubber & Emission PPM state
      const targetPlumeOpacity = opState.scrubberActive
        ? 0.14
        : Math.min(0.52, 0.18 + (opState.emissionPpm / 110) * 0.34);
      stackPlumeMat.opacity = targetPlumeOpacity;
      for (let i = 0; i < stackPlumeMeshes.length; i++) {
        const s = 0.9 + Math.sin(elapsed * 1.3 + i * 2.1) * 0.18;
        stackPlumeMeshes[i].scale.set(s, s * 1.15, s);
      }

      // 5. Day/Night Industrial Window & Sign Illumination
      const winIntensity = nightFactor * 0.78;
      for (const m of windowMaterials) {
        m.emissiveIntensity = winIntensity;
      }
      const signIntensity = 0.3 + nightFactor * 0.75;
      for (const s of emissiveSignMaterials) {
        s.emissiveIntensity = signIntensity;
      }
      streetLightBulbMaterial.emissiveIntensity = 0.25 + nightFactor * 1.15;
    },
  };
}
