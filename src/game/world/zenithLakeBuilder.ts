import * as THREE from 'three';
import {
  ALL_ZENITH_BUILDINGS,
  ZENITH_BUS_STOPS,
  ZENITH_CENTER,
  ZENITH_LANDMARK_BUILDINGS,
  ZENITH_ROAD_CORRIDORS,
  ZENITH_WATER_ZONES,
  ZenithBuildingSpec,
} from './zenithLake';

export interface ZenithLakeHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number) => void;
  dispose: () => void;
}

function isClearOfZenithCorridors(x: number, z: number): boolean {
  for (const rx of ZENITH_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < ZENITH_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  for (const rz of ZENITH_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < ZENITH_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  if (z < ZENITH_WATER_ZONES.northMarinaCove.maxZ + 6) return false;
  if (
    x > ZENITH_WATER_ZONES.eastRegattaCove.minX - 6 &&
    z > ZENITH_WATER_ZONES.eastRegattaCove.minZ - 5 &&
    z < ZENITH_WATER_ZONES.eastRegattaCove.maxZ + 5
  ) {
    return false;
  }
  for (let i = 0; i < ALL_ZENITH_BUILDINGS.length; i++) {
    const c = ALL_ZENITH_BUILDINGS[i].collider;
    if (x >= c.minX - 4.5 && x <= c.maxX + 4.5 && z >= c.minZ - 4.5 && z <= c.maxZ + 4.5) {
      return false;
    }
  }
  return true;
}

function createWindowTexture(facadeHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = facadeHex;
    ctx.fillRect(0, 0, 256, 256);
    // Stone base trim
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 212, 256, 44);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 120, 256, 7);
    ctx.fillRect(0, 206, 256, 6);
    // Architectural timber/steel-framed windows with warm interior light
    const cols = 4;
    const rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = 14 + c * 60;
        const wy = 22 + r * 92;
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx - 3, wy - 3, 42, 62);
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + 56);
        grad.addColorStop(0, '#bae6fd');
        grad.addColorStop(0.55, '#fef3c7');
        grad.addColorStop(1, '#fde68a');
        ctx.fillStyle = grad;
        ctx.fillRect(wx, wy, 36, 56);
        // Window mullions
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx + 17, wy, 2, 56);
        ctx.fillRect(wx, wy + 27, 36, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildZenithLake(): ZenithLakeHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'ZenithLake_Phase18_Redevelopment';

  const Y = ZENITH_CENTER.y; // 25.0 m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials
  const grassMeadowMat = new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.92 });
  const shoreSandMat = new THREE.MeshStandardMaterial({ color: 0xd6c7a1, roughness: 0.9 });
  const shorePebbleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 });
  const bikePathMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.84 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const yellowStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const cedarTimberMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.82 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const concreteDamMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.84 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
  });
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.32,
  });
  const deepWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.9,
  });
  const shallowWaterMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    roughness: 0.18,
    metalness: 0.22,
    transparent: true,
    opacity: 0.78,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.4,
    transparent: true,
    opacity: 0.82,
  });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.76 });
  const warmWoodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });

  // ============================================================================
  // 1. LANDSCAPED LAKESIDE GROUND DECK, CURVED SHORELINE, SHALLOWS & MIRROR ISLAND
  // ============================================================================
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(472, 0.36, 472), grassMeadowMat);
  basePlate.position.set(ZENITH_CENTER.x, Y - 0.22, ZENITH_CENTER.z);
  basePlate.receiveShadow = true;
  rootGroup.add(basePlate);

  // Curved natural sandy & rocky shoreline ribbon along Northern Marina Cove (z ~ -5544)
  for (let i = 0; i < 19; i++) {
    const sx = -10615 + i * 24;
    const curveZ = -5543 + Math.sin(i * 0.55) * 4.5;
    const beachPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(14 + (i % 3) * 3, 16 + (i % 3) * 3, 0.24, 12),
      i % 4 === 0 ? shorePebbleMat : shoreSandMat
    );
    beachPatch.position.set(sx, Y - 0.06, curveZ);
    rootGroup.add(beachPatch);
  }

  // Deep & shallow layered lake water in Northern Cove (renders cleanly above basePlate and connects north into Zenith Lake basin)
  const northDeepWater = new THREE.Mesh(new THREE.PlaneGeometry(490, 120), deepWaterMat);
  northDeepWater.rotation.x = -Math.PI / 2;
  northDeepWater.position.set(ZENITH_CENTER.x, Y + 0.02, -5604);
  rootGroup.add(northDeepWater);

  const northShallowWater = new THREE.Mesh(new THREE.PlaneGeometry(472, 26), shallowWaterMat);
  northShallowWater.rotation.x = -Math.PI / 2;
  northShallowWater.position.set(ZENITH_CENTER.x, Y + 0.04, -5554);
  rootGroup.add(northShallowWater);

  // Eastern Regatta Cove Inlet (for rowing shells & kayaks)
  const eastCoveWater = new THREE.Mesh(new THREE.PlaneGeometry(38, 118), shallowWaterMat);
  eastCoveWater.rotation.x = -Math.PI / 2;
  eastCoveWater.position.set(-10184, Y + 0.04, -5360);
  rootGroup.add(eastCoveWater);

  // Small Natural Wooded Mirror Island off the Eco-Pavilion shore
  const islandGroup = new THREE.Group();
  islandGroup.position.set(-10346, Y, -5598);
  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(18, 25, 2.2, 16), shoreSandMat);
  islandBase.position.y = 0.7;
  const islandTop = new THREE.Mesh(new THREE.CylinderGeometry(15, 18.5, 1.5, 16), grassMeadowMat);
  islandTop.position.y = 2.0;
  islandGroup.add(islandBase, islandTop);
  // Iconic island pine & stone viewpoint cairn
  for (const [ix, iz, ih] of [
    [-5, -3, 10],
    [4, -4, 12],
    [0, 5, 9],
  ] as [number, number, number][]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, ih * 0.45, 7), darkTimberMat);
    tr.position.set(ix, 2.6 + ih * 0.2, iz);
    const cr = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, ih * 0.72, 8),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 })
    );
    cr.position.set(ix, 2.6 + ih * 0.62, iz);
    islandGroup.add(tr, cr);
  }
  rootGroup.add(islandGroup);

  // ============================================================================
  // 2. HYDROELECTRIC DAM WALL, SPILLWAY WATERFALL, TIMBER PIERS & MOORED BOATS
  // ============================================================================
  const damGroup = new THREE.Group();
  damGroup.position.set(-10574, Y, -5545);
  const damWall = new THREE.Mesh(new THREE.BoxGeometry(108, 7.5, 9), concreteDamMat);
  damWall.position.y = 3.2;
  const damWalkway = new THREE.Mesh(new THREE.BoxGeometry(110, 0.5, 11), sidewalkMat);
  damWalkway.position.y = 7.1;
  damGroup.add(damWall, damWalkway);
  // 3 Foaming Spillway Chutes
  for (const sx of [-28, 0, 28]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4, 8.2, 11.5), stoneMat);
    pier.position.set(sx - 10, 3.6, 0);
    const spillway = new THREE.Mesh(new THREE.BoxGeometry(12, 6.2, 2.4), foamMat);
    spillway.position.set(sx, 2.8, -5.2);
    spillway.rotation.x = 0.25;
    damGroup.add(pier, spillway);
  }
  rootGroup.add(damGroup);

  // Grand Marina & Eco-Pavilion Cedar Boardwalk Piers + Moored Sailboats & Kayaks
  const pierSpecs = [
    { x: -10466, z: -5552, w: 6.5, l: 38 }, // Grand Marina Main Fishing & Charter Pier
    { x: -10430, z: -5550, w: 8.0, l: 34 }, // Electric Lake Ferry Pier
    { x: -10346, z: -5548, w: 14.0, l: 28 }, // Mirror Lake Eco-Pavilion Cantilevered Reflection Deck
    { x: -10212, z: -5546, w: 4.6, l: 26 }, // Waterfowl Sanctuary Birdwatching Boardwalk
    { x: -10196, z: -5356, w: 24.0, l: 6.0 }, // Regatta Bay Floating Rowing Dock (E-W into eastern cove)
  ];
  for (const p of pierSpecs) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.42, p.l), cedarTimberMat);
    deck.position.set(p.x, Y + 0.22, p.z);
    deck.receiveShadow = true;
    rootGroup.add(deck);
    // Pilings
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      const pz = p.z - p.l * 0.4 + (p.l * 0.8 * s) / (steps - 1);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.2, 6), darkTimberMat);
        post.position.set(p.x + side * (p.w * 0.44), Y - 0.15, pz);
        rootGroup.add(post);
      }
    }
  }

  // Moored Boats, Sailboats & Kayaks (static + bobbing animation)
  const mooredBoats: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  const boatConfigs = [
    { x: -10476, z: -5558, color: 0xf8fafc, accent: 0x0284c7, hasSail: true },
    { x: -10455, z: -5562, color: 0xe2e8f0, accent: 0xef4444, hasSail: true },
    { x: -10482, z: -5568, color: 0xfef3c7, accent: 0x0f766e, hasSail: false },
    { x: -10186, z: -5342, color: 0xfacc15, accent: 0x0f172a, hasSail: false },
    { x: -10184, z: -5372, color: 0x38bdf8, accent: 0xffffff, hasSail: false },
  ];
  for (let i = 0; i < boatConfigs.length; i++) {
    const cfg = boatConfigs[i];
    const bGrp = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.9, 7.2),
      new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.45 })
    );
    hull.position.y = 0.45;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.24, 6.8),
      new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.4 })
    );
    stripe.position.y = 0.65;
    bGrp.add(hull, stripe);
    if (cfg.hasSail) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7.8, 6), darkSteelMat);
      mast.position.y = 4.4;
      const sail = new THREE.Mesh(
        new THREE.ConeGeometry(2.4, 6.2, 3),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide })
      );
      sail.position.set(0, 4.4, 0.8);
      sail.scale.set(0.18, 1, 1);
      bGrp.add(mast, sail);
    }
    bGrp.position.set(cfg.x, Y + 0.02, cfg.z);
    rootGroup.add(bGrp);
    mooredBoats.push({ mesh: bGrp, baseY: Y + 0.02, phase: i * 1.35 });
  }

  // Animated Electric Zenith Lake Scenic Ferry gliding between Grand Marina & Waterfowl Cove
  const ferryGroup = new THREE.Group();
  const ferryHull = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.5, 14.0),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  ferryHull.position.y = 0.75;
  const ferryCabin = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 9.2), glassMat);
  ferryCabin.position.y = 2.4;
  const ferryRoof = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.32, 9.8),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  ferryRoof.position.y = 3.65;
  ferryGroup.add(ferryHull, ferryCabin, ferryRoof);
  ferryGroup.position.set(-10390, Y + 0.05, -5574);
  ferryGroup.rotation.y = Math.PI * 0.5;
  rootGroup.add(ferryGroup);

  // ============================================================================
  // 3. ROAD NETWORK, CYCLING PATHS, SIDEWALKS, PARKING & BRIDGES
  // ============================================================================
  for (const rx of ZENITH_ROAD_CORRIDORS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.14, 412), asphaltMat);
    road.position.set(rx, Y + 0.04, -5332);
    road.receiveShadow = true;
    rootGroup.add(road);
    for (const side of [-8.2, 8.2]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 412), sidewalkMat);
      walk.position.set(rx + side, Y + 0.06, -5332);
      rootGroup.add(walk);
    }
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 404), yellowStripeMat);
    line.position.set(rx, Y + 0.05, -5332);
    rootGroup.add(line);
  }

  for (const rz of ZENITH_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(454, 0.14, 14.0), asphaltMat);
    road.position.set(ZENITH_CENTER.x, Y + 0.04, rz);
    road.receiveShadow = true;
    rootGroup.add(road);
    for (const side of [-8.2, 8.2]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(454, 0.18, 2.4), sidewalkMat);
      walk.position.set(ZENITH_CENTER.x, Y + 0.06, rz + side);
      rootGroup.add(walk);
    }
    const line = new THREE.Mesh(new THREE.BoxGeometry(446, 0.16, 0.28), yellowStripeMat);
    line.position.set(ZENITH_CENTER.x, Y + 0.05, rz);
    rootGroup.add(line);
  }

  // Dedicated Waterfront Walking & Cycling Promenade along Northern Shore (z = -5533)
  const lakeCyclingPath = new THREE.Mesh(new THREE.BoxGeometry(444, 0.16, 4.4), bikePathMat);
  lakeCyclingPath.position.set(ZENITH_CENTER.x, Y + 0.06, -5533);
  const lakeWalkPath = new THREE.Mesh(new THREE.BoxGeometry(444, 0.17, 3.6), cedarTimberMat);
  lakeWalkPath.position.set(ZENITH_CENTER.x, Y + 0.07, -5538);
  rootGroup.add(lakeCyclingPath, lakeWalkPath);

  // Public Lakeside Parking Lot near Rail Depot & Artisan Market
  const parkingLot = new THREE.Mesh(new THREE.BoxGeometry(44, 0.12, 22), asphaltMat);
  parkingLot.position.set(-10455, Y + 0.03, -5250);
  rootGroup.add(parkingLot);
  for (let s = 0; s < 10; s++) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 6.2), stripeMat);
    bay.position.set(-10474 + s * 4.2, Y + 0.05, -5250);
    rootGroup.add(bay);
  }

  // ============================================================================
  // 4. 15 ENTERABLE LANDMARK BUILDINGS WITH INTERIORS & ANIMATED DOORS
  // ============================================================================
  const buildArchitecturalRoof = (b: ZenithBuildingSpec, grp: THREE.Group) => {
    const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.72 });
    const accentMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.5 });
    if (b.roofStyle === 'gable' || b.roofStyle === 'boathouse') {
      const ridgeH = b.roofStyle === 'boathouse' ? 3.2 : 3.8;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.72, ridgeH, 4),
        roofMat
      );
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(b.width / Math.max(b.width, b.depth), 1, b.depth / Math.max(b.width, b.depth));
      roof.position.y = b.height + ridgeH * 0.5;
      grp.add(roof);
    } else if (b.roofStyle === 'pavilion_glass') {
      // Cantilevered architectural Eco-Pavilion overhanging cedar/glass roof
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(b.width + 4.2, 0.65, b.depth + 4.2),
        roofMat
      );
      canopy.position.y = b.height + 0.35;
      const skylight = new THREE.Mesh(
        new THREE.BoxGeometry(b.width * 0.68, 1.1, b.depth * 0.52),
        glassMat
      );
      skylight.position.y = b.height + 0.95;
      grp.add(canopy, skylight);
    } else if (b.roofStyle === 'dome_lab') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.8, 0.5, b.depth + 0.8), roofMat);
      cap.position.y = b.height + 0.25;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(Math.min(b.width, b.depth) * 0.34, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        glassMat
      );
      dome.position.y = b.height + 0.45;
      grp.add(cap, dome);
    } else if (b.roofStyle === 'shed_timber') {
      const shed = new THREE.Mesh(new THREE.BoxGeometry(b.width + 2.4, 0.6, b.depth + 2.4), roofMat);
      shed.position.y = b.height + 0.65;
      shed.rotation.x = 0.08;
      grp.add(shed);
    } else {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.8, 0.7, b.depth + 0.8), roofMat);
      parapet.position.y = b.height + 0.35;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.0, 0.24, b.depth + 1.0), accentMat);
      trim.position.y = b.height + 0.8;
      grp.add(parapet, trim);
    }
  };

  for (const b of ZENITH_LANDMARK_BUILDINGS) {
    const grp = new THREE.Group();
    grp.position.set(b.x, Y, b.z);

    const winTex = createWindowTexture(b.facadeColor, b.accentColor);
    texturesToDispose.push(winTex);
    const wallMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.74 });
    const accentMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.52 });

    // Hollow 4-wall enterable interior shell (south entrance doorway opening)
    const wallT = 0.65;
    const doorW = 3.2;
    const doorH = 3.1;

    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(b.width - 0.4, 0.22, b.depth - 0.4), interiorFloorMat);
    floorSlab.position.y = 0.11;
    grp.add(floorSlab);

    if (b.floors >= 2) {
      const secondFloor = new THREE.Mesh(
        new THREE.BoxGeometry(b.width - 1.2, 0.26, b.depth - 1.2),
        interiorFloorMat
      );
      secondFloor.position.y = 4.1;
      grp.add(secondFloor);
    }

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height, wallT), wallMat);
    backWall.position.set(0, b.height * 0.5, -b.depth * 0.5 + wallT * 0.5);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, b.height, b.depth), wallMat);
    leftWall.position.set(-b.width * 0.5 + wallT * 0.5, b.height * 0.5, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, b.height, b.depth), wallMat);
    rightWall.position.set(b.width * 0.5 - wallT * 0.5, b.height * 0.5, 0);

    const sideW = Math.max(1, (b.width - doorW) * 0.5);
    const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(sideW, b.height, wallT), wallMat);
    frontLeft.position.set(-doorW * 0.5 - sideW * 0.5, b.height * 0.5, b.depth * 0.5 - wallT * 0.5);
    const frontRight = new THREE.Mesh(new THREE.BoxGeometry(sideW, b.height, wallT), wallMat);
    frontRight.position.set(doorW * 0.5 + sideW * 0.5, b.height * 0.5, b.depth * 0.5 - wallT * 0.5);
    const lintelH = Math.max(0.8, b.height - doorH);
    const frontTop = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, wallT), wallMat);
    frontTop.position.set(0, doorH + lintelH * 0.5, b.depth * 0.5 - wallT * 0.5);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(doorW + 2.8, 0.34, 2.2), accentMat);
    awning.position.set(0, doorH + 0.32, b.depth * 0.5 + 1.0);
    grp.add(backWall, leftWall, rightWall, frontLeft, frontRight, frontTop, awning);

    // Hinged animated door leaf
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-doorW * 0.5 + 0.1, 0, b.depth * 0.5 - 0.25);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.2, doorH - 0.1, 0.16), cedarTimberMat);
    doorLeaf.position.set((doorW - 0.2) * 0.5, doorH * 0.5, 0);
    doorPivot.add(doorLeaf);
    grp.add(doorPivot);
    hingeDoorMeshes.set(`door_${b.id}`, {
      pivot: doorPivot,
      closedAngle: 0,
      openAngle: -Math.PI * 0.55,
      isOpen: false,
    });

    // Interior counter, seating & architectural detail
    const desk = new THREE.Mesh(new THREE.BoxGeometry(Math.min(7.0, b.width * 0.34), 1.15, 1.4), warmWoodMat);
    desk.position.set(0, 0.65, -b.depth * 0.18);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(Math.min(7.2, b.width * 0.35), 0.14, 1.55), sidewalkMat);
    counterTop.position.set(0, 1.28, -b.depth * 0.18);
    grp.add(desk, counterTop);

    buildArchitecturalRoof(b, grp);
    rootGroup.add(grp);
  }

  // ============================================================================
  // 5. 23 NON-BOX ACCENT STRUCTURES (LIGHTHOUSE, CABINS, VILLAS, AMPHITHEATER)
  // ============================================================================
  let lighthouseBeaconPivot: THREE.Group | null = null;

  for (const b of ALL_ZENITH_BUILDINGS) {
    if (b.enterable) continue;
    const grp = new THREE.Group();
    grp.position.set(b.x, Y, b.z);

    if (b.id === 'bldg_zl_marina_lighthouse') {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 3.8, b.height - 3.5, 14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 })
      );
      tower.position.y = (b.height - 3.5) * 0.5;
      const redBand = new THREE.Mesh(
        new THREE.CylinderGeometry(2.65, 3.05, 3.2, 14),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
      );
      redBand.position.y = (b.height - 3.5) * 0.65;
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 2.4, 12), glassMat);
      lantern.position.y = b.height - 2.2;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.2, 12), darkSteelMat);
      cap.position.y = b.height - 0.1;

      lighthouseBeaconPivot = new THREE.Group();
      lighthouseBeaconPivot.position.y = b.height - 2.2;
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(2.4, 24, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      beam.rotation.z = Math.PI * 0.5;
      beam.position.x = 12;
      lighthouseBeaconPivot.add(beam);
      grp.add(tower, redBand, lantern, cap, lighthouseBeaconPivot);
    } else {
      const winTex = createWindowTexture(b.facadeColor, b.accentColor);
      texturesToDispose.push(winTex);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, b.height, b.depth),
        new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.76 })
      );
      body.position.y = b.height * 0.5;
      grp.add(body);
      buildArchitecturalRoof(b, grp);
    }

    rootGroup.add(grp);
  }

  // ============================================================================
  // 6. 4 ROUTE 801 OPEN 4-POST GLASS LAKEFRONT SHUTTLE PAVILIONS (OFFSET CLEAR)
  // ============================================================================
  for (const stop of ZENITH_BUS_STOPS) {
    const sh = new THREE.Group();
    sh.position.set(stop.pos.x - 2.6, Y, stop.pos.z - 2.2);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 2.4), cedarTimberMat);
    roof.position.y = 3.05;
    for (const px of [-2.1, 2.1]) {
      for (const pz of [-0.95, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.0, 8), darkTimberMat);
        post.position.set(px, 1.5, pz);
        sh.add(post);
      }
    }
    const glassBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.1, 0.08), shelterGlassMat);
    glassBack.position.set(0, 1.55, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.55), cedarTimberMat);
    bench.position.set(0, 0.55, -0.45);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.45, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 0.48 })
    );
    sign.position.set(0, 2.75, 1.15);
    sh.add(roof, glassBack, bench, sign);
    rootGroup.add(sh);
  }

  // ============================================================================
  // 7. MULTI-SPECIES INSTANCED VEGETATION (BROADLEAF + CONIFERS + WILLOWS + REEDS)
  // ============================================================================
  const broadleafPos: Array<{ x: number; z: number; scale: number; tint: number }> = [];
  const pinePos: Array<{ x: number; z: number; scale: number }> = [];
  const willowPos: Array<{ x: number; z: number; scale: number }> = [];
  const reedPos: Array<{ x: number; z: number; scale: number }> = [];
  const rockPos: Array<{ x: number; z: number; scale: number }> = [];

  // Weeping shoreline willows & wetland reeds along the northern cove & eastern regatta shore
  for (let i = 0; i < 34; i++) {
    const wx = -10610 + i * 13.2;
    const wz = -5536 - ((i * 7) % 5) * 1.1;
    if (isClearOfZenithCorridors(wx, wz + 6)) {
      if (i % 2 === 0) willowPos.push({ x: wx, z: wz + 6.5, scale: 0.9 + (i % 4) * 0.16 });
      else reedPos.push({ x: wx, z: wz - 2, scale: 0.8 + (i % 3) * 0.25 });
    }
  }
  for (let i = 0; i < 14; i++) {
    const rz = -5408 + i * 7.4;
    willowPos.push({ x: -10205, z: rz, scale: 0.85 + (i % 3) * 0.18 });
    reedPos.push({ x: -10201, z: rz + 2, scale: 0.9 + (i % 3) * 0.22 });
  }

  // Diverse interior trees: Broadleaf oaks/maples in town/gardens, Highland pines in Pine Bluffs & western slopes
  for (let i = 0; i < 420; i++) {
    const rx = -10620 + (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * 440;
    const rz = -5534 + (((Math.sin(i * 78.233) * 19341.123) % 1) + 1) % 1 * 406;
    if (!isClearOfZenithCorridors(rx, rz)) continue;
    const s = 0.78 + (i % 5) * 0.16;
    if (rx > -10290 || i % 7 === 0) {
      pinePos.push({ x: rx, z: rz, scale: s });
    } else if (i % 5 === 0) {
      rockPos.push({ x: rx, z: rz, scale: 0.7 + (i % 4) * 0.32 });
    } else {
      broadleafPos.push({ x: rx, z: rz, scale: s, tint: i % 3 });
    }
  }

  const dummy = new THREE.Object3D();

  // Species 1: Broadleaf Maple & Oak Trees (multi-lobe rounded canopy + varied summer/autumn tints)
  if (broadleafPos.length > 0) {
    const bTrunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.24, 0.38, 3.6, 7),
      darkTimberMat,
      broadleafPos.length
    );
    const bCrownMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.55, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }),
      broadleafPos.length
    );
    const bColors = [new THREE.Color(0x2f855a), new THREE.Color(0x4d7c0f), new THREE.Color(0xd97706)];
    broadleafPos.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 1.8 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      bTrunkMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, Y + 4.4 * p.scale, p.z);
      dummy.scale.set(p.scale * 1.08, p.scale * 0.88, p.scale * 1.05);
      dummy.updateMatrix();
      bCrownMesh.setMatrixAt(idx, dummy.matrix);
      bCrownMesh.setColorAt(idx, bColors[p.tint % bColors.length]);
    });
    bTrunkMesh.instanceMatrix.needsUpdate = true;
    bCrownMesh.instanceMatrix.needsUpdate = true;
    if (bCrownMesh.instanceColor) bCrownMesh.instanceColor.needsUpdate = true;
    rootGroup.add(bTrunkMesh, bCrownMesh);
  }

  // Species 2: Highland Pines & Spruce Conifers (tiered evergreen needles)
  if (pinePos.length > 0) {
    const pTrunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.36, 4.2, 6),
      darkTimberMat,
      pinePos.length
    );
    const pCrownLow = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.35, 5.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 }),
      pinePos.length
    );
    const pCrownHigh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.65, 4.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 }),
      pinePos.length
    );
    pinePos.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 2.0 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.5, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      pTrunkMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, Y + 5.2 * p.scale, p.z);
      dummy.updateMatrix();
      pCrownLow.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, Y + 7.8 * p.scale, p.z);
      dummy.updateMatrix();
      pCrownHigh.setMatrixAt(idx, dummy.matrix);
    });
    pTrunkMesh.instanceMatrix.needsUpdate = true;
    pCrownLow.instanceMatrix.needsUpdate = true;
    pCrownHigh.instanceMatrix.needsUpdate = true;
    rootGroup.add(pTrunkMesh, pCrownLow, pCrownHigh);
  }

  // Species 3: Shoreline Weeping Willows (drooping elongated pale-green weeping canopy)
  if (willowPos.length > 0) {
    const wTrunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.44, 3.8, 7),
      cedarTimberMat,
      willowPos.length
    );
    const wCanopyMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1.4, 3.1, 4.4, 9),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.86 }),
      willowPos.length
    );
    willowPos.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 1.9 * p.scale, p.z);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      wTrunkMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, Y + 4.0 * p.scale, p.z);
      dummy.updateMatrix();
      wCanopyMesh.setMatrixAt(idx, dummy.matrix);
    });
    wTrunkMesh.instanceMatrix.needsUpdate = true;
    wCanopyMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(wTrunkMesh, wCanopyMesh);
  }

  // Species 4: Shoreline Wetland Reeds & Aquatic Grass Clusters
  if (reedPos.length > 0) {
    const reedMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.55, 2.2, 5),
      new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.92 }),
      reedPos.length
    );
    reedPos.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 0.9 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.8, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      reedMesh.setMatrixAt(idx, dummy.matrix);
    });
    reedMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(reedMesh);
  }

  // Granite Shoreline & Highland Boulders
  if (rockPos.length > 0) {
    const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.3, 0), stoneMat, rockPos.length);
    rockPos.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 0.55 * p.scale, p.z);
      dummy.rotation.set(idx * 0.4, idx * 0.9, 0);
      dummy.scale.set(p.scale * 1.25, p.scale * 0.72, p.scale);
      dummy.updateMatrix();
      rockMesh.setMatrixAt(idx, dummy.matrix);
    });
    rockMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(rockMesh);
  }

  // ============================================================================
  // 8. ANIMATED LAKE WILDLIFE (SWANS & WATERFOWL ON ZENITH COVE)
  // ============================================================================
  const swans: Array<{ grp: THREE.Group; cx: number; cz: number; rx: number; rz: number; speed: number; phase: number }> = [];
  const swanMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  for (let i = 0; i < 8; i++) {
    const sGrp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), swanMat);
    body.scale.set(0.85, 0.65, 1.35);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.75, 6), swanMat);
    neck.position.set(0, 0.45, 0.48);
    neck.rotation.x = 0.25;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), beakMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.75, 0.68);
    sGrp.add(body, neck, beak);
    rootGroup.add(sGrp);
    swans.push({
      grp: sGrp,
      cx: -10260 - (i % 4) * 58,
      cz: -5562 - (i % 2) * 14,
      rx: 12 + (i % 3) * 5,
      rz: 6 + (i % 2) * 3,
      speed: 0.18 + (i % 3) * 0.06,
      phase: i * 1.1,
    });
  }

  const update = (timeSec: number, dt: number) => {
    // Rotate lighthouse beacon
    if (lighthouseBeaconPivot) {
      lighthouseBeaconPivot.rotation.y += dt * 0.65;
    }
    // Gentle bobbing of moored marina boats
    for (const b of mooredBoats) {
      b.mesh.position.y = b.baseY + Math.sin(timeSec * 1.5 + b.phase) * 0.08;
      b.mesh.rotation.z = Math.sin(timeSec * 1.1 + b.phase) * 0.03;
    }
    // Glide electric Scenic Ferry smoothly across northern cove
    const ferryT = (Math.sin(timeSec * 0.07) + 1) * 0.5;
    const fx = -10430 + ferryT * 200;
    ferryGroup.position.x = fx;
    ferryGroup.position.y = Y + 0.05 + Math.sin(timeSec * 2.1) * 0.06;
    ferryGroup.rotation.y = Math.cos(timeSec * 0.07) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

    // Swans gliding smoothly on Zenith Lake cove
    for (const sw of swans) {
      const a = timeSec * sw.speed + sw.phase;
      const nx = sw.cx + Math.cos(a) * sw.rx;
      const nz = sw.cz + Math.sin(a) * sw.rz;
      sw.grp.position.set(nx, Y + 0.14, nz);
      sw.grp.rotation.y = Math.atan2(-Math.sin(a) * sw.rx, Math.cos(a) * sw.rz);
    }

    // Smoothly animate walk-in hinged doors
    hingeDoorMeshes.forEach((d) => {
      const target = d.isOpen ? d.openAngle : d.closedAngle;
      d.pivot.rotation.y += (target - d.pivot.rotation.y) * Math.min(1, dt * 8);
    });
  };

  const dispose = () => {
    rootGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    texturesToDispose.forEach((t) => t.dispose());
  };

  return {
    group: rootGroup,
    hingeDoorMeshes,
    update,
    dispose,
  };
}
