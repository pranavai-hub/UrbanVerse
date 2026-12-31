import * as THREE from 'three';
import {
  ALL_OCEANVIEW_BUILDINGS,
  OCEANVIEW_BUS_STOPS,
  OCEANVIEW_CENTER,
  OCEANVIEW_ROAD_CORRIDORS,
  OCEANVIEW_WATER_ZONES,
  OceanviewBuildingSpec,
} from './oceanviewBay';

export interface OceanviewBayHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number) => void;
  dispose: () => void;
}

function isClearOfOceanviewCorridors(x: number, z: number): boolean {
  for (const rx of OCEANVIEW_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < OCEANVIEW_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  for (const rz of OCEANVIEW_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < OCEANVIEW_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  if (x < OCEANVIEW_WATER_ZONES.westBayBasin.maxX + 6) return false;
  for (let i = 0; i < ALL_OCEANVIEW_BUILDINGS.length; i++) {
    const c = ALL_OCEANVIEW_BUILDINGS[i].collider;
    if (x >= c.minX - 4.5 && x <= c.maxX + 4.5 && z >= c.minZ - 4.5 && z <= c.maxZ + 4.5) {
      return false;
    }
  }
  return true;
}

function createWindowTexture(facadeHex: string, accentHex: string): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([220, 224, 232, 255]), 1, 1);
    fallback.wrapS = THREE.RepeatWrapping;
    fallback.wrapT = THREE.RepeatWrapping;
    return fallback;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = facadeHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 212, 256, 44);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 120, 256, 7);
    ctx.fillRect(0, 206, 256, 6);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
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

