import * as THREE from 'three';
import {
  METROVALE_LANDMARK_BUILDINGS,
  GENERATED_METROVALE_BUILDINGS,
  METROVALE_BUS_STOPS,
} from './metrovaleCity';
import { TrafficSignalHead } from './viceBayBuilder';

export interface MetrovaleSceneHandles {
  rootGroup: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  streetLightBulbMaterial: THREE.MeshStandardMaterial;
  trafficSignals: TrafficSignalHead[];
  hingeDoorMeshes: Map<string, THREE.Object3D>;
  update: (playerX: number, playerZ: number, nightFactor: number, elapsed: number) => void;
}

const BASE_Y = 8.0; // Metrovale plateau elevation from islandGeography.ts

function createMetrovaleFacadeTexture(
  baseColor: string,
  litColor: string,
  maxAnisotropy: number
): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array(4 * 4 * 4), 4, 4);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 20;
  const padX = 5;
  const padY = 5;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isLit = (r * 11 + c * 17) % 5 !== 0;
      ctx.fillStyle = isLit ? litColor : '#0f172a';
      ctx.fillRect(
        c * cellW + padX,
        r * cellH + padY,
        cellW - padX * 2,
        cellH - padY * 2
      );
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function getMetrovaleInteriorTheme(id: string): {
  wall: number;
  floor: number;
  accent: number;
} {
  switch (id) {
    case 'bldg_mv_sovereign_bank':
      return { wall: 0x1e293b, floor: 0x0f172a, accent: 0xf59e0b };
    case 'bldg_mv_aethelgard_north':
      return { wall: 0x0f172a, floor: 0x1e293b, accent: 0x38bdf8 };
    case 'bldg_mv_galleria_mall':
      return { wall: 0x27272a, floor: 0x451a03, accent: 0xfbbf24 };
    case 'bldg_mv_sovereign_hotel':
      return { wall: 0x312e81, floor: 0x431407, accent: 0xf59e0b };
    case 'bldg_mv_skyline_penthouse':
      return { wall: 0x1e293b, floor: 0x334155, accent: 0x10b981 };
    case 'bldg_mv_maple_townhouse':
      return { wall: 0x7c2d12, floor: 0x451a03, accent: 0xfb923c };
    case 'bldg_mv_high_court':
      return { wall: 0xcbd5e1, floor: 0x475569, accent: 0x3b82f6 };
    case 'bldg_mv_police_precinct':
      return { wall: 0x1e293b, floor: 0x1e3a8a, accent: 0x3b82f6 };
    case 'bldg_mv_medical_center':
      return { wall: 0xe2e8f0, floor: 0xcbd5e1, accent: 0xef4444 };
    case 'bldg_mv_quantum_tech':
      return { wall: 0x0f172a, floor: 0x1e293b, accent: 0x2dd4bf };
    case 'bldg_mv_polytechnic':
      return { wall: 0x1e293b, floor: 0x334155, accent: 0x06b6d4 };
    case 'bldg_mv_symphony_theater':
      return { wall: 0x3b0764, floor: 0x4c0519, accent: 0xa855f7 };
    case 'bldg_mv_transit_terminal':
      return { wall: 0x334155, floor: 0x1e293b, accent: 0x0ea5e9 };
    case 'bldg_mv_waterfront_bistro':
      return { wall: 0x78350f, floor: 0x451a03, accent: 0xf59e0b };
    default:
      return { wall: 0x1e293b, floor: 0x0f172a, accent: 0x38bdf8 };
  }
}

/**
 * PHASE 12 — Constructs the complete 3D Metrovale City Metropolitan Center around (-2400, 8.0, -5400):
 * - 12 distinct districts, asphalt road grid, sidewalks, green cycle lanes, zebra crosswalks, traffic signals
 * - Sovereign Central Roundabout & Spire Fountain, Elevated Orbital Flyover, Civic Pedestrian Underpass
 * - Centennial Botanical Park, Metrovale Marina Canal Basin & Boardwalk, Executive Motors Showroom Canopy
 * - 14 enterable multi-room buildings with open doorways, mezzanines, staircases, elevators & furnished interiors
 * - 18 district-typed procedural skyline skyscrapers, apartments, townhouses, parking deck & logistics warehouses
 */
