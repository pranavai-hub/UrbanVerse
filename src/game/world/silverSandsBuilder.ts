import * as THREE from 'three';
import {
  ALL_SILVER_SANDS_BUILDINGS,
  SILVER_SANDS_BUS_STOPS,
  SILVER_SANDS_CENTER,
  SILVER_SANDS_ROAD_CORRIDORS,
  SILVER_SANDS_WATER_ZONES,
  SilverSandsBuildingSpec,
} from './silverSandsBeach';

export interface SilverSandsBeachHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number) => void;
  dispose: () => void;
}

function isClearOfSilverSandsCorridors(x: number, z: number): boolean {
  for (const rx of SILVER_SANDS_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < SILVER_SANDS_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  for (const rz of SILVER_SANDS_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < SILVER_SANDS_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  // Keep open sandy beach zone (z > 9695) free of tall inland trees except near landscaped pockets
  if (z > 9705) return false;
  for (let i = 0; i < ALL_SILVER_SANDS_BUILDINGS.length; i++) {
    const c = ALL_SILVER_SANDS_BUILDINGS[i].collider;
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
    ctx.fillStyle = '#cbd5e1';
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

export function buildSilverSandsBeach(): SilverSandsBeachHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'SilverSandsBeach_Phase23_Redevelopment';

  const Y = SILVER_SANDS_CENTER.y; // 2.5 m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials
  const parkLawnMat = new THREE.MeshStandardMaterial({ color: 0x558b3e, roughness: 0.9 });
  const dryWhiteSandMat = new THREE.MeshStandardMaterial({ color: 0xf5ebd6, roughness: 0.88 });
  const goldenDuneSandMat = new THREE.MeshStandardMaterial({ color: 0xe7c88a, roughness: 0.9 });
  const wetShoreSandMat = new THREE.MeshStandardMaterial({ color: 0xc2a36b, roughness: 0.68 });
  const coveRockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x27303f, roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const bikePathMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.82 });
  const yellowStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const boardwalkTimberMat = new THREE.MeshStandardMaterial({ color: 0x9a5b32, roughness: 0.8 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.86 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
  });
  const shallowTurquoiseMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.82,
  });
  const deepOceanMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.92,
  });
  const surfFoamMat = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    roughness: 0.35,
    transparent: true,
    opacity: 0.85,
  });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.76 });
  const warmWoodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });

  // ============================================================================
  // 1. MULTI-ZONED BEACH TERRAIN: LANDSCAPED NORTH TERRACE, WHITE SAND BEACH, DUNES, WET SAND & TURQUOISE SURF
  // ============================================================================
  // Northern Landscaped Resort & Residential Terrace (z: 9368..9675)
  const northParkPlate = new THREE.Mesh(new THREE.BoxGeometry(472, 0.36, 310), parkLawnMat);
  northParkPlate.position.set(SILVER_SANDS_CENTER.x, Y - 0.22, 9520);
  northParkPlate.receiveShadow = true;
  rootGroup.add(northParkPlate);

  // Southern Wide White-Sand Public Beach (z: 9670..9792)
  const drySandPlate = new THREE.Mesh(new THREE.BoxGeometry(472, 0.36, 124), dryWhiteSandMat);
  drySandPlate.position.set(SILVER_SANDS_CENTER.x, Y - 0.21, 9732);
  drySandPlate.receiveShadow = true;
  rootGroup.add(drySandPlate);

  // Irregular Curved Wet-Sand & Golden Dune Shoreline Ribbon (z ~ 9786)
  for (let i = 0; i < 20; i++) {
    const sx = -10418 + i * 23;
    const curveZ = 9786 + Math.sin(i * 0.55) * 6.5;
    const wetDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(14 + (i % 3) * 3, 16 + (i % 3) * 3, 0.24, 14),
      wetShoreSandMat
    );
    wetDisc.position.set(sx, Y - 0.08, curveZ);
    rootGroup.add(wetDisc);

    // Sculpted Coastal Sand Dunes in Quiet West Beach & East Dune Sanctuary
    if (i < 5 || i > 14) {
      const duneMound = new THREE.Mesh(
        new THREE.SphereGeometry(8 + (i % 3) * 2.5, 12, 8),
        goldenDuneSandMat
      );
      duneMound.scale.set(1.4, 0.22, 0.9);
      duneMound.position.set(sx, Y + 0.15, 9702 + (i % 2) * 8);
      rootGroup.add(duneMound);
    }
  }

  // East Cape Rocky Cove Formations (x: -10018..-9974, z: 9765..9802)
  for (let r = 0; r < 7; r++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + (r % 3) * 1.4, 0), coveRockMat);
    rock.scale.set(1.3, 0.68, 1.1);
    rock.position.set(-10016 + r * 6.8, Y + 0.4, 9776 + Math.sin(r * 1.4) * 8);
    rootGroup.add(rock);
  }

  // Shallow Turquoise Coastal Water & Deep Southern Ocean Plane (z: 9786..9900)
  const shallowWaterPlane = new THREE.Mesh(new THREE.PlaneGeometry(476, 36), shallowTurquoiseMat);
  shallowWaterPlane.rotation.x = -Math.PI / 2;
  shallowWaterPlane.position.set(SILVER_SANDS_CENTER.x, Y + 0.03, 9802);
  rootGroup.add(shallowWaterPlane);

  const deepOceanPlane = new THREE.Mesh(new THREE.PlaneGeometry(490, 120), deepOceanMat);
  deepOceanPlane.rotation.x = -Math.PI / 2;
  deepOceanPlane.position.set(SILVER_SANDS_CENTER.x, Y + 0.01, 9868);
  rootGroup.add(deepOceanPlane);

  // Animated Shoreline Rolling Surf Foam Line
  const surfFoamLine = new THREE.Mesh(new THREE.PlaneGeometry(468, 3.6), surfFoamMat);
  surfFoamLine.rotation.x = -Math.PI / 2;
  surfFoamLine.position.set(SILVER_SANDS_CENTER.x, Y + 0.05, 9788);
  rootGroup.add(surfFoamLine);

  // ============================================================================
  // 2. 140M SILVER SANDS OCEAN PIER, OVERWATER PAVILION, BOARDWALK & BEACH INFRASTRUCTURE
  // ============================================================================
  // Oceanfront Wooden Boardwalk Promenade along z = 9684
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(456, 0.24, 6.2), boardwalkTimberMat);
  boardwalk.position.set(SILVER_SANDS_CENTER.x, Y + 0.06, 9684);
  boardwalk.receiveShadow = true;
  rootGroup.add(boardwalk);

  // 140m Silver Sands Ocean Pier extending south at x = -10256 from z = 9728 to z = 9838
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-10256, Y, 9782);
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.48, 114), boardwalkTimberMat);
  pierDeck.position.y = 1.4;
  pierGroup.add(pierDeck);
  for (let pz = -52; pz <= 52; pz += 13) {
    for (const side of [-4.8, 4.8]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 8), darkTimberMat);
      piling.position.set(side, 0.1, pz);
      pierGroup.add(piling);
    }
  }
  // Octagonal Overwater Sun Pavilion at the southern tip of the Ocean Pier (z = 9828)
  const overwaterBase = new THREE.Mesh(
    new THREE.CylinderGeometry(10, 10, 0.55, 8),
    boardwalkTimberMat
  );
  overwaterBase.position.set(0, 1.5, 48);
  const overwaterColumns = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 8.2, 3.8, 8, 1, true),
    glassMat
  );
  overwaterColumns.position.set(0, 3.6, 48);
  const overwaterRoof = new THREE.Mesh(
    new THREE.ConeGeometry(11.2, 4.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
  );
  overwaterRoof.position.set(0, 7.6, 48);
  pierGroup.add(overwaterBase, overwaterColumns, overwaterRoof);
  rootGroup.add(pierGroup);

  // Colorful Beach Umbrellas, Sun-Loungers & Volleyball Nets along Main & Quiet Beach (z ~ 9754..9768)
  const umbrellaColors = [0xef4444, 0x0ea5e9, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6];
  for (let u = 0; u < 18; u++) {
    const ux = -10402 + u * 21;
    // Skip right on the Ocean Pier centerline (-10256)
    if (Math.abs(ux - -10256) < 12) continue;
    const uz = 9756 + (u % 2) * 9;
    const uGroup = new THREE.Group();
    uGroup.position.set(ux, Y, uz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), darkSteelMat);
    pole.position.y = 1.25;
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.85, 0.75, 8),
      new THREE.MeshStandardMaterial({
        color: umbrellaColors[u % umbrellaColors.length],
        roughness: 0.65,
      })
    );
    canopy.position.y = 2.55;
    const lounger1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.28, 1.9),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
    );
    lounger1.position.set(-0.9, 0.16, 0.2);
    const lounger2 = lounger1.clone();
    lounger2.position.set(0.9, 0.16, 0.2);
    uGroup.add(pole, canopy, lounger1, lounger2);
    rootGroup.add(uGroup);
  }

  // Two Sand Volleyball Courts in Family Recreation Area (x ~ -10282 & -10232, z ~ 9700)
  for (const vx of [-10282, -10230]) {
    const netPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), darkSteelMat);
    netPostL.position.set(vx - 4.5, Y + 1.3, 9700);
    const netPostR = netPostL.clone();
    netPostR.position.set(vx + 4.5, Y + 1.3, 9700);
    const netMesh = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.9, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.7 })
    );
    netMesh.position.set(vx, Y + 1.95, 9700);
    rootGroup.add(netPostL, netPostR, netMesh);
  }

  // Animated Kayaks & Paddleboards bobbing in the Water Recreation Zone
  const floatingCraft: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  for (let k = 0; k < 6; k++) {
    const cGroup = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.35, 3.8),
      new THREE.MeshStandardMaterial({
        color: umbrellaColors[(k + 1) % umbrellaColors.length],
        roughness: 0.35,
      })
    );
    hull.position.y = 0.18;
    cGroup.add(hull);
    cGroup.position.set(-10186 + k * 14, Y + 0.05, 9802 + (k % 2) * 8);
    rootGroup.add(cGroup);
    floatingCraft.push({ mesh: cGroup, baseY: Y + 0.05, phase: k * 1.1 });
  }

  // ============================================================================
  // 3. BEACHFRONT BOULEVARDS, CYCLING TRACK, CROSSWALKS & PARKING AREAS
  // ============================================================================
  const roadWidth = SILVER_SANDS_ROAD_CORRIDORS.halfWidth * 2;
  for (const rx of SILVER_SANDS_ROAD_CORRIDORS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.14, 326), asphaltMat);
    road.position.set(rx, Y + 0.02, 9528);
    road.receiveShadow = true;
    rootGroup.add(road);
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 322), yellowStripeMat);
    centerLine.position.set(rx, Y + 0.03, 9528);
    rootGroup.add(centerLine);

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 326), sidewalkMat);
      sw.position.set(rx + side * (SILVER_SANDS_ROAD_CORRIDORS.halfWidth + 1.3), Y + 0.05, 9528);
      rootGroup.add(sw);
    }
  }

  for (const rz of SILVER_SANDS_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(464, 0.14, roadWidth), asphaltMat);
    road.position.set(SILVER_SANDS_CENTER.x, Y + 0.025, rz);
    road.receiveShadow = true;
    rootGroup.add(road);
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(458, 0.165, 0.32), yellowStripeMat);
    centerLine.position.set(SILVER_SANDS_CENTER.x, Y + 0.035, rz);
    rootGroup.add(centerLine);

    for (const rx of SILVER_SANDS_ROAD_CORRIDORS.nsXs) {
      for (let c = -3; c <= 3; c++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.17, 3.4), whiteStripeMat);
        bar.position.set(rx + c * 2.1, Y + 0.04, rz - SILVER_SANDS_ROAD_CORRIDORS.halfWidth - 2.2);
        rootGroup.add(bar);
      }
    }
  }

  // Coastal Blue Cycling Path along the north edge of the Boardwalk Promenade (z = 9679.5)
  const cycleTrack = new THREE.Mesh(new THREE.BoxGeometry(456, 0.15, 2.6), bikePathMat);
  cycleTrack.position.set(SILVER_SANDS_CENTER.x, Y + 0.035, 9679.5);
  rootGroup.add(cycleTrack);

  // ============================================================================
  // 4. 38 BEACHFRONT STRUCTURES (15 ENTERABLE LANDMARKS WITH HINGE DOORS & INTERIORS)
  // ============================================================================
  const buildStructure = (b: SilverSandsBuildingSpec) => {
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
      if (b.roofStyle === 'lifeguard_tower') {
        // Elevated wooden lifeguard watchtower on 4 timber stilts
        for (const [sx, sz] of [
          [-2.8, -2.8],
          [2.8, -2.8],
          [-2.8, 2.8],
          [2.8, 2.8],
        ] as [number, number][]) {
          const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 6), darkTimberMat);
          stilt.position.set(sx, 1.8, sz);
          bGroup.add(stilt);
        }
        const deck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.35, 7.8), boardwalkTimberMat);
        deck.position.y = 3.6;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.2, 5.4), solidWallMat);
        cabin.position.y = 5.3;
        const rescueCross = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 5.6), trimMat);
        rescueCross.position.y = 5.3;
        bGroup.add(deck, cabin, rescueCross);
      } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height, b.depth), wallMat);
        body.position.y = b.height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        bGroup.add(body);
      }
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

      // South-facing Oceanfront Balcony & Sun Canopy
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.76, 0.25, 2.4), boardwalkTimberMat);
      balcony.position.set(0, 4.1, b.depth / 2 + 1.1);
      const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.76, 1.05, 0.15), glassMat);
      balconyRail.position.set(0, 4.7, b.depth / 2 + 2.15);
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

      // Furnished Interior Counter, Display & Beach Lounge Seating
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

    // Distinct Beachfront Roof Styles
    if (b.roofStyle === 'resort_hip' || b.roofStyle === 'beach_gable') {
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.64, 3.4, 4),
        roofMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = b.height + 1.7;
      bGroup.add(roof);
    } else if (b.roofStyle === 'pavilion_octagon') {
      const octRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.58, 3.6, 8),
        roofMat
      );
      octRoof.position.y = b.height + 1.8;
      bGroup.add(octRoof);
    } else {
      const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.0, 0.55, b.depth + 1.0), roofMat);
      flatRoof.position.y = b.height + 0.28;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.3, 0.4, b.depth + 1.3), trimMat);
      parapet.position.y = b.height + 0.65;
      bGroup.add(flatRoof, parapet);
    }

    rootGroup.add(bGroup);
  };

  for (const b of ALL_SILVER_SANDS_BUILDINGS) {
    buildStructure(b);
  }

  // ============================================================================
  // 5. ROUTE 1301 SILVER SANDS BEACH TRAM SHELTERS
  // ============================================================================
  for (const stop of SILVER_SANDS_BUS_STOPS) {
    const sGroup = new THREE.Group();
    sGroup.position.set(stop.pos.x, Y, stop.pos.z);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.2), darkSteelMat);
    canopy.position.y = 2.65;
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.12), glassMat);
    backGlass.position.set(0, 1.3, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.55), boardwalkTimberMat);
    bench.position.set(0, 0.35, -0.55);
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 8), darkSteelMat);
    signPole.position.set(2.3, 1.55, 0.7);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.65, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
    );
    signBoard.position.set(2.3, 2.8, 0.7);
    sGroup.add(canopy, backGlass, bench, signPole, signBoard);
    rootGroup.add(sGroup);
  }

  // ============================================================================
  // 6. MULTI-SPECIES COASTAL BEACH VEGETATION (Coconut Palms, Fan Palms, Sea-Grape & Dune Sea-Oats)
  // ============================================================================
  const coconutLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.84 });
  const fanPalmLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const seaGrapeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 });
  const seaOatGrassMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.9 });

  let treeIdx = 0;
  for (let gx = -10414; gx <= -9984; gx += 28) {
    for (let gz = 9384; gz <= 9702; gz += 28) {
      const tx = gx + ((treeIdx * 7) % 11) - 5;
      const tz = gz + ((treeIdx * 13) % 11) - 5;
      treeIdx++;
      if (!isClearOfSilverSandsCorridors(tx, tz)) continue;
      if (treeIdx % 3 !== 0) continue;

      const species = treeIdx % 4;
      const tGroup = new THREE.Group();
      tGroup.position.set(tx, Y, tz);
      const scale = 0.85 + (treeIdx % 5) * 0.14;

      if (species === 0) {
        // Curved Tropical Coconut Palm
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 6.2, 7), darkTimberMat);
        trunk.position.y = 3.1;
        trunk.rotation.z = 0.11;
        tGroup.add(trunk);
        for (let f = 0; f < 6; f++) {
          const frond = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 0.65), coconutLeafMat);
          const ang = (f * Math.PI) / 3;
          frond.position.set(-0.35 + Math.cos(ang) * 1.2, 6.1, Math.sin(ang) * 1.2);
          frond.rotation.y = -ang;
          frond.rotation.z = -0.25;
          tGroup.add(frond);
        }
      } else if (species === 1) {
        // Coastal Mexican Fan Palm
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 7.2, 7), darkTimberMat);
        trunk.position.y = 3.6;
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), fanPalmLeafMat);
        crown.position.y = 7.2;
        tGroup.add(trunk, crown);
      } else if (species === 2) {
        // Broadleaf Coastal Sea-Grape Shade Tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.8, 7), darkTimberMat);
        trunk.position.y = 1.4;
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), seaGrapeMat);
        canopy.scale.set(1.25, 0.78, 1.2);
        canopy.position.y = 3.5;
        tGroup.add(trunk, canopy);
      } else {
        // Coastal Sea-Oat Dune Grass & Beach Shrub Tuft
        const tuft1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 6), seaOatGrassMat);
        tuft1.position.y = 0.9;
        const tuft2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.4, 6), coconutLeafMat);
        tuft2.position.set(0.8, 0.7, 0.4);
        tGroup.add(tuft1, tuft2);
      }

      tGroup.scale.setScalar(scale);
      rootGroup.add(tGroup);
    }
  }

  // ============================================================================
  // 7. SHOREBIRDS & COASTAL WILDLIFE (Soaring Terns, Sandpipers & Gulls)
  // ============================================================================
  const shorebirds: Array<{ group: THREE.Group; cx: number; cz: number; r: number; by: number; speed: number; phase: number }> = [];
  const gullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  for (let i = 0; i < 7; i++) {
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.05, 6), gullMat);
    body.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.4), gullMat);
    bGroup.add(body, wings);
    const cx = -10360 + i * 62;
    const cz = 9778 + (i % 2) * 22;
    const by = Y + 8.0 + (i % 3) * 2.8;
    bGroup.position.set(cx, by, cz);
    rootGroup.add(bGroup);
    shorebirds.push({
      group: bGroup,
      cx,
      cz,
      r: 14 + (i % 3) * 5,
      by,
      speed: 0.55 + (i % 3) * 0.14,
      phase: i * 1.1,
    });
  }

  return {
    group: rootGroup,
    hingeDoorMeshes,
    update(timeSec: number, dt: number) {
      // Gently rolling white surf foam line along the wet sand beach
      surfFoamLine.position.z = 9787.5 + Math.sin(timeSec * 1.4) * 1.8;

      // Bobbing surfboards & kayaks in the water recreation zone
      for (let i = 0; i < floatingCraft.length; i++) {
        const c = floatingCraft[i];
        c.mesh.position.y = c.baseY + Math.sin(timeSec * 1.9 + c.phase) * 0.07;
        c.mesh.rotation.z = Math.sin(timeSec * 1.4 + c.phase) * 0.04;
      }

      // Soaring coastal shorebirds & terns
      for (let i = 0; i < shorebirds.length; i++) {
        const b = shorebirds[i];
        const ang = timeSec * b.speed + b.phase;
        b.group.position.x = b.cx + Math.cos(ang) * b.r;
        b.group.position.z = b.cz + Math.sin(ang) * b.r;
        b.group.position.y = b.by + Math.sin(timeSec * 1.5 + b.phase) * 0.85;
        b.group.rotation.y = -ang;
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