export function buildOceanviewBay(): OceanviewBayHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'OceanviewBay_Phase22_Redevelopment';

  const Y = OCEANVIEW_CENTER.y; // 4.0 m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials
  const coastalGrassMat = new THREE.MeshStandardMaterial({ color: 0x558b3e, roughness: 0.9 });
  const shoreSandMat = new THREE.MeshStandardMaterial({ color: 0xe7c88a, roughness: 0.9 });
  const wetSandMat = new THREE.MeshStandardMaterial({ color: 0xc4a46c, roughness: 0.72 });
  const shoreRockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x27303f, roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const bikePathMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.82 });
  const yellowStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const teakTimberMat = new THREE.MeshStandardMaterial({ color: 0x92542b, roughness: 0.8 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.86 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
  });
  const deepBayWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.9,
  });
  const shallowLagoonWaterMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    roughness: 0.18,
    metalness: 0.22,
    transparent: true,
    opacity: 0.78,
  });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.76 });
  const warmWoodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });

  // ============================================================================
  // 1. LANDSCAPED BAYFRONT GROUND DECK, CURVED SHORELINE, DEEP/SHALLOW BAY & PELICAN ISLE
  // ============================================================================
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(430, 0.36, 472), coastalGrassMat);
  basePlate.position.set(-19180, Y - 0.22, OCEANVIEW_CENTER.z);
  basePlate.receiveShadow = true;
  rootGroup.add(basePlate);

  // Curved natural sandy & rocky shoreline ribbon along Western Crescent Bay (x ~ -19392)
  for (let i = 0; i < 19; i++) {
    const sz = 4982 + i * 24;
    const curveX = -19392 - Math.sin((i / 18) * Math.PI) * 14 + Math.cos(i * 0.8) * 3.5;
    const dryPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(14 + (i % 3) * 3, 16 + (i % 3) * 3, 0.24, 12),
      i % 5 === 0 ? shoreRockMat : shoreSandMat
    );
    dryPatch.position.set(curveX + 4, Y - 0.06, sz);
    rootGroup.add(dryPatch);

    const wetPatch = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 0.18, 12), wetSandMat);
    wetPatch.position.set(curveX - 2, Y - 0.08, sz);
    rootGroup.add(wetPatch);
  }

  // Deep & shallow layered bay water planes in Western Crescent Bay Basin
  const deepBayWater = new THREE.Mesh(new THREE.PlaneGeometry(140, 490), deepBayWaterMat);
  deepBayWater.rotation.x = -Math.PI / 2;
  deepBayWater.position.set(-19452, Y + 0.02, OCEANVIEW_CENTER.z);
  rootGroup.add(deepBayWater);

  const shallowBayWater = new THREE.Mesh(new THREE.PlaneGeometry(36, 472), shallowLagoonWaterMat);
  shallowBayWater.rotation.x = -Math.PI / 2;
  shallowBayWater.position.set(-19402, Y + 0.04, OCEANVIEW_CENTER.z);
  rootGroup.add(shallowBayWater);

  // Pelican Isle Offshore Island & Rocky Reef off Crescent Cove (-19452, Y, 5196)
  const isleGroup = new THREE.Group();
  isleGroup.position.set(-19452, Y, 5196);
  const isleSand = new THREE.Mesh(new THREE.CylinderGeometry(16, 23, 2.0, 16), shoreSandMat);
  isleSand.position.y = 0.6;
  const isleTop = new THREE.Mesh(new THREE.CylinderGeometry(13, 16, 1.4, 16), coastalGrassMat);
  isleTop.position.y = 1.8;
  const isleArchRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), shoreRockMat);
  isleArchRock.position.set(-4, 2.8, -3);
  isleGroup.add(isleSand, isleTop, isleArchRock);
  // Palm cluster on Pelican Isle
  for (const [px, pz, ph] of [
    [2, 2, 7.5],
    [-2, 4, 6.5],
  ] as [number, number, number][]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, ph, 7), darkTimberMat);
    trunk.position.set(px, 2.2 + ph * 0.5, pz);
    trunk.rotation.z = 0.14;
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 2.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
    );
    crown.position.set(px - 0.5, 2.2 + ph, pz);
    isleGroup.add(trunk, crown);
  }
  rootGroup.add(isleGroup);

  // ============================================================================
  // 2. FLOATING MARINA DOCKS, BREAKWATER WALL, WATERFRONT PIERS & MOORED YACHTS
  // ============================================================================
  // Stone Harbour Breakwater protecting North Marina Basin
  const breakwater = new THREE.Mesh(new THREE.BoxGeometry(62, 2.4, 7), shoreRockMat);
  breakwater.position.set(-19422, Y + 0.6, 4982);
  rootGroup.add(breakwater);
  const breakwaterBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.9, 4.8, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
  );
  breakwaterBeacon.position.set(-19450, Y + 3.8, 4982);
  rootGroup.add(breakwaterBeacon);

  // Waterfront Teak Promenade Boardwalk & 4 Marina Finger Piers projecting into the bay
  const mainPromenadeBoardwalk = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.28, 456), teakTimberMat);
  mainPromenadeBoardwalk.position.set(-19386, Y + 0.08, OCEANVIEW_CENTER.z);
  rootGroup.add(mainPromenadeBoardwalk);

  const pierConfigs = [
    { x: -19408, z: 5024, w: 46, l: 5.5 }, // North Marina Floating Dock A
    { x: -19408, z: 5058, w: 46, l: 5.5 }, // North Marina Floating Dock B & Water Taxi Pier
    { x: -19406, z: 5196, w: 42, l: 10.0 }, // Central Crescent Bay Viewing Pier
    { x: -19406, z: 5350, w: 42, l: 7.5 }, // South Dining & Water Taxi Pier
  ];
  for (const p of pierConfigs) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.42, p.l), teakTimberMat);
    deck.position.set(p.x, Y + 0.22, p.z);
    deck.receiveShadow = true;
    rootGroup.add(deck);
    for (let s = 0; s < 4; s++) {
      const px = p.x - p.w * 0.4 + (p.w * 0.8 * s) / 3;
      for (const side of [-1, 1]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 2.4, 7), darkTimberMat);
        piling.position.set(px, Y - 0.15, p.z + side * (p.l * 0.42));
        rootGroup.add(piling);
      }
    }
  }

  // Moored Yachts, Sailboats & Cruising Bay Water Taxi
  const mooredYachts: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  const yachtSpecs = [
    { x: -19412, z: 5014, hullColor: 0xf8fafc, stripeColor: 0x0284c7, hasSail: true },
    { x: -19424, z: 5034, hullColor: 0xf1f5f9, stripeColor: 0x0ea5e9, hasSail: false },
    { x: -19414, z: 5048, hullColor: 0xffffff, stripeColor: 0xf59e0b, hasSail: true },
    { x: -19422, z: 5068, hullColor: 0xe2e8f0, stripeColor: 0x10b981, hasSail: true },
    { x: -19414, z: 5212, hullColor: 0xf8fafc, stripeColor: 0xec4899, hasSail: false },
    { x: -19414, z: 5338, hullColor: 0xfef3c7, stripeColor: 0xf97316, hasSail: false },
  ];
  for (let i = 0; i < yachtSpecs.length; i++) {
    const ys = yachtSpecs[i];
    const yGroup = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.35, 2.6),
      new THREE.MeshStandardMaterial({ color: ys.hullColor, roughness: 0.35 })
    );
    hull.position.y = 0.65;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 1.15, 2.1),
      new THREE.MeshStandardMaterial({ color: ys.stripeColor, roughness: 0.4 })
    );
    cabin.position.set(0.3, 1.55, 0);
    yGroup.add(hull, cabin);
    if (ys.hasSail) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 8.2, 7), darkSteelMat);
      mast.position.set(0, 4.6, 0);
      const sail = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 6.2, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 })
      );
      sail.position.set(-1.2, 4.8, 0);
      yGroup.add(mast, sail);
    }
    yGroup.position.set(ys.x, Y + 0.05, ys.z);
    rootGroup.add(yGroup);
    mooredYachts.push({ mesh: yGroup, baseY: Y + 0.05, phase: i * 1.15 });
  }

  // Animated Electric Bay Water Taxi cruising between North Marina (z=5058) and South Dining Pier (z=5350)
  const waterTaxiGroup = new THREE.Group();
  const taxiHull = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.4, 9.6),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
  );
  taxiHull.position.y = 0.7;
  const taxiCabin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 6.2), glassMat);
  taxiCabin.position.y = 2.1;
  const taxiRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.25, 6.8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  taxiRoof.position.y = 3.1;
  waterTaxiGroup.add(taxiHull, taxiCabin, taxiRoof);
  waterTaxiGroup.position.set(-19428, Y + 0.05, 5196);
  rootGroup.add(waterTaxiGroup);

  // ============================================================================
  // 3. WATERFRONT BOULEVARDS, CYCLING PATHS, CROSSWALKS & PARKING BAYS
  // ============================================================================
  const roadWidth = OCEANVIEW_ROAD_CORRIDORS.halfWidth * 2;
  for (const rx of OCEANVIEW_ROAD_CORRIDORS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.14, 464), asphaltMat);
    road.position.set(rx, Y + 0.02, OCEANVIEW_CENTER.z);
    road.receiveShadow = true;
    rootGroup.add(road);
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 460), yellowStripeMat);
    centerLine.position.set(rx, Y + 0.03, OCEANVIEW_CENTER.z);
    rootGroup.add(centerLine);

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 464), sidewalkMat);
      sw.position.set(rx + side * (OCEANVIEW_ROAD_CORRIDORS.halfWidth + 1.3), Y + 0.05, OCEANVIEW_CENTER.z);
      rootGroup.add(sw);
    }
  }

  // Dedicated Teal Coastal Cycling Path parallel to the waterfront boardwalk
  const cyclePath = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 456), bikePathMat);
  cyclePath.position.set(-19380.5, Y + 0.035, OCEANVIEW_CENTER.z);
  rootGroup.add(cyclePath);

  for (const rz of OCEANVIEW_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(430, 0.14, roadWidth), asphaltMat);
    road.position.set(-19180, Y + 0.025, rz);
    road.receiveShadow = true;
    rootGroup.add(road);
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(424, 0.165, 0.32), yellowStripeMat);
    centerLine.position.set(-19180, Y + 0.035, rz);
    rootGroup.add(centerLine);

    // Pedestrian Crosswalk Zebra Stripes at each Boulevard intersection
    for (const rx of OCEANVIEW_ROAD_CORRIDORS.nsXs) {
      for (let c = -3; c <= 3; c++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.17, 3.4), whiteStripeMat);
        bar.position.set(rx + c * 2.1, Y + 0.04, rz - OCEANVIEW_ROAD_CORRIDORS.halfWidth - 2.2);
        rootGroup.add(bar);
      }
    }
  }

  // ============================================================================
  // 4. 38 WATERFRONT BUILDINGS (15 ENTERABLE LANDMARKS WITH HINGE DOORS & INTERIORS)
  // ============================================================================
  const buildStructure = (b: OceanviewBuildingSpec) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, Y, b.z);

    const winTex = createWindowTexture(b.facadeColor, b.accentColor);
    winTex.repeat.set(Math.max(1, Math.round(b.width / 10)), Math.max(1, b.floors));
    texturesToDispose.push(winTex);

    const wallMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.7 });
    const solidWallMat = new THREE.MeshStandardMaterial({ color: b.facadeColor, roughness: 0.76 });
    const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.58 });

    if (!b.enterable) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height, b.depth), wallMat);
      body.position.y = b.height / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      bGroup.add(body);
    } else {
      const wt = 0.6;
      const doorW = 3.2;
      const doorH = 3.1;

      const northWall = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height, wt), wallMat);
      northWall.position.set(0, b.height / 2, -b.depth / 2 + wt / 2);
      const westWall = new THREE.Mesh(new THREE.BoxGeometry(wt, b.height, b.depth), wallMat);
      westWall.position.set(-b.width / 2 + wt / 2, b.height / 2, 0);
      const eastWall = new THREE.Mesh(new THREE.BoxGeometry(wt, b.height, b.depth), wallMat);
      eastWall.position.set(b.width / 2 - wt / 2, b.height / 2, 0);
      bGroup.add(northWall, westWall, eastWall);

      const sideW = (b.width - doorW) / 2;
      const southLeft = new THREE.Mesh(new THREE.BoxGeometry(sideW, b.height, wt), wallMat);
      southLeft.position.set(-b.width / 2 + sideW / 2, b.height / 2, b.depth / 2 - wt / 2);
      const southRight = new THREE.Mesh(new THREE.BoxGeometry(sideW, b.height, wt), wallMat);
      southRight.position.set(b.width / 2 - sideW / 2, b.height / 2, b.depth / 2 - wt / 2);
      const lintelH = Math.max(0.8, b.height - doorH);
      const southLintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, wt), solidWallMat);
      southLintel.position.set(0, doorH + lintelH / 2, b.depth / 2 - wt / 2);
      bGroup.add(southLeft, southRight, southLintel);

      // Bay-facing glass balcony terrace
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, b.depth * 0.72), teakTimberMat);
      balcony.position.set(-b.width / 2 - 1.1, 4.1, 0);
      const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.05, b.depth * 0.72), glassMat);
      balconyRail.position.set(-b.width / 2 - 2.15, 4.7, 0);
      bGroup.add(balcony, balconyRail);

      const floorSlab = new THREE.Mesh(
        new THREE.BoxGeometry(b.width - 0.8, 0.16, b.depth - 0.8),
        interiorFloorMat
      );
      floorSlab.position.y = 0.08;
      bGroup.add(floorSlab);

      if (b.floors >= 2) {
        const upperSlab = new THREE.Mesh(
          new THREE.BoxGeometry(b.width - 1.2, 0.24, b.depth - 1.2),
          interiorFloorMat
        );
        upperSlab.position.y = 4.2;
        bGroup.add(upperSlab);
      }

      // Furnished Interior Reception Counter, Display & Lounge Seating
      const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.3), warmWoodMat);
      counter.position.set(0, 0.55, -2.2);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.12), darkSteelMat);
      screen.position.set(-0.9, 1.35, -2.2);
      const lounge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.2), trimMat);
      lounge.position.set(b.width * 0.22, 0.45, 1.2);
      bGroup.add(counter, screen, lounge);

      // Automatic Swinging Hinged Door Leaf
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-doorW / 2 + 0.1, 0, b.depth / 2 - wt / 2);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.2, doorH - 0.1, 0.14), warmWoodMat);
      doorLeaf.position.set((doorW - 0.2) / 2, doorH / 2, 0);
      const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.56, doorH * 0.5, 0.18), glassMat);
      doorGlass.position.set((doorW - 0.2) / 2, doorH * 0.58, 0);
      doorPivot.add(doorLeaf, doorGlass);
      bGroup.add(doorPivot);

      hingeDoorMeshes.set(b.id, {
        pivot: doorPivot,
        openAngle: -Math.PI * 0.48,
        closedAngle: 0,
        isOpen: false,
      });
    }

    // Distinct Coastal Roof Styles
    if (b.roofStyle === 'terracotta_villa' || b.roofStyle === 'marina_gable') {
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.64, 3.4, 4),
        roofMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = b.height + 1.7;
      bGroup.add(roof);
    } else if (b.roofStyle === 'pavilion_glass') {
      const overhang = new THREE.Mesh(new THREE.BoxGeometry(b.width + 2.4, 0.55, b.depth + 2.4), roofMat);
      overhang.position.y = b.height + 0.28;
      const skylight = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.6, 1.1, b.depth * 0.55), glassMat);
      skylight.position.y = b.height + 0.85;
      bGroup.add(overhang, skylight);
    } else {
      const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.0, 0.55, b.depth + 1.0), roofMat);
      flatRoof.position.y = b.height + 0.28;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.3, 0.4, b.depth + 1.3), trimMat);
      parapet.position.y = b.height + 0.65;
      bGroup.add(flatRoof, parapet);
    }

    rootGroup.add(bGroup);
  };

  for (const b of ALL_OCEANVIEW_BUILDINGS) {
    buildStructure(b);
  }

  // ============================================================================
  // 5. ROUTE 1201 BAYFRONT CRUISER BUS SHELTERS
  // ============================================================================
  for (const stop of OCEANVIEW_BUS_STOPS) {
    const sGroup = new THREE.Group();
    sGroup.position.set(stop.pos.x, Y, stop.pos.z);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.2), darkSteelMat);
    canopy.position.y = 2.65;
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.12), glassMat);
    backGlass.position.set(0, 1.3, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.55), teakTimberMat);
    bench.position.set(0, 0.35, -0.55);
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 8), darkSteelMat);
    signPole.position.set(2.3, 1.55, 0.7);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.65, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 })
    );
    signBoard.position.set(2.3, 2.8, 0.7);
    sGroup.add(canopy, backGlass, bench, signPole, signBoard);
    rootGroup.add(sGroup);
  }

  // ============================================================================
  // 6. MULTI-SPECIES SUBTROPICAL BAY VEGETATION (Canary Date Palms, Queen Palms, Hibiscus & Coastal Pines)
  // ============================================================================
  const datePalmMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const queenPalmMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.84 });
  const broadleafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 });
  const hibiscusFlowerMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.75 });

  let treeIdx = 0;
  for (let gx = -19374; gx <= -18984; gx += 28) {
    for (let gz = 4984; gz <= 5416; gz += 28) {
      const tx = gx + ((treeIdx * 7) % 11) - 5;
      const tz = gz + ((treeIdx * 13) % 11) - 5;
      treeIdx++;
      if (!isClearOfOceanviewCorridors(tx, tz)) continue;
      if (treeIdx % 3 !== 0) continue;

      const species = treeIdx % 4;
      const tGroup = new THREE.Group();
      tGroup.position.set(tx, Y, tz);
      const scale = 0.85 + (treeIdx % 5) * 0.14;

      if (species === 0) {
        // Canary Island Date Palm (stout diamond-patterned trunk + lush 6-frond radial crown)
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 5.4, 8), darkTimberMat);
        trunk.position.y = 2.7;
        tGroup.add(trunk);
        for (let f = 0; f < 6; f++) {
          const frond = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.65), datePalmMat);
          const ang = (f * Math.PI) / 3;
          frond.position.set(Math.cos(ang) * 1.2, 5.3, Math.sin(ang) * 1.2);
          frond.rotation.y = -ang;
          frond.rotation.z = -0.28;
          tGroup.add(frond);
        }
      } else if (species === 1) {
        // Slender Curved Queen Palm
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 6.4, 7), darkTimberMat);
        trunk.position.y = 3.2;
        trunk.rotation.z = 0.08;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.0, 7), queenPalmMat);
        crown.position.set(-0.25, 6.3, 0);
        tGroup.add(trunk, crown);
      } else if (species === 2) {
        // Coastal Fig / Magnolia Shade Tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.0, 7), darkTimberMat);
        trunk.position.y = 1.5;
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5, 1), broadleafMat);
        canopy.scale.set(1.2, 0.82, 1.2);
        canopy.position.y = 3.8;
        tGroup.add(trunk, canopy);
      } else {
        // Flowering Tropical Hibiscus & Agave Hedge
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), queenPalmMat);
        bush.scale.set(1.3, 0.72, 1.2);
        bush.position.y = 0.65;
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 7), hibiscusFlowerMat);
        bloom.position.set(0.5, 1.0, 0.3);
        tGroup.add(bush, bloom);
      }

      tGroup.scale.setScalar(scale);
      rootGroup.add(tGroup);
    }
  }

  // ============================================================================
  // 7. MARINE & COASTAL WILDLIFE (Soaring Pelicans, Gulls & Surfacing Bay Dolphins)
  // ============================================================================
  const bayPelicans: Array<{ group: THREE.Group; cx: number; cz: number; r: number; by: number; speed: number; phase: number }> = [];
  const pelicanMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const pGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 6), pelicanMat);
    body.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.44), pelicanMat);
    pGroup.add(body, wings);
    const cx = -19412 - (i % 2) * 24;
    const cz = 5030 + i * 68;
    const by = Y + 8.5 + (i % 3) * 3.0;
    pGroup.position.set(cx, by, cz);
    rootGroup.add(pGroup);
    bayPelicans.push({
      group: pGroup,
      cx,
      cz,
      r: 15 + (i % 3) * 5,
      by,
      speed: 0.5 + (i % 3) * 0.14,
      phase: i * 1.2,
    });
  }

  return {
    group: rootGroup,
    hingeDoorMeshes,
    update(timeSec: number, dt: number) {
      // Bobbing moored yachts & sailboats
      for (let i = 0; i < mooredYachts.length; i++) {
        const y = mooredYachts[i];
        y.mesh.position.y = y.baseY + Math.sin(timeSec * 1.7 + y.phase) * 0.08;
        y.mesh.rotation.z = Math.sin(timeSec * 1.3 + y.phase) * 0.03;
      }

      // Cruising Electric Bay Water Taxi loop between North Marina (z=5044) and South Dining Pier (z=5350)
      const taxiT = (Math.sin(timeSec * 0.16) + 1) * 0.5;
      waterTaxiGroup.position.z = 5044 + taxiT * 306;
      waterTaxiGroup.rotation.y = Math.cos(timeSec * 0.16) >= 0 ? 0 : Math.PI;

      // Soaring bay pelicans & gulls
      for (let i = 0; i < bayPelicans.length; i++) {
        const p = bayPelicans[i];
        const ang = timeSec * p.speed + p.phase;
        p.group.position.x = p.cx + Math.cos(ang) * p.r;
        p.group.position.z = p.cz + Math.sin(ang) * p.r;
        p.group.position.y = p.by + Math.sin(timeSec * 1.4 + p.phase) * 0.9;
        p.group.rotation.y = -ang;
      }

      void dt;
    },
    dispose() {
      for (const tex of texturesToDispose) {
        tex.dispose();
      }
      rootGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    },
  };
}