export function buildMetrovaleCity(
  scene: THREE.Scene,
  maxAnisotropy: number
): MetrovaleSceneHandles {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'metrovale_city_3d_metropolis';
  scene.add(rootGroup);

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [];
  const trafficSignals: TrafficSignalHead[] = [];
  const hingeDoorMeshes = new Map<string, THREE.Object3D>();

  // 1. Metropolitan Urban Plaza Apron & Sidewalk Blocks at Y = 8.0m
  const urbanApronGeo = new THREE.PlaneGeometry(490, 460);
  urbanApronGeo.rotateX(-Math.PI / 2);
  const urbanApronMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.88,
    metalness: 0.05,
  });
  const urbanApron = new THREE.Mesh(urbanApronGeo, urbanApronMat);
  urbanApron.position.set(-2400, BASE_Y + 0.01, -5400);
  urbanApron.receiveShadow = true;
  rootGroup.add(urbanApron);

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.68,
    metalness: 0.14,
  });
  const laneLineMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const crosswalkMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.78,
    metalness: 0.08,
  });
  const bikeLaneMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.78,
    metalness: 0.05,
  });

  // 2. Metrovale Asphalt Road Grid (East-West & North-South Boulevards)
  const ewAvenues: Array<{ z: number; width: number; len: number }> = [
    { z: -5500, width: 15, len: 440 }, // North Park Boulevard
    { z: -5400, width: 18, len: 460 }, // Sovereign Financial Boulevard
    { z: -5300, width: 16, len: 440 }, // Civic Justice Avenue
    { z: -5210, width: 14, len: 420 }, // South Transit & Logistics Way
  ];
  for (const ave of ewAvenues) {
    const geo = new THREE.PlaneGeometry(ave.len, ave.width);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(-2400, BASE_Y + 0.03, ave.z);
    mesh.receiveShadow = true;
    const centerLineGeo = new THREE.PlaneGeometry(ave.len - 16, 0.35);
    centerLineGeo.rotateX(-Math.PI / 2);
    const centerLine = new THREE.Mesh(centerLineGeo, laneLineMat);
    centerLine.position.set(-2400, BASE_Y + 0.04, ave.z);
    rootGroup.add(mesh, centerLine);
  }

  const nsAvenues: Array<{ x: number; width: number; len: number }> = [
    { x: -2510, width: 15, len: 430 }, // West Innovation & Residential Avenue
    { x: -2400, width: 18, len: 450 }, // Central Metropolitan Avenue
    { x: -2290, width: 15, len: 430 }, // East Marina & Hospitality Avenue
  ];
  for (const ave of nsAvenues) {
    const geo = new THREE.PlaneGeometry(ave.width, ave.len);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(ave.x, BASE_Y + 0.032, -5400);
    mesh.receiveShadow = true;
    const centerLineGeo = new THREE.PlaneGeometry(0.35, ave.len - 16);
    centerLineGeo.rotateX(-Math.PI / 2);
    const centerLine = new THREE.Mesh(centerLineGeo, laneLineMat);
    centerLine.position.set(ave.x, BASE_Y + 0.042, -5400);
    rootGroup.add(mesh, centerLine);
  }

  // Dedicated Emerald Green Cycle Paths along Central Metropolitan Ave & East Marina Ave
  const cycleGeo = new THREE.PlaneGeometry(1.5, 420);
  cycleGeo.rotateX(-Math.PI / 2);
  const centralCycle = new THREE.Mesh(cycleGeo, bikeLaneMat);
  centralCycle.position.set(-2390.2, BASE_Y + 0.038, -5400);
  const eastCycle = new THREE.Mesh(cycleGeo, bikeLaneMat);
  eastCycle.position.set(-2281.5, BASE_Y + 0.038, -5400);
  rootGroup.add(centralCycle, eastCycle);

  // Curbed Sidewalk Blocks framing the 12 Metrovale Districts
  const sidewalkBlocks: [number, number, number, number][] = [
    [-2455, -5450, 88, 78], // NW Financial & Tech Block
    [-2345, -5450, 88, 78], // NE Corporate & Luxury Block
    [-2455, -5350, 88, 78], // SW Commercial Galleria & Civic Block
    [-2345, -5350, 88, 78], // SE Entertainment & Hospitality Block
    [-2455, -5255, 88, 70], // Far SW Medical & Police Block
    [-2345, -5255, 88, 70], // Far SE Transit & Marina Block
    [-2565, -5450, 85, 78], // West Residential & Tech Block
    [-2565, -5350, 85, 78], // West Innovation Campus Block
    [-2565, -5255, 85, 70], // West Industrial Logistics Block
    [-2235, -5450, 85, 78], // East Skyline Luxury Block
    [-2235, -5350, 85, 78], // East Sovereign Hotel Block
    [-2235, -5255, 85, 70], // East Waterfront Marina Block
  ];
  for (const [bx, bz, bw, bd] of sidewalkBlocks) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.14, bd), sidewalkMat);
    sw.position.set(bx, BASE_Y + 0.07, bz);
    sw.receiveShadow = true;
    rootGroup.add(sw);
  }

  // Zebra Crosswalks at Major Signalized Intersections
  const stripeNS = new THREE.PlaneGeometry(0.7, 2.8);
  stripeNS.rotateX(-Math.PI / 2);
  const stripeEW = new THREE.PlaneGeometry(2.8, 0.7);
  stripeEW.rotateX(-Math.PI / 2);
  const majorIntersections: [number, number][] = [
    [-2400, -5500],
    [-2400, -5400],
    [-2400, -5300],
    [-2400, -5210],
    [-2510, -5400],
    [-2290, -5400],
    [-2510, -5300],
    [-2290, -5300],
  ];
  for (const [ix, iz] of majorIntersections) {
    for (let s = -6; s <= 6; s += 1.6) {
      const nS = new THREE.Mesh(stripeNS, crosswalkMat);
      nS.position.set(ix + s, BASE_Y + 0.045, iz - 10.5);
      const sS = new THREE.Mesh(stripeNS, crosswalkMat);
      sS.position.set(ix + s, BASE_Y + 0.045, iz + 10.5);
      const wS = new THREE.Mesh(stripeEW, crosswalkMat);
      wS.position.set(ix - 10.5, BASE_Y + 0.045, iz + s);
      const eS = new THREE.Mesh(stripeEW, crosswalkMat);
      eS.position.set(ix + 10.5, BASE_Y + 0.045, iz + s);
      rootGroup.add(nS, sS, wS, eS);
    }
  }

  // 3. Sovereign Central Roundabout & Golden Spire Fountain at (-2400, 8.0, -5400)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75, metalness: 0.12 });
  const goldAccentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.85 });
  const waterPoolMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.35 });
  const roundaboutRingRoad = new THREE.Mesh(new THREE.RingGeometry(8.5, 19.5, 32), roadMat);
  roundaboutRingRoad.rotation.x = -Math.PI / 2;
  roundaboutRingRoad.position.set(-2400, BASE_Y + 0.036, -5400);
  const fountainRim = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 0.65, 28), stoneMat);
  fountainRim.position.set(-2400, BASE_Y + 0.32, -5400);
  const fountainPool = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 0.45, 24), waterPoolMat);
  fountainPool.position.set(-2400, BASE_Y + 0.45, -5400);
  const monumentSpire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 11.5, 8), goldAccentMat);
  monumentSpire.position.set(-2400, BASE_Y + 6.1, -5400);
  const monumentHalo = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.22, 12, 28), goldAccentMat);
  monumentHalo.rotation.x = Math.PI / 2;
  monumentHalo.position.set(-2400, BASE_Y + 4.8, -5400);
  rootGroup.add(roundaboutRingRoad, fountainRim, fountainPool, monumentSpire, monumentHalo);

  // 4. Elevated Orbital Flyover Overpass (Z = -5480, X = -2445..-2355) & Civic Pedestrian Underpass (X = -2400, Z = -5320)
  const flyoverGroup = new THREE.Group();
  flyoverGroup.position.set(-2400, BASE_Y, -5480);
  const flyoverDeck = new THREE.Mesh(new THREE.BoxGeometry(74, 0.85, 11), stoneMat);
  flyoverDeck.position.set(0, 6.2, 0);
  const rampW = new THREE.Mesh(new THREE.BoxGeometry(26, 0.7, 11), stoneMat);
  rampW.position.set(-48, 3.1, 0);
  rampW.rotation.z = 0.24;
  const rampE = new THREE.Mesh(new THREE.BoxGeometry(26, 0.7, 11), stoneMat);
  rampE.position.set(48, 3.1, 0);
  rampE.rotation.z = -0.24;
  for (const px of [-26, -12, 12, 26]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 6.0, 12), stoneMat);
    pier.position.set(px, 3.0, 0);
    flyoverGroup.add(pier);
  }
  flyoverGroup.add(flyoverDeck, rampW, rampE);
  rootGroup.add(flyoverGroup);

  const underpassGroup = new THREE.Group();
  underpassGroup.position.set(-2400, BASE_Y, -5320);
  const upWallL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 14), stoneMat);
  upWallL.position.set(-9.8, 2.3, 0);
  const upWallR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 14), stoneMat);
  upWallR.position.set(9.8, 2.3, 0);
  const upCanopy = new THREE.Mesh(new THREE.BoxGeometry(21, 0.8, 14), stoneMat);
  upCanopy.position.set(0, 4.8, 0);
  underpassGroup.add(upWallL, upWallR, upCanopy);
  rootGroup.add(underpassGroup);

  // 5. Centennial Botanical Park (X = -2400, Z = -5555) in Public Parks & Recreation District
  const parkLawnMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const treeCanopyMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.78 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });

  const parkLawn = new THREE.Mesh(new THREE.BoxGeometry(165, 0.2, 76), parkLawnMat);
  parkLawn.position.set(-2400, BASE_Y + 0.1, -5555);
  parkLawn.receiveShadow = true;
  const parkPond = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.26, 28), waterPoolMat);
  parkPond.position.set(-2400, BASE_Y + 0.16, -5555);
  const parkSculpture = new THREE.Mesh(new THREE.TorusKnotGeometry(2.4, 0.45, 48, 12), goldAccentMat);
  parkSculpture.position.set(-2400, BASE_Y + 3.6, -5555);
  rootGroup.add(parkLawn, parkPond, parkSculpture);

  for (const [bx, bz, rotY] of [
    [-2400, -5535, 0],
    [-2380, -5555, -Math.PI / 2],
    [-2420, -5555, Math.PI / 2],
  ] as [number, number, number][]) {
    const bench = new THREE.Group();
    bench.position.set(bx, BASE_Y + 0.2, bz);
    bench.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.65), benchMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.12), benchMat);
    back.position.set(0, 0.72, -0.26);
    bench.add(seat, back);
    rootGroup.add(bench);
  }

  const treePositions: [number, number][] = [
    [-2465, -5535], [-2445, -5570], [-2425, -5530], [-2375, -5530],
    [-2355, -5570], [-2335, -5535], [-2465, -5575], [-2335, -5575],
    [-2412, -5418], [-2388, -5418], [-2412, -5382], [-2388, -5382],
    [-2522, -5450], [-2522, -5350], [-2278, -5450], [-2278, -5350],
  ];
  for (const [tx, tz] of treePositions) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 3.2, 8), treeTrunkMat);
    trunk.position.set(tx, BASE_Y + 1.6, tz);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 10), treeCanopyMat);
    canopy.position.set(tx, BASE_Y + 4.1, tz);
    rootGroup.add(trunk, canopy);
  }

  // 6. Metrovale Marina Canal Basin & Waterfront Boardwalk (X = -2215..-2175, Z = -5295..-5215)
  const woodDeckMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.76 });
  const yachtHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.2 });
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(22, 0.28, 78), woodDeckMat);
  boardwalk.position.set(-2224, BASE_Y + 0.14, -5255);
  boardwalk.receiveShadow = true;
  const marinaWater = new THREE.Mesh(new THREE.BoxGeometry(38, 0.22, 78), waterPoolMat);
  marinaWater.position.set(-2194, BASE_Y + 0.05, -5255);
  const marinaPier = new THREE.Mesh(new THREE.BoxGeometry(28, 0.28, 8.5), woodDeckMat);
  marinaPier.position.set(-2200, BASE_Y + 0.28, -5255);
  const cruiserHull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 9.6), yachtHullMat);
  cruiserHull.position.set(-2195, BASE_Y + 0.65, -5244);
  const cruiserCabin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, 4.6), yachtHullMat);
  cruiserCabin.position.set(-2195, BASE_Y + 1.65, -5244);
  rootGroup.add(boardwalk, marinaWater, marinaPier, cruiserHull, cruiserCabin);

  // 7. Metrovale Executive Motors Showroom Canopy & Forecourt (X = -2364, Z = -5400)
  const metalDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.75 });
  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  emissiveSignMaterials.push(cyanNeonMat);

  const showroomCanopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.45, 22), metalDarkMat);
  showroomCanopy.position.set(-2365, BASE_Y + 5.2, -5400);
  const showroomSign = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 18), cyanNeonMat);
  showroomSign.position.set(-2373, BASE_Y + 5.6, -5400);
  for (const [px, pz] of [
    [-2372, -5409],
    [-2372, -5391],
    [-2358, -5409],
    [-2358, -5391],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.2, 10), metalDarkMat);
    col.position.set(px, BASE_Y + 2.6, pz);
    rootGroup.add(col);
  }
  rootGroup.add(showroomCanopy, showroomSign);

  // 8. Route 201 Metrovale Bus Shelters & Traffic Signals & Streetlamps
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
  });
  for (const stop of METROVALE_BUS_STOPS) {
    const shelter = new THREE.Group();
    shelter.position.set(stop.pos.x, BASE_Y + 0.14, stop.pos.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.8), metalDarkMat);
    roof.position.y = 2.6;
    const glassBack = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 0.1), shelterGlassMat);
    glassBack.position.set(0, 1.3, -0.8);
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.18), cyanNeonMat);
    beacon.position.set(2.2, 2.65, 0);
    const stopBench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.5), benchMat);
    stopBench.position.set(0, 0.5, -0.35);
    shelter.add(roof, glassBack, beacon, stopBench);
    rootGroup.add(shelter);
  }

  const streetLightBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
  });
  const signalIntersections: [number, number][] = [
    [-2400, -5500],
    [-2400, -5300],
    [-2510, -5400],
    [-2290, -5400],
  ];
  for (const [sx, sz] of signalIntersections) {
    for (const axis of ['NS', 'EW'] as const) {
      const sigGroup = new THREE.Group();
      sigGroup.position.set(
        sx + (axis === 'NS' ? 10.2 : -10.2),
        BASE_Y,
        sz + (axis === 'NS' ? -10.2 : 10.2)
      );
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.2, 8), metalDarkMat);
      pole.position.y = 2.6;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.45), metalDarkMat);
      box.position.set(0, 4.8, 0);
      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
      const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.8 });
      const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), redMat);
      rBulb.position.set(0, 5.2, 0.24);
      const aBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), amberMat);
      aBulb.position.set(0, 4.8, 0.24);
      const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), greenMat);
      gBulb.position.set(0, 4.4, 0.24);
      sigGroup.add(pole, box, rBulb, aBulb, gBulb);
      rootGroup.add(sigGroup);
      trafficSignals.push({ group: sigGroup, redMat, amberMat, greenMat, axis });
    }
  }

  for (let lx = -2560; lx <= -2240; lx += 55) {
    for (const lz of [-5510, -5412, -5288, -5198]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8), metalDarkMat);
      pole.position.set(lx, BASE_Y + 3.1, lz);
      const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.36), streetLightBulbMaterial);
      lampHead.position.set(lx, BASE_Y + 6.2, lz);
      rootGroup.add(pole, lampHead);
    }
  }

  // 9. Build All 14 Enterable Metrovale Landmark Buildings with Open Walk-In Portals & Furnished Interiors
  const palette = [
    { base: '#0f172a', lit: '#bae6fd' },
    { base: '#1e293b', lit: '#fef08a' },
    { base: '#1e1b4b', lit: '#7dd3fc' },
    { base: '#27272a', lit: '#fde68a' },
  ];
  const interiorCeilingLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.85,
  });
  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.44,
    roughness: 0.12,
    metalness: 0.65,
  });
  const elevatorShaftMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    roughness: 0.1,
    metalness: 0.7,
  });
  const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.52, metalness: 0.15 });
  const deskWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.15 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62, metalness: 0.08 });
  const monitorScreenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
  });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  emissiveSignMaterials.push(redCrossMat);

  METROVALE_LANDMARK_BUILDINGS.forEach((b, idx) => {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const bGroup = new THREE.Group();

    const activeDoor = b.walkInDoor ?? {
      x: cx,
      z: b.maxZ,
      radius: 4.5,
      side: 'south' as const,
    };
    const doorSide = activeDoor.side;
    const isMultiFloor = (b.floors ?? 1) >= 2;
    const shellH = Math.min(b.height, isMultiFloor ? 8.8 : 8.2);
    const theme = getMetrovaleInteriorTheme(b.id);

    const wallMat = new THREE.MeshStandardMaterial({
      color: theme.wall,
      roughness: 0.36,
      metalness: 0.35,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: theme.floor,
      roughness: 0.24,
      metalness: 0.22,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: theme.accent,
      emissive: theme.accent,
      emissiveIntensity: 0.22,
      roughness: 0.32,
    });
    emissiveSignMaterials.push(accentMat);

    // Interior Ground Floor Slab at BASE_Y + 0.1m
    const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), floorMat);
    floorMesh.position.set(cx, BASE_Y + 0.1, cz);
    floorMesh.receiveShadow = true;
    bGroup.add(floorMesh);

    // Warm Ceiling Light Strips
    for (const lzOff of [-d * 0.22, d * 0.22]) {
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.12, 0.5), interiorCeilingLightMat);
      lightBar.position.set(cx, BASE_Y + shellH - 0.35, cz + lzOff);
      bGroup.add(lightBar);
    }

    // Perimeter Walls with Real Open Walk-In Doorway Portal (6.8m clear gap)
    const doorGap = 6.8;
    if (doorSide === 'south' || doorSide === 'north') {
      const wWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, d), wallMat);
      wWall.position.set(b.minX, BASE_Y + shellH / 2, cz);
      const eWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, d), wallMat);
      eWall.position.set(b.maxX, BASE_Y + shellH / 2, cz);
      const backZ = doorSide === 'south' ? b.minZ : b.maxZ;
      const doorZ = doorSide === 'south' ? b.maxZ : b.minZ;
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.6), wallMat);
      backWall.position.set(cx, BASE_Y + shellH / 2, backZ);

      const panelW = Math.max(2, (w - doorGap) / 2);
      const fLeft = new THREE.Mesh(new THREE.BoxGeometry(panelW, shellH, 0.6), wallMat);
      fLeft.position.set(b.minX + panelW / 2, BASE_Y + shellH / 2, doorZ);
      const fRight = new THREE.Mesh(new THREE.BoxGeometry(panelW, shellH, 0.6), wallMat);
      fRight.position.set(b.maxX - panelW / 2, BASE_Y + shellH / 2, doorZ);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorGap + 0.4, Math.max(1.8, shellH - 4.2), 0.6), wallMat);
      lintel.position.set(activeDoor.x, BASE_Y + 4.2 + (shellH - 4.2) / 2, doorZ);
      const archBar = new THREE.Mesh(new THREE.BoxGeometry(doorGap + 0.2, 0.36, 0.85), accentMat);
      archBar.position.set(activeDoor.x, BASE_Y + 4.3, doorZ + (doorSide === 'south' ? 0.15 : -0.15));
      const awning = new THREE.Mesh(new THREE.BoxGeometry(doorGap + 1.4, 0.26, 2.2), metalDarkMat);
      awning.position.set(activeDoor.x, BASE_Y + 3.9, doorZ + (doorSide === 'south' ? 1.15 : -1.15));

      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(activeDoor.x - 1.05, BASE_Y, doorZ);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 0.14), glassDoorMat);
      doorLeaf.position.set(1.05, 1.65, 0);
      pivotGroup.add(doorLeaf);
      rootGroup.add(pivotGroup);
      hingeDoorMeshes.set(`door_${b.id}`, pivotGroup);

      bGroup.add(wWall, eWall, backWall, fLeft, fRight, lintel, archBar, awning);
    } else {
      const doorOnEast = doorSide === 'east';
      const nWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.6), wallMat);
      nWall.position.set(cx, BASE_Y + shellH / 2, b.minZ);
      const sWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.6), wallMat);
      sWall.position.set(cx, BASE_Y + shellH / 2, b.maxZ);
      const doorX = doorOnEast ? b.maxX : b.minX;
      const backX = doorOnEast ? b.minX : b.maxX;
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, d), wallMat);
      backWall.position.set(backX, BASE_Y + shellH / 2, cz);

      const sidePanelLen = Math.max(2, (d - doorGap) / 2);
      const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, sidePanelLen), wallMat);
      frontLeft.position.set(doorX, BASE_Y + shellH / 2, b.minZ + sidePanelLen / 2);
      const frontRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, sidePanelLen), wallMat);
      frontRight.position.set(doorX, BASE_Y + shellH / 2, b.maxZ - sidePanelLen / 2);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.6, Math.max(1.8, shellH - 4.2), doorGap + 0.4), wallMat);
      lintel.position.set(doorX, BASE_Y + 4.2 + (shellH - 4.2) / 2, activeDoor.z);
      const archBar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, doorGap + 0.2), accentMat);
      archBar.position.set(doorX + (doorOnEast ? 0.15 : -0.15), BASE_Y + 4.3, activeDoor.z);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, doorGap + 1.4), metalDarkMat);
      awning.position.set(doorX + (doorOnEast ? 1.15 : -1.15), BASE_Y + 3.9, activeDoor.z);

      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(doorX, BASE_Y, activeDoor.z - 1.05);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 2.1), glassDoorMat);
      doorLeaf.position.set(0, 1.65, 1.05);
      pivotGroup.add(doorLeaf);
      rootGroup.add(pivotGroup);
      hingeDoorMeshes.set(`door_${b.id}`, pivotGroup);

      bGroup.add(nWall, sWall, backWall, frontLeft, frontRight, lintel, archBar, awning);
    }

    // Atrium Roof Ledge
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.45, d + 0.7), metalDarkMat);
    roofSlab.position.set(cx, BASE_Y + shellH, cz);
    bGroup.add(roofSlab);

    // Multi-Floor Mezzanine Platform (BASE_Y + 4.05 = 12.05m), Glass Elevator Shaft & Staircase
    if (isMultiFloor) {
      const mezFloor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.24, d - 1.4), floorMat);
      const mezOffsetX = doorSide === 'east' ? -w * 0.22 : doorSide === 'west' ? w * 0.22 : 0;
      const mezOffsetZ = doorSide === 'south' ? -d * 0.2 : doorSide === 'north' ? d * 0.2 : 0;
      mezFloor.position.set(cx + mezOffsetX, BASE_Y + 4.05, cz + mezOffsetZ);
      bGroup.add(mezFloor);

      const elevX = doorSide === 'west' ? b.maxX - 4.5 : b.minX + 4.5;
      const elevZ = b.minZ + 4.5;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.6, shellH - 0.6, 2.6), elevatorShaftMat);
      shaft.position.set(elevX, BASE_Y + (shellH - 0.6) / 2, elevZ);
      const shaftRing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 2.8), accentMat);
      shaftRing.position.set(elevX, BASE_Y + 4.15, elevZ);
      bGroup.add(shaft, shaftRing);

      const stairX = elevX + (doorSide === 'west' ? -3.0 : 3.0);
      for (let step = 0; step < 8; step++) {
        const tread = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.65), metalDarkMat);
        tread.position.set(stairX, BASE_Y + 0.45 + step * 0.48, elevZ + 1.8 + step * 0.55);
        bGroup.add(tread);
      }
      const stairLanding = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.6), floorMat);
      stairLanding.position.set((stairX + cx + mezOffsetX) * 0.5, BASE_Y + 4.05, elevZ + 6.2);
      bGroup.add(stairLanding);
    }

    // Upper Skyscraper Superstructure with Setbacks, Crown & Spire
    if (b.height > shellH + 2) {
      const upperH = b.height - shellH;
      const style = palette[idx % palette.length];
      const tex = createMetrovaleFacadeTexture(style.base, style.lit, maxAnisotropy);
      tex.repeat.set(Math.max(1, Math.round(w / 9)), Math.max(1, Math.round(upperH / 12)));
      const towerMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissive: new THREE.Color(0xfff1c2),
        emissiveMap: tex,
        emissiveIntensity: 0.0,
        roughness: 0.32,
        metalness: 0.45,
      });
      windowMaterials.push(towerMat);

      if (b.height >= 28) {
        const midH = upperH * 0.62;
        const topH = upperH * 0.38;
        const midBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, midH, d * 0.94), towerMat);
        midBox.position.set(cx, BASE_Y + shellH + midH / 2, cz);
        midBox.castShadow = true;
        midBox.receiveShadow = true;
        const topBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, topH, d * 0.78), towerMat);
        topBox.position.set(cx, BASE_Y + shellH + midH + topH / 2, cz);
        topBox.castShadow = true;
        bGroup.add(midBox, topBox);
      } else {
        const upperBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, upperH, d * 0.94), towerMat);
        upperBox.position.set(cx, BASE_Y + shellH + upperH / 2, cz);
        upperBox.castShadow = true;
        upperBox.receiveShadow = true;
        bGroup.add(upperBox);
      }

      const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 2.4, d * 0.68), metalDarkMat);
      crown.position.set(cx, BASE_Y + b.height + 1.2, cz);
      bGroup.add(crown);

      if (b.height >= 42) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.38, 10.5, 8), goldAccentMat);
        spire.position.set(cx, BASE_Y + b.height + 7.5, cz);
        bGroup.add(spire);
      }
    }

    // Purpose-Built Interior Furnishings for Each of the 14 Enterable Metrovale Buildings
    if (b.id === 'bldg_mv_sovereign_bank') {
      const tellerCounter = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.2, 2.2), deskWoodMat);
      tellerCounter.position.set(cx, BASE_Y + 0.65, cz - 2);
      const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.5, 20), goldAccentMat);
      vaultDoor.rotation.x = Math.PI / 2;
      vaultDoor.position.set(cx, BASE_Y + 2.3, b.minZ + 0.8);
      const tradingDeskF2 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.85, 2.4), metalDarkMat);
      tradingDeskF2.position.set(cx, BASE_Y + 4.6, cz - 3);
      const tradingScreenF2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.2), monitorScreenMat);
      tradingScreenF2.position.set(cx, BASE_Y + 5.4, cz - 3);
      bGroup.add(tellerCounter, vaultDoor, tradingDeskF2, tradingScreenF2);
    } else if (b.id === 'bldg_mv_aethelgard_north') {
      const receptionDesk = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.15, 2.0), deskWhiteMat);
      receptionDesk.position.set(cx, BASE_Y + 0.65, cz);
      const holoScreen = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 0.2), monitorScreenMat);
      holoScreen.position.set(cx, BASE_Y + 2.4, b.minZ + 0.8);
      const boardroomTableF2 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.85, 2.4), deskWoodMat);
      boardroomTableF2.position.set(cx, BASE_Y + 4.6, cz - 3);
      bGroup.add(receptionDesk, holoScreen, boardroomTableF2);
    } else if (b.id === 'bldg_mv_galleria_mall') {
      const cafeCounter = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.15, 2.2), deskWoodMat);
      cafeCounter.position.set(cx - 4, BASE_Y + 0.65, cz);
      const supermarketAisle1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 8.0), deskWhiteMat);
      supermarketAisle1.position.set(cx + 5, BASE_Y + 1.2, cz);
      const fashionRack = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.6, 1.2), goldAccentMat);
      fashionRack.position.set(cx, BASE_Y + 4.9, cz + 4);
      bGroup.add(cafeCounter, supermarketAisle1, fashionRack);
    } else if (b.id === 'bldg_mv_sovereign_hotel') {
      const conciergeDesk = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.15, 2.2), deskWoodMat);
      conciergeDesk.position.set(cx, BASE_Y + 0.65, cz);
      const hotelBedF2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 2.6), deskWhiteMat);
      hotelBedF2.position.set(cx + 4, BASE_Y + 4.5, cz);
      const chandelier = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 10, 24), goldAccentMat);
      chandelier.rotation.x = Math.PI / 2;
      chandelier.position.set(cx, BASE_Y + 6.8, cz);
      bGroup.add(conciergeDesk, hotelBedF2, chandelier);
    } else if (b.id === 'bldg_mv_skyline_penthouse' || b.id === 'bldg_mv_maple_townhouse') {
      const livingSofa = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.85, 1.6),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 })
      );
      livingSofa.position.set(cx, BASE_Y + 0.5, cz - 2);
      const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 1.1), deskWoodMat);
      wardrobe.position.set(b.maxX - 2.2, BASE_Y + 1.3, cz);
      const masterBed = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.68, 2.4), deskWhiteMat);
      masterBed.position.set(cx, BASE_Y + (isMultiFloor ? 4.5 : 0.5), cz + 2.5);
      bGroup.add(livingSofa, wardrobe, masterBed);
    } else if (b.id === 'bldg_mv_high_court') {
      for (const xOff of [-9, -4.5, 4.5, 9]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 8.2, 12), limestoneMat);
        col.position.set(cx + xOff, BASE_Y + 4.1, b.minZ - 0.65);
        bGroup.add(col);
      }
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(5.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        goldAccentMat
      );
      dome.position.set(cx, BASE_Y + b.height + 2.4, cz);
      const judgeBench = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.35, 2.4), deskWoodMat);
      judgeBench.position.set(cx, BASE_Y + 0.75, cz + 4);
      bGroup.add(dome, judgeBench);
    } else if (b.id === 'bldg_mv_police_precinct') {
      const dispatchDesk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.2, 2.2), metalDarkMat);
      dispatchDesk.position.set(cx, BASE_Y + 0.65, cz);
      const cadMonitor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.2), monitorScreenMat);
      cadMonitor.position.set(cx, BASE_Y + 1.65, cz);
      bGroup.add(dispatchDesk, cadMonitor);
    } else if (b.id === 'bldg_mv_medical_center') {
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 0.45), redCrossMat);
      crossV.position.set(cx, BASE_Y + 7.2, b.minZ - 0.35);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 0.45), redCrossMat);
      crossH.position.set(cx, BASE_Y + 7.2, b.minZ - 0.35);
      const triageDesk = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.15, 2.2), deskWhiteMat);
      triageDesk.position.set(cx, BASE_Y + 0.65, cz);
      const heliPad = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.4, 24), goldAccentMat);
      heliPad.rotation.x = -Math.PI / 2;
      heliPad.position.set(cx, BASE_Y + b.height + 2.45, cz);
      bGroup.add(crossV, crossH, triageDesk, heliPad);
    } else if (b.id === 'bldg_mv_quantum_tech' || b.id === 'bldg_mv_polytechnic') {
      const labBench = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.1, 2.2), deskWhiteMat);
      labBench.position.set(cx, BASE_Y + 0.6, cz);
      const displayWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4, 6.2), monitorScreenMat);
      displayWall.position.set(b.minX + 0.8, BASE_Y + 2.4, cz);
      bGroup.add(labBench, displayWall);
    } else if (b.id === 'bldg_mv_symphony_theater') {
      const stage = new THREE.Mesh(new THREE.BoxGeometry(10, 0.85, 5.5), deskWoodMat);
      stage.position.set(cx, BASE_Y + 0.5, b.maxZ - 4.5);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.6, 0.25), monitorScreenMat);
      screen.position.set(cx, BASE_Y + 3.1, b.maxZ - 1.2);
      bGroup.add(stage, screen);
    } else if (b.id === 'bldg_mv_transit_terminal') {
      const ticketCounter = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.15, 2.2), metalDarkMat);
      ticketCounter.position.set(cx - 3, BASE_Y + 0.65, cz);
      const liftPostL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 0.4), goldAccentMat);
      liftPostL.position.set(cx + 6, BASE_Y + 1.85, cz - 2.2);
      const liftPostR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 0.4), goldAccentMat);
      liftPostR.position.set(cx + 6, BASE_Y + 1.85, cz + 2.2);
      bGroup.add(ticketCounter, liftPostL, liftPostR);
    } else if (b.id === 'bldg_mv_waterfront_bistro') {
      const barCounter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 2.0), deskWoodMat);
      barCounter.position.set(cx, BASE_Y + 0.65, cz + 3);
      for (const txOff of [-5, 0, 5]) {
        const dTable = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.82, 14), deskWhiteMat);
        dTable.position.set(cx + txOff, BASE_Y + 0.46, cz - 2);
        bGroup.add(dTable);
      }
      bGroup.add(barCounter);
    }

    rootGroup.add(bGroup);
  });

  // 10. Render All 18 District-Varied Procedural Skyline Buildings (GENERATED_METROVALE_BUILDINGS)
  const brickTownhouseMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72, metalness: 0.08 });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.2 });
  const warehouseSteelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.45 });

  GENERATED_METROVALE_BUILDINGS.forEach((b, idx) => {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const bGroup = new THREE.Group();

    if (b.id.includes('townhouse')) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, b.height, d), brickTownhouseMat);
      body.position.set(cx, BASE_Y + b.height / 2, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      const pitchedRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.68, 3.4, 4), roofSlateMat);
      pitchedRoof.rotation.y = Math.PI / 4;
      pitchedRoof.position.set(cx, BASE_Y + b.height + 1.7, cz);
      bGroup.add(body, pitchedRoof);
    } else if (b.id.includes('warehouse') || b.id.includes('parking')) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, b.height, d), warehouseSteelMat);
      body.position.set(cx, BASE_Y + b.height / 2, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.8, d + 0.6), metalDarkMat);
      cornice.position.set(cx, BASE_Y + b.height + 0.4, cz);
      bGroup.add(body, cornice);
    } else {
      const style = palette[(idx + 1) % palette.length];
      const tex = createMetrovaleFacadeTexture(style.base, style.lit, maxAnisotropy);
      tex.repeat.set(Math.max(1, Math.round(w / 9)), Math.max(1, Math.round(b.height / 12)));
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissive: new THREE.Color(0xfff1c2),
        emissiveMap: tex,
        emissiveIntensity: 0.0,
        roughness: 0.34,
        metalness: 0.42,
      });
      windowMaterials.push(mat);

      const podiumH = Math.min(5.2, b.height * 0.22);
      const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, podiumH, d + 1.0), metalDarkMat);
      podium.position.set(cx, BASE_Y + podiumH / 2, cz);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, b.height, d), mat);
      tower.position.set(cx, BASE_Y + b.height / 2, cz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      bGroup.add(podium, tower);

      if (b.height >= 36) {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 2.6, d * 0.72), metalDarkMat);
        crown.position.set(cx, BASE_Y + b.height + 1.3, cz);
        bGroup.add(crown);
      }
    }

    rootGroup.add(bGroup);
  });

  const update = (playerX: number, playerZ: number, nightFactor: number, elapsed: number) => {
    const dist = Math.hypot(playerX - -2400, playerZ - -5400);
    const isNearMetrovale = dist < 1750;
    if (rootGroup.visible !== isNearMetrovale) {
      rootGroup.visible = isNearMetrovale;
    }
    if (!isNearMetrovale) return;

    const winEmissive = nightFactor * 0.78;
    for (const mat of windowMaterials) {
      mat.emissiveIntensity = winEmissive;
    }
    for (const mat of emissiveSignMaterials) {
      mat.emissiveIntensity = 0.25 + nightFactor * 0.65;
    }
    streetLightBulbMaterial.emissiveIntensity = 0.2 + nightFactor * 1.1;

    // 16-second 3-phase traffic signal cycle matching Vice Bay
    const cycle = elapsed % 16;
    for (const sig of trafficSignals) {
      if (sig.axis === 'NS') {
        sig.greenMat.emissiveIntensity = cycle < 6 ? 0.95 : 0.08;
        sig.amberMat.emissiveIntensity = cycle >= 6 && cycle < 8 ? 0.95 : 0.08;
        sig.redMat.emissiveIntensity = cycle >= 8 ? 0.95 : 0.08;
      } else {
        sig.redMat.emissiveIntensity = cycle < 8 ? 0.95 : 0.08;
        sig.greenMat.emissiveIntensity = cycle >= 8 && cycle < 14 ? 0.95 : 0.08;
        sig.amberMat.emissiveIntensity = cycle >= 14 ? 0.95 : 0.08;
      }
    }
  };

  return {
    rootGroup,
    windowMaterials,
    emissiveSignMaterials,
    streetLightBulbMaterial,
    trafficSignals,
    hingeDoorMeshes,
    update,
  };
}
