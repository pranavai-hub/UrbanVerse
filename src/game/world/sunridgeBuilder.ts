import * as THREE from 'three';
import {
  SUNRIDGE_LANDMARK_BUILDINGS,
  GENERATED_SUNRIDGE_BUILDINGS,
  SUNRIDGE_BUS_STOPS,
} from './sunridgeHills';
import { TrafficSignalHead } from './viceBayBuilder';

export interface SunridgeSceneHandles {
  rootGroup: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  streetLightBulbMaterial: THREE.MeshStandardMaterial;
  trafficSignals: TrafficSignalHead[];
  hingeDoorMeshes: Map<string, THREE.Object3D>;
  update: (playerX: number, playerZ: number, nightFactor: number, elapsed: number) => void;
}

const BASE_Y = 28.0; // Sunridge Hills plateau elevation from islandGeography.ts

function createSunridgeFacadeTexture(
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
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  const cols = 6;
  const rows = 8;
  const padX = 8;
  const padY = 8;
  const cellW = 256 / cols;
  const cellH = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isLit = (r * 7 + c * 13) % 4 !== 0;
      ctx.fillStyle = isLit ? litColor : '#1e293b';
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

function getSunridgeInteriorTheme(id: string): {
  wall: number;
  floor: number;
  roof: number;
  accent: number;
  pitchedRoof: boolean;
} {
  switch (id) {
    case 'bldg_sr_crestview_villa':
      return { wall: 0xf8fafc, floor: 0x78350f, roof: 0x334155, accent: 0xf59e0b, pitchedRoof: false };
    case 'bldg_sr_solaris_villa':
      return { wall: 0xfef3c7, floor: 0x92400e, roof: 0xc2410c, accent: 0x10b981, pitchedRoof: false };
    case 'bldg_sr_maple_family_house':
      return { wall: 0xfde68a, floor: 0x78350f, roof: 0x9a3412, accent: 0x22c55e, pitchedRoof: true };
    case 'bldg_sr_valley_academy':
      return { wall: 0xe2e8f0, floor: 0x475569, roof: 0x1e3a8a, accent: 0x3b82f6, pitchedRoof: false };
    case 'bldg_sr_oakwood_apartments':
      return { wall: 0xcbd5e1, floor: 0x334155, roof: 0x475569, accent: 0x38bdf8, pitchedRoof: false };
    case 'bldg_sr_oakridge_mansion':
      return { wall: 0xfef2f2, floor: 0x451a03, roof: 0x7c2d12, accent: 0xa855f7, pitchedRoof: true };
    case 'bldg_sr_cedar_duplex':
      return { wall: 0xfed7aa, floor: 0x78350f, roof: 0x9a3412, accent: 0xf97316, pitchedRoof: true };
    case 'bldg_sr_community_clinic':
      return { wall: 0xf1f5f9, floor: 0xcbd5e1, roof: 0x0284c7, accent: 0xef4444, pitchedRoof: false };
    case 'bldg_sr_public_safety':
      return { wall: 0x334155, floor: 0x1e293b, roof: 0x991b1b, accent: 0x3b82f6, pitchedRoof: false };
    case 'bldg_sr_willow_creek_home':
      return { wall: 0xd1fae5, floor: 0x78350f, roof: 0x065f46, accent: 0x06b6d4, pitchedRoof: true };
    case 'bldg_sr_meadow_farmhouse':
      return { wall: 0xfef9c3, floor: 0x713f12, roof: 0x854d0e, accent: 0x84cc16, pitchedRoof: true };
    case 'bldg_sr_village_market':
      return { wall: 0xffedd5, floor: 0x451a03, roof: 0xb45309, accent: 0xeab308, pitchedRoof: false };
    case 'bldg_sr_hillside_bistro':
      return { wall: 0xfce7f3, floor: 0x451a03, roof: 0x9d174d, accent: 0xec4899, pitchedRoof: true };
    case 'bldg_sr_auto_fuel_station':
      return { wall: 0x475569, floor: 0x1e293b, roof: 0x0284c7, accent: 0xf97316, pitchedRoof: false };
    case 'bldg_sr_community_center':
      return { wall: 0xf1f5f9, floor: 0x78350f, roof: 0x15803d, accent: 0x10b981, pitchedRoof: true };
    default:
      return { wall: 0xe2e8f0, floor: 0x78350f, roof: 0x9a3412, accent: 0x38bdf8, pitchedRoof: true };
  }
}

const DOOR_ID_BY_BUILDING: Record<string, string> = {
  bldg_sr_crestview_villa: 'int_sr_door_crestview_villa',
  bldg_sr_solaris_villa: 'int_sr_door_solaris_villa',
  bldg_sr_maple_family_house: 'int_sr_door_maple_house',
  bldg_sr_valley_academy: 'int_sr_door_valley_academy',
  bldg_sr_oakwood_apartments: 'int_sr_door_oakwood_apartments',
  bldg_sr_oakridge_mansion: 'int_sr_door_oakridge_mansion',
  bldg_sr_cedar_duplex: 'int_sr_door_cedar_duplex',
  bldg_sr_community_clinic: 'int_sr_door_community_clinic',
  bldg_sr_public_safety: 'int_sr_door_public_safety',
  bldg_sr_willow_creek_home: 'int_sr_door_willow_creek_home',
  bldg_sr_meadow_farmhouse: 'int_sr_door_meadow_farmhouse',
  bldg_sr_village_market: 'int_sr_door_village_market',
  bldg_sr_hillside_bistro: 'int_sr_door_hillside_bistro',
  bldg_sr_auto_fuel_station: 'int_sr_door_auto_fuel',
  bldg_sr_community_center: 'int_sr_door_community_center',
};

/**
 * PHASE 13 — Constructs the complete 3D Sunridge Hills Residential & Suburban Region around (-13600, 28.0, 5400):
 * - 10 distinct residential & suburban districts, neighborhood lawns, suburban roads, curved hillside lanes
 * - Sunridge Central Community Roundabout & Timber Gazebo, sidewalks, crosswalks, cycling paths & driveways
 * - Willow Creek fresh stream with Stone Arch Road Bridge & Wooden Footbridge
 * - Sunridge Community Park, Botanical Duck Pond, Children's Playground, Sports Court & Picnic Areas
 * - Sunridge Trail & Pickup Outpost Showroom Canopy & Auto Fuel Station Canopy
 * - 15 enterable homes, schools, clinics, public safety, community hall & shopping street businesses with furnished interiors
 * - 20 varied suburban villas, family houses, duplexes, townhouses, apartments, gated mansions & farmhouses
 */
export function buildSunridgeHills(
  scene: THREE.Scene,
  maxAnisotropy: number
): SunridgeSceneHandles {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'sunridge_hills_3d_suburb';
  scene.add(rootGroup);

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [];
  const trafficSignals: TrafficSignalHead[] = [];
  const hingeDoorMeshes = new Map<string, THREE.Object3D>();

  // 1. Suburban Meadow Lawn Apron at Y = 28.0m
  const lawnGeo = new THREE.PlaneGeometry(480, 470);
  lawnGeo.rotateX(-Math.PI / 2);
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x2d5a34,
    roughness: 0.92,
    metalness: 0.02,
  });
  const lawnMesh = new THREE.Mesh(lawnGeo, lawnMat);
  lawnMesh.position.set(-13600, BASE_Y + 0.01, 5400);
  lawnMesh.receiveShadow = true;
  rootGroup.add(lawnMesh);

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x262d3b,
    roughness: 0.72,
    metalness: 0.1,
  });
  const laneLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const crosswalkMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.8,
    metalness: 0.05,
  });
  const bikeLaneMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.78,
    metalness: 0.05,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x78716c,
    roughness: 0.82,
    metalness: 0.08,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.65,
    metalness: 0.1,
  });

  // 2. Sunridge Hills Suburban Road Network (East-West & North-South Streets)
  const ewStreets: Array<{ z: number; width: number; len: number }> = [
    { z: 5280, width: 13, len: 440 }, // North Crestview Ridge Road
    { z: 5400, width: 16, len: 455 }, // Main Sunridge Shopping & School Boulevard
    { z: 5515, width: 13, len: 430 }, // South Countryside & Park Lane
  ];
  for (const st of ewStreets) {
    const geo = new THREE.PlaneGeometry(st.len, st.width);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(-13600, BASE_Y + 0.03, st.z);
    mesh.receiveShadow = true;
    const lineGeo = new THREE.PlaneGeometry(st.len - 16, 0.3);
    lineGeo.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeo, laneLineMat);
    line.position.set(-13600, BASE_Y + 0.04, st.z);

    // Sidewalks & green cycling paths along Main Sunridge Boulevard
    const swN = new THREE.Mesh(new THREE.BoxGeometry(st.len, 0.14, 2.2), sidewalkMat);
    swN.position.set(-13600, BASE_Y + 0.07, st.z - st.width / 2 - 1.1);
    const swS = new THREE.Mesh(new THREE.BoxGeometry(st.len, 0.14, 2.2), sidewalkMat);
    swS.position.set(-13600, BASE_Y + 0.07, st.z + st.width / 2 + 1.1);
    rootGroup.add(mesh, line, swN, swS);

    if (st.z === 5400) {
      const bikeGeo = new THREE.PlaneGeometry(st.len - 20, 1.4);
      bikeGeo.rotateX(-Math.PI / 2);
      const bikeN = new THREE.Mesh(bikeGeo, bikeLaneMat);
      bikeN.position.set(-13600, BASE_Y + 0.036, st.z - st.width / 2 + 1.0);
      const bikeS = new THREE.Mesh(bikeGeo, bikeLaneMat);
      bikeS.position.set(-13600, BASE_Y + 0.036, st.z + st.width / 2 - 1.0);
      rootGroup.add(bikeN, bikeS);
    }
  }

  const nsStreets: Array<{ x: number; width: number; len: number }> = [
    { x: -13665, width: 13, len: 430 }, // West Maple Family Avenue
    { x: -13600, width: 16, len: 445 }, // Central Sunridge Parkway
    { x: -13510, width: 13, len: 430 }, // East Oakwood & Creek Drive
  ];
  for (const st of nsStreets) {
    const geo = new THREE.PlaneGeometry(st.width, st.len);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(st.x, BASE_Y + 0.032, 5400);
    mesh.receiveShadow = true;
    const lineGeo = new THREE.PlaneGeometry(0.3, st.len - 16);
    lineGeo.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeo, laneLineMat);
    line.position.set(st.x, BASE_Y + 0.042, 5400);

    const swW = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, st.len), sidewalkMat);
    swW.position.set(st.x - st.width / 2 - 1.1, BASE_Y + 0.07, 5400);
    const swE = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, st.len), sidewalkMat);
    swE.position.set(st.x + st.width / 2 + 1.1, BASE_Y + 0.07, 5400);
    rootGroup.add(mesh, line, swW, swE);
  }

  // Curved Northwest Hillside Scenic Drive connecting Crestview Villas
  const curvedHillsideGeo = new THREE.RingGeometry(48, 56, 28, 1, Math.PI * 0.5, Math.PI * 0.5);
  curvedHillsideGeo.rotateX(-Math.PI / 2);
  const curvedHillsideRoad = new THREE.Mesh(curvedHillsideGeo, roadMat);
  curvedHillsideRoad.position.set(-13720, BASE_Y + 0.034, 5270);
  rootGroup.add(curvedHillsideRoad);

  // Zebra Crosswalks at Key Suburban Intersections
  const intersections: Array<[number, number]> = [
    [-13600, 5400],
    [-13665, 5400],
    [-13510, 5400],
    [-13600, 5280],
    [-13600, 5515],
  ];
  const stripeGeo = new THREE.PlaneGeometry(0.7, 3.0);
  stripeGeo.rotateX(-Math.PI / 2);
  for (const [ix, iz] of intersections) {
    for (let s = -2; s <= 2; s++) {
      const stripeN = new THREE.Mesh(stripeGeo, crosswalkMat);
      stripeN.position.set(ix + s * 1.4, BASE_Y + 0.048, iz - 9.2);
      const stripeS = new THREE.Mesh(stripeGeo, crosswalkMat);
      stripeS.position.set(ix + s * 1.4, BASE_Y + 0.048, iz + 9.2);
      rootGroup.add(stripeN, stripeS);
    }
  }

  // 3. Central Sunridge Community Roundabout & Timber Clock Gazebo at (-13600, 28.0, 5400)
  const roundaboutRingGeo = new THREE.RingGeometry(10.5, 21.5, 36);
  roundaboutRingGeo.rotateX(-Math.PI / 2);
  const roundaboutRoad = new THREE.Mesh(roundaboutRingGeo, roadMat);
  roundaboutRoad.position.set(-13600, BASE_Y + 0.045, 5400);

  const roundaboutLawn = new THREE.Mesh(
    new THREE.CylinderGeometry(9.8, 10.4, 0.42, 32),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
  );
  roundaboutLawn.position.set(-13600, BASE_Y + 0.21, 5400);

  const gazeboPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.6, 0.55, 8),
    stoneMat
  );
  gazeboPlinth.position.set(-13600, BASE_Y + 0.65, 5400);
  for (let a = 0; a < 6; a++) {
    const angle = (a * Math.PI) / 3;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.4, 8), timberMat);
    post.position.set(
      -13600 + Math.cos(angle) * 3.4,
      BASE_Y + 2.5,
      5400 + Math.sin(angle) * 3.4
    );
    rootGroup.add(post);
  }
  const gazeboRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 2.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.55 })
  );
  gazeboRoof.position.set(-13600, BASE_Y + 5.3, 5400);
  const gazeboLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
  });
  emissiveSignMaterials.push(gazeboLanternMat);
  const gazeboFinial = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), gazeboLanternMat);
  gazeboFinial.position.set(-13600, BASE_Y + 6.65, 5400);
  rootGroup.add(roundaboutRoad, roundaboutLawn, gazeboPlinth, gazeboRoof, gazeboFinial);

  // 4. Willow Creek Fresh Stream (X = -13492, Z = 5180..5620) + Stone Arch Bridge & Timber Footbridge
  const creekWaterGeo = new THREE.PlaneGeometry(9.5, 440);
  creekWaterGeo.rotateX(-Math.PI / 2);
  const creekWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.16,
    metalness: 0.65,
  });
  const creekWater = new THREE.Mesh(creekWaterGeo, creekWaterMat);
  creekWater.position.set(-13492, BASE_Y + 0.02, 5400);

  const bankWest = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 440), stoneMat);
  bankWest.position.set(-13497.4, BASE_Y + 0.19, 5400);
  const bankEast = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 440), stoneMat);
  bankEast.position.set(-13486.6, BASE_Y + 0.19, 5400);

  // Stone Arch Road Bridge at Z = 5400
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.45, 18), stoneMat);
  bridgeDeck.position.set(-13492, BASE_Y + 0.25, 5400);
  const bridgeParapetN = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 0.6), stoneMat);
  bridgeParapetN.position.set(-13492, BASE_Y + 0.95, 5391.3);
  const bridgeParapetS = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 0.6), stoneMat);
  bridgeParapetS.position.set(-13492, BASE_Y + 0.95, 5408.7);

  // Timber Pedestrian Footbridge at Z = 5460
  const footbridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(13, 0.28, 4.2), timberMat);
  footbridgeDeck.position.set(-13492, BASE_Y + 0.35, 5460);
  const footRailN = new THREE.Mesh(new THREE.BoxGeometry(13, 0.95, 0.18), timberMat);
  footRailN.position.set(-13492, BASE_Y + 0.9, 5458);
  const footRailS = new THREE.Mesh(new THREE.BoxGeometry(13, 0.95, 0.18), timberMat);
  footRailS.position.set(-13492, BASE_Y + 0.9, 5462);
  rootGroup.add(
    creekWater,
    bankWest,
    bankEast,
    bridgeDeck,
    bridgeParapetN,
    bridgeParapetS,
    footbridgeDeck,
    footRailN,
    footRailS
  );

  // 5. Sunridge Community Park, Botanical Duck Pond, Children's Playground & Sports Court
  // Park spans X = -13615..-13520, Z = 5418..5500
  const parkGrassGeo = new THREE.PlaneGeometry(88, 76);
  parkGrassGeo.rotateX(-Math.PI / 2);
  const parkGrass = new THREE.Mesh(
    parkGrassGeo,
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 })
  );
  parkGrass.position.set(-13566, BASE_Y + 0.025, 5458);
  rootGroup.add(parkGrass);

  // Botanical Duck Pond at (-13582, 5464)
  const pondGeo = new THREE.CircleGeometry(13.5, 28);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMesh = new THREE.Mesh(pondGeo, creekWaterMat);
  pondMesh.position.set(-13582, BASE_Y + 0.04, 5464);
  const pondRimGeo = new THREE.RingGeometry(13.3, 14.8, 28);
  pondRimGeo.rotateX(-Math.PI / 2);
  const pondRim = new THREE.Mesh(pondRimGeo, stoneMat);
  pondRim.position.set(-13582, BASE_Y + 0.045, 5464);
  rootGroup.add(pondMesh, pondRim);

  // Children's Playground at (-13554, 5444) — Slide, Swings & Climbing Frame
  const playMatGeo = new THREE.PlaneGeometry(16, 14);
  playMatGeo.rotateX(-Math.PI / 2);
  const playMat = new THREE.Mesh(
    playMatGeo,
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 })
  );
  playMat.position.set(-13554, BASE_Y + 0.04, 5444);
  const slideTower = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.2, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 })
  );
  slideTower.position.set(-13557, BASE_Y + 1.6, 5443);
  const slideChute = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.25, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
  );
  slideChute.rotation.z = -0.45;
  slideChute.position.set(-13554.5, BASE_Y + 1.2, 5443);
  const swingBeam = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.24, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 })
  );
  swingBeam.position.set(-13551, BASE_Y + 2.7, 5446);
  const swingPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8), stoneMat);
  swingPostL.position.set(-13553.4, BASE_Y + 1.4, 5446);
  const swingPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8), stoneMat);
  swingPostR.position.set(-13548.6, BASE_Y + 1.4, 5446);
  rootGroup.add(playMat, slideTower, slideChute, swingBeam, swingPostL, swingPostR);

  // Community Basketball & Tennis Sports Court at (-13546, 5476)
  const courtGeo = new THREE.PlaneGeometry(24, 15);
  courtGeo.rotateX(-Math.PI / 2);
  const courtMesh = new THREE.Mesh(
    courtGeo,
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 })
  );
  courtMesh.position.set(-13546, BASE_Y + 0.045, 5476);
  const courtBorderGeo = new THREE.PlaneGeometry(25.6, 16.6);
  courtBorderGeo.rotateX(-Math.PI / 2);
  const courtBorder = new THREE.Mesh(
    courtBorderGeo,
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 })
  );
  courtBorder.position.set(-13546, BASE_Y + 0.038, 5476);
  for (const hx of [-13557, -13535]) {
    const hoopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.5, 8), stoneMat);
    hoopPole.position.set(hx, BASE_Y + 1.75, 5476);
    const backboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.2, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    backboard.position.set(hx + (hx < -13546 ? 0.35 : -0.35), BASE_Y + 3.2, 5476);
    rootGroup.add(hoopPole, backboard);
  }
  rootGroup.add(courtBorder, courtMesh);

  // Park Bench at (-13588, 28.0, 5455) matching int_sr_park_bench
  const parkBenchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 0.85), timberMat);
  parkBenchSeat.position.set(-13588, BASE_Y + 0.32, 5455);
  const parkBenchBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.16), timberMat);
  parkBenchBack.position.set(-13588, BASE_Y + 0.72, 5455.35);
  rootGroup.add(parkBenchSeat, parkBenchBack);

  // Suburban Trees (Maple, Oak & Pine Canopy Clusters) across Park & Residential Lawns
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const leafPalette = [
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.8 }), // Autumn gold maple
    new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.8 }), // Red maple
  ];
  const treeCoords: Array<[number, number, number]> = [
    [-13594, 5444, 0],
    [-13572, 5444, 1],
    [-13596, 5478, 2],
    [-13570, 5482, 0],
    [-13532, 5442, 1],
    [-13682, 5318, 0],
    [-13728, 5318, 2],
    [-13725, 5448, 1],
    [-13680, 5448, 0],
    [-13555, 5232, 1],
    [-13478, 5432, 0],
    [-13478, 5498, 2],
    [-13595, 5535, 0],
    [-13655, 5535, 1],
  ];
  for (const [tx, tz, cIdx] of treeCoords) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 3.2, 7), trunkMat);
    trunk.position.set(tx, BASE_Y + 1.6, tz);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), leafPalette[cIdx % leafPalette.length]);
    crown.position.set(tx, BASE_Y + 4.1, tz);
    rootGroup.add(trunk, crown);
  }

  // 6. Sunridge Trail & Pickup Outpost Showroom Canopy (-13564, 5400) & Fuel Station Canopy (-13538, 5264)
  const canopyRoofMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.7,
  });
  const showroomRoof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.45, 20), canopyRoofMat);
  showroomRoof.position.set(-13564, BASE_Y + 5.4, 5400);
  const showroomSignMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.65,
  });
  emissiveSignMaterials.push(showroomSignMat);
  const showroomTrim = new THREE.Mesh(new THREE.BoxGeometry(12.3, 0.28, 20.3), showroomSignMat);
  showroomTrim.position.set(-13564, BASE_Y + 5.62, 5400);
  for (const [px, pz] of [
    [-13569, 5391],
    [-13559, 5391],
    [-13569, 5409],
    [-13559, 5409],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.4, 10), canopyRoofMat);
    col.position.set(px, BASE_Y + 2.7, pz);
    rootGroup.add(col);
  }
  rootGroup.add(showroomRoof, showroomTrim);

  // Fuel Station Forecourt Canopy & Fuel Pumps at (-13538, 5266)
  const fuelCanopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.45, 7.5), canopyRoofMat);
  fuelCanopy.position.set(-13538, BASE_Y + 4.8, 5267);
  const fuelTrim = new THREE.Mesh(new THREE.BoxGeometry(16.3, 0.26, 7.8), showroomSignMat);
  fuelTrim.position.set(-13538, BASE_Y + 5.02, 5267);
  for (const px of [-13543, -13538, -13533]) {
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.8, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 })
    );
    pump.position.set(px, BASE_Y + 0.9, 5267);
    rootGroup.add(pump);
  }
  rootGroup.add(fuelCanopy, fuelTrim);

  // 7. Route 301 Suburban Bus Stop Shelters, Streetlights & Traffic Signals
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
    roughness: 0.15,
  });
  for (const stop of SUNRIDGE_BUS_STOPS) {
    const sg = new THREE.Group();
    sg.position.set(stop.pos.x, BASE_Y, stop.pos.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 1.8), canopyRoofMat);
    roof.position.y = 2.65;
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 0.1), shelterGlassMat);
    backGlass.position.set(0, 1.3, -0.75);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.55), timberMat);
    bench.position.set(0, 0.35, -0.4);
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.0, 8), canopyRoofMat);
    signPole.position.set(2.2, 1.5, 0.5);
    const signTop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.14), showroomSignMat);
    signTop.position.set(2.2, 2.85, 0.5);
    sg.add(roof, backGlass, bench, signPole, signTop);
    rootGroup.add(sg);
  }

  const streetLightBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.65,
  });
  for (let x = -13780; x <= -13420; x += 45) {
    for (const z of [5390, 5410]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 6.2, 8), poleMat);
      pole.position.set(x, BASE_Y + 3.1, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), streetLightBulbMaterial);
      bulb.position.set(x, BASE_Y + 6.2, z + (z < 5400 ? 0.7 : -0.7));
      rootGroup.add(pole, bulb);
    }
  }

  for (const [ix, iz] of intersections) {
    const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.4, 8), poleMat);
    sigPole.position.set(ix + 8.5, BASE_Y + 2.7, iz + 8.5);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.1 });
    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redMat);
    rBulb.position.set(ix + 8.5, BASE_Y + 5.1, iz + 8.2);
    const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), amberMat);
    yBulb.position.set(ix + 8.5, BASE_Y + 4.75, iz + 8.2);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), greenMat);
    gBulb.position.set(ix + 8.5, BASE_Y + 4.4, iz + 8.2);
    rootGroup.add(sigPole, rBulb, yBulb, gBulb);
    trafficSignals.push({ group: rootGroup, axis: 'NS', redMat, amberMat, greenMat });
  }

  // 8. 15 Enterable Sunridge Hills Homes, Schools, Clinic, Public Safety & Shopping Street Buildings
  const interiorCeilingLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfffbeb,
    emissiveIntensity: 0.85,
  });
  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.55,
    roughness: 0.12,
    metalness: 0.4,
  });
  const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
  const deskWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const monitorMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
  });
  const bedFabricMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
  const sofaFabricMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });

  SUNRIDGE_LANDMARK_BUILDINGS.forEach((b) => {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const isMultiFloor = (b.floors ?? 1) >= 2;
    const shellH = Math.min(b.height, isMultiFloor ? 8.8 : Math.min(b.height, 6.8));
    const theme = getSunridgeInteriorTheme(b.id);

    const bGroup = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({
      color: theme.wall,
      roughness: 0.45,
      metalness: 0.15,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: theme.floor,
      roughness: 0.32,
      metalness: 0.12,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: theme.roof,
      roughness: 0.55,
      metalness: 0.2,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: theme.accent,
      emissive: theme.accent,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    emissiveSignMaterials.push(accentMat);

    // Interior Floor Slab & Driveway Apron
    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), floorMat);
    floorSlab.position.set(cx, BASE_Y + 0.1, cz);
    floorSlab.receiveShadow = true;
    bGroup.add(floorSlab);

    for (const lzOff of [-d * 0.22, d * 0.22]) {
      const ceilingLight = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.52, 0.12, 0.45),
        interiorCeilingLightMat
      );
      ceilingLight.position.set(cx, BASE_Y + shellH - 0.35, cz + lzOff);
      bGroup.add(ceilingLight);
    }

    const activeDoor = b.walkInDoor ?? {
      x: cx,
      z: b.maxZ,
      radius: 3.6,
      side: b.interiorDoorSide ?? 'south',
    };
    const doorSide = activeDoor.side;
    const doorGap = 5.6;

    // Paved Front Driveway / Walkway outside the doorway
    const driveW = doorSide === 'south' || doorSide === 'north' ? 4.8 : 6.5;
    const driveD = doorSide === 'south' || doorSide === 'north' ? 6.5 : 4.8;
    const driveX =
      doorSide === 'east' ? b.maxX + 3.2 : doorSide === 'west' ? b.minX - 3.2 : activeDoor.x;
    const driveZ =
      doorSide === 'south' ? b.maxZ + 3.2 : doorSide === 'north' ? b.minZ - 3.2 : activeDoor.z;
    const driveway = new THREE.Mesh(new THREE.BoxGeometry(driveW, 0.08, driveD), sidewalkMat);
    driveway.position.set(driveX, BASE_Y + 0.04, driveZ);
    bGroup.add(driveway);

    // Perimeter Walls with Real Open Walk-In Portal + Porch Awning + Hinged Door
    if (doorSide === 'south' || doorSide === 'north') {
      const wWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, shellH, d), wallMat);
      wWall.position.set(b.minX, BASE_Y + shellH / 2, cz);
      const eWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, shellH, d), wallMat);
      eWall.position.set(b.maxX, BASE_Y + shellH / 2, cz);
      const backZ = doorSide === 'south' ? b.minZ : b.maxZ;
      const doorZ = doorSide === 'south' ? b.maxZ : b.minZ;
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.55), wallMat);
      backWall.position.set(cx, BASE_Y + shellH / 2, backZ);

      const panelW = Math.max(2, (w - doorGap) / 2);
      const fLeft = new THREE.Mesh(new THREE.BoxGeometry(panelW, shellH, 0.55), wallMat);
      fLeft.position.set(b.minX + panelW / 2, BASE_Y + shellH / 2, doorZ);
      const fRight = new THREE.Mesh(new THREE.BoxGeometry(panelW, shellH, 0.55), wallMat);
      fRight.position.set(b.maxX - panelW / 2, BASE_Y + shellH / 2, doorZ);
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(doorGap + 0.4, Math.max(1.5, shellH - 3.8), 0.55),
        wallMat
      );
      lintel.position.set(activeDoor.x, BASE_Y + 3.8 + (shellH - 3.8) / 2, doorZ);
      const porchAwning = new THREE.Mesh(
        new THREE.BoxGeometry(doorGap + 1.4, 0.24, 2.2),
        roofMat
      );
      porchAwning.position.set(
        activeDoor.x,
        BASE_Y + 3.65,
        doorZ + (doorSide === 'south' ? 1.1 : -1.1)
      );

      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(activeDoor.x - 1.0, BASE_Y, doorZ);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.1, 0.14), glassDoorMat);
      doorLeaf.position.set(1.0, 1.55, 0);
      pivotGroup.add(doorLeaf);
      rootGroup.add(pivotGroup);
      const doorId = DOOR_ID_BY_BUILDING[b.id] ?? `door_${b.id}`;
      hingeDoorMeshes.set(doorId, pivotGroup);

      bGroup.add(wWall, eWall, backWall, fLeft, fRight, lintel, porchAwning);
    } else {
      const doorOnEast = doorSide === 'east';
      const nWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.55), wallMat);
      nWall.position.set(cx, BASE_Y + shellH / 2, b.minZ);
      const sWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.55), wallMat);
      sWall.position.set(cx, BASE_Y + shellH / 2, b.maxZ);
      const doorX = doorOnEast ? b.maxX : b.minX;
      const backX = doorOnEast ? b.minX : b.maxX;
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, shellH, d), wallMat);
      backWall.position.set(backX, BASE_Y + shellH / 2, cz);

      const sidePanelLen = Math.max(2, (d - doorGap) / 2);
      const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(0.55, shellH, sidePanelLen), wallMat);
      frontLeft.position.set(doorX, BASE_Y + shellH / 2, b.minZ + sidePanelLen / 2);
      const frontRight = new THREE.Mesh(new THREE.BoxGeometry(0.55, shellH, sidePanelLen), wallMat);
      frontRight.position.set(doorX, BASE_Y + shellH / 2, b.maxZ - sidePanelLen / 2);
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, Math.max(1.5, shellH - 3.8), doorGap + 0.4),
        wallMat
      );
      lintel.position.set(doorX, BASE_Y + 3.8 + (shellH - 3.8) / 2, activeDoor.z);
      const porchAwning = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.24, doorGap + 1.4),
        roofMat
      );
      porchAwning.position.set(
        doorX + (doorOnEast ? 1.1 : -1.1),
        BASE_Y + 3.65,
        activeDoor.z
      );

      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(doorX, BASE_Y, activeDoor.z - 1.0);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.1, 2.0), glassDoorMat);
      doorLeaf.position.set(0, 1.55, 1.0);
      pivotGroup.add(doorLeaf);
      rootGroup.add(pivotGroup);
      const doorId = DOOR_ID_BY_BUILDING[b.id] ?? `door_${b.id}`;
      hingeDoorMeshes.set(doorId, pivotGroup);

      bGroup.add(nWall, sWall, backWall, frontLeft, frontRight, lintel, porchAwning);
    }

    // Roof Structure: Pitched Gable/Hip Roof for Suburban Homes or Modern Architectural Roof
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.4, d + 0.8), roofMat);
    roofSlab.position.set(cx, BASE_Y + shellH, cz);
    bGroup.add(roofSlab);

    if (b.height > shellH + 1.5) {
      const upperH = b.height - shellH;
      const tex = createSunridgeFacadeTexture('#334155', '#fef3c7', maxAnisotropy);
      tex.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(upperH / 6)));
      const upperMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissive: new THREE.Color(0xfff1c2),
        emissiveMap: tex,
        emissiveIntensity: 0.0,
        roughness: 0.4,
      });
      windowMaterials.push(upperMat);
      const upperBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, upperH, d * 0.94), upperMat);
      upperBox.position.set(cx, BASE_Y + shellH + upperH / 2, cz);
      bGroup.add(upperBox);
    } else if (theme.pitchedRoof) {
      const gable = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.64, 3.2, 4),
        roofMat
      );
      gable.rotation.y = Math.PI / 4;
      gable.position.set(cx, BASE_Y + shellH + 1.6, cz);
      bGroup.add(gable);
    }

    // Multi-Floor Mezzanine Platform, Staircase & Upper Bedroom/Balcony
    if (isMultiFloor) {
      const mezOffsetX = doorSide === 'east' ? -w * 0.22 : doorSide === 'west' ? w * 0.22 : 0;
      const mezOffsetZ = doorSide === 'south' ? -d * 0.2 : 0;
      const mezFloor = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.52, 0.24, d - 1.4),
        floorMat
      );
      mezFloor.position.set(cx + mezOffsetX, BASE_Y + 4.05, cz + mezOffsetZ);
      bGroup.add(mezFloor);

      const elevX = doorSide === 'west' ? b.maxX - 4.5 : b.minX + 4.5;
      const elevZ = b.minZ + 4.5;
      const stairX = elevX + (doorSide === 'west' ? -3.0 : 3.0);
      for (let step = 0; step < 8; step++) {
        const tread = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.65), timberMat);
        tread.position.set(stairX, BASE_Y + 0.45 + step * 0.48, elevZ + 1.8 + step * 0.55);
        bGroup.add(tread);
      }

      // Upper Floor Master Bed & Balcony Railing
      const upperBed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 2.0), bedFabricMat);
      upperBed.position.set(cx + mezOffsetX, BASE_Y + 4.5, cz + mezOffsetZ);
      bGroup.add(upperBed);
    }

    // Purpose-Specific Multi-Room Interior Furnishings (Living Room, Kitchen, Dining, Bedroom, Bathroom, Garage, Classroom, Clinic, Shop)
    if (
      b.id === 'bldg_sr_crestview_villa' ||
      b.id === 'bldg_sr_solaris_villa' ||
      b.id === 'bldg_sr_maple_family_house' ||
      b.id === 'bldg_sr_oakridge_mansion' ||
      b.id === 'bldg_sr_cedar_duplex' ||
      b.id === 'bldg_sr_willow_creek_home' ||
      b.id === 'bldg_sr_meadow_farmhouse' ||
      b.id === 'bldg_sr_oakwood_apartments'
    ) {
      // Room Partition Walls dividing Living/Kitchen, Bedroom & Bathroom
      const partitionA = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, d * 0.35), wallMat);
      partitionA.position.set(cx - w * 0.15, BASE_Y + 1.7, b.minZ + d * 0.2);
      const partitionB = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, d * 0.35), wallMat);
      partitionB.position.set(cx + w * 0.15, BASE_Y + 1.7, b.minZ + d * 0.2);

      // Living Room Sofa, Coffee Table & Flat-Screen TV
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.82, 1.3), sofaFabricMat);
      sofa.position.set(cx - w * 0.24, BASE_Y + 0.5, cz + d * 0.12);
      const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.9), deskWoodMat);
      coffeeTable.position.set(cx - w * 0.24, BASE_Y + 0.32, cz - 0.4);
      const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 0.35), monitorMat);
      tvStand.position.set(cx - w * 0.24, BASE_Y + 1.3, b.minZ + 0.8);

      // Kitchen Island Counter, Stove & Dining Room Table
      const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 1.1), deskWhiteMat);
      kitchenCounter.position.set(cx + w * 0.24, BASE_Y + 0.58, cz + d * 0.15);
      const diningTable = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 0.78, 12),
        deskWoodMat
      );
      diningTable.position.set(cx + w * 0.24, BASE_Y + 0.45, cz - d * 0.18);

      // Ground Floor Bedroom Bed, Wardrobe Closet & Bathroom Vanity
      const groundBed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 1.9), bedFabricMat);
      groundBed.position.set(b.minX + 3.2, BASE_Y + 0.42, b.minZ + 3.2);
      const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.85), deskWoodMat);
      wardrobe.position.set(b.maxX - 2.6, BASE_Y + 1.18, b.minZ + 2.2);
      const bathVanity = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.7), deskWhiteMat);
      bathVanity.position.set(cx, BASE_Y + 0.55, b.minZ + 1.8);

      bGroup.add(
        partitionA,
        partitionB,
        sofa,
        coffeeTable,
        tvStand,
        kitchenCounter,
        diningTable,
        groundBed,
        wardrobe,
        bathVanity
      );
    } else if (b.id === 'bldg_sr_valley_academy') {
      // School & College Lecture Desks, Teacher Lectern & Smart Chalkboard
      const lectern = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.2), deskWoodMat);
      lectern.position.set(cx, BASE_Y + 0.65, b.minZ + 4.0);
      const smartBoard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 0.22), monitorMat);
      smartBoard.position.set(cx, BASE_Y + 2.4, b.minZ + 0.7);
      for (const rz of [5360, 5366, 5372]) {
        for (const rx of [cx - 6, cx, cx + 6]) {
          const studentDesk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.78, 1.1), deskWhiteMat);
          studentDesk.position.set(rx, BASE_Y + 0.48, rz);
          bGroup.add(studentDesk);
        }
      }
      bGroup.add(lectern, smartBoard);
    } else if (b.id === 'bldg_sr_community_clinic') {
      // Medical Clinic Reception, Pharmacy Counter & Patient Care Beds
      const triageDesk = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.1, 1.4), deskWhiteMat);
      triageDesk.position.set(cx, BASE_Y + 0.65, cz);
      for (const bx of [b.minX + 3.5, b.maxX - 3.5]) {
        const medBed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.3), deskWhiteMat);
        medBed.position.set(bx, BASE_Y + 0.45, b.minZ + 4.0);
        bGroup.add(medBed);
      }
      const redCrossMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.6,
      });
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.8, 0.35), redCrossMat);
      crossV.position.set(cx, BASE_Y + 5.2, b.maxZ + 0.25);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 0.35), redCrossMat);
      crossH.position.set(cx, BASE_Y + 5.2, b.maxZ + 0.25);
      bGroup.add(triageDesk, crossV, crossH);
    } else if (b.id === 'bldg_sr_public_safety') {
      // Police Desk, Municipal Council Kiosk & Fire Engine Apparatus
      const cadDesk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 1.5), deskWoodMat);
      cadDesk.position.set(cx - 3.5, BASE_Y + 0.65, cz);
      const cadScreen = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.2), monitorMat);
      cadScreen.position.set(cx - 3.5, BASE_Y + 1.55, cz);
      const fireEngine = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.3, 6.4),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
      );
      fireEngine.position.set(cx + 4.2, BASE_Y + 1.3, cz - 1.5);
      bGroup.add(cadDesk, cadScreen, fireEngine);
    } else if (b.id === 'bldg_sr_village_market' || b.id === 'bldg_sr_hillside_bistro') {
      // Supermarket Shelves, Bakery Counter, Café Tables & Boutique Clothing Racks
      const checkout = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.15, 1.5), deskWoodMat);
      checkout.position.set(cx, BASE_Y + 0.65, cz + 2.0);
      for (const sx of [cx - 6, cx, cx + 6]) {
        const aisleShelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 5.8), deskWhiteMat);
        aisleShelf.position.set(sx, BASE_Y + 1.15, b.minZ + 5.5);
        bGroup.add(aisleShelf);
      }
      bGroup.add(checkout);
    } else if (b.id === 'bldg_sr_auto_fuel_station') {
      // Hydraulic Garage Lift & Diagnostic Console
      const liftPostL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.5, 0.35), showroomSignMat);
      liftPostL.position.set(cx - 2.4, BASE_Y + 1.75, cz);
      const liftPostR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.5, 0.35), showroomSignMat);
      liftPostR.position.set(cx + 2.4, BASE_Y + 1.75, cz);
      const liftBeam = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.25, 0.35), showroomSignMat);
      liftBeam.position.set(cx, BASE_Y + 3.45, cz);
      bGroup.add(liftPostL, liftPostR, liftBeam);
    } else if (b.id === 'bldg_sr_community_center') {
      // Community Library Bookshelves, Reading Tables & Chapel Hall Pews
      for (const lx of [cx - 6, cx - 2, cx + 2, cx + 6]) {
        const bookshelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 5.2), deskWoodMat);
        bookshelf.position.set(lx, BASE_Y + 1.25, cz - 2.0);
        bGroup.add(bookshelf);
      }
      const receptionDesk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.4), deskWhiteMat);
      receptionDesk.position.set(cx, BASE_Y + 0.65, cz + 4.0);
      bGroup.add(receptionDesk);
    }

    rootGroup.add(bGroup);
  });

  // 9. 20 District-Typed Suburban Houses, Villas, Duplexes, Townhouses, Apartments & Farmhouses
  const residentialPalettes = [
    { wall: '#f8fafc', roof: 0x9a3412, lit: '#fef3c7' },
    { wall: '#fef3c7', roof: 0x7c2d12, lit: '#fde68a' },
    { wall: '#e2e8f0', roof: 0x334155, lit: '#bae6fd' },
    { wall: '#ffedd5', roof: 0xb45309, lit: '#fef08a' },
    { wall: '#d1fae5', roof: 0x065f46, lit: '#a7f3d0' },
  ];

  GENERATED_SUNRIDGE_BUILDINGS.forEach((b, idx) => {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const pal = residentialPalettes[idx % residentialPalettes.length];
    const tex = createSunridgeFacadeTexture(pal.wall, pal.lit, maxAnisotropy);
    tex.repeat.set(Math.max(1, Math.round(w / 7)), Math.max(1, Math.round(b.height / 5)));

    const bMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissive: new THREE.Color(0xfff1c2),
      emissiveMap: tex,
      emissiveIntensity: 0.0,
      roughness: 0.48,
      metalness: 0.15,
    });
    windowMaterials.push(bMat);

    const g = new THREE.Group();
    const mainBox = new THREE.Mesh(new THREE.BoxGeometry(w, b.height, d), bMat);
    mainBox.position.set(cx, BASE_Y + b.height / 2, cz);
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    g.add(mainBox);

    // Pitched Suburban Roof for Houses/Villas/Farmhouses, Parapet for Apartment Towers
    const roofMat = new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.6 });
    if (b.height <= 12) {
      const hipRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.65, 2.8, 4),
        roofMat
      );
      hipRoof.rotation.y = Math.PI / 4;
      hipRoof.position.set(cx, BASE_Y + b.height + 1.4, cz);
      g.add(hipRoof);

      // Front Garden Timber Fence & Porch Step
      const fence = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.9, 0.2), timberMat);
      fence.position.set(cx, BASE_Y + 0.45, b.maxZ + 1.8);
      g.add(fence);
    } else {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.6, d + 0.6), roofMat);
      parapet.position.set(cx, BASE_Y + b.height + 0.3, cz);
      g.add(parapet);
    }

    rootGroup.add(g);
  });

  return {
    rootGroup,
    windowMaterials,
    emissiveSignMaterials,
    streetLightBulbMaterial,
    trafficSignals,
    hingeDoorMeshes,
    update(playerX: number, playerZ: number, nightFactor: number) {
      const dist = Math.hypot(playerX - -13600, playerZ - 5400);
      rootGroup.visible = dist < 1750;
      if (!rootGroup.visible) return;

      const winIntensity = nightFactor * 0.72;
      for (const m of windowMaterials) {
        m.emissiveIntensity = winIntensity;
      }
      const signIntensity = 0.25 + nightFactor * 0.75;
      for (const s of emissiveSignMaterials) {
        s.emissiveIntensity = signIntensity;
      }
      streetLightBulbMaterial.emissiveIntensity = 0.2 + nightFactor * 1.1;
    },
  };
}
