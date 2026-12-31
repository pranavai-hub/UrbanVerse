import * as THREE from 'three';
import {
  GENERATED_PARADISE_BUILDINGS,
  PARADISE_BUS_STOPS,
  PARADISE_LANDMARK_BUILDINGS,
} from './paradiseBeach';
import { TrafficSignalHead } from './viceBayBuilder';

export interface ParadiseBeachSceneHandles {
  rootGroup: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  streetLightBulbMaterial: THREE.MeshStandardMaterial;
  trafficSignals: TrafficSignalHead[];
  hingeDoorMeshes: Map<string, THREE.Object3D>;
  update: (playerX: number, playerZ: number, nightFactor: number, elapsed: number) => void;
}

const BASE_Y = 2.2; // Paradise Beach coastal terrace elevation
const LAGOON_WATER_Y = 1.55; // Sparkling turquoise resort lagoon water surface

function createCoastalFacadeTexture(
  stuccoHex: string,
  shutterHex: string,
  windowLitHex: string,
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
    ctx.fillStyle = stuccoHex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle limestone horizontal banding & resort balcony slab lines
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    for (let y = 0; y < 256; y += 64) {
      ctx.fillRect(0, y, 256, 6);
    }

    // Coastal teak louver accent band
    ctx.fillStyle = shutterHex;
    ctx.fillRect(0, 232, 256, 12);

    // Arched/panoramic coastal hotel windows with glass balcony balustrades
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 14 + col * 60;
        const wy = 16 + row * 72;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx - 2, wy - 2, 42, 44);
        ctx.fillStyle = windowLitHex;
        ctx.fillRect(wx, wy, 38, 40);
        // Glass balcony railing lower half
        ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.fillRect(wx - 3, wy + 26, 44, 15);
        ctx.fillStyle = shutterHex;
        ctx.fillRect(wx - 3, wy + 24, 44, 3);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture(null as unknown as HTMLCanvasElement);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ecd39c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const sx = (i * 97) % 256;
      const sy = (i * 173) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,225,0.45)' : 'rgba(180,145,86,0.28)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    // Wind-blown sand ripples
    ctx.strokeStyle = 'rgba(202, 165, 102, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 12; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.05 + y) * 3);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 24);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createBoardwalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture(null as unknown as HTMLCanvasElement);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#b48252';
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? '#a47244' : '#be8c5c';
      ctx.fillRect(0, y, 128, 14);
      ctx.fillStyle = '#5c3c1e';
      ctx.fillRect(0, y + 14, 128, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 42);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createLagoonWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture(null as unknown as HTMLCanvasElement);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#5eead4');
    grad.addColorStop(0.28, '#22d3ee');
    grad.addColorStop(0.65, '#0284c7');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Caustic shimmer ripples
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.6;
    for (let y = 8; y < 256; y += 18) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const wy = y + Math.sin(x * 0.08 + y * 0.15) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 12);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

/**
 * PHASE 15 — Complete 3D Paradise Beach Coastal Resort, Marina, Boardwalk & Lagoon Builder.
 * Centered at (-1550, 2.2, -7500), spanning 460m × 460m across 12 distinct coastal districts.
 */
export function buildParadiseBeach(
  scene: THREE.Scene,
  maxAnisotropy: number
): ParadiseBeachSceneHandles {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'ParadiseBeachPhase15Group';
  scene.add(rootGroup);

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [];
  const trafficSignals: TrafficSignalHead[] = [];
  const hingeDoorMeshes = new Map<string, THREE.Object3D>();

  // === Shared Coastal Materials ===
  const sandTex = createSandTexture(maxAnisotropy);
  const boardwalkTex = createBoardwalkTexture(maxAnisotropy);
  const lagoonWaterTex = createLagoonWaterTexture(maxAnisotropy);

  const coastalGrassMat = new THREE.MeshStandardMaterial({ color: 0x6ea85c, roughness: 0.92 });
  const limestonePlazaMat = new THREE.MeshStandardMaterial({ color: 0xebe3d3, roughness: 0.82 });
  const drySandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xf6e2b3, roughness: 0.94 });
  const wetSandMat = new THREE.MeshStandardMaterial({ color: 0xb89662, roughness: 0.45, metalness: 0.08 });
  const roadAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.86 });
  const roadStripeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const boardwalkMat = new THREE.MeshStandardMaterial({ map: boardwalkTex, roughness: 0.78 });
  const timberDarkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.82 });
  const terracottaRoofMat = new THREE.MeshStandardMaterial({ color: 0xc25938, roughness: 0.78 });
  const coastalTealRoofMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65 });
  const thatchRoofMat = new THREE.MeshStandardMaterial({ color: 0xc9a35b, roughness: 0.94 });
  const whiteStuccoMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const warmCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.76 });
  const glassBalconyMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.65,
  });
  const poolWaterMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.2,
  });
  const lagoonWaterMat = new THREE.MeshStandardMaterial({
    map: lagoonWaterTex,
    color: 0x38bdf8,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  const shoreFoamMat = new THREE.MeshBasicMaterial({
    color: 0xf0fdfa,
    transparent: true,
    opacity: 0.78,
  });
  const streetLightBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // === 1. GROUND TERRACES, SANDY BEACH, WET SHORELINE & TURQUOISE LAGOON ===
  // Western coastal resort hinterland lawn & landscaped terrace (X: -1785 .. -1434)
  const resortLandDeck = new THREE.Mesh(
    new THREE.BoxGeometry(352, 0.36, 466),
    limestonePlazaMat
  );
  resortLandDeck.position.set(-1609, BASE_Y - 0.18, -7500);
  resortLandDeck.receiveShadow = true;
  rootGroup.add(resortLandDeck);

  // Conservation & Camping lush coastal meadow overlay on west side (X: -1782 .. -1664)
  const westGreenStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(118, 460),
    coastalGrassMat
  );
  westGreenStrip.rotation.x = -Math.PI / 2;
  westGreenStrip.position.set(-1723, BASE_Y + 0.012, -7500);
  westGreenStrip.receiveShadow = true;
  rootGroup.add(westGreenStrip);

  // Camping golden dunes grass/sand patch (District 11)
  const campDunePatch = new THREE.Mesh(
    new THREE.PlaneGeometry(102, 152),
    drySandMat
  );
  campDunePatch.rotation.x = -Math.PI / 2;
  campDunePatch.position.set(-1605, BASE_Y + 0.014, -7350);
  campDunePatch.receiveShadow = true;
  rootGroup.add(campDunePatch);

  // Main Golden Sand Beach Strip (X: -1434 .. -1397, dry sand terrace at Y=2.2m)
  const mainBeachSand = new THREE.Mesh(
    new THREE.BoxGeometry(38, 0.36, 464),
    drySandMat
  );
  mainBeachSand.position.set(-1415, BASE_Y - 0.18, -7500);
  mainBeachSand.receiveShadow = true;
  rootGroup.add(mainBeachSand);

  // Gently sloped Wet-Sand Shoreline Transition (X: -1397 .. -1389, sloping from Y=2.20m down to Y=1.45m)
  const wetShoreGeo = new THREE.PlaneGeometry(10.5, 464, 4, 1);
  wetShoreGeo.rotateX(-Math.PI / 2);
  const wetPos = wetShoreGeo.attributes.position;
  for (let i = 0; i < wetPos.count; i++) {
    const lx = wetPos.getX(i); // -5.25 (west beach edge) to +5.25 (east into water)
    const t = (lx + 5.25) / 10.5;
    wetPos.setY(i, BASE_Y - t * 0.85);
  }
  wetShoreGeo.computeVertexNormals();
  const wetShoreMesh = new THREE.Mesh(wetShoreGeo, wetSandMat);
  wetShoreMesh.position.set(-1392.5, 0, -7500);
  wetShoreMesh.receiveShadow = true;
  rootGroup.add(wetShoreMesh);

  // Recessed turquoise lagoon sandy seabed (X: -1392 .. -1314, at Y=0.75m below water)
  const seabedMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(82, 468),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.9 })
  );
  seabedMesh.rotation.x = -Math.PI / 2;
  seabedMesh.position.set(-1353, 0.78, -7500);
  rootGroup.add(seabedMesh);

  // Sparkling Animated Turquoise Resort Lagoon Water Surface (X: -1395 .. -1314)
  const lagoonWaterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(82, 468, 8, 24),
    lagoonWaterMat
  );
  lagoonWaterMesh.rotation.x = -Math.PI / 2;
  lagoonWaterMesh.position.set(-1354, LAGOON_WATER_Y, -7500);
  lagoonWaterMesh.receiveShadow = true;
  rootGroup.add(lagoonWaterMesh);

  // Animated Rolling Shore Foam Strips along X = -1394
  const foamStrips: THREE.Mesh[] = [];
  for (let f = 0; f < 3; f++) {
    const foamMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4 - f * 0.5, 458),
      shoreFoamMat
    );
    foamMesh.rotation.x = -Math.PI / 2;
    foamMesh.position.set(-1393.5 + f * 3.8, LAGOON_WATER_Y + 0.03 + f * 0.004, -7500);
    rootGroup.add(foamMesh);
    foamStrips.push(foamMesh);
  }

  // === 2. COASTAL ROAD NETWORK & OCEANFRONT TIMBER BOARDWALK ===
  const nsRoadsX = [-1660, -1550];
  for (const rx of nsRoadsX) {
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 460), roadAsphaltMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(rx, BASE_Y + 0.025, -7500);
    roadMesh.receiveShadow = true;
    rootGroup.add(roadMesh);

    const dashMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 450), roadStripeMat);
    dashMesh.rotation.x = -Math.PI / 2;
    dashMesh.position.set(rx, BASE_Y + 0.032, -7500);
    rootGroup.add(dashMesh);
  }

  // Oceanfront Timber Boardwalk Promenade at X = -1440 (wide scenic pedestrian & coastal shuttle lane)
  const boardwalkMesh = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.14, 462), boardwalkMat);
  boardwalkMesh.position.set(-1440, BASE_Y + 0.04, -7500);
  boardwalkMesh.receiveShadow = true;
  rootGroup.add(boardwalkMesh);

  // East-West Coastal Roads (Z = -7620, -7500, -7390, -7305)
  const ewRoadsZ = [-7620, -7500, -7390, -7305];
  for (const rz of ewRoadsZ) {
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(342, 11.2), roadAsphaltMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(-1610, BASE_Y + 0.028, rz);
    roadMesh.receiveShadow = true;
    rootGroup.add(roadMesh);

    const dashMesh = new THREE.Mesh(new THREE.PlaneGeometry(330, 0.22), roadStripeMat);
    dashMesh.rotation.x = -Math.PI / 2;
    dashMesh.position.set(-1610, BASE_Y + 0.035, rz);
    rootGroup.add(dashMesh);
  }

  // === 3. TRAFFIC SIGNALS AT PARADISE BOULEVARD INTERSECTIONS ===
  const signalPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
  for (const sz of [-7620, -7500, -7390]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.4, 8), signalPoleMat);
    pole.position.set(-1543.5, BASE_Y + 2.7, sz - 6.5);
    rootGroup.add(pole);

    const signalGroup = new THREE.Group();
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.45, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    housing.position.set(-1543.5, BASE_Y + 4.9, sz - 6.5);
    signalGroup.add(housing);

    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 });
    const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const rBulb = new THREE.Mesh(bulbGeo, redMat);
    rBulb.position.set(-1543.5, BASE_Y + 5.3, sz - 6.24);
    const yBulb = new THREE.Mesh(bulbGeo, amberMat);
    yBulb.position.set(-1543.5, BASE_Y + 4.9, sz - 6.24);
    const gBulb = new THREE.Mesh(bulbGeo, greenMat);
    gBulb.position.set(-1543.5, BASE_Y + 4.5, sz - 6.24);
    signalGroup.add(rBulb, yBulb, gBulb);
    rootGroup.add(signalGroup);

    trafficSignals.push({
      group: signalGroup,
      axis: 'NS',
      redMat,
      amberMat,
      greenMat,
    });
  }

  // === 4. TIMBER MARINA PIERS, FISHING PIER, NAVIGATION BUOYS & ANIMATED FLOATING BOATS ===
  const pierDefs = [
    { name: 'Paradise Fishing & Kayak Pier', z: -7500, length: 34, width: 6.2 },
    { name: 'Marina Main Yacht Pier North', z: -7452, length: 42, width: 5.4 },
    { name: 'Marina Charter & Sail Pier South', z: -7414, length: 38, width: 4.8 },
    { name: 'Marina Fuel & Service Pier', z: -7356, length: 28, width: 5.0 },
  ];
  for (const pier of pierDefs) {
    const startX = -1402;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(pier.length, 0.34, pier.width), boardwalkMat);
    deck.position.set(startX + pier.length * 0.5, BASE_Y + 0.05, pier.z);
    deck.receiveShadow = true;
    rootGroup.add(deck);

    // Timber pilings anchoring pier into lagoon seabed
    for (let px = 4; px <= pier.length - 1; px += 7) {
      for (const side of [-1, 1]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 8), timberDarkMat);
        piling.position.set(startX + px, BASE_Y - 0.85, pier.z + side * (pier.width * 0.45));
        rootGroup.add(piling);
      }
    }
  }

  // Channel Navigation Buoys (Port Red & Starboard Green)
  const floatingBuoys: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
  const buoySpecs = [
    { x: -1344, z: -7466, color: 0xef4444 },
    { x: -1344, z: -7436, color: 0x22c55e },
    { x: -1344, z: -7372, color: 0xef4444 },
    { x: -1344, z: -7342, color: 0x22c55e },
    { x: -1370, z: -7648, color: 0xfacc15 }, // Safe swim zone buoy
    { x: -1370, z: -7608, color: 0xfacc15 },
  ];
  for (let i = 0; i < buoySpecs.length; i++) {
    const bs = buoySpecs[i];
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.58, 1.3, 10),
      new THREE.MeshStandardMaterial({ color: bs.color, roughness: 0.4 })
    );
    body.position.y = 0.55;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 8),
      new THREE.MeshStandardMaterial({ color: bs.color, emissive: bs.color, emissiveIntensity: 1.2 })
    );
    beacon.position.y = 1.32;
    bGroup.add(body, beacon);
    bGroup.position.set(bs.x, LAGOON_WATER_Y, bs.z);
    rootGroup.add(bGroup);
    floatingBuoys.push({ mesh: bGroup, baseY: LAGOON_WATER_Y, phase: i * 1.15 });
  }

  // Floating Yachts, Sailboats, Tour Launch & Kayaks aligned strictly to LAGOON_WATER_Y
  const animatedVessels: {
    group: THREE.Group;
    baseX: number;
    baseZ: number;
    phase: number;
    cruiseSpeed: number;
    cruiseRangeZ: number;
  }[] = [];

  const createYacht = (x: number, z: number, hullHex: number, length: number, isSailboat: boolean, cruiseSpeed = 0, cruiseRangeZ = 0) => {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(length, 1.35, length * 0.34),
      new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.28, metalness: 0.15 })
    );
    hull.position.y = 0.55;
    const bow = new THREE.Mesh(
      new THREE.ConeGeometry(length * 0.24, length * 0.32, 4),
      new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.28 })
    );
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.position.set(length * 0.62, 0.62, 0);
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(length * 0.52, 1.25, length * 0.26),
      whiteStuccoMat
    );
    cabin.position.set(-length * 0.08, 1.72, 0);
    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(length * 0.38, 0.58, length * 0.27),
      glassBalconyMat
    );
    windshield.position.set(length * 0.04, 1.82, 0);
    g.add(hull, bow, cabin, windshield);

    if (isSailboat) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 8.6, 8), signalPoleMat);
      mast.position.set(0.4, 5.4, 0);
      const sail = new THREE.Mesh(
        new THREE.ConeGeometry(2.6, 6.8, 3),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, side: THREE.DoubleSide })
      );
      sail.position.set(-0.6, 5.5, 0);
      sail.scale.set(0.85, 1, 0.12);
      g.add(mast, sail);
    }

    g.position.set(x, LAGOON_WATER_Y, z);
    rootGroup.add(g);
    animatedVessels.push({
      group: g,
      baseX: x,
      baseZ: z,
      phase: (x + z) * 0.07,
      cruiseSpeed,
      cruiseRangeZ,
    });
  };

  // Moored luxury yachts & sailboats at marina piers
  createYacht(-1368, -7460, 0xf8fafc, 12.5, false);
  createYacht(-1366, -7444, 0x0c4a6e, 11.0, false);
  createYacht(-1372, -7422, 0xf1f5f9, 9.6, true);
  createYacht(-1372, -7406, 0x0284c7, 9.2, true);
  // Active coastal tour launch cruising gently along the outer turquoise lagoon
  createYacht(-1334, -7520, 0xe0f2fe, 10.5, false, 0.18, 145);

  // Colorful Kayaks & Paddleboards floating near Water Sports launch
  const kayakColors = [0xf97316, 0x22d3ee, 0xeab308];
  for (let k = 0; k < kayakColors.length; k++) {
    const kg = new THREE.Group();
    const kMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 2.8, 4, 8),
      new THREE.MeshStandardMaterial({ color: kayakColors[k], roughness: 0.35 })
    );
    kMesh.rotation.z = Math.PI / 2;
    kMesh.position.y = 0.12;
    kg.add(kMesh);
    kg.position.set(-1386 - k * 2.1, LAGOON_WATER_Y, -7538 - k * 5.2);
    rootGroup.add(kg);
    animatedVessels.push({
      group: kg,
      baseX: -1386 - k * 2.1,
      baseZ: -7538 - k * 5.2,
      phase: k * 2.1,
      cruiseSpeed: 0,
      cruiseRangeZ: 0,
    });
  }

  // === 5. BEACH VOLLEYBALL COURT, FOOTBALL PITCH, UMBRELLAS & SUN LOUNGERS ===
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  // Volleyball court at (-1406, -7672)
  const vbNetPosts = [
    [-1402, -7676],
    [-1402, -7668],
  ];
  for (const [vx, vz] of vbNetPosts) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), signalPoleMat);
    post.position.set(vx, BASE_Y + 1.3, vz);
    rootGroup.add(post);
  }
  const vbNet = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 1.0),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  vbNet.rotation.y = Math.PI / 2;
  vbNet.position.set(-1402, BASE_Y + 2.05, -7672);
  rootGroup.add(vbNet);

  // Beach football goals at (-1402, -7564)
  for (const gz of [-7574, -7554]) {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 4.2), lineMat);
    crossbar.position.set(-1402, BASE_Y + 2.1, gz);
    rootGroup.add(crossbar);
    for (const s of [-2.1, 2.1]) {
      const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.1, 6), lineMat);
      gp.position.set(-1402, BASE_Y + 1.05, gz + s);
      rootGroup.add(gp);
    }
  }

  // Colorful Beach Umbrellas & Sun Loungers along Main Paradise Beach
  const umbrellaPalette = [0x0ea5e9, 0xf97316, 0xec4899, 0x14b8a6, 0xeab308];
  const umbrellaZs = [-7704, -7690, -7658, -7630, -7612, -7588, -7542, -7516];
  for (let u = 0; u < umbrellaZs.length; u++) {
    const uz = umbrellaZs[u];
    const ux = -1404;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), timberDarkMat);
    pole.position.set(ux, BASE_Y + 1.3, uz);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(2.0, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaPalette[u % umbrellaPalette.length], roughness: 0.72 })
    );
    canopy.position.set(ux, BASE_Y + 2.65, uz);
    const lounger = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.85), whiteStuccoMat);
    lounger.position.set(ux + 1.1, BASE_Y + 0.16, uz + 0.75);
    rootGroup.add(pole, canopy, lounger);
  }

  // Aurelia Grand Resort Infinity Pool Deck & Turquoise Pool Basin
  const aureliaPoolBasin = new THREE.Mesh(new THREE.BoxGeometry(36, 0.18, 9.5), poolWaterMat);
  aureliaPoolBasin.position.set(-1605, BASE_Y + 0.08, -7634);
  rootGroup.add(aureliaPoolBasin);

  // Starlight Campground Stone Firepit Ring & Glowing Embers
  const firepitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.34, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 })
  );
  firepitRing.rotation.x = Math.PI / 2;
  firepitRing.position.set(-1609, BASE_Y + 0.2, -7316);
  const fireEmberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  emissiveSignMaterials.push(fireEmberMat);
  const fireEmber = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.2, 7), fireEmberMat);
  fireEmber.position.set(-1609, BASE_Y + 0.65, -7316);
  rootGroup.add(firepitRing, fireEmber);

  // === 6. 15 ENTERABLE MULTI-ROOM RESORTS, HOTELS, RESTAURANTS, MARINA & PAVILIONS ===
  const wallThickness = 0.55;
  const floorTileMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.68 });
  const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.65 });
  const bedLinenMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const bedAccentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.78 });

  for (let i = 0; i < PARADISE_LANDMARK_BUILDINGS.length; i++) {
    const b = PARADISE_LANDMARK_BUILDINGS[i];
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const h = b.height;
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const door = b.walkInDoor!;
    const side = door.side;

    const facadeTex = createCoastalFacadeTexture(
      b.color ?? '#f8fafc',
      i % 2 === 0 ? '#0284c7' : '#d97706',
      '#bae6fd',
      maxAnisotropy
    );
    const facadeMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    windowMaterials.push(facadeMat);

    // Ground floor polished limestone tile
    const gFloor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.14, d - 0.6), floorTileMat);
    gFloor.position.set(cx, BASE_Y + 0.07, cz);
    gFloor.receiveShadow = true;
    rootGroup.add(gFloor);

    // Upper mezzanine suites/lounge deck (matches viceBayInteractions.ts Y = BASE_Y + 4.2m)
    const mezOffsetX = side === 'east' ? -w * 0.22 : side === 'west' ? w * 0.22 : 0;
    const mezOffsetZ = side === 'south' ? -d * 0.2 : 0;
    const mezW = w * 0.52;
    const mezD = d - 1.6;
    const mezDeck = new THREE.Mesh(new THREE.BoxGeometry(mezW, 0.28, mezD), floorTileMat);
    mezDeck.position.set(cx + mezOffsetX, BASE_Y + 4.12, cz + mezOffsetZ);
    rootGroup.add(mezDeck);

    // Interior Staircase connecting Ground (2.2m) -> Upper Floor (6.4m)
    const elevX = side === 'west' ? b.maxX - 4.5 : b.minX + 4.5;
    const elevZ = b.minZ + 4.5;
    const stairX = elevX + (side === 'west' ? -3.0 : 3.0);
    for (let step = 0; step < 8; step++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 0.65), timberDarkMat);
      st.position.set(stairX, BASE_Y + 0.26 + step * 0.52, elevZ + 1.6 + step * 0.58);
      rootGroup.add(st);
    }

    // Reception / Service Counter & Suite Furnishings inside every enterable coastal building
    const desk = new THREE.Mesh(new THREE.BoxGeometry(Math.min(7.5, w * 0.34), 1.15, 1.4), deskWoodMat);
    desk.position.set(cx, BASE_Y + 0.6, cz);
    rootGroup.add(desk);

    // Upper floor suite bed / lounge sofa
    const upperBed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.72, 2.4), bedLinenMat);
    upperBed.position.set(cx + mezOffsetX, BASE_Y + 4.62, cz + mezOffsetZ);
    const upperThrow = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.16, 0.9), bedAccentMat);
    upperThrow.position.set(cx + mezOffsetX, BASE_Y + 5.02, cz + mezOffsetZ + 0.65);
    rootGroup.add(upperBed, upperThrow);

    // Exterior 4 Walls with walk-in open doorway on the door side
    const addWallWithOptionalDoor = (
      wallSide: 'north' | 'south' | 'east' | 'west',
      length: number,
      posX: number,
      posZ: number,
      isHorizontal: boolean
    ) => {
      if (wallSide !== side) {
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(isHorizontal ? length : wallThickness, h, isHorizontal ? wallThickness : length),
          facadeMat
        );
        wall.position.set(posX, BASE_Y + h * 0.5, posZ);
        rootGroup.add(wall);
      } else {
        const doorW = 3.6;
        const doorH = 3.2;
        const sideLen = Math.max(1.2, (length - doorW) * 0.5);
        const offset = (doorW + sideLen) * 0.5;
        // Left & Right wall segments flanking open walk-in doorway
        for (const dir of [-1, 1]) {
          const seg = new THREE.Mesh(
            new THREE.BoxGeometry(isHorizontal ? sideLen : wallThickness, h, isHorizontal ? wallThickness : sideLen),
            facadeMat
          );
          seg.position.set(
            isHorizontal ? posX + dir * offset : posX,
            BASE_Y + h * 0.5,
            isHorizontal ? posZ : posZ + dir * offset
          );
          rootGroup.add(seg);
        }
        // Transom wall above doorway
        const transomH = Math.max(1, h - doorH);
        const transom = new THREE.Mesh(
          new THREE.BoxGeometry(isHorizontal ? doorW : wallThickness, transomH, isHorizontal ? wallThickness : doorW),
          facadeMat
        );
        transom.position.set(posX, BASE_Y + doorH + transomH * 0.5, posZ);
        rootGroup.add(transom);

        // Hinged glass resort door leaf registered for open/close animation
        const doorPivot = new THREE.Group();
        doorPivot.position.set(
          isHorizontal ? posX - doorW * 0.45 : posX,
          BASE_Y,
          isHorizontal ? posZ : posZ - doorW * 0.45
        );
        const leaf = new THREE.Mesh(
          new THREE.BoxGeometry(isHorizontal ? doorW * 0.46 : 0.12, doorH - 0.1, isHorizontal ? 0.12 : doorW * 0.46),
          glassBalconyMat
        );
        leaf.position.set(isHorizontal ? doorW * 0.23 : 0, (doorH - 0.1) * 0.5, isHorizontal ? 0 : doorW * 0.23);
        doorPivot.add(leaf);
        rootGroup.add(doorPivot);
        hingeDoorMeshes.set(`door_${b.id}`, doorPivot);
      }
    };

    addWallWithOptionalDoor('north', w, cx, b.minZ + wallThickness * 0.5, true);
    addWallWithOptionalDoor('south', w, cx, b.maxZ - wallThickness * 0.5, true);
    addWallWithOptionalDoor('west', d, b.minX + wallThickness * 0.5, cz, false);
    addWallWithOptionalDoor('east', d, b.maxX - wallThickness * 0.5, cz, false);

    // Coastal Resort Terracotta / Teal Pitched Roof & Balcony Overhang
    const roofCap = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1.4, 0.75, d + 1.4),
      i % 3 === 0 ? terracottaRoofMat : i % 3 === 1 ? coastalTealRoofMat : warmCreamMat
    );
    roofCap.position.set(cx, BASE_Y + h + 0.38, cz);
    rootGroup.add(roofCap);

    // Roofline architectural crown / skylight atrium
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(Math.min(w, d) * 0.42, 3.4, 4),
      i % 2 === 0 ? terracottaRoofMat : coastalTealRoofMat
    );
    crown.rotation.y = Math.PI * 0.25;
    crown.position.set(cx, BASE_Y + h + 2.4, cz);
    rootGroup.add(crown);

    // Glowing Resort Name Fascia Sign above entrance
    const signMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: i % 2 === 0 ? 0x38bdf8 : 0xf59e0b,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    emissiveSignMaterials.push(signMat);
    const signBar = new THREE.Mesh(
      new THREE.BoxGeometry(side === 'north' || side === 'south' ? Math.min(12, w * 0.55) : 0.25, 0.9, side === 'west' || side === 'east' ? Math.min(10, d * 0.5) : 0.25),
      signMat
    );
    signBar.position.set(
      side === 'west' ? b.minX - 0.2 : side === 'east' ? b.maxX + 0.2 : cx,
      BASE_Y + 4.1,
      side === 'north' ? b.minZ - 0.2 : side === 'south' ? b.maxZ + 0.2 : cz
    );
    rootGroup.add(signBar);
  }

  // === 7. 23 NON-BOX COASTAL STRUCTURES (LIGHTHOUSE, COTTAGES, LIFEGUARD TOWERS, CABINS) ===
  let lighthouseBeamGroup: THREE.Group | null = null;
  for (let j = 0; j < GENERATED_PARADISE_BUILDINGS.length; j++) {
    const b = GENERATED_PARADISE_BUILDINGS[j];
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const h = b.height;
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;

    if (b.id === 'pb_gen_cape_lighthouse') {
      // Iconic red-and-white striped Cape Paradise Coastal Lighthouse with rotating beacon
      const towerLower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.8, h * 0.55, 16), whiteStuccoMat);
      towerLower.position.set(cx, BASE_Y + h * 0.275, cz);
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 4.4, h * 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
      );
      stripe.position.set(cx, BASE_Y + h * 0.65, cz);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 3.2, 12), glassBalconyMat);
      lantern.position.set(cx, BASE_Y + h * 0.86, cz);
      const dome = new THREE.Mesh(
        new THREE.ConeGeometry(3.8, 3.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 })
      );
      dome.position.set(cx, BASE_Y + h * 0.86 + 3.2, cz);
      rootGroup.add(towerLower, stripe, lantern, dome);

      lighthouseBeamGroup = new THREE.Group();
      lighthouseBeamGroup.position.set(cx, BASE_Y + h * 0.86, cz);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(6.5, 42, 12, 1, true), beamMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.x = 22;
      lighthouseBeamGroup.add(beam);
      rootGroup.add(lighthouseBeamGroup);
      continue;
    }

    if (b.id.includes('lifeguard_tower')) {
      // Elevated coastal lifeguard watch tower on 4 timber stilts
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.2, 6), timberDarkMat);
          stilt.position.set(cx + sx * (w * 0.34), BASE_Y + 2.1, cz + sz * (d * 0.34));
          rootGroup.add(stilt);
        }
      }
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.78, 3.2, d * 0.78),
        new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.6 })
      );
      cab.position.set(cx, BASE_Y + 5.6, cz);
      const redRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.68, 2.2, 4),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
      );
      redRoof.rotation.y = Math.PI * 0.25;
      redRoof.position.set(cx, BASE_Y + 8.3, cz);
      rootGroup.add(cab, redRoof);
      continue;
    }

    if (b.id.includes('camp_cabin')) {
      // Steep coastal A-frame glamping cabin
      const cabinPrism = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.56, h, 4),
        timberDarkMat
      );
      cabinPrism.rotation.y = Math.PI * 0.25;
      cabinPrism.position.set(cx, BASE_Y + h * 0.5, cz);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.32, d + 1.2), boardwalkMat);
      deck.position.set(cx, BASE_Y + 0.16, cz);
      rootGroup.add(deck, cabinPrism);
      continue;
    }

    if (b.id.includes('shelter') || b.id.includes('gazebo') || b.id.includes('trailhead')) {
      // Open-air thatched coastal beach pavilion / gazebo
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.8, 8), timberDarkMat);
          col.position.set(cx + sx * (w * 0.38), BASE_Y + 1.9, cz + sz * (d * 0.38));
          rootGroup.add(col);
        }
      }
      const thatch = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, 3.2, 8), thatchRoofMat);
      thatch.position.set(cx, BASE_Y + 5.2, cz);
      rootGroup.add(thatch);
      continue;
    }

    // Coastal villas, cottages, apartments, boathouses & washrooms with hipped terracotta/teal roofs
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h * 0.78, d),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.72 })
    );
    body.position.set(cx, BASE_Y + h * 0.39, cz);
    const hipRoof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.68, h * 0.34, 4),
      j % 2 === 0 ? terracottaRoofMat : coastalTealRoofMat
    );
    hipRoof.rotation.y = Math.PI * 0.25;
    hipRoof.position.set(cx, BASE_Y + h * 0.78 + h * 0.17, cz);
    rootGroup.add(body, hipRoof);
  }

  // === 8. ROUTE 501 RESORT SHUTTLE SHELTERS ===
  for (const stop of PARADISE_BUS_STOPS) {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 2.2), coastalTealRoofMat);
    canopy.position.set(stop.pos.x, BASE_Y + 2.9, stop.pos.z);
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.5, 0.12), glassBalconyMat);
    backGlass.position.set(stop.pos.x, BASE_Y + 1.4, stop.pos.z - 0.9);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.45, 0.6), timberDarkMat);
    bench.position.set(stop.pos.x, BASE_Y + 0.45, stop.pos.z - 0.45);
    rootGroup.add(canopy, backGlass, bench);
  }

  // === 9. INSTANCED COASTAL PALM TREES, SANDSTONE ROCKS, PROMENADE LAMPS & GLIDING SEAGULLS ===
  const palmPositions: [number, number][] = [];
  for (let pz = -7712; pz <= -7284; pz += 26) {
    // Oceanfront Boardwalk Palm Line (west & east edges)
    if (Math.abs(pz - -7620) > 10 && Math.abs(pz - -7500) > 10 && Math.abs(pz - -7390) > 10 && Math.abs(pz - -7305) > 10) {
      palmPositions.push([-1448, pz], [-1432, pz]);
      palmPositions.push([-1558, pz], [-1668, pz]);
    }
  }
  // Conservation & Sunset Headland Palm Groves
  for (let g = 0; g < 16; g++) {
    palmPositions.push([-1764 + (g % 3) * 12, -7710 + g * 26]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 7.6, 7);
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8d6e4c, roughness: 0.92 });
  const frondGeo = new THREE.ConeGeometry(3.4, 2.2, 7);
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.78 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, palmTrunkMat, palmPositions.length);
  const frondInst = new THREE.InstancedMesh(frondGeo, palmFrondMat, palmPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < palmPositions.length; i++) {
    const [px, pz] = palmPositions[i];
    const leanX = Math.sin(i * 1.7) * 0.12;
    const leanZ = Math.cos(i * 2.1) * 0.12;
    const scale = 0.88 + (i % 4) * 0.1;

    dummy.position.set(px, BASE_Y + 3.8 * scale, pz);
    dummy.rotation.set(leanX, i * 0.8, leanZ);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px + leanZ * 2.5, BASE_Y + 7.5 * scale, pz + leanX * 2.5);
    dummy.rotation.set(0.1, i * 1.1, 0);
    dummy.scale.set(scale * 1.1, scale * 0.85, scale * 1.1);
    dummy.updateMatrix();
    frondInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  frondInst.instanceMatrix.needsUpdate = true;
  rootGroup.add(trunkInst, frondInst);

  // Coastal Sandstone Outcrops along Sunset Point & North Beach Headland
  const rockGeo = new THREE.DodecahedronGeometry(2.8, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xa89f91, roughness: 0.95 });
  const rockCoords: [number, number, number][] = [
    [-1392, -7718, 1.4],
    [-1386, -7712, 1.1],
    [-1392, -7280, 1.3],
    [-1768, -7712, 1.6],
    [-1764, -7644, 1.2],
    [-1768, -7316, 1.4],
  ];
  for (const [rx, rz, rs] of rockCoords) {
    const rk = new THREE.Mesh(rockGeo, rockMat);
    rk.position.set(rx, BASE_Y + 0.4, rz);
    rk.scale.set(rs * 1.3, rs * 0.65, rs);
    rootGroup.add(rk);
  }

  // Boardwalk Coastal Warm Street Lamps
  for (let lz = -7700; lz <= -7300; lz += 50) {
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.6, 6), signalPoleMat);
    lampPole.position.set(-1446.5, BASE_Y + 2.3, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), streetLightBulbMaterial);
    bulb.position.set(-1446.5, BASE_Y + 4.7, lz);
    rootGroup.add(lampPole, bulb);
  }

  // Gliding Coastal Seagulls circling peacefully over the Lagoon
  const seagulls: { group: THREE.Group; centerZ: number; radius: number; speed: number; phase: number }[] = [];
  const gullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  for (let s = 0; s < 6; s++) {
    const sg = new THREE.Group();
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.32), gullMat);
    wingL.position.x = -0.55;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.32), gullMat);
    wingR.position.x = 0.55;
    sg.add(wingL, wingR);
    sg.position.set(-1365, BASE_Y + 18 + (s % 3) * 4, -7660 + s * 68);
    rootGroup.add(sg);
    seagulls.push({
      group: sg,
      centerZ: -7660 + s * 68,
      radius: 26 + (s % 3) * 10,
      speed: 0.38 + (s % 2) * 0.12,
      phase: s * 1.4,
    });
  }

  const update = (playerX: number, playerZ: number, nightFactor: number, elapsed: number) => {
    const dist = Math.hypot(playerX - -1550, playerZ - -7500);
    // Distance culling for optimal performance when player is elsewhere on the 2,000+ km² island
    rootGroup.visible = dist < 1150;
    if (!rootGroup.visible) return;

    // Gentle lagoon texture scroll & rolling shoreline foam
    lagoonWaterTex.offset.x = elapsed * 0.025;
    lagoonWaterTex.offset.y = Math.sin(elapsed * 0.35) * 0.04;
    for (let f = 0; f < foamStrips.length; f++) {
      const wave = Math.sin(elapsed * 1.4 + f * 1.6);
      foamStrips[f].position.x = -1393.5 + f * 3.8 + wave * 1.15;
    }

    // Bobbing channel buoys synced with wave rhythm
    for (const buoy of floatingBuoys) {
      buoy.mesh.position.y = buoy.baseY + Math.sin(elapsed * 1.9 + buoy.phase) * 0.14;
      buoy.mesh.rotation.z = Math.sin(elapsed * 1.5 + buoy.phase) * 0.08;
    }

    // Floating moored yachts, kayaks & cruising lagoon sightseeing launch
    for (const v of animatedVessels) {
      v.group.position.y = LAGOON_WATER_Y + Math.sin(elapsed * 1.6 + v.phase) * 0.12;
      v.group.rotation.x = Math.sin(elapsed * 1.2 + v.phase) * 0.03;
      v.group.rotation.z = Math.cos(elapsed * 1.4 + v.phase) * 0.035;
      if (v.cruiseSpeed > 0) {
        const zOff = Math.sin(elapsed * v.cruiseSpeed) * v.cruiseRangeZ;
        const dir = Math.cos(elapsed * v.cruiseSpeed) >= 0 ? -Math.PI / 2 : Math.PI / 2;
        v.group.position.z = v.baseZ + zOff;
        v.group.rotation.y = dir;
      }
    }

    // Rotating Cape Paradise Coastal Lighthouse beacon
    if (lighthouseBeamGroup) {
      lighthouseBeamGroup.rotation.y = elapsed * 0.65;
    }

    // Gliding seagulls over the beach & lagoon
    for (const gull of seagulls) {
      const a = elapsed * gull.speed + gull.phase;
      gull.group.position.x = -1366 + Math.cos(a) * gull.radius;
      gull.group.position.z = gull.centerZ + Math.sin(a) * gull.radius;
      gull.group.rotation.y = -a;
      const flap = Math.sin(elapsed * 6.5 + gull.phase) * 0.25;
      if (gull.group.children.length >= 2) {
        gull.group.children[0].rotation.z = flap;
        gull.group.children[1].rotation.z = -flap;
      }
    }

    // Warm sunset / coastal evening lighting intensity
    streetLightBulbMaterial.emissiveIntensity = 0.25 + nightFactor * 1.85;
    for (const sm of emissiveSignMaterials) {
      sm.emissiveIntensity = 0.45 + nightFactor * 1.15;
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
